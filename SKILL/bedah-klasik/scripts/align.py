"""Word timings for audio that came without them (a human recording, Google Chirp, or a TTS take
whose word count does not match the script). faster-whisper hears the words, then each script word
takes the time of its matched heard word; unmatched script words are interpolated.

    python -I <skill>/scripts/align.py <episode-dir> <audio-file> [--out episode/words.json] [--model small]

Tested on Indonesian TTS: word starts within ~30 ms on average of the TTS's own timings.
"""
import argparse
import difflib
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from naskah import norm, spoken_text  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("audio")
    ap.add_argument("--out", default="episode/words.json")
    ap.add_argument("--model", default="small")
    a = ap.parse_args()
    ep = Path(a.episode).resolve()
    script = spoken_text((ep / "episode/naskah.txt").read_text(encoding="utf-8")).split()

    import numpy as np
    from faster_whisper import WhisperModel

    # decode with ffmpeg: PyAV on this machine rejects faster-whisper's own loader
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", a.audio, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768
    m = WhisperModel(a.model, device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = m.transcribe(audio, language="id", word_timestamps=True, initial_prompt=" ".join(script))
    heard = [w for s in segs for w in s.words]

    sm = difflib.SequenceMatcher(a=[norm(w) for w in script], b=[norm(w.word) for w in heard], autojunk=False)
    times = [None] * len(script)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            w = heard[blk.b + k]
            times[blk.a + k] = (w.start, w.end)
    known = [i for i, x in enumerate(times) if x]
    if not known:
        sys.exit("nothing matched: wrong audio or language?")
    for i, x in enumerate(times):
        if x:
            continue
        p = max([k for k in known if k < i], default=None)
        n = min([k for k in known if k > i], default=None)
        t0 = times[p][1] if p is not None else 0.0
        t1 = times[n][0] if n is not None else t0 + 0.3 * (i - (p or 0))
        span = (n if n is not None else i + 1) - (p if p is not None else -1)
        u = (i - (p if p is not None else -1)) / span
        s = t0 + (t1 - t0) * u
        times[i] = (s, s + max(0.08, (t1 - t0) / span))
    out = [{"text": w, "start": round(s, 3), "end": round(e, 3)} for w, (s, e) in zip(script, times)]
    (ep / a.out).write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"aligned {len(script)} words ({len(known)} heard directly), last end {out[-1]['end']:.2f}s -> {a.out}")


if __name__ == "__main__":
    main()
