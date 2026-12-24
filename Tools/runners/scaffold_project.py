#!/usr/bin/env python3
"""Mini Studio — Zero-Boilerplate Project & Engine Scaffolder (`scaffold_project.py`).

Saves 20k-50k LLM output tokens per video by:
  1. Creating Project/<N>_project/{src,assets,verify/look_proof,build} safely.
  2. Copying unchanged boilerplate engine/template/shader scripts from SKILL/<pkg>/
     via Python (0 LLM output tokens), while enforcing Zero-Copyright exclusions
     (never copies ricks-style/references/, how-it-works-3d/references/, bedah-klasik Pixabay MP3s, manim/examples/).
  3. Staging offline Tools/vendor/ assets into Project/<N>_project/assets/vendor/
     (keeps 368k-tok three.core.js out of src/ grep scope) and auto-logging their
     MIT / SIL-OFL licenses in assets/ASSET_MANIFEST.json.
  4. Writing compact, gate-ready starter stubs (TREATMENT.md, FACTS.md, timeline.json,
     sfx_cues.json, publish.md) so the agent edits only episode-specific deltas.

Usage:
    python "Tools/runners/scaffold_project.py" ps1-retro-3d
    python "Tools/runners/scaffold_project.py" ricks-style --title "The Bridge That Fell"
    python "Tools/runners/scaffold_project.py" ps2 --project "Project/5_project" --vendor three,gsap
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
from pathlib import Path

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import style_brief  # noqa: E402

PROJECT_ROOT = ROOT / "Project"
VENDOR_ROOT = ROOT / "Tools" / "vendor"

ALWAYS_IGNORE_DIRS = {
    ".git", "__pycache__", "node_modules", ".venv",
    "references", "reference", "examples", "docs", "tests", ".github", ".claude-plugin",
}
ALWAYS_IGNORE_EXTS = {".pyc", ".pyo", ".mp4", ".mov", ".mkv", ".zip"}

# Packages that use Three.js / GSAP / OFL fonts by default
THREE_PKGS = {
    "bedah-klasik", "clay-diorama-3d", "fern-terrain-doc", "iso-cozy-diorama",
    "papercraft", "pov-painted-3d", "ps1-retro-3d", "scale-and-data-race",
}
GSAP_PKGS = {
    "bedah-klasik", "editorial-collage", "handdrawn-cinema", "konten-animasi",
    "motion-graphics", "pixel-animation-v2", "psych-parable", "ui-native-motion",
}
ARTEM_THREE_SUBS = {"ps2", "sims", "roblox", "breakdown", "map-route", "low-poly", "minecraft", "zach-d-films", "zach-3d-films"}


def next_project_dir() -> Path:
    PROJECT_ROOT.mkdir(parents=True, exist_ok=True)
    nums = []
    for p in PROJECT_ROOT.iterdir():
        if p.is_dir():
            m = re.match(r"^(\d+)_project$", p.name)
            if m:
                nums.append(int(m.group(1)))
    nxt = (max(nums) + 1) if nums else 1
    return PROJECT_ROOT / f"{nxt}_project"


def safe_copy_tree(src: Path, dst: Path, extra_blocked_parts: set[str] | None = None, block_mp3: bool = False) -> int:
    """Copy directory tree skipping blocked dirs/extensions; returns file count copied."""
    if not src.is_dir():
        return 0
    copied = 0
    blocked = ALWAYS_IGNORE_DIRS | (extra_blocked_parts or set())
    for p in src.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(src)
        if set(rel.parts[:-1]) & blocked:
            continue
        suf = p.suffix.lower()
        if suf in ALWAYS_IGNORE_EXTS or (block_mp3 and suf == ".mp3"):
            continue
        out = dst / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, out)
        copied += 1
    return copied


def copy_package_engine(pkg: str, sub: str | None, src_dir: Path) -> list[str]:
    """Copy clean boilerplate engine/template files into Project/<N>_project/src/."""
    pkg_dir = ROOT / "SKILL" / pkg
    notes: list[str] = []

    if pkg == "stickman-style":
        # 1 GB repo with 20 styles + 890 audio files: reference in place, never bulk-copy
        notes.append("stickman-style kept in-place (read-only) to avoid duplicating 1 GB asset library; import scripts from SKILL/stickman-style/skills/directing-stickman-videos/scripts/.")
        return notes

    if pkg == "artemnovitckii-style-pack":
        if sub:
            sub_dir = pkg_dir / "skills" / sub
            n = safe_copy_tree(sub_dir, src_dir / sub)
            notes.append(f"Copied SKILL/{pkg}/skills/{sub}/ ({n} files) -> src/{sub}/")
        else:
            notes.append("Specify a sub-style (e.g. `scaffold_project.py ps2`) to copy its template/engine into src/.")
        return notes

    if pkg == "ricks-style":
        # Strictly copy templates/{bridge,audio,scripts} only — NEVER references/frames or sheets!
        for sub_name in ("bridge", "audio", "scripts"):
            s = pkg_dir / "templates" / sub_name
            if s.is_dir():
                n = safe_copy_tree(s, src_dir / sub_name)
                notes.append(f"Copied SKILL/ricks-style/templates/{sub_name}/ ({n} files) -> src/{sub_name}/")
        return notes

    if pkg == "how-it-works-3d":
        # Strictly copy assets/template/ + scripts/ only — NEVER references/frames/!
        n_tpl = safe_copy_tree(pkg_dir / "assets" / "template", src_dir / "template")
        n_scr = safe_copy_tree(pkg_dir / "scripts", src_dir / "scripts")
        notes.append(f"Copied SKILL/how-it-works-3d assets/template ({n_tpl} files) + scripts ({n_scr} files) -> src/ (references/frames skipped)")
        return notes

    if pkg == "manim":
        t = pkg_dir / "templates"
        if t.is_dir():
            n = safe_copy_tree(t, src_dir / "templates")
            notes.append(f"Copied SKILL/manim/templates/ ({n} files) -> src/templates/ (examples/ skipped)")
        return notes

    if pkg == "bedah-klasik":
        n = safe_copy_tree(pkg_dir / "template", src_dir / "template", block_mp3=True)
        n2 = safe_copy_tree(pkg_dir / "kit", src_dir / "kit", block_mp3=True)
        notes.append(f"Copied SKILL/bedah-klasik template+kit ({n + n2} files, purged .mp3s blocked) -> src/")
        return notes

    # Generic clean copy for flagship & standard engines: engine/, scripts/, template/, templates/, render-kit/
    candidates = ("engine", "scripts", "template", "templates", "render-kit", "kit")
    total = 0
    copied_dirs = []
    for c in candidates:
        cand = pkg_dir / c
        if cand.is_dir():
            n = safe_copy_tree(cand, src_dir / c)
            if n:
                total += n
                copied_dirs.append(c)
    if copied_dirs:
        notes.append(f"Copied SKILL/{pkg}/{{{','.join(copied_dirs)}}} ({total} files) -> src/")
    else:
        notes.append(f"No boilerplate engine dirs found in SKILL/{pkg}/ (markdown-only or nested kit).")
    return notes


def stage_vendor(mode: str, pkg: str, sub: str | None, assets_dir: Path) -> list[dict]:
    """Stage offline Tools/vendor/ assets into assets/vendor/ and return ASSET_MANIFEST entries."""
    if mode == "none":
        return []
    wanted: set[str] = set()
    if mode == "auto":
        if pkg in THREE_PKGS or (pkg == "artemnovitckii-style-pack" and sub in ARTEM_THREE_SUBS):
            wanted.add("three")
        if pkg in GSAP_PKGS or (pkg == "artemnovitckii-style-pack" and sub and sub not in ARTEM_THREE_SUBS):
            wanted.add("gsap")
        if wanted:
            wanted.add("fonts")
    elif mode == "all":
        wanted = {"three", "gsap", "fonts"}
    else:
        wanted = {tok.strip().lower() for tok in mode.split(",") if tok.strip()}

    manifest_entries: list[dict] = []
    v_dst = assets_dir / "vendor"

    if "three" in wanted:
        for fname in ("three.module.js", "three.core.js"):
            s = VENDOR_ROOT / "js" / fname
            if s.is_file():
                out = v_dst / "js" / fname
                out.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(s, out)

    if "gsap" in wanted:
        s = VENDOR_ROOT / "js" / "gsap.min.js"
        if s.is_file():
            out = v_dst / "js" / "gsap.min.js"
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, out)

    if "pixelfx" in wanted:
        pfx_core = ROOT / "Tools" / "standalone" / "pixelfx" / "src" / "core"
        if pfx_core.is_dir():
            n_pfx = safe_copy_tree(pfx_core, v_dst / "pixelfx" / "core")
            if n_pfx:
                manifest_entries.append({
                    "file": "assets/vendor/pixelfx/core/",
                    "type": "js-library",
                    "source": "Tools/standalone/pixelfx (https://github.com/patch-gg/pixelfx)",
                    "license": "MIT",
                    "attribution": "MIT License — Patch, Hugo Duprez, rehan-remade (gallery/fonts excluded)",
                    "verified": True,
                })

    if "fonts" in wanted and (VENDOR_ROOT / "fonts").is_dir():
        for f in sorted((VENDOR_ROOT / "fonts").iterdir()):
            if not f.is_file():
                continue
            out = v_dst / "fonts" / f.name
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, out)
            if f.suffix.lower() in {".woff2", ".woff", ".ttf", ".otf"}:
                manifest_entries.append({
                    "file": f"assets/vendor/fonts/{f.name}",
                    "type": f.suffix.lstrip(".").lower(),
                    "source": "Tools/vendor/fonts/ (Mini Studio offline SIL OFL bundle)",
                    "license": "SIL-OFL",
                    "attribution": "SIL Open Font License 1.1 (see Tools/vendor/VENDOR_LICENSES.md)",
                    "verified": True,
                })
    return manifest_entries


def write_lean_stubs(proj_dir: Path, style_id: str, pkg: str, sub: str | None, title: str, vendor_entries: list[dict]) -> None:
    src = proj_dir / "src"
    assets = proj_dir / "assets"
    style_label = f"{style_id}/{sub}" if sub else style_id

    treatment = src / "TREATMENT.md"
    if not treatment.exists():
        treatment.write_text(
            f"# Treatment — {title}\n\n"
            f"- **Style:** `{style_label}` (`SKILL/{pkg}`)\n"
            f"- **One-Sentence Spine:** <Subject> faces <problem>, then <turn>, so viewer discovers <payoff>.\n"
            f"- **Psychology Stack & Rewatch Map:** `<2-3 hooks e.g. Information Gap + Zeigarnik + TAPI/PADAHAL>` | Rewatch Clue: `<0-5s detail>` | Comment Trigger: `<natural prompt>`\n"
            f"- **Episode DNA (9 dims):** style=`{style_label}`, structure=`<pick>`, hook=`<pick>`, palette=`<pick>`, mood=`<pick>`, cast=`<pick>`, camera=`<pick>`, bgm=`<pick>`, interactive=`<pick>`\n"
            f"- **Interactive Mechanic:** `<binary-dilemma | prediction-pause | visual-easter-egg | vs-verdict | next-object-vote | seamless-loop-bridge>`\n\n"
            "## 3 Candidate Structures (Kill 2)\n"
            "1. **Option A (KEPT):** `<structure>` — why it creates tension.\n"
            "2. ~~Option B (KILLED):~~ `<structure>` — why rejected.\n"
            "3. ~~Option C (KILLED):~~ `<structure>` — why rejected.\n\n"
            "## 9-Column Storyboard\n"
            "| # | Time | Shot Size & Camera | Props / Set / Crowd | Character Pose & Eye-Line | Lighting / Shadow / Texture | Spoken VO & Text (Read Time) | SFX / Music / Silence | Guard (Do Not...) |\n"
            "| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n"
            "| 1 | 0.0-3.0s | Hook shot | FG/MG/BG props | Action on frame 1 | Key/fill/rim + shadow | Muted hook >=84px | Impact + bed | No blank fade-in |\n",
            encoding="utf-8",
            newline="\n",
        )

    facts = src / "FACTS.md"
    if not facts.exists():
        facts.write_text(
            f"# Facts & Truth Lock — {title}\n\n"
            "| Claim / Number | Source or Label (`VERIFIED` / `SCHEMATIC` / `ILLUSTRATION`) | Used In Shot |\n"
            "| :--- | :--- | :---: |\n"
            "| `<claim>` | `<source or SCHEMATIC>` | 1 |\n",
            encoding="utf-8",
            newline="\n",
        )

    timeline = src / "timeline.json"
    if not timeline.exists():
        tl_payload = {
            "title": title,
            "fps": 30,
            "width": 1080,
            "height": 1920,
            "duration": 30.0,
            "interactive_mechanic": "prediction-pause",
            "scenes": [
                {
                    "id": "s01_hook",
                    "start": 0.0,
                    "end": 3.0,
                    "camera": "push-in",
                    "reads": [{"what": "Hook title", "from": 0.0, "to": 2.8}],
                    "shots": [{"from": 0.0, "to": 3.0, "text": "Hook caption", "sfx": "whoosh"}],
                }
            ],
        }
        timeline.write_text(json.dumps(tl_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    sfx_cues = src / "sfx_cues.json"
    if not sfx_cues.exists():
        sfx_cues.write_text("[]\n", encoding="utf-8", newline="\n")

    manifest = assets / "ASSET_MANIFEST.json"
    if not manifest.exists():
        mf_payload = {
            "project": proj_dir.name,
            "schema_version": 1,
            "synthetic_ai_media_used": False,
            "assets": vendor_entries,
        }
        manifest.write_text(json.dumps(mf_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    publish = proj_dir / "publish.md"
    if not publish.exists():
        tpl_path = ROOT / "Tools" / "pipeline" / "compliance" / "templates" / "publish_template.md"
        if tpl_path.exists():
            tpl_txt = tpl_path.read_text(encoding="utf-8")
            tpl_txt = (
                tpl_txt.replace("<Episode Title>", title)
                .replace("<style-id>", style_label)
                .replace("Project/<N>_project", f"Project/{proj_dir.name}")
            )
            publish.write_text(tpl_txt, encoding="utf-8", newline="\n")
        else:
            publish.write_text(
                f"# Publish Package — {title}\n\n"
                "## 1. Video Spec & Platform Disclosures\n"
                f"- **Style:** `{style_label}`\n"
                "- **Audience / COPPA (\"Made for Kids\"):** `No — Not Made for Kids`\n"
                "- **Altered or Synthetic Content Disclosure (YouTube):** `No`\n\n"
                "## 2. Title & A/B/C Packaging\n"
                "> `<Primary clean high-CTR title>`\n\n"
                "## 3. Thumbnail Compliance & CTR Synergy\n"
                "- **On-Thumbnail `COVER_TEXT` (`<= 4` words, ZERO words repeated from Title options):** `\"<MAX 4 CLEAN WORDS>\"`\n\n"
                "## 4. Description, Verified Sources & Pinned Comment\n"
                "<2-3 clean lines>\n\n"
                "**Audio & Asset Credits (Provenance: `assets/ASSET_MANIFEST.json`):**\n"
                "- Music: Original procedural / CC0\n\n"
                "## 5. Tags\n"
                "`<clean topic tags>`\n",
                encoding="utf-8",
                newline="\n",
            )


def main() -> int:
    ap = argparse.ArgumentParser(description="Scaffold a lean isolated Mini Studio project with zero LLM boilerplate.")
    ap.add_argument("style", help="Style ID, package folder, or artemnovitckii sub-style")
    ap.add_argument("--project", type=Path, default=None, help="Target folder (default: next Project/<N+1>_project)")
    ap.add_argument("--title", default="Untitled Episode", help="Working episode title")
    ap.add_argument("--no-engine", action="store_true", help="Skip copying boilerplate engine/template files")
    ap.add_argument("--vendor", default="auto", help="Offline vendor staging: auto | none | three | gsap | fonts | all | comma-list")
    ap.add_argument("--force", action="store_true", help="Allow scaffolding into an existing directory")
    args = ap.parse_args()

    catalog = style_brief.parse_registry_catalog()
    item, sub = style_brief.resolve_style(args.style, catalog)
    if not item:
        print(f"ERROR: Unknown style '{args.style}'. Run: python Tools/runners/style_brief.py --list", file=sys.stderr)
        return 1

    proj_dir = (ROOT / args.project if args.project and not args.project.is_absolute() else args.project) if args.project else next_project_dir()
    if proj_dir.exists() and any(proj_dir.iterdir()) and not args.force:
        print(f"ERROR: Project dir already exists and is non-empty: {proj_dir} (pass --force to override)", file=sys.stderr)
        return 1

    for d in (proj_dir / "src", proj_dir / "assets", proj_dir / "verify" / "look_proof", proj_dir / "build"):
        d.mkdir(parents=True, exist_ok=True)

    pkg = item["package"]
    copy_notes = [] if args.no_engine else copy_package_engine(pkg, sub, proj_dir / "src")
    vendor_entries = stage_vendor(args.vendor, pkg, sub, proj_dir / "assets")
    write_lean_stubs(proj_dir, item["style_id"], pkg, sub, args.title, vendor_entries)

    rel_proj = proj_dir.relative_to(ROOT) if proj_dir.is_relative_to(ROOT) else proj_dir
    print(f"=== Scaffolded {rel_proj} ({item['style_id']}" + (f"/{sub}" if sub else "") + ") ===")
    for note in copy_notes:
        print(f"  [ENGINE] {note}")
    print(f"  [VENDOR] Staged into assets/vendor/ ({len(vendor_entries)} OFL font entries logged in ASSET_MANIFEST.json)")
    print("  [STUBS]  src/TREATMENT.md, src/FACTS.md, src/timeline.json, src/sfx_cues.json, publish.md")
    print(f'  [NEXT]   python "Tools/runners/style_brief.py" {sub or item["style_id"]}')
    return 0


if __name__ == "__main__":
    sys.exit(main())
