import * as THREE from './lib/three.module.js';
import { W, H, createRenderer, ease, clamp } from './render.js';
import { drawHud, drawCallout, drawShock } from './hud.js';
import { buildScene } from './scene.js';

const ready = (async () => {
  const b = await (await fetch('storyboard.json')).json();
  await Promise.all(['Head', 'Body', 'Mono'].map(f => document.fonts.load(`40px ${f}`)));
  const g = document.getElementById('out').getContext('2d');
  const R = createRenderer(), world = buildScene(R.renderer);
  const cam = new THREE.PerspectiveCamera(32, W / H, 1, 80);
  const D = b.duration, FPS = 30, N = Math.round(D * FPS);
  const at = (list, t) => { let c = list[0]; for (const e of list) if (e.t <= t) c = e; return c; };
  // phase keys [time, cycles]: the director decides which part of the cycle each step shows
  const P = b.phase, phase = new Float64Array(N + 1);
  for (let i = 0, k = 0; i <= N; i++) { const t = i / FPS; while (k < P.length - 2 && t >= P[k + 1][0]) k++;
    phase[i] = P[k][1] + (P[k + 1][1] - P[k][1]) * (t - P[k][0]) / (P[k + 1][0] - P[k][0]); }
  const steps = b.titles.filter(x => x.step).map((x, i, a) => ({ t: x.t, end: a[i + 1] ? a[i + 1].t : b.cutaway[1] }));

  const camAt = t => {
    const k = b.camera; let i = 0; while (i < k.length - 2 && t >= k[i + 1].t) i++;
    const A = k[i], B = k[i + 1], u = (t - A.t) / (B.t - A.t), e = u * 0.18 + ease(u) * 0.82;   // eased, never fully frozen
    const mix = n => Array.isArray(A[n]) ? A[n].map((v, j) => v + (B[n][j] - v) * e) : A[n] + (B[n] - A[n]) * e;
    return { pos: mix('pos'), look: mix('look'), focus: mix('focus'), aperture: mix('aperture') };
  };

  function render(time) {
    const t = clamp(time, 0, D - 1e-4), f = Math.round(t * FPS), sp = at(b.speed, t), c = camAt(t);
    const stepAge = sp.t === 0 ? 9 : t - sp.t;
    const cut = ease((t - b.cutaway[0]) / 0.8) - ease((t - b.cutaway[1]) / 0.8);
    world.update({ t, phase: phase[f] % 1, cut, duration: D });
    // shake and flash on impacts; handheld drift that closes with the loop
    let shake = 0, flash = 0;
    for (const h of b.bursts) { const a = t - h.t; if (a >= 0 && a < 0.4) shake = Math.max(shake, (1 - a / 0.4) ** 2); }
    for (const x of b.cutaway) flash = Math.max(flash, 0.55 * clamp(1 - Math.abs(t - x - 0.4) / 0.14));
    const w = t / D * Math.PI * 2;
    cam.position.set(c.pos[0] + 0.12 * Math.sin(w * 3) + shake * 0.09 * Math.sin(t * 83), c.pos[1] + 0.09 * Math.sin(w * 5) + shake * 0.09 * Math.sin(t * 97), c.pos[2]);
    cam.lookAt(...c.look); cam.updateMatrixWorld();
    R.render(world.scene, cam, { focus: c.focus, aperture: c.aperture, haze: new THREE.Color(cut < 0.5 ? '#1c2b4a' : '#0a1026'),
      shaft: cut < 0.5 ? 1.2 : 0.5, ca: Math.max(shake, clamp(1 - stepAge / 0.2)), time: Math.sin(w) * 3, flash });
    g.imageSmoothingEnabled = false; g.drawImage(R.canvas, 0, 0, W * 2, H * 2);

    const proj = n => { const v = world.anchors[n].getWorldPosition(new THREE.Vector3()).project(cam); return [(v.x + 1) * W, (1 - v.y) * H]; };
    for (const h of b.bursts) drawShock(g, ...proj(h.anchor), t - h.t);
    for (const l of b.labels) if (t >= l.t && t < l.end) drawCallout(g, l, ...proj(l.anchor), t - l.t);
    const title = at(b.titles, t);
    const rate = b.realValue / sp.factor;
    drawHud(g, { t, factor: sp.factor, stepAge, steps, title, titleAge: title.t === 0 || title.loop ? 9 : t - title.t,
      readout: rate >= 10 ? Math.round(rate).toString() : rate.toFixed(2), unit: b.unit, series: b.series, handle: b.handle });
  }
  window.addEventListener('hf-seek', e => render(e.detail.time));
  window.__render = render; render(window.__hfThreeTime || 0);
})();
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady.scene = ready;
