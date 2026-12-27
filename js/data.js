/* ==========================================================================
   Données de référence (lecture seule) + fusion avec le carnet personnel.
   ========================================================================== */
import { carnet, peek } from "./store.js";

export const ref = { hoods: null, places: [], quotes: [], moods: [], walks: [], events: [], rituals: [], english: [], visite: null };

/** Date du jour à New York, « 2026-12-27 ». */
function nyDate(d = new Date()) {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); } catch {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
}
/* Dates qui se mettent à jour seules :
   - `until` : dernier jour utile ; ensuite la fiche (ou le conseil de saison) disparaît,
     sauf si elle est dans le carnet : elle y reste alors, avec le badge `closed`
     (« Fermé » pour un lieu, « Terminé » par défaut) ;
   - `later: [{ on, set }]` : à partir de `on`, les champs de `set` remplacent ceux de la fiche. */
const current = (x, now) => !x.until || now <= x.until;
export function atDate(list, now = nyDate()) {
  return list.filter((p) => current(p, now) || peek(p.id)).map((p) => {
    if (!current(p, now)) { const ended = p.closed || "Terminé"; return { ...p, ended, openHours: null, hours: ended }; }
    if (!p.later) return p;
    const { later, ...rest } = p;
    return later.filter((l) => now >= l.on).reduce((acc, l) => ({ ...acc, ...l.set }), rest);
  });
}

/**
 * Les données sont chargées par des <script src="data/*.js"> classiques
 * (window.ILNY_DATA), ce qui fonctionne aussi en ouvrant index.html en local.
 * Repli sur fetch() des .json si ces scripts sont absents.
 */
export async function loadReference() {
  const get = (name) => window.ILNY_DATA?.[name]
    ? Promise.resolve(window.ILNY_DATA[name])
    : fetch(`data/${name}.json`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(name);
      return r.json();
    });
  const [places, quotes, moods, walks, events, rituals, english, visite, hoods] = await Promise.all([get("places"), get("quotes"), get("moods"), get("walks").catch(() => ({ walks: [] })), get("events").catch(() => ({ events: [] })), get("rituals").catch(() => ({ rituals: [] })), get("english").catch(() => ({ english: [] })), get("visite").catch(() => null), get("hoods").catch(() => null)]);
  ref.places = atDate(places.places);
  ref.quotes = quotes.quotes;
  ref.moods = moods.moods;
  ref.yoga = moods.yoga || null;
  ref.walks = walks.walks;
  ref.events = events.events;
  ref.rituals = rituals.rituals;
  ref.english = english.english;
  const now = nyDate();
  ref.visite = visite && { ...visite, saisons: visite.saisons.map((x) => ({ ...x, items: x.items.filter((it) => current(it, now)) })) };
  ref.hoods = hoods;
}

/* Listes officielles des filtres (ordre d'affichage). */
export const ZONES = ["East Harlem & UES (103 St)", "Harlem & Bronx", "Midtown", "Downtown", "Brooklyn", "Queens & Îles", "Hors de New York"];
export const CATEGORIES = [
  "Restaurants & Cafés", "Travailler", "Danse & Musique", "Musées & Art", "Théâtre & Spectacles",
  "Cours & Ateliers", "Balades & Plages", "Spas & Piscines", "Courses & Monde", "Librairies, Papeterie & Cadeaux", "Comme une New-Yorkaise",
  "Cinéma", "Rencontres", "Escapades d'un jour", "Sport", "Beauté", "Monuments & Visites", "Pratique",
];
export const SEASONS = ["Printemps", "Été", "Automne", "Hiver"];
/** Ce que sert un lieu (un même lieu peut tout faire : brunch, café et resto). */
export const SERVICES = ["Brunch", "Café", "Resto", "Bar"];
/** À l'abri de la pluie ou non (champ « shelter » calculé par les outils). */
/** Espace dehors vérifié (v2.84, les outils). */
export const OUTDOOR = { terrasse: "☀ Terrasse", jardin: "🌿 Jardin", rooftop: "🏙 Rooftop", pleinair: "☀ En plein air" };
export const SHELTER = { abri: "À l'abri", dehors: "En plein air", mixte: "Dedans et dehors" };
export const GF = {
  "100": "100 % GF",
  options: "Options GF sûres",
  confirmer: "GF à confirmer",
  peu: "Peu d'options GF",
  na: "",
};
/** Champs qu'on peut corriger localement sur une fiche de référence. */
export const EDITABLE = ["name", "desc", "zone", "category", "placeType", "cuisine", "country", "price", "gf", "gfNote", "seasons", "services", "tags", "shelter", "booking", "hours", "format", "trip", "address", "url", "about"];

/** Fiche affichée = référence + corrections locales éventuelles. */
export function view(place) {
  const mine = peek(place.id);
  const edits = mine?.edits || {};
  const merged = { ...place, ...edits };
  if (edits.address) merged.mapsQuery = `${merged.name}, ${edits.address}`;
  // Horaires corrigés à la main : les horaires structurés d'origine ne valent plus.
  if (edits.hours != null && edits.hours !== place.hours) delete merged.openHours;
  merged.isEdited = Object.keys(edits).length > 0;
  return merged;
}

/** Toutes les fiches : référence + adresses ajoutées, sans les lieux déconseillés (v2.94). */
export function allPlaces({ withBad = false } = {}) {
  const all = [...ref.places.map(view), ...carnet.custom.map((p) => ({ ...p, isMine: true }))];
  return withBad ? all : all.filter((p) => carnet.places[p.id]?.bad !== true);
}

export function findPlace(id) {
  const r = ref.places.find((p) => p.id === id);
  if (r) return view(r);
  const c = carnet.custom.find((p) => p.id === id);
  return c ? { ...c, isMine: true } : null;
}

export function moods() {
  return carnet.moods || JSON.parse(JSON.stringify(ref.moods));
}
