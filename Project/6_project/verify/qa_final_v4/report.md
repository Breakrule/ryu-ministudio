# QA: Why_You_Wake_Up_Before_Your_Alarm_9x16.mp4

1080x1920 @ 60.000 fps, 38.40 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 38.4 s |
| PASS | frame 0 | mean 48.6, contrast 43.0; still confirm it's a finished composition |
| PASS | hook text | 'WAKE UP AT 06:59 BEFORE THE ALARM?' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 18.1:1 (>= 7:1) |
| PASS | term text | 'YOUR CIRCADIAN CLOCK WOKE YOU FIRST' at 3.7 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 17.8:1 (>= 7:1) |
| PASS | term text | 'PER PROTEIN RISES AND FALLS ALL NIGHT' at 12.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.0:1 (>= 7:1) |
| PASS | term text | 'CORTISOL LIFTS YOU OUT OF DEEP SLEEP' at 22.3 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 18.0:1 (>= 7:1) |
| PASS | single-frame flashes | none |
| WARN | pops | small spikes at [18.6, 35.3]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [3.6, 22.2, 27.15, 28.8, 28.817, 28.833, 28.85, 29.6, 34.817, 34.833, 34.85, 34.867, 34.883] |
| PASS | loop seam | seam 0.294/255 = 1.62x median step (<=2, or <0.5/255), speed in/out ratio 0.71 (0.5-2) |
| PASS | loudness | -14.5 LUFS (target -14.0 +/-1), true peak -1.3 dBTP (<= -1.0) |
| PASS | loudest moment | loudest 100 ms at 28.85 s (-4.9 dBFS); hero moment at 28.8 s (offset +0.05 s) |
| PASS | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 27.95, 'to': 28.75}] |
| PASS | planned silence | 27.95-28.75 s peaks at -85.3 dBFS, 75.9 dB under p90 (needs < -30.0 dBFS) |

Sheets: Project\6_project\verify\qa_final_v4\beats_sheet.jpg, Project\6_project\verify\qa_final_v4\phone_sheet.jpg, Project\6_project\verify\qa_final_v4\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
