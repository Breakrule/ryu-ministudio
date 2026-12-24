---
name: story-maker
description: "Phase 0 Creative Director & Viral Strategist for Mini Studio (Indonesian, English, or Silent Visual faceless videos across any niche). Provides Gate 0 -> 1-to-4 Sub-Topic split -> 10+10 anti-stale idea bank synced with episode_ledger.py, Retention Psychology Stack (Information Gap, Zeigarnik, Loss Aversion, TAPI/PADAHAL, Red Herring, Rewatch & Comment Triggers), Shorts <60s blueprint, ready-to-copy [TTS BUBBLE], high-CTR faceless packaging (3 A/B titles + <=4-word non-repeating cover text), and lazy-loaded horror prompt framework. Writes directly into Mini Studio Project/<N>_project/ canonical files."
---

# Story Maker — Phase 0 Ideation, Script & CTR Engine (Mini Studio)

Use this skill **before** `mini-studio` production whenever the user needs viral video ideas, a high-retention faceless script (`[TTS BUBBLE]`), CTR title/thumbnail packaging, or horror/folklore story prompts. Skip Phase 0 if the user already supplies a locked topic, script, and style.

## 0. Precedence & Single Source of Truth (Hard Invariants)
- **Style-Owned Rules First:** Never override native visual, camera, rig, or pacing rules of a chosen `SKILL/<package>/` bundle (`style_brief.py <style_id>`). Fill only upstream gaps (ideation, hook/VO script, CTR packaging).
- **Compliance SSOT:** Always obey `Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md` + `asset_firewall.py` + `FACTS.md`.
  - **0:00–0:15 Clean Zone + Titles/Thumbnails:** Zero profanity/slurs, graphic violence, or red-flag words (`pembunuhan`, `mayat`, `bunuh diri`, `darah`, `mutilasi`, `sadis`, `tewas`, `fatal`, `murder`, `gore`, `blood`, `suicide`, `corpse`).
  - Use safe algorithmic framing instead: `insiden misterius`, `hilang tanpa jejak`, `tak pernah kembali`, `mengalami nasib tragis`, `jebakan`, `sabotase`, `kerugian besar`, `kesalahan tersembunyi`.
  - Zero third-party trademarks or living creator names in titles, thumbnails, descriptions, tags, or visuals.
- **Anti-AI Voice SSOT:** Follow `Tools/standalone/humanizer/CHEATSHEET.md` (EN + ID casual conversational rhythm; zero robotic openers or clichés).
- **Lazy References (load only when needed):**
  - Worked ID Shorts & Long-form examples -> `references/examples.md`
  - Horror / Folklore / Dread prompt & model-sheet pipeline -> `references/horror-story-prompts.md`

---

## 1. Gate 0 — Lock Format, Language Mode & Niche (Ask Once)

Before generating ideas or drafting a script, ask only missing fields via `ask_question` (skip any field already given by the user):
1. **Format:** `Shorts (30–58s, 9:16)` | `Long-form (8–12 min, 16:9)` | `Serial Multi-Part (cliffhanger, 9:16 or 16:9)`
2. **Language & Voice Mode:** `Indonesian Faceless VO (casual ala tongkrongan)` | `English Faceless VO` | `Visual / Silent Comedy (No VO — HUD & props carry gag)`
3. **Topic / Niche:** Any niche (Mystery/Detective, Horror/Folklore, Finance/Business, Science/Tech/AI, History/Geo, Psychology, Relatable Comedy, etc.). If Horror/Folklore -> load `references/horror-story-prompts.md`.

---

## 2. Mode 0 — `1 Topic -> 4 Sub-Topics` & `10 + 10` Anti-Stale Idea Bank

