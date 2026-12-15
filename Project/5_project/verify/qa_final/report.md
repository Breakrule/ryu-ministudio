# QA: catching_fridge_light.mp4

1080x1920 @ 60.000 fps, 30.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 30 s |
| PASS | frame 0 | mean 88.9, contrast 78.3; still confirm it's a finished composition |
| PASS | hook text | 'EVERY KID TRIED TO CATCH THIS' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 18.7:1 (>= 7:1) |
| PASS | term text | 'CLOSING THE DOOR TO CATCH THE FRIDGE LIG' at 3.85 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.5:1 (>= 7:1) |
| PASS | term text | 'THE TRICK? A HIDDEN DOOR SWITCH INSIDE!' at 10.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.4:1 (>= 7:1) |
| PASS | term text | 'PRESS THE SECRET BUTTON WIDE OPEN: CAUGH' at 20.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.9:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [2.383, 3.75, 4.7, 5.083, 5.417, 10.0, 14.383, 27.15]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [6.917, 7.5, 7.517, 8.6, 16.25, 18.133, 18.217, 18.233, 18.25, 18.267, 18.283, 20.0, 20.017, 20.033, 20.05, 21.25, 21.883, 22.55, 23.15, 23.75, 24.95, 25.95] |
| PASS | loop seam | seam 0.373/255 = 2.01x median step (<=2, or <0.5/255), speed in/out ratio 0.58 (0.5-2) |
| PASS | loudness | -14.4 LUFS (target -14.0 +/-1), true peak -1.3 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 20.05 s (-5.3 dBFS); hero moment at 20.0 s (offset +0.05 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 19.35, 'to': 19.95}] |
| PASS | planned silence | 19.35-19.95 s peaks at -101.9 dBFS, 92.9 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\5_project\verify\qa_final\beats_sheet.jpg, d:\animation\Mini Studio\Project\5_project\verify\qa_final\phone_sheet.jpg, d:\animation\Mini Studio\Project\5_project\verify\qa_final\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
