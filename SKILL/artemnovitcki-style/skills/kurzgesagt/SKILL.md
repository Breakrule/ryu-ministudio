---
name: kurzgesagt
description: Makes a Kurzgesagt-style flat-vector science explainer reel with variable bar-locked duration (4s–24s+), Epic Mountain-inspired procedural synth BGM + beat-locked pop SFX, mathematically seamless looping, and enriched 4-layer vector depth (3-layer cosmic parallax, stepped crescent shadows, halftone texture, rim lighting, comet trails, squash-and-stretch, and kinetic captions). Use when the user runs /kurzgesagt or asks for a Kurzgesagt-style animation or flat-vector science explainer.
---

# /kurzgesagt (Director's Edition)

```
┌─────────────────────────┐
│     [✓ Awet 12 Jam!]    │  bright hero tag pops on beat with cosmic chime
│  ·   ✦     ○  (nebula)  │  3-layer cosmic parallax + integer-cycle twinkling stars
│ [Pill]─● ╭─────╮ ●─[Pill]│ 4-layer flat-vector shading + halftone + rim light
│          │ ◐ ◑ │        │  squash-and-stretch + tapered comet energy trails
│          ╰─────╯        │  1-bar collapse-back -> seamless infinite loop
│  Suhu terkunci *12 jam* │  kinetic white caption + gold highlight, low & centred
└─────────────────────────┘
```

## First use
Needs `ffmpeg`, `Node.js 18+`, `Python 3.9+` with `numpy`.
```bash
SKILL_DIR="<base directory of this skill>"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -s "$KIT/vendor/gsap.min.js" ] || bash "$KIT/setup.sh"
```

## Step 0 — Mandatory Voiceover Check & Humanized Script (Ask First!)

**Before writing any script, scene, or spec**, ALWAYS ask the user:
1. **"Apakah voiceover (narator) sudah dibuat?"**
   - **Jika sudah ada file VO** (misal upload dari **ElevenLabs** `.mp3`/`.wav`/`.m4a`): minta path filenya, lalu jalankan `align_vo.py` (**`faster-whisper`**) untuk mengekstrak timestamp kata/kalimat (`<vo>.words.json`) sebelum menyusun timeline animasi agar setiap beat & caption sinkron dengan ucapan.
   - **Jika belum dibuat**, tanyakan pilihannya:
     1. **Upload file voiceover dulu (ElevenLabs)** — buatkan naskah TTS siap-salin (*copy-ready*) terlebih dahulu dengan alur di bawah, lalu tunggu user mengupload file audio sebelum render.
     2. **Generate otomatis dengan `edge-tts`** (misal `id-ID-ArdiNeural` / `id-ID-GadisNeural`).
     3. **Tanpa narator** (musik BGM + beat-locked SFX saja).

### Generating Copy-Ready Narration Script (Humanizer + Expressions)
When writing a narration script for ElevenLabs or `edge-tts`:
1. **Humanize First (`Tools/standalone/humanizer/CHEATSHEET.md`):** Read and apply `d:\animation\Mini Studio\Tools\standalone\humanizer\CHEATSHEET.md` to strip AI writing tells — remove *not-X-but-Y* contrasts, dramatic one-line closers, forced triads, inflated claims, and robotic transitions. Write short, spoken sentences that sound like one curious human talking to another.
2. **Voiceover Synthesis (`Tools/pipeline/audio/vo_pipeline.py`):** Use `vo_pipeline.py` (`--engine gemini --style "curious crisp science narrator"`, `--engine edge`, or `--audio <recorded.wav>`) so word alignment (`words.json`) and captions (`captions.srt`) stay 100% synced. (Never include third-party creator brand names in video titles, tags, or visuals.)
3. **Include Narrator Speech Style Suggestion:** Always give the user recommended delivery notes (voice character, pacing ~135–150 WPM, Eleven v4 / Eleven v4 Turbo settings: Stability `0.40–0.50`, Similarity `0.75`, Style `0.20–0.35`, Speed `1.0–1.05x`).
4. **Save & Display:** Save the copy-ready text to `Project/<N>_project/assets/vo_script_elevenlabs.txt` AND print it in a plain code block in chat for one-click copy.

---

## Steps
1. **Choose duration by topic complexity (bar-locked at 120 BPM, 1 bar = 2.0s):**
   - Quick fact / 1–2 beats: **`4.0s` – `6.0s`** (2–3 bars)
   - Standard single mechanism / cutaway: **`8.0s` – `12.0s`** (4–6 bars)
   - Multi-stage science explainer: **`14.0s` – `24.0s`** (7–12 bars)
   - When `"loop": true`, `build.py` automatically snaps `"duration"` to an exact bar boundary so music and motion loop with zero click.
2. **Write `<name>.kurz.json`** (see Spec below). Wrap 1 keyword per caption in `*asterisks*` to highlight it in Kurzgesagt gold (`#ffc93b`).
3. **Build:**
   ```bash
   python3 "$SKILL_DIR/build.py" <spec.json>
   ```
   - Add `--snap 1.0,4.0,9.0` for quick PNG checks without rendering video.
   - Add `--no-audio` to skip procedural BGM/SFX muxing.
4. **Check QA outputs:**
   - Inspect `<out>.sheet.jpg`: every caption sits on 1 line inside the red Instagram safe frame (`x: 100..980, y: 220..1500`), and no pill crosses the red border or obscures the subject.
   - Check `loop seam check` output (`mean_abs_diff` should be near `0–2`).
