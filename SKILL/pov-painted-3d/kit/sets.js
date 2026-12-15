// Reusable Painted-3D Architectural Sets (Classroom, Liminal Hallway, Exterior Yard)
// Every surface uses procedural painted textures (paintedMat) + crisp ink crease outlines.
import * as THREE from "three";
import { buildCustomScene, addPaintedProp } from "./roomBuilder.js";

/**
 * Room 214 Classroom (8.4m W x 3.2m H x 9.6m D, centered at x=0, z=0, floor at y=0).
 * Front wall at z = -4.8 (chalkboard left, classroom door center-right, EXIT + clock + LOCKDOWN poster).
 * Left wall at x = -4.2 (bookshelf + 6 metal lockers).
 * Right wall at x = +4.2 (wide windows with Venetian blinds).
 */
export function buildClassroom(ink, opts = {}) {
  const colliders = opts.colliders || null;
  const root = new THREE.Group();
  const W = 8.4;
  const H = 3.25;
  const D = 9.6;

  const wallMat = ink.makePaintedMat("plaster", "#d7d2c2", { seed: 11, repeat: [2, 1] });
  const ceilMat = ink.makePaintedMat("plaster", "#d3d1c9", { seed: 12, repeat: [2, 2], strokeStrength: 0.7 });
  const floorMat = ink.makePaintedMat("tile", "#8d95a6", { seed: 13, repeat: [3.2, 3.6], groutHex: "#71798b", tiles: 4 });
  const trimMat = ink.makePaintedMat("metal", "#232834", { seed: 14, strokeStrength: 0.5 });
  const deskWoodMat = ink.makePaintedMat("wood", "#d4a96a", { seed: 15 });
  const frameMetalMat = ink.makePaintedMat("metal", "#5a657a", { seed: 16 });
  const lockerMat = ink.makePaintedMat("metal", "#7c889c", { seed: 17 });
  const doorBlueMat = ink.makePaintedMat("metal", "#526991", { seed: 18 });
  const doorFrameMat = ink.makePaintedMat("metal", "#2f3d59", { seed: 19 });
  const shelfWoodMat = ink.makePaintedMat("wood", "#8a6038", { seed: 20 });

  // Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  root.add(ceil);

  // 4 Walls
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  frontWall.position.set(0, H / 2, -D / 2);
  frontWall.receiveShadow = true;
  root.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  backWall.rotation.y = Math.PI;
  backWall.position.set(0, H / 2, D / 2);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-W / 2, H / 2, 0);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(W / 2, H / 2, 0);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // Crisp dark crown molding & chair-rail ink trim lines (accentuates barrel lens curvature!)
  const trimOffsets = [
    [W, 0.055, 0.04, 0, H - 0.03, -D / 2 + 0.02],
    [W, 0.055, 0.04, 0, H - 0.03, D / 2 - 0.02],
    [0.04, 0.055, D, -W / 2 + 0.02, H - 0.03, 0],
    [0.04, 0.055, D, W / 2 - 0.02, H - 0.03, 0],
    [W, 0.04, 0.03, 0, 1.02, -D / 2 + 0.015],
    [0.03, 0.04, D, -W / 2 + 0.015, 1.02, 0],
  ];
  for (const [w, h, d, x, y, z] of trimOffsets) {
    ink.part(new THREE.BoxGeometry(w, h, d), trimMat, { pos: [x, y, z], castShadow: false, parent: root });
  }

  // --- CEILING FLUORESCENT PANELS (6 fixtures, switchable ON/OFF) ---
  const ceilingPanelMats = [];
  for (const cx of [-2.2, 0.0, 2.2]) {
    for (const cz of [-2.4, 0.8, 3.4]) {
      const pMat = new THREE.MeshLambertMaterial({
        color: 0xf0efe6,
        emissive: new THREE.Color(0xfffbe6),
        emissiveIntensity: 0.95,
      });
      ceilingPanelMats.push(pMat);
      const fix = ink.part(new THREE.BoxGeometry(0.56, 0.05, 1.28), pMat, {
        pos: [cx, H - 0.025, cz],
        edges: true,
        lineW: 2.2,
        castShadow: false,
        parent: root,
      });
      // Cross louver ribs
      for (const rz of [-0.36, 0, 0.36]) {
        ink.part(new THREE.BoxGeometry(0.54, 0.058, 0.018), trimMat, {
          pos: [0, 0, rz],
          castShadow: false,
          parent: fix,
        });
      }
    }
  }

  // --- CHALKBOARD (Front-left wall) ---
  const chalkMat = ink.makePaintedMat("chalkboard", "#2b5c43", {
    seed: 21,
    text: opts.boardTitle || "BIOLOGY FINAL",
    subtext: opts.boardSub || "10:00 - 11:30",
  });
  ink.part(new THREE.BoxGeometry(3.4, 1.48, 0.06), frameMetalMat, {
    pos: [-1.95, 1.72, -D / 2 + 0.03],
    edges: true,
    lineW: 2.4,
    castShadow: false,
    parent: root,
  });
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 1.34), chalkMat);
  boardFace.position.set(-1.95, 1.72, -D / 2 + 0.065);
  root.add(boardFace);

  // --- PA WALL SPEAKER (Above chalkboard) + animated orange soundwave rings ---
  const paGrp = new THREE.Group();
  paGrp.position.set(-0.35, 2.74, -D / 2 + 0.04);
  root.add(paGrp);
  ink.part(new THREE.BoxGeometry(0.36, 0.30, 0.06), ink.makePaintedMat("metal", "#b8b4a8", { seed: 22 }), {
    edges: true,
    lineW: 2.0,
    castShadow: false,
    parent: paGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16), trimMat, {
    pos: [0, 0, 0.032],
    rot: [Math.PI / 2, 0, 0],
    castShadow: false,
    parent: paGrp,
  });
  const paRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({ color: 0xff8c2a, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.14, 28), rMat);
    ring.position.set(0, 0, 0.05);
    paGrp.add(ring);
    paRings.push(ring);
  }

  // --- CLASSROOM DOOR (Front-right: x = +1.15, z = -4.76) ---
  const doorX = 1.15;
  const doorFrameGrp = new THREE.Group();
  doorFrameGrp.position.set(doorX, 0, -D / 2 + 0.04);
  root.add(doorFrameGrp);

  // Outer blue doorframe
  ink.part(new THREE.BoxGeometry(1.36, 2.34, 0.10), doorFrameMat, {
    pos: [0, 1.17, 0],
    edges: true,
    lineW: 2.6,
    castShadow: false,
    parent: doorFrameGrp,
  });

  // Pivoting door leaf
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.56, 0, 0.03);
  doorFrameGrp.add(doorPivot);

  ink.part(new THREE.BoxGeometry(1.12, 2.22, 0.06), doorBlueMat, {
    pos: [0.56, 1.13, 0],
    edges: true,
    lineW: 2.5,
    parent: doorPivot,
  });

  // Frosted narrow glass vision window (emissive hallway spill!)
  const doorWindowMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ff, toneMapped: false });
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.68), doorWindowMat);
  doorGlass.position.set(0.74, 1.44, 0.035);
  doorPivot.add(doorGlass);
  ink.addEdges(doorGlass, { lineW: 2.0 });

  // Door lever handle (animates during handle-rattle!)
  const handleGrp = new THREE.Group();
  handleGrp.position.set(0.95, 1.02, 0.045);
  doorPivot.add(handleGrp);
  ink.part(new THREE.BoxGeometry(0.10, 0.24, 0.02), ink.makePaintedMat("metal", "#c2c9d4", { seed: 25 }), {
    edges: true,
    lineW: 1.8,
    parent: handleGrp,
  });
  const lever = ink.part(new THREE.BoxGeometry(0.18, 0.036, 0.04), ink.makePaintedMat("metal", "#dce2ec", { seed: 26 }), {
    pos: [-0.07, -0.02, 0.025],
    edges: true,
    lineW: 1.8,
    parent: handleGrp,
  });

  // --- UNDER-DOOR WARM LIGHT STRIP & FLOOR LIGHT FAN (THE SIGNATURE LOCKDOWN SHOT!) ---
  const underStripMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0, toneMapped: false });
  const underStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.045), underStripMat);
  underStrip.position.set(doorX, 0.025, -D / 2 + 0.095);
  root.add(underStrip);

  // Painted volumetric floor spill fan with dynamic shadow cutout (simulating footsteps outside!)
  const fanCanvas = document.createElement("canvas");
  fanCanvas.width = 512;
  fanCanvas.height = 512;
  const fanCtx = fanCanvas.getContext("2d");
  const fanTex = new THREE.CanvasTexture(fanCanvas);
  fanTex.colorSpace = THREE.SRGBColorSpace;
  const fanMat = new THREE.MeshBasicMaterial({
    map: fanTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const underFan = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.9), fanMat);
  underFan.rotation.x = -Math.PI / 2;
  underFan.position.set(doorX, 0.008, -D / 2 + 1.50);
  root.add(underFan);

  let lastFanKey = "";
  function updateUnderGlow(intensity, shadowPos = null) {
    underStripMat.opacity = Math.min(1, intensity);
    fanMat.opacity = intensity * 0.72;
    if (intensity <= 0.01) return;
    const fanKey = `${Math.round(intensity * 50)}|${shadowPos === null ? "n" : Math.round(shadowPos * 60)}`;
    if (fanKey === lastFanKey) return;
    lastFanKey = fanKey;
    fanCtx.clearRect(0, 0, 512, 512);
    const grad = fanCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "rgba(255,244,212,0.95)");
    grad.addColorStop(0.28, "rgba(245,232,198,0.48)");
    grad.addColorStop(0.75, "rgba(180,192,225,0.12)");
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    fanCtx.fillStyle = grad;
    fanCtx.beginPath();
    fanCtx.moveTo(132, 0);
    fanCtx.lineTo(380, 0);
    fanCtx.lineTo(500, 512);
    fanCtx.lineTo(12, 512);
    fanCtx.closePath();
    fanCtx.fill();

    // Foot shadows slicing the under-door beam (2 dark feet shafts!)
    if (shadowPos !== null) {
      fanCtx.globalCompositeOperation = "destination-out";
      const sx = 256 + shadowPos * 140;
      for (const offset of [-38, 38]) {
        const fx = sx + offset;
        fanCtx.fillStyle = "rgba(0,0,0,0.92)";
        fanCtx.beginPath();
        fanCtx.moveTo(fx - 18, 0);
        fanCtx.lineTo(fx + 18, 0);
        fanCtx.lineTo(fx + 48, 512);
        fanCtx.lineTo(fx - 48, 512);
        fanCtx.closePath();
        fanCtx.fill();
      }
      fanCtx.globalCompositeOperation = "source-over";
    }
    fanTex.needsUpdate = true;
  }

  // --- GREEN EXIT SIGN ABOVE DOOR ---
  const exitDecal = ink.makeCanvasDecal(
    0.58,
    0.22,
    (g, w, h) => {
      g.fillStyle = "#25a352";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#11161d";
      g.lineWidth = 10;
      g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = "#f2fff5";
      g.font = `900 ${Math.round(h * 0.65)}px system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("EXIT", w / 2, h / 2 + 2);
    },
    { emissiveIntensity: 0.45 }
  );
  exitDecal.position.set(doorX, 2.54, -D / 2 + 0.04);
  root.add(exitDecal);

  // --- ANALOG WALL CLOCK ---
  const clockDecal = ink.makeCanvasDecal(
    0.42,
    0.42,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#f2f4f8";
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#161a24";
      g.lineWidth = 24;
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.strokeStyle = "#1c2230";
        g.lineWidth = i % 3 === 0 ? 10 : 6;
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * w * 0.30, h / 2 + Math.sin(a) * w * 0.30);
        g.lineTo(w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * w * 0.38);
        g.stroke();
      }
      // 10:42 hands
      g.strokeStyle = "#11151d";
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 - w * 0.19, h / 2 - h * 0.14);
      g.stroke();
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 - w * 0.08, h / 2 + h * 0.28);
      g.stroke();
    },
    { transparent: true }
  );
  clockDecal.position.set(2.55, 2.48, -D / 2 + 0.03);
  root.add(clockDecal);

  // --- RED LOCKDOWN INSTRUCTION POSTER ---
  const posterDecal = ink.makeCanvasDecal(0.56, 0.72, (g, w, h) => {
    g.fillStyle = "#f4f2eb";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c9313d";
    g.fillRect(0, 0, w, h * 0.24);
    g.strokeStyle = "#151922";
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#ffffff";
    g.font = `900 ${Math.round(w * 0.15)}px system-ui, sans-serif`;
    g.textAlign = "center";
    g.fillText("LOCKDOWN", w / 2, h * 0.16);
    g.fillStyle = "#181d28";
    g.textAlign = "left";
    g.font = `800 ${Math.round(w * 0.11)}px system-ui, sans-serif`;
    g.fillText("1  LOCK", w * 0.1, h * 0.42);
    g.fillText("2  LIGHTS", w * 0.1, h * 0.58);
    g.fillText("3  OUT OF", w * 0.1, h * 0.74);
    g.fillText("    SIGHT", w * 0.1, h * 0.88);
  });
  posterDecal.position.set(2.55, 1.78, -D / 2 + 0.03);
  root.add(posterDecal);

  // --- LEFT WALL: BOOKSHELF + 6 METAL LOCKERS ---
  const shelfGrp = new THREE.Group();
  shelfGrp.position.set(-W / 2 + 0.22, 0, -1.8);
  root.add(shelfGrp);
  ink.part(new THREE.BoxGeometry(0.42, 1.68, 2.1), shelfWoodMat, {
    pos: [0, 0.84, 0],
    edges: true,
    lineW: 2.3,
    parent: shelfGrp,
  });
  const bookPalette = ["#c94a3c", "#3e78c9", "#e0b43c", "#4aa668", "#8852b8", "#d97538"];
  for (let row = 0; row < 3; row++) {
    const sy = 0.28 + row * 0.46;
    for (let bi = 0; bi < 10; bi++) {
      const bMat = ink.makePaintedMat("fabric", bookPalette[(row * 3 + bi) % bookPalette.length], { seed: 70 + row * 12 + bi });
      const bh = 0.26 + ((bi * 7 + row * 3) % 4) * 0.032;
      ink.part(new THREE.BoxGeometry(0.28, bh, 0.16), bMat, {
        pos: [0.10, sy + bh / 2, -0.88 + bi * 0.195],
        edges: true,
        lineW: 1.6,
        parent: shelfGrp,
      });
    }
  }

  // Row of 6 metal lockers along back-left wall (where Noah & Marcus crouch!)
  for (let i = 0; i < 6; i++) {
    const lz = 0.1 + i * 0.62;
    const lk = ink.part(new THREE.BoxGeometry(0.46, 2.15, 0.58), lockerMat, {
      pos: [-W / 2 + 0.23, 1.075, lz],
      edges: true,
      lineW: 2.4,
      parent: root,
    });
    // Dark recessed locker vent slot
    ink.part(new THREE.BoxGeometry(0.02, 0.28, 0.22), trimMat, {
      pos: [0.232, 0.52, 0],
      castShadow: false,
      parent: lk,
    });
  }

  // --- RIGHT WALL: WINDOWS WITH VENETIAN BLINDS ---
  const blindMat = ink.makePaintedMat("plaster", "#9aa3b4", { seed: 30 });
  for (const wz of [-2.0, 0.6, 3.0]) {
    ink.part(new THREE.BoxGeometry(0.08, 1.38, 1.95), frameMetalMat, {
      pos: [W / 2 - 0.04, 1.84, wz],
      edges: true,
      lineW: 2.4,
      castShadow: false,
      parent: root,
    });
    for (let s = 0; s < 8; s++) {
      ink.part(new THREE.BoxGeometry(0.04, 0.11, 1.84), blindMat, {
        pos: [W / 2 - 0.06, 1.24 + s * 0.165, wz],
        edges: true,
        lineW: 1.4,
        castShadow: false,
        parent: root,
      });
    }
  }

  // --- STUDENT DESKS & CHAIRS (3 rows x 3 cols) ---
  function makeDeskSet(x, z, includeExam = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    root.add(g);
    // Painted oak desktop
    ink.part(new THREE.BoxGeometry(0.92, 0.055, 0.64), deskWoodMat, {
      pos: [0, 0.74, 0],
      edges: true,
      lineW: 2.3,
      parent: g,
    });
    // 4 metal legs
    for (const lx of [-0.40, 0.40]) {
      for (const lz of [-0.26, 0.26]) {
        ink.part(new THREE.BoxGeometry(0.045, 0.72, 0.045), frameMetalMat, {
          pos: [lx, 0.36, lz],
          edges: true,
          lineW: 1.8,
          parent: g,
        });
      }
    }
    // Student chair behind desk
    ink.part(new THREE.BoxGeometry(0.50, 0.045, 0.46), frameMetalMat, {
      pos: [0, 0.45, 0.56],
      edges: true,
      lineW: 2.1,
      parent: g,
    });
    ink.part(new THREE.BoxGeometry(0.50, 0.44, 0.045), frameMetalMat, {
      pos: [0, 0.69, 0.78],
      edges: true,
      lineW: 2.1,
      parent: g,
    });
    for (const cx of [-0.21, 0.21]) {
      for (const cz of [0.36, 0.76]) {
        ink.part(new THREE.BoxGeometry(0.036, 0.44, 0.036), frameMetalMat, {
          pos: [cx, 0.22, cz],
          edges: true,
          lineW: 1.6,
          parent: g,
        });
      }
    }

    if (includeExam) {
      // Hero POV Exam Scantron sheet + pencil case + metal water bottle!
      const exam = ink.makeCanvasDecal(0.32, 0.40, (ctx, w, h) => {
        ctx.fillStyle = "#faf8f2";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#171b24";
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = "#161a24";
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.fillText("BIOLOGY — FINAL EXAM", 26, 46);
        ctx.font = "600 20px system-ui, sans-serif";
        ctx.fillText("Name: Noah R.", 26, 78);
        for (let r = 0; r < 9; r++) {
          const y = 122 + r * 36;
          ctx.fillStyle = "#c8ccd4";
          ctx.fillRect(26, y - 6, 175, 10);
          for (let col = 0; col < 4; col++) {
            const cx = 232 + col * 36;
            ctx.beginPath();
            ctx.arc(cx, y, 11, 0, Math.PI * 2);
            if ((r === 0 && col === 1) || (r === 1 && col === 0) || (r === 2 && col === 2) || (r === 4 && col === 1)) {
              ctx.fillStyle = "#151922";
              ctx.fill();
            } else {
              ctx.strokeStyle = "#1c2230";
              ctx.lineWidth = 3;
              ctx.stroke();
            }
          }
        }
      });
      exam.rotation.x = -Math.PI / 2;
      exam.position.set(0.0, 0.772, 0.04);
      g.add(exam);

      // Metal water bottle right corner of desk
      ink.part(new THREE.CylinderGeometry(0.042, 0.044, 0.24, 16), ink.makePaintedMat("metal", "#dce1e8", { seed: 31 }), {
        pos: [0.33, 0.89, -0.14],
        hull: true,
        lineW: 2.0,
        parent: g,
      });
      ink.part(new THREE.CylinderGeometry(0.032, 0.038, 0.05, 14), trimMat, {
        pos: [0.33, 1.03, -0.14],
        hull: true,
        lineW: 1.8,
        parent: g,
      });
    }
    return g;
  }

  for (const dx of [-1.75, 0.15, 2.05]) {
    for (const dz of [-1.6, 0.35, 2.25]) {
      const isPovDesk = Math.abs(dx - 0.15) < 0.1 && Math.abs(dz - 2.25) < 0.1;
      makeDeskSet(dx, dz, isPovDesk);
      if (colliders) {
        colliders.addBox(`desk(${dx.toFixed(2)},${dz.toFixed(2)})`, [dx, 0.385, dz], [0.92, 0.77, 0.64], {
          tag: "desk",
          sceneRoot: root,
        });
        colliders.addBox(`chair(${dx.toFixed(2)},${dz.toFixed(2)})`, [dx, 0.45, dz + 0.57], [0.50, 0.90, 0.48], {
          tag: "chair",
          ignorePoses: ["sitDesk"],
          sceneRoot: root,
        });
      }
    }
  }

  // Register classroom solid boundary & wall furniture colliders
  if (colliders) {
    colliders.addBox("classroom_bookshelf", [-W / 2 + 0.22, 0.84, -1.8], [0.44, 1.68, 2.1], { tag: "shelf", sceneRoot: root });
    colliders.addBox("classroom_lockers", [-W / 2 + 0.23, 1.075, 1.65], [0.46, 2.15, 3.68], { tag: "locker", sceneRoot: root });
    colliders.addBox("classroom_wall_front", [0, H / 2, -D / 2 - 0.12], [W, H, 0.24], { tag: "wall", sceneRoot: root });
    colliders.addBox("classroom_wall_back", [0, H / 2, D / 2 + 0.12], [W, H, 0.24], { tag: "wall", sceneRoot: root });
    colliders.addBox("classroom_wall_left", [-W / 2 - 0.12, H / 2, 0], [0.24, H, D], { tag: "wall", sceneRoot: root });
    colliders.addBox("classroom_wall_right", [W / 2 + 0.12, H / 2, 0], [0.24, H, D], { tag: "wall", sceneRoot: root });
  }

  // Foreshadowing Prop: Zoe's purple backpack with "ZOE" white name tag beside POV desk!
  const bagGrp = new THREE.Group();
  bagGrp.position.set(-0.56, 0.26, 2.15);
  root.add(bagGrp);
  ink.part(new THREE.SphereGeometry(0.22, 18, 14), ink.makePaintedMat("fabric", "#813fd4", { seed: 33 }), {
    scale: [0.85, 1.18, 0.65],
    hull: true,
    lineW: 2.5,
    parent: bagGrp,
  });
  const zoeTag = ink.makeCanvasDecal(0.18, 0.08, (ctx, w, h) => {
    ctx.fillStyle = "#faf8f2";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#151922";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#141821";
    ctx.font = "900 58px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ZOE", w / 2, h / 2 + 2);
  });
  zoeTag.position.set(0, 0.05, 0.15);
  bagGrp.add(zoeTag);

  function setLightsOn(val) {
    for (const m of ceilingPanelMats) {
      m.emissiveIntensity = val * 0.95;
      m.color.setHex(val > 0.3 ? 0xf0efe6 : 0x303952);
    }
  }

  function setPaPulse(t, active) {
    paRings.forEach((ring, i) => {
      if (!active) {
        ring.material.opacity = 0;
        return;
      }
      const p = ((t * 1.4 + i * 0.33) % 1);
      ring.scale.setScalar(1 + p * 2.2);
      ring.material.opacity = (1 - p) * 0.78;
    });
  }

  function setDoorOpen(rad) {
    doorPivot.rotation.y = rad;
  }

  function setHandleRattle(t, active) {
    lever.rotation.z = active ? Math.sin(t * 42) * 0.24 : 0;
  }

  return {
    root,
    doorX,
    setLightsOn,
    setPaPulse,
    setDoorOpen,
    setHandleRattle,
    updateUnderGlow,
  };
}

/**
 * Liminal Fluorescent School Hallway (3.8m W x 3.1m H x 20m D, spanning z = +2 to z = -18).
 * Left: continuous painted blue-grey lockers. Right: inset blue doors + wainscoting.
 * Far end (z = -18): blinding backlit double EXIT doors + EXIT sign.
 * Floor props: dropped police cap + blinking red-LED police radio!
 */
export function buildHallway(ink, opts = {}) {
  const colliders = opts.colliders || null;
  const root = new THREE.Group();
  const W = 3.8;
  const H = 3.1;
  const D = 20.0;
  const zMid = -8.0;

  const wallMat = ink.makePaintedMat("plaster", "#cfd3d8", { seed: 51, repeat: [3, 1] });
  const wainscotMat = ink.makePaintedMat("plaster", "#a9ad9e", { seed: 52, repeat: [4, 1] });
  const floorMat = ink.makePaintedMat("tile", "#8a94a8", { seed: 53, repeat: [2.2, 10], groutHex: "#6f788c", tiles: 4 });
  const lockerMat = ink.makePaintedMat("metal", "#6a7b99", { seed: 54 });
  const doorMat = ink.makePaintedMat("metal", "#526a94", { seed: 55 });
  const trimMat = ink.makePaintedMat("metal", "#1d222d", { seed: 56 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, zMid);
  floor.receiveShadow = true;
  root.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, zMid);
  root.add(ceil);

  const lWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  lWall.rotation.y = Math.PI / 2;
  lWall.position.set(-W / 2, H / 2, zMid);
  root.add(lWall);

  const rWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  rWall.rotation.y = -Math.PI / 2;
  rWall.position.set(W / 2, H / 2, zMid);
  root.add(rWall);

  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  endWall.position.set(0, H / 2, -18.0);
  root.add(endWall);

  // Right wall lower painted wainscoting + dark trim lines
  ink.part(new THREE.BoxGeometry(0.04, 1.05, D), wainscotMat, { pos: [W / 2 - 0.02, 0.525, zMid], castShadow: false, parent: root });
  ink.part(new THREE.BoxGeometry(0.05, 0.045, D), trimMat, { pos: [W / 2 - 0.025, 1.06, zMid], castShadow: false, parent: root });
  ink.part(new THREE.BoxGeometry(0.05, 0.055, D), trimMat, { pos: [W / 2 - 0.025, H - 0.03, zMid], castShadow: false, parent: root });
  ink.part(new THREE.BoxGeometry(0.05, 0.055, D), trimMat, { pos: [-W / 2 + 0.025, H - 0.03, zMid], castShadow: false, parent: root });

  // Left locker bank (22 lockers!)
  for (let i = 0; i < 22; i++) {
    const lz = 0.5 - i * 0.78;
    const lk = ink.part(new THREE.BoxGeometry(0.42, 2.08, 0.74), lockerMat, {
      pos: [-W / 2 + 0.21, 1.04, lz],
      edges: true,
      lineW: 2.2,
      parent: root,
    });
    ink.part(new THREE.BoxGeometry(0.02, 0.22, 0.22), trimMat, { pos: [0.215, 0.56, 0], castShadow: false, parent: lk });
  }

  // Right classroom doors
  for (const dz of [-1.2, -6.4, -11.6, -15.6]) {
    ink.part(new THREE.BoxGeometry(0.08, 2.22, 1.15), doorMat, {
      pos: [W / 2 - 0.04, 1.11, dz],
      edges: true,
      lineW: 2.4,
      parent: root,
    });
    ink.part(new THREE.BoxGeometry(0.03, 0.04, 0.16), ink.makePaintedMat("metal", "#dce2ec", { seed: 57 }), {
      pos: [W / 2 - 0.09, 1.02, dz + 0.36],
      edges: true,
      lineW: 1.6,
      parent: root,
    });
  }

  // Row of 6 overhead ceiling fluorescent panels (individually flicker-able!)
  const strips = [];
  for (let i = 0; i < 6; i++) {
    const sz = -1.0 - i * 2.9;
    const sMat = new THREE.MeshLambertMaterial({
      color: 0xf4f4ec,
      emissive: new THREE.Color(0xfffdf0),
      emissiveIntensity: 1.0,
    });
    const mesh = ink.part(new THREE.BoxGeometry(0.62, 0.05, 1.12), sMat, {
      pos: [0, H - 0.025, sz],
      edges: true,
      lineW: 2.2,
      castShadow: false,
      parent: root,
    });
    const pt = new THREE.PointLight(0xeef5ff, 1.15, 7.2, 1.5);
    pt.position.set(0, H - 0.25, sz);
    root.add(pt);
    strips.push({ mesh, mat: sMat, light: pt });
  }

  // --- BLINDING BACKLIT DOUBLE EXIT DOORS (z = -17.92) ---
  ink.part(new THREE.BoxGeometry(2.36, 2.34, 0.12), ink.makePaintedMat("metal", "#3d5178", { seed: 58 }), {
    pos: [0, 1.17, -17.94],
    edges: true,
    lineW: 2.6,
    parent: root,
  });
  const exitGlassMat = new THREE.MeshBasicMaterial({ color: 0xf2f8ff, toneMapped: false });
  for (const sx of [-0.54, 0.54]) {
    ink.part(new THREE.BoxGeometry(1.02, 2.22, 0.06), doorMat, { pos: [sx, 1.12, -17.88], edges: true, lineW: 2.4, parent: root });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.16), exitGlassMat);
    pane.position.set(sx, 1.40, -17.84);
    root.add(pane);
    ink.addEdges(pane, { lineW: 2.0 });
  }
  // Smooth feathered floor light spill beneath backlit EXIT doors
  const egc = document.createElement("canvas");
  egc.width = 256;
  egc.height = 256;
  const egx = egc.getContext("2d");
  const egrad = egx.createLinearGradient(0, 0, 0, 256);
  egrad.addColorStop(0.0, "rgba(232,244,255,0.92)");
  egrad.addColorStop(0.35, "rgba(216,234,255,0.45)");
  egrad.addColorStop(0.85, "rgba(190,214,248,0.08)");
  egrad.addColorStop(1.0, "rgba(0,0,0,0)");
  egx.fillStyle = egrad;
  egx.fillRect(0, 0, 256, 256);
  const exitGlowTex = new THREE.CanvasTexture(egc);
  exitGlowTex.colorSpace = THREE.SRGBColorSpace;
  const exitGlowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 4.6),
    new THREE.MeshBasicMaterial({ map: exitGlowTex, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  );
  exitGlowFloor.rotation.x = -Math.PI / 2;
  exitGlowFloor.position.set(0, 0.008, -15.6);
  root.add(exitGlowFloor);

  // Green EXIT sign
  const exitSign = ink.makeCanvasDecal(
    0.72,
    0.26,
    (g, w, h) => {
      g.fillStyle = "#26ad56";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#11161d";
      g.lineWidth = 10;
      g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = "#f4fff7";
      g.font = `900 ${Math.round(h * 0.66)}px system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("EXIT", w / 2, h / 2 + 2);
    },
    { emissiveIntensity: 0.55 }
  );
  exitSign.position.set(0, 2.58, -17.88);
  root.add(exitSign);

  // --- FLOOR STORY PROPS: DROPPED POLICE CAP & BLINKING RADIO ---
  const capGrp = new THREE.Group();
  capGrp.position.set(-0.68, 0.0, -9.8);
  root.add(capGrp);
  ink.part(new THREE.CylinderGeometry(0.16, 0.14, 0.10, 16), trimMat, { pos: [0, 0.06, 0], hull: true, lineW: 2.0, parent: capGrp });
  ink.part(new THREE.BoxGeometry(0.12, 0.02, 0.16), trimMat, { pos: [0.11, 0.018, 0.08], rot: [0, 0.6, 0], parent: capGrp });
  ink.part(new THREE.BoxGeometry(0.055, 0.05, 0.02), new THREE.MeshLambertMaterial({ color: 0xe2be3b }), {
    pos: [0.06, 0.065, 0.14],
    parent: capGrp,
  });

  const radioGrp = new THREE.Group();
  radioGrp.position.set(0.32, 0.03, -9.5);
  radioGrp.rotation.y = -0.45;
  root.add(radioGrp);
  ink.part(new THREE.BoxGeometry(0.10, 0.05, 0.17), trimMat, { edges: true, lineW: 2.0, parent: radioGrp });
  ink.part(new THREE.CylinderGeometry(0.008, 0.010, 0.18, 8), trimMat, {
    pos: [0.03, 0.01, -0.16],
    rot: [Math.PI / 2, 0, -0.12],
    parent: radioGrp,
  });
  const radioLedMat = new THREE.MeshBasicMaterial({ color: 0xff2438, toneMapped: false });
  const radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), radioLedMat);
  radioLed.position.set(-0.02, 0.032, -0.04);
  radioGrp.add(radioLed);

  function setCeilingFlicker(mask = [1, 1, 1, 1, 1, 1]) {
    strips.forEach((s, i) => {
      const v = mask[i] ?? 1;
      s.mat.emissiveIntensity = v * 1.05;
      s.mat.color.setHex(v > 0.2 ? 0xf4f4ec : 0x2b3242);
      s.light.intensity = v * 1.2;
    });
  }

  if (colliders) {
    colliders.addBox("hall_lockers", [-W / 2 + 0.21, 1.04, -7.7], [0.42, 2.08, 17.2], { tag: "locker", sceneRoot: root });
    colliders.addBox("hall_wall_right", [W / 2 + 0.12, H / 2, zMid], [0.24, H, D], { tag: "wall", sceneRoot: root });
    colliders.addBox("hall_wall_end", [0, H / 2, -18.12], [W, H, 0.24], { tag: "wall", sceneRoot: root });
  }

  return {
    root,
    radioGrp,
    radioLedMat,
    setCeilingFlicker,
  };
}

