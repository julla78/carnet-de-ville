/* ==========================================================================
   Cartes (Leaflet, intégré dans le bundle : aucune clé d'API).
   - miniMap : petite carte avec le pin dans la fiche détaillée ;
   - renderMapView : vue « Carte » des fiches filtrées.
   Les coordonnées sont calculées à l'avance (tools/geo_enrich.py).
   Seules les tuiles du fond de carte viennent d'un serveur tiers, sans clé
   et sans Referer requis (indispensable en file://) : Esri World Street Map,
   puis OpenStreetMap France en secours. Aucune donnée du carnet n'est envoyée.
   CARTO (clé désormais exigée) et tile.openstreetmap.org (Referer exigé)
   renvoient des tuiles « bloquées » sans erreur : ne pas les réutiliser.
   Hors connexion, un message remplace le fond de carte.
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { esc } from "./util.js";
import { country, shownCode } from "./flags.js";
import { drawZones, addLegend, CROWD_SVG } from "./zone-layer.js";
import { isFav, isWish } from "./store.js";
import { STATIONS, startCenter } from "./trajet.js";

const PROVIDERS = [
  {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Fond © <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a>, HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    maxNativeZoom: 19,
  },
  {
    url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · tuiles <a href="https://www.openstreetmap.fr" target="_blank" rel="noopener noreferrer">OSM France</a>',
    subdomains: "abc",
    maxNativeZoom: 19,
  },
];

/** Pin en forme de cœur pour les favoris (couleur de la famille de rubriques sur la carte du carnet). */
export const HEART = (fill, stroke = "#1E1A1D", w = 2.2) => `<svg class="pin__heart" viewBox="0 0 32 30" width="30" height="28" aria-hidden="true"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/></svg>`;
/* v2.54 : envie = cœur bleu vide (contour épais), favori = cœur rouge plein. */
const WISH_HEART = () => HEART("#FFFFFF", "#1D5FB4", 3.4);
function heartIcon(fill = "#B3135F") {
  return L.divIcon({ className: "pin pin--fav", html: HEART(fill), iconSize: [30, 28], iconAnchor: [15, 27], popupAnchor: [0, -24] });
}

function wishIcon() {
  return L.divIcon({ className: "pin pin--wish", html: WISH_HEART(), iconSize: [30, 28], iconAnchor: [15, 27], popupAnchor: [0, -24] });
}
function pinIcon(p) {
  if (isFav(p.id)) return heartIcon();
  if (isWish(p.id)) return wishIcon();
  const c = country(shownCode(p.country));
  const fill = c ? c.stripe.find((x) => x.toUpperCase() !== "#FFFFFF") : "#B3135F";
  const crowd = p.crowd ? `<span class="pin__crowd" title="Lieu très fréquenté">${CROWD_SVG}</span>` : "";
  return L.divIcon({
    className: "pin",
    html: `<span class="pin__dot" style="background:${fill}"></span>${crowd}`,
    iconSize: [26, 34], iconAnchor: [13, 32], popupAnchor: [0, -28],
  });
}

function baseMap(el, opts = {}, legend = {}) {
  const map = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, ...opts });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  addTiles(map, el, 0);
  if (!navigator.onLine) offline(el);
  drawZones(map);
  addLegend(map, legend);
  return map;
}

/** Pose le fond de carte ; si le fournisseur échoue avant d'afficher une
    seule tuile, on passe au suivant, puis au message hors connexion. */
function addTiles(map, el, i) {
  const pr = PROVIDERS[i];
  if (!pr) { offline(el); return; }
  const layer = L.tileLayer(pr.url, {
    attribution: pr.attribution, subdomains: pr.subdomains || "abc",
    maxZoom: 19, maxNativeZoom: pr.maxNativeZoom, referrerPolicy: "no-referrer",
  });
  let loaded = 0, errors = 0;
  layer.on("tileload", () => { loaded++; });
  layer.on("tileerror", () => {
    if (loaded || ++errors !== 3) return;
    map.removeLayer(layer);
    addTiles(map, el, i + 1);
  });
  layer.addTo(map);
}

function offline(el) {
  if (el.querySelector(".map-offline")) return;
  const msg = document.createElement("div");
  msg.className = "map-offline";
  msg.textContent = "Fond de carte indisponible hors connexion. Les pins restent placés ; le bouton Google Maps de chaque fiche fonctionne dès le retour du réseau.";
  el.appendChild(msg);
}

