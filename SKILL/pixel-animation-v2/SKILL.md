---
name: pixel-animation-v2
description: Create signature vertical 9:16 8-bit / 16-bit directed pixel-art videos on ANY topic in HyperFrames (explainers, stories, listicles, comparisons, tech, finance, history, science, gaming, food, myths). Crisp 360x640 Bayer-dithered pixel engine upscaled 3x to 1080x1920 @ 60fps with hue-aware outlines, CRT/dither post-pass, rich procedural shapes/props/sprites, stateless particle & game-feel FX, re-skinnable BLIP mascot, 8 BGM moods + 33 procedural SFX, and a strict shot-by-shot Scene Director gate (check-directing.mjs) so every animation is beat-locked, satisfying, and unique.
---

# Pixel Animation v2 — Directed 8-Bit / 16-Bit Studio (HyperFrames Skill)

Build crisp, beat-locked, unmistakably crafted vertical (`1080×1920`, `60 fps`) pixel-art videos on **any topic** using **HyperFrames** and the bundled **`render-kit/`** pixel engine + **Scene Director gate**.

**Unique craft signature, never look-alike.** Every episode shares a cohesive hardware-grade pixel medium (`360×640` integer buffer, 4×4 ordered Bayer dithering, hue-aware `shade()` ink outlines, subtle `postCRT` world pass below a razor-sharp HUD, dither-only particle fades, optional re-skinnable `BLIP` mascot), while **every shot is explicitly directed** in `timeline.json` (`shots[]`) and gated against template sameness, off-grid beats, dead air, and unmotivated motion.

---

## 7 Pillars of `pixel-animation-v2`

1. **Signature Pixel Look (`starter-stage.js`, `shapes.js`, `fx.js`):** Hue-aware dark outlines (`shade(fill, -0.55)` / `outlineMask`), dither-dropout fades (`ditherKeep`), palette cycling (`paletteCycle`), and `applySignatureLook(fb)` (`postCRT` scanline + Bayer vignette + 1-vpx edge fringe applied *before* the HUD scrim so headlines keep `>= 7:1` contrast).
2. **Rich Shapes, Props & Sprites (`engine/shapes.js` + `engine/mascot.js`):** Polygons, rounded rects, rings, beziers, stars, thick arrows, hearts, bolts, rotating gears, diamonds, ASCII/palette-swappable sprites (`SPRITES`, `SPRITE_FRAMES` coin/flame/sparkle, `drawAsciiXform`), 10 procedural props (`cloud`, `tree`, `house`, `chest`, `bottle`, `battery`, `magnifier`, `bulb`, `rocket`, `clock`), and optional recurring host **BLIP** (`drawBlip`, 6 expressions, 5 skins).
3. **Game-Feel Visual FX (`engine/fx.js`):** 9 stateless seeded particle emitters (`burst`, `confetti`, `sparks`, `dust`, `coinBurst`, `stars`, `embers`, `smoke`, `bubbles`), `drawShockwave`, `drawSpeedLines`, `drawSunburst`, `flashFrame`, `drawImpactStar`, `drawTrail`, `glitchRGB`, `drawMosaic`, and `disintegrate`.
4. **Satisfying Motion & Physics (`engine/motion.js`):** 11 named deterministic motion curves (`pop`, `slam`, `float`, `snap`, `wobble`, `anticipate`, `breathe`, `glitch-in`, `spin-in`, `drop-bounce`, `exit-shrink`), `hitStopTime` (2–3 frame impact freeze), `squashStretch`, and `escalate` (combo size/particle/pitch scaling).
5. **No Slop — Every Shot Directed (`scripts/check-directing.mjs`):** Every scene declares `shots[]` (`shot`, `action`, `motion`, `camera`, `hero`, `intent`, `fx`, `sfx`). Adjacent shots cannot repeat `shot + camera`; `slam`/`break`/`reward` actions must carry FX + SFX; dead air `> 4.5s` fails.
6. **Scene Director Workflow (`references/DIRECTING.md`):** 5 clear phases/roles (Writer -> Scene Director -> Animator -> Sound Designer -> Critic) with mandatory "write 3 structures, kill 2" anti-sameness discipline in `TREATMENT.md`.
7. **Beat-Locked Music & 33 Procedural SFX (`sfx-synth.mjs` + `sfx-extra.mjs`):** 8 bar-locked 48 kHz stereo BGM moods (`upbeat`, `finance`, `mystery`, `arcade`, `cozy`, `noir`, `heroic`, `cyber`) with pre-drop drum fills + automatic SFX side-chain ducking, 33 original procedural SFX WAVs (including `riser`, `drop`, `shatter`, `glitch`, `sparkle`, `levelup`, `combo-1..4`), and 16th-note grid verification in `sync-timeline.mjs`.

---

## Read Order

1. `references/DIRECTING.md` — **Read first:** Signature look vs. anti-sameness laws, `shots[]` schema, vocabularies, game-feel satisfaction rules, and 5-role pipeline.
2. `references/STYLE.md` — Pixel medium law, 12 universal palettes, typography/contrast floors, safe zones, and visual archetypes.
3. `references/SOUND.md` — 8 BGM moods, 33 procedural SFX cues, bar math, peak-aligned sync, pre-payoff silence, and two-pass `-14 LUFS` mastering.
4. `references/FREE-ASSETS.md` — **Strict commercial-safe rights hygiene:** verified `CC0` / `Public Domain` / `MIT` / `CC-BY` sources only (never `NC`, `ND`, `BY-SA`, or copyrighted assets).
5. `references/PROMPTS.md` — **Mandatory read whenever using optional Gemini `image-generator`** (`#FF00FF` cutouts, 9:16 scenes, FFmpeg nearest-neighbor quantization).
6. `references/REMIX.md` — End-to-end production runbook from idea to verified 60fps MP4.
7. `references/FRAME.md` & `references/TOOLS.md` — Design tokens and complete tool/module reference.

