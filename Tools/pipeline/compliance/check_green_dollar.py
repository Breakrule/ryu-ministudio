#!/usr/bin/env python3
"""Mini Studio — Automated Green-Dollar & YPP Compliance Auditor.

Scans a Project/<N>_project directory across all Whole-Package surfaces:
  1. Whole Package completeness & alignment (Title, Thumbnail, Description, Tags, VO/Captions, Visuals)
  2. First 15 Seconds = Clean Zone (0.0s–15.0s, Titles, Thumbnail text — EN & ID)
  3. Stylized Violence Only (Visual/scene/thumbnail/storyboard code & prompts)
  4. YPP Anti-Repetitive / Low-Effort Originality (AI-slop, pacing variance, audio layering, clone check)

Pure Python 3 standard library. Read-only on target project unless --report is passed.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import statistics
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

# ---------------------------------------------------------------------------
# Lexicons & Safe Narrative Reframing Map (EN + ID)
# ---------------------------------------------------------------------------

PROFANITY_HARD = [
    # English
    "fuck", "fucking", "fucked", "fucker", "motherfucker", "shit", "shitty",
    "bullshit", "bitch", "asshole", "bastard", "dickhead", "cunt", "whore",
    "slut",
    # Indonesian (unambiguous profanity / slurs)
    "bangsat", "bajingan", "kontol", "memek", "ngentot", "jancok", "jancuk",
    "goblok", "tolol", "kampang", "brengsek", "keparat", "lonte", "pelacur",
    "asu",
]

DARK_BUZZWORDS_HARD = [
    # English
    "murder", "murdered", "murderer", "murdering", "suicide", "suicidal",
    "self-harm", "self harm", "gore", "gory", "blood", "bloody", "bleeding",
    "bloodbath", "massacre", "slaughter", "torture", "tortured", "rape",
    "raped", "behead", "beheaded", "decapitate", "decapitated", "dismember",
    "dismembered", "mutilate", "mutilated", "mutilation", "corpse",
    "dead body", "overdose", "noose", "slit wrist", "gunshot", "shot dead",
    "stabbed to death", "child abuse", "terrorist", "terrorism", "bombing",
    # Indonesian
    "pembunuhan", "membunuh", "dibunuh", "pembunuh", "bunuh diri",
    "gantung diri", "darah", "berdarah", "muncrat darah", "mayat", "jenazah",
    "jasad", "mutilasi", "dimutilasi", "sadis", "penyiksaan", "disiksa",
    "pemerkosaan", "diperkosa", "pembantaian", "dibantai", "gorok", "digorok",
    "ditusuk", "tembak mati", "ditembak mati", "bayi dibuang",
    "bayi yang dibuang", "aborsi", "kematian mendadak", "tewas mengenaskan",
    "teroris", "terorisme", "bom bunuh diri",
]

CONTEXTUAL_CAUTION = [
    # English
    "kill", "killed", "killer", "killing", "death", "dead", "fatal", "poison",
    "poisoned", "poisoning", "horror", "curse", "cursed", "demon", "abuse",
    "assault", "weapon", "knife", "gun", "hanging",
    # Indonesian
    "tewas", "kematian", "fatal", "racun", "beracun", "keracunan",
    "keguguran", "horor", "hantu", "seram", "kutukan", "iblis", "setan",
    "kekerasan", "senjata", "pisau", "pistol", "umpatan", "makian",
    "makian kasar", "kata kasar",
]

VISUAL_GORE_HARD = [
    # English visual/prompt cues
    "blood splatter", "blood pool", "realistic blood", "bleeding wound",
    "open wound", "severed head", "severed limb", "dismembered", "entrails",
    "guts spilling", "gore", "gory", "hanging body", "noose", "slit wrist",
    "self-harm", "self harm", "stabbing victim", "gunshot wound", "dead body",
    "bloody corpse", "blood drip", "dripping blood", "crimson splatter",
    # Indonesian visual/prompt cues
    "darah muncrat", "genangan darah", "luka robek", "luka berdarah",
    "mayat berdarah", "kepala terpenggal", "mutilasi", "gantung diri",
    "tali gantung", "sayat nadi", "menusuk tubuh", "darah segar",
    "tetesan darah", "cucuran darah",
]

VISUAL_CAUTION = [
    "blood", "bloody", "splatter", "wound", "corpse", "knife", "gun",
    "darah", "berdarah", "luka", "mayat", "pisau", "pistol", "senjata",
]

BENIGN_MEDICAL_RE = re.compile(
    r"\b(?:gula darah|tekanan darah|pembuluh darah|aliran darah|"
    r"blood sugar|blood pressure|blood flow|bloodstream|blood vessels?)\b",
    re.IGNORECASE,
)

PLACEHOLDER_RE = re.compile(r"<[A-Za-z][^>\n]{2,140}>")
COMMENT_LINE_RE = re.compile(r"^\s*(?://|/\*|\*|#(?![A-Za-z0-9_]+)|<!--)")
TRADEMARK_TITLE_RE = re.compile(
    r"\b(?:roblox|minecraft|kurzgesagt|zach\s*d\.?\s*films|zelvastudio|zelva\s*studio|ricks\s*clips|"
    r"studio\s*ghibli|playstation|the\s+sims|vox|disney|pixar|marvel)\b",
    re.IGNORECASE,
)
SYNTHETIC_DISCLOSURE_RE = re.compile(
    r"(?:altered\s*(?:or|\/)\s*synthetic|synthetic\s*content|ai[- ]generated|konten\s*sintetis|dibuat\s*dengan\s*ai|original\s*procedural\s*animation)",
    re.IGNORECASE,
)

AI_SLOP_PHRASES = [
    # English
    "in today's video", "in todays video", "welcome back to my channel",
    "without further ado", "let's dive in", "lets dive in",
    "let's dive right in", "delve into", "in this video we will",
    "don't forget to like and subscribe", "buckle up", "game-changer",
    "tapestry of",
    # Indonesian
    "di video kali ini kita akan", "tanpa berlama-lama",
    "selamat datang kembali di channel", "jangan lupa like comment dan subscribe",
    "tahukah kamu bahwa", "mari kita bahas bersama",
    "pada kesempatan kali ini", "langsung saja kita simak",
]

REFRAME_MAP: dict[str, str] = {
    "murder": "'the disappearance' / 'the unsolved case'",
    "murdered": "'vanished without a trace' / 'never returned'",
    "murderer": "'the unseen suspect' / 'the mystery figure'",
    "pembunuhan": "'kasus misterius' / 'insiden tak terpecahkan'",
    "membunuh": "'menghilangkan jejak' / 'memicu tragedi'",
    "dibunuh": "'tak pernah kembali' / 'mengalami nasib tragis'",
    "suicide": "avoid for monetized shorts; or post-15s 'tragic loss' without method",
    "bunuh diri": "hindari untuk short monetisasi; atau 'akhir tragis' tanpa detail metode",
    "blood": "'the strange trace' / 'the final clue' / symbolic ambient lighting",
    "bloody": "'shadowed' / 'dramatic'",
    "darah": "'jejak mencurigakan' / 'petunjuk terakhir' / cahaya simbolik",
    "berdarah": "'dramatis' / 'penuh ketegangan'",
    "gore": "remove entirely; use silhouettes, shadows, and off-screen audio",
    "corpse": "'the final discovery' / 'what investigators found'",
    "mayat": "'temuan mengejutkan' / 'petunjuk terakhir di lokasi'",
    "jenazah": "'temuan terakhir' (hindari di 15 detik pertama)",
    "jasad": "'sosok yang ditemukan' (hindari di 15 detik pertama)",
    "torture": "'harsh ordeal' / 'strict historical penalty'",
    "penyiksaan": "'hukuman berat' / 'ujian keras di masa lalu'",
    "sadis": "'ekstrem' / 'keras'",
    "mutilasi": "hapus total; fokus pada misteri & investigasi",
    "kampang": "reframing di judul/0-15s: 'istilah lama yang kini tabu' (hindari kata kasar di hook)",
    "umpatan": "'istilah lama' / 'sebutan klasik yang bergeser makna'",
    "makian": "'ungkapan lama' / 'sebutan tabu'",
    "makian kasar": "'istilah sensitif yang bergeser makna'",
    "bayi dibuang": "'legenda lama tentang stigma sosial' (hindari frasa eksplisit)",
    "bayi yang dibuang": "'cerita rakyat tentang stigma sosial masa lalu'",
    "kematian mendadak": "'mitos bahaya medis' / 'apa yang sebenarnya terjadi'",
    "fatal": "'mitos vs fakta medis' / 'benarkah berbahaya?'",
    "keracunan": "'alarm pertahanan otak' / 'sinyal bahaya palsu'",
    "beracun": "'berbahaya bagi tubuh' / 'mitos soal keamanan'",
    "keguguran": "'risiko kehamilan menurut riset medis'",
    "horor": "aman jika atmosferik/misteri, pastikan tanpa gore & tidak spam tag sensasional",
    "hantu": "aman untuk folklor/misteri; padukan dengan framing budaya/sejarah",
}

SKIP_DIRS = {
    "node_modules", ".work", "vendor", ".hyperframes", "build", "dist",
    "__pycache__", ".git", "verify",
}

AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"}
CODE_EXTS = {".html", ".htm", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".py"}


# ---------------------------------------------------------------------------
# Data Structures
# ---------------------------------------------------------------------------

@dataclass
class Finding:
    surface: str        # Title | Thumbnail | Description | Tags | CleanZone(0-15s) | FullScript | Visuals | AudioOriginality | Package
    severity: str       # FAIL | WARN | INFO
    rule: str           # Pillar 1..4
    message: str
    location: str = ""
    suggestion: str = ""


@dataclass
class TimedSegment:
    start: float
    end: float
    text: str
    source: str


@dataclass
class AuditResult:
    project_dir: Path
    findings: list[Finding] = field(default_factory=list)
    surface_status: dict[str, str] = field(default_factory=dict)
    stats: dict[str, object] = field(default_factory=dict)

    def add(
        self,
        surface: str,
        severity: str,
        rule: str,
        message: str,
        location: str = "",
        suggestion: str = "",
    ) -> None:
        self.findings.append(
            Finding(surface, severity, rule, message, location, suggestion)
        )

    @property
    def fail_count(self) -> int:
        return sum(1 for f in self.findings if f.severity == "FAIL")

    @property
    def warn_count(self) -> int:
        return sum(1 for f in self.findings if f.severity == "WARN")

    @property
    def overall_status(self) -> str:
        if self.fail_count > 0:
            return "FAIL"
        if self.warn_count > 0:
            return "WARN"
        return "PASS"


# ---------------------------------------------------------------------------
# Helper Functions
# ---------------------------------------------------------------------------

def compile_word_patterns(words: Iterable[str]) -> list[tuple[str, re.Pattern[str]]]:
    patterns: list[tuple[str, re.Pattern[str]]] = []
    for w in words:
        escaped = re.escape(w)
        pat = re.compile(rf"(?<![A-Za-z0-9_]){escaped}(?![A-Za-z0-9_])", re.IGNORECASE)
        patterns.append((w, pat))
    return patterns


PAT_PROFANITY_HARD = compile_word_patterns(PROFANITY_HARD)
PAT_DARK_HARD = compile_word_patterns(DARK_BUZZWORDS_HARD)
PAT_CAUTION = compile_word_patterns(CONTEXTUAL_CAUTION)
PAT_VISUAL_GORE_HARD = compile_word_patterns(VISUAL_GORE_HARD)
PAT_VISUAL_CAUTION = compile_word_patterns(VISUAL_CAUTION)
PAT_AI_SLOP = compile_word_patterns(AI_SLOP_PHRASES)

HTML_TAG_RE = re.compile(r"<[^>]+>")
NEGATION_PREFIX_RE = re.compile(
    r"(?:\bzero\b|\bno\b|\bnot\b|\bwithout\b|\bavoid\b|\bnever\b|"
    r"\btanpa\b|\bbebas\b|\bhindari\b|\banti[- ]|\bnon[- ]|\bbukan\b)\s*$",
    re.IGNORECASE,
)


def strip_html(text: str) -> str:
    return HTML_TAG_RE.sub(" ", text)


def find_matches(
    text: str,
    patterns: list[tuple[str, re.Pattern[str]]],
    allow_negation_bypass: bool = False,
) -> list[tuple[str, str]]:
    """Return list of (matched_term, snippet)."""
    hits: list[tuple[str, str]] = []
    seen: set[str] = set()
    for term, pat in patterns:
        if term in seen:
            continue
        for m in pat.finditer(text):
            if allow_negation_bypass:
                prefix = text[max(0, m.start() - 64):m.start()]
                if NEGATION_PREFIX_RE.search(prefix):
                    continue
            start = max(0, m.start() - 32)
            end = min(len(text), m.end() + 32)
            snippet = " ".join(text[start:end].split())
            hits.append((term, snippet))
            seen.add(term)
            break
    return hits


def suggest_reframe(term: str) -> str:
    low = term.lower()
    if low in REFRAME_MAP:
        return REFRAME_MAP[low]
    return "Reframe with safe narrative language (e.g., 'the anomaly', 'the disappearance', 'jejak terakhir')."


def parse_timestamp_to_seconds(ts: str) -> float | None:
    """Parse HH:MM:SS,mmm / MM:SS / SS.ss into float seconds."""
    ts = ts.strip().replace(",", ".")
    parts = ts.split(":")
    try:
        if len(parts) == 3:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
        if len(parts) == 2:
            return int(parts[0]) * 60 + float(parts[1])
        return float(parts[0])
    except ValueError:
        return None


def iter_project_files(root: Path) -> Iterable[Path]:
    if not root.exists():
        return
    for p in root.rglob("*"):
        if not p.is_file():
            continue
        rel_parts = set(p.relative_to(root).parts[:-1])
        if rel_parts & SKIP_DIRS:
            continue
        yield p


def read_text_safe(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return ""


def tokenize_for_similarity(text: str) -> set[str]:
    clean = strip_html(text).lower()
    tokens = re.findall(r"[a-z0-9]{3,}", clean)
    stopwords = {
        "the", "and", "for", "that", "this", "with", "from", "are", "was",
        "yang", "dan", "dari", "untuk", "ini", "itu", "dengan", "pada", "atau",
        "tidak", "bisa", "akan", "saat", "dalam", "ada", "jadi", "juga", "ke",
        "di", "video", "youtube", "shorts", "reels", "tiktok", "audio",
        "width", "height", "style", "class", "const", "function", "return",
        "rgba", "px", "div", "span", "canvas", "ctx",
    }
    return {t for t in tokens if t not in stopwords}


def jaccard_similarity(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    union = len(a | b)
    return len(a & b) / union if union else 0.0


# ---------------------------------------------------------------------------
# Parsers for Mini Studio Formats
# ---------------------------------------------------------------------------

def parse_publish_md(path: Path) -> dict[str, list[tuple[int, str]]]:
    """Split publish.md into classified surfaces with (line_no, text)."""
    sections: dict[str, list[tuple[int, str]]] = {
        "spec": [],
        "title": [],
        "thumbnail": [],
        "description": [],
        "tags": [],
        "credits": [],
        "signoff": [],
    }
    raw = read_text_safe(path)
    current = "description"
    has_h2_sections = False
    in_code_fence = False

    for lineno, line in enumerate(raw.splitlines(), 1):
        stripped = line.strip()
        if stripped.startswith("```"):
            in_code_fence = not in_code_fence
            continue
        if in_code_fence:
            continue
        # Skip template instructional comments / rule callouts
        if stripped.startswith("> ") and any(
            k in stripped.lower()
            for k in ("copy to ", "every surface ", "zero profanity", "green-dollar", "whole package", "audit:", "rule:")
        ):
            continue
        if stripped.startswith("<!--"):
            continue

        if stripped.startswith("# "):
            sections["title"].append((lineno, stripped[2:].strip()))
            continue

        if stripped.startswith("## "):
            has_h2_sections = True
            hdr = stripped[3:].lower()
            if any(k in hdr for k in ("judul", "title")):
                current = "title"
            elif "thumbnail" in hdr:
                current = "thumbnail"
            elif any(k in hdr for k in ("tag", "hashtag")):
                current = "tags"
            elif any(k in hdr for k in ("compliance", "green-dollar", "sign-off", "signoff")):
                current = "signoff"
            elif any(k in hdr for k in ("video spec", "spec")):
                current = "spec"
            else:
                current = "description"
            continue

        # Backwards-compatible section routing for legacy flat-bullet publish.md files
        if not has_h2_sections and stripped.startswith("- **"):
            b_low = stripped.lower()
            if b_low.startswith("- **title"):
                current = "title"
            elif b_low.startswith("- **thumbnail"):
                current = "thumbnail"
            elif b_low.startswith(("- **description", "- **pinned comment")):
                current = "description"
            elif b_low.startswith("- **tags"):
                current = "tags"
            elif b_low.startswith(("- **youtube altered", "- **altered or synthetic")):
                current = "spec"

        if current == "signoff":
            continue

        low = stripped.lower()
        if any(
            k in low
            for k in (
                "kredit audio",
                "audio & asset credits",
                "musik latar",
                "cc0",
                "music:",
                "sfx:",
                "**audio:** original",
                "audio: original",
                "licensed",
                "asset_manifest",
            )
        ) and not PLACEHOLDER_RE.search(stripped):
            sections["credits"].append((lineno, stripped))

        if current == "spec":
            sections["spec"].append((lineno, stripped))
            continue

        # Capture hashtag lines anywhere into tags too
        if stripped and re.search(r"(?:^|\s)#[A-Za-z0-9_]+", stripped):
            hashtags = " ".join(re.findall(r"#[A-Za-z0-9_]+", stripped))
            sections["tags"].append((lineno, hashtags))

        # Ignore pure checklist labels in thumbnail section
        if current == "thumbnail" and stripped.startswith("- ["):
            continue
        if stripped.startswith("**") and stripped.endswith(":**"):
            continue
        if stripped in ("---", ""):
            continue

        # Strip markdown blockquote marker for titles like "> Title Here"
        cleaned = re.sub(r"^>\s*", "", stripped)
        if current in sections:
            sections[current].append((lineno, cleaned))

    return sections


def extract_srt_vtt_segments(path: Path) -> list[TimedSegment]:
    segs: list[TimedSegment] = []
    raw = read_text_safe(path)
    blocks = re.split(r"\r?\n\r?\n+", raw.strip())
    ts_re = re.compile(
        r"(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})\s*-->\s*"
        r"(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})"
    )
    for blk in blocks:
        lines = [l.strip() for l in blk.splitlines() if l.strip()]
        for i, line in enumerate(lines):
            m = ts_re.search(line)
            if m:
                s = parse_timestamp_to_seconds(m.group(1))
                e = parse_timestamp_to_seconds(m.group(2))
                body = strip_html(" ".join(lines[i + 1:]))
                if s is not None and e is not None and body:
                    segs.append(TimedSegment(s, e, body, path.name))
                break
    return segs


def extract_python_caption_tuples(path: Path) -> list[TimedSegment]:
    """Match (0.00, 2.35, 'caption text') style tuples (e.g., gen_captions.py)."""
    segs: list[TimedSegment] = []
    raw = read_text_safe(path)
    pat = re.compile(
        r"\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(['\"])(.*?)\3\s*\)"
    )
    for m in pat.finditer(raw):
        s = float(m.group(1))
        e = float(m.group(2))
        txt = strip_html(m.group(4)).strip()
        if e > s and len(txt) >= 3:
            segs.append(TimedSegment(s, e, txt, path.name))
    return segs


def extract_js_timed_captions(path: Path) -> list[TimedSegment]:
    """Match JS/TS/HTML timed caption objects: { s: 1.0, e: 3.0, text: '...' }."""
    segs: list[TimedSegment] = []
    raw = read_text_safe(path)
    pat = re.compile(
        r"\{\s*(?:s|start|t0|from)\s*:\s*(\d+(?:\.\d+)?)\s*,\s*"
        r"(?:e|end|t1|to)\s*:\s*(\d+(?:\.\d+)?)\s*,\s*"
        r"(?:text|txt|caption|line)\s*:\s*(['\"`])((?:\\.|(?!\3).){2,280})\3"
    )
    for m in pat.finditer(raw):
        s = float(m.group(1))
        e = float(m.group(2))
        txt = strip_html(m.group(4)).replace("\\'", "'").replace('\\"', '"').strip()
        if e > s and len(txt) >= 3:
            segs.append(TimedSegment(s, e, txt, path.name))
    return segs


def extract_ass_segments(path: Path) -> list[TimedSegment]:
    """Parse SSA/ASS Dialogue lines into TimedSegment."""
    segs: list[TimedSegment] = []
    raw = read_text_safe(path)
    for line in raw.splitlines():
        if not line.startswith("Dialogue:"):
            continue
        parts = line.split(",", 9)
        if len(parts) < 10:
            continue
        s = parse_timestamp_to_seconds(parts[1])
        e = parse_timestamp_to_seconds(parts[2])
        body = re.sub(r"\{[^}]*\}", "", parts[9]).replace("\\N", " ").replace("\\n", " ").strip()
        if s is not None and e is not None and body:
            segs.append(TimedSegment(s, max(e, s + 0.1), body, path.name))
    return segs


def extract_kurz_json_segments(path: Path) -> tuple[list[TimedSegment], int]:
    """Parse artemnovitckii-style-pack *.json specs AND video-director / pixel-animation-v2 timeline.json."""
    segs: list[TimedSegment] = []
    sfx_count = 0
    try:
        data = json.loads(read_text_safe(path))
    except json.JSONDecodeError:
        return segs, 0
    if not isinstance(data, dict):
        return segs, 0

    sfx = data.get("sfx")
    if isinstance(sfx, list):
        sfx_count += len(sfx)

    # 1. video-director / pixel-animation-v2 timeline.json schema
    for item in (data.get("texts") or []):
        if isinstance(item, dict) and item.get("text"):
            s = float(item.get("from", 0.0) or 0.0)
            e = float(item.get("to", s + 2.0) or (s + 2.0))
            segs.append(TimedSegment(s, max(e, s + 0.2), strip_html(str(item["text"])), f"{path.name}#texts"))
    for item in (data.get("captions") or []):
        if isinstance(item, dict) and item.get("text"):
            s = float(item.get("from", 0.0) or 0.0)
            e = float(item.get("to", s + 2.0) or (s + 2.0))
            segs.append(TimedSegment(s, max(e, s + 0.2), strip_html(str(item["text"])), f"{path.name}#captions"))
    for item in (data.get("vo") or []):
        if isinstance(item, dict) and item.get("text"):
            s = float(item.get("from", 0.0) or 0.0)
            e = float(item.get("to", s + 2.0) or (s + 2.0))
            segs.append(TimedSegment(s, max(e, s + 0.2), strip_html(str(item["text"])), f"{path.name}#vo"))
    for sc in (data.get("scenes") or []):
        if not isinstance(sc, dict):
            continue
        sc_s = float(sc.get("start", 0.0) or 0.0)
        sc_e = float(sc.get("end", sc_s + 2.0) or (sc_s + 2.0))
        for r in (sc.get("reads") or []):
            if isinstance(r, dict) and r.get("what"):
                rs = float(r.get("from", sc_s) or sc_s)
                re_ = float(r.get("to", sc_e) or sc_e)
                segs.append(TimedSegment(rs, max(re_, rs + 0.2), str(r["what"]), f"{path.name}#reads"))
        for sh in (sc.get("shots") or []):
            if isinstance(sh, dict):
                if sh.get("sfx"):
                    sfx_count += 1
                note = sh.get("text") or sh.get("caption") or sh.get("what")
                if note:
                    ss = float(sh.get("from", sc_s) or sc_s)
                    se = float(sh.get("to", sc_e) or sc_e)
                    segs.append(TimedSegment(ss, max(se, ss + 0.2), str(note), f"{path.name}#shots"))
    for term in (data.get("terms") or []):
        if isinstance(term, str) and term.strip():
            segs.append(TimedSegment(0.0, 3.0, term.strip(), f"{path.name}#terms"))

    # 2. artemnovitckii-style-pack *.kurz.json schema
    lines = data.get("lines")
    duration = float(data.get("duration") or 30.0)
    if isinstance(lines, list) and lines:
        step = duration / max(len(lines), 1)
        for idx, item in enumerate(lines):
            if isinstance(item, str):
                clean = item.replace("*", "").strip()
                segs.append(
                    TimedSegment(
                        round(idx * step, 2),
                        round((idx + 1) * step, 2),
                        clean,
                        path.name,
                    )
                )
    tag = data.get("tag")
    if isinstance(tag, str) and tag.strip():
        segs.append(TimedSegment(0.0, 3.0, tag.strip(), f"{path.name}#tag"))
    return segs, sfx_count


def extract_script_md_segments(path: Path) -> list[TimedSegment]:
    """Parse script_brief.md / script.md / CHECKPOINT-*.md rows & timed lines."""
    segs: list[TimedSegment] = []
    raw = read_text_safe(path)
    in_self_check = False
    time_range_re = re.compile(
        r"`?(\d{1,2}:\d{2}(?:\.\d+)?)\s*[–—-]\s*(\d{1,2}:\d{2}(?:\.\d+)?|End|end)`?"
    )

    unmatched_prose: list[str] = []
    for line in raw.splitlines():
        stripped = line.strip()
        if stripped.startswith("## "):
            hdr = stripped[3:].lower()
            in_self_check = any(
                k in hdr for k in ("self-check", "compliance", "originality diff", "metadata")
            )
            continue
        if in_self_check or not stripped or stripped.startswith(">") or stripped.startswith("<!--"):
            continue
        if stripped.startswith("| :---") or stripped.startswith("| Time"):
            continue

        m = time_range_re.search(stripped)
        if m:
            s = parse_timestamp_to_seconds(m.group(1))
            e_raw = m.group(2)
            e = parse_timestamp_to_seconds(e_raw) if e_raw.lower() != "end" else (s or 0.0) + 10.0
            # Extract spoken column from markdown table if pipe-delimited
            if stripped.startswith("|"):
                cols = [c.strip() for c in stripped.strip("|").split("|")]
                spoken = cols[2] if len(cols) >= 3 else " ".join(cols[1:])
            else:
                spoken = stripped[m.end():].strip(" :-|")
            spoken = strip_html(spoken).strip()
            if s is not None and e is not None and spoken and not spoken.startswith("<"):
                segs.append(TimedSegment(s, max(e, s + 0.5), spoken, path.name))
        elif not stripped.startswith("#") and not stripped.startswith("- [") and not stripped.startswith("|"):
            unmatched_prose.append(stripped)

    # Fallback if a plain narrative script markdown had no timestamps: treat first ~45 words as 0-15s
    if not segs and unmatched_prose:
        full_text = " ".join(unmatched_prose)
        words = full_text.split()
        if words:
            hook = " ".join(words[:45])
            body = " ".join(words[45:])
            segs.append(TimedSegment(0.0, 15.0, hook, f"{path.name}#opening-45w"))
            if body:
                segs.append(TimedSegment(15.1, 60.0, body, f"{path.name}#body"))
    return segs


def extract_thumbnail_rendered_text(path: Path) -> list[tuple[int, str]]:
    """Extract strings rendered via fillText/strokeText/title/text layers in thumbnail scripts."""
    raw = read_text_safe(path)
    out: list[tuple[int, str]] = []
    text_call_re = re.compile(
        r"(?:fillText|strokeText|textContent|innerText)\s*[=(]\s*(['\"`])([^'\"`\n]{2,120})\1"
    )
    title_tag_re = re.compile(r"<title>(.*?)</title>", re.IGNORECASE)
    for lineno, line in enumerate(raw.splitlines(), 1):
        for m in text_call_re.finditer(line):
            val = m.group(2).strip()
            if val and not val.startswith("$"):
                out.append((lineno, val))
        for m in title_tag_re.finditer(line):
            val = m.group(1).strip()
            if val:
                out.append((lineno, val))
    return out


# ---------------------------------------------------------------------------
# Core Audit Pipeline
# ---------------------------------------------------------------------------

def audit_project(project_dir: Path, compare_siblings: bool = True) -> AuditResult:
    res = AuditResult(project_dir=project_dir)
    if not project_dir.exists() or not project_dir.is_dir():
        res.add("Package", "FAIL", "Pillar 1", f"Project directory not found: {project_dir}")
        return res

    src_dir = project_dir / "src"
    assets_dir = project_dir / "assets"
    publish_path = project_dir / "publish.md"

    # ---- 1. Package Completeness Check ----
    mp4s = list(project_dir.glob("*.mp4"))
    thumbs = list(project_dir.glob("thumbnail*.png")) + list(project_dir.glob("thumbnail*.jpg"))
    has_src = src_dir.exists() and any(iter_project_files(src_dir))

    if not publish_path.exists():
        res.add(
            "Package",
            "WARN",
            "Pillar 1",
            "Missing publish.md — Whole-Package metadata (Title, Description, Tags, Credits) not audited yet.",
            str(project_dir),
            "Copy Tools/pipeline/compliance/templates/publish_template.md to publish.md before upload.",
        )
    if not thumbs:
        res.add(
            "Thumbnail",
            "WARN",
            "Pillar 1",
            "No rendered thumbnail image (thumbnail_9x16.png / thumbnail_16x9.png) found in project root.",
            str(project_dir),
            "Generate a clean stylized thumbnail matching the opening 15 seconds.",
        )
    if not has_src and not mp4s:
        res.add("Package", "FAIL", "Pillar 1", "Neither src/ files nor final .mp4 found in project.")

    # ---- 2. Audit publish.md (Title, Thumbnail Meta, Description, Tags, Credits) ----
    publish_text_tokens: set[str] = set()
    has_credits = False
    if publish_path.exists():
        sections = parse_publish_md(publish_path)
        has_credits = bool(sections["credits"])
        publish_text_tokens = tokenize_for_similarity(read_text_safe(publish_path))

        # 2A. Titles (Clean Zone — Strict)
        for lineno, text in sections["title"]:
            loc = f"publish.md:{lineno}"
            if PLACEHOLDER_RE.search(text):
                res.add("Title", "WARN", "Pillar 1", f"Unfilled template placeholder in title: \"{text}\"", loc, "Replace placeholder with final clean title.")
            tm = TRADEMARK_TITLE_RE.search(text)
            if tm:
                res.add("Title", "WARN", "Pillar 4", f"Third-party trademark/creator name '{tm.group(0)}' in title: \"{text}\"", loc, "Remove trademarked brand/creator names from titles to avoid IP/trade-dress claims.")
            hard_terms: set[str] = set()
            for term, snip in find_matches(text, PAT_PROFANITY_HARD):
                hard_terms.add(term.lower())
                res.add("Title", "FAIL", "Pillar 2", f"Profanity/slur '{term}' in title: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_DARK_HARD):
                hard_terms.add(term.lower())
                res.add("Title", "FAIL", "Pillar 2", f"Dark/sensitive buzzword '{term}' in title: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_CAUTION):
                if any(term.lower() in h for h in hard_terms):
                    continue
                res.add("Title", "WARN", "Pillar 2", f"Contextual caution term '{term}' in title: \"{snip}\"", loc, suggest_reframe(term))

        # 2B. Thumbnail metadata text (Clean Zone — Strict + COVER_TEXT CTR Synergy)
        primary_title_words: set[str] = set()
        for _, t_txt in sections["title"]:
            if t_txt.lower().startswith("publish package"):
                continue
            cleaned_t = re.sub(r"^\- \*\*[^*]+\*\*\s*", "", t_txt).strip("`\"' ")
            if cleaned_t and not PLACEHOLDER_RE.search(cleaned_t):
                primary_title_words = {
                    w.lower() for w in re.findall(r"[A-Za-z]{4,}", cleaned_t)
                    if w.lower() not in {"with", "from", "that", "this", "what", "when", "where", "your", "into", "over", "yang", "dari", "untuk", "dengan"}
                }
                break

        for lineno, text in sections["thumbnail"]:
            loc = f"publish.md:{lineno}"
            if PLACEHOLDER_RE.search(text):
                res.add("Thumbnail", "WARN", "Pillar 1", f"Unfilled template placeholder in thumbnail block: \"{text[:80]}\"", loc, "Replace <...> placeholder with final thumbnail copy/concept.")
            if any(k in text.lower() for k in ("cover_text", "on-thumbnail")):
                # Strip bold label prefix before extracting quoted COVER_TEXT value
                val_part = text.split(":", 1)[1] if ":" in text else text
                qm = re.search(r"\"([^\"]{1,80})\"", val_part)
                if qm and not PLACEHOLDER_RE.search(qm.group(1)):
                    ct_words = [w for w in qm.group(1).strip().split() if w]
                    if len(ct_words) > 4:
                        res.add("Thumbnail", "WARN", "Pillar 1", f"Thumbnail COVER_TEXT '{qm.group(1)}' has {len(ct_words)} words (target <= 4 words).", loc, "Trim COVER_TEXT to <= 4 high-contrast words for mobile legibility.")
                    ct_alpha = {w.lower() for w in re.findall(r"[A-Za-z]{4,}", qm.group(1))}
                    overlap = sorted(primary_title_words & ct_alpha)
                    if overlap:
                        res.add("Thumbnail", "WARN", "Pillar 1", f"Thumbnail COVER_TEXT '{qm.group(1)}' repeats Primary Title word(s) {overlap}.", loc, "Use complementary non-repeating words on thumbnail to maximize CTR synergy.")
            for term, snip in find_matches(text, PAT_PROFANITY_HARD):
                res.add("Thumbnail", "FAIL", "Pillar 2", f"Profanity/slur '{term}' in thumbnail metadata: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_DARK_HARD):
                res.add("Thumbnail", "FAIL", "Pillar 2", f"Dark buzzword '{term}' in thumbnail metadata: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_VISUAL_GORE_HARD, allow_negation_bypass=True):
                res.add("Thumbnail", "FAIL", "Pillar 3", f"Graphic visual cue '{term}' in thumbnail description: \"{snip}\"", loc, "Use atmospheric silhouette or symbolic imagery only.")

        # 2B-Spec. Video Spec placeholders & COPPA declaration on v2 template
        for lineno, text in sections["spec"]:
            if PLACEHOLDER_RE.search(text):
                res.add("Package", "WARN", "Pillar 1", f"Unfilled template placeholder in Video Spec: \"{text[:80]}\"", f"publish.md:{lineno}", "Fill Video Spec fields before upload.")

        # 2C. Description / Caption / Pinned Comment (Whole Package)
        for lineno, text in sections["description"]:
            loc = f"publish.md:{lineno}"
            if PLACEHOLDER_RE.search(text):
                res.add("Description", "WARN", "Pillar 1", f"Unfilled template placeholder in description/pinned comment: \"{text[:80]}\"", loc, "Replace <...> placeholder (or set Chapters to 'N/A (Short <60s)').")
            hard_terms = set()
            for term, snip in find_matches(text, PAT_PROFANITY_HARD):
                hard_terms.add(term.lower())
                res.add("Description", "FAIL", "Pillar 1", f"Profanity/slur '{term}' in description: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_DARK_HARD):
                hard_terms.add(term.lower())
                res.add("Description", "FAIL", "Pillar 1", f"Dark/sensitive buzzword '{term}' in description: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_CAUTION):
                if any(term.lower() in h for h in hard_terms):
                    continue
                res.add("Description", "WARN", "Pillar 1", f"Contextual caution term '{term}' in description: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_AI_SLOP):
                res.add("Description", "WARN", "Pillar 4", f"Generic AI-template cliché '{term}' in description: \"{snip}\"", loc, "Rewrite using Tools/standalone/humanizer/CHEATSHEET.md for natural human voice.")

        # 2D. Tags / Hashtags (Whole Package)
        for lineno, text in sections["tags"]:
            loc = f"publish.md:{lineno}"
            if PLACEHOLDER_RE.search(text):
                res.add("Tags", "WARN", "Pillar 1", f"Unfilled template placeholder in tags: \"{text[:80]}\"", loc, "Replace <...> placeholder with clean topic keywords.")
            hard_terms = set()
            for term, snip in find_matches(text, PAT_PROFANITY_HARD):
                hard_terms.add(term.lower())
                res.add("Tags", "FAIL", "Pillar 1", f"Profanity/slur '{term}' in tags/hashtags: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_DARK_HARD):
                hard_terms.add(term.lower())
                res.add("Tags", "FAIL", "Pillar 1", f"Dark/sensitive buzzword '{term}' in tags/hashtags: \"{snip}\"", loc, suggest_reframe(term))
            for term, snip in find_matches(text, PAT_CAUTION):
                if any(term.lower() in h for h in hard_terms):
                    continue
                res.add("Tags", "WARN", "Pillar 1", f"Contextual caution tag '{term}': \"{snip}\"", loc, suggest_reframe(term))

        if not has_credits:
            res.add(
                "AudioOriginality",
                "WARN",
                "Pillar 4",
                "No populated Audio & Asset Credits block found in publish.md.",
                "publish.md",
                "Declare original procedural audio or CC0/CC-BY provenance (no <...> placeholders) to support YPP review.",
            )
        pub_raw_all = read_text_safe(publish_path)
        if not SYNTHETIC_DISCLOSURE_RE.search(pub_raw_all):
            res.add(
                "Package",
                "WARN",
                "Pillar 1",
                "Missing YouTube Altered/Synthetic Content disclosure note in publish.md.",
                "publish.md",
                "Declare whether realistic AI/synthetic media was used (Yes/No) per YouTube disclosure policy.",
            )

        has_v2_spec_hdr = bool(re.search(r"^##\s+.*?\bspec\b", pub_raw_all, re.IGNORECASE | re.MULTILINE))
        if has_v2_spec_hdr and not re.search(r"(?:coppa|made\s+for\s+kids)", pub_raw_all, re.IGNORECASE):
            res.add(
                "Package",
                "WARN",
                "Pillar 1",
                "Missing Audience / COPPA ('Not Made for Kids') declaration in Video Spec.",
                "publish.md",
                "Declare 'No — Not Made for Kids' so animated episodes keep comments, pinned comments, and personalized ads.",
            )

    # ---- 3. Collect Timed Transcripts, Captions, Scripts, Visuals & Audio Signals ----
    all_segments: list[TimedSegment] = []
    sfx_cue_count = 0
    has_audio_builder = False
    code_tokens: set[str] = set()
    script_files_scanned = 0
    visual_files_scanned = 0

    scan_roots = [project_dir]
    seen_paths: set[Path] = set()
    for root in scan_roots:
        for p in iter_project_files(root):
            if p in seen_paths:
                continue
            seen_paths.add(p)
            rel = str(p.relative_to(project_dir)).replace("\\", "/")
            name_low = p.name.lower()
            ext = p.suffix.lower()

            # SRT / VTT / ASS subtitles
            if ext in (".srt", ".vtt"):
                all_segments.extend(extract_srt_vtt_segments(p))
                script_files_scanned += 1
                continue
            if ext == ".ass":
                all_segments.extend(extract_ass_segments(p))
                script_files_scanned += 1
                continue

            # JSON specs (timeline.json, *.kurz.json) & provenance license checks
            if ext == ".json" and name_low not in ("package.json", "package-lock.json", "hyperframes.json", "meta.json", "tsconfig.json"):
                if name_low in ("openverse_provenance.json", "asset_manifest.json"):
                    try:
                        prov_data = json.loads(read_text_safe(p))
                        items = prov_data.get("assets", prov_data) if isinstance(prov_data, dict) else prov_data
                        if isinstance(items, list):
                            for item in items:
                                lic = str(item.get("license") or "").strip().lower()
                                if lic and any(bad in lic for bad in ("nc", "nd", "by-sa", "all rights", "proprietary", "unknown")):
                                    res.add(
                                        "Package",
                                        "FAIL",
                                        "Pillar 4",
                                        f"Forbidden/non-commercial asset license '{lic}' for '{item.get('file', '?')}' in {rel}.",
                                        rel,
                                        "Replace with ORIGINAL_PROCEDURAL, CC0, PDM, or CC-BY commercial-safe asset.",
                                    )
                    except Exception:
                        pass
                    continue
                segs, sfx_n = extract_kurz_json_segments(p)
                all_segments.extend(segs)
                sfx_cue_count += sfx_n
                if segs:
                    script_files_scanned += 1
                code_tokens |= tokenize_for_similarity(read_text_safe(p))
                continue

            # Script / Treatment / Checkpoint Markdown & TXT files
            if (ext == ".md" and name_low != "publish.md" and (
                "script" in name_low or "naskah" in name_low or "story" in name_low
                or "treatment" in name_low or name_low.startswith("checkpoint")
            )) or (ext == ".txt" and ("script" in name_low or "naskah" in name_low or "vo" in name_low)):
                all_segments.extend(extract_script_md_segments(p))
                script_files_scanned += 1
                raw_md = read_text_safe(p)
                for lineno, line in enumerate(raw_md.splitlines(), 1):
                    if line.strip().startswith(">") or line.strip().startswith("- ["):
                        continue
                    for term, snip in find_matches(line, PAT_VISUAL_GORE_HARD, allow_negation_bypass=True):
                        res.add("Visuals", "FAIL", "Pillar 3", f"Graphic gore/self-harm visual cue '{term}' in {rel}: \"{snip}\"", f"{rel}:{lineno}", "Replace with silhouette, shadow, or symbolic cue.")
                continue

            # Code files inside src/
            if ext in CODE_EXTS and rel.startswith("src/"):
                raw = read_text_safe(p)
                code_tokens |= tokenize_for_similarity(raw)

                # Detect soundtrack / music / SFX builders
                if any(k in name_low for k in ("music", "soundtrack", "audio", "sfx")):
                    has_audio_builder = True
                    sfx_cue_count += len(re.findall(r"(?:sfx|whoosh|thump|tick|pop|chime|gong|rain|impact|riser|sting)", raw, re.IGNORECASE))
                elif "audiocontext" in raw.lower() or "web audio" in raw.lower():
                    has_audio_builder = True

                # Extract Python timed caption tuples or JS/HTML timed captions
                if ext == ".py":
                    py_segs = extract_python_caption_tuples(p)
                    if py_segs:
                        all_segments.extend(py_segs)
                        script_files_scanned += 1
                elif ext in (".html", ".htm", ".js", ".mjs", ".ts", ".tsx"):
                    js_segs = extract_js_timed_captions(p)
                    if js_segs:
                        all_segments.extend(js_segs)
                        script_files_scanned += 1

                # Thumbnail code: audit rendered text under Clean Zone
                if "thumb" in name_low:
                    visual_files_scanned += 1
                    for lineno, txt in extract_thumbnail_rendered_text(p):
                        loc = f"{rel}:{lineno}"
                        hard_terms = set()
                        for term, snip in find_matches(txt, PAT_PROFANITY_HARD):
                            hard_terms.add(term.lower())
                            res.add("Thumbnail", "FAIL", "Pillar 2", f"Profanity/slur '{term}' rendered on thumbnail: \"{snip}\"", loc, suggest_reframe(term))
                        for term, snip in find_matches(txt, PAT_DARK_HARD):
                            hard_terms.add(term.lower())
                            res.add("Thumbnail", "FAIL", "Pillar 2", f"Dark buzzword '{term}' rendered on thumbnail: \"{snip}\"", loc, suggest_reframe(term))
                        for term, snip in find_matches(txt, PAT_CAUTION):
                            if any(term.lower() in h for h in hard_terms):
                                continue
                            res.add("Thumbnail", "WARN", "Pillar 2", f"Caution word '{term}' rendered on thumbnail: \"{snip}\"", loc, suggest_reframe(term))

                # Scene / visual code: scan for realistic gore / blood / self-harm visuals
                if not any(k in name_low for k in ("music", "soundtrack")):
                    visual_files_scanned += 1
                    for lineno, line in enumerate(raw.splitlines(), 1):
                        if COMMENT_LINE_RE.match(line):
                            continue
                        for term, snip in find_matches(line, PAT_VISUAL_GORE_HARD, allow_negation_bypass=True):
                            res.add("Visuals", "FAIL", "Pillar 3", f"Graphic visual/gore reference '{term}' in {rel}: \"{snip}\"", f"{rel}:{lineno}", "Stylized violence only: use silhouettes, shadows, or symbolic visuals.")
                        cleaned_medical = BENIGN_MEDICAL_RE.sub("", line)
                        for term, snip in find_matches(cleaned_medical, PAT_VISUAL_CAUTION, allow_negation_bypass=True):
                            if re.search(r"draw|fill|prompt|stroke|color|text|particle|sprite", cleaned_medical, re.IGNORECASE):
                                res.add("Visuals", "WARN", "Pillar 3", f"Sensitive visual term '{term}' in {rel} — confirm stylized/symbolic only: \"{snip}\"", f"{rel}:{lineno}", "Verify zero realistic blood, open wounds, or realistic weapon impact.")

    # ---- 4. Audit Timed Segments: First 15s Clean Zone vs Full Transcript + Pacing ----
    clean_zone_segs = [s for s in all_segments if s.start < 15.0]
    body_segs = [s for s in all_segments if s.start >= 15.0]

    if not all_segments:
        res.add(
            "CleanZone(0-15s)",
            "WARN",
            "Pillar 2",
            "0 timed segments found (no script_brief.md, TREATMENT.md, timeline.json, or subtitles parsed) — Clean Zone unaudited.",
            str(project_dir),
            "Provide src/script_brief.md, src/timeline.json, or .srt so 0:00–0:15 can be verified.",
        )
        res.add(
            "FullScript",
            "WARN",
            "Pillar 1",
            "0 script/caption segments parsed — FullScript unaudited.",
            str(project_dir),
            "Provide script/timeline/subtitles before final compliance sign-off.",
        )

    for seg in clean_zone_segs:
        loc = f"{seg.source} @ {seg.start:.2f}s–{seg.end:.2f}s"
        for term, snip in find_matches(seg.text, PAT_PROFANITY_HARD):
            res.add("CleanZone(0-15s)", "FAIL", "Pillar 2", f"Profanity/slur '{term}' in 0–15s Clean Zone: \"{snip}\"", loc, suggest_reframe(term))
        for term, snip in find_matches(seg.text, PAT_DARK_HARD):
            res.add("CleanZone(0-15s)", "FAIL", "Pillar 2", f"Dark/sensitive buzzword '{term}' in 0–15s Clean Zone: \"{snip}\"", loc, suggest_reframe(term))
        for term, snip in find_matches(seg.text, PAT_CAUTION):
            res.add("CleanZone(0-15s)", "WARN", "Pillar 2", f"Caution term '{term}' in 0–15s Clean Zone: \"{snip}\"", loc, suggest_reframe(term))
        for term, snip in find_matches(seg.text, PAT_AI_SLOP):
            res.add("AudioOriginality", "WARN", "Pillar 4", f"Generic AI opening cliché '{term}' in 0–15s hook: \"{snip}\"", loc, "Replace with a concrete sensory or human-directed hook (see Tools/standalone/humanizer/CHEATSHEET.md).")

    for seg in body_segs:
        loc = f"{seg.source} @ {seg.start:.2f}s–{seg.end:.2f}s"
        for term, snip in find_matches(seg.text, PAT_PROFANITY_HARD):
            res.add("FullScript", "FAIL", "Pillar 1", f"Profanity/slur '{term}' in narration/captions: \"{snip}\"", loc, suggest_reframe(term))
        for term, snip in find_matches(seg.text, PAT_DARK_HARD):
            res.add("FullScript", "WARN", "Pillar 1", f"Dark/sensitive buzzword '{term}' after 15s — verify non-graphic framing: \"{snip}\"", loc, suggest_reframe(term))
        for term, snip in find_matches(seg.text, PAT_AI_SLOP):
            res.add("AudioOriginality", "WARN", "Pillar 4", f"AI-template cliché '{term}' in script: \"{snip}\"", loc, "Rewrite naturally per Tools/standalone/humanizer/CHEATSHEET.md.")

    # Pacing variance check (only when we have >= 6 actual timed cues from one source, excluding synthetic equal-split JSON lines)
    timed_non_json = [s for s in all_segments if not s.source.endswith(".json") and "#" not in s.source]
    if len(timed_non_json) >= 6:
        durs = [max(0.1, s.end - s.start) for s in timed_non_json]
        stdev = statistics.pstdev(durs)
        res.stats["pacing_segments"] = len(durs)
        res.stats["pacing_stdev_s"] = round(stdev, 3)
        if stdev < 0.08:
            res.add(
                "AudioOriginality",
                "WARN",
                "Pillar 4",
                f"Robotic uniform pacing detected across {len(durs)} segments (stdev={stdev:.3f}s).",
                timed_non_json[0].source,
                "Vary shot/caption rhythm (mix fast beats 0.8-1.8s with hold reveals 2.5-4.5s) to avoid YPP template flags.",
            )

    # ---- 5. Audio / Sound Design Depth Check (Pillar 4) ----
    audio_assets = [
        p for p in iter_project_files(project_dir)
        if p.suffix.lower() in AUDIO_EXTS and (
            str(p.relative_to(project_dir)).replace("\\", "/").startswith(("assets/", "src/assets/"))
        )
    ]
    res.stats["audio_assets"] = len(audio_assets)
    res.stats["sfx_cues_detected"] = sfx_cue_count
    res.stats["has_audio_builder"] = has_audio_builder

    if not audio_assets and not has_audio_builder and sfx_cue_count == 0:
        res.add(
            "AudioOriginality",
            "WARN",
            "Pillar 4",
            "No custom BGM/SFX audio assets or audio builder detected in assets/ or src/.",
            str(project_dir),
            "Add layered sound design (BGM + scene-synced SFX + expressive VO where applicable) to satisfy YPP originality.",
        )

    # ---- 6. Cross-Project Anti-Clone Check (Pillar 4) ----
    if compare_siblings and project_dir.parent.name.lower() == "project":
        best_pub_sim = 0.0
        best_pub_sibling = ""
        best_code_sim = 0.0
        best_code_sibling = ""

        for sib in sorted(project_dir.parent.iterdir()):
            if not sib.is_dir() or sib.resolve() == project_dir.resolve():
                continue
            if not re.match(r"^\d+_project$", sib.name):
                continue

            sib_pub = sib / "publish.md"
            if publish_text_tokens and sib_pub.exists():
                sim = jaccard_similarity(
                    publish_text_tokens,
                    tokenize_for_similarity(read_text_safe(sib_pub)),
                )
                if sim > best_pub_sim:
                    best_pub_sim = sim
                    best_pub_sibling = sib.name

            sib_src = sib / "src"
            if code_tokens and sib_src.exists():
                sib_code_tokens: set[str] = set()
                for sp in iter_project_files(sib_src):
                    if sp.suffix.lower() in CODE_EXTS or sp.suffix.lower() == ".json":
                        sib_code_tokens |= tokenize_for_similarity(read_text_safe(sp))
                sim_c = jaccard_similarity(code_tokens, sib_code_tokens)
                if sim_c > best_code_sim:
                    best_code_sim = sim_c
                    best_code_sibling = sib.name

        res.stats["max_publish_similarity"] = f"{best_pub_sim:.2f} ({best_pub_sibling or 'none'})"
        res.stats["max_code_similarity"] = f"{best_code_sim:.2f} ({best_code_sibling or 'none'})"

        if best_pub_sim >= 0.65:
            res.add(
                "AudioOriginality",
                "WARN",
                "Pillar 4",
                f"High publish/topic overlap ({best_pub_sim:.0%}) with sibling {best_pub_sibling}.",
                "publish.md",
                "Avoid uploading near-duplicate episodes to the same monetized channel (YPP Repetitive Content risk).",
            )
        if best_code_sim >= 0.80:
            res.add(
                "AudioOriginality",
                "WARN",
                "Pillar 4",
                f"High source template overlap ({best_code_sim:.0%}) with sibling {best_code_sibling}.",
                "src/",
                "Differentiate color palette, hero props, pacing, and sound cues so episodes don't look mass-produced.",
            )

    # ---- 7. Compute Per-Surface Status Matrix ----
    surfaces = [
        "Package",
        "Title",
        "Thumbnail",
        "Description",
        "Tags",
        "CleanZone(0-15s)",
        "FullScript",
        "Visuals",
        "AudioOriginality",
    ]
    for s in surfaces:
        s_findings = [f for f in res.findings if f.surface == s]
        if any(f.severity == "FAIL" for f in s_findings):
            res.surface_status[s] = "FAIL"
        elif any(f.severity == "WARN" for f in s_findings):
            res.surface_status[s] = "WARN"
        else:
            res.surface_status[s] = "PASS"

    res.stats["segments_audited"] = len(all_segments)
    res.stats["clean_zone_segments"] = len(clean_zone_segs)
    res.stats["script_files_scanned"] = script_files_scanned
    res.stats["visual_files_scanned"] = visual_files_scanned
    return res


# ---------------------------------------------------------------------------
# Report Formatters
# ---------------------------------------------------------------------------

def format_markdown_report(res: AuditResult) -> str:
    badge = {
        "PASS": "GREEN (PASS)",
        "WARN": "YELLOW (PASS WITH WARNINGS — REVIEW REQUIRED)",
        "FAIL": "RED (FAIL — FIX BEFORE RENDER/UPLOAD)",
    }[res.overall_status]

    lines = [
        f"# Green-Dollar Compliance Report — `{res.project_dir.name}`",
        "",
        f"- **Overall Verdict:** **{badge}**",
        f"- **Findings:** `{res.fail_count}` FAIL | `{res.warn_count}` WARN",
        f"- **Segments Audited:** `{res.stats.get('segments_audited', 0)}` total (`{res.stats.get('clean_zone_segments', 0)}` in `0:00–0:15` Clean Zone)",
        f"- **Audio Signals:** `{res.stats.get('audio_assets', 0)}` asset(s) | audio builder: `{res.stats.get('has_audio_builder', False)}` | SFX cues: `{res.stats.get('sfx_cues_detected', 0)}`",
    ]
    if "max_publish_similarity" in res.stats:
        lines.append(
            f"- **Sibling Similarity:** publish `{res.stats['max_publish_similarity']}` | src `{res.stats['max_code_similarity']}`"
        )
    lines.extend([
        "",
        "## Whole-Package Matrix",
        "",
        "| Surface | Status |",
        "| :--- | :--- |",
    ])
    for surf, st in res.surface_status.items():
        lines.append(f"| `{surf}` | **{st}** |")

    lines.extend(["", "## Detailed Findings", ""])
    if not res.findings:
        lines.append("All checked Whole-Package surfaces passed with zero red flags or warnings.")
    else:
        for idx, f in enumerate(res.findings, 1):
            loc_str = f" (`{f.location}`)" if f.location else ""
            lines.append(f"{idx}. **[{f.severity}] [{f.surface}] ({f.rule})**{loc_str}: {f.message}")
            if f.suggestion:
                lines.append(f"   - *Suggested fix:* {f.suggestion}")

    lines.append("")
    return "\n".join(lines)


def format_terminal_report(res: AuditResult) -> str:
    verdict = {
        "PASS": "GREEN [PASS]",
        "WARN": "YELLOW [WARN - REVIEW NEEDED]",
        "FAIL": "RED [FAIL - BLOCKED]",
    }[res.overall_status]

    lines = [
        f"=== Mini Studio Green-Dollar Audit: {res.project_dir.name} ===",
        f"Verdict : {verdict} ({res.fail_count} FAIL, {res.warn_count} WARN)",
        f"Audited : {res.stats.get('segments_audited', 0)} timed segments "
        f"({res.stats.get('clean_zone_segments', 0)} in 0-15s), "
        f"{res.stats.get('visual_files_scanned', 0)} visual/code files, "
        f"{res.stats.get('audio_assets', 0)} audio assets",
    ]
    if "max_publish_similarity" in res.stats:
        lines.append(
            f"Siblings: publish={res.stats['max_publish_similarity']} | "
            f"src={res.stats['max_code_similarity']}"
        )
    lines.append("Matrix  : " + " | ".join(f"{k}={v}" for k, v in res.surface_status.items()))
    if res.findings:
        lines.append("")
        for f in res.findings:
            loc = f" @ {f.location}" if f.location else ""
            lines.append(f"  [{f.severity}] [{f.surface}]{loc}: {f.message}")
            if f.suggestion:
                lines.append(f"         -> {f.suggestion}")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# CLI Entrypoint
# ---------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Mini Studio Whole-Package Green-Dollar & YPP Compliance Auditor."
    )
    parser.add_argument(
        "project_dir",
        help="Path to Project/<N>_project folder (or Project/ root when --all-projects is set).",
    )
    parser.add_argument(
        "--all-projects",
        action="store_true",
        help="Audit every <N>_project subfolder inside project_dir.",
    )
    parser.add_argument(
        "--report",
        help="Optional path to write a Markdown compliance report (single project mode).",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero on WARN as well as FAIL.",
    )
    parser.add_argument(
        "--no-siblings",
        action="store_true",
        help="Skip cross-project similarity comparison against sibling folders.",
    )
    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    target = Path(args.project_dir).resolve()
    if args.all_projects:
        dirs = sorted(
            d for d in target.iterdir()
            if d.is_dir() and re.match(r"^\d+_project$", d.name)
        ) if target.is_dir() else []
        worst = 0
        for d in dirs:
            res = audit_project(d, compare_siblings=not args.no_siblings)
            print(format_terminal_report(res))
            print("-" * 60)
            if res.fail_count > 0 or (args.strict and res.warn_count > 0):
                worst = 1
        return worst

    res = audit_project(target, compare_siblings=not args.no_siblings)
    print(format_terminal_report(res))

    if args.report:
        report_path = Path(args.report)
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(format_markdown_report(res), encoding="utf-8", newline="\n")
        print(f"\nReport written to: {report_path}")

    if res.fail_count > 0:
        return 1
    if args.strict and res.warn_count > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
