# Mini Studio — Read-Only `SKILL/` Windows, Offline & Bug Workaround Playbook

Because `SKILL/<package>/` is **100% read-only**, apply these external wrappers inside `Project/<N>_project/src/` whenever using a `SKILL/` bundle that has known Windows, offline CDN, leak, or copyright-hygiene quirks.

---

## 1. `SKILL/zelva-story-video` — **QUARANTINED**
- **Reason:** Contains zero executable engine AND bundles ripped `@ZelvaStudio` MP4/frames/scripts + commercial font `Futura Bold`.
- **Use Instead:** **`SKILL/handdrawn-cinema/SKILL.md`** (`gemini-nano-banana-2.1` + HyperFrames 24 fps + OFL fonts + `vo_pipeline.py`).

## 2. `SKILL/manim` — No-LaTeX & Clean-IP Rules
- **Quarantined Examples:** **NEVER** copy or derive from `SKILL/manim/examples/attention/*` or `lorenz_attractor.py` (unlicensed `3b1b/videos` code).
- **No `pdflatex` on this host:** Always use `Text(...)` / `MarkupText(...)` (Pango, works out of the box) instead of `MathTex`/`Tex`. Always run via `"Tools/runtimes/manim/manim.cmd" -qh` (never `-p` GUI preview).
- **Anti-3b1b Sameness:** Override `#000000` background (`self.camera.background_color = "#101522"` or warm paper `#F4EFE6`) and sync beats with `vo_pipeline.py` + `compose_bgm.py`.

## 3. `SKILL/psych-parable` — Fix `<defs>` DOM Leak & Offline Fonts
- **SVG `<defs>` Leak Workaround (`silhouette_rig.js:227`):** When animating frame-by-frame in `Project/<N>_project/src/`, clear dynamic clip/filter nodes before re-posing each frame:
  ```js
  defs.querySelectorAll('[id^="srig-clip-"]').forEach(n => n.remove());
  ```
- **Offline GSAP & Fonts:** Copy `Tools/vendor/js/gsap.min.js` and `Tools/vendor/fonts/` into `Project/<N>_project/src/vendor/` instead of `cdn.jsdelivr.net` / Google Fonts; initialize `window.__timelines = window.__timelines || {};`.
- **Add Grounded Shadows & Props:** Draw soft contact shadow ellipses under feet (`Tools/director/canvas_polish_kit.js`) and avoid repeating the 5 default names (`Raka, Dimas, Sari, Ayu, Bima`) or verbatim 9-beat phrases.

## 4. `SKILL/bedah-klasik` — Replace Pixabay MP3s & Offline Three.js/Fonts
- **Zero Pixabay Redistribution:** Do **NOT** copy `SKILL/bedah-klasik/template/assets/sfx/*.mp3` into projects. Generate foley via `earshot make` or `openverse_cli.py --license cc0` and add subtle BGM via `compose_bgm.py`.
- **Offline Vendor + Cast Shadows:** Point importmap in `Project/<N>_project/src/` to local `Tools/vendor/js/three.module.js`, copy `Inter`/`JetBrains Mono` from `Tools/vendor/fonts/`, and enable real PCF soft shadows via `Tools/director/three_polish_kit.js`.

## 5. `SKILL/artemnovitcki-style` — Windows Runner & Clean Branding
- **Windows `npx` Crash:** Always run `build.py` scripts via `python "Tools/runners/win_npx_run.py" --local-hf "SKILL/artemnovitcki-style/skills/<name>/build.py" ...`.
- **Windows `zach-d-films/engine/render.mjs` 404 Bug:** When copying `zach-d-films/engine/` to `Project/<N>_project/src/`, replace `new URL(import.meta.url).pathname` with `fileURLToPath(import.meta.url)` (`import { fileURLToPath } from 'node:url'`).
- **Windows `stick-figure/engine/tools/render.js` URI Bug:** Replace `'file://' + process.cwd() + '/web/index.html'` with `pathToFileURL(path.resolve('web/index.html')).href`.
- **Zero Trademark Risk:** Never put trademarked creator/game names (`Minecraft`, `Kurzgesagt`, `Zach D Films`, `Dan Koe`) in output titles, descriptions, or tags. Pair silent quick skills with `compose_bgm.py` + `earshot`.

## 6. `SKILL/robmotion` & `SKILL/cartoon-premium-kit` — Break Theme Lock & Windows Env
- **Break Ottoman / 1930s Lock:** Import `Tools/upgrades/modern_props_and_cast.js` in `Project/<N>_project/src/` for modern outfits, hair/hijab/beanie/glasses, detailed wheeled cars, lamps, benches, and seeded crowds.
- **Windows Env Syntax (`cartoon-premium-kit`):** Run `$env:REMOTION_LOOK="full"; npx remotion ...` in PowerShell instead of POSIX `REMOTION_LOOK=full remotion ...`. Use `Tools/pipeline/audio/vo_pipeline.py` instead of broken `pocketsphinx` `align.py`.
- **Zero Creator Cloning:** Never copy `"Ricks Clips"` or `"Roblox"` trade dress/titles; treat as original 2D-in-3D toon / blocky-plastic avatar animation.

## 7. `SKILL/pov-painted-3d` — Fix Mood Case, Offline Vendor & Detailed Vehicles
- **Mood Casing:** Keep camelCase (`warmNight`, etc.) in `timeline.json` (do not lowercase via `align_script.py`).
- **Offline Vendor:** Point `index.html` inside `Project/<N>_project/src/` to local `Tools/vendor/js/three.module.js` and `Tools/vendor/fonts/` (`Fredoka`, `Nunito`).
- **Upgraded Vehicles & Crowds:** Replace 2-box exterior cars with `createModernCar()` + `createSeededCrowd()` from `Tools/upgrades/modern_props_and_cast.js` & `three_polish_kit.js`.

## 8. `SKILL/stikman-cerita` & `SKILL/pixel-engineering-cutaway` — Windows & Anti-Sameness
- **`stikman-cerita`:** Always invoke via `"Tools/runtimes/playwright/pw_python.cmd"`, use `vo_pipeline.py` (`words_flat.json`), replace toy `audio.py` with `compose_bgm.py` + `earshot`, add floor shadows/textures, and define custom non-SMP cast clothes/palettes.
- **`pixel-engineering-cutaway`:** Never reuse the single hardcoded 120 BPM D-Dorian BGM on consecutive videos — generate unique scores via `compose_bgm.py`, or build pixel cutaways inside `pixel-animation-v2` (which works cleanly on Windows without `cv2`/Linux font paths).

## 9. `SKILL/motion-graphics` — Use Executable Engines Instead of Prose-Only
- Rather than one-shot LLM HTML from 3 markdown files, route motion graphics through **`.agents/skills/video-director`** + **HyperFrames (`Tools/runtimes/hyperframes`)** + **`SKILL/editorial-collage/`** or **`hyperframes-registry`** components.
