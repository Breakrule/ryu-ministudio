# SPEC.md — What Doomscrolling Does To Your Brain (8-Bit Pixel Explainer)

## 1. Format & Technical Contract
- **Canvas:** `1080×1920` (9:16 vertical), rendered from a unified `360×640` integer `PixelBuffer` upscaled `3×` nearest-neighbor (`image-rendering: pixelated`).
- **Frame Rate:** `60 fps` final delivery (`30 fps` draft config in `hyperframes.json`, `--fps 60` on final render).
- **Duration & Tempo:** `48.0s` exact (`24 bars @ 120 BPM`, `4/4`, A Minor / D Dorian synth-chiptune). Seamless loop: Frame `47.98s` matches Frame `0.00s`.
- **Loudness Target:** `-14.0 LUFS`, True Peak `<= -1.0 dBTP`, `LRA 7` via two-pass linear FFmpeg `loudnorm`.
- **Voiceover:** Zero-voiceover visual-first (crisp 5×7 pixel headlines, kawaii brain characters, retro gauges, custom chiptune BGM + beat-synced 8-bit SFX).

## 2. Custom Palette (`neuroNight` — Midnight Phone Glow + Neuro-Arcade)
- **Ground Gradient:** `["#090E1B", "#121D36", "#080C17"]` (deep late-night indigo, zero pure `#000000` void)
- **Motif / Neural Grid:** `#1B2D50`, deep `#0E1930`, floating specks `#5588C4`
- **Brain / Cortical Ramp:** `["#6B2B4E", "#A64B76", "#DB7DA4", "#F7BDD6"]` (4-stop Bayer-dithered pink-mauve pixel brain)
- **Phone Screen / Blue Light Ramp:** `["#124E78", "#238AC4", "#56D2FF", "#C9F6FF"]`
- **Dopamine Gold Ramp:** `["#8A5810", "#CC8B1B", "#FDD13F", "#FFF5B5"]`
- **Amygdala Alarm / Stress Ramp:** `["#7A182B", "#BF2A45", "#FF4D6A", "#FFB0BE"]`
- **Cortisol Amber Ramp:** `["#823B10", "#C9651E", "#FF9B3E", "#FFE099"]`
- **Reset / PFC Online Mint Ramp:** `["#145C36", "#239E5B", "#4EE870", "#BDFCD0"]`
- **Outline Ink:** `#080C14` (`1 vpx = 3px @ 1080p`, solid, zero blur)

## 3. Safe Zones & Typography Spec (360×640 Virtual Grid)
- **Top Safe Margin:** `y = 0..80` completely clear of critical text (240px top mobile chrome buffer).
- **Progress Bar HUD:** `y = 84..90` (`drawProgressBar`, 5 color-coded acts, `barH = 6`, `x = 40..320`).
- **Headline Band:** `y = 104..148` (`drawHeadlineStack`, `scale = 2`, max 2 centered lines, `<= 22` chars/line, `1–2` semantic colored keywords per beat).
- **Hero Stage:** `y = 186..512` (zero overlap with headline band `y <= 156` or bottom social UI `y > 525`).
- **Right/Bottom Chrome Guard:** Keep callouts/counters inside `x = 26..330`, `y = 186..512`.

## 4. Visual Sources (100% Original Code + Crisp Local SVGs)
- **Procedural `PixelBuffer` Engine:** `engine/brain-art.js` (shared procedural late-night bedroom scroller, glowing anatomical pixel brain silhouette, neural pathways, 3-reel slot machine, amygdala alarm beacon, cortisol wave field, pineal melatonin clock, prefrontal cockpit & battery gauge, phone feed cards).
- **Crisp Offline Pixel SVGs (`assets/sprites/`):** `slot-cat.svg`, `slot-bolt.svg`, `slot-star.svg`, `slot-alert.svg` (`shape-rendering="crispEdges"`, 16×16 integer pixel icons preloaded via hidden `<img>` inside `<template>` and blitted nearest-neighbor via `drawSpriteObject`).

## 5. Scene Timeline & Beat Map (`48.0s` Total)
1. **`scene-hook` (`0.0s -> 9.0s`, `9.0s`):**
   - `0.0–3.0s`: Bedroom side-profile scroller lit by cold blue phone glow + scrolling feed cards + pixel clock ticking `11:45 -> 02:14`. Headline: `JUST ONE MORE` / `{SCROLL} AT 2 AM?`
   - `3.0–6.2s`: Blue light rays arc into eye -> glowing pixel brain lights up inside skull; neural sparks fire. Headline: `YOUR BRAIN IS` / `IN A {LOOP}`
   - `6.2–9.0s`: Cyan reticle `[ ]` locks onto brain -> radial speed lines -> smooth dolly zoom straight into neural cortex. Headline: `LET'S LOOK` / `{INSIDE}`
2. **`scene-dopamine` (`9.0s -> 20.5s`, `11.5s`):**
   - `0.0–3.5s` (`9.0–12.5s`): Nucleus Accumbens 3-reel pixel slot machine wired to social feed; kawaii Dopamine pulls lever (`"MAYBE NEXT?"` bubble). Headline: `STEP 1: THE` / `{DOPAMINE} SLOT`
   - `3.5–6.0s` (`12.5–15.0s`): Reels land mixed (`CAT | ALERT | EMPTY`) — anticipation sparks still fire gold dopamine orbs down to thumb. Headline: `EVERY SWIPE` / `IS A {MAYBE}`
   - `6.0–8.8s` (`15.0–17.8s`): Second pull lands rare triple `STAR` burst — impact shake + gold particle shower + rolling `SWIPES` counter (`0 -> 142`). Headline: `UNCERTAIN REWARDS` / `{HOOK} HARDER`
   - `8.8–11.5s` (`17.8–20.5s`): Dopamine pulls lever faster; glowing craving arrows cycle continuously. Headline: `DOPAMINE CRAVES` / `THE {NEXT} POST`
3. **`scene-amygdala` (`20.5s -> 31.5s`, `11.0s`):**
   - `0.0–4.0s` (`20.5–24.5s`): Cyan horizontal cutaway wipe (`0.0–0.7s`) into Amygdala Alarm Room with leader callout `AMYGDALA`. Coral outrage feed cards stream in; panicked kawaii Amygdala (`"THREAT!"`) slams pulsing red siren. Headline: `STEP 2: {red:BAD NEWS}` / `WAKES THE ALARM`
   - `4.0–7.7s` (`24.5–28.2s`): Amber Cortisol rings radiate outward; pixel bar chart animates `STRESS` rising red vs `CALM` falling ice-blue. Headline: `{red:CORTISOL} FLOODS` / `YOUR SYSTEM`
   - `7.7–11.0s` (`28.2–31.5s`): Blue-light beam hits Pineal sleep clock node -> `MELATONIN` bar drops low while `02:14 AM` flashes. Headline: `{blue:BLUE LIGHT} CUTS` / `{purple:MELATONIN}`
4. **`scene-pfc` (`31.5s -> 40.5s`, `9.0s`):**
   - `0.0–2.7s` (`31.5–34.2s`): Whip-pan into Prefrontal Cortex command deck (`LEADER: FRONTAL LOBE`). Sleepy kawaii Pilot pushes heavy `STOP` brake while cortisol mist creeps in. Headline: `STEP 3: YOUR {BRAKE}` / `LOSES POWER`
   - `2.7–5.0s` (`34.2–36.5s`): Giant pixel battery drains `100% -> 12% -> 0%` (`LOW POWER` -> `OFFLINE`); BGM drops out `36.05–36.50s` for suspenseful breath. Headline: `PREFRONTAL CORTEX` / `GOES {red:OFFLINE}`
   - `5.0–9.0s` (`36.5–40.5s`): `0.22s` white X-ray flash at `36.5s` (`tLocal = 5.0s`) reveals `VS` split screen: Left `LOGIC` (`{red:TIRED}`, dimmed pilot) vs Right `IMPULSE` (`{gold:ON}`, auto-swiping thumb + spinning reels). Headline: `YOU WANT TO {STOP}` / `THUMB SAYS {red:MORE}`
5. **`scene-reset` (`40.5s -> 48.0s`, `7.5s`):**
   - `0.0–2.3s` (`40.5–42.8s`): Smooth circular iris wipe reveals phone flipping face-down (`SCREEN OFF`); blue glare vanishes into calm starlit indigo. Headline: `BREAK IT WITH A` / `{green:PHYSICAL} CUE`
   - `2.3–4.3s` (`42.8–44.8s`): Cortisol mist evaporates; Prefrontal Cortex battery recharges bright mint green (`100%`), happy Pilot waves (`"BACK ONLINE!"`), timer counts `30 SEC`. Headline: `PHONE FACE DOWN` / `FOR {green:30 SEC}`
   - `4.3–6.3s` (`44.8–46.8s`): Smiling balanced pixel brain pulses softly with golden/mint harmony rings. Headline: `GIVE YOUR {BRAIN}` / `AN {green:ENDING}`
   - `6.3–7.5s` (`46.8–48.0s`): Smooth pull-back to bedroom scroller lighting up phone at `11:45 PM`, matching Frame `0.00s` pixel-exact! Headline: `JUST ONE MORE` / `{SCROLL} AT 2 AM?`

## 6. Banned Defaults
- Zero pure `#000000` empty voids.
- Zero CSS `blur()`, `box-shadow`, smooth gradients, or anti-aliased images.
- Zero blank/black frame 0; zero overlap between HUD (`y <= 156`) and stage (`y >= 186`).
- Zero unseeded `Math.random()`, `Date.now()`, `requestAnimationFrame`, or remote URLs.
- Zero bare `.map(hexToU32)` calls (always `.map((h) => hexToU32(h))`).

## 7. QA Snapshot Beats
`0, 1.8, 5.0, 8.2, 10.5, 13.5, 16.5, 21.5, 23.8, 26.5, 29.8, 33.0, 35.5, 36.55, 38.5, 41.8, 43.8, 45.8, 47.98`
