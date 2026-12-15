# TREATMENT.md — The 5-Second Rule Has a Flaw

**Idea (one sentence):** A dropped gummy bear lands on a kitchen floor and shows that bacteria jump in under 1 second, moisture beats speed, and carpet surprisingly beats tile and steel, flipping the viewer's intuition and inviting them to vote.
**Promise (<= 7 words, on screen by 3.0 s):** `THE 5-SECOND RULE HAS A FLAW`
**Hook (0–3 s, sound off):** `THE 5-SECOND RULE` / `HAS A {red:FLAW}` at `scale=3` (`88 px` equiv, `>= 84 px` floor) over a mid-drop pixel gummy bear and `5.0` countdown badge · Frame 0 alive.
**Terms (shown verbatim):** `5-SECOND RULE`, `BACTERIA`, `MOISTURE`
**Audience · channel · how it's watched:** Global short-form vertical feed (YouTube Shorts / Reels / TikTok), muted autoplay, `360 px` phone width, English zero-voiceover.
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `30.0 s` (`16 bars @ 128 BPM`), seamless loop `true`.

## Benchmark (Grammar Only — Never Copy Content)
- **Classic 16-bit SNES/GBA cooking & puzzle UI (e.g., *Overcooked*-style timer urgency + *Mega Man* health-bar readouts):** learn bold silhouette separation, immediate danger-timer color shifts, and juicy squash-and-stretch impact frames · don't take characters, audio, or copyrighted HUD art.
- **Laboratory micro-inspection split-screens (science museum interactive exhibits):** learn clear top-to-bottom zoom transitions from macro kitchen floor to microscopic contact interface, and instant visual side-by-side verdicts · don't take narration or photoreal footage.

## Structures Considered (Escape First Idea)
1. **Continuous 4-item food slideshow:** drop gummy, bread, buttered bread, and watermelon one by one with a ticking stopwatch.
2. **Three-act myth flip -> moisture proof -> surface twist loop:** Act 1 opens mid-drop and breaks the `< 1 SEC` myth; Act 2 proves moisture beats speed (`WATERMELON` vs `BREAD` vs `GUMMY`); Act 3 delivers the counter-intuitive `TILE/STEEL vs CARPET` twist after a `0.62 s` silence drop, triggers a binary `YES / NO` comment vote, and rewinds seamlessly to Frame 0.
3. **Pure data bar-chart race:** show all 16 Rutgers combinations as an animated leaderboard table.

**Chosen:** **Structure 2** because it delivers three escalating surprises (instant transfer -> moisture beats speed -> carpet beats tile/steel), maximizes retention into the 68% twist, and ends on a natural debate prompt. Rejected: Structure 1 feels repetitive and burns watch time on 4 identical drops; Structure 3 reads like a spreadsheet rather than visual storytelling.

## Dials
- **Clock:** `music` (`128 BPM`, `4/4`, `16 bars = 30.0 s`)
- **Continuity:** `one-shape` + `cutaway-wipe` (the golden kawaii **Gummy Bear** anchors every single scene and returns to exact Frame-0 periodic bob)
- **Register:** `handmade` (quantized `360×640` pixel art, 4×4 ordered Bayer dithering, crisp 1-vpx `#101322` outlines, `60 fps` deterministic motion)
- **Text policy:** `hero` (top HUD band `y=76..184` over dark Bayer scrim for `>= 7:1` contrast; callouts `scale=1, tall:true` = `24 px @ 1080p`)
- **Constant the eye holds:** Golden 16-bit Pixel Gummy Bear with expressive `kawaii-rig.js` face.
- **Palette:** `kitchenWarm` (`#24141C` / `#3A2029` / `#1E1016` plum-hearth ground, warm terracotta `#8A3A1E`..`#FFE0A8`) · **Accents:** Mint `#4EE870` = bacteria & surprising low-transfer winner; Coral `#FF4D5E` = flaw / high-transfer alert; Ice `#9ED5FF` = moisture / flat steel shine; Gold `#FDD13F` = key numbers & hero twist term.

