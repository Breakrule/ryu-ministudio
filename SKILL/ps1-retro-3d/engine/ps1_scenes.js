/**
 * Mini Studio — Modular 5th-Gen Retro Low-Poly 3D Environments (`ps1_scenes.js`)
 * 100% offline Three.js r187 module.
 *
 * Three atmospheric mystery presets crafted for 9:16 portrait framing:
 *   1. `night-gas-station` — Lonely foggy roadside service canopy, flickering sodium
 *      lamps, boxy 24H kiosk, glowing payphone booth, dark pine silhouettes, and a
 *      mysterious shadowed figure standing at the teal-slate fog boundary.
 *   2. `foggy-corridor` — Receding brutalist concrete security hall, stuttering ceiling
 *      fluorescent tubes, numbered steel doors, ajar amber light spill, CCTV mount.
 *   3. `lighthouse-dock` — Misty timber pier, flickering storm lantern, bobbing rowboat,
 *      rippling low-poly midnight sea, stone lighthouse tower, sweeping golden beacon.
 *
 * All motion, flicker curves, particles, and wave displacements are 100% deterministic
 * functions of time `t` so `window.seek(t)` produces bit-identical frames.
 */
import * as THREE from '../vendor/js/three.module.js';
import {
  createPs1Texture,
  createSeededRng,
  makePs1Material,
  makeVolumetricConeMaterial,
} from './ps1_shaders.js';

/** Deterministic electrical ballast flicker (returns 0.15 .. 1.0) */
export function deterministicFlicker(t, seedOffset = 0, intensity = 0.85) {
  const x = t + seedOffset;
  const slow = Math.sin(x * 3.1) * Math.sin(x * 7.7);
  const stutter = Math.sin(x * 37.0) * Math.cos(x * 61.3);
  const dipWindow = Math.sin(x * 1.45 + 0.7) > 0.72 && stutter > 0.35;
  const microDip = Math.sin(x * 19.3) > 0.86 && Math.cos(x * 43.1) > 0.4;
  if (dipWindow) return 1.0 - intensity * 0.82;
  if (microDip) return 1.0 - intensity * 0.45;
  return 0.92 + 0.08 * slow;
}

/** Grounded low-poly mysterious shadowed figure (clean silhouette, zero gore/weapons) */
function createShadowFigure(jitterGrid) {
  const fig = new THREE.Group();
  const coatMat = makePs1Material({
    color: 0x0b1217,
    flatShading: true,
    jitterGrid,
  });
  const trimMat = makePs1Material({
    color: 0x18252d,
    flatShading: true,
    jitterGrid,
  });
  const shadowPad = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 8),
    makePs1Material({
      color: 0x05090c,
      unlit: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      jitterGrid,
    })
  );
  shadowPad.rotation.x = -Math.PI / 2;
  shadowPad.position.y = 0.02;
  fig.add(shadowPad);

  // Legs
  for (const sx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), coatMat);
    leg.position.set(sx, 0.31, 0);
    fig.add(leg);
  }
  // Long trenchcoat torso (tapered low-poly cylinder, 6 sides)
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.06, 6), coatMat);
  coat.position.y = 0.94;
  fig.add(coat);

  // Broad shoulders & upturned collar
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.32), trimMat);
  shoulders.position.y = 1.44;
  fig.add(shoulders);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 6), trimMat);
  collar.position.y = 1.58;
  fig.add(collar);

  // Arms hanging quietly at sides
  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.66, 0.17), coatMat);
    arm.position.set(sx, 1.12, 0.02);
    arm.rotation.z = sx < 0 ? 0.08 : -0.08;
    fig.add(arm);
  }

  // Head + low-poly brimmed mystery hat
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coatMat);
  head.scale.set(0.95, 1.15, 0.98);
  headGroup.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 7), trimMat);
  hatBrim.position.y = 0.1;
  headGroup.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.16, 7), coatMat);
  hatCrown.position.y = 0.19;
  headGroup.add(hatCrown);

  fig.add(headGroup);
  fig.userData.headGroup = headGroup;
  return fig;
}

/** Low-poly stacked pine tree emerging from fog */
function createLowPolyPine(height, radius, needleMat, trunkMat) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.14, radius * 0.2, height * 0.28, 5),
    trunkMat
  );
  trunk.position.y = height * 0.14;
  g.add(trunk);

  const tiers = [
    { y: 0.42, r: radius * 1.0, h: height * 0.42 },
    { y: 0.66, r: radius * 0.78, h: height * 0.38 },
    { y: 0.87, r: radius * 0.52, h: height * 0.32 },
  ];
  tiers.forEach((tier, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 6), needleMat);
    cone.position.y = height * tier.y;
    cone.rotation.y = i * 0.55;
    g.add(cone);
  });
  return g;
}

/** Subtle drifting fog sheets to give depth and eerie cold air movement */
function createMistSheets(count, spreadX, spreadZ, baseY, colorHex, jitterGrid, seed) {
  const rng = createSeededRng(seed);
  const sheets = [];
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 16, 2, 32, 16, 30);
  grad.addColorStop(0, 'rgba(210, 232, 236, 0.28)');
  grad.addColorStop(0.55, 'rgba(140, 180, 190, 0.12)');
  grad.addColorStop(1, 'rgba(80, 120, 130, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;

  const mat = makePs1Material({
    color: colorHex,
    map: tex,
    unlit: true,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
    jitterGrid,
  });

  const group = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const w = 5.0 + rng() * 6.5;
    const h = 1.6 + rng() * 1.4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const ox = (rng() - 0.5) * spreadX;
    const oz = -spreadZ * 0.15 - rng() * spreadZ;
    const oy = baseY + rng() * 1.2;
    mesh.position.set(ox, oy, oz);
    mesh.rotation.y = (rng() - 0.5) * 0.5;
    group.add(mesh);
    sheets.push({
      mesh,
      ox,
      oy,
      oz,
      speed: 0.22 + rng() * 0.28,
      amp: 0.7 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
    });
  }
  return { group, sheets };
}

