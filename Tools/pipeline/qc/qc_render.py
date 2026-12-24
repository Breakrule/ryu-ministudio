"""
Mini Studio — Contact-Sheet + 3-Point Safe-Zone + Loudness + VFR QC Generator
Uses ffmpeg + ffprobe only (zero third-party Python dependencies). Optionally chains into
Tools/standalone/video-director/video-director/scripts/qa_video.py when --beats is passed.

Generates inside <out-dir> (default: <video_dir>/verify/):
  1. contact_sheet.jpg   — Full-span 4x4 grid covering 0..100% of any duration (use --full-res for PNG)
  2. safe_zone_check.jpg — 3-frame triptych (10%, 50%, 85%) with unified Shorts/Reels/YouTube UI danger zones
  3. qc_report.md        — Resolution (short-side 1080p gate), CFR/VFR FPS, duration, codecs, LUFS/dBTP checks

Usage:
    python "Tools/pipeline/qc/qc_render.py" "Project/1_project/final.mp4"
    python "Tools/pipeline/qc/qc_render.py" "Project/1_project/final.mp4" --beats "Project/1_project/src/timeline.json"
"""

from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
VD_PY = ROOT / "Tools" / "standalone" / "video-director" / ".venv" / "Scripts" / "python.exe"
VD_QA = ROOT / "Tools" / "standalone" / "video-director" / "video-director" / "scripts" / "qa_video.py"


def probe_video(video_path: Path) -> dict:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_format",
        "-show_streams",
        "-of",
        "json",
        str(video_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {proc.stderr}")
    return json.loads(proc.stdout)


def parse_fps(rate_str: str) -> float:
    if not rate_str:
        return 0.0
    if "/" in rate_str:
        num, den = rate_str.split("/", 1)
        return float(num) / float(den) if float(den) else 0.0
    return float(rate_str)


def measure_loudness(video_path: Path) -> dict:
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-i",
        str(video_path),
        "-af",
        "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    match = re.search(r"\{\s*\"input_i\".*?\}", proc.stderr or "", re.DOTALL)
    if not match:
        return {}
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return {}


def make_contact_sheet(
    video_path: Path, out_path: Path, duration: float, cols: int = 4, rows: int = 4, full_res: bool = False
) -> None:
    """Evenly sample full duration (works accurately for 5s shorts AND 30-min long-form)."""
    total = cols * rows
    fps = total / max(0.5, duration)
    tile_w = 360 if full_res else 280
    vf = f"fps={fps:.6f},scale={tile_w}:-2:flags=lanczos,tile={cols}x{rows}:padding=6:margin=8:color=0x111111"
    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(video_path),
        "-vf",
        vf,
        "-frames:v",
        "1",
    ]
    if not full_res:
        cmd += ["-q:v", "4"]
    cmd.append(str(out_path))
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"contact sheet failed: {proc.stderr}")


def safe_zone_draw_filter(width: int, height: int) -> str:
    """Unified Mini Studio safe-zone overlay (matches Reels/Shorts/TikTok worst-case UI rails)."""
    if height > width:
        # Unified 9:16 safe zone on 1080x1920 -> x: 60..885 (right rail 195px / 18%), y: 250..1500 (top 13%, bot 22%)
        left_x = int(round(width * (60 / 1080)))
        top_h = int(round(height * (250 / 1920)))
        bot_y = int(round(height * (1500 / 1920)))
        bot_h = height - bot_y
        right_w = int(round(width * (195 / 1080)))
        right_x = width - right_w
        right_y = int(round(height * 0.40))
        right_h = bot_y - right_y
        return (
            f"drawbox=x=0:y=0:w={width}:h={top_h}:color=red@0.28:t=fill,"
            f"drawbox=x=0:y={bot_y}:w={width}:h={bot_h}:color=red@0.28:t=fill,"
            f"drawbox=x={right_x}:y={right_y}:w={right_w}:h={right_h}:color=orange@0.32:t=fill,"
            f"drawbox=x={left_x}:y={top_h}:w={right_x - left_x}:h={bot_y - top_h}:color=lime@0.85:t=4"
        )
    # 16:9 YouTube safe title/action margin (5% outer margin + bottom 12% scrubber/captions)
    mx = int(round(width * 0.05))
    my = int(round(height * 0.05))
    bot_h = int(round(height * 0.12))
    return (
        f"drawbox=x=0:y={height - bot_h}:w={width}:h={bot_h}:color=red@0.25:t=fill,"
        f"drawbox=x={mx}:y={my}:w={width - 2 * mx}:h={height - my - bot_h}:color=lime@0.85:t=4"
    )


