/* ==========================================================================
   Accueil (v2.52, demande de Julie : « l'accueil est fouillis ») :
   - la date du jour à New York ;
   - quatre raccourcis colorés (choix de Julie) : Cette semaine (agenda des 7 jours +
     3 idées « Je le cale »), À venir (agenda des semaines suivantes), De saison,
     J'ai de la visite (famille « Faire visiter New York ») ; la liste s'ouvre dessous ;
   - la sélection « Amis de passage » (ouverte depuis « Faire visiter New York ») ;
   - le passeport de Mon Carnet.
   Retirés : Ce soir, Quel jour quelle heure (= Chercher), Autour de moi (= onglet Carte),
   Amis de passage (= famille « Faire visiter New York »).
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { allPlaces, ZONES, ref } from "./data.js";
import { carnet, peek, save } from "./store.js";
import { esc, mapsUrl, shareText, copyText } from "./util.js";
import { flagSvg, COUNTRIES, countryCodes } from "./flags.js";
import { bindAgenda, agendaLists, eventChip } from "./agenda.js";
import { canEat } from "./filters.js";
import { openPlan } from "./plan.js";

const sheet = () => document.getElementById("sheet");
const SKIP = new Set(["Billets & loteries", "Supermarché", "Supermarché pas cher", "Supermarché bio", "Pharmacie & droguerie", "Grand magasin", "Déco & maison", "Ustensiles de cuisine"]);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const done = (p) => Boolean(peek(p.id)?.done);

/* ---------- Saison en cours ---------- */
export function currentSeason(d = new Date()) {
  const m = d.getMonth();
  return m <= 1 || m === 11 ? "Hiver" : m <= 4 ? "Printemps" : m <= 7 ? "Été" : "Automne";
}
const SEASON_TYPES = {
  Hiver: ["Musée & galerie", "Spa & piscine", "Café", "Librairie", "Théâtre & scène", "Théâtre immersif", "Boulangerie & pâtisserie", "Danse & musique live"],
  Printemps: ["Parc & jardin", "Balade & itinéraire", "Friperie & vintage", "Marché & épicerie"],
  Été: ["Plage", "Parc & jardin", "Balade & itinéraire", "Spa & piscine"],
  Automne: ["Parc & jardin", "Balade & itinéraire", "Musée & galerie", "Café"],
};
function seasonal() {
  const s = currentSeason();
  const list = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !(p.tags || []).includes("Pour les amis") &&
    (p.seasons?.includes(s) || (!p.seasons?.length && SEASON_TYPES[s].includes(p.placeType))));
  // D'abord les adresses vraiment saisonnières (champ seasons), puis les types de lieux de la saison.
  const strict = list.filter((p) => p.seasons?.includes(s));
  return { s, list: [...shuffle(strict), ...shuffle(list.filter((p) => !strict.includes(p)))].slice(0, 10) };
}

