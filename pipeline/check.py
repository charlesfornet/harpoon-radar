"""Quality gate run after every build. Fails the workflow (and so the deploy) on broken data,
so a bad week never replaces a good site."""
from __future__ import annotations

import sys

from common import ROOT, read_json

errors: list[str] = []
data = read_json(ROOT / "site" / "data.json")
if not data:
    sys.exit("site/data.json missing")

navies = data["navies"]
if len(navies) < 10:
    errors.append(f"only {len(navies)} navies")
for n in navies:
    for key, value in n["scores"].items():
        if not 0 <= value <= 5:
            errors.append(f"{n['code']} {key}={value} out of range")
    if not n.get("sources"):
        errors.append(f"{n['code']} has no source")
    for src in n.get("sources", []):
        if not (src["url"].startswith("https://") or src["url"].startswith("#")):
            errors.append(f"{n['code']} bad source url {src['url']}")
for c in data["competitors"]:
    if not c.get("sources"):
        errors.append(f"{c['name']} has no source")

if len(data["notices"]) < 20:
    errors.append(f"only {len(data['notices'])} notices: a collector probably failed")
if not data["sources_status"]["budgets"]["count"]:
    errors.append("no budget data")

# The repository is public: the call notes must never name a person.
for call in data["poste"]["calls"]:
    who = call["who"]
    if any(word[:1].isupper() and word.isalpha() and word not in {"Directeur", "Responsable", "Interlocuteur", "OTAN"} for word in who.split()[:1]):
        errors.append(f"call author looks like a name: {who}")

if errors:
    print("Quality check failed:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"Quality check passed: {len(navies)} navies, {len(data['notices'])} notices, {len(data['edf'])} EDF topics")
