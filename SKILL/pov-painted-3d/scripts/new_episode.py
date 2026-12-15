#!/usr/bin/env python3
"""Scaffold a clean POV Painted-3D episode directory outside SKILL/.

Presets:
    classroom  - 18s Room 214 Lockdown showcase (daylight -> lockdown -> hallway -> choice)
    nightshift - 16s Multi-Scene Night-Shift Convenience Store + Apartment showcase
                 (demonstrates CastRegistry cross-scene consistency, custom outfits/accessories,
                  warmNight + neon lighting, POV coffee cup, readable rule note & flashlight!)
    custom     - Clean minimal declarative starter with cast.json + buildCustomScene for ANY topic

Usage:
    python new_episode.py "Project/1_project/src/episode" --preset nightshift --title "Night Shift"
"""
import argparse
import shutil
import sys
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_DIR = SKILL_ROOT / "template"
PRESET_FILES = {
    "classroom": ("episode.js", "cast_classroom.json", "timeline_template.json"),
    "nightshift": ("episode_nightshift.js", "cast_nightshift.json", "timeline_nightshift.json"),
    "custom": ("episode_custom.js", "cast_custom.json", "timeline_template.json"),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("target_dir", help="Destination episode directory (must NOT be inside SKILL/)")
    ap.add_argument("--preset", choices=list(PRESET_FILES.keys()), default="classroom", help="Starter template preset")
    ap.add_argument("--title", default="POV Episode", help="Episode title inserted into index.html")
    ap.add_argument("--force", action="store_true", help="Overwrite existing directory")
    args = ap.parse_args()

    dest = Path(args.target_dir).resolve()
    skill_parent = SKILL_ROOT.parent.resolve()
    if skill_parent in dest.parents or dest == SKILL_ROOT:
        print("ERROR: Refusing to scaffold an episode inside SKILL/. Target Project/<N>_project/src/episode/ instead.", file=sys.stderr)
        sys.exit(2)

    if dest.exists() and not args.force:
        print(f"ERROR: Target already exists: {dest} (pass --force to overwrite)", file=sys.stderr)
        sys.exit(1)

    dest.mkdir(parents=True, exist_ok=True)
    ep_file, cast_file, tl_file = PRESET_FILES[args.preset]

    # Copy core entrypoint + script blueprint + selected preset files normalized to episode.js / cast.json / timeline.json
    shutil.copy2(TEMPLATE_DIR / "index.html", dest / "index.html")
    shutil.copy2(TEMPLATE_DIR / "script_template.md", dest / "script_template.md")
    shutil.copy2(TEMPLATE_DIR / ep_file, dest / "episode.js")
    shutil.copy2(TEMPLATE_DIR / cast_file, dest / "cast.json")
    shutil.copy2(TEMPLATE_DIR / tl_file, dest / "timeline.json")

    idx = dest / "index.html"
    html = idx.read_text(encoding="utf-8")
    html = html.replace("POV Painted 3D — Demo Episode", args.title)
    idx.write_text(html, encoding="utf-8")

    print(f"Scaffolded POV Painted-3D episode (preset={args.preset}) -> {dest}")
    print(f"Cast    : {dest / 'cast.json'} (single source of truth across all scenes)")
    print(f"Preview : node \"{SKILL_ROOT / 'scripts' / 'preview.mjs'}\" \"{dest}\"")
    print(f"Stills  : node \"{SKILL_ROOT / 'scripts' / 'render.mjs'}\" stills \"{dest}\" --at 1.5,5.5,10.5,14.5 --out \"{dest.parent.parent / 'verify' / 'stills'}\"")


if __name__ == "__main__":
    main()
