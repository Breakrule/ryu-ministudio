#!/usr/bin/env python3
"""
Mini Studio — Stop-Motion Clay Diorama 3D Multi-Shot Engine Builder (`build_clay.py`)

Compiles a self-contained, 100% offline Three.js r187 multi-shot Clay Diorama composition
(`24 fps` smooth camera / `12 fps` on-twos tactile clay characters) from:
  - storyboard.json (multi-shot camera tracks, indoor/outdoor sets, cast configs & waypoints,
                     lip-sync speaker assignments, 6 eyebrow moods, interactive cues)
  - assets/vo/words.json (word timestamps driving real-time mouth visemes & safe-zone captions)

Outputs `<out-dir>/index.html` + `<out-dir>/vendor/` (Three.js, polish kit, cast/room pack,
interactive overlays, SIL OFL fonts) ready for `render_clay.py` (Playwright -> FFmpeg MP4).

Usage:
  python SKILL/clay-diorama-3d/scripts/build_clay.py ^
      --storyboard Project/10_project/src/clay_storyboard.json ^
      --words Project/10_project/assets/vo/words.json ^
      --out-dir Project/10_project/build/clay_web
"""
from __future__ import annotations

import argparse
import html
import json
import shutil
import sys
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[3]
VENDOR_JS = STUDIO_ROOT / "Tools" / "vendor" / "js"
VENDOR_FONTS = STUDIO_ROOT / "Tools" / "vendor" / "fonts"
DIRECTOR_DIR = STUDIO_ROOT / "Tools" / "director"
UPGRADES_DIR = STUDIO_ROOT / "Tools" / "upgrades"


def group_captions(words: list[dict], max_words: int = 3) -> list[dict]:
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


def build_clay(storyboard_path: Path, words_path: Path | None, out_dir: Path) -> Path:
    sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
    aspect = sb.get("aspect", "9:16")
    width, height = (1920, 1080) if aspect == "16:9" else (1080, 1920)
    fps = int(sb.get("fps", 24))
    title = sb.get("title", "Clay Diorama 3D")
    accent = sb.get("accent", "#F59E0B")
    lighting_preset = sb.get("lighting", "dioramaClay")
    shots = sb.get("shots") or [
        {
            "id": "shot_1",
            "start": 0.0,
            "end": 6.0,
            "set": "outdoor",
            "camFrom": [0.0, 2.2, 6.2],
            "camTo": [0.4, 2.0, 4.9],
            "lookAt": [0.0, 1.15, 0.0],
            "fov": 38,
            "hookText": title.upper(),
        }
    ]
    total_dur = float(sb.get("duration") or max(float(s["end"]) for s in shots))
    cast_defs = sb.get("cast") or [
        {
            "id": "hero",
            "outfit": "hoodie",
            "outfitColor": "#2F6690",
            "hairStyle": "beanie",
            "hairColor": "#C85A32",
            "glasses": True,
            "pos": [0.0, 0.0, 0.2],
            "rotY": 0.12,
            "mood": "curious",
            "speaking": True,
            "seed": 11,
        }
    ]
    interactive = sb.get("interactive") or []
    crowd_count = int(sb.get("crowdCount", 4))

    # Copy offline dependencies keeping exact relative module paths
    (out_dir / "vendor" / "director").mkdir(parents=True, exist_ok=True)
    (out_dir / "vendor" / "upgrades").mkdir(parents=True, exist_ok=True)
    (out_dir / "vendor" / "fonts").mkdir(parents=True, exist_ok=True)

    for fn in ("three.module.js", "three.core.js"):
        src = VENDOR_JS / fn
        if src.is_file():
            shutil.copy2(src, out_dir / "vendor" / fn)
    for fn in ("three_polish_kit.js", "interactive_overlays.js"):
        src = DIRECTOR_DIR / fn
        if src.is_file():
            shutil.copy2(src, out_dir / "vendor" / "director" / fn)
    src_mod = UPGRADES_DIR / "modern_props_and_cast.js"
    if src_mod.is_file():
        shutil.copy2(src_mod, out_dir / "vendor" / "upgrades" / "modern_props_and_cast.js")

    for fn in ("BarlowCondensed-600.woff2", "Fredoka-Var.ttf", "jetbrains-mono-latin-500-normal.woff2", "Nunito-Var.ttf"):
        src_f = VENDOR_FONTS / fn
        if src_f.is_file():
            shutil.copy2(src_f, out_dir / "vendor" / "fonts" / fn)

    words_list: list[dict] = []
    if words_path and words_path.is_file():
        raw_w = json.loads(words_path.read_text(encoding="utf-8"))
        words_list = raw_w.get("words", raw_w) if isinstance(raw_w, dict) else raw_w
    captions = group_captions(words_list, max_words=3)

    cap_bottom = "445px" if aspect == "9:16" else "115px"
    cap_left = "64px" if aspect == "9:16" else "120px"
    cap_right = "200px" if aspect == "9:16" else "120px"
    hook_top = "270px" if aspect == "9:16" else "86px"

    payload = json.dumps(
        {
            "title": title,
            "width": width,
            "height": height,
            "fps": fps,
            "dur": total_dur,
            "accent": accent,
            "lighting": lighting_preset,
            "shots": shots,
            "cast": cast_defs,
            "crowdCount": crowd_count,
            "words": words_list,
            "captions": captions,
            "interactive": interactive,
        },
        ensure_ascii=False,
    )

    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>{html.escape(title)}</title>
