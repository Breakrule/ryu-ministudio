# QA: What_Doomscrolling_Does_To_Your_Brain_9x16.mp4

1080x1920 @ 60.000 fps, 48.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 48 s |
| PASS | frame 0 | mean 41.4, contrast 40.2; still confirm it's a finished composition |
| PASS | hook text | 'YOUR BRAIN ON 2 AM SCROLLING' at 0.1 s: ~116.7 px font, largest of 2 lines (>= 84), contrast 18.7:1 (>= 7:1) |
| PASS | term text | '1. DOPAMINE SLOT MACHINE' at 9.1 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 18.2:1 (>= 7:1) |
| PASS | term text | 'VARIABLE REWARD HOOKS YOUR THUMB' at 12.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 13.1:1 (>= 7:1) |
| PASS | term text | '2. AMYGDALA THREAT ALARM' at 20.6 s: ~87.5 px font, largest of 4 lines (>= 48), contrast 18.8:1 (>= 7:1) |
| PASS | term text | 'CORTISOL SURGES' at 24.3 s: ~87.5 px font (>= 48), contrast 18.7:1 (>= 7:1) |
| PASS | term text | '3. BLUE LIGHT CUTS MELATONIN' at 27.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 13.4:1 (>= 7:1) |
| PASS | term text | '4. PREFRONTAL CORTEX LOSES POWER' at 31.6 s: ~87.5 px font, largest of 2 lines (>= 48), contrast 12.2:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [9.333, 12.817, 22.15, 36.55]: intended hits, or glitches/stray transitions? |
| PASS | cuts vs plan | max error 0.0 f; missing []; unplanned [] |
| PASS | loudness | -14.3 LUFS (target -14.0 +/-1), true peak -1.2 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 36.6 s (-5.4 dBFS); hero moment at 36.5 s (offset +0.10 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 36.05, 'to': 36.5}] |
| PASS | planned silence | 36.05-36.5 s peaks at -54.3 dBFS, 44.2 dB under p90 (needs < -30.0 dBFS) |

Sheets: Project\2_project\verify\vd_qa_v21\beats_sheet.jpg, Project\2_project\verify\vd_qa_v21\phone_sheet.jpg, Project\2_project\verify\vd_qa_v21\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
