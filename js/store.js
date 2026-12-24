/* ==========================================================================
   Stockage 100 % local.
   - localStorage : le carnet (états, notes, adresses ajoutées, liens musicaux).
   - IndexedDB    : les photos (plus volumineuses).
   Les données de référence (data/*.json) ne sont JAMAIS écrites ici :
   une mise à jour de l'application ne peut donc pas effacer le carnet.
   ========================================================================== */
import { toast } from "./util.js";

const KEY = "iloveny.carnet.v1";
const DB_NAME = "iloveny";
const DB_STORE = "photos";

function blank() {
  return {
    schema: 1,
    places: {},   // { [placeId]: { done, rating, note, photos: [photoId], edits: {} } }
    custom: [],   // adresses ajoutées à la main
    moods: null,  // null = humeurs par défaut ; sinon copie modifiée
    myQuotes: [], // citations ajoutées localement
    friends: [],  // sélection « Amis de passage » (ids de lieux)
    heartsOffered: [], // lieux déjà proposés en favori d'office (une seule fois chacun)
    heartsAuto: [],    // cœurs posés d'office et jamais touchés depuis (retirables proprement)
    updatedAt: null,
  };
}

/* ---------- Validation (carnet local et sauvegardes importées) ----------
   Une sauvegarde est un fichier que l'on peut recevoir d'ailleurs : tout ce
   qu'elle contient est re-typé ici avant d'entrer dans l'application
   (pas de clés spéciales, textes de taille raisonnable, nombres vérifiés). */
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_TEXT = 8000;
const MAX_ITEMS = 5000;

/** Copie « propre » d'une valeur JSON : chaînes, nombres finis, booléens, listes, objets simples. */
export function clean(value, depth = 0) {
  if (depth > 6 || value == null) return null;
  if (typeof value === "string") return value.slice(0, MAX_TEXT);
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map((v) => clean(v, depth + 1));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value).slice(0, MAX_ITEMS)) {
      if (!BAD_KEYS.has(k) && k.length <= 80) out[k] = clean(v, depth + 1);
    }
    return out;
  }
  return null;
}

const str = (v, max = MAX_TEXT) => (typeof v === "string" ? v.slice(0, max) : "");
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const SAFE_ID = /^[\w.-]{1,60}$/;

export function sanitizeCarnet(raw) {
  const c = obj(clean(raw));
  const out = { ...c, ...blank() };
  out.schema = 1;
  for (const [id, e] of Object.entries(obj(c.places))) {
    if (!SAFE_ID.test(id)) continue;
    const x = obj(e);
    out.places[id] = {
      ...x,
      done: x.done === true,
      fav: x.fav === true,
      wish: x.wish === true,
      favAuto: x.favAuto === true,
      bad: x.bad === true,
      rating: Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0))),
      note: str(x.note),
      photos: strList(x.photos).filter((p) => SAFE_ID.test(p)),
      edits: sanitizePlace(obj(x.edits)),
      visits: sanitizeVisits(x.visits),
    };
  }
  out.custom = (Array.isArray(c.custom) ? c.custom : [])
    .map((p) => sanitizePlace(obj(p)))
    .filter((p) => SAFE_ID.test(p.id || "") && p.name);
  out.moods = Array.isArray(c.moods) ? c.moods : null;
  out.myQuotes = (Array.isArray(c.myQuotes) ? c.myQuotes : []).map(obj).filter((q) => q.text)
    .map((q) => ({ text: str(q.text), author: str(q.author, 300) }));
  out.friends = strList(c.friends);
  out.heartsOffered = strList(c.heartsOffered).filter((id) => SAFE_ID.test(id));
  out.heartsAuto = strList(c.heartsAuto).filter((id) => SAFE_ID.test(id));
  if (c.hearts2 === true) out.hearts2 = true;
  if (c.recos1 === true) out.recos1 = true;
  if (c.recosHidden === true) out.recosHidden = true;
  if ("recosOff" in c) out.recosOff = strList(c.recosOff).filter((id) => SAFE_ID.test(id));
  if ("eventWishes" in c) out.eventWishes = strList(c.eventWishes);
  if ("hiddenQuotes" in c) out.hiddenQuotes = strList(c.hiddenQuotes);
  if ("boost" in c) out.boost = sanitizeBoost(c.boost);
  if ("myVideos" in c) out.myVideos = (Array.isArray(c.myVideos) ? c.myVideos : []).map(obj)
    .map((v) => ({ title: str(v.title, 300), url: str(v.url, 1000) })).filter((v) => v.url);
  if ("english" in c) out.english = sanitizeEnglish(c.english);
  if ("voyage" in c) out.voyage = sanitizeVoyage(c.voyage);
  if ("reperes" in c) out.reperes = sanitizeReperes(c.reperes);
  if ("boussole" in c) out.boussole = sanitizeBoussole(c.boussole);
  if ("exos" in c) out.exos = sanitizeExos(c.exos);
  if ("outils" in c) out.outils = sanitizeOutils(c.outils);
  if ("garde" in c) out.garde = strList(c.garde).filter((id) => SAFE_ID.test(id)).slice(0, 100);
  out.updatedAt = typeof c.updatedAt === "string" && !Number.isNaN(Date.parse(c.updatedAt)) ? c.updatedAt : null;
  return out;
}

