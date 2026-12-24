---
name: riso-notebook-loop
description: "Risograph Zine & Boiling Notebook-Doodle visual loop and mental-model explainer engine (1080x1920 @ 24fps camera / 12fps 3-frame seeded line boil). Built for Threads, Instagram Reels, YouTube Shorts, and TikTok with cached static paper stocks (lined-notebook, grid-graph, kraft-zine, chalk-slate), true multiply Risograph spot-color misregistration + halftone stipple, chisel-tip highlighter sweeps, 12 procedural boiling doodle icons, 8 procedural 48 kHz foley WAVs, safe-zone Lora/Fredoka/JetBrains Mono typography, and deterministic Playwright -> FFmpeg 9.1 rendering."
---

# Risograph Zine & Boiling Notebook-Doodle (`riso-notebook-loop`)

Tactile indie printmaker & hand-drawn notebook mental-model engine (`1080x1920 @ 24fps` camera, `12fps` 3-frame deterministic seeded line boil), engineered 100% offline for **Threads visual loops**, **Instagram Reels**, **YouTube Shorts**, and **TikTok**.

---

## Core Visual Pillars

1. **Static Physical Paper + Living 12fps Line Boil:** Paper stocks (`lined-notebook`, `grid-graph`, `kraft-zine`, `chalk-slate`) are cached once at `1080x1920` so paper grain, notebook ruling, binder holes, and page edges NEVER boil. Drawn ink outlines boil on a crisp 3-frame deterministic `mulberry32` cycle (`12fps` held on twos inside `24fps` smooth overhead camera breathe).
2. **True Multiply Risograph Spot-Color Overprint:** Two soy-ink spot drums with cached angled halftone stipple screens (`45°` & `15°`) and intentional **`3–5px` registration offset** (`multiply` on light paper stocks; `screen` on `chalk-slate`), producing unmistakable printmaking depth.
3. **Animated Chisel-Tip Highlighter Sweeps:** Left-to-right marker strokes with beveled tips, wet-edge pigment pooling, and endpoint ink bleed gliding underneath `Lora` headlines and active caption words.
4. **12 Hand-Drawn Boiling Diagram Primitives:** `brain_gears`, `hourglass`, `snowball`, `lightbulb`, `battery`, `ladder`, `loop_arrows`, `scale_balance`, `clock`, `chart_curve`, `person_doodle`, `magnifying_glass`.
5. **Unified 9:16 Safe Zone (`x: 60..885, y: 250..1500`):** Every headline (`>= 84px` hook), card, diagram, formula strip, and kinetic caption (`>= 44px`) centers around `cx = 472.5`, leaving the right-hand Reels/Shorts/TikTok action rail (`x > 885`) and bottom caption/UI tray (`y > 1500`) completely clear with **`>= 7:1` luminance contrast**.

See [references/STYLE_AND_CRAFT.md](references/STYLE_AND_CRAFT.md) for line-boil math, misregistration offsets, palette hexes, and layout geometry.

---

## Paper Stock & Spot-Color System

| Palette (`engine/palettes.js`) | Default Paper (`paper`) | Primary Ink | Spot Drum 1 | Spot Drum 2 |
| :--- | :--- | :--- | :--- | :--- |
| `coral-teal-indigo` | `lined-notebook` | Indigo `#171C3A` | Coral `#F15B4C` | Teal `#0E9AA7` |
| `sunflower-cobalt-ink` | `grid-graph` | Blueprint `#121B33` | Cobalt `#2357D9` | Sunflower `#F2B11C` |
| `crimson-mint-charcoal` | `lined-notebook` | Charcoal `#1B1A1E` | Crimson `#DC3B4B` | Mint `#2BA88F` |
| `ochre-plum-cream` | `kraft-zine` | Aubergine `#211129` | Ochre `#D87A24` | Plum `#7E2E72` |
| `chalk-pastel-slate` | `chalk-slate` | Chalk `#F4F2E9` | Pastel Coral `#FF8A7A` | Pastel Mint `#6BE3C6` |

---

## Two Production Workflows

### Workflow A — 8–15s Seamless Threads / Reels / TikTok Visual Loop
Designed for ultra-high replay rate and sound-off comprehension:
- **Structure (4 beats, `loop: true`, music-clock whole bars e.g. `12.0s` @ `120 BPM = 6 bars`):**
  1. **Hook (`0.0–3.0s`):** Bold `>= 88px` `Lora` contrast headline + animated highlighter sweep + `comparison` layout.
  2. **Interactive Prediction (`3.0–6.0s`):** `prediction` layout (`A/B/C` quick guess + boiling countdown clock).
  3. **Hero Payoff (`6.0–9.2s`):** Half-second silence breath before `chart_reveal` / stamped hero stat + `bell_insight.wav`.
  4. **Takeaway & Loop Close (`9.2–12.0s`):** `loop_close` rotating arrows + reflection prompt that flows right back into Beat 1 (`loop_click.wav`).
