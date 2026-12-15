#!/usr/bin/env python3
"""Mini Studio — Hand-Drawn Illustrated Cinema HyperFrames Project Builder (24 fps).

Generates a self-contained, 100% offline 24 fps HyperFrames composition supporting:
  - Single-layer shots (`image: "shot_01.jpg"`) OR 2.5D depth parallax (`layers: {bg, mid, fg}`)
  - Alternating camera moves (`push`, `pull`, `pan_left`, `pan_right`, `tilt_up`)
  - Motivated shot transitions (`cut`, `whip_left`, `whip_right`, `ink_wipe`, `match_zoom`, `flash`)
  - Beat-locked SFX cue export (`--cues-out`) for `master_audio.py` / `real-sound`
  - Deterministic 12 Hz film grain + unified safe-zone word-synced SIL OFL captions (`Barlow Condensed` + `Lora`)
  - Full 6-mechanic interactive overlays (`Tools/director/interactive_overlays.js`) + legacy `interactive_card` support
"""

from __future__ import annotations

import argparse
import html
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
VENDOR_JS = ROOT / "Tools" / "vendor" / "js" / "gsap.min.js"
VENDOR_FONTS = ROOT / "Tools" / "vendor" / "fonts"
INTERACTIVE_JS = ROOT / "Tools" / "director" / "interactive_overlays.js"


def group_words_into_captions(words: list[dict], max_words: int = 3) -> list[dict]:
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


def build_project(
    storyboard_path: Path,
    shots_dir: Path,
    words_path: Path | None,
    audio_path: Path | None,
    out_dir: Path,
    cues_out: Path | None = None,
) -> Path:
    sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
    aspect = sb.get("aspect", "9:16")
    width, height = (1920, 1080) if aspect == "16:9" else (1080, 1920)
    fps = int(sb.get("fps", 24))
    accent = sb.get("accent", "#F2B544")
    shots = sb.get("shots", [])
    if not shots:
        raise SystemExit("[build_cinema] storyboard.json has no shots[].")

    total_dur = max(float(s["end"]) for s in shots)
    inter_card = sb.get("interactive_card")
    interactive_cues = list(sb.get("interactive") or [])
    if inter_card and not interactive_cues:
        card_dur = float(inter_card.get("duration", 3.0))
        start_c = float(shots[-1]["end"])
        total_dur = max(total_dur, start_c + card_dur)
        opts = inter_card.get("options") or ["OPTION A", "OPTION B"]
        interactive_cues.append({
            "type": "binary-dilemma",
            "start": start_c,
            "dur": card_dur,
            "prompt": inter_card.get("prompt", "WHAT WOULD YOU DO?"),
            "optionA": opts[0] if len(opts) > 0 else "A",
            "optionB": opts[1] if len(opts) > 1 else "B",
            "accent": accent,
            "position": "middle",
        })

    # Prepare local offline assets inside episode folder
    (out_dir / "vendor" / "fonts").mkdir(parents=True, exist_ok=True)
    (out_dir / "media" / "shots").mkdir(parents=True, exist_ok=True)
    if VENDOR_JS.is_file():
        shutil.copy2(VENDOR_JS, out_dir / "vendor" / "gsap.min.js")
    if INTERACTIVE_JS.is_file():
        shutil.copy2(INTERACTIVE_JS, out_dir / "vendor" / "interactive_overlays.js")
    for fn in ("BarlowCondensed-600.woff2", "Lora-Variable.ttf", "jetbrains-mono-latin-500-normal.woff2", "Nunito-Var.ttf"):
        src_f = VENDOR_FONTS / fn
        if src_f.is_file():
            shutil.copy2(src_f, out_dir / "vendor" / "fonts" / fn)

    def copy_shot_asset(img_name: str) -> None:
        if not img_name:
            return
        src_img = shots_dir / img_name
        if src_img.is_file():
            shutil.copy2(src_img, out_dir / "media" / "shots" / src_img.name)

    sfx_cues: list[dict] = []
    for idx, sh in enumerate(shots):
        if sh.get("image"):
            copy_shot_asset(sh["image"])
        layers = sh.get("layers")
        if isinstance(layers, dict):
            for lkey in ("bg", "mid", "fg"):
                if layers.get(lkey):
                    copy_shot_asset(layers[lkey])
        tr = str(sh.get("transition", "cut"))
        if idx > 0 and tr != "cut":
            sfx_cues.append({
                "t": round(float(sh["start"]), 3),
                "transition": tr,
                "sfx_hint": "whip_whoosh" if "whip" in tr else ("ink_brush" if "ink" in tr else "impact_hit"),
            })

    if cues_out:
        cues_out.parent.mkdir(parents=True, exist_ok=True)
        cues_out.write_text(json.dumps({"fps": fps, "duration": total_dur, "cues": sfx_cues}, indent=2) + "\n", encoding="utf-8", newline="\n")

    audio_rel = ""
    if audio_path and audio_path.is_file():
        shutil.copy2(audio_path, out_dir / "media" / audio_path.name)
        audio_rel = f"media/{audio_path.name}"

    captions: list[dict] = []
    if words_path and words_path.is_file():
        wdata = json.loads(words_path.read_text(encoding="utf-8"))
        wlist = wdata.get("words", []) if isinstance(wdata, dict) else wdata
        captions = group_words_into_captions(wlist, max_words=3)

    cap_bottom = "440px" if aspect == "9:16" else "140px"
    cap_left = "64px" if aspect == "9:16" else "120px"
    cap_right = "200px" if aspect == "9:16" else "120px"
    cap_size = "68px" if aspect == "9:16" else "56px"

    shots_json = json.dumps(shots, ensure_ascii=False)
    caps_json = json.dumps(captions, ensure_ascii=False)
    inter_json = json.dumps(interactive_cues, ensure_ascii=False)
    audio_tag = f'<audio id="master-audio" src="{html.escape(audio_rel)}" data-start="0" data-duration="{total_dur:.3f}"></audio>' if audio_rel else ""

    index_html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>{html.escape(sb.get("title", "Hand-Drawn Cinema"))}</title>
