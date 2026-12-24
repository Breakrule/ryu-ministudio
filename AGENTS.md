# Mini Studio — Workspace Rules (Lean Core)

Applies to every project inside `d:\animation\Mini Studio`. Full tool inventory, 27-package catalog, and per-package audio rules live in `Tools/REGISTRY.md` (query via `python "Tools/runners/style_brief.py" <style_id>` instead of loading full docs).

## 1. Hard Invariants
1. **Read-Only `SKILL\` (+ Maintainer Override):** Never write project files, renders, audio, `node_modules`, or `__pycache__` inside `SKILL\<package>\` during video production. Modify `SKILL\` only when explicitly requested by the user. Cross-style upgrades live in `Tools/upgrades/`.
2. **Project Isolation (`Project\<N>_project\`):**
   - Root: final `.mp4`, `publish.md`, `thumbnail_16x9.png` / `thumbnail_9x16.png` (+ `.srt` / `CHECKPOINT-*.md`)
   - `src/`: `TREATMENT.md`, `FACTS.md`, `timeline.json`, scene/config code
   - `assets/`: VO, BGM/SFX, images, `ASSET_MANIFEST.json`, `OPENVERSE_ATTRIBUTION.md`
   - `verify/`: compact contact sheets, `look_proof_sheet.jpg`, `SCORECARD.md`, `REVIEW.md`, `compliance_report.md`
   - `build/`: temp frames/chunks/logs (prune via `Tools/runners/clean_project.py` after ship)
3. **Zero-Copyright Asset Firewall (Hard P0):**
   - Never use copyrighted videos/frames/scripts, commercial proprietary fonts (`Futura`, `Helvetica`, etc.), or `BY-NC`/`BY-ND`/`BY-SA` stock media.
   - Blocked purged assets: `SKILL/zelva-story-video` (-> use `SKILL/handdrawn-cinema/`), `SKILL/manim/examples/{attention,lorenz_attractor.py}`, `SKILL/bedah-klasik/template/assets/sfx/*.mp3`. Study-only files (`SKILL/ricks-style/references/{frames,sheets}/`, `SKILL/how-it-works-3d/references/frames/`) must never enter `Project/*/assets/` or renders.
   - Zero third-party trademarks or living creator names (`Roblox`, `Minecraft`, `Kurzgesagt`, `Zach D Films`, `ZelvaStudio`, `Ricks Clips`, `Studio Ghibli`, `Sims`, `PlayStation`, `Vox`) in titles, descriptions, tags, or visuals.
   - Run `python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project"` and declare YouTube Altered/Synthetic Content disclosure in `publish.md`.
4. **Green-Dollar Precedence (`Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`):**
   - **Whole Package:** Title + Thumbnail + Description + Tags + VO + Captions + Visuals aligned & clean.
   - **0:00–0:15 Clean Zone (+ Titles/Thumbnails):** Zero profanity/slurs, graphic violence, or dark buzzwords (`murder`, `suicide`, `blood`, `gore`, `pembunuhan`, `bunuh diri`, `darah`, `mayat`, `sadis`).
   - **Stylized Violence Only:** Silhouettes, shadows, mood lighting, symbolism, off-screen SFX — zero realistic blood/gore/wounds/self-harm.
   - **Beat Repetitive YPP Rejections:** Pass `episode_ledger.py check` (`>= 6/9` DNA dims unique vs prior episode), humanize (`Tools/standalone/humanizer/CHEATSHEET.md`), vary pacing, layer unique VO/BGM/SFX, log provenance in `ASSET_MANIFEST.json`.

## 2. Production Gates & Token Discipline
1. **Lean Onboarding (1 Command):** Run `python "Tools/runners/style_brief.py" <style_id>` + read `Tools/director/DIRECTOR_CHEATSHEET.md` + chosen style `SKILL.md` only. Do not load full `SKILL_WRAPPERS.md`, `DURATION_GUIDE.md`, `INDEX.md`, `STORYBOARD_ENGINE.md`, or `CRAFT_POLISH_SPEC.md` unless a specific edge case requires them.
2. **Zero-Boilerplate Scaffold:** Run `python "Tools/runners/scaffold_project.py" <style_id>` to copy unchanged engine/vendor files via Python (`0` LLM output tokens) and emit lean starter stubs; edit only small `episode_config.json` / scene deltas.
3. **Pre-Code Gate:** Pass `episode_ledger.py check` -> concise `TREATMENT.md` (`<=800` tok) + `FACTS.md` + `timeline.json` (`<=2k` tok) -> `python "Tools/director/storyboard_gate.py" "Project/<N>_project"` (`0` errors; pass `--animatic` only when visual pitch board is needed).
4. **Audio CLI-First:** Use `vo_pipeline.py` + `score_router.py` + `master_audio.py --sfx-cues src/sfx_cues.json` directly instead of hand-writing custom `build_audio.py` scripts. Respect package audio precedence in `style_brief.py` / `Tools/REGISTRY.md`.
5. **Stage A — Compact Look Proof (Before Full Render):** Render 2–6 key stills -> stitch into **1 compact `verify/look_proof_sheet.jpg`** via `python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/<N>_project/verify/look_proof"`. Inspect the single sheet (open `<= 2` full-res PNGs only for flagged defects). Check shadows, material honesty, collisions, and `9:16` safe zone `x: 60..885, y: 250..1500`. Ask user `(Yes/No)` for **Impeccable** on HTML/UI/thumbnail.
6. **Stage B — Post-Render Ship Gate:**
   - Run `python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"` (`verify/SCORECARD.md`). Inspect only compact `contact_sheet.jpg`, `safe_zone_check.jpg`, and `hook_sheet.jpg` — **never** open giant raw `beats_sheet.jpg` or `phone_sheet.jpg` in the main chat.
   - Run clean-context **Independent Critic** subagent (prefer `Model: "flash"`, `>= 8/10` all 9 axes, `0 P0`, once on final candidate).
   - Record approved DNA via `episode_ledger.py record`. Report exact tokens if exposed, else labeled `~est.`. Ask `(Yes/No)` for deeper manual review of `verify/compliance_report.md`.
7. **3-Stage Effort & Optional Outside-Agent Handoff:**
   - **Stage 1 (`High / XHigh` — Antigravity OR Outside Agent):** Story (`TREATMENT.md`), `FACTS.md`, and Shared Visual Core (`SHARED_CORE_SPEC.md` / `src/shared/`). Ask user via `ask_question`; if Outside Agent -> `python "Tools/runners/export_stage_prompts.py" stage1 ... --include-skill-doc`. Run `/compact` before Stage 2.
   - **Stage 2 (`Low / Medium` — Antigravity OR optional Outside Agent on modular/config styles):** Local `scaffold_project.py` + CLI Audio first (zero custom audio code) -> `timeline.json` -> scene code (`export_stage_prompts.py stage2` optional; save dropped-in files directly to disk, **never** paste scene code into chat; verify blind with `python "Tools/runners/scene_lint.py" "Project/<N>_project"`) -> render first `verify/look_proof_sheet.jpg`. Run `/compact` before Stage 3.
   - **Stage 3A (`XHigh`) -> Stage 3B (`Low / Minimal` + `flash` Critic):** Use `XHigh` to inspect `verify/look_proof_sheet.jpg` and fix visual root causes; drop effort for full render, `director_gate.py`, `flash` Critic, `asset_firewall.py`, and `episode_ledger.py record`.
8. **Context Hygiene:** Wrap noisy commands with `Tools/runners/quiet_run.py`; batch parallel tool calls; 1 fresh chat per video (or per chapter on `>3 min`).
