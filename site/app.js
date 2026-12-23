"use strict";

/* ---------- Language ---------- */
const UI = {
  fr: {
    skip: "Aller aux cibles", byline: "par Charles Fornet", loading: "Chargement…",
    nav_targets: "Les cibles", nav_week: "Cette semaine", nav_harpoon: "Le Harpoon", nav_markets: "Les marchés",
    nav_comp: "Les concurrents", nav_money: "L'argent", nav_job: "Le poste",
    h1a: "Où vendre le Harpoon", h1b: "après la France",
    lede: "Mes cinq marines prioritaires pour un petit drone sous-marin consommable, choisies parmi quinze marines européennes. Cliquez sur un pays, sur la liste ou sur la carte, pour voir pourquoi il est là et par quelle porte entrer.",
    custom_note: "Classement recalculé avec vos priorités.", back_mine: "Revenir au mien",
    map_title: "Carte de l'Europe : les cinq marines prioritaires sont numérotées",
    map_caption: "Numérotées : mes cinq cibles. Points : les autres marines suivies.",
    layers: "Afficher sur la carte", map_attrib: "Câbles, gazoducs et parcs éoliens : EMODnet Human Activities (Union européenne). Couverture inégale selon les pays.", layer_telecom: "Câbles télécom", layer_power: "Câbles électriques",
    layer_pipelines: "Gazoducs et oléoducs", layer_wind: "Parcs éoliens en mer", layer_bases: "Bases navales et zones d'essais",
    h_navies: "Les quinze marines",
    navies_lede: "Chaque marine est notée sur quatre questions. Le score sur 100 en fait la moyenne pondérée : la porte d'entrée compte pour 30 %, le besoin et les achats en cours pour 25 % chacun, l'argent pour 20 %. Cliquez sur une ligne pour ouvrir la fiche.",
    tune: "Tester avec d'autres priorités", tune_lede: "Si vous pondérez autrement les quatre questions, le classement, la carte et la liste se recalculent.",
    back_priorities: "Revenir à mes priorités",
    bench_h: "Repères hors Europe", bench_lede: "Hors classement : trois marines lointaines qui servent d'arguments face aux marines européennes.",
    h_week: "Cette semaine", week_lede: "Trois actions tirées automatiquement des données du lundi.",
    h_harpoon: "Le Harpoon face au marché",
    seg_h: "Cinq segments de drones sous-marins", seg_lede: "Le Harpoon joue dans les petits engins consommables. Les chiffres comptent les marchés publiés depuis deux ans dans chaque segment, classés par type d'engin.",
    seg_count: (n, v) => `${n} marché(s) publié(s)${v ? `, ${v} connus` : ""}`, seg_here: "Le segment du Harpoon",
    who_there: "Qui y est", for_harpoon: "Pour le Harpoon",
    faceoff_h: "Face-à-face avec le Copperhead d'Anduril", col_criterion: "", col_harpoon: "Harpoon (Arsenals)", col_copperhead: "Copperhead (Anduril)",
    h_markets: "Les marchés publiés",
    markets_lede: "Les marchés de drones sous-marins publiés en Europe depuis deux ans (TED, Find a Tender, BOAMP), avec le gagnant quand le marché est attribué. Chaque procédure est classée : type d'engin et pertinence pour le Harpoon, de 0 à 3.",
    f_relevance: "Pertinence", f_rel3: "Cœur de cible (3)", f_rel2: "Bons clients (2 et 3)", f_rel1: "Tous les signaux (1 à 3)", f_rel0: "Tout, même hors sujet",
    f_segment: "Engin", f_all: "Tous", f_country: "Pays", f_search: "Rechercher", f_search_ph: "AUV, ROV, mines, FMV…",
    th_date: "Date", th_country: "Pays", th_object: "Objet et acheteur", th_rel: "Pertinence", th_stage: "Étape", th_amount: "Montant", th_winner: "Gagnant",
    rel_label: ["Hors sujet", "Signal faible", "Bon client, produit voisin", "Cœur de cible Harpoon"],
    new: "Nouveau", civil: "civil", security: "sécurité", not_published: "non publié", notices: (n) => `${n} avis`,
    reply_before: (d) => `réponse avant le ${d}`,
    no_rows: "Aucun marché ne correspond. Élargissez la pertinence ou videz la recherche.",
    shown: (a, b) => `${a} procédure(s) affichée(s) sur ${b}.`, more: (n) => `Afficher ${n} de plus`,
    rss: "Suivre ce fil en RSS", classified: (by) => `classé par ${by}`,
    edf_h: "Appels européens : Fonds européen de la défense et EDIP",
    edf_lede: "Sujets navals et sous-marins. Le montant est celui de l'appel entier, partagé entre ses sujets.",
    open: "Ouvert", until: "jusqu'au ", closed_on: "clos le ", call: "appel : ",
    h_comp: "Les concurrents",
    comp_lede: "À gauche, qui remporte réellement les marchés militaires du fil. À droite, les acteurs que je surveille et ce que leurs succès apprennent.",
    winners_h: "Gagnants des marchés militaires", th_company: "Entreprise", th_contracts: "Marchés", th_value: "Montant",
    shared_note: "≈ : marché remporté à plusieurs, montant partagé à parts égales entre les co-titulaires.",
    comp_groups: { direct: "Concurrents directs", adjacent: "Voisins, partenaires possibles", fournisseur: "Fournisseurs de briques" },
    present: "Présent", seen_in: (n, m, c) => `Vu dans les marchés : ${n} remporté(s)${m ? `, dont ${m} militaire(s)` : ""} (${c}).`,
    h_money: "Par où l'argent arrive",
    money_lede: "Un bon produit ne suffit pas : il faut savoir par quel contrat et quel financement la commande arrive. Les canaux que je suivrais en priorité.",
    source: "Source",
    h_job: "Le poste", calls_h1: "Ce que mon premier appel m'a appris", calls_hn: "Ce que mes appels m'ont appris",
    in_radar: "Dans ce radar : ", plan_h: "Mes 90 premiers jours", me_h: "Ce que j'apporte",
    h_method: "Méthode et limites", method_h1: "Comment les notes sont faites",
    method_p1: "Le besoin, les achats en cours et la porte d'entrée sont des notes d'analyste, justifiées et sourcées dans chaque fiche. L'argent est calculé chaque semaine à partir du SIPRI (niveau de dépense, croissance sur cinq ans, part du PIB), puis corrigé par un coefficient naval : le SIPRI donne la dépense militaire totale, pas celle de la marine. Une marine qui publie dans l'année des marchés pertinents pour le Harpoon (pertinence 2 ou 3) gagne jusqu'à un demi-point sur ses achats en cours.",
    method_h2: "Comment les marchés sont classés",
    method_p2: "Chaque procédure reçoit un type d'engin, une pertinence de 0 à 3 et un résumé d'une ligne. Le premier classement a été fait par une IA (Claude) et est conservé tel quel. Les nouvelles procédures sont classées par une IA si une clé d'API est configurée, sinon par des règles de mots-clés.",
    method_h3: "Sources mises à jour chaque lundi",
    method_h4: "Ce que ce radar ne voit pas",
    limits: [
      "La plupart des achats militaires sensibles échappent à la publicité (marchés classifiés, accords d'État à État). Le fil montre la partie visible du marché, pas tout le marché.",
      "Les notes d'analyste et le coefficient naval sont mon jugement à partir de sources ouvertes, faits pour être contestés.",
      "Les montants en devises sont convertis en euros au taux de la BCE du jour de la collecte.",
      "La Norvège nationale (Doffin) demande une clé d'API gratuite, à ajouter.",
    ],
    robust_test: "Le classement change-t-il si l'on pondère autrement ?",
    sources_fx: (d) => `Taux de change BCE (via Frankfurter) du ${d}`,
    src_labels: { ted: "Appels d'offres de l'UE (TED)", fts: "Appels d'offres britanniques (Find a Tender)", boamp: "Appels d'offres français (BOAMP)", doffin: "Appels d'offres norvégiens (Doffin)", edf: "Fonds européen de la défense et EDIP", budgets: "Dépenses militaires (SIPRI, via Our World in Data)" },
    src_line: (n, d) => `${n} éléments, collectés le ${d}`, src_none: "pas encore collecté", src_skipped: "en attente d'une clé d'API",
    footer: "Construit par Charles Fornet à partir de données publiques. Code et données : ",
    data_of: (d) => `Données du ${d}`, load_error: "Les données n'ont pas pu être chargées. Rechargez la page.",
    on100: "sur 100", rank_of: (r, n) => `${r === 1 ? "1er" : r + "e"} sur ${n}, score sur 100`, unranked: "hors classement",
    door: "Par où entrer", brief: "Fiche d'une page (PDF)",
    robust_yes: (p, a, b) => `Robuste : dans le top 5 sous ${p} % des pondérations testées (rang ${a} à ${b}).`,
    robust_no: (p, a, b) => `Fragile : dans le top 5 sous ${p} % seulement des pondérations testées (rang ${a} à ${b}).`,
    robust_tag: "robuste",
    moved: (d) => (d > 0 ? `↑ ${d} depuis la semaine dernière` : `↓ ${-d} depuis la semaine dernière`),
    budget_hint: (b) => `${b.spend} Md$ en ${b.year}${b.growth}${b.share}. Coefficient naval ×${b.focus} : ${b.why}`,
    growth: (v) => `, ${v > 0 ? "+" : ""}${nf1().format(v)} % en cinq ans`, share: (v) => `, ${v} % du PIB`, no_budget: "Données SIPRI indisponibles.",
    prog_hint: (n) => (n ? `${n} marché(s) militaire(s) pertinent(s) pour le Harpoon publié(s) sur 12 mois.` : "Aucun marché militaire pertinent publié sur 12 mois dans les sources suivies."),
    spark: (a, b, x, y) => `Dépense militaire ${a}–${b} : de ${x} à ${y} Md$ (SIPRI, dollars constants)`,
    act_new: (n) => `Lire ${n > 1 ? `les ${n} nouveautés` : "la nouveauté"} de la semaine, en commençant par`,
    act_open: "Répondre ou se positionner :", act_learn: "Comprendre le dernier marché proche du Harpoon :", won_by: (w) => `, remporté par ${w}`,
    act_learn_q: "Qui l'a perdu, et quel est le prochain lot ?",
    act_edf: "Chercher un consortium pour l'appel européen", open_until: (d) => `Ouvert jusqu'au ${d}.`,
    act_top: (n) => `Avancer sur le compte prioritaire, ${n}.`, act_top_s: (s) => `Premier du classement avec ${s} points sur 100.`,
    rank_th: "Rang", navy_th: "Marine", score_th: "Score",
    criteria: {
      threat: ["Besoin urgent", "La menace sous-marine est-elle là maintenant ? Mines, sabotage de câbles, sous-marins adverses."],
      budget: ["Argent disponible", "Calculé chaque semaine avec le SIPRI, corrigé par le poids de la marine dans l'effort de défense."],
      programmes: ["Achète déjà des drones", "Programmes de drones sous-marins en cours ou annoncés, et marchés pertinents publiés dans l'année."],
      accessibility: ["Porte ouverte", "Une start-up française peut-elle y vendre, ou un champion national verrouille-t-il le marché ?"],
    },
    of5: (v) => `${v} sur 5`,
  },
  en: {
    skip: "Skip to targets", byline: "by Charles Fornet", loading: "Loading…",
    nav_targets: "Targets", nav_week: "This week", nav_harpoon: "The Harpoon", nav_markets: "Tenders",
    nav_comp: "Competitors", nav_money: "Money", nav_job: "The role",
    h1a: "Where to sell the Harpoon", h1b: "after France",
    lede: "My five priority navies for a small, expendable underwater drone, chosen among fifteen European navies. Click a country, in the list or on the map, to see why it is there and which door to knock on.",
    custom_note: "Ranking recalculated with your priorities.", back_mine: "Back to mine",
    map_title: "Map of Europe: the five priority navies are numbered",
    map_caption: "Numbered: my five targets. Dots: the other navies tracked.",
    layers: "Show on the map", map_attrib: "Cables, pipelines and wind farms: EMODnet Human Activities (European Union). Coverage varies by country.", layer_telecom: "Telecom cables", layer_power: "Power cables",
    layer_pipelines: "Gas and oil pipelines", layer_wind: "Offshore wind farms", layer_bases: "Naval bases and test ranges",
    h_navies: "The fifteen navies",
    navies_lede: "Each navy is scored on four questions. The score out of 100 is their weighted average: the open door counts for 30%, the need and current buying for 25% each, the money for 20%. Click a row to open the profile.",
    tune: "Try other priorities", tune_lede: "Weight the four questions differently and the ranking, the map and the list update.",
    back_priorities: "Back to my priorities",
    bench_h: "Benchmarks outside Europe", bench_lede: "Not ranked: three distant navies that make the case to European ones.",
    h_week: "This week", week_lede: "Three actions drawn automatically from Monday's data.",
    h_harpoon: "The Harpoon in its market",
    seg_h: "Five segments of underwater drones", seg_lede: "The Harpoon plays in small expendable vehicles. Counts are the tenders published over two years in each segment, classified by vehicle type.",
    seg_count: (n, v) => `${n} tender(s) published${v ? `, ${v} disclosed` : ""}`, seg_here: "The Harpoon's segment",
    who_there: "Who is there", for_harpoon: "For the Harpoon",
    faceoff_h: "Head to head with Anduril's Copperhead", col_criterion: "", col_harpoon: "Harpoon (Arsenals)", col_copperhead: "Copperhead (Anduril)",
    h_markets: "Published tenders",
    markets_lede: "Underwater drone tenders published in Europe over the last two years (TED, Find a Tender, BOAMP), with the winner once awarded. Each procedure is classified: vehicle type and relevance to the Harpoon, from 0 to 3.",
    f_relevance: "Relevance", f_rel3: "Core target (3)", f_rel2: "Good customers (2 and 3)", f_rel1: "All signals (1 to 3)", f_rel0: "Everything, even off-topic",
    f_segment: "Vehicle", f_all: "All", f_country: "Country", f_search: "Search", f_search_ph: "AUV, ROV, mines, FMV…",
    th_date: "Date", th_country: "Country", th_object: "Subject and buyer", th_rel: "Relevance", th_stage: "Stage", th_amount: "Value", th_winner: "Winner",
    rel_label: ["Off-topic", "Weak signal", "Right customer, adjacent product", "Harpoon core target"],
    new: "New", civil: "civil", security: "security", not_published: "not published", notices: (n) => `${n} notices`,
    reply_before: (d) => `reply by ${d}`,
    no_rows: "No tender matches. Widen the relevance or clear the search.",
    shown: (a, b) => `${a} of ${b} procedure(s) shown.`, more: (n) => `Show ${n} more`,
    rss: "Follow this feed by RSS", classified: (by) => `classified by ${by}`,
    edf_h: "European calls: European Defence Fund and EDIP",
    edf_lede: "Naval and underwater topics. The amount is that of the whole call, shared among its topics.",
    open: "Open", until: "until ", closed_on: "closed ", call: "call: ",
    h_comp: "Competitors",
    comp_lede: "Left: who actually wins the military tenders in the feed. Right: the players I watch and what their wins teach.",
    winners_h: "Military tender winners", th_company: "Company", th_contracts: "Tenders", th_value: "Value",
    shared_note: "≈: tender won jointly, value split evenly between the co-winners.",
    comp_groups: { direct: "Direct competitors", adjacent: "Neighbours, possible partners", fournisseur: "Component suppliers" },
    present: "Present", seen_in: (n, m, c) => `Seen in tenders: ${n} won${m ? `, ${m} military` : ""} (${c}).`,
    h_money: "Where the money comes from",
    money_lede: "A good product is not enough: you need to know through which contract and which funding the order arrives. The channels I would watch first.",
    source: "Source",
    h_job: "The role", calls_h1: "What my first call taught me", calls_hn: "What my calls taught me",
    in_radar: "In this radar: ", plan_h: "My first 90 days", me_h: "What I bring",
    h_method: "Method and limits", method_h1: "How the scores are made",
    method_p1: "Need, current buying and open door are analyst scores, justified and sourced in each profile. Money is computed every week from SIPRI (spending level, five-year growth, share of GDP), then adjusted by a naval coefficient: SIPRI gives total military spending, not the navy's. A navy that publishes tenders relevant to the Harpoon within the year (relevance 2 or 3) gains up to half a point on current buying.",
    method_h2: "How tenders are classified",
    method_p2: "Each procedure gets a vehicle type, a relevance from 0 to 3 and a one-line summary. The first classification was made by an AI (Claude) and is kept as is. New procedures are classified by an AI when an API key is set, by keyword rules otherwise.",
    method_h3: "Sources refreshed every Monday",
    method_h4: "What this radar cannot see",
    limits: [
      "Most sensitive military purchases are never advertised (classified contracts, government-to-government deals). The feed shows the visible part of the market, not all of it.",
      "Analyst scores and the naval coefficient are my judgement from open sources, meant to be challenged.",
      "Foreign-currency amounts are converted to euros at the ECB rate of the collection day.",
      "Norway's national portal (Doffin) needs a free API key, still to be added.",
    ],
    robust_test: "Does the ranking change with other weights?",
    sources_fx: (d) => `ECB exchange rates (via Frankfurter) of ${d}`,
    src_labels: { ted: "EU tenders (TED)", fts: "UK tenders (Find a Tender)", boamp: "French tenders (BOAMP)", doffin: "Norwegian tenders (Doffin)", edf: "European Defence Fund and EDIP", budgets: "Military spending (SIPRI, via Our World in Data)" },
    src_line: (n, d) => `${n} items, collected on ${d}`, src_none: "not collected yet", src_skipped: "waiting for an API key",
    footer: "Built by Charles Fornet from public data. Code and data: ",
    data_of: (d) => `Data of ${d}`, load_error: "The data could not be loaded. Reload the page.",
    on100: "out of 100", rank_of: (r, n) => `#${r} of ${n}, score out of 100`, unranked: "not ranked",
    door: "Way in", brief: "One-page brief (PDF, in French)",
    robust_yes: (p, a, b) => `Robust: in the top 5 under ${p}% of the weightings tested (rank ${a} to ${b}).`,
    robust_no: (p, a, b) => `Fragile: in the top 5 under only ${p}% of the weightings tested (rank ${a} to ${b}).`,
    robust_tag: "robust",
    moved: (d) => (d > 0 ? `↑ ${d} since last week` : `↓ ${-d} since last week`),
    budget_hint: (b) => `$${b.spend}bn in ${b.year}${b.growth}${b.share}. Naval coefficient ×${b.focus}: ${b.why}`,
    growth: (v) => `, ${v > 0 ? "+" : ""}${nf1().format(v)}% over five years`, share: (v) => `, ${v}% of GDP`, no_budget: "SIPRI data unavailable.",
    prog_hint: (n) => (n ? `${n} military tender(s) relevant to the Harpoon published over 12 months.` : "No relevant military tender published over 12 months in the sources tracked."),
    spark: (a, b, x, y) => `Military spending ${a}–${b}: from $${x}bn to $${y}bn (SIPRI, constant dollars)`,
    act_new: (n) => `Read ${n > 1 ? `this week's ${n} new items` : "this week's new item"}, starting with`,
    act_open: "Respond or position:", act_learn: "Understand the latest tender close to the Harpoon:", won_by: (w) => `, won by ${w}`,
    act_learn_q: "Who lost it, and what is the next lot?",
    act_edf: "Find a consortium for the European call", open_until: (d) => `Open until ${d}.`,
    act_top: (n) => `Move the priority account forward, ${n}.`, act_top_s: (s) => `Top of the ranking with ${s} points out of 100.`,
    rank_th: "Rank", navy_th: "Navy", score_th: "Score",
    criteria: {
      threat: ["Urgent need", "Is the underwater threat here now? Mines, cable sabotage, hostile submarines."],
      budget: ["Money available", "Computed weekly from SIPRI, adjusted for the navy's weight in the defence effort."],
      programmes: ["Already buys drones", "Underwater drone programmes under way or announced, and relevant tenders published within the year."],
      accessibility: ["Open door", "Can a French start-up sell there, or does a national champion lock the market?"],
    },
    of5: (v) => `${v} out of 5`,
  },
};
const COUNTRY = {
  fr: { FRA: "France", GBR: "Royaume-Uni", DEU: "Allemagne", POL: "Pologne", NLD: "Pays-Bas", ITA: "Italie", GRC: "Grèce",
    ROU: "Roumanie", UKR: "Ukraine", SWE: "Suède", NOR: "Norvège", DNK: "Danemark", FIN: "Finlande", EST: "Estonie",
    LVA: "Lettonie", LTU: "Lituanie", JPN: "Japon", KOR: "Corée du Sud", AUS: "Australie", SGP: "Singapour",
    BEL: "Belgique", ESP: "Espagne", PRT: "Portugal", IRL: "Irlande", CYP: "Chypre", SVK: "Slovaquie", AUT: "Autriche",
    HRV: "Croatie", SVN: "Slovénie", CZE: "Tchéquie", HUN: "Hongrie", BGR: "Bulgarie", LUX: "Luxembourg", MLT: "Malte",
    ISL: "Islande", CHE: "Suisse", TUR: "Turquie" },
  en: { FRA: "France", GBR: "United Kingdom", DEU: "Germany", POL: "Poland", NLD: "Netherlands", ITA: "Italy", GRC: "Greece",
    ROU: "Romania", UKR: "Ukraine", SWE: "Sweden", NOR: "Norway", DNK: "Denmark", FIN: "Finland", EST: "Estonia",
    LVA: "Latvia", LTU: "Lithuania", JPN: "Japan", KOR: "South Korea", AUS: "Australia", SGP: "Singapore",
    BEL: "Belgium", ESP: "Spain", PRT: "Portugal", IRL: "Ireland", CYP: "Cyprus", SVK: "Slovakia", AUT: "Austria",
    HRV: "Croatia", SVN: "Slovenia", CZE: "Czechia", HUN: "Hungary", BGR: "Bulgaria", LUX: "Luxembourg", MLT: "Malta",
    ISL: "Iceland", CHE: "Switzerland", TUR: "Turkey" },
};
const KIND_EN = { "Appel d'offres": "Call for tenders", "Marché attribué": "Contract award", "Préinformation": "Prior information",
  "Rectificatif": "Corrigendum", "Modification": "Modification", "Attribution directe": "Direct award", "Avis": "Notice" };
