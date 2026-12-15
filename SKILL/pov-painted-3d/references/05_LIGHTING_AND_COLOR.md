# 05 — Lighting, Atmosphere & Post-Processing Bible (Exact Measured Targets)

Lighting is the #1 differentiator between "cheap WebGL demo" and "1-of-1 viral animated thriller." Every number below is derived directly from quantitative pixel analysis of the 6 reference videos.

---

## 1. The 4 Calibrated Lighting Moods (`kit/lighting.js`)

| Mood ID | Story Use | Target Brightness (`/100`) | Target Shadow % (`<0.28`) | Target Saturation % | Target Mean Tint | Key Optical Feature |
|---|---|---:|---:|---:|---|---|
| **`daylight`** | Normal everyday interior setup | `58–65` | `4–7%` | `22–28%` | `#aaa5a0` | Warm overhead key, bright ceiling panels, clean open shadows |
| **`lockdown`** | Lights-off survival horror inside room | `23–28` | `65–77%` | `45–52%` | `#343a5e` | Deep indigo ambient + under-door warm beam + red/blue siren sweep + phone glow |
| **`hallway`** | Liminal corridor standoff & Entity reveal | `54–58` wide (`29–33` CU) | `10%` wide (`44%` CU) | `25–41%` | `#8592a8` | Cold overhead fluorescents (some flickering), blinding EXIT backlight, red radio LED |
| **`exterior`** | Outdoor daylight relief after escape | `59–63` | `12–15%` | `37–41%` | `#87a38d` | Fresh sky hemisphere + crisp warm sun + clean shadow grounding |
| **`twist`** | Final 180° reveal / dread realization | `41–46` | `20–26%` | `21–26%` | `#697072` | Instant `-30%` brightness & `-40%` saturation drop + tight vignette `0.48` |
| **`warmNight`** | Cozy lamp-lit apartment, diner, cabin at night | `26–44` | `32–65%` | `24–54%` | `#5a4538` | Warm amber lamp pools (`#ffd09c`) + deep cocoa-indigo fill shadows |
| **`sunset`** | Dramatic dusk confession, outdoor golden hour | `42–58` | `15–35%` | `32–58%` | `#9e6b5e` | Deep golden-orange sun (`#ff8c42`) + violet-plum fill (`#7c5ca6`) |
| **`neon`** | Late-night 24/7 store, arcade, cyberpunk street | `24–42` | `38–72%` | `32–64%` | `#3c4a6b` | Deep cool night ambient + cyan & magenta neon practical signs |
| **`emergency`** | Red alarm strobe (elevator, bunker, sci-fi, heist) | `20–36` | `48–80%` | `38–72%` | `#5e2630` | Pulsing crimson overhead strobe (`lighting.setEmergencyStrobe`) |

Custom moods can be registered at runtime via `lighting.registerMood("myMood", { ... })`.

---

## 2. Exact Three.js Light Rig Recipes

### Mood 1: `daylight`
- `HemisphereLight(0xf6f3e8, 0x8a92a4, 1.38)`
- `DirectionalLight(0xfff5e0, 1.30)` at `(-3.5, 6.2, 4.0)` with `castShadow = true`, `shadow.mapSize = 2048`, `shadow.bias = -0.0006`, `shadow.normalBias = 0.02`, orthographic frustum `±7m`.
- `DirectionalLight(0xd9e6ff, 0.35)` at `(5.0, 2.5, 2.0)` (soft window fill).
- Ceiling panels: `emissive = 0xfffbeb`, `emissiveIntensity = 0.92`.
- Fog: `FogExp2(0xdad6c8, 0.010)`.
- Tone mapping: `ACESFilmicToneMapping`, `exposure = 1.05`.

### Mood 2: `lockdown` (THE SIGNATURE LOOK)
- **Light-Snap Transition (`0.08s`):** At trigger timestamp `t0`, flicker ceiling emissive `[1.0, 0.15, 0.85, 0.0]` over 3 frames (`0.08s`), play crisp switch click, and drop into `lockdown` instantly.
- **Base Indigo Ambient (NEVER muddy grey!):**
  - `HemisphereLight(0x3a4d8a, 0x0f152c, 0.56)`
  - Subtle cool rim `DirectionalLight(0x4c68b8, 0.28)` at `(4.5, 2.8, 1.5)` (moonlight/hallway bounce through blinds).
  - Ceiling panels: `emissive = 0x000000`, surface dark slate `#2a3248`.
  - Fog: `FogExp2(0x11172e, 0.032)`.
