# Risograph Zine & Boiling Notebook-Doodle — Style & Craft Bible

Complete technical art-direction manual for `SKILL/riso-notebook-loop/` (`1080x1920 @ 24fps` camera, `12fps` 3-frame seeded line boil).

---

## 1. The 12fps 3-Frame Seeded Line Boil Math

Authentic hand-drawn notebook loops feel alive because drawn ink strokes breathe slightly on twos (`12fps` inside a `24fps` container), while the physical paper underneath never crawls or flickers.

### Boil Phase Formula
```js
// Deterministic 3-frame cycle held for 2 frames each at 24fps
const phase = Math.floor(Math.max(0, t) * 12 + 1e-6) % 3; // 0, 1, or 2
const rng = mulberry32((strokeSeed >>> 0) + phase * 7919 + 17);
```

- **Why 3 frames (`phase ∈ {0, 1, 2}`)?** Two frames ping-pong visibly; four+ frames look noisy. Three deterministic tracings held at `12fps` create classic indie animation "life" without hurting legibility.
- **Per-vertex perturbation budget:**
  - Primary outlines (`width: 3.6–5.2px`): `amp = 1.6–2.2px`
  - Boxes & dividers: `amp = 1.2–1.8px`, corner overshoot `3–5px` (architectural sketch ticks)
  - Small labels/captions frames: `amp = 1.0–1.4px`
  - **Double-pass dry-ink echo:** Every continuous pen stroke adds a second jittered pass at `0.26–0.28` opacity and `0.55×` width so lines feel drawn with a real felt-tip/fountain nib rather than sterile vector strokes.
- **Static Paper Invariance Rule (Hard Law):**
  - Paper fiber grain, notebook ruling lines, red margins, binder holes, drafting grids, and kraft pulp flecks are rendered **once** into an offscreen `1080x1920` cache canvas (`getPaperCanvas`).
  - Only ink strokes, Risograph spot-color drums, highlighter marks, and diagrams boil. Background paper noise NEVER boils!

---

## 2. Multiply Risograph Spot-Color Layering & Misregistration

Real Risograph stencil duplicators print one translucent soy-ink drum at a time. Paper shifts slightly between passes, producing signature **2–5px print misregistration** and rich third-color **multiply overprints**.

### Blending & Registration Rules
1. **Light Paper Stocks (`lined-notebook`, `grid-graph`, `kraft-zine`):**
   - Set `ctx.globalCompositeOperation = 'multiply'`.
   - Offset Drum 1 (`spot1`) by `+3..+5px` X, `+2..+4px` Y relative to the black/indigo ink outline.
   - Offset Drum 2 (`spot2`) in an opposing vector (`-3..-5px` X, `-2..+4px` Y) so two overlapping shapes visibly separate at the edges and multiply into a rich third ink tone (e.g., Coral + Teal -> deep Zine Indigo-Plum).
2. **Dark Matte Stock (`chalk-slate`):**
   - Switch to `ctx.globalCompositeOperation = 'screen'` with pastel chalk pigments (`#FF8A7A`, `#6BE3C6`, `#FCD34D`) so layered chalk marks brighten organically instead of vanishing into dark slate.
3. **Cached Angled Halftone Stipple Screens:**
   - Pre-render tileable dot screens (`getHalftonePattern`) rotated at **`45°`** for Drum 1 and **`15°`** for Drum 2 (`spacing: 6.5–8px`, `dotRadius: 1.9–2.2px`) over a `0.34–0.45` translucent soy-ink base wash.
   - Caching the pattern guarantees smooth `24fps` renders with zero flickering moiré.

---

## 3. Curated Spot-Color Ink Palettes & Paper Stocks

Every ink-on-paper headline and body pairing is engineered for **`>= 7:1` WCAG AAA luminance contrast**.

| Palette ID | Default Stock | Primary Ink (Contrast) | Drum 1 (`spot1`) | Drum 2 (`spot2`) | Highlighter | Best Mood / Niche |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `coral-teal-indigo` | `lined-notebook` (`#F6F1E3`) | Indigo `#171C3A` (~13.8:1) | Coral `#F15B4C` | Teal `#0E9AA7` | Sunshine `#FBE056` | Mental models, study loops, habits |
| `sunflower-cobalt-ink` | `grid-graph` (`#F7F4EA`) | Blueprint `#121B33` (~14.5:1) | Cobalt `#2357D9` | Sunflower `#F2B11C` | Butter `#FDE047` | Systems thinking, engineering, finance |
| `crimson-mint-charcoal` | `lined-notebook` (`#F5EFE4`) | Charcoal `#1B1A1E` (~14.8:1) | Crimson `#DC3B4B` | Mint `#2BA88F` | Citrus `#F7DC59` | Psychology myths, punchy hot takes |
| `ochre-plum-cream` | `kraft-zine` (`#EBDCBE`) | Aubergine `#211129` (~12.2:1) | Ochre `#D87A24` | Plum `#7E2E72` | Amber `#F6CA54` | History notes, philosophy, book zines |
| `chalk-pastel-slate` | `chalk-slate` (`#1A2220`) | Chalk `#F4F2E9` (~13.9:1) | Pastel Coral `#FF8A7A` | Pastel Mint `#6BE3C6` | Chalk Lemon | Night-study reflections, math proofs |

