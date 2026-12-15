#!/usr/bin/env python3
"""
Mini Studio — Editorial Mixed-Media Collage Multi-Scene Builder (`build_collage.py`)

Compiles a self-contained, 100% offline 30 fps HyperFrames composition featuring:
  - Giant pinned evidence/drafting board with smooth multi-scene 2D camera pan/zoom/tilt
  - Torn-paper SVG polygon cutout masks + push-pin heads + grounded static drop shadows
  - Auto-mounted Openverse CC0/PDM archival imagery & newsprint headline cards
  - Animated red-yarn SVG paths connecting evidence nodes chronologically (`stroke-dashoffset`)
  - Animated yellow/amber marker highlighter sweeps & kinetic stat counters
  - Unified safe-zone word-synced captions + `interactive_overlays.js`

Usage:
  python SKILL/editorial-collage/scripts/build_collage.py ^
      --storyboard Project/10_project/src/collage_storyboard.json ^
      --media-dir Project/10_project/assets/media ^
      --words Project/10_project/assets/vo/words.json ^
      --audio Project/10_project/assets/mix.wav ^
      --out-dir Project/10_project/src/episode
"""
from __future__ import annotations

import argparse
import html
import json
import shutil
import sys
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[3]
VENDOR_JS = STUDIO_ROOT / "Tools" / "vendor" / "js" / "gsap.min.js"
VENDOR_FONTS = STUDIO_ROOT / "Tools" / "vendor" / "fonts"
INTERACTIVE_JS = STUDIO_ROOT / "Tools" / "director" / "interactive_overlays.js"


def group_words(words: list[dict], max_words: int = 3) -> list[dict]:
    cues: list[dict] = []
    i = 0
    while i < len(words):
        chunk = words[i : i + max_words]
        for k, w in enumerate(chunk):
            if str(w.get("w", "")).endswith((".", "!", "?", ",")) and k >= 1:
                chunk = chunk[: k + 1]
                break
        i += len(chunk)
        s = float(chunk[0].get("start", 0.0))
        e = max(float(chunk[-1].get("end", s + 0.4)), s + 0.35)
        cues.append({"start": round(s, 3), "end": round(e, 3), "text": " ".join(str(c["w"]) for c in chunk)})
    return cues


def build_collage(
    storyboard_path: Path,
    media_dir: Path | None,
    words_path: Path | None,
    audio_path: Path | None,
    out_dir: Path,
) -> Path:
    sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
    aspect = sb.get("aspect", "9:16")
    width, height = (1920, 1080) if aspect == "16:9" else (1080, 1920)
    fps = int(sb.get("fps", 30))
    title = sb.get("title", "Editorial Evidence Board")
    theme = sb.get("theme", "noir")  # noir (deep slate drafting board) | archival (warm cork)
    accent = sb.get("accent", "#F59E0B")
    yarn_color = sb.get("yarnColor", "#EF4444")

    nodes = sb.get("nodes") or sb.get("scenes") or [
        {
            "id": "node_1",
            "start": 0.0,
            "end": 3.0,
            "x": 540,
            "y": 900,
            "zoom": 1.05,
            "rotate": -2.0,
            "kicker": "FILE 01",
            "headline": title.upper(),
            "highlight": "KEY EVIDENCE",
            "stat": {"label": "VERIFIED CASES", "from": 0, "to": 142, "suffix": ""},
            "note": "Primary archival finding pinned to board.",
        }
    ]
    total_dur = float(sb.get("duration") or max(float(n.get("end", 3.0)) for n in nodes))
    interactive = sb.get("interactive") or []

    (out_dir / "vendor" / "fonts").mkdir(parents=True, exist_ok=True)
    (out_dir / "media").mkdir(parents=True, exist_ok=True)

    if VENDOR_JS.is_file():
        shutil.copy2(VENDOR_JS, out_dir / "vendor" / "gsap.min.js")
    if INTERACTIVE_JS.is_file():
        shutil.copy2(INTERACTIVE_JS, out_dir / "vendor" / "interactive_overlays.js")
    for fn in ("Lora-Variable.ttf", "BarlowCondensed-600.woff2", "jetbrains-mono-latin-500-normal.woff2", "BebasNeue.woff2"):
        src_f = VENDOR_FONTS / fn
        if src_f.is_file():
            shutil.copy2(src_f, out_dir / "vendor" / "fonts" / fn)

    if media_dir and media_dir.is_dir():
        for n in nodes:
            img = n.get("image")
            if img:
                src_img = media_dir / img
                if src_img.is_file():
                    shutil.copy2(src_img, out_dir / "media" / src_img.name)

    audio_rel = ""
    if audio_path and audio_path.is_file():
        shutil.copy2(audio_path, out_dir / "media" / audio_path.name)
        audio_rel = f"media/{audio_path.name}"

    captions: list[dict] = []
    if words_path and words_path.is_file():
        raw_w = json.loads(words_path.read_text(encoding="utf-8"))
        wlist = raw_w.get("words", raw_w) if isinstance(raw_w, dict) else raw_w
        captions = group_words(wlist, max_words=3)

    board_bg = "#141922" if theme == "noir" else "#23201B"
    grid_line = "rgba(148,163,184,0.10)" if theme == "noir" else "rgba(214,200,174,0.12)"
    card_bg = "#F1ECE2"
    card_ink = "#16181F"

    cap_bottom = "445px" if aspect == "9:16" else "110px"
    cap_left = "64px" if aspect == "9:16" else "120px"
    cap_right = "200px" if aspect == "9:16" else "120px"

    payload = json.dumps(
        {
            "width": width,
            "height": height,
            "fps": fps,
            "dur": total_dur,
            "accent": accent,
            "yarnColor": yarn_color,
            "nodes": nodes,
            "captions": captions,
            "interactive": interactive,
        },
        ensure_ascii=False,
    )
    audio_tag = (
        f'<audio id="master-audio" src="{html.escape(audio_rel)}" data-start="0" data-duration="{total_dur:.3f}"></audio>'
        if audio_rel
        else ""
    )

    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>{html.escape(title)}</title>
