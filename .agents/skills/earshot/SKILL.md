---
name: earshot
description: "Synthesize realistic foley, everyday SFX, ambience beds, UI sounds, and motion-design accents from words (922 learned public-domain designs + 252 film bank sounds), and objectively listen/measure audio sync, loudness, realness, and mix balance via CPU-only CLI. Use after package-native SFX synths and before Tools/pipeline/sfx/."
---

# Earshot — Procedural Foley & Audio Listening (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\earshot\skills\earshot\SKILL.md`

## Windows Commands (Isolated Venv)
```powershell
# Generate a foley/SFX asset into Project/<N>_project/assets/sfx/
"Tools/standalone/earshot/.venv/Scripts/earshot.exe" make "a wooden drawer closing" -o "Project/<N>_project/assets/sfx/drawer_close.wav"

# Listen / audit a soundtrack or rendered video
"Tools/standalone/earshot/.venv/Scripts/python.exe" -m earshot timeline "Project/<N>_project/<final.mp4>"
"Tools/standalone/earshot/.venv/Scripts/python.exe" -m earshot critique "Project/<N>_project/assets/mix.wav" --video "Project/<N>_project/<final.mp4>"
"Tools/standalone/earshot/.venv/Scripts/python.exe" -m earshot realness "Project/<N>_project/assets/sfx/"
```

## Mini Studio Routing Rules
- Check `AGENTS.md` §5 first: **do NOT use** `earshot` to override `papercraft`'s `paper-sound.js` seeded paper foley.
- Package-native SFX synths take precedence when present; use `earshot` to fill missing foley/ambience and to objectively audit audio mixes.
- Log all generated SFX as `ORIGINAL_PROCEDURAL` in `Project/<N>_project/assets/ASSET_MANIFEST.json`.
