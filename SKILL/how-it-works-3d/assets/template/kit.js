// Modelling and material kit. Everything is generated in code and seeded.
import * as THREE from './lib/three.module.js';
import { rng } from './render.js';
export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// painted wear: speckle, streaks and scratches, multiplied over the base colour
export const wear = (seed, n = 500) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const k = seed * 1000 + i * 7; g.fillStyle = `rgba(20,14,40,${0.05 + rng(k) * 0.16})`;
    g.fillRect(rng(k + 1) * w, rng(k + 2) * h, 1 + rng(k + 3) * 2, 2 + rng(k + 4) ** 3 * 26); }
  for (let i = 0; i < 40; i++) { const k = seed * 999 + i * 13; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath();
    const x = rng(k) * w, y = rng(k + 1) * h; g.moveTo(x, y); g.lineTo(x + rng(k + 2) * 30 - 15, y + rng(k + 3) * 8); g.stroke(); }
});
const W1 = wear(1), W2 = wear(2, 900);
export const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, map: W1, roughness: 0.42, metalness: 0.15, envMapIntensity: 0.8, ...o });
export const metal = (color, o = {}) => new THREE.MeshStandardMaterial({ color, map: W1, roughness: 0.34, metalness: 0.85, envMapIntensity: 1.15, ...o });
export const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, map: W2, roughness: 0.9, ...o });
export const glow = (color, k = 2.5) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k });
export function mesh(geo, mat, parent, pos = [0, 0, 0], { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m;
}
// lathe profile [[radius, y], ...] gives chamfered, machined parts
export const lathe = (pts, seg = 48, a0 = 0, len = Math.PI * 2) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg, a0, len);
export const puck = (r, h, b = 0.05, seg = 40) => lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], seg);
export const tube = (ri, ro, h, b = 0.04, seg = 48, a0 = 0, len = Math.PI * 2) =>
  lathe([[ri, -h / 2], [ro - b, -h / 2], [ro, -h / 2 + b], [ro, h / 2 - b], [ro - b, h / 2], [ri, h / 2], [ri, -h / 2]], seg, a0, len);
export function slab(w, h, d, b = 0.05) {   // bevelled box
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 2 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
export const spring = (r, h, turns, th) => new THREE.TubeGeometry(new (class extends THREE.Curve {
  getPoint(t, v = new THREE.Vector3()) { const a = t * turns * Math.PI * 2; return v.set(Math.cos(a) * r, (t - 0.5) * h, Math.sin(a) * r); }
})(), turns * 24, th, 6);
export function bolt(parent, pos, r, mat, axis = 'y') {
  const g = new THREE.Group(); g.position.set(...pos); if (axis === 'z') g.rotation.x = Math.PI / 2; parent.add(g);
  mesh(puck(r * 1.45, r * 0.35, r * 0.1, 20), mat, g);
  mesh(new THREE.CylinderGeometry(r, r, r * 0.9, 6), mat, g, [0, r * 0.55, 0]); return g;
}
// small studio of coloured panels so metals have something to reflect
export function studioEnv(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#0a0d1e');
  const panel = (c, k, pos, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffd9a8', 5, [-6, 5, 4], 4, 6); panel('#5fd8e8', 2.5, [7, 2, -4], 2, 8); panel('#8a7bff', 1, [5, -3, 6], 6, 2); panel('#ffffff', 2, [0, 8, 0], 5, 5);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.04).texture;
}
