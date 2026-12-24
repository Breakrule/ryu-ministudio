#!/usr/bin/env python3
"""Mini Studio — Anti-Sameness Episode DNA Ledger & Variance Enforcer.

Prevents repetitive AI-slop channel output (Requirements #4 & #7) by tracking 9 creative DNA
dimensions across every Project/<N>_project in `Project/STUDIO_LEDGER.json`:
  1. style_id             (e.g. papercraft-popup, clay-diorama-3d, editorial-collage, ...)
  2. story_structure      (mystery-box, mechanism-peel, before-after-turn, countdown-escalation, ...)
  3. hook_type            (paradox-question, cold-open-action, impossible-stat, visual-anomaly, ...)
  4. palette_family       (warm-terracotta, midnight-teal-amber, cream-editorial-ink, forest-ochre, ...)
  5. lighting_mood        (golden-hour, noir-rim, overcast-matte, moonlit-cyan, studio-softbox, ...)
  6. cast_archetype       (ensemble-crowd, single-protagonist, first-person-pov, object-hero, duo-rival)
  7. camera_signature     (macro-tilt-shift, handheld-pov, orbital-cutaway, crane-tracking, whip-kinetic)
  8. bgm_profile          (lofi_felt, tension_pulse, editorial_pizzicato, synth_funk, chiptune_groove, ...)
  9. interactive_mechanic (binary-dilemma, prediction-pause, visual-easter-egg, vs-verdict, next-object-vote, seamless-loop-bridge)

Hard Rules:
  - Blocks repeating the exact same `style_id` back-to-back unless `--series-override` is passed.
  - Requires >= 6 of 9 DNA dimensions to differ from the immediately preceding episode.
  - Requires >= 4 of 6 core dimensions (structure, hook, palette, camera, bgm, interactive) to
    differ from each of the last 3 episodes.

Usage:
  python "Tools/director/episode_ledger.py" history
  python "Tools/director/episode_ledger.py" suggest --count 3
  python "Tools/director/episode_ledger.py" check --style clay-diorama-3d --structure mystery-box ^
      --hook visual-anomaly --palette warm-terracotta --mood golden-hour --cast duo-rival ^
      --camera macro-tilt-shift --bgm editorial_pizzicato --interactive prediction-pause
  python "Tools/director/episode_ledger.py" record --project 10_project --title "..." --style ...
"""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEDGER_PATH = ROOT / "Project" / "STUDIO_LEDGER.json"

DNA_POOLS = {
    "style_id": [
        "papercraft-popup",
        "handdrawn-cinema",
        "editorial-collage",
        "clay-diorama-3d",
        "ui-native-motion",
        "riso-notebook-loop",
        "physics-sim-arcade",
        "iso-cozy-diorama",
        "ps1-retro-3d",
        "scale-and-data-race",
        "blob-comedy-skit",
        "fern-terrain-doc",
        "pixel-xray-cutaway",
        "engineering-pixel",
        "how-it-works-3d",
        "pov-painted-3d",
        "3d-blueprint-cutaway",
        "2d-in-3d-toon",
        "blocky-3d-showcase",
        "silhouette-psych-parable",
        "pastel-stickman-story",
        "pixel-animation-v2",
        "manim",
        "kurzgesagt",
        "zach-d-films",
        "low-poly",
        "stick-figure",
    ],
    "story_structure": [
        "mystery-box",
        "mechanism-peel",
        "before-after-turn",
        "countdown-escalation",
        "two-perspective-collision",
        "parable-to-mirror",
    ],
    "hook_type": [
        "paradox-question",
        "cold-open-action",
        "impossible-stat",
        "visual-anomaly",
        "myth-contradiction",
        "countdown-threat",
    ],
    "palette_family": [
        "warm-terracotta-cream",
        "midnight-indigo-amber",
        "forest-sage-ochre",
        "editorial-newsprint-crimson",
        "coastal-slate-coral",
        "desert-sand-cobalt",
        "espresso-gold-ivory",
        "arctic-mint-plum",
    ],
    "lighting_mood": [
        "golden-hour-rim",
        "noir-chiaroscuro",
        "overcast-matte-soft",
        "moonlit-cyan-practical",
        "warm-desk-tungsten",
        "crisp-studio-daylight",
    ],
    "cast_archetype": [
        "single-protagonist",
        "duo-contrast",
        "ensemble-crowd",
        "first-person-pov",
        "object-as-hero",
        "mentor-and-novice",
    ],
    "camera_signature": [
        "macro-tilt-shift-dolly",
        "handheld-pov-breath",
        "orbital-xray-cutaway",
        "crane-parallax-sweep",
        "match-cut-whip",
        "locked-diorama-push",
    ],
    "bgm_profile": [
        "lofi_felt",
        "tension_pulse",
        "editorial_pizzicato",
        "synth_funk",
        "chiptune_groove",
        "cinematic_ambient",
    ],
    "interactive_mechanic": [
        "binary-dilemma",
        "prediction-pause",
        "visual-easter-egg",
        "vs-verdict",
        "next-object-vote",
        "seamless-loop-bridge",
    ],
}

