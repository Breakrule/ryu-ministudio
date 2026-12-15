// Schrader valve (pentil ban). Tyre pressure, valve opening and every motion cue as functions of t,
// anchored to VO words via data.marks. Units: psi, cm.
import { clamp01, curve, lerp, pulse, sm, spring } from "../kit/motion.js";

let m = {};
export function init(data) { m = data.marks; }

// pump strokes in the hook ("Pes, pes, pes"): each opens the valve for a moment
const strokes = () => [m.pss1, m.pss2, m.pss3];

// chuck attached to the valve tip (0..1); it drops on, then lifts off and away
export function chuck(t) {
  const hook = sm((t + 0.2) / 0.2) * (1 - sm((t - m.pss3 - 0.9) / 0.5));
  const pump = sm((t - m.attach) / 0.45) * (1 - sm((t - m.release) / 0.45));
  return Math.max(hook, pump);
}

// valve opening 0 (sealed) .. 1 (seal pushed down 1.4 mm)
export function open(t) {
  let o = 0;
  for (const s of strokes()) o = Math.max(o, pulse(t, s, s + 0.42, 0.1));
  o = Math.max(o, sm((t - m.open) / 0.25) * (t < m.release ? 1 : 0));
  // released: the spring and the tyre pressure snap it shut, with a little bounce
  if (t >= m.release && t < m.release + 1.2) o = Math.max(o, 1 - spring(t - m.release, 3.2, 0.38));
  // leaking core during the soap test: barely open
  o = Math.max(o, 0.07 * pulse(t, m.leak, m.reset, 0.3));
  return clamp01(o);
}

export function pressure(t) {
  // hook: three strokes, 29 -> 31 psi; pumping beat: 31 -> 33 psi; soap test: slow leak
  let p = 29 + strokes().reduce((a, s) => a + 0.67 * sm((t - s) / 0.42), 0);
  p += 2 * sm((t - m.open) / Math.max(0.5, m.release - m.open));
  // the soap test is an example of a leaking core: the reframe returns to a healthy valve (hard cut)
  if (t < m.reset) p -= 0.4 * sm((t - m.leak) / (m.leakEnd - m.leak));
  return p;
}

export const cutaway = (t) => sm((t - m.cut) / 0.7);
export const sealFocus = (t) => Math.max(pulse(t, m.sealOn, m.sealOff, 0.25), pulse(t, m.makin, m.makinEnd, 0.25));
export const springFocus = (t) => pulse(t, m.springOn, m.springOff, 0.25);
// pressure arrows on the seal: when the tyre air pushes it shut, strongest on "makin rapat"
export const push = (t) => Math.max(0.8 * pulse(t, m.pushOn, m.pushOff, 0.3), pulse(t, m.makin, m.makinEnd, 0.3), pulse(t, m.final, m.end + 1, 0.3));
export const density = (t) => pulse(t, m.dens, m.densEnd, 0.4);
// the seal pressed harder onto its seat on "makin rapat"
export const squash = (t) => pulse(t, m.makin + 1.2, m.makinEnd, 0.4);
export const soap = (t) => pulse(t, m.soap + 0.4, m.reset, 0.3);
export const leak = (t) => pulse(t, m.leak, m.reset, 0.25);
// air streaming in through the gap while pumping (after the cut, so it is seen)
export const stream = (t) => (t > m.cut + 1 ? open(t) * chuck(t) : 0);
export const drop = (t) => clamp01((t - m.soap) / 0.45);

export function hud(t) {
  const p = pressure(t), o = open(t);
  let status = ["TERKUNCI", "#2a9d5c"];
  if (t >= m.leak && t < m.reset) status = ["BOCOR", "#e5484d"];
  else if (chuck(t) > 0.5) status = ["MENGISI", "#c4620f"];
  let sub = "katup tutup";
  if (chuck(t) > 0.5) sub = o > 0.05 ? `pompa ${Math.round(lerp(33, 36, clamp01(o)))} psi` : "pompa nempel";
  else if (t >= m.leak && t < m.reset) sub = "inti bocor";
  else if (t >= m.reset) sub = "pentil sehat";
  return { value: p, status: status[0], color: status[1], sub };
}

export { curve };
