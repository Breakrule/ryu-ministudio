# Publish Package — <Episode Title>

> Copy to `Project/<N>_project/publish.md` (auto-created by `scaffold_project.py`) and replace every `<...>` placeholder before delivery.
> Whole-Package Rule: Title, Thumbnail, Description, Pinned Comment, Tags, Audio Credits, COPPA, and Synthetic Disclosures are audited together (`Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`).

## 1. Video Spec & Platform Disclosures
- **File:** `<final_video.mp4>`
- **Format & Aspect:** `<Shorts 9:16 (<=60s) | Mid/Long-Form 16:9 (1-10m / >10m) | Serial Multi-Part>`
- **Style:** `<style-id>`
- **Resolution & FPS:** `<1080x1920 @ 24/30/60fps | 1920x1080 @ 24/30/60fps>`
- **Duration:** `<XX.Xs>`
- **Spoken Language & Subtitles (`.srt`):** `<Silent / Burned Captions Only | Indonesian + id.srt | English + en.srt>` *(upload locked `.srt` on VO videos so auto-ASR never mishears `0:00–0:15` words)*
- **Audio Mix:** `<Original procedural / CC0 BGM + earshot/real-sound SFX + VO (-14.0 LUFS, <= -1.0 dBTP, 48 kHz stereo)>`
- **Audience / COPPA ("Made for Kids"):** `No — Not Made for Kids (General / Adult Audience)` *(mandatory check for 2D/3D/pixel/clay animation so personalized ads, comments, pinned comments, & A/B testing stay enabled)*
- **Cross-Platform Synthetic / AI Media Disclosures:**
  - **YouTube Studio (`Altered or Synthetic Content`):** `<No — stylized original procedural animation | Yes — depicts realistic AI-altered person, place, or real-world event>`
  - **TikTok (`AIGC` Toggle):** `<Off — stylized procedural animation | On — realistic AI voice/visuals or commercial synthetic avatar>`
  - **Instagram / Meta Reels (`AI Info` & C2PA):** `<Off — zero photorealistic AI / C2PA assets | On — contains realistic AI media (keep C2PA headers intact; unlabeled realistic AI loses Explore/Reels reach)>`

---

## 2. Title & A/B/C Packaging (Clean Zone & Zero-Trademark Verified)

> Zero profanity, zero gore/dark buzzwords (`murder`, `suicide`, `gore`, `blood`, `pembunuhan`, `darah`, `mayat`), and zero third-party trademarks/creator names (`Roblox`, `Minecraft`, `Kurzgesagt`, `Studio Ghibli`, `Sims`, `PlayStation`, `Vox`, etc.).
> Rule: Keep Shorts primary title `<= 50-60 chars` so it does not truncate on the Shorts shelf. On Long-Form `16:9`, test all 3 macro variants in YouTube Studio *Test & Compare* (winner chosen by Watch-Time Share, not raw CTR).

**Primary (Recommended — `<= 50-60 chars` for Shorts shelf):**
> `<Primary clean high-CTR title>`

**Alternative 1 (Curiosity / Information Gap — Test & Compare B):**
> `<Alternative clean title 1>`

**Alternative 2 (Contradiction / Search Evergreen — Test & Compare C):**
> `<Alternative clean title 2>`

- **Shorts -> Long-Form Funnel (`Related Video` in YouTube Studio):** `<Target long-form video / series episode, or N/A>` *(only clickable link allowed on YouTube Shorts)*

---

## 3. Thumbnail Compliance & CTR Synergy
- **Files:** `thumbnail_9x16.png` *(and/or `thumbnail_16x9.png`; for Shorts mobile upload, pick Frame `0.00s` or key poster timestamp)*
- **On-Thumbnail `COVER_TEXT` (`<= 4` words, ZERO words repeated from Title options):** `"<MAX 4 CLEAN WORDS>"`
- **Thumbnail Visual Concept (Faceless, 1–2 bold objects/silhouettes):** `<Primary visual concept — plus optional Variant B/C concepts if running 16:9 Test & Compare>`
- **Visual Safety & Anti-Clickbait Verification:**
  - [ ] Atmospheric / stylized / symbolic visual only (zero realistic blood, gore, wounds, self-harm silhouettes, or realistic weapon impact)
  - [ ] Zero word overlap between `COVER_TEXT` and Primary Title (complements title instead of repeating it)
  - [ ] Text and hero visual match Frame 0 and the opening 15 seconds with zero clickbait bounce

