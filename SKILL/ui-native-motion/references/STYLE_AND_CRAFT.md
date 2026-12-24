# UI Native Motion — Style & Craft Specification

Deep technical design reference for `SKILL/ui-native-motion/`.

---

## 1. Liquid Glass Refraction Tokens

True "Liquid Glass" requires **active high-chroma light behind translucent surfaces** plus layered edge highlights — a translucent gray box over a flat dark background looks muddy, not refractive.

| Token | Value / Formula | Purpose |
| :--- | :--- | :--- |
| **Backdrop Filter** | `backdrop-filter: blur(28px) saturate(195%) brightness(1.08)` | Real optical blur & chroma boost over animated canvas aurora blobs |
| **Surface Fill** | `linear-gradient(148deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.08) 46%, rgba(186,230,253,0.12) 100%)` | Directional frosted glass body |
| **Outer Rim Border** | `1.5px solid rgba(255, 255, 255, 0.30)` | Crisp glass bevel edge |
| **Top Specular Arc** | `::before` `height: 2px`, horizontal fade `transparent -> #FFFFFF -> transparent` | Overhead studio light catch along top glass edge |
| **Inner Depth Bevel** | `inset 0 1.5px 1px rgba(255,255,255,0.56), inset 0 -1px 2px rgba(0,0,0,0.26)` | Physical pane thickness |
| **Grounded Shadow** | `0 26px 56px rgba(0,0,0,0.48), 0 8px 18px rgba(0,0,0,0.28)` | Dual-tier ambient occlusion lifting cards off the mesh |
| **Animated Glint** | Skewed `-22deg` translucent light band swept deterministically by `t` | Subtle shifting specular reflection across panes |

### Contrast & Legibility Floor
- Primary headlines & widget values: `#FFFFFF` / `#FFFBEB` (`>= 12:1` contrast over frosted dark-backed twilight meshes).
- Secondary card body copy: `#E2E8F0` / `#DBEAFE` (`>= 8:1` contrast, `>= 36px`).
- Retro-95 dialogs: `#000000` / `#111827` text on `#C0C0C0` dialog face (`>= 10.5:1` contrast) and `#FFFFFF` on `#000080` navy titlebars (`>= 15:1` contrast).

---

## 2. Analytical Spring Physics (`engine/presets.js`)

All motion in `liquid-glass` scenes uses the closed-form damped harmonic oscillator `spring(t, zeta, omega)`:

```text
For underdamped motion (0 < zeta < 1):
  omega_d = omega * sqrt(1 - zeta^2)
  x(t)    = 1 - exp(-zeta * omega * t) * [ cos(omega_d * t) + (zeta * omega / omega_d) * sin(omega_d * t) ]
```

| Preset Name | Damping Ratio (`zeta`) | Angular Freq (`omega`) | Character | Best Used For |
| :--- | :---: | :---: | :--- | :--- |
| **`glassPop`** | `0.64` | `22` | Lively ~7% overshoot, silky settle | Notification banners, Bento cards, chat bubbles |
| **`snappy`** | `0.72` | `26` | Crisp, controlled ~4% overshoot | Headlines, kinetic caption pills |
| **`pillMorph`** | `0.78` | `20` | Smooth elastic width expansion | Expanding `Dynamic Pill` status bar |
| **`toggleSnap`** | `0.58` | `32` | Energetic tactile detent snap | Spring toggle knob travel (+ mid-flight squash/stretch) |
| **`cardFloat`** | `0.82` | `16` | Soft luxury arrival | Ghost depth cards, secondary background stacks |
| **`retroPop`** | `0.88` | `34` | Near-instant crisp snap | Paired with `steppedTime(t, 15..18)` in `retro-95` scenes |

**Rule of Contrast:** Keep `liquid-glass` silky continuous at 60 fps (`springPreset`), and keep `retro-95` crisp & mechanical (`steppedTime` at 15–18 fps for cursor movement and chunked loading bar ticks) so the visual contrast between eras feels unmistakable!

---

## 3. Unified 9:16 Safe-Zone Grid (`1080 × 1920`)

All essential elements (`[data-essential="true"]`) are mounted inside `#safe-stage`:

```text
+--------------------------------------------------+ 1080 px
|  y: 0..249    TOP MARGIN (ambient mesh / icons)  |
|   +------------------------------------+         | y = 250
|   |  x: 60..885 (width: 825 px)        |         |
|   |  yLocal 0..92     Dynamic Pill     | RIGHT   |
|   |  yLocal 108..420  Hero / Section   | RAIL    |
|   |  yLocal 430..1070 Widgets/Dialogs  | (195px) |
|   |  yLocal 1095..1238 Kinetic Caption |         |
|   +------------------------------------+         | y = 1500
|  y: 1501..1920 BOTTOM MARGIN (platform overlays  |
|                / decorative retro taskbar chrome)|
+--------------------------------------------------+ 1920 px
```

