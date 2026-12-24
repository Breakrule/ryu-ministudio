// HyperFrames & Mini Studio PixelBuffer deterministic seek bridge for pixelfx.
// Zero external dependencies, zero Math.random(), zero Date.now(), zero requestAnimationFrame.
// Guarantees bit-for-bit identical output under arbitrary out-of-order HyperFrames `hf-seek`.

import { createFrame, clearFrame, createFx, composite, resolveOptions } from "./fx.js";

/**
 * Composite a pixelfx frame directly onto a Mini Studio `pixel-animation-v2` PixelBuffer
 * (`fb.w`, `fb.h`, `fb.u32`, little-endian RGBA Uint32Array) with optional integer offset & scale.
 */
export function blitFrameToPixelBuffer(fxFrame, fb, opts = {}) {
  const dx = (opts.dx ?? 0) | 0;
  const dy = (opts.dy ?? 0) | 0;
  const scale = Math.max(1, (opts.scale ?? 1) | 0);
  const lightK = opts.lightK ?? 1;
  const fw = fxFrame.w;
  const fh = fxFrame.h;
  const bw = fb.w;
  const bh = fb.h;
  const C = fxFrame.color;
  const L = fxFrame.light;
  const dst = fb.u32;

  for (let sy = 0; sy < fh; sy++) {
    const py0 = dy + sy * scale;
    if (py0 + scale <= 0 || py0 >= bh) continue;
    const rowOff = sy * fw;
    for (let sx = 0; sx < fw; sx++) {
      const idx = rowOff + sx;
      const c = C[idx];
      const l = L[idx] & 0xffffff;
      const ca = c >>> 24;
      if (ca === 0 && l === 0) continue;

      const px0 = dx + sx * scale;
      if (px0 + scale <= 0 || px0 >= bw) continue;

      const cr = c & 255;
      const cg = (c >>> 8) & 255;
      const cb = (c >>> 16) & 255;
      const lr = l ? (l & 255) * lightK : 0;
      const lg = l ? ((l >>> 8) & 255) * lightK : 0;
      const lb = l ? ((l >>> 16) & 255) * lightK : 0;

      const yStart = py0 < 0 ? 0 : py0;
      const yEnd = py0 + scale > bh ? bh : py0 + scale;
      const xStart = px0 < 0 ? 0 : px0;
      const xEnd = px0 + scale > bw ? bw : px0 + scale;

      for (let py = yStart; py < yEnd; py++) {
        const dRow = py * bw;
        for (let px = xStart; px < xEnd; px++) {
          const di = dRow + px;
          let r, g, b;
          if (ca === 255) {
            r = cr;
            g = cg;
            b = cb;
          } else if (ca === 0) {
            const bg = dst[di];
            r = bg & 255;
            g = (bg >>> 8) & 255;
            b = (bg >>> 16) & 255;
          } else {
            const bg = dst[di];
            const f = ca / 255;
            const inv = 1 - f;
            r = cr * f + (bg & 255) * inv;
            g = cg * f + ((bg >>> 8) & 255) * inv;
            b = cb * f + ((bg >>> 16) & 255) * inv;
          }
          if (l) {
            r = r + lr;
            g = g + lg;
            b = b + lb;
          }
          const ri = r >= 255 ? 255 : r | 0;
          const gi = g >= 255 ? 255 : g | 0;
          const bi = b >= 255 ? 255 : b | 0;
          dst[di] = (255 << 24) | (bi << 16) | (gi << 8) | ri;
        }
      }
    }
  }
}

/**
 * Wrap any pixelfx module for deterministic out-of-order HyperFrames `hf-seek`.
 *
 * - Stateless effects (`!mod.create && !mod.update`) seek in O(1).
 * - Stateful simulation effects step along an exact fixed `1 / stepHz` grid from `t = 0`
 *   (resetting cleanly on backward seeks) so `seek(t)` is bit-for-bit deterministic in any order.
 */