/* ---------- Date en haut de l'accueil (v2.20) : le jour à New York, rien d'autre. ---------- */
export function renderIntro(d = new Date()) {
  let date;
  try {
    date = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long" }).format(d);
  } catch { date = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }
  return `<p class="intro__date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</p>`;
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
          <span class="pick__meta">${esc([hoodLabel(p), p.walk103 != null ? `≈ ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" · "))}</span>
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

/* ---------- Quatre raccourcis colorés + la liste qui s'ouvre dessous (v2.52) ----------
   Choix de Julie : Cette semaine, À venir, De saison, J'ai de la visite.
   Les trois premiers ouvrent leur liste juste en dessous (pas de doublon avec un
   bandeau Agenda) ; « J'ai de la visite » mène à la famille « Faire visiter New York ». */
let agTab = "week";
const DAY = 86400000;
function panelHtml(id) {
  const { now, soon } = agendaLists();
  const t0 = new Date(); t0.setHours(12, 0, 0, 0);
  const inDays = ({ n }) => (n.sort - t0) / DAY;
  if (id === "week") {
    const evs = [...now, ...soon.filter((x) => inDays(x) <= 7)];
    return `${evs.length ? `<div class="strip" role="list" aria-label="Événements de la semaine">${evs.map(eventChip).join("")}</div>` : ""}${renderWeek()}`;
  }
  if (id === "soon") {
    const evs = soon.filter((x) => inDays(x) > 7);
    return `<div class="strip" role="list" aria-label="Événements des semaines qui viennent">${evs.slice(0, 6).map(eventChip).join("") || `<p class="hint">Rien d'annoncé dans les semaines qui viennent : l'agenda de l'année montre la suite.</p>`}</div>
      `;
  }
  const { s, list } = seasonal();
  return `<div class="strip" role="list" aria-label="De saison, ${esc(s.toLowerCase())}">${list.map((p) => `
      <button class="strip__item" role="listitem" data-open="${esc(p.id)}">
        <span class="strip__name">${esc(p.name)}</span>
        <span class="strip__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc(p.cuisine || p.placeType || p.category)}</span>
      </button>`).join("")}</div>`;
}
const SHORTCUTS = [
  ["week", "Cette semaine", "Agenda et trois idées", "marigold"],
  ["soon", "À venir", "Les prochaines semaines", "hibiscus"],
  ["season", "De saison", "Ce qui se vit maintenant", "jade"],
];
export function renderShortcuts() {
  return `
    <section class="homeshort" aria-label="Raccourcis">
      <div class="envies__grid" role="tablist" aria-label="Que faire ?">
        ${SHORTCUTS.map(([id, t, sub, c]) => `<button class="envie envie--${c}" role="tab" id="hs-${id}" aria-controls="hs-panel" aria-selected="${id === agTab}" tabindex="${id === agTab ? 0 : -1}" data-agtab="${id}"><span class="envie__t">${esc(t)}</span><span class="envie__s">${esc(sub)}</span></button>`).join("")}
        <button class="envie envie--indigo envie--go" data-jump="fam-visite"><span class="envie__t">J'ai de la visite <span aria-hidden="true">↗</span></span><span class="envie__s">Programme, monuments, quartiers</span></button>
      </div>
      <div class="homeshort__panel homeshort__panel--${(SHORTCUTS.find(([id]) => id === agTab) || SHORTCUTS[0])[3]}" id="hs-panel" role="tabpanel" aria-labelledby="hs-${agTab}">${panelHtml(agTab)}</div>
      <a class="btn agenda-all" href="#agenda">📅 Tout l'agenda de l'année <span aria-hidden="true">→</span></a>
    </section>`;
}
function selectTab(root, id, focus) {
  agTab = id;
  root.querySelectorAll("[data-agtab]").forEach((t) => {
    const on = t.dataset.agtab === id;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  const panel = root.querySelector("#hs-panel");
  panel.setAttribute("aria-labelledby", `hs-${id}`);
  panel.className = `homeshort__panel homeshort__panel--${SHORTCUTS.find(([x]) => x === id)[3]}`;
  panel.innerHTML = panelHtml(id);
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

/* 4. Amis de passage */
export function isFriendPick(id) { return carnet.friends?.includes(id); }
export function toggleFriendPick(id) {
  carnet.friends ||= [];
  carnet.friends = isFriendPick(id) ? carnet.friends.filter((x) => x !== id) : [...carnet.friends, id];
  save();
}
export function openFriends() {
  carnet.friends ||= [];
  const all = allPlaces();
  const chosen = carnet.friends.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  const ideas = all.filter((p) => !isFriendPick(p.id) && (p.tags || []).some((t) => ["Amis en visite", "Typique NY", "Entre amis", "Entre potes", "Jazz", "Théâtre"].includes(t))).slice(0, 8);
  openSheet(`<span class="kicker">Amis de passage</span>
    <h2 id="sheet-title">La sélection à partager</h2>
    <p class="hint">Ajoutez un lieu depuis sa fiche (« Pour les amis de passage ») ou ci-dessous.</p>
    <ul class="link-list">${chosen.map((p) => `<li><span>${esc(p.name)}<small class="hint"> · ${esc(p.placeType || p.category)}${hoodLabel(p) ? ` · ${esc(hoodLabel(p))}` : ""}</small></span><button class="btn btn--ghost btn--small" data-del="${esc(p.id)}" aria-label="Retirer">×</button></li>`).join("") || `<li class="hint">Sélection vide pour l'instant.</li>`}</ul>
    ${chosen.length ? `<div class="btn-row"><button class="btn btn--primary btn--small" data-share>Partager la sélection</button><button class="btn btn--ghost btn--small" data-copy>Copier le texte</button></div>` : ""}
    <h3 class="strip__title">Idées qui plaisent aux visiteurs</h3>
    <div class="choices">${ideas.map((p) => `<button class="choice choice--small" data-add="${esc(p.id)}">+ ${esc(p.name)}<small class="hint"> · ${esc(p.placeType || p.category)}${hoodLabel(p) ? ` · ${esc(hoodLabel(p))}` : ""}</small></button>`).join("")}</div>`,
  (e) => {
    const add = e.target.closest("[data-add]"), del = e.target.closest("[data-del]");
    if (add || del) { toggleFriendPick((add || del).dataset.add || (add || del).dataset.del); return openFriends(); }
    const text = chosen.map((p) => `• ${p.name}${p.address ? ` : ${p.address}` : ""}\n  ${mapsUrl(p.mapsQuery || p.address || p.name)}`).join("\n");
    if (e.target.closest("[data-share]")) return shareText({ title: "Mes adresses New York", text });
    if (e.target.closest("[data-copy]")) return copyText("Mes adresses New York\n" + text, "Sélection copiée");
  });
}

/* ---------- Passeport (Mon Carnet) ---------- */
export function renderPassport() {
  const all = allPlaces();
  const doneList = all.filter(done);
  const stamps = ZONES.map((z) => {
    const here = doneList.filter((p) => p.zone === z);
    return `<div class="stamp ${here.length ? "is-inked" : ""}">
      <span class="stamp__name">${esc(z.replace(" (103 St)", ""))}</span>
      ${here.length ? `<span class="stamp__places">${here.slice(0, 3).map((p) => esc(p.name.split(" (")[0])).join(" · ")}</span>` : ""}
    </div>`;
  }).join("");
  // Un tampon par pays : une fiche « IT+US » compte pour l'Italie et les États-Unis ; « INTL » ne compte pas.
  const codesOf = (p) => (p.country === "INTL" ? [] : countryCodes(p.country).filter((c) => c !== "US"));
  const countries = [...new Set(ref.places.flatMap(codesOf))];
  const flags = countries.map((c) => {
    const got = doneList.some((p) => codesOf(p).includes(c));
    return `<span class="passport__flag ${got ? "is-inked" : ""}" >${flagSvg(c)}<small>${esc(COUNTRIES[c]?.name || c)}</small></span>`;
  }).join("");
  const zonesDone = ZONES.filter((z) => doneList.some((p) => p.zone === z)).length;
  const flagsDone = countries.filter((c) => doneList.some((p) => codesOf(p).includes(c))).length;
  // v2.52 : replié par défaut, dans « Ce que j'ai vécu ».
  return `
    <details class="passport">
      <summary>Passeport de New York · ${zonesDone} quartier${zonesDone > 1 ? "s" : ""} sur ${ZONES.length}, ${flagsDone} pays à table</summary>
      <p class="hint">Un tampon s'imprime quand vous notez « J'y suis allée » sur une adresse du quartier.</p>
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
  // Flèches gauche/droite entre les trois raccourcis (motif ARIA des onglets).
  box.addEventListener("keydown", (e) => {
    const t = e.target.closest("[data-agtab]"); if (!t || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const all = [...box.querySelectorAll("[data-agtab]")];
    const k = (all.indexOf(t) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length;
    selectTab(box, all[k].dataset.agtab, true); e.preventDefault();
  });
}
