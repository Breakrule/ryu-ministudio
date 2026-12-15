// Project/1_project/src/papercraft/sumba-actors.js
// Custom Sumba 2.5D/3D Paper Models: articulated multi-card villagers/elders/women in Tenun Ikat,
// folded Uma Mbatangu towering stilt houses, crossed Lontar palms, Gori & Pigang altar,
// 3D gravity-accurate Timbangan Keadilan, Sumba sandalwood horses, and physical cut-paper banners.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, crossCard, layeredCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;

export const SUMBA_PALETTE = {
  ground: '#dcc89e',
  washSage: '#a6ae7c',
  washOchre: '#cfb584',
  washWarm: '#e3cf9f',
  road: '#eeddbb',
  roadEdge: '#b89f6e',
  sea: '#4e8f96',
  seaDeep: '#2e6670',
  foam: '#f6ecd6',
  terracotta: '#b64a2e',
  terracottaDark: '#8c351e',
  indigo: '#243554',
  indigoLight: '#364d75',
  gold: '#e0a943',
  emerald: '#3b7d5c',
  thatch: '#935834',
  thatchLight: '#b37349',
  wood: '#6b3e24',
  stone: '#bfb096',
  cream: '#f7edd9',
  ink: '#2d1a0f',
  skinA: '#c98861',
  skinB: '#b97852',
  hairDark: '#231c20',
  hairSilver: '#ded7cb',
  palmGreen: '#5a7f47',
  bushSage: '#789152',
  bushDeep: '#486b44',
  windowGlow: '#ffc966',
};

const clipBand = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
  const out = [], ok = (p) => s * (p[k] - v) >= 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    if (ok(a)) out.push(a);
    if (ok(a) !== ok(b)) {
      const t = (v - a[k]) / (b[k] - a[k]);
      out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}, pts);

const extOf = ([pts]) => pts.reduce((e, [x, y]) => ({
  x0: Math.min(e.x0, x), x1: Math.max(e.x1, x),
  y0: Math.min(e.y0, y), y1: Math.max(e.y1, y),
}), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });

const plainPaper = (c) => (P) => {
  P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5);
  P.felt(0.7);
  P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 });
};

/**
 * Articulated 3D multi-card Sumba paper character (zero card-clipping, T-profile depth, swinging limbs).
 * role: 'woman' | 'elder' | 'man' | 'official' | 'shadow'
 */
