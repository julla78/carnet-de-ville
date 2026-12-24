/* ==========================================================================
   Accueil :
   - la date du jour à New York ;
   - quatre raccourcis colorés : À venir (cette semaine mise en valeur, puis la suite ; la liste s'ouvre
     dessous, en colonne), Les clés de l'actu,
     Autour de moi en direct et Demande à l'IA (de simples liens) ;
   - la sélection « Amis de passage » (ouverte depuis « Faire visiter New York ») ;
   - le passeport de Mon Carnet.
   Retirés : Ce soir, Quel jour quelle heure (= Chercher), Autour de moi (= onglet Carte),
   Amis de passage (= famille « Faire visiter New York »).
   ========================================================================== */
import { hoodLabel, hoodsOf, hoodCounts, BOROS } from "./hoods.js";
import { allPlaces, ref } from "./data.js";
import { carnet, peek, save } from "./store.js";
import { walkLabel } from "./trajet.js";
import { esc, mapsUrl, shareText, copyText } from "./util.js";
import { flagSvg, COUNTRIES, countryCodes } from "./flags.js";
import { bindAgenda, agendaLists, eventChip } from "./agenda.js";
import { canEat } from "./filters.js";
import { openPlan } from "./plan.js";

const sheet = () => document.getElementById("sheet");
const SKIP = new Set(["Billets & loteries", "Supermarché", "Supermarché pas cher", "Supermarché bio", "Pharmacie & droguerie", "Grand magasin", "Déco & maison", "Ustensiles de cuisine", "Poste & colis", "Clinique sans rendez-vous", "Urgences de l'hôpital", "Banque & distributeur", "Pressing & retouches", "Cordonnier & clés", "Quincaillerie", "Réparation de téléphone", "Papeterie & impression", "Opticien", "Fleuriste"]);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const done = (p) => Boolean(peek(p.id)?.done);

/* ---------- Saison en cours ---------- */
export function currentSeason(d = new Date()) {
  const m = d.getMonth();
  return m <= 1 || m === 11 ? "Hiver" : m <= 4 ? "Printemps" : m <= 7 ? "Été" : "Automne";
}
/* ---------- Date en haut de l'accueil (v2.20) : le jour à New York, puis la météo (un lien : la page officielle est à jour, l'appli n'appelle aucun service). ---------- */
export function renderIntro(d = new Date()) {
  let date;
  try {
    date = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long" }).format(d);
  } catch { date = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }
  return `<div class="intro__row"><p class="intro__date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</p>
    <a class="intro__meteo" href="https://forecast.weather.gov/MapClick.php?lat=40.7142&amp;lon=-74.0059&amp;unit=1" target="_blank" rel="noopener noreferrer">🌤️ Météo en direct <span aria-hidden="true">↗</span></a></div>`;
}


/* ---------- Cette semaine : 3 idées et un créneau à caler ----------
   Les mêmes idées toute la semaine (tirage fixé par le numéro de semaine),
   « Trois autres idées » en propose d'autres. Décider d'avance du jour et de
   l'heure aide à passer à l'acte : le bouton prépare le rendez-vous (.ics). */
let weekShift = 0;
const tagged = (p, t) => (p.tags || []).includes(t);
function weekNumber(d = new Date()) { return Math.floor((d - new Date(2026, 0, 5)) / 6048e5); }
function seeded(list, seed) {
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return list.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
}
function weekPicks() {
  const s = currentSeason();
  const base = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !done(p) && !tagged(p, "Pour les amis") &&
    !tagged(p, "Incontournable") && p.placeType !== "Comédie musicale" && (!p.seasons?.length || p.seasons.includes(s)));
  const learn = base.filter((p) => p.category === "Cours & Ateliers");
  const seed = weekNumber() * 7 + weekShift;
  const groups = [
    ["Apprendre", [...learn.filter((p) => tagged(p, "En série")), ...learn]],   // les cours en série comptent double
    ["Sortir", base.filter((p) => ["Danse & Musique", "Théâtre & Spectacles", "Musées & Art", "Cinéma"].includes(p.category))],
    ["Manger", base.filter((p) => p.category === "Restaurants & Cafés" && canEat(p))],
  ];
  return groups.map(([k, list], i) => ({ k, p: seeded(list, seed + i * 101)[0] })).filter((x) => x.p);
}
function renderWeek() {
  const picks = weekPicks();
  return `<div class="week" id="week">
    <h3 class="strip__title">Trois idées pour la semaine</h3>
    <div class="week__list">${picks.map(({ k, p }) => `
      <div class="week__item">
        <button class="pick" data-open="${esc(p.id)}">
          <span class="kicker">${esc(k)} · ${esc(p.cuisine || p.placeType || p.category)}</span>
          <span class="pick__name">${esc(p.name)}</span>
          <span class="pick__meta">${esc([hoodLabel(p), walkLabel(p)].filter(Boolean).join(" · "))}</span>
        </button>
        <button class="btn btn--ghost btn--small week__plan" data-plan="${esc(p.id)}">📅 Je le cale</button>
      </div>`).join("")}</div>
    <button class="linklike week__again" data-week-again>Trois autres idées</button>
  </div>`;
}

