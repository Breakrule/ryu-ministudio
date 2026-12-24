/**
 * Engineering Pixel — Directed Studio 3D Cutaway Showcase (v2):
 * "INSIDE A POWER DRILL" — 4-Stage High-Craft Mechanical Cutaway (32.0s Seamless Loop)
 *
 * Visual & Mechanical Craft Upgrades:
 *   - Sculpted chamfered cordless drill exterior with recessed motor vent louvers,
 *     diamond-knurled rubber ergonomic handle, contoured 18V battery pack with 3 glowing
 *     green LED charge bars, LED worklight above trigger, and hex housing bolts.
 *   - Grounded studio timber workbench with chamfered oak grain, steel L-bracket clamp,
 *     and REAL Bayer-dithered hardware cast shadows beneath the drill!
 *   - High-detail internals:
 *       01: DC electric motor with curved N/S magnets, wound copper armature coils
 *           (procedural wire striations), brass commutator, carbon brushes + electric sparks.
 *       02: True 4:1 planetary gearbox (12T brushed brass sun -> 3x 12T machined steel
 *           planets on red spider carrier -> 36T cutaway ring gear) + cutaway ball bearing!
 *       03: Helical clutch spring pressing 6 steel detent balls into a notched cam ring
 *           under the upright UV-mapped numbered torque collar + machined 3-jaw chuck.
 *       04: Full X-ray drivetrain sync + glowing cyan scanner clip-plane wipe back to solid.
 *   - Directed studio camera choreography framing every hero subsystem in the spacious
 *     upper-center 72% cinema window above the lower-third CAD schematic card.
 */

import * as THREE from "./three.module.min.js";
import {
  createBayerToonMaterial,
  createFresnelXRayMaterial,
  createDiegeticStripTexture,
  VoxelParticleSystem,
  evalCameraKeyframes,
  clamp01,
  lerp,
  easeInOutCubic,
  easeOutCubic,
  seg,
} from "./pixel-toon-pipeline.js";
import {
  createGearGeometry,
  createRingGearGeometry,
  createCoilSpringGeometry,
  createArcSegmentGeometry,
  createBallBearingGroup,
  createChamferedProfileGeometry,
} from "./mechanical-primitives.js";

/**
 * Closed-form piecewise integrated shaft rotation angle (radians) matching the
 * episode's time-dilation schedule so gears accelerate/decelerate with zero jumps.
 */
export function integrateMotorPhase(t) {
  const segments = [
    { t0: 0.0,  t1: 2.0,  w0: 34.0, w1: 34.0 }, // LIVE 1:1 Hook
    { t0: 2.0,  t1: 3.2,  w0: 34.0, w1: 1.5 },  // Tape-stop slowdown
    { t0: 3.2,  t1: 10.0, w0: 1.5,  w1: 1.5 },  // Chapter 01: Motor (1/1024)
    { t0: 10.0, t1: 17.5, w0: 3.2,  w1: 3.2 },  // Chapter 02: Planetary Gears (1/256)
    { t0: 17.5, t1: 23.5, w0: 5.8,  w1: 5.8 },  // Chapter 03: Detent Clutch (1/64)
    { t0: 23.5, t1: 26.5, w0: 5.8,  w1: 34.0 }, // Exponential ramp to 1:1
    { t0: 26.5, t1: 32.0, w0: 34.0, w1: 34.0 }, // Chapter 04: Full Sync + Loop
  ];

  let angle = 0;
  for (const s of segments) {
    if (t <= s.t0) break;
    const dt = Math.min(t, s.t1) - s.t0;
    const span = s.t1 - s.t0;
    const wEnd = lerp(s.w0, s.w1, dt / span);
    angle += 0.5 * (s.w0 + wEnd) * dt;
  }
  return angle;
}