CORE_6 = ("story_structure", "hook_type", "palette_family", "camera_signature", "bgm_profile", "interactive_mechanic")
ALL_9 = tuple(DNA_POOLS.keys())


def load_ledger() -> dict:
    if LEDGER_PATH.is_file():
        return json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    return {"schema_version": 1, "episodes": []}


def save_ledger(data: dict) -> None:
    LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)
    LEDGER_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def evaluate_candidate(cand: dict, episodes: list[dict], series_override: bool = False) -> tuple[bool, list[str], list[str]]:
    errors: list[str] = []
    warns: list[str] = []
    if not episodes:
        return True, errors, warns

    last = episodes[-1]
    if cand["style_id"] == last.get("style_id") and not series_override:
        errors.append(
            f"Back-to-back style repetition: '{cand['style_id']}' was just used in {last.get('project')}. "
            "Pick a fresh style or pass --series-override with >=6 different DNA dimensions."
        )

    diff_last = [k for k in ALL_9 if cand.get(k) != last.get(k)]
    if len(diff_last) < 6:
        same = [k for k in ALL_9 if k not in diff_last]
        errors.append(
            f"Too similar to {last.get('project')}: only {len(diff_last)}/9 dimensions differ (need >= 6). "
            f"Repeated: {', '.join(same)}"
        )

    recent_3 = episodes[-3:]
    for prev in recent_3:
        diff_6 = [k for k in CORE_6 if cand.get(k) != prev.get(k)]
        if len(diff_6) < 4:
            same = [k for k in CORE_6 if k not in diff_6]
            errors.append(
                f"Violates 4-of-6 rule vs {prev.get('project')}: only {len(diff_6)}/6 core dims differ "
                f"(repeated: {', '.join(same)})."
            )

    recent_styles = [e.get("style_id") for e in episodes[-5:]]
    if recent_styles.count(cand["style_id"]) >= 2:
        warns.append(
            f"Style '{cand['style_id']}' appeared {recent_styles.count(cand['style_id'])}x in last 5 episodes — consider rotating."
        )

    return len(errors) == 0, errors, warns


def cmd_history(_args: argparse.Namespace) -> int:
    data = load_ledger()
    eps = data.get("episodes", [])
    print(f"=== Mini Studio Episode DNA Ledger ({len(eps)} episodes) ===")
    for ep in eps:
        print(
            f"  {ep.get('project', '?'):10s} | {ep.get('style_id', '?'):22s} | "
            f"{ep.get('story_structure', '?'):20s} | {ep.get('palette_family', '?'):22s} | "
            f"{ep.get('interactive_mechanic', '?')}"
        )
    return 0


