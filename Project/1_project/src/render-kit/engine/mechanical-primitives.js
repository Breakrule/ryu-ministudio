/**
 * Engineering Pixel — Procedural 3D Mechanical Geometry Primitives (v2)
 *
 * High-craft parametric 3D engineering parts built for crisp cel-shaded,
 * shadow-mapped, 1-vpx Sobel + bevel-highlight readability:
 *   - External toothed spur gears (createGearGeometry)
 *   - Internal-toothed cutaway planetary ring gears (createRingGearGeometry)
 *   - Helical coil springs (createCoilSpringGeometry)
 *   - Curved stator magnet arcs (createArcSegmentGeometry)
 *   - Cutaway ball-bearing race assembly (createBallBearingGroup)
 *   - Sculpted chamfered pistol grip & battery housing (createSculptedGripGeometry)
 *   - Slider-crank kinematic solver (solveSliderCrank)
 */

import * as THREE from "./three.module.min.js";

/**
 * Create a crisp chamfered extruded 3D spur gear centered on the Z-axis.
 */
export function createGearGeometry(teeth, pitchRadius, thickness, opts = {}) {
  const addendum = opts.addendum ?? (pitchRadius * 1.05) / teeth;
  const dedendum = opts.dedendum ?? (pitchRadius * 1.15) / teeth;
  const outerR = pitchRadius + addendum;
  const rootR = Math.max(0.15, pitchRadius - dedendum);
  const boreR = opts.boreRadius ?? rootR * 0.34;

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.68;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  if (boreR > 0.02) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  if (opts.spokes && rootR > 0.55) {
    const nSpokes = opts.spokes;
    const holeDist = (rootR + boreR) * 0.52;
    const holeR = Math.min((rootR - boreR) * 0.26, ((Math.PI * holeDist) / nSpokes) * 0.44);
    for (let s = 0; s < nSpokes; s++) {
      const ang = (s / nSpokes) * Math.PI * 2;
      const h = new THREE.Path();
      h.absarc(Math.cos(ang) * holeDist, Math.sin(ang) * holeDist, holeR, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: opts.bevel ?? true,
    bevelThickness: Math.min(0.032, thickness * 0.11),
    bevelSize: Math.min(0.025, addendum * 0.16),
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

/**
 * Create an internal-toothed planetary ring gear (optionally cutaway by arcRatio < 1).
 */
export function createRingGearGeometry(teeth, innerPitchR, outerR, thickness, opts = {}) {
  const addendum = opts.addendum ?? (innerPitchR * 0.95) / teeth;
  const dedendum = opts.dedendum ?? (innerPitchR * 1.1) / teeth;
  const tipR = innerPitchR - addendum;
  const rootR = innerPitchR + dedendum;
  const arcRatio = opts.arcRatio ?? 1.0;

  const shape = new THREE.Shape();
  const totalTeeth = Math.max(4, Math.floor(teeth * arcRatio));
  const step = (Math.PI * 2) / teeth;
  const startAngle = opts.startAngle ?? 0;

  const endAngle = startAngle + totalTeeth * step;
  const outerSegs = Math.max(18, totalTeeth * 2);
  for (let i = 0; i <= outerSegs; i++) {
    const a = startAngle + (i / outerSegs) * (endAngle - startAngle);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  for (let i = totalTeeth - 1; i >= 0; i--) {
    const a0 = startAngle + i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.68;

    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Create a smooth helical 3D coil spring centered along the Z-axis.
 */
export function createCoilSpringGeometry(turns = 5, coilRadius = 0.85, wireRadius = 0.085, length = 1.6, segs = 150) {
  class HelixCurve extends THREE.Curve {
    getPoint(t) {
      const ang = t * Math.PI * 2 * turns;
      const z = (t - 0.5) * length;
      return new THREE.Vector3(Math.cos(ang) * coilRadius, Math.sin(ang) * coilRadius, z);
    }
  }
  return new THREE.TubeGeometry(new HelixCurve(), segs, wireRadius, 10, false);
}

/**
 * Create a chamfered curved arc segment (DC motor stator magnets, brake shoes, bearing races).
 */
export function createArcSegmentGeometry(innerR, outerR, startAngle, endAngle, depth, segs = 24) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = startAngle + (i / segs) * (endAngle - startAngle);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = startAngle + (i / segs) * (endAngle - startAngle);
    shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Create a precision cutaway ball-bearing assembly with visible orbiting steel balls.
 */
export function createBallBearingGroup(innerR, outerR, width, ballCount, raceMat, ballMat) {
  const group = new THREE.Group();
  const midR = (innerR + outerR) * 0.5;
  const ballR = (outerR - innerR) * 0.31;

  // Inner race + cutaway outer race (75% arc exposing rolling balls!)
  const innerRace = new THREE.Mesh(
    createArcSegmentGeometry(innerR, midR - ballR * 0.55, 0, Math.PI * 1.999, width, 24),
    raceMat
  );
  group.add(innerRace);

  const outerRace = new THREE.Mesh(
    createArcSegmentGeometry(midR + ballR * 0.55, outerR, Math.PI * 0.32, Math.PI * 1.88, width, 20),
    raceMat
  );
  group.add(outerRace);

  const ballsGroup = new THREE.Group();
  const ballGeo = new THREE.SphereGeometry(ballR, 10, 8);
  for (let i = 0; i < ballCount; i++) {
    const a = (i / ballCount) * Math.PI * 2;
    const b = new THREE.Mesh(ballGeo, ballMat);
    b.position.set(Math.cos(a) * midR, Math.sin(a) * midR, 0);
    ballsGroup.add(b);
  }
  group.add(ballsGroup);

  return { group, ballsGroup };
}

/**
 * Create a sculpted chamfered profile box (rounded industrial battery pack / grip contour).
 */
export function createChamferedProfileGeometry(points2D, depth, bevel = 0.09) {
  const shape = new THREE.Shape();
  points2D.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Exact slider-crank trigonometry for 2-stroke / 4-stroke / radial engine explainers.
 */
export function solveSliderCrank(thetaRad, crankRadius, rodLength) {
  const crankX = Math.sin(thetaRad) * crankRadius;
  const crankY = Math.cos(thetaRad) * crankRadius;
  const rodCos = Math.sqrt(Math.max(0.0001, rodLength * rodLength - crankX * crankX));
  const pistonY = crankY + rodCos;
  const rodAngle = Math.atan2(crankX, rodCos);
  return { crankX, crankY, pistonY, rodAngle };
}
