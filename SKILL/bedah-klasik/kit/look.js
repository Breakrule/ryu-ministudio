// The "bedah" look: soft Lambert shading lit from the upper left, near-black ink on every silhouette
// and crease, hatched section caps, a tiled room. makeKit(scene) returns helpers bound to that scene.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/+esm";
import { LineSegments2 } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/lines/LineSegments2.js/+esm";
import { LineSegmentsGeometry } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/lines/LineSegmentsGeometry.js/+esm";
import { LineMaterial } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/lines/LineMaterial.js/+esm";
import { Line2 } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/lines/Line2.js/+esm";
import { LineGeometry } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/lines/LineGeometry.js/+esm";
import { RoundedBoxGeometry } from "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/geometries/RoundedBoxGeometry.js/+esm";

export { THREE, Line2, LineGeometry };

// Colour code shared by every film: the viewer learns it once.
export const KODE = {
  panas: 0xe5484d,   // heat, electricity
  aman: 0x2a9d5c,    // safe, normal
  magnet: 0x2f6fe4,  // magnetism; also water flow lines
  fokus: 0xffc21a,   // "this part, now"
  lebih: 0xff7a1a,   // hotter than it should be
};

export function makeRenderer(canvas, { W = 1080, H = 1920, pixelRatio = 2, clear = 0xf4f4f1 } = {}) {
  // pixelRatio 2 supersamples: HyperFrames captures at scale 1, so Chrome shrinks the buffer and every
  // edge and line comes out smooth. Line widths stay in CSS pixels.
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  r.setPixelRatio(pixelRatio);
  r.setSize(W, H, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(clear, 1);
  return r;
}

export function makeKit(scene, { W = 1080, H = 1920, lineWidth = 4.2, ink = 0x15171b } = {}) {
  // Key from the upper left, as in the references: tops bright, right-hand sides in shade.
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8d939c, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(-5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 40;
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
  fill.position.set(6, 2, 4);
  scene.add(fill);

  const INK = ink, LW = lineWidth;
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const lineMat = (color, width = LW, o = {}) => {
    const m = new LineMaterial({ color, linewidth: width, worldUnits: false, ...o });
    m.resolution.set(W, H);
    return m;
  };
  const inkRGB = new THREE.Color(INK);
  // Silhouette hull: back faces pushed out along the normal by a constant number of pixels.
  const hullMat = (px = LW) => new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true,
    uniforms: { px: { value: px }, res: { value: new THREE.Vector2(W, H) }, op: { value: 1 }, ink: { value: inkRGB } },
    vertexShader: `uniform float px; uniform vec2 res;
      void main(){ vec4 c = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        vec3 n = normalize(normalMatrix * normal); vec2 d = (projectionMatrix * vec4(n,0.0)).xy;
        float l = length(d); if (l > 1e-5) c.xy += d / l * (px * 2.0 / res) * c.w; gl_Position = c; }`,
    fragmentShader: `uniform float op; uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, op); }`,
  });
  const canvasTex = (w, h, draw, repeat) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };

  // part(): a mesh with ink. edges = crease lines (flat faces), hull = silhouette (round things).
  function part(geo, color, { pos = [0, 0, 0], rot = null, hull = false, edges = true, edgeAngle = 30, mat: m0 = null, parent = scene, lineW = LW, name = null } = {}) {
    const m = new THREE.Mesh(geo, m0 || mat(color));
    m.castShadow = true;
    m.receiveShadow = true;
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (name) m.name = name;
    if (edges) {
      const eg = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, edgeAngle));
      const ls = new LineSegments2(eg, lineMat(INK, lineW));
      m.add(ls);
      m.userData.edge = ls;
    }
    if (hull) {
      const h = new THREE.Mesh(geo, hullMat(lineW));
      m.add(h);
      m.userData.hull = h;
    }
    parent.add(m);
    return m;
  }
  const group = (pos = [0, 0, 0], parent = scene) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (rt, rb, h, s = 40) => new THREE.CylinderGeometry(rt, rb, h, s);
  const sphere = (r, s = 40) => new THREE.SphereGeometry(r, s, Math.round(s * 0.6));
  // Flat ring lying in the XZ plane (a seat, a gasket, a rib).
  const ring = (r, tube, color, pos, o = {}) => {
    const g = part(new THREE.TorusGeometry(r, tube, 10, 40), color, { pos, edges: false, hull: true, lineW: 3, ...o });
    g.rotation.x = Math.PI / 2;
    return g;
  };
  // Lathe: a 2D profile [[r, y], ...] spun around Y (bowls, bottles, pots, pistons).
  const lathe = (profile, segments = 56) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  // Extrude: a 2D outline [[x, y], ...] given depth (gears, brackets, blades). Centered on Z.
  const extrude = (outline, depth, { bevel = 0.01 } = {}) => {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  // Tube along points (hoses, cables, bent pipes).
  const tube = (points, r, { segments = 64, closed = false } = {}) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, r, 16, closed);

  // ---- room ----
  const tiles = (base, grout, n, aspect = 40 / 60) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = grout; g.lineWidth = 6;
    g.strokeRect(0, 0, w, h);
  }, [n, n * aspect]);
  // scale: room size multiplier for objects modelled in other units (1 = a 10 cm unit; 10 for 1 cm units)
  function room({ wallZ = -1, floorY = -3.6, scale = 1, wall = ["#dcd8cd", "#c3bdb0"], floor = ["#bdbab2", "#a7a39a"] } = {}) {
    part(new THREE.PlaneGeometry(60 * scale, 40 * scale), 0xffffff, { pos: [0, floorY + 7.6 * scale, wallZ], edges: false, mat: mat(0xffffff, { map: tiles(wall[0], wall[1], 40) }) });
    const f = part(new THREE.PlaneGeometry(60 * scale, 40 * scale), 0xffffff, { pos: [0, floorY, wallZ + 11 * scale], edges: false, mat: mat(0xffffff, { map: tiles(floor[0], floor[1], 30) }) });
    f.rotation.x = -Math.PI / 2;
  }

  // ---- section caps: where an object is cut open ----
  const hatch = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = "#aab4c0"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8793a2"; g.lineWidth = 7;
    for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(k * 48, h); g.lineTo(k * 48 + h, 0); g.stroke(); }
  }, [1, 1]);
  const cutMat = mat(0xffffff, { map: hatch });
  // A box wall whose one face is a cut: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z.
  const cutBox = (w, h, d, pos, cutFace, body) => {
    const b = body || mat(0xf2f2ef);
    const mats = [b, b, b, b, b, b];
    mats[cutFace] = cutMat;
    return part(box(w, h, d), 0, { pos, mat: mats });
  };

  // ---- printed text on a surface (spec plates, scales, logos) ----
  function decal(text, { w = 1, h = 0.25, px = 64, color = "#3a3f48", bg = null, font = "700 {px}px Inter, sans-serif", align = "center" } = {}) {
    const cw = 1024, ch = Math.round((cw * h) / w);
    const tex = canvasTex(cw, ch, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); }
      g.fillStyle = color; g.font = font.replace("{px}", px); g.textBaseline = "middle"; g.textAlign = align;
      const lines = String(text).split("\n");
      lines.forEach((l, i) => g.fillText(l, align === "center" ? cw / 2 : 16, ((i + 0.5) * ch) / lines.length));
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    return m;
  }

  // ---- x-ray dashed flow lines (water, air, current), drawn over everything ----
  function flowLine(color = KODE.magnet, width = 5) {
    const m = lineMat(color, width, { dashed: true, dashSize: 0.16, gapSize: 0.12, transparent: true, depthTest: false });
    const l = new Line2(new LineGeometry(), m);
    l.renderOrder = 10;
    scene.add(l);
    l.setPath = (pts, n = 40) => {
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const arr = [];
      for (const p of c.getPoints(n)) arr.push(p.x, p.y, p.z);
      l.geometry.setPositions(arr);
      l.computeLineDistances();
    };
    // amount 0..1, t drives the dash travel
    l.flow = (amount, t, speed = 2.2) => {
      l.material.opacity = amount;
      l.visible = amount > 0.01;
      l.material.dashOffset = -t * speed;
    };
    return l;
  }
  // A plain or dashed line between points (water line marker, chain, dimension line).
  function line(points, color = INK, width = 3.4, o = {}) {
    const g = new LineGeometry();
    g.setPositions(points.flat());
    const l = new Line2(g, lineMat(color, width, o));
    if (o.dashed) l.computeLineDistances();
    scene.add(l);
    return l;
  }

  // Fade a part (with its ink) in or out; used for the cutaway reveal.
  function setOpacity(m, a) {
    m.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const x of ms) {
        x.transparent = true;
        if (x.uniforms && x.uniforms.op) x.uniforms.op.value = a; else x.opacity = a;
      }
    });
    m.visible = a > 0.001;
  }

  return {
    THREE, scene, KODE, INK, LW, W, H,
    mat, lineMat, hullMat, canvasTex, part, group, box, rbox, cyl, sphere, ring, lathe, extrude, tube,
    room, tiles, hatch, cutMat, cutBox, decal, flowLine, line, setOpacity, Line2, LineGeometry,
  };
}
