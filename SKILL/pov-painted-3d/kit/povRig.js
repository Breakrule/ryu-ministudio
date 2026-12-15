// First-Person POV Camera Rig, 6-Layer Human Physics & Foreground POV Hands/Props
// Includes: Continuous keyframed one-take head motion with overshoot, breathing, tremor,
// crouch-walk/run gait, reactive sound-jolts, POV desk writing arms, 5-finger 3D phone grip
// with LIVE dynamic CanvasTexture UI (chat / incoming call / audio call / video call / dead),
// and prop-grabbing hand (police radio).
import * as THREE from "three";

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function easeOutBack(x, s = 0.45) {
  const t = Math.max(0, Math.min(1, x));
  const inv = t - 1;
  return 1 + (s + 1) * inv * inv * inv + s * inv * inv;
}

/**
 * Evaluates a continuous camera keyframe track:
 * Each key: { t, pos:[x,y,z], yaw, pitch, roll?, fov?, ease?:'smooth'|'whip'|'linear' }
 */
export function evaluatePovTrack(keys, t) {
  if (!keys || keys.length === 0) {
    return { pos: [0, 1.12, 0], yaw: 0, pitch: 0, roll: 0, fov: 74 };
  }
  if (t <= keys[0].t) {
    const k = keys[0];
    return { pos: [...k.pos], yaw: k.yaw, pitch: k.pitch, roll: k.roll || 0, fov: k.fov || 74 };
  }
  const last = keys[keys.length - 1];
  if (t >= last.t) {
    return { pos: [...last.pos], yaw: last.yaw, pitch: last.pitch, roll: last.roll || 0, fov: last.fov || 74 };
  }
  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i].t && t <= keys[i + 1].t) {
      idx = i;
      break;
    }
  }
  const a = keys[idx];
  const b = keys[idx + 1];
  const raw = (t - a.t) / Math.max(1e-5, b.t - a.t);
  let k = raw;
  if (b.ease === "whip") {
    // Fast human reactive head-snap with tiny natural overshoot settle
    k = easeOutBack(Math.pow(raw, 0.72), 0.38);
  } else if (b.ease !== "linear") {
    k = raw * raw * (3 - 2 * raw);
  }
  const lerp = (u, v) => u + (v - u) * k;
  return {
    pos: [lerp(a.pos[0], b.pos[0]), lerp(a.pos[1], b.pos[1]), lerp(a.pos[2], b.pos[2])],
    yaw: lerp(a.yaw, b.yaw),
    pitch: lerp(a.pitch, b.pitch),
    roll: lerp(a.roll || 0, b.roll || 0),
    fov: lerp(a.fov || 74, b.fov || 74),
  };
}

/**
 * Renders live dark-mode messaging / call / video-call screens onto the 3D phone display.
 */
