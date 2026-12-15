// POV Painted-3D Flexible Multi-Scene Showcase ("Night Shift 24/7" — 16.0 seconds @ 30fps)
// Proves total freedom of topic, characters, scenes, lighting moods & POV props while locking
// 1-of-1 painted-3D visual style AND strict cross-scene character consistency via ./cast.json!
//
//   Scene 1 (0.0 - 5.0s): Cozy warmNight Apartment — Nadia (hijab + hoodie + headphones),
//                         POV coffee cup + POV readable Shift Rules note.
//   Scene 2 (5.0 - 10.2s): Neon 24/7 Store — EXACT SAME Nadia + Dev (cap + apron + badge + mustache),
//                          glass storefront knock -> Stranger (long coat + glasses + red scarf).
//   Scene 3 (10.2 - 13.4s): Power Outage Lockdown + Sweeping POV 3D Flashlight Beam!
//   Ending  (13.4 - 16.0s): Blurred Binary Dilemma Choice Card.

import {
  createEngine,
  createLighting,
  createCastRegistry,
  createPovRig,
  buildApartment,
  buildStore,
  createOverlay,
  evaluateWalkPath,
  smoothstep,
} from "/kit/index.js";

const DURATION = 16.0;
const CAST_SPECS = await fetch("./cast.json").then((r) => r.json());

const engine = createEngine({ width: 1080, height: 1920, barrel: 0.105 });
const { scene, ink, setPost, W } = engine;
const lighting = createLighting(engine);
const pov = createPovRig(engine, { sleeveColor: "#324969", skinColor: "#d9ac86" });
const overlay = createOverlay(document.getElementById("stage"));
overlay.syncScale(W);

// Single-source-of-truth Cast Registry: Nadia stays 100% identical in Apartment & Store!
const cast = createCastRegistry(ink, CAST_SPECS, engine.colliders);
overlay.bindCast(cast);

// --- BUILD TWO DIFFERENT PAINTED-3D LOCATIONS (with full 3D furniture colliders!) ---
const apt = buildApartment(ink, {
  wallColor: "#d4c8b4",
  blanketColor: "#486ba3",
  screenText: "01:45 AM",
  screenSub: "SHIFT STARTS AT 2:00",
  posterText: "NIGHT SHIFT",
  colliders: engine.colliders,
});
scene.add(apt.root);

const store = buildStore(ink, {
  neonText: "OPEN 24/7",
  neonSub: "NIGHT MART",
  neonColor: "#ff4a85",
  colliders: engine.colliders,
});
store.root.visible = false;
scene.add(store.root);

// --- SPAWN CONSISTENT CHARACTERS ACROSS SCENES ---
const nadiaApt = cast.spawn("nadia", apt.root, "apt");
nadiaApt.root.position.set(-0.55, 0, -0.55);
nadiaApt.root.rotation.y = 0.22;

// Nadia stands cleanly BEHIND the checkout counter (z=2.42, 20cm clear of counter back z=1.92)
const nadiaStore = cast.spawn("nadia", store.root, "store");
nadiaStore.root.position.set(-2.75, 0, 2.42);
nadiaStore.root.rotation.y = 1.25;

// Dev stands cleanly IN FRONT of the checkout counter (z=0.38, 20cm clear of counter front z=1.08)
const dev = cast.spawn("dev", store.root, "store");
dev.root.position.set(-1.35, 0, 0.38);
dev.root.rotation.y = -0.12;

const stranger = cast.spawn("stranger", store.root, "store");

// Collision-free waypoint path routing Stranger AROUND the center snack shelf (x:0.84..1.36, z:-2.30..-0.30)!
const STRANGER_PATH = [
  { t: 5.00, pos: [2.15, 0, -3.55], yaw: -0.45, pose: "wave" },
  { t: 10.20, pos: [2.15, 0, -3.55], yaw: -0.45, pose: "wave" },
  { t: 11.55, pos: [2.15, 0, 0.15], pose: "stand" },
  { t: 12.65, pos: [0.35, 0, 0.15], yaw: -0.52, pose: "stand" },
];

