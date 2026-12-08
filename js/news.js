/* ==========================================================================
   Quoi de neuf : encart discret en haut d'Explorer.
   Compare les données du guide avec l'état vu lors de la dernière visite
   (localStorage, clé iloveny.seen.v1) : nouvelles adresses, nouveaux
   événements, nouvelles dates. Rien à maintenir à la main : chaque
   publication des données l'alimente toute seule.
   Premier lancement : on mémorise l'état sans rien afficher.
   Un geste (« Vu ») ferme l'encart et mémorise l'état courant.
   ========================================================================== */
import { ref } from "./data.js";
import { esc } from "./util.js";

const KEY = "iloveny.seen.v1";
const MAX = 8;
let news = null; // calculé une fois par lancement

function snapshot() {
  return {
    p: ref.places.map((p) => p.id),
    e: Object.fromEntries((ref.events || []).map((e) => [e.id, (e.dates || []).map((d) => d.start)])),
  };
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch { /* quota : tant pis */ }
}

function compute() {
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(KEY)); } catch { seen = null; }
  if (!seen || !Array.isArray(seen.p) || typeof seen.e !== "object") { save(); return []; }
  const today = new Date().toISOString().slice(0, 10);
  const oldP = new Set(seen.p);
  const items = [];
  for (const p of ref.places) {
    if (!oldP.has(p.id)) items.push({ kind: "Nouvelle adresse", name: p.name, open: p.id });
  }
  for (const e of ref.events || []) {
    const before = seen.e[e.id];
    if (!before) { items.push({ kind: "Nouvel événement", name: e.name, event: e.id }); continue; }
    const known = new Set(before);
    const added = (e.dates || []).filter((d) => !known.has(d.start) && (d.end || d.start) >= today);
    if (added.length) items.push({ kind: "Date annoncée", name: e.name, detail: added.map((d) => d.label).join(" · "), event: e.id });
  }
  return items;
}

export function renderNews() {
  if (news === null) news = compute();
  if (!news.length) return "";
  const shown = news.slice(0, MAX);
  const more = news.length - shown.length;
  return `
    <section class="news" aria-labelledby="news-title">
      <div class="news__head">
        <h2 class="news__title" id="news-title">Quoi de neuf</h2>
        <button class="btn btn--ghost btn--small" data-news="close" aria-label="Fermer « Quoi de neuf »">Vu</button>
      </div>
      <ul class="news__list">
        ${shown.map((it) => `<li><button class="news__item" ${it.open ? `data-open="${esc(it.open)}"` : `data-event="${esc(it.event)}"`}>
          <span class="news__kind">${esc(it.kind)}</span>
          <span class="news__name">${esc(it.name)}</span>${it.detail ? `<span class="news__detail">${esc(it.detail)}</span>` : ""}
        </button></li>`).join("")}
      </ul>
      ${more > 0 ? `<p class="hint">Et ${more} autre${more > 1 ? "s" : ""} nouveauté${more > 1 ? "s" : ""} à découvrir dans le guide.</p>` : ""}
    </section>`;
}

/** openEvent vient d'agenda.js ; les fiches (data-open) passent par le gestionnaire général d'app.js. */
export function bindNews(root, openEvent) {
  const box = root.querySelector(".news");
  if (!box) return;
  box.querySelector('[data-news="close"]').onclick = () => { save(); news = []; box.remove(); };
  box.querySelectorAll("[data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
}