## Arc
- **Hook (0–3.75 s):** Gummy bear drops quickly onto warm kitchen tiles (`0.94 s` landing with squash-and-stretch) under a `0.1X SLOW` `5.0 S` timer, then peeks left/right as green microbe eyes emerge from the floor seams by `1.8 s`.
- **First Flip (3.75–11.25 s):** Camera zooms onto the floor seam as cute mint kawaii bacteria sprint in; `0.1X SLOW` timer ticks at exact `0.1 S/s` (`5.0 -> 4.3 S`) before snapping `< 1 SEC` while a microbe hops onto the gummy waving `HI!` (`2,560 TESTS`).
- **Escalation (11.25–18.75 s):** Moisture lineup (`WATERMELON` vs `BREAD` vs `GUMMY` labelled `RELATIVE RANK`) shows sparkling water bridges pulling a microbe parade into watermelon (`UP TO 97%`), while dry gummy picks up the least.
- **Hero Moment / Twist (`20.625 s`, `68.75%`):** After a `0.62 s` true silence (`19.95–20.57 s`) while two gummy bears hover above `STEEL / TILE` vs `CARPET`, both drop simultaneously on `sfx-payoff.wav`. Flat steel presses flush (`HIGH TRANSFER`), while woven carpet fibers trap bacteria deep below (`LOWEST TRANSFER`).
- **Comment Trigger & Seamless Loop (`24.15–30.00 s`):** Binary vote pills `YES` / `NO` (`STILL EATING IT?`) appear beside our smiling gummy bear, then the kitchen floor returns cleanly as the gummy bear smoothly rewinds to exact Frame-0 periodic position and velocity (`f(0) === f(30.0)`, `f'(0) === f'(30.0)`).
- **Actions that must be seen (never captioned instead of animated):**
  1. Gummy bear falling and squashing onto kitchen tiles.
  2. Kawaii bacteria sprinting from tile cracks and climbing onto the gummy before 1 second elapses.
  3. Water droplets bridging floor-to-watermelon carrying bacteria upward while dry gummy stays mostly clean.
  4. Flat steel pressing flush against gummy vs woven carpet fiber loops suspending gummy above trapped floor bacteria.

