/* ==========================================================================
   Filtres combinables en temps réel.
   Chaque onglet garde son propre état de filtres pendant la session.
   ========================================================================== */
import { ZONES, CATEGORIES, SEASONS, SERVICES, ref } from "./data.js";
import { flagSvg, filterCountries } from "./flags.js";
import { peek, isFav } from "./store.js";
import { isOpenNow } from "./hours.js";
import { esc } from "./util.js";
import { MOMENTS, WHATS, PRICES, TRIPS, nextDays, matchWhats, keepExtra, availabilityOn } from "./quand.js";

export const GROUPS = {
  service: { label: "Brunch, café, resto, bar", options: [["all", "Tous"], ...SERVICES.map((s) => [s, s])] },
  gf: { label: "Sans gluten", options: [["all", "Tous"], ["100", "100 % GF"], ["options", "Options GF sûres"]] },
  zone: { label: "Quartier", options: [["all", "Tous"], ...ZONES.map((z) => [z, z])] },
  category: { label: "Catégorie / Occasion", options: [["all", "Tous"], ...CATEGORIES.map((c) => [c, c])] },
  cuisine: { label: "Type de cuisine", dynamic: "cuisine" },
  placeType: { label: "Type de lieu", dynamic: "placeType" },
  country: { label: "Pays", dynamic: "country" },
  walk: { label: "À pied de 103 St", options: [["all", "Peu importe"], ["5", "≤ 5 min"], ["10", "≤ 10 min"], ["15", "≤ 15 min"]] },
  season: { label: "Saison", options: [["all", "Toute l'année"], ...SEASONS.map((s) => [s, s])] },
  /* v2.24 : « Affiner » (venus de « Quel jour, quelle heure ? ») */
  price: { label: "Prix", lazy: () => PRICES },
  trip: { label: "Trajet depuis 103 St (estimé)", lazy: () => TRIPS },
  inout: { label: "Dedans ou dehors", options: [["all", "Peu importe"], ["in", "☂ Dedans, à l'abri"], ["out", "☀ Dehors"]] },
  who: { label: "Avec qui", options: [["all", "Peu importe"], ["solo", "Seule"], ["friends", "Avec des amies"]] },
  status: {
    label: "Mon carnet",
    options: [["all", "Tous"], ["todo", "À faire"], ["done", "Déjà fait"], ["five", "5 étoiles"], ["mine", "Ajoutées par moi"], ["photo", "Avec photo"]],
  },
};

/** Filtres pratiques toujours visibles, à côté de la recherche (on les active d'un geste). */
export const QUICK = [
  ["fav", "♥ Mes favoris", "Seulement les lieux que j'ai mis en favori (cœur sur la fiche)"],
  ["rain", "☂ Plan pluie", "Seulement les lieux où l'on est à l'abri"],
  ["openNow", "Ouvert maintenant", "Seulement les lieux dont les horaires sont connus et qui sont ouverts à cette heure-ci (heure de New York)"],
  ["free", "Gratuit", "Gratuit, au moins en partie (entrée libre, accès gratuit)"],
  ["nobook", "Sans réservation", "Seulement les lieux où l'on peut entrer sans réserver (d'après la fiche)"],
  ["canEat", "Je peux y manger", "Seulement les lieux 100 % sans gluten ou avec des options sans gluten sûres (les autres restent visibles quand ce filtre est éteint)"],
];
/** « Je peux y manger » : n'a de sens que dans les rubriques où l'on mange. */
const quickFor = (groups) => QUICK.filter(([k]) => k !== "canEat" || groups.includes("gf"));
export const canEat = (p) => p.gf === "100" || p.gf === "options";

/** Gratuit au moins en partie : prix 🆓 ou « Gratuit », ou tag « Gratuit ». */
export const isFree = (p) => Boolean(p.priceFlags?.free) || /🆓|gratuit/i.test(p.price || "") || (p.tags || []).includes("Gratuit");