def cmd_suggest(args: argparse.Namespace) -> int:
    data = load_ledger()
    eps = data.get("episodes", [])
    recent_5 = eps[-5:]
    seed_val = args.seed if args.seed is not None else int(hashlib.sha256(f"{len(eps)}:{args.topic}".encode()).hexdigest()[:8], 16)
    rng = random.Random(seed_val)

    print(f"=== Fresh Unique Episode DNA Proposals (avoiding last {len(recent_5)} episodes) ===")
    for idx in range(1, args.count + 1):
        cand = {}
        for dim, pool in DNA_POOLS.items():
            used_recent = {e.get(dim) for e in recent_5}
            fresh = [x for x in pool if x not in used_recent]
            choices = fresh if fresh else pool
            cand[dim] = rng.choice(choices)
        if args.style:
            cand["style_id"] = args.style
        ok, errs, _ = evaluate_candidate(cand, eps, series_override=bool(args.style))
        status = "PASS" if ok else "ADJUST"
        print(f"\nOption {idx} [{status}]:")
        for k in ALL_9:
            print(f"  - {k:20s}: {cand[k]}")
        if errs:
            for e in errs:
                print(f"    ! {e}")
    return 0


def add_dna_args(sp: argparse.ArgumentParser) -> None:
    for dim in ALL_9:
        flag = "--" + dim.replace("_", "-")
        short_alias = {
            "style_id": "--style",
            "story_structure": "--structure",
            "hook_type": "--hook",
            "palette_family": "--palette",
            "lighting_mood": "--mood",
            "cast_archetype": "--cast",
            "camera_signature": "--camera",
            "bgm_profile": "--bgm",
            "interactive_mechanic": "--interactive",
        }[dim]
        sp.add_argument(short_alias, flag, dest=dim, required=True)


def cmd_check(args: argparse.Namespace) -> int:
    data = load_ledger()
    cand = {k: getattr(args, k) for k in ALL_9}
    ok, errs, warns = evaluate_candidate(cand, data.get("episodes", []), series_override=args.series_override)
    print(f"[LEDGER CHECK] {'PASS (UNIQUE)' if ok else 'FAIL (TOO REPETITIVE)'}")
    for e in errs:
        print(f"  FAIL: {e}")
    for w in warns:
        print(f"  WARN: {w}")
    return 0 if ok else 1


def cmd_record(args: argparse.Namespace) -> int:
    data = load_ledger()
    eps = data.get("episodes", [])
    cand = {k: getattr(args, k) for k in ALL_9}
    ok, errs, warns = evaluate_candidate(cand, eps, series_override=args.series_override)
    if not ok and not args.force:
        print("[LEDGER RECORD] BLOCKED — failed uniqueness check:")
        for e in errs:
            print(f"  FAIL: {e}")
        return 1
    entry = {
        "project": args.project,
        "title": args.title,
        "recorded_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        **cand,
    }
    eps = [e for e in eps if e.get("project") != args.project]
    eps.append(entry)
    data["episodes"] = eps
    save_ledger(data)
    print(f"[LEDGER RECORD] Saved {args.project} -> {LEDGER_PATH}")
    for w in warns:
        print(f"  WARN: {w}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Anti-Sameness Episode DNA Ledger.")
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("history", help="Show recorded episode DNA history").set_defaults(func=cmd_history)

    sp_s = sub.add_parser("suggest", help="Propose fresh unique DNA combinations")
    sp_s.add_argument("--count", type=int, default=3)
    sp_s.add_argument("--topic", default="new-episode")
    sp_s.add_argument("--style", default="", help="Optional locked style_id")
    sp_s.add_argument("--seed", type=int, default=None)
    sp_s.set_defaults(func=cmd_suggest)

    sp_c = sub.add_parser("check", help="Validate proposed episode DNA against recent projects")
    add_dna_args(sp_c)
    sp_c.add_argument("--series-override", action="store_true", help="Allow consecutive same style if >=6 other dims differ")
    sp_c.set_defaults(func=cmd_check)

    sp_r = sub.add_parser("record", help="Record an approved episode's DNA into STUDIO_LEDGER.json")
    sp_r.add_argument("--project", required=True, help="e.g. 10_project")
    sp_r.add_argument("--title", required=True)
    add_dna_args(sp_r)
    sp_r.add_argument("--series-override", action="store_true")
    sp_r.add_argument("--force", action="store_true")
    sp_r.set_defaults(func=cmd_record)

    args = ap.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
