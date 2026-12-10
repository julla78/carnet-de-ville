/* ==========================================================================
   « Faire visiter New York » : rubriques pour les amis de passage, à part des
   rubriques de tous les jours. Programme de dix jours, quartiers, balades
   architecturales et saisons (data/visite.json, construit par tools/build.py).
   ========================================================================== */
import { ref, findPlace } from "./data.js";
import { esc } from "./util.js";

const walk = (id) => (ref.walks || []).find((w) => w.id === id);
const event = (id) => (ref.events || []).find((e) => e.id === id);
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`);

const walkPick = (id) => {
  const w = walk(id);
  return w ? `<button class="pick" data-walk-open="${esc(w.id)}"><span class="pick__name">${esc(w.title)}</span><span class="pick__meta">Balade · ${esc(durLabel(w.duration))} · ${esc(w.area)}</span></button>` : "";
};
const placePick = (id) => {
  const p = findPlace(id);
  return p ? `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(p.placeType || p.category)}${p.crowd ? " · heures creuses" : ""}</span></button>` : "";
};
const eventPick = (id) => {
  const e = event(id);
  return e ? `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">Agenda · ${esc(e.kind)}</span></button>` : "";
};
const picks = (it) => [...(it.walks || []).map(walkPick), ...(it.places || []).map(placePick), ...(it.events || []).map(eventPick)].join("");

function programme(v) {
  return `<ol class="visit-days">${v.programme.map((d) => `
    <li class="visit-card">
      <span class="kicker">Jour ${d.day}</span>
      <h3 class="visit-card__title">${esc(d.title)}</h3>
      <dl class="visit-day">
        <dt>Matin</dt><dd>${esc(d.morning)}</dd>
        <dt>Après-midi</dt><dd>${esc(d.afternoon)}</dd>
        <dt>Soir</dt><dd>${esc(d.evening)}</dd>
      </dl>
      ${d.tip ? `<p class="visit-tip">${esc(d.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du jour</summary>${picks(d)}</details>
    </li>`).join("")}</ol>
    <p class="hint">Le jour 7 tombe idéalement un dimanche (gospel). Pour la saison du séjour, voir « Au fil des saisons ».</p>`;
}

function quartiers(v) {
  const src = (keys) => keys.map((k) => v.sources[k]).filter(Boolean)
    .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(", ");
  let last = "";
  return v.quartiers.map((q) => {
    const head = q.borough !== last ? `<h3 class="visit-borough">${esc(q.borough)}</h3>` : "";
    last = q.borough;
    return `${head}
    <article class="visit-card">
      <h4 class="visit-card__title">${esc(q.name)}</h4>
      <p>${esc(q.why)}</p>
      <ul class="visit-see">${q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      ${q.tip ? `<p class="visit-tip">${esc(q.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses</summary>${picks(q)}</details>
      ${q.src.length ? `<p class="hint">Recommandé par : ${src(q.src)}</p>` : ""}
    </article>`;
  }).join("");
}

function archi(v) {
  return `<p class="lede">${esc(v.archiLede)}</p><div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    <p class="hint">Toutes les balades du guide sont dans la rubrique <a href="#r-balades">Balades</a>.</p>`;
}

function saisons(v) {
  const m = new Date().getMonth() + 1;
  const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
  return order.map((s) => `
    <section class="visit-card">
      <span class="kicker">${s.months.includes(m) ? "En ce moment" : ""}</span>
      <h3 class="visit-card__title">${esc(s.name)}</h3>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </section>`).join("");
}

export function renderVisite(kind) {
  const v = ref.visite;
  if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
  return { programme, quartiers, archi, saisons }[kind]?.(v) || "";
}
