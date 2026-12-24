# Mini Studio — Full Tools, Style Catalog & Audio Routing Registry (Lazy Reference)

> **Token Discipline:** Do NOT load this entire file during normal production. Query a single style card via:
> ```powershell
> python "Tools/runners/style_brief.py" <style_id>
> python "Tools/runners/style_brief.py" --list
> ```

---

## 1. Active Style Catalog (27 Packages / 60 Distinct Styles)

### Group 1: Cutaway, How-It-Works & Physics Sims
| Style ID | Package Folder | Skill Entry File | Key Spec & Guardrails |
| :--- | :--- | :--- | :--- |
| **`3d-blueprint-cutaway`** | `bedah-klasik` | `SKILL/bedah-klasik/SKILL.md` | ~40s `9:16` cutaway, Three.js + HyperFrames, live HUD + sparkline. Replace purged Pixabay MP3s with `earshot`/CC0; use offline `Tools/vendor/` Three.js + `three_polish_kit.js` shadows. |
| **`engineering-pixel`** | `engineering-pixel` | `SKILL/engineering-pixel/SKILL.md` | `32.0s` (`16 bars @ 120 BPM`) `9:16` `30/60 fps` HyperFrames + Three.js 4-pass WebGL (`1024×1024` cast shadows, 8-tap SSAO, 4×4 Bayer toon, procedural surface patterns, Sobel+bevel edges, Fresnel X-ray clip-plane, HDR bloom) + 7 Pixel-CAD HUD skins + `audio-synth.mjs` 48 kHz BGM/SFX. Zero external URLs or `Math.random()`. |
| **`how-it-works-3d`** | `how-it-works-3d` | `SKILL/how-it-works-3d/SKILL.md` | `16–40s` `9:16` `30 fps` seamless loop HyperFrames + Three.js `540×960` 2× hard-pixel PBR + `HalfFloat` post-pass (AO, DoF, haze, light shafts, bloom, ACES grade, 4×4 Bayer dither, depth-break ink), Room→Inside two-world cutaway, directed `[time, cycles]` phase keys + halving `÷2..÷64` time rail & sharp `1080×1920` vector HUD (`Chakra Petch`/`JetBrains Mono`), `check_board.py` + `make_audio.py`. Study-only `references/frames/` must NEVER enter project assets or renders; tighten HUD to `9:16` safe zone `x: 60..885, y: 250..1500`. |
| **`physics-sim-arcade`** | `physics-sim-arcade` | `SKILL/physics-sim-arcade/SKILL.md` | Flagship `60 fps` pure-Python (`pw_python.cmd`) SDF bloom physics (`escape_rings`, `marble_race`, `crowd_bottleneck`, `sorting_battle`) + sample-accurate 48 kHz collision synth. Mandatory VO hypothesis + viewer bet for YPP originality. |

### Group 2: 2D Character, Illustrated Cinema, Parables & Comedy
| Style ID | Package Folder | Skill Entry File | Key Spec & Guardrails |
| :--- | :--- | :--- | :--- |
| **`handdrawn-cinema`** | `handdrawn-cinema` | `SKILL/handdrawn-cinema/SKILL.md` | Flagship `24 fps` original illustrated graphic-novel cinema (`gemini-nano-banana-2.1` multi-ref Character Sheet Lock + HyperFrames 2.5D camera + `vo_pipeline.py` OFL captions). Replaces deleted `zelva-story-video`. |
| **`blob-comedy-skit`** | `blob-comedy-skit` | `SKILL/blob-comedy-skit/SKILL.md` | Flagship `30 fps` offline Canvas2D expressive solo/duo squishy bean comedy rig (`8` moods, squash-stretch, lip-sync, props, snap-zoom punchlines, `10` SFX WAVs). |
| **`ricks-style`** | `ricks-style` | `SKILL/ricks-style/SKILL.md` | `55–70s` `9:16` 2D bean-head characters in painted 3D toon world (Three.js + Remotion, ink pass, DoF, gliding cameras, Python SFX/march synth). Study-only `references/{frames,sheets}/` must NEVER enter project assets or renders; zero creator names. |
| **`stickman-style`** | `stickman-style` | `SKILL/stickman-style/skills/directing-stickman-videos/SKILL.md` | 20-style Stickman Video Director: Model Engine (`A1–A10`) & Code Engine (`B1–B10`) + 890 verified CC0/CC-BY audio assets. Copy CC-BY attributions from `CREDITS.md`; zero trademarks in titles/tags. |
| **`2d-in-3d-toon`** | `cartoon-premium-kit` | `SKILL/cartoon-premium-kit/animated-shorts-kit/SKILL.md` | `45–65s` flat 2D hand-inked characters in lit 3D toon world (+ `MASTER_PROMPT.md`). Never clone `"Ricks Clips"`; import `modern_props_and_cast.js` for non-1930s worlds & `vo_pipeline.py`. |
| **`silhouette-psych-parable`** | `psych-parable` | `SKILL/psych-parable/SKILL.md` | `60–80s` `9:16` psychology parable with 2-bone sloped leg IK silhouettes (HyperFrames). Apply `SKILL_WRAPPERS.md` §3 `<defs>` leak cleanup, grounded shadows, offline fonts. |
| **`pastel-stickman-story`** | `stikman-cerita` | `SKILL/stikman-cerita/SKILL.md` | 2D pastel comic stickman stories (`pw_python.cmd` + Pillow + FFmpeg) with virtual parallax camera. Custom non-SMP outfits/cast, grounded shadows, `vo_pipeline.py` + `compose_bgm.py` + `earshot`. |

