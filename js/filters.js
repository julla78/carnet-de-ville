/* ==========================================================================
   Filtres combinables en temps réel.
   Chaque onglet garde son propre état de filtres pendant la session.
   ========================================================================== */
import { ZONES, CATEGORIES, SEASONS, SERVICES, ref } from "./data.js";
import { flagSvg, filterCountries } from "./flags.js";
import { peek, isFav, isWish, PRE_FAV } from "./store.js";
import { isReco, recosShown } from "./recos.js";
import { isOpenNow, nyClock } from "./hours.js";
import { esc } from "./util.js";
import { walkOf, ownStart, FROM } from "./trajet.js";
import { keywords, hasWord } from "./motscles.js";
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
  walk: { label: "À pied", options: [["all", "Peu importe"], ["5", "≤ 5 min"], ["10", "≤ 10 min"], ["15", "≤ 15 min"]] },
  season: { label: "Saison", options: [["all", "Toute l'année"], ...SEASONS.map((s) => [s, s])] },
  /* v2.24 : « Affiner » (venus de « Quel jour, quelle heure ? ») */
  price: { label: "Prix", lazy: () => PRICES },
  trip: { label: "Trajet (estimé)", lazy: () => TRIPS },
  inout: { label: "À l'abri ou dehors", options: [["all", "Peu importe"], ["in", "☔ À l'abri"], ["out", "🌿 Dehors"]] },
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
    const sorted = [...counts].sort((a, b) => (counts.size > 12 ? 0 : b[1] - a[1]) || names.get(a[0]).localeCompare(names.get(b[0]), "fr"));
    return [["all", "Tous"], ...sorted.map(([c]) => [c, names.get(c), c === "INTL" ? null : c])];
  }
  const counts = new Map();
  for (const p of places) if (p[def.dynamic]) counts.set(p[def.dynamic], (counts.get(p[def.dynamic]) || 0) + 1);
  const flagOf = new Map(ref.places.filter((p) => p.country && p.cuisine).map((p) => [p.cuisine, p.country]));
  // Une longue liste se lit par ordre alphabétique : on y cherche un nom connu.
  const sorted = [...counts].sort((a, b) => (counts.size > 12 ? 0 : b[1] - a[1]) || a[0].localeCompare(b[0], "fr"));
  return [["all", "Tous"], ...sorted.map(([v]) => [v, v, def.dynamic === "cuisine" ? flagOf.get(v) : null])];
}

export function initialFilters() {
  return { q: "", service: "all", gf: "all", zone: "all", category: "all", cuisine: "all", placeType: "all", country: "all", walk: "all", season: "all", status: "all", kind: "all", day: "all", mom: "all", whats: [], prices: [], price: "all", trip: "all", inout: "all", who: "all", nobook: false, unsure: false, reco: false, fav: false, wish: false, rain: false, openNow: false, free: false, canEat: false, open: false, view: "list" };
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
    if (f.walk !== "all" && !(walkOf(p)?.min <= Number(f.walk))) return false;
    // Une fiche sans saison précisée est valable toute l'année.
    if (f.season !== "all" && p.seasons?.length && !p.seasons.includes(f.season)) return false;
    // v2.93 : Recos, favoris et envies s'additionnent (l'un OU l'autre) ; les autres raccourcis restreignent (ET).
    const reco = f.reco && recosShown(); // recos masquées dans Mon Carnet : le raccourci ne compte plus
    if ((reco || f.fav || f.wish) && !((reco && isReco(p)) || (f.fav && isFav(p.id)) || (f.wish && isWish(p.id)))) return false;
    if (f.rain && p.shelter !== "abri") return false;
    if (f.free && !f.prices?.length && !isFree(p)) return false;
    if (f.canEat && !canEat(p)) return false;
    if (f.openNow && isOpenNow(p) !== true) return false;
    // v2.78 : niveaux de prix cumulables ($ à $$$$ ; v2.102 : $$$$$ = très, très cher, perles d'exception), comme sur Google Maps ; une fiche sans prix (poste, pressing…) n'en a aucun.
    if (f.prices?.length && !(f.free && isFree(p))) { // « Gratuit » + « $ » = l'un ou l'autre
      const pf = p.priceFlags || {};
      if (!p.price || pf.max == null) return false;
      const lo = Math.max(1, pf.min ?? 1);
      if (!f.prices.some((l) => l >= lo && l <= pf.max)) return false;
    }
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
      const hay = norm([p.name, p.zone, hoodLabel(p), p.category, (p.services || []).join(" "), p.cuisine, p.placeType, p.address, p.about, p.desc, (p.tags || []).filter((t) => t !== PRE_FAV).join(" "), (p.plan || []).join(" "), mine?.note].join(" ")) + " " + keywords(p);
      if (!q.split(/\s+/).every((w) => hasWord(hay, w))) return false;
    }
    return true;
  });
}

