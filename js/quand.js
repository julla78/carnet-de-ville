/* ==========================================================================
   « Quand ? » dans Chercher (v2.24) : le jour (7 prochains jours, heure de
   New York), le moment (matin, midi, après-midi, soir, tard), les envies
   (plusieurs à la fois) et les filtres « Affiner ». Depuis l'accueil,
   « Quel jour, quelle heure ? » ouvre Chercher avec le jour d'aujourd'hui.

   Trois niveaux de certitude, toujours dits à l'écran :
   1. « Ouvert » : horaires structurés de la fiche (openHours, relevés Maps).
   2. « Sans doute ouvert » : horaires lus dans le texte de la fiche, ou règle
      prudente par type de lieu (théâtre le soir du mardi au dimanche et en
      matinée le week-end, parc en journée, stand-up le soir…).
   3. Les autres (horaires « selon la programmation ») sont masqués par défaut,
      comptés, et affichables d'un geste (« Montrer aussi les horaires à vérifier »).
   ========================================================================== */
import { ref } from "./data.js";
import { travel } from "./trajet.js";
import { isFree, canEat } from "./filters.js";
import { rubrique } from "./rubriques.js";
import { currentSeason } from "./envies.js";

/* ---------- Le temps à New York ---------- */
function nyParts(d = new Date()) {
  try {
    const o = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value]));
    return { y: +o.year, m: +o.month, d: +o.day, min: (+o.hour % 24) * 60 + +o.minute };
  } catch {
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), min: d.getHours() * 60 + d.getMinutes() };
  }
}
const WEEK = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
/** Les 7 prochains jours à New York : { date (midi local), wd (0 = lundi), label }. */
function nextDays() {
  const t = nyParts();
  return [...Array(7)].map((_, i) => {
    const date = new Date(t.y, t.m - 1, t.d + i, 12);
    const name = WEEK[date.getDay()];
    const label = i === 0 ? `Aujourd'hui · ${name}` : i === 1 ? `Demain · ${name}` : `${name.charAt(0).toUpperCase() + name.slice(1)} ${date.getDate()}`;
    return { date, wd: (date.getDay() + 6) % 7, label };
  });
}

export const MOMENTS = [
  ["matin", "Matin", "8h-11h30", 480, 690],
  ["midi", "Midi", "11h30-14h30", 690, 870],
  ["aprem", "Après-midi", "14h30-18h", 870, 1080],
  ["soir", "Soir", "18h-22h", 1080, 1320],
  ["tard", "Tard", "après 22h", 1320, 1500],
];
function momentNow() {
  const { min } = nyParts();
  const m = MOMENTS.find(([, , , a, b]) => min >= a && min < b);
  return m ? m[0] : min < 480 ? "matin" : "tard";
}

