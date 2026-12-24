# Style & Craft Guide — Dark-Terrain 3D Infrastructure & Geopolitics Mini-Docs

This reference specifies the visual grammar, shader math, palette hierarchy, drone cinematography, and unified `9:16` safe-zone discipline for `fern-terrain-doc`.

---

## 1. Color Hierarchy & Contrast Budget

Every frame balances a moody deep-slate topographic stage against razor-sharp editorial typography and selective high-energy telemetry accents.

| Token | Hex | Role |
|---|---|---|
| `BG_VOID` | `#080D16` | Deep slate-navy horizon fog, sky dome, and HUD glass base |
| `ABYSS_SEA` | `#06111F` | Deep bathymetric trench fill under translucent ocean surface |
| `SHELF_TEAL` | `#0E2B44` | Shallow continental shelf underwater refraction tint |
| `BASALT_LOW` | `#0F1929` | Coastal lowlands and valley slopes |
| `SLATE_MID` | `#17273E` | Mid-elevation terrain relief |
| `RIDGE_CREST` | `#274162` | High mountain peaks catching grazing key light |
| `CONTOUR_MINOR` | `#2E5880` | Hairline elevation isolines (`step = 0.55` world units) |
| `CONTOUR_MAJOR` | `#53A8DC` | Index elevation isolines (every 5th contour, `step = 2.75`) |
| `ACCENT_CYAN` | `#38BDF8` | Primary data/cable routes, shoreline contour glow, nominal telemetry |
| `ACCENT_AMBER` | `#F59E0B` | Secondary trade/energy corridors, coastal hub city lights, caution pins |
| `ACCENT_CRIMSON` | `#EF4444` | Critical chokepoint bottlenecks, alert radar rings, high-stakes highlights |
| `HUD_SURFACE` | `rgba(8, 13, 22, 0.86)` | Frosted editorial card backdrop (`>= 12:1` luminance contrast against `#F8FAFC`) |
| `TEXT_PRIMARY` | `#F8FAFC` | Crisp off-white headlines, stat figures, active captions |
| `TEXT_MUTED` | `#94A3B8` | Coordinates, units, source citations, secondary telemetry |

**Contrast Rule:** Essential text over 3D terrain ALWAYS sits on a dark frosted scrim (`rgba(8, 13, 22, 0.84–0.92)`) with subtle crisp borders (`1px solid rgba(148, 163, 184, 0.25)`), guaranteeing `>= 7:1` WCAG AAA contrast even when glowing cyan routes pass directly behind a card.

---

## 2. Procedural Topographic DEM & Contour Line Shader Architecture

### Heightfield Formula (`engine/terrain_mesh.js`)
- Deterministic seeded 2D simplex-style gradient noise + domain warp + 5-octave FBM + ridged multifractal peaks (`1.0 - abs(noise)` squared).
- Macro shaping masks carve preset geography before adding detail octaves:
  - `subsea-cable-corridor`: S-curved diagonal abyssal trench (`y ≈ -4.8`) dividing western and eastern rocky continental margins (`y ≈ +1.5..+9.5`), with subtle coastal landing benches (`y ≈ +0.6`) and a submerged mid-strait ridge (`y ≈ -1.9`).
  - `maritime-strait`: Narrow hyperbolic shipping channel (`width ≈ 9–14` world units) pinched between steep coastal headlands (`y ≈ +2.0..+11.0`), a sheltered port harbor pocket on the north-west bank, and two rocky channel islets.
  - `mountain-megaproject`: Twin steep alpine massif flanks (`y ≈ +4.0..+13.5`) sliced by an S-shaped V-gorge (`y ≈ -1.6` downstream, stepped up to a calm alpine reservoir basin `y ≈ +1.8` behind the arch dam).

### Screen-Space Derivative Anti-Aliased Contours (GLSL)
Using `OES_standard_derivatives` / WebGL2 built-in `fwidth(vElev)`:
```glsl
float contourLine(float elev, float spacing, float widthPx) {
  float coord = elev / spacing;
  float grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), 0.0005);
  return 1.0 - smoothstep(widthPx * 0.5, widthPx * 1.15, grid);
}
```
Why this beats texture-baked lines:
- Zero blurring on close-up low-altitude drone shots.
- Zero Moire aliasing on wide high-altitude orbital overview shots.
- Crisp luminous shoreline contour right at `abs(vElev) < 0.08` separates land from water unmistakably even in dark scenes.

