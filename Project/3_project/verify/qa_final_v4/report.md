# QA: five_second_rule.mp4

1080x1920 @ 60.000 fps, 30.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 30 s |
| PASS | frame 0 | mean 73.0, contrast 46.8; still confirm it's a finished composition |
| PASS | hook text | 'THE 5-SECOND RULE HAS A FLAW' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 12.6:1 (>= 7:1) |
| PASS | term text | 'BACTERIA DON'T WAIT FOR 5 SECONDS' at 3.85 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.5:1 (>= 7:1) |
| PASS | term text | 'MOISTURE MATTERS MORE THAN SPEED' at 11.35 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.0:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [1.167, 3.75, 7.783, 7.95, 18.75, 24.15]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [0.95, 7.5, 7.517, 7.55, 11.25, 15.033, 15.133, 15.15, 20.633, 20.65, 20.667, 24.2, 24.217, 24.233, 24.25] |
| PASS | loop seam | seam 0.323/255 = 1.06x median step (<=2, or <0.5/255), speed in/out ratio 0.7 (0.5-2) |
| PASS | loudness | -14.1 LUFS (target -14.0 +/-1), true peak -1.3 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 20.65 s (-4.8 dBFS); hero moment at 20.625 s (offset +0.02 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 19.95, 'to': 20.6}] |
| PASS | planned silence | 19.95-20.57 s peaks at -81.3 dBFS, 69.9 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\3_project\verify\qa_final_v4\beats_sheet.jpg, d:\animation\Mini Studio\Project\3_project\verify\qa_final_v4\phone_sheet.jpg, d:\animation\Mini Studio\Project\3_project\verify\qa_final_v4\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
