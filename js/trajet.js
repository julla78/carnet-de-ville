/* ==========================================================================
   Trajet et « À faire autour » (v2.24, point de départ revu en v2.110).
   - Point de départ : par défaut deux stations publiques, 96 St et 103 St
     (on garde la plus proche du lieu). On peut compter depuis sa propre position :
     elle est arrondie à ~100 m, gardée sur le téléphone seulement (clé à part :
     jamais dans la sauvegarde exportée, jamais dans un lien, jamais envoyée).
   - walkOf(p) : marche depuis ce point, sans traverser une zone à éviter.
   - travel(p) : la durée écrite sur la fiche, la marche, sinon une estimation
     métro + marche calculée sur la distance. L'appli le dit, et le lien
     « Itinéraire exact » ouvre Google Maps en transports en commun.
   - around(p) : les autres fiches à moins de 10 min à pied, variées.
   ========================================================================== */
import { allPlaces } from "./data.js";
import { crossesZone } from "./zones.js";

export const STATIONS = [
  { lat: 40.78567, lng: -73.95107, name: "96 St" },
  { lat: 40.79060, lng: -73.94748, name: "103 St" },
];
export const FROM = "96 St ou 103 St";
const START_KEY = "iloveny.depart.v1";
const NYC = (x) => x && Number.isFinite(x.lat) && Number.isFinite(x.lng) && x.lat > 40.45 && x.lat < 41 && x.lng > -74.3 && x.lng < -73.65;
const round = (v) => Math.round(v * 1000) / 1000; // ~100 m : assez pour compter des minutes, trop peu pour une adresse
let start = null;
try { const s = JSON.parse(localStorage.getItem(START_KEY)); if (NYC(s)) start = { lat: round(s.lat), lng: round(s.lng) }; } catch { /* stockage privé */ }
let walks = new Map();
export const ownStart = () => start !== null;
/** Centre des cartes « autour de moi » : toujours public, car le fond de carte (tuiles) est demandé à un tiers. */
export const startCenter = () => [(STATIONS[0].lat + STATIONS[1].lat) / 2, (STATIONS[0].lng + STATIONS[1].lng) / 2];
/** Point de départ personnel ({ lat, lng }) ou null pour revenir aux deux stations. false si hors de New York. */
export function setStart(pos) {
  if (pos && !NYC(pos)) return false;
  start = pos ? { lat: round(pos.lat), lng: round(pos.lng) } : null;
  walks = new Map();
  try { if (start) localStorage.setItem(START_KEY, JSON.stringify(start)); else localStorage.removeItem(START_KEY); } catch { /* stockage privé : valable pour cette session */ }
  return true;
}
const km = (a, b) => {
  const dn = (a.lat - b.lat) * 111, de = (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dn, de);
};
/** Minutes de marche entre deux points (grille des rues : ×1,3 ; 80 m par minute). */
export const walkMin = (a, b) => Math.round(km(a, b) * 1.3 * 1000 / 80);

/* Grille de Manhattan inclinée d'environ 29° : avenue puis rue, ou rue puis avenue. */
const T = 29 * Math.PI / 180, N = 111000, E = 84300;
function grid(a, b) {
  const dn = (b.lat - a.lat) * N, de = (b.lng - a.lng) * E;
  const along = dn * Math.cos(T) + de * Math.sin(T), across = -dn * Math.sin(T) + de * Math.cos(T);
  const corner = (al, ac) => [a.lat + (al * Math.cos(T) - ac * Math.sin(T)) / N, a.lng + (al * Math.sin(T) + ac * Math.cos(T)) / E];
  const from = [a.lat, a.lng], to = [b.lat, b.lng];
  return { min: Math.round((Math.abs(along) + Math.abs(across)) / 80), paths: [[from, corner(along, 0), to], [from, corner(0, across), to]] };
}
const MAX_WALK = 20;
/** { min, from } : marche de 20 min au plus depuis le point de départ (from = station, ou null si départ personnel), sinon null. */
export function walkOf(p) {
  if (!p.pins?.length || p.zone === "Hors de New York") return null;
  if (walks.has(p.id)) return walks.get(p.id);
  let best = null;
  for (const o of start ? [start] : STATIONS) {
    for (const x of p.pins) {
      const g = grid(o, x);
      if (o.name === "96 St" && /ne pas descendre à 96/.test(p.access || "")) continue;
      if (g.min > MAX_WALK || (best && g.min >= best.min)) continue;
      // 103 St : le trajet réel de chaque fiche du guide a été contrôlé (walk103 vide = à éviter à pied).
      const ok = o.name === "103 St" && !p.isMine ? p.walk103 != null : g.paths.some((w) => !crossesZone(w, start ? 70 : 0));
      if (ok) best = { min: g.min, from: o.name || null };
    }
  }
  if (!p.isMine) walks.set(p.id, best); // une adresse ajoutée peut changer de place
  return best;
}
/** « ≈ 6 min à pied de 96 St » ou « … de chez toi ». */
export const walkLabel = (p) => { const w = walkOf(p); return w ? `≈ ${Math.max(1, w.min)} min à pied ${w.from ? `de ${w.from}` : "de chez toi"}` : ""; };