/* ============================================================================
 * PRESET 1: NIGHT GAS STATION ("OUTPOST 9 // 3:14 AM")
 * ============================================================================ */
function buildNightGasStation(jitterGrid) {
  const scene = new THREE.Scene();
  const fogHex = 0x12222b;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.048);

  // Ambient + cold moonlit fill so shadows stay rich teal-slate, never pitch black
  const hemi = new THREE.HemisphereLight(0x527a8c, 0x162228, 0.85);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(0x7fb0cc, 0.55);
  moonDir.position.set(-8, 14, 10);
  scene.add(moonDir);

  // Textures
  const asphaltTex = createPs1Texture('asphalt', { repeat: [7, 7], seed: 101 });
  const concreteTex = createPs1Texture('concrete', { repeat: [2, 2], seed: 102 });
  const awningTex = createPs1Texture('awning_stripe', { repeat: [3, 1], seed: 103 });
  const brickTex = createPs1Texture('brick_stone', { baseColor: '#4c3e3a', repeat: [3, 2], seed: 104 });
  const kioskGlassTex = createPs1Texture('kiosk_glass', { width: 64, height: 64, seed: 105 });
  const payphoneTex = createPs1Texture('payphone_panel', { seed: 106 });
  const pineTex = createPs1Texture('pine_needles', { repeat: [2, 2], seed: 107 });
  const hazardTex = createPs1Texture('hazard_stripe', { repeat: [1, 2], seed: 108 });
  const pylonSignTex = createPs1Texture('sign_panel', {
    width: 64,
    height: 64,
    bgColor: '#16252c',
    borderColor: '#e0892e',
    textColor: '#ffebc2',
    lines: ['OUTPOST 9', 'FUEL 24H'],
    fontSize: 10,
    seed: 109,
  });

  // Ground asphalt forecourt
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56, 18, 18),
    makePs1Material({ map: asphaltTex, jitterGrid })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Subtle amber wet reflection pool directly beneath the canopy
  const puddleMat = makePs1Material({
    color: 0xd98736,
    unlit: true,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    jitterGrid,
  });
  const puddle1 = new THREE.Mesh(new THREE.CircleGeometry(3.3, 10), puddleMat);
  puddle1.rotation.x = -Math.PI / 2;
  puddle1.position.set(0.3, 0.02, -4.4);
  scene.add(puddle1);

  // Raised concrete fuel island
  const islandMat = makePs1Material({ map: concreteTex, jitterGrid });
  const island = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 1.7), islandMat);
  island.position.set(0.5, 0.12, -4.4);
  scene.add(island);

  // Canopy roof & weathered fascia
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0.5, 0, -4.4);
  scene.add(canopyGroup);

  const fasciaMat = makePs1Material({ map: awningTex, jitterGrid });
  const roofUnderMat = makePs1Material({ color: 0x3b484d, jitterGrid });
  const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.85, 4.6), [
    fasciaMat,
    fasciaMat,
    roofUnderMat,
    roofUnderMat,
    fasciaMat,
    fasciaMat,
  ]);
  canopyTop.position.y = 4.45;
  canopyGroup.add(canopyTop);

  // Canopy steel columns + yellow/black safety bollards
  const colMat = makePs1Material({ map: concreteTex, color: 0x7b888c, jitterGrid });
  const bollardMat = makePs1Material({ map: hazardTex, jitterGrid });
  for (const cx of [-2.2, 2.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 4.15, 0.46), colMat);
    col.position.set(cx, 2.08, 0);
    canopyGroup.add(col);

    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.9, 6), bollardMat);
    bollard.position.set(cx + (cx < 0 ? -0.45 : 0.45), 0.56, 0.55);
    canopyGroup.add(bollard);
  }

  // Two chunky 1990s fuel dispensers on island
  const pumpBodyMat = makePs1Material({ color: 0xb9c2be, flatShading: true, jitterGrid });
  const pumpTrimMat = makePs1Material({ color: 0xb85c28, flatShading: true, jitterGrid });
  const pumpLedMat = makePs1Material({ color: 0x7cf5b2, unlit: true, jitterGrid });
  for (const px of [-0.9, 0.9]) {
    const pump = new THREE.Group();
    pump.position.set(px, 0.24, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.52, 0.56), pumpBodyMat);
    base.position.y = 0.76;
    pump.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.62), pumpTrimMat);
    cap.position.y = 1.62;
    pump.add(cap);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), pumpLedMat);
    screen.position.set(0, 1.18, 0.29);
    pump.add(screen);
    // Dark coiled hose silhouette on side
    const hose = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.035, 4, 7, Math.PI * 1.1),
      makePs1Material({ color: 0x161c20, jitterGrid })
    );
    hose.position.set(0.42, 0.92, 0);
    hose.rotation.z = -Math.PI * 0.55;
    pump.add(hose);
    canopyGroup.add(pump);
  }

  // Overhead flickering sodium lights + volumetric cones
  const sodiumFixtureMat = makePs1Material({ color: 0xffd78c, unlit: true, jitterGrid });
  const sodiumFixture2Mat = makePs1Material({ color: 0xffc670, unlit: true, jitterGrid });
  const coneMatMain = makeVolumetricConeMaterial(0xff9e3d, 0.24, jitterGrid);
  const coneMatFlicker = makeVolumetricConeMaterial(0xffad48, 0.28, jitterGrid);

  const fixturePositions = [
    [-1.6, 4.0, 0.4, false],
    [1.6, 4.0, 0.4, true],
    [0.0, 4.0, -1.1, false],
  ];
  fixturePositions.forEach(([fx, fy, fz, isFlicker]) => {
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.1, 0.55),
      isFlicker ? sodiumFixture2Mat : sodiumFixtureMat
    );
    lamp.position.set(fx, fy, fz);
    canopyGroup.add(lamp);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.3, 4.1, 8, 1, true),
      isFlicker ? coneMatFlicker : coneMatMain
    );
    cone.position.set(fx, 1.98, fz);
    canopyGroup.add(cone);
  });

  // Main warm sodium point lights
  const sodiumLightA = new THREE.PointLight(0xff9b36, 22.0, 16.5, 1.55);
  sodiumLightA.position.set(-0.9, 3.85, -3.9);
  scene.add(sodiumLightA);

  const sodiumLightB = new THREE.PointLight(0xffa947, 19.0, 15.0, 1.55);
  sodiumLightB.position.set(2.1, 3.85, -3.9);
  scene.add(sodiumLightB);

  // Boxy retro service kiosk building behind the fuel island
  const kiosk = new THREE.Group();
  kiosk.position.set(1.6, 0, -9.6);
  scene.add(kiosk);

  const kioskWall = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.2, 4.0),
    makePs1Material({ map: brickTex, jitterGrid })
  );
  kioskWall.position.y = 1.6;
  kiosk.add(kioskWall);

  const kioskRoof = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.45, 4.5),
    makePs1Material({ map: awningTex, jitterGrid })
  );
  kioskRoof.position.y = 3.35;
  kiosk.add(kioskRoof);

  // Glowing cool-mint convenience window
  const kioskWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.7),
    makePs1Material({ map: kioskGlassTex, unlit: true, jitterGrid })
  );
  kioskWindow.position.set(-0.9, 1.78, 2.02);
  kiosk.add(kioskWindow);

  // Interior kiosk cool-mint light spill onto pavement
  const kioskLight = new THREE.PointLight(0x69e8c3, 9.5, 10.0, 1.6);
  kioskLight.position.set(0.7, 2.0, -7.2);
  scene.add(kioskLight);

  // Kiosk side steel door + porch bulkhead lamp
  const kioskDoorTex = createPs1Texture('steel_door', { label: 'STAFF', seed: 112 });
  const kioskDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 2.18),
    makePs1Material({ map: kioskDoorTex, jitterGrid })
  );
  kioskDoor.position.set(1.85, 1.1, 2.02);
  kiosk.add(kioskDoor);

  const porchLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.16, 0.14),
    makePs1Material({ color: 0xff8040, unlit: true, jitterGrid })
  );
  porchLamp.position.set(1.85, 2.42, 2.06);
  kiosk.add(porchLamp);

  // Classic freestanding low-poly roadside payphone booth (left midground focal prop!)
  const booth = new THREE.Group();
  booth.position.set(-3.1, 0, -2.5);
  booth.rotation.y = 0.42;
  scene.add(booth);

  const boothMetalMat = makePs1Material({ color: 0x354952, flatShading: true, jitterGrid });
  const boothPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), boothMetalMat);
  boothPost.position.set(0, 1.18, -0.22);
  booth.add(boothPost);

  const boothHood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.18, 0.72), boothMetalMat);
  boothHood.position.set(0, 1.74, 0.04);
  booth.add(boothHood);

  const boothPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.92),
    makePs1Material({ map: payphoneTex, jitterGrid })
  );
  boothPanel.position.set(0, 1.68, 0.41);
  booth.add(boothPanel);

  // Blinking amber signal LED on payphone
  const payphoneLedMat = makePs1Material({ color: 0xffb84d, unlit: true, jitterGrid });
  const payphoneLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), payphoneLedMat);
  payphoneLed.position.set(0.22, 1.72, 0.43);
  booth.add(payphoneLed);

  // Cool white tube light inside payphone hood
  const boothLight = new THREE.PointLight(0xbbeeff, 7.5, 6.2, 1.7);
  boothLight.position.set(-2.9, 2.15, -2.15);
  scene.add(boothLight);

  const boothCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 2.2, 7, 1, true),
    makeVolumetricConeMaterial(0xa8e4ff, 0.18, jitterGrid)
  );
  boothCone.position.set(0, 1.1, 0.12);
  booth.add(boothCone);

  // Tall roadside monolith pylon sign glowing faintly in mist (upper-left silhouette)
  const pylon = new THREE.Group();
  pylon.position.set(-5.8, 0, -7.8);
  pylon.rotation.y = 0.25;
  scene.add(pylon);

  const pylonPole = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 6.2, 0.32),
    makePs1Material({ color: 0x26343b, jitterGrid })
  );
  pylonPole.position.y = 3.1;
  pylon.add(pylonPole);

  const pylonBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.85, 0.36),
    makePs1Material({ map: pylonSignTex, unlit: true, jitterGrid })
  );
  pylonBoard.position.y = 5.45;
  pylon.add(pylonBoard);

  // Distant dark jagged pine forest framing the fog horizon
  const pineMat = makePs1Material({ map: pineTex, flatShading: true, jitterGrid });
  const trunkMat = makePs1Material({ color: 0x1b1614, flatShading: true, jitterGrid });
  const pineLayout = [
    [-9.2, -10.5, 7.5, 2.2],
    [-6.6, -12.8, 8.8, 2.5],
    [-3.4, -14.2, 8.2, 2.4],
    [-8.0, -5.2, 6.4, 1.9],
    [-10.2, -1.5, 7.1, 2.1],
    [6.8, -11.5, 8.4, 2.4],
    [9.4, -8.0, 7.6, 2.2],
    [7.8, -4.6, 6.2, 1.9],
    [3.8, -14.8, 8.5, 2.4],
    [-0.5, -15.4, 7.8, 2.3],
  ];
  pineLayout.forEach(([px, pz, ph, pr], i) => {
    const tree = createLowPolyPine(ph, pr, pineMat, trunkMat);
    tree.position.set(px, 0, pz);
    tree.rotation.y = i * 1.1;
    scene.add(tree);
  });

  // Mysterious shadowed figure standing near the fog boundary (left of kiosk / beyond payphone)
  const figure = createShadowFigure(jitterGrid);
  const figBasePos = new THREE.Vector3(-4.4, 0, -6.9);
  figure.position.copy(figBasePos);
  figure.rotation.y = 0.58;
  scene.add(figure);

  // Subtle backlight rim behind the figure so its silhouette reads clearly against the mist
  const figRimLight = new THREE.PointLight(0x6cb8cc, 4.2, 5.5, 1.6);
  figRimLight.position.set(-4.9, 1.9, -8.3);
  scene.add(figRimLight);

  // Drifting fog sheets
  const mist = createMistSheets(7, 15, 11, 0.7, 0x89bcc7, jitterGrid, 314);
  scene.add(mist.group);

  // Tiny glowing moths orbiting the flickering sodium fixture
  const mothCount = 12;
  const mothGeo = new THREE.BufferGeometry();
  const mothPos = new Float32Array(mothCount * 3);
  mothGeo.setAttribute('position', new THREE.BufferAttribute(mothPos, 3));
  const moths = new THREE.Points(
    mothGeo,
    new THREE.PointsMaterial({ color: 0xffe4a8, size: 0.09, fog: false })
  );
  scene.add(moths);

  // Fixed / Tank / CCTV camera catalog (tailored for 9:16 portrait)
  const cameras = {
    cam_wide: {
      pos: [-1.1, 3.05, 5.1],
      look: [-0.25, 1.85, -4.8],
      fov: 54,
      swayAmp: [0.05, 0.03],
      label: 'CAM 04 // FORECOURT',
    },
    cam_payphone: {
      pos: [-0.95, 1.75, 1.45],
      look: [-3.35, 1.55, -4.2],
      fov: 52,
      swayAmp: [0.03, 0.02],
      label: 'CAM 02 // PAYPHONE #2',
    },
    cam_kiosk: {
      pos: [3.65, 2.35, 1.15],
      look: [-1.0, 1.65, -6.2],
      fov: 53,
      swayAmp: [0.04, 0.025],
      label: 'CAM 03 // FUEL ISLAND',
    },
    cam_cctv: {
      pos: [3.2, 4.15, -1.6],
      look: [-3.1, 1.35, -6.1],
      fov: 56,
      swayAmp: [0.02, 0.015],
      label: 'CAM 01 // OVERHEAD',
    },
  };

  function update(t, heroProgress = 0) {
    // Flickering sodium lamp B + subtle dip on A
    const fB = deterministicFlicker(t, 1.3, 0.9);
    const fA = 0.88 + 0.12 * deterministicFlicker(t, 4.7, 0.35);
    sodiumLightA.intensity = 22.0 * fA;
    sodiumLightB.intensity = 19.5 * fB;
    coneMatFlicker.uniforms.uOpacity.value = 0.27 * fB;
    sodiumFixture2Mat.color.setRGB(1.0 * fB, 0.78 * fB, 0.44 * fB);
    puddleMat.opacity = 0.13 + 0.05 * fB;

    // Payphone blinking signal LED (rhythmic ring pulse!)
    const ringPulse = Math.sin(t * 9.0) > 0.15 && (t % 2.4) < 1.0;
    payphoneLedMat.color.setHex(ringPulse ? 0xffd36b : 0x5c3614);
    const boothFlk = deterministicFlicker(t, 7.9, 0.32);
    boothLight.intensity = 7.4 * boothFlk;

    // Subtle shadowed figure tension reveal on hero progress (steps gently forward out of mist)
    const advance = Math.max(0, Math.min(1, heroProgress));
    figure.position.x = figBasePos.x + advance * 0.85;
    figure.position.z = figBasePos.z + advance * 1.45;
    figure.position.y = Math.abs(Math.sin(t * 2.1)) * 0.015 * advance;
    if (figure.userData.headGroup) {
      figure.userData.headGroup.rotation.y = Math.sin(t * 0.6) * 0.14 - advance * 0.22;
    }

    // Drifting mist sheets
    for (const s of mist.sheets) {
      s.mesh.position.x = s.ox + Math.sin(t * s.speed + s.phase) * s.amp;
      s.mesh.position.y = s.oy + Math.cos(t * s.speed * 0.7 + s.phase) * 0.08;
    }

    // Orbiting sodium moths
    const arr = mothGeo.attributes.position.array;
    for (let i = 0; i < mothCount; i++) {
      const ang = t * (2.4 + (i % 4) * 0.65) + i * 1.3;
      const rad = 0.45 + (i % 3) * 0.34;
      arr[i * 3] = 2.1 + Math.cos(ang) * rad;
      arr[i * 3 + 1] = 3.55 + Math.sin(ang * 1.7 + i) * 0.28;
      arr[i * 3 + 2] = -3.9 + Math.sin(ang) * rad;
    }
    mothGeo.attributes.position.needsUpdate = true;
  }

  return {
    scene,
    cameras,
    defaultCamera: 'cam_wide',
    meta: {
      location: 'OUTPOST 9',
      clockStart: '03:14 AM',
      palette: 'midnight-sodium',
    },
    update,
  };
}