5. **Hand over** the final `.mp4` path — and if the user uploaded a voiceover file (e.g. `voiceover.mp3` in the workspace root), **move** it (do not leave a duplicate in root) into `Project/<N>_project/assets/` after render completes.

## Spec
```json
{
  "lines": [
    "Kenapa tumbler tahan *panas & dingin*?",
    "Ada *ruang vakum* tanpa udara di dalam.",
    "Lapisan *tembaga* memantulkan panas balik.",
    "Suhu minuman terkunci awet *12 jam*."
  ],
  "tag": "Awet 12 Jam!",
  "duration": 12.0,
  "bpm": 120,
  "loop": true,
  "audio": true,
  "fps": 30,
  "payoff_at": 8.0,
  "sfx": [
    {"t": 0.5, "type": "whoosh_in"},
    {"t": 1.5, "type": "pop", "step": 0},
    {"t": 2.5, "type": "tick"},
    {"t": 3.0, "type": "pop", "step": 1},
    {"t": 8.0, "type": "payoff"},
    {"t": 10.5, "type": "whoosh_out"}
  ]
}
```
- **`lines`**: 1 to N short captions (`<=38 chars` plain text each). Use `*word*` for gold highlight.
- **`tag`**: Hero payoff pill (`<=18–20 chars`).
- **`duration`** (optional): Any topic-appropriate length in seconds (`4s`, `8s`, `12s`, `16s`, `24s`...). Omit to auto-size from `lines`.
- **`bpm`** (default `120`): Beat grid driving both GSAP cues and `audio.py`.
- **`loop`** (default `true`): Enables 4-phase seamless visual reset + tail-wrapped seamless BGM loop.
- **`audio`** (default `true`): Synthesizes stereo Epic Mountain-inspired cosmic synth BGM + beat-locked SFX via `audio.py` and muxes to AAC 192k.
- **`sfx`** (optional): Explicit beat-locked cue list (`pop`, `tick`, `whoosh_in`, `whoosh_out`, `bounce`, `thump`, `payoff`). If omitted, `audio.py` auto-generates cues from `lines`, `pop_times`, and `payoff_at`.
- **`template`** (optional): Custom HTML scene file next to the spec.
- **`out`** (optional): Output MP4 path.
- **`vo`** (optional): Path to uploaded narrator audio (e.g. ElevenLabs `"../assets/vo.mp3"`), or `"edge-tts"` to auto-generate with `edge-tts`. Aligned automatically via **`faster-whisper`** (`align_vo.py`) into `<vo>.words.json`; `build.py` auto-extends `duration` to fit the VO and ducks BGM (`vo_duck`, default `0.58`) smoothly while the narrator speaks.
- **`vo_text` / `vo_voice` / `vo_lang` / `vo_model`** (optional): Text & voice (`"id-ID-ArdiNeural"`) for `edge-tts`, language hint (`"id"` / `"en"`), and `faster-whisper` model (`"small"` default).

## Building Custom Topic Scenes (`vector_kit.js`)
For any non-planet topic, copy `template.html` next to your spec, set `"template": "my-scene.html"`, and load `vendor/vector_kit.js` (linked automatically by `build.py`). Available helpers on `window.KurzKit`:
- `KurzKit.initSpace(svg, tl, DUR, opts)` — 3-layer cosmic parallax (nebula blobs, orbital arcs, science `+` ticks, integer-cycle twinkling stars & 4-point sparkles).
- `KurzKit.addShadingOverlay(parent, clipId, x, y, w, h, opts)` — 4-layer Kurzgesagt shading (2-step dark indigo left crescent shadow, subtle halftone dot-grid, twin glossy specular dots, crisp right-edge rim-light).
- `KurzKit.drawPointer(parent, tl, pathD, dotX, dotY, color, tIn, tOut)` — Animated `stroke-dashoffset` connector line + anchor pulse, with clean loop retract at `tOut`.
- `KurzKit.popPill(id, x, y, tl, tIn, tOut, align)` — Safe-area clamped (`x: 102..978`) beat-pop pill with `back.out(2.3)` entry and `back.in(1.9)` loop reset.
- `KurzKit.squashImpact(target, tl, t, origin, sx, sy)` — Secondary-motion squash-and-stretch impulse.
- `KurzKit.addCometOrb(parent, tl, opts)` — Glowing energy/particle orb with directional tapered vector comet tail on exact integer loop cycles.
- `KurzKit.loopDrift(target, tl, DUR, ampY, ampX)` — Periodic sinusoidal float (`t=0` matches `t=DUR` in position and velocity).
- `KurzKit.scheduleCaptions(capIds, tl, times, DUR, LOOP)` — Kinetic fade/rise caption scheduler.

## Seamless Loop & Director Rules
1. **Mid-Life Frame 0:** The hero object must already exist on Frame 0 (closed/resting state), never starting from a blank void.
2. **1-Bar Collapse Window:** Reserve the final `1.0s–1.5s` (half to one full bar) to cleanly retract pills (`scale -> 0`), re-close cutaway shells, and return every transform to exact Frame 0 values.
3. **Integer Cycles Only:** Every twinkle, float, bob, or bounce must complete an integer number of cycles inside `DUR` (or fade out before `DUR - 0.3s`).
4. **Beat-Locked Audio + Visuals:** Keep visual pops, caption swaps, and impacts aligned to `0.5s` / `0.25s` beat subdivisions matching `spec.sfx`.
5. **Originality & Accuracy:** Check every scientific fact and number. Never copy Kurzgesagt's trademark bird characters.
