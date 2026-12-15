#!/usr/bin/env node
/**
 * check-directing.mjs — the "no sloppy animation" gate.
 *
 * Every scene in timeline.json must carry directed `shots[]`. Each shot declares WHAT happens
 * (intent + action verb), HOW it moves (motion preset), WHERE the camera is, and WHICH effects/SFX fire.
 * Untouched defaults fail. Run before coding scenes and again before render:
 *
 *   node scripts/check-directing.mjs [timeline.json] [--strict]
 *
 * Exit code 1 on any error. `--strict` promotes warnings to errors.
 *
 * Shot schema (inside scenes[i].shots[]):
 *   { id, at: "beatName" | seconds, shot, action, motion, camera, hero, intent,
 *     fx?: [...], sfx?: [sfxId...], hold?: seconds, escalates?: true }
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTION_VERBS, CAMERA_MOVES, FX_NAMES, MOTION_PRESETS, PAYOFF_ACTIONS, SHOT_TYPES } from "../engine/vocab.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const strict = args.includes("--strict");
const file = path.resolve(args.find((a) => !a.startsWith("--")) || path.join(__dirname, "../timeline.json"));
const tl = JSON.parse(fs.readFileSync(file, "utf8"));

const errors = [];
const warns = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);

const bpm = Number(tl.meta?.bpm);
const fps = Number(tl.meta?.fps) || 60;
if (!Number.isFinite(bpm) || bpm < 60 || bpm > 200) err(`meta.bpm missing or outside 60–200 (got ${tl.meta?.bpm})`);
const dur = Number(tl.meta?.dur);
const step = 60 / (bpm || 120) / 4; // 16th note grid
const frame = 1 / fps;

const objectIds = new Set((tl.objects || []).map((o) => o.id));
const sfxIds = new Set((tl.sfx || []).map((s) => s.id));

const flat = []; // [{ t, shot, scene }]
for (const sc of tl.scenes || []) {
  const sStart = Number(sc.start);
  const sEnd = Number(sc.end);
  const shots = sc.shots;
  if (!Array.isArray(shots) || shots.length === 0) {
    err(`${sc.id}: no shots[] — every scene must be directed`);
    continue;
  }
  const seenIds = new Set();
  for (const sh of shots) {
    const tag = `${sc.id}/${sh.id || "?"}`;
    if (!sh.id) err(`${tag}: missing id`);
    else if (seenIds.has(sh.id)) err(`${tag}: duplicate shot id`);
    seenIds.add(sh.id);

    let t;
    if (typeof sh.at === "number") t = sh.at;
    else if (typeof sh.at === "string" && sc.beats && typeof sc.beats[sh.at] === "number") t = sc.beats[sh.at];
    else {
      err(`${tag}: "at" must be a number or a beat name defined in scene.beats (got ${JSON.stringify(sh.at)})`);
      continue;
    }
    if (t < sStart - 1e-6 || t > sEnd + 1e-6) err(`${tag}: at=${t}s outside scene ${sStart}–${sEnd}s`);

    if (!SHOT_TYPES.includes(sh.shot)) err(`${tag}: shot "${sh.shot}" not in [${SHOT_TYPES.join(", ")}]`);
    if (!ACTION_VERBS.includes(sh.action)) err(`${tag}: action "${sh.action}" not in [${ACTION_VERBS.join(", ")}]`);
    if (!MOTION_PRESETS.includes(sh.motion)) err(`${tag}: motion "${sh.motion}" not in [${MOTION_PRESETS.join(", ")}]`);
    if (!CAMERA_MOVES.includes(sh.camera)) err(`${tag}: camera "${sh.camera}" not in [${CAMERA_MOVES.join(", ")}]`);
    if (typeof sh.intent !== "string" || sh.intent.trim().length < 12) err(`${tag}: intent must state what the viewer should understand (>= 12 chars)`);
    if (!sh.hero) err(`${tag}: missing hero (the ONE element the eye must land on)`);
    else if (objectIds.size && !objectIds.has(sh.hero)) warn(`${tag}: hero "${sh.hero}" not declared in objects[]`);

    for (const f of sh.fx || []) if (!FX_NAMES.includes(f)) err(`${tag}: unknown fx "${f}" (see engine/vocab.mjs FX_NAMES)`);
    for (const s of sh.sfx || []) if (!sfxIds.has(s)) warn(`${tag}: sfx "${s}" not found in timeline.sfx[]`);

    // Beat grid alignment (16th-note grid, tolerance 1 frame)
    const g = Math.round(t / step) * step;
    const e = Math.abs(t - g);
    if (e > frame * 1.01) warn(`${tag}: at=${t.toFixed(3)}s is ${(e * 1000).toFixed(0)}ms off the ${bpm} BPM 16th grid (nearest ${g.toFixed(3)}s)`);

    // Impact actions should carry feedback (anything that lands should be felt)
    if (["slam", "break", "reward"].includes(sh.action)) {
      if (!(sh.fx || []).length) err(`${tag}: "${sh.action}" must declare at least one fx (particles/shockwave/flash/shake)`);
      if (!(sh.sfx || []).length) err(`${tag}: "${sh.action}" must declare at least one sfx id`);
    }
    flat.push({ t, sh, scene: sc.id, tag });
  }
}

flat.sort((a, b) => a.t - b.t);

// Sameness: adjacent shots may not repeat BOTH shot type and camera move; no 3 identical motions in a row
for (let i = 1; i < flat.length; i++) {
  const a = flat[i - 1].sh;
  const b = flat[i].sh;
  if (a.shot === b.shot && a.camera === b.camera) err(`${flat[i].tag}: same shot+camera ("${b.shot}"/"${b.camera}") as previous shot ${flat[i - 1].tag}`);
  if (i >= 2 && flat[i - 2].sh.motion === a.motion && a.motion === b.motion) warn(`${flat[i].tag}: motion "${b.motion}" used 3 shots in a row`);
}

// Dead air: no directed event for too long
const marks = [0, ...flat.map((f) => f.t), dur].filter(Number.isFinite).sort((a, b) => a - b);
for (let i = 1; i < marks.length; i++) {
  const gap = marks[i] - marks[i - 1];
  if (gap > 4.5) err(`dead air: ${gap.toFixed(1)}s with no directed shot (${marks[i - 1].toFixed(1)}–${marks[i].toFixed(1)}s)`);
  else if (gap > 3.0) warn(`long hold: ${gap.toFixed(1)}s without a new shot (${marks[i - 1].toFixed(1)}–${marks[i].toFixed(1)}s)`);
}

// Variety budget
const distinct = (k) => new Set(flat.map((f) => f.sh[k])).size;
if (flat.length >= 4) {
  if (distinct("motion") < 3) warn(`only ${distinct("motion")} distinct motion presets — aim for >= 3 so it doesn't feel templated`);
  if (distinct("camera") < 3) warn(`only ${distinct("camera")} distinct camera moves — aim for >= 3`);
  if (distinct("shot") < 3) warn(`only ${distinct("shot")} distinct shot types — aim for >= 3`);
  const fxUsed = new Set(flat.flatMap((f) => f.sh.fx || []));
  if (fxUsed.size < 3) warn(`only ${fxUsed.size} distinct fx used — aim for >= 3`);
}

// Hero payoff must be a directed shot with a payoff-class action
const heroT = Number(tl.hero?.t);
if (Number.isFinite(heroT)) {
  const hit = flat.find((f) => Math.abs(f.t - heroT) <= 0.06);
  if (!hit) err(`hero.t=${heroT}s has no directed shot within ±0.06s`);
  else if (!PAYOFF_ACTIONS.includes(hit.sh.action)) err(`hero shot ${hit.tag} action "${hit.sh.action}" is not a payoff action [${PAYOFF_ACTIONS.join(", ")}]`);
} else err("timeline.hero.t missing");

// Pre-payoff silence should precede the payoff shot
if (Number.isFinite(heroT) && !(tl.silences || []).some((s) => Number(s.to) <= heroT + 0.02 && heroT - Number(s.to) <= 0.15)) {
  warn(`no silences[] ends within 150ms before hero.t=${heroT}s (anticipation drop)`);
}

// Loop
if (tl.meta?.loop && flat.length) {
  const first = flat[0];
  const last = flat[flat.length - 1];
  if (first.sh.hero !== last.sh.hero) warn(`loop=true but first hero "${first.sh.hero}" != last hero "${last.sh.hero}" (seamless loop wants a shared hero)`);
}

const report = [
  `check-directing: ${path.relative(process.cwd(), file)}  bpm=${bpm}  shots=${flat.length}`,
  ...errors.map((m) => `  ERROR ${m}`),
  ...warns.map((m) => `  WARN  ${m}`),
  errors.length || (strict && warns.length) ? `FAIL (${errors.length} errors, ${warns.length} warnings)` : `PASS (${errors.length} errors, ${warns.length} warnings)`,
];
console.log(report.join("\n"));
process.exit(errors.length || (strict && warns.length) ? 1 : 0);
