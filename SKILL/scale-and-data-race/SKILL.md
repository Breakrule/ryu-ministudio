---
name: scale-and-data-race
description: "Dual-mode 1080x1920 @ 60fps offline data-visualization & 3D scale comparison engine. Mode A (`bar_race`): Canvas2D damped-spring rank-swapping chart race with overtake glow sweeps, spark bursts, golden crown handovers, auto-scaling axis, giant ticking year readout, and milestone narrative banners. Mode B (`scale_parade`): offline Three.js r187 continuous logarithmic 3D camera pull-back gliding across an infinite decade-crossfading measurement grid with handcrafted procedural 3D landmarks (human 1.7m -> city bus 12m -> rocket 120m -> megatower 828m -> Everest 8,849m -> Earth curvature), projected laser height caliper, and live scale multiplier readout."
---

# Scale & Data Race (`scale-and-data-race`)

Flagship dual-mode vertical `9:16` (`1080×1920 @ 60fps`) studio package powered 100% offline by Canvas2D, Three.js r187 (`Tools/vendor/js/three.module.js`), and SIL OFL fonts (`Tools/vendor/fonts/fonts.css`).

## Dual Modes

1. **Mode A — `bar_race` (`engine/bar_race_engine.js`)**
   - Deterministic pre-baked 60Hz 2nd-order damped-spring rank swaps (`window.seek(t)`) with tactile settle and Z-order elevation when an entity overtakes a rival.
   - Sweeping overtake light flare, deterministic tip sparkle burst, `#1` golden crown bounce, `▲ +Δ` / `★ NEW #1` delta pills, auto-scaling X-axis grid, giant `112px` ticking year counter, contextual milestone callout cards explaining *why* a rank jumped, and kinetic safe-zone captions.
2. **Mode B — `scale_parade` (`engine/scale_parade_engine.js`)**
   - Offline Three.js r187 continuous logarithmic camera zoom-out ($S(u) = S_0 (S_1/S_0)^{e(u)}$) in floating-origin normalized render space (zero depth Z-fighting and razor-sharp `2048×2048` `PCFSoftShadowMap` shadows across 6+ orders of magnitude).
   - Custom GLSL infinite decade-crossfading studio measurement grid + Rayleigh atmospheric Earth curvature limb + stratospheric starfield.
   - Handcrafted procedural 3D landmarks (`human` `1.7 m`, `bus` `12 m`, `rocket` `120 m`, `megatower` `828 m`, `mountain` `8,849 m`, `planet` `6,371 km` radius), 3D-projected glowing laser caliper, continuous `SCALE VS HUMAN` multiplier (`1.0× → 5,205× → 3.75M×`), `log10` ruler, and kinetic safe-zone captions.

## Data-Truth `FACTS.md` & YPP Originality Mandates (Hard Rules)

1. **Data-Truth `FACTS.md` Verification Mandate:**
   - Every statistic, timeline value, milestone year, unit, and physical dimension MUST be documented and verified in `Project/<N>_project/src/FACTS.md` with clear source/year citations (or explicitly marked as an illustrative/schematic demo in `sourceNote` and `FACTS.md` — never fabricate fake precision or mislabel lengths as heights).
2. **Spoken Voiceover Commentary Requirement for YPP Monetization:**
   - Silent auto-generated bar-chart races and mute scale slideshows are frequently rejected by YouTube's **Repetitious / Reused Content** policy.
   - Every production episode MUST layer original spoken VO commentary (`Tools/pipeline/audio/vo_pipeline.py`) that explains *why* overtakes happen or provides real physical intuition at each scale jump, paired with:
     - Word-aligned `words.json` driving kinetic safe-zone captions,
     - Contextual milestone cards (Mode A) or landmark comparisons (Mode B),
     - Original procedural SFX (`assets/sfx/*.wav`) + copyright-free BGM (`Tools/pipeline/audio/score_router.py`) mastered to `-14 LUFS`,
     - `episode_ledger.py check` (`>= 6/9` unique DNA dimensions vs. prior episode) and Altered/Synthetic Content disclosure in `publish.md`.
