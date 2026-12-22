"""Merge curated data and collected data, score the navies, write site/data.json.

Scoring (0-100):
  threat (manual, 0-5)          weight 25
  budget (computed, 0-5)        weight 20  SIPRI level + 5-year growth + share of GDP,
                                           times the navy's naval_focus coefficient
  programmes (manual 0-5 + market-signal bonus up to 0.5, capped at 5)  weight 25
  accessibility (manual, 0-5)   weight 30
The weights are also exposed on the site, where the reader can change them.
"""
from __future__ import annotations

import itertools
import math
import re
from datetime import date, timedelta

import yaml

from classify import SEGMENTS, classify
from common import DATA, GENERATED, ROOT, now_iso, procedure_key, read_json, write_json

WEIGHTS = {"threat": 25, "budget": 20, "programmes": 25, "accessibility": 30}
SITE = ROOT / "site"
HISTORY = DATA / "history"
SOURCES = ("ted", "fts", "boamp", "doffin")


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


def simple(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def group_procedures(items: list[dict]) -> list[dict]:
    """One procedure publishes several notices (pre-information, call, award, corrigendum),
    sometimes in two journals (a French call appears in the BOAMP and in TED).
    Keep one line per procedure: its latest notice, with every earlier one as history."""
    groups: dict[str, list[dict]] = {}
    for item in items:
        groups.setdefault(procedure_key(item), []).append(item)

    # Same call published in two journals: same country, same title.
    by_title: dict[tuple, str] = {}
    for key in list(groups):
        first = groups[key][0]
        alias = (tuple(first["countries"]), simple(first["title"])[:60])
        if alias in by_title and by_title[alias] != key and len(alias[1]) > 20:
            groups[by_title[alias]].extend(groups.pop(key))
        else:
            by_title.setdefault(alias, key)

    out = []
    for key, notices in groups.items():
        notices = sorted({n["id"]: n for n in notices}.values(), key=lambda n: (n["published"], n["id"]))
        latest = dict(notices[-1])
        latest["key"] = key
        latest["history"] = [{"date": n["published"], "kind": n["kind"], "url": n["url"], "source": n["source"]}
                             for n in notices[:-1]]
        latest["first_seen"] = notices[0]["published"]
        latest["deadline"] = max((n["deadline"] for n in notices if n.get("deadline")), default=None)
        winners: list[str] = []
        for n in notices:
            for w in n.get("winners") or []:
                w = " ".join(w.split())
                if normalise_company(w) not in {normalise_company(x) for x in winners}:
                    winners.append(w)
        latest["winners"] = winners[:6]
        if latest.get("value_eur") is None:
            valued = [n for n in notices if n.get("value_eur") is not None]
            if valued:
                latest["value"], latest["currency"], latest["value_eur"] = (valued[-1]["value"], valued[-1]["currency"],
                                                                            valued[-1]["value_eur"])
        latest["description"] = (latest.get("description") or "")[:300]
        out.append(latest)
    return sorted(out, key=lambda n: n["published"], reverse=True)


def score_navies(navies: list[dict], weights: dict) -> dict[str, float]:
    return {n["code"]: sum(n["scores"][k] / 5 * w for k, w in weights.items()) / sum(weights.values()) * 100
            for n in navies}


def sensitivity(navies: list[dict]) -> dict[str, dict]:
    """Rank every navy under every weighting where each criterion weighs 10 to 40 (step 5, total 100).
    A navy that stays in the top 5 under 80 % of them is robust to the choice of weights."""
    ranked = [n for n in navies if n.get("ranked", True)]
    grid = [dict(zip(WEIGHTS, w, strict=True)) for w in itertools.product(range(10, 45, 5), repeat=4) if sum(w) == 100]
    stats = {n["code"]: {"top5": 0, "best": 99, "worst": 0} for n in ranked}
    for w in grid:
        totals = score_navies(ranked, w)
        order = sorted(totals, key=totals.get, reverse=True)
        for i, code in enumerate(order, 1):
            s = stats[code]
            s["top5"] += i <= 5
            s["best"], s["worst"] = min(s["best"], i), max(s["worst"], i)
    return {c: {"top5_share": round(s["top5"] / len(grid), 2), "best": s["best"], "worst": s["worst"],
                "robust": s["top5"] / len(grid) >= 0.8, "scenarios": len(grid)} for c, s in stats.items()}


def iso_week(d: date) -> str:
    y, w, _ = d.isocalendar()
    return f"{y}-W{w:02d}"


def previous_snapshot(current_week: str) -> dict | None:
    if not HISTORY.exists():
        return None
    older = sorted(p for p in HISTORY.glob("*.json") if p.stem < current_week)
    return read_json(older[-1], None) if older else None


def main() -> None:
    navies = load_yaml("navies.yaml")
    benchmarks = load_yaml("benchmarks.yaml")
    competitors = load_yaml("competitors.yaml")
    watchlist = load_yaml("watchlist.yaml")
    poste = load_yaml("poste.yaml")
    harpoon = load_yaml("harpoon.yaml")
    english = load_yaml("en.yaml") if (DATA / "en.yaml").exists() else {}

    collected = {s: read_json(GENERATED / f"{s}.json", {"notices": []}) for s in SOURCES}
    edf = read_json(GENERATED / "edf.json", {"topics": []})
    budgets = read_json(GENERATED / "budgets.json", {"countries": {}})
    fx = read_json(GENERATED / "fx.json", {})

    raw = [n for s in SOURCES for n in collected[s]["notices"]]
    classes = classify(raw)
    notices = group_procedures(raw)
    for n in notices:
        c = classes.get(n["key"]) or classes.get(procedure_key(n)) or {}
        n["segment"] = c.get("segment", "other")
        n["relevance"] = c.get("relevance", 0)
        n["summary_fr"], n["summary_en"] = c.get("summary_fr", ""), c.get("summary_en", "")
        n["classified_by"] = c.get("by", "règles")

    today = date.today()
    year_ago = (today - timedelta(days=365)).isoformat()

    for navy in navies:
        code = navy["code"]
        recent = [n for n in notices if code in n["countries"] and n["sector"] == "defence"
                  and n["relevance"] >= 2 and n["published"] >= year_ago]
        signal = 0.5 if len(recent) >= 3 else 0.25 if recent else 0.0
        b = budgets["countries"].get(code)
        raw_score, bparts = budget_score(b)
        focus = navy.get("naval_focus", 1.0)
        budget = round(clamp(raw_score * focus), 2) if raw_score is not None else 2.5
        navy["scores"] = {
            "threat": navy["threat"],
            "budget": budget,
            "programmes": clamp(navy["programmes"] + signal),
            "accessibility": navy["accessibility"],
        }
        navy["budget_detail"] = {**bparts, "raw": raw_score, "naval_focus": focus,
                                 **({k: b[k] for k in ("latest_year", "spend_usd", "growth_5y_pct", "share_gdp_pct", "series")} if b else {})}
        navy["market_signal"] = {"bonus": signal, "relevant_notices_12m": len(recent)}
        navy["total"] = round(sum(navy["scores"][k] / 5 * w for k, w in WEIGHTS.items()), 1)

    navies.sort(key=lambda n: n["total"], reverse=True)
    rank = 0
    for navy in navies:
        if navy.get("ranked", True):
            rank += 1
            navy["rank"] = rank
        else:
            navy["rank"] = None
    sens = sensitivity(navies)
    for navy in navies:
        navy["sensitivity"] = sens.get(navy["code"])

    # Week-on-week history: rank movements and procedures that are new since last week.
    week = iso_week(today)
    prev = previous_snapshot(week)
    prev_ranks = {r["code"]: r["rank"] for r in (prev or {}).get("ranking", [])}
    prev_keys = set((prev or {}).get("procedures", []))
    for navy in navies:
        old = prev_ranks.get(navy["code"])
        navy["rank_change"] = (old - navy["rank"]) if (old and navy["rank"]) else None
    week_ago = (today - timedelta(days=7)).isoformat()
    for n in notices:
        n["is_new"] = (n["key"] not in prev_keys) if prev else (n["first_seen"] >= week_ago)
    HISTORY.mkdir(exist_ok=True)
    write_json(HISTORY / f"{week}.json", {
        "week": week, "generated_at": now_iso(),
        "ranking": [{"code": n["code"], "rank": n["rank"], "total": n["total"]} for n in navies if n["rank"]],
        "procedures": sorted(n["key"] for n in notices),
    })

    # Who already wins contracts: match competitor keywords against award winners.
    for comp in competitors:
        keys = [k.lower() for k in comp.get("keywords", [])]
        wins = [n for n in notices if any(k in " ".join(n.get("winners", [])).lower() for k in keys)]
        comp["detected_wins"] = [
            {"title": n["title"], "countries": n["countries"], "published": n["published"], "url": n["url"],
             "value_eur": n["value_eur"], "sector": n["sector"], "summary_fr": n["summary_fr"], "summary_en": n["summary_en"]}
            for n in wins[:8]
        ]

    # Winners league table across defence awards. A contract won by a consortium is split
    # evenly between its members: an approximation, flagged on the site.
    league: dict[str, dict] = {}
    for n in notices:
        if n["sector"] != "defence" or not n.get("winners"):
            continue
        members = {normalise_company(w): w for w in n["winners"]}
        share = (n["value_eur"] or 0) / len(members)
        for key, name in members.items():
            entry = league.setdefault(key, {"name": name, "count": 0, "countries": set(), "value_eur": 0, "shared": False})
            entry["count"] += 1
            entry["countries"].update(n["countries"])
            entry["value_eur"] += share
            entry["shared"] |= len(members) > 1 and bool(n["value_eur"])
    winners = sorted(({**v, "countries": sorted(v["countries"]), "value_eur": round(v["value_eur"])} for v in league.values()),
                     key=lambda v: (v["count"], v["value_eur"]), reverse=True)

    today_s = today.isoformat()
    relevant = [n for n in notices if n["relevance"] >= 1]
    open_notices = [n for n in relevant if n["sector"] != "civil" and n.get("deadline") and n["deadline"] >= today_s]
    open_edf = [t for t in edf["topics"] if t["status"] == "Ouvert"]
    poste["calls"] = [c for c in poste.get("calls", []) if not c.get("draft")]

    payload = {
        "generated_at": now_iso(),
        "week": week,
        "previous_week": (prev or {}).get("week"),
        "weights": WEIGHTS,
        "segments": SEGMENTS,
        "navies": navies,
        "benchmarks": benchmarks,
        "harpoon": harpoon,
        "competitors": competitors,
        "watchlist": watchlist,
        "poste": poste,
        "en": english,
        "notices": notices,
        "edf": edf["topics"],
        "winners": winners[:15],
        "fx": {"date": fx.get("date"), "source": fx.get("source")},
        "sources_status": {
            **{s: {"fetched_at": collected[s].get("fetched_at"), "count": len(collected[s]["notices"]),
                   "skipped": collected[s].get("skipped")} for s in SOURCES},
            "edf": {"fetched_at": edf.get("fetched_at"), "count": len(edf["topics"])},
            "budgets": {"fetched_at": budgets.get("fetched_at"), "count": len(budgets["countries"])},
        },
        "kpis": {
            "procedures": len(notices),
            "relevant": len(relevant),
            "harpoon_fit": sum(n["relevance"] == 3 for n in notices),
            "open_relevant": len(open_notices),
            "new_this_week": sum(n["is_new"] and n["relevance"] >= 1 for n in notices),
            "open_edf": len(open_edf),
            "countries_buying": len({c for n in notices if n["sector"] == "defence" and n["relevance"] >= 2 for c in n["countries"]}),
        },
    }
    SITE.mkdir(exist_ok=True)
    write_json(SITE / "data.json", payload)
    print("Top 5:", ", ".join(f"{n['name']} {n['total']}" for n in navies if n["rank"] and n["rank"] <= 5))


if __name__ == "__main__":
    main()