- **Audio:** Package-native procedural foley (`assets/sfx/*.wav`) + optional minimalist procedural BGM (`compose_bgm.py`) or crisp optional VO. Works great even muted!

### Workflow B — 30–50s Mental-Model & Concept Explainer
Designed for YouTube Shorts, Reels, and educational channels with full narration:
- **Structure (7–10 beats, `loop: false` or seamless bridge):**
  - Rotate across layouts (`comparison` -> `hero_icon` with marginalia arrows -> `prediction` -> `chart_reveal` -> `loop_close`) and vary visual rhythm every `3–5s` so the viewer sees fresh hand-sketched proof on every sentence.
- **Audio:**
  1. Generate VO + word alignment via `Tools/pipeline/audio/vo_pipeline.py` -> `vo.wav`, `words.json`.
  2. Layer package-native foley from `SKILL/riso-notebook-loop/assets/sfx/` (`pen_scratch_short.wav`, `pen_scratch_long.wav`, `highlighter_sweep.wav`, `paper_flip.wav`, `stamp_thump.wav`, `chalk_tap.wav`, `bell_insight.wav`, `loop_click.wav`) plus optional `score_router.py` / `earshot`.
  3. Master to `-14 LUFS` via `Tools/pipeline/audio/master_audio.py`.
  4. Pass `--words Project/<N>_project/assets/vo/words.json` into `build_riso.py` for exact word-highlighted `Fredoka` kinetic captions.

---

## CLI Build & Render Commands

All production renders live inside `Project/<N>_project/` (never write project files inside `SKILL/`).

### 1. Pre-Generate / Refresh Original 48 kHz Stereo SFX Pack (Maintainer Only)
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
  "d:\animation\Mini Studio\SKILL\riso-notebook-loop\engine\sfx_synth.py"
```

### 2. Compile Offline Episode Bundle (`build_riso.py`)
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
  "d:\animation\Mini Studio\SKILL\riso-notebook-loop\scripts\build_riso.py" `
  --storyboard "Project/<N>_project/src/storyboard.json" `
  --words "Project/<N>_project/assets/vo/words.json" `
  --out-dir "Project/<N>_project/src/episode"
```
*(Optional overrides: `--palette sunflower-cobalt-ink`, `--paper grid-graph`, `--audio Project/<N>_project/assets/mix.wav`.)*

### 3. Render Stage-A Look Proof Stills (4 × 1080×1920 PNG)
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
  "d:\animation\Mini Studio\SKILL\riso-notebook-loop\scripts\render_riso.py" `
  --web-dir "Project/<N>_project/src/episode" `
  --out "Project/<N>_project/verify/proofs" `
  --stills-only
```

### 4. Render Final 24fps Delivery MP4 (FFmpeg 9.1 `-fps_mode cfr`)
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
  "d:\animation\Mini Studio\SKILL\riso-notebook-loop\scripts\render_riso.py" `
  --web-dir "Project/<N>_project/src/episode" `
  --audio "Project/<N>_project/assets/mix.wav" `
  --fps 24 `
  --out "Project/<N>_project/final.mp4"
```

---

## Green-Dollar, Anti-Sameness & YPP Compliance

- **0:00–0:15 Clean Zone:** Zero profanity, dark/violent buzzwords, shock framing, or third-party trademarks in Titles, Thumbnails, Hooks, Captions, or VO.
- **100% Original & Offline Provenance:** Zero external CDN calls, zero commercial fonts, zero ripped graphics. Every paper grain, halftone dot screen, boiling doodle icon, and 48 kHz WAV foley cue is procedurally synthesized; fonts are SIL OFL from `Tools/vendor/fonts/`.
- **Anti-Sameness Diversity (`episode_ledger.py`):** Rotate across the 5 Risograph ink palettes, 4 paper stocks (`lined-notebook`, `grid-graph`, `kraft-zine`, `chalk-slate`), 12 icons, and layout orders across consecutive episodes so every upload satisfies `>= 6/9` unique DNA dimensions and beats repetitive-content YPP rejections.
- **Pre-Code & Post-Render Gates:** Validate `timeline.json` via `storyboard_gate.py` (starter template in `render-kit/timeline.example.json`) before building, and run `Tools/pipeline/qc/director_gate.py` + Independent Critic after final render.
