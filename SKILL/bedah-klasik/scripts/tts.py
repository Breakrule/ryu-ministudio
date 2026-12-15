"""Record narration takes with word timings.

    python -I <skill>/scripts/tts.py <episode-dir> [--provider edge|elevenlabs] [--takes 3] [--voice V] [--rate +18%]
    python -I <skill>/scripts/tts.py <episode-dir> --pick 2      # use take 2 as the episode voice

Takes go to <episode>/takes/take<N>.mp3 + .words.json. --pick copies the chosen take to
assets/vo.mp3 and episode/words.json, which build.py reads.

The whole script is spoken in one call per take, so the narrator stays consistent.
edge: free (unofficial endpoint, may break), voices id-ID-ArdiNeural / id-ID-GadisNeural; takes differ by rate.
elevenlabs: best quality, costs credits; key from the ELEVENLABS_API_KEY environment variable.
"""
import argparse
import asyncio
import base64
import json
import os
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from naskah import spoken_text  # noqa: E402


def edge_take(text, out_mp3, voice, rate):
    import edge_tts

    async def go():
        c = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
        words = []
        with open(out_mp3, "wb") as f:
            async for ch in c.stream():
                if ch["type"] == "audio":
                    f.write(ch["data"])
                elif ch["type"] == "WordBoundary":
                    s = ch["offset"] / 1e7
                    words.append({"text": ch["text"], "start": round(s, 3), "end": round(s + ch["duration"] / 1e7, 3)})
        return words

    return asyncio.run(go())


def eleven_key():
    return os.environ.get("ELEVENLABS_API_KEY")


def eleven_take(text, out_mp3, voice, model, speed):
    import urllib.request

    key = eleven_key()
    if not key:
        sys.exit("no ElevenLabs key: set the ELEVENLABS_API_KEY environment variable")
    body = json.dumps({"text": text, "model_id": model, "language_code": "id",
                       "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "speed": speed}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps", data=body,
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=120))
    Path(out_mp3).write_bytes(base64.b64decode(r["audio_base64"]))
    a = r["alignment"]
    words, cur, st, pe = [], "", None, None
    for ch, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if ch.isspace():
            if cur:
                words.append({"text": cur, "start": round(st, 3), "end": round(pe, 3)})
                cur = ""
        else:
            if not cur:
                st = s
            cur += ch
            pe = e
    if cur:
        words.append({"text": cur, "start": round(st, 3), "end": round(pe, 3)})
    return words


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--provider", default="edge", choices=["edge", "elevenlabs"])
    ap.add_argument("--takes", type=int, default=3)
    ap.add_argument("--voice", default=None)
    ap.add_argument("--rate", default=None, help="edge: base rate like +18%%; takes spread around it")
    ap.add_argument("--model", default="eleven_v3")
    ap.add_argument("--pick", type=int, default=None)
    a = ap.parse_args()
    ep = Path(a.episode).resolve()
    takes = ep / "takes"
    if a.pick is not None:
        src = takes / f"take{a.pick}.mp3"
        shutil.copyfile(src, ep / "assets/vo.mp3")
        shutil.copyfile(takes / f"take{a.pick}.words.json", ep / "episode/words.json")
        print(f"picked take {a.pick} -> assets/vo.mp3, episode/words.json")
        return
    takes.mkdir(exist_ok=True)
    text = spoken_text((ep / "episode/naskah.txt").read_text(encoding="utf-8"))
    n_spoken = len(text.split())
    base = int((a.rate or "+18%").strip("%").replace("+", ""))
    for i in range(a.takes):
        out = takes / f"take{i}.mp3"
        if a.provider == "edge":
            rate = f"{base + (i - (a.takes - 1) / 2) * 4:+.0f}%"
            words = edge_take(text, out, a.voice or "id-ID-ArdiNeural", rate)
            info = f"rate {rate}"
        else:
            speed = 1.05 + 0.05 * (i - (a.takes - 1) / 2)
            words = eleven_take(text, out, a.voice or "pNInz6obpgDQGcFmaJgB", a.model, speed)
            info = f"speed {speed:.2f}"
        (takes / f"take{i}.words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
        end_s = words[-1]["end"] if words else 0.0
        flag = "" if len(words) == n_spoken else f"  WORD COUNT {len(words)} != {n_spoken}: run align.py on this take"
        print(f"take {i}: {info}, {len(words)} words, {end_s:.1f}s{flag}")


if __name__ == "__main__":
    main()
