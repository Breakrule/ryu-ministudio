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

## 5. `SKILL/artemnovitckii-style-pack` — Windows Runner, Read-Only Kit & Clean Branding
- **15 Sub-Styles:** `ps2`, `sims`, `roblox`, `anthropic`, `vox`, `low-poly`, `minecraft`, `zach-d-films` (`zach-3d-films`), `kurzgesagt`, `dan-koe`, `stick-figure`, `map-route`, `breakdown`, `graph`, `minimalistic-graphics`.
- **Windows HyperFrames Runner:** Run quick `build.py` scripts via `python "Tools/runners/win_npx_run.py" --local-hf "SKILL/artemnovitckii-style-pack/skills/<name>/build.py" ...` so `npx` routes to local `Tools/runtimes/hyperframes`.
- **Read-Only `SKILL/` Setup Rule:** Never run `kit/setup.sh` or `kit/setup.ps1` inside `SKILL/artemnovitckii-style-pack/` (would pollute `SKILL/` with `node_modules`). Copy needed template + `Tools/vendor/` (`gsap.min.js`, `three.module.js`) into `Project/<N>_project/src/` instead.
- **Windows `stick-figure/engine/tools/render.js` URI Bug:** When copying `stick-figure/engine/` to `Project/<N>_project/src/`, replace `'file://' + process.cwd() + '/web/index.html'` with `pathToFileURL(path.resolve('web/index.html')).href` (`zach-d-films/engine/render.mjs` already uses `fileURLToPath` upstream).
- **Zero Trademark Risk:** Never put trademarked creator/brand/game names (`PS2`, `PlayStation`, `Sims`, `Roblox`, `Anthropic`, `Vox`, `Minecraft`, `Kurzgesagt`, `Zach D Films`, `Dan Koe`) in output titles, descriptions, or tags. Pair silent quick skills with `compose_bgm.py` + `earshot`.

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

## 10. `SKILL/ricks-style` — Study-Only Reference Firewall & Remotion Isolation
- **Private Study Material Boundary:** `references/frames/` and `references/sheets/` are private style-study references only — **NEVER** copy, embed, ship, or publish them in `Project/<N>_project/assets/`, renders, thumbnails, or repos; never mention third-party channel names (`Ricks Clips`, etc.) in VO, titles, or descriptions.
- **Read-Only Isolation & Temp Space:** Copy `templates/bridge/`, `templates/audio/`, and `templates/scripts/` into `Project/<N>_project/src/` (never run `npm install` inside `SKILL/ricks-style/`). Set `$env:TEMP = "$PWD\Project\<N>_project\build\remotion-tmp"; $env:TMP = $env:TEMP` in PowerShell before Remotion renders and prune via `clean_project.py` after shipping.
- **Voice Alignment & Audio Mix:** Generate `vo.wav` + `words.json` via `Tools/pipeline/audio/vo_pipeline.py` and keep original synthesized stems from `templates/audio/` (2-pass `-14 LUFS` master via `master_audio.py`, mux with `-map 0:v:0 -map 1:a:0`).

## 11. `SKILL/stickman-style` — 20-Style Director Isolation & Attribution Hygiene
- **Read-Only `SKILL/` Rule:** Never run `npm install` or write generated scenes/renders inside `SKILL/stickman-style/`; copy project scripts/templates into `Project/<N>_project/src/`.
- **Bundled Audio Library (`assets/b-audio-library/`):** Pre-audited `890` commercial-safe assets (`CC0-1.0`, `CC-BY-3.0`, `CC-BY-4.0`). Whenever a `CC-BY-3.0` or `CC-BY-4.0` track/SFX is used, copy its exact attribution string from `catalog.json` / `CREDITS.md` into `Project/<N>_project/assets/ASSET_MANIFEST.json` and `publish.md`.
- **Zero Trademark Naming:** When using styles like `A8` (painted anime look) or `A9` (voxel sandbox), never include third-party studio/game trademarks (`Studio Ghibli`, `Minecraft`, etc.) in titles, descriptions, tags, or rendered captions.
- **Windows Python/TTS:** Prefer `Tools/runtimes/playwright/pw_python.cmd` and `Tools/pipeline/audio/vo_pipeline.py` alongside Code Engine (`B1–B10`) Python/Node helpers.

## 12. `SKILL/how-it-works-3d` — Study-Only References, Safe Zone, Audio & Windows HyperFrames
- **Study-Only Reference Firewall:** `references/frames/video-01.jpg`..`video-10.jpg` are private style-study references only — **NEVER** copy, embed, ship, or publish them in `Project/<N>_project/assets/`, renders, thumbnails, or repos; take only pacing/staging structure from `references/breakdowns.md` and never copy third-party HUDs, wording, or handles.
- **Read-Only `SKILL/` & Local HyperFrames CLI:** Never run `npm i hyperframes` inside `SKILL/how-it-works-3d/`. Scaffold via `python "Tools/runners/scaffold_project.py" how-it-works-3d` (copies `assets/template/` + `scripts/` cleanly into `Project/<N>_project/src/` while skipping `references/`) and invoke `"Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd"` (`lint`, `check`, `snapshot`, `render`).
- **Unified `9:16` Safe Zone Override:** Upstream `PROMPT.md` reserves only `top 90px` and `bottom 300px`; inside `Project/<N>_project/src/template/hud.js`, clamp HUD header, time rail, lower-third headlines, and callouts inside Mini Studio's Shorts/Reels/TikTok safe zone (`x: 60..885, y: 250..1500`).
- **Stereo `-14 LUFS` Audio & True Peak:** Upstream `scripts/make_audio.py` renders mono audio at `TP=-1.5` (requires `numpy` + `ffmpeg`); master final audio to `48 kHz` stereo at `-14.0 LUFS` / `TP=-2.0` (`<= -1.0 dBTP`) via `master_audio.py` (or upgrade BGM/SFX via `compose_bgm.py` + `earshot` / custom stereo synth).
- **Software-GL Render Budget:** Always run `scripts/check_board.py` and snapshot 2–6 key stills into `verify/look_proof_sheet.jpg` before a full `hyperframes render --workers 1` pass.