### Grazing Key Lighting + Atmospheric Depth
- Primary sun key positioned low near the horizon (`dir = normalize(vec3(0.75, 0.42, 0.52))`) to rake across mountain ridges and carve unmistakable 3D shadows and slope relief.
- Cool slate zenith ambient + subtle teal subsurface bounce in bathymetric canyons.
- Radial distance fog smoothly blends outer terrain edges into `#080D16` well before the mesh boundary (`fogStart = 42.0`, `fogEnd = 92.0`) so the map feels infinite.

---

## 3. 3D Supply-Route Overlays & Tactical Beacons (`engine/route_overlays.js`)

1. **Multi-Layer Glowing Route Tubes:**
   - Core tube (`radius ~0.13`) rendered with custom animated dashed flow shader (`uTime`, `uReveal`, `uDashFreq`, `uSpeed`) + bright hot centerline.
   - Outer additive halo tube (`radius ~0.34`, `AdditiveBlending`, `depthWrite: false`) giving realistic emissive bloom without heavy post-processing passes.
   - Deterministic traveling **signal/vessel packets** placed along `curve.getPointAt(u)` using `mod(u0 + t * speed, 1.0)` — 100% scrubbable and identical across frames.
2. **Pulsing Concentric Chokepoint Radar Rings:**
   - Pinned in 3D space above critical terrain or seabed nodes.
   - 3 staggered expanding circular pulse waves (`phase = fract(t * 0.55 + k / 3.0)`), crisp inner rotating dashed compass ring, and vertical luminous marker pin.
3. **3D-to-2D Projected Leader-Line Pins:**
   - Projects `worldPos` via `THREE.Vector3.project(camera)` into `1080x1920` viewport space.
   - Automatically clamps label boxes strictly inside `x: 72..872, y: 360..1310` and runs an iterative vertical de-confliction pass (`minGap = 76px`) so pins never collide with each other, the header bar, or bottom captions.

---

## 4. Cinematic Drone Camera Arcs

| Shot Archetype | Altitude (`y`) | Distance | FOV | Editorial Purpose |
|---|---|---|---|---|
| **Orbital Overview** | `24..34` | `38..52` | `40°` | Establish regional geography, full strait/corridor silhouette, and hook title |
| **Low-Angle Chokepoint Dive** | `6..11` | `15..24` | `36°` | Swoop near cliffs, cranes, or seabed canyon to create visceral 3D scale |
| **Tactical Overhead Map** | `32..42` | `8..16` | `34°` | High-angle cartographic clarity for multi-route traces & interactive quiz |
| **Hero Beacon Push-In** | `9..14` | `12..19` | `33°` | Slow authoritative push onto the crimson bottleneck node at the climax beat |

All camera paths interpolate deterministically from `t` using cubic/quartic easing plus subtle low-frequency aerial stabilization micro-drift (`<= 0.18` units), ensuring zero stutter and total frame determinism.

---

## 5. Unified 9:16 Safe Zone (`1080x1920`)

All essential HUD elements, titles, telemetry stats, leader-pin labels, interactive quiz cards, and captions MUST stay strictly inside:

```
X: 60 .. 885   (width = 825 px; leaves 195 px clear on right for platform icons)
Y: 250 .. 1500 (height = 1250 px; leaves 250 px top & 420 px bottom clear)
```

### Vertical Band Budget Inside Safe Zone
- `y: 256 .. 326` — **Dossier Header Bar** (classification label, live Lat/Lon coordinates, mandatory `SCHEMATIC` honesty pill)
- `y: 342 .. 590` — **Hook Title Card** (0–3.2s) OR **Compact Kinetic Stat Card** (data beats)
- `y: 520 .. 1060` — **Unobstructed Hero 3D Terrain & Route Window** (framed center of interest + projected 3D leader pins)
- `y: 1030 .. 1310` — **Interactive Audience Card** (prediction / bottleneck quiz) OR **Bottom Telemetry Callout** (never shown simultaneously with overlapping cards)
- `y: 1335 .. 1492` — **Kinetic Documentary Captions** (`42px Inter Tight 800`, active-word accent highlight, `<= 3.5 words/s`)

### Typography Pairing (100% Offline SIL OFL Fonts)
- **Headlines / Stat Numbers:** `Bebas Neue` (`88–104px`, crisp tracking) and `Inter Tight 800` (`42–88px`)
- **Subheads / Badges / Labels:** `Barlow Condensed 600` (`26–38px`, uppercase editorial authority)
- **Coordinates / Metrics / Citations:** `JetBrains Mono 500` (`20–24px`, tabular numerals `font-variant-numeric: tabular-nums`)
