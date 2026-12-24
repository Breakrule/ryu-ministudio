#!/usr/bin/env python3
"""Mini Studio — Compact Look Proof Contact Sheet Generator (`make_look_proof_sheet.py`).

Stitches 2-12 full-res Look Proof PNG stills into ONE compact labeled JPEG
(`verify/look_proof_sheet.jpg`, ~150-250 KB) so the agent inspects 1 image
instead of opening 6-13 separate 1080x1920 PNGs (cuts vision token burn ~70-85%).

Uses ffmpeg only (zero third-party Python dependencies; runs on system Python or pw_python).

Usage:
    python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/5_project/verify/look_proof"
    python "Tools/pipeline/qc/make_look_proof_sheet.py" still1.png still2.png still3.png --out verify/look_proof_sheet.jpg
"""

from __future__ import annotations

import argparse
import math
import os
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[3]
DEFAULT_FONT = ROOT / "Tools" / "vendor" / "fonts" / "Nunito-Var.ttf"
IMG_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def collect_images(inputs: list[Path]) -> list[Path]:
    imgs: list[Path] = []
    for p in inputs:
        if p.is_dir():
            for f in sorted(p.iterdir()):
                if f.is_file() and f.suffix.lower() in IMG_EXTS and not f.name.lower().endswith("_sheet.jpg"):
                    imgs.append(f)
        elif p.is_file() and p.suffix.lower() in IMG_EXTS:
            imgs.append(p)
    # Deduplicate while preserving order
    seen: set[Path] = set()
    uniq: list[Path] = []
    for p in imgs:
        rp = p.resolve()
        if rp not in seen:
            seen.add(rp)
            uniq.append(p)
    return uniq


def escape_drawtext(val: str) -> str:
    return (
        val.replace("\\", "/")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("%", "\\%")
    )


def build_sheet(images: list[Path], out_path: Path, max_width: int = 1280, cols: int | None = None, quality: int = 4) -> None:
    if not images:
        raise ValueError("No images provided.")
    n = len(images)
    if cols is None:
        if n <= 2:
            cols = n
        elif n <= 6:
            cols = 3
        else:
            cols = 4
    rows = math.ceil(n / cols)
    tile_w = max(240, (max_width // cols) & ~1)

    font_opt = ""
    if DEFAULT_FONT.is_file():
        font_esc = escape_drawtext(str(DEFAULT_FONT))
        font_opt = f"fontfile='{font_esc}':"

    cmd = ["ffmpeg", "-y", "-v", "error"]
    for img in images:
        cmd.extend(["-i", str(img)])

    filters = []
    labels = []
    for idx, img in enumerate(images):
        lbl = escape_drawtext(img.stem[:34])
        chain = (
            f"[{idx}:v]scale={tile_w}:-2:flags=lanczos,"
            f"drawbox=x=0:y=0:w=iw:h=34:color=black@0.72:t=fill,"
            f"drawtext={font_opt}text='{idx + 1}. {lbl}':fontcolor=white:fontsize=16:x=10:y=9[v{idx}]"
        )
        filters.append(chain)
        labels.append(f"[v{idx}]")

    if n == 1:
        fc = f"{filters[0]};[v0]copy[out]"
    else:
        # Stack inputs via concat -> tile (handles mixed counts & clean padding automatically)
        fc = (
            ";".join(filters)
            + f";{''.join(labels)}concat=n={n}:v=1:a=0,"
            + f"tile={cols}x{rows}:padding=8:margin=10:color=0x11151d[out]"
        )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd.extend(["-filter_complex", fc, "-map", "[out]", "-frames:v", "1", "-q:v", str(quality), str(out_path)])
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg look proof sheet failed:\n{proc.stderr}")


def main() -> int:
    ap = argparse.ArgumentParser(description="Stitch Look Proof stills into 1 compact labeled JPEG contact sheet.")
    ap.add_argument("inputs", nargs="+", type=Path, help="Look proof directory (e.g. verify/look_proof) or image files")
    ap.add_argument("--out", type=Path, default=None, help="Output JPEG path (default: <verify>/look_proof_sheet.jpg)")
    ap.add_argument("--max-width", type=int, default=1280, help="Target sheet max width in pixels (default: 1280)")
    ap.add_argument("--cols", type=int, default=None, help="Override column count")
    ap.add_argument("--quality", type=int, default=4, help="FFmpeg JPEG quality 2..10 (lower=sharper, default: 4)")
    ap.add_argument("--max-images", type=int, default=12, help="Max stills to include (default: 12)")
    args = ap.parse_args()

    imgs = collect_images(args.inputs)
    if not imgs:
        print("ERROR: No PNG/JPG stills found in inputs.", file=sys.stderr)
        return 1
    if len(imgs) > args.max_images:
        print(f"WARN: {len(imgs)} stills found; sampling first {args.max_images} (keep Look Proof to 2-6 key beats).")
        imgs = imgs[: args.max_images]
    elif len(imgs) > 6:
        print(f"NOTE: {len(imgs)} stills packed into 1 sheet (target 2-6 key beats for fastest iteration).")

    if args.out:
        out_path = args.out
    elif len(args.inputs) == 1 and args.inputs[0].is_dir():
        parent = args.inputs[0].resolve().parent
        out_path = parent / "look_proof_sheet.jpg"
    else:
        out_path = imgs[0].resolve().parent / "look_proof_sheet.jpg"

    build_sheet(imgs, out_path, max_width=args.max_width, cols=args.cols, quality=args.quality)
    kb = out_path.stat().st_size / 1024.0
    print(f"Look Proof sheet ready -> {out_path} ({len(imgs)} stills, {kb:.0f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
