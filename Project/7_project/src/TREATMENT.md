# TREATMENT.md — What If Earth Spun Faster Every 5 Seconds?

**Idea (one sentence):** Every 5 seconds Earth's rotation shifts up a gear—flooding the equator, whipping Coriolis superstorms, flattening the globe, canceling gravity at 17x orbital velocity (28,400 km/h), and finally flinging its crust and oceans into a glowing planetary ring.
**Promise (<= 7 words, on screen by 3.0 s):** `EARTH SPINS FASTER EVERY 5 SECONDS`
**Hook (0–3 s, sound off):** `EARTH SPINS FASTER` / `EVERY {5 SECONDS}` at `scale=3` (`87.5 px` equiv, `>= 84 px` floor) over a living 16-bit rotating pixel Earth with live 5-second countdown boost ring and equatorial speedometer (`1,670 KM/H`) · CTA: none (loop-first Reels retention) · Frame 0 alive.
**Terms (shown verbatim):** `CENTRIFUGAL FORCE`, `CORIOLIS EFFECT`, `ORBITAL VELOCITY`
**Audience · channel · how it's watched:** Instagram Reels / Shorts / TikTok vertical feed, muted autoplay first 3 seconds, 360 px phone width.
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `40.0 s` (`24` bars @ `144` BPM — exact `3 bars = 5.0 s` boost rhythm!), seamless loop `true`.

## Benchmark (Grammar Only — Never Copy Content)
- **Kurzgesagt / planetary "What If" countdown reels:** learn clean escalating physical thresholds (`1x -> 2x -> 4x -> 8x -> 14x -> 17x -> 20x`) anchored by one persistent speedometer; don't take vector styles, narrator scripts, or music.
- **16-bit SNES Mode-7 cosmic telemetry screens:** learn rich abyssal ocean-navy space, crisp turquoise atmospheric rims, banded storm pixels, and arcade-speed HUD clarity; don't take copyrighted sprites or game assets.

## Structures Considered (Escape First Idea)
1. *Pure orbital wide shot for the whole video:* Single spinning globe zooming out as numbers go up. (Rejected: visually repetitive middle act; viewers never *feel* weightlessness on the ground.)
2. *5-bullet text card slideshow ("5 Stages of Fast Earth"):* Numbered cards with icons. (Rejected: kills the visceral 5-second live countdown promise in the title.)
3. *The Exact 5-Second Musical Boost Escalator (Orbital -> Atmospheric -> Surface Weightlessness Dive -> Ring Payoff):* Lock every `5.0 s` boost directly to 3 bars @ `144 BPM` (`0s, 5s, 10s, 15s, 20s, 25s, 30s, 35s`), escalating across 4 distinct visual worlds: orbital baseline + ocean migration -> Jupiter-banded Coriolis storms + oblate flattening -> ground-level equatorial shoreline where a pixel astronaut floats off a `0.0 G` weight scale -> silent tension beat -> `20x+` stylized pixel debris ring payoff -> `1X` vs `20X+` verdict & periodic loop return.

**Chosen:** `3` because locking the literal 5-second premise to exact 3-bar musical intervals creates kinetic arcade momentum while diving down to the equatorial shoreline at `20–28s` makes `0 G` weightlessness concrete and unforgettable.