/* ============================================================================
 * PRESET 2: FOGGY CORRIDOR ("SECTOR B // SECURITY HALL")
 * ============================================================================ */
function buildFoggyCorridor(jitterGrid) {
  const scene = new THREE.Scene();
  const fogHex = 0x101c1c;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.072);

  const hemi = new THREE.HemisphereLight(0x6ca89e, 0x162222, 0.72);
  scene.add(hemi);

  const concreteTex = createPs1Texture('concrete', { baseColor: '#485456', repeat: [8, 2], seed: 201 });
  const floorTex = createPs1Texture('tile_floor', { repeat: [2, 10], seed: 202 });
  const ceilTex = createPs1Texture('ceiling_grid', { repeat: [2, 10], seed: 203 });
  const hazardTex = createPs1Texture('hazard_stripe', { repeat: [6, 1], seed: 204 });

  const hallW = 4.6;
  const hallH = 3.6;
  const hallLen = 24.0;

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallLen, 4, 16),
    makePs1Material({ map: floorTex, jitterGrid })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -hallLen * 0.42;
  scene.add(floor);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallLen, 4, 16),
    makePs1Material({ map: ceilTex, jitterGrid })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, hallH, -hallLen * 0.42);
  scene.add(ceiling);

  // Left & Right Concrete Walls + hazard baseboards
  const wallMat = makePs1Material({ map: concreteTex, jitterGrid });
  const baseMat = makePs1Material({ map: hazardTex, jitterGrid });
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(hallLen, hallH, 12, 3), wallMat);
    wall.position.set(sx * (hallW / 2), hallH / 2, -hallLen * 0.42);
    wall.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(wall);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, hallLen), baseMat);
    trim.position.set(sx * (hallW / 2 - 0.04), 0.11, -hallLen * 0.42);
    scene.add(trim);
  }

  // Far end bulkhead wall + glowing red EXIT sign
  const endWall = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallH),
    makePs1Material({ map: createPs1Texture('concrete', { baseColor: '#374244', repeat: [2, 2], seed: 205 }), jitterGrid })
  );
  endWall.position.set(0, hallH / 2, -hallLen * 0.92);
  scene.add(endWall);

  const exitSignTex = createPs1Texture('sign_panel', {
    width: 64,
    height: 32,
    bgColor: '#2d0d0d',
    borderColor: '#ff5238',
    textColor: '#ffd4c7',
    lines: ['EXIT'],
    fontSize: 16,
    seed: 206,
  });
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.42, 0.14),
    makePs1Material({ map: exitSignTex, unlit: true, jitterGrid })
  );
  exitSign.position.set(0, 3.05, -hallLen * 0.9);
  scene.add(exitSign);

  const exitGlow = new THREE.PointLight(0xff5238, 6.5, 6.5, 1.5);
  exitGlow.position.set(0, 2.9, -hallLen * 0.85);
  scene.add(exitGlow);

  // Structural concrete ribs + exposed overhead utility pipes
  const ribMat = makePs1Material({ color: 0x2b3638, flatShading: true, jitterGrid });
  const pipeMat = makePs1Material({ color: 0x3b494a, flatShading: true, jitterGrid });
  for (let z = 0; z >= -20; z -= 3.6) {
    const topRib = new THREE.Mesh(new THREE.BoxGeometry(hallW, 0.28, 0.3), ribMat);
    topRib.position.set(0, hallH - 0.14, z);
    scene.add(topRib);

    for (const sx of [-1, 1]) {
      const sideRib = new THREE.Mesh(new THREE.BoxGeometry(0.24, hallH, 0.3), ribMat);
      sideRib.position.set(sx * (hallW / 2 - 0.12), hallH / 2, z);
      scene.add(sideRib);
    }
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, hallLen, 5), pipeMat);
  pipe.rotation.x = Math.PI / 2;
  pipe.position.set(-hallW / 2 + 0.32, hallH - 0.42, -hallLen * 0.42);
  scene.add(pipe);

  // Numbered industrial steel doors along walls (Door 07 ajar with warm golden spill!)
  const doorSpecs = [
    { side: -1, z: -3.2, num: '04', open: false, led: 0x4ef09a },
    { side: 1, z: -7.2, num: '07', open: true, led: 0xffb347 },
    { side: -1, z: -11.4, num: '09', open: false, led: 0xff4c3b },
    { side: 1, z: -15.2, num: '12', open: false, led: 0xff4c3b },
  ];
  doorSpecs.forEach((ds, idx) => {
    const tex = createPs1Texture('steel_door', { label: ds.num, seed: 220 + idx });
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.28, 1.18),
      makePs1Material({ map: tex, jitterGrid })
    );
    const frameX = ds.side * (hallW / 2 - 0.06);
    if (ds.open) {
      // Cracked ajar inward + warm golden light spill wedge!
      doorMesh.position.set(frameX - ds.side * 0.18, 1.14, ds.z + 0.12);
      doorMesh.rotation.y = ds.side * 0.38;

      const glowSlit = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 2.22),
        makePs1Material({ color: 0xffc970, unlit: true, jitterGrid })
      );
      glowSlit.position.set(ds.side * (hallW / 2 - 0.02), 1.14, ds.z);
      glowSlit.rotation.y = ds.side < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(glowSlit);

      const floorSpill = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.4),
        makePs1Material({
          color: 0xffa642,
          unlit: true,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          jitterGrid,
        })
      );
      floorSpill.rotation.x = -Math.PI / 2;
      floorSpill.position.set(ds.side * 1.15, 0.02, ds.z + 0.15);
      scene.add(floorSpill);

      const doorAmberLight = new THREE.PointLight(0xffaa44, 10.5, 7.5, 1.5);
      doorAmberLight.position.set(ds.side * 1.5, 1.5, ds.z);
      scene.add(doorAmberLight);
    } else {
      doorMesh.position.set(frameX, 1.14, ds.z);
    }
    scene.add(doorMesh);

    // Keycard LED indicator next to frame
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.08),
      makePs1Material({ color: ds.led, unlit: true, jitterGrid })
    );
    led.position.set(ds.side * (hallW / 2 - 0.08), 1.32, ds.z + 0.78);
    scene.add(led);
  });

  // Ceiling fluorescent banks + flickering tubes + volumetric haze cones
  const fluoLights = [];
  const fluoZs = [-1.8, -5.6, -9.4, -13.2, -17.0];
  fluoZs.forEach((fz, i) => {
    const isFlicker = i === 1 || i === 3;
    const tubeMat = makePs1Material({ color: 0xc8fff0, unlit: true, jitterGrid });
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.26), tubeMat);
    tube.position.set(0, hallH - 0.06, fz);
    scene.add(tube);

    const coneMat = makeVolumetricConeMaterial(0x9cf2dc, isFlicker ? 0.17 : 0.12, jitterGrid);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 3.3, 7, 1, true), coneMat);
    cone.position.set(0, hallH - 1.72, fz);
    scene.add(cone);

    const pt = new THREE.PointLight(0xb2f5e2, 9.0, 9.5, 1.6);
    pt.position.set(0, hallH - 0.35, fz);
    scene.add(pt);
    fluoLights.push({ pt, tubeMat, coneMat, isFlicker, seed: 2.3 * i + 0.8 });
  });

  // Wall-mounted boxy CCTV camera prop near upper-left
  const cctvProp = new THREE.Group();
  cctvProp.position.set(-1.95, 3.02, -4.6);
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.52),
    makePs1Material({ color: 0x3b4447, flatShading: true, jitterGrid })
  );
  camBody.rotation.set(0.28, -0.35, 0);
  cctvProp.add(camBody);
  const recLedMat = makePs1Material({ color: 0xff3b2f, unlit: true, jitterGrid });
  const recLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), recLedMat);
  recLed.position.set(0.1, -0.04, 0.26);
  cctvProp.add(recLed);
  scene.add(cctvProp);

  // Mysterious shadowed figure deep down the misty hall
  const figure = createShadowFigure(jitterGrid);
  const figBaseZ = -14.6;
  figure.position.set(-0.35, 0, figBaseZ);
  scene.add(figure);

  const mist = createMistSheets(5, 3.4, 16, 0.65, 0x7cb8ad, jitterGrid, 409);
  scene.add(mist.group);

  const cameras = {
    cam_hall: {
      pos: [-1.45, 2.75, 1.65],
      look: [0.15, 1.55, -10.0],
      fov: 56,
      swayAmp: [0.025, 0.015],
      label: 'CAM 04 // SECTOR B HALL',
    },
    cam_door: {
      pos: [-1.25, 1.55, -2.5],
      look: [1.15, 1.4, -7.8],
      fov: 52,
      swayAmp: [0.03, 0.02],
      label: 'CAM 02 // DOOR 07',
    },
    cam_junction: {
      pos: [1.1, 1.68, -6.4],
      look: [-0.2, 1.55, -16.5],
      fov: 50,
      swayAmp: [0.025, 0.015],
      label: 'CAM 03 // FAR BULKHEAD',
    },
    cam_overhead: {
      pos: [1.75, 3.15, 0.6],
      look: [-0.25, 1.35, -11.5],
      fov: 58,
      swayAmp: [0.02, 0.012],
      label: 'CAM 01 // CORRIDOR TOP',
    },
  };

  function update(t, heroProgress = 0) {
    for (const fl of fluoLights) {
      const f = fl.isFlicker ? deterministicFlicker(t, fl.seed, 0.92) : 0.94 + 0.06 * Math.sin(t * 2.1 + fl.seed);
      fl.pt.intensity = 9.0 * f;
      fl.tubeMat.color.setRGB(0.78 * f, 1.0 * f, 0.94 * f);
      fl.coneMat.uniforms.uOpacity.value = (fl.isFlicker ? 0.17 : 0.11) * f;
    }
    recLedMat.color.setHex(Math.floor(t * 2.0) % 2 === 0 ? 0xff3b2f : 0x3b0e0b);

    const advance = Math.max(0, Math.min(1, heroProgress));
    figure.position.z = figBaseZ + advance * 3.4;
    figure.position.x = -0.35 + advance * 0.35;

    for (const s of mist.sheets) {
      s.mesh.position.x = s.ox * 0.4 + Math.sin(t * s.speed + s.phase) * 0.35;
    }
  }

  return {
    scene,
    cameras,
    defaultCamera: 'cam_hall',
    meta: {
      location: 'SECTOR B',
      clockStart: '02:47 AM',
      palette: 'fluorescent-jade',
    },
    update,
  };
}