export function createSeekableFx(mod, options = {}, cfg = {}) {
  const meta = mod.meta ?? {};
  const duration = cfg.duration ?? meta.duration ?? 1;
  const loop = cfg.loop ?? !!meta.loop;
  const stepHz = Math.max(12, cfg.stepHz ?? 60);
  const dt = 1 / stepHz;
  const baseOpts = { seed: 1337, ...options };
  const resolvedOpts = resolveOptions(meta, baseOpts);

  const probe = mod.create ? mod.create(resolvedOpts) : mod;
  const isStateful = typeof probe.update === "function";

  let inst = createFx(mod, baseOpts);
  let currentStep = 0;
  let active = false;
  let scratchFrame = null;
  let scratchCanvas = null;
  let scratchCtx = null;
  let scratchImg = null;

  function reset() {
    inst = createFx(mod, baseOpts);
    currentStep = 0;
  }

  function seek(localT) {
    if (localT < 0 || (!loop && localT > duration + 1e-6)) {
      active = false;
      return false;
    }
    active = true;
    const tEff = loop && duration > 0 ? ((localT % duration) + duration) % duration : Math.min(localT, duration);

    if (!isStateful) {
      reset();
      if (tEff > 0) inst.update(tEff);
      return true;
    }

    const targetStep = Math.max(0, Math.round(tEff * stepHz));
    if (targetStep < currentStep) {
      reset();
    }
    while (currentStep < targetStep) {
      inst.update(dt);
      currentStep++;
    }
    return true;
  }

  function ensureFrame(w, h, ox = 0, oy = 0) {
    if (!scratchFrame || scratchFrame.w !== w || scratchFrame.h !== h) {
      scratchFrame = createFrame(w, h, ox, oy);
    } else {
      scratchFrame.ox = ox;
      scratchFrame.oy = oy;
      clearFrame(scratchFrame);
    }
    return scratchFrame;
  }

  return {
    meta,
    duration,
    loop,
    isStateful,
    seek,
    reset,
    get instance() {
      return inst;
    },

    /** Seek to `localT` and draw into a caller-provided pixelfx frame. */
    drawToFrame(frame, localT, layer) {
      if (!seek(localT)) return false;
      inst.draw(frame, layer);
      return true;
    },

    /**
     * Seek to `localT` and composite directly onto a `pixel-animation-v2` PixelBuffer (`fb`).
     * By default creates a frame matching `fb.w x fb.h` (or custom `w x h` box blitted at `dx, dy`).
     */
    blitToPixelBuffer(fb, localT, blitOpts = {}) {
      if (!seek(localT)) return false;
      const w = blitOpts.w ?? fb.w;
      const h = blitOpts.h ?? fb.h;
      const ox = blitOpts.ox ?? 0;
      const oy = blitOpts.oy ?? 0;
      const frame = ensureFrame(w, h, ox, oy);
      inst.draw(frame, blitOpts.layer);
      blitFrameToPixelBuffer(frame, fb, blitOpts);
      return true;
    },

    /**
     * Seek to `localT` and draw with nearest-neighbor pixel scaling onto any HTML5 Canvas2D context.
     */
    drawToCanvas2D(ctx, localT, drawOpts = {}) {
      if (!seek(localT)) return false;
      const w = drawOpts.w ?? 128;
      const h = drawOpts.h ?? 128;
      const ox = drawOpts.ox ?? 0;
      const oy = drawOpts.oy ?? 0;
      const dx = drawOpts.dx ?? 0;
      const dy = drawOpts.dy ?? 0;
      const scale = drawOpts.scale ?? 1;
      const frame = ensureFrame(w, h, ox, oy);
      inst.draw(frame, drawOpts.layer);

      if (!scratchCanvas || scratchCanvas.width !== w || scratchCanvas.height !== h) {
        scratchCanvas = typeof OffscreenCanvas !== "undefined"
          ? new OffscreenCanvas(w, h)
          : document.createElement("canvas");
        scratchCanvas.width = w;
        scratchCanvas.height = h;
        scratchCtx = scratchCanvas.getContext("2d");
        scratchImg = scratchCtx.createImageData(w, h);
      }
      composite(frame, scratchImg.data, drawOpts.bg ?? null, drawOpts.lightK ?? 1);
      scratchCtx.putImageData(scratchImg, 0, 0);

      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scratchCanvas, dx, dy, w * scale, h * scale);
      ctx.imageSmoothingEnabled = prevSmooth;
      return true;
    },
  };
}

/**
 * Pre-bake an effect into an array of transparent RGBA Uint8ClampedArrays for O(1) playback
 * across long timelines or Three.js DataTexture uploads.
 */
export function bakeFxFrames(mod, options = {}, cfg = {}) {
  const meta = mod.meta ?? {};
  const fps = cfg.fps ?? 30;
  const duration = cfg.duration ?? meta.duration ?? 1;
  const w = cfg.w ?? 128;
  const h = cfg.h ?? 128;
  const ox = cfg.ox ?? 0;
  const oy = cfg.oy ?? 0;
  const lightK = cfg.lightK ?? 1;
  const bg = cfg.bg ?? null;
  const count = Math.max(1, Math.round(duration * fps));

  const fx = createSeekableFx(mod, options, { stepHz: Math.max(60, fps), duration, loop: cfg.loop });
  const frame = createFrame(w, h, ox, oy);
  const frames = new Array(count);

  for (let i = 0; i < count; i++) {
    clearFrame(frame);
    fx.drawToFrame(frame, i / fps, cfg.layer);
    const rgba = new Uint8ClampedArray(w * h * 4);
    composite(frame, rgba, bg, lightK);
    frames[i] = rgba;
  }

  return { w, h, fps, duration, count, frames };
}
