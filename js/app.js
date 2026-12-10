/* ==========================================================================
   Point d'entrée : configuration des onglets, rendu et navigation.
   Pour changer le contenu d'un onglet, modifier uniquement TABS ci-dessous.
   ========================================================================== */
import { loadReference, allPlaces } from "./data.js";
import { initialFilters, applyFilters, renderFilters } from "./filters.js";
import { renderCards, openDetail, hydrateThumbs } from "./cards.js";
import { openForm } from "./form.js";
import { renderBoost, bindBoost } from "./quotes.js";
import { renderCarnet, bindCarnet, checkQuota } from "./carnet.js";
import { renderYoga, bindYoga } from "./moods.js";
import { esc, toast } from "./util.js";
import { renderMapView } from "./map.js";
import { renderEnvies, bindEnvies } from "./envies.js";
import { renderWalks, handleWalkClick } from "./walks.js";
import { mountHelpButton, setupUpdates } from "./help.js";
import { renderNews, bindNews } from "./news.js";
import { openEvent } from "./agenda.js";
import { isOpenNow } from "./hours.js";

const TABS = {
  explorer: {
    title: "Explorer",
    lede: "Toutes les adresses, à combiner selon l'envie du moment.",
    boost: true,
    envies: true,
    groups: ["gf", "cuisine", "placeType", "walk", "zone", "category", "season", "status"],
    match: () => true,
  },
  theatre: {
    title: "Théâtre",
    lede: "Loteries, rush et cours en anglais. La routine qui marche : cocher les loteries le matin avec un café, tenter TKTS au Lincoln Center l'après-midi.",
    groups: ["zone", "status"],
    match: (p) => p.category === "Théâtre & Spectacles" || (p.tags || []).some((t) => /th[ée]âtre/i.test(t)),
  },
  balades: {
    title: "Balades",
    lede: "À pied, à vélo, en ferry ou en train : New York sans voiture.",
    walks: true,
    groups: ["zone", "placeType", "season", "status"],
    match: (p) => p.category === "Balades & Plages",
  },
  local: {
    title: "Vie Locale",
    lede: "Le quotidien autour de 103 St et les courses du monde entier.",
    groups: ["gf", "cuisine", "placeType", "walk", "category", "season", "status"],
    match: (p) => p.zone === "East Harlem & UES (103 St)" || p.category === "Courses & Monde",
  },
  yoga: { title: "Yoga" },
  carnet: { title: "Mon Carnet" },
};

const filters = Object.fromEntries(Object.keys(TABS).map((k) => [k, initialFilters()]));
let current = "explorer";
const main = document.getElementById("main");

/* ---------- Rendu ---------- */
function render(tab = current) {
  current = tab;
  document.querySelectorAll(".tabbar__item").forEach((b) => b.toggleAttribute("aria-current", b.dataset.tab === tab));
  document.querySelectorAll(".tabbar__item[aria-current]").forEach((b) => b.setAttribute("aria-current", "page"));

  if (tab === "yoga") {
    main.innerHTML = renderYoga();
    bindYoga(main, () => render("yoga"));
    return;
  }
  if (tab === "carnet") {
    main.innerHTML = renderCarnet();
    bindCarnet(main, () => render("carnet"));
    hydrateThumbs(main);
    return;
  }
  const cfg = TABS[tab];
  main.innerHTML = `
    ${cfg.envies ? renderNews() : ""}
    ${cfg.envies ? renderEnvies() : ""}
    ${cfg.boost ? renderBoost() : ""}
    ${cfg.walks ? `<div id="walks-zone">${renderWalks()}</div>` : `<h2 class="section-title">${esc(cfg.title)}</h2>`}
    <p class="lede">${esc(cfg.lede)}</p>
    <div id="filter-zone">${renderFilters(filters[tab], cfg.groups, tabPlaces(cfg))}</div>
    <p class="result-count" id="count" aria-live="polite"></p>
    <div id="results"></div>`;
  if (cfg.boost) bindBoost(main);
  if (cfg.envies) bindEnvies(main, (id) => openDetail(id, onChange));
  if (cfg.envies) bindNews(main, openEvent);
  renderResults();
}

