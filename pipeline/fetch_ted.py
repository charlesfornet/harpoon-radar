"""Fetch EU public procurement notices relevant to underwater drones from TED.

Source: TED Search API v3 (anonymous, read-only)
https://api.ted.europa.eu/v3/notices/search

Strategy (precision first):
  1. CPV 35512400 = "Unmanned underwater vehicles" -> the cleanest signal.
  2. Full-text phrases for mine countermeasures / AUV / UUV notices that were
     filed under broader CPV codes.
Each notice is then tagged "defence" or "civil" from the buyer name, because
the same CPV is also used by research institutes, ports and fire services.
"""
from __future__ import annotations

import html
import re
from datetime import date, timedelta

from common import GENERATED, now_iso, pick_lang, request_with_retry, write_json

API = "https://api.ted.europa.eu/v3/notices/search"
LOOKBACK_DAYS = 730  # two years of history

FIELDS = [
    "publication-number",
    "publication-date",
    "notice-type",
    "title-proc",
    "notice-title",
    "buyer-name",
    "buyer-country",
    "classification-cpv",
    "deadline-receipt-tender-date-lot",
    "total-value",
    "total-value-cur",
    "estimated-value-proc",
    "estimated-value-cur-proc",
    "winner-name",
]

# Approximate EUR conversion (ECB reference rates, rounded) so values can be compared.
# The original amount and currency are always kept alongside.
EUR_RATE = {"EUR": 1.0, "SEK": 0.088, "DKK": 0.134, "NOK": 0.086, "PLN": 0.235, "CZK": 0.040,
            "HUF": 0.0025, "RON": 0.201, "BGN": 0.511, "GBP": 1.17, "CHF": 1.06, "ISK": 0.0066}

PHRASES = [
    "mine countermeasure",
    "mine countermeasures",
    "autonomous underwater vehicle",
    "unmanned underwater vehicle",
    "underwater drone",
    "drone sous-marin",
    "lutte anti-mines",
]

# Buyer-name patterns that identify a defence / armed-forces buyer. Deliberately strict:
# "marine" or "naval" alone would also catch marine-science institutes and coast guards.
DEFENCE_PATTERNS = [
    r"defen[cs]", r"defensa", r"difesa", r"défense", r"defesa", r"verteidigung", r"bundeswehr",
    r"baainbw", r"bundesamt für ausrüstung", r"armament", r"armamento", r"armement", r"armées",
    r"\barmada\b", r"\bmarine/", r"marine nationale", r"marina militare", r"marinha", r"navy",
    r"navarm", r"direzione degli armamenti", r"wojsk", r"obrony", r"portu wojennego", r"puolustus",
    r"försvar", r"forsvar", r"\bfmv\b", r"\bfoi\b", r"\bdga\b", r"direction générale de l.armement",
    r"krigs", r"kaitse", r"aizsardz", r"krašto apsaugos", r"ministerstvo obrany", r"ministerie van defensie",
    r"\bnato\b", r"\bnspa\b", r"\bncia\b", r"\boccar\b", r"european defence agency", r"helmut-schmidt",
    r"armed forces", r"ensta",
]
DEFENCE_RE = re.compile("|".join(DEFENCE_PATTERNS), re.IGNORECASE)

NOTICE_KIND = {
    "cn-standard": "Appel d'offres",
    "cn-desg": "Appel d'offres",
    "cn-social": "Appel d'offres",
    "pin-only": "Annonce de préinformation",
    "pin-cfc-standard": "Annonce de préinformation",
    "pin-rtl": "Annonce de préinformation",
    "can-standard": "Marché attribué",
    "can-desg": "Marché attribué",
    "can-modif": "Modification de marché",
    "veat": "Attribution directe (VEAT)",
    "corr": "Rectificatif",
}


def search(query: str, max_pages: int = 10) -> list[dict]:
    notices: list[dict] = []
    token = None
    for _ in range(max_pages):
        body = {"query": query, "fields": FIELDS, "limit": 100, "paginationMode": "ITERATION"}
        if token:
            body["iterationNextToken"] = token
        data = request_with_retry("POST", API, json=body).json()
        notices.extend(data.get("notices", []))
        token = data.get("iterationNextToken")
        if not token:
            break
    return notices