### Group 3: 3D Storytelling, Dioramas, Retro 3D & POV
| Style ID | Package Folder | Skill Entry File | Key Spec & Guardrails |
| :--- | :--- | :--- | :--- |
| **`iso-cozy-diorama`** | `iso-cozy-diorama` | `SKILL/iso-cozy-diorama/SKILL.md` | Flagship `30 fps` offline Three.js r187 orthographic cutaway miniature rooms (`rainy-coder-loft`, `midnight-ramen-bar`, `sunlit-bookshop`, `tiny-micro-apartment`), 2048px PCF shadows, Box3 audit. |
| **`ps1-retro-3d`** | `ps1-retro-3d` | `SKILL/ps1-retro-3d/SKILL.md` | Flagship `30 fps` offline Three.js r187 5th-gen retro low-poly mystery (`270×480` NearestFilter, vertex wobble, 15-bit Bayer dither, fog, CRT scanlines, RPG box, A/B cliffhanger). Clean mystery only; zero trademarks/gore. |
| **`clay-diorama-3d`** | `clay-diorama-3d` | `SKILL/clay-diorama-3d/SKILL.md` | Flagship miniature stop-motion clay 3D (`24 fps` cam / `12 fps` on-twos chars), matte clay textures, 2048px PCF shadows, `CollisionRegistry`, `createSeededCrowd()`. |
| **`papercraft-popup`** | `papercraft` | `SKILL/papercraft/SKILL.md` | Flagship handcrafted pop-up cardstock 3D/2D diorama (`pw_python.cmd` + Three.js r187), dead-matte layered paper, tilt-shift, grain foley + felt piano. Pass `--lufs -14`. |
| **`pov-painted-3d`** | `pov-painted-3d` | `SKILL/pov-painted-3d/SKILL.md` | `45–120s` `9:16` first-person POV painted-3D stories (+ `MASTER_PROMPT.md`, `CastRegistry`, 9 moods, interactive end cards, collision audit). Use offline `Tools/vendor/`, keep camelCase mood names. |
| **`blocky-3d-showcase`** | `robmotion` | `SKILL/robmotion/SKILL.md` | Blocky 3D plastic avatar stories (Remotion + R3F, GTAO + 4096 shadows). Never use `"Roblox"` in titles/tags; import `modern_props_and_cast.js` for modern worlds. |

