#!/usr/bin/env python3
"""
Mini Studio — Blob Comedy Skit Offline Bundle Compiler (`build_blob.py`)

Compiles a 100% offline, self-contained HTML5 Canvas2D web bundle containing:
  - engine/blob_rig.js & engine/skit_engine.js
  - Offline SIL OFL fonts copied from Tools/vendor/fonts/
    (`Fredoka`, `Baloo 2`, `Nunito`, `JetBrains Mono`) + filtered fonts.css (zero 404s)
  - render-kit/index.html (exposing window.READY, window.DUR, window.FPS, window.seek(t))
  - storyboard.json, optional words.json, and inline data.js (zero async race conditions)

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  pw_python.cmd SKILL/blob-comedy-skit/scripts/build_blob.py ^
      --storyboard Project/12_project/src/storyboard.json ^
      --words Project/12_project/assets/vo/words.json ^
      --out-dir Project/12_project/src/episode
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

PKG_ROOT = Path(__file__).resolve().parents[1]
STUDIO_ROOT = PKG_ROOT.parents[1]
VENDOR_FONTS = STUDIO_ROOT / "Tools" / "vendor" / "fonts"

REQUIRED_FONTS = (
    "Fredoka-Var.ttf",
    "Baloo2-Var.ttf",
    "Nunito-Var.ttf",
    "jetbrains-mono-latin-500-normal.woff2",
)


def _copy_vendor_fonts(dest_fonts_dir: Path) -> list[str]:
    dest_fonts_dir.mkdir(parents=True, exist_ok=True)
    copied: set[str] = set()
    for fname in REQUIRED_FONTS:
        src = VENDOR_FONTS / fname
        if src.is_file():
            shutil.copy2(src, dest_fonts_dir / fname)
            copied.add(fname)

    src_css = VENDOR_FONTS / "fonts.css"
    out_lines: list[str] = [
        "/* Mini Studio Offline SIL OFL Font Bundle (compiled by build_blob.py) */"
    ]
    if src_css.is_file():
        url_re = re.compile(r"url\(['\"]?\./([^'\")]+)['\"]?\)")
        for line in src_css.read_text(encoding="utf-8").splitlines():
            m = url_re.search(line)
            if m and m.group(1) in copied:
                out_lines.append(line)
    else:
        if "Fredoka-Var.ttf" in copied:
            out_lines.append("@font-face { font-family: 'Fredoka'; font-weight: 400 700; font-style: normal; src: url('./Fredoka-Var.ttf') format('truetype'); }")
        if "Baloo2-Var.ttf" in copied:
            out_lines.append("@font-face { font-family: 'Baloo 2'; font-weight: 400 800; font-style: normal; src: url('./Baloo2-Var.ttf') format('truetype'); }")
        if "Nunito-Var.ttf" in copied:
            out_lines.append("@font-face { font-family: 'Nunito'; font-weight: 400 800; font-style: normal; src: url('./Nunito-Var.ttf') format('truetype'); }")
        if "jetbrains-mono-latin-500-normal.woff2" in copied:
            out_lines.append("@font-face { font-family: 'JetBrains Mono'; font-weight: 500; font-style: normal; src: url('./jetbrains-mono-latin-500-normal.woff2') format('woff2'); }")

    (dest_fonts_dir / "fonts.css").write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    return sorted(copied)


def build_blob(
    storyboard_path: Path,
    out_dir: Path,
    words_path: Path | None = None,
    audio_path: Path | None = None,
    set_override: str | None = None,
) -> Path:
    if not storyboard_path.is_file():
        raise FileNotFoundError(f"Storyboard JSON not found: {storyboard_path}")

    sb = json.loads(storyboard_path.read_text(encoding="utf-8-sig"))
    if set_override:
        sb["set"] = set_override
        for b in sb.get("beats") or []:
            b["set"] = set_override

    words_data: list = []
    if words_path is not None:
        if not words_path.is_file():
            raise FileNotFoundError(f"Words JSON not found: {words_path}")
        raw_w = json.loads(words_path.read_text(encoding="utf-8-sig"))
        words_data = raw_w.get("words", raw_w) if isinstance(raw_w, dict) else raw_w

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "engine").mkdir(parents=True, exist_ok=True)

    # Copy Canvas2D character rig, scene engine, and offline HTML harness
    shutil.copy2(PKG_ROOT / "engine" / "blob_rig.js", out_dir / "engine" / "blob_rig.js")
    shutil.copy2(PKG_ROOT / "engine" / "skit_engine.js", out_dir / "engine" / "skit_engine.js")
    shutil.copy2(PKG_ROOT / "render-kit" / "index.html", out_dir / "index.html")

    # Copy offline SIL OFL fonts
    copied_fonts = _copy_vendor_fonts(out_dir / "vendor" / "fonts")

    # Copy optional audio file into media/
    if audio_path is not None and audio_path.is_file():
        media_dir = out_dir / "media"
        media_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(audio_path, media_dir / audio_path.name)

    # Write storyboard.json, words.json, and inline data.js (zero async race conditions)
    (out_dir / "storyboard.json").write_text(
        json.dumps(sb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (out_dir / "words.json").write_text(
        json.dumps(words_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    data_js = (
        "// Auto-generated inline episode payload by build_blob.py (100% offline)\n"
        f"window.__BLOB_STORYBOARD__ = {json.dumps(sb, ensure_ascii=False)};\n"
        f"window.__BLOB_WORDS__ = {json.dumps(words_data, ensure_ascii=False)};\n"
    )
    (out_dir / "data.js").write_text(data_js, encoding="utf-8")

    print(f"Built Blob Comedy Skit bundle -> {out_dir}")
    print(f"  Title : {sb.get('title', 'Untitled')} ({sb.get('dur', 12)}s @ {sb.get('fps', 30)}fps)")
    print(f"  Set   : {sb.get('set', 'warm-cream-stage')} | Cast: {len(sb.get('cast') or [])} | Beats: {len(sb.get('beats') or [])}")
    print(f"  Fonts : {', '.join(copied_fonts)}")
    return out_dir


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile a 100% offline Blob Comedy Skit web bundle.")
    parser.add_argument(
        "--storyboard",
        type=Path,
        default=PKG_ROOT / "render-kit" / "storyboard.example.json",
        help="Path to storyboard JSON (defaults to render-kit/storyboard.example.json).",
    )
    parser.add_argument("--words", type=Path, default=None, help="Optional words.json for lip-sync & captions.")
    parser.add_argument("--audio", type=Path, default=None, help="Optional mixed WAV/MP3 to copy into media/.")
    parser.add_argument("--set", dest="set_override", type=str, default=None, help="Optional set override.")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output directory for compiled offline bundle.")
    args = parser.parse_args()

    try:
        build_blob(
            storyboard_path=args.storyboard,
            out_dir=args.out_dir,
            words_path=args.words,
            audio_path=args.audio,
            set_override=args.set_override,
        )
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
