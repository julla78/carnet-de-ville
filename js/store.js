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
    custom: [],   // adresses créées par l'utilisatrice
    moods: null,  // null = humeurs par défaut ; sinon copie modifiée
    myQuotes: [], // citations ajoutées localement
    friends: [],  // sélection « Amis de passage » (ids de lieux)
    updatedAt: null,
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved ? { ...blank(), ...saved } : blank();
  } catch { return blank(); }
}

export const carnet = load();

export function save() {
  carnet.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(KEY, JSON.stringify(carnet));
    return true;
  } catch {
    toast("Mémoire locale pleine : exportez une sauvegarde puis retirez quelques photos.", 5000);
    return false;
  }
}

/** Entrée personnelle d'un lieu (créée à la volée). */
export function entry(placeId) {
  if (!carnet.places[placeId]) carnet.places[placeId] = { done: false, rating: 0, note: "", photos: [], edits: {} };
  const e = carnet.places[placeId];
  e.photos ||= []; e.edits ||= {};
  return e;
}

export function peek(placeId) {
  return carnet.places[placeId] || null;
}

export function replaceAll(data) {
  Object.keys(carnet).forEach((k) => delete carnet[k]);
  Object.assign(carnet, blank(), data);
  save();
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
