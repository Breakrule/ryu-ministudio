# 08 — Automated QA, Framing Checks & Quantitative Style Gates

Never judge a render by gut feeling alone. Every episode MUST pass these hard quantitative & visual checks (`scripts/check_pov.py`) before final delivery.

---

## 1. Quantitative Lighting & Color Lock Table

Run `python "SKILL/pov-painted-3d/scripts/check_pov.py" --stills "<stills_dir>"` to measure every rendered mood frame against the 6-video *Lockdown* baseline:

| Mood Tag | Brightness (`/100`) | Shadow Area (`lum < 0.28`) | Saturation (`%`) | Contrast (`std`) | Min Ink % (`lum < 0.06`) | Failure Meaning if Out of Range |
|---|---:|---:|---:|---:|---:|---|
| `daylight` | `54–69` | `2–12%` | `18–34%` | `14–26` | `>= 0.8%` | Too dim = muddy setup; too saturated = cartoon plastic |
| `lockdown` | `19–33` | `56–82%` | `36–58%` | `10–25` | `>= 2.5%` | Too bright = kills horror; <30% sat = lifeless grey fog instead of rich indigo |
| `hallway` | `46–64` (wide) / `24–38` (CU) | `6–20%` (wide) / `35–55%` (CU) | `20–46%` | `20–32` | `>= 3.0%` | Low contrast = Entity silhouette fails to pop against EXIT backlight |
| `exterior` | `55–68` | `6–20%` | `30–46%` | `16–26` | `>= 0.8%` | Washed out = exposure too high or grass too pale |
| `twist` | `36–50` | `16–32%` | `16–30%` | `14–24` | `>= 1.2%` | Fails to signal sudden emotional chill if saturation didn't drop |

---

## 2. Automated 3D Collision & Visual Hard Gates (Inspect Every Still & Full 1 fps Contact Sheet)

0. **Automated Zero-Clipping Hard Gate (`kit/collision.js` + `render.mjs audit`):**
   - Pass `colliders: engine.colliders` to every set builder (`buildClassroom`, `buildHallway`, `buildStore`, `buildApartment`, `buildElevator`, `buildCustomScene`) and `createCastRegistry(ink, CAST, engine.colliders)`.
   - Run `node "SKILL/pov-painted-3d/scripts/render.mjs" audit "<episodeDir>" --step 0.2` BEFORE rendering final stills/MP4 (or pass `--check-collisions` to `render.mjs video`).
   - **FAIL condition:** ANY character torso/limb or POV camera penetrating a desk, shelf, counter, monitor, locker, or wall by `> 2.0 cm` on ANY frame. Route moving characters cleanly along open aisles via `evaluateWalkPath` + `char.applyPath(pathState, t)` and smooth-blend poses via `char.blendPose(poseA, poseB, alpha, t)` (zero 1-frame pose teleports or static foot-sliding!).
1. **Zero Camera Clipping:** Camera NEVER clips inside desks, chair backs, wall planes, or NPC heads during crouch-walks or whip-looks (minimum camera clearance `>= 0.16m` from any solid mesh).
2. **Silhouette & Outline Integrity:** Every visible character shows clear puffy shoulder spheres, dark inverted-hull outlines, and crisp oversized white eyes (still readable in deep indigo `lockdown`!).
3. **Painted Texture Presence:** Zooming into walls, desks, floors, lockers, and doors shows subtle painted brushwork / grain / seam detail — NEVER flat uniform solid-color polygons.
4. **Barrel Lens Curvature:** Straight ceiling-wall junctions and horizontal trims curve gently near the top/bottom frame edges (`uBarrel = 0.09–0.12`).
5. **Grounded Feet & Props:** Standing/seated characters' shoes rest cleanly on floor (`y = 0.0`); desks, backpacks, water bottles, and floor radios never hover or sink.
6. **Caption & UI Safe-Zone Gate (9:16 Shorts/Reels/TikTok):**
   - Captions sit centered between `62%` and `74%` Y (`10%` horizontal margin left/right), max `2–5 words` per line, never colliding with TikTok/Shorts bottom UI (`bottom 18%`) or right-side action buttons (`right 12%` in bottom half).
   - Top-left timestamp/part badge stays within `x: 4–65%`, `y: 4–12%`.
   - Cream phone pop-up card stays above the 3D phone (`y: 6–26%`), zero overlap with subtitles.
   - Choice End Card stays centered (`y: 28–75%`), crisp contrast, readable in 0.5 seconds.
7. **Audio Loudness Gate:**
   - Integrated loudness: `-14.5 LUFS (±1.0 LU)`
   - True peak: `<= -1.5 dBTP`
   - Zero clipping or dead silence gaps `> 3.5s` without intentional tension SFX/heartbeat.

---

## 3. Iterative Fix Protocol (v1 -> v2 -> v3)

1. Render **v1** keyframe stills + fast `540×960` draft.
2. Run `check_pov.py` -> identify the SINGLE biggest quantitative deviation (e.g., `lockdown brightness 39 vs target 23–28` or `outline too faint`).
3. Fix the root cause inside `episode.js` or lighting preset (never hack brightness in FFmpeg if the 3D practical light rig is wrong!).
4. Re-render and compare before/after at the exact same timestamp (`--vs-ref` or `--compare`).
5. Only render final `1080×1920 @ 30fps` after all visual and numeric gates pass.
