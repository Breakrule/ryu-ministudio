# Mini Studio

A modular, code-driven animation studio that turns a topic into a finished vertical (`9:16`) or widescreen (`16:9`) video using **27 active style packages (60 distinct visual styles)**, deterministic rendering engines, automated quality gates, and copyright-clean audio pipelines.

> **Read-only style library:** All reusable engines live under `SKILL/<package>/`. Every episode is built in isolation inside `Project/<N>_project/`.

---

## Style Catalog Overview

![Mini Studio 24-Style Catalog](Preview/STYLE_CATALOG_ALL_24.jpg)

---

## How It Works

Mini Studio runs a gated, **3-stage production pipeline** designed for repeatable quality, low token overhead, and zero copyright leakage:

```mermaid
flowchart LR
    A["Phase 0: Idea & Script<br/>(story-maker + episode_ledger)"] --> B["Stage 1: Pre-Code Gate<br/>(TREATMENT + FACTS + timeline.json)"]
    B --> C["Stage 2: Scaffold & Build<br/>(scaffold_project.py + CLI Audio)"]
    C --> D["Stage A: Look Proof<br/>(2–6 stills → look_proof_sheet.jpg)"]
    D --> E["Stage 3B: Full Render & QA<br/>(director_gate + Critic + asset_firewall)"]
    E --> F["Ship<br/>(.mp4 + publish.md + thumbnail)"]
```

1. **Lean Onboarding (`style_brief.py`)** — Queries a single style card (`~400` tokens) from `Tools/REGISTRY.md` instead of loading full documentation.
2. **Pre-Code Gate (`storyboard_gate.py` & `episode_ledger.py`)** — Verifies `TREATMENT.md`, sourced claims in `FACTS.md`, bar-locked `timeline.json`, and checks that at least **6 of 9 DNA dimensions** differ from prior episodes to prevent repetitive output.
3. **Zero-Boilerplate Scaffold (`scaffold_project.py`)** — Copies clean engine/template files into `Project/<N>_project/src/` and stages offline libraries (`Three.js r188`, `GSAP`, SIL OFL fonts) into `assets/vendor/` with auto-logged licenses in `ASSET_MANIFEST.json`.
4. **Audio CLI-First Pipeline** — Prefers each package's native procedural synth or verified CC0/CC-BY library first, then layers narration (`vo_pipeline.py`), music routing (`score_router.py`), and two-pass linear `-14 LUFS` mastering (`master_audio.py`).
5. **Stage A — Compact Look Proof** — Renders 2–6 key stills stitched into `verify/look_proof_sheet.jpg` (`make_look_proof_sheet.py`) to catch shadow, material, collision, and `9:16` safe-zone (`x: 60..885, y: 250..1500`) issues before committing to a full render.
6. **Stage B — Post-Render Ship Gate** — Runs `director_gate.py` (scorecard, contact sheet, safe-zone check, FFmpeg platform delivery check), `asset_firewall.py` (zero-copyright & trademark audit), and `episode_ledger.py record`.

### Project Isolation Layout

```text
Project/<N>_project/
├── <slug>.mp4, publish.md, thumbnail_16x9.png / thumbnail_9x16.png
├── src/        # TREATMENT.md, FACTS.md, timeline.json, scene & config code
├── assets/     # VO, BGM/SFX, images, vendor libs, ASSET_MANIFEST.json
├── verify/     # look_proof_sheet.jpg, contact_sheet.jpg, SCORECARD.md, compliance_report.md
└── build/      # temp frames/chunks/logs (pruned after ship via clean_project.py)
```

---

## Visual Style Previews

### Group 1: Cutaway, How-It-Works & Physics Sims

