---
name: mini-studio
description: "Entry-point 2-step style selector, director storyboard router, anti-sameness ledger gate, zero-copyright asset firewall, and YouTube Green-Dollar compliance hub for Mini Studio. Use whenever the user asks to create, animate, storyboard, script, or render a video, Short, Reel, TikTok, or Threads loop in Mini Studio without naming a specific style. Routes across 27 clean active SKILL/<package>/ style bundles (including 15-style artemnovitckii-style-pack suite, 20-style stickman-style director, ricks-style 2D-in-3D cartoon shorts, and flagship handdrawn-cinema, editorial-collage, clay-diorama-3d, ui-native-motion, riso-notebook-loop, physics-sim-arcade, iso-cozy-diorama, ps1-retro-3d, scale-and-data-race, blob-comedy-skit, fern-terrain-doc, engineering-pixel, how-it-works-3d), enforces Project/<N>_project/ isolation, storyboard_gate.py, director_gate.py, episode_ledger.py uniqueness, and asset_firewall.py copyright hygiene."
---

# Mini Studio — Token-Lean Director Router & Style Selector

All 27 animation style bundles live in `SKILL\<package>\` (**read-only during video production**; full catalog & audio rules live in `Tools/REGISTRY.md` — query only the chosen style via `style_brief.py` to save tokens).

> **Optional Phase 0 (No Topic/Script Yet, Faceless VO, CTR Packaging, or Horror Prompts):** Run `.agents/skills/story-maker/SKILL.md` first (`Gate 0 -> 1->4 Sub-Topics -> Ide 1-10 + Psychology Stack + [TTS BUBBLE] + CTR Packaging`), then resume directly at **Step 1B / Step 2** below.

---

## Step 1 — 2-Step Style Selection + Duration Tier

1. Check recent styles first (`python "Tools/director/episode_ledger.py" history`) to suggest fresh styles.
2. **Shortcuts:** Style already named -> jump to **Step 1B**. Category already named -> ask only style inside that category.
3. **Step 1A — Ask Category (5 Groups via `ask_question`):**
   1. **Cutaway, How-It-Works & Physics Sims:** `3d-blueprint-cutaway`, `engineering-pixel`, `how-it-works-3d`, `physics-sim-arcade`
   2. **2D Character, Illustrated Cinema, Parables & Comedy:** `handdrawn-cinema`, `blob-comedy-skit`, `ricks-style`, `stickman-style` *(20 styles A1–A10/B1–B10)*, `2d-in-3d-toon`, `silhouette-psych-parable`, `pastel-stickman-story`
   3. **3D Storytelling, Dioramas, Retro 3D & POV:** `iso-cozy-diorama`, `ps1-retro-3d`, `clay-diorama-3d`, `papercraft-popup`, `pov-painted-3d`, `blocky-3d-showcase`
   4. **Explainer, UI Motion, Riso, Collage, Data & STEM:** `ui-native-motion`, `riso-notebook-loop`, `fern-terrain-doc`, `scale-and-data-race`, `editorial-collage`, `pixel-animation-v2`, `manim`, `rez-motion-custom`, `29-style-html-anim`
   5. **Quick Reels & 3D Explainers (`artemnovitckii-style-pack`):** 15 sub-styles (`ps2`, `sims`, `roblox`, `anthropic`, `vox`, `graph`, `map-route`, `breakdown`, `minimalistic-graphics`, `dan-koe`, `kurzgesagt`, `low-poly`, `minecraft`, `stick-figure`, `zach-d-films`)
4. **Step 1B — Load ONLY the Chosen Style Brief (1 Command):**
   ```powershell
   python "Tools/runners/style_brief.py" <style_id>
   ```
   Read ONLY the returned `SKILL.md` path + `Tools/director/DIRECTOR_CHEATSHEET.md` (skip loading full `SKILL_WRAPPERS.md`, `DURATION_GUIDE.md`, `INDEX.md`, or `Tools/REGISTRY.md` unless a deep issue arises).
5. **Step 1C — Ask Duration Tier:** Skip only for `engineering-pixel`, `how-it-works-3d`, `pixel-animation-v2`, `artemnovitckii-style-pack`. Otherwise ask: `50–60 sec` | `1–10 min` | `>10 min` (`Tools/guides/duration/DURATION_GUIDE.md` only if chaptering `>60s`).

---

## Step 2 — Stage 1: Scaffold, Direction & Shared Core (`High / XHigh`)

1. **Scaffold Project Folder (`0` LLM boilerplate tokens):**
   ```powershell
   python "Tools/runners/scaffold_project.py" <style_id>
   ```
   Creates next `Project/<N>_project/{src,assets,verify,build}`, copies unchanged engine/vendor files via Python, and writes lean starter stubs.
2. **Episode DNA Gate:** Run `episode_ledger.py suggest` then `episode_ledger.py check ...` (`>= 6/9` dims unique vs prior episode; `>= 4/6` core dims unique vs last 3).
3. **Stage 1 Execution Choice (`ask_question`):** Ask user whether to run Stage 1 (`TREATMENT.md`, `FACTS.md`, `SHARED_CORE_SPEC.md` / Shared Core contract) on **(A) Antigravity (`High/XHigh`)** or **(B) Outside Agent**.
   - If **(B) Outside Agent**: run `python "Tools/runners/export_stage_prompts.py" stage1 "Project/<N>_project" --style <style_id> --topic "<topic>" --include-skill-doc`; user runs `build/prompts/stage1_director.prompt.md` externally and saves outputs directly to `src/{TREATMENT.md,FACTS.md,SHARED_CORE_SPEC.md}`.
   - Keep `src/TREATMENT.md` `<= 800` tok (spine, 3 structures / 2 killed, `>= 1` interactive mechanic, 9-column storyboard, humanized via `Tools/standalone/humanizer/CHEATSHEET.md`).
4. **Machine Storyboard Gate (after `timeline.json` `<= 2k` tok is drafted):**
   ```powershell
   python "Tools/director/storyboard_gate.py" "Project/<N>_project"
   ```
   Must return `0` errors (add `--animatic "Project/<N>_project/verify/animatic.html"` only when visual animatic preview is needed).
   - *Effort / Token checkpoint:* recommend `/compact` and switching to `Low / Medium` before Stage 2.

---

## Step 3 — Stage 2: CLI Audio & Scene Build (`Low / Medium`) -> Stage 3A: Look Proof (`XHigh`)

1. **Layered Audio FIRST (`-14.0 LUFS`, `<= -1.0 dBTP`, `48 kHz` stereo) via CLI (zero custom `build_audio.py`):**
   - VO + word timestamps: `"Tools/runtimes/playwright/pw_python.cmd" "Tools/pipeline/audio/vo_pipeline.py" ...`
   - Unique BGM + `beats.json`: `python "Tools/pipeline/audio/score_router.py" ...` (or `compose_bgm.py`)
   - SFX precedence: package native synth/library -> `earshot` -> `real-sound` -> `Tools/pipeline/sfx/` (follow `style_brief.py` bans; write only compact `src/sfx_cues.json`)
   - 2-pass master: `python "Tools/pipeline/audio/master_audio.py" --vo ... --bgm ... --sfx-cues "Project/<N>_project/src/sfx_cues.json" --output ...`
2. **Stage 2 Scene Code (`Low / Medium` — Optional Outside Agent on Modular/Config Styles):**
   - Lock `src/timeline.json` to real VO/beat timestamps, then ask via `ask_question` (for modular/config styles) whether to write scene deltas on **(A) Antigravity (`Low/Medium` or `flash` subagents)** or **(B) Outside Agent** (skip B on coupled single-world 3D monoliths unless split by concern).
   - If **(B) Outside Agent**: run `python "Tools/runners/export_stage_prompts.py" stage2 "Project/<N>_project"`; user saves external outputs **directly to disk** (never paste scene code into chat); run blind 0-token gate `python "Tools/runners/scene_lint.py" "Project/<N>_project"` and inspect **only** failing files.
3. **Stage 3A — Compact Look Proof (`XHigh` Visual Critique & Polish, Before Full Render):**
   - Render 2–6 key stills into `verify/look_proof/` -> stitch into **1 compact JPEG**:
     ```powershell
     python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/<N>_project/verify/look_proof"
     ```
   - *Effort / Token checkpoint:* recommend `/compact` and switching to **`XHigh`** before inspecting `verify/look_proof_sheet.jpg` (open `<= 2` full-res PNGs only if a tile has a defect). Verify shadows, material honesty, collisions, and `9:16` safe zone `x: 60..885, y: 250..1500`; apply root-cause visual fixes cleanly.
   - Ask user `(Yes/No)` to run **Impeccable** on HTML/UI cards/thumbnail. After Look Proof approval, drop effort to `Low / Minimal` for Stage 3B render & ship.
4. **Full Render (`Low / Minimal`):** Wrap noisy renders/FFmpeg via `python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/cmd.log" -- <cmd>`.

