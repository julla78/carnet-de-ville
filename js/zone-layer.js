/* ==========================================================================
   Zones à éviter le soir et la nuit (données : js/zones.js), communes à
   l'appli (js/map.js).
   Deux codes visuels qui ne se ressemblent jamais :
   - DANGER (le soir et la nuit) : hachures rouges en diagonale, contour
     rouge plein. Les zones suivent les rues et les blocs touchés
     (js/zones.js), pas un cercle. Seul usage du rouge hachuré.
   - DANGER À TOUTE HEURE (v2.72.0, ALWAYS) : contour rouge épais et rond
     rouge « ! », réservé à ce seul cas (visible à tous les zooms).
   - FOULE (sans danger) : aplat jaune uni, contour jaune foncé en
     pointillé (js/crowds.js), et badge jaune sur le pin des lieux concernés.
   Textes : lang "fr" (appli) ou "both" (guide : <span lang> FR et EN,
   la page masque la langue non choisie).
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { ZONES, AREAS, ALWAYS, ZONES_PERIOD } from "./zones.js";
import { CROWDS } from "./crowds.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tr = (lang, fr, en) => (lang === "both" ? `<span lang="fr">${fr}</span><span lang="en">${en}</span>` : fr);
const PERIOD_EN = "Jan 2025 to Sept 2026";

// Badge « lieu très fréquenté » sur les pins : trois barres montantes (comme
// une courbe d'affluence), blanches sur violet. Ni jaune (zones), ni rouge
// (danger), ni silhouette qui ressemblerait à un visage.
export const CROWD_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="11" width="3.4" height="6" rx="1" fill="#fff"/><rect x="8.3" y="7" width="3.4" height="10" rx="1" fill="#fff"/><rect x="13.6" y="3" width="3.4" height="14" rx="1" fill="#fff"/></svg>';
const CROWD = "#F5C518", CROWD_EDGE = "#9A6B00";
const CROWD_STYLE = { color: CROWD_EDGE, weight: 2, dashArray: "5 4", opacity: 0.95, fillColor: CROWD, fillOpacity: 0.38, interactive: true };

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

const warnIcon = () => L.divIcon({ className: "zone-warn", html: "<span>!</span>", iconSize: [24, 24], iconAnchor: [12, 12] });

/** Zones très fréquentées, en jaune, sous les zones dangereuses. */
function drawCrowds(map, lang) {
  const pane = map.getPane("crowdPane") || map.createPane("crowdPane");
  pane.style.zIndex = 390; // sous les zones à éviter (overlayPane, 400) et les pins
  for (const c of CROWDS) {
    L.polygon(c.ring, { ...CROWD_STYLE, pane }).addTo(map).bindPopup(
      `<strong class="crowd-tip">${tr(lang, "Zone très fréquentée, sans danger", "Very busy area, not dangerous")}</strong><br><strong>${tr(lang, esc(c.name), esc(c.nameEn))}</strong><br><span class="hint">${tr(lang, esc(c.when), esc(c.whenEn))}</span>`,
    );
  }
}

