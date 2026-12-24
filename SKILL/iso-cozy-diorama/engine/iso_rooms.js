/**
 * iso_rooms.js — Modular Cozy Isometric Cutaway Room & Furniture Builder
 * Package: Mini Studio / iso-cozy-diorama (100% offline Three.js r187)
 *
 * Presets:
 *   - 'rainy-coder-loft'     : Midnight rain coder studio (warm amber desk + globe lamp vs cool rainy loft window)
 *   - 'midnight-ramen-bar'   : Rainy street-corner Japanese ramen counter with glowing paper lanterns & steaming broth
 *   - 'sunlit-bookshop'      : Golden morning bookshop nook with sunbeam shafts, double bookshelves & velvet armchair
 *   - 'tiny-micro-apartment' : Smart Scandinavian micro-flat with lofted bed, mini workstation & tiled kitchenette
 */

import * as THREE from 'three';
import {
  mulberry32,
  createWoodPlankMaterial,
  createPlasterMaterial,
  createWovenRugMaterial,
  createKnitBlanketMaterial,
  createCeramicTileMaterial,
  createWallPosterMaterial,
  createRainWindowMaterial,
  createMonitorShaderMaterial,
  createLampHaloMaterial,
  createBookMaterial,
} from './iso_materials.js';

export const ROOM_PRESETS = {
  'rainy-coder-loft': {
    name: 'Rainy Coder Loft',
    areaLabel: '14.5 m² · MIDNIGHT RAIN',
    backdropTop: '#0B1222',
    backdropMid: '#15223B',
    backdropBot: '#090E1A',
    accentHex: '#FFB454',
    coolAccentHex: '#6EC1FF',
    isNight: true,
    hasRain: true,
    hasSunbeams: false,
    ambientHex: '#3D537B',
    ambientIntensity: 0.82,
    hemiSky: '#6D96CC',
    hemiGround: '#4A3426',
    hemiIntensity: 0.92,
    keyHex: '#9AC6FA',
    keyIntensity: 1.38,
    keyPos: [6.5, 9.5, -5.5],
    fillHex: '#FFD39E',
    fillIntensity: 0.42,
    fillPos: [-5.5, 5.2, 6.2],
  },
  'midnight-ramen-bar': {
    name: 'Midnight Ramen Bar',
    areaLabel: '11.2 m² · LATE NIGHT',
    backdropTop: '#100E1D',
    backdropMid: '#1E1A33',
    backdropBot: '#0A0914',
    accentHex: '#FF8A4C',
    coolAccentHex: '#5CE1E6',
    isNight: true,
    hasRain: true,
    hasSunbeams: false,
    ambientHex: '#3B3657',
    ambientIntensity: 0.68,
    hemiSky: '#6C73A8',
    hemiGround: '#4A2B1D',
    hemiIntensity: 0.75,
    keyHex: '#7BC9E8',
    keyIntensity: 1.05,
    keyPos: [6.2, 8.8, -5.2],
    fillHex: '#FFBA7A',
    fillIntensity: 0.48,
    fillPos: [-4.8, 5.0, 6.5],
  },
  'sunlit-bookshop': {
    name: 'Sunlit Bookshop Nook',
    areaLabel: '16.0 m² · GOLDEN HOUR',
    backdropTop: '#1D2930',
    backdropMid: '#2D3E44',
    backdropBot: '#151E23',
    accentHex: '#F3B45A',
    coolAccentHex: '#9CD5B8',
    isNight: false,
    hasRain: false,
    hasSunbeams: true,
    ambientHex: '#9E8F7B',
    ambientIntensity: 0.92,
    hemiSky: '#FFE8C2',
    hemiGround: '#594534',
    hemiIntensity: 0.95,
    keyHex: '#FFE0A3',
    keyIntensity: 2.15,
    keyPos: [5.5, 9.8, -6.2],
    fillHex: '#A6C8DB',
    fillIntensity: 0.55,
    fillPos: [-6.0, 5.5, 6.0],
  },
  'tiny-micro-apartment': {
    name: 'Tiny Micro-Apartment',
    areaLabel: '9.8 m² · COMPACT LIVING',
    backdropTop: '#0E1924',
    backdropMid: '#1B2D3E',
    backdropBot: '#0B121B',
    accentHex: '#F5B567',
    coolAccentHex: '#7DD3FC',
    isNight: true,
    hasRain: true,
    hasSunbeams: false,
    ambientHex: '#435870',
    ambientIntensity: 0.78,
    hemiSky: '#759DC4',
    hemiGround: '#453528',
    hemiIntensity: 0.82,
    keyHex: '#9AC6F0',
    keyIntensity: 1.32,
    keyPos: [6.0, 9.2, -5.4],
    fillHex: '#FFD8A8',
    fillIntensity: 0.46,
    fillPos: [-5.4, 5.2, 6.0],
  },
};

function makeMesh(geo, mat, { cast = true, receive = true, pos = null, rot = null, scale = null } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

function makeRoundedBoxGeo(w, h, d, radius = 0.04) {
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const shape = new THREE.Shape();
  const x = -w * 0.5;
  const y = -d * 0.5;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + d - r);
  shape.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  shape.lineTo(x + r, y + d);
  shape.quadraticCurveTo(x, y + d, x, y + d - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, h - r * 0.6),
    bevelEnabled: true,
    bevelThickness: r * 0.3,
    bevelSize: r * 0.28,
    bevelSegments: 2,
    curveSegments: 6,
  });
  extrude.rotateX(-Math.PI / 2);
  extrude.center();
  return extrude;
}

/**
 * Architectural Cutaway Foundation Slab + Thick Beveled Walls + True Recessed Window
 */
function buildCutawayShell(mats, opts = {}) {
  const {
    roomHalf = 2.48,
    wallH = 3.18,
    wallT = 0.28,
    winWall = 'backRight', // 'backRight' (Z = -roomHalf) or 'backLeft' (X = -roomHalf)
    winCenter = 0.36,
    winW = 2.08,
    winBot = 1.18,
    winTop = 2.74,
    rainWindowMat = null,
    isDaylight = false,
  } = opts;

  const slabGroup = new THREE.Group();
  const wallsGroup = new THREE.Group();
  const windowGroup = new THREE.Group();

  const outerSpan = roomHalf * 2 + wallT;
  const shift = -wallT * 0.5;

  // 1. Multi-layered cutaway foundation plinth
  const plinth = makeMesh(
    new THREE.BoxGeometry(outerSpan + 0.14, 0.34, outerSpan + 0.14),
    mats.plinthMat,
    { pos: [shift, -0.25, shift] }
  );
  const plinthLip = makeMesh(
    new THREE.BoxGeometry(outerSpan + 0.02, 0.12, outerSpan + 0.02),
    mats.plinthDarkMat,
    { pos: [shift, -0.45, shift] }
  );
  const floorTrimRim = makeMesh(
    new THREE.BoxGeometry(outerSpan + 0.16, 0.08, outerSpan + 0.16),
    mats.cutCapMat,
    { pos: [shift, -0.05, shift] }
  );
  // Inlaid wooden / terrazzo floor top at Y = 0.0
  const floorTop = makeMesh(
    new THREE.BoxGeometry(roomHalf * 2 + 0.02, 0.04, roomHalf * 2 + 0.02),
    mats.floorMat,
    { pos: [0, -0.02, 0], cast: false, receive: true }
  );
  slabGroup.add(plinth, plinthLip, floorTrimRim, floorTop);

  // Baseboards along both inner walls
  const baseL = makeMesh(
    new THREE.BoxGeometry(0.055, 0.14, roomHalf * 2),
    mats.trimMat,
    { pos: [-roomHalf + 0.025, 0.07, 0] }
  );
  const baseR = makeMesh(
    new THREE.BoxGeometry(roomHalf * 2, 0.14, 0.055),
    mats.trimMat,
    { pos: [0, 0.07, -roomHalf + 0.025] }
  );
  wallsGroup.add(baseL, baseR);

  // Helper to build a solid wall or a wall with a TRUE 4-segment recessed window opening
  function buildWallWithOptionalWindow(axis, hasWin) {
    const g = new THREE.Group();
    const totalLen = roomHalf * 2 + wallT;
    const minCoord = -roomHalf - wallT;
    const maxCoord = roomHalf;

    if (!hasWin) {
      if (axis === 'X') {
        g.add(makeMesh(new THREE.BoxGeometry(wallT, wallH, totalLen), mats.wallMat, {
          pos: [-roomHalf - wallT * 0.5, wallH * 0.5, shift],
        }));
      } else {
        g.add(makeMesh(new THREE.BoxGeometry(totalLen, wallH, wallT), mats.wallMat, {
          pos: [shift, wallH * 0.5, -roomHalf - wallT * 0.5],
        }));
      }
      return g;
    }

    const wMin = winCenter - winW * 0.5;
    const wMax = winCenter + winW * 0.5;
    const leftSegLen = wMin - minCoord;
    const rightSegLen = maxCoord - wMax;
    const topSegH = wallH - winTop;

    const addSeg = (c0, c1, y0, y1) => {
      const len = c1 - c0;
      const h = y1 - y0;
      if (len <= 0.01 || h <= 0.01) return;
      const cMid = (c0 + c1) * 0.5;
      const yMid = (y0 + y1) * 0.5;
      if (axis === 'Z') {
        g.add(makeMesh(new THREE.BoxGeometry(len, h, wallT), mats.wallMat, {
          pos: [cMid, yMid, -roomHalf - wallT * 0.5],
        }));
      } else {
        g.add(makeMesh(new THREE.BoxGeometry(wallT, h, len), mats.wallMat, {
          pos: [-roomHalf - wallT * 0.5, yMid, cMid],
        }));
      }
    };

    // 4 architectural wall segments framing the deep recessed cutout
    addSeg(minCoord, wMin, 0, wallH);          // left jamb pier
    addSeg(wMax, maxCoord, 0, wallH);          // right jamb pier
    addSeg(wMin, wMax, 0, winBot);             // lower sill apron wall
    addSeg(wMin, wMax, winTop, wallH);         // upper lintel header

    // Window frame casing, mullions, sill & recessed animated shader glass
    const winH = winTop - winBot;
    const winMidY = (winBot + winTop) * 0.5;
    const frameT = 0.065;
    const frameD = wallT + 0.05;

    const wg = new THREE.Group();
    if (axis === 'Z') {
      wg.position.set(winCenter, winMidY, -roomHalf - wallT * 0.5);
    } else {
      wg.position.set(-roomHalf - wallT * 0.5, winMidY, winCenter);
      wg.rotation.y = Math.PI / 2;
    }

    // Recessed glowing sky/rain pane set deep near the exterior side of the wall
    const glassMesh = makeMesh(
      new THREE.PlaneGeometry(winW - 0.06, winH - 0.06),
      rainWindowMat,
      { pos: [0, 0, -wallT * 0.34], cast: false, receive: false }
    );
    wg.add(glassMesh);

    // Outer wooden perimeter frame jambs + interior protruding oak windowsill
    wg.add(makeMesh(new THREE.BoxGeometry(winW + 0.14, frameT, frameD + 0.08), mats.darkWoodMat, {
      pos: [0, -winH * 0.5 - frameT * 0.25, 0.04],
    })); // deep sill
    wg.add(makeMesh(new THREE.BoxGeometry(winW + 0.08, frameT, frameD), mats.darkWoodMat, {
      pos: [0, winH * 0.5 + frameT * 0.2, 0],
    })); // top header casing
    wg.add(makeMesh(new THREE.BoxGeometry(frameT, winH + frameT, frameD), mats.darkWoodMat, {
      pos: [-winW * 0.5 - frameT * 0.2, 0, 0],
    }));
    wg.add(makeMesh(new THREE.BoxGeometry(frameT, winH + frameT, frameD), mats.darkWoodMat, {
      pos: [winW * 0.5 + frameT * 0.2, 0, 0],
    }));

    // Crisp architectural mullions (center vertical + upper transom bar)
    wg.add(makeMesh(new THREE.BoxGeometry(0.045, winH - 0.04, 0.07), mats.darkWoodMat, {
      pos: [0, 0, -0.02],
    }));
    wg.add(makeMesh(new THREE.BoxGeometry(winW - 0.04, 0.042, 0.07), mats.darkWoodMat, {
      pos: [0, winH * 0.16, -0.02],
    }));

    // Cozy miniature potted succulent & tiny warm glowing candle on windowsill
    const sillY = -winH * 0.5 + 0.025;
    const pot = makeMesh(new THREE.CylinderGeometry(0.07, 0.052, 0.10, 12), mats.terracottaMat, {
      pos: [-winW * 0.34, sillY + 0.05, 0.12],
    });
    const succ = makeMesh(new THREE.DodecahedronGeometry(0.075, 0), mats.leafLightMat, {
      pos: [-winW * 0.34, sillY + 0.12, 0.12],
      scale: [1.0, 0.72, 1.0],
    });
    wg.add(pot, succ);

    if (!isDaylight) {
      const candleBody = makeMesh(new THREE.CylinderGeometry(0.036, 0.038, 0.11, 10), mats.creamMat, {
        pos: [winW * 0.36, sillY + 0.055, 0.11],
      });
      const flameMat = new THREE.MeshBasicMaterial({ color: '#FFD27A' });
      const flame = makeMesh(new THREE.SphereGeometry(0.022, 8, 8), flameMat, {
        pos: [winW * 0.36, sillY + 0.128, 0.11],
        scale: [0.7, 1.4, 0.7],
        cast: false,
        receive: false,
      });
      wg.add(candleBody, flame);
      // Cool 6500K rainy-night moonlight spill pouring through recessed window frame
      const moonSpill = new THREE.PointLight('#64B8FF', 2.2, 6.0, 1.7);
      moonSpill.position.set(0, 0.05, 0.36);
      wg.add(moonSpill);
    }

    windowGroup.add(wg);
    return g;
  }

  wallsGroup.add(buildWallWithOptionalWindow('X', winWall === 'backLeft'));
  wallsGroup.add(buildWallWithOptionalWindow('Z', winWall === 'backRight'));

  // Crisp lighter cutaway cross-section cap strips along top & vertical front wall ends
  const capH = 0.035;
  wallsGroup.add(makeMesh(
    new THREE.BoxGeometry(wallT + 0.02, capH, outerSpan + 0.02),
    mats.cutCapMat,
    { pos: [-roomHalf - wallT * 0.5, wallH + capH * 0.5, shift] }
  ));
  wallsGroup.add(makeMesh(
    new THREE.BoxGeometry(outerSpan + 0.02, capH, wallT + 0.02),
    mats.cutCapMat,
    { pos: [shift, wallH + capH * 0.5, -roomHalf - wallT * 0.5] }
  ));
  // Front vertical cutaway cross-section face caps
  wallsGroup.add(makeMesh(
    new THREE.BoxGeometry(wallT + 0.015, wallH + capH, 0.035),
    mats.cutCapMat,
    { pos: [-roomHalf - wallT * 0.5, wallH * 0.5, roomHalf + 0.005] }
  ));
  wallsGroup.add(makeMesh(
    new THREE.BoxGeometry(0.035, wallH + capH, wallT + 0.015),
    mats.cutCapMat,
    { pos: [roomHalf + 0.005, wallH * 0.5, -roomHalf - wallT * 0.5] }
  ));

  return { slabGroup, wallsGroup, windowGroup };
}

