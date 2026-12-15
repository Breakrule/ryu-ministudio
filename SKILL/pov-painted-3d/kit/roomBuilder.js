// Universal Declarative Painted-3D Scene & Prop Builder
// Lets users & Gemini build ANY location (store, apartment, office, subway, cafe, hospital,
// cabin, elevator, spaceship, courtroom) in ~20 lines of JSON/JS while enforcing 100%
// painted textured 3D surfaces + crisp architectural EdgesGeometry + inverted-hull outlines.

import * as THREE from "three";

/**
 * Reusable Painted-3D Prop Factory (100% consistent ink weights & painted textures).
 */
export function addPaintedProp(ink, parent, spec = {}, colliders = null, sceneRoot = null) {
  const { type = "box", pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, seed = 500 } = spec;
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  if (typeof scale === "number") g.scale.setScalar(scale);
  else g.scale.set(scale[0], scale[1], scale[2]);
  parent.add(g);

  if (type === "desk" || type === "table") {
    const w = spec.w ?? (type === "table" ? 1.4 : 1.0);
    const d = spec.d ?? (type === "table" ? 0.85 : 0.64);
    const h = spec.h ?? 0.75;
    const topMat = ink.makePaintedMat("wood", spec.color || "#cf9e62", { seed });
    const legMat = ink.makePaintedMat("metal", spec.legColor || "#4e586b", { seed: seed + 1 });
    ink.part(new THREE.BoxGeometry(w, 0.06, d), topMat, { pos: [0, h, 0], edges: true, lineW: 2.3, parent: g });
    for (const lx of [-w * 0.44, w * 0.44]) {
      for (const lz of [-d * 0.42, d * 0.42]) {
        ink.part(new THREE.BoxGeometry(0.05, h - 0.03, 0.05), legMat, {
          pos: [lx, (h - 0.03) / 2, lz],
          edges: true,
          lineW: 1.8,
          parent: g,
        });
      }
    }
  } else if (type === "counter") {
    const w = spec.w ?? 2.6;
    const d = spec.d ?? 0.78;
    const h = spec.h ?? 0.96;
    const bodyMat = ink.makePaintedMat(spec.kind || "wood", spec.color || "#5c6c80", { seed });
    const topMat = ink.makePaintedMat("plaster", spec.topColor || "#dcd8ce", { seed: seed + 2 });
    ink.part(new THREE.BoxGeometry(w, h - 0.07, d - 0.06), bodyMat, {
      pos: [0, (h - 0.07) / 2, 0],
      edges: true,
      lineW: 2.4,
      parent: g,
    });
    ink.part(new THREE.BoxGeometry(w + 0.08, 0.07, d + 0.06), topMat, {
      pos: [0, h - 0.035, 0],
      edges: true,
      lineW: 2.4,
      parent: g,
    });
  } else if (type === "register") {
    const m = ink.makePaintedMat("metal", spec.color || "#2d3442", { seed });
    ink.part(new THREE.BoxGeometry(0.42, 0.14, 0.36), m, { pos: [0, 0.07, 0], edges: true, lineW: 2.0, parent: g });
    ink.part(new THREE.BoxGeometry(0.32, 0.24, 0.05), m, {
      pos: [0, 0.26, -0.05],
      rot: [-0.22, 0, 0],
      edges: true,
      lineW: 2.0,
      parent: g,
    });
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.18),
      new THREE.MeshBasicMaterial({ color: spec.screenColor || 0x4ae39a, toneMapped: false })
    );
    scr.position.set(0, 0.26, -0.022);
    scr.rotation.x = -0.22;
    g.add(scr);
  } else if (type === "chair") {
    const mat = ink.makePaintedMat(spec.kind || "metal", spec.color || "#58647a", { seed });
    ink.part(new THREE.BoxGeometry(0.50, 0.05, 0.46), mat, { pos: [0, 0.46, 0], edges: true, lineW: 2.1, parent: g });
    ink.part(new THREE.BoxGeometry(0.50, 0.46, 0.05), mat, { pos: [0, 0.70, -0.21], edges: true, lineW: 2.1, parent: g });
    for (const cx of [-0.21, 0.21]) {
      for (const cz of [-0.19, 0.19]) {
        ink.part(new THREE.BoxGeometry(0.04, 0.45, 0.04), mat, { pos: [cx, 0.225, cz], edges: true, lineW: 1.6, parent: g });
      }
    }
  } else if (type === "couch") {
    const fab = ink.makePaintedMat("fabric", spec.color || "#55688a", { seed });
    const w = spec.w ?? 2.1;
    ink.part(new THREE.BoxGeometry(w, 0.38, 0.86), fab, { pos: [0, 0.24, 0], edges: true, lineW: 2.4, parent: g });
    ink.part(new THREE.BoxGeometry(w, 0.56, 0.22), fab, { pos: [0, 0.62, -0.32], edges: true, lineW: 2.4, parent: g });
    for (const s of [-1, 1]) {
      ink.part(new THREE.BoxGeometry(0.22, 0.54, 0.86), fab, {
        pos: [s * (w / 2 - 0.11), 0.40, 0],
        edges: true,
        lineW: 2.4,
        parent: g,
      });
    }
  } else if (type === "bed") {
    const frame = ink.makePaintedMat("wood", spec.frameColor || "#7d5536", { seed });
    const sheet = ink.makePaintedMat("fabric", spec.sheetColor || "#e4e2da", { seed: seed + 1 });
    const blanket = ink.makePaintedMat("fabric", spec.color || "#4c6fa8", { seed: seed + 2 });
    ink.part(new THREE.BoxGeometry(1.55, 0.28, 2.1), frame, { pos: [0, 0.20, 0], edges: true, lineW: 2.4, parent: g });
    ink.part(new THREE.BoxGeometry(1.55, 0.92, 0.10), frame, { pos: [0, 0.56, -1.0], edges: true, lineW: 2.4, parent: g });
    ink.part(new THREE.BoxGeometry(1.46, 0.22, 1.98), sheet, { pos: [0, 0.42, 0], edges: true, lineW: 2.2, parent: g });
    ink.part(new THREE.BoxGeometry(1.50, 0.24, 1.32), blanket, { pos: [0, 0.44, 0.34], edges: true, lineW: 2.2, parent: g });
    ink.part(new THREE.BoxGeometry(0.62, 0.16, 0.38), sheet, { pos: [-0.34, 0.59, -0.72], edges: true, lineW: 2.0, parent: g });
    ink.part(new THREE.BoxGeometry(0.62, 0.16, 0.38), sheet, { pos: [0.34, 0.59, -0.72], edges: true, lineW: 2.0, parent: g });
  } else if (type === "shelf" || type === "cooler") {
    const w = spec.w ?? 1.8;
    const h = spec.h ?? 2.05;
    const d = spec.d ?? 0.52;
    const isCooler = type === "cooler";
    const bodyMat = ink.makePaintedMat(isCooler ? "metal" : "wood", spec.color || (isCooler ? "#3a4559" : "#875f39"), { seed });
    ink.part(new THREE.BoxGeometry(w, h, d), bodyMat, { pos: [0, h / 2, 0], edges: true, lineW: 2.4, parent: g });
    if (isCooler) {
      // Glowing interior cooler display backed by colorful painted drink cans/bottles
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.18, h - 0.26),
        new THREE.MeshBasicMaterial({ color: spec.glowColor || 0xdaf0ff, toneMapped: false })
      );
      glow.position.set(0, h / 2 + 0.04, d / 2 + 0.006);
      g.add(glow);
      ink.addEdges(glow, { lineW: 2.2 });
      const drinkCols = ["#e04646", "#3b88e0", "#4ec46a", "#f2bc38", "#a85ce0"];
      for (let r = 0; r < 4; r++) {
        const sy = 0.38 + r * 0.42;
        ink.part(new THREE.BoxGeometry(w - 0.16, 0.03, 0.05), ink.makePaintedMat("metal", "#222836", { seed: seed + 5 }), {
          pos: [0, sy - 0.10, d / 2 + 0.02],
          castShadow: false,
          parent: g,
        });
        for (let c = 0; c < 6; c++) {
          const dm = ink.makePaintedMat("metal", drinkCols[(r * 2 + c) % drinkCols.length], { seed: seed + r * 10 + c });
          ink.part(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 10), dm, {
            pos: [-w * 0.38 + c * (w * 0.15), sy, d / 2 + 0.04],
            hull: true,
            lineW: 1.6,
            castShadow: false,
            parent: g,
          });
        }
      }
    } else {
      const cols = spec.itemColors || ["#d14c3c", "#4278cc", "#e0b63e", "#4ca86a", "#8e54be", "#dc763a"];
      for (let r = 0; r < 3; r++) {
        const sy = 0.32 + r * 0.54;
        for (let i = 0; i < 7; i++) {
          const im = ink.makePaintedMat("fabric", cols[(r * 3 + i) % cols.length], { seed: seed + r * 11 + i });
          const bh = 0.24 + ((i * 5 + r * 3) % 4) * 0.035;
          ink.part(new THREE.BoxGeometry(0.18, bh, 0.22), im, {
            pos: [-w * 0.40 + i * (w * 0.132), sy + bh / 2, d * 0.26],
            edges: true,
            lineW: 1.5,
            parent: g,
          });
        }
      }
    }
  } else if (type === "monitor") {
    const m = ink.makePaintedMat("metal", "#252b38", { seed });
    ink.part(new THREE.BoxGeometry(0.68, 0.42, 0.045), m, { pos: [0, 0.36, 0], edges: true, lineW: 2.1, parent: g });
    ink.part(new THREE.BoxGeometry(0.08, 0.16, 0.06), m, { pos: [0, 0.09, -0.02], edges: true, lineW: 1.8, parent: g });
    ink.part(new THREE.BoxGeometry(0.28, 0.025, 0.20), m, { pos: [0, 0.015, 0], edges: true, lineW: 1.8, parent: g });
    const scr = ink.makeCanvasDecal(
      0.60,
      0.35,
      (ctx, w, h) => {
        ctx.fillStyle = spec.screenBg || "#122136";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = spec.screenFg || "#7be0ff";
        ctx.font = "800 38px monospace";
        ctx.fillText(spec.screenText || "SYSTEM ONLINE", 28, h * 0.42);
        ctx.fillStyle = "rgba(180,220,255,0.65)";
        ctx.font = "600 24px monospace";
        ctx.fillText(spec.screenSub || "CAM 01 · RECORDING", 28, h * 0.65);
      },
      { emissive: true }
    );
    scr.position.set(0, 0.36, 0.026);
    g.add(scr);
  } else if (type === "lamp") {
    const base = ink.makePaintedMat("metal", "#343b4a", { seed });
    const shade = new THREE.MeshLambertMaterial({
      color: spec.color || 0xffe6b3,
      emissive: new THREE.Color(spec.glow || 0xffc66e),
      emissiveIntensity: spec.glowIntensity ?? 0.9,
    });
    const h = spec.floorLamp ? 1.55 : 0.46;
    ink.part(new THREE.CylinderGeometry(0.03, 0.04, h, 10), base, { pos: [0, h / 2, 0], hull: true, lineW: 1.8, parent: g });
    ink.part(new THREE.CylinderGeometry(0.11, 0.20, 0.24, 16), shade, { pos: [0, h + 0.06, 0], hull: true, lineW: 2.0, parent: g });
    if (spec.light !== false) {
      const pt = new THREE.PointLight(spec.glow || 0xffc470, spec.lightIntensity ?? 3.6, spec.distance ?? 7.0, 1.4);
      pt.position.set(0, h + 0.04, 0);
      g.add(pt);
      g.userData.light = pt;
    }
  } else if (type === "plant") {
    ink.part(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 14), ink.makePaintedMat("brick", "#b86442", { seed }), {
      pos: [0, 0.16, 0],
      hull: true,
      lineW: 2.1,
      parent: g,
    });
    const lm = ink.makePaintedMat("grass", "#459c52", { seed: seed + 3 });
    for (const [x, y, z, r] of [
      [0, 0.56, 0, 0.24],
      [-0.14, 0.48, 0.1, 0.18],
      [0.14, 0.50, -0.08, 0.19],
    ]) {
      ink.part(new THREE.SphereGeometry(r, 14, 10), lm, { pos: [x, y, z], hull: true, lineW: 2.1, parent: g });
    }
  } else if (type === "crate") {
    const s = spec.size ?? 0.65;
    ink.part(new THREE.BoxGeometry(s, s, s), ink.makePaintedMat("wood", spec.color || "#b5854c", { seed }), {
      pos: [0, s / 2, 0],
      edges: true,
      lineW: 2.3,
      parent: g,
    });
  } else if (type === "sign" || type === "poster") {
    const w = spec.w ?? 0.9;
    const h = spec.h ?? 0.42;
    const isNeon = Boolean(spec.neon);
    const decal = ink.makeCanvasDecal(
      w,
      h,
      (ctx, cw, ch) => {
        ctx.fillStyle = spec.bg || (isNeon ? "#121524" : "#f4f2ea");
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = spec.border || (isNeon ? spec.fg || "#ff4a7a" : "#141821");
        ctx.lineWidth = isNeon ? 14 : 10;
        ctx.strokeRect(7, 7, cw - 14, ch - 14);
        ctx.fillStyle = spec.fg || (isNeon ? "#ff5c8a" : "#161a24");
        ctx.font = `900 ${Math.round(ch * 0.42)}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(spec.text || "OPEN 24/7", cw / 2, ch * (spec.sub ? 0.38 : 0.52), cw * 0.86);
        if (spec.sub) {
          ctx.font = `700 ${Math.round(ch * 0.20)}px system-ui, sans-serif`;
          ctx.fillStyle = spec.subColor || (isNeon ? "#b8c6de" : "#3a4254");
          ctx.fillText(spec.sub, cw / 2, ch * 0.75, cw * 0.86);
        }
      },
      { emissive: isNeon, emissiveIntensity: isNeon ? 0.95 : 0.0 }
    );
    g.add(decal);
    if (isNeon) {
      const nl = new THREE.PointLight(spec.fg || "#ff5c8a", spec.lightIntensity ?? 2.4, 5.5, 1.5);
      nl.position.set(0, 0, 0.35);
      g.add(nl);
      g.userData.light = nl;
    }
  } else {
    const w = spec.w ?? 1, h = spec.h ?? 1, d = spec.d ?? 1;
    ink.part(new THREE.BoxGeometry(w, h, d), ink.makePaintedMat(spec.kind || "plaster", spec.color || "#b8bcc4", { seed }), {
      pos: [0, h / 2, 0],
      edges: true,
      lineW: 2.2,
      parent: g,
    });
  }
  // Auto-register solid 3D collider when collider world is attached
  if (colliders && spec.collider !== false && type !== "sign" && type !== "poster") {
    const id = spec.id || `${type}@${pos[0].toFixed(2)},${pos[2].toFixed(2)}`;
    const ignorePoses =
      type === "chair" ? ["sitDesk", "sitCouch"] : type === "couch" ? ["sitCouch"] : spec.ignorePoses || [];
    colliders.addObstacle(id, g, {
      tag: type,
      ignorePoses,
      sceneRoot: sceneRoot || parent,
      shrink: type === "chair" ? 0.03 : 0.015,
    });
  }
  return g;
}

/**
 * Declarative Universal Painted-3D Interior Builder.
 * Pass any dimensions, wall/floor painted materials, ceiling fixtures, doors, windows,
 * signs, and props to generate a brand-new 1-of-1 painted 3D set in seconds!
 */
export function buildCustomScene(ink, spec = {}) {
  const {
    width = 7.6,
    height = 3.2,
    depth = 8.4,
    wallKind = "plaster",
    wallColor = "#d6d1c2",
    ceilingKind = "plaster",
    ceilingColor = "#cfd0ca",
    floorKind = "tile",
    floorColor = "#8d95a6",
    floorGrout = "#6e7688",
    trimColor = "#1f2430",
    ceilingLights = 4, // 0..6 panels
    seed = 700,
    doors = [], // [{ wall:'front'|'back'|'left'|'right', offset:0, color:'#526991', glass:true, sign:'EXIT' }]
    windows = [], // [{ wall:'right'|'left'|'front'|'back', offset:0, w:2.0, h:1.3, nightBg:'#121a33', blinds:true }]
    props = [],
    colliders = null,
  } = spec;

  const root = new THREE.Group();

  const wallMat = ink.makePaintedMat(wallKind, wallColor, { seed: seed + 1, repeat: [2.2, 1] });
  const ceilMat = ink.makePaintedMat(ceilingKind, ceilingColor, { seed: seed + 2, repeat: [2, 2], strokeStrength: 0.7 });
  const floorMat = ink.makePaintedMat(floorKind, floorColor, {
    seed: seed + 3,
    repeat: [Math.max(1, width / 2.6), Math.max(1, depth / 2.6)],
    groutHex: floorGrout,
    tiles: 4,
  });
  const trimMat = ink.makePaintedMat("metal", trimColor, { seed: seed + 4 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = height;
  root.add(ceil);

  const makeWall = (w, h, pos, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.y = ry;
    m.receiveShadow = true;
    root.add(m);
  };
  makeWall(width, height, [0, height / 2, -depth / 2], 0);
  makeWall(width, height, [0, height / 2, depth / 2], Math.PI);
  makeWall(depth, height, [-width / 2, height / 2, 0], Math.PI / 2);
  makeWall(depth, height, [width / 2, height / 2, 0], -Math.PI / 2);

  // Crown & baseboard ink trims (accentuate barrel lens curvature)
  for (const [w, h, d, x, y, z] of [
    [width, 0.055, 0.04, 0, height - 0.03, -depth / 2 + 0.02],
    [width, 0.055, 0.04, 0, height - 0.03, depth / 2 - 0.02],
    [0.04, 0.055, depth, -width / 2 + 0.02, height - 0.03, 0],
    [0.04, 0.055, depth, width / 2 - 0.02, height - 0.03, 0],
    [width, 0.09, 0.03, 0, 0.045, -depth / 2 + 0.015],
    [0.03, 0.09, depth, -width / 2 + 0.015, 0.045, 0],
    [0.03, 0.09, depth, width / 2 - 0.015, 0.045, 0],
  ]) {
    ink.part(new THREE.BoxGeometry(w, h, d), trimMat, { pos: [x, y, z], castShadow: false, parent: root });
  }

  // Ceiling light strips (switchable / flickerable)
  const lightPanels = [];
  if (ceilingLights > 0) {
    const cols = ceilingLights >= 4 ? 2 : 1;
    const rows = Math.ceil(ceilingLights / cols);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (lightPanels.length >= ceilingLights) break;
        const cx = cols === 1 ? 0 : (c === 0 ? -width * 0.24 : width * 0.24);
        const cz = -depth * 0.34 + (rows === 1 ? 0 : (r / (rows - 1)) * depth * 0.68);
        const pMat = new THREE.MeshLambertMaterial({
          color: 0xf4f3ea,
          emissive: new THREE.Color(spec.lightColor || 0xfffbe6),
          emissiveIntensity: 0.95,
        });
        ink.part(new THREE.BoxGeometry(0.56, 0.05, 1.15), pMat, {
          pos: [cx, height - 0.025, cz],
          edges: true,
          lineW: 2.2,
          castShadow: false,
          parent: root,
        });
        lightPanels.push(pMat);
      }
    }
  }

  // Helper to orient items flush on any wall ('front'|'back'|'left'|'right')
  function mountOnWall(wall, offset, y, inward = 0.04) {
    const grp = new THREE.Group();
    if (wall === "front") {
      grp.position.set(offset, y, -depth / 2 + inward);
    } else if (wall === "back") {
      grp.position.set(offset, y, depth / 2 - inward);
      grp.rotation.y = Math.PI;
    } else if (wall === "left") {
      grp.position.set(-width / 2 + inward, y, offset);
      grp.rotation.y = Math.PI / 2;
    } else {
      grp.position.set(width / 2 - inward, y, offset);
      grp.rotation.y = -Math.PI / 2;
    }
    root.add(grp);
    return grp;
  }

  // Modular Doors
  const doorHandles = [];
  for (let i = 0; i < doors.length; i++) {
    const ds = doors[i];
    const holder = mountOnWall(ds.wall || "front", ds.offset || 0, 0, 0.05);
    const frameMat = ink.makePaintedMat("metal", ds.frameColor || "#2d384f", { seed: seed + 20 + i });
    const leafMat = ink.makePaintedMat(ds.kind || "metal", ds.color || "#526991", { seed: seed + 30 + i });
    ink.part(new THREE.BoxGeometry(1.32, 2.30, 0.10), frameMat, { pos: [0, 1.15, 0], edges: true, lineW: 2.5, parent: holder });
    const pivot = new THREE.Group();
    pivot.position.set(-0.54, 0, 0.03);
    holder.add(pivot);
    ink.part(new THREE.BoxGeometry(1.08, 2.18, 0.06), leafMat, { pos: [0.54, 1.11, 0], edges: true, lineW: 2.4, parent: pivot });
    if (ds.glass !== false) {
      const gl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.72),
        new THREE.MeshBasicMaterial({ color: ds.glassColor || 0xe2eeff, toneMapped: false })
      );
      gl.position.set(0.70, 1.44, 0.035);
      pivot.add(gl);
      ink.addEdges(gl, { lineW: 2.0 });
    }
    const lever = ink.part(new THREE.BoxGeometry(0.18, 0.036, 0.04), ink.makePaintedMat("metal", "#dce2ec", { seed: seed + 40 }), {
      pos: [0.88, 1.02, 0.055],
      edges: true,
      lineW: 1.8,
      parent: pivot,
    });
    if (ds.sign) {
      const sd = ink.makeCanvasDecal(
        0.58,
        0.22,
        (g, w, h) => {
          g.fillStyle = ds.signBg || "#25a352";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "#11161d";
          g.lineWidth = 10;
          g.strokeRect(5, 5, w - 10, h - 10);
          g.fillStyle = "#f2fff5";
          g.font = `900 ${Math.round(h * 0.62)}px system-ui, sans-serif`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(ds.sign, w / 2, h / 2 + 2);
        },
        { emissiveIntensity: 0.55 }
      );
      sd.position.set(0, 2.52, 0.04);
      holder.add(sd);
    }
    doorHandles.push({ pivot, lever, holder });
  }

  // Modular Windows
  for (let i = 0; i < windows.length; i++) {
    const ws = windows[i];
    const holder = mountOnWall(ws.wall || "right", ws.offset || 0, ws.y ?? 1.78, 0.04);
    const ww = ws.w ?? 2.0;
    const wh = ws.h ?? 1.36;
    const fm = ink.makePaintedMat("metal", ws.frameColor || "#414c61", { seed: seed + 60 + i });
    ink.part(new THREE.BoxGeometry(ww + 0.14, wh + 0.14, 0.08), fm, { edges: true, lineW: 2.4, castShadow: false, parent: holder });
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(ww, wh),
      new THREE.MeshBasicMaterial({ color: ws.glassColor || 0x162244, toneMapped: false })
    );
    pane.position.z = 0.045;
    holder.add(pane);
    if (ws.blinds) {
      const bm = ink.makePaintedMat("plaster", "#9aa4b6", { seed: seed + 70 + i });
      const slats = 7;
      for (let s = 0; s < slats; s++) {
        ink.part(new THREE.BoxGeometry(ww - 0.06, wh / (slats * 1.45), 0.025), bm, {
          pos: [0, -wh * 0.42 + s * (wh * 0.84 / (slats - 1)), 0.06],
          edges: true,
          lineW: 1.4,
          castShadow: false,
          parent: holder,
        });
      }
    }
  }

  // Modular Props
  const propHandles = props.map((p, idx) =>
    addPaintedProp(ink, root, { seed: seed + 100 + idx * 13, ...p }, colliders, root)
  );

  // Register outer wall boundary colliders so characters & camera stay cleanly inside room
  if (colliders) {
    const tWall = 0.24;
    colliders.addBox("wall_front", [0, height / 2, -depth / 2 - tWall / 2], [width, height, tWall], { tag: "wall", sceneRoot: root });
    colliders.addBox("wall_back", [0, height / 2, depth / 2 + tWall / 2], [width, height, tWall], { tag: "wall", sceneRoot: root });
    colliders.addBox("wall_left", [-width / 2 - tWall / 2, height / 2, 0], [tWall, height, depth], { tag: "wall", sceneRoot: root });
    colliders.addBox("wall_right", [width / 2 + tWall / 2, height / 2, 0], [tWall, height, depth], { tag: "wall", sceneRoot: root });
  }

  function setLightsOn(val) {
    for (const m of lightPanels) {
      m.emissiveIntensity = val * 0.95;
      m.color.setHex(val > 0.25 ? 0xf4f3ea : 0x2f384e);
    }
  }

  function setDoorOpen(index, rad) {
    if (doorHandles[index]) doorHandles[index].pivot.rotation.y = rad;
  }

  function setHandleRattle(index, t, active) {
    if (doorHandles[index]) doorHandles[index].lever.rotation.z = active ? Math.sin(t * 42) * 0.24 : 0;
  }

  return {
    root,
    doors: doorHandles,
    props: propHandles,
    lightPanels,
    setLightsOn,
    setDoorOpen,
    setHandleRattle,
    addProp: (p) => addPaintedProp(ink, root, p, colliders, root),
  };
}
