# SPEC.md — Universal 8-Bit Pixel Explainer (Quick Director Summary)

> Start every episode with **`TREATMENT.md`** (3 candidate structures, dials, beat sheet), **`FACTS.md`** (claim traceability), and **`timeline.json`** (single source of truth validated by `check_timeline.py`). Never duplicate timestamps by hand across `hyperframes.json`, `index.html`, or scenes — run `node engine/sfx-synth.mjs` and `node scripts/sync-timeline.mjs` after editing `timeline.json`.

```text
TOPIC:     [Any domain: finance, tech, history, coding, food, productivity, gaming, sports, lists, science, story]
GOAL:      Muted viewer can restate the one-sentence idea from frames alone and rewatches / shares the loop.
OUTPUT:    HyperFrames, 1080 x 1920 (9:16 vertical), 60 fps final (30 fps draft)
           Logical pixel buffer: 360 x 640 nearest-neighbor 3x integer upscale
TIMELINE:  Single source of truth -> timeline.json (validated via video-director check_timeline.py = 0 errors)
           Exact bar math: Duration = Bars * (240 / BPM), BPM 85-160
PALETTE:   Pick from 12 PALETTE_PRESETS (financeGold, cyberTerminal, parchmentHistory, kitchenWarm,
           arcadeNeon, oceanicMap, cobaltBone, berryMucosa, plumCellular, midnightAcoustic, stormNight,
           medicalCutaway) OR define custom 4-stop Bayer ramps
TYPO:      Hook (0-3s): scale=3 (63 px cap / 87.5 px font equiv >= 84 px floor), lineGap=9
           Body/Terms/CTA: scale=2 (42 px cap / 58.3 px equiv >= 48/56 px floor), lineGap=7
           Callouts/Badges: scale=1, tall=true (24 px cap >= 24 px floor)
           HUD band (y=76..182): drawHudScrim() guarantees >= 7:1 contrast over any stage art
ASSETS:    Mix freely — all saved locally under assets/, decoded via window.READY / preloadImages():
           - Free CC0 / MIT / PD sprites, tilesets, icons, or audio (log CC-BY in CREDITS.md)
           - Procedural PixelBuffer + Camera2D (log-space zoom) + closed-form summedSprings
           - Crisp offline local SVG (shape-rendering="crispEdges") or Aseprite/LibreSprite sprite sheets
           - Optional Gemini image-generator sprites (crafted with references/PROMPTS.md)
SOUND:     48 kHz stereo WAVs via engine/sfx-synth.mjs (5 meta.audioMood presets: upbeat|finance|mystery|arcade|cozy;
           11 built-in SFX + auto peak-scan for external CC0 .wav files in assets/audio/). Real silence (>= 0.4s,
           >= 15 dB below P90 and < -30 dBFS) immediately before hero.t; loudest 100 ms on hero.t; peak-aligned via sfx-peaks.json.
           Two-pass loudnorm master: -14.0 LUFS +/- 1 / <= -1.0 dBTP (verified with ebur128).
BANNED:    Blurry CSS glow/shadows, smooth anti-aliased scaling, remote hotlinked assets at render time,
           leader lines slicing text, HUD/stage contrast collisions, Frame 0 black screens, unverified stats,
           sub-24px readable text, > 3-frame (0.05s) white flash fog, hand-typed absolute SFX times.
QA GATES:  1. check_timeline.py timeline.json -> 0 errors
           2. hyperframes check --json -> 0 errors
           3. hyperframes snapshot + qa_video.py --beats timeline.json [--loop] -> hook_sheet.jpg, phone_sheet.jpg,
              beats_sheet.jpg, ebur128, silence before peak, loudest on payoff, loop seam + speed ratio
           4. Independent clean-context critic (all 9 axes >= 8, 0 P0 defects)
```