let mini;
export function miniMap(el, p) {
  if (!el) return;
  if (mini) { mini.remove(); mini = null; }
  mini = baseMap(el, { dragging: !L.Browser.mobile, tap: false });
  const pts = p.pins.map((x) => [x.lat, x.lng]);
  p.pins.forEach((x) => {
    const m = L.marker([x.lat, x.lng], { icon: pinIcon(p), keyboard: false }).addTo(mini);
    if (x.label) m.bindTooltip(esc(x.label));
  });
  // La feuille vient de s'ouvrir : on attend sa taille réelle.
  requestAnimationFrame(() => {
    mini.invalidateSize();
    if (pts.length === 1) mini.setView(pts[0], 16); else mini.fitBounds(pts, { padding: [24, 24], maxZoom: 15 });
  });
}

/** Bouton « Me situer » : point bleu sur la position actuelle (rien n'est enregistré). */
function locateControl(map) {
  if (!navigator.geolocation) return;
  const ctl = L.control({ position: "topright" });
  let dot = null;
  ctl.onAdd = () => {
    const btn = L.DomUtil.create("button", "map-full-btn map-locate-btn");
    btn.type = "button";
    btn.textContent = "◎ Me situer";
    btn.setAttribute("aria-label", "Me situer sur la carte");
    L.DomEvent.on(btn, "click", (e) => {
      L.DomEvent.stop(e);
      btn.textContent = "◎ …";
      navigator.geolocation.getCurrentPosition((pos) => {
        const ll = [pos.coords.latitude, pos.coords.longitude];
        if (dot) dot.remove();
        dot = L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1D5FD1", fillOpacity: 1 }).addTo(map).bindTooltip("Tu es ici");
        map.setView(ll, 16);
        btn.textContent = "◎ Me situer";
      }, () => { btn.textContent = "◎ Position indisponible"; setTimeout(() => (btn.textContent = "◎ Me situer"), 3000); }, { enableHighAccuracy: true, timeout: 10000 });
    });
    L.DomEvent.disableClickPropagation(btn);
    return btn;
  };
  ctl.addTo(map);
}

let big;
/** Vue Carte : un pin par lieu (plusieurs pour les fiches à plusieurs adresses). */
export function renderMapView(el, list, onOpen, { aroundHome = false } = {}) {
  if (big) { big.remove(); big = null; }
  big = baseMap(el, { scrollWheelZoom: true });
  const pts = [];
  for (const p of list) {
    for (const x of p.pins || []) {
      pts.push([x.lat, x.lng]);
      const label = `<strong>${esc(p.name)}</strong>${x.label ? `<br>${esc(x.label)}` : ""}${p.cuisine ? `<br>${esc(p.cuisine)}` : ""}`;
      L.marker([x.lat, x.lng], { icon: pinIcon(p), title: p.name, zIndexOffset: isFav(p.id) ? 500 : isWish(p.id) ? 400 : 0 })
        .addTo(big)
        .bindPopup(`${label}<br><button class="btn btn--primary btn--small" data-open-map="${esc(p.id)}">Voir la fiche</button>`);
    }
  }
  // Repères publics seulement : le point de départ personnel n'est jamais dessiné.
  for (const s of STATIONS) L.circleMarker([s.lat, s.lng], { radius: 7, color: "#0B6E4F", weight: 3, fillColor: "#FFF7F3", fillOpacity: 1 })
    .addTo(big).bindTooltip(`${s.name} (ligne 6)`);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open-map]");
    if (b) onOpen(b.dataset.openMap);
  });
  requestAnimationFrame(() => {
    big.invalidateSize();
    // Les escapades lointaines (Washington, Boston…) ne doivent pas dézoomer toute la carte :
    // on cadre sur New York et la vallée de l'Hudson, sauf si la liste ne contient que des escapades.
    const onlyTrips = list.every((p) => p.zone === "Hors de New York");
    const near = pts.filter(([lat, lng]) => lat >= 40.49 && lat <= 41.55 && lng >= -74.27 && lng <= -73.70);
    const fit = onlyTrips || !near.length ? pts : near;
    if (aroundHome || !fit.length) big.setView(startCenter(), 15); else big.fitBounds(fit, { padding: [28, 28], maxZoom: 16 });
  });
  locateControl(big);
  return pts.length;
}

let favM;