<style>
  @font-face {{ font-family: 'Lora'; font-weight: 400 700; src: url('./vendor/fonts/Lora-Variable.ttf') format('truetype'); }}
  @font-face {{ font-family: 'Barlow Condensed'; font-weight: 600 700; src: url('./vendor/fonts/BarlowCondensed-600.woff2') format('woff2'); }}
  @font-face {{ font-family: 'Bebas Neue'; font-weight: 400; src: url('./vendor/fonts/BebasNeue.woff2') format('woff2'); }}
  @font-face {{ font-family: 'JetBrains Mono'; font-weight: 400 500; src: url('./vendor/fonts/jetbrains-mono-latin-500-normal.woff2') format('woff2'); }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {width}px; height: {height}px; overflow: hidden; background: {board_bg}; }}
  #root {{
    position: relative; width: {width}px; height: {height}px; overflow: hidden;
    background-color: {board_bg};
    background-image:
      linear-gradient({grid_line} 1px, transparent 1px),
      linear-gradient(90deg, {grid_line} 1px, transparent 1px);
    background-size: 48px 48px;
  }}
  #world {{
    position: absolute; left: 0; top: 0; width: 4000px; height: 4000px;
    transform-origin: 0 0; will-change: transform;
  }}
  #yarn-layer {{ position: absolute; left: 0; top: 0; width: 4000px; height: 4000px; pointer-events: none; z-index: 6; }}
  .evidence-card {{
    position: absolute; width: 690px;
    background: {card_bg}; color: {card_ink};
    padding: 34px 36px 38px;
    box-shadow: 0 22px 44px rgba(0, 0, 0, 0.56);
    clip-path: polygon(1% 0%, 98% 1%, 100% 34%, 99% 68%, 100% 99%, 67% 98%, 34% 100%, 0% 99%, 1% 62%, 0% 28%);
    z-index: 10;
  }}
  .pin-head {{
    position: absolute; top: 14px; left: 50%; transform: translateX(-50%);
    width: 24px; height: 24px; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #FCA5A5, {yarn_color} 60%, #7F1D1D);
    box-shadow: 0 5px 8px rgba(0,0,0,0.45);
  }}
  .kicker {{
    font-family: 'JetBrains Mono', monospace; font-size: 20px; letter-spacing: 0.14em;
    color: #991B1B; margin-bottom: 10px; text-transform: uppercase;
  }}
  .headline {{
    font-family: 'Lora', serif; font-size: 56px; font-weight: 700; line-height: 1.06;
    color: {card_ink}; margin-bottom: 14px;
  }}
  .hl-wrap {{ position: relative; display: inline-block; margin-bottom: 14px; }}
  .hl-bar {{
    position: absolute; left: -6px; right: -6px; bottom: 2px; height: 78%;
    background: {accent}; opacity: 0.48; transform-origin: left center; transform: scaleX(0); z-index: 0;
  }}
  .hl-text {{
    position: relative; z-index: 1; font-family: 'Barlow Condensed', sans-serif;
    font-size: 36px; font-weight: 700; letter-spacing: 0.04em; color: #111827; padding: 2px 6px;
  }}
  .card-photo {{
    width: 100%; height: 320px; object-fit: cover; margin: 10px 0 14px;
    border: 5px solid #FFFFFF; box-shadow: 0 6px 16px rgba(0,0,0,0.25);
    filter: contrast(1.06) sepia(0.14);
  }}
  .stat-box {{
    margin-top: 10px; padding: 14px 18px; background: #141922; color: #F8FAFC;
    border-left: 6px solid {accent}; display: flex; justify-content: space-between; align-items: baseline;
  }}
  .stat-val {{ font-family: 'Bebas Neue', sans-serif; font-size: 62px; color: {accent}; letter-spacing: 0.03em; }}
  .stat-lbl {{ font-family: 'JetBrains Mono', monospace; font-size: 18px; color: #CBD5E1; }}
  .note {{ font-family: 'Lora', serif; font-size: 24px; line-height: 1.4; color: #334155; margin-top: 10px; }}
  #vignette {{
    position: absolute; inset: 0; pointer-events: none; z-index: 20;
    background: radial-gradient(ellipse at center, rgba(0,0,0,0) 54%, rgba(8,10,16,0.58) 100%);
  }}
  #caption-box {{
    position: absolute; left: {cap_left}; right: {cap_right}; bottom: {cap_bottom}; z-index: 32;
    text-align: center; font-family: 'Barlow Condensed', sans-serif;
    font-size: {64 if aspect == '9:16' else 54}px; font-weight: 700; line-height: 1.08;
    color: #F8FAFC;
    text-shadow: 0 4px 0 #0B0F17, -3px -3px 0 #0B0F17, 3px -3px 0 #0B0F17, -3px 3px 0 #0B0F17, 3px 3px 0 #0B0F17;
  }}
