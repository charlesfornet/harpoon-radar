"use strict";

const CRITERIA = [
  { key: "threat", label: "Besoin urgent", hint: "La menace sous-marine est-elle là maintenant ? Mines, sabotage de câbles, sous-marins adverses." },
  { key: "budget", label: "Argent disponible", hint: "Calculé chaque semaine avec le SIPRI : dépense militaire, hausse sur cinq ans, part du PIB." },
  { key: "programmes", label: "Achète déjà des drones", hint: "Programmes de drones sous-marins en cours ou annoncés, et marchés publiés dans l'année." },
  { key: "accessibility", label: "Porte ouverte", hint: "Une start-up française peut-elle y vendre, ou un champion national verrouille-t-il le marché ?" },
];
const COUNTRY_FR = {
  FRA: "France", GBR: "Royaume-Uni", DEU: "Allemagne", POL: "Pologne", NLD: "Pays-Bas", ITA: "Italie", GRC: "Grèce",
  ROU: "Roumanie", UKR: "Ukraine", SWE: "Suède", NOR: "Norvège", DNK: "Danemark", FIN: "Finlande", EST: "Estonie",
  LVA: "Lettonie", LTU: "Lituanie", JPN: "Japon", KOR: "Corée du Sud", AUS: "Australie", SGP: "Singapour",
  BEL: "Belgique", ESP: "Espagne", PRT: "Portugal", IRL: "Irlande", CYP: "Chypre", SVK: "Slovaquie", AUT: "Autriche",
  HRV: "Croatie", SVN: "Slovénie", CZE: "Tchéquie", HUN: "Hongrie", BGR: "Bulgarie", LUX: "Luxembourg", MLT: "Malte",
  ISL: "Islande", CHE: "Suisse", TUR: "Turquie",
};
const nf1 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

let DATA = null, MAP = null;
let weights = {}, defaultWeights = {};
let ranking = [];          // [{navy, total, rank}]
let selected = null;       // navy code
let feedLimit = 25;

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function country(code) { return COUNTRY_FR[code] || code; }
function fmtDate(iso, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? iso + "T12:00:00Z" : iso);
  return isNaN(d) ? iso : d.toLocaleDateString("fr-FR", opts);
}
function fmtEur(v) {
  if (v == null) return "";
  if (v >= 1e9) return nf1.format(v / 1e9) + " Md€";
  if (v >= 1e6) return nf1.format(v / 1e6) + " M€";
  if (v >= 1e3) return Math.round(v / 1e3) + " k€";
  return Math.round(v) + " €";
}
function tidyTitle(t) {
  const letters = t.replace(/[^A-Za-zÀ-ÿĀ-ž]/g, "");
  return letters.length > 8 && letters === letters.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
}
function pips(value) {
  const full = Math.floor(value + 0.25), half = value - full >= 0.25 && value - full < 0.75;
  let html = "";
  for (let i = 1; i <= 5; i++) html += `<span class="pip ${i <= full ? "on" : i === full + 1 && half ? "half" : ""}"></span>`;
  return `<span class="pips" role="img" aria-label="${nf1.format(value)} sur 5">${html}<span class="v">${nf1.format(value)}</span></span>`;
}

/* ---------- Scoring ---------- */
function normalisedWeights() {
  const sum = CRITERIA.reduce((s, c) => s + weights[c.key], 0) || 1;
  return Object.fromEntries(CRITERIA.map((c) => [c.key, (weights[c.key] / sum) * 100]));
}
function scoreNavy(navy, w) {
  return CRITERIA.reduce((s, c) => s + (navy.scores[c.key] / 5) * w[c.key], 0);
}
function computeRanking() {
  const w = normalisedWeights();
  const scored = DATA.navies.map((n) => ({ navy: n, total: scoreNavy(n, w) }));
  const ranked = scored.filter((s) => s.navy.ranked !== false).sort((a, b) => b.total - a.total);
  ranked.forEach((s, i) => { s.rank = i + 1; });
  const off = scored.filter((s) => s.navy.ranked === false).map((s) => ({ ...s, rank: null }));
  ranking = [...ranked, ...off];
}
const entry = (code) => ranking.find((r) => r.navy.code === code);
const isCustom = () => CRITERIA.some((c) => weights[c.key] !== defaultWeights[c.key]);

