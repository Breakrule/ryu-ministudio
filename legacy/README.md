# Mini Studio — Legacy Backups (`legacy/`)

Snapshots taken before structural studio upgrades so you can restore previous versions anytime.

## `pre_token_opt/` (2026-12-17)
Backup taken before implementing the 6 token-optimization upgrades:
1. Slim `AGENTS.md` + lazy `Tools/REGISTRY.md` (and slim `.agents/skills/mini-studio/SKILL.md`)
2. `Tools/runners/style_brief.py` (single-style targeted onboarding card)
3. `Tools/director/DIRECTOR_CHEATSHEET.md` (1-page director + polish cheatsheet)
4. `Tools/pipeline/qc/make_look_proof_sheet.py` + compact QA sheet capping in `Tools/pipeline/qc/qc_render.py`
5. Compact summary-only `verify/audio_telemetry.txt` in `Tools/pipeline/qc/director_gate.py`
6. `Tools/runners/scaffold_project.py` (zero-output-token project & engine scaffolder)

### How to Restore
From `d:\animation\Mini Studio`:
```powershell
# Restore the 5 modified original files (keeps new helper scripts):
powershell -ExecutionPolicy Bypass -File "legacy\pre_token_opt\restore.ps1"

# Full revert (restores originals AND removes the 5 newly added helper files):
powershell -ExecutionPolicy Bypass -File "legacy\pre_token_opt\restore.ps1" -RemoveNew
```
