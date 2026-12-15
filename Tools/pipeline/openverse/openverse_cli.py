#!/usr/bin/env python3
"""
Mini Studio — Openverse Media Search & Attribution CLI (Copyright Firewall Hardened)
Uses the public Openverse REST API (https://api.openverse.org/v1/) backed by
WordPress/openverse to search and download CC0 / PDM / CC-BY images and audio
with automatic YouTube Green-Dollar provenance & attribution logging.

HARD LICENSE GUARD: Every download (including by --id) rejects non-commercial (NC),
no-derivatives (ND), ShareAlike (BY-SA), and unknown licenses before writing to disk.

Zero external dependencies (Python 3 stdlib only).
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API_BASE = "https://api.openverse.org/v1"
USER_AGENT = "MiniStudio-OpenverseCLI/1.1 (+https://openverse.org)"
ALLOWED_MEDIA = ("images", "audio")
# Strictly commercial, modification-safe YouTube YPP licenses (excludes BY-SA, NC, ND)
COMMERCIAL_SAFE_LICENSES = frozenset({"cc0", "pdm", "by"})
DEFAULT_LICENSE = "cc0,pdm,by"
DEFAULT_LICENSE_TYPE = ""


def parse_allowed_licenses(license_arg: str) -> set[str]:
    if not license_arg:
        return set(COMMERCIAL_SAFE_LICENSES)
    requested = {tok.strip().lower() for tok in license_arg.split(",") if tok.strip()}
    forbidden = requested - COMMERCIAL_SAFE_LICENSES
    if forbidden:
        raise SystemExit(
            f"[openverse] BLOCKED forbidden license(s) {sorted(forbidden)} — Mini Studio only permits "
            f"{sorted(COMMERCIAL_SAFE_LICENSES)} (no BY-SA, NC, or ND)."
        )
    return requested or set(COMMERCIAL_SAFE_LICENSES)


def verify_item_license(item: dict, allowed: set[str]) -> str:
    lic = str(item.get("license") or "").strip().lower()
    if lic not in allowed or lic not in COMMERCIAL_SAFE_LICENSES:
        raise SystemExit(
            f"[openverse] COPYRIGHT BLOCK: item id={item.get('id')} has license='{lic or 'unknown'}' "
            f"(title={item.get('title')!r}). Allowed: {sorted(allowed & COMMERCIAL_SAFE_LICENSES)}."
        )
    return lic


def load_dotenv(env_path: Path) -> dict[str, str]:
    vals: dict[str, str] = {}
    if not env_path.is_file():
        return vals
    for raw in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k:
            vals[k] = v
    return vals


_CACHED_TOKEN: str | None = None


def get_bearer_token() -> str | None:
    global _CACHED_TOKEN
    if _CACHED_TOKEN:
        return _CACHED_TOKEN
    repo_root = Path(__file__).resolve().parents[3]
    env_vals = load_dotenv(repo_root / ".env")
    cid = os.environ.get("OPENVERSE_CLIENT_ID") or env_vals.get("OPENVERSE_CLIENT_ID")
    csec = os.environ.get("OPENVERSE_CLIENT_SECRET") or env_vals.get("OPENVERSE_CLIENT_SECRET")
    if not cid or not csec:
        return None
    body = urllib.parse.urlencode(
        {"client_id": cid, "client_secret": csec, "grant_type": "client_credentials"}
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{API_BASE}/auth_tokens/token/",
        data=body,
        headers={
            "User-Agent": USER_AGENT,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            _CACHED_TOKEN = data.get("access_token")
            return _CACHED_TOKEN
    except Exception:
        return None


def api_get_json(path: str, params: dict[str, str] | None = None) -> dict:
    query = f"?{urllib.parse.urlencode(params)}" if params else ""
    url = f"{API_BASE}{path}{query}"
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    token = get_bearer_token()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="ignore")[:300]
        raise SystemExit(f"[openverse] HTTP {e.code} on {url}: {detail}")
    except urllib.error.URLError as e:
        raise SystemExit(f"[openverse] Network error on {url}: {e.reason}")


def sanitize_slug(text: str, max_len: int = 48) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", (text or "asset")).strip("_").lower()
    return (slug[:max_len] or "asset").strip("_")


def format_credit(item: dict) -> str:
    if item.get("attribution"):
        return str(item["attribution"]).strip()
    title = item.get("title") or "Untitled"
    creator = item.get("creator") or "Unknown"
    lic = (item.get("license") or "").upper()
    ver = item.get("license_version") or ""
    lic_str = f"CC {lic} {ver}".strip() if lic not in ("CC0", "PDM") else lic
    lic_url = item.get("license_url") or ""
    return f'"{title}" by {creator} is licensed under {lic_str} ({lic_url})'.strip()


def guess_extension(url: str, filetype: str | None, content_type: str | None, media: str) -> str:
    if filetype:
        ext = filetype.lower().lstrip(".")
        if ext in ("jpg", "jpeg", "png", "webp", "svg", "gif", "mp3", "wav", "ogg", "flac", "m4a"):
            return f".{ext}"
    parsed_ext = Path(urllib.parse.urlparse(url).path).suffix.lower()
    if parsed_ext in (".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif", ".mp3", ".wav", ".ogg", ".flac", ".m4a"):
        return parsed_ext
    if content_type:
        ct = content_type.split(";")[0].strip().lower()
        ext = mimetypes.guess_extension(ct) or ""
        if ext == ".jpe":
            return ".jpg"
        if ext:
            return ext
    return ".jpg" if media == "images" else ".mp3"


def build_filter_params(args: argparse.Namespace) -> dict[str, str]:
    allowed = parse_allowed_licenses(getattr(args, "license", DEFAULT_LICENSE))
    params: dict[str, str] = {"license": ",".join(sorted(allowed))}
    for flag, api_key in (
        ("source", "source"),
        ("exclude_source", "excluded_source"),
        ("category", "category"),
        ("extension", "extension"),
        ("aspect_ratio", "aspect_ratio"),
        ("size", "size"),
        ("length", "length"),
    ):
        val = getattr(args, flag, "")
        if val:
            params[api_key] = val
    return params


def cmd_search(args: argparse.Namespace) -> None:
    allowed = parse_allowed_licenses(args.license)
    params: dict[str, str] = {
        "q": args.query,
        "page": str(args.page),
        "page_size": str(max(1, min(20, args.limit))),
    }
    params.update(build_filter_params(args))

    data = api_get_json(f"/{args.media}/", params)
    results = [r for r in data.get("results", []) if str(r.get("license") or "").lower() in allowed]

    if args.json:
        data["results"] = results
        print(json.dumps(data, indent=2, ensure_ascii=False))
        return

    print(
        f"Openverse {args.media} | query={args.query!r} | total={data.get('result_count', 0)} | safe_showing={len(results)}"
    )
    for idx, item in enumerate(results, 1):
        lic = f"{(item.get('license') or '').upper()} {item.get('license_version') or ''}".strip()
        extra = ""
        if args.media == "audio" and item.get("duration"):
            extra = f" | {item['duration'] / 1000.0:.1f}s"
        elif args.media == "images" and item.get("width") and item.get("height"):
            extra = f" | {item['width']}x{item['height']}"
        print(
            f"[{idx}] {item.get('title') or 'Untitled'} | by {item.get('creator') or 'Unknown'} "
            f"| {lic} | {item.get('source')}{extra}"
        )
        print(f"    id:  {item.get('id')}")
        print(f"    url: {item.get('url')}")


def cmd_stats(args: argparse.Namespace) -> None:
    rows = api_get_json(f"/{args.media}/stats/")
    if args.json:
        print(json.dumps(rows, indent=2, ensure_ascii=False))
        return
    rows = sorted(rows, key=lambda r: r.get("media_count", 0), reverse=True)
    total = sum(r.get("media_count", 0) for r in rows)
    print(f"Openverse {args.media} stats | sources={len(rows)} | total={total:,}")
    for r in rows[: args.limit]:
        print(f"  - {r['source_name']}: {r.get('media_count', 0):,}")


def cmd_related(args: argparse.Namespace) -> None:
    allowed = parse_allowed_licenses(args.license)
    data = api_get_json(f"/{args.media}/{urllib.parse.quote(args.id)}/related/")
    safe_results = [
        item for item in data.get("results", [])
        if str(item.get("license") or "").strip().lower() in allowed
    ][: args.limit]
    if args.json:
        print(json.dumps({"results": safe_results}, indent=2, ensure_ascii=False))
        return
    print(f"Openverse related {args.media} for {args.id} | commercial_safe={len(safe_results)}")
    for idx, item in enumerate(safe_results, 1):
        lic = f"{(item.get('license') or '').upper()} {item.get('license_version') or ''}".strip()
        print(f"[{idx}] {item.get('title') or 'Untitled'} | {lic} | {item.get('source')} | id={item.get('id')}")


def cmd_rate_limit(args: argparse.Namespace) -> None:
    data = api_get_json("/rate_limit/")
    print(json.dumps(data, indent=2, ensure_ascii=False))


def cmd_download(args: argparse.Namespace) -> None:
    allowed = parse_allowed_licenses(args.license)
    item: dict | None = None
    if args.id:
        item = api_get_json(f"/{args.media}/{urllib.parse.quote(args.id)}/")
    else:
        params: dict[str, str] = {
            "q": args.query,
            "page": "1",
            "page_size": str(max(args.index, 5)),
        }
        params.update(build_filter_params(args))
        data = api_get_json(f"/{args.media}/", params)
        results = data.get("results", [])
        if not results or args.index < 1 or args.index > len(results):
            raise SystemExit(
                f"[openverse] No result at index {args.index} (found {len(results)} for {args.query!r})"
            )
        item = results[args.index - 1]

    # Hard commercial license check BEFORE downloading bytes (blocks --id bypasses)
    verified_lic = verify_item_license(item, allowed)

    media_url = item.get("url")
    if not media_url or not str(media_url).startswith(("https://", "http://")):
        raise SystemExit(f"[openverse] Invalid media URL for item {item.get('id')}")

    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    req = urllib.request.Request(media_url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            raw_bytes = resp.read()
            ct = resp.headers.get("Content-Type", "")
    except Exception as e:
        raise SystemExit(f"[openverse] Download failed from {media_url}: {e}")

    ext = guess_extension(media_url, item.get("filetype"), ct, args.media)
    stem = args.name or f"{sanitize_slug(item.get('title') or item.get('id', 'asset'))}_{str(item.get('id', ''))[:8]}"
    out_file = out_dir / f"{stem}{ext}"
    out_file.write_bytes(raw_bytes)

    credit = format_credit(item)
    meta_record = {
        "file": out_file.name,
        "media": args.media,
        "id": item.get("id"),
        "title": item.get("title"),
        "creator": item.get("creator"),
        "creator_url": item.get("creator_url"),
        "license": verified_lic,
        "license_version": item.get("license_version"),
        "license_url": item.get("license_url"),
        "source": item.get("source"),
        "foreign_landing_url": item.get("foreign_landing_url"),
        "url": media_url,
        "attribution": credit,
        "commercial_verified": True,
    }

    json_log = out_dir / "openverse_provenance.json"
    records: list[dict] = []
    if json_log.is_file():
        try:
            records = json.loads(json_log.read_text(encoding="utf-8"))
        except Exception:
            records = []
    records = [r for r in records if r.get("file") != out_file.name]
    records.append(meta_record)
    json_log.write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    md_log = out_dir / "OPENVERSE_ATTRIBUTION.md"
    lines = ["# Openverse Asset Attribution & Provenance", ""]
    for r in records:
        lic = f"{(r.get('license') or '').upper()} {r.get('license_version') or ''}".strip()
        lines.append(f"- `{r['file']}` ({r['media']}, {lic}, source: `{r['source']}`): {r['attribution']}")
        if r.get("foreign_landing_url"):
            lines.append(f"  - Source page: {r['foreign_landing_url']}")
    md_log.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"SAVED: {out_file} ({len(raw_bytes):,} bytes) [license={verified_lic.upper()} VERIFIED]")
    print(f"CREDIT: {credit}")
    print(f"PROVENANCE: {md_log}")


def add_common_filters(sp: argparse.ArgumentParser) -> None:
    sp.add_argument("--license", default=DEFAULT_LICENSE, help="Commercial-safe license(s) subset of cc0,pdm,by (blocks BY-SA/NC/ND)")
    sp.add_argument("--source", default="", help="Include source(s), e.g. wikimedia,freesound,jamendo,met")
    sp.add_argument("--exclude-source", default="", help="Exclude source(s)")
    sp.add_argument("--category", default="", help="Images: photograph,illustration,digitized_artwork | Audio: music,sound_effect")
    sp.add_argument("--extension", default="", help="File extension(s), e.g. png,jpg,svg,mp3,wav,ogg")
    sp.add_argument("--aspect-ratio", default="", help="Images only: tall, wide, square")
    sp.add_argument("--size", default="", help="Images only: large, medium, small")
    sp.add_argument("--length", default="", help="Audio only: shortest, short, medium, long")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="openverse_cli.py",
        description="Search and download verified commercial-safe CC0/PDM/CC-BY media from Openverse v1 API.",
    )
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("search", help="Search Openverse images or audio")
    s.add_argument("media", choices=ALLOWED_MEDIA)
    s.add_argument("query")
    s.add_argument("--limit", type=int, default=8)
    s.add_argument("--page", type=int, default=1)
    add_common_filters(s)
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_search)

    d = sub.add_parser("download", help="Download a commercial-safe Openverse item by ID or search query")
    d.add_argument("media", choices=ALLOWED_MEDIA)
    grp = d.add_mutually_exclusive_group(required=True)
    grp.add_argument("--id", help="Exact Openverse UUID (license is still hard-verified before download)")
    grp.add_argument("--query", help="Search query (downloads result --index)")
    d.add_argument("--index", type=int, default=1, help="1-based search hit to download when using --query")
    d.add_argument("--out", required=True, help="Target directory, e.g. Project/5_project/assets/openverse")
    d.add_argument("--name", default="", help="Optional custom output filename stem")
    add_common_filters(d)
    d.set_defaults(func=cmd_download)

    st = sub.add_parser("stats", help="List available Openverse sources and indexed media counts")
    st.add_argument("media", choices=ALLOWED_MEDIA)
    st.add_argument("--limit", type=int, default=15)
    st.add_argument("--json", action="store_true")
    st.set_defaults(func=cmd_stats)

    rel = sub.add_parser("related", help="Find commercial-safe related images or audio for an Openverse UUID")
    rel.add_argument("media", choices=ALLOWED_MEDIA)
    rel.add_argument("id")
    rel.add_argument("--limit", type=int, default=8)
    rel.add_argument("--license", default=DEFAULT_LICENSE, help="Commercial-safe subset of cc0,pdm,by")
    rel.add_argument("--json", action="store_true")
    rel.set_defaults(func=cmd_related)

    rl = sub.add_parser("rate-limit", help="Inspect current authenticated OAuth2 rate limit (requires .env credentials)")
    rl.set_defaults(func=cmd_rate_limit)

    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
