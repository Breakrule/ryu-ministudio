# Mini Studio — Style Package Audit & Preview Catalog (Updated)

> Generated strictly outside read-only `SKILL\`.
> Browse visually via [`STYLE_CATALOG_ALL_16.jpg`](./STYLE_CATALOG_ALL_16.jpg), [`artemnovitcki-style/CONTACT_SHEET_10_STYLES.jpg`](./artemnovitcki-style/CONTACT_SHEET_10_STYLES.jpg), or open [`index.html`](./index.html).

## 1. Machine Runtime Readiness (Verified via `Tools/runners/studio_doctor.py`)

| Tool / Environment | Version / Status | Notes |
| :--- | :--- | :--- |
| System `python` | `Python 3.15.2` | `numpy`, `scipy`, `edge-tts`, `ffmpeg-normalize`, all stdlib `Tools/` scripts |
| `Tools/runtimes/playwright/pw_python.cmd` | `Python 3.13.12` | `PIL`, `numpy`, `playwright`, `faster-whisper`, `edge-tts` + local Chromium |
| `Tools/runtimes/manim/manim.cmd` | `Manim Community v0.22.1` | Pango `Text`/`MarkupText` STEM vectors (no `pdflatex` required) |
| `Tools/runtimes/hyperframes/` | `0.10.10` | Local `hyperframes.cmd` CLI |
| `Tools/standalone/video-director/` | `Python 3.13.12` | `check_timeline.py`, `qa_video.py`, clean-context Critic rubric (`.agents/skills/video-director`) |
| `Tools/standalone/earshot/` | `Python 3.13.12` | 922 foley designs + `earshot` listener + `real-sound` license/mix suite + `librosa` beat detection |
| `Tools/standalone/ffmpeg-skill/` | `4.40.16` | 41 stdlib FFmpeg post-processing scripts (94/94 doctor capabilities) |
| `Tools/vendor/` | Offline Local Pack | MIT `Three.js r187` (`three.module.js`, `three.core.js`), `gsap.min.js`, 18 SIL OFL fonts (`fonts.css`) |
| `ffmpeg` / `ffprobe` | `9.1-full_build` | H.264 (`libx264`), AAC `48 kHz`, `libass`, 2-pass `loudnorm` |

## 2. Active Style Packages (16 Active Packages / 25 Distinct Styles)

| # | Location | Style ID | Status | Preview Card | Notes |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 01 | `SKILL/clay-diorama-3d` | `clay-diorama-3d` | **Flagship Engine** | [`17_clay-diorama-3d.png`](./17_clay-diorama-3d.png) | Multi-shot `build_clay.py` + `render_clay.py` (indoor+outdoor sets, lip-sync, blinks, 6 moods, waypoints, PCF shadows, collision audit) |
| 02 | `SKILL/editorial-collage` | `editorial-collage` | **Flagship Engine** | [`16_editorial-collage.png`](./16_editorial-collage.png) | Multi-scene `build_collage.py` (giant evidence-board camera, torn masks, Openverse CC0/PDM, yarn SVG, highlighter & stat counters) |
| 03 | `SKILL/handdrawn-cinema` | `handdrawn-cinema` | **Flagship Engine** | [`15_handdrawn-cinema.png`](./15_handdrawn-cinema.png) | Multi-shot `build_cinema.py` (2.5D depth parallax, motivated transitions, SFX cue sheet, Nano Banana 2.1 lock, OFL captions) |
| 04 | `SKILL/papercraft` | `papercraft-popup` | **Flagship** | [`06_papercraft.png`](./06_papercraft.png) | Best-in-class procedural cardstock 3D/2D diorama (`--lufs -14`) |
| 05 | `SKILL/pov-painted-3d` | `pov-painted-3d` | `OK` + Wrapper | [`08_pov-painted-3d.png`](./08_pov-painted-3d.png) | Interactive end cards + CastRegistry + collision audit (`SKILL_WRAPPERS.md` §7) |
| 06 | `SKILL/cartoon-premium-kit` | `2d-in-3d-toon` | `OK` + Wrapper | [`03_cartoon-premium-kit.png`](./03_cartoon-premium-kit.png) | Sun shadows + face shading (`modern_props_and_cast.js` + `vo_pipeline.py`) |
| 07 | `SKILL/robmotion` | `blocky-3d-showcase` | `OK` + Wrapper | [`10_robmotion.png`](./10_robmotion.png) | R3F GTAO + 4096 shadows (`modern_props_and_cast.js`, zero "Roblox" trademarks) |
| 08 | `SKILL/bedah-klasik` | `3d-blueprint-cutaway` | `OK` + Wrapper | [`02_bedah-klasik.png`](./02_bedah-klasik.png) | 10-beat cutaway (`earshot` replaces Pixabay MP3s; `three_polish_kit.js` shadows) |
| 09 | `SKILL/pixel-animation-v2` | `pixel-animation-v2` | `OK` | [`13_pixel-animation-v2.png`](./13_pixel-animation-v2.png) | Universal 60fps Bayer pixel explainer (`check-directing.mjs`; rotate via `episode_ledger.py`) |
| 10 | `SKILL/manim` | `manim` | `OK` + Wrapper | [`14_manim.png`](./14_manim.png) | Live ManimCE 0.22.1 Pango vectors (never copy quarantined `3b1b` examples) |
| 11 | `SKILL/pixel-engineering-cutaway` | `pixel-xray-cutaway` | `OK` + Wrapper | [`07_pixel-engineering-cutaway.png`](./07_pixel-engineering-cutaway.png) | Zero-cut pixel loop (pair `compose_bgm.py` for unique BGM) |
| 12 | `SKILL/psych-parable` | `silhouette-psych-parable` | `OK` + Wrapper | [`09_psych-parable.png`](./09_psych-parable.png) | Sloped leg IK silhouettes (`SKILL_WRAPPERS.md` §3 fixes `<defs>` leak + adds shadows) |
| 13 | `SKILL/stikman-cerita` | `pastel-stickman-story` | `OK` + Wrapper | [`11_stikman-cerita.png`](./11_stikman-cerita.png) | Virtual 2D camera (`pw_python.cmd` + custom cast + `compose_bgm.py`) |
| 14 | `SKILL/konten-animasi` | `29-style-html-anim` | `OK` + Wrapper | [`04_konten-animasi.png`](./04_konten-animasi.png) | 4-stage checkpoint HTML/SVG (pair `vo_pipeline.py` + `compose_bgm.py`) |
| 15 | `SKILL/motion-graphics` | `rez-motion-custom` | `Use video-director` | [`05_motion-graphics.png`](./05_motion-graphics.png) | Route via `.agents/skills/video-director` + HyperFrames Registry |
| 16 | `SKILL/artemnovitcki-style` | `10-style suite` | `OK` + Wrapper | [`01_artemnovitcki-style.png`](./01_artemnovitcki-style.png) | Run via `win_npx_run.py --local-hf` + `SKILL_WRAPPERS.md` §5; zero trademark titles |

### Purged Copyright-Risk Assets
- **`SKILL/zelva-story-video`** — Permanently deleted (replaced by **`SKILL/handdrawn-cinema/`**).
- **`SKILL/manim/examples/{attention,lorenz_attractor.py}`** — Permanently deleted (replaced by `SKILL/manim/templates/pango_scene.py`).
- **`SKILL/bedah-klasik/template/assets/sfx/*.mp3`** — Permanently deleted (use `earshot` / CC0 / bundled `.wav`s).
