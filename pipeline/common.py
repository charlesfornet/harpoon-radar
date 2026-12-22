"""Shared helpers for the Harpoon Radar pipeline."""
from __future__ import annotations

import json
import re
import time
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GENERATED = DATA / "generated"
GENERATED.mkdir(parents=True, exist_ok=True)

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "harpoon-radar/1.0 (+https://github.com/charlesfornet/harpoon-radar)"})

TRANSIENT_STATUS = {429, 500, 502, 503, 504}


class PermanentHTTPError(RuntimeError):
    """A 4xx answer (other than 429): retrying will not help."""


def now_iso() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat()


def request_with_retry(method: str, url: str, retries: int = 5, **kwargs) -> requests.Response:
    """HTTP call that retries only what can succeed later: 429, 5xx, timeouts and
    connection errors. Honours Retry-After on 429. A 4xx answer fails at once."""
    last_exc: Exception | None = None
    for attempt in range(retries):
        try:
            resp = SESSION.request(method, url, timeout=60, **kwargs)
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_exc = exc
            time.sleep(2 ** attempt)
            continue
        if resp.status_code == 429:
            wait = resp.headers.get("Retry-After")
            delay = min(int(wait), 120) if wait and wait.isdigit() else 10 * (attempt + 1)
            print(f"    429 from {url[:60]}… waiting {delay}s", flush=True)
            time.sleep(delay)
            last_exc = requests.HTTPError("HTTP 429")
            continue
        if resp.status_code in TRANSIENT_STATUS:
            last_exc = requests.HTTPError(f"HTTP {resp.status_code}")
            time.sleep(2 ** attempt)
            continue
        if 400 <= resp.status_code < 500:
            raise PermanentHTTPError(f"{method} {url} -> HTTP {resp.status_code}: {resp.text[:200]}")
        resp.raise_for_status()
        return resp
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


# ---------------------------------------------------------------- currencies
# Fallback ECB reference rates (EUR per 1 unit), used only if the live source fails.
FALLBACK_EUR_PER_UNIT = {"EUR": 1.0, "SEK": 0.088, "DKK": 0.134, "NOK": 0.086, "PLN": 0.235, "CZK": 0.040,
                         "HUF": 0.0027, "RON": 0.197, "BGN": 0.511, "GBP": 1.194, "CHF": 1.078, "ISK": 0.0073,
                         "USD": 0.92}
FX_CACHE = GENERATED / "fx.json"


@lru_cache(maxsize=1)
def eur_rates() -> dict[str, float]:
    """EUR value of one unit of each currency, from the ECB via Frankfurter (no key).
    Saved to data/generated/fx.json so the site can say which date the rates are from."""
    try:
        data = request_with_retry("GET", "https://api.frankfurter.dev/v1/latest", params={"base": "EUR"}, retries=3).json()
        rates = {cur: 1 / rate for cur, rate in data["rates"].items() if rate}
        rates["EUR"] = 1.0
        write_json(FX_CACHE, {"source": "BCE via Frankfurter (api.frankfurter.dev)", "date": data.get("date"), "eur_per_unit": rates})
        return rates
    except Exception as exc:  # noqa: BLE001 - the pipeline must not stop for exchange rates
        cached = read_json(FX_CACHE)
        if cached:
            print(f"FX: live rates unavailable ({exc}); using cached rates of {cached.get('date')}")
            return cached["eur_per_unit"]
        print(f"FX: live rates unavailable ({exc}); using fallback table")
        return dict(FALLBACK_EUR_PER_UNIT)


def to_eur(value: float | None, currency: str | None) -> float | None:
    """Convert to EUR; None if the currency is unknown (never assume 1:1)."""
    if value is None or not currency:
        return None
    rate = eur_rates().get(currency.upper())
    return round(value * rate) if rate else None


def clean_amount(value) -> float | None:
    try:
        value = float(value) if value not in (None, "") else None
    except (TypeError, ValueError):
        return None
    if value is not None and value <= 1:  # placeholders such as 0 or 1 in information requests
        return None
    return value


# ---------------------------------------------------------------- defence buyers
# Buyer-name patterns. "defence": armed forces, MoDs and their procurement agencies.
# "security": coast guards, hydrographic services under defence, customs-navies (dual use).
DEFENCE_PATTERNS = [
    r"defen[cs]", r"defensa", r"difesa", r"défense", r"defesa", r"verteidigung", r"bundeswehr",
    r"baainbw", r"bundesamt für ausrüstung", r"armament", r"armamento", r"armement", r"armées",
    r"\barmada\b", r"\bmarine/", r"marine nationale", r"marina militare", r"marinha", r"navy", r"naval base",
    r"navarm", r"direzione degli armamenti", r"wojsk", r"obrony", r"portu wojennego", r"puolustus",
    r"försvar", r"forsvar", r"\bfmv\b", r"\bfoi\b", r"\bdga\b", r"direction générale de l.armement",
    r"krigs", r"kaitse", r"aizsardz", r"krašto apsaugos", r"ministerstvo obrany", r"ministerie van defensie",
    r"\bnato\b", r"\bnspa\b", r"\bncia\b", r"\boccar\b", r"european defence agency", r"helmut-schmidt",
    r"armed forces", r"ensta", r"\bjeman\b", r"intendente de cartagena", r"jefatura de apoyo log",
    r"comando brigata", r"esercito", r"ministry of defence", r"defence equipment", r"de&s", r"royal navy",
    r"\bdstl\b", r"submarine delivery agency", r"\bukdi\b", r"maanpuolustus", r"merivoimat",
]
SECURITY_PATTERNS = [
    r"\bshom\b", r"guardia di finanza", r"coast ?guard", r"guardia costiera", r"kustwacht", r"kystverket",
    r"rajavartiolaitos", r"border guard", r"gendarmerie maritime", r"salvamento mar", r"\bemsa\b",
    r"maritime security", r"politsei- ja piirivalve", r"sjöfartsverket",
]
DEFENCE_RE = re.compile("|".join(DEFENCE_PATTERNS), re.IGNORECASE)
SECURITY_RE = re.compile("|".join(SECURITY_PATTERNS), re.IGNORECASE)


def buyer_sector(buyer: str) -> str:
    """'defence', 'security' (dual use: coast guards, hydrography under defence) or 'civil'."""
    if DEFENCE_RE.search(buyer or ""):
        return "defence"
    if SECURITY_RE.search(buyer or ""):
        return "security"
    return "civil"


def procedure_key(notice: dict) -> str:
    """One procurement procedure publishes several notices (pre-information, call, award, corrigendum).
    TED and Find a Tender give a procedure identifier; the BOAMP and Doffin do not, so fall back
    to the buyer and the title, which a procedure keeps from one notice to the next."""
    if notice.get("procedure_id"):
        return str(notice["procedure_id"])
    simple = lambda s: re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()  # noqa: E731
    return f"{notice.get('source', '')}|{simple(notice.get('buyer'))[:50]}|{simple(notice.get('title'))[:90]}"
