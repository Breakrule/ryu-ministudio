---
name: engineering-pixel
description: Create vertical 9:16 directed pixelated cel-shaded 3D mechanical cutaway explainer videos on any machine, gadget, vehicle, electronics, or engineered system in HyperFrames + Three.js. Features a 4-pass WebGL pipeline (1024x1024 hardware cast shadow maps, 8-tap SSAO depth-crevice AO, 4-stop hue-shifted 4x4 Bayer toon shading, procedural metal/knurl/copper/wood surface patterns, selective 1-vpx Sobel outlines + bevel highlights, glowing cyan scanner clip-plane X-ray wipes, studio cyclorama backdrop, post-pixelation additive bloom), an original Pixel-CAD schematic HUD (corner brackets + lower-third editorial card + 3D-projected crosshair callouts), and 48kHz stereo electro-chiptune BGM with signature tape-stop slowdown. Use whenever the user asks to make a pixelated 3D mechanical cutaway or engineering explainer video in HyperFrames.
---

# Engineering Pixel — HyperFrames + Three.js Pixel-Toon 3D Cutaway Skill

Build high-craft, directed vertical (`1080×1920`, `30 fps` or `60 fps`) **pixelated cel-shaded 3D mechanical cutaway explainers** on **any machine, tool, vehicle, gadget, or physical system** using **HyperFrames**, **Three.js**, and the bundled **`render-kit/`** 4-pass WebGL engine.

`engineering-pixel` has its **own distinct studio visual identity ("Pixel-CAD / Tactile Schematic")**: real Bayer-dithered cast shadows, screen-space crevice ambient occlusion, procedural micro-surface textures, wide-open cinematic 3D framing in the upper 72% of the screen, compact top-corner CAD telemetry brackets, a sleek lower-third chamfered editorial card (`01 / 04` + integrated chapter progress bar), dark-glass 3D crosshair callouts, and dynamic 48kHz stereo electro-chiptune BGM with a live tape-stop slowdown drop.

---

## Original Pixel-CAD Visual Modes (`hudTheme`)

| Theme Key | Palette & Feel | Best For |
|---|---|---|
| **`amberLab`** *(default)* | Warm tungsten amber `#FFB82E` + obsidian glass + ice cyan `#56E1FF` | Power tools, industrial mechanisms, engines, hardware |
| **`blueprintCad`** | Technical cyan `#4DD6FF` + drafting navy + gold accents | Aerospace, turbines, automotive blueprints, physics |
| **`crimsonForge`** | Racing crimson `#FF4E4E` + gunmetal + warm cream | Motorsport, high-RPM engines, heavy hydraulics |
| **`emeraldCircuit`** | PCB emerald `#39E58C` + deep slate + gold | Game controllers, chips, electronics, sensors, robotics |
| **`cobaltClean`** | Precision cobalt `#5496FF` + mint `#6EF2C8` | Medical devices, optics, audio gear, consumer tech |
| **`monochromeInk`** | Editorial chalk white `#F5F7FA` + charcoal + signal orange `#FF6B35` | Documentary engineering, luxury watches, architecture |
| **`minimal`** | **Zero HUD overlays** — pure directed 3D cutaway | Universal wordless visual explainers (trains, clocks, nature) |

---

## 4-Pass Directed Pixel-Toon Graphics Stack (`engine/pixel-toon-pipeline.js`)

Never ship flat, boxy 3D renders. Every episode built with `engineering-pixel` automatically inherits all 8 sculptural craft techniques:

1. **Real Hardware Cast Shadow Maps (`Pass 0`, `1024×1024` Orthographic Depth):** Gears cast shadows onto adjacent gears, fasteners cast shadows onto housings, and exterior machines ground themselves onto workshop benches with Bayer-dithered cast shadows.
2. **8-Tap Screen-Space Depth-Crevice Ambient Occlusion (`Pass 3`):** Automatically darkens gear roots, coil gaps, bearing races, and recessed pockets with cool indigo Bayer-dithered AO.
3. **4-Stop Hue-Shifted Cel Ramps + Dual-Temperature Studio Lights:** Warm key light, cool shadow-side fill bounce, dramatic edge rim kicker, and double-banded metallic reflection (`metallic: 0.78`) — never muddy gray multiplied shadows.
4. **Procedural GLSL Micro-Surface Patterns (`surfacePattern`):** Zero external textures needed for brushed machined steel (`1`), diamond rubber grip knurling (`2`), parallel wound copper wire coils (`3`), and layered oak wood grain (`4`).
5. **Selective Depth-Weighted Outlines + 1-vpx Bevel Catch Highlights:** Bold dark-ink outer silhouettes (`tDepth`), softer color-tinted inner mechanical creases (`tNormal`), and bright 1-vpx specular edge catches on upward-facing bevel corners.
6. **Glowing Cyan Scanner Clip-Plane Wipe (`uClipOffset`):** Sweeps solid sculpted housings smoothly into crisp holographic Fresnel X-ray shells (`createFresnelXRayMaterial`) with an emissive luminous cut line.
7. **Directed Studio Cyclorama Backdrop + Subtle Perspective Depth Fog:** Replaces flat solid voids with a 3-band Bayer-dithered radial spotlight stage, subtle 24-vpx CAD cross-grid ticks, and floating ambient dust motes.
8. **Post-Pixelation Smooth Additive Bloom (`HalfFloatType` > `1.02`):** Crisp glowing sparks, LED charge pips, and scanner edges bloom smoothly at full `1080×1920` resolution on top of the `360×640` pixel grid.