/** Rubrique Voyage : passeport et permis choisis, état de la valise (cases cochées, ajouts, éléments retirés). */
const CODE2 = /^[A-Z]{2}$/;
const PERMITS = ["eee", "us", "ca", "gb", "au", "autre"];
const BAGS = ["v", "d", "m"];
function sanitizeVoyage(v) {
  const x = obj(v), out = {}, va = obj(x.valise);
  if (typeof x.passport === "string" && CODE2.test(x.passport)) out.passport = x.passport;
  if (PERMITS.includes(x.permit)) out.permit = x.permit;
  const done = {}, where = {};
  for (const [id, on] of Object.entries(obj(va.done))) if (SAFE_ID.test(id) && on === true) done[id] = true;
  for (const [id, k] of Object.entries(obj(va.where))) if (SAFE_ID.test(id) && BAGS.includes(k)) where[id] = k;
  const custom = (Array.isArray(va.custom) ? va.custom : []).map(obj)
    .filter((c) => SAFE_ID.test(String(c.id)) && typeof c.text === "string" && c.text.trim())
    .map((c) => ({ id: c.id, text: str(c.text, 120), sec: str(c.sec, 60) })).slice(0, 300);
  out.valise = { done, where, hidden: strList(va.hidden).filter((id) => SAFE_ID.test(id)), custom };
  return out;
}

/** Mes repères (rubrique Dormir) : heures visées et repères tenus par jour (30 derniers jours). */
const REPERE_KEYS = ["lever", "contact", "debut", "diner", "coucher"];
const HHMM = /^\d{2}:\d{2}$/;
function sanitizeReperes(v) {
  const x = obj(v), t = {}, d = {};
  for (const k of REPERE_KEYS) if (typeof obj(x.t)[k] === "string" && HHMM.test(x.t[k])) t[k] = x.t[k];
  for (const [day, list] of Object.entries(obj(x.d)).slice(-60)) {
    if (ISO_DAY.test(day) && Array.isArray(list)) d[day] = REPERE_KEYS.filter((k) => list.includes(k));
  }
  return { t, d };
}

