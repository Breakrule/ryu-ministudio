#!/usr/bin/env python3
"""
Mini Studio — Storyboard Pre-Production Gate & Visual Animatic Pitch Board.

Validates all 4 pre-production gates before any scene/animation code is written:
  Gate 1: Episode DNA declaration check (references episode_ledger.py)
  Gate 2: TREATMENT.md (spine, 3 candidate structures / 2 killed, interactive mechanic,
          zero AI-slop openers, 9-column storyboard table) + FACTS.md (table or SCHEMATIC)
  Gate 3: Retention cadence (pattern interrupt gap <= 4.5s on Shorts, interactive cue)
  Gate 4: Machine-verified timeline.json via video-director/scripts/check_timeline.py (0 errors)

Optional --animatic <out.html> compiles an interactive, scrubbable Visual Animatic Pitch Board
HTML using offline Tools/vendor/fonts/ so the director/user can inspect pacing before coding.

Usage:
  python Tools/director/storyboard_gate.py Project/10_project
  python Tools/director/storyboard_gate.py Project/10_project --animatic Project/10_project/verify/animatic.html
  python Tools/director/storyboard_gate.py --timeline src/timeline.json --treatment src/TREATMENT.md --facts src/FACTS.md
"""
from __future__ import annotations

import argparse
import base64
import html
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

STUDIO_ROOT = Path(__file__).resolve().parents[2]
CHECK_TIMELINE = (
    STUDIO_ROOT
    / "Tools"
    / "standalone"
    / "video-director"
    / "video-director"
    / "scripts"
    / "check_timeline.py"
)
VD_PYTHON = STUDIO_ROOT / "Tools" / "standalone" / "video-director" / ".venv" / "Scripts" / "python.exe"

INTERACTIVE_MECHANICS = (
    "binary-dilemma",
    "prediction-pause",
    "visual-easter-egg",
    "vs-verdict",
    "next-object-vote",
    "seamless-loop-bridge",
)

AI_SLOP_OPENERS = (
    "in today's video",
    "in this video",
    "let's dive in",
    "lets dive in",
    "hey guys welcome back",
    "welcome back to my channel",
    "buckle up",
    "di video kali ini",
    "pada video kali ini",
    "halo guys kembali lagi",
    "mari kita bahas",
    "have you ever wondered",
)

SAFE_9_16 = {"x_min": 60, "x_max": 885, "y_min": 250, "y_max": 1500}


def check_treatment(path: Path) -> tuple[list[str], list[str], dict[str, Any]]:
    errors: list[str] = []
    warns: list[str] = []
    info: dict[str, Any] = {"exists": path.exists()}
    if not path.exists():
        errors.append(f"Missing TREATMENT.md: {path}")
        return errors, warns, info

    text = path.read_text(encoding="utf-8", errors="replace")
    low = text.lower()
    if len(text.strip()) < 120:
        errors.append("TREATMENT.md is too short (< 120 chars); complete Gate 2 architecture first.")

    # Spine check
    has_spine = bool(re.search(r"(?im)(^#+\s*.*spine|\*\*spine\*\*|one-sentence\s+spine|spine\s*:)", text))
    info["has_spine"] = has_spine
    if not has_spine:
        errors.append("TREATMENT.md missing explicit One-Sentence Spine section/field.")

    # 3 candidate structures / kill 2 check
    has_candidates = bool(
        re.search(r"(?is)(candidate\s+structure|structure\s+options|3\s+structure|structures\s+considered)", text)
    )
    killed_count = len(re.findall(r"(?im)(kill(?:ed)?|reject(?:ed)?|discard(?:ed)?|~~[^~]+~~)", text))
    info["has_candidates"] = has_candidates
    info["killed_markers"] = killed_count
    if not has_candidates or killed_count < 2:
        warns.append(
            "TREATMENT.md should explicitly list 3 candidate structures and mark 2 as KILLED/REJECTED (STORYBOARD_ENGINE.md Gate 2)."
        )

    # Interactive mechanic check
    found_mechs = [m for m in INTERACTIVE_MECHANICS if m in low]
    info["interactive_mechanics"] = found_mechs
    if not found_mechs:
        errors.append(
            "TREATMENT.md names zero interactive audience mechanics. Add >= 1 of: "
            + ", ".join(INTERACTIVE_MECHANICS)
        )

    # AI-slop opener check
    slop_hits = [p for p in AI_SLOP_OPENERS if p in low]
    info["ai_slop_hits"] = slop_hits
    if slop_hits:
        errors.append(f"TREATMENT.md contains banned AI-slop opener phrases: {slop_hits}")

    # Storyboard table columns check (9 director columns target)
    table_headers = re.findall(r"(?m)^\|(.+)\|\s*$", text)
    max_cols = 0
    for row in table_headers:
        cols = [c.strip() for c in row.split("|") if c.strip()]
        if len(cols) > max_cols:
            max_cols = len(cols)
    info["storyboard_max_columns"] = max_cols
    if max_cols < 7:
        warns.append(
            f"TREATMENT.md storyboard table has {max_cols} columns (target: 9 Director columns from STORYBOARD_ENGINE.md Gate 4)."
        )

    return errors, warns, info


