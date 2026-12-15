/**
 * motion.js — directed motion vocabulary + beat helpers. Pure functions of time: seek-safe, deterministic.
 *
 * A motion preset returns a transform `{ dx, dy, sx, sy, rot, a }` for an element at local time `tau`
 * (seconds since the element's trigger beat). Every animated element in a scene must reference ONE
 * preset name from `MOTION_PRESETS` in its `shots[].motion` (enforced by scripts/check-directing.mjs).
 *
 *   pop        scale 0→1 with overshoot                        (entrances, reveals, "ta-da")
 *   slam       drop from above, stretch, squash on land         (impact, weight, hero arrival)
 *   float      slow bob + sway                                  (idle hero, ambience)
 *   snap       fast ease-out to rest, no overshoot              (UI, precise labels)
 *   wobble     damped rotation shake                            (error, alarm, surprise)
 *   anticipate pull back, then launch forward                   (jumps, throws, rockets)
 *   breathe    tiny scale pulse tied to bpm                     (always-on micro life)
 *   glitch-in  stepped jitter that resolves                     (tech, digital, error)
 *   spin-in    rotate + scale in                                (coins, gears, badges)
 *   drop-bounce falls and bounces 3 times                       (objects landing on ground)
 *   exit-shrink scale to 0 with slight spin                     (clean exits)
 */

import { clamp01, easeOutBack, easeOutExpo, easeOutCubic, lerp, mulberry32, summedSprings } from "./pixel-renderer.js";

import { ACTION_VERBS, CAMERA_MOVES, MOTION_PRESETS, SHOT_TYPES } from "./vocab.mjs";

export { ACTION_VERBS, CAMERA_MOVES, MOTION_PRESETS, SHOT_TYPES };
const ID = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, a: 1 };

function damped(tau, freq, zeta) {
  return Math.exp(-zeta * freq * tau) * Math.cos(freq * Math.sqrt(Math.max(0, 1 - zeta * zeta)) * tau);
}

/**
 * Evaluate a motion preset.
 * @param {string} name   one of MOTION_PRESETS
 * @param {number} tau    seconds since trigger (negative → element not yet visible: a=0)
 * @param {object} o      { dur, amp, dir (±1), bpm, seed }
 */
export function motion(name, tau, o = {}) {
  const dur = o.dur ?? 0.45;
  const amp = o.amp ?? 1;
  const dir = o.dir ?? 1;
  if (tau < 0 && name !== "breathe" && name !== "float") return { ...ID, a: 0, sx: 0, sy: 0 };
  switch (name) {
    case "pop": {
      const p = clamp01(tau / dur);
      const s = easeOutBack(p) * 1;
      return { ...ID, sx: s, sy: s, a: p > 0 ? 1 : 0 };
    }
    case "slam": {
      const fall = Math.min(0.14, dur * 0.3);
      const startH = (o.height ?? 90) * amp;
      if (tau < fall) {
        const p = tau / fall;
        const e = p * p;
        return { ...ID, dy: -startH * (1 - e), sx: 0.82, sy: 1.28 };
      }
      const k = tau - fall;
      const sq = damped(k, 38, 0.28) * 0.38 * amp;
      return { ...ID, sx: 1 + sq, sy: 1 - sq * 1.1 };
    }
    case "float": {
      const f = o.freq ?? 0.9;
      return { ...ID, dy: Math.sin(tau * Math.PI * 2 * f) * 3.2 * amp, dx: Math.sin(tau * Math.PI * 2 * f * 0.5) * 1.6 * amp, rot: Math.sin(tau * Math.PI * 2 * f * 0.5) * 0.03 * amp };
    }
    case "snap": {
      const p = clamp01(tau / Math.min(dur, 0.22));
      const e = easeOutExpo(p);
      return { ...ID, dx: (1 - e) * 30 * dir * amp, a: p > 0 ? 1 : 0 };
    }
    case "wobble": {
      const d = Math.exp(-5.5 * Math.max(0, tau));
      return { ...ID, rot: Math.sin(tau * 46) * 0.22 * d * amp, dx: Math.sin(tau * 62) * 1.8 * d * amp };
    }
    case "anticipate": {
      const wind = Math.min(0.14, dur * 0.35);
      if (tau < wind) {
        const p = tau / wind;
        return { ...ID, dx: -6 * dir * amp * p, sx: 1 + 0.12 * p, sy: 1 - 0.14 * p };
      }
      const p = clamp01((tau - wind) / (dur - wind));
      const e = easeOutCubic(p);
      return { ...ID, dx: lerp(-6 * dir, (o.travel ?? 70) * dir, e) * amp, sx: 1 + 0.1 * (1 - e), sy: 1 - 0.08 * (1 - e) };
    }
    case "breathe": {
      const bpm = o.bpm ?? 120;
      const ph = (Math.max(0, tau) * bpm) / 60;
      const s = 1 + 0.035 * amp * (0.5 + 0.5 * Math.sin(ph * Math.PI * 2));
      return { ...ID, sx: s, sy: 1 / s > 1 ? 1 : 1 + (1 - s) * 0.4 + 0.02 * amp };
    }
    case "glitch-in": {
      const p = clamp01(tau / dur);
      if (p >= 1) return { ...ID };
      const r = mulberry32(((o.seed ?? 7) + Math.floor(tau * 30)) | 0);
      const j = (1 - p) * 9 * amp;
      return { ...ID, dx: (r() - 0.5) * 2 * j, dy: (r() - 0.5) * j * 0.3, a: r() > p * 0.6 ? 1 : 0 };
    }
    case "spin-in": {
      const p = clamp01(tau / dur);
      const e = easeOutBack(p);
      return { ...ID, sx: e, sy: e, rot: (1 - easeOutCubic(p)) * Math.PI * 3 * dir, a: p > 0 ? 1 : 0 };
    }
    case "drop-bounce": {
      const g = (o.height ?? 120) * amp;
      const T = Math.max(0.2, dur);
      if (tau >= T * 1.9) return { ...ID };
      // 3 bounces, each 55% the height of the previous
      const t1 = T * 0.55;
      if (tau < t1) {
        const p = tau / t1;
        return { ...ID, dy: -g * (1 - p * p) };
      }
      let t = tau - t1;
      let h = g * 0.38;
      let len = T * 0.3;
      for (let i = 0; i < 3; i++) {
        if (t < len) {
          const p = t / len;
          return { ...ID, dy: -h * 4 * p * (1 - p), sx: 1 + (i === 0 ? 0.12 : 0.05) * (1 - p), sy: 1 - (i === 0 ? 0.12 : 0.05) * (1 - p) };
        }
        t -= len;
        h *= 0.45;
        len *= 0.7;
      }
      return { ...ID };
    }
    case "exit-shrink": {
      const p = clamp01(tau / dur);
      const e = 1 - p * p;
      return { ...ID, sx: e, sy: e, rot: p * 0.5 * dir, a: p >= 1 ? 0 : 1 };
    }
    default:
      return { ...ID };
  }
}