/* « Je le cale » : sélecteur partagé (js/plan.js). */
function plan(id) {
  const p = allPlaces().find((x) => x.id === id);
  if (p) openPlan({ id: p.id, name: p.name, address: p.address, hours: p.hours, details: [p.hours, p.booking].filter(Boolean).join(" · ") });
}

/* ---------- Encadrés colorés de l'accueil ----------
   À venir, Autour de moi en direct, Demande à l'IA : FERMÉS au départ ; toucher l'encadré ouvre sa
   liste juste en dessous (en colonne), le retoucher la referme. « Les clés de l'actu » ouvre l'onglet de la conversation. */
let agTab = null;
const DAY = 86400000;
/* « Autour de moi en direct » et « Demande à l'IA » : de simples liens, rien n'est transmis (ni position, ni référent). */
const LIENS = {
  cartes: [
    ["🚇", "Citymapper", "Trajets, métro et bus en direct", "https://citymapper.com/nyc"],
    ["📍", "Google Maps", "Tout ce qu'il y a autour", "https://www.google.com/maps/@?api=1&map_action=map"],
    ["🍽️", "The Infatuation", "Appli gratuite : la carte des bons restos", "https://apps.apple.com/us/app/the-infatuation/id465685575"],
    ["🗝️", "Atlas Obscura", "La carte des lieux insolites", "https://www.atlasobscura.com/things-to-do/new-york#map"],
    ["📖", "Resy", "Réserver une table", "https://resy.com/cities/new-york-ny"],
  ],
  ia: [
    ["✨", "Gemini", "", "https://gemini.google.com/"],
    ["💬", "Claude", "", "https://claude.ai/"],
    ["🔎", "Perplexity", "Cite ses sources", "https://www.perplexity.ai/"],
    ["🤖", "ChatGPT", "", "https://chatgpt.com/"],
  ],
};
function liensHtml(id) {
  return `<div class="strip" role="list" aria-label="${esc(SHORTCUTS.find(([x]) => x === id)[1])}">${LIENS[id].map(([ic, t, sub, u]) => `
        <div role="listitem"><a class="strip__item direct" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="direct__ic" aria-hidden="true">${ic}</span><span><span class="strip__name">${esc(t)}</span>${sub ? `<span class="direct__s">${esc(sub)}</span>` : ""}</span><span class="direct__go" aria-hidden="true">↗</span></a></div>`).join("")}</div>`;
}
function panelHtml(id) {
  if (LIENS[id]) return liensHtml(id);
  const { now, soon } = agendaLists();
  const t0 = new Date(); t0.setHours(12, 0, 0, 0);
  const inDays = ({ n }) => (n.sort - t0) / DAY;
  const week = [...now, ...soon.filter((x) => inDays(x) <= 7)];
  const later = soon.filter((x) => inDays(x) > 7);
  const list = (evs, vide) => evs.map(eventChip).join("") || `<p class="hint">${vide}</p>`;
  return `
      <section class="venir venir--now" aria-labelledby="venir-now">
        <h3 class="venir__h" id="venir-now">Cette semaine</h3>
        <div class="strip" role="list" aria-labelledby="venir-now">${list(week, "Rien d'annoncé cette semaine.")}</div>
      </section>
      <section class="venir" aria-labelledby="venir-next">
        <h3 class="venir__h" id="venir-next">Ensuite</h3>
        <div class="strip" role="list" aria-labelledby="venir-next">${list(later, "Rien d'annoncé pour l'instant : l'agenda de l'année montre la suite.")}</div>
      </section>`;
}
const SHORTCUTS = [
  ["soon", "À venir", "Cette semaine, et la suite", "marigold"],
  ["cartes", "Autour de moi en direct", "Trajets, restos, insolite", "indigo"],
  ["ia", "Demande à l'IA", "Gemini, Claude et d'autres", "hibiscus"],
];
const tile = (x) => {
  const [id, t, sub, c] = SHORTCUTS.find(([k]) => k === x);
  return `<button class="envie envie--${c}" aria-expanded="${id === agTab}" aria-controls="hs-panel" data-agtab="${id}"><span class="envie__t">${esc(t)}</span><span class="envie__s">${esc(sub)}</span></button>`;
};
const panelInner = () => (agTab ? `${panelHtml(agTab)}
      <button type="button" class="linklike homeshort__up" data-part="homeshort">↑ Revenir aux encadrés</button>` : "");