### Group 4: Explainer, UI Motion, Riso, Collage, Data & STEM
| Style ID | Package Folder | Skill Entry File | Key Spec & Guardrails |
| :--- | :--- | :--- | :--- |
| **`ui-native-motion`** | `ui-native-motion` | `SKILL/ui-native-motion/SKILL.md` | Flagship `60 fps` offline screen-native OS motion (`liquid-glass` Bento + `retro-95` beveled cascade, spring physics, cursor, 10 haptic SFX). Zero OS trademarks. |
| **`riso-notebook-loop`** | `riso-notebook-loop` | `SKILL/riso-notebook-loop/SKILL.md` | Flagship `24 fps` cam / `12 fps` 3-frame ink-boil Risograph zine & notebook doodle loops (4 paper/chalk stocks, 5 spot-ink palettes, chisel highlighter, 12 icons). |
| **`fern-terrain-doc`** | `fern-terrain-doc` | `SKILL/fern-terrain-doc/SKILL.md` | Flagship `30 fps` offline Three.js r187 dark topographic DEM contour isoline mini-docs (`maritime-strait`, `subsea-cable-corridor`, `mountain-megaproject`), glowing routes, radar HUD. Zero trademark names. |
| **`scale-and-data-race`** | `scale-and-data-race` | `SKILL/scale-and-data-race/SKILL.md` | Flagship `60 fps` dual-mode offline engine: `bar_race` (Canvas2D spring rank race) & `scale_parade` (Three.js r187 logarithmic 3D scale pull-back + laser caliper). Verify facts in `FACTS.md`. |
| **`editorial-collage`** | `editorial-collage` | `SKILL/editorial-collage/SKILL.md` | Flagship `30 fps` HyperFrames mixed-media paper cutout + legal Openverse CC0/PDM archival photo evidence board + red-yarn SVG + halftone + offline OFL fonts. |
| **`pixel-animation-v2`** | `pixel-animation-v2` | `SKILL/pixel-animation-v2/SKILL.md` | Universal `9:16` (`360×640` -> `3×` `1080×1920 @ 60fps`) Bayer-dithered pixel explainer/story via HyperFrames + `check-directing.mjs`. Rotate styles via `episode_ledger.py`. |
| **`manim`** | `manim` | `SKILL/manim/SKILL.md` | Programmatic math/physics/CS explainers (`Tools/runtimes/manim/manim.cmd`). Use Pango `Text`/`MarkupText` (no `pdflatex`), custom palette/bg, `vo_pipeline.py`; never copy deleted `3b1b` examples. |
| **`rez-motion-custom`** | `motion-graphics` | `SKILL/motion-graphics/SKILL.md` | Kinetic typography & editorial explainers — prefer `ui-native-motion` / `riso-notebook-loop` / `editorial-collage` or build via `.agents/skills/video-director` + HyperFrames Registry. |
| **`29-style-html-anim`** | `konten-animasi` | `SKILL/konten-animasi/SKILL.md` | 4-stage `CHECKPOINT-*.md` HTML/SVG explainer pipeline (best: `flat-kartun`, `ikon-offset`). Use `vo_pipeline.py` + `compose_bgm.py` (no internet audio downloads). |

### Group 5: Quick Reels & 3D Explainers Suite (`artemnovitckii-style-pack`)
| Style ID | Package Folder | Skill Entry File | Key Spec & Guardrails |
| :--- | :--- | :--- | :--- |
| **`artemnovitckii-style-pack`** | `artemnovitckii-style-pack` | `SKILL/artemnovitckii-style-pack/README.md` | 15 sub-styles (`ps2`, `sims`, `roblox`, `anthropic`, `vox`, `graph`, `minimalistic-graphics`, `dan-koe`, `map-route`, `breakdown`, `kurzgesagt`, `low-poly`, `minecraft`, `stick-figure`, `zach-d-films` / alias `zach-3d-films`). Run `build.py` via `win_npx_run.py --local-hf`; never run `kit/setup.sh` inside `SKILL/`; zero trademark names in titles/tags. |

---

## 2. Global Tools Registry (`Tools/`)
- **`Tools/director/`**
  - `DIRECTOR_CHEATSHEET.md` — Compact 1-page default summary of `STORYBOARD_ENGINE.md` & `CRAFT_POLISH_SPEC.md`
  - `STORYBOARD_ENGINE.md` & `CRAFT_POLISH_SPEC.md` — Full 4-gate storyboard, retention/interactivity & director polish bibles (lazy reference)
  - `storyboard_gate.py` — Automated 4-gate pre-code validator (`TREATMENT.md`, `FACTS.md`, `timeline.json` via `check_timeline.py`) + optional `--animatic` HTML pitch board
  - `interactive_overlays.js` — Safe-zone DOM & Canvas2D renderer for all 6 interactive retention mechanics
  - `episode_ledger.py` + `Project/STUDIO_LEDGER.json` — 9-dimension anti-sameness DNA enforcer
  - `three_polish_kit.js` & `canvas_polish_kit.js` — Drop-in lighting, shadows, `Box3`/AABB collision & safe-zone guards, seeded anti-twinning crowds, matte textures, locked camera rig
- **`Tools/upgrades/`**
  - `modern_props_and_cast.js` — Drop-in Three.js modern cast/vehicles/props pack (`robmotion`, `cartoon-premium-kit`, `pov-painted-3d`, `clay-diorama-3d`)
  - `SKILL_WRAPPERS.md` — Windows/offline/bug workarounds for read-only `SKILL/` bundles
