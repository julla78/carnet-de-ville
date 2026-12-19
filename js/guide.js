/* ==========================================================================
   Guide pratique pour les amis de passage (guide.html) : bascule FR / EN et
   carte de chaque jour (Leaflet, pins numérotés). La page se lit sans ce
   script ; il n'enregistre rien d'autre que la langue choisie.
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { drawZones, addLegend } from "./zone-layer.js";

/* ---- Langue : ?lang=en, sinon le choix précédent, sinon la langue du téléphone. */
const root = document.documentElement;
function setLang(l) {
  root.dataset.lang = l;
  root.lang = l;
  document.querySelectorAll("[data-set-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === l)));
  try { localStorage.setItem("guide-lang", l); } catch (_) { /* navigation privée */ }
}
const asked = new URLSearchParams(location.search).get("lang");
let saved = null;
try { saved = localStorage.getItem("guide-lang"); } catch (_) { /* navigation privée */ }
const device = (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
setLang(asked === "en" || asked === "fr" ? asked : saved === "en" || saved === "fr" ? saved : device);
document.querySelectorAll("[data-set-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.setLang)));

/* ---- Cartes : fond Esri sans clé, secours OSM France (comme dans l'appli). */
const PROVIDERS = [
  { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Esri, HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' },
  { url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · OSM France' },
];
function tiles(map, el, i) {
  const pr = PROVIDERS[i];
  if (!pr) { el.insertAdjacentHTML("beforeend", '<div class="map-offline">Carte indisponible hors connexion · Map unavailable offline</div>'); return; }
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
  // Zones à éviter le soir (hachures rouges) et zones très fréquentées (jaune), comme dans l'appli, textes FR et EN.
  drawZones(map, "both");
  addLegend(map, { lang: "both" });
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
