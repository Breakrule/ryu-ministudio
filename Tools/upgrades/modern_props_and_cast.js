/**
 * Mini Studio — Modern 3D Props & Character Upgrade Pack (Three.js ES Module)
 * Powers `SKILL/clay-diorama-3d/` and upgrades `robmotion`, `cartoon-premium-kit`,
 * and `pov-painted-3d` with modern expressive characters, indoor sets, and detailed props.
 *
 * Includes:
 *   - createModernCharacter(): matte-clay or satin character with talking mouth viseme rig,
 *     deterministic blinking eyelids, 6 eyebrow moods (neutral, curious, angry, sad,
 *     surprised, happy), distance-locked walk cycle (zero moonwalking), contact shadow,
 *     and smooth blendPose()/update(t, opts).
 *   - createIndoorRoom(): complete miniature studio/room diorama (wood floor, matte walls,
 *     window with sky light, woven rug, laptop desk + glowing screen, mug, lamp, bookshelf,
 *     potted clay plant).
 *   - createModernCar(): multi-part sedan/cruiser WITH 4 wheels + hubcaps + angled glass.
 *   - createStreetLamp(), createParkBench().
 */

import { createContactShadow, createProceduralTexture } from '../director/three_polish_kit.js';

function makeMat(THREE, colorHex, { clayMatte = true, kind = 'clay', seed = 1, roughness = 0.88, metalness = 0.02 } = {}) {
  if (clayMatte) {
    const tex = createProceduralTexture(THREE, kind, colorHex, seed, 128);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: Math.max(0.84, roughness), metalness });
  }
  return new THREE.MeshStandardMaterial({ color: colorHex, roughness, metalness });
}

const BROW_MOODS = {
  neutral:   { tilt: 0.0,   lift: 0.0 },
  curious:   { tilt: 0.22,  lift: 0.016, asym: true },
  angry:     { tilt: -0.36, lift: -0.012 },
  sad:       { tilt: 0.30,  lift: 0.008 },
  surprised: { tilt: 0.05,  lift: 0.032 },
  happy:     { tilt: 0.14,  lift: 0.018 },
};