/** Options tirées des données (les plus fréquentes d'abord). */
function options(g, places) {
  const def = GROUPS[g];
  if (def.lazy) return def.lazy();
  if (!def.dynamic) return def.options;
  if (g === "country") {
    // Une fiche à plusieurs pays compte pour chacun ; les pays sans drapeau affiché (US) restent filtrables.
    const counts = new Map(), names = new Map();
    for (const p of places) for (const [c, n] of filterCountries(p.country)) { counts.set(c, (counts.get(c) || 0) + 1); names.set(c, n); }
    const sorted = [...counts].sort((a, b) => b[1] - a[1] || names.get(a[0]).localeCompare(names.get(b[0]), "fr"));
    return [["all", "Tous"], ...sorted.map(([c]) => [c, names.get(c), c === "INTL" ? null : c])];
  }
  const counts = new Map();
  for (const p of places) if (p[def.dynamic]) counts.set(p[def.dynamic], (counts.get(p[def.dynamic]) || 0) + 1);
  const flagOf = new Map(ref.places.filter((p) => p.country && p.cuisine).map((p) => [p.cuisine, p.country]));
  const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
  return [["all", "Tous"], ...sorted.map(([v]) => [v, v, def.dynamic === "cuisine" ? flagOf.get(v) : null])];
}

