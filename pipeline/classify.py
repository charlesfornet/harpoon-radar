"""Classify each procurement procedure: which kind of vehicle, how relevant to the Harpoon (0-3),
and a one-line summary in French and English.

Three layers, best first:
  1. reviewed entries in data/classifications.json ("by": "relu") are never overwritten;
  2. a language model, when ANTHROPIC_API_KEY is set (one call per new procedure, result cached);
  3. keyword rules otherwise, so the weekly run never depends on a paid API.

Relevance scale, read from Arsenals' point of view:
  3  the buyer wants what the Harpoon is: a small, numerous, expendable underwater vehicle
     (effector, decoy, training target) or a portable AUV for a navy
  2  a navy or defence agency buying or scoping underwater drones (mine warfare, ISR):
     the right customer, an adjacent product
  1  a weak signal: defence ROVs, surface drones, maritime-security buyers, civil AUVs
  0  not relevant (research ROV, explosive shears, pollution vessel, aerial drones...)
"""
from __future__ import annotations

import json
import os
import re

from common import DATA, now_iso, procedure_key, request_with_retry

CACHE = DATA / "classifications.json"
MODEL = os.environ.get("CLASSIFIER_MODEL", "claude-haiku-5-5")

SEGMENTS = {
    "xl": {"fr": "Grands drones (XL-UUV)", "en": "Extra-large UUVs", "short_fr": "Grand drone", "short_en": "XL-UUV"},
    "medium": {"fr": "AUV moyens : guerre des mines, renseignement", "en": "Medium AUVs: mine warfare, ISR", "short_fr": "AUV moyen", "short_en": "Medium AUV"},
    "light": {"fr": "Petits drones consommables : effecteurs, leurres, cibles", "en": "Small expendable drones: effectors, decoys, targets", "short_fr": "Petit consommable", "short_en": "Small expendable"},
    "glider": {"fr": "Planeurs sous-marins", "en": "Underwater gliders", "short_fr": "Planeur", "short_en": "Glider"},
    "rov": {"fr": "ROV filoguidés", "en": "Tethered ROVs", "short_fr": "ROV", "short_en": "ROV"},
    "other": {"fr": "Hors segment", "en": "Outside the segments", "short_fr": "Hors segment", "short_en": "Other"},
}

RULES = [
    ("light", re.compile(r"training target|sonar training|målspel|target (drone|system)|leurre|decoy|effector|"
                         r"loitering|munition|bärbar|man.?portable auv|portable auv|micro.?auv", re.I)),
    ("xl", re.compile(r"xl.?uuv|extra.?large|large.?displacement|ghost shark|orca", re.I)),
    ("glider", re.compile(r"glider|gleiter|seaglider|planeur", re.I)),
    ("medium", re.compile(r"\bauvs?\b|autonomous underwater|autonome[sn]? unterwasser|undervandsdron|"
                          r"véhicules? autonomes? sous-marins?|vehículo autónomo submarino|uuv|uncrewed underwater|"
                          r"unmanned underwater|mine counter.?measure|\bmcm\b|drones? sous-marins?|bezzałogow", re.I)),
    ("rov", re.compile(r"\brovs?\b|remotely operated|fjernstyrt|undervandsrobot|téléopéré|operado remotamente", re.I)),
]
NOISE = re.compile(r"cesoie|shears|plovila za uklanjanje|pollution|bezpilotné lietadl|aerial|luftfahr|"
                   r"tour cnc|transformateur|trinkwasser|kühlungskondensator|sonarwandler|dive propulsion", re.I)


def rules(notice: dict) -> dict:
    text = f"{notice.get('title', '')} {notice.get('description', '')[:600]}"
    segment = next((seg for seg, rx in RULES if rx.search(text)), "other")
    if NOISE.search(text):
        segment = "other"
    sector = notice.get("sector", "civil")
    if segment == "other":
        relevance = 1 if sector == "defence" and re.search(r"usv|drone|unmanned|uncrewed", text, re.I) else 0
    elif segment == "light":
        relevance = 3 if sector == "defence" else 1
    elif segment in ("medium", "xl"):
        relevance = 2 if sector == "defence" else 1
    else:  # rov, glider
        relevance = 1 if sector != "civil" else 0
    who = {"defence": "Défense", "security": "Sécurité maritime", "civil": "Achat civil"}[sector]
    who_en = {"defence": "Defence", "security": "Maritime security", "civil": "Civil buyer"}[sector]
    return {
        "segment": segment,
        "relevance": relevance,
        "summary_fr": f"{who} : {SEGMENTS[segment]['short_fr'].lower()} ({notice.get('kind', 'avis').lower()}).",
        "summary_en": f"{who_en}: {SEGMENTS[segment]['short_en'].lower()}.",
        "by": "règles",
    }


PROMPT = """You classify a public procurement notice for Arsenals, a French start-up building the Harpoon:
a small, low-cost, attritable autonomous underwater vehicle with modular payloads (seeker, warhead, sensors),
for ISR, target acquisition, decoy and strike, built in volume. Its direct rival is Anduril's Copperhead.

Return only JSON with these keys:
"segment": one of "xl" (extra-large UUV), "medium" (mid-size AUV for mine warfare or ISR),
  "light" (small expendable AUV: effector, decoy, training target, man-portable AUV), "glider",
  "rov" (tethered remotely operated vehicle), "other" (not an underwater drone);
"relevance": 0 to 3. 3 = the buyer wants a small, numerous or expendable AUV, or a navy buys portable AUVs;
  2 = a navy or defence agency buys or scopes underwater drones (adjacent product, right customer);
  1 = weak signal (defence ROV, surface drone, maritime-security buyer, civil AUV); 0 = irrelevant;
"summary_fr": one plain French sentence, at most 20 words, saying who buys what;
"summary_en": the same sentence in English.

Notice:
Buyer: {buyer} ({sector})
Country: {countries}
Type: {kind}
Title: {title}
Description: {description}"""


def llm(notice: dict) -> dict | None:
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        return None
    body = {
        "model": MODEL,
        "max_tokens": 300,
        "messages": [{"role": "user", "content": PROMPT.format(
            buyer=notice.get("buyer", ""), sector=notice.get("sector", ""), countries=", ".join(notice.get("countries", [])),
            kind=notice.get("kind", ""), title=notice.get("title", ""), description=notice.get("description", "")[:1500])}],
    }
    headers = {"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"}
    try:
        text = request_with_retry("POST", "https://api.anthropic.com/v1/messages", json=body, headers=headers).json()["content"][0]["text"]
        data = json.loads(text[text.index("{"): text.rindex("}") + 1])
    except Exception as exc:  # a classification must never break the weekly run
        print(f"  classifier fell back to rules ({exc})")
        return None
    if data.get("segment") not in SEGMENTS or data.get("relevance") not in (0, 1, 2, 3):
        return None
    return {k: data[k] for k in ("segment", "relevance", "summary_fr", "summary_en")} | {"by": f"IA ({MODEL})"}


def load_cache() -> dict:
    return json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}


def classify(notices: list[dict]) -> dict[str, dict]:
    """Return {procedure_key: classification}, updating the cache for new procedures."""
    cache = load_cache()
    changed = False
    for notice in notices:
        key = procedure_key(notice)
        current = cache.get(key)
        if current and current.get("by") != "règles":
            continue  # reviewed or model output: keep it
        result = llm(notice) or rules(notice)
        if current != result:
            cache[key] = {**result, "at": now_iso()[:10]}
            changed = True
    if changed:
        CACHE.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return cache