</style>
</head>
<body>
<div id="root" data-composition-id="editorial-collage" data-start="0" data-duration="{total_dur:.3f}" data-width="{width}" data-height="{height}" data-fps="{fps}">
  <div id="world">
    <svg id="yarn-layer" viewBox="0 0 4000 4000"></svg>
  </div>
  <div id="vignette"></div>
  <div id="caption-box"></div>
  {audio_tag}
</div>
<script src="./vendor/gsap.min.js"></script>
<script type="module">
import {{ mountInteractiveOverlay }} from './vendor/interactive_overlays.js';

const CFG = {payload};
const root = document.getElementById('root');
const world = document.getElementById('world');
const yarnSvg = document.getElementById('yarn-layer');
const capBox = document.getElementById('caption-box');

const nodeViews = CFG.nodes.map((n, idx) => {{
  const el = document.createElement('article');
  el.className = 'evidence-card';
  const cx = Number(n.x ?? (560 + idx * 920));
  const cy = Number(n.y ?? (920 + (idx % 2 === 0 ? -120 : 180)));
  const rot = Number(n.rotate ?? (idx % 2 === 0 ? -2.2 : 1.9));
  el.style.left = (cx - 345) + 'px';
  el.style.top = (cy - 280) + 'px';
  el.style.transform = `rotate(${{rot}}deg)`;

  const imgHtml = n.image ? `<img class="card-photo" src="./media/${{n.image}}" alt="" />` : '';
  const hlHtml = n.highlight ? `<div class="hl-wrap"><div class="hl-bar"></div><span class="hl-text">${{n.highlight}}</span></div>` : '';
  const statHtml = n.stat
    ? `<div class="stat-box"><span class="stat-lbl">${{n.stat.label || 'METRIC'}}</span><span class="stat-val" data-stat="1">0</span></div>`
    : '';
  el.innerHTML = `
    <div class="pin-head"></div>
    <div class="kicker">${{n.kicker || ('EXHIBIT 0' + (idx + 1))}}</div>
    <h2 class="headline">${{n.headline || n.title || ''}}</h2>
    ${{hlHtml}}
    ${{imgHtml}}
    ${{statHtml}}
    ${{n.note ? `<p class="note">${{n.note}}</p>` : ''}}
  `;
  world.appendChild(el);
  return {{
    spec: n,
    el,
    cx,
    cy,
    rot,
    hlBar: el.querySelector('.hl-bar'),
    statVal: el.querySelector('[data-stat]'),
  }};
}});

// Build red-yarn SVG links between consecutive evidence pins
const yarnPaths = [];
for (let i = 0; i < nodeViews.length - 1; i++) {{
  const a = nodeViews[i], b = nodeViews[i + 1];
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const mx = (a.cx + b.cx) * 0.5;
  const my = (a.cy + b.cy) * 0.5 + 85;
  path.setAttribute('d', `M ${{a.cx}} ${{a.cy - 255}} Q ${{mx}} ${{my}} ${{b.cx}} ${{b.cy - 255}}`);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', CFG.yarnColor);
  path.setAttribute('stroke-width', '7');
  path.setAttribute('stroke-linecap', 'round');
  yarnSvg.appendChild(path);
  const len = path.getTotalLength();
  path.style.strokeDasharray = String(len);
  path.style.strokeDashoffset = String(len);
  yarnPaths.push({{ path, len, start: Number(b.spec.start ?? 0) - 0.45, end: Number(b.spec.start ?? 0) + 0.35 }});
}}

