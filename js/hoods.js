/* ==========================================================================
   Quartiers usuels de New York (SoHo, NoLita, Upper West Side, Williamsburg…)
   v2.27 : demande de Julie, voir les vrais quartiers dans les filtres.
   Chaque fiche reçoit ses quartiers (tools/hoods.py, d'après l'adresse et les
   points sur la carte, contours Pediacities). Valeur du filtre « zone » :
   "all", "b:Manhattan" (tout un borough), "h:SoHo" (un quartier),
   "x" (Hors de New York).
   ========================================================================== */
import { ref } from "./data.js";

export const BOROS = ["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"];
export const OUTSIDE = "Hors de New York";
const ZONE_BORO = {
  "East Harlem & UES (103 St)": "Manhattan", "Harlem & Bronx": "Manhattan", Midtown: "Manhattan", Downtown: "Manhattan",
  Uptown: "Manhattan", Brooklyn: "Brooklyn", "Queens & Îles": "Queens", Queens: "Queens", Bronx: "Bronx", "Staten Island": "Staten Island",
};
const H = () => ref.hoods || { places: {}, walks: {}, events: {} };

/** [[quartier, borough], …] d'une fiche, d'une balade ("walk") ou d'un événement ("event"). */
export function hoodsOf(x, kind = "place") {
  const list = H()[kind === "walk" ? "walks" : kind === "event" ? "events" : "places"][x.id];
  if (list?.length) return list;
  const b = ZONE_BORO[x.zone];
  return b ? [[null, b]] : [];
}

/** Nom court affiché sur les cartes : « SoHo », « SoHo · Williamsburg », sinon la zone. */
export function hoodLabel(p) {
  if (p.zone === OUTSIDE) return OUTSIDE;
  const names = hoodsOf(p).map(([h]) => h).filter(Boolean);
  if (!names.length) return p.zone || "";
  return names.length > 2 ? `${names[0]} · ${names[1]}…` : names.join(" · ");
}

/** La fiche passe-t-elle le filtre quartier ? */
export function matchHood(x, v, kind = "place") {
  if (!v || v === "all") return true;
  if (v === "x") return x.zone === OUTSIDE;
  if (kind === "event" && x.zone === "Partout") return v.startsWith("b:");
  const hs = hoodsOf(x, kind);
  if (v.startsWith("b:")) return hs.some(([, b]) => b === v.slice(2));
  if (v.startsWith("h:")) return hs.some(([h]) => h === v.slice(2));
  return x.zone === v; // ancienne valeur (zone large)
}

/** Libellé d'une valeur du filtre. */
export const hoodValueLabel = (v) => (v === "x" ? OUTSIDE : v.startsWith("b:") ? `Tout ${v.slice(2)}` : v.startsWith("h:") ? v.slice(2) : v);

/** Boroughs et quartiers présents dans la liste, avec le nombre de fiches. */
export function hoodCounts(places) {
  const boros = new Map(BOROS.map((b) => [b, { n: 0, hoods: new Map() }]));
  let outside = 0;
  for (const p of places) {
    if (p.zone === OUTSIDE) { outside++; continue; }
    const seenB = new Set();
    for (const [h, b] of hoodsOf(p)) {
      const B = boros.get(b);
      if (!B) continue;
      if (!seenB.has(b)) { B.n++; seenB.add(b); }
      if (h) B.hoods.set(h, (B.hoods.get(h) || 0) + 1);
    }
  }
  return { boros, outside };
}