/**
 * Mid-Century Wooden Desk with Beveled Top, Drawers, Brass Pulls & Felt Mat
 */
function buildWoodenDesk(mats, { width = 1.96, depth = 0.88, height = 0.84 } = {}) {
  const g = new THREE.Group();

  // Thick oak desktop
  const top = makeMesh(makeRoundedBoxGeo(width, 0.075, depth, 0.03), mats.oakMat, {
    pos: [0, height - 0.038, 0],
  });
  g.add(top);

  // Under-apron rail
  g.add(makeMesh(new THREE.BoxGeometry(width - 0.24, 0.07, depth - 0.18), mats.darkWoodMat, {
    pos: [0, height - 0.11, -0.02],
  }));

  // Right-side 3-drawer cabinet pedestal
  const cabW = 0.48;
  const cabH = height - 0.16;
  const cabX = width * 0.5 - cabW * 0.5 - 0.08;
  g.add(makeMesh(new THREE.BoxGeometry(cabW, cabH, depth - 0.12), mats.oakMat, {
    pos: [cabX, 0.08 + cabH * 0.5, 0],
  }));
  for (let i = 0; i < 3; i++) {
    const dy = 0.22 + i * 0.205;
    g.add(makeMesh(makeRoundedBoxGeo(cabW - 0.06, 0.17, 0.035, 0.012), mats.darkWoodMat, {
      pos: [cabX, dy, (depth - 0.12) * 0.5 + 0.01],
    }));
    g.add(makeMesh(new THREE.BoxGeometry(0.11, 0.018, 0.028), mats.brassMat, {
      pos: [cabX, dy, (depth - 0.12) * 0.5 + 0.035],
    }));
  }

  // Left splayed tapered legs + stretcher rail
  const legGeo = new THREE.CylinderGeometry(0.032, 0.022, height - 0.06, 10);
  const lx = -width * 0.5 + 0.13;
  const lz = depth * 0.5 - 0.12;
  g.add(makeMesh(legGeo, mats.darkWoodMat, { pos: [lx, (height - 0.06) * 0.5, lz], rot: [0.05, 0, 0.06] }));
  g.add(makeMesh(legGeo, mats.darkWoodMat, { pos: [lx, (height - 0.06) * 0.5, -lz], rot: [-0.05, 0, 0.06] }));
  // Right short cabinet feet
  const footGeo = new THREE.CylinderGeometry(0.026, 0.02, 0.09, 8);
  for (const fx of [cabX - 0.17, cabX + 0.17]) {
    for (const fz of [-lz + 0.04, lz - 0.04]) {
      g.add(makeMesh(footGeo, mats.darkWoodMat, { pos: [fx, 0.045, fz] }));
    }
  }
  // Crossbar between left legs
  g.add(makeMesh(new THREE.CylinderGeometry(0.016, 0.016, depth - 0.26, 8), mats.darkWoodMat, {
    pos: [lx - 0.01, 0.24, 0],
    rot: [Math.PI / 2, 0, 0],
  }));

  // Soft charcoal felt desk pad
  g.add(makeMesh(makeRoundedBoxGeo(1.06, 0.014, 0.46, 0.015), mats.charcoalFeltMat, {
    pos: [-0.14, height + 0.007, 0.11],
    cast: false,
    receive: true,
  }));

  return g;
}

/**
 * Ergonomic Molded Plywood + Plush Cushion Desk Chair
 */
function buildDeskChair(mats, { cushionHex = '#3D6270' } = {}) {
  const g = new THREE.Group();
  const cushMat = new THREE.MeshStandardMaterial({ color: cushionHex, roughness: 0.92, metalness: 0.0 });

  // 5-star caster base
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = ang;
    arm.add(makeMesh(new THREE.BoxGeometry(0.042, 0.032, 0.28), mats.charcoalMat, {
      pos: [0, 0.065, 0.14],
    }));
    arm.add(makeMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10), mats.charcoalMat, {
      pos: [0, 0.032, 0.26],
      rot: [0, 0, Math.PI / 2],
    }));
    g.add(arm);
  }
  // Gas cylinder stem
  g.add(makeMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.36, 12), mats.charcoalMat, {
    pos: [0, 0.26, 0],
  }));

  // Sculpted oak shell + plush fabric seat
  g.add(makeMesh(makeRoundedBoxGeo(0.56, 0.048, 0.52, 0.05), mats.oakMat, { pos: [0, 0.45, 0] }));
  g.add(makeMesh(makeRoundedBoxGeo(0.50, 0.068, 0.46, 0.04), cushMat, { pos: [0, 0.50, 0.01] }));

  // Curved backrest shell + lumbar cushion (at -Z so chair faces +Z)
  g.add(makeMesh(makeRoundedBoxGeo(0.54, 0.44, 0.055, 0.04), mats.oakMat, {
    pos: [0, 0.72, -0.24],
    rot: [-0.14, 0, 0],
  }));
  g.add(makeMesh(makeRoundedBoxGeo(0.47, 0.36, 0.075, 0.04), cushMat, {
    pos: [0, 0.72, -0.20],
    rot: [-0.14, 0, 0],
  }));

  // Armrests
  for (const sx of [-0.27, 0.27]) {
    g.add(makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 8), mats.charcoalMat, {
      pos: [sx, 0.56, -0.02],
    }));
    g.add(makeMesh(makeRoundedBoxGeo(0.055, 0.036, 0.30, 0.016), mats.oakMat, {
      pos: [sx, 0.65, -0.02],
    }));
  }

  return g;
}

/**
 * Glowing Code Workstation: Monitor + Mechanical Keyboard + Mouse + Studio Speakers
 */
