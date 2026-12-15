/* Kurzgesagt Flat-Vector Director Kit (vector_kit.js)
 * Reusable SVG + GSAP primitives for enriched Kurzgesagt-style explainers:
 * - 3-layer cosmic parallax (nebula clouds, orbital rings, twinkling integer-cycle stars)
 * - 4-layer stepped crescent shading + editorial halftone dot-grid + right-edge rim-light
 * - Animated stroke-dashoffset pointers, safe-clamped beat-pop pills, kinetic captions
 * - Squash-and-stretch impacts, tapered vector comet trails, exact sinusoidal seamless loops
 */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const k in attrs) node.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function makeRng(seed) {
    let s = (seed || 29) | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ensureDefs(svg) {
    let defs = svg.querySelector('defs');
    if (!defs) defs = el('defs', {}, svg);
    if (!svg.querySelector('#kg-bg')) {
      const bg = el('linearGradient', { id: 'kg-bg', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
      el('stop', { offset: '0', 'stop-color': '#140c3f' }, bg);
      el('stop', { offset: '.55', 'stop-color': '#0c0830' }, bg);
      el('stop', { offset: '1', 'stop-color': '#26103f' }, bg);
    }
    if (!svg.querySelector('#kg-haze')) {
      const hz = el('radialGradient', { id: 'kg-haze', cx: '.5', cy: '.50', r: '.60' }, defs);
      el('stop', { offset: '0', 'stop-color': '#3a1f86', 'stop-opacity': '.52' }, hz);
      el('stop', { offset: '1', 'stop-color': '#3a1f86', 'stop-opacity': '0' }, hz);
    }
    if (!svg.querySelector('#kg-glow')) {
      const f = el('filter', { id: 'kg-glow', x: '-1', y: '-1', width: '3', height: '3' }, defs);
      el('feGaussianBlur', { stdDeviation: '22' }, f);
    }
    if (!svg.querySelector('#kg-soft')) {
      const f = el('filter', { id: 'kg-soft', x: '-1', y: '-1', width: '3', height: '3' }, defs);
      el('feGaussianBlur', { stdDeviation: '7' }, f);
    }
    if (!svg.querySelector('#kg-halftone')) {
      const pat = el('pattern', { id: 'kg-halftone', width: '14', height: '14', patternUnits: 'userSpaceOnUse' }, defs);
      el('circle', { cx: '4', cy: '4', r: '2.1', fill: '#0b0726', opacity: '.45' }, pat);
      el('circle', { cx: '11', cy: '11', r: '1.6', fill: '#0b0726', opacity: '.35' }, pat);
    }
    return defs;
  }

  function loopDrift(target, tl, dur, ampY, ampX, phaseOffset) {
    const st = { u: 0 };
    const ay = ampY || 10;
    const ax = ampX || 0;
    const ph = phaseOffset || 0;
    const apply = () => {
      const ang = st.u * Math.PI * 2 + ph;
      const dy = Math.sin(ang) * ay - Math.sin(ph) * ay;
      const dx = Math.cos(ang) * ax - Math.cos(ph) * ax;
      global.gsap.set(target, { x: dx, y: dy });
    };
    apply();
    tl.to(st, { u: 1, duration: dur, ease: 'none', onUpdate: apply }, 0);
  }

  function initSpace(svg, tl, dur, opts) {
    const o = Object.assign({ seed: 29, stars: 150, sparkles: 14, rings: true, nebulae: true }, opts || {});
    ensureDefs(svg);
    const rnd = makeRng(o.seed);

    const spaceRoot = el('g', { id: 'kg-space' });
    svg.insertBefore(spaceRoot, svg.firstChild.nextSibling);

    el('rect', { width: '1080', height: '1920', fill: 'url(#kg-bg)' }, spaceRoot);
    el('rect', { width: '1080', height: '1920', fill: 'url(#kg-haze)' }, spaceRoot);

    // Layer 1 (Far, 0.2x parallax): Layered soft Kurzgesagt nebula clouds
    const farG = el('g', { id: 'kg-far' }, spaceRoot);
    if (o.nebulae) {
      const blobs = [
        { cx: 210, cy: 420, rx: 320, ry: 210, fill: '#5b1e82', op: .28, rot: -18 },
        { cx: 880, cy: 580, rx: 300, ry: 220, fill: '#164c7d', op: .26, rot: 22 },
        { cx: 240, cy: 1380, rx: 340, ry: 200, fill: '#3f1a7a', op: .26, rot: 14 },
        { cx: 830, cy: 1460, rx: 310, ry: 190, fill: '#6e215c', op: .22, rot: -12 },
      ];
      blobs.forEach((b) => {
        el('ellipse', {
          cx: b.cx, cy: b.cy, rx: b.rx, ry: b.ry, fill: b.fill, opacity: b.op,
          filter: 'url(#kg-glow)', transform: `rotate(${b.rot} ${b.cx} ${b.cy})`
        }, farG);
      });
    }

    // Layer 2 (Mid, 0.45x parallax): Orbital guide arcs + science '+' ticks + twinkling stars
    const midG = el('g', { id: 'kg-mid' }, spaceRoot);
    if (o.rings) {
      el('circle', {
        cx: '540', cy: '860', r: '440', fill: 'none', stroke: '#6c5ce7',
        'stroke-width': '2', 'stroke-dasharray': '7 16', opacity: '.22'
      }, midG);
      el('circle', {
        cx: '540', cy: '860', r: '590', fill: 'none', stroke: '#4a6bff',
        'stroke-width': '1.8', 'stroke-dasharray': '4 20', opacity: '.16'
      }, midG);
      // Science coordinate '+' accents
      [[155, 360], [920, 420], [160, 1240], [925, 1180], [210, 1620], [870, 1660]].forEach(([tx, ty]) => {
        const g = el('g', { stroke: '#8d7dff', 'stroke-width': '2.2', 'stroke-linecap': 'round', opacity: '.38' }, midG);
        el('line', { x1: tx - 7, y1: ty, x2: tx + 7, y2: ty }, g);
        el('line', { x1: tx, y1: ty - 7, x2: tx, y2: ty + 7 }, g);
      });
    }

    // Integer-cycle twinkling stars (exact seamless loop at t=0 and t=dur!)
    for (let i = 0; i < o.stars; i++) {
      const x = rnd() * 1080;
      const y = rnd() * 1920;
      const r = rnd() < .84 ? 1.0 + rnd() * 2.1 : 3.0 + rnd() * 1.4;
      const baseOp = 0.30 + rnd() * 0.58;
      const parent = i < o.stars * 0.45 ? farG : midG;
      const c = el('circle', {
        cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1),
        fill: rnd() < .58 ? '#7262de' : '#e0daff', opacity: baseOp.toFixed(2)
      }, parent);
      if (i % 4 === 0) {
        const cycles = 2 + (i % 3); // integer cycles inside dur
        const phase = rnd() * Math.PI * 2;
        const st = { u: 0 };
        tl.to(st, {
          u: 1, duration: dur, ease: 'none',
          onUpdate: () => {
            const wave = 0.5 + 0.5 * Math.sin(st.u * Math.PI * 2 * cycles + phase);
            c.setAttribute('opacity', (0.14 + (baseOp - 0.14) * wave).toFixed(3));
          }
        }, 0);
      }
    }

    // 4-point Kurzgesagt diamond sparkles (integer-cycle sinusoidal twinkle)
    for (let i = 0; i < o.sparkles; i++) {
      const x = 60 + rnd() * 960;
      const y = 80 + rnd() * 1760;
      const s = 6 + rnd() * 8;
      const col = i % 3 === 0 ? '#ffd98a' : '#c6baff';
      const p = el('path', {
        d: `M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z`,
        fill: col, opacity: '0.78'
      }, midG);
      const cycles = 2 + (i % 2);
      const phase = rnd() * Math.PI * 2;
      const st = { u: 0 };
      tl.to(st, {
        u: 1, duration: dur, ease: 'none',
        onUpdate: () => {
          const w = 0.5 + 0.5 * Math.sin(st.u * Math.PI * 2 * cycles + phase);
          p.setAttribute('opacity', (0.18 + 0.72 * w).toFixed(3));
        }
      }, 0);
    }

    // Parallax loop floats (exact sine periods)
    loopDrift(farG, tl, dur, 6, 4, 0.0);
    loopDrift(midG, tl, dur, 13, 6, 0.6);
    return { spaceRoot, farG, midG };
  }

  function addShadingOverlay(parent, clipId, x, y, w, h, opts) {
    const o = Object.assign({ rimColor: '#e8f6ff', halftone: true, specular: true }, opts || {});
    const g = el('g', clipId ? { 'clip-path': `url(#${clipId})` } : {}, parent);
    // Step 1: Soft outer left shadow
    el('rect', { x: x, y: y, width: w * 0.40, height: h, fill: '#1a144d', opacity: '.34' }, g);
    // Step 2: Deeper inner left crescent shadow
    el('rect', { x: x, y: y, width: w * 0.19, height: h, fill: '#110c38', opacity: '.44' }, g);
    // Step 3: Editorial halftone dot-grid inside left shadow
    if (o.halftone) {
      el('rect', { x: x, y: y, width: w * 0.34, height: h, fill: 'url(#kg-halftone)', opacity: '.55' }, g);
    }
    // Step 4: Right glossy sheen + twin specular pill dots + crisp rim edge
    if (o.specular) {
      el('rect', { x: x + w * 0.80, y: y, width: w * 0.09, height: h, fill: '#ffffff', opacity: '.18' }, g);
      el('rect', { x: x + w * 0.82, y: y + h * 0.08, width: w * 0.05, height: h * 0.14, rx: w * 0.025, fill: '#ffffff', opacity: '.36' }, g);
      el('circle', { cx: x + w * 0.845, cy: y + h * 0.255, r: Math.max(4, w * 0.024), fill: '#ffffff', opacity: '.36' }, g);
    }
    el('line', {
      x1: x + w - 2.5, y1: y + 4, x2: x + w - 2.5, y2: y + h - 4,
      stroke: o.rimColor, 'stroke-width': '4.5', 'stroke-linecap': 'round', opacity: '.52'
    }, g);
    return g;
  }

  function drawPointer(parent, tl, pathD, dotX, dotY, color, tIn, tOut) {
    const g = el('g', {}, parent);
    const p = el('path', {
      d: pathD, fill: 'none', stroke: color, 'stroke-width': '4.5',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }, g);
    const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 120;
    p.setAttribute('stroke-dasharray', len);
    p.setAttribute('stroke-dashoffset', len);

    const halo = el('circle', { cx: dotX, cy: dotY, r: '12', fill: color, opacity: '0' }, g);
    const dot = el('circle', { cx: dotX, cy: dotY, r: '6.5', fill: color, opacity: '0' }, g);

    tl.to(dot, { opacity: 1, duration: .12 }, tIn);
    tl.fromTo(halo, { opacity: .65, attr: { r: 6 } }, { opacity: 0, attr: { r: 18 }, duration: .34, ease: 'power2.out', immediateRender: false }, tIn);
    tl.to(p, { attr: { 'stroke-dashoffset': 0 }, duration: .18, ease: 'power2.out' }, tIn + .04);

    if (tOut != null) {
      tl.to(p, { attr: { 'stroke-dashoffset': len }, duration: .22, ease: 'power2.in' }, tOut);
      tl.to(dot, { opacity: 0, duration: .14 }, tOut + .12);
    }
    return g;
  }

  function popPill(id, x, y, tl, tIn, tOut, align) {
    const d = document.getElementById(id);
    if (!d) return null;
    const w = d.offsetWidth || 160;
    const h = d.offsetHeight || 42;
    let lx = align === 'l' ? x - w : align === 'c' ? x - w / 2 : x;
    // Clamp strictly inside Instagram safe area (102..978)
    lx = Math.max(102, Math.min(978 - w, lx));
    const ly = Math.max(222, Math.min(1490 - h, y - h / 2));
    global.gsap.set(d, { x: lx, y: ly, scale: 0, visibility: 'hidden' });
    tl.set(d, { visibility: 'visible' }, tIn);
    tl.to(d, { scale: 1, duration: .28, ease: 'back.out(2.3)' }, tIn);
    if (tOut != null) {
      tl.to(d, { scale: 0, duration: .24, ease: 'back.in(1.9)' }, tOut);
      tl.set(d, { visibility: 'hidden' }, tOut + .25);
    }
    return d;
  }

  function squashImpact(target, tl, t, origin, sx, sy) {
    const ox = origin || '50% 50%';
    tl.to(target, { scaleX: sx || 1.08, scaleY: sy || 0.92, transformOrigin: ox, duration: .08, ease: 'power2.out' }, t);
    tl.to(target, { scaleX: 1.0, scaleY: 1.0, transformOrigin: ox, duration: .38, ease: 'elastic.out(1, 0.45)' }, t + .08);
  }

  function addCometOrb(parent, tl, opts) {
    const o = Object.assign({
      x0: 500, x1: 440, y: 800, color: '#ffd966', glow: '#ff8a3d',
      tStart: 2.0, tEnd: 7.0, cycles: 4, r: 9.5, tailLen: 32
    }, opts || {});
    const g = el('g', { opacity: '0' }, parent);
    const dir = o.x1 < o.x0 ? 1 : -1;
    const tail = el('path', {
      d: `M0,${-o.r * 0.72} L${dir * o.tailLen},0 L0,${o.r * 0.72} Z`,
      fill: o.glow, opacity: '.58'
    }, g);
    el('circle', { cx: 0, cy: 0, r: o.r * 1.75, fill: o.glow, opacity: '.42', filter: 'url(#kg-soft)' }, g);
    el('circle', { cx: 0, cy: 0, r: o.r, fill: o.color }, g);
    el('circle', { cx: 3, cy: -3, r: o.r * 0.36, fill: '#ffffff', opacity: '.88' }, g);

    const span = Math.max(0.4, o.tEnd - o.tStart);
    const st = { u: 0 };
    const update = () => {
      const cyc = (st.u * o.cycles) % 1.0;
      const going = cyc < 0.5;
      const p = going ? cyc * 2.0 : (1.0 - cyc) * 2.0;
      // Smooth ease-in-out bounce curve
      const easeP = 0.5 - 0.5 * Math.cos(p * Math.PI);
      const cx = o.x0 + (o.x1 - o.x0) * easeP;
      const flip = going ? dir : -dir;
      tail.setAttribute('d', `M0,${-o.r * 0.72} L${flip * o.tailLen},0 L0,${o.r * 0.72} Z`);
      global.gsap.set(g, { x: cx, y: o.y });
    };
    update();
    tl.to(g, { opacity: 1, duration: .22 }, o.tStart);
    tl.to(st, { u: 1, duration: span, ease: 'none', onUpdate: update }, o.tStart);
    tl.to(g, { opacity: 0, duration: .25 }, Math.max(o.tStart + .25, o.tEnd - .25));
    return g;
  }

  function scheduleCaptions(capIds, tl, times, dur, loop) {
    capIds.forEach((id, i) => {
      const elCap = document.getElementById(id);
      if (!elCap) return;
      const tIn = times[i];
      const tNext = i + 1 < times.length ? times[i + 1] : (loop ? Math.max(tIn + .6, dur - 0.45) : dur);
      global.gsap.set(elCap, { opacity: 0, y: 16, visibility: 'hidden' });
      tl.set(elCap, { visibility: 'visible' }, tIn);
      tl.to(elCap, { opacity: 1, y: 0, duration: .24, ease: 'power3.out' }, tIn);
      if (i + 1 < times.length || loop) {
        const tOut = Math.max(tIn + .28, tNext - .20);
        tl.to(elCap, { opacity: 0, y: -10, duration: .18, ease: 'power2.in' }, tOut);
        tl.set(elCap, { visibility: 'hidden' }, tOut + .19);
      }
    });
  }

  global.KurzKit = {
    el,
    makeRng,
    ensureDefs,
    initSpace,
    addShadingOverlay,
    drawPointer,
    popPill,
    squashImpact,
    addCometOrb,
    loopDrift,
    scheduleCaptions,
  };
})(window);
