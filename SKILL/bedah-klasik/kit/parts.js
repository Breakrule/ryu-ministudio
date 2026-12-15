// Reusable mechanical parts built on a kit from makeKit(). Each returns a mesh or group, origin at
// its natural pivot, so a model only has to place and animate it. Sizes are in scene units
// (pick one unit, e.g. 1 = 10 cm, and keep it for the whole object so proportions stay real).
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/+esm";

// Coil spring along +Y from y=0 to y=length. Rebuild with a new length to compress it.
export function spring(K, { radius = 0.2, wire = 0.025, turns = 8, length = 1, color = 0x9aa1ab, parent } = {}) {
  const pts = [];
  const n = turns * 24;
  for (let i = 0; i <= n; i++) {
    const a = (i / 24) * Math.PI * 2;
    pts.push([Math.cos(a) * radius, (i / n) * length, Math.sin(a) * radius]);
  }
  return K.part(K.tube(pts, wire, { segments: n }), color, { edges: false, hull: true, lineW: 2.6, parent });
}

// Spur gear lying in the XY plane, axle along Z. teeth, outer radius r, thickness depth.
export function gear(K, { teeth = 16, r = 0.5, depth = 0.12, toothDepth = 0.08, hole = 0.08, color = 0xf2f2ef, parent } = {}) {
  const outline = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const ri = r - toothDepth;
    outline.push([Math.cos(a) * ri, Math.sin(a) * ri]);
    outline.push([Math.cos(a + step * 0.15) * r, Math.sin(a + step * 0.15) * r]);
    outline.push([Math.cos(a + step * 0.5) * r, Math.sin(a + step * 0.5) * r]);
    outline.push([Math.cos(a + step * 0.65) * ri, Math.sin(a + step * 0.65) * ri]);
  }
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  if (hole > 0) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); shape.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return K.part(g, color, { edgeAngle: 40, parent });
}

// Hex nut / bolt head, axis along Y.
export function hexNut(K, { r = 0.08, h = 0.05, color = 0x8c96a2, parent, pos } = {}) {
  return K.part(K.cyl(r, r, h, 6), color, { pos, edgeAngle: 20, parent, lineW: 2.6 });
}

// Cross-head screw head (dome + slot cross), axis along Y.
export function screw(K, { r = 0.05, color = 0x9aa1ab, parent, pos = [0, 0, 0] } = {}) {
  const g = K.group(pos, parent);
  K.part(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), color, { parent: g, edges: false, hull: true, lineW: 2.2 });
  K.part(K.box(r * 1.4, r * 0.18, r * 0.22), 0x3b3f47, { parent: g, pos: [0, r * 0.9, 0], edges: false });
  K.part(K.box(r * 0.22, r * 0.18, r * 1.4), 0x3b3f47, { parent: g, pos: [0, r * 0.9, 0], edges: false });
  return g;
}

// Two-pole magnet block (red/blue halves along X).
export function magnet(K, { w = 0.4, h = 0.3, d = 0.3, parent, pos = [0, 0, 0] } = {}) {
  const g = K.group(pos, parent);
  K.part(K.box(w / 2, h, d), K.KODE.panas, { parent: g, pos: [-w / 4, 0, 0] });
  K.part(K.box(w / 2, h, d), K.KODE.magnet, { parent: g, pos: [w / 4, 0, 0] });
  return g;
}

// Straight pipe between two points.
export function pipe(K, from, to, { r = 0.07, color = 0xb8bdc6, parent } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const m = K.part(K.cyl(r, r, len, 28), color, { hull: true, parent, edges: false });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

// Hinge: returns a group at the pivot; add the swinging part to it and set rotation on one axis.
export function hinge(K, pos, { axis = "x", parent } = {}) {
  const g = K.group(pos, parent);
  g.userData.axis = axis;
  g.swing = (rad) => { g.rotation[axis] = rad; };
  return g;
}

// Force/flow arrow from `from` toward `dir` with length `len`. Scale it per frame for magnitude.
export function arrow(K, { color = 0x2f6fe4, len = 1, r = 0.05, head = 0.16, parent, pos = [0, 0, 0], dir = [0, 1, 0] } = {}) {
  const g = K.group(pos, parent);
  const inner = K.group([0, 0, 0], g);
  K.part(K.cyl(r, r, len - head, 14), color, { pos: [0, (len - head) / 2, 0], parent: inner, edges: false, hull: true, lineW: 2.4 });
  K.part(new THREE.ConeGeometry(r * 2.6, head, 18), color, { pos: [0, len - head / 2, 0], parent: inner, edges: false, hull: true, lineW: 2.4 });
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return g;
}

// A turned part (profile [[r, y], ...] as a CLOSED outline, spun around Y) split along the z=0 plane:
// `back` (z<0) stays, with flat section caps in the colour `cutColor`; `front` (z>0) is the half
// you fade or slide away for the cutaway. Returns { group, back, front }.
export function latheSection(K, profile, color, { cutColor = null, segments = 48, parent, pos = [0, 0, 0], edgeAngle = 40 } = {}) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const group = K.group(pos, parent);
  const back = K.group([0, 0, 0], group), front = K.group([0, 0, 0], group);
  const half = Math.max(8, Math.round(segments / 2));
  // lathe angle phi: x = r sin(phi), z = r cos(phi); back half is phi in [pi/2, 3pi/2]
  K.part(new THREE.LatheGeometry(pts, half, Math.PI / 2, Math.PI), color, { parent: back, hull: false, edgeAngle });
  K.part(new THREE.LatheGeometry(pts, half, -Math.PI / 2, Math.PI), color, { parent: front, hull: false, edgeAngle, mat: K.mat(color, { transparent: true }) });
  const capMat = K.mat(cutColor ?? color, { side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const shape = new THREE.Shape(profile.map(([r, y]) => new THREE.Vector2(s * r, y)));
    K.part(new THREE.ShapeGeometry(shape), 0, { parent: back, mat: capMat, edgeAngle: 10, lineW: 2.6 });
  }
  return { group, back, front };
}

// Half of a flat ring (thread, rib, o-ring) for sectioned parts: which = "back" (z<0) or "front".
export function halfRing(K, r, tube, color, y, { which = "back", parent } = {}) {
  const m = K.part(new THREE.TorusGeometry(r, tube, 8, 24, Math.PI), color, { parent, edges: false, hull: true, lineW: 2 });
  m.position.y = y;
  m.rotation.x = which === "back" ? -Math.PI / 2 : Math.PI / 2;
  return m;
}