---

## Original HUD Identity & Copywriting Rules

Keep `engineering-pixel` unmistakably original — **never copy reference layouts or clickbait Q&A copy**:

- **Asymmetric Open-Stage Layout:**
  - **Top-Left (`x=18, y=40`):** Compact chamfered time-scale tag (`LIVE 1:1` / `TIME 1/1024` / `SCALE 4X`) with a beat-synced pulsing dot.
  - **Top-Right (`x=216..342, y=40`):** Open corner-bracketed `[ ]` dual telemetry stack (`DRIVE 15360 RPM` / `RATIO 4:1 GEAR`, dynamically updating units per chapter).
  - **Center 72% (`y=78..474`):** Completely unobstructed 3D cinema canvas with sleek dark-glass chamfered 3D-projected crosshair callouts (`SUN PINION`, `PLANET 3X`, `COIL PRELOAD`).
  - **Lower-Third (`y=492..554`):** Signature chamfered obsidian editorial card with left vertical neon subsystem rail, monospaced chapter fraction (`01 / 04`), declarative headline (`PLANETARY GEARSTAGE`), technical insight sub-line, and integrated segmented chapter progress track.
- **Declarative Technical Copy Style:** Write crisp engineering-magazine headlines (`INSIDE A POWER DRILL`, `ELECTROMAGNETIC DRIVE`, `4:1 PLANETARY REDUCTION`, `SPRING DETENT CLUTCH`, `DRIVETRAIN IN SYNC`) instead of repetitive `"HOW DOES X WORK? / TOO FAST TO SEE / WHAT SPINS IT?"` prompts.

---

## Read Order

1. `references/STYLE.md` — 4-pass shader law, sculptural modeling rules, studio lighting, safe zones, and BANNED flat defaults.
2. `references/THREE-SHADERS.md` — Developer API for `pixel-toon-pipeline.js` and `mechanical-primitives.js` (shadows, SSAO, surface patterns, ball bearings, bevel profiles, exact gear math).
3. `references/HUD-THEMES.md` — Full guide to the original Pixel-CAD HUD layout, 7 skins, and 3D crosshair callouts.
4. `references/SOUND.md` — Dynamic 48kHz stereo BGM with built-in tape-stop slowdown, mechanical SFX sync (`+0.03s`), and two-pass `-14.0 LUFS` mastering.
5. `references/FREE-ASSETS.md` — CC0 3D models, audio libraries, and offline ingestion rules.
6. `references/REMIX.md` — Step-by-step recipe from new machine idea to verified mastered MP4.
7. `references/BREAKDOWN-EVIDENCE.md` — Empirical forensic measurements that informed the technical pipeline.

---

## Fast Workflow

1. **Confirm 3 inputs once** (only if missing): target machine + 3–5 internal chapters, `hudTheme` (`amberLab` default), and loop length (`32.0s` = `16 bars @ 120 BPM` default; zero-voiceover default).
2. **Verify real engineering specs first** (actual RPM, ratios, voltages, torques, subsystem names).
3. **Copy `render-kit/` into a new episode directory** (keep `SKILL/engineering-pixel/render-kit/` clean).
4. **Sculpt the 3D machine (`engine/<slug>-machine.js`) & `episode.config.js`:**
   - Use beveled/chamfered forms (`createChamferedProfileGeometry`), cooling louvers, fasteners, ball bearings (`createBallBearingGroup`), grounded studio floor/bench for exterior cast shadows, and procedural `surfacePattern` materials.
   - Link all moving shafts mathematically (`integratePhase(t)`, exact tooth ratios, `solveSliderCrank`).
   - Frame every camera spline waypoint inside the spacious upper-center `y=78..474` cinema window, closing pixel-exact onto Frame `0.00s` at `t = duration`.
5. **Synthesize or customize 48kHz stereo BGM + SFX (`engine/audio-synth.mjs` -> `assets/audio/`):**
   - Tune BPM, key, melody, and `dropStart`/`dropEnd` tape-stop timestamps, run `node engine/audio-synth.mjs`, and listen directly to confirm groove and drop quality.
6. **Run HyperFrames QA & Mastering Loop** (via `plugin-cli.mjs`):
   - `check --json` (must pass `0` errors / `0` warnings).
   - `snapshot --at <key-beats>` -> visually inspect cast shadows, SSAO depth, Bayer transitions, X-ray clarity, HUD spacing, and seamless loop match.
   - `render --quality delivery -o out/<slug>.mp4` -> two-pass linear FFmpeg `loudnorm=I=-14:TP=-1.5:LRA=7` -> `audio <master> --json`.

---

## Hard Rules

- **Zero external URLs or unseeded randomness:** All JS (`three.module.js`, `three.core.js`, `gsap.min.js`), pixel glyphs, and 48kHz WAVs live locally inside `render-kit/`. Never call `Math.random()`, `Date.now()`, or `requestAnimationFrame`.
- **Deterministic out-of-order seeking:** Every transform, shadow matrix, particle, clip plane, and HUD card must be a pure function of timeline time `t` (`window.__timelines` + `hf-seek`).
- **Always keep `preserveDrawingBuffer: true`** on WebGLRenderer (built into `PixelToonComposer`).
- **Frame 0 alive:** Opening hero machine, grounded shadow, and lower-third editorial card are fully visible at `t = 0.00s`.
