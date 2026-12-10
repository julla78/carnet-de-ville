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

// Pictogramme « foule » (deux silhouettes), en bleu : jamais de rouge ni de hachures.
const CROWD_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="6" r="3" fill="#fff"/><circle cx="14" cy="7" r="2.5" fill="#fff"/><path d="M1.5 17c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6z" fill="#fff"/><path d="M13 17c0-2.2-.6-4-1.8-5.3.6-.4 1.3-.7 2.3-.7 2.6 0 4.5 2.2 4.5 6z" fill="#fff"/></svg>';

function pinIcon(p) {
  const c = country(p.country);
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

/* Zones à éviter le soir et la nuit (js/zones.js).
   Code visuel réservé au danger, pour ne jamais le confondre avec un lieu
   fréquenté : hachures rouges en diagonale, contour rouge plein et
   triangle ⚠ au centre. Rien d'autre sur les cartes n'utilise le rouge
   hachuré ; la foule est signalée par un badge bleu sur le pin du lieu. */
const DANGER = "#B42318";
const ZONE_STYLE = { color: DANGER, weight: 2, opacity: 0.9, fillOpacity: 1, interactive: true };
const M_LAT = 111320, M_LNG = 84400; // mètres par degré à la latitude de New York
let hatchSeq = 0;

/** Rendu SVG propre à la carte, avec le motif hachuré dans ses <defs>. */
function hatchRenderer(map) {
  const r = L.svg({ padding: 0.5 }).addTo(map);
  const id = `zone-hatch-${++hatchSeq}`;
  const NS = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(NS, "defs");
  const pat = document.createElementNS(NS, "pattern");
  pat.setAttribute("id", id);
  pat.setAttribute("patternUnits", "userSpaceOnUse");
  pat.setAttribute("width", "8");
  pat.setAttribute("height", "8");
  pat.setAttribute("patternTransform", "rotate(45)");
  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("width", "8"); bg.setAttribute("height", "8");
  bg.setAttribute("fill", DANGER); bg.setAttribute("fill-opacity", "0.10");
  const ln = document.createElementNS(NS, "rect");
  ln.setAttribute("width", "3"); ln.setAttribute("height", "8");
  ln.setAttribute("fill", DANGER); ln.setAttribute("fill-opacity", "0.55");
  pat.append(bg, ln);
  defs.appendChild(pat);
  // La carte n'a pas encore de vue : le conteneur SVG naît à son premier affichage.
  map.whenReady(() => r._container.insertBefore(defs, r._container.firstChild));
  return { renderer: r, fill: `url(#${id})` };
}

/** Une rue dangereuse devient un couloir de 50 m de large, hachuré comme les
    autres zones (un simple trait se confondrait avec le tracé d'une balade). */
function corridor(line, half = 25) {
  const [[la1, ln1], [la2, ln2]] = [line[0], line[line.length - 1]];
  const dx = (ln2 - ln1) * M_LNG, dy = (la2 - la1) * M_LAT, len = Math.hypot(dx, dy) || 1;
  const ox = (-dy / len) * half / M_LNG, oy = (dx / len) * half / M_LAT;
  return [[la1 + oy, ln1 + ox], [la2 + oy, ln2 + ox], [la2 - oy, ln2 - ox], [la1 - oy, ln1 - ox]];
}

const warnIcon = () => L.divIcon({ className: "zone-warn", html: "<span>!</span>", iconSize: [22, 20], iconAnchor: [11, 10] });

function drawZones(map) {
  const tip = (title, why) => `<strong class="zone-tip">⚠ À éviter le soir et la nuit</strong><br><strong>${esc(title)}</strong><br><span class="hint">${esc(why)}</span>`;
  const { renderer, fill } = hatchRenderer(map);
  const style = { ...ZONE_STYLE, fillColor: fill, renderer };
  const warns = L.layerGroup();
  const add = (shape, center, html) => {
    shape.addTo(map).bindPopup(html);
    L.marker(center, { icon: warnIcon(), keyboard: false, title: "Zone à éviter le soir" }).bindPopup(html).addTo(warns);
  };
  for (const [lat, lng, r, n, where] of CIRCLES) {
    add(L.circle([lat, lng], { ...style, radius: r }), [lat, lng], tip(where, `${n} fusillades à moins de ${r} m (NYPD, ${ZONES_PERIOD}).`));
  }
  for (const a of AREAS) {
    const poly = a.poly || corridor(a.line);
    const shape = L.polygon(poly, style);
    add(shape, shape.getBounds().getCenter(), tip(a.name, a.why));
  }
  // Les triangles ⚠ n'apparaissent qu'à partir du zoom 13, pour ne pas
  // couvrir la ville entière quand on regarde tout New York.
  const sync = () => { if (map.getZoom() >= 13) warns.addTo(map); else warns.remove(); };
  map.on("zoomend", sync);
  map.whenReady(sync);
}

/** Légende repliable en bas à gauche de chaque carte. */
function addLegend(map, { open = false, crowd = true } = {}) {
  const ctl = L.control({ position: "bottomleft" });
  ctl.onAdd = () => {
    const box = L.DomUtil.create("details", "map-legend");
    if (open) box.open = true;
    box.innerHTML = `<summary>Légende</summary>
      <ul>
        <li><span class="map-legend__danger" aria-hidden="true"><b>!</b></span><span><strong>À éviter le soir</strong> et la nuit</span></li>
        ${crowd ? `<li><span class="map-legend__crowd" aria-hidden="true">${CROWD_SVG}</span><span><strong>Très fréquenté</strong>, sans danger</span></li>` : ""}
      </ul>`;
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.disableScrollPropagation(box);
    return box;
  };
  ctl.addTo(map);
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
  mini = baseMap(el, { dragging: !L.Browser.mobile, tap: false }, { crowd: !!p.crowd });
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
  big = baseMap(el, { scrollWheelZoom: true }, { open: true, crowd: list.some((p) => p.crowd) });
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
  walkM = baseMap(el, { dragging: !L.Browser.mobile, tap: false }, { crowd: false });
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
