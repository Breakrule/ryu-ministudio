#!/usr/bin/env python3
"""
Mini Studio — Offline Compiler for `ps1-retro-3d` (`build_ps1.py`)

Compiles a self-contained, 100% offline Three.js r187 5th-Gen Retro Low-Poly 3D
web bundle (`1080x1920 @ 30fps`) into `--out-dir`:
  - Copies `render-kit/index.html` and `engine/{ps1_shaders,ps1_scenes,ps1_engine}.js`
  - Copies `Tools/vendor/js/{three.module.js,three.core.js}` -> `<out-dir>/vendor/js/`
  - Copies `Tools/vendor/fonts/*` -> `<out-dir>/vendor/fonts/`
  - Injects `--storyboard` JSON + optional `--words` JSON into `<out-dir>/episode_config.js`

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  python "SKILL/ps1-retro-3d/scripts/build_ps1.py" ^
      --storyboard "SKILL/ps1-retro-3d/render-kit/storyboard.example.json" ^
      --out-dir "Project/1_project/build/ps1_web"
"""
from __future__ import annotations

import sys

sys.dont_write_bytecode = True

import argparse
import json
import shutil
from pathlib import Path

PKG_ROOT = Path(__file__).resolve().parents[1]
STUDIO_ROOT = PKG_ROOT.parents[1]
VENDOR_JS = STUDIO_ROOT / "Tools" / "vendor" / "js"
VENDOR_FONTS = STUDIO_ROOT / "Tools" / "vendor" / "fonts"
ENGINE_DIR = PKG_ROOT / "engine"
RENDER_KIT = PKG_ROOT / "render-kit"

PRESET_CAMERAS = {
    "night-gas-station": ["cam_wide", "cam_payphone", "cam_kiosk", "cam_cctv"],
    "foggy-corridor": ["cam_hall", "cam_door", "cam_junction", "cam_overhead"],
    "lighthouse-dock": ["cam_pier", "cam_lantern", "cam_beacon", "cam_harbor"],
}


def load_words(words_path: Path | None) -> list[dict]:
    if not words_path or not words_path.is_file():
        return []
    raw = json.loads(words_path.read_text(encoding="utf-8"))
    if isinstance(raw, dict):
        return list(raw.get("words", []))
    if isinstance(raw, list):
        return raw
    return []


def build_ps1(
    storyboard_path: Path,
    out_dir: Path,
    words_path: Path | None = None,
    preset_override: str | None = None,
) -> Path:
    if not storyboard_path.is_file():
        raise FileNotFoundError(f"Storyboard not found: {storyboard_path}")

    sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
    if preset_override and preset_override != sb.get("preset"):
        sb["preset"] = preset_override
        cams = PRESET_CAMERAS.get(preset_override, [])
        for idx, shot in enumerate(sb.get("shots", [])):
            if isinstance(shot, dict):
                shot["preset"] = preset_override
                if cams:
                    shot["camera"] = cams[idx % len(cams)]

    words = load_words(words_path)
    if words:
        sb["words"] = words

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "engine").mkdir(parents=True, exist_ok=True)
    (out_dir / "vendor" / "js").mkdir(parents=True, exist_ok=True)
    (out_dir / "vendor" / "fonts").mkdir(parents=True, exist_ok=True)

    # 1. Copy HTML shell
    shutil.copy2(RENDER_KIT / "index.html", out_dir / "index.html")

    # 2. Copy JS engine modules only (never .py or __pycache__)
    for js_name in ("ps1_shaders.js", "ps1_scenes.js", "ps1_engine.js"):
        src = ENGINE_DIR / js_name
        if not src.is_file():
            raise FileNotFoundError(f"Missing engine module: {src}")
        shutil.copy2(src, out_dir / "engine" / js_name)

    # 3. Copy offline Three.js r187 vendor JS
    for fn in ("three.module.js", "three.core.js"):
        src = VENDOR_JS / fn
        if not src.is_file():
            raise FileNotFoundError(f"Missing vendor JS: {src}")
        shutil.copy2(src, out_dir / "vendor" / "js" / fn)

    # 4. Copy offline SIL OFL font bundle (`fonts.css` + font files)
    if not VENDOR_FONTS.is_dir():
        raise FileNotFoundError(f"Missing vendor fonts directory: {VENDOR_FONTS}")
    for font_file in VENDOR_FONTS.iterdir():
        if font_file.is_file() and font_file.suffix.lower() in (".css", ".woff2", ".ttf"):
            shutil.copy2(font_file, out_dir / "vendor" / "fonts" / font_file.name)

    # 5. Write compiled storyboard JSON + inline episode_config.js
    payload_str = json.dumps(sb, ensure_ascii=False, indent=2)
    (out_dir / "storyboard.json").write_text(payload_str + "\n", encoding="utf-8", newline="\n")
    (out_dir / "episode_config.js").write_text(
        f"window.__PS1_CONFIG__ = {payload_str};\n",
        encoding="utf-8",
        newline="\n",
    )

    return out_dir / "index.html"


def main() -> int:
    ap = argparse.ArgumentParser(description="Compile offline 5th-Gen Retro Low-Poly 3D web stage.")
    ap.add_argument(
        "--storyboard",
        type=Path,
        default=RENDER_KIT / "storyboard.example.json",
        help="Path to storyboard JSON (default: render-kit/storyboard.example.json)",
    )
    ap.add_argument("--words", type=Path, default=None, help="Optional words.json for synced dialogue captions")
    ap.add_argument(
        "--preset",
        default=None,
        choices=["night-gas-station", "foggy-corridor", "lighthouse-dock"],
        help="Optional 3D environment preset override",
    )
    ap.add_argument("--out-dir", type=Path, required=True, help="Output directory for compiled offline web bundle")
    args = ap.parse_args()

    index_path = build_ps1(
        storyboard_path=args.storyboard.resolve(),
        out_dir=args.out_dir.resolve(),
        words_path=args.words.resolve() if args.words else None,
        preset_override=args.preset,
    )
    print(f"OK: Built offline ps1-retro-3d web stage -> {index_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
