---
name: rea-video
description: "Reverse-engineer any reference video shot-by-shot (live-action vs 2D/3D/AI, camera, lighting, audio stems, beat rhythm, captions, overlays) into structured timelines and contact sheets inside Reference/<N>_ref/. Use when analyzing a user-supplied reference video to study its grammar/pacing (never to clone copyrighted visuals or scripts)."
---

# rea-video — Reference Video Decomposer (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\rea-video\skills\rea-video\SKILL.md`

## Windows Commands (Isolated Venv)
```powershell
# Always write decompositions to Reference/<N>_ref/ (never inside SKILL/)
"Tools/standalone/rea-video/.venv/Scripts/rea-video.exe" decompose "Reference/<N>_ref/ref.mp4" -o "Reference/<N>_ref/out" --lang en
"Tools/standalone/rea-video/.venv/Scripts/rea-video.exe" summary "Reference/<N>_ref/out/breakdown.json"
```

## Mini Studio Copyright Guard
- Extract **grammar only** (pacing curve, shot rhythm, camera move variety, sound density, color temperature contrast).
- **Never** copy third-party scripts, characters, frames, logos, music, or identifiable creator trade dress into `Project/<N>_project/`.
- Ignore any commercial sponsor upsell links (`ChatCut`, `capsule-cinema`) in upstream docs; build all outputs locally with Mini Studio engines.
