/* ==========================================================================
   Module « Citations & Boost » : tirage au sort avec fondu doux.
   Puise dans data/quotes.json + les citations ajoutées localement.
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc, safeUrl, toast, undoToast } from "./util.js";

const hidden = () => (carnet.hiddenQuotes ||= []);
function pool() {
  const h = new Set(hidden());
  return [...ref.quotes, ...carnet.myQuotes.map((q) => ({ ...q, category: "Ma citation" }))].filter((q) => !h.has(q.text));
}
let shown = null; // élément actuellement affiché dans le Boost

/* ---------- Alternance chanson / citation / chanson / affiche / citation ----------
   Jamais deux éléments du même type à la suite, y compris d'un jour à l'autre :
   la position dans le cycle est gardée dans le carnet (sur ce téléphone).
   Dans chaque type, on pioche dans un « sac » : rien ne revient avant que tout
   le type ait été vu. Un type vide (tout retiré du tirage) est simplement sauté. */
const KINDS = ["song", "image", "quote"];
const CYCLE = ["song", "quote", "song", "image", "quote"];
const kindOf = (q) => (q.kind === "song" || q.kind === "image" ? q.kind : "quote");
const boostState = () => {
  const b = (carnet.boost ||= { pos: -1, seen: {} });
  for (const k of KINDS) b.seen[k] ||= [];
  if (!Number.isInteger(b.pos)) b.pos = -1;
  return b;
};

/** Tire l'élément suivant : position suivante du cycle, élément pas encore vu de ce type. */
export function draw(list = pool()) {
  if (!list.length) return undefined;
  const st = boostState();
  const byKind = Object.fromEntries(KINDS.map((k) => [k, list.filter((q) => kindOf(q) === k)]));
  const lastKind = st.pos >= 0 ? CYCLE[st.pos % CYCLE.length] : "";
  const onlyOne = KINDS.filter((k) => byKind[k].length).length === 1;
  let pos = -1;
  for (let i = 1; i <= CYCLE.length; i++) {
    const p = (st.pos + i + CYCLE.length) % CYCLE.length;
    const k = CYCLE[p];
    if (byKind[k].length && (k !== lastKind || onlyOne)) { pos = p; break; }
  }
  if (pos < 0) return undefined;
  const kind = CYCLE[pos];
  const items = byKind[kind];
  const seen = new Set(st.seen[kind]);
  let fresh = items.filter((q) => !seen.has(q.text));
  if (!fresh.length) { // sac épuisé : on recommence, sans redonner tout de suite le dernier vu
    const lastSeen = st.seen[kind][st.seen[kind].length - 1];
    st.seen[kind] = [];
    fresh = items.length > 1 ? items.filter((q) => q.text !== lastSeen) : items;
  }
  const q = fresh[Math.floor(Math.random() * fresh.length)];
  st.seen[kind].push(q.text);
  st.pos = pos;
  save();
  return q;
}

/* ---------- Paroles affichées dans le Boost ----------
   Module officiel de Genius dans un cadre isolé (paroles.html, iframe sandbox :
   aucun accès au carnet). Hors ligne ou si Genius ne répond pas : simple lien. */
const LYRICS_TIMEOUT_MS = 9000;
function lyricsFallback(el, q, why) {
  const url = safeUrl(q.lyrics);
  el.innerHTML = url ? `<p class="boost__meta">${why} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Voir les paroles sur Genius</a></p>` : "";
}
let lyricsOpen = false; // paroles fermées à chaque tirage : on les ouvre d'un clic
const lyricsOn = () => lyricsOpen;
function setLyricsOn(on) { lyricsOpen = on; }
function lyricsToggle(on) {
  return `<button class="btn btn--listen btn--small" data-action="toggle-lyrics" aria-expanded="${on}">${on ? "Masquer les paroles" : "♪ Voir les paroles"}</button>`;
}
function mountLyrics(root, q) {
  const el = root.querySelector("[data-lyrics]");
  if (!el) return;
  const t = root.querySelector('[data-action="toggle-lyrics"]');
  if (t) t.outerHTML = lyricsToggle(lyricsOn());
  if (!lyricsOn()) { el.innerHTML = ""; return; }
  if (!q.geniusId) return lyricsFallback(el, q, "");
  if (!navigator.onLine) return lyricsFallback(el, q, "Paroles indisponibles hors ligne.");
  el.innerHTML = `<p class="boost__meta lyrics__wait">Chargement des paroles…</p>
    <iframe class="lyrics__frame" title="Paroles de ${esc(q.text)}" loading="eager"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      src="paroles.html?id=${encodeURIComponent(String(q.geniusId).replace(/\D/g, ""))}"></iframe>`;
  const frame = el.querySelector("iframe");
  let done = false;
  const onMsg = (e) => {
    if (e.source !== frame.contentWindow || !e.data || !e.data.paroles) return;
    if (!el.isConnected) return window.removeEventListener("message", onMsg);
    if (e.data.paroles === "ok") {
      done = true;
      el.classList.add("is-ready");
      frame.style.height = Math.min(Math.max(Number(e.data.h) || 0, 120), 4000) + "px";
    } else if (!done) {
      window.removeEventListener("message", onMsg);
      lyricsFallback(el, q, "Les paroles n'ont pas pu s'afficher.");
    }
  };
  window.addEventListener("message", onMsg);
  setTimeout(() => {
    if (done || !el.isConnected) return;
    window.removeEventListener("message", onMsg);
    lyricsFallback(el, q, "Les paroles n'ont pas pu s'afficher.");
  }, LYRICS_TIMEOUT_MS);
}

