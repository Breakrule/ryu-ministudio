# Empirical Forensic Evidence (`BREAKDOWN-EVIDENCE.md`)

Baseline measurements extracted via `rea-video` (`survey` -> `decompose` -> visual + direct-audio `review` -> `apply-review` -> `videomd --check`) and cross-corpus Python/FFmpeg pixel & loudness forensics across the 10-video `@ENGINEEREDWITHIN1` reference set.

---

## 1. Corpus-Wide Quantitative Baseline (10 Videos)

- **Production Method:** `100% cg_3d` (pixelated cel-shaded 3D mechanical cutaways) + post-pixelation smooth additive bloom + programmatic retro HUD overlays (zero AI video, zero filmed footage).
- **Frame Rate & Cadence:** Native `30.00 fps` (`dup_rate = 0.00` across all 10 clips — zero 24→30 pulldown artifacts).
- **Virtual Pixel Resolution:** `~360×640` virtual framebuffer (`2×` nearest-neighbor to `720×1280` platform downloads; render-kit outputs crisp `3×` nearest-neighbor to `1080×1920`).
- **Duration Distribution:** `22.4s` – `38.3s` (clustering cleanly at `28.0s` – `34.5s`, with `2.mp4` and `7.mp4` landing on exact `32.00s` = `16 bars @ 120 BPM`).
- **Seamless Looping:** 7 of 10 videos return visually to Frame 0 (`loopMAD` `5.6`–`11.8`: Hair Clipper `5.6`, Toothbrush `6.1`, Inline-4 `7.2`, Game Controller `7.2`, Steam Locomotive `8.4`, Radial Engine `11.8`).
- **Audio & Mastering:**
  - **100% zero spoken voiceover** across all 10 videos (`Voice: False`).
  - **Loudness:** `-13.79` to `-14.19 LUFS` (tight `-14.0 LUFS` target across every clip), True Peak `-0.93` to `-1.83 dBTP`.
  - **Tempo & Key:** `120.2 BPM` (`7.mp4`), `126.0 BPM` (`3.mp4`, `60%` beat-synced transitions), `129.2 BPM` (`1.mp4`) predominantly in `F major`; `84.7 BPM A minor` on `4.mp4` (Steam Locomotive).
  - **SFX Density:** `9`–`18` mechanical/UI SFX hits per clip, always anchored by a signature `~2.0–3.5s` tape-stop pitch-drop transition from `REAL SPEED` into `SLOW-MO`.

## 2. Deep `rea-video` Verified Archetype Summary

| Archetype | Sample | Verdict | Beats | Audio | Key Technique Captured in `render-kit/` |
|---|---|---|---|---|---|
| **Family A (Blueprint)** | `1.mp4` Radial Engine | `cg_3d 100%` (conf `0.857`) | 11 | `129.2 BPM Fmaj`, 9 SFX | `blueprint` HUD skin, rotational motion blur, firing-order/clue telemetry |
| **Family B1 (Industrial)** | `3.mp4` Chainsaw | `cg_3d 100%` (conf `0.889`) | 11 | `126.0 BPM Fmaj`, 18 SFX | `industrial` HUD skin, `1024x -> x2 FASTER! -> REAL SPEED`, diegetic UV text, shockwave rings |
| **Family C (Wordless)** | `4.mp4` Steam Locomotive | `cg_3d 100%` (conf `0.898`) | 4 | `84.7 BPM Amin`, 10 SFX | `wordless` mode, pure Bayer-dithered 3D cutaway + voxel fluid streams |
| **Family B2 (X-Ray Shell)** | `7.mp4` Game Controller | `cg_3d 100%` (conf `0.899`) | 9 | `120.2 BPM Fmaj`, 9 SFX | `arcade` HUD skin, translucent Fresnel X-ray shell, horizontal clip-plane re-shell wipe |
