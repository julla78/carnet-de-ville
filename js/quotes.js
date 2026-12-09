/* ==========================================================================
   Module « Citations & Boost » : tirage au sort avec fondu doux.
   Puise dans data/quotes.json + les citations ajoutées localement.
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc, safeUrl, toast } from "./util.js";

let lastIndex = -1;

const hidden = () => (carnet.hiddenQuotes ||= []);
function pool() {
  const h = new Set(hidden());
  return [...ref.quotes, ...carnet.myQuotes.map((q) => ({ ...q, category: "Ma citation" }))].filter((q) => !h.has(q.text));
}
let shown = null; // élément actuellement affiché dans le Boost

/** Tire une citation différente de la précédente. */
function draw() {
  const list = pool();
  if (list.length < 2) return list[0];
  let i;
  do { i = Math.floor(Math.random() * list.length); } while (i === lastIndex);
  lastIndex = i;
  return list[i];
}

/** Liens d'un morceau : écoute (YouTube) et paroles (page externe, jamais recopiées ici). */
function songLinks(q, cls) {
  const listen = safeUrl(q.listen), lyrics = safeUrl(q.lyrics);
  const a = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const links = [listen && a(listen, "Écouter le morceau"), lyrics && a(lyrics, "Voir les paroles")].filter(Boolean);
  return links.length ? `<p class="${cls}">${links.join(" · ")}</p>` : "";
}

/** Toute la playlist, repliée sous le Boost, pour retrouver un morceau sans tirage. */
function renderPlaylist() {
  const songs = ref.quotes.filter((q) => q.kind === "song")
    .sort((a, b) => a.author.localeCompare(b.author, "fr") || a.text.localeCompare(b.text, "fr"));
  return `
    <details class="panel playlist">
      <summary>La playlist (${songs.length} morceaux)</summary>
      <ul class="link-list">${songs.map((q) => `
        <li><span><strong>${esc(q.text)}</strong> · ${esc(q.author)}${songLinks(q, "playlist__links")}</span></li>`).join("")}
      </ul>
    </details>`;
}

function quoteHtml(q) {
  if (!q) return `<p class="boost__quote" aria-hidden="true"></p>`;
  const del = `<p class="boost__meta"><button class="linklike" data-action="hide-quote">Retirer du tirage</button></p>`;
  if (q.kind === "song") {
    return `
    <p class="boost__quote">♪ ${esc(q.text)}</p>
    <div class="boost__meta">${esc(q.author)}</div>
    ${songLinks(q, "boost__meta")}${del}`;
  }
  const who = [q.author, q.source].filter(Boolean).join(" · ");
  const lang = q.lang ? ` lang="${esc(q.lang)}"` : "";
  return `
    <blockquote class="boost__quote"${lang}>« ${esc(q.text)} »</blockquote>
    ${who ? `<div class="boost__meta">${esc(who)}</div>` : ""}${del}`;
}

export function renderBoost() {
  return `
    <section class="boost" aria-labelledby="boost-title">
      <span class="kicker" id="boost-title">Boost du jour</span>
      <div class="boost__body" aria-live="polite">${quoteHtml(null)}</div>
      <div class="btn-row"><button class="btn btn--accent btn--small" data-action="draw-quote">✦ Tirer au sort</button></div>
      ${renderPlaylist()}
    </section>`;
}

export function bindBoost(root) {
  const btn = root.querySelector('[data-action="draw-quote"]');
  if (!btn) return;
  const body = root.querySelector(".boost__body");
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b || !shown) return;
    if (b.dataset.action === "hide-quote") {
      hidden().push(shown.text); save();
      body.innerHTML = `<p class="boost__meta">Retirée du tirage. <button class="linklike" data-action="undo-hide">Annuler</button></p>`;
    } else if (b.dataset.action === "undo-hide") {
      const i = hidden().lastIndexOf(shown.text);
      if (i > -1) hidden().splice(i, 1);
      save(); body.innerHTML = quoteHtml(shown);
    }
  });
  btn.onclick = () => {
    const body = root.querySelector(".boost__body");
    body.classList.add("is-leaving");
    setTimeout(() => {
      shown = draw();
      body.innerHTML = quoteHtml(shown);
      body.classList.remove("is-leaving");
    }, 350);
  };
}

/* ---------- Gestion des citations personnelles (Mon Carnet) ---------- */
export function renderMyQuotes() {
  return `
    <details class="panel">
      <summary>Mes citations (${carnet.myQuotes.length})${hidden().length ? ` · ${hidden().length} retirée(s)` : ""}</summary>
      <p class="hint">Elles rejoignent le tirage au sort et restent uniquement sur ce téléphone.</p>
      <ul class="link-list">${carnet.myQuotes.map((q, i) => `
        <li><span>« ${esc(q.text)} »${q.author ? ` · ${esc(q.author)}` : ""}</span>
        <button class="btn btn--ghost btn--small" data-del-quote="${i}" aria-label="Supprimer">×</button></li>`).join("")}
      </ul>
      ${hidden().length ? `<div class="filter-group__label">Retirées du tirage (${hidden().length})</div>
      <ul class="link-list">${hidden().map((t, i) => `
        <li><span>« ${esc(t)} »</span>
        <button class="btn btn--ghost btn--small" data-unhide="${i}">Remettre</button></li>`).join("")}</ul>` : ""}
      <form class="form" data-form="quote">
        <label>Citation <textarea name="text" required></textarea></label>
        <label>Auteur ou source (optionnel) <input type="text" name="author"></label>
        <button class="btn btn--primary btn--small" type="submit">Ajouter</button>
      </form>
    </details>`;
}

export function bindMyQuotes(root, rerender) {
  const form = root.querySelector('[data-form="quote"]');
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const text = fd.get("text").trim();
    if (!text) return;
    carnet.myQuotes.push({ text, author: fd.get("author").trim() });
    save(); toast("Citation ajoutée au tirage"); rerender();
  };
  root.querySelectorAll("[data-unhide]").forEach((b) => b.onclick = () => {
    hidden().splice(Number(b.dataset.unhide), 1);
    save(); toast("Remise dans le tirage"); rerender();
  });
  root.querySelectorAll("[data-del-quote]").forEach((b) => b.onclick = () => {
    carnet.myQuotes.splice(Number(b.dataset.delQuote), 1);
    save(); rerender();
  });
}