/* ---------- Top 5 list ---------- */
function renderTop5() {
  $("#top5").innerHTML = ranking.slice(0, 5).map(({ navy, total, rank }) => `
    <li class="${navy.code === selected ? "active" : ""}">
      <button type="button" data-code="${navy.code}" aria-pressed="${navy.code === selected}">
        <span class="buoy" aria-hidden="true">${rank}</span>
        <span><span class="t5-name">${esc(navy.name)}</span><span class="t5-why">${esc(navy.headline)}</span></span>
        <span class="t5-score">${Math.round(total)}<small>sur 100</small></span>
      </button>
    </li>`).join("");
  $("#custom-note").hidden = !isCustom();
}

/* ---------- Map ---------- */
function renderMap() {
  if (!MAP) return;
  const svg = $("#map");
  const top = new Set(ranking.slice(0, 5).map((r) => r.navy.code));
  svg.setAttribute("viewBox", `0 0 ${MAP.width} ${MAP.height}`);
  const shapes = MAP.countries;
  let html = `<title id="map-title">Carte de l'Europe : les cinq marines prioritaires sont numérotées</title>`;
  html += `<path class="grat" d="${MAP.graticule}"/>`;
  html += `<g>${shapes.map((c) => `<path class="shoal" d="${c.d}"/>`).join("")}</g>`;
  const tracked = new Set(ranking.map((r) => r.navy.code));
  html += `<g>${shapes.map((c) => `<path class="land${top.has(c.id) ? " target" : ""}"${tracked.has(c.id) ? ` data-code="${c.id}"` : ""} d="${c.d}"/>`).join("")}</g>`;
  const markers = ranking.filter((r) => MAP.points[r.navy.code] && inView(MAP.points[r.navy.code]));
  // minor markers first so numbered buoys sit on top
  const ordered = [...markers.filter((r) => !top.has(r.navy.code)), ...markers.filter((r) => top.has(r.navy.code)).reverse()];
  html += ordered.map(({ navy, rank }) => {
    const [x, y] = MAP.points[navy.code];
    const major = top.has(navy.code);
    const active = navy.code === selected ? " active" : "";
    const left = LABEL_LEFT.has(navy.code);
    const label = major ? `<text class="label" x="${left ? x - 24 : x + 24}" y="${y + 1}" style="text-anchor:${left ? "end" : "start"}">${esc(navy.name)}</text>` : "";
    return major
      ? `<g class="mk${active}" data-code="${navy.code}" tabindex="0" role="button" aria-label="${rank}. ${esc(navy.name)}"><circle class="ring" cx="${x}" cy="${y}" r="24"/><circle class="dot" cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y + 1}">${rank}</text>${label}</g>`
      : `<g class="mk minor${active}" data-code="${navy.code}" tabindex="0" role="button" aria-label="${esc(navy.name)}${rank ? `, ${rank}e` : ", hors classement"}" data-tip="${esc(navy.name)}${rank ? ` : ${rank}e, ${Math.round(entry(navy.code).total)} points` : " : hors classement"}"><circle class="ring" cx="${x}" cy="${y}" r="16"/><circle class="dot" cx="${x}" cy="${y}" r="7"/></g>`;
  }).join("");
  svg.innerHTML = html;
}
const LABEL_LEFT = new Set(["GBR", "FRA", "NOR"]);
function inView([x, y]) { return x >= 0 && y >= 0 && x <= MAP.width && y <= MAP.height; }