<style>
  @font-face {{ font-family: 'Barlow Condensed'; font-weight: 600 700; src: url('./vendor/fonts/BarlowCondensed-600.woff2') format('woff2'); }}
  @font-face {{ font-family: 'Lora'; font-weight: 400 700; src: url('./vendor/fonts/Lora-Variable.ttf') format('truetype'); }}
  @font-face {{ font-family: 'JetBrains Mono'; font-weight: 400 500; src: url('./vendor/fonts/jetbrains-mono-latin-500-normal.woff2') format('woff2'); }}
  @font-face {{ font-family: 'Nunito'; font-weight: 400 700; src: url('./vendor/fonts/Nunito-Var.ttf') format('truetype'); }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {width}px; height: {height}px; overflow: hidden; background: #101218; font-family: 'Barlow Condensed', sans-serif; }}
  #root {{ position: relative; width: {width}px; height: {height}px; overflow: hidden; background: #101218; }}
  .shot-wrap {{ position: absolute; inset: 0; overflow: hidden; opacity: 0; will-change: transform, opacity, clip-path; }}
  .shot-img {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform-origin: 50% 50%; will-change: transform; }}
  #flash-layer {{ position: absolute; inset: 0; background: #F8FAFC; opacity: 0; pointer-events: none; z-index: 25; }}
  #vignette {{ position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(12,10,16,0.52) 100%); z-index: 20; }}
  #grain {{ position: absolute; inset: 0; pointer-events: none; z-index: 21; opacity: 0.09; mix-blend-mode: overlay; }}
  #caption-box {{
    position: absolute; left: {cap_left}; right: {cap_right}; bottom: {cap_bottom}; z-index: 30;
    text-align: center; font-size: {cap_size}; font-weight: 700; line-height: 1.06;
    color: {accent}; letter-spacing: 0.015em; text-transform: uppercase;
    text-shadow: 0 4px 0 #101218, 0 0 18px rgba(16,18,24,0.92), -3px -3px 0 #101218, 3px -3px 0 #101218, -3px 3px 0 #101218, 3px 3px 0 #101218;
  }}
