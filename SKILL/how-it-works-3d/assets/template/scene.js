// TOPIC FILE (demo: piston air pump). buildScene(renderer) -> { scene, anchors, update(state) }
import * as THREE from './lib/three.module.js';
import { rng, clamp } from './render.js';
import { canvasTex, paint, metal, matte, glow, mesh, puck, tube, slab, spring, bolt, studioEnv } from './kit.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

export function buildScene(renderer) {
  const scene = new THREE.Scene(); scene.environment = studioEnv(renderer);
  const anchors = {}, anchor = (n, p, pos) => { const o = new THREE.Object3D(); o.position.set(...pos); p.add(o); anchors[n] = o; };
  const M = { body: paint('#e2531f'), band: paint('#f2b134'), steel: metal('#aab4cc'), dark: metal('#3b4263', { roughness: 0.45 }),
    chrome: metal('#e6ecf7', { roughness: 0.2 }), brass: metal('#d9a441'), rubber: matte('#15141f'), cut: paint('#ffd9a0', { roughness: 0.7, metalness: 0 }),
    bore: metal('#56618f', { roughness: 0.55, side: THREE.DoubleSide }), teal: paint('#1f7d80'), inValve: glow('#2fe6d6', 0.7), outValve: glow('#ff5c8a', 0.7) };

  /* lights: warm key with soft shadows, cool fill, teal back rim */
  const hemi = new THREE.HemisphereLight('#7f8fe0', '#2a1830', 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffd2a0', 2.9); key.position.set(-6, 8, 7); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7, near: 1, far: 30 });
  key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#48e0e8', 2.2); rim.position.set(6, 3, -6); scene.add(rim);
  const chamber = new THREE.PointLight('#ff8a3d', 0, 5, 1.6); chamber.position.set(0, 1.5, 0.9); scene.add(chamber);

  const root = new THREE.Group(); scene.add(root);
  /* cylinder: back half stays, front half swings off. Cut faces are cream. */
  mesh(tube(0.94, 1.08, 2.7, 0.03, 40, PI / 2, PI), M.bore, root, [0, 0.9, 0], { cast: false });
  const front = new THREE.Group(); front.position.y = 0.9; root.add(front);
  mesh(tube(0.95, 1.09, 2.7, 0.03, 40, -PI / 2, PI), M.body, front);
  for (const y of [-1.05, 1.05]) mesh(tube(1.08, 1.17, 0.2, 0.04, 40, -PI / 2, PI), M.band, front, [0, y, 0]);
  for (const a of [-1.1, -0.4, 0.4, 1.1]) for (const y of [-1.05, 1.05]) bolt(front, [Math.sin(a) * 1.18, y, Math.cos(a) * 1.18], 0.055, M.chrome, 'z').rotation.set(PI / 2, 0, -a);
  const plate = canvasTex(256, 96, (g) => { g.fillStyle = '#1b1830'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#ffd9a0'; g.lineWidth = 4; g.strokeRect(6, 6, 244, 84);
    g.fillStyle = '#ffd9a0'; g.textAlign = 'center'; g.font = '700 34px sans-serif'; g.fillText('DEPTH LAB', 128, 44); g.font = '22px sans-serif'; g.fillText('MODEL AP-1', 128, 74); });
  mesh(new THREE.CylinderGeometry(1.105, 1.105, 0.46, 24, 1, true, -0.42, 0.84), paint('#ffffff', { map: plate }), front, [0, 0.1, 0]);
  for (const x of [-1.015, 1.015]) mesh(slab(0.15, 2.7, 0.06, 0.015), M.cut, root, [x, 0.9, 0.01]);
  for (let i = 0; i < 9; i++) mesh(tube(1.08, i % 2 ? 1.36 : 1.3, 0.085, 0.03, 40, PI / 2, PI), M.steel, root, [0, 0.05 + i * 0.22, 0]);
  for (const x of [-1.2, 1.2]) for (let i = 0; i < 9; i++) mesh(slab(0.22, 0.085, 0.07, 0.02), M.cut, root, [x, 0.05 + i * 0.22, 0]);
  /* head with ports, fittings and bolts */
  mesh(puck(1.34, 0.36, 0.09), M.dark, root, [0, 2.43, 0]);
  for (let i = 0; i < 10; i++) bolt(root, [Math.cos(i / 10 * PI * 2) * 1.17, 2.62, Math.sin(i / 10 * PI * 2) * 1.17], 0.07, M.chrome);
  for (const [x, col] of [[-0.52, '#1fb8ae'], [0.52, '#c93a68']]) {
    mesh(puck(0.27, 0.2, 0.04), M.brass, root, [x, 2.7, 0]); mesh(puck(0.18, 0.7, 0.03), M.steel, root, [x, 3.0, 0]);
    mesh(puck(0.24, 0.16, 0.04), M.brass, root, [x, 3.3, 0]); mesh(puck(0.2, 0.12, 0.03), paint(col), root, [x, 3.45, 0]);
  }
  /* reed valves with return springs */
  const mkValve = (x, mat) => { const v = new THREE.Group(); root.add(v); v.position.set(x, 2.18, 0.15);
    mesh(puck(0.27, 0.07, 0.02), M.chrome, v); mesh(new THREE.TorusGeometry(0.25, 0.028, 8, 32), mat, v).rotation.x = PI / 2;
    const s = mesh(spring(0.09, 1, 5, 0.018), M.brass, root, [x, 2.25, 0.15]); return { v, s }; };
  const vIn = mkValve(-0.52, M.inValve), vOut = mkValve(0.52, M.outValve);
  anchor('intake', vIn.v, [0, 0, 0.3]); anchor('outlet', vOut.v, [0, 0, 0.3]);
  /* pressure gauge */
  const dial = canvasTex(256, 256, (g) => { g.fillStyle = '#f7ecd6'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#1b1830';
    for (let i = 0; i <= 24; i++) { const a = PI * 0.75 + i / 24 * PI * 1.5; g.lineWidth = i % 4 ? 2 : 6; g.strokeStyle = i > 18 ? '#d33' : '#1b1830'; g.beginPath(); g.moveTo(Math.cos(a) * 92, Math.sin(a) * 92); g.lineTo(Math.cos(a) * 114, Math.sin(a) * 114); g.stroke(); }
    g.fillStyle = '#1b1830'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.fillText('PSI', 0, 62); });
  const gauge = new THREE.Group(); gauge.position.set(1.28, 1.95, 0.8); root.add(gauge);
  mesh(puck(0.46, 0.22, 0.05), M.brass, gauge).rotation.x = PI / 2;
  mesh(new THREE.CircleGeometry(0.39, 40), paint('#ffffff', { map: dial, metalness: 0, roughness: 0.35 }), gauge, [0, 0, 0.115]);
  const needle = new THREE.Group(); needle.position.z = 0.14; gauge.add(needle);
  mesh(slab(0.035, 0.34, 0.02, 0.005), paint('#d8321f'), needle, [0, 0.13, 0]); mesh(puck(0.05, 0.07, 0.01), M.dark, needle).rotation.x = PI / 2;
  /* piston with rings, wrist pin, rod */
  const piston = new THREE.Group(); root.add(piston);
  mesh(puck(0.925, 0.62, 0.07), M.chrome, piston);
  for (const y of [0.17, 0.02]) mesh(new THREE.TorusGeometry(0.928, 0.03, 8, 56), M.rubber, piston, [0, y, 0]).rotation.x = PI / 2;
  mesh(puck(0.2, 0.3, 0.04), M.brass, piston, [0, -0.2, 0.85]).rotation.x = PI / 2;
  anchor('piston', piston, [0.6, 0, 0.93]);
  const rod = new THREE.Group(); root.add(rod);
  mesh(slab(0.24, 1, 0.14, 0.04), M.band, rod); mesh(slab(0.09, 0.8, 0.18, 0.02), M.dark, rod);
  const ends = [0, 1].map(() => { const g = new THREE.Group(); root.add(g); mesh(tube(0.11, 0.25, 0.2, 0.04, 28), M.band, g).rotation.x = PI / 2; bolt(g, [0, 0, 0.12], 0.075, M.chrome, 'z'); return g; });
  /* crank: spoked flywheel with counterweight */
  const crank = new THREE.Group(); crank.position.set(0, -1.75, 0.3); root.add(crank);
  mesh(tube(0.78, 1.0, 0.3, 0.07), M.dark, crank).rotation.x = PI / 2;
  mesh(new THREE.TorusGeometry(0.89, 0.022, 8, 64), M.brass, crank, [0, 0, 0.165]);
  for (let i = 0; i < 6; i++) mesh(slab(0.13, 1.6, 0.14, 0.03), M.steel, crank).rotation.z = i * PI / 6;
  mesh(puck(0.3, 0.46, 0.07), M.chrome, crank).rotation.x = PI / 2;
  const cw = new THREE.Shape(); cw.absarc(0, 0, 0.76, PI * 1.18, PI * 1.82, false); cw.absarc(0, 0, 0.28, PI * 1.82, PI * 1.18, true);
  mesh(new THREE.ExtrudeGeometry(cw, { depth: 0.14, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), M.body, crank, [0, 0, 0.1]);
  anchor('crank', crank, [-0.6, -0.55, 0.3]);
  /* stand and base */
  for (const x of [-1.25, 1.25]) { mesh(slab(0.28, 1.75, 0.5, 0.06), M.teal, root, [x, -2.1, -0.2]); bolt(root, [x, -1.75, 0.08], 0.09, M.chrome, 'z'); }
  mesh(slab(2.6, 0.2, 0.2), M.teal, root, [0, -1.75, -0.35]);
  mesh(slab(3.7, 0.38, 2.2, 0.1), M.teal, root, [0, -3.05, 0]);
  for (const x of [-1.6, 1.6]) for (const z of [-0.8, 0.8]) bolt(root, [x, -2.83, z], 0.1, M.chrome);

  /* HOOK WORLD: workshop with near, middle and far layers */
  const set = new THREE.Group(); scene.add(set);
  const wood = canvasTex(512, 512, (g) => { for (let p = 0; p < 6; p++) { g.fillStyle = ['#9a5f36', '#a86b3c', '#8c5531'][p % 3]; g.fillRect(p * 86, 0, 84, 512);
    g.strokeStyle = 'rgba(45,18,10,.5)'; for (let i = 0; i < 16; i++) { const x = p * 86 + rng(p * 50 + i) * 82; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 9, 170, x - 9, 340, x + 3, 512); g.stroke(); } } }, { repeat: [3, 2] });
  mesh(slab(22, 0.5, 11, 0.1), matte('#ffffff', { map: wood, roughness: 0.6 }), set, [0, -3.5, -0.5]);
  const brick = canvasTex(512, 512, (g) => { g.fillStyle = '#24324a'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
    const k = y * 20 + x; g.fillStyle = `hsl(${188 + rng(k) * 20} 38% ${25 + rng(k + 3) * 14}%)`; g.fillRect(x * 68 + (y % 2) * 34, y * 32, 64, 28); } }, { repeat: [3, 3] });
  mesh(new THREE.PlaneGeometry(34, 30), matte('#ffffff', { map: brick }), set, [0, 6, -7], { cast: false });
  mesh(new THREE.PlaneGeometry(3.6, 4.6), glow('#ff9a52', 0.9), set, [-4.6, 4.2, -6.9]);
  for (const [w, h, x, y] of [[3.9, 0.22, 0, 2.3], [3.9, 0.22, 0, -2.3], [3.9, 0.16, 0, 0], [0.22, 4.6, -1.85, 0], [0.22, 4.6, 1.85, 0], [0.16, 4.6, 0, 0]])
    mesh(slab(w, h, 0.2), matte('#2a1c22'), set, [-4.6 + x, 4.2 + y, -6.75]);
  mesh(slab(5, 0.22, 1.2), matte('#8a5332'), set, [3.6, 3.3, -6]);
  ['#c8452c', '#e0a53a', '#3f6fb5', '#8a4fa0', '#d9d2c0'].forEach((c, i) => { const h = 0.8 + rng(i) * 0.7; mesh(puck(0.34, h, 0.1), paint(c), set, [1.7 + i * 0.92, 3.4 + h / 2, -6]); mesh(puck(0.2, 0.18), M.steel, set, [1.7 + i * 0.92, 3.5 + h, -6]); });
  const tyre = new THREE.Group(); tyre.position.set(3.7, -1.2, -3.4); tyre.rotation.y = -0.35; set.add(tyre);
  mesh(new THREE.TorusGeometry(1.95, 0.36, 18, 64), M.rubber, tyre);
  for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; mesh(slab(0.09, 0.22, 0.66, 0.02), M.rubber, tyre, [Math.cos(a) * 2.27, Math.sin(a) * 2.27, 0]).rotation.z = a - PI / 2; }
  mesh(new THREE.TorusGeometry(1.5, 0.09, 10, 64), M.chrome, tyre);
  for (let i = 0; i < 12; i++) mesh(puck(0.02, 2.95, 0.005, 6), M.chrome, tyre).rotation.z = i * PI / 12;
  mesh(puck(0.22, 0.4), M.steel, tyre).rotation.x = PI / 2;
  const hose = new THREE.CatmullRomCurve3([V(0.52, 3.5, 0), V(1.3, 4.3, -0.4), V(3, 3.3, -1.6), V(3.9, 1, -2.8), V(3.7, 0.4, -3.1)]);
  mesh(new THREE.TubeGeometry(hose, 80, 0.13, 12), M.rubber, set);
  const lamp = new THREE.Group(); lamp.position.set(-2.6, 5.4, -1.8); lamp.rotation.z = 0.35; set.add(lamp);
  mesh(new THREE.ConeGeometry(0.85, 0.8, 32, 1, true), paint('#1f7d80', { side: THREE.DoubleSide }), lamp);
  mesh(new THREE.SphereGeometry(0.24, 16, 12), glow('#ffd9a0', 4), lamp, [0, -0.3, 0], { cast: false });
  const bulb = new THREE.PointLight('#ffb866', 22, 14, 1.8); bulb.position.set(-2.4, 4.8, -1.4); set.add(bulb);
  // near layer, out of focus: frames the shot and sells depth
  const wrench = new THREE.Group(); wrench.position.set(-2.4, -3.0, 4.2); wrench.rotation.set(-PI / 2, 0, -0.7); set.add(wrench);
  mesh(slab(0.34, 2.4, 0.14, 0.05), M.steel, wrench);
  for (const y of [-1.35, 1.35]) mesh(new THREE.TorusGeometry(0.33, 0.14, 8, 24, PI * 1.55), M.steel, wrench, [0, y, 0]).rotation.z = y > 0 ? -0.7 : 2.45;
  for (let i = 0; i < 9; i++) bolt(set, [1.9 + rng(i) * 1.5, -3.14, 1.8 + rng(i + 9) * 2], 0.09 + rng(i + 2) * 0.05, M.brass);

  /* INSIDE WORLD: dark hall with floor grid and huge ghost gears for distance */
  const hall = new THREE.Group(); scene.add(hall);
  const grid = canvasTex(512, 512, (g) => { g.fillStyle = '#080b1a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#2a6f8c'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
    g.fillStyle = '#4fd0e0'; g.fillRect(0, 0, 10, 10); }, { repeat: [22, 22] });
  mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: grid, roughness: 0.35, metalness: 0.4 }), hall, [0, -3.3, -8]).rotation.x = -PI / 2;
  const gear = (R, teeth) => { const s = new THREE.Shape(); for (let i = 0; i <= teeth * 4; i++) { const a = i / (teeth * 4) * PI * 2, rr = (i % 4 < 2) ? R : R * 0.87; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
    const h = new THREE.Path(); h.absarc(0, 0, R * 0.55, 0, PI * 2, true); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }); };
  const gears = [[-6, 3, -16, 4, 22, 1], [5.5, -0.5, -19, 5, 28, -0.75], [3, 8, -22, 3.5, 18, 1.2]].map(([x, y, z, R, n, s]) => ({ m: mesh(gear(R, n), metal('#1b2448', { roughness: 0.6 }), hall, [x, y, z], { cast: false }), s }));

  /* air: glowing motes. Path is a pure function of phase. */
  const N = 170, gas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.033, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  gas.frustumCulled = false; root.add(gas);
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 0), new THREE.MeshBasicMaterial({ color: '#6a78b8' }), 260); dust.frustumCulled = false; scene.add(dust);
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb65c').multiplyScalar(3) }), 40); sparks.frustumCulled = false; root.add(sparks);
  const o = new THREE.Object3D(), col = new THREE.Color(), cold = new THREE.Color('#35e9ff'), hot = new THREE.Color('#ff7a1a');
  anchor('air', root, [0, 1.5, 0.6]);

  function update({ t, phase, cut, duration }) {
    const a = phase * PI * 2, r = 0.55, L = 1.75, px = -r * Math.sin(a), pinY = -1.75 + r * Math.cos(a), top = pinY + Math.sqrt(L * L - px * px);
    crank.rotation.z = a; piston.position.y = top;
    rod.position.set(px / 2, (pinY + top - 0.2) / 2, 0.82); rod.scale.y = Math.hypot(px, top - 0.2 - pinY); rod.rotation.z = Math.atan2(px, top - 0.2 - pinY);
    ends[0].position.set(px, pinY, 0.82); ends[1].position.set(0, top - 0.2, 0.9);
    const inOpen = clamp(Math.sin(phase * 2 * PI) * 2.5) * (phase < 0.5 ? 1 : 0), outOpen = clamp((phase - 0.7) * 10) * clamp((1 - phase) * 12);
    vIn.v.position.y = 2.17 - inOpen * 0.2; vOut.v.position.y = 2.17 - outOpen * 0.2;
    for (const [v, k] of [[vIn, inOpen], [vOut, outOpen]]) { v.s.scale.y = 0.12 + k * 0.2; v.s.position.y = (v.v.position.y + 2.27) / 2; }
    const press = phase < 0.5 ? 0 : clamp((phase - 0.5) * 3.2) * (1 - outOpen * 0.6);
    needle.rotation.z = 2.2 - press * 3.6 + Math.sin(t * 31) * 0.03;
    chamber.intensity = cut * (1 + press * 9);
    front.position.set(-cut * 3.6, 0.9 + cut * 0.25, cut * 1.6); front.rotation.y = -cut * 1.1; front.visible = cut < 0.97;
    set.visible = cut < 0.5; hall.visible = cut >= 0.5;
    scene.background = new THREE.Color(cut < 0.5 ? '#1a2440' : '#070a18');
    hemi.intensity = cut < 0.5 ? 0.75 : 0.4;
    gears.forEach(g => (g.m.rotation.z = t * g.s * PI * 2 / duration));
    const lo = top + 0.34, hi = 2.12, span = Math.max(0.05, hi - lo);
    for (let i = 0; i < N; i++) {
      const u = rng(i), ox = (rng(i + 11) - 0.5) * 1.6, oz = 0.05 + (rng(i + 23) - 0.5) * 0.8, wob = Math.sin(a * 3 + i) * 0.04;
      const inside = V(ox + wob, lo + ((rng(i + 5) + wob) % 1 + 1) % 1 * span, oz);
      let p = inside, s = 1;
      if (phase < 0.5) { const k = clamp((phase / 0.5 - u * 0.65) / 0.35);       // stream in through the left port
        const port = V(-0.52 + (rng(i + 7) - 0.5) * 0.2, 2.2, 0.15); p = k < 0.4 ? V(port.x, 3.6 - k / 0.4 * 1.4, 0.15) : port.lerp(inside, (k - 0.4) / 0.6); s = k > 0 ? 1 : 0; }
      else if (outOpen > 0) { const k = clamp(((phase - 0.72) / 0.28 - u * 0.6) / 0.4);
        const port = V(0.52 + (rng(i + 7) - 0.5) * 0.2, 2.2, 0.15); p = k < 0.6 ? inside.lerp(port, k / 0.6) : V(port.x, 2.2 + (k - 0.6) / 0.4 * 1.6, 0.15); s = k < 1 ? 1 : 0; }
      o.position.copy(p); if (i < 45) { p = inside; s = 0.8; }          // clearance air never leaves
      o.scale.setScalar(cut > 0.5 ? s * (0.8 + rng(i + 2) * 0.7) : 0); o.rotation.set(i, t, 0); o.updateMatrix(); gas.setMatrixAt(i, o.matrix);
      gas.setColorAt(i, col.copy(cold).lerp(hot, press).multiplyScalar(1.5 + press));
    }
    gas.instanceMatrix.needsUpdate = true; gas.instanceColor.needsUpdate = true;
    for (let i = 0; i < 260; i++) { o.position.set((rng(i + 1) - 0.5) * 12, ((rng(i + 50) + t / duration * (1 + i % 2)) % 1) * 13 - 6, (rng(i + 2) - 0.6) * 11);
      o.scale.setScalar(0.5 + rng(i + 3)); o.updateMatrix(); dust.setMatrixAt(i, o.matrix); }
    dust.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 40; i++) { const k = (phase * 2 + rng(i + 80)) % 1, dir = rng(i + 90) * PI * 2, live = press > 0.6 && cut > 0.5;
      o.position.set(0.52 + Math.cos(dir) * k * 0.6, 3.55 + k * 0.8 - k * k * 0.5, 0.15 + Math.sin(dir) * k * 0.6);
      o.rotation.set(0, 0, -Math.cos(dir) * 0.7); o.scale.setScalar(live ? 1 - k : 0); o.updateMatrix(); sparks.setMatrixAt(i, o.matrix); }
    sparks.instanceMatrix.needsUpdate = true;
    root.rotation.y = -0.34 + 0.22 * clamp(cut * 1.4) + 0.05 * Math.sin(t / duration * PI * 4);
  }
  return { scene, anchors, update };
}
