"""
Mini Studio — 2-Pass Linear Audio Mastering, Auto-Ducking & Multi-Layer SFX Mixer
Normalizes audio/video to YouTube -14 LUFS (-1.0 dBTP) via true 2-pass linear FFmpeg loudnorm
(48 kHz stereo), supports VO + sidechain-ducked BGM + timed SFX cue placement (earshot/real-sound).

Usage:
    # 2-pass linear normalize single MP4 or WAV to -14 LUFS:
    python "Tools/pipeline/audio/master_audio.py" --input "in.mp4" --output "out.mp4"

    # Mix VO + auto-ducked BGM + timed SFX cues:
    python "Tools/pipeline/audio/master_audio.py" --vo "vo.wav" --bgm "bgm.wav" ^
        --sfx "sfx/whoosh.wav@2.4:-6" --sfx "sfx/hit.wav@14.0:-3" --output "mix.wav"

    # Or load SFX cues from JSON ([{"file":"sfx/hit.wav","at":14.0,"db":-3}, ...]):
    python "Tools/pipeline/audio/master_audio.py" --bgm "bgm.wav" --sfx-cues "src/sfx_cues.json" --output "mix.wav"
"""

from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

VIDEO_EXTS = {".mp4", ".mov", ".mkv", ".webm"}
ALOOP_MAX_SAMPLES = 2147483647  # max int32/int64 safe value for FFmpeg aloop size


def run_cmd(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        print(proc.stderr, file=sys.stderr)
        sys.exit(proc.returncode)
    return proc


def measure_loudnorm(inp: Path, target_lufs: float, true_peak: float) -> dict | None:
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-i",
        str(inp),
        "-af",
        f"loudnorm=I={target_lufs}:TP={true_peak}:LRA=11:print_format=json",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    m = re.search(r"\{\s*\"input_i\".*?\}", proc.stderr or "", re.DOTALL)
    if not m:
        return None
    try:
        data = json.loads(m.group(0))
        # Guard against silent streams where measured values are "-inf"
        for k in ("input_i", "input_tp", "input_lra", "input_thresh", "target_offset"):
            val = float(data.get(k, "nan"))
            if not math.isfinite(val):
                return None
        return data
    except (ValueError, json.JSONDecodeError):
        return None


def build_two_pass_loudnorm_filter(inp: Path, target_lufs: float, true_peak: float) -> str:
    stats = measure_loudnorm(inp, target_lufs, true_peak)
    if stats:
        return (
            f"loudnorm=I={target_lufs}:TP={true_peak}:LRA=11:"
            f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
            f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}:linear=true"
        )
    return f"loudnorm=I={target_lufs}:TP={true_peak}:LRA=11"


def normalize_single(inp: Path, out: Path, target_lufs: float, true_peak: float) -> None:
    is_video = inp.suffix.lower() in VIDEO_EXTS
    af = build_two_pass_loudnorm_filter(inp, target_lufs, true_peak)
    cmd = ["ffmpeg", "-y", "-i", str(inp)]
    if is_video:
        cmd += ["-c:v", "copy"]
    cmd += ["-af", af, "-ar", "48000", "-ac", "2"]
    if is_video:
        cmd += ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
    cmd.append(str(out))
    run_cmd(cmd)


def parse_sfx_specs(inline_specs: list[str], cues_json: Path | None) -> list[tuple[Path, float, float]]:
    """Return list of (path, delay_seconds, gain_db)."""
    cues: list[tuple[Path, float, float]] = []
    for raw in inline_specs:
        # Format: path@seconds[:gain_db] (rsplit on @ so Windows C:\ works cleanly)
        if "@" not in raw:
            raise SystemExit(f"[master_audio] Invalid --sfx spec {raw!r}; expected path@seconds[:db]")
        p_str, timing = raw.rsplit("@", 1)
        if ":" in timing:
            sec_s, db_s = timing.split(":", 1)
            sec, db = float(sec_s), float(db_s)
        else:
            sec, db = float(timing), -3.0
        p = Path(p_str).resolve()
        if not p.is_file():
            raise SystemExit(f"[master_audio] SFX file not found: {p}")
        cues.append((p, max(0.0, sec), db))

    if cues_json:
        raw_data = json.loads(cues_json.read_text(encoding="utf-8"))
        items = raw_data.get("sfx", raw_data) if isinstance(raw_data, dict) else raw_data
        base_dir = cues_json.resolve().parent
        for item in items:
            if not isinstance(item, dict):
                continue
            f_val = item.get("file") or item.get("src") or item.get("path")
            if not f_val:
                continue
            p = Path(f_val)
            if not p.is_absolute():
                p = (base_dir / p).resolve()
            if not p.is_file():
                raise SystemExit(f"[master_audio] SFX cue file not found: {p}")
            at_val = float(item.get("at", item.get("t", item.get("time", 0.0))))
            db_val = float(item.get("db", item.get("gain_db", -3.0)))
            cues.append((p, max(0.0, at_val), db_val))
    return cues