- **`Tools/vendor/`** — Offline MIT `Three.js r188` (`three.module.js`, `three.core.js`), `gsap.min.js` (`3.15.1`), 19 SIL OFL fonts (`fonts/fonts.css`, `VENDOR_LICENSES.md`)
- **`Tools/runners/`**
  - `style_brief.py` — Single-command targeted style card (`~400` tok instead of reading 4 full docs)
  - `scaffold_project.py` — Zero-output-token project & engine scaffolder (`src/`, `assets/`, `verify/`, `build/`, lean stubs, optional engine/vendor copy)
  - `export_stage_prompts.py` — Zero-token Stage 1 (`TREATMENT` + `FACTS` + `SHARED_CORE_SPEC`) and Stage 2 per-scene Outside-Agent prompt-pack exporter (`build/prompts/`)
  - `scene_lint.py` — Zero-token blind Stage 2 scene syntax, anti-stub, contract export, offline/CDN, trademark/gore, and `asset_firewall.py` validator
  - `quiet_run.py` — Windows-safe quiet runner saving full logs to disk with `PYTHONDONTWRITEBYTECODE=1`
  - `win_npx_run.py` — Windows `npx`/`npm` shim for read-only `SKILL/` Python builders (`artemnovitckii-style-pack`)
  - `clean_project.py` — Safely prunes temp `Project/*/build/` chunks while preserving final deliverables
  - `studio_doctor.py` — 5-second health check across skills, runtimes, vendor pack, `SKILL/` integrity, and bloat
- **`Tools/pipeline/`**
  - `audio/vo_pipeline.py` — Unified expressive TTS (`gemini-3.8-flash-tts`, `edge-tts`, offline Windows `sapi`) + `pw_python` `faster-whisper` word aligner (`vo.wav`, `words.json`, `words_flat.json`, `captions.srt`)
  - `audio/score_router.py` & `audio/compose_bgm.py` — Copyright-free music router (`procedural`, Gemini `lyria`, commercial-only `openverse`) with `beats.json` & provenance
  - `audio/master_audio.py` — True 2-pass linear `-14 LUFS` normalizer + VO/BGM sidechain ducker + multi-layer `--sfx`/`--sfx-cues` mixer
  - `sfx/` — 19 procedural WAVs (last fallback after package synths, `earshot`, `real-sound`)
  - `openverse/openverse_cli.py` — Hard-verified commercial-only (`cc0,pdm,by`) media CLI (blocks `BY-SA`/`NC`/`ND`)
  - `qc/make_look_proof_sheet.py` — Stitches 2–6 Look Proof PNGs into 1 compact labeled JPEG (`verify/look_proof_sheet.jpg`)
  - `qc/director_gate.py` & `qc/qc_render.py` — Post-render scorecard (`verify/SCORECARD.md`), contact sheet, safe-zone triptych, compact QA sheets, `ffmpeg-skill/scripts/check.py` platform delivery check (`verify/platform_delivery.json`), and compact audio telemetry summary
  - `compliance/asset_firewall.py` & `check_green_dollar.py` — Zero-copyright manifest/license firewall + Green-Dollar Whole-Package auditor
  - `yt-dlp/yt-dlp.exe` — Download study references to `Reference/<N>_ref/`
- **`Tools/guides/`**
  - `duration/DURATION_GUIDE.md` — Custom duration (`50–60s` | `1–10 min` | `>10 min`) & chaptering
  - `references/INDEX.md` — Lazy-loaded deterministic external reference supplements
- **`Tools/runtimes/`**
  - `playwright/pw_python.cmd` — Python 3.13 + Playwright + NumPy + Pillow + `faster-whisper` + `edge-tts` + Chromium
  - `hyperframes/` — Local HyperFrames CLI `0.10.67` (`Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd`)
  - `manim/` — Python 3.13 + Manim Community `0.22.1` (`manim.cmd`, `manim_python.cmd`)
