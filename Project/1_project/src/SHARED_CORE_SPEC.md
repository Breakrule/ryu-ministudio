# Shared Core Spec — `Project/1_project` (`engineering-pixel` / Brushless DC Cooling Fan)

Locked Stage 1 contract for Stage 2 scene & audio implementation inside `Project/1_project/src/render-kit/`.

---

## 1. Runtime & Composition Contract
- **Format:** `1080×1920` (`9:16`), `30 fps`, `32.0s` (`16 bars @ 120 BPM`, `4/4` seamless loop).
- **Virtual Pipeline:** `360×640` 4-pass WebGL (`PixelToonComposer`) upscaled `3×` nearest-neighbor to `1080×1920`, HUD canvas `360×640` (`hudTheme: "emeraldCircuit"`, `watermark: "ENG.PIXEL // LAB"`).
- **Cyclorama Palette Override (`emeraldCircuit` studio cohesion):**
  - `bgCenter: "#1B3B38"`, `bgMid: "#0E2024"`, `bgEdge: "#070E12"`, `outlineColor: "#081214"`, `gridStrength: 0.12`.
- **Strict 9:16 Safe-Zone Alignment in `engine/hud-renderer.js` (Project-Local Copy Only):**
  - Keep all HUD elements strictly inside unified safe zone `x: 60..885, y: 250..1500` (`x: 20..295, y: 83..500` in `360×640` virtual px):
    - Top-Left Time-Scale Tag: `x = 20, y = 84` (`60px, 252px`), height `18`.
    - Top-Right Corner-Bracket Telemetry: `rightEdge = 294` (`882px`), `y = 84`, width `124` (`x = 170..294`).
    - Open 3D Cinema Stage: `y = 114..428` (`342..1284px`); 3D callouts clamped `x = 22..292, y = 122..420`.
    - Lower-Third Editorial Card: `x = 20, y = 436`, `cardW = 274`, `cardH = 62` (`x = 60..882, y = 1308..1494px`), all headlines `<= 19` chars for crisp 2-scale rendering.

---

## 2. 3D Machine Architecture (`engine/bldc-fan-machine.js`)
Single continuous 3D world centered at `(0, 0, 0)` with fan rotational axis along **`Z`**:
- **`+Z` (`z = +0.55..+0.95`):** Front impeller hub cap & 7 sculpted swept airfoil fan blades (`solidHousing` + `xrayHousing` twin driven by complementary `uClipOffset` scanner wipe).
- **`z = -0.70..+0.70` (Outer Frame):** Chamfered square `120mm`-proportioned shroud (`4.8 × 4.8` units, rounded corners via `createChamferedProfileGeometry`), cylindrical venturi bore (`R = 2.15`), 4 corner mounting holes with diamond-knurled (`surfacePattern: 2`) anti-vibration rubber corner pads, 4 rear stator support struts, and braided 4-wire PWM cable descending from bottom-right corner into the bench header.
- **Grounded ESD Test Bench (`y = -2.55`, visible `0.0–2.4s` & `28.8–32.0s` via Bayer `uDissolve`):**
  - Chamfered brushed dark anodized aluminum bench plate (`surfacePattern: 1`, `receiveShadow: true`), steel L-mount bracket bolting the fan base, and a 4-pin PWM test header PCB module with a pulsing **emerald tachometer LED** (Rewatch Clue synced to Hall crossings!).
- **Internal Assembly 01 — 4-Pole Laminated Stator Core (`z = -0.35..+0.35`, stationary):**
  - Central brass bearing sleeve + 4 T-shaped chamfered silicon-steel laminated pole shoes (`surfacePattern: 1`, subtle asymmetric tapered air-gap tips at `0°, 90°, 180°, 270°`, `R = 0.55..1.18`).
- **Internal Assembly 02 — 4 Wound Copper Coils (`z = -0.30..+0.30`, stationary, `receiveShadow: false` so copper always gleams):**
  - 4 dense copper bobbins wrapped around the 4 stator necks (`surfacePattern: 3`, `metallic: 0.72`, `color: "#E88B42"`).
  - Embedded emissive polarity collars & 4 floating curved air-gap **magnetic flux chevron arcs** (`R = 1.24`) that flip instantaneously between **Cyan (`#4CE4FF`)** and **Amber (`#FFB82E`)** on every `90°` Hall commutation (`polaritySign = Math.floor((thetaRotor + Math.PI / 4) / (Math.PI / 2)) % 2 === 0 ? 1 : -1`).
- **Internal Assembly 03 — Circular Emerald PCB & Hall Effect Sensor (`z = -0.68`, stationary):**
  - Circular dark emerald solder-mask disc (`R = 1.15`, `#154A3C`), raised metallic gold copper traces, 4 tiny SMD H-bridge MOSFET packages, and the hero **Hall Effect Sensor IC** positioned at `(1.08, -0.32, -0.52)` right next to the magnet ring air gap.
  - Emissive emerald trigger pulse (`#39E58C`, `emissiveIntensity: 0.4 -> 2.4`) fires sharply whenever `abs(((thetaRotor + Math.PI / 4) % (Math.PI / 2)) - Math.PI / 2)` crosses zero (every `90°` commutation), sending a bright trace flash along the PCB into the H-bridge MOSFETs!