<style>
  @font-face {{ font-family: 'Barlow Condensed'; font-weight: 600 700; src: url('./vendor/fonts/BarlowCondensed-600.woff2') format('woff2'); }}
  @font-face {{ font-family: 'Fredoka'; font-weight: 500 700; src: url('./vendor/fonts/Fredoka-Var.ttf') format('truetype'); }}
  @font-face {{ font-family: 'JetBrains Mono'; font-weight: 400 500; src: url('./vendor/fonts/jetbrains-mono-latin-500-normal.woff2') format('woff2'); }}
  @font-face {{ font-family: 'Nunito'; font-weight: 400 700; src: url('./vendor/fonts/Nunito-Var.ttf') format('truetype'); }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {width}px; height: {height}px; overflow: hidden; background: #141922; }}
  #stage {{ position: relative; width: {width}px; height: {height}px; overflow: hidden; }}
  canvas {{ display: block; width: 100%; height: 100%; }}
  #tilt-vignette {{
    position: absolute; inset: 0; pointer-events: none; z-index: 12;
    background:
      linear-gradient(180deg, rgba(14,18,26,0.44) 0%, rgba(14,18,26,0) 16%, rgba(14,18,26,0) 80%, rgba(14,18,26,0.52) 100%),
      radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(14,18,26,0.42) 100%);
  }}
  #hook-banner {{
    position: absolute; left: {cap_left}; right: {cap_right}; top: {hook_top}; z-index: 28;
    font-family: 'Barlow Condensed', sans-serif; font-size: {92 if aspect == '9:16' else 78}px;
    font-weight: 700; line-height: 0.98; letter-spacing: 0.02em; text-align: left;
    color: #FFFFFF;
    padding: 16px 24px; border-left: 8px solid {accent}; border-radius: 10px;
    background: rgba(12, 17, 26, 0.93);
    box-shadow: 0 12px 28px rgba(0,0,0,0.48);
    opacity: 0;
  }}
  #caption-box {{
    position: absolute; left: {cap_left}; right: {cap_right}; bottom: {cap_bottom}; z-index: 30;
    text-align: center; font-family: 'Fredoka', sans-serif;
    font-size: {56 if aspect == '9:16' else 48}px; font-weight: 700; line-height: 1.12;
    color: {accent};
    text-shadow: 0 4px 0 #10141C, -3px -3px 0 #10141C, 3px -3px 0 #10141C, -3px 3px 0 #10141C, 3px 3px 0 #10141C;
  }}
</style>
</head>
<body>
<div id="stage">
  <div id="tilt-vignette"></div>
  <div id="hook-banner"></div>
  <div id="caption-box"></div>
