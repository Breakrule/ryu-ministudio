# Camera Grammar, Framing & Safe-Zone Grid (Supplement)

Use this reference when a chosen `SKILL/<package>/` lacks dedicated camera grammar, layout grid, or platform safe-zone docs.

---

## 1. Platform Safe-Zone Grids

### Vertical `9:16` (`1080x1920` — Unified Worst-Case Safe Zone for Shorts, Reels & TikTok)
- **Top danger zone (`y = 0..250px`):** Platform tabs, camera notch, status bar. Keep titles/HUD below `y = 250px`.
- **Bottom danger zone (`y = 1500..1920px`):** Channel handle, video description, audio ticker. Keep burned-in captions inside **`y = 1220..1480px`** (`64%–77%`) or upper-middle clear band.
- **Right danger zone (`x = 885..1080px`, `195px` right rail):** Like / Comment / Share / Remix buttons across TikTok/Reels/Shorts. Never place callout labels, chart values, or faces flush right.
- **Primary Safe Action Box (Single Studio Standard):** **`x: 60..885px`, `y: 250..1500px`** (matches `qc_render.py` & `Tools/director/canvas_polish_kit.js`).

### Landscape `16:9` (`1920x1080` — YouTube Mid-Form / Long-Form)
- **Outer title-safe margin:** `5%` (`96px` left/right, `54px` top).
- **Bottom scrubber / CC danger zone:** bottom `12%` (`y = 950..1080px`) — keep lower-third titles and burned captions above `y = 940px`.

---

## 2. Shot Size by Story Beat
| What the Line Does | Shot Size | Purpose |
|---|---|---|
| New location, chapter start, crowd, scale | **Wide / Establishing** | Orients viewer immediately (`<= 2s` in new place) |
| Narration, interaction, explanation | **Medium / 2-Shot** | Default workhorse; shows character + context together |
| Emotional turn, punchline, secret reveal | **Close-Up / Push-In** | High emphasis — use selectively (`15–30%` of shots), never every line |
| Evidence, number, object detail, clock, text | **Insert / Cutaway Card** | Breaks visual monotony and proves the spoken claim visually |

## 3. Motivated Camera Motion & Layout Rules
- **Every move has a reason:** Push-in for tension/focus, pull-back for surprise context reveal, pan/track to follow action, micro-shake (`<= 0.25s`) only on physical impact.
- **Never cut identically twice in a row:** Change shot size by at least one step (e.g. Wide -> Medium Close) or change angle/composition when cutting within the same place so cuts feel intentional, not like jump-cut glitches.
- **Visual hierarchy for cards/HUD/explainers:**
  - Max **1 focal point** + **1 supporting label** per beat.
  - Contrast ratio >= `4.5:1` for readable body text and >= `3:1` for large bold display captions (use dark drop-shadow or subtle scrim behind text over busy scenes).
  - Leave generous breathing room (`35%+` clean negative space) so frames read cleanly on a small phone screen.
