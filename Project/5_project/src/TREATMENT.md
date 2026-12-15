# TREATMENT.md — Catching the Fridge Light (Childhood Nostalgia)

**Idea (one sentence):** A cozy midnight kitchen fridge slowly closes millimeter by millimeter as a kid tries to catch the exact moment the light turns off, reveals the hidden spring door-switch that triggers at 95% closed, and pays off with a pixel fingertip pressing the secret button wide open to finally catch it in pitch darkness.
**Promise (<= 7 words, on screen by 3.0 s):** `EVERY KID TRIED TO CATCH THIS`
**Hook (0–3 s, sound off):** `EVERY KID TRIED` / `TO CATCH {THIS}` at `scale=3` (`88 px` equiv, `>= 84 px` floor) over ONE big glowing 16-bit midnight refrigerator smoothly closing as its golden light wedge narrows across the dark checkered floor · Frame 0 alive.
**Terms (shown verbatim):** `FRIDGE LIGHT`, `DOOR SWITCH`, `SECRET BUTTON`
**Audience · channel · how it's watched:** Global short-form vertical feed (YouTube Shorts / Reels / TikTok), muted autoplay, `360 px` phone width, English zero-voiceover visual nostalgia.
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `30.0 s` (`12 bars @ 96 BPM`, exact `3×4`-bar cozy lo-fi phrases), seamless loop `true`.

## Benchmark (Grammar Only — Never Copy Content)
- **Cozy 16-bit SNES/GBA bedroom/kitchen cutscenes (e.g., *EarthBound* / *Celeste* warm interior lighting):** learn single-source warm interior glow against deep midnight indigo, minimal uncluttered staging, and smooth 60 fps object motion · don't take characters or music.
- **Tactile mechanical cross-section micro-animations:** learn one giant clean hero mechanism per shot (plunger, spring, brass contacts, glowing bulb circuit) so any viewer grasps the physics in 0.5 seconds muted · don't use dense textbook clutter.

## Structures Considered (Escape First Idea)
1. **Multi-habit childhood compilation ("5 Things Every Kid Did"):** rushed 5-second clips with no mechanism or twist.
2. **One-Object Slow-Close Suspense -> Macro Switch Cutaway -> Wide-Open Finger-Press Twist Loop (Chosen):** focuses 100% of the screen on ONE crisp hero object per act (the glowing fridge -> the spring switch -> the wide-open button press + playful OFF/ON disco toggle) for effortless clarity and maximum nostalgia payoff.
3. **First-person POV darkness fade only:** lacks the iconic retro fridge silhouette and mechanical "aha!" reveal.

**Chosen:** **Structure 2** because single-focal-subject framing guarantees buttery motion, zero visual clutter, instant muted understanding, and a deeply satisfying nostalgic twist.

## Dials
- **Clock:** `music` (`96 BPM`, `4/4`, `12 bars = 30.0 s`, `1 bar = 2.50 s`, `1 beat = 0.625 s`)
- **Continuity:** `one-object` + `reticle-zoom` + `top-down-cutaway` (the glowing retro fridge & its little white door switch anchor every scene)
- **Register:** `handmade` (quantized `360×640` 16-bit pixel art, 4×4 Bayer dithering, crisp 1-vpx `#0B0F26` outlines, smooth `60 fps` kinematics)
- **Text policy:** `hero` (feathered top HUD scrim `y=66..194`; all callouts/pills at `scale=2` = `42 px @ 1080p` for crisp phone readability)
- **Constant the eye holds:** The warm golden **Fridge Light** vs deep midnight kitchen indigo.
- **Palette:** `midnightAcoustic` (`#0F163B` / `#152052` deep midnight navy, warm cream/gold `#FDD13F` / `#FFF3C4` fridge glow, mint `#58F07A` victory accent, ice `#9ED5FF` glass/switch highlight, coral `#FF6B7D` missed-it alert).

