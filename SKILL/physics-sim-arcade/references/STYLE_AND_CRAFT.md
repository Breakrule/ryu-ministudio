# Physics-Sim-Arcade — Style, Physics Determinism & Craft Bible

## 1. Visual Signature
`physics-sim-arcade` is a high-craft `1080x1920 @ 60 fps` narrated physics, multi-agent, and musical-collision simulation studio powered 100% offline by Python (`pw_python.cmd`), NumPy, Pillow, and FFmpeg 9.1.

Every frame is designed to look like an illuminated glass-and-obsidian physics laboratory rather than flat wireframe boxes:
- **Atmospheric Obsidian Backdrop:** Radial studio vignette centered on the hero arena `(472, 890)`, precision micro-grid (`54 px` pitch), and deterministic subtle film grain to prevent 8-bit banding.
- **Analytical SDF & Anti-Aliased Geometry:** Concentric rings in `escape_rings` use sub-pixel analytical signed-distance-field (SDF) rendering in NumPy with smooth semicircular gap end-caps, white-hot inner cores, and instant impact flashes.
- **Dual-Pass Cinema Bloom:** Luminous actors (rings, rainbow ribbon trails, shockwaves, marbles, spinner blades, high-pressure crowd jams, doorway lasers, and active sorting beams) paint onto a dedicated half-res glow buffer blurred with Gaussian blur and additively composited onto the full-res `1080x1920` canvas.
- **4 Curated High-Contrast Palettes:** `arcade_neon`, `cyber_amber`, `prism_studio`, and `blueprint_lab` (all maintaining `>= 7:1` text luminance contrast).

## 2. Unified 9:16 Safe Zone (`x: 60..885, y: 250..1500`)
YouTube Shorts, Instagram Reels, and TikTok reserve the right rail (`x > 885`), top status bar (`y < 250`), and bottom caption/channel chrome (`y > 1500`). Every essential visual element in `physics-sim-arcade` is strictly anchored inside `x: 60..885, y: 250..1500` (centered at `x = 472`):

| Region | Y Range | X Range | Font & Size Floor | Purpose |
|---|---|---|---|---|
| **Hook Title** | `256..396` | `64..880` | `Bungee-Regular.ttf`, `>= 84 px` | 1–2 line punchy premise legible sound-off by `0.0s` |
| **Live Telemetry Pill** | `406..468` | `64..880` | `Nunito-Var.ttf` (`w=850`), `36 px` | Live bounces, rings left, racer leader, exit delta, or ops race |
| **Hero Arena Frame** | `482..1298` | `64..880` | `816 x 816` square (`center 472, 890`) | 100% of active simulation gameplay unobstructed by platform UI |
| **Interactive Bet / Verdict Strip** | `1312..1386` | `64..880` | `Nunito-Var.ttf` (`w=900`), `38 px` | Viewer bet CTA, live top-4 marble leaderboard, or scientific delta |
| **Kinetic Captions** | `1406..1488` | `64..880` | `Nunito-Var.ttf` (`w=900`), `42 px` | Word-highlighted high-contrast captions synced to narration |

Use `--debug-safe-zone` during QA to draw the exact green safe-zone boundary box (`x: 60..885, y: 250..1500`).

## 3. Physics Determinism Rules
1. **Fixed Sub-Step Integration:** Never use variable frame-delta timing. Every `1/60s` display frame advances an exact fixed number of sub-steps (`8` sub-steps = `480 Hz` for `escape_rings` & `marble_race`, `3` sub-steps = `180 Hz` for `crowd_bottleneck`, exact operation budget per frame for `sorting_battle`).
2. **Explicit Seed Control:** Every simulation takes an explicit integer `seed` in `sim_config.json` fed into `np.random.default_rng(seed)`. Re-running the same config produces bit-identical trajectories, collision timestamps, and synthesized WAV samples.
3. **Sub-Frame Audio Event Logging:** Collisions emit exact sub-step timestamps `(t_sec, event_type, intensity, note_idx)`. `engine/music_synth.py` places every voice at `int(round(t_sec * 48000))` for tight audiovisual lock (`< 1 ms` jitter).
4. **Anti-Stall & Containment Guards:** Marbles apply a gentle deterministic anti-stall impulse if balanced on a peg crest; balls clamp strictly inside intact rings before velocity reflection so they never tunnel through solid walls.

## 4. Original Musical Scales (Zero Copyrighted Songs!)
Never map collisions to copyrighted pop melodies, video-game themes, or MIDI files ripped from commercial songs. `engine/music_synth.py` maps collision indices strictly onto original 3-octave modal note pools synthesized procedurally from scratch at `48 kHz` stereo:

| Scale Preset | Character | Best Mode Pairing |
|---|---|---|
| `pentatonic_bright` | Uplifting major pentatonic (C4–E6), sparkling consonant intervals | `escape_rings`, `sorting_battle` |
| `dorian_arcade` | Energetic neo-arcade Dorian groove (D4–C6), rhythmic tension | `crowd_bottleneck`, `escape_rings` |
| `lydian_dream` | Bright cosmic shimmer (F4–D6) with raised 4th sparkle | `marble_race`, `escape_rings` |
| `pentatonic_minor` | Focused dramatic suspense (A3–D6) | High-stakes speed challenges |

### Voice Palette (48 kHz Stereo Procedural DSP)
- `bounce` -> Warm wooden marimba mallet with 4th-harmonic ring & tactile knock transient.
- `ring_break` -> Punchy sub-thump + staggered 3-note FM crystal glass triad + stereo sparkle cluster.
- `peg_tick` / `marble_clack` -> Short kalimba-wood ping panned smoothly across stereo stage.
- `swap_blip` -> Clean triangle-sine pluck (zero harsh square-wave buzz) pitched directly to bar height.
- `crowd_whoosh` -> Aerodynamic filtered noise swell + gentle harmonic exit chime.
- `win_fanfare` -> Original 5-note major-9th FM-bell + marimba arpeggio.

## 5. Retention Open-Loop Pacing & Narration Mandate
A raw looping physics clip without human-centered framing fails both retention and YouTube Partner Program (YPP) originality checks. Every episode MUST follow the 4-beat narrated experiment arc:
1. **0.0–3.0s (Premise + Hypothesis + Viewer Bet):** State the clear scientific or algorithmic question aloud AND in `hook_title`, then drop an explicit viewer prediction bet (`"Pick a marble before the spinners!"` / `"Does adding a pillar speed up the crowd or jam it?"`).
2. **3.0–10.0s (Live Mechanism Callout):** Narrate *why* the behavior is emerging using 1–2 concrete searchable terms (`elastic bounce`, `arch jam`, `divide and conquer`, `O(n log n)`) shown simultaneously in kinetic captions.
3. **10.0–11.2s (Tension Breath):** Insert a `0.5–0.7s` narration pause right before the decisive ring shatter, finish gate photo-finish, or algorithm victory so the pure collision sound design lands cleanly.
4. **11.2–15.0s (Payoff + Takeaway):** Reveal the exact quantitative winner/time/delta and connect the outcome back to the viewer's initial bet.
