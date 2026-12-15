// 1:1 Procedural 3D Character Rig, CastRegistry (Cross-Scene Consistency Lock) & Entity Builder
// Signatures LOCKED across every topic/genre:
//   - Puffy deltoid shoulder spheres on every humanoid
//   - Oversized white oval eyes (self-luminous in darkness) + dynamic pupils & curved eyelids
//   - Smooth oval head + neck + small ears + subtle dark dot-nose + pixel-locked BackSide ink hulls
// Freedom UNLOCKED:
//   - 10 hairstyles: curly, bun, longBob, shortJagged, ponytail, buzz, bald, hijab, spiky, sidePart
//   - 8 outfit styles: sweater, tshirt, hoodie, jacket, vest, apron, coat, uniform
//   - 9 accessories: glasses, sunglasses, cap, beanie, headphones, scarf, badge, mustache, beard
//   - Body diversity: heightScale (0.80..1.16) & build ('slim' | 'standard' | 'broad')
//   - 14 poses + 10 emotions + single-source-of-truth CastRegistry guaranteeing identical look across scenes!

import * as THREE from "three";
import { mulberry32 } from "./paintedMat.js";

function lerp(a, b, k) {
  return a + (b - a) * k;
}

/**
 * Single source of truth for an episode or multi-part series cast.
 * Ensures every character keeps the EXACT same skin, hair, outfit, accessories,
 * seed, height, build, and caption color across every scene and every part.
 */
export function createCastRegistry(ink, castSpecs = [], colliderWorld = null) {
  const specs = new Map();
  const speakerColors = {};
  const instances = new Map(); // `${id}@${sceneKey}` -> character handle

  for (const raw of castSpecs) {
    if (!raw || !raw.id) throw new Error("Each cast entry requires an `id`.");
    const spec = {
      skin: "#d8a882",
      shirt: "#d44434",
      shirtAccent: null,
      pants: "#2d3b59",
      shoes: "#e8ecf2",
      hairColor: "#1a1b22",
      hairStyle: "shortJagged",
      outfitStyle: "sweater",
      accessories: [],
      heightScale: 1.0,
      build: "standard",
      captionColor: "#FFFFFF",
      voiceFilter: "close",
      seed: 100 + specs.size * 37,
      kind: "human", // 'human' | 'entity'
      ...raw,
    };
    // Back-compat: glasses: true -> include in accessories
    if (spec.glasses && !spec.accessories.includes("glasses")) {
      spec.accessories = [...spec.accessories, "glasses"];
    }
    specs.set(spec.id, spec);
    speakerColors[spec.id] = spec.captionColor;
    if (spec.role) speakerColors[spec.role] = spec.captionColor;
  }

  /**
   * Spawns (or returns cached) scene-consistent 3D rig for character `id` inside `parent`.
   * Reusing `spawn(id, sceneRoot, sceneKey)` guarantees 100% identical appearance across rooms!
   */
  function spawn(id, parent = null, sceneKey = "default") {
    const spec = specs.get(id);
    if (!spec) throw new Error(`Unknown cast id "${id}". Register it in castSpecs first.`);
    const cacheKey = `${id}@${sceneKey}`;
    if (instances.has(cacheKey)) {
      const existing = instances.get(cacheKey);
      if (parent && existing.root.parent !== parent) parent.add(existing.root);
      return existing;
    }
    const rig = spec.kind === "entity" ? createEntity(ink, spec) : createCharacter(ink, spec);
    rig.id = spec.id;
    rig.spec = spec;
    if (parent) parent.add(rig.root);
    if (colliderWorld && !spec.noCollide) {
      colliderWorld.registerActor(cacheKey, rig, { ignoreTags: spec.ignoreTags || [] });
    }
    instances.set(cacheKey, rig);
    return rig;
  }

  /**
   * Moves one character instance cleanly to a different parent set (e.g. classroom -> hallway -> outdoors).
   */
  function moveToScene(id, targetParent, pos = [0, 0, 0], rotY = 0, sceneKey = "default") {
    const rig = spawn(id, targetParent, sceneKey);
    if (targetParent && rig.root.parent !== targetParent) targetParent.add(rig.root);
    rig.root.position.set(pos[0], pos[1], pos[2]);
    rig.root.rotation.y = rotY;
    return rig;
  }

  function getSpec(id) {
    return specs.get(id) || null;
  }

  return {
    specs,
    speakerColors,
    spawn,
    moveToScene,
    getSpec,
    listIds: () => Array.from(specs.keys()),
  };
}

/**
 * Builds an articulated stylized 3D character locked to the 1-of-1 painted-3D POV anatomy.
 */
