/* ==========================================================================
   Rubrique « Voyage » : où partir selon la météo, au départ de New York,
   et la checklist « Ma valise ».
   - Données : data/voyage.js (destinations, normales mensuelles ERA5 1991-2020,
     avis de sécurité) et data/visas.js (exigences d'entrée par passeport),
     chargées seulement à la première visite de la rubrique.
   - Le passeport, le permis et la valise sont enregistrés dans le carnet
     (carnet.voyage), donc seulement sur ce téléphone et dans la sauvegarde.
     Aucune valeur par défaut : rien n'est choisi tant qu'elle ne l'a pas fait.
   - Sécurité : aucune destination n'est retirée. Niveau 2 = mention discrète,
     niveaux 3 et 4 : texte sobre (pas d'encadré), en fin de liste, jamais « Idéal »,
     toujours en fin de liste.
   ========================================================================== */
import { carnet, save } from "./store.js";
import { esc, safeUrl, toast, undoToast } from "./util.js";

/* ---------- Chargement paresseux des données ---------- */
let loading = null;
function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = ko;
    document.body.append(s);
  });
}
export function voyageReady() { return !!(window.ILNY_DATA?.voyage && window.ILNY_DATA?.visas); }
export function loadVoyage() {
  if (voyageReady()) return Promise.resolve();
  if (!loading) loading = Promise.all([
    window.ILNY_DATA?.voyage ? null : loadScript("data/voyage.js"),
    window.ILNY_DATA?.visas ? null : loadScript("data/visas.js"),
  ]).catch((e) => { loading = null; throw e; });
  return loading;
}
const V = () => window.ILNY_DATA.voyage;
const VISAS = () => window.ILNY_DATA.visas;

/* ---------- État ---------- */
const pad = (n) => String(n).padStart(2, "0");
// Mois choisis (0 = janvier) : par défaut, le mois prochain.
const ui = { tab: "ou", months: [(new Date().getMonth() + 1) % 12], envie: "tout", vol: 0, zone: "all", budget: 0, sort: "meteo", q: "", detail: null, more: false, risky: false, adding: false };

function vstate() {
  const v = (carnet.voyage ||= {});
  v.valise ||= { done: {}, where: {}, hidden: [], custom: [] };
  return v;
}

/* ---------- Envies : critères du « temps idéal » ---------- */
export const ENVIES = [
  { id: "tout", label: "Peu importe", icon: "🌍" },
  { id: "plage", label: "Chaud, plage", icon: "☀️", type: "p", rule: "25° ou plus l'après-midi (la « journée estivale » de Météo-France), peu de pluie, du soleil ; une mer chaude compte en plus." },
  { id: "doux", label: "Doux et ensoleillé", icon: "🌤️", type: "vpnr", rule: "19 à 23° l'après-midi, beaucoup de soleil, peu de pluie." },
  { id: "rando", label: "Randonnée", icon: "🥾", type: "r", rule: "12 à 24° le jour, peu de pluie, ni lourd ni venteux, sentiers sans neige." },
  { id: "nature", label: "Nature et grands espaces", icon: "🌿", type: "n", rule: "12 à 30° le jour, pluie modérée, vent raisonnable." },
  { id: "neige", label: "Neige", icon: "❄️", type: "s", rule: "Chutes de neige régulières et températures sous 3° le jour." },
];
const VOLS = [[0, "Peu importe"], [4, "≤ 4 h"], [8, "≤ 8 h"], [12, "≤ 12 h"], [20, "≤ 20 h"]];
const BUDGETS = [[0, "Tous"], [1, "$"], [2, "$$ ou moins"], [3, "$$$ ou moins"]];
const PRICE = ["", "$", "$$", "$$$", "$$$$"];
const PRICE_TXT = ["", "petit budget", "budget moyen", "cher", "très cher"];
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MONTHS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const TYPE_LABEL = { p: "plage", v: "ville", r: "randonnée", n: "nature", s: "neige" };
const RISK = { C: "criminalité", T: "terrorisme", K: "enlèvements", U: "troubles et manifestations", H: "santé", N: "catastrophes naturelles", D: "détentions arbitraires", O: "autres risques" };

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function band(x, lo, hi, softLo, softHi) {
  if (x == null || Number.isNaN(x)) return 0.5;
  if (x >= lo && x <= hi) return 1;
  if (x < lo) return clamp((x - softLo) / (lo - softLo));
  return clamp((softHi - x) / (softHi - hi));
}