// --- CONTINUOUS POV TRACKS ---
const APT_TRACK = [
  { t: 0.0, pos: [0.45, 1.54, 0.95], yaw: 0.56, pitch: -0.05, fov: 74 },
  { t: 2.3, pos: [0.45, 1.54, 0.95], yaw: 0.54, pitch: -0.03, fov: 70 },
  { t: 3.1, pos: [0.45, 1.52, 0.95], yaw: 0.32, pitch: -0.18, fov: 66 },
  { t: 5.0, pos: [0.45, 1.52, 0.95], yaw: 0.30, pitch: -0.18, fov: 66 },
];

const STORE_TRACK = [
  { t: 5.0,  pos: [-1.45, 1.54, 2.45], yaw: 0.04,  pitch: -0.04, fov: 74 },
  { t: 6.4,  pos: [-1.45, 1.54, 2.45], yaw: 0.02,  pitch: -0.04, fov: 72 },
  // Pan smoothly left to Nadia standing cleanly behind counter (100% consistent character from Scene 1!)
  { t: 7.05, pos: [-1.45, 1.54, 2.45], yaw: 1.48,  pitch: -0.03, fov: 68 },
  { t: 7.55, pos: [-1.45, 1.54, 2.45], yaw: 1.46,  pitch: -0.03, fov: 68 },
  // Knock at the front door at 7.6s -> whip-look toward the glass door & Stranger!
  { t: 8.15, pos: [-1.45, 1.54, 2.45], yaw: -0.54, pitch: -0.02, fov: 64, ease: "whip" },
  { t: 10.1, pos: [-1.45, 1.54, 2.45], yaw: -0.56, pitch: -0.02, fov: 60 },
  // Power snaps OFF at 10.2s -> POV raises flashlight and tracks Stranger walking around the snack aisle!
  { t: 11.4, pos: [-1.30, 1.52, 2.30], yaw: -0.82, pitch: -0.02, fov: 66 },
  { t: 12.8, pos: [-1.25, 1.52, 2.25], yaw: -0.64, pitch: 0.02,  fov: 56 },
  { t: 16.0, pos: [-1.25, 1.52, 2.25], yaw: -0.64, pitch: 0.02,  fov: 56 },
];

const CAPTIONS = [
  { t0: 0.4,  t1: 2.3,  speaker: "nadia",    text: "You sure about the 2 AM shift?" },
  { t0: 3.0,  t1: 4.7,  speaker: "pov",      text: "Dev left me three rules." },
  { t0: 5.3,  t1: 6.7,  speaker: "dev",      text: "Never unlock after two." },
  { t0: 6.85, t1: 7.55, speaker: "nadia",    text: "Easy enough, right?" },
  { t0: 8.1,  t1: 9.8,  speaker: "stranger", badge: "OUTSIDE THE GLASS", text: "Hey — I left my keys inside." },
  { t0: 10.6, t1: 11.9, speaker: "nadia",    text: "Wait... how did the power drop?" },
  { t0: 12.1, t1: 13.3, speaker: "pov",      text: "He's already inside the aisle." },
];

function getCaptionAt(t) {
  for (const c of CAPTIONS) if (t >= c.t0 && t <= c.t1) return c;
  return null;
}