export function createCharacter(ink, cfg = {}) {
  const {
    skin = "#d8a882",
    shirt = "#d44434",
    shirtAccent = null,
    pants = "#2d3b59",
    shoes = "#e8ecf2",
    hairColor = "#1a1b22",
    hairStyle = "curly", // curly|bun|longBob|shortJagged|ponytail|buzz|bald|hijab|spiky|sidePart
    outfitStyle = "sweater", // sweater|tshirt|hoodie|jacket|vest|apron|coat|uniform
    accessories = [], // glasses|sunglasses|cap|beanie|headphones|scarf|badge|mustache|beard
    glasses = false,
    heightScale = 1.0,
    build = "standard", // slim|standard|broad
    seed = 101,
    scale = 1.0,
    lineW = 2.6,
  } = cfg;

  const accSet = new Set(accessories);
  if (glasses) accSet.add("glasses");

  const widthMul = build === "broad" ? 1.14 : build === "slim" ? 0.89 : 1.0;
  const totalScale = scale * heightScale;

  const root = new THREE.Group();
  root.scale.setScalar(totalScale);

  const accentHex = shirtAccent || new THREE.Color(shirt).multiplyScalar(0.72).getStyle();
  const innerTeeHex = cfg.innerShirt || "#e9edf4";

  const skinMat = ink.makePaintedMat("skin", skin, { seed: seed + 1 });
  const noseColor = new THREE.Color(skin).multiplyScalar(0.76).getStyle();
  const noseMat = ink.makePaintedMat("skin", noseColor, { seed: seed + 2, strokeStrength: 0.4 });
  const shirtMat = ink.makePaintedMat("fabric", shirt, { seed: seed + 3 });
  const accentMat = ink.makePaintedMat("fabric", accentHex, { seed: seed + 13 });
  const innerTeeMat = ink.makePaintedMat("fabric", innerTeeHex, { seed: seed + 14 });
  const pantsMat = ink.makePaintedMat("fabric", pants, { seed: seed + 4 });
  const shoeMat = ink.makePaintedMat("metal", shoes, { seed: seed + 5, strokeStrength: 0.4 });
  const hairMat = ink.makePaintedMat("fabric", hairColor, { seed: seed + 6, strokeStrength: 0.6 });
  const browMat = new THREE.MeshLambertMaterial({
    color: hairStyle === "bald" || hairStyle === "hijab" ? "#241b16" : hairColor,
  });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x171014 });

  // Eye sclera carries dynamic emissive boost in darkness so expressions always read
  const scleraMat = new THREE.MeshLambertMaterial({
    color: 0xf4f7fc,
    emissive: new THREE.Color(0xdce6ff),
    emissiveIntensity: 0.0,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090b10 });
  const lidMat = skinMat;

  // --- HIPS ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.80, 0);
  root.add(hips);

  ink.part(new THREE.CylinderGeometry(0.165 * widthMul, 0.168 * widthMul, 0.17, 18), pantsMat, {
    scale: [1.04, 1.0, 0.68],
    hull: true,
    lineW,
    parent: hips,
  });

  // Long coat / lab-coat lower skirt if outfitStyle === 'coat'
  if (outfitStyle === "coat") {
    ink.part(new THREE.CylinderGeometry(0.178 * widthMul, 0.245 * widthMul, 0.56, 20), shirtMat, {
      pos: [0, -0.22, 0],
      scale: [1.04, 1.0, 0.72],
      hull: true,
      lineW,
      parent: hips,
    });
  }

  // --- TORSO ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  hips.add(torso);

  const torsoBaseMat = outfitStyle === "jacket" || outfitStyle === "vest" ? innerTeeMat : shirtMat;

  ink.part(new THREE.CylinderGeometry(0.188 * widthMul, 0.168 * widthMul, 0.44, 20), torsoBaseMat, {
    pos: [0, 0.23, 0],
    scale: [1.05, 1.0, 0.64],
    hull: true,
    lineW,
    parent: torso,
  });
  ink.part(new THREE.SphereGeometry(0.184 * widthMul, 18, 12), torsoBaseMat, {
    pos: [0, 0.43, 0],
    scale: [1.05, 0.48, 0.64],
    hull: true,
    lineW,
    parent: torso,
  });
  ink.part(new THREE.SphereGeometry(0.168 * widthMul, 16, 10), torsoBaseMat, {
    pos: [0, 0.03, 0],
    scale: [1.04, 0.40, 0.64],
    hull: false,
    parent: torso,
  });

  // --- OUTFIT OVERLAYS (Jacket lapels, Hoodie collar, Apron, Vest, Uniform collar/tie) ---
  if (outfitStyle === "jacket" || outfitStyle === "vest") {
    for (const s of [-1, 1]) {
      ink.part(new THREE.BoxGeometry(0.125 * widthMul, 0.43, 0.245), shirtMat, {
        pos: [s * 0.118 * widthMul, 0.23, -0.004],
        hull: true,
        lineW: lineW * 0.85,
        parent: torso,
      });
    }
    // Back panel
    ink.part(new THREE.BoxGeometry(0.32 * widthMul, 0.43, 0.09), shirtMat, {
      pos: [0, 0.23, -0.095],
      hull: true,
      lineW: lineW * 0.8,
      parent: torso,
    });
  } else if (outfitStyle === "hoodie") {
    // Draped hood collar around back of neck + twin drawstrings
    ink.part(new THREE.TorusGeometry(0.118, 0.042, 10, 22), accentMat, {
      pos: [0, 0.455, -0.025],
      rot: [Math.PI / 2 - 0.18, 0, 0],
      hull: true,
      lineW: lineW * 0.8,
      parent: torso,
    });
    const strMat = new THREE.MeshBasicMaterial({ color: 0xeef2f8 });
    for (const s of [-1, 1]) {
      ink.part(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), strMat, {
        pos: [s * 0.042, 0.35, 0.124],
        castShadow: false,
        parent: torso,
      });
    }
  } else if (outfitStyle === "apron") {
    const apronMat = ink.makePaintedMat("fabric", cfg.apronColor || "#295c48", { seed: seed + 29 });
    ink.part(new THREE.BoxGeometry(0.28 * widthMul, 0.42, 0.03), apronMat, {
      pos: [0, 0.16, 0.122],
      edges: true,
      lineW: lineW * 0.78,
      parent: torso,
    });
    // Apron pocket
    ink.part(new THREE.BoxGeometry(0.18 * widthMul, 0.11, 0.02), accentMat, {
      pos: [0, 0.06, 0.142],
      edges: true,
      lineW: lineW * 0.65,
      parent: torso,
    });
  } else if (outfitStyle === "uniform") {
    // White shirt collar + tie
    ink.part(new THREE.CylinderGeometry(0.092, 0.112, 0.06, 14), innerTeeMat, {
      pos: [0, 0.46, 0],
      hull: true,
      lineW: lineW * 0.7,
      parent: torso,
    });
    ink.part(new THREE.BoxGeometry(0.042, 0.25, 0.02), accentMat, {
      pos: [0, 0.29, 0.124],
      edges: true,
      lineW: lineW * 0.65,
      parent: torso,
    });
  }

  // Optional Scarf accessory
  if (accSet.has("scarf")) {
    const scarfMat = ink.makePaintedMat("fabric", cfg.scarfColor || "#c83c48", { seed: seed + 31 });
    ink.part(new THREE.TorusGeometry(0.11, 0.042, 10, 20), scarfMat, {
      pos: [0, 0.48, 0],
      rot: [Math.PI / 2, 0, 0],
      hull: true,
      lineW: lineW * 0.8,
      parent: torso,
    });
    ink.part(new THREE.BoxGeometry(0.085, 0.24, 0.032), scarfMat, {
      pos: [0.065, 0.34, 0.126],
      rot: [0, 0, -0.08],
      edges: true,
      lineW: lineW * 0.7,
      parent: torso,
    });
  }

  // Optional Name Tag / ID Badge accessory
  if (accSet.has("badge")) {
    const badge = ink.makeCanvasDecal(0.10, 0.055, (g, w, h) => {
      g.fillStyle = "#f4f6fa";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#2968c9";
      g.fillRect(0, 0, w, h * 0.36);
      g.strokeStyle = "#141821";
      g.lineWidth = 10;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = "#161a24";
      g.font = "900 44px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText((cfg.name || "STAFF").slice(0, 6).toUpperCase(), w / 2, h * 0.68);
    });
    badge.position.set(-0.085 * widthMul, 0.31, 0.132);
    torso.add(badge);
  }

  // --- SIGNATURE PUFFY DELTOID SHOULDER SPHERES + ARMS ---
  const upperArmMat = outfitStyle === "vest" ? innerTeeMat : shirtMat;
  const foreArmMat = outfitStyle === "tshirt" ? skinMat : upperArmMat;

  function buildArm(side) {
    const s = side;
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.215 * widthMul, 0.415, 0);
    torso.add(shoulder);

    // Signature puffy deltoid ball
    ink.part(new THREE.SphereGeometry(0.106, 18, 14), upperArmMat, {
      scale: [1.04, 0.98, 0.92],
      hull: true,
      lineW,
      parent: shoulder,
    });

    ink.part(new THREE.CylinderGeometry(0.062, 0.054, 0.28, 14), upperArmMat, {
      pos: [0, -0.15, 0],
      hull: true,
      lineW,
      parent: shoulder,
    });

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    ink.part(new THREE.SphereGeometry(0.054, 14, 10), foreArmMat, {
      hull: true,
      lineW,
      parent: elbow,
    });

    ink.part(new THREE.CylinderGeometry(0.052, 0.044, 0.26, 14), foreArmMat, {
      pos: [0, -0.13, 0],
      hull: true,
      lineW,
      parent: elbow,
    });

    const hand = ink.part(new THREE.SphereGeometry(0.064, 16, 12), skinMat, {
      pos: [0, -0.28, 0],
      scale: [1.0, 1.0, 0.88],
      hull: true,
      lineW,
      parent: elbow,
    });

    // Optional attachment socket on hand for custom held props (sign, flashlight, cup, key)
    const handSocket = new THREE.Group();
    handSocket.position.set(0, -0.28, 0.06);
    elbow.add(handSocket);

    return { shoulder, elbow, hand, handSocket };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // --- NECK & HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.49, 0);
  torso.add(neck);

  ink.part(new THREE.CylinderGeometry(0.054, 0.062, 0.11, 14), skinMat, {
    pos: [0, 0.045, 0],
    hull: true,
    lineW,
    parent: neck,
  });

  const head = new THREE.Group();
  head.position.set(0, 0.24, 0);
  neck.add(head);

  ink.part(new THREE.SphereGeometry(0.202, 24, 18), skinMat, {
    scale: [1.0, 1.04, 0.96],
    hull: true,
    lineW,
    parent: head,
  });

  // Small hemisphere ears (hidden if wearing hijab)
  if (hairStyle !== "hijab") {
    for (const s of [-1, 1]) {
      ink.part(new THREE.SphereGeometry(0.042, 12, 10), skinMat, {
        pos: [s * 0.20, -0.014, -0.005],
        scale: [0.65, 1.0, 0.72],
        hull: true,
        lineW: lineW * 0.9,
        parent: head,
      });
    }
  }

  // Subtle darker dot nose
  ink.part(new THREE.SphereGeometry(0.024, 10, 8), noseMat, {
    pos: [0, -0.036, 0.188],
    scale: [1.0, 0.86, 0.78],
    castShadow: false,
    parent: head,
  });

  // --- OVERSIZED LUMINOUS EYES, PUPILS, CURVED EYELIDS & BROWS ---
  const pupils = [];
  const topLids = [];
  const botLids = [];
  const brows = [];

  for (const s of [-1, 1]) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(s * 0.069, 0.018, 0.168);
    eyeGrp.rotation.y = s * 0.16;
    head.add(eyeGrp);

    ink.part(new THREE.SphereGeometry(0.072, 18, 14), scleraMat, {
      scale: [0.96, 1.08, 0.34],
      hull: true,
      lineW: lineW * 0.72,
      castShadow: false,
      parent: eyeGrp,
    });

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.025, 18), pupilMat);
    pupil.position.set(0, 0, 0.027);
    eyeGrp.add(pupil);
    pupils.push(pupil);

    // Curved half-circle eyelids + crisp dark crease edge
    const topGeo = new THREE.CircleGeometry(0.072, 20, 0, Math.PI);
    const tLid = new THREE.Mesh(topGeo, lidMat);
    tLid.position.set(0, 0.020, 0.030);
    tLid.scale.set(0.98, 1.08, 1.0);
    const tLine = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.009), pupilMat);
    tLine.position.set(0, 0.0, 0.002);
    tLid.add(tLine);
    tLid.visible = false;
    eyeGrp.add(tLid);
    topLids.push(tLid);

    const botGeo = new THREE.CircleGeometry(0.078, 20, Math.PI, Math.PI);
    const bLid = new THREE.Mesh(botGeo, lidMat);
    bLid.position.set(0, -0.022, 0.031);
    bLid.scale.set(1.04, 1.15, 1.0);
    const bLine = new THREE.Mesh(new THREE.PlaneGeometry(0.146, 0.008), pupilMat);
    bLine.position.set(0, 0.0, 0.002);
    bLid.add(bLine);
    bLid.visible = false;
    eyeGrp.add(bLid);
    botLids.push(bLid);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.019, 0.020), browMat);
    brow.position.set(s * 0.071, 0.108, 0.178);
    brow.rotation.y = s * 0.14;
    head.add(brow);
    brows.push(brow);
  }

  // Animated mouth pill
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), mouthMat);
  mouth.position.set(0, -0.098, 0.180);
  mouth.scale.set(1.35, 0.34, 0.22);
  head.add(mouth);

  // Facial hair accessories (mustache / beard)
  if (accSet.has("mustache")) {
    ink.part(new THREE.BoxGeometry(0.11, 0.024, 0.025), hairMat, {
      pos: [0, -0.068, 0.194],
      hull: true,
      lineW: lineW * 0.65,
      parent: head,
    });
  }
  if (accSet.has("beard")) {
    ink.part(new THREE.SphereGeometry(0.188, 18, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), hairMat, {
      pos: [0, -0.015, 0.018],
      scale: [1.0, 1.06, 0.98],
      hull: true,
      lineW: lineW * 0.8,
      parent: head,
    });
  }

  // Eye accessories: Glasses or Sunglasses
  if (accSet.has("glasses") || accSet.has("sunglasses")) {
    const gMat = new THREE.MeshBasicMaterial({ color: 0x10131a });
    const isShades = accSet.has("sunglasses");
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x161c28 });
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.013, 10, 26), gMat);
      rim.position.set(s * 0.076, 0.018, 0.204);
      rim.rotation.y = s * 0.13;
      head.add(rim);
      if (isShades) {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.078, 22), lensMat);
        lens.position.set(s * 0.076, 0.018, 0.202);
        lens.rotation.y = s * 0.13;
        head.add(lens);
      }
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.014), gMat);
    bridge.position.set(0, 0.022, 0.210);
    head.add(bridge);
  }

  // --- 10 HAIRSTYLE ARCHETYPES ---
  const hairGrp = new THREE.Group();
  head.add(hairGrp);

  if (hairStyle === "curly") {
    const rng = mulberry32(seed + 77);
    const crownPts = [
      [0, 0.19, 0.04, 0.076], [-0.08, 0.18, 0.06, 0.072], [0.08, 0.18, 0.06, 0.072],
      [-0.15, 0.13, 0.03, 0.068], [0.15, 0.13, 0.03, 0.068], [-0.18, 0.06, -0.03, 0.064],
      [0.18, 0.06, -0.03, 0.064], [0, 0.20, -0.06, 0.082], [-0.10, 0.17, -0.09, 0.076],
      [0.10, 0.17, -0.09, 0.076], [-0.16, 0.09, -0.11, 0.072], [0.16, 0.09, -0.11, 0.072],
      [0, 0.11, -0.16, 0.082], [-0.09, 0.03, -0.16, 0.072], [0.09, 0.03, -0.16, 0.072],
      [0, -0.01, -0.17, 0.068],
    ];
    for (const [x, y, z, r] of crownPts) {
      ink.part(new THREE.SphereGeometry(r * (0.94 + rng() * 0.12), 14, 10), hairMat, {
        pos: [x, y, z],
        hull: true,
        lineW: lineW * 0.85,
        parent: hairGrp,
      });
    }
  } else if (hairStyle === "bun") {
    ink.part(new THREE.SphereGeometry(0.212, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, {
      pos: [0, 0.012, -0.008],
      rot: [-0.22, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    ink.part(new THREE.SphereGeometry(0.095, 16, 12), hairMat, {
      pos: [0, 0.255, -0.045],
      hull: true,
      lineW,
      parent: hairGrp,
    });
  } else if (hairStyle === "ponytail") {
    ink.part(new THREE.SphereGeometry(0.212, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat, {
      pos: [0, 0.014, -0.008],
      rot: [-0.20, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    ink.part(new THREE.CylinderGeometry(0.055, 0.085, 0.30, 14), hairMat, {
      pos: [0, -0.02, -0.25],
      rot: [0.35, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
  } else if (hairStyle === "longBob") {
    ink.part(new THREE.SphereGeometry(0.214, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, {
      pos: [0, 0.018, -0.004],
      rot: [-0.14, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    ink.part(new THREE.BoxGeometry(0.36, 0.42, 0.11), hairMat, {
      pos: [0, -0.15, -0.125],
      hull: true,
      lineW,
      parent: hairGrp,
    });
  } else if (hairStyle === "hijab") {
    const hijabMat = ink.makePaintedMat("fabric", cfg.hijabColor || hairColor, { seed: seed + 41 });
    // Headscarf framing the face cleanly (positioned behind front face plane so skin & features show fully!)
    ink.part(new THREE.SphereGeometry(0.228, 22, 16), hijabMat, {
      pos: [0, 0.012, -0.056],
      scale: [1.06, 1.08, 0.92],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    // Neck & shoulder shawl drape tucked cleanly under chin
    ink.part(new THREE.CylinderGeometry(0.155, 0.245, 0.25, 18), hijabMat, {
      pos: [0, -0.22, -0.025],
      scale: [1.06, 1.0, 0.85],
      hull: true,
      lineW,
      parent: hairGrp,
    });
  } else if (hairStyle === "spiky") {
    ink.part(new THREE.SphereGeometry(0.210, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, {
      pos: [0, 0.015, -0.008],
      rot: [-0.22, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    for (const [sx, sy, sz, rz, rx] of [
      [-0.08, 0.23, 0.06, 0.35, 0.15],
      [0.0, 0.25, 0.08, 0.0, 0.20],
      [0.08, 0.23, 0.05, -0.35, 0.10],
      [-0.04, 0.24, -0.06, 0.18, -0.25],
      [0.05, 0.24, -0.06, -0.18, -0.25],
    ]) {
      ink.part(new THREE.ConeGeometry(0.058, 0.14, 10), hairMat, {
        pos: [sx, sy, sz],
        rot: [rx, 0, rz],
        hull: true,
        lineW: lineW * 0.8,
        parent: hairGrp,
      });
    }
  } else if (hairStyle === "sidePart") {
    ink.part(new THREE.SphereGeometry(0.214, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat, {
      pos: [0, 0.014, -0.008],
      rot: [-0.20, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
    // Swept side quiff wave
    ink.part(new THREE.SphereGeometry(0.095, 16, 12), hairMat, {
      pos: [0.06, 0.17, 0.095],
      scale: [1.45, 0.65, 0.85],
      rot: [0, 0, -0.22],
      hull: true,
      lineW: lineW * 0.85,
      parent: hairGrp,
    });
  } else if (hairStyle === "buzz") {
    ink.part(new THREE.SphereGeometry(0.207, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat, {
      pos: [0, 0.008, -0.006],
      rot: [-0.22, 0, 0],
      hull: false,
      parent: hairGrp,
    });
  } else if (hairStyle !== "bald") {
    // Default shortJagged cap
    ink.part(new THREE.SphereGeometry(0.212, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, {
      pos: [0, 0.012, -0.006],
      rot: [-0.24, 0, 0],
      hull: true,
      lineW,
      parent: hairGrp,
    });
  }

  // Headwear & Audio Accessories (Cap, Beanie, Headphones)
  if (accSet.has("cap")) {
    const capMat = ink.makePaintedMat("fabric", cfg.hatColor || "#244780", { seed: seed + 51 });
    ink.part(new THREE.SphereGeometry(0.222, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), capMat, {
      pos: [0, 0.032, -0.005],
      rot: [-0.12, 0, 0.06],
      hull: true,
      lineW,
      parent: head,
    });
    // Forward visor bill
    ink.part(new THREE.BoxGeometry(0.26, 0.025, 0.19), capMat, {
      pos: [0, 0.088, 0.205],
      rot: [0.12, 0, 0.06],
      edges: true,
      lineW: lineW * 0.8,
      parent: head,
    });
  } else if (accSet.has("beanie")) {
    const bMat = ink.makePaintedMat("fabric", cfg.hatColor || "#a8363c", { seed: seed + 52 });
    ink.part(new THREE.SphereGeometry(0.225, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), bMat, {
      pos: [0, 0.035, -0.012],
      rot: [-0.18, 0, 0],
      scale: [1.02, 1.18, 1.02],
      hull: true,
      lineW,
      parent: head,
    });
    ink.part(new THREE.TorusGeometry(0.215, 0.036, 10, 24), bMat, {
      pos: [0, 0.088, -0.008],
      rot: [Math.PI / 2 - 0.16, 0, 0],
      hull: true,
      lineW: lineW * 0.85,
      parent: head,
    });
  }

  if (accSet.has("headphones")) {
    const hpMat = ink.makePaintedMat("metal", cfg.headphoneColor || "#232836", { seed: seed + 53 });
    ink.part(new THREE.TorusGeometry(0.225, 0.020, 10, 24, Math.PI), hpMat, {
      pos: [0, 0.02, 0],
      hull: true,
      lineW: lineW * 0.8,
      parent: head,
    });
    for (const s of [-1, 1]) {
      ink.part(new THREE.CylinderGeometry(0.065, 0.065, 0.045, 16), hpMat, {
        pos: [s * 0.225, -0.005, 0],
        rot: [0, 0, Math.PI / 2],
        hull: true,
        lineW: lineW * 0.8,
        parent: head,
      });
    }
  }

  // --- LEGS & SHOES ---
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092 * widthMul, -0.06, 0);
    hips.add(hip);

    ink.part(new THREE.CylinderGeometry(0.078, 0.066, 0.38, 14), pantsMat, {
      pos: [0, -0.19, 0],
      hull: true,
      lineW,
      parent: hip,
    });

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    ink.part(new THREE.SphereGeometry(0.064, 12, 10), pantsMat, {
      hull: true,
      lineW,
      parent: knee,
    });
    ink.part(new THREE.CylinderGeometry(0.064, 0.052, 0.36, 14), pantsMat, {
      pos: [0, -0.18, 0],
      hull: true,
      lineW,
      parent: knee,
    });

    ink.part(new THREE.BoxGeometry(0.105, 0.076, 0.21), shoeMat, {
      pos: [0, -0.36, 0.045],
      edges: true,
      hull: false,
      lineW: lineW * 0.85,
      parent: knee,
    });

    return { hip, knee };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- 14 EXPRESSIVE POSES + SMOOTH BLENDING (ZERO 1-FRAME TELEPORTS!) ---
  function computePoseState(poseName, t = 0, opts = {}) {
    const breath = Math.sin(t * 2.4 + seed) * 0.012;
    const p = {
      hipY: 0.80 + breath * 0.4,
      torsoX: 0,
      lShX: 0.06, lShY: 0, lShZ: 0.10, lElbX: -0.14, lElbZ: 0,
      rShX: 0.06, rShY: 0, rShZ: -0.10, rElbX: -0.14, rElbZ: 0,
      lHipX: 0, lHipY: 0, lKneeX: 0,
      rHipX: 0, rHipY: 0, rKneeX: 0,
    };

    if (poseName === "sitDesk" || poseName === "sitCouch") {
      // Raised hipY (0.55m) keeps pelvis & thighs cleanly ON TOP of 0.475m chair seat + arms clear of 0.78m desk!
      p.hipY = (poseName === "sitCouch" ? 0.50 : 0.55) + breath * 0.25;
      p.torsoX = poseName === "sitCouch" ? -0.10 : 0.04;
      p.lHipX = -1.48; p.lKneeX = 1.48;
      p.rHipX = -1.48; p.rKneeX = 1.48;
      p.lShX = -0.88; p.lShY = 0.24; p.lShZ = 0.16; p.lElbX = -0.58;
      p.rShX = -0.88; p.rShY = -0.24; p.rShZ = -0.16; p.rElbX = -0.58;
    } else if (poseName === "crouchHide") {
      p.hipY = 0.16 + breath * 0.35;
      p.torsoX = 0.14;
      p.lHipX = -2.05; p.lHipY = 0.18; p.lKneeX = 2.05;
      p.rHipX = -2.05; p.rHipY = -0.18; p.rKneeX = 2.05;
      p.lShX = -0.78; p.lShY = 0.28; p.lShZ = 0.16; p.lElbX = -0.92;
      p.rShX = -0.78; p.rShY = -0.28; p.rShZ = -0.16; p.rElbX = -0.92;
    } else if (poseName === "crouchWalk") {
      const step = t * (opts.speed || 5.2);
      const s = Math.sin(step);
      p.hipY = 0.50 + Math.abs(s) * 0.04;
      p.torsoX = 0.34;
      p.lHipX = -1.05 + s * 0.42; p.lKneeX = 1.45 - Math.max(0, s) * 0.35;
      p.rHipX = -1.05 - s * 0.42; p.rKneeX = 1.45 - Math.max(0, -s) * 0.35;
      p.lShX = -0.45 - s * 0.3; p.lShZ = 0.18; p.lElbX = -0.65;
      p.rShX = -0.45 + s * 0.3; p.rShZ = -0.18; p.rElbX = -0.65;
    } else if (poseName === "blockDoor" || poseName === "point") {
      p.lShX = -1.35; p.lShY = 0.15; p.lShZ = 0.12; p.lElbX = -0.18;
      p.rShX = 0.08; p.rShZ = -0.14; p.rElbX = -0.22;
    } else if (poseName === "wave") {
      p.rShX = -0.2; p.rShZ = -2.45 + Math.sin(t * 9) * 0.25; p.rElbX = 0; p.rElbZ = -0.45;
      p.lShX = 0.08; p.lShZ = 0.12;
    } else if (poseName === "handsUp") {
      p.lShX = -2.45; p.lShZ = 0.32; p.lElbX = -0.35;
      p.rShX = -2.45; p.rShZ = -0.32; p.rElbX = -0.35;
    } else if (poseName === "lean") {
      p.hipY = 0.78 + breath * 0.3;
      p.torsoX = 0.28;
      p.lShX = -0.92; p.lShY = 0.12; p.lShZ = 0.18; p.lElbX = -0.55;
      p.rShX = -0.92; p.rShY = -0.12; p.rShZ = -0.18; p.rElbX = -0.55;
    } else if (poseName === "lookPhone" || poseName === "holdItem") {
      p.torsoX = 0.08;
      p.lShX = -0.85; p.lShY = 0.25; p.lShZ = 0.15; p.lElbX = -0.95;
      p.rShX = -0.85; p.rShY = -0.25; p.rShZ = -0.15; p.rElbX = -0.95;
    } else if (poseName === "shush") {
      p.hipY = opts.crouch ? 0.50 : 0.80;
      p.torsoX = opts.crouch ? 0.22 : 0.04;
      if (opts.crouch) {
        p.lHipX = -1.2; p.lKneeX = 1.65;
        p.rHipX = -1.2; p.rKneeX = 1.65;
      }
      p.rShX = -1.12; p.rShY = -0.32; p.rShZ = -0.25; p.rElbX = -1.45;
      p.lShX = 0.10; p.lShZ = 0.16; p.lElbX = -0.30;
    } else if (poseName === "walk" || poseName === "run") {
      const isRun = poseName === "run";
      const step = t * (opts.speed || (isRun ? 9.5 : 6.4));
      const s = Math.sin(step);
      p.hipY = (isRun ? 0.76 : 0.80) + Math.abs(s) * (isRun ? 0.06 : 0.032);
      p.torsoX = isRun ? 0.24 : 0.05;
      p.lHipX = s * (isRun ? 0.85 : 0.52);
      p.lKneeX = Math.max(0, -s) * (isRun ? 1.15 : 0.62);
      p.rHipX = -s * (isRun ? 0.85 : 0.52);
      p.rKneeX = Math.max(0, s) * (isRun ? 1.15 : 0.62);
      p.lShX = -s * (isRun ? 0.8 : 0.42);
      p.rShX = s * (isRun ? 0.8 : 0.42);
      p.lElbX = isRun ? -1.1 : -0.24;
      p.rElbX = isRun ? -1.1 : -0.24;
    }
    return p;
  }

  function applyPoseState(p) {
    hips.position.set(0, p.hipY, 0);
    hips.rotation.set(0, 0, 0);
    torso.rotation.set(p.torsoX, 0, 0);
    leftArm.shoulder.rotation.set(p.lShX, p.lShY, p.lShZ);
    leftArm.elbow.rotation.set(p.lElbX, 0, p.lElbZ);
    rightArm.shoulder.rotation.set(p.rShX, p.rShY, p.rShZ);
    rightArm.elbow.rotation.set(p.rElbX, 0, p.rElbZ);
    leftLeg.hip.rotation.set(p.lHipX, p.lHipY, 0);
    leftLeg.knee.rotation.set(p.lKneeX, 0, 0);
    rightLeg.hip.rotation.set(p.rHipX, p.rHipY, 0);
    rightLeg.knee.rotation.set(p.rKneeX, 0, 0);
  }

  const handle = { currentPose: "stand" };

  function setPose(poseName, t = 0, opts = {}) {
    handle.currentPose = poseName;
    applyPoseState(computePoseState(poseName, t, opts));
  }

  /**
   * Smoothly interpolates every joint angle & hip height between two poses (0..1).
   */
  function blendPose(poseA, poseB, alpha, t = 0, opts = {}) {
    const k = Math.max(0, Math.min(1, alpha));
    const a = computePoseState(poseA, t, opts);
    const b = computePoseState(poseB, t, opts);
    const out = {};
    for (const key of Object.keys(a)) out[key] = lerp(a[key], b[key], k);
    handle.currentPose = k >= 0.5 ? poseB : poseA;
    applyPoseState(out);
  }

  /**
   * Applies an evaluateWalkPath() result directly to this character:
   * sets position + smooth heading yaw + velocity-synced walk cycle blended seamlessly with rest poses!
   */
  function applyPath(pathState, t = 0, opts = {}) {
    root.position.set(pathState.pos[0], pathState.pos[1], pathState.pos[2]);
    root.rotation.y = pathState.yaw;
    const walkPose = opts.crouch ? "crouchWalk" : opts.run ? "run" : "walk";
    if (pathState.walkBlend > 0.02) {
      const restPose = pathState.poseBlend < 0.5 ? pathState.poseA : pathState.poseB;
      blendPose(restPose, walkPose, pathState.walkBlend, t, { speed: Math.max(4.5, pathState.speed * 3.8) });
    } else if (pathState.poseA !== pathState.poseB) {
      blendPose(pathState.poseA, pathState.poseB, pathState.poseBlend, t, opts);
    } else {
      setPose(pathState.poseA, t, opts);
    }
  }

  // --- 10 EMOTIONS + NATURAL AUTO-BLINK ---
  function setExpression(opts = {}) {
    const {
      mood = "calm", // calm|happy|worry|terror|shock|stern|angry|deadpan|suspicious|sad
      pupilScale = null,
      blink = 0,
      talk = 0,
      gazeX = 0,
      gazeY = 0,
      headYaw = 0,
      headPitch = 0,
      headRoll = 0,
      darkBoost = 0,
    } = opts;

    head.rotation.set(headPitch, headYaw, headRoll);
    scleraMat.emissiveIntensity = darkBoost;

    let pScale = pupilScale ?? 1.0;
    let browAngleL = 0;
    let browAngleR = 0;
    let browY = 0.108;
    let halfLid = 0;

    if (mood === "worry" || mood === "sad") {
      pScale = pupilScale ?? 0.80;
      browAngleL = 0.26;
      browAngleR = -0.26;
      browY = 0.114;
    } else if (mood === "terror") {
      pScale = pupilScale ?? 0.56;
      browAngleL = 0.34;
      browAngleR = -0.34;
      browY = 0.120;
    } else if (mood === "shock") {
      pScale = pupilScale ?? 0.48;
      browAngleL = 0.28;
      browAngleR = -0.28;
      browY = 0.126;
    } else if (mood === "stern" || mood === "angry") {
      pScale = pupilScale ?? 0.88;
      const a = mood === "angry" ? 0.38 : 0.24;
      browAngleL = -a;
      browAngleR = a;
      browY = 0.100;
    } else if (mood === "suspicious") {
      pScale = pupilScale ?? 0.86;
      browAngleL = -0.22;
      browAngleR = 0.16;
      halfLid = 0.34;
    } else if (mood === "deadpan") {
      pScale = pupilScale ?? 0.92;
      halfLid = 0.52;
    } else if (mood === "happy") {
      pScale = pupilScale ?? 1.05;
      browAngleL = 0.12;
      browAngleR = -0.12;
      browY = 0.115;
    }

    const lidAmt = Math.max(blink, halfLid);
    for (let i = 0; i < 2; i++) {
      pupils[i].scale.setScalar(pScale);
      pupils[i].position.set(gazeX * 0.024, gazeY * 0.022, 0.027);
      brows[i].rotation.z = i === 0 ? browAngleL : browAngleR;
      brows[i].position.y = browY;

      if (lidAmt > 0.02) {
        topLids[i].visible = true;
        botLids[i].visible = halfLid > 0.2 || blink > 0.3;
        topLids[i].position.y = lerp(0.046, 0.002, lidAmt);
        topLids[i].scale.y = lerp(0.45, 1.12, lidAmt);
        botLids[i].position.y = lerp(-0.044, -0.008, Math.min(1, lidAmt * 0.85));
        botLids[i].scale.y = lerp(0.55, 1.12, Math.min(1, lidAmt * 0.85));
      } else {
        topLids[i].visible = false;
        botLids[i].visible = false;
      }
    }

    const open = Math.max(0, Math.min(1, talk));
    const mw = mood === "shock" ? 0.95 : mood === "happy" ? 1.65 : lerp(1.35, 1.05, open);
    const mh = mood === "shock" ? 1.15 : mood === "happy" ? lerp(0.55, 1.15, open) : lerp(0.28, 1.15, open);
    mouth.scale.set(mw, mh, 0.22);
  }

  setPose("stand", 0);
  setExpression({ mood: "calm" });

  return Object.assign(handle, {
    root,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    setPose,
    blendPose,
    applyPath,
    setExpression,
  });
}

/**
 * Builds the Antagonist / Uncanny Figure (supports 'shadow', 'doppelganger', 'silhouette', 'masked').
 */
export function createEntity(ink, opts = {}) {
  const {
    variant = "shadow", // 'shadow' | 'doppelganger' | 'silhouette' | 'masked'
    eyeColor = "#e8f0ff",
    cloak = true,
    scale = 1.12,
    lineW = 2.6,
  } = opts;
  const isShadow = variant === "shadow" || variant === "silhouette";

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyMat = isShadow
    ? new THREE.MeshBasicMaterial({ color: 0x06070b })
    : ink.makePaintedMat("fabric", "#222630", { seed: 901 });
  const headMat =
    variant === "masked"
      ? ink.makePaintedMat("plaster", "#ecebe4", { seed: 905 })
      : isShadow
      ? bodyMat
      : ink.makePaintedMat("skin", "#9ba2ae", { seed: 902, strokeStrength: 0.5 });

  const eyeCanvas = document.createElement("canvas");
  eyeCanvas.width = 128;
  eyeCanvas.height = 128;
  const g = eyeCanvas.getContext("2d");
  g.fillStyle = variant === "masked" ? "#0b0d12" : eyeColor;
  g.fillRect(0, 0, 128, 128);
  if (variant !== "masked") {
    g.fillStyle = "rgba(180,196,220,0.42)";
    g.beginPath();
    g.moveTo(0, 82);
    g.lineTo(128, 38);
    g.lineTo(128, 128);
    g.lineTo(0, 128);
    g.closePath();
    g.fill();
  }
  const eyeTex = new THREE.CanvasTexture(eyeCanvas);
  eyeTex.colorSpace = THREE.SRGBColorSpace;

  const blindEyeMat = new THREE.MeshBasicMaterial({
    map: eyeTex,
    color: variant === "masked" ? 0x0b0d12 : new THREE.Color(eyeColor),
    toneMapped: false,
  });

  const hips = new THREE.Group();
  hips.position.set(0, 0.84, 0);
  root.add(hips);

  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hips.add(torso);

  ink.part(new THREE.CylinderGeometry(0.195, 0.18, 0.48, 20), bodyMat, {
    pos: [0, 0.25, 0],
    scale: [1.06, 1.0, 0.65],
    hull: !isShadow,
    lineW,
    parent: torso,
  });

  if (cloak && variant !== "doppelganger") {
    ink.part(new THREE.CylinderGeometry(0.185, 0.315, 0.88, 20), bodyMat, {
      pos: [0, -0.34, 0],
      scale: [1.05, 1.0, 0.72],
      parent: hips,
    });
  } else {
    for (const s of [-1, 1]) {
      ink.part(new THREE.CylinderGeometry(0.08, 0.06, 0.76, 14), bodyMat, {
        pos: [s * 0.095, -0.42, 0],
        hull: true,
        lineW,
        parent: hips,
      });
    }
  }

  const leftFoot = ink.part(new THREE.BoxGeometry(0.11, 0.14, 0.22), bodyMat, {
    pos: [-0.095, -0.77, 0.03],
    parent: hips,
  });
  const rightFoot = ink.part(new THREE.BoxGeometry(0.11, 0.14, 0.22), bodyMat, {
    pos: [0.095, -0.77, 0.03],
    parent: hips,
  });

  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.225, 0.43, 0);
    torso.add(sh);
    ink.part(new THREE.SphereGeometry(0.112, 18, 14), bodyMat, { hull: !isShadow, lineW, parent: sh });
    ink.part(new THREE.CylinderGeometry(0.064, 0.052, 0.56, 14), bodyMat, {
      pos: [0, -0.29, 0],
      hull: !isShadow,
      lineW,
      parent: sh,
    });
    ink.part(new THREE.SphereGeometry(0.066, 14, 10), isShadow ? bodyMat : headMat, {
      pos: [0, -0.59, 0],
      hull: !isShadow,
      lineW,
      parent: sh,
    });
    arms.push(sh);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  torso.add(head);

  ink.part(new THREE.CylinderGeometry(0.055, 0.064, 0.12, 14), headMat, {
    pos: [0, -0.17, 0],
    hull: !isShadow,
    lineW,
    parent: head,
  });
  ink.part(new THREE.SphereGeometry(0.205, 24, 18), headMat, {
    scale: [1.0, 1.04, 0.96],
    hull: !isShadow,
    lineW,
    parent: head,
  });
  for (const s of [-1, 1]) {
    ink.part(new THREE.SphereGeometry(0.044, 12, 10), headMat, {
      pos: [s * 0.202, -0.014, 0],
      scale: [0.65, 1.0, 0.75],
      hull: !isShadow,
      lineW,
      parent: head,
    });
  }

  if (variant === "doppelganger") {
    const hCapMat = ink.makePaintedMat("fabric", "#171920", { seed: 909 });
    ink.part(new THREE.SphereGeometry(0.214, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), hCapMat, {
      pos: [0, 0.015, -0.005],
      rot: [-0.20, 0, 0],
      hull: true,
      lineW,
      parent: head,
    });
  }

  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.074, 18, 14), blindEyeMat);
    e.position.set(s * 0.070, 0.016, 0.168);
    e.scale.set(0.96, 1.06, 0.34);
    e.rotation.y = s * 0.16;
    head.add(e);
    if (!isShadow) ink.addHull(e, { lineW: lineW * 0.7 });
  }

  const handle = { currentPose: "stand" };

  function update(t, { walkSpeed = 0, headYaw = 0, headPitch = 0, headTilt = 0 } = {}) {
    head.rotation.set(headPitch, headYaw, headTilt);
    handle.currentPose = walkSpeed > 0.05 ? "walk" : "stand";
    const stride = walkSpeed > 0 ? Math.sin(t * walkSpeed * 3.8) : 0;
    hips.position.y = 0.84 + Math.abs(stride) * 0.025;
    leftFoot.position.z = 0.03 + stride * 0.12;
    rightFoot.position.z = 0.03 - stride * 0.12;
    arms[0].rotation.x = -stride * 0.14;
    arms[1].rotation.x = stride * 0.14;
  }

  function applyPath(pathState, t = 0, opts = {}) {
    root.position.set(pathState.pos[0], pathState.pos[1], pathState.pos[2]);
    root.rotation.y = pathState.yaw;
    update(t, { ...opts, walkSpeed: pathState.moving ? Math.max(0.9, pathState.speed) : 0 });
  }

  return Object.assign(handle, { root, head, hips, update, applyPath });
}