/* ---------- Climat sur la période choisie ---------- */
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
/** Nombre de jours du voyage dans chaque mois (12 valeurs) et durée totale. */
/** Poids de chaque mois : 1 pour chaque mois coché ; n = jours d'un mois moyen (pour « x jours sur 30 »). */
function weights(months) {
  const w = new Array(12).fill(0);
  for (const m of months) if (m >= 0 && m < 12) w[m] = 1;
  if (!w.some(Boolean)) w[(new Date().getMonth() + 1) % 12] = 1;
  return { w, n: 30 };
}
/** « en mars », « en mars et avril », « de juin à août », « en janvier, mars et juillet ». */
function monthsLabel(months) {
  const m = [...months].sort((a, b) => a - b);
  if (!m.length) return "";
  if (m.length === 12) return "toute l'année";
  const names = m.map((i) => MONTHS_LONG[i]);
  const contiguous = m.length >= 3 && m.every((x, i) => i === 0 || x === m[i - 1] + 1);
  if (contiguous) return `de ${names[0]} à ${names[names.length - 1]}`;
  if (names.length === 1) return `en ${names[0]}`;
  return `en ${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
}
const K = ["tx", "tn", "rd", "rr", "rh", "td", "ws", "sun", "sn", "sst"];
/** Moyennes pondérées sur la période ; rd et sn sont ramenés en probabilité par jour. */
function climate(dest, wt) {
  const out = {}; let tot = 0;
  for (const k of K) out[k] = 0;
  const has = { sst: 0 };
  wt.w.forEach((n, m) => {
    if (!n) return;
    const row = dest.c[m];
    tot += n;
    const dim = daysIn(2021, m);
    K.forEach((k, i) => {
      let v = row[i];
      if (k === "sst") { if (v == null) return; has.sst += n; out.sst += v * n; return; }
      if (k === "rd" || k === "sn") v = v / dim;
      out[k] += v * n;
    });
  });
  for (const k of K) if (k !== "sst") out[k] /= tot;
  out.sst = has.sst ? out.sst / has.sst : null;
  return out;
}

const rdEff = (c) => Math.min(c.rd, c.rr / 8 / 30.4);
function scoreFor(envie, c) {
  // Jours de pluie, plafonnés par la quantité : sous les tropiques, beaucoup de jours ont une averse brève
  // (≥ 1 mm) sans gâcher la journée. On compte au plus un « vrai » jour de pluie par tranche de 8 mm du mois.
  const rdE = rdEff(c);
  const R = 1 - clamp((rdE - 0.12) / 0.43);
  const sunN = clamp((c.sun - 3) / 5);
  const muggy = band(c.td, -40, 17, -60, 23);
  const windy = band(c.ws, 0, 24, 0, 40);
  switch (envie) {
    case "plage": { const T = WARM; return 100 * band(c.tx, T, T + 8, T - 3, T + 12) * R * (0.55 + 0.45 * sunN) * (c.sst == null ? 0.85 : (0.7 + 0.3 * band(c.sst, 22, 30, 17, 32))) * (0.75 + 0.25 * windy) * (0.8 + 0.2 * band(c.td, -40, 22, -60, 26)); }
    case "doux": return 100 * band(c.tx, 19, 23, 15, 27) * R * (0.5 + 0.5 * sunN) * muggy;
    case "rando": return 100 * band(c.tx, 12, 24, 6, 29) * R * muggy * windy * (1 - clamp(c.sn / 0.12)) * band(c.tn, 0, 40, -6, 60);
    case "nature": return 100 * band(c.tx, 12, 30, 5, 35) * (1 - clamp((c.rd - 0.2) / 0.5)) * (0.7 + 0.3 * windy);
    case "neige": return 100 * clamp(c.sn / 0.25) * band(c.tx, -12, 3, -25, 7) * (0.8 + 0.2 * sunN);
    default: return 0;
  }
}

/** Score et envie retenue pour une destination (« Peu importe » : la meilleure de ses envies). */
const fits = (e, d) => !!e.type && [...e.type].some((t) => d.types.includes(t));
// Seuil « chaud » : 25 °C de maximale moyenne, celui de la « journée estivale » de Météo-France.
const WARM = 25;
function evaluate(dest, wt) {
  const c = climate(dest, wt);
  const list = ui.envie === "tout" ? ENVIES.filter((e) => fits(e, dest)) : ENVIES.filter((e) => e.id === ui.envie);
  let best = { score: 0, envie: list[0]?.id };
  for (const e of list) {
    const s = scoreFor(e.id, c);
    if (s > best.score) best = { score: s, envie: e.id };
  }
  return { c, ...best };
}

/* ---------- Libellés ---------- */
const rainLabel = (p) => (p < 0.12 ? "faible" : p < 0.3 ? "moyen" : "élevé");
const windLabel = (w) => (w < 12 ? "léger" : w < 22 ? "modéré" : "fort");
const dewLabel = (td) => (td < 10 ? "air sec" : td < 16 ? "agréable" : td < 20 ? "lourd" : "très lourd");
const round = (x) => Math.round(x);
function flightTxt(d) {
  const h = Math.floor(d.fly / 60), m = d.fly % 60;
  if (d.ground) return `≈ ${h} h${m ? ` ${pad(m)}` : ""} en train ou en bus`;
  return `≈ ${h} h${m ? ` ${pad(m)}` : ""}${d.direct ? ", vol direct" : ", avec escale"}`;
}
const fmtKm = (n) => n.toLocaleString("fr-FR").replace(/\u202f|\s/g, "\u00a0");
const fmtUsDate = (s) => { const [y, m, d] = s.split("-"); return `${Number(d)} ${MONTHS_LONG[Number(m) - 1]} ${y}`; };
/** Drapeau en émoji (lettres régionales) ; pas de drapeau pour les États-Unis. */
function flag(cc) {
  if (cc === "US") return "";
  return String.fromCodePoint(...[...cc].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const country = (cc) => V().countries[cc];
const titleOf = (d) => (d.name === country(d.cc).name ? d.name : `${d.name} · ${country(d.cc).name}`);
function levelOf(d) {
  const us = country(d.cc).us;
  return { lvl: d.lvl || 0, note: d.lvlNote, us };
}

/* ---------- Saisons à risque (cyclones, sargasses, fumées) ---------- */
function seasonWarnings(d, wt) {
  const months = new Set(wt.w.map((n, m) => (n ? m : -1)).filter((m) => m >= 0));
  const any = (list) => list.some((m) => months.has(m));
  const out = [];
  const { lat, lon } = d;
  const atl = lat > 9 && lat < 36 && lon > -100 && lon < -55;
  if (atl && any([5, 6, 7, 8, 9, 10])) out.push(`🌀 Saison des ouragans (juin à novembre, pic de fin août à octobre)${any([7, 8, 9]) ? " : tes dates tombent dans la période la plus active." : "."}`);
  const typhoon = lat > 8 && lat < 40 && lon > 100 && lon < 150 && !["SG", "MY", "ID", "KH", "TH", "LA"].includes(d.cc);
  if (typhoon && any([6, 7, 8, 9])) out.push("🌀 Saison des typhons (juillet à octobre) : vols et ferries parfois annulés.");
  const siCyclone = lat < -10 && lat > -26 && lon > 30 && lon < 70;
  if (siCyclone && any([0, 1, 2])) out.push("🌀 Saison des cyclones de l'océan Indien (janvier à mars).");
  const spCyclone = lat < -8 && lat > -25 && (lon > 140 || lon < -140);
  if (spCyclone && any([0, 1, 2])) out.push("🌀 Saison des cyclones du Pacifique Sud (janvier à mars).");
  const bengal = ["IN", "LK", "BD"].includes(d.cc) && lat < 23;
  if (bengal && any([4, 9, 10])) out.push("🌀 Cyclones possibles dans le golfe du Bengale (mai, octobre et novembre).");
  if (["chiangmai", "luangprabang", "yangon"].includes(d.id) && any([1, 2, 3])) out.push("🌫️ Saison des brûlis : air souvent très pollué de février à avril.");
  if (["reykjavik", "tromso", "laponie"].includes(d.id) && any([10, 11, 0])) out.push("🌑 Jours très courts (4 à 6 h de lumière, voire moins au nord).");
  return out;
}

/* ---------- Liste ---------- */
function norm(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function results(relax = {}) {
  const wt = weights(ui.months);
  const vol = relax.vol ? 0 : ui.vol, budget = relax.budget ? 0 : ui.budget, envie = relax.envie ? "tout" : ui.envie;
  const all = V().dest.map((d) => ({ d, ...evaluate(d, wt) }));
  const q = ui.zone === "autre" ? norm(ui.q) : "";
  const ok = all.filter(({ d }) => (ui.zone === "all" || (ui.zone === "autre" ? !q || norm(`${d.name} ${country(d.cc).name} ${d.sit}`).includes(q) : d.zones.includes(ui.zone)))
    && (!vol || d.fly <= vol * 60) && (!budget || d.price <= budget)
    && (envie === "tout" ? true : fits(ENVIES.find((e) => e.id === envie), d)));
  const sorter = ui.sort === "vol" ? (a, b) => a.d.fly - b.d.fly : (a, b) => b.score - a.score;
  // Niveaux 3 et 4 : jamais mis en avant, toujours en fin de liste.
  const risky = ok.filter((x) => x.d.lvl >= 3).sort((a, b) => a.d.lvl - b.d.lvl || sorter(a, b));
  const rest = ok.filter((x) => x.d.lvl < 3);
  const good = rest.filter((x) => x.score >= 55).sort(sorter);
  const other = rest.filter((x) => x.score < 55).sort(sorter);
  return { wt, good, other, risky };
}

function badge(x) {
  const lvl = x.d.lvl;
  if (lvl >= 3) return `<span class="vy-badge vy-badge--lvl">NIVEAU ${lvl}</span>`;
  if (x.score >= 75 && lvl < 3) return `<span class="vy-badge vy-badge--ideal">IDÉAL${x.envie === "rando" ? " RANDO" : x.envie === "neige" ? " NEIGE" : ""}</span>`;
  if (x.score >= 55) return `<span class="vy-badge vy-badge--good">BON CLIMAT</span>`;
  return `<span class="vy-badge vy-badge--meh">MOINS FAVORABLE</span>`;
}

function wxRow(c, d) {
  const cells = [
    ["☀️", `${round(c.sun)} h`, "/jour"],
    ["🌦️", rainLabel(rdEff(c)), "pluie"],
    ["💧", `${round(c.rh)} %`, "humid."],
    ["🌬️", windLabel(c.ws), "vent"],
    ["🌡️", `${round(c.tx)}°`, `/ ${round(c.tn)}°`],
  ];
  if (d.types.includes("p") && c.sst != null) cells.push(["🌊", `${round(c.sst)}°`, c.sst >= 21.5 ? "mer, bon bain" : c.sst >= 18.5 ? "mer fraîche" : "mer froide"]);
  return `<div class="vy-wx vy-wx--${cells.length}">${cells.map(([i, s, l]) => `<div><span aria-hidden="true">${i}</span><strong>${esc(s)}</strong>${esc(l)}</div>`).join("")}</div>`;
}

function safetyLine(d) {
  const { lvl, note, us } = levelOf(d);
  if (!us && !lvl) return d.cc === "US" ? "" : `<span class="vy-safe">Territoire des États-Unis : pas d'avis aux voyageurs.</span>`;
  const why = us?.why ? [...us.why].map((k) => RISK[k]).filter(Boolean).join(", ") : "";
  const src = us ? `État US, ${fmtUsDate(us.date)}` : "État US";
  if (lvl >= 4) return `<span class="vy-safe vy-safe--strong">Sécurité : niveau 4 sur 4, « ne pas y aller ». ${esc(note || (why ? `Risques : ${why}.` : ""))} <small>${esc(src)}</small></span>`;
  if (lvl === 3) return `<span class="vy-safe vy-safe--strong">Sécurité : niveau 3 sur 4, voyage à reconsidérer. ${esc(note || (why ? `Risques : ${why}.` : ""))} <small>${esc(src)}</small></span>`;
  if (lvl === 2) return `<span class="vy-safe">Sécurité : niveau 2, prudence accrue${why ? ` (${esc(why)})` : ""}. <small>${esc(src)}</small></span>`;
  return `<span class="vy-safe">Sécurité : niveau 1, précautions normales${note ? `. ${esc(note)}` : ""}. <small>${esc(src)}</small></span>`;
}