3. **Zero Copyright & Unified Safe Zone:**
   - Zero external CDN links, zero third-party trademarks/brand logos in titles/bars/3D models, zero dark/violent buzzwords.
   - All HUD cards, headlines (`>= 84px`), axis labels, laser calipers, and captions (`>= 36px`, `>= 7:1` contrast) remain strictly inside `x: 60..885, y: 250..1500` and are verified by `window.__collisionAudit()`.

## Package Layout

- `SKILL.md` — Dual-mode overview, YPP originality & data-truth rules, CLI workflow.
- `references/STYLE_AND_CRAFT.md` — Logarithmic camera math, deterministic spring solver, Okabe-Ito palettes, typography & safe-zone grid.
- `engine/bar_race_engine.js` — Mode A deterministic Canvas2D 60fps rank-swapping race engine.
- `engine/scale_parade_engine.js` — Mode B deterministic Three.js r187 60fps 3D logarithmic scale comparison engine.
- `engine/sfx_synth.py` & `assets/sfx/*.wav` — 8 original 48 kHz stereo procedural WAVs (`rank_tick`, `overtake_chime`, `milestone_drop`, `scale_whoosh`, `caliper_ping`, `countdown_pip`, `crown_fanfare`, `data_pulse`).
- `render-kit/index.html` — 100% offline boot shell (importmap `./vendor/js/three.module.js`, `./vendor/fonts/fonts.css`).
- `render-kit/bar_race.example.json` — 14s starter Bar-Chart Race ("Global Renewable Energy Capacity 2010–2026").
- `render-kit/scale_parade.example.json` — 14s starter 3D Scale Parade ("From Human to Everest in 14 Seconds").
- `render-kit/timeline.example.json` — `check_timeline.py`-clean (`0 error(s), 0 warning(s)`) sample timeline.
- `scripts/build_race.py` — Offline compiler bundling `render-kit/`, `engine/`, Three.js r187, SIL OFL fonts, storyboard JSON, and `words.json` into `--out-dir`.
- `scripts/render_race.py` — Playwright WebGL -> FFmpeg 9.1 (`-fps_mode cfr`) Look Proof & 60fps MP4 renderer.

## Production Workflow (Windows PowerShell)

Always set `$env:PYTHONDONTWRITEBYTECODE="1"` before running Python so zero `__pycache__` folders enter `SKILL/`.

1. **Pre-Code Gate (`FACTS.md`, `TREATMENT.md`, `timeline.json`):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   python "Tools/director/episode_ledger.py" check "Project/<N>_project"
   python "Tools/director/storyboard_gate.py" "Project/<N>_project" --animatic "Project/<N>_project/verify/animatic.html"
   ```
2. **Generate Original VO + Word Alignment + Score + Procedural SFX:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/engine/sfx_synth.py" `
     --out-dir "Project/<N>_project/assets/sfx"
   ```
   *(Pair with `Tools/pipeline/audio/vo_pipeline.py` for spoken commentary + `words.json`, `score_router.py` for copyright-free BGM, and `master_audio.py` for `-14 LUFS` stereo mastering.)*
3. **Compile Self-Contained Offline Web Stage (Mode A or Mode B):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/scripts/build_race.py" `
     --storyboard "Project/<N>_project/src/race_config.json" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --out-dir "Project/<N>_project/build/race_web"
   ```
4. **Stage A — Look Proof Stills (4 Full-Res 1080×1920 PNGs + Safe-Zone Collision Audit):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/scripts/render_race.py" `
     --web-dir "Project/<N>_project/build/race_web" `
     --stills-only --fail-on-collision `
     --out "Project/<N>_project/verify/look_proof"
   ```
5. **Stage B — Full 60fps MP4 Render & Unified Director Gate:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/scripts/render_race.py" `
     --web-dir "Project/<N>_project/build/race_web" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --fps 60 --fail-on-collision `
     --out "Project/<N>_project/final.mp4"
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
