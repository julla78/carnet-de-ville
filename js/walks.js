/* ==========================================================================
   Balades à thème : 30 min, 1 h, 2 h. Départ en métro, étapes dans l'ordre,
   tracé sur la carte, pause sans gluten et lien d'itinéraire piéton.
   ========================================================================== */
import { BOROS, hoodsOf } from "./hoods.js";
import { ref } from "./data.js";
import { esc, bullets } from "./util.js";
import { walkMap, PAUSE_ICON } from "./map.js";
import { isFav, isWish } from "./store.js";
import { zoneAt } from "./zones.js";
import { openPlan } from "./plan.js";

const state = { aud: "habitue", dur: "all", theme: "all", zone: "all" };
/* Deux familles (19 déc. 2026) : authentique pour qui connaît déjà la ville ; incontournables pour une première visite. */
const AUD = {
  habitue: { label: "Le vrai New York", lede: "Pour soi et les amis qui connaissent déjà la ville : rues de quartier, maisons, jardins, peu de touristes." },
  decouverte: { label: "Première fois à NY", lede: "Incontournables pour une première fois à New York : les grands monuments et les décors de films, avec le bon chemin et les bonnes pauses." },
};
const audOf = (w) => (w.audience === "decouverte" ? "decouverte" : "habitue");
const sheet = () => document.getElementById("sheet");
const DUR = [["all", "Toutes"], ["30", "30 min"], ["60", "1 h"], ["120", "2 h"]];
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`);

function list() {
  return ref.walks.filter((w) => audOf(w) === state.aud && (state.dur === "all" || String(w.duration) === state.dur) && (state.theme === "all" || w.theme === state.theme) && (state.zone === "all" || hoodsOf(w, "walk").some(([, b]) => b === state.zone)));
}

function chips(key, options) {
  return options.map(([v, l]) => `<button class="chip" data-walk-f="${key}" data-value="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`).join("");
}

/* ---------- Où voir les plus beaux brownstones ----------
   Seulement des rues contrôlées (tracé à pied depuis le métro, aucune rue à
   moins de 50 m d'une zone à éviter) ; « de jour » = balade sûre de jour mais
   moins le soir. Chaque rue renvoie à la balade qui y passe. */
const BROWNSTONES = [
  ["Manhattan", [
    ["Upper West Side", "West 71st, 74th et 76th Street, entre Central Park West et Columbus ; West 76th jusqu'à Riverside Drive", "w27"],
    ["West Village", "Bank Street et Perry Street entre Greenwich Avenue et Hudson Street ; St. Luke's Place, une rangée intacte des années 1850", "w12"],
    ["Chelsea", "Cushman Row, West 20th Street entre 9th et 10th Avenue, face au séminaire", "w33"],
    ["Gramercy", "« Block Beautiful », East 19th Street entre Irving Place et 3rd Avenue", "w20"],
    ["Upper East Side", "East 69th, 73rd et 78th Street, entre Madison et Lexington : maisons de ville et anciennes remises à calèches", "w30"],
    ["Harlem (de jour)", "Mount Morris Park West et West 122nd Street, entre Lenox et le parc", "w21"],
  ]],
  ["Brooklyn", [
    ["Brooklyn Heights", "Willow Street (entre Pierrepont et Middagh), Pierrepont et Remsen Street entre Hicks et Clinton", "w47"],
    ["Cobble Hill", "Strong Place et Tompkins Place, entre Kane et Degraw Street", "w45"],
    ["Carroll Gardens", "Carroll Street et President Street entre Henry et Smith Street, avec leurs jardins de devant", "w46"],
    ["Park Slope", "Montgomery Place et Carroll Street entre 8th Avenue et Prospect Park West", "w13"],
    ["Park Slope nord", "Polhemus Place et Fiske Place, deux ruelles cachées", "w70"],
    ["Fort Greene et Clinton Hill", "South Portland Avenue et South Oxford Street entre DeKalb et Lafayette ; Clinton Avenue entre Myrtle et Lafayette, les hôtels particuliers", "w48"],
    ["Prospect Heights", "Park Place et Sterling Place entre Vanderbilt et Underhill Avenue", "w80"],
    ["Bed-Stuy (de jour)", "Hancock Street, MacDonough Street et Decatur Street, entre Tompkins et Stuyvesant Avenue", "w52"],
    ["Prospect Lefferts Gardens", "Midwood Street et Rutland Road entre Bedford et Rogers Avenue", "w50"],
  ]],
];

function brownstonesBox() {
  const ids = new Set(ref.walks.map((w) => w.id));
  return `
      <details class="walk-brown">
        <summary><b>Où voir les plus beaux brownstones</b> <span>Manhattan et Brooklyn, rue par rue</span></summary>
        <p class="walk-brown__lede">Les rangées de maisons de grès les mieux conservées, dans des rues contrôlées depuis le métro. Touchez une rue pour ouvrir la balade qui y passe.</p>
        ${BROWNSTONES.map(([boro, rows]) => `
        <h3 class="walk-brown__boro">${esc(boro)}</h3>
        <ul class="walk-brown__list">${rows.map(([hood, streets, wid]) => `
          <li>${ids.has(wid) ? `<button class="walk-brown__go" data-walk="${esc(wid)}">` : "<span>"}<b>${esc(hood)}</b> ${esc(streets)}${ids.has(wid) ? " ›</button>" : "</span>"}</li>`).join("")}
        </ul>`).join("")}
      </details>`;
}

