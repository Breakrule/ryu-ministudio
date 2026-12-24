# Sound & Dynamic BGM Engineering (`SOUND.md`)

Audio drives the pacing and emotional payoff of every `engineering-pixel` video. All 10 `@ENGINEEREDWITHIN1` benchmark videos are **100% zero-voiceover**, mastered tightly to **`-14.0 LUFS`**, and built around a **dynamic electro-chiptune BGM with a dramatic tape-stop slow-motion drop**.

---

## 1. The Signature 4-Act Audio Arc (Built Into `engine/audio-synth.mjs`)

Never slap a flat, monotonous loop underneath a time-dilated mechanical cutaway. Sync the musical energy directly to the machine's speed curve:

| Window (32s @ 120 BPM) | Visual State | Musical Arrangement | Key SFX Hit (`+0.03s`) |
|---|---|---|---|
| **Act 1 (`0.00–2.00s`)** | `REAL SPEED` Exterior Hook | Full-energy 16-bit electro-funk hook (punchy kick, snappy snare, octave bass, FM marimba + pulse lead, sparkly arps) | — |
| **Drop (`2.00–3.20s`)** | `SLOWING...` / `TOO FAST TO SEE` | **Authentic phase-integrated tape-stop slowdown** bending the live BGM smoothly down (`1.0 -> 0.08` speed) into a crisp `0.25s` breath pause | `sfx-tapestop.wav` (`2.03s`) + `sfx-shell-open.wav` (`3.05s`) |
| **Act 2 (`3.20–24.0s`)** | `1024x -> 64x SLOW` Cutaway Tour | Stripped-back, groovy mechanical pocket evolving across **Section A** (`bars 2–5`), **Section B** (syncopated marimba motif, `bars 6–9`), and **Section C** (adding 16th arps & pulse warmth, `bars 10–11`) | `sfx-spark.wav`, `sfx-gear-click.wav`, `sfx-speedup.wav` on each `x2 FASTER!` |
| **Build (`24.0–26.5s`)** | `ALL TOGETHER` `16x -> 4x` Ramp | Rising high-octave 16th arpeggio + accelerating retro snare roll | `sfx-speedup.wav` (`23.53s`, `25.03s`) |
| **Act 3 (`26.5–32.0s`)** | `REAL SPEED` Climax & Loop Return | Full-energy celebratory chorus with octave-doubled sparkle closing seamlessly onto Beat 1 (`0.00s`, 8ms edge taper = zero click) | `sfx-climax.wav` (`26.53s`) + `sfx-whoosh.wav` (`28.35s`) |

---

## 2. Customizing BPM, Key & Mood Per Machine

Lock every episode runtime cleanly to exact musical bars (`4/4`):

$$\text{Duration (s)} = \text{Bars} \times \frac{240}{\text{BPM}}$$

| Machine / Topic Feel | Recommended BPM | Key | Musical Style | Exact Loop Length |
|---|---|---|---|---|
| **Power Tools / Consumer Tech / Gadgets** | `120–126 BPM` | `F Major` / `D Minor` | Funky 16-bit FM marimba + electro-chiptune pocket (bundled default!) | `32.0s` (`16 bars @ 120`), `30.48s` (`16 bars @ 126`) |
| **High-RPM Engines / Aircraft / Turbines** | `128–132 BPM` | `F Major` / `G Minor` | Driving synthwave-chiptune + crisp rhythmic engine pulse | `30.0s` (`16 bars @ 128`), `29.09s` (`16 bars @ 132`) |
| **Gaming / Arcade / Electronics** | `120 BPM` | `F Major` / `C Major` | Bouncy SNES marimba/synth + crisp tactile button clicks | `32.0s` (`16 bars @ 120`) |
| **Cozy Heritage / Trains / Clocks (Mode C)** | `85–100 BPM` | `A Minor` / `C Major` | Rhythmic industrial chug percussion morphing into playful 8-bit arpeggio | `38.4s` (`16 bars @ 100`), `33.88s` (`12 bars @ 85`) |

---

## 3. Three BGM & SFX Production Workflows

1. **Zero-Dependency Local Stereo Synth (`engine/audio-synth.mjs` — Default & 100% Original):**
   - Run `node engine/audio-synth.mjs` to generate `48kHz` 16-bit stereo WAVs directly into `assets/audio/`.
   - Modify `BPM`, `melodyA`, `melodyB`, `bassLine`, `arpChords`, and `dropStart`/`dropEnd` to tailor a unique track for every new episode! Always listen to the generated WAV directly before final video render.
2. **Free CC0 Audio Libraries (`references/FREE-ASSETS.md`):**
   - Pull verified `CC0` electro/chiptune tracks from **OpenGameArt (CC0)**, **FreePD (CC0)**, or **Freesound (CC0)**, and mechanical foley (drills, ratchets, clicks, sparks, pneumatic hisses) from **Kenney Audio (CC0)** / **Freesound (CC0)**.
   - Apply a real tape-stop drop onto any imported WAV via FFmpeg (`asetrate` / rubberband or a tiny Node resampling script) and normalize to `48kHz` stereo WAV in `assets/audio/`.
3. **HyperFrames Media / Trackers (Optional):**
   - Compose custom loops in free **BeepBox / JummBox / FamiStudio** or use the HyperFrames HeyGen music catalog (`npx hyperframes auth login` -> `npx hyperframes media-use resolve --type bgm ...`) when signed in.

---

## 4. HyperFrames Audio Rules & Two-Pass `-14.0 LUFS` Mastering

- Every `<audio>` tag in `index.html` **MUST have a unique `id="..."`** (missing `id` silently drops the clip from the mix!).
- Never overlap two clips on the same `data-track-index`: put BGM on Track `2`, non-overlapping SFX on Track `3` (use Track `4` only for intentional simultaneous layers).
- Place every SFX hit **`+0.03s` after its visual trigger** (light precedes sound).
- After `hyperframes render`, ALWAYS master the final MP4 with **two-pass linear FFmpeg `loudnorm`** targeting **`-14.0 LUFS` / `-1.0 dBTP` / `LRA 7`**:

```powershell
# Pass 1: Measure loudness
ffmpeg -hide_banner -i out/episode.mp4 -af "loudnorm=I=-14:TP=-1.0:LRA=7:print_format=json" -f null NUL

# Pass 2: Apply exact linear mastering (lossless video copy + 192k 48kHz AAC)
ffmpeg -y -hide_banner -i out/episode.mp4 -c:v copy `
  -af "loudnorm=I=-14:TP=-1.0:LRA=7:measured_I=<I>:measured_TP=<TP>:measured_LRA=<LRA>:measured_thresh=<TH>:offset=<OFF>:linear=true" `
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/episode-master.mp4

# Verify loudness, true peak, silence, and onset timing
node "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs" audio out/episode-master.mp4 --json
```