const CRITERIA_KEYS = ["threat", "budget", "programmes", "accessibility"];

let LANG = "fr";
const t = (k) => UI[LANG][k];
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const nf1 = () => new Intl.NumberFormat(LANG === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 1 });

let DATA = null, MAP = null;
let weights = {}, defaultWeights = {};
let ranking = [];
let selected = null;
let feedLimit = 25;
const layersOn = new Set(["telecom", "bases"]);

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function country(code) { return COUNTRY[LANG][code] || code; }
function fmtDate(iso, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? iso + "T12:00:00Z" : iso);
  return isNaN(d) ? iso : d.toLocaleDateString(LANG === "fr" ? "fr-FR" : "en-GB", opts);
}
function fmtEur(v) {
  if (v == null) return "";
  const n = nf1();
  if (LANG === "en") {
    if (v >= 1e9) return "€" + n.format(v / 1e9) + "bn";
    if (v >= 1e6) return "€" + n.format(v / 1e6) + "m";
    if (v >= 1e3) return "€" + Math.round(v / 1e3) + "k";
    return "€" + Math.round(v);
  }
  if (v >= 1e9) return n.format(v / 1e9) + " Md€";
  if (v >= 1e6) return n.format(v / 1e6) + " M€";
  if (v >= 1e3) return Math.round(v / 1e3) + " k€";
  return Math.round(v) + " €";
}
function tidyTitle(s) {
  const letters = s.replace(/[^A-Za-zÀ-ÿĀ-ž]/g, "");
  return letters.length > 8 && letters === letters.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;
}
function pips(value) {
  const full = Math.floor(value + 0.25), half = value - full >= 0.25 && value - full < 0.75;
  let html = "";
  for (let i = 1; i <= 5; i++) html += `<span class="pip ${i <= full ? "on" : i === full + 1 && half ? "half" : ""}"></span>`;
  return `<span class="pips" role="img" aria-label="${t("of5")(nf1().format(value))}">${html}<span class="v">${nf1().format(value)}</span></span>`;
}
/* English overrides for curated content: DATA.en.<kind>[id][field], else the French field. */
function tr(kind, id, obj, field) {
  if (LANG === "en") {
    const o = DATA.en && DATA.en[kind] && DATA.en[kind][id];
    if (o && o[field] != null) return o[field];
  }
  return obj[field];
}
const navyT = (n, f) => tr("navies", n.code, n, f);
const kind = (k) => (LANG === "en" ? KIND_EN[k] || k : k);
const summary = (n) => (LANG === "en" ? n.summary_en : n.summary_fr) || tidyTitle(n.title);
const segName = (id) => (DATA.segments[id] ? DATA.segments[id][LANG] : id);
const segShort = (id) => (DATA.segments[id] ? DATA.segments[id]["short_" + LANG] : id);

