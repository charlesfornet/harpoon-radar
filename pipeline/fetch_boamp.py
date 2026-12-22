"""Fetch French public procurement notices from the BOAMP.

Why: below the EU thresholds, and for many defence and research buyers, French notices
only appear in the BOAMP (Bulletin officiel des annonces des marchés publics).

Source: BOAMP open data (DILA), Opendatasoft Explore API v2.1, no key
https://boamp-datadila.opendatasoft.com/explore/dataset/boamp/
"""
from __future__ import annotations

import re
from datetime import date, timedelta

from common import GENERATED, buyer_sector, now_iso, request_with_retry, write_json

API = "https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records"
LOOKBACK_DAYS = 730

# Exact phrases searched in the notice subject. "AUV" alone is useless here: the BOAMP full-text
# search matches it inside "Auvergne" and "auvent".
PHRASES = [
    "drone sous-marin", "drones sous-marins", "véhicule sous-marin", "véhicules sous-marins",
    "vehicule sous-marin", "engin sous-marin", "robot sous-marin", "sous-marin autonome",
    "drone naval", "drones navals", "drone de surface", "guerre des mines",
    "lutte anti-mines", "lutte contre les mines", "microAUV",
]
# Second pass on the subject itself, to drop search noise (shipyard power works, CNC lathes...).
KEEP = re.compile(r"sous.?marin|subaquatique|naval|anti.?mines|guerre des mines|\bauvs?\b|\brov\b", re.IGNORECASE)

KIND = {"Avis de marché": "Appel d'offres", "Résultat de marché": "Marché attribué",
        "Avis rectificatif": "Rectificatif", "Annonce de préinformation": "Préinformation"}


def normalise(rec: dict) -> dict | None:
    title = " ".join((rec.get("objet") or "").split())
    if not KEEP.search(title):
        return None
    buyer = (rec.get("nomacheteur") or "").strip()
    idweb = rec.get("idweb")
    winners = [w.strip() for w in (rec.get("titulaire") or []) if w and w.strip()]
    return {
        "id": f"BOAMP-{idweb}",
        # The BOAMP does not link a result notice to its call for tenders: build.py groups them by buyer and title.
        "procedure_id": None,
        "title": title,
        "description": ", ".join(rec.get("descripteur_libelle") or [])[:500],
        "buyer": buyer,
        "countries": ["FRA"],
        "published": (rec.get("dateparution") or "")[:10],
        "deadline": (rec.get("datelimitereponse") or "")[:10] or None,
        "kind_code": rec.get("nature_libelle") or "",
        "kind": KIND.get(rec.get("nature_libelle") or "", rec.get("nature_libelle") or "Avis"),
        "value": None,
        "currency": None,
        "value_eur": None,
        "cpv": [],
        "sector": buyer_sector(buyer),
        "winners": list(dict.fromkeys(winners))[:6],
        "matched_by": "texte (BOAMP)",
        "source": "BOAMP (FR)",
        "url": rec.get("url_avis") or f"https://www.boamp.fr/pages/avis/?q=idweb:{idweb}",
    }


def main() -> None:
    since = (date.today() - timedelta(days=LOOKBACK_DAYS)).isoformat()
    where = " OR ".join(f'search(objet,"{p}")' for p in PHRASES)
    params = {"where": f"({where}) AND dateparution>=date'{since}'", "limit": 100, "order_by": "dateparution desc"}
    found: dict[str, dict] = {}
    offset = 0
    while True:
        data = request_with_retry("GET", API, params={**params, "offset": offset}).json()
        for rec in data.get("results", []):
            item = normalise(rec)
            if item:
                found[item["id"]] = item
        offset += 100
        if offset >= min(data.get("total_count", 0), 1000):
            break
    notices = sorted(found.values(), key=lambda n: n["published"], reverse=True)
    write_json(GENERATED / "boamp.json", {
        "source": "BOAMP open data (DILA) — https://boamp-datadila.opendatasoft.com/explore/dataset/boamp/",
        "fetched_at": now_iso(),
        "count": len(notices),
        "notices": notices,
    })
    print(f"BOAMP: {len(notices)} notices")


if __name__ == "__main__":
    main()
