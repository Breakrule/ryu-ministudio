// POV Painted-3D Classroom Preset (18.0 seconds @ 30fps)
// Uses single-source-of-truth ./cast.json via createCastRegistry so every character
// keeps 100% identical appearance & caption color across Classroom and Hallway scenes.

import {
  createEngine,
  createLighting,
  createCharacter,
  createCastRegistry,
  createPovRig,
  buildClassroom,
  buildHallway,
  createOverlay,
  evaluateWalkPath,
  smoothstep,
} from "/kit/index.js";

const DURATION = 18.0;
const CAST_SPECS = await fetch("./cast.json").then((r) => r.json());

const engine = createEngine({ width: 1080, height: 1920, barrel: 0.105 });
const { scene, ink, setPost, W } = engine;
const lighting = createLighting(engine);
const pov = createPovRig(engine, { sleeveColor: "#697280", skinColor: "#e6be98" });
const overlay = createOverlay(document.getElementById("stage"));
overlay.syncScale(W);

// Single-source-of-truth Cast Registry (guarantees cross-scene consistency + 3D collision tracking!)
const cast = createCastRegistry(ink, CAST_SPECS, engine.colliders);
overlay.bindCast(cast);

// --- BUILD PAINTED-3D SETS (auto-register furniture & wall colliders!) ---
const classroom = buildClassroom(ink, {
  boardTitle: "BIOLOGY FINAL",
  boardSub: "10:00 - 11:30",
  colliders: engine.colliders,
});
scene.add(classroom.root);

const hallway = buildHallway(ink, { colliders: engine.colliders });
hallway.root.visible = false;
scene.add(hallway.root);

// --- SPAWN CONSISTENT CAST ACROSS SCENES ---
const marcus = cast.spawn("marcus", classroom.root, "classroom");
const teacher = cast.spawn("teacher", classroom.root, "classroom");

// Same exact Marcus & Zoe spawned cleanly in hallway from identical cast.json specs
const marcusHall = cast.spawn("marcus", hallway.root, "hallway");
marcusHall.root.position.set(-0.92, 0, -3.8);
marcusHall.root.rotation.y = 2.0;

const zoeHall = cast.spawn("zoe", hallway.root, "hallway");
zoeHall.root.position.set(0.88, 0, -4.4);
zoeHall.root.rotation.y = -2.45;

const entity = cast.spawn("entity", hallway.root, "hallway");
entity.root.position.set(0, 0, -15.4);

// Background classmates (seated cleanly at dz + 0.61 with full desk clearance)
const studentConfigs = [
  { shirt: "#d95b7a", skin: "#e0b38d", hairStyle: "shortJagged", hairColor: "#2d211b", seat: [0.15, 0.96], hide: [0.85, -3.55] },
  { shirt: "#9d62d9", skin: "#7a4e34", hairStyle: "shortJagged", hairColor: "#16171d", seat: [2.05, 0.96], hide: [1.55, -3.35] },
  { shirt: "#4f8cd6", skin: "#c99672", hairStyle: "longBob", hairColor: "#3a291e", seat: [-1.75, -0.99], hide: [2.05, -2.95] },
  { shirt: "#5ab885", skin: "#e8c29e", hairStyle: "shortJagged", hairColor: "#5c4329", seat: [0.15, -0.99], hide: [0.15, -3.50] },
];
const classmates = studentConfigs.map((cfg, idx) => {
  const ch = createCharacter(ink, {
    skin: cfg.skin,
    shirt: cfg.shirt,
    pants: "#29344c",
    shoes: "#1a1e28",
    hairColor: cfg.hairColor,
    hairStyle: cfg.hairStyle,
    seed: 300 + idx * 17,
  });
  classroom.root.add(ch.root);
  engine.colliders.registerActor(`classmate_${idx}@classroom`, ch);
  return { ch, cfg };
});

// Collision-free aisle walk path for Teacher during lockdown (clear aisle x = -0.80 between desk columns!)
const TEACHER_LOCKDOWN_PATH = [
  { t: 3.60, pos: [-0.80, 0, -2.55], yaw: -0.04, pose: "crouchHide" },
  { t: 8.90, pos: [-0.80, 0, -2.55], yaw: -0.04, pose: "crouchHide" },
  { t: 9.25, pos: [-0.80, 0, -2.55], yaw: -0.04, pose: "stand" },
  { t: 10.05, pos: [-0.80, 0, -0.55], yaw: -0.10, pose: "blockDoor" },
];

