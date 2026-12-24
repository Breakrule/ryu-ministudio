#!/usr/bin/env python3
"""
Mini Studio — Offline Episode Compiler for `ui-native-motion` (`build_ui.py`)

Copies `render-kit/`, `engine/`, and offline SIL OFL fonts from `Tools/vendor/fonts/`
into `--out-dir`, injects `storyboard.json` and optional `words.json`, and checks
schema integrity so the built directory renders 100% offline.

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  python "SKILL/ui-native-motion/scripts/build_ui.py" `
      --storyboard "SKILL/ui-native-motion/render-kit/storyboard.example.json" `
      --out-dir "Project/1_project/build/ui_web"
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

VALID_THEMES = {"liquid-glass", "retro-95"}
VALID_SCENE_TYPES = {
    "hook-notifications",
    "bento-widgets",
    "retro-95-cascade",
    "interactive-cta",
}


def safe_inline_json(data: object) -> str:
    return json.dumps(data, ensure_ascii=False).replace("</", "<\\/")


def validate_storyboard(sb: dict) -> list[str]:
    errs: list[str] = []
    if not isinstance(sb, dict):
        return ["Storyboard root must be a JSON object"]
    meta = sb.get("meta")
    if not isinstance(meta, dict):
        errs.append("Missing 'meta' object")
    else:
        if float(meta.get("dur", 0) or 0) <= 0:
            errs.append("meta.dur must be > 0")
        if int(meta.get("fps", 0) or 0) <= 0:
            errs.append("meta.fps must be > 0")
    scenes = sb.get("scenes")
    if not isinstance(scenes, list) or not scenes:
        errs.append("Storyboard must define a non-empty 'scenes' array")
    else:
        for i, sc in enumerate(scenes):
            if not isinstance(sc, dict):
                errs.append(f"scenes[{i}] must be an object")
                continue
            th = sc.get("theme", "liquid-glass")
            if th not in VALID_THEMES:
                errs.append(f"scenes[{i}] invalid theme '{th}' (expected {sorted(VALID_THEMES)})")
            st = sc.get("type", "hook-notifications")
            if st not in VALID_SCENE_TYPES:
                errs.append(f"scenes[{i}] invalid type '{st}' (expected {sorted(VALID_SCENE_TYPES)})")
            a, b = sc.get("start"), sc.get("end")
            if not isinstance(a, (int, float)) or not isinstance(b, (int, float)) or b <= a:
                errs.append(f"scenes[{i}] needs numeric start < end")
    return errs


def main() -> int:
    ap = argparse.ArgumentParser(description="Compile a 100% offline ui-native-motion web bundle.")
    ap.add_argument("--storyboard", type=Path, required=True, help="Path to storyboard JSON")
    ap.add_argument("--out-dir", type=Path, required=True, help="Output compiled web directory")
    ap.add_argument("--words", type=Path, default=None, help="Optional faster-whisper words.json for kinetic captions")
    args = ap.parse_args()

    pkg_root = Path(__file__).resolve().parent.parent
    studio_root = pkg_root.parent.parent
    vendor_fonts_src = studio_root / "Tools" / "vendor" / "fonts"
    render_kit_dir = pkg_root / "render-kit"
    engine_dir = pkg_root / "engine"

    if not args.storyboard.is_file():
        print(f"[build_ui] ERROR: storyboard not found: {args.storyboard}", file=sys.stderr)
        return 1
    if not vendor_fonts_src.is_dir():
        print(f"[build_ui] ERROR: vendor fonts directory missing: {vendor_fonts_src}", file=sys.stderr)
        return 1

    sb = json.loads(args.storyboard.read_text(encoding="utf-8"))
    errs = validate_storyboard(sb)
    if errs:
        for e in errs:
            print(f"[build_ui] ERROR: {e}", file=sys.stderr)
        return 1

    words_data = None
    if args.words:
        if not args.words.is_file():
            print(f"[build_ui] ERROR: words file not found: {args.words}", file=sys.stderr)
            return 1
        words_data = json.loads(args.words.read_text(encoding="utf-8"))

    out_dir = args.out_dir.resolve()
    out_engine = out_dir / "engine"
    out_fonts = out_dir / "vendor" / "fonts"
    out_engine.mkdir(parents=True, exist_ok=True)
    out_fonts.mkdir(parents=True, exist_ok=True)

    # Copy engine JS modules
    for js_name in ("presets.js", "ui_engine.js"):
        src = engine_dir / js_name
        if not src.is_file():
            print(f"[build_ui] ERROR: missing engine module {src}", file=sys.stderr)
            return 1
        shutil.copy2(src, out_engine / js_name)

    # Copy offline SIL OFL fonts + fonts.css
    copied_fonts = 0
    for item in vendor_fonts_src.iterdir():
        if item.is_file() and item.suffix.lower() in {".css", ".woff2", ".ttf"}:
            shutil.copy2(item, out_fonts / item.name)
            copied_fonts += 1

    # Write storyboard.json + optional words.json alongside index.html
    (out_dir / "storyboard.json").write_text(json.dumps(sb, indent=2, ensure_ascii=False), encoding="utf-8")
    if words_data is not None:
        (out_dir / "words.json").write_text(json.dumps(words_data, indent=2, ensure_ascii=False), encoding="utf-8")

    # Build index.html with inline JSON slots so both HTTP and file loads work deterministically
    html = (render_kit_dir / "index.html").read_text(encoding="utf-8")
    sb_script = f'<script id="storyboard-data" type="application/json">{safe_inline_json(sb)}</script>'
    words_script = (
        f'<script id="words-data" type="application/json">{safe_inline_json(words_data)}</script>'
        if words_data is not None
        else '<script id="words-data" type="application/json">null</script>'
    )
    html = html.replace("<!-- INLINE_STORYBOARD_SLOT -->", sb_script)
    html = html.replace("<!-- INLINE_WORDS_SLOT -->", words_script)
    (out_dir / "index.html").write_text(html, encoding="utf-8")

    meta = sb.get("meta", {})
    print(
        f"OK: Built ui-native-motion bundle -> {out_dir}\n"
        f"    scenes={len(sb.get('scenes', []))} | dur={meta.get('dur')}s @ {meta.get('fps')}fps | "
        f"fonts={copied_fonts} files | words={'yes' if words_data is not None else 'storyboard captions'}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