function update(t) {
  const inStore = t >= 5.0;
  apt.root.visible = !inStore;
  store.root.visible = inStore;

  if (t < 2.6) {
    overlay.setStamp({
      opacity: 1 - smoothstep(2.0, 2.6, t),
      title: "FRIDAY · 1:45 AM",
      sub: "Apartment 4B — Before the shift",
    });
  } else if (t >= 5.1 && t < 7.4) {
    overlay.setStamp({
      opacity: smoothstep(5.1, 5.3, t) * (1 - smoothstep(6.9, 7.4, t)),
      title: "2:03 AM · NIGHT MART",
      sub: "First night on register",
    });
  } else {
    overlay.setStamp(null);
  }

  if (!inStore) {
    // --- SCENE 1: WARM NIGHT APARTMENT ---
    lighting.applyMoodBlend("warmNight");
    apt.setLightsOn(0.75);
    const darkBoost = lighting.getDarkEyeBoost();

    nadiaApt.setPose(t < 2.2 ? "wave" : "stand", t);
    nadiaApt.setExpression({
      mood: "happy",
      talk: t > 0.4 && t < 2.3 ? 0.5 + 0.5 * Math.sin(t * 16) : 0,
      darkBoost,
    });

    const noteUp = smoothstep(2.65, 3.05, t) * (1 - smoothstep(4.65, 4.95, t));
    const fadeOut = smoothstep(4.78, 5.0, t);
    setPost({ flash: 0, blackout: fadeOut, blur: 0 });

    pov.update(t, {
      track: APT_TRACK,
      stress: 0.08,
      cupHold: 1 - smoothstep(2.4, 2.75, t),
      noteRaise: noteUp,
      noteCard: {
        title: "NIGHT SHIFT RULES",
        body: "1. Keep register locked.\n2. NEVER open the door\n   after 2:00 AM.\n3. Check the aisle cams.",
      },
      lighting,
    });
    overlay.setChoiceCard(null);
  } else {
    // --- SCENE 2 & 3: NEON STORE -> POWER OUTAGE FLASHLIGHT ---
    const isOutage = t >= 10.2;
    if (!isOutage) {
      lighting.applyMoodBlend("neon");
      store.setLightsOn(0.95);
    } else {
      const flk = lighting.applyLightSnap(t, 10.2);
      // Apply smooth transition from neon -> lockdown
      if (t > 10.28) lighting.applyMoodBlend("lockdown");
      store.setLightsOn(flk);
    }
    const darkBoost = lighting.getDarkEyeBoost();

    // Consistent Nadia reacting beside us in the store!
    nadiaStore.setPose(isOutage ? "handsUp" : "stand", t);
    nadiaStore.setExpression({
      mood: isOutage ? "terror" : t > 7.7 ? "worry" : "happy",
      talk: (t > 6.85 && t < 7.55) || (t > 10.6 && t < 11.9) ? 0.5 + 0.5 * Math.sin(t * 16) : 0,
      headYaw: t > 7.8 ? -0.45 : 0.1,
      darkBoost: darkBoost + (isOutage ? 0.08 : 0),
    });

    // Dev behind checkout counter
    dev.root.visible = !isOutage;
    dev.setPose("point", t);
    dev.setExpression({
      mood: "stern",
      talk: t > 5.3 && t < 6.7 ? 0.5 + 0.5 * Math.sin(t * 15) : 0,
      darkBoost,
    });

    // Stranger navigates cleanly around the center snack shelf with synced walk cycle!
    const sPath = evaluateWalkPath(STRANGER_PATH, t);
    stranger.applyPath(sPath, t);
    stranger.setExpression({
      mood: isOutage ? "deadpan" : "calm",
      talk: t > 8.1 && t < 9.8 ? 0.45 + 0.45 * Math.sin(t * 14) : 0,
      darkBoost: darkBoost + 0.12,
    });

    const fadeIn = 1 - smoothstep(5.0, 5.22, t);
    const boomBlack = smoothstep(13.35, 13.52, t) * (1 - smoothstep(13.68, 13.9, t));
    const choiceIn = smoothstep(13.75, 14.1, t);
    setPost({ flash: 0, blackout: Math.max(fadeIn, boomBlack), blur: 0 });

    pov.update(t, {
      track: STORE_TRACK,
      stress: isOutage ? 0.78 : 0.18,
      jolts: [{ t: 7.6, strength: 0.9 }, { t: 10.22, strength: 1.0 }],
      flashlight: isOutage ? smoothstep(10.35, 10.75, t) : 0,
      lighting,
    });

    if (choiceIn > 0.01) {
      overlay.setChoiceCard({
        opacity: choiceIn,
        titleHtml: "WHAT WOULD<br>YOU DO?",
        iconA: "key",
        optionA: "HAND HIM THE KEYS",
        noteA: "maybe he's just a customer.",
        iconB: "lock",
        optionB: "LOCK THE BACK ROOM",
        noteB: "you broke rule number two.",
        ctaHtml: "Comment for <span>Part 2</span><br>↓",
      });
    } else {
      overlay.setChoiceCard(null);
    }
  }

  overlay.setCaption(t < 13.35 ? getCaptionAt(t) : null);
}

engine.mountEpisode({ duration: DURATION, update });
