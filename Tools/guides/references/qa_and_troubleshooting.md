# Visual QC, Failure Modes & Troubleshooting Checklist (Supplement)

Use this reference when a chosen `SKILL/<package>/` does not include a dedicated QA or troubleshooting document.

---

## 1. Pre-Render Visual Inspection (Stills First, Never Blind Final Render)
Inspect preview stills (or a 6–16 panel contact sheet) **before** running a full-resolution final render:
1. **Opening hook (`0.0s–3.0s`):** Check frames at `0.0s`, `0.5s`, `1.5s`, `3.0s` — subject must be sharp, centered, well-lit, and readable with zero blank/black start frames.
2. **Framing & clipping:** No camera stuck inside walls/props/trees, no backs of heads during key dialogue, no cut-off heads or floating feet on walking characters.
3. **Typography & Safe Zones:** Captions and HUD fit strictly inside safe zones (`camera_and_framing_grid.md`), zero overflowing text boxes, zero clipped words, strong contrast against background.
4. **Optional Pre-Render Impeccable Audit:** Remember to ask the user `(Yes/No)` before final render whether to run `impeccable` on preview stills / HTML / UI cards / thumbnail.

## 2. AI-Generated Shot Regen Checklist (for `handdrawn-cinema` / Hybrid AI Assets)
Regenerate any shot immediately if you spot:
- Face/outfit/hair drift breaking Character Lock.
- Melted hands, extra limbs, morphing background architecture, or garbled nonsense text inside the scene.
- Flickering exposure or mismatched lighting palette compared to neighboring shots in the same location.

## 3. Post-Render Technical Verification
Run the package's built-in video checker first (if any); otherwise ask user `(Yes/No)` to run:
```powershell
python "Tools/pipeline/qc/qc_render.py" "Project/<N>_project/<final.mp4>"
```
Verify these hard pass criteria:
- **Resolution & FPS:** Exact target (`1080x1920` or `1920x1080`, constant `24`/`30`/`60 fps`, `h264`, `yuv420p`, `+faststart`).
- **Audio sync & duration:** Video duration matches VO + intentional intro/outro padding within `<= 0.15s`; no clipped final syllable.
- **Loudness:** Integrated loudness near **`-14.0 LUFS`** (`-16.5` to `-12.0 LUFS`) and True Peak **`<= -1.0 dBTP`** (no clipping/distortion).
- **Loop check (looping styles only):** `frame_0` matches `frame_last` cleanly with zero audio click at seam.

## 4. Common Failure Fixes
| Symptom | Likely Cause | Fix |
|---|---|---|
| Captions drift out of sync | Unchecked auto-transcript or mismatched `fps`/offset | Verify `words.json` against VO with `silencedetect`; fix proper nouns & offset before final render |
| Flickering 3D meshes / z-fighting | Coplanar overlapping surfaces or unseeded noise | Offset surfaces by `>= 0.01` units; replace `Math.random()` with seeded deterministic noise |
| Blank/black frames in Chrome render | Font/image not loaded before frame capture or WebGL context lost | Await `document.fonts.ready` + image decode; cap concurrency / render in smaller chapters |
| Concat audio desync on multi-chapter video | Mismatched sample rate or missing audio track in one chapter | Re-encode all chapters with identical `-r <fps> -pix_fmt yuv420p -ar 48000 -ac 2` before concat |
| `ModuleNotFoundError: faster_whisper` | Invoked default Python 3.15 instead of isolated Playwright Python 3.13 | Run via `"Tools/runtimes/playwright/pw_python.cmd"` (bundles Python 3.13.12 + `faster-whisper` + `edge-tts` + `Pillow` + `Playwright`) |

## 5. Video Accessibility & Flash Safety (Cherry-Picked for Video Only)
> Do **NOT** add `@media (prefers-reduced-motion: reduce)` to offline video capture templates — it can blank animations in headless Chrome/Playwright if OS reduced-motion is enabled. Apply these video-safe rules instead:
- **Photosensitivity / flash limit:** Never flash high-contrast full-frame strobes or saturated red flashes more than **`3` times per second** (`<= 3 Hz`). Soften impact flashes with brief `<= 150ms` decay and lower opacity.
- **Subtitle & HUD contrast:** Maintain `>= 4.5:1` contrast (white/yellow text over dark semi-opaque pill or crisp outline/shadow) and `>= 1.0–1.5s` dwell time on multi-word text cards so viewers can read comfortably.
- **Color-blind clarity:** Never encode chart/diagram states by red-vs-green color alone; pair color with labels, shapes, line dashes, or direct value callouts.

## 6. HTML/Browser Render Capture Performance (Without Overriding Package FPS)
> Respect each `SKILL/<package>/`'s native frame rate (`24`, `30`, or `60 fps` — and `30 fps` cap on `>10 min` 3D renders). Use these GPU-compositor tips to speed up Playwright / HyperFrames / Remotion frame capture and eliminate jitter:
- **Animate compositor properties (`transform`, `opacity`)** instead of layout-triggering properties (`width`, `height`, `top`, `left`, `margin`).
- **Avoid per-frame `box-shadow` / heavy `filter: blur()` animation:** Rasterize shadows once on a static pseudo-element (`::after`) and animate its `opacity` instead.
- **Batch DOM reads before writes:** Read all `getBoundingClientRect()` / `offsetWidth` values before mutating styles to avoid synchronous layout thrashing during frame loops.
- **Use `will-change: transform` sparingly:** Apply only on actively moving hero layers, never blanket-apply to hundreds of nodes (wastes headless GPU memory).