- **Internal Assembly 04 — 4-Pole Permanent Magnet Rotor Ring & Ball Bearing (`rotating`):**
  - Cutaway steel flux-return drum (`R = 1.38..1.52`, `z = -0.45..+0.45`, `arcRatio = 0.78` cutaway window so internals remain crystal-clear) carrying **4 alternating beveled `createArcSegmentGeometry` magnets (`N` coral-red `#FF5B4A`, `S` ice-cyan `#4CE4FF`, `R = 1.28..1.40`)**.
  - Stainless brushed steel rotor shaft (`z = -0.78..+0.68`) riding inside a cutaway **ball bearing race** (`createBallBearingGroup`, `z = +0.42`, `ballsGroup.rotation.z = thetaRotor * 0.5`) visible through the X-ray hub nose!

---

## 3. Exact Kinematic Integration & Seamless Loop Closure
- `integrateFanPhase(t)` uses closed-form piecewise linear angular velocity $\omega(t)$:
  - `0.0–2.0s`: `w = 24.0 rad/s` (`LIVE 1:1` visual representation)
  - `2.0–3.2s`: linear decel `24.0 -> 1.2 rad/s` (tape-stop slowdown)
  - `3.2–10.0s`: `w = 1.2 rad/s` (`Ch 01` Stator + Bearing)
  - `10.0–16.4s`: `w = 2.0 rad/s` (`Ch 02` Copper Coils polarity flips)
  - `16.4–22.8s`: `w = 2.6 rad/s` (`Ch 03` Hall Sensor 90° trigger)
  - `22.8–26.5s`: linear ramp `2.6 -> 24.0 rad/s` (`Ch 04` Magnet Rotor ramp)
  - `26.5–32.0s`: `w = 24.0 rad/s` (`LIVE 1:1` Climax + Loop Return)
- **Exact Loop Closure:** Normalize final phase `totalTheta = integrateFanPhase(32.0)` by scaling `w` slightly (`scale = (Math.round(totalTheta / (Math.PI * 2)) * Math.PI * 2) / totalTheta`) so `thetaRotor(32.0) % (2*PI) === thetaRotor(0.0) === 0` — guaranteeing **100% pixel-exact impeller & magnet alignment across the `32.0s -> 0.0s` loop seam!**

---

## 4. Camera Spline & 3D Anchors
- `cameraTrack` aims `target.y` slightly below center (`-0.25..-0.55`) so the hero floats balanced in `y = 114..428` above the lower-third card:
  - `0.0s` & `32.0s`: `pos: [6.8, 2.2, 8.0]`, `target: [0.0, -0.55, 0.0]`, `fov: 38` (grounded 3/4 hero + cast shadow on bench)
  - `3.1s`: `pos: [8.4, 1.8, 2.8]`, `target: [0.0, -0.35, 0.0]`, `fov: 38` (side-3/4 watching glowing cyan scanner slice hub)
  - `5.0–9.4s`: `pos: [-4.4, 1.5, 5.2] -> [-3.6, 1.7, 5.6]`, `target: [0.0, -0.15, 0.15]`, `fov: 35` (`Ch 01` 4-pole stator + front ball bearing)
  - `10.8–15.8s`: `pos: [4.2, 1.3, 4.8] -> [4.8, 0.9, 4.2]`, `target: [0.15, -0.15, 0.0]`, `fov: 34` (`Ch 02` macro copper coils + cyan/amber flux chevrons)
  - `17.2–22.2s`: `pos: [5.0, -1.6, -4.6] -> [4.4, -1.2, -5.2]`, `target: [0.25, -0.25, -0.55]`, `fov: 35` (`Ch 03` rear-3/4 emerald PCB + pulsing Hall sensor IC)
  - `23.6–25.8s`: `pos: [6.2, 1.4, 4.4]`, `target: [0.0, -0.25, 0.0]`, `fov: 37` (`Ch 04` 4-pole magnet ring ramp)
  - `26.8–28.6s`: `pos: [7.4, 2.0, 6.8]`, `target: [0.0, -0.45, 0.0]`, `fov: 38` (full X-ray sync climax + reverse scanner close)
- **3D Callout Anchors:** `statorPole`, `bearing`, `copperCoil`, `fluxGap`, `hallSensor`, `mosfetIC`, `magnetRing`.

---

## 5. Audio Contract (`engine/audio-synth.mjs` -> `assets/audio/`)
- Custom **E-minor / G-major** `120 BPM` (`32.0s` = 16 bars) crisp PCB-electro chiptune groove (distinct key/melody from drill demo's F-major!).
- Built-in phase-integrated **tape-stop drop** at `2.00–2.95s`, real **`0.45s` breath silence (`2.95–3.40s`)**, mechanical pockets A/B/C (`3.40–22.80s`), accelerating riser (`22.80–26.05s`), real **`0.45s` pre-climax breath silence (`26.05–26.50s`)**, and full-energy climax (`26.50–32.00s`) tapering cleanly to `0.00s`.
- All `<audio>` SFX clips in `index.html` placed `+0.03s` after visual peaks on Track 3 (zero overlap), mastered two-pass linear `-14.0 LUFS` / `<= -1.5 dBTP` target (keeps AAC `<= -1.0 dBTP`).
