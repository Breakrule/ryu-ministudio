# Recommended Tools Stack — Pixel Animation v2 (`pixel-animation-v2`)

Tools are grouped by role so you have full freedom to search commercial-safe CC0 libraries, code custom directed pixel animations, craft local SVG/LibreSprite sprites, synthesize retro audio, or optionally invoke Gemini image generation. All bundled code and procedural assets are 100% original and copyright-clean.

---

## 1. Core Video & Deterministic Pixel Engine

| Tool | Role | Cost / License | Notes |
|---|---|---|---|
| **HyperFrames** | Master timeline, modular compositions, audio mixing, lint (`check`), visual QA (`snapshot`), 60fps MP4 render | Built-in CLI (`plugin-cli.mjs`) | Frame-exact `hf-seek` guarantees smooth 60fps animation, zero drift, and interactive preview in the HyperFrames desktop app |
| **`render-kit/engine/`** *(bundled)* | `360×640` Bayer `PixelBuffer`, `Camera2D`, 5×7/5×8 pixel font, **`shapes.js`** (primitives, `outlineMask`, `shade`, ASCII sprites, 10 props), **`fx.js`** (9 particle presets, shockwave, speedlines, sunburst, flash, trail, `postCRT`, glitch, mosaic, disintegrate, `paletteCycle`), **`motion.js`** (11 presets, `hitStopTime`, beat helpers, `escalate`), **`mascot.js`** (`BLIP` 6-expr host), `ui-widgets.js`, `kawaii-rig.js`, `macro-subjects.js` | Included (100% Original / Free) | Works 100% offline with zero external runtime dependencies |
| **FFmpeg** | Nearest-neighbor sprite quantization, `#FF00FF` chroma-key extraction, audio conversion, two-pass `-14 LUFS` mastering | Free (GPL/LGPL) | Essential local Swiss-army tool for pixel-locked raster prep and broadcast audio mastering |

### Optional HyperFrames Registry Add-Ons (`npx hyperframes catalog`)
Install selectively with `npx hyperframes add <name> --json` and restyle to `FRAME.md` when a topic benefits from them:
- `grid-pixelate-wipe` — mosaic transition between acts
- `oscilloscope-trace` — retro waveform/signal plots (audio, finance volatility, radio, tech)
- `before-after-wipe` / `comparison-split` — DOM-layer comparison reveals
- `yt-lcd-background` — subtle retro CRT/LCD texture for computing/gaming stories
- `count-up` / `number-wheel` — DOM numeric stat roll-ups

---

## 2. Visual Creation & Free-to-Use Sprite Tools (Mix & Match Freely!)

| Method | Tool / Source | Cost / License | Best Use |
|---|---|---|---|
| **Free Open Pixel Libraries** | **Kenney.nl**, **OpenGameArt**, **itch.io (CC0)**, **Pixelarticons**, **Wikimedia Commons** | **Free (`CC0` / `MIT` / `PD`)** | Instant characters, props, coins, buildings, food, RPG tilesets, UI icons, sprite sheets (`references/FREE-ASSETS.md`) |
| **Procedural Pixel Engine** | **`render-kit/engine/`** (`PixelBuffer`, `Camera2D`, `ui-widgets.js`, `kawaii-rig.js`) | **Free (Bundled)** | Animated diagrams, cutaways, charts, timelines, parallax skylines, physics, particle effects, custom UI |
| **Offline Crisp SVG-to-Pixel** | Hand-authored `<svg shape-rendering="crispEdges">` in `assets/sprites/*.svg` | **Free / Zero Tokens** | Custom icons, logos, maps, vehicles, products, props snapped crisp onto `360×640` via `drawSpriteObject` |
| **Pixel Art Editors** | **LibreSprite** (free fork) / **Aseprite** / **Piskel** (free web) | Free (GPL/Apache) / Paid | Hand-painted sprites, custom tilesets, and multi-frame walk/action sprite sheets (`drawSpriteFrame`) |
| **Optional AI Pixel Art** | **Antigravity `image-generator` (Gemini)** or **`gemini-api` CLI** (`gemini-nano-banana-3` / `gemini-3.1-flash-lite-image`) | **Optional** (Quota/API) | Fast 16-bit illustrated 9:16 scenes, expressive characters, or complex isolated `#FF00FF` props — **always use detailed prompts from `references/PROMPTS.md`** |

---