/* ---------- Detail ---------- */
function sparkline(series) {
  const entries = Object.entries(series || {});
  if (entries.length < 2) return "";
  const W = 300, H = 60, pad = 4;
  const vals = entries.map(([, v]) => v);
  const max = Math.max(...vals), min = 0;
  const x = (i) => pad + (i / (entries.length - 1)) * (W - 2 * pad);
  const y = (v) => H - pad - ((v - min) / (max - min || 1)) * (H - 2 * pad);
  const pts = entries.map(([, v], i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const first = entries[0], last = entries[entries.length - 1];
  return `<figure class="spark" style="margin:16px 0 0">
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Dépense militaire de ${first[0]} à ${last[0]} : de ${nf1.format(first[1] / 1e9)} à ${nf1.format(last[1] / 1e9)} milliards de dollars">
      <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" stroke="var(--rule)"/>
      <polyline points="${pts}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x(entries.length - 1)}" cy="${y(last[1])}" r="4" fill="var(--ink)" stroke="#fff" stroke-width="2"/>
    </svg>
    <figcaption>Dépense militaire ${first[0]}–${last[0]} : de ${nf1.format(first[1] / 1e9)} à ${nf1.format(last[1] / 1e9)} Md$ (SIPRI, dollars constants)</figcaption>
  </figure>`;
}
function renderDetail() {
  const e = entry(selected);
  if (!e) return;
  const { navy, total, rank } = e;
  const b = navy.budget_detail || {};
  const sig = navy.market_signal || {};
  const hints = {
    budget: b.spend_usd ? `${nf1.format(b.spend_usd / 1e9)} Md$ en ${b.latest_year}${b.growth_5y_pct != null ? `, ${b.growth_5y_pct > 0 ? "+" : ""}${nf1.format(b.growth_5y_pct)} % en cinq ans` : ""}${b.share_gdp_pct ? `, ${nf1.format(b.share_gdp_pct)} % du PIB` : ""}.` : "Données SIPRI indisponibles.",
    programmes: sig.defence_notices_12m ? `${sig.defence_notices_12m} marché(s) militaire(s) de drones sous-marins publié(s) sur 12 mois.` : "Aucun marché militaire publié sur 12 mois dans les sources suivies.",
  };
  $("#detail").innerHTML = `
    <div class="detail">
      <div class="detail-head">
        <span class="buoy${rank && rank <= 5 ? "" : " minor"}" aria-hidden="true">${rank ?? "–"}</span>
        <h2>${esc(navy.flag)} ${esc(navy.name)}</h2>
        <span class="score-big">${rank ? Math.round(total) : "–"}<small>${rank ? `${rank === 1 ? "1er" : rank + "e"} sur 14, score sur 100` : "hors classement"}</small></span>
      </div>
      <div>
        <p class="headline">${esc(navy.headline)}</p>
        ${navy.ranked === false ? `<p><strong>${esc(navy.unranked_reason)}</strong></p>` : ""}
        <p>${esc(navy.why)}</p>
        <div class="door"><strong>Par où entrer</strong><span>${esc(navy.angle)}</span></div>
        <ul class="srcs">${(navy.sources || []).map((s) => `<li><a href="${esc(s.url)}" ${s.url.startsWith("#") ? "" : 'target="_blank" rel="noopener"'}>${esc(s.label)}</a></li>`).join("")}</ul>
      </div>
      <div>
        <ul class="notes">
          ${CRITERIA.map((c) => `<li><span class="q">${c.label}</span>${pips(navy.scores[c.key])}${hints[c.key] ? `<span class="hint">${esc(hints[c.key])}</span>` : ""}</li>`).join("")}
        </ul>
        ${sparkline(b.series)}
      </div>
    </div>`;
}

/* ---------- Table of all navies ---------- */
function renderTable() {
  $("#criteria").innerHTML = CRITERIA.map((c) => `<div><dt>${c.label}</dt><dd>${c.hint}</dd></div>`).join("");
  $("#navies-head").innerHTML = `<tr><th scope="col">Rang</th><th scope="col">Marine</th>${CRITERIA.map((c) => `<th scope="col" class="hide-sm">${c.label}</th>`).join("")}<th scope="col" class="num">Score</th></tr>`;
  $("#navies-body").innerHTML = ranking.map(({ navy, total, rank }) => `
    <tr data-code="${navy.code}" tabindex="0" class="${navy.code === selected ? "active" : ""} ${rank ? "" : "off"}">
      <td class="rk">${rank && rank <= 5 ? `<span class="buoy">${rank}</span>` : rank ?? "–"}</td>
      <td class="nm">${esc(navy.flag)} ${esc(navy.name)}<small>${rank ? esc(navy.zone) : "hors classement"}</small></td>
      ${CRITERIA.map((c) => `<td class="hide-sm">${pips(navy.scores[c.key])}</td>`).join("")}
      <td class="sc">${rank ? Math.round(total) : "–"}</td>
    </tr>`).join("");
}

function select(code, scroll) {
  selected = code;
  renderTop5(); renderMap(); renderDetail(); renderTable();
  if (scroll) $(".detail-band").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
function rerank() {
  computeRanking();
  renderTop5(); renderMap(); renderDetail(); renderTable(); renderActions();
  CRITERIA.forEach((c) => { const o = $(`#o-${c.key}`); if (o) o.textContent = `${Math.round(normalisedWeights()[c.key])} %`; });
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
  const body = $("#navies-body");
  body.addEventListener("click", (e) => { const r = e.target.closest("tr[data-code]"); if (r) select(r.dataset.code, true); });
  body.addEventListener("keydown", (e) => { const r = e.target.closest("tr[data-code]"); if (r && e.key === "Enter") select(r.dataset.code, true); });

  $("#weights-grid").innerHTML = CRITERIA.map((c) => `
    <div class="weight">
      <label for="w-${c.key}"><span>${c.label}</span><output id="o-${c.key}" for="w-${c.key}"></output></label>
      <input type="range" id="w-${c.key}" min="0" max="50" step="5" value="${weights[c.key]}">
    </div>`).join("");
  CRITERIA.forEach((c) => $(`#w-${c.key}`).addEventListener("input", (e) => { weights[c.key] = Number(e.target.value); rerank(); }));
  $$("[data-reset]").forEach((btn) => btn.addEventListener("click", () => {
    weights = { ...defaultWeights };
    CRITERIA.forEach((c) => { $(`#w-${c.key}`).value = weights[c.key]; });
    rerank();
  }));
}

/* ---------- This week ---------- */
function renderActions() {
  const today = new Date().toISOString().slice(0, 10);
  const out = [];
  const open = DATA.notices.filter((n) => n.sector === "defence" && n.deadline && n.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline));
  if (open.length) {
    const n = open[0];
    out.push(`<p>Répondre ou se positionner : <a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(tidyTitle(n.title))}</a>.</p><small>${esc(n.buyer)}, ${n.countries.map(country).join(", ")}. Réponse avant le ${fmtDate(n.deadline)}.</small>`);
  } else {
    const big = DATA.notices.filter((n) => n.sector === "defence" && n.value_eur).sort((a, b) => b.published.localeCompare(a.published)).find((n) => n.value_eur >= 5e6) || DATA.notices.find((n) => n.sector === "defence");
    if (big) out.push(`<p>Comprendre le dernier gros marché : <a href="${esc(big.url)}" target="_blank" rel="noopener">${esc(tidyTitle(big.title))}</a>${big.winners && big.winners.length ? `, remporté par ${esc(big.winners[0])}` : ""}.</p><small>${esc(big.buyer)}, ${fmtDate(big.published)}${big.value_eur ? `, ${fmtEur(big.value_eur)}` : ""}. Qui l'a perdu, et quel est le prochain lot ?</small>`);
  }
  const edf = DATA.edf.filter((t) => t.status === "Ouvert").sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""))[0];
  if (edf) out.push(`<p>Chercher un consortium pour l'appel européen <a href="${esc(edf.url)}" target="_blank" rel="noopener">${esc(edf.title)}</a>.</p><small>Ouvert jusqu'au ${fmtDate(edf.deadline)}.</small>`);
  const top = ranking[0];
  if (top) out.push(`<p>Avancer sur le compte prioritaire, ${esc(top.navy.name)}. ${esc(top.navy.angle)}</p><small>Premier du classement avec ${Math.round(top.total)} points sur 100.</small>`);
  $("#actions").innerHTML = out.map((h) => `<li>${h}</li>`).join("");
}