/**
 * Painted-3D Exterior School Yard (Lawns, Asphalt Parking, Police Cruisers, Trees & HIGH SCHOOL Facade).
 */
export function buildExterior(ink, colliders = null) {
  const root = new THREE.Group();

  const grassMat = ink.makePaintedMat("grass", "#62be58", { seed: 81, repeat: [10, 10] });
  const asphaltMat = ink.makePaintedMat("asphalt", "#7c838f", { seed: 82, repeat: [4, 2] });
  const walkMat = ink.makePaintedMat("plaster", "#c6cad0", { seed: 83, repeat: [2, 6] });
  const bldgMat = ink.makePaintedMat("plaster", "#cfc3aa", { seed: 84, repeat: [4, 2] });
  const winMat = ink.makePaintedMat("metal", "#5a7ca8", { seed: 85 });
  const trunkMat = ink.makePaintedMat("wood", "#7a5838", { seed: 86 });
  const leafMat = ink.makePaintedMat("grass", "#5ea84f", { seed: 87 });

  // Lawn
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Sidewalk leading out of school doors
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 18), walkMat);
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, 0.01, -4);
  walk.receiveShadow = true;
  root.add(walk);

  // Parking lot behind lawn
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), asphaltMat);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set(0, 0.015, 11.5);
  lot.receiveShadow = true;
  root.add(lot);

  // Multi-part painted police cruisers with 4 wheels, hubcaps, windshield & lightbar
  const cruiserLights = [];
  const tireMat = ink.makePaintedMat("asphalt", "#1d1f24", { seed: 90 });
  const rimMat = ink.makePaintedMat("metal", "#cfd5de", { seed: 91 });
  const glassMat = ink.makePaintedMat("metal", "#2e4057", { seed: 92 });
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.30, 12);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [cx, cz, ry] of [
    [-3.6, 10.6, 0.35],
    [1.8, 11.4, -0.25],
  ]) {
    const car = new THREE.Group();
    car.position.set(cx, 0, cz);
    car.rotation.y = ry;
    root.add(car);
    ink.part(new THREE.BoxGeometry(2.0, 0.68, 4.1), ink.makePaintedMat("metal", "#f2f4f8", { seed: 88 }), {
      pos: [0, 0.60, 0],
      edges: true,
      lineW: 2.3,
      parent: car,
    });
    ink.part(new THREE.BoxGeometry(1.75, 0.58, 2.0), ink.makePaintedMat("metal", "#202636", { seed: 89 }), {
      pos: [0, 1.18, -0.1],
      edges: true,
      lineW: 2.3,
      parent: car,
    });
    ink.part(new THREE.BoxGeometry(1.66, 0.44, 0.08), glassMat, { pos: [0, 1.16, 0.90], rot: [-0.28, 0, 0], parent: car });
    for (const [wx, wz] of [[-0.98, 1.28], [0.98, 1.28], [-0.98, -1.28], [0.98, -1.28]]) {
      ink.part(wheelGeo, tireMat, { pos: [wx, 0.36, wz], parent: car });
      ink.part(rimGeo, rimMat, { pos: [wx, 0.36, wz], parent: car });
    }
    const rMat = new THREE.MeshBasicMaterial({ color: 0xff283e });
    const bMat = new THREE.MeshBasicMaterial({ color: 0x2266ff });
    ink.part(new THREE.BoxGeometry(0.42, 0.16, 0.24), rMat, { pos: [-0.24, 1.56, -0.1], parent: car });
    ink.part(new THREE.BoxGeometry(0.42, 0.16, 0.24), bMat, { pos: [0.24, 1.56, -0.1], parent: car });
    if (Array.isArray(colliders)) colliders.push({ name: `cruiser_${cx}`, minX: cx - 1.5, maxX: cx + 1.5, minZ: cz - 2.3, maxZ: cz + 2.3 });
    cruiserLights.push({ rMat, bMat });
  }

  // Painted multi-sphere cartoon trees
  for (const [tx, tz, sc] of [
    [-7.5, 13.5, 1.1],
    [7.2, 12.8, 1.25],
    [-10.5, 4.5, 1.0],
    [9.5, 3.0, 1.15],
  ]) {
    const tr = new THREE.Group();
    tr.position.set(tx, 0, tz);
    tr.scale.setScalar(sc);
    root.add(tr);
    ink.part(new THREE.CylinderGeometry(0.28, 0.36, 2.2, 12), trunkMat, { pos: [0, 1.1, 0], hull: true, lineW: 2.4, parent: tr });
    ink.part(new THREE.SphereGeometry(1.45, 18, 14), leafMat, { pos: [0, 3.1, 0], hull: true, lineW: 2.6, parent: tr });
    ink.part(new THREE.SphereGeometry(1.05, 16, 12), leafMat, { pos: [0.45, 3.9, 0.2], hull: true, lineW: 2.4, parent: tr });
  }

  // HIGH SCHOOL 2-story building facade (behind at z = -12)
  const school = new THREE.Group();
  school.position.set(0, 0, -12.5);
  root.add(school);
  ink.part(new THREE.BoxGeometry(18, 7.6, 4), bldgMat, { pos: [0, 3.8, -2], edges: true, lineW: 2.6, parent: school });
  ink.part(new THREE.BoxGeometry(18.4, 0.55, 4.3), trunkMat, { pos: [0, 7.7, -2], edges: true, lineW: 2.4, parent: school });
  // Canopy & sign
  ink.part(new THREE.BoxGeometry(5.2, 0.34, 2.2), trunkMat, { pos: [0, 3.1, 0.9], edges: true, lineW: 2.3, parent: school });
  const sign = ink.makeCanvasDecal(3.4, 0.65, (g, w, h) => {
    g.fillStyle = "#e4e7ee";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#161a24";
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#1a2030";
    g.font = `900 ${Math.round(h * 0.62)}px system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("HIGH SCHOOL", w / 2, h / 2 + 2);
  });
  sign.position.set(0, 3.60, 0.08);
  school.add(sign);
  // Windows
  for (const wx of [-6.0, -2.5, 2.5, 6.0]) {
    for (const wy of [1.8, 5.2]) {
      if (wy < 3 && Math.abs(wx) < 3) continue;
      ink.part(new THREE.BoxGeometry(1.8, 1.5, 0.12), winMat, { pos: [wx, wy, 0.04], edges: true, lineW: 2.2, parent: school });
    }
  }
  // Entrance double doors
  ink.part(new THREE.BoxGeometry(2.4, 2.7, 0.14), ink.makePaintedMat("metal", "#455a82", { seed: 90 }), {
    pos: [0, 1.35, 0.06],
    edges: true,
    lineW: 2.4,
    parent: school,
  });

  function update(t) {
    const flash = Math.sin(t * 9) > 0;
    for (const cl of cruiserLights) {
      cl.rMat.color.setHex(flash ? 0xff283e : 0x3b1218);
      cl.bMat.color.setHex(!flash ? 0x2266ff : 0x121d3b);
    }
  }

  return { root, update };
}

// --- MULTI-GENRE READY SCENE PRESETS (Built on roomBuilder) ---

/**
 * Late-Night Convenience Store / Cafe / Diner (great for mystery, comedy, night-shift horror, slice-of-life).
 * Includes: Painted checkout counter, glowing register, drink coolers, snack aisles, glass storefront + neon OPEN sign.
 */
export function buildStore(ink, opts = {}) {
  const scene = buildCustomScene(ink, {
    colliders: opts.colliders || null,
    width: 8.2,
    height: 3.3,
    depth: 9.2,
    wallKind: "plaster",
    wallColor: opts.wallColor || "#cdd2cc",
    floorKind: "tile",
    floorColor: opts.floorColor || "#949ca8",
    floorGrout: "#727b8a",
    ceilingLights: 6,
    lightColor: 0xf4f9ff,
    seed: 610,
    doors: [
      { wall: "front", offset: 2.3, color: "#445a7d", glass: true, glassColor: 0x162442, sign: opts.doorSign || "EXIT" },
    ],
    windows: [
      { wall: "front", offset: -1.1, w: 4.2, h: 2.0, y: 1.55, glassColor: opts.nightGlass || 0x111a34, blinds: false },
    ],
    props: [
      // Checkout counter (front-left)
      { type: "counter", pos: [-1.8, 0, 1.5], w: 2.8, d: 0.78, h: 0.96, color: opts.counterColor || "#3c586e" },
      { type: "register", pos: [-1.4, 0.96, 1.48], rot: [0, Math.PI, 0], screenColor: 0x4ee8a2 },
      // Glowing beverage coolers along back wall
      { type: "cooler", pos: [-2.4, 0, -4.3], w: 1.9, h: 2.2, d: 0.56, glowColor: 0xd8f0ff },
      { type: "cooler", pos: [-0.3, 0, -4.3], w: 1.9, h: 2.2, d: 0.56, glowColor: 0xe6f6ff },
      // Snack aisle shelves along right & center
      { type: "shelf", pos: [3.7, 0, -1.6], rot: [0, -Math.PI / 2, 0], w: 2.2, h: 1.85, color: "#5e6a7c" },
      { type: "shelf", pos: [3.7, 0, 1.2], rot: [0, -Math.PI / 2, 0], w: 2.2, h: 1.85, color: "#5e6a7c" },
      { type: "shelf", pos: [1.1, 0, -1.3], rot: [0, Math.PI / 2, 0], w: 2.0, h: 1.45, color: "#687488" },
      // Neon OPEN sign mounted inside front glass window
      {
        type: "sign",
        pos: [-1.2, 2.22, -4.48],
        w: 1.25,
        h: 0.52,
        neon: true,
        text: opts.neonText || "OPEN 24/7",
        sub: opts.neonSub || "NIGHT MART",
        fg: opts.neonColor || "#ff4d84",
        lightIntensity: 3.2,
      },
      // Behind-counter left-wall coffee/promo menu poster (adds high-contrast focal depth behind clerk!)
      {
        type: "poster",
        pos: [-4.04, 1.82, 2.05],
        rot: [0, Math.PI / 2, 0],
        w: 1.45,
        h: 0.92,
        bg: "#f5efe0",
        fg: "#182132",
        subColor: "#b82e3c",
        text: opts.wallSignTitle || "NIGHT SHIFT",
        sub: opts.wallSignSub || "HOT COFFEE · SNACKS · 24H",
      },
    ],
  });
  return scene;
}

/**
 * Cozy or Creepy Bedroom / Studio Apartment (great for personal stories, comedy, sci-fi, late-night mystery).
 * Includes: Painted wallpaper walls, wood floor, bed, desk + glowing monitor, warm bedside lamp, window blinds, hallway door.
 */
export function buildApartment(ink, opts = {}) {
  const scene = buildCustomScene(ink, {
    colliders: opts.colliders || null,
    width: 6.4,
    height: 3.0,
    depth: 6.8,
    wallKind: opts.wallKind || "wallpaper",
    wallColor: opts.wallColor || "#cfc5b4",
    floorKind: "wood",
    floorColor: opts.floorColor || "#9c744c",
    ceilingLights: 1,
    lightColor: 0xffe8c2,
    seed: 720,
    doors: [
      { wall: "front", offset: 1.5, color: "#7d5b42", kind: "wood", glass: false, sign: opts.doorSign || "" },
    ],
    windows: [
      { wall: "right", offset: -0.4, w: 2.1, h: 1.4, y: 1.68, glassColor: opts.nightGlass || 0x162246, blinds: true },
    ],
    props: [
      { type: "bed", pos: [-1.85, 0, -1.85], color: opts.blanketColor || "#466da6" },
      { type: "desk", pos: [0.0, 0, 1.9], w: 1.5, d: 0.72, color: "#b58450" },
      {
        type: "monitor",
        pos: [0.0, 0.78, 1.72],
        rot: [0, Math.PI, 0],
        screenText: opts.screenText || "02:14 AM",
        screenSub: opts.screenSub || "1 UNREAD MESSAGE",
      },
      { type: "chair", pos: [0.0, 0, 1.15], color: "#3d4658" },
      { type: "lamp", pos: [-2.75, 0, -0.45], floorLamp: true, glow: 0xffc470, lightIntensity: 4.0 },
      { type: "shelf", pos: [-2.9, 0, 1.4], rot: [0, Math.PI / 2, 0], w: 1.6, h: 1.75, color: "#7d5838" },
      { type: "plant", pos: [2.5, 0, -2.5] },
      { type: "poster", pos: [-1.6, 1.85, -3.35], w: 1.0, h: 0.72, text: opts.posterText || "STAY CALM", sub: opts.posterSub || "" },
    ],
  });
  return scene;
}

/**
 * Claustrophobic Metallic Elevator / Airlock (great for thrillers, sci-fi, awkward comedy).
 * Includes: Painted brushed steel walls, animated sliding double doors, floor indicator display, glowing button panel, handrail.
 */
export function buildElevator(ink, opts = {}) {
  const scene = buildCustomScene(ink, {
    colliders: opts.colliders || null,
    width: 2.7,
    height: 2.75,
    depth: 2.7,
    wallKind: "metal",
    wallColor: opts.wallColor || "#7c8799",
    ceilingKind: "metal",
    ceilingColor: "#636d7d",
    floorKind: "tile",
    floorColor: "#5b6373",
    ceilingLights: 1,
    lightColor: 0xeef5ff,
    seed: 830,
    props: [
      { type: "sign", pos: [0, 2.38, -1.30], w: 0.72, h: 0.28, neon: true, text: opts.floorText || "FLOOR 13", fg: "#ff5c5c", lightIntensity: 1.5 },
    ],
  });
  const doorMat = ink.makePaintedMat("metal", "#5a667a", { seed: 835 });
  const leftDoor = ink.part(new THREE.BoxGeometry(0.95, 2.22, 0.06), doorMat, { pos: [-0.48, 1.11, -1.29], edges: true, lineW: 2.4, parent: scene.root });
  const rightDoor = ink.part(new THREE.BoxGeometry(0.95, 2.22, 0.06), doorMat, { pos: [0.48, 1.11, -1.29], edges: true, lineW: 2.4, parent: scene.root });
  // Handrails
  const railMat = ink.makePaintedMat("metal", "#b8c2d2", { seed: 836 });
  for (const sx of [-1.25, 1.25]) {
    ink.part(new THREE.CylinderGeometry(0.028, 0.028, 2.2, 12), railMat, {
      pos: [sx, 0.96, 0],
      rot: [Math.PI / 2, 0, 0],
      hull: true,
      lineW: 1.8,
      parent: scene.root,
    });
  }
  // Glowing elevator floor buttons panel on front-right wall
  const btnPanel = addPaintedProp(ink, scene.root, {
    type: "sign",
    pos: [1.08, 1.28, -1.29],
    w: 0.28,
    h: 0.62,
    neon: true,
    bg: "#1b212e",
    fg: "#ffd25c",
    text: "13",
    sub: "STOP",
    lightIntensity: 0.8,
  });
  void btnPanel;
  scene.setElevatorDoors = (openAmt) => {
    const o = Math.max(0, Math.min(1, openAmt)) * 0.72;
    leftDoor.position.x = -0.48 - o;
    rightDoor.position.x = 0.48 + o;
  };
  return scene;
}
