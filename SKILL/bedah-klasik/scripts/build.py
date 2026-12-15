"""Build an episode: episode/naskah.txt + episode/words.json + episode/beats.json
-> compositions/stage.html, compositions/captions.html, index.html.

    python -I <skill>/scripts/build.py <episode-dir>

Times in beats.json are anchored to spoken words, so a new voice take re-times everything:
  "bedah"        start of the first word "bedah" (case and punctuation ignored)
  "karet#2"      start of the second "karet"
  "lipat>"       end of the word "lipat"
  "bedah+0.3"    0.3 s after it (also "-0.2")
  "@12.5"        an absolute time in seconds
  {"t": 12.5} or {"kata": "karet", "ke": 2, "plus": 0.1, "akhir": false} as objects
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from naskah import norm, units  # noqa: E402

KIT = Path(__file__).resolve().parent.parent


def load_words(ep):
    """Spoken words with times, plus the caption token each belongs to."""
    us = units((ep / "episode/naskah.txt").read_text(encoding="utf-8"))
    words = json.loads((ep / "episode/words.json").read_text(encoding="utf-8"))
    spoken = [(ui, w) for ui, u in enumerate(us) for w in u["spoken"]]
    if len(spoken) != len(words):
        sys.exit(f"words.json has {len(words)} words but naskah.txt speaks {len(spoken)}: re-run tts.py or align.py")
    for (ui, w), x in zip(spoken, words):
        x["unit"], x["spoken"] = ui, w
    return us, words


class Clock:
    def __init__(self, us, words, duration):
        self.us, self.words, self.duration = us, words, duration

    def at(self, ref):
        if ref is None:
            return None
        if isinstance(ref, (int, float)):
            return float(ref)
        if isinstance(ref, dict):
            if "t" in ref:
                return float(ref["t"]) + float(ref.get("plus", 0))
            return self.word(ref["kata"], ref.get("ke", 1), ref.get("akhir", False)) + float(ref.get("plus", 0))
        s = str(ref).strip()
        if s == "end":
            return self.duration
        m = re.fullmatch(r"@(-?[\d.]+)", s)
        if m:
            return float(m.group(1))
        m = re.fullmatch(r"(.+?)(?:#(\d+))?(>)?([+-][\d.]+)?", s)
        word, nth, end, plus = m.group(1), int(m.group(2) or 1), bool(m.group(3)), float(m.group(4) or 0)
        return self.word(word, nth, end) + plus

    def word(self, word, nth=1, end=False):
        key, seen = norm(word), 0
        for x in self.words:
            if norm(x["spoken"]) == key or norm(self.us[x["unit"]]["written"]) == key:
                seen += 1
                if seen == nth:
                    return x["end"] if end else x["start"]
        sys.exit(f'beats.json: no word "{word}" #{nth} in the script')


def title_html(text):
    # *word* -> red keyword
    return re.sub(r"\*([^*]+)\*", r"<em>\1</em>", html.escape(text))


def probe_duration(path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                             capture_output=True, text=True, check=True).stdout
        return float(out.strip())
    except Exception:
        return None


def build_captions(us, words, duration, max_words=3):
    """Caption groups of up to max_words written tokens, broken after punctuation or a pause."""
    toks = []  # one per unit: written text, start of its first word, end of its last
    for ui, u in enumerate(us):
        ws = [x for x in words if x["unit"] == ui]
        toks.append({"text": u["written"], "start": ws[0]["start"], "end": ws[-1]["end"]})
    groups, cur = [], []
    for i, tk in enumerate(toks):
        cur.append(i)
        nxt = toks[i + 1] if i + 1 < len(toks) else None
        if tk["text"][-1] in ".,!?:;" or len(cur) == max_words or nxt is None or nxt["start"] - tk["end"] > 0.3:
            groups.append(cur)
            cur = []
    divs, js = [], []
    for gi, g in enumerate(groups):
        start = max(0.1, toks[g[0]]["start"] - 0.06)
        nxt_start = toks[groups[gi + 1][0]]["start"] - 0.06 if gi + 1 < len(groups) else duration
        end = min(nxt_start, toks[g[-1]]["end"] + 0.6)
        spans = []
        for k, ti in enumerate(g):
            spans.append(f'<span id="cp-w{ti}" class="cp-w">{html.escape(toks[ti]["text"])}</span>')
            w_end = toks[g[k + 1]]["start"] if k + 1 < len(g) else end
            js.append(f'      hl("#cp-w{ti}", {toks[ti]["start"]:.3f}, {w_end:.3f});')
        divs.append(f'      <div id="cp-g{gi}" class="clip cp-group" data-start="{start:.3f}" data-duration="{end - start:.3f}" '
                    f'data-track-index="0"><div class="cp-line"><span class="cp-pill">{" ".join(spans)}</span></div></div>')
        js.append(f'      pop("#cp-g{gi} .cp-line", {start:.3f}, {end:.3f});')
    return "\n".join(divs), "\n".join(js), len(groups)


def list_words(us, words):
    """Print every word with the anchor that reaches it (word#n), for writing beats.json."""
    seen = {}
    for i, x in enumerate(words):
        k = norm(x["spoken"])
        seen[k] = seen.get(k, 0) + 1
        ref = x["spoken"].strip(".,!?:;") + (f"#{seen[k]}" if seen[k] > 1 else "")
        print(f"{i:3d}  {x['start']:6.2f}-{x['end']:6.2f}  {ref}")


def check_order(name, pairs):
    for i, (a, b) in enumerate(pairs):
        if b <= a:
            sys.exit(f"beats.json: {name} #{i} ends at {b:.2f}s, not after its start {a:.2f}s: check the word#n anchors (python build.py <ep> --words)")


def main():
    ep = Path(sys.argv[1]).resolve()
    us, words = load_words(ep)
    if "--words" in sys.argv:
        list_words(us, words)
        return
    beats = json.loads((ep / "episode/beats.json").read_text(encoding="utf-8"))
    if not words:
        sys.exit("episode/words.json contains 0 words: run tts.py or vo_pipeline.py first.")
    duration = round(words[-1]["end"] + float(beats.get("tail", 1.2)), 2)
    clk = Clock(us, words, duration)

    # titles: each runs until the next one starts
    tl = beats.get("judul", [])
    starts = [clk.at(b["at"]) for b in tl]
    check_order("judul", list(zip(starts, starts[1:] + [duration])))
    titles = []
    for i, b in enumerate(tl):
        s = max(0.0, starts[i])
        e = starts[i + 1] if i + 1 < len(tl) else duration
        titles.append(f'      <div id="bd-t{i}" class="clip bd-title" data-start="{s:.3f}" data-duration="{e - s:.3f}" '
                      f'data-track-index="1"><span>{title_html(b["text"])}</span></div>')

    colors = {"biru": "", "merah": " bd-merah", "hijau": " bd-hijau"}
    stickers = []
    for i, b in enumerate(beats.get("stiker", [])):
        s = max(0.0, clk.at(b["at"]) + float(b.get("plus", 0)))
        d = max(0.1, min(float(b.get("dur", 1.2)), max(0.1, duration - s)))
        stickers.append(f'      <div id="bd-s{i}" class="clip bd-sticker{colors.get(b.get("color", "biru"), "")}" data-start="{s:.3f}" '
                        f'data-duration="{d:.3f}" data-track-index="3" style="top: {int(b.get("y", 640))}px"><span'
                        f'{(" style=" + chr(34) + "font-size: " + str(int(b["size"])) + "px" + chr(34)) if b.get("size") else ""}>{html.escape(b["text"])}</span></div>')

    cards = []
    card_pairs = []
    for i, b in enumerate(beats.get("kartu", [])):
        s, e = clk.at(b["at"]), clk.at(b["until"])
        card_pairs.append((s, e))
        cards.append(f'      <div id="bd-c{i}" class="clip bd-card" data-start="{s:.3f}" data-duration="{max(0.1, e - s):.3f}" data-track-index="4" '
                     f'style="top: {int(b.get("y", 840))}px{"; left: " + str(int(b["x"])) + "px" if "x" in b else ""}"><div>{b["html"]}</div></div>')
    check_order("kartu", card_pairs)

    badges = []
    badge_pairs = []
    for i, b in enumerate(beats.get("badge", [])):
        s, e = clk.at(b["at"]), clk.at(b["until"])
        badge_pairs.append((s, e))
        badges.append(f'      <div id="bd-b{i}" class="clip bd-badge" data-start="{s:.3f}" data-duration="{max(0.1, e - s):.3f}" '
                      f'data-track-index="2"><span>{html.escape(b["text"])}</span></div>')
    check_order("badge", badge_pairs)

    cam = sorted(({"t": clk.at(k["at"]), "pos": k["pos"], "target": k["target"]} for k in beats["kamera"]), key=lambda k: k["t"])
    labels = [{"text": L["text"], "side": L.get("side", "L"), "anchor": L["anchor"],
               "wins": [[clk.at(a), clk.at(b)] for a, b in L["wins"]]} for L in beats.get("label", [])]
    for L in labels:
        check_order(f'label "{L["text"]}"', L["wins"])
    data = {
        "duration": duration, "camera": cam, "labels": labels, "hud": beats.get("hud", {}),
        "fov": beats.get("fov", 28), "zoom": beats.get("zoom", 1.6), "viewOffsetY": beats.get("viewOffsetY", 150),
        "pixelRatio": beats.get("pixelRatio", 2), "extra": beats.get("extra", {}),
        "near": beats.get("near", 0.1), "far": beats.get("far", 300),
        # the model may read word times by name, e.g. data.marks.flush
        "marks": {k: clk.at(v) for k, v in beats.get("marks", {}).items()},
    }

    tpl = (KIT / "template/compositions/stage.tpl.html").read_text(encoding="utf-8")
    stage = (tpl.replace("%%DUR%%", f"{duration}").replace("%%TITLES%%", "\n".join(titles))
             .replace("%%STICKERS%%", "\n".join(stickers)).replace("%%CARDS%%", "\n".join(cards))
             .replace("%%BADGES%%", "\n".join(badges)).replace("%%DATA%%", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")))
    (ep / "compositions/stage.html").write_text(stage, encoding="utf-8")

    divs, js, ng = build_captions(us, words, duration, beats.get("caption_words", 3))
    cap = (KIT / "template/compositions/captions.tpl.html").read_text(encoding="utf-8")
    (ep / "compositions/captions.html").write_text(
        cap.replace("%%DUR%%", f"{duration}").replace("%%GROUPS%%", divs).replace("%%JS%%", js), encoding="utf-8")

    vo = beats.get("vo", {"file": "assets/vo.mp3", "vol": 1})
    audio = [f'      <audio id="vo" class="clip" src="{vo["file"]}" data-start="0" data-track-index="2" data-volume="{vo.get("vol", 1)}"></audio>']
    lanes = []  # end time per SFX track, so overlapping sounds go on separate tracks
    for i, b in enumerate(beats.get("sfx", [])):
        s = max(0.0, clk.at(b["at"]) + float(b.get("plus", 0)))
        f = ep / "assets/sfx" / b["file"]
        d = b.get("dur") or probe_duration(f) or 1.0
        d = max(0.05, min(float(d), max(0.05, duration - s)))
        lane = next((k for k, end in enumerate(lanes) if end <= s), None)
        if lane is None:
            lanes.append(0)
            lane = len(lanes) - 1
        lanes[lane] = s + d
        audio.append(f'      <audio id="sfx-{i}" class="clip" src="assets/sfx/{b["file"]}" data-start="{s:.3f}" data-duration="{d:.3f}" '
                     f'data-track-index="{3 + lane}" data-volume="{b.get("vol", 0.6)}"></audio>')
    if beats.get("musik"):
        mz = beats["musik"]
        audio.append(f'      <audio id="music" class="clip" src="{mz["file"]}" data-start="0" data-duration="{duration}" '
                     f'data-track-index="{3 + len(lanes)}" data-volume="{mz.get("vol", 0.14)}" data-fade-out="1.2"></audio>')
    idx = (KIT / "template/index.tpl.html").read_text(encoding="utf-8")
    (ep / "index.html").write_text(idx.replace("%%DUR%%", f"{duration}").replace("%%AUDIO%%", "\n".join(audio)), encoding="utf-8")
    print(f"built {ep.name}: {duration}s, {len(titles)} titles, {len(stickers)} stickers, {len(labels)} labels, "
          f"{len(cam)} camera keys, {ng} caption groups, {len(audio) - 1} sounds")


if __name__ == "__main__":
    main()
