# Deterministic SVG Animation for Video (Lazy Reference)

> Adapted from `iart-ai/web-animation-skills@svg-animation` for Mini Studio.
> Deep recipes: `cookbooks/svg-techniques.md`.
> Applies to: `psych-parable`, `motion-graphics`, `konten-animasi`, `artemnovitckii-style-pack` (`kurzgesagt`, `graph`, `dan-koe`, `minimalistic-graphics`, `anthropic`, `vox`), `papercraft` (2D mode).

---

## 1. Core SVG Video Techniques (Frame-Driven)

Inline `<svg>` directly in HTML DOM (never `<img src="...svg">`) with explicit `viewBox` so JS/GSAP can seek individual paths deterministically.

### A. Stroke Draw-On (Lines, Icons, Maps, Signatures)
- Fastest no-measurement setup: put `pathLength="1"` on `<path fill="none" stroke="...">`, set `stroke-dasharray="1"`, and animate `stroke-dashoffset` from `1` → `0`:
  ```js
  // Deterministic GSAP (HyperFrames / Playwright):
  tl.fromTo("#route-path",
    { strokeDashoffset: 1 },
    { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" },
    0.5
  );
  ```
- Without `pathLength="1"`, compute exact length once: `const len = el.getTotalLength();`.
- **Gotcha:** Draw-on only works on real strokes (`fill="none"`), not outlined/filled compound paths.

### B. Path Morphing & Motion Along Path
- **Same point count:** Animate `d` attribute directly or interpolate control points at `t`.
- **Mismatched point counts:** Use **GSAP `MorphSVGPlugin`** (or `flubber` `interpolate(pathA, pathB)(u)` driven purely by `u = clamp((t - t0) / dur, 0, 1)`).
- **Motion along path:** Use `path.getPointAtLength(u * totalLen)` + tangent angle `atan2(p2.y - p1.y, p2.x - p1.x)` (zero extra deps, 100% deterministic at any frame `t`), or paused GSAP `MotionPathPlugin`.

### C. Gradients & Filters
- Animate `<linearGradient>` `gradientTransform` or `<stop offset>` via JS/GSAP at `t` for sheen sweeps.
- Keep SVG filters (`feGaussianBlur`, `feDisplacementMap`) minimal during 60fps capture — heavy filter regions slow headless Chromium screenshots drastically.

---

## 2. Authoring Hygiene for Offline Capture

- **Never use wall-clock SMIL (`<animate>`) or CSS auto-play** unless synced to a paused timeline or explicit `svg.setCurrentTime(t)` seek harness.
- **No `prefers-reduced-motion` gating** inside video render templates (can disable animations on headless machines).
- When cleaning SVGs with SVGO, preserve `viewBox`, keep referenced element `id`s, and disable `mergePaths` / `convertShapeToPath` on animated sub-shapes.
