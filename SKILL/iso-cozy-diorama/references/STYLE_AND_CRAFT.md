# Cozy Isometric 3D Cutaway Room — Style & Craft Bible (`iso-cozy-diorama`)

This reference defines the architectural geometry, orthographic camera math, lighting color-temperature discipline, matte shader roughness rules, spring assembly choreography, and `9:16` safe-zone typography that separate a museum-grade isometric diorama from generic plastic 3D slop.

---

## 1. Orthographic Isometric Projection Setup (`1080×1920 @ 30fps`)

True isometric dioramas eliminate perspective distortion so walls, shelves, and plank seams stay geometrically parallel like an architectural miniature:

- **Camera Type:** `THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 60)`
- **Default Frustum (`9:16` vertical):**
  - `halfW = 4.55` world units (full width `9.10` units frames a `5.24`-unit diagonal room span at `~87%` frame width with crisp breathing margins).
  - `halfH = halfW / (1080 / 1920) = 8.09` world units.
- **Viewing Angle:**
  - Base azimuth: `45°` (`Math.PI / 4`, viewing the interior corner formed by Back-Left Wall `X = -2.48` and Back-Right Wall `Z = -2.48` from `(+X, +Y, +Z)`).
  - Pitch: `~31°` (`camRadius = 14.5`, `camElevY = 12.2`, looking at `(0, 1.08, 0)`). Slightly gentler than classic `35.264°` so framed posters, recessed rainy windows, and bookshelves display vertical storytelling cleanly.
- **Breathing & Seamless Loop:**
  - Keep camera motion subtle: `±3.9°` (`orbitAmp = 0.068 rad`) sinusoidal azimuth breath + `0.96 -> 1.025 -> 0.96` orthographic zoom envelope over the episode duration so `t = 0` and `t = dur` align cleanly for seamless loops.
- **Cutaway Architectural Honesty:**
  - Never build thin zero-thickness planes for walls or floors. Every room sits on a thick beveled foundation slab (`0.45` units deep with recessed shadow lip + crisp cutaway cap trim) and `0.28`-unit thick cutaway walls with lighter cross-section end caps.
  - Windows MUST be genuinely recessed through 4-segment wall openings (left pier, right pier, lower sill apron, upper lintel) so the sill, mullions, and exterior rain pane sit inside real architectural thickness.

---

## 2. Warm Practical vs. Cool Night Contrast

The emotional "cozy" signature comes from **dual-temperature lighting separation** paired with crisp **`2048×2048` `PCFSoftShadowMap`** shadows:

| Role | Temperature / Hex | Purpose |
|---|---|---|
| **Cool Rain / Moonlight Key** | `6500K` (`#8FBDF7` / `#7BC9E8`) | Directional key casting crisp soft-edged PCF shadows across the floor and wall planes (`shadow.bias = -0.00045`, `normalBias = 0.025`, frustum `±5.4`). |
| **Warm Practical Lamps** | `2600K–2800K` (`#FFAC46`, `#FF9A44`) | Real `PointLight`s placed inside desk lamps, bedside globe lamps, and hanging paper lanterns (`decay 1.7–1.8`), paired with soft additive Fresnel `ShaderMaterial` volumetric halo cones. |
| **Ambient Twilight Base** | Deep indigo (`#35496E`) + Hemisphere warm ground bounce (`#3E2B20`) | Keeps dark areas rich indigo rather than muddy black while preserving deep shadow grounding under beds, desks, and chairs. |
| **Daylight Variant (`sunlit-bookshop`)** | `3800K` Golden Key (`#FFE0A3`) + Cool Sky Fill (`#A6C8DB`) | Diagonal volumetric golden sunbeams across honey oak planks balanced by cool sage shadow fill. |

- **Floating Grounding:** Always place a soft radial studio shadow plane beneath the floating cutaway slab (`y = -0.82`) so the miniature diorama hovers cleanly with depth above the atmospheric backdrop gradient.

---

## 3. Tactile Matte Material Discipline (`roughness 0.80–0.96`)

Plastic specular glare ruins miniature charm immediately. All procedural `CanvasTexture` surfaces in `engine/iso_materials.js` are synthesized once via seeded PRNG (`mulberry32`) in object space (zero per-frame texture redraws or jitter) with paired bump maps:

- **Oak / Walnut / Cedar Wood Planks:** `roughness: 0.82–0.88`, `metalness: 0.0`, staggered seams, organic wavy grain, occasional wood knots, beveled seam bump map.
- **Warm Cream / Slate Plaster Walls:** `roughness: 0.90–0.95`, `metalness: 0.0`, broad subtle trowel sweeps, vertical tonal gradient, fine mineral speckle.
- **Woven Felt Geometric Rug:** `roughness: 0.94–0.96`, `metalness: 0.0`, cross-hatched warp/weft fiber bump + Scandinavian diamond borders + edge tassels.
- **Chunky Knit Blanket:** `roughness: 0.95`, `metalness: 0.0`, deep interlocking V-stitch rib bump (`bumpScale: 0.042`).
- **Controlled Specular Accents ONLY Where Physically True:**
  - Glazed ceramic mugs & subway tiles (`roughness: 0.32–0.44`)
  - Brushed brass lamp hardware & drawer pulls (`roughness: 0.34, metalness: 0.76`)
  - Custom GLSL shaders for animated rain-streaked glass + bokeh city skyline and scrolling syntax-highlighted monitor screen (zero external images, zero OS trademarks).

---

## 4. Spring Assembly Timing & Living Motion

- **Underdamped Analytical Spring (`evalSpringPop(u)`):**
  - Every structural element and furniture group registers `{ assembleAt, duration, dropHeight, sfxType }`.
  - Pure analytical function of `t`: `1 - exp(-6.8 * u) * cos(u * PI * 2.45)` blended to exact `1.0` at `u >= 0.985`, paired with `easeOutCubic` vertical drop and gentle landing squash-and-stretch.
  - Because `window.seek(t)` is 100% stateless and analytical, scrubbing forward or backward produces identical deterministic frames.
- **Rhythm & Hero Lighting Beat:**
  - Sequence construction in logical architectural order: `slab -> walls -> recessed window -> floor rug -> tall storage/bed -> nightstand & accent lamp -> workstation desk & chair -> monitor -> mug -> hero warm desk lamp -> plants & fairy lights`.
  - Space snap-ins at `0.45s–0.70s` intervals, leaving a brief `~0.45s` calm rain-only breath right before the hero warm lamp clicks ON (past `55–65%` of total runtime) followed by a `2.5s–3.0s` living appreciation hold.
- **Living Atmospheric Loops:**
  - Exterior 3D rain streaks + shader glass streaks & bokeh twinkle
  - Deterministic sinusoidal rising steam puffs above ceramic mugs, teacups, and ramen broth pots
  - Gentle `±2.8%` warm filament breathing on lamps and fairy lights
  - Subtle floating warm dust motes inside the room volume.
- **Zero-Overlap Collision Audit:**
  - All floor-level solid furniture pieces register as `collider: true`. Run `render_iso.py --fail-on-collision` so Three.js `Box3` intersection testing guarantees `0` unwanted overlaps at rest.

---

## 5. Unified 9:16 Safe Zone & Editorial Typography

All essential text, eyebrow badges, spec callouts, and synced captions MUST remain strictly inside the Mini Studio unified vertical safe zone:

- **Horizontal Safe Bounds:** `x: 60..885` (`left: 64px; width: 816px`, leaving right margin `>= 195px` clear of Shorts/TikTok/Reels action icons).
- **Vertical Safe Bounds:** `y: 250..1500`
  - **Top Editorial Hook Card:** `y: 262..470` — eyebrow pill (`JetBrains Mono`, `23px`) + Hook Headline (`Lora` editorial serif weight `700`, `86px >= 84px` floor), legible immediately at Frame `0` (`t = 0.0s`) for muted autoplay.
  - **Center Diorama Stage:** `y: 485..1325` — uncluttered visual hero zone for the floating isometric cutaway room.
  - **Bottom Callout / Kinetic Caption Slot:** `y: 1338..1492` (`<= 1500px`) — displays either the sleek architectural build-progress callout card (`Nunito` weight `800`, `40px` title + progress bar) or synced `words.json` kinetic captions (`Nunito` `46px >= 36px` floor with active-word amber highlight), swapping cleanly so captions never collide with callouts.
- **Contrast Floor:** `>= 7:1` luminance contrast (`#FFF8EE` on `rgba(10, 16, 30, 0.86–0.92)` glass backdrop pills).
