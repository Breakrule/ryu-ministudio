# Style & Craft Bible — Blob Comedy Skit

This specification defines the exact visual craft, physics laws, expression recipes, and layout bounds of `SKILL/blob-comedy-skit`. Every episode rendered through `engine/blob_rig.js` and `engine/skit_engine.js` must uphold these invariants.

---

## 1. Tactile Bean Proportions & Ink Language

- **Body Silhouette**: Soft, bottom-weighted plush bean (`width ~ 230px`, `height ~ 270px` at `scale = 1.0`). Wider, heavier lower hips (`~1.08x` radius) tapering softly into a round mochi dome top—never a sterile geometric circle or rigid pill.
- **Hand-Inked Contour**: Thick velvety dark-navy ink `#1A1E2E` (`lineWidth = 7.5` at `scale = 1.0`, `lineJoin = 'round'`, `lineCap = 'round'`). Never use pure `#000000` outlines, which clash harshly against pastel palettes.
- **Three-Tone Plush Shading**:
  1. **Base Pastel Fill**: Cozy desaturated mid-bright tone (e.g., Mint `#9CE5C9`, Peach `#FFC3A6`, Lavender `#C9B8FF`, Butter `#FFE58F`, Sky `#9FD6FF`).
  2. **Lower-Right Crescent Shadow**: Clipped interior shadow shifted downward-right in a deeper cool-tinted shade of the body color (`~14–18%` darker), giving immediate 3D plush volume.
  3. **Top-Left Jelly-Bean Highlight**: Crisp curved translucent cream highlight (`rgba(255,255,255,0.62)`) plus a tiny companion dot along the upper-left dome shoulder.
- **Rosy Cheeks**: Translucent coral-peach ovals (`rgba(255, 118, 130, 0.42)`) flanking the lower eye line that subtly brighten on `happy`, `smug`, and `shocked` moods.
- **Grounded Contact Shadow**: Anchored strictly at `(x, groundY + 4)` as a soft dark-indigo ellipse (`rgba(20, 24, 46, 0.24)` on bright sets; `rgba(8, 10, 24, 0.42)` on `3am-bedroom`). Scales cleanly with hop altitude:
  ```js
  shadowScaleX = 1.0 / (1.0 + hop / 220);
  shadowAlpha  = baseAlpha / (1.0 + hop / 180);
  ```

---

## 2. Volume-Conserving Squash & Stretch (`sx * sy = 1`)

Every physical accent—breathing, jumping, anticipation crouch, landing impact, shock pop, or melting slump—conserves perceived 2D area:

$$s_x \cdot s_y = 1.0 \quad \Longleftrightarrow \quad s_x = \frac{1}{s_y}$$

- **Ground Pivot**: Always transform around the character's bottom contact center `(x, groundY - hop)` so squashing widens the hips along the floor instead of pulling feet upward off the ground.
- **Breathing Sine**: Gentle `sy = 1 + 0.022 * sin(t * speed + phaseOffset)`, `sx = 1 / sy`.
  - Solo bean: `phaseOffset = 0.0`, `speed = 3.1 rad/s`.
  - Duo cast: Partner B MUST offset by `phaseOffset >= 1.7 rad` and slightly distinct `speed` (`3.5 rad/s`) to eliminate robotic twin motion.
- **Anticipation & Action Impulses**:
  - **Crouch before hop**: `sy = 0.84, sx = 1.19` for `0.12s`, launching into peak apex `sy = 1.16, sx = 0.86`, followed by damped landing squish `sy = 0.88 -> 1.0`.
  - **Shock / Pop spike**: Instant damped spring `sy = 1.18 -> 0.94 -> 1.0` over `0.24s`.
  - **Melting mood**: Persistent soft slump `sy = 0.78, sx = 1.28` with bottom base widened into a hilarious tired puddle.

---

## 3. Pose Blending Law (`0.15s–0.30s`, Zero 1-Frame Teleports)

Switching beats directly on frame `N -> N+1` creates cheap slideshow snaps. `skit_engine.js` computes every character parameter by blending from the prior beat's resting state into the active beat over `blendDur` (default `0.22s`, clamped to `0.15s–0.30s` unless an intentional `hardCut: true` scene jump occurs):

- **Mood morphing**: Eye openness, top/bottom lid droop, brow angle/height, pupil scale, mouth curvature, mouth open height, cheek blush alpha, and tremble amplitude are ALL continuous scalar channels interpolated smoothly between presets!
- **Gaze parallax (`lookX, lookY` in `-1..+1`)**: Shifting gaze moves both the eye cluster (`±18px` X, `±11px` Y) AND the pupils inside the eyes (`±6px`), selling convincing 2.5D head turns toward props, partners, or dead-center into the camera lens.
- **Deterministic Eye Blinks**: Seeded per-character blink pulses every `2.9s–4.1s` (`0.13s` rapid close-open), plus explicit `blinkAt` timestamps inside beats for iconic deadpan comedy double-blinks.

---

## 4. The 8 Facial Expression Recipes