def mix_layers(
    vo: Path | None,
    bgm: Path | None,
    sfx_list: list[tuple[Path, float, float]],
    out: Path,
    bgm_db: float,
    target_lufs: float,
    true_peak: float,
    duration: float | None = None,
) -> None:
    if not vo and not bgm and not sfx_list:
        raise SystemExit("[master_audio] Provide at least one of --vo, --bgm, or --sfx.")

    inputs: list[str] = []
    filters: list[str] = []
    mix_labels: list[str] = []
    idx = 0

    vo_idx: int | None = None
    if vo:
        inputs += ["-i", str(vo)]
        vo_idx = idx
        filters.append(f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo[vo_raw]")
        if bgm:
            filters.append("[vo_raw]asplit=2[vo_mix][vo_sc]")
            mix_labels.append("[vo_mix]")
        else:
            mix_labels.append("[vo_raw]")
        idx += 1

    if bgm:
        inputs += ["-i", str(bgm)]
        bg_chain = (
            f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"aloop=loop=-1:size={ALOOP_MAX_SAMPLES},volume={bgm_db}dB"
        )
        if duration and duration > 0:
            bg_chain += f",atrim=0:{duration:.3f}"
        if vo_idx is not None:
            filters.append(f"{bg_chain}[bg_pre]")
            filters.append("[bg_pre][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=260[bg_duck]")
            mix_labels.append("[bg_duck]")
        else:
            filters.append(f"{bg_chain}[bg_only]")
            mix_labels.append("[bg_only]")
        idx += 1

    for s_i, (s_path, sec, gain_db) in enumerate(sfx_list):
        inputs += ["-i", str(s_path)]
        ms = int(round(sec * 1000.0))
        lbl = f"[sfx{s_i}]"
        filters.append(
            f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"volume={gain_db}dB,adelay={ms}|{ms}{lbl}"
        )
        mix_labels.append(lbl)
        idx += 1

    dur_mode = "first" if vo else ("longest" if not duration else "first")
    if len(mix_labels) == 1:
        filters.append(f"{mix_labels[0]}alimiter=limit=0.95[premaster]")
    else:
        filters.append(
            f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration={dur_mode}:normalize=0,"
            f"alimiter=limit=0.95[premaster]"
        )

    # Render premaster WAV to temp file, then apply true 2-pass linear loudnorm
    with tempfile.TemporaryDirectory() as td:
        premaster = Path(td) / "premaster.wav"
        cmd = [
            "ffmpeg", "-y", *inputs,
            "-filter_complex", ";".join(filters),
            "-map", "[premaster]",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le",
        ]
        if duration and duration > 0:
            cmd += ["-t", f"{duration:.3f}"]
        cmd.append(str(premaster))
        run_cmd(cmd)

        af = build_two_pass_loudnorm_filter(premaster, target_lufs, true_peak)
        out_cmd = ["ffmpeg", "-y", "-i", str(premaster), "-af", af, "-ar", "48000", "-ac", "2"]
        if out.suffix.lower() in {".m4a", ".aac", ".mp4"}:
            out_cmd += ["-c:a", "aac", "-b:a", "192k"]
        out_cmd.append(str(out))
        run_cmd(out_cmd)


def main() -> None:
    ap = argparse.ArgumentParser(description="Mini Studio 2-pass audio normalizer, VO/BGM ducker & SFX mixer.")
    ap.add_argument("--input", type=Path, help="Single audio/video file to 2-pass linear normalize")
    ap.add_argument("--vo", type=Path, help="Voiceover audio file")
    ap.add_argument("--bgm", type=Path, help="Background music audio file (auto-ducked under VO)")
    ap.add_argument("--sfx", action="append", default=[], help="Timed SFX cue: path@seconds[:gain_db] (repeatable)")
    ap.add_argument("--sfx-cues", type=Path, default=None, help="JSON list/object of SFX cues [{file, at, db}]")
    ap.add_argument("--duration", type=float, default=None, help="Optional target mix duration in seconds")
    ap.add_argument("--output", type=Path, required=True, help="Output file path")
    ap.add_argument("--bgm-db", type=float, default=-16.0, help="Base BGM attenuation in dB (default: -16)")
    ap.add_argument("--lufs", type=float, default=-14.0, help="Target integrated LUFS (default: -14)")
    ap.add_argument("--tp", type=float, default=-1.0, help="Target true peak dBTP (default: -1.0)")
    args = ap.parse_args()

    args.output.parent.mkdir(parents=True, exist_ok=True)
    sfx_list = parse_sfx_specs(args.sfx, args.sfx_cues)

    if args.vo or args.bgm or sfx_list:
        mix_layers(args.vo, args.bgm, sfx_list, args.output, args.bgm_db, args.lufs, args.tp, args.duration)
        print(
            f"Mixed & 2-pass normalized (vo={bool(args.vo)}, bgm={bool(args.bgm)}, sfx={len(sfx_list)}) "
            f"-> {args.output} ({args.lufs} LUFS, {args.tp} dBTP)"
        )
    elif args.input:
        normalize_single(args.input, args.output, args.lufs, args.tp)
        print(f"2-pass normalized -> {args.output} ({args.lufs} LUFS, {args.tp} dBTP)")
    else:
        ap.error("Provide --input or at least one of --vo / --bgm / --sfx / --sfx-cues.")


if __name__ == "__main__":
    main()