/* ---------- Static text ---------- */
function applyStatic() {
  document.documentElement.lang = LANG;
  $$("[data-i18n]").forEach((el) => { const v = t(el.dataset.i18n); if (typeof v === "string") el.textContent = v; });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#limits").innerHTML = t("limits").map((l) => `<li>${esc(l)}</li>`).join("");
  $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === LANG)));
}

/* ---------- Scoring ---------- */
function normalisedWeights() {
  const sum = CRITERIA_KEYS.reduce((s, k) => s + weights[k], 0) || 1;
  return Object.fromEntries(CRITERIA_KEYS.map((k) => [k, (weights[k] / sum) * 100]));
}
function scoreNavy(navy, w) { return CRITERIA_KEYS.reduce((s, k) => s + (navy.scores[k] / 5) * w[k], 0); }
function computeRanking() {
  const w = normalisedWeights();
  const scored = DATA.navies.map((n) => ({ navy: n, total: scoreNavy(n, w) }));
  const ranked = scored.filter((s) => s.navy.ranked !== false).sort((a, b) => b.total - a.total);
  ranked.forEach((s, i) => { s.rank = i + 1; });
  ranking = [...ranked, ...scored.filter((s) => s.navy.ranked === false).map((s) => ({ ...s, rank: null }))];
}
const entry = (code) => ranking.find((r) => r.navy.code === code);
const isCustom = () => CRITERIA_KEYS.some((k) => weights[k] !== defaultWeights[k]);
const rankedCount = () => ranking.filter((r) => r.rank).length;