## Beat Sheet (Maps Directly to `timeline.json`)
| # | t start–end | Scene | What happens | Reads | Cued to | Camera (`Camera2D`) | Transition out | Sound | Guard |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `0.00–3.75` | `scene-hook` | Fast drop (`0.94 s` land + squash), look-around, microbe eyes peek from grout seams by `1.8 s` | Hook + drop + `0.1X SLOW` timer + peeking germs | `bar 0` / `bar 0.5` | Static `1.0x`, beat recoil at `0.94 s` | — | Arcade BGM + `sfx-pop` on land | Never block top HUD `y=76..184` |
| 2 | `3.75–7.50` | `scene-hook` | Camera zooms cleanly (`3.75–4.35 s`) then locks steady; mint kawaii bacteria sprint in | `BACTERIA` term + rushing squad | `bar 2` | Smooth log zoom `1.0x -> 1.38x`, steady hold | — | `sfx-bloop` on sprint | Keep gummy centered below HUD |
| 3 | `7.50–11.25` | `scene-hook` | Timer freezes (`4.3 S` -> red `< 1 SEC`); microbe climbs gummy waving `HI!` | Instant transfer + `2,560 TESTS` | `bar 4` | Beat punch + `scale-through` zoom (`10.45–11.25 s`) | `scale-through` (`0.8s`) into lab bench | `sfx-alarm` + radial hit burst behind HUD | Keep HUD drawn above hit burst |
| 4 | `11.25–15.00` | `scene-moisture` | 3-food relative bar chart rises (`WATERMELON`, `BREAD`, `GUMMY`) | `MOISTURE` term + `RELATIVE RANK` bars | `bar 6` | Clean settled stage `1.0x` | — | `sfx-whoosh` entry + `sfx-tick` rise | Label `RELATIVE RANK`; show `UP TO 97%` only after landing |
| 5 | `15.00–18.75` | `scene-moisture` | Microscopic water-bridge closeup pulls microbes into watermelon while dry gummy smiles | `WATERMELON HIT 97%` vs `GUMMY: LOWEST` | `bar 8` | Smooth pan/focus onto moisture bridge | `cutaway-wipe` (`0.7s`) into surface split | `sfx-bloop` droplets | Keep callout text `>= 24 px` |
| 6 | `18.75–20.625` | `scene-twist` | `STEEL / TILE` vs `CARPET` split enters; BGM drops to true silence `19.95–20.57 s` while gummies hover | `WHICH WINS?` + poised anticipation | `bar 10` | Locked `1.0x` anticipation hold | — | `sfx-whoosh` split -> **0.62 s TRUE SILENCE** | Zero SFX inside silence window |
| 7 | `20.625–24.15` | `scene-twist` | **HERO TWIST:** Both gummies drop! Flat steel transfers swarm; carpet fibers trap germs below! | `TWIST: CARPET GAVE LEAST GERMS!` | `bar 11` | Impact shake + `0.05s` flash (`startY: 186`) | — | **Loudest peak** `sfx-payoff` (`gain: 1.0`) | Keep top headline crisp above flash |
| 8 | `24.15–27.15` | `scene-twist` | Split glides away; smiling gummy + binary `YES` / `NO` vote pills | `STILL EATING IT? YES OR NO` | `bar 12.88` | Gentle beat pulse | — | `sfx-chime` | Keep pills clear of bottom/right social UI |
| 9 | `27.15–30.00` | `scene-twist` | Seamless kitchen return & gummy rewind to exact periodic Frame-0 coast (`29.4–30.0s`) | Opening hook returns at `scale=3` | `bar 14.48` | Smooth return to `1.0x` | Seamless periodic wrap to `0.00 s` | BGM resolves bar 16 cleanly | Match `f(0) === f(30)` & `f'(0) === f'(30)` |

## Sound Plan
- **Source:** `node engine/sfx-synth.mjs` (`48 kHz` 16-bit stereo WAVs, `meta.audioMood: "arcade"`, `128 BPM`, `16 bars = 30.0 s`), peak-aligned via `assets/audio/sfx-peaks.json`.
- **Silences:** `19.95–20.57 s` (`0.62 s` true silence immediately before `hero.t = 20.625 s`, hard-muted in BGM with zero SFX tail overlap).
- **Loudest 100 ms:** `20.625 s` (`sfx-payoff.wav`, `gain: 1.0`).
- **Score growth:** Section A energetic arcade intro (`0–11.25 s`) -> Section B driving 16th-note moisture showcase (`11.25–19.95 s`) -> hard silence drop (`19.95–20.57 s`) -> Section C triumphant twist payoff & loop wrap (`20.625–30.0 s`).

## Truth & Honesty
- Every numeric claim (`2,560`, `< 1 SEC`, `UP TO 97%`, `LOWEST`, `CARPET` < `STEEL / TILE`) is traced in `FACTS.md` to Miranda & Schaffner (2016, *Applied and Environmental Microbiology*, Rutgers University).
- Relative comparison charts and microscopic fiber views carry explicit `>= 24 px` labels (`RELATIVE RANK`, `SCHEMATIC`).
- Bar value text appears only after bars finish animating (`transitSafe`).

## DECISIONS
- `DECISION: Project/3_project used instead of 1_project` because `1_project` and `2_project` already contain prior studio projects.
- `DECISION: 16 bars @ 128 BPM (30.0s exact)` because `sfx-synth.mjs` uses 4-bar musical phrases (`16 = 4×4`), giving an exact zero-drift 1,800-frame periodic loop.
- `DECISION: Hybrid 16-bit kitchen backdrop + procedural animated sprites` because the kitchen floor benefits from rich 16-bit atmosphere while the gummy bear, bacteria squad, bar chart, and carpet-fiber cross-section require frame-exact procedural physics and kawaii acting.
