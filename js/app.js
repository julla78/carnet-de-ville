/* ==========================================================================
   Point d'entrée : onglets, rubriques, rendu et navigation.
   - Barre du bas : Accueil · Chercher · Carte · Ma boussole (#r-boussole) · Mon Carnet (v2.62 ; #yoga = rubrique de Soin).
   - L'Agenda (#agenda) n'est plus un onglet : on l'ouvre depuis « Bientôt à New York » (Accueil).
   - Accueil : Quoi de neuf, Boost, 4 raccourcis (À venir, Les clés de l'actu, Autour de moi en direct, Demande à l'IA), grille des rubriques, anglais du jour.
   - Rubrique (#r-<id>) : rangée des rubriques collée en haut, puis la liste.
   Les rubriques se règlent dans js/rubriques.js.
   ========================================================================== */
import "./compat.js"; // en premier : fonctions absentes de Safari 15.0-15.3
import { loadReference, allPlaces, ref } from "./data.js";
import { initialFilters, applyFilters, renderFilters, renderResultsBar, renderCarteBar } from "./filters.js";
import { extrasFor, walkCard, eventCard } from "./extras.js";
import { renderFilmSites } from "./films.js";
import { renderGuide, bindGuide, openPart } from "./guides.js";
import { renderCards, openDetail, hydrateThumbs } from "./cards.js";
import { openForm } from "./form.js";
import { renderBoost, bindBoost } from "./quotes.js";
import { renderCarnet, bindCarnet, checkQuota } from "./carnet.js";
import { renderYoga, bindYoga } from "./moods.js";
import { esc, toast } from "./util.js";
import { migrateHearts, retireAutoHearts, askPersistence } from "./store.js";
import { renderMapView } from "./map.js";
import { renderShortcuts, bindEnvies, renderIntro } from "./envies.js";
import { renderWalks, handleWalkClick, openWalk } from "./walks.js";
import { mountHelpButton, setupUpdates } from "./help.js";
import { setupRowFades, renderTip, bindTip } from "./hints.js";
import { renderNews, bindNews } from "./news.js";
import { openEvent, renderAgendaPage, bindAgendaPage, setAgendaFilter } from "./agenda.js";
import { isOpenNow, closesAt } from "./hours.js";
import { availabilityOn, momentNow, eventsOn, wantsWalks, nextDays, MOMENTS } from "./quand.js";
import { travel, walkOf, setStart } from "./trajet.js";
import { relevance, normWords } from "./motscles.js";
import { renderEnglish, bindEnglish, renderDayCard, searchCards, focusCard } from "./anglais.js";
import { renderVisite, applyVf, bindVisite } from "./visite.js";
import { renderVoyage, bindVoyage } from "./voyage.js";
import { RUBRIQUES, MERGED, rubrique, renderGrid, renderRubStrip, renderBackButton, setBackTarget, revealCurrent, renderRituals, ritualSheet } from "./rubriques.js";

const ALL_GROUPS = ["what", "when", "service", "gf", "cuisine", "placeType", "country", "walk", "zone", "price", "trip", "inout", "who", "category", "season", "status"];
const SEARCH = { title: "Chercher", lede: "", groups: ALL_GROUPS, match: () => true };
const TABS = ["accueil", "chercher", "carte", "r-boussole", "carnet"];
// v2.51 : l'onglet Carte revient à la place de l'Agenda. Pour ne pas doubler
// Chercher, il reste simple : tout autour de moi, ou mes favoris, ou ouvert maintenant, avec Me situer
// et les zones ; les filtres fins (brunch, gratuit, quartier…) se font dans Chercher, vue Carte.
const CARTE = { title: "Carte", groups: [], match: () => true, mapOnly: true };
/** Pages hors barre du bas : quel onglet allumer. */
const PARENT = { agenda: "accueil", yoga: "accueil" };
/** Anciennes adresses (#explorer, #theatre…) : on les redirige. */
const OLD = { explorer: "accueil", theatre: "r-spectacles", balades: "r-balades", local: "r-quartier", "r-cuisiner": "accueil", boussole: "r-boussole", "r-yoga": "yoga" };

const filters = {};
let current = "accueil";
let cfg = null; // configuration de la liste affichée (rubrique ou recherche)
const main = document.getElementById("main");

const filtersOf = (route) => (filters[route] ||= route === "carte" ? { ...initialFilters(), view: "map" } : initialFilters());
const tabPlaces = (c) => allPlaces().filter(c.match);

