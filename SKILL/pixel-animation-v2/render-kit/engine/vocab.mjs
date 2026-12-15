/**
 * vocab.mjs — single source of truth for the directing vocabulary.
 * Pure data (no imports) so both the browser engine (motion.js) and Node gates
 * (scripts/check-directing.mjs) read the exact same lists.
 */

export const MOTION_PRESETS = [
  "pop",
  "slam",
  "float",
  "snap",
  "wobble",
  "anticipate",
  "breathe",
  "glitch-in",
  "spin-in",
  "drop-bounce",
  "exit-shrink",
];

/** What the beat DOES to the viewer. */
export const ACTION_VERBS = [
  "reveal",
  "slam",
  "split",
  "merge",
  "collect",
  "zoom",
  "count",
  "compare",
  "transform",
  "break",
  "build",
  "chase",
  "reward",
  "warn",
  "reset",
];

/** Framing. */
export const SHOT_TYPES = ["wide", "medium", "macro", "insert", "cutaway", "topdown", "split", "title"];

/** Camera moves (neighbouring shots must differ in shot+camera). */
export const CAMERA_MOVES = ["static", "drift", "push-in", "pull-out", "pan", "whip", "orbit-fake", "shake", "punch"];

export const PARTICLE_NAMES = ["burst", "confetti", "sparks", "dust", "coinBurst", "stars", "embers", "smoke", "bubbles"];

/** Every named effect a shot may declare in `fx[]`. */
export const FX_NAMES = [
  ...PARTICLE_NAMES,
  "shockwave",
  "speedlines",
  "sunburst",
  "flash",
  "impactstar",
  "trail",
  "crt",
  "glitch",
  "mosaic",
  "disintegrate",
  "palettecycle",
  "hitstop",
  "shake",
];

/** Actions that may legitimately land the hero payoff. */
export const PAYOFF_ACTIONS = ["slam", "reward", "reveal", "transform", "break", "compare", "merge"];