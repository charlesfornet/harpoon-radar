"use strict";

const CRITERIA = [
  { key: "threat", label: "Urgence", hint: "Mines, sabotage, sous-marins adverses", color: "var(--c-threat)" },
  { key: "budget", label: "Budget", hint: "SIPRI : niveau, croissance, part du PIB", color: "var(--c-budget)" },
  { key: "programmes", label: "Programmes", hint: "Drones sous-marins en cours ou annoncés", color: "var(--c-programmes)" },
  { key: "accessibility", label: "Accessibilité", hint: "Porte d'entrée pour une start-up française", color: "var(--c-access)" },
];
const COUNTRY_FR = {
  FRA: "France", GBR: "Royaume-Uni", DEU: "Allemagne", POL: "Pologne", NLD: "Pays-Bas", ITA: "Italie", GRC: "Grèce",
  ROU: "Roumanie", UKR: "Ukraine", SWE: "Suède", NOR: "Norvège", DNK: "Danemark", FIN: "Finlande", EST: "Estonie",
  LVA: "Lettonie", LTU: "Lituanie", JPN: "Japon", KOR: "Corée du Sud", AUS: "Australie", SGP: "Singapour",
  BEL: "Belgique", ESP: "Espagne", PRT: "Portugal", IRL: "Irlande", CYP: "Chypre", SVK: "Slovaquie", AUT: "Autriche",
  HRV: "Croatie", SVN: "Slovénie", CZE: "Tchéquie", HUN: "Hongrie", BGR: "Bulgarie", LUX: "Luxembourg", MLT: "Malte",
  ISL: "Islande", CHE: "Suisse", TUR: "Turquie",
};
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const nf1 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const $ = (sel) => document.querySelector(sel);