</div>
<script type="module">
import * as THREE from './vendor/three.module.js';
import {{
  applyDirectorLighting,
  createProceduralTexture,
  CollisionRegistry,
  createSeededCrowd,
  DirectorCameraRig,
}} from './vendor/director/three_polish_kit.js';
import {{
  createModernCharacter,
  createIndoorRoom,
  createModernCar,
  createStreetLamp,
  createParkBench,
}} from './vendor/upgrades/modern_props_and_cast.js';
import {{ mountInteractiveOverlay }} from './vendor/director/interactive_overlays.js';

const CFG = {payload};
const stage = document.getElementById('stage');
const hookEl = document.getElementById('hook-banner');
const capEl = document.getElementById('caption-box');

const renderer = new THREE.WebGLRenderer({{ antialias: true, preserveDrawingBuffer: true }});
renderer.setSize(CFG.width, CFG.height, false);
renderer.setPixelRatio(1);
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
applyDirectorLighting(THREE, scene, renderer, CFG.lighting || 'dioramaClay');

const camera = new THREE.PerspectiveCamera(38, CFG.width / CFG.height, 0.1, 120);
const camRig = new DirectorCameraRig(camera);

// --- Outdoor Diorama Set ---
const outdoorSet = new THREE.Group();
const roadTex = createProceduralTexture(THREE, 'asphalt', '#333A46', 41, 256);
const road = new THREE.Mesh(
  new THREE.BoxGeometry(24, 0.3, 18),
  new THREE.MeshStandardMaterial({{ map: roadTex, roughness: 0.92, metalness: 0.0 }})
);
road.position.set(0, -0.15, 0);
road.receiveShadow = true;
outdoorSet.add(road);

const walkTex = createProceduralTexture(THREE, 'plaster', '#C2B8A6', 42, 256);
const sidewalk = new THREE.Mesh(
  new THREE.BoxGeometry(24, 0.18, 5.2),
  new THREE.MeshStandardMaterial({{ map: walkTex, roughness: 0.90, metalness: 0.0 }})
);
sidewalk.position.set(0, 0.04, -0.4);
sidewalk.receiveShadow = true;
outdoorSet.add(sidewalk);

// Clay miniature backdrop buildings (non-colliding background layer)
const bldgPalette = ['#B85D43', '#3E607A', '#C9964C', '#4E6E5D', '#7C5869'];
for (let i = 0; i < 5; i++) {{
  const h = 3.8 + (i % 3) * 1.4;
  const bMat = new THREE.MeshStandardMaterial({{
    map: createProceduralTexture(THREE, 'plaster', bldgPalette[i], 60 + i, 128),
    roughness: 0.91,
  }});
  const bldg = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 2.8), bMat);
  bldg.position.set(-6.8 + i * 3.4, h * 0.5, -5.2);
  bldg.castShadow = true;
  bldg.receiveShadow = true;
  outdoorSet.add(bldg);
  const winMat = new THREE.MeshStandardMaterial({{ color: '#FDE68A', emissive: '#F59E0B', emissiveIntensity: 0.45, roughness: 0.3 }});
  for (let wy = 1.2; wy < h - 0.8; wy += 1.15) {{
    for (const wx of [-0.75, 0.75]) {{
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.08), winMat);
      win.position.set(-6.8 + i * 3.4 + wx, wy, -3.78);
      outdoorSet.add(win);
    }}
  }}
}}

const lamp = createStreetLamp(THREE, {{ warmHex: '#FFE4A3' }});
lamp.position.set(2.9, 0.13, -2.0);
outdoorSet.add(lamp);

const bench = createParkBench(THREE);
bench.position.set(-2.6, 0.13, -1.8);
outdoorSet.add(bench);

const car = createModernCar(THREE, {{ bodyColor: '#D96B43', seed: 19 }});
car.position.set(4.2, 0.0, 3.4);
car.rotation.y = -Math.PI * 0.48;
outdoorSet.add(car);

