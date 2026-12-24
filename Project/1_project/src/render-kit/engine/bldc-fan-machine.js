/**
 * Engineering Pixel — Directed Studio 3D Cutaway Showcase:
 * "ZERO-CONTACT MOTOR INSIDE A PC FAN" (Brushless DC Electronic Commutation)
 * 32.0s Seamless Loop @ 120 BPM (emeraldCircuit theme)
 *
 * Strictly implements Project/1_project/src/SHARED_CORE_SPEC.md:
 *   - 120mm chamfered square shroud, 4 diamond-knurled corner rubber pads, 7 swept
 *     airfoil impeller blades, 4 rear struts, braided 4-wire PWM cable.
 *   - Grounded anodized ESD aluminum test bench + L-mount + 4-pin header with pulsing
 *     emerald tachometer LED (Rewatch Clue synced to Hall crossings).
 *   - Solid housing + Fresnel X-ray twin driven by complementary Z-axis clip plane.
 *   - Ch 01: 4-pole asymmetric laminated silicon-steel stator + cutaway ball bearing.
 *   - Ch 02: 4 wound copper coils (surfacePattern: 3, receiveShadow: false) with live
 *            cyan/amber polarity collars & curved air-gap flux chevrons flipping every 90 deg.
 *   - Ch 03: Circular emerald PCB with gold traces, 4 SMD MOSFETs, and hero Hall Effect IC
 *            firing bright emerald #39E58C pulses on every 90 deg crossing.
 *   - Ch 04: Cutaway 4-pole N/S permanent magnet ring + steel flux-return drum.
 *   - Exact loop-normalized integrateFanPhase(t): thetaRotor(32.0) % (2*PI) === 0.
 */

import * as THREE from "./three.module.min.js";
import {
  createBayerToonMaterial,
  createFresnelXRayMaterial,
  VoxelParticleSystem,
  evalCameraKeyframes,
  clamp01,
  lerp,
  easeInOutCubic,
  easeOutCubic,
  seg,
} from "./pixel-toon-pipeline.js";
import {
  createArcSegmentGeometry,
  createBallBearingGroup,
  createChamferedProfileGeometry,
} from "./mechanical-primitives.js";

// Exact 150 BPM Beat-Locked Rotor Kinematics (1 beat = 0.40s, 1 bar = 1.60s, 20 bars = 32.0s)
// Integral sum = (11 + 6 + 4 + 4 + 8 + 13 + 44) * PI = 90 * PI = EXACTLY 45.0 full revolutions!
// Result: LOOP_SCALE === 1.000000 -> zero drift, exact beat crossings in Ch 02 (every 2 beats) & Ch 03 (every beat)!
const FAN_SEGMENTS = [
  { t0: 0.0,  t1: 1.6,  w0: 6.875 * Math.PI, w1: 6.875 * Math.PI }, // Bar 0: LIVE 1:1 Hook (11 PI)
  { t0: 1.6,  t1: 3.2,  w0: 6.875 * Math.PI, w1: 0.625 * Math.PI }, // Bar 1: Tape-stop decel into X-ray (6 PI)
  { t0: 3.2,  t1: 9.6,  w0: 0.625 * Math.PI, w1: 0.625 * Math.PI }, // Bars 2-5: Ch 01 Stator + Bearing (4 PI)
  { t0: 9.6,  t1: 16.0, w0: 0.625 * Math.PI, w1: 0.625 * Math.PI }, // Bars 6-9: Ch 02 Coils — flips EVERY 2 beats (0.80s) (4 PI)
  { t0: 16.0, t1: 22.4, w0: 1.25  * Math.PI, w1: 1.25  * Math.PI }, // Bars 10-13: Ch 03 Hall — pulses EVERY beat (0.40s) (8 PI)
  { t0: 22.4, t1: 25.6, w0: 1.25  * Math.PI, w1: 6.875 * Math.PI }, // Bars 14-15: Ch 04 Magnet Rotor ramp into drop (13 PI)
  { t0: 25.6, t1: 32.0, w0: 6.875 * Math.PI, w1: 6.875 * Math.PI }, // Bars 16-19: Climax Drop + Loop Return (44 PI)
];

function rawIntegrateFanPhase(t) {
  let angle = 0;
  for (const s of FAN_SEGMENTS) {
    if (t <= s.t0) break;
    const dt = Math.min(t, s.t1) - s.t0;
    const span = s.t1 - s.t0;
    const wEnd = lerp(s.w0, s.w1, dt / span);
    angle += 0.5 * (s.w0 + wEnd) * dt;
  }
  return angle;
}

const TOTAL_RAW_THETA = rawIntegrateFanPhase(32.0);
const LOOP_SCALE = (Math.round(TOTAL_RAW_THETA / (Math.PI * 2)) * Math.PI * 2) / TOTAL_RAW_THETA;

/**
 * Exact loop-closed rotor phase (radians): thetaRotor(32.0) is an integer multiple of 2*PI.
 */
export function integrateFanPhase(t) {
  return rawIntegrateFanPhase(t) * LOOP_SCALE;
}

