---
name: physics-sim-arcade
description: "Narrated 1080x1920 @ 60fps physics, crowd-dynamics, and musical-collision simulation studio (pure Python pw_python + NumPy + Pillow -> FFmpeg 9.1). Features 4 deterministic engines (escape_rings, marble_race, crowd_bottleneck, sorting_battle), analytical SDF glowing rings, dual-pass cinema bloom, sample-accurate 48 kHz polyphonic pentatonic/Dorian/Lydian WAV collision synthesizer, strict 9:16 safe-zone HUD, and mandatory YPP narrated-hypothesis safeguards."
---

# Physics-Sim-Arcade (`physics-sim-arcade`)

Flagship `1080x1920 @ 60 fps` narrated physics, multi-agent, and musical-collision simulation engine running 100% offline via `Tools/runtimes/playwright/pw_python.cmd`, NumPy, Pillow, and FFmpeg 9.1.

## 4 Built-In Deterministic Simulation Modes
1. **`escape_rings`** — Glowing gravity orb(s) bouncing inside rotating concentric analytical-SDF rings with escape gaps, velocity gain on bounce, luminous rainbow ribbon trail, expanding shockwaves, and shattering arc-shard bursts.
2. **`marble_race`** — 6 labeled, glossy racers (`SOLAR`, `CYAN`, `AMBER`, `MINT`, `VIOLET`, `CORAL`) dropping through a multi-tier Galton pegboard, angled ramps, counter-rotating 4-blade spinners, and converging checkered finish gate with live tracking camera & leaderboard.
3. **`crowd_bottleneck`** — 350 autonomous social-force boids/agents (175 `NO PILLAR` vs 175 `WITH BAFFLE PILLAR` side-by-side experiment) demonstrating real high-pressure doorway arch jamming vs baffle-split smooth flow with live pressure heatmaps and throughput gain readout.
4. **`sorting_battle`** — 4-way (or 2-way) real algorithm race (`QuickSort` vs `MergeSort` vs `InsertionSort` vs `BubbleSort`) on an identical seeded array with blazing swap beams, live swap counters, green verification sweeps, and completion rank medals.

## Mandatory YPP Green-Dollar Safeguard (NEVER Skip)
Pure voiceless physics loops can trigger YouTube's **"repetitive / reused template content"** demonetization filter. Every production episode built with `physics-sim-arcade` MUST include:
1. **Original Spoken Hypothesis & Narration (VO):** Generate expressive narration via `Tools/pipeline/audio/vo_pipeline.py` explaining *what* is being tested, *why* the physical/algorithmic mechanism happens, and the quantitative result.
2. **Interactive Viewer Bet (`<= 3.0s`):** Display a crisp prediction prompt inside the safe-zone bet strip (`"BET NOW: DOES IT CLEAR RING 8?"`, `"PICK A MARBLE BEFORE THE SPINNERS!"`) and reference it in VO.
3. **Original Musical Collision Scales Only:** Use `engine/music_synth.py` (`pentatonic_bright`, `dorian_arcade`, `lydian_dream`, `pentatonic_minor`). NEVER recreate copyrighted pop songs or game melodies with bouncing balls.
4. **Anti-Sameness DNA:** Pass `Tools/director/episode_ledger.py check` across episodes by varying mode, palette (`arcade_neon`, `cyber_amber`, `prism_studio`, `blueprint_lab`), musical scale, seed, and scientific thesis.

## Package Layout
- `engine/sim_core.py` — Deterministic 60fps physics & multi-agent engines returning frame states + exact `(t_sec, event_type, intensity, note_idx)` audio event log.
- `engine/music_synth.py` — Sample-accurate `48 kHz` stereo polyphonic synthesizer + standalone starter SFX generator (`assets/sfx/*.wav`).
- `engine/renderer_2d.py` — `1080x1920` glowing anti-aliased Pillow/NumPy renderer strictly respecting unified safe zone `x: 60..885, y: 250..1500` with `Bungee-Regular.ttf` & `Nunito-Var.ttf`.
- `scripts/render_sim.py` — Unified CLI producing Look Proof PNGs (`--stills-only`, `--showcase-all-modes`), standalone collision WAV (`--audio-out`), or full `60fps` MP4 (`-fps_mode cfr`).
- `render-kit/sim_config.example.json` & `render-kit/timeline.example.json` — Starter 15s config and `check_timeline.py`-verified timeline.
- `references/STYLE_AND_CRAFT.md` — Deep physics determinism, safe-zone grid, scale design, and retention pacing spec.

## Production Workflow (Windows PowerShell)
1. **Pre-Code Gate:** Run `episode_ledger.py check` + `python "Tools/director/storyboard_gate.py" "Project/<N>_project" --animatic "Project/<N>_project/verify/animatic.html"`.
2. **Stage A — Look Proof Stills + Synced Collision Audio:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools/runtimes/playwright/pw_python.cmd" "SKILL/physics-sim-arcade/scripts/render_sim.py" `
     --config "Project/<N>_project/src/sim_config.json" `
     --stills-only --out "Project/<N>_project/verify/look_proof"
   ```
   *(Add `--showcase-all-modes` to preview all 4 modes at once, or `--mode marble_race` to override mode.)*
3. **Narration + Master Audio Mix (`-14 LUFS`):**
   - Generate VO via `Tools/pipeline/audio/vo_pipeline.py` -> `Project/<N>_project/assets/vo/vo.wav` & `words.json`.
   - Mix `vo.wav` + `collision_audio.wav` (plus optional subtle `compose_bgm.py` bed) via `Tools/pipeline/audio/master_audio.py` -> `Project/<N>_project/assets/mix.wav`.
4. **Stage B — Final 60fps MP4 Render & Unified Gate:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools/runtimes/playwright/pw_python.cmd" "SKILL/physics-sim-arcade/scripts/render_sim.py" `
     --config "Project/<N>_project/src/sim_config.json" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --out "Project/<N>_project/final.mp4"
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
5. **Regenerate Standalone SFX Pack (Maintainer Only):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools/runtimes/playwright/pw_python.cmd" "SKILL/physics-sim-arcade/engine/music_synth.py"
   ```