export function buildDemoMachineScene() {
  const scene = new THREE.Scene();

  // ── High-Craft 4-Stop Hue-Shifted + Micro-Textured Materials ───────────────
  const amberShellMat = createBayerToonMaterial({
    color: "#F5B82E",
    shadowColor: "#B36E12",
    deepShadowColor: "#542C0C",
    highlightColor: "#FFF4B0",
    rimColor: "#7EE6FF",
    rimStrength: 0.62,
    specularStrength: 0.52,
    ditherSpread: 0.24,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const charcoalGripMat = createBayerToonMaterial({
    color: "#2C354D",
    shadowColor: "#192036",
    deepShadowColor: "#0D1120",
    highlightColor: "#58688F",
    rimColor: "#6CD4FF",
    rimStrength: 0.55,
    surfacePattern: 2, // Diamond rubber knurling!
    patternScale: 10.0,
    patternContrast: 0.14,
    ditherSpread: 0.22,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const darkTrimMat = createBayerToonMaterial({
    color: "#1F263B",
    shadowColor: "#111626",
    deepShadowColor: "#090C18",
    highlightColor: "#445275",
    rimStrength: 0.45,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
    doubleSided: true,
  });

  const xrayShellMat = createFresnelXRayMaterial({
    coreColor: "#14224A",
    rimColor: "#8AE6FF",
    coreAlpha: 0.07,
    rimPower: 2.85,
    rimIntensity: 1.08,
    opacity: 0.0,
    clipEnabled: true,
    clipNormal: [0, 0, -1],
    clipOffset: 99,
  });

  const brushedSteelMat = createBayerToonMaterial({
    color: "#CCD8EB",
    shadowColor: "#667A9E",
    deepShadowColor: "#283352",
    highlightColor: "#FFFFFF",
    rimColor: "#9AE8FF",
    metallic: 0.78,
    specularStrength: 0.72,
    surfacePattern: 1, // Machined lathe striations!
    patternScale: 16.0,
    patternContrast: 0.11,
    ditherSpread: 0.21,
  });

  const chromeBallMat = createBayerToonMaterial({
    color: "#E4EEFF",
    shadowColor: "#637BA6",
    deepShadowColor: "#263254",
    highlightColor: "#FFFFFF",
    metallic: 0.95,
    specularStrength: 0.92,
    specularPower: 42.0,
    ditherSpread: 0.18,
  });

  const castIronMat = createBayerToonMaterial({
    color: "#4B587A",
    shadowColor: "#28324F",
    deepShadowColor: "#141A2E",
    highlightColor: "#8EA0C7",
    metallic: 0.42,
    specularStrength: 0.42,
    surfacePattern: 1,
    patternScale: 12.0,
    patternContrast: 0.09,
    ditherSpread: 0.24,
  });

  const copperWindingMat = createBayerToonMaterial({
    color: "#F28A3C",
    shadowColor: "#B84C18",
    deepShadowColor: "#752A0E",
    highlightColor: "#FFD9A6",
    rimColor: "#FFC27A",
    metallic: 0.72,
    specularStrength: 0.72,
    surfacePattern: 3, // Wound parallel copper wire ribs!
    patternScale: 11.0,
    patternContrast: 0.20,
    ditherSpread: 0.22,
    receiveShadow: false, // Keep internal wound copper coils vibrant inside stator cavity!
    emissive: "#4D1E08",
    emissiveIntensity: 0.22,
  });

  const brassMat = createBayerToonMaterial({
    color: "#F5BE33",
    shadowColor: "#A66912",
    deepShadowColor: "#4D2B08",
    highlightColor: "#FFF5B8",
    metallic: 0.78,
    specularStrength: 0.76,
    surfacePattern: 1,
    patternScale: 14.0,
    patternContrast: 0.10,
    ditherSpread: 0.20,
  });

  const magnetRedMat = createBayerToonMaterial({
    color: "#ED4545",
    shadowColor: "#941D28",
    deepShadowColor: "#450D1A",
    highlightColor: "#FFA8A8",
    rimColor: "#FF9E8A",
    specularStrength: 0.45,
    ditherSpread: 0.24,
  });

  const magnetBlueMat = createBayerToonMaterial({
    color: "#3389FF",
    shadowColor: "#1A4699",
    deepShadowColor: "#0E2252",
    highlightColor: "#A6D4FF",
    rimColor: "#8EE8FF",
    specularStrength: 0.45,
    ditherSpread: 0.24,
  });

  const carrierRedMat = createBayerToonMaterial({
    color: "#E84B3C",
    shadowColor: "#911F1F",
    deepShadowColor: "#450E14",
    highlightColor: "#FFA899",
    specularStrength: 0.5,
    ditherSpread: 0.22,
  });

  const electricGlowMat = createBayerToonMaterial({
    color: "#7AF2FF",
    shadowColor: "#2684C4",
    highlightColor: "#FFFFFF",
    emissive: "#6EEBFF",
    emissiveIntensity: 1.4,
    castShadow: false,
  });

  const ledGreenMat = createBayerToonMaterial({
    color: "#52FA98",
    shadowColor: "#1B8C4F",
    highlightColor: "#E0FFEC",
    emissive: "#48FF96",
    emissiveIntensity: 1.3,
    castShadow: false,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
  });

  const ledWhiteMat = createBayerToonMaterial({
    color: "#FFFBE6",
    emissive: "#FFF2B2",
    emissiveIntensity: 1.5,
    castShadow: false,
    clipEnabled: true,
    clipNormal: [0, 0, 1],
    clipOffset: 99,
  });

  const oakBenchMat = createBayerToonMaterial({
    color: "#9E663D",
    shadowColor: "#5E351B",
    deepShadowColor: "#2B170E",
    highlightColor: "#D69A6B",
    surfacePattern: 4, // Layered timber wood grain!
    patternScale: 4.5,
    patternContrast: 0.16,
    ditherSpread: 0.26,
    dissolve: 1.0,
  });

  const steelFixtureMat = createBayerToonMaterial({
    color: "#7E8FA8",
    shadowColor: "#404D66",
    deepShadowColor: "#1D2436",
    highlightColor: "#CAD8ED",
    metallic: 0.55,
    ditherSpread: 0.22,
    dissolve: 1.0,
  });

  // ── 1. GROUNDED WORKSHOP ENVIRONMENT (visible in Opening Hook & Loop Outro!) ─
  const workshop = new THREE.Group();

  // Horizontal oak tabletop catching REAL cast shadows underneath the cordless drill!
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.75, 13.0), oakBenchMat);
  benchTop.position.set(0, -4.45, 0.8);
  workshop.add(benchTop);

  // Vertical timber workpiece clamped against steel vise jaw at +Z
  const timberBlock = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 1.1), oakBenchMat);
  timberBlock.position.set(0, -1.5, 4.72);
  workshop.add(timberBlock);

  const steelBracket = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.6, 0.22), steelFixtureMat);
  steelBracket.position.set(0, -1.5, 4.10);
  workshop.add(steelBracket);

  // Steel clamp base bolted to oak bench
  const clampBase = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.55, 2.2), steelFixtureMat);
  clampBase.position.set(0, -3.82, 4.65);
  workshop.add(clampBase);

  const hexBoltGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.22, 6).rotateX(Math.PI / 2);
  for (const by of [-2.7, -1.5, 0.95]) {
    const b = new THREE.Mesh(hexBoltGeo, brushedSteelMat);
    b.position.set(0, by, 3.92);
    workshop.add(b);
  }
  const targetBolt = new THREE.Mesh(hexBoltGeo, brassMat);
  targetBolt.position.set(0, 0, 3.90);
  workshop.add(targetBolt);
  scene.add(workshop);

  // ── 2. MASTER DRILL ASSEMBLY (Aligned on Z axis: Motor -Z -> Chuck +Z) ──────
  const drillRoot = new THREE.Group();
  scene.add(drillRoot);

  // ─── CHAPTER 01: DC ELECTRIC MOTOR (z = -1.65) ───────────────────────────────
  const motorGroup = new THREE.Group();
  motorGroup.position.set(0, 0, -1.65);
  drillRoot.add(motorGroup);

  // Curved N (Red) & S (Blue) permanent stator magnets + outer steel flux ring
  const magArcGeo = createArcSegmentGeometry(0.88, 1.22, -Math.PI * 0.37, Math.PI * 0.37, 1.5, 20);
  const magNorth = new THREE.Mesh(magArcGeo, magnetRedMat);
  magNorth.rotation.z = Math.PI * 0.5;
  motorGroup.add(magNorth);

  const magSouth = new THREE.Mesh(magArcGeo, magnetBlueMat);
  magSouth.rotation.z = -Math.PI * 0.5;
  motorGroup.add(magSouth);

  // Spinning Rotor / 3-Pole Wound Copper Armature
  const rotorGroup = new THREE.Group();
  motorGroup.add(rotorGroup);

  const motorShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 3.3, 14).rotateX(Math.PI / 2),
    brushedSteelMat
  );
  motorShaft.position.z = 0.65;
  rotorGroup.add(motorShaft);

  const ironPoleGeo = new THREE.BoxGeometry(0.30, 0.64, 1.05);
  const ironShoeGeo = new THREE.BoxGeometry(0.62, 0.16, 1.08);
  const coilGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.56, 12);
  for (let p = 0; p < 3; p++) {
    const polePivot = new THREE.Group();
    polePivot.rotation.z = (p / 3) * Math.PI * 2;
    const pole = new THREE.Mesh(ironPoleGeo, castIronMat);
    pole.position.y = 0.40;
    polePivot.add(pole);
    const shoe = new THREE.Mesh(ironShoeGeo, castIronMat);
    shoe.position.y = 0.72;
    polePivot.add(shoe);
    const coil = new THREE.Mesh(coilGeo, copperWindingMat);
    coil.position.y = 0.38;
    coil.rotation.z = Math.PI / 2;
    coil.scale.set(1.0, 1.05, 1.58);
    polePivot.add(coil);
    rotorGroup.add(polePivot);
  }

  // Segmented brass commutator + opposing carbon brushes + glowing arc core
  const commRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.38, 14).rotateX(Math.PI / 2),
    brassMat
  );
  commRing.position.z = -0.80;
  rotorGroup.add(commRing);

  const brushGeo = new THREE.BoxGeometry(0.24, 0.18, 0.28);
  const brushL = new THREE.Mesh(brushGeo, castIronMat);
  brushL.position.set(0.42, 0, -0.80);
  motorGroup.add(brushL);
  const brushR = new THREE.Mesh(brushGeo, castIronMat);
  brushR.position.set(-0.42, 0, -0.80);
  motorGroup.add(brushR);

  const sparkCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), electricGlowMat);
  sparkCore.position.set(0.32, 0, -0.80);
  motorGroup.add(sparkCore);

  // ─── CHAPTER 02: 4:1 PLANETARY REDUCTION GEARBOX + BALL BEARING (z = 0.22) ──
  const gearGroup = new THREE.Group();
  gearGroup.position.set(0, 0, 0.22);
  drillRoot.add(gearGroup);

  const sunPitch = 0.315;
  const planetPitch = 0.315;
  const ringPitch = sunPitch * 3.0; // Exact Z_ring = 36 = 12 + 2*12!
  const orbitR = sunPitch + planetPitch;

  const sunGear = new THREE.Mesh(
    createGearGeometry(12, sunPitch, 0.50, { boreRadius: 0.14 }),
    brassMat
  );
  gearGroup.add(sunGear);

  // Cutaway Internal-Toothed Ring Gear (open toward +X camera side for unobstructed meshing!)
  const ringGear = new THREE.Mesh(
    createRingGearGeometry(36, ringPitch, ringPitch + 0.26, 0.62, {
      arcRatio: 0.72,
      startAngle: Math.PI * 0.38,
    }),
    castIronMat
  );
  gearGroup.add(ringGear);

  const planetCarrier = new THREE.Group();
  gearGroup.add(planetCarrier);

  const planetMeshes = [];
  const planetGeo = createGearGeometry(12, planetPitch, 0.44, { boreRadius: 0.11 });
  const pinGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.64, 10).rotateX(Math.PI / 2);
  const armGeo = new THREE.BoxGeometry(0.18, orbitR, 0.16);

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const px = Math.cos(ang) * orbitR;
    const py = Math.sin(ang) * orbitR;

    const pMesh = new THREE.Mesh(planetGeo, brushedSteelMat);
    pMesh.position.set(px, py, 0);
    planetCarrier.add(pMesh);
    planetMeshes.push(pMesh);

    const pin = new THREE.Mesh(pinGeo, carrierRedMat);
    pin.position.set(px, py, 0.08);
    planetCarrier.add(pin);

    const arm = new THREE.Mesh(armGeo, carrierRedMat);
    arm.position.set(px * 0.5, py * 0.5, 0.34);
    arm.rotation.z = ang - Math.PI / 2;
    planetCarrier.add(arm);
  }

  const carrierHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.38, 12).rotateX(Math.PI / 2),
    carrierRedMat
  );
  carrierHub.position.z = 0.36;
  planetCarrier.add(carrierHub);

  // Precision cutaway ball-bearing race right behind the clutch stage (z = 0.85)
  const bearing = createBallBearingGroup(0.24, 0.68, 0.22, 10, castIronMat, chromeBallMat);
  bearing.group.position.set(0, 0, 0.85);
  drillRoot.add(bearing.group);

  // ─── CHAPTER 03: SPRING DETENT CLUTCH + NUMBERED COLLAR + 3-JAW CHUCK ──────
  const clutchGroup = new THREE.Group();
  clutchGroup.position.set(0, 0, 1.56);
  drillRoot.add(clutchGroup);

  const springMesh = new THREE.Mesh(
    createCoilSpringGeometry(4.5, 0.64, 0.075, 0.96, 140),
    brushedSteelMat
  );
  springMesh.position.z = -0.08;
  clutchGroup.add(springMesh);

  // Spring-loaded steel detent balls & notched clutch pressure ring!
  const detentRing = new THREE.Group();
  detentRing.position.z = 0.44;
  const pressurePlate = new THREE.Mesh(
    createArcSegmentGeometry(0.42, 0.78, 0, Math.PI * 1.999, 0.14, 24),
    castIronMat
  );
  detentRing.add(pressurePlate);
  const detentBallGeo = new THREE.SphereGeometry(0.11, 10, 8);
  for (let d = 0; d < 6; d++) {
    const a = (d / 6) * Math.PI * 2;
    const ball = new THREE.Mesh(detentBallGeo, chromeBallMat);
    ball.position.set(Math.cos(a) * 0.60, Math.sin(a) * 0.60, -0.09);
    detentRing.add(ball);
  }
  clutchGroup.add(detentRing);

  // Upright UV-mapped numbered torque selector collar ("1 2 3 4 5 6")
  const collarTex = createDiegeticStripTexture(["1", "2", "3", "4", "5", "6"], {
    width: 384,
    height: 96,
    bgColor: "#F5BE2E",
    textColor: "#14182B",
    stripeColor: "#252D47",
    tickColor: "#14182B",
    scale: 5,
    rotate90: true,
  });
  const torqueCollarMat = createBayerToonMaterial({
    color: "#F5BE2E",
    shadowColor: "#A66A12",
    deepShadowColor: "#4D2B08",
    highlightColor: "#FFF4AD",
    map: collarTex,
    ditherSpread: 0.22,
    doubleSided: true,
  });
  const torqueCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 0.60, 26, 1, true).rotateX(Math.PI / 2),
    torqueCollarMat
  );
  torqueCollar.position.z = 0.46;
  clutchGroup.add(torqueCollar);

  // Output Spindle + 3-Jaw Machined Chuck + Hex Driver Bit
  const outputSpindle = new THREE.Group();
  outputSpindle.position.set(0, 0, 1.85);
  drillRoot.add(outputSpindle);

  const spindleShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 2.35, 14).rotateX(Math.PI / 2),
    brushedSteelMat
  );
  spindleShaft.position.z = 0.05;
  outputSpindle.add(spindleShaft);

  const jawGeo = new THREE.BoxGeometry(0.17, 0.23, 0.92);
  for (let j = 0; j < 3; j++) {
    const jawPivot = new THREE.Group();
    jawPivot.rotation.z = (j / 3) * Math.PI * 2;
    const jaw = new THREE.Mesh(jawGeo, brushedSteelMat);
    jaw.position.set(0, 0.27, 0.96);
    jaw.rotation.x = 0.24;
    jawPivot.add(jaw);
    outputSpindle.add(jawPivot);
  }

  const chuckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.085, 10, 22), brassMat);
  chuckCollar.position.z = 0.80;
  outputSpindle.add(chuckCollar);

  const hexBit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 1.55, 6).rotateX(Math.PI / 2),
    brushedSteelMat
  );
  hexBit.position.z = 1.46;
  outputSpindle.add(hexBit);

  // ── 3. SCULPTED CHAMFERED DUAL HOUSING (Solid Studio Shell + Fresnel X-Ray Shell) ─
  const buildSculptedHousing = (bodyMat, gripMat, trimMat, includeDetails) => {
    const g = new THREE.Group();

    // Sculpted chamfered motor barrel (3 stepped segments for industrial silhouette!)
    const rearBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.38, 2.25, 24).rotateX(Math.PI / 2),
      bodyMat
    );
    rearBarrel.position.set(0, 0, -1.62);
    g.add(rearBarrel);

    const midBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.40, 1.40, 2.15, 24).rotateX(Math.PI / 2),
      bodyMat
    );
    midBarrel.position.set(0, 0, 0.45);
    g.add(midBarrel);

    // Sculpted ribbed nose shroud
    const nose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 1.36, 0.98, 24).rotateX(Math.PI / 2),
      gripMat
    );
    nose.position.set(0, 0, 2.02);
    g.add(nose);

    // Rear rounded motor cap with cooling ring
    const rearCap = new THREE.Mesh(
      new THREE.SphereGeometry(1.30, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-Math.PI / 2),
      trimMat
    );
    rearCap.position.set(0, 0, -2.74);
    g.add(rearCap);

    // Sculpted chamfered pistol handle profile (replaces boxy rectangle!)
    const gripProfile = [
      [-0.58, 0.0],
      [0.64, 0.0],
      [0.44, -2.35],
      [-0.78, -2.35],
    ];
    const handle = new THREE.Mesh(createChamferedProfileGeometry(gripProfile, 0.86, 0.11), gripMat);
    handle.position.set(0, -1.10, -0.78);
    handle.rotation.y = Math.PI / 2;
    g.add(handle);

    // Sculpted chamfered 18V Battery Pack resting flush on workbench (y = -4.08 .. -3.12)
    const batProfile = [
      [-1.22, -0.42],
      [1.26, -0.42],
      [1.12, 0.42],
      [-1.08, 0.42],
    ];
    const battery = new THREE.Mesh(createChamferedProfileGeometry(batProfile, 1.46, 0.10), bodyMat);
    battery.position.set(0, -3.60, -0.58);
    battery.rotation.y = Math.PI / 2;
    g.add(battery);

    // Battery top dark rail collar
    const batCollar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 2.05), trimMat);
    batCollar.position.set(0, -3.08, -0.60);
    g.add(batCollar);

    // Ergonomic red trigger + trigger guard
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.52, 0.52), carrierRedMat);
    trigger.position.set(0, -1.25, 0.05);
    g.add(trigger);

    if (includeDetails) {
      // Recessed dark cooling vent louvers on both sides of motor barrel!
      const ventGeo = new THREE.BoxGeometry(2.74, 0.10, 0.72);
      for (let v = 0; v < 4; v++) {
        const vent = new THREE.Mesh(ventGeo, trimMat);
        vent.position.set(0, -0.36 + v * 0.24, -1.78);
        g.add(vent);
      }

      // Recessed housing hex seam screws along side of barrel
      const screwGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.84, 6).rotateZ(Math.PI / 2);
      for (const [sy, sz] of [[0.65, -0.65], [-0.55, 0.95], [0.62, 1.12]]) {
        const sc = new THREE.Mesh(screwGeo, trimMat);
        sc.position.set(0, sy, sz);
        g.add(sc);
      }

      // Glowing LED worklight mounted above trigger
      const workLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.16), ledWhiteMat);
      workLed.position.set(0, -0.92, 0.52);
      g.add(workLed);

      // 3 glowing green battery charge indicator pips on side of 18V pack!
      const pipGeo = new THREE.BoxGeometry(1.70, 0.10, 0.22);
      for (let k = 0; k < 3; k++) {
        const pip = new THREE.Mesh(pipGeo, ledGreenMat);
        pip.position.set(0, -3.55, -0.15 - k * 0.34);
        g.add(pip);
      }

      // Red battery release latch
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.26, 0.26), carrierRedMat);
      latch.position.set(0, -3.30, 0.66);
      g.add(latch);
    }

    return g;
  };

  const solidHousing = buildSculptedHousing(amberShellMat, charcoalGripMat, darkTrimMat, true);
  const xrayHousing = buildSculptedHousing(xrayShellMat, xrayShellMat, xrayShellMat, false);
  drillRoot.add(solidHousing);
  drillRoot.add(xrayHousing);

  // ── 4. DETERMINISTIC 3D VOXEL PARTICLE SYSTEMS ─────────────────────────────
  const sparkParticles = new VoxelParticleSystem(52, 707, { baseSize: 0.085 });
  scene.add(sparkParticles.mesh);

  const electricParticles = new VoxelParticleSystem(40, 909, { baseSize: 0.072 });
  scene.add(electricParticles.mesh);

  // Subtle floating studio dust motes for atmospheric 3D depth!
  const ambientMotes = new VoxelParticleSystem(26, 313, { baseSize: 0.045 });
  scene.add(ambientMotes.mesh);

  // ── 5. DIRECTED SINGLE-TAKE 3D CAMERA SPLINE ───────────────────────────────
  // Frames hero subjects cleanly inside y = 78..474 (leaving lower-third clear for CAD card!)
  const camera = new THREE.PerspectiveCamera(37, 360 / 640, 0.2, 60);
  const cameraTrack = [
    // 0.0s: Grounded dramatic 3/4 workshop hero shot — FULL sculpted drill + oak bench + cast shadow!
    { t: 0.0,  pos: [10.6, 2.3, 6.0],  target: [0.0, -1.45, 0.85], fov: 38 },
    { t: 1.9,  pos: [9.8, 2.0, 5.6],   target: [0.0, -1.35, 1.0],  fov: 37 },
    // 3.1s: Wide studio side-orbit watching glowing cyan scanner wipe solid shell -> Fresnel X-ray!
    { t: 3.1,  pos: [11.0, 1.7, 0.8],  target: [0.0, -1.05, 0.15], fov: 38 },
    // 4.5s: Chapter 01 — Rear DC Electric Motor cutaway (Red N / Blue S magnets + bright wound copper coils!)
    { t: 4.6,  pos: [6.8, 1.35, -4.9], target: [0.0, -0.35, -1.65], fov: 36 },
    { t: 9.2,  pos: [7.0, 1.50, -3.9], target: [0.0, -0.35, -1.65], fov: 36 },
    // 10.8s: Chapter 02 — Unobstructed 3/4 view of 4:1 Planetary Gearbox + cutaway ball bearing!
    { t: 10.8, pos: [5.9, 1.35, 1.25], target: [0.0, -0.35, 0.25],  fov: 35 },
    { t: 16.8, pos: [5.6, 1.15, 1.75], target: [0.0, -0.35, 0.25],  fov: 35 },
    // 18.2s: Chapter 03 — Spring detent clutch + upright numbered collar + steel detent balls + 3-jaw chuck
    { t: 18.2, pos: [6.8, 1.3, 2.65],  target: [0.0, -0.38, 1.82],  fov: 35 },
    { t: 22.8, pos: [6.5, 1.15, 3.65], target: [0.0, -0.38, 1.98],  fov: 35 },
    // 24.4s: Chapter 04 — Iconic full-drill Fresnel X-ray drivetrain showcase!
    { t: 24.4, pos: [11.2, 2.2, 3.2],  target: [0.0, -1.20, 0.25],  fov: 38 },
    { t: 28.0, pos: [11.0, 2.1, 4.4],  target: [0.0, -1.30, 0.55],  fov: 38 },
    // 32.0s: Pixel-exact match back to Frame 0.0s!
    { t: 32.0, pos: [10.6, 2.3, 6.0],  target: [0.0, -1.45, 0.85],  fov: 38 },
  ];

  const anchors = {
    magnetN:    new THREE.Vector3(0, 0.92, -1.65),
    coil:       new THREE.Vector3(0.45, -0.25, -1.65),
    sunGear:    new THREE.Vector3(0, 0, 0.42),
    planetGear: new THREE.Vector3(0.65, 0.45, 0.42),
    ringGear:   new THREE.Vector3(-0.98, -0.52, 0.22),
    spring:     new THREE.Vector3(0, 0.68, 1.38),
    detent:     new THREE.Vector3(0, -0.50, 0.85),
    jaws:       new THREE.Vector3(0, 0.36, 2.75),
  };

  const lookTarget = new THREE.Vector3();
  const shadowFocus = new THREE.Vector3(0, -0.8, 0.6);

  function updateAt(t) {
    evalCameraKeyframes(t, cameraTrack, camera, lookTarget);

    // 1. Exact integrated shaft kinematics (4:1 Planetary Gearbox + Bearing balls at 1/2 carrier speed)
    const thetaSun = integrateMotorPhase(t);
    const thetaCarrier = thetaSun / 4.0;
    const thetaPlanetRel = -3.0 * thetaCarrier;

    rotorGroup.rotation.z = thetaSun;
    sunGear.rotation.z = thetaSun;
    planetCarrier.rotation.z = thetaCarrier;
    for (let i = 0; i < planetMeshes.length; i++) {
      planetMeshes[i].rotation.z = thetaPlanetRel + i * 0.26;
    }
    bearing.ballsGroup.rotation.z = thetaCarrier * 0.5;
    outputSpindle.rotation.z = thetaCarrier;
    targetBolt.rotation.z = thetaCarrier;

    // 2. Chapter 03 torque collar dialing & clutch spring compression
    const dialWave = seg(t, 18.4, 1.8, easeInOutCubic) - seg(t, 22.4, 1.2, easeInOutCubic);
    torqueCollar.rotation.z = dialWave * 1.15;
    springMesh.scale.z = 1.0 - dialWave * 0.22;
    springMesh.position.z = -0.10 + dialWave * 0.12;
    detentRing.rotation.z = thetaCarrier * 0.25;

    // 3. Grounded Oak Workshop Bayer dissolve (solid during Hook 0..2.4s & Loop Outro 28.8..32s)
    const wbVis = 1.0 - seg(t, 2.2, 0.85, easeOutCubic) + seg(t, 28.8, 1.15, easeInOutCubic);
    const wbAlpha = clamp01(wbVis);
    oakBenchMat.uniforms.uDissolve.value = wbAlpha;
    steelFixtureMat.uniforms.uDissolve.value = wbAlpha;
    workshop.visible = wbAlpha > 0.02;

    // 4. Glowing Cyan Scanner Clip-Plane Wipe between Solid Shell & Fresnel X-Ray Shell!
    const openWipe = seg(t, 2.4, 1.5, easeInOutCubic);
    const closeWipe = seg(t, 28.1, 1.5, easeInOutCubic);
    const xrayAmount = clamp01(openWipe - closeWipe);
    const clipZ = lerp(3.5, -4.5, xrayAmount);

    for (const m of [amberShellMat, charcoalGripMat, darkTrimMat, ledGreenMat, ledWhiteMat]) {
      m.uniforms.uClipNormal.value.set(0, 0, 1);
      m.uniforms.uClipOffset.value = clipZ;
    }
    solidHousing.visible = xrayAmount < 0.995;

    xrayShellMat.uniforms.uClipNormal.value.set(0, 0, -1);
    xrayShellMat.uniforms.uClipOffset.value = -clipZ;
    xrayShellMat.uniforms.uOpacity.value = xrayAmount > 0.01 ? 1.0 : 0.0;
    xrayHousing.visible = xrayAmount > 0.01;

    // 5. Emissive commutator arc glow + deterministic voxel particles
    const isMotorActive =
      seg(t, 4.0, 0.5) * (1 - seg(t, 10.5, 0.6)) + seg(t, 24.0, 0.6) * (1 - seg(t, 29.0, 0.6));
    const sparkFlicker = 0.58 + 0.42 * Math.sin(t * 28.0);
    electricGlowMat.uniforms.uEmissiveIntensity.value = 0.35 + isMotorActive * 2.1 * sparkFlicker;
    sparkCore.scale.setScalar(0.65 + isMotorActive * 0.78 * sparkFlicker);

    electricParticles.update(t, (s, idx, time) => {
      if (isMotorActive < 0.05) return null;
      const life = (time * (0.9 * s.speed) + s.phase) % 1.0;
      const ang = s.u * Math.PI * 2 + life * 4.5;
      const rad = 0.32 + life * 0.72;
      return {
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        z: -2.42 + (s.v - 0.5) * 0.55 + life * 0.42,
        scale: (1 - life) * s.size * isMotorActive,
        colorHex: life < 0.4 ? "#FFFFFF" : "#5CE8FF",
        emissiveBoost: 1.55,
        visible: true,
      };
    });

    const bitSparkEnergy = (1 - seg(t, 2.2, 0.55)) + seg(t, 25.4, 0.8) * (1 - seg(t, 31.4, 0.4));
    sparkParticles.update(t, (s, idx, time) => {
      if (bitSparkEnergy < 0.05) return null;
      const life = (time * (1.85 * s.speed) + s.phase) % 1.0;
      const ang = s.u * Math.PI * 2;
      const spread = 0.22 + life * 2.3;
      return {
        x: Math.cos(ang) * spread * (0.65 + s.v * 0.65),
        y: Math.sin(ang) * spread - life * life * 1.5,
        z: 3.85 - life * 1.25 * (0.5 + s.w),
        rx: life * 5,
        ry: life * 4,
        scale: (1 - life) * s.size * 1.15 * clamp01(bitSparkEnergy),
        colorHex: life < 0.35 ? "#FFFEE6" : life < 0.7 ? "#FFD23F" : "#FF6A2B",
        emissiveBoost: 1.45,
        visible: true,
      };
    });

    // Floating studio dust motes (slow vertical drift for spatial atmosphere)
    ambientMotes.update(t, (s, idx, time) => {
      const drift = (s.phase + time * 0.04 * s.speed) % 1.0;
      return {
        x: (s.u - 0.5) * 9.0,
        y: lerp(-4.0, 3.2, drift),
        z: (s.v - 0.5) * 8.0,
        scale: s.size * 0.65 * Math.sin(Math.PI * drift),
        colorHex: "#5C78B8",
        visible: true,
      };
    });

    // Live 3D planet anchor tracking
    anchors.planetGear.set(Math.cos(thetaCarrier) * orbitR, Math.sin(thetaCarrier) * orbitR, 0.42);

    const flash = seg(t, 26.45, 0.06, easeOutCubic) * (1 - seg(t, 26.51, 0.22, easeOutCubic));

    return {
      bloomStrength: 0.78 + isMotorActive * 0.38 + clamp01(bitSparkEnergy) * 0.28,
      flashWhite: flash * 0.38,
      gridStrength: lerp(0.04, 0.14, xrayAmount),
      shadowFocus,
      anchors,
    };
  }

  return { scene, camera, updateAt };
}