---

## 4. Description, Verified Sources & Pinned Comment

### YouTube (Long / SEO — Clean Framing)
<Opening 2 lines (<= 140 chars) reinforce the clean curiosity hook above the "...more" fold without dark buzzwords or profanity.>

<Concise episode breakdown written in natural human voice (Tools/standalone/humanizer/CHEATSHEET.md — zero "In today's video" / "Let's dive in" clichés).>

**Verified Sources & Notes (`src/FACTS.md` — YPP Authenticity & E-E-A-T):**
- <Primary paper / dataset / archive citation from src/FACTS.md, or "Fictional parable / comedy vignette — illustrative scenario." Add "Educational content only; not financial/medical/legal advice." when applicable.>

**Chapters (`1–10 min` / `>10 min` only — replace with `N/A (Short <60s)` on Shorts; must start at `00:00`, `>= 3` chapters, `>= 10s` each):**
- `00:00` <Chapter 1 — Hook / Anomaly>
- `01:00` <Chapter 2 — Mechanism / Escalation>
- `02:15` <Chapter 3 — Payoff / Resolution>

**Audio & Asset Credits (Provenance: `assets/ASSET_MANIFEST.json` — print via `asset_firewall.py --credits`):**
- Music: `<Original procedural score via Mini Studio | Track — Artist (CC0 / CC-BY URL)>`
- SFX: `<Original procedural foley via earshot / package synth | Source (CC0 / CC-BY URL)>`
- Voiceover: `<Silent / Captions-only | Local studio TTS / Human VO>`
- Fonts & Libraries: `<SIL OFL bundled fonts (assets/vendor/fonts/) & MIT libraries>`
- Visuals & Animation: Original animation crafted in Mini Studio (`Project/<N>_project`)

`#Tag1 #Tag2 #Tag3` *(3–5 niche hashtags max; YouTube displays top 3 and penalizes >15)*

### YouTube Shorts / Reels / TikTok (Concise)
<Short advertiser-safe hook matching the first 15 seconds.>

<1 line setup + direct question driving comments/rewatches.>

`#tag1 #tag2 #tag3 #shorts #reels`

### Pinned Comment (Post & Pin Immediately After Upload)
> `<Copy-pasteable interactive prompt matching timeline.json interactive_mechanic: prediction check, 0:00 rewatch clue hunt, A/B dilemma, or next-topic vote — must stay 100% Clean-Zone safe>`

---

## 5. Tags (Copy-Paste — Clean Keywords Only, `<= 500` chars total)

`<comma-separated clean topic keywords — zero shock/gore/profanity/trademark/kid-nursery tags>`

---

## 6. Quality, Firewall & Green-Dollar Sign-Off

```powershell
# Auto-print formatted credits from ASSET_MANIFEST.json / openverse_provenance.json
python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project" --credits

# Copyright & license firewall (mandatory P0 on every project)
python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project" --strict

# Stage B Green-Dollar Whole-Package review
python "Tools/pipeline/compliance/check_green_dollar.py" "Project/<N>_project" --report "Project/<N>_project/verify/compliance_report.md"
```

| Gate | Status (`PASS` / `PENDING_USER` / `SKIPPED`) | Evidence / Notes |
| :--- | :--- | :--- |
| **Director QA (`qa_video.py` / `qc_render.py`)** | `<PASS>` | `verify/qc_report.md` / `verify/video_director_qa/report.md` |
| **Independent Critic Subagent (`>=8/10`, 0 P0)** | `<PASS>` | `verify/REVIEW.md` |
| **Episode DNA Uniqueness (`episode_ledger.py`)** | `<PASS>` | `Project/STUDIO_LEDGER.json` |
| **Zero-Copyright Asset Firewall (`asset_firewall.py`)** | `<PASS>` | `assets/ASSET_MANIFEST.json` |
| **COPPA & Cross-Platform AI Disclosure Check** | `<PASS>` | Section 1 (`Not Made for Kids` + YT/TikTok/Meta flags set) |
| **Green-Dollar Whole-Package Review** | `<PENDING_USER>` | `verify/compliance_report.md` |
