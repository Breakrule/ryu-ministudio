# Mini Studio — Style Package Audit & Preview Catalog (Updated)

> Generated strictly outside read-only `SKILL\`.
> Browse visually via [`STYLE_CATALOG_ALL_24.jpg`](./STYLE_CATALOG_ALL_24.jpg), [`artemnovitcki-style/CONTACT_SHEET_10_STYLES.jpg`](./artemnovitcki-style/CONTACT_SHEET_10_STYLES.jpg), or open [`index.html`](./index.html).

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

## 2. Active Style Packages (26 Active Packages / 59 Distinct Styles)

| # | Location | Style ID | Status | Preview Card | Notes |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 01 | `SKILL/physics-sim-arcade` | `physics-sim-arcade` | **Flagship Engine** | [`18_physics-sim-arcade.png`](./18_physics-sim-arcade.png) | 60fps pure-Python NumPy/Pillow SDF bloom physics (`escape_rings`, `marble_race`, `crowd_bottleneck`, `sorting_battle`) + sample-accurate 48 kHz collision synth |
| 02 | `SKILL/ui-native-motion` | `ui-native-motion` | **Flagship Engine** | [`19_ui-native-motion.png`](./19_ui-native-motion.png) | 60fps offline dual-theme OS motion (`liquid-glass` Bento + `retro-95` beveled cascade), damped spring physics, live cursor & 10 haptic SFX WAVs |
| 03 | `SKILL/iso-cozy-diorama` | `iso-cozy-diorama` | **Flagship Engine** | [`20_iso-cozy-diorama.png`](./20_iso-cozy-diorama.png) | 30fps offline Three.js r187 orthographic cutaway miniature rooms (`rainy-coder-loft`, `midnight-ramen-bar`, `sunlit-bookshop`, `tiny-micro-apartment`), 2048px PCF shadows & Box3 audit |
| 04 | `SKILL/riso-notebook-loop` | `riso-notebook-loop` | **Flagship Engine** | [`21_riso-notebook-loop.png`](./21_riso-notebook-loop.png) | 24fps cam / 12fps 3-frame line-boil Risograph zine & notebook doodle loops (4 paper/chalk stocks, multiply halftone grain, chisel highlighter, 12 boiling icons) |
| 05 | `SKILL/fern-terrain-doc` | `fern-terrain-doc` | **Flagship Engine** | [`22_fern-terrain-doc.png`](./22_fern-terrain-doc.png) | 30fps offline Three.js r187 dark topographic DEM contour isoline mini-docs (`subsea-cable-corridor`, `maritime-strait`, `mountain-megaproject`), glowing routes & radar dossier HUD |
| 06 | `SKILL/blob-comedy-skit` | `blob-comedy-skit` | **Flagship Engine** | [`23_blob-comedy-skit.png`](./23_blob-comedy-skit.png) | 30fps offline Canvas2D solo/duo squishy bean acting rig (volume-honest squash-stretch, 8 moods, props, snap-zoom freeze punchlines, 10 comedy SFX WAVs) |
| 07 | `SKILL/scale-and-data-race` | `scale-and-data-race` | **Flagship Engine** | [`24_scale-and-data-race.png`](./24_scale-and-data-race.png) | 60fps dual-mode data & scale studio: Canvas2D spring `bar_race` + Three.js r187 logarithmic 3D `scale_parade` with glowing laser caliper (`FACTS.md` verified) |
| 08 | `SKILL/ps1-retro-3d` | `ps1-retro-3d` | **Flagship Engine** | [`25_ps1-retro-3d.png`](./25_ps1-retro-3d.png) | 30fps offline Three.js r187 retro 90s 3D mystery (`270×480` NearestFilter, vertex-snap wobble, 15-bit Bayer dither, dense fog, CRT scanlines, RPG box & A/B cliffhanger) |
| 09 | `SKILL/clay-diorama-3d` | `clay-diorama-3d` | **Flagship Engine** | [`17_clay-diorama-3d.png`](./17_clay-diorama-3d.png) | Multi-shot `build_clay.py` + `render_clay.py` (indoor+outdoor sets, lip-sync, blinks, 6 moods, waypoints, PCF shadows, collision audit) |
| 10 | `SKILL/editorial-collage` | `editorial-collage` | **Flagship Engine** | [`16_editorial-collage.png`](./16_editorial-collage.png) | Multi-scene `build_collage.py` (giant evidence-board camera, torn masks, Openverse CC0/PDM, yarn SVG, highlighter & stat counters) |
| 11 | `SKILL/handdrawn-cinema` | `handdrawn-cinema` | **Flagship Engine** | [`15_handdrawn-cinema.png`](./15_handdrawn-cinema.png) | Multi-shot `build_cinema.py` (2.5D depth parallax, motivated transitions, SFX cue sheet, Nano Banana 2.1 lock, OFL captions) |
| 12 | `SKILL/papercraft` | `papercraft-popup` | **Flagship** | [`06_papercraft.png`](./06_papercraft.png) | Best-in-class procedural cardstock 3D/2D diorama (`--lufs -14`) |
| 13 | `SKILL/pov-painted-3d` | `pov-painted-3d` | `OK` + Wrapper | [`08_pov-painted-3d.png`](./08_pov-painted-3d.png) | Interactive end cards + CastRegistry + collision audit (`SKILL_WRAPPERS.md` §7) |
| 14 | `SKILL/cartoon-premium-kit` | `2d-in-3d-toon` | `OK` + Wrapper | [`03_cartoon-premium-kit.png`](./03_cartoon-premium-kit.png) | Sun shadows + face shading (`modern_props_and_cast.js` + `vo_pipeline.py`) |
| 15 | `SKILL/robmotion` | `blocky-3d-showcase` | `OK` + Wrapper | [`10_robmotion.png`](./10_robmotion.png) | R3F GTAO + 4096 shadows (`modern_props_and_cast.js`, zero "Roblox" trademarks) |
| 16 | `SKILL/bedah-klasik` | `3d-blueprint-cutaway` | `OK` + Wrapper | [`02_bedah-klasik.png`](./02_bedah-klasik.png) | 10-beat cutaway (`earshot` replaces Pixabay MP3s; `three_polish_kit.js` shadows) |
| 17 | `SKILL/pixel-animation-v2` | `pixel-animation-v2` | `OK` | [`13_pixel-animation-v2.png`](./13_pixel-animation-v2.png) | Universal 60fps Bayer pixel explainer (`check-directing.mjs`; rotate via `episode_ledger.py`) |
| 18 | `SKILL/manim` | `manim` | `OK` + Wrapper | [`14_manim.png`](./14_manim.png) | Live ManimCE 0.22.1 Pango vectors (never copy quarantined `3b1b` examples) |
| 19 | `SKILL/pixel-engineering-cutaway` | `pixel-xray-cutaway` | `OK` + Wrapper | [`07_pixel-engineering-cutaway.png`](./07_pixel-engineering-cutaway.png) | Zero-cut pixel loop (pair `compose_bgm.py` for unique BGM) |
| 20 | `SKILL/psych-parable` | `silhouette-psych-parable` | `OK` + Wrapper | [`09_psych-parable.png`](./09_psych-parable.png) | Sloped leg IK silhouettes (`SKILL_WRAPPERS.md` §3 fixes `<defs>` leak + adds shadows) |
| 21 | `SKILL/stikman-cerita` | `pastel-stickman-story` | `OK` + Wrapper | [`11_stikman-cerita.png`](./11_stikman-cerita.png) | Virtual 2D camera (`pw_python.cmd` + custom cast + `compose_bgm.py`) |
| 22 | `SKILL/konten-animasi` | `29-style-html-anim` | `OK` + Wrapper | [`04_konten-animasi.png`](./04_konten-animasi.png) | 4-stage checkpoint HTML/SVG (pair `vo_pipeline.py` + `compose_bgm.py`) |
| 23 | `SKILL/motion-graphics` | `rez-motion-custom` | `Use video-director` | [`05_motion-graphics.png`](./05_motion-graphics.png) | Route via `.agents/skills/video-director` + HyperFrames Registry |
| 24 | `SKILL/artemnovitckii-style-pack` | `15-style suite` | `OK` + Wrapper | [`01_artemnovitcki-style.png`](./01_artemnovitcki-style.png) | 15 sub-styles (`ps2`, `sims`, `roblox`, `anthropic`, `vox` + 10 original); run via `win_npx_run.py --local-hf` + `SKILL_WRAPPERS.md` §5; zero trademark titles |
| 25 | `SKILL/ricks-style` | `ricks-style` | `OK` + Wrapper | *Pending capture* | 55–70s `9:16` 2D-in-3D toon shorts (Three.js + Remotion, ink pass, DoF, Python SFX/march synth); `references/frames/` & `sheets/` study-only (`SKILL_WRAPPERS.md` §10) |
| 26 | `SKILL/stickman-style` | `stickman-style` | `OK` + Wrapper | *Pending capture* | 20-style Stickman Video Director (`A1–A10` Model Engine + `B1–B10` Code Engine) + 890 CC0/CC-BY audio assets (`SKILL_WRAPPERS.md` §11) |

### Purged Copyright-Risk Assets
- **`SKILL/zelva-story-video`** — Permanently deleted (replaced by **`SKILL/handdrawn-cinema/`**).
- **`SKILL/manim/examples/{attention,lorenz_attractor.py}`** — Permanently deleted (replaced by `SKILL/manim/templates/pango_scene.py`).
- **`SKILL/bedah-klasik/template/assets/sfx/*.mp3`** — Permanently deleted (use `earshot` / CC0 / bundled `.wav`s).
