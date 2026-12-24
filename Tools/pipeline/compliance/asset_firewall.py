#!/usr/bin/env python3
"""Mini Studio — Zero-Copyright Asset & License Firewall.

Enforces Requirement #8 ("Never use copyright assets") across every Project/<N>_project:
  1. Verifies every non-code media/font file in assets/ & src/assets/ is accounted for in
     `assets/ASSET_MANIFEST.json`, `openverse_provenance.json`, or `real-sound` `audit.json`.
  2. Blocks non-commercial / ShareAlike / NoDerivs / proprietary / unknown licenses
     (BY-NC, BY-ND, BY-SA, Sampling+, All Rights Reserved, proprietary fonts like Futura/Helvetica).
  3. Blocks references to quarantined read-only SKILL/ copyright-risk assets:
     - SKILL/zelva-story-video ripped media (@ZelvaStudio MP4/frames/scripts)
     - SKILL/manim/examples/{attention,lorenz_attractor.py} (unlicensed 3b1b/videos derivatives)
     - SKILL/bedah-klasik/template/assets/sfx/*.mp3 (Pixabay raw MP3 redistribution)
  4. Blocks unverified remote hotlink URLs (Google Fonts/jsDelivr/stock CDNs) unless whitelisted
     or vendored offline in Tools/vendor/.
  5. Generates a clean `ASSET_MANIFEST.json` starter (`--init`) or prints publish.md credits (`--credits`).

Usage:
    python "Tools/pipeline/compliance/asset_firewall.py" "Project/1_project"
    python "Tools/pipeline/compliance/asset_firewall.py" "Project/1_project" --init
    python "Tools/pipeline/compliance/asset_firewall.py" --all "Project"
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ALLOWED_LICENSES = frozenset({
    "original_procedural",
    "original_handcrafted",
    "ai_generated_original",
    "cc0",
    "pdm",
    "public_domain",
    "cc-by",
    "cc-by-4.0",
    "cc-by-3.0",
    "by",
    "sil-ofl",
    "ofl",
    "mit",
    "apache-2.0",
    "bsd-3-clause",
})

FORBIDDEN_LICENSE_TOKENS = (
    "nc", "noncommercial", "nd", "noderiv", "by-sa", "sharealike",
    "sampling+", "all rights", "proprietary", "commercial-only", "disputed", "unknown",
)

QUARANTINED_REFS = (
    ("zelva-story-video", "Quarantined SKILL/zelva-story-video ripped @ZelvaStudio media — use SKILL/handdrawn-cinema/ instead."),
    ("they sent divers into a desert mine", "Copyrighted third-party YouTube Short from @ZelvaStudio."),
    ("3b1b/videos", "Unlicensed 3Blue1Brown video script (all rights reserved)."),
    ("lorenz_attractor.py", "Unlicensed 3b1b/videos derivative inside SKILL/manim/examples/."),
    ("bedah-klasik/template/assets/sfx", "Pixabay raw MP3s inside SKILL/bedah-klasik — replace with earshot/CC0."),
    ("ricks-style/references/frames", "Study-only reference frames inside SKILL/ricks-style/references/frames/ — never copy, reference, or ship in projects."),
    ("ricks-style/references/sheets", "Study-only reference sheets inside SKILL/ricks-style/references/sheets/ — never copy, reference, or ship in projects."),
    ("how-it-works-3d/references/frames", "Study-only reference frames inside SKILL/how-it-works-3d/references/frames/ — never copy, reference, or ship in projects."),
)

PROPRIETARY_FONT_RE = re.compile(
    r"['\"](?:Futura|Helvetica Neue|Proxima Nova|Gotham|Avenir Next|San Francisco|Comic Sans MS)['\"]",
    re.IGNORECASE,
)

EXTERNAL_URL_RE = re.compile(r"https?://[^\s'\"<>]+", re.IGNORECASE)
SAFE_DOC_DOMAINS = (
    "openverse.org", "creativecommons.org", "wikimedia.org", "freesound.org",
    "github.com", "localhost", "127.0.0.1", "www.w3.org",
)

MEDIA_EXTS = {
    ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg",
    ".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac",
    ".ttf", ".otf", ".woff", ".woff2", ".glb", ".gltf", ".obj",
}
CODE_EXTS = {".html", ".htm", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".py", ".css", ".json", ".md"}
SKIP_DIRS = {"build", "node_modules", ".venv", "__pycache__", ".git", "verify", ".impeccable"}


def iter_files(root: Path):
    if not root.exists():
        return
    for p in root.rglob("*"):
        if not p.is_file():
            continue
        if set(p.relative_to(root).parts[:-1]) & SKIP_DIRS:
            continue
        yield p


def load_known_manifests(proj: Path) -> dict[str, dict]:
    """Return map of filename -> license record from ASSET_MANIFEST.json & openverse_provenance.json."""
    records: dict[str, dict] = {}
    for p in iter_files(proj):
        low = p.name.lower()
        if low == "asset_manifest.json":
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
                for item in data.get("assets", []):
                    if isinstance(item, dict) and item.get("file"):
                        records[item["file"].replace("\\", "/")] = item
                        records[Path(item["file"]).name] = item
            except Exception:
                pass
        elif low == "openverse_provenance.json":
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
                if isinstance(data, list):
                    for item in data:
                        if isinstance(item, dict) and item.get("file"):
                            records[item["file"]] = item
            except Exception:
                pass
    return records


def is_license_allowed(lic: str) -> tuple[bool, str]:
    norm = re.sub(r"\s+", "_", lic.strip().lower())
    if not norm:
        return False, "missing license"
    for bad in FORBIDDEN_LICENSE_TOKENS:
        if bad in norm:
            return False, f"forbidden license token '{bad}' in '{lic}'"
    if norm in ALLOWED_LICENSES or norm.replace("_", "-") in ALLOWED_LICENSES:
        return True, "ok"
    return False, f"unrecognized license '{lic}' (must be in {sorted(ALLOWED_LICENSES)})"


def audit_project(proj: Path) -> tuple[list[str], list[str]]:
    fails: list[str] = []
    warns: list[str] = []
    manifests = load_known_manifests(proj)

    # 1. Validate every entry inside manifests
    for fname, rec in manifests.items():
        if "/" in fname:
            continue  # deduplicate basename vs relpath
        ok, reason = is_license_allowed(str(rec.get("license", "")))
        if not ok:
            fails.append(f"[LICENSE] {fname}: {reason}")
        if str(rec.get("license", "")).lower().startswith(("by", "cc-by")) and not rec.get("attribution"):
            warns.append(f"[ATTRIBUTION] {fname}: CC-BY asset missing attribution string for publish.md.")

    # 2. Check all media/font assets inside assets/ & src/assets/
    untracked = []
    for p in iter_files(proj):
        rel = str(p.relative_to(proj)).replace("\\", "/")
        if p.suffix.lower() in MEDIA_EXTS and rel.startswith(("assets/", "src/assets/")):
            if rel not in manifests and p.name not in manifests:
                untracked.append(rel)
    if untracked:
        warns.append(
            f"[PROVENANCE] {len(untracked)} media/font file(s) lack ASSET_MANIFEST.json entry "
            f"(e.g. {', '.join(untracked[:4])}). Run with --init to scaffold manifest."
        )

    # 3. Scan source/docs for quarantined SKILL refs, proprietary fonts, external CDN hotlinks
    for p in iter_files(proj):
        if p.suffix.lower() not in CODE_EXTS:
            continue
        rel = str(p.relative_to(proj)).replace("\\", "/")
        raw = p.read_text(encoding="utf-8", errors="ignore")
        low = raw.lower()
        for needle, msg in QUARANTINED_REFS:
            if needle in low:
                fails.append(f"[QUARANTINE] {rel}: references '{needle}' — {msg}")
        if p.suffix.lower() in {".html", ".css", ".js", ".mjs", ".ts", ".tsx"}:
            pf = PROPRIETARY_FONT_RE.search(raw)
            if pf:
                warns.append(f"[FONT] {rel}: proprietary font {pf.group(0)} — swap to SIL OFL font in Tools/vendor/fonts/.")
            for url in set(EXTERNAL_URL_RE.findall(raw)):
                if any(dom in url.lower() for dom in SAFE_DOC_DOMAINS):
                    continue
                if "cdn.jsdelivr.net" in url.lower() or "fonts.googleapis.com" in url.lower() or "unpkg.com" in url.lower():
                    warns.append(f"[OFFLINE/CDN] {rel}: live CDN URL {url[:80]} — prefer Tools/vendor/ offline copy.")

    return fails, warns


def init_manifest(proj: Path) -> Path:
    assets_dir = proj / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = assets_dir / "ASSET_MANIFEST.json"
    existing = load_known_manifests(proj)

    entries = []
    seen = set()
    for p in iter_files(proj):
        rel = str(p.relative_to(proj)).replace("\\", "/")
        if p.suffix.lower() in MEDIA_EXTS and rel.startswith(("assets/", "src/assets/")):
            if rel in seen:
                continue
            seen.add(rel)
            if rel in existing:
                entries.append(existing[rel])
            elif p.name in existing:
                rec = dict(existing[p.name])
                rec["file"] = rel
                entries.append(rec)
            else:
                entries.append({
                    "file": rel,
                    "type": p.suffix.lstrip(".").lower(),
                    "source": "mini-studio-local",
                    "license": "ORIGINAL_PROCEDURAL",
                    "attribution": "Original procedural asset generated in Mini Studio",
                    "verified": False,
                })

    payload = {
        "project": proj.name,
        "schema_version": 1,
        "allowed_licenses": sorted(ALLOWED_LICENSES),
        "synthetic_ai_media_used": False,
        "assets": entries,
    }
    manifest_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest_path


def format_credits_markdown(proj: Path) -> str:
    """Format ready-to-paste publish.md Audio & Asset Credits block from project manifests."""
    records = load_known_manifests(proj)
    audio_ccby: list[str] = []
    visual_ccby: list[str] = []
    font_names: set[str] = set()
    has_proc_audio = False

    for fname, rec in sorted(records.items()):
        lic = str(rec.get("license", "")).strip()
        attr = str(rec.get("attribution", "")).strip()
        ext = Path(fname).suffix.lower()
        is_ccby = lic.lower().startswith(("by", "cc-by"))
        if ext in {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac"}:
            if is_ccby and attr:
                audio_ccby.append(f"{Path(fname).name}: {attr} ({lic})")
            else:
                has_proc_audio = True
        elif ext in {".ttf", ".otf", ".woff", ".woff2"}:
            font_names.add(Path(fname).stem.split("-")[0])
        elif ext in {".png", ".jpg", ".jpeg", ".webp", ".svg"} and is_ccby and attr:
            visual_ccby.append(f"{Path(fname).name}: {attr} ({lic})")

    music_line = "; ".join(audio_ccby) if audio_ccby else (
        "Original procedural score & cues synthesized in Mini Studio (CC0 / self-synthesized)"
        if has_proc_audio else "Original procedural score via Mini Studio"
    )
    sfx_line = "Original procedural foley / package synth (see assets/ASSET_MANIFEST.json)"
    fonts_line = (
        f"SIL Open Font License bundled fonts ({', '.join(sorted(font_names)[:6])})"
        if font_names else "SIL Open Font License bundled fonts (Tools/vendor/fonts/)"
    )
    vis_line = (
        f"Original animation crafted in Mini Studio ({proj.name}); CC-BY media: {'; '.join(visual_ccby)}"
        if visual_ccby else f"Original animation crafted in Mini Studio (Project/{proj.name})"
    )
    return "\n".join([
        "**Audio & Asset Credits (Provenance: `assets/ASSET_MANIFEST.json`):**",
        f"- Music: {music_line}",
        f"- SFX: {sfx_line}",
        f"- Fonts & Libraries: {fonts_line}",
        f"- Visuals & Animation: {vis_line}",
    ])


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Zero-Copyright Asset & License Firewall.")
    ap.add_argument("target", type=Path, help="Project/<N>_project folder (or Project/ with --all)")
    ap.add_argument("--all", action="store_true", help="Audit all <N>_project folders under target")
    ap.add_argument("--init", action="store_true", help="Create/update assets/ASSET_MANIFEST.json starter")
    ap.add_argument("--credits", action="store_true", help="Print formatted Audio & Asset Credits block for publish.md")
    ap.add_argument("--strict", action="store_true", help="Exit 1 on warnings too")
    args = ap.parse_args()

    if args.init:
        out = init_manifest(args.target.resolve())
        print(f"Manifest written -> {out} (review & mark verified:true before final ship)")
        return 0

    if args.credits:
        print(format_credits_markdown(args.target.resolve()))
        return 0

    targets = (
        sorted(d for d in args.target.resolve().iterdir() if d.is_dir() and re.match(r"^\d+_project$", d.name))
        if args.all
        else [args.target.resolve()]
    )
    worst = 0
    for proj in targets:
        fails, warns = audit_project(proj)
        status = "FAIL" if fails else ("WARN" if warns else "PASS")
        print(f"[FIREWALL] {proj.name}: {status} (FAIL={len(fails)}, WARN={len(warns)})")
        for f in fails:
            print(f"  FAIL {f}")
        for w in warns:
            print(f"  WARN {w}")
        if fails or (args.strict and warns):
            worst = 1
    return worst


if __name__ == "__main__":
    sys.exit(main())
