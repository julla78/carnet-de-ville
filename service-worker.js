/* ==========================================================================
   Service worker : fonctionnement hors ligne et mises à jour.
   - Chaque version a son cache complet (iloveny-vX). Un petit repère
     (cache « carnet-version ») dit laquelle est affichée.
   - Une nouvelle version se télécharge en arrière-plan, mais l'affichage ne
     change que sur demande de la page (message « mettre-a-jour »), même si
     l'appli a été fermée entre-temps. Sans réponse, rien ne change.
   - Tout se lit d'abord dans le cache de la version affichée, le réseau sert
     pour ce qui n'y est pas : l'appli reste utilisable sans réseau.
   - Seules les réponses valides du site lui-même sont mises en cache.
   Le carnet personnel (localStorage / IndexedDB) n'est jamais touché ici.
   Incrémenter VERSION à chaque publication, et ajouter à SHELL tout nouveau
   script, style ou fichier de données.
   ========================================================================== */
const VERSION = "v2.117.0";
const CACHE = `iloveny-${VERSION}`;
const MARK = "carnet-version"; // sans le préfixe iloveny- : jamais effacé par le ménage

const SHELL = [
  "./", "index.html", "manifest.json", "css/styles.css",
  "js/app.bundle.js",
  "css/fonts.css", "css/leaflet.css",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "paroles.html", "js/paroles-frame.js",
  "guide.html", "js/zone-layer.js", "js/zones.js", "js/crowds.js", "js/vendor/leaflet.js",
  "data/places.js", "data/quotes.js", "data/moods.js", "data/walks.js", "data/events.js", "data/rituals.js", "data/english.js", "data/visite.js", "data/hoods.js", "data/hoodshapes.js", "data/voyage.js", "data/visas.js",
  "img/yoga/yoga-somatique.webp", "img/yoga/yoga-doux.webp", "img/yoga/yoga-yin.webp",
  "img/yoga/yoga-maison.webp", "img/yoga/yoga-vinyasa.webp", "img/yoga/yoga-visage.webp",
];

// ?v= et cache: "reload" : ni le cache HTTP ni celui de l'hébergeur ne peuvent glisser un ancien fichier.
async function download(url) {
  const res = await fetch(`${url}?v=${VERSION}`, { cache: "reload" });
  if (!res.ok) throw new Error(`${url} : ${res.status}`);
  // Réponse recréée : elle ne garde pas l'adresse en ?v=.
  return new Response(await res.blob(), { headers: { "Content-Type": res.headers.get("Content-Type") || "" } });
}

/* ---------- Version affichée ---------- */
let shown = null; // promesse du nom de cache affiché, lue une fois par réveil
async function readShown() {
  const hit = await caches.open(MARK).then((c) => c.match("version"));
  const name = hit && await hit.text();
  return name && await caches.has(name) ? name : null;
}
const shownCache = () => (shown ||= readShown().catch(() => null).then((name) => name || CACHE));
async function show(name) {
  await caches.open(MARK).then((c) => c.put("version", new Response(name)));
  shown = Promise.resolve(name);
}
async function cleanUp() {
  const keep = [await shownCache(), CACHE];
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith("iloveny-") && !keep.includes(k)).map((k) => caches.delete(k)));
}
const label = (name) => name.replace("iloveny-", "");

self.addEventListener("install", (event) => {
  // Un seul fichier manquant fait échouer l'installation : la version affichée reste, nouvel essai plus tard.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async (u) => cache.put(u, await download(u))));
    await self.skipWaiting(); // sans effet sur l'affichage, qui suit le repère
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    shown = null;
    if (!(await readShown())) await show(CACHE); // première installation
    await cleanUp();
    await self.clients.claim();
  })());
});

/* Messages de la page (réponse par le port joint) :
   « version » : version affichée ; « etat » : versions affichée et prête ; « mettre-a-jour » : afficher la version prête. */
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (!port) return;
  event.waitUntil((async () => {
    if (event.data === "version") port.postMessage(label(await shownCache()));
    if (event.data === "etat") port.postMessage({ shown: label(await shownCache()), ready: VERSION });
    if (event.data === "mettre-a-jour") {
      await show(CACHE);
      port.postMessage(VERSION);
      await cleanUp();
    }
  })());
});

async function respond(request) {
  const cache = await caches.open(await shownCache());
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic") cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch {
    return (request.mode === "navigate" && await cache.match("index.html")) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // On ne gère que les requêtes GET du site lui-même (liens externes et tuiles de carte ignorés).
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(respond(event.request));
});
