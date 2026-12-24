---
name: pixelfx
description: "Browse, customize, export sprite sheets from, or embed 244 MIT-licensed pure-code pixel art VFX and animations (fire, explosions, water, ice, lightning, sci-fi, melee, impacts, projectiles, arcane, holy, shadow, weather, UI popups, pickups, transitions, critters, acted character moves) inside Mini Studio (`pixel-animation-v2`, `engineering-pixel`, `ps1-retro-3d`, or standalone game sprite sheets). Uses `Tools/standalone/pixelfx/` with zero external dependencies and a deterministic HyperFrames `hf-seek` bridge (`hf-bridge.js`)."
---

# pixelfx — 244 Pure-Code Pixel Art VFX & Sprite Engine (Mini Studio Wrapper)

Clean MIT-licensed checkout: `Tools/standalone/pixelfx/` (proprietary upstream `gallery/fonts/PatchPixel-Regular.woff2` permanently removed for Zero-Copyright Asset Firewall compliance).
Full authoring specification: `Tools/standalone/pixelfx/skills/pixelfx/SKILL.md` and `Tools/standalone/pixelfx/docs/AUTHORING.md`.

---

## 1. Search & Preview Any of the 244 Effects

```powershell
# Search by keyword, category, or tag (loop, slash, transition, ui, weather, etc.)
node "Tools/standalone/pixelfx/tools/list.mjs" frost
node "Tools/standalone/pixelfx/tools/list.mjs" transition
node "Tools/standalone/pixelfx/tools/list.mjs" ui

# Render a contact sheet PNG to inspect visually before choosing
node "Tools/standalone/pixelfx/tools/render.mjs" ice/frost-nova
# Custom palette / options preview:
node "Tools/standalone/pixelfx/tools/render.mjs" fire/torch --opts '{"palette":["#102","#215","#43a","#8cf","#fff"]}'
```

*(Keep `Tools/standalone/pixelfx/records/` out of git — it is gitignored. Copy finished assets into `Project/<N>_project/assets/`.)*

---

## 2. Live Drop-In for `pixel-animation-v2` & HyperFrames (`hf-bridge.js`)

All 244 effects have **zero** `Math.random()`, `Date.now()`, `performance.now()`, or `requestAnimationFrame` calls, so they pass HyperFrames lint cleanly. Use `hf-bridge.js` for bit-for-bit deterministic out-of-order `hf-seek` (handles both stateless effects and 120 Hz stateful particle/fluid sims):

1. Stage into a project via:
   ```powershell
   python "Tools/runners/scaffold_project.py" pixel-animation-v2 --vendor gsap,pixelfx
   ```
   *(Copies `src/core/` + `hf-bridge.js` into `Project/<N>_project/assets/vendor/pixelfx/core/` and auto-logs MIT license in `ASSET_MANIFEST.json`. Copy only the specific `src/fx/<cat>/<name>.js` modules your episode uses into `assets/vendor/pixelfx/fx/`.)*

2. Composite directly onto `pixel-animation-v2`'s `360x640` `PixelBuffer` (`fb`):
   ```js
   import { createSeekableFx } from "../../assets/vendor/pixelfx/core/hf-bridge.js";
   import * as frostNova from "../../assets/vendor/pixelfx/fx/ice/frost-nova.js";

   const novaFx = createSeekableFx(frostNova, { x: 180, y: 340, seed: 42 }, { stepHz: 60 });

   // Inside your pure renderFrame(t) function:
   novaFx.blitToPixelBuffer(fb, t - hitStartSec, { lightK: 1.0 });
   ```

3. Or draw onto any HTML5 Canvas2D / Three.js `CanvasTexture` (`drawToCanvas2D`) or pre-bake heavy sims (`bakeFxFrames`).

---

## 3. Export Sprite Sheets for External Engines or Pre-Rendered Overlays

```powershell
# Export transparent PNG sprite sheet + Aseprite-compatible JSON metadata
node "Tools/standalone/pixelfx/tools/render.mjs" ice/frost-nova --sheet
# Copy outputs from Tools/standalone/pixelfx/records/ice/frost-nova/ into Project/<N>_project/assets/sprites/
```

---

## 4. Author a Custom Pixel VFX (Draft -> Render -> Look -> Refine)

1. Read `Tools/standalone/pixelfx/docs/AUTHORING.md`.
2. Scaffold inside a project or test cleanly with `node "Tools/standalone/pixelfx/tools/new.mjs" <category>/<name> [--loop]`.
3. Render (`render.mjs`), open `contact.png`, refine >= 3 rounds, and pass `node "Tools/standalone/pixelfx/tools/check.mjs" <id>` (`0` errors).

---

## 5. Mini Studio Compliance Rules
- **License:** MIT (`Copyright (c) 2026 Patch & Hugo Duprez`; `act.js` MIT `rehan-remade`). Log every staged `pixelfx` module or exported sheet as `MIT` in `Project/<N>_project/assets/ASSET_MANIFEST.json`.
- **Never re-add `gallery/fonts/PatchPixel-Regular.woff2`** (All Rights Reserved — permanently excluded). Use SIL OFL `Tools/vendor/fonts/PixelifySans-700-normal.woff2` or `pixel-font.js` instead.
- **Keep `SKILL/` read-only:** Copy needed `pixelfx` files into `Project/<N>_project/assets/vendor/pixelfx/`, never inside `SKILL/pixel-animation-v2/`.
