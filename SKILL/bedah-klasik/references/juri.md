# The judge

Give a fresh reviewer (a subagent with no memory of building the film) the snapshots (one per beat,
plus a 1 fps contact sheet), the script and this rubric. A reviewer who built it grades its own work.

## Score each 1–10, with evidence (a time and what is wrong)

| Item | 10 looks like |
|---|---|
| Hook | Frame 0 already shows the object and the question; the contradiction lands by 1.5 s. |
| Tempo | Something new every 1.5–2 s; no sentence without its visual; no dead pause. |
| Clarity | A viewer could explain the mechanism afterwards; each part is labelled when named. |
| Accuracy | The mechanism is the common real one; numbers match fakta.md; nothing modelled stated as fact. |
| Look | Subject large in the band, ink on every silhouette, colour only on the story, nothing cropped wrongly, no label under the title or captions. |
| Sound | VO clear, SFX on their picture, loudness -14 LUFS ±1. |
| Payoff | The last line answers the hook and the last frame shows the hero part. |

Total = the lowest item, not the average: one broken item breaks the film. Render at ≥ 8.

## Checklist before rendering

- [ ] `hyperframes check` passes with no errors.
- [ ] Every title readable on its own, ≤ 2 lines.
- [ ] Captions never cover the part being explained.
- [ ] HUD number and status agree with what the 3D shows at every beat.
- [ ] Joints zoomed 4×: no gaps, no floating parts.
- [ ] Credits listed for CC BY assets and music.

## How the judge loop went on pentil-ban

Round 1 scored 5 (clarity, look): the key motion was hidden by a tracking camera, labels collided with the
HUD, the HUD contradicted the picture. Round 2 scored 7 and caught two fixes claimed but not visible.
Tell the judge what changed so it can verify, and check its claims against frames yourself.
