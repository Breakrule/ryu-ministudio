# FACTS.md — Claim & Number Traceability Gate

> Every number, comparison, or factual claim shown on screen in *The 5-Second Rule Has a Flaw* traces directly to the primary peer-reviewed source below.

| # | Claim as shown (screen) | Source (primary reference) | Quoted wording / basis | Date verified |
|---|---|---|---|---|
| 1 | `TRANSFER STARTS IN UNDER 1 SECOND` / `< 1 SEC` | Miranda, R. C., & Schaffner, D. W. (2016). "Longer Contact Times Increase Cross-Contamination of *Enterobacter aerogenes* from Surfaces to Food." *Applied and Environmental Microbiology*, 82(21), 6490–6496 (Rutgers University). | Bacterial cross-contamination can occur instantaneously (in `< 1 second` of contact); while longer contact times increase transfer, picking food up within 5 seconds does not prevent transfer. | 2026-12-11 |
| 2 | `2,560 TESTS` + `RUTGERS 2016` | Miranda & Schaffner (2016), *Appl. Environ. Microbiol.* (Rutgers University). | 2,560 total food-drop transfer measurements across 4 surfaces (stainless steel, ceramic tile, wood, carpet), 4 foods (watermelon, bread, buttered bread, gummy candy), 4 contact times (`< 1 s`, `5 s`, `30 s`, `300 s`), and replications. | 2026-12-11 |
| 3 | `MOISTURE MATTERS MORE THAN SPEED` | Miranda & Schaffner (2016), *Appl. Environ. Microbiol.* | Moisture content of the food was the strongest driver of bacterial transfer across tested scenarios, alongside surface topography. | 2026-12-11 |
| 4 | `WATERMELON HIT 97%` / `UP TO 97%` | Miranda & Schaffner (2016), *Appl. Environ. Microbiol.* | Watermelon (highest-moisture food tested) exhibited the highest bacterial transfer rates, reaching up to ~97% in tested scenarios. | 2026-12-11 |
| 5 | `GUMMY: LOWEST.` | Miranda & Schaffner (2016), *Appl. Environ. Microbiol.* | Gummy candy had the lowest transfer rates among the four foods tested (~0.1% to 62%, lower than bread, buttered bread, and watermelon). | 2026-12-11 |
| 6 | `TWIST: CARPET GAVE LEAST GERMS!` (`CARPET` < `STEEL / TILE`) | Miranda & Schaffner (2016), *Appl. Environ. Microbiol.* | Carpet exhibited lower bacterial transfer rates to dropped food compared with flat hard surfaces (stainless steel and ceramic tile), because tufted fibers reduce direct flat contact area with food. | 2026-12-11 |

## Measured / Computed Values
| Value | Method | File |
|---|---|---|
| `1080×1920` (`360×640` × `3×` nearest-neighbor) | `PixelBuffer` integer upscale | `engine/pixel-renderer.js` |
| `30.0 s` = `16 bars @ 128 BPM` (`1,800` frames @ `60 fps`) | Exact 4/4 bar math (`16 × 240 / 128`) | `timeline.json` |

## Illustrative / Schematic Elements (Labelled on Screen >= 24 px)
- **Food comparison bar chart (`scene-moisture`):** Relative bar heights illustrate the measured rank order (`WATERMELON` > `BREAD` > `GUMMY`) with `UP TO 97%` attached only after animation lands; explicitly labelled `RELATIVE RANK · RUTGERS 2016` at `24 px`.
- **Microscopic bacteria & carpet fiber cross-section (`scene-hook`, `scene-moisture`, `scene-twist`):** Stylized kawaii microbes and magnified fiber loops illustrate the physical contact-area mechanism, explicitly labelled `SCHEMATIC` at `24 px`.

## Not Claimed
- Does NOT claim food dropped on carpet is sterile or guaranteed safe to eat (only that carpet showed lower transfer rates than tile/stainless steel in the Rutgers study).
- Does NOT claim all bacteria species behave identically to the *Enterobacter aerogenes* surrogate tested by Miranda & Schaffner (2016).
- Does NOT claim time has zero effect (longer contact increases transfer, but `< 1 s` is already enough for contamination to begin).