1. **Check Studio History First:** Silently run `python "Tools/director/episode_ledger.py" history` so proposed ideas avoid repeating recent styles, hooks, structures, and palettes.
2. **Split `1 Topic -> 4 Contrasting Sub-Topics`:** Never brainstorm flat variations. Split every topic into 4 contrasting angles (e.g., *Mystery:* `Mini Whodunit | Spot the Liar | Escape Logic | Twist Casefile`; *Finance:* `Money Illusion | Real Strategy Autopsy | Myth vs Numbers | High-Stakes Scenario`; *Science/Tech:* `Hidden Mechanism | Myth Debunked | Paradox | What-If`; *Other:* `Contradiction | Case Study | Myth vs Fact | High-Stakes Bet`).
3. **Batch `10` First (`Ide 1–10`):** Spread evenly across all 4 sub-topics with 10 distinct settings, 10 distinct mechanisms, and 0 repeated twist patterns. Tag each idea with a real Mini Studio `style_id` from `Tools/REGISTRY.md` (e.g., `handdrawn-cinema`, `editorial-collage`, `ps1-retro-3d`, `clay-diorama-3d`, `iso-cozy-diorama`, `pastel-stickman-story`, `silhouette-psych-parable`, `physics-sim-arcade`, `fern-terrain-doc`, `scale-and-data-race`, `blob-comedy-skit`, `sims`, `kurzgesagt`, `vox`).

**Required Compact Format per Idea:**
- **Ide #N — `[Working Title]`**
  - **Sub-Topic & Setting:** `<Sub-Topic 1..4> — <unique setting>` | **Style Fit:** `<Mini Studio style_id>`
  - **Psychology Stack (`2–3`):** `<e.g., Information Gap + Zeigarnik + Loss Aversion>`
  - **Premise:** `<1 concrete sentence>`
  - **3 A/B Titles (Green-Dollar clean):** `(1) Curiosity/Gap` | `(2) Contradiction/Twist` | `(3) Loss Aversion/Challenge`
  - **Faceless Thumbnail:** `<1–2 bold visual objects/silhouettes, zero creator face>` | **COVER_TEXT (`<= 4` words, ZERO words repeated from Title):** `"<MAX 4 WORDS>"`
  - **Hook (`2–3s` Shorts / `15s` Long-form):** `<Click Confirmation + Zeigarnik Observation Mission + ... pause>`
  - **Retention Map:** `Red Herring` | `Rewatch Clue (planted at 0–5s)` | `TAPI / PADAHAL Payoff (or Cliffhanger)` | `Comment Trigger`
  - **CTR Reason:** `<1 sharp sentence>`

Stop after **Ide 1–10** and ask: generate **Ide 11–20** with fresh settings/twists, or lock `#N` to build?

---

## 3. Retention Psychology, Shorts `<60s` Blueprint & Faceless Packaging

### A. Psychology Attraction & Retention Stack (Pick `2–3` per Episode)
- **Click & Stop-Scroll:** `Loewenstein Information Gap` (clear expectation-vs-reality gap without spoiling), `Zeigarnik Open Loop` (1 specific observation mission at 0–5s), `Loss Aversion` (2x pull of avoiding hidden loss/trap), `Pattern Interrupt / Threat Bias`, `Social Proof / Status Trigger`.
- **Watch Time, Rewatch & Comments:** `Cognitive Dissonance (TAPI / PADAHAL)` (invert assumptions instead of flat "then... then..."), `Red Herring -> Fair-Play Payoff` (zero cheap fake clickbait), `Rewatch Clue Plant` (visual + verbal clue hidden in plain sight at 0–5s), `Peak-End Rule`, `Comment Trigger` (1-second guess pause or debate polarity).

### B. Shorts `<60s` (`9:16`) High-Retention Formula
- **First Line (`6–14` words):** Start immediately with a concrete noun or number inside the first `6` words; zero greetings/intros.
- **Sound-Off Grabber (`0–3s`):** `3–8` high-contrast on-screen words (`>= 84px`, `>= 7:1` contrast, not verbatim duplicate of VO).
- **The Promise (`<= 5.0s`):** Explicitly state what the viewer will discover/verify by the end.
- **Dense Beats (`2.2–3.0` wps):** Every sentence adds new concrete detail (`>= 2` physical/numeric details per `60s`).
- **Pre-Payoff Breath + Early Payoff:** Plant `0.4–0.7s` real silence before climax, open main payoff **before `85%` duration**, then clean cut (max 1 short rewatch/comment line; no long CTA).

