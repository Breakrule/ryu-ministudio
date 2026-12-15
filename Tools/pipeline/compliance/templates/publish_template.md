# Publish Package — <Episode Title>

> Copy to `Project/<N>_project/publish.md` and replace every `<...>` placeholder before delivery.
> Whole-Package Rule: Title, Thumbnail, Description, Tags, Audio Credits, and Synthetic Disclosure are audited together (`Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`).

## 1. Video Spec
- **File:** `<final_video.mp4>`
- **Style:** `<style-id>`
- **Resolution & FPS:** `<1080x1920 @ 24/30/60fps | 1920x1080>`
- **Duration:** `<XX.Xs>`
- **Audio Mix:** `<Original procedural / CC0 BGM + earshot/real-sound SFX + VO (-14.0 LUFS, <= -1.0 dBTP)>`
- **Altered or Synthetic Content Disclosure (YouTube):** `<No — stylized original procedural animation | Yes — contains AI-generated visuals/voices disclosed in YouTube Studio>`

---

## 2. Title Options (Clean Zone & Zero-Trademark Verified)

> Zero profanity, zero gore/dark buzzwords (`murder`, `suicide`, `gore`, `blood`, `pembunuhan`, `darah`, `mayat`), and zero third-party trademarks/creator names (`Roblox`, `Minecraft`, `Kurzgesagt`, `Zelva`, etc.).

**Primary (Recommended YouTube / Shorts / Reels):**
> `<Primary clean high-CTR title>`

**Alternative 1 (Curiosity Gap):**
> `<Alternative clean title 1>`

**Alternative 2 (Search / Evergreen):**
> `<Alternative clean title 2>`

---

## 3. Thumbnail Compliance Check
- **Files:** `thumbnail_9x16.png` *(and/or `thumbnail_16x9.png`)*
- **On-Thumbnail Text (exact copy):** `<Exact headline text rendered on thumbnail — max 3-5 clean words>`
- **Visual Safety Verification:**
  - [ ] Atmospheric / stylized / symbolic visual only (zero realistic blood, gore, wounds, or realistic weapon impact)
  - [ ] Text and hero visual match Frame 0 and the opening 15 seconds with zero clickbait mismatch

---

## 4. Description / Caption

### YouTube (Long / SEO — Clean Framing)
<Opening 2 lines reinforce the clean curiosity hook without dark buzzwords or profanity.>

<Concise episode breakdown / story summary written in natural human voice (CHEATSHEET.md verified).>

<Interactive viewer prompt matching the video's interactive mechanic (A/B dilemma, easter-egg hunt, or next-topic vote).>

**Audio & Asset Credits (Provenance: `assets/ASSET_MANIFEST.json`):**
- Music: `<Original procedural score via Mini Studio compose_bgm.py | Track — Artist (CC0 / CC-BY URL)>`
- SFX: `<Original procedural foley via earshot / package synth | Source (CC0 / CC-BY URL)>`
- Fonts & Libraries: `<SIL OFL bundled fonts (Tools/vendor/fonts/) & MIT libraries>`
- Visuals & Animation: Original animation crafted in Mini Studio (`Project/<N>_project`)

`#Tag1 #Tag2 #Tag3 #Tag4 #Tag5`

### YouTube Shorts / Reels / TikTok (Concise)
<Short advertiser-safe hook matching the first 15 seconds.>

<1-2 punchy lines + direct interactive question for comments.>

`#tag1 #tag2 #tag3 #tag4 #tag5 #shorts #reels`

---

## 5. Tags (Copy-Paste — Clean Keywords Only)

`<comma-separated clean SEO tags — zero shock/gore/profanity/trademark tags>`

---

## 6. Quality, Firewall & Optional Green-Dollar Sign-Off

```powershell
# Copyright & license firewall (run on every project)
python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project"

# Optional Stage B Green-Dollar review (run if user approves Yes/No)
python "Tools/pipeline/compliance/check_green_dollar.py" "Project/<N>_project" --report "Project/<N>_project/verify/compliance_report.md"
```

| Gate | Status (`PASS` / `PENDING_USER` / `SKIPPED`) | Evidence / Notes |
| :--- | :--- | :--- |
| **Director QA (`qa_video.py` / `qc_render.py`)** | `<PASS>` | `verify/qc_report.md` / `verify/qa/report.md` |
| **Independent Critic Subagent (`>=8/10`, 0 P0)** | `<PASS>` | `verify/REVIEW.md` |
| **Episode DNA Uniqueness (`episode_ledger.py`)** | `<PASS>` | `Project/STUDIO_LEDGER.json` |
| **Zero-Copyright Asset Firewall (`asset_firewall.py`)** | `<PASS>` | `assets/ASSET_MANIFEST.json` |
| **Green-Dollar Whole-Package Review (Optional)** | `<PENDING_USER>` | `verify/compliance_report.md` |