### The 4 Physical Paper Stocks
- **`lined-notebook`**: Warm cream paper (`#F6F1E3`), college-ruled faint blue lines (`56px` step), double coral-red margin line at `x = 50` (framing left of the safe zone), 3 recessed binder punch holes at `x = 22`, and stacked notebook page edges along `x = 1054..1080`.
- **`grid-graph`**: Crisp drafting paper with `36px` minor and `144px` major blueprint grid + perimeter engineering border.
- **`kraft-zine`**: Warm recycled cardstock (`#EBDCBE`) with organic dark/light cellulose flecks and left spine fold crease.
- **`chalk-slate`**: Matte dark slate (`#1A2220`) with low-alpha cloudy eraser-dust smears and subtle chalkboard tray border.

---

## 4. Chisel-Tip Highlighter Craft

Animated marker highlights draw left-to-right (`progress: 0..1`) **underneath** dark ink text using `multiply` blend (`screen` on chalk slate):
- Beveled start/end caps (`~14°` chisel angle) + slight `-0.012 rad` natural wrist tilt.
- Upper and lower wet-ink pooling edges (slightly denser pigment ridges where felt ink settles).
- Tiny ink-bleed endpoint bead at `progress > 0.85` where the marker lifts off paper.
- Always pair with `assets/sfx/highlighter_sweep.wav` (stereo L->R pan).

---

## 5. Offline Typography Hierarchy (SIL OFL)

Copied automatically from `Tools/vendor/fonts/` into each episode's `vendor/fonts/`:

| Role | Font Family | Size Floor (`1080x1920`) | Use Case |
| :--- | :--- | :--- | :--- |
| **Hook Headline** | `Lora` (`700`) | `>= 84px` (`88–96px` ideal) | Beat 1 immediate sound-off hook + Risograph `3px` multiply echo |
| **Beat Title** | `Lora` (`700`) | `68–80px` | Editorial serif punchlines & reveals |
| **Handwritten Labels / Captions** | `Fredoka` (`500`–`600`) | `>= 36px` (`44–46px` captions) | Kinetic word-synced captions, marginalia, icon captions |
| **Stamps / Equations / Counters** | `JetBrains Mono` (`500`–`600`) | `26–36px` | Top zine issue stamps (`MENTAL MODEL // 01`), math callouts (`1.01^365 = 37.78`) |

---

## 6. Unified 9:16 Safe Zone & Seamless Loop Geometry

```
Canvas:    1080 x 1920
Safe Zone: x: 60..885 (width = 825px, horizontal center cx = 472.5)
           y: 250..1500 (height = 1250px)
```

- **Why `cx = 472.5` instead of `540`?** Right-hand UI rails on Reels, TikTok, Shorts, and Threads occupy `x: 885..1080`. Centering cards, headlines, diagrams, callouts, and kinetic captions around `x = 472.5` leaves the entire right action column 100% clear!
- **Vertical Stacking Budget (Zero Overlaps):**
  - `y: 258..314`: Zine page stamp + beat indicator dots + boiling top divider
  - `y: 332..535`: Editorial `Lora` headline (with animated highlighter) + optional 1-line subtitle
  - `y: 550..1150`: Focal diagram stage (`comparison`, `prediction`, `chart_reveal`, `loop_close`, or `hero_icon`)
  - `y: 1178..1260`: Optional formula/takeaway `JetBrains Mono` callout strip
  - `y: 1328..1468`: Safe-zone `Fredoka` kinetic captions (active word highlighted live)
  - `y: 1488`: Minimal hand-drawn loop timeline bar (strictly `<= 1500`)
- **Outer Margin Framing (Non-Essential Decor Only):** Binder punch holes (`x = 22`), red margin line (`x = 50`), stacked notebook pages (`x = 1054..1080`), and faint printmaker crop marks/color swatches (`y < 60` or `y > 1860`).
- **Seamless Loop Camera Motion:** Overhead handheld drift uses closed trigonometric cycles (`sin(2π·t/DUR)`, `cos(4π·t/DUR)`) so Frame `0` and Frame `N` align seamlessly on replay.

---

## 7. The 12 Procedural Boiling Icons

Available via `RisoEngine.drawIcon(ctx, name, cx, cy, size, opts)` or storyboard `icon` fields:
1. `brain_gears` — Dual-drum brain silhouette with turning interlocking boiling gears + thought sparks
2. `hourglass` — Wooden-capped hourglass with animated falling coral halftone sand stream
3. `snowball` — Diagonal hill slope with 3 growing rolling spirals & motion swoosh
4. `lightbulb` — Glowing sunflower/coral misregistered aura, coiled filament & pulsing sunburst rays
5. `battery` — Sketched chassis supporting both `drain: true` (burnout) and charge-up modes + spark
6. `ladder` — Tilted sketched rails with climbing milestone spot dots & curved progress arrow
7. `loop_arrows` — Overlapping coral/teal multiply ring with two rotating chasing arrows + center label
8. `scale_balance` — Animated tilting fulcrum beam weighing one big sphere against stacked daily blocks
9. `clock` — Halftone pocket clock with sweeping minute/hour hands and coral pie-wedge sweep
10. `chart_curve` — Hand-drawn axes contrasting dashed burnout curve vs rising exponential J-curve + apex halo
11. `person_doodle` — Expressive zine character with spotted sweater, warm smile, hair tuft & idea spark
12. `magnifying_glass` — Scanning teal halftone lens with specular glare stroke over tiny notebook lines
