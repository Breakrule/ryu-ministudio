#!/usr/bin/env python3
"""Parse a structured POV script markdown file into a timed timeline.json skeleton.

Line format inside script:
    [speaker|filter|badge] Spoken text...
    @SFX file.wav gain=-4
    @MOOD lockdown
    @PHONE {"mode":"chat","sender":"Zoe","text":"DON'T OPEN"}

Usage:
    python align_script.py script_brief.md --out timeline.json --wpm 145
"""
import argparse
import json
import re
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script_md")
    ap.add_argument("--out", required=True)
    ap.add_argument("--wpm", type=float, default=145.0, help="Estimated whispered words/min")
    args = ap.parse_args()

    lines = Path(args.script_md).read_text(encoding="utf-8").splitlines()
    t = 0.5
    vo, sfx, moods, phone = [], [], [], []

    for raw in lines:
        s = raw.strip()
        if not s or s.startswith("#"):
            continue
        m_pause = re.match(r"^@PAUSE\s+([\d.]+)", s, re.I)
        if m_pause:
            t += float(m_pause.group(1))
            continue
        m_sfx = re.match(r"^@SFX\s+(\S+)(?:\s+gain=([-\d.]+))?", s, re.I)
        if m_sfx:
            sfx.append({"t": round(t, 2), "file": m_sfx.group(1), "gain_db": float(m_sfx.group(2) or -4.0)})
            continue
        m_mood = re.match(r"^@MOOD\s+(\w+)", s, re.I)
        if m_mood:
            moods.append({"t": round(t, 2), "mood": m_mood.group(1)})
            continue
        m_phone = re.match(r"^@PHONE\s+(\{.+\})\s*$", s, re.I)
        if m_phone:
            try:
                p_obj = json.loads(m_phone.group(1))
                p_obj.setdefault("t", round(t, 2))
                phone.append(p_obj)
            except json.JSONDecodeError:
                pass
            continue
        m_line = re.match(r"^\[([^|\]]+)(?:\|([^|\]]*))?(?:\|([^\]]*))?\]\s+(.+)$", s)
        if m_line:
            speaker = m_line.group(1).strip().lower()
            flt = (m_line.group(2) or "close").strip().lower()
            badge = (m_line.group(3) or "").strip()
            text = m_line.group(4).strip()
            words = max(1, len(text.split()))
            dur = round(max(0.85, (words / args.wpm) * 60.0 + 0.35), 2)
            vo.append({
                "t": round(t, 2),
                "dur": dur,
                "speaker": speaker,
                "filter": flt,
                "badge": badge,
                "text": text,
                "file": "",
            })
            t += dur + 0.35

    tl = {
        "duration": round(t + 3.5, 2),
        "moods": moods,
        "phone": phone,
        "vo": vo,
        "sfx": sfx,
    }
    Path(args.out).write_text(json.dumps(tl, indent=2), encoding="utf-8")
    print(f"Generated timeline ({len(vo)} lines, {len(sfx)} SFX, {tl['duration']}s) -> {args.out}")


if __name__ == "__main__":
    main()
