#!/usr/bin/env python3
"""CLI renderer for physics-sim-arcade (1080x1920 @ 60fps + sample-accurate WAV audio).

Examples:
  # Render 4 Look Proof PNGs showcasing all 4 simulation modes + collision_audio.wav
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/physics-sim-arcade/scripts/render_sim.py" `
    --config "SKILL/physics-sim-arcade/render-kit/sim_config.example.json" `
    --stills-only --showcase-all-modes --out "Project/1_project/verify/look_proof"

  # Render collision-synced 48 kHz WAV + full 60fps MP4 via FFmpeg 9.1
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/physics-sim-arcade/scripts/render_sim.py" `
    --config "Project/1_project/src/sim_config.json" `
    --audio "Project/1_project/assets/mix.wav" `
    --out "Project/1_project/final.mp4"
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

from PIL import Image

PKG_ROOT = Path(__file__).resolve().parent.parent
if str(PKG_ROOT) not in sys.path:
    sys.path.insert(0, str(PKG_ROOT))

from engine.music_synth import render_events_to_wav  # noqa: E402
from engine.renderer_2d import ArcadeRenderer, H, W  # noqa: E402
from engine.sim_core import MODES, run_simulation  # noqa: E402


SHOWCASE_PRESETS: List[Dict[str, Any]] = [
    {
        "filename": "proof_01_escape_rings.png",
        "mode": "escape_rings",
        "palette": "arcade_neon",
        "scale": "pentatonic_bright",
        "seed": 2026,
        "duration_sec": 15.0,
        "sample_frac": 0.44,
        "hook_title": "CAN IT ESCAPE\nALL 8 RINGS?",
        "bet_prompt": "BET NOW: DOES IT CLEAR RING 8?",
        "captions": [
            {"from": 0.0, "to": 15.0, "text": "Each bounce adds speed and shifts the pitch"}
        ],
        "sim_params": {"num_rings": 8, "num_balls": 1, "speed_gain": 1.018, "gap_deg": 48.0},
    },
    {
        "filename": "proof_02_marble_race.png",
        "mode": "marble_race",
        "palette": "prism_studio",
        "scale": "lydian_dream",
        "seed": 404,
        "duration_sec": 15.0,
        "sample_frac": 0.36,
        "hook_title": "6 MARBLES\n1 FINISH GATE",
        "bet_prompt": "PICK YOUR RACER BEFORE THE SPINNERS!",
        "captions": [
            {"from": 0.0, "to": 15.0, "text": "Spinners flip the lead in half a second"}
        ],
        "sim_params": {"gravity": 1.18, "marble_radius": 0.068},
    },
    {
        "filename": "proof_03_crowd_bottleneck.png",
        "mode": "crowd_bottleneck",
        "palette": "blueprint_lab",
        "scale": "dorian_arcade",
        "seed": 77,
        "duration_sec": 15.0,
        "sample_frac": 0.42,
        "hook_title": "WHY A PILLAR\nSPEEDS EXITS",
        "bet_prompt": "BET NOW: WHICH CROWD CLEARS FIRST?",
        "captions": [
            {"from": 0.0, "to": 15.0, "text": "One pillar breaks the jam and speeds flow"}
        ],
        "sim_params": {"num_agents": 350},
    },
    {
        "filename": "proof_04_sorting_battle.png",
        "mode": "sorting_battle",
        "palette": "cyber_amber",
        "scale": "pentatonic_bright",
        "seed": 99,
        "duration_sec": 15.0,
        "sample_frac": 0.40,
        "hook_title": "4 ALGORITHMS\n1 ARRAY RACE",
        "bet_prompt": "WHICH SORT FINISHES UNDER 4 SECONDS?",
        "captions": [
            {"from": 0.0, "to": 15.0, "text": "QuickSort splits the work while Bubble crawls"}
        ],
        "sim_params": {"battle_layout": "4way", "num_bars": 48, "ops_per_frame": 2},
    },
]


def _resolve_ffmpeg() -> str:
    ff = shutil.which("ffmpeg")
    if ff:
        return ff
    raise FileNotFoundError("ffmpeg executable not found on PATH.")


def _load_config(path: str | Path) -> Dict[str, Any]:
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def _save_png(rgb_arr: Any, path: Path) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb_arr, mode="RGB").save(str(path), format="PNG", optimize=True)
    return path


def _pick_peak_frame_idx(sim_mode: str, frames: List[Dict[str, Any]], fallback_frac: float) -> int:
    """Choose a visually dramatic, non-empty action frame for Look Proof stills."""
    n = len(frames)
    if sim_mode == "escape_rings":
        # Prefer a dramatic moment right after a ring shatters with flying shards & break shockwave
        for i in range(int(n * 0.20), int(n * 0.80)):
            fr = frames[i]
            broken = fr["hud"]["rings_broken"]
            has_break_sw = any(sw.get("kind") == "break" for sw in fr["shockwaves"])
            if 2 <= broken <= 5 and has_break_sw and len(fr["particles"]) >= 24:
                return min(n - 1, i + 4)
        for i in range(int(n * 0.22), int(n * 0.78)):
            fr = frames[i]
            if 2 <= fr["hud"]["rings_broken"] <= 5 and len(fr["particles"]) >= 16:
                return i
    elif sim_mode == "sorting_battle":
        for i in range(int(n * 0.25), int(n * 0.75)):
            if frames[i]["hud"]["done_count"] == 2:
                return min(n - 1, i + 18)
        for i in range(int(n * 0.20), int(n * 0.80)):
            if frames[i]["hud"]["done_count"] >= 1:
                return min(n - 1, i + 15)
    elif sim_mode == "crowd_bottleneck":
        # Pick peak jam vs smooth baffle flow while both chambers have dense visible crowds
        best_i = int(n * 0.38)
        best_score = -999
        for i in range(int(n * 0.20), int(n * 0.65)):
            h = frames[i]["hud"]
            if 18 <= h["exit_a"] <= 115 and h["exit_b"] <= 135:
                gap = h["exit_b"] - h["exit_a"]
                if gap > best_score:
                    best_score = gap
                    best_i = i
        return best_i
    return max(0, min(n - 1, int(n * fallback_frac)))


def run_showcase_stills(base_cfg: Dict[str, Any], out_dir: Path, debug_safe: bool) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"[showcase] Generating 4 Look Proof PNGs (all 4 modes) into {out_dir}")

    # Generate collision_audio.wav from base config first so audio pipeline is verified too
    primary_sim = run_simulation(base_cfg)
    audio_path = out_dir / "collision_audio.wav"
    render_events_to_wav(
        primary_sim.events,
        duration_sec=primary_sim.duration_sec,
        out_path=audio_path,
        scale_name=str(base_cfg.get("scale", "pentatonic_bright")),
        seed=int(base_cfg.get("seed", 2026)),
    )
    print(
        f"[audio] Exported {audio_path.name} ({os.path.getsize(audio_path)/1024:.1f} KB, "
        f"{len(primary_sim.events)} synced events, summary={primary_sim.summary})"
    )

    for preset in SHOWCASE_PRESETS:
        t0 = time.perf_counter()
        cfg = copy.deepcopy(preset)
        cfg["fps"] = int(base_cfg.get("fps", 60))
        sim = run_simulation(cfg)
        renderer = ArcadeRenderer(cfg, debug_safe_zone=debug_safe)
        f_idx = _pick_peak_frame_idx(sim.mode, sim.frames, float(preset["sample_frac"]))
        rgb = renderer.render_frame(sim.mode, sim.frames[f_idx])
        out_png = _save_png(rgb, out_dir / preset["filename"])
        elapsed = time.perf_counter() - t0
        print(
            f"[still] {out_png.name} (mode={sim.mode}, frame={f_idx}/{sim.total_frames}, "
            f"t={sim.frames[f_idx]['t']:.2f}s, events={len(sim.events)}, {elapsed:.2f}s) "
            f"summary={sim.summary}"
        )


def run_single_mode_stills(cfg: Dict[str, Any], out_dir: Path, debug_safe: bool) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    sim = run_simulation(cfg)
    renderer = ArcadeRenderer(cfg, debug_safe_zone=debug_safe)

    audio_path = out_dir / "collision_audio.wav"
    render_events_to_wav(
        sim.events,
        duration_sec=sim.duration_sec,
        out_path=audio_path,
        scale_name=str(cfg.get("scale", "pentatonic_bright")),
        seed=int(cfg.get("seed", 2026)),
    )
    print(f"[audio] Exported {audio_path} ({len(sim.events)} collision events)")

    beat_fracs = [0.06, 0.34, 0.64, 0.90]
    for b_i, frac in enumerate(beat_fracs, start=1):
        idx = max(0, min(sim.total_frames - 1, int(sim.total_frames * frac)))
        rgb = renderer.render_frame(sim.mode, sim.frames[idx])
        out_png = _save_png(rgb, out_dir / f"proof_{b_i:02d}_{sim.mode}.png")
        print(f"[still] {out_png} (frame={idx}/{sim.total_frames}, t={sim.frames[idx]['t']:.2f}s)")


def run_full_mp4(cfg: Dict[str, Any], out_mp4: Path, audio_override: str | None,
                 audio_out: str | None, debug_safe: bool) -> None:
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    t_start = time.perf_counter()

    sim = run_simulation(cfg)
    print(f"[sim] {sim.mode}: {sim.total_frames} frames @ {sim.fps}fps, {len(sim.events)} events, summary={sim.summary}")

    # Synthesize collision-synced 48 kHz stereo WAV track
    synth_wav = Path(audio_out) if audio_out else out_mp4.with_suffix(".collision.wav")
    render_events_to_wav(
        sim.events,
        duration_sec=sim.duration_sec,
        out_path=synth_wav,
        scale_name=str(cfg.get("scale", "pentatonic_bright")),
        seed=int(cfg.get("seed", 2026)),
    )
    print(f"[audio] Synthesized collision WAV: {synth_wav}")

    mux_audio = Path(audio_override) if audio_override else synth_wav
    if not mux_audio.is_file():
        raise FileNotFoundError(f"Audio track not found: {mux_audio}")

    ffmpeg_bin = _resolve_ffmpeg()
    ffmpeg_log = out_mp4.with_suffix(".ffmpeg.log")
    cmd = [
        ffmpeg_bin,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(sim.fps),
        "-i", "pipe:0",
        "-i", str(mux_audio),
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-fps_mode", "cfr",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-shortest",
        "-movflags", "+faststart",
        str(out_mp4),
    ]

    renderer = ArcadeRenderer(cfg, debug_safe_zone=debug_safe)
    with open(ffmpeg_log, "wb") as log_fh:
        proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=log_fh,
        )
        assert proc.stdin is not None
        try:
            for idx, frame in enumerate(sim.frames):
                rgb = renderer.render_frame(sim.mode, frame)
                proc.stdin.write(rgb.tobytes())
                if (idx + 1) % max(1, sim.fps * 3) == 0 or idx == sim.total_frames - 1:
                    elapsed = time.perf_counter() - t_start
                    print(f"[render] frame {idx + 1}/{sim.total_frames} ({(idx + 1)/sim.total_frames*100:.0f}%, {elapsed:.1f}s)")
        finally:
            proc.stdin.close()
            rc = proc.wait()

    if rc != 0:
        err_tail = ffmpeg_log.read_text(encoding="utf-8", errors="replace")[-1200:]
        raise RuntimeError(f"FFmpeg failed with exit code {rc}. Log tail:\n{err_tail}")

    size_mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f"[done] Rendered {out_mp4} ({size_mb:.2f} MB in {time.perf_counter() - t_start:.1f}s)")


def main() -> None:
    default_cfg = PKG_ROOT / "render-kit" / "sim_config.example.json"
    parser = argparse.ArgumentParser(description="Render physics-sim-arcade Look Proof stills or 60fps MP4.")
    parser.add_argument("--config", default=str(default_cfg), help="Path to sim_config JSON.")
    parser.add_argument("--mode", choices=sorted(MODES.keys()), default=None, help="Optional mode override.")
    parser.add_argument("--fps", type=int, default=None, help="Optional FPS override (default 60).")
    parser.add_argument("--duration", type=float, default=None, help="Optional duration override in seconds.")
    parser.add_argument("--audio", default=None, help="Optional mastered audio WAV/MP3 (e.g., VO + collision + BGM mix).")
    parser.add_argument("--audio-out", default=None, help="Optional path to export standalone collision-synced 48 kHz WAV.")
    parser.add_argument("--stills-only", action="store_true", help="Render 4 Look Proof PNGs + collision_audio.wav instead of MP4.")
    parser.add_argument("--showcase-all-modes", action="store_true", help="With --stills-only, render 1 hero still for each of all 4 modes.")
    parser.add_argument("--debug-safe-zone", action="store_true", help="Draw green safe-zone QA box (x:60..885, y:250..1500).")
    parser.add_argument("--out", required=True, help="Output MP4 path (or directory when --stills-only is set).")
    args = parser.parse_args()

    cfg = _load_config(args.config)
    if args.mode:
        cfg["mode"] = args.mode
    if args.fps:
        cfg["fps"] = args.fps
    if args.duration:
        cfg["duration_sec"] = args.duration

    out_path = Path(args.out)
    if args.stills_only:
        if args.showcase_all_modes:
            run_showcase_stills(cfg, out_path, debug_safe=args.debug_safe_zone)
        else:
            run_single_mode_stills(cfg, out_path, debug_safe=args.debug_safe_zone)
    else:
        run_full_mp4(cfg, out_path, audio_override=args.audio, audio_out=args.audio_out, debug_safe=args.debug_safe_zone)


if __name__ == "__main__":
    main()
