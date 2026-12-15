# Post-Render QC Report — Mengenal Piti Rambang (Sumba, NTT)

- **Build Style:** `papercraft-popup` (2.5D Pop-Up Book Diorama, Three.js r187 WebGL)
- **Scene Engine:** `src/papercraft/scene.js` + `src/papercraft/sumba-actors.js` (`228` pieces, `605` prints, `6` interconnected Sumba zones, `18` articulated 3D paper characters, `11` continuous macro camera shots)
- **Audio Lock:** `assets/voiceover.mp3` (`150.987750s`, 43 verified speech segments) delayed by `+0.500s` into `assets/master_audio.wav` (`154.000000s` exact) with procedural BGM (`bgm_sumba_editorial.wav`) + soft paper-flap/thump SFX (`sfx_track.wav`).
- **Subtitles:** Exact verbatim ElevenLabs Bahasa Indonesia ASS subtitles (`build/subtitles_16x9.ass`, `build/subtitles_9x16.ass`, `WrapStyle: 0`, `Segoe UI` Bold inside translucent warm dark pill box).

## 1. Final MP4 Technical Telemetry (`ffprobe` + `ffmpeg` detectors)

| Deliverable | Resolution | Codec / Profile / PixFmt | Color Tag | FPS (CFR) | Frames | Duration | Size | Audio | Loudness (`loudnorm`) | Black | Freeze | Silence | Probe Err |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Piti_Rambang_Sumba_16x9.mp4` | `1920x1080` | `h264` High / `yuv420p` | `bt709` / `tv` | `30/1` (`avg 30/1`) | `4,620` | `154.000s` | `329.19 MB` | `aac` LC `48kHz` stereo | **`-14.72 LUFS`**, **`-1.25 dBTP`**, `3.30 LU LRA` | `0` | `0` | `0` | `none` |
| `Piti_Rambang_Sumba_9x16.mp4` | `1080x1920` | `h264` High / `yuv420p` | `bt709` / `tv` | `30/1` (`avg 30/1`) | `4,620` | `154.000s` | `273.62 MB` | `aac` LC `48kHz` stereo | **`-14.72 LUFS`**, **`-1.25 dBTP`**, `3.30 LU LRA` | `0` | `0` | `0` | `none` |

- **Color Calibration (`detect_colour`):** Both WebCodecs GPU captures verified as `full-range bt709` (`raw_16x9` mean patch err `0.5`, `raw_9x16` mean patch err `0.458`), calibration patch frame `0` dropped (`select=gte(n,1)`), mapped cleanly to broadcast `bt709` limited (`tv`) range.
- **Faststart & GOP:** Closed GOP `-g 15` (`0.5s`) and `-movflags +faststart` applied on both files.

## 2. Papercraft `measure.py` Keyframe Metrics (v3 `1280x720` scaled to `1600x900`)
- `s03.png` (Golden Bale Musyawarah): **16 PASS, 4 WARN** (`clipPct=0.00%`, `satMean=0.676`, `toothRms=0.0165`, `dofSpread=4.83`, `shadowWarmth=0.564`).
- `s08.png` (Night Balai Hukum): **16 PASS, 4 WARN** (`clipPct=0.01%`, `satMean=0.262`, `cornerCentre=0.57`, `toothRms=0.0131`, `dofSpread=4.39`).
- Note on WARNs (`barePct`, `printDetail`, `localContrast`): expected open plaza floor space around interactive dancing/walking character choreography; visually confirmed clean on both contact sheets.

## 3. Visual Inspection Checklist (Rendered MP4 Contact Sheets)
- **Contact Sheets:** `verify/qc_mp4_16x9_sheet.jpg`, `verify/qc_mp4_9x16_sheet.jpg`
- **Last Frames (`t=153.85s`):** `verify/qc_mp4_16x9_last.jpg`, `verify/qc_mp4_9x16_last.jpg`
- **Frame 0 Check (`9:16`):** Confirmed zero calibration color-patch leak (`build/qc_frames/9x16_frame0.jpg` shows flat folded Sumba pop-up village right before ripple rise at `t=0.05s`).
- [x] **Shot 0 (`0.0–13.5s`):** Kampung Adat *Uma Mbatangu*, glowing windows, walking villagers, `PITI RAMBANG` banner (`7.25s`).
- [x] **Shot 1 (`13.5–24.8s`):** All 4 regency relief cards (`SUMBA BARAT DAYA`, `SUMBA BARAT`, `SUMBA TENGAH`, `SUMBA TIMUR`) + `Piti Rambang` & `Yappa Mawinne` flags legible in both `16:9` and `9:16`.
- [x] **Shot 2 (`24.8–42.5s`):** 6 family clan characters properly elevated on timber veranda (`y=0.78`), bowing & exchanging *mamuli*/*tenun*.
- [x] **Shot 3 (`42.5–50.0s`):** Gori & Pigang sacred altar cleanly framed inside both `16:9` and `9:16`.
- [x] **Shot 4 (`50.0–65.8s`):** Smooth `golden→dusk` lighting + `DES 2019`, `JUN 2020`, `7 SEP 2023` markers + alarmed market crowd.
- [x] **Shot 5 (`65.8–76.6s`):** Stylized Green-Dollar-safe dusk blocking (`ADAT DIBAJAK`), zero physical contact/violence.
- [x] **Shot 6 (`76.6–82.4s`):** Marapu Elder enters golden lantern pool and halts retreating shadows.
- [x] **Shot 7 (`82.4–109.9s`):** 3D Timbangan Keadilan + all 4 law tablets (`UU PERKAWINAN`, `UU HAM 39/1999`, `KUHP · PIDANA`, `PASAL 10 · UU TPKS`) unobstructed by scale pans or columns.
- [x] **Shot 8 (`109.9–121.3s`):** `DEKLARASI SE-SUMBA` 100% unobstructed, flanked cleanly by 4 regional leaders & Komnas Perempuan delegate.
- [x] **Shot 9–10 (`121.3–154.0s`):** Sunrise Bukit Fajar with two *Uma Mbatangu*, colorful *tenun ikat* looms, family *musyawarah*, and empowered young Sumba woman closing frame.
- [x] **Subtitles:** Verbatim Bahasa Indonesia captions verified balanced, legible, and clear of TikTok/Reels/Shorts bottom UI (`MarginV=460` on `9:16`).
- [x] **Overall QC Verdict:** **PASS** (both `16:9` and `9:16` masters verified broadcast-ready).
