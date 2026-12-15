// Camera from keyframes [{t, pos:[x,y,z], target:[x,y,z]}], interpolated with a time-based
// monotone Hermite (PCHIP) curve in spherical coordinates around the target: it passes every key,
// speed stays continuous across keys (a drift flows into a move), it never overshoots, and moves arc
// like a dolly with a slight orbit. Pure function of t.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/+esm";

export function makeCameraPath(keys, { zoom = 1 } = {}) {
  const sph = new THREE.Spherical(), v = new THREE.Vector3();
  const rows = keys.map((k) => {
    v.set(k.pos[0] - k.target[0], k.pos[1] - k.target[1], k.pos[2] - k.target[2]);
    sph.setFromVector3(v);
    return [k.t, k.target[0], k.target[1], k.target[2], Math.log(sph.radius), sph.phi, sph.theta];
  });
  // unwrap the azimuth so it never spins the long way round
  for (let i = 1; i < rows.length; i++) {
    let d = rows[i][6] - rows[i - 1][6];
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    rows[i][6] = rows[i - 1][6] + d;
  }
  const T = rows.map((r) => r[0]);
  const M = [];
  for (let c = 1; c < 7; c++) {
    const y = rows.map((r) => r[c]), n = y.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / Math.max(1e-6, T[i + 1] - T[i]);
    m[0] = d[0] ?? 0;
    m[n - 1] = d[n - 2] ?? 0;
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    M[c] = m;
  }
  const o = [], tgt = new THREE.Vector3(), off = new THREE.Vector3(), S = new THREE.Spherical();

  return function apply(camera, t) {
    if (rows.length === 1) {
      const r = rows[0];
      tgt.set(r[1], r[2], r[3]);
      S.set(Math.exp(r[4]) * zoom, r[5], r[6]);
    } else {
      const tc = Math.min(Math.max(t, T[0]), T[T.length - 1]);
      let i = 0;
      while (i < T.length - 2 && tc >= T[i + 1]) i++;
      const h = T[i + 1] - T[i], u = (tc - T[i]) / h, u2 = u * u, u3 = u2 * u;
      for (let c = 1; c < 7; c++) {
        o[c] = (2 * u3 - 3 * u2 + 1) * rows[i][c] + (u3 - 2 * u2 + u) * h * M[c][i]
          + (-2 * u3 + 3 * u2) * rows[i + 1][c] + (u3 - u2) * h * M[c][i + 1];
      }
      tgt.set(o[1], o[2], o[3]);
      S.set(Math.exp(o[4]) * zoom, o[5], o[6]);
    }
    camera.position.copy(tgt).add(off.setFromSpherical(S));
    camera.lookAt(tgt);
    camera.updateMatrixWorld();
  };
}
