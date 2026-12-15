#!/usr/bin/env node
/**
 * sfx-extra.mjs — 20 additional ORIGINAL procedural SFX (48 kHz stereo 16-bit WAV), zero samples,
 * zero third-party audio, zero licence risk. Deterministic (seeded noise).
 *
 *   node engine/sfx-extra.mjs            # writes assets/audio/sfx-*.wav (does not touch BGM or the 11 base SFX)
 *   node engine/sfx-extra.mjs --list
 *
 * New cues (layered transient + body + tail where it matters):
 *   riser, drop, shatter, glitch, sparkle, levelup, combo-1..4 (rising pitch), zap, thud, swoosh-down,
 *   type, boing, stinger, error, swell, rewind, powerup, blip-up, blip-down
 *
 * After running, `node scripts/sync-timeline.mjs` auto-scans the new WAVs into sfx-peaks.json.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 48000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "../assets/audio");

let seed = 1;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const TAU = Math.PI * 2;
const sq = (ph, d = 0.5) => ((ph % 1) + 1) % 1 < d ? 1 : -1;
const tri = (ph) => 4 * Math.abs((((ph % 1) + 1) % 1) - 0.5) - 1;
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) * d));
const crush = (v, bits) => {
  const q = Math.pow(2, bits - 1);
  return Math.round(v * q) / q;
};

/** Render `fn(t, p)` → sample | [l, r] into stereo Float32 arrays. */
function render(dur, fn, fadeOut = 0.01) {
  const n = Math.round(dur * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const fo = Math.round(fadeOut * SR);
  seed = 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const s = fn(t, i / n);
    let l = Array.isArray(s) ? s[0] : s;
    let r = Array.isArray(s) ? s[1] : s;
    const g = Math.min(1, i / 48) * (i > n - fo ? (n - i) / fo : 1);
    L[i] = Math.max(-1, Math.min(1, l * g));
    R[i] = Math.max(-1, Math.min(1, r * g));
  }
  return [L, R];
}

function writeWav(name, [L, R]) {
  fs.mkdirSync(OUT, { recursive: true });
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVEfmt ", 8);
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
    buf.writeInt16LE(Math.round(L[i] * 32767 * 0.9), 44 + i * 4);
    buf.writeInt16LE(Math.round(R[i] * 32767 * 0.9), 46 + i * 4);
  }
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log(`wrote ${name} (${(n / SR).toFixed(2)}s)`);
}

const pan = (s, p) => [s * (1 - Math.max(0, p)), s * (1 + Math.min(0, p))]; // p -1..1

