# Pixel Animation v2 — Directed HyperFrames Render Kit

A clean, topic-neutral, zero-dependency **HyperFrames** render kit for producing signature `1080×1920 @ 60fps` vertical 8-bit / 16-bit pixel-art videos on **any topic**, dual-gated by `video-director` (`check_timeline.py`, `qa_video.py`) and the bundled **Scene Director gate** (`scripts/check-directing.mjs`). Every bundled line of code, sprite, and WAV is 100% original and commercial-safe.

*(For a worked kawaii/biology episode example separated out to avoid demo anchoring, see `../examples/coffee-adenosine/`.)*

## Architecture

| File | Purpose |
|---|---|
| `TREATMENT.md` | Pre-production brief template (benchmark, 3 candidate structures, dials, beat sheet, sound plan) |
| `FACTS.md` | Claim & number traceability table + illustrative/schematic labels |
| `timeline.json` | **Single source of truth** for duration, BPM, palette, `objects[]`, `scenes[]` (with directed `shots[]`), named beats, `hero.t`, `silences[]`, `terms[]`, `texts[]`, and `sfx[]` |
| `scripts/check-directing.mjs` | **Scene Director gate**: enforces shot-by-shot directing (`shot`/`action`/`motion`/`camera`/`hero`/`intent`), 16th-note beat alignment, variety budget, impact FX+SFX feedback, and zero adjacent clones |
| `scripts/sync-timeline.mjs` | Validates bitmap glyphs, generates `engine/timeline-data.js`, updates `hyperframes.json`, writes peak-aligned `<audio>` tracks into `index.html`, and audits 16th-note beat alignment |
| `index.html` | Root 9:16 (`1080×1920 @ 60fps`) HyperFrames composition exposing all **12 palettes** and auto-synced tracks |
| `frame.md` / `SPEC.md` | Normative design tokens & quick director summary |
| `engine/timeline.js` | Shared runtime loader (`mountScene`, `getBeat`, `getPalette`, `drawActiveHeadline`) exposing `window.DUR`, `FPS`, `CUES`, `TEXTS`, `READY` |
| `engine/pixel-renderer.js` | Deterministic `360×640` RGBA framebuffer with 4×4 Bayer dithering, closed-form `springStep`/`summedSprings`, `preloadImages`, and 12 `PALETTE_PRESETS` |
| `engine/camera.js` | Pure `Camera2D` with **log-space zoom**, declarative `evalTrack()`, `addBeatPunch`, `addImpactShake`, parallax layers, and wipes |
| `engine/pixel-font.js` | Offline 5×7 (and 5×8 `tall: true` 24px-floor) pixel bitmap font with `#`/`$`/`€`/`£`/`×`/`"`/`[`/`]` + missing-glyph warnings |
| `engine/ui-widgets.js` | `drawHudScrim`, animated `drawSpeechBubble`, `drawRollingCounter` (`transitSafe: true`), 3-frame `drawXRayFlash` (`startY`), `drawProgressBar`, `drawPixelBarChart`, `drawSplitDivider`, `drawLeaderCallout`, `drawSpeedBadge`, `drawCutawayWipe` |
| `engine/shapes.js` | Pixel primitives (`polygon`, `roundRect`, `ring`, `bezier`, `star`, `arrow`, `heart`, `bolt`, `gear`, `diamond`), `shade` & `outlineMask`, ASCII sprites (`SPRITES`, `SPRITE_FRAMES`, `drawAsciiXform`), and 10 procedural props |
| `engine/fx.js` | Stateless dither-pure FX: 9 seeded particle presets (`emitParticles`), `drawShockwave`, `drawSpeedLines`, `drawSunburst`, `flashFrame`, `drawImpactStar`, `drawTrail`, `postCRT`, `glitchRGB`, `drawMosaic`, `disintegrate`, `paletteCycle` |
| `engine/motion.js` & `vocab.mjs` | 11 named directed motion presets (`motion()`), `hitStopTime`, `squashStretch`, `escalate`, 16th-note beat helpers (`beatGrid`, `beatPulse`, `barTime`), and shared directing vocabularies |
| `engine/mascot.js` | Recurring signature sensor-bot host **BLIP** (`drawBlip`, 6 expressions, 4-frame walk, 5 episode skins) |
| `engine/sfx-synth.mjs` & `sfx-extra.mjs` | Deterministic `48 kHz stereo` Node WAV synthesizers: **8** `meta.audioMood` BGM presets (with pre-drop drum fills & SFX ducking), **33** procedural SFX (`11` core + `22` extended), and auto peak-scan into `assets/audio/sfx-peaks.json` |
| `engine/starter-stage.js` | Shared hero orb, `drawStageHost` (BLIP), `applySignatureLook` (`postCRT`), and periodic grid renderer proving seamless Frame 0 === Frame end loop closure |
| `compositions/*.html` | Topic-neutral modular HyperFrames scenes (`scene-hook`, `scene-mechanism`, `scene-payoff`, `scene-cutaway`, `captions`) |

## Quick Start (Always Copy Into `Project/<N>_project/src/` First)

```powershell
$hf = "d:\animation\Mini Studio\Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd"
$py = "d:\animation\Mini Studio\Tools\standalone\video-director\.venv\Scripts\python.exe"
$vd = "d:\animation\Mini Studio\Tools\standalone\video-director\video-director\scripts"

# 1. Validate timeline.json + shot directing BEFORE coding (both must be 0 errors)
& $py "$vd\check_timeline.py" timeline.json
node scripts/check-directing.mjs timeline.json --strict

# 2. Generate all 33+ 48 kHz stereo WAVs + sfx-peaks.json, then sync index.html / hyperframes.json / timeline-data.js
node engine/sfx-extra.mjs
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