export function renderShortcuts() {
  return `
    <section class="homeshort ${agTab ? "is-open" : ""}" id="homeshort" aria-label="Raccourcis">
      <div class="envies__grid">
        ${tile("soon")}
        <a class="envie envie--jade" href="#r-conversation" data-gopart="conversation:moment"><span class="envie__t">Les clés de l'actu</span><span class="envie__s">France, monde, New York</span></a>
        ${tile("cartes")}
        ${tile("ia")}
      </div>
      <div class="homeshort__panel ${agTab ? `homeshort__panel--${SHORTCUTS.find(([x]) => x === agTab)[3]}` : ""}" id="hs-panel" ${agTab ? "" : "hidden"}>${panelInner()}</div>
      <a class="btn agenda-all" href="#agenda">📅 Tout l'agenda de l'année <span aria-hidden="true">→</span></a>
    </section>`;
}
function selectTab(root, id) {
  agTab = agTab === id ? null : id; // retoucher l'encadré ouvert le referme
  root.classList.toggle("is-open", Boolean(agTab));
  root.querySelectorAll("[data-agtab]").forEach((t) => t.setAttribute("aria-expanded", t.dataset.agtab === agTab));
  const panel = root.querySelector("#hs-panel");
  panel.hidden = !agTab;
  panel.className = `homeshort__panel ${agTab ? `homeshort__panel--${SHORTCUTS.find(([x]) => x === agTab)[3]}` : ""}`;
  panel.innerHTML = panelInner();
  bindAgenda(root);
}

/* ---------- Feuilles ---------- */
function openSheet(html, bind) {
  sheet().innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">×</button>${html}</div>`;
  sheet().onclick = (e) => {
    if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
    bind?.(e);
  };
  if (!sheet().open) sheet().showModal();
}

/* ---------- Passeport (Mon Carnet) ---------- */
export function renderPassport() {
  const all = allPlaces();
  const doneList = all.filter(done);
  // v2.96 (doublon n° 8) : un tampon par borough, avec les vrais quartiers (mêmes noms que « Où ? »).
  const { boros } = hoodCounts(all);
  const hoodsDone = new Map(BOROS.map((b) => [b, new Set()]));
  for (const p of doneList) for (const [h, b] of hoodsOf(p)) if (h && hoodsDone.has(b)) hoodsDone.get(b).add(h);
  const stamps = BOROS.filter((b) => boros.get(b).hoods.size).map((b) => {
    const got = [...hoodsDone.get(b)].sort((x, y) => x.localeCompare(y, "fr"));
    return `<div class="stamp ${got.length ? "is-inked" : ""}">
      <span class="stamp__name">${esc(b)} · ${got.length}/${boros.get(b).hoods.size}</span>
      ${got.length ? `<span class="stamp__places">${got.map(esc).join(" · ")}</span>` : ""}
    </div>`;
  }).join("");
  // Un tampon par pays : une fiche « IT+US » compte pour l'Italie et les États-Unis ; « INTL » ne compte pas.
  const codesOf = (p) => (p.country === "INTL" ? [] : countryCodes(p.country).filter((c) => c !== "US"));
  const countries = [...new Set(ref.places.flatMap(codesOf))];
  const flags = countries.map((c) => {
    const got = doneList.some((p) => codesOf(p).includes(c));
    return `<span class="passport__flag ${got ? "is-inked" : ""}" >${flagSvg(c)}<small>${esc(COUNTRIES[c]?.name || c)}</small></span>`;
  }).join("");
  const zonesDone = [...hoodsDone.values()].reduce((n, x) => n + x.size, 0);
  const zonesAll = [...boros.values()].reduce((n, x) => n + x.hoods.size, 0);
  const flagsDone = countries.filter((c) => doneList.some((p) => codesOf(p).includes(c))).length;
  // v2.52 : replié par défaut, dans « Ce que j'ai vécu ».
  return `
    <details class="passport">
      <summary>Passeport de New York · ${zonesDone} quartier${zonesDone > 1 ? "s" : ""} sur ${zonesAll}, ${flagsDone} pays à table</summary>
      <p class="hint">Un quartier s'allume quand tu notes « J'y suis allée » sur une de ses adresses.</p>
      <div class="stamps">${stamps}</div>
      <h3>Le tour du monde à table</h3>
      <div class="passport__flags">${flags}</div>
    </details>`;
}
/* ---------- Liaison ---------- */
export function bindEnvies(root) {
  bindAgenda(root);
  const box = root.querySelector(".homeshort");
  if (!box) return;
  box.addEventListener("click", (e) => {
    const t = e.target.closest("[data-agtab]"); if (t) return selectTab(box, t.dataset.agtab);
    const pl = e.target.closest("[data-plan]"); if (pl) return plan(pl.dataset.plan);
    if (e.target.closest("[data-week-again]")) { weekShift += 1; box.querySelector("#week").outerHTML = renderWeek(); }
  });
}