function buildWorkstation(mats, monitorShaderMat) {
  const g = new THREE.Group();

  // Monitor stand foot & neck
  g.add(makeMesh(makeRoundedBoxGeo(0.32, 0.024, 0.22, 0.015), mats.metalMat, { pos: [0, 0.012, -0.14] }));
  g.add(makeMesh(new THREE.BoxGeometry(0.07, 0.24, 0.036), mats.metalMat, {
    pos: [0, 0.14, -0.18],
    rot: [-0.08, 0, 0],
  }));

  // Monitor chassis + custom shader glowing screen facing +Z
  const bezel = makeMesh(makeRoundedBoxGeo(0.84, 0.50, 0.048, 0.025), mats.charcoalMat, {
    pos: [0, 0.44, -0.14],
  });
  const screen = makeMesh(new THREE.PlaneGeometry(0.76, 0.42), monitorShaderMat, {
    pos: [0, 0.445, -0.112],
    cast: false,
    receive: false,
  });
  g.add(bezel, screen);

  // Subtle screen glow PointLight illuminating keyboard & desk mat
  const screenGlow = new THREE.PointLight('#6CE5DF', 0.95, 2.2, 2.0);
  screenGlow.position.set(0, 0.42, 0.12);
  g.add(screenGlow);

  // Compact Mechanical Keyboard with sculpted keycap clusters
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.04, 0.022, 0.22);
  kbGroup.rotation.x = 0.07;
  kbGroup.add(makeMesh(makeRoundedBoxGeo(0.42, 0.028, 0.155, 0.012), mats.creamMat, { pos: [0, 0, 0] }));
  // Individual keycap rows
  for (let r = 0; r < 4; r++) {
    const kz = -0.046 + r * 0.031;
    for (let c = 0; c < 11; c++) {
      const kx = -0.165 + c * 0.033;
      const isEsc = r === 0 && c === 0;
      const isEnter = r === 2 && c === 10;
      const keyMat = isEsc ? mats.terracottaMat : isEnter ? mats.amberAccentMat : mats.keycapMat;
      kbGroup.add(makeMesh(new THREE.BoxGeometry(0.026, 0.018, 0.024), keyMat, {
        pos: [kx, 0.02, kz],
        cast: false,
      }));
    }
  }
  g.add(kbGroup);

  // Wireless mouse
  g.add(makeMesh(makeRoundedBoxGeo(0.075, 0.032, 0.115, 0.024), mats.creamMat, {
    pos: [0.27, 0.018, 0.22],
  }));

  // Paired compact oak studio monitor speakers flanking the display
  for (const sx of [-0.56, 0.56]) {
    const spk = new THREE.Group();
    spk.position.set(sx, 0.135, -0.15);
    spk.rotation.y = sx < 0 ? 0.22 : -0.22;
    spk.add(makeMesh(makeRoundedBoxGeo(0.16, 0.26, 0.18, 0.018), mats.darkWoodMat));
    // Woofer & tweeter cones
    spk.add(makeMesh(new THREE.CylinderGeometry(0.048, 0.044, 0.02, 16), mats.charcoalMat, {
      pos: [0, -0.04, 0.088],
      rot: [Math.PI / 2, 0, 0],
      cast: false,
    }));
    spk.add(makeMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 14), mats.brassMat, {
      pos: [0, 0.06, 0.088],
      rot: [Math.PI / 2, 0, 0],
      cast: false,
    }));
    g.add(spk);
  }

  return { group: g, screenGlow };
}

/**
 * Ceramic Coffee Mug + Cork Coaster + Rising Deterministic Steam Wisps
 */
function buildSteamingMug(mats, { mugHex = '#E9DFCE', steamCount = 9, steamScale = 1.0 } = {}) {
  const g = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: mugHex, roughness: 0.32, metalness: 0.04 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: '#2F1B12', roughness: 0.22, metalness: 0.05 });

  // Cork coaster
  g.add(makeMesh(new THREE.CylinderGeometry(0.078, 0.08, 0.012, 16), mats.oakMat, { pos: [0, 0.006, 0] }));
  // Ceramic cup body
  g.add(makeMesh(new THREE.CylinderGeometry(0.058, 0.052, 0.125, 16), mugMat, { pos: [0, 0.074, 0] }));
  // Dark espresso/tea surface inside rim
  g.add(makeMesh(new THREE.CylinderGeometry(0.049, 0.049, 0.008, 14), coffeeMat, {
    pos: [0, 0.135, 0],
    cast: false,
  }));
  // Curved handle
  g.add(makeMesh(new THREE.TorusGeometry(0.036, 0.010, 8, 16, Math.PI * 1.15), mugMat, {
    pos: [0.054, 0.076, 0],
    rot: [0, 0, -Math.PI * 0.55],
  }));

  // Animated rising steam wisps (updated deterministically in seek(t))
  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.032 * steamScale, 10, 10);
  for (let i = 0; i < steamCount; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: '#FFF4E6',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(steamGeo, sMat);
    puff.position.set(0, 0.16, 0);
    g.add(puff);
    steamParticles.push({
      mesh: puff,
      mat: sMat,
      phase: i / steamCount,
      driftSeed: i * 1.91,
      maxHeight: 0.56 * steamScale,
      baseY: 0.16,
    });
  }

  return { group: g, steamParticles };
}

/**
 * Articulated Warm Amber Desk Lamp with Real PointLight + Volumetric Halo Cone
 */
function buildDeskLamp(mats, { shadeHex = '#2E4C47', lightColor = '#FFAE4A', intensity = 4.6 } = {}) {
  const g = new THREE.Group();
  const shadeMat = new THREE.MeshStandardMaterial({
    color: shadeHex,
    roughness: 0.52,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#FFF3D1',
    emissive: '#FFBA5A',
    emissiveIntensity: 3.2,
    roughness: 0.2,
  });

  // Weighted base + brass toggle switch knob
  g.add(makeMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.035, 18), mats.brassMat, { pos: [0, 0.018, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8), mats.charcoalMat, { pos: [0.055, 0.04, 0.04] }));

  // Articulated lower & upper arms
  g.add(makeMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 10), mats.brassMat, {
    pos: [0.04, 0.19, -0.02],
    rot: [0.08, 0, -0.22],
  }));
  g.add(makeMesh(new THREE.SphereGeometry(0.026, 10, 10), mats.brassMat, { pos: [0.08, 0.36, -0.04] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10), mats.brassMat, {
    pos: [-0.04, 0.49, 0.03],
    rot: [0.22, 0, 0.68],
  }));

  // Flared lamp head angled downward toward the workspace
  const head = new THREE.Group();
  head.position.set(-0.17, 0.56, 0.10);
  head.rotation.set(0.28, 0, 0.38);

  const shade = makeMesh(new THREE.ConeGeometry(0.15, 0.21, 20, 1, true), shadeMat, { pos: [0, 0, 0] });
  const cap = makeMesh(new THREE.CylinderGeometry(0.036, 0.044, 0.06, 14), mats.brassMat, { pos: [0, 0.105, 0] });
  const bulb = makeMesh(new THREE.SphereGeometry(0.052, 12, 12), bulbMat, { pos: [0, -0.05, 0], cast: false });

  // Soft volumetric warm halo cone beneath lamp shade
  const haloMat = createLampHaloMaterial({ colorHex: lightColor, opacity: 0.34 });
  const halo = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.08, 24, 1, true), haloMat);
  halo.position.set(0, -0.58, 0);

  // Real warm practical PointLight casting rich amber glow across desk & floor
  const light = new THREE.PointLight(lightColor, intensity, 6.8, 1.75);
  light.position.set(0, -0.14, 0);
  light.castShadow = false; // Main key casts crisp PCF shadows; practical fills warm pool cleanly

  head.add(shade, cap, bulb, halo, light);
  g.add(head);

  return { group: g, lights: [{ light, baseIntensity: intensity }], halos: [haloMat], bulbs: [{ mat: bulbMat, baseEmissive: 3.2 }] };
}

/**
 * Warm Frosted Amber Globe Lamp (Nightstand / Accent Practical)
 */
function buildGlobeLamp(mats, { lightColor = '#FFB35C', intensity = 3.2 } = {}) {
  const g = new THREE.Group();
  const globeMat = new THREE.MeshStandardMaterial({
    color: '#FFF1D4',
    emissive: '#FFAA47',
    emissiveIntensity: 2.6,
    roughness: 0.38,
  });

  g.add(makeMesh(new THREE.CylinderGeometry(0.095, 0.11, 0.045, 16), mats.brassMat, { pos: [0, 0.022, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.024, 0.032, 0.07, 12), mats.brassMat, { pos: [0, 0.075, 0] }));
  const globe = makeMesh(new THREE.SphereGeometry(0.135, 18, 16), globeMat, { pos: [0, 0.21, 0], cast: false });
  const light = new THREE.PointLight(lightColor, intensity, 5.8, 1.8);
  light.position.set(0, 0.28, 0);

  const haloMat = createLampHaloMaterial({ colorHex: lightColor, opacity: 0.18 });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), haloMat);
  halo.position.set(0, 0.21, 0);

  g.add(globe, light, halo);
  return { group: g, lights: [{ light, baseIntensity: intensity }], halos: [haloMat], bulbs: [{ mat: globeMat, baseEmissive: 2.6 }] };
}

/**
 * Tall Oak Bookshelf Packed with 30+ Seeded Color-Varied Books & Decor
 */
function buildBookshelf(mats, { width = 1.24, height = 2.26, depth = 0.44, seed = 808 } = {}) {
  const g = new THREE.Group();
  const rand = mulberry32(seed);
  const shelfCount = 4;

  // Vertical side panels
  for (const sx of [-width * 0.5 + 0.03, width * 0.5 - 0.03]) {
    g.add(makeMesh(new THREE.BoxGeometry(0.055, height, depth), mats.oakMat, { pos: [sx, height * 0.5, 0] }));
  }
  // Thin oak backing panel
  g.add(makeMesh(new THREE.BoxGeometry(width - 0.06, height - 0.12, 0.028), mats.darkWoodMat, {
    pos: [0, height * 0.5 + 0.04, -depth * 0.5 + 0.018],
  }));

  const bookColors = [
    '#C85A42', '#3B5E78', '#D99B4E', '#4F7A62', '#8B5A6E',
    '#E2D3BC', '#2E435A', '#B56B45', '#5C768D', '#9B4D3E',
  ];

  const shelfStep = (height - 0.22) / shelfCount;
  for (let s = 0; s <= shelfCount; s++) {
    const sy = 0.12 + s * shelfStep;
    g.add(makeMesh(new THREE.BoxGeometry(width - 0.04, 0.046, depth), mats.oakMat, { pos: [0, sy, 0] }));

    if (s < shelfCount) {
      let curX = -width * 0.5 + 0.095;
      const maxX = width * 0.5 - 0.10;
      let idx = 0;
      while (curX < maxX - 0.08) {
        // Leave one curated trinket gap on upper shelf
        if (s === 2 && idx === 4) {
          const vase = makeMesh(new THREE.CylinderGeometry(0.045, 0.068, 0.18, 12), mats.creamMat, {
            pos: [curX + 0.09, sy + 0.11, 0.02],
          });
          g.add(vase);
          curX += 0.22;
          idx++;
          continue;
        }
        const bw = 0.052 + rand() * 0.042;
        if (curX + bw > maxX) break;
        const bh = 0.22 + rand() * 0.14;
        const bd = depth * (0.64 + rand() * 0.22);
        const col = bookColors[Math.floor(rand() * bookColors.length)];
        const bMat = createBookMaterial(col, seed + s * 31 + idx);
        const lean = (curX > maxX - 0.19 && rand() < 0.55) ? -0.22 : 0;
        const book = makeMesh(new THREE.BoxGeometry(bw, bh, bd), bMat, {
          pos: [curX + bw * 0.5 + (lean ? 0.03 : 0), sy + 0.023 + bh * 0.5, 0.03],
          rot: [0, (rand() - 0.5) * 0.06, lean],
        });
        g.add(book);
        curX += bw + 0.008 + (lean ? 0.05 : 0);
        idx++;
      }
    }
  }

  // Trailing miniature vine pot perched on top of the bookshelf
  const topY = 0.12 + shelfCount * shelfStep + 0.025;
  g.add(makeMesh(new THREE.CylinderGeometry(0.095, 0.072, 0.14, 12), mats.terracottaMat, {
    pos: [width * 0.26, topY + 0.07, 0.02],
  }));
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    g.add(makeMesh(new THREE.SphereGeometry(0.048 - t * 0.012, 8, 8), i % 2 === 0 ? mats.leafMat : mats.leafLightMat, {
      pos: [width * 0.26 + Math.sin(i * 1.4) * 0.07, topY + 0.13 - t * 0.22, 0.14 + t * 0.14],
      scale: [1.1, 0.55, 1.0],
    }));
  }

  return g;
}

