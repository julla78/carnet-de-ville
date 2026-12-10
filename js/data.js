/* ==========================================================================
   Données de référence (lecture seule) + fusion avec le carnet personnel.
   ========================================================================== */
import { carnet, peek } from "./store.js";

export const ref = { places: [], quotes: [], moods: [], walks: [], events: [] };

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
  const [places, quotes, moods, walks, events] = await Promise.all([get("places"), get("quotes"), get("moods"), get("walks").catch(() => ({ walks: [] })), get("events").catch(() => ({ events: [] }))]);
  ref.places = places.places;
  ref.quotes = quotes.quotes;
  ref.moods = moods.moods;
  ref.yoga = moods.yoga || null;
  ref.walks = walks.walks;
  ref.events = events.events;
}

/* Listes officielles des filtres (ordre d'affichage). */
export const ZONES = ["East Harlem & UES (103 St)", "Harlem & Bronx", "Midtown", "Downtown", "Brooklyn", "Queens & Îles"];
export const CATEGORIES = [
  "Restaurants & Cafés", "Travailler", "Danse & Musique", "Musées & Art", "Théâtre & Spectacles",
  "Cours & Ateliers", "Balades & Plages", "Spas & Piscines", "Courses & Monde", "Librairies, Papeterie & Cadeaux", "Comme une New-Yorkaise",
];
export const SEASONS = ["Printemps", "Été", "Automne", "Hiver"];
/** Ce que sert un lieu (un même lieu peut tout faire : brunch, café et resto). */
export const SERVICES = ["Brunch", "Café", "Resto", "Bar"];
export const GF = {
  "100": "100 % GF",
  options: "Options GF sûres",
  confirmer: "GF à confirmer",
  peu: "Peu d'options GF",
  na: "",
};
/** Champs qu'on peut corriger localement sur une fiche de référence. */
export const EDITABLE = ["name", "desc", "zone", "category", "placeType", "cuisine", "country", "price", "gf", "gfNote", "seasons", "services", "tags", "booking", "hours", "address", "url", "about"];

/** Fiche affichée = référence + corrections locales éventuelles. */
export function view(place) {
  const mine = peek(place.id);
  const edits = mine?.edits || {};
  const merged = { ...place, ...edits };
  if (edits.address) merged.mapsQuery = `${merged.name}, ${edits.address}`;
  merged.isEdited = Object.keys(edits).length > 0;
  return merged;
}

/** Toutes les fiches : référence + adresses ajoutées. */
export function allPlaces() {
  return [...ref.places.map(view), ...carnet.custom.map((p) => ({ ...p, isMine: true }))];
}

export function findPlace(id) {
  const r = ref.places.find((p) => p.id === id);
  if (r) return view(r);
  const c = carnet.custom.find((p) => p.id === id);
  return c ? { ...c, isMine: true } : null;
}

export function moods() {
  return carnet.moods || structuredClone(ref.moods);
}