/** Apply a motion result to a sprite/box: returns {x,y,w,h,rot,a} (centre-anchored). */
export function applyMotion(m, cx, cy, w, h) {
  return { x: cx + m.dx, y: cy + m.dy, w: w * Math.max(0, m.sx), h: h * Math.max(0, m.sy), rot: m.rot, a: m.a };
}

/** Squash & stretch from vertical speed `vy` (px/s): preserves "volume". */
export function squashStretch(vy, k = 0.0012, max = 0.45) {
  const s = Math.max(-max, Math.min(max, Math.abs(vy) * k));
  return { sx: 1 - s * 0.55, sy: 1 + s };
}

// ───────────────────────── beat helpers ─────────────────────────

/** All grid times (seconds) for `bpm` with `sub` subdivisions per beat (4 = 16th notes) up to `dur`. */
export function beatGrid(bpm, dur, sub = 4) {
  const step = 60 / bpm / sub;
  const out = [];
  for (let t = 0; t <= dur + 1e-6; t += step) out.push(Number(t.toFixed(4)));
  return out;
}

/** Nearest grid time and the signed error. */
export function nearestGrid(t, bpm, sub = 4) {
  const step = 60 / bpm / sub;
  const g = Math.round(t / step) * step;
  return { t: Number(g.toFixed(4)), err: Number((t - g).toFixed(4)) };
}

/** Time (s) of bar `bar` (0-based, can be fractional) beat position: `barTime(120, 3.5)` = bar 3, beat 2. */
export function barTime(bpm, bar, beatsPerBar = 4) {
  return (bar * beatsPerBar * 60) / bpm;
}

/** 0..1 position within the current beat. */
export function beatPhase(t, bpm) {
  const b = (t * bpm) / 60;
  return b - Math.floor(b);
}

/** Exponential pulse that re-fires on every beat (1 on the beat, decays). Drive scale/brightness with it. */
export function beatPulse(t, bpm, decay = 7) {
  return Math.exp(-decay * beatPhase(t, bpm) * (60 / bpm));
}

/** Index of the current beat (0-based). */
export function beatIndex(t, bpm) {
  return Math.floor((t * bpm) / 60);
}

/**
 * Hit-stop time warp. `hits` = [{ t, dur }]. Returns warped time: the picture freezes for `dur`
 * seconds at each hit while the music/SFX keep running on the real clock.
 * Use the returned time to drive motion/particles; keep audio-linked flashes on the real time.
 */
export function hitStopTime(t, hits = []) {
  let shift = 0;
  for (const h of hits) {
    if (t >= h.t + h.dur) shift += h.dur;
    else if (t > h.t) return h.t - shift;
  }
  return t - shift;
}

/** Combo escalation: returns multiplier 1..cap that grows each repeat (size/pitch/particles). */
export function escalate(n, step = 0.18, cap = 2.2) {
  return Math.min(cap, 1 + n * step);
}

/** Spring helper re-exported so scenes need one import. */
export { summedSprings };
