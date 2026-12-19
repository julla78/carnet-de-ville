/* ==========================================================================
   Guide pratique pour les amis de passage (guide.html), en français :
   carte de chaque jour (Leaflet, pins numérotés). La page se lit sans ce
   script ; il n'enregistre rien.
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { drawZones, addLegend } from "./zone-layer.js";

/* ---- Le guide est en français seulement (19 déc. 2026) : l'ancien lien ?lang=en mène à la même page, sans le paramètre. */
if (location.search && /[?&]lang=/.test(location.search) && history.replaceState) {
  history.replaceState(null, "", location.pathname + location.hash);
}

/* ---- Cartes : fond Esri sans clé, secours OSM France (comme dans l'appli). */
const PROVIDERS = [
  { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Esri, HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' },
  { url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · OSM France' },
];
function tiles(map, el, i) {
  const pr = PROVIDERS[i];
  if (!pr) { el.insertAdjacentHTML("beforeend", '<div class="map-offline">Carte indisponible hors connexion</div>'); return; }
  const layer = L.tileLayer(pr.url, { attribution: pr.attribution, maxZoom: 19, referrerPolicy: "no-referrer" });
  let loaded = 0, errors = 0;
  layer.on("tileload", () => { loaded++; });
  layer.on("tileerror", () => { if (loaded || ++errors !== 3) return; map.removeLayer(layer); tiles(map, el, i + 1); });
  layer.addTo(map);
}
function draw(el) {
  const pins = JSON.parse(el.dataset.pins || "[]");
  if (!pins.length) { el.remove(); return; }
  const map = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false });
  map.attributionControl.setPrefix(false);
  tiles(map, el, 0);
  // Zones à éviter le soir (hachures rouges) et zones très fréquentées (jaune), comme dans l'appli.
  drawZones(map, "fr");
  addLegend(map, { lang: "fr" });
  pins.forEach((p) => L.marker([p.lat, p.lng], {
    keyboard: false,
    icon: L.divIcon({ className: "", html: p.k === "c" ? '<span class="gpin gpin--cafe" aria-label="Pause café">☕</span>' : `<span class="gpin${p.n ? "" : " gpin--opt"}">${p.n || "+"}</span>`, iconSize: [24, 24], iconAnchor: [12, 12] }),
  }).addTo(map));
  map.fitBounds(pins.map((p) => [p.lat, p.lng]), { padding: [24, 24], maxZoom: 15 });
}
const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); draw(en.target); } });
}, { rootMargin: "300px" }) : null;
document.querySelectorAll(".daymap").forEach((el) => (io ? io.observe(el) : draw(el)));
