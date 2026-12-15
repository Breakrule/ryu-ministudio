#!/usr/bin/env python3
"""Automated QA & Quantitative Style Parity Checker for POV Painted-3D renders.

Measures Brightness (/100), Shadow % (<0.28), Saturation %, Contrast (std), and Ink % (<0.06)
on rendered stills against the measured 6-video Lockdown baseline, checks video LUFS/peak,
and builds a 1 fps contact sheet + optional side-by-side reference strip.

Usage:
    python check_pov.py --stills verify/stills --moods daylight,lockdown,lockdown,hallway,twist
    python check_pov.py --video final.mp4 --out verify
"""
import argparse
import json
import re
import subprocess
from pathlib import Path
import numpy as np

# Measured quantitative ranges across all 9 calibrated POV moods
MOOD_TARGETS = {
    "daylight":  {"lum": (50, 70), "shadow": (2, 26), "sat": (16, 36), "contrast": (12, 30), "ink": (0.7, 25)},
    "lockdown":  {"lum": (16, 34), "shadow": (54, 88), "sat": (32, 62), "contrast": (9, 28),  "ink": (2.0, 50)},
    "hallway":   {"lum": (24, 64), "shadow": (6, 55),  "sat": (18, 48), "contrast": (18, 34), "ink": (2.0, 55)},
    "exterior":  {"lum": (54, 70), "shadow": (5, 22),  "sat": (28, 48), "contrast": (14, 27), "ink": (0.7, 25)},
    "twist":     {"lum": (34, 52), "shadow": (14, 38), "sat": (14, 32), "contrast": (12, 26), "ink": (1.0, 35)},
    "warmNight": {"lum": (22, 46), "shadow": (28, 72), "sat": (24, 58), "contrast": (12, 30), "ink": (1.5, 45)},
    "sunset":    {"lum": (38, 62), "shadow": (12, 40), "sat": (30, 62), "contrast": (14, 30), "ink": (1.0, 35)},
    "neon":      {"lum": (20, 46), "shadow": (32, 76), "sat": (30, 68), "contrast": (14, 32), "ink": (2.0, 48)},
    "emergency": {"lum": (16, 40), "shadow": (45, 84), "sat": (36, 76), "contrast": (12, 32), "ink": (2.0, 52)},
}


def measure_image(img_path: Path) -> dict:
    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height", "-of", "csv=p=0", str(img_path)
    ], text=True).strip()
    w, h = [int(x) for x in probe.split(",")]
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(img_path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"
    ])
    rgb = np.frombuffer(raw, dtype=np.uint8).reshape(h * w, 3).astype(np.float32) / 255.0
    lum = 0.2126 * rgb[:, 0] + 0.7152 * rgb[:, 1] + 0.0722 * rgb[:, 2]
    mx = rgb.max(axis=1)
    mn = rgb.min(axis=1)
    sat = np.where(mx > 1e-4, (mx - mn) / (mx + 1e-6), 0.0)
    mean_rgb = (rgb.mean(axis=0) * 255).astype(int).tolist()
    return {
        "file": img_path.name,
        "resolution": f"{w}x{h}",
        "brightness_100": round(float(lum.mean() * 100), 1),
        "shadow_pct": round(float((lum < 0.28).mean() * 100), 1),
        "sat_pct": round(float(sat.mean() * 100), 1),
        "contrast_std": round(float(lum.std() * 100), 1),
        "ink_pct": round(float((lum < 0.06).mean() * 100), 1),
        "mean_hex": "#%02x%02x%02x" % tuple(mean_rgb),
    }


def eval_against_mood(metrics: dict, mood: str) -> list:
    tgt = MOOD_TARGETS.get(mood)
    if not tgt:
        return []
    issues = []
    checks = [
        ("brightness_100", "lum"),
        ("shadow_pct", "shadow"),
        ("sat_pct", "sat"),
        ("contrast_std", "contrast"),
        ("ink_pct", "ink"),
    ]
    for k, tk in checks:
        lo, hi = tgt[tk]
        val = metrics[k]
        if val < lo or val > hi:
            issues.append(f"{k}={val} (target {lo}..{hi})")
    return issues