/* ---------- Barre de recherche (v2.26 : tout sur une seule page) ----------
   Retour sur la v2.25 : plus de panneaux à ouvrir, tout sur la page,
   et « Tout effacer » facile à trouver, en haut. v2.116 : tous les choix se
   voient d'un coup d'œil, sans défiler de côté (sauf les jours),
   les filtres secondaires sont repliés sous « Plus de filtres (n) », et une
   barre collée en haut résume « N résultats ↓ · Tout effacer (n) ». */
const PRACTICAL = [
  ["free", "Gratuit"],
  ["nobook", "Sans réservation"],
  ["canEat", "Sans gluten sûr"],
];
const PAIRS = { inout: [["in", "☔ À l'abri"], ["out", "🌿 Dehors"]], who: [["solo", "Seule"], ["friends", "Avec des amis"]] };
const shortDay = (d, i) => (i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : d.label.replace(/^([A-Za-zéû]{3})[a-zéû]*/, "$1."));
const chip = (attrs, label, on) => `<button class="chip" ${attrs} aria-pressed="${on}">${esc(label)}</button>`;
const labelOf = (g, v, places) => (options(g, places).find(([x]) => x === v) || [v, v])[1];
const practicalFor = (groups) => PRACTICAL.filter(([k]) => (k !== "canEat" || groups.includes("gf")) && (k !== "free" || !groups.includes("price")));
const SECONDARY = (groups) => groups.filter((g) => GROUPS[g] && !(g in PAIRS) && g !== "zone" && g !== "price");

/** Ce qu'on trouve sous « Plus de filtres », les plus demandés d'abord. */
const HINT = { placeType: "type de lieu", cuisine: "cuisine", country: "pays", season: "saison", trip: "trajet" };

/** Libellés courts des pastilles des filtres secondaires. */
const PILL = {
  zone: (l) => l, placeType: (l) => l, cuisine: (l) => l, country: (l) => l, season: (l) => l,
  trip: (l) => `Trajet ${l}`, price: (l) => l, walk: (l) => (l === "≤ 15 min" ? "📍 Près de chez moi" : `À pied ${l}`), gf: (l) => l, service: (l) => l,
};

/* v2.93 : rangée de raccourcis en haut de Chercher et de chaque rubrique.
   Plusieurs à la fois : Recos + Favoris s'additionnent ; J'y suis allée et Jamais testé s'excluent ;
   Près de chez moi et Maintenant restreignent ce qui reste. */
const SHORTCUTS = [
  [`data-quick="reco"`, "★ Recos", (f) => !!f.reco && recosShown(), "chip--home"],
  [`data-quick="fav"`, "♥ Favoris", (f) => !!f.fav, "chip--fav"],
  [`data-quick="wish"`, "♡ Mes envies", (f) => !!f.wish, "chip--wish"],
  [`data-filter="status" data-value="done"`, "✓ J'y suis allée", (f) => f.status === "done", ""],
  [`data-filter="status" data-value="todo"`, "Jamais testé", (f) => f.status === "todo", ""],
  [`data-filter="walk" data-value="15" title="À 15 min au plus à pied, du plus proche au plus loin"`, "📍 Près de chez moi", (f) => f.walk === "15", ""],
  [`data-now`, "⏱ Maintenant", (f) => !!f.openNow, ""],
];
/** Ce filtre secondaire est déjà montré, allumé, dans la rangée de raccourcis. */
const inQuick = (g, f) => (g === "walk" && f.walk === "15") || (g === "status" && (f.status === "done" || f.status === "todo"));
const quickCount = (f) => SHORTCUTS.filter(([, , on]) => on(f)).length;
const shortcuts = () => SHORTCUTS.filter(([a]) => a !== `data-quick="reco"` || recosShown());
/** Rangée de raccourcis, exportée pour l'onglet Carte et le guide des visiteurs (v2.94). */
export const quickRow = (f, only = null) => `<div class="row row--wrap quickrow" role="group" aria-label="Raccourcis">
      ${shortcuts().filter(([a]) => !only || only.some((k) => a.includes(k))).map(([a, l, on, c]) => `<button class="chip${c ? ` ${c}` : ""}" ${a} aria-pressed="${on(f)}">${esc(l)}</button>`).join("")}
    </div>${f.openNow ? `<p class="hint quickrow__hint">Maintenant : ouvert à ${nyClock()}, heure de New York</p>` : ""}${f.walk !== "all" && (!only || only.includes("walk")) ? `<p class="hint quickrow__hint">${ownStart()
      ? `À pied depuis chez toi · <button type="button" class="linklike" data-start="reset">Oublier ce point</button>`
      : `À pied depuis ${FROM} · <button type="button" class="linklike" data-start="here">Je suis chez moi : compter d'ici</button>`}</p>` : ""}`;

