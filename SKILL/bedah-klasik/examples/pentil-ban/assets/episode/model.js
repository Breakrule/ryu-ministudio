// Tubeless motorcycle wheel with a snap-in Schrader valve (TR412-style), cut open along z=0.
// Units: 1 = 1 cm. Valve axis = +Y, rim surface at y=0, tyre cavity below, hub above at y=18.2.
import { arrow, halfRing, latheSection, spring as coil } from "../kit/parts.js";
import { hash } from "../kit/motion.js";
import { chuck, cutaway, density, drop, leak, open, push, sealFocus, soap, springFocus, squash, stream } from "./state.js";

export function build(K) {
  const { THREE, part, cyl, mat } = K;
  K.room({ scale: 25, wallZ: -20, floorY: -10 });

  const HUB = 18.2, RIM_IN = 18.2, RIM_T = 0.25;
  const RUBBER = 0x2b2d31, RUBBER_CUT = 0x7a7f88, METAL = 0x9aa1ab, CHROME = 0xb8bdc6, BRASS = 0xc99a2e, BRASS_CUT = 0xe8cf8a;
  const SEAL = 0xa33a32, FOCUS = new THREE.Color(K.KODE.fokus);
  const fronts = []; // everything that fades for the cutaway
  const TRAVEL = 0.2; // seal travel when open, cm (dimodelkan)

  // ---------- wheel: tyre (lathe around the wheel axis Z), rim, hub, spokes ----------
  const wheel = K.group([0, HUB, 0]);
  const tyreBack = [[18.2, -3.8], [20, -4.6], [24, -5.0], [27, -4.2], [28.2, -2], [28.4, 0], [27.6, 0], [27.4, -1.8], [26.3, -3.4], [23.8, -4.1], [20.2, -3.8], [18.6, -3.2]];
  const tyreFront = tyreBack.map(([r, a]) => [r, -a]).reverse();
  const tyreMesh = (prof, m0) => {
    const g = new THREE.LatheGeometry(prof.concat([prof[0]]).map(([r, a]) => new THREE.Vector2(r, a)), 220);
    const p = part(g, RUBBER, { parent: wheel, edgeAngle: 35, mat: m0 });
    p.rotation.x = Math.PI / 2;
    return p;
  };
  tyreMesh(tyreBack, mat(RUBBER, { side: THREE.DoubleSide }));
  const tyreF = tyreMesh(tyreFront, mat(RUBBER, { side: THREE.DoubleSide, transparent: true }));
  fronts.push(tyreF);
  // tread blocks on the front half, for the wide shot
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const b = part(K.box(1.4, 0.35, 2.2), RUBBER, { parent: wheel, pos: [Math.cos(a) * 28.45, Math.sin(a) * 28.45, 1.6], lineW: 2.2, mat: mat(RUBBER, { transparent: true }) });
    b.rotation.z = a + Math.PI / 2;
    fronts.push(b);
  }
  const sidewall = K.decal("TUBELESS  80/90-14", { w: 9, h: 1.1, px: 92, color: "#c9ccd2" });
  sidewall.position.set(0, -23.6, 4.75);
  sidewall.rotation.x = -0.35;
  wheel.add(sidewall);
  fronts.push(sidewall);

  // rim band as two extruded annular sectors that leave room for the valve patch
  const gap = Math.asin(1.0 / RIM_IN);
  const rimSector = (z0, z1, m0) => {
    const s = new THREE.Shape();
    const a0 = -Math.PI / 2 + gap, a1 = 1.5 * Math.PI - gap;
    s.absarc(0, 0, RIM_IN + RIM_T, a0, a1, false);
    s.absarc(0, 0, RIM_IN, a1, a0, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 160 });
    g.translate(0, 0, z0);
    return part(g, METAL, { parent: wheel, edgeAngle: 30, mat: m0 });
  };
  rimSector(-4, 0, [K.cutMat, mat(METAL)]);
  fronts.push(rimSector(0, 4, [mat(METAL, { transparent: true }), mat(METAL, { transparent: true })]));
  for (const z of [-4.1, 4.1]) {
    const fl = part(new THREE.TorusGeometry(RIM_IN + 0.5, 0.35, 10, 160), METAL, { parent: wheel, edges: false, hull: true, pos: [0, 0, z], mat: mat(METAL, { transparent: true }) });
    if (z > 0) fronts.push(fl);
  }
  // flat rim patch around the valve hole (curvature over 2 cm is negligible), split at z=0
  const patch = (sign, m0) => {
    const s = new THREE.Shape();
    s.moveTo(-1, 0); s.lineTo(-1, sign * 4); s.lineTo(1, sign * 4); s.lineTo(1, 0); s.lineTo(0.42, 0);
    s.absarc(0, 0, 0.42, 0, sign > 0 ? Math.PI : -Math.PI, sign < 0);
    s.lineTo(-1, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: RIM_T, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(Math.PI / 2); // shape y -> world z, extrude -> world -y
    return part(g, METAL, { mat: m0, edgeAngle: 30 });
  };
  patch(-1, [mat(METAL), mat(METAL)]);
  fronts.push(patch(1, [mat(METAL, { transparent: true }), mat(METAL, { transparent: true })]));
  // hub and five spokes, none at the valve angle
  part(cyl(3, 3, 9, 48), METAL, { parent: wheel, hull: true, rot: [Math.PI / 2, 0, 0] });
  part(cyl(1.2, 1.2, 10, 32), 0x3b3f47, { parent: wheel, hull: true, rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + Math.PI / 5 + (i * 2 * Math.PI) / 5;
    const sp = part(K.rbox(15.4, 2.2, 1.4, 0.4), METAL, { parent: wheel, pos: [Math.cos(a) * 10.5, Math.sin(a) * 10.5, 0], edgeAngle: 40 });
    sp.rotation.z = a;
  }

  // ---------- the valve ----------
  // rubber body: base flange inside the tyre, neck in the rim hole, snap bulge, taper up
  const body = latheSection(K, [[0.3, -0.75], [0.85, -0.75], [0.85, -0.55], [0.55, -0.5], [0.42, -0.25], [0.42, 0], [0.62, 0.12], [0.55, 0.45], [0.48, 1.9], [0.42, 2.0], [0.3, 2.0]],
    RUBBER, { cutColor: RUBBER_CUT, segments: 64 });
  // metal tube insert with the outer thread at the top
  const tube = latheSection(K, [[0.22, 0.3], [0.3, 0.3], [0.3, 3.3], [0.27, 3.32], [0.22, 3.3]], CHROME, { cutColor: 0xdfe2e6, segments: 48 });
  const threads = [];
  for (let y = 2.45; y < 3.28; y += 0.09) {
    halfRing(K, 0.3, 0.022, CHROME, y, { which: "back", parent: tube.back });
    threads.push(halfRing(K, 0.3, 0.022, CHROME, y, { which: "front", parent: tube.front }));
  }
  fronts.push(body.front, tube.front);
  // core body (brass): head in the thread, a gasket, a narrow neck down to the seat lip at y=2.0
  const core = latheSection(K, [[0.06, 3.0], [0.2, 3.0], [0.2, 2.5], [0.21, 2.45], [0.14, 2.35], [0.14, 2.05], [0.1, 2.0], [0.06, 2.0]], BRASS, { cutColor: BRASS_CUT, segments: 40 });
  halfRing(K, 0.2, 0.03, SEAL, 2.42, { which: "back", parent: core.back });
  fronts.push(core.front, halfRing(K, 0.2, 0.03, SEAL, 2.42, { which: "front", parent: core.front }));
  // cage under the seat: two struts behind, a bottom washer
  for (const x of [-0.1, 0.1]) part(cyl(0.015, 0.015, 0.62, 8), BRASS, { pos: [x, 1.69, -0.06], edges: false, hull: true, lineW: 1.8 });
  halfRing(K, 0.1, 0.02, BRASS, 1.38, { which: "back" });

  // moving: pin + poppet (seal on a cup) go down as the valve opens
  const poppet = K.group([0, 0, 0]);
  part(cyl(0.028, 0.028, 1.75, 12), 0x8c96a2, { pos: [0, 2.32, 0], parent: poppet, edges: false, hull: true, lineW: 1.8 });
  const sealMat = mat(SEAL);
  const seal = part(cyl(0.105, 0.105, 0.05, 32), SEAL, { pos: [0, 1.975, 0], parent: poppet, hull: true, mat: sealMat, lineW: 2.2 });
  part(cyl(0.11, 0.09, 0.05, 32), BRASS, { pos: [0, 1.925, 0], parent: poppet, hull: true, lineW: 2.2 });
  part(cyl(0.05, 0.05, 0.03, 16), BRASS, { pos: [0, 1.47, 0], parent: poppet, edges: false, hull: true, lineW: 1.8 });
  const springMesh = coil(K, { radius: 0.07, wire: 0.012, turns: 6, length: 1, color: 0x8c96a2 });
  springMesh.position.y = 1.4;
  const springMat = springMesh.material;
  const STEEL = new THREE.Color(0x8c96a2), SEALC = new THREE.Color(SEAL);

  // pump chuck and hose
  const pump = K.group([0, 0, 0]);
  part(cyl(0.55, 0.55, 1.6, 40), 0x1f2125, { pos: [0, 4.05, 0], parent: pump, hull: true });
  part(cyl(0.62, 0.62, 0.3, 40), 0xc99a2e, { pos: [0, 3.35, 0], parent: pump, hull: true });
  const depressor = K.group([0, 0, 0], pump);
  part(cyl(0.035, 0.035, 0.5, 12), 0x5b626d, { pos: [0, 0.25, 0], parent: depressor, edges: false, hull: true, lineW: 1.8 });
  part(K.tube([[0, 4.8, 0], [0, 7.5, 0.4], [1.5, 13, 3], [8, 22, 8], [20, 34, 14]], 0.34, { segments: 80 }), 0x1f2125, { parent: pump, edges: false, hull: true });

  // ---------- air ----------
  const air = (n, box, color, seed) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), n);
    mesh.renderOrder = 2;
    K.scene.add(mesh);
    const base = [];
    for (let i = 0; i < n; i++) {
      let x, z, k = 0;
      do { x = box[0] + hash(i + k * 97, seed) * (box[1] - box[0]); z = box[4] + hash(i + k * 97, seed + 2) * (box[5] - box[4]); k++; } while (Math.abs(x) < 0.95 && Math.abs(z) < 0.95 && k < 10);
      base.push([x, box[2] + hash(i, seed + 1) * (box[3] - box[2]), z, hash(i, seed + 3) * 6.28]);
    }
    return { mesh, base };
  };
  const inside = air(150, [-5, 5, -5, -0.4, -3, 2.5], K.KODE.magnet, 11);
  const outside = air(58, [-5, 5, 0.35, 6, -3, 2.5], 0x9aa1ab, 23);
  const flowIn = K.flowLine();
  flowIn.setPath([[0, 6.5, 0], [0, 4.2, 0], [0.03, 2.6, 0.02], [0.13, 1.9, 0.12], [0.2, 0.8, 0.25], [0.3, -1.5, 0.6], [1.2, -3.6, 0.8]]);

  // pressure arrows under the seal, pointing up
  const arrows = [-0.15, 0.15].map((x) => arrow(K, { pos: [x, 0.55, 0.1], len: 1.38, r: 0.024, head: 0.1 }));

  // soap: a drop on the tip, a bubble that grows and pops while it leaks
  const soapFilm = part(new THREE.SphereGeometry(0.33, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xdff1ff, { pos: [0, 3.3, 0], edges: false, hull: true, lineW: 2, mat: mat(0xdff1ff, { transparent: true, opacity: 0.75 }) });
  const bubble = part(new THREE.SphereGeometry(1, 32, 20), 0xbfe3ff, { pos: [0, 3.4, 0], edges: false, hull: true, lineW: 2.4, mat: mat(0xbfe3ff, { transparent: true, opacity: 0.3, depthWrite: false }) });
  part(new THREE.SphereGeometry(0.16, 16, 10), 0xffffff, { pos: [-0.38, 0.4, 0.62], parent: bubble, edges: false, mat: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }) });
  const soapDrop = part(new THREE.SphereGeometry(0.13, 20, 14), 0xbfe3ff, { edges: false, hull: true, lineW: 2.2, mat: mat(0xbfe3ff, { transparent: true, opacity: 0.85 }) });
  // air dots streaming through the opened gap
  const streamPath = new THREE.CatmullRomCurve3([[0, 3.25, 0], [0.05, 2.6, 0.05], [0.12, 2.05, 0.14], [0.16, 1.85, 0.18], [0.2, 1.2, 0.22], [0.3, 0.2, 0.3], [0.6, -1.2, 0.6], [1.2, -2.8, 0.9]].map((q) => new THREE.Vector3(...q)));
  const NS = 28;
  const streamDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 10, 8), new THREE.MeshBasicMaterial({ color: K.KODE.magnet, transparent: true, depthTest: false }), NS);
  streamDots.renderOrder = 12;
  K.scene.add(streamDots);
  const sp3 = new THREE.Vector3();

  const bm = new THREE.Matrix4();
  const anchors = {
    core: () => new THREE.Vector3(0.2, 2.75, 0),
    seal: () => new THREE.Vector3(0.11, 1.98 - TRAVEL * open(lastT), 0),
    coreNeck: () => new THREE.Vector3(-0.15, 2.25, 0),
    pinTop: () => new THREE.Vector3(0.05, 1.5 - TRAVEL * open(lastT), 0.05),
    chuck: () => new THREE.Vector3(0.62, 3.45, 0).add(pump.position),
    spring: () => new THREE.Vector3(-0.08, 1.62, 0),
    pump: () => new THREE.Vector3(0.6, 4.3, 0).add(pump.position),
    airIn: () => new THREE.Vector3(-2.6, -2.2, 1.5),
    airOut: () => new THREE.Vector3(-2.6, 3.6, 1.5),
    tip: () => new THREE.Vector3(0.35, 3.35, 0),
  };
  let lastT = 0;

  return {
    anchors,
    update(t) {
      lastT = t;
      const c = cutaway(t), o = open(t);
      for (const f of fronts) K.setOpacity(f, 1 - c);
      for (const th of threads) th.visible = c < 0.99;

      poppet.position.y = -TRAVEL * o;
      springMesh.scale.y = (1.9 - TRAVEL * o - 1.4) / 1;
      depressor.position.y = 3.195 - TRAVEL * o - pump.position.y;
      sealMat.color.copy(SEALC).lerp(FOCUS, sealFocus(t));
      seal.scale.y = 1 - 0.3 * squash(t);
      springMat.color.copy(STEEL).lerp(FOCUS, springFocus(t));

      const ch = chuck(t);
      pump.position.y = (1 - ch) * 4;
      K.setOpacity(pump, Math.min(1, ch * 1.5));
      flowIn.flow(c > 0.2 ? Math.min(1, o * 2) * ch : 0, t, 2.4);

      // air: jitter in place; inside air gets blue and brighter for the density beat
      const d = density(t), show = c;
      for (const [A, k] of [[inside, 0.7 + 0.3 * d], [outside, 0.12 + 0.6 * d]]) {
        A.base.forEach(([x, y, z, ph], i) => {
          bm.makeTranslation(x + 0.12 * Math.sin(t * 1.7 + ph), y + 0.12 * Math.sin(t * 1.3 + ph * 1.7), z + 0.1 * Math.cos(t * 1.1 + ph));
          A.mesh.setMatrixAt(i, bm);
        });
        A.mesh.instanceMatrix.needsUpdate = true;
        A.mesh.material.opacity = k * show;
        A.mesh.visible = show > 0.01;
      }

      const pu = push(t);
      arrows.forEach((a, i) => {
        a.visible = pu > 0.02;
        a.scale.set(0.7 + 0.5 * pu, 0.75 + 0.25 * pu, 0.7 + 0.5 * pu);
        a.position.y = 0.55 + 0.03 * Math.sin(t * 6 + i) - TRAVEL * open(t) * 0;
      });

      const st = stream(t);
      streamDots.visible = st > 0.02;
      streamDots.material.opacity = Math.min(1, st * 1.5);
      for (let i = 0; i < NS; i++) {
        streamPath.getPoint((((i / NS + t * 0.55) % 1) + 1) % 1, sp3);
        bm.makeTranslation(sp3.x, sp3.y, sp3.z);
        streamDots.setMatrixAt(i, bm);
      }
      streamDots.instanceMatrix.needsUpdate = true;
      const dr = drop(t);
      soapDrop.visible = dr > 0 && dr < 1;
      soapDrop.position.set(0, 4.2 - 0.85 * dr * dr, 0);
      const sp = soap(t), lk = leak(t);
      K.setOpacity(soapFilm, sp * 0.75);
      const cycle = ((t * 0.8) % 1 + 1) % 1;
      const r = lk * (0.08 + 0.3 * cycle);
      bubble.scale.setScalar(Math.max(0.001, r));
      bubble.position.y = 3.35 + r * 0.9;
      K.setOpacity(bubble, lk * (cycle < 0.92 ? 0.3 : 0));
    },
  };
}