/** Ma boussole : météo intérieure { h: { jour: { a|b|c (matin, midi, soir): 1-5, t: [tags], n } } }, tableau de rêves b, pages du matin pm, rendez-vous créatifs ad. */
const MOOD_LABELS = [["sommeil", "sommeil"], ["gens", "des gens"], ["bouger", "bouger"], ["dehors", "dehors"], ["creer", "créer"], ["travail", "travail"], ["repas", "repas"], ["calme", "calme"]];
function sanitizeBoussole(v) {
  const x = obj(v), h = {};
  for (const [day, e] of Object.entries(obj(x.h)).slice(-150)) {
    if (!ISO_DAY.test(day)) continue;
    const y = obj(e), out = {};
    const okMood = (v) => Number.isInteger(v) && v >= 1 && v <= 5;
    for (const k of ["a", "b", "c"]) if (okMood(Number(y[k]))) out[k] = Number(y[k]);
    if (okMood(Number(y.f))) out.f = Number(y.f); // niveau de fatigue du jour
    if (y.p === 0 || y.p === 1) out.p = y.p; // a parlé à quelqu'un (1) ou pas encore (0)
    for (const k of ["l", "w", "d", "k"]) { const m = Number(y[k]); if (Number.isInteger(m) && m >= 0 && m < 1440 && m % 5 === 0) out[k] = m; } // lever, début de journée, dîner, coucher (minutes)
    if (!out.c && okMood(Number(y.m))) out.c = Number(y.m); // v2.54 : une seule humeur, rangée au soir
    // L'ancienne liste « Ce qui a compté » est fusionnée dans le petit mot (19 déc.).
    const tags = Array.isArray(y.t) ? MOOD_LABELS.filter(([k]) => y.t.includes(k)).map(([, l]) => l) : [];
    const note = typeof y.n === "string" ? y.n.trim() : "";
    const merged = [tags.length ? `Ce qui a compté : ${tags.join(", ")}.` : "", note].filter(Boolean).join(" ");
    if (merged) out.n = str(merged, 1000);
    h[day] = out;
  }
  const b = (Array.isArray(x.b) ? x.b : []).map(obj).filter((c) => SAFE_ID.test(String(c.id))).slice(0, 12)
    .map((c) => ({ id: c.id, ph: SAFE_ID.test(String(c.ph)) ? c.ph : "", w: str(c.w, 200), o: str(c.o, 200), ob: str(c.ob, 200), p: str(c.p, 200) }));
  const pm = strList(x.pm).filter((d) => ISO_DAY.test(d)).slice(-150);
  const a = obj(x.ad), ad = { done: [] };
  if (typeof a.idea === "string" && a.idea.trim()) ad.idea = str(a.idea, 120);
  if (typeof a.date === "string" && ISO_DAY.test(a.date)) ad.date = a.date;
  ad.done = (Array.isArray(a.done) ? a.done : []).map(obj)
    .filter((d) => typeof d.idea === "string" && ISO_DAY.test(String(d.d)))
    .map((d) => ({ d: d.d, idea: str(d.idea, 120) })).slice(-30);
  const ppl = (Array.isArray(x.ppl) ? x.ppl : []).slice(0, 3).map((n) => (typeof n === "string" ? n.slice(0, 40) : ""));
  const pn = typeof x.pn === "string" ? x.pn.slice(0, 200) : ppl.filter(Boolean).join(", ");
  // Une personne par champ (bouton « + »), demande du 19 déc. ; l'ancien champ libre est découpé.
  const pl = (Array.isArray(x.pl) ? x.pl : pn.split(/[,;\n]| et /)).filter((n) => typeof n === "string").map((n) => n.trim().slice(0, 40)).slice(0, 8);
  const out = { h, b, pm, ad, ppl, pn, pl };
  if (Number.isInteger(x.ct) && x.ct >= 0 && x.ct < 1440) out.ct = x.ct - (x.ct % 5);
  return out;
}

