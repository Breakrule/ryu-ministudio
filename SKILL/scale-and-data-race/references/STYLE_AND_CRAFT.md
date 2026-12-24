# Scale & Data Race — Style & Craft Specification

Technical art-direction bible for `SKILL/scale-and-data-race/` (`1080×1920 @ 60fps`, 100% offline).

---

## 1. Exponential Logarithmic Camera Math (`scale_parade_engine.js`)

When zooming smoothly across multiple orders of magnitude — e.g., a `1.7 m` human to an `8,849 m` mountain peak (`5,205×`) and `6,371 km` Earth curvature — **linear interpolation fails catastrophically**: the first 90% of the distance races past human, bus, rocket, and megatower in a fraction of a second while crawling past the mountain.

### Constant Perceptual Zoom Law
Define focus frame scale $S(u)$ between landmark frame spans $S_0$ and $S_1$ using exponential interpolation:

$$S(u) = S_0 \cdot \left(\frac{S_1}{S_0}\right)^{e(u)} = \exp\Big(\ln(S_0) + e(u)\cdot\big(\ln(S_1) - \ln(S_0)\big)\Big)$$

where $e(u)$ is a micro-hold smootherstep profile (`22%` register hold at each landmark peak, followed by quintic $6u^5 - 15u^4 + 10u^3$ acceleration). The fractional growth rate $\frac{1}{S}\frac{dS}{du} = e'(u)\ln(S_1/S_0)$ stays perceptually uniform across every decade.

### Floating-Origin Normalized Render Space (Zero Z-Fighting)
Placing a `1.7`-unit mesh beside an `8,849`-unit mesh in a standard Three.js perspective camera requires extreme near/far ratios (`near=0.1, far=50000`) that destroy 24-bit depth buffer precision and collapse shadow-map texels.

Instead, every frame normalizes world geometry into camera-centric unit space:

$$\mathbf{p}_{\text{render}}(t) = \frac{\mathbf{p}_{\text{phys}} - \big[X_{\text{cam}}(t),\, 0,\, 0\big]}{S(t)}, \qquad s_{\text{render},k}(t) = \frac{H_k}{S(t)}$$

- The active hero landmark ALWAYS stands `~0.65–0.85` normalized scene units tall.
- Camera frustum stays fixed at `near = 0.05, far = 140` with crisp `2048×2048` `PCFSoftShadowMap` shadows from `1.7 m` all the way to stratospheric altitudes.
- **Infinite Decade-Crossfading Floor Shader:** Custom GLSL reconstructs physical meters `physXZ = vWorldPos.xz * uScale + vec2(uCamX, 0)` and crossfades anti-aliased `fwidth()` grid subdivisions across powers of 10 (`10^(floor(log10 S) - 1)`, `10^floor(log10 S)`, `10^(floor(log10 S) + 1)`) so grid lines never pop or shimmer.

### 3D-to-2D Projected Laser Caliper
Exact 3D landmark endpoints (vertical base-to-apex for tall structures, horizontal bumper-to-bumper for `12 m` vehicles, or curved arc for planetary curvature) are projected via `THREE.Vector3.project(camera)` into `1080×1920` HUD coordinates, clamped strictly inside the showcase window (`x: 70..875, y: 520..1225`) so dimension tags never touch top telemetry cards or bottom captions.

---

## 2. Deterministic Spring Rank-Swap Interpolation (`bar_race_engine.js`)

Stateful per-frame Euler animation breaks headless deterministic `window.seek(t)` scrubbing and non-sequential Look Proof rendering.

### Pre-Baked 60Hz Fixed-Step 2nd-Order Spring Solver
At `createBarRaceEngine()` initialization, the full timeline `[0, DUR]` is pre-integrated deterministically at fixed $\Delta t = \frac{1}{60}\text{ s}$:

$$a_i = k_{\text{row}}\,(r_i(t) - y_i) - c_{\text{row}}\,v_i$$

