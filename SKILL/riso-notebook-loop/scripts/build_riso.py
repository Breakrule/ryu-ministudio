#!/usr/bin/env python3
"""
Mini Studio — Risograph Zine & Boiling Notebook-Doodle Compiler (`build_riso.py`)

Compiles a self-contained, 100% offline HTML5 Canvas2D web bundle containing:
  - engine/palettes.js & engine/riso_engine.js
  - Offline SIL OFL fonts copied from Tools/vendor/fonts/ (`Lora`, `Fredoka`, `JetBrains Mono`, ...)
  - render-kit/index.html (exposing window.READY, window.DUR, window.FPS, window.seek(t))
  - storyboard.json + inline data.js (zero async race conditions)
  - Optional words.json (kinetic caption alignment) & media audio copy

Usage:
  PYTHONDONTWRITEBYTECODE=1 pw_python.cmd SKILL/riso-notebook-loop/scripts/build_riso.py ^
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
    "Lora-Variable.ttf",
    "Fredoka-Var.ttf",
    "jetbrains-mono-latin-500-normal.woff2",
    "Nunito-Var.ttf",
    "PlusJakartaSans-500.woff2",
    "PlusJakartaSans-800.woff2",
    "inter-500-normal.woff2",
    "inter-600-normal.woff2",
    "inter-700-normal.woff2",
)


def _copy_vendor_fonts(dest_fonts_dir: Path) -> list[str]:
    dest_fonts_dir.mkdir(parents=True, exist_ok=True)
    copied: set[str] = set()
    for fname in REQUIRED_FONTS:
        src = VENDOR_FONTS / fname
        if src.is_file():
            shutil.copy2(src, dest_fonts_dir / fname)
            copied.add(fname)

    # Filter vendor fonts.css to reference ONLY the copied files (zero 404s!)
    src_css = VENDOR_FONTS / "fonts.css"
    out_lines: list[str] = [
        "/* Mini Studio Offline SIL OFL Font Bundle (compiled by build_riso.py) */"
    ]
    if src_css.is_file():
        url_re = re.compile(r"url\(['\"]?\./([^'\")]+)['\"]?\)")
        for line in src_css.read_text(encoding="utf-8").splitlines():
            m = url_re.search(line)
            if m and m.group(1) in copied:
                out_lines.append(line)
    else:
        # Fallback direct @font-face declarations if fonts.css wasn't found
        if "Lora-Variable.ttf" in copied:
            out_lines.append("@font-face { font-family: 'Lora'; font-weight: 400 700; font-style: normal; src: url('./Lora-Variable.ttf') format('truetype'); }")
        if "Fredoka-Var.ttf" in copied:
            out_lines.append("@font-face { font-family: 'Fredoka'; font-weight: 400 700; font-style: normal; src: url('./Fredoka-Var.ttf') format('truetype'); }")
        if "jetbrains-mono-latin-500-normal.woff2" in copied:
            out_lines.append("@font-face { font-family: 'JetBrains Mono'; font-weight: 500; font-style: normal; src: url('./jetbrains-mono-latin-500-normal.woff2') format('woff2'); }")

    (dest_fonts_dir / "fonts.css").write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    return sorted(copied)


def build_riso(
    storyboard_path: Path,
    out_dir: Path,
    words_path: Path | None = None,
    audio_path: Path | None = None,
    palette_override: str | None = None,
    paper_override: str | None = None,
) -> Path:
    if not storyboard_path.is_file():
        raise FileNotFoundError(f"Storyboard JSON not found: {storyboard_path}")

    sb = json.loads(storyboard_path.read_text(encoding="utf-8-sig"))
    if palette_override:
        sb["palette"] = palette_override
    if paper_override:
        sb["paper"] = paper_override

    words_data = None
    if words_path is not None:
        if not words_path.is_file():
            raise FileNotFoundError(f"Words JSON not found: {words_path}")
        raw_w = json.loads(words_path.read_text(encoding="utf-8-sig"))
        words_data = raw_w.get("words", raw_w) if isinstance(raw_w, dict) else raw_w

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "engine").mkdir(parents=True, exist_ok=True)

    # Copy engine + HTML harness
    shutil.copy2(PKG_ROOT / "engine" / "palettes.js", out_dir / "engine" / "palettes.js")
    shutil.copy2(PKG_ROOT / "engine" / "riso_engine.js", out_dir / "engine" / "riso_engine.js")
    shutil.copy2(PKG_ROOT / "render-kit" / "index.html", out_dir / "index.html")

    # Copy offline SIL OFL fonts
    copied_fonts = _copy_vendor_fonts(out_dir / "vendor" / "fonts")

    # Copy optional audio
    if audio_path is not None and audio_path.is_file():
        media_dir = out_dir / "media"
        media_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(audio_path, media_dir / audio_path.name)

    # Write storyboard.json, optional words.json, and inline data.js
    (out_dir / "storyboard.json").write_text(
        json.dumps(sb, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    if words_data is not None:
        (out_dir / "words.json").write_text(
            json.dumps(words_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )

    data_js = (
        "/* Compiled offline data bundle (build_riso.py) */\n"
        f"window.__RISO_STORYBOARD__ = {json.dumps(sb, ensure_ascii=False)};\n"
        f"window.__RISO_WORDS__ = {json.dumps(words_data, ensure_ascii=False)};\n"
    )
    (out_dir / "data.js").write_text(data_js, encoding="utf-8")

    print(
        f"OK  Built riso-notebook-loop -> {out_dir}\n"
        f"    title={sb.get('title', 'Untitled')!r}  dur={sb.get('duration', 12.0)}s  "
        f"fps={sb.get('fps', 24)}  palette={sb.get('palette')}  paper={sb.get('paper')}\n"
        f"    offline fonts copied: {len(copied_fonts)} ({', '.join(copied_fonts[:3])}...)"
    )
    return out_dir


def main() -> None:
    default_sb = PKG_ROOT / "render-kit" / "storyboard.example.json"
    parser = argparse.ArgumentParser(description="Compile a 100% offline Risograph Notebook Loop web bundle.")
    parser.add_argument("--storyboard", type=Path, default=default_sb, help="Path to storyboard JSON")
    parser.add_argument("--words", type=Path, default=None, help="Optional path to words.json for kinetic captions")
    parser.add_argument("--audio", type=Path, default=None, help="Optional audio file to bundle into media/")
    parser.add_argument("--palette", type=str, default=None, help="Optional Risograph palette override")
    parser.add_argument("--paper", type=str, default=None, help="Optional paper stock override")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output directory for compiled offline episode")
    args = parser.parse_args()

    build_riso(
        storyboard_path=args.storyboard,
        out_dir=args.out_dir,
        words_path=args.words,
        audio_path=args.audio,
        palette_override=args.palette,
        paper_override=args.paper,
    )


if __name__ == "__main__":
    main()
