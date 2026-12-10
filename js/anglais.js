/* ==========================================================================
   Rubrique « Anglais » : flashcards B2-C2 (phrasal verbs, idioms, proverbes,
   collocations à compléter), données dans data/english.json.
   - Recto : l'expression et deux phrases en contexte ; verso : l'explication
     en anglais, l'origine de l'image quand on la connaît, registre et usage.
   - Révision par boîtes de Leitner (1, 3, 7, 16, 35 jours), stockée dans le
     carnet (carnet.english), donc incluse dans la sauvegarde. Pas de score,
     pas de série, pas de rappel : une carte ratée revient en boîte 1.
   - Sens inverse facultatif (désactivé par défaut) : à partir de la boîte 3,
     on voit l'explication et les phrases à trou, on retrouve l'expression.
   - Audio facultatif : synthèse vocale du navigateur, voix anglaise (US).
   - Accueil : une carte du jour, la même toute la journée.
   Balisage des phrases : **texte** = expression surlignée ;
   {{forme complète|indice}} = trou d'une collocation à compléter.
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc } from "./util.js";

export const DAY_TITLE = "Word on the Street";
const INTERVALS = [0, 1, 3, 7, 16, 35]; // jours d'attente après « Got it », par boîte (1 à 5)
const NEW_PER_SESSION = 10;

export const TYPES = { pv: "Phrasal verbs", idiom: "Idioms", proverb: "Proverbs", col: "Collocations à compléter" };
const TYPE_ONE = { pv: "phrasal verb", idiom: "idiom", proverb: "proverb", col: "collocation à compléter" };
export const THEMES = {
  metro: "Métro & rue", work: "Bureau", social: "Small talk & amitié", out: "Sorties",
  home: "Logement & quotidien", money: "Argent & achats", mood: "Humeur & caractère",
};
const LEVELS = ["B2", "C1", "C2"];

/* ---------- État local ---------- */
const st = () => {
  const e = (carnet.english ||= { c: {}, rev: false });
  e.c ||= {};
  return e;
};
const pad = (n) => String(n).padStart(2, "0");
const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dayStr(d); };
const cards = () => ref.english || [];
const stateOf = (id) => st().c[id] || null; // [boîte, date de retour]

const ui = { view: "review", level: "all", type: "all", theme: "all", q: "", focus: null, session: null };

const matches = (c) => (ui.level === "all" || c.level === ui.level)
  && (ui.type === "all" || c.type === ui.type)
  && (ui.theme === "all" || c.theme === ui.theme);

/* ---------- Phrases ---------- */
function sentence(s, mode) {
  // mode : "front" (indice dans les trous), "back" (forme complète), "mask" (expression cachée)
  let t = esc(s).replace(/\{\{([^|}]+)\|([^}]+)\}\}/g, (_, full, cue) => (mode === "front" ? cue : full));
  t = t.replace(/\*\*(.+?)\*\*/g, (_, x) => (mode === "mask" ? `<mark class="en-gap">_____</mark>` : `<mark>${x}</mark>`));
  return t;
}
const plain = (s) => String(s).replace(/\{\{([^|}]+)\|[^}]+\}\}/g, "$1").replace(/\*\*/g, "");

/* ---------- Audio ---------- */
let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [];
  voice = vs.find((v) => v.lang === "en-US" && /samantha|google us|aria|jenny/i.test(v.name))
    || vs.find((v) => v.lang === "en-US") || vs.find((v) => v.lang?.startsWith("en")) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function say(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US"; u.rate = 0.95;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
const sayBtn = (c) => (window.speechSynthesis
  ? `<button class="btn btn--ghost btn--small en-say" data-say="${esc(c.id)}" aria-label="Écouter les deux phrases">▶ Écouter</button>` : "");

/* ---------- Faces d'une carte ---------- */
const meta = (c) => `<span class="badge">${esc(c.level)}</span> <span class="badge">${esc(TYPE_ONE[c.type])}</span> <span class="badge">${esc(THEMES[c.theme] || "")}</span>`;

function front(c, reversed) {
  if (reversed) {
    return `
      <p class="en-card__expl">${esc(c.back)}</p>
      <ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "mask")}</li>`).join("")}</ul>
      <p class="hint">Retrouvez l'expression.</p>`;
  }
  return `
    <p class="en-card__expr">${esc(c.expr)}</p>
    <ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "front")}</li>`).join("")}</ul>
    ${c.type === "col" ? `<p class="hint">Complétez, puis retournez la carte.</p>` : sayBtn(c)}`;
}

function back(c, reversed) {
  return `
    ${c.type === "col" || reversed ? `<p class="en-card__answer">${esc(c.answer || c.expr)}</p>` : ""}
    ${c.type === "col" || reversed ? `<ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "back")}</li>`).join("")}</ul>` : ""}
    ${reversed ? "" : `<p class="en-card__expl">${esc(c.back)}</p>`}
    ${c.origin ? `<p class="en-card__origin"><em>Origin</em> : ${esc(c.origin)}</p>` : ""}
    ${c.note ? `<p class="en-card__note">${esc(c.note)}</p>` : ""}
    ${c.type === "col" || reversed ? sayBtn(c) : ""}`;
}

