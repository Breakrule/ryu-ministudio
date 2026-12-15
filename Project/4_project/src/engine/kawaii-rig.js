/**
 * 8-Bit Science Explainer — Kawaii Character Face Rig
 *
 * Implements the expressive anthropomorphized organ/cloud/cell/bone face system
 * observed across @science_in_8bit (Knuckle, Saliva, Liver, Cochlea, Lightning):
 * - Crisp pixel sclera + gaze-tracking pupils (look up at text, down at events)
 * - Automatic deterministic blinks (every ~3.4s, seek-safe)
 * - Keyed mood states: neutral, happy, worried, grumpy, surprised, sleepy, relief
 * - Blush ovals + animated pixel sweat drop for nervous/challenge beats
 */

import { clamp, clamp01, hexToU32 } from "./pixel-renderer.js";

/**
 * Resolve active mood from keyed schedule: [[0, "neutral"], [4.5, "worried"], ...]
 */
export function keyedMood(t, schedule) {
  if (!Array.isArray(schedule) || !schedule.length) return "neutral";
  let current = schedule[0][1];
  for (let i = 0; i < schedule.length; i++) {
    if (t >= schedule[i][0]) current = schedule[i][1];
    else break;
  }
  return current;
}

/** Deterministic blink window (returns true for 0.12s every ~3.4s). */
export function isBlinking(t, offset = 0, period = 3.4) {
  const phase = ((t + offset) % period + period) % period;
  return phase > period - 0.12;
}

/**
 * Draw an expressive pixel-art kawaii face directly onto PixelBuffer.
 */
