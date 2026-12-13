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

/** Nombre de filtres actifs (hors recherche texte). */
export function activeCount(f, groups) {
  return groups.filter((g) => GROUPS[g] && f[g] !== "all").length + quickFor(groups).filter(([k]) => f[k]).length;
}

export function renderFilters(f, groups, places = []) {
  const n = activeCount(f, groups);
  return `
    <label class="visually-hidden" for="search">Rechercher</label>
    <input id="search" class="search" type="search" placeholder="Rechercher un lieu, un quartier, une envie…" value="${esc(f.q)}" autocomplete="off">
    ${groups.includes("when") ? renderWhen(f) : ""}
    <div class="quick" role="group" aria-label="Filtres rapides">
      ${quickFor(groups).map(([k, label, title]) => `<button class="chip quick__chip" data-quick="${k}" aria-pressed="${f[k]}" title="${esc(title)}">${esc(label)}</button>`).join("")}
    </div>
    <div class="btn-row filters__toggle">
      <button class="btn btn--ghost btn--small" data-action="toggle-filters" aria-expanded="${f.open}">
        Filtres${n ? ` (${n})` : ""}
      </button>
      ${n || f.q ? `<button class="btn btn--ghost btn--small" data-action="reset-filters">Tout effacer</button>` : ""}
      <button class="btn btn--ghost btn--small" data-action="add-place">+ Ajouter</button>
      <span class="seg" role="group" aria-label="Affichage">
        <button class="seg__btn" data-action="view-list" aria-pressed="${f.view === "list"}">Liste</button>
        <button class="seg__btn" data-action="view-map" aria-pressed="${f.view === "map" && !f.fav}">Carte</button>
        <button class="seg__btn" data-action="fav-map" aria-pressed="${f.view === "map" && f.fav}">♥ Favoris</button>
      </span>
    </div>
    <div class="filters" ${f.open ? "" : "hidden"}>
      ${groups.filter((g) => GROUPS[g] && options(g, places).length > 2).map((g) => `
        <div class="filter-group" role="group" aria-label="${esc(GROUPS[g].label)}">
          <div class="filter-group__label">${esc(GROUPS[g].label)}</div>
          <div class="chips">
            ${options(g, places).map(([value, label, flag]) => `
              <button class="chip" data-filter="${g}" data-value="${esc(value)}" aria-pressed="${f[g] === value}">${flag ? flagSvg(flag, "flag flag--chip") : ""}${esc(label)}</button>`).join("")}
          </div>
        </div>`).join("")}
    </div>`;
}

/* ---------- « Quand ? » et envies (Chercher, v2.24) ---------- */
function renderWhen(f) {
  const chip = (attr, v, label, on) => `<button class="chip" ${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  const days = nextDays();
  return `
    <div class="when" role="group" aria-label="Quand et envie de quoi">
      <div class="filter-group__label">Quand ?</div>
      <div class="chips chips--wrap">${chip('data-filter="day" data-value', "all", "N'importe quand", f.day === "all")}${days.map((d, i) => chip('data-filter="day" data-value', String(i), d.label, f.day === String(i))).join("")}</div>
      ${f.day !== "all" ? `<div class="chips chips--wrap">${chip('data-filter="mom" data-value', "all", "Toute la journée", f.mom === "all")}${MOMENTS.map(([k, l, h]) => chip('data-filter="mom" data-value', k, `${l} (${h})`, f.mom === k)).join("")}</div>` : ""}
      <div class="filter-group__label">Envie de quoi ? <span class="hint">plusieurs possibles</span></div>
      <div class="chips chips--wrap">${WHATS.map(([k, l]) => chip("data-multi", k, l, (f.whats || []).includes(k))).join("")}</div>
      ${f.day !== "all" ? `<label class="check when__unsure"><input type="checkbox" data-unsure ${f.unsure ? "checked" : ""}> Montrer aussi les lieux sans horaires précis (à vérifier)</label>` : ""}
    </div>`;
}
