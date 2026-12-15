---
name: ffmpeg-skill
description: "Edit, cut, join, reframe, speed-ramp, burn captions, overlay graphics, remove silence, normalize loudness (-14 LUFS), and validate platform exports (YouTube, Shorts, Reels, TikTok) via 41 stdlib-only local FFmpeg Python scripts. Use for deterministic video/audio post-processing, contact sheets (look.py), and delivery checks (check.py)."
---

# FFmpeg Skill — Local Post-Processing & Export (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\ffmpeg-skill\SKILL.md` (use root `SKILL.md` directly — all scripts live in `Tools/standalone/ffmpeg-skill/scripts/`).

## Windows Commands
```powershell
# All 41 scripts live under Tools/standalone/ffmpeg-skill/scripts/
python "Tools/standalone/ffmpeg-skill/scripts/probe.py" "Project/<N>_project/<final.mp4>" --json-brief
python "Tools/standalone/ffmpeg-skill/scripts/check.py" "Project/<N>_project/<final.mp4>" --platform youtube-shorts --json-brief
python "Tools/standalone/ffmpeg-skill/scripts/look.py" "Project/<N>_project/<final.mp4>" --tiles 3x2 --output "Project/<N>_project/verify/look_sheet.png"
```

## Mini Studio Rules
- Always write outputs strictly into `Project/<N>_project/` (temp intermediates into `Project/<N>_project/build/`).
- Wrap long transcodes with `python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/ffmpeg.log" -- ...`.
- Target YouTube standard `-14 LUFS`, `<= -1.0 dBTP`, `48000 Hz`, H.264 `yuv420p` BT.709 `+faststart`.
