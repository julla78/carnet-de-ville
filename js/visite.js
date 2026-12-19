/* ==========================================================================
   « Faire visiter New York » : rubriques pour les amis de passage, à part des
   rubriques de tous les jours. Programme de dix jours, quartiers, balades
   architecturales et saisons (data/visite.json, construit par tools/build.py).
   ========================================================================== */
import { ref, findPlace } from "./data.js";
import { esc, shareText } from "./util.js";
import { openFriends } from "./envies.js";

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

/* Guide pratique à envoyer aux amis (guide.html, construit par tools/guide.py). */
const GUIDE_URL = () => new URL("guide.html", location.href).href;
const guideBox = () => `
    <div class="visit-card visit-guide">
      <h3 class="visit-card__title">Le guide à envoyer aux amis</h3>
      <p>Une page en français et en anglais, à ouvrir sur n'importe quel téléphone, sans rien installer :</p>
      <ul>
        <li>chaque jour, les étapes dans l'ordre avec une heure conseillée ;</li>
        <li>pour chaque lieu : adresse, horaires, prix, réservation, heures à éviter ;</li>
        <li>un bouton « Itinéraire » vers Google Maps et une carte par jour ;</li>
        <li>en tête, tout ce qu'il faut réserver avant de partir.</li>
      </ul>
      <div class="btn-row">
        <button class="btn btn--primary btn--small" data-guide-share>Envoyer le guide</button>
        <a class="btn btn--ghost btn--small" href="guide.html" target="_blank" rel="noopener">Ouvrir le guide</a>
      </div>
    </div>`;
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-guide-share]")) return;
  shareText({ title: "New York en 10 jours · New York in 10 days", text: "Le guide pratique pour votre séjour (français / English) :", url: GUIDE_URL() });
});

function programme(v) {
  return `${guideBox()}<ol class="visit-days">${v.programme.map((d) => `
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
    <p class="hint">Le jour 7 tombe idéalement un dimanche (gospel).</p>
    <h3 class="section-title visit-sub" id="selon-saison">Selon la saison du séjour</h3>
    ${saisons(v)}
    ${forFriends()}`;
}

/* v2.52 : ex-rubrique « À conseiller aux amis » + la sélection à partager (ex-raccourci de l'accueil). */
function forFriends() {
  const list = ref.places.filter((p) => (p.tags || []).includes("Pour les amis"));
  return `
    <h3 class="section-title visit-sub">Bons plans pour eux</h3>
    <div class="visit-card">
      <p>Les bons plans qui ne vous concernent pas (cartes jeunes des théâtres, avec une limite d'âge) et les tables où le sans gluten est impossible.</p>
      <div class="visit-list">${list.map((p) => placePick(p.id)).join("")}</div>
      <p>Composez aussi votre propre sélection : sur une fiche, « ☆ Pour les amis de passage », puis partagez-la.</p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-friends-open>Ma sélection à partager</button>
        <a class="btn btn--ghost btn--small" href="#r-balades">Balades : Le vrai NY et Première visite</a></div>
    </div>`;
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-friends-open]")) openFriends(); });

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
  return `<h3 class="section-title visit-sub" id="balades-a-faire">Les balades à faire avec eux</h3>
    <p class="lede">${esc(v.archiLede)}</p><div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    <p class="hint">Toutes les balades, y compris « Le vrai New York » (rues de quartier, peu de touristes), sont dans la rubrique <a href="#r-balades">Balades</a>.</p>`;
}

function saisons(v) {
  // v2.52 : la saison en cours est ouverte, les trois autres repliées (la page du programme reste courte).
  const m = new Date().getMonth() + 1;
  const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
  return order.map((s) => `
    <details class="visit-card visit-season-card" ${s.months.includes(m) ? "open" : ""}>
      <summary><span class="visit-card__title">${esc(s.name)}</span>${s.months.includes(m) ? ` <span class="kicker">En ce moment</span>` : ""}</summary>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </details>`).join("");
}

export function renderVisite(kind) {
  const v = ref.visite;
  if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
  // v2.52 : les quartiers sont suivis des balades architecturales (rubriques fusionnées).
  if (kind === "quartiers") return quartiers(v) + archi(v);
  return { programme, quartiers, archi, saisons }[kind]?.(v) || "";
}
