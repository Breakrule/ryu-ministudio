# Original Audio, Retro Synth-Funk BGM & Punchy Camera/Mechanical SFX Spec

To keep every video 100% original and copyright-safe, **never copy or sample copyrighted music**. Synthesize an original upbeat retro chiptune / synth-funk groove paired with punchy, camera-locked and event-locked foley (`scripts/music_and_sfx.py`).

## 1. Original Background Music Architecture

- **Tempo & Key**: `118–124 BPM` in **D Dorian** or **C Major Pentatonic**—bouncy, energetic, and instantly engaging on phone speakers.
- **4-Track Procedural Arrangement**:
  1. **Syncopated Synth-Bass**: Filtered triangle + 25% pulse wave locking a tight 16th-note pocket.
  2. **Warm FM/EP Chord Stabs**: Soft bell/Rhodes stabs hitting off-beats.
  3. **Crisp Retro Pluck Arpeggio**: Short-decay melody that lifts energy during the macro delight beat.
  4. **Tight Micro-Percussion**: Punchy 8-bit kick (`120 -> 44 Hz`), crisp bandpass snare, swung 16th hi-hats.
- **Dynamic Mix**: Duck BGM briefly during `tape_stop` and `level_clear_ding` so every zoom-whoosh, impact, and mechanical click cuts cleanly through mobile speakers.

## 2. Viral Zero-Cut Retention SFX Map (Sync Every Zoom & Hit)

Because the video uses **zero cuts**, punchy audio transitions on every camera whip-zoom and physical hit are essential to make the motion feel explosive:

| Cue (`scripts/music_and_sfx.py`) | Synthesis Method | Trigger |
| :--- | :--- | :--- |
| `synth_impact_slam()` | Punchy sub-thump (`175 -> 42 Hz`) + crisp noise snap (`40ms`) | **0.0s Instant Action Hook** (button press, engage, drop, crash) + climax hit |
| `synth_zoom_whoosh(direction)` | Filtered air-rush noise + fast upward (`in`) or downward (`out`) FM pitch sweep (`240ms`) | **Every camera whip-zoom IN, whip-zoom OUT, and fast snap-pan** |
| `synth_tape_stop(dur)` | Exponential pitch-drop saw/sine (`560 -> 48 Hz`) | Slow-motion entry (`▶ REAL` → `64x SLOWER`) |
| `synth_arcade_bleep(pitch_mult)` | Crisp ascending 8-bit square/triangle blip (`520 -> 920 Hz`, `48ms`) | **12.5s–18.5s Macro Delight Beat** (molecules bouncing, pins snapping, sparks chaining) |
| `synth_snip_click(pitch_mult)` / `synth_gear_tick()` | Sharp metallic dual-impulse (`1.4–5.8 kHz`, `20–35ms`) | Blade snips, gear teeth, mechanical clicks |
| `synth_spark_zap()` | High-freq FM crackle (`2.4–8.5 kHz`, `110ms`) | Electrical arc, ignition spark, coil surge |
| `synth_level_clear_ding()` | Bright harmonic bell (`2.2 + 4.4 kHz`) + crisp 3-note retro triad (`C5 -> E5 -> G5 -> C6`) | **19s–21s Payoff** (`00:00` *DING!*, toast *POP!*, `READY!`) |
