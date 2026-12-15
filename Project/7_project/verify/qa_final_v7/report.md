# QA: What_If_Earth_Spun_Faster_Every_5s_9x16.mp4

1080x1920 @ 60.000 fps, 40.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 40 s |
| PASS | frame 0 | mean 42.4, contrast 47.6; still confirm it's a finished composition |
| PASS | hook text | 'EARTH SPINS FASTER EVERY 5 SECONDS' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 18.1:1 (>= 7:1) |
| PASS | term text | 'CENTRIFUGAL FORCE FLOODS THE EQUATOR' at 5.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 17.7:1 (>= 7:1) |
| PASS | term text | 'CORIOLIS EFFECT TEARS SUPERSTORMS' at 10.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 17.9:1 (>= 7:1) |
| PASS | term text | '17X: ORBITAL VELOCITY 0G WEIGHTLESS' at 25.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.5:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [22.6, 28.4, 38.4]: intended hits, or glitches/stray transitions? |
| PASS | cuts vs plan | max error 0.0 f; missing []; unplanned [19.683, 19.7, 19.717, 19.733, 19.75, 19.767, 19.783, 20.083, 20.1, 20.117, 20.133, 20.15, 20.167, 33.617, 33.633, 33.65, 33.667, 33.683, 33.7, 33.717] |
| PASS | loop seam | seam 0.628/255 = 0.82x median step (<=2, or <0.5/255), speed in/out ratio 1.0 (0.5-2) |
| PASS | loudness | -14.3 LUFS (target -14.0 +/-1), true peak -1.5 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 30.05 s (-5.2 dBFS); hero moment at 30.0 s (offset +0.05 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 29.15, 'to': 29.95}] |
| PASS | planned silence | 29.15-29.95 s peaks at -85.6 dBFS, 74.1 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\7_project\verify\qa_final_v7\beats_sheet.jpg, d:\animation\Mini Studio\Project\7_project\verify\qa_final_v7\phone_sheet.jpg, d:\animation\Mini Studio\Project\7_project\verify\qa_final_v7\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
