/* ==========================================================================
   « Quel jour, quelle heure ? » (v2.22) : remplace « Surprends-moi ».
   Trois choix sur une seule feuille : le jour (7 prochains jours, à l'heure
   de New York), le moment (matin, midi, après-midi, soir, tard) et l'envie
   (brunch, balade, musée…). La liste se met à jour à chaque geste.

   Trois niveaux de certitude, toujours dits à l'écran :
   1. « Ouvert » : horaires structurés de la fiche (openHours, relevés Maps).
   2. « Sans doute ouvert » : horaires lus dans le texte de la fiche, ou règle
      prudente par type de lieu (théâtre le soir du mardi au dimanche et en
      matinée le week-end, parc en journée, stand-up le soir…).
   3. Les autres (horaires « selon la programmation ») sont comptés à part,
      repliés, avec le conseil de vérifier avant d'y aller.
   ========================================================================== */
import { allPlaces, ref, ZONES } from "./data.js";
import { travel, travelLabel, aroundCount } from "./trajet.js";
import { isFree, canEat } from "./filters.js";
import { peek, isFav } from "./store.js";
import { esc } from "./util.js";
import { flagSvg } from "./flags.js";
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
  if (inout === "out" && !["dehors", "mixte"].includes(p.shelter)) return false;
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

/* ---------- Recherche ---------- */
const SEASON_OF = (date) => currentSeason(date);
export function findFor(dayIdx, mom, whats, opt = {}) {
  const day = nextDays()[dayIdx];
  const ws = WHATS.filter(([k]) => [].concat(whats).includes(k));
  if (!day || !ws.length) return null;
  const season = SEASON_OF(day.date);
  const pool = allPlaces().filter((p) => !NOT_A_PLACE.has(p.placeType) && !(p.tags || []).includes("Pour les amis") &&
    p.zone !== "Hors de New York" && (!p.seasons?.length || p.seasons.includes(season)) && ws.some((w) => w[2](p)) && keep(p, opt));
  const res = { open: [], likely: [], check: [] };
  for (const p of pool) {
    const av = availability(p, day.wd, mom);
    if (av.level !== "closed") res[av.level].push({ p, why: av.why });
  }
  // Favoris d'abord, puis jamais testé, puis les plus proches de 103 St.
  const score = ({ p }) => (isFav(p.id) ? 0 : 1000) + (peek(p.id)?.done ? 500 : 0) + (p.walk103 ?? 120);
  for (const k of Object.keys(res)) res[k].sort((x, y) => score(x) - score(y));
  // Balades du guide (pas d'horaires) : de jour, et le soir dans les quartiers animés.
  res.walks = ws.some((w) => w[3]) && opt.inout !== "in" && mom !== "tard" ? (ref.walks || []).filter((x) => mom !== "soir" || Number(x.duration) <= 60) : [];
  // Événements ce jour-là (agenda).
  const iso = `${day.date.getFullYear()}-${String(day.date.getMonth() + 1).padStart(2, "0")}-${String(day.date.getDate()).padStart(2, "0")}`;
  res.events = (ref.events || []).filter((e) => (e.dates || []).some((d) => d.start <= iso && iso <= (d.end || d.start))).slice(0, 3);
  res.day = day; res.season = season;
  return res;
}

