# Mini Studio — External Reference Supplement & Director Index (`Tools/guides/references/`)

Fills missing production, storyboard, visual polish, and copyright pillars across all `SKILL/` packages **without modifying `SKILL/` during video production**.

## Mandatory Studio Director Modules (Apply to EVERY Project)
1. **`Tools/director/STORYBOARD_ENGINE.md`** — 4-gate pre-production workflow (`episode_ledger.py` -> `TREATMENT.md` + `FACTS.md` -> Retention & Interactive Mechanics -> `timeline.json` + `check_timeline.py`).
2. **`Tools/director/CRAFT_POLISH_SPEC.md`** — Director visual polish bar (props, crowds, characters, grounded shadows, matte/specular honesty, 3-point lighting, camera pivots, unified safe zones, independent critic).
3. **`Tools/director/episode_ledger.py`** — Anti-sameness 9-dimension DNA ledger (`Project/STUDIO_LEDGER.json`).
4. **`Tools/pipeline/compliance/asset_firewall.py`** — Zero-copyright manifest & license firewall (`ASSET_MANIFEST.json`).
5. **`Tools/director/three_polish_kit.js`** & **`Tools/director/canvas_polish_kit.js`** — Drop-in lighting, shadows, collisions, seeded crowds, and safe-zone helpers.
6. **`Tools/upgrades/SKILL_WRAPPERS.md`** — Windows/offline workarounds & upgrade packs for read-only `SKILL/` kits.

## Precedence Rule
1. Always read the chosen style's own `SKILL.md` first (package-native rules take precedence on style aesthetics).
2. Always satisfy the Mandatory Studio Director Modules above (Storyboard, Uniqueness Ledger, Craft Polish, Zero-Copyright Firewall).
3. Lazy-load only the mapped gap-filling supplements below at the exact step needed.

## Package-to-Supplement Mapping

