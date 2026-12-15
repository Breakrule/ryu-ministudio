# Universal 8-Bit Pixel Explainer — HyperFrames Render Kit

A clean, modular, zero-dependency **HyperFrames** render kit for producing `1080×1920 @ 60fps` vertical 8-bit / 16-bit pixel-art videos on **any topic** (finance, tech, history, coding, food, productivity, gaming, sports, lists, storytelling, and science/medicine).

## Architecture

| File | Purpose |
|---|---|
| `index.html` | Root 9:16 (`1080×1920`) HyperFrames composition with declarative scene slots, chiptune/retro BGM track, and beat-aligned SFX tracks |
| `episode.config.js` | Quick starter config — customize palette, BPM, duration, headlines, counters, speech bubbles, or cutaway callouts (or author bespoke `engine/<topic>-scene.js` modules for full freedom!) |
| `frame.md` | Normative visual tokens (`../references/FRAME.md`) read automatically by HyperFrames |
| `SPEC.md` | Director's brief template (story arc, visual sources, camera plan, audio plan, QA beats) |
| `engine/pixel-renderer.js` | Deterministic `360×640` RGBA framebuffer with 4×4 ordered Bayer dithering, 3D-shaded capsules/ellipsoids, 1-vpx outlines, 12 universal `PALETTE_PRESETS`, and 3× nearest-neighbor upscale |
| `engine/camera.js` | Deterministic `Camera2D` (smooth pan, dolly zoom, drift, impact shake), `drawParallaxLayers`, `drawHorizontalWipe`, and `drawIrisWipe` |
| `engine/pixel-font.js` | Offline 5×7 ALL-CAPS pixel bitmap font (slashed `0`, 1-vpx dark outline, `{gold}` / `{green}` / `{red}` / `{blue}` / `{purple}` semantic color tags) |
| `engine/kawaii-rig.js` | Expressive sclera eyes with gaze tracking, deterministic blinking, keyed mood states, blush, and sweat drops (optional per topic!) |
| `engine/macro-subjects.js` | Flexible subject & sprite blit helpers: `drawSpriteBackdrop`, `drawSpriteObject`, `drawSpriteFrame` (multi-frame sprite sheets), plus procedural builders (`side-profile-head`, `torso-organ`, `surface-macro`, `kawaii-hero`) |
| `engine/ui-widgets.js` | Direction-aware `drawLeaderCallout`, `drawProgressBar`, `drawPixelBarChart`, `drawSplitDivider`, `drawSpeechBubble`, `drawCountdownDisplay`, `drawRollingCounter`, `drawSpeedBadge`, `drawZoomReticle`, `drawCutawayWipe`, `drawXRayFlash` |
| `engine/sfx-synth.mjs` | Zero-dependency Node script generating royalty-free WAV retro SFX + seamless chiptune BGM into `assets/audio/` (clone & customize for any BPM, key, duration, or topic SFX!) |
| `compositions/scene-*.html` | Starter modular HyperFrames scenes (`scene-hook`, `scene-mechanism`, `scene-payoff`, `scene-cutaway`, optional `captions`) |

## Quick Start

```powershell
# 1. Generate starter 8-bit WAV audio (or customize for your topic's BPM/key/SFX, or drop in CC0 WAVs)
node engine/sfx-synth.mjs

# 2. Validate HyperFrames contract (run via HyperFrames skill launcher)
$hf = "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs"
node $hf check --json

# 3. Capture & visually inspect beat snapshots
node $hf snapshot --at 0,4.5,16.5,24.5,26.05,31.95 --out out/qa --json

# 4. Preview interactively in the HyperFrames desktop app / browser
node $hf preview

# 5. Render final vertical 60fps MP4
node $hf render -o out/episode.mp4 --fps 60 --json

# 6. Two-pass linear loudness master to -14.0 LUFS / -1.0 dBTP (see ../references/SOUND.md)
```

## Mixing Free CC0, Local SVG, Aseprite, or Optional Gemini Sprites

Save all external images locally under `assets/sprites/` (never hotlink remote URLs), preload them as hidden `<img>` elements inside each composition `<template>`, and composite deterministically onto `PixelBuffer`:
- Full 9:16 backdrops -> `drawSpriteBackdrop(fb, img, opts)`
- Isolated movable props / icons -> `drawSpriteObject(fb, img, cx, cy, w, h, opts)`
- Animated sprite sheets (`cols × rows`) -> `drawSpriteFrame(fb, sheetImg, frameIdx, cols, rows, cx, cy, w, h, opts)`
