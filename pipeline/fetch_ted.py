"""Fetch EU public procurement notices relevant to underwater drones from TED.

Source: TED Search API v3 (anonymous, read-only)
https://api.ted.europa.eu/v3/notices/search  ·  docs: https://docs.ted.europa.eu/api/latest/index.html

Strategy (precision first):
  1. CPV 35512400 = "Unmanned underwater vehicles": the cleanest signal.
  2. Full-text phrases for notices filed under broader CPV codes, kept only when the
     buyer is a defence or maritime-security body.
Each notice keeps its procedure identifier so build.py can group the notices of one
procedure, and its description so the classifier can tell a drone from a pair of shears.
"""
from __future__ import annotations

import html
from datetime import date, timedelta

from common import GENERATED, buyer_sector, clean_amount, now_iso, pick_lang, request_with_retry, to_eur, write_json

API = "https://api.ted.europa.eu/v3/notices/search"
LOOKBACK_DAYS = 730  # two years of history

FIELDS = [
    "publication-number", "publication-date", "notice-type", "procedure-identifier",
    "title-proc", "notice-title", "description-proc", "description-lot",
    "buyer-name", "buyer-country", "classification-cpv", "deadline-receipt-tender-date-lot",
    "total-value", "total-value-cur", "estimated-value-proc", "estimated-value-cur-proc", "winner-name",
]

PHRASES = [
    "mine countermeasure", "mine countermeasures", "autonomous underwater vehicle",
    "unmanned underwater vehicle", "uncrewed underwater vehicle", "underwater drone",
    "drone sous-marin", "lutte anti-mines", "unterwasserdrohne", "vehículo submarino autónomo",
]

NOTICE_KIND = {
    "cn-standard": "Appel d'offres", "cn-desg": "Appel d'offres", "cn-social": "Appel d'offres",
    "pin-only": "Préinformation", "pin-cfc-standard": "Préinformation", "pin-rtl": "Préinformation",
    "can-standard": "Marché attribué", "can-desg": "Marché attribué", "can-modif": "Modification",
    "veat": "Attribution directe", "corr": "Rectificatif",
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


def winners_of(raw: dict) -> list[str]:
    value = raw.get("winner-name") or {}
    out: list[str] = []
    for names in (value.values() if isinstance(value, dict) else [value]):
        for name in names if isinstance(names, list) else [names]:
            if name and html.unescape(name.strip()) not in out:
                out.append(html.unescape(name.strip()))
    return out[:6]


def normalise(raw: dict, matched_by: str) -> dict:
    buyer = html.unescape(pick_lang(raw.get("buyer-name"))).strip()
    title = html.unescape(pick_lang(raw.get("title-proc")) or pick_lang(raw.get("notice-title"))).strip()
    description = html.unescape(pick_lang(raw.get("description-proc")) or pick_lang(raw.get("description-lot"))).strip()
    deadlines = sorted(d[:10] for d in (raw.get("deadline-receipt-tender-date-lot") or []))
    value, currency = clean_amount(raw.get("total-value")), raw.get("total-value-cur")
    if value is None:
        value, currency = clean_amount(raw.get("estimated-value-proc")), raw.get("estimated-value-cur-proc")
    if isinstance(currency, list):
        currency = currency[0] if currency else None
    currency = currency or ("EUR" if value is not None else None)
    number = raw.get("publication-number")
    kind_code = raw.get("notice-type") or ""
    return {
        "id": f"TED-{number}",
        "procedure_id": raw.get("procedure-identifier") or f"TED-{number}",
        "title": title,
        "description": description[:1500],
        "buyer": buyer,
        "countries": sorted(set(raw.get("buyer-country") or [])),
        "published": (raw.get("publication-date") or "")[:10],
        "deadline": deadlines[-1] if deadlines else None,
        "kind_code": kind_code,
        "kind": NOTICE_KIND.get(kind_code, kind_code or "Avis"),
        "value": value,
        "currency": currency if value is not None else None,
        "value_eur": to_eur(value, currency),
        "cpv": sorted(set(raw.get("classification-cpv") or [])),
        "sector": buyer_sector(buyer),
        "winners": winners_of(raw),
        "matched_by": matched_by,
        "source": "TED (UE)",
        "url": f"https://ted.europa.eu/fr/notice/-/detail/{number}",
    }


def main() -> None:
    since = (date.today() - timedelta(days=LOOKBACK_DAYS)).strftime("%Y%m%d")
    results: dict[str, dict] = {}
    for raw in search(f"classification-cpv IN (35512400) AND PD>={since}"):
        item = normalise(raw, "CPV 35512400")
        results[item["id"]] = item
    for phrase in PHRASES:
        for raw in search(f'FT~"{phrase}" AND PD>={since}', max_pages=3):
            item = normalise(raw, f"texte : « {phrase} »")
            # phrase matches are noisier: keep them only for defence or maritime-security buyers
            if item["sector"] != "civil" and item["id"] not in results:
                results[item["id"]] = item

    notices = sorted(results.values(), key=lambda n: n["published"], reverse=True)
    write_json(GENERATED / "ted.json", {
        "source": "TED Search API v3 — https://api.ted.europa.eu/v3/notices/search",
        "fetched_at": now_iso(),
        "lookback_days": LOOKBACK_DAYS,
        "count": len(notices),
        "notices": notices,
    })
    print(f"TED: {len(notices)} notices ({sum(n['sector'] != 'civil' for n in notices)} defence/security)")


if __name__ == "__main__":
    main()
