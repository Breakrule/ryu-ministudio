# Audio

## Voice

| Provider | Use | Timings |
|---|---|---|
| edge-tts `id-ID-ArdiNeural` / `id-ID-GadisNeural` (default) | free; unofficial endpoint, can break | yes (tts.py) |
| ElevenLabs v3/v4 `--provider elevenlabs` | most natural; ~US$0.05 per film; key in the ELEVENLABS_API_KEY environment variable; ask before spending | yes (tts.py) |
| Google Chirp 3 HD id-ID, Azure Dragon HD Ardi | good; no word timings | `align.py` |
| The user's own voice | most trusted | `align.py` |

- Record the whole script in one call per take (consistent narrator), 3 takes, the user picks by ear.
- align.py: faster-whisper `small`, language id, script as prompt; ~30 ms average error on word starts.
- No local Indonesian TTS is licensed for monetised use (F5-TTS Indo, MMS are non-commercial).

## Music (optional, quiet)

- Playful-curious, 100–120 BPM, pizzicato / marimba / ukulele, thin bass; cut it on the punchline.
- Sources: Pixabay Music (commercial, no credit; keep the licence page in case of Content ID),
  ElevenLabs Music (Starter+), Stable Audio Open (commercial under US$1M revenue). Never commercial songs.
- In beats.json `"musik": {"file": "assets/music.mp3", "vol": 0.14}`.

## Sound effects

- Bundled in assets/sfx: click, click-soft, pop, whoosh, whoosh-short, impact-bass-1, riser, sparkle
  (Pixabay licence) and noise-made water (flush-short, flush-long, refill-hiss).
- Make more water/air with `python -I <skill>/scripts/sfx_noise.py out.wav --kind flush|rush|refill|hiss --dur 3`,
  but recorded effects sound better: Freesound with the CC0 filter, Pixabay SFX, ElevenLabs SFX.
  Search terms: "toilet flush close", "cistern refill hiss", "latch click", "pressure release".
- BBC Sound Effects are not for monetised videos.
- Few and exact: each effect has a cause on screen, 3–6 dB above the bed.

## Levels

Target -14 LUFS integrated, true peak ≤ -1.5 dBTP (`check_video.py` measures the render). If off,
change the `vol` values in beats.json and rebuild rather than post-processing the MP4.
