# Style Specification — Engineering Pixel (`STYLE.md`)

Directed studio visual grammar for the original **`engineering-pixel` ("Pixel-CAD / Tactile Schematic")** style.

---

## 1. Anti-Flatness Law: The 8 Mandatory Craft Techniques

Basic un-shadowed 3-tone cel shading on primitive boxes looks flat and amateur. Every `engineering-pixel` episode MUST deploy these 8 techniques (all built into `engine/pixel-toon-pipeline.js` and `engine/mechanical-primitives.js`):

1. **Real Cast Shadows (`1024×1024` Orthographic Shadow Map):** Every exterior hero shot must sit on a grounded studio floor/workbench catching real Bayer-dithered shadows, and internal assemblies must self-shadow across gears and housings.
2. **8-Tap Screen-Space Depth-Crevice Ambient Occlusion (`uAOStrength: 0.72`):** Darkens deep gear roots, coil gaps, bearing cavities, and fastener recesses with cool indigo-tinted Bayer AO.
3. **4-Stop Hue-Shifted Cel Ramps:** Shadows ALWAYS shift hue toward rich cool cobalt/indigo (`deepShadowColor`, `shadowColor`) while highlights shift warm ivory/amber (`highlightColor`) — NEVER dull gray multiplication.
4. **Dual-Temperature Studio Lighting + Metallic Horizon Band:** Warm directional key light + cool opposite fill bounce + cyan/warm rim kicker (`uRimStrength: 0.55–0.65`) + secondary metallic reflection band (`metallic: 0.65–0.95`) on steel, chrome, brass, and copper.
5. **Procedural Micro-Surface Textures (`surfacePattern`):** Never leave large surfaces smooth/empty:
   - `1`: Machined lathe striations on steel/brass gears and shafts
   - `2`: Diamond rubber knurling on tool grips and collars
   - `3`: Parallel wire striations on wound copper motor coils
   - `4`: Layered timber grain on workshop benches
6. **Selective Depth-Weighted Outlines + 1-vpx Bevel Edge Catch:** Outer silhouettes get bold `#0B0E1E` dark ink (`tDepth`); inner mechanical creases get softer color-tinted ink (`tNormal`); upward-facing beveled corners get a crisp `1-vpx` bright edge catch (`uBevelHighlight: 0.28`).
7. **Sculpted Chamfered Geometry + Mechanical Micro-Details:** Never use raw un-beveled cubes for housings or grips. Use `createChamferedProfileGeometry`, recessed vent louvers, hex seam screws, glowing LED charge pips, and visible ball bearings (`createBallBearingGroup`).
8. **Directed Studio Cyclorama Stage:** Behind cutaway views, `PixelToonComposer` paints a 3-band Bayer-dithered radial spotlight vignette (`#243263` -> `#131936` -> `#080B1A`) with faint `24-vpx` drafting cross-grid ticks, subtle atmospheric depth fog (`uFogNear/Far`), and slowly drifting ambient dust motes.

---

## 2. Glowing Scanner Cutaway & Holographic Fresnel X-Ray

- Exterior-to-interior reveals use complementary world-space clip planes (`uClipOffset`) on the solid shell and `createFresnelXRayMaterial` shell.
- The active cut plane emits a luminous cyan scanner edge (`clipDist > -0.11`) that feeds smooth post-pixelation additive bloom.
- Keep `xrayShellMat` crisp and holographic (`coreAlpha: 0.07`, `rimPower: 2.85`, `rimIntensity: 1.08`) so internal gears and coils remain razor-sharp behind the ghosted casing.

---

## 3. Original Safe-Zone Composition (`360×640` Virtual Grid)

Unlike top-heavy social templates, `engineering-pixel` uses an **open-stage editorial layout**:

- **Top-Left Corner Stamp:** `x = 18..112, y = 40..58` (`LIVE 1:1` / `TIME 1/1024`) + micro brand tag (`y = 62`).
- **Top-Right Corner Telemetry Brackets:** `x = 216..342, y = 40..69` (dual live metrics inside `[ ]` brackets).
- **Center 3D Cinema Stage:** **`y = 78..474`** (unobstructed 72% vertical showcase window!). Aim camera `target.y` slightly below the mechanical centerline (`-0.35` to `-1.45`) so the hero sits cleanly balanced in the upper-middle sweet spot.
- **3D Crosshair Callouts:** Clamped inside `x = 18..342, y = 92..462` (never colliding with top corners or lower card).
- **Lower-Third Editorial Blueprint Card:** `x = 18..342, y = 492..554` (safely above 9:16 bottom platform chrome, holding chapter fraction, headline, insight, and 4-segment progress track).

---

## 4. BANNED Flat / Derivative Defaults

- **NEVER** replicate `@ENGINEEREDWITHIN1`'s top-stacked 3-box bar + cream riveted headline box or `"HOW DOES A X WORK? / TOO FAST TO SEE / ① WHAT SPINS IT?"` copy formula.
- **NEVER** render flat un-shadowed scenes floating in a solid black void.
- **NEVER** build exterior housings from plain un-beveled boxes without vents, bolts, or surface patterns.
- **NEVER** let cast shadows turn critical glowing/copper interior focal parts muddy black — disable `receiveShadow` or add warm bounce on deep cavity coils so internal focal mechanics gleam.
