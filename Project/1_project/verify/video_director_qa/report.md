# QA: bldc_fan_cutaway.mp4

1080x1920 @ 30.000 fps, 32.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 30 fps, 32 s |
| PASS | frame 0 | mean 17.7, contrast 28.8; still confirm it's a finished composition |
| FAIL | hook text | 'BRUSHLESS FAN' at 0.1 s: ~79.2 px font, largest of 3 lines (>= 84), contrast 11.2:1 (>= 7:1) |
| WARN | term text | '4-POLE STATOR CORE' at 3.3 s: ~79.2 px font, largest of 4 lines (>= 48), contrast 10.5:1 (>= 7:1); the timeline declares ~48 px, so check the box and px |
| WARN | term text | 'HALL SENSOR TRIGGER' at 16.1 s: ~79.2 px font, largest of 5 lines (>= 48), contrast 11.4:1 (>= 7:1); the timeline declares ~48 px, so check the box and px |
| PASS | single-frame flashes | none |
| PASS | pops | none |
| INFO | detected cuts | [2.533, 2.567, 2.6, 2.633, 2.667, 2.7, 3.067, 3.1, 3.133, 3.167, 3.2, 9.367, 9.4, 9.433, 9.467, 9.5, 15.767, 15.8, 15.833, 15.867, 15.9, 22.2, 22.233, 22.267, 29.333, 29.367, 29.433, 29.467, 29.5] |
| PASS | loop seam | seam 2.392/255 = 0.52x median step (<=2, or <0.5/255), speed in/out ratio 0.6 (0.5-2) |
| FAIL | loudness | -14.0 LUFS (target -14.0 +/-1), true peak -0.9 dBTP (<= -1.0) |
| WARN | loudest moment | loudest 100 ms at 22.55 s (-5.7 dBFS); hero moment at 25.6 s (offset -3.05 s) |
| WARN | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 25.15, 'to': 25.6}] |
| FAIL | planned silence | 2.65-3.2 s peaks at -11.9 dBFS, 0.9 dB under p90 (needs < -30.0 dBFS) |
| PASS | planned silence | 25.15-25.6 s peaks at -55.9 dBFS, 44.8 dB under p90 (needs < -30.0 dBFS) |

Sheets: D:\animation\Mini Studio\Project\1_project\verify\video_director_qa\beats_sheet.jpg, D:\animation\Mini Studio\Project\1_project\verify\video_director_qa\phone_sheet.jpg, D:\animation\Mini Studio\Project\1_project\verify\video_director_qa\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