let DATA = null;
let weights = {};
let defaultWeights = {};
let feedLimit = 25;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function tidyTitle(t) {
  // Some buyers publish titles in capitals; show them in sentence case for legibility.
  const letters = t.replace(/[^A-Za-zÀ-ÿĀ-ž]/g, "");
  return letters.length > 8 && letters === letters.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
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

/* ---------- Ranking ---------- */
function normalisedWeights() {
  const sum = CRITERIA.reduce((s, c) => s + weights[c.key], 0) || 1;
  return Object.fromEntries(CRITERIA.map((c) => [c.key, (weights[c.key] / sum) * 100]));
}
function scoreNavy(navy, w) {
  const parts = CRITERIA.map((c) => ({ ...c, raw: navy.scores[c.key], pts: (navy.scores[c.key] / 5) * w[c.key] }));
  return { parts, total: parts.reduce((s, p) => s + p.pts, 0) };
}

function buildWeights() {
  const grid = $("#weights-grid");
  grid.innerHTML = CRITERIA.map((c) => `
    <div class="weight">
      <label for="w-${c.key}"><span><span class="swatch" style="background:${c.color}"></span>${c.label}</span><output id="o-${c.key}" for="w-${c.key}"></output></label>
      <input type="range" id="w-${c.key}" min="0" max="50" step="5" value="${weights[c.key]}" aria-describedby="h-${c.key}">
      <small id="h-${c.key}">${c.hint}</small>
    </div>`).join("");
  CRITERIA.forEach((c) => {
    $(`#w-${c.key}`).addEventListener("input", (e) => { weights[c.key] = Number(e.target.value); renderRanking(true); renderActions(); });
  });
  $("#reset-weights").addEventListener("click", () => {
    weights = { ...defaultWeights };
    CRITERIA.forEach((c) => { $(`#w-${c.key}`).value = weights[c.key]; });
    renderRanking(true);
  });
}

function sparkline(series) {
  const entries = Object.entries(series || {});
  if (entries.length < 2) return "";
  const W = 260, H = 64, pad = 4;
  const vals = entries.map(([, v]) => v);
  const max = Math.max(...vals), min = Math.min(0, ...vals);
  const x = (i) => pad + (i / (entries.length - 1)) * (W - 2 * pad);
  const y = (v) => H - pad - ((v - min) / (max - min || 1)) * (H - 2 * pad);
  const pts = entries.map(([, v], i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const first = entries[0], last = entries[entries.length - 1];
  return `<figure class="spark-wrap" style="margin:0 0 14px">
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Dépense militaire de ${first[0]} à ${last[0]} : de ${nf1.format(first[1] / 1e9)} à ${nf1.format(last[1] / 1e9)} milliards de dollars">
      <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" stroke="var(--rule)" stroke-width="1"/>
      <polyline points="${pts}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x(entries.length - 1)}" cy="${y(last[1])}" r="4" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/>
    </svg>
    <figcaption>Dépense militaire ${first[0]}–${last[0]} (SIPRI, dollars constants)</figcaption>
  </figure>`;
}

function rowHTML(navy, s, rank, open) {
  const b = navy.budget_detail || {};
  const budgetLine = b.spend_usd ? `${nf1.format(b.spend_usd / 1e9)} Md$ en ${b.latest_year}${b.growth_5y_pct != null ? `, ${b.growth_5y_pct > 0 ? "+" : ""}${nf1.format(b.growth_5y_pct)} % sur 5 ans` : ""}${b.share_gdp_pct ? `, ${nf1.format(b.share_gdp_pct)} % du PIB` : ""}` : "Données SIPRI indisponibles";
  const signal = navy.market_signal || {};
  return `
    <button type="button" aria-expanded="${open}" aria-controls="d-${navy.code}">
      <span class="rank">${rank ?? "–"}</span>
      <span class="country">${esc(navy.flag)} ${esc(navy.name)}<small>${esc(navy.zone)}</small></span>
      <span class="bar" aria-hidden="true">
        ${s.parts.map((p) => `<span data-tip="${esc(p.label)} : ${nf1.format(p.raw)}/5, soit ${nf1.format(p.pts)} pts" style="flex:0 0 ${p.pts}%;background:${p.color}"></span>`).join("")}
        <span class="rest" style="flex:1 1 auto"></span>
      </span>
      <span class="score">${Math.round(s.total)}</span>
      <span class="chev" aria-hidden="true"></span>
    </button>
    <div class="detail" id="d-${navy.code}">
      <div>
        <h4>${esc(navy.headline)}</h4>
        <p>${esc(navy.why)}</p>
        <p class="angle">${esc(navy.angle)}</p>
        <ul class="srcs">${(navy.sources || []).map((src) => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.label)}</a></li>`).join("")}</ul>
      </div>
      <div>
        <table class="crit"><caption class="sr-only" style="position:absolute;left:-9999px">Détail de la note</caption><tbody>
          ${s.parts.map((p) => `<tr><td><span class="swatch" style="background:${p.color}"></span>${esc(p.label)}</td><td>${nf1.format(p.raw)}/5</td></tr>`).join("")}
        </tbody></table>
        ${sparkline(b.series)}
        <p class="note" style="margin-top:0">${esc(budgetLine)}. ${signal.defence_notices_12m ? `${signal.defence_notices_12m} marché(s) militaire(s) de drones sous-marins publié(s) sur 12 mois.` : "Aucun marché militaire publié sur 12 mois dans les sources suivies."}</p>
      </div>
    </div>`;
}

function renderRanking(animate) {
  const w = normalisedWeights();
  CRITERIA.forEach((c) => { const o = $(`#o-${c.key}`); if (o) o.textContent = `${Math.round(w[c.key])} %`; });
  const list = $("#ranking");
  const scored = DATA.navies.filter((n) => n.ranked !== false).map((n) => ({ navy: n, s: scoreNavy(n, w) }));
  scored.sort((a, b) => b.s.total - a.s.total);

  const before = new Map();
  if (animate && !reduceMotion) list.querySelectorAll(".row").forEach((el) => before.set(el.dataset.code, el.getBoundingClientRect().top));

  const existing = new Map([...list.querySelectorAll(".row")].map((el) => [el.dataset.code, el]));
  scored.forEach(({ navy, s }, i) => {
    let li = existing.get(navy.code);
    const open = li ? li.classList.contains("open") : false;
    if (!li) {
      li = document.createElement("li");
      li.className = "row";
      li.dataset.code = navy.code;
    }
    li.innerHTML = rowHTML(navy, s, i + 1, open);
    li.classList.toggle("top5", i < 5);
    list.appendChild(li);
  });

  if (animate && !reduceMotion) {
    list.querySelectorAll(".row").forEach((el) => {
      const prev = before.get(el.dataset.code);
      if (prev == null) return;
      const delta = prev - el.getBoundingClientRect().top;
      if (Math.abs(delta) < 1) return;
      el.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" });
    });
  }

  const unranked = DATA.navies.filter((n) => n.ranked === false);
  $("#unranked").innerHTML = unranked.map((n) => `${esc(n.flag)} <strong>${esc(n.name)}</strong> : ${esc(n.unranked_reason)} ${esc(n.angle)}`).join("<br>");
}

function wireRanking() {
  const list = $("#ranking");
  list.addEventListener("click", (e) => {
    const btn = e.target.closest(".row > button");
    if (!btn) return;
    const row = btn.parentElement;
    row.classList.toggle("open");
    btn.setAttribute("aria-expanded", row.classList.contains("open"));
  });
  const tip = $("#tooltip");
  list.addEventListener("mousemove", (e) => {
    const seg = e.target.closest("[data-tip]");
    if (!seg) { tip.hidden = true; return; }
    tip.textContent = seg.dataset.tip;
    tip.hidden = false;
    tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 250) + "px";
    tip.style.top = e.clientY + 16 + "px";
  });
  list.addEventListener("mouseleave", () => { tip.hidden = true; });
}