</style>
</head>
<body>
<div id="root" data-composition-id="handdrawn-cinema" data-start="0" data-duration="{total_dur:.3f}" data-width="{width}" data-height="{height}" data-fps="{fps}">
  <div id="stage"></div>
  <div id="vignette"></div>
  <canvas id="grain" width="{width // 4}" height="{height // 4}"></canvas>
  <div id="flash-layer"></div>
  <div id="caption-box"></div>
  {audio_tag}
</div>
<script src="./vendor/gsap.min.js"></script>
<script type="module">
import {{ mountInteractiveOverlay }} from './vendor/interactive_overlays.js';

const SHOTS = {shots_json};
const CAPTIONS = {caps_json};
const INTERACTIVE = {inter_json};
const DUR = {total_dur:.3f};
const FPS = {fps};

function mulberry32(a) {{
  return function() {{
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }};
}}
const gCanvas = document.getElementById('grain');
const gCtx = gCanvas.getContext('2d');
let lastGrainBucket = -1;
function drawGrain(t) {{
  const bucket = Math.floor(t * 12);
  if (bucket === lastGrainBucket) return;
  lastGrainBucket = bucket;
  const img = gCtx.createImageData(gCanvas.width, gCanvas.height);
  const rng = mulberry32(bucket * 9973 + 17);
  for (let i = 0; i < img.data.length; i += 4) {{
    const v = Math.floor(rng() * 255);
    img.data[i] = img.data[i+1] = img.data[i+2] = v;
    img.data[i+3] = 255;
  }}
  gCtx.putImageData(img, 0, 0);
}}

const root = document.getElementById('root');
const stage = document.getElementById('stage');
const flashEl = document.getElementById('flash-layer');
const capBox = document.getElementById('caption-box');

const allImgs = [];
const shotEls = SHOTS.map((s, idx) => {{
  const wrap = document.createElement('div');
  wrap.className = 'shot-wrap';
  wrap.dataset.idx = idx;
  const planes = [];
  if (s.layers && (s.layers.bg || s.layers.mid || s.layers.fg)) {{
    const specPlanes = [
      {{ src: s.layers.bg, depth: 0.55 }},
      {{ src: s.layers.mid, depth: 1.0 }},
      {{ src: s.layers.fg, depth: 1.65 }},
    ];
    for (const pl of specPlanes) {{
      if (!pl.src) continue;
      const img = document.createElement('img');
      img.className = 'shot-img';
      img.src = './media/shots/' + pl.src;
      wrap.appendChild(img);
      allImgs.push(img);
      planes.push({{ img, depth: pl.depth }});
    }}
  }} else if (s.image) {{
    const img = document.createElement('img');
    img.className = 'shot-img';
    img.src = './media/shots/' + s.image;
    wrap.appendChild(img);
    allImgs.push(img);
    planes.push({{ img, depth: 1.0 }});
  }}
  stage.appendChild(wrap);
  return {{ wrap, planes, spec: s }};
}});

const interactiveOverlay = mountInteractiveOverlay(root, INTERACTIVE, {{ width: {width}, height: {height} }});