function createRoundedSquareWithHole(halfSize, cornerR, holeR) {
  const shape = new THREE.Shape();
  const s = halfSize;
  const r = cornerR;
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const bore = new THREE.Path();
  bore.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  const mOffset = s - 0.36;
  for (const [mx, my] of [
    [-mOffset, -mOffset],
    [mOffset, -mOffset],
    [mOffset, mOffset],
    [-mOffset, mOffset],
  ]) {
    const mh = new THREE.Path();
    mh.absarc(mx, my, 0.14, 0, Math.PI * 2, true);
    shape.holes.push(mh);
  }
  return shape;
}

function createAirfoilBladeGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.06);
  shape.quadraticCurveTo(0.24, 0.24, 0.62, 0.36);
  shape.quadraticCurveTo(0.92, 0.34, 1.04, 0.14);
  shape.quadraticCurveTo(0.86, -0.22, 0.44, -0.32);
  shape.quadraticCurveTo(0.16, -0.28, 0, -0.06);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.04);
  return geo;
}

export function buildBldcFanScene() {
  const scene = new THREE.Scene();

  // ── Materials (emeraldCircuit high-craft 4-stop Bayer-toon + Fresnel X-ray) ──
  const shroudMat = createBayerToonMaterial({
    color: "#334752",
    shadowColor: "#1D2B34",
    deepShadowColor: "#0E171E",
    highlightColor: "#6F8E9E",
    rimColor: "#4CE4FF",
    rimStrength: 0.65,
    specularStrength: 0.50,
    ditherSpread: 0.22,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const bladeMat = createBayerToonMaterial({
    color: "#4C6573",
    shadowColor: "#283A46",
    deepShadowColor: "#142029",
    highlightColor: "#9EB9C8",
    rimColor: "#39E58C",
    rimStrength: 0.62,
    specularStrength: 0.64,
    ditherSpread: 0.20,
    receiveShadow: false,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const rubberPadMat = createBayerToonMaterial({
    color: "#1B252B",
    shadowColor: "#10171C",
    deepShadowColor: "#080C10",
    highlightColor: "#3C4E59",
    rimColor: "#39E58C",
    rimStrength: 0.40,
    surfacePattern: 2, // Diamond knurling
    patternScale: 10.0,
    patternContrast: 0.16,
    ditherSpread: 0.22,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const xrayShellMat = createFresnelXRayMaterial({
    coreColor: "#0E2E33",
    rimColor: "#4CE4FF",
    coreAlpha: 0.08,
    rimPower: 2.75,
    rimIntensity: 1.12,
    opacity: 0.0,
    clipEnabled: true,
    clipNormal: [0, 0, -1],
    clipOffset: 99,
  });

  const esdBenchMat = createBayerToonMaterial({
    color: "#2F3E46",
    shadowColor: "#1A252C",
    deepShadowColor: "#0C1217",
    highlightColor: "#5E7785",
    surfacePattern: 1, // Brushed anodized aluminum
    patternScale: 12.0,
    patternContrast: 0.12,
    ditherSpread: 0.23,
    receiveShadow: true,
    dissolve: 1.0,
  });

  const bracketSteelMat = createBayerToonMaterial({
    color: "#7C93A6",
    shadowColor: "#3F5164",
    deepShadowColor: "#1D2835",
    highlightColor: "#CBE0F2",
    metallic: 0.62,
    specularStrength: 0.56,
    ditherSpread: 0.20,
    dissolve: 1.0,
  });

  const siliconSteelMat = createBayerToonMaterial({
    color: "#697E91",
    shadowColor: "#384859",
    deepShadowColor: "#1B2430",
    highlightColor: "#B3C7D9",
    metallic: 0.62,
    specularStrength: 0.52,
    surfacePattern: 1, // Laminated silicon-steel striations
    patternScale: 18.0,
    patternContrast: 0.16,
    ditherSpread: 0.22,
  });

  const brushedSteelMat = createBayerToonMaterial({
    color: "#D0DCE8",
    shadowColor: "#6B8098",
    deepShadowColor: "#2B384A",
    highlightColor: "#FFFFFF",
    rimColor: "#8AE6FF",
    metallic: 0.80,
    specularStrength: 0.74,
    surfacePattern: 1,
    patternScale: 16.0,
    patternContrast: 0.10,
    ditherSpread: 0.20,
  });

  const chromeBallMat = createBayerToonMaterial({
    color: "#E8F2FF",
    shadowColor: "#647E9E",
    deepShadowColor: "#243248",
    highlightColor: "#FFFFFF",
    metallic: 0.95,
    specularStrength: 0.94,
    specularPower: 44.0,
    ditherSpread: 0.18,
  });

  const brassMat = createBayerToonMaterial({
    color: "#F0BA3E",
    shadowColor: "#A66C14",
    deepShadowColor: "#4D2C08",
    highlightColor: "#FFF3B8",
    metallic: 0.78,
    specularStrength: 0.76,
    surfacePattern: 1,
    patternScale: 14.0,
    patternContrast: 0.10,
    ditherSpread: 0.20,
  });

  // Hero Wound Copper Coils — receiveShadow: false so coils always gleam vibrantly!
  const copperCoilMat = createBayerToonMaterial({
    color: "#E88B42",
    shadowColor: "#B0501A",
    deepShadowColor: "#6E2B0E",
    highlightColor: "#FFD7A3",
    rimColor: "#FFC27A",
    metallic: 0.72,
    specularStrength: 0.72,
    surfacePattern: 3, // Wound parallel copper wire ribs
    patternScale: 13.0,
    patternContrast: 0.22,
    ditherSpread: 0.20,
    receiveShadow: false,
    emissive: "#4A1E08",
    emissiveIntensity: 0.22,
  });

  const pcbEmeraldMat = createBayerToonMaterial({
    color: "#1B5E4C",
    shadowColor: "#0F382E",
    deepShadowColor: "#081E1A",
    highlightColor: "#42A887",
    rimColor: "#39E58C",
    rimStrength: 0.52,
    specularStrength: 0.40,
    ditherSpread: 0.22,
    receiveShadow: false,
    emissive: "#0D3A2D",
    emissiveIntensity: 0.48,
  });

  const goldTraceMat = createBayerToonMaterial({
    color: "#F5C84B",
    shadowColor: "#A37218",
    highlightColor: "#FFF6BF",
    metallic: 0.82,
    specularStrength: 0.80,
    receiveShadow: false,
    emissive: "#4D3506",
    emissiveIntensity: 0.28,
  });

  const icBlackMat = createBayerToonMaterial({
    color: "#222B38",
    shadowColor: "#121821",
    highlightColor: "#63768F",
    specularStrength: 0.55,
    receiveShadow: false,
  });

  const hallGlowMat = createBayerToonMaterial({
    color: "#39E58C",
    shadowColor: "#147849",
    highlightColor: "#E8FFF3",
    emissive: "#39E58C",
    emissiveIntensity: 0.55,
    castShadow: false,
    receiveShadow: false,
  });

  const tachLedMat = createBayerToonMaterial({
    color: "#39E58C",
    shadowColor: "#126E42",
    highlightColor: "#E8FFF3",
    emissive: "#39E58C",
    emissiveIntensity: 0.5,
    castShadow: false,
    dissolve: 1.0,
  });

  // Dynamic polarity collars & flux chevrons (2 groups alternating A/B)
  const fluxCyanMat = createBayerToonMaterial({
    color: "#4CE4FF",
    shadowColor: "#197EA6",
    highlightColor: "#E8FBFF",
    emissive: "#4CE4FF",
    emissiveIntensity: 0.9,
    castShadow: false,
    receiveShadow: false,
  });

  const fluxAmberMat = createBayerToonMaterial({
    color: "#FFB82E",
    shadowColor: "#A6650F",
    highlightColor: "#FFF3CC",
    emissive: "#FFB82E",
    emissiveIntensity: 0.9,
    castShadow: false,
    receiveShadow: false,
  });

  const magNorthMat = createBayerToonMaterial({
    color: "#FF5B4A",
    shadowColor: "#9E2420",
    deepShadowColor: "#4A0E12",
    highlightColor: "#FFB2A8",
    rimColor: "#FF9F8F",
    specularStrength: 0.48,
    ditherSpread: 0.22,
  });

  const magSouthMat = createBayerToonMaterial({
    color: "#4CE4FF",
    shadowColor: "#1B6B91",
    deepShadowColor: "#0B2F47",
    highlightColor: "#D1F7FF",
    rimColor: "#8AEFFF",
    specularStrength: 0.48,
    ditherSpread: 0.22,
  });

  const fluxCupMat = createBayerToonMaterial({
    color: "#4F6070",
    shadowColor: "#28333F",
    deepShadowColor: "#131921",
    highlightColor: "#8FA4B8",
    metallic: 0.65,
    surfacePattern: 1,
    patternScale: 12.0,
    patternContrast: 0.12,
  });

  const cableSleeveMat = createBayerToonMaterial({
    color: "#1B242B",
    shadowColor: "#0F151A",
    highlightColor: "#3E4F5C",
    surfacePattern: 2,
    patternScale: 14.0,
    patternContrast: 0.14,
    dissolve: 1.0,
  });

  // ── 1. GROUNDED ESD TEST BENCH (y = -2.82, dissolves 2.2-3.05s & returns 28.8-30.0s) ─
  const benchGroup = new THREE.Group();

  const benchProfile = [
    [-5.0, -2.6],
    [5.0, -2.6],
    [5.2, 2.6],
    [-5.2, 2.6],
  ];
  const benchPlate = new THREE.Mesh(createChamferedProfileGeometry(benchProfile, 0.46, 0.08), esdBenchMat);
  benchPlate.rotation.x = Math.PI / 2;
  benchPlate.position.set(0, -3.05, 0.25);
  benchGroup.add(benchPlate);

  // Anodized steel L-mount bracket bolting the fan base flush
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 1.65), bracketSteelMat);
  lBase.position.set(0, -2.74, 0);
  benchGroup.add(lBase);

  for (const bx of [-2.27, 2.27]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.22), bracketSteelMat);
    upright.position.set(bx, -2.38, -0.80);
    benchGroup.add(upright);
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.14, 6).rotateX(Math.PI / 2),
      bracketSteelMat
    );
    bolt.position.set(bx, -2.27, -0.94);
    benchGroup.add(bolt);
  }

  // 4-pin PWM test header riser module + pulsing emerald Tachometer LED (Rewatch Clue!)
  const headerRiser = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 1.12), bracketSteelMat);
  headerRiser.position.set(2.95, -2.56, 0.78);
  benchGroup.add(headerRiser);

  const headerPcb = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.05), pcbEmeraldMat);
  headerPcb.position.set(2.95, -2.28, 0.78);
  benchGroup.add(headerPcb);

  const headerHousing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.42), icBlackMat);
  headerHousing.position.set(2.95, -2.06, 0.70);
  benchGroup.add(headerHousing);

  for (let p = 0; p < 4; p++) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 6), goldTraceMat);
    pin.position.set(2.65 + p * 0.20, -1.98, 0.70);
    benchGroup.add(pin);
  }

  const tachBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.12, 12), bracketSteelMat);
  tachBezel.position.set(2.42, -2.18, 1.08);
  benchGroup.add(tachBezel);

  const tachLed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), tachLedMat);
  tachLed.position.set(2.42, -2.08, 1.08);
  benchGroup.add(tachLed);

  // Braided 4-wire PWM cable connecting fan bottom-right corner into header
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.25, -2.20, -0.45),
    new THREE.Vector3(2.68, -2.15, 0.08),
    new THREE.Vector3(2.95, -2.06, 0.52),
  ]);
  const pwmCable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.095, 8, false), cableSleeveMat);
  benchGroup.add(pwmCable);

  scene.add(benchGroup);

  // ── 2. MASTER BLDC FAN ROOT (rotational axis along Z) ──────────────────────
  const fanRoot = new THREE.Group();
  scene.add(fanRoot);

  // ── Internal Assembly 01: 4-Pole Laminated Silicon-Steel Stator Core ─────────
  const statorGroup = new THREE.Group();
  fanRoot.add(statorGroup);

  // Central brass bearing sleeve
  const bearingSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.86, 18).rotateX(Math.PI / 2),
    brassMat
  );
  bearingSleeve.position.z = -0.06;
  statorGroup.add(bearingSleeve);

  // 4 T-shaped asymmetric laminated stator poles + 4 wound copper coils + flux chevrons
  const coilCollars = [];
  const fluxChevronGroups = [];

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const polePivot = new THREE.Group();
    polePivot.rotation.z = ang;

    // Laminated pole neck
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.56, 0.64), siliconSteelMat);
    neck.position.set(0, 0.68, 0.0);
    polePivot.add(neck);

    // Asymmetric stepped air-gap pole shoe (self-start reluctance bias!)
    const shoeProfile = [
      [-0.32, 0.94],
      [0.36, 0.94],
      [0.38, 1.12],
      [0.06, 1.18],
      [-0.34, 1.07],
    ];
    const shoe = new THREE.Mesh(createChamferedProfileGeometry(shoeProfile, 0.68, 0.02), siliconSteelMat);
    polePivot.add(shoe);

    // Internal Assembly 02: Wound Copper Coil Bobbin (surfacePattern: 3, receiveShadow: false)
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 16), copperCoilMat);
    coil.position.set(0, 0.70, 0.0);
    coil.scale.set(1.02, 1.0, 1.38);
    polePivot.add(coil);

    // Emissive polarity collar ring around each coil outer shoulder
    const collarMat = i % 2 === 0 ? fluxCyanMat : fluxAmberMat;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.036, 8, 18), collarMat);
    collar.position.set(0, 0.87, 0.0);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.0, 1.28, 1.0);
    polePivot.add(collar);
    coilCollars.push(collar);

    // Curved air-gap magnetic flux chevron arc protruding cleanly in front of air gap
    const chevGroup = new THREE.Group();
    const chevArc = new THREE.Mesh(
      createArcSegmentGeometry(1.14, 1.24, Math.PI * 0.34, Math.PI * 0.66, 0.14, 14),
      collarMat
    );
    chevArc.position.z = 0.32;
    chevGroup.add(chevArc);

    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), collarMat);
    arrowTip.position.set(0.56, 1.07, 0.32);
    arrowTip.rotation.z = -Math.PI * 0.68;
    chevGroup.add(arrowTip);

    polePivot.add(chevGroup);
    fluxChevronGroups.push({ group: chevGroup, arc: chevArc, tip: arrowTip, baseParity: i % 2 });

    statorGroup.add(polePivot);
  }

  // ── Internal Assembly 03: Circular Emerald PCB & Hall Effect Sensor (z = -0.68) ─
  const pcbGroup = new THREE.Group();
  pcbGroup.position.z = -0.68;
  fanRoot.add(pcbGroup);

  const pcbDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 0.10, 28).rotateX(Math.PI / 2),
    pcbEmeraldMat
  );
  pcbGroup.add(pcbDisc);

  // Outer perimeter gold ground ring & radial copper-gold traces on rear -Z face
  const outerGoldRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.022, 6, 32), goldTraceMat);
  outerGoldRing.position.z = -0.058;
  pcbGroup.add(outerGoldRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const trace = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.66, 0.026), goldTraceMat);
    trace.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, -0.065);
    trace.rotation.z = a - Math.PI / 2;
    pcbGroup.add(trace);

    const via = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.032, 8).rotateX(Math.PI / 2),
      goldTraceMat
    );
    via.position.set(Math.cos(a) * 0.98, Math.sin(a) * 0.98, -0.065);
    pcbGroup.add(via);
  }
  const traceRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.024, 6, 28), goldTraceMat);
  traceRing.position.z = -0.06;
  pcbGroup.add(traceRing);

  // 4 SMD H-bridge MOSFET packages on rear -Z face with crisp silver gull-wing solder leads
  const mosfetMeshes = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const mGroup = new THREE.Group();
    mGroup.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, -0.095);
    mGroup.rotation.z = a;

    const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.095), icBlackMat);
    mGroup.add(mBody);

    // Metallic top die tab & 6 silver gull-wing solder leads
    const dieCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.02), brushedSteelMat);
    dieCap.position.z = -0.052;
    mGroup.add(dieCap);

    for (const side of [-1, 1]) {
      for (const py of [-0.07, 0.0, 0.07]) {
        const lead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.035), brushedSteelMat);
        lead.position.set(side * 0.16, py, 0.025);
        mGroup.add(lead);
      }
    }

    pcbGroup.add(mGroup);
    mosfetMeshes.push(mGroup);
  }

  // Hero Hall Effect Sensor IC mounted prominently on rear -Z upper-left rim (x=0.92, y=0.42)
  const hallMount = new THREE.Group();
  hallMount.position.set(0.92, 0.42, -0.10);
  hallMount.rotation.z = Math.atan2(0.42, 0.92);

  // Extended emerald PCB sensor tab bridging toward the magnet ring air gap
  const hallTab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.08), pcbEmeraldMat);
  hallTab.position.set(0.06, 0.0, 0.08);
  hallMount.add(hallTab);

  // 3 bright gold SOT-23/TO-92 sensor leads
  for (const ly of [-0.08, 0.0, 0.08]) {
    const hLead = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.035, 0.04), goldTraceMat);
    hLead.position.set(-0.14, ly, 0.02);
    hallMount.add(hLead);
  }

  const hallIc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.18), icBlackMat);
  hallIc.position.set(0.04, 0.0, -0.02);
  hallMount.add(hallIc);

  // Bright pulsing emerald Hall die beacon visible directly from Ch 03 rear camera
  const hallLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), hallGlowMat);
  hallLed.position.set(0.05, 0.0, -0.12);
  hallMount.add(hallLed);

  // Emissive magnetic sense probe facing outward toward passing N/S rotor ring
  const hallProbe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), hallGlowMat);
  hallProbe.position.set(0.22, 0.0, -0.02);
  hallMount.add(hallProbe);

  pcbGroup.add(hallMount);

  // Glowing PCB pulse ring along Hall-to-MOSFET trace
  const pcbFlashRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 6, 24), hallGlowMat);
  pcbFlashRing.position.z = -0.07;
  pcbGroup.add(pcbFlashRing);

  // ── Internal Assembly 04: Rotating 4-Pole Magnet Ring, Flux Cup & Ball Bearing ─
  const rotorGroup = new THREE.Group();
  fanRoot.add(rotorGroup);

  // Cutaway steel flux-return drum (arcRatio = 0.78 keeps internals clearly visible!)
  const fluxCup = new THREE.Mesh(
    createArcSegmentGeometry(1.40, 1.52, Math.PI * 0.22, Math.PI * 1.78, 0.88, 28),
    fluxCupMat
  );
  fluxCup.position.z = 0.0;
  rotorGroup.add(fluxCup);

  // 4 alternating N/S beveled permanent magnet arcs inside the steel drum (R = 1.28..1.40)
  for (let i = 0; i < 4; i++) {
    const startA = (i / 4) * Math.PI * 2 + 0.08;
    const endA = ((i + 1) / 4) * Math.PI * 2 - 0.08;
    // Leave subtle inspection gap on one segment when viewed through cutaway window
    const mat = i % 2 === 0 ? magNorthMat : magSouthMat;
    const mag = new THREE.Mesh(
      createArcSegmentGeometry(1.28, 1.40, startA, endA, 0.78, 16),
      mat
    );
    mag.position.z = 0.0;
    rotorGroup.add(mag);
  }

  // Brushed stainless steel central shaft
  const rotorShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 1.48, 16).rotateX(Math.PI / 2),
    brushedSteelMat
  );
  rotorShaft.position.z = -0.05;
  rotorGroup.add(rotorShaft);

  // Cutaway ball bearing race visible at z = +0.42 through X-ray hub nose
  const bearing = createBallBearingGroup(0.20, 0.62, 0.18, 10, brushedSteelMat, chromeBallMat);
  bearing.group.position.z = 0.42;
  fanRoot.add(bearing.group);

  // ── Dual Housing: Solid Studio Shell + Holographic Fresnel X-Ray Twin ───────
  const buildFanHousing = (frameMat, impellerMat, padMat, isSolid) => {
    const g = new THREE.Group();

    // Sculpted chamfered 120mm square shroud (5.3 x 5.3 units, R_bore = 2.40)
    const shroudShape = createRoundedSquareWithHole(2.65, 0.52, 2.40);
    const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
      depth: 1.36,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 22,
    });
    shroudGeo.translate(0, 0, -0.68);
    const shroud = new THREE.Mesh(shroudGeo, frameMat);
    g.add(shroud);

    // 4 diamond-knurled corner anti-vibration rubber pads
    const padGeo = new THREE.CylinderGeometry(0.30, 0.30, 1.52, 14).rotateX(Math.PI / 2);
    for (const [px, py] of [
      [-2.27, -2.27],
      [2.27, -2.27],
      [2.27, 2.27],
      [-2.27, 2.27],
    ]) {
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(px, py, 0);
      g.add(pad);
    }

    // 4 rear stator support struts connecting PCB hub to shroud outer bore
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.38, 0.14), frameMat);
      strut.position.set(Math.cos(a) * 1.76, Math.sin(a) * 1.76, -0.68);
      strut.rotation.z = a - Math.PI / 2;
      g.add(strut);
    }

    // Rotating front impeller sub-group (full-height cylindrical hub skirt + flat chamfered face + 7 swept airfoil blades)
    const imp = new THREE.Group();

    // Cylindrical rotor hub shell encloses internal magnets completely when solid!
    const hubSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.56, 1.56, 1.12, 28).rotateX(Math.PI / 2),
      impellerMat
    );
    hubSkirt.position.z = 0.06;
    imp.add(hubSkirt);

    // Chamfered industrial rotor nose cap
    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.56, 0.14, 28).rotateX(Math.PI / 2),
      impellerMat
    );
    hubCap.position.z = 0.68;
    imp.add(hubCap);

    if (isSolid) {
      const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 6, 24), brassMat);
      emblemRing.position.z = 0.76;
      imp.add(emblemRing);

      const centerDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.06, 20).rotateX(Math.PI / 2),
        brushedSteelMat
      );
      centerDisc.position.z = 0.75;
      imp.add(centerDisc);
    }

    // 7 sculpted high-static-pressure swept airfoil blades spanning R = 1.32..2.34
    const bladeGeo = createAirfoilBladeGeometry();
    for (let b = 0; b < 7; b++) {
      const bp = new THREE.Group();
      bp.rotation.z = (b / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, impellerMat);
      blade.position.set(1.32, 0.0, 0.24);
      blade.rotation.x = 0.56; // aerodynamic pitch angle catching key light
      blade.rotation.y = -0.14;
      bp.add(blade);
      imp.add(bp);
    }

    g.add(imp);
    return { group: g, impeller: imp };
  };

  const solidBuild = buildFanHousing(shroudMat, bladeMat, rubberPadMat, true);
  const xrayBuild = buildFanHousing(xrayShellMat, xrayShellMat, xrayShellMat, false);
  fanRoot.add(solidBuild.group);
  fanRoot.add(xrayBuild.group);

  // ── 3. DETERMINISTIC VOXEL PARTICLE SYSTEMS (Airflow + Magnetic Flux Motes) ──
  const airflowParticles = new VoxelParticleSystem(44, 404, { baseSize: 0.068 });
  scene.add(airflowParticles.mesh);

  const fluxSparks = new VoxelParticleSystem(32, 808, { baseSize: 0.062 });
  scene.add(fluxSparks.mesh);

  // ── 4. 150 BPM BEAT-SYNCED CAMERA SPLINE (Snappy 1-Beat 0.40s Whip Cuts on Bar Downbeats) ─
  const camera = new THREE.PerspectiveCamera(38, 360 / 640, 0.2, 60);
  const cameraTrack = [
    // Bar 0 (0.00-1.60s): Hero bench wide gentle push-in (matches Bar 19 inward tangent seamlessly!)
    { t: 0.0,  pos: [10.4, 3.6, 13.6], target: [0.55, -0.85, 0.0],  fov: 38 },
    { t: 1.45, pos: [10.0, 3.42, 13.04], target: [0.51, -0.81, 0.0], fov: 37.4 },
    // Bar 1 (1.60-3.20s): Snappy swing to side-profile X-ray scan
    { t: 2.05, pos: [11.6, 2.2, 4.2],  target: [0.35, -0.50, 0.0],  fov: 38 },
    { t: 2.85, pos: [11.2, 2.1, 4.4],  target: [0.32, -0.46, 0.0],  fov: 37.5 },
    // Bar 2-5 (3.20-9.60s): Snappy 1-beat whip landing right on 3.20s downbeat -> Ch 01 Stator!
    { t: 3.25, pos: [-4.6, 1.5, 5.4],  target: [0.15, -0.18, 0.15], fov: 35 },
    { t: 9.20, pos: [-3.8, 1.7, 5.8],  target: [0.15, -0.18, 0.15], fov: 34.5 },
    // Bar 6-9 (9.60-16.00s): Snappy 1-beat whip landing right on 9.60s downbeat -> Ch 02 Coils!
    { t: 9.65, pos: [4.4, 1.3, 5.0],   target: [0.22, -0.15, 0.0],  fov: 34 },
    { t: 15.60, pos: [5.0, 0.9, 4.4],  target: [0.22, -0.15, 0.0],  fov: 33.8 },
    // Bar 10-13 (16.00-22.40s): Snappy 1-beat whip landing right on 16.00s downbeat -> Ch 03 Hall PCB!
    { t: 16.05, pos: [4.8, -1.0, -5.2], target: [-0.05, -0.18, -0.62], fov: 35 },
    { t: 22.00, pos: [4.2, -0.8, -5.6], target: [-0.05, -0.18, -0.62], fov: 34.6 },
    // Bar 14-15 (22.40-25.60s): Snappy 1-beat whip landing right on 22.40s downbeat -> Ch 04 Magnet Rotor!
    { t: 22.45, pos: [7.6, 1.8, 6.0],  target: [0.28, -0.35, 0.0],  fov: 37 },
    { t: 25.15, pos: [8.0, 2.0, 6.6],  target: [0.28, -0.35, 0.0],  fov: 36.2 },
    // Bar 16-17 (25.60-28.80s): CLIMAX DROP right on 25.60s downbeat!
    { t: 25.60, pos: [9.6, 2.8, 10.6], target: [0.45, -0.65, 0.0],  fov: 38.5 },
    { t: 28.40, pos: [10.0, 3.1, 11.8], target: [0.50, -0.74, 0.0], fov: 38.2 },
    // Bar 18-19 (28.80-32.00s): Pull slightly past [10.4, 3.6, 13.6] at 30.40s then glide INWARD continuously across 32.0 -> 0.0!
    { t: 30.40, pos: [10.76, 3.76, 14.12], target: [0.58, -0.88, 0.0], fov: 38.5 },
    { t: 32.0,  pos: [10.4, 3.6, 13.6], target: [0.55, -0.85, 0.0],  fov: 38 },
  ];

  // 7 3D Callout Anchors (synced to exact visible world coordinates)
  const anchors = {
    statorPole: new THREE.Vector3(0.0, 1.05, 0.08),
    bearing: new THREE.Vector3(0.0, 0.42, 0.48),
    copperCoil: new THREE.Vector3(0.0, 0.72, 0.25),
    fluxGap: new THREE.Vector3(0.56, 1.07, 0.34),
    hallSensor: new THREE.Vector3(0.92, 0.42, -0.86),
    mosfetIC: new THREE.Vector3(-0.48, -0.48, -0.80),
    magnetRing: new THREE.Vector3(1.34, 0.15, 0.12),
  };

  const lookTarget = new THREE.Vector3();
  const shadowFocus = new THREE.Vector3(0, -1.0, 0.0);

  function updateAt(t) {
    evalCameraKeyframes(t, cameraTrack, camera, lookTarget);

    // 0. 150 BPM Beat-Reactive Camera Punch — strictly periodic modulo 0.40s (ZERO step pop at 32.0 -> 0.0!)
    const BEAT_S = 0.4;
    const isBeatActive = t < 1.6 || (t >= 3.2 && t < 25.15) || t >= 25.6;
    const beatPhase = ((t % BEAT_S) + BEAT_S) % BEAT_S / BEAT_S;
    // Smooth fast attack (0 at beatPhase=0) + crisp exponential decay -> f(0.0) === f(32.0) === 0.0!
    const kickPulse = isBeatActive ? (1 - Math.exp(-beatPhase * 42.0)) * Math.exp(-beatPhase * 7.5) : 0;

    // Extra impact punch right on major chapter downbeats (Bars 2, 6, 10, 14, 16)
    let dropPunch = 0;
    for (const dt of [3.2, 9.6, 16.0, 22.4, 25.6]) {
      if (t >= dt && t < dt + 0.35) {
        const u = t - dt;
        dropPunch = Math.max(dropPunch, (1 - Math.exp(-u * 60.0)) * Math.exp(-u / 0.11));
      }
    }

    if (kickPulse > 0.001 || dropPunch > 0.001) {
      const climaxBlend = seg(t, 25.6, 0.2) * (1 - seg(t, 29.6, 1.2));
      const fovKick = kickPulse * lerp(0.65, 1.35, climaxBlend) + dropPunch * 1.45;
      camera.fov -= fovKick;
      camera.updateProjectionMatrix();
    }

    // 1. Exact loop-closed rotor kinematics (LOOP_SCALE === 1.0)
    const thetaRotor = integrateFanPhase(t);
    rotorGroup.rotation.z = thetaRotor;
    solidBuild.impeller.rotation.z = thetaRotor;
    xrayBuild.impeller.rotation.z = thetaRotor;
    bearing.ballsGroup.rotation.z = thetaRotor * 0.5;

    // 2. Electronic commutation polarity flips locked to EXACT 150 BPM crossings (PI/2)
    // Ch 02 (9.6..16.0s): flips every 2 beats (0.80s); Ch 03 (16.0..22.4s): pulses every beat (0.40s)!
    const halfPi = Math.PI / 2;
    const quadIdx = Math.floor((thetaRotor + 1e-6) / halfPi);
    const polaritySign = (((quadIdx % 2) + 2) % 2) === 0 ? 1 : -1;
    const phaseInQuad = ((thetaRotor % halfPi) + halfPi) % halfPi;
    const distToCrossing = Math.min(phaseInQuad, halfPi - phaseInQuad);
    // Sharp emerald pulse right when a magnet boundary passes the Hall Effect sensor
    const hallPulse = Math.exp(-Math.pow(distToCrossing / 0.16, 2));

    for (let i = 0; i < fluxChevronGroups.length; i++) {
      const f = fluxChevronGroups[i];
      const isCyan = (f.baseParity === 0 ? polaritySign : -polaritySign) > 0;
      const mat = isCyan ? fluxCyanMat : fluxAmberMat;
      coilCollars[i].material = mat;
      f.arc.material = mat;
      f.tip.material = mat;
      f.group.scale.z = isCyan ? 1 : -1;
    }

    const activeHallIntensity = 0.45 + hallPulse * 2.25;
    hallGlowMat.uniforms.uEmissiveIntensity.value = activeHallIntensity;
    tachLedMat.uniforms.uEmissiveIntensity.value = 0.75 + hallPulse * 2.25;
    pcbFlashRing.scale.setScalar(0.95 + hallPulse * 0.14);

    // 3. Grounded ESD bench Bayer dissolve (visible 0.0-1.8s & 29.2-32.0s)
    const wbVis = 1.0 - seg(t, 1.8, 0.80, easeOutCubic) + seg(t, 29.2, 1.2, easeInOutCubic);
    const wbAlpha = clamp01(wbVis);
    esdBenchMat.uniforms.uDissolve.value = wbAlpha;
    bracketSteelMat.uniforms.uDissolve.value = wbAlpha;
    cableSleeveMat.uniforms.uDissolve.value = wbAlpha;
    tachLedMat.uniforms.uDissolve.value = wbAlpha;
    benchGroup.visible = wbAlpha > 0.02;

    // 4. Z-axis holographic scanner clip-plane wipe (open 2.0-3.2s right on Bar 2, close 28.8-30.0s on Bar 18)
    const openWipe = seg(t, 2.0, 1.2, easeInOutCubic);
    const closeWipe = seg(t, 28.8, 1.2, easeInOutCubic);
    const xrayAmount = clamp01(openWipe - closeWipe);
    const clipZ = lerp(2.2, -2.2, xrayAmount);

    for (const m of [shroudMat, bladeMat, rubberPadMat]) {
      m.uniforms.uClipNormal.value.set(0, 0, 1);
      m.uniforms.uClipOffset.value = clipZ;
    }
    solidBuild.group.visible = xrayAmount < 0.995;

    xrayShellMat.uniforms.uClipNormal.value.set(0, 0, -1);
    xrayShellMat.uniforms.uClipOffset.value = -clipZ;
    xrayShellMat.uniforms.uOpacity.value = xrayAmount > 0.01 ? 1.0 : 0.0;
    xrayBuild.group.visible = xrayAmount > 0.01;

    // 5. Airflow voxel stream — exact integer cycles over 32.0s so ZERO particles teleport at loop seam!
    const airflowEnergy = (1 - seg(t, 1.6, 0.5)) + seg(t, 24.0, 1.2);
    airflowParticles.update(t, (s, idx, time) => {
      if (airflowEnergy < 0.06) return null;
      const cycles = Math.max(1, Math.round(32.0 * 1.25 * s.speed));
      const life = ((time / 32.0) * cycles + s.phase) % 1.0;
      const ang = s.u * Math.PI * 2 + life * 2.2;
      const rad = 1.66 + s.v * 0.62;
      return {
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        z: lerp(-1.8, 2.2, life),
        scale: Math.sin(Math.PI * life) * s.size * clamp01(airflowEnergy),
        colorHex: life < 0.5 ? "#4CE4FF" : "#39E58C",
        emissiveBoost: 1.35,
        visible: true,
      };
    });

    // 6. Magnetic air-gap flux sparks during Ch 02-Climax (9.60..28.80s)
    const sparkEnergy = seg(t, 9.4, 0.3) * (1 - seg(t, 28.6, 0.6));
    fluxSparks.update(t, (s, idx, time) => {
      if (sparkEnergy < 0.05) return null;
      const life = (time * (1.15 * s.speed) + s.phase) % 1.0;
      const ang = s.u * Math.PI * 2 + life * 4.0 * polaritySign;
      const rad = 1.22 + (s.v - 0.5) * 0.14;
      return {
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        z: (s.w - 0.5) * 0.6,
        scale: (1 - life) * s.size * (0.65 + 0.55 * hallPulse) * sparkEnergy,
        colorHex: polaritySign > 0 ? "#4CE4FF" : "#FFB82E",
        emissiveBoost: 1.5,
        visible: true,
      };
    });

    // Subtle crisp electrical snap right on Bar 16 Climax Drop (25.60s)
    const climaxFlash = t >= 25.6 && t < 25.74 ? (1 - (t - 25.6) / 0.14) * 0.065 : 0;

    return {
      anchors,
      bloomStrength: 0.72 + hallPulse * 0.28 + kickPulse * 0.14 + dropPunch * 0.22 + (t >= 25.6 && t < 28.8 ? 0.16 : 0),
      flashWhite: climaxFlash,
      gridStrength: 0.12 + kickPulse * 0.035,
      shadowFocus,
    };
  }

  return { scene, camera, updateAt };
}
