# REMIX.md — End-to-End Production Runbook (Any Topic)

Follow this workflow to turn **any idea** (science, finance, tech, history, food, productivity, gaming, sports, lists, comparisons, storytelling) into a verified 60fps vertical 8-bit explainer in HyperFrames.

---

## Step 0 — Choose Story Structure, Duration & Visual Archetype

Let the **idea** decide everything — never force an awkward template onto the topic:

- **Pick Runtime & Beat Architecture:**
  - `15–24s`: 1 punchy insight, trivia shock, or quick myth-bust (3 beats).
  - `30–36s`: Deep dive into 1 mechanism, concept, or comparison (5 beats).
  - `45–60s`: Multi-point explainer ("5 Causes...", "4 Money Traps...", "How X Evolved") — Hook (`3–4s`) -> `3–5` illustrated chapters (`5–8s` each) -> Payoff/Takeaway (`6–10s`) -> Loop Closure (`3–4s`).
  - `60–90s`: Narrative mini-documentary or multi-act story.
- **Pick Visual Archetype(s) (`references/STYLE.md`):**
  - Kawaii acting (`kawaii-rig.js`), cutaway cross-section (`drawCutawayWipe`), multi-point progress bar (`drawProgressBar`), data/bar-chart or VS split (`drawPixelBarChart`, `drawSplitDivider`), parallax world/RPG diorama (`drawParallaxLayers`, `drawSpriteFrame`), or illustrated 16-bit scene + pixel HUD (`drawSpriteBackdrop`, `drawSpriteObject`).
- **Pick Camera Choreography (`engine/camera.js`):**
  - Plan deliberate moves per beat: smooth pan, radial/dolly zoom, whip-pan, parallax scroll, impact shake, iris/horizontal/cutaway wipe, and subtle handheld drift.

---

## Step 1 — Pre-Production Gate (`TREATMENT.md`, `FACTS.md` & `timeline.json`)

- **Escape sameness (`TREATMENT.md`):** Pick 1–2 outside-genre benchmarks (grammar only), write **3 candidate structures and kill 2**, declare dials, constant, accent meaning, and 1–3 searchable `terms`.
- **Trace truth (`FACTS.md`):** Verify statistics, dates, mechanisms, or domain claims against primary sources (never invent numbers; mark illustrative visuals `SCHEMATIC` / `ILLUSTRATION` at `>= 24 px`).
- **Single-Source Directed Timeline (`timeline.json`):** Author exact 16th-note bar-locked timestamps, BPM & bar count, `objects[]`, `scenes[]` (`start`, `end`, `beats`, `shots[]` per `references/DIRECTING.md`, `reads`, `transitionOut`), `hero.t` (`60–90%`), pre-payoff `silences[]` (`>= 0.4s`), `terms[]`, `texts[]` (hook `scale=3` / `px: 88`; body/terms `scale=2` / `px: 58`, holds `>= max(1.5, 1.0 + 0.3 × words)`), and `sfx[]` anchored to named beats.
- **Run BOTH plan gates BEFORE coding:**
  ```powershell
  & "Tools\standalone\video-director\.venv\Scripts\python.exe" "Tools\standalone\video-director\video-director\scripts\check_timeline.py" timeline.json
  node scripts/check-directing.mjs timeline.json --strict
  ```
  Both must exit `0` (`0 errors, 0 warnings`).

---

## Step 2 — Clone Neutral `render-kit/` & Sync Timeline

```powershell
Copy-Item -Recurse "SKILL\pixel-animation-v2\render-kit" "Project\<N>_project\src"
Set-Location "Project\<N>_project\src"
```

- Pick one of the 12 built-in palettes in `timeline.json` (`meta.palette`) or define a custom 4-stop ramp.
- Never duplicate durations or offsets by hand across `hyperframes.json`, `index.html`, and `compositions/*.html` — run `node engine/sfx-synth.mjs` and `node scripts/sync-timeline.mjs` whenever `timeline.json` changes.

---

## Step 3 — Source or Create Objects, Sprites & Scenes (4 Equal Creative Options!)

