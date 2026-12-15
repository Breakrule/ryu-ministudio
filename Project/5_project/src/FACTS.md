# FACTS.md — Claim & Mechanism Traceability Gate (`Project/5_project`)

> Every technical statement shown on screen in *Catching the Fridge Light* traces to standard residential refrigerator appliance engineering, and illustrative cutaway graphics carry explicit `SCHEMATIC` badges (`42 px @ 1080p`).

| # | Claim as shown (screen) | Source / Technical Basis | Basis / Notes | Date verified |
|---|---|---|---|---|
| 1 | `THE TRICK? A HIDDEN DOOR SWITCH INSIDE!` | Standard UL / IEC residential refrigerator door-interlock lamp switch (normally-closed momentary push-button switch mounted in the cabinet jamb). | Virtually all standard household refrigerators use a spring-loaded normally-closed push-button switch pressed by the door liner to open the lamp circuit when closed. | 2026-12-11 |
| 2 | `IT CLICKS OFF AT 95% BEFORE THE DOOR SHUTS` | Standard normally-closed plunger actuation travel (`~5–10 mm` actuation point prior to full magnetic gasket seal). | The plunger reaches its electrical break point slightly before the door gasket closes completely (`~95%` illustrative closure label; cutaway explicitly marked `SCHEMATIC`). | 2026-12-11 |
| 3 | `PRESS THE SECRET BUTTON · WIDE OPEN: CAUGHT IT!` | Direct manual actuation of the normally-closed plunger switch while the door remains open breaks the interior lamp circuit immediately. | Reproduces the classic real-world childhood discovery cleanly and safely. | 2026-12-11 |

## Measured / Computed Values
| Value | Method | File |
|---|---|---|
| `1080×1920` (`360×640` × `3×` nearest-neighbor) | `PixelBuffer` integer upscale | `engine/pixel-renderer.js` |
| `30.0 s` = `12 bars @ 96 BPM` (`1,800` frames @ `60 fps`) | Exact 4/4 bar math (`12 × 240 / 96`) | `timeline.json` |

## Illustrative / Schematic Elements (Labelled on Screen >= 42 px)
- **Macro Door-Switch Cross-Section (`scene-switch`):** Simplified plunger, coil spring, brass contacts, and bulb indicator explicitly labelled `SCHEMATIC` at `scale = 2` (`42 px @ 1080p`).

## Not Claimed
- Does not claim every modern smart/magnetic-reed-sensor refrigerator uses an exposed mechanical plunger (depicts the classic nostalgic mechanical push-button switch).
