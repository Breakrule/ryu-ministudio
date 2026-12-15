# QA: What_Doomscrolling_Does_To_Your_Brain_9x16.mp4

1080x1920 @ 60.000 fps, 48.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | frame 0 | mean 30.3, contrast 32.3; still confirm it's a finished composition |
| FAIL | single-frame flashes | at [16.467] |
| WARN | pops | small spikes at [8.183, 8.783, 15.0, 42.8]: intended hits, or glitches/stray transitions? |
| PASS | cuts vs plan | max error 0.0 f; missing []; unplanned [24.5, 28.2, 35.383, 36.5, 36.517, 36.533, 36.55, 36.567, 36.583, 36.6, 36.617, 36.633, 36.65, 36.667, 36.683, 44.8] |
| WARN | frozen stretch | 41.68-42.8 s (1.12 s): designed hold or dead air? |
| WARN | frozen stretch | 44.8-46.8 s (2.0 s): designed hold or dead air? |
| FAIL | loop seam | seam 0.333/255 = 0.97x median step (<=2, or <0.5/255), speed in/out ratio 0.49 (0.5-2) |
| PASS | loudness | -14.3 LUFS (target -14.0 +/-1), true peak -1.2 dBTP (<= -1.0) |
| INFO | loudest moment | loudest 100 ms at 43.1 s (-6.5 dBFS); is this the payoff? |
| WARN | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 36.05, 'to': 36.5}] |

Sheets: d:\animation\Mini Studio\Project\2_project\verify\vd_qa\beats_sheet.jpg, d:\animation\Mini Studio\Project\2_project\verify\vd_qa\phone_sheet.jpg, d:\animation\Mini Studio\Project\2_project\verify\vd_qa\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