function card(x) {
  const { d, c } = x;
  const fl = flag(d.cc);
  return `<button class="vy-card" data-vy-open="${esc(d.id)}">
    <span class="vy-card__top"><span><b>${fl ? `<span class="vy-flag" aria-hidden="true">${fl}</span> ` : ""}${esc(titleOf(d))}</b>
      <small>${esc(d.sit)} · ${esc([...d.types].map((t) => TYPE_LABEL[t]).join(", "))}</small></span>${badge(x)}</span>
    ${wxRow(c, d)}
    <span class="vy-meta"><span>${d.ground ? "🚆" : "✈️"} ${fmtKm(d.km)} km</span><span>${esc(flightTxt(d))}</span><span title="${esc(PRICE_TXT[d.price])}">${PRICE[d.price]}</span></span>
    ${safetyLine(d)}
  </button>`;
}

/* ---------- Écran « Où partir ? » ---------- */
function chips(name, list, cur) {
  return `<div class="chips vy-chips">${list.map(([v, l]) => `<button class="chip${String(v) === String(cur) ? " is-on" : ""}" data-vy-set="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(l)}</button>`).join("")}</div>`;
}

function renderForm() {
  const zones = [["all", "Partout"], ...V().zones.map((z) => [z.id, z.label]), ["autre", "Autre…"]];
  const env = ENVIES.find((e) => e.id === ui.envie);
  return `<section class="vy-form" aria-label="Mes dates et mes envies">
    <h2 class="section-title">Où partir quand il fait beau ?</h2>
    <h3 class="vy-h3">Quel mois ?</h3>
    <div class="chips vy-chips vy-months">${MONTHS_LONG.map((l, m) => { const on = ui.months.includes(m); return `<button class="chip${on ? " is-on" : ""}" data-vy-month="${m}" aria-pressed="${on}">${esc(l.charAt(0).toUpperCase() + l.slice(1))}</button>`; }).join("")}</div>
    <p class="hint">Un ou plusieurs mois. Les résultats suivent le climat moyen de ces mois.</p>
    <h3 class="vy-h3">Quel temps idéal ?</h3>
    ${chips("envie", ENVIES.map((e) => [e.id, `${e.icon} ${e.label}`]), ui.envie)}
    ${env?.rule ? `<p class="hint">${esc(env.icon)} ${esc(env.label)} = ${esc(env.rule)}</p>` : `<p class="hint">Chaque destination est jugée selon ce qu'on y fait (plage, ville, randonnée, nature, neige).</p>`}
    <h3 class="vy-h3">Durée de vol</h3>
    ${chips("vol", VOLS, ui.vol)}
    <h3 class="vy-h3">Où dans le monde</h3>
    ${chips("zone", zones, ui.zone)}
    ${ui.zone === "autre" ? `<label class="vy-select vy-q"><span>Autre : un pays, une ville, une île, une région</span><input type="search" data-vy-q value="${esc(ui.q)}" placeholder="ex. Japon, Sicile, Patagonie" autocomplete="off"></label>` : ""}
    <h3 class="vy-h3">Budget sur place</h3>
    ${chips("budget", BUDGETS, ui.budget)}
  </section>`;
}

function renderList() {
  const { good, other, risky } = results();
  const when = esc(monthsLabel(ui.months));
  let head, body, foldOther = other.length > 0;
  if (good.length) {
    head = `${good.length} destination${good.length > 1 ? "s" : ""} au bon climat<br><small>${when}, climat moyen</small>`;
    body = good.map(card).join("");
  } else if (other.length) {
    // Aucune au climat idéal : on montre tout de suite les meilleures possibilités, jamais une page vide.
    head = `Pas de climat idéal avec ces choix<br><small>${when} : voici les ${other.length} meilleures possibilités, de la plus agréable à la moins agréable</small>`;
    body = other.map(card).join(""); foldOther = false;
  } else {
    // Rien ne passe les filtres : on relâche le budget, puis la durée de vol, puis l'envie.
    const tries = [[{ budget: 1 }, ui.budget ? `Aucune destination ${PRICE[ui.budget]}${ui.budget > 1 ? " ou moins" : ""} ici. Voici les moins chères, avec leur coût :` : ""],
      [{ budget: 1, vol: 1 }, ui.vol ? `Aucune destination à moins de ${ui.vol} h de New York ici. Voici les plus proches :` : ""],
      [{ budget: 1, vol: 1, envie: 1 }, "Aucune destination pour cette envie ici. Voici les autres :"]];
    let alt = null, msg = "";
    for (const [r, m] of tries) { if (!m) continue; const x = results(r); const list = [...x.good, ...x.other]; if (list.length) { alt = { list, r }; msg = m; break; } }
    if (alt) {
      const list = alt.r.vol ? alt.list.sort((a, b) => a.d.fly - b.d.fly) : alt.r.envie ? alt.list : alt.list.sort((a, b) => a.d.price - b.d.price || b.score - a.score);
      head = `0 destination avec tous ces choix<br><small>${esc(msg)}</small>`;
      body = list.slice(0, 20).map(card).join("");
    } else if (risky.length) {
      head = `Aucune destination de niveau 1 ou 2 ici<br><small>${when} : seules des destinations de niveau 3 ou 4 correspondent, repliées plus bas</small>`;
      body = "";
    } else {
      head = `0 destination avec ces choix<br><small>${when}</small>`;
      body = `<p class="empty">Rien dans cette zone. Essaie « Partout » ou une autre zone.</p>`;
    }
  }
  return `<section class="vy-results" aria-live="polite">
    <h2 class="vy-count">${head}</h2>
    ${chips("sort", [["meteo", "Meilleure météo"], ["vol", "Vol le plus court"]], ui.sort)}
    ${body}
    ${foldOther ? `<details class="vy-fold"${ui.more ? " open" : ""} data-vy-fold="more"><summary>${other.length} autre${other.length > 1 ? "s" : ""} destination${other.length > 1 ? "s" : ""}, météo moins favorable ce mois-là</summary>${ui.more ? other.map(card).join("") : ""}</details>` : ""}
    ${risky.length ? `<details class="vy-fold"${ui.risky ? " open" : ""} data-vy-fold="risky"><summary>Voir aussi les niveaux 3 et 4 de sécurité (${risky.length} destination${risky.length > 1 ? "s" : ""})</summary>${ui.risky ? `<p class="hint vy-fold__hint">Voyage à reconsidérer (3) ou à éviter (4) selon le Département d'État américain. Lis la rubrique « Sécurité » de chaque fiche.</p>${risky.map(card).join("")}` : ""}</details>` : ""}
    <h3 class="vy-h3">Les sites météo-voyage</h3>
    ${HOME_SITES.map(([n, s, u]) => `<a class="vy-site" href="${esc(u)}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(s)}</small></span>↗</a>`).join("")}
    <p class="hint">Météo : moyennes de la période 1991-2020, pas une prévision. Vols : durée estimée depuis JFK. Prix : coût d'une journée sur place (logement et repas).</p>
  </section>`;
}

/* ---------- Fiche destination ---------- */
/** Baignade selon la température moyenne de la mer (seuils demandés : 22° agréable, 19-21° fraîche, en dessous trop froide). */
function swimLabel(t) {
  const r = Math.round(t);
  if (r >= 22) return "baignade agréable";
  if (r >= 19) return "eau fraîche, baignade possible";
  return "trop froide pour se baigner";
}
const hasSea = (d) => d.types.includes("p") && d.c.some((r) => r[9] != null);

/** Risques de baignade connus et sourcés, selon le lieu et les mois choisis. */
function seaRisks(d, wt) {
  if (!d.types.includes("p")) return [];
  const months = new Set(wt.w.map((n, m) => (n ? m : -1)).filter((m) => m >= 0));
  const any = (list) => list.some((m) => months.has(m));
  const out = [];
  if (["honolulu", "maui", "bigisland"].includes(d.id) && any([9, 10, 11, 0, 1, 2, 3])) out.push(["🌊 Grosses houles d'octobre à avril sur les côtes nord : baignade dangereuse ces jours-là, suivre les drapeaux des sauveteurs.", "Hawaii Beach Safety (sauveteurs d'Hawaï) et National Weather Service de Honolulu"]);
  if (d.id === "goa" && any([5, 6, 7, 8])) out.push(["🚩 Mousson de juin à septembre : la baignade en mer est interdite sur les plages de Goa.", "sauveteurs officiels de Goa (Drishti Marine)"]);
  if (d.id === "colombo" && any([4, 5, 6, 7, 8, 9])) out.push(["🌊 Mer forte sur la côte sud-ouest pendant la mousson (mai à octobre) : courants dangereux, préférer la côte est.", "Sri Lanka Tourism"]);
  if (d.id === "trincomalee" && any([10, 11, 0])) out.push(["🌊 Mer agitée sur la côte est pendant la mousson du nord-est (novembre à janvier).", "Sri Lanka Tourism"]);
  if (["bali", "lombok"].includes(d.id)) out.push(["🌊 Courants d'arrachement fréquents sur les plages de surf (Kuta, Seminyak, Canggu) : se baigner entre les drapeaux rouge et jaune.", "sauveteurs de Bali (Balawista)"]);
  if (["cairns", "whitsundays", "darwin"].includes(d.id) && any([10, 11, 0, 1, 2, 3, 4])) out.push(["🪼 Méduses dangereuses (box jellyfish, Irukandji) de novembre à mai : se baigner dans les zones protégées par des filets, combinaison conseillée.", "gouvernement du Queensland (Beachsafe, Surf Life Saving Queensland)"]);
  const sarg = (d.zones.includes("car") || ["cancun", "tulum", "puertoviejo", "belize", "roatan", "bocas"].includes(d.id));
  if (sarg && any([3, 4, 5, 6, 7, 8])) out.push(["🌿 Algues sargasses possibles d'avril à septembre sur les plages exposées à l'est : baignade gênée, odeur forte quand elles s'échouent.", "Sargassum Watch, université de Floride du Sud (USF)"]);
  return out;
}

/* ---------- Réserver : comparateurs officiels, sans lien d'affiliation ---------- */
const placeQ = (d) => `${d.name.split(" (")[0].split(" et ")[0]}, ${country(d.cc).name}`;
const enc = encodeURIComponent;
function bookBlock(d) {
  const iata = d.iata, q = placeQ(d);
  const flights = [
    ["Google Flights", "le plus simple : calendrier des prix, puis lien vers la compagnie", `https://www.google.com/travel/flights?q=${enc(`Flights from NYC to ${iata}`)}`],
    ["Skyscanner", "compare aussi les petites agences ; tous les aéroports de New York d'un coup", `https://www.skyscanner.com/transport/flights/nyca/${iata.toLowerCase()}/`],
    ["Kayak", "comparateur avec prévision « acheter ou attendre »", `https://www.kayak.com/flights/NYC-${iata}`],
    ["Momondo", "trouve souvent des combinaisons moins chères", "https://www.momondo.com/"],
    ["Going", "alertes de prix depuis New York (formule gratuite)", "https://www.going.com/"],
  ];
  const stays = [
    ["Booking.com", "hôtels et appartements, souvent annulables gratuitement", `https://www.booking.com/searchresults.html?ss=${enc(q)}`],
    ["Airbnb", "logements chez l'habitant, chambres ou logements entiers", `https://www.airbnb.com/s/${enc(q)}/homes`],
    ["Google Hotels", "compare les prix des hôtels sur plusieurs sites", `https://www.google.com/travel/hotels/${enc(q)}`],
    ["Vrbo", "maisons et appartements entiers, pour un groupe", `https://www.vrbo.com/search?destination=${enc(q)}`],
    ["Expedia et Hotels.com", "hôtels, et vol + hôtel ensemble", "https://www.expedia.com/"],
    ["Agoda", "très fourni en Asie", "https://www.agoda.com/"],
    ["Hostelworld", "auberges de jeunesse, chambres privées comprises", "https://www.hostelworld.com/"],
  ];
  const link = ([n, t, u]) => `<a class="vy-site" href="${esc(safeUrl(u))}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(t)}</small></span>↗</a>`;
  return `<section class="vy-sec"><h3 class="vy-h3">🧳 Réserver</h3>
    <p><strong>Vols</strong> (New York → ${esc(iata)})</p>${flights.map(link).join("")}
    <p class="hint">Conseil : comparer sur un comparateur, puis acheter directement sur le site de la compagnie aérienne. En cas d'annulation ou de changement, c'est bien plus simple qu'avec une agence en ligne peu connue.</p>
    <p><strong>Logement</strong> (${esc(q)})</p>${stays.map(link).join("")}
    <p class="vy-warn">🔒 Contre les arnaques : ne jamais payer en dehors de la plateforme (virement, carte cadeau, lien envoyé par message), lire les avis récents et se méfier d'un prix très bas. <small>(sources : Airbnb, Booking.com, <a href="https://consumer.ftc.gov/articles/avoid-scams-when-you-travel" target="_blank" rel="noopener">Federal Trade Commission ↗</a>)</small></p>
  </section>`;
}