You have **full freedom** to mix any combination of the 4 methods below. **Gemini `image-generator` is strictly OPTIONAL.**

### Option A — Search & Use Free-to-Use Open Pixel Assets (CC0 / Public Domain / MIT)
- Search verified free-to-use pixel art libraries listed in `references/FREE-ASSETS.md` (Kenney.nl CC0, OpenGameArt CC0, itch.io CC0, Pixelarticons MIT, Wikimedia Commons CC0/PD).
- Download locally into `assets/sprites/` (record attribution in `CREDITS.md` if CC-BY; zero attribution needed for CC0/PD).
- Quantize nearest-neighbor to logical pixel size via FFmpeg if needed:
  ```powershell
  ffmpeg -y -i "raw-sprite.png" -vf "scale=64:64:force_original_aspect_ratio=decrease:flags=neighbor" "assets/sprites/prop.png"
  ```
- Composite static cutouts via `drawSpriteObject(...)` or animate multi-frame sprite sheets deterministically via `drawSpriteFrame(fb, sheetImg, frameIdx, cols, rows, cx, cy, w, h)`.

### Option B — Build Bespoke Code, Shapes, Props & Game-Feel FX (`render-kit/engine/`)
- Combine `shapes.js` (polygons, rounded rects, rings, stars, arrows, gears, bolts, ASCII sprites, 10 props, `outlineMask`, `shade`), `fx.js` (9 particle presets, shockwaves, speedlines, sunburst, flash, trail, glitch, mosaic, disintegrate, `postCRT`), `motion.js` (11 presets, `hitStopTime`, `beatPulse`, `escalate`), `mascot.js` (`drawBlip`), and `ui-widgets.js` directly on `PixelBuffer` (`360×640`) driven by `Camera2D` (`engine/camera.js`).
- Call `applySignatureLook(fb)` before `drawHudScrim` + `drawActiveHeadline` for the signature hardware finish. Zero external dependencies, 100% original & copyright-clean.

### Option C — Hand-Crafted Offline Crisp SVG / Aseprite / LibreSprite Sprites (Zero API Tokens!)
- Author clean pixel-crisp `.svg` assets (`shape-rendering="crispEdges"`, solid 4-tone fills, `#0B0E10` ink outline) in `assets/sprites/<name>.svg`, OR paint PNGs/sprite sheets in LibreSprite/Aseprite.
- Load via hidden `<img>` inside `<template>` and composite with `drawSpriteBackdrop` / `drawSpriteObject` / `drawSpriteFrame` — `PixelBuffer.blitExternalImage` rasterizes nearest-neighbor directly onto `360×640`!

### Option D — Optional Gemini `image-generator` (or `gemini-api` CLI)
- Use whenever an idea benefits from rich custom 16-bit scenes, characters, environments, or complex unique props.
- **Always craft a detailed, structured prompt using `references/PROMPTS.md`** (specifying aspect ratio, top 32–36% clear HUD zone for 9:16 scenes, solid flat `#FF00FF` chroma background with zero drop shadow for movable cutouts, 16-bit pixel density, `#0B0E10` crisp outlines, zero baked text/arrows).
- Quantize via FFmpeg nearest-neighbor (and `colorkey=0xFF00FF:0.22:0.0` for cutouts), then **visually inspect the processed PNG before wiring it into a composition**.
- If image generation is unavailable or out of quota, pivot effortlessly to Option A (CC0 assets), Option C (crisp local `.svg`), or Option B (procedural `PixelBuffer`) — never stall!

### Mandatory HyperFrames Sprite Preload Pattern (`window.READY`)
Always mount local sprites as hidden `<img>` elements inside each composition `<template>` and pass their IDs to `mountScene(id, renderAt, { preloadImgIds: ["hero-sprite"] })` so `window.READY` awaits `img.decode()` before Frame 0 capture (never race async `load` events or fetch remote URLs):
```html
<img id="hero-sprite" src="../assets/sprites/hero-360x640.png" alt="" style="display:none" />
```
```js
import { mountScene } from "../engine/timeline.js";
mountScene("scene-hook", renderAt, { preloadImgIds: ["hero-sprite"] });
```