// --- CONTINUOUS ONE-TAKE POV CAMERA TRACKS ---
const CLASSROOM_TRACK = [
  { t: 0.0,  pos: [0.15, 1.14, 2.75], yaw: 0.04,  pitch: -0.34, roll: 0.0,   fov: 74 },
  { t: 1.6,  pos: [0.15, 1.14, 2.75], yaw: 0.06,  pitch: -0.18, roll: 0.0,   fov: 74 },
  { t: 2.35, pos: [0.15, 1.14, 2.75], yaw: 1.54,  pitch: -0.04, roll: 0.02,  fov: 70, ease: "whip" },
  { t: 3.45, pos: [0.15, 1.14, 2.75], yaw: 1.50,  pitch: -0.02, roll: 0.0,   fov: 68 },
  { t: 3.65, pos: [-2.45, 0.76, 2.75], yaw: 0.48, pitch: -0.04, roll: -0.02, fov: 72, ease: "linear" },
  { t: 5.10, pos: [-2.45, 0.76, 2.75], yaw: 0.46, pitch: -0.04, roll: 0.0,   fov: 68 },
  { t: 5.65, pos: [-2.45, 0.76, 2.75], yaw: 0.16, pitch: -0.22, roll: -0.01, fov: 66 },
  { t: 7.25, pos: [-2.45, 0.76, 2.75], yaw: 0.14, pitch: -0.22, roll: 0.0,   fov: 66 },
  { t: 7.62, pos: [-2.45, 0.78, 1.35], yaw: -0.08, pitch: -0.08, roll: 0.01, fov: 65 },
  { t: 8.00, pos: [-0.85, 0.80, 1.35], yaw: -0.34, pitch: 0.02, roll: 0.01,  fov: 64 },
  { t: 9.25, pos: [-0.85, 0.80, 1.35], yaw: -0.30, pitch: 0.02, roll: 0.0,   fov: 60 },
  { t: 10.55, pos: [-0.95, 0.96, 1.40], yaw: -0.10, pitch: 0.08, roll: 0.0,  fov: 64 },
];

const HALLWAY_TRACK = [
  { t: 10.6, pos: [0.05, 0.84, -1.6], yaw: 0.02,  pitch: -0.04, roll: 0.0,  fov: 74 },
  { t: 11.8, pos: [0.02, 0.84, -2.5], yaw: 0.00,  pitch: -0.08, roll: 0.0,  fov: 72 },
  { t: 12.6, pos: [0.00, 0.82, -2.9], yaw: -0.05, pitch: -0.18, roll: 0.01, fov: 66 },
  { t: 13.6, pos: [0.00, 0.82, -3.1], yaw: 0.00,  pitch: 0.03,  roll: 0.0,  fov: 56 },
  { t: 14.8, pos: [0.00, 0.82, -3.2], yaw: 0.00,  pitch: 0.06,  roll: 0.0,  fov: 48 },
  { t: 18.0, pos: [0.00, 0.82, -3.2], yaw: 0.00,  pitch: 0.06,  roll: 0.0,  fov: 48 },
];

const CAPTIONS = [
  { t0: 0.3,  t1: 1.75, speaker: "teacher", text: "Ten more minutes." },
  { t0: 2.2,  t1: 3.45, speaker: "marcus",  text: "Somebody slammed a locker." },
  { t0: 3.9,  t1: 5.2,  speaker: "marcus",  text: "This is a drill... right?" },
  { t0: 6.1,  t1: 7.3,  speaker: "pov",     text: "She's in the closet." },
  { t0: 8.1,  t1: 9.25, speaker: "marcus",  text: "He's checking doors." },
  { t0: 9.45, t1: 10.5, speaker: "teacher", text: "We do not open that door." },
  { t0: 11.4, t1: 12.6, speaker: "radio",   badge: "POLICE RADIO", text: "Unit four, what's your status?" },
  { t0: 13.0, t1: 14.5, speaker: "entity",  badge: "IT REPEATS THE RADIO", text: "Unit four?" },
];