---

## Fast Workflow (Dual-Gated: `video-director` + `check-directing.mjs`)

1. **Clarify the idea (1 question round max, skip what is supplied):** Topic/hook, target length (`15–90s`, bar-locked), visual archetype, whether to feature BLIP host, and zero-voiceover vs. spoken VO.
2. **Copy `render-kit/` into `Project/<N>_project/src/`** (keep `SKILL/pixel-animation-v2/` untouched and clean).
3. **Phase 1 — Writer (`TREATMENT.md` + `FACTS.md`):**
   - Pick an outside-genre grammar benchmark, **write 3 candidate structures and kill 2**, define palette/mood/accent meaning, list 1–3 searchable `terms`, and trace every number/claim in `FACTS.md` (mark schematics `SCHEMATIC` at `>= 24 px`).
4. **Phase 2 — Scene Director (`timeline.json` Dual Gate):**
   - Author bar-locked `scenes[]`, `beats`, `shots[]` (varied `shot`, `camera`, `motion`, `fx`, `sfx`, clear `hero` & `intent`), `reads[]`, `hero.t` (`60–90%`), pre-payoff `silences[]` (`>= 0.4s`), `terms[]`, `texts[]`, and `sfx[]`.
   - Validate **before** coding scenes (both must pass with `0 errors`):
     - `python "Tools/standalone/video-director/video-director/scripts/check_timeline.py" timeline.json`
     - `node scripts/check-directing.mjs timeline.json --strict`
5. **Phase 3 — Animator & Sound Designer:**
   - Build scenes in `compositions/*.html` using `shapes.js`, `fx.js`, `motion.js`, `camera.js`, `ui-widgets.js`, optional `mascot.js`, or verified commercial-safe `CC0`/`MIT` assets (`FREE-ASSETS.md`) / optional Gemini sprites (`PROMPTS.md`, preloaded via `mountScene(..., { preloadImgIds })`). Call `applySignatureLook(fb)` before `drawHudScrim` + `drawActiveHeadline`.
   - Generate audio & sync single source of truth:
     - `node engine/sfx-extra.mjs` (22 extended procedural SFX)
     - `node engine/sfx-synth.mjs` (bar-locked BGM with drum fills & SFX ducking + 11 core SFX + `sfx-peaks.json`)
     - `node scripts/sync-timeline.mjs` (glyph check, `timeline-data.js`, `hyperframes.json`, peak-aligned `<audio>` tracks, 16th-note grid audit)
6. **Phase 4 — Automated QA, Render (`60 fps`) & Independent Critic:**
   - Run local HyperFrames CLI (`Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd`):
     - `check --json` -> `0` errors.
     - `snapshot --at <key-beats>` -> inspect contact sheets & Stage A optional `impeccable` review.
     - `render -o ..\build\<slug>.mp4 --fps 60` -> two-pass linear FFmpeg `loudnorm=I=-14:TP=-1.5:LRA=7` -> final MP4 in `Project/<N>_project/`.
   - Run `qa_video.py` on final MP4 (`hook_sheet.jpg`, `phone_sheet.jpg`, `beats_sheet.jpg`, contrast `>= 7:1`, `-14 LUFS`, pre-payoff silence, loudest 100 ms on `hero.t`, seamless loop) + clean-context critic pass.

---

## Hard Rules

- **100% Commercial-Safe & Copyright-Clean:** Use only bundled procedural code/synth, original local SVG/pixel art, optional Gemini generation, or verified commercial-safe open licenses (`CC0`, `Public Domain`, `MIT`, `SIL OFL`, or attributed `CC-BY` logged in `CREDITS.md` / `OPENVERSE_ATTRIBUTION.md`). **Never** download copyrighted music, sprites, fonts, brand logos, or `NC`/`ND`/`BY-SA` assets.
- **Zero external URLs or unseeded randomness:** Every asset lives locally in `assets/`; every frame is a pure deterministic function of timeline time `t` (`mulberry32`, `motion()`, `emitParticles()`).
- **Single source of truth (`timeline.json`):** Never hardcode durations or SFX times in HTML; always sync via `scripts/sync-timeline.mjs` and pass `scripts/check-directing.mjs`.
- **Typography & contrast floors:** Hook `0–3s` at `scale=3` (`87.5 px` equiv >= `84 px` floor); body/terms at `scale=2` (`58.3 px` equiv); callouts/badges at `scale=1, tall=true` (`24 px` >= `24 px` floor). Always run `applySignatureLook(fb)` **before** `drawHudScrim()` + `drawActiveHeadline()` so headlines keep `>= 7:1` contrast.
- **Frame 0 alive & seamless loop:** Hook visual and headline must be crisp and legible at `t = 0.00s`. When `meta.loop` is `true`, share one periodic hero draw function (`f(0) === f(DUR)`) so Frame `N-1 -> 0` loops invisibly.