### C. Spoken Voice & `[TTS BUBBLE]` Rules (VO Modes)
- **Indonesian VO:** Casual spoken rhythm (*ala tongkrongan* — `anehnya`, `masalahnya`, `coba deh`, `logikanya gini`, `nah`), alternating short fragments (`1–3` words) with `8–12`-word conversational lines. Spell numbers phonetically when helpful.
- **English VO:** Crisp spoken prose following `Tools/standalone/humanizer/CHEATSHEET.md`.
- **Clean `[TTS BUBBLE — READY TO COPY]` (`src/tts_script.txt`):** Spoken words ONLY (convert `[jeda]` -> `...` or `[short pause]`; optional ElevenLabs v3 tags like `[curious]`, `[tense]`, `[whispers]`, `[serious]`, `[sighs]` only when using ElevenLabs/Gemini TTS — strip brackets automatically if passing to `vo_pipeline.py` `edge-tts`/`sapi`). **Zero** video directions (`[zoom]`, `(SFX)`, `Beat 1:`, timestamps, or emojis).

---

## 4. Gate 1 (Lock) -> Direct Handoff into Mini Studio Production

Once the user picks an idea, confirm in **one quick checkpoint**:
1. Final **Mini Studio `style_id`** -> run `python "Tools/runners/style_brief.py" <style_id>` and read its `SKILL.md` + `Tools/director/DIRECTOR_CHEATSHEET.md`.
2. **TTS Engine Path:** Local studio (`vo_pipeline.py` -> auto `words.json`) OR External (`[TTS BUBBLE]` for ElevenLabs / Gemini TTS -> drop audio into `Project/<N>_project/assets/` -> align timestamps).
3. **Final CTR Packaging:** Selected Title, `<= 4`-word non-repeating `COVER_TEXT`, Thumbnail concept, and Hook.

### Direct Canonical Writes (Zero Redundant Handoff Wall)
Run `python "Tools/runners/scaffold_project.py" <style_id> --title "<Title>"` and `episode_ledger.py check ...`, then write directly into `Project/<N>_project/`:
1. **`src/TREATMENT.md`** (`<= 800` tok): 9 Episode DNA dims, One-Sentence Spine, **Psychology Stack & Retention Map** (`Red Herring`, `Rewatch Clue`, `Comment Trigger`), Interactive Mechanic, 3 Candidate Structures (Kill 2), and 9-column Storyboard table.
2. **`src/FACTS.md`**: Cite real sources (`VERIFIED`) for every number/claim, or explicitly mark `SCHEMATIC` / `ILLUSTRATION`.
3. **`src/tts_script.txt`** *(VO modes only)*: Clean `[TTS BUBBLE — READY TO COPY]` + spoken timing estimate (`~2.2 wps` dramatic / `~2.8 wps` explainer).
4. **`publish.md`**: `Title Primary`, `2 A/B Title Variants`, `Thumbnail Concept` + `COVER_TEXT` (`<= 4` words, zero word overlap with Title), `Description` + `Pinned Comment Trigger`, clean `Tags`, `YouTube Altered / Synthetic Content Disclosure` (`Yes`/`No`), and `Audio / Media Credits`.
5. **`src/timeline.json`**: Machine-verify via `python "Tools/director/storyboard_gate.py" "Project/<N>_project"` (`0` errors), then proceed directly to **`.agents/skills/mini-studio` Step 3 & Step 4** (CLI Audio -> Stage A Look Proof -> Render -> Stage B `director_gate.py` -> 9-Axis Critic -> `asset_firewall.py` -> `episode_ledger.py record`).
