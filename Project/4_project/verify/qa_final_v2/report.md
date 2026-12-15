# QA: billboard_evolution.mp4

1080x1920 @ 60.000 fps, 32.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 32 s |
| PASS | frame 0 | mean 113.7, contrast 58.9; still confirm it's a finished composition |
| PASS | hook text | 'BIGGER BILLBOARD SMALLER PROMISES' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 17.3:1 (>= 7:1) |
| PASS | term text | 'BILLBOARD LEVELS UP, PROMISES GO MICRO!' at 4.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.2:1 (>= 7:1) |
| PASS | term text | 'BILLBOARD EVOLUTION BY THE NUMBERS' at 12.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.7:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [8.217, 11.25, 12.0, 20.0]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [1.5, 1.517, 1.533, 1.55, 1.567, 4.0, 4.017, 4.033, 4.05, 4.067, 4.1, 8.0, 8.017, 8.033, 8.05, 8.067, 16.0, 16.017, 20.067, 20.083, 20.1, 20.117, 20.133, 20.15, 20.217, 22.0, 22.017, 22.033, 22.05, 22.067, 22.083, 22.1, 22.117, 22.133, 22.15, 22.167, 22.183, 22.2, 26.0, 29.333, 29.35] |
| PASS | loop seam | seam 0.525/255 = 1.83x median step (<=2, or <0.5/255), speed in/out ratio 0.64 (0.5-2) |
| PASS | loudness | -14.2 LUFS (target -14.0 +/-1), true peak -1.2 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 22.0 s (-4.7 dBFS); hero moment at 22.0 s (offset +0.00 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 21.3, 'to': 21.95}] |
| PASS | planned silence | 21.3-21.94 s peaks at -78.4 dBFS, 68.4 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\4_project\verify\qa_final_v2\beats_sheet.jpg, d:\animation\Mini Studio\Project\4_project\verify\qa_final_v2\phone_sheet.jpg, d:\animation\Mini Studio\Project\4_project\verify\qa_final_v2\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
