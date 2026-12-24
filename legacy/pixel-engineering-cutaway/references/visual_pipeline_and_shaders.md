# Visual Pipeline, Pure-Code Pixel Art Kit & Material Shaders

Render **100% of both the environment AND the hero mechanism purely in code-driven pixel art** on the `270x480` virtual grid using `scripts/pixel_art_kit.py`, upscaled **4x nearest-neighbor** to `1080x1920`. **Never use AI-generated photos or pasted external images.**

## 1. Exact Resolution & Scaling

| Parameter | Value | Verification |
| :--- | :--- | :--- |
| Output Resolution | `1080 x 1920` (9:16 vertical) | Standard Reels / Shorts / TikTok |
| Frame Rate | `60 fps` (30 fps for fast preview) | Crisp snap-zooms & smooth arcade motion |
| Virtual Render Buffer | **`270 x 480`** | Exact 4px stride periodicity |
| Upscale Filter | **4x Nearest-Neighbor** (`INTER_NEAREST` / `gl.NEAREST`) | Razor-sharp 4x4 screen-pixel texels |

## 2. Bundled Pure-Code Pixel Generator (`scripts/pixel_art_kit.py`)

Import `scripts/pixel_art_kit.py` in every topic renderer instead of hand-coding crude flat rectangles:

### Built-In Real-World Material Presets (`MATERIALS`)
- **Metals**: `brushed_steel`, `chrome`, `dark_gunmetal`, `brass`, `wound_copper`, `ferrocerium`
- **Casings & Grips**: `crimson_enamel`, `industrial_yellow`, `cobalt_plastic`, `emerald_cell`, `matte_rubber`
- **Glass, Wood & Energy**: `tinted_glass`, `wood_oak`, `ice_blue`, `plasma_hot`

### Lit 3D/2.5D Primitives (Zero Flat Boxes)
- `draw_beveled_housing(d, x0, y0, x1, y1, mat, alpha, bolts=True, vents=0)` — industrial casings with bevel rims, crevice AO, corner hex bolts, and cooling vents.
- `draw_cylinder_v` / `draw_cylinder_h` — Lambert + Blinn-Phong specular + rim-lit vertical/horizontal cylinders (axles, pistons, motors, fuselages, handles).
- `draw_tapered_cone` — 3D shaded frustums & cones (jet nose cones, conical train wheels, nozzles).
- `draw_gear_wheel` — phase-rotated toothed gears & knurled spark wheels with center axle hubs.
- `draw_coil_spring` — helical compression/extension springs with front/back shading depth.
- `draw_copper_coil` — wound copper motor/electromagnet coils with individual wire-turn grooves + rotating glint.
- `draw_glass_panel` — tinted glass windshields/canopies with diagonal reflection streaks and optional wipers.
- `draw_hex_bolt`, `draw_wood_plank`, `draw_pixel_flame`, `draw_glow_orb` — fasteners, layered wood grain, multi-layer blue-core flames, and glowing LEDs/headlights.

## 3. Architectural Realism Checklist (Anti-Boxy Rule)

Before rendering any real-world machine, decompose its iconic silhouette into layered `pixel_art_kit` sub-assemblies so viewers recognize it in `0.1s`:
- **Vehicles (Trains, Jets, Cars)**: Roof hardware (AC/horns/canopy), split windshields with reflections, tapered nose, livery stripes, headlights/ditch lights, handrails, snowplow/coupler, and perspective tracks/sky.
- **Handheld Tools & Gadgets (Lighters, Nail Guns, Clippers)**: Contoured ergonomic grip, metallic collar/guard with vents, fasteners/screws, visible trigger/lever, hoses/cords, and grounded contact shadow on a workbench.

## 4. Four-Stage Pure-Pixel Compositing Stack (`composite_bayer_outline`)

1. **Camera-Coupled Pixel Environment**: Render a perspective pixel backdrop (workshop, twilight tracks, stratosphere, kitchen, desk) that shifts with camera zoom, pan, and micro-shake.
2. **Lit 3D/2.5D Mechanism + Zoom-Coupled X-Ray Shell**: Smoothly modulate outer casing opacity (`1.0 -> 0.16`) directly from camera zoom—zero hard cuts—and re-bind `ImageDraw.Draw(fg)` after `Image.alpha_composite` before drawing foreground sparks/flames.
3. **4x4 Ordered Bayer Dithering**: Quantize both background and foreground cleanly into crisp pixel clusters across the entire `270x480` frame.
4. **Selective 1px Dark-Ink Contour Outlines**: Stamp a crisp 1px `#0E0E1E` silhouette outline around the mechanism so every part reads cleanly on mobile screens.
