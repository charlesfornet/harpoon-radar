"""One-page PDF brief per ranked navy, ready to print before a meeting: site/briefs/<CODE>.pdf.

Built from site/data.json with WeasyPrint, so the brief always matches what the site shows.
"""
from __future__ import annotations

from datetime import date
from html import escape

from common import ROOT, read_json

SITE = ROOT / "site"
OUT = SITE / "briefs"
CRITERIA = {"threat": "Besoin urgent", "budget": "Argent disponible", "programmes": "Achète déjà des drones",
            "accessibility": "Porte ouverte"}
RELEVANCE = {3: "●●●", 2: "●●○", 1: "●○○", 0: "○○○"}

CSS = """
@font-face { font-family: Jost; src: url(%(fonts)s/Jost_500Medium.woff2); font-weight: 500; }
@font-face { font-family: Jost; src: url(%(fonts)s/Jost_600SemiBold.woff2); font-weight: 600; }
@font-face { font-family: Fraunces; src: url(%(fonts)s/Fraunces_400Regular.woff2); font-weight: 400; }
@font-face { font-family: Fraunces; src: url(%(fonts)s/Fraunces_600SemiBold.woff2); font-weight: 600; }
@page { size: A4; margin: 14mm 15mm 13mm; @bottom-left { content: "Harpoon Radar · Charles Fornet · données publiques";
  font: 7.5pt Jost; color: #666; } @bottom-right { content: "%(today)s"; font: 7.5pt Jost; color: #666; } }
body { font: 9.4pt/1.42 Fraunces, Georgia, serif; color: #15163a; margin: 0; }
h1, h2, .k, th, .score, .tag { font-family: Jost, sans-serif; }
.top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2pt solid #131459; padding-bottom: 6pt; }
.tag { text-transform: uppercase; letter-spacing: .14em; font-size: 7pt; color: #b0532c; }
h1 { font-size: 24pt; text-transform: uppercase; margin: 2pt 0 0; line-height: 1; }
.score { text-align: right; font-size: 26pt; font-weight: 600; line-height: 1; }
.score small { display: block; font: 8pt Fraunces; color: #555; margin-top: 3pt; }
.headline { font-size: 12.5pt; margin: 9pt 0 5pt; }
p { margin: 0 0 6pt; }
.grid { display: flex; gap: 14pt; }
.grid > div { flex: 1; }
h2 { font-size: 8pt; text-transform: uppercase; letter-spacing: .12em; margin: 10pt 0 4pt; color: #131459;
  border-bottom: .6pt solid #999; padding-bottom: 2pt; }
.door { border: .8pt solid #131459; padding: 6pt 8pt; margin: 6pt 0; }
.door .k { display: block; font-size: 7pt; text-transform: uppercase; letter-spacing: .14em; color: #b0532c; }
table { width: 100%%; border-collapse: collapse; font-size: 8.4pt; }
td, th { padding: 3pt 4pt 3pt 0; border-bottom: .4pt solid #ccc; vertical-align: top; text-align: left; }
th { font-size: 7pt; text-transform: uppercase; letter-spacing: .1em; color: #555; font-weight: 500; }
.k { font-weight: 500; }
.v { white-space: nowrap; font-family: Jost; text-align: right; }
.hint { color: #555; font-size: 8pt; }
.note { color: #555; font-size: 8pt; }
ul { margin: 0; padding-left: 11pt; }
li { margin-bottom: 2pt; }
.src { font-size: 7.6pt; color: #444; }
.rel { font-family: Jost; color: #b0532c; white-space: nowrap; }
"""


def fmt_eur(v: float | None) -> str:
    if not v:
        return ""
    return f"{v / 1e6:.1f} M€".replace(".", ",") if v >= 1e6 else f"{round(v / 1e3)} k€"