- **`Tools/standalone/`** *(wrappers & native skills in `.agents/skills/`)*
  - `.agents/skills/story-maker/` — Phase 0 viral ideation (`1->4` sub-topics, `10+10` bank synced to `episode_ledger.py`), retention psychology, EN/ID `[TTS BUBBLE]`, high-CTR faceless packaging, + lazy `references/horror-story-prompts.md`
  - `humanizer/CHEATSHEET.md` — Compact 26-rule EN+ID anti-AI-slop checklist
  - `video-director/`, `earshot/` (`+ real-sound`), `beat-sync-editing/`, `rea-video/`
  - `pixelfx/` (`.agents/skills/pixelfx/`) — 244 MIT-licensed pure-code pixel art VFX & sprite-sheet engine (`patch-gg/pixelfx`, non-MIT `gallery/fonts/` removed) + `src/core/hf-bridge.js` deterministic HyperFrames/`PixelBuffer` seek bridge (`scaffold_project.py ... --vendor gsap,pixelfx`)
  - `ffmpeg-skill/scripts/` — Auto-wired `check.py` in `director_gate.py` (`--platform auto|youtube|shorts|reels|tiktok`) + 4 Stage 3B post-render CLI recipes (`python -B Tools/standalone/ffmpeg-skill/scripts/<script>`):
    - `export.py <in.mp4> --preset <youtube|shorts|reels|tiktok> [--fit crop|pad] -o <out.mp4>` (compliant re-encode / `16:9`↔`9:16` repurpose)
    - `join.py <ch1.mp4> <ch2.mp4> [--transition fade --duration 0.5] -o <final.mp4>` (multi-chapter `>1 min` assembly)
    - `caption.py <in.mp4> --mode burn --srt <captions.srt> --fonts-dir "Tools/vendor/fonts" -o <out.mp4>` (offline OFL `.ass` burn)
    - `loop.py <in.mp4> --times 2 --crossfade 0.4 -o <out.mp4>` (seamless loop finishing)

---

## 3. Per-Package Audio & Openverse Routing (Package-First)
Always use clean package-native audio tools first, respecting hard conflict rules:
- **Do Not Download Internet Audio:**
  - `konten-animasi`: `vo_pipeline.py` + `compose_bgm.py` / `suara.py` + optional `earshot` local SFX only; **no `openverse_cli.py` or `media-use` internet audio downloads**.
  - `papercraft`: `paper-sound.js` + `paper-music.js` only for paper foley; **skip `earshot`/`openverse_cli.py` for paper sounds**.
  - `pixel-animation-v2`: `sfx-synth.mjs` + `sfx-peaks.json` first; `earshot`, `compose_bgm.py`, & `openverse_cli.py` compatible.
- **Package Native Synth / Library First, `earshot` / `compose_bgm.py` Optional:**
  - `artemnovitckii-style-pack` (`kurzgesagt/audio.py` first)
  - `ricks-style` (`templates/audio/` Python SFX & march synth first + `vo_pipeline.py` alignment)
  - `stickman-style` (`assets/b-audio-library/` verified CC0/CC-BY-3.0/4.0 SFX & BGM first — copy CC-BY attributions from `CREDITS.md` into `ASSET_MANIFEST.json`/`publish.md`; `earshot`/`compose_bgm.py` compatible)
  - `engineering-pixel` (`engine/audio-synth.mjs` 48 kHz stereo electro-chiptune BGM w/ tape-stop + mechanical SFX first; `vo_pipeline.py`, `compose_bgm.py`, & `earshot` compatible)
  - `how-it-works-3d` (`scripts/make_audio.py` storyboard-cued synth first — master to stereo `48 kHz` `-14 LUFS` / `TP=-2.0` via `master_audio.py` or upgrade with `compose_bgm.py` + `earshot`; optional `vo_pipeline.py` if narrated)
  - `pov-painted-3d` (`sfx_synth.py` first; `earshot` for non-horror genres)
  - `stikman-cerita` (`compose_bgm.py` + `earshot` upgrade over `audio.py`)
  - `physics-sim-arcade` (`engine/music_synth.py` collision-synced polyphonic WAV + `assets/sfx/` first; pair with `vo_pipeline.py` & `compose_bgm.py`)
  - `ui-native-motion`, `riso-notebook-loop`, `iso-cozy-diorama`, `ps1-retro-3d`, `scale-and-data-race`, `blob-comedy-skit`, `fern-terrain-doc` (each bundles clean 48 kHz procedural `assets/sfx/*.wav` via `engine/sfx_synth.py`; compatible with `vo_pipeline.py`, `compose_bgm.py`, `earshot`, & `real-sound`)
- **Strong Direct Fit (`earshot` + `compose_bgm.py` + `real-sound` + `openverse_cli.py`):**
  - `bedah-klasik` (replaces purged Pixabay MP3s), `handdrawn-cinema`, `editorial-collage`, `clay-diorama-3d`, `iso-cozy-diorama`, `fern-terrain-doc`, `riso-notebook-loop`, `blob-comedy-skit`, `cartoon-premium-kit`, `manim`, `motion-graphics`, `psych-parable`, `robmotion`.
