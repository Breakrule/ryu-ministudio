---
name: iso-cozy-diorama
description: "Cozy Isometric 3D Cutaway Room Dioramas (1080x1920 @ 30fps, 100% offline Three.js r187 OrthographicCamera + 2048x2048 PCFSoftShadowMap). Features procedural wood/plaster/felt/knit/tile CanvasTexture materials, custom GLSL rain-streaked window & glowing monitor shaders, snap-in spring furniture assembly, living steam/rain/warm-lamp halos, 4 modular room presets, 8 procedural 48 kHz WAV SFX, Box3 collision audit, and deterministic Playwright->FFmpeg 9.1 rendering."
---

# Cozy Isometric 3D Cutaway Room Dioramas (`iso-cozy-diorama`)

Flagship vertical `9:16` (`1080×1920 @ 30fps`) miniature architectural diorama studio powered 100% offline by `Tools/vendor/js/three.module.js` (Three.js r187) and SIL OFL fonts (`Tools/vendor/fonts/fonts.css`).

## Visual Pillars
1. **True Orthographic Isometric Cutaway:** `OrthographicCamera` at `45°` azimuth / `~31°` cozy architectural pitch, thick beveled foundation slab, `0.28`-unit cutaway walls with lighter cross-section end caps, and genuinely recessed 4-segment window frames.
2. **Tactile Dead-Matte Craft (`roughness 0.80–0.96`):** Seeded procedural `CanvasTexture` + bump map materials cached once in object space (`engine/iso_materials.js`) — oak wood planks, troweled cream plaster, Scandinavian woven felt rugs, chunky V-stitch knit wool blankets, glazed ceramic tiles, and curated mid-century wall art.
3. **Warm Practical vs. Cool Night Atmosphere:** Crisp `2048×2048` `PCFSoftShadowMap` directional moonlight/sunlight paired with real warm `PointLight` desk lamps, frosted amber globe lamps, hanging *chochin* lanterns, volumetric Fresnel halo cones, animated rain-streaked glass bokeh, and rising deterministic steam wisps.
4. **Satisfying Spring Snap-In Construction:** Every architectural shell and furniture group animates via analytical underdamped spring pop-in (`window.seek(t)`) synced to tactile wood/ceramic/lamp-click procedural WAV foley (`assets/sfx/*.wav`) with zero Box3 floor-furniture collisions (`window.__collisionAudit()`).
5. **Unified `9:16` Safe-Zone Editorial HUD:** Strictly confined to `x: 60..885, y: 250..1500` (`hook >= 86px`, `captions >= 46px`, `>= 7:1` contrast, Frame-0 muted autoplay legibility).

## 4 Modular Room Presets (`engine/iso_rooms.js`)
- **`rainy-coder-loft`** *(default flagship)* — Oak plank studio loft (`14.5 m²`) with large recessed rainy window, mid-century oak desk, ergonomic chair, glowing GLSL code monitor & mechanical keyboard, steaming ceramic coffee mug, articulated warm amber desk lamp + volumetric halo, oak bookshelf with 30+ seeded books, platform bed with chunky knit blanket, nightstand with amber globe lamp, potted monstera, knit floor pouf, framed art & draped warm fairy lights.
- **`midnight-ramen-bar`** — Late-night rain-streaked corner ramen bar (`11.2 m²`) with dark tile floor, tiled hinoki wood counter, steaming cast-iron broth pot, garnished ramen bowls with chopsticks, 3 wooden bar stools, 3 glowing overhead ribbed *chochin* paper lanterns with warm light pools, split indigo *noren* curtain, menu board & corner plant.
- **`sunlit-bookshop`** — Golden-hour reading nook (`16.0 m²`) with warm honey-oak floor, sunlit recessed window with volumetric diagonal sunbeams, twin tall oak bookcases, plush terracotta velvet reading armchair, woven rug, oak side table with steaming teacup, vintage brass floor lamp & sunlit monstera.
- **`tiny-micro-apartment`** — Compact Scandinavian micro-living flat (`9.8 m²`) with birch wood floor, tiled micro-kitchenette & steaming pour-over kettle, compact storage bed with sage knit blanket, rainy city window, mini workstation desk with glowing monitor & warm task lamp, potted monstera & draped fairy lights.