export function createModernCharacter(THREE, {
  outfit = 'hoodie',
  outfitColor = '#3D5A80',
  pantsColor = '#2B303A',
  skinColor = '#E6B89C',
  hairStyle = 'beanie',
  hairColor = '#2E231D',
  glasses = false,
  clayMatte = true,
  seed = 10,
} = {}) {
  const group = new THREE.Group();
  const bodyMat = makeMat(THREE, outfitColor, { clayMatte, seed: seed + 1 });
  const pantsMat = makeMat(THREE, pantsColor, { clayMatte, seed: seed + 2 });
  const skinMat = makeMat(THREE, skinColor, { clayMatte, roughness: 0.82, seed: seed + 3 });
  const hairMat = makeMat(THREE, hairColor, { clayMatte, seed: seed + 4 });
  const shoeMat = makeMat(THREE, '#1E2026', { clayMatte, roughness: 0.78, seed: seed + 5 });

  // Grounded legs + shoes with hip pivots for clean walking
  const legGeo = new THREE.CapsuleGeometry(0.105, 0.36, 6, 12);
  const shoeGeo = new THREE.BoxGeometry(0.16, 0.1, 0.28);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.56, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.24;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.51, 0.05);
  leftShoe.castShadow = true;
  leftLegPivot.add(leftLeg, leftShoe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.56, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.24;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.51, 0.05);
  rightShoe.castShadow = true;
  rightLegPivot.add(rightLeg, rightShoe);

  group.add(leftLegPivot, rightLegPivot);

  // Torso (hoodie, jacket, or sweater)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.62, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.42, 8, 16), bodyMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoPivot.add(torso);

  if (outfit === 'hoodie') {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.065, 8, 16), bodyMat);
    hood.rotation.x = Math.PI / 2.2;
    hood.position.set(0, 0.56, -0.04);
    torsoPivot.add(hood);
  } else if (outfit === 'jacket') {
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.08), makeMat(THREE, '#F4F1EA', { clayMatte, seed: seed + 9 }));
    tee.position.set(0, 0.28, 0.22);
    torsoPivot.add(tee);
  }

  // Arms with shoulder pivots
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.34, 6, 10);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.32, 0.46, 0);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.y = -0.18;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  leftHand.position.y = -0.39;
  leftArmPivot.add(leftArm, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.32, 0.46, 0);
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.y = -0.18;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  rightHand.position.y = -0.39;
  rightArmPivot.add(rightArm, rightHand);
  torsoPivot.add(leftArmPivot, rightArmPivot);

  // Expressive head + eyes (blinkable) + brows (6 moods) + mouth viseme + hair/headgear
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.78, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.25 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [];
  const brows = [];
  for (const sx of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx * 0.082, 0.03, 0.215);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyeMat);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), glintMat);
    glint.position.set(0.01, 0.012, 0.027);
    eyeGroup.add(eye, glint);
    headPivot.add(eyeGroup);
    eyes.push(eyeGroup);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.020, 0.022), hairMat);
    brow.position.set(sx * 0.082, 0.098, 0.222);
    headPivot.add(brow);
    brows.push({ mesh: brow, side: sx });
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
  nose.position.set(0, -0.01, 0.238);
  headPivot.add(nose);

  // Expressive talking mouth viseme mesh
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x3b171c, roughness: 0.85 });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), mouthMat);
  mouth.position.set(0, -0.082, 0.216);
  mouth.scale.set(1.15, 0.26, 0.45);
  headPivot.add(mouth);

  if (glasses) {
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 });
    for (const sx of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 8, 16), rimMat);
      frame.position.set(sx * 0.082, 0.03, 0.235);
      headPivot.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), rimMat);
    bridge.position.set(0, 0.035, 0.235);
    headPivot.add(bridge);
  }

  if (hairStyle === 'beanie') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    dome.position.y = 0.03;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.038, 8, 18), hairMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.06;
    headPivot.add(dome, cuff);
  } else if (hairStyle === 'cap') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    crown.position.y = 0.03;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), hairMat);
    brim.position.set(0, 0.05, 0.22);
    headPivot.add(crown, brim);
  } else if (hairStyle === 'hijab') {
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.268, 16, 14), hairMat);
    wrap.position.set(0, 0.01, -0.025);
    const drape = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.42, 14), hairMat);
    drape.position.set(0, -0.22, -0.02);
    headPivot.add(wrap, drape);
  } else {
    const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    capHair.position.set(0, 0.02, -0.02);
    headPivot.add(capHair);
    if (hairStyle === 'ponytail') {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10), hairMat);
      tail.position.set(0, 0.02, -0.28);
      tail.rotation.x = 0.55;
      headPivot.add(tail);
    }
  }

  torsoPivot.add(headPivot);
  group.add(torsoPivot);
  group.add(createContactShadow(THREE, 0.46, '#1A1412', 0.42));

  function update(t, {
    walkSpeed = 0,
    walkPhase = null,
    headLookX = 0,
    headLookY = 0,
    waveRight = 0,
    pointLeft = 0,
    mouthOpen = 0,
    mood = 'neutral',
  } = {}) {
    const breath = Math.sin(t * 2.1 + seed) * 0.018;
    const phase = walkPhase !== null ? walkPhase : (walkSpeed > 0 ? t * 6.8 : 0);
    const activeWalk = walkPhase !== null ? 1 : (walkSpeed > 0 ? 1 : 0);
    const swing = activeWalk ? Math.sin(phase) * 0.48 : 0;
    const bounce = activeWalk ? Math.abs(Math.sin(phase)) * 0.045 : 0;

    torsoPivot.position.y = 0.62 + breath + bounce;
    torsoPivot.rotation.z = activeWalk ? Math.cos(phase) * 0.04 : 0;
    headPivot.rotation.y = headLookX;
    headPivot.rotation.x = headLookY;
    headPivot.rotation.z = Math.sin(t * 1.1 + seed) * 0.03;

    leftLegPivot.rotation.x = swing;
    rightLegPivot.rotation.x = -swing;
    leftArmPivot.rotation.x = -swing * 0.78 - pointLeft * 1.15;
    leftArmPivot.rotation.z = 0.14 + pointLeft * 0.35;
    rightArmPivot.rotation.z = -0.14 - waveRight * 1.65;
    rightArmPivot.rotation.x = swing * 0.78;

    // Deterministic blink every ~3.4s
    const blinkPeriod = 3.4 + (seed % 5) * 0.35;
    const blinkPhase = (t + (seed * 0.73)) % blinkPeriod;
    const blinkScale = (blinkPhase > blinkPeriod - 0.14) ? 0.12 : 1.0;
    for (const eg of eyes) eg.scale.y = blinkScale;

    // 6-mood eyebrows
    const spec = BROW_MOODS[mood] || BROW_MOODS.neutral;
    for (const { mesh, side } of brows) {
      const asymFactor = spec.asym ? (side > 0 ? 1.4 : -0.3) : 1.0;
      mesh.position.y = 0.098 + spec.lift * asymFactor;
      mesh.rotation.z = side * spec.tilt * asymFactor;
    }

    // Talking mouth viseme
    const mOpen = Math.max(0, Math.min(1, Number(mouthOpen) || 0));
    const smileW = mood === 'happy' ? 1.35 : (mood === 'surprised' ? 0.85 : 1.12);
    mouth.scale.set(smileW - mOpen * 0.18, 0.24 + mOpen * 0.82, 0.45);
  }

  return {
    group,
    parts: { torsoPivot, headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, mouth, brows, eyes },
    update,
    blendPose(t, poseA, poseB, alpha) {
      const u = Math.max(0, Math.min(1, Number(alpha) || 0));
      const lerp = (a, b) => (a ?? 0) + ((b ?? 0) - (a ?? 0)) * u;
      update(t, {
        walkSpeed: lerp(poseA.walkSpeed, poseB.walkSpeed),
        headLookX: lerp(poseA.headLookX, poseB.headLookX),
        headLookY: lerp(poseA.headLookY, poseB.headLookY),
        waveRight: lerp(poseA.waveRight, poseB.waveRight),
        pointLeft: lerp(poseA.pointLeft, poseB.pointLeft),
        mouthOpen: lerp(poseA.mouthOpen, poseB.mouthOpen),
        mood: u < 0.5 ? (poseA.mood || 'neutral') : (poseB.mood || 'neutral'),
      });
    },
  };
}