- **5 Practical Light Sources (What Makes Darkness Look Cinema-Grade):**
  1. **Door-Gap Underglow Beam:**
     - Glowing warm-white light strip mesh right under door bottom (`y = 0.015`, `color: #fff6de`) PLUS a floor-hugging gradient light fan + `SpotLight(0xfff0cc, 4.2, 6.8, 0.95, 0.72)` pointing inward along the floor from the door threshold!
     - **Shadow-Blocker Footsteps:** Animated dark shadow occluder boxes just outside the door slice the floor light beam into sharp moving shadows as the Entity paces past!
  2. **Door Frosted Vision Window:**
     - Bright cool-white emissive glass pane (`#e4eeff`, emissive `0.95`) + subtle `PointLight(0xc2d8ff, 0.75, 2.8)` so silhouettes and paper signs (`IT'S ZOE`) shine starkly against the blue door.
  3. **Police Red/Blue Siren Sweep:**
     - Two directional/spot beams outside the right blinds:
       - Red `PointLight/SpotLight(0xff2442, redAmp * 4.5, 11.0)`
       - Blue `PointLight/SpotLight(0x1c5eff, blueAmp * 4.5, 11.0)`
     - Driven by alternating sine-squared strobe (`freq = 1.65 Hz`, `180°` out of phase) so crimson and cobalt alternate smoothly across blinds, ceiling tiles, and the teacher's glasses without harsh blinding white strobe!
  4. **POV Phone Screen Bounce:**
     - `PointLight(0x88bfff, phoneGlow * 1.5, 1.35)` positioned `0.07m` in front of the 3D phone display, illuminating the 3D POV thumb/fingers and nearby Marcus's face whenever the screen is active (snaps to `0.0` immediately when phone dies at `1%` battery!).
  5. **EXIT Sign Green Accent:**
     - `PointLight(0x28e06c, 0.55, 2.2)` + emissive green header (`#26b85a`).

### Mood 3: `hallway`
- `HemisphereLight(0xc4d4ec, 0x424d66, 0.95)`
- Row of 6 overhead ceiling light fixtures, each with paired subtle `PointLight(0xeef4ff, intensity, 5.5)`.
- **Horror Flicker Channel:** Fixtures `2` and `4` accept a `flicker` intensity multiplier (`0..1`) that stutters deterministically (`sin(t*37)*sin(t*19) > 0.2`) and shuts off completely as the Entity walks underneath!
- **EXIT Double-Door Backlight (Hero Rim):**
  - Intense cool-white emissive glass panes (`#f0f7ff`, emissive `1.6`) + high-power `SpotLight(0xdceeff, 6.0, 14.0, 1.05, 0.6)` pouring down the tiled hallway toward the POV camera, carving the Entity into a pitch-black void silhouette with bright floor light pooling around its feet!
- **Police Radio Floor LED:**
  - Pulsing `PointLight(0xff2036, 0.4 + 1.5 * pulse, 2.4)` on the floor tile beside the walkie-talkie (`1.25 Hz` blink), creating an ominous crimson halo on the blue-grey grout lines.

### Mood 4: `exterior` & `twist`
- **Sunlight Whiteout Burst:** Exiting the hallway doors triggers `whiteFlash = 1.0 -> 0.0` over `1.1s` (smooth exponential decay in PostFX shader).
- **`exterior`:** `HemisphereLight(0xdcf0ff, 0x5ea84f, 1.32)` + warm sun `DirectionalLight(0xfff7e2, 1.65)` at `(8, 14, 9)` casting clean ground shadows + sky dome gradient.
- **`twist`:** Driven by `twistAmount` (`0 -> 1` over `0.7s`): lowers exposure (`1.05 -> 0.72`), desaturates color (`sat: 1.0 -> 0.56`), blends cool slate multiply tint (`#8c97a3`), tightens vignette (`0.14 -> 0.48`), and narrows FOV (`74° -> 54°`).

---

## 3. Custom GLSL Post-Processing Chain (`kit/engine.js`)

Render the 3D scene into an offscreen `WebGLRenderTarget` (`RGBA`, multisampled `samples: 4` on WebGL2!) and composite through a single ultra-fast custom fullscreen GLSL pass:
1. **Barrel Lens Distortion (`uBarrel = 0.10`):**
   ```glsl
   vec2 centered = vUv * 2.0 - 1.0;
   float r2 = dot(centered, centered);
   vec2 warped = centered * (1.0 + uBarrel * r2) / (1.0 + uBarrel * 0.55);
   vec2 uv = warped * 0.5 + 0.5;
   ```
   This gently bows straight horizontal ceiling & wall edges near the top/bottom of the portrait frame, matching the exact wide-angle POV curvature seen in every reference frame.
2. **Subtle Chromatic Edge Fringe (`0.0012 * r2`):** Barely perceptible optical depth at viewport corners (amplified slightly to `0.003` during panic/whip-looks).
3. **Mood Color Grade (Exposure, Contrast, Saturation, Cold Twist Tint):** Ensures exact parity with the measured lighting table without breaking outlines.
4. **Painted Paper Micro-Grain (`uGrain = 0.025`):** Deterministic frame-seeded subtle texture grain so dark indigo gradients never band in H.264 compression.
5. **Optical Vignette (`uVignette = 0.14..0.48`):** Smooth radial darkening anchoring viewer gaze to center frame.
6. **Physical Flash / Blackout Overlay (`uFlash`, `uBlackout`):** Drives the blinding sunlight whiteout (`uFlash = 1.0`) and choice-card blackout boom (`uBlackout = 1.0`).