def normalise(raw: dict, matched_by: str) -> dict:
    buyer = pick_lang(raw.get("buyer-name"))
    title = pick_lang(raw.get("title-proc")) or pick_lang(raw.get("notice-title"))
    countries = sorted(set(raw.get("buyer-country") or []))
    deadlines = sorted(d[:10] for d in (raw.get("deadline-receipt-tender-date-lot") or []))
    pub = (raw.get("publication-date") or "")[:10]
    kind_code = raw.get("notice-type") or ""
    value, currency = raw.get("total-value"), raw.get("total-value-cur")
    if not value:
        value, currency = raw.get("estimated-value-proc"), raw.get("estimated-value-cur-proc")
    if isinstance(currency, list):
        currency = currency[0] if currency else None
    try:
        value = float(value) if value not in (None, "") else None
    except (TypeError, ValueError):
        value = None
    if value is not None and value <= 1:  # placeholders such as 0 or 1 in RFIs
        value = None
    currency = currency or "EUR"
    value_eur = round(value * EUR_RATE[currency]) if value is not None and currency in EUR_RATE else None
    number = raw.get("publication-number")
    winners_raw = raw.get("winner-name") or {}
    winners: list[str] = []
    for names in (winners_raw.values() if isinstance(winners_raw, dict) else [winners_raw]):
        for name in names if isinstance(names, list) else [names]:
            if name and name.strip() not in winners:
                winners.append(name.strip())
    return {
        "id": number,
        "title": html.unescape(title).strip(),
        "buyer": html.unescape(buyer).strip(),
        "countries": countries,
        "published": pub,
        "deadline": deadlines[-1] if deadlines else None,
        "kind_code": kind_code,
        "kind": NOTICE_KIND.get(kind_code, kind_code or "Avis"),
        "value": value,
        "currency": currency if value is not None else None,
        "value_eur": value_eur,
        "cpv": sorted(set(raw.get("classification-cpv") or [])),
        "sector": "defence" if DEFENCE_RE.search(buyer) else "civil",
        "winners": winners[:6],
        "matched_by": matched_by,
        "source": "TED (UE)",
        "url": f"https://ted.europa.eu/en/notice/-/detail/{number}",
    }


def main() -> None:
    since = (date.today() - timedelta(days=LOOKBACK_DAYS)).strftime("%Y%m%d")
    results: dict[str, dict] = {}

    for raw in search(f"classification-cpv IN (35512400) AND PD>={since}"):
        item = normalise(raw, "CPV 35512400 (drones sous-marins)")
        results[item["id"]] = item

    for phrase in PHRASES:
        query = f'FT~"{phrase}" AND PD>={since}'
        for raw in search(query, max_pages=3):
            item = normalise(raw, f'texte : "{phrase}"')
            # phrase matches are noisier: keep them only when the buyer looks like defence
            if item["sector"] == "defence" and item["id"] not in results:
                results[item["id"]] = item

    # One procedure often publishes several notices (pre-information, call, award, corrigendum).
    # Collapse them so the feed shows one line per procedure, with its latest stage.
    procedures: dict[tuple, dict] = {}
    for item in sorted(results.values(), key=lambda n: n["published"]):
        key = (item["buyer"].lower()[:60], item["title"].lower()[:80])
        prev = procedures.get(key)
        if prev:
            item["history"] = prev.get("history", []) + [{"date": prev["published"], "kind": prev["kind"], "url": prev["url"]}]
            item["deadline"] = item["deadline"] or prev["deadline"]
            item["winners"] = item["winners"] or prev["winners"]
            if item["value_eur"] is None:
                item["value"], item["currency"], item["value_eur"] = prev["value"], prev["currency"], prev["value_eur"]
        procedures[key] = item
    notices = sorted(procedures.values(), key=lambda n: n["published"], reverse=True)
    write_json(GENERATED / "ted.json", {
        "source": "TED Search API v3 — https://api.ted.europa.eu/v3/notices/search",
        "fetched_at": now_iso(),
        "lookback_days": LOOKBACK_DAYS,
        "count": len(notices),
        "defence_count": sum(n["sector"] == "defence" for n in notices),
        "notices": notices,
    })
    print(f"TED: {len(notices)} notices ({sum(n['sector'] == 'defence' for n in notices)} defence)")


if __name__ == "__main__":
    main()
