/**
 * Mini Studio — Squishy Blob / Bean Expressive Character Rig (`blob_rig.js`)
 *
 * 100% offline procedural Canvas2D acting rig featuring:
 *   - Bottom-weighted plush mochi/bean silhouette with velvety #1A1E2E outline
 *   - Grounded contact shadow scaled inversely with hop height
 *   - Volume-conserving squash & stretch (sx * sy = 1) anchored at ground contact
 *   - 8 continuously blendable facial expression presets (zero 1-frame teleports)
 *   - Deterministic eye blinks + explicit comedic double-blink triggers
 *   - 2.5D gaze parallax (lookX, lookY)
 *   - words.json phoneme-aware lip-sync visemes
 *   - Animated stubby arms + 6 detailed hand-inked props
 *   - 5 anime comedic accents (sweat_drop, anger_vein, sparkle_eyes, dizzy_spiral, steam_puff)
 */
(function (global) {
  "use strict";

  const INK = "#1A1E2E";

  const PALETTES = {
    mint:     { fill: "#9AE6C9", shade: "#73CBA9", highlight: "#E8FFF6", cheek: "#FF8592", light: "#B8F2DC" },
    peach:    { fill: "#FFC0A2", shade: "#EB9B79", highlight: "#FFF1E8", cheek: "#FF6E82", light: "#FFD5BF" },
    lavender: { fill: "#C9B8FF", shade: "#A48FF0", highlight: "#F3EEFF", cheek: "#FF82A9", light: "#DDD2FF" },
    butter:   { fill: "#FFE48E", shade: "#ECC560", highlight: "#FFF9E0", cheek: "#FF8A7A", light: "#FFF0B8" },
    sky:      { fill: "#9ED6FF", shade: "#74B4EB", highlight: "#EBF7FF", cheek: "#FF8599", light: "#C2E6FF" },
    berry:    { fill: "#F9B5CC", shade: "#E08CA9", highlight: "#FFF0F5", cheek: "#FF688A", light: "#FFD1E1" },
    cream:    { fill: "#FFF4DF", shade: "#E7D5B8", highlight: "#FFFFFF", cheek: "#FF8E8E", light: "#FFFBF2" },
  };

  // All 8 moods are pure numeric vectors so any mood -> mood blend is silky smooth!
  const MOODS = {
    deadpan: {
      eyeScaleX: 1.00, eyeScaleY: 0.96, whiteEye: 0.0, pupilScale: 1.0,
      topLid: 0.44, lidTilt: 0.0, happyArc: 0.0, asymSquint: 0.0, underEyeBag: 0.42,
      browY: -0.05, browTiltL: 0.0, browTiltR: 0.0, browArch: 0.0, browAlpha: 0.72,
      mouthCurve: 0.0, mouthOpen: 0.0, mouthWidth: 0.78, mouthWave: 0.0, mouthSmirk: 0.0, mouthO: 0.0,
      cheekAlpha: 0.30, melt: 0.0, jitter: 0.0,
    },
    happy: {
      eyeScaleX: 1.06, eyeScaleY: 1.12, whiteEye: 0.0, pupilScale: 1.0,
      topLid: 0.0, lidTilt: 0.0, happyArc: 0.65, asymSquint: 0.0, underEyeBag: 0.0,
      browY: -0.34, browTiltL: -0.10, browTiltR: 0.10, browArch: 0.35, browAlpha: 0.85,
      mouthCurve: 0.95, mouthOpen: 0.68, mouthWidth: 1.05, mouthWave: 0.0, mouthSmirk: 0.0, mouthO: 0.0,
      cheekAlpha: 0.58, melt: 0.0, jitter: 0.0,
    },
    panic: {
      eyeScaleX: 1.28, eyeScaleY: 1.32, whiteEye: 1.0, pupilScale: 0.34,
      topLid: 0.0, lidTilt: 0.0, happyArc: 0.0, asymSquint: 0.0, underEyeBag: 0.15,
      browY: -0.45, browTiltL: -0.46, browTiltR: 0.46, browArch: 0.15, browAlpha: 0.95,
      mouthCurve: -0.35, mouthOpen: 0.72, mouthWidth: 1.12, mouthWave: 1.0, mouthSmirk: 0.0, mouthO: 0.0,
      cheekAlpha: 0.24, melt: 0.0, jitter: 1.0,
    },
    suspicious: {
      eyeScaleX: 1.04, eyeScaleY: 0.78, whiteEye: 0.15, pupilScale: 0.78,
      topLid: 0.36, lidTilt: 0.10, happyArc: 0.0, asymSquint: 1.0, underEyeBag: 0.22,
      browY: -0.10, browTiltL: 0.28, browTiltR: -0.25, browArch: 0.25, browAlpha: 0.92,
      mouthCurve: -0.10, mouthOpen: 0.0, mouthWidth: 0.72, mouthWave: 0.0, mouthSmirk: 0.45, mouthO: 0.0,
      cheekAlpha: 0.28, melt: 0.0, jitter: 0.0,
    },
    sleepy: {
      eyeScaleX: 1.02, eyeScaleY: 0.86, whiteEye: 0.0, pupilScale: 0.92,
      topLid: 0.64, lidTilt: -0.14, happyArc: 0.0, asymSquint: 0.0, underEyeBag: 0.92,
      browY: 0.06, browTiltL: -0.24, browTiltR: 0.24, browArch: -0.10, browAlpha: 0.78,
      mouthCurve: -0.18, mouthOpen: 0.38, mouthWidth: 0.44, mouthWave: 0.0, mouthSmirk: 0.0, mouthO: 0.82,
      cheekAlpha: 0.32, melt: 0.14, jitter: 0.0,
    },
    smug: {
      eyeScaleX: 1.08, eyeScaleY: 0.94, whiteEye: 0.0, pupilScale: 0.96,
      topLid: 0.38, lidTilt: 0.16, happyArc: 0.0, asymSquint: 0.32, underEyeBag: 0.0,
      browY: -0.20, browTiltL: 0.22, browTiltR: -0.28, browArch: 0.42, browAlpha: 0.92,
      mouthCurve: 0.65, mouthOpen: 0.0, mouthWidth: 0.96, mouthWave: 0.0, mouthSmirk: 1.0, mouthO: 0.0,
      cheekAlpha: 0.50, melt: 0.0, jitter: 0.0,
    },
    shocked: {
      eyeScaleX: 1.34, eyeScaleY: 1.38, whiteEye: 0.95, pupilScale: 0.48,
      topLid: 0.0, lidTilt: 0.0, happyArc: 0.0, asymSquint: 0.0, underEyeBag: 0.0,
      browY: -0.58, browTiltL: -0.18, browTiltR: 0.18, browArch: 0.65, browAlpha: 0.95,
      mouthCurve: 0.0, mouthOpen: 0.92, mouthWidth: 0.56, mouthWave: 0.0, mouthSmirk: 0.0, mouthO: 1.0,
      cheekAlpha: 0.42, melt: 0.0, jitter: 0.35,
    },
    melting: {
      eyeScaleX: 1.05, eyeScaleY: 0.72, whiteEye: 0.0, pupilScale: 0.85,
      topLid: 0.56, lidTilt: -0.22, happyArc: 0.0, asymSquint: 0.18, underEyeBag: 1.0,
      browY: 0.14, browTiltL: -0.34, browTiltR: 0.34, browArch: -0.18, browAlpha: 0.82,
      mouthCurve: -0.45, mouthOpen: 0.18, mouthWidth: 0.92, mouthWave: 0.95, mouthSmirk: 0.0, mouthO: 0.0,
      cheekAlpha: 0.36, melt: 1.0, jitter: 0.0,
    },
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function resolvePalette(colorSpec) {
    if (typeof colorSpec === "string" && PALETTES[colorSpec]) {
      return PALETTES[colorSpec];
    }
    if (colorSpec && typeof colorSpec === "object" && colorSpec.fill) {
      return Object.assign({}, PALETTES.mint, colorSpec);
    }
    return PALETTES.mint;
  }

  function blendMood(moodA, moodB, u) {
    const a = MOODS[moodA] || MOODS.deadpan;
    const b = MOODS[moodB] || a;
    const k = clamp(u, 0, 1);
    const out = {};
    for (const key in a) {
      out[key] = a[key] + (b[key] - a[key]) * k;
    }
    return out;
  }

  /**
   * Deterministic blink curve (0 = open, 1 = fully shut).
   * Combines periodic natural blinks with explicit comedic `blinkAt` timestamps.
   */
  function computeBlink(t, seed, explicitBlinks) {
    let b = 0;
    // Periodic natural blink (~3.4s cadence, seeded per character)
    const period = 3.15 + ((seed * 1.37) % 1.1);
    const phase = (t + seed * 1.93) % period;
    const blinkDur = 0.135;
    if (phase < blinkDur) {
      b = Math.max(b, Math.sin((phase / blinkDur) * Math.PI));
    }
    // Explicit comedic blinks (e.g. deadpan double-blink right before punchline!)
    if (Array.isArray(explicitBlinks)) {
      for (let i = 0; i < explicitBlinks.length; i++) {
        const dt = t - explicitBlinks[i];
        if (dt >= 0 && dt <= 0.14) {
          b = Math.max(b, Math.sin((dt / 0.14) * Math.PI));
        }
      }
    }
    return clamp(b, 0, 1);
  }

  /**
   * Phoneme-aware lip-sync viseme from words.json or active speaking flag.
   */
  function computeViseme(words, t, speakerId, fallbackSpeaking) {
    if (Array.isArray(words) && words.length > 0) {
      for (let i = 0; i < words.length; i++) {
        const item = words[i];
        const s = Number(item.start != null ? item.start : item.t);
        const e = Number(item.end != null ? item.end : (s + 0.24));
        if (t >= s && t <= e) {
          if (item.speaker && speakerId && item.speaker !== speakerId) continue;
          const word = String(item.word || item.w || "").toUpperCase();
          const frac = clamp((t - s) / Math.max(0.05, e - s), 0, 1);
          const env = Math.sin(frac * Math.PI);
          const idx = Math.min(word.length - 1, Math.floor(frac * Math.max(1, word.length)));
          const ch = word[idx] || "A";
          if ("MBP".indexOf(ch) >= 0) {
            return { open: 0.05 * env, width: 0.85, round: 0.0, active: true };
          }
          if ("AOU".indexOf(ch) >= 0) {
            return { open: 0.82 * env, width: 0.68, round: 0.72, active: true };
          }
          if ("EIY".indexOf(ch) >= 0) {
            return { open: 0.56 * env, width: 1.12, round: 0.15, active: true };
          }
          return { open: 0.36 * env, width: 0.88, round: 0.25, active: true };
        }
      }
    }
    if (fallbackSpeaking) {
      // Smooth syllabic pulse when dialogue bubble is active without word-level timings
      const syll = Math.max(0, Math.sin(t * 21.0) * 0.55 + Math.sin(t * 13.7 + 0.8) * 0.45);
      return {
        open: clamp(syll * 0.76, 0.06, 0.78),
        width: 0.78 + 0.26 * Math.sin(t * 9.3),
        round: 0.42 + 0.35 * Math.cos(t * 11.2),
        active: true,
      };
    }
    return { open: 0, width: 0.85, round: 0, active: false };
  }

  /**
   * Traces a plush, softly bottom-weighted mochi/bean silhouette anchored at (0, 0).
   */
  function traceBeanPath(ctx, w, h, melt) {
    const hw = w * 0.5;
    const topW = hw * (0.86 - melt * 0.10);
    const botW = hw * (1.07 + melt * 0.24);
    const flatBase = hw * (0.58 + melt * 0.26);

    ctx.beginPath();
    ctx.moveTo(0, -h);
    // Top-right crown down to plush right cheek/hip
    ctx.bezierCurveTo(
      topW * 0.92, -h,
      botW * 1.03, -h * (0.64 - melt * 0.12),
      botW, -h * (0.28 - melt * 0.06)
    );
    // Right hip rounding smoothly into grounded bottom
    ctx.bezierCurveTo(
      botW * 0.98, -h * 0.04,
      flatBase, 0,
      0, 0
    );
    // Grounded bottom rounding into left hip
    ctx.bezierCurveTo(
      -flatBase, 0,
      -botW * 0.98, -h * 0.04,
      -botW, -h * (0.28 - melt * 0.06)
    );
    // Left hip back up to crown
    ctx.bezierCurveTo(
      -botW * 1.03, -h * (0.64 - melt * 0.12),
      -topW * 0.92, -h,
      0, -h
    );
    ctx.closePath();
  }

  /**
   * Optional cute minimalist crown accessory to distinguish duo characters by silhouette!
   */
  function drawAccessory(ctx, accessory, w, h, t, pal) {
    if (!accessory || accessory === "none") return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (accessory === "tuft") {
      // Playful bouncy comic hair-tuft / cowlick
      const sway = Math.sin(t * 4.4) * 5;
      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-14, -h + 4);
      ctx.quadraticCurveTo(-24 + sway * 0.6, -h - 32, 6 + sway, -h - 34);
      ctx.quadraticCurveTo(-2 + sway * 0.5, -h - 14, 16, -h + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (accessory === "sprout") {
      // Cute tiny twin-leaf sprout
      const sway = Math.sin(t * 3.8) * 6;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -h + 2);
      ctx.quadraticCurveTo(sway * 0.4, -h - 24, sway, -h - 36);
      ctx.stroke();

      ctx.fillStyle = "#8BE07B";
      // Left leaf
      ctx.beginPath();
      ctx.ellipse(sway - 16, -h - 36, 17, 9, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Right leaf
      ctx.beginPath();
      ctx.ellipse(sway + 15, -h - 39, 15, 8, 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (accessory === "sleep_cap") {
      // Cozy pastel nightcap flopping gently to one side
      const flop = Math.sin(t * 2.5) * 4;
      ctx.fillStyle = "#8BA8F8";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -h + 28);
      ctx.quadraticCurveTo(-w * 0.05, -h - 62, w * 0.42, -h - 22 + flop);
      ctx.quadraticCurveTo(w * 0.25, -h + 12, w * 0.34, -h + 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fluffy pom-pom
      ctx.fillStyle = "#FFF9EE";
      ctx.beginPath();
      ctx.arc(w * 0.45, -h - 16 + flop, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cap cuff band
      ctx.beginPath();
      ctx.roundRect(-w * 0.38, -h + 14, w * 0.76, 22, 11);
      ctx.fill();
      ctx.stroke();
    } else if (accessory === "halo_spark") {
      // Playful floating "chaotic brain" golden sparkle ring
      const bob = Math.sin(t * 4.2) * 5;
      ctx.strokeStyle = "#FFD24C";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, -h - 26 + bob, 44, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -h - 26 + bob, 48, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws one stubby plush arm from shoulder (sx, sy) to hand (hx, hy).
   */
  function drawArm(ctx, sx, sy, cx, cy, hx, hy, pal, width) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Outer dark ink stroke
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, hx, hy);
    ctx.stroke();

    // Inner plush pastel fill
    ctx.strokeStyle = pal.fill;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, hx, hy);
    ctx.stroke();

    // Subtle tiny highlight on mitten tip
    ctx.fillStyle = pal.highlight;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(hx - 2, hy - 3, width * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws 6 crisp hand-inked props anchored cleanly to the character's hand/body.
   */
  function drawProp(ctx, propName, x, y, t, facing, opts) {
    if (!propName || propName === "none") return;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (propName === "glowing_phone") {
      const tilt = facing >= 0 ? -0.18 : 0.18;
      ctx.rotate(tilt);

      // Soft screen glow halo radiating toward the bean's face
      const glow = ctx.createRadialGradient(0, -6, 8, 0, -6, 130);
      glow.addColorStop(0, "rgba(116, 240, 255, 0.52)");
      glow.addColorStop(0.45, "rgba(116, 224, 255, 0.18)");
      glow.addColorStop(1, "rgba(116, 224, 255, 0.0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -6, 130, 0, Math.PI * 2);
      ctx.fill();

      // Phone chassis
      ctx.fillStyle = "#2E3654";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.roundRect(-28, -48, 56, 94, 13);
      ctx.fill();
      ctx.stroke();

      // Bright cyan-ice glowing screen
      const scr = ctx.createLinearGradient(-22, -40, 22, 38);
      scr.addColorStop(0, "#D8FCFF");
      scr.addColorStop(0.55, "#8BEBFF");
      scr.addColorStop(1, "#69C9FF");
      ctx.fillStyle = scr;
      ctx.beginPath();
      ctx.roundRect(-21, -39, 42, 74, 8);
      ctx.fill();

      // Animated scrolling video-card lines inside screen (zero brand logos!)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-21, -39, 42, 74, 8);
      ctx.clip();
      const scrollY = (t * 28) % 34;
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      for (let k = -1; k <= 2; k++) {
        const cardY = -30 + k * 34 - scrollY;
        ctx.beginPath();
        ctx.roundRect(-15, cardY, 30, 20, 4);
        ctx.fill();
        ctx.fillStyle = "rgba(42, 74, 128, 0.35)";
        ctx.fillRect(-13, cardY + 23, 20, 3.5);
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      }
      ctx.restore();

      // Top speaker slot
      ctx.fillStyle = "#1A1E2E";
      ctx.beginPath();
      ctx.roundRect(-8, -44, 16, 3.2, 2);
      ctx.fill();

      // Floating ping sparkle dot above phone
      const pingBob = Math.sin(t * 7.5) * 4;
      ctx.fillStyle = "#FF6E88";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(24, -44 + pingBob, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (propName === "coffee_mug") {
      // Curling animated steam wisps rising from mug
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 4.5;
      for (let s = -1; s <= 1; s += 2) {
        const phase = t * 3.4 + (s > 0 ? 1.4 : 0);
        ctx.beginPath();
        ctx.moveTo(s * 10, -28);
        ctx.bezierCurveTo(
          s * 10 + Math.sin(phase) * 9, -46,
          s * 10 - Math.sin(phase + 1) * 9, -62,
          s * 10 + Math.sin(phase + 2) * 6, -78
        );
        ctx.stroke();
      }
      ctx.restore();

      // Handle
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(27, 2, 14, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = "#FFF7EA";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(27, 2, 14, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      // Mug body
      ctx.fillStyle = "#FFF7EA";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.roundRect(-27, -24, 54, 54, [6, 6, 16, 16]);
      ctx.fill();
      ctx.stroke();

      // Cozy terracotta decorative band + coffee surface rim
      ctx.fillStyle = "#FF9B7D";
      ctx.fillRect(-24, -4, 48, 16);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -4); ctx.lineTo(24, -4);
      ctx.moveTo(-24, 12); ctx.lineTo(24, 12);
      ctx.stroke();

      ctx.fillStyle = "#6C432E";
      ctx.beginPath();
      ctx.ellipse(0, -22, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (propName === "laptop") {
      // Cozy desk laptop wedge
      ctx.fillStyle = "#DCE4F2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      // Base deck
      ctx.beginPath();
      ctx.roundRect(-64, 14, 128, 16, 7);
      ctx.fill();
      ctx.stroke();
      // Back lid angled slightly
      ctx.fillStyle = "#EEF3FC";
      ctx.beginPath();
      ctx.moveTo(-54, 14);
      ctx.lineTo(-42, -52);
      ctx.lineTo(48, -52);
      ctx.lineTo(54, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cute minimalist star sticker (zero real brand logos!)
      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.arc(3, -19, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (propName === "alarm_clock") {
      // Furious animated alarm rattle!
      const ring = opts && opts.ringing !== false ? 1 : 0;
      const rattle = ring ? Math.sin(t * 58) * 0.16 : 0;
      const hopRattle = ring ? Math.abs(Math.sin(t * 29)) * -6 : 0;
      ctx.translate(0, hopRattle);
      ctx.rotate(rattle);

      // Vibrating chime arcs around bells
      if (ring) {
        ctx.strokeStyle = "#FF6B7B";
        ctx.lineWidth = 4.5;
        for (let side = -1; side <= 1; side += 2) {
          for (let r = 0; r < 2; r++) {
            const rad = 48 + r * 12 + (Math.sin(t * 32) * 2);
            ctx.beginPath();
            ctx.arc(0, -10, rad, side > 0 ? -0.95 : Math.PI + 0.25, side > 0 ? -0.25 : Math.PI + 0.95);
            ctx.stroke();
          }
        }
      }

      // Little brass feet
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-18, 22); ctx.lineTo(-28, 34);
      ctx.moveTo(18, 22); ctx.lineTo(28, 34);
      ctx.stroke();

      // Twin bells on top
      ctx.fillStyle = "#FFD166";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-22, -26, 14, Math.PI * 0.85, Math.PI * 2.05);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(22, -26, 14, -Math.PI * 0.05, Math.PI * 1.15, true);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Bell hammer
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(Math.sin(t * 60) * 6, -38);
      ctx.stroke();

      // Red retro clock casing
      ctx.fillStyle = "#FF6E7A";
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream dial
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Clock hands (6:00 AM!)
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -15);
      ctx.moveTo(0, 0); ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (propName === "sticky_note") {
      ctx.rotate(-0.12 + Math.sin(t * 3.1) * 0.04);
      ctx.fillStyle = "#FFF07C";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-26, -28);
      ctx.lineTo(28, -28);
      ctx.lineTo(28, 16);
      ctx.lineTo(14, 28);
      ctx.lineTo(-26, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Curled corner fold
      ctx.fillStyle = "#E8D354";
      ctx.beginPath();
      ctx.moveTo(14, 28); ctx.lineTo(14, 16); ctx.lineTo(28, 16); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Little scribble ink lines
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -12); ctx.lineTo(16, -12);
      ctx.moveTo(-16, 0); ctx.lineTo(12, 0);
      ctx.moveTo(-16, 12); ctx.lineTo(4, 12);
      ctx.stroke();
    } else if (propName === "megaphone") {
      const dir = facing >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      ctx.rotate(-0.15 + Math.sin(t * 14) * 0.05);
      // Handle
      ctx.fillStyle = "#485478";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-16, 6, 14, 28, 5);
      ctx.fill(); ctx.stroke();
      // Cone body
      ctx.fillStyle = "#FFF7EA";
      ctx.beginPath();
      ctx.moveTo(-24, -10);
      ctx.lineTo(36, -32);
      ctx.lineTo(36, 26);
      ctx.lineTo(-24, 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Red front rim
      ctx.fillStyle = "#FF6B7B";
      ctx.beginPath();
      ctx.ellipse(36, -3, 9, 29, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Soundwave arcs
      const pulse = (t * 3.5) % 1;
      ctx.strokeStyle = "#FF6B7B";
      ctx.lineWidth = 4.5;
      ctx.globalAlpha = 1 - pulse;
      ctx.beginPath();
      ctx.arc(44, -3, 18 + pulse * 26, -0.7, 0.7);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draws the 5 anime comedic accents anchored cleanly beside the bean's head.
   */
  function drawAccent(ctx, accent, w, h, t, facing) {
    if (!accent || accent === "none") return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const side = facing >= 0 ? 1 : -1;

    if (accent === "sweat_drop") {
      const slide = ((t * 1.4) % 1);
      const dropY = -h * 0.78 + slide * 18;
      const dropX = side * (w * 0.45);
      ctx.fillStyle = "#8BE3FF";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(dropX, dropY - 22);
      ctx.bezierCurveTo(dropX + 16, dropY - 2, dropX + 16, dropY + 18, dropX, dropY + 18);
      ctx.bezierCurveTo(dropX - 16, dropY + 18, dropX - 16, dropY - 2, dropX, dropY - 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gloss dot
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(dropX - 4, dropY + 2, 3.5, 6.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (accent === "anger_vein") {
      const pulse = 1 + 0.14 * Math.sin(t * 18);
      const vx = side * (w * 0.34);
      const vy = -h * 0.80;
      ctx.translate(vx, vy);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = "#FF4D6A";
      ctx.lineWidth = 6.5;
      const d = 7, r = 13;
      const corners = [[-d, -d, 0, Math.PI * 0.5], [d, -d, Math.PI * 0.5, Math.PI], [d, d, Math.PI, Math.PI * 1.5], [-d, d, Math.PI * 1.5, Math.PI * 2]];
      for (let i = 0; i < 4; i++) {
        const c = corners[i];
        ctx.beginPath();
        ctx.arc(c[0], c[1], r, c[2], c[3]);
        ctx.stroke();
      }
    } else if (accent === "sparkle_eyes") {
      // Twinkling 4-point golden comic stars beside head crown
      const stars = [
        { x: -w * 0.48, y: -h * 0.86, s: 16, p: 0 },
        { x: w * 0.50, y: -h * 0.78, s: 13, p: 1.7 },
        { x: w * 0.42, y: -h * 0.96, s: 9, p: 3.1 },
      ];
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sc = 0.72 + 0.34 * Math.sin(t * 8.5 + st.p);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.scale(sc, sc);
        ctx.fillStyle = "#FFE169";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        const R = st.s, r = st.s * 0.28;
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? R : r;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (accent === "dizzy_spiral") {
      // Floating cartoon dizzy halo + spinning stars above crown
      const cy = -h - 24;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, cy, 46, 12, Math.sin(t * 4) * 0.1, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 2; k++) {
        const ang = t * 5.2 + k * Math.PI;
        const sx = Math.cos(ang) * 46;
        const sy = cy + Math.sin(ang) * 12;
        ctx.fillStyle = "#FFE169";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (accent === "steam_puff") {
      // Dual cartoon frustration clouds puffing symmetrically from ears!
      const cyc = (t * 2.2) % 1;
      for (let dir = -1; dir <= 1; dir += 2) {
        const px = dir * (w * 0.56 + cyc * 34);
        const py = -h * 0.66 - cyc * 24;
        const sc = (0.55 + cyc * 0.55) * (1 - cyc * 0.35);
        ctx.save();
        ctx.globalAlpha = clamp(1.15 - cyc * 1.15, 0, 1);
        ctx.translate(px, py);
        ctx.scale(sc, sc);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.arc(dir * 14, -7, 13, 0, Math.PI * 2);
        ctx.arc(dir * 10, 10, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /**
   * Draws a single expressive eye with blink, lids, white sclera morph, and gaze parallax.
   */
  function drawEye(ctx, ex, ey, isLeft, m, blink, lookX, lookY, pal, accent) {
    ctx.save();
    ctx.translate(ex, ey);

    // Asymmetric squint for suspicious/smug
    let localScaleY = m.eyeScaleY;
    let localTopLid = m.topLid;
    if (m.asymSquint > 0.01) {
      if (isLeft) {
        localTopLid = Math.max(localTopLid, 0.55 * m.asymSquint);
        localScaleY *= 1 - 0.16 * m.asymSquint;
      } else {
        localTopLid *= 1 - 0.55 * m.asymSquint;
        localScaleY *= 1 + 0.10 * m.asymSquint;
      }
    }

    // Soft lavender under-eye sleep bags (hilarious at 3:17 AM!)
    if (m.underEyeBag > 0.05) {
      ctx.save();
      ctx.strokeStyle = "rgba(88, 74, 146, " + (0.48 * m.underEyeBag).toFixed(3) + ")";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 8, 15, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    const rX = 14.5 * m.eyeScaleX;
    const rY = 17.5 * localScaleY;
    const effBlink = clamp(blink, 0, 1);

    // If blinking shut, draw crisp curved closed-lid arc
    if (effBlink > 0.82) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-rX * 0.95, 2);
      ctx.quadraticCurveTo(0, 8, rX * 0.95, 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Joyful '^ ^' happy arch mode when happyArc > 0.55 and not talking wide-eyed
    if (m.happyArc > 0.5 && m.whiteEye < 0.25) {
      const a = clamp((m.happyArc - 0.5) * 2, 0, 1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-rX * 0.95, 4);
      ctx.quadraticCurveTo(0, -14 * a - 4, rX * 0.95, 4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Dizzy spiral eye override if dizzy_spiral accent is active + sleepy/melting/panic
    if (accent === "dizzy_spiral" && (m.melt > 0.5 || m.jitter > 0.5)) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let ang = 0; ang < Math.PI * 5.2; ang += 0.25) {
        const rad = ang * 1.15;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (ang === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    const openY = rY * (1 - effBlink * 0.86);
    const pupShiftX = lookX * 5.2;
    const pupShiftY = lookY * 3.8;

    // White sclera eye vs classic glossy dark ink bean eye
    if (m.whiteEye > 0.22) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rX * 1.18, Math.max(4, openY * 1.15), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Trembling pinpoint pupil inside sclera
      const pRad = Math.max(3.8, 10.5 * m.pupilScale);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(pupShiftX, pupShiftY, pRad, 0, Math.PI * 2);
      ctx.fill();

      // Tiny specular highlight dot
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(pupShiftX - pRad * 0.34, pupShiftY - pRad * 0.34, Math.max(1.8, pRad * 0.32), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic glossy dark plush bean eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(pupShiftX * 0.35, pupShiftY * 0.35, rX, Math.max(3.5, openY), 0, 0, Math.PI * 2);
      ctx.fill();

      // Dual specular catchlights (makes character immediately feel alive & soulful!)
      if (openY > 7) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.ellipse(pupShiftX * 0.35 - rX * 0.28, pupShiftY * 0.35 - openY * 0.28, rX * 0.32, Math.max(2.5, openY * 0.28), -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pupShiftX * 0.35 + rX * 0.26, pupShiftY * 0.35 + openY * 0.26, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Optional sparkling star highlight right inside eye
      if (accent === "sparkle_eyes" && openY > 8) {
        ctx.fillStyle = "#FFF29C";
        ctx.beginPath();
        ctx.arc(pupShiftX * 0.35 + rX * 0.24, pupShiftY * 0.35 - openY * 0.26, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Half-lid droop mask (the secret sauce behind deadpan, smug, and sleepy comedy!)
    if (localTopLid > 0.04) {
      const lidH = openY * 2.15 * localTopLid;
      const lidY = -openY * 1.15 + lidH;
      const tilt = (isLeft ? 1 : -1) * m.lidTilt * 14;
      ctx.save();
      // Clip to eye box area so lid neatly slices across top of eye
      ctx.beginPath();
      ctx.rect(-rX * 1.55, -rY * 1.65, rX * 3.1, rY * 3.2);
      ctx.clip();

      ctx.fillStyle = pal.fill;
      ctx.beginPath();
      ctx.moveTo(-rX * 1.55, -rY * 1.65);
      ctx.lineTo(rX * 1.55, -rY * 1.65);
      ctx.lineTo(rX * 1.55, lidY + tilt);
      ctx.lineTo(-rX * 1.55, lidY - tilt);
      ctx.closePath();
      ctx.fill();

      // Crisp dark ink eyelid crease line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-rX * 1.22, lidY - tilt);
      ctx.lineTo(rX * 1.22, lidY + tilt);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draws expressive mouth combining mood preset + live words.json lip-sync viseme.
   */
  function drawMouth(ctx, mx, my, m, viseme, t) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = INK;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const talkOpen = viseme && viseme.active ? viseme.open : 0;
    const effOpen = Math.max(m.mouthOpen, talkOpen);
    const baseW = 24 * (viseme && viseme.active ? lerp(m.mouthWidth, viseme.width, 0.65) : m.mouthWidth);

    // Wavy squiggle mouth (panic / melting)
    if (m.mouthWave > 0.45) {
      const amp = 5.2 * m.mouthWave;
      const openH = 16 * effOpen;
      if (openH > 4) {
        ctx.fillStyle = "#5B2336";
        ctx.lineWidth = 5.2;
        ctx.beginPath();
        ctx.moveTo(-baseW, 0);
        ctx.bezierCurveTo(-baseW * 0.4, -amp - openH * 0.5, baseW * 0.4, amp - openH * 0.5, baseW, 0);
        ctx.bezierCurveTo(baseW * 0.4, amp + openH, -baseW * 0.4, -amp + openH, -baseW, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        const wobble = Math.sin(t * 14) * 1.4;
        ctx.moveTo(-baseW, wobble);
        ctx.bezierCurveTo(-baseW * 0.35, -amp, 0, amp, baseW * 0.35, -amp);
        ctx.quadraticCurveTo(baseW * 0.75, amp * 0.7, baseW, -wobble);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Vertical 'O' gasp / yawn / rounded vowel
    const roundness = Math.max(m.mouthO, viseme && viseme.active ? viseme.round * 0.85 : 0);
    if (effOpen > 0.22 && roundness > 0.52) {
      const rx = Math.max(7, baseW * 0.48);
      const ry = Math.max(8, 19 * effOpen);
      ctx.fillStyle = "#4A2033";
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little warm coral tongue peek at bottom
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 4, rx - 2, ry - 2, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#FF8496";
      ctx.beginPath();
      ctx.ellipse(0, 4 + ry * 0.72, rx * 0.75, ry * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    // Open joyful D-smile or crisp talking mouth
    if (effOpen > 0.16) {
      const depth = 24 * effOpen;
      const topCurve = m.mouthCurve >= 0 ? -3 : 6;
      ctx.fillStyle = "#4A2033";
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(-baseW, 0);
      ctx.quadraticCurveTo(0, topCurve, baseW, 0);
      ctx.quadraticCurveTo(0, depth + 10 * Math.max(0, m.mouthCurve), -baseW, 0);
      ctx.closePath();
      ctx.fill();

      // Coral tongue clipped inside open mouth
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#FF8496";
      ctx.beginPath();
      ctx.ellipse(0, depth * 0.85 + 4, baseW * 0.62, depth * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Cheeky asymmetric cat-grin / smug smirk
    if (m.mouthSmirk > 0.4) {
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-baseW * 0.85, 3);
      ctx.quadraticCurveTo(baseW * 0.08, 10 * m.mouthSmirk, baseW * 0.96, -8 * m.mouthSmirk);
      ctx.stroke();
      // Tiny smirk dimple hook
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(baseW * 0.98, -9 * m.mouthSmirk, 4, 0.2, 1.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Clean closed mouth: deadpan flat line, gentle smile, or soft frown
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(-baseW * 0.85, 0);
    ctx.quadraticCurveTo(0, m.mouthCurve * 18, baseW * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Main character draw entrypoint.
   *
   * `state` fields:
   *   x, groundY, scale, color, accessory,
   *   moodA, moodB, moodBlend,
   *   lookX, lookY, facing, hop, tilt, lean,
   *   stretchImpulse, phaseOffset, breathSpeed,
   *   armPose, prop, propOptions, accent,
   *   phoneGlow (0..1), shadowAlpha (0.24 default),
   *   blinkSeed, explicitBlinks, words, speakerId, speaking
   */
  function drawBlob(ctx, state, t) {
    const pal = resolvePalette(state.color);
    const scale = state.scale != null ? state.scale : 1.0;
    const w = 224;
    const h = 264;
    const facing = state.facing != null ? state.facing : 1;
    const hop = Math.max(0, state.hop || 0);
    const m = blendMood(state.moodA || state.mood || "deadpan", state.moodB || state.moodA || state.mood || "deadpan", state.moodBlend != null ? state.moodBlend : 1);

    // 1. Grounded contact shadow anchored strictly to floor (groundY)
    ctx.save();
    ctx.translate(state.x, state.groundY + 6);
    const shScale = (1.0 / (1.0 + hop / 210)) * (1 + m.melt * 0.16);
    const shAlpha = (state.shadowAlpha != null ? state.shadowAlpha : 0.24) / (1.0 + hop / 170);
    ctx.fillStyle = "rgba(18, 22, 46, " + shAlpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.ellipse(0, 0, (w * 0.49) * scale * shScale, 20 * scale * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Volume-conserving squash & stretch (sx * sy = 1.0)
    const breathSpeed = state.breathSpeed != null ? state.breathSpeed : 3.1;
    const phase = state.phaseOffset || 0;
    const breathAmp = m.melt > 0.5 ? 0.014 : 0.024;
    const breathSy = 1.0 + breathAmp * Math.sin(t * breathSpeed + phase);
    const meltSy = 1.0 - m.melt * 0.22;
    const hopStretch = hop > 2 ? 1.0 + Math.min(0.14, hop / 480) : 1.0;
    const impulseSy = state.stretchImpulse != null ? state.stretchImpulse : 1.0;

    const sy = clamp(breathSy * meltSy * hopStretch * impulseSy, 0.70, 1.32);
    const sx = 1.0 / sy; // EXACT volume conservation!

    const jitterX = m.jitter > 0.02 ? Math.sin(t * 68 + phase) * 2.8 * m.jitter : 0;
    const jitterY = m.jitter > 0.02 ? Math.cos(t * 53 + phase) * 1.4 * m.jitter : 0;

    ctx.save();
    ctx.translate(state.x + jitterX, state.groundY - hop + jitterY);
    ctx.scale(scale, scale);
    ctx.rotate((state.tilt || 0) + (state.lean || 0) * 0.18);
    ctx.scale(sx, sy);

    // 3. Optional crown accessory behind/above dome
    drawAccessory(ctx, state.accessory, w, h, t, pal);

    // 4. Arm coordinates for expressive gestures & prop holding
    const armPose = state.armPose || (state.prop && state.prop !== "none" ? "hold_prop" : "idle");
    const shY = -h * 0.40;
    const shX = w * 0.44;
    const bobArm = Math.sin(t * breathSpeed + phase - 0.6) * 5;

    let lArm = { cx: -shX - 24, cy: shY + 26, hx: -shX - 10, hy: shY + 56 + bobArm };
    let rArm = { cx: shX + 24, cy: shY + 26, hx: shX + 10, hy: shY + 56 + bobArm };
    let propPos = null;

    if (armPose === "hold_prop" || armPose === "hold_phone") {
      if (facing >= 0) {
        rArm = { cx: shX + 32, cy: shY + 14, hx: shX + 28, hy: shY - 22 + bobArm * 0.6 };
        lArm = { cx: -shX - 18, cy: shY + 26, hx: -shX + 6, hy: shY + 46 + bobArm };
        propPos = { x: shX + 36, y: shY - 38 + bobArm * 0.6 };
      } else {
        lArm = { cx: -shX - 32, cy: shY + 14, hx: -shX - 28, hy: shY - 22 + bobArm * 0.6 };
        rArm = { cx: shX + 18, cy: shY + 26, hx: shX - 6, hy: shY + 46 + bobArm };
        propPos = { x: -shX - 36, y: shY - 38 + bobArm * 0.6 };
      }
    } else if (armPose === "phone_both") {
      // Classic 3 AM scrolling posture: both cozy stubby hands holding phone up toward face!
      const px = facing * 42;
      const py = -h * 0.44 + Math.sin(t * 2.8) * 3;
      lArm = { cx: -shX + 4, cy: shY + 20, hx: px - 22, hy: py + 24 };
      rArm = { cx: shX - 4, cy: shY + 20, hx: px + 22, hy: py + 24 };
      propPos = { x: px, y: py };
    } else if (armPose === "wave") {
      const wv = Math.sin(t * 14) * 18;
      rArm = { cx: shX + 34, cy: shY - 12, hx: shX + 44 + wv, hy: shY - 68 };
    } else if (armPose === "point_left") {
      lArm = { cx: -shX - 36, cy: shY - 6, hx: -shX - 72, hy: shY - 24 + bobArm * 0.5 };
      rArm = { cx: shX + 20, cy: shY + 26, hx: shX + 4, hy: shY + 46 };
    } else if (armPose === "point_right") {
      rArm = { cx: shX + 36, cy: shY - 6, hx: shX + 72, hy: shY - 24 + bobArm * 0.5 };
      lArm = { cx: -shX - 20, cy: shY + 26, hx: -shX - 4, hy: shY + 46 };
    } else if (armPose === "arms_up") {
      const shake = Math.sin(t * 18) * 6;
      lArm = { cx: -shX - 30, cy: shY - 26, hx: -shX - 26 + shake, hy: shY - 82 };
      rArm = { cx: shX + 30, cy: shY - 26, hx: shX + 26 - shake, hy: shY - 82 };
    } else if (armPose === "shrug") {
      lArm = { cx: -shX - 36, cy: shY + 8, hx: -shX - 46, hy: shY - 18 + bobArm };
      rArm = { cx: shX + 36, cy: shY + 8, hx: shX + 46, hy: shY - 18 + bobArm };
    } else if (armPose === "facepalm") {
      rArm = { cx: shX + 18, cy: shY - 24, hx: 14, hy: -h * 0.62 };
      lArm = { cx: -shX - 22, cy: shY + 28, hx: -shX - 8, hy: shY + 56 };
    } else if (armPose === "typing_laptop") {
      const tapL = Math.sin(t * 24) * 5;
      const tapR = Math.cos(t * 24) * 5;
      lArm = { cx: -shX + 8, cy: shY + 24, hx: -24, hy: shY + 44 + tapL };
      rArm = { cx: shX - 8, cy: shY + 24, hx: 24, hy: shY + 44 + tapR };
      propPos = { x: 0, y: shY + 56 };
    } else if (armPose === "melting_flop") {
      lArm = { cx: -shX - 32, cy: shY + 38, hx: -shX - 54, hy: -12 };
      rArm = { cx: shX + 32, cy: shY + 38, hx: shX + 54, hy: -12 };
    }

    // Draw back arms behind body unless reaching across front
    const frontBoth = armPose === "phone_both" || armPose === "facepalm" || armPose === "typing_laptop";
    if (!frontBoth) {
      drawArm(ctx, -shX + 8, shY, lArm.cx, lArm.cy, lArm.hx, lArm.hy, pal, 20);
      drawArm(ctx, shX - 8, shY, rArm.cx, rArm.cy, rArm.hx, rArm.hy, pal, 20);
    }

    // 5. Plush Bean Body Fill + Clipped Three-Tone Cel Shading
    traceBeanPath(ctx, w, h, m.melt);
    const bodyGrad = ctx.createLinearGradient(0, -h, 0, 0);
    bodyGrad.addColorStop(0, pal.light);
    bodyGrad.addColorStop(0.55, pal.fill);
    bodyGrad.addColorStop(1, pal.fill);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clipped interior cel-shading + jelly highlight + phone face-glow
    ctx.save();
    traceBeanPath(ctx, w, h, m.melt);
    ctx.clip();

    // Lower-right plush crescent shadow
    ctx.fillStyle = pal.shade;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(w * 0.24, -h * 0.22, w * 0.62, h * 0.56, -0.22, 0, Math.PI * 2);
    ctx.fill();
    // Carve inner lit core back with base fill so only bottom-right crescent remains shaded
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-w * 0.08, -h * 0.56, w * 0.58, h * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft bottom grounding bounce shade
    const botGrad = ctx.createLinearGradient(0, -34, 0, 2);
    botGrad.addColorStop(0, "rgba(26, 30, 46, 0.0)");
    botGrad.addColorStop(1, "rgba(26, 30, 46, 0.14)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(-w, -34, w * 2, 40);

    // Dynamic 3 AM cyan screen illumination falling across face!
    const phoneGlow = clamp(state.phoneGlow || 0, 0, 1);
    if (phoneGlow > 0.02) {
      const gx = facing * 34;
      const gy = -h * 0.56;
      const glowGrad = ctx.createRadialGradient(gx, gy, 10, gx, gy, w * 0.78);
      glowGrad.addColorStop(0, "rgba(142, 245, 255, " + (0.48 * phoneGlow).toFixed(3) + ")");
      glowGrad.addColorStop(0.55, "rgba(116, 220, 255, " + (0.18 * phoneGlow).toFixed(3) + ")");
      glowGrad.addColorStop(1, "rgba(116, 220, 255, 0)");
      ctx.fillStyle = glowGrad;
      ctx.fillRect(-w, -h - 20, w * 2, h + 40);
    }

    // Creamy top-left jelly-bean specular highlight crescent
    ctx.fillStyle = pal.highlight;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(-w * 0.23, -h * 0.78, 22, 10, -0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-w * 0.34, -h * 0.65, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Crisp Velvety Hand-Inked Outline (#1A1E2E)
    traceBeanPath(ctx, w, h, m.melt);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    // 7. Face Cluster with 2.5D Gaze Parallax (lookX, lookY in -1..1)
    const lookX = clamp(state.lookX != null ? state.lookX : 0, -1, 1);
    const lookY = clamp(state.lookY != null ? state.lookY : 0, -1, 1);
    const faceX = lookX * 19;
    const faceY = -h * (0.58 - m.melt * 0.08) + lookY * 11;

    // Rosy coral cheeks
    ctx.save();
    ctx.fillStyle = pal.cheek;
    ctx.globalAlpha = m.cheekAlpha;
    ctx.beginPath();
    ctx.ellipse(faceX - 50, faceY + 20, 17, 10, -0.08, 0, Math.PI * 2);
    ctx.ellipse(faceX + 50, faceY + 20, 17, 10, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Eyes + deterministic blink
    const blink = computeBlink(t, state.blinkSeed || 1.0, state.explicitBlinks);
    drawEye(ctx, faceX - 33, faceY - 2, true, m, blink, lookX, lookY, pal, state.accent);
    drawEye(ctx, faceX + 33, faceY - 2, false, m, blink, lookX, lookY, pal, state.accent);

    // Expressive eyebrows
    if (m.browAlpha > 0.05) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.globalAlpha = m.browAlpha;
      ctx.lineWidth = 5.4;
      ctx.lineCap = "round";
      const by = faceY - 27 + m.browY * 22;
      // Left brow
      ctx.save();
      ctx.translate(faceX - 33, by);
      ctx.rotate(m.browTiltL);
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(0, -10 * m.browArch, 14, 0);
      ctx.stroke();
      ctx.restore();
      // Right brow
      ctx.save();
      ctx.translate(faceX + 33, by);
      ctx.rotate(m.browTiltR);
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(0, -10 * m.browArch, 14, 0);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // Mouth + words.json lip-sync viseme
    const viseme = computeViseme(state.words, t, state.speakerId, state.speaking);
    drawMouth(ctx, faceX, faceY + 27, m, viseme, t);

    // 8. Front arms & attached prop
    if (frontBoth) {
      if (state.prop && state.prop !== "none" && propPos && armPose !== "facepalm") {
        drawProp(ctx, state.prop, propPos.x, propPos.y, t, facing, state.propOptions);
      }
      drawArm(ctx, -shX + 10, shY + 2, lArm.cx, lArm.cy, lArm.hx, lArm.hy, pal, 19);
      drawArm(ctx, shX - 10, shY + 2, rArm.cx, rArm.cy, rArm.hx, rArm.hy, pal, 19);
    } else if (state.prop && state.prop !== "none" && propPos) {
      drawProp(ctx, state.prop, propPos.x, propPos.y, t, facing, state.propOptions);
    }

    // 9. Anime Comedic Accent (sweat_drop, anger_vein, sparkle_eyes, dizzy_spiral, steam_puff)
    drawAccent(ctx, state.accent, w, h, t, facing);

    ctx.restore();
  }

  global.BlobRig = {
    INK: INK,
    PALETTES: PALETTES,
    MOODS: MOODS,
    blendMood: blendMood,
    computeBlink: computeBlink,
    computeViseme: computeViseme,
    drawProp: drawProp,
    drawBlob: drawBlob,
  };
})(typeof window !== "undefined" ? window : globalThis);