const crowd = createSeededCrowd(THREE, {{
  count: CFG.crowdCount,
  seed: 311,
  area: {{ minX: -5.2, maxX: 5.2, minZ: -2.6, maxZ: -2.2 }},
}});
crowd.group.position.y = 0.13;
outdoorSet.add(crowd.group);
scene.add(outdoorSet);

// --- Indoor Modular Studio Set ---
const indoorBundle = createIndoorRoom(THREE, {{ wallHex: '#253244', floorHex: '#6F4E37', rugHex: '#C25E44', accentHex: CFG.accent }});
const indoorSet = indoorBundle.group;
indoorSet.visible = false;
scene.add(indoorSet);

// --- Cast Assembly & Collision Registry ---
const registry = new CollisionRegistry(THREE);
registry.addStatic('bench', bench);
registry.addStatic('lamp', lamp);
registry.addStatic('car', car);

const castMap = new Map();
for (const c of CFG.cast) {{
  const actor = createModernCharacter(THREE, {{
    outfit: c.outfit || 'hoodie',
    outfitColor: c.outfitColor || '#3D5A80',
    pantsColor: c.pantsColor || '#262C36',
    skinColor: c.skinColor || '#E6B89C',
    hairStyle: c.hairStyle || 'beanie',
    hairColor: c.hairColor || '#2E231D',
    glasses: Boolean(c.glasses),
    clayMatte: true,
    seed: Number(c.seed || 12),
  }});
  const p = c.pos || [0, 0.13, 0.4];
  actor.group.position.set(p[0], p[1], p[2]);
  actor.group.rotation.y = Number(c.rotY || 0);
  scene.add(actor.group);
  registry.addActor(c.id || 'actor', actor.group);
  castMap.set(c.id || 'hero', {{ actor, def: c }});
}}

const interactiveOverlay = mountInteractiveOverlay(stage, CFG.interactive, {{ width: CFG.width, height: CFG.height }});

function isSpeakingAt(t) {{
  for (const w of CFG.words) {{
    if (t >= w.start && t <= w.end) {{
      const mid = (w.start + w.end) * 0.5;
      const half = Math.max(0.04, (w.end - w.start) * 0.5);
      return Math.max(0.15, 1.0 - Math.abs(t - mid) / half);
    }}
  }}
  return 0.0;
}}

function evalWaypoints(waypoints, t) {{
  if (!waypoints || !waypoints.length) return null;
  if (t <= waypoints[0].t) return {{ pos: waypoints[0].pos, rotY: waypoints[0].rotY ?? 0, dist: 0, moving: false }};
  let accumDist = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {{
    const a = waypoints[i], b = waypoints[i + 1];
    const segLen = Math.hypot(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]);
    if (t <= b.t) {{
      const u = Math.max(0, Math.min(1, (t - a.t) / Math.max(0.01, b.t - a.t)));
      const x = a.pos[0] + (b.pos[0] - a.pos[0]) * u;
      const y = a.pos[1] + (b.pos[1] - a.pos[1]) * u;
      const z = a.pos[2] + (b.pos[2] - a.pos[2]) * u;
      const yaw = segLen > 0.02 ? Math.atan2(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]) : (a.rotY ?? 0);
      return {{ pos: [x, y, z], rotY: yaw, dist: accumDist + segLen * u, moving: segLen > 0.02 }};
    }}
    accumDist += segLen;
  }}
  const last = waypoints[waypoints.length - 1];
  return {{ pos: last.pos, rotY: last.rotY ?? 0, dist: accumDist, moving: false }};
}}