## Dials
- **Clock:** `music` grid @ `144 BPM` (`4/4`, `1.6667 s/bar`, `3 bars = 5.00 s exact`, `24 bars = 40.00 s`)
- **Continuity:** `journey` (orbital `1X` Earth -> `2X` ocean bulge -> `4X` storm bands -> `8X` oblate stretch -> surface shoreline `14X -> 17X` float -> silent orbital close-up -> `20X+` ring -> `1X` vs `20X+` split -> seamless Frame 0 return)
- **Register:** `handmade` (quantized `360×640` Bayer-dithered pixel art, crisp 1-vpx outlines, `60 fps` deterministic `Camera2D` with `pivotY: 360`)
- **Text policy:** `hero` (seamless top HUD canopy `y = 0..184`, `>= 7:1` contrast; all secondary labels `>= 24 px @ 1080p` strictly inside Reels safe zone `x = 16..292, y = 192..514`)
- **Constant the eye holds:** **Spinning Bayer-dithered Pixel Earth** + the **5-second arcade boost counter / equatorial speedometer**.
- **Palette:** `oceanicMap` (abyssal orbital navy `#0C1B2E` / `#142E4A` / `#0A1626`, turquoise oceans `#2591A3` / `#52D1E0`, warm continents `#AB8A54` / `#58F07A`, boost gold `#FDD13F`, supersonic coral `#FF5E6C`) · **Accent** = `#FDD13F` means speed-boost threshold & centrifugal energy.

## Arc
- **Hook (`0–5.0 s`):** Alive rotating `1X` pixel Earth (`1,670 KM/H`, `24 HR DAY`) with orbiting pixel Moon and ticking 5-second boost ring (`5 -> 4 -> 3 -> 2 -> 1`).
- **Turn 1 (`5.0–10.0 s`):** First 5-second boost hits `2X` (`3,340 KM/H`); cyan wave vectors sweep ocean water from poles into a swollen equatorial mega-ocean (`CENTRIFUGAL FORCE`).
- **Turn 2 (`10.0–20.0 s`):** `4X` (`6,680 KM/H`) twists clouds into banded Coriolis superstorms (`CORIOLIS EFFECT`); `8X` (`13,360 KM/H`) visibly squashes Earth into a wide oblate spheroid as equatorial weight drops.
- **Turn 3 (`20.0–29.15 s`):** Dive to the equatorial shoreline! Stylized pixel astronaut stands on a retro weight scale (`23 KG` at `14X` -> `00 KG` at `17X`) as `14X -> 17X` hits `28,400 KM/H` (`84 MIN DAY`, `ORBITAL VELOCITY`) and both astronaut and ocean droplets float weightlessly (`0.0 G`).
- **Hero moment = payoff at `30.00 s` (`75.0%` of runtime):** After `0.80 s` true silence (`29.15–29.95 s`) on glowing strained `17X` Earth, the `+30s` `20X+` boost hits on the loudest arcade payoff chord + 3-frame flash below HUD: equatorial oceans and stylized pixel rocks peel cleanly outward into a shimmering Saturn-like planetary ring!
- **Ending answers opening by:** Symmetrically centered `1X · 24 HR` vs `20X+ · FLINGS (< 0 G)` split (`33.6–38.22 s`, settled `4.15 s`) exiting cleanly (`38.05–38.40 s`) into exact periodic Frame `0.00 s` rotating Earth (`1.60 s` breath).
- **Actions that must be seen (never captioned instead of animated):** 5-second countdown triggering visible spin jumps; ocean water migrating pole-to-equator; clouds shearing into banded storm belts; globe stretching wider/flatter; astronaut lifting off the equatorial scale at `0.0 G`; equatorial material peeling outward into an orbiting pixel ring.