/** Mois par mois : maximales, minimales, pluie (mm et jours), mer. */
function monthTable(d, wt) {
  const sea = hasSea(d);
  return `<div class="vy-mt"><table class="vy-table vy-table--months">
    <thead><tr><th>Mois</th><th>Max</th><th>Min</th><th>Pluie</th>${sea ? "<th>Mer</th>" : ""}</tr></thead>
    <tbody>${d.c.map((r, m) => `<tr${wt.w[m] ? ' class="is-on"' : ""}><td>${esc(cap(MONTHS_LONG[m]))}</td><td>${round(r[0])}°</td><td>${round(r[1])}°</td><td>${round(r[3])} mm · ${round(r[2])} j</td>${sea ? `<td>${r[9] == null ? "–" : `${round(r[9])}°`}</td>` : ""}</tr>`).join("")}</tbody>
  </table></div><p class="hint">Moyennes de chaque mois. Pluie : hauteur d'eau du mois et nombre de jours avec au moins 1 mm. En couleur : les mois choisis.${sea ? " Mer : 22° et plus, baignade agréable ; 19 à 21°, fraîche mais possible ; en dessous, trop froide." : ""}</p>`;
}

// Territoires absents des données de visas : pays dont ils dépendent.
const PARENT = { GP: "FR", MQ: "FR", RE: "FR", GF: "FR", YT: "FR", BL: "FR", PF: "FR", NC: "FR", PR: "US", VI: "US", GU: "US",
  AW: "NL", CW: "NL", SX: "NL", BQ: "NL", AI: "GB", BM: "GB", KY: "GB", TC: "GB", VG: "GB", CK: "NZ" };