/** Ma boussole, défi du métro : { c: { id: [boîte 1-5, "AAAA-MM-JJ"] }, d: jour, q: [ids], i: rang }. */
/** Ma boîte à outils : phrases préparées (dire), escalier (oser), geste du jour (bien). */
const DIRE_KEYS = { demander: ["f", "r", "b", "d"], non: ["x", "a"], critique: ["j", "k"], compliment: ["q"] };
function sanitizeOutils(v) {
  const x = obj(v), out = { dire: {}, oser: { s: [] }, bien: {} };
  const d = obj(x.dire);
  for (const [seg, keys] of Object.entries(DIRE_KEYS)) {
    const src = obj(d[seg]), r = {};
    for (const k of keys) if (typeof src[k] === "string" && src[k]) r[k] = src[k].slice(0, 160);
    if (Object.keys(r).length) out.dire[seg] = r;
  }
  const o = obj(x.oser);
  if (typeof o.g === "string") out.oser.g = o.g.slice(0, 120);
  if (Array.isArray(o.s)) for (let i = 0; i < 5; i++) {
    const st = obj(o.s[i]), r = {};
    for (const k of ["t", "p", "r"]) if (typeof st[k] === "string" && st[k]) r[k] = st[k].slice(0, 140);
    if (st.c === true) r.c = true;
    out.oser.s[i] = r;
  }
  const b = obj(x.bien);
  if (ISO_DAY.test(String(b.d)) && Number.isInteger(b.k) && b.k >= 0 && b.k < 20) {
    out.bien = { d: b.d, k: b.k };
    if (b.ok === 0 || b.ok === 1) out.bien.ok = b.ok;
    if (b.v === 2) out.bien.v = 2; // choisi avec « Je choisis celui-ci » (v2.69.3+)
  }
  return out;
}
function sanitizeExos(v) {
  const x = obj(v), c = {};
  for (const [id, e] of Object.entries(obj(x.c)).slice(0, 200)) {
    if (SAFE_ID.test(id) && Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 1 && e[0] <= 5 && ISO_DAY.test(String(e[1]))) c[id] = [e[0], e[1]];
  }
  const out = { c };
  if (ISO_DAY.test(String(x.d))) {
    out.d = x.d;
    out.q = strList(x.q).filter((id) => SAFE_ID.test(id)).slice(0, 3);
    out.i = Number.isInteger(x.i) ? Math.max(0, Math.min(3, x.i)) : 0;
    out.n = Number.isInteger(x.n) ? Math.max(1, Math.min(3, x.n)) : 1;
  }
  if (ISO_DAY.test(String(x.vd)) && ["sos", "dire", "oser", "bien"].includes(x.vb)) { out.vd = x.vd; out.vb = x.vb; }
  return out;
}

/** Révisions d'anglais : { c: { id: [boîte 1-5, "AAAA-MM-JJ"] }, rev: booléen }. */
function sanitizeEnglish(v) {
  const x = obj(v), c = {};
  for (const [id, s] of Object.entries(obj(x.c))) {
    if (!SAFE_ID.test(id) || !Array.isArray(s)) continue;
    const box = Math.round(Number(s[0]));
    if (box >= 1 && box <= 5 && typeof s[1] === "string" && ISO_DAY.test(s[1])) c[id] = [box, s[1]];
  }
  return { c, rev: x.rev === true };
}

/** Boost du jour : position dans le cycle et éléments déjà vus par type (alternance sans répétition). */
const BOOST_KINDS = ["song", "image", "quote"];
function sanitizeBoost(v) {
  const x = obj(v), seen = {}, s = obj(x.seen);
  for (const k of BOOST_KINDS) seen[k] = strList(s[k]).slice(0, 1000);
  const pos = Number.isInteger(x.pos) && x.pos >= 0 && x.pos < 5 ? x.pos : -1;
  return { pos, seen };
}

/** Souvenirs « J'y suis allée » : date AAAA-MM-JJ et un mot facultatif. */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
function sanitizeVisits(v) {
  return (Array.isArray(v) ? v : []).map(obj)
    .filter((x) => typeof x.date === "string" && ISO_DAY.test(x.date))
    .map((x) => ({ date: x.date, note: str(x.note, 300) }))
    .slice(0, 500);
}

/** Champs d'une fiche (ajoutée ou corrigée) : textes, listes de textes, coordonnées numériques. */
function sanitizePlace(p) {
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === "string") out[k] = v.slice(0, 4000);
    else if (typeof v === "boolean") out[k] = v;
    else if (Array.isArray(v) && k !== "pins") out[k] = strList(v);
  }
  for (const k of ["services", "tags", "seasons", "plan"]) if (k in out && !Array.isArray(out[k])) delete out[k]; // attendus en listes
  delete out.walk103;
  if (typeof p.walk103 === "number" && Number.isFinite(p.walk103)) out.walk103 = Math.round(p.walk103);
  if (Array.isArray(p.pins)) {
    out.pins = p.pins.map(obj)
      .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng) && Math.abs(x.lat) <= 90 && Math.abs(x.lng) <= 180)
      .map((x) => ({ lat: x.lat, lng: x.lng, label: str(x.label, 200) }));
  }
  return out;
}

