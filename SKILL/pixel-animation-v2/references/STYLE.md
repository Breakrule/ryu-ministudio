---
version: 2.0
name: Universal 8-Bit Pixel Explainer — Style Bible
slug: pixel-animation-v2
aspect_ratio: "9:16"
output_resolution: "1080x1920"
logical_pixel_grid: "360x640"
upscale_factor: 3
fps_delivery: 60
fps_draft: 30
duration_seconds: "15-90 (flexible, bar-locked to chosen BPM)"
bpm_range: "85-160 (flexible to mood)"
loudness_lufs: -14.0
voiceover: "optional (zero-voiceover default)"

colors:
  outline_ink: "#101322"
  text_outline: "#0B0D17"
  text_primary: "#FFFFFF"
  text_highlight_gold: "#FDD13F"
  text_subline_ice: "#9ED5FF"
  text_positive_mint: "#4EE870"
  text_alert_coral: "#FF4D5E"
  text_accent_purple: "#C492FF"
  speech_bubble_bg: "#FFF7E6"
  speech_bubble_ink: "#2E1033"
  scanner_cyan: "#56E4EA"
  cutaway_sky_obsidian: "#080D0E"
  palettes:
    # Universal & Non-Science Themes
    financeGold:      { ground: ["#0B1C18", "#132E27", "#091512"], motif: "#1D453A", hero: ["#7A5212", "#BA851F", "#EBBD38", "#FFF099"], glow: ["#135935", "#249958", "#4EE870", "#B5FFD0"] }
    cyberTerminal:    { ground: ["#0B131E", "#122033", "#0A101A"], motif: "#1D3552", hero: ["#164F6B", "#2682AB", "#4CC4F0", "#C2F5FF"], glow: ["#5E2075", "#9636B8", "#C862ED", "#F0B8FF"] }
    parchmentHistory: { ground: ["#1F1214", "#331D20", "#1A0E10"], motif: "#4D2B30", hero: ["#6E4F32", "#A87E52", "#DBB888", "#F7E6C4"], glow: ["#7D2228", "#BA3840", "#E8665E", "#FFB4A2"] }
    kitchenWarm:      { ground: ["#24141C", "#3A2029", "#1E1016"], motif: "#57313D", hero: ["#8A3A1E", "#C95E32", "#F29452", "#FFE0A8"], glow: ["#245C32", "#3E9650", "#6CD67A", "#C4F7C8"] }
    arcadeNeon:       { ground: ["#140D2E", "#23174D", "#110B26"], motif: "#382475", hero: ["#7A1652", "#BD2B7E", "#F556AA", "#FFB3DC"], glow: ["#135B73", "#2498B8", "#56E4EA", "#C9FCFF"] }
    oceanicMap:       { ground: ["#0C1B2E", "#142E4A", "#0A1626"], motif: "#1E456B", hero: ["#6E5734", "#AB8A54", "#DEC283", "#FAF0C8"], glow: ["#145966", "#2591A3", "#52D1E0", "#BDF7FF"] }
    # Science, Nature & Medical Themes
    cobaltBone:       { ground: ["#13173E", "#222661", "#171B47"], motif: "#34327D", hero: ["#855C3A", "#C49558", "#E6C78A", "#F4EAC7"], glow: ["#C93860", "#F06436", "#FD9C3E", "#FFE066"] }
    berryMucosa:      { ground: ["#360E32", "#4F1942", "#3D1236"], motif: "#6B2453", hero: ["#7D284D", "#B84570", "#E47A95", "#F8B2C2"], glow: ["#2B5288", "#4778B8", "#6EA4E0", "#B5DCFF"] }
    plumCellular:     { ground: ["#240A32", "#36144C", "#290D38"], motif: "#521E66", hero: ["#5C1B26", "#963038", "#C9574D", "#E88D72"], glow: ["#7D2355", "#B23F79", "#E061AC", "#FB9CEB"] }
    midnightAcoustic: { ground: ["#0F163B", "#152052", "#10173D"], motif: "#0B0F26", hero: ["#634532", "#9E764E", "#D6AE68", "#F0E2C4"], glow: ["#135952", "#248575", "#43C4A8", "#9EF5DC"] }
    stormNight:       { ground: ["#131932", "#1F2949", "#1B2223"], motif: "#2D3661", hero: ["#1E2347", "#323A6B", "#4B548F", "#727CB8"], glow: ["#1E6A85", "#35A4C7", "#7CE3FF", "#E6FBFF"] }
    medicalCutaway:   { ground: ["#0A100D", "#121A14", "#080D0E"], motif: "#233022", hero: ["#6E1727", "#993B4B", "#C9727E", "#EBB1B8"], glow: ["#8E5C4B", "#C48A64", "#E2B284", "#F4D6B0"] }