const interactiveOverlay = mountInteractiveOverlay(root, CFG.interactive, {{ width: CFG.width, height: CFG.height }});

function smoothstep(u) {{
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}}

function applyFrame(tRaw) {{
  const t = Math.max(0, Math.min(CFG.dur, Number(tRaw) || 0));

  // Locate active node & smooth camera glide between previous and active node
  let activeIdx = 0;
  for (let i = 0; i < nodeViews.length; i++) {{
    if (t >= Number(nodeViews[i].spec.start ?? 0)) activeIdx = i;
  }}
  const cur = nodeViews[activeIdx];
  const prev = nodeViews[Math.max(0, activeIdx - 1)];
  const transU = activeIdx === 0 ? 1 : smoothstep((t - Number(cur.spec.start ?? 0)) / 0.55);

  const camX = prev.cx + (cur.cx - prev.cx) * transU;
  const camY = prev.cy + (cur.cy - prev.cy) * transU;
  const localU = Math.max(0, Math.min(1, (t - Number(cur.spec.start ?? 0)) / Math.max(0.1, Number(cur.spec.end ?? CFG.dur) - Number(cur.spec.start ?? 0))));
  const baseZoom = Number(cur.spec.zoom ?? 1.05);
  const zoom = baseZoom + localU * 0.06;
  const tx = CFG.width * 0.5 - camX * zoom;
  const ty = CFG.height * 0.46 - camY * zoom;
  world.style.transform = `translate3d(${{tx.toFixed(1)}}px, ${{ty.toFixed(1)}}px, 0) scale(${{zoom.toFixed(4)}})`;

  // Animate red yarn paths
  for (const yp of yarnPaths) {{
    const u = smoothstep((t - yp.start) / Math.max(0.05, yp.end - yp.start));
    yp.path.style.strokeDashoffset = (yp.len * (1 - u)).toFixed(1);
  }}

  // Animate marker highlighter & kinetic stat counters per card
  for (const nv of nodeViews) {{
    const s = Number(nv.spec.start ?? 0);
    const u = smoothstep((t - (s + 0.15)) / 0.65);
    if (nv.hlBar) nv.hlBar.style.transform = `scaleX(${{u.toFixed(3)}})`;
    if (nv.statVal && nv.spec.stat) {{
      const from = Number(nv.spec.stat.from ?? 0);
      const to = Number(nv.spec.stat.to ?? 100);
      const val = Math.round(from + (to - from) * u);
      nv.statVal.textContent = `${{nv.spec.stat.prefix || ''}}${{val.toLocaleString()}}${{nv.spec.stat.suffix || ''}}`;
    }}
  }}

  const curCap = CFG.captions.find((c) => t >= c.start && t <= c.end);
  capBox.textContent = curCap ? curCap.text : '';
  interactiveOverlay.update(t);
}}

const tl = gsap.timeline({{ paused: true }});
const state = {{ t: 0 }};
tl.to(state, {{ t: CFG.dur, duration: CFG.dur, ease: 'none', onUpdate: () => applyFrame(state.t) }}, 0);
window.__timelines = window.__timelines || {{}};
window.__timelines['main'] = tl;
window.DUR = CFG.dur;
window.FPS = CFG.fps;
window.seek = (t) => {{ tl.totalTime(Math.max(0, Math.min(CFG.dur, t))); applyFrame(t); }};
window.READY = document.fonts.ready.then(() => {{ applyFrame(0); return true; }});
</script>
</body>
</html>
"""
    out_file = out_dir / "index.html"
    out_file.write_text(page, encoding="utf-8", newline="\n")
    return out_file


def main() -> int:
    ap = argparse.ArgumentParser(description="Build 30fps Editorial Collage HyperFrames composition.")
    ap.add_argument("--storyboard", type=Path, required=True)
    ap.add_argument("--media-dir", type=Path, default=None)
    ap.add_argument("--words", type=Path, default=None)
    ap.add_argument("--audio", type=Path, default=None)
    ap.add_argument("--out-dir", type=Path, required=True)
    args = ap.parse_args()

    out = build_collage(args.storyboard, args.media_dir, args.words, args.audio, args.out_dir)
    print(f"OK: Built Editorial Collage HyperFrames project -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