/* ---------- Feuille ---------- */
let state = null;
let more = false;
let moreOpen = false;
const chip = (attr, v, label, on) => `<button class="chip" ${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
function item({ p, why }, level) {
  return `<button class="pick" data-open="${esc(p.id)}">
    <span class="kicker">${isFav(p.id) ? "♥ " : ""}${esc(p.cuisine || p.placeType || p.category)}${level === "open" ? " · ouvert" : ""}</span>
    <span class="pick__name">${esc(p.name)}</span>
    <span class="pick__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc([p.zone, travelLabel(travel(p)), p.price].filter(Boolean).join(" · "))}</span>
    ${(() => { const n = aroundCount(p); return n ? `<span class="hint">+ ${n} idée${n > 1 ? "s" : ""} à faire autour, à moins de 10 min à pied</span>` : ""; })()}
    ${why ? `<span class="hint">Sans doute ouvert : ${esc(why)}. À vérifier.</span>` : p.hours && level === "check" ? `<span class="hint">${esc(p.hours)}</span>` : ""}
  </button>`;
}
export function renderQuand() {
  const days = nextDays();
  state ||= { day: 0, mom: momentNow(), whats: [], zone: "all", price: "all", trip: "all", inout: "all", who: "all", nobook: false, eat: false };
  const r = state.whats.length ? findFor(state.day, state.mom, state.whats, state) : null;
  const nOpt = ["zone", "price", "trip", "inout", "who"].filter((k) => state[k] !== "all").length + (state.nobook ? 1 : 0) + (state.eat ? 1 : 0);
  const sure = r ? [...r.open.map((x) => item(x, "open")), ...r.likely.map((x) => item(x, "likely"))] : [];
  const shown = more ? sure : sure.slice(0, 8);
  const hint = r && state.whats.length === 1 && state.whats[0] === "brunch" && ["soir", "tard"].includes(state.mom) ? `<p class="hint">Le brunch se prend le matin ou à midi, surtout le samedi et le dimanche.</p>` : "";
  return `
    <span class="kicker">Quel jour, quelle heure ?</span>
    <h2 id="sheet-title">Je cherche…</h2>
    <h3 class="strip__title">Quel jour ?</h3>
    <div class="chips chips--wrap">${days.map((d, i) => chip("data-q-day", i, d.label, state.day === i)).join("")}</div>
    <h3 class="strip__title">À quel moment ?</h3>
    <div class="chips chips--wrap">${MOMENTS.map(([k, l, h]) => chip("data-q-mom", k, `${l} (${h})`, state.mom === k)).join("")}</div>
    <h3 class="strip__title">Envie de quoi ?</h3>
    <div class="chips chips--wrap">${WHATS.map(([k, l]) => chip("data-q-what", k, l, state.whats.includes(k))).join("")}</div>
    <p class="hint">Plusieurs envies possibles : touchez-en autant que vous voulez (brunch + balade, par exemple).</p>
    <details class="quand__more" ${nOpt || moreOpen ? "open" : ""}>
      <summary>Affiner : quartier, prix, trajet, dedans ou dehors…${nOpt ? ` (${nOpt})` : ""}</summary>
      <h3 class="strip__title">Quartier</h3>
      <div class="chips chips--wrap">${[["all", "Tous"], ...ZONES.filter((z) => z !== "Hors de New York").map((z) => [z, z])].map(([v, l]) => chip("data-q-zone", v, l, state.zone === v)).join("")}</div>
      <h3 class="strip__title">Prix</h3>
      <div class="chips chips--wrap">${PRICES.map(([v, l]) => chip("data-q-price", v, l, state.price === v)).join("")}</div>
      <h3 class="strip__title">Pratique</h3>
      <div class="chips chips--wrap">
        ${chip("data-q-toggle", "nobook", "Sans réservation", state.nobook)}
        ${chip("data-q-toggle", "eat", "Je peux y manger (sans gluten)", state.eat)}
      </div>
      <h3 class="strip__title">Dedans ou dehors</h3>
      <div class="chips chips--wrap">${[["all", "Peu importe"], ["in", "☂ Dedans, à l'abri"], ["out", "☀ Dehors"]].map(([v, l]) => chip("data-q-inout", v, l, state.inout === v)).join("")}</div>
      <h3 class="strip__title">Avec qui</h3>
      <div class="chips chips--wrap">${[["all", "Peu importe"], ["solo", "Seule"], ["friends", "Avec des amies"]].map(([v, l]) => chip("data-q-who", v, l, state.who === v)).join("")}</div>
      <h3 class="strip__title">Trajet depuis 103 St</h3>
      <div class="chips chips--wrap">${TRIPS.map(([v, l]) => chip("data-q-trip", v, l, state.trip === v)).join("")}</div>
      <p class="hint">Temps de trajet : celui écrit sur la fiche, sinon une estimation métro + marche (Google Maps ne peut pas être interrogé depuis l'appli). Sur chaque fiche, « Itinéraire exact » ouvre Google Maps.</p>
    </details>
    <div class="quand__results" aria-live="polite">
      ${!r ? `<p class="hint">Choisissez une envie : la liste montre ce qui est ouvert ce jour-là, à ce moment-là (heure de New York).</p>` : `
        ${hint}
        <h3 class="strip__title">${sure.length} idée${sure.length > 1 ? "s" : ""} · ${esc(r.day.label.toLowerCase())}, ${esc(MOMENTS.find(([k]) => k === state.mom)[1].toLowerCase())}</h3>
        <div class="picks">${shown.join("") || `<p class="empty">Rien d'ouvert à coup sûr à ce moment-là. Essayez un autre moment, ou regardez les adresses à vérifier ci-dessous.</p>`}</div>
        ${sure.length > shown.length ? `<button class="btn btn--ghost btn--small" data-q-more>Voir les ${sure.length - shown.length} autres</button>` : ""}
        ${r.walks.length ? `<h3 class="strip__title">Balades du guide</h3>
          <div class="picks">${r.walks.slice(0, more ? 30 : 4).map((w) => `<button class="pick" data-walk-open="${esc(w.id)}"><span class="kicker">${esc(w.duration)} min · ${esc(w.theme)}</span><span class="pick__name">${esc(w.title)}</span><span class="pick__meta">${esc(w.area)}</span></button>`).join("")}</div>` : ""}
        ${r.events.length ? `<h3 class="strip__title">Ce jour-là à New York</h3>
          <div class="picks">${r.events.map((e) => `<button class="pick" data-event="${esc(e.id)}"><span class="kicker">Agenda</span><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">${esc(e.pattern || "")}</span></button>`).join("")}</div>` : ""}
        ${r.check.length ? `<details class="quand__check"><summary>${r.check.length} autre${r.check.length > 1 ? "s" : ""} sans horaires précis (à vérifier avant d'y aller)</summary>
          <div class="picks">${r.check.map((x) => item(x, "check")).join("")}</div></details>` : ""}
        <p class="hint">« Ouvert » : horaires relevés sur Google Maps. « Sans doute ouvert » : horaires lus sur la fiche ou habitudes du lieu (théâtres du mardi au dimanche soir, par exemple). Un coup d'œil à la fiche avant de partir.</p>`}
    </div>`;
}
/** Gère un clic dans la feuille ; renvoie true s'il faut redessiner. */
export function quandClick(e) {
  const d = e.target.closest("[data-q-day]"), m = e.target.closest("[data-q-mom]"), w = e.target.closest("[data-q-what]");
  if (d) { state.day = Number(d.dataset.qDay); more = false; return true; }
  if (m) { state.mom = m.dataset.qMom; more = false; return true; }
  if (w) { const k = w.dataset.qWhat; state.whats = state.whats.includes(k) ? state.whats.filter((x) => x !== k) : [...state.whats, k]; more = false; return true; }
  const sm = e.target.closest(".quand__more > summary");
  if (sm) { moreOpen = !sm.parentElement.open; return false; }
  const z = e.target.closest("[data-q-zone]"), pr = e.target.closest("[data-q-price]"), tr = e.target.closest("[data-q-trip]");
  const io = e.target.closest("[data-q-inout]"), wh = e.target.closest("[data-q-who]"), tg = e.target.closest("[data-q-toggle]");
  if (z || pr || tr || io || wh || tg) { moreOpen = true; more = false; }
  if (io) { state.inout = io.dataset.qInout; return true; }
  if (wh) { state.who = wh.dataset.qWho; return true; }
  if (tg) { state[tg.dataset.qToggle] = !state[tg.dataset.qToggle]; return true; }
  if (z) { state.zone = z.dataset.qZone; return true; }
  if (pr) { state.price = pr.dataset.qPrice; return true; }
  if (tr) { state.trip = tr.dataset.qTrip; return true; }
  if (e.target.closest("[data-q-more]")) { more = true; return true; }
  return false;
}
export function resetQuand() { state = null; more = false; moreOpen = false; }