/* ---------- KPIs ---------- */
function renderKpis() {
  const k = DATA.kpis;
  const yearAgo = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const recent = DATA.notices.filter((n) => n.sector === "defence" && n.published >= yearAgo).length;
  const items = [
    [recent, "marchés militaires de drones sous-marins publiés en 12 mois"],
    [k.countries_buying, "pays acheteurs repérés dans les marchés publics"],
    [k.open_edf, k.open_edf > 1 ? "appels européens navals ouverts" : "appel européen naval ouvert"],
    [DATA.competitors.length, "concurrents et fournisseurs suivis"],
  ];
  $("#kpis").innerHTML = items.map(([n, l]) => `<div class="kpi"><strong>${n}</strong><span>${l}</span></div>`).join("");
}

/* ---------- This week: three actions derived from the data ---------- */
function renderActions() {
  const today = new Date().toISOString().slice(0, 10);
  const out = [];
  const openTenders = DATA.notices.filter((n) => n.sector === "defence" && n.deadline && n.deadline >= today)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  if (openTenders.length) {
    const n = openTenders[0];
    out.push(`<p>Répondre ou se positionner : <a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(tidyTitle(n.title))}</a>.</p><small>${esc(n.buyer)}, ${n.countries.map(country).join(", ")}. Réponse avant le ${fmtDate(n.deadline)}.</small>`);
  } else {
    const recent = DATA.notices.filter((n) => n.sector === "defence")[0];
    if (recent) out.push(`<p>Aucun appel militaire ouvert dans le fil. Dernier avis : <a href="${esc(recent.url)}" target="_blank" rel="noopener">${esc(tidyTitle(recent.title))}</a>.</p><small>${esc(recent.buyer)}, ${fmtDate(recent.published)}. Identifier l'attributaire et le prochain besoin.</small>`);
  }
  const edf = DATA.edf.filter((t) => t.status === "Ouvert").sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""))[0];
  if (edf) out.push(`<p>Chercher un consortium pour <a href="${esc(edf.url)}" target="_blank" rel="noopener">${esc(edf.title)}</a>.</p><small>${esc(edf.id)}, ouvert jusqu'au ${fmtDate(edf.deadline)}.</small>`);
  const w = normalisedWeights();
  const top = DATA.navies.filter((n) => n.ranked !== false).map((n) => ({ n, t: scoreNavy(n, w).total })).sort((a, b) => b.t - a.t)[0];
  if (top) out.push(`<p>Avancer sur le compte prioritaire, ${esc(top.n.name)}. ${esc(top.n.angle)}</p><small>Premier du classement avec ${Math.round(top.t)} points.</small>`);
  $("#actions").innerHTML = out.map((h) => `<li>${h}</li>`).join("");
}

