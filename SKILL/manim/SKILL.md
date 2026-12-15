---
name: manim
description: "Manim Community Edition (v0.22+) programmatic math, physics, CS, and algorithm explainer animation bundle for Mini Studio (16:9 or 9:16, 30 or 60 fps, Python + Cairo/Pango/OpenGL). Uses isolated runtime Tools/runtimes/manim/manim.cmd and combines modular ManimCE rules, templates, and stills-first verification."
version: 1.0.0
---

# Manim — Programmatic Math & STEM Explainer (Mini Studio)

Manim Community Edition renders deterministic vector, geometric, graph, and 3D math/CS explainer animations from Python. Every scene is declarative: build `Mobject`s, play timed `Animation`s inside `Scene.construct()`, verify key stills (`-sql -n a,b`), and render final MP4 into `Project/<N>_project/`.

> **Read-Only Bundle Rule:** Never write scripts, media caches, or `.mp4` files inside `SKILL/manim/`. Always write code in `Project/<N>_project/src/` and pass `--media_dir "Project/<N>_project/build/manim_media"`.

---

## 1. Studio Runtime & LaTeX Note

- **CLI wrapper:** `"d:\animation\Mini Studio\Tools\runtimes\manim\manim.cmd"` (isolated Python `3.13` venv, `Manim Community v0.22.1`)
- **Python wrapper:** `"d:\animation\Mini Studio\Tools\runtimes\manim\manim_python.cmd"`
- **Text vs LaTeX:**
  - `Text(...)` and `MarkupText(...)` (Pango) work **out-of-the-box** with zero external dependencies — use Unicode math symbols (`π`, `∑`, `∫`, `√`, `²`, `→`, `θ`, `∞`) + Pango markup when LaTeX is not installed.
  - `Tex(...)` / `MathTex(...)` require a LaTeX engine (`pdflatex` / MiKTeX / TinyTeX) on `PATH`. Check `Get-Command pdflatex` before using `MathTex`; if absent, use `Text`/`MarkupText` or ask the user before installing TinyTeX/MiKTeX.

---

## 2. Aspect Ratio & Resolution Presets

Configure `config` inside your scene file (or CLI flags):

| Format | Target | CLI Flags | Frame Width / Height |
| :--- | :--- | :--- | :--- |
| **YouTube Long (`16:9`)** | `1920x1080 @ 60fps` (or `30fps` for `>10 min`) | `-qh` (`--fps 30` if `>10 min`) | `14.22 x 8.0` units |
| **Shorts / Reels (`9:16`)** | `1080x1920 @ 60fps` (or `30fps`) | `-r 1080,1920 --fps 60` | Set `config.frame_width = 9.0; config.frame_height = 16.0` |
| **Fast Draft / Still Check** | `854x480` (16:9) or `480x854` (9:16) | `-ql` / `-sql` | Instant preview iteration |

---

## 3. Production Loop (Stills First → Stage A → Final Render → Audio/QC)

1. **Brief & Script:** Save `Project/<N>_project/src/script_brief.md` (apply `Tools/standalone/humanizer/CHEATSHEET.md` for VO/captions and Green-Dollar 0:00–0:15 clean framing).
2. **Author Scene:** Create `Project/<N>_project/src/scene.py` using templates in `templates/` (`basic_scene.py`, `camera_scene.py`, `threed_scene.py`). Load only the specific `rules/*.md` and `references/*.md` needed for the current scene.
3. **Stills Verification (Mandatory Before Full Encode):**
   Render key moments as PNGs (no slow video encode) into `Project/<N>_project/build/manim_media`:
   ```powershell
   & "Tools\runtimes\manim\manim.cmd" -sql -n 0,3 --media_dir "Project/<N>_project/build/manim_media" "Project/<N>_project/src/scene.py" MainScene
   & "Tools\runtimes\manim\manim.cmd" -sql --media_dir "Project/<N>_project/build/manim_media" "Project/<N>_project/src/scene.py" MainScene
   ```
   Tile inspected stills into `Project/<N>_project/verify/contact_sheet.jpg` and check: zero overlapping labels, zero clipped edges, clear hierarchy, intentional holds (`self.wait()`).
4. **Stage A (Pre-Render Impeccable Prompt):** Ask user `(Yes/No)` to run `impeccable` review on preview stills / thumbnail before final render.
5. **Final Render (Wrapped with `quiet_run.py`):**
   ```powershell
   python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/manim_render.log" -- "Tools/runtimes/manim/manim.cmd" -qh --media_dir "Project/<N>_project/build/manim_media" -o "Project/<N>_project/build/video_silent.mp4" "Project/<N>_project/src/scene.py" MainScene
   ```
6. **Audio Mix & Mastering (`-14 LUFS`):**
   - SFX/Foley: `Tools/standalone/earshot` (subtle ticks, whooshes, chimes on `Create`/`Transform` beats) or `Tools/pipeline/sfx/`.
   - BGM / VO: `Tools/pipeline/openverse/openverse_cli.py` or user/TTS VO, mixed & normalized with `Tools/pipeline/audio/master_audio.py` to `-14 LUFS` and muxed into `Project/<N>_project/<final>.mp4` (`h264`, `yuv420p`, `aac 48kHz`, `+faststart`).
7. **Deliverables & Stage B:**
   - Write `Project/<N>_project/publish.md` and `thumbnail_16x9.png` / `thumbnail_9x16.png`.
   - Ask user `(Yes/No)` for `Tools/pipeline/qc/qc_render.py` and optional `check_green_dollar.py`, and report token usage.

---

## 4. Bundled Reference Map (Load Only What You Need)

### Core Rules (`rules/`)
- `rules/scenes.md`, `rules/mobjects.md`, `rules/animations.md` — Scene lifecycle, VMobjects, play/wait
- `rules/creation-animations.md`, `rules/transform-animations.md`, `rules/animation-groups.md` — `Create`, `Transform`, `ReplacementTransform`, `LaggedStart`
- `rules/text.md`, `rules/latex.md`, `rules/text-animations.md` — Pango `Text`/`MarkupText` & LaTeX `MathTex`
- `rules/colors.md`, `rules/styling.md`, `rules/shapes.md`, `rules/lines.md` — Palettes, stroke/fill, primitives, arrows
- `rules/positioning.md`, `rules/grouping.md` — `next_to`, `align_to`, `VGroup.arrange` (avoid hardcoded magic coords)
- `rules/axes.md`, `rules/graphing.md`, `rules/3d.md` — `Axes`, `NumberPlane`, curves, `ThreeDScene`, `Surface`
- `rules/timing.md`, `rules/updaters.md`, `rules/camera.md` — `rate_func`, `ValueTracker`, `always_redraw`, `MovingCameraScene`
- `rules/cli.md`, `rules/config.md` — CLI flags and `config` options

### Deep Recipes (`references/`)
- `references/math-and-text.md` — `TransformMatchingTex`, `{{ }}` isolation, coloring substrings
- `references/graphs-and-updaters.md` — Animated dots, tangent lines, Riemann areas, counters
- `references/3d-and-camera.md` — 3D orbits, `fixed_in_frame_mobjects`, camera zooms

### Working Examples & Templates (`examples/`, `templates/`)
- `examples/basic_animations.py`, `math_visualization.py`, `updater_patterns.py`, `graph_plotting.py`, `3d_visualization.py`
- `templates/pango_scene.py` (zero-LaTeX default), `basic_scene.py`, `camera_scene.py`, `threed_scene.py`
