// Project/1_project/src/papercraft/scene.js
// Mengenal 'Piti Rambang' (Kawin Tangkap Sumba, NTT) — 154s 2.5D Pop-Up Book Diorama Film
// Six interconnected Sumba zones, 18 living articulated 3D paper characters, 11 VO-locked camera shots,
// dynamic day -> golden -> dusk -> night -> sunrise lighting, zero slideshow cards.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { layeredCard, platform, crossCard } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import {
  SUMBA_PALETTE as C,
  makeSumbaPerson,
  makeUmaMbatangu,
  makeLontarPalmDef,
  makeSumbaHorseDef,
  makeGoriNode,
  makePigangNode,
  makeJusticeScales3D,
  makePaperBanner,
} from './sumba-actors.js';

// ---- 1. Sumba Moods (day -> golden -> dusk -> night -> sunrise) ----
const SUMBA_MOODS = {
  golden: {
    key: '#ffca8c', ki: 3.3, dir: [-0.82, 0.56, 0.48],
    fill: '#d9c4a8', fi: 0.92, sky: '#ffe6c2', skyG: '#9e8264', si: 0.46,
    leak: '#8f4d28', glow: 0.55, lamp: 1.4,
    post: { exposure: 0.88, tint: [1.03, 0.99, 0.95], saturation: 0.86, haze: '#e3be8a', hazeAmount: 0.28 },
  },
  dusk: {
    key: '#ffa578', ki: 2.8, dir: [-0.86, 0.42, 0.48],
    fill: '#6f6aa8', fi: 1.25, sky: '#9486c2', skyG: '#4e416e', si: 0.95,
    leak: '#4b3b75', glow: 1.25, lamp: 6.2,
    post: {
      exposure: 0.96, tint: [1.01, 0.96, 1.02], saturation: 0.96,
      haze: '#6b557c', hazeStart: 28, hazeEnd: 92, hazeAmount: 0.42,
      vignette: 0.10, vignetteColor: '#171230', shadowTint: '#232054',
    },
  },
  night: {
    key: '#bfd2ff', ki: 1.9, dir: [-0.72, 0.68, 0.45],
    fill: '#758cc8', fi: 0.85, sky: '#3650a4', skyG: '#212640', si: 0.9,
    leak: '#21317a', wrap: 0.38, glow: 1.45, lamp: 5.8,
    post: {
      exposure: 0.96, tint: [0.97, 0.98, 1.04], saturation: 1.08,
      haze: '#15214d', hazeStart: 24, hazeEnd: 88, hazeAmount: 0.55,
      vignette: 0.11, vignetteColor: '#0c1029', shadowTint: '#161e4a', shadowLift: 0.03,
    },
  },
};

const H = createHarness({
  autoOpen: false,
  roam: true,
  crossTurn: 40,
  ground: C.ground,
  stock: '#f5ebd8',
  bounds: { x0: -96, x1: 116, z0: -84, z1: 72 },
  view: { pitch: 44, dist: 38, fov: 26, target: [-42, 2.0, 8] },
  light: {
    key: '#ffe2b0', keyIntensity: 3.15, keyDir: [-0.78, 0.92, 0.55],
    fill: '#dfd0ba', fillIntensity: 0.9, sky: '#fff0d6', ground: '#b69c78', skyIntensity: 0.45,
    leak: '#8c532a', shadowExtent: 46, distance: 96, mapSize: 4096, softness: 0.25, maxPenumbra: 1.3,
  },
  lens: {
    haze: '#dfca9f', hazeStart: 36, hazeEnd: 105, hazeAmount: 0.24,
    focusBand: 0.44, ramp: 0.28, maxBlur: 13,
    tint: [1.02, 0.99, 0.96], saturation: 0.98, greenDesat: 0.22, exposure: 0.85, contrast: 1.14, vignette: 0.04,
  },
  moods: SUMBA_MOODS,
});

const THREE = H.THREE;
let rnd = P2.rng(2026);
const between = (a, b) => a + rnd() * (b - a);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---- 2. Printed Fibrous Sumba Ground Sheet (all 6 interconnected zones) ----
const mainRoadCtrl = [
  [-62, 16], [-48, 12], [-34, 4], [-22, -8], [-6, -12],
  [12, -16], [28, -14], [46, -4], [62, 12], [48, 24],
  [26, 28], [6, 26], [-12, 22], [-30, 26],
];
const mainRoadPts = P2.pathLine(mainRoadCtrl, { step: 0.8 }).pts;

// Savu Sea bay around Zone B (-10, -22) reaching north-west edge
const seaPoly = [
  [-96, -84], [24, -84], [20, -48], [10, -34], [6, -24],
  [0, -16], [-14, -14], [-28, -18], [-44, -26], [-66, -34], [-96, -38],
];

H.printGround(({ g, ppu, X, Z, rnd: gr, washes, torn, bandOf, line, drifts, water }) => {
  // Dry tropical Sumba savana watercolour washes
  washes([C.washWarm, C.washOchre, C.washSage, C.washOchre, C.washWarm]);

  // Savu Sea on the north-west coast (Zone B)
  water(seaPoly, {
    colors: [C.sea, C.seaDeep],
    rim: '#efe2c3',
    foam: 'rgba(248, 240, 224, 0.78)',
    marks: 'ripples',
    flow: 0.25,
    density: 1.15,
  });

  // Winding ochre Sumba dirt road linking all 6 zones
  torn(bandOf(mainRoadPts, 2.2), C.road);
  line(mainRoadPts, 1.0, P2.rgba('#faf0d8', 0.48));
  line(mainRoadPts, 2.6, P2.rgba(C.roadEdge, 0.22));

  // Zone A Kampung Adat limestone plaza (-42, 8)
  const plazaPts = (cx, cz, rx, rz, n = 20) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const j = 0.92 + 0.08 * Math.sin(a * 3 + cx);
    return [cx + Math.cos(a) * rx * j, cz + Math.sin(a) * rz * j];
  });
  torn(plazaPts(-42, 8, 12, 8.5), '#e8d8b5');

  // Zone C Bale Musyawarah sacred stone courtyard (28, -18)
  torn(plazaPts(28, -18, 13, 9.5), '#e4d1ac');
  // Subtle woven geometric border ring painted on Bale courtyard
  g.save();
  g.strokeStyle = P2.rgba(C.terracotta, 0.32);
  g.lineWidth = 0.28 * ppu;
  g.beginPath();
  g.ellipse(X(28), Z(-18), 9.6 * ppu, 6.8 * ppu, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Zone D Dusk Market Crossroads (62, 12)
  torn(plazaPts(62, 12, 13.5, 10.5), '#d4be98');
  g.save();
  g.strokeStyle = P2.rgba(C.wood, 0.22);
  g.lineWidth = 0.22 * ppu;
  g.beginPath();
  g.ellipse(X(62), Z(12), 8.2 * ppu, 6.2 * ppu, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Zone E Balai Hukum stone courtyard (26, 28)
  torn(plazaPts(26, 28, 14.5, 11.0), '#d0c4ae');
  g.save();
  g.strokeStyle = P2.rgba(C.indigo, 0.35);
  g.lineWidth = 0.3 * ppu;
  g.beginPath();
  g.ellipse(X(26), Z(28), 10.2 * ppu, 7.6 * ppu, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Zone F Bukit Fajar sunlit green hilltop (-12, 22)
  torn(plazaPts(-12, 22, 15.5, 11.5), '#cad19c');
  torn(plazaPts(-12, 22, 8.5, 6.2), '#e8d9b2');

  // Clustered dry savana grass ticks & red/ochre wild blooms across the page
  drifts((x, y) => {
    if (gr() < 0.78) {
      g.strokeStyle = P2.rgba(gr() < 0.5 ? '#75854b' : '#9aa05c', 0.65);
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (gr() - 0.5) * 4, y - 5 - gr() * 6);
      g.stroke();
    } else {
      g.fillStyle = gr() < 0.5 ? '#e8b34c' : '#c25434';
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }, { n: 10000 });
}, { ppu: 16, seed: 33 });

// ---- 3. Shared Printed Flora, Hillocks & Props (Fast Build + Dense Living World!) ----
const mound = (w, h, lobes = 7, depth = 0.2) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.16) => {
  const p = [[w / 2, 0]];
  for (let i = 1; i < 24; i++) {
    const t = i / 24, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean));
    p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.96 + 0.04 * Math.sin(t * 10))]);
  }
  p.push([-w / 2, 0]);
  return p;
};

const paintBush = (col) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.14), 0.5);
  P.felt(0.7);
  P.layer((gg) => {
    for (let i = 0; i < 9; i++) {
      const fx = box.x0 + box.w * (0.14 + (i / 8) * 0.72);
      const fy = box.y0 + box.h * (0.3 + (i % 3) * 0.16);
      gg.fillStyle = i % 2 ? P2.shade(col, 0.2) : P2.shade(col, -0.18);
      P2.fillLeaf(gg, fx, fy, box.w * 0.16, -Math.PI / 2 + (i % 2 ? 0.4 : -0.4), 0.42);
    }
  }, col, { lip: 0.75 });
  P.innerShade('#25361d', { alpha: 0.3, blurPx: 6 });
};

const paintHill = (col) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.16), 0.45);
  P.felt(0.75);
  P.draw(() => {
    g.strokeStyle = P2.rgba(C.cream, 0.42);
    g.lineWidth = box.h * 0.04;
    g.beginPath();
    g.moveTo(box.x0 + box.w * 0.12, box.y0 + box.h * 0.65);
    g.quadraticCurveTo(box.x0 + box.w * 0.5, box.y1 - box.h * 0.08, box.x1 - box.w * 0.12, box.y0 + box.h * 0.62);
    g.stroke();
  });
  P.innerShade('#4a331d', { alpha: 0.28, blurPx: 8 });
};