/* ---------- Feed ---------- */
function renderFeed() {
  const onlyDefence = $("#f-defence").checked;
  const ctry = $("#f-country").value;
  const q = $("#f-search").value.trim().toLowerCase();
  const rows = DATA.notices.filter((n) =>
    (!onlyDefence || n.sector === "defence") &&
    (!ctry || n.countries.includes(ctry)) &&
    (!q || `${n.title} ${n.buyer} ${(n.winners || []).join(" ")}`.toLowerCase().includes(q)));
  $("#feed-body").innerHTML = rows.slice(0, feedLimit).map((n) => `
    <tr>
      <td class="date">${fmtDate(n.published)}</td>
      <td>${n.countries.map(country).join(", ")}</td>
      <td class="obj"><a href="${esc(n.url)}" target="_blank" rel="noopener" title="${esc(n.title)}">${esc(tidyTitle(n.title))}</a><small>${esc(n.buyer)}${n.sector === "civil" ? ' <span class="chip civil">civil</span>' : ""}${n.deadline ? `, réponse avant le ${fmtDate(n.deadline)}` : ""}</small></td>
      <td class="stage">${esc(n.kind)}${n.history && n.history.length ? `<small style="display:block;color:var(--ink-2)">${n.history.length + 1} avis</small>` : ""}</td>
      <td class="num">${n.value_eur ? fmtEur(n.value_eur) : '<span style="color:var(--ink-2)">non publié</span>'}</td>
      <td>${esc((n.winners || []).slice(0, 2).join(", "))}</td>
    </tr>`).join("") || `<tr><td colspan="6">Aucun avis ne correspond à ces filtres. Décochez « Acheteurs militaires seulement » ou videz la recherche.</td></tr>`;
  const shown = Math.min(rows.length, feedLimit);
  $("#feed-count").innerHTML = `${shown} procédure(s) affichée(s) sur ${rows.length}. Sources : ${esc([...new Set(DATA.notices.map((n) => n.source).filter(Boolean))].join(" et "))}.` +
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
  const topics = [...DATA.edf].sort((a, b) => (a.status === "Ouvert" ? -1 : 0) - (b.status === "Ouvert" ? -1 : 0) || (b.year || 0) - (a.year || 0)).slice(0, 12);
  $("#edf").innerHTML = topics.map((t) => `
    <li>
      <span class="status ${t.status === "Ouvert" ? "open" : "closed"}">${t.status === "Ouvert" ? "● Ouvert" : "○ " + esc(t.status)}</span>
      <span><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.title)}</a><small>${esc(t.id)}</small></span>
      <span class="meta">${t.deadline ? (t.status === "Ouvert" ? "jusqu'au " : "clos le ") + fmtDate(t.deadline) : ""}${t.call_budget_eur ? `<br>appel : ${fmtEur(t.call_budget_eur)}` : ""}</span>
    </li>`).join("");
}

