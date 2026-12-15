// Toilet cistern (old-style ball float + side lever). Units: 1 = ~10 cm.
// Parts are built once; update(t) moves them from state.js.
import { hash } from "../kit/motion.js";
import { ARM, H_FULL, H_OF, PIV_Y, armFocus, cutaway, flapAngle, float, leakOn, leverAngle, liters } from "./state.js";

export function build(K) {
  const { THREE, part, rbox, cyl, ring, box, mat } = K;
  K.room({ wallZ: -0.93 });

  // ---------- toilet body ----------
  const CER = 0xf2f2ef;
  part(rbox(1.4, 1.9, 1.3, 0.12), CER, { pos: [0, -2.62, -0.2], edgeAngle: 50 });
  const bowl = part(K.lathe([[0.52, -1.78], [0.7, -1.55], [0.9, -1.1], [1.02, -0.72], [1.06, -0.62], [0.96, -0.58], [0.82, -0.76], [0.48, -1.08], [0.0, -1.12]]),
    CER, { pos: [0, 0, 0.95], hull: true, edgeAngle: 60, mat: mat(CER, { side: THREE.DoubleSide }) });
  bowl.scale.z = 1.42;
  part(cyl(0.62, 0.62, 0.02, 48), 0x6fb6ee, { pos: [0, -0.96, 0.95], edges: false }).scale.z = 1.42;
  ring(0.98, 0.07, 0xffffff, [0, -0.56, 0.95]).scale.y = 1.42;
  part(rbox(2.7, 0.32, 1.9, 0.08), CER, { pos: [0, -0.16, 0], edgeAngle: 50 });

  // ---------- tank: thick walls, the front is cut away ----------
  const inner = mat(0xd9dcdd);
  K.cutBox(4.4, 0.2, 1.6, [0, 0.1, 0], 4);
  K.cutBox(4.4, 3.6, 0.2, [0, 1.8, -0.8], 2, inner);
  K.cutBox(0.2, 3.6, 1.6, [-2.1, 1.8, 0], 4);
  K.cutBox(0.2, 3.6, 1.6, [2.1, 1.8, 0], 4);
  const front = part(box(4.4, 3.6, 0.2), CER, { pos: [0, 1.8, 0.8], mat: mat(CER, { transparent: true }) });
  const lid = part(rbox(4.6, 0.22, 2.0, 0.08), 0xffffff, { pos: [0, 3.71, 0], edgeAngle: 50, mat: mat(0xffffff, { transparent: true }) });

  // printed level scale on the back wall
  const scaleTex = K.canvasTex(128, 640, (g, w, h) => {
    g.fillStyle = "#3a3f48"; g.font = "700 30px Inter, sans-serif";
    for (let L = 0; L <= 6; L++) {
      const y = h - (L / 6) * (h - 40) - 20;
      g.fillRect(0, y - 2, L % 2 ? 26 : 44, 4);
      if (L % 2 === 0 && L > 0) g.fillText(`${L} L`, 54, y + 11);
    }
  });
  const scalePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.1), new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true }));
  scalePlane.position.set(-0.45, (H_OF(0) + H_FULL) / 2, -0.695);
  scalePlane.scale.y = (H_FULL - H_OF(0) + (2.1 * 40) / 640) / 2.1;
  K.scene.add(scalePlane);

  // ---------- water: tinted from behind so the parts inside stay crisp ----------
  const water = part(box(3.98, 1, 1.38), 0x8cc6f0, {
    mat: new THREE.MeshLambertMaterial({ color: 0x8cc6f0, side: THREE.BackSide, transparent: true, opacity: 0.85, depthWrite: false }), edges: false,
  });
  water.renderOrder = -1;
  const wTop = new THREE.Mesh(new THREE.PlaneGeometry(3.98, 1.38), new THREE.MeshBasicMaterial({ color: 0x5aa8e8, transparent: true, opacity: 0.28, depthWrite: false }));
  wTop.rotation.x = -Math.PI / 2;
  wTop.renderOrder = 3;
  K.scene.add(wTop);
  const wLine = K.line([[0, 0, 0], [1, 0, 0]], 0x2f7fd0, 3.4);
  const BUB = 46;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }), BUB);
  bub.renderOrder = 2;
  K.scene.add(bub);
  const wl = K.line([[-1.98, H_FULL, -0.69], [1.98, H_FULL, -0.69]], K.KODE.panas, 3.5, { dashed: true, dashSize: 0.12, gapSize: 0.08, transparent: true });

  // ---------- flush valve: overflow tube, seat, flapper ----------
  const FX = 1.3;
  part(cyl(0.15, 0.15, 2.75), 0x8c96a2, { pos: [FX, 1.58, -0.45], hull: true });
  ring(0.17, 0.035, 0x6b7480, [FX, 2.95, -0.45]);
  ring(0.4, 0.07, 0x3b3f47, [FX, 0.24, 0.15]);
  const flapHinge = K.group([FX, 0.3, -0.27]);
  const flapMat = mat(0xd8372f);
  const flap = part(cyl(0.42, 0.42, 0.1), 0xd8372f, { pos: [0, 0, 0.42], hull: true, mat: flapMat, parent: flapHinge });
  ring(0.26, 0.03, 0x9e2620, [0, 0.06, 0.42], { parent: flapHinge });
  part(rbox(0.14, 0.08, 0.32, 0.02), 0x9e2620, { pos: [0, 0.03, 0.1], parent: flapHinge, lineW: 3 });
  const flapTip = new THREE.Vector3(0, 0.05, 0.8);
  const flapTipWorld = () => flapHinge.localToWorld(flapTip.clone());

  // ---------- lever + chain ----------
  const LP = new THREE.Vector3(-1.75, 3.22, 0.58), LEND = new THREE.Vector3(FX, 3.22, 0.3);
  const leverYaw = K.group(LP.toArray());
  leverYaw.rotation.y = -Math.atan2(LEND.z - LP.z, LEND.x - LP.x);
  const leverRot = K.group([0, 0, 0], leverYaw);
  const LLEN = LP.distanceTo(LEND);
  part(rbox(LLEN, 0.08, 0.1, 0.02), 0xa9b0ba, { pos: [LLEN / 2, 0, 0], parent: leverRot, lineW: 3.2 });
  for (const x of [0.6, 1.4, 2.2]) part(cyl(0.025, 0.025, 0.11, 12), 0x3b3f47, { pos: [x, 0, 0], parent: leverRot, edges: false }).rotation.x = Math.PI / 2;
  part(rbox(0.5, 0.5, 0.06, 0.03), 0x9aa1ab, { pos: [-1.75, 3.22, 0.93] });
  const handle = K.group([-1.75, 3.22, 1.0]);
  part(rbox(0.66, 0.14, 0.12, 0.05), 0xc3c8cf, { pos: [-0.27, 0, 0], parent: handle });
  part(cyl(0.12, 0.12, 0.14), 0xc3c8cf, { pos: [0, 0, -0.02], parent: handle, hull: true }).rotation.x = Math.PI / 2;
  const chain = K.line([[0, 0, 0], [0, 1, 0]], 0x23262c, 4.5, { dashed: true, dashSize: 0.06, gapSize: 0.03 });
  const chainLen = LEND.distanceTo(new THREE.Vector3(FX, 0.35, 0.95)) + 0.2;
  const chainMid = new THREE.Vector3();

  // ---------- fill valve + float arm ----------
  const VX = -1.4, VZ = -0.2;
  part(cyl(0.14, 0.14, 2.6), 0x2c3038, { pos: [VX, 1.5, VZ], hull: true });
  for (const y of [0.55, 0.85, 1.15]) ring(0.16, 0.03, 0x5b626d, [VX, y, VZ]);
  part(rbox(0.46, 0.34, 0.46, 0.06), 0x2c3038, { pos: [VX, 2.92, VZ], edgeAngle: 50 });
  const plunger = part(cyl(0.13, 0.13, 0.14), K.KODE.magnet, { pos: [VX, 3.14, VZ], hull: true });
  part(cyl(0.05, 0.05, 0.5), 0x5b626d, { pos: [VX - 0.3, 2.62, VZ], hull: true, lineW: 3 });
  ring(0.18, 0.04, 0x5b626d, [VX, 0.24, VZ]);
  part(cyl(0.07, 0.07, 1.95), 0xb8bdc6, { pos: [VX, -0.95, VZ], hull: true });
  part(cyl(0.09, 0.09, 0.75), 0xb8bdc6, { pos: [VX, -1.95, -0.55], hull: true }).rotation.x = Math.PI / 2;
  part(cyl(0.16, 0.16, 0.08), 0x9aa1ab, { pos: [VX, -1.95, -0.88], hull: true }).rotation.x = Math.PI / 2;
  part(rbox(0.38, 0.11, 0.11, 0.04), K.KODE.magnet, { pos: [VX, -1.81, -0.5] });

  const PIV = new THREE.Vector3(-1.17, PIV_Y, 0.1), BALL_R = 0.36;
  const armG = K.group(PIV.toArray());
  const armMat = mat(0xc99a2e);
  part(cyl(0.035, 0.035, ARM, 12), 0xc99a2e, { pos: [ARM / 2, 0, 0], mat: armMat, parent: armG, hull: true, edges: false, lineW: 3.2 }).rotation.z = Math.PI / 2;
  const ball = part(K.sphere(BALL_R), 0xf6b40e, { pos: [ARM + BALL_R * 0.55, 0, 0], hull: true, edges: false, parent: armG });
  part(new THREE.TorusGeometry(BALL_R + 0.004, 0.016, 8, 48), 0xb57f06, { parent: ball, edges: false }).rotation.x = Math.PI / 2;
  part(cyl(0.07, 0.07, 0.16), 0x5b626d, { parent: armG, hull: true }).rotation.x = Math.PI / 2;
  part(cyl(0.06, 0.06, 0.1, 6), 0x5b626d, { pos: [ARM, 0, 0], parent: armG, hull: true, lineW: 2.6 }).rotation.z = Math.PI / 2;

  // ---------- flows and drips ----------
  const outFlow = K.flowLine(), outFlow2 = K.flowLine(), inFlow = K.flowLine();
  outFlow2.setPath([[1.3, 0.12, 0.15], [1.3, -0.45, 0.2], [1.0, -0.95, 0.9], [0.5, -1.05, 1.7], [0.1, -1.1, 2.1]]);
  const drips = Array.from({ length: 5 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: K.KODE.magnet, transparent: true, depthTest: false }));
    d.renderOrder = 11;
    K.scene.add(d);
    return d;
  });

  const bm = new THREE.Matrix4(), RED = new THREE.Color(0xd8372f), DARK = new THREE.Color(0x8e3b35);
  const BRASS = new THREE.Color(0xc99a2e), FOCUS = new THREE.Color(K.KODE.fokus);

  const anchors = {
    handle: () => new THREE.Vector3(-2.15, 3.22, 0.98),
    chain: () => chainMid.clone(),
    flapTip: () => flapTipWorld(),
    ball: () => ball.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.36, 0, 0)),
    valve: () => new THREE.Vector3(VX - 0.22, 3.05, VZ),
    supply: () => new THREE.Vector3(VX + 0.08, -1.0, VZ),
    pivot: () => PIV.clone(),
    waterLine: () => new THREE.Vector3(-1.98, H_FULL, -0.69),
  };

  return {
    anchors,
    update(t) {
      const L = liters(t), h = H_OF(L), c = cutaway(t);
      water.scale.y = Math.max(0.02, h - 0.2);
      water.position.set(0, 0.2 + (h - 0.2) / 2, 0);
      wTop.position.set(0, h, 0);
      wLine.geometry.setPositions([-1.99, h, 0.69, 1.99, h, 0.69, 1.99, h, -0.69]);
      wTop.visible = wLine.visible = bub.visible = c > 0.01;
      for (let i = 0; i < BUB; i++) {
        const y = 0.25 + ((hash(i, 3) + t * (0.05 + 0.08 * hash(i, 4))) % 1) * Math.max(0.01, h - 0.32);
        bm.makeTranslation(-1.9 + hash(i, 1) * 3.8, y, -0.6 + hash(i, 2) * 1.25);
        bub.setMatrixAt(i, bm);
      }
      bub.instanceMatrix.needsUpdate = true;

      // cutaway: the front wall slides off and the lid lifts away
      K.setOpacity(front, 1 - c);
      K.setOpacity(lid, 1 - c);
      lid.position.y = 3.71 + 1.4 * c;
      front.position.z = 0.8 + 0.8 * c;
      wl.material.transparent = true;
      wl.material.opacity = c;
      wl.visible = c > 0.01;

      const fa = flapAngle(t), leak = leakOn(t);
      flapHinge.rotation.x = -THREE.MathUtils.degToRad(fa);
      flapMat.color.copy(RED).lerp(DARK, leak);
      const la = THREE.MathUtils.degToRad(leverAngle(t));
      leverRot.rotation.z = la;
      handle.rotation.z = la;

      const fl = float(t);
      armG.rotation.z = fl.angle;
      armMat.color.copy(BRASS).lerp(FOCUS, armFocus(t));
      plunger.position.y = 3.14 + 0.07 * fl.open;

      // chain: lever end to flapper tip, sagging when slack
      K.scene.updateMatrixWorld();
      const E = leverRot.localToWorld(new THREE.Vector3(LLEN, 0, 0)), F = flapTipWorld();
      const d = E.distanceTo(F), sag = d < chainLen ? Math.sqrt(chainLen * chainLen - d * d) * 0.45 : 0;
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16, p = E.clone().lerp(F, u);
        p.x -= Math.sin(Math.PI * u) * sag * 0.6;
        pts.push(p.x, p.y, p.z);
      }
      chain.geometry.setPositions(pts);
      chain.computeLineDistances();
      chainMid.set(pts[24], pts[25], pts[26]);

      const outI = Math.max(Math.min(1, fa / 25) * Math.min(1, Math.max(0, (L - 0.25) / 0.6)), 0.6 * leak);
      outFlow.setPath([[0.1, Math.max(0.3, h * 0.6), 0.35], [0.9, Math.max(0.25, h * 0.25), 0.25], [1.3, 0.22, 0.15]]);
      outFlow.flow(outI, t);
      outFlow2.flow(outI, t);
      const inI = fl.open * (c > 0.01 || t < 3 ? 1 : 0);
      inFlow.setPath([[VX, -1.95, -0.9], [VX, -1.8, VZ], [VX, 1.2, VZ], [VX, 2.75, VZ], [VX - 0.28, 2.4, VZ], [VX - 0.3, Math.max(0.3, h), VZ]]);
      inFlow.flow(Math.min(1, inI * 1.6), t, 2.6);
      drips.forEach((dp, i) => {
        const ph = (((t * 0.9 + i / drips.length) % 1) + 1) % 1;
        dp.position.set(FX + 0.25 - ph * 0.1, 0.2 - ph * 0.9, 0.35 + ph * 0.3);
        dp.material.opacity = leak * Math.sin(Math.PI * ph);
        dp.visible = leak > 0.01;
      });
    },
  };
}
