/* ==========================================================================
   Filtres combinables en temps réel.
   Chaque onglet garde son propre état de filtres pendant la session.
   ========================================================================== */
import { ZONES, CATEGORIES, SEASONS, SERVICES, ref } from "./data.js";
import { flagSvg, filterCountries } from "./flags.js";
import { peek, isFav, isWish, PRE_FAV } from "./store.js";
import { isOpenNow } from "./hours.js";
import { esc } from "./util.js";
import { BOROS, OUTSIDE, matchHood, hoodCounts, hoodValueLabel, hoodLabel } from "./hoods.js";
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
  who: { label: "Avec qui", options: [["all", "Peu importe"], ["solo", "Seule"], ["friends", "Avec des amis"]] },
  status: {
    label: "Mon carnet",
    options: [["all", "Tous"], ["todo", "À faire"], ["done", "J'y suis allée"], ["five", "5 étoiles"], ["mine", "Ajoutées par moi"], ["photo", "Avec photo"]],
  },
};

/** Filtres pratiques toujours visibles, à côté de la recherche (on les active d'un geste). */
export const QUICK = [
  ["wish", "♡ Mes envies", "Seulement les lieux que je veux tester (cœur bleu)"],
  ["fav", "♥ Mes favoris", "Seulement les lieux où je suis allée et que j'ai adorés (cœur rouge)"],
  ["rain", "☂ Plan pluie", "Seulement les lieux où l'on est à l'abri"],
  ["openNow", "Ouvert maintenant", "Seulement les lieux dont les horaires sont connus et qui sont ouverts à cette heure-ci (heure de New York)"],
  ["free", "Gratuit", "Gratuit, au moins en partie (entrée libre, accès gratuit)"],
  ["nobook", "Sans réservation", "Seulement les lieux où l'on peut entrer sans réserver (d'après la fiche)"],
  ["canEat", "Sans gluten sûr", "Seulement les lieux 100 % sans gluten ou avec des options sans gluten sûres (les autres restent visibles quand ce filtre est éteint)"],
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
  return { q: "", service: "all", gf: "all", zone: "all", category: "all", cuisine: "all", placeType: "all", country: "all", walk: "all", season: "all", status: "all", kind: "all", day: "all", mom: "all", whats: [], price: "all", trip: "all", inout: "all", who: "all", nobook: false, unsure: false, fav: false, wish: false, rain: false, openNow: false, free: false, canEat: false, open: false, view: "list" };
}

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Applique les filtres (ET logique entre groupes). */
export function applyFilters(places, f) {
  const q = norm(f.q);
  return places.filter((p) => {
    const mine = peek(p.id);
    if (f.service && f.service !== "all" && !(p.services || []).includes(f.service)) return false;
    if (f.gf !== "all" && p.gf !== f.gf) return false;
    if (f.zone !== "all" && !matchHood(p, f.zone)) return false;
    if (f.category !== "all" && p.category !== f.category) return false;
    if (f.cuisine !== "all" && p.cuisine !== f.cuisine) return false;
    if (f.placeType !== "all" && p.placeType !== f.placeType) return false;
    if (f.country && f.country !== "all" && !filterCountries(p.country).some(([c]) => c === f.country)) return false;
    if (f.walk !== "all" && !(p.walk103 != null && p.walk103 <= Number(f.walk))) return false;
    // Une fiche sans saison précisée est valable toute l'année.
    if (f.season !== "all" && p.seasons?.length && !p.seasons.includes(f.season)) return false;
    // Envies et favoris : l'un, l'autre, ou les deux ensemble (OU), jamais « les deux à la fois ».
    if ((f.fav || f.wish) && !((f.fav && isFav(p.id)) || (f.wish && isWish(p.id)))) return false;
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
      const hay = norm([p.name, p.zone, hoodLabel(p), p.category, (p.services || []).join(" "), p.cuisine, p.placeType, p.address, p.about, p.desc, (p.tags || []).filter((t) => t !== PRE_FAV).join(" "), (p.plan || []).join(" "), mine?.note].join(" "));
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/* ---------- Barre de recherche (v2.26 : tout sur une seule page) ----------
   Retour de Julie sur la v2.25 : plus de panneaux à ouvrir, tout sur la page,
   et « Tout effacer » facile à trouver, en haut. Revue design : chaque groupe
   tient sur une ou deux lignes qui défilent de côté (la page reste courte),
   les filtres secondaires sont repliés sous « Plus de filtres (n) », et une
   barre collée en haut résume « N résultats ↓ · Tout effacer (n) ». */
const PRACTICAL = [
  ["free", "Gratuit"],
  ["nobook", "Sans réservation"],
  ["canEat", "Sans gluten sûr"],
  ["wish", "♡ Envies"],
  ["fav", "♥ Favoris"],
];
const PAIRS = { inout: [["in", "☂ Dedans"], ["out", "☀ Dehors"]], who: [["solo", "Seule"], ["friends", "Avec des amis"]] };
const shortDay = (d, i) => (i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : d.label.replace(/^([A-Za-zéû]{3})[a-zéû]*/, "$1."));
const chip = (attrs, label, on) => `<button class="chip" ${attrs} aria-pressed="${on}">${esc(label)}</button>`;
const labelOf = (g, v, places) => (options(g, places).find(([x]) => x === v) || [v, v])[1];
const practicalFor = (groups) => PRACTICAL.filter(([k]) => k !== "canEat" || groups.includes("gf"));
const SECONDARY = (groups) => groups.filter((g) => GROUPS[g] && !(g in PAIRS) && g !== "zone");

/** Libellés courts des pastilles des filtres secondaires. */
const PILL = {
  zone: (l) => l, placeType: (l) => l, cuisine: (l) => l, country: (l) => l, season: (l) => l,
  trip: (l) => `Trajet ${l}`, price: (l) => l, walk: (l) => `À pied ${l}`, gf: (l) => l, service: (l) => l,
};

/** Nombre total de choix actifs (pour « Tout effacer (n) »). */
export function activeCount(f, groups) {
  return (groups.includes("when") && f.day !== "all" ? 1 : 0) + (groups.includes("what") ? (f.whats || []).length : 0)
    + groups.filter((g) => GROUPS[g] && f[g] !== "all").length + practicalFor(groups).filter(([k]) => f[k]).length
    + (f.rain ? 1 : 0) + (f.openNow ? 1 : 0);
}
const secondaryCount = (f, groups) => SECONDARY(groups).filter((g) => f[g] !== "all").length;

function secondaryPills(f, groups, places) {
  const pills = SECONDARY(groups).filter((g) => f[g] !== "all")
    .map((g) => [`data-clear="${g}"`, PILL[g] ? PILL[g](labelOf(g, f[g], places)) : `${GROUPS[g].label} : ${labelOf(g, f[g], places)}`]);
  if (f.rain) pills.push([`data-clear="rain"`, "☂ À l'abri"]);
  if (f.openNow) pills.push([`data-clear="openNow"`, "Ouvert maintenant"]);
  return pills.length ? `<div class="active">${pills.map(([a, l]) => `<button class="pill" ${a} aria-label="Retirer : ${esc(l)}">${esc(l)} <span aria-hidden="true">×</span></button>`).join("")}</div>` : "";
}

export function renderFilters(f, groups, places = []) {
  const hasWhen = groups.includes("when");
  const hasWhat = groups.includes("what");
  const n = activeCount(f, groups);
  const n2 = secondaryCount(f, groups);
  const days = nextDays();
  const title = (t, k) => `<h3 class="sect__t">${t}${k ? ` <span class="sect__n">${k}</span>` : ""}</h3>`;
  return `
    <label class="visually-hidden" for="search">Rechercher</label>
    <input id="search" class="search" type="search" placeholder="${hasWhat ? "Nom, quartier, envie (tacos, jazz…)" : "Chercher dans cette rubrique…"}" value="${esc(f.q)}" autocomplete="off">
    <div class="sumbar" ${n || f.q ? "" : "hidden"}>
      <button class="sumbar__count" data-goto-results><span id="sumcount"></span> ↓</button>
      <button class="sumbar__reset" data-action="reset-filters">Tout effacer${n ? ` (${n})` : ""}</button>
    </div>

    ${hasWhen ? `<section class="sect">
      ${title("Quand ?", f.day !== "all" ? "1" : "")}
      <div class="row">
        ${chip(`data-filter="day" data-value="all"`, "N'importe quand", f.day === "all")}
        ${chip(`data-now`, "Maintenant", false)}
        ${days.map((d, i) => chip(`data-filter="day" data-value="${i}"`, shortDay(d, i), f.day === String(i))).join("")}
      </div>
      ${f.day !== "all" ? `<div class="row">
        ${chip(`data-filter="mom" data-value="all"`, "Toute la journée", f.mom === "all")}
        ${MOMENTS.map(([k, l, h]) => chip(`data-filter="mom" data-value="${k}" title="${esc(h)}"`, l, f.mom === k)).join("")}
      </div>
      <label class="check sect__check"><input type="checkbox" data-unsure ${f.unsure ? "checked" : ""}> Montrer aussi les lieux aux horaires inconnus</label>` : ""}
    </section>` : ""}

    ${hasWhat ? `<section class="sect">
      ${title("Quoi ?", (f.whats || []).length || "")} <span class="hint sect__hint">plusieurs possibles</span>
      <div class="row row--two">${WHATS.map(([k, l]) => chip(`data-multi="${esc(k)}"`, l, (f.whats || []).includes(k))).join("")}</div>
    </section>` : ""}

    ${groups.includes("zone") ? whereHtml(f, places, title) : ""}

    <section class="sect">
      ${title("Pratique", (practicalFor(groups).filter(([k]) => f[k]).length + Object.keys(PAIRS).filter((g) => groups.includes(g) && f[g] !== "all").length) || "")}
      <div class="row">
        ${practicalFor(groups).map(([k, l]) => chip(`data-quick="${k}"`, l, f[k])).join("")}
        ${Object.entries(PAIRS).filter(([g]) => groups.includes(g)).map(([g, opts]) => `<span class="pair">${opts.map(([v, l]) => chip(`data-filter="${g}" data-value="${v}"`, l, f[g] === v)).join("")}</span>`).join("")}
      </div>
    </section>

    <details class="more-filters" ${f.moreOpen ? "open" : ""}>
      <summary data-more-filters>Plus de filtres${n2 ? ` (${n2})` : ""} · <span class="hint">prix, trajet, cuisine, pays…</span></summary>
      ${groupsHtml(f, SECONDARY(groups), places)}
    </details>
    ${secondaryPills(f, groups, places)}`;
}

/* « Où ? » (v2.27) : les boroughs, puis tous les quartiers du borough choisi,
   par ordre alphabétique (on cherche un nom connu), avec le nombre de fiches. */
function whereHtml(f, places, title) {
  const { boros, outside } = hoodCounts(places);
  const v = f.zone || "all";
  const boroOn = v.startsWith("b:") ? v.slice(2) : v.startsWith("h:") ? [...boros].find(([, B]) => B.hoods.has(v.slice(2)))?.[0] : null;
  const num = (n) => ` <span class="chip__n">${n}</span>`;
  const btn = (val, label, n, on, off) => `<button class="chip" data-filter="zone" data-value="${esc(val)}"${off ? ` data-off="${esc(off)}"` : ""} aria-pressed="${on}">${esc(label)}${n != null ? num(n) : ""}</button>`;
  const B = boroOn && boros.get(boroOn);
  const hoods = B ? [...B.hoods].sort((a, b) => a[0].localeCompare(b[0], "fr")) : [];
  return `<section class="sect">
      ${title("Où ?", v !== "all" ? "1" : "")} <span class="hint sect__hint">${B ? "choisis un quartier" : "un borough, puis un quartier"}</span>
      <div class="row">
        ${btn("all", "Partout", null, v === "all")}
        ${BOROS.filter((b) => boros.get(b).n).map((b) => btn(`b:${b}`, b, boros.get(b).n, boroOn === b)).join("")}
        ${outside ? btn("x", OUTSIDE, outside, v === "x") : ""}
      </div>
      ${B && hoods.length ? `<div class="hoods">
        ${btn(`b:${boroOn}`, `Tout ${boroOn}`, null, v === `b:${boroOn}`)}
        ${hoods.map(([h, n]) => btn(`h:${h}`, h, n, v === `h:${h}`, `b:${boroOn}`)).join("")}
      </div>` : ""}
    </section>`;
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

/** Barre au-dessus des fiches : Type (Chercher) avec les nombres, puis Liste / Carte (les favoris : filtre « ♥ Favoris » ou onglet Carte). */
export function renderResultsBar(f, counts) {
  const seg = (attrs, label, on) => `<button class="seg__btn" ${attrs} aria-pressed="${on}">${label}</button>`;
  return `
    ${counts ? `<div class="seg seg--full seg--type" role="group" aria-label="Type">
      ${seg(`data-filter="kind" data-value="all"`, `Tout <b>${counts.all}</b>`, f.kind === "all")}
      ${seg(`data-filter="kind" data-value="places"`, `Adresses <b>${counts.places}</b>`, f.kind === "places")}
      ${seg(`data-filter="kind" data-value="walks"`, `Balades <b>${counts.walks}</b>`, f.kind === "walks")}
      ${seg(`data-filter="kind" data-value="events"`, `Événements <b>${counts.events}</b>`, f.kind === "events")}
    </div>` : ""}
    <div class="seg seg--full" role="group" aria-label="Affichage">
      ${seg(`data-action="view-list"`, "Liste", f.view === "list")}
      ${seg(`data-action="view-map"`, "Carte", f.view === "map")}
    </div>`;
}

/** Onglet Carte (v2.51) : trois boutons seulement, pour ne pas refaire Chercher. */
export function renderCarteBar(f) {
  const seg = (attrs, label, on) => `<button class="seg__btn" ${attrs} aria-pressed="${on}">${label}</button>`;
  return `
    <div class="seg seg--full" role="group" aria-label="Que montrer sur la carte ?">
      ${seg(`data-action="carte-all"`, "Tout autour de moi", !f.fav && !f.wish)}
      ${seg(`data-action="wish-map"`, "♡ Envies", !!f.wish)}
      ${seg(`data-action="fav-map"`, "♥ Favoris", !!f.fav)}
    </div>
    <div class="chips carte-chips">
      <button class="chip" data-quick="openNow" aria-pressed="${!!f.openNow}">Ouvert maintenant</button>
    </div>`;
}