/* ---------- Les envies : quelles fiches ---------- */
const svc = (p, s) => (p.services || []).includes(s);
const inRub = (id) => (p) => rubrique(id)?.match?.(p);
const NOT_A_PLACE = new Set(["Billets & loteries", "Carte & bon plan", "Appli bon plan", "Université"]);
export const WHATS = [
  ["brunch", "🥞 Brunch", (p) => svc(p, "Brunch")],
  ["resto", "🍜 Déjeuner, dîner", (p) => svc(p, "Resto")],
  ["cafe", "☕ Café, goûter", (p) => svc(p, "Café") || p.placeType === "Boulangerie & pâtisserie"],
  ["verre", "🍸 Un verre", (p) => svc(p, "Bar") || ["Bar", "Bar à vin", "Bar à cocktails"].includes(p.placeType)],
  ["balade", "🚶‍♀️ Balade", (p) => p.category === "Balades & Plages" || ["Quartier & rue", "Point de vue"].includes(p.placeType), true],
  ["parc", "🌳 Parc, jardin", inRub("parcs")],
  ["musee", "🖼️ Musée, expo", (p) => p.category === "Musées & Art" || p.placeType === "Musée & galerie"],
  ["spectacle", "🎭 Spectacle", (p) => p.category === "Théâtre & Spectacles" || ["Stand-up & comédie", "Scène ouverte & récits"].includes(p.placeType)],
  ["musique", "🎷 Musique, danse", inRub("soir")],
  ["cinema", "🎬 Cinéma", (p) => p.category === "Cinéma"],
  ["soin", "💆‍♀️ Bien-être, beauté", (p) => inRub("bien-etre")(p) || inRub("beaute")(p)],
  ["shopping", "🛍️ Shopping", inRub("shopping")],
  ["courses", "🛒 Courses, pharmacie", (p) => inRub("courses")(p) && p.category !== "Pratique"],
  ["medecin", "🩺 Médecin, urgences", (p) => ["Clinique sans rendez-vous", "Urgences de l'hôpital"].includes(p.placeType)],
  ["pratique", "🧰 Pratique", (p) => p.category === "Pratique" && !["Clinique sans rendez-vous", "Urgences de l'hôpital"].includes(p.placeType)],
  ["cours", "🎨 Cours, atelier", inRub("cours")],
  ["travail", "💻 Travailler dehors", inRub("travailler")],
  ["rencontres", "🤝 Rencontres", inRub("rencontres")],
];

/* ---------- Horaires lus dans le texte (quand openHours manque) ---------- */
const DAYS = { lun: 0, mar: 1, mer: 2, jeu: 3, ven: 4, sam: 5, dim: 6 };
const DAY = "(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?)\\.?(?![a-zéû])";
const DAYS_PART = `(?:tous les jours|tlj|7 ?j ?/ ?7|${DAY}(?:\\s*(?:-|&|et|,|au)\\s*${DAY})*)`;
const TIME = "(\\d{1,2})h(\\d{2})?|(minuit|midi)";
const SEG = new RegExp(`(${DAYS_PART})\\s*[,:]?\\s*(?:de\\s+)?(?:${TIME})\\s*(?:-|à)\\s*(?:${TIME})`, "gi");
const CLOSED = new RegExp(`ferm[ée]s?\\s+(?:le\\s+)?(${DAY}(?:\\s*(?:-|&|et|,)\\s*${DAY})*)`, "gi");
const DAY_TOKEN = new RegExp(`(${DAY})(?:\\s*(-|au)\\s*(${DAY}))?`, "gi");

