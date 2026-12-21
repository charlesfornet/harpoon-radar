# Harpoon Radar

Où vendre un drone sous-marin européen en premier ? Ce radar note quinze marines sur quatre critères et suit, chaque semaine, les marchés publics, les appels du Fonds européen de la défense et les budgets militaires.

**Site : https://charlesfornet.github.io/harpoon-radar/**

## Ce que fait le radar

- **Classement** : chaque marine est notée de 0 à 5 sur l'urgence de la menace sous-marine, le budget, les programmes de drones et l'accessibilité pour une start-up française. Les poids sont réglables sur le site.
- **Fil des marchés** : avis publiés sur TED (UE) et Find a Tender (Royaume-Uni) pour les drones sous-marins, avec les attributaires quand le marché est attribué.
- **Financements** : sujets navals et sous-marins du Fonds européen de la défense et de l'EDIP, et vecteurs d'achat à suivre (NSPA, SAFE, TFX-Baltic…).
- **Concurrents** : qui remporte réellement les marchés, et ce que font les acteurs à surveiller.

## Comment ça marche

```
pipeline/fetch_ted.py      TED Search API v3 (CPV 35512400 + recherche plein texte)
pipeline/fetch_fts.py      Find a Tender OCDS API (lecture incrémentale)
pipeline/fetch_edf.py      Portail Funding & Tenders (programme FEDef)
pipeline/fetch_budgets.py  SIPRI via Our World in Data
pipeline/build.py          notation + fusion -> site/data.json
pipeline/check.py          contrôles qualité (bloque le déploiement si les données sont cassées)
data/*.yaml                notes d'analyste, concurrents, vecteurs de financement, page « Le poste »
site/                      site statique (HTML, CSS, JavaScript sans dépendance)
tools/make_map.mjs         génère une fois le fond de carte (site/map.json) à partir de Natural Earth
```

Une GitHub Action tourne chaque lundi : elle collecte, recalcule, enregistre les données et redéploie le site. Une source en panne n'empêche pas les autres de se mettre à jour.

Lancer en local :

```
pip install -r requirements.txt
python pipeline/fetch_ted.py && python pipeline/fetch_edf.py && python pipeline/fetch_budgets.py && python pipeline/fetch_fts.py
python pipeline/build.py && python pipeline/check.py
python -m http.server -d site
```

## Limites

Les achats militaires sensibles échappent largement à la publicité européenne : le fil montre la partie visible du marché. Les notes d'urgence, de programmes et d'accessibilité sont un jugement d'analyste sourcé, fait pour être contesté.
