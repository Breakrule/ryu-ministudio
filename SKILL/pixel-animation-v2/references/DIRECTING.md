# DIRECTING.md — Shot-by-Shot Scene Directing & Anti-Slop System (`pixel-animation-v2`)

An explainer feels sloppy ("AI slop") when objects drift aimlessly, every scene uses the same centered layout, hits miss the musical grid, or impacts lack physical feedback. `pixel-animation-v2` solves this by making **shot direction first-class data** inside `timeline.json` and enforcing it with `scripts/check-directing.mjs`.

---

## 1. Signature Identity vs. Anti-Sameness

We want viewers to recognize the **craft signature** of the channel immediately while never feeling they are watching the same recycled template twice:

### Always-On Signature Traits (What Makes This 8-Bit Style Unique)
1. **Hue-Aware Ink Outlines (`shade(fillHex, -0.55)`):** Instead of outlining every object in flat dead black, tint outlines with a deep darkened shade of the object's own ramp (`outlineMask` / `shade` in `engine/shapes.js`), reserving pure `#0B0D17` for HUD typography contrast.
2. **Tactile Hardware Post-Pass (`applySignatureLook` / `postCRT`):** Run subtle scanlines, ordered-dither edge vignette, and 1-vpx edge chromatic fringe on the world buffer **before** drawing `drawHudScrim` + `drawActiveHeadline` — giving the world tactile CRT warmth while keeping HUD headlines razor-sharp (`>= 7:1` contrast).
3. **Dither-Only Fades (`ditherKeep`):** Never use blurry alpha fades on world art. Particles, trails, shockwaves, and disintegrations dissolve through 4×4 ordered Bayer dropout.
4. **Re-Skinnable Mascot Host (`engine/mascot.js` — "BLIP"):** Optional recurring sensor-bot host with 6 expressions (`neutral`, `happy`, `shock`, `sad`, `think`, `blink`), 4-frame walk, antenna flash, and 5 episode skins (`BLIP_PALETTES`: `violet`, `mint`, `ember`, `sky`, `rose`). Use BLIP as a reactive corner host or protagonist when character presence helps; omit on pure data/documentary pieces when inappropriate.

### Anti-Sameness Rules (Enforced Per Episode)
- **Kill 2 of 3 Structures in `TREATMENT.md`:** Write 3 distinct visual metaphors/stagings for the topic; reject the first 2 obvious clichés before scripting `timeline.json`.
- **No Adjacent Shot+Camera Clones:** Two consecutive shots may never share **both** the same `shot` framing and `camera` move (`check-directing.mjs` fails with an error).
- **No 3x Motion Monotony:** Never repeat the same `motion` preset 3 shots in a row.
- **Minimum Variety Budget (4+ shots):** At least **3 distinct `shot` types**, **3 distinct `camera` moves**, **3 distinct `motion` presets**, and **3 distinct `fx`** across the episode.
- **No Dead Air:** Never leave `> 3.0s` (warning) or `> 4.5s` (hard error) without a new directed shot.

---

## 2. Mandatory `shots[]` Schema in `timeline.json`

Every scene in `timeline.json` must declare a non-empty `shots[]` array. Every animated change on screen must belong to a declared shot:

```json
{
  "id": "p2-verdict",
  "at": "verdict",
  "shot": "medium",
  "action": "reward",
  "motion": "slam",
  "camera": "punch",
  "hero": "split_compare",
  "fx": ["flash", "shockwave", "confetti", "sparks"],
  "sfx": ["sfx-payoff-hit"],
  "intent": "Loudest hit of the video: same 4 colours, visibly smoother glow."
}
```

### Allowed Vocabularies (`engine/vocab.mjs`)