function visaBlock(d) {
  const v = vstate();
  const data = VISAS();
  const c = country(d.cc);
  const links = `${c.frUrl ? `<a href="${esc(safeUrl(c.frUrl))}" target="_blank" rel="noopener">Entrée et séjour (France Diplomatie)</a>` : ""}${c.usUrl ? `<a href="${esc(safeUrl(c.usUrl))}" target="_blank" rel="noopener">Entry requirements (State Dept)</a>` : ""}`;
  const select = `<label class="vy-select"><span>Mon passeport</span><select data-vy-pref="passport"><option value="">Choisir…</option>${data.passports.map((p) => `<option value="${esc(p.cc)}"${v.passport === p.cc ? " selected" : ""}>${esc(p.name)}</option>`).join("")}<option value="ZZ"${v.passport === "ZZ" ? " selected" : ""}>Autre passeport</option></select></label>`;
  let txt = "";
  if (!v.passport) txt = `<p>Choisis ton passeport : l'appli affichera le visa demandé pour chaque pays. Ce choix reste sur ce téléphone.</p>`;
  else {
    const i = v.passport === "ZZ" ? -1 : data.dest.indexOf(d.cc);
    const code = i >= 0 ? (data.t[v.passport] || "").split("|")[i] : "";
    if (v.passport === "ZZ") txt = `<p>Les règles d'entrée de ce pays se lisent sur les pages officielles ci-dessous.</p>`;
    else if (!code && PARENT[d.cc] === v.passport) txt = `<p><strong>Territoire rattaché au pays du passeport : pas de visa.</strong></p>`;
    else if (!code) txt = `<p>Pas de donnée pour ce territoire : ses règles d'entrée peuvent différer de celles du pays dont il dépend. À vérifier sur la page officielle.</p>`;
    else if (code === "=") txt = `<p><strong>C'est le pays du passeport : pas de visa.</strong></p>`;
    else {
      const label = /^\d+$/.test(code) ? `Sans visa, jusqu'à ${code} jours` : {
        f: "Sans visa", a: "Visa à l'arrivée (délivré à l'aéroport)", t: "Autorisation électronique à demander en ligne avant le départ (type ESTA ou ETA)",
        e: "E-visa à demander en ligne avant le départ", v: "Visa à demander au consulat avant le départ", x: "Entrée refusée pour ce passeport",
      }[code] || "À vérifier";
      txt = `<p><strong>${esc(label)}.</strong></p>`;
    }
    if (v.passport !== "ZZ") txt += `<p class="hint">Source : ${esc(data.source)}. Les règles changent : vérifie toujours sur la page officielle avant de réserver.</p>`;
  }
  return `<section class="vy-sec"><h3 class="vy-h3">🛂 Entrée dans le pays</h3>${select}${txt}<p class="vy-links">${links}</p></section>`;
}