/* ---------- Competitors ---------- */
function renderCompetitors() {
  $("#winners").innerHTML = DATA.winners.slice(0, 12).map((w) => `
    <tr><td>${esc(w.name)}</td><td class="num">${w.count}</td><td>${w.countries.map(country).join(", ")}</td></tr>`).join("");
  const groups = [
    ["direct", "Concurrents directs"],
    ["adjacent", "Voisins (partenaires possibles)"],
    ["fournisseur", "Fournisseurs de briques"],
  ];
  $("#competitors").innerHTML = groups.map(([pos, title]) => {
    const list = DATA.competitors.filter((c) => c.position === pos);
    if (!list.length) return "";
    return `<div class="comp-group"><h3>${title}</h3>${list.map((c) => {
      const wins = c.detected_wins || [];
      const mil = wins.filter((w) => w.sector === "defence");
      return `<article class="comp">
        <header><h4>${esc(c.name)}</h4><span class="meta">${esc(c.country)}. ${esc(c.type)}</span></header>
        <p class="meta">${esc(c.products)}. Présent : ${esc(c.where)}.</p>
        <p>${esc(c.signal)}</p>
        <p class="takeaway">${esc(c.takeaway)}</p>
        ${wins.length ? `<p class="found">Vu dans le fil : ${wins.length} marché(s) remporté(s)${mil.length ? `, dont ${mil.length} militaire(s)` : ""} (${[...new Set(wins.flatMap((w) => w.countries))].map(country).join(", ")}).</p>` : ""}
        <ul class="srcs">${(c.sources || []).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>
      </article>`;
    }).join("")}</div>`;
  }).join("");
}

/* ---------- Money ---------- */
function renderWatchlist() {
  $("#watchlist").innerHTML = DATA.watchlist.map((w) => `
    <dt>${esc(w.name)}<small>${esc(w.kind)}. ${esc(w.scope)}</small></dt>
    <dd><p>${esc(w.why)}</p><p class="action">${esc(w.action)}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">Source</a></dd>`).join("");
}

/* ---------- Poste ---------- */
function renderPoste() {
  const p = DATA.poste;
  $("#poste-intro").textContent = p.intro;
  $("#calls").innerHTML = p.calls.map((c) => `
    <div class="call"><h4>${esc(c.who)}</h4><ul>${c.learned.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${c.shaped ? `<p class="shaped">Dans ce radar : ${esc(c.shaped)}</p>` : ""}</div>`).join("");
  $("#role-title").textContent = p.role.title;
  $("#role-summary").textContent = p.role.summary;
  $("#missions").innerHTML = p.role.missions.map((m) => `<li>${esc(m)}</li>`).join("");
  $("#plan").innerHTML = p.plan.map((ph) => `
    <li><span class="when">${esc(ph.phase)}</span><span class="what">${esc(ph.title)}</span>
      <ul>${ph.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul><p class="out">${esc(ph.output)}</p></li>`).join("");
  $("#me").innerHTML = p.me.map((m) => `<div><h4>${esc(m.title)}</h4><p>${esc(m.text)}</p></div>`).join("");
}

function renderMeta() {
  $("#updated").textContent = `Données du ${fmtDate(DATA.generated_at, { day: "numeric", month: "long", year: "numeric" })}`;
  const st = DATA.sources_status;
  const items = [
    ["Appels d'offres de l'UE (TED)", st.ted],
    ["Appels d'offres britanniques (Find a Tender)", st.fts],
    ["Fonds européen de la défense et EDIP", st.edf],
    ["Dépenses militaires (SIPRI, via Our World in Data)", st.budgets],
  ];
  $("#sources-status").innerHTML = items.map(([label, s]) =>
    `<li>${label} : ${s && s.fetched_at ? `${s.count} éléments, collectés le ${fmtDate(s.fetched_at)}` : "pas encore collecté"}</li>`).join("");
}

async function init() {
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    DATA = await res.json();
  } catch (err) {
    $("#updated").textContent = "Les données n'ont pas pu être chargées. Rechargez la page.";
    return;
  }
  weights = { ...DATA.weights };
  defaultWeights = { ...DATA.weights };
  buildWeights();
  wireRanking();
  renderRanking(false);
  renderKpis();
  renderActions();
  wireFeed();
  renderEdf();
  renderCompetitors();
  renderWatchlist();
  renderPoste();
  renderMeta();
}
init();
