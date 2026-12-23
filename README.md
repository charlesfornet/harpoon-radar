# Harpoon Radar

Où vendre le Harpoon, le petit drone sous-marin consommable d'Arsenals, après la France ? Ce radar suit quinze marines européennes et en classe quatorze sur quatre critères et suit chaque semaine les marchés publics, les appels du Fonds européen de la défense et les budgets militaires.

**Site : https://charlesfornet.github.io/harpoon-radar/** (français et anglais)

## Ce que fait le radar

- **Classement** : chaque marine est notée de 0 à 5 sur l'urgence de la menace, l'argent disponible, les achats de drones en cours et la porte d'entrée pour une start-up française. L'argent part du SIPRI et il est corrigé par un coefficient naval justifié marine par marine. Une analyse de sensibilité teste 231 pondérations et signale les places robustes.
- **Le Harpoon face au marché** : cinq segments de drones sous-marins (grands drones, AUV moyens, petits consommables, planeurs, ROV), avec le nombre de marchés publiés dans chacun, et un face-à-face sourcé avec le Copperhead d'Anduril.
- **Fil des marchés** : avis publiés sur TED (UE), Find a Tender (Royaume-Uni), le BOAMP (France) et Doffin (Norvège, avec une clé d'API). Chaque procédure est classée : type d'engin, pertinence pour le Harpoon de 0 à 3, résumé d'une ligne.
- **Suivi semaine par semaine** : historique dans `data/history/`, montées et descentes du classement, badge « Nouveau », flux RSS (`site/feed.xml`) et alerte Slack facultative.
- **Fiches PDF d'une page** par marine, prêtes pour un rendez-vous.
- **Carte** : câbles sous-marins, câbles électriques, gazoducs et parcs éoliens (EMODnet), bases navales et zones d'essais.

## Comment ça marche

```
pipeline/fetch_ted.py      TED Search API v3 (CPV 35512400 + recherche plein texte)
pipeline/fetch_fts.py      Find a Tender OCDS API (lecture incrémentale, reprise après coupure)
pipeline/fetch_boamp.py    BOAMP open data (DILA)
pipeline/fetch_doffin.py   Doffin API v2 (secret DOFFIN_API_KEY, sinon ignoré proprement)
pipeline/fetch_edf.py      Portail Funding & Tenders (FEDef et EDIP)
pipeline/fetch_budgets.py  SIPRI via Our World in Data
pipeline/common.py         HTTP avec reprises, taux de change BCE (Frankfurter), secteur de l'acheteur
pipeline/classify.py       classement des procédures : cache relu, IA si ANTHROPIC_API_KEY, règles sinon
pipeline/build.py          regroupement des avis, notation, sensibilité, historique -> site/data.json
pipeline/check.py          contrôles qualité (bloquent le déploiement si les données sont cassées)
pipeline/notify.py         flux RSS et alerte Slack (secret SLACK_WEBHOOK_URL)
pipeline/briefs.py         fiches PDF d'une page (WeasyPrint)
data/*.yaml                notes d'analyste, concurrents, financements, Harpoon, page « Le poste », version anglaise
data/classifications.json  classement des procédures, conservé d'une semaine à l'autre
site/                      site statique (HTML, CSS, JavaScript sans dépendance, polices auto-hébergées)
tools/make_map.mjs         génère le fond de carte (site/map.json) à partir de Natural Earth et d'EMODnet
tests/                     tests pytest
```

Une GitHub Action tourne chaque lundi : lint et tests, collecte, classement, notation, contrôles, puis enregistrement des données et redéploiement. Une source en panne n'empêche pas les autres de se mettre à jour. Un push ne fait que reconstruire le site à partir des données déjà collectées.

Secrets facultatifs : `DOFFIN_API_KEY`, `ANTHROPIC_API_KEY` (classement par IA des nouvelles procédures), `SLACK_WEBHOOK_URL`.

Lancer en local :

```
pip install -r requirements-dev.txt
python pipeline/fetch_ted.py && python pipeline/fetch_boamp.py && python pipeline/fetch_edf.py && python pipeline/fetch_budgets.py
python pipeline/build.py && python pipeline/check.py && python pipeline/notify.py && python pipeline/briefs.py
ruff check pipeline tests && pytest
python -m http.server -d site
```

## Limites

Les achats militaires sensibles échappent largement à la publicité : le fil montre la partie visible du marché. Les notes d'urgence, de programmes, d'accessibilité et le coefficient naval sont un jugement d'analyste sourcé, fait pour être contesté.

## Licences

Code sous licence MIT. Polices Jost et Fraunces sous licence SIL OFL. Couches marines : EMODnet Human Activities (Union européenne). Fond de carte : Natural Earth (domaine public).
