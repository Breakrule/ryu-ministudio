# QA: derinkuyu_underground_city_short.mp4

1080x1920 @ 60.000 fps, 55.00 s, audio: True

| level | check | detail |
|---|---|---|
| PASS | render vs plan | 1080x1920, 60 fps, 55 s |
| PASS | frame 0 | mean 40.7, contrast 30.0; still confirm it's a finished composition |
| PASS | hook text | '18 LEVELS UNDERGROUND' at 0.1 s: ~87.5 px font, largest of 2 lines (>= 84), contrast 19.4:1 (>= 7:1) |
| PASS | term text | 'DERINKUYU: 280 FT DEEP' at 3.23 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 13.1:1 (>= 7:1) |
| PASS | term text | 'A: DOORS  B: VENTS C: WATER WELL' at 15.1 s: ~58.3 px font, largest of 3 lines (>= 48), contrast 19.6:1 (>= 7:1) |
| PASS | term text | 'WATER WELL SEALED 200 FT DOWN' at 40.1 s: ~58.3 px font, largest of 2 lines (>= 48), contrast 13.2:1 (>= 7:1) |
| FAIL | single-frame flashes | at [6.35, 6.433] |
| WARN | pops | small spikes at [0.167, 1.867, 2.017, 2.067, 3.55, 3.583, 3.633, 3.967, 4.067, 4.117, 4.167, 4.2, 4.233, 5.083, 5.117, 5.15, 5.2, 5.25, 5.35, 5.95, 8.817, 10.983, 11.367, 11.417, 12.283, 12.333, 13.483, 13.883, 13.95, 13.983, 14.633, 14.667, 14.733, 14.85, 17.217, 20.367, 22.5, 29.0, 32.217, 32.683, 35.45, 37.967, 38.35, 43.183, 46.217, 50.183, 50.267, 50.317, 50.35, 52.167, 52.2, 52.25, 52.333, 52.5, 53.583]: intended hits, or glitches/stray transitions? |
| INFO | detected cuts | [6.267, 6.3, 8.75, 8.917, 11.25, 11.267, 11.3, 25.633, 32.5, 38.133, 40.0, 47.5] |
| WARN | frozen stretch | 0.17-1.73 s (1.57 s): designed hold or dead air? |
| WARN | frozen stretch | 12.33-13.48 s (1.15 s): designed hold or dead air? |
| WARN | frozen stretch | 27.82-29.0 s (1.18 s): designed hold or dead air? |
| WARN | frozen stretch | 29.0-30.02 s (1.02 s): designed hold or dead air? |
| WARN | frozen stretch | 30.08-32.22 s (2.13 s): designed hold or dead air? |
| WARN | frozen stretch | 32.68-34.4 s (1.72 s): designed hold or dead air? |
| WARN | frozen stretch | 41.23-42.7 s (1.47 s): designed hold or dead air? |
| WARN | frozen stretch | 44.17-46.22 s (2.05 s): designed hold or dead air? |
| WARN | frozen stretch | 46.22-47.5 s (1.28 s): designed hold or dead air? |
| WARN | frozen stretch | 47.88-49.5 s (1.62 s): designed hold or dead air? |
| WARN | frozen stretch | 52.5-53.58 s (1.08 s): designed hold or dead air? |
| WARN | frozen stretch | 53.58-55.0 s (1.42 s): final hold |
| FAIL | loop seam | seam 0.73/255 = 3.88x median step (<=2, or <0.5/255), speed in/out ratio 0.9 (0.5-2) |
| PASS | loudness | -14.0 LUFS (target -14.0 +/-1), true peak -1.1 dBTP (<= -1.0) |
| INFO | loudest moment | loudest 100 ms at 30.0 s (-4.9 dBFS); voice clock: confirm the payoff hit is the loudest non-voice sound and sits in a VO pause |
| WARN | silence before peak | silences >= 0.4 s below -30.0 dBFS: [{'from': 13.2, 'to': 13.7}, {'from': 22.6, 'to': 23.1}, {'from': 23.2, 'to': 23.7}, {'from': 39.1, 'to': 39.95}, {'from': 46.35, 'to': 46.9}, {'from': 53.85, 'to': 54.4}] |
| PASS | planned silence | 39.375-39.969 s peaks at -120.0 dBFS, 108.9 dB under p90 (needs < -30.0 dBFS) |

Sheets: verify\qa_final\beats_sheet.jpg, verify\qa_final\phone_sheet.jpg, verify\qa_final\hook_sheet.jpg
Look at all three: numbers catch broken, not bad. The hook sheet is the muted test.
