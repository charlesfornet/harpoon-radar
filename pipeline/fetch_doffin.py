"""Fetch Norwegian public procurement notices from Doffin.

Why: Norway is outside the EU. Its large notices reach TED, but national notices
(including many from Forsvarsmateriell, the defence procurement agency) only appear on Doffin.

Source: Doffin public API v2 — https://api.doffin.no/public/v2/search
It needs a free subscription key (developer portal: https://dof-notices-prod-api.developer.azure-api.net).
Set it as the DOFFIN_API_KEY secret; without it this collector skips cleanly and the site says so.
"""
from __future__ import annotations

import os
from datetime import date, timedelta

from common import GENERATED, buyer_sector, clean_amount, now_iso, request_with_retry, to_eur, write_json

API = "https://api.doffin.no/public/v2/search"
LOOKBACK_DAYS = 730
TERMS = ["undervannsdrone", "undervannsfarkost", "AUV", "autonomous underwater vehicle",
         "ROV", "mineryddingsdrone", "minemottiltak", "mine countermeasure", "USV"]
KIND = {"COMPETITION": "Appel d'offres", "ANNOUNCEMENT_OF_COMPETITION": "Appel d'offres",
        "RESULT": "Marché attribué", "ANNOUNCEMENT_OF_CONCLUSION_OF_CONTRACT": "Marché attribué",
        "PLANNING": "Préinformation", "ADVISORY_NOTICE": "Préinformation", "DYNAMIC_PURCHASING_SCHEME": "Appel d'offres"}


def first(value, key="name"):
    if isinstance(value, list):
        value = value[0] if value else {}
    return (value or {}).get(key) if isinstance(value, dict) else value


def normalise(hit: dict) -> dict:
    buyer = first(hit.get("buyer")) or ""
    value_obj = hit.get("estimatedValue") or {}
    value = clean_amount(value_obj.get("amount"))
    currency = value_obj.get("currencyCode") or ("NOK" if value is not None else None)
    doffin_id = hit.get("id") or hit.get("doffinId")
    kind_code = hit.get("type") or hit.get("noticeType") or ""
    winners = [w.get("name") for w in (hit.get("winners") or []) if isinstance(w, dict) and w.get("name")]
    return {
        "id": f"DOFFIN-{doffin_id}",
        "procedure_id": None,
        "title": (hit.get("heading") or hit.get("title") or "").strip(),
        "description": (hit.get("description") or "").strip()[:1500],
        "buyer": buyer.strip(),
        "countries": ["NOR"],
        "published": (hit.get("publicationDate") or hit.get("issueDate") or "")[:10],
        "deadline": (hit.get("deadline") or "")[:10] or None,
        "kind_code": kind_code,
        "kind": KIND.get(kind_code, "Avis"),
        "value": value,
        "currency": currency if value is not None else None,
        "value_eur": to_eur(value, currency),
        "cpv": [],
        "sector": buyer_sector(buyer),
        "winners": winners[:6],
        "matched_by": "texte (Doffin)",
        "source": "Doffin (NO)",
        "url": f"https://www.doffin.no/notices/{doffin_id}",
    }


def main() -> None:
    key = os.environ.get("DOFFIN_API_KEY")
    if not key:
        write_json(GENERATED / "doffin.json", {"fetched_at": None, "skipped": "pas de clé DOFFIN_API_KEY", "notices": []})
        print("Doffin: skipped (no DOFFIN_API_KEY)")
        return
    since = (date.today() - timedelta(days=LOOKBACK_DAYS)).isoformat()
    headers = {"Ocp-Apim-Subscription-Key": key}
    found: dict[str, dict] = {}
    for term in TERMS:
        for page in range(1, 6):
            params = {"searchString": term, "numHitsPerPage": 100, "page": page, "sortBy": "PUBLICATION_DATE_DESC"}
            data = request_with_retry("GET", API, params=params, headers=headers).json()
            hits = data.get("hits") or []
            for hit in hits:
                item = normalise(hit)
                if item["published"] >= since:
                    found[item["id"]] = item
            if len(hits) < 100:
                break
    notices = sorted(found.values(), key=lambda n: n["published"], reverse=True)
    write_json(GENERATED / "doffin.json", {
        "source": "Doffin public API v2 — https://api.doffin.no/public/v2/search",
        "fetched_at": now_iso(),
        "count": len(notices),
        "notices": notices,
    })
    print(f"Doffin: {len(notices)} notices")


if __name__ == "__main__":
    main()
