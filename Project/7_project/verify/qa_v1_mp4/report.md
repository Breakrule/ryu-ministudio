# QA: What_If_Earth_Spun_Faster_Every_5s_9x16.mp4

1080x1920 @ 60.000 fps, 40.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 40 s |
| PASS | frame 0 | mean 39.1, contrast 43.1; still confirm it's a finished composition |
| PASS | hook text | 'EARTH SPINS FASTER EVERY 5 SECONDS' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 18.3:1 (>= 7:1) |
| PASS | term text | 'CENTRIFUGAL FORCE FLOODS THE EQUATOR' at 5.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 17.7:1 (>= 7:1) |
| PASS | term text | 'CORIOLIS EFFECT TEARS SUPERSTORMS' at 10.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.0:1 (>= 7:1) |
| PASS | term text | '17X = ORBITAL VELOCITY: 0G WEIGHTLESSNES' at 25.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 17.7:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [4.9, 28.6, 28.667, 28.717, 36.8]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [5.0, 10.0, 15.0, 19.833, 20.033, 20.05, 20.067, 20.083, 25.0, 30.0, 30.017, 30.033, 30.05, 33.6, 36.367, 36.383, 36.4] |
| WARN | frozen stretch | 0.0-4.17 s (4.17 s): designed hold or dead air? |
| WARN | frozen stretch | 37.77-40.0 s (2.23 s): final hold |
| PASS | loop seam | seam 0.417/255 = 0.79x median step (<=2, or <0.5/255), speed in/out ratio 0.86 (0.5-2) |
| PASS | loudness | -14.2 LUFS (target -14.0 +/-1), true peak -1.1 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 30.05 s (-4.7 dBFS); hero moment at 30.0 s (offset +0.05 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 29.15, 'to': 29.95}] |
| PASS | planned silence | 29.15-29.95 s peaks at -83.5 dBFS, 72.0 dB under p90 (needs < -30.0 dBFS) |

Sheets: Project\7_project\verify\qa_v1_mp4\beats_sheet.jpg, Project\7_project\verify\qa_v1_mp4\phone_sheet.jpg, Project\7_project\verify\qa_v1_mp4\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
