# FACTS.md — Claim & Number Traceability Gate

> Every number, date, comparison, or factual claim shown on screen (or spoken in VO) must trace to a row below before final render (`video-director` Principle 11). If there is no sourced row, keep the number off screen or label the visual explicitly as `SCHEMATIC` / `ILLUSTRATION` / `Example data`.

| # | Claim as shown (screen / voice) | Source (URL or primary reference) | Quoted wording / basis | Date verified |
|---|---|---|---|---|
| 1 | `<e.g., 4x4 Bayer matrix uses 16 ordered thresholds across 4 color tones>` | `<Bayer, B. E. (1973), "An optimum method for two-level rendition of continuous-tone pictures", IEEE ICC>` | `<16-level ordered dither threshold matrix>` | `<YYYY-MM-DD>` |

## Measured / Computed Values
| Value | Method | File |
|---|---|---|
| `<e.g., 1080x1920 = 3x upscale of 360x640>` | `PixelBuffer` integer scale | `engine/pixel-renderer.js` |

## Illustrative / Schematic Elements (Labelled on Screen)
- `<element>`: `<why illustrative, exact label placed beside graphic at >= 24 px>`

## Not Claimed
- `<things the episode deliberately does not assert>`