| Style Package | Supplemental Docs to Load (Gap Fillers Only) |
| :--- | :--- |
| **`papercraft`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md`, `build_and_engine_notes.md`, `threejs_motion.md`, `video_delivery_specs.md` |
| **`pov-painted-3d`** | `build_and_engine_notes.md`, `threejs_motion.md`, `shader_glsl.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` |
| **`cartoon-premium-kit`** | `audio_vo_sfx_guide.md`, `threejs_motion.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(+ `modern_props_and_cast.js`)* |
| **`robmotion`** | `audio_vo_sfx_guide.md`, `threejs_motion.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(+ `modern_props_and_cast.js`)* |
| **`bedah-klasik`** | `camera_and_framing_grid.md`, `threejs_motion.md`, `shader_glsl.md`, `gsap_deterministic.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` |
| **`pixel-animation-v2`** | `gsap_deterministic.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md` |
| **`engineering-pixel`** | `STORYBOARD_ENGINE.md`, `threejs_motion.md`, `shader_glsl.md`, `gsap_deterministic.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`how-it-works-3d`** | `STORYBOARD_ENGINE.md`, `threejs_motion.md`, `shader_glsl.md`, `gsap_deterministic.md`, `camera_and_framing_grid.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(study-only `references/frames/` firewall + `9:16` safe zone + Windows `hyperframes.cmd`)* |
| **`pixel-engineering-cutaway`** | `audio_vo_sfx_guide.md` *(use `compose_bgm.py` for unique BGM)*, `qa_and_troubleshooting.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` |
| **`psych-parable`** | `STORYBOARD_ENGINE.md`, `camera_and_framing_grid.md`, `audio_vo_sfx_guide.md`, `gsap_deterministic.md`, `svg_motion.md`, `SKILL_WRAPPERS.md` |
| **`stikman-cerita`** | `audio_vo_sfx_guide.md`, `CRAFT_POLISH_SPEC.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` |
| **`konten-animasi`** | `story_hooks_and_directing.md`, `gsap_deterministic.md`, `svg_motion.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md` |
| **`manim`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(Pango no-LaTeX; never use quarantined `3b1b` examples)* |
| **`motion-graphics`** | Prefer `video-director` + HyperFrames Registry + `editorial-collage`; load `story_hooks_and_directing.md`, `camera_and_framing_grid.md`, `gsap_deterministic.md`, `svg_motion.md`, `video_delivery_specs.md` |
| **`ricks-style`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md`, `threejs_motion.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(study-only references firewall)* |
| **`stickman-style`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md`, `SKILL_WRAPPERS.md` *(20-style A/B director + CC0/CC-BY audio attribution)* |
| **`artemnovitckii-style-pack`** | `STORYBOARD_ENGINE.md`, `camera_and_framing_grid.md`, `audio_vo_sfx_guide.md`, `build_and_engine_notes.md`, `threejs_motion.md`, `SKILL_WRAPPERS.md` |
| **`handdrawn-cinema`** *(replaces quarantined `zelva-story-video`)* | `zelva_image_generator_guide.md`, `audio_vo_sfx_guide.md`, `qa_and_troubleshooting.md`, `video_delivery_specs.md` |
| **`editorial-collage`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`clay-diorama-3d`** | `STORYBOARD_ENGINE.md`, `CRAFT_POLISH_SPEC.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`ui-native-motion`** | `STORYBOARD_ENGINE.md`, `camera_and_framing_grid.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`riso-notebook-loop`** | `STORYBOARD_ENGINE.md`, `CRAFT_POLISH_SPEC.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`physics-sim-arcade`** | `STORYBOARD_ENGINE.md`, `audio_vo_sfx_guide.md` *(VO hypothesis mandatory for YPP)*, `qa_and_troubleshooting.md`, `video_delivery_specs.md` |
| **`iso-cozy-diorama`** | `STORYBOARD_ENGINE.md`, `CRAFT_POLISH_SPEC.md`, `threejs_motion.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`ps1-retro-3d`** | `STORYBOARD_ENGINE.md`, `shader_glsl.md`, `threejs_motion.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`scale-and-data-race`** | `STORYBOARD_ENGINE.md`, `threejs_motion.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`blob-comedy-skit`** | `STORYBOARD_ENGINE.md`, `CRAFT_POLISH_SPEC.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |
| **`fern-terrain-doc`** | `STORYBOARD_ENGINE.md`, `shader_glsl.md`, `threejs_motion.md`, `audio_vo_sfx_guide.md`, `video_delivery_specs.md` |

## Available Supplement Files
- `audio_vo_sfx_guide.md` — `vo_pipeline.py` (TTS + `faster-whisper`), `compose_bgm.py`, `earshot`/`real-sound`, `openverse_cli.py`, 2-pass `-14 LUFS` `master_audio.py`.
- `story_hooks_and_directing.md` — 0–3s hook gate, *"Show it, then top it"*, mood toolbox, long-form visual resets.
- `camera_and_framing_grid.md` — Unified `9:16` (`x: 60..885`, `y: 250..1500`) & `16:9` safe zones, shot-size grammar, motivated camera moves.
- `build_and_engine_notes.md` — Deterministic timeline contract, Windows runtimes (`pw_python.cmd`, `manim.cmd`, `hyperframes.cmd`), offline `Tools/vendor/`.
- `qa_and_troubleshooting.md` — Stills-first QC, `qa_video.py` + `qc_render.py`, flash safety, compositor performance.
- `video_delivery_specs.md` *(+ `delivery_specs/`)* — Per-platform export specs, unified safe areas, BT.709 H.264 flags.
- `gsap_deterministic.md`, `shader_glsl.md`, `threejs_motion.md`, `svg_motion.md` *(+ `cookbooks/`)* — Frame-accurate deterministic motion recipes.
- `zelva_image_generator_guide.md` — Clean `handdrawn-cinema` pipeline (`gemini-nano-banana-2.1` + HyperFrames 24 fps).
