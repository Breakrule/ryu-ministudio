// Pure helpers of time. Nothing here keeps state between frames, so frames can render in any order.

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, u) => a + (b - a) * u;
// Smoothstep: soft start and stop.
export const sm = (x) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
// Cubic in-out.
export const ease = (x) => { const u = clamp01(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

// 0 -> 1 over [a, a+fade], back to 0 over [b-fade, b]. For things that appear and leave.
export const pulse = (t, a, b, fade = 0.2) => sm((t - a) / fade) * (1 - sm((t - b + fade) / fade));
// The largest pulse over several [a, b] windows.
export const windows = (t, wins, fade = 0.18) => Math.max(0, ...wins.map(([a, b]) => pulse(t, a, b, fade)));

// Damped spring step response, closed form: 0 at dt<=0, settles at 1.
// f = frequency in Hz, z = damping ratio (0.4–0.6 playful, 0.7–0.85 calm).
export function spring(dt, f = 2.2, z = 0.55) {
  if (dt <= 0) return 0;
  const w = 2 * Math.PI * f;
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + ((z * w) / wd) * Math.sin(wd * dt));
  }
  return 1 - Math.exp(-w * dt) * (1 + w * dt);
}

// Seeded hash in [0, 1): use instead of Math.random().
export const hash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// Piecewise curve through [t, value] points with smoothstep between them.
// keys: [[0, 6], [0.1, 6], [1.2, 3.6], ...]
export function curve(keys, t, shape = sm) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t < t1) return lerp(v0, v1, shape((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