export function drawZones(map, lang = "fr") {
  drawCrowds(map, lang);
  const head = `<strong class="zone-tip">⚠ ${tr(lang, "À éviter le soir et la nuit", "Avoid in the evening and at night")}</strong>`;
  const tip = (title, why) => `${head}<br><strong>${title}</strong><br><span class="hint">${why}</span>`;
  const { renderer, fill } = hatchRenderer(map);
  const style = { ...ZONE_STYLE, fillColor: fill, renderer };
  const add = (shape, center, html) => { shape.addTo(map).bindPopup(html); };
  for (const z of ZONES) {
    const whereEn = z.where.replace(/\(autour d(?:e |')/, "(around ");
    const shape = L.polygon(z.rings, style);
    add(shape, z.c, tip(
      tr(lang, esc(z.where), esc(whereEn)),
      tr(lang, `${z.n} fusillades dans ce secteur (NYPD, ${ZONES_PERIOD}).`, `${z.n} shootings in this area (NYPD, ${PERIOD_EN}).`),
    ));
  }
  for (const a of AREAS) {
    const shape = L.polygon(a.poly || corridor(a.line), style);
    add(shape, shape.getBounds().getCenter(), tip(
      esc(a.name),
      tr(lang, esc(a.why), "Repeated assaults and robberies (NYPD complaints, 2025-2026)."),
    ));
  }
  // À éviter à toute heure : dessinés après (au-dessus), contour épais et « ! ».
  const always = `<strong class="zone-tip">! ${tr(lang, "À éviter à toute heure, même de jour", "Avoid at any time, even in daytime")}</strong>`;
  for (const z of ALWAYS) {
    const whereEn = z.where.replace(/\(autour d(?:e |')/, "(around ");
    const html = `${always}<br><strong>${tr(lang, esc(z.where), esc(whereEn))}</strong><br><span class="hint">${tr(lang,
      `${z.n} fusillades en pleine journée (9 h-19 h) dans ce secteur (NYPD, ${ZONES_PERIOD}).`,
      `${z.n} daytime shootings (9am-7pm) in this area (NYPD, ${PERIOD_EN}).`)}</span>`;
    L.polygon(z.rings, { ...style, weight: 3.5, opacity: 1 }).addTo(map).bindPopup(html);
    L.marker(z.c, { icon: warnIcon(), keyboard: false, title: lang === "both" ? "!" : "À éviter à toute heure" }).bindPopup(html).addTo(map);
  }
}

/** Contenu de la légende (aussi repris tel quel dans la FAQ, js/help.js). */
export const legendHTML = (lang = "fr") => `<span class="map-legend__item"><span class="map-legend__danger" aria-hidden="true"></span><span>${tr(lang, "<strong>À éviter</strong> le soir et la nuit", "<strong>Avoid</strong> in the evening and at night")}</span></span>
    <span class="map-legend__item"><span class="map-legend__always" aria-hidden="true"><b>!</b></span><span>${tr(lang, "<strong>À éviter à toute heure</strong>, même de jour", "<strong>Avoid at any time</strong>, even in daytime")}</span></span>
    <span class="map-legend__item"><span class="map-legend__crowd" aria-hidden="true"></span><span>${tr(lang, "<strong>Zone très fréquentée</strong>, sans danger", "<strong>Very busy</strong>, safe")}</span></span>
    ${lang === "fr" ? `<span class="map-legend__item"><span class="map-legend__badge" aria-hidden="true">${CROWD_SVG}</span><span><strong>Lieu très fréquenté</strong> (sur le pin)</span></span>
    <span class="map-legend__item"><span class="map-legend__heart" aria-hidden="true"><svg viewBox="0 0 32 30" width="22" height="20"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="#FFFFFF" stroke="#1D5FB4" stroke-width="3.4" stroke-linejoin="round"/></svg></span><span><strong>Envie</strong> : cœur bleu vide</span></span>
    <span class="map-legend__item"><span class="map-legend__heart" aria-hidden="true"><svg viewBox="0 0 32 30" width="22" height="20"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="#B3135F" stroke="#1E1A1D" stroke-width="2.2" stroke-linejoin="round"/></svg></span><span><strong>Favori</strong> : cœur rouge plein</span></span>` : ""}`;

/** Légende SOUS la carte (hors de la carte, pour ne rien cacher), toujours visible.
    Un élément par ligne, pastille à gauche : jamais de retour à la ligne au milieu
    d'un élément sur iPhone étroit (styles : fin de css/styles.css, « Cartes v2.42 »). */
export function addLegend(map, { lang = "fr" } = {}) {
  const el = map.getContainer();
  const prev = el.nextElementSibling;
  if (prev && prev.classList.contains("map-legend")) prev.remove(); // carte redessinée
  const box = document.createElement("div");
  box.className = "map-legend";
  box.innerHTML = legendHTML(lang);
  el.insertAdjacentElement("afterend", box);
  map.on("unload", () => box.remove());
  addFullscreen(map, box, lang);
}

/** Bouton « Agrandir » en haut à droite : la carte passe en plein écran
    (légende collée en bas), « Réduire » ou la touche Échap la remet en place. */
function addFullscreen(map, legend, lang) {
  const el = map.getContainer();
  const ctl = L.control({ position: "topright" });
  ctl.onAdd = () => {
    const btn = L.DomUtil.create("button", "map-full-btn");
    btn.type = "button";
    const label = (full) => {
      btn.innerHTML = full ? `✕ ${tr(lang, "Réduire", "Close")}` : `⤢ ${tr(lang, "Agrandir", "Full screen")}`;
      btn.setAttribute("aria-label", full ? "Réduire la carte" : "Agrandir la carte en plein écran");
    };
    label(false);
    const set = (full) => {
      el.classList.toggle("map-full", full);
      legend.classList.toggle("map-legend--full", full);
      // La carte s'arrête pile au-dessus de la légende, quelle que soit sa hauteur
      // (deux ou trois lignes selon la carte et la largeur de l'écran).
      if (full) el.style.setProperty("--legend-h", `${legend.offsetHeight}px`);
      else el.style.removeProperty("--legend-h");
      document.documentElement.classList.toggle("has-map-full", full);
      label(full);
      /* v2.67.1 : en plein écran, la carte se déplace au doigt et se zoome, même là où la petite
         carte est figée sur mobile (pour ne pas bloquer le défilement de la page). */
      if (full) { map._dragWas = map.dragging.enabled(); map.dragging.enable(); map.touchZoom.enable(); map.scrollWheelZoom.enable(); }
      else { if (!map._dragWas) map.dragging.disable(); map.scrollWheelZoom.disable(); }
      setTimeout(() => { map.invalidateSize(); map.fire("fullchange", { full }); }, 60);
    };
    const onKey = (e) => { if (e.key === "Escape" && el.classList.contains("map-full")) { e.preventDefault(); set(false); } };
    document.addEventListener("keydown", onKey);
    map.on("unload", () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("has-map-full"); });
    L.DomEvent.on(btn, "click", (e) => { L.DomEvent.stop(e); set(!el.classList.contains("map-full")); });
    L.DomEvent.disableClickPropagation(btn);
    return btn;
  };
  ctl.addTo(map);
}