def make_safe_zone_triptych(
    video_path: Path, out_path: Path, width: int, height: int, duration: float, full_res: bool = False
) -> None:
    """Check 3 timestamps (10% hook, 50% mid, 85% climax/CTA) side by side."""
    ts = [max(0.0, duration * p) for p in (0.10, 0.50, 0.85)]
    draw = safe_zone_draw_filter(width, height)
    scale_part = "" if full_res else ",scale='min(420,iw)':'min(740,ih)':force_original_aspect_ratio=decrease:flags=lanczos"
    fc = (
        f"[0:v]{draw}{scale_part}[v0];"
        f"[1:v]{draw}{scale_part}[v1];"
        f"[2:v]{draw}{scale_part}[v2];"
        f"[v0][v1][v2]hstack=inputs=3[out]"
    )
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-ss", f"{ts[0]:.2f}", "-i", str(video_path),
        "-ss", f"{ts[1]:.2f}", "-i", str(video_path),
        "-ss", f"{ts[2]:.2f}", "-i", str(video_path),
        "-filter_complex", fc,
        "-map", "[out]",
        "-frames:v", "1",
    ]
    if not full_res:
        cmd += ["-q:v", "4"]
    cmd.append(str(out_path))
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"safe zone check failed: {proc.stderr}")


