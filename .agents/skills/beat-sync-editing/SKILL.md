---
name: beat-sync-editing
description: "Sync animation cuts, camera punches, speed ramps, match cuts, J-cuts, and L-cuts to music BPM, bars, and onset peaks. Includes librosa beat/onset JSON extractor (detect_beats.py). Use when cutting to music, fixing flat pacing, shaping Establish->Develop->Climax->Resolve tension arcs, or converting BPM grids into exact frame numbers."
---

# Beat-Sync Editing (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\beat-sync-editing\SKILL.md` and `Tools/standalone/beat-sync-editing/references/editing-techniques.md`.

> Note: Upstream cross-references to `motion-art-direction` and `animation-principles` map locally to `Tools/director/CRAFT_POLISH_SPEC.md` and `Tools/standalone/video-director/video-director/references/craft.md`.

## Windows Beat Detection Command
```powershell
"Tools/standalone/earshot/.venv/Scripts/python.exe" "Tools/standalone/beat-sync-editing/scripts/detect_beats.py" "Project/<N>_project/assets/bgm.wav" --fps 30 --output "Project/<N>_project/src/beats.json"
```

## Mini Studio Rules
- Always save `beats.json` inside `Project/<N>_project/src/` (or `build/`).
- Cut on phrases (2/4/8 beats), land the single hero visual on the musical drop after a `>=0.4s` silence/breath, and vary average shot length across Establish -> Develop -> Climax -> Resolve.