typography:
  grid: "5x7 (and tall 5x8 callout) monospaced ALL-CAPS pixel bitmap font locked to 360x640 buffer"
  slashed_zero: true
  outline: "1 virtual pixel (3px @ 1080p) solid #0B0D17 8-directional outline, zero blur"
  hook_scale: "3 vpx (21 vpx cap = 63 px @ 1080p / 87.5 px font equiv >= 84 px floor), lineGap 9, <= 18 chars/line"
  headline_scale: "2 vpx (14 vpx cap = 42 px @ 1080p / 58.3 px font equiv >= 48/56 px floor), lineGap 7, <= 24 chars/line"
  counter_scale: "3 vpx (21 vpx cap = 63 px @ 1080p), tabular numerals, transitSafe: true"
  callout_scale: "1 vpx with tall: true (8 vpx cap = 24 px @ 1080p >= 24 px floor), leader lines, badges, chart labels & speech bubbles"

safe_zones:
  canvas: "1080x1920 (360x640 virtual)"
  headline_band_vpx: "y = 84..174 (252..522 px @ 1080p, clear of top mobile chrome)"
  hero_stage_vpx: "y = 185..540 (555..1620 px @ 1080p)"
  counter_band_vpx: "y = 430..515 (keep interactive/critical text clear of bottom 120px & right 100px social UI)"
  horizontal_margin_vpx: "x = 16..344 (strict caption safe zone x = 32..328)"
---

# Universal 8-Bit Pixel Explainer — Style Bible

The core **pixel-medium laws** below were empirically extracted from high-retention 8-bit explainers (`references/REMAKE-PLAN.md`) and generalized so you can direct **any subject** with complete freedom over staging, sprites, animation, pacing, camera moves, and sound.

> **Rights & Originality Law:** Apply this pixel-art medium, pacing craft, and audio clarity to original ideas using original code/synth or verified free-to-use assets (`references/FREE-ASSETS.md`). Never copy any creator's scripts, handle, voice, brand mark, or copyrighted recordings.

---

## 1. The Pixel Medium Law (What Keeps Every Topic Cohesive)

Generic retro videos break down when flat shapes mix with blurry CSS shadows and smooth anti-aliased fonts. Every topic — from compound interest to ancient Rome to spinal biomechanics — looks handcrafted when it obeys **five medium laws**:

1. **Unified Quantized Grid (`360×640` -> 3× Nearest-Neighbor):** Every background, sprite, chart bar, glow, and glyph renders inside one `360×640` integer buffer upscaled with `image-rendering: pixelated` (`1 virtual pixel = 3×3 physical pixels @ 1080p`). External CC0, SVG, or optional Gemini sprites must snap cleanly onto this exact density (`flags=neighbor`).
2. **Ordered Bayer Dithering Over Soft Blur:** Never use CSS `blur()`, soft alpha drop shadows, or smooth linear gradients that band under H.264. Cross tonal bands via **4×4 or 2×2 ordered Bayer dithering** (`bayerRampU32`, `drawBayerRadialGlow`).
3. **Rich Topic-Tinted Grounds (Avoid Sterile Pure `#000`):** Ground color establishes the world immediately — vault emerald for finance, slate-teal for tech, deep burgundy for history, roast plum for food, indigo synthwave for gaming, abyssal navy for maps, or bio/obsidian grounds for cutaways.
4. **Hue-Aware 1-vpx Ink Outlines (`shade(fillHex, -0.55)` & `outlineMask`):** Every hero form, procedural prop (`engine/shapes.js`), movable sprite, chart bar, speech bubble, and headline glyph carries a crisp 1-vpx dark pixel outline. Tint world object outlines with a deep darkened shade of their own fill (`shade(fill, -0.55)`) for signature cohesive warmth, reserving `#0B0D17` for HUD text contrast.
5. **Tactile Hardware World Pass + Crisp HUD (`applySignatureLook` / `postCRT`):** Apply subtle scanlines, ordered-dither edge vignette, and 1-vpx edge chromatic fringe to the `360×640` world buffer *before* drawing `drawHudScrim` + `drawActiveHeadline`, and dissolve particles/trails purely via ordered Bayer dropout (`ditherKeep` in `engine/fx.js`).
6. **Directed Visual-First Storytelling (`references/DIRECTING.md`):** Every beat is explicitly directed via `shots[]` (`motion()`, `emitParticles()`, `hitStopTime()`, optional re-skinnable `BLIP` host in `engine/mascot.js`) — never floating unmotivated shapes or static text slides.

---

## 2. Flexible Visual Archetypes (Pick or Blend Freely by Idea!)

Never force every topic into one rigid mold. Choose or combine whichever visual archetype serves the concept best:

| Archetype | Ideal Topics | Signature Elements |
|---|---|---|
| **A. Character / Kawaii Acting** | Psychology, habits, everyday myths, nutrition, social comedy, biology | Expressive sprites or Bayer forms with blinking gaze-tracking eyes (`kawaii-rig.js`), cream speech bubbles, playful bounce & squash |
| **B. Cutaway / Cross-Section** | How things work, engineering, hardware, buildings, geology, cooking physics, anatomy | Establishing scene -> reticle `[ ]` or zoom -> cyan/horizontal wipe -> multi-layer interior cutaway + `▶` badges + direction-aware leader callouts |
| **C. Multi-Point / Listicle / Timeline** | "5 Causes of...", "4 Money Traps", "History of X", step-by-step guides | Segmented top HUD progress bar (`drawProgressBar`), chapter badges, crisp visual metamorphosis per beat, rhythmic audio stingers |
| **D. Data, Charts & Comparisons** | Finance, investing, tech benchmarks, sports stats, "X vs Y", myth vs fact | Animated `drawPixelBarChart`, `drawSplitDivider` (`VS` / before-after), rolling counters (`drawRollingCounter`), X-ray flash verdicts |
| **E. Diorama / Parallax World / RPG** | History, travel, geography, gaming, storytelling, business case studies | Multi-layer scrolling landscapes (`drawParallaxLayers`), animated CC0/custom sprite sheets (`drawSpriteFrame`), retro RPG/terminal HUD windows |
| **F. Illustrated 16-Bit Macro + Overlay** | Human stories, lifestyle, fitness, posture, products, nature | Full 9:16 CC0/Aseprite/SVG/optional Gemini scene (`drawSpriteBackdrop`) layered with live pixel overlays, data arcs, sparkles, and movable props (`drawSpriteObject`) |

---

## 3. Camera & Motion Vocabulary (`engine/camera.js`)

Choreograph camera motion to match the story's energy instead of repeating one static zoom:

- **Continuous World Pan** (`Camera2D.keyframe`): Pan horizontally across a timeline/map, vertically down through layers, or diagonally across a scene (`0.6–1.2s` `easeInOutCubic`).
- **Dolly / Radial Zoom & Reticle Dive:** Lock onto a detail with `[ ]` (`drawZoomReticle`), ramp speed lines, and punch smoothly into a sub-world.
- **Whip-Pan & Scanner Wipes:** High-energy horizontal wipe (`drawHorizontalWipe`), retro circular iris reveal (`drawIrisWipe`), or cyan vertical cutaway scanner (`drawCutawayWipe`).
- **Parallax Depth Scroll (`drawParallaxLayers`):** Separate sky, far skyline/hills, mid-ground props, and foreground action moving at different speeds (`0.15×`, `0.45×`, `1.0×`).
- **Micro-Life & Impact Weight:** Subtle handheld drift (`Camera2D.addDrift`), decaying impact shake on collisions/reveals (`Camera2D.addImpactShake`), `0.22s` white flash on climax verdicts (`drawXRayFlash`), and deterministic idle bobbing on floating props.

