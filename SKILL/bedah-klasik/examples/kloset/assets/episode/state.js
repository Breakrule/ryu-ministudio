// Toilet cistern: the water level and every moving part as functions of t, anchored to VO words
// through data.marks (see beats.json). The HUD reads the same numbers the parts move from.
import { clamp01, lerp, sm } from "../kit/motion.js";

let m = {};
export function init(data) { m = data.marks; }

export const H_OF = (L) => 0.25 + (L / 6) * 2.35; // liters -> water surface height
export const H_FULL = H_OF(6);

export function liters(t) {
  if (t < m.byur) return 6;
  if (t < m.byur + 1.1) return lerp(6, 3.6, sm((t - m.byur) / 1.1));
  if (t < m.byur + 2.9) return lerp(3.6, 6, sm((t - m.byur - 1.1) / 1.8));
  if (t < m.drain) return 6;
  const dEnd = m.drain + 7.6;
  if (t < dEnd) { const u = (t - m.drain) / 7.6; return 0.25 + 5.75 * (1 - u) * (1 - u); }
  if (t < m.refill) return 0.25;
  if (t < m.full) { const u = (t - m.refill) / (m.full - m.refill); return 0.25 + 5.75 * (1 - Math.pow(1 - u, 1.6)); }
  if (t < m.leak) return 6;
  if (t < m.reset) return lerp(6, 5.86, sm((t - m.leak) / 2.5));
  return lerp(5.86, 6, sm((t - m.reset) / 0.8));
}
export const leakOn = (t) => sm((t - m.leak) / 0.5) * (1 - sm((t - m.reset + 0.1) / 0.4));
export function flapAngle(t) { // degrees open
  const hook = sm((t - m.byur - 0.05) / 0.3) * (1 - sm((t - m.byur - 0.9) / 0.3));
  const main = sm((t - m.flap) / 0.7) * (1 - sm((t - m.close) / 0.45));
  return 70 * Math.max(hook, main) + 4 * leakOn(t);
}
export function leverAngle(t) { // degrees, inner end up
  const press = (a, b) => sm((t - a) / 0.3) * (1 - sm((t - b) / 0.5));
  return 13 * Math.max(press(m.byur - 0.1, m.byur + 0.4), press(m.lever, m.flap + 0.7));
}
export const cutaway = (t) => sm((t - m.cut) / 0.8);
export const armFocus = (t) => sm((t - m.armOn) / 0.4) * (1 - sm((t - m.armOff) / 0.4));

// float on its arm: pivot height, arm length, and how far the inlet valve is open
export const PIV_Y = 2.92, ARM = 1.85;
export function float(t) {
  const target = H_OF(liters(t)) + 0.05;
  const s = Math.min(-0.12, Math.max(-0.75, (target - PIV_Y) / ARM));
  const ballY = PIV_Y + s * ARM;
  return { angle: Math.asin(s), open: clamp01((H_FULL + 0.046 - ballY) / 0.3) };
}

export function hud(t) {
  const L = liters(t), open = float(t).open;
  let status = ["PENUH", "#2a9d5c"];
  if (t >= m.leak && t < m.reset) status = ["BOCOR HALUS", "#e5484d"];
  else if ((t >= m.byur && t < m.byur + 1.1) || (t >= m.drain && t < m.refill - 0.2)) status = ["MENGURAS", "#e5484d"];
  else if ((t >= m.byur + 1.1 && t < m.byur + 2.9) || (t >= m.refill - 0.2 && t < m.full)) status = ["MENGISI", "#c4620f"];
  return { value: L, status: status[0], color: status[1], sub: open > 0.02 ? "katup buka" : "katup tutup" };
}