## Beat Sheet (Maps Directly to `timeline.json`)
| # | t start–end | What happens | Reads | Cued to | Camera (`Camera2D`) | Transition out (+ reason) | Sound | Guard |
|---|---|---|---|---|---|---|---|---|
| 1 | `0.00–10.00` | Rotating `1X` Earth + Moon + 5s timer -> at `5.0s` boost to `2X`, cyan ocean arrows flood equator (`CENTRIFUGAL FORCE`) | Hook `EARTH SPINS FASTER`, term `CENTRIFUGAL FORCE` | `bar 0`, `bar 3` | Clean `pivotY: 360`, impact shake at `5.0s` | Smooth zoom-in on storm cloud layer (`9.5–10.0s`) | Arcade G Maj 144 BPM BGM + `tick`, `coin` boost | Keep speedometer inside `y <= 514` |
| 2 | `10.00–20.00` | `4X` banded `CORIOLIS EFFECT` superstorms -> at `15.0s` `8X` Earth visibly flattens oblate + weight scale drops `70 -> 55 KG` on `17.5s` | Term `CORIOLIS EFFECT`, `EQUATOR BULGES OUT` | `bar 6`, `bar 9` | Impact shake at `10.0s` & `15.0s`, wide oblate pull-out | Live circular iris opening directly onto moving equatorial coast (`19.60–20.0s`, zero blank frame) | BGM builds arps + `laser`, `pop`, `impact`, `clack` | All gauges strictly `x <= 292` |
| 3 | `20.00–29.15` | Equatorial shore diorama: grounded astronaut braces in gale on scale (`14X`: `55->23 KG`, `0.3 G`, wave slam + `0.3 G` slow-arcing telemetry crate at `22.5s`) -> at `25.0s` `17X` (`28,400 KM/H`, `84 MIN`, `ORBITAL VELOCITY`) lifts astronaut, crate & droplets to `0.0 G` -> clean HUD clear (`28.22–28.42s`) + astronaut-centered reverse iris (`28.42–29.15s`) | `AT 14X SPIN`, term `ORBITAL VELOCITY` | `bar 12`, `bar 15` | Ground wind-lean at `14X`, anti-twinned float drift at `17X` | Clean astronaut-centered reverse iris pull-out (`28.42–29.15s`) into bare strained `17X` Earth | `whoosh` (bridging dive), `impact`, `chime`, `bloop`, all SFX end before `29.15s` | Zero SFX inside `29.15–29.95s` silence; zero overprinting |
| 4 | `29.15–40.00` | `29.15–29.95s` silent strained `17X` Earth -> `30.00s` PAYOFF (`20X+` ring breakup + pull-back!) -> `33.6s` centered `1X` vs `20X+` split -> `35.4s` `[INTACT]` / `[RING]` verdict stamp lock -> `38.22–40.0s` exact periodic loop return (`1.60s` breath) | `FLINGS INTO A RING`, `KEEPS OUR WORLD INTACT`, loop hook | `bar 18` (`hero.t`), `bar 20.16`, `bar 21.24`, `bar 22.83` | Heavy impact shake + 3-frame flash (`startY: 188`) at `30.0s`, pull-back `1.0->0.94`; symmetric VS exit `38.05–38.40s` | Exact periodic loop into `0.00s` | `0.80s` silence -> loudest `sfx-payoff.wav` at `30.0s`, `sfx-clack.wav` at `35.4s` | Drop empty HUD scrim during silent `29.15–30.0s`; static empty `IN 5S` bar at `38.05–40.0s` |

## Sound Plan
- **Source:** `engine/sfx-synth.mjs` (`48 kHz stereo`, `audioMood: "arcade"`, `144 BPM`, `G Major` energetic NES pulse + 16th-note arps).
- **Silences:** `29.15–29.95 s` (`0.80 s`) immediately preceding `hero.t = 30.00 s`.
- **Loudest 100 ms:** `30.00 s` (`sfx-payoff.wav`, `gain: 1.0`, peak-aligned).

## Truth & Honesty
- All orbital/rotational numbers (`1,670 km/h`, `28,400 km/h`, `17x`, `84 min`, `9.81 m/s²`, ESRI equatorial ocean migration) verified in `FACTS.md`.
- Stylized pixel diagrams carry `SCHEMATIC` labels (`>= 24 px @ 1080p`).
- Speed/day readouts step cleanly per 5-second boost tier (never pairing a unit with a mid-tween fraction).

## DECISIONS (Autonomous Mode Log)
- `DECISION: 24 bars @ 144 BPM (40.0s exact) because 3 bars = 5.000s exact, locking the literal "every 5 seconds" speed boost directly onto musical bar boundaries.`
- `DECISION: oceanicMap palette + arcade G Major chiptune because Project 2 used cyberTerminal (120 BPM A Minor) and Project 6 used parchmentHistory (100 BPM F Maj7), maximizing series variety.`
