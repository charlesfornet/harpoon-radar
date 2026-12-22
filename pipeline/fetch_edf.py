"""Fetch European Defence Fund (EDF) topics related to the naval / underwater domain.

Source: EU Funding & Tenders Portal search API (SEDIA), public key "SEDIA".
https://api.tech.ec.europa.eu/search-api/prod/rest/search
frameworkProgramme 44181033 = European Defence Fund.
"""
from __future__ import annotations

import json
import re
from datetime import date

from common import GENERATED, now_iso, request_with_retry, write_json

API = "https://api.tech.ec.europa.eu/search-api/prod/rest/search"
EDF_PROGRAMME = "44181033"
TERMS = ["underwater", "naval", "maritime", "mine countermeasures", "seabed", "submarine", "unmanned"]
# Only keep topics that clearly touch the underwater / mine-warfare / unmanned-maritime domain.
# Word boundaries matter: a bare "sea", "port" or "ship" would let in corvettes and hull monitoring.
RELEVANT = re.compile(
    r"\buww\b|underwater|subsea|seabed|sub-sea|anti-submarine|\basw\b|mine counter|\bmcm\b|"
    r"unmanned[^.]{0,40}(maritime|naval|underwater)|autonomous[^.]{0,40}(underwater|maritime)|"
    r"uncrewed[^.]{0,40}(maritime|naval|underwater)|harbour protection|naval mine|naval platforms",
    re.IGNORECASE,
)
YEAR = re.compile(r"\b(20\d{2})\b")
STATUS = {"31094501": "À venir", "31094502": "Ouvert", "31094503": "Clos"}


def first(meta: dict, key: str, default=None):
    value = meta.get(key)
    if isinstance(value, list):
        return value[0] if value else default
    return value if value is not None else default


def topic_budget(meta: dict, identifier: str) -> float | None:
    """The budgetOverview blob lists every action of the call; keep the line for this topic."""
    raw = first(meta, "budgetOverview")
    if not raw:
        return None
    try:
        blob = json.loads(raw)
    except json.JSONDecodeError:
        return None
    for actions in blob.get("budgetTopicActionMap", {}).values():
        for action in actions:
            if action.get("action", "").startswith(identifier):
                total = sum(float(v) for v in action.get("budgetYearMap", {}).values() if v)
                return total or None
    return None


def status_for(deadline: str | None, code: str) -> str:
    """The portal keeps stale status codes on old records; the deadline is the reliable signal."""
    if deadline:
        return "Ouvert" if deadline >= date.today().isoformat() else "Clos"
    return STATUS.get(code, "Information")


def search(text: str, pages: int = 4) -> list[dict]:
    out: list[dict] = []
    query = json.dumps({"bool": {"must": [{"terms": {"frameworkProgramme": [EDF_PROGRAMME]}}]}})
    for page in range(1, pages + 1):
        resp = request_with_retry(
            "POST",
            API,
            params={"apiKey": "SEDIA", "text": text, "pageSize": 50, "pageNumber": page},
            files={
                "query": (None, query, "application/json"),
                "languages": (None, '["en"]', "application/json"),
            },
        )
        results = resp.json().get("results", [])
        out.extend(results)
        if len(results) < 50:
            break
    return out


def main() -> None:
    topics: dict[str, dict] = {}
    for term in TERMS:
        for res in search(term):
            meta = res.get("metadata", {})
            identifier = first(meta, "identifier")
            title = first(meta, "title", "")
            if not identifier or not identifier.startswith("EDF-") or "-SPACE-" in identifier or "MCBRN" in identifier:
                continue
            summary = (res.get("summary") or "")[:400]
            if not RELEVANT.search(f"{identifier} {title} {summary}"):
                continue
            deadline = (first(meta, "deadlineDate") or "")[:10] or None
            item = {
                "id": identifier,
                "title": title,
                "call": first(meta, "callIdentifier"),
                "call_title": first(meta, "callTitle"),
                "status": status_for(deadline, first(meta, "status", "")),
                "opening": (first(meta, "startDate") or "")[:10] or None,
                "deadline": deadline,
                "call_budget_eur": topic_budget(meta, identifier),
                "year": int(YEAR.search(identifier).group(1)) if YEAR.search(identifier) else None,
                "url": "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/"
                + identifier,
            }
            previous = topics.get(identifier)
            # Several records per topic exist (updates, cascades); keep the most informative one.
            if previous is None or (item["deadline"] and not previous["deadline"]):
                topics[identifier] = item

    items = sorted(topics.values(), key=lambda t: (t["year"] or 0, t["id"]), reverse=True)
    write_json(GENERATED / "edf.json", {
        "source": "EU Funding & Tenders Portal (SEDIA search API), programme EDF",
        "fetched_at": now_iso(),
        "count": len(items),
        "topics": items,
    })
    print(f"EDF: {len(items)} naval/underwater topics")


if __name__ == "__main__":
    main()