## Arc
- **Act 1 — The Midnight Mission (`0.00–10.00 s`, `scene-fridge`):**
  - **Hook (`0.00–3.75 s`):** Frame 0 opens alive with ONE giant retro cream-mint 16-bit refrigerator wide open (`65°`), pouring a radiant Bayer-dithered golden light wedge across the dark checkered midnight kitchen floor (`55° -> 28°` smooth close).
  - **Closer (`3.75–7.50 s`):** Door creeps painfully slow (`28° -> 4°`), light wedge narrows into a tense golden slit; two cute wide pixel eyes peek intently beside the crack as a clean `OPEN` degree meter ticks down (`20° -> 8° -> 3°`).
  - **Missed It (`7.50–10.00 s`):** At `7.50 s` (`2°` left — almost shut!), the light snaps **PITCH DARK** (`CLICK!` `sfx-clack.wav`), eyes blink in disappointed `-_-` (`ALMOST THERE... TOO LATE!`), then a cyan zoom reticle `[ ]` locks tightly onto the little white button on the fridge's inner door frame (`9.1–10.0 s`).
- **Act 2 — The Hidden Mechanism (`10.00–18.125 s`, `scene-switch`):**
  - **Reveal (`10.00–14.375 s`):** Giant, crystal-clear macro cutaway of ONE object: the **Spring-Loaded Door Switch** mounted in the fridge frame, wired directly to a glowing yellow **Fridge Bulb** icon at the right! Zero clutter!
  - **95% Trigger (`14.375–18.125 s`):** The rubber fridge door seal smoothly slides in from the left, compressing the little coil spring (`0% -> 50% -> 95%`). Right at **`95%` (`16.25 s`)** — BEFORE the door touches the frame — the internal brass contact snaps open (`sfx-clack.wav`), breaking the glowing wire circuit and turning the bulb **OFF** (`CLICKS OFF AT 95%`)!
- **Act 3 — Mission Complete Twist & Nostalgia Loop (`18.125–30.00 s`, `scene-payoff`):**
  - **Setup (`18.125–20.00 s`):** Crisp `0.25 s` top-down cyan cutaway sweeps back onto the **WIDE-OPEN** brightly glowing fridge (`100%` open!). A smooth pixel fingertip glides cleanly into frame and hovers right over the little white door-frame switch during **`0.60 s` true silence (`19.35–19.95 s`)** (`FOUND IT...`).
  - **Hero Twist (`20.00–23.75 s`, `hero.t = 20.00 s` = `66.7%`):** On `20.00 s` (`sfx-payoff.wav`, loudest 100 ms!), the fingertip presses the secret button straight in -> **`CLICK!`** -> the **ENTIRE WIDE-OPEN FRIDGE INSTANTLY PLUNGES INTO PITCH DARKNESS** right in front of your eyes! Golden celebration sparkles pop (`CAUGHT IT!`), and from `21.25–23.75 s` the fingertip playfully clicks the button `ON -> OFF -> ON -> OFF` like a childhood light-switch disco!
  - **Comment Prompt (`23.75–26.875 s`):** Fridge pulses warmly while the fingertip rests beside the button (`HOW OLD WHEN YOU FOUND IT? COMMENT!`) with a crisp pulsing `DROP YOUR AGE!` pill cleanly above `y <= 73%`.
  - **Seamless Loop (`26.875–30.00 s`):** Fingertip glides cleanly out of frame, fridge light clicks bright `ON`, and the door smoothly glides back to its exact Frame-0 opening angle & velocity (`65°`, `f(0) === f(30.0)`)!

## Sound Plan
- **Source:** `node engine/sfx-synth.mjs` (`48 kHz stereo`, `audioMood: "cozy"`, `96 BPM`, `12 bars = 30.0 s`, warm F Major 7 lo-fi marimba-triangle chords).
- **Silences:** `19.35–19.95 s` (`0.60 s` true silence immediately before `hero.t = 20.00 s`).
- **Loudest 100 ms:** `20.00 s` (`sfx-payoff.wav`, `gain: 1.0`).

## Truth & Honesty
- Everyday household refrigerator door switches are real normally-closed momentary push-button switches that break the interior lamp circuit just before the door gasket seals (`FACTS.md`).
- Macro internal switch cutaway is explicitly labelled `SCHEMATIC` at `42 px @ 1080p` (`scale = 2`).