/* ---------- Rendu ---------- */
/* v2.60.1 : quand on redessine
   la MÊME page (noter, cocher, ouvrir un encadré…), on garde la position de défilement et,
   si possible, l'élément qui avait le focus. Changer de page remonte toujours en haut (go). */
function focusKey(el) {
  if (!el || el === document.body || !main.contains(el)) return null;
  for (const a of el.attributes) if (a.name.startsWith("data-") || a.name === "id") return `[${a.name}="${CSS.escape(a.value)}"]`;
  return null;
}
function render(route = current) {
  const same = (OLD[route] || route) === current;
  const y = window.scrollY, key = same ? focusKey(document.activeElement) : null;
  renderPage(route);
  if (!same) return;
  window.scrollTo(0, y);
  requestAnimationFrame(() => {
    window.scrollTo(0, y); // une 2e fois : images et cartes ont pu changer la hauteur
    if (key) main.querySelector(key)?.focus({ preventScroll: true });
  });
}
function renderPage(route = current) {
  setBackTarget(backEntry());
  drawPage(route);
  // Pages sans rangée des rubriques (Chercher, Carte, Agenda, Carnet) : le même bouton, seul, collé en haut.
  // L'Agenda (hors barre du bas) garde toujours un Retour, vers l'accueil si on l'ouvre directement.
  const r = OLD[route] || route;
  if (!main.querySelector(".rubstrip") && (backEntry() || PARENT[r])) main.insertAdjacentHTML("afterbegin", `<nav class="backbar" aria-label="Retour">${renderBackButton(!!PARENT[r])}</nav>`);
}
function drawPage(route) {
  if (OLD[route]) route = OLD[route];
  // v2.72 : « Près de chez moi » est retirée : Chercher fait la même chose,
  // les vieux liens y arrivent avec « Près de chez moi » et « Maintenant » déjà cochés.
  if (route === "r-quartier") {
    Object.assign(filtersOf("chercher"), { ...initialFilters(), walk: "15", openNow: true });
    route = "chercher";
    history.replaceState(history.state, "", "#chercher");
  }
  if (route === "r-fetes") { // v2.96 : la rubrique « Fêtes & rituels » est dans l'Agenda
    setAgendaFilter("fetes"); route = "agenda"; history.replaceState(history.state, "", "#agenda");
  }
  if (route.startsWith("r-") && MERGED[route.slice(2)]) {
    const from = route.slice(2);
    route = `r-${MERGED[from]}`;
    // Les comédies musicales arrivent dans Spectacles déjà filtrées.
    if (from === "comedies-musicales") filtersOf(route).placeType = "Comédie musicale";
    if (from === "actu") openPart("conversation:moment"); // devenue l'onglet « Les clés de l'actu »
    history.replaceState(history.state, "", `#${route}`);
  }
  if (!TABS.includes(route) && !PARENT[route] && !(route.startsWith("r-") && rubrique(route.slice(2)))) route = "accueil";
  current = route;
  const tab = TABS.includes(route) ? route : route.startsWith("r-") ? "accueil" : PARENT[route] || route;
  document.querySelectorAll(".tabbar__item").forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  cfg = null;
  main.onclick = main.oninput = main.onchange = main.onsubmit = null; // gestionnaires posés par la rubrique Anglais

  if (route === "yoga") { main.innerHTML = renderRubStrip("yoga") + renderYoga(); revealCurrent(main); bindYoga(main, () => render("yoga")); return; }
  if (route === "carnet") {
    main.innerHTML = renderCarnet(); bindCarnet(main, () => render("carnet")); hydrateThumbs(main);
    // « Mes favoris » : Chercher, filtré sur les favoris (carte ou liste).
    // « Mes favoris » : la carte → onglet Carte en mode favoris ; la liste → Chercher, filtré sur les favoris.
    main.querySelectorAll("[data-fav-go]").forEach((b) => b.onclick = () => {
      const key = b.dataset.favKind === "wish" ? "wish" : "fav"; // v2.54 : envies (bleu) ou favoris (rouge)
      if (b.dataset.favGo === "map") { filters.carte = { ...initialFilters(), view: "map", [key]: true }; return go("carte"); }
      filters.chercher = { ...initialFilters(), [key]: true, view: "list" };
      go("chercher");
    });
    return;
  }
  if (route === "agenda") { main.innerHTML = renderAgendaPage(); bindAgendaPage(main); return; }
  if (route === "accueil") {
    // Date et météo, Boost, 4 raccourcis, les rubriques, puis l'anglais du jour tout en bas.
    main.innerHTML = `${renderNews()}${renderIntro()}${renderBoost()}${renderShortcuts()}${renderTip()}${renderGrid()}${renderDayCard()}`;
    main.querySelectorAll("[data-gopart]").forEach((a) => a.addEventListener("click", () => openPart(a.dataset.gopart)));
    bindBoost(main);
    bindEnvies(main);
    bindNews(main, openEvent);
    bindTip(main);
    return;
  }

  cfg = route === "chercher" ? SEARCH : route === "carte" ? CARTE : rubrique(route.slice(2));
  const isRub = route.startsWith("r-");
  if (cfg.english) {
    const draw = () => { main.innerHTML = `${renderRubStrip(cfg.id)}${renderEnglish()}`; revealCurrent(main); };
    draw();
    bindEnglish(main, draw);
    return;
  }
  if (cfg.voyage) {
    const draw = () => { main.innerHTML = `${renderRubStrip(cfg.id)}${renderVoyage()}`; revealCurrent(main); bindVoyage(main, draw); };
    draw();
    return;
  }
  if (cfg.guide) {
    main.innerHTML = `${renderRubStrip(cfg.id)}<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}${renderGuide(cfg.guide)}`;
    revealCurrent(main);
    bindGuide(main, cfg.guide);
    return;
  }
  if (cfg.visite) {
    main.innerHTML = `${renderRubStrip(cfg.id)}<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}${renderVisite(cfg.visite)}`;
    revealCurrent(main);
    applyVf(main);
    bindVisite();
    return;
  }
  if (cfg.mapOnly) {
    main.innerHTML = `
      <h2 class="section-title">Carte</h2>
      <div id="resbar" class="resbar"></div>
      <div id="results"></div>
      <p class="result-count" id="count" aria-live="polite"></p>
      <p class="hint carte-more">Un brunch, un lieu gratuit, un quartier précis ? <button class="linklike" data-action="carte-to-search">Filtrer dans Chercher</button>, la carte suit les filtres.</p>`;
    renderResults();
    return;
  }
  main.innerHTML = `
    ${isRub ? renderRubStrip(cfg.id) : ""}
    ${cfg.walks ? `<div id="walks-zone">${renderWalks()}</div>` : `<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}`}
    ${cfg.link ? `<a class="rublink" href="${esc(cfg.link[0])}" target="_blank" rel="noopener noreferrer"><span><strong>${esc(cfg.link[1])}</strong> ${esc(cfg.link[2])}</span><span aria-hidden="true">↗</span></a>` : ""}
    ${cfg.id === "cinema" ? renderFilmSites() : ""}
    ${cfg.rituals ? renderRituals() : ""}
    ${cfg.match ? `
      <div id="filter-zone">${renderFilters(filtersOf(route), cfg.groups, tabPlaces(cfg))}</div>
      <div id="resbar" class="resbar"></div>
      <p class="result-count" id="count" aria-live="polite"></p>
      <div id="extra"></div>
      <div id="results"></div>` : ""}`;
  if (isRub) revealCurrent(main);
  if (cfg.match) renderResults();
}

