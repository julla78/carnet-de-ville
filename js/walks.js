/* ==========================================================================
   Balades à thème : 30 min, 1 h, 2 h. Départ en métro, étapes dans l'ordre,
   tracé sur la carte, pause sans gluten et lien d'itinéraire piéton.
   ========================================================================== */
import { BOROS, hoodsOf } from "./hoods.js";
import { ref, findPlace } from "./data.js";
import { esc, bullets } from "./util.js";
import { walkMap } from "./map.js";
import { zoneAt } from "./zones.js";
import { openPlan } from "./plan.js";

const state = { dur: "all", theme: "all", zone: "all" };
const sheet = () => document.getElementById("sheet");
const DUR = [["all", "Toutes"], ["30", "30 min"], ["60", "1 h"], ["120", "2 h"]];
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`);

function list() {
  return ref.walks.filter((w) => (state.dur === "all" || String(w.duration) === state.dur) && (state.theme === "all" || w.theme === state.theme) && (state.zone === "all" || hoodsOf(w, "walk").some(([, b]) => b === state.zone)));
}

function chips(key, options) {
  return options.map(([v, l]) => `<button class="chip" data-walk-f="${key}" data-value="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`).join("");
}

export function renderWalks() {
  if (!ref.walks?.length) return "";
  const themes = [...new Set(ref.walks.map((w) => w.theme))].sort((a, b) => a.localeCompare(b, "fr"));
  const items = list();
  return `
    <section class="walks" aria-labelledby="walks-title">
      <h2 class="section-title" id="walks-title">Balades à thème</h2>
      <p class="lede">Un départ en métro, des étapes dans l'ordre, une pause sans gluten. Ou simplement flâner.</p>
      <div class="filter-group"><div class="filter-group__label">Quartier</div><div class="chips">${chips("zone", [["all", "Partout"], ...BOROS.filter((b) => ref.walks.some((w) => hoodsOf(w, "walk").some(([, x]) => x === b))).map((b) => [b, b])])}</div></div>
      <div class="filter-group"><div class="filter-group__label">Durée</div><div class="chips">${chips("dur", DUR)}</div></div>
      <div class="filter-group"><div class="filter-group__label">Thème</div><div class="chips">${chips("theme", [["all", "Tous"], ...themes.map((t) => [t, t])])}</div></div>
      <div class="walk-list">
        ${items.map((w) => `
          <button class="walk-card walk-card--${w.duration}" data-walk="${esc(w.id)}">
            <span class="walk-card__dur">${esc(durLabel(w.duration))}</span>
            <span class="walk-card__body">
              <span class="kicker">${esc(w.theme)} · ${esc(w.area)}</span>
              <span class="walk-card__title">${esc(w.title)}</span>
              <span class="walk-card__meta">${w.stops.length} étapes · ≈ ${w.walkMinutes} min de marche${w.gf && w.cafe && walkPauses(w).cafeIsGf ? " · café sans gluten" : `${w.cafe ? " · café" : ""}${w.gf ? " · pause GF" : ""}`}${w.safety && w.safety.level === "jour" ? " · sûre de jour mais moins le soir" : ""}</span>
              ${w.desc ? `<span class="walk-card__desc">${esc(w.desc)}</span>` : ""}
            </span>
          </button>`).join("") || `<p class="empty">Aucune balade pour cette combinaison.</p>`}
      </div>
    </section>
    <h2 class="section-title">Grandes balades et plages</h2>`;
}

function directionsUrl(w) {
  const pts = w.stops.map((s) => `${s.lat},${s.lng}`);
  const q = new URLSearchParams({ api: "1", origin: pts[0], destination: pts[pts.length - 1], travelmode: "walking" });
  if (pts.length > 2) q.set("waypoints", pts.slice(1, -1).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

/* ---------- Pauses : jamais deux fois le même lieu ----------
   Le café en route, la pause sans gluten et les étapes peuvent désigner le
   même endroit (ex. Bub's Bakery, The Townhouse Cafe) : on ne l'affiche qu'une fois. */
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
const sameName = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 6 && (x.startsWith(y) || y.startsWith(x)))); };

/** Ce qui fait doublon dans une balade : étape = pause GF, étape = café, café = pause GF. */
export function walkPauses(w) {
  const gf = w.gf ? findPlace(w.gf) : null;
  const c = w.cafe || null;
  const isStop = (id, name) => w.stops.findIndex((s) => (id && s.place === id) || sameName(s.name, name));
  const gfStop = gf ? isStop(gf.id, gf.name) : -1;
  const cafeIsGf = !!(gf && c && (c.place === gf.id || sameName(c.name, gf.name)));
  const cafeStop = c && !cafeIsGf ? isStop(c.place, c.name) : -1;
  return { gf, gfStop, cafeIsGf, cafeStop };
}

/** Le café bien noté sur le trajet : une fiche du guide, ou un café relevé sur Google Maps. */
function cafeBlock(w) {
  const c = w.cafe;
  const d = walkPauses(w);
  if (!c || d.cafeIsGf || d.cafeStop >= 0) return "";
  const p = c.place ? findPlace(c.place) : null;
  const name = p ? `<button class="stop__name stop__name--link" data-open="${esc(p.id)}">${esc(c.name)}</button>` : `<span class="stop__name">${esc(c.name)}</span>`;
  const line = [c.address, c.rating].filter(Boolean).join(" · ");
  return `<div class="walk-gf walk-cafe"><span class="kicker">Café en route</span>${name}<span class="stop__note">${esc(line)}</span>${c.note ? `<span class="stop__note">${esc(c.note)}</span>` : ""}</div>`;
}

export function openWalk(id, openPlace) {
  const w = ref.walks.find((x) => x.id === id);
  if (!w) return;
  const { gf, gfStop, cafeIsGf, cafeStop } = walkPauses(w);
  const c = w.cafe;
  /* Badge posé sur l'étape qui sert aussi de pause (au lieu d'un second encadré). */
  const stopBadge = (i) => [i === gfStop ? (cafeIsGf ? "Pause café, sans gluten" : "Pause sans gluten") : "", i === cafeStop ? "Café en route" : ""].filter(Boolean).join(" · ");
  sheet().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">×</button>
      <span class="kicker">${esc(w.theme)} · ${esc(durLabel(w.duration))} · ${esc(w.area)}</span>
      <h2 id="sheet-title">${esc(w.title)}</h2>
      ${w.desc ? `<p class="sheet__desc">${esc(w.desc)}</p>` : ""}
      <div class="walk-start"><b>Départ</b> ${bullets(w.start)}</div>
      ${w.season ? `<div class="walk-season"><b>Au fil des saisons</b> ${bullets(w.season)}</div>` : ""}
      ${w.safety ? `<p class="walk-safety walk-safety--${esc(w.safety.level)}"><b>${w.safety.level === "jour" ? "De jour" : "Le soir"}</b> ${esc(w.safety.text)}</p>` : ""}
      ${walkZoneNote(w)}
      <div class="minimap walkmap" id="walkmap" role="img" aria-label="Carte du parcours : ${w.stops.length} étapes numérotées"></div>
      <ol class="stops">
        ${w.stops.map((s, i) => `
          <li class="stop">
            <span class="stop__n" aria-hidden="true">${i + 1}</span>
            <span class="stop__body">
              ${stopBadge(i) ? `<span class="kicker">${esc(stopBadge(i))}</span>` : ""}
              ${s.place ? `<button class="stop__name stop__name--link" data-open="${esc(s.place)}">${esc(s.name)}</button>` : `<span class="stop__name">${esc(s.name)}</span>`}
              <span class="stop__note">${esc(s.note)}</span>
              ${i === gfStop && w.gfNote ? `<div class="stop__note">${bullets(w.gfNote)}</div>` : ""}
            </span>
          </li>`).join("")}
      </ol>
      ${gf && gfStop >= 0 ? ""
      : gf ? `<div class="walk-gf${cafeIsGf ? " walk-cafe" : ""}"><span class="kicker">${cafeIsGf ? "Pause café, sans gluten" : "Pause sans gluten"}</span>
        <button class="stop__name stop__name--link" data-open="${esc(gf.id)}">${esc(gf.name)}</button>
        <span class="stop__note">${esc([gf.cuisine || gf.placeType, gf.address].filter(Boolean).join(" · "))}${cafeIsGf && c.rating ? ` · ${esc(c.rating)}` : ""}</span>
        ${w.gfNote ? `<div class="stop__note">${bullets(w.gfNote)}</div>` : ""}
        ${cafeIsGf && c.note ? `<span class="stop__note">${esc(c.note)}</span>` : ""}</div>`
      : w.gfNote ? `<div class="walk-gf"><span class="kicker">Pause sans gluten</span><div class="stop__note">${bullets(w.gfNote)}</div></div>` : ""}
      ${cafeBlock(w)}
      <p class="hint">Marche effective ≈ ${w.walkMinutes} min ; le reste du temps est pour regarder. Tracé indicatif : Google Maps donne le chemin exact.</p>
      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-plan-walk>📅 Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(directionsUrl(w))}" target="_blank" rel="noopener noreferrer">Itinéraire à pied dans Google Maps</a>
      </div>
    </div>`;
  sheet().onclick = (e) => {
    if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
    if (e.target.closest("[data-plan-walk]")) return openPlan({ id: w.id, name: `Balade : ${w.title}`, address: String(w.start || "").split("\n")[0], details: `${durLabel(w.duration)} · ${w.area}` }, { minutes: Math.max(60, w.duration), back: () => openWalk(id, openPlace) });
    const o = e.target.closest("[data-open]");
    if (o) openPlace(o.dataset.open);
  };
  if (!sheet().open) sheet().showModal();
  walkMap(document.getElementById("walkmap"), w);
}

/** Gère les clics de la section ; renvoie true si l'événement a été traité. */
export function handleWalkClick(t, rerender, openPlace) {
  if (t.dataset.walkF) { state[t.dataset.walkF] = t.dataset.value; rerender(); return true; }
  if (t.dataset.walk) { openWalk(t.dataset.walk, openPlace); return true; }
  return false;
}

/** Étapes situées dans une zone à éviter le soir et la nuit (js/zones.js). */
function walkZoneNote(w) {
  const hit = w.stops.map((s, i) => (zoneAt(s.lat, s.lng) ? i + 1 : 0)).filter(Boolean);
  if (!hit.length) return "";
  return `<p class="walk-safety walk-safety--jour"><b>Le soir</b> ${hit.length > 1 ? "Les étapes" : "L'étape"} ${hit.join(", ")} ${hit.length > 1 ? "sont" : "est"} dans un secteur à éviter le soir et la nuit (en rouge sur la carte) : faire cette balade de jour.</p>`;
}
