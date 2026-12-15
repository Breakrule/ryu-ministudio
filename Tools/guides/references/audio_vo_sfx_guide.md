# Audio, Voiceover, SFX & Mastering Guide (Supplement)

Use this reference when a chosen `SKILL/<package>/` does not include a dedicated audio/SFX/mixing reference. **Remember the Package-First Rule:** if the package already ships its own SFX/music/align script, use the package's tool; ask the user `(Yes/No)` before using global `Tools/pipeline/sfx/` or `Tools/pipeline/audio/master_audio.py`.

---

## 1. Voiceover Prep & Speech Cadence
- **Spoken pace targets:**
  - Bahasa Indonesia: `~2.4–2.8 words/sec` (conversational explainer), up to `3.2 wps` (fast Shorts).
  - English: `~2.7–3.5 words/sec` (storytelling), up to `4.0 wps` (fast viral Shorts).
- **TTS hygiene:** Write numbers, abbreviations, currencies, and foreign words phonetically or spelled out so TTS pronounces them cleanly and Whisper timestamps align cleanly.
- **Zero dead air:** Trim leading/trailing silence beyond `0.25s`, keep deliberate dramatic pauses (`0.4–0.8s`) only before punchlines or reveals.

## 2. Word-Level Alignment (`faster-whisper`) & Unified VO Pipeline
- On this Windows workspace, `faster-whisper` (`1.2.1`) and `edge-tts` live in **`Tools/runtimes/playwright/pw_python.cmd`** (Python 3.13.12):
  ```powershell
  "Tools/runtimes/playwright/pw_python.cmd" "Tools/pipeline/audio/vo_pipeline.py" --script "Project/<N>_project/src/vo_script.txt" --lang en --out-dir "Project/<N>_project/assets/vo"
  ```
- Always inspect generated `words.json` against the original script and fix misheard proper nouns, numbers, or brand/place names before rendering captions.
- Anchor visual cues (scene cuts, camera punches, stickers, SFX) to **spoken word timestamps**, not arbitrary fixed intervals.

## 3. Layered Sound Design (3-Layer Mix)
Avoid bare monotone VO over silence (hurts retention & YPP Pillar 4 originality):
1. **Voiceover (Primary):** Crisp, centered, `-14` to `-16 LUFS` solo, gentle high-pass (`80 Hz`) if muddy.
2. **Background Music (Bed):** Matched to scene mood, sitting **`-16 dB` to `-22 dB`** below VO, dynamically sidechain-ducked whenever speech is active. Never blast a loud music loop over frame 0 speech.
3. **Scene-Synced SFX & Stings:** Place deliberate hits on transitions, UI pop-ins, zooms, reveals, and emotional turns:
   - Whooshes (`-10` to `-14 dB`): whip pans, fast cuts, zoom-ins.
   - Pops / UI clicks (`-12` to `-16 dB`): text cards, counters, callout arrows.
   - Impacts / Risers / Stings (`-8` to `-12 dB`): plot turns, tension build, chapter reveals.
   - Room tone / low ambience (`-28` to `-34 dB`): bridges quiet dramatic holds so the track never drops to digital zero.
- **SFX & BGM Precedence (check `AGENTS.md` §5 bans first — never download internet audio for `konten-animasi` or replace `papercraft` paper foley):**
  1. **Package-native synth/tools** first.
  2. **`earshot`** (`Tools/standalone/earshot/.venv/Scripts/earshot.exe`) for 922 realistic public-domain foley designs & objective audio listening (`timeline`, `realness`, `critique`), and **`real-sound`** (`Tools/standalone/earshot/skills/real-sound/`) for CC0/CC-BY curated soundtracks with bar-locked `arrange.py` + `audit.py`.
  3. **`compose_bgm.py`** (`Tools/pipeline/audio/compose_bgm.py`) for unique seeded multi-genre copyright-free procedural BGM (6 genres, 12 keys, automatic pre-hero silence + `beats.json`) or **`openverse_cli.py`** (`--license cc0,pdm,by`) for commercial-safe recordings.
  4. **`Tools/pipeline/sfx/`** (19 basic procedural WAVs) as last zero-latency fallback.

## 4. Loudness Mastering (`-14 LUFS` YouTube / Shorts Standard)
- Target: **Integrated `-14.0 LUFS`** (`±1.5 LU`), **True Peak `<= -1.0 dBTP`**, **48,000 Hz stereo AAC (`192k`)**.
- Global 2-pass linear helper (supports VO + sidechain-ducked BGM + timed `--sfx` / `--sfx-cues` layers):
  ```powershell
  # Mix VO + auto-ducked BGM + timed SFX cues with true 2-pass linear -14 LUFS:
  python "Tools/pipeline/audio/master_audio.py" --vo "vo.wav" --bgm "bgm.wav" --sfx "sfx/hit.wav@14.0:-3" --output "mix.wav" --bgm-db -18

  # 2-pass normalize finished MP4 video audio stream without re-encoding video:
  python "Tools/pipeline/audio/master_audio.py" --input "raw.mp4" --output "final.mp4"
  ```
- **Provenance:** Log every audio/BGM/SFX file in `Project/<N>_project/assets/ASSET_MANIFEST.json` and verify with `Tools/pipeline/compliance/asset_firewall.py`.