/** Met à jour seulement la liste (garde le focus dans la recherche). */
function renderResults() {
  if (!cfg?.match) return;
  const f = filtersOf(current);
  const allPlacesHere = applyFilters(tabPlaces(cfg), f);
  // Chercher : balades du guide et événements, mêlés aux adresses (filtre « Type »).
  const ex = current === "chercher" ? extrasFor(f) : { walks: [], events: [] };
  const counts = current === "chercher" ? { places: allPlacesHere.length, walks: ex.walks.length, events: ex.events.length } : null;
  if (counts) counts.all = counts.places + counts.walks + counts.events;
  const k = f.kind || "all";
  let list = k === "all" || k === "places" ? allPlacesHere : [];
  const walks = k === "all" || k === "walks" ? ex.walks : [];
  const evs = k === "all" || k === "events" ? ex.events : [];
  if (cfg.mapOnly) f.view = "map";
  document.getElementById("resbar").innerHTML = cfg.mapOnly ? renderCarteBar(f) : renderResultsBar(f, counts);
  const total = list.length + walks.length + evs.length;
  const sum = document.getElementById("sumcount");
  if (sum) sum.textContent = `${total} résultat${total > 1 ? "s" : ""}`;
  const count = document.getElementById("count");
  count.textContent = `${list.length} adresse${list.length > 1 ? "s" : ""}`;
  if (counts) count.textContent = ""; // le sélecteur Type affiche déjà les nombres
  let when = null;
  if (f.day && f.day !== "all") {
    // Ouvert à coup sûr d'abord, puis « sans doute ouvert », puis à vérifier ; à égalité, le plus proche.
    const rank = { open: 0, likely: 1, check: 2 };
    when = new Map(list.map((p) => [p.id, availabilityOn(p, f.day, f.mom)]));
    list = [...list].sort((a, b) => rank[when.get(a.id).level] - rank[when.get(b.id).level] || (travel(a)?.min ?? 999) - (travel(b)?.min ?? 999));
    const d = nextDays()[Number(f.day)], m = MOMENTS.find(([k]) => k === f.mom);
    count.textContent = `${count.textContent ? `${count.textContent} · o` : "O"}uvert ${d.label.toLowerCase()}${m ? `, ${m[1].toLowerCase()}` : ""}`;
    if (!f.unsure && (k === "all" || k === "places")) {
      const hidden = applyFilters(tabPlaces(cfg), { ...f, unsure: true }).length - allPlacesHere.length;
      if (hidden) count.textContent += ` · ${hidden} autre${hidden > 1 ? "s" : ""} sans horaires précis, masquée${hidden > 1 ? "s" : ""}`;
    }
  }
  // v2.72 : « Maintenant » ou « Près de chez moi » : le plus proche d'abord.
  if (!when && (f.openNow || f.walk !== "all")) {
    const dist = (p) => walkOf(p)?.min ?? travel(p)?.min ?? 999;
    list = [...list].sort((a, b) => dist(a) - dist(b));
  }
  // v2.76 : une recherche par mot (« pharmacie ») montre d'abord les lieux de ce type.
  if (f.q && f.q.trim()) {
    const words = normWords(f.q).split(/\s+/).filter(Boolean);
    const rel = new Map(list.map((p) => [p.id, relevance(p, words)]));
    list = [...list].sort((a, b) => rel.get(a.id) - rel.get(b.id));
  }
  if (f.openNow) {
    // Sans horaires précis, on ne peut pas savoir : ces lieux sont mis de côté, et on le dit.
    const unknown = applyFilters(tabPlaces(cfg), { ...f, openNow: false }).filter((p) => isOpenNow(p) === null).length;
    const open = `uverte${list.length > 1 ? "s" : ""} maintenant`;
    // Chercher n'écrit pas le nombre (le sélecteur Type l'affiche) : la phrase commence alors par « Ouvertes ».
    count.textContent = count.textContent ? `${count.textContent} o${open}` : `O${open}`;
    if (unknown) count.textContent += ` · ${unknown} autre${unknown > 1 ? "s" : ""} sans horaires précis, non affichée${unknown > 1 ? "s" : ""}`;
  }
  renderExtra(f.q);
  const results = document.getElementById("results");
  if (f.view === "map") {
    if (f.fav && f.wish && !list.length) {
      results.innerHTML = `<p class="empty">Ni envie ni favori ici pour l'instant : touche « ♡ Envie de tester » ou « ♥ Favori » sur une fiche.</p>`;
      return;
    }
    if (f.fav && !list.length) {
      results.innerHTML = `<p class="empty">Aucun favori ici pour l'instant. Un lieu devient favori (cœur rouge) quand tu le notes 4 ou 5 étoiles après « J'y suis allée », ou avec « ♥ Favori » sur sa fiche.</p>`;
      return;
    }
    if (f.wish && !list.length) {
      results.innerHTML = `<p class="empty">Aucune envie ici pour l'instant. Ouvre une fiche et touche « ♡ Envie de tester » : un cœur bleu apparaîtra sur cette carte.</p>`;
      return;
    }
    results.innerHTML = `<div class="bigmap" id="bigmap"></div>`;
    renderMapView(document.getElementById("bigmap"), list, (id) => openDetail(id, onChange), {
      // Carte, ou Chercher sans aucun filtre : on cadre sur le quartier, pas sur toute la ville.
      aroundHome: (current === "chercher" || current === "carte") && !f.fav && !f.wish && (cfg.mapOnly || list.length === tabPlaces(cfg).length),
    });
    if (cfg.mapOnly) {
      const n = list.length, s = n > 1 ? "s" : "";
      count.textContent = f.openNow ? `${n} lieu${n > 1 ? "x" : ""} ouvert${s} maintenant${f.fav && f.wish ? " parmi tes envies et favoris" : f.fav ? " parmi tes favoris" : f.wish ? " parmi tes envies" : ""} (seuls ceux aux horaires connus)` : f.fav && f.wish ? `${n} envie${s} et favori${s}` : f.fav ? `${n} favori${s}` : f.wish ? `${n} envie${s}` : "";
    }
    const off = list.length - list.filter((p) => p.pins?.length).length;
    if (off) count.textContent += `${count.textContent ? " · " : ""}${off} sans adresse fixe (en ligne ou lieu variable)${cfg.mapOnly ? ", à retrouver dans Chercher" : `, visible${off > 1 ? "s" : ""} en mode Liste`}`;
    return;
  }
  results.innerHTML = `<p class="add-hint">Une adresse manque ? <button class="linklike" data-action="add-place">L'ajouter</button></p>`;
  // Événements d'abord (datés), puis les adresses ; les balades en tête si on a coché « Balade », sinon après.
  const walkFirst = (f.whats || []).includes("balade") || k === "walks";
  const exHtml = (arr) => arr.length ? `<ul class="cards">${arr.join("")}</ul>` : "";
  if (!walkFirst) results.insertAdjacentHTML("afterbegin", exHtml(walks.map(walkCard)));
  const closing = f.openNow && !when ? (p) => { const c = closesAt(p); return c ? `<span class="badge badge--gfopt">${c === "24 h/24" ? "Ouvert 24 h/24" : `Ouvert · ferme à ${esc(c)}`}</span>` : ""; } : null;
  results.insertAdjacentHTML("afterbegin", list.length || !total ? renderCards(list, closing || (when ? (p) => {
    const a = when.get(p.id);
    return a.level === "open" ? `<span class="badge badge--gfopt">Ouvert à ce moment-là</span>`
      : a.level === "likely" ? `<span class="badge">Sans doute ouvert${a.why ? ` : ${a.why}` : ""}</span>`
      : `<span class="badge badge--confirm">Horaires à vérifier</span>`;
  } : null)) : "");
  if (walkFirst) results.insertAdjacentHTML("afterbegin", exHtml(walks.map(walkCard)));
  // v2.76 : un mot qui désigne un type de lieu (« fleuriste ») : ces lieux d'abord, les événements après.
  const typeHit = f.q && f.q.trim() && list.length && relevance(list[0], normWords(f.q).split(/\s+/).filter(Boolean)) === 0;
  if (typeHit) results.insertAdjacentHTML("beforeend", exHtml(evs.map((e) => eventCard(e, f.day))));
  else results.insertAdjacentHTML("afterbegin", exHtml(evs.map((e) => eventCard(e, f.day))));
  // « Cinéma » coché dans Chercher : les deux sites qui listent tous les films, en tête.
  if (current === "chercher" && (f.whats || []).includes("cinema")) results.insertAdjacentHTML("afterbegin", renderFilmSites(true));
  hydrateThumbs(results);
}

/** Dans « Chercher », la recherche trouve aussi les balades et les événements. */
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function renderExtra(q) {
  const box = document.getElementById("extra");
  if (!box) return;
  const words = norm(q).split(/\s+/).filter(Boolean);
  const f = filtersOf(current);
  const day = f.day && f.day !== "all";
  if (current !== "chercher" || !words.length) { box.innerHTML = ""; return; }
  const hit = (txt) => words.every((w) => norm(txt).includes(w));
  const rits = words.length ? (ref.rituals || []).filter((r) => hit([r.name, r.desc].join(" "))).slice(0, 4) : [];
  const rubs = words.length ? RUBRIQUES.filter((r) => hit(`${r.title} ${r.kw || ""}`)) : [];
  const cards = words.length ? searchCards(q).slice(0, 6) : [];
  const block = (title, items) => items ? `<div class="extra__block"><div class="filter-group__label">${title}</div><div class="extra__row">${items}</div></div>` : "";
  box.innerHTML =
    block("Rubriques", rubs.map((r) => `<a class="chip" href="${r.href || `#r-${r.id}`}">${esc(r.title)}</a>`).join(" ")) +
    block("Anglais", cards.map((c) => `<button class="pick" data-en-open="${esc(c.id)}"><span class="pick__name">${esc(c.expr)}</span><span class="pick__meta">${esc(c.level)}</span></button>`).join("")) +
    block("Fêtes & rituels", rits.map((r) => `<button class="pick" data-ritual="${esc(r.id)}"><span class="pick__name">${esc(r.name)}</span><span class="pick__meta">${esc(r.when)}</span></button>`).join(""));
}

function refreshFilters() {
  const zone = document.getElementById("filter-zone");
  if (zone) zone.innerHTML = renderFilters(filtersOf(current), cfg.groups, tabPlaces(cfg));
  renderResults();
}

/** Après une modification du carnet : on rafraîchit la vue courante. */
function onChange() {
  if (current === "carnet") return render("carnet");
  if (!cfg?.match) return;
  const y = window.scrollY;
  renderResults();
  window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y));
}

/** Fiche d'un rituel, dans la feuille de détail. */
function openRitual(id) {
  const sheet = document.getElementById("sheet");
  sheet.innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">×</button>${ritualSheet(id)}</div>`;
  sheet.onclick = (e) => {
    if (e.target === sheet || e.target.closest("[data-close]")) return sheet.close();
    const ev = e.target.closest("[data-event]"); if (ev) return openEvent(ev.dataset.event, () => openRitual(id));
    const pl = e.target.closest("[data-open]"); if (pl) return openDetail(pl.dataset.open, onChange);
  };
  if (!sheet.open) sheet.showModal();
}

/* ---------- Navigation : l'adresse (#…) décide de la page ---------- */
function go(route) {
  if (location.hash.slice(1) === route) { render(route); window.scrollTo({ top: 0 }); }
  else location.hash = route; // déclenche hashchange (le bouton Retour fonctionne)
}
/* Historique des pages, pour le bouton Retour (v2.84) et la place retrouvée (v2.62).
   v2.62 : au retour en arrière,
   on retrouve sa place sur la page précédente (ex. la famille Sortir de l'accueil) au lieu du haut.
   v2.84 : chaque entrée de l'historique du navigateur porte son numéro (history.state.i) ; on sait
   donc toujours d'où l'on vient, même après plusieurs allers-retours. Le bouton Retour fait
   history.back() : c'est le même chemin que le bouton Retour du navigateur ou le geste de l'iPhone.
   Une page ouverte depuis la barre du bas est un point de départ (root) : pas de Retour vers l'onglet d'avant. */
const HIST_KEY = "iloveny.hist";
const TAB_LABEL = { accueil: "Accueil", chercher: "Chercher", carte: "Carte", carnet: "Mon Carnet", agenda: "Agenda", yoga: "Yoga" };
function routeLabel(r) {
  r = OLD[r] || r;
  if (TAB_LABEL[r]) return TAB_LABEL[r];
  const rub = r.startsWith("r-") && (rubrique(r.slice(2)) || rubrique(MERGED[r.slice(2)]));
  return rub ? rub.title : "Retour";
}
let hist = [];
try { hist = JSON.parse(sessionStorage.getItem(HIST_KEY) || "[]"); } catch { hist = []; }
let pos = history.state && typeof history.state.i === "number" ? history.state.i : 0;
if (!history.state || typeof history.state.i !== "number") { hist = []; history.replaceState({ i: 0 }, "", location.href); }
const startRoute = location.hash.slice(1) || "accueil";
if (!hist[pos] || hist[pos].r !== startRoute) hist[pos] = { r: startRoute, y: 0, root: true };
const saveHist = () => { try { sessionStorage.setItem(HIST_KEY, JSON.stringify(hist)); } catch { /* stockage privé */ } };
let nextIsRoot = false; // posé par la barre du bas juste avant go()
/** La page précédente, si la page actuelle n'est pas un point de départ. */
function backEntry() {
  const here = hist[pos], prev = pos > 0 ? hist[pos - 1] : null;
  if (!here || here.root || !prev) return null;
  if ((OLD[here.r] || here.r) === "accueil") return null;
  return { label: routeLabel(prev.r) };
}
function goBack() {
  if (backEntry()) history.back(); else go("accueil");
}
window.addEventListener("hashchange", () => {
  closeSheets(); // un lien vers une rubrique depuis une fiche ferme la fiche
  const r = location.hash.slice(1) || "accueil";
  if (hist[pos]) hist[pos].y = lastY;
  const st = history.state;
  let y = 0;
  if (st && typeof st.i === "number" && hist[st.i]) {
    // Retour (ou Suivant) vers une page déjà vue : on reprend sa place.
    pos = st.i;
    hist[pos].r = r;
    y = hist[pos].y || 0;
  } else {
    pos += 1;
    hist.length = pos; // on efface les pages « Suivant »
    hist[pos] = { r, y: 0, root: nextIsRoot };
    history.replaceState({ i: pos }, "", location.href);
  }
  nextIsRoot = false;
  saveHist();
  renderPage(r);
  window.scrollTo(0, y);
  if (y) { requestAnimationFrame(() => window.scrollTo(0, y)); setTimeout(() => window.scrollTo(0, y), 250); }
});
/* v2.84 : l'appli installée sur l'écran d'accueil de l'iPhone n'a ni bouton ni geste Retour (pas de barre Safari).
   On recrée le geste : glisser du bord gauche vers la droite = Retour (seulement s'il y a une page où revenir,
   jamais sur une carte ni quand une fiche est ouverte). Dans Safari, on laisse le geste natif. */
if (navigator.standalone || window.matchMedia?.("(display-mode: standalone)").matches) {
  let sx = null, sy = 0;
  document.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    sx = e.touches.length === 1 && t.clientX < 24 && !document.querySelector("dialog[open]") && !e.target.closest?.(".leaflet-container") ? t.clientX : null;
    sy = t.clientY;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
    sx = null;
    if (dx > 70 && dy < 50 && backEntry()) history.back();
  }, { passive: true });
}
// Position juste avant le changement d'adresse (au moment du hashchange, le navigateur peut déjà avoir bougé).
let lastY = 0;
window.addEventListener("scroll", () => { lastY = window.scrollY; }, { passive: true });

/* ---------- Feuilles (fiches, balades, événements) : toujours un moyen de fermer ---------- */
function closeSheets() { document.querySelectorAll("dialog[open]").forEach((d) => d.close()); }
/** Bouton « Fermer » en bas de chaque feuille, en plus de la croix (toujours visible) en haut. */
function addBottomClose(d) {
  const inner = d.querySelector(".sheet__inner");
  if (!inner || inner.querySelector(".sheet__bottom-close")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn--ghost sheet__bottom-close";
  b.setAttribute("data-close", "");
  b.textContent = "Fermer";
  inner.append(b);
}
for (const d of document.querySelectorAll("#sheet")) {
  new MutationObserver(() => addBottomClose(d)).observe(d, { childList: true });
}

// Le titre « I ♥ NY » ramène à l'accueil depuis n'importe quelle page.
// Lien #accueil : marche aussi sans JS ; ici on referme les fiches et on remonte en haut
// même quand on est déjà sur l'accueil (l'adresse ne change pas, donc pas de hashchange).
document.querySelector(".masthead__home")?.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return; // nouvel onglet : laisser faire
  e.preventDefault();
  closeSheets();
  go("accueil");
});

document.querySelector(".tabbar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (!b) return;
  nextIsRoot = location.hash.slice(1) !== b.dataset.tab; // une nouvelle page s'ouvre : c'est un point de départ
  go(b.dataset.tab);
});

