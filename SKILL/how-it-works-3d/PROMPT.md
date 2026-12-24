# Master prompt: DEPTH LAB shorts (cinematic 3D "inside the machine")

Fill the brackets and paste.

---

Make a vertical video that takes viewers **inside [TOPIC]**, for **[@HANDLE]**, series **[SERIES NAME]**, as pure 3D code in three.js rendered with HyperFrames. Use the DEPTH LAB style below. No generated images, stock footage or copied branding.

## 1. Output
1080x1920, 30 fps, 16-40 s, loops seamlessly, no voiceover. The 3D picture renders at 540x960 and is doubled with hard pixels; all text is drawn sharp at 1080x1920 on top.

## 2. Depth: every item is required in every shot
**Light.** Warm key from upper left (#ffd2a0) with soft shadows; cool sky fill (#7f8fe0); teal rim from behind right (#48e0e8); practical lights that exist in the scene (lamp, window, hot chamber). Chamber light follows pressure or heat.
**Materials.** PBR paint, brushed metal, brass, rubber, wood, brick. Every surface has painted wear and scratches. Metals reflect a studio of warm and teal panels.
**Modelling.** Bevel every edge. Lathe machined parts. Real bolts with washers, piston rings, coil springs, fins, spokes, counterweights, tyre tread, gauges with live needles, a name plate. Nothing is a bare primitive.
**Three planes.** Near: one or two objects close to the lens, out of focus. Middle: the machine. Far: room wall and window, or huge dim gears in haze.
**Camera and lens.** 32 degrees vertical FOV, focus key on the part being explained, depth of field away from it, slight handheld drift.
**Post.** Ambient occlusion, silhouette rim, ink on depth breaks only, distance haze, light shafts, bloom on hot and glowing things, filmic tone map, teal-violet shadows with warm highlights, vignette, ordered dither.
**Effects.** Glowing particles for matter (cyan cold, orange compressed or hot), dust motes, sparks, shock rings, camera shake, colour fringe on each time step, warm flash when the casing opens.

## 3. Two worlds
- **Room:** a warm, detailed place where the machine lives. Window light, lamp, shelf, tools, floor texture.
- **Inside:** deep navy hall, glossy floor grid running to the horizon, ghost gears far away. The casing swings off and leaves cream cut faces.

## 4. HUD (1080x1920), ours only
- Top: one progress segment per step; series name left, handle right, in mono.
- Top right: the live real-world rate as a big mono number with its unit.
- Left edge: **time rail**. A diamond slides down a log scale as time slows; label `÷64`.
- Lower third: small mint kicker, short orange rule, two-line headline (108 px, second line orange), one plain support line. No boxes, no plates. Words rise out of a mask in sequence.
- Callouts: orange dot, white ring that draws itself, elbow leader, part name plus a short mint note.
- Fonts: Chakra Petch (words), JetBrains Mono (numbers). Colours: paper #fff4e2, orange #ff7a2f, mint #4df2d6.
- Keep the top 90 px and bottom 300 px free of essential information.

## 5. Voice
Talk like a curious friend at the workbench. Never use the lines "How does X work?", "Too fast to see", "All together" or "Real speed".

| Beat | Kicker | Headline pattern |
|---|---|---|
| Hook (0-2 s) | INSIDE THE MACHINE | the startling number: `32 BREATHS / A SECOND` |
| Time freeze (2-4 s) | HOLD ON | `FREEZE / THE BLUR` |
| Steps (3-6 of them) | STEP 1 OF N | a vivid action name: `THE BIG / INHALE`, `NOWHERE / TO GO`, `THE HIDDEN / DRIVER` |
| Payoff | PUT IT TOGETHER | `FULL / THROTTLE` |
| Loop | same as hook | same as hook |

Headline lines: 14 characters or fewer. Support line: 46 or fewer, one cause and effect. Real, sourced numbers only.

## 6. Direction
- Each step has one job: one headline, one camera position, one physical event shown from start to finish.
- Phase is directed with keys `[time, cycles]`, so the intake happens during the intake headline and compression during the compression headline. Parts always keep their true ratios and order.
- Slow by halves: ÷2, ÷4 ... ÷64, each with a tick and a knob pulse. Speed back the same way.
- Camera eases between keys and never fully stops. Change subject by flying, not cutting.
- The last frame matches frame 0: camera, pose, lens and text.

## 7. Sound
Light 120 BPM bed, about -14 LUFS, ratchet tick per time step, whoosh as the casing opens, blip on headline change, click on callout, chime on shock rings.

## 8. Still check before rendering
Look at frame 0 and one frame per step: is there a near, middle and far plane? A clear light side and shadow side? Is the explained part sharpest and brightest? Does text avoid the part? Is every callout clear of gauges and the screen edge?
