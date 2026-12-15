# Worked Example — Coffee & Adenosine (Kawaii Biology Archetype)

This folder preserves the repaired biology/kawaii worked example separated out from `render-kit/` so new non-science episodes do not inherit biology bone-stem geometry.

## Fixes Applied vs Original v1 Demo
- **Pixel-Exact Seamless Loop:** Shared `hero-receptor.js` renders the exact same 2-face receptor geometry at `t = 0.0` (`scene-hook`) and `t = 32.0` (`scene-payoff`), smoothly clearing the caffeine molecule before loop return.
- **Single-Source Timeline (`timeline.json`):** Zero hardcoded `DURATION`/`GLOBAL_OFFSET` or hand-typed SFX times; verified by `check_timeline.py` (0 errors, 0 warnings).
- **Typography, Glyphs & Contrast:** `scale = 3` (`88 px` equiv) hook, `drawHudScrim()` dark Bayer band behind top HUD and lower counter so text never collides with beige stems, `#` glyph renders intact in `CUP #3`, `tall: true` (`24 px`) callouts, and `26–29s` / `29–31s` read-time holds fixed (`>= 1.0 + 0.3 × words`).
- **Truth & Honesty:** `FACTS.md` traces the ~5-hour caffeine half-life; rolling counter hides `HRS` until landed (`transitSafe: true`) and holds landed value `>= 1.0s`; `countdownFrom` wired from `timeline.json`.
- **48 kHz Stereo Audio + Pre-Payoff Silence:** `0.70s` silence drop (`25.3–26.0s`) before the `26.0s` verdict flash (`0.05s` below HUD) + `sfx-payoff.wav` peak-aligned on `26.0s`.

## How to Run (Inside a Project Folder — Never Render Inside `SKILL/`)
```powershell
Copy-Item -Recurse "SKILL\pixel-animation-v2\render-kit" "Project\99_project\src"
Copy-Item -Recurse -Force "SKILL\pixel-animation-v2\examples\coffee-adenosine\*" "Project\99_project\src\"
Set-Location "Project\99_project\src"
node engine/sfx-synth.mjs
node scripts/sync-timeline.mjs
```