export function initialFilters() {
  return { q: "", service: "all", gf: "all", zone: "all", category: "all", cuisine: "all", placeType: "all", country: "all", walk: "all", season: "all", status: "all", day: "all", mom: "all", whats: [], price: "all", trip: "all", inout: "all", who: "all", nobook: false, unsure: false, fav: false, rain: false, openNow: false, free: false, canEat: false, open: false, view: "list" };
}

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Applique les filtres (ET logique entre groupes). */
export function applyFilters(places, f) {
  const q = norm(f.q);
  return places.filter((p) => {
    const mine = peek(p.id);
    if (f.service && f.service !== "all" && !(p.services || []).includes(f.service)) return false;
    if (f.gf !== "all" && p.gf !== f.gf) return false;
    if (f.zone !== "all" && p.zone !== f.zone) return false;
    if (f.category !== "all" && p.category !== f.category) return false;
    if (f.cuisine !== "all" && p.cuisine !== f.cuisine) return false;
    if (f.placeType !== "all" && p.placeType !== f.placeType) return false;
    if (f.country && f.country !== "all" && !filterCountries(p.country).some(([c]) => c === f.country)) return false;
    if (f.walk !== "all" && !(p.walk103 != null && p.walk103 <= Number(f.walk))) return false;
    // Une fiche sans saison précisée est valable toute l'année.
    if (f.season !== "all" && p.seasons?.length && !p.seasons.includes(f.season)) return false;
    if (f.fav && !isFav(p.id)) return false;
    if (f.rain && p.shelter !== "abri") return false;
    if (f.free && !isFree(p)) return false;
    if (f.canEat && !canEat(p)) return false;
    if (f.openNow && isOpenNow(p) !== true) return false;
    if (f.whats?.length && !matchWhats(p, f.whats)) return false;
    if ((f.price && f.price !== "all") || (f.trip && f.trip !== "all") || (f.inout && f.inout !== "all") || (f.who && f.who !== "all") || f.nobook) {
      if (!keepExtra(p, { price: f.price, trip: f.trip, inout: f.inout, who: f.who, nobook: f.nobook })) return false;
    }
    if (f.day && f.day !== "all") {
      const lv = availabilityOn(p, f.day, f.mom).level;
      if (lv === "closed" || (lv === "check" && !f.unsure)) return false;
    }
    switch (f.status) {
      case "todo": if (mine?.done) return false; break;
      case "done": if (!mine?.done) return false; break;
      case "five": if (mine?.rating !== 5) return false; break;
      case "mine": if (!p.isMine) return false; break;
      case "photo": if (!mine?.photos?.length) return false; break;
    }
    if (q) {
      const hay = norm([p.name, p.zone, p.category, (p.services || []).join(" "), p.cuisine, p.placeType, p.address, p.about, p.desc, (p.tags || []).join(" "), (p.plan || []).join(" "), mine?.note].join(" "));
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/* ---------- Barre de recherche (v2.25 : refonte pour la lisibilité) ----------
   Principe : peu de choses visibles d'emblée. Sous le champ texte, trois
   boutons qui résument le choix en cours : « Quand ? », « Quoi ? »,
   « Filtres ». Un seul panneau s'ouvre à la fois. Les choix actifs
   s'affichent en pastilles, chacune effaçable d'un geste, et les résultats
   arrivent tout de suite en dessous. */
const PRACTICAL = [
  ["free", "Gratuit"],
  ["nobook", "Sans réservation"],
  ["canEat", "Je peux y manger (sans gluten)"],
  ["fav", "♥ Mes favoris"],
];
const MAIN_GROUPS = ["zone", "price", "trip", "inout", "who"];
const shortDay = (d, i) => (i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : d.label.replace(/^([A-Za-zéû]{3})[a-zéû]*/, "$1."));
const chip = (attrs, label, on) => `<button class="chip" ${attrs} aria-pressed="${on}">${esc(label)}</button>`;
const labelOf = (g, v, places) => (options(g, places).find(([x]) => x === v) || [v, v])[1];
const practicalFor = (groups) => PRACTICAL.filter(([k]) => k !== "canEat" || groups.includes("gf"));

/** Nombre de filtres actifs dans le panneau « Filtres » (hors Quoi et Quand). */
export function activeCount(f, groups) {
  return groups.filter((g) => GROUPS[g] && f[g] !== "all").length + practicalFor(groups).filter(([k]) => f[k]).length + (f.rain ? 1 : 0) + (f.openNow ? 1 : 0);
}

function whenSummary(f) {
  if (!f.day || f.day === "all") return "N'importe quand";
  const i = Number(f.day), d = nextDays()[i];
  const m = MOMENTS.find(([k]) => k === f.mom);
  return `${shortDay(d, i)}${m ? `, ${m[1].toLowerCase()}` : ""}`;
}
function whatSummary(f) {
  const ws = (f.whats || []).map((k) => WHATS.find(([w]) => w === k)?.[1].replace(/^\S+\s/, "")).filter(Boolean);
  return ws.length ? (ws.length > 2 ? `${ws.slice(0, 2).join(", ")} +${ws.length - 2}` : ws.join(", ")) : "Tout";
}

/** Libellés courts des pastilles (« Trajet ≤ 30 min » plutôt que le titre complet). */
const PILL = {
  zone: (l) => l, inout: (l) => l, who: (l) => l, placeType: (l) => l, cuisine: (l) => l, country: (l) => l, season: (l) => l,
  trip: (l) => `Trajet ${l}`, price: (l) => l, walk: (l) => `À pied ${l}`, gf: (l) => l, service: (l) => l,
};
/** Pastilles des choix actifs : chacune s'efface d'un geste. */
function activePills(f, groups, places) {
  const pills = [];
  // Quoi et Quand se lisent déjà sur leurs boutons : ici, seulement les filtres.
  for (const [k, l] of practicalFor(groups)) if (f[k]) pills.push([`data-clear="${k}"`, l]);
  if (f.rain) pills.push([`data-clear="rain"`, "☂ À l'abri"]);
  if (f.openNow) pills.push([`data-clear="openNow"`, "Ouvert maintenant"]);
  for (const g of groups) if (GROUPS[g] && f[g] !== "all") pills.push([`data-clear="${g}"`, PILL[g] ? PILL[g](labelOf(g, f[g], places)) : `${GROUPS[g].label} : ${labelOf(g, f[g], places)}`]);
  if (!pills.length && !f.q && !(f.whats || []).length && (!f.day || f.day === "all")) return "";
  return `<div class="active" aria-label="Choix en cours">
    ${pills.map(([a, l]) => `<button class="pill" ${a} aria-label="Retirer : ${esc(l)}">${esc(l)} <span aria-hidden="true">×</span></button>`).join("")}
    <button class="linklike" data-action="reset-filters">Tout effacer</button>
  </div>`;
}

export function renderFilters(f, groups, places = []) {
  const hasWhen = groups.includes("when");
  const hasWhat = groups.includes("what");
  const n = activeCount(f, groups);
  const panel = f.panel || null;
  const tab = (id, title, value, on) => `<button class="stepbtn ${on ? "is-set" : ""}" data-panel="${id}" aria-expanded="${panel === id}">
      <span class="stepbtn__t">${title}</span><span class="stepbtn__v">${esc(value)}</span></button>`;
  const days = nextDays();
  const ok = `<button class="btn btn--primary btn--small panel-step__ok" data-panel="none">Voir les résultats</button>`;
  return `
    <label class="visually-hidden" for="search">Rechercher</label>
    <input id="search" class="search" type="search" placeholder="${hasWhat ? "Un nom, un quartier, une envie (tacos, jazz…)" : "Chercher dans cette rubrique…"}" value="${esc(f.q)}" autocomplete="off">
    <div class="steps">
      ${hasWhen ? tab("when", "Quand ?", whenSummary(f), f.day !== "all") : ""}
      ${hasWhat ? tab("what", "Quoi ?", whatSummary(f), (f.whats || []).length) : ""}
      ${tab("filters", "Filtres", n ? `${n} choisi${n > 1 ? "s" : ""}` : "Aucun", n)}
    </div>

    ${panel === "what" ? `<div class="panel-step">
      <p class="panel-step__q">Envie de quoi ? <span class="hint">Une ou plusieurs.</span></p>
      <div class="chips chips--wrap">${WHATS.map(([k, l]) => chip(`data-multi="${esc(k)}"`, l, (f.whats || []).includes(k))).join("")}</div>
      ${ok}
    </div>` : ""}

    ${panel === "when" ? `<div class="panel-step">
      <p class="panel-step__q">Quel jour ?</p>
      <div class="chips chips--wrap">
        ${chip(`data-filter="day" data-value="all"`, "N'importe quand", f.day === "all")}
        ${chip(`data-now`, "Maintenant", false)}
        ${days.map((d, i) => chip(`data-filter="day" data-value="${i}"`, shortDay(d, i), f.day === String(i))).join("")}
      </div>
      ${f.day !== "all" ? `<p class="panel-step__q">À quel moment ?</p>
      <div class="chips chips--wrap">
        ${chip(`data-filter="mom" data-value="all"`, "Toute la journée", f.mom === "all")}
        ${MOMENTS.map(([k, l]) => chip(`data-filter="mom" data-value="${k}"`, l, f.mom === k)).join("")}
      </div>
      <p class="hint">Matin 8h-11h30 · midi 11h30-14h30 · après-midi 14h30-18h · soir 18h-22h · tard après 22h (heure de New York).</p>
      <label class="check"><input type="checkbox" data-unsure ${f.unsure ? "checked" : ""}> Montrer aussi les lieux dont on ne connaît pas les horaires</label>` : ""}
      <div class="btn-row">${hasWhat ? `<button class="btn btn--primary btn--small" data-panel="what">Ensuite : envie de quoi ?</button><button class="btn btn--ghost btn--small" data-panel="none">Voir les résultats</button>` : ok}</div>
    </div>` : ""}

    ${panel === "filters" ? `<div class="panel-step">
      <p class="panel-step__q">Pratique</p>
      <div class="chips chips--wrap">${practicalFor(groups).map(([k, l]) => chip(`data-quick="${k}"`, l, f[k])).join("")}</div>
      ${groupsHtml(f, groups.filter((g) => MAIN_GROUPS.includes(g)), places)}
      ${groups.some((g) => GROUPS[g] && !MAIN_GROUPS.includes(g)) ? `<details class="more-filters" ${f.moreOpen ? "open" : ""}>
        <summary data-more-filters>Plus de filtres (cuisine, type de lieu, pays, saison…)</summary>
        ${groupsHtml(f, groups.filter((g) => GROUPS[g] && !MAIN_GROUPS.includes(g)), places)}
      </details>` : ""}
      ${ok}
    </div>` : ""}

    ${activePills(f, groups, places)}

    <div class="resbar">
      <span class="seg" role="group" aria-label="Affichage">
        <button class="seg__btn" data-action="view-list" aria-pressed="${f.view === "list"}">Liste</button>
        <button class="seg__btn" data-action="view-map" aria-pressed="${f.view === "map" && !f.fav}">Carte</button>
        <button class="seg__btn" data-action="fav-map" aria-pressed="${f.view === "map" && f.fav}">♥ Carte des favoris</button>
      </span>
    </div>`;
}

function groupsHtml(f, gs, places) {
  return gs.filter((g) => GROUPS[g] && options(g, places).length > 2).map((g) => `
    <div class="filter-group" role="group" aria-label="${esc(GROUPS[g].label)}">
      <div class="filter-group__label">${esc(GROUPS[g].label)}</div>
      <div class="chips chips--wrap">
        ${options(g, places).map(([value, label, flag]) => `
          <button class="chip" data-filter="${g}" data-value="${esc(value)}" aria-pressed="${f[g] === value}">${flag ? flagSvg(flag, "flag flag--chip") : ""}${esc(label)}</button>`).join("")}
      </div>
    </div>`).join("");
}
