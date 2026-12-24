/* ==========================================================================
   Service worker : fonctionnement hors ligne et mises à jour.
   - Pages, styles, scripts et données : réseau d'abord (délai court), cache
     en secours. Une nouvelle version arrive donc dès qu'il y a du réseau,
     et l'application reste utilisable sans réseau.
   - Images, polices et icônes : cache d'abord (elles changent rarement).
   - Seules les réponses valides du site lui-même sont mises en cache.
   Le carnet personnel (localStorage / IndexedDB) n'est jamais touché ici.
   Incrémenter VERSION à chaque publication.
   ========================================================================== */
const VERSION = "v2.110.2";
const CACHE = `iloveny-${VERSION}`;
const NETWORK_TIMEOUT_MS = 3500;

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

self.addEventListener("install", (event) => {
  // cache: "reload" : on contourne le cache HTTP pour installer les vrais nouveaux fichiers.
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("iloveny-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La page peut demander le numéro de version (affiché dans le mode d'emploi).
self.addEventListener("message", (event) => {
  if (event.data === "version" && event.ports[0]) event.ports[0].postMessage(VERSION);
});

const isStatic = (path) => /\.(png|webp|jpe?g|svg|woff2?)$/i.test(path) || path.endsWith("/fonts.css") || path.endsWith("/leaflet.css");

function store(request, response) {
  if (response && response.ok && response.type === "basic") {
    const copy = response.clone();
    caches.open(CACHE).then((c) => c.put(request, copy));
  }
  return response;
}

function networkFirst(request) {
  const fromCache = () => caches.match(request, { ignoreSearch: true })
    .then((hit) => hit || (request.mode === "navigate" ? caches.match("index.html") : undefined));
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      fromCache().then((hit) => { if (hit && !settled) { settled = true; resolve(hit); } });
    }, NETWORK_TIMEOUT_MS);
    // no-cache : on revalide auprès du serveur, sinon le cache HTTP (10 min sur GitHub Pages) resservait l'ancienne version.
    fetch(request, { cache: "no-cache" })
      .then((res) => { clearTimeout(timer); store(request, res); if (!settled) { settled = true; resolve(res); } })
      .catch(() => {
        clearTimeout(timer);
        fromCache().then((hit) => { if (!settled) { settled = true; resolve(hit || Response.error()); } });
      });
  });
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // On ne gère que les requêtes GET du site lui-même (liens externes et tuiles de carte ignorés).
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;

  if (isStatic(url.pathname)) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true })
        .then((hit) => hit || fetch(event.request).then((res) => store(event.request, res)))
    );
    return;
  }
  event.respondWith(networkFirst(event.request));
});