const tabPlaces = (cfg) => allPlaces().filter(cfg.match);

/** Met à jour seulement la liste (garde le focus dans la recherche). */
function renderResults() {
  const cfg = TABS[current];
  if (!cfg.match) return;
  const f = filters[current];
  const list = applyFilters(tabPlaces(cfg), f);
  const count = document.getElementById("count");
  count.textContent = `${list.length} adresse${list.length > 1 ? "s" : ""}`;
  if (f.openNow) {
    // Sans horaires précis, on ne peut pas savoir : ces lieux sont mis de côté, et on le dit.
    const unknown = applyFilters(tabPlaces(cfg), { ...f, openNow: false }).filter((p) => isOpenNow(p) === null).length;
    if (unknown) count.textContent += ` ouverte${list.length > 1 ? "s" : ""} maintenant · ${unknown} autre${unknown > 1 ? "s" : ""} sans horaires précis, non affichée${unknown > 1 ? "s" : ""}`;
  }
  const results = document.getElementById("results");
  if (f.view === "map") {
    results.innerHTML = `<div class="bigmap" id="bigmap"></div>`;
    const n = renderMapView(document.getElementById("bigmap"), list, (id) => openDetail(id, onChange));
    const off = list.length - list.filter((p) => p.pins?.length).length;
    if (off) count.textContent += ` · ${off} sans adresse fixe (en ligne ou lieu variable), visible${off > 1 ? "s" : ""} en mode Liste`;
    return n;
  }
  results.innerHTML = renderCards(list);
  hydrateThumbs(results);
}

function refreshFilters() {
  const cfg = TABS[current];
  document.getElementById("filter-zone").innerHTML = renderFilters(filters[current], cfg.groups, tabPlaces(cfg));
  renderResults();
}

/** Après une modification du carnet : on rafraîchit la vue courante. */
function onChange() {
  if (current === "carnet") render("carnet"); else renderResults();
}

/* ---------- Événements (délégation) ---------- */
document.querySelector(".tabbar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (!b) return;
  render(b.dataset.tab);
  window.scrollTo({ top: 0 });
  history.replaceState(null, "", "#" + b.dataset.tab);
});

main.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const f = filters[current];
  if (t.dataset.open) return openDetail(t.dataset.open, onChange);
  if (handleWalkClick(t, () => { document.getElementById("walks-zone").innerHTML = renderWalks(); }, (id) => openDetail(id, onChange))) return;
  if (t.dataset.filter) { f[t.dataset.filter] = t.dataset.value; return refreshFilters(); }
  if (t.dataset.quick) { f[t.dataset.quick] = !f[t.dataset.quick]; return refreshFilters(); }
  switch (t.dataset.action) {
    case "view-list": f.view = "list"; return refreshFilters();
    case "view-map": f.view = "map"; return refreshFilters();
    case "toggle-filters": f.open = !f.open; return refreshFilters();
    case "reset-filters": Object.assign(f, initialFilters(), { open: f.open, view: f.view }); return refreshFilters();
    case "add-place": return openForm(null, (id) => { onChange(); if (id) openDetail(id, onChange); });
  }
});

main.addEventListener("input", (e) => {
  if (e.target.id === "search") { filters[current].q = e.target.value; renderResults(); }
});

/* ---------- Démarrage ---------- */
(async function start() {
  mountHelpButton();
  try {
    await loadReference();
  } catch {
    main.innerHTML = `<p class="empty">Impossible de charger le guide. Vérifiez la connexion pour le premier lancement.</p>`;
    return;
  }
  const fromHash = location.hash.slice(1);
  render(Object.hasOwn(TABS, fromHash) ? fromHash : "explorer");
  checkQuota();
  // Le service worker n'existe qu'en http(s) : ignoré quand on ouvre le fichier en local.
  setupUpdates();
})();
