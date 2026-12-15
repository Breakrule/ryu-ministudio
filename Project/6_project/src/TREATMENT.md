# TREATMENT.md — Why You Wake Up 1 Minute Before Your Alarm

**Idea (one sentence):** A sleeping brain runs a 20,000-neuron internal timepiece that releases wake-up hormones an hour ahead of schedule, so your eyes open peacefully at 06:59 right before the 07:00 alarm strikes.
**Promise (<= 7 words, on screen by 3.0 s):** `WAKE UP AT 06:59 BEFORE THE ALARM?`
**Hook (0–3 s, sound off):** `WAKE UP AT {06:59}` / `BEFORE THE ALARM?` at `scale=3` (`87.5 px` equiv, `>= 84 px` floor) over a living pre-dawn pixel bedroom nightstand with blinking red `06:59` LED clock and waking sleeper · CTA: none (loop-first Reels retention) · Frame 0 alive.
**Terms (shown verbatim):** `CIRCADIAN CLOCK`, `PER PROTEIN`, `CORTISOL`
**Audience · channel · how it's watched:** Instagram Reels / Shorts / TikTok vertical feed, muted autoplay first 3 seconds, 360 px phone width.
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `38.4 s` (`16` bars @ `100` BPM), seamless loop `true`.

## Benchmark (Grammar Only — Never Copy Content)
- **Kurzgesagt / horological diagram reels:** learn crisp cause-and-effect escalation from everyday puzzle (`06:59`) -> miniature clockwork mechanism -> sunrise payoff; don't take vector flat fills, narrator scripts, or character rigs.
- **Classic 16-bit Chrono-style RPG interiors:** learn warm espresso-burgundy twilight shifting gradually into golden brass sunrise across scenes; don't take copyrighted sprites, UI frames, or music.

## Structures Considered (Escape First Idea)
1. *Single continuous anatomical cutaway zoom:* Sleeper in bed -> scanner reticle zoom into skull -> label SCN -> reverse zoom.
2. *3-point numbered listicle ("3 Reasons You Beat Your Alarm"):* Top progress bar stepping through 3 separate cards.
3. *The 60-Minute Invisible Countdown:* Open on the universal `06:59` bedroom moment -> iris-gear dive into a warm brass hypothalamic clockroom (`SCN` + `PER PROTEIN`) -> horizontal dawn wipe into the 06:00–06:58 `ACTH`/`CORTISOL` launch graph -> silent anticipation hold on `06:58` -> golden `06:59` switch-off payoff & side-by-side comparison -> smooth return to Frame 0.

**Chosen:** `3` because waking before an alarm is a timed countdown story, not an unordered list, and shifting from cozy pre-dawn bedroom -> brass horology clockwork -> sunrise hormone telemetry -> bedside payoff differentiates completely from dark neon brain cutaways. Rejected: `1` echoes dark medical/doomscrolling zoom loops; `2` breaks causal momentum toward `07:00`.

## Dials
- **Clock:** `music` grid @ `100 BPM` (`4/4`, `2.40 s/bar`, `16 bars = 38.40 s`)
- **Continuity:** `journey` (bedroom nightstand `06:59` -> brass clockwork core -> dawn hormone ramp -> `06:59` bedside payoff -> seamless return to Frame 0)
- **Register:** `handmade` (quantized `360×640` Bayer-dithered pixel art, crisp 1-vpx outlines, `60 fps` deterministic `Camera2D`)
- **Text policy:** `hero` (top HUD band `y=76..184` over dark espresso Bayer scrim `>= 7:1` contrast; callouts `tall: true` >= `24 px @ 1080p`)
- **Constant the eye holds:** The **golden circadian dial / bedside `06:59` timepiece** carried across every transition.
- **Palette:** `parchmentHistory` (deep warm burgundy-espresso pre-dawn `#1F1214` / `#331D20` / `#1A0E10`, brass gold `#DBB888` / `#FDD13F`, alarm coral `#FF5C5C`, sky-cyan `#78B0C4`, wake mint `#7CE87E`) · **Accent** = `#FDD13F` means your body's natural wake signal & sunrise clockwork.

## Arc
- **Hook (0–3.6 s):** Living pre-dawn pixel bedroom nightstand with blinking `06:59` red LED alarm clock and sleeper opening eyes 1 minute early.
- **Turn at `7.20 s`:** Clock face opens through interlocking brass gears into the 20,000-neuron SCN Master Clockroom (`SCHEMATIC`), revealing the overnight `PER PROTEIN` molecular pendulum.
- **Escalation at `16.80 s`:** Horizontal golden horizon wipe launches the 1-hour pre-dawn countdown (`06:00 -> 06:58`) where `ACTH` pulses trigger `CORTISOL` and core body warmth, lifting the sleep wave from deep to light.
- **Hero moment = payoff at `28.80 s` (`75.0%` of runtime):** After a `0.80 s` true silence (`27.95–28.75 s`) watching the clock freeze at `06:58` while the alarm hammer trembles, the clock clicks `06:59` on the loudest payoff chord + 3-frame golden flash below HUD; the sleeper wakes bright-eyed and flips the alarm switch `OFF` before `07:00`.
- **Arc quantity:** Pre-dawn light & wakefulness level = deep twilight (`03:00`) -> golden dawn glow (`06:00`) -> full warm sunrise (`06:59`).
- **Ending answers opening by:** Quick `07:00 ALARM` vs `06:59 CLOCK` visual comparison (`32.0–35.2 s`) gliding cleanly back into the exact Frame 0 nightstand composition (`35.2–38.4 s`) with periodic star/colon/breathing phase.
- **Actions that must be seen (never captioned instead of animated):** Eyes snapping open at `06:59`; brass SCN gears turning and `PER` protein beads stacking & degrading; `ACTH` pulses traveling down to raise the `CORTISOL` curve and lift sleep depth; sleeper's hand flipping the alarm switch `OFF` before `07:00`.

