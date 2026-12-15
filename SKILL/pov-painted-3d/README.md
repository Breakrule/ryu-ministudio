# POV Painted 3D — Quickstart Guide

A self-contained Three.js studio kit for **1-of-1 First-Person POV Painted-3D Animated Shorts** (`1080×1920`, `9:16`, `30 fps`).

## Prerequisites
- **Node.js 20+** (uses built-in `WebSocket` — **zero `npm install` required**)
- **Google Chrome** or **Microsoft Edge** (used in headless WebGL mode for frame-accurate rendering)
- **FFmpeg + FFprobe** on `PATH`
- **Python 3.10+** with `numpy` (for procedural SFX synthesis, audio mastering, and quantitative style checks)

## Quick Commands

### 1. Create a New Episode
```bash
python "SKILL/pov-painted-3d/scripts/new_episode.py" "Project/1_project/src/episode" --title "Night Shift"
```

### 2. Live Interactive Browser Preview (with Scrubber & Still Capture)
```bash
node "SKILL/pov-painted-3d/scripts/preview.mjs" "Project/1_project/src/episode"
```
Open the printed `http://127.0.0.1:<port>` URL to scrub frame-by-frame, inspect lighting moods, and test camera motion in real time.

### 3. Render Keyframe Stills
```bash
node "SKILL/pov-painted-3d/scripts/render.mjs" stills "Project/1_project/src/episode" --at 1.5,5.5,9.5,13.5,17.0 --out "Project/1_project/verify/stills"
```

### 4. Generate Procedural Suspense SFX & Mix Audio (`-14.5 LUFS`)
```bash
python "SKILL/pov-painted-3d/scripts/sfx_synth.py" "Project/1_project/assets/sfx"
python "SKILL/pov-painted-3d/scripts/mix_audio.py" "Project/1_project/src/episode/timeline.json" --assets "Project/1_project/assets" --out "Project/1_project/assets/master_audio.wav"
```

### 5. Render Draft or Final 1080×1920 @ 30fps MP4
```bash
# Fast 540x960 draft
node "SKILL/pov-painted-3d/scripts/render.mjs" video "Project/1_project/src/episode" --out "Project/1_project/build/draft.mp4" --width 540 --height 960 --fps 30 --audio "Project/1_project/assets/master_audio.wav"

# Final 1080x1920 delivery MP4
node "SKILL/pov-painted-3d/scripts/render.mjs" video "Project/1_project/src/episode" --out "Project/1_project/final.mp4" --width 1080 --height 1920 --fps 30 --audio "Project/1_project/assets/master_audio.wav"
```

### 6. Run Quantitative Style & Loudness QA
```bash
python "SKILL/pov-painted-3d/scripts/check_pov.py" --video "Project/1_project/final.mp4" --stills "Project/1_project/verify/stills" --out "Project/1_project/verify"
```