const CUES = {
  // rising noise + pitch sweep, 1.2s; loudest at the very end (lands on the drop)
  "sfx-riser.wav": () => {
    const d = 1.2;
    let ph = 0;
    let lp = 0;
    return render(d, (t, p) => {
      const f = 180 + 1700 * p * p;
      ph += f / SR;
      lp += (noise() - lp) * (0.05 + 0.6 * p);
      return (0.55 * tri(ph) + 0.55 * lp) * (0.1 + 0.9 * p * p) * 0.8;
    }, 0.02);
  },
  // sub-drop + noise crack
  "sfx-drop.wav": () => {
    let ph = 0;
    return render(0.7, (t) => {
      const f = 38 + 90 * Math.exp(-t * 18);
      ph += f / SR;
      const sub = Math.sin(ph * TAU) * env(t, 0.002, 4.2);
      const crack = noise() * env(t, 0.001, 55) * 0.8;
      return sub * 0.95 + crack;
    });
  },
  // glass-like shatter: dense high clicks + decaying pitched shards
  "sfx-shatter.wav": () =>
    render(0.55, (t) => {
      const click = rnd() < 0.18 * Math.exp(-t * 6) ? noise() : 0;
      const shard = Math.sin(TAU * (2200 + 2600 * Math.floor(t * 40 % 7)) * t) * env(t, 0.001, 22) * 0.18;
      return click * 0.9 + shard + noise() * env(t, 0.001, 30) * 0.5;
    }),
  // digital glitch: stepped random bitcrushed tones
  "sfx-glitch.wav": () => {
    let ph = 0;
    let f = 400;
    return render(0.32, (t) => {
      if (Math.floor(t * 40) !== Math.floor((t - 1 / SR) * 40)) f = 150 + rnd() * 1800;
      ph += f / SR;
      const v = crush(sq(ph, 0.25 + 0.5 * rnd()) * 0.5 + noise() * 0.25, 4);
      return v * (1 - t / 0.32) * 0.8;
    });
  },
  // random high pentatonic twinkles
  "sfx-sparkle.wav": () => {
    const scale = [84, 86, 88, 91, 93, 96];
    const notes = Array.from({ length: 7 }, (_, i) => ({ t0: i * 0.055, hz: midi(scale[(i * 5) % scale.length]), p: i % 2 ? 0.5 : -0.5 }));
    return render(0.75, (t) => {
      let l = 0;
      let r = 0;
      for (const n of notes) {
        const tt = t - n.t0;
        if (tt < 0) continue;
        const s = Math.sin(TAU * n.hz * tt) * env(tt, 0.002, 9) * 0.35;
        const [a, b] = pan(s, n.p);
        l += a;
        r += b;
      }
      return [l, r];
    });
  },
  // 5-note square arpeggio + sustain chord
  "sfx-levelup.wav": () => {
    const seq = [60, 64, 67, 72, 76];
    return render(0.85, (t) => {
      let s = 0;
      seq.forEach((m, i) => {
        const tt = t - i * 0.075;
        if (tt < 0) return;
        s += sq(midi(m) * tt, 0.25) * env(tt, 0.002, i === 4 ? 3 : 14) * 0.2;
      });
      return s;
    });
  },
  "sfx-zap.wav": () => {
    let ph = 0;
    return render(0.22, (t) => {
      ph += (2400 * Math.exp(-t * 14) + 180) / SR;
      return (sq(ph, 0.3) * 0.5 + noise() * 0.35) * env(t, 0.001, 13);
    });
  },
  "sfx-thud.wav": () => {
    let ph = 0;
    return render(0.3, (t) => {
      ph += (95 * Math.exp(-t * 9) + 42) / SR;
      return (Math.sin(ph * TAU) * 0.95 + noise() * 0.25 * env(t, 0.001, 70)) * env(t, 0.002, 11);
    });
  },
  "sfx-swoosh-down.wav": () => {
    let lp = 0;
    let ph = 0;
    return render(0.45, (t, p) => {
      lp += (noise() - lp) * (0.35 * (1 - p) + 0.03);
      ph += (1400 * (1 - p) + 120) / SR;
      return (lp * 0.9 + tri(ph) * 0.18) * Math.sin(Math.PI * Math.min(1, p * 1.4)) * 0.8;
    }, 0.04);
  },
  "sfx-type.wav": () => render(0.045, (t) => (sq(1900 * t, 0.5) * 0.4 + noise() * 0.3) * env(t, 0.0005, 90)),
  "sfx-boing.wav": () => {
    let ph = 0;
    return render(0.5, (t) => {
      ph += (260 + 220 * Math.sin(t * 38) * Math.exp(-t * 6) + 80 * Math.exp(-t * 3)) / SR;
      return tri(ph) * env(t, 0.003, 6.5) * 0.85;
    });
  },
  // positive 2-note stinger (fifth up)
  "sfx-stinger.wav": () =>
    render(0.6, (t) => {
      const a = sq(midi(67) * t, 0.5) * env(t, 0.002, 10) * 0.3;
      const tb = t - 0.11;
      const b = tb > 0 ? sq(midi(74) * tb, 0.25) * env(tb, 0.002, 6) * 0.34 : 0;
      return a + b;
    }),
  "sfx-error.wav": () =>
    render(0.42, (t) => {
      const f = t < 0.18 ? 196 : 147;
      return (sq(f * t, 0.5) * 0.45 + sq(f * 1.005 * t, 0.5) * 0.3) * (Math.floor(t * 28) % 2 ? 1 : 0.55) * env(t, 0.002, 4.5);
    }),
  // pad-like swell for scene breath
  "sfx-swell.wav": () =>
    render(1.0, (t, p) => {
      const v = (Math.sin(TAU * midi(55) * t) + Math.sin(TAU * midi(62) * t) * 0.6 + Math.sin(TAU * midi(67) * t) * 0.5) * Math.sin(Math.PI * p) ** 2;
      return v * 0.28;
    }, 0.05),
  // tape-rewind falling-noise "wind back" for resets / loops
  "sfx-rewind.wav": () => {
    let ph = 0;
    return render(0.55, (t, p) => {
      ph += (2600 * (1 - p) + 200) / SR;
      return (sq(ph, 0.3) * 0.3 + noise() * 0.22) * (1 - p) * 0.9;
    });
  },
  "sfx-powerup.wav": () => {
    let ph = 0;
    return render(0.5, (t, p) => {
      ph += (300 + 1500 * p) / SR;
      return (sq(ph, 0.5) * 0.35 + tri(ph * 2) * 0.2) * Math.min(1, t * 80) * (1 - p * 0.35) * 0.9;
    }, 0.03);
  },
  "sfx-blip-up.wav": () => {
    let ph = 0;
    return render(0.12, (t, p) => {
      ph += (500 + 900 * p) / SR;
      return sq(ph, 0.5) * 0.4 * env(t, 0.001, 18);
    });
  },
  "sfx-blip-down.wav": () => {
    let ph = 0;
    return render(0.12, (t, p) => {
      ph += (1300 - 900 * p) / SR;
      return sq(ph, 0.5) * 0.4 * env(t, 0.001, 18);
    });
  },
};

// Combo ladder: each pickup is a semitone-stepped pentatonic note → pitch rises with escalation
[0, 3, 5, 7].forEach((st, i) => {
  CUES[`sfx-combo-${i + 1}.wav`] = () =>
    render(0.2, (t) => {
      const hz = midi(72 + st);
      return (sq(hz * t, 0.25) * 0.34 + sq(hz * 2 * t, 0.5) * 0.12) * env(t, 0.001, 16);
    });
});

if (process.argv.includes("--list")) {
  console.log(Object.keys(CUES).join("\n"));
} else {
  for (const [name, fn] of Object.entries(CUES)) writeWav(name, fn());
  console.log(`done: ${Object.keys(CUES).length} cues → ${OUT}`);
}
