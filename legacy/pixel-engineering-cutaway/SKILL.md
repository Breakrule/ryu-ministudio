---
name: pixel-engineering-cutaway
description: 'Direct, prototype, synthesize original retro synth-funk music and punchy SFX, and render viral 9:16 (1080x1920 @ 60fps) 100% pure code-driven pixel-art cutaway explainer Shorts/Reels from a 270x480 buffer upscaled 4x nearest-neighbor using the bundled pixel_art_kit.py engine. Delivers realistic real-world machines built purely from lit pixel primitives (beveled housings, tapered cones, geared wheels, coiled springs, wound copper, glass canopies, flames—never AI photos or crude flat boxes) inside ONE continuous zero-cut 3D shot driven purely by punchy snap-ease zoom-ins, zoom-outs, pans, orbits, and impact micro-shakes. Optimized for global no-voiceover retention: 0.0s action hook, zoom-coupled X-ray dissolves, minimal HUD, <=3 word callouts, Before-to-After payoff, macro delight beat, and seamless loops.'
---

# Pixel Engineering Cutaway (Pure-Code Real-World Zero-Cut Edition)

Build high-retention, globally understandable 9:16 (`1080x1920`, 60fps) **100% pure code-driven pixel-art** cutaway explainer Shorts/Reels for everyday technology and mechanisms, rendered on a **`270x480`** virtual pixel buffer and upscaled **4x nearest-neighbor** with zero anti-aliasing.

## When to Use

- The user wants a viral **22–28s** vertical "How does X work?" or "Why does X happen?" everyday-tech cutaway Reel/Short (lighter, vending machine, MiG jet, nail gun, train wheels, microwave, toaster, padlock, car airbag, etc.).
- The user wants **real-world visuals built 100% with code-driven pixel art** (NEVER AI-generated photos/images, and NEVER lazy flat boxes) with **zero hard cuts**, driven purely by **punchy zoom-ins, zoom-outs, pans, and camera moves**.
- The user wants a **no-voiceover, globally readable** viral visual explainer, a runnable `starter.html` interactive prototype, original retro synth-funk BGM + punchy SFX, or an automated Python MP4 render pipeline.

## Core Viral Architecture

1. **100% Pure Code-Driven Pixel Art via `scripts/pixel_art_kit.py` (NEVER Generate AI Images)** (see `references/visual_pipeline_and_shaders.md`):
   - **Never call image-generation tools or paste photos.** Build every exterior, mechanism, and environment 100% procedurally on the `270x480` pixel buffer using `scripts/pixel_art_kit.py`.
   - **Never draw crude flat rectangles.** Assemble real-world industrial forms from lit primitives (`draw_beveled_housing`, `draw_cylinder_v/h`, `draw_tapered_cone`, `draw_gear_wheel`, `draw_coil_spring`, `draw_copper_coil`, `draw_glass_panel`, `draw_hex_bolt`, `draw_wood_plank`, `draw_pixel_flame`, `draw_glow_orb`) with built-in material shaders (`brushed_steel`, `chrome`, `brass`, `wound_copper`, `crimson_enamel`, `industrial_yellow`, `matte_rubber`, `tinted_glass`, `wood_oak`, etc.).
   - Composite every frame through `composite_bayer_outline()` for unified **4x4 ordered Bayer dithering** + crisp **1px dark-ink contour outlines** (`#0E0E1E`).

2. **Strictly Zero Cuts — Punchy Zoom-Ins, Zoom-Outs & Camera Moves Only** (see `references/camera_and_time_dilation.md`):
   - **NO hard cuts, NO jump cuts, NO glitch/static scene switches, NO slide transitions.** The entire video runs as **one unbroken, continuous 3D camera take** from `0.0s` to the seamless loop reset.
   - **Zoom-Coupled X-Ray Dissolve:** Smoothly fade the outer housing into translucent X-ray (`alpha 1.0 -> 0.16` with 1px Fresnel rim) *as the camera punches inward*—flying straight inside the machine without a single cut.
   - **Punchy Snap-Ease Motion & Impact Micro-Shake:** Use `snap_ease()` (`0.28–0.42s` fast travel with subtle overshoot) and `impact_shake()` (`2–4 frame` `1–3px` recoil) from `scripts/pixel_art_kit.py`.

3. **Curiosity Hook (0.0s–1.4s), Dramatic Transformation & One "Delight" Beat** (see `references/camera_and_time_dilation.md`):
   - **Zero idle intros:** Frame `0.0s` starts mid-action with immediate recoil + `impact_slam` SFX.
   - **Unmistakable Before → After Payoff:** Show a vivid physical state change (flint spark → roaring flame; fake slug rejected → real coin `$1.00`; nail sunk flush with sawdust burst; Mach 2.8 sonic boom) and one playful macro beat at `3x` zoom before pulling cleanly back to **exact Frame 0** (`frame_0 == frame_last`).

4. **Minimal Viral HUD & Original Synth-Funk + Zoom/Impact SFX** (see `references/hud_and_callout_system.md` & `references/audio_music_and_sfx.md`):
   - Use `draw_minimal_hud()` for a **compact top-left speed/status pill** + **1–2 plain-English ≤3 word callouts** inside Reels safe margins (keep **85%+ of frame clear**, zero textbook banners).
   - Synthesize 100% original BGM + SFX via `scripts/music_and_sfx.py` (`impact_slam`, `zoom_whoosh`, `tape_stop`, `arcade_bleep`, `snip_click`, `spark_zap`, `level_clear_ding`).

## Workflow

1. **Design the Zero-Cut Camera & Beat Sheet**: Map continuous keyframes (`zoom`, `cam_x`, `cam_y`, `yaw`, `xray`, `slow_pow`) from the `0.0s` hook through zoom-in X-ray reveal, tracking pans, macro delight push-in, and pull-out back to Frame 0.
2. **Build Pure-Pixel Visuals with `scripts/pixel_art_kit.py`**: Import `pixel_art_kit` primitives & material shaders to model authentic real-world silhouettes and phase-integrated internal mechanics (`phase += dt * omega * time_scale`).
3. **Synthesize Original Audio**: Import or run `scripts/music_and_sfx.py` to sync BGM + zoom whooshes, impact slams, mechanical clicks, and climax ding.
4. **Render & Visually QA**: Render `270x480` → 4x nearest-neighbor `1080x1920` MP4 and inspect a 6-panel contact sheet before delivery:
   - **100% Pure Pixel Check**: Zero AI-generated photos, realistic recognizable silhouette (not a boxy rectangle), crisp 4x4 nearest-neighbor pixels (`INTER_NEAREST`).
   - **Zero-Cut & Punchiness Check**: Zero hard cuts, immediate `0.0s` action + micro-shake, snappy zoom-ins/pans/zoom-outs.
   - **HUD & Loop Check**: ≤3 word labels inside safe margins, zero truncation, clear payoff, and `frame_0 == frame_last`.

## Gotchas

- **Never use AI image generation**: Always draw 100% of the subject and environment procedurally with `scripts/pixel_art_kit.py`.
- **Crude flat rectangles ruin realism**: Always layer real architectural details (bevels, bolts, vents, windshields, rails, gears, coils, hoses) using `pixel_art_kit.py` primitives.
- **Re-bind `ImageDraw.Draw(fg)` after `Image.alpha_composite`**: `alpha_composite` returns a new `Image` object—always re-create the draw handle before drawing sparks, flames, or particles on top of translucent shells.
- **Bilinear blur destroys pixel crispness**: Disable smoothing on both `270x480` and the 4x upscale (`INTER_NEAREST` / `image-rendering: pixelated`).