---

## Step 4 — Stage 3B: Ship Gate, `flash` Critic & Record (`Low / Minimal`)

1. **Unified Director Post-Render Gate:**
   ```powershell
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
   Requires `SHIP` (or resolved `REVIEW` with `0` P0 fails) in `verify/SCORECARD.md`. Inspect only compact `contact_sheet.jpg`, `safe_zone_check.jpg`, and `video_director_qa/hook_sheet.jpg` (never open multi-MB raw `beats_sheet.jpg`/`phone_sheet.jpg` in main chat).
2. **Clean-Context Independent Critic (Run Once on Final Candidate):**
   - Spawn fresh subagent (`Model: "flash"` recommended) with compact `contact_sheet.jpg`, `safe_zone_check.jpg`, `video_director_qa/hook_sheet.jpg`, `video_director_qa/phone_sheet_compact.jpg` (if generated), `TREATMENT.md`, and `FACTS.md` (`Tools/standalone/video-director/video-director/references/quality.md` §4). Must score `>= 8/10` on all 9 axes with `0 P0`.
3. **Firewall Manifest, DNA Record & Cleanup:**
   ```powershell
   python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project" --init
   python "Tools/director/episode_ledger.py" record --project "<N>_project" ...
   ```
   Optional bloat prune: `python "Tools/runners/clean_project.py" "Project/<N>_project"`.
4. **Final Report:** Report exact token usage if exposed else labeled `~est.`; ask user `(Yes/No)` for deeper manual review of `Project/<N>_project/verify/compliance_report.md`.
