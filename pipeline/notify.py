"""Publish what changed this week: an RSS feed of relevant procedures, and an optional Slack message.

The RSS feed (site/feed.xml) lets anyone follow the radar in a feed reader or plug it into Slack's
own RSS app. If the SLACK_WEBHOOK_URL secret is set, the weekly run also posts a short summary of
the procedures that are new this week and relevant to the Harpoon (relevance 2 or 3).
"""
from __future__ import annotations

import os
from datetime import UTC, datetime
from email.utils import format_datetime
from xml.sax.saxutils import escape

from common import ROOT, read_json, request_with_retry

SITE = ROOT / "site"
PUBLIC_URL = os.environ.get("PUBLIC_URL", "https://charlesfornet.github.io/harpoon-radar/")
RELEVANCE = {3: "Cœur de cible Harpoon", 2: "Bon client, produit voisin", 1: "Signal faible"}


def rss(data: dict) -> str:
    items = [n for n in data["notices"] if n["relevance"] >= 1][:40]
    parts = []
    for n in items:
        pub = datetime.fromisoformat(n["published"]).replace(tzinfo=UTC)
        title = f"[{', '.join(n['countries'])}] {n['summary_fr'] or n['title']}"
        desc = (f"{RELEVANCE[n['relevance']]} · {n['kind']} · {n['buyer']}"
                + (f" · {round(n['value_eur'] / 1e6, 1)} M€" if n.get("value_eur") else "")
                + f"\n{n['title']}")
        parts.append(
            "<item>"
            f"<title>{escape(title)}</title>"
            f"<link>{escape(n['url'])}</link>"
            f"<guid isPermaLink=\"false\">{escape(n['key'])}</guid>"
            f"<pubDate>{format_datetime(pub)}</pubDate>"
            f"<category>{escape(n['segment'])}</category>"
            f"<description>{escape(desc)}</description>"
            "</item>"
        )
    now = format_datetime(datetime.now(UTC))
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0"><channel>'
        "<title>Harpoon Radar · marchés publics drones sous-marins</title>"
        f"<link>{escape(PUBLIC_URL)}</link>"
        "<description>Appels d'offres et attributions en Europe, classés par pertinence pour le Harpoon.</description>"
        "<language>fr</language>"
        f"<lastBuildDate>{now}</lastBuildDate>"
        + "".join(parts)
        + "</channel></rss>\n"
    )


def slack_text(data: dict) -> str | None:
    fresh = [n for n in data["notices"] if n.get("is_new") and n["relevance"] >= 2]
    if not fresh:
        return None
    lines = [f"*Harpoon Radar, semaine {data['week']}* : {len(fresh)} nouveauté(s) pertinente(s)"]
    for n in fresh[:8]:
        lines.append(f"• {'★ ' if n['relevance'] == 3 else ''}<{n['url']}|{n['summary_fr'] or n['title']}> ({', '.join(n['countries'])})")
    moves = [n for n in data["navies"] if n.get("rank_change")]
    if moves:
        lines.append("Classement : " + ", ".join(f"{n['name']} {'↑' if n['rank_change'] > 0 else '↓'}{abs(n['rank_change'])}" for n in moves))
    lines.append(f"<{PUBLIC_URL}|Ouvrir le radar>")
    return "\n".join(lines)


def main() -> None:
    data = read_json(SITE / "data.json", None)
    if not data:
        raise SystemExit("site/data.json is missing: run build.py first")
    (SITE / "feed.xml").write_text(rss(data), encoding="utf-8")
    print("RSS: site/feed.xml written")
    hook = os.environ.get("SLACK_WEBHOOK_URL")
    text = slack_text(data)
    if hook and text:
        request_with_retry("POST", hook, json={"text": text})
        print("Slack: summary posted")
    else:
        print("Slack: nothing to post" if hook else "Slack: no SLACK_WEBHOOK_URL, skipped")


if __name__ == "__main__":
    main()