/* ---------- Feed ---------- */
function renderFeed() {
  const onlyDefence = $("#f-defence").checked, ctry = $("#f-country").value, q = $("#f-search").value.trim().toLowerCase();
  const rows = DATA.notices.filter((n) => (!onlyDefence || n.sector === "defence") && (!ctry || n.countries.includes(ctry)) &&
    (!q || `${n.title} ${n.buyer} ${(n.winners || []).join(" ")}`.toLowerCase().includes(q)));
  $("#feed-body").innerHTML = rows.slice(0, feedLimit).map((n) => `
    <tr>
      <td class="date">${fmtDate(n.published)}</td>
      <td>${n.countries.map(country).join(", ")}</td>
      <td class="obj"><a href="${esc(n.url)}" target="_blank" rel="noopener" title="${esc(n.title)}">${esc(tidyTitle(n.title))}</a><small>${esc(n.buyer)}${n.sector === "civil" ? ' <span class="chip">civil</span>' : ""}${n.deadline ? `, réponse avant le ${fmtDate(n.deadline)}` : ""}</small></td>
      <td class="stage">${esc(n.kind)}${n.history && n.history.length ? `<small>${n.history.length + 1} avis</small>` : ""}</td>
      <td class="num">${n.value_eur ? fmtEur(n.value_eur) : '<span style="color:var(--ink-2)">non publié</span>'}</td>
      <td>${esc((n.winners || []).slice(0, 2).join(", "))}</td>
    </tr>`).join("") || `<tr><td colspan="6">Aucun marché ne correspond. Décochez « Acheteurs militaires seulement » ou videz la recherche.</td></tr>`;
  const shown = Math.min(rows.length, feedLimit);
  $("#feed-count").innerHTML = `${shown} procédure(s) affichée(s) sur ${rows.length}.` +
    (rows.length > feedLimit ? ` <button type="button" class="more" id="feed-more">Afficher ${Math.min(25, rows.length - feedLimit)} de plus</button>` : "");
  const more = $("#feed-more");
  if (more) more.addEventListener("click", () => { feedLimit += 25; renderFeed(); });
}
function wireFeed() {
  const countries = [...new Set(DATA.notices.flatMap((n) => n.countries))].sort((a, b) => country(a).localeCompare(country(b), "fr"));
  $("#f-country").innerHTML += countries.map((c) => `<option value="${c}">${esc(country(c))}</option>`).join("");
  ["#f-defence", "#f-country", "#f-search"].forEach((s) => $(s).addEventListener("input", () => { feedLimit = 25; renderFeed(); }));
  renderFeed();
}
function renderEdf() {
  const topics = [...DATA.edf].sort((a, b) => (b.status === "Ouvert") - (a.status === "Ouvert") || (b.year || 0) - (a.year || 0)).slice(0, 10);
  $("#edf").innerHTML = topics.map((t) => `
    <li>
      <span class="status ${t.status === "Ouvert" ? "open" : "closed"}">${t.status === "Ouvert" ? "● Ouvert" : "○ " + esc(t.status)}</span>
      <span><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.title)}</a><small>${esc(t.id)}</small></span>
      <span class="meta">${t.deadline ? (t.status === "Ouvert" ? "jusqu'au " : "clos le ") + fmtDate(t.deadline) : ""}${t.call_budget_eur ? `<br>appel : ${fmtEur(t.call_budget_eur)}` : ""}</span>
    </li>`).join("");
}

