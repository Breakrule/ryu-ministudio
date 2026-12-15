# Deterministic GSAP Animation for Video Renders (Lazy Reference)

> Adapted from `heygen-com/hyperframes` (`gsap-animation.mdx`, `gsap.md`) and `iart-ai/web-animation-skills@gsap-web` for Mini Studio.
> Use for HyperFrames (`bedah-klasik`, `psych-parable`, `motion-graphics`, `pixel-animation-v2`) and Playwright/HTML frame-capture kits (`konten-animasi`, `papercraft`).

---

## 1. Non-Negotiable Video Capture Contract

Headless video renderers seek to arbitrary timestamps (`t = frame / fps`) — often out of order or backwards during snapshots/parallel chunking. Wall-clock GSAP auto-play will drift or break.

1. **Always pause the timeline:** `const tl = gsap.timeline({ paused: true });`
2. **HyperFrames registration:** Register on `window.__timelines[compositionId] = tl` matching `data-composition-id`.
3. **Playwright / custom capture:** Expose `window.seekTo(t)` that calls `tl.seek(t, false)` (or `tl.time(t)`). Never rely on `requestAnimationFrame` or `gsap.ticker` wall-clock.
4. **Explicit absolute positions:** Pass the 3rd position parameter (`tl.fromTo(el, fromVars, toVars, 1.5)`) on major beats so edits never cascade timing drift.
5. **Prefer `fromTo()` over `from()`:** `fromTo()` guarantees deterministic endpoints after random/backward seeks.
6. **Never control media from GSAP:** Never call `video.play()` or set `audio.currentTime` inside GSAP callbacks — let HyperFrames attributes or FFmpeg muxing own media timing.

---

## 2. Minimal HyperFrames GSAP Skeleton

```html
<div id="root" data-composition-id="scene1" data-start="0" data-duration="5" data-width="1080" data-height="1920">
  <h1 id="headline" class="clip" data-start="0" data-duration="5">Deterministic Title</h1>
</div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
<script>
  const tl = gsap.timeline({ paused: true });
  tl.fromTo("#headline",
    { opacity: 0, y: 40, scale: 0.96 },
    { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" },
    0.0
  );
  window.__timelines = window.__timelines || {};
  window.__timelines["scene1"] = tl;
</script>
```

---

## 3. Font Measurement & Seek-Safe Rules

- **Load fonts before measuring text width:** `document.fonts.ready` only waits for already-requested faces. For JS-created text, call `await document.fonts.load('700 64px "MyFont"', text)` **before** calling `getBoundingClientRect()` and **before** registering `window.__timelines[id]`.
- **Animate compositor properties only:** Stick to `opacity`, `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotation`, `clipPath`. Avoid animating `top`, `left`, `width`, `height`, or heavy `filter: blur()`.
- **No `ScrollTrigger` / Lenis / `prefers-reduced-motion`:** Those are interactive web patterns and will break or blank offline video captures.
- **Verify random seeks before full render:**
  ```powershell
  "Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd" snapshot --at 0,0.6,2.5,4.9
  ```
  Confirm frame `0`, mid-motion, and end frame match expected state when sought directly.
