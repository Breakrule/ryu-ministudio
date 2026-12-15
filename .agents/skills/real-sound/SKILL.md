---
name: real-sound
description: "Build realistic, copyright-audited soundtracks for animations from verified CC0/CC-BY recordings (Freesound/Mixkit/Openverse) with bar-aligned music editing (arrange.py), deterministic cue-frame mixing (mix.py), license auditing (audit.py), auto-credits (credits.py), and 5-lens audio QA/critique. Use whenever an animation needs real licensed audio, bar-locked music edits, or audio license verification."
---

# Real Sound — Licensed Soundtrack & Audio QA (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\earshot\skills\real-sound\SKILL.md`

Set `{{PY}}` = `"d:\animation\Mini Studio\Tools\standalone\earshot\.venv\Scripts\python.exe"` and `<skill>` = `"d:\animation\Mini Studio\Tools\standalone\earshot\skills\real-sound"`.

## Key Windows Commands
```powershell
$PY = "d:\animation\Mini Studio\Tools\standalone\earshot\.venv\Scripts\python.exe"
$RS = "d:\animation\Mini Studio\Tools\standalone\earshot\skills\real-sound"

# License audit (only CC0, PDM, CC-BY 2.0-4.0, Mixkit/Pixabay free allowed; NC/ND/SA blocked)
& $PY -I "$RS\scripts\audit.py" --root "Project/<N>_project" --report "Project/<N>_project/verify/audio_audit.json"

# Bar-aligned music arrangement to film BPM & arc
& $PY -I "$RS\scripts\arrange.py" "Project/<N>_project/assets/bgm.wav" --film-bpm 120 --arc "Project/<N>_project/src/arc.json" --out "Project/<N>_project/build/arrange.json"

# Deterministic cue-locked mix + QA + Credits
& $PY -I "$RS\scripts\mix.py" --root "Project/<N>_project" --design "Project/<N>_project/src/sounddesign.json" --cues "Project/<N>_project/src/cues.json"
& $PY -I "$RS\scripts\qa.py" --layers --listen --video "Project/<N>_project/<final.mp4>"
& $PY -I "$RS\scripts\credits.py" --root "Project/<N>_project" --design "Project/<N>_project/src/sounddesign.json" --audit "Project/<N>_project/assets/manifests/audit.json"
```

## Mini Studio Rules
- Respect `AGENTS.md` §5: never download internet audio for `konten-animasi` or `papercraft`.
- Mirror all sourced recordings into `Project/<N>_project/assets/ASSET_MANIFEST.json` and paste generated CC-BY credits into `Project/<N>_project/publish.md`.
