# QA: billboard_evolution.mp4

1080x1920 @ 60.000 fps, 32.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 32 s |
| PASS | frame 0 | mean 71.1, contrast 48.7; still confirm it's a finished composition |
| PASS | hook text | 'BIGGER BILLBOARD SMALLER PROMISES' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 17.9:1 (>= 7:1) |
| PASS | term text | 'BILLBOARD LEVELS UP, PROMISES GO MICRO!' at 4.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.6:1 (>= 7:1) |
| PASS | term text | 'BILLBOARD EVOLUTION BY THE NUMBERS' at 12.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 12.7:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [8.4, 12.0, 25.8, 26.067, 29.1]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [1.5, 1.517, 4.0, 8.0, 8.017, 8.033, 16.0, 16.017, 20.0, 22.0, 22.017, 22.033, 22.05, 22.067, 22.083, 22.1, 22.117, 22.133, 22.183, 22.2, 22.217, 25.9, 29.433, 29.45] |
| WARN | frozen stretch | 0.15-1.2 s (1.05 s): designed hold or dead air? |
| WARN | frozen stretch | 2.82-3.87 s (1.05 s): designed hold or dead air? |
| WARN | frozen stretch | 9.48-10.53 s (1.05 s): designed hold or dead air? |
| WARN | frozen stretch | 22.57-25.8 s (3.23 s): designed hold or dead air? |
| WARN | frozen stretch | 30.82-31.87 s (1.05 s): designed hold or dead air? |
| PASS | loop seam | seam 0.391/255 = 2.4x median step (<=2, or <0.5/255), speed in/out ratio 1.0 (0.5-2) |
| PASS | loudness | -14.1 LUFS (target -14.0 +/-1), true peak -1.2 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 22.05 s (-4.9 dBFS); hero moment at 22.0 s (offset +0.05 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 21.3, 'to': 21.95}] |
| PASS | planned silence | 21.3-21.94 s peaks at -72.7 dBFS, 63.0 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\4_project\verify\qa_final\beats_sheet.jpg, d:\animation\Mini Studio\Project\4_project\verify\qa_final\phone_sheet.jpg, d:\animation\Mini Studio\Project\4_project\verify\qa_final\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