function createPhoneScreenCanvas() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  let lastDrawKey = "";
  function draw(state = {}) {
    const {
      mode = "chat", // 'chat' | 'incoming' | 'audio_call' | 'video_call' | 'off'
      contact = "Zoe",
      avatarLetter = "Z",
      avatarColor = "#e86c9a",
      clock = "10:46",
      battery = 62,
      messages = [], // [{ from:'them'|'me'|'urgent', text:'...' }]
      typing = false,
      draftText = "",
      callTimer = "0:05",
      lowBatteryModal = false,
      t = 0,
    } = state;

    const animTick = mode === "incoming" || mode === "audio_call" || (mode === "chat" && typing) ? Math.floor(t * 10) : 0;
    const drawKey = JSON.stringify([
      mode,
      contact,
      avatarLetter,
      avatarColor,
      clock,
      battery,
      messages,
      typing,
      draftText,
      callTimer,
      lowBatteryModal,
      animTick,
    ]);
    if (drawKey === lastDrawKey) return;
    lastDrawKey = drawKey;

    ctx.fillStyle = "#080b10";
    ctx.fillRect(0, 0, 512, 1024);
    if (mode === "off") {
      // Subtle glossy screen reflection stripe on dead phone
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      ctx.beginPath();
      ctx.moveTo(0, 620);
      ctx.lineTo(512, 240);
      ctx.lineTo(512, 360);
      ctx.lineTo(0, 740);
      ctx.closePath();
      ctx.fill();
      tex.needsUpdate = true;
      return;
    }

    // Status bar
    ctx.fillStyle = "#e6ebf5";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText(clock, 28, 42);
    // Battery icon top-right
    const low = battery <= 15;
    ctx.fillStyle = low ? "#ff4254" : "#d8e0ee";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${battery}%`, 438, 41);
    ctx.strokeStyle = low ? "#ff4254" : "#d8e0ee";
    ctx.lineWidth = 3;
    ctx.strokeRect(448, 22, 38, 20);
    ctx.fillRect(451, 25, Math.max(4, Math.round(32 * (battery / 100))), 14);
    ctx.textAlign = "left";

    if (mode === "chat") {
      // Top chat header
      ctx.fillStyle = "#101520";
      ctx.fillRect(0, 58, 512, 92);
      ctx.fillStyle = "#5aa4ff";
      ctx.font = "800 34px system-ui, sans-serif";
      ctx.fillText("‹", 24, 114);
      ctx.fillStyle = avatarColor;
      ctx.beginPath();
      ctx.arc(92, 104, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0c0f16";
      ctx.font = "800 28px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(avatarLetter, 92, 114);
      ctx.textAlign = "left";
      ctx.fillStyle = "#f2f5fc";
      ctx.font = "700 26px system-ui, sans-serif";
      ctx.fillText(contact, 136, 100);
      ctx.fillStyle = "#7a8599";
      ctx.font = "500 18px system-ui, sans-serif";
      ctx.fillText("Active now", 136, 126);

      // Message bubbles
      let y = 210;
      const wrapLines = (txt, maxW) => {
        ctx.font = "600 24px system-ui, sans-serif";
        const words = txt.split(" ");
        const lines = [];
        let cur = "";
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (ctx.measureText(test).width > maxW && cur) {
            lines.push(cur);
            cur = w;
          } else cur = test;
        }
        if (cur) lines.push(cur);
        return lines;
      };

      for (const msg of messages) {
        const lines = wrapLines(msg.text, 310);
        const bw = Math.min(350, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40);
        const bh = lines.length * 32 + 26;
        const isMe = msg.from === "me";
        const isUrgent = msg.from === "urgent";
        const bx = isMe ? 486 - bw : 26;
        ctx.fillStyle = isMe ? "#2474eb" : isUrgent ? "#5c1d28" : "#222938";
        ctx.beginPath();
        ctx.roundRect(bx, y, bw, bh, 22);
        ctx.fill();
        ctx.fillStyle = isUrgent ? "#ff8896" : "#f4f7fc";
        ctx.font = isUrgent ? "800 26px system-ui, sans-serif" : "600 24px system-ui, sans-serif";
        lines.forEach((line, i) => ctx.fillText(line, bx + 20, y + 36 + i * 32));
        y += bh + 18;
      }

      if (typing) {
        ctx.fillStyle = "#222938";
        ctx.beginPath();
        ctx.roundRect(26, y, 92, 46, 20);
        ctx.fill();
        for (let i = 0; i < 3; i++) {
          const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - i * 1.1));
          ctx.fillStyle = `rgba(210,220,238,${a})`;
          ctx.beginPath();
          ctx.arc(52 + i * 20, y + 23, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bottom message input bar
      ctx.fillStyle = "#141a26";
      ctx.beginPath();
      ctx.roundRect(22, 920, 404, 64, 32);
      ctx.fill();
      ctx.fillStyle = draftText ? "#f2f6ff" : "#5e687a";
      ctx.font = "500 22px system-ui, sans-serif";
      ctx.fillText(draftText || "Message", 44, 960);
      ctx.fillStyle = draftText ? "#2474eb" : "#252d3d";
      ctx.beginPath();
      ctx.arc(462, 952, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("↑", 462, 961);
      ctx.textAlign = "left";
    } else if (mode === "incoming" || mode === "audio_call") {
      // Avatar with pulsing radar rings
      for (let r = 0; r < 3; r++) {
        const rad = 82 + ((t * 55 + r * 32) % 95);
        const a = Math.max(0, 1 - (rad - 82) / 95) * 0.45;
        ctx.strokeStyle = `rgba(232,108,154,${a})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(256, 300, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = avatarColor;
      ctx.beginPath();
      ctx.arc(256, 300, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b0e16";
      ctx.font = "800 68px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(avatarLetter, 256, 324);

      ctx.fillStyle = "#f2f6ff";
      ctx.font = "700 42px system-ui, sans-serif";
      ctx.fillText(contact, 256, 434);
      ctx.fillStyle = "#8a95ab";
      ctx.font = "600 24px system-ui, sans-serif";
      ctx.fillText(mode === "incoming" ? "Incoming call..." : callTimer, 256, 476);

      if (mode === "audio_call") {
        // Animated live audio waveform bars
        for (let i = 0; i < 19; i++) {
          const wave = 8 + Math.abs(Math.sin(t * 9.5 + i * 0.65)) * 46 * (1 - Math.abs(i - 9) / 11);
          ctx.fillStyle = "#e878a2";
          ctx.beginPath();
          ctx.roundRect(102 + i * 17, 560 - wave / 2, 9, wave, 4);
          ctx.fill();
        }
      }

      // Action circles at bottom
      const leftColor = mode === "incoming" ? "#d9303e" : "#252d3e";
      const rightColor = mode === "incoming" ? "#2ecc5e" : "#d9303e";
      ctx.fillStyle = leftColor;
      ctx.beginPath();
      ctx.arc(154, 830, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rightColor;
      ctx.beginPath();
      ctx.arc(358, 830, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.fillText(mode === "incoming" ? "Decline" : "Speaker", 154, 912);
      ctx.fillText(mode === "incoming" ? "Accept" : "End", 358, 912);
      ctx.textAlign = "left";
    } else if (mode === "video_call") {
      // Stylized hallway video feed showing distant Entity standing outside door!
      ctx.fillStyle = "#c9d2db";
      ctx.fillRect(0, 0, 512, 1024);
      ctx.fillStyle = "#95a2b8";
      ctx.beginPath();
      ctx.moveTo(0, 1024);
      ctx.lineTo(150, 620);
      ctx.lineTo(362, 620);
      ctx.lineTo(512, 1024);
      ctx.closePath();
      ctx.fill();
      // Hallway walls + door
      ctx.fillStyle = "#4d6188";
      ctx.fillRect(340, 290, 120, 420);
      ctx.fillStyle = "#08090e";
      // Shadow Entity silhouette standing by door
      ctx.beginPath();
      ctx.arc(348, 412, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(306, 456, 84, 210);
      // Glowing blind eyes on video call
      ctx.fillStyle = "#eef4ff";
      ctx.beginPath();
      ctx.arc(334, 410, 10, 0, Math.PI * 2);
      ctx.arc(362, 410, 10, 0, Math.PI * 2);
      ctx.fill();

      if (lowBatteryModal) {
        ctx.fillStyle = "rgba(14,17,24,0.92)";
        ctx.strokeStyle = "#ff4655";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(66, 390, 380, 210, 24);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 38px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Low Battery", 256, 496);
        ctx.fillStyle = "#ff6876";
        ctx.font = "700 28px system-ui, sans-serif";
        ctx.fillText("1% remaining", 256, 548);
        ctx.textAlign = "left";
      }
    }

    tex.needsUpdate = true;
  }

  return { tex, draw };
}

export function createPovRig(engine, opts = {}) {
  const { camera, ink } = engine;
  const { sleeveColor = "#68707d", skinColor = "#e5bc96", lineW = 2.6 } = opts;

  const rig = new THREE.Group();
  camera.add(rig);

  const sleeveMat = ink.makePaintedMat("fabric", sleeveColor, { seed: 401 });
  const skinMat = ink.makePaintedMat("skin", skinColor, { seed: 402 });
  const pencilMat = ink.makePaintedMat("wood", "#f0c23a", { seed: 403 });
  const phoneBodyMat = new THREE.MeshLambertMaterial({ color: 0x12151c });

  // --- 1. DESK WRITING ARMS (Left steadies paper, Right holds #2 pencil) ---
  const deskArms = new THREE.Group();
  rig.add(deskArms);

  // Helper connecting a cylindrical cuffed sleeve cleanly from shoulder corner to wrist point
  function makeArmTube(fromPt, toPt, parent) {
    const a = new THREE.Vector3(...fromPt);
    const b = new THREE.Vector3(...toPt);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const mesh = ink.part(new THREE.CylinderGeometry(0.056, 0.068, len, 16), sleeveMat, {
      pos: [mid.x, mid.y, mid.z],
      hull: true,
      lineW,
      parent,
    });
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }

  // Left arm + rounded mitt hand
  makeArmTube([-0.34, -0.44, -0.22], [-0.15, -0.235, -0.57], deskArms);
  ink.part(new THREE.SphereGeometry(0.066, 16, 12), skinMat, {
    pos: [-0.145, -0.232, -0.59],
    scale: [1.05, 0.72, 1.05],
    hull: true,
    lineW,
    parent: deskArms,
  });

  // Right arm + writing hand + yellow pencil
  const rArmGrp = new THREE.Group();
  deskArms.add(rArmGrp);
  makeArmTube([0.34, -0.44, -0.22], [0.15, -0.235, -0.565], rArmGrp);
  ink.part(new THREE.SphereGeometry(0.066, 16, 12), skinMat, {
    pos: [0.145, -0.232, -0.585],
    scale: [1.05, 0.72, 1.05],
    hull: true,
    lineW,
    parent: rArmGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.0085, 0.0085, 0.19, 8), pencilMat, {
    pos: [0.095, -0.228, -0.62],
    rot: [1.05, 0.25, 0.62],
    hull: true,
    lineW: lineW * 0.65,
    parent: rArmGrp,
  });

  // --- 2. 3D SMARTPHONE + 5-FINGER HAND GRIP ---
  const phoneGrp = new THREE.Group();
  phoneGrp.position.set(0.0, -0.52, -0.34);
  rig.add(phoneGrp);

  const screen = createPhoneScreenCanvas();
  const screenMat = new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false });

  // Phone body slab
  ink.part(new THREE.BoxGeometry(0.118, 0.228, 0.011), phoneBodyMat, {
    edges: true,
    lineW: lineW * 0.85,
    parent: phoneGrp,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.106, 0.212), screenMat);
  screenMesh.position.set(0, 0, 0.0062);
  phoneGrp.add(screenMesh);

  // Left elongated thumb capsule gripping left bezel
  ink.part(new THREE.SphereGeometry(0.024, 16, 12), skinMat, {
    pos: [-0.062, -0.048, 0.012],
    rot: [0, 0, -0.22],
    scale: [0.85, 2.05, 0.75],
    hull: true,
    lineW,
    parent: phoneGrp,
  });
  // 4 stacked rounded right finger capsules gripping right bezel
  for (let i = 0; i < 4; i++) {
    ink.part(new THREE.SphereGeometry(0.018, 14, 10), skinMat, {
      pos: [0.062, 0.020 - i * 0.036, 0.014],
      rot: [0, 0, 0.08],
      scale: [1.28, 0.86, 0.78],
      hull: true,
      lineW,
      parent: phoneGrp,
    });
  }
  // Wrist/sleeve peeking beneath phone
  ink.part(new THREE.BoxGeometry(0.11, 0.18, 0.07), sleeveMat, {
    pos: [0.02, -0.20, -0.02],
    rot: [0.15, 0, -0.18],
    edges: true,
    lineW,
    parent: phoneGrp,
  });

  // --- 3. PROP GRAB HAND (Police Radio Toss) ---
  const radioHandGrp = new THREE.Group();
  radioHandGrp.position.set(0.14, -0.45, -0.34);
  radioHandGrp.visible = false;
  rig.add(radioHandGrp);

  const radioBodyMat = new THREE.MeshLambertMaterial({ color: 0x161922 });
  ink.part(new THREE.BoxGeometry(0.062, 0.115, 0.032), radioBodyMat, {
    rot: [0.2, -0.3, 0.6],
    edges: true,
    lineW: lineW * 0.85,
    parent: radioHandGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.006, 0.008, 0.14, 8), radioBodyMat, {
    pos: [-0.055, 0.055, 0],
    rot: [0, 0, 0.6],
    parent: radioHandGrp,
  });
  ink.part(new THREE.SphereGeometry(0.044, 16, 12), skinMat, {
    pos: [0.02, -0.045, 0.01],
    scale: [1.15, 0.95, 0.95],
    hull: true,
    lineW,
    parent: radioHandGrp,
  });

  // --- 4. POV FLASHLIGHT (Sweeping real SpotLight attached to right hand!) ---
  const flashGrp = new THREE.Group();
  flashGrp.position.set(0.18, -0.22, -0.34);
  flashGrp.visible = false;
  rig.add(flashGrp);

  const flMat = ink.makePaintedMat("metal", "#2c3342", { seed: 410 });
  ink.part(new THREE.CylinderGeometry(0.024, 0.020, 0.22, 14), flMat, {
    rot: [Math.PI / 2, 0, 0],
    hull: true,
    lineW: lineW * 0.85,
    parent: flashGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.036, 0.024, 0.06, 14), flMat, {
    pos: [0, 0, -0.13],
    rot: [Math.PI / 2, 0, 0],
    hull: true,
    lineW: lineW * 0.85,
    parent: flashGrp,
  });
  const flLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.032, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff8de, toneMapped: false })
  );
  flLens.position.set(0, 0, -0.162);
  flLens.rotation.y = Math.PI;
  flashGrp.add(flLens);
  ink.part(new THREE.SphereGeometry(0.042, 14, 10), skinMat, {
    pos: [0.01, -0.02, 0.02],
    scale: [1.1, 0.9, 1.0],
    hull: true,
    lineW,
    parent: flashGrp,
  });
  const flashSpot = new THREE.SpotLight(0xfff5dc, 0, 16, Math.PI * 0.24, 0.65, 1.2);
  flashSpot.position.set(0, 0, -0.17);
  flashSpot.target.position.set(-0.18, 0.04, -5.0);
  flashGrp.add(flashSpot);
  flashGrp.add(flashSpot.target);

  // --- 5. POV HANDHELD NOTE / LETTER / KEYCARD ---
  const noteGrp = new THREE.Group();
  noteGrp.position.set(0.0, -0.45, -0.32);
  noteGrp.visible = false;
  rig.add(noteGrp);

  const noteCanvas = document.createElement("canvas");
  noteCanvas.width = 512;
  noteCanvas.height = 640;
  const noteCtx = noteCanvas.getContext("2d");
  const noteTex = new THREE.CanvasTexture(noteCanvas);
  noteTex.colorSpace = THREE.SRGBColorSpace;
  const noteMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.165, 0.205),
    new THREE.MeshLambertMaterial({ map: noteTex, emissive: new THREE.Color(0xfff8e6), emissiveMap: noteTex, emissiveIntensity: 0.18 })
  );
  ink.addEdges(noteMesh, { lineW: 2.2 });
  noteGrp.add(noteMesh);
  ink.part(new THREE.SphereGeometry(0.024, 14, 10), skinMat, {
    pos: [-0.082, -0.03, 0.012],
    scale: [0.85, 1.85, 0.75],
    hull: true,
    lineW,
    parent: noteGrp,
  });
  ink.part(new THREE.SphereGeometry(0.024, 14, 10), skinMat, {
    pos: [0.082, -0.03, 0.012],
    scale: [0.85, 1.85, 0.75],
    hull: true,
    lineW,
    parent: noteGrp,
  });

  let lastNoteKey = "";
  function drawNote(cfg = {}) {
    const key = JSON.stringify(cfg);
    if (key === lastNoteKey) return;
    lastNoteKey = key;
    noteCtx.fillStyle = cfg.bg || "#f7f3e4";
    noteCtx.fillRect(0, 0, 512, 640);
    noteCtx.strokeStyle = "#161a24";
    noteCtx.lineWidth = 10;
    noteCtx.strokeRect(8, 8, 496, 624);
    noteCtx.fillStyle = cfg.titleColor || "#b82834";
    noteCtx.font = "900 42px system-ui, sans-serif";
    noteCtx.fillText(cfg.title || "SHIFT RULES", 36, 86);
    noteCtx.fillStyle = "#1a1f2b";
    noteCtx.font = "700 32px system-ui, sans-serif";
    const lines = String(cfg.body || "1. Lock the back door.\n2. Don't answer knocks\n   after 2:00 AM.").split("\n");
    lines.forEach((ln, i) => noteCtx.fillText(ln, 36, 165 + i * 54));
    noteTex.needsUpdate = true;
  }

  // --- 6. POV COFFEE CUP / DRINK (Comedy, Cafe, Office, Everyday POV) ---
  const cupGrp = new THREE.Group();
  cupGrp.position.set(0.18, -0.32, -0.36);
  cupGrp.visible = false;
  rig.add(cupGrp);
  ink.part(new THREE.CylinderGeometry(0.044, 0.034, 0.13, 16), ink.makePaintedMat("paper", "#f2eee6", { seed: 412 }), {
    hull: true,
    lineW,
    parent: cupGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 16), ink.makePaintedMat("metal", "#2a2f3a", { seed: 413 }), {
    pos: [0, 0.072, 0],
    hull: true,
    lineW: lineW * 0.85,
    parent: cupGrp,
  });
  ink.part(new THREE.CylinderGeometry(0.042, 0.039, 0.045, 16), ink.makePaintedMat("wood", "#b87c4c", { seed: 414 }), {
    pos: [0, 0.0, 0],
    parent: cupGrp,
  });
  ink.part(new THREE.SphereGeometry(0.044, 14, 10), skinMat, {
    pos: [0.035, -0.015, 0.015],
    hull: true,
    lineW,
    parent: cupGrp,
  });

  const _phoneWorldPos = new THREE.Vector3();

  /**
   * Updates camera transform with 6-layer human POV physics + foreground POV hands/phone.
   */
  function update(t, opts = {}) {
    const {
      track = null,
      pos = null,
      yaw = null,
      pitch = null,
      roll = null,
      fov = null,
      stress = 0.15, // 0 calm .. 1 panic
      gait = "none", // 'none' | 'crouchWalk' | 'run'
      jolts = [], // [{ t, strength }]
      deskHands = 0, // 0 hidden .. 1 visible
      phoneRaise = 0, // 0 hidden, 0.25 lap peek, 1.0 reading up
      phoneScreen = null,
      radioHold = 0, // 0..1
      flashlight = 0, // 0..1 raise + active SpotLight beam!
      noteRaise = 0, // 0..1 raise readable note/letter
      noteCard = null, // { title, body, bg, titleColor }
      cupHold = 0, // 0..1 hold coffee/drink cup
      lighting = null,
    } = opts;

    const base = track ? evaluatePovTrack(track, t) : { pos: [0, 1.12, 0], yaw: 0, pitch: 0, roll: 0, fov: 74 };
    const px = pos ? pos[0] : base.pos[0];
    const py = pos ? pos[1] : base.pos[1];
    const pz = pos ? pos[2] : base.pos[2];
    const cyaw = yaw ?? base.yaw;
    const cpitch = pitch ?? base.pitch;
    const croll = roll ?? base.roll;
    const cfov = fov ?? base.fov;

    // Layer 3: Breathing cycle
    const bFreq = 0.34 + stress * 0.85;
    const bAmp = 0.006 + stress * 0.009;
    const breathY = Math.sin(t * Math.PI * 2 * bFreq) * bAmp;
    const breathPitch = Math.sin(t * Math.PI * 2 * bFreq - 0.5) * (0.004 + stress * 0.008);

    // Layer 4: Deterministic multi-freq neck/handheld micro-tremor
    const tAmp = 0.004 + stress * 0.018;
    const tremYaw = (Math.sin(t * 2.7) * 0.6 + Math.sin(t * 7.3) * 0.4) * tAmp;
    const tremPitch = (Math.cos(t * 3.1) * 0.6 + Math.sin(t * 8.9) * 0.4) * tAmp;
    const tremRoll = Math.sin(t * 2.1 + 1.3) * tAmp * 0.7;

    // Layer 5: Locomotion gait bob & shoulder roll
    let gaitY = 0;
    let gaitX = 0;
    let gaitRoll = 0;
    if (gait === "crouchWalk") {
      const f = t * Math.PI * 2 * 1.75;
      gaitY = Math.abs(Math.sin(f)) * -0.028;
      gaitX = Math.cos(f) * 0.018;
      gaitRoll = Math.cos(f) * 0.048;
    } else if (gait === "run") {
      const f = t * Math.PI * 2 * 2.85;
      gaitY = Math.abs(Math.sin(f)) * -0.055;
      gaitX = Math.cos(f) * 0.032;
      gaitRoll = Math.cos(f) * 0.088;
    }

    // Layer 6: Reactive sound jolt impulses
    let joltPitch = 0;
    let joltRoll = 0;
    for (const j of jolts) {
      const dt = t - j.t;
      if (dt >= 0 && dt < 0.35) {
        const env = Math.exp(-dt * 12) * Math.sin(dt * 42) * (j.strength || 1.0);
        joltPitch += env * 0.045;
        joltRoll += env * 0.032;
      }
    }

    camera.position.set(px + gaitX, py + breathY + gaitY, pz);
    camera.rotation.set(cpitch + breathPitch + tremPitch + joltPitch, cyaw + tremYaw, croll + tremRoll + gaitRoll + joltRoll);

    if (Math.abs(camera.fov - cfov) > 0.01) {
      camera.fov = cfov;
      camera.updateProjectionMatrix();
    }

    // POV Desk writing hands
    deskArms.visible = deskHands > 0.01;
    if (deskArms.visible) {
      deskArms.position.y = (1 - deskHands) * -0.35;
      // Subtle pencil writing motion
      rArmGrp.position.x = Math.sin(t * 14.0) * 0.006;
      rArmGrp.position.y = Math.cos(t * 9.5) * 0.004;
    }

    // POV 3D Smartphone raise/lap peek
    phoneGrp.visible = phoneRaise > 0.01;
    if (phoneGrp.visible) {
      const eased = smoothstep(0, 1, phoneRaise);
      phoneGrp.position.set(
        (1 - eased) * 0.06 + Math.sin(t * 3.1) * 0.003 * (0.4 + stress),
        -0.46 + eased * 0.42 + breathY * 0.45,
        -0.31 + (1 - eased) * -0.06
      );
      phoneGrp.rotation.set(
        -0.06 + (1 - eased) * 0.45,
        (1 - eased) * -0.22,
        -0.04 + Math.sin(t * 2.3) * 0.015 * (0.4 + stress)
      );
      if (phoneScreen) {
        screen.draw({ ...phoneScreen, t });
      }
      if (lighting) {
        phoneGrp.updateMatrixWorld(true);
        _phoneWorldPos.set(0, 0, 0.09).applyMatrix4(phoneGrp.matrixWorld);
        const lit = phoneScreen && phoneScreen.mode !== "off" ? eased : 0;
        lighting.setPhoneLight(_phoneWorldPos, lit);
      }
    } else if (lighting) {
      lighting.setPhoneLight(null, 0);
    }

    // POV Prop-grab hand
    radioHandGrp.visible = radioHold > 0.01;
    if (radioHandGrp.visible) {
      const rEased = smoothstep(0, 1, radioHold);
      radioHandGrp.position.set(0.08, -0.44 + rEased * 0.34, -0.32);
      radioHandGrp.rotation.set(0.12, 0.1, Math.sin(t * 6) * 0.02);
    }

    // POV Flashlight beam + hand
    flashGrp.visible = flashlight > 0.01;
    if (flashGrp.visible) {
      const fe = smoothstep(0, 1, flashlight);
      flashGrp.position.set(0.17, -0.38 + fe * 0.17 + breathY * 0.4, -0.33);
      flashGrp.rotation.set(Math.sin(t * 2.1) * 0.02, Math.cos(t * 1.7) * 0.025, 0);
      flashSpot.intensity = fe * 8.5;
    } else {
      flashSpot.intensity = 0;
    }

    // POV Readable Note / Letter / Keycard
    noteGrp.visible = noteRaise > 0.01;
    if (noteGrp.visible) {
      const ne = smoothstep(0, 1, noteRaise);
      noteGrp.position.set(0.0, -0.46 + ne * 0.42 + breathY * 0.4, -0.31);
      noteGrp.rotation.set(-0.04, 0, Math.sin(t * 2.2) * 0.012);
      if (noteCard) drawNote(noteCard);
    }

    // POV Coffee Cup / Drink
    cupGrp.visible = cupHold > 0.01;
    if (cupGrp.visible) {
      const ce = smoothstep(0, 1, cupHold);
      cupGrp.position.set(0.16, -0.42 + ce * 0.20 + breathY * 0.4, -0.34);
      cupGrp.rotation.set(0.08, 0, -0.06 + Math.sin(t * 2.5) * 0.02);
    }
  }

  return { rig, phoneGrp, deskArms, radioHandGrp, flashGrp, noteGrp, cupGrp, update };
}