/* ---------- Top 5 ---------- */
function moveBadge(navy) {
  if (isCustom() || !navy.rank_change) return "";
  return `<span class="move ${navy.rank_change > 0 ? "up" : "down"}" title="${esc(t("moved")(navy.rank_change))}">${navy.rank_change > 0 ? "↑" : "↓"}${Math.abs(navy.rank_change)}</span>`;
}
function renderTop5() {
  $("#top5").innerHTML = ranking.slice(0, 5).map(({ navy, total, rank }) => `
    <li class="${navy.code === selected ? "active" : ""}">
      <button type="button" data-code="${navy.code}" aria-pressed="${navy.code === selected}">
        <span class="buoy" aria-hidden="true">${rank}</span>
        <span><span class="t5-name">${esc(navyT(navy, "name"))}${moveBadge(navy)}</span><span class="t5-why">${esc(navyT(navy, "headline"))}</span></span>
        <span class="t5-score">${Math.round(total)}<small>${t("on100")}${!isCustom() && navy.sensitivity && navy.sensitivity.robust ? ` · ${t("robust_tag")}` : ""}</small></span>
      </button>
    </li>`).join("");
  $("#custom-note").hidden = !isCustom();
}

/* ---------- Map ---------- */
const LABEL_LEFT = new Set(["GBR", "FRA", "NOR", "PRT", "ESP"]);
function inView([x, y]) { return x >= 0 && y >= 0 && x <= MAP.width && y <= MAP.height; }
function renderMap() {
  if (!MAP) return;
  const svg = $("#map");
  const top = new Set(ranking.slice(0, 5).map((r) => r.navy.code));
  svg.setAttribute("viewBox", `0 0 ${MAP.width} ${MAP.height}`);
  const tracked = new Set(ranking.map((r) => r.navy.code));
  let html = `<title id="map-title">${esc(t("map_title"))}</title><path class="grat" d="${MAP.graticule}"/>`;
  html += `<g>${MAP.countries.map((c) => `<path class="shoal" d="${c.d}"/>`).join("")}</g>`;
  html += `<g>${MAP.countries.map((c) => `<path class="land${top.has(c.id) ? " target" : ""}"${tracked.has(c.id) ? ` data-code="${c.id}"` : ""} d="${c.d}"/>`).join("")}</g>`;
  const L = MAP.layers || {};
  if (layersOn.has("pipelines") && L.pipelines) html += `<path class="ly pipe" d="${L.pipelines}"/>`;
  if (layersOn.has("power") && L.power) html += `<path class="ly power" d="${L.power}"/>`;
  if (layersOn.has("telecom") && L.telecom) html += `<path class="ly telecom" d="${L.telecom}"/>`;
  if (layersOn.has("wind") && MAP.windfarms) html += `<g class="ly wind">${MAP.windfarms.map(([x, y]) => `<rect x="${x - 2}" y="${y - 2}" width="4" height="4" transform="rotate(45 ${x} ${y})"/>`).join("")}</g>`;
  if (layersOn.has("bases") && MAP.bases) html += `<g class="ly bases">${MAP.bases.map((b) => `<g data-tip="${esc(b.name)}"><circle cx="${b.xy[0]}" cy="${b.xy[1]}" r="6" class="hit"/><path d="M${b.xy[0] - 3.5},${b.xy[1] + 3}L${b.xy[0]},${b.xy[1] - 3.5}L${b.xy[0] + 3.5},${b.xy[1] + 3}Z"/></g>`).join("")}</g>`;
  const markers = ranking.filter((r) => MAP.points[r.navy.code] && inView(MAP.points[r.navy.code]));
  const ordered = [...markers.filter((r) => !top.has(r.navy.code)), ...markers.filter((r) => top.has(r.navy.code)).reverse()];
  html += ordered.map(({ navy, rank, total }) => {
    const [x, y] = MAP.points[navy.code];
    const name = navyT(navy, "name");
    const active = navy.code === selected ? " active" : "";
    if (top.has(navy.code)) {
      const left = LABEL_LEFT.has(navy.code);
      return `<g class="mk${active}" data-code="${navy.code}" tabindex="0" role="button" aria-label="${rank}. ${esc(name)}"><circle class="ring" cx="${x}" cy="${y}" r="24"/><circle class="dot" cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y + 1}">${rank}</text><text class="label" x="${left ? x - 24 : x + 24}" y="${y + 1}" style="text-anchor:${left ? "end" : "start"}">${esc(name)}</text></g>`;
    }
    const tip = rank ? `${name} : ${rank}${LANG === "fr" ? "e" : ""}, ${Math.round(total)} points` : `${name} : ${t("unranked")}`;
    return `<g class="mk minor${active}" data-code="${navy.code}" tabindex="0" role="button" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><circle class="ring" cx="${x}" cy="${y}" r="16"/><circle class="dot" cx="${x}" cy="${y}" r="7"/></g>`;
  }).join("");
  svg.innerHTML = html;
  $("#map-attrib").textContent = layersOn.size ? t("map_attrib") : "";
}
function renderLayerToggles() {
  const items = [["telecom", "layer_telecom"], ["power", "layer_power"], ["pipelines", "layer_pipelines"], ["wind", "layer_wind"], ["bases", "layer_bases"]];
  $("#layers").innerHTML = `<legend>${esc(t("layers"))}</legend>` + items.map(([id, key]) =>
    `<label class="ly-toggle ly-${id}"><input type="checkbox" value="${id}" ${layersOn.has(id) ? "checked" : ""}><span class="swatch" aria-hidden="true"></span>${esc(t(key))}</label>`).join("");
}

