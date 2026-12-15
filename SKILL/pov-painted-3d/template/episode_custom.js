// POV Painted-3D Blank Custom Starter — Build ANY Topic, Cast & Scene in Minutes!
// 1. Edit ./cast.json to lock your characters (identical across every scene!).
// 2. Edit CUSTOM_ROOM below (or swap in buildStore / buildApartment / buildElevator / buildClassroom / buildExterior).
// 3. Edit CAMERA_TRACK, CAPTIONS, MOOD & END_CARD for your story!

import {
  createEngine,
  createLighting,
  createCastRegistry,
  createPovRig,
  buildCustomScene,
  createOverlay,
  smoothstep,
} from "/kit/index.js";

const DURATION = 12.0;
const CAST_SPECS = await fetch("./cast.json").then((r) => r.json());

const engine = createEngine({ width: 1080, height: 1920, barrel: 0.105 });
const { scene, ink, setPost, W } = engine;
const lighting = createLighting(engine);
const pov = createPovRig(engine, { sleeveColor: "#546278", skinColor: "#e2b894" });
const overlay = createOverlay(document.getElementById("stage"));
overlay.syncScale(W);

// Single-source-of-truth Cast Registry (auto-binds caption colors + 3D collision tracking!)
const cast = createCastRegistry(ink, CAST_SPECS, engine.colliders);
overlay.bindCast(cast);

// Declarative Painted-3D Room — customize freely for any setting (office, cafe, lab, subway, etc.)
const room = buildCustomScene(ink, {
  colliders: engine.colliders,
  width: 7.4,
  height: 3.2,
  depth: 8.2,
  wallKind: "plaster",
  wallColor: "#d6d1c4",
  floorKind: "tile",
  floorColor: "#8b94a6",
  ceilingLights: 4,
  doors: [{ wall: "front", offset: 1.4, color: "#4e678f", glass: true, sign: "EXIT" }],
  windows: [{ wall: "right", offset: 0, w: 2.4, h: 1.4, glassColor: 0x9ec8f0, blinds: true }],
  props: [
    { type: "desk", pos: [0, 0, -1.6], w: 1.6, d: 0.8 },
    { type: "monitor", pos: [0.35, 0.78, -1.75], screenText: "CASE #42", screenSub: "READY" },
    { type: "shelf", pos: [-3.3, 0, -1.2], rot: [0, Math.PI / 2, 0], w: 2.0, h: 1.8 },
    { type: "plant", pos: [2.7, 0, -3.2] },
    { type: "poster", pos: [-1.4, 1.85, -4.05], w: 1.2, h: 0.75, text: "CUSTOM SCENE", sub: "EDIT EPISODE.JS" },
  ],
});
scene.add(room.root);

// Spawn consistent characters from cast.json (clean clearance from desk & monitor!)
const partner = cast.spawn("partner", room.root, "main");
partner.root.position.set(-1.32, 0, -0.5);
partner.root.rotation.y = 0.45;

const lead = cast.spawn("lead", room.root, "main");
lead.root.position.set(1.36, 0, -1.55);
lead.root.rotation.y = -0.32;

// Continuous One-Take POV Camera Track
const CAMERA_TRACK = [
  { t: 0.0,  pos: [0.0, 1.52, 2.0], yaw: -0.34, pitch: -0.05, fov: 74 },
  { t: 2.8,  pos: [0.0, 1.52, 2.0], yaw: -0.32, pitch: -0.04, fov: 72 },
  { t: 4.0,  pos: [0.0, 1.52, 2.0], yaw: 0.42,  pitch: -0.03, fov: 70 },
  { t: 6.2,  pos: [0.0, 1.52, 2.0], yaw: 0.38,  pitch: -0.03, fov: 68 },
  { t: 7.4,  pos: [0.0, 1.52, 1.8], yaw: -0.18, pitch: -0.02, fov: 66 },
  { t: 12.0, pos: [0.0, 1.52, 1.8], yaw: -0.18, pitch: -0.02, fov: 64 },
];

const CAPTIONS = [
  { t0: 0.5, t1: 3.0, speaker: "lead",    text: "Welcome to your first day." },
  { t0: 3.4, t1: 6.0, speaker: "partner", text: "Wait until you see what's inside." },
  { t0: 6.6, t1: 9.0, speaker: "pov",     text: "Something isn't right here." },
];

function update(t) {
  lighting.applyMoodBlend("daylight");
  room.setLightsOn(1.0);
  const darkBoost = lighting.getDarkEyeBoost();

  overlay.setStamp(
    t < 2.8 ? { opacity: 1 - smoothstep(2.2, 2.8, t), title: "MONDAY · 9:00 AM", sub: "Custom POV Location" } : null
  );

  partner.setPose("stand", t);
  partner.setExpression({ mood: "happy", talk: t > 3.4 && t < 6.0 ? 0.5 + 0.5 * Math.sin(t * 16) : 0, darkBoost });
  lead.setPose("point", t);
  lead.setExpression({ mood: "calm", talk: t > 0.5 && t < 3.0 ? 0.5 + 0.5 * Math.sin(t * 15) : 0, darkBoost });

  const endIn = smoothstep(9.3, 9.65, t);
  setPost({ flash: 0, blackout: 0, blur: 0 });
  pov.update(t, { track: CAMERA_TRACK, stress: 0.12, cupHold: 1, lighting });

  overlay.setCaption(t < 9.1 ? CAPTIONS.find((c) => t >= c.t0 && t <= c.t1) || null : null);
  overlay.setEndCard(
    endIn > 0.01
      ? {
          opacity: endIn,
          mode: "binary",
          titleHtml: "WHAT WOULD<br>YOU DO?",
          iconA: "door",
          optionA: "OPTION A",
          noteA: "take the risk.",
          iconB: "lock",
          optionB: "OPTION B",
          noteB: "play it safe.",
          ctaHtml: "Comment for <span>Part 2</span><br>↓",
        }
      : null
  );
}

engine.mountEpisode({ duration: DURATION, update });