| Style ID (`SKILL/`) | Preview | Engine & Format |
| :--- | :---: | :--- |
| **`3d-blueprint-cutaway`** (`bedah-klasik`) | ![bedah-klasik](Preview/02_bedah-klasik.png) | ~40s `9:16` Indonesian narrated 3D cutaway (Three.js + HyperFrames), karaoke captions & live HUD |
| **`engineering-pixel`** (`engineering-pixel`) | ![engineering-pixel](SKILL/engineering-pixel/render-kit/preview-sheet.jpg) | 32s `9:16` 4-pass WebGL pixel-toon 3D cutaway (cast shadows, SSAO, Bayer cel, X-ray wipe, 7 HUD skins) |
| **`physics-sim-arcade`** (`physics-sim-arcade`) | ![physics-sim-arcade](Preview/18_physics-sim-arcade.png) | 60 fps pure-Python SDF bloom physics arcade (`escape_rings`, `marble_race`, `crowd_bottleneck`, `sorting_battle`) |
| **`how-it-works-3d`** (`how-it-works-3d`) | *No exported preview yet* | 16–40s `9:16` 30 fps PBR 3D cutaway (`540×960` 2× hard-pixel, DoF, haze, time rail, Room → Inside hall) |

### Group 2: 2D Character, Illustrated Cinema, Parables & Comedy

| Style ID (`SKILL/`) | Preview | Engine & Format |
| :--- | :---: | :--- |
| **`handdrawn-cinema`** (`handdrawn-cinema`) | ![handdrawn-cinema](Preview/15_handdrawn-cinema.png) | 24 fps illustrated graphic-novel cinema with multi-ref character sheet lock + 2.5D camera |
| **`blob-comedy-skit`** (`blob-comedy-skit`) | ![blob-comedy-skit](Preview/23_blob-comedy-skit.png) | 30 fps offline Canvas2D expressive squishy bean comedy rig (8 moods, lip-sync, snap-zoom punchlines) |
| **`2d-in-3d-toon`** (`cartoon-premium-kit`) | ![cartoon-premium-kit](Preview/03_cartoon-premium-kit.png) | 45–65s flat 2D hand-inked characters inside a lit 3D toon world |
| **`silhouette-psych-parable`** (`psych-parable`) | ![psych-parable](Preview/09_psych-parable.png) | 60–80s `9:16` psychology parable with 2-bone IK silhouettes (HyperFrames) |
| **`pastel-stickman-story`** (`stikman-cerita`) | ![stikman-cerita](Preview/11_stikman-cerita.png) | 2D pastel comic stickman stories (Python + Pillow + FFmpeg parallax camera) |
| **`stickman-style`** (`stickman-style`) | ![stickman-style](SKILL/stickman-style/assets/readme/previews/dark-theme-demo.gif) | 20-style Stickman Video Director (Model Engine `A1–A10` & Code Engine `B1–B10`, 890 CC0/CC-BY audio assets) |
| **`ricks-style`** (`ricks-style`) | *No exported preview yet* | 55–70s `9:16` 2D bean-head characters in painted 3D toon world (Three.js + Remotion) |

### Group 3: 3D Storytelling, Dioramas, Retro 3D & POV

| Style ID (`SKILL/`) | Preview | Engine & Format |
| :--- | :---: | :--- |
| **`iso-cozy-diorama`** (`iso-cozy-diorama`) | ![iso-cozy-diorama](Preview/20_iso-cozy-diorama.png) | 30 fps offline Three.js r188 orthographic cutaway miniature rooms |
| **`ps1-retro-3d`** (`ps1-retro-3d`) | ![ps1-retro-3d](Preview/25_ps1-retro-3d.png) | 30 fps offline Three.js r188 5th-gen low-poly mystery (`270×480` NearestFilter, vertex wobble, 15-bit dither) |
| **`clay-diorama-3d`** (`clay-diorama-3d`) | ![clay-diorama-3d](Preview/17_clay-diorama-3d.png) | Stop-motion clay 3D miniature (`24 fps` camera / `12 fps` on-twos characters, 2048px shadows) |
| **`papercraft-popup`** (`papercraft`) | ![papercraft](Preview/06_papercraft.png) | Handcrafted pop-up cardstock 3D/2D diorama with tilt-shift & paper foley |
| **`pov-painted-3d`** (`pov-painted-3d`) | ![pov-painted-3d](Preview/08_pov-painted-3d.png) | 45–120s `9:16` first-person POV painted-3D stories (9 moods, `CastRegistry`, collision audit) |
| **`blocky-3d-showcase`** (`robmotion`) | ![robmotion](Preview/10_robmotion.png) | Blocky 3D plastic avatar stories (Remotion + React Three Fiber, GTAO + 4096 shadows) |