## Beat Sheet (Maps Directly to `timeline.json`)
| # | t start–end | What happens | Reads (in order) | Cued to | Camera (`Camera2D`) | Transition out (+ reason) | Sound | Guard (do not ...) |
|---|---|---|---|---|---|---|---|---|
| 1 | `0.00–7.20` | Pre-dawn bedroom nightstand, blinking `06:59` LED clock, sleeper opens eyes; at `3.60s` golden circadian pocket-clock blooms out of silhouette | Hook `WAKE UP AT 06:59`, term `CIRCADIAN CLOCK` | `bar 0`, `bar 1.5` | Steady cozy drift + beat punch at `3.6s` + smooth zoom into dial `6.3–7.2s` | `iris-gear` into SCN clockroom (dive inside the internal timepiece) | Cozy F Maj7 marimba BGM + crisp `tick` & `chime` | Do not cover top HUD scrim with bright bedroom lamp |
| 2 | `7.20–16.80` | Hypothalamic `SCN` brass clockwork chamber (`SCHEMATIC`): twin 10,000-neuron gear clusters + 24h sun/moon wheel; at `12.0s` glass pendulum fills & drains glowing `PER` beads overnight | `20,000 NEURONS IN SCN`, term `PER PROTEIN` | `bar 3`, `bar 5` | Slow smooth pan from gear core to pendulum gauge + punch at `12.0s` | `horizontal-wipe` golden dawn sweep into pre-dawn hormone timeline | BGM builds arps + mechanical `clack` & `bloop` | Label `SCHEMATIC` >= 24 px; never claim gears are literal |
| 3 | `16.80–27.80` | `06:00 AM -> 06:58 AM` live sunrise timeline: pituitary sends `ACTH` pulses, `CORTISOL` curve climbs (`BORN 1999`), sleep wave rises from `DEEP` to `LIGHT`, temp gauge warms | `1 HOUR BEFORE WAKE, ACTH`, term `CORTISOL` | `bar 7`, `bar 9.25` | Gentle upward crane following rising curve + steady speed ramp to `06:58` | `pull-back` from `06:58` gauge into tight bedside clock frame | BGM lifts energy + `bloop`, `tick` cues stopping before `27.8s` | Keep all SFX finished before `27.95s` silence window |
| 4 | `27.80–38.40` | `27.95–28.75s` dead-quiet hold on trembling `06:58` clock -> `28.80s` PAYOFF (`06:59`, hand flips alarm `OFF`, sunrise rays) -> `32.0s` `07:00` vs `06:59` split -> `35.2–38.4s` seamless return to Frame 0 | Payoff `BRAIN PRESSED WAKE`, split `NO ALARM JOLT`, loop hook | `bar 12` (`hero.t`), `bar 13.33`, `bar 14.67` | Impact shake + beat punch at `28.80s`; clean settle on split; smooth return to Frame 0 | Periodic seamless loop into `0.00s` | `0.80s` true silence -> loudest `sfx-payoff.wav` at `28.80s` + switch `clack` | Keep 3-frame flash `<= 0.05s` below `y=186` |

## Sound Plan
- **Source:** `engine/sfx-synth.mjs` (`48 kHz stereo`, `audioMood: "cozy"`, `100 BPM`, `F Major 7` marimba-square + warm triangle bass).
- **Silences (`>= 0.4 s`, `>= 15 dB` below P90 & `< -30 dBFS`):** `27.95–28.75 s` (`0.80 s`) immediately before `hero.t = 28.80 s`.
- **Loudest 100 ms:** `28.80 s` (`sfx-payoff.wav`, `gain: 1.0`, peak-aligned via `sfx-peaks.json`).
- **Score growth:** Cozy marimba Section A (`0–13.4s`) -> warm arpeggiated Section B (`13.4–27.95s`) -> `0.80s` true silence (`27.95–28.75s`) -> triumphant F Major 7 payoff chord + uplifting Section C (`28.80–38.40s`) wrapping seamlessly on Bar 16.

## Truth & Honesty
- All on-screen numbers and biological claims traced to primary literature in `FACTS.md` (Born et al., *Nature* 1999; NIH/NIGMS circadian rhythm biology).
- Clockwork gears, hormone curves, and bedroom cross-sections carry crisp `SCHEMATIC` labels (`>= 24 px @ 1080p`).
- Rolling/stepped clock counters never display a claim unit while mid-transition (`transitSafe: true`).

## DECISIONS (Autonomous Mode Log)
- `DECISION: 16 bars @ 100 BPM (38.4s exact) because 16 bars wraps cleanly on the 2-bar (32-step) cozy F Major 7 BGM phrase and gives every headline >= 3.2s hold while keeping Reels completion tight.`
- `DECISION: parchmentHistory palette + cozy marimba mood because Project 2 already used dark cyber-blue neon @ 120 BPM A Minor, ensuring full YPP visual and audio differentiation.`
