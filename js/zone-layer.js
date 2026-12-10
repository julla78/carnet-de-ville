/* ==========================================================================
   Zones à éviter le soir et la nuit (données : js/zones.js), communes à
   l'appli (js/map.js) et au guide des amis (js/guide.js).
   Code visuel réservé au danger, pour ne jamais le confondre avec un lieu
   fréquenté : hachures rouges en diagonale, contour rouge plein et
   triangle « ! » au centre. Rien d'autre sur les cartes n'utilise le rouge
   hachuré ; la foule est signalée par un badge bleu sur le pin du lieu.
   Textes : lang "fr" (appli) ou "both" (guide : <span lang> FR et EN,
   la page masque la langue non choisie).
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { CIRCLES, AREAS, ZONES_PERIOD } from "./zones.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tr = (lang, fr, en) => (lang === "both" ? `<span lang="fr">${fr}</span><span lang="en">${en}</span>` : fr);
const PERIOD_EN = "Jan 2025 to Sept 2026";

// Pictogramme « foule » (deux silhouettes), en bleu : jamais de rouge ni de hachures.
export const CROWD_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="6" r="3" fill="#fff"/><circle cx="14" cy="7" r="2.5" fill="#fff"/><path d="M1.5 17c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6z" fill="#fff"/><path d="M13 17c0-2.2-.6-4-1.8-5.3.6-.4 1.3-.7 2.3-.7 2.6 0 4.5 2.2 4.5 6z" fill="#fff"/></svg>';

const DANGER = "#B42318";
const ZONE_STYLE = { color: DANGER, weight: 2, opacity: 0.9, fillOpacity: 1, interactive: true };
const M_LAT = 111320, M_LNG = 84400; // mètres par degré à la latitude de New York
let hatchSeq = 0;

/** Rendu SVG propre à la carte, avec le motif hachuré dans ses <defs>. */
function hatchRenderer(map) {
  const r = L.svg({ padding: 0.5 }).addTo(map);
  const id = `zone-hatch-${++hatchSeq}`;
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const pat = mk("pattern", { id, patternUnits: "userSpaceOnUse", width: 8, height: 8, patternTransform: "rotate(45)" });
  pat.append(
    mk("rect", { width: 8, height: 8, fill: DANGER, "fill-opacity": 0.10 }),
    mk("rect", { width: 3, height: 8, fill: DANGER, "fill-opacity": 0.55 }),
  );
  const defs = mk("defs", {});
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

export function drawZones(map, lang = "fr") {
  const head = `<strong class="zone-tip">⚠ ${tr(lang, "À éviter le soir et la nuit", "Avoid in the evening and at night")}</strong>`;
  const tip = (title, why) => `${head}<br><strong>${title}</strong><br><span class="hint">${why}</span>`;
  const { renderer, fill } = hatchRenderer(map);
  const style = { ...ZONE_STYLE, fillColor: fill, renderer };
  const warns = L.layerGroup();
  const add = (shape, center, html) => {
    shape.addTo(map).bindPopup(html);
    L.marker(center, { icon: warnIcon(), keyboard: false, title: lang === "both" ? "⚠" : "Zone à éviter le soir" }).bindPopup(html).addTo(warns);
  };
  for (const [lat, lng, r, n, where] of CIRCLES) {
    const whereEn = where.replace(/\(autour d(?:e |')/, "(around ");
    add(L.circle([lat, lng], { ...style, radius: r }), [lat, lng], tip(
      tr(lang, esc(where), esc(whereEn)),
      tr(lang, `${n} fusillades à moins de ${r} m (NYPD, ${ZONES_PERIOD}).`, `${n} shootings within ${r} m (NYPD, ${PERIOD_EN}).`),
    ));
  }
  for (const a of AREAS) {
    const shape = L.polygon(a.poly || corridor(a.line), style);
    add(shape, shape.getBounds().getCenter(), tip(
      esc(a.name),
      tr(lang, esc(a.why), "Repeated assaults and robberies (NYPD complaints, 2025-2026)."),
    ));
  }
  // Les triangles « ! » n'apparaissent qu'à partir du zoom 13, pour ne pas
  // couvrir la ville entière quand on regarde tout New York.
  const sync = () => { if (map.getZoom() >= 13) warns.addTo(map); else warns.remove(); };
  map.on("zoomend", sync);
  map.whenReady(sync);
}

/** Légende repliable en bas à gauche de chaque carte. */
export function addLegend(map, { open = false, crowd = true, lang = "fr" } = {}) {
  const ctl = L.control({ position: "bottomleft" });
  ctl.onAdd = () => {
    const box = L.DomUtil.create("details", "map-legend");
    if (open) box.open = true;
    box.innerHTML = `<summary>${tr(lang, "Légende", "Key")}</summary>
      <ul>
        <li><span class="map-legend__danger" aria-hidden="true"><b>!</b></span><span>${tr(lang, "<strong>À éviter le soir</strong> et la nuit", "<strong>Avoid in the evening</strong> and at night")}</span></li>
        ${crowd ? `<li><span class="map-legend__crowd" aria-hidden="true">${CROWD_SVG}</span><span>${tr(lang, "<strong>Très fréquenté</strong>, sans danger", "<strong>Very busy</strong>, not dangerous")}</span></li>` : ""}
      </ul>`;
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.disableScrollPropagation(box);
    return box;
  };
  ctl.addTo(map);
}
