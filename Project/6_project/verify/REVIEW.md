# Independent Clean-Context Critic Review — `Project/6_project`

- **Video:** `Why_You_Wake_Up_Before_Your_Alarm_9x16.mp4` (`1080×1920 @ 60.000 fps`, `38.40 s`, `16 bars @ 100 BPM`, seamless loop)
- **QA Metrics (`verify/qa_final_v4/report.md`):** `0` FAILs · Frame 0 `PASS` (`mean 48.6, contrast 43.0`) · Hook `87.5 px` (`18.1:1`) · 3 Terms `58.3 px` (`17.8–18.0:1`) · `0` single-frame flashes · `0` frozen/flat stretches · Loop seam `PASS` (`0.294/255 = 1.62x` median, speed ratio `0.71`) · Loudness `-14.5 LUFS`, `-1.3 dBTP` · Loudest 100 ms at `28.85 s` (`+0.05 s` from `hero.t = 28.80 s`) · Planned silence `27.95–28.75 s` (`-85.3 dBFS`, `75.9 dB` under P90).
- **Audio verification note:** Measured via `ebur128` / 100 ms RMS envelope (`qa_video.py`), not auditioned by ear.

## Muted One-Sentence Test
- **From frames alone:** "You wake up at 06:59 before your 07:00 alarm because your brain's 20,000-neuron circadian clock (SCN) cycles PER protein overnight and triggers an ACTH-to-cortisol surge an hour before wake time, lifting you out of deep sleep so you wake peacefully and flip the alarm off without a jolt."
- **Match vs `TREATMENT.md`:** Direct semantic match; all 3 verbatim terms (`CIRCADIAN CLOCK`, `PER PROTEIN`, `CORTISOL`) and all 4 required visual actions read cleanly without audio.

## 9-Axis Rubric Scores (Post-Fix Re-Check `v4`)
| Axis | Score | Notes |
|---|---:|---|
| Hook | **9/10** | Crisp `0.00s` asleep -> `0.50s` wide open -> `1.00s` glance at `06:59` -> `1.50s` `"1 MIN EARLY?!"` clear of curtain; `87.5 px` (`18.1:1`); poster `thumbnail_9x16.png` |
| Clarity | **9/10** | Muted one-sentence match; all 3 terms verbatim (`58.3 px`, `>= 3.1 s` holds) |
| Readability | **8/10** | Zero text overlap/clipping; dual-track `scene-surge` cleanly divided; secondary `24 px` labels tight at 360 px phone width |
| Motion quality | **8/10** | Eye-snap -> glance, anti-twinning optic pulses, swinging pendulum, trembling hammer, clean pajama arm switch-off & retraction, loop speed ratio `0.71` |
| Rhythm and variety | **9/10** | New visual event every `2–4 s`, `0` frozen/flat frames, `0.80 s` silent breath into `28.80 s` payoff flash & sunrise |
| Composition and look | **9/10** | Cohesive `parchmentHistory` Bayer lighting arc, matte bedding/skin, disciplined gold/mint/coral accents, zero AI tells |
| Continuity | **8/10** | Motivated transitions (`iris-gear`, `DAWN CUE ▶` wipe, Bayer dissolve to centered `06:58`, VS split, seamless periodic loop `0.294/255`) |
| Truth | **9/10** | All numbers/claims traced in `FACTS.md` (Born et al., *Nature* 1999; NIH/NIGMS); `SCHEMATIC` & `NATURE 1999 · SCHEMATIC` badges present |
| Sound sync | **9/10** | `-14.5 LUFS`, `-1.3 dBTP`, `-85.3 dBFS` silence (`27.95–28.75 s`), loudest 100 ms on `hero.t` (`+0.05 s`) |

## Verdict
- **Status:** **SHIP** (all 9 axes `>= 8`, `0` P0 defects; 1 fix round + 1 clean-context re-check completed).
- **Single weakest shot:** `scene-scn` Part A (`7.20–12.00 s`), where the dark plum brain silhouette sits close in value to the vault wall on phone screens (minor P1; non-blocking).
- **Next optional polish if a v5 is ever requested:** Brighten brain silhouette rim by `+15–20%` and soften the `27.15 s` telemetry-box-to-bedside-clock dissolve swap.
