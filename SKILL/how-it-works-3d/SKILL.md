---
name: how-it-works-3d
description: Make vertical 9:16 "inside the machine" explainer videos in pure 3D code (three.js + HyperFrames) with deep cinematic pixel rendering, directed time-slowing, cutaways and the original DEPTH LAB HUD. Use for any request to explain how a machine, tool, engine or device works as a short video, or when a code animation looks flat.
---
# How It Works 3D: DEPTH LAB style

## Read first
1. `PROMPT.md`: the style, voice and direction spec. Follow it.
2. `references/breakdowns.md` and `references/frames/`: research on pacing and how mechanisms are staged. Take the structure only. Never copy their HUD, wording, fonts, handle or artwork.

## Workflow
1. Research the mechanism. List moving parts, order of events and real numbers (RPM, cycles per second). Keep source links. Never invent a number.
2. Write the beat sheet (PROMPT.md sections 5 and 6) and show it to the user before modelling.
3. `cp -r assets/template myvideo`
   `npm i hyperframes@0.10.21` (the version this was tested on)
4. Edit only `scene.js` (the model) and `storyboard.json` (time, camera, text).
5. `python3 scripts/check_board.py myvideo/storyboard.json` must print PASS.
6. `python3 scripts/make_audio.py myvideo` (needs numpy + ffmpeg).
7. If duration changes, edit both `data-duration` values and the gsap timeline length in `index.html`.
8. `npx hyperframes lint myvideo`, then `npx hyperframes snapshot myvideo --at 0,2.5,6,12,...`. Compare each still with a reference sheet and fix.
9. `npx hyperframes render myvideo -o out.mp4 --workers 1`
   If no Chrome is found, set HYPERFRAMES_BROWSER_PATH.

## Template files
| file | job |
|---|---|
| render.js | 540x960 renderer: shadows, AO, rim, depth of field, haze, shafts, bloom, grade, dither |
| kit.js | wear textures, PBR materials, lathe, bevel, spring, bolt, studio reflections |
| scene.js | topic model and both worlds (demo: air pump) |
| hud.js | time rail, headlines, callouts, shock rings |
| main.js | phase keys, camera and lens keys, HyperFrames `hf-seek` |
| storyboard.json | time, phase, camera, headlines, callouts |

## Rules
- Every frame is a pure function of t. No Math.random or wall clocks.
- `scene.js` must keep the contract `buildScene(renderer) -> {scene, anchors, update}` and have near, middle and far objects.
- Music is synthesised. Use the user's own handle and series name.

## Cost
On a single CPU core with software GL the 16 s demo rendered in about 4 minutes. Snapshot stills first; they take seconds. For videos much over 16 s, render on a machine with a GPU or without a command time limit.