/* ============================================================================
 * PRESET 3: LIGHTHOUSE DOCK ("PIER 04 // MARITIME BEACON")
 * ============================================================================ */
function buildLighthouseDock(jitterGrid) {
  const scene = new THREE.Scene();
  const fogHex = 0x0f1c29;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.041);

  const hemi = new THREE.HemisphereLight(0x5c8ab5, 0x101c28, 0.85);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0x8bbde8, 0.65);
  moon.position.set(10, 16, 8);
  scene.add(moon);

  const woodTex = createPs1Texture('wood_plank', { repeat: [2, 6], seed: 301 });
  const stoneTex = createPs1Texture('brick_stone', { baseColor: '#36414a', repeat: [3, 2], seed: 302 });
  const lhBandTex = createPs1Texture('lighthouse_band', { repeat: [2, 3], seed: 303 });
  const waterTex = createPs1Texture('water_dark', { repeat: [10, 10], seed: 304 });
  const crateTex = createPs1Texture('wood_plank', { baseColor: '#5c4936', repeat: [1, 1], seed: 305 });

  // Undulating low-poly dark ocean plane
  const waterGeo = new THREE.PlaneGeometry(70, 70, 26, 26);
  const waterBasePos = Float32Array.from(waterGeo.attributes.position.array);
  const water = new THREE.Mesh(
    waterGeo,
    makePs1Material({ map: waterTex, flatShading: true, jitterGrid })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.35;
  scene.add(water);

  // Wooden pier stretching out into the fog
  const pierGroup = new THREE.Group();
  scene.add(pierGroup);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.22, 13.0),
    makePs1Material({ map: woodTex, jitterGrid })
  );
  deck.position.set(0, 0.55, -2.5);
  pierGroup.add(deck);

  // Heavy timber pilings & rope bollards
  const pilingMat = makePs1Material({ color: 0x2c241e, flatShading: true, jitterGrid });
  for (let z = 3.2; z >= -8.6; z -= 2.35) {
    for (const sx of [-1.52, 1.52]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 2.5, 6), pilingMat);
      piling.position.set(sx, 0.1, z);
      pierGroup.add(piling);
    }
  }

  // Stacked timber cargo crates on pier left
  const crateMat = makePs1Material({ map: crateTex, jitterGrid });
  const crateA = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 0.85), crateMat);
  crateA.position.set(-1.05, 1.05, -2.4);
  crateA.rotation.y = 0.24;
  pierGroup.add(crateA);
  const crateB = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), crateMat);
  crateB.position.set(-0.98, 1.72, -2.45);
  crateB.rotation.y = -0.35;
  pierGroup.add(crateB);

  // Foreground timber lantern post with warm flickering storm lantern
  const postGroup = new THREE.Group();
  postGroup.position.set(1.38, 0.66, -0.6);
  pierGroup.add(postGroup);

  const postPole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.18), pilingMat);
  postPole.position.y = 1.22;
  postGroup.add(postPole);
  const postArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.12), pilingMat);
  postArm.position.set(-0.26, 2.32, 0);
  postGroup.add(postArm);

  const lanternGlassMat = makePs1Material({ color: 0xffcc6e, unlit: true, jitterGrid });
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.32, 6), lanternGlassMat);
  lanternBody.position.set(-0.52, 2.08, 0);
  postGroup.add(lanternBody);

  const lanternConeMat = makeVolumetricConeMaterial(0xffaa44, 0.24, jitterGrid);
  const lanternCone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.6, 8, 1, true), lanternConeMat);
  lanternCone.position.set(-0.52, 0.9, 0);
  postGroup.add(lanternCone);

  const pierLamp = new THREE.PointLight(0xffa842, 16.0, 11.0, 1.5);
  pierLamp.position.set(0.86, 2.68, -0.6);
  scene.add(pierLamp);

  // Bobbing low-poly wooden rowboat moored beside the pier
  const boat = new THREE.Group();
  boat.position.set(-2.95, -0.15, -3.5);
  boat.rotation.y = 0.25;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 2.6), crateMat);
  hull.scale.set(1.0, 0.85, 1.0);
  boat.add(hull);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.34), pilingMat);
  seat.position.y = 0.16;
  boat.add(seat);
  scene.add(boat);

  // Rocky headland + Stone Lighthouse Tower across the misty water
  const lighthouse = new THREE.Group();
  lighthouse.position.set(-2.4, 0, -16.8);
  scene.add(lighthouse);

  const rockBase = new THREE.Mesh(
    new THREE.DodecahedronGeometry(3.8, 0),
    makePs1Material({ map: stoneTex, flatShading: true, jitterGrid })
  );
  rockBase.scale.set(1.35, 0.58, 1.1);
  rockBase.position.y = 0.35;
  lighthouse.add(rockBase);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.65, 9.6, 8),
    makePs1Material({ map: lhBandTex, flatShading: true, jitterGrid })
  );
  tower.position.y = 6.1;
  lighthouse.add(tower);

  // Iron gallery ring + dome cap
  const ironMat = makePs1Material({ color: 0x18222a, flatShading: true, jitterGrid });
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.25, 0.34, 8), ironMat);
  gallery.position.y = 10.95;
  lighthouse.add(gallery);

  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 1.25, 8),
    makePs1Material({ color: 0xffe49c, unlit: true, jitterGrid })
  );
  lanternRoom.position.y = 11.72;
  lighthouse.add(lanternRoom);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.05, 8), ironMat);
  dome.position.y = 12.84;
  lighthouse.add(dome);

  // Rotating volumetric golden beacon beam sweeping through the dense fog!
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 11.72, 0);
  lighthouse.add(beamPivot);

  const beamMat = makeVolumetricConeMaterial(0xffd782, 0.34, jitterGrid);
  for (const dir of [-1, 1]) {
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 22.0, 9, 1, true), beamMat);
    beamCone.rotation.z = dir * (Math.PI / 2);
    beamCone.position.x = -dir * 11.0;
    beamPivot.add(beamCone);
  }
  const beaconPt = new THREE.PointLight(0xffda86, 24.0, 26.0, 1.4);
  beaconPt.position.set(-2.4, 11.7, -16.8);
  scene.add(beaconPt);

  // Blinking distant green maritime marker buoy
  const buoyLedMat = makePs1Material({ color: 0x5df2a8, unlit: true, jitterGrid });
  const buoy = new THREE.Group();
  buoy.position.set(4.6, -0.1, -12.2);
  buoy.add(new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 5), ironMat));
  const buoyTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), buoyLedMat);
  buoyTop.position.y = 0.65;
  buoy.add(buoyTop);
  scene.add(buoy);

  // Mysterious silhouette standing quietly near the misty pier end
  const figure = createShadowFigure(jitterGrid);
  figure.position.set(0.2, 0.66, -7.8);
  figure.rotation.y = 0.15;
  scene.add(figure);

  const mist = createMistSheets(7, 16, 15, 0.9, 0x7ea5c4, jitterGrid, 512);
  scene.add(mist.group);

  const cameras = {
    cam_pier: {
      pos: [0.35, 2.2, 4.35],
      look: [-0.5, 2.8, -11.5],
      fov: 56,
      swayAmp: [0.04, 0.025],
      label: 'CAM 04 // PIER 04',
    },
    cam_lantern: {
      pos: [2.2, 1.95, 1.45],
      look: [-1.2, 2.1, -8.5],
      fov: 54,
      swayAmp: [0.035, 0.02],
      label: 'CAM 02 // STORM POST',
    },
    cam_beacon: {
      pos: [2.4, 2.9, -2.2],
      look: [-2.1, 6.2, -16.8],
      fov: 54,
      swayAmp: [0.03, 0.02],
      label: 'CAM 03 // BEACON TOWER',
    },
    cam_harbor: {
      pos: [-3.4, 4.2, 2.8],
      look: [-0.2, 2.0, -10.0],
      fov: 56,
      swayAmp: [0.03, 0.02],
      label: 'CAM 01 // HARBOR CAM',
    },
  };

  function update(t, heroProgress = 0) {
    // Rotating lighthouse beacon beam
    beamPivot.rotation.y = t * 0.58 + 0.4;
    const sweepBoost = 0.8 + 0.35 * Math.pow(Math.max(0, Math.sin(beamPivot.rotation.y)), 2);
    beaconPt.intensity = 22.0 * sweepBoost;

    // Pier storm lantern flicker
    const lf = deterministicFlicker(t, 2.4, 0.35);
    pierLamp.intensity = 16.0 * lf;
    lanternConeMat.uniforms.uOpacity.value = 0.24 * lf;

    // Blinking green buoy
    const buoyOn = (t % 2.0) < 0.75;
    buoyLedMat.color.setHex(buoyOn ? 0x6dffb4 : 0x16422c);
    buoy.position.y = -0.1 + Math.sin(t * 1.9) * 0.08;

    // Gentle boat bobbing
    boat.position.y = -0.15 + Math.sin(t * 1.65 + 0.6) * 0.09;
    boat.rotation.z = Math.sin(t * 1.3) * 0.05;
    boat.rotation.x = Math.cos(t * 1.1) * 0.03;

    // Rippling low-poly water mesh + scrolling pixel texture
    waterTex.offset.y = -(t * 0.09) % 1;
    waterTex.offset.x = Math.sin(t * 0.22) * 0.08;
    const posArr = waterGeo.attributes.position.array;
    for (let i = 0; i < posArr.length; i += 3) {
      const bx = waterBasePos[i];
      const by = waterBasePos[i + 1];
      posArr[i + 2] = Math.sin(bx * 0.45 + t * 1.6) * 0.14 + Math.cos(by * 0.38 - t * 1.2) * 0.12;
    }
    waterGeo.attributes.position.needsUpdate = true;

    // Shadowed figure subtle presence shift on hero beat
    const adv = Math.max(0, Math.min(1, heroProgress));
    figure.position.z = -7.8 + adv * 2.1;

    for (const s of mist.sheets) {
      s.mesh.position.x = s.ox + Math.sin(t * s.speed + s.phase) * s.amp;
    }
  }

  return {
    scene,
    cameras,
    defaultCamera: 'cam_pier',
    meta: {
      location: 'PIER 04',
      clockStart: '04:08 AM',
      palette: 'maritime-beacon',
    },
    update,
  };
}

export const PRESET_BUILDERS = {
  'night-gas-station': buildNightGasStation,
  'foggy-corridor': buildFoggyCorridor,
  'lighthouse-dock': buildLighthouseDock,
};

export function createPs1Scene(presetName = 'night-gas-station', jitterGrid = [135, 240]) {
  const builder = PRESET_BUILDERS[presetName] || PRESET_BUILDERS['night-gas-station'];
  return builder(jitterGrid);
}