/** Nombre total de choix actifs (pour « Tout effacer (n) »). */
export function activeCount(f, groups) {
  return quickCount(f) + (groups.includes("when") && f.day !== "all" ? 1 : 0) + (groups.includes("what") ? (f.whats || []).length : 0)
    + groups.filter((g) => GROUPS[g] && f[g] !== "all" && !inQuick(g, f)).length + practicalFor(groups).filter(([k]) => f[k]).length
    + (f.rain ? 1 : 0) + (groups.includes("price") ? (f.prices || []).length + (f.free ? 1 : 0) : 0);
}
const secondaryCount = (f, groups) => SECONDARY(groups).filter((g) => f[g] !== "all" && !inQuick(g, f)).length;

function secondaryPills(f, groups, places) {
  // Les raccourcis du haut se voient déjà, allumés : pas de pastille en double.
  const pills = SECONDARY(groups).filter((g) => f[g] !== "all" && !inQuick(g, f))
    .map((g) => [`data-clear="${g}"`, PILL[g] ? PILL[g](labelOf(g, f[g], places)) : `${GROUPS[g].label} : ${labelOf(g, f[g], places)}`]);
  if (f.rain) pills.push([`data-clear="rain"`, "☂ À l'abri"]);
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

    ${quickRow(f)}

    ${hasWhen ? `<section class="sect">
      ${title("Quand ?", f.day !== "all" ? "1" : "")}
      <div class="row">
        ${chip(`data-filter="day" data-value="all"`, "N'importe quand", f.day === "all" && !f.openNow)}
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
      <div class="row row--wrap">${WHATS.map(([k, l]) => chip(`data-multi="${esc(k)}"`, l, (f.whats || []).includes(k))).join("")}</div>
    </section>` : ""}

    ${groups.includes("zone") ? whereHtml(f, places, title) : ""}

    ${groups.includes("price") ? `<section class="sect">
      ${title("Prix ?", ((f.prices || []).length + (f.free ? 1 : 0)) || "")}
      <div class="row row--wrap">
        ${chip(`data-quick="free"`, "Gratuit", f.free)}
        ${[1, 2, 3, 4, 5].map((n) => chip(`data-price="${n}"${n === 5 ? ' title="Très, très cher : perle d\'exception, plus de 150 $ par personne"' : ""}`, "$".repeat(n), (f.prices || []).includes(n))).join("")}
      </div>
    </section>` : ""}

    <section class="sect">
      ${title("Pratique", (practicalFor(groups).filter(([k]) => f[k]).length + Object.keys(PAIRS).filter((g) => groups.includes(g) && f[g] !== "all").length) || "")}
      <div class="row row--wrap">
        ${practicalFor(groups).map(([k, l]) => chip(`data-quick="${k}"`, l, f[k])).join("")}
        ${Object.entries(PAIRS).filter(([g]) => groups.includes(g)).map(([g, opts]) => `<span class="pair">${opts.map(([v, l]) => chip(`data-filter="${g}" data-value="${v}"`, l, f[g] === v)).join("")}</span>`).join("")}
      </div>
    </section>

    <details class="more-filters" ${f.moreOpen ? "open" : ""}>
      <summary data-more-filters><span class="more-filters__l">Plus de filtres${n2 ? ` <span class="more-filters__n">${n2}</span>` : ""}</span> <span class="more-filters__h">${[...new Set(SECONDARY(groups).map((g) => HINT[g]).filter(Boolean))].slice(0, 3).join(", ")}…</span><span class="more-filters__c" aria-hidden="true">▾</span></summary>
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
      <div class="row row--wrap">
        ${btn("all", "Partout", null, v === "all" && f.walk === "all")}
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
      ${seg(`data-action="carte-all"`, "Tout autour de moi", !f.fav && !f.wish && !(f.reco && recosShown()))}
      ${seg(`data-action="wish-map"`, "♡ Envies", !!f.wish)}
      ${seg(`data-action="fav-map"`, "♥ Favoris", !!f.fav)}
    </div>
    ${quickRow(f, ['"reco"', "status", "data-now"])}`;
}
