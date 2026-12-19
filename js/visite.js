/* ==========================================================================
   « Faire visiter New York » : rubriques pour les amis de passage, à part des
   rubriques de tous les jours. Programme clé en main (3, 5, 7 ou 10 jours), quartiers, balades
   architecturales et saisons (data/visite.json, construit par tools/build.py).
   ========================================================================== */
import { ref, findPlace } from "./data.js";
import { esc, shareText } from "./util.js";
import { openFriends } from "./envies.js";
import { renderPartbar } from "./partbar.js";

const walk = (id) => (ref.walks || []).find((w) => w.id === id);
const event = (id) => (ref.events || []).find((e) => e.id === id);
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`);

/* Arrondissement d'une balade, déduit de son quartier (pour le filtre « Où ? » de Quartiers & balades). */
const BK = ["Brooklyn", "Dumbo", "Williamsburg", "Coney Island", "Ditmas", "Park Slope", "Bushwick", "Greenpoint"];
const boroughOf = (w) => (BK.some((b) => (w.area || "").includes(b)) ? "Brooklyn" : /Roosevelt|Governors|Staten/.test(w.area || "") ? "Îles" : /Bronx/.test(w.area || "") ? "Bronx" : /Queens|Astoria|Flushing/.test(w.area || "") ? "Queens" : "Manhattan");
const walkPick = (id) => {
  const w = walk(id);
  return w ? `<button class="pick" data-walk-open="${esc(w.id)}" data-vf-kind="balade" data-vf-borough="${esc(boroughOf(w))}" data-vf-dur="${w.duration > 60 ? "long" : "court"}"><span class="pick__name">${esc(w.title)}</span><span class="pick__meta"><span class="vtype vtype--balade">Balade</span> ${esc(durLabel(w.duration))} · ${esc(w.area)}${w.theme ? ` · ${esc(w.theme)}` : ""}</span></button>` : "";
};
const placePick = (id) => {
  const p = findPlace(id);
  return p ? `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta"><span class="vtype">${esc(p.placeType || p.category)}</span>${p.crowd ? " heures creuses indiquées" : ""}</span></button>` : "";
};
const eventPick = (id) => {
  const e = event(id);
  return e ? `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta"><span class="vtype vtype--event">Événement</span> ${esc(e.kind)}</span></button>` : "";
};
const picks = (it) => [...(it.walks || []).map(walkPick), ...(it.places || []).map(placePick), ...(it.events || []).map(eventPick)].join("");

/* Guide pratique à envoyer aux amis (guide.html, construit par tools/guide.py). */
const GUIDE_URL = () => new URL("guide.html", location.href).href;
const guideBox = () => `
    <div class="visit-card visit-guide">
      <h3 class="visit-card__title">Le guide à envoyer aux amis</h3>
      <p>Une page en français, à ouvrir sur n'importe quel téléphone, sans rien installer :</p>
      <ul>
        <li>chaque jour, les étapes dans l'ordre avec une heure conseillée ;</li>
        <li>pour chaque lieu : adresse, horaires, prix, réservation, heures à éviter ;</li>
        <li>un bouton « Itinéraire » vers Google Maps et une carte par jour ;</li>
        <li>en tête, tout ce qu'il faut réserver avant de partir.</li>
      </ul>
      <div class="btn-row">
        <button class="btn btn--primary btn--small" data-guide-share>Envoyer le guide</button>
        <a class="btn btn--ghost btn--small" href="guide.html" target="_blank" rel="noopener" data-guide-open>Ouvrir le guide</a>
      </div>
    </div>`;
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-guide-share]")) return;
  const u = new URL(GUIDE_URL()); u.searchParams.set("jours", FORM);
  shareText({ title: `Programme clé en main : New York en ${FORM} jours`, text: "Le guide pratique pour votre séjour :", url: u.href });
});

/* Programme clé en main (19 déc. 2026) : quatre boutons 3, 5, 7, 10 jours ; chaque durée a son propre programme
   (journées recomposées pour 3 et 5 jours). Le 5e bouton ouvre le guide en mode « ma liste d'envies ». */
