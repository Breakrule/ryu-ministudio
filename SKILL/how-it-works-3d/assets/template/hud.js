// "DEPTH LAB" HUD, vector type at 1080x1920 over the pixel render.
import { clamp, ease, back } from './render.js';
export const C = { ink: '#070a18', paper: '#fff4e2', hot: '#ff7a2f', mint: '#4df2d6', dim: 'rgba(255,244,226,.45)' };
const font = (g, size, fam = 'Head') => (g.font = `${size}px ${fam}`);
function fit(g, str, size, fam, max) { font(g, size, fam); while (g.measureText(str).width > max) font(g, --size, fam); return size; }
function shadow(g, on = true) { g.shadowColor = on ? 'rgba(4,6,16,.9)' : 'transparent'; g.shadowBlur = on ? 18 : 0; g.shadowOffsetY = on ? 4 : 0; }
// words rise out of a mask one after another
function rise(g, str, x, y, size, color, age, delay = 0) {
  let cx = x; g.fillStyle = color;
  str.split(' ').forEach((w, i) => { const k = ease((age - delay - i * 0.07) / 0.35), width = g.measureText(w + ' ').width;
    g.save(); g.beginPath(); g.rect(cx - 20, y - size, width + 40, size * 1.3); g.clip(); g.globalAlpha = clamp(k * 1.5); g.fillText(w, cx, y + (1 - k) * size); g.restore(); cx += width; });
}
export function drawHud(g, s) {
  const grad = g.createLinearGradient(0, 1200, 0, 1920); grad.addColorStop(0, 'rgba(5,7,18,0)'); grad.addColorStop(0.45, 'rgba(5,7,18,.78)'); grad.addColorStop(1, 'rgba(5,7,18,.9)');
  g.fillStyle = grad; g.fillRect(0, 1200, 1080, 720);
  const top = g.createLinearGradient(0, 0, 0, 340); top.addColorStop(0, 'rgba(5,7,18,.82)'); top.addColorStop(1, 'rgba(5,7,18,0)');
  g.fillStyle = top; g.fillRect(0, 0, 1080, 340);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; shadow(g);
  // top: one segment per step, filling as the step plays
  const n = s.steps.length, sw = (920 - (n - 1) * 14) / n;
  s.steps.forEach((st, i) => { const x = 80 + i * (sw + 14), k = clamp((s.t - st.t) / (st.end - st.t));
    g.fillStyle = 'rgba(255,244,226,.22)'; g.fillRect(x, 96, sw, 8); g.fillStyle = C.hot; g.fillRect(x, 96, sw * k, 8); });
  font(g, 26, 'Mono'); g.fillStyle = C.dim; g.fillText(s.series, 80, 146); g.textAlign = 'right'; g.fillText(s.handle, 1000, 146); g.textAlign = 'left';
  // left: time rail. The knob slides down as time slows (log scale)
  const y0 = 560, y1 = 1100, lv = Math.log2(s.factor) / 6, ky = y0 + (y1 - y0) * lv;
  g.fillStyle = 'rgba(255,244,226,.3)'; g.fillRect(58, y0, 4, y1 - y0);
  for (let i = 0; i <= 6; i++) g.fillRect(48, y0 + i * (y1 - y0) / 6 - 2, i % 2 ? 14 : 24, 4);
  g.fillStyle = C.mint; g.fillRect(58, y0, 4, ky - y0);
  g.save(); g.translate(60, ky); g.rotate(Math.PI / 4); const ks = 16 + 8 * (1 - clamp(s.stepAge / 0.25)); g.fillRect(-ks, -ks, ks * 2, ks * 2); g.restore();
  font(g, 24, 'Mono'); g.fillStyle = C.dim; g.fillText('TIME', 34, y0 - 30);
  font(g, 40, 'Mono'); g.fillStyle = C.paper; g.fillText(s.factor > 1 ? `÷${s.factor}` : '×1', 94, ky + 14);
  // lower third: kicker, headline, support line. No boxes.
  const T = s.title, age = s.titleAge;
  g.fillStyle = C.hot; g.fillRect(80, 1398, 64 * ease(age / 0.3), 8);
  font(g, 34, 'Mono'); rise(g, T.kicker, 80, 1380, 40, C.mint, age);
  let y = 1500;
  T.lines.forEach((l, i) => { const size = fit(g, l.t, 108, 'Head', 920); rise(g, l.t, 76, y, size, l.hi ? C.hot : C.paper, age, 0.05 + i * 0.08); y += 108; });
  fit(g, T.sub, 40, 'Body', 920); rise(g, T.sub, 80, y - 34, 44, C.paper, age, 0.22);
  // readout: real-world rate as seen on screen
  g.textAlign = 'right'; font(g, 66, 'Mono'); g.fillStyle = s.factor > 1 ? C.mint : C.paper;
  g.fillText(s.readout, 1000, 232); font(g, 24, 'Mono'); g.fillStyle = C.dim; g.fillText(s.unit, 1000, 268); g.textAlign = 'left';
  shadow(g, false);
}
// reticle + elbow leader + bare text
export function drawCallout(g, l, ax, ay, age) {
  const k = ease(age / 0.3), tx = l.side < 0 ? 150 : 930, ty = ay + l.dy, ex = ax + (tx - ax) * 0.45;
  shadow(g); g.strokeStyle = C.paper; g.lineWidth = 4;
  g.beginPath(); g.arc(ax, ay, Math.max(0, 22 * back(age / 0.25)), -1.57, -1.57 + 6.283 * k); g.stroke();
  g.fillStyle = C.hot; g.beginPath(); g.arc(ax, ay, 7, 0, 7); g.fill();
  const p = ease((age - 0.12) / 0.3); g.beginPath(); g.moveTo(ax + l.side * 22, ay + Math.sign(l.dy) * 6);
  g.lineTo(ax + (ex - ax) * p, ay + (ty - ay) * p); if (p > 0.95) g.lineTo(tx, ty); g.stroke();
  if (p > 0.95) { font(g, 38, 'Head'); g.textAlign = l.side < 0 ? 'left' : 'right'; g.fillStyle = C.paper; g.fillText(l.text, tx, ty - 14);
    font(g, 24, 'Mono'); g.fillStyle = C.mint; g.fillText(l.note, tx, ty + 34); g.textAlign = 'left'; }
  shadow(g, false);
}
export function drawShock(g, x, y, age) {
  if (age < 0 || age > 0.6) return; const k = age / 0.6;
  for (let i = 0; i < 2; i++) { g.strokeStyle = i ? C.hot : C.paper; g.globalAlpha = (1 - k) * 0.9; g.lineWidth = 10 * (1 - k) + 1;
    g.beginPath(); g.arc(x, y, 30 + ease(k - i * 0.12) * 330, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
}