function daysOf(txt) {
  const t = txt.toLowerCase();
  if (/tous les jours|tlj|7 ?j/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const out = new Set();
  for (const m of t.matchAll(DAY_TOKEN)) {
    const a = DAYS[m[1].slice(0, 3)], b = m[3] ? DAYS[m[3].slice(0, 3)] : a;
    for (let i = a; ; i = (i + 1) % 7) { out.add(i); if (i === b) break; }
  }
  return [...out];
}
const minutesOf = (h, mm, word) => (word ? (word.toLowerCase() === "midi" ? 720 : 1440) : +h * 60 + (+mm || 0));
/** Horaires { jour: [[début, fin]] } tirés d'un texte libre, ou null. */
export function parseHoursText(text) {
  const s = String(text || "");
  if (!s || /ferm[ée] (?:temporairement|définitivement)|temporarily closed/i.test(s)) return null;
  const week = {};
  for (const m of s.matchAll(SEG)) {
    let a = minutesOf(m[2], m[3], m[4]), b = minutesOf(m[5], m[6], m[7]);
    if (b <= a) b += 1440;
    for (const d of daysOf(m[1])) (week[d] ||= []).push([a, b]);
  }
  for (const m of s.matchAll(CLOSED)) for (const d of daysOf(m[1])) delete week[d];
  return Object.keys(week).length ? week : null;
}

/* ---------- Règles prudentes par type de lieu ---------- */
const OUTDOOR = ["Parc & jardin", "Central Park", "Pique-nique", "Balade & itinéraire", "Quartier & rue", "Point de vue", "Plage", "Activité en plein air"];
function typeRule(p, wd, mom) {
  const t = p.placeType, day = ["matin", "midi", "aprem"].includes(mom);
  if (OUTDOOR.includes(t)) return day ? "en journée, accès libre" : null;
  if (["Théâtre & scène", "Théâtre immersif", "Comédie musicale"].includes(t)) {
    if (mom === "soir" && wd !== 0) return "représentations du mardi au dimanche soir";
    if (mom === "aprem" && (wd >= 5 || (wd === 2 && t === "Comédie musicale"))) return "matinée le week-end";
    return null;
  }
  if (t === "Stand-up & comédie") return mom === "soir" || mom === "tard" ? "spectacles chaque soir" : null;
  if (t === "Bar musical" || t === "Danse & musique live") return mom === "soir" || mom === "tard" ? "musique le soir" : null;
  if (p.category === "Cinéma") return ["midi", "aprem", "soir"].includes(mom) ? "séances tous les jours" : null;
  if (t === "Gospel (culte du dimanche)") return wd === 6 && (mom === "matin" || mom === "midi") ? "office du dimanche matin" : null;
  return undefined; // pas de règle : horaires à vérifier
}

/* ---------- Ouvert pendant le créneau ? ---------- */
function overlap(week, wd, a, b) {
  const slots = [...(week[wd] || []), ...(week[(wd + 6) % 7] || []).filter(([, e]) => e > 1440).map(([s, e]) => [s - 1440, e - 1440])];
  return slots.reduce((n, [s, e]) => n + Math.max(0, Math.min(b, e) - Math.max(a, s)), 0);
}
/** { level: "open" | "likely" | "check" | "closed", why } pour une fiche, un jour et un moment. */
export function availability(p, wd, mom) {
  const [, , , a, b] = MOMENTS.find(([k]) => k === mom);
  const need = Math.min(60, b - a);
  if (p.openHours && typeof p.openHours === "object") {
    return overlap(p.openHours, wd, a, b) >= need ? { level: "open" } : { level: "closed" };
  }
  if (/ferm[ée] (?:temporairement|définitivement)/i.test(p.hours || "")) return { level: "closed" };
  const txt = parseHoursText(p.hours);
  if (txt && !/selon|variable/i.test(p.hours)) return overlap(txt, wd, a, b) >= need ? { level: "likely", why: "d'après les horaires de la fiche" } : { level: "closed" };
  const r = typeRule(p, wd, mom);
  if (r) return { level: "likely", why: r };
  if (r === null) return { level: "closed" };
  if (txt) return overlap(txt, wd, a, b) >= need ? { level: "likely", why: "d'après les horaires de la fiche" } : { level: "check" };
  return { level: "check" };
}

/* ---------- Affiner : quartier, prix, trajet (v2.24) ---------- */
export const PRICES = [["all", "Tous les prix"], ["free", "Gratuit"], ["1", "$ petit budget"], ["2", "Jusqu'à $$"]];
export const TRIPS = [["all", "Peu importe"], ["15", "≤ 15 min"], ["30", "≤ 30 min"], ["45", "≤ 45 min"]];
const NO_BOOKING = /sans réserv|pas de réserv|walk-in|accès libre|entrée libre|pas besoin de réserv|sans rendez|premier arrivé|libre accès/i;
const MUST_BOOK = /obligatoire|indispensable|uniquement sur réservation|sur rendez-vous/i;
const SOLO_TYPES = ["Café", "Musée & galerie", "Librairie", "Bibliothèque", "Spa & piscine", "Balade & itinéraire", "Parc & jardin", "Central Park", "Boulangerie & pâtisserie", "Papeterie & cadeaux", "Friperie & vintage", "Massage", "Massage des pieds", "Manucure"];
const FRIENDS_TYPES = ["Bar musical", "Bar à cocktails", "Bar", "Bar à vin", "Stand-up & comédie", "Pique-nique", "Danse & musique live", "Comédie musicale", "Match de basket", "Match de baseball", "Théâtre immersif"];
const has = (p, ...t) => (p.tags || []).some((x) => t.includes(x));
export const solo = (p) => has(p, "Seule", "Cocon", "Travailler") || SOLO_TYPES.includes(p.placeType) || p.category === "Cours & Ateliers" || p.category === "Cinéma" || p.category === "Travailler";
export const friends = (p) => has(p, "Entre amies", "Entre amis", "Amis en visite", "Amis de passage", "Soirée") || FRIENDS_TYPES.includes(p.placeType) || (p.services || []).some((x) => x === "Resto" || x === "Bar" || x === "Brunch");
export const noBooking = (p) => NO_BOOKING.test(p.booking || "") && !MUST_BOOK.test(p.booking || "");
function keep(p, { zone = "all", price = "all", trip = "all", inout = "all", who = "all", nobook = false, eat = false }) {
  if (inout === "in" && p.shelter !== "abri") return false;
  // « Dehors » : parcs et balades, mais aussi les terrasses, jardins et rooftops vérifiés (champ outdoor).
  if (inout === "out" && !["dehors", "mixte"].includes(p.shelter) && !p.outdoor) return false;
  if (who === "solo" && !solo(p)) return false;
  if (who === "friends" && !friends(p)) return false;
  if (nobook && !noBooking(p)) return false;
  if (eat && (p.services?.length || p.category === "Restaurants & Cafés") && !canEat(p)) return false;
  if (zone !== "all" && p.zone !== zone) return false;
  if (price === "free" && !isFree(p)) return false;
  if (price !== "all" && price !== "free" && !(isFree(p) || (p.priceFlags?.min ?? 9) <= Number(price))) return false;
  if (trip !== "all") { const t = travel(p); if (!t || t.min > Number(trip)) return false; }
  return true;
}

/* ---------- Pour Chercher (v2.24) ---------- */
export { nextDays, momentNow };
/** Garde une fiche selon les filtres « Affiner » (prix, trajet, avec qui, dedans/dehors, sans réservation). */
export const keepExtra = keep;
/** Une fiche correspond-elle à l'une des envies cochées ? */
export function matchWhats(p, whats) {
  if (!whats?.length) return true;
  return WHATS.some(([k, , fn]) => whats.includes(k) && fn(p));
}
export const isPlace = (p) => !NOT_A_PLACE.has(p.placeType);
const RANK = { open: 3, likely: 2, check: 1, closed: 0 };
/** Disponibilité un jour donné : un moment précis, ou n'importe quel moment de la journée (matin-soir). */
export function availabilityOn(p, dayIdx, mom) {
  const day = nextDays()[Number(dayIdx)];
  if (!day) return { level: "open" };
  if (p.seasons?.length && !p.seasons.includes(currentSeason(day.date))) return { level: "closed" };
  if (mom && mom !== "all") return availability(p, day.wd, mom);
  let best = { level: "closed" };
  for (const [k] of MOMENTS.slice(0, 4)) {
    const a = availability(p, day.wd, k);
    if (RANK[a.level] > RANK[best.level]) best = a;
    if (best.level === "open") break;
  }
  return best;
}
/** Événements de l'agenda ce jour-là. */
export function eventsOn(dayIdx) {
  const day = nextDays()[Number(dayIdx)];
  if (!day) return [];
  const d = day.date, iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return (ref.events || []).filter((e) => (e.dates || []).some((x) => x.start <= iso && iso <= (x.end || x.start)));
}
/** L'envie « balade » est cochée : les balades du guide comptent aussi. */
export const wantsWalks = (whats) => (whats || []).some((k) => WHATS.find(([w]) => w === k)?.[3]);
