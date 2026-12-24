---
name: ps1-retro-3d
description: "5th-Gen retro low-poly 3D atmospheric mystery & liminal storytelling studio (1080x1920 @ 30fps, offline Three.js r187). Authentic low-res 270x480 NearestFilter render target, clip-space vertex-snap wobble shader, 15-bit RGB555 ordered 4x4 Bayer color dithering, dense exponential distance fog, CRT scanlines, 3 modular environments (night-gas-station, foggy-corridor, lighthouse-dock), retro RPG typewriter dialogue boxes, binary choice cliffhangers, and bitcrushed procedural SFX."
---

# 5th-Gen Retro Low-Poly 3D Mystery (`ps1-retro-3d`)

Atmospheric late-90s 5th-generation console 3D storytelling engine (`9:16` `1080x1920 @ 30fps`) powered 100% offline by `Tools/vendor/js/three.module.js`, `Tools/vendor/fonts/`, and Playwright Chromium -> FFmpeg 9.1 (`-fps_mode cfr`).

## Visual Signature (Hardware Constraints as Atmosphere)
- **Authentic Low-Res Pipeline (`engine/ps1_shaders.js`):** Renders 3D geometry into a `270x480` `WebGLRenderTarget` (`NearestFilter`) upscaled `4x` nearest-neighbor to `1080x1920`, paired with a clip-space vertex-grid snap patch (`onBeforeCompile`) for genuine retro polygon wobble.
- **15-Bit RGB555 Bayer Dither & CRT Post-Pass:** Quantizes volumetric sodium-vapor light cones and dense exponential distance fog through a `4x4` ordered Bayer matrix with subtle horizontal CRT scanlines and corner vignette.
- **3 Modular Low-Poly Environments (`engine/ps1_scenes.js`):**
  1. `night-gas-station` — Lonely 24H service awning, flickering sodium-vapor light cones, fuel island, brick kiosk, payphone, misty pine edge, distant fog silhouette (`cam_wide`, `cam_payphone`, `cam_kiosk`, `cam_cctv`).
  2. `foggy-corridor` — Receding concrete security hallway, flickering fluorescent ceiling tubes, numbered steel doors, overhead CCTV angle (`cam_hall`, `cam_door`, `cam_junction`, `cam_overhead`).
  3. `lighthouse-dock` — Misty timber pier, rotating warm beacon sweep, stone lighthouse tower, dark rippling low-poly harbor water (`cam_pier`, `cam_lantern`, `cam_beacon`, `cam_harbor`).
- **Crisp Retro HUD & Binary Cliffhangers (`engine/ps1_engine.js`):** Fixed-camera `[REC | CAM XX // HH:MM:SS]` badge, beveled 1998 RPG typewriter dialogue box with blinking prompt, and interactive binary choice card (`A` vs `B`) clamped strictly inside the unified `9:16` safe zone (`x: 60..885, y: 250..1500`) verified by `window.__safeZoneAudit()`.
- **Bitcrushed Procedural SFX (`engine/sfx_synth.py` -> `assets/sfx/`):** 8 original 48 kHz stereo WAVs (`ambient_hum`, `text_blip`, `footstep_concrete`, `fluorescent_buzz`, `cam_static_cut`, `door_latch`, `low_drone_hit`, `choice_chime`).

## Green-Dollar & Zero-Trademark Rules (Mandatory)
- **Clean Atmospheric Mystery Only:** Frame stories around liminal night-shift oddities, unexplained radio/payphone signals, locked-room puzzles, urban folklore, and sci-fi anomalies. **Never** include gore, blood, graphic violence, or dark buzzwords (`murder`, `suicide`, `corpse`, `blood`, `gore`) in titles, thumbnails, captions, or `0:00–0:15`.
- **Zero Third-Party Trademarks:** Never put `"PlayStation"`, `"PS1"`, `"Silent Hill"`, or living creator/game brand names in public titles, descriptions, tags, or visuals; describe publicly as `"Retro 90s 3D Mystery"` or `"Low-Poly Night Shift"`.

## Production Workflow
1. **Pre-Code Gate:** Run `episode_ledger.py check` + `python "Tools/director/storyboard_gate.py" "Project/<N>_project" --animatic "Project/<N>_project/verify/animatic.html"`.
2. **Audio:** Generate VO (`vo_pipeline.py`), dark ambient/tension BGM (`compose_bgm.py --genre tension_pulse` or `cinematic_ambient`), and combine bundled `assets/sfx/*.wav` (or `earshot`) into `-14.0 LUFS` via `master_audio.py`.
3. **Compile Offline Web Stage:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   python "SKILL/ps1-retro-3d/scripts/build_ps1.py" `
     --storyboard "Project/<N>_project/src/storyboard.json" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --out-dir "Project/<N>_project/build/ps1_web"
   ```
   *(Optional: `--preset night-gas-station | foggy-corridor | lighthouse-dock`)*
4. **Look Proof Stills (Stage A):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/ps1-retro-3d/scripts/render_ps1.py" `
     --web-dir "Project/<N>_project/build/ps1_web" --stills-only `
     --out "Project/<N>_project/verify/look_proof"
   ```
5. **Final Render & Unified Gate (Stage B):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "Tools/runtimes/playwright/pw_python.cmd" "SKILL/ps1-retro-3d/scripts/render_ps1.py" `
     --web-dir "Project/<N>_project/build/ps1_web" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --out "Project/<N>_project/final.mp4"
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