function getCaptionAt(t) {
  for (const c of CAPTIONS) {
    if (t >= c.t0 && t <= c.t1) return c;
  }
  return null;
}

function update(t) {
  const inHallway = t >= 10.6;
  classroom.root.visible = !inHallway;
  hallway.root.visible = inHallway;

  if (t < 3.0) {
    const fade = 1 - smoothstep(2.3, 3.0, t);
    overlay.setStamp({ opacity: fade, title: "TUESDAY · 10:42 AM", sub: "Room 214 — Biology final" });
  } else {
    overlay.setStamp(null);
  }

  if (!inHallway) {
    const ceilVal = lighting.applyLightSnap(t, 3.6);
    classroom.setLightsOn(ceilVal);
    const darkBoost = lighting.getDarkEyeBoost();
    const isLockdown = t >= 3.6;

    const underAmt = isLockdown ? smoothstep(3.6, 4.1, t) : 0;
    const shadowSweep = t >= 7.6 && t <= 9.6 ? -0.9 + ((t - 7.6) / 2.0) * 1.6 : null;
    classroom.updateUnderGlow(underAmt, shadowSweep);
    lighting.setDoorUnderglow(underAmt);
    classroom.setHandleRattle(t, t >= 8.3 && t <= 9.2);
    classroom.setPaPulse(t, false);

    lighting.setSirens(smoothstep(7.9, 8.5, t), t);
    lighting.setExitBacklight(0);
    lighting.setRadioLight([0, 0, 0], t, false);

    if (!isLockdown) {
      // Marcus sits cleanly behind his desk (z=2.86, facing forward) and turns his head right toward POV!
      marcus.root.position.set(-1.75, 0, 2.86);
      marcus.root.rotation.y = Math.PI - 0.16;
      marcus.setPose("sitDesk", t);
      marcus.setExpression({
        mood: t > 2.95 ? "worry" : "deadpan",
        headYaw: -1.05,
        gazeX: -0.25,
        talk: t > 2.2 && t < 3.35 ? 0.5 + 0.5 * Math.sin(t * 18) : 0,
        darkBoost,
      });

      teacher.root.position.set(-1.35, 0, -3.55);
      teacher.root.rotation.y = 0.15;
      teacher.setPose("stand", t);
      teacher.setExpression({
        mood: "calm",
        talk: t > 0.3 && t < 1.7 ? 0.4 + 0.4 * Math.sin(t * 15) : 0,
        darkBoost,
      });

      for (const { ch, cfg } of classmates) {
        ch.root.position.set(cfg.seat[0], 0, cfg.seat[1]);
        ch.root.rotation.y = Math.PI;
        ch.setPose("sitDesk", t);
        ch.setExpression({ mood: "calm", darkBoost });
      }
    } else {
      // Marcus crouches with 19cm clean clearance off locker doors
      marcus.root.position.set(-3.26, 0, 0.95);
      marcus.root.rotation.y = 0.52;
      marcus.setPose("crouchHide", t);
      marcus.setExpression({
        mood: "terror",
        talk: (t > 3.9 && t < 5.1) || (t > 8.1 && t < 9.2) ? 0.5 + 0.5 * Math.sin(t * 16) : 0,
        gazeX: t > 7.6 ? -0.45 : 0.1,
        headYaw: t > 7.6 ? -0.35 : 0.0,
        darkBoost: darkBoost + 0.08,
      });

      // Teacher rises smoothly from crouch and walks cleanly down the open x=-0.80 aisle (zero desk clipping!)
      const tPath = evaluateWalkPath(TEACHER_LOCKDOWN_PATH, t);
      teacher.applyPath(tPath, t);
      teacher.setExpression({
        mood: t > 9.35 ? "stern" : "worry",
        talk: t > 9.45 && t < 10.5 ? 0.5 + 0.5 * Math.sin(t * 17) : 0,
        darkBoost: darkBoost + 0.06,
      });

      for (const { ch, cfg } of classmates) {
        ch.root.position.set(cfg.hide[0], 0, cfg.hide[1]);
        ch.root.rotation.y = Math.PI + 0.2;
        ch.setPose("crouchHide", t);
        ch.setExpression({ mood: "terror", darkBoost });
      }
    }

    let phoneRaise = 0;
    if (t >= 5.15 && t <= 7.7) {
      phoneRaise = smoothstep(5.15, 5.55, t) * (1 - smoothstep(7.25, 7.65, t));
    } else if (t > 7.7 && t < 9.1) {
      phoneRaise = 0.18;
    }

    const phoneScreen = {
      mode: "chat",
      contact: "Zoe",
      clock: "10:52",
      battery: 44,
      messages: [
        { from: "them", text: "someone is in the hallway" },
        { from: "them", text: "im hiding in the supply closet" },
        { from: "me", text: "Stay there. Don't open for ANYONE." },
        { from: "them", text: "still in the closet. who's knocking??" },
        { from: "urgent", text: "DON'T OPEN" },
      ],
    };

    if (t >= 5.5 && t <= 7.35) {
      overlay.setPopup({
        opacity: smoothstep(5.5, 5.7, t) * (1 - smoothstep(7.15, 7.35, t)),
        sender: "Zoe",
        letter: "Z",
        time: "10:52",
        text: "still in the closet. who's knocking??",
        urgent: "DON'T OPEN",
      });
    } else {
      overlay.setPopup(null);
    }

    setPost({ flash: 0, blackout: smoothstep(10.42, 10.60, t), blur: 0 });
    overlay.setChoiceCard(null);
    pov.update(t, {
      track: CLASSROOM_TRACK,
      stress: isLockdown ? 0.65 : 0.12,
      jolts: [{ t: 1.9, strength: 1.1 }, { t: 8.35, strength: 0.7 }],
      deskHands: !isLockdown ? 1 - smoothstep(2.0, 2.4, t) : 0,
      phoneRaise,
      phoneScreen,
      lighting,
    });
  } else {
    lighting.applyMoodBlend("hallway");
    lighting.setSirens(0, t);
    lighting.setDoorUnderglow(0);
    lighting.setPhoneLight(null, 0);
    lighting.setExitBacklight(1.0);
    overlay.setPopup(null);

    const flk = Math.sin(t * 31) * Math.sin(t * 17) > -0.15 ? 1.0 : 0.08;
    hallway.setCeilingFlicker([0.9, 1.0, flk, 1.0, t > 13.4 ? 0.0 : 0.9, 1.0]);

    const pulse = lighting.setRadioLight([0.32, 0.14, -9.5], t, true);
    hallway.radioLedMat.color.setRGB(0.35 + 0.65 * pulse, 0.08, 0.12);

    zoeHall.setPose("shush", t, { crouch: true });
    zoeHall.setExpression({ mood: "terror", darkBoost: 0.14 });
    marcusHall.setPose("crouchHide", t);
    marcusHall.setExpression({ mood: "terror", darkBoost: 0.14 });

    const stalk = smoothstep(12.8, 14.8, t);
    entity.root.position.set(0, 0, -15.4 + stalk * 4.4);
    entity.update(t, {
      walkSpeed: t > 12.8 && t < 14.8 ? 1.1 : 0,
      headTilt: smoothstep(12.2, 12.9, t) * 0.28 * Math.sin(t * 1.4),
    });

    const wipeIn = 1 - smoothstep(10.60, 10.82, t);
    const blackoutBoom = smoothstep(14.78, 14.92, t) * (1 - smoothstep(15.10, 15.32, t));
    const choiceIn = smoothstep(15.15, 15.45, t);
    setPost({ flash: 0, blackout: Math.max(wipeIn, blackoutBoom), blur: 0 });

    pov.update(t, {
      track: HALLWAY_TRACK,
      stress: 0.85,
      gait: t < 12.2 ? "crouchWalk" : "none",
      jolts: [{ t: 12.95, strength: 0.8 }],
      lighting,
    });

    if (choiceIn > 0.01) {
      overlay.setChoiceCard({
        opacity: choiceIn,
        titleHtml: "WHAT WOULD<br>YOU DO?",
        iconA: "run",
        optionA: "RUN",
        noteA: "the exit is right behind it.",
        iconB: "freeze",
        optionB: "FREEZE",
        noteB: "it can't see. don't make a sound.",
        ctaHtml: "Comment for <span>Part 2</span><br>↓",
      });
    } else {
      overlay.setChoiceCard(null);
    }
  }

  overlay.setCaption(t < 14.75 ? getCaptionAt(t) : null);
}

engine.mountEpisode({ duration: DURATION, update });