let FORM = "10";
function dayCard(d, n) {
  return `
    <li class="visit-card">
      <span class="kicker">Programme · jour ${n}</span>
      <h3 class="visit-card__title">${esc(d.title)}</h3>
      <dl class="visit-day">
        <dt>Matin</dt><dd>${esc(d.morning)}</dd>
        <dt>Après-midi</dt><dd>${esc(d.afternoon)}</dd>
        <dt>Soir</dt><dd>${esc(d.evening)}</dd>
      </dl>
      ${d.tip ? `<p class="visit-tip">${esc(d.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du jour</summary>${picks(d)}</details>
    </li>`;
}
function formDays(v) {
  const f = (v.formulas || {})[FORM];
  const byNum = Object.fromEntries(v.programme.map((d) => [d.day, d]));
  const list = f ? f.days.map((d) => (typeof d === "number" ? byNum[d] : d)) : v.programme;
  return `${f ? `<p class="lede visit-form-lede">${esc(f.lede)}</p>` : ""}<ol class="visit-days">${list.map((d, i) => dayCard(d, i + 1)).join("")}</ol>
    ${list.some((d) => /Harlem/.test(d.title)) ? `<p class="hint">Le jour de Harlem tombe idéalement un dimanche (gospel).</p>` : ""}`;
}
function formBar(v) {
  const keys = Object.keys(v.formulas || {});
  if (!keys.length) return "";
  return `<div class="chips visit-forms" role="group" aria-label="Durée du séjour">${keys.map((k) =>
    `<button class="chip" data-vform="${esc(k)}" aria-pressed="${FORM === k}">${esc(v.formulas[k].label)}</button>`).join("")}
    <a class="chip" href="guide.html?jours=envies" target="_blank" rel="noopener">Programme personnalisé : ma liste d'envies</a></div>`;
}
function programme(v) {
  return `${renderPartbar([["part-programme", "Le programme, jour par jour"], ["selon-saison", "Selon la saison"], ["part-amis", "Bons plans pour eux"]], "Parties de la page")}<div id="part-programme">${formBar(v)}${guideBox()}</div><div id="visit-form-days">${formDays(v)}</div>
    <h3 class="section-title visit-sub" id="selon-saison">Selon la saison du séjour</h3>
    ${saisons(v)}
    ${forFriends()}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-vform]"); if (!b) return;
  FORM = b.dataset.vform;
  document.querySelectorAll("[data-vform]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  const box = document.getElementById("visit-form-days");
  if (box) box.innerHTML = formDays(ref.visite);
});

/* v2.52 : ex-rubrique « À conseiller aux amis » + la sélection à partager (ex-raccourci de l'accueil). */
function forFriends() {
  const list = ref.places.filter((p) => (p.tags || []).includes("Pour les amis"));
  return `
    <h3 class="section-title visit-sub" id="part-amis">Bons plans pour eux</h3>
    <div class="visit-card">
      <p>Les bons plans qui ne vous concernent pas (cartes jeunes des théâtres, avec une limite d'âge) et les tables où le sans gluten est impossible.</p>
      <div class="visit-list">${list.map((p) => placePick(p.id)).join("")}</div>
      <p>Composez aussi votre propre sélection : sur une fiche, « ☆ Pour les amis de passage », puis partagez-la.</p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-friends-open>Ma sélection à partager</button>
        <a class="btn btn--ghost btn--small" href="#r-balades">Balades : Le vrai NY et Première fois à NY</a></div>
    </div>`;
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-friends-open]")) openFriends(); });

/* v2.52 (Julie : « aucun filtre, on ne sait pas ce que c'est ») : chaque carte dit son type,
   et une barre de filtres Quoi / Où / Durée trie les quartiers et les balades. */
const VF = { kind: "all", borough: "all", dur: "all" };
function vfBar(v) {
  const boroughs = [...new Set(v.quartiers.map((q) => q.borough))];
  const row = (key, label, opts) => `<div class="vf__row"><span class="vf__label">${label}</span><div class="chips">${opts.map(([val, l]) =>
    `<button class="chip" data-vf="${key}" data-val="${esc(val)}" aria-pressed="${VF[key] === val}">${esc(l)}</button>`).join("")}</div></div>`;
  return `<div class="vf" aria-label="Filtrer les quartiers et les balades">
    ${row("kind", "Quoi ?", [["all", "Tout"], ["quartier", "Quartiers"], ["balade", "Balades"]])}
    ${row("borough", "Où ?", [["all", "Partout"], ...boroughs.map((b) => [b, b])])}
    ${row("dur", "Durée", [["all", "Toutes"], ["court", "1 h ou moins"], ["long", "2 h"]])}
    <p class="hint vf__count" aria-live="polite"></p>
  </div>`;
}
function applyVf(root) {
  let nq = 0, nb = 0;
  root.querySelectorAll("[data-vf-kind]").forEach((el) => {
    const k = el.dataset.vfKind;
    const ok = (VF.kind === "all" || VF.kind === k) && (VF.borough === "all" || el.dataset.vfBorough === VF.borough) &&
      (VF.dur === "all" || k !== "balade" || el.dataset.vfDur === VF.dur) && !(VF.dur !== "all" && k === "quartier");
    el.hidden = !ok;
    if (ok) (k === "quartier" ? nq++ : nb++);
  });
  root.querySelectorAll("[data-vf-head]").forEach((h) => { h.hidden = !root.querySelector(`[data-vf-kind="quartier"][data-vf-borough="${h.dataset.vfHead}"]:not([hidden])`); });
  const bh = root.querySelector("#balades-a-faire"); if (bh) bh.hidden = !nb;
  const c = root.querySelector(".vf__count"); if (c) c.textContent = `${nq} quartier${nq > 1 ? "s" : ""} · ${nb} balade${nb > 1 ? "s" : ""}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-vf]"); if (!b) return;
  VF[b.dataset.vf] = b.dataset.val;
  b.parentElement.querySelectorAll("[data-vf]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  applyVf(document.getElementById("main"));
});

function quartiers(v) {
  const src = (keys) => keys.map((k) => v.sources[k]).filter(Boolean)
    .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(", ");
  let last = "";
  return renderPartbar([["part-quartiers", "Quartiers"], ["balades-a-faire", "Balades à faire avec eux"]], "Parties de la page") + vfBar(v) + `<span id="part-quartiers"></span>` + v.quartiers.map((q) => {
    const head = q.borough !== last ? `<h3 class="visit-borough" data-vf-head="${esc(q.borough)}">${esc(q.borough)}</h3>` : "";
    last = q.borough;
    return `${head}
    <article class="visit-card" data-vf-kind="quartier" data-vf-borough="${esc(q.borough)}">
      <span class="kicker"><span class="vtype vtype--quartier">Quartier</span> ${esc(q.borough)}</span>
      <h4 class="visit-card__title">${esc(q.name)}</h4>
      <p>${esc(q.why)}</p>
      <ul class="visit-see">${q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      ${q.tip ? `<p class="visit-tip">${esc(q.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du quartier</summary>${picks(q).replace(/ data-vf-kind="balade"/g, "")}</details>
      ${q.src.length ? `<p class="hint">Recommandé par : ${src(q.src)}</p>` : ""}
    </article>`;
  }).join("");
}

function archi(v) {
  return `<section id="balades-a-faire"><h3 class="section-title visit-sub">Les balades à faire avec eux</h3>
    <p class="lede">${esc(v.archiLede)}</p><div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    ${v.brownstones ? `<h3 class="section-title visit-sub" id="brownstones">Les plus belles brownstones</h3><p class="lede">${esc(v.brownstones.lede)}</p>
      ${v.brownstones.groups.map((g) => `<h4 class="visit-borough">${esc(g.t)}</h4><div class="visit-list">${g.walks.map(walkPick).join("")}</div>`).join("")}` : ""}
    <p class="hint">Toutes les balades, y compris « Le vrai New York » (rues de quartier, peu de touristes), sont dans la rubrique <a href="#r-balades">Balades</a>.</p></section>`;
}

function saisons(v) {
  // v2.52 : la saison en cours est ouverte, les trois autres repliées (la page du programme reste courte).
  const m = new Date().getMonth() + 1;
  const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
  return order.map((s) => `
    <details class="visit-card visit-season-card" ${s.months.includes(m) ? "open" : ""}>
      <summary><span class="vtype vtype--saison">Saison</span> <span class="visit-card__title">${esc(s.name)}</span>${s.months.includes(m) ? ` <span class="kicker">En ce moment</span>` : ""}</summary>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </details>`).join("");
}

export { applyVf };
export function renderVisite(kind) {
  const v = ref.visite;
  if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
  // v2.52 : les quartiers sont suivis des balades architecturales (rubriques fusionnées).
  if (kind === "quartiers") return quartiers(v) + archi(v);
  return { programme, quartiers, archi, saisons }[kind]?.(v) || "";
}