const PERMITS = [["", "Choisir…"], ["eee", "Permis européen (UE, EEE, Suisse)"], ["us", "Permis américain"], ["ca", "Permis canadien"], ["gb", "Permis britannique"], ["au", "Permis australien ou néo-zélandais"], ["autre", "Autre permis"]];
const PERMIT_HOME = { us: ["US", "PR", "VI", "GU"], ca: ["CA"], gb: ["GB"], au: ["AU", "NZ"] };
function driveBlock(d) {
  const v = vstate();
  const c = country(d.cc);
  const side = c.side === "G" ? "On conduit à <strong>gauche</strong>." : "On conduit à <strong>droite</strong>.";
  const select = `<label class="vy-select"><span>Mon permis</span><select data-vy-pref="permit">${PERMITS.map(([k, l]) => `<option value="${k}"${(v.permit || "") === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  let rule = "";
  if (v.permit) {
    if ((v.permit === "eee" && c.eee) || (PERMIT_HOME[v.permit] || []).includes(d.cc)) rule = "Le permis national suffit ici.";
    else if (d.cc === "CN") rule = "Un permis étranger, même international, ne permet pas de conduire en Chine continentale : il faut un permis chinois temporaire. Mieux vaut le train ou un chauffeur.";
    else if (d.cc === "JP") rule = "Seul le permis international de la convention de Genève (1949) est accepté, à demander avant le départ dans le pays du permis (certains permis européens passent par une traduction officielle).";
    else if (["US", "PR", "VI", "GU", "CA"].includes(d.cc)) rule = "Le permis national est accepté pour un court séjour ; le permis international (traduction) est conseillé s'il n'est pas en anglais.";
    else rule = "Demande un permis international avant de partir, à présenter avec le permis national : la plupart des loueurs et des polices l'exigent.";
    rule += " Âge minimum chez la plupart des loueurs : 21, avec un supplément en dessous de 25.";
  }
  return `<section class="vy-sec"><h3 class="vy-h3">🚗 Louer une voiture</h3><p>${side}</p>${select}${rule ? `<p>${esc(rule)}</p><p class="hint">Sources : conventions de Genève (1949) et de Vienne (1968) sur la circulation routière, conditions des loueurs. À vérifier auprès du loueur.</p>` : `<p class="hint">Choisis ton permis pour savoir s'il suffit ou s'il faut un permis international. Ce choix reste sur ce téléphone.</p>`}</section>`;
}

function safetyBlock(d) {
  const c = country(d.cc);
  const { lvl, note, us } = levelOf(d);
  const why = us?.why ? [...us.why].map((k) => RISK[k]).filter(Boolean).join(", ") : "";
  const head = !us && !lvl ? "Territoire des États-Unis : pas d'avis aux voyageurs." :
    `Niveau ${lvl} sur 4 (${["", "précautions normales", "prudence accrue", "voyage à reconsidérer", "ne pas y aller"][lvl]})${note ? ` pour cette destination ; pays : niveau ${us ? us.lvl : "?"}` : ""}.`;
  return `<section class="vy-sec vy-sec--safe"><h3 class="vy-h3">Sécurité</h3>
    <p><strong>${esc(head)}</strong>${note ? ` ${esc(note)}` : ""}</p>
    ${why ? `<p>Risques signalés : ${esc(why)}.</p>` : ""}
    ${c.zones ? `<p>${esc(c.zones)}</p>` : ""}
    ${us ? `<p class="hint">Source : avis du Département d'État américain du ${esc(fmtUsDate(us.date))}, relevé le ${esc(fmtUsDate(V().asof))}. France Diplomatie publie sa propre carte des zones (vert, jaune, orange, rouge) : à consulter avant de réserver.</p>` : ""}
    <p class="vy-links">${c.usUrl ? `<a href="${esc(safeUrl(c.usUrl))}" target="_blank" rel="noopener">Avis du Département d'État ↗</a>` : ""}${c.frUrl ? `<a href="${esc(safeUrl(c.frUrl))}" target="_blank" rel="noopener">Conseils aux voyageurs, France Diplomatie ↗</a>` : ""}</p>
  </section>`;
}

const HOME_SITES = [
  ["Où et Quand", "où partir mois par mois, en français", "https://www.ou-et-quand.net/"],
  ["Weather Spark", "le temps jour par jour, toute l'année", "https://weatherspark.com/"],
  ["Climate-Data.org", "tableaux climatiques de chaque ville, en français", "https://fr.climate-data.org/"],
  ["weather2travel", "soleil, pluie et mer, mois par mois", "https://www.weather2travel.com/"],
  ["Holiday-Weather", "moyennes mensuelles et meilleures périodes", "https://www.holiday-weather.com/"],
  ["Climates to Travel", "climat expliqué pays par pays", "https://www.climatestotravel.com/"],
];
const SITES = [
  ["Weather Spark", "courbes jour par jour", "weatherspark"],
  ["Climate-Data.org", "tableau mois par mois", "climate-data.org"],
  ["Où et Quand", "note du mois, en français", "ou-et-quand.net"],
  ["weather2travel", "soleil, mer et pluie par mois", "weather2travel.com"],
];
const searchUrl = (site, q) => `https://www.google.com/search?q=${encodeURIComponent(`${site} ${q}`)}`;

function renderDetail(id) {
  const d = V().dest.find((x) => x.id === id);
  if (!d) { ui.detail = null; return renderOu(); }
  const wt = weights(ui.months);
  const x = { d, ...evaluate(d, wt) };
  const c = x.c;
  const warns = seasonWarnings(d, wt);
  const elsewhere = V().dest.filter((o) => o.cc === d.cc && o.id !== d.id).map((o) => ({ o, c: climate(o, wt) }));
  const fl = flag(d.cc);
  const { lvl } = levelOf(d);
  const dewTxt = dewLabel(c.td);
  return `<article class="vy-detail">
    <button class="btn btn--small vy-back" data-vy-back>← Résultats</button>
    ${lvl >= 4 ? `<p class="vy-safe vy-safe--strong">Sécurité : niveau 4 sur 4, le Département d'État américain demande de ne pas y aller. Détails dans « Sécurité » plus bas.</p>` : lvl === 3 ? `<p class="vy-safe vy-safe--strong">Sécurité : niveau 3 sur 4, voyage à reconsidérer. Détails dans « Sécurité » plus bas.</p>` : ""}
    <h2 class="vy-title">${fl ? `<span aria-hidden="true">${fl}</span> ` : ""}${esc(titleOf(d))}</h2>
    <p class="lede"><strong>Où :</strong> ${esc(d.sit)} · ${esc([...d.types].map((t) => TYPE_LABEL[t]).join(", "))}</p>
    <p class="vy-trip">${d.ground ? `🚆 Depuis New York : ${esc(d.ground)} (${fmtKm(d.km)} km).` : `✈️ Depuis New York (JFK ou Newark) jusqu'à <strong>${esc(d.iata)}</strong> : ${fmtKm(d.km)} km, ${esc(flightTxt(d))}.${d.last ? `<br>🚆 Ensuite : ${esc(d.last)}.` : ""}`}<br>💵 Sur place : ${PRICE[d.price]} (${esc(PRICE_TXT[d.price])}).</p>
    <h3 class="vy-h3">${esc(cap(monthsLabel(ui.months)))}, en moyenne ${badge(x)}</h3>
    <table class="vy-table">
      <tr><td>☀️ Soleil</td><td>${round(c.sun)} h par jour</td></tr>
      <tr><td>🌦️ Jours de pluie</td><td>${round(c.rd * wt.n)} par mois avec au moins 1 mm, ${round(c.rr)} mm au total (risque ${rainLabel(rdEff(c))}${c.rd > rdEff(c) + 0.1 ? ", surtout des averses brèves" : ""})</td></tr>
      <tr><td>🌡️ Températures</td><td>${round(c.tx)}° au maximum l'après-midi, ${round(c.tn)}° au minimum la nuit</td></tr>
      ${c.sst != null && d.types.includes("p") ? `<tr><td>🌊 Mer</td><td>${round(c.sst)}° : ${swimLabel(c.sst)}</td></tr>` : ""}
      <tr><td>💧 Humidité</td><td>${round(c.rh)} % (${dewTxt})</td></tr>
      <tr><td>🌬️ Vent</td><td>${round(c.ws)} km/h en journée (${windLabel(c.ws)})</td></tr>
      ${c.sn > 0.02 ? `<tr><td>❄️ Jours de neige</td><td>${Math.max(1, round(c.sn * wt.n))} par mois</td></tr>` : ""}
    </table>
    ${warns.map((w) => `<p class="vy-warn">${esc(w)}</p>`).join("")}
    ${d.types.includes("p") ? `<section class="vy-sec"><h3 class="vy-h3">🏖️ Se baigner</h3>
      ${c.sst != null ? `<p><strong>${esc(cap(swimLabel(c.sst)))}</strong> : mer à ${round(c.sst)}° en moyenne ${esc(monthsLabel(ui.months))}.</p>` : `<p>Pas de mesure de la mer pour ce lieu.</p>`}
      ${seaRisks(d, wt).map(([t, src]) => `<p class="vy-warn">${esc(t)} <small>(source : ${esc(src)})</small></p>`).join("")}
      <p class="hint">Partout : se baigner face aux postes de secours et suivre les drapeaux (vert : baignade surveillée ; jaune : prudence ; rouge : interdite). Prise dans un courant, nager parallèlement à la plage pour en sortir (National Weather Service, États-Unis).</p></section>` : ""}
    <h3 class="vy-h3">Mois par mois</h3>
    ${monthTable(d, wt)}
    ${bookBlock(d)}
    ${elsewhere.length ? `<section class="vy-sec vy-sec--else"><h3 class="vy-h3">Ailleurs ${esc(d.cc === "US" ? "aux États-Unis" : `· ${country(d.cc).name}`)} à la même saison</h3><ul>${elsewhere.map(({ o, c: oc }) => `<li><button class="linkish" data-vy-open="${esc(o.id)}"><b>${esc(o.name)}</b></button> (${esc(o.sit)}) : ${round(oc.tx)}° / ${round(oc.tn)}°, pluie ${rainLabel(rdEff(oc))}${o.types.includes("p") && oc.sst != null ? `, mer ${round(oc.sst)}°` : ""}</li>`).join("")}</ul></section>` : ""}
    ${safetyBlock(d)}
    ${visaBlock(d)}
    ${driveBlock(d)}
    <section class="vy-sec"><h3 class="vy-h3">Le détail sur les sites spécialisés</h3>
      ${SITES.map(([n, s, q]) => `<a class="vy-site" href="${esc(searchUrl(q, d.name))}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(s)}</small></span>↗</a>`).join("")}
    </section>
    <p class="hint">Météo : normales 1991-2020 de la réanalyse ERA5 (Copernicus, ECMWF), via Open-Meteo, licence CC BY 4.0 ; moyennes sur une maille d'environ 25 km, donc un peu lissées en montagne et sur les petites îles (souvent 1 à 3° de moins que sur la plage). Heures de soleil : estimation tirée du rayonnement, plutôt optimiste sous les tropiques. Mer : ERA5, moyennes 2025-2026.</p>
  </article>`;
}

function renderOu() {
  if (ui.detail) return renderDetail(ui.detail);
  return `${renderForm()}${renderList()}`;
}

/* ---------- Ma valise ---------- */
export const VALISE = [
  { sec: "Avant de partir", todo: true, items: [
    ["t-checkin", "Enregistrement en ligne", "24 à 48 h avant le vol"],
    ["t-cles", "Donner un double des clés à quelqu'un"],
    ["t-passeport", "Vérifier la validité du passeport", "souvent 6 mois après le retour"],
    ["t-visa", "Visa ou autorisation électronique si besoin", "voir la fiche du pays"],
    ["t-assurance", "Assurance voyage et santé"],
    ["t-banque", "Carte bancaire activée pour l'étranger"],
    ["t-hors-ligne", "Billets et cartes hors ligne dans le téléphone"],
    ["t-maison", "Frigo vidé, poubelles sorties, plantes arrosées"],
    ["t-debrancher", "Appareils débranchés, fenêtres fermées"],
    ["t-mail", "Réponse automatique des e-mails"],
    ["t-etiquettes", "Étiquettes de bagage posées", "nom et numéro de téléphone, sur chaque bagage"],
  ] },
  { sec: "Papiers et argent", items: [
    ["passeport", "Passeport"], ["identite", "Pièce d'identité"], ["cb", "Carte bancaire et une carte de secours"],
    ["liquide", "Un peu de liquide"], ["billets", "Cartes d'embarquement"], ["permis", "Permis de conduire (et permis international)"],
    ["copie", "Copie du passeport", "photo dans le téléphone"],
  ] },
  { sec: "Clés", items: [["cles-maison", "Clés de la maison"], ["cles-autres", "Clés des autres lieux", "bureau, voiture, chez quelqu'un…"]] },
  { sec: "Électronique", items: [
    ["tel", "Téléphone et chargeur"], ["ordi", "Ordinateur et chargeur"],
    ["batterie", "Batterie externe", "en cabine seulement, jamais en soute", true],
    ["airtag", "AirTag (ou autre traceur) dans chaque bagage", "pour retrouver une valise égarée"],
    ["adaptateur", "Adaptateur de prise"], ["ecouteurs", "Écouteurs"],
  ] },
  { sec: "Toilette et santé", items: [
    ["lunettes", "Lunettes"], ["lunettes-soleil", "Lunettes de soleil"], ["medicaments", "Médicaments habituels et ordonnance"],
    ["toilette", "Produits de toilette", "liquides en cabine : 100 ml maximum par flacon"], ["solaire", "Crème solaire"], ["brosse", "Brosse à dents"], ["dentifrice", "Dentifrice"], ["brosse-cheveux", "Brosse à cheveux"], ["antimoustique", "Anti-moustique", "en spray de 100 ml maximum en cabine"],
  ] },
  { sec: "Vêtements", items: [
    ["vetements", "Vêtements"], ["sous-vetements", "Sous-vêtements"], ["maillot", "Maillot de bain"], ["tongs", "Tongs"], ["chapeau", "Chapeau"], ["pyjama", "Pyjama"],
    ["chaussures", "Chaussures de marche"], ["pull", "Un pull ou une veste pour l'avion"],
  ] },
  { sec: "Kit 24 h si la valise est perdue", items: [
    ["k-change", "Sous-vêtements et un haut de rechange", "en cabine : sac à dos ou sac à main", true],
    ["k-medoc", "Médicaments pour 24 h au moins", "en cabine", true],
    ["k-chargeur", "Chargeur de téléphone", "en cabine", true],
    ["k-lunettes", "Lentilles ou lunettes de rechange", "en cabine", true],
    ["k-trousse", "Mini trousse : brosse à dents, dentifrice, déodorant", "flacons de 100 ml maximum", true],
    ["k-copies", "Copies des papiers", "passeport, réservations, assurance", true],
  ] },
  { sec: "Confort du vol", items: [
    ["gourde", "Gourde vide", "à remplir après la sécurité"],
    ["lecture", "De la lecture", "livre, liseuse ou magazines"],
    ["chewing", "Chewing-gum", "pour les oreilles au décollage et à l'atterrissage"],
    ["piquenique", "Pique-nique sans gluten pour le trajet", "en cabine ; le solide passe la sécurité, pas les liquides", true], ["masque", "Masque et bouchons d'oreilles"], ["stylo", "Un stylo", "pour les formulaires d'arrivée"],
  ] },
];
const BAGS = [["v", "🧳", "valise"], ["d", "🎒", "sac à dos"], ["m", "👜", "sac à main"]];

function valiseItems() {
  const v = vstate().valise;
  const hidden = new Set(v.hidden);
  return VALISE.map((s) => ({
    ...s,
    items: [
      ...s.items.filter(([id]) => !hidden.has(id)).map(([id, text, note, cabinOnly]) => ({ id, text, note, cabinOnly, custom: false })),
      ...v.custom.filter((c) => c.sec === s.sec).map((c) => ({ id: c.id, text: c.text, custom: true })),
    ],
  }));
}

function renderValise() {
  const v = vstate().valise;
  const secs = valiseItems();
  const all = secs.flatMap((s) => s.items.map((it) => ({ it, todo: s.todo })));
  const done = all.filter(({ it, todo }) => (todo ? v.done[it.id] : v.where[it.id])).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  return `<section class="vy-valise">
    <h2 class="section-title">Partir sans rien oublier</h2>
    <div class="vy-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${done}"><span style="width:${pct}%"></span></div>
    <p class="hint">${done} sur ${all.length} · touche où tu ranges chaque chose : 🧳 valise, 🎒 sac à dos, 👜 sac à main. La liste reste sur ce téléphone.</p>
    ${secs.map((s) => `<h3 class="vy-h3">${esc(s.sec)}</h3><div class="vy-cl">${s.items.map((it) => {
      const isDone = s.todo ? !!v.done[it.id] : !!v.where[it.id];
      return `<div class="vy-it${isDone ? " is-done" : ""}"><span class="vy-it__t">${esc(it.text)}${it.note ? `<small>${it.cabinOnly ? "⚠️ " : ""}${esc(it.note)}</small>` : ""}</span>
        ${s.todo ? `<button class="vy-bx vy-bx--todo${isDone ? " is-on" : ""}" data-vy-todo="${esc(it.id)}" aria-pressed="${isDone}">${isDone ? "✓ fait" : "à faire"}</button>`
          : BAGS.map(([k, icon, label]) => {
            const off = it.cabinOnly && k === "v";
            const on = v.where[it.id] === k;
            return `<button class="vy-bx${on ? " is-on" : ""}" data-vy-bag="${esc(it.id)}" data-k="${k}" aria-pressed="${on}" aria-label="${esc(it.text)} : ${label}"${off ? " disabled" : ""}>${icon}</button>`;
          }).join("")}
        <button class="vy-del" data-vy-del="${esc(it.id)}" data-custom="${it.custom ? 1 : 0}" aria-label="Retirer « ${esc(it.text)} » de ma liste">×</button></div>`;
    }).join("")}</div>`).join("")}
    ${ui.adding ? `<form class="vy-add" data-vy-addform>
        <label><span>Ce que je veux ajouter</span><input name="text" maxlength="120" required autocomplete="off"></label>
        <label><span>Dans quelle partie</span><select name="sec">${VALISE.map((s) => `<option>${esc(s.sec)}</option>`).join("")}</select></label>
        <div class="vy-add__btns"><button class="btn btn--primary btn--small" type="submit">Ajouter</button><button class="btn btn--small" type="button" data-vy-addcancel>Annuler</button></div>
      </form>` : `<button class="vy-addbtn" data-vy-add>＋ Ajouter un élément</button>`}
    <div class="vy-reset">
      <button class="btn btn--small" data-vy-reset>↺ Tout décocher pour le prochain voyage</button>
      ${v.hidden.length ? `<button class="btn btn--small" data-vy-restore>Remettre les ${v.hidden.length} élément${v.hidden.length > 1 ? "s" : ""} retiré${v.hidden.length > 1 ? "s" : ""}</button>` : ""}
    </div>
  </section>`;
}

/* ---------- Rendu et événements ---------- */
export function renderVoyage() {
  if (!voyageReady() && ui.tab === "ou") return `<div class="vy-tabs">${tabs()}</div><p class="lede" id="vy-loading">Chargement des destinations…</p>`;
  return `<div class="vy-tabs">${tabs()}</div><div id="vy-body">${ui.tab === "ou" ? renderOu() : renderValise()}</div>`;
}
function tabs() {
  return [["ou", "Où partir ?"], ["valise", "Ma valise"]].map(([k, l]) => `<button class="vy-tab${ui.tab === k ? " is-on" : ""}" data-vy-tab="${k}" aria-pressed="${ui.tab === k}">${l}</button>`).join("");
}

export function bindVoyage(root, redraw) {
  const body = () => root.querySelector("#vy-body");
  const refresh = (scrollTop = false) => {
    const el = body();
    if (!el) { redraw(); return; }
    el.innerHTML = ui.tab === "ou" ? renderOu() : renderValise();
    root.querySelectorAll(".vy-tab").forEach((b) => { const on = b.dataset.vyTab === ui.tab; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    if (scrollTop) root.querySelector(".vy-tabs")?.scrollIntoView({ block: "start" });
  };
  const refreshList = () => {
    const el = root.querySelector(".vy-results");
    if (el) el.outerHTML = renderList(); else refresh();
  };
  if (!voyageReady()) {
    loadVoyage().then(() => redraw()).catch(() => {
      const el = root.querySelector("#vy-loading");
      if (el) el.textContent = "Les destinations n'ont pas pu se charger. Connecte-toi une fois à Internet, puis rouvre la rubrique.";
    });
  }
  root.onclick = (e) => {
    const t = e.target.closest("button, summary");
    if (!t) return;
    const v = vstate();
    if (t.dataset.vyTab) { ui.tab = t.dataset.vyTab; if (ui.tab === "ou" && !voyageReady()) { redraw(); return; } refresh(); return; }
    if (t.dataset.vyMonth != null) {
      const m = Number(t.dataset.vyMonth);
      if (ui.months.includes(m)) { if (ui.months.length > 1) ui.months = ui.months.filter((x) => x !== m); }
      else ui.months = [...ui.months, m];
      root.querySelectorAll("[data-vy-month]").forEach((b) => { const on = ui.months.includes(Number(b.dataset.vyMonth)); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
      refreshList(); return;
    }
    if (t.dataset.vySet) {
      const k = t.dataset.vySet, val = t.dataset.v;
      ui[k] = ["vol", "budget"].includes(k) ? Number(val) : val;
      if (k === "envie" || k === "zone") { const f = root.querySelector(".vy-form"); if (f) f.outerHTML = renderForm(); refreshList(); if (val === "autre") root.querySelector("[data-vy-q]")?.focus(); return; }
      t.parentElement.querySelectorAll(".chip").forEach((b) => { const on = b === t; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
      refreshList(); return;
    }
    if (t.dataset.vyOpen) { ui.detail = t.dataset.vyOpen; refresh(true); return; }
    if (t.hasAttribute("data-vy-back")) { ui.detail = null; refresh(true); return; }
    if (t.tagName === "SUMMARY") {
      const fold = t.parentElement.dataset.vyFold;
      if (fold) { e.preventDefault(); ui[fold] = !ui[fold]; refreshList(); }
      return;
    }
    if (t.dataset.vyTodo) { v.valise.done[t.dataset.vyTodo] = !v.valise.done[t.dataset.vyTodo]; if (!v.valise.done[t.dataset.vyTodo]) delete v.valise.done[t.dataset.vyTodo]; save(); refresh(); return; }
    if (t.dataset.vyBag) {
      const id = t.dataset.vyBag;
      if (v.valise.where[id] === t.dataset.k) delete v.valise.where[id]; else v.valise.where[id] = t.dataset.k;
      save(); refresh(); return;
    }
    if (t.dataset.vyDel) {
      const id = t.dataset.vyDel, snap = JSON.stringify(v.valise);
      if (t.dataset.custom === "1") v.valise.custom = v.valise.custom.filter((c) => c.id !== id);
      else if (!v.valise.hidden.includes(id)) v.valise.hidden.push(id);
      delete v.valise.where[id]; delete v.valise.done[id];
      save(); refresh();
      undoToast("Retiré de la liste", () => { v.valise = JSON.parse(snap); save(); refresh(); });
      return;
    }
    if (t.hasAttribute("data-vy-add")) { ui.adding = true; refresh(); root.querySelector(".vy-add input")?.focus(); return; }
    if (t.hasAttribute("data-vy-addcancel")) { ui.adding = false; refresh(); return; }
    if (t.hasAttribute("data-vy-reset")) {
      if (!confirm("Tout décocher pour le prochain voyage ? Tes ajouts restent dans la liste.")) return;
      v.valise.done = {}; v.valise.where = {}; save(); refresh(); return;
    }
    if (t.hasAttribute("data-vy-restore")) { v.valise.hidden = []; save(); refresh(); return; }
  };
  root.onsubmit = (e) => {
    const f = e.target.closest("[data-vy-addform]");
    if (!f) return;
    e.preventDefault();
    const text = f.elements.text.value.trim().slice(0, 120);
    if (!text) return;
    const v = vstate();
    v.valise.custom.push({ id: `c${Date.now().toString(36)}`, text, sec: f.elements.sec.value });
    ui.adding = false; save(); refresh();
  };
  root.onchange = (e) => {
    const el = e.target;
    if (el.dataset.vyPref) {
      const v = vstate();
      if (el.value) v[el.dataset.vyPref] = el.value; else delete v[el.dataset.vyPref];
      save(); refresh(); return;
    }
  };
  root.oninput = (e) => {
    if (!e.target.hasAttribute("data-vy-q")) return;
    ui.q = e.target.value.slice(0, 60);
    refreshList();
  };
}