/** { min, how: "à pied" | "en métro", estimated } ou null (pas d'adresse fixe). */
export function travel(p) {
  const w = walkOf(p);
  if (w) return { min: Math.max(1, w.min), how: "à pied", estimated: false };
  const m = /^≈\s*(\d+)\s*min/.exec(p.trip || "");
  if (m && p.zone !== "Hors de New York") return { min: +m[1], how: /ligne|métro|bus|train|ferry/i.test(p.trip) ? "en métro" : "à pied", estimated: false };
  if (!p.pins?.length || p.zone === "Hors de New York") return null;
  const d = Math.min(...p.pins.flatMap((x) => (start ? [start] : STATIONS).map((o) => km(o, x)))) * 1.3;
  // Calé sur les trajets écrits des fiches : ≈ 8 min pour rejoindre le quai et attendre,
  // 2,2 min par km en métro, 6 min de marche à l'arrivée, +8 min de correspondance hors de Manhattan.
  const transfer = ["Brooklyn", "Queens & Îles"].includes(p.zone) || (p.zone === "Harlem & Bronx" && p.pins[0].lat > 40.82) ? 8 : 0;
  const min = Math.round((8 + d * 2.2 + 6 + transfer) / 5) * 5;
  return { min: Math.max(min, 15), how: "en métro", estimated: true };
}
export function travelLabel(t) {
  return t ? `≈ ${t.min} min ${t.how} depuis ${start ? "chez toi" : FROM}${t.estimated ? " (estimation)" : ""}` : "";
}
/** Itinéraire exact dans Google Maps, en transports, depuis l'endroit où l'on est. */
export function directionsUrl(p) {
  const dest = p.mapsQuery || p.address || p.name;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=transit`;
}

/* ---------- À faire autour ---------- */
const NOT_NEAR = new Set(["Billets & loteries", "Carte & bon plan", "Appli bon plan", "Supermarché", "Supermarché pas cher", "Supermarché bio", "Pharmacie & droguerie", "Université", "Ustensiles de cuisine", "Déco & maison", "Poste & colis", "Clinique sans rendez-vous", "Urgences de l'hôpital", "Banque & distributeur", "Pressing & retouches", "Cordonnier & clés", "Quincaillerie", "Réparation de téléphone", "Papeterie & impression", "Opticien", "Fleuriste"]);
const kind = (p) => (p.services || []).some((s) => ["Brunch", "Café", "Resto", "Bar"].includes(s)) || p.category === "Restaurants & Cafés" ? "manger" : p.category;
/** Jusqu'à `max` fiches à moins de `limit` min à pied, en variant les genres (pas trois restos d'affilée). */
export function around(p, max = 6, limit = 10) {
  if (!p.pins?.length || p.zone === "Hors de New York") return [];
  const near = allPlaces().filter((q) => q.id !== p.id && !q.ended && q.pins?.length && !NOT_NEAR.has(q.placeType) && !(q.tags || []).includes("Pour les amis"))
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
