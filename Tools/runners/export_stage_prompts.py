#!/usr/bin/env python3
"""Mini Studio — 0-Token Stage 1 & Stage 2 Outside-Agent Prompt Exporter.

Generates self-contained, copy-ready prompt packs inside Project/<N>_project/build/prompts/
so the user can optionally offload Stage 1 (Direction & Shared Core) or Stage 2 (Per-Scene
Code Fill) to an external AI agent without losing visual continuity, audio sync, safe zones,
or copyright/Green-Dollar compliance.

Subcommands:
  stage1  Export Stage 1 prompt (TREATMENT.md + FACTS.md + SHARED_CORE_SPEC.md)
  stage2  Export per-scene Stage 2 prompts + stage2_manifest.json (after Audio + Shared Core lock)

Usage:
  python "Tools/runners/export_stage_prompts.py" stage1 "Project/4_project" --style ui-native-motion --topic "Why Airports Hide Clocks"
  python "Tools/runners/export_stage_prompts.py" stage2 "Project/4_project"
  python "Tools/runners/export_stage_prompts.py" stage2 "Project/4_project" --scene s02_turn --create-slots
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import style_brief  # noqa: E402

LEDGER_PATH = ROOT / "Project" / "STUDIO_LEDGER.json"
VENDOR_FONTS_DIR = ROOT / "Tools" / "vendor" / "fonts"

# Styles with shared continuous 3D worlds that should split by concern (set/props/takes)
# rather than independent scene files unless a strict shared world rig is already locked.
CONTINUOUS_3D_PKGS = {
    "ricks-style",
    "ps1-retro-3d",
    "iso-cozy-diorama",
    "clay-diorama-3d",
    "papercraft",
    "pov-painted-3d",
    "bedah-klasik",
    "engineering-pixel",
    "how-it-works-3d",
    "fern-terrain-doc",
    "robmotion",
}
CONTINUOUS_3D_ARTEM_SUBS = {
    "ps2",
    "sims",
    "roblox",
    "breakdown",
    "map-route",
    "low-poly",
    "minecraft",
    "zach-d-films",
    "zach-3d-films",
}

BANNED_TRADEMARKS = (
    "Roblox, Minecraft, Kurzgesagt, Zach D Films, ZelvaStudio, Ricks Clips, "
    "Studio Ghibli, Sims, PlayStation, Vox"
)
BANNED_SLOP_OPENERS = (
    "In today's video, In this video, Let's dive in, Hey guys welcome back, "
    "Buckle up, Have you ever wondered, Di video kali ini, Mari kita bahas"
)
BANNED_PROPRIETARY_FONTS = "Futura, Helvetica Neue, Proxima Nova, Gotham, Avenir Next, San Francisco, Comic Sans MS"
BANNED_0_15_TERMS = "murder, suicide, self-harm, blood, gore, corpse, pembunuhan, bunuh diri, darah, mayat, sadis"

INTERACTIVE_MECHANICS = (
    "binary-dilemma | prediction-pause | visual-easter-egg | "
    "vs-verdict | next-object-vote | seamless-loop-bridge"
)
STORY_STRUCTURES = (
    "mystery-box | mechanism-peel | before-after-turn | "
    "countdown-escalation | two-perspective-collision | parable-to-mirror"
)


def resolve_project(raw: str) -> Path:
    p = Path(raw)
    if not p.is_absolute():
        p = ROOT / p
    return p.resolve()


def safe_project_relpath(proj: Path, rel_str: str) -> Path:
    """Resolve a relative path strictly inside proj (blocks path traversal)."""
    cleaned = rel_str.replace("\\", "/").lstrip("/")
    candidate = (proj / cleaned).resolve()
    try:
        candidate.relative_to(proj.resolve())
    except ValueError as exc:
        raise ValueError(f"Path escapes project root: {rel_str}") from exc
    return candidate


def safe_zone_for(width: int, height: int) -> dict[str, Any]:
    if width < height:
        return {
            "aspect": "9:16",
            "w": width,
            "h": height,
            "box": "x: 60..885, y: 250..1500",
            "type_scale": "hook >= 84px, CTA >= 48px, body >= 32px, floor >= 24px",
        }
    return {
        "aspect": "16:9",
        "w": width,
        "h": height,
        "box": "x: 96..1824, y: 54..950",
        "type_scale": "hook >= 72px, CTA >= 44px, body >= 32px, floor >= 24px",
    }


def list_offline_fonts() -> list[str]:
    if not VENDOR_FONTS_DIR.is_dir():
        return []
    return sorted(
        f.name
        for f in VENDOR_FONTS_DIR.iterdir()
        if f.is_file() and f.suffix.lower() in {".woff2", ".woff", ".ttf", ".otf"}
    )


def load_recent_ledger(limit: int = 3) -> list[dict[str, Any]]:
    if not LEDGER_PATH.is_file():
        return []
    try:
        data = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
        eps = data.get("episodes", [])
        if isinstance(eps, list):
            return eps[-limit:]
    except Exception:
        pass
    return []


def infer_style_from_treatment(proj: Path) -> str | None:
    tpath = proj / "src" / "TREATMENT.md"
    if not tpath.is_file():
        return None
    text = tpath.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"(?im)\*\*Style:\*\*\s*`([^`]+)`", text)
    if m:
        val = m.group(1).strip()
        return val.split("/")[-1] if "/" in val else val
    m2 = re.search(r"(?im)style\s*=\s*`([^`]+)`", text)
    if m2:
        val = m2.group(1).strip()
        return val.split("/")[-1] if "/" in val else val
    return None


def classify_split_mode(pkg: str | None, sub: str | None) -> tuple[str, str]:
    if not pkg:
        return "scene", "Modular per-scene slots (`src/scenes/<scene_id>.<ext>`)."
    if pkg in CONTINUOUS_3D_PKGS or (pkg == "artemnovitckii-style-pack" and sub in CONTINUOUS_3D_ARTEM_SUBS):
        return (
            "concern",
            "CONTINUOUS 3D WORLD WARNING: This style shares one 3D set/rig across shots. "
            "Lock `src/shared/` (world, rig, lighting, camera helpers) in Stage 1 first, "
            "and split Stage 2 strictly by concern (`set` / `props` / `camera takes`) or keep coupled 3D world in Antigravity.",
        )
    return (
        "scene",
        "Modular per-scene / config-driven style: safe for Stage 2 split-by-scene offload once Shared Core + Audio are locked.",
    )


def read_compact_excerpt(path: Path, max_chars: int = 9000) -> str:
    if not path.is_file():
        return ""
    raw = path.read_text(encoding="utf-8", errors="replace").strip()
    if len(raw) <= max_chars:
        return raw
    return raw[:max_chars].rstrip() + f"\n\n... [truncated at {max_chars} chars; full file: {path.name}]"


def is_placeholder_treatment(text: str) -> bool:
    return "<Subject> faces <problem>" in text and "Option A (KEPT)" in text


def cmd_stage1(args: argparse.Namespace) -> int:
    proj = resolve_project(args.project)
    if not proj.exists():
        print(f"ERROR: Project directory does not exist: {proj}", file=sys.stderr)
        print('Run scaffold first: python "Tools/runners/scaffold_project.py" <style_id>', file=sys.stderr)
        return 1

    catalog = style_brief.parse_registry_catalog()
    style_query = args.style or infer_style_from_treatment(proj)
    if not style_query:
        print("ERROR: --style is required (could not infer style from src/TREATMENT.md).", file=sys.stderr)
        return 1

    item, sub = style_brief.resolve_style(style_query, catalog)
    if not item:
        print(f"ERROR: Unknown style '{style_query}'. Run: python Tools/runners/style_brief.py --list", file=sys.stderr)
        return 1

    pkg = item["package"]
    style_label = f"{item['style_id']}/{sub}" if sub else item["style_id"]
    split_mode, split_note = classify_split_mode(pkg, sub)

    w, h = (1080, 1920) if args.aspect == "9:16" else (1920, 1080)
    sz = safe_zone_for(w, h)
    fonts = list_offline_fonts()
    recent = load_recent_ledger(limit=3)

    skill_doc_rel = f"SKILL/{pkg}/skills/{sub}/SKILL.md" if sub else item["entry"]
    skill_doc_path = ROOT / skill_doc_rel
    skill_excerpt = read_compact_excerpt(skill_doc_path, max_chars=8500) if args.include_skill_doc else ""

    wrapper_notes = style_brief.extract_wrapper_section(pkg)
    audio_rule = style_brief.extract_audio_rule(pkg)
    duration_rule = style_brief.extract_duration_row(pkg)

    existing_notes = ""
    tpath = proj / "src" / "TREATMENT.md"
    if tpath.is_file():
        t_raw = tpath.read_text(encoding="utf-8", errors="replace").strip()
        if t_raw and not is_placeholder_treatment(t_raw):
            existing_notes = read_compact_excerpt(tpath, max_chars=3500)

    ledger_lines = []
    if recent:
        for ep in recent:
            dna = ep.get("dna", ep)
            ledger_lines.append(
                f"- `{ep.get('project', '?')}` ({ep.get('title', '?')}): "
                f"style=`{dna.get('style_id', '?')}`, structure=`{dna.get('story_structure', '?')}`, "
                f"hook=`{dna.get('hook_type', '?')}`, palette=`{dna.get('palette_family', '?')}`, "
                f"mood=`{dna.get('lighting_mood', '?')}`, cast=`{dna.get('cast_archetype', '?')}`, "
                f"camera=`{dna.get('camera_signature', '?')}`, bgm=`{dna.get('bgm_profile', '?')}`, "
                f"interactive=`{dna.get('interactive_mechanic', '?')}`"
            )
    else:
        ledger_lines.append("- (No prior episodes recorded in STUDIO_LEDGER.json yet.)")

    rel_proj = str(proj.relative_to(ROOT)).replace("\\", "/") if proj.is_relative_to(ROOT) else str(proj)

    prompt_parts = [
        f"# Mini Studio — Stage 1 Director & Shared Core Prompt (`{style_label}`)",
        "",
        "> **Role:** Senior Animation Director, Retention Strategist & Technical Art Architect (High/XHigh Reasoning).",
        "> **Goal:** Produce the complete Stage 1 creative & architectural blueprint so Stage 2 can execute audio + scene code cleanly with zero visual drift.",
        "",
        "## 1. Episode Brief",
        f"- **Project:** `{rel_proj}`",
        f"- **Topic / Premise:** {args.topic}",
        f"- **Style:** `{style_label}` (`SKILL/{pkg}` — read-only engine reference)",
        f"- **Format:** `{sz['aspect']}` (`{sz['w']}x{sz['h']}`), target duration `{args.duration}`, language `{args.lang}`",
        f"- **Style Spec:** {item['notes']}",
        f"- **Duration Rule:** {duration_rule}",
        f"- **Audio Rule (CLI-first in Stage 2 — DO NOT write custom audio code):** {audio_rule}",
        f"- **Stage 2 Split Guidance (`{split_mode}`):** {split_note}",
        "",
        "## 2. Episode DNA Anti-Sameness Constraints (Recent Episodes)",
        "Must differ on **>= 6/9** DNA dims vs the latest episode and **>= 4/6** core dims (`structure, hook, palette, camera, bgm, interactive`) vs all last 3 episodes:",
        *ledger_lines,
        "",
        "## 3. Hard Quality, Safe-Zone & Compliance Guardrails",
        f"- **Safe Zone ({sz['aspect']}):** Keep ALL text, captions, HUD, and hero faces inside **`{sz['box']}`** (`{sz['type_scale']}`).",
        "- **Retention Curve:**",
        "  - `0.0s`: Finished poster frame matching thumbnail (NO blank fade-in).",
        "  - `0.0-3.0s`: Mute-readable visual hook + text (`>= 7:1` contrast) + motion on frame 1.",
        "  - Every `2.0-4.0s`: Pattern interrupt (shot size change, camera move, prop reveal, or state shift).",
        "  - Midpoint (`~45%`): Escalation turn; pre-payoff (`65-80%`): `0.4-0.7s` real silence before loudest peak; ending (`88-100%`): callback or seamless loop.",
        f"  - Include `>= 1` Interactive Mechanic: `{INTERACTIVE_MECHANICS}`.",
        f"  - Candidate Structures (propose 3, mark 2 `KILLED`): `{STORY_STRUCTURES}`.",
        "- **Visual Craft Bar:** 3-plane depth (FG/MG/BG); `>= 3` silhouette features on hero props (zero 2-box furniture/cars); 3-point lighting (Key + opposite-hue Fill + Rim) + grounded shadows; matte cloth/paper/skin/wood (`roughness 0.78-0.96`), gloss (`0.15-0.35`) only on glass/metal/screens; living holds (subtle blink/dust/flicker); `blendPose()` over `0.15-0.35s`.",
        f"- **Offline SIL OFL Fonts Available (`assets/vendor/fonts/`):** {', '.join(fonts) if fonts else 'Use SIL OFL fonts only'}.",
        f"- **HARD BANS:** Zero proprietary fonts (`{BANNED_PROPRIETARY_FONTS}`), zero CDN/remote URLs, zero trademarks/creator names (`{BANNED_TRADEMARKS}`), zero AI-slop openers (`{BANNED_SLOP_OPENERS}`), zero `0:00-0:15` dark buzzwords (`{BANNED_0_15_TERMS}`), zero realistic blood/gore.",
    ]

    if wrapper_notes:
        prompt_parts.extend(["", "## 4. Style-Specific Technical Constraints", wrapper_notes])

    if existing_notes:
        prompt_parts.extend(["", "## 5. Existing Draft Notes (From Phase 0 / User)", existing_notes])

    if skill_excerpt:
        prompt_parts.extend(["", f"## 6. Reference Style Spec Excerpt (`{skill_doc_rel}`)", "```markdown", skill_excerpt, "```"])

    prompt_parts.extend([
        "",
        "## Required Output Format (Return EXACTLY These 3 Files — Ready to Save Straight to Disk)",
        "Do NOT include conversational filler before or after. Output three clearly marked code blocks:",
        "",
        "### Output 1 -> Save to `src/TREATMENT.md` (strictly <= 800 tokens)",
        "Must include:",
        "- `- **Style:**` line, `- **One-Sentence Spine:**`, `- **Psychology Stack & Rewatch Map:**`, `- **Episode DNA (9 dims):**` (explicit `style=`, `structure=`, `hook=`, `palette=`, `mood=`, `cast=`, `camera=`, `bgm=`, `interactive=`), `- **Interactive Mechanic:**`",
        "- `## 3 Candidate Structures (Kill 2)` with 1 `KEPT` and 2 explicitly marked `KILLED`",
        "- `## 9-Column Storyboard` table with exact header:",
        "  `| # | Time | Shot Size & Camera | Props / Set / Crowd | Character Pose & Eye-Line | Lighting / Shadow / Texture | Spoken VO & Text (Read Time) | SFX / Music / Silence | Guard (Do Not...) |`",
        "",
        "### Output 2 -> Save to `src/FACTS.md`",
        "Markdown table locking every claim/number to a real source or `SCHEMATIC` / `ILLUSTRATION`, with shot number.",
        "",
        "### Output 3 -> Save to `src/SHARED_CORE_SPEC.md` (and optional `src/shared/contract.js`)",
        "Lock EVERY shared visual/technical invariant so Stage 2 scene modules have zero drift:",
        "1. **Palette & Typography Tokens:** Exact hex colors (BG/FG/Accent/Rim/Shadow/Text, contrast >= 7:1) + SIL OFL font choices from `assets/vendor/fonts/`.",
        "2. **Lighting & Grounding Spec:** Key/Fill/Rim angles, intensities, shadow bias/opacity, floor plane `y`, material roughness table.",
        "3. **Cast & Hero Prop Sheet:** Exact proportions, silhouette features (`>= 3` per hero prop), anchor/pivot coordinates, allowed pose states & `blendPose()` durations.",
        "4. **Camera & Safe-Zone Contract:** Coordinate units, locked pivot origin, safe-zone margins (`" + sz["box"] + "`), transition continuity anchors between consecutive scenes.",
        "5. **Stage 2 Scene Module Interface:** Exact file naming (`src/scenes/<scene_id>.<ext>` or concern files) and exact exported function/config contract (`createScene(ctx)` -> `{ enter, update(localT, beat), exit }` or `episode_config` schema) that Stage 2 MUST obey verbatim.",
        "",
    ])

    out_path = safe_project_relpath(proj, args.out) if args.out else (proj / "build" / "prompts" / "stage1_director.prompt.md")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    content = "\n".join(prompt_parts)
    out_path.write_text(content, encoding="utf-8", newline="\n")

    rel_out = str(out_path.relative_to(ROOT)).replace("\\", "/") if out_path.is_relative_to(ROOT) else str(out_path)
    print(f"=== Stage 1 Prompt Exported ({style_label}) ===")
    print(f"  [PROMPT] {rel_out} (~{len(content) // 4} tok)")
    print(f"  [MODE]   {split_mode.upper()} — {split_note}")
    print("  [SAVE]   Save Outside Agent outputs to: src/TREATMENT.md, src/FACTS.md, src/SHARED_CORE_SPEC.md")
    print(f'  [NEXT]   Validate DNA & storyboard -> lock CLI Audio -> python "Tools/runners/export_stage_prompts.py" stage2 "{rel_proj}"')
    return 0


def load_json_if_exists(path: Path) -> Any:
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def find_audio_data(proj: Path, timeline: dict[str, Any]) -> dict[str, Any]:
    beats_path = next((p for p in (proj / "src" / "beats.json", proj / "assets" / "beats.json") if p.is_file()), None)
    words_path = next((p for p in (proj / "assets" / "vo" / "words_flat.json", proj / "assets" / "words_flat.json", proj / "src" / "words_flat.json") if p.is_file()), None)
    sfx_path = proj / "src" / "sfx_cues.json"

    beats_data = load_json_if_exists(beats_path) if beats_path else None
    words_data = load_json_if_exists(words_path) if words_path else None
    sfx_cues = load_json_if_exists(sfx_path) if sfx_path.is_file() else None

    has_vo = bool(words_data) or bool(timeline.get("vo")) or any((proj / "assets").glob("*.mp3")) or any((proj / "assets").glob("vo*.wav"))
    has_beats = bool(beats_data)
    has_sfx = bool(sfx_cues) or bool(timeline.get("sfx"))

    return {
        "beats_path": beats_path,
        "beats_data": beats_data,
        "words_path": words_path,
        "words_data": words_data,
        "sfx_cues": sfx_cues if isinstance(sfx_cues, list) else [],
        "has_vo": has_vo,
        "has_beats": has_beats,
        "has_sfx": has_sfx,
        "audio_locked": has_beats or has_vo or has_sfx,
    }


def extract_float_times(seq: Any) -> list[float]:
    out: list[float] = []
    if not isinstance(seq, list):
        return out
    for item in seq:
        if isinstance(item, (int, float)):
            out.append(float(item))
        elif isinstance(item, dict):
            for k in ("t", "time", "start", "sec"):
                if isinstance(item.get(k), (int, float)):
                    out.append(float(item[k]))
                    break
    return out


def slice_window_times(times: list[float], start: float, end: float, eps: float = 0.02) -> list[dict[str, float]]:
    return [
        {"t": round(t, 3), "localT": round(t - start, 3)}
        for t in times
        if (start - eps) <= t <= (end + eps)
    ]


def parse_storyboard_rows(treatment_text: str) -> list[str]:
    rows: list[str] = []
    in_table = False
    for line in treatment_text.splitlines():
        s = line.strip()
        if s.startswith("| # |") or s.lower().startswith("| shot"):
            in_table = True
            continue
        if in_table:
            if not s.startswith("|"):
                if rows:
                    break
                continue
            if re.match(r"^\|\s*[:-]+", s):
                continue
            rows.append(s)
    return rows


def detect_contract_files(proj: Path, explicit: str | None) -> list[Path]:
    found: list[Path] = []
    if explicit:
        p = safe_project_relpath(proj, explicit)
        if p.is_file():
            found.append(p)
        return found

    candidates = [
        proj / "src" / "SHARED_CORE_SPEC.md",
        proj / "src" / "shared" / "contract.js",
        proj / "src" / "shared" / "contract.ts",
        proj / "src" / "shared" / "contract.py",
        proj / "src" / "shared" / "contract.md",
        proj / "src" / "episode.config.js",
        proj / "src" / "render-kit" / "episode.config.js",
        proj / "src" / "render-kit" / "SPEC.md",
    ]
    for c in candidates:
        if c.is_file():
            found.append(c)
    return found


def infer_scene_target(proj: Path, scene: dict[str, Any], slots_dir: str, ext: str) -> str:
    raw_src = scene.get("src")
    if isinstance(raw_src, str) and raw_src.strip():
        clean_src = raw_src.strip().replace("\\", "/").lstrip("/")
        if (proj / "src" / "render-kit").is_dir() and not clean_src.startswith(("src/", "render-kit/")):
            return f"src/render-kit/{clean_src}"
        if not clean_src.startswith("src/"):
            return f"src/{clean_src}"
        return clean_src

    sid = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(scene.get("id", "scene"))).strip("_") or "scene"
    chosen_ext = "js" if ext == "auto" else ext.lstrip(".")
    clean_slots = slots_dir.replace("\\", "/").strip("/")
    return f"{clean_slots}/{sid}.{chosen_ext}"


def extract_required_exports(contract_texts: list[str], target_ext: str) -> list[str]:
    exports: list[str] = []
    joined = "\n".join(contract_texts)
    for m in re.finditer(r"export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z_][A-Za-z0-9_]*)", joined):
        name = m.group(1)
        if name not in exports:
            exports.append(name)
    if not exports and target_ext in {".js", ".mjs", ".ts", ".tsx"} and "createScene" in joined:
        exports.append("createScene")
    return exports


def cmd_stage2(args: argparse.Namespace) -> int:
    proj = resolve_project(args.project)
    tl_path = proj / "src" / "timeline.json"
    if not tl_path.is_file():
        print(f"ERROR: Missing src/timeline.json in {proj}", file=sys.stderr)
        return 1

    timeline = load_json_if_exists(tl_path)
    if not isinstance(timeline, dict):
        print(f"ERROR: Invalid JSON in {tl_path}", file=sys.stderr)
        return 1

    scenes = timeline.get("scenes")
    if not isinstance(scenes, list) or not scenes:
        print("ERROR: timeline.json has no non-empty 'scenes' array.", file=sys.stderr)
        return 1

    meta = timeline.get("meta") if isinstance(timeline.get("meta"), dict) else {}
    width = int(meta.get("w") or timeline.get("width") or 1080)
    height = int(meta.get("h") or timeline.get("height") or 1920)
    fps = int(meta.get("fps") or timeline.get("fps") or 30)
    dur = float(meta.get("dur") or timeline.get("duration") or max((float(s.get("end", 0)) for s in scenes), default=30.0))
    title = str(meta.get("title") or timeline.get("title") or proj.name)
    sz = safe_zone_for(width, height)

    catalog = style_brief.parse_registry_catalog()
    style_query = args.style or infer_style_from_treatment(proj)
    item, sub = style_brief.resolve_style(style_query, catalog) if style_query else (None, None)
    pkg = item["package"] if item else None
    style_label = (f"{item['style_id']}/{sub}" if sub else item["style_id"]) if item else (style_query or "unknown")
    split_mode, split_note = classify_split_mode(pkg, sub)

    audio = find_audio_data(proj, timeline)
    warnings: list[str] = []
    if not audio["audio_locked"] and not args.allow_no_audio:
        warnings.append(
            "AUDIO NOT LOCKED: No beats.json, VO words, or sfx_cues found. "
            "Lock CLI Audio first (vo_pipeline.py / score_router.py / master_audio.py) so scene timings match real audio!"
        )
    if split_mode == "concern":
        warnings.append(split_note)

    contract_files = detect_contract_files(proj, args.contract)
    if not contract_files:
        warnings.append(
            "NO SHARED CORE / CONTRACT FOUND (src/SHARED_CORE_SPEC.md or src/shared/contract.*). "
            "Lock Stage 1 Shared Core before exporting Stage 2 prompts to prevent visual drift."
        )

    contract_texts = [read_compact_excerpt(p, max_chars=4500) for p in contract_files]
    t_path = proj / "src" / "TREATMENT.md"
    treatment_text = t_path.read_text(encoding="utf-8", errors="replace") if t_path.is_file() else ""
    sb_rows = parse_storyboard_rows(treatment_text)

    # Extract concise header lines from TREATMENT.md (spine, DNA, style)
    treatment_header = [
        ln.strip()
        for ln in treatment_text.splitlines()[:18]
        if ln.strip().startswith(("- **Style", "- **One-Sentence", "- **Episode DNA", "- **Interactive"))
    ]

    beats_data = audio["beats_data"] if isinstance(audio["beats_data"], dict) else {}
    downbeats = extract_float_times(beats_data.get("downbeats"))
    all_beats = extract_float_times(beats_data.get("beats") or beats_data.get("onsets"))
    bpm = beats_data.get("bpm") or meta.get("bpm")

    silences = timeline.get("silences") if isinstance(timeline.get("silences"), list) else []
    texts = timeline.get("texts") if isinstance(timeline.get("texts"), list) else []
    tl_vo = timeline.get("vo") if isinstance(timeline.get("vo"), list) else []
    tl_sfx = timeline.get("sfx") if isinstance(timeline.get("sfx"), list) else []
    hero = timeline.get("hero") if isinstance(timeline.get("hero"), dict) else None
    interactive = timeline.get("interactive") if isinstance(timeline.get("interactive"), dict) else None
    objects = timeline.get("objects") if isinstance(timeline.get("objects"), list) else []
    fonts = list_offline_fonts()

    prompts_dir = proj / "build" / "prompts"
    prompts_dir.mkdir(parents=True, exist_ok=True)

    manifest_entries: list[dict[str, Any]] = []
    selected_count = 0

    for idx, sc in enumerate(scenes):
        if not isinstance(sc, dict):
            continue
        sid = str(sc.get("id") or f"s{idx + 1:02d}")
        if args.scene and sid != args.scene:
            continue
        selected_count += 1

        start = float(sc.get("start", sc.get("from", 0.0)))
        end = float(sc.get("end", sc.get("to", start)))
        sc_dur = round(max(0.0, end - start), 3)
        target_rel = infer_scene_target(proj, sc, args.slots_dir, args.ext)
        target_abs = safe_project_relpath(proj, target_rel)
        target_ext = target_abs.suffix.lower()
        req_exports = extract_required_exports(contract_texts, target_ext)

        if args.create_slots and not target_abs.exists():
            target_abs.parent.mkdir(parents=True, exist_ok=True)
            if target_ext in {".js", ".mjs", ".ts", ".tsx"}:
                stub = f"// Scene slot: {sid} ({start}s .. {end}s) — drop Stage 2 output here\n"
            elif target_ext == ".py":
                stub = f"# Scene slot: {sid} ({start}s .. {end}s) — drop Stage 2 output here\n"
            elif target_ext == ".html":
                stub = f"<!-- Scene slot: {sid} ({start}s .. {end}s) — drop Stage 2 output here -->\n"
            else:
                stub = "{}\n"
            target_abs.write_text(stub, encoding="utf-8", newline="\n")

        # Slice scene-scoped timing data
        sc_downbeats = slice_window_times(downbeats, start, end)
        sc_beats = slice_window_times(all_beats, start, end)
        sc_silences = [
            s for s in silences
            if isinstance(s, dict) and float(s.get("to", 0)) >= start and float(s.get("from", 0)) <= end
        ]
        sc_texts = [
            t for t in texts
            if isinstance(t, dict) and float(t.get("to", 0)) >= start and float(t.get("from", 0)) <= end
        ]
        sc_sfx = [
            s for s in tl_sfx
            if isinstance(s, dict) and (sid in str(s.get("at", "")) or (isinstance(s.get("t"), (int, float)) and start <= float(s["t"]) <= end))
        ]
        for cue in audio["sfx_cues"]:
            if isinstance(cue, dict):
                ct = cue.get("t", cue.get("at", cue.get("start")))
                if isinstance(ct, (int, float)) and start <= float(ct) <= end:
                    sc_sfx.append(cue)

        sc_vo = [
            {"from": v.get("from"), "to": v.get("to"), "text": v.get("text")}
            for v in tl_vo
            if isinstance(v, dict) and float(v.get("to", 0)) >= start and float(v.get("from", 0)) <= end
        ]
        if not sc_vo and isinstance(audio["words_data"], list):
            w_slice = [
                w_item for w_item in audio["words_data"]
                if isinstance(w_item, dict) and float(w_item.get("end", w_item.get("e", 0))) >= start
                and float(w_item.get("start", w_item.get("t", 0))) <= end
            ]
            if w_slice:
                joined_w = " ".join(str(w_item.get("word", w_item.get("w", ""))).strip() for w_item in w_slice)
                sc_vo.append({"from": start, "to": end, "text": joined_w})

        prev_trans = scenes[idx - 1].get("transitionOut") if idx > 0 and isinstance(scenes[idx - 1], dict) else None
        sb_row = sb_rows[idx] if idx < len(sb_rows) else None

        lines: list[str] = [
            f"# Mini Studio — Stage 2 Scene Prompt: `{sid}` ({idx + 1}/{len(scenes)})",
            "",
            f"> **Target File (Save Directly Here — NEVER Paste Into Main Chat):** `{target_rel}`",
            f"> **Episode:** `{title}` | **Style:** `{style_label}` | **Canvas:** `{width}x{height} @ {fps}fps` (`{sz['aspect']}`)",
            f"> **Window:** `start = {start}s`, `end = {end}s`, `duration = {sc_dur}s` (total episode `{dur}s`)",
            "",
            "## 1. Locked Story Context",
            *(treatment_header if treatment_header else [f"- Style: `{style_label}`"]),
        ]
        if sb_row:
            lines.extend(["- **Storyboard Row:**", f"  {sb_row}"])
        if prev_trans:
            lines.append(f"- **Incoming Transition (From Previous Scene):** `{json.dumps(prev_trans, ensure_ascii=False)}`")
        if sc.get("transitionOut"):
            lines.append(f"- **Outgoing Transition (To Next Scene):** `{json.dumps(sc['transitionOut'], ensure_ascii=False)}`")
        if hero and isinstance(hero.get("t"), (int, float)) and start <= float(hero["t"]) <= end:
            lines.append(f"- **HERO CLIMAX MOMENT IN THIS SCENE (`t={hero['t']}s`, `localT={round(float(hero['t']) - start, 3)}s`):** {hero.get('what', '')}")
        if interactive and isinstance(interactive.get("t"), (int, float)) and start <= float(interactive["t"]) <= end:
            lines.append(f"- **INTERACTIVE MECHANIC IN THIS SCENE:** `{json.dumps(interactive, ensure_ascii=False)}`")

        lines.extend([
            "",
            "## 2. Exact Scene Spec (`timeline.json` Slice)",
            "```json",
            json.dumps(sc, indent=2, ensure_ascii=False),
            "```",
        ])

        if objects:
            lines.extend([
                "",
                "## 3. Shared Episode Objects Reference",
                "```json",
                json.dumps(objects, indent=2, ensure_ascii=False),
                "```",
            ])

        lines.extend(["", "## 4. Locked Audio & Timing Slice (DO NOT Write Audio Code)"])
        if bpm:
            lines.append(f"- **BPM:** `{bpm}`")
        if sc_downbeats:
            lines.append(f"- **Downbeats in window:** `{json.dumps(sc_downbeats[:24])}`")
        if sc_beats:
            lines.append(f"- **Beats/Onsets in window (first 32):** `{json.dumps(sc_beats[:32])}`")
        if sc_silences:
            lines.append(f"- **Planned Silences (HOLD visual tension, zero clutter):** `{json.dumps(sc_silences, ensure_ascii=False)}`")
        if sc_vo:
            lines.append(f"- **Spoken VO in window:** `{json.dumps(sc_vo, ensure_ascii=False)}`")
        if sc_texts:
            lines.append(f"- **On-Screen Text Cues:** `{json.dumps(sc_texts, ensure_ascii=False)}`")
        if sc_sfx:
            lines.append(f"- **SFX Cues (sync motion peaks to these):** `{json.dumps(sc_sfx, ensure_ascii=False)}`")
        if not any((sc_downbeats, sc_beats, sc_silences, sc_vo, sc_texts, sc_sfx)):
            lines.append("- (No external beat/VO slice found; sync strictly to `timeline.json` `beats` / `shots` above.)")

        lines.extend(["", "## 5. Shared Visual Core & Contract (OBEY VERBATIM — Zero Drift)"])
        if contract_files:
            for cpath, ctxt in zip(contract_files, contract_texts):
                crel = str(cpath.relative_to(proj)).replace("\\", "/")
                lines.extend([f"### `{crel}`", "```", ctxt, "```"])
        else:
            lines.append("- WARNING: No `src/SHARED_CORE_SPEC.md` or `src/shared/contract.*` found. Follow `TREATMENT.md` DNA and keep all shared constants clean.")

        lines.extend([
            "",
            "## 6. Hard Guardrails & Output Rules",
            f"- **Safe Zone ({sz['aspect']}):** ALL text, captions, HUD, and hero faces strictly inside **`{sz['box']}`** (`{sz['type_scale']}`).",
            "- **Deterministic Frame Clock:** Drive ALL animation from `localT` / `t` / `frame` (NO `Date.now()`, NO `Math.random()` without seed, NO unseeded `requestAnimationFrame` drift).",
            "- **Living Holds:** Keep at least 1 subtle continuous motion cue (blink, dust, sway, camera breathe) so no hold triggers frozen-frame QA.",
            f"- **Fonts & Offline Only:** Use ONLY offline SIL OFL fonts ({', '.join(fonts[:10]) if fonts else 'Tools/vendor/fonts/'}); ZERO live CDN URLs (`googleapis`, `jsdelivr`, `unpkg`), ZERO proprietary fonts (`{BANNED_PROPRIETARY_FONTS}`).",
            f"- **Copyright & Green-Dollar:** ZERO trademarks/creator names (`{BANNED_TRADEMARKS}`), ZERO graphic blood/gore, ZERO `0:00-0:15` banned dark buzzwords.",
            f"- **Exact Deliverable:** Return ONLY the complete, ready-to-save file contents for **`{target_rel}`**"
            + (f" exporting `{', '.join(req_exports)}`" if req_exports else "")
            + ". No explanations or placeholder `// TODO` stubs.",
            "",
        ])

        p_file = prompts_dir / f"stage2_{sid}.prompt.md"
        p_text = "\n".join(lines)
        p_file.write_text(p_text, encoding="utf-8", newline="\n")

        manifest_entries.append({
            "id": sid,
            "index": idx + 1,
            "start": start,
            "end": end,
            "duration": sc_dur,
            "target_file": target_rel,
            "prompt_file": str(p_file.relative_to(proj)).replace("\\", "/"),
            "required_exports": req_exports,
            "approx_prompt_tokens": len(p_text) // 4,
        })

    if selected_count == 0:
        print(f"ERROR: Scene '{args.scene}' not found in timeline.json.", file=sys.stderr)
        return 1

    manifest_path = prompts_dir / "stage2_manifest.json"
    manifest_payload = {
        "project": proj.name,
        "title": title,
        "style": style_label,
        "split_mode": split_mode,
        "canvas": {"w": width, "h": height, "fps": fps, "dur": dur, "aspect": sz["aspect"], "safe_zone": sz["box"]},
        "audio_locked": audio["audio_locked"],
        "contract_files": [str(p.relative_to(proj)).replace("\\", "/") for p in contract_files],
        "scenes": manifest_entries,
    }
    manifest_path.write_text(json.dumps(manifest_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    rel_proj = str(proj.relative_to(ROOT)).replace("\\", "/") if proj.is_relative_to(ROOT) else str(proj)
    print(f"=== Stage 2 Prompt Pack Exported ({selected_count} scene(s), {style_label}) ===")
    for w_msg in warnings:
        print(f"  [WARN]   {w_msg}")
    for e in manifest_entries:
        print(f"  [SCENE]  {e['id']:24s} ({e['start']}s..{e['end']}s) -> drop code into {e['target_file']}  (prompt: ~{e['approx_prompt_tokens']} tok)")
    print(f"  [MANIFEST] {rel_proj}/build/prompts/stage2_manifest.json")
    print(f'  [NEXT]     After saving scene files, run blind lint: python "Tools/runners/scene_lint.py" "{rel_proj}"')
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Export 0-token Stage 1 / Stage 2 prompts for Outside Agent or Flash subagents.")
    sub = ap.add_subparsers(dest="stage", required=True)

    p1 = sub.add_parser("stage1", help="Export Stage 1 Director & Shared Core prompt")
    p1.add_argument("project", help="Project path (e.g. Project/4_project)")
    p1.add_argument("--style", default=None, help="Style ID or sub-style (inferred from TREATMENT.md if omitted)")
    p1.add_argument("--topic", required=True, help="Episode topic, hook angle, or premise")
    p1.add_argument("--aspect", choices=("9:16", "16:9"), default="9:16", help="Canvas aspect ratio (default: 9:16)")
    p1.add_argument("--duration", default="50-60s", help="Target duration tier (default: 50-60s)")
    p1.add_argument("--lang", choices=("en", "id", "silent"), default="en", help="Narration language (default: en)")
    p1.add_argument("--include-skill-doc", action="store_true", help="Inline compact SKILL.md excerpt for external web AIs without disk access")
    p1.add_argument("--out", default=None, help="Optional relative output path inside project")

    p2 = sub.add_parser("stage2", help="Export per-scene Stage 2 code prompts + stage2_manifest.json")
    p2.add_argument("project", help="Project path (e.g. Project/4_project)")
    p2.add_argument("--scene", default=None, help="Export only one scene ID (default: all scenes)")
    p2.add_argument("--style", default=None, help="Override style ID (inferred from TREATMENT.md if omitted)")
    p2.add_argument("--ext", default="auto", choices=("auto", "js", "mjs", "html", "ts", "tsx", "py", "json"), help="Target file extension when timeline scene has no src")
    p2.add_argument("--slots-dir", default="src/scenes", help="Relative folder inside project for scene slots (default: src/scenes)")
    p2.add_argument("--contract", default=None, help="Relative path to Shared Core / contract file inside project")
    p2.add_argument("--create-slots", action="store_true", help="Create placeholder slot files if missing")
    p2.add_argument("--allow-no-audio", action="store_true", help="Suppress audio-lock warning for intentionally silent drafts")

    args = ap.parse_args()
    if args.stage == "stage1":
        return cmd_stage1(args)
    return cmd_stage2(args)


if __name__ == "__main__":
    sys.exit(main())
