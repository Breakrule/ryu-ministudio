r"""Generate or edit images via Gemini Nano Banana (default: gemini-nano-banana-2.1).
Reads GEMINI_API_KEY from workspace .env automatically (never prints secrets).

Official Nano Banana models (Gemini API):
  - gemini-nano-banana-2.1      (default GA workhorse: fast, multi-ref, up to 4K)
  - gemini-3-pro-image          (Nano Banana Pro: complex visual reasoning / text)
  - gemini-3.1-flash-image      (Nano Banana 2)
  - gemini-3.1-flash-lite-image (Nano Banana 2 Lite: fastest / lowest cost)

Usage:
  Tools\standalone\gemini-image\.venv\Scripts\python.exe Tools\standalone\gemini-image\gen_image.py ^
    --prompt "..." -i ref1.jpg -i ref2.png --aspect-ratio 9:16 --size 2K --out shot.jpg
"""
import argparse
import base64
import io
import os
import sys
import time
from pathlib import Path
import requests
from dotenv import load_dotenv
from PIL import Image

VALID_MODELS = (
    "gemini-nano-banana-2.1",
    "gemini-3-pro-image",
    "gemini-3.1-flash-image",
    "gemini-3.1-flash-lite-image",
    "gemini-2.5-flash-image",
)
THINKING_MODELS = ("gemini-nano-banana-2.1", "gemini-3-pro-image", "gemini-3.1-flash-image")


def load_env():
    here = Path(__file__).resolve()
    for parent in [here.parents[3], Path.cwd()]:
        env_path = parent / ".env"
        if env_path.exists():
            load_dotenv(env_path, override=False)
            break


def encode_ref_jpeg(path: str, max_dim: int = 1024) -> tuple[str, str]:
    im = Image.open(path).convert("RGB")
    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=88)
    return "image/jpeg", base64.b64encode(buf.getvalue()).decode("utf-8")


def generate_one(
    prompt: str,
    out_path: str,
    refs=None,
    model: str = "gemini-nano-banana-2.1",
    aspect_ratio: str = "9:16",
    image_size: str = "2K",
    thinking_level: str = "minimal",
    mime_type: str = "image/jpeg",
    retries: int = 3,
):
    load_env()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not found in environment or .env")

    blocks = []
    for ref in (refs or []):
        mt, b64 = encode_ref_jpeg(ref)
        blocks.append({"type": "image", "mime_type": mt, "data": b64})
    blocks.append({"type": "text", "text": prompt})

    req_input = blocks if refs else prompt
    resp_fmt = {
        "type": "image",
        "aspect_ratio": aspect_ratio,
        "image_size": image_size,
        "mime_type": mime_type,
    }
    payload = {
        "model": model,
        "input": req_input,
        "response_modalities": ["image"],
        "response_format": resp_fmt,
    }
    if any(m in model for m in THINKING_MODELS) and thinking_level != "minimal":
        payload["generation_config"] = {"thinking_level": thinking_level}

    url = "https://generativelanguage.googleapis.com/v1beta/interactions"
    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

    last_err = None
    for attempt in range(1, retries + 1):
        try:
            t0 = time.time()
            resp = requests.post(url, headers=headers, json=payload, timeout=180)
            if resp.status_code != 200:
                msg = resp.text[:400]
                if "limit: 0" in msg or resp.status_code in (400, 401, 403, 404):
                    raise RuntimeError(f"HTTP {resp.status_code}: {msg}")
                if attempt < retries and resp.status_code in (429, 500, 502, 503, 504):
                    wait = 4 * attempt
                    print(
                        f"[retry {attempt}/{retries}] {Path(out_path).name}: HTTP {resp.status_code}, waiting {wait}s...",
                        file=sys.stderr,
                        flush=True,
                    )
                    time.sleep(wait)
                    continue
                raise RuntimeError(f"HTTP {resp.status_code}: {msg}")

            data = resp.json()
            img_b64 = None
            for step in reversed(data.get("steps", data.get("outputs", []))):
                items = step.get("content", [step]) if isinstance(step, dict) else []
                for item in reversed(items):
                    if isinstance(item, dict) and item.get("type") == "image" and item.get("data"):
                        img_b64 = item["data"]
                        break
                if img_b64:
                    break
            if not img_b64:
                raise RuntimeError(f"Model returned no image (status={data.get('status')})")

            raw = base64.b64decode(img_b64)
            Path(out_path).parent.mkdir(parents=True, exist_ok=True)
            with open(out_path, "wb") as f:
                f.write(raw)
            return out_path, len(raw), time.time() - t0
        except Exception as e:
            last_err = e
            msg = str(e)
            if "limit: 0" in msg or any(f"HTTP {c}" in msg for c in (400, 401, 403, 404)):
                raise
            if attempt < retries and any(k in msg for k in ("Timeout", "Connection", "HTTP 429", "HTTP 50")):
                wait = 4 * attempt
                print(
                    f"[retry {attempt}/{retries}] {Path(out_path).name}: {msg[:120]}, waiting {wait}s...",
                    file=sys.stderr,
                    flush=True,
                )
                time.sleep(wait)
                continue
            raise last_err


def main():
    p = argparse.ArgumentParser(description="Generate images via Gemini Nano Banana API")
    p.add_argument("--prompt", required=True)
    p.add_argument("-i", "--input", action="append", default=[], help="Reference image path(s)")
    p.add_argument("--model", default="gemini-nano-banana-2.1", choices=VALID_MODELS)
    p.add_argument("--aspect-ratio", default="9:16")
    p.add_argument("--size", default="2K", choices=["512", "1K", "2K", "4K"])
    p.add_argument("--thinking-level", default="minimal", choices=["minimal", "medium", "high"])
    p.add_argument("--mime", default="image/jpeg", choices=["image/jpeg", "image/png"])
    p.add_argument("--out", required=True)
    args = p.parse_args()

    out, nbytes, secs = generate_one(
        prompt=args.prompt,
        out_path=args.out,
        refs=args.input,
        model=args.model,
        aspect_ratio=args.aspect_ratio,
        image_size=args.size,
        thinking_level=args.thinking_level,
        mime_type=args.mime,
    )
    print(f"SAVED: {out} ({nbytes} bytes in {secs:.1f}s)", flush=True)


if __name__ == "__main__":
    main()
