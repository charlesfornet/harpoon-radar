"""Fetch military expenditure (SIPRI) via Our World in Data.

Source: SIPRI Military Expenditure Database, redistributed by Our World in Data
https://ourworldindata.org/grapher/military-spending-sipri
Values are constant US$ (OWID series). Shares of GDP come from the companion grapher.
"""
from __future__ import annotations

import csv
import io

from common import GENERATED, now_iso, read_json, request_with_retry, write_json

SPEND_URL = "https://ourworldindata.org/grapher/military-spending-sipri.csv?v=1&csvType=full&useColumnShortNames=true"
GDP_URL = "https://ourworldindata.org/grapher/military-expenditure-share-gdp-sipri.csv?v=1&csvType=full&useColumnShortNames=true"

# ISO3 codes of the countries we track (must match data/navies.yaml)
TRACKED = ["FRA", "GBR", "DEU", "POL", "NLD", "ITA", "GRC", "ROU", "UKR", "NOR", "SWE", "FIN", "DNK",
           "EST", "LVA", "LTU", "JPN", "KOR", "AUS", "SGP", "BEL", "ESP", "PRT", "TUR"]


def load(url: str) -> dict[str, dict[int, float]]:
    text = request_with_retry("GET", url).text
    reader = csv.DictReader(io.StringIO(text))
    value_col = [c for c in reader.fieldnames if c not in ("entity", "code", "year", "Entity", "Code", "Year")][0]
    out: dict[str, dict[int, float]] = {}
    for row in reader:
        code = row.get("code") or row.get("Code")
        if code not in TRACKED:
            continue
        try:
            out.setdefault(code, {})[int(row.get("year") or row.get("Year"))] = float(row[value_col])
        except (TypeError, ValueError):
            continue
    return out


def main() -> None:
    spend = load(SPEND_URL)
    try:
        gdp = load(GDP_URL)
    except RuntimeError:
        gdp = {}
    countries = {}
    for code in TRACKED:
        series = spend.get(code, {})
        if not series:
            continue
        last = max(series)
        base = last - 5
        growth = None
        if base in series and series[base]:
            growth = round((series[last] / series[base] - 1) * 100, 1)
        countries[code] = {
            "latest_year": last,
            "spend_usd": series[last],
            "growth_5y_pct": growth,
            "share_gdp_pct": round(gdp.get(code, {}).get(last), 2) if gdp.get(code, {}).get(last) else None,
            "series": {str(y): round(v) for y, v in sorted(series.items()) if y >= 2015},
        }
    if not countries:  # keep last good file rather than overwrite with nothing
        previous = read_json(GENERATED / "budgets.json")
        if previous:
            print("Budgets: source empty, keeping previous file")
            return
    write_json(GENERATED / "budgets.json", {
        "source": "SIPRI Military Expenditure Database via Our World in Data",
        "fetched_at": now_iso(),
        "countries": countries,
    })
    print(f"Budgets: {len(countries)} countries")


if __name__ == "__main__":
    main()