### Group 4: Explainer, UI Motion, Riso, Collage, Data & STEM

| Style ID (`SKILL/`) | Preview | Engine & Format |
| :--- | :---: | :--- |
| **`ui-native-motion`** (`ui-native-motion`) | ![ui-native-motion](Preview/19_ui-native-motion.png) | 60 fps screen-native OS motion (`liquid-glass` Bento & `retro-95` beveled cascade) |
| **`riso-notebook-loop`** (`riso-notebook-loop`) | ![riso-notebook-loop](Preview/21_riso-notebook-loop.png) | `24 fps` cam / `12 fps` 3-frame ink-boil Risograph zine & notebook doodle loops |
| **`fern-terrain-doc`** (`fern-terrain-doc`) | ![fern-terrain-doc](Preview/22_fern-terrain-doc.png) | 30 fps offline Three.js r188 dark topographic DEM contour isoline mini-docs |
| **`scale-and-data-race`** (`scale-and-data-race`) | ![scale-and-data-race](Preview/24_scale-and-data-race.png) | 60 fps dual-mode engine: `bar_race` (Canvas2D) & `scale_parade` (Three.js r188 logarithmic pull-back) |
| **`editorial-collage`** (`editorial-collage`) | ![editorial-collage](Preview/16_editorial-collage.png) | 30 fps HyperFrames mixed-media paper cutout, Openverse archival photos & red-yarn SVG |
| **`pixel-animation-v2`** (`pixel-animation-v2`) | ![pixel-animation-v2](Preview/13_pixel-animation-v2.png) | Universal `9:16` 60 fps Bayer-dithered 8/16-bit pixel engine with `check-directing.mjs` shot gate |
| **`manim`** (`manim`) | ![manim](Preview/14_manim.png) | Programmatic math, physics & CS explainers (Manim Community Edition + Pango text) |
| **`rez-motion-custom`** (`motion-graphics`) | ![motion-graphics](Preview/05_motion-graphics.png) | Kinetic typography & editorial explainers |
| **`29-style-html-anim`** (`konten-animasi`) | ![konten-animasi](Preview/04_konten-animasi.png) | 4-stage `CHECKPOINT-*.md` HTML/SVG explainer pipeline |

### Group 5: Quick Reels & 3D Explainers Suite (`artemnovitckii-style-pack`)

![artemnovitckii 10-Style Contact Sheet](Preview/artemnovitcki-style/CONTACT_SHEET_10_STYLES.jpg)

Includes **15 sub-styles**: `ps2`, `sims`, `roblox`, `anthropic`, `vox`, `graph`, `minimalistic-graphics`, `dan-koe`, `map-route`, `breakdown`, `kurzgesagt`, `low-poly`, `minecraft`, `stick-figure`, and `zach-d-films` (`zach-3d-films`).

---

## Tools & Upstream GitHub Repositories

### Core Rendering & Libraries

| Tool | Role | Repository |
| :--- | :--- | :--- |
| **Three.js** (`r187`) | Offline WebGL 3D rendering, PBR, toon shaders, cast shadows | https://github.com/mrdoob/three.js |
| **HyperFrames** (`0.10.10`) | Deterministic HTML/Canvas/WebGL-to-MP4 frame renderer & checker | https://github.com/heygen-com/hyperframes |
| **GSAP** (`3.14.2`) | Deterministic timeline animation engine | https://github.com/greensock/GSAP |
| **Manim Community** (`0.22.1`) | Programmatic math, physics & CS animation engine | https://github.com/ManimCommunity/manim |
| **Remotion** | React-based video composition for `ricks-style` & `robmotion` | https://github.com/remotion-dev/remotion |
| **Playwright** | Headless Chromium runner for deterministic capture & QA | https://github.com/microsoft/playwright-python |
| **FFmpeg** | Encoding, 2-pass linear `-14 LUFS` mastering, contact sheets & delivery checks | https://github.com/FFmpeg/FFmpeg |