- **Typography Floors (at `1080` short side):**
  - Hook headline: `>= 84px` (`90px` default in `hook-notifications`, `84px` in `interactive-cta`)
  - Section / CTA headlines: `56–62px`
  - Widget card titles: `40–42px`
  - Body text & kinetic captions: `>= 36px` (`36–40px` default)
  - Micro metadata tags (timestamps, kHz telemetry): `22–25px` `JetBrains Mono` (supporting chrome only; never critical copy)

---

## 4. Recipes: Threads 10s Seamless Loop vs Shorts 40s Explainer

### Recipe A — Threads / Reels 10s Seamless Loop (`60 fps`, `120 BPM`, `5 bars = 10.0s` or `6 bars = 12.0s`)
Best for ultra-high replay rate & saves:
1. **Set `"loop": true`** in `storyboard.json` `meta` — the background aurora blobs automatically lock their trigonometric orbital angular velocity `omega = 2*PI / dur` so frame `0` and frame `N` align seamlessly!
2. **Beat Structure (10–12s):**
   - `0.0–2.8s`: Hook `Dynamic Pill` expansion + 2 refractive notification banners (`notif_chime.wav`, `glass_tap.wav`).
   - `2.8–6.6s`: Bento showcase with live audio waveform + cursor clicking the Spring Toggle ON (`toggle_on.wav`) + chat reply tease.
   - `6.6–9.6s`: **0.45s breath** -> `crt-wipe` snap into `retro-95` cascading dialogs + chunked progress bar + pixel cursor pressing `[ OK ]` (`retro_chord.wav`, `retro_error.wav`, `cursor_click.wav`).
   - `9.6–12.0s`: Obsidian Amber interactive A/B vote bar + loop-friendly comment CTA (`payoff_bell.wav`).

### Recipe B — YouTube Shorts 40s Explainer (`60 fps`, voice-clocked via `words.json`)
Best for tech breakdowns, productivity comparisons, and design-system explainers:
1. **Set `"loop": false`**, supply `--words words.json` from `vo_pipeline.py` to `build_ui.py` for word-by-word kinetic caption sync.
2. **Scene Arc (8 scenes, ~5s each):**
   - `0–4s`: `hook-notifications` (`twilight-glass`) — Hook claim + 2 punchy notification receipts.
   - `4–11s`: `bento-widgets` (`twilight-glass`) — Stat counter proof + waveform.
   - `11–18s`: `retro-95-cascade` (`retro-95-teal`) — Contrast "How old interfaces handled this" with classic cascading dialogs.
   - `18–25s`: `bento-widgets` (`aurora-mint`) — Toggle comparison ON/OFF + live chat demonstration.
   - `25–33s`: `hook-notifications` (`obsidian-amber`) — 3-step takeaway notification stack.
   - `33–40s`: `interactive-cta` (`obsidian-amber`) — Live A/B audience poll + save/comment payoff.

---

## 5. Storyboard JSON Schema & Audio Cue Pairing

| Scene Type | Key Config Fields | Recommended SFX (`assets/sfx/`) |
| :--- | :--- | :--- |
| `hook-notifications` | `pill`, `kicker`, `headline` (`*accent*`), `notifications[{at, app, time, icon, iconBg, title, body}]` | `pop_in.wav`, `notif_chime.wav`, `glass_tap.wav` |
| `bento-widgets` | `pill`, `headline`, `stat`, `waveform`, `toggle{title, offText, onText, switchAt}`, `chat{incoming, outgoing, typingAt, replyAt}`, `cursor{waypoints, clicks}` | `card_whoosh.wav`, `toggle_on.wav` / `toggle_off.wav`, `cursor_click.wav`, `pop_in.wav` |
| `retro-95-cascade` | `headline`, `badge`, `crtScanlines`, `cascade[{title, icon, msg, x, y, w, at}]`, `heroDialog{title, heading, body, progressStart, progressEnd, clickAt}`, `cursor` | `retro_chord.wav`, `retro_error.wav`, `cursor_click.wav` |
| `interactive-cta` | `pill`, `poll{question, optionA, optionB}`, `cta{headline, button, sub}` | `card_whoosh.wav`, `payoff_bell.wav` |
