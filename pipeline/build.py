"""Merge curated data and collected data, score the navies, write site/data.json.

Scoring (0-100):
  threat (manual, 0-5)          weight 25
  budget (computed, 0-5)        weight 20  SIPRI level + 5-year growth + share of GDP
  programmes (manual 0-5 + market-signal bonus up to 0.5, capped at 5)  weight 25
  accessibility (manual, 0-5)   weight 30
The weights are also exposed on the site, where the reader can change them.
"""
from __future__ import annotations

import math
import re
from datetime import date, timedelta

import yaml

from common import DATA, GENERATED, ROOT, now_iso, read_json, write_json

WEIGHTS = {"threat": 25, "budget": 20, "programmes": 25, "accessibility": 30}
SITE = ROOT / "site"


def load_yaml(name: str):
    return yaml.safe_load((DATA / name).read_text(encoding="utf-8"))


def clamp(x: float, lo: float = 0.0, hi: float = 5.0) -> float:
    return max(lo, min(hi, x))


def budget_score(b: dict | None) -> tuple[float | None, dict]:
    """0-5 from three SIPRI signals. Log scale on level so small, fast-growing states still count."""
    if not b:
        return None, {}
    spend_bn = b["spend_usd"] / 1e9
    level = clamp(1 + 2 * math.log10(max(spend_bn, 0.1)))          # 1 bn -> 1, 10 bn -> 3, 100 bn -> 5
    growth = clamp((b["growth_5y_pct"] or 0) / 25)                  # +125 % over 5 years -> 5
    share = clamp(((b["share_gdp_pct"] or 1.5) - 1.0) * 5 / 3)      # 1 % -> 0, 4 % -> 5
    score = round(0.4 * level + 0.4 * growth + 0.2 * share, 2)
    return score, {"level": round(level, 2), "growth": round(growth, 2), "share": round(share, 2)}


LEGAL_TOKENS = {"inc", "ltd", "limited", "sas", "sa", "gmbh", "ag", "ab", "as", "asa", "ehf", "srl", "sl", "slu",
                "lda", "bv", "nv", "oy", "spa", "aps", "plc", "llc", "co", "sp", "z", "o", "oo", "s", "r", "l"}


def normalise_company(name: str) -> str:
    """'ENAMOR Sp. z o. o.' and 'ENAMOR Sp. z o.o.' -> 'enamor'."""
    tokens = re.sub(r"[^a-z0-9]+", " ", name.lower()).split()
    while tokens and tokens[-1] in LEGAL_TOKENS:
        tokens.pop()
    return " ".join(tokens)


def group_procedures(items: list[dict]) -> list[dict]:
    """One procedure publishes several notices (pre-information, tender, award, corrigendum).
    Keep one line per procedure: its latest notice, with the earlier ones as history."""
    grouped: dict[tuple, dict] = {}
    for item in sorted(items, key=lambda n: n["published"]):
        key = (item["buyer"].lower()[:60], item["title"].lower()[:80])
        prev = grouped.get(key)
        if prev:
            item = {**item}
            item["history"] = prev.get("history", []) + [{"date": prev["published"], "kind": prev["kind"], "url": prev["url"]}]
            item["deadline"] = item.get("deadline") or prev.get("deadline")
            item["winners"] = item.get("winners") or prev.get("winners") or []
            if item.get("value_eur") is None:
                item["value"], item["currency"], item["value_eur"] = prev.get("value"), prev.get("currency"), prev.get("value_eur")
        grouped[key] = item
    return sorted(grouped.values(), key=lambda n: n["published"], reverse=True)


