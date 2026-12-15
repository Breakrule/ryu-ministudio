# Publish Package — Midnight to Sunrise on the Night Train (YouTube Short)

> Every surface below (Title, Thumbnail, Description, Tags, Audio Credits) is audited together under the **Whole Package Rule** (`Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`).

## 1. Video Spec
- **File:** `night_train_short.mp4`
- **Style:** Direct 9:16 Highlight Cut (Pixel-Art Ambient Journey)
- **Resolution & FPS:** `1080x1920 @ 24fps`
- **Duration:** `49.0s`
- **Audio Mix:** Source ambient rain & train track soundscape, 2-pass normalized to `-14.0 LUFS` (`-1.5 dBTP`)

---

## 2. Title Options (Clean Zone Verified)

**Primary (Recommended YouTube Shorts):**
> `Midnight to Sunrise from a Cozy Night Train Window #shorts`

**Alternative 1 (Curiosity / Mood):**
> `1 Hour on a Rainy Night Train in 49 Seconds #shorts`

**Alternative 2 (Search / Evergreen):**
> `Cozy Pixel Art Night Train Journey — Rain, Snow & Sunrise #shorts`

---

## 3. Thumbnail Compliance Check
- **Files:** `thumbnail_9x16.png`
- **On-Thumbnail Text (exact copy):** *(none — clean aesthetic pixel-art still)*
- **Visual Safety Verification:**
  - [x] Cozy stylized pixel-art scenery only (zero violence, gore, or sensitive imagery)
  - [x] Visual directly matches the Short's snowy village window scene with zero clickbait mismatch

---

## 4. Description / Caption

### YouTube Shorts (Concise)
Watch an entire overnight train ride unfold in 49 seconds — from neon city lights and rainy pine forests to a snowy midnight village and golden morning sunrise.

Put on your headphones, take a breath, and tell me which window view feels the coziest to you.

**Audio & Asset Credits:**
- Video & Audio Source: `night_train_00-60.mp4` (user-supplied workspace footage, curated & 9:16 mastered in `Project/9_project`)

`#nighttrain #pixelart #cozyvibes #lofi #ambience #rainyday #shorts`

---

## 5. Tags (Copy-Paste — Clean Keywords Only)

`night train, pixel art, cozy ambience, rainy train window, snow train, lofi aesthetic, relaxing shorts, midnight to sunrise, train sounds, sleep ambience, study vibes`

---

## 6. Green-Dollar Compliance Sign-Off

Run before upload (optional):
```powershell
python "Tools/pipeline/compliance/check_green_dollar.py" "Project/9_project" --report "Project/9_project/verify/compliance_report.md"
```

| Pillar | Status (`PASS` / `REVIEWED`) | Notes |
| :--- | :--- | :--- |
| **1. Whole Package Alignment** | `REVIEWED` | Title, thumbnail, description, tags, and visuals all match cozy train ambience |
| **2. First 15 Seconds Clean Zone** | `REVIEWED` | Zero profanity, violence, or sensitive terms |
| **3. Stylized Violence Only** | `REVIEWED` | Peaceful scenery only; no violence of any kind |
| **4. YPP Originality** | `REVIEWED` | Custom 6-scene crossfade edit, reframed 9:16 composition, `-14 LUFS` mastered audio |
| **Automated Audit Report** | `PENDING` | Run `check_green_dollar.py` if requested by user |