---

## 4. Typography & Copy Economy

- **Pixel Bitmap Font (`engine/pixel-font.js`):** 5×7 ALL-CAPS font with slashed zero (`0`), 1-vpx `#0B0D17` outline, inline semantic color tags:
  - White `#FFFFFF`: setup words
  - Gold `{...}` (`#FDD13F`): **1–2 punchline words or key figures per beat**
  - Mint `{green:...}` (`#4EE870`): positive outcome, solution, profit, fix
  - Coral `{red:...}` (`#FF4D5E`): problem, loss, warning, myth busted
  - Ice `{blue:...}` (`#9ED5FF`): data, tech, hydration, sub-notes
  - Violet `{purple:...}` (`#C492FF`): mystery, pressure, advanced concepts
- **Copy Discipline & Read-Time Formula:** Aim for **4–6 words per headline**, max 2 centered lines (`<= 18` chars/line at `scale = 3` for hooks; `<= 24` chars/line at `scale = 2` for body/terms/CTA), held at least **`max(1.5, 1.0 + 0.3 × words)` seconds** (validated by `check_timeline.py`).
- **Clean HUD Separation & Contrast Floor (`>= 7:1`):** Reserve top band (`y: 76..184`) for headlines and always draw `drawHudScrim()` when stage graphics approach the top band; keep `drawXRayFlash` `<= 0.05s` (3 frames @ 60fps) with `startY: 186` so flashes never wash out arriving text.

---

## 5. Flexible Pacing & Loop Structure

Choose duration based on information density — never rush 5 points into 30s and never pad 1 joke to 60s:

- **`15–24s`** (Quick Hook / Single Myth / Stat Shock): 3 tight beats -> instant punchline -> loop.
- **`30–36s`** (Classic Deep Single Concept): 5 beats (Hook -> Tension/Metaphor -> Mechanism Dive -> Quantified Payoff -> CTA & Loop).
- **`45–60s`** (Multi-Cause / Step-by-Step / Timeline / Comparison): Hook (`3–4s`) -> `3–5` distinct illustrated chapters (`5–8s` each) -> Synthesis/Solution (`6–10s`) -> Loop Closure (`3–4s`).
- **`60–90s`** (Mini-Documentary / Narrative Story): Act 1 Setup -> Act 2 Escalation/Turning Point -> Act 3 Resolution & Takeaway.
- **Seamless Loop Option (Recommended for Shorts/Reels/TikTok):** Match `Frame end` to `Frame 0.00s` (visual framing + opening headline + exact musical bar wrap) so replays feel invisible.

---

## 6. BANNED Defaults (Pre-Render Audit)

- Pure `#000000` empty void without deliberate pixel texture/sky context.
- Smooth CSS `box-shadow` glow, `filter: blur()`, smooth alpha gradients, or blurry upscaled raster images (`imageSmoothingEnabled` must stay `false`).
- Hard jarring cuts onto blank/black frames (Frame 0 must open alive).
- Text smaller than `24px @ 1080p` (`scale = 1, tall: true` is the minimum floor for callouts; body `scale = 2`; hooks `scale = 3`), or diagonal leader lines slicing through letters.
- White flash overlays longer than `0.05s` (3 frames @ 60fps) or drawn on top of top-band HUD headlines.
- Missing glyphs silently blanked out (`sync-timeline.mjs` fails build on any unmapped char) or unlabelled schematic/in-transit counters.
- Defaulting unrelated topics to an upright arm/hand silhouette or forcing science motifs onto non-science stories.
- Copyrighted tracks, uncredited CC-BY assets, non-commercial (`NC`) assets in commercial videos, or copied creator handles/voices.