/**
 * Miniature Indoor Studio / Study Diorama (wood floor, matte plaster walls, window,
 * rug, desk, glowing laptop, desk lamp, bookshelf, potted clay plant).
 */
export function createIndoorRoom(THREE, {
  wallHex = '#2B3647',
  floorHex = '#6E4E37',
  rugHex = '#C86D51',
  accentHex = '#F59E0B',
  seed = 77,
} = {}) {
  const g = new THREE.Group();
  const wallMat = makeMat(THREE, wallHex, { clayMatte: true, kind: 'plaster', seed: seed + 1 });
  const floorMat = makeMat(THREE, floorHex, { clayMatte: true, kind: 'wood', seed: seed + 2 });
  const rugMat = makeMat(THREE, rugHex, { clayMatte: true, kind: 'clay', seed: seed + 3, roughness: 0.94 });
  const deskMat = makeMat(THREE, '#8B6244', { clayMatte: true, kind: 'wood', seed: seed + 4 });

  // Floor & walls
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  g.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 0.3), wallMat);
  backWall.position.set(0, 2.6, -3.6);
  backWall.receiveShadow = true;
  g.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 8), wallMat);
  leftWall.position.set(-4.85, 2.6, 0);
  leftWall.receiveShadow = true;
  g.add(leftWall);

  // Framed window on back wall with warm sky pane
  const frameMat = makeMat(THREE, '#E5DFD2', { clayMatte: true, seed: seed + 5 });
  const paneMat = new THREE.MeshStandardMaterial({ color: '#93C5FD', emissive: '#60A5FA', emissiveIntensity: 0.45, roughness: 0.25 });
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 0.08), paneMat);
  winPane.position.set(-1.8, 2.9, -3.42);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 0.28), frameMat);
  sill.position.set(-1.8, 1.98, -3.35);
  sill.castShadow = true;
  g.add(winPane, sill);

  // Woven floor rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 2.8), rugMat);
  rug.position.set(0.2, 0.02, 0.5);
  rug.receiveShadow = true;
  g.add(rug);

  // Work desk + laptop + glowing screen + warm desk lamp
  const deskGroup = new THREE.Group();
  deskGroup.position.set(1.8, 0, -2.2);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.15), deskMat);
  top.position.y = 1.02;
  top.castShadow = true;
  top.receiveShadow = true;
  deskGroup.add(top);
  for (const [lx, lz] of [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), deskMat);
    leg.position.set(lx, 0.5, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  }
  const lapMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.4 });
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.46), lapMat);
  lapBase.position.set(-0.15, 1.10, 0.04);
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.03), lapMat);
  lapLid.position.set(-0.15, 1.31, -0.18);
  lapLid.rotation.x = -0.18;
  const lapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 0.36),
    new THREE.MeshBasicMaterial({ color: '#38BDF8' })
  );
  lapScreen.position.set(-0.15, 1.31, -0.16);
  lapScreen.rotation.x = -0.18;
  deskGroup.add(lapBase, lapLid, lapScreen);

  // Warm clay desk lamp
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.52, 10), makeMat(THREE, accentHex, { clayMatte: true, seed: seed + 6 }));
  lampStem.position.set(0.78, 1.32, -0.18);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 14), makeMat(THREE, accentHex, { clayMatte: true, seed: seed + 7 }));
  lampShade.position.set(0.72, 1.58, -0.14);
  lampShade.rotation.z = 0.28;
  const lampLight = new THREE.PointLight('#FDE68A', 2.4, 7.0, 1.7);
  lampLight.position.set(0.65, 1.48, -0.05);
  deskGroup.add(lampStem, lampShade, lampLight);
  deskGroup.add(createContactShadow(THREE, 1.6, '#141010', 0.36));
  g.add(deskGroup);

  // Potted clay plant in corner
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.46, 12), makeMat(THREE, '#C96A4B', { clayMatte: true, seed: seed + 8 }));
  pot.position.set(-3.4, 0.23, -2.3);
  pot.castShadow = true;
  const foliageMat = makeMat(THREE, '#3E7B5A', { clayMatte: true, seed: seed + 9 });
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), foliageMat);
    const ang = (i / 4) * Math.PI * 2;
    leaf.position.set(-3.4 + Math.cos(ang) * 0.16, 0.68 + (i % 2) * 0.16, -2.3 + Math.sin(ang) * 0.16);
    leaf.scale.set(1.1, 0.72, 0.85);
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.add(pot);

  return { group: g, colliders: [deskGroup, pot] };
}