| Mood | Eyes & Lids | Eyebrows | Mouth | Extra Acting Detail |
| :--- | :--- | :--- | :--- | :--- |
| `deadpan` | Flat heavy horizontal upper lids (`45%` covered), steady dark dot pupils | Flat low neutral bars | Crisp horizontal straight line | Zero jitter; iconic with slow `blinkAt` double-blink + snap-zoom |
| `happy` | Bright glossy dark ovals with dual white catchlights (or joyful `^ ^` arches at high intensity) | High relaxed soft arcs | Wide cheerful open `D` smile with coral tongue | Lifted rosy cheeks + subtle buoyant bounce |
| `panic` | Wide white sclera circles (`1.3x`), tiny trembling pinpoint pupils | Steeply angled high inner brows | Wavy open squiggle mouth | High-frequency `1.8px` horizontal tremble + optional `sweat_drop` |
| `suspicious` | Asymmetric squint (left slit narrower than right), side-eye pupil offset | Left brow lowered flat, right brow arched high | Tight tilted side-smirk line | Slight backward lean (`lean = -0.08`) |
| `sleepy` | Droopy heavy curved lids (`65%` closed) + soft violet-lavender under-eye bags | Drooping low outer brows | Small round tired `'o'` sigh/yawn | Slight forward droop tilt + slower breathing |
| `smug` | Half-lidded confident curved lids with bright side glint | Cocked mischievous diagonal brows | Asymmetric cheeky cat-grin smirk | Slight chin-up tilt + warm blush boost |
| `shocked` | Giant wide eyes (`1.38x`) with bright catchlights & tiny shock ring | Very high surprised curved brows | Tall vertical `'O'` gasp mouth | Instant upward stretch impulse (`sy = 1.15`) |
| `melting` | Wobbly tired half-closed eyes sagging downward | Soft defeated downward arcs | Droopy wavy puddle frown | Persistent puddle squash (`sy = 0.78, sx = 1.28`) + slight droop wave |

---

## 5. Lip-Sync Viseme Mapping (`words.json`)

When a character is flagged `speaking: true` (or matches the active spoken line's `speaker`), `blob_rig.js` reads active word timing from `words.json` (or beat dialogue fallback) and derives a smooth viseme weight:

- `A / O / U` vowels -> Open rounded oval (`mouthOpen = 0.78`, `mouthWidth = 0.65`)
- `E / I` vowels -> Wide bright open grin (`mouthOpen = 0.56`, `mouthWidth = 1.05`)
- `M / B / P` bilabials -> Brief closed pressed line (`mouthOpen = 0.04`)
- `F / V / S / T / L` consonants -> Half-open crisp chatter (`mouthOpen = 0.34`)
- Word envelope uses smooth sinusoidal syllabic modulation so mouth movement locks cleanly to spoken cadence without jittery single-frame flickers.

---

## 6. Safe-Zone Layout & Speech Bubble Ergonomics

At `1080x1920`, all essential typography, HUD chips, speech bubbles, and captions MUST remain strictly inside the unified Mini Studio safe box:

- **Safe Zone Bounds**: `x: 60..885` (`width = 825px`), `y: 250..1500` (`height = 1250px`)
- **Top Hook & Clock Strip (`y: 265..465`)**:
  - Opening hook title `>= 84px` (`Fredoka` 700 / `Baloo 2` 800), crisp `#1A1E2E` ink or white-on-dark with thick `#1A1E2E` stroke (`>= 7:1` contrast).
  - Optional digital clock pill (`JetBrains Mono`, `38px`) tucked at top-left or top-center inside `x: 68..875`.
- **Speech Bubble Zone (`y: 480..930`)**:
  - Plush hand-inked rounded pill/thought cloud (`fill: #FFFDF8`, `stroke: #1A1E2E 5px`, soft offset drop shadow, curved pointer tail directed at the speaking bean's upper dome).
  - Body text inside bubble `>= 40px` (`Nunito` 800 / `Fredoka` 600), max `2–3` lines, auto-clamped horizontally to `x: 72..872` and vertically to `y: 440..980` so it NEVER collides with the hook title, character eyes, or right-hand platform icons (`x > 885`).
  - Pops in over `0.22s` with crisp spring overshoot (`0 -> 1.07 -> 1.0`).
- **Character Acting Stage (`y: 920..1460`)**:
  - Floor / bed / desk contact line around `y = 1365..1430`.
  - Solo hero centered around `x = 472` (center of the `60..885` visual weight axis, slightly left of absolute `540` so right-edge platform buttons never cover the face!).
  - Duo characters staged cleanly at `x ≈ 300` and `x ≈ 645` (both centered well inside `x: 60..885` with breathing room between arms/props).
- **Bottom Safe-Zone Caption Bar (`y: 1380..1492`)**:
  - High-contrast rounded pill or outlined caption (`>= 38px` `Nunito` 800), strictly clamped to `x: 65..880, y <= 1495` so TikTok/Reels/Shorts bottom descriptions never touch it.
