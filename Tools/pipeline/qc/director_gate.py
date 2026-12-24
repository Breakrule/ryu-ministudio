#!/usr/bin/env python3
"""
Mini Studio — Unified Director Post-Render QA & Compliance Gate (`director_gate.py`)

Runs the complete studio verification chain in one deterministic command and produces
a single unified scorecard (`verify/SCORECARD.md` + `verify/scorecard.json`):

  1. Storyboard Gate   (Tools/director/storyboard_gate.py)             [when src/timeline.json exists]
  2. Technical QC + QA (Tools/pipeline/qc/qc_render.py + qa_video)     [contact sheet, safe zones, LUFS, VFR, pops/flashes/cuts]
  3. Platform Delivery (Tools/standalone/ffmpeg-skill/scripts/check.py)[H.264/yuv420p/bt709/faststart/platform limits + fix hint]
  4. Earshot Audio QA  (earshot timeline)                              [audio timeline / balance telemetry]
  5. Asset Firewall    (Tools/pipeline/compliance/asset_firewall.py)   [HARD P0: zero copyright/unlicensed assets]
  6. Green-Dollar QA   (Tools/pipeline/compliance/check_green_dollar.py) [Whole Package + 0:00-0:15 Clean Zone]
  7. Ledger Status     (Project/STUDIO_LEDGER.json)                    [Anti-sameness record status]

Verdicts:
  SHIP    — 0 FAIL, 0 WARN across active gates (ready for Critic & publish)
  REVIEW  — 0 FAIL, >= 1 WARN (inspect verify/SCORECARD.md before shipping)
  BLOCKED — >= 1 P0 FAIL (exit code 1; fix blockers before shipping)

Usage:
  python Tools/pipeline/qc/director_gate.py Project/10_project
  python Tools/pipeline/qc/director_gate.py Project/10_project --video Project/10_project/final.mp4
  python Tools/pipeline/qc/director_gate.py Project/10_project --strict
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

STUDIO_ROOT = Path(__file__).resolve().parents[3]
STORYBOARD_GATE = STUDIO_ROOT / "Tools" / "director" / "storyboard_gate.py"
QC_RENDER = STUDIO_ROOT / "Tools" / "pipeline" / "qc" / "qc_render.py"
ASSET_FIREWALL = STUDIO_ROOT / "Tools" / "pipeline" / "compliance" / "asset_firewall.py"
GREEN_DOLLAR = STUDIO_ROOT / "Tools" / "pipeline" / "compliance" / "check_green_dollar.py"
EARSHOT_PY = STUDIO_ROOT / "Tools" / "standalone" / "earshot" / ".venv" / "Scripts" / "python.exe"
FFMPEG_CHECK = STUDIO_ROOT / "Tools" / "standalone" / "ffmpeg-skill" / "scripts" / "check.py"
LEDGER_PATH = STUDIO_ROOT / "Project" / "STUDIO_LEDGER.json"

PLATFORM_CHOICES = ("auto", "youtube", "shorts", "reels", "tiktok", "x", "linkedin", "facebook", "broadcast")


def run_step(cmd: list[str], cwd: Path | None = None, timeout: int = 300) -> tuple[int, str]:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(cwd or STUDIO_ROOT),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=env,
            timeout=timeout,
        )
        out = (proc.stdout + ("\n" + proc.stderr if proc.stderr else "")).strip()
        return proc.returncode, out
    except subprocess.TimeoutExpired:
        return 124, f"Command timed out after {timeout}s: {' '.join(cmd)}"
    except Exception as exc:
        return 1, f"Failed to run command: {exc}"


def find_primary_video(project_dir: Path) -> Path | None:
    mp4s = sorted(
        [p for p in project_dir.glob("*.mp4") if p.is_file()],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    return mp4s[0] if mp4s else None


def parse_qa_status(qa_json_path: Path) -> tuple[str, str]:
    if not qa_json_path.exists():
        return "SKIP", "report.json not generated"
    try:
        data = json.loads(qa_json_path.read_text(encoding="utf-8"))
        checks = data.get("checks") or data.get("results") or []
        fails = [c for c in checks if str(c.get("level", c.get("status", ""))).upper() == "FAIL"]
        warns = [c for c in checks if str(c.get("level", c.get("status", ""))).upper() == "WARN"]
        if fails:
            names = ", ".join(str(c.get("check", c.get("name", "?"))) for c in fails[:4])
            return "FAIL", f"{len(fails)} FAIL ({names}), {len(warns)} WARN"
        if warns:
            names = ", ".join(str(c.get("check", c.get("name", "?"))) for c in warns[:4])
            return "WARN", f"0 FAIL, {len(warns)} WARN ({names})"
        return "PASS", f"All {len(checks)} qa_video checks passed"
    except Exception as exc:
        return "WARN", f"Could not parse qa report.json: {exc}"


def detect_video_platform(video_path: Path, beats_path: Path | None) -> str:
    """Auto-select ffmpeg-skill delivery target: vertical -> shorts, landscape -> youtube."""
    rc, out = run_step([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height", "-of", "json", str(video_path),
    ], timeout=20)
    if rc == 0 and out:
        try:
            streams = json.loads(out).get("streams") or []
            if streams:
                w = int(streams[0].get("width", 0))
                h = int(streams[0].get("height", 0))
                if w > 0 and h > 0:
                    return "shorts" if w < h else "youtube"
        except Exception:
            pass
    if beats_path and beats_path.exists():
        try:
            tl = json.loads(beats_path.read_text(encoding="utf-8"))
            meta = tl.get("meta") if isinstance(tl.get("meta"), dict) else {}
            w = int(meta.get("w") or tl.get("width") or 0)
            h = int(meta.get("h") or tl.get("height") or 0)
            if w > 0 and h > 0:
                return "shorts" if w < h else "youtube"
        except Exception:
            pass
    return "youtube"


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Unified Director Post-Render Gate")
    ap.add_argument("project_dir", help="Project directory (e.g. Project/10_project)")
    ap.add_argument("--video", help="Explicit path to rendered .mp4 (defaults to latest root *.mp4)")
    ap.add_argument("--beats", help="Explicit path to timeline.json (defaults to src/timeline.json)")
    ap.add_argument("--platform", default="auto", choices=PLATFORM_CHOICES, help="Platform delivery spec target for ffmpeg-skill check.py (default: auto)")
    ap.add_argument("--skip-platform-check", action="store_true", help="Skip ffmpeg-skill platform delivery check")
    ap.add_argument("--skip-green-dollar", action="store_true", help="Skip Green-Dollar check (e.g. rough look proof)")
    ap.add_argument("--strict", action="store_true", help="Treat WARN as BLOCKED (exit 1)")
    args = ap.parse_args()

    project_dir = Path(args.project_dir).resolve()
    if not project_dir.exists():
        print(f"ERROR: project_dir not found: {project_dir}", file=sys.stderr)
        return 2

    verify_dir = project_dir / "verify"
    verify_dir.mkdir(parents=True, exist_ok=True)

    video_path = Path(args.video).resolve() if args.video else find_primary_video(project_dir)
    beats_path = Path(args.beats).resolve() if args.beats else (project_dir / "src" / "timeline.json")
    if not beats_path.exists():
        beats_path = None

    gates: list[dict[str, Any]] = []

    def add_gate(name: str, status: str, p0: bool, detail: str, artifact: str = "") -> None:
        gates.append({
            "gate": name,
            "status": status,
            "p0": p0,
            "detail": detail,
            "artifact": artifact,
        })

    # 1. Storyboard Gate
    if beats_path and STORYBOARD_GATE.exists():
        sb_json = verify_dir / "storyboard_gate.json"
        rc, out = run_step([
            sys.executable, str(STORYBOARD_GATE), str(project_dir),
            "--timeline", str(beats_path),
            "--json-out", str(sb_json),
        ])
        if rc == 0:
            st = "PASS"
            if sb_json.exists():
                sb_data = json.loads(sb_json.read_text(encoding="utf-8"))
                st = sb_data.get("status", "PASS")
                detail = f"Errors={len(sb_data.get('errors', []))}, Warns={len(sb_data.get('warnings', []))}"
            else:
                detail = "Storyboard gate passed"
            add_gate("Storyboard Pre-Code Gate", st, True, detail, str(sb_json))
        else:
            last = " | ".join(line.strip() for line in out.splitlines() if "[ERROR]" in line)[:240] or out[-240:]
            add_gate("Storyboard Pre-Code Gate", "FAIL", True, last, str(sb_json))
    else:
        add_gate("Storyboard Pre-Code Gate", "WARN", False, "src/timeline.json not found; pre-code gate skipped.")

    # 2. Technical QC + video-director qa_video.py
    if video_path and video_path.exists():
        qc_cmd = [sys.executable, str(QC_RENDER), str(video_path), "--out-dir", str(verify_dir)]
        if beats_path:
            qc_cmd.extend(["--beats", str(beats_path)])
        rc, out = run_step(qc_cmd)
        qc_rep = verify_dir / "qc_report.md"
        rep_txt = qc_rep.read_text(encoding="utf-8", errors="replace") if qc_rep.exists() else out
        has_fail = rc != 0 or "| FAIL |" in rep_txt or "**FAIL**" in rep_txt or "- [FAIL]" in rep_txt
        has_warn = "| WARN |" in rep_txt or "**WARN**" in rep_txt or "- [WARN]" in rep_txt
        if has_fail:
            add_gate("Technical QC (qc_render)", "FAIL", True, out.splitlines()[-1] if out else "QC check failed", str(qc_rep))
        elif has_warn:
            add_gate("Technical QC (qc_render)", "WARN", True, "Passed with technical warnings (see qc_report.md)", str(qc_rep))
        else:
            add_gate("Technical QC (qc_render)", "PASS", True, f"1080p/CFR/LUFS/contact-sheet passed ({video_path.name})", str(qc_rep))

        if beats_path:
            qa_dir = verify_dir / "video_director_qa"
            if not (qa_dir / "report.json").exists():
                qa_dir = verify_dir / "qa"
            qa_st, qa_det = parse_qa_status(qa_dir / "report.json")
            add_gate("Deep Video QA (qa_video)", qa_st, qa_st == "FAIL", qa_det, str(qa_dir / "report.md"))

        # 2b. Platform Delivery Compliance (ffmpeg-skill check.py)
        if not args.skip_platform_check and FFMPEG_CHECK.exists():
            plat = detect_video_platform(video_path, beats_path) if args.platform == "auto" else args.platform
            plat_json = verify_dir / "platform_delivery.json"
            rc_p, out_p = run_step(
                [sys.executable, "-B", str(FFMPEG_CHECK), str(video_path), "--platform", plat, "--json"],
                timeout=120,
            )
            try:
                j_start = out_p.find("{")
                pdata, _ = json.JSONDecoder().raw_decode(out_p, j_start if j_start >= 0 else 0)
                plat_json.write_text(json.dumps(pdata, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
                checks = pdata.get("checks") or []
                fail_rows = [c for c in checks if str(c.get("status", "")).upper() == "FAIL"]
                # Optional muxed-subtitle WARN is informational here (Mini Studio uses burned captions or sidecar .srt)
                warn_rows = [
                    c for c in checks
                    if str(c.get("status", "")).upper() == "WARN" and str(c.get("check", "")).lower() != "subtitles"
                ]
                by_name = {str(c.get("check", "")).lower(): str(c.get("value", "")) for c in checks}
                has_srt = any(project_dir.glob("*.srt")) or any((project_dir / "assets").rglob("*.srt"))
                if fail_rows or (rc_p != 0 and not pdata.get("ok", False)):
                    names = ", ".join(str(c.get("check", "?")) for c in fail_rows[:4]) or "delivery check failed"
                    fix_hint = next((str(c.get("fix", "")) for c in fail_rows if c.get("fix")), "")
                    det = f"{plat}: {len(fail_rows)} FAIL ({names})" + (f" — fix: {fix_hint[:90]}" if fix_hint else "")
                    add_gate("Platform Delivery (ffmpeg-skill)", "FAIL", True, det, str(plat_json))
                elif warn_rows:
                    names = ", ".join(str(c.get("check", "?")) for c in warn_rows[:4])
                    add_gate("Platform Delivery (ffmpeg-skill)", "WARN", False, f"{plat}: 0 FAIL, {len(warn_rows)} WARN ({names})", str(plat_json))
                else:
                    core_cnt = sum(1 for c in checks if str(c.get("check", "")).lower() != "subtitles")
                    specs = ", ".join(v for v in (by_name.get("resolution"), by_name.get("video codec"), by_name.get("loudness")) if v)
                    srt_note = ", sidecar .srt" if has_srt else ""
                    add_gate("Platform Delivery (ffmpeg-skill)", "PASS", False, f"{plat}: {core_cnt}/{core_cnt} core specs passed ({specs}{srt_note})", str(plat_json))
            except Exception as exc:
                add_gate("Platform Delivery (ffmpeg-skill)", "WARN", False, f"{plat}: could not parse check.py JSON ({exc})")
        elif args.skip_platform_check:
            add_gate("Platform Delivery (ffmpeg-skill)", "SKIP", False, "Skipped by flag (--skip-platform-check).")
    else:
        add_gate("Technical QC (qc_render)", "FAIL", True, "No rendered .mp4 found in project root.")

    # 3. Audio Telemetry (compact summary in verify/audio_telemetry.txt; raw logs archived in build/)
    if video_path and video_path.exists():
        ear_log = verify_dir / "audio_telemetry.txt"
        raw_dir = project_dir / "build"
        raw_dir.mkdir(parents=True, exist_ok=True)
        raw_log = raw_dir / "audio_telemetry_raw.log"
        used_earshot = False
        if EARSHOT_PY.exists():
            rc, out = run_step([str(EARSHOT_PY), "-m", "earshot", "timeline", str(video_path)], timeout=180)
            if rc == 0:
                raw_log.write_text(out + "\n", encoding="utf-8", newline="\n")
                lines = out.splitlines()
                compact = lines if len(lines) <= 60 else (lines[:35] + [f"... ({len(lines) - 55} lines omitted; full log: build/audio_telemetry_raw.log) ..."] + lines[-20:])
                ear_log.write_text("\n".join(compact) + "\n", encoding="utf-8", newline="\n")
                summary_line = next((ln.strip() for ln in lines if ln.strip()), "Earshot audio timeline captured")
                add_gate("Audio Telemetry", "PASS", False, summary_line[:180], str(ear_log))
                used_earshot = True
        if not used_earshot:
            rc_ff, out_ff = run_step([
                "ffmpeg", "-hide_banner", "-i", str(video_path),
                "-af", "ebur128=peak=true,silencedetect=n=-35dB:d=0.4", "-f", "null", "-",
            ])
            raw_log.write_text(out_ff + "\n", encoding="utf-8", newline="\n")
            i_m = re.findall(r"I:\s+(-?[\d.]+)\s+LUFS", out_ff)
            lra_m = re.findall(r"LRA:\s+([\d.]+)\s+LU", out_ff)
            p_m = re.findall(r"Peak:\s+(-?[\d.]+)\s+dBFS", out_ff)
            sil_starts = re.findall(r"silence_start:\s+([\d.]+)", out_ff)
            sil_ends = re.findall(r"silence_end:\s+([\d.]+)\s+\|\s+silence_duration:\s+([\d.]+)", out_ff)
            summary_lines = [
                f"# Audio Telemetry Summary — {video_path.name}",
                f"Engine: FFmpeg ebur128 + silencedetect (raw log: build/audio_telemetry_raw.log)",
            ]
            if rc_ff == 0 and i_m:
                lufs_v = float(i_m[-1])
                pk_v = float(p_m[-1]) if p_m else -1.0
                lra_v = float(lra_m[-1]) if lra_m else 0.0
                st_audio = "PASS" if abs(lufs_v + 14.0) <= 2.0 and pk_v <= -0.8 else "WARN"
                summary_lines.extend([
                    f"Status: {st_audio}",
                    f"Integrated Loudness: {lufs_v:.1f} LUFS (target -14.0 +/- 2.0)",
                    f"True Peak: {pk_v:.1f} dBFS (target <= -1.0)",
                    f"Loudness Range (LRA): {lra_v:.1f} LU",
                    f"Silences (>=0.4s @ -35dB): {len(sil_ends)}",
                ])
                for idx_s, (end_t, dur_t) in enumerate(sil_ends[:10]):
                    st_t = sil_starts[idx_s] if idx_s < len(sil_starts) else "?"
                    summary_lines.append(f"  - silence #{idx_s + 1}: {st_t}s -> {end_t}s ({dur_t}s)")
                ear_log.write_text("\n".join(summary_lines) + "\n", encoding="utf-8", newline="\n")
                add_gate(
                    "Audio Telemetry",
                    st_audio,
                    False,
                    f"FFmpeg ebur128: {lufs_v:.1f} LUFS, Peak {pk_v:.1f} dBFS, silences={len(sil_ends)}",
                    str(ear_log),
                )
            else:
                summary_lines.append("Status: WARN (incomplete analysis; inspect build/audio_telemetry_raw.log)")
                ear_log.write_text("\n".join(summary_lines) + "\n", encoding="utf-8", newline="\n")
                add_gate("Audio Telemetry", "WARN", False, "Audio telemetry analysis incomplete.", str(ear_log))
    else:
        add_gate("Audio Telemetry", "WARN", False, "Skipped (missing .mp4).")

    # 4. Asset Firewall (Hard P0)
    if ASSET_FIREWALL.exists():
        rc, out = run_step([sys.executable, str(ASSET_FIREWALL), str(project_dir)])
        if rc == 0:
            summary_line = [ln.strip() for ln in out.splitlines() if ln.strip()][-1] if out.strip() else "0 violations"
            add_gate("Zero-Copyright Asset Firewall", "PASS", True, summary_line[:200])
        else:
            bad_lines = [ln.strip() for ln in out.splitlines() if "FAIL" in ln or "BLOCK" in ln or "ERROR" in ln]
            detail = " | ".join(bad_lines[:3])[:240] or out[-240:]
            add_gate("Zero-Copyright Asset Firewall", "FAIL", True, detail)

    # 5. Green-Dollar Whole-Package Audit
    if not args.skip_green_dollar and GREEN_DOLLAR.exists():
        gd_rep = verify_dir / "compliance_report.md"
        rc, out = run_step([sys.executable, str(GREEN_DOLLAR), str(project_dir), "--report", str(gd_rep)])
        rep_txt = gd_rep.read_text(encoding="utf-8", errors="replace") if gd_rep.exists() else out
        is_red = bool(re.search(r"(?i)Overall Verdict:\*\*\s*\*\*(?:RED|BLOCKED)\b", rep_txt))
        is_yellow = bool(re.search(r"(?i)Overall Verdict:\*\*\s*\*\*YELLOW\b", rep_txt))
        if rc == 0 and not is_red:
            st = "WARN" if is_yellow else "PASS"
            add_gate("Green-Dollar Compliance", st, False, f"Audit complete ({st})", str(gd_rep))
        else:
            add_gate("Green-Dollar Compliance", "FAIL", True, "Green-Dollar RED blocker detected (see compliance_report.md)", str(gd_rep))
    else:
        add_gate("Green-Dollar Compliance", "SKIP", False, "Skipped by flag (--skip-green-dollar).")

    # 6. Anti-Sameness Ledger Check
    if LEDGER_PATH.exists():
        try:
            ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
            entries = ledger.get("episodes") if isinstance(ledger, dict) else ledger
            recorded = any(
                isinstance(e, dict) and (e.get("project") == project_dir.name or project_dir.name in str(e.get("project", "")))
                for e in (entries or [])
            )
            if recorded:
                add_gate("Episode DNA Ledger", "PASS", False, f"Recorded in Project/STUDIO_LEDGER.json ({len(entries or [])} total)")
            else:
                add_gate(
                    "Episode DNA Ledger",
                    "WARN",
                    False,
                    "Not yet recorded in STUDIO_LEDGER.json (run episode_ledger.py record after final approval).",
                )
        except Exception as exc:
            add_gate("Episode DNA Ledger", "WARN", False, f"Could not read STUDIO_LEDGER.json: {exc}")

    # Compute overall verdict
    fails = [g for g in gates if g["status"] == "FAIL"]
    warns = [g for g in gates if g["status"] == "WARN"]
    if fails or (args.strict and warns):
        verdict = "BLOCKED"
    elif warns:
        verdict = "REVIEW"
    else:
        verdict = "SHIP"

    scorecard = {
        "project": project_dir.name,
        "video": str(video_path) if video_path else None,
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "verdict": verdict,
        "fail_count": len(fails),
        "warn_count": len(warns),
        "gates": gates,
    }

    json_out = verify_dir / "scorecard.json"
    json_out.write_text(json.dumps(scorecard, indent=2), encoding="utf-8", newline="\n")

    md_lines = [
        f"# Mini Studio Director Scorecard — `{project_dir.name}`",
        "",
        f"- **Verdict:** **{verdict}** (`{len(fails)} FAIL`, `{len(warns)} WARN`)",
        f"- **Video:** `{video_path.name if video_path else 'NONE'}`",
        f"- **Timestamp (UTC):** `{scorecard['timestamp_utc']}`",
        "",
        "| Gate | Status | Detail | Artifact |",
        "| :--- | :---: | :--- | :--- |",
    ]
    for g in gates:
        art = Path(g["artifact"]).name if g["artifact"] else "—"
        det = g["detail"].replace("|", "/").replace("\n", " ")
        md_lines.append(f"| {g['gate']} | **{g['status']}** | {det} | `{art}` |")
    md_lines.extend([
        "",
        "## Next Step",
        "- Inspect compact `contact_sheet.jpg`, `safe_zone_check.jpg`, and `video_director_qa/hook_sheet.jpg` (avoid opening multi-MB raw `beats_sheet.jpg`/`phone_sheet.jpg` in main chat).",
        "- Run clean-context Independent Critic subagent (`Model: flash` recommended; `>= 8/10` all 9 axes, `0 P0`).",
        "- Record approved episode DNA via `python Tools/director/episode_ledger.py record ...`.",
        "",
    ])
    md_out = verify_dir / "SCORECARD.md"
    md_out.write_text("\n".join(md_lines), encoding="utf-8", newline="\n")

    print(f"=== Director Gate Verdict: {verdict} ({len(fails)} FAIL, {len(warns)} WARN) ===")
    for g in gates:
        print(f"  [{g['status']:4s}] {g['gate']}: {g['detail']}")
    print(f"  Scorecard: {md_out}")

    return 1 if verdict == "BLOCKED" else 0


if __name__ == "__main__":
    sys.exit(main())