/**
 * Potted Sculpted Monstera Plant (Terracotta Pot + Arched Stems + Heart-Shaped Leaves)
 */
function buildPottedPlant(mats, { scale = 1.0, seed = 909 } = {}) {
  const g = new THREE.Group();
  const rand = mulberry32(seed);

  // Terracotta planter with flared rim lip + dark soil
  g.add(makeMesh(new THREE.CylinderGeometry(0.24, 0.175, 0.34, 18), mats.terracottaMat, { pos: [0, 0.17, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.265, 0.25, 0.06, 18), mats.terracottaMat, { pos: [0, 0.33, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), mats.soilMat, { pos: [0, 0.325, 0], cast: false }));

  // Sculpted heart-shaped monstera leaf geometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(-0.14, 0.04, -0.22, 0.22, -0.10, 0.36);
  leafShape.bezierCurveTo(-0.04, 0.43, 0.04, 0.43, 0.10, 0.36);
  leafShape.bezierCurveTo(0.22, 0.22, 0.14, 0.04, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 8,
  });

  const leafCount = 9;
  for (let i = 0; i < leafCount; i++) {
    const ang = (i / leafCount) * Math.PI * 2 + rand() * 0.35;
    const stemH = 0.38 + (i % 3) * 0.16 + rand() * 0.12;
    const tilt = 0.26 + (i % 2) * 0.24 + rand() * 0.12;

    const branch = new THREE.Group();
    branch.position.set(0, 0.32, 0);
    branch.rotation.y = ang;

    const stem = makeMesh(new THREE.CylinderGeometry(0.011, 0.016, stemH, 8), mats.stemMat, {
      pos: [0, stemH * 0.46, Math.sin(tilt) * stemH * 0.4],
      rot: [tilt, 0, 0],
    });
    const leaf = makeMesh(leafGeo, i % 2 === 0 ? mats.leafMat : mats.leafLightMat, {
      pos: [0, stemH * 0.88, Math.sin(tilt) * stemH * 0.82],
      rot: [tilt + 0.55, 0, (rand() - 0.5) * 0.2],
      scale: [0.85 + rand() * 0.35, 0.85 + rand() * 0.35, 1.0],
    });
    branch.add(stem, leaf);
    g.add(branch);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Cozy Platform Bed with Slatted Headboard, Plump Mattress, Knit Blanket & Pillows
 * Headboard is at -X so bed extends toward +X (ideal against Back-Left Wall!)
 */
function buildCozyBed(mats, { length = 1.92, width = 1.38 } = {}) {
  const g = new THREE.Group();

  // Oak platform base + short tapered legs
  g.add(makeMesh(makeRoundedBoxGeo(length, 0.18, width, 0.03), mats.oakMat, { pos: [0, 0.20, 0] }));
  const lx = length * 0.5 - 0.12;
  const lz = width * 0.5 - 0.12;
  for (const fx of [-lx, lx]) {
    for (const fz of [-lz, lz]) {
      g.add(makeMesh(new THREE.CylinderGeometry(0.034, 0.024, 0.13, 10), mats.darkWoodMat, { pos: [fx, 0.065, fz] }));
    }
  }

  // Slatted wooden headboard at -X end
  const hbX = -length * 0.5 + 0.04;
  g.add(makeMesh(new THREE.BoxGeometry(0.07, 0.92, 0.07), mats.darkWoodMat, { pos: [hbX, 0.56, -width * 0.5 + 0.04] }));
  g.add(makeMesh(new THREE.BoxGeometry(0.07, 0.92, 0.07), mats.darkWoodMat, { pos: [hbX, 0.56, width * 0.5 - 0.04] }));
  g.add(makeMesh(new THREE.BoxGeometry(0.075, 0.075, width), mats.oakMat, { pos: [hbX, 0.99, 0] }));
  for (let i = 0; i < 6; i++) {
    const sz = -width * 0.40 + (i / 5) * (width * 0.80);
    g.add(makeMesh(new THREE.BoxGeometry(0.04, 0.62, 0.095), mats.oakMat, { pos: [hbX, 0.64, sz] }));
  }

  // Soft cream linen mattress
  g.add(makeMesh(makeRoundedBoxGeo(length - 0.12, 0.24, width - 0.10, 0.075), mats.linenMat, {
    pos: [0.03, 0.39, 0],
  }));

  // Chunky knit wool throw blanket draped over foot half + overhanging side skirts
  const blkLen = length * 0.56;
  const blkX = length * 0.20;
  g.add(makeMesh(makeRoundedBoxGeo(blkLen, 0.09, width - 0.04, 0.04), mats.knitBlanketMat, {
    pos: [blkX, 0.495, 0],
  }));
  // Side blanket drapes
  g.add(makeMesh(makeRoundedBoxGeo(blkLen - 0.04, 0.26, 0.065, 0.025), mats.knitBlanketMat, {
    pos: [blkX, 0.37, width * 0.5 - 0.025],
  }));
  g.add(makeMesh(makeRoundedBoxGeo(blkLen - 0.04, 0.26, 0.065, 0.025), mats.knitBlanketMat, {
    pos: [blkX, 0.37, -width * 0.5 + 0.025],
  }));

  // Two plush angled pillows
  for (const pz of [-0.30, 0.30]) {
    g.add(makeMesh(makeRoundedBoxGeo(0.38, 0.15, 0.52, 0.065), mats.pillowMat, {
      pos: [-length * 0.5 + 0.33, 0.56, pz],
      rot: [0, pz > 0 ? -0.06 : 0.06, -0.26],
    }));
  }
  // Small terracotta accent bolster pillow
  g.add(makeMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 14), mats.terracottaMat, {
    pos: [-length * 0.5 + 0.58, 0.56, 0.02],
    rot: [Math.PI / 2, 0.12, 0],
  }));

  return g;
}

/**
 * Compact Oak Nightstand with Brass Knob Drawer
 */
function buildNightstand(mats) {
  const g = new THREE.Group();
  g.add(makeMesh(makeRoundedBoxGeo(0.54, 0.42, 0.52, 0.025), mats.oakMat, { pos: [0, 0.35, 0] }));
  g.add(makeMesh(makeRoundedBoxGeo(0.46, 0.16, 0.03, 0.01), mats.darkWoodMat, { pos: [0, 0.42, 0.265] }));
  g.add(makeMesh(new THREE.SphereGeometry(0.022, 10, 10), mats.brassMat, { pos: [0, 0.42, 0.29] }));
  g.add(makeMesh(makeRoundedBoxGeo(0.46, 0.15, 0.03, 0.01), mats.darkWoodMat, { pos: [0, 0.23, 0.265] }));
  g.add(makeMesh(new THREE.SphereGeometry(0.022, 10, 10), mats.brassMat, { pos: [0, 0.23, 0.29] }));
  for (const fx of [-0.20, 0.20]) {
    for (const fz of [-0.19, 0.19]) {
      g.add(makeMesh(new THREE.CylinderGeometry(0.024, 0.017, 0.15, 8), mats.darkWoodMat, { pos: [fx, 0.075, fz] }));
    }
  }
  return g;
}

/**
 * Woven Felt Geometric Floor Rug (slightly elevated to prevent Z-fighting)
 */
function buildWovenRug(mats, { width = 2.05, depth = 1.65 } = {}) {
  const g = new THREE.Group();
  g.add(makeMesh(makeRoundedBoxGeo(width, 0.026, depth, 0.02), mats.rugMat, {
    pos: [0, 0.014, 0],
    cast: false,
    receive: true,
  }));
  // Subtle braided edge tassels along short ends
  const count = 9;
  for (let i = 0; i < count; i++) {
    const fz = -depth * 0.42 + (i / (count - 1)) * (depth * 0.84);
    for (const side of [-1, 1]) {
      g.add(makeMesh(new THREE.BoxGeometry(0.07, 0.012, 0.024), mats.creamMat, {
        pos: [side * (width * 0.5 + 0.03), 0.008, fz],
        cast: false,
      }));
    }
  }
  return g;
}

/**
 * Floating Wall Shelf + Framed Art Prints + Warm Draped Fairy String Lights
 */
function buildWallDecorAndFairyLights(mats, { wall = 'backLeft', roomHalf = 2.48, posterVariants = ['moonMountains', 'botanical'] } = {}) {
  const g = new THREE.Group();
  const bulbs = [];

  const innerX = -roomHalf + 0.03;
  // Floating wooden shelf on Back-Left Wall above bed
  const shelf = makeMesh(new THREE.BoxGeometry(0.22, 0.048, 1.38), mats.oakMat, {
    pos: [innerX + 0.10, 2.24, 0.88],
  });
  g.add(shelf);

  // Small decor objects on floating shelf: mini books + ceramic pitcher
  const miniColors = ['#D98E54', '#4B7463', '#3E5B7C'];
  for (let i = 0; i < 3; i++) {
    g.add(makeMesh(new THREE.BoxGeometry(0.14, 0.19 - i * 0.015, 0.055), createBookMaterial(miniColors[i], 950 + i), {
      pos: [innerX + 0.10, 2.36 - i * 0.007, 0.42 + i * 0.062],
    }));
  }
  g.add(makeMesh(new THREE.CylinderGeometry(0.048, 0.068, 0.16, 12), mats.creamMat, {
    pos: [innerX + 0.11, 2.34, 1.24],
  }));

  // Two framed art prints hanging below/beside shelf
  const posterZ = [0.55, 1.28];
  for (let i = 0; i < 2; i++) {
    const pz = posterZ[i];
    const py = 1.66 + (i % 2) * 0.08;
    const pW = 0.54;
    const pH = 0.70;
    const frame = makeMesh(new THREE.BoxGeometry(0.045, pH + 0.06, pW + 0.06), mats.darkWoodMat, {
      pos: [innerX + 0.02, py, pz],
    });
    const art = makeMesh(
      new THREE.PlaneGeometry(pW, pH),
      createWallPosterMaterial(posterVariants[i % posterVariants.length], 610 + i),
      { pos: [innerX + 0.048, py, pz], rot: [0, Math.PI / 2, 0], cast: false }
    );
    g.add(frame, art);
  }

  // Draped warm fairy string lights along upper Back-Left Wall
  const pts = [];
  const bulbCount = 11;
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const z = -2.18 + u * 4.25;
    const sag = Math.sin(u * Math.PI * 2) * 0.18 + Math.sin(u * Math.PI) * 0.12;
    const y = 2.86 - Math.abs(sag);
    pts.push(new THREE.Vector3(innerX + 0.04, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.009, 6, false),
    mats.charcoalMat
  );
  g.add(wire);

  const fairyMat = new THREE.MeshStandardMaterial({
    color: '#FFF4D4',
    emissive: '#FFBE63',
    emissiveIntensity: 3.0,
    roughness: 0.25,
  });
  for (let i = 1; i < bulbCount; i++) {
    const p = curve.getPoint(i / bulbCount);
    const b = makeMesh(new THREE.SphereGeometry(0.032, 8, 8), fairyMat, {
      pos: [p.x + 0.015, p.y - 0.025, p.z],
      cast: false,
    });
    g.add(b);
  }
  bulbs.push({ mat: fairyMat, baseEmissive: 3.0 });

  // Soft warm ambient wash from the draped fairy light strand onto framed art & plaster wall
  const fairyLight = new THREE.PointLight('#FFC062', 1.6, 4.2, 1.8);
  fairyLight.position.set(innerX + 0.38, 2.48, 0.45);
  g.add(fairyLight);

  return { group: g, bulbs, lights: [{ light: fairyLight, baseIntensity: 1.6 }] };
}

/**
 * Woven Floor Pouf + Vinyl Record Crate (Cozy Foreground Accent)
 */
function buildCozyPoufCorner(mats) {
  const g = new THREE.Group();
  // Knitted round floor pouf
  g.add(makeMesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 20), mats.knitBlanketMat, { pos: [0, 0.14, 0] }));
  g.add(makeMesh(new THREE.SphereGeometry(0.32, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), mats.knitBlanketMat, {
    pos: [0, 0.22, 0],
    scale: [1, 0.32, 1],
  }));
  // Open book resting neatly on pouf
  g.add(makeMesh(new THREE.BoxGeometry(0.24, 0.028, 0.18), mats.creamMat, {
    pos: [0.02, 0.32, -0.02],
    rot: [0, 0.42, 0],
  }));
  return g;
}