- **Row Swap Constants:** $k_{\text{row}} = 155.0,\; c_{\text{row}} = 21.5$ (damping ratio $\zeta = \frac{c}{2\sqrt{k}} \approx 0.86$: snappy overtake pass with a subtle, tactile settle).
- **Dynamic X-Axis Constants:** $k_{\text{scale}} = 68.0,\; c_{\text{scale}} = 16.2$ ($\zeta \approx 0.98$: silky critically-damped zoom-out as the leader grows, zero jitter).
- **Z-Order Overtake Priority & Glow:** Whenever `rank_now < rank_prev`, `overtakeFlash[id]` spikes to `1.0` (`decay = exp(-2.4 * dt)`). Overtaking bars render **on top** of overtaken bars during the crossing, accompanied by a sweeping diagonal specular light ribbon, 9 deterministic spark particles off the leading edge, and an emerald/gold delta pill (`▲ +1` or `★ NEW #1`).
- **Random-Access `window.seek(t)`:** Linearly interpolates between pre-baked step `floor(t * 60)` and `ceil(t * 60)`, guaranteeing identical pixels whether rendered sequentially at `60fps` or jumped straight to `t = 9.52s`.

---

## 3. Colorblind-Safe Editorial Palettes & Contrast

Dark studio obsidian canvas (`#070C18` → `#0B1325` → `#050811`) paired with high-distinction Okabe-Ito-inspired editorial accents:

| Role | Hex | Usage |
| :--- | :--- | :--- |
| Luminous Amber | `#F59E0B` | Primary breakthrough challenger / `#1` Crown highlight / Multiplier |
| Sky Cyan | `#38BDF8` | Baseline leader / Laser caliper / Stratospheric Rayleigh rim |
| Emerald Mint | `#10B981` | Secondary growth series / Positive overtake delta pills |
| Electric Violet | `#A78BFA` | Tech / Bioenergy / Architectural megatower tier |
| Coral Rose | `#FB7185` | Offshore / Aerospace rocket / Aviation beacon accent |
| Signal Orange | `#F97316` | Thermal / Industrial contrast series |
| Crisp Ink (Light) | `#F8FAFC` | Primary headlines, values, captions (`>= 14:1` on obsidian) |
| Deep Ink (Dark) | `#080D1A` | Auto-selected inside bright bars when relative luminance `L > 0.34` |

Every interactive pill, bar label, milestone explanation, and caption enforces **`>= 7:1` WCAG luminance contrast**.

---

## 4. Typography System (100% Offline SIL OFL)

Loaded exclusively from `./vendor/fonts/fonts.css` (`Tools/vendor/fonts/`):
- **`Bebas Neue` (`84–112px`)**: Frame-0 Hook headline (`>= 84px` floor) and colossal ticking Year readout (`112px`).
- **`Inter Tight` (`700` / `800`, `22–44px`)**: Bar entity names, milestone callout headlines/explanations, landmark titles, and kinetic captions (`42px`).
- **`JetBrains Mono` (`500`, `17–36px`)**: Tabular numeric readouts (`1,865 GW`, `5,205×`, `8,849 m`), X-axis ticks, eyebrow pills, and log-scale ruler ticks so rapidly changing numbers NEVER jitter horizontally.

---

## 5. Unified `9:16` Safe Zone (`1080×1920`)

All essential typography, bars, numeric readouts, milestone cards, calipers, rulers, and captions remain strictly inside:

```
x: 60 .. 885   (width = 825px — leaves right 195px clear for Shorts/Reels/TikTok action buttons)
y: 250 .. 1500 (height = 1250px — leaves top 250px & bottom 420px clear for platform UI/chrome)
```

| Band (Y) | Mode A (`bar_race`) | Mode B (`scale_parade`) |
| :--- | :--- | :--- |
| `254..434` | Eyebrow pill + `>= 84px` Hook + Subtitle/Source | Eyebrow pill + `>= 84px` Hook |
| `396..498` | Dynamic X-Axis Header (`444..476`) | Dual Telemetry Deck (Landmark + Scale Multiplier) |
| `486..1068` | 7-Row Damped-Spring Bar Race Arena | 3D Logarithmic Showcase Stage + Projected Laser Caliper (`510..1250`) |
| `1082..1262` | Milestone Callout Card (Left) + Giant Year Counter (Right) | *(Part of 3D Stage & Caliper Showcase)* |
| `1268..1326` | Timeline Progress Scrubber + Milestone Diamonds | `log10` Scale Progress Ruler (`1.7m` → `EARTH`) |
| `1344..1492` | Kinetic Safe-Zone Captions (`42px`) | Kinetic Safe-Zone Captions (`42px`) |

`window.__collisionAudit()` automatically flags any safe-zone breach (`x < 60`, `x + w > 885`, `y < 250`, `y + h > 1500`) or overlapping HUD cards before render ships.