/** Carte complète repliable (liste et accueil). */
function foldCard(c, open = false) {
  const s = stateOf(c.id);
  const where = s ? `Boîte ${s[0]} sur 5 · revient le ${new Date(s[1] + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : "Pas encore révisée";
  return `
    <details class="en-fold" ${open ? "open" : ""} id="en-${esc(c.id)}">
      <summary><span class="en-fold__expr">${esc(c.expr)}</span><span class="en-fold__meta">${esc(c.level)} · ${esc(TYPE_ONE[c.type])}</span></summary>
      <div class="en-fold__body">
        <ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "back")}</li>`).join("")}</ul>
        ${c.type === "col" ? `<p class="en-card__answer">${esc(c.answer)}</p>` : ""}
        <p class="en-card__expl">${esc(c.back)}</p>
        ${c.origin ? `<p class="en-card__origin"><em>Origin</em> : ${esc(c.origin)}</p>` : ""}
        ${c.note ? `<p class="en-card__note">${esc(c.note)}</p>` : ""}
        <p class="en-card__tags">${meta(c)}</p>
        <div class="en-fold__foot">${sayBtn(c)}<span class="hint">${esc(where)}</span></div>
      </div>
    </details>`;
}

/* ---------- Carte du jour (accueil) ---------- */
export function renderDayCard() {
  const list = cards();
  if (!list.length) return "";
  const d = new Date();
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const c = list[(n * 97) % list.length]; // pas de 97 premier avec la taille : on parcourt tout le paquet
  return `
    <section class="en-day" aria-labelledby="en-day-title">
      <p class="kicker" id="en-day-title">${esc(DAY_TITLE)}</p>
      <p class="en-card__expr">${esc(c.expr)}</p>
      <ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "front")}</li>`).join("")}</ul>
      <details class="en-day__more"><summary>Voir le verso</summary>
        ${back(c, false)}
      </details>
      <div class="en-day__foot">${c.type === "col" ? "" : sayBtn(c)}<a href="#r-anglais">Toutes les cartes →</a></div>
    </section>`;
}

/* ---------- Page de la rubrique ---------- */
function chips(name, options, value) {
  return `<div class="chips" role="group" aria-label="${esc(name)}">
    ${options.map(([v, label]) => `<button class="chip" data-en-filter="${esc(name)}" data-value="${esc(v)}" aria-pressed="${value === v}">${esc(label)}</button>`).join("")}
  </div>`;
}

function filtersBlock() {
  return `
    <div class="en-filters">
      <div class="filter-group"><div class="filter-group__label">Niveau</div>${chips("level", [["all", "Tous"], ...LEVELS.map((l) => [l, l])], ui.level)}</div>
      <div class="filter-group"><div class="filter-group__label">Type</div>${chips("type", [["all", "Tous"], ...Object.entries(TYPES)], ui.type)}</div>
      <div class="filter-group"><div class="filter-group__label">Thème</div>${chips("theme", [["all", "Tous"], ...Object.entries(THEMES)], ui.theme)}</div>
    </div>`;
}

function dueCards() {
  const today = dayStr();
  const pool = cards().filter(matches);
  const due = pool.filter((c) => { const s = stateOf(c.id); return s && s[1] <= today; });
  const fresh = pool.filter((c) => !stateOf(c.id));
  return { due, fresh, pool };
}

function reviewBlock() {
  const s = ui.session;
  if (s && s.i < s.queue.length) {
    const c = cards().find((x) => x.id === s.queue[s.i]);
    const box = stateOf(c.id)?.[0] || 0;
    const reversed = st().rev && c.type !== "col" && box >= 3;
    return `
      <div class="en-card ${s.flipped ? "is-flipped" : ""}">
        <p class="kicker">Carte ${s.i + 1} sur ${s.queue.length} · ${esc(c.level)} · ${esc(TYPE_ONE[c.type])}</p>
        ${front(c, reversed)}
        ${s.flipped ? `<div class="en-card__back">${back(c, reversed)}</div>
          <div class="en-card__actions">
            <button class="btn btn--ghost" data-en="again">Not yet</button>
            <button class="btn btn--primary" data-en="got">Got it</button>
          </div>`
        : `<div class="en-card__actions"><button class="btn btn--accent" data-en="flip">Retourner la carte</button></div>`}
      </div>
      <p class="hint"><button class="linkish" data-en="stop">Arrêter là</button> · rien n'est perdu, les cartes reviendront.</p>`;
  }
  const { due, fresh } = dueCards();
  const next = Object.values(st().c).map((x) => x[1]).filter((d) => d > dayStr()).sort()[0];
  const n = due.length + Math.min(fresh.length, NEW_PER_SESSION);
  const done = s ? `<p class="en-done">C'est tout pour cette fois. Les cartes reviendront d'elles-mêmes, au bon moment.</p>` : "";
  return `
    ${done}
    <div class="en-start">
      <p>${due.length ? `${due.length} carte${due.length > 1 ? "s" : ""} à revoir aujourd'hui` : "Aucune carte à revoir aujourd'hui"}${fresh.length ? ` · ${fresh.length} jamais vue${fresh.length > 1 ? "s" : ""} (${Math.min(fresh.length, NEW_PER_SESSION)} par séance)` : ""}.</p>
      ${n ? `<button class="btn btn--primary" data-en="start">Réviser ${n} carte${n > 1 ? "s" : ""}</button>`
    : `<p class="hint">${next ? `Prochaines cartes le ${new Date(next + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.` : "Changez les filtres pour voir d'autres cartes."}</p>`}
    </div>
    <label class="en-rev"><input type="checkbox" data-en="rev" ${st().rev ? "checked" : ""}> Sens inverse à partir de la boîte 3 : voir l'explication, retrouver l'expression</label>`;
}

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const searchCards = (q) => {
  // Début de mot seulement : « ice » trouve « break the ice », pas « price ».
  const w = norm(q).split(/\s+/).filter(Boolean).map((x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  return w.length ? cards().filter((c) => w.every((x) => x.test(norm([c.expr, c.answer, c.back, ...c.front.map(plain)].join(" "))))) : [];
};

function browseBlock() {
  let list = cards().filter(matches);
  if (ui.q.trim()) { const hits = new Set(searchCards(ui.q).map((c) => c.id)); list = list.filter((c) => hits.has(c.id)); }
  if (ui.focus) list = [...list.filter((c) => c.id === ui.focus), ...list.filter((c) => c.id !== ui.focus)];
  return `
    <p class="result-count">${list.length} carte${list.length > 1 ? "s" : ""}</p>
    <div class="en-list">${list.map((c) => foldCard(c, c.id === ui.focus)).join("")}</div>`;
}

export function renderEnglish() {
  return `
    <h2 class="section-title">Anglais</h2>
    <p class="lede">Phrasal verbs, idioms, proverbes et collocations de niveau B2 à C2, en situation à New York. Recto : l'expression en contexte. Verso : l'explication en anglais.</p>
    <div class="en-tabs" role="group" aria-label="Mode">
      <button class="chip" data-en="view-review" aria-pressed="${ui.view === "review"}">Réviser</button>
      <button class="chip" data-en="view-browse" aria-pressed="${ui.view === "browse"}">Toutes les cartes</button>
    </div>
    ${ui.view === "browse" ? `<input class="search" type="search" id="en-search" placeholder="Chercher une expression, un mot…" value="${esc(ui.q)}" aria-label="Chercher une carte">` : ""}
    ${ui.session && ui.session.i < ui.session.queue.length ? "" : filtersBlock()}
    <div id="en-zone">${ui.view === "browse" ? browseBlock() : reviewBlock()}</div>`;
}

/** Ouvre la rubrique sur une carte précise (depuis Chercher). */
export function focusCard(id) {
  Object.assign(ui, { view: "browse", focus: id, q: "", level: "all", type: "all", theme: "all", session: null });
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function bindEnglish(root, rerender) {
  root.onchange = (e) => {
    if (e.target.dataset.en === "rev") { st().rev = e.target.checked; save(); }
  };
  root.oninput = (e) => {
    if (e.target.id !== "en-search") return;
    ui.q = e.target.value; ui.focus = null;
    root.querySelector("#en-zone").innerHTML = browseBlock();
  };
  root.onclick = (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.enFilter) { ui[t.dataset.enFilter] = t.dataset.value; ui.focus = null; return rerender(); }
    const s = ui.session;
    switch (t.dataset.en) {
      case "view-review": ui.view = "review"; return rerender();
      case "view-browse": ui.view = "browse"; return rerender();
      case "start": {
        const { due, fresh } = dueCards();
        ui.session = { queue: [...shuffle(due.map((c) => c.id)), ...shuffle(fresh.map((c) => c.id)).slice(0, NEW_PER_SESSION)], i: 0, flipped: false, retried: new Set() };
        return rerender();
      }
      case "flip": s.flipped = true; return rerender();
      case "got": case "again": {
        const id = s.queue[s.i];
        const box = stateOf(id)?.[0] || 0;
        if (t.dataset.en === "got") {
          const nb = Math.min(5, box + 1);
          st().c[id] = [nb, addDays(INTERVALS[nb])];
        } else {
          st().c[id] = [1, addDays(1)];
          if (!s.retried.has(id)) { s.retried.add(id); s.queue.push(id); } // revue une fois en fin de séance
        }
        save();
        s.i += 1; s.flipped = false;
        rerender();
        root.querySelector(".en-card, .en-start")?.scrollIntoView({ block: "nearest" });
        return;
      }
      case "stop": s.i = s.queue.length; return rerender();
    }
  };
}

/* Bouton « Écouter » (rubrique et accueil). */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-say]");
  if (!b) return;
  const c = cards().find((x) => x.id === b.dataset.say);
  if (c) say(c.front.map(plain).join(" ... "));
});
