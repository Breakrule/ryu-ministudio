# Post-Render QC & Audit Report — Project 2 (v2.1 Master)

## 1. Deliverable Spec (`ffprobe`)
- **File:** `Project/2_project/What_Doomscrolling_Does_To_Your_Brain_9x16.mp4`
- **Container / Flags:** MP4 (`+faststart`, moov atom moved to front), `55.3 MB` (`57,987,310 bytes`)
- **Video Stream:** `h264`, `1080×1920` (9:16), `yuv420p`, constant `60 fps` (`2,880` frames), `48.000s`, `~9.47 Mb/s`
- **Audio Stream:** `aac (LC)`, `48000 Hz`, stereo, `~182 kb/s` (`2,251` frames)
- **Thumbnail:** `Project/2_project/thumbnail_9x16.png` (`1080×1920`, captured directly from `36.60s` VS hero climax)

## 2. Automated Verification Gates

### A. Timeline & HyperFrames Pre-Render Checks
- **`check_timeline.py` (`src/timeline.json`):** `0 error(s), 0 warning(s)`
- **`hyperframes check --json` (`src/hf_9x16`):** `ok: true`, `0` errors, `0` warnings across 6 files, 384 craft samples, overlap pass, and audio probe.

### B. `video-director` `qa_video.py` Gate (`verify/vd_qa_v21/report.md`) — **EXIT CODE `0`**
- **Passed (15/16 checks, 0 FAIL):**
  - `render vs plan`: `1080x1920, 60 fps, 48 s`
  - `frame 0`: `mean 41.4, contrast 40.2`
  - `hook text` (`YOUR BRAIN ON 2 AM SCROLLING` at `0.1 s`): `~116.7 px` (`>= 84`), contrast `18.7:1` (`>= 7:1`)
  - All 6 `term text` checks (`DOPAMINE`, `VARIABLE REWARD`, `AMYGDALA`, `CORTISOL`, `MELATONIN`, `PREFRONTAL CORTEX`): `~87.5 px` (`>= 48`), contrast `12.2:1` to `18.8:1` (`>= 7:1`)
  - `single-frame flashes`: `none`
  - `cuts vs plan`: `max error 0.0 f; missing []; unplanned []` across all 6 planned cuts (`9.0, 20.5, 27.5, 31.5, 36.5, 40.5`)
  - `frozen stretch`: `none` (0 frozen stretches across full 48.0s)
  - `loudness`: `-14.3 LUFS` (target `-14.0 +/- 1`), true peak `-1.2 dBTP` (`<= -1.0`)
  - `loudest moment`: `36.6 s` (`-5.4 dBFS`, `+0.10 s` offset from `36.5 s` hero climax)
  - `silence before peak`: `36.05–36.5 s` below `-30.0 dBFS`
  - `planned silence`: `36.05–36.5 s` peaks at `-54.3 dBFS` (`44.2 dB` under p90)
- **Advisory (1 WARN):**
  - `pops`: 4 small beat-level hits (`[9.333, 12.817, 22.15, 36.55]`).

## 3. Independent Blind Critic Progression (v1 → v2 → v2.1)

| Axis | v1 (Marble/Clone) | v2 (6-World Rebuild) | v2.1 (Fix Pass) | Notes |
|---|---:|---:|---:|---|
| **Hook** | 6/10 | 6/10 | **8/10** | Full 2 AM scrolling premise at `0.00s` (`~116.7 px`, `18.7:1`), X-ray brain by `1.0s`, clock arc by `3.0s`. |
| **Clarity** | 7/10 | 7/10 | **8/10** | Muted one-sentence test passes cleanly; consistent `1.`–`4.` stages; all 6 terms verbatim. |
| **Readability** | 5/10 | 7/10 | **7/10** | All 13 top headlines pass; minor dim unregistered labels (`OFFLINE`, `AMYGDALA`, `SLEEP SIGNAL: LOW`) and bottom UI margin notes. |
| **Motion quality** | 4/10 | 5/10 | **7/10** | Zero flashes, zero freezes, 0.0f cut sync; sub-frame easing curves not verifiable from sheets alone. |
| **Rhythm & variety** | 5/10 | 6/10 | **7/10** | Clean breakout into 6 distinct 16-bit worlds + dramatic silence->climax->warm release arc. |
| **Composition & look** | 5/10 | 7/10 | **7/10** | Zero marble mascots/BG_NODES/HUD chrome; right split slot cleanly scaled; left split cockpit stays heavily dimmed. |
| **Continuity** | 3/10 | 4/10 | **7/10** | All 6 transitions snap at 0.0f error; 5 distinct transition types; minor dark top-band frame on `31.50s` whip-pan. |
| **Truth** | 4/10 | 7/10 | **8/10** | Grounded 100% in `FACTS.md` F1–F5; zero invented metrics; persistent `SCHEMATIC` tags on all 3 gauges. |
| **Sound sync** | 4/10 | 7/10 | **9/10*** | *Measured envelope only (`-14.3 LUFS`, `-1.2 dBTP`, `-54.3 dBFS` silence, `+0.10s` climax peak); audio not heard directly.* |

## 4. Honest Disclosures & Remaining Optional Polish
- **Unverified directly:** Actual auditory mix timbre/balance was measured via FFmpeg/ebur128/RMS envelope, not listened to with ears; human playback check recommended before upload.
- **Asset generation fallback:** Gemini `gemini-nano-banana-3` returned `HTTP 429` (Free Tier quota 0) and `HTTP 503` (server capacity); pivoted cleanly per `PROMPTS.md` to bespoke multi-layer illustrated SVGs rasterized via Playwright and ordered-Bayer quantized via FFmpeg (`verify/v2_worlds_proof.jpg`).
- **Single weakest shot (per blind critic v2.1):** Scene 4 (`31.5s–36.5s`, PFC cockpit) — dark ceiling band during `31.50s` whip-pan, heavily dimmed `OFFLINE` readout at `35.5s–39.5s`, and soft amber windshield haze vs crisp pixel lines.
- **Iteration discipline:** Stopped after one full `video-director` review + fix + re-check cycle (`v2 -> v2.1`), achieving `qa_video.py` exit code `0`.