export function drawKawaiiFace(fb, cx, cy, opts = {}) {
  const {
    t = 0,
    mood = "neutral",
    lookX = 0,
    lookY = 0,
    eyeGap = 16,
    eyeRadius = 4.2,
    scale = 1,
    outlineHex = "#101322",
    scleraHex = "#FFFFFF",
    pupilHex = "#101322",
    blushHex = "#FF7CA8",
    showBlush = true,
    sweat = false,
    blinkOffset = 0,
    miniDotEyes = false,
  } = opts;

  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const gap = Math.round(eyeGap * scale);
  const er = Math.max(2, eyeRadius * scale);
  const lx = ox - Math.round(gap / 2);
  const rx = ox + Math.round(gap / 2);
  const eyeY = oy - Math.round(2 * scale);

  const blink = mood !== "sleepy" && mood !== "happy" && isBlinking(t, blinkOffset);
  const outU32 = hexToU32(outlineHex);
  const pupU32 = hexToU32(pupilHex);

  // Subtle cheeks / blush
  if (showBlush && mood !== "grumpy") {
    const blushRx = Math.max(2, Math.round(3.5 * scale));
    const blushRy = Math.max(1.5, Math.round(1.8 * scale));
    const by = oy + Math.round(5 * scale);
    fb.fillEllipse(lx - Math.round(4 * scale), by, blushRx, blushRy, blushHex);
    fb.fillEllipse(rx + Math.round(4 * scale), by, blushRx, blushRy, blushHex);
  }

  // Eyes
  const drawOneEye = (ex, isLeft) => {
    if (mood === "happy") {
      // Cute "^ ^" pixel arc
      const w = Math.max(3, Math.round(3.5 * scale));
      fb.drawLine(ex - w, eyeY + 1, ex, eyeY - Math.round(2 * scale), outU32);
      fb.drawLine(ex, eyeY - Math.round(2 * scale), ex + w, eyeY + 1, outU32);
      return;
    }
    if (mood === "sleepy" || blink) {
      // Closed horizontal / curved rest lid
      const w = Math.max(3, Math.round(3.5 * scale));
      fb.drawLine(ex - w, eyeY + 1, ex + w, eyeY + 1, outU32);
      if (mood === "sleepy") {
        fb.setPixel(ex - w + 1, eyeY + 2, outU32);
        fb.setPixel(ex + w - 1, eyeY + 2, outU32);
      }
      return;
    }
    if (miniDotEyes) {
      // Small glossy bead eyes (used on cochlea hair cells, hepatocytes, gallbladder)
      fb.fillCircle(ex, eyeY, Math.max(1.5, er * 0.65), pupilHex);
      fb.setPixel(ex - 1, eyeY - 1, hexToU32(scleraHex));
      return;
    }

    // Full expressive white sclera + gaze-tracking pupil (signature @science_in_8bit eyes)
    fb.fillEllipse(ex, eyeY, er, er * 1.08, scleraHex, outlineHex);
    const maxShift = Math.max(1, er * 0.42);
    const px = ex + Math.round(clamp(lookX, -1, 1) * maxShift);
    const py = eyeY + Math.round(clamp(lookY, -1, 1) * maxShift);
    const pr = Math.max(1.3, er * 0.48);
    fb.fillCircle(px, py, pr, pupilHex);
    // Tiny specular catchlight
    if (er >= 3.5) {
      fb.setPixel(px - 1, py - 1, hexToU32("#FFFFFF"));
    }

    // Eyebrows for worried / grumpy / determined
    if (mood === "worried") {
      const browY = eyeY - Math.round(er + 3 * scale);
      if (isLeft) fb.drawLine(ex - er, browY + 2, ex + er * 0.7, browY, outU32);
      else fb.drawLine(ex - er * 0.7, browY, ex + er, browY + 2, outU32);
    } else if (mood === "grumpy") {
      const browY = eyeY - Math.round(er + 2 * scale);
      if (isLeft) fb.drawLine(ex - er, browY - 1, ex + er, browY + 2, outU32);
      else fb.drawLine(ex - er, browY + 2, ex + er, browY - 1, outU32);
    }
  };

  drawOneEye(lx, true);
  drawOneEye(rx, false);

  // Mouth
  const my = oy + Math.round(6 * scale);
  const mw = Math.max(2, Math.round(3.5 * scale));
  if (mood === "happy" || mood === "relief") {
    fb.drawLine(ox - mw, my - 1, ox - 1, my + 1, outU32);
    fb.drawLine(ox - 1, my + 1, ox + 1, my + 1, outU32);
    fb.drawLine(ox + 1, my + 1, ox + mw, my - 1, outU32);
  } else if (mood === "surprised") {
    fb.fillEllipse(ox, my + 1, Math.max(2, 2.2 * scale), Math.max(2, 2.8 * scale), "#5C1B33", outlineHex);
  } else if (mood === "worried" || mood === "grumpy") {
    fb.drawLine(ox - mw, my + 1, ox - 1, my - 1, outU32);
    fb.drawLine(ox - 1, my - 1, ox + 1, my - 1, outU32);
    fb.drawLine(ox + 1, my - 1, ox + mw, my + 1, outU32);
  } else if (mood === "sleepy") {
    fb.drawLine(ox - Math.round(mw * 0.6), my, ox + Math.round(mw * 0.6), my, outU32);
  } else {
    // Neutral subtle pixel smile / flat mouth
    fb.drawLine(ox - Math.round(mw * 0.7), my, ox + Math.round(mw * 0.7), my, outU32);
  }

  // Animated pixel sweat drop (signature nervous beat from Saliva)
  if (sweat) {
    const dropPhase = ((t * 1.1) % 1 + 1) % 1;
    const dx = rx + Math.round(gap * 0.75);
    const dy = eyeY - Math.round(6 * scale) + Math.round(clamp01(dropPhase) * 14 * scale);
    fb.fillCircle(dx, dy + 2, Math.max(1.5, 2 * scale), "#6AD2FF", outlineHex);
    fb.setPixel(dx, dy - 1, outU32);
    fb.setPixel(dx, dy, hexToU32("#C4F0FF"));
  }
}
