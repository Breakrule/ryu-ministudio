# 07 — 6-Layer Sound Design, Voice Filtering & Audio Mastering (`-14.5 LUFS`)

Listening to all 6 reference videos reveals that **50% of the fear comes from the soundstage**. Even simple 3D movement feels terrifying when backed by tight whispered dialogue, spatial reverb, heartbeat acceleration, and sub-bass booms.

---

## 1. The 6-Layer Audio Bus Architecture

| Bus | Level Target (Relative) | Role & Technical Treatment |
|---|---|---|
| **1. Close-Mic Dialogue (VO)** | `0 dB` (Hero foreground, crisp `-15 LUFS`) | Distinct actor voice per character. Intimate proximity whispers in dark scenes (gentle high-shelf `+2 dB @ 6kHz` for breathiness, subtle low-cut `90Hz`). |
| **2. Spatial / Filtered Voices** | `-2 to -5 dB` | **PA Intercom:** Bandpass `420–2800Hz` + light distortion + metallic hall reverb (`0.7s`). **Behind Door:** Low-pass `850Hz` + hall reverb (`0.5s`). **Phone Call:** Bandpass `350–3400Hz` + mono compress. **Police Radio:** Bandpass `500–2600Hz` + white-noise static squelch on/off! **Mimic Glitch:** Copy previous actor line + dark room reverb + optional `-15%` downward pitch warp (`Pleeease...`). |
| **3. Continuous Dread Sub-Drone** | `-22 to -18 dB` | Enters on the EXACT frame lights snap off! Warm ominous `48Hz + 72Hz` layered dark ambient pad + ultra-subtle filtered room tone. Ducks `-4 dB` under whispered lines. |
| **4. Dynamic Heartbeat (`lub-dub`)** | `-18 to -10 dB` | Starts at `70 BPM` during lockdown hiding, climbs to `95 BPM` when handle rattles, slams at `120–130 BPM` when Entity stands inches away! |
| **5. Frame-Accurate Spatial Foley** | `-6 to -2 dB` | Every physical event has a crisp sound within `±33ms` (`1 frame`): pencil scratch, locker slam, chair scrape, light-switch snap, phone vibrate (`bzz-bzz`), typing clicks, iMessage pop, muffled hallway footsteps, door knocks (`3x` / `4x`), door handle rattle, distant muffled sirens, radio squelch, crash-bar door burst, outdoor wind/birds. |
| **6. Silence Drops & Choice Sub-Boom** | Peak `-1.5 dBTP` | Cut drone/ambience to near-zero `0.4s` before a scare. End every episode with a `1.3s` metallic/sub riser -> massive `40Hz` sub-bass **BOOM** right as the Choice Card freezes on screen. |

---

## 2. Built-In Procedural SFX Kit (`scripts/sfx_synth.py`)

Run `python "SKILL/pov-painted-3d/scripts/sfx_synth.py" "Project/<N>_project/assets/sfx"` to generate 18 copyright-free, zero-licensing procedural WAV effects tailored specifically for POV thrillers:
- `pencil_scratch.wav` — rhythmic graphite-on-paper exam scratches
- `locker_slam.wav` — heavy distant metallic corridor slam
- `heavy_thud.wav` — low-end impact bang that shakes the room
- `pa_chime.wav` — classic 3-note school intercom chime (`E5 -> C5 -> G4`)
- `light_switch.wav` — crisp plastic toggle snap + fluorescent power-down hum
- `dread_drone.wav` — 20s seamless loopable dark 50Hz/75Hz tension drone
- `heartbeat_slow.wav` / `heartbeat_fast.wav` — visceral 72 BPM & 120 BPM `lub-dub` loops
- `phone_buzz.wav` — dual-pulse smartphone vibration
- `msg_pop.wav` — clean messaging pop/whoosh notification
- `typing_clicks.wav` — soft rapid smartphone screen tap sequence
- `footsteps_hall.wav` — slow heavy low-passed corridor footsteps
- `door_knock_3.wav` / `door_knock_4.wav` — crisp hollow wooden/metal door knocks (3x and 4x!)
- `handle_rattle.wav` — metallic lever-handle jiggle (`chk-chk-chk`)
- `siren_distant.wav` — muffled low-passed police siren wail outside window
- `radio_squelch.wav` — sharp walkie-talkie static burst
- `riser_boom.wav` — 1.5s tension riser + 40Hz cinematic cliffhanger impact boom
- `sunlight_whoosh.wav` — bright airy release swell + outdoor breeze

---

## 3. Multi-Track Mixing & Mastering (`scripts/mix_audio.py`)

`mix_audio.py` reads `timeline.json`, automatically applies FFmpeg voice filters (`pa`, `phone`, `behind_door`, `radio`, `mimic_glitch`, `whisper`), places every VO & SFX cue at exact millisecond timestamps, ducks background drone under speech, and runs two-pass EBU R128 loudness normalization to exact YouTube standards:
- **Integrated Loudness:** `-14.5 LUFS (±0.5 LU)` (matching reference `-14.70` to `-14.93 LUFS`)
- **True Peak:** `<= -1.5 dBTP`
- **Sample Rate / Format:** `44100 Hz` stereo WAV / AAC `192 kbps`