export function renderWalks() {
  if (!ref.walks?.length) return "";
  const fam = ref.walks.filter((w) => audOf(w) === state.aud);
  const themes = [...new Set(fam.map((w) => w.theme))].sort((a, b) => a.localeCompare(b, "fr"));
  const items = list();
  return `
    <section class="walks" aria-labelledby="walks-title">
      <h2 class="section-title" id="walks-title">Balades à thème</h2>
      <p class="lede">Un départ en métro, un tracé rue par rue, des étapes dans l'ordre et des pauses choisies selon l'heure : café, déjeuner, goûter ou verre du soir.</p>
      <div class="partbar walk-aud" role="group" aria-label="Pour qui ?">${Object.entries(AUD).map(([k, a]) => `<button class="partbar__btn walk-aud__btn" data-walk-f="aud" data-value="${k}" aria-pressed="${state.aud === k}">${esc(a.label)} <b>${ref.walks.filter((w) => audOf(w) === k).length}</b></button>`).join("")}</div>
      <p class="walk-aud__lede">${esc(AUD[state.aud].lede)}</p>
      ${brownstonesBox()}
      <div class="filter-group"><div class="filter-group__label">Quartier</div><div class="chips">${chips("zone", [["all", "Partout"], ...BOROS.filter((b) => fam.some((w) => hoodsOf(w, "walk").some(([, x]) => x === b))).map((b) => [b, b])])}</div></div>
      <div class="filter-group"><div class="filter-group__label">Durée</div><div class="chips">${chips("dur", DUR)}</div></div>
      <div class="filter-group"><div class="filter-group__label">Thème</div><div class="chips">${chips("theme", [["all", "Tous"], ...themes.map((t) => [t, t])])}</div></div>
      <div class="walk-list">
        ${items.map((w) => `
          <button class="walk-card walk-card--${w.duration}" data-walk="${esc(w.id)}">
            <span class="walk-card__dur">${esc(durLabel(w.duration))}</span>
            <span class="walk-card__body">
              <span class="kicker">${esc(w.theme)} · ${esc(w.area)}</span>
              <span class="walk-card__title">${esc(w.title)}</span>
              <span class="walk-card__meta">${w.stops.length} étapes · ≈ ${w.walkMinutes} min de marche${pauseSummary(w)}${w.safety && w.safety.level === "jour" ? " · sûre de jour mais moins le soir" : ""}</span>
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

/* ---------- Pauses : une adresse par moment de la journée ----------
   Choisies par tools/walks.py (tools/walks_pauses.json) : jamais deux fois la
   même adresse, ni dans une balade ni d'une balade à l'autre. */
const MOMENT = { matin: "Le matin, un café", midi: "À midi, déjeuner ou brunch", gouter: "L'après-midi, un goûter", soir: "Le soir, un verre ou un dîner" };
const MOMENT_SHORT = { matin: "café", midi: "déjeuner", gouter: "goûter", soir: "verre du soir" };
const GF_TAG = { "100": "100 % sans gluten", options: "options sans gluten" };

/** « · pauses : café, déjeuner, goûter » sur la carte de la balade. */
function pauseSummary(w) {
  const m = [...new Set((w.pauses || []).map((p) => MOMENT_SHORT[p.moment]).filter(Boolean))];
  return m.length ? ` · pauses : ${m.join(", ")}` : "";
}

/** Une pause, glissée dans la liste des étapes là où le tracé passe devant. */
function pauseItem(p) {
  const name = p.place ? `<button class="stop__name stop__name--link" data-open="${esc(p.place)}">${esc(p.name)}</button>` : `<span class="stop__name">${esc(p.name)}</span>`;
  const tags = [p.place && isFav(p.place) ? `<span class="pause-tag pause-tag--fav">♥ dans mes favoris</span>` : p.place && isWish(p.place) ? `<span class="pause-tag pause-tag--wish">♡ dans mes envies</span>` : "", GF_TAG[p.gf] ? `<span class="pause-tag">${esc(GF_TAG[p.gf])}</span>` : ""].join("");
  const line = [p.address, p.rating, p.detour ? `à ${p.detour} min du tracé` : ""].filter(Boolean).join(" · ");
  return `
          <li class="stop stop--pause">
            <span class="stop__ico" aria-hidden="true">${PAUSE_ICON[p.moment] || "☕"}</span>
            <span class="stop__body">
              <span class="kicker">${esc(MOMENT[p.moment] || "Pause")}</span>
              <span>${name}${tags}</span>
              ${line ? `<span class="stop__note">${esc(line)}</span>` : ""}
              ${p.note ? `<span class="stop__note">${esc(p.note)}</span>` : ""}
            </span>
          </li>`;
}

export function openWalk(id, openPlace) {
  const w = ref.walks.find((x) => x.id === id);
  if (!w) return;
  sheet().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">×</button>
      <span class="kicker">${esc(AUD[audOf(w)].label)} · ${esc(w.theme)} · ${esc(durLabel(w.duration))} · ${esc(w.area)}</span>
      <h2 id="sheet-title">${esc(w.title)}</h2>
      ${w.desc ? `<p class="sheet__desc">${esc(w.desc)}</p>` : ""}
      <div class="walk-start"><b>Départ</b> ${bullets(w.start)}</div>
      ${w.season ? `<div class="walk-season"><b>Au fil des saisons</b> ${bullets(w.season)}</div>` : ""}
      ${w.safety ? `<p class="walk-safety walk-safety--${esc(w.safety.level)}"><b>${w.safety.level === "jour" ? "De jour" : "Le soir"}</b> ${esc(w.safety.text)}</p>` : ""}
      ${walkZoneNote(w)}
      <div class="minimap walkmap" id="walkmap" role="img" aria-label="Carte du parcours : tracé conseillé, ${w.stops.length} étapes numérotées et ${(w.pauses || []).length} pauses"></div>
      <p class="walk-key"><span><i></i>tracé conseillé</span>${w.approach ? `<span><i class="metro"></i>depuis le métro ${esc(w.approach.station)}</span>` : ""}<span>☕ 🍽 🍰 🍷 pauses selon l'heure</span></p>
      <ol class="stops">
        ${(w.pauses || []).filter((p) => !p.after).map(pauseItem).join("")}
        ${w.stops.map((s, i) => `
          <li class="stop">
            <span class="stop__n" aria-hidden="true">${i + 1}</span>
            <span class="stop__body">
              ${s.place ? `<button class="stop__name stop__name--link" data-open="${esc(s.place)}">${esc(s.name)}</button>` : `<span class="stop__name">${esc(s.name)}</span>`}
              <span class="stop__note">${esc(s.note)}</span>
            </span>
          </li>${(w.pauses || []).filter((p) => p.after === i + 1).map(pauseItem).join("")}`).join("")}
      </ol>
      ${goodiesBlock(w)}
      <p class="hint">Marche effective ≈ ${w.walkMinutes} min ; le reste du temps est pour regarder. Le tracé suit les rues et contourne les secteurs à éviter ; Google Maps peut proposer un autre chemin : suivez plutôt le tracé rose.</p>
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

/** Bons plans en chemin (v2.64) : restos, cafés et bars du guide à deux pas du tracé,
    rangés par étape la plus proche ; chaque nom ouvre sa fiche. */
function goodiesBlock(w) {
  const g = (w.goodies || []).map((x) => ({ ...x, p: ref.places.find((p) => p.id === x.place) })).filter((x) => x.p);
  if (!g.length) return "";
  return `
      <section class="walk-goodies">
        <h3 class="walk-goodies__title">Bons plans en chemin</h3>
        <p class="hint">En plus des pauses : les adresses du guide à deux pas du tracé.</p>
        <ul class="walk-goodies__list">${g.map((x) => `
          <li><button class="stop__name stop__name--link" data-open="${esc(x.place)}">${esc(x.name)}</button>${isFav(x.place) ? `<span class="pause-tag pause-tag--fav">♥ dans mes favoris</span>` : ""}${GF_TAG[x.p.gf] ? `<span class="pause-tag">${esc(GF_TAG[x.p.gf])}</span>` : ""}
            <span class="stop__note">Près de l'étape ${x.near}, à ${Math.max(1, Math.round(x.d / 80))} min du tracé${x.p.placeType ? ` · ${esc(x.p.placeType)}` : ""}${x.p.about ? ` · ${esc(x.p.about)}` : ""}</span></li>`).join("")}
        </ul>
      </section>`;
}

/** Gère les clics de la section ; renvoie true si l'événement a été traité. */
export function handleWalkClick(t, rerender, openPlace) {
  if (t.dataset.walkF) { state[t.dataset.walkF] = t.dataset.value; if (t.dataset.walkF === "aud") { state.theme = "all"; state.zone = "all"; } rerender(); return true; }
  if (t.dataset.walk) { openWalk(t.dataset.walk, openPlace); return true; }
  return false;
}

/** Étapes situées dans une zone à éviter le soir et la nuit (js/zones.js). */
function walkZoneNote(w) {
  const hit = w.stops.map((s, i) => (zoneAt(s.lat, s.lng) ? i + 1 : 0)).filter(Boolean);
  if (!hit.length) return "";
  return `<p class="walk-safety walk-safety--jour"><b>Le soir</b> ${hit.length > 1 ? "Les étapes" : "L'étape"} ${hit.join(", ")} ${hit.length > 1 ? "sont" : "est"} dans un secteur à éviter le soir et la nuit (en rouge sur la carte) : faire cette balade de jour.</p>`;
}
