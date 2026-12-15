"""Script parsing shared by tts.py, align.py and build.py.

A script (episode/naskah.txt) is plain Indonesian text. Where the screen and the narrator need
different spellings, write {written|spoken}: "{magic com|mejikom}", "{103 °C|seratus tiga derajat}".
The narrator gets the spoken form; captions show the written form.
"""
import re

_GROUP = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")


def units(text):
    """List of units: {"spoken": [tokens], "written": str}. One unit per spoken word, except a
    {written|spoken} group, which is one unit whose written text spans all of its spoken words."""
    out = []
    pos = 0
    text = " ".join(text.split())
    for m in _GROUP.finditer(text):
        out += [{"spoken": [w], "written": w} for w in text[pos:m.start()].split()]
        written, spoken = m.group(1).strip(), m.group(2).split()
        # punctuation stuck right after the group belongs to it
        tail = re.match(r"[^\s{]*", text[m.end():]).group(0)
        if tail:
            written += tail
            spoken[-1] += tail
        out.append({"spoken": spoken, "written": written})
        pos = m.end() + len(tail)
    out += [{"spoken": [w], "written": w} for w in text[pos:].split()]
    return out


def spoken_text(text):
    return " ".join(w for u in units(text) for w in u["spoken"])


def norm(w):
    return re.sub(r"[^\w]", "", w.lower())