export function makeSumbaPerson(H, {
  role = 'man',
  cloth = SUMBA_PALETTE.indigo,
  sash = SUMBA_PALETTE.gold,
  topColor = SUMBA_PALETTE.terracotta,
  skin = SUMBA_PALETTE.skinA,
  hair = SUMBA_PALETTE.hairDark,
  prop = null, // 'mamuli' | 'tenun' | 'scroll' | 'sirih' | null
  seed = 100,
} = {}) {
  const THREE = H.THREE;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const upper = new THREE.Group(); // pivots at waist for respectful bowing / leaning!
  upper.position.set(0, 0.95, 0);
  body.add(upper);

  const PROFILE = -Math.PI / 2;
  const T = 0.048, GAP = 0.028, SIDE = 0.012;
  const isShadow = role === 'shadow';
  const isWoman = role === 'woman';
  const isElder = role === 'elder';
  const skinC = isShadow ? '#3b374f' : skin;
  const clothC = isShadow ? '#222136' : cloth;
  const topC = isShadow ? '#2d2b45' : topColor;
  const sashC = isShadow ? '#474266' : sash;
  const hairC = isElder ? SUMBA_PALETTE.hairSilver : (isShadow ? '#181729' : hair);

  const card = ([pts, paint], s, { x = 0, y = 0, z = 0, ry = 0, parent = upper, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, {
      paint, paper: H.paper, thickness: T, edgeWidth: 0.036,
      pxPerUnit: 56, seed: seed + s, back, folds: [], geomPts: cut,
    });
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.name = name;
    parent.add(m);
    return m;
  };
  const behind = (piece, z0) => z0 - T / 2 - GAP - extOf(piece).x1;

  const Z = { headAcc: 0.15, face: 0.08, torso: 0, legs: -0.15 };

  // ---- Torso + Woven Tenun Ikat Pattern ----
  const torsoFront = P2.drawnPiece((gg, ink) => {
    // Lower sarong / tunic
    gg.fillStyle = ink(clothC);
    D.rect(gg, -0.36, 0, 0.72, 1.24, 0.16);
    // Upper tunic / kebaya
    gg.fillStyle = ink(topC);
    D.rect(gg, -0.37, 0.52, 0.74, 0.74, 0.16);
    // Diagonal Sumba woven sash (selendang)
    gg.fillStyle = ink(sashC, 'print');
    D.poly(gg, [[-0.32, 1.22], [-0.1, 1.22], [0.34, 0.52], [0.14, 0.52]]);
    // Horizontal woven ikat bands on lower sarong
    gg.fillStyle = ink(sashC, 'print');
    D.rect(gg, -0.35, 0.16, 0.7, 0.09);
    gg.fillStyle = ink(isShadow ? '#565078' : SUMBA_PALETTE.cream, 'print');
    D.rect(gg, -0.35, 0.34, 0.7, 0.045);
    if (!isShadow) {
      // Woven diamond motif
      for (const dx of [-0.2, 0, 0.2]) {
        D.poly(gg, [[dx, 0.26], [dx + 0.045, 0.205], [dx, 0.15], [dx - 0.045, 0.205]]);
      }
    }
  }, { w: 0.84, h: 1.28, name: 'torso' });
  const tx = extOf(torsoFront);
  const torsoY = -0.15;
  const torsoTop = torsoY + tx.y1;
  card(torsoFront, 1, { y: torsoY, z: Z.torso, back: plainPaper(P2.shade(clothC, -0.08)), name: 'torso' });

  const torsoSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(clothC, -0.07));
    D.rect(gg, -0.22, 0, 0.44, 1.2, 0.14);
    gg.fillStyle = ink(P2.shade(topC, -0.08), 'print');
    D.rect(gg, -0.22, 0.52, 0.44, 0.68, 0.12);
    gg.fillStyle = ink(sashC, 'print');
    D.rect(gg, -0.22, 0.16, 0.44, 0.09);
  }, { w: 0.52, h: 1.24, name: 'torso_side' });
  const TORSO_D = 0.28;
  const tSideZ = behind(torsoSide, Z.torso);
  const tBack = Z.torso - T / 2 - GAP - TORSO_D;
  card(torsoSide, 2, {
    y: torsoY + 0.02, z: tSideZ, ry: PROFILE, name: 'torso_side',
    cut: clipBand(torsoSide[0], tBack - tSideZ, 9, 0),
  });

  // ---- Legs (pivoted at hips on body so lower stays grounded while upper can bow!) ----
  const legColor = isWoman ? clothC : P2.shade(clothC, -0.12);
  const footColor = isShadow ? '#151424' : '#4a2b1a';
  const legFront = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(legColor);
    D.rect(gg, -0.1, 0.16, 0.2, 0.8, 0.05);
    if (!isShadow) {
      gg.fillStyle = ink(sashC, 'print');
      D.rect(gg, -0.1, 0.24, 0.2, 0.06);
    }
    gg.fillStyle = ink(footColor);
    D.rect(gg, -0.11, 0, 0.22, 0.2, 0.06);
  }, { w: 0.28, h: 0.98, name: `leg_${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(legColor, -0.08));
    D.rect(gg, -0.09, 0.16, 0.18, 0.8, 0.05);
    gg.fillStyle = ink(footColor);
    D.rect(gg, -0.09, 0, 0.26, 0.2, 0.07);
  }, { w: 0.4, h: 0.98, name: `leg_s_${i}` });

  const hipX = extOf(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.94, Z.legs);
    body.add(hip);
    const side = legSide(i);
    card(legFront(i), 10 + i, { y: -0.95, parent: hip, name: `leg_${i}` });
    card(side, 20 + i, { y: -0.95, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg_s_${i}` });
    return hip;
  });

  // ---- Head Group (yawable to look at partner or camera!) ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, torsoTop + 0.02, 0);
  upper.add(headGroup);

  const facePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skinC);
    D.ell(gg, 0, 0.37, 0.34, 0.37);
    if (!isShadow) {
      // Hairline / brows / calm expressive eyes / dignified mouth
      gg.fillStyle = ink(hairC, 'print');
      D.rect(gg, -0.28, 0.56, 0.56, 0.13, 0.06);
      gg.fillStyle = ink(isElder ? SUMBA_PALETTE.hairSilver : '#2a1810', 'print');
      D.rect(gg, -0.2, 0.43, 0.13, 0.035, 0.015);
      D.rect(gg, 0.07, 0.43, 0.13, 0.035, 0.015);
      gg.fillStyle = ink('#1c1518', 'print');
      D.ell(gg, -0.13, 0.34, 0.038, 0.044);
      D.ell(gg, 0.13, 0.34, 0.038, 0.044);
      // Warm cheeks / nose facet
      gg.fillStyle = ink(P2.shade(skinC, -0.16), 'print');
      D.poly(gg, [[0, 0.35], [0.045, 0.25], [-0.01, 0.24]]);
      if (isElder) {
        // Neat dignified silver mustache & chin trim
        gg.fillStyle = ink(SUMBA_PALETTE.hairSilver, 'print');
        D.rect(gg, -0.13, 0.19, 0.26, 0.045, 0.02);
        D.ell(gg, 0, 0.09, 0.11, 0.06);
      }
      gg.fillStyle = ink('#6d3423', 'print');
      D.rect(gg, -0.075, 0.16, 0.15, 0.026, 0.012);
    }
  }, { w: 0.76, h: 0.78, name: 'face' });
  card(facePiece, 30, { y: 0, z: Z.face, parent: headGroup, back: plainPaper(hairC), name: 'face' });

  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skinC, -0.05));
    D.ell(gg, 0, 0.37, 0.32, 0.36);
    gg.fillStyle = ink(hairC);
    D.ell(gg, -0.12, 0.43, 0.24, 0.32);
    if (isWoman) {
      // Braided Sumba konde bun behind head + gold haikara comb!
      gg.fillStyle = ink(hairC);
      D.ell(gg, -0.34, 0.44, 0.15, 0.16);
      gg.fillStyle = ink(SUMBA_PALETTE.gold, 'print');
      D.rect(gg, -0.33, 0.55, 0.14, 0.055, 0.02);
    }
  }, { w: 0.96, h: 0.8, name: 'head_side' });
  const headSideZ = behind(headSide, Z.face);
  card(headSide, 31, {
    y: 0, z: headSideZ, ry: PROFILE, parent: headGroup, name: 'head_side',
    cut: clipBand(headSide[0], 0.04, 0.62),
  });

  // Headwear: Sumba woven indigo-gold headcloth (tera) for elders/men/officials, or gold haikara band for women
  if (isElder || role === 'man' || role === 'official') {
    const teraColor = role === 'official' ? '#1e334d' : SUMBA_PALETTE.indigo;
    const teraBand = role === 'official' ? '#52a37c' : SUMBA_PALETTE.gold;
    const tera = (c) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(c);
      D.rect(gg, -0.35, 0, 0.7, 0.32, 0.11);
      gg.fillStyle = ink(teraBand, 'print');
      D.rect(gg, -0.35, 0.1, 0.7, 0.075);
      gg.fillStyle = ink(SUMBA_PALETTE.terracotta, 'print');
      D.rect(gg, -0.35, 0.21, 0.7, 0.045);
    }, { w: 0.76, h: 0.36, name: 'tera' });
    card(tera(teraColor), 34, { y: 0.56, z: Z.headAcc, parent: headGroup, name: 'tera' });
    const teraS = tera(P2.shade(teraColor, -0.07));
    card(teraS, 35, { y: 0.56, z: behind(teraS, Z.face), ry: PROFILE, parent: headGroup, name: 'tera_side' });
  } else if (isWoman) {
    const crown = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(hairC);
      D.ell(gg, 0, 0.16, 0.30, 0.14);
      gg.fillStyle = ink(SUMBA_PALETTE.gold);
      D.rect(gg, -0.20, 0.20, 0.40, 0.07, 0.03);
    }, { w: 0.86, h: 0.44, name: 'konde_crown' });
    card(crown, 36, { y: 0.56, z: Z.headAcc, parent: headGroup, name: 'konde_crown' });
  } else if (isShadow) {
    const hood = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink('#181729');
      D.poly(gg, [[-0.36, 0], [0.36, 0], [0.28, 0.38], [-0.28, 0.38]]);
    }, { w: 0.76, h: 0.42, name: 'hood' });
    card(hood, 37, { y: 0.54, z: Z.headAcc, parent: headGroup, name: 'hood' });
  }

  // ---- Articulated Arms (shoulder-pivoted for walking, offering, pointing, stopping!) ----
  const armArt = (c, nm) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c);
    D.rect(gg, -0.095, 0.15, 0.19, 0.62, 0.08);
    if (!isShadow) {
      gg.fillStyle = ink(sashC, 'print');
      D.rect(gg, -0.095, 0.15, 0.19, 0.075);
    }
    gg.fillStyle = ink(skinC);
    D.ell(gg, 0, 0.085, 0.085, 0.08);
  }, { w: 0.26, h: 0.82, name: nm });

  const armSample = armArt(topC, 'arm_m');
  const shoulderX = tx.x1 + extOf(armSample).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new THREE.Group();
    sh.position.set(x, torsoTop - 0.12, Z.torso);
    upper.add(sh);
    const side = armArt(P2.shade(topC, -0.08), `arm_s_${i}`);
    card(armArt(topC, `arm_${i}`), 40 + i, { y: -0.76, parent: sh, name: `arm_${i}` });
    card(side, 50 + i, { y: -0.76, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm_s_${i}` });
    return sh;
  });

  // Optional Hand Prop on Right Arm (arms[1])
  if (prop === 'mamuli') {
    const mam = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(SUMBA_PALETTE.gold);
      D.ell(gg, 0, 0.22, 0.18, 0.2);
      gg.fillStyle = ink(SUMBA_PALETTE.wood, 'print');
      D.ell(gg, 0, 0.22, 0.06, 0.07);
    }, { w: 0.44, h: 0.46, name: 'mamuli' });
    card(mam, 60, { y: -0.78 - GAP - extOf(mam).y1, ry: PROFILE, parent: arms[1], name: 'mamuli' });
  } else if (prop === 'tenun') {
    const roll = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(SUMBA_PALETTE.terracotta);
      D.rect(gg, -0.22, 0, 0.44, 0.26, 0.06);
      gg.fillStyle = ink(SUMBA_PALETTE.gold, 'print');
      D.rect(gg, -0.22, 0.1, 0.44, 0.06);
      gg.fillStyle = ink(SUMBA_PALETTE.indigo, 'print');
      D.rect(gg, -0.22, 0.02, 0.44, 0.05);
    }, { w: 0.5, h: 0.3, name: 'tenun_roll' });
    card(roll, 61, { y: -0.78 - GAP - extOf(roll).y1, ry: PROFILE, parent: arms[1], name: 'tenun_roll' });
  } else if (prop === 'scroll') {
    const scr = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(SUMBA_PALETTE.cream);
      D.rect(gg, -0.18, 0, 0.36, 0.44, 0.04);
      gg.fillStyle = ink(SUMBA_PALETTE.terracotta, 'print');
      D.rect(gg, -0.14, 0.28, 0.28, 0.04);
      gg.fillStyle = ink(SUMBA_PALETTE.indigo, 'print');
      D.rect(gg, -0.14, 0.18, 0.24, 0.03);
      D.rect(gg, -0.14, 0.1, 0.26, 0.03);
    }, { w: 0.42, h: 0.48, name: 'scroll' });
    card(scr, 62, { y: -0.78 - GAP - extOf(scr).y1, ry: PROFILE, parent: arms[1], name: 'scroll' });
  } else if (prop === 'sirih') {
    const bowl = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(SUMBA_PALETTE.gold);
      D.poly(gg, [[-0.22, 0.18], [0.22, 0.18], [0.14, 0], [-0.14, 0]]);
      gg.fillStyle = ink(SUMBA_PALETTE.emerald);
      D.ell(gg, 0, 0.24, 0.16, 0.1);
    }, { w: 0.5, h: 0.38, name: 'sirih' });
    card(bowl, 63, { y: -0.78 - GAP - extOf(bowl).y1, ry: PROFILE, parent: arms[1], name: 'sirih' });
  }

  // Deterministic animation controller called every fixed step!
  const stepLen = 1.15;
  const R = 0.52;
  const legSwing = (ph, gait) => {
    const u = ((ph / Math.PI) % 2 + 2) % 2;
    const A = gait * R;
    if (u >= 1) return A * (3 - 2 * u);
    const e = u * u * (3 - 2 * u);
    return A * (2 * e - 1);
  };

  root.userData.pose = ({
    walked = 0, gait = 0, bow = 0,
    armL = 0, armR = 0, headYaw = 0,
    talk = 0, t = 0,
  } = {}) => {
    const ph = (walked / stepLen) * Math.PI;
    const l0 = legSwing(ph, gait);
    const l1 = legSwing(ph + Math.PI, gait);
    legs[0].rotation.x = -l0;
    legs[1].rotation.x = -l1;
    const talkWave = talk ? Math.sin(t * 6.5 + seed) * 0.24 * talk : 0;
    const talkWave2 = talk ? Math.cos(t * 5.2 + seed * 1.3) * 0.18 * talk : 0;
    arms[0].rotation.x = l0 * 0.65 - armL + talkWave;
    arms[1].rotation.x = l1 * 0.65 - armR + talkWave2;
    arms[0].rotation.z = Math.max(0, armL * 0.18);
    arms[1].rotation.z = -Math.max(0, armR * 0.18);
    upper.rotation.x = bow + (talk ? Math.sin(t * 3.1 + seed) * 0.04 * talk : 0);
    headGroup.rotation.y = headYaw + (talk ? Math.sin(t * 2.4 + seed) * 0.12 * talk : 0);
    body.position.y = Math.abs(Math.sin(ph)) * 0.06 * gait;
  };

  return root;
}

/**
 * Authentic Sumba Uma Mbatangu towering thatched stilt house (folded 3D volume + towering ridge spire!).
 */
export function makeUmaMbatangu(H, { w = 5.4, d = 4.6, wallH = 3.2, roofH = 2.6, spireH = 3.2, seed = 200 } = {}) {
  const C = SUMBA_PALETTE;
  const paintWall = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(C.wood, 0.14), P2.shade(C.wood, -0.14), 0.5);
    P.felt(0.7);
    // Bamboo/wood vertical slats
    P.marks('stripe', { color: P2.shade(C.wood, -0.38), alpha: 0.42, size: 0.07 });
    // Stilt plinth band at bottom
    P.draw(() => {
      g.fillStyle = P2.shade(C.wood, -0.42);
      g.fillRect(box.x0 - 1, box.y0, box.w + 2, box.h * 0.28);
      // Warm timber porch beam
      g.fillStyle = C.thatchLight;
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.27, box.w + 2, box.h * 0.08);
      // Carved door opening
      g.fillStyle = '#24140d';
      g.fillRect(box.x0 + box.w * 0.39, box.y0 + box.h * 0.34, box.w * 0.22, box.h * 0.44);
    });
    // Glowing lantern-lit windows (dim by day, warmly glowing at dusk/night via H.glowing!)
    P.glow((gg) => {
      gg.fillStyle = C.windowGlow;
      gg.fillRect(box.x0 + box.w * 0.12, box.y0 + box.h * 0.44, box.w * 0.16, box.h * 0.22);
      gg.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.44, box.w * 0.16, box.h * 0.22);
    });
    P.innerShade('#1f1008', { alpha: 0.38, blurPx: 8 });
  };
  const paintGable = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(C.wood, 0.08), P2.shade(C.wood, -0.18), 0.5);
    P.felt(0.6);
    P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.38, size: 0.07 });
    P.draw(() => {
      g.fillStyle = P2.shade(C.wood, -0.45);
      g.fillRect(box.x0 - 1, box.y0, box.w + 2, box.h * 0.18);
    });
    P.glow((gg) => {
      gg.fillStyle = C.windowGlow;
      gg.fillRect(box.x0 + box.w * 0.4, box.y0 + box.h * 0.32, box.w * 0.2, box.h * 0.15);
    });
    P.innerShade('#1f1008', { alpha: 0.35, blurPx: 8 });
  };
  const paintThatch = (P) => {
    P.gradient(P2.shade(C.thatchLight, 0.1), P2.shade(C.thatch, -0.16), 0.45);
    P.felt(0.9);
    P.marks('scallop', { color: P2.shade(C.thatch, -0.35), alpha: 0.55, size: 0.14 });
    P.marks('hatch', { color: P2.shade(C.thatchLight, 0.25), alpha: 0.32, size: 0.06, angle: 1.5 });
    P.innerShade('#3b1f0e', { alpha: 0.38, blurPx: 10 });
  };

  const g = boxFold({
    w, d, wallH, roofH, overhang: 0.45,
    paper: H.paper, seed, thickness: 0.08, edgeWidth: 0.06,
    paints: { front: paintWall, gable: paintGable, roof: paintThatch },
  });

  // Iconic towering Sumba peaked crown (Menara Uma Mbatangu!) mounted on ridge so it folds flat with the house!
  const spirePts = [
    [-w * 0.42, 0], [w * 0.42, 0],
    [w * 0.2, spireH * 0.55], [w * 0.08, spireH],
    [-w * 0.08, spireH], [-w * 0.2, spireH * 0.55],
  ];
  const spire = crossCard(spirePts, {
    paper: H.paper, seed: seed + 17, thickness: 0.08, edgeWidth: 0.06,
    pxPerUnit: 48, paint: (P) => {
      paintThatch(P);
      // Carved horn / crest ornament at apex
      P.draw((gg) => {
        gg.fillStyle = C.wood;
        gg.fillRect(P.box.x0 + P.box.w * 0.34, P.box.y1 - P.box.h * 0.12, P.box.w * 0.32, P.box.h * 0.12);
      });
    },
    folds: ['bottom'],
  });
  spire.position.set(0, -0.2, 0);
  g.userData.ridge.add(spire);
  g.userData.chimneyTop = { object: spire, offset: [0, spireH * 0.88, 0] };
  return g;
}

/**
 * Crossed Sumba Lontar Palm (slotted 90 deg cross, ribbed trunk + countable fan crown).
 */
export function makeLontarPalmDef(rnd) {
  const h = 6.8 + rnd() * 2.4;
  const w = h * 0.54;
  const C = SUMBA_PALETTE;
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.14, 0, 0.28, 1.48, 0.04);
    // Fan crown silhouette (chunky countable lobes)
    D.ell(gg, 0, 1.54, 0.68, 0.36);
    D.ell(gg, -0.44, 1.38, 0.34, 0.22);
    D.ell(gg, 0.44, 1.38, 0.34, 0.22);
    D.ell(gg, 0, 1.78, 0.44, 0.24);
  }, { w: 1.56, h: 2.08, name: 'lontar' }).map(([x, y]) => [x * (w / 1.56), y * (h / 2.08)]);

  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(C.palmGreen, 0.14), P2.shade(C.bushDeep, -0.06), 0.5);
    P.felt(0.7);
    // Ribbed palm trunk in lower 65%
    P.layer((gg) => {
      gg.fillStyle = C.wood;
      gg.fillRect(box.x0 + box.w * 0.38, box.y0, box.w * 0.24, box.h * 0.72);
      gg.fillStyle = P2.shade(C.wood, 0.22);
      for (let i = 0; i < 8; i++) {
        gg.fillRect(box.x0 + box.w * 0.38, box.y0 + box.h * (0.06 + i * 0.075), box.w * 0.24, box.h * 0.025);
      }
    }, C.wood, { lip: 0.7 });
    // Bold countable lontar leaf fronds
    P.layer((gg) => {
      const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.76;
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI * 0.15 + (i / 10) * Math.PI * 1.3;
        gg.fillStyle = i % 2 ? C.palmGreen : P2.shade(C.bushSage, 0.08);
        P2.fillLeaf(gg, cx, cy, box.w * 0.44, a, 0.32);
      }
      // Golden lontar fruit cluster
      gg.fillStyle = C.gold;
      for (const [fx, fy] of [[-0.08, -0.04], [0.06, -0.05], [0, -0.09]]) {
        gg.beginPath();
        gg.arc(cx + fx * box.w, cy + fy * box.h, box.w * 0.06, 0, Math.PI * 2);
        gg.fill();
      }
    }, C.palmGreen, { lip: 0.9, depth: 0.8 });
    P.innerShade('#1f331b', { alpha: 0.32, blurPx: 6 });
  };
  return [P2.roughen(pts, rnd), paint];
}

/**
 * Sumba Sandalwood Horse (chunky printed paper critter with woven tenun saddlecloth).
 */
export function makeSumbaHorseDef(rnd) {
  const C = SUMBA_PALETTE;
  const coat = rnd() < 0.5 ? '#8f5232' : '#5e3928';
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.62, 0.42, 1.15, 0.46, 0.14); // barrel torso
    D.rect(gg, -0.56, 0, 0.18, 0.48, 0.06);    // hind leg
    D.rect(gg, 0.32, 0, 0.18, 0.48, 0.06);     // front leg
    D.poly(gg, [[0.34, 0.72], [0.68, 1.14], [0.86, 1.02], [0.58, 0.56]]); // neck & head
    D.poly(gg, [[-0.58, 0.76], [-0.82, 0.42], [-0.7, 0.36], [-0.48, 0.66]]); // tail
  }, { w: 1.75, h: 1.24, name: 'horse' }).map(([x, y]) => [x * 1.45, y * 1.45]);

  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(coat, 0.14), P2.shade(coat, -0.14), 0.5);
    P.felt(0.7);
    // Woven terracotta & gold Sumba saddlecloth
    P.layer((gg) => {
      gg.fillStyle = C.terracotta;
      gg.fillRect(box.x0 + box.w * 0.32, box.y0 + box.h * 0.42, box.w * 0.26, box.h * 0.28);
      gg.fillStyle = C.gold;
      gg.fillRect(box.x0 + box.w * 0.32, box.y0 + box.h * 0.48, box.w * 0.26, box.h * 0.06);
    }, C.terracotta, { lip: 0.7 });
    P.draw(() => {
      g.fillStyle = '#1d130e';
      g.beginPath();
      g.arc(box.x0 + box.w * 0.82, box.y0 + box.h * 0.82, box.w * 0.025, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade('#29150b', { alpha: 0.32, blurPx: 5 });
  };
  return [pts, paint];
}

/**
 * Monumental 3D Pop-Up Gori (terracotta ceramic jar) & Pigang (emerald jade plate) on carved pedestal.
 */
export function makeGoriNode(H, seed = 410) {
  const C = SUMBA_PALETTE;
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.58, 0, 1.16, 0.26, 0.06); // base plinth
    D.ell(gg, 0, 1.02, 0.76, 0.82);         // jar belly
    D.rect(gg, -0.36, 1.66, 0.72, 0.36, 0.08); // neck & rim
  }, { w: 1.66, h: 2.1, name: 'gori' }).map(([x, y]) => [x * 2.1, y * 2.1]);

  return crossCard(pts, {
    paper: H.paper, seed, thickness: 0.09, edgeWidth: 0.06, pxPerUnit: 56,
    paint: (P) => {
      const { box, g } = P;
      P.gradient(P2.shade(C.terracotta, 0.16), P2.shade(C.terracottaDark, -0.1), 0.45);
      P.felt(0.75);
      P.layer((gg) => {
        gg.fillStyle = C.gold;
        gg.fillRect(box.x0, box.y0 + box.h * 0.45, box.w, box.h * 0.14);
        gg.fillStyle = C.indigo;
        gg.fillRect(box.x0, box.y0 + box.h * 0.5, box.w, box.h * 0.04);
      }, C.gold, { lip: 0.9 });
      P.draw(() => {
        g.fillStyle = C.stone;
        g.fillRect(box.x0, box.y0, box.w, box.h * 0.13);
      });
      P.innerShade('#3d150b', { alpha: 0.35, blurPx: 8 });
    },
    folds: ['bottom'],
  });
}

export function makePigangNode(H, seed = 420) {
  const C = SUMBA_PALETTE;
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.52, 0, 1.04, 0.26, 0.06); // stand
    D.ell(gg, 0, 1.06, 0.84, 0.84);         // emerald jade dish
  }, { w: 1.78, h: 2.0, name: 'pigang' }).map(([x, y]) => [x * 2.0, y * 2.0]);

  return layeredCard([
    {
      pts, z: 0,
      paint: (P) => {
        const { box, g } = P;
        P.gradient(P2.shade(C.emerald, 0.15), P2.shade(C.emerald, -0.18), 0.5);
        P.felt(0.7);
        P.layer((gg) => {
          const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.53;
          gg.fillStyle = P2.shade(C.emerald, 0.28);
          gg.beginPath(); gg.arc(cx, cy, box.w * 0.34, 0, Math.PI * 2); gg.fill();
          gg.fillStyle = C.gold;
          gg.beginPath();
          gg.moveTo(cx, cy - box.w * 0.14);
          gg.lineTo(cx + box.w * 0.14, cy);
          gg.lineTo(cx, cy + box.w * 0.14);
          gg.lineTo(cx - box.w * 0.14, cy);
          gg.closePath(); gg.fill();
        }, C.emerald, { lip: 0.9 });
        P.draw(() => {
          g.fillStyle = C.stone;
          g.fillRect(box.x0, box.y0, box.w, box.h * 0.13);
        });
        P.innerShade('#133324', { alpha: 0.35, blurPx: 8 });
      },
    },
  ], { paper: H.paper, seed, thickness: 0.09, edgeWidth: 0.06, pxPerUnit: 56, folds: ['bottom'] });
}

/**
 * Monumental 3D Timbangan Keadilan (Gravity-accurate counter-rotating pans!).
 */
export function makeJusticeScales3D(H, seed = 510) {
  const THREE = H.THREE;
  const C = SUMBA_PALETTE;
  const g = new THREE.Group();

  const pillarPts = P2.fromDrawing((gg) => {
    D.rect(gg, -1.1, 0, 2.2, 0.45, 0.08);
    D.rect(gg, -0.68, 0.42, 1.36, 0.35, 0.06);
    D.rect(gg, -0.22, 0.72, 0.44, 3.8, 0.06);
    D.ell(gg, 0, 4.55, 0.36, 0.36);
  }, { w: 2.3, h: 5.0, name: 'scale_pillar' }).map(([x, y]) => [x * 1.55, y * 1.55]);
  const pillar = crossCard(pillarPts, {
    paper: H.paper, seed, thickness: 0.1, edgeWidth: 0.06, pxPerUnit: 52,
    paint: (P) => {
      P.gradient('#f2ca74', '#b9832c', 0.45);
      P.felt(0.6);
      P.innerShade('#4a2f0b', { alpha: 0.35, blurPx: 8 });
    },
    folds: ['bottom'],
  });
  g.add(pillar);

  // Pivoting balance beam at y = 6.9
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 6.85, 0.18);
  g.add(beamGroup);

  const beamCard = makeCard(P2.shape.rect(7.2, 0.44), {
    paper: H.paper, seed: seed + 5, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 52,
    paint: (P) => { P.gradient('#f6d78a', '#c99335', 0.5); P.felt(0.5); },
    folds: [],
  });
  beamCard.position.set(0, -0.22, 0);
  beamGroup.add(beamCard);

  const makePan = (col, s) => {
    const pGroup = new THREE.Group();
    const panPts = P2.fromDrawing((gg) => {
      D.poly(gg, [[-0.08, 2.3], [0.08, 2.3], [0.95, 0.65], [0.8, 0.65]]);
      D.poly(gg, [[-0.08, 2.3], [0.08, 2.3], [-0.8, 0.65], [-0.95, 0.65]]);
      D.poly(gg, [[-1.08, 0.68], [1.08, 0.68], [0.76, 0], [-0.76, 0]]);
    }, { w: 2.24, h: 2.4, name: 'scale_pan' }).map(([x, y]) => [x * 1.25, y * 1.25]);
    const card = makeCard(panPts, {
      paper: H.paper, seed: s, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 52, back: 'mirror',
      paint: (P) => {
        const { box, g: gg } = P;
        P.gradient('#f0c46c', '#b9832c', 0.5);
        P.layer((ctx) => {
          ctx.fillStyle = col;
          ctx.fillRect(box.x0, box.y0, box.w, box.h * 0.34);
        }, col, { lip: 0.9 });
        P.felt(0.5);
      },
      folds: [],
    });
    card.position.set(0, -2.92, 0.08);
    pGroup.add(card);
    return pGroup;
  };

  const panL = makePan(C.terracotta, seed + 11);
  panL.position.set(-3.15, 0, 0);
  const panR = makePan(C.emerald, seed + 19);
  panR.position.set(3.15, 0, 0);
  beamGroup.add(panL, panR);

  // Gravity-accurate tilt API: pans ALWAYS counter-rotate to hang level!
  g.userData.setTilt = (angleRad) => {
    beamGroup.rotation.z = angleRad;
    panL.rotation.z = -angleRad;
    panR.rotation.z = -angleRad;
  };
  return g;
}

/**
 * Physical 3D Cut-Paper Signage / Tablet standing on a real hinge inside the world.
 * Crisp printed cardstock with dark cut-edge, top lip, fibrous tooth, high-contrast typography.
 */
export function makePaperBanner(H, {
  w = 7.4, h = 2.8,
  title = '', sub = '',
  bg = SUMBA_PALETTE.cream, fg = SUMBA_PALETTE.ink,
  accent = SUMBA_PALETTE.terracotta,
  pole = false,
  seed = 700,
} = {}) {
  const pts = pole
    ? P2.fromDrawing((gg) => {
        D.rect(gg, -0.08, 0, 0.16, 0.55);
        D.rect(gg, -0.92, 0.45, 1.84, 0.78, 0.08);
      }, { w: 1.9, h: 1.28, name: 'flag' }).map(([x, y]) => [x * (w / 1.9), y * (h / 1.28)])
    : P2.shape.rect(w, h);

  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(bg, 0.06), P2.shade(bg, -0.06), 0.5);
    P.felt(0.6);
    const topY = pole ? box.y0 + box.h * 0.36 : box.y0;
    const panelH = pole ? box.h * 0.64 : box.h;
    P.draw(() => {
      if (pole) {
        g.fillStyle = SUMBA_PALETTE.wood;
        g.fillRect(box.x0 + box.w * 0.44, box.y0, box.w * 0.12, box.h * 0.38);
      }
      // Subtle woven top accent stripe
      g.fillStyle = accent;
      g.fillRect(box.x0 + box.w * 0.06, box.y1 - panelH * 0.14, box.w * 0.88, panelH * 0.08);
      // Canvas Y in P.draw is UP & scaled by ppu -> scale(0.01, -0.01) avoids browser min-font clamp!
      g.save();
      g.translate(box.x0 + box.w * 0.5, topY + panelH * 0.48);
      g.scale(0.01, -0.01);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const titlePx = Math.round(panelH * (sub ? 27 : 35));
      g.font = `900 ${titlePx}px Georgia, "Times New Roman", serif`;
      g.fillStyle = fg;
      g.fillText(title, 0, sub ? -panelH * 13 : 0, box.w * 86);
      if (sub) {
        const subPx = Math.round(panelH * 16.5);
        g.font = `700 ${subPx}px "Segoe UI", Arial, sans-serif`;
        g.fillStyle = accent;
        g.fillText(sub, 0, panelH * 18, box.w * 86);
      }
      g.restore();
    });
    P.innerShade('#2d1a0f', { alpha: 0.22, blurPx: 6 });
  };
  return [pts, paint];
}
