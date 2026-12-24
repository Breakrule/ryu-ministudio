#!/usr/bin/env node
/**
 * Engineering Pixel — Studio-Grade 150 BPM 8/16-Bit R&B Phonk BGM & SFX Synth (v3)
 *
 * Built from viral 8/16-bit R&B Phonk / Arcade Trap production craft:
 *   - PolyBLEP anti-aliased chip oscillators (zero harsh digital aliasing)
 *   - Real 2nd-order RBJ Biquad Filters (LPF/HPF/BPF) on every instrument bus:
 *       * Hi-hats: 8.5 kHz HPF + 11 kHz sparkle (silky trap sizzle, zero TV static)
 *       * Snare/Clap: 1.9 kHz BPF transient snap + crisp rim body
 *       * Cowbell: 1.15 kHz BPF + warm soft overdrive + lush plate reverb (haunting, never tinny)
 *       * 808 Bass Split: pure clean sub-sine (<90 Hz) + warm tube-saturated mid-grit (90-380 Hz)
 *         -> deep bass-boosted punch on headphones & phone speakers ("not too much")
 *   - Lush 16-bit SNES/Genesis FM Rhodes R&B chords (Em9 -> Cmaj9 -> Am11 -> B7#5) + warm vocal-formant pad
 *   - Rapid NES/GameBoy 32nd-note shimmering chip arpeggios + unforgettable singable 4-bar Earworm Hook
 *   - 14% human hip-hop/R&B swing + velocity dynamics on hi-hat rolls
 *   - Cyclic 2-pass Stereo Schroeder/Moorer Damped Plate Reverb + warm tape master glue
 *   - Exact 150.0 BPM (20 bars = 32.0s) scene-locked drops, tape-stop (1.60-2.65s),
 *     breath silences (2.65-3.20s & 25.15-25.60s), & zero-click cyclic wrap (seam jump: 0/0)!
 *
 * Run: node engine/audio-synth.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../assets/audio");
const SR = 48000;

// ─── DSP PRIMITIVES: RBJ BIQUAD FILTERS, POLYBLEP OSCILLATORS & PLATE REVERB ──

class Biquad {
  constructor(type, freq, q = 0.707, gainDb = 0) {
    this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0;
    this.set(type, freq, q, gainDb);
  }
  set(type, freq, q = 0.707, gainDb = 0) {
    const f = Math.max(20, Math.min(SR * 0.45, freq));
    const w0 = (2 * Math.PI * f) / SR;
    const cw = Math.cos(w0);
    const sw = Math.sin(w0);
    const alpha = sw / (2 * Math.max(0.1, q));
    const A = Math.pow(10, gainDb / 40);
    let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

    if (type === "lpf") {
      b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2;
      a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha;
    } else if (type === "hpf") {
      b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2;
      a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha;
    } else if (type === "bpf") {
      b0 = alpha; b1 = 0; b2 = -alpha;
      a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha;
    } else if (type === "lowshelf") {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * ((A + 1) - (A - 1) * cw + sq);
      b1 = 2 * A * ((A - 1) - (A + 1) * cw);
      b2 = A * ((A + 1) - (A - 1) * cw - sq);
      a0 = (A + 1) + (A - 1) * cw + sq;
      a1 = -2 * ((A - 1) + (A + 1) * cw);
      a2 = (A + 1) + (A - 1) * cw - sq;
    } else if (type === "highshelf") {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * ((A + 1) + (A - 1) * cw + sq);
      b1 = -2 * A * ((A - 1) + (A + 1) * cw);
      b2 = A * ((A + 1) + (A - 1) * cw - sq);
      a0 = (A + 1) - (A - 1) * cw + sq;
      a1 = 2 * ((A - 1) - (A + 1) * cw);
      a2 = (A + 1) - (A - 1) * cw - sq;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  process(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x;
    this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

// Lush Stereo Schroeder/Moorer Damped Plate Reverb (supports cyclic 2-pass wrap!)
class StereoPlateReverb {
  constructor() {
    // Prime-length delay taps at 48kHz (L & R offset for wide silky stereo bloom)
    const combL = [1557, 1617, 1491, 1422, 1277, 1356];
    const combR = [1580, 1640, 1514, 1445, 1300, 1379];
    const apL = [225, 556, 441];
    const apR = [248, 579, 464];
    this.cL = combL.map((n) => ({ buf: new Float32Array(n), idx: 0, lp: 0 }));
    this.cR = combR.map((n) => ({ buf: new Float32Array(n), idx: 0, lp: 0 }));
    this.aL = apL.map((n) => ({ buf: new Float32Array(n), idx: 0 }));
    this.aR = apR.map((n) => ({ buf: new Float32Array(n), idx: 0 }));
    this.hpL = new Biquad("hpf", 240, 0.7);
    this.hpR = new Biquad("hpf", 240, 0.7);
  }
  processSample(inL, inR, feedback = 0.78, damp = 0.42) {
    const monoIn = (inL + inR) * 0.18;
    let oL = 0;
    let oR = 0;
    for (const c of this.cL) {
      const y = c.buf[c.idx];
      c.lp = y * (1 - damp) + c.lp * damp;
      c.buf[c.idx] = monoIn + c.lp * feedback;
      c.idx = (c.idx + 1) % c.buf.length;
      oL += y;
    }
    for (const c of this.cR) {
      const y = c.buf[c.idx];
      c.lp = y * (1 - damp) + c.lp * damp;
      c.buf[c.idx] = monoIn + c.lp * feedback;
      c.idx = (c.idx + 1) % c.buf.length;
      oR += y;
    }
    for (const a of this.aL) {
      const b = a.buf[a.idx];
      const y = -oL + b;
      a.buf[a.idx] = oL + b * 0.5;
      a.idx = (a.idx + 1) % a.buf.length;
      oL = y;
    }
    for (const a of this.aR) {
      const b = a.buf[a.idx];
      const y = -oR + b;
      a.buf[a.idx] = oR + b * 0.5;
      a.idx = (a.idx + 1) % a.buf.length;
      oR = y;
    }
    return [this.hpL.process(oL), this.hpR.process(oR)];
  }
}

// Anti-aliased PolyBLEP correction
function polyBlep(t, dt) {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

function blepPulse(ph, dt, duty = 0.25) {
  const p = ((ph % 1) + 1) % 1;
  let v = p < duty ? 1 : -1;
  v += polyBlep(p, dt);
  v -= polyBlep((p - duty + 1) % 1, dt);
  return v;
}

function blepSaw(ph, dt) {
  const p = ((ph % 1) + 1) % 1;
  return 2 * p - 1 - polyBlep(p, dt);
}

const tri = (ph) => {
  const p = ((ph % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};

// Deterministic seeded noise (zero Math.random)
const hashNoise = (n) => {
  let x = ((n * 1664525 + 1013904223) ^ (n >>> 7)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  return x / 2147483648 - 1;
};

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function fmPluck(t, hz, modRatio = 2.0, modIdx = 2.0, decay = 14.0) {
  const env = Math.exp(-t * decay) * Math.min(1, t / 0.003);
  const mEnv = Math.exp(-t * (decay * 1.8)) * modIdx;
  const mod = Math.sin(2 * Math.PI * hz * modRatio * t) * mEnv;
  return Math.sin(2 * Math.PI * hz * t + mod) * env;
}

function writeStereoWav(filename, left, right) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);

  for (let i = 0; i < n; i++) {
    const sl = Math.tanh(left[i] * 1.02);
    const sr = Math.tanh(right[i] * 1.02);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sl)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sr)) * 32767), 44 + i * 4 + 2);
  }
  const dest = path.join(OUT_DIR, filename);
  fs.writeFileSync(dest, buf);
  console.log(`wrote ${dest} (${(n / SR).toFixed(2)}s stereo 48kHz)`);
}

function synthStereo(durSec, fn) {
  const n = Math.round(durSec * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [l, r] = fn(i / SR, i / n, i);
    L[i] = l;
    R[i] = r;
  }
  return [L, R];
}

// ─── STUDIO VOICES (FILTERED, ANTI-ALIASED, LUSH 16-BIT R&B PHONK) ───────────

// 16-bit SNES/Genesis Lush FM Rhodes Electric Piano
function fmRhodesChordStereo(t, midiNotes, decay = 2.6) {
  const env = Math.exp(-t * decay) * Math.min(1, t / 0.010);
  const tineEnv = Math.exp(-t * 15.0);
  let L = 0;
  let R = 0;
  for (let k = 0; k < midiNotes.length; k++) {
    const hz = midiToHz(midiNotes[k]);
    const trem = 1 + Math.sin(2 * Math.PI * 3.75 * t + k * 0.4) * 0.06; // subtle R&B Rhodes tremolo!
    const modL = Math.sin(2 * Math.PI * hz * 3.0 * t) * 0.65 * tineEnv;
    const modR = Math.sin(2 * Math.PI * hz * 3.003 * t) * 0.65 * tineEnv;
    const vL = (Math.sin(2 * Math.PI * hz * 0.9985 * t + modL) * 0.78 + tri(hz * t) * 0.22) * trem;
    const vR = (Math.sin(2 * Math.PI * hz * 1.0015 * t + modR) * 0.78 + tri(hz * 1.002 * t) * 0.22) * trem;
    const pan = (k / Math.max(1, midiNotes.length - 1)) * 0.56 - 0.28;
    L += vL * (1 - pan);
    R += vR * (1 + pan);
  }
  const norm = 0.24 / Math.sqrt(midiNotes.length);
  return [L * env * norm, R * env * norm];
}

// Silky Late-Night R&B Detuned Pad (gives warm vocal-choir atmosphere under chords!)
function rnbPadStereo(t, midiNotes) {
  let L = 0;
  let R = 0;
  const swell = Math.min(1, t / 0.14);
  for (let k = 0; k < Math.min(4, midiNotes.length); k++) {
    const hz = midiToHz(midiNotes[k]);
    const dt = hz / SR;
    const sL = blepSaw(hz * 0.995 * t, dt) * 0.5 + tri(hz * 1.004 * t) * 0.5;
    const sR = blepSaw(hz * 1.005 * t, dt) * 0.5 + tri(hz * 0.996 * t) * 0.5;
    L += sL;
    R += sR;
  }
  return [L * 0.075 * swell, R * 0.075 * swell];
}

// Iconic Tuned TR-808 Phonk Cowbell raw osc (fed into BPF + warm sat + stereo plate reverb!)
function phonkCowbellRaw(t, hz) {
  const env = Math.exp(-t * 13.5) * Math.min(1, t / 0.002);
  const dt1 = hz / SR;
  const dt2 = (hz * 1.4815) / SR;
  const s1 = blepPulse(hz * t, dt1, 0.5);
  const s2 = blepPulse(hz * 1.4815 * t, dt2, 0.5);
  const body = Math.sin(2 * Math.PI * hz * t) * 0.35;
  return (s1 * 0.42 + s2 * 0.34 + body) * env;
}

// Silky Anti-Aliased 8-Bit R&B Pulse Lead with Expressive Vibrato & Portamento Glow
function chipLeadStereo(t, hz) {
  const env = Math.exp(-t * 6.8) * Math.min(1, t / 0.005);
  const vib = 1 + Math.sin(2 * Math.PI * 5.6 * t) * 0.005 * Math.min(1, t / 0.09);
  const f = hz * vib;
  const dt = f / SR;
  const vL = blepPulse(f * 1.003 * t, dt, 0.25) * 0.40 + tri(f * t) * 0.40 + Math.sin(2 * Math.PI * f * t) * 0.20;
  const vR = blepPulse(f * 0.997 * t, dt, 0.25) * 0.40 + tri(f * 1.002 * t) * 0.40 + Math.sin(2 * Math.PI * f * t) * 0.20;
  return [vL * env, vR * env];
}

// Punchy Trap/Phonk Kick (clean 48Hz chest knock + tight transient)
function trapKick(lt, gain = 0.46) {
  const hz = 175 * Math.exp(-lt * 52) + 46;
  const body = Math.sin(2 * Math.PI * hz * lt) * Math.exp(-lt * 18.5);
  const click = lt < 0.004 ? Math.sin(2 * Math.PI * 2600 * lt) * (1 - lt / 0.004) * 0.28 : 0;
  return Math.tanh((body + click) * 1.30) * gain;
}

// ─── 1. SMOOTH, WARM-FILTERED 150 BPM TRANSITION SFX (BLENDS INTO R&B PHONK!) ─

// A. Memphis vinyl tape-stop slowdown (0.95s)
{
  const lp = new Biquad("lpf", 2400, 0.75);
  let ph1 = 0; let ph2 = 0;
  const [L, R] = synthStereo(0.95, (t, p, i) => {
    const f = 440 * Math.pow(0.08, Math.pow(p, 0.80));
    ph1 += f / SR; ph2 += (f * 1.498) / SR;
    const env = Math.min(1, t / 0.016) * Math.pow(1 - p, 0.65);
    const tone = tri(ph1) * 0.56 + Math.sin(2 * Math.PI * ph2) * 0.24 + Math.sin(2 * Math.PI * ph1 * 0.5) * 0.30;
    const sig = lp.process(tone) * env * 0.32;
    return [sig * 0.96, sig * 1.04];
  });
  writeStereoWav("sfx-tapestop.wav", L, R);
}

// B. X-ray scanner breath slide + soft tactile latch (0.46s)
{
  const bp = new Biquad("bpf", 1800, 1.2);
  const [L, R] = synthStereo(0.46, (t, p, i) => {
    const hiss = bp.process(hashNoise(i)) * Math.sin(Math.PI * p) * 0.26;
    const latch = t < 0.07 ? fmPluck(t, 880, 2.0, 1.6, 26) * 0.28 : 0;
    const sig = hiss + latch;
    return [sig * 1.04, sig * 0.96];
  });
  writeStereoWav("sfx-shell-open.wav", L, R);
}

// C. Tactile muted mechanical tick (0.14s)
{
  const bp = new Biquad("bpf", 1600, 1.2);
  const [L, R] = synthStereo(0.14, (t, p, i) => {
    const snap = t < 0.008 ? bp.process(hashNoise(i)) * (1 - t / 0.008) * 0.36 : 0;
    const body = Math.sin(2 * Math.PI * (260 * Math.exp(-t * 36) + 95) * t) * Math.exp(-t * 44) * 0.24;
    const s = (snap + body) * 0.60;
    return [s, s * 0.96];
  });
  writeStereoWav("sfx-gear-click.wav", L, R);
}

// D. Subtle warm electronic polarity flip pulse (0.24s)
{
  const lp = new Biquad("lpf", 2200, 0.8);
  const [L, R] = synthStereo(0.24, (t) => {
    const chirpHz = 660 + 380 * Math.exp(-t * 20);
    const chirp = lp.process(fmPluck(t, chirpHz, 2.0, 1.4, 22)) * 0.26;
    return [chirp * 1.05, chirp * 0.95];
  });
  writeStereoWav("sfx-spark.wav", L, R);
}

// E. Smooth warm Em9 R&B transition shimmer (0.30s — E4 -> G4 -> B4)
{
  const lp = new Biquad("lpf", 2800, 0.75);
  const notes = [midiToHz(64), midiToHz(67), midiToHz(71)];
  const [L, R] = synthStereo(0.30, (t) => {
    const idx = Math.min(2, Math.floor(t / 0.08));
    const lt = t - idx * 0.08;
    const v = lp.process(fmPluck(lt, notes[idx], 2.0, 1.1, 16)) * 0.22;
    const tail = t > 0.25 ? Math.max(0, 1 - (t - 0.25) / 0.05) : 1;
    const panL = idx === 0 ? 1.08 : idx === 2 ? 0.92 : 1.0;
    const panR = idx === 0 ? 0.92 : idx === 2 ? 1.08 : 1.0;
    return [v * tail * panL, v * tail * panR];
  });
  writeStereoWav("sfx-speedup.wav", L, R);
}

// F. Silky warm stereo swoosh for Bar 18 reverse seal (0.40s)
{
  const bp = new Biquad("bpf", 950, 1.1);
  const [L, R] = synthStereo(0.40, (t, p, i) => {
    bp.set("bpf", 450 + 1600 * Math.sin(Math.PI * p), 1.1);
    const env = Math.sin(Math.PI * p);
    const s = bp.process(hashNoise(i)) * 0.48 * env;
    return [s * (1.16 - 0.32 * p), s * (0.84 + 0.32 * p)];
  });
  writeStereoWav("sfx-whoosh.wav", L, R);
}

// G. Climax Bar 16 Deep Sub-808 Impact + Silky Em9 Air Splash (0.72s)
{
  const hp = new Biquad("hpf", 7200, 0.8);
  const lp = new Biquad("lpf", 2600, 0.75);
  const chord = [52, 55, 59, 62, 66, 71].map(midiToHz); // Warm E3..B4 octave!
  const [L, R] = synthStereo(0.72, (t, p, i) => {
    const subFreq = 135 * Math.exp(-t * 24) + 41.2;
    const boom = Math.tanh(Math.sin(2 * Math.PI * subFreq * t) * 1.32) * Math.exp(-t * 6.0) * 0.38;
    const crash = hp.process(hashNoise(i)) * Math.exp(-t * 6.5) * 0.14;
    let sL = 0, sR = 0;
    for (let k = 0; k < chord.length; k++) {
      const onset = k * 0.022;
      if (t >= onset) {
        const v = fmPluck(t - onset, chord[k], 2.0, 1.0, 10) * 0.13;
        const pan = (k / (chord.length - 1)) * 0.44 - 0.22;
        sL += v * (1 - pan); sR += v * (1 + pan);
      }
    }
    const fade = t > 0.62 ? Math.max(0, 1 - (t - 0.62) / 0.10) : 1;
    return [(boom + crash + lp.process(sL)) * fade, (boom + crash * 0.92 + lp.process(sR)) * fade];
  });
  writeStereoWav("sfx-climax.wav", L, R);
}

// ─── 2. 32.0s STUDIO 150 BPM 8/16-BIT R&B PHONK BGM (20 BARS = 320 STEPS) ────
{
  const DURATION = 32.0;
  const BPM = 150.0;
  const BEAT_S = 60 / BPM;   // 0.400s exact (12 frames @ 30fps)
  const STEP_S = BEAT_S / 4; // 0.100s exact (3 frames @ 30fps)
  const N = Math.round(DURATION * SR);

  // Separate stereo instrument buses for studio-grade per-bus biquad filtering & reverb sends!
  const dryL = new Float32Array(N);  // Kick + 808 Sub (100% punchy tight center)
  const dryR = new Float32Array(N);
  const sendL = new Float32Array(N); // Rhodes + Pad + Cowbell + 8-bit Lead + Snare -> Plate Reverb!
  const sendR = new Float32Array(N);

  const rnbChords = [
    [52, 55, 59, 62, 66], // Em9
    [48, 52, 55, 59, 62], // Cmaj9
    [45, 52, 55, 59, 60], // Am11
    [47, 51, 55, 57, 62], // B7#5 / B7alt (velvet pull into Em9!)
  ];

  // Deep chest-punching 808 roots: E1 (41.2Hz) -> C2 (65.4Hz) -> A1 (55.0Hz) -> B1 (61.7Hz)
  const bassRootMidi = [28, 36, 33, 35];

  // HYPNOTIC, COOL, SPARSE 16-BIT R&B PHONK HOOK (Warm Mid-Register E4-E5 — Smooth & Iconic, Zero Shrill Beeps!)
  // Leaves generous space so the warm 808 glides, lush SNES Rhodes & swung trap hats breathe!
  const earwormHook = [
    // Bar A (Em9): B4 ... G4 .. | F#4 ... E4 .. | G4 ... B4 .. | D5 ....
    71, 0, 0, 67, 0, 0, 66, 0, 64, 0, 0, 67, 0, 0, 71, 0,
    // Bar B (Cmaj9): E5 ... D5 .. | B4 ... G4 .. | A4 ... B4 .. | G4 ....
    76, 0, 0, 74, 0, 0, 71, 0, 67, 0, 0, 69, 0, 0, 71, 0,
    // Bar C (Am11): C5 ... B4 .. | A4 ... G4 .. | E4 ... G4 .. | B4 ....
    72, 0, 0, 71, 0, 0, 69, 0, 67, 0, 0, 64, 0, 0, 67, 0,
    // Bar D (B7alt): F#4 ... D#4 .. | F#4 ... B4 .. | A4 ... G4 F#4 | E4 ....
    66, 0, 0, 63, 0, 0, 66, 0, 71, 0, 0, 69, 0, 67, 66, 0,
  ];

  // Silky muted 16-bit SNES harp/bell background shimmer (warm mid-octave, gentle 16th pace!)
  const nesArps = [
    [59, 62, 66, 67], // Em9 upper voicing
    [55, 59, 62, 64], // Cmaj9
    [55, 59, 60, 64], // Am11
    [57, 59, 63, 66], // B7alt
  ];

  // Per-bus studio biquad filters!
  const hatHpL = new Biquad("hpf", 9200, 0.85);
  const hatHpR = new Biquad("hpf", 9200, 0.85);
  const clapBpL = new Biquad("bpf", 1850, 1.05);
  const clapBpR = new Biquad("bpf", 1850, 1.05);
  const cowBp = new Biquad("bpf", 980, 0.88);        // smooth dark haunting Phonk cowbell!
  const rhodesLpL = new Biquad("lpf", 2400, 0.72);   // lush velvety 16-bit R&B EP warmth!
  const rhodesLpR = new Biquad("lpf", 2400, 0.72);
  const padFormantL = new Biquad("bpf", 840, 1.35);  // warm R&B vocal-choir "ooh/ahh" formant!
  const padFormantR = new Biquad("bpf", 920, 1.35);
  const chipLpL = new Biquad("lpf", 2900, 0.78);     // silky dark retro 16-bit lead (zero buzz!)
  const chipLpR = new Biquad("lpf", 2900, 0.78);
  const arpLpL = new Biquad("lpf", 2200, 0.75);      // soft dreamy SNES harp shimmer!
  const arpLpR = new Biquad("lpf", 2200, 0.75);
  const gritBp = new Biquad("bpf", 165, 0.88);       // warm analog 808 punch band!
  const subLp = new Biquad("lpf", 115, 0.707);       // pure deep 808 chest sub!

  // Stateful 808 bass & chord envelopes
  let bassPhase = 0;
  let bassEnv = 0;
  let bassCurHz = midiToHz(28);
  let bassTargetHz = midiToHz(28);
  let lastBassStep = -1;

  let chordStartT = 0;
  let curChordIdx = 0;
  let lastChordStep = -1;

  // Stateful melodic note tracker so notes ring smoothly across rests instead of chopping at 0.1s!
  let hookStartT = 0;
  let hookNoteMidi = 83;
  let lastHookStep = -1;

  let riserPh = 0;

  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const step = Math.floor(t / STEP_S);
    const lt = t - step * STEP_S;
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;
    const beatT = t % BEAT_S;

    // 14% R&B/Phonk human swing offset on odd 16th steps for hi-hats!
    const swingDelay = stepInBar % 2 === 1 ? STEP_S * 0.14 : 0;
    const hatLt = lt - swingDelay;

    // Exact 20-bar scene timeline:
    const isHook = bar < 2;                // Bar 0 active + Bar 1 tape-stop (1.60..2.65s)
    const isCh01 = bar >= 2 && bar < 6;    // 3.20 -  9.60s (4 bars)
    const isCh02 = bar >= 6 && bar < 10;   // 9.60 - 16.00s (4 bars)
    const isCh03 = bar >= 10 && bar < 14;  // 16.00 - 22.40s (4 bars)
    const isBuild = bar >= 14 && bar < 16; // 22.40 - 25.60s (2 bars -> silence 25.15..25.60s)
    const isClimax = bar >= 16;            // 25.60 - 32.00s (4 bars -> loop 0.00s)

    const cycleBar = isHook ? bar : isCh01 ? bar - 2 : isCh02 ? bar - 6 : isCh03 ? bar - 10 : isBuild ? bar - 14 + 2 : bar - 16;
    const chordIdx = ((cycleBar % 4) + 4) % 4;
    const pIdx = chordIdx * 16 + stepInBar;

    const isTransitionFill = (bar === 5 || bar === 9 || bar === 13) && stepInBar >= 12;
    const isLoopPickup = bar === 19 && stepInBar >= 12;

    // Smooth R&B filter cutoff automation (opens dramatically on Climax, moody & deep on Ch 03 Hall!)
    if (i % 64 === 0) {
      const rhCut = isCh03 ? 1650 : isClimax || isHook ? 3200 : 2500;
      rhodesLpL.set("lpf", rhCut, 0.75);
      rhodesLpR.set("lpf", rhCut, 0.75);
    }

    // ── 1. CLEAN SPLIT BASS-BOOSTED 808 SUB + WARM TUBE MID-GRIT ("NOT TOO MUCH") ──
    const is808Hit =
      !isBuild &&
      !isTransitionFill &&
      (stepInBar === 0 ||
        stepInBar === 6 ||
        stepInBar === 10 ||
        (stepInBar === 14 && (isHook || isCh02 || isClimax || isLoopPickup)));

    if (step !== lastBassStep) {
      lastBassStep = step;
      if (is808Hit) {
        let noteMidi = bassRootMidi[chordIdx];
        if (stepInBar === 14) {
          noteMidi += isLoopPickup ? 12 : 7; // silky R&B Phonk octave/5th glide!
        } else if (stepInBar === 10 && chordIdx === 0) {
          noteMidi = 31; // G1 R&B passing note
        }
        bassTargetHz = midiToHz(noteMidi);
        if (stepInBar === 0) {
          bassCurHz = bassTargetHz * 1.22; // punchy 808 knock transient
          bassEnv = 1.0;
        } else if (stepInBar === 14) {
          bassEnv = Math.max(bassEnv, 0.85); // smooth legato glide!
        } else {
          bassCurHz = bassTargetHz * 1.12;
          bassEnv = 0.92;
        }
      } else if (isTransitionFill && stepInBar === 12) {
        bassTargetHz = midiToHz(bassRootMidi[chordIdx] + 12);
        bassEnv = 0.82;
      }
    }

    const glideRate = stepInBar === 14 || isTransitionFill ? 0.0014 : 0.0095;
    bassCurHz += (bassTargetHz - bassCurHz) * glideRate;
    bassEnv *= isBuild ? 0.9993 : 0.99974; // tight punchy breathing tail!
    bassPhase += bassCurHz / SR;
    if (bassPhase >= 1) bassPhase -= 1;

    // Split bass architecture:
    // (a) Pure sub-sine low-passed < 115 Hz -> deep fat clean chest rumble!
    const pureSub = subLp.process(Math.sin(2 * Math.PI * bassPhase)) * 1.02;
    // (b) Warm tube-saturated mid-harmonics band-passed 90-340 Hz -> cuts cleanly on phone speakers!
    const rawHarm = Math.tanh(
      (Math.sin(2 * Math.PI * bassPhase) +
        Math.sin(2 * Math.PI * bassPhase * 2) * 0.48 +
        tri(bassPhase * 3) * 0.18) * 1.70
    );
    const warmGrit = gritBp.process(rawHarm) * 0.78;
    const bassLevel = isBuild ? 0.16 : isClimax || isHook ? 0.54 : isCh03 ? 0.44 : 0.48;
    const bassOut = (pureSub + warmGrit) * bassEnv * bassLevel;

    // ── 2. PUNCHY KICK + SIDECHAIN PUMP ──
    let kick = 0;
    const isKickStep =
      !isBuild &&
      !isTransitionFill &&
      (stepInBar === 0 || stepInBar === 6 || stepInBar === 10 || ((isClimax || isHook) && stepInBar === 14));
    if (isKickStep) {
      kick = trapKick(lt, stepInBar === 0 ? (isClimax || isHook ? 0.46 : 0.42) : 0.34);
    } else if (!isBuild && !isTransitionFill && (stepInBar === 4 || stepInBar === 12)) {
      kick = trapKick(lt, 0.11); // tight 150 BPM quarter-note pocket feel!
    } else if (isBuild && stepInBar % 4 === 0 && t < 24.4) {
      kick = trapKick(lt, 0.24);
    }

    // Lush modern R&B sidechain ducking on every kick hit
    const duck = isKickStep ? 1.0 - 0.54 * Math.exp(-lt * 15.0) : 1.0 - 0.15 * Math.exp(-beatT * 14.0);

    // ── 3. LUSH 16-BIT FM RHODES + WARM VOCAL-FORMANT R&B PAD ──
    if (step !== lastChordStep) {
      lastChordStep = step;
      if (!isBuild && (stepInBar === 0 || stepInBar === 10)) {
        chordStartT = t;
        curChordIdx = chordIdx;
      }
    }
    let melL = 0;
    let melR = 0;
    if (!isBuild) {
      const cAge = Math.max(0, t - chordStartT);
      const [rL, rR] = fmRhodesChordStereo(cAge, rnbChords[curChordIdx], isCh03 ? 2.1 : 2.7);
      const [pL, pR] = rnbPadStereo(cAge, rnbChords[curChordIdx]);
      const cGain = isCh03 ? 0.56 : isClimax ? 0.48 : 0.44;
      melL += (rhodesLpL.process(rL) * cGain + padFormantL.process(pL) * 0.55) * duck;
      melR += (rhodesLpR.process(rR) * cGain + padFormantR.process(pR) * 0.55) * duck;
    }

    // ── 4. HYPNOTIC WARM-REGISTER EARWORM HOOK (Cowbell + Silky 16-Bit Pulse!) ──
    if (step !== lastHookStep) {
      lastHookStep = step;
      const nMidi = earwormHook[pIdx];
      if (nMidi > 0) {
        hookNoteMidi = nMidi;
        hookStartT = t;
      }
    }
    const hAge = Math.max(0, t - hookStartT);
    const hookHz = midiToHz(hookNoteMidi);

    // (a) Iconic Dark Band-Passed Melodic Phonk Cowbell (Hook, Ch 02, Climax!)
    if ((isHook || isCh02 || isClimax) && !isTransitionFill && !isBuild) {
      const cbRaw = phonkCowbellRaw(hAge, hookHz); // warm E4-E5 haunting Memphis cowbell!
      const cbFilt = Math.tanh(cowBp.process(cbRaw) * 1.80) * (isClimax ? 0.34 : isHook ? 0.30 : 0.28) * duck;
      melL += cbFilt * 1.07;
      melR += cbFilt * 0.93;
    }

    // (b) Silky Low-Passed 8/16-Bit R&B Pulse Lead (Ch 01, Ch 03, Climax Warm Harmony!)
    if ((isCh01 || isCh03 || isClimax) && !isTransitionFill && !isBuild) {
      const [lL, lR] = chipLeadStereo(hAge, hookHz);
      const lGain = isClimax ? 0.20 : isCh01 ? 0.24 : 0.22;
      melL += chipLpL.process(lL) * lGain * duck;
      melR += chipLpR.process(lR) * lGain * duck;
    }

    // ── 5. SOFT DREAMY 16-BIT SNES HARP/BELL SHIMMER (Ch 02, Build, Climax — Gently Tucked!) ──
    if (isCh02 || isBuild || isClimax) {
      const aSet = nesArps[chordIdx];
      const aMidi = aSet[stepInBar % 4] + (isBuild ? 12 : 0);
      const aHz = midiToHz(aMidi);
      const aRaw = fmPluck(lt, aHz, 2.0, 1.0, 16.0) * (isBuild ? 0.14 : isClimax ? 0.085 : 0.075) * duck;
      const pan = stepInBar % 2 === 0 ? 0.28 : -0.28;
      melL += arpLpL.process(aRaw * (1 - pan));
      melR += arpLpR.process(aRaw * (1 + pan));
    }

    // ── 6. SUBTLE SCENE-LOCKED MECHANICAL ACCENTS ──
    if (isCh02 && (stepInBar === 0 || stepInBar === 8)) {
      const pol = fmPluck(lt, stepInBar === 0 ? midiToHz(76) : midiToHz(71), 2.0, 1.4, 24) * 0.085;
      melL += pol * (stepInBar === 0 ? 1.18 : 0.82);
      melR += pol * (stepInBar === 0 ? 0.82 : 1.18);
    }
    if (isCh03 && stepInBar % 4 === 0 && !isTransitionFill) {
      const hp = fmPluck(lt, midiToHz(79), 2.0, 1.2, 28) * 0.08;
      melL += hp * 0.88;
      melR += hp * 1.12;
    }

    // ── 7. BAR 14-15 SMOOTH FILTERED R&B SWELL RISER INTO CLIMAX DROP (22.40..25.15s) ──
    if (isBuild && t < 25.15) {
      const u = (t - 22.4) / (25.15 - 22.4);
      const [pL, pR] = rnbPadStereo(t - 22.4, rnbChords[3]); // warm B7alt tension chord swell!
      const swellGain = (0.35 + 1.35 * u * u);
      melL += rhodesLpL.process(pL) * swellGain;
      melR += rhodesLpR.process(pR) * swellGain;
      const rHz = 110.0 * Math.pow(2.5, u * u);
      riserPh += rHz / SR;
      const rSig = tri(riserPh) * (0.02 + 0.10 * u * u);
      melL += rSig * 0.94;
      melR += rSig * 1.06;
    }

    // ── 8. FILTERED STUDIO TRAP / R&B PHONK DRUMS (WITH 14% HUMAN SWING!) ──
    let snL = 0, snR = 0, htL = 0, htR = 0;

    const triggerClap = (tLoc, g) => {
      const body = Math.sin(2 * Math.PI * (235 * Math.exp(-tLoc * 34) + 170) * tLoc) * Math.exp(-tLoc * 30) * 0.42;
      const rim = fmPluck(tLoc, 940, 2.2, 1.6, 44) * 0.22;
      const burst =
        (tLoc < 0.007 ? 1.0 : 0) +
        (tLoc >= 0.009 && tLoc < 0.017 ? 0.85 : 0) +
        (tLoc >= 0.019 && tLoc < 0.026 ? 0.65 : 0) +
        Math.exp(-tLoc * 24) * 0.80;
      const cL = clapBpL.process(hashNoise(i) * burst) * 1.35;
      const cR = clapBpR.process(hashNoise(i + 733) * burst) * 1.35;
      return [(body + rim + cL) * g, (body + rim + cR) * g];
    };

    if (isBuild) {
      // Clean accelerating trap snare build (1/4 -> 1/8 -> 1/16) — zero chaotic cowbell spam!
      const u = Math.min(1, (t - 22.4) / (25.15 - 22.4));
      const div = u < 0.40 ? 4 : u < 0.74 ? 2 : 1;
      if (stepInBar % div === 0) {
        const [sL, sR] = triggerClap(lt, 0.12 + 0.22 * u);
        snL += sL; snR += sR;
      }
    } else if (isTransitionFill) {
      const fillIdx = stepInBar - 12;
      const [sL, sR] = triggerClap(lt, 0.16 + fillIdx * 0.045);
      const tomHz = [200, 175, 150, 125][fillIdx];
      const tom = Math.sin(2 * Math.PI * (tomHz * Math.exp(-lt * 20) + 65) * lt) * Math.exp(-lt * 24) * 0.20;
      snL += sL + tom; snR += sR + tom;
    } else {
      // Crisp R&B Phonk Snare/Clap on Beat 3 (step 8) + ghost turnaround snap!
      if (stepInBar === 8) {
        const [sL, sR] = triggerClap(lt, isClimax || isHook ? 0.32 : 0.28);
        snL += sL; snR += sR;
      } else if (stepInBar === 15 && (isCh02 || isClimax || isLoopPickup)) {
        const [sL, sR] = triggerClap(lt, 0.13);
        snL += sL; snR += sR;
      } else if (isCh03 && stepInBar === 4) {
        const rim = fmPluck(lt, 1020, 2.2, 1.4, 46) * 0.14;
        snL += rim * 1.12; snR += rim * 0.88;
      }

      // Silky High-Passed Trap Hi-Hats with 14% Swing, Velocity Accents & Crisp 32nd Rolls!
      const isRoll32 = stepInBar === 7 || (stepInBar === 13 && (isHook || isCh02 || isClimax)) || (stepInBar === 14 && isClimax);
      if (isRoll32) {
        const rlt = lt % (STEP_S * 0.5);
        const vel = 0.08 + 0.04 * (lt / STEP_S);
        const h = hashNoise(i) * Math.exp(-rlt * 120) * vel;
        htL += hatHpL.process(h) * 1.15;
        htR += hatHpR.process(hashNoise(i + 53) * Math.exp(-rlt * 120) * vel) * 0.85;
      } else if (stepInBar === 2 || stepInBar === 10) {
        const ohL = hatHpL.process(hashNoise(i) * Math.exp(-lt * 22)) * (isClimax ? 0.11 : 0.088);
        const ohR = hatHpR.process(hashNoise(i + 97) * Math.exp(-lt * 22)) * (isClimax ? 0.11 : 0.088);
        htL += ohL * 0.84; htR += ohR * 1.16;
      } else if (hatLt >= 0 && (stepInBar % 2 === 0 || isHook || isCh02 || isClimax)) {
        const accent = stepInBar % 4 === 0 ? 0.092 : stepInBar % 2 === 0 ? 0.070 : 0.048;
        htL += hatHpL.process(hashNoise(i) * Math.exp(-hatLt * 115)) * accent * 1.08;
        htR += hatHpR.process(hashNoise(i + 31) * Math.exp(-hatLt * 115)) * accent * 0.92;
      }

      // Silky HPF Crash Splash on Major Scene Drops (Bars 0, 2, 6, 10, 16)
      if ((bar === 0 || bar === 2 || bar === 6 || bar === 10 || bar === 16) && stepInBar < 6) {
        const barLt = t - bar * 1.6;
        const cAmt = bar === 16 ? 0.17 : 0.10;
        htL += hatHpL.process(hashNoise(i + 17) * Math.exp(-barLt * 5.8)) * cAmt;
        htR += hatHpR.process(hashNoise(i + 89) * Math.exp(-barLt * 5.8)) * cAmt;
      }
    }

    // Route low-end dry & tight; route melody/chords/snare into Stereo Plate Reverb!
    dryL[i] = bassOut + kick + htL;
    dryR[i] = bassOut + kick + htR;
    sendL[i] = melL + snL;
    sendR[i] = melR + snR;
  }

  // ── CYCLIC 2-PASS STEREO PLATE REVERB (Pre-warm tail at end of 32s -> seamless wrap into 0.0s!) ──
  const plate = new StereoPlateReverb();
  // Pre-warm reverb buffer on the last 2.0s of Bar 18-19 so t = 0.0s opens with lush natural tail!
  const warmN = Math.round(2.0 * SR);
  for (let i = N - warmN; i < N; i++) {
    plate.processSample(sendL[i], sendR[i], 0.78, 0.44);
  }

  const mixL = new Float32Array(N);
  const mixR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const [rvL, rvR] = plate.processSample(sendL[i], sendR[i], 0.78, 0.44);
    mixL[i] = dryL[i] + sendL[i] + rvL * 0.34;
    mixR[i] = dryR[i] + sendR[i] + rvR * 0.34;
  }

  // ── MEMPHIS PHONK VINYL TAPE-STOP DROP ACROSS BAR 1 (1.60..2.65s) ──
  const outL = new Float32Array(mixL);
  const outR = new Float32Array(mixR);
  const dropStart = Math.round(1.60 * SR);
  const dropEnd = Math.round(2.65 * SR);
  const resumeStart = Math.round(3.20 * SR);

  let readPos = dropStart;
  for (let i = dropStart; i < dropEnd; i++) {
    const u = (i - dropStart) / (dropEnd - dropStart);
    const speed = Math.max(0.05, Math.pow(1 - u, 1.55));
    readPos += speed;
    const r0 = Math.min(N - 2, Math.floor(readPos));
    const frac = readPos - r0;
    const env = Math.pow(1 - u, 0.50);
    outL[i] = (mixL[r0] * (1 - frac) + mixL[r0 + 1] * frac) * env;
    outR[i] = (mixR[r0] * (1 - frac) + mixR[r0 + 1] * frac) * env;
  }

  // Carve real 0.55s breath silence 1 (2.65..3.20s) + 0.45s pre-climax drop silence 2 (25.15..25.60s)
  const carveSilence = (s0, s1) => {
    const fade = Math.round(0.014 * SR);
    for (let k = 0; k < fade; k++) {
      outL[s0 - fade + k] *= 1 - k / fade;
      outR[s0 - fade + k] *= 1 - k / fade;
    }
    for (let i = s0; i < s1; i++) {
      outL[i] = 0; outR[i] = 0;
    }
    for (let k = 0; k < fade; k++) {
      outL[s1 + k] *= k / fade;
      outR[s1 + k] *= k / fade;
    }
  };
  carveSilence(dropEnd, resumeStart);
  carveSilence(Math.round(25.15 * SR), Math.round(25.60 * SR));

  // Warm analog master bus EQ sheen (+2.2 dB warm low-shelf @ 75 Hz, +1.5 dB silky air @ 9 kHz)
  const lowShelfL = new Biquad("lowshelf", 75, 0.7, 2.2);
  const lowShelfR = new Biquad("lowshelf", 75, 0.7, 2.2);
  const airShelfL = new Biquad("highshelf", 9000, 0.7, 1.5);
  const airShelfR = new Biquad("highshelf", 9000, 0.7, 1.5);

  // Pre-warm master EQ over last 0.1s for zero loop-edge filter transient
  for (let i = N - 4800; i < N; i++) {
    airShelfL.process(lowShelfL.process(outL[i]));
    airShelfR.process(lowShelfR.process(outR[i]));
  }
  for (let i = 0; i < N; i++) {
    outL[i] = airShelfL.process(lowShelfL.process(outL[i]));
    outR[i] = airShelfR.process(lowShelfR.process(outR[i]));
  }

  // Zero-click cyclic boundary stitch (preserves 100% of Beat-0 808/kick & Bar-19 reverb tail!)
  const seamN = 96;
  const dL = outL[0] - outL[N - 1];
  const dR = outR[0] - outR[N - 1];
  for (let k = 0; k < seamN; k++) {
    const w = 0.5 * (1 - k / seamN);
    outL[N - 1 - k] += dL * w;
    outR[N - 1 - k] += dR * w;
    outL[k] -= dL * w;
    outR[k] -= dR * w;
  }

  writeStereoWav("bgm-engineering-150bpm-loop.wav", outL, outR);
}
