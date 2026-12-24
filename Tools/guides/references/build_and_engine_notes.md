# Build & Engine Notes (Windows + Read-Only `SKILL/` Supplement)

Use this reference for shared deterministic animation architecture, HyperFrames/Remotion/Canvas/Python engine hygiene, and Windows gotchas when a package omits build details.

---

## 1. Read-Only `SKILL/` Isolation
- Never write `node_modules`, `build/`, audio, frames, or checkpoints inside `SKILL/<package>/`.
- Put all generated project code inside `Project/<N>_project/src/`, temporary chunks/frames inside `Project/<N>_project/build/`, media inside `Project/<N>_project/assets/`, and QA strips inside `Project/<N>_project/verify/`.
- When importing helper scripts from `SKILL/<package>/scripts/`, append that path via `sys.path.insert(0, ...)` from your script in `Project/<N>_project/src/`.

## 2. Deterministic Rendering Contract (All Engines)
- **Zero wall-clock dependencies:** Never drive animation from `Date.now()`, `performance.now()`, `requestAnimationFrame` delta time, CSS `@keyframes` uncoupled from frame seek, or unseeded `Math.random()`.
- **Pure function of time/frame:** Every transform, opacity, camera position, particle, and caption must compute deterministically from `t` (seconds) or `frame / fps` using a seeded PRNG (`mulberry32` / `random.Random(seed)`).
- **Exact duration lock:** Total rendered frame count must equal `ceil(audio_duration_sec * fps)` so audio and video end cleanly with zero black freeze or clipped final word.

## 3. Windows & Local Environment Gotchas
- **UTF-8 safety:** Never edit `.ts/.tsx/.js/.html/.py/.md` files via PowerShell `Set-Content` (defaults to legacy encoding/BOM issues). Always use `write_file`/`edit_file` or Python with `encoding="utf-8"`.
- **Python & CLI runtimes on this machine:**
  - Default `python` = **Python 3.15** (has `numpy`, `scipy`, `ffmpeg-normalize`, `edge-tts`, stdlib tools: `qc_render.py`, `master_audio.py`, `compose_bgm.py`, `check_green_dollar.py`, `asset_firewall.py`, `episode_ledger.py`, `studio_doctor.py`).
  - **Playwright + `faster-whisper` + Pillow** = **`Tools/runtimes/playwright/pw_python.cmd`** (Python 3.13.12 + `playwright` + `numpy` + `Pillow` + `faster-whisper` + `edge-tts` + local Chromium). Use for `papercraft`, `stikman-cerita`, `konten-animasi`, `vo_pipeline.py`, `align.py`, `transcribe.py`.
  - **Manim Community `0.22.1`** = **`Tools/runtimes/manim/manim.cmd`** (`manim_python.cmd`).
  - **HyperFrames CLI `0.10.10`** = **`Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd`**.
  - **Video Director QA (`check_timeline.py`, `qa_video.py`)** = **`Tools/standalone/video-director/.venv/Scripts/python.exe`**.
  - **Earshot / Real-Sound / Beat-Sync (`librosa`)** = **`Tools/standalone/earshot/.venv/Scripts/python.exe`** & `earshot.exe`.
  - **Windows Runners:** Wrap noisy builds with `python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/cmd.log" -- <cmd>` and wrap read-only `artemnovitckii-style-pack` `build.py` scripts with `python "Tools/runners/win_npx_run.py" --local-hf <script.py>`.
  - **Offline Libraries (`Tools/vendor/`):** Prefer local `Tools/vendor/js/` (`three.module.js`, `three.core.js`, `gsap.min.js`) and `Tools/vendor/fonts/fonts.css` (18 SIL OFL fonts) over external CDNs.
- **Headless WebGL fallback:** If GPU acceleration is unavailable in headless Chrome/Remotion/HyperFrames, pass `GL=swangle` / `--gl=swiftshader` and warn the user once about slower render speed.
- **Chunked rendering for `1–10 min` and `>10 min`:** Render chapters independently (`build/ch_01.mp4`, `ch_02.mp4`, ...) with identical codec/resolution/fps/sample-rate, then join with `ffmpeg -f concat -safe 0 -i build/chapters.txt -c copy`.