## 3. Free Chiptune Music & Retro SFX Tools

| Tool / Source | Role | Cost / License | Notes |
|---|---|---|---|
| **`engine/sfx-synth.mjs`** *(bundled)* | Deterministic `48 kHz stereo` Node BGM + core SFX synthesizer | **Free (Bundled / Original)** | **8** `meta.audioMood` BGM presets (`upbeat`, `finance`, `mystery`, `arcade`, `cozy`, `noir`, `heroic`, `cyber`) with pre-drop drum fills + automatic SFX side-chain ducking, 11 core SFX, pre-payoff silence drops, and automatic external `.wav` peak scanning into `sfx-peaks.json` |
| **`engine/sfx-extra.mjs`** *(bundled)* | 22 extended layered procedural `48 kHz stereo` SFX | **Free (Bundled / Original)** | `riser`, `drop`, `shatter`, `glitch`, `sparkle`, `levelup`, `combo-1..4`, `zap`, `thud`, `swoosh-down`, `type`, `boing`, `stinger`, `error`, `swell`, `rewind`, `powerup`, `blip-up`, `blip-down` |
| **Earshot / Openverse CLI** *(workspace)* | Procedural foley (`earshot`) & commercial-safe `CC0`/`PD`/`CC-BY` audio (`openverse_cli.py`) | **Free (Commercial-Safe)** | `openverse_cli.py` defaults to `--license cc0,pdm,by` (excludes `NC`/`ND`/`BY-SA` automatically and writes provenance) |
| **Kenney Audio / Freesound (CC0) / OpenGameArt (CC0) / FreePD** | Free-to-use SFX & retro music libraries | **Free (`CC0`)** | Huge catalog of coins, clicks, impacts, footsteps, ambient foley, and retro loops (`references/FREE-ASSETS.md`) |
| **ChipTone** (`sfbgames.ch/chiptone`) / **jsfxr** / **Bfxr** | Instant retro 8-bit SFX designer | **Free (`CC0` output)** | Fast custom clicks, jumps, lasers, crunches, power-ups, alarms |
| **BeepBox / JummBox / FamiStudio** | Browser / desktop chiptune & NES tracker | **Free (Open Source)** | Compose exact bar-locked loops at any BPM/key with pulse/triangle/FM/noise channels |

---

## 4. Verification & QA Tools

| Tool | Command | Purpose |
|---|---|---|
| **Timeline Gate (`video-director`)** | `& "Tools\standalone\video-director\.venv\Scripts\python.exe" "Tools\standalone\video-director\video-director\scripts\check_timeline.py" timeline.json` | Pre-code validation: gaps, whole-bar loops, hook `<= 3s` & size floor, read-time holds, `terms`, pre-payoff silence |
| **Scene Director Gate (`render-kit`)** | `node scripts/check-directing.mjs timeline.json --strict` | Anti-slop & anti-sameness gate: validates `shots[]` verbs/motions/cameras/FX, 16th-note beat grid, variety budget, impact FX+SFX feedback, dead air, and loop hero continuity |
| **Timeline Sync (`render-kit`)** | `node scripts/sync-timeline.mjs` | Validates bitmap glyph coverage, generates `engine/timeline-data.js`, updates `hyperframes.json`, writes peak-aligned `<audio>` tracks in `index.html`, and audits 16th-note beat-grid alignment |
| **HyperFrames Check** | `& "Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd" check --json` *(or `plugin-cli.mjs`)* | Lint, runtime errors, layout/overlap audit, audio track validation |
| **HyperFrames Snapshot** | `& "Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd" snapshot --at <times> --out out/qa --json` | Contact sheets + full-res PNGs for visual inspection |
| **Master Video QA (`video-director`)** | `& "Tools\standalone\video-director\.venv\Scripts\python.exe" "Tools\standalone\video-director\video-director\scripts\qa_video.py" out/master.mp4 --out out/qa --beats timeline.json --loop` | `hook_sheet.jpg` (`0–3s`), `phone_sheet.jpg` (`360px`), rendered font size & contrast (`>= 7:1`), pops/flashes/freezes, loop seam + speed ratio, `ebur128` loudness, silence before payoff, loudest 100 ms |
| **`rea-video` Probe** *(if installed)* | `rea-video --lang en probe out/master.mp4` | Confirm `1080×1920`, `60fps`, exact duration, `H.264`, `9:16` metadata |
