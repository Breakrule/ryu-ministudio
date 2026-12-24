# Episode Production Checklist (`REMIX.md`)

End-to-end repeatable recipe for creating a brand-new `engineering-pixel` 3D mechanical cutaway video in HyperFrames.

---

## Step 1 — Research & Script the Engineering Chapters
1. Verify real mechanical specs (operating RPM/frequency, real ratios, voltages/torques, exact subsystem flow).
2. Write **3–5 Declarative Editorial Chapters** (avoid clickbait Q&A templates; keep headlines crisp and authoritative `<= 21 chars` for 2-scale clarity):
   - **0.0–2.1s (`LIVE 1:1`):** Grounded exterior machine on workshop/environment surface with real cast shadows + `"INSIDE A <MACHINE>"` lower-third spec card.
   - **2.1–4.1s (Tape-Stop Drop):** `"X-RAY DRIVETRAIN"` -> glowing cyan scanner clip-plane wipes solid shell into holographic Fresnel X-ray.
   - **4.2–23.5s (Chapters `01 / 04` .. `03 / 04`):** Unbroken 3D studio orbit inspecting power source -> transmission -> output/clutch, updating top-right dual metrics contextually (`18V DC`, `4:1 GEAR`, `42 NM CAP`) with 2–3 dark-glass 3D crosshair callouts per chapter.
   - **23.8–29.8s (`04 / 04` Full Sync Climax):** Pull back to full holographic X-ray drivetrain as speed ramps back to `LIVE 1:1`, calibration sync pulse, reverse cyan scanner wipe restoring solid shell.
   - **29.9–32.0s (Seamless Loop):** Grounded workshop returns; camera closes pixel-exact onto Frame `0.00s`.

## Step 2 — Scaffold From `render-kit/`
Copy `final-skill/engineering-pixel/render-kit/` into `episodes/<slug>/` (keep the template folder spotless).

## Step 3 — Sculpt Your 3D Machine (`engine/<slug>-machine.js`)
1. Model assemblies with chamfered silhouettes (`createChamferedProfileGeometry`), cooling louvers, fasteners, ball bearings (`createBallBearingGroup`), gears (`createGearGeometry` / `createRingGearGeometry`), springs, and a grounded exterior floor/bench catching real cast shadows.
2. Assign 4-stop hue-shifted `createBayerToonMaterial` materials with distinct `surfacePattern` values (`1` brushed steel, `2` diamond rubber knurl, `3` copper wire ribs, `4` wood grain) and `metallic: 0.65–0.95` on machined parts.
3. Pair solid housing meshes with a holographic `createFresnelXRayMaterial` twin driven by complementary `uClipOffset` planes so the glowing cyan scanner cut sweeps cleanly across the body.
4. Integrate shaft phase analytically (`integratePhase(t)`) and lock all gear teeth kinematically.
5. Aim camera spline waypoints cleanly into the wide-open `y = 78..474` cinema stage above the lower-third editorial card, matching `keyframes[last]` to `keyframes[0]`.

## Step 4 — Configure Original Pixel-CAD HUD & Dynamic BGM
1. Pick one of the 7 CAD skins in `episode.config.js` (`amberLab`, `blueprintCad`, `crimsonForge`, `emeraldCircuit`, `cobaltClean`, `monochromeInk`, or `minimal`).
2. Populate `telemetry`, `cards`, and 3D `callouts` matching your exact chapter timestamps.
3. Tailor `engine/audio-synth.mjs` (BPM, key, melody, `dropStart`/`dropEnd` tape-stop timestamps, custom SFX) and run `node engine/audio-synth.mjs`. Listen directly to confirm the tape-stop drop and loop seam.
4. Align `<audio>` start timestamps in `index.html` `+0.03s` after visual peaks (unique `id` per tag, non-overlapping per track).

## Step 5 — HyperFrames QA, Visual Inspection & `-14.0 LUFS` Mastering
```powershell
$hf = "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs"

# 1. Lint & audit contract (must be 0 errors / 0 warnings)
node $hf check --json

# 2. Visual QA snapshots across every beat + loop closure
node $hf snapshot --at 0,3.1,6.5,13.5,20.0,25.5,26.8,28.9,31.95

# 3. Verify visually: real cast shadows, SSAO crevice depth, vibrant internal coils,
#    crisp holographic X-ray shell, clean lower-third card, zero HUD collisions, Frame 0 loop match.

# 4. Delivery render
node $hf render --quality delivery -o out/<slug>.mp4

# 5. Two-pass linear FFmpeg loudnorm (TP=-1.5 keeps AAC true peak strictly <= -1.0 dBTP!)
ffmpeg -hide_banner -i out/<slug>.mp4 -af "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json" -f null NUL
# Apply measured values with linear=true -> out/<slug>-master.mp4
node $hf audio out/<slug>-master.mp4 --json
```