let walkM;
/** Carte d'une balade : étapes numérotées reliées par un tracé. */
/** Décode un tracé au format « polyline » de Google (précision 1e-5), calculé par tools/walks.py. */
export function decodePath(str) {
  const out = []; let i = 0, lat = 0, lng = 0;
  while (i < (str || "").length) {
    for (let k = 0; k < 2; k++) {
      let sh = 0, r = 0, b;
      do { b = str.charCodeAt(i++) - 63; r |= (b & 0x1f) << sh; sh += 5; } while (b >= 0x20);
      const d = r & 1 ? ~(r >> 1) : r >> 1;
      if (k === 0) lat += d; else lng += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

/** Icônes des pauses (café, déjeuner, goûter, soir) posées sur le tracé. */
export const PAUSE_ICON = { "café": "☕", brunch: "🥞", "déjeuner": "🍽", "goûter": "🍰", verre: "🍷" };
/** Une seule icône par pause : ce qu'elle offre de plus copieux. */
export const pauseIcon = (p) => PAUSE_ICON[["déjeuner", "brunch", "goûter", "café", "verre"].find((l) => (p.labels || []).includes(l))] || "☕";

export function walkMap(el, walk) {
  if (!el) return;
  if (walkM) { walkM.remove(); walkM = null; }
  walkM = baseMap(el, { dragging: !L.Browser.mobile, tap: false });
  const pts = walk.stops.map((s) => [s.lat, s.lng]);
  const route = walk.route ? decodePath(walk.route) : pts;
  const bounds = [...route];
  /* Depuis le métro : pointillé fin ; balade : trait plein liseré de blanc pour rester lisible sur le fond. */
  if (walk.approach) {
    const a = decodePath(walk.approach.path);
    bounds.push(...a);
    L.polyline(a, { color: "#1E1A1D", weight: 3, dashArray: "1 7", lineCap: "round", interactive: false }).addTo(walkM);
    L.marker([walk.approach.lat, walk.approach.lng], {
      icon: L.divIcon({ className: "pin", html: `<span class="pin__metro" aria-hidden="true">M</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
      keyboard: false,
    }).addTo(walkM).bindTooltip(`Métro ${esc(walk.approach.station)}`);
  }
  L.polyline(route, { color: "#FFFFFF", weight: 9, opacity: 0.9, lineCap: "round", lineJoin: "round", interactive: false }).addTo(walkM);
  L.polyline(route, { color: "#B3135F", weight: 5, lineCap: "round", lineJoin: "round", interactive: false }).addTo(walkM);
  (walk.pauses || []).forEach((p) => {
    if (!p.lat) return;
    L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: "pin", html: `<span class="pin__pause" aria-hidden="true">${pauseIcon(p)}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
      keyboard: false,
    }).addTo(walkM).bindTooltip(esc(p.name));
  });
  walk.stops.forEach((s, i) => {
    L.marker([s.lat, s.lng], {
      icon: L.divIcon({ className: "pin", html: `<span class="pin__num">${i + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
      keyboard: false, zIndexOffset: 500,
    }).addTo(walkM).bindTooltip(esc(s.name));
  });
  requestAnimationFrame(() => { walkM.invalidateSize(); walkM.fitBounds(bounds, { padding: [26, 26], maxZoom: 17 }); });
}

/* v2.65 : carte du guide des visiteurs. Les quartiers des éléments cochés s'allument en vert
   (contours data/hoodshapes.js) et restent allumés tant qu'un élément du quartier est coché. */
let visitM, visitLayer;
export function visitMap(el, shapes, lit, pins) {
  if (!el) return;
  if (!visitM || visitM.getContainer() !== el) {
    if (visitM) visitM.remove();
    visitM = baseMap(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false });
    visitLayer = null;
    const m = visitM;
    // Plein écran : on recadre sur les quartiers cochés, à la taille de l'écran.
    m.on("fullchange", () => { if (m._pts?.length) m.fitBounds(m._pts, { padding: [24, 24], maxZoom: 16 }); });
    // Sur mobile, toucher la petite carte l'ouvre en plein écran (elle y devient déplaçable).
    m.on("click", () => {
      if (!L.Browser.mobile || el.classList.contains("map-full")) return;
      el.querySelector(".map-full-btn")?.click();
    });
  }
  if (visitLayer) visitLayer.remove();
  visitLayer = L.layerGroup().addTo(visitM);
  const pane = visitM.getPane("litPane") || visitM.createPane("litPane");
  pane.style.zIndex = 380;
  const pts = [];
  for (const h of lit) {
    for (const ring of shapes[h] || []) {
      L.polygon(ring, { pane, color: "#0B6E4F", weight: 2, fillColor: "#0B6E4F", fillOpacity: 0.35, interactive: true })
        .bindTooltip(esc(h)).addTo(visitLayer);
      pts.push(...ring);
    }
  }
  for (const p of pins) {
    L.circleMarker([p.lat, p.lng], { radius: 6, color: "#fff", weight: 2, fillColor: "#C8102E", fillOpacity: 1 })
      .bindTooltip(esc(p.name)).addTo(visitLayer);
    pts.push([p.lat, p.lng]);
  }
  visitM._pts = pts;
  requestAnimationFrame(() => {
    visitM.invalidateSize();
    if (pts.length) visitM.fitBounds(pts, { padding: [18, 18], maxZoom: el.classList.contains("map-full") ? 16 : 14 });
    else visitM.setView([40.735, -73.96], 11);
  });
}