def make_compact_qa_sheet(src_img: Path, dst_img: Path, max_w: int = 1280, max_h: int = 1600) -> bool:
    """Create a token-safe downscaled JPEG copy when qa_video sheets are multi-MB/tall."""
    if not src_img.is_file():
        return False
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(src_img),
        "-vf", f"scale='min({max_w},iw)':'min({max_h},ih)':force_original_aspect_ratio=decrease:flags=lanczos",
        "-frames:v", "1", "-q:v", "4", str(dst_img),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return proc.returncode == 0 and dst_img.is_file()


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate Contact-Sheet, 3-Point Safe-Zone overlay, and QC report.")
    ap.add_argument("video", type=Path, help="Path to rendered video file (.mp4)")
    ap.add_argument("--out-dir", type=Path, default=None, help="Output directory (default: <video_dir>/verify)")
    ap.add_argument("--beats", type=Path, default=None, help="Optional timeline.json to chain video-director qa_video.py")
    ap.add_argument("--full-res", action="store_true", help="Export lossless full-res PNGs instead of compact JPEGs")
    args = ap.parse_args()

    if not args.video.exists():
        print(f"File not found: {args.video}", file=sys.stderr)
        sys.exit(1)

    out_dir = args.out_dir or (args.video.parent / "verify")
    out_dir.mkdir(parents=True, exist_ok=True)

    meta = probe_video(args.video)
    fmt = meta.get("format", {})
    streams = meta.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), {})
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    width = int(v_stream.get("width", 0))
    height = int(v_stream.get("height", 0))
    short_side = min(width, height)
    r_fps = parse_fps(v_stream.get("r_frame_rate", "0/1"))
    avg_fps = parse_fps(v_stream.get("avg_frame_rate", "0/1"))
    fps = avg_fps or r_fps
    is_vfr = bool(r_fps and avg_fps) and abs(r_fps - avg_fps) / max(r_fps, 1e-6) > 0.01
    duration = float(fmt.get("duration", 0.0))
    size_mb = float(fmt.get("size", 0)) / (1024 * 1024)

    ext = "png" if args.full_res else "jpg"
    contact_path = out_dir / f"contact_sheet.{ext}"
    safe_path = out_dir / f"safe_zone_check.{ext}"
    report_path = out_dir / "qc_report.md"

    make_contact_sheet(args.video, contact_path, duration, full_res=args.full_res)
    make_safe_zone_triptych(args.video, safe_path, width, height, duration, full_res=args.full_res)
    loud = measure_loudness(args.video) if a_stream else {}

    checks = []
    if short_side >= 1080:
        checks.append(f"- [PASS] Resolution: {width}x{height} (short side {short_side}px >= 1080p)")
    else:
        checks.append(f"- [WARN] Below 1080p: {width}x{height} (short side {short_side}px < 1080px)")

    if fps >= 24.0:
        checks.append(f"- [PASS] Frame rate: {fps:.2f} fps (avg={avg_fps:.2f}, r={r_fps:.2f})")
    else:
        checks.append(f"- [WARN] Low frame rate: {fps:.2f} fps")

    if is_vfr:
        checks.append(f"- [WARN] Variable frame rate (VFR) detected: r_fps={r_fps:.2f} vs avg_fps={avg_fps:.2f} (conform to CFR)")
    else:
        checks.append("- [PASS] Constant frame rate (CFR)")

    pix_fmt = v_stream.get("pix_fmt", "unknown")
    if pix_fmt == "yuv420p":
        checks.append("- [PASS] Pixel format: yuv420p")
    else:
        checks.append(f"- [WARN] Non-standard pixel format: {pix_fmt} (expected yuv420p)")

    if not a_stream:
        checks.append("- [WARN] No audio stream detected")
    elif loud:
        lufs = float(loud.get("input_i", "-inf"))
        tp = float(loud.get("input_tp", "-inf"))
        lra = float(loud.get("input_lra", "0.0"))
        if not math.isfinite(lufs):
            checks.append("- [WARN] Audio stream appears completely silent (-inf LUFS)")
        else:
            lufs_status = "PASS" if -16.0 <= lufs <= -12.5 else "WARN"
            tp_status = "PASS" if (math.isfinite(tp) and tp <= -0.8) else "WARN"
            checks.append(f"- [{lufs_status}] Integrated loudness: {lufs:.1f} LUFS (target: -14.0 LUFS)")
            checks.append(f"- [{tp_status}] True peak: {tp:.1f} dBTP (target: <= -1.0 dBTP)")
            checks.append(f"- [INFO] Loudness range (LRA): {lra:.1f} LU")

    vd_note = ""
    if args.beats and args.beats.is_file() and VD_PY.is_file() and VD_QA.is_file():
        vd_out = out_dir / "video_director_qa"
        vd_proc = subprocess.run(
            [str(VD_PY), str(VD_QA), str(args.video), "--out", str(vd_out), "--beats", str(args.beats)],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        vd_status = "PASS" if vd_proc.returncode == 0 else f"ISSUES (exit {vd_proc.returncode})"
        checks.append(f"- [{vd_status}] video-director deep QA (`{vd_out.name}/report.md`)")
        compact_notes = []
        for raw_name, compact_name in (("phone_sheet.jpg", "phone_sheet_compact.jpg"), ("beats_sheet.jpg", "beats_sheet_compact.jpg")):
            raw_p = vd_out / raw_name
            cmp_p = vd_out / compact_name
            if raw_p.is_file() and make_compact_qa_sheet(raw_p, cmp_p):
                compact_notes.append(f"`{vd_out.name}/{compact_name}` ({cmp_p.stat().st_size // 1024} KB)")
        extra_cmp = f"; token-safe sheets: {', '.join(compact_notes)}" if compact_notes else ""
        vd_note = f"- Deep QA report (hook sheet, 360px phone sheet, pops/freezes/cuts): `{vd_out.name}/report.md`{extra_cmp}"

    orientation = "Vertical 9:16 (Shorts/Reels/TikTok)" if height > width else "Landscape 16:9 (YouTube)"
    report = [
        f"# Mini Studio QC Report — {args.video.name}",
        "",
        "## Technical Summary",
        f"- **File:** `{args.video}` ({size_mb:.2f} MB)",
        f"- **Format:** {orientation} — `{width}x{height}` @ `{fps:.2f} fps`, `{duration:.2f}s`",
        f"- **Video Codec:** `{v_stream.get('codec_name', 'unknown')}` (`{pix_fmt}`)",
        f"- **Audio Codec:** `{a_stream.get('codec_name', 'none') if a_stream else 'none'}`"
        + (f" (`{a_stream.get('sample_rate', '?')} Hz`, `{a_stream.get('channels', '?')} ch`)" if a_stream else ""),
        "",
        "## Automated Checks",
        *checks,
        "",
        "## Visual Artifacts",
        f"- Contact sheet (4x4 full-duration): `{contact_path.name}`",
        f"- Safe-zone 3-point triptych (10% / 50% / 85%; green = safe, red/orange = UI overlap): `{safe_path.name}`",
    ]
    if vd_note:
        report.append(vd_note)
    report.append("")
    report_path.write_text("\n".join(report), encoding="utf-8")
    print(f"QC complete -> {report_path}")


if __name__ == "__main__":
    main()