function applyFrame(tRaw) {{
  const t = Math.max(0, Math.min(CFG.dur, Number(tRaw) || 0));
  // Animate on twos (12 fps) for tactile stop-motion character feel, smooth 24 fps camera!
  const tTwos = Math.floor(t * 12) / 12;

  let shot = CFG.shots[0];
  for (const s of CFG.shots) {{
    if (t >= s.start && t <= s.end) {{ shot = s; break; }}
  }}
  const shotU = Math.max(0, Math.min(1, (t - shot.start) / Math.max(0.05, shot.end - shot.start)));
  const easeU = shotU * shotU * (3 - 2 * shotU);

  const isIndoor = shot.set === 'indoor';
  outdoorSet.visible = !isIndoor;
  indoorSet.visible = isIndoor;

  // Smooth camera glide (24 fps)
  const cf = shot.camFrom || [0, 2.1, 5.8];
  const ct = shot.camTo || cf;
  const la = shot.lookAt || [0, 1.15, 0];
  camRig.baseFov = Number(shot.fov || 38);
  const driftX = Math.sin(t * 1.1) * Number(shot.handheldAmp ?? 0.014);
  const driftY = Math.cos(t * 0.85) * Number(shot.handheldAmp ?? 0.014) * 0.7;
  camRig.apply(t, {{
    pos: [
      cf[0] + (ct[0] - cf[0]) * easeU + driftX,
      cf[1] + (ct[1] - cf[1]) * easeU + driftY,
      cf[2] + (ct[2] - cf[2]) * easeU,
    ],
    lookAt: la,
    zoom: Number(shot.zoom ?? 1.0),
  }});

  // Subtle passing car motion outdoors
  if (!isIndoor) {{
    car.position.x = 5.5 - (tTwos * 0.55) % 11.0;
    crowd.update(tTwos);
  }}

  const speakAmp = isSpeakingAt(t);
  for (const [id, entry] of castMap.entries()) {{
    const {{ actor, def }} = entry;
    const override = (shot.castOverrides && shot.castOverrides[id]) || {{}};
    const wp = evalWaypoints(override.waypoints || def.waypoints, tTwos);
    const floorY = isIndoor ? 0.0 : 0.13;
    let walkPhase = null;
    if (wp) {{
      actor.group.position.set(wp.pos[0], wp.pos[1] ?? floorY, wp.pos[2]);
      actor.group.rotation.y = wp.rotY;
      walkPhase = wp.moving ? wp.dist * 4.2 : null;
    }} else if (override.pos) {{
      actor.group.position.set(override.pos[0], override.pos[1] ?? floorY, override.pos[2]);
      if (override.rotY !== undefined) actor.group.rotation.y = override.rotY;
    }} else {{
      actor.group.position.y = floorY;
    }}
    actor.update(tTwos, {{
      walkPhase,
      headLookX: Number(override.headLookX ?? Math.sin(tTwos * 0.9) * 0.14),
      waveRight: Number(override.waveRight ?? 0),
      pointLeft: Number(override.pointLeft ?? 0),
      mouthOpen: (override.speaking ?? def.speaking) ? speakAmp : 0,
      mood: override.mood || def.mood || 'neutral',
    }});
  }}

  // Hook title text (visible immediately at Frame 0 for muted autoplay)
  if (shot.hookText) {{
    hookEl.textContent = shot.hookText;
    hookEl.style.opacity = '1';
  }} else {{
    hookEl.style.opacity = '0';
  }}

  // Synced safe-zone captions
  const curCap = CFG.captions.find((c) => t >= c.start && t <= c.end);
  capEl.textContent = curCap ? curCap.text : '';

  interactiveOverlay.update(t);
  renderer.render(scene, camera);
}}

window.DUR = CFG.dur;
window.FPS = CFG.fps;
window.seek = applyFrame;
window.__collisionAudit = () => registry.audit();
window.READY = document.fonts.ready.then(() => {{
  applyFrame(0);
  return true;
}});
</script>
</body>
</html>
"""
    out_file = out_dir / "index.html"
    out_file.write_text(page, encoding="utf-8", newline="\n")
    return out_file


def main() -> int:
    ap = argparse.ArgumentParser(description="Build 24fps multi-shot Clay Diorama 3D composition.")
    ap.add_argument("--storyboard", type=Path, required=True)
    ap.add_argument("--words", type=Path, default=None)
    ap.add_argument("--out-dir", type=Path, required=True)
    args = ap.parse_args()

    out = build_clay(args.storyboard, args.words, args.out_dir)
    print(f"OK: Built Clay Diorama 3D project -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