/** Photo importée : identifiant simple et image encodée (jpeg, png, webp, gif) uniquement. */
const DATA_IMAGE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/;
export function sanitizePhoto(ph) {
  const x = obj(ph);
  if (!SAFE_ID.test(String(x.id)) || typeof x.dataUrl !== "string") return null;
  if (x.dataUrl.length > 12e6 || !DATA_IMAGE.test(x.dataUrl)) return null;
  return { id: x.id, placeId: str(x.placeId, 60), dataUrl: x.dataUrl, createdAt: str(x.createdAt, 40) };
}
export const isSafeImage = (u) => typeof u === "string" && DATA_IMAGE.test(u);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved ? sanitizeCarnet(saved) : blank();
  } catch { return blank(); }
}

export const carnet = load();

export function save() {
  carnet.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(KEY, JSON.stringify(carnet));
    return true;
  } catch {
    toast("Mémoire locale pleine : exporte une sauvegarde puis retire quelques photos.", 5000);
    return false;
  }
}

/** Entrée personnelle d'un lieu (créée à la volée). */
export function entry(placeId) {
  if (!carnet.places[placeId]) carnet.places[placeId] = { done: false, rating: 0, note: "", photos: [], edits: {}, visits: [] };
  const e = carnet.places[placeId];
  e.photos ||= []; e.edits ||= {}; e.visits ||= [];
  return e;
}

export function peek(placeId) {
  return carnet.places[placeId] || null;
}

/* Deux cœurs :
   - cœur BLEU vide = envie (« je veux essayer ») ;
   - cœur ROUGE plein = favori (« j'y suis allée et j'ai adoré »).
   Un lieu a l'un OU l'autre. Noter un lieu 4 ou 5 étoiles le passe en favori tout seul
   (favAuto) ; une note qui redescend sous 4 lui retire ce favori automatique, jamais
   un favori posé à la main. Après un passage noté sous 4, il quitte les envies. */
export const isFav = (placeId) => carnet.places[placeId]?.fav === true;
export const isWish = (placeId) => carnet.places[placeId]?.wish === true;
/* v2.94 : « Déconseillé » après une mauvaise expérience. Le lieu disparaît
   partout (listes, cartes, raccourcis, balades) ; on le retrouve dans Mon Carnet, réversible. */
export const isBad = (placeId) => carnet.places[placeId]?.bad === true;
export function toggleBad(placeId) {
  const e = entry(placeId);
  e.bad = !e.bad;
  save();
  return e.bad;
}
const mine = (placeId) => { if (carnet.heartsAuto?.length) carnet.heartsAuto = carnet.heartsAuto.filter((id) => id !== placeId); };
export function toggleFav(placeId) {
  const e = entry(placeId);
  e.fav = !e.fav; e.favAuto = false;
  if (e.fav) e.wish = false;
  mine(placeId); // touché à la main : un retrait groupé futur ne le concernera pas
  save();
  return e.fav;
}
export function toggleWish(placeId) {
  const e = entry(placeId);
  e.wish = !e.wish;
  if (e.wish) { e.fav = false; e.favAuto = false; }
  mine(placeId);
  save();
  return e.wish;
}
/** Après une note (étoiles) ou un passage : 4-5 étoiles = favori, sinon plus d'envie. */
export function applyRating(e, visited) {
  if (e.rating >= 4) { if (!e.fav) { e.fav = true; e.favAuto = true; } e.wish = false; }
  else {
    if (e.fav && e.favAuto) { e.fav = false; e.favAuto = false; }
    if (visited) e.wish = false;
  }
}