---

## Step 4 — Compose Modular HyperFrames Scenes

- Keep each logical act/section in its own `compositions/scene-*.html` mounted in `index.html`.
- Every `.clip` host `<div>` MUST declare **both** `id="..."` and `data-composition-id="..."` matching the child `<div data-composition-id="...">`.
- Drive `renderAt(clock.t)` solely from a GSAP timeline registered on `window.__timelines["<composition-id>"]` (never attach `hf-seek` inside sub-compositions; mark full-bleed `<canvas>` with `data-layout-allow-overflow`).
- Remember JavaScript `.map` pitfall: never pass bare `hexToU32` to `.map(hexToU32)` — always write `.map((h) => hexToU32(h))`!

---

## Step 5 — Synthesize `48 kHz Stereo` Audio & Sync Tracks

- Run `node engine/sfx-extra.mjs` (22 extended layered procedural WAVs) and `node engine/sfx-synth.mjs` (8 BGM moods with drum fills + SFX ducking, 11 core SFX, and `assets/audio/sfx-peaks.json`), or drop verified commercial-safe **CC0** `48 kHz stereo` WAVs into `assets/audio/`.
- Run `node scripts/sync-timeline.mjs` to validate all bitmap glyphs, generate `engine/timeline-data.js`, update `hyperframes.json`, write peak-aligned `<audio>` tracks into `index.html`, and verify 16th-note beat-grid alignment.

---

## Step 6 — Automated Lint, `qa_video.py`, & Clean-Context Critic (Mandatory!)

Run inside `Project/<N>_project/src` (using Mini Studio's workspace HyperFrames CLI `Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd` or `plugin-cli.mjs`):
```powershell
$hf = "d:\animation\Mini Studio\Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd"
$py = "d:\animation\Mini Studio\Tools\standalone\video-director\.venv\Scripts\python.exe"
$vd = "d:\animation\Mini Studio\Tools\standalone\video-director\video-director\scripts"

# 1. Plan & HyperFrames contract gates (0 errors)
& $py "$vd\check_timeline.py" timeline.json
& $hf check --json

# 2. Capture beat snapshots (look proof + transitions + loop boundaries)
& $hf snapshot --at 0,0.3,3.8,7.3,10.5,14.05,19.95 --out ..\verify\qa_v1 --json
```

Render `60 fps`, apply two-pass linear `-14 LUFS / -1.5 dBTP` mastering (`references/SOUND.md`), then run **`qa_video.py`** on the mastered MP4:
```powershell
& $hf render -o ..\build\draft.mp4 --fps 60 --json
# ... two-pass loudnorm -> ..\episode.mp4 ...
& $py "$vd\qa_video.py" ..\episode.mp4 --out ..\verify\qa_final --beats timeline.json --loop
```

Inspect `hook_sheet.jpg` (`0–3s` muted test), `phone_sheet.jpg` (`360px` readability), `beats_sheet.jpg`, and `report.md`, then run an **independent clean-context critic** (`Tools/standalone/video-director/video-director/references/quality.md` §4) with the sheets, `TREATMENT.md`, `timeline.json`, and `FACTS.md` (ship when all 9 axes >= 8 and 0 P0 defects; 1 fix round max).

---

## Step 7 — Delivery Checklist (`60 fps`, `-14 LUFS`, Verified)

- [ ] `check_timeline.py`: 0 errors.
- [ ] `hyperframes check --json`: 0 errors.
- [ ] `qa_video.py`: hook/term font size & contrast PASS (`>= 7:1`), Frame 0 PASS, 0 unintended flashes/pops/freezes, loop seam & speed ratio PASS, `-14 LUFS ±1` / `<= -1 dBTP`, silence before peak, loudest 100 ms on payoff.
- [ ] Clean-context critic signed off (>= 8 on all 9 axes, 0 P0s) and `REVIEW.md` recorded.