/* ---------- Detail ---------- */
function sparkline(series) {
  const entries = Object.entries(series || {});
  if (entries.length < 2) return "";
  const W = 300, H = 60, pad = 4, n = nf1();
  const vals = entries.map(([, v]) => v);
  const max = Math.max(...vals);
  const x = (i) => pad + (i / (entries.length - 1)) * (W - 2 * pad);
  const y = (v) => H - pad - (v / (max || 1)) * (H - 2 * pad);
  const pts = entries.map(([, v], i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const first = entries[0], last = entries[entries.length - 1];
  const cap = t("spark")(first[0], last[0], n.format(first[1] / 1e9), n.format(last[1] / 1e9));
  return `<figure class="spark"><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${esc(cap)}">
      <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" class="axis"/>
      <polyline points="${pts}" class="line"/><circle cx="${x(entries.length - 1)}" cy="${y(last[1])}" r="4" class="end"/>
    </svg><figcaption>${esc(cap)}</figcaption></figure>`;
}
function renderDetail() {
  const e = entry(selected);
  if (!e) return;
  const { navy, total, rank } = e;
  const b = navy.budget_detail || {}, sig = navy.market_signal || {}, s = navy.sensitivity, n = nf1();
  const hints = {
    budget: b.spend_usd ? t("budget_hint")({
      spend: n.format(b.spend_usd / 1e9), year: b.latest_year,
      growth: b.growth_5y_pct != null ? t("growth")(b.growth_5y_pct) : "",
      share: b.share_gdp_pct ? t("share")(n.format(b.share_gdp_pct)) : "",
      focus: n.format(b.naval_focus ?? 1), why: navyT(navy, "naval_focus_why") || "",
    }) : t("no_budget"),
    programmes: t("prog_hint")(sig.relevant_notices_12m || 0),
  };
  const robust = s && !isCustom() ? `<p class="robust ${s.robust ? "yes" : "no"}">${esc((s.robust ? t("robust_yes") : t("robust_no"))(Math.round(s.top5_share * 100), s.best, s.worst))}</p>` : "";
  const move = !isCustom() && navy.rank_change ? `<p class="moved">${esc(t("moved")(navy.rank_change))}</p>` : "";
  $("#detail").innerHTML = `
    <div class="detail">
      <div class="detail-head">
        <span class="buoy${rank && rank <= 5 ? "" : " minor"}" aria-hidden="true">${rank ?? "–"}</span>
        <h2>${esc(navy.flag)} ${esc(navyT(navy, "name"))}</h2>
        <span class="score-big">${rank ? Math.round(total) : "–"}<small>${rank ? t("rank_of")(rank, rankedCount()) : t("unranked")}</small></span>
      </div>
      <div>
        <p class="headline">${esc(navyT(navy, "headline"))}</p>
        ${navy.ranked === false ? `<p><strong>${esc(navyT(navy, "unranked_reason"))}</strong></p>` : ""}
        <p>${esc(navyT(navy, "why"))}</p>
        <div class="door"><strong>${t("door")}</strong><span>${esc(navyT(navy, "angle"))}</span></div>
        <ul class="srcs">${(navy.sources || []).map((src) => `<li><a href="${esc(src.url)}" ${src.url.startsWith("#") ? "" : 'target="_blank" rel="noopener"'}>${esc(src.label)}</a></li>`).join("")}</ul>
        ${navy.ranked !== false ? `<p class="brief"><a href="briefs/${navy.code}.pdf" target="_blank" rel="noopener">${t("brief")}</a></p>` : ""}
      </div>
      <div>
        ${move}${robust}
        <ul class="notes">
          ${CRITERIA_KEYS.map((k) => `<li><span class="q">${t("criteria")[k][0]}</span>${pips(navy.scores[k])}${hints[k] ? `<span class="hint">${esc(hints[k])}</span>` : ""}</li>`).join("")}
        </ul>
        ${sparkline(b.series)}
      </div>
    </div>`;
}

/* ---------- Table of all navies ---------- */
function renderTable() {
  const C = t("criteria");
  $("#criteria").innerHTML = CRITERIA_KEYS.map((k) => `<div><dt>${C[k][0]}</dt><dd>${C[k][1]}</dd></div>`).join("");
  $("#navies-head").innerHTML = `<tr><th scope="col">${t("rank_th")}</th><th scope="col">${t("navy_th")}</th>${CRITERIA_KEYS.map((k) => `<th scope="col" class="hide-sm">${C[k][0]}</th>`).join("")}<th scope="col" class="num">${t("score_th")}</th></tr>`;
  $("#navies-body").innerHTML = ranking.map(({ navy, total, rank }) => `
    <tr data-code="${navy.code}" tabindex="0" class="${navy.code === selected ? "active" : ""} ${rank ? "" : "off"}">
      <td class="rk">${rank && rank <= 5 ? `<span class="buoy">${rank}</span>` : rank ?? "–"}</td>
      <td class="nm">${esc(navy.flag)} ${esc(navyT(navy, "name"))}${moveBadge(navy)}<small>${rank ? esc(navyT(navy, "zone")) : t("unranked")}</small></td>
      ${CRITERIA_KEYS.map((k) => `<td class="hide-sm">${pips(navy.scores[k])}</td>`).join("")}
      <td class="sc">${rank ? Math.round(total) : "–"}</td>
    </tr>`).join("");
}
function renderBenchmarks() {
  $("#benchmarks").innerHTML = DATA.benchmarks.map((b) => `
    <article class="bench">
      <h4>${esc(b.flag)} ${esc(tr("benchmarks", b.code, b, "name"))}</h4>
      <p class="lesson">${esc(tr("benchmarks", b.code, b, "lesson"))}</p>
      <p>${esc(tr("benchmarks", b.code, b, "why"))}</p>
      <ul class="srcs">${b.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>
    </article>`).join("");
}

function select(code, scroll) {
  selected = code;
  renderTop5(); renderMap(); renderDetail(); renderTable();
  if (scroll) $(".detail-band").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
function rerank() {
  computeRanking();
  renderTop5(); renderMap(); renderDetail(); renderTable(); renderActions();
  CRITERIA_KEYS.forEach((k) => { const o = $(`#o-${k}`); if (o) o.textContent = `${Math.round(normalisedWeights()[k])} %`; });
}
function renderWeights() {
  $("#weights-grid").innerHTML = CRITERIA_KEYS.map((k) => `
    <div class="weight">
      <label for="w-${k}"><span>${t("criteria")[k][0]}</span><output id="o-${k}" for="w-${k}">${Math.round(normalisedWeights()[k])} %</output></label>
      <input type="range" id="w-${k}" min="0" max="50" step="5" value="${weights[k]}">
    </div>`).join("");
}

function wireRanking() {
  $("#top5").addEventListener("click", (e) => { const b = e.target.closest("[data-code]"); if (b) select(b.dataset.code, window.innerWidth < 960); });
  const map = $("#map");
  map.addEventListener("click", (e) => { const g = e.target.closest("[data-code]"); if (g) select(g.dataset.code, true); });
  map.addEventListener("keydown", (e) => { const g = e.target.closest("[data-code]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.code, true); } });
  const tip = $("#tooltip");
  map.addEventListener("mousemove", (e) => {
    const g = e.target.closest("[data-tip]");
    if (!g) { tip.hidden = true; return; }
    tip.textContent = g.dataset.tip; tip.hidden = false;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - 270) + "px"; tip.style.top = e.clientY + 16 + "px";
  });
  map.addEventListener("mouseleave", () => { tip.hidden = true; });
  $("#layers").addEventListener("change", (e) => {
    if (!e.target.value) return;
    e.target.checked ? layersOn.add(e.target.value) : layersOn.delete(e.target.value);
    renderMap();
  });
  const body = $("#navies-body");
  body.addEventListener("click", (e) => { const r = e.target.closest("tr[data-code]"); if (r) select(r.dataset.code, true); });
  body.addEventListener("keydown", (e) => { const r = e.target.closest("tr[data-code]"); if (r && e.key === "Enter") select(r.dataset.code, true); });
  $("#weights-grid").addEventListener("input", (e) => {
    const k = e.target.id && e.target.id.slice(2);
    if (CRITERIA_KEYS.includes(k)) { weights[k] = Number(e.target.value); rerank(); }
  });
  $$("[data-reset]").forEach((btn) => btn.addEventListener("click", () => {
    weights = { ...defaultWeights };
    renderWeights(); rerank();
  }));
}

/* ---------- This week ---------- */
function link(n) { return `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(summary(n))}</a>`; }
function renderActions() {
  const today = new Date().toISOString().slice(0, 10);
  const out = [];
  const fresh = DATA.notices.filter((n) => n.is_new && n.relevance >= 1).sort((a, b) => b.relevance - a.relevance);
  const open = DATA.notices.filter((n) => n.relevance >= 2 && n.sector !== "civil" && n.deadline && n.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline));
  if (open.length) {
    const n = open[0];
    out.push(`<p>${t("act_open")} ${link(n)}.</p><small>${esc(n.buyer)}, ${n.countries.map(country).join(", ")}. ${esc(t("reply_before")(fmtDate(n.deadline)))}.</small>`);
  } else if (fresh.length) {
    const n = fresh[0];
    out.push(`<p>${t("act_new")(fresh.length)} ${link(n)}.</p><small>${esc(n.buyer)}, ${fmtDate(n.published)}.</small>`);
  } else {
    const n = DATA.notices.filter((x) => x.relevance >= 2).sort((a, b) => b.relevance - a.relevance || b.published.localeCompare(a.published))[0];
    if (n) out.push(`<p>${t("act_learn")} ${link(n)}${n.winners && n.winners.length ? esc(t("won_by")(n.winners[0])) : ""}.</p><small>${esc(n.buyer)}, ${fmtDate(n.published)}${n.value_eur ? `, ${fmtEur(n.value_eur)}` : ""}. ${t("act_learn_q")}</small>`);
  }
  const edf = DATA.edf.filter((x) => x.status === "Ouvert").sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""))[0];
  if (edf) out.push(`<p>${t("act_edf")} <a href="${esc(edf.url)}" target="_blank" rel="noopener">${esc(edf.title)}</a>.</p><small>${t("open_until")(fmtDate(edf.deadline))}</small>`);
  const top = ranking[0];
  if (top) out.push(`<p>${esc(t("act_top")(navyT(top.navy, "name")))} ${esc(navyT(top.navy, "angle"))}</p><small>${t("act_top_s")(Math.round(top.total))}</small>`);
  $("#actions").innerHTML = out.map((h) => `<li>${h}</li>`).join("");
}

/* ---------- The Harpoon in its market ---------- */
function renderHarpoon() {
  const H = DATA.harpoon;
  const hx = (path, fallback) => {
    if (LANG !== "en" || !DATA.en || !DATA.en.harpoon) return fallback;
    return path.reduce((o, k) => (o == null ? o : o[k]), DATA.en.harpoon) ?? fallback;
  };
  $("#harpoon-summary").textContent = hx(["product", "summary"], H.product.summary);
  $("#harpoon-sources").innerHTML = H.product.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("");
  $("#segments").innerHTML = H.segments.map((seg, i) => {
    const list = DATA.notices.filter((n) => n.segment === seg.id && n.relevance >= 1);
    const value = list.reduce((s, n) => s + (n.value_eur || 0), 0);
    const comps = DATA.competitors.filter((c) => (c.segments || []).includes(seg.id)).map((c) => c.name);
    return `<article class="seg${seg.id === "light" ? " here" : ""}">
      ${seg.id === "light" ? `<span class="here-tag">${t("seg_here")}</span>` : ""}
      <h4>${esc(hx(["segments", i, "name"], seg.name))}</h4>
      <p>${esc(hx(["segments", i, "what"], seg.what))}</p>
      <p class="count">${esc(t("seg_count")(list.length, value ? fmtEur(value) : ""))}</p>
      <p class="who"><strong>${t("who_there")}</strong> ${esc(hx(["segments", i, "who"], seg.who))}</p>
      <p class="fit"><strong>${t("for_harpoon")}</strong> ${esc(hx(["segments", i, "harpoon"], seg.harpoon))}</p>
      ${comps.length ? `<p class="tracked">${comps.map(esc).join(" · ")}</p>` : ""}
    </article>`;
  }).join("");
  const F = H.faceoff;
  $("#faceoff-intro").textContent = hx(["faceoff", "intro"], F.intro);
  $("#faceoff").innerHTML = `<thead><tr><th scope="col"><span class="sr">${LANG === "fr" ? "Critère" : "Criterion"}</span></th><th scope="col" class="us">${t("col_harpoon")}</th><th scope="col">${t("col_copperhead")}</th></tr></thead><tbody>` +
    F.rows.map((r, i) => `<tr><th scope="row">${esc(hx(["faceoff", "rows", i, "label"], r.label))}</th><td class="us">${esc(hx(["faceoff", "rows", i, "harpoon"], r.harpoon))}</td><td>${esc(hx(["faceoff", "rows", i, "copperhead"], r.copperhead))}</td></tr>`).join("") + "</tbody>";
  $("#faceoff-takeaway").textContent = hx(["faceoff", "takeaway"], F.takeaway);
  $("#faceoff-sources").innerHTML = F.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("");
}

/* ---------- Feed ---------- */
function relDots(r) {
  return `<span class="rel r${r}" role="img" aria-label="${esc(t("rel_label")[r])}">${[1, 2, 3].map((i) => `<i class="${i <= r ? "on" : ""}"></i>`).join("")}</span>`;
}
function renderFeedFilters() {
  const keep = { rel: $("#f-rel").value || "1", seg: $("#f-seg").value, ctry: $("#f-country").value };
  $("#f-rel").innerHTML = ["3", "2", "1", "0"].map((v) => `<option value="${v}">${t("f_rel" + v)}</option>`).join("");
  $("#f-rel").value = keep.rel;
  $("#f-seg").innerHTML = `<option value="">${t("f_all")}</option>` + Object.keys(DATA.segments).map((id) => `<option value="${id}">${esc(segName(id))}</option>`).join("");
  $("#f-seg").value = keep.seg;
  const countries = [...new Set(DATA.notices.flatMap((n) => n.countries))].sort((a, b) => country(a).localeCompare(country(b), LANG));
  $("#f-country").innerHTML = `<option value="">${t("f_all")}</option>` + countries.map((c) => `<option value="${c}">${esc(country(c))}</option>`).join("");
  $("#f-country").value = keep.ctry;
}
function renderFeed() {
  const minRel = Number($("#f-rel").value || 1), seg = $("#f-seg").value, ctry = $("#f-country").value, q = $("#f-search").value.trim().toLowerCase();
  const rows = DATA.notices.filter((n) => n.relevance >= minRel && (!seg || n.segment === seg) && (!ctry || n.countries.includes(ctry)) &&
    (!q || `${n.title} ${n.buyer} ${n.summary_fr} ${n.summary_en} ${(n.winners || []).join(" ")}`.toLowerCase().includes(q)));
  $("#feed-body").innerHTML = rows.slice(0, feedLimit).map((n) => `
    <tr class="${n.relevance === 3 ? "core" : ""}">
      <td class="date">${fmtDate(n.published)}</td>
      <td>${n.countries.map(country).join(", ")}</td>
      <td class="obj">${n.is_new ? `<span class="badge-new">${t("new")}</span> ` : ""}<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(summary(n))}</a>
        <small>${esc(tidyTitle(n.title))}</small>
        <small>${esc(n.buyer)}${n.sector !== "defence" ? ` <span class="chip">${t(n.sector)}</span>` : ""}${n.deadline ? `, ${esc(t("reply_before")(fmtDate(n.deadline)))}` : ""}</small></td>
      <td class="relc">${relDots(n.relevance)}<small>${esc(segShort(n.segment))}</small></td>
      <td class="stage">${esc(kind(n.kind))}${n.history && n.history.length ? `<small>${t("notices")(n.history.length + 1)}</small>` : ""}</td>
      <td class="num">${n.value_eur ? fmtEur(n.value_eur) : `<span class="muted">${t("not_published")}</span>`}</td>
      <td>${esc((n.winners || []).slice(0, 2).join(", "))}</td>
    </tr>`).join("") || `<tr><td colspan="7">${t("no_rows")}</td></tr>`;
  const shown = Math.min(rows.length, feedLimit);
  $("#feed-count").innerHTML = t("shown")(shown, rows.length) +
    (rows.length > feedLimit ? ` <button type="button" class="more" id="feed-more">${t("more")(Math.min(25, rows.length - feedLimit))}</button>` : "");
  const more = $("#feed-more");
  if (more) more.addEventListener("click", () => { feedLimit += 25; renderFeed(); });
}
function wireFeed() {
  ["#f-rel", "#f-seg", "#f-country", "#f-search"].forEach((s) => $(s).addEventListener("input", () => { feedLimit = 25; renderFeed(); }));
}
function renderEdf() {
  const topics = [...DATA.edf].sort((a, b) => (b.status === "Ouvert") - (a.status === "Ouvert") || (b.year || 0) - (a.year || 0)).slice(0, 10);
  $("#edf").innerHTML = topics.map((x) => `
    <li>
      <span class="status ${x.status === "Ouvert" ? "open" : "closed"}">${x.status === "Ouvert" ? "● " + t("open") : "○ " + esc(LANG === "en" && x.status === "Clos" ? "Closed" : x.status)}</span>
      <span><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a><small>${esc(x.id)}</small></span>
      <span class="meta">${x.deadline ? (x.status === "Ouvert" ? t("until") : t("closed_on")) + fmtDate(x.deadline) : ""}${x.call_budget_eur ? `<br>${t("call")}${fmtEur(x.call_budget_eur)}` : ""}</span>
    </li>`).join("");
}

/* ---------- Competitors ---------- */
function renderCompetitors() {
  $("#winners").innerHTML = DATA.winners.slice(0, 12).map((w) => `<tr><td>${esc(w.name)}</td><td class="num">${w.count}</td><td class="num">${w.value_eur ? (w.shared ? "≈ " : "") + fmtEur(w.value_eur) : ""}</td><td>${w.countries.map(country).join(", ")}</td></tr>`).join("");
  $("#competitors").innerHTML = ["direct", "adjacent", "fournisseur"].map((pos) => {
    const list = DATA.competitors.filter((c) => c.position === pos);
    if (!list.length) return "";
    return `<div class="comp-group"><h3>${t("comp_groups")[pos]}</h3>${list.map((c) => {
      const wins = c.detected_wins || [], mil = wins.filter((w) => w.sector === "defence");
      const f = (k) => tr("competitors", c.name, c, k);
      return `<article class="comp">
        <header><h4>${esc(c.name)}</h4><span class="meta">${esc(f("country"))}. ${esc(f("type"))}</span></header>
        ${(c.segments || []).length ? `<p class="segs">${c.segments.map((s) => `<span class="chip${s === "light" ? " hot" : ""}">${esc(segName(s))}</span>`).join(" ")}</p>` : ""}
        <p class="meta">${esc(f("products"))}. ${t("present")} : ${esc(f("where"))}.</p>
        <p>${esc(f("signal"))}</p>
        <p class="takeaway">${esc(f("takeaway"))}</p>
        ${wins.length ? `<p class="found">${esc(t("seen_in")(wins.length, mil.length, [...new Set(wins.flatMap((w) => w.countries))].map(country).join(", ")))}</p>` : ""}
        <ul class="srcs">${(c.sources || []).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>
      </article>`;
    }).join("")}</div>`;
  }).join("");
}
function renderWatchlist() {
  $("#watchlist").innerHTML = DATA.watchlist.map((w) => {
    const f = (k) => tr("watchlist", w.name, w, k);
    return `<dt>${esc(f("name"))}<small>${esc(f("kind"))}. ${esc(f("scope"))}</small></dt>
    <dd><p>${esc(f("why"))}</p><p class="action">${esc(f("action"))}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">${t("source")}</a></dd>`;
  }).join("");
}
function renderPoste() {
  const p = LANG === "en" && DATA.en && DATA.en.poste ? DATA.en.poste : DATA.poste;
  $("#poste-intro").textContent = p.intro;
  $("#calls-h").textContent = p.calls.length > 1 ? t("calls_hn") : t("calls_h1");
  $("#calls").innerHTML = p.calls.map((c) => `<div class="call"><h4>${esc(c.who)}</h4><ul>${c.learned.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${c.shaped ? `<p class="shaped">${t("in_radar")}${esc(c.shaped)}</p>` : ""}</div>`).join("");
  $("#role-title").textContent = p.role.title;
  $("#role-summary").textContent = p.role.summary;
  $("#missions").innerHTML = p.role.missions.map((m) => `<li>${esc(m)}</li>`).join("");
  $("#plan").innerHTML = p.plan.map((ph) => `<li><span class="when">${esc(ph.phase)}</span><span class="what">${esc(ph.title)}</span><ul>${ph.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul><p class="out">${esc(ph.output)}</p></li>`).join("");
  $("#me").innerHTML = p.me.map((m) => `<div><h4>${esc(m.title)}</h4><p>${esc(m.text)}</p></div>`).join("");
}
function renderMeta() {
  $("#updated").textContent = t("data_of")(fmtDate(DATA.generated_at, { day: "numeric", month: "long", year: "numeric" }));
  const st = DATA.sources_status, L = t("src_labels");
  const items = ["ted", "fts", "boamp", "doffin", "edf", "budgets"].map((k) => {
    const s = st[k];
    const line = s && s.skipped ? t("src_skipped") : s && s.fetched_at ? t("src_line")(s.count, fmtDate(s.fetched_at)) : t("src_none");
    return `<li>${L[k]} : ${esc(line)}</li>`;
  });
  if (DATA.fx && DATA.fx.date) items.push(`<li>${esc(t("sources_fx")(fmtDate(DATA.fx.date)))}</li>`);
  $("#sources-status").innerHTML = items.join("");
}

/* ---------- Language switch ---------- */
function renderAll() {
  applyStatic();
  renderLayerToggles(); renderWeights();
  rerank();
  renderBenchmarks(); renderHarpoon(); renderFeedFilters(); renderFeed(); renderEdf(); renderCompetitors(); renderWatchlist(); renderPoste(); renderMeta();
}
function setLang(lang) {
  LANG = lang === "en" ? "en" : "fr";
  try { localStorage.setItem("radar-lang", LANG); } catch (e) { /* storage unavailable: keep the choice for this visit */ }
  const url = new URL(location.href);
  if (LANG === "en") url.searchParams.set("lang", "en"); else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  if (DATA) renderAll();
}

async function init() {
  let stored = null;
  try { stored = localStorage.getItem("radar-lang"); } catch (e) { /* ignore */ }
  LANG = new URLSearchParams(location.search).get("lang") === "en" || (!new URLSearchParams(location.search).has("lang") && stored === "en") ? "en" : "fr";
  $$(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  applyStatic();
  try {
    const [d, m] = await Promise.all([
      fetch("data.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch("map.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    DATA = d; MAP = m;
  } catch (err) {
    $("#updated").textContent = t("load_error");
    return;
  }
  weights = { ...DATA.weights }; defaultWeights = { ...DATA.weights };
  computeRanking();
  selected = ranking[0].navy.code;
  wireRanking(); wireFeed();
  renderAll();
}
init();
