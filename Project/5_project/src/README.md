# Universal 8-Bit Pixel Explainer — HyperFrames Render Kit (v2)

A clean, topic-neutral, zero-dependency **HyperFrames** render kit for producing `1080×1920 @ 60fps` vertical 8-bit / 16-bit pixel-art videos on **any topic**, integrated with `video-director` pre-production and QA gates (`check_timeline.py`, `qa_video.py`, and clean-context critic review).

*(For a worked kawaii/biology episode example separated out to avoid demo anchoring, see `../examples/coffee-adenosine/`.)*

## Architecture

| File | Purpose |
|---|---|
| `TREATMENT.md` | Pre-production brief template (benchmark, 3 candidate structures, dials, beat sheet, sound plan) |
| `FACTS.md` | Claim & number traceability table + illustrative/schematic labels |
| `timeline.json` | **Single source of truth** for duration, BPM, palette, scenes, named beats, `hero.t`, `silences[]`, `terms[]`, `texts[]`, and `sfx[]` |
| `scripts/sync-timeline.mjs` | Validates bitmap glyphs, generates `engine/timeline-data.js`, updates `hyperframes.json`, and writes peak-aligned `<audio>` tracks into `index.html` |
| `index.html` | Root 9:16 (`1080×1920 @ 60fps`) HyperFrames composition exposing all **12 palettes** and auto-synced tracks |
| `frame.md` / `SPEC.md` | Normative design tokens & quick director summary |
| `engine/timeline.js` | Shared runtime loader (`mountScene`, `getBeat`, `getPalette`, `drawActiveHeadline`) exposing `window.DUR`, `FPS`, `CUES`, `TEXTS`, `READY` |
| `engine/pixel-renderer.js` | Deterministic `360×640` RGBA framebuffer with 4×4 Bayer dithering, closed-form `springStep`/`summedSprings`, `preloadImages`, and 12 `PALETTE_PRESETS` |
| `engine/camera.js` | Pure `Camera2D` with **log-space zoom**, declarative `evalTrack()`, `addBeatPunch`, `addImpactShake`, parallax layers, and wipes |
| `engine/pixel-font.js` | Offline 5×7 (and 5×8 `tall: true` 24px-floor) pixel bitmap font with `#`/`$`/`€`/`£`/`×`/`"`/`[`/`]` + missing-glyph warnings |
| `engine/ui-widgets.js` | `drawHudScrim`, animated `drawSpeechBubble`, `drawRollingCounter` (`transitSafe: true`), 3-frame `drawXRayFlash` (`startY`), `drawProgressBar`, `drawPixelBarChart`, `drawSplitDivider`, `drawLeaderCallout`, `drawSpeedBadge`, `drawCutawayWipe` |
| `engine/sfx-synth.mjs` | Deterministic `48 kHz stereo` Node WAV synthesizer: 5 `meta.audioMood` BGM presets (`upbeat`/`finance`/`mystery`/`arcade`/`cozy`), 11 retro SFX (`tick`, `bloop`, `pop`, `whoosh`, `chime`, `payoff`, `coin`, `clack`, `impact`, `alarm`, `laser`), `timeline.json` silence drops, and auto peak-scan for external CC0 `.wav` files into `assets/audio/sfx-peaks.json` |
| `engine/starter-stage.js` | Topic-neutral shared hero & periodic grid renderer proving exact seamless loop closure |
| `compositions/*.html` | Topic-neutral modular HyperFrames scenes (`scene-hook`, `scene-mechanism`, `scene-payoff`, `scene-cutaway`, `captions`) |

## Quick Start (Always Copy Into `Project/<N>_project/src/` First)

```powershell
$hf = "d:\animation\Mini Studio\Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd"
$py = "d:\animation\Mini Studio\Tools\standalone\video-director\.venv\Scripts\python.exe"
$vd = "d:\animation\Mini Studio\Tools\standalone\video-director\video-director\scripts"

# 1. Validate timeline.json BEFORE coding (must be 0 errors)
& $py "$vd\check_timeline.py" timeline.json

# 2. Generate 48 kHz stereo WAVs + sfx-peaks.json, then sync index.html / hyperframes.json / timeline-data.js
node engine/sfx-synth.mjs
node scripts/sync-timeline.mjs

# 3. Validate HyperFrames contract & capture beat snapshots
& $hf check --json
& $hf snapshot --at 0,0.3,3.8,7.3,14.05,19.95 --out ..\verify\qa --json

# 4. Render 60 fps MP4, two-pass linear loudnorm to -14 LUFS / -1.5 dBTP, then run qa_video.py
& $hf render -o ..\build\episode.mp4 --fps 60 --json
# (after two-pass loudnorm -> ..\episode-master.mp4):
& $py "$vd\qa_video.py" ..\episode-master.mp4 --out ..\verify\qa_final --beats timeline.json --loop
```