/**
 * Midnight Ramen Bar Components: Hinoki Counter, Steam Pot, Ramen Bowls, Stools, Paper Lanterns & Noren
 */
function buildRamenCounter(mats) {
  const g = new THREE.Group();
  const steamParticles = [];

  // Tiled front counter body + thick hinoki cedar countertop
  g.add(makeMesh(new THREE.BoxGeometry(2.85, 0.96, 0.72), mats.tileMat, { pos: [0, 0.48, 0] }));
  g.add(makeMesh(makeRoundedBoxGeo(3.04, 0.095, 0.92, 0.03), mats.oakMat, { pos: [0, 1.00, 0.06] }));
  // Raised back pass ledge
  g.add(makeMesh(makeRoundedBoxGeo(2.96, 0.06, 0.24, 0.02), mats.darkWoodMat, { pos: [0, 1.24, -0.26] }));
  g.add(makeMesh(new THREE.BoxGeometry(2.85, 0.22, 0.08), mats.darkWoodMat, { pos: [0, 1.12, -0.26] }));

  // Large simmering cast-iron broth pot behind counter with animated rising steam
  const potGroup = new THREE.Group();
  potGroup.position.set(-0.92, 1.05, -0.14);
  potGroup.add(makeMesh(new THREE.CylinderGeometry(0.22, 0.20, 0.26, 18), mats.charcoalMat, { pos: [0, 0.13, 0] }));
  potGroup.add(makeMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.015, 16), new THREE.MeshStandardMaterial({ color: '#C98A42', roughness: 0.25 }), { pos: [0, 0.24, 0], cast: false }));
  g.add(potGroup);

  const steamGeo = new THREE.SphereGeometry(0.055, 10, 10);
  for (let i = 0; i < 12; i++) {
    const sMat = new THREE.MeshBasicMaterial({ color: '#FFF6E8', transparent: true, opacity: 0.30, depthWrite: false });
    const puff = new THREE.Mesh(steamGeo, sMat);
    potGroup.add(puff);
    steamParticles.push({ mesh: puff, mat: sMat, phase: i / 12, driftSeed: i * 1.73, maxHeight: 0.95, baseY: 0.28 });
  }

  // Two detailed served Ramen Bowls with broth, noodles, narutomaki, nori & chopsticks
  const bowlMat = new THREE.MeshStandardMaterial({ color: '#212731', roughness: 0.32 });
  const brothMat = new THREE.MeshStandardMaterial({ color: '#D69A4B', roughness: 0.22 });
  const noriMat = new THREE.MeshStandardMaterial({ color: '#1F3026', roughness: 0.85 });
  for (const bx of [-0.15, 0.72]) {
    const bowl = new THREE.Group();
    bowl.position.set(bx, 1.05, 0.16);
    bowl.add(makeMesh(new THREE.CylinderGeometry(0.155, 0.095, 0.12, 18), bowlMat, { pos: [0, 0.06, 0] }));
    bowl.add(makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 16), brothMat, { pos: [0, 0.11, 0], cast: false }));
    // Soft-boiled egg halves & naruto slice
    bowl.add(makeMesh(new THREE.SphereGeometry(0.036, 10, 8), mats.creamMat, { pos: [-0.04, 0.12, 0.03], scale: [1, 0.5, 1.2], cast: false }));
    bowl.add(makeMesh(new THREE.SphereGeometry(0.022, 8, 8), mats.amberAccentMat, { pos: [-0.04, 0.132, 0.03], scale: [1, 0.5, 1], cast: false }));
    // Nori seaweed sheet tucked at edge
    bowl.add(makeMesh(new THREE.BoxGeometry(0.085, 0.10, 0.012), noriMat, { pos: [0.075, 0.15, -0.05], rot: [-0.3, -0.3, 0.15] }));
    // Bamboo chopsticks resting across rim
    bowl.add(makeMesh(new THREE.CylinderGeometry(0.006, 0.004, 0.34, 6), mats.oakMat, { pos: [0.02, 0.13, 0.11], rot: [0, 0.2, Math.PI / 2] }));
    bowl.add(makeMesh(new THREE.CylinderGeometry(0.006, 0.004, 0.34, 6), mats.oakMat, { pos: [0.02, 0.13, 0.135], rot: [0, 0.25, Math.PI / 2] }));
    g.add(bowl);

    // Individual delicate steam wisps rising from each ramen bowl
    for (let k = 0; k < 5; k++) {
      const sMat = new THREE.MeshBasicMaterial({ color: '#FFF4E6', transparent: true, opacity: 0.28, depthWrite: false });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), sMat);
      bowl.add(puff);
      steamParticles.push({ mesh: puff, mat: sMat, phase: (k / 5 + bx * 0.3) % 1, driftSeed: k * 2.1 + bx, maxHeight: 0.52, baseY: 0.16 });
    }
  }

  return { group: g, steamParticles };
}

function buildRamenStool(mats) {
  const g = new THREE.Group();
  g.add(makeMesh(new THREE.CylinderGeometry(0.21, 0.20, 0.065, 18), mats.oakMat, { pos: [0, 0.68, 0] }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(makeMesh(new THREE.CylinderGeometry(0.022, 0.018, 0.69, 8), mats.darkWoodMat, {
      pos: [Math.cos(a) * 0.14, 0.33, Math.sin(a) * 0.14],
      rot: [Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09],
    }));
  }
  g.add(makeMesh(new THREE.TorusGeometry(0.16, 0.015, 8, 16), mats.charcoalMat, {
    pos: [0, 0.24, 0],
    rot: [Math.PI / 2, 0, 0],
  }));
  return g;
}

function buildHangingLanterns(mats, { count = 3, span = 2.4, yBeam = 2.86 } = {}) {
  const g = new THREE.Group();
  const lights = [];
  const halos = [];
  const bulbs = [];

  // Overhead cedar support timber beam
  g.add(makeMesh(new THREE.BoxGeometry(span + 0.8, 0.11, 0.12), mats.darkWoodMat, { pos: [0, yBeam, 0] }));

  for (let i = 0; i < count; i++) {
    const lx = -span * 0.5 + (count > 1 ? (i / (count - 1)) * span : 0);
    const lColor = i === 1 ? '#FF9A44' : '#FF7248';
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#FFE7C4',
      emissive: lColor,
      emissiveIntensity: 2.3,
      roughness: 0.72,
    });
    const cordH = 0.28 + (i % 2) * 0.07;
    g.add(makeMesh(new THREE.CylinderGeometry(0.008, 0.008, cordH, 6), mats.charcoalMat, {
      pos: [lx, yBeam - cordH * 0.5, 0],
    }));
    const ly = yBeam - cordH - 0.16;
    g.add(makeMesh(new THREE.SphereGeometry(0.17, 16, 14), lanternMat, {
      pos: [lx, ly, 0],
      scale: [0.92, 1.24, 0.92],
      cast: false,
    }));
    // Top & bottom dark wooden lantern rings
    g.add(makeMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), mats.charcoalMat, { pos: [lx, ly + 0.20, 0] }));
    g.add(makeMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), mats.charcoalMat, { pos: [lx, ly - 0.20, 0] }));

    const light = new THREE.PointLight(lColor, 3.6, 5.5, 1.7);
    light.position.set(lx, ly - 0.10, 0.12);
    g.add(light);
    lights.push({ light, baseIntensity: 3.6 });
    bulbs.push({ mat: lanternMat, baseEmissive: 2.3 });

    const haloMat = createLampHaloMaterial({ colorHex: lColor, opacity: 0.22 });
    const halo = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.45, 20, 1, true), haloMat);
    halo.position.set(lx, ly - 0.78, 0);
    g.add(halo);
    halos.push(haloMat);
  }

  return { group: g, lights, halos, bulbs };
}

