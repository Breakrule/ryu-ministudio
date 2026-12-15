# Story Hooks, Viral Pacing & Directing Guide (Supplement)

Use this reference when a chosen `SKILL/<package>/` lacks dedicated viral-hook, directing, or retention pacing docs.

---

## 1. The 0–3 Second Hook Gate (Sound-Off Test)
Before writing scene code, check frame `0.0s` to `3.0s`:
- **Readable subject immediately (`<= 1.5s`):** A clear character, object, data shock, or visual contrast — never an empty backdrop, fade-from-black, or static title card.
- **Visual premise matches spoken hook:** Mute the video — can a viewer guess the tension or question from the opening frame alone?
- **Clean-Zone compliance (`0:00–0:15`):** Keep opening narration, titles, and captions advertiser-safe (no profanity, graphic violence, or dark buzzwords; use suspenseful safe framing per `AGENTS.md`).

## 2. Directing Every Sentence ("Show It, Then Top It")
- **Never invent plot outside the approved script** — your creative freedom is *staging*, *scale*, *reaction*, and *visual metaphor*.
- For each beat, choose one strong visual idea:
  - **Exaggerated scale / quantity:** Turn "a lot of debt" or "a big problem" into an absurd towering stack or visual imbalance.
  - **Contrast:** Calm deadpan narrator over chaotic visuals, or dramatic lighting over a mundane everyday habit.
  - **In-world text/props:** Show meaning through a clock, phone screen, receipt, gauge, or warning sign instead of dumping paragraphs on screen.
  - **Reaction beats:** Hold `0.3–0.6s` on a visual payoff or reaction so the viewer registers the twist before cutting away.

## 3. Mood Toolbox
| Mood | Lighting & Palette | Motion & Pacing |
|---|---|---|
| **Funny / Satire** | Bright, crisp contrast, clean accents | Snappy ease-out pops, wide shot for body comedy, `0.4s` deadpan pause before payoff |
| **Exciting / Fast** | Saturated accent against neutral ground | Push-ins (`2–3s`), micro-shake on impact, rising ticks/counters, faster cuts (`1.2–2.2s`) |
| **Mysterious / Investigative** | High-contrast pools of light, cool shadows + 1 warm key | Reveal reactions before the object, pull-backs showing hidden context, silhouettes |
| **Reflective / Warm** | Golden/amber key, soft atmospheric gradient | Slower parallax drift, longer shot holds (`3–5s`), minimal clutter, clean aphorism card |

## 4. Pacing & Retention by Duration Tier
- **Short (`50–60s`):** Change visual state every `1.5–3.5s` (new shot, zoom move, prop reveal, or kinetic card). Never leave a static frame longer than `3.5s`.
- **Mid-Form (`1–10 min`) & Long-Form (`>10 min`):**
  - **Pattern interrupt / visual reset every `45–90s`:** Change location, color temperature, camera framing mode (e.g. wide scene -> data card -> close-up cutaway), or introduce a chapter bumper.
  - **Open loops across chapters:** Close each chapter with a micro-question or bridge leading directly into the next chapter so viewers don't drop off at chapter boundaries.
  - **Anti-repetition (YPP Pillar 4):** Validate 9 Episode DNA dimensions via `python "Tools/director/episode_ledger.py" check ...` (`Tools/director/STORYBOARD_ENGINE.md`), include >= 1 interactive audience mechanic (`binary-dilemma`, `prediction-pause`, `visual-easter-egg`, `vs-verdict`, `next-object-vote`, `seamless-loop-bridge`), and strip robotic chatbot openers with `Tools/standalone/humanizer/CHEATSHEET.md`.