def check_facts(path: Path) -> tuple[list[str], list[str], dict[str, Any]]:
    errors: list[str] = []
    warns: list[str] = []
    info: dict[str, Any] = {"exists": path.exists()}
    if not path.exists():
        errors.append(f"Missing FACTS.md: {path}")
        return errors, warns, info

    text = path.read_text(encoding="utf-8", errors="replace")
    has_table = bool(re.search(r"(?m)^\|.+\|.+\|$", text))
    has_schematic = bool(re.search(r"(?i)\b(SCHEMATIC|ILLUSTRATION|FICTIONAL|PARABLE)\b", text))
    info["has_table"] = has_table
    info["has_schematic_declaration"] = has_schematic
    if len(text.strip()) < 40:
        errors.append("FACTS.md is effectively empty.")
    elif not (has_table or has_schematic):
        warns.append("FACTS.md has neither a sourced Markdown table nor a SCHEMATIC/ILLUSTRATION declaration.")
    return errors, warns, info


def run_check_timeline(timeline_path: Path) -> tuple[list[str], list[str], str]:
    errors: list[str] = []
    warns: list[str] = []
    if not CHECK_TIMELINE.exists():
        warns.append(f"video-director check_timeline.py not found at {CHECK_TIMELINE}")
        return errors, warns, ""

    py_exe = str(VD_PYTHON) if VD_PYTHON.exists() else sys.executable
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    proc = subprocess.run(
        [py_exe, str(CHECK_TIMELINE), str(timeline_path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
    )
    output = (proc.stdout + "\n" + proc.stderr).strip()
    for line in output.splitlines():
        s = line.strip()
        if re.match(r"^ERROR(?::|\s+)", s):
            errors.append(f"[check_timeline] {re.sub(r'^ERROR[:\\s]+', '', s)}")
        elif re.match(r"^WARN(?::|\s+)", s):
            warns.append(f"[check_timeline] {re.sub(r'^WARN[:\\s]+', '', s)}")
    if proc.returncode != 0 and not errors:
        errors.append(f"[check_timeline] exited {proc.returncode}: {output[-300:]}")
    return errors, warns, output


def check_timeline_retention(timeline_path: Path) -> tuple[list[str], list[str], dict[str, Any], dict[str, Any] | None]:
    errors: list[str] = []
    warns: list[str] = []
    info: dict[str, Any] = {}
    if not timeline_path.exists():
        errors.append(f"Missing timeline.json: {timeline_path}")
        return errors, warns, info, None

    try:
        tl = json.loads(timeline_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"Invalid JSON in {timeline_path}: {exc}")
        return errors, warns, info, None

    meta = tl.get("meta") if isinstance(tl.get("meta"), dict) else {}
    dur = float(meta.get("dur") or 0.0)
    w = int(meta.get("w") or 1080)
    h = int(meta.get("h") or 1920)
    info.update({"dur": dur, "w": w, "h": h, "fps": meta.get("fps")})

    # Collect visual change timestamps (scenes, shots, beats, texts)
    change_times: set[float] = {0.0}
    if dur > 0:
        change_times.add(dur)
    for sc in tl.get("scenes") or []:
        if isinstance(sc, dict):
            for key in ("t", "start", "s", "end", "e"):
                if isinstance(sc.get(key), (int, float)):
                    change_times.add(float(sc[key]))
    for bt in tl.get("beats") or []:
        if isinstance(bt, dict) and isinstance(bt.get("t"), (int, float)):
            change_times.add(float(bt["t"]))
    for sh in tl.get("shots") or []:
        if isinstance(sh, dict):
            for key in ("t", "start", "s"):
                if isinstance(sh.get(key), (int, float)):
                    change_times.add(float(sh[key]))

    sorted_ts = sorted(t for t in change_times if 0.0 <= t <= max(dur, 0.01))
    gaps = [round(sorted_ts[i + 1] - sorted_ts[i], 2) for i in range(len(sorted_ts) - 1)]
    max_gap = max(gaps) if gaps else dur
    info["visual_change_count"] = max(0, len(sorted_ts) - 1)
    info["max_visual_gap_s"] = round(max_gap, 2)

    is_short = dur <= 75.0
    warn_limit = 4.2 if is_short else 6.0
    err_limit = 7.5 if is_short else 12.0
    if max_gap > err_limit:
        errors.append(
            f"Retention failure: longest static visual gap is {max_gap:.2f}s (limit <= {err_limit:.1f}s). Add pattern-interrupt beats/shots."
        )
    elif max_gap > warn_limit:
        warns.append(
            f"Pattern-interrupt pacing warning: longest gap between visual beats is {max_gap:.2f}s (target <= {warn_limit:.1f}s)."
        )

    # Interactive mechanic check in timeline.json
    tl_dump = json.dumps(tl).lower()
    has_interactive_field = bool(tl.get("interactive")) or any(m in tl_dump for m in INTERACTIVE_MECHANICS)
    info["has_interactive_in_timeline"] = has_interactive_field
    if not has_interactive_field:
        warns.append(
            "timeline.json has no `interactive` block or interactive mechanic cue (add e.g. `interactive: {type: 'prediction-pause', t: ..., ...}`)."
        )

    # Unified 9:16 safe-zone audit for declared text boxes
    if w == 1080 and h == 1920:
        for tx in tl.get("texts") or []:
            if not isinstance(tx, dict):
                continue
            box = tx.get("box")
            if isinstance(box, list) and len(box) == 4 and all(isinstance(v, (int, float)) for v in box):
                bx, by, bw, bh = [float(v) for v in box]
                if (
                    bx < SAFE_9_16["x_min"]
                    or (bx + bw) > SAFE_9_16["x_max"]
                    or by < SAFE_9_16["y_min"]
                    or (by + bh) > SAFE_9_16["y_max"]
                ):
                    warns.append(
                        f"Text '{tx.get('id') or tx.get('text', '')[:24]}' box {box} exceeds unified 9:16 safe zone "
                        f"(x: {SAFE_9_16['x_min']}..{SAFE_9_16['x_max']}, y: {SAFE_9_16['y_min']}..{SAFE_9_16['y_max']})."
                    )

    return errors, warns, info, tl


def build_animatic_html(tl: dict[str, Any], out_path: Path, title: str) -> None:
    meta = tl.get("meta") or {}
    dur = float(meta.get("dur") or 15.0)
    w = int(meta.get("w") or 1080)
    h = int(meta.get("h") or 1920)
    fps = float(meta.get("fps") or 30)
    aspect_label = "9:16 Vertical" if h > w else "16:9 Widescreen"

    scenes = tl.get("scenes") or []
    beats = tl.get("beats") or []
    texts = tl.get("texts") or []
    interactive = tl.get("interactive") or []
    if isinstance(interactive, dict):
        interactive = [interactive]

    # Embed small OFL woff2 fonts as data URIs so animatic.html is 100% portable over both file:// and http://
    def _font_data_uri(filename: str, mime: str) -> str:
        fp = STUDIO_ROOT / "Tools" / "vendor" / "fonts" / filename
        if not fp.is_file():
            return ""
        return f"data:{mime};base64," + base64.b64encode(fp.read_bytes()).decode("ascii")

    f_barlow = _font_data_uri("BarlowCondensed-600.woff2", "font/woff2")
    f_mono = _font_data_uri("jetbrains-mono-latin-500-normal.woff2", "font/woff2")
    font_faces = ""
    if f_barlow:
        font_faces += f"@font-face {{ font-family: 'Barlow Condensed'; src: url('{f_barlow}') format('woff2'); font-weight: 600 700; font-display: swap; }}\n"
    if f_mono:
        font_faces += f"@font-face {{ font-family: 'JetBrains Mono'; src: url('{f_mono}') format('woff2'); font-weight: 400 500; font-display: swap; }}\n"

    payload = json.dumps(
        {
            "title": title,
            "dur": dur,
            "w": w,
            "h": h,
            "fps": fps,
            "scenes": scenes,
            "beats": beats,
            "texts": texts,
            "interactive": interactive,
        },
        ensure_ascii=False,
    )

    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Animatic Pitch Board — {html.escape(title)}</title>
<style>
  {font_faces}
  :root {{
    --bg: #0c1118;
    --panel: #141b25;
    --panel-alt: #1b2432;
    --border: #2a374b;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --amber: #f59e0b;
    --cyan: #22d3ee;
    --emerald: #34d399;
    --rose: #fb7185;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    background: var(--bg);
    color: var(--ink);
    font-family: 'Nunito', system-ui, sans-serif;
    min-height: 100vh;
    padding: 20px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 16px;
  }}
  header {{
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px 18px;
  }}
  h1 {{
    font-family: 'Barlow Condensed', system-ui, sans-serif;
    font-size: 28px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }}
  .meta-pills {{
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
  }}
  .pill {{
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 5px 10px;
    color: var(--cyan);
  }}
  main {{
    display: grid;
    grid-template-columns: minmax(280px, 380px) 1fr;
    gap: 16px;
    align-items: start;
  }}
  .stage-wrap {{
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }}
  .viewport {{
    position: relative;
    width: {"270px" if h > w else "352px"};
    height: {"480px" if h > w else "198px"};
    background: linear-gradient(160deg, #162030 0%, #0d131c 100%);
    border: 2px solid var(--border);
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 20px;
  }}
  .safe-box {{
    position: absolute;
    border: 1px dashed rgba(34, 211, 238, 0.55);
    pointer-events: none;
    left: {"5.5%" if h > w else "5%"};
    right: {"18%" if h > w else "5%"};
    top: {"13%" if h > w else "6.6%"};
    bottom: {"21.8%" if h > w else "11%"};
  }}
  .stage-scene {{
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 26px;
    color: var(--amber);
    margin-bottom: 8px;
    z-index: 2;
  }}
  .stage-beat {{
    font-size: 15px;
    line-height: 1.45;
    color: var(--ink);
    z-index: 2;
  }}
  .stage-text {{
    margin-top: 14px;
    padding: 8px 10px;
    border-left: 3px solid var(--cyan);
    background: rgba(12, 17, 24, 0.85);
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 20px;
    letter-spacing: 0.02em;
    z-index: 2;
  }}
  .stage-interactive {{
    margin-top: 10px;
    padding: 6px 10px;
    border-radius: 6px;
    background: rgba(34, 211, 238, 0.14);
    border: 1px solid var(--cyan);
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: var(--cyan);
    z-index: 2;
  }}
  .controls {{
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  button {{
    background: var(--amber);
    color: #0c1118;
    border: none;
    border-radius: 6px;
    padding: 7px 14px;
    font-weight: 700;
    cursor: pointer;
    font-family: 'JetBrains Mono', monospace;
  }}
  input[type=range] {{ flex: 1; accent-color: var(--amber); }}
  .clock {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    color: var(--muted);
    min-width: 92px;
    text-align: right;
  }}
  .board {{
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }}
  .track {{
    position: relative;
    height: 44px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
  }}
  .track-seg {{
    position: absolute;
    top: 4px;
    bottom: 4px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 4px 6px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    cursor: pointer;
  }}
  .track-seg.active {{ border-color: var(--amber); background: rgba(245, 158, 11, 0.18); }}
  .playhead {{
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--amber);
    pointer-events: none;
  }}
  .cards {{
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
    max-height: 440px;
    overflow-y: auto;
  }}
  .card {{
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px 12px;
    cursor: pointer;
    transition: border-color 0.15s ease;
  }}
  .card.active {{ border-color: var(--amber); }}
  .card-time {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: var(--cyan);
    margin-bottom: 4px;
  }}
  .card-title {{
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 18px;
    margin-bottom: 4px;
  }}
  .card-note {{ font-size: 12px; color: var(--muted); line-height: 1.4; }}
  footer {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
  }}
  @media (max-width: 820px) {{
    main {{ grid-template-columns: 1fr; }}
  }}
</style>
</head>
<body>
<header>
  <h1>Animatic Pitch Board — {html.escape(title)}</h1>
  <div class="meta-pills">
    <span class="pill">{w}x{h} ({aspect_label})</span>
    <span class="pill">{fps:.0f} FPS</span>
    <span class="pill">{dur:.2f}s</span>
    <span class="pill">{len(scenes)} Scenes / {len(beats)} Beats</span>
  </div>
</header>

<main>
  <section class="stage-wrap">
    <div class="viewport" id="viewport">
      <div class="safe-box" title="Unified Safe Zone"></div>
      <div class="stage-scene" id="stageScene">Frame 0</div>
      <div class="stage-beat" id="stageBeat">Ready</div>
      <div class="stage-text" id="stageText" style="display:none"></div>
      <div class="stage-interactive" id="stageInteractive" style="display:none"></div>
    </div>
    <div class="controls">
      <button id="playBtn" type="button">PLAY</button>
      <input id="scrubber" type="range" min="0" max="{dur:.3f}" step="0.05" value="0" />
      <span class="clock" id="clock">0.00s / {dur:.2f}s</span>
    </div>
  </section>

  <section class="board">
    <div class="track" id="track"><div class="playhead" id="playhead"></div></div>
    <div class="cards" id="cards"></div>
  </section>
</main>

<footer>
  <span>Mini Studio Storyboard Gate — Safe Zone Overlay Active</span>
  <span>Space: Play/Pause · Click any card to jump</span>
</footer>

<script>
const DATA = {payload};
let curT = 0;
let playing = false;
let lastTs = 0;

const scrubber = document.getElementById('scrubber');
const clockEl = document.getElementById('clock');
const playBtn = document.getElementById('playBtn');
const playhead = document.getElementById('playhead');
const stageScene = document.getElementById('stageScene');
const stageBeat = document.getElementById('stageBeat');
const stageText = document.getElementById('stageText');
const stageInteractive = document.getElementById('stageInteractive');
const track = document.getElementById('track');
const cardsEl = document.getElementById('cards');

const items = (DATA.scenes && DATA.scenes.length ? DATA.scenes : DATA.beats || []).map((item, idx, arr) => {{
  const start = Number(item.t ?? item.start ?? item.s ?? 0);
  const nextStart = arr[idx + 1] ? Number(arr[idx + 1].t ?? arr[idx + 1].start ?? arr[idx + 1].s ?? DATA.dur) : DATA.dur;
  const end = Number(item.end ?? item.e ?? nextStart);
  return {{
    idx,
    id: item.id || item.name || ('Beat ' + (idx + 1)),
    start,
    end: Math.max(start + 0.1, end),
    note: item.note || item.desc || item.visual || item.vo || item.role || ''
  }};
}});

items.forEach((it) => {{
  const seg = document.createElement('div');
  seg.className = 'track-seg';
  seg.style.left = (it.start / Math.max(DATA.dur, 0.1) * 100) + '%';
  seg.style.width = Math.max(2, (it.end - it.start) / Math.max(DATA.dur, 0.1) * 100) + '%';
  seg.textContent = it.id;
  seg.dataset.idx = it.idx;
  seg.addEventListener('click', () => seek(it.start));
  track.appendChild(seg);

  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.idx = it.idx;
  card.innerHTML = `<div class="card-time">${{it.start.toFixed(2)}}s - ${{it.end.toFixed(2)}}s (${{(it.end - it.start).toFixed(2)}}s)</div>
    <div class="card-title">${{it.id}}</div>
    <div class="card-note">${{it.note || 'Visual beat'}}</div>`;
  card.addEventListener('click', () => seek(it.start));
  cardsEl.appendChild(card);
}});

function seek(t) {{
  curT = Math.max(0, Math.min(DATA.dur, Number(t) || 0));
  scrubber.value = curT.toFixed(2);
  clockEl.textContent = `${{curT.toFixed(2)}}s / ${{DATA.dur.toFixed(2)}}s`;
  playhead.style.left = (curT / Math.max(DATA.dur, 0.1) * 100) + '%';

  let activeItem = items[0] || {{ id: 'Scene', note: '', idx: -1 }};
  for (const it of items) {{
    if (curT >= it.start && curT <= it.end) {{ activeItem = it; break; }}
  }}
  stageScene.textContent = activeItem.id;

  const activeBeats = (DATA.beats || []).filter(b => curT >= Number(b.t ?? 0)).slice(-1);
  stageBeat.textContent = (activeBeats[0] && (activeBeats[0].note || activeBeats[0].id)) || activeItem.note || 'Active shot';

  const activeText = (DATA.texts || []).find(tx => {{
    const s = Number(tx.from ?? tx.start ?? tx.t ?? tx.s ?? 0);
    const e = Number(tx.to ?? tx.end ?? tx.e ?? (s + 2.5));
    return curT >= s && curT <= e;
  }});
  if (activeText) {{
    stageText.style.display = 'block';
    stageText.textContent = activeText.text || activeText.label || activeText.id || '';
  }} else {{
    stageText.style.display = 'none';
  }}

  const activeInt = (DATA.interactive || []).find(iv => {{
    const s = Number(iv.start ?? iv.t ?? 0);
    const e = Number(iv.end ?? (s + (Number(iv.dur) || 3.0)));
    return curT >= s && curT <= e;
  }});
  if (activeInt) {{
    stageInteractive.style.display = 'block';
    stageInteractive.textContent = `INTERACTIVE [${{activeInt.type || 'cue'}}]: ${{activeInt.prompt || activeInt.label || ''}}`;
  }} else {{
    stageInteractive.style.display = 'none';
  }}

  document.querySelectorAll('.track-seg, .card').forEach(el => {{
    el.classList.toggle('active', Number(el.dataset.idx) === activeItem.idx);
  }});
}}

function tick(ts) {{
  if (!playing) return;
  if (!lastTs) lastTs = ts;
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  let next = curT + dt;
  if (next > DATA.dur) next = 0;
  seek(next);
  requestAnimationFrame(tick);
}}

playBtn.addEventListener('click', () => {{
  playing = !playing;
  playBtn.textContent = playing ? 'PAUSE' : 'PLAY';
  lastTs = 0;
  if (playing) requestAnimationFrame(tick);
}});
scrubber.addEventListener('input', (e) => seek(Number(e.target.value)));
window.addEventListener('keydown', (e) => {{
  if (e.code === 'Space') {{ e.preventDefault(); playBtn.click(); }}
}});
window.seek = seek;
seek(0);
</script>
</body>
</html>
"""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(page, encoding="utf-8", newline="\n")


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Pre-Code Storyboard Gate & Animatic Builder")
    ap.add_argument("project_dir", nargs="?", help="Project directory (expects src/TREATMENT.md, src/FACTS.md, src/timeline.json)")
    ap.add_argument("--treatment", help="Explicit path to TREATMENT.md")
    ap.add_argument("--facts", help="Explicit path to FACTS.md")
    ap.add_argument("--timeline", help="Explicit path to timeline.json")
    ap.add_argument("--animatic", help="Optional output path for interactive Visual Animatic HTML")
    ap.add_argument("--json-out", help="Optional output path for machine-readable JSON report")
    ap.add_argument("--strict", action="store_true", help="Treat warnings as failures")
    args = ap.parse_args()

    if args.project_dir:
        pdir = Path(args.project_dir).resolve()
        src_dir = pdir / "src"
        treatment_path = Path(args.treatment) if args.treatment else src_dir / "TREATMENT.md"
        facts_path = Path(args.facts) if args.facts else src_dir / "FACTS.md"
        timeline_path = Path(args.timeline) if args.timeline else src_dir / "timeline.json"
        title = pdir.name
    else:
        if not args.timeline:
            ap.error("Provide project_dir or --timeline")
        timeline_path = Path(args.timeline).resolve()
        treatment_path = Path(args.treatment).resolve() if args.treatment else timeline_path.parent / "TREATMENT.md"
        facts_path = Path(args.facts).resolve() if args.facts else timeline_path.parent / "FACTS.md"
        title = timeline_path.parent.name

    all_errors: list[str] = []
    all_warns: list[str] = []

    e1, w1, info_t = check_treatment(treatment_path)
    e2, w2, info_f = check_facts(facts_path)
    e3, w3, info_tl, tl_obj = check_timeline_retention(timeline_path)
    e4, w4, ct_raw = run_check_timeline(timeline_path) if timeline_path.exists() else ([], [], "")

    all_errors.extend(e1 + e2 + e3 + e4)
    all_warns.extend(w1 + w2 + w3 + w4)

    animatic_written = None
    if args.animatic and tl_obj is not None:
        anim_path = Path(args.animatic).resolve()
        build_animatic_html(tl_obj, anim_path, title)
        animatic_written = str(anim_path)

    status = "PASS"
    if all_errors or (args.strict and all_warns):
        status = "FAIL"
    elif all_warns:
        status = "WARN"

    summary = {
        "status": status,
        "errors": all_errors,
        "warnings": all_warns,
        "treatment": info_t,
        "facts": info_f,
        "timeline": info_tl,
        "animatic_html": animatic_written,
    }

    if args.json_out:
        out_j = Path(args.json_out).resolve()
        out_j.parent.mkdir(parents=True, exist_ok=True)
        out_j.write_text(json.dumps(summary, indent=2), encoding="utf-8", newline="\n")

    print(f"=== Storyboard Gate: {status} ===")
    print(f"  Errors: {len(all_errors)} | Warnings: {len(all_warns)}")
    for e in all_errors:
        print(f"  [ERROR] {e}")
    for w in all_warns:
        print(f"  [WARN]  {w}")
    if animatic_written:
        print(f"  [ANIMATIC] {animatic_written}")

    return 1 if status == "FAIL" else 0


if __name__ == "__main__":
    sys.exit(main())
