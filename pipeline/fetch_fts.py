"""Fetch UK public procurement notices from Find a Tender (FTS).

Why: since Brexit, UK notices are no longer published on TED. Without this source the
radar would miss the Royal Navy, one of the most active buyers of undersea autonomy.

Source: Find a Tender OCDS API (public, no key)
https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages
The API has no search filter, so we page through every release updated since the
last run (watermark stored in the output file) and keep the relevant ones.
"""
from __future__ import annotations

import re
import time
from datetime import datetime, timedelta, timezone

from common import GENERATED, now_iso, read_json, request_with_retry, write_json

API = "https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages"
OUT = GENERATED / "fts.json"
FIRST_RUN_DAYS = 60
MAX_PAGES = 1500
MAX_SECONDS = 30 * 60  # stop cleanly before the CI step timeout; the next run resumes
PAUSE_S = 2.0  # be polite: the API rate-limits bursts

KEYWORDS = re.compile(
    r"underwater (vehicle|drone|system|surveillance)|uncrewed underwater|unmanned underwater|\buuv|\bauv\b|"
    r"autonomous underwater|mine counter.?measure|seabed (warfare|surveillance|security)|"
    r"anti.?submarine|atlantic net|atlantic bastion|undersea (surveillance|infrastructure)|subsea surveillance",
    re.IGNORECASE,
)
DEFENCE = re.compile(r"ministry of defence|defence equipment|de&s|royal navy|dstl|defence science|"
                     r"defence and security accelerator|\bukdi\b|submarine delivery agency|\bmod\b", re.IGNORECASE)
KIND = {"tender": "Appel d'offres", "planning": "Annonce de préinformation", "award": "Marché attribué",
        "contract": "Marché attribué", "tenderUpdate": "Rectificatif", "awardUpdate": "Marché attribué"}
GBP_TO_EUR = 1.17


def cpvs(tender: dict) -> set[str]:
    out = set()
    if (tender.get("classification") or {}).get("id"):
        out.add(tender["classification"]["id"])
    for item in tender.get("items") or []:
        for cls in [item.get("classification") or {}] + (item.get("additionalClassifications") or []):
            if cls.get("id"):
                out.add(cls["id"])
    return out


def normalise(rel: dict) -> dict | None:
    tender = rel.get("tender") or {}
    title = tender.get("title") or ""
    text = f"{title} {(tender.get('description') or '')[:3000]}"
    codes = cpvs(tender)
    if "35512400" not in codes and not KEYWORDS.search(text):
        return None
    buyer = (rel.get("buyer") or {}).get("name") or ""
    value = (tender.get("value") or {}).get("amount")
    currency = (tender.get("value") or {}).get("currency") or "GBP"
    if value is not None and value <= 1:
        value = None
    tags = rel.get("tag") or []
    winners: list[str] = []
    for award in rel.get("awards") or []:
        for supplier in award.get("suppliers") or []:
            if supplier.get("name") and supplier["name"] not in winners:
                winners.append(supplier["name"])
        if value is None and (award.get("value") or {}).get("amount"):
            value = award["value"]["amount"]
            currency = award["value"].get("currency") or currency
    # release ids look like "065740-2025" or "065740-2025-1": the notice page uses the first two parts
    notice_id = "-".join((rel.get("id") or "").split("-")[:2])
    return {
        "id": f"FTS-{rel.get('id')}",
        "title": title.strip(),
        "buyer": buyer.strip(),
        "countries": ["GBR"],
        "published": (rel.get("date") or "")[:10],
        "deadline": ((tender.get("tenderPeriod") or {}).get("endDate") or "")[:10] or None,
        "kind_code": tags[0] if tags else "",
        "kind": KIND.get(tags[0], "Avis") if tags else "Avis",
        "value": value,
        "currency": currency if value is not None else None,
        "value_eur": round(value * GBP_TO_EUR) if value is not None and currency == "GBP" else value,
        "cpv": sorted(codes),
        "sector": "defence" if DEFENCE.search(buyer) else "civil",
        "winners": winners[:6],
        "matched_by": "CPV 35512400 (drones sous-marins)" if "35512400" in codes else "texte (Find a Tender)",
        "url": f"https://www.find-tender.service.gov.uk/Notice/{notice_id}",
        "source": "Find a Tender (UK)",
    }


def main() -> None:
    previous = read_json(OUT, default={"notices": [], "watermark": None})
    start = previous.get("watermark") or (datetime.now(timezone.utc) - timedelta(days=FIRST_RUN_DAYS)).strftime("%Y-%m-%dT%H:%M:%S")
    started_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")

    found = {n["id"]: n for n in previous.get("notices", [])}
    # Resume an interrupted window if the last run stopped half-way.
    if previous.get("resume_url"):
        url, params = previous["resume_url"], None
        started_at = previous.get("window_end") or started_at
    else:
        url, params = API, {"updatedFrom": start, "limit": 100}
    pages = scanned = 0
    t0 = time.monotonic()
    while url and pages < MAX_PAGES and time.monotonic() - t0 < MAX_SECONDS:
        try:
            data = request_with_retry("GET", url, params=params).json()
        except RuntimeError as exc:
            print(f"FTS: stopped early ({exc}); progress saved, next run resumes")
            break
        params = None  # the "next" link already carries every parameter
        pages += 1
        time.sleep(PAUSE_S)
        for rel in data.get("releases", []):
            scanned += 1
            item = normalise(rel)
            if item:
                found[item["id"]] = item
        url = (data.get("links") or {}).get("next")
        if pages % 25 == 0:
            print(f"  … {pages} pages, {scanned} releases, {len(found)} relevant", flush=True)

    complete = url is None
    notices = sorted(found.values(), key=lambda n: n["published"], reverse=True)
    write_json(OUT, {
        "source": "Find a Tender OCDS API — https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages",
        "fetched_at": now_iso(),
        # Only advance the watermark when the whole window was read, so nothing is skipped.
        "watermark": started_at if complete else start,
        "resume_url": None if complete else url,
        "window_end": None if complete else started_at,
        "scanned_last_run": scanned,
        "count": len(notices),
        "notices": notices,
    })
    print(f"FTS: scanned {scanned} releases in {pages} pages, {len(notices)} relevant (complete={complete})")


if __name__ == "__main__":
    main()
