#!/usr/bin/env node
/**
 * 8-Bit Science Explainer — Deterministic Retro Chiptune & Pixel SFX Generator
 *
 * Generates crisp, royalty-free 44.1kHz 16-bit mono WAV files into assets/audio/
 * for HyperFrames <audio> tracks (since HyperFrames renders offline from static
 * local audio files — never WebAudio live synth during render!).
 *
 * Run: node engine/sfx-synth.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../assets/audio");
const SR = 44100;

function writeWav(filename, samples) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  const dest = path.join(OUT_DIR, filename);
  fs.writeFileSync(dest, buf);
  console.log(`wrote ${dest} (${(numSamples / SR).toFixed(2)}s)`);
}

function synth(durSec, fn) {
  const n = Math.floor(durSec * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = fn(i / SR, i / n);
  }
  return out;
}

const square = (phase, duty = 0.5) => (((phase % 1) + 1) % 1) < duty ? 1 : -1;
const triangle = (phase) => {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};
const lcgNoise = (idx) => {
  let x = (idx * 1664525 + 1013904223) >>> 0;
  return (x / 2147483648) - 1;
};

// 1. Crisp retro countdown tick (20..19..18)
writeWav("sfx-tick.wav", synth(0.075, (t, p) => {
  const env = Math.exp(-t * 58);
  const freq = 980 - 260 * p;
  return square(t * freq, 0.25) * env * 0.42;
}));

// 2. Bubble / fluid bloop (rising pitch chirp)
writeWav("sfx-bloop.wav", synth(0.16, (t, p) => {
  const env = Math.sin(Math.PI * p) * Math.exp(-t * 10);
  const freq = 320 + 680 * p * p;
  return (Math.sin(2 * Math.PI * t * freq) * 0.65 + triangle(t * freq) * 0.35) * env * 0.55;
}));

// 3. Crisp pop / crack / bubble-born impact
writeWav("sfx-pop.wav", synth(0.14, (t, p) => {
  const env = Math.exp(-t * 36);
  const click = t < 0.015 ? lcgNoise(Math.floor(t * SR)) * (1 - t / 0.015) * 0.7 : 0;
  const body = square(t * (540 * Math.exp(-t * 18) + 110), 0.5) * env * 0.55;
  return (click + body) * 0.85;
}));

// 4. Camera pan / cutaway wipe retro whoosh
writeWav("sfx-whoosh.wav", synth(0.45, (t, p) => {
  const env = Math.sin(Math.PI * p);
  const stepIdx = Math.floor(t * SR / 6); // 8-bit sample-and-hold crushed noise
  const noise = lcgNoise(stepIdx) * 0.32;
  const sweep = triangle(t * (220 + 640 * Math.sin(Math.PI * p))) * 0.3;
  return (noise + sweep) * env * 0.65;
}));

// 5. Positive payoff / X-ray shutter sparkle chime (C5 -> E5 -> G5 -> C6)
writeWav("sfx-chime.wav", synth(0.52, (t) => {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  const idx = Math.min(notes.length - 1, Math.floor(t / 0.085));
  const localT = t - idx * 0.085;
  const env = Math.exp(-localT * 10) * (t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.07));
  return (square(t * notes[idx], 0.25) * 0.55 + triangle(t * notes[idx] * 0.5) * 0.45) * env * 0.48;
}));

// 6. Seamless 32.0s cozy 120 BPM 8-bit chiptune loop bed (C major / A minor playful science groove)
const BPM = 120;
const STEP_S = 60 / BPM / 4; // 0.125s per 16th note (256 steps = exactly 32.0s!)
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const melodyPattern = [
  72, 0, 76, 0, 79, 0, 76, 79, 84, 0, 79, 0, 76, 0, 74, 0,
  69, 0, 72, 0, 76, 0, 72, 76, 79, 0, 76, 0, 74, 0, 72, 0,
  65, 0, 69, 0, 72, 0, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0,
  67, 0, 71, 0, 74, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 0,
];
const bassPattern = [
  48, 0, 48, 0, 55, 0, 48, 0, 48, 0, 55, 0, 52, 0, 55, 0,
  45, 0, 45, 0, 52, 0, 45, 0, 45, 0, 52, 0, 48, 0, 52, 0,
  41, 0, 41, 0, 48, 0, 41, 0, 43, 0, 43, 0, 50, 0, 43, 0,
  43, 0, 47, 0, 50, 0, 43, 0, 47, 0, 50, 0, 55, 0, 50, 0,
];

writeWav("bgm-8bit-science-120bpm-loop.wav", synth(32.0, (t) => {
  const step = Math.floor(t / STEP_S);
  const localT = t - step * STEP_S;
  const mNote = melodyPattern[step % melodyPattern.length];
  const bNote = bassPattern[step % bassPattern.length];

  let lead = 0;
  if (mNote > 0) {
    const env = Math.exp(-localT * 14);
    lead = square(t * midiToHz(mNote), 0.25) * env * 0.14;
  }

  let bass = 0;
  if (bNote > 0) {
    const env = Math.exp(-localT * 9);
    bass = triangle(t * midiToHz(bNote)) * env * 0.24;
  }

  // Soft 8-bit kick on 0, 8 + crisp hi-hat on off-beats
  let perc = 0;
  const beatStep = step % 16;
  if (beatStep === 0 || beatStep === 8) {
    const kFreq = 135 * Math.exp(-localT * 32) + 42;
    perc += Math.sin(2 * Math.PI * localT * kFreq) * Math.exp(-localT * 24) * 0.26;
  }
  if (beatStep % 2 === 1) {
    perc += lcgNoise(Math.floor(t * SR / 3)) * Math.exp(-localT * 75) * 0.055;
  }

  return (lead + bass + perc) * 0.82;
}));