def check_video(video_path: Path, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(video_path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    audio = {"has_audio": bool(lufs)}
    if lufs:
        I = float(lufs[-1])
        P = float(peak[-1]) if peak else None
        audio.update({
            "lufs": I,
            "true_peak_db": P,
            "pass": abs(I + 14.5) <= 1.2 and (P is None or P <= -1.2),
        })
        print(f"AUDIO: {I:.2f} LUFS, Peak {P} dBFS -> {'PASS' if audio['pass'] else 'ADJUST (target -14.5 LUFS, <= -1.5 dBTP)'}")
    else:
        print("AUDIO: No audio stream found.")

    sheet = out_dir / f"{video_path.stem}_contact_sheet.jpg"
    dur_probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video_path)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    dur_s = float(dur_probe.stdout.strip() or 20.0) if dur_probe.returncode == 0 else 20.0
    sample_fps = max(0.05, 16.0 / max(1.0, dur_s))
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(video_path),
        "-vf", f"fps={sample_fps:.5f},scale=270:480,tile=4x4:padding=4:margin=4:color=0x111111",
        "-frames:v", "1", "-q:v", "3", str(sheet)
    ], check=False)
    print(f"CONTACT SHEET -> {sheet}")
    return {"audio": audio, "contact_sheet": str(sheet)}


def check_collisions(episode_dir: Path, step: float = 0.2) -> dict:
    render_mjs = Path(__file__).resolve().parent / "render.mjs"
    r = subprocess.run(
        ["node", str(render_mjs), "audit", str(episode_dir), "--step", str(step)],
        capture_output=True, text=True
    )
    out = (r.stdout + "\n" + r.stderr).strip()
    print(out)
    return {"pass": r.returncode == 0, "exit_code": r.returncode, "output": out}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", help="Episode directory to run live 3D zero-clipping collision audit on")
    ap.add_argument("--step", type=float, default=0.2, help="Collision audit time step in seconds (default 0.2)")
    ap.add_argument("--stills", help="Directory containing rendered PNG stills")
    ap.add_argument("--moods", default="", help="Comma-separated mood tag per still (e.g. daylight,lockdown,hallway)")
    ap.add_argument("--video", help="Rendered MP4 to audit")
    ap.add_argument("--out", default=".", help="Output directory for contact sheet / report")
    ap.add_argument("--report", help="Optional JSON report path")
    args = ap.parse_args()

    report = {"collisions": None, "stills": [], "video": None}
    mood_list = [m.strip() for m in args.moods.split(",") if m.strip()]

    if args.episode:
        report["collisions"] = check_collisions(Path(args.episode), args.step)

    if args.stills:
        sdir = Path(args.stills)
        imgs = sorted(list(sdir.glob("*.png")) + list(sdir.glob("*.jpg")))
        print(f"\n{'FILE':<24} {'MOOD':<10} {'LUM':>6} {'SHAD%':>7} {'SAT%':>6} {'CONT':>6} {'INK%':>6}  {'HEX':<8} STATUS")
        print("-" * 92)
        for i, img in enumerate(imgs):
            m = measure_image(img)
            mood = mood_list[i] if i < len(mood_list) else ""
            issues = eval_against_mood(m, mood) if mood else []
            m["mood"] = mood
            m["issues"] = issues
            m["status"] = "PASS" if not issues else "CHECK: " + "; ".join(issues)
            report["stills"].append(m)
            print(
                f"{m['file']:<24} {mood:<10} {m['brightness_100']:>6.1f} {m['shadow_pct']:>6.1f}% "
                f"{m['sat_pct']:>5.1f}% {m['contrast_std']:>6.1f} {m['ink_pct']:>5.1f}%  {m['mean_hex']:<8} {m['status']}"
            )

    if args.video:
        report["video"] = check_video(Path(args.video), Path(args.out))

    if args.report:
        rp = Path(args.report)
        rp.parent.mkdir(parents=True, exist_ok=True)
        rp.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"\nSaved report -> {rp}")

    if report["collisions"] is not None and not report["collisions"]["pass"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