def brief_html(navy: dict, data: dict) -> str:
    code = navy["code"]
    notices = [n for n in data["notices"] if code in n["countries"] and n["relevance"] >= 1][:6]
    present = [c["name"] for c in data["competitors"] if any(code in w["countries"] for w in c.get("detected_wins", []))]
    b, s = navy.get("budget_detail", {}), navy.get("sensitivity") or {}
    hints = {
        "budget": (f"{b['spend_usd'] / 1e9:.1f} Md$ en {b['latest_year']}, ".replace(".", ",") if b.get("spend_usd") else "")
        + f"coefficient naval ×{str(b.get('naval_focus', 1)).replace('.', ',')}. {navy.get('naval_focus_why', '')}",
        "programmes": f"{navy['market_signal']['relevant_notices_12m']} marché(s) pertinent(s) publié(s) sur 12 mois.",
    }
    rows = "".join(
        f"<tr><td class='k'>{label}</td><td class='v'>{str(navy['scores'][k]).replace('.', ',')} / 5</td>"
        f"<td class='hint'>{escape(hints.get(k, ''))}</td></tr>" for k, label in CRITERIA.items())
    feed = "".join(
        f"<tr><td>{n['published'][:7]}</td><td class='rel'>{RELEVANCE[n['relevance']]}</td>"
        f"<td>{escape(n['summary_fr'] or n['title'])}<br><span class='hint'>{escape(n['buyer'])} · {escape(n['kind'])}"
        f"{' · ' + escape(', '.join(n['winners'][:2])) if n.get('winners') else ''}</span></td><td class='v'>{fmt_eur(n.get('value_eur'))}</td></tr>"
        for n in notices) or "<tr><td colspan='4' class='hint'>Aucun marché publié pertinent dans les sources suivies.</td></tr>"
    robust = (f"Dans le top 5 sous {round(s['top5_share'] * 100)} % des {s['scenarios']} pondérations testées "
              f"(rang {s['best']} à {s['worst']}).") if s else ""
    sources = "".join(f"<li>{escape(x['label'])} : {escape(x['url'])}</li>" for x in navy.get("sources", []) if x["url"].startswith("http"))
    return f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>{CSS % {'fonts': (SITE / 'fonts').as_uri(), 'today': date.today().strftime('%d/%m/%Y')}}</style></head><body>
<div class="top"><div><span class="tag">Harpoon Radar · fiche marine · {escape(navy['zone'])}</span><h1>{escape(navy['name'])}</h1></div>
<div class="score">{round(navy['total'])}<small>{navy['rank']}{'er' if navy['rank'] == 1 else 'e'} sur {sum(1 for n in data['navies'] if n['rank'])} · score sur 100</small></div></div>
<p class="headline">{escape(navy['headline'])}</p>
<div class="grid"><div>
<p>{escape(navy['why'].strip())}</p>
<div class="door"><span class="k">Par où entrer</span>{escape(navy['angle'])}</div>
<h2>Concurrents déjà vus sur ce marché</h2><p>{escape(', '.join(present)) or 'Aucun dans les marchés publiés suivis.'}</p>
</div><div>
<h2>Notation</h2><table>{rows}</table>
<p class="note">{escape(robust)}</p>
</div></div>
<h2>Marchés publiés pertinents (●●● cœur de cible Harpoon)</h2>
<table><tr><th>Date</th><th>Pert.</th><th>Objet et acheteur</th><th class="v">Montant</th></tr>{feed}</table>
<h2>Sources</h2><ul class="src">{sources}</ul>
</body></html>"""


def main() -> None:
    from weasyprint import HTML  # imported here so the rest of the pipeline does not need it

    data = read_json(SITE / "data.json", None)
    if not data:
        raise SystemExit("site/data.json is missing: run build.py first")
    OUT.mkdir(exist_ok=True)
    ranked = [n for n in data["navies"] if n.get("rank")]
    for navy in ranked:
        doc = HTML(string=brief_html(navy, data), base_url=str(SITE)).render()
        if len(doc.pages) > 1:
            print(f"  warning: {navy['code']} brief runs to {len(doc.pages)} pages")
        doc.write_pdf(OUT / f"{navy['code']}.pdf")
    print(f"Briefs: {len(ranked)} PDF in site/briefs/")


if __name__ == "__main__":
    main()