| Field | Allowed Values | Purpose |
|---|---|---|
| `shot` | `wide`, `medium`, `macro`, `insert`, `cutaway`, `topdown`, `split`, `title` | Framing scale and layout geometry |
| `action` | `reveal`, `slam`, `split`, `merge`, `collect`, `zoom`, `count`, `compare`, `transform`, `break`, `build`, `chase`, `reward`, `warn`, `reset` | Active verb: what the beat *does* to the viewer's mental model |
| `motion` | `pop`, `slam`, `float`, `snap`, `wobble`, `anticipate`, `breathe`, `glitch-in`, `spin-in`, `drop-bounce`, `exit-shrink` | Exact analytical curve in `engine/motion.js` (`motion(name, tau, opts)`) |
| `camera` | `static`, `drift`, `push-in`, `pull-out`, `pan`, `whip`, `orbit-fake`, `shake`, `punch` | `Camera2D` choreography for this beat |
| `fx` | `burst`, `confetti`, `sparks`, `dust`, `coinBurst`, `stars`, `embers`, `smoke`, `bubbles`, `shockwave`, `speedlines`, `sunburst`, `flash`, `impactstar`, `trail`, `crt`, `glitch`, `mosaic`, `disintegrate`, `palettecycle`, `hitstop`, `shake` | Stateless visual effects from `engine/fx.js` & `engine/motion.js` |
| `hero` | Any `id` in `timeline.objects[]` | The **single** focal object the viewer's eye must land on |
| `intent` | Plain sentence (`>= 12` chars) | What the viewer understands at this exact beat |

> **Impact Feedback Law:** Any shot whose `action` is `slam`, `break`, or `reward` **must** declare at least one `fx` and at least one `sfx` (`check-directing.mjs` fails otherwise).

---

## 3. Satisfaction & Beat Choreography ("Game Feel" for Video)

1. **16th-Note Beat Grid Locking (`engine/motion.js`):**
   - Author every scene cut, beat, and shot `at` on an exact subdivision of `meta.bpm` ($\Delta t = \frac{60}{\text{BPM} \times 4}$).
   - Use `barTime(bpm, bar)` / `nearestGrid(t, bpm, 4)` when computing timestamps. Both `check-directing.mjs` and `sync-timeline.mjs` flag cues more than 1 frame off the 16th-note grid.
2. **Anticipation -> Impact -> Hit-Stop -> Settle:**
   - Wind back (`motion("anticipate", tau)`) or drop audio (`silences[]`) before major reveals.
   - Freeze world motion for 2–3 frames (`hitStopTime(tGlobal, [{ t: verdictT, dur: 0.034 }])`) right on heavy impacts while particles/flash fire on real time.
   - Add `cam.addImpactShake` + `cam.addBeatPunch` + `drawShockwave` + `emitParticles` so weight is *felt*.
3. **Combo Escalation (`escalate(n)`):**
   - Whenever an episode counts or collects `3–5` items, scale particle count (`emitParticles(..., escalate(i))`) and step up pitch (`sfx-combo-1.wav` -> `sfx-combo-4.wav`) on each item so momentum builds instead of repeating flatly.
4. **Always-On Micro-Life:**
   - Nothing on screen should freeze dead during a read hold. Drive subtle periodic motion with `beatPulse(t, bpm)`, `motion("breathe", t, { bpm })`, `motion("float", t)`, or `paletteCycle(ramp, t)`.

---

## 4. Five-Role Directing Pipeline (Single Agent or Subagents)

Execute phases in strict order (either sequentially or via specialized subagents reading only their assigned reference file):

1. **Writer (`TREATMENT.md` + `FACTS.md`):** Fact-checked claims, 3 candidate structures (kill 2), 1–3 searchable `terms`, searchable hook.
2. **Scene Director (`timeline.json` + `DIRECTING.md`):** Designs `objects[]`, bar-locked `beats`, and `shots[]` with varied `shot`/`camera`/`motion`/`fx`. Runs **both** `check_timeline.py` and `node scripts/check-directing.mjs --strict` until `0 errors, 0 warnings`.
3. **Animator (`compositions/*.html` + `shapes.js` / `fx.js` / `motion.js` / `mascot.js`):** Implements each shot in `PixelBuffer` using `getActiveShot()`, `motion()`, `emitParticles()`, `outlineMask()`, and `applySignatureLook(fb)`. Zero freelanced timestamps.
4. **Sound Designer (`sfx-synth.mjs` + `sfx-extra.mjs` + `SOUND.md`):** Picks 1 of the 8 BGM moods (or CC0 track), layers diegetic SFX + combo ramps + pre-drop risers, runs `sfx-extra.mjs` -> `sfx-synth.mjs` -> `sync-timeline.mjs`.
5. **Independent Critic (`qa_video.py` + contact sheets):** Audits muted 0–3s hook readability, 360px phone legibility, contrast (`>= 7:1`), beat sync, loop seam, and anti-sameness before shipping.
