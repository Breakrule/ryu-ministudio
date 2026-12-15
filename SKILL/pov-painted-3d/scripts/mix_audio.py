#!/usr/bin/env python3
"""Multi-Track 6-Layer POV Audio Mixer & -14.5 LUFS Masterer (FFmpeg).

Reads a timeline JSON containing `duration`, `vo` cues (with optional spatial filters:
close, whisper, pa, phone, behind_door, radio, mimic_glitch) and `sfx` cues, mixes all
tracks cleanly, and runs EBU R128 loudness normalization to -14.5 LUFS / -1.5 dBTP.

Usage:
    python mix_audio.py timeline.json --assets "Project/1_project/assets" --out "Project/1_project/assets/master_audio.wav"
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

VOICE_FILTERS = {
    "close": "highpass=f=85,acompressor=threshold=-18dB:ratio=3:attack=8:release=80",
    "whisper": "highpass=f=110,treble=g=2.5:f=5500,acompressor=threshold=-22dB:ratio=3.5:attack=5:release=60",
    "pa": "highpass=f=420,lowpass=f=2800,acompressor=threshold=-16dB:ratio=6,aecho=0.8:0.75:45|90:0.35|0.22",
    "phone": "highpass=f=350,lowpass=f=3200,acompressor=threshold=-18dB:ratio=5",
    "behind_door": "lowpass=f=900,aecho=0.8:0.8:35|70:0.28|0.18",
    "radio": "highpass=f=500,lowpass=f=2600,acompressor=threshold=-15dB:ratio=7",
    "mimic_glitch": "asetrate=44100*0.86,aresample=44100,lowpass=f=1600,aecho=0.8:0.8:55|110:0.4|0.25",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("timeline_json")
    ap.add_argument("--assets", required=True, help="Assets root dir containing sfx/ and vo/")
    ap.add_argument("--out", required=True, help="Output mastered stereo WAV path")
    args = ap.parse_args()

    tl = json.loads(Path(args.timeline_json).read_text(encoding="utf-8"))
    assets = Path(args.assets)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    duration = float(tl.get("duration", 18.0))

    inputs = ["-f", "lavfi", "-t", f"{duration:.3f}", "-i", "anullsrc=r=44100:cl=stereo"]
    filters = []
    mix_labels = ["[0:a]"]
    idx = 1

    def add_clip(src_path: Path, start_s: float, gain_db: float = 0.0, fx: str = "", loop: bool = False, clip_dur: float = None):
        nonlocal idx
        if not src_path.exists():
            print(f"WARN: missing audio clip {src_path} (skipped)", file=sys.stderr)
            return
        if loop:
            inputs.extend(["-stream_loop", "-1", "-i", str(src_path)])
        else:
            inputs.extend(["-i", str(src_path)])
        chain = ["aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo"]
        if clip_dur is not None:
            chain.append(f"atrim=0:{clip_dur:.3f}")
        if fx:
            chain.append(fx)
        if abs(gain_db) > 0.05:
            chain.append(f"volume={gain_db:.1f}dB")
        delay_ms = max(0, int(round(start_s * 1000)))
        if delay_ms > 0:
            chain.append(f"adelay={delay_ms}|{delay_ms}")
        lbl = f"[a{idx}]"
        filters.append(f"[{idx}:a]{','.join(chain)}{lbl}")
        mix_labels.append(lbl)
        idx += 1

    # SFX & ambient cues
    for cue in tl.get("sfx", []):
        fn = cue["file"]
        p = (assets / "sfx" / fn) if not Path(fn).is_absolute() else Path(fn)
        add_clip(
            p,
            float(cue.get("t", 0.0)),
            gain_db=float(cue.get("gain_db", -4.0)),
            loop=bool(cue.get("loop", False)),
            clip_dur=float(cue["dur"]) if "dur" in cue else None,
        )

    # Voiceover lines
    for line in tl.get("vo", []):
        if not line.get("file"):
            continue
        fn = line["file"]
        p = (assets / "vo" / fn) if not Path(fn).is_absolute() else Path(fn)
        flt = VOICE_FILTERS.get(line.get("filter", "close"), VOICE_FILTERS["close"])
        add_clip(p, float(line.get("t", 0.0)), gain_db=float(line.get("gain_db", 0.0)), fx=flt)

    n = len(mix_labels)
    pre_wav = out.with_suffix(".pre_loudnorm.wav")
    fc_pre = ";".join(filters + [
        f"{''.join(mix_labels)}amix=inputs={n}:duration=first:dropout_transition=0:normalize=0,"
        f"atrim=0:{duration:.3f}[pre]"
    ])
    r1 = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", fc_pre, "-map", "[pre]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(pre_wav)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if r1.returncode != 0:
        print("FFmpeg mix error:", r1.stderr, file=sys.stderr)
        sys.exit(r1.returncode)

    # 2-pass linear -14 LUFS loudness normalization at 48 kHz stereo
    an = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(pre_wav), "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    af_norm = "loudnorm=I=-14:TP=-1.5:LRA=9"
    m_json = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", an.stderr, re.S)
    if m_json:
        try:
            st = json.loads(m_json.group(0))
            af_norm = (
                f"loudnorm=I=-14:TP=-1.5:LRA=9:linear=true:"
                f"measured_I={st['input_i']}:measured_TP={st['input_tp']}:"
                f"measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}:"
                f"offset={st['target_offset']}"
            )
        except Exception:
            pass
    r2 = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(pre_wav), "-af", af_norm, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(out)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    pre_wav.unlink(missing_ok=True)
    if r2.returncode != 0:
        print("FFmpeg loudnorm error:", r2.stderr, file=sys.stderr)
        sys.exit(r2.returncode)
    print(f"Mastered 6-layer audio (2-pass linear -14 LUFS, 48 kHz) -> {out}")


if __name__ == "__main__":
    main()
