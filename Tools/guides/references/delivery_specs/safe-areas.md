# Safe-Area Maps

Keep titles and key action inside the safe zone. The danger zones are where the platform draws its own UI on top of the video.

## 9:16 — Unified Mini Studio Worst-Case Safe Zone (`1080×1920`)

```
 0 ┌──────────────────────────┐  ← top 250px: handle, close, tabs
   │░░░░░ TOP UI DANGER ░░░░░░│
250├──────────────────────────┤
   │                          │
   │  SAFE BOX: x 60..885px   │ ← keep ALL titles, captions, HUD,
   │            y 250..1500px │   and hero faces inside this box
   │                       ░░░│
   │                       ░░░│ ← right 195px rail (x 885..1080):
   │                       ░░░│   Like / Comment / Share / Remix
1500├─────────────────────────┤
   │░░░ BOTTOM UI DANGER ░░░░░│ ← bottom 420px: caption, handle,
1920└─────────────────────────┘   audio ticker, progress scrubber
```

Rules:
- Unified studio safe box: **`x: 60..885px`, `y: 250..1500px`** (`825×1250px` usable core — matches `qc_render.py` & `canvas_polish_kit.js`).
- Keep burned-in captions inside `y: 1220..1480px`, `x: 60..885px`.

## 4:5 — IG Feed (1080×1350)

```
┌──────────────────┐
│   light top pad  │
│                  │
│   SAFE (most of  │ ← minimal UI overlay; small bottom
│   the frame)     │   caption/like row may sit just under
│                  │
│░░ slight bottom ░│
└──────────────────┘
```
Light side margins (~5%) keep text off the rounded crop.

## 1:1 — Square (1080×1080)

```
┌────────────────────┐
│  ~5% margin all     │
│ ┌────────────────┐  │
│ │   TITLE-SAFE   │  │
│ │                │  │
│ └────────────────┘  │
└────────────────────┘
```
Keep critical content inside a ~5% inset on all sides.

## 16:9 — Broadcast (1920×1080)

```
┌────────────────────────────────────┐  edge of frame
│  ┌──────────────────────────────┐  │  action-safe 93%
│  │  ┌────────────────────────┐  │  │
│  │  │     TITLE-SAFE 90%     │  │  │ ← all text inside here
│  │  │                        │  │  │
│  │  └────────────────────────┘  │  │
│  └──────────────────────────────┘  │
└────────────────────────────────────┘
```
- Title-safe: inner 90% → ~96px L/R, ~54px T/B margins.
- Action-safe: inner 93%.
- Nothing legally required (supers, disclaimers) outside title-safe.

## OOH / signage

No fixed standard — use the vendor's pixel-exact template and bleed.
Assume distance viewing: oversize type, maximize contrast, avoid thin
strokes and edge-hugging elements.

## Quick pixel reference (margins)

| Ratio | Frame | Top danger | Bottom danger | Side danger |
|---|---|---|---|---|
| 9:16 | 1080×1920 | `250px` (`y<250`) | `420px` (`y>1500`) | Left `60px`, Right `195px` (`x>885`) |
| 16:9 broadcast | 1920×1080 | title-safe 54px | 54px | 96px |
| 1:1 | 1080×1080 | ~54px | ~54px | ~54px |
