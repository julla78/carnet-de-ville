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
import { country } from "./flags.js";
import { CIRCLES, AREAS, ZONES_PERIOD } from "./zones.js";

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
const HOME = [40.7906, -73.9475]; // station 103 St (ligne 6), repère du quartier

function pinIcon(p) {
  const c = country(p.country);
  const fill = c ? c.stripe.find((x) => x.toUpperCase() !== "#FFFFFF") : "#B3135F";
  return L.divIcon({
    className: "pin",
    html: `<span class="pin__dot" style="background:${fill}"></span>`,
    iconSize: [26, 34], iconAnchor: [13, 32], popupAnchor: [0, -28],
  });
}

function baseMap(el, opts = {}) {
  const map = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, ...opts });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  addTiles(map, el, 0);
  if (!navigator.onLine) offline(el);
  drawZones(map);
  return map;
}

/** Zones à éviter le soir et la nuit (js/zones.js), en rouge hachuré, sous les pins. */
const ZONE_STYLE = { color: "#C0392B", weight: 1.5, dashArray: "4 4", fillColor: "#E74C3C", fillOpacity: 0.16, interactive: true };
function drawZones(map) {
  const tip = (title, why) => `<strong>⚠️ ${esc(title)}</strong><br>À éviter le soir et la nuit.<br><span class="hint">${esc(why)}</span>`;
  for (const [lat, lng, r, n, where] of CIRCLES) {
    L.circle([lat, lng], { ...ZONE_STYLE, radius: r })
      .addTo(map).bindPopup(tip(where, `${n} fusillades à moins de ${r} m (NYPD, ${ZONES_PERIOD}).`));
  }
  for (const a of AREAS) {
    const shape = a.poly ? L.polygon(a.poly, ZONE_STYLE) : L.polyline(a.line, { ...ZONE_STYLE, weight: 12, opacity: 0.45 });
    shape.addTo(map).bindPopup(tip(a.name, a.why));
  }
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

let big;
/** Vue Carte : un pin par lieu (plusieurs pour les fiches à plusieurs adresses). */
export function renderMapView(el, list, onOpen) {
  if (big) { big.remove(); big = null; }
  big = baseMap(el, { scrollWheelZoom: true });
  const pts = [];
  for (const p of list) {
    for (const x of p.pins || []) {
      pts.push([x.lat, x.lng]);
      const label = `<strong>${esc(p.name)}</strong>${x.label ? `<br>${esc(x.label)}` : ""}${p.cuisine ? `<br>${esc(p.cuisine)}` : ""}`;
      L.marker([x.lat, x.lng], { icon: pinIcon(p), title: p.name })
        .addTo(big)
        .bindPopup(`${label}<br><button class="btn btn--primary btn--small" data-open-map="${esc(p.id)}">Voir la fiche</button>`);
    }
  }
  L.circleMarker(HOME, { radius: 7, color: "#0B6E4F", weight: 3, fillColor: "#FFF7F3", fillOpacity: 1 })
    .addTo(big).bindTooltip("103 St (ligne 6)");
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
    if (fit.length) big.fitBounds(fit, { padding: [28, 28], maxZoom: 16 }); else big.setView(HOME, 14);
  });
  return pts.length;
}

let walkM;
/** Carte d'une balade : étapes numérotées reliées par un tracé. */
export function walkMap(el, walk) {
  if (!el) return;
  if (walkM) { walkM.remove(); walkM = null; }
  walkM = baseMap(el, { dragging: !L.Browser.mobile, tap: false });
  const pts = walk.stops.map((s) => [s.lat, s.lng]);
  L.polyline(pts, { color: "#B3135F", weight: 4, dashArray: "2 8", lineCap: "round" }).addTo(walkM);
  walk.stops.forEach((s, i) => {
    L.marker([s.lat, s.lng], {
      icon: L.divIcon({ className: "pin", html: `<span class="pin__num">${i + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
      keyboard: false,
    }).addTo(walkM).bindTooltip(esc(s.name));
  });
  requestAnimationFrame(() => { walkM.invalidateSize(); walkM.fitBounds(pts, { padding: [26, 26], maxZoom: 17 }); });
}
