/* ==========================================================================
   Service worker : fonctionnement hors ligne.
   - Coquille de l'application : cache d'abord (rapide, hors ligne).
   - Données de référence (data/*.json) : réseau d'abord, cache en secours,
     pour que les mises à jour du guide arrivent dès qu'il y a du réseau.
   Le carnet personnel (localStorage / IndexedDB) n'est jamais touché ici.
   Incrémenter VERSION à chaque publication.
   ========================================================================== */
const VERSION = "v2.0.11";
const CACHE = `iloveny-${VERSION}`;

const SHELL = [
  "./", "index.html", "manifest.json", "css/styles.css",
  "js/app.bundle.js",
  "css/fonts.css", "css/leaflet.css",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "data/places.js", "data/quotes.js", "data/moods.js", "data/walks.js", "data/events.js",
  "img/yoga/yoga-somatique.webp", "img/yoga/yoga-doux.webp", "img/yoga/yoga-yin.webp",
  "img/yoga/yoga-maison.webp", "img/yoga/yoga-vinyasa.webp", "img/yoga/yoga-visage.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("iloveny-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // On ne gère que les requêtes GET du site lui-même (liens externes ignorés).
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.includes("/data/") || url.pathname.endsWith("app.bundle.js")) {
    event.respondWith(
      fetch(event.request)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(event.request, copy)); return res; })
        .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request))
  );
});
