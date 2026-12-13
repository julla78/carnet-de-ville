/* ==========================================================================
   Trajet et « À faire autour » (v2.24).
   - travel(p) : temps de trajet depuis la station 103 St. Google Maps n'est pas
     interrogé (ni clé, ni connexion) : on prend la durée écrite sur la fiche
     (« ≈ 25 min : ligne 6… ») ou la marche depuis 103 St, sinon une
     estimation métro + marche calculée sur la distance. L'appli le dit, et
     le lien « Itinéraire exact » ouvre Google Maps en transports en commun.
   - around(p) : les autres fiches à moins de 10 min à pied, variées.
   ========================================================================== */
import { allPlaces } from "./data.js";

const HOME = { lat: 40.7906, lng: -73.9475 }; // station 103 St (ligne 6)
const km = (a, b) => {
  const dn = (a.lat - b.lat) * 111, de = (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dn, de);
};
/** Minutes de marche entre deux points (grille des rues : ×1,3 ; 80 m par minute). */
export const walkMin = (a, b) => Math.round(km(a, b) * 1.3 * 1000 / 80);

/** { min, how: "à pied" | "en métro", estimated } ou null (pas d'adresse fixe). */
export function travel(p) {
  const m = /^≈\s*(\d+)\s*min/.exec(p.trip || "");
  if (m && p.zone !== "Hors de New York") return { min: +m[1], how: /ligne|métro|bus|train|ferry/i.test(p.trip) ? "en métro" : "à pied", estimated: false };
  if (p.walk103 != null && p.walk103 <= 20) return { min: Math.round(p.walk103), how: "à pied", estimated: false };
  if (!p.pins?.length || p.zone === "Hors de New York") return null;
  const d = Math.min(...p.pins.map((x) => km(HOME, x))) * 1.3;
  // Calé sur les trajets écrits des fiches : ≈ 8 min pour rejoindre le quai et attendre,
  // 2,2 min par km en métro, 6 min de marche à l'arrivée, +8 min de correspondance hors de Manhattan.
  const transfer = ["Brooklyn", "Queens & Îles"].includes(p.zone) || (p.zone === "Harlem & Bronx" && p.pins[0].lat > 40.82) ? 8 : 0;
  const min = Math.round((8 + d * 2.2 + 6 + transfer) / 5) * 5;
  return { min: Math.max(min, 15), how: "en métro", estimated: true };
}
export function travelLabel(t) {
  return t ? `≈ ${t.min} min ${t.how} depuis 103 St${t.estimated ? " (estimation)" : ""}` : "";
}
/** Itinéraire exact dans Google Maps, en transports, depuis l'endroit où l'on est. */
export function directionsUrl(p) {
  const dest = p.mapsQuery || p.address || p.name;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=transit`;
}

/* ---------- À faire autour ---------- */
const NOT_NEAR = new Set(["Billets & loteries", "Carte & bon plan", "Appli bon plan", "Supermarché", "Supermarché pas cher", "Supermarché bio", "Pharmacie & droguerie", "Université", "Ustensiles de cuisine", "Déco & maison"]);
const kind = (p) => (p.services || []).some((s) => ["Brunch", "Café", "Resto", "Bar"].includes(s)) || p.category === "Restaurants & Cafés" ? "manger" : p.category;
/** Jusqu'à `max` fiches à moins de `limit` min à pied, en variant les genres (pas trois restos d'affilée). */
export function around(p, max = 6, limit = 10) {
  if (!p.pins?.length || p.zone === "Hors de New York") return [];
  const near = allPlaces().filter((q) => q.id !== p.id && q.pins?.length && !NOT_NEAR.has(q.placeType) && !(q.tags || []).includes("Pour les amis"))
    .map((q) => ({ q, m: Math.min(...q.pins.flatMap((a) => p.pins.map((b) => walkMin(a, b)))) }))
    .filter((x) => x.m <= limit).sort((a, b) => a.m - b.m);
  const out = [], seen = new Map();
  for (const x of near) {
    const k = kind(x.q);
    if ((seen.get(k) || 0) >= 2) continue;
    seen.set(k, (seen.get(k) || 0) + 1);
    out.push(x);
    if (out.length === max) break;
  }
  return out;
}
export const aroundCount = (p) => around(p, 99).length;
