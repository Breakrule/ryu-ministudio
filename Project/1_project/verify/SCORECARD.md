# Mini Studio Director Scorecard — `1_project`

- **Verdict:** **BLOCKED** (`1 FAIL`, `0 WARN`)
- **Video:** `bldc_fan_cutaway.mp4`
- **Timestamp (UTC):** `2026-12-22T14:41:57.112862+00:00`

| Gate | Status | Detail | Artifact |
| :--- | :---: | :--- | :--- |
| Storyboard Pre-Code Gate | **PASS** | Errors=0, Warns=0 | `storyboard_gate.json` |
| Technical QC (qc_render) | **PASS** | 1080p/CFR/LUFS/contact-sheet passed (bldc_fan_cutaway.mp4) | `qc_report.md` |
| Deep Video QA (qa_video) | **FAIL** | 3 FAIL (hook text, loudness, planned silence), 4 WARN | `report.md` |
| Platform Delivery (ffmpeg-skill) | **PASS** | shorts: 11/11 core specs passed (1080x1920, h264, -13.9 LUFS) | `platform_delivery.json` |
| Audio Telemetry | **PASS** | FFmpeg ebur128: -14.0 LUFS, Peak -0.9 dBFS, silences=1 | `audio_telemetry.txt` |
| Zero-Copyright Asset Firewall | **PASS** | [FIREWALL] 1_project: PASS (FAIL=0, WARN=0) | `—` |
| Green-Dollar Compliance | **PASS** | Audit complete (PASS) | `compliance_report.md` |
| Episode DNA Ledger | **PASS** | Recorded in Project/STUDIO_LEDGER.json (1 total) | `—` |

## Next Step
- Inspect compact `contact_sheet.jpg`, `safe_zone_check.jpg`, and `video_director_qa/hook_sheet.jpg` (avoid opening multi-MB raw `beats_sheet.jpg`/`phone_sheet.jpg` in main chat).
- Run clean-context Independent Critic subagent (`Model: flash` recommended; `>= 8/10` all 9 axes, `0 P0`).
- Record approved episode DNA via `python Tools/director/episode_ledger.py record ...`.