function applyFrame(t) {{
  drawGrain(t);
  let flashAlpha = 0;

  for (const {{ wrap, planes, spec }} of shotEls) {{
    const active = t >= spec.start && t < spec.end;
    const tr = spec.transition || 'cut';
    const local = t - spec.start;
    if (!active) {{
      wrap.style.opacity = '0';
      continue;
    }}
    wrap.style.opacity = '1';
    wrap.style.transform = 'none';
    wrap.style.clipPath = 'none';

    // Motivated entry transition (first 0.24s)
    const tdur = 0.24;
    if (local < tdur && tr !== 'cut') {{
      const p = Math.max(0, Math.min(1, local / tdur));
      const ease = 1 - Math.pow(1 - p, 3);
      if (tr === 'whip_left') wrap.style.transform = `translate3d(${{((1 - ease) * 18).toFixed(2)}}%, 0, 0)`;
      else if (tr === 'whip_right') wrap.style.transform = `translate3d(${{(-(1 - ease) * 18).toFixed(2)}}%, 0, 0)`;
      else if (tr === 'ink_wipe') wrap.style.clipPath = `inset(0 ${{(100 * (1 - ease)).toFixed(1)}}% 0 0)`;
      else if (tr === 'match_zoom') wrap.style.transform = `scale(${{(1.24 - 0.24 * ease).toFixed(4)}})`;
      else if (tr === 'flash') flashAlpha = Math.max(flashAlpha, (1 - p) * 0.72);
    }}

    const u = Math.max(0, Math.min(1, local / Math.max(0.05, spec.end - spec.start)));
    const mv = spec.move || 'push';
    for (const {{ img, depth }} of planes) {{
      let sc = 1.0, tx = 0, ty = 0;
      if (mv === 'push') {{ sc = 1.0 + 0.11 * depth * u; }}
      else if (mv === 'pull') {{ sc = 1.0 + 0.11 * depth * (1 - u); }}
      else if (mv === 'pan_right') {{ sc = 1.12; tx = (-3.2 + 6.4 * u) * depth; }}
      else if (mv === 'pan_left') {{ sc = 1.12; tx = (3.2 - 6.4 * u) * depth; }}
      else if (mv === 'tilt_up') {{ sc = 1.12; ty = (2.8 - 5.6 * u) * depth; }}
      img.style.transform = `translate3d(${{tx.toFixed(2)}}%, ${{ty.toFixed(2)}}%, 0) scale(${{sc.toFixed(4)}})`;
    }}
  }}

  // Keep final frame gently visible during tail interactive card
  if (SHOTS.length && t >= SHOTS[SHOTS.length - 1].end) {{
    shotEls[shotEls.length - 1].wrap.style.opacity = '0.45';
  }}

  flashEl.style.opacity = flashAlpha.toFixed(3);
  const curCap = CAPTIONS.find(c => t >= c.start && t <= c.end);
  capBox.textContent = curCap ? curCap.text : '';
  interactiveOverlay.update(t);
}}

const tl = gsap.timeline({{ paused: true }});
const state = {{ t: 0 }};
tl.to(state, {{ t: DUR, duration: DUR, ease: 'none', onUpdate: () => applyFrame(state.t) }}, 0);
window.__timelines = window.__timelines || {{}};
window.__timelines['main'] = tl;
window.DUR = DUR;
window.FPS = FPS;
window.seek = (t) => {{ tl.totalTime(Math.max(0, Math.min(DUR, t))); applyFrame(t); }};
window.READY = Promise.all([
  document.fonts.ready,
  ...allImgs.map((img) => img.decode().catch(() => {{}})),
]).then(() => applyFrame(0));
</script>
</body>
</html>
"""
    out_file = out_dir / "index.html"
    out_file.write_text(index_html, encoding="utf-8", newline="\n")
    return out_file


def main() -> int:
    ap = argparse.ArgumentParser(description="Build 24fps Hand-Drawn Cinema HyperFrames composition.")
    ap.add_argument("--storyboard", type=Path, required=True)
    ap.add_argument("--shots-dir", type=Path, required=True)
    ap.add_argument("--words", type=Path, default=None)
    ap.add_argument("--audio", type=Path, default=None)
    ap.add_argument("--out-dir", type=Path, required=True)
    ap.add_argument("--cues-out", type=Path, default=None, help="Optional SFX transition cue sheet JSON output")
    args = ap.parse_args()

    out = build_project(args.storyboard, args.shots_dir, args.words, args.audio, args.out_dir, args.cues_out)
    print(f"OK: Built Hand-Drawn Cinema HyperFrames project -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