### Audio, QA, Reverse-Engineering & Writing Tools

| Tool | Role | Repository |
| :--- | :--- | :--- |
| **earshot** *(gitignored local install)* | CPU-only procedural foley, SFX & ambience synthesis + audio QA | https://github.com/Leonxlnx/earshot |
| **ffmpeg-skill** | 41 stdlib-only FFmpeg scripts (`check.py`, `export.py`, `join.py`, `caption.py`, `loop.py`) | https://github.com/kajisho5/ffmpeg-skill |
| **video-director** *(gitignored local install)* | Timeline schema validator (`check_timeline.py`), QA rubric & critic workflow | https://github.com/win4r/video-director |
| **rea-video** *(gitignored local install)* | Shot-by-shot reference video reverse-engineering into timelines & contact sheets | https://github.com/JuneYaooo/rea-video |
| **humanizer** *(gitignored local install)* | Anti-AI-slop rewriting checklist (EN & ID) | https://github.com/blader/humanizer |
| **faster-whisper** | Word-level forced alignment for captions & karaoke timing | https://github.com/SYSTRAN/faster-whisper |
| **edge-tts** | Free neural TTS voiceover option inside `vo_pipeline.py` | https://github.com/rany2/edge-tts |
| **yt-dlp** | Reference video downloader (into `Reference/<N>_ref/` only) | https://github.com/yt-dlp/yt-dlp |
| **Openverse API** | Commercial-only (`cc0`, `pdm`, `by`) archival media & audio search | https://github.com/WordPress/openverse |
| **pixelfx** | 244 MIT pure-code pixel art VFX & sprite-sheet engine + HyperFrames deterministic seek bridge (`gallery/fonts/` excluded) | https://github.com/patch-gg/pixelfx |

### External Style Pack Sources

| Package | Repository |
| :--- | :--- |
| **`artemnovitckii-style-pack`** | https://github.com/artemnovitckii/claude-animation-skills |
| **`stickman-style`** | https://github.com/doorlessai/stickman-video-director |
| **castfig** (referenced by `artemnovitckii-style-pack`) | https://github.com/BarakBurger/castfig |
| **sherpa-onnx** (referenced by `artemnovitckii-style-pack`) | https://github.com/k2-fsa/sherpa-onnx |

---

## Quick Start

```powershell
# 1. Run workspace health check
python "Tools/runners/studio_doctor.py"

# 2. List all style IDs or inspect a single style card
python "Tools/runners/style_brief.py" --list
python "Tools/runners/style_brief.py" engineering-pixel

# 3. Scaffold a new isolated project (zero boilerplate tokens)
python "Tools/runners/scaffold_project.py" engineering-pixel --title "Inside a Power Drill"

# 4. Validate storyboard before coding scenes
python "Tools/director/storyboard_gate.py" "Project/1_project"

# 5. Build compact Look Proof sheet (Stage A)
python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/1_project/verify/look_proof"

# 6. Post-render QA scorecard & copyright firewall (Stage B)
python "Tools/pipeline/qc/director_gate.py" "Project/1_project"
python "Tools/pipeline/compliance/asset_firewall.py" "Project/1_project"
```

---

## Repository Hygiene & Copyright Policy

- **No copyrighted assets or proprietary fonts:** Bundled vendor fonts are SIL OFL; `openverse_cli.py` hard-blocks `BY-SA`, `NC`, and `ND` licenses.
- **No third-party trademarks or creator names** in generated titles, descriptions, tags, or visuals.
- **Study-only frames** (e.g., `SKILL/ricks-style/references/` and `SKILL/how-it-works-3d/references/frames/`) are strictly blocked from entering `Project/*/assets/` or renders via `scaffold_project.py` and `asset_firewall.py`.
- **Secrets:** Keep API keys in `.env` (gitignored); never commit credentials.