## Package Layout
- `SKILL.md` — Workflow, presets, and compliance rules.
- `references/STYLE_AND_CRAFT.md` — Orthographic math, warm/cool lighting ratios, matte shader rules, spring timing, and safe-zone layout spec.
- `engine/iso_materials.js` — Cached procedural textures & custom GLSL shaders (rain window, monitor code UI, volumetric lamp halo).
- `engine/iso_rooms.js` — 4 modular cutaway room builders + detailed furniture catalog + `Box3` collider registry.
- `engine/iso_engine.js` — Deterministic `window.seek(t)` engine, `OrthographicCamera`, `PCFSoftShadowMap`, HUD & kinetic captions.
- `engine/sfx_synth.py` & `assets/sfx/*.wav` — 8 original copyright-free 48 kHz stereo procedural WAVs (`wood_snap_1`, `wood_snap_2`, `ceramic_clink`, `lamp_click`, `rain_bed`, `steam_hiss`, `soft_pop`, `cozy_chime`).
- `render-kit/` — Offline `index.html`, `storyboard.example.json`, and `timeline.example.json` (`check_timeline.py`-clean).
- `scripts/build_iso.py` — Offline compiler copying engine, Three.js r187, and SIL OFL fonts into `--out-dir`.
- `scripts/render_iso.py` — Playwright WebGL -> FFmpeg 9.1 (`-fps_mode cfr`) Look Proof & MP4 renderer.

## Production Workflow (CLI Commands)
Always run Python with `$env:PYTHONDONTWRITEBYTECODE="1"` so zero `__pycache__` folders enter `SKILL/`.

1. **Pre-Code Gate & Timeline Validation:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   python "Tools/director/episode_ledger.py" check "Project/<N>_project"
   python "Tools/director/storyboard_gate.py" "Project/<N>_project" --animatic "Project/<N>_project/verify/animatic.html"
   ```
2. **Optional: Regenerate Procedural SFX into Project Assets:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/iso-cozy-diorama/engine/sfx_synth.py" `
     --out-dir "Project/<N>_project/assets/sfx"
   ```
   *(Pair with `Tools/pipeline/audio/score_router.py` for lofi/cozy BGM, optional `vo_pipeline.py` for narration + `words.json`, and `master_audio.py` for `-14 LUFS` mastering.)*
3. **Compile Self-Contained Offline Web Stage:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/iso-cozy-diorama/scripts/build_iso.py" `
     --storyboard "Project/<N>_project/src/storyboard.json" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --out-dir "Project/<N>_project/build/iso_web"
   ```
   *(Add `--preset midnight-ramen-bar` | `sunlit-bookshop` | `tiny-micro-apartment` to switch rooms directly.)*
4. **Stage A — Look Proof Stills (4 Full-Res 1080×1920 PNGs + Collision Audit):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/iso-cozy-diorama/scripts/render_iso.py" `
     --web-dir "Project/<N>_project/build/iso_web" `
     --stills-only --fail-on-collision `
     --out "Project/<N>_project/verify/look_proof"
   ```
5. **Stage B — Final 30fps MP4 Render & Unified Director Gate:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/iso-cozy-diorama/scripts/render_iso.py" `
     --web-dir "Project/<N>_project/build/iso_web" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --fps 30 --fail-on-collision `
     --out "Project/<N>_project/final.mp4"
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```

## Green-Dollar & YPP Compliance Rules
- **100% Original & Offline Assets:** Zero external CDN calls, zero ripped Blender renders, zero commercial proprietary fonts, and zero third-party brand logos on monitors, mugs, posters, or copy.
- **Anti-Repetitive YPP Hygiene:** Rotate across the 4 room presets (`rainy-coder-loft`, `midnight-ramen-bar`, `sunlit-bookshop`, `tiny-micro-apartment`), vary architectural palettes, assembly choreography, BGM keys/tempos, and narrative hooks (`>= 6/9` unique DNA dimensions via `episode_ledger.py`), and declare YouTube Altered/Synthetic Content disclosure in `publish.md`.
- **Whole-Package Clean Framing:** Keep titles, thumbnails, captions, and HUD copy calm, positive, and free of prohibited dark/violent buzzwords across the entire episode (`0:00–0:15` Clean Zone and beyond).