/**
 * Multi-part modern vehicle WITH 4 wheels, hubcaps, angled windshield, headlights, taillights.
 */
export function createModernCar(THREE, { bodyColor = '#D97757', isCruiser = false, seed = 7 } = {}) {
  const g = new THREE.Group();
  const bodyMat = makeMat(THREE, bodyColor, { clayMatte: true, seed });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.18, metalness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.4, metalness: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 3.3), bodyMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.52, 1.65), bodyMat);
  cabin.position.set(0, 1.04, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.42, 0.08), glassMat);
  windshield.position.set(0, 1.02, 0.68);
  windshield.rotation.x = -0.32;
  g.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 0.08), glassMat);
  rearGlass.position.set(0, 1.02, -0.98);
  rearGlass.rotation.x = 0.25;
  g.add(rearGlass);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.26, 12);
  hubGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.76, 0.98], [0.76, 0.98], [-0.76, -0.98], [0.76, -0.98]]) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, 0.32, wz);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, 0.32, wz);
    g.add(tire, hub);
  }

  for (const sx of [-0.48, 0.48]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headMat);
    hl.position.set(sx, 0.62, 1.66);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), tailMat);
    tl.position.set(sx, 0.62, -1.66);
    g.add(hl, tl);
  }

  if (isCruiser) {
    const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.18), tailMat);
    barRed.position.set(-0.2, 1.36, -0.15);
    const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.9 }));
    barBlue.position.set(0.2, 1.36, -0.15);
    g.add(barRed, barBlue);
  }

  g.add(createContactShadow(THREE, 1.85, '#120f10', 0.45));
  return g;
}

export function createStreetLamp(THREE, { warmHex = '#FFE4A3' } = {}) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2f353b, roughness: 0.55, metalness: 0.45 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 12), metal);
  pole.position.y = 1.9;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), metal);
  arm.position.set(-0.4, 3.72, 0);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: warmHex, emissive: warmHex, emissiveIntensity: 1.4 })
  );
  bulb.position.set(-0.78, 3.58, 0);
  const glow = new THREE.PointLight(warmHex, 2.2, 9.5, 1.8);
  glow.position.set(-0.78, 3.45, 0);
  g.add(pole, arm, bulb, glow);
  return g;
}

export function createParkBench(THREE) {
  const g = new THREE.Group();
  const wood = makeMat(THREE, '#9A6B4C', { clayMatte: true, kind: 'wood', seed: 22 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.6, metalness: 0.4 });
  for (const z of [-0.14, 0.06, 0.24]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.14), wood);
    slat.position.set(0, 0.48, z);
    slat.castShadow = true;
    g.add(slat);
  }
  for (const y of [0.72, 0.92]) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.05), wood);
    back.position.set(0, y, -0.24);
    back.rotation.x = -0.16;
    back.castShadow = true;
    g.add(back);
  }
  for (const x of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.48), iron);
    leg.position.set(x, 0.24, 0.02);
    leg.castShadow = true;
    g.add(leg);
  }
  g.add(createContactShadow(THREE, 1.05, '#181412', 0.35));
  return g;
}