/** Migration v2.54, une seule fois : les anciens cœurs (posés d'office ou à la main)
    deviennent des envies bleues, sauf les lieux déjà vécus et notés 4 ou 5, qui restent
    favoris rouges. Un lieu vécu noté 4 ou 5 sans cœur devient favori. Rien n'est effacé. */
export function migrateHearts() {
  if (carnet.hearts2) return 0;
  let n = 0;
  for (const e of Object.values(carnet.places)) {
    const lived = e.done || (e.visits || []).length;
    if (lived && e.rating >= 4) { if (!e.fav) { e.fav = true; e.favAuto = true; n++; } e.wish = false; }
    else if (e.fav) { e.fav = false; e.wish = true; n++; }
  }
  carnet.hearts2 = true;
  save();
  return n;
}

/* Marqueur interne des données « Perle cachée » (ancien cœur posé d'office, v2.41-v2.81) :
   on le masque dans les « Occasions » et la recherche. Les recos sont dans js/recos.js. */
export const PRE_FAV = "Perle cachée";

/** v2.83 : les recos remplacent les cœurs posés d'office ; les cœurs
    ne sont plus que ceux posés à la main. Une seule fois : on retire les envies posées
    d'office (heartsAuto) que personne n'a touchées depuis, jamais un cœur posé à la main. */
export function retireAutoHearts() {
  if (carnet.recos1) return 0;
  const n = withdrawHearts([...(carnet.heartsAuto || [])]);
  carnet.recos1 = true;
  save();
  return n;
}

/** Retrait groupé (à appeler dans une future version) : ôte les cœurs posés d'office
    pour ces lieux, sauf ceux touchés à la main depuis. */
export function withdrawHearts(ids) {
  const out = new Set(ids);
  let n = 0;
  for (const id of carnet.heartsAuto || []) if (out.has(id) && carnet.places[id]?.wish) { carnet.places[id].wish = false; n++; }
  carnet.heartsAuto = (carnet.heartsAuto || []).filter((id) => !out.has(id));
  if (n) save();
  return n;
}

export function replaceAll(data) {
  const offered = carnet.heartsOffered || [];
  Object.keys(carnet).forEach((k) => delete carnet[k]);
  Object.assign(carnet, sanitizeCarnet(data));
  // Une vieille sauvegarde ne doit pas faire revenir des cœurs déjà proposés (et peut-être retirés).
  carnet.heartsOffered = [...new Set([...(carnet.heartsOffered || []), ...offered])];
  save();
  migrateHearts(); // une sauvegarde d'avant v2.54 : ses cœurs passent en envies (rien n'est perdu)
  retireAutoHearts(); // une sauvegarde d'avant v2.83 : ses cœurs posés d'office s'en vont
}

/* Date de la dernière sauvegarde exportée (rappel doux, pas de compteur). */
const BACKUP_KEY = "iloveny.lastBackup";
export function lastBackup() {
  const v = localStorage.getItem(BACKUP_KEY);
  return v && !Number.isNaN(Date.parse(v)) ? new Date(v) : null;
}
export function markBackup() {
  try { localStorage.setItem(BACKUP_KEY, new Date().toISOString()); } catch { /* quota */ }
}

/* ---------- IndexedDB (photos) ---------- */
let dbPromise;
function db() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(DB_STORE, mode);
    const result = fn(t.objectStore(DB_STORE));
    t.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result);
    t.onerror = () => reject(t.error);
  });
}

export const photos = {
  put: (photo) => tx("readwrite", (s) => s.put(photo)),
  get: (id) => tx("readonly", (s) => s.get(id)),
  delete: (id) => tx("readwrite", (s) => s.delete(id)),
  all: () => tx("readonly", (s) => s.getAll()),
  clear: () => tx("readwrite", (s) => s.clear()),
};

/** Taille approximative du carnet dans localStorage (en octets, UTF-16). */
export function localStorageBytes() {
  return (localStorage.getItem(KEY) || "").length * 2;
}

/** Demande au navigateur de ne pas purger les données (Safari peut le refuser). */
export async function askPersistence() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; }
  catch { return false; }
}
