# QA: What_Doomscrolling_Does_To_Your_Brain_9x16.mp4

1080x1920 @ 60.000 fps, 48.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 48 s |
| PASS | frame 0 | mean 38.7, contrast 35.2; still confirm it's a finished composition |
| WARN | hook text | 'YOUR BRAIN AT 2 AM' at 0.1 s: ~116.7 px font, largest of 2 lines (>= 84), contrast 12.9:1 (>= 7:1); the timeline declares ~84 px, so check the box and px |
| WARN | term text | '1. DOPAMINE SLOT' at 9.1 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 18.5:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| WARN | term text | 'VARIABLE REWARD HOOK' at 12.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 13.2:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| WARN | term text | '2. AMYGDALA ALARM' at 20.6 s: ~87.5 px font, largest of 4 lines (>= 48), contrast 18.7:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| WARN | term text | 'CORTISOL SURGES' at 24.3 s: ~87.5 px font (>= 48), contrast 18.7:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| WARN | term text | 'BLUE LIGHT CUTS MELATONIN' at 27.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 12.6:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| WARN | term text | 'PREFRONTAL CORTEX LOSES POWER' at 31.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 9.6:1 (>= 7:1); the timeline declares ~63 px, so check the box and px |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [3.5, 6.3, 7.333, 9.35, 12.55, 12.583, 16.35, 16.4, 20.5, 27.5, 44.2]: intended hits, or glitches/stray transitions? |
| FAIL | cuts vs plan | max error 0.0 f; missing [20.5, 27.5, 31.5]; unplanned [12.5, 16.2, 16.25] |
| WARN | frozen stretch | 13.17-15.12 s (1.95 s): designed hold or dead air? |
| WARN | frozen stretch | 17.33-18.38 s (1.05 s): designed hold or dead air? |
| WARN | frozen stretch | 35.13-36.5 s (1.37 s): designed hold or dead air? |
| WARN | frozen stretch | 45.0-46.1 s (1.1 s): designed hold or dead air? |
| WARN | frozen stretch | 46.2-47.28 s (1.08 s): designed hold or dead air? |
| PASS | loudness | -14.3 LUFS (target -14.0 +/-1), true peak -1.2 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 36.6 s (-5.4 dBFS); hero moment at 36.5 s (offset +0.10 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 36.05, 'to': 36.5}] |
| PASS | planned silence | 36.05-36.5 s peaks at -54.3 dBFS, 44.2 dB under p90 (needs < -30.0 dBFS) |

Sheets: d:\animation\Mini Studio\Project\2_project\verify\vd_qa_v2\beats_sheet.jpg, d:\animation\Mini Studio\Project\2_project\verify\vd_qa_v2\phone_sheet.jpg, d:\animation\Mini Studio\Project\2_project\verify\vd_qa_v2\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