def main() -> None:
    navies = load_yaml("navies.yaml")
    competitors = load_yaml("competitors.yaml")
    watchlist = load_yaml("watchlist.yaml")
    poste = load_yaml("poste.yaml")

    ted = read_json(GENERATED / "ted.json", {"notices": []})
    fts = read_json(GENERATED / "fts.json", {"notices": []})
    edf = read_json(GENERATED / "edf.json", {"topics": []})
    budgets = read_json(GENERATED / "budgets.json", {"countries": {}})

    notices = group_procedures(ted["notices"] + fts["notices"])
    year_ago = (date.today() - timedelta(days=365)).isoformat()

    for navy in navies:
        code = navy["code"]
        recent = [n for n in notices if code in n["countries"] and n["sector"] == "defence" and n["published"] >= year_ago]
        signal = 0.5 if len(recent) >= 3 else 0.25 if recent else 0.0
        b = budgets["countries"].get(code)
        bscore, bparts = budget_score(b)
        scores = {
            "threat": navy["threat"],
            "budget": bscore if bscore is not None else 2.5,
            "programmes": clamp(navy["programmes"] + signal),
            "accessibility": navy["accessibility"],
        }
        navy["scores"] = scores
        navy["budget_detail"] = {**bparts, **({k: b[k] for k in ("latest_year", "spend_usd", "growth_5y_pct", "share_gdp_pct", "series")} if b else {})}
        navy["market_signal"] = {"bonus": signal, "defence_notices_12m": len(recent)}
        navy["total"] = round(sum(scores[k] / 5 * w for k, w in WEIGHTS.items()), 1)

    navies.sort(key=lambda n: n["total"], reverse=True)
    rank = 0
    for navy in navies:
        if navy.get("ranked", True):
            rank += 1
            navy["rank"] = rank
        else:
            navy["rank"] = None

    # Who already wins contracts: match competitor keywords against award winners.
    for comp in competitors:
        keys = [k.lower() for k in comp.get("keywords", [])]
        wins = [n for n in notices if any(k in " ".join(n.get("winners", [])).lower() for k in keys)]
        comp["detected_wins"] = [
            {"title": n["title"], "countries": n["countries"], "published": n["published"], "url": n["url"],
             "value_eur": n["value_eur"], "sector": n["sector"]}
            for n in wins[:8]
        ]

    # Winners league table across defence awards
    league: dict[str, dict] = {}
    for n in notices:
        if n["sector"] != "defence":
            continue
        seen_in_notice: set[str] = set()
        for w in n.get("winners", []):
            key = normalise_company(w)
            if key in seen_in_notice:
                continue
            seen_in_notice.add(key)
            entry = league.setdefault(key, {"name": w, "count": 0, "countries": set(), "value_eur": 0})
            entry["count"] += 1
            entry["countries"].update(n["countries"])
            entry["value_eur"] += n["value_eur"] or 0
    winners = sorted(
        ({**v, "countries": sorted(v["countries"])} for v in league.values()),
        key=lambda v: (v["count"], v["value_eur"]), reverse=True,
    )

    today = date.today().isoformat()
    open_notices = [n for n in notices if n["sector"] == "defence" and n.get("deadline") and n["deadline"] >= today]
    open_edf = [t for t in edf["topics"] if t["status"] == "Ouvert"]

    poste["calls"] = [c for c in poste.get("calls", []) if not c.get("draft")]

    payload = {
        "generated_at": now_iso(),
        "weights": WEIGHTS,
        "navies": navies,
        "competitors": competitors,
        "watchlist": watchlist,
        "poste": poste,
        "notices": notices,
        "edf": edf["topics"],
        "winners": winners[:15],
        "sources_status": {
            "ted": {"fetched_at": ted.get("fetched_at"), "count": len(ted["notices"])},
            "fts": {"fetched_at": fts.get("fetched_at"), "count": len(fts["notices"])},
            "edf": {"fetched_at": edf.get("fetched_at"), "count": len(edf["topics"])},
            "budgets": {"fetched_at": budgets.get("fetched_at"), "count": len(budgets["countries"])},
        },
        "kpis": {
            "defence_notices": sum(n["sector"] == "defence" for n in notices),
            "open_defence_notices": len(open_notices),
            "open_edf": len(open_edf),
            "countries_buying": len({c for n in notices if n["sector"] == "defence" for c in n["countries"]}),
        },
    }
    SITE.mkdir(exist_ok=True)
    write_json(SITE / "data.json", payload)
    print("Top 5:", ", ".join(f"{n['name']} {n['total']}" for n in navies if n["rank"] and n["rank"] <= 5))


if __name__ == "__main__":
    main()