/**
 * Plush Reading Armchair + Brass Floor Lamp (Sunlit Bookshop)
 */
function buildReadingArmchair(mats, { fabricHex = '#B55B42' } = {}) {
  const g = new THREE.Group();
  const fabMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.94, metalness: 0.0 });
  g.add(makeMesh(makeRoundedBoxGeo(0.92, 0.22, 0.88, 0.06), fabMat, { pos: [0, 0.34, 0] }));
  g.add(makeMesh(makeRoundedBoxGeo(0.86, 0.66, 0.22, 0.07), fabMat, { pos: [0, 0.72, -0.34], rot: [-0.12, 0, 0] }));
  for (const sx of [-0.40, 0.40]) {
    g.add(makeMesh(makeRoundedBoxGeo(0.18, 0.38, 0.80, 0.05), fabMat, { pos: [sx, 0.50, -0.02] }));
  }
  for (const fx of [-0.34, 0.34]) {
    for (const fz of [-0.32, 0.32]) {
      g.add(makeMesh(new THREE.CylinderGeometry(0.032, 0.022, 0.24, 10), mats.darkWoodMat, { pos: [fx, 0.12, fz] }));
    }
  }
  return g;
}

function buildFloorLamp(mats) {
  const g = new THREE.Group();
  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#F5E5C7',
    emissive: '#FFBE68',
    emissiveIntensity: 1.5,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  g.add(makeMesh(new THREE.CylinderGeometry(0.19, 0.21, 0.045, 18), mats.brassMat, { pos: [0, 0.022, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.02, 0.024, 1.58, 12), mats.brassMat, { pos: [0, 0.82, 0] }));
  g.add(makeMesh(new THREE.CylinderGeometry(0.16, 0.25, 0.32, 20, 1, true), shadeMat, { pos: [0, 1.62, 0] }));
  const light = new THREE.PointLight('#FFC06B', 3.4, 6.2, 1.7);
  light.position.set(0, 1.54, 0);
  const haloMat = createLampHaloMaterial({ colorHex: '#FFBE63', opacity: 0.22 });
  const halo = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.55, 22, 1, true), haloMat);
  halo.position.set(0, 0.82, 0);
  g.add(light, halo);
  return { group: g, lights: [{ light, baseIntensity: 3.4 }], halos: [haloMat], bulbs: [{ mat: shadeMat, baseEmissive: 1.5 }] };
}

/**
 * Exterior 3D Falling Rain Curtain (just behind the recessed window pane)
 */
function buildExteriorRainCurtain({ width = 2.0, height = 1.6, count = 34 } = {}) {
  const g = new THREE.Group();
  const streaks = [];
  const rand = mulberry32(4242);
  const geo = new THREE.BoxGeometry(0.011, 0.22, 0.011);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? '#9AD6FF' : '#D8EEFF',
      transparent: true,
      opacity: 0.34 + rand() * 0.26,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    const x = (rand() - 0.5) * width;
    const z = -0.08 - rand() * 0.14;
    const speed = 2.2 + rand() * 1.4;
    const phase = rand();
    m.rotation.z = 0.08;
    g.add(m);
    streaks.push({ mesh: m, x, z, speed, phase, height });
  }
  return { group: g, streaks };
}

/**
 * Volumetric Golden Sunbeams for Sunlit Bookshop Preset
 */
function buildSunbeams() {
  const g = new THREE.Group();
  const beamMat = createLampHaloMaterial({ colorHex: '#FFE2A3', opacity: 0.17 });
  for (let i = 0; i < 3; i++) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.92, 3.8, 18, 1, true), beamMat);
    beam.position.set(-0.2 + i * 0.72, 1.25, -0.78);
    beam.rotation.set(0.62, 0.0, -0.36);
    g.add(beam);
  }
  return { group: g, halos: [beamMat] };
}

/**
 * Floating Warm Ambient Dust Motes Inside Room Volume
 */
function buildAmbientDustMotes(count = 18, colorHex = '#FFE3B0') {
  const g = new THREE.Group();
  const motes = [];
  const rand = mulberry32(7717);
  const geo = new THREE.SphereGeometry(0.011, 6, 6);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    const base = [
      (rand() - 0.5) * 4.2,
      0.35 + rand() * 2.35,
      (rand() - 0.5) * 4.2,
    ];
    m.position.set(base[0], base[1], base[2]);
    g.add(m);
    motes.push({ mesh: m, mat, base, seed: rand() * 100 });
  }
  return { group: g, motes };
}

/**
 * Shared Palette & Procedural Material Bundle Builder per Room Preset
 */
function createRoomMaterials(presetName) {
  const isRamen = presetName === 'midnight-ramen-bar';
  const isBookshop = presetName === 'sunlit-bookshop';
  const isMicro = presetName === 'tiny-micro-apartment';

  return {
    floorMat: isRamen
      ? createCeramicTileMaterial({ tileHex: '#3A414D', groutHex: '#1F242D', cols: 5, rows: 5, stagger: false, seed: 511, roughness: 0.72, repeat: [2, 2] })
      : createWoodPlankMaterial({
          baseHex: isBookshop ? '#BA8454' : isMicro ? '#CCA378' : '#B07B4E',
          grainHex: isBookshop ? '#7C512B' : isMicro ? '#8F6A46' : '#734A28',
          plankRows: 8,
          seed: isBookshop ? 114 : isMicro ? 128 : 101,
          roughness: 0.84,
          repeat: [2, 2],
        }),
    wallMat: createPlasterMaterial({
      baseHex: isRamen ? '#353C4A' : isBookshop ? '#E6DEC9' : isMicro ? '#ECE4D7' : '#D9CFC0',
      shadowHex: isRamen ? '#242934' : isBookshop ? '#C9BCA3' : isMicro ? '#D0C5B4' : '#B7AA96',
      seed: 205,
      roughness: 0.93,
    }),
    plinthMat: new THREE.MeshStandardMaterial({ color: isRamen ? '#20242E' : '#3B3430', roughness: 0.92 }),
    plinthDarkMat: new THREE.MeshStandardMaterial({ color: '#1A1C24', roughness: 0.94 }),
    cutCapMat: new THREE.MeshStandardMaterial({ color: isRamen ? '#4E5666' : '#EFE7D8', roughness: 0.90 }),
    trimMat: new THREE.MeshStandardMaterial({ color: isRamen ? '#2B241E' : '#6F4C31', roughness: 0.85 }),
    oakMat: createWoodPlankMaterial({ baseHex: '#B68352', grainHex: '#7A512D', plankRows: 4, seed: 166, roughness: 0.82, repeat: [1, 1] }),
    darkWoodMat: createWoodPlankMaterial({ baseHex: '#63422B', grainHex: '#3C2617', plankRows: 4, seed: 177, roughness: 0.84, repeat: [1, 1] }),
    rugMat: createWovenRugMaterial({
      baseHex: isBookshop ? '#A85742' : isMicro ? '#4A6E78' : '#C16349',
      accentHex: '#F3E7D4',
      trimHex: '#253549',
      seed: 312,
    }),
    knitBlanketMat: createKnitBlanketMaterial({
      baseHex: isMicro ? '#56786D' : '#D6834B',
      stripeHex: '#F4E8D5',
      seed: 418,
    }),
    tileMat: createCeramicTileMaterial({
      tileHex: isRamen ? '#DCE4E8' : '#E9EFEF',
      groutHex: '#525C68',
      cols: 6,
      rows: 8,
      stagger: true,
      seed: 522,
      roughness: 0.44,
    }),
    linenMat: new THREE.MeshStandardMaterial({ color: '#F0E7D8', roughness: 0.94 }),
    pillowMat: new THREE.MeshStandardMaterial({ color: '#FAF4EA', roughness: 0.95 }),
    creamMat: new THREE.MeshStandardMaterial({ color: '#EAE0D0', roughness: 0.84 }),
    charcoalMat: new THREE.MeshStandardMaterial({ color: '#242934', roughness: 0.62, metalness: 0.25 }),
    charcoalFeltMat: new THREE.MeshStandardMaterial({ color: '#2D3442', roughness: 0.95 }),
    keycapMat: new THREE.MeshStandardMaterial({ color: '#D8D0C4', roughness: 0.78 }),
    amberAccentMat: new THREE.MeshStandardMaterial({ color: '#F09A43', roughness: 0.58 }),
    metalMat: new THREE.MeshStandardMaterial({ color: '#9BA5B4', roughness: 0.35, metalness: 0.78 }),
    brassMat: new THREE.MeshStandardMaterial({ color: '#C99C54', roughness: 0.34, metalness: 0.76 }),
    terracottaMat: new THREE.MeshStandardMaterial({ color: '#C46848', roughness: 0.88 }),
    soilMat: new THREE.MeshStandardMaterial({ color: '#33251B', roughness: 0.96 }),
    stemMat: new THREE.MeshStandardMaterial({ color: '#385C3F', roughness: 0.86 }),
    leafMat: new THREE.MeshStandardMaterial({ color: '#2F6849', roughness: 0.74 }),
    leafLightMat: new THREE.MeshStandardMaterial({ color: '#4A8961', roughness: 0.74 }),
  };
}

/**
 * Main Modular Cutaway Room Factory
 * Returns { root, preset, assemblyItems, colliders, shaders, steamParticles, rainStreaks, dustMotes, lampGroups }
 */