main.addEventListener("click", (e) => {
  if (e.target.closest("[data-goback]")) return goBack();
  const mf = e.target.closest("[data-more-filters]");
  if (mf && cfg?.match) { filtersOf(current).moreOpen = !mf.parentElement.open; return; }
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.open) return openDetail(t.dataset.open, onChange);
  if (t.dataset.ritual) return openRitual(t.dataset.ritual);
  if (t.dataset.enOpen) { focusCard(t.dataset.enOpen); return go("r-anglais"); }
  if (t.dataset.walkOpen) return openWalk(t.dataset.walkOpen, (id) => openDetail(id, onChange));
  if (t.dataset.event && (current === "chercher" || cfg?.visite)) return openEvent(t.dataset.event);
  if (t.dataset.action === "add-place") return openForm(null, (id) => { onChange(); if (id) openDetail(id, onChange); });
  if (handleWalkClick(t, () => { document.getElementById("walks-zone").innerHTML = renderWalks(); }, (id) => openDetail(id, onChange))) return;
  if (!cfg?.match) return;
  const f = filtersOf(current);
  if (t.dataset.filter) {
    // Toucher à nouveau un choix actif le retire (À l'abri/Dehors, Seule/Avec des amis, un jour…).
    const g = t.dataset.filter, v = t.dataset.value;
    f[g] = f[g] === v && v !== "all" ? (t.dataset.off || "all") : v;
    if (g === "day" && f.day === "all") f.mom = "all";
    if (g === "day") f.openNow = false;
    if (g === "zone" && v === "all") f.walk = "all"; // « Partout » retire aussi « ≤ 15 min à pied »
    return refreshFilters();
  }
  if (t.hasAttribute("data-goto-results")) return document.getElementById("resbar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (t.dataset.quick) { f[t.dataset.quick] = !f[t.dataset.quick]; return refreshFilters(); }
  if (t.dataset.panel) {
    f.panel = t.dataset.panel === "none" || f.panel === t.dataset.panel ? null : t.dataset.panel;
    refreshFilters();
    if (!f.panel) document.getElementById("count")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  // v2.72 : « Maintenant » = ouvert à cette minute (heure de New York), plus le moment de la journée.
  if (t.hasAttribute("data-now")) { Object.assign(f, { openNow: !f.openNow, day: "all", mom: "all" }); return refreshFilters(); }
  // v2.110 : compter la marche depuis chez soi. La position reste sur le téléphone, arrondie à ~100 m.
  if (t.dataset.start === "reset") { setStart(null); return refreshFilters(); }
  if (t.dataset.start === "here") {
    t.disabled = true; t.textContent = "Je cherche…";
    const fail = (msg) => { toast(msg, 5000); refreshFilters(); };
    if (!navigator.geolocation) return fail("La position n'est pas disponible sur ce téléphone.");
    navigator.geolocation.getCurrentPosition((pos) => {
      if (!setStart({ lat: pos.coords.latitude, lng: pos.coords.longitude })) return fail("Tu n'es pas à New York : recommence une fois chez toi.");
      toast("C'est noté, sur ce téléphone seulement."); refreshFilters();
    }, () => fail("Position refusée ou introuvable. Réglages › Confidentialité › Service de localisation › Safari."), { enableHighAccuracy: true, timeout: 10000 });
    return;
  }
  if (t.dataset.clear) {
    const k = t.dataset.clear, init = initialFilters();
    if (k === "day") Object.assign(f, { day: "all", mom: "all" }); else f[k] = init[k];
    return refreshFilters();
  }
  if (t.dataset.price) { const n = Number(t.dataset.price); f.prices = (f.prices || []).includes(n) ? f.prices.filter((x) => x !== n) : [...(f.prices || []), n]; return refreshFilters(); }
  if (t.dataset.multi) { const k = t.dataset.multi; f.whats = (f.whats || []).includes(k) ? f.whats.filter((x) => x !== k) : [...(f.whats || []), k]; return refreshFilters(); }
  switch (t.dataset.action) {
    case "view-list": f.view = "list"; return refreshFilters();
    case "view-map": f.view = "map"; return refreshFilters();
    // v2.60.1 : Envies et Favoris sont des bascules indépendantes (l'un, l'autre ou les deux).
    case "fav-map": f.view = "map"; f.fav = !f.fav; return refreshFilters();
    case "wish-map": f.view = "map"; f.wish = !f.wish; return refreshFilters();
    case "carte-all": f.fav = false; f.wish = false; f.reco = false; return refreshFilters();
    case "carte-to-search": // on emporte le choix (favoris, ouvert maintenant) dans Chercher, vue Carte
      filters.chercher = { ...initialFilters(), view: "map", fav: f.fav, wish: f.wish, openNow: f.openNow };
      return go("chercher");
    case "toggle-filters": f.open = !f.open; return refreshFilters();
    case "reset-filters": Object.assign(f, initialFilters(), { panel: f.panel, view: f.view }); return refreshFilters();
  }
});

main.addEventListener("change", (e) => {
  if (e.target.matches("[data-unsure]") && cfg?.match) { filtersOf(current).unsure = e.target.checked; refreshFilters(); }
});

main.addEventListener("input", (e) => {
  if (e.target.id === "search" && cfg?.match) { filtersOf(current).q = e.target.value; renderResults(); }
});

/* ---------- Démarrage ---------- */
(async function start() {
  askPersistence(); // dès le lancement : demander au téléphone de ne jamais purger le carnet (refus silencieux possible)
  mountHelpButton();
  setupRowFades();
  try {
    await loadReference();
  } catch {
    main.innerHTML = `<p class="empty">Impossible de charger le guide. Vérifie la connexion pour le premier lancement.</p>`;
    return;
  }
  migrateHearts(); // v2.54 : cœur bleu = envie, cœur rouge = favori (une seule fois)
  retireAutoHearts(); // v2.83 : plus de cœurs posés d'office, les recos sont à part
  render(location.hash.slice(1) || "accueil");
  checkQuota();
  // Le service worker n'existe qu'en http(s) : ignoré quand on ouvre le fichier en local.
  setupUpdates();
})();
