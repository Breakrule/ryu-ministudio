# Episode Script, Storyboard & Director Brief — <Episode Title>

> Copy to `Project/<N>_project/src/script_brief.md` (alongside `TREATMENT.md`, `FACTS.md`, and `timeline.json`).
> References: `Tools/director/STORYBOARD_ENGINE.md`, `Tools/director/CRAFT_POLISH_SPEC.md`, `Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`, `Tools/standalone/humanizer/CHEATSHEET.md`.

## 1. Episode Metadata & Whole-Package Alignment
- **Project Folder:** `Project/<N>_project`
- **Style ID:** `<style-id>` (from `.agents/skills/mini-studio/SKILL.md`)
- **Aspect / Spec:** `<9:16 1080x1920 @ 24/30/60fps | 16:9 1920x1080>`
- **Target Duration:** `<e.g., 45s>`
- **Language:** `<ID | EN>`
- **One-Sentence Spine:** `<Subject> faces <contradiction>, then <turn>, so viewer feels/discovers <payoff>.`
- **Working Title (Clean Zone & Zero-Trademark verified):** `<No profanity, no gore/dark buzzwords, no third-party brands>`
- **Thumbnail Visual Concept (Matches Frame 0):** `<Atmospheric/symbolic visual; <=4 clean words; zero realistic blood/weapons>`

---

## 2. 9-Dimension Episode DNA Lock (Validated via `episode_ledger.py`)
Run `python "Tools/director/episode_ledger.py" check ...` before coding (`>= 6/9` dims differ from prior project):
- **Style ID:** `<style_id>`
- **Story Structure (1 of 3 candidates; list 2 killed in TREATMENT.md):** `<mystery-box | mechanism-peel | before-after-turn | countdown-escalation | two-perspective-collision | parable-to-mirror>`
- **Hook Type (`0–3s` muted-readable):** `<paradox-question | cold-open-action | impossible-stat | visual-anomaly | myth-contradiction | countdown-threat>`
- **Palette Family:** `<palette_family + exact hexes>`
- **Lighting Mood:** `<golden-hour-rim | noir-chiaroscuro | overcast-matte-soft | moonlit-cyan-practical | warm-desk-tungsten | crisp-studio-daylight>`
- **Cast Archetype & Anchors:** `<archetype + 3–5 visual anchors per character>`
- **Camera Signature:** `<macro-tilt-shift-dolly | handheld-pov-breath | orbital-xray-cutaway | crane-parallax-sweep | match-cut-whip | locked-diorama-push>`
- **BGM Profile (`compose_bgm.py` / `real-sound`):** `<genre + key/scale + BPM + seed>`
- **Interactive Audience Mechanic:** `<binary-dilemma | prediction-pause | visual-easter-egg | vs-verdict | next-object-vote | seamless-loop-bridge>`

---

## 3. First 15 Seconds — CLEAN ZONE LOCK (`00:00` – `00:15`)
> **HARD RULE:** Zero profanity/slurs, zero graphic violence, zero dark buzzwords (`murder`, `suicide`, `gore`, `blood`, `pembunuhan`, `bunuh diri`, `darah`, `mayat`, `sadis`). Safe narrative framing only.

| Time | Beat | Spoken VO / On-Screen Text (`>=84px` hook) | Shot Size & Camera | Props / Set / Crowd | Lighting / Shadow / Texture | SFX / Music Cue | Guard (`Do Not...`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `00:00–00:03` | Muted Hook | `<Concrete sensory hook>` | `<Wide/Close + move>` | `<Hero prop + 3-plane depth>` | `<Key/rim + grounded shadow>` | `<Intro hit / bed>` | `<No blank frame 0>` |
| `00:03–00:08` | Curiosity Gap | `<Safe mystery/anomaly framing>` | `<Motivated cut/push>` | `<Planted clue / crowd life>` | `<Matte material honesty>` | `<Tick / foley>` | `<No repeated camera>` |
| `00:08–00:15` | Stakes Setup | `<Human stakes — clean>` | `<Angle shift>` | `<Interactive prop>` | `<Value separation>` | `<Transition cue>` | `<No safe-zone breach>` |

---

## 4. Main Body, Pre-Payoff Silence & Interactive Payoff (`00:15` – End)
> **VISUAL SAFETY:** Stylized/symbolic only. Zero realistic blood, wounds, or self-harm. Pattern interrupt every `2–4s`.

| Time | Beat | Spoken VO / Caption | Shot Size & Camera | Props / Set / Crowd | Lighting / Shadow / Texture | SFX / Silence | Guard (`Do Not...`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `00:15–00:24` | Escalation 1 | `<...>` | `<...>` | `<...>` | `<...>` | `<...>` | `<No static >3.5s>` |
| `00:24–00:32` | Midpoint Turn | `<...>` | `<...>` | `<...>` | `<...>` | `<...>` | `<No pose teleport>` |
| `00:32–00:34` | **Pre-Payoff Breath** | `<Pause / tension line>` | `<Slow hold / tight CU>` | `<Focus prop>` | `<Dramatic rim shift>` | **`>=0.4s` REAL SILENCE** | `<No music bed bleed>` |
| `00:34–00:40` | **Hero Climax** | `<Payoff reveal>` | `<Signature shot>` | `<Peak transformation>` | `<Peak contrast>` | `<Loudest non-VO hit>` | `<Zero collisions>` |
| `00:40–00:45` | **Interactive End / Loop** | `<Dilemma / poll / loop bridge>` | `<Callback to Frame 0>` | `<Clean poster frame>` | `<Resolved mood>` | `<Outro chord / seamless loop>` | `<No abrupt cut>` |

---

## 5. Pre-Production Gate Checklist
- [ ] `episode_ledger.py check` = **PASS** (unique DNA vs last 5 projects).
- [ ] `check_timeline.py timeline.json` = **0 error(s)** (hook by 3s, read times, terms, silence before hero).
- [ ] `FACTS.md` traces every on-screen number/claim (or marks `SCHEMATIC`).
- [ ] `Humanizer` pass done via `Tools/standalone/humanizer/CHEATSHEET.md` (zero AI-slop clichés).
- [ ] `ASSET_MANIFEST.json` initialized for 100% copyright-free assets (`ORIGINAL_PROCEDURAL` / `CC0` / `PDM` / `CC-BY` / `OFL` / `AI_GENERATED_ORIGINAL`).
