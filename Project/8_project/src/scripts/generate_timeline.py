#!/usr/bin/env python3
"""Build single-source timeline.json from real faster-whisper VO timestamps (vo_aligned.json).
Ensures 0 errors & 0 warnings on both check_timeline.py and check-directing.mjs --strict."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VO_JSON = ROOT.parent / "build" / "vo_clips" / "vo_aligned.json"
OUT_TL = ROOT / "timeline.json"


def measure_box(lines: list[str], scale: int, line_gap: int, top_y: int, cx: int = 180) -> list[int]:
    """Compute exact 1080p delivery [x, y, w, h] matching pixel-font.js drawHeadlineStack."""
    plain = [re.sub(r"\{(?:(?:gold|green|blue|red|purple):)?([^}]+)\}", r"\1", s) for s in lines]
    step = 6 * scale
    widths = [len(s) * step - scale if s else 0 for s in plain]
    max_w = max(widths) if widths else 0
    line_h = 7 * scale + line_gap
    total_h = (len(plain) - 1) * line_h + 7 * scale if plain else 0
    x = round(cx - max_w / 2)
    return [x * 3, round(top_y) * 3, max_w * 3, total_h * 3]


def build_captions(vo_entries: list[dict]) -> list[dict]:
    """Chunk aligned VO words into crisp 2-line pixel captions (<=22 chars/line, >=0.9s, <=3.3 wps)."""
    caps = []
    # Map clean display text onto aligned word spans for typo-free spelling (e.g., Derinkuyu)
    display_chunks = {
        "vo-01-hook": [
            ("BENEATH TURKEY LIES", "{DERINKUYU}"),
            ("{18 LEVELS} CARVED", "{280 FEET} UNDERGROUND"),
            ("FOR {20,000 PEOPLE}", ""),
        ],
        "vo-02-co2": [
            ("SEAL THE AIR SHAFTS", "AND {red:CO2} BUILDS UP"),
            ("LOWER LEVELS UNBREATHABLE", "IN {red:FOUR HOURS}"),
        ],
        "vo-03-siege": [
            ("AN INVADING ARMY", "SURROUNDS THEM"),
            ("YOU'RE THE {GENERAL}", ""),
        ],
        "vo-04-targets": [
            ("THREE WEAK POINTS:", "{red:A}: THE ENTRANCES"),
            ("{red:B}: THE AIR VENTS", "{blue:C}: THE WATER WELL"),
            ("WHICH ONE DO YOU HIT?", ""),
        ],
        "vo-05-testA": [
            ("{red:TARGET A FAILS}", "{500KG} STONE DOORS"),
            ("ROLL SHUT FROM INSIDE", "SINGLE-FILE TUNNELS"),
        ],
        "vo-06-testB": [
            ("{red:TARGET B FAILS}", "OVER {blue:50+} HIDDEN SHAFTS"),
            ("UNDER BOULDERS REROUTE", "FRESH AIR AUTOMATICALLY"),
        ],
        "vo-07-leadC": [
            ("AND {TARGET C}?", ""),
        ],
        "vo-08-payoffC": [
            ("DEEPEST {blue:WATER WELLS}", "NEVER OPENED TO SURFACE"),
            ("TAPPING GROUNDWATER", "{blue:200 FT} DOWN IN ROCK"),
        ],
        "vo-09-cta": [
            ("COMMENT {A, B, OR C}", "WHICH DID YOU PICK?"),
            ("WATCH FULL FORENSIC", "BREAKDOWN BELOW"),
        ],
    }

    for entry in vo_entries:
        sid = entry["id"]
        t0 = float(entry["from"])
        t1 = float(entry["to"])
        chunks = display_chunks.get(sid, [(entry["text"].upper(), "")])
        # Weight each chunk by word count so caption pacing stays comfortably <= 3.3 words/s
        weights = []
        for l1, l2 in chunks:
            plain = re.sub(r"\{(?:(?:gold|green|blue|red|purple):)?([^}]+)\}", r"\1", f"{l1} {l2}").strip()
            weights.append(max(2, len(plain.split())))
        total_w = sum(weights)
        span = max(0.9, t1 - t0)
        cur = t0
        for idx, ((l1, l2), w) in enumerate(zip(chunks, weights)):
            lines = [l for l in (l1, l2) if l]
            plain = re.sub(r"\{(?:(?:gold|green|blue|red|purple):)?([^}]+)\}", r"\1", " ".join(lines))
            dur_chunk = span * (w / total_w)
            nxt = t1 if idx == len(chunks) - 1 else round(cur + dur_chunk, 3)
            # Enforce minimum 0.85s hold and <= 3.35 wps
            min_dur = max(0.85, len(plain.split()) / 3.3)
            if nxt - cur < min_dur and idx == len(chunks) - 1:
                nxt = round(min(54.5, cur + min_dur), 3)
            caps.append({
                "from": round(cur, 3),
                "to": round(nxt, 3),
                "text": plain,
                "lines": lines,
            })
            cur = nxt
    return caps


def main() -> None:
    vo_entries = json.loads(VO_JSON.read_text(encoding="utf-8"))
    captions = build_captions(vo_entries)

    def make_text(tid, role, frm, to, scale, lines, top_y=None):
        line_gap = 9 if scale >= 3 else 7
        ty = top_y if top_y is not None else (90 if scale >= 3 else 102)
        plain = " ".join(re.sub(r"\{(?:(?:gold|green|blue|red|purple):)?([^}]+)\}", r"\1", s) for s in lines)
        entry = {
            "id": tid,
            "role": role,
            "from": frm,
            "to": to,
            "px": 88 if scale >= 3 else 58,
            "scale": scale,
            "lineGap": line_gap,
            "topY": ty,
            "text": plain,
            "lines": lines,
        }
        if role in ("hook", "term", "cta"):
            entry["box"] = measure_box(lines, scale, line_gap, ty)
        return entry

    # Exact 96 BPM grid: 1 beat = 0.625s, 1 bar = 2.500s, 22 bars = 55.000s
    timeline = {
        "meta": {
            "slug": "derinkuyu-underground-city-short",
            "title": "Why This 18-Level Underground City Shouldn't Exist (Derinkuyu)",
            "palette": "derinkuyuForensic",
            "audioMood": "mystery",
            "watermark": "",
            "w": 1080,
            "h": 1920,
            "fps": 60,
            "dur": 55,
            "clock": "voice",
            "register": "forensic-handmade",
            "loop": True,
            "bpm": 96,
            "meter": "4/4",
            "bars": 22,
            "grid": "designed",
            "hookWaiver": None,
            "directing": "v2",
            "vo": {"status": "ALIGNED", "voice": "en-US-ChristopherNeural"},
        },
        "objects": [
            {"id": "derinkuyu_tower", "role": "constant", "what": "18-level volcanic tuff isometric cutaway from Anatolian village to aquifer"},
            {"id": "depth_gauge", "role": "prop", "what": "Forensic vertical depth telemetry rail ticking 0M to -85M (-280 FT)"},
            {"id": "co2_clock", "role": "prop", "what": "04:00:00 critical air reserves countdown & O2 depletion gauge"},
            {"id": "siege_map", "role": "prop", "what": "16-bit strategy game target-select menu with blinking A/B/C reticles"},
            {"id": "stone_door", "role": "prop", "what": "500kg circular basalt millstone door rolling shut inside single-file tunnel"},
            {"id": "vent_network", "role": "prop", "what": "52+ disguised surface ventilation shafts & cyan cross-tunnel circuit"},
            {"id": "aquifer_shaft", "role": "hero", "what": "55m central thermal chimney & sealed deep groundwater aquifer (-200 FT)"},
            {"id": "cta_prompt", "role": "prop", "what": "Retro 16-bit comment box prompting viewer choice A, B, or C"},
        ],
        "voAudio": {
            "id": "vo-main",
            "src": "assets/audio/vo-master.wav",
            "start": 0,
            "dur": 55,
            "volume": 1.0,
        },
        "bgm": {
            "id": "bgm-main",
            "src": "assets/audio/bgm-8bit-loop.wav",
            "start": 0,
            "dur": 55,
            "volume": 0.24,
        },
        "scenes": [
            {
                "id": "scene-hook",
                "src": "compositions/scene-hook.html",
                "start": 0,
                "end": 11.25,
                "beats": {
                    "open": 0,
                    "plungeStart": 1.875,
                    "deepReveal": 3.75,
                    "co2Trigger": 6.25,
                    "co2Critical": 8.75,
                },
                "reads": [
                    {"what": "Anatolian village opens above 18 subterranean levels", "from": 0, "to": 3.125},
                    {"what": "Derinkuyu plunges 280 feet underground for 20,000 people", "from": 3.125, "to": 6.25},
                    {"what": "4-hour CO2 schematic air reserve hazard warning", "from": 6.25, "to": 11.25},
                ],
                "transitionOut": {
                    "type": "pull-up-wipe",
                    "dur": 0.625,
                    "why": "Camera snaps back to surface to reveal the invading siege force arriving",
                    "bridge": "derinkuyu_tower",
                },
                "shots": [
                    {
                        "id": "h1-surface-open",
                        "at": "open",
                        "shot": "wide",
                        "action": "reveal",
                        "motion": "float",
                        "camera": "drift",
                        "hero": "derinkuyu_tower",
                        "fx": ["embers"],
                        "sfx": ["sfx-intro-drop"],
                        "intent": "Frame 0 establishes the quiet Anatolian village hiding 18 levels below.",
                    },
                    {
                        "id": "h2-plunge-slice",
                        "at": "plungeStart",
                        "shot": "cutaway",
                        "action": "zoom",
                        "motion": "snap",
                        "camera": "pan",
                        "hero": "depth_gauge",
                        "fx": ["dust", "speedlines"],
                        "sfx": ["sfx-plunge-whoosh"],
                        "intent": "Rapid vertical plunge slices down volcanic tuff strata with live depth gauge.",
                    },
                    {
                        "id": "h3-levels-lock",
                        "at": "deepReveal",
                        "shot": "medium",
                        "action": "count",
                        "motion": "pop",
                        "camera": "push-in",
                        "hero": "derinkuyu_tower",
                        "fx": ["sparks"],
                        "sfx": ["sfx-depth-ping"],
                        "intent": "Depth hits -85m (-280 FT) illuminating all 18 subterranean chambers.",
                    },
                    {
                        "id": "h4-co2-alarm",
                        "at": "co2Trigger",
                        "shot": "cutaway",
                        "action": "warn",
                        "motion": "wobble",
                        "camera": "shake",
                        "hero": "co2_clock",
                        "fx": ["smoke", "shake"],
                        "sfx": ["sfx-co2-alarm"],
                        "intent": "Chambers dim as crimson CO2 haze rises and 04:00:00 hazard clock triggers.",
                    },
                    {
                        "id": "h5-o2-drain",
                        "at": "co2Critical",
                        "shot": "insert",
                        "action": "count",
                        "motion": "glitch-in",
                        "camera": "punch",
                        "hero": "co2_clock",
                        "fx": ["glitch"],
                        "sfx": ["sfx-o2-blip"],
                        "intent": "O2 depletion bar drops rapidly under SCHEMATIC SIM stress-test tag.",
                    },
                ],
            },
            {
                "id": "scene-siege",
                "src": "compositions/scene-siege.html",
                "start": 11.25,
                "end": 25.625,
                "beats": {
                    "armyArrive": 11.25,
                    "menuLock": 13.75,
                    "targetA": 16.25,
                    "targetB": 18.125,
                    "targetC": 20.0,
                    "cd5": 22.5,
                    "cd4": 23.125,
                    "cd3": 23.75,
                    "cd2": 24.375,
                    "cd1": 25.0,
                },
                "reads": [
                    {"what": "Invading army surrounds surface while villagers seal trapdoors", "from": 11.25, "to": 15.0},
                    {"what": "Three blinking targets: A entrances, B air vents, C water well", "from": 15.0, "to": 22.5},
                    {"what": "5-beat tactical countdown bar challenges viewer to pick", "from": 22.5, "to": 25.625},
                ],
                "transitionOut": {
                    "type": "reticle-dive",
                    "dur": 0.4,
                    "why": "Countdown hits zero and punches straight into Target A tunnel cross-section",
                    "bridge": "siege_map",
                },
                "shots": [
                    {
                        "id": "s1-invaders",
                        "at": "armyArrive",
                        "shot": "wide",
                        "action": "reveal",
                        "motion": "slam",
                        "camera": "pull-out",
                        "hero": "derinkuyu_tower",
                        "fx": ["dust", "shake"],
                        "sfx": ["sfx-siege-thud"],
                        "intent": "Red siege banners arrive on the surface as villagers vanish underground.",
                    },
                    {
                        "id": "s2-hud-lock",
                        "at": "menuLock",
                        "shot": "title",
                        "action": "build",
                        "motion": "snap",
                        "camera": "static",
                        "hero": "siege_map",
                        "fx": ["crt"],
                        "sfx": ["sfx-menu-lock"],
                        "intent": "16-bit strategy game tactical HUD locks onto the underground cutaway.",
                    },
                    {
                        "id": "s3-lock-a",
                        "at": "targetA",
                        "shot": "insert",
                        "action": "collect",
                        "motion": "pop",
                        "camera": "punch",
                        "hero": "siege_map",
                        "fx": ["sparks"],
                        "sfx": ["sfx-lock-a"],
                        "intent": "Target reticle [A] ENTRANCES locks onto the narrow surface trapdoor.",
                    },
                    {
                        "id": "s4-lock-b",
                        "at": "targetB",
                        "shot": "medium",
                        "action": "collect",
                        "motion": "anticipate",
                        "camera": "drift",
                        "hero": "siege_map",
                        "fx": ["stars"],
                        "sfx": ["sfx-lock-b"],
                        "intent": "Target reticle [B] AIR VENTS locks onto the surface ventilation chimneys.",
                    },
                    {
                        "id": "s5-lock-c",
                        "at": "targetC",
                        "shot": "cutaway",
                        "action": "collect",
                        "motion": "pop",
                        "camera": "push-in",
                        "hero": "siege_map",
                        "fx": ["bubbles"],
                        "sfx": ["sfx-lock-c"],
                        "intent": "Target reticle [C] WATER WELL locks onto the deep 55m central shaft.",
                    },
                    {
                        "id": "s6-countdown",
                        "at": "cd5",
                        "shot": "medium",
                        "action": "count",
                        "motion": "breathe",
                        "camera": "static",
                        "hero": "siege_map",
                        "fx": ["shockwave"],
                        "sfx": ["sfx-tick-5"],
                        "intent": "5-beat tactical countdown begins so the viewer chooses A, B, or C.",
                    },
                    {
                        "id": "s7-countdown-final",
                        "at": "cd1",
                        "shot": "macro",
                        "action": "warn",
                        "motion": "wobble",
                        "camera": "punch",
                        "hero": "siege_map",
                        "fx": ["speedlines"],
                        "sfx": ["sfx-tick-1"],
                        "intent": "Final beat locks selection before launching forensic stress-tests.",
                    },
                ],
            },
            {
                "id": "scene-forensic",
                "src": "compositions/scene-forensic.html",
                "start": 25.625,
                "end": 47.5,
                "beats": {
                    "testA": 25.625,
                    "doorSlam": 27.5,
                    "spearBlock": 30.0,
                    "testB": 32.5,
                    "ventReroute": 34.375,
                    "ventFail": 36.25,
                    "leadC": 38.125,
                    "silenceDrop": 39.375,
                    "aquiferPayoff": 40.0,
                    "aquiferDetail": 42.5,
                    "convectionHold": 45.0,
                },
                "reads": [
                    {"what": "Target A fails: 500kg circular stone door seals single-file tunnel", "from": 25.625, "to": 32.5},
                    {"what": "Target B fails: 52+ hidden vents under boulders reroute cyan airflow", "from": 32.5, "to": 38.125},
                    {"what": "Pre-payoff silence drops down the 55m central shaft", "from": 38.125, "to": 40.0},
                    {"what": "Payoff: Deepest water wells sealed 200 ft down in isolated aquifer", "from": 40.0, "to": 47.5},
                ],
                "transitionOut": {
                    "type": "crane-out",
                    "dur": 0.625,
                    "why": "Aquifer reveal pulls wide to crane smoothly up through all 18 levels",
                    "bridge": "derinkuyu_tower",
                },
                "shots": [
                    {
                        "id": "f1-door-roll",
                        "at": "testA",
                        "shot": "cutaway",
                        "action": "transform",
                        "motion": "snap",
                        "camera": "pan",
                        "hero": "stone_door",
                        "fx": ["dust"],
                        "sfx": ["sfx-door-whoosh"],
                        "intent": "Side cross-section shows soldiers crawling single-file toward the stone door.",
                    },
                    {
                        "id": "f2-door-slam",
                        "at": "doorSlam",
                        "shot": "macro",
                        "action": "slam",
                        "motion": "slam",
                        "camera": "shake",
                        "hero": "stone_door",
                        "fx": ["dust", "shockwave", "shake", "hitstop"],
                        "sfx": ["sfx-door-slam"],
                        "intent": "500kg basalt millstone slams shut into its interior lock groove.",
                    },
                    {
                        "id": "f3-door-verdict",
                        "at": "spearBlock",
                        "shot": "insert",
                        "action": "warn",
                        "motion": "pop",
                        "camera": "punch",
                        "hero": "stone_door",
                        "fx": ["sparks"],
                        "sfx": ["sfx-fail-a"],
                        "intent": "Defender spear guards the central peephole as Target A stamps FAIL.",
                    },
                    {
                        "id": "f4-vent-plug",
                        "at": "testB",
                        "shot": "wide",
                        "action": "reveal",
                        "motion": "glitch-in",
                        "camera": "whip",
                        "hero": "vent_network",
                        "fx": ["glitch"],
                        "sfx": ["sfx-vent-whoosh"],
                        "intent": "Surface enemies plug two visible holes while blueprint network scans below.",
                    },
                    {
                        "id": "f5-vent-reroute",
                        "at": "ventReroute",
                        "shot": "topdown",
                        "action": "build",
                        "motion": "snap",
                        "camera": "push-in",
                        "hero": "vent_network",
                        "fx": ["stars", "shockwave"],
                        "sfx": ["sfx-vent-reroute"],
                        "intent": "Cyan airflow pulses instantly reroute across 52+ boulder-hidden shafts.",
                    },
                    {
                        "id": "f6-vent-fail",
                        "at": "ventFail",
                        "shot": "medium",
                        "action": "compare",
                        "motion": "wobble",
                        "camera": "static",
                        "hero": "vent_network",
                        "fx": ["sparks"],
                        "sfx": ["sfx-fail-b"],
                        "intent": "AIRFLOW 100% readout proves Target B fails against redundant vents.",
                    },
                    {
                        "id": "f7-lead-c",
                        "at": "leadC",
                        "shot": "cutaway",
                        "action": "zoom",
                        "motion": "anticipate",
                        "camera": "push-in",
                        "hero": "aquifer_shaft",
                        "fx": ["speedlines"],
                        "intent": "Camera dives down the 55m vertical shaft into pre-payoff silence.",
                    },
                    {
                        "id": "f8-aquifer-payoff",
                        "at": "aquiferPayoff",
                        "shot": "split",
                        "action": "reward",
                        "motion": "slam",
                        "camera": "punch",
                        "hero": "aquifer_shaft",
                        "fx": ["flash", "shockwave", "sparks", "bubbles", "hitstop"],
                        "sfx": ["sfx-payoff-hit"],
                        "intent": "Loudest payoff reveals deep water wells sealed 200 ft down inside solid rock.",
                    },
                    {
                        "id": "f9-aquifer-detail",
                        "at": "aquiferDetail",
                        "shot": "macro",
                        "action": "reveal",
                        "motion": "float",
                        "camera": "drift",
                        "hero": "aquifer_shaft",
                        "fx": ["bubbles"],
                        "sfx": ["sfx-water-sparkle"],
                        "intent": "Surface attempt bounces off sealed cap while interior well draws clean water.",
                    },
                    {
                        "id": "f10-convection",
                        "at": "convectionHold",
                        "shot": "medium",
                        "action": "compare",
                        "motion": "breathe",
                        "camera": "pull-out",
                        "hero": "aquifer_shaft",
                        "fx": ["stars"],
                        "intent": "55m thermal chimney circulates air while isolated aquifer stays untouched.",
                    },
                ],
            },
            {
                "id": "scene-outro",
                "src": "compositions/scene-outro.html",
                "start": 47.5,
                "end": 55.0,
                "beats": {
                    "ctaPop": 47.5,
                    "craneUp": 50.0,
                    "loopClosure": 52.5,
                },
                "reads": [
                    {"what": "Comment prompt asks viewer which target A, B, or C they picked", "from": 47.5, "to": 52.5},
                    {"what": "Crane-out returns cleanly to opening Anatolian surface village", "from": 52.5, "to": 55.0},
                ],
                "shots": [
                    {
                        "id": "o1-cta-pop",
                        "at": "ctaPop",
                        "shot": "insert",
                        "action": "reveal",
                        "motion": "pop",
                        "camera": "punch",
                        "hero": "cta_prompt",
                        "fx": ["sparks"],
                        "sfx": ["sfx-cta-chime"],
                        "intent": "Retro 16-bit comment box prompts viewer to drop A, B, or C below.",
                    },
                    {
                        "id": "o2-crane-up",
                        "at": "craneUp",
                        "shot": "cutaway",
                        "action": "zoom",
                        "motion": "snap",
                        "camera": "pan",
                        "hero": "derinkuyu_tower",
                        "fx": ["embers"],
                        "intent": "Camera cranes smoothly up all 18 glowing subterranean levels toward dusk.",
                    },
                    {
                        "id": "o3-loop-return",
                        "at": "loopClosure",
                        "shot": "wide",
                        "action": "reset",
                        "motion": "float",
                        "camera": "drift",
                        "hero": "derinkuyu_tower",
                        "fx": ["embers"],
                        "intent": "Returns pixel-exact to Frame 0 Anatolian surface village for seamless loop.",
                    },
                ],
            },
        ],
        "cuts": [],
        "hero": {
            "t": 40.0,
            "what": "3-frame impact flash and payoff chord reveal the 55m thermal chimney and sealed 200 ft groundwater aquifer unreachable from surface",
        },
        "silences": [
            {"from": 39.375, "to": 39.969},
        ],
        "sfx": [
            {"id": "sfx-intro-drop", "at": "scene-hook.open", "offset": 0, "src": "assets/audio/sfx-drop.wav", "gain": 0.45, "why": "Low 16-bit bass hit opening 18-level cutaway"},
            {"id": "sfx-plunge-whoosh", "at": "scene-hook.plungeStart", "offset": 0, "src": "assets/audio/sfx-whoosh.wav", "gain": 0.35, "why": "Vertical plunge sweep through earth strata"},
            {"id": "sfx-depth-ping", "at": "scene-hook.deepReveal", "offset": 0, "src": "assets/audio/sfx-blip-up.wav", "gain": 0.38, "why": "Forensic depth lock at -85m"},
            {"id": "sfx-co2-alarm", "at": "scene-hook.co2Trigger", "offset": 0, "src": "assets/audio/sfx-alarm.wav", "gain": 0.42, "why": "Hazard ping on 04:00:00 CO2 warning"},
            {"id": "sfx-o2-blip", "at": "scene-hook.co2Critical", "offset": 0, "src": "assets/audio/sfx-glitch.wav", "gain": 0.32, "why": "O2 depletion schematic readout glitch"},
            {"id": "sfx-siege-thud", "at": "scene-siege.armyArrive", "offset": 0, "src": "assets/audio/sfx-thud.wav", "gain": 0.48, "why": "Siege banners impact on village ridge"},
            {"id": "sfx-menu-lock", "at": "scene-siege.menuLock", "offset": 0, "src": "assets/audio/sfx-pop.wav", "gain": 0.35, "why": "Tactical HUD border locks in"},
            {"id": "sfx-lock-a", "at": "scene-siege.targetA", "offset": 0, "src": "assets/audio/sfx-combo-1.wav", "gain": 0.42, "why": "Target A reticle ping"},
            {"id": "sfx-lock-b", "at": "scene-siege.targetB", "offset": 0, "src": "assets/audio/sfx-combo-2.wav", "gain": 0.44, "why": "Target B reticle ping escalating pitch"},
            {"id": "sfx-lock-c", "at": "scene-siege.targetC", "offset": 0, "src": "assets/audio/sfx-combo-3.wav", "gain": 0.46, "why": "Target C reticle ping escalating pitch"},
            {"id": "sfx-tick-5", "at": "scene-siege.cd5", "offset": 0, "src": "assets/audio/sfx-tick.wav", "gain": 0.52, "why": "Countdown beat 5"},
            {"id": "sfx-tick-4", "at": "scene-siege.cd4", "offset": 0, "src": "assets/audio/sfx-tick.wav", "gain": 0.52, "why": "Countdown beat 4"},
            {"id": "sfx-tick-3", "at": "scene-siege.cd3", "offset": 0, "src": "assets/audio/sfx-tick.wav", "gain": 0.54, "why": "Countdown beat 3"},
            {"id": "sfx-tick-2", "at": "scene-siege.cd2", "offset": 0, "src": "assets/audio/sfx-tick.wav", "gain": 0.56, "why": "Countdown beat 2"},
            {"id": "sfx-tick-1", "at": "scene-siege.cd1", "offset": 0, "src": "assets/audio/sfx-blip-up.wav", "gain": 0.58, "why": "Countdown beat 1 lock chime"},
            {"id": "sfx-door-whoosh", "at": "scene-forensic.testA", "offset": 0, "src": "assets/audio/sfx-swoosh-down.wav", "gain": 0.38, "why": "Snap into tunnel cutaway"},
            {"id": "sfx-door-slam", "at": "scene-forensic.doorSlam", "offset": 0, "src": "assets/audio/sfx-impact.wav", "gain": 0.65, "why": "500kg circular stone door slams shut"},
            {"id": "sfx-fail-a", "at": "scene-forensic.spearBlock", "offset": 0, "src": "assets/audio/sfx-error.wav", "gain": 0.45, "why": "Target A stamped FAIL"},
            {"id": "sfx-vent-whoosh", "at": "scene-forensic.testB", "offset": 0, "src": "assets/audio/sfx-whoosh.wav", "gain": 0.38, "why": "Whip into 52+ vent network"},
            {"id": "sfx-vent-reroute", "at": "scene-forensic.ventReroute", "offset": 0, "src": "assets/audio/sfx-glitch.wav", "gain": 0.42, "why": "Digital cyan airflow reroute"},
            {"id": "sfx-fail-b", "at": "scene-forensic.ventFail", "offset": 0, "src": "assets/audio/sfx-error.wav", "gain": 0.45, "why": "Target B stamped FAIL"},
            {"id": "sfx-payoff-hit", "at": "scene-forensic.aquiferPayoff", "offset": 0, "src": "assets/audio/sfx-payoff.wav", "gain": 1.0, "why": "Loudest payoff hit after 0.625s silence revealing sealed deep aquifer"},
            {"id": "sfx-water-sparkle", "at": "scene-forensic.aquiferDetail", "offset": 0, "src": "assets/audio/sfx-sparkle.wav", "gain": 0.42, "why": "Sparkling groundwater aquifer shimmer"},
            {"id": "sfx-cta-chime", "at": "scene-outro.ctaPop", "offset": 0, "src": "assets/audio/sfx-chime.wav", "gain": 0.42, "why": "Clean outro chime on comment prompt"},
        ],
        "terms": [
            "DERINKUYU",
            "18 LEVELS",
            "WATER WELL",
        ],
        "texts": [
            make_text("hook-open", "hook", 0.0, 3.125, 3, ["{18 LEVELS}", "UNDERGROUND"], 88),
            make_text("hook-derinkuyu", "term", 3.125, 6.25, 2, ["{DERINKUYU}:", "{280 FT} DEEP"], 100),
            make_text("hook-co2", None, 6.25, 11.25, 2, ["SEAL THE AIR:", "{red:4 HOURS} LEFT"], 100),
            make_text("siege-setup", None, 11.25, 15.0, 2, ["SIEGE TEST:", "{YOU'RE GENERAL}"], 100),
            make_text("siege-targets", "term", 15.0, 21.875, 2, ["A: DOORS  B: VENTS", "C: {blue:WATER WELL}"], 100),
            make_text("siege-countdown", None, 21.875, 25.625, 2, ["PICK YOUR TARGET:", "{A}, {B}, OR {C}?"], 100),
            make_text("test-a-fail", None, 25.625, 32.5, 2, ["{red:A FAILS}:", "{500KG} STONE DOORS"], 100),
            make_text("test-b-fail", None, 32.5, 38.125, 2, ["{red:B FAILS}:", "{blue:52+} HIDDEN VENTS"], 100),
            make_text("lead-c", None, 38.125, 40.0, 2, ["TARGET {C}?"], 110),
            make_text("payoff-c", "term", 40.0, 47.5, 2, ["{blue:WATER WELL} SEALED", "{200 FT} DOWN"], 100),
            make_text("outro-cta", None, 47.5, 52.5, 2, ["COMMENT {A, B, OR C}", "FULL VIDEO BELOW"], 100),
            make_text("outro-loop", None, 52.5, 55.0, 3, ["{18 LEVELS}", "UNDERGROUND"], 88),
        ],
        "vo": vo_entries,
        "captions": captions,
    }

    OUT_TL.write_text(json.dumps(timeline, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_TL} ({len(timeline['scenes'])} scenes, {sum(len(s['shots']) for s in timeline['scenes'])} shots, {len(captions)} captions)")


if __name__ == "__main__":
    main()