function quoteHtml(q) {
  if (!q) return "";
  const del = `<p class="boost__meta"><button class="linklike" data-action="hide-quote">Retirer du tirage</button></p>`;
  if (q.kind === "image") {
    return `
    <figure class="boost__poster">
      <img src="${esc(q.src)}" alt="${esc(q.text)}" width="720" height="960" decoding="async">
      <figcaption class="boost__poster-alt" lang="en">« ${esc(q.text)} »</figcaption>
    </figure>${del}`;
  }
  if (q.kind === "song") {
    const listen = safeUrl(q.listen);
    return `
    <p class="boost__quote">♪ ${esc(q.text)}</p>
    <div class="boost__meta">${esc(q.author)}</div>
    <div class="btn-row boost__listen">
      ${q.geniusId || q.lyrics ? lyricsToggle(lyricsOn()) : ""}
      ${listen ? `<a class="btn btn--listen btn--small" href="${esc(listen)}" target="_blank" rel="noopener noreferrer">▶ Écouter sur YouTube</a>` : ""}
    </div>
    <div class="lyrics" data-lyrics></div>${del}`;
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
      <div class="boost__body is-empty" aria-live="polite"></div>
      <div class="btn-row"><button class="btn btn--accent btn--small" data-action="draw-quote">✦ Tirer au sort</button></div>
    </section>`;
}

export function bindBoost(root) {
  const btn = root.querySelector('[data-action="draw-quote"]');
  if (!btn) return;
  const body = root.querySelector(".boost__body");
  // Affiche introuvable (hors ligne, jamais vue) : on garde son texte à la place.
  body.addEventListener("error", (e) => {
    const f = e.target.closest && e.target.closest(".boost__poster");
    if (f) f.classList.add("is-broken");
  }, true);
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b || !shown) return;
    if (b.dataset.action === "toggle-lyrics") {
      setLyricsOn(!lyricsOn());
      mountLyrics(body, shown);
    } else if (b.dataset.action === "hide-quote") {
      hidden().push(shown.text); save();
      body.innerHTML = `<p class="boost__meta">Retirée du tirage. <button class="linklike" data-action="undo-hide">Annuler</button></p>`;
    } else if (b.dataset.action === "undo-hide") {
      const i = hidden().lastIndexOf(shown.text);
      if (i > -1) hidden().splice(i, 1);
      save(); body.innerHTML = quoteHtml(shown);
      if (shown.kind === "song") mountLyrics(body, shown);
    }
  });
  // Un seul tirage à la fois : des touches rapides pendant le fondu
  // tiraient plusieurs éléments en cachette et cassaient l'alternance visible.
  let busy = false;
  btn.onclick = () => {
    if (busy) return;
    busy = true;
    const body = root.querySelector(".boost__body");
    body.classList.add("is-leaving");
    setTimeout(() => {
      busy = false;
      shown = draw();
      lyricsOpen = false;
      body.innerHTML = quoteHtml(shown);
      body.classList.toggle("is-empty", !shown);
      if (shown && shown.kind === "song") mountLyrics(body, shown);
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
    const i = Number(b.dataset.delQuote), [gone] = carnet.myQuotes.splice(i, 1);
    save(); rerender();
    undoToast("Citation supprimée", () => { carnet.myQuotes.splice(i, 0, gone); save(); rerender(); });
  });
}
