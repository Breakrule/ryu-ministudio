/* silhouette_rig — "stickman gemuk" siluet untuk gaya psych-parable.
 *
 * Satu warna tinta (#0E0E11) untuk kepala, leher, badan, lengan, kaki → tumpang tindih menyatu tanpa sambungan.
 * Wajah garis putih, aksesoris dua tone, rim light hangat lewat filter SVG. Semua ukuran dalam d = diameter kepala
 * (proporsi diukur dari referensi: total tinggi ≈ 3,6 d; dicek berdampingan di projects/ref-study/charsheet/).
 *
 *   const ch = SRig.make(svg, { d: 95, acc: { beanie: 'mint', lamp: true } });
 *   ch.pose({ x: 400, y: 900, expr: 'happy', armR: [95, 0] });   // gambar ulang penuh setiap dipanggil (aman untuk seek)
 *
 * Sudut lengan/kaki dalam derajat dari arah tegak ke bawah; positif = berputar ke arah +x layar.
 * [pangkal, sendi]: sudut segmen bawah = pangkal + sendi.
 */
(function (root) {
  const NS = 'http://www.w3.org/2000/svg';
  const f = (n) => Math.round(n * 100) / 100;
  const rad = (a) => (a * Math.PI) / 180;
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const INK = '#0E0E11', FACE = '#FFFFFF', SWEAT = '#9FD8F0', LAMP = '#FFF4C8';
  // [terang, bayangan] — sampel piksel dari referensi
  const ACC = {
    mint: ['#81E1BD', '#63B092'], blue: ['#67B5DC', '#55819B'], salmon: ['#F58373', '#D67161'],
    purple: ['#B6A5FA', '#988ACD'], yellow: ['#F2C15D', '#CDAA44'], indigo: ['#6F6FC8', '#5F5FB4'],
    maroon: ['#944F50', '#7A3E40'],
  };
  const EXPR = ['neutral', 'happy', 'tired', 'sad', 'worried', 'shock', 'annoyed'];

  let uid = 0;
  const mixDark = (hex) => '#' + hex.slice(1).match(/../g).map((h) => Math.round(parseInt(h, 16) * 0.8).toString(16).padStart(2, '0')).join('');
  function defs(svg) { return svg.querySelector('defs') || el('defs', {}, svg); }
  // rim light: tepi siluet di sisi yang menghadap cahaya. light = arah datang cahaya, mis. [-1,-1] dari kiri atas
  function rimFilter(svg, light, w) {
    const id = `srig-rim-${light.join('_').replace(/[.-]/g, 'm')}-${String(w).replace('.', 'p')}`;
    if (svg.querySelector('#' + id)) return id;
    const fl = el('filter', { id, x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs(svg));
    el('feOffset', { in: 'SourceAlpha', dx: f(-light[0] * w * 1.3), dy: f(-light[1] * w * 1.3), result: 'off' }, fl);
    el('feComposite', { in: 'SourceAlpha', in2: 'off', operator: 'out', result: 'edge' }, fl);
    el('feGaussianBlur', { in: 'edge', stdDeviation: f(w * 0.5), result: 'eb' }, fl);
    el('feFlood', { 'flood-color': '#FFEBD0', 'flood-opacity': 0.9, result: 'c' }, fl);
    el('feComposite', { in: 'c', in2: 'eb', operator: 'in', result: 'rimAll' }, fl);
    el('feComposite', { in: 'rimAll', in2: 'SourceAlpha', operator: 'in', result: 'rim' }, fl);   // tetap di dalam siluet
    const m = el('feMerge', {}, fl);
    el('feMergeNode', { in: 'SourceGraphic' }, m);
    el('feMergeNode', { in: 'rim' }, m);
    return id;
  }
  function glowFilter(svg) {
    const id = 'srig-glow';
    if (svg.querySelector('#' + id)) return id;
    const fl = el('filter', { id, x: '-200%', y: '-200%', width: '500%', height: '500%' }, defs(svg));
    el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 4, result: 'b' }, fl);
    const m = el('feMerge', {}, fl);
    el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'SourceGraphic' }, m);
    return id;
  }
  function beamGradient(svg, facing) {
    const id = facing < 0 ? 'srig-beam-l' : 'srig-beam-r';   // terang di dekat lampu, memudar ke arah sorot
    if (svg.querySelector('#' + id)) return id;
    const g = el('linearGradient', facing < 0 ? { id, x1: 1, y1: 0, x2: 0, y2: 0 } : { id, x1: 0, y1: 0, x2: 1, y2: 0 }, defs(svg));
    el('stop', { offset: 0, 'stop-color': LAMP, 'stop-opacity': 0.45 }, g);
    el('stop', { offset: 1, 'stop-color': LAMP, 'stop-opacity': 0 }, g);
    return id;
  }

  // segmen dua ruas, mengembalikan titik sendi dan ujung
  function limb(x, y, a1, a2, L1, L2) {
    const kx = x + Math.sin(rad(a1)) * L1, ky = y + Math.cos(rad(a1)) * L1;
    const ex = kx + Math.sin(rad(a1 + a2)) * L2, ey = ky + Math.cos(rad(a1 + a2)) * L2;
    return { kx, ky, ex, ey };
  }
  // IK dua ruas: pinggul (hx,hy) → telapak (tx,ty); lutut menekuk ke arah hadap. Target di luar jangkauan dijepit.
  function ik(hx, hy, tx, ty, L1, L2, facing) {
    let dx = tx - hx, dy = ty - hy, D = Math.hypot(dx, dy);
    const Dm = Math.min(D, (L1 + L2) * 0.9999);
    if (D > Dm) { tx = hx + (dx / D) * Dm; ty = hy + (dy / D) * Dm; dx = tx - hx; dy = ty - hy; D = Dm; }
    const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * Math.max(D, 1e-6)))));
    const base = Math.atan2(dy, dx);
    const k1 = [hx + L1 * Math.cos(base + a), hy + L1 * Math.sin(base + a)];
    const k2 = [hx + L1 * Math.cos(base - a), hy + L1 * Math.sin(base - a)];
    const k = (k1[0] - k2[0]) * facing >= 0 ? k1 : k2;   // lutut ke depan
    return { kx: k[0], ky: k[1], ex: tx, ey: ty };
  }

  // siklus jalan dari jarak tempuh (px): telapak yang menapak diam di dunia, yang mengayun terangkat.
  // Hasilnya digabung ke pose(): { feet, hipSpread, bob, armL, armR }.
  function gait(dist, o = {}) {
    const d = o.d || 95, S = (o.stride || 0.5) * d, amp = o.amp == null ? 1 : o.amp, lift = o.lift || 0.14, fc = o.facing || 1;
    const hs = 0.2 * (1 - 0.6 * amp);                       // pinggul menyempit saat jalan (tampak samping), kaki tidak bersilang
    const cyc = dist / (2 * S);
    const foot = (off, side) => {
      const p = (((cyc + off) % 1) + 1) % 1;
      let dx, h;
      if (p < 0.5) { dx = (0.5 - p / 0.5) * S; h = 0; }       // menapak: bergeser ke belakang relatif badan
      else { const u = (p - 0.5) / 0.5, e = u * u * (3 - 2 * u); dx = (-0.5 + e) * S; h = lift * Math.sin(Math.PI * u); }
      return [side * hs + (fc * dx * amp) / d, h * amp, p];
    };
    const L = foot(0, -1), R = foot(0.5, 1), half = S / 2 / d;
    const nL = (L[0] + hs) / half, nR = (R[0] - hs) / half;   // -1…1, arah hadap sudah termasuk
    return {
      feet: { L: [L[0], L[1]], R: [R[0], R[1]] }, hipSpread: hs,
      bob: 0.025 * amp * (0.5 + 0.5 * Math.cos(4 * Math.PI * L[2])),   // turun saat kedua kaki menapak
      armR: [7 + 22 * nL * amp, -8 * amp], armL: [-7 + 22 * nR * amp, -8 * amp],
    };
  }

  const stroke = (g, d, w, color = INK, extra = {}) =>
    el('path', Object.assign({ d, fill: 'none', stroke: color, 'stroke-width': f(w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra), g);
  const fill = (g, d, color, extra = {}) => el('path', Object.assign({ d, fill: color }, extra), g);
  const ellipse = (cx, cy, rx, ry) => `M${f(cx - rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 0 ${f(cx + rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 0 ${f(cx - rx)},${f(cy)} Z`;

  // badan: trapesium membulat, atas 0,85 d, bawah 1,0 d
  function torsoPath(d, top, bottom, extend = 0) {
    const tw = 0.4 * d + extend, bw = 0.41 * d + extend, r = 0.18 * d;
    return `M${f(-tw + r)},${f(top)} L${f(tw - r)},${f(top)} Q${f(tw)},${f(top)} ${f(tw + (bw - tw) * (r / (bottom - top)))},${f(top + r)} ` +
      `L${f(bw)},${f(bottom - r * 0.5)} Q${f(bw)},${f(bottom)} ${f(bw - r * 0.5)},${f(bottom)} L${f(-bw + r * 0.5)},${f(bottom)} ` +
      `Q${f(-bw)},${f(bottom)} ${f(-bw)},${f(bottom - r * 0.5)} L${f(-tw - (bw - tw) * (r / (bottom - top)))},${f(top + r)} Q${f(-tw)},${f(top)} ${f(-tw + r)},${f(top)} Z`;
  }

  function face(g, d, cx, cy, expr, look, blink) {
    d *= 1.15; const w = 0.035 * d, fx = cx + look * 0.14 * d, ey = cy + 0.02 * d, my = cy + 0.17 * d, sp = 0.17 * d;
    const eyes = (fn) => [-1, 1].forEach((s) => fn(fx + s * sp, s));
    const brows = (innerUp) => eyes((ex, s) =>
      stroke(g, `M${f(ex - s * 0.03 * d)},${f(ey - 0.11 * d - innerUp * 0.03 * d)} L${f(ex + s * 0.08 * d)},${f(ey - 0.11 * d + innerUp * 0.02 * d)}`, w * 0.9, FACE));
    // kedip: mata terbuka jadi garis datar (mulut & alis tetap); ekspresi bermata garis tidak terpengaruh
    const blinkEyes = () => eyes((ex) => stroke(g, `M${f(ex - 0.06 * d)},${f(ey)} L${f(ex + 0.06 * d)},${f(ey)}`, w, FACE));
    const dots = () => blink ? blinkEyes() : eyes((ex) => fill(g, ellipse(ex, ey, 0.05 * d, 0.065 * d), FACE));
    switch (expr) {
      case 'happy':
        eyes((ex) => stroke(g, `M${f(ex - 0.06 * d)},${f(ey + 0.02 * d)} Q${f(ex)},${f(ey - 0.07 * d)} ${f(ex + 0.06 * d)},${f(ey + 0.02 * d)}`, w, FACE));
        stroke(g, `M${f(fx - 0.16 * d)},${f(my - 0.02 * d)} Q${f(fx)},${f(my + 0.13 * d)} ${f(fx + 0.16 * d)},${f(my - 0.02 * d)}`, w, FACE);
        break;
      case 'tired':
        eyes((ex) => stroke(g, `M${f(ex - 0.07 * d)},${f(ey)} Q${f(ex)},${f(ey + 0.035 * d)} ${f(ex + 0.07 * d)},${f(ey)}`, w, FACE));
        fill(g, ellipse(fx, my + 0.03 * d, 0.032 * d, 0.045 * d), FACE);
        break;
      case 'sad':
        dots(); brows(1);
        stroke(g, `M${f(fx - 0.1 * d)},${f(my + 0.04 * d)} Q${f(fx)},${f(my - 0.05 * d)} ${f(fx + 0.1 * d)},${f(my + 0.04 * d)}`, w, FACE);
        break;
      case 'worried': {
        dots(); brows(1.4);
        stroke(g, `M${f(fx - 0.11 * d)},${f(my)} Q${f(fx - 0.055 * d)},${f(my - 0.04 * d)} ${f(fx)},${f(my)} Q${f(fx + 0.055 * d)},${f(my + 0.04 * d)} ${f(fx + 0.11 * d)},${f(my)}`, w, FACE);
        const sx = cx + 0.4 * d, sy = cy - 0.15 * d, r = 0.045 * d;
        fill(g, `M${f(sx)},${f(sy - r * 2.2)} Q${f(sx + r * 1.2)},${f(sy)} ${f(sx)},${f(sy + r)} Q${f(sx - r * 1.2)},${f(sy)} ${f(sx)},${f(sy - r * 2.2)} Z`, SWEAT);
        break;
      }
      case 'shock':
        if (blink) blinkEyes(); else eyes((ex) => { stroke(g, ellipse(ex, ey, 0.075 * d, 0.075 * d), w * 0.8, FACE); fill(g, ellipse(ex, ey, 0.022 * d, 0.022 * d), FACE); });
        stroke(g, ellipse(fx, my + 0.03 * d, 0.045 * d, 0.06 * d), w * 0.9, FACE);
        break;
      case 'annoyed':
        eyes((ex, s) => stroke(g, `M${f(ex - s * 0.06 * d)},${f(ey - 0.045 * d)} L${f(ex + s * 0.04 * d)},${f(ey)} L${f(ex - s * 0.06 * d)},${f(ey + 0.045 * d)}`, w, FACE));
        stroke(g, `M${f(fx - 0.08 * d)},${f(my + 0.01 * d)} L${f(fx - 0.03 * d)},${f(my - 0.02 * d)} L${f(fx + 0.02 * d)},${f(my + 0.01 * d)} L${f(fx + 0.08 * d)},${f(my - 0.02 * d)}`, w * 0.9, FACE);
        break;
      default: // neutral
        dots();
        stroke(g, `M${f(fx - 0.12 * d)},${f(my - 0.01 * d)} Q${f(fx)},${f(my + 0.08 * d)} ${f(fx + 0.12 * d)},${f(my - 0.01 * d)}`, w, FACE);
    }
  }

  function make(svg, spec) {
    const S = Object.assign({ d: 95, acc: {}, bodyColor: INK, faceColor: FACE }, spec);
    const actorUid = ++uid;
    const jacketClipId = `srig-clip-${actorUid}`;
    let group = null;
    function pose(p = {}) {
      const P = Object.assign({ x: 0, y: 0, scale: 1, facing: 1, lean: 0, head: 0, look: 0, expr: 'neutral',
        armL: [-7, 2], armR: [7, -2], legL: [-3, 0], legR: [3, 0], legScale: 1, breath: 0, blink: false, light: [-1, -0.6], prop: null, shadow: true }, p);
      const d = S.d * P.scale, A = S.acc, fc = P.facing;
      const bodyInk = S.bodyColor || INK;
      if (group) group.remove();
      group = el('g', { transform: `translate(${f(P.x)},${f(P.y)})` }, svg);
      if (P.shadow !== false) {
        fill(group, ellipse(0, 0.04 * d, 0.44 * d, 0.11 * d), '#000000', { opacity: '0.28' });
      }

      // kaki menentukan tinggi pinggul supaya telapak selalu di tanah
      const L1 = 0.65 * d * P.legScale, L2 = 0.65 * d * P.legScale, footH = 0.07 * d;
      const hs = (P.hipSpread == null ? 0.2 : P.hipSpread) * d, slope = P.slope || 0;
      let legs, hipY;
      if (P.feet || P.slope != null) {
        // IK: telapak di garis tanah y = slope·x (relatif titik tanah di bawah badan), pinggul setinggi yang masih terjangkau
        const feet = P.feet || { L: [-0.2, 0], R: [0.2, 0] }, reach = (L1 + L2) * 0.99, tgt = {};
        let hy = -Infinity;
        for (const [k, s] of [['L', -1], ['R', 1]]) {
          const fx = feet[k][0] * d, fy = slope * fx - feet[k][1] * d - footH, dx = fx - s * hs;
          tgt[k] = [fx, fy];
          hy = Math.max(hy, fy - Math.sqrt(Math.max(0, reach * reach - dx * dx)));
        }
        hipY = hy + (P.bob || 0) * d;
        legs = {};
        for (const [k, s] of [['L', -1], ['R', 1]]) legs[k] = ik(s * hs, 0, tgt[k][0], tgt[k][1] - hipY, L1, L2, fc);
      } else {
        legs = { L: limb(-hs, 0, P.legL[0], P.legL[1], L1, L2), R: limb(hs, 0, P.legR[0], P.legR[1], L1, L2) };
        hipY = -footH - Math.max(legs.L.ey, legs.R.ey);
      }
      const top = -1.1 * d, bottom = 0.05 * d; // relatif ke pinggul
      const neckY = top - 0.1 * d, hc = neckY - 0.45 * d;
      const shoulder = (s) => ({ x: s * 0.33 * d, y: top + 0.12 * d });

      const rimId = rimFilter(svg, P.light, Math.max(1.5, d * 0.025));
      // napas: badan & kepala sedikit memanjang dari pinggul (breath 0…1 → +2% tinggi)
      const body = el('g', { transform: `translate(0,${f(hipY)}) scale(1,${f(1 + 0.02 * P.breath)})` }, group);

      // tas punggung (di belakang badan)
      if (A.backpack) {
        const [c1, c2] = ACC[A.backpack], bx = -fc * 0.42 * d;
        fill(body, `M${f(bx - 0.22 * d)},${f(top + 0.2 * d)} h${f(0.44 * d)} v${f(0.62 * d)} q0,${f(0.08 * d)} ${f(-0.08 * d)},${f(0.08 * d)} h${f(-0.28 * d)} q${f(-0.08 * d)},0 ${f(-0.08 * d)},${f(-0.08 * d)} Z`, c2);
        fill(body, `M${f(bx - 0.22 * d)},${f(top + 0.2 * d)} h${f(0.2 * d)} v${f(0.7 * d)} h${f(-0.12 * d)} q${f(-0.08 * d)},0 ${f(-0.08 * d)},${f(-0.08 * d)} Z`, c1);
      }

      const sil = el('g', { filter: `url(#${rimId})` }, body);
      const lg = el('g', { transform: `scale(1,${f(1 / (1 + 0.02 * P.breath))}) translate(0,${f(-hipY)})` }, sil);   // kaki tidak ikut napas
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const l = legs[k], x0 = s * hs;
        stroke(lg, `M${f(x0)},${f(hipY)} L${f(l.kx)},${f(l.ky + hipY)} L${f(l.ex)},${f(l.ey + hipY)}`, 0.16 * d);
        const fx = l.ex + (P.feet ? fc : s) * 0.04 * d, fy = l.ey + hipY + 0.02 * d;   // telapak miring mengikuti tanah
        fill(lg, ellipse(fx, fy, 0.13 * d, 0.08 * d), INK, { transform: `rotate(${f((Math.atan(slope) * 180) / Math.PI)},${f(fx)},${f(fy)})` });
      }
      const torso = el('g', { transform: `rotate(${f(P.lean)},0,${f(bottom)})` }, sil);
      fill(torso, torsoPath(d, top, bottom), INK);
      fill(torso, `M${f(-0.36 * d)},${f(hc + 0.33 * d)} C${f(-0.28 * d)},${f(top - 0.03 * d)} ${f(-0.32 * d)},${f(top)} ${f(-0.38 * d)},${f(top + 0.03 * d)} ` +
        `L${f(0.38 * d)},${f(top + 0.03 * d)} C${f(0.32 * d)},${f(top)} ${f(0.28 * d)},${f(top - 0.03 * d)} ${f(0.36 * d)},${f(hc + 0.33 * d)} Z`, INK);

      // jaket / kardigan: badan berwarna, sisi jauh dari cahaya lebih gelap (reuse per-actor clipPath — zero DOM leak)
      const jacket = A.jacket || A.cardigan;
      if (jacket) {
        const [c1, c2] = ACC[jacket];
        const jp = torsoPath(d, top + 0.02 * d, bottom + 0.1 * d, 0.03 * d);
        const defsEl = defs(svg);
        let cp = defsEl.querySelector('#' + jacketClipId);
        if (!cp) cp = el('clipPath', { id: jacketClipId }, defsEl);
        cp.innerHTML = '';
        el('path', { d: jp }, cp);
        fill(torso, jp, c1);
        const sx = P.light[0] <= 0 ? 0.12 * d : -0.6 * d;
        el('rect', { x: f(sx), y: f(top - 0.1 * d), width: f(0.6 * d), height: f(1.4 * d), fill: c2, 'clip-path': `url(#${jacketClipId})` }, torso);
        stroke(torso, `M0,${f(top + 0.12 * d)} L0,${f(bottom + 0.08 * d)}`, 0.025 * d, c2);
      }
      if (A.backpack) {
        const c2 = ACC[A.backpack][1], sx = -fc * 0.26 * d;
        stroke(torso, `M${f(sx)},${f(top + 0.03 * d)} L${f(sx + fc * 0.04 * d)},${f(top + 0.6 * d)}`, 0.07 * d, c2);
      }
      if (A.collar) stroke(torso, `M${f(-0.24 * d)},${f(top - 0.02 * d)} Q0,${f(top + 0.12 * d)} ${f(0.24 * d)},${f(top - 0.02 * d)}`, 0.07 * d, ACC[A.collar][0]);
      if (A.scarf) {
        const [c1, c2] = ACC[A.scarf];
        stroke(torso, `M${f(-0.27 * d)},${f(top - 0.04 * d)} Q0,${f(top + 0.14 * d)} ${f(0.27 * d)},${f(top - 0.04 * d)}`, 0.11 * d, c1);
        fill(torso, `M${f(fc * 0.1 * d)},${f(top + 0.04 * d)} l${f(fc * 0.12 * d)},0 l${f(fc * 0.03 * d)},${f(0.34 * d)} l${f(-fc * 0.13 * d)},0 Z`, c2);
      }

      // kepala (ikut lean badan, plus tilt sendiri)
      const head = el('g', { transform: `rotate(${f(P.lean)},0,${f(bottom)}) rotate(${f(P.head)},0,${f(neckY)})` }, sil);
      fill(head, ellipse(0, hc, 0.5 * d, 0.5 * d), INK);
      const fg = el('g', { transform: `rotate(${f(P.lean)},0,${f(bottom)}) rotate(${f(P.head)},0,${f(neckY)})` }, body);
      if (A.elder) {
        for (const s of [-1, 1]) fill(fg, `M${f(s * 0.44 * d)},${f(hc - 0.05 * d)} q${f(s * 0.14 * d)},${f(-0.1 * d)} ${f(s * 0.06 * d)},${f(-0.22 * d)} q${f(s * 0.1 * d)},${f(-0.02 * d)} ${f(-s * 0.02 * d)},${f(-0.12 * d)} q${f(-s * 0.06 * d)},${f(0.12 * d)} ${f(-s * 0.1 * d)},${f(0.3 * d)} Z`, '#E9E6DF');
      }
      face(fg, d, 0, hc, P.expr, P.look, P.blink);   // sebelum kupluk: lipatannya menutup alis
      if (A.beanie || A.helmet) {
        const [c1, c2] = ACC[A.beanie || A.helmet], r = 0.53 * d, by = hc - (A.beanie ? 0.22 : 0.12) * d;   // lipatan kupluk berhenti tepat di atas mata
        fill(fg, `M${f(-r)},${f(by)} A${f(r)},${f(r * 0.95)} 0 0 1 ${f(r)},${f(by)} Z`, c1);
        if (A.beanie) {
          fill(fg, ellipse(0, by - r * 0.95 - 0.03 * d, 0.09 * d, 0.08 * d), c1);
          stroke(fg, `M${f(-r * 0.97)},${f(by - 0.1 * d)} Q0,${f(by - 0.26 * d)} ${f(r * 0.97)},${f(by - 0.1 * d)}`, 0.045 * d, '#2A3340');
          const bt = by - 0.05 * d, bh = 0.2 * d;
          fill(fg, `M${f(-r - 0.03 * d)},${f(bt)} Q0,${f(bt - 0.06 * d)} ${f(r + 0.03 * d)},${f(bt)} v${f(bh)} Q0,${f(bt + bh - 0.05 * d)} ${f(-r - 0.03 * d)},${f(bt + bh)} Z`, c2);
          for (let i = -4; i <= 4; i++) stroke(fg, `M${f(i * 0.11 * d)},${f(bt + 0.03 * d)} l0,${f(bh * 0.6)}`, 0.012 * d, mixDark(c2));
        } else {
          fill(fg, `M${f(fc * -0.1 * d)},${f(by - 0.02 * d)} h${f(fc * 0.75 * d)} q${f(fc * 0.05 * d)},${f(0.06 * d)} 0,${f(0.07 * d)} h${f(-fc * 0.75 * d)} Z`, c2);
        }
      }
      if (A.lamp) {
        const byLamp = hc - (A.beanie ? 0.22 : 0.16) * d;
        const lx = fc * 0.3 * d, ly = byLamp - 0.13 * d;
        fill(fg, `M${f(lx - 0.1 * d)},${f(ly - 0.07 * d)} h${f(0.2 * d)} v${f(0.13 * d)} h${f(-0.2 * d)} Z`, '#2A3340', { rx: f(0.03 * d) });
        if (A.lampBeam !== false) {
          const L = 3.2 * d;
          fill(fg, `M${f(lx)},${f(ly - 0.02 * d)} L${f(lx + fc * L)},${f(ly - 0.55 * d)} L${f(lx + fc * L)},${f(ly + 0.6 * d)} Z`, `url(#${beamGradient(svg, fc)})`);
        }
        fill(fg, ellipse(lx, ly, 0.075 * d, 0.065 * d), LAMP, { filter: `url(#${glowFilter(svg)})` });
      }
      if (A.elder) for (const s of [-1, 1]) stroke(fg, ellipse(P.look * 0.16 * d + s * 0.17 * d, hc + 0.03 * d, 0.11 * d, 0.1 * d), 0.028 * d, FACE);

      // lengan di depan semuanya
      const ag = el('g', { transform: `rotate(${f(P.lean)},0,${f(bottom)})` }, sil);
      const hands = {};
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const sh = shoulder(s), a = P['arm' + k], l = limb(sh.x, sh.y, a[0], a[1], 0.5 * d, 0.48 * d);
        stroke(ag, `M${f(sh.x)},${f(sh.y)} L${f(l.kx)},${f(l.ky)} L${f(l.ex)},${f(l.ey)}`, 0.15 * d);
        fill(ag, ellipse(l.ex, l.ey, 0.09 * d, 0.09 * d), INK);
        hands[k] = l;
      }
      if (P.prop === 'phone') {
        const h = hands.R, pw = 0.16 * d, ph = 0.28 * d;
        el('rect', { x: f(h.ex - pw / 2), y: f(h.ey - ph * 0.8), width: f(pw), height: f(ph), rx: f(0.03 * d), fill: '#22262E' }, ag);
        el('rect', { x: f(h.ex - pw / 2 + 0.015 * d), y: f(h.ey - ph * 0.8 + 0.02 * d), width: f(pw - 0.03 * d), height: f(ph - 0.04 * d), rx: f(0.02 * d), fill: '#CFE6FF', filter: `url(#${glowFilter(svg)})` }, ag);
      }
      return group;
    }
    return { pose, spec: S };
  }

  root.SRig = { make, gait, ACC, EXPR, INK };
})(typeof window !== 'undefined' ? window : globalThis);