export function buildCozyRoom(presetName = 'rainy-coder-loft', scheduleOverrides = {}) {
  const key = ROOM_PRESETS[presetName] ? presetName : 'rainy-coder-loft';
  const preset = ROOM_PRESETS[key];
  const mats = createRoomMaterials(key);

  const root = new THREE.Group();
  const assemblyItems = [];
  const colliders = [];
  const shaders = [];
  const steamParticles = [];
  const rainStreaks = [];
  const lampGroups = [];

  const getAt = (id, fallback) => (
    scheduleOverrides && typeof scheduleOverrides[id] === 'number' ? scheduleOverrides[id] : fallback
  );

  function register(id, group, {
    label = id,
    assembleAt = 0.0,
    duration = 0.65,
    dropHeight = 0.72,
    sfxType = 'wood_snap_1',
    collider = false,
    lampData = null,
    lampOnAt = null,
  } = {}) {
    root.add(group);
    const item = {
      id,
      label,
      group,
      targetPos: group.position.clone(),
      targetScale: group.scale.clone(),
      assembleAt: getAt(id, assembleAt),
      duration,
      dropHeight,
      sfxType,
      lampData,
      lampOnAt: lampOnAt !== null ? getAt(`${id}_on`, lampOnAt) : null,
    };
    assemblyItems.push(item);
    if (collider) colliders.push({ id, group });
    if (lampData) lampGroups.push({ item, lampData });
    return item;
  }

  // Animated Window Shader (rainy night OR sunlit golden hour)
  const rainWindowMat = createRainWindowMaterial({
    skyTop: key === 'midnight-ramen-bar' ? '#120F28' : key === 'sunlit-bookshop' ? '#6AA7CF' : '#0B162E',
    skyBottom: key === 'midnight-ramen-bar' ? '#2A224B' : key === 'sunlit-bookshop' ? '#F8D49A' : '#1E3762',
    bokehWarm: key === 'midnight-ramen-bar' ? '#FF7D4D' : '#FFB252',
    bokehCool: key === 'midnight-ramen-bar' ? '#58E6EB' : '#5FC2FF',
    rainIntensity: preset.hasRain ? 1.0 : 0.0,
    daylight: !preset.isNight,
  });
  shaders.push(rainWindowMat);

  // 1. Cutaway Architectural Shell (Slab + Walls + Recessed Window)
  const shell = buildCutawayShell(mats, {
    roomHalf: 2.48,
    wallH: 3.18,
    wallT: 0.28,
    winWall: 'backRight',
    winCenter: key === 'midnight-ramen-bar' ? 0.15 : 0.34,
    winW: key === 'midnight-ramen-bar' ? 2.45 : 2.08,
    winBot: 1.18,
    winTop: 2.74,
    rainWindowMat,
    isDaylight: !preset.isNight,
  });
  register('slab', shell.slabGroup, { label: 'OAK PLANK FLOOR & SLAB', assembleAt: 0.0, duration: 0.65, dropHeight: 0.55, sfxType: 'wood_snap_1' });
  register('walls', shell.wallsGroup, { label: 'MATTE PLASTER WALLS', assembleAt: 0.45, duration: 0.68, dropHeight: 0.65, sfxType: 'wood_snap_2' });
  register('window', shell.windowGroup, { label: 'RECESSED RAINY WINDOW', assembleAt: 1.05, duration: 0.60, dropHeight: 0.40, sfxType: 'wood_snap_1' });

  // Exterior 3D falling rain streaks outside the recessed window (if rainy)
  if (preset.hasRain) {
    const rainCurtain = buildExteriorRainCurtain({ width: 2.0, height: 1.5, count: 32 });
    rainCurtain.group.position.set(key === 'midnight-ramen-bar' ? 0.15 : 0.34, 1.96, -2.56);
    root.add(rainCurtain.group);
    rainStreaks.push(...rainCurtain.streaks);
  }

  // Preset-specific Furniture Choreography (zero overlaps!)
  if (key === 'rainy-coder-loft') {
    // 2. Woven Geometric Floor Rug
    const rug = buildWovenRug(mats, { width: 2.02, depth: 1.56 });
    rug.position.set(0.68, 0.0, 0.88);
    register('rug', rug, { label: 'WOVEN FELT RUG', assembleAt: 1.60, duration: 0.55, dropHeight: 0.32, sfxType: 'soft_pop' });

    // 3. Tall Oak Bookshelf packed with seeded books (Back-Left corner facing +X)
    const shelf = buildBookshelf(mats, { width: 1.18, height: 2.26, depth: 0.44, seed: 811 });
    shelf.position.set(-2.14, 0.0, -1.60);
    shelf.rotation.y = Math.PI / 2;
    register('bookshelf', shelf, { label: 'OAK BOOKSHELF & BOOKS', assembleAt: 2.15, duration: 0.68, dropHeight: 0.78, sfxType: 'wood_snap_2', collider: true });

    // 4. Cozy Platform Bed with Chunky Knit Blanket (Back-Left Wall front half)
    const bed = buildCozyBed(mats, { length: 1.88, width: 1.36 });
    bed.position.set(-1.42, 0.0, 1.10);
    register('bed', bed, { label: 'PLATFORM BED & KNIT THROW', assembleAt: 2.85, duration: 0.68, dropHeight: 0.72, sfxType: 'wood_snap_1', collider: true });

    // 5. Nightstand + Warm Amber Globe Lamp (between bookshelf and bed)
    const night = buildNightstand(mats);
    night.position.set(-2.10, 0.0, -0.32);
    night.rotation.y = Math.PI / 2;
    register('nightstand', night, { label: 'BEDSIDE NIGHTSTAND', assembleAt: 3.55, duration: 0.55, dropHeight: 0.62, sfxType: 'wood_snap_2', collider: true });

    const globeLamp = buildGlobeLamp(mats, { lightColor: '#FFAC4E', intensity: 3.3 });
    globeLamp.group.position.set(-2.10, 0.56, -0.32);
    register('globeLamp', globeLamp.group, {
      label: 'WARM AMBER GLOBE LAMP',
      assembleAt: 4.05,
      duration: 0.55,
      dropHeight: 0.45,
      sfxType: 'lamp_click',
      lampData: globeLamp,
      lampOnAt: 4.35,
    });

    // 6. Mid-Century Wooden Desk under the Rainy Window (Back-Right Wall facing +Z)
    const desk = buildWoodenDesk(mats, { width: 1.98, depth: 0.88, height: 0.84 });
    desk.position.set(0.24, 0.0, -1.94);
    register('desk', desk, { label: 'OAK WORKSTATION DESK', assembleAt: 4.55, duration: 0.68, dropHeight: 0.76, sfxType: 'wood_snap_1', collider: true });

    // 7. Ergonomic Cozy Chair casually angled in front of desk
    const chair = buildDeskChair(mats, { cushionHex: '#3A6373' });
    chair.position.set(0.14, 0.0, -0.94);
    chair.rotation.y = Math.PI - 0.88;
    register('chair', chair, { label: 'ERGONOMIC PLYWOOD CHAIR', assembleAt: 5.20, duration: 0.62, dropHeight: 0.65, sfxType: 'soft_pop', collider: true });

    // 8. Glowing Code Monitor, Mechanical Keyboard & Studio Speakers
    const monShader = createMonitorShaderMaterial();
    shaders.push(monShader);
    const workstation = buildWorkstation(mats, monShader);
    workstation.group.position.set(0.10, 0.84, -1.98);
    register('workstation', workstation.group, {
      label: 'GLOWING CODE MONITOR',
      assembleAt: 5.80,
      duration: 0.60,
      dropHeight: 0.55,
      sfxType: 'soft_pop',
      lampData: { lights: [{ light: workstation.screenGlow, baseIntensity: 1.05 }], halos: [], bulbs: [] },
      lampOnAt: 6.10,
    });

    // 9. Steaming Ceramic Coffee Mug on desk
    const mug = buildSteamingMug(mats, { mugHex: '#EFE4D2', steamCount: 9 });
    mug.group.position.set(-0.56, 0.84, -1.72);
    register('mug', mug.group, { label: 'STEAMING COFFEE MUG', assembleAt: 6.45, duration: 0.52, dropHeight: 0.42, sfxType: 'ceramic_clink' });
    steamParticles.push(...mug.steamParticles);

    // 10. Articulated Warm Amber Desk Lamp with Volumetric Halo Cone
    const deskLamp = buildDeskLamp(mats, { shadeHex: '#2B4C48', lightColor: '#FFAC46', intensity: 5.2 });
    deskLamp.group.position.set(1.00, 0.84, -2.04);
    register('deskLamp', deskLamp.group, {
      label: 'AMBER TASK LAMP & HALO',
      assembleAt: 6.95,
      duration: 0.58,
      dropHeight: 0.50,
      sfxType: 'lamp_click',
      lampData: deskLamp,
      lampOnAt: 7.35,
    });

    // 11. Lush Potted Monstera Plant framing the right side of the desk
    const plant = buildPottedPlant(mats, { scale: 0.94, seed: 912 });
    plant.position.set(1.92, 0.0, -1.62);
    register('plant', plant, { label: 'POTTED MONSTERA PLANT', assembleAt: 7.55, duration: 0.62, dropHeight: 0.68, sfxType: 'soft_pop', collider: true });

    // 12. Cozy Floor Pouf Accent + Framed Art & Warm Draped Fairy Lights
    const pouf = buildCozyPoufCorner(mats);
    pouf.position.set(1.62, 0.0, 0.82);
    register('pouf', pouf, { label: 'KNIT FLOOR POUF', assembleAt: 8.10, duration: 0.55, dropHeight: 0.45, sfxType: 'soft_pop', collider: true });

    const decor = buildWallDecorAndFairyLights(mats, { roomHalf: 2.48, posterVariants: ['moonMountains', 'botanical'] });
    register('wallDecor', decor.group, {
      label: 'WALL ART & FAIRY LIGHTS',
      assembleAt: 8.55,
      duration: 0.60,
      dropHeight: 0.35,
      sfxType: 'cozy_chime',
      lampData: { lights: decor.lights, halos: [], bulbs: decor.bulbs },
      lampOnAt: 8.80,
    });
  } else if (key === 'midnight-ramen-bar') {
    // 2. Main L-Bar Counter + Simmering Broth Pot + Ramen Bowls
    const counter = buildRamenCounter(mats);
    counter.group.position.set(0.28, 0.0, -0.58);
    register('ramenCounter', counter.group, { label: 'HINOKI RAMEN COUNTER', assembleAt: 1.75, duration: 0.72, dropHeight: 0.75, sfxType: 'wood_snap_1', collider: true });
    steamParticles.push(...counter.steamParticles);

    // 3. Three Wooden Ramen Bar Stools
    const stoolXs = [-0.62, 0.28, 1.18];
    stoolXs.forEach((sx, idx) => {
      const stool = buildRamenStool(mats);
      stool.position.set(sx, 0.0, 0.54);
      register(`stool_${idx + 1}`, stool, { label: 'WOODEN BAR STOOLS', assembleAt: 2.75 + idx * 0.45, duration: 0.55, dropHeight: 0.55, sfxType: 'soft_pop', collider: true });
    });

    // 4. Back Wall Shelving + Menu Chalkboard + Noren Curtain
    const shelf = buildBookshelf(mats, { width: 1.24, height: 2.15, depth: 0.42, seed: 822 });
    shelf.position.set(-2.14, 0.0, -1.35);
    shelf.rotation.y = Math.PI / 2;
    register('backShelf', shelf, { label: 'SAKE & BOWL SHELVING', assembleAt: 4.30, duration: 0.65, dropHeight: 0.70, sfxType: 'wood_snap_2', collider: true });

    // Split indigo Noren doorway curtain along Back-Left Wall
    const noren = new THREE.Group();
    const norenMat = new THREE.MeshStandardMaterial({ color: '#243B5E', roughness: 0.94, side: THREE.DoubleSide });
    noren.add(makeMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.56, 8), mats.oakMat, { pos: [-2.34, 2.38, 0.85], rot: [Math.PI / 2, 0, 0] }));
    for (let i = 0; i < 3; i++) {
      noren.add(makeMesh(new THREE.BoxGeometry(0.03, 0.68, 0.44), norenMat, { pos: [-2.32, 2.02, 0.36 + i * 0.49] }));
    }
    // Menu board
    noren.add(makeMesh(new THREE.BoxGeometry(0.05, 0.82, 0.64), mats.darkWoodMat, { pos: [-2.42, 1.62, -0.35] }));
    noren.add(makeMesh(new THREE.PlaneGeometry(0.56, 0.74), createWallPosterMaterial('ramenMenu', 655), { pos: [-2.39, 1.62, -0.35], rot: [0, Math.PI / 2, 0], cast: false }));
    register('noren', noren, { label: 'INDIGO NOREN & MENU', assembleAt: 5.20, duration: 0.60, dropHeight: 0.45, sfxType: 'soft_pop' });

    // 5. Potted Bamboo / Monstera Corner Plant
    const plant = buildPottedPlant(mats, { scale: 0.96, seed: 944 });
    plant.position.set(-1.78, 0.0, 1.58);
    register('plant', plant, { label: 'CORNER PLANTER', assembleAt: 6.10, duration: 0.60, dropHeight: 0.55, sfxType: 'soft_pop', collider: true });

    // 6. Three Glowing Hanging Paper Lanterns (`chochin`)
    const lanterns = buildHangingLanterns(mats, { count: 3, span: 2.25, yBeam: 2.86 });
    lanterns.group.position.set(0.28, 0.0, -0.36);
    register('lanterns', lanterns.group, {
      label: 'GLOWING PAPER LANTERNS',
      assembleAt: 6.95,
      duration: 0.68,
      dropHeight: 0.50,
      sfxType: 'lamp_click',
      lampData: lanterns,
      lampOnAt: 7.35,
    });
  } else if (key === 'sunlit-bookshop') {
    // Golden volumetric sunbeams streaming diagonally from the sunlit window
    const beams = buildSunbeams();
    root.add(beams.group);

    const rug = buildWovenRug(mats, { width: 2.25, depth: 1.85 });
    rug.position.set(0.35, 0.0, 0.45);
    register('rug', rug, { label: 'WOVEN PERSIAN-INSPIRED RUG', assembleAt: 1.65, duration: 0.55, dropHeight: 0.30, sfxType: 'soft_pop' });

    const shelfA = buildBookshelf(mats, { width: 1.48, height: 2.48, depth: 0.46, seed: 831 });
    shelfA.position.set(-2.12, 0.0, -1.25);
    shelfA.rotation.y = Math.PI / 2;
    register('bookshelfA', shelfA, { label: 'OAK LIBRARY BOOKCASE A', assembleAt: 2.35, duration: 0.68, dropHeight: 0.78, sfxType: 'wood_snap_1', collider: true });

    const shelfB = buildBookshelf(mats, { width: 1.48, height: 2.48, depth: 0.46, seed: 849 });
    shelfB.position.set(-2.12, 0.0, 0.65);
    shelfB.rotation.y = Math.PI / 2;
    register('bookshelfB', shelfB, { label: 'OAK LIBRARY BOOKCASE B', assembleAt: 3.25, duration: 0.68, dropHeight: 0.78, sfxType: 'wood_snap_2', collider: true });

    const armchair = buildReadingArmchair(mats, { fabricHex: '#B65B41' });
    armchair.position.set(-0.35, 0.0, 0.52);
    armchair.rotation.y = 0.68;
    register('armchair', armchair, { label: 'VELVET READING ARMCHAIR', assembleAt: 4.35, duration: 0.65, dropHeight: 0.70, sfxType: 'soft_pop', collider: true });

    // Round wooden tea side table + steaming teacup
    const sideTable = new THREE.Group();
    sideTable.position.set(0.86, 0.0, 0.38);
    sideTable.add(makeMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.055, 20), mats.oakMat, { pos: [0, 0.54, 0] }));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      sideTable.add(makeMesh(new THREE.CylinderGeometry(0.022, 0.016, 0.54, 8), mats.darkWoodMat, {
        pos: [Math.cos(a) * 0.22, 0.27, Math.sin(a) * 0.22],
      }));
    }
    register('sideTable', sideTable, { label: 'OAK READING TABLE', assembleAt: 5.25, duration: 0.58, dropHeight: 0.55, sfxType: 'wood_snap_1', collider: true });

    const teacup = buildSteamingMug(mats, { mugHex: '#F3E9D8', steamCount: 8 });
    teacup.group.position.set(0.86, 0.57, 0.38);
    register('teacup', teacup.group, { label: 'STEAMING EARL GREY TEA', assembleAt: 5.85, duration: 0.50, dropHeight: 0.42, sfxType: 'ceramic_clink' });
    steamParticles.push(...teacup.steamParticles);

    const fLamp = buildFloorLamp(mats);
    fLamp.group.position.set(-1.12, 0.0, -1.68);
    register('floorLamp', fLamp.group, {
      label: 'VINTAGE BRASS FLOOR LAMP',
      assembleAt: 6.55,
      duration: 0.62,
      dropHeight: 0.68,
      sfxType: 'lamp_click',
      lampData: fLamp,
      lampOnAt: 6.95,
    });

    const plant = buildPottedPlant(mats, { scale: 1.15, seed: 955 });
    plant.position.set(1.56, 0.0, -1.68);
    register('plant', plant, { label: 'SUNLIT MONSTERA PLANT', assembleAt: 7.45, duration: 0.62, dropHeight: 0.65, sfxType: 'soft_pop', collider: true });
  } else {
    // tiny-micro-apartment
    const rug = buildWovenRug(mats, { width: 1.72, depth: 1.48 });
    rug.position.set(0.65, 0.0, 0.72);
    register('rug', rug, { label: 'SCANDINAVIAN WOVEN RUG', assembleAt: 1.60, duration: 0.55, dropHeight: 0.30, sfxType: 'soft_pop' });

    // Compact Bed along Back-Left Wall
    const bed = buildCozyBed(mats, { length: 1.82, width: 1.24 });
    bed.position.set(-1.46, 0.0, 1.05);
    register('bed', bed, { label: 'COMPACT STORAGE BED', assembleAt: 2.35, duration: 0.65, dropHeight: 0.70, sfxType: 'wood_snap_1', collider: true });

    // Micro-Kitchenette along Back-Left corner
    const kit = new THREE.Group();
    kit.position.set(-1.92, 0.0, -1.22);
    kit.add(makeMesh(new THREE.BoxGeometry(0.84, 0.88, 1.56), mats.creamMat, { pos: [0, 0.44, 0] }));
    kit.add(makeMesh(makeRoundedBoxGeo(0.90, 0.065, 1.62, 0.02), mats.oakMat, { pos: [0, 0.91, 0] }));
    // Subway tile backsplash panel
    kit.add(makeMesh(new THREE.BoxGeometry(0.05, 0.78, 1.56), mats.tileMat, { pos: [-0.46, 1.32, 0] }));
    register('kitchenette', kit, { label: 'TILED MICRO-KITCHENETTE', assembleAt: 3.30, duration: 0.68, dropHeight: 0.72, sfxType: 'wood_snap_2', collider: true });

    const kettle = buildSteamingMug(mats, { mugHex: '#476A73', steamCount: 9, steamScale: 1.15 });
    kettle.group.position.set(-1.86, 0.94, -1.05);
    register('kettle', kettle.group, { label: 'STEAMING POUR-OVER KETTLE', assembleAt: 4.15, duration: 0.52, dropHeight: 0.40, sfxType: 'ceramic_clink' });
    steamParticles.push(...kettle.steamParticles);

    // Compact Workstation Desk under rainy window
    const desk = buildWoodenDesk(mats, { width: 1.64, depth: 0.82, height: 0.84 });
    desk.position.set(0.46, 0.0, -1.94);
    register('desk', desk, { label: 'COMPACT WORK DESK', assembleAt: 4.85, duration: 0.65, dropHeight: 0.72, sfxType: 'wood_snap_1', collider: true });

    const chair = buildDeskChair(mats, { cushionHex: '#56786D' });
    chair.position.set(0.38, 0.0, -0.96);
    chair.rotation.y = Math.PI - 0.25;
    register('chair', chair, { label: 'FOLDING STUDIO CHAIR', assembleAt: 5.55, duration: 0.58, dropHeight: 0.60, sfxType: 'soft_pop', collider: true });

    const monShader = createMonitorShaderMaterial({ accentA: '#7DD3FC', accentB: '#F5B567', accentC: '#A7F3D0' });
    shaders.push(monShader);
    const ws = buildWorkstation(mats, monShader);
    ws.group.position.set(0.34, 0.84, -1.98);
    register('workstation', ws.group, {
      label: 'MINI DESK MONITOR',
      assembleAt: 6.20,
      duration: 0.58,
      dropHeight: 0.52,
      sfxType: 'soft_pop',
      lampData: { lights: [{ light: ws.screenGlow, baseIntensity: 1.0 }], halos: [], bulbs: [] },
      lampOnAt: 6.50,
    });

    const lamp = buildDeskLamp(mats, { shadeHex: '#334C5C', lightColor: '#FFB356', intensity: 4.6 });
    lamp.group.position.set(1.08, 0.84, -2.02);
    register('deskLamp', lamp.group, {
      label: 'WARM TASK LAMP',
      assembleAt: 6.90,
      duration: 0.55,
      dropHeight: 0.48,
      sfxType: 'lamp_click',
      lampData: lamp,
      lampOnAt: 7.25,
    });

    const plant = buildPottedPlant(mats, { scale: 0.92, seed: 977 });
    plant.position.set(1.75, 0.0, -0.32);
    register('plant', plant, { label: 'POTTED MONSTERA', assembleAt: 7.65, duration: 0.58, dropHeight: 0.60, sfxType: 'soft_pop', collider: true });

    const decor = buildWallDecorAndFairyLights(mats, { roomHalf: 2.48, posterVariants: ['sunArches', 'botanical'] });
    register('wallDecor', decor.group, {
      label: 'WALL ART & WARM STRING LIGHTS',
      assembleAt: 8.20,
      duration: 0.60,
      dropHeight: 0.35,
      sfxType: 'cozy_chime',
      lampData: { lights: decor.lights, halos: [], bulbs: decor.bulbs },
      lampOnAt: 8.55,
    });
  }

  // Ambient floating warm dust motes
  const dust = buildAmbientDustMotes(24, preset.isNight ? '#FFE0A6' : '#FFF1C7');
  root.add(dust.group);

  return {
    root,
    preset,
    assemblyItems,
    colliders,
    shaders,
    steamParticles,
    rainStreaks,
    dustMotes: dust.motes,
    lampGroups,
  };
}
