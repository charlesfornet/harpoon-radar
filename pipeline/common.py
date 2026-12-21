"""Shared helpers for the Harpoon Radar pipeline."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GENERATED = DATA / "generated"
GENERATED.mkdir(parents=True, exist_ok=True)

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "harpoon-radar/1.0 (+https://github.com/charlesfornet/harpoon-radar)"})


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def request_with_retry(method: str, url: str, retries: int = 5, **kwargs) -> requests.Response:
    """HTTP call with exponential backoff; honours Retry-After on 429. Raises on final failure."""
    last_exc: Exception | None = None
    for attempt in range(retries):
        try:
            resp = SESSION.request(method, url, timeout=60, **kwargs)
            if resp.status_code == 429:
                wait = resp.headers.get("Retry-After")
                print(f"    429 from {url[:60]}… waiting {wait or 10 * (attempt + 1)}s", flush=True)
                time.sleep(min(int(wait), 120) if wait and wait.isdigit() else 10 * (attempt + 1))
                raise requests.HTTPError("HTTP 429")
            if resp.status_code in (500, 502, 503, 504):
                raise requests.HTTPError(f"HTTP {resp.status_code}")
            resp.raise_for_status()
            return resp
        except Exception as exc:  # noqa: BLE001 - we retry on anything transient
            last_exc = exc
            time.sleep(2 ** attempt)
    raise RuntimeError(f"{method} {url} failed after {retries} attempts: {last_exc}")


def write_json(path: Path, payload) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def read_json(path: Path, default=None):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def pick_lang(value, prefs=("fra", "eng")) -> str:
    """TED returns multilingual dicts like {"eng": "..."} or {"eng": ["..."]}.
    Return the best available string, preferring French then English."""
    if not value:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return pick_lang(value[0]) if value else ""
    if isinstance(value, dict):
        for lang in prefs:
            if lang in value:
                return pick_lang(value[lang])
        return pick_lang(next(iter(value.values())))
    return str(value)
