"""Quality gate run after every build. Fails the workflow (and so the deploy) on broken data,
so a bad week never replaces a good site."""
from __future__ import annotations

import re
import sys

from common import ROOT, read_json

# Capitalised words allowed in the public call notes: roles, organisations, acronyms.
# Anything else capitalised looks like a person's name, and the repository is public.
ALLOWED_CAPS = {"Directeur", "Directrice", "Responsable", "Chef", "Cheffe", "Ancien", "Ancienne", "Fondateur",
                "Fondatrice", "Officier", "Ingénieur", "Ingénieure", "Interlocuteur", "OTAN", "NATO", "DGA", "AID",
                "Marine", "Sales", "Head", "Director", "Chief", "Officer", "Founder", "Former"}


def person_like_words(text: str) -> list[str]:
    words = re.findall(r"[A-Za-zÀ-ÿ'-]+", text)
    return [w for w in words if w[:1].isupper() and w not in ALLOWED_CAPS]


def check(data: dict) -> list[str]:
    errors: list[str] = []
    navies = data["navies"]
    ranked = [n for n in navies if n.get("rank")]
    if len(ranked) != 14:
        errors.append(f"{len(ranked)} ranked navies, expected 14")
    for n in navies:
        for key, value in n["scores"].items():
            if not 0 <= value <= 5:
                errors.append(f"{n['code']} {key}={value} out of range")
        if not 0.5 <= n.get("naval_focus", 1) <= 1.3:
            errors.append(f"{n['code']} naval_focus out of range")
        if not n.get("sources"):
            errors.append(f"{n['code']} has no source")
        for src in n.get("sources", []):
            if not (src["url"].startswith("https://") or src["url"].startswith("#")):
                errors.append(f"{n['code']} bad source url {src['url']}")
    for c in data["competitors"]:
        if not c.get("sources"):
            errors.append(f"{c['name']} has no source")
    if len(data["notices"]) < 20:
        errors.append(f"only {len(data['notices'])} procedures: a collector probably failed")
    for n in data["notices"]:
        if n.get("relevance") not in (0, 1, 2, 3):
            errors.append(f"{n['id']} has no relevance")
    if not data["sources_status"]["budgets"]["count"]:
        errors.append("no budget data")
    for lang in ("poste",):
        calls = data[lang]["calls"] + (data.get("en", {}).get("poste", {}).get("calls", []))
        for call in calls:
            suspicious = person_like_words(call["who"])
            if suspicious:
                errors.append(f"call author may contain a name: {call['who']} ({', '.join(suspicious)})")
    return errors


def main() -> None:
    data = read_json(ROOT / "site" / "data.json")
    if not data:
        sys.exit("site/data.json missing")
    errors = check(data)
    if errors:
        print("Quality check failed:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"Quality check passed: {len(data['navies'])} navies, {len(data['notices'])} procedures, {len(data['edf'])} EDF topics")


if __name__ == "__main__":
    main()
