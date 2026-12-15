// Generic stage runtime. The episode supplies a model (3D parts + how they move) and a state
// (the numbers: what the HUD shows). build.py supplies the timed data (labels, camera keys, HUD
// config) as JSON in #bd-data. Every frame is draw(t): nothing carries over between frames.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/+esm";
import { makeKit, makeRenderer } from "./look.js";
import { makeCameraPath } from "./camera.js";
import { sm, spring, windows } from "./motion.js";

export function run({ model, state }) {
  const host = window.__bedah;
  const data = JSON.parse(document.getElementById("bd-data").textContent);
  const W = 1080, H = 1920;

  const renderer = makeRenderer(document.getElementById("bd-canvas"), { W, H, pixelRatio: data.pixelRatio ?? 2, clear: 0xf4f4f1 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(data.fov ?? 28, W / H, data.near ?? 0.1, data.far ?? 300);
  // Push the picture up so the subject sits between the HUD and the captions.
  camera.setViewOffset(W, H, 0, data.viewOffsetY ?? 150, W, H);
  const K = makeKit(scene, { W, H });
  if (state && state.init) state.init(data);
  const M = model.build(K, { camera, data }) || {};
  const anchors = M.anchors || {};
  const camPath = makeCameraPath(data.camera, { zoom: data.zoom ?? 1 });

  // ---- labels: pills pinned to 3D anchors ----
  const labelHost = document.getElementById("bd-labels");
  const labels = (data.labels || []).map((L) => {
    const el = document.createElement("div");
    el.className = "bd-label";
    el.textContent = L.side === "R" ? "← " + L.text : L.text + " →";
    labelHost.appendChild(el);
    if (!anchors[L.anchor]) console.warn("label anchor missing:", L.anchor);
    return { ...L, el };
  });
  const v = new THREE.Vector3();
  const toScreen = (p) => { v.copy(p).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };

  // ---- 2D clips animated from t (titles, stickers, cards, badges) ----
  const clipsOf = (sel) => [...document.querySelectorAll(sel)].map((el) => ({
    el, inner: el.firstElementChild, s: parseFloat(el.dataset.start), d: parseFloat(el.dataset.duration),
  }));
  const titles = clipsOf(".bd-title"), stickers = clipsOf(".bd-sticker"), cards = clipsOf(".bd-card"), badges = clipsOf(".bd-badge");

  // ---- HUD ----
  const numEl = document.getElementById("bd-num-v").firstChild, unitEl = document.getElementById("bd-unit");
  const pill = document.getElementById("bd-pill"), sub = document.getElementById("bd-sub");
  const spark = document.getElementById("bd-spark-line"), dot = document.getElementById("bd-spark-dot");
  const hudCfg = data.hud || {};
  unitEl.textContent = hudCfg.unit || "";
  const fmt = (x) => x.toFixed(hudCfg.decimals ?? 1).replace(".", ",");
  const lo = hudCfg.min ?? 0, hi = hudCfg.max ?? 1;
  const ySpark = (x) => 4 + (1 - (x - lo) / (hi - lo || 1)) * 50;

  function draw(t) {
    if (M.update) M.update(t);
    camPath(camera, t);
    scene.updateMatrixWorld();
    renderer.render(scene, camera);

    for (const L of labels) {
      let a = windows(t, L.wins);
      if (a <= 0 || !anchors[L.anchor]) { L.el.style.opacity = "0"; continue; }
      const [x, y] = toScreen(anchors[L.anchor]());
      // a label only lives in the stage band: never over the title/HUD or in the caption band
      a *= sm((y - (data.bandTop ?? 500)) / 50) * sm(((data.bandBottom ?? 1170) - y) / 50);
      L.el.style.opacity = a.toFixed(3);
      const w = L.el.offsetWidth, hh = L.el.offsetHeight;
      const lx = L.side === "R" ? x + 18 : x - w - 18;
      // sub-pixel: whole pixels make labels step against the smooth 3D drift
      L.el.style.transform = `translate3d(${lx.toFixed(2)}px, ${(y - hh / 2).toFixed(2)}px, 0)`;
    }

    for (const c of titles) {
      const into = sm((t - c.s) / 0.22), out = c.s + c.d < data.duration - 0.1 ? sm((t - (c.s + c.d - 0.14)) / 0.14) : 0;
      c.inner.style.opacity = (into * (1 - out)).toFixed(3);
      c.inner.style.transform = `translateY(${(26 * (1 - into) - 14 * out).toFixed(2)}px)`;
    }
    stickers.forEach((c, i) => {
      const k = spring(t - c.s, 2.6, 0.42), out = sm((t - (c.s + c.d - 0.2)) / 0.18);
      const rot = (i % 2 ? 8 : -9) * (1 + 1.2 * (1 - k));
      c.inner.style.opacity = (Math.min(1, (t - c.s) / 0.06) * (1 - out)).toFixed(3);
      c.inner.style.transform = `translateY(${(-30 * out).toFixed(2)}px) scale(${(0.35 + 0.65 * k + 0.12 * out).toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
    });
    for (const c of cards) {
      const k = spring(t - c.s, 2.0, 0.7), out = sm((t - (c.s + c.d - 0.2)) / 0.18);
      c.inner.style.opacity = (Math.min(1, (t - c.s) / 0.12) * (1 - out)).toFixed(3);
      c.inner.style.transform = `translateY(${(30 * (1 - k) - 16 * out).toFixed(2)}px) scale(${(0.96 + 0.04 * k).toFixed(4)})`;
    }
    for (const c of badges) c.inner.style.opacity = (sm((t - c.s) / 0.12) * (1 - sm((t - (c.s + c.d - 0.12)) / 0.12))).toFixed(3);

    if (state && state.hud) {
      const h = state.hud(t);
      numEl.nodeValue = h.text ?? fmt(h.value);
      pill.textContent = h.status;
      pill.style.background = h.color;
      sub.textContent = h.sub || "";
      const P = [];
      for (let i = 0; i <= 40; i++) {
        const tt = Math.max(0, t - 10 + (i / 40) * 10);
        P.push(`${((i / 40) * 300).toFixed(1)},${ySpark(state.hud(tt).value).toFixed(1)}`);
      }
      spark.setAttribute("points", P.join(" "));
      spark.setAttribute("stroke", h.color);
      dot.setAttribute("cy", ySpark(h.value).toFixed(1));
      dot.setAttribute("fill", h.color);
    }
  }

  host.render = draw;
  draw(0);
  host.ready();
}