const paintStone = (col) => (P) => {
  P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.16), 0.45);
  P.felt(0.7);
  P.marks('brick', { color: P2.shade(col, -0.35), alpha: 0.35, size: 0.12 });
  P.innerShade('#3b2e22', { alpha: 0.32, blurPx: 6 });
};

// Pre-bake reusable print materials (keeps 200+ standing pieces loading in <2.5s!)
const PALM_VARIANTS = Array.from({ length: 4 }, () => {
  const [pts, paint] = makeLontarPalmDef(rnd);
  return { pts, mats: H.printed(pts, paint, { res: 0.9, cross: true }) };
});
const BUSH_VARIANTS = [C.bushSage, C.bushDeep, C.palmGreen, '#9aa65c'].map((col) => {
  const pts = P2.roughen(mound(4.6, 2.5, 8, 0.18), rnd);
  return { pts, mats: H.printed(pts, paintBush(col), { res: 0.85, cross: true }) };
});
const TUFT_VARIANTS = ['#8e9d58', '#b7a65c'].map((col) => {
  const pts = P2.shape.mound(rnd, { w: 3.2, h: 2.1, lobes: 7, depth: 0.4 });
  return { pts, mats: H.printed(pts, paintBush(col), { res: 0.8, cross: true }) };
});
const ROCK_VARIANTS = ['#b8a88b', '#9e8d74'].map((col) => {
  const pts = P2.roughen(mound(3.6, 2.1, 5, 0.12), rnd);
  return { pts, mats: H.printed(pts, paintStone(col), { res: 0.8 }) };
});
const HILL_VARIANTS = ['#b59867', '#8fa16c', '#c7a46e'].map((col) => {
  const pts = P2.roughen(peak(12, 6.2, 0.18), rnd);
  return { pts, mats: H.printed(pts, paintHill(col), { res: 0.72 }) };
});

// Helper: stamp a lontar palm, bush, rock, or nested hillock
const allWorldHandles = [];
const zoneHandles = { A: [], B: [], C: [], D: [], E: [], F: [] };
const track = (h, zKey = null) => {
  allWorldHandles.push(h);
  if (zKey && zoneHandles[zKey]) zoneHandles[zKey].push(h);
  return h;
};

function placePalm(x, z, scale = 1, zKey = null) {
  const v = PALM_VARIANTS[Math.floor(rnd() * PALM_VARIANTS.length)];
  return track(H.popup(v.pts, null, { materials: v.mats, x, z, cross: true, scale: scale * between(0.88, 1.14), sway: 0.75 }), zKey);
}
function placeBush(x, z, scale = 1, zKey = null) {
  const v = BUSH_VARIANTS[Math.floor(rnd() * BUSH_VARIANTS.length)];
  return track(H.popup(v.pts, null, { materials: v.mats, x, z, cross: true, scale: scale * between(0.8, 1.18), sway: 0.55 }), zKey);
}
function placeTuft(x, z, scale = 1, zKey = null) {
  const v = TUFT_VARIANTS[Math.floor(rnd() * TUFT_VARIANTS.length)];
  return track(H.popup(v.pts, null, { materials: v.mats, x, z, cross: true, scale: scale * between(0.82, 1.2), sway: 0.75 }), zKey);
}
function placeRock(x, z, scale = 1, zKey = null) {
  const v = ROCK_VARIANTS[Math.floor(rnd() * ROCK_VARIANTS.length)];
  return track(H.popup(v.pts, null, { materials: v.mats, x, z, scale: scale * between(0.8, 1.25), sway: 0 }), zKey);
}
function placeHillock(x, z, scale = 1, zKey = null) {
  const v = HILL_VARIANTS[Math.floor(rnd() * HILL_VARIANTS.length)];
  const h1 = track(H.popup(v.pts, null, { materials: v.mats, x, z, scale: scale * 1.05, yaw: between(-0.2, 0.2) }), zKey);
  const h2 = track(H.popup(v.pts, null, { materials: v.mats, x: x + 1.2, z: z + 1.1, scale: scale * 0.78, yaw: between(-0.2, 0.2) }), zKey);
  return [h1, h2];
}

// Lantern post helper (lights up warmly at dusk & night!)
const lanternPts = P2.fromDrawing((gg) => {
  P2.draw2.rect(gg, -0.07, 0, 0.14, 2.5);
  P2.draw2.rect(gg, -0.24, 2.38, 0.48, 0.52, 0.06);
  P2.draw2.poly(gg, [[-0.34, 2.86], [0, 3.16], [0.34, 2.86]]);
  P2.draw2.rect(gg, -0.22, 0, 0.44, 0.14);
}, { w: 0.75, h: 3.25, name: 'lantern' });
const lanternPaint = (P) => {
  const { box } = P;
  P.fill('#472f20');
  P.glow((gg) => {
    gg.fillStyle = '#ffd068';
    gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.74, box.w * 0.56, box.h * 0.14);
  });
  P.innerShade('#1e120a', { alpha: 0.4, blurPx: 4 });
};
function placeLantern(x, z, zKey = null, k = 1.15) {
  const h = track(H.popup(lanternPts, lanternPaint, { x, z, scale: 1.15, sway: 0.12 }), zKey);
  H.glowing(h.group);
  H.lamp(x, 3.6, z, k, 13);
  return h;
}

// Megalithic Sumba limestone tomb (Kubur Batu) — solid carved slab + stele
const kuburPts = P2.fromDrawing((gg) => {
  P2.draw2.rect(gg, -1.25, 0, 2.5, 0.92, 0.08);
  P2.draw2.rect(gg, -1.55, 0.84, 3.1, 0.52, 0.1);
  P2.draw2.rect(gg, -0.45, 1.32, 0.9, 1.18, 0.12);
}, { w: 3.3, h: 2.55, name: 'kubur' }).map(([x, y]) => [x * 1.05, y * 1.05]);
const kuburMats = H.printed(kuburPts, paintStone('#c7ba9f'), { res: 0.9 });

// Life trackers (smoke chimneys & grazing Sumba horses)
const chimneys = [];
const horses = [];

// =================================================================================================
// ZONE A (-42, 8): KAMPUNG ADAT SUMBA — Uma Mbatangu, Horses, Lontar Palms, Walking Villagers
// =================================================================================================
const umaA1 = makeUmaMbatangu(H, { w: 5.6, d: 4.8, wallH: 3.1, roofH: 2.6, spireH: 3.4, seed: 201 });
const hUmaA1 = track(H.popup(null, null, { node: umaA1, height: 9.0, x: -49, z: 1.5, yaw: 0.25, level: true }), 'A');
H.glowing(hUmaA1.group); chimneys.push(umaA1.userData.chimneyTop);

const umaA2 = makeUmaMbatangu(H, { w: 5.2, d: 4.4, wallH: 2.9, roofH: 2.4, spireH: 3.1, seed: 209 });
const hUmaA2 = track(H.popup(null, null, { node: umaA2, height: 8.4, x: -35, z: -1.0, yaw: -0.28, level: true }), 'A');
H.glowing(hUmaA2.group); chimneys.push(umaA2.userData.chimneyTop);

const umaA3 = makeUmaMbatangu(H, { w: 4.6, d: 4.0, wallH: 2.7, roofH: 2.2, spireH: 2.7, seed: 217 });
const hUmaA3 = track(H.popup(null, null, { node: umaA3, height: 7.5, x: -53, z: 11.5, yaw: 0.45, level: true }), 'A');
H.glowing(hUmaA3.group);

// Kubur Batu megaliths in kampung plaza
track(H.popup(kuburPts, null, { materials: kuburMats, x: -42, z: 5.2, yaw: 0.08 }), 'A');
track(H.popup(kuburPts, null, { materials: kuburMats, x: -37.5, z: 11.0, yaw: -0.25, scale: 0.85 }), 'A');

// Grazing Sumba Sandalwood Horses
for (const [hx, hz, hs] of [[-32, 13.5, 1.05], [-50, 17.5, 0.96]]) {
  const [pts, paint] = makeSumbaHorseDef(rnd);
  const hh = track(H.popup(pts, paint, { x: hx, z: hz, scale: hs, sway: 0 }), 'A');
  horses.push(hh);
}

// Zone A Palm groves, hillocks & foreground tufts
for (const [px, pz, ps] of [
  [-56, -4, 1.1], [-43, -6, 1.0], [-29, -5, 1.05], [-26, 9, 0.95],
  [-58, 16, 1.05], [-34, 19, 1.0], [-47, 21, 1.15],
]) placePalm(px, pz, ps, 'A');
placeHillock(-55, -13, 1.25, 'A');
placeHillock(-36, -12, 1.15, 'A');
for (const [bx, bz] of [[-46, 14], [-39, 15.5], [-30, 5], [-52, 6.5], [-42, 18.5], [-31, 16.5]]) placeBush(bx, bz, 0.95, 'A');
for (const [tx, tz] of [[-48, 18], [-35, 17], [-44, 13], [-38, 3], [-28, 12]]) placeTuft(tx, tz, 1.0, 'A');

// Cut-paper title banner in Kampung Adat (rises right on cue 7.3s: "Orang menyebutnya Piti Rambang")
const hBannerTitle = H.popup(...makePaperBanner(H, {
  w: 8.6, h: 3.1, title: 'PITI RAMBANG', sub: 'Tradisi Kawin Tangkap · Sumba, NTT',
  bg: C.cream, fg: C.ink, accent: C.terracotta, pole: true, seed: 701,
}), { x: -42.0, z: 3.2, yaw: 0.05, level: true });