/* ---------- Competitors ---------- */
function renderCompetitors() {
  $("#winners").innerHTML = DATA.winners.slice(0, 12).map((w) => `<tr><td>${esc(w.name)}</td><td class="num">${w.count}</td><td>${w.countries.map(country).join(", ")}</td></tr>`).join("");
  const groups = [["direct", "Concurrents directs"], ["adjacent", "Voisins, partenaires possibles"], ["fournisseur", "Fournisseurs de briques"]];
  $("#competitors").innerHTML = groups.map(([pos, title]) => {
    const list = DATA.competitors.filter((c) => c.position === pos);
    if (!list.length) return "";
    return `<div class="comp-group"><h3>${title}</h3>${list.map((c) => {
      const wins = c.detected_wins || [], mil = wins.filter((w) => w.sector === "defence");
      return `<article class="comp">
        <header><h4>${esc(c.name)}</h4><span class="meta">${esc(c.country)}. ${esc(c.type)}</span></header>
        <p class="meta">${esc(c.products)}. Présent : ${esc(c.where)}.</p>
        <p>${esc(c.signal)}</p>
        <p class="takeaway">${esc(c.takeaway)}</p>
        ${wins.length ? `<p class="found">Vu dans les marchés : ${wins.length} remporté(s)${mil.length ? `, dont ${mil.length} militaire(s)` : ""} (${[...new Set(wins.flatMap((w) => w.countries))].map(country).join(", ")}).</p>` : ""}
        <ul class="srcs">${(c.sources || []).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>
      </article>`;
    }).join("")}</div>`;
  }).join("");
}

function renderWatchlist() {
  $("#watchlist").innerHTML = DATA.watchlist.map((w) => `
    <dt>${esc(w.name)}<small>${esc(w.kind)}. ${esc(w.scope)}</small></dt>
    <dd><p>${esc(w.why)}</p><p class="action">${esc(w.action)}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">Source</a></dd>`).join("");
}

function renderPoste() {
  const p = DATA.poste;
  $("#poste-intro").textContent = p.intro;
  $("#calls").innerHTML = p.calls.map((c) => `<div class="call"><h4>${esc(c.who)}</h4><ul>${c.learned.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${c.shaped ? `<p class="shaped">Dans ce radar : ${esc(c.shaped)}</p>` : ""}</div>`).join("");
  $("#role-title").textContent = p.role.title;
  $("#role-summary").textContent = p.role.summary;
  $("#missions").innerHTML = p.role.missions.map((m) => `<li>${esc(m)}</li>`).join("");
  $("#plan").innerHTML = p.plan.map((ph) => `<li><span class="when">${esc(ph.phase)}</span><span class="what">${esc(ph.title)}</span><ul>${ph.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul><p class="out">${esc(ph.output)}</p></li>`).join("");
  $("#me").innerHTML = p.me.map((m) => `<div><h4>${esc(m.title)}</h4><p>${esc(m.text)}</p></div>`).join("");
}

function renderMeta() {
  $("#updated").textContent = `Données du ${fmtDate(DATA.generated_at, { day: "numeric", month: "long", year: "numeric" })}`;
  const st = DATA.sources_status;
  const items = [["Appels d'offres de l'UE (TED)", st.ted], ["Appels d'offres britanniques (Find a Tender)", st.fts], ["Fonds européen de la défense et EDIP", st.edf], ["Dépenses militaires (SIPRI, via Our World in Data)", st.budgets]];
  $("#sources-status").innerHTML = items.map(([label, s]) => `<li>${label} : ${s && s.fetched_at ? `${s.count} éléments, collectés le ${fmtDate(s.fetched_at)}` : "pas encore collecté"}</li>`).join("");
}

async function init() {
  try {
    const [d, m] = await Promise.all([
      fetch("data.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch("map.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    DATA = d; MAP = m;
  } catch (err) {
    $("#updated").textContent = "Les données n'ont pas pu être chargées. Rechargez la page.";
    return;
  }
  weights = { ...DATA.weights }; defaultWeights = { ...DATA.weights };
  computeRanking();
  selected = ranking[0].navy.code;
  wireRanking();
  rerank();
  wireFeed(); renderEdf(); renderCompetitors(); renderWatchlist(); renderPoste(); renderMeta();
}
init();
