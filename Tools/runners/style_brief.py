#!/usr/bin/env python3
"""Mini Studio — Single-Style Targeted Onboarding Brief (`style_brief.py`).

Replaces loading 4 full studio docs (~11k tokens across 28 styles) with one ~400-token card
for the exact chosen style, parsed live from Tools/REGISTRY.md, SKILL_WRAPPERS.md,
DURATION_GUIDE.md, and Tools/guides/references/INDEX.md.

Usage:
    python "Tools/runners/style_brief.py" --list
    python "Tools/runners/style_brief.py" ps1-retro-3d
    python "Tools/runners/style_brief.py" ricks-style
    python "Tools/runners/style_brief.py" ps2
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[2]
REGISTRY_MD = ROOT / "Tools" / "REGISTRY.md"
WRAPPERS_MD = ROOT / "Tools" / "upgrades" / "SKILL_WRAPPERS.md"
DURATION_MD = ROOT / "Tools" / "guides" / "duration" / "DURATION_GUIDE.md"
INDEX_MD = ROOT / "Tools" / "guides" / "references" / "INDEX.md"
ARTEM_SKILLS_DIR = ROOT / "SKILL" / "artemnovitckii-style-pack" / "skills"

NATIVE_DURATION_ONLY = {"engineering-pixel", "how-it-works-3d", "pixel-animation-v2", "artemnovitckii-style-pack"}


def parse_registry_catalog() -> list[dict[str, str]]:
    """Parse Section 1 tables from Tools/REGISTRY.md."""
    if not REGISTRY_MD.is_file():
        return []
    text = REGISTRY_MD.read_text(encoding="utf-8", errors="replace")
    entries: list[dict[str, str]] = []
    group = ""
    in_sec1 = False
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("## 1."):
            in_sec1 = True
            continue
        if in_sec1 and line.startswith("## 2."):
            break
        if not in_sec1:
            continue
        if line.startswith("### "):
            group = line[4:].strip()
            continue
        if line.startswith("| **`"):
            cells = [c.strip() for c in line.strip("|").split("|")]
            if len(cells) >= 4:
                style_id = cells[0].replace("**", "").strip("` ")
                pkg = cells[1].strip("` ")
                entry = cells[2].strip("` ")
                notes = cells[3].strip()
                entries.append({
                    "group": group,
                    "style_id": style_id,
                    "package": pkg,
                    "entry": entry,
                    "notes": notes,
                })
    return entries


def get_artem_substyles() -> list[str]:
    if not ARTEM_SKILLS_DIR.is_dir():
        return []
    return sorted(p.name for p in ARTEM_SKILLS_DIR.iterdir() if p.is_dir())


def resolve_style(query: str, catalog: list[dict[str, str]]) -> tuple[dict[str, str] | None, str | None]:
    """Return (catalog_entry, optional_substyle)."""
    q = query.strip().lower().lstrip("/")
    if q.startswith("skill/"):
        q = q[6:]
    for item in catalog:
        if q in (item["style_id"].lower(), item["package"].lower()):
            return item, None
    # Check artemnovitckii-style-pack sub-styles
    subs = get_artem_substyles()
    if q in subs:
        pack = next((c for c in catalog if c["package"] == "artemnovitckii-style-pack"), None)
        return pack, q
    # Partial match fallback
    matches = [c for c in catalog if q in c["style_id"].lower() or q in c["package"].lower()]
    if len(matches) == 1:
        return matches[0], None
    return None, None


def extract_wrapper_section(package: str) -> str:
    if not WRAPPERS_MD.is_file():
        return ""
    text = WRAPPERS_MD.read_text(encoding="utf-8", errors="replace")
    sections = re.split(r"(?m)^(?=## \d+\.)", text)
    needle = f"SKILL/{package}".lower()
    alt = f"`{package}`".lower()
    hits = []
    for sec in sections:
        header = sec.splitlines()[0].lower() if sec.splitlines() else ""
        if needle in header or alt in header:
            hits.append(sec.strip())
    return "\n\n".join(hits)


def extract_duration_row(package: str) -> str:
    if package in NATIVE_DURATION_ONLY:
        return "Native duration only (skip Step 1C custom duration prompt)."
    if not DURATION_MD.is_file():
        return ""
    text = DURATION_MD.read_text(encoding="utf-8", errors="replace")
    for line in text.splitlines():
        if line.strip().startswith(f"| **`{package}`**"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 4:
                return f"50-60s: {cells[1]} | 1-10m: {cells[2]} | >10m: {cells[3]}"
    return "Eligible for 50-60s / 1-10m / >10m (see DURATION_GUIDE.md if >60s)."


def extract_index_supplements(package: str) -> str:
    if not INDEX_MD.is_file():
        return ""
    text = INDEX_MD.read_text(encoding="utf-8", errors="replace")
    for line in text.splitlines():
        if line.strip().startswith(f"| **`{package}`**"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 2:
                return cells[1]
    return "DIRECTOR_CHEATSHEET.md, audio_vo_sfx_guide.md, video_delivery_specs.md"


def extract_audio_rule(package: str) -> str:
    if not REGISTRY_MD.is_file():
        return ""
    text = REGISTRY_MD.read_text(encoding="utf-8", errors="replace")
    idx = text.find("## 3. Per-Package Audio")
    if idx == -1:
        return ""
    sec = text[idx:]
    bucket = ""
    hits = []
    for raw in sec.splitlines():
        line = raw.strip()
        if line.startswith("- **") and line.endswith(":**"):
            bucket = line.lstrip("- ").strip("*:")
            continue
        if f"`{package}`" in line:
            hits.append(f"[{bucket}] {line.lstrip('- ').strip()}" if bucket else line.lstrip("- ").strip())
    return " ; ".join(hits) if hits else "Use vo_pipeline.py + score_router.py + earshot + master_audio.py (-14 LUFS)."


def main() -> int:
    ap = argparse.ArgumentParser(description="Print a compact single-style onboarding brief.")
    ap.add_argument("style", nargs="?", help="Style ID, package folder, or artemnovitckii sub-style (e.g. ps1-retro-3d, ricks-style, ps2)")
    ap.add_argument("--list", action="store_true", help="List all 28 active styles grouped compactly")
    args = ap.parse_args()

    catalog = parse_registry_catalog()
    if args.list or not args.style:
        current_group = None
        for item in catalog:
            if item["group"] != current_group:
                current_group = item["group"]
                print(f"\n[{current_group}]")
            print(f"  {item['style_id']:26s} -> SKILL/{item['package']:26s} ({item['entry']})")
        subs = get_artem_substyles()
        if subs:
            print(f"\n[artemnovitckii-style-pack sub-styles ({len(subs)})]: {', '.join(subs)}")
        return 0

    item, sub = resolve_style(args.style, catalog)
    if not item:
        print(f"ERROR: Unknown style '{args.style}'. Run with --list to see valid IDs.", file=sys.stderr)
        return 1

    pkg = item["package"]
    entry_path = item["entry"]
    sub_entry = f"SKILL/{pkg}/skills/{sub}/SKILL.md" if sub else None

    print(f"=== STYLE BRIEF: {item['style_id']}" + (f" / {sub}" if sub else "") + " ===")
    print(f"Group:       {item['group']}")
    print(f"Package:     SKILL/{pkg} (READ-ONLY)")
    print(f"Read First:  {sub_entry or entry_path}")
    if sub_entry:
        print(f"Pack Index:  {entry_path}")
    print(f"Director:    Tools/director/DIRECTOR_CHEATSHEET.md")
    print(f"Spec:        {item['notes']}")
    print(f"Duration:    {extract_duration_row(pkg)}")
    print(f"Audio Rule:  {extract_audio_rule(pkg)}")
    print(f"Supplements: {extract_index_supplements(pkg)}")

    wrapper = extract_wrapper_section(pkg)
    if wrapper:
        print("\n--- Wrapper / Windows Notes (SKILL_WRAPPERS.md) ---")
        print(wrapper)

    target_arg = sub if sub else item["style_id"]
    print("\n--- Fast Token-Lean Commands ---")
    print(f'1. Scaffold:   python "Tools/runners/scaffold_project.py" {target_arg}')
    print('2. DNA Check:  python "Tools/director/episode_ledger.py" suggest')
    print('3. Gate Check: python "Tools/director/storyboard_gate.py" "Project/<N>_project"')
    print('4. Audio CLI:  vo_pipeline.py -> score_router.py -> master_audio.py --sfx-cues "Project/<N>_project/src/sfx_cues.json"')
    print('5. Look Proof: python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/<N>_project/verify/look_proof"')
    print('6. Ship Gate:  python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"')
    return 0


if __name__ == "__main__":
    sys.exit(main())