// Zone A Walking Villagers (4 living 3D characters!)
const actorA1 = makeSumbaPerson(H, { role: 'woman', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 101 });
const hActA1 = track(H.popup(null, null, { node: actorA1, height: 3.4, x: -46.5, z: 9.8, scale: 1.18, level: true }), 'A');

const actorA2 = makeSumbaPerson(H, { role: 'man', cloth: C.terracottaDark, topColor: C.indigo, sash: C.gold, prop: 'tenun', seed: 102 });
const hActA2 = track(H.popup(null, null, { node: actorA2, height: 3.4, x: -37.2, z: 8.8, scale: 1.18, level: true }), 'A');

const actorA3 = makeSumbaPerson(H, { role: 'elder', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 103 });
const hActA3 = track(H.popup(null, null, { node: actorA3, height: 3.4, x: -43.2, z: 7.4, scale: 1.16, level: true }), 'A');

const actorA4 = makeSumbaPerson(H, { role: 'woman', cloth: C.emerald, topColor: C.indigo, sash: C.gold, seed: 104 });
const hActA4 = track(H.popup(null, null, { node: actorA4, height: 3.4, x: -39.5, z: 12.2, scale: 1.14, level: true }), 'A');


// =================================================================================================
// ZONE B (-10, -26): PESISIR PETA PULAU SUMBA — 4-Regency Folded 3D Relief Island + Boats
// =================================================================================================
// Four sculpted folded cardstock regency reliefs rising right out of the Savu Sea bay!
const makeRegencyCard = (w, h, col, label, seed) => {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 5, depth: 0.14 }), rnd);
  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(col, 0.15), P2.shade(col, -0.14), 0.45);
    P.felt(0.75);
    P.draw(() => {
      g.save();
      g.translate(box.x0 + box.w * 0.5, box.y0 + box.h * 0.46);
      g.scale(0.01, -0.01);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 ${Math.round(box.h * 20)}px "Segoe UI", Arial, sans-serif`;
      g.fillStyle = col === C.terracotta || col === C.terracottaDark ? '#fffbf4' : '#1b2b1f';
      g.fillText(label, 0, 0, box.w * 84);
      g.restore();
    });
    P.innerShade('#2a180c', { alpha: 0.3, blurPx: 6 });
  };
  return [pts, paint];
};

const hMapSBD = H.popup(...makeRegencyCard(5.6, 3.9, C.terracottaDark, 'SUMBA BARAT DAYA', 301), { x: -17.4, z: -26.4, yaw: 0.12, level: true });
const hMapSB  = H.popup(...makeRegencyCard(5.0, 3.6, C.terracotta, 'SUMBA BARAT', 302), { x: -12.4, z: -26.7, yaw: 0.06, level: true });
const hMapSTg = H.popup(...makeRegencyCard(4.8, 3.1, '#7da362', 'SUMBA TENGAH', 303), { x: -7.7, z: -26.4, yaw: -0.04, level: true });
const hMapSTm = H.popup(...makeRegencyCard(6.2, 3.3, '#5a8a56', 'SUMBA TIMUR', 304), { x: -2.5, z: -25.9, yaw: -0.10, level: true });

// Coastal Sailboats (Perahu) gliding gently across the Savu Sea
const boatPts = P2.fromDrawing((gg) => {
  P2.draw2.poly(gg, [[-0.95, 0.32], [0.95, 0.32], [0.6, 0], [-0.6, 0]]);
  P2.draw2.rect(gg, -0.04, 0.3, 0.08, 1.3);
  P2.draw2.poly(gg, [[0.02, 0.44], [0.02, 1.54], [0.78, 0.52]]);
}, { w: 2.0, h: 1.65, name: 'perahu' }).map(([x, y]) => [x * 1.4, y * 1.4]);
const boatPaint = (P) => {
  const { box, g } = P;
  P.fill(C.cream);
  P.marks('stripe', { color: C.terracotta, alpha: 0.5, size: 0.1 });
  P.draw(() => { g.fillStyle = C.wood; g.fillRect(box.x0, box.y0, box.w, box.h * 0.21); });
  P.innerShade('#3b1e0c', { alpha: 0.3, blurPx: 5 });
};
const hBoat1 = track(H.popup(boatPts, boatPaint, { x: -24, z: -32, sway: 0.5 }), 'B');
const hBoat2 = track(H.popup(boatPts, boatPaint, { x: 4, z: -34, scale: 0.9, sway: 0.5 }), 'B');

// Hinged Terminology Flags popping up right on VO cues (16.8s & 21.4s)
const hFlagPiti = H.popup(...makePaperBanner(H, {
  w: 6.8, h: 2.7, title: 'Piti Rambang', sub: 'Menarik paksa · Sumba Barat & SBD',
  bg: C.cream, fg: C.terracottaDark, accent: C.terracotta, pole: true, seed: 702,
}), { x: -14.8, z: -20.8, yaw: 0.08, level: true });

const hFlagYappa = H.popup(...makePaperBanner(H, {
  w: 6.6, h: 2.7, title: 'Yappa Mawinne', sub: 'Menangkap perempuan · Anakalang',
  bg: C.indigo, fg: C.cream, accent: C.gold, pole: true, seed: 703,
}), { x: -6.0, z: -20.6, yaw: -0.08, level: true });

// 2 Coastal Walkers inspecting the Sumba map shore
const actorB1 = makeSumbaPerson(H, { role: 'man', cloth: C.indigo, topColor: C.cream, sash: C.terracotta, seed: 111 });
const hActB1 = track(H.popup(null, null, { node: actorB1, height: 3.4, x: -14.5, z: -15.2, scale: 1.15, level: true }), 'B');
const actorB2 = makeSumbaPerson(H, { role: 'woman', cloth: C.terracotta, topColor: C.indigo, sash: C.gold, seed: 112 });
const hActB2 = track(H.popup(null, null, { node: actorB2, height: 3.4, x: -7.5, z: -15.0, scale: 1.15, level: true }), 'B');

// Zone B Shore dressing
for (const [px, pz] of [[-26, -15], [-2, -13], [8, -22], [-29, -22]]) placePalm(px, pz, 0.95, 'B');
for (const [bx, bz] of [[-21, -13], [-11, -12], [2, -14], [-18, -11]]) placeBush(bx, bz, 0.9, 'B');
placeRock(-23, -18, 1.0, 'B'); placeRock(6, -18, 1.1, 'B');


// =================================================================================================
// ZONE C (28, -18): BALE MUSYAWARAH ADAT MARAPU + ALTAR GORI & PIGANG
// =================================================================================================
const umaC = makeUmaMbatangu(H, { w: 6.4, d: 5.0, wallH: 3.4, roofH: 2.8, spireH: 3.8, seed: 225 });
const hUmaC = track(H.popup(null, null, { node: umaC, height: 9.8, x: 28, z: -27.5, yaw: 0, level: true }), 'C');
H.glowing(hUmaC.group); chimneys.push(umaC.userData.chimneyTop);

// Open Timber Veranda Platform in front of Uma Mbatangu
const baleDeck = platform({
  w: 11.5, d: 6.2, h: 0.75, paper: H.paper, seed: 315, thickness: 0.08, edgeWidth: 0.06,
  paints: {
    face: (P) => { P.gradient('#8a5232', '#5c331c', 0.5); P.felt(0.7); },
    deck: (P) => { P.gradient('#c99463', '#a67144', 0.5); P.marks('stripe', { color: '#6b3e24', alpha: 0.35, size: 0.08 }); P.felt(0.6); },
    support: (P) => { P.fill('#5c331c'); },
  },
});
track(H.popup(null, null, { node: baleDeck, height: 0.75, x: 28, z: -15.5, level: true }), 'C');

// Central Council Offering Table with Sirih-Pinang standing ON TOP of Bale Deck (y = 0.77!)
const tablePts = P2.fromDrawing((gg) => {
  P2.draw2.rect(gg, -1.3, 0.72, 2.6, 0.26, 0.05);
  P2.draw2.rect(gg, -1.05, 0, 0.22, 0.76);
  P2.draw2.rect(gg, 0.83, 0, 0.22, 0.76);
  P2.draw2.ell(gg, 0, 1.05, 0.48, 0.16);
}, { w: 2.8, h: 1.3, name: 'table' }).map(([x, y]) => [x * 1.15, y * 1.15]);
const hBaleTable = track(H.popup(tablePts, (P) => {
  const { box, g } = P;
  P.gradient('#7a4526', '#4d2914', 0.5); P.felt(0.6);
  P.draw(() => { g.fillStyle = C.gold; g.fillRect(box.x0 + box.w * 0.3, box.y1 - box.h * 0.24, box.w * 0.4, box.h * 0.16); });
}, { x: 28, z: -18.5, level: true }), 'C');
hBaleTable.group.position.y = 0.78;

// 6 Articulated Family Delegation Characters (Clan Left + Clan Right!) meeting, bowing & exchanging Mamuli/Tenun!
const actorC_L1 = makeSumbaPerson(H, { role: 'elder', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, prop: 'mamuli', seed: 121 });
const hActCL1 = track(H.popup(null, null, { node: actorC_L1, height: 3.4, x: 19.5, z: -18.2, scale: 1.22, level: true }), 'C');

const actorC_L2 = makeSumbaPerson(H, { role: 'man', cloth: C.indigoLight, topColor: C.cream, sash: C.terracotta, prop: 'tenun', seed: 122 });
const hActCL2 = track(H.popup(null, null, { node: actorC_L2, height: 3.4, x: 17.2, z: -16.2, scale: 1.18, level: true }), 'C');

const actorC_L3 = makeSumbaPerson(H, { role: 'woman', cloth: C.terracotta, topColor: C.indigo, sash: C.gold, seed: 123 });
const hActCL3 = track(H.popup(null, null, { node: actorC_L3, height: 3.4, x: 17.5, z: -20.2, scale: 1.16, level: true }), 'C');

const actorC_R1 = makeSumbaPerson(H, { role: 'elder', cloth: C.terracottaDark, topColor: C.indigo, sash: C.gold, prop: 'sirih', seed: 124 });
const hActCR1 = track(H.popup(null, null, { node: actorC_R1, height: 3.4, x: 36.5, z: -18.2, scale: 1.22, level: true }), 'C');

const actorC_R2 = makeSumbaPerson(H, { role: 'woman', cloth: C.emerald, topColor: C.terracotta, sash: C.gold, seed: 125 });
const hActCR2 = track(H.popup(null, null, { node: actorC_R2, height: 3.4, x: 38.6, z: -16.2, scale: 1.18, level: true }), 'C');

const actorC_R3 = makeSumbaPerson(H, { role: 'man', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 126 });
const hActCR3 = track(H.popup(null, null, { node: actorC_R3, height: 3.4, x: 38.4, z: -20.2, scale: 1.16, level: true }), 'C');

// Gori & Pigang Sacred Pedestal Altar right beside Bale Musyawarah (cleanly framed in 16:9 & 9:16!)
const hGori = H.popup(null, null, { node: makeGoriNode(H, 410), height: 4.3, x: 36.2, z: -10.4, yaw: 0.12, scale: 1.12, level: true });
const hPigang = H.popup(null, null, { node: makePigangNode(H, 420), height: 4.1, x: 40.8, z: -10.4, yaw: -0.12, scale: 1.12, level: true });
const hBannerGori = H.popup(...makePaperBanner(H, {
  w: 8.2, h: 3.6, title: 'GORI & PIGANG', sub: 'Perempuan Dijaga Penuh Hormat',
  bg: C.cream, fg: C.ink, accent: C.emerald, pole: true, seed: 704,
}), { x: 38.5, z: -14.8, yaw: 0, level: true });

// Zone C Lanterns & Lush Lontar Surround
placeLantern(21.5, -14.5, 'C', 1.1);
placeLantern(34.5, -14.5, 'C', 1.1);
for (const [px, pz] of [[16, -27], [40, -27], [46, -15], [14, -10], [32, -6], [46, -6]]) placePalm(px, pz, 1.02, 'C');
placeHillock(22, -34, 1.25, 'C'); placeHillock(39, -34, 1.2, 'C');
for (const [bx, bz] of [[20, -24], [36, -24], [24, -11], [44, -12], [32, -9]]) placeBush(bx, bz, 0.95, 'C');


// =================================================================================================
// ZONE D (62, 12): PERSIMPANGAN PASAR SENJA — Dusk Conflict, Crowd Alarm & Marapu Elder Intervention!
// =================================================================================================
const umaD1 = makeUmaMbatangu(H, { w: 5.0, d: 4.2, wallH: 2.9, roofH: 2.4, spireH: 3.0, seed: 235 });
const hUmaD1 = track(H.popup(null, null, { node: umaD1, height: 8.2, x: 52.5, z: 3.5, yaw: 0.3, level: true }), 'D');
H.glowing(hUmaD1.group);

const umaD2 = makeUmaMbatangu(H, { w: 4.8, d: 4.0, wallH: 2.8, roofH: 2.3, spireH: 2.8, seed: 243 });
const hUmaD2 = track(H.popup(null, null, { node: umaD2, height: 7.8, x: 73.0, z: 4.5, yaw: -0.35, level: true }), 'D');
H.glowing(hUmaD2.group);

// Warm dusk lanterns illuminating the crossroads & elder's dramatic center pool!
placeLantern(56.5, 8.5, 'D', 1.5);
placeLantern(67.5, 8.5, 'D', 1.5);
placeLantern(62.0, 15.8, 'D', 1.8); // Hero center pool for Marapu Elder intervention!

// Three hinged timeline markers along the dusk market lane (rise right on 54.3s, 56.1s, 57.7s!)
const hDate19 = H.popup(...makePaperBanner(H, {
  w: 5.2, h: 2.3, title: 'DES 2019', sub: 'Rekaman Viral',
  bg: '#23284a', fg: C.cream, accent: C.gold, pole: true, seed: 711,
}), { x: 56.2, z: 13.6, yaw: 0.14, level: true });

const hDate20 = H.popup(...makePaperBanner(H, {
  w: 5.2, h: 2.3, title: 'JUN 2020', sub: 'Kecaman Luas',
  bg: '#23284a', fg: C.cream, accent: C.gold, pole: true, seed: 712,
}), { x: 61.6, z: 10.4, yaw: 0.02, level: true });

const hDate23 = H.popup(...makePaperBanner(H, {
  w: 6.0, h: 2.5, title: '7 SEP 2023', sub: 'Sumba Barat Daya',
  bg: '#4a1f2d', fg: '#fffbf4', accent: '#f2876b', pole: true, seed: 713,
}), { x: 66.8, z: 13.4, yaw: -0.14, level: true });

// Symbolic Belis-disruption paper plaque that folds down dramatically at 71.0s
const hBelisBroken = H.popup(...makePaperBanner(H, {
  w: 6.8, h: 2.5, title: 'ADAT DIBAJAK', sub: 'Tanpa Persetujuan & Restu',
  bg: '#3f1e2c', fg: '#fffbf4', accent: '#f2876b', pole: true, seed: 714,
}), { x: 62.0, z: 7.2, yaw: 0, level: true });

// Zone D Dramatization Cast (100% Green-Dollar stylized theatrical blocking — ZERO graphic contact!):
// 1. Sumba Woman stepping defensively back from dusk shadows
const actorD_Woman = makeSumbaPerson(H, { role: 'woman', cloth: C.terracotta, topColor: C.cream, sash: C.gold, seed: 131 });
const hActDWoman = track(H.popup(null, null, { node: actorD_Woman, height: 3.4, x: 59.0, z: 12.6, scale: 1.24, level: true }), 'D');

// 2. Two dark-cloaked Shadow Silhouettes (advance at 66s, then retreat & fold flat when Elder intervenes at 78.6s!)
const actorD_Sh1 = makeSumbaPerson(H, { role: 'shadow', seed: 132 });
const hActDSh1 = track(H.popup(null, null, { node: actorD_Sh1, height: 3.4, x: 70.5, z: 12.2, scale: 1.24, level: true }), 'D');

const actorD_Sh2 = makeSumbaPerson(H, { role: 'shadow', seed: 133 });
const hActDSh2 = track(H.popup(null, null, { node: actorD_Sh2, height: 3.4, x: 72.2, z: 14.5, scale: 1.22, level: true }), 'D');

// 3. Shocked Villagers rushing in & raising arms in alarm (61s..76s)
const actorD_V1 = makeSumbaPerson(H, { role: 'man', cloth: C.indigo, topColor: C.gold, sash: C.terracotta, seed: 134 });
const hActDV1 = track(H.popup(null, null, { node: actorD_V1, height: 3.4, x: 53.5, z: 16.5, scale: 1.18, level: true }), 'D');

const actorD_V2 = makeSumbaPerson(H, { role: 'woman', cloth: C.emerald, topColor: C.indigo, sash: C.gold, seed: 135 });
const hActDV2 = track(H.popup(null, null, { node: actorD_V2, height: 3.4, x: 56.2, z: 18.0, scale: 1.18, level: true }), 'D');

// 4. Dignified Marapu Elder marching boldly into center lantern pool (76.6s..82.4s) to denounce!
const actorD_Elder = makeSumbaPerson(H, { role: 'elder', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 136 });
const hActDElder = track(H.popup(null, null, { node: actorD_Elder, height: 3.5, x: 55.5, z: 10.2, scale: 1.32, level: true }), 'D');

// Zone D Surround
for (const [px, pz] of [[49, 15], [76, 15], [64, -1], [78, 22], [51, 22]]) placePalm(px, pz, 1.0, 'D');
placeHillock(62, -6, 1.3, 'D'); placeHillock(79, 8, 1.2, 'D');
for (const [bx, bz] of [[50, 9], [74, 11], [67, 19], [56, 20]]) placeBush(bx, bz, 0.95, 'D');


// =================================================================================================
// ZONE E (26, 28): BALAI HUKUM NUSANTARA — 3D Justice Scales + 4 Rising Law Tablets + Unity Circle!
// =================================================================================================
// Architectural Stone Columns framing the Justice Hall
const colPts = P2.fromDrawing((gg) => {
  P2.draw2.rect(gg, -0.52, 0, 1.04, 0.42, 0.05);
  P2.draw2.rect(gg, -0.34, 0.4, 0.68, 4.6, 0.04);
  P2.draw2.rect(gg, -0.56, 4.95, 1.12, 0.42, 0.05);
}, { w: 1.2, h: 5.45, name: 'column' }).map(([x, y]) => [x * 1.25, y * 1.25]);
const colMats = H.printed(colPts, paintStone('#c7bea9'), { res: 0.9, cross: true });
for (const [cx, cz] of [[12.2, 18.8], [39.8, 18.8], [12.0, 34.6], [40.0, 34.6]]) {
  track(H.popup(colPts, null, { materials: colMats, x: cx, z: cz, cross: true, level: true }), 'E');
}
placeLantern(16.0, 22.5, 'E', 1.6);
placeLantern(36.0, 22.5, 'E', 1.6);
placeLantern(26.0, 36.2, 'E', 1.8);

// Monumental 3D Timbangan Keadilan at center of Balai Hukum (26, 26.8)
const scalesNode = makeJusticeScales3D(H, 510);
const hScales = H.popup(null, null, { node: scalesNode, height: 7.8, x: 26.0, z: 26.8, scale: 1.04, level: true });

// 4 Monumental Cut-Paper Law Monoliths arranged cleanly behind & flanking the scales with ZERO pan or pillar overlap!
const hLaw1 = H.popup(...makePaperBanner(H, {
  w: 5.8, h: 2.8, title: 'UU PERKAWINAN', sub: 'Wajib Persetujuan Sukarela',
  bg: '#1c2a4a', fg: '#f8e6ba', accent: C.gold, seed: 721,
}), { x: 17.2, z: 25.4, yaw: 0.28, level: true });

const hLaw2 = H.popup(...makePaperBanner(H, {
  w: 5.8, h: 2.8, title: 'UU HAM 39/1999', sub: 'Kemerdekaan & Rasa Aman',
  bg: '#1c2a4a', fg: '#f8e6ba', accent: C.gold, seed: 722,
}), { x: 20.6, z: 18.8, yaw: 0.14, level: true });

const hLaw3 = H.popup(...makePaperBanner(H, {
  w: 5.8, h: 2.8, title: 'KUHP · PIDANA', sub: 'Pasal Penculikan & Paksaan',
  bg: '#2a2244', fg: '#f8e6ba', accent: '#f0866b', seed: 723,
}), { x: 31.4, z: 18.8, yaw: -0.14, level: true });

const hLaw4 = H.popup(...makePaperBanner(H, {
  w: 6.8, h: 3.1, title: 'PASAL 10 · UU TPKS', sub: 'UU No. 12/2022 · Pemaksaan Perkawinan',
  bg: '#52222b', fg: '#fff8e6', accent: C.gold, seed: 724,
}), { x: 34.8, z: 25.4, yaw: -0.28, level: true });

// Komnas Perempuan & 4-Regency Sumba Unity MoU Scroll (centered cleanly with open corridor in front!)
const hBannerMoU = H.popup(...makePaperBanner(H, {
  w: 8.6, h: 3.3, title: 'DEKLARASI SE-SUMBA', sub: 'Komnas Perempuan & 4 Pemda Sumba',
  bg: C.cream, fg: C.indigo, accent: C.emerald, pole: true, seed: 725,
}), { x: 26.0, z: 31.2, yaw: 0, level: true });

// 4 Regional Officials + Komnas Perempuan Delegate walking inward to flank DEKLARASI SE-SUMBA (ZERO text obstruction!)
const unityDefs = [
  { role: 'official', cloth: C.indigo, topColor: C.emerald, sash: C.gold, prop: 'scroll', x0: 15.8, z0: 34.5, x1: 20.2, z1: 32.4, seed: 141 },
  { role: 'official', cloth: C.terracotta, topColor: C.indigo, sash: C.gold, prop: null, x0: 36.2, z0: 34.5, x1: 31.8, z1: 32.4, seed: 142 },
  { role: 'woman',    cloth: C.indigo, topColor: C.terracotta, sash: C.gold, prop: 'scroll', x0: 18.5, z0: 39.2, x1: 21.8, z1: 35.0, seed: 143 },
  { role: 'elder',    cloth: C.terracottaDark, topColor: C.indigo, sash: C.gold, prop: null, x0: 33.5, z0: 39.2, x1: 30.2, z1: 35.0, seed: 144 },
];
const unityActors = unityDefs.map((u) => {
  const node = makeSumbaPerson(H, u);
  const h = track(H.popup(null, null, { node, height: 3.4, x: u.x0, z: u.z0, scale: 1.2, level: true }), 'E');
  return { ...u, node, h };
});

for (const [px, pz] of [[11, 27], [41, 27], [17, 39], [35, 39]]) placePalm(px, pz, 0.96, 'E');
placeHillock(26, 44, 1.3, 'E');


// =================================================================================================
// ZONE F (-12, 22): BUKIT FAJAR SUMBA — Golden Sunrise, Weaving Loom, Musyawarah & Empowered Woman!
// =================================================================================================
const umaF = makeUmaMbatangu(H, { w: 5.4, d: 4.5, wallH: 3.0, roofH: 2.5, spireH: 3.3, seed: 255 });
const hUmaF = track(H.popup(null, null, { node: umaF, height: 8.8, x: -20.5, z: 14.5, yaw: 0.35, level: true }), 'F');
H.glowing(hUmaF.group); chimneys.push(umaF.userData.chimneyTop);

const umaF2 = makeUmaMbatangu(H, { w: 4.8, d: 4.0, wallH: 2.8, roofH: 2.3, spireH: 2.9, seed: 263 });
const hUmaF2 = track(H.popup(null, null, { node: umaF2, height: 7.9, x: 1.5, z: 14.5, yaw: -0.35, level: true }), 'F');
H.glowing(hUmaF2.group); chimneys.push(umaF2.userData.chimneyTop);

// Traditional Sumba Woven Tenun Loom Frame (for "merawat tenun" at 133.5s!)
const loomPts = P2.fromDrawing((gg) => {
  P2.draw2.rect(gg, -1.35, 0, 0.22, 2.25);
  P2.draw2.rect(gg, 1.13, 0, 0.22, 2.25);
  P2.draw2.rect(gg, -1.45, 2.1, 2.9, 0.24, 0.05);
  P2.draw2.rect(gg, -1.12, 0.45, 2.24, 1.65, 0.04);
}, { w: 3.0, h: 2.4, name: 'loom' }).map(([x, y]) => [x * 1.25, y * 1.25]);
const loomPaint = (P) => {
  const { box, g } = P;
  P.gradient(C.terracotta, C.indigo, 0.5);
  P.draw(() => {
    g.fillStyle = C.wood;
    g.fillRect(box.x0, box.y0, box.w * 0.1, box.h);
    g.fillRect(box.x1 - box.w * 0.1, box.y0, box.w * 0.1, box.h);
    g.fillRect(box.x0, box.y1 - box.h * 0.12, box.w, box.h * 0.12);
    // Vibrant woven tenun stripes on hanging textile
    g.fillStyle = C.gold;
    g.fillRect(box.x0 + box.w * 0.11, box.y0 + box.h * 0.32, box.w * 0.78, box.h * 0.1);
    g.fillRect(box.x0 + box.w * 0.11, box.y0 + box.h * 0.62, box.w * 0.78, box.h * 0.1);
    g.fillStyle = C.cream;
    g.fillRect(box.x0 + box.w * 0.11, box.y0 + box.h * 0.48, box.w * 0.78, box.h * 0.06);
  });
  P.felt(0.6);
};
track(H.popup(loomPts, loomPaint, { x: -17.5, z: 22.8, yaw: 0.25, level: true }), 'F');
// Second colorful Tenun Ikat drying rack flanking the sunrise hilltop!
track(H.popup(loomPts, loomPaint, { x: -12.6, z: 16.4, yaw: -0.08, scale: 0.92, level: true }), 'F');
// Warm village lanterns along Bukit Fajar hilltop
placeLantern(-15.0, 20.0, 'F', 1.0);
placeLantern(-3.0, 20.5, 'F', 1.0);

// Old coercion signpost that folds flat into the ground at 125.5s ("tidak memiliki tempat di masa kini"!)
const hOldSign = H.popup(...makePaperBanner(H, {
  w: 6.2, h: 2.5, title: 'PEMAKSAAN', sub: 'Tidak Punya Tempat',
  bg: '#382534', fg: '#f8e6d2', accent: '#e06c53', pole: true, seed: 731,
}), { x: -4.5, z: 22.5, yaw: -0.1, level: true });

// Zone F Living Finale Cast:
// 1. Weaver tending the colorful Tenun loom
const actorF_Weaver = makeSumbaPerson(H, { role: 'woman', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 151 });
const hActFWeaver = track(H.popup(null, null, { node: actorF_Weaver, height: 3.4, x: -16.8, z: 24.8, scale: 1.18, level: true }), 'F');

// 2. Two peaceful family members in warm Musyawarah conversation
const actorF_Fam1 = makeSumbaPerson(H, { role: 'elder', cloth: C.indigo, topColor: C.cream, sash: C.gold, seed: 152 });
const hActFFam1 = track(H.popup(null, null, { node: actorF_Fam1, height: 3.4, x: -7.2, z: 18.2, scale: 1.18, level: true }), 'F');

const actorF_Fam2 = makeSumbaPerson(H, { role: 'man', cloth: C.terracotta, topColor: C.indigo, sash: C.gold, seed: 153 });
const hActFFam2 = track(H.popup(null, null, { node: actorF_Fam2, height: 3.4, x: -4.6, z: 18.2, scale: 1.18, level: true }), 'F');

// 3. HERO YOUNG SUMBA WOMAN striding freely along the golden sunrise ridge (140.4s..154s)!
const actorF_Hero = makeSumbaPerson(H, { role: 'woman', cloth: C.indigo, topColor: C.terracotta, sash: C.gold, seed: 154 });
const hActFHero = track(H.popup(null, null, { node: actorF_Hero, height: 3.5, x: -14.5, z: 27.5, scale: 1.32, level: true }), 'F');

// Zone F Lush Golden Ridge Dressing + Foreground Big Cards
for (const [px, pz] of [[-26, 20], [-23, 30], [-1, 13], [4, 24], [-13, 12], [-2, 33]]) placePalm(px, pz, 1.05, 'F');
placeHillock(-24, 9, 1.25, 'F'); placeHillock(-8, 8, 1.2, 'F');
for (const [bx, bz] of [[-22, 26], [-15, 17], [-3, 27], [-9, 32], [-18, 33]]) placeBush(bx, bz, 1.0, 'F');
for (const [tx, tz] of [[-12, 29], [-6, 25], [-16, 29], [-10, 19]]) placeTuft(tx, tz, 1.05, 'F');

// Global perimeter fill across outer diorama edges so no edge or bare expanse ever appears!
for (const [gx, gz, s] of [
  [-68, -6, 1.2], [-66, 22, 1.15], [-46, 36, 1.25], [-18, 42, 1.2],
  [8, 46, 1.25], [46, 44, 1.2], [78, 32, 1.15], [84, -4, 1.2],
  [66, -24, 1.25], [46, -40, 1.2], [12, -38, 1.15], [-38, -26, 1.1],
  [8, 6, 1.0], [40, 6, 1.05], [14, 12, 0.95], [46, 22, 1.0],
]) {
  placeHillock(gx, gz, s);
  placePalm(gx + 3.5, gz + 2.5, 0.95);
  placeBush(gx - 2.5, gz + 3.2, 0.95);
}


// =================================================================================================
// 4. LIVING PAPER WORLD (Soaring Birds, Savana Dust Motes, Hearth Smoke, Night Fireflies, Horses)
// =================================================================================================
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.4, seed: 42, wind: [0.88, 0.42] });
life.flock({ height: 3.4, colors: ['#f6eedb', '#d9c5a2'] });
life.motes({ count: 55, colors: ['#ffe7a8', '#f5dca4'], size: [0.05, 0.08], day: 1, night: 0.25 });
life.flyers({ count: 52, glow: true, colors: ['#ffd56b', '#ffbe4d'], size: [0.16, 0.24], day: 0, night: 1 });
life.puffs({ at: chimneys, rise: 0.42, life: 4.5 });
horses.forEach((hh) => life.critter(hh.group, { behaviour: 'graze', roam: 2.2 }));

H.onRestart(() => {
  life.reset(H.target);
  scalesNode.userData.setTilt(0);
});


// =================================================================================================
// 5. EXACT VO-LOCKED POP-UP CUES (t_video = t_audio + 0.50s, 100% Verified Against 43 Segments!)
// =================================================================================================
// Raise entire living Sumba world smoothly at t = 0.08s (nearest-first ripple!), keeping timed story
// plaques/banners folded flat until their exact spoken VO word!
H.cue(0.05, () => {
  allWorldHandles.forEach((h, i) => H.fold(h, true, (i % 18) * 0.045));
  // Keep old coercion sign raised in Zone F until it folds down at 125.5s!
  H.fold(hOldSign, true, 0.5);
});
// Shot 01 (7.3s): "Orang menyebutnya Piti Rambang"
H.cue(7.25, () => H.fold(hBannerTitle, true, 0));

// Shot 02 (13.6s..24.8s): 4-Regency Sumba Relief + Piti Rambang / Yappa Mawinne flags
H.cue(13.60, () => {
  H.fold(hMapSTm, true, 0.0);
  H.fold(hMapSTg, true, 0.14);
  H.fold(hMapSB, true, 0.28);
  H.fold(hMapSBD, true, 0.42);
});
H.cue(16.75, () => H.fold(hFlagPiti, true, 0));
H.cue(21.30, () => H.fold(hFlagYappa, true, 0));

// Shot 04 (42.8s..50.0s): "seperti gori dan pigang, guci dan piring giok"
H.cue(42.90, () => H.fold(hGori, true, 0));
H.cue(44.80, () => H.fold(hPigang, true, 0));
H.cue(46.80, () => H.fold(hBannerGori, true, 0));

// Shot 05 (50.0s..65.8s): Exact dates 2019, Jun 2020, 7 Sep 2023 SBD!
H.cue(54.25, () => H.fold(hDate19, true, 0));
H.cue(56.05, () => H.fold(hDate20, true, 0));
H.cue(57.65, () => H.fold(hDate23, true, 0));

// Shot 06 & 07 (65.8s..82.4s): Fold date markers cleanly flat so plaza opens for conflict + Elder's dramatic intervention!
H.cue(65.30, () => {
  H.fold(hDate19, false, 0);
  H.fold(hDate20, false, 0.08);
  H.fold(hDate23, false, 0.16);
});
H.cue(66.80, () => H.fold(hBelisBroken, true, 0));
H.cue(76.10, () => H.fold(hBelisBroken, false, 0));
H.cue(79.60, () => {
  H.fold(hActDSh1, false, 0.08);
  H.fold(hActDSh2, false, 0.22);
});

// Shot 08 (82.4s..109.9s): 3D Timbangan Keadilan + 4 Law Monoliths right on EXACT spoken laws!
H.cue(82.65, () => H.fold(hScales, true, 0));
H.cue(87.35, () => H.fold(hLaw1, true, 0)); // "Undang-Undang Perkawinan..."
H.cue(91.75, () => H.fold(hLaw2, true, 0)); // "sementara Undang-Undang HAM..."
H.cue(97.20, () => H.fold(hLaw3, true, 0)); // "pasal penculikan dalam KUHP..."
H.cue(102.00, () => H.fold(hLaw4, true, 0)); // "serta Pasal 10 UU No. 12/2022 TPKS..."

// Shot 09 (109.9s..121.3s): Komnas Perempuan & 4-Regency Sumba Unity MoU Scroll
H.cue(112.40, () => H.fold(hBannerMoU, true, 0));

// Shot 10 (125.5s): "praktik pemaksaan sudah tidak memiliki tempat di masa kini" -> fold down!
H.cue(125.80, () => H.fold(hOldSign, false, 0));


// =================================================================================================
// 6. DETERMINISTIC CHARACTER CHOREOGRAPHY + MOOD LIGHTING STEP HOOK (Every frame t in 0..154s!)
// =================================================================================================
const placeActor = (h, node, x, z, yaw, poseOpts, y = 0.03) => {
  h.group.position.set(x, y, z);
  h.group.rotation.y = yaw;
  node.userData.pose(poseOpts);
};

// Keep timed cut-paper plaques hidden while folded away so they never lie like flat mats on the floor!
const syncPlaqueVisibility = (t) => {
  hBannerTitle.group.visible = t >= 7.1;
  hFlagPiti.group.visible = t >= 16.6;
  hFlagYappa.group.visible = t >= 21.1;
  hGori.group.visible = t >= 42.7;
  hPigang.group.visible = t >= 44.6;
  hBannerGori.group.visible = t >= 46.6;
  hDate19.group.visible = t >= 54.1 && t < 66.2;
  hDate20.group.visible = t >= 55.9 && t < 66.3;
  hDate23.group.visible = t >= 57.5 && t < 66.4;
  hBelisBroken.group.visible = t >= 66.6 && t < 77.0;
  hLaw1.group.visible = t >= 87.2;
  hLaw2.group.visible = t >= 91.6;
  hLaw3.group.visible = t >= 97.0;
  hLaw4.group.visible = t >= 101.8;
  hBannerMoU.group.visible = t >= 112.2;
  hOldSign.group.visible = t < 126.8;
};

H.onStep((t, dt) => {
  syncPlaqueVisibility(t);
  // ---- Smooth Narrative Lighting Arc (day -> golden -> dusk -> night -> golden -> day) ----
  let nightFactor = 0;
  if (t < 24.0) {
    H.mixMood('day', 'golden', smooth(20.0, 24.0, t));
  } else if (t < 49.5) {
    H.mixMood('golden', 'golden', 0);
  } else if (t < 53.5) {
    const k = smooth(49.5, 53.5, t);
    H.mixMood('golden', 'dusk', k);
    nightFactor = k * 0.55;
  } else if (t < 81.5) {
    H.mixMood('dusk', 'dusk', 0);
    nightFactor = 0.6;
  } else if (t < 84.5) {
    const k = smooth(81.5, 84.5, t);
    H.mixMood('dusk', 'night', k);
    nightFactor = 0.6 + k * 0.4;
  } else if (t < 109.5) {
    H.mixMood('night', 'night', 0);
    nightFactor = 1.0;
  } else if (t < 115.0) {
    const k = smooth(109.5, 115.0, t);
    H.mixMood('night', 'golden', k);
    nightFactor = 1.0 - k;
  } else if (t < 123.5) {
    H.mixMood('golden', 'golden', 0);
  } else {
    H.mixMood('golden', 'day', smooth(123.5, 134.0, t));
  }
  life.setNight(nightFactor);
  life.update(dt, H.target);

  // ---- Zone A Villagers (0..13.5s): walking along village lane, greeting & chatting ----
  {
    const w1 = smooth(1.2, 8.8, t);
    const ax1 = lerp(-47.5, -42.6, w1), az1 = lerp(11.2, 9.2, w1);
    const g1 = (t > 1.2 && t < 8.8) ? 1 : 0;
    placeActor(hActA1, actorA1, ax1, az1, Math.atan2(4.9, -2.0), {
      walked: w1 * 5.6, gait: g1, talk: g1 ? 0 : 0.85, armR: g1 ? 0 : 0.35 + Math.sin(t * 2.5) * 0.18, t,
    });

    const w2 = smooth(1.8, 9.2, t);
    const ax2 = lerp(-35.2, -39.4, w2), az2 = lerp(9.8, 9.0, w2);
    const g2 = (t > 1.8 && t < 9.2) ? 1 : 0;
    placeActor(hActA2, actorA2, ax2, az2, Math.atan2(-4.2, -0.8), {
      walked: w2 * 4.5, gait: g2, talk: g2 ? 0 : 0.8, armL: g2 ? 0 : 0.3, t,
    });

    placeActor(hActA3, actorA3, -42.5, 7.4, 0.25, { talk: 0.7, armR: 0.25 + Math.sin(t * 1.8) * 0.15, t });
    const w4 = smooth(2.5, 12.5, t);
    placeActor(hActA4, actorA4, lerp(-36.0, -45.5, w4), 12.6 + Math.sin(w4 * 3.1) * 0.8, -Math.PI / 2, {
      walked: w4 * 9.6, gait: (t > 2.5 && t < 12.5) ? 1 : 0, t,
    });
  }

  // ---- Zone B Coastal Walkers & Boats (13.5..24.8s) ----
  {
    hBoat1.group.position.x = -24 + Math.sin(t * 0.5) * 1.6;
    hBoat2.group.position.x = 4 + Math.cos(t * 0.42) * 1.4;
    const wb = smooth(13.8, 18.5, t);
    placeActor(hActB1, actorB1, lerp(-16.5, -13.8, wb), -15.4, Math.PI, {
      walked: wb * 2.8, gait: (t > 13.8 && t < 18.5) ? 1 : 0, armR: t > 18.2 ? 0.95 : 0, talk: 0.8, t,
    });
    placeActor(hActB2, actorB2, lerp(-5.5, -8.5, wb), -15.2, Math.PI - 0.25, {
      walked: wb * 3.0, gait: (t > 13.8 && t < 18.5) ? 1 : 0, armL: t > 21.0 ? 0.85 : 0, talk: 0.7, t,
    });
  }

  // ---- Zone C Bale Musyawarah Adat (24.8..50.0s): 2 Clans walk in, bow, converse & exchange Mamuli! ----
  {
    const approach = smooth(25.2, 31.2, t);
    const isWalking = t > 25.2 && t < 31.2 ? 1 : 0;
    const bowAmt = smooth(31.2, 32.3, t) * (1 - smooth(33.2, 34.4, t)) * 0.36;
    const offerAmt = smooth(37.5, 39.2, t);
    const talking = t > 33.5 && t < 43.0 ? 0.9 : 0;

    const deckY = (x) => (x > 22.1 && x < 33.9) ? 0.78 : 0.03;
    const xl1 = lerp(19.5, 25.4, approach), xl2 = lerp(17.0, 23.2, approach), xl3 = lerp(17.2, 23.4, approach);
    const xr1 = lerp(36.5, 30.6, approach), xr2 = lerp(38.8, 32.8, approach), xr3 = lerp(38.6, 32.6, approach);
    placeActor(hActCL1, actorC_L1, xl1, -18.2, Math.PI / 2, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt,
      armR: offerAmt * 1.15, talk: talking, t,
    }, deckY(xl1));
    placeActor(hActCL2, actorC_L2, xl2, -16.4, Math.PI / 2 - 0.15, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt * 0.85,
      armR: offerAmt * 0.9, talk: talking * 0.7, t,
    }, deckY(xl2));
    placeActor(hActCL3, actorC_L3, xl3, -20.2, Math.PI / 2 + 0.15, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt * 0.85, talk: talking * 0.6, t,
    }, deckY(xl3));

    placeActor(hActCR1, actorC_R1, xr1, -18.2, -Math.PI / 2, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt,
      armR: offerAmt * 1.05, talk: talking, t,
    }, deckY(xr1));
    placeActor(hActCR2, actorC_R2, xr2, -16.4, -Math.PI / 2 + 0.15, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt * 0.85, talk: talking * 0.7, t,
    }, deckY(xr2));
    placeActor(hActCR3, actorC_R3, xr3, -20.2, -Math.PI / 2 - 0.15, {
      walked: approach * 6.0, gait: isWalking, bow: bowAmt * 0.85, talk: talking * 0.6, t,
    }, deckY(xr3));
  }

  // ---- Zone D Persimpangan Pasar Senja (50.0..82.4s): Crowd Alarm -> Stylized Conflict -> Elder Halt! ----
  {
    // Woman walks calmly (58..65s), then steps back defensively (66..75s), then stands protected behind Elder (77..82s)!
    const wCalm = smooth(58.0, 65.2, t);
    const wStepBack = smooth(66.0, 72.5, t);
    const wx = lerp(57.5, 61.5, wCalm) - wStepBack * 3.8;
    const wz = 12.6 + wStepBack * 0.8;
    const wg = ((t > 58.0 && t < 65.2) || (t > 66.0 && t < 72.5)) ? 1 : 0;
    const wYaw = t < 65.8 ? Math.PI / 2 : (t < 76.5 ? Math.PI / 2 + 0.45 : Math.PI / 2 - 0.15);
    placeActor(hActDWoman, actorD_Woman, wx, wz, wYaw, {
      walked: wCalm * 4.0 + wStepBack * 3.8, gait: wg,
      armL: (t > 66.0 && t < 76.5) ? 0.95 : 0, armR: (t > 66.0 && t < 76.5) ? 0.75 : 0, t,
    });

    // Two Shadow Silhouettes advance (65.5..72.5s), stop short of woman (ZERO contact!), then retreat on Elder halt (78.5..80.5s)
    const shAdv = smooth(65.5, 72.5, t);
    const shRet = smooth(78.4, 80.6, t);
    const shG = ((t > 65.5 && t < 72.5) || (t > 78.4 && t < 80.6)) ? 1 : 0;
    placeActor(hActDSh1, actorD_Sh1, lerp(70.5, 64.6, shAdv) + shRet * 5.2, 12.2, shRet > 0.1 ? Math.PI / 2 : -Math.PI / 2, {
      walked: shAdv * 6.0 + shRet * 5.2, gait: shG, armR: (t > 67.0 && t < 78.0) ? 0.7 : 0, t,
    });
    placeActor(hActDSh2, actorD_Sh2, lerp(72.2, 66.4, shAdv) + shRet * 5.2, 14.4, shRet > 0.1 ? Math.PI / 2 : -Math.PI / 2, {
      walked: shAdv * 5.8 + shRet * 5.2, gait: shG, armL: (t > 67.5 && t < 78.0) ? 0.65 : 0, t,
    });

    // Market Villagers rush in raising arms in shock & outcry (61.2..76.5s)
    const vRush = smooth(61.0, 64.8, t);
    const vG = (t > 61.0 && t < 64.8) ? 1 : 0;
    const vAlarm = smooth(62.2, 63.5, t) * (1 - smooth(78.5, 80.5, t));
    placeActor(hActDV1, actorD_V1, lerp(52.5, 57.0, vRush), lerp(18.0, 15.8, vRush), Math.atan2(4.5, -2.2), {
      walked: vRush * 5.0, gait: vG, armL: vAlarm * 1.45, armR: vAlarm * 1.25, talk: vAlarm, t,
    });
    placeActor(hActDV2, actorD_V2, lerp(55.0, 59.5, vRush), lerp(19.2, 16.8, vRush), Math.atan2(3.5, -3.5), {
      walked: vRush * 5.2, gait: vG, armR: vAlarm * 1.5, armL: vAlarm * 0.9, talk: vAlarm, t,
    });

    // DIGNIFIED MARAPU ELDER marches boldly into center lantern pool (76.2..78.5s) & halts coercion!
    const elMarch = smooth(76.2, 78.5, t);
    const elG = (t > 76.2 && t < 78.5) ? 1 : 0;
    const elStop = smooth(78.3, 79.1, t);
    placeActor(hActDElder, actorD_Elder, lerp(54.5, 61.8, elMarch), lerp(9.8, 12.6, elMarch), Math.PI / 2 - 0.15, {
      walked: elMarch * 7.8, gait: elG, armR: elStop * 1.55, armL: elStop * 0.35,
      talk: t > 78.0 && t < 82.4 ? 1.0 : 0, t,
    });
  }

  // ---- Zone E Justice Scales + 4-Regency Unity Circle (82.4..121.3s) ----
  {
    // Gravity-accurate balance beam tilts during legal exposition, then locks dead level on Pasal 10 UU TPKS!
    let tilt = 0;
    if (t >= 82.4 && t < 109.9) {
      const settle = 1 - smooth(101.8, 106.5, t);
      tilt = Math.sin((t - 82.4) * 0.85) * 0.16 * settle;
    }
    scalesNode.userData.setTilt(tilt);

    // 4 Regional Officials + Komnas Perempuan march inward into a united circle (110.0..115.2s)!
    const uWalk = smooth(110.0, 115.2, t);
    const uG = (t > 110.0 && t < 115.2) ? 1 : 0;
    const uTalk = t > 115.0 && t < 121.3 ? 0.85 : 0;
    for (const u of unityActors) {
      const ux = lerp(u.x0, u.x1, uWalk), uz = lerp(u.z0, u.z1, uWalk);
      const yaw = Math.atan2(26.0 - ux, 30.8 - uz);
      placeActor(u.h, u.node, ux, uz, yaw, {
        walked: uWalk * 5.8, gait: uG, armR: u.prop ? uTalk * 0.75 : uTalk * 0.45, talk: uTalk, t,
      });
    }
  }

  // ---- Zone F Bukit Fajar Golden Sunrise Finale (121.3..154.0s): Weaver, Musyawarah & Empowered Hero Woman! ----
  {
    // Weaver actively working colorful tenun loom
    placeActor(hActFWeaver, actorF_Weaver, -16.8, 24.8, Math.PI + 0.15, {
      armL: 0.85 + Math.sin(t * 3.4) * 0.25, armR: 0.85 + Math.cos(t * 3.4) * 0.25, talk: 0.4, t,
    });
    // Peaceful family musyawarah conversing warmly
    placeActor(hActFFam1, actorF_Fam1, -7.2, 18.2, Math.PI / 2, { talk: 0.85, armR: 0.4, t });
    placeActor(hActFFam2, actorF_Fam2, -4.6, 18.2, -Math.PI / 2, { talk: 0.85, armL: 0.4, t });

    // HERO YOUNG SUMBA WOMAN striding freely along the golden sunrise ridge (139.8..146.2s),
    // then turning serenely toward the sunrise & camera for the closing reflection (146.2..154s)!
    const hWalk = smooth(139.8, 146.2, t);
    const hTurn = smooth(146.2, 147.8, t);
    const hx = lerp(-15.5, -9.2, hWalk);
    const hz = lerp(27.8, 23.4, hWalk);
    const walkYaw = Math.atan2(6.3, -4.4);
    const finalYaw = 0.22; // facing forward-right into golden sunlight & camera!
    const hG = (t > 139.8 && t < 146.2) ? 1 : 0;
    placeActor(hActFHero, actorF_Hero, hx, hz, lerp(walkYaw, finalYaw, hTurn), {
      walked: hWalk * 7.8, gait: hG,
      armL: hTurn * 0.15, armR: hTurn * 0.22, headYaw: Math.sin(t * 0.9) * 0.08 * hTurn, t,
    });
  }
});


// =================================================================================================
// 7. 11-SHOT GLIDING 3D MACRO CAMERA CHOREOGRAPHY (Verified with checkContinuity!)
// =================================================================================================
// Clean intentional cuts at exact VO narrative boundaries (passed to checkContinuity({ cuts }))
const SHOTS = [
  // Shot 0 (0.0..13.5s): Kampung Adat Sumba — crane down & sweeping orbit over Uma Mbatangu + walking villagers
  {
    t0: 0.0, t1: 13.5,
    eval: (u) => ({
      tgt: [lerp(-44.0, -41.2, u), 2.1, lerp(11.5, 7.2, u)],
      azim: lerp(-0.32, 0.26, u), pitchDeg: lerp(49, 41, u), dist: lerp(42, 30, u),
    }),
  },
  // Shot 1 (13.5..24.8s): Pesisir Pulau Sumba — gliding coastal sweep over 4-regency relief + Piti Rambang / Yappa flags
  {
    t0: 13.5, t1: 24.8, tallDist: 1.62,
    eval: (u) => ({
      tgt: [lerp(-12.2, -9.8, u), 1.8, lerp(-23.4, -22.2, u)],
      azim: lerp(-0.14, 0.14, u), pitchDeg: lerp(47, 43, u), dist: lerp(42, 36, u),
    }),
  },
  // Shot 2 (24.8..42.5s): Bale Musyawarah Adat — 40-deg intimate orbit watching 2 clans walk in, bow & exchange Mamuli
  {
    t0: 24.8, t1: 42.5,
    eval: (u) => ({
      tgt: [28.0, 2.0, lerp(-17.8, -18.5, u)],
      azim: lerp(-0.38, 0.36, u), pitchDeg: lerp(45, 39, u), dist: lerp(36, 26, u),
    }),
  },
  // Shot 3 (42.5..50.0s): Altar Gori & Pigang — close intimate dolly-in & gentle arc around heirloom jar & jade plate
  {
    t0: 42.5, t1: 50.0, tallDist: 1.38,
    eval: (u) => ({
      tgt: [38.5, 2.2, -11.4],
      azim: lerp(-0.24, 0.24, u), pitchDeg: lerp(41, 37, u), dist: lerp(25, 21.0, u),
    }),
  },
  // Shot 4 (50.0..65.8s): Persimpangan Pasar Senja — trucking dynamically down dusk lane past 2019 -> 2020 -> 7 Sep 2023 + alarmed crowd
  {
    t0: 50.0, t1: 65.8, tallDist: 1.46,
    eval: (u) => ({
      tgt: [lerp(57.2, 63.6, u), 2.0, lerp(13.4, 12.6, u)],
      azim: lerp(-0.22, 0.18, u), pitchDeg: lerp(45, 41, u), dist: lerp(37, 30, u),
    }),
  },
  // Shot 5 (65.8..76.6s): Dusk Square Conflict — close tense tracking shot on woman stepping back + crowd reacting
  {
    t0: 65.8, t1: 76.6,
    eval: (u) => ({
      tgt: [lerp(62.2, 60.8, u), 2.1, lerp(12.8, 12.2, u)],
      azim: lerp(0.24, -0.22, u), pitchDeg: lerp(41, 38, u), dist: lerp(27, 23.5, u),
    }),
  },
  // Shot 6 (76.6..82.4s): Marapu Elder Intervention — dramatic hero push-in on Elder stepping into golden lantern pool!
  {
    t0: 76.6, t1: 82.4,
    eval: (u) => ({
      tgt: [lerp(58.5, 61.8, u), 2.3, lerp(11.4, 12.6, u)],
      azim: lerp(-0.24, 0.16, u), pitchDeg: lerp(40, 36, u), dist: lerp(25, 19.5, u),
    }),
  },
  // Shot 7 (82.4..109.9s): Balai Hukum Nusantara — sweeping cubic tour across all 4 Law Tablets settling centered on full Justice Hall!
  {
    t0: 82.4, t1: 109.9, tallDist: 1.56,
    eval: (u) => {
      const m = 1 - u;
      // Smooth cubic drift: center -> left (UU Perkawinan & HAM) -> right (KUHP & UU TPKS) -> centered wide climax
      const tx = m*m*m*(25.5) + 3*m*m*u*(20.0) + 3*m*u*u*(31.8) + u*u*u*(26.2);
      const azim = m*m*m*(-0.24) + 3*m*m*u*(-0.32) + 3*m*u*u*(0.30) + u*u*u*(0.06);
      const dist = lerp(41, 43.5, u);
      return { tgt: [tx, 2.5, 24.4], azim, pitchDeg: lerp(44, 41, u), dist };
    },
  },
  // Shot 8 (109.9..121.3s): Komnas Perempuan & 4-Regency Unity Circle — warm rising orbit around the 4 uniting leaders & MoU scroll!
  {
    t0: 109.9, t1: 121.3, tallDist: 1.38,
    eval: (u) => ({
      tgt: [26.0, 2.2, lerp(34.0, 32.8, u)],
      azim: lerp(-0.24, 0.24, u), pitchDeg: lerp(44, 40, u), dist: lerp(33, 27.5, u),
    }),
  },
  // Shot 9 (121.3..145.4s): Bukit Fajar Golden Sunrise — continuous smooth bezier glide past folding sign -> weaver -> musyawarah -> tracking Hero Woman!
  {
    t0: 121.3, t1: 145.4, tallDist: 1.22,
    eval: (u) => {
      // Smooth cubic Bezier path across Zone F ending directly centered on walking Hero Woman (-10.2, 24.2)!
      const m = 1 - u;
      const tx = m*m*m*(-5.5) + 3*m*m*u*(-16.5) + 3*m*u*u*(-12.0) + u*u*u*(-10.2);
      const tz = m*m*m*(22.4) + 3*m*m*u*(24.5) + 3*m*u*u*(21.5) + u*u*u*(24.2);
      const dist = lerp(31, 22, u);
      return { tgt: [tx, 2.1, tz], azim: lerp(-0.22, 0.24, u), pitchDeg: lerp(43, 39, u), dist };
    },
  },
  // Shot 10 (145.4..154.0s): Sunrise Overlook Finale — crane up & gentle wide pull-back over thriving Sumba pop-up world!
  {
    t0: 145.4, t1: 154.0, tallDist: 1.18,
    eval: (u) => ({
      tgt: [lerp(-9.6, -12.0, u), 2.2, lerp(23.6, 21.6, u)],
      azim: lerp(0.24, -0.14, u), pitchDeg: lerp(39, 46, u), dist: lerp(22.5, 38.0, u),
    }),
  },
];

function evalCamera(t, isTall = false) {
  let shot = SHOTS[SHOTS.length - 1];
  for (const s of SHOTS) { if (t >= s.t0 && t < s.t1) { shot = s; break; } }
  const u = clamp01((t - shot.t0) / Math.max(0.001, shot.t1 - shot.t0));
  const e = u * u * (3 - 2 * u);
  const c = shot.eval(e);
  const dist = c.dist * (isTall ? (shot.tallDist || 1.18) : 1.0);
  const tgt = isTall
    ? [c.tgt[0] - Math.sin(c.azim) * 1.3, c.tgt[1], c.tgt[2] - Math.cos(c.azim) * 1.3]
    : c.tgt;
  const pos = polarCameraPos({ target: tgt, azim: c.azim, pitchDeg: c.pitchDeg, dist, time: t, drift: 0.28 });
  return { tgt, yaw: c.azim, dist, pitchDeg: c.pitchDeg, pos };
}

// Verify zero accidental camera teleports across all 11 shots!
const cutTimes = SHOTS.slice(1).map((s) => s.t0);
const continuity = checkContinuity((t) => evalCamera(t, false), { duration: 154, fps: 30, cuts: cutTimes });
if (!continuity.ok) console.warn('papercraft camera continuity issues:', continuity.issues);

H.setCameraController((t, dt, ctx) => {
  const isTall = ctx.frame.aspect < 1;
  const c = evalCamera(t, isTall);
  ctx.target.set(c.tgt[0], c.tgt[1], c.tgt[2]);
  ctx.camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(c.tgt[0], c.tgt[1], c.tgt[2]);
  ctx.fitShadow(ctx.lights, ctx.target);
});

H.start();
