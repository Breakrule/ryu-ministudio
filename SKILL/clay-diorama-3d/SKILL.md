---
name: clay-diorama-3d
description: "Tactile miniature stop-motion clay & cel-shaded 3D storytelling studio (24 fps camera / 12 fps on-twos character motion, offline Three.js r187). Includes multi-shot compiler (build_clay.py), deterministic Playwright->FFmpeg renderer (render_clay.py), lip-sync visemes, blinking, 6 eyebrow moods, waypoint walk-cycles, indoor+outdoor sets, Box3 collision audit, seeded crowd, and earshot clay/wood foley."
---

# Stop-Motion Clay Diorama 3D (`clay-diorama-3d`)

Tactile miniature multi-shot 3D film engine (`9:16` `1080x1920` or `16:9` `1920x1080` @ **`24 fps`**) powered 100% offline by `Tools/vendor/js/three.module.js`, `Tools/director/three_polish_kit.js`, `Tools/director/interactive_overlays.js`, and `Tools/upgrades/modern_props_and_cast.js`.

## Visual Signature (Anti-AI-Slop Handmade Craft)
- **Animate on Twos (`12 fps` characters / `24 fps` camera):** Characters & vehicles step cleanly on `12 fps` while the `DirectorCameraRig` glides smoothly at `24 fps`.
- **Expressive Character Acting:** Talking mouth visemes synced to `words.json`, deterministic blinking eyelids, 6 eyebrow emotion presets (`neutral`, `curious`, `angry`, `sad`, `surprised`, `happy`), and distance-locked waypoint walking (zero moonwalking).
- **Modular Indoor + Outdoor Diorama Sets:** Switch seamlessly per shot between `outdoor` (asphalt, sidewalk, illuminated clay townhouses, park bench, streetlamp, wheeled sedan, seeded crowd) and `indoor` (wood floor, plaster walls, sky window, woven rug, glowing laptop desk, clay desk lamp, potted plant).
- **Dead-Matte Clay + Real Shadows + Collision Audit:** `2048×2048` `PCFSoftShadowMap`, matte procedural clay textures (`roughness >= 0.88`), grounded contact shadows, and `window.__collisionAudit()` enforced at render time.

## Production Workflow
1. **Pre-Code Gate:** Run `episode_ledger.py check` + `python Tools/director/storyboard_gate.py Project/<N>_project --animatic Project/<N>_project/verify/animatic.html`.
2. **Audio:** Generate VO (`vo_pipeline.py`), music (`score_router.py`), and clay/wood foley (`earshot make`), then master to `-14 LUFS` via `master_audio.py`.
3. **Compile Multi-Shot Web Stage:**
   ```powershell
   python "SKILL/clay-diorama-3d/scripts/build_clay.py" `
     --storyboard "Project/<N>_project/src/clay_storyboard.json" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --out-dir "Project/<N>_project/build/clay_web"
   ```
4. **Look Proof Stills (Stage A):**
   ```powershell
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/clay-diorama-3d/scripts/render_clay.py" `
     --web-dir "Project/<N>_project/build/clay_web" --stills-only --fail-on-collision `
     --out "Project/<N>_project/verify/look_proof"
   ```
5. **Final Render & Unified Gate (Stage B):**
   ```powershell
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/clay-diorama-3d/scripts/render_clay.py" `
     --web-dir "Project/<N>_project/build/clay_web" `
     --audio "Project/<N>_project/assets/mix.wav" --fail-on-collision `
     --out "Project/<N>_project/final.mp4"
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
