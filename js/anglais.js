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
   - Les cartes sont de vraies cartes à retourner (recto/verso, autant de fois
     qu'on veut). Une fois retournée, « Facile » ou « Difficile » la range
     dans sa boîte de Leitner.
   - Accueil : « Word on the Street », une file de cartes du jour (les cartes
     à revoir, puis quelques nouvelles), notées directement depuis l'accueil.
   Balisage des phrases : **texte** = expression surlignée ;
   {{forme complète|indice}} = trou d'une collocation à compléter.
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc } from "./util.js";

export const DAY_TITLE = "Word on the Street";
const INTERVALS = [0, 1, 3, 7, 16, 35]; // jours d'attente après « Facile », par boîte (1 à 5)
const NEW_PER_SESSION = 10;
const NEW_PER_DAY = 5; // nouvelles cartes proposées chaque jour sur l'accueil (« 5 de plus » pour en ajouter)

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

/* ---------- Audio ----------
   On lit l'expression seule (pas les phrases). Sur iPhone (Safari et appli
   installée) : la voix se choisit au moment de parler (la liste arrive tard),
   on ne fait cancel() que si une lecture est en cours (cancel puis speak
   dans la foulée est parfois ignoré), et resume() débloque une synthèse
   restée en pause après un passage en arrière-plan. */
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [];
  return vs.find((v) => v.lang === "en-US" && /samantha|google us|aria|jenny/i.test(v.name))
    || vs.find((v) => v.lang === "en-US") || vs.find((v) => /^en[-_]/i.test(v.lang || "")) || null;
}
if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
export function say(text) {
  const ss = window.speechSynthesis;
  if (!ss || !text) return;
  const speak = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.9;
    const v = pickVoice();
    if (v) u.voice = v;
    ss.resume();
    ss.speak(u);
  };
  if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(speak, 80); } else speak();
}
/** Ce qu'on prononce : l'expression (ou la réponse complète d'une collocation), sans parenthèses. */
const spoken = (c) => String(c.type === "col" ? (c.answer || c.expr) : c.expr).replace(/[()]/g, "").replace(/\s*\/\s*/g, ", ").trim();
const sayBtn = (c) => (window.speechSynthesis
  ? `<button class="btn btn--ghost btn--small en-say" data-say="${esc(c.id)}" aria-label="Écouter l'expression">🔊 Écouter</button>` : "");
/* Version icône (carte compacte de l'accueil). */
const sayIcon = (c) => (window.speechSynthesis
  ? `<button class="en-say en-say--icon" data-say="${esc(c.id)}" aria-label="Écouter l'expression">🔊</button>` : "");

/* ---------- Faces d'une carte ---------- */
const meta = (c) => `<span class="badge">${esc(c.level)}</span> <span class="badge">${esc(TYPE_ONE[c.type])}</span> <span class="badge">${esc(THEMES[c.theme] || "")}</span>`;

/* compact = carte de l'accueil : une seule phrase au recto, l'explication seule au verso
   (l'origine, la note et la 2e phrase restent dans « Toutes les cartes »). */
function front(c, reversed, compact = false) {
  const ex = compact ? c.front.slice(0, 1) : c.front;
  if (reversed) {
    return `
      <p class="en-card__expl">${esc(c.back)}</p>
      <ul class="en-card__ex">${ex.map((s) => `<li>${sentence(s, "mask")}</li>`).join("")}</ul>
      <p class="hint">Retrouvez l'expression.</p>`;
  }
  return `
    ${compact && c.type !== "col" ? `<div class="en-card__head"><p class="en-card__expr">${esc(c.expr)}</p>${sayIcon(c)}</div>` : `<p class="en-card__expr">${esc(c.expr)}</p>`}
    <ul class="en-card__ex">${ex.map((s) => `<li>${sentence(s, "front")}</li>`).join("")}</ul>
    ${compact ? "" : c.type === "col" ? `<p class="hint">Complétez, puis retournez la carte.</p>` : sayBtn(c)}`;
}

function back(c, reversed, compact = false) {
  if (compact) {
    const head = c.type === "col" || reversed;
    return `
    ${head ? `<div class="en-card__head"><p class="en-card__answer">${esc(c.answer || c.expr)}</p>${sayIcon(c)}</div>` : ""}
    ${reversed ? "" : `<p class="en-card__expl">${esc(c.back)}</p>`}`;
  }
  return `
    ${c.type === "col" || reversed ? `<p class="en-card__answer">${esc(c.answer || c.expr)}</p>` : ""}
    ${c.type === "col" || reversed ? `<ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "back")}</li>`).join("")}</ul>` : ""}
    ${reversed ? "" : `<p class="en-card__expl">${esc(c.back)}</p>`}
    ${c.origin ? `<p class="en-card__origin"><em>Origin</em> : ${esc(c.origin)}</p>` : ""}
    ${c.note ? `<p class="en-card__note">${esc(c.note)}</p>` : ""}
    ${c.type === "col" || reversed ? sayBtn(c) : ""}`;
}

/** Carte à retourner : recto et verso empilés, un toucher la retourne (dans les deux sens). */
/* Tant qu'aucune carte n'a été retournée, la carte « pivote » un peu une fois
   à l'affichage, pour montrer qu'elle se retourne (v2.20). */
const FLIP_SEEN = "iloveny.flipSeen";
const flipSeen = () => { try { return localStorage.getItem(FLIP_SEEN) === "1"; } catch { return true; } };

function flipCard(c, reversed, kicker, compact = false) {
  return `
    <div class="flip${compact ? " flip--compact" : ""}${flipSeen() ? "" : " flip--hint"}" role="button" tabindex="0" aria-pressed="false" aria-label="Carte ${esc(c.expr)} : toucher pour retourner">
      <div class="flip__inner">
        <div class="flip__face flip__face--front">
          <p class="kicker">${kicker}</p>
          ${front(c, reversed, compact)}
          <p class="flip__cue flip__cue--front"><span aria-hidden="true">↻</span> Touchez la carte pour la retourner</p>
        </div>
        <div class="flip__face flip__face--back" aria-hidden="true">
          <p class="kicker">Verso · ${esc(c.expr)}</p>
          ${back(c, reversed, compact)}
          <p class="flip__cue">Touchez pour revoir le recto ↻</p>
        </div>
      </div>
    </div>`;
}

/** Note d'une carte : Facile = boîte suivante ; Difficile = retour en boîte 1, revient demain. */
function rate(id, easy) {
  const box = stateOf(id)?.[0] || 0;
  if (!box) { const e = st(); todayNew(e); e.nd[1] += 1; }
  st().c[id] = easy ? [Math.min(5, box + 1), addDays(INTERVALS[Math.min(5, box + 1)])] : [1, addDays(1)];
  save();
}

/** Carte complète repliable (liste). */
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

/* ---------- Word on the Street (accueil) ---------- */
const home = { skipped: [] }; // cartes passées pendant cette visite (remises en fin de file)

function todayNew(e) {
  const today = dayStr();
  if (!Array.isArray(e.nd) || e.nd[0] !== today) e.nd = [today, 0, NEW_PER_DAY]; // [jour, nouvelles vues, plafond du jour]
  return e.nd;
}

/** File du jour : d'abord les cartes à revoir (les plus anciennes d'abord), puis quelques nouvelles. */
function homeQueue() {
  const today = dayStr();
  const list = cards();
  const due = list.filter((c) => { const s = stateOf(c.id); return s && s[1] <= today; })
    .sort((a, b) => stateOf(a.id)[1].localeCompare(stateOf(b.id)[1]) || a.id.localeCompare(b.id));
  const nd = todayNew(st());
  const fresh = list.map((c, i) => [c, (i * 97) % list.length]).sort((a, b) => a[1] - b[1]).map((x) => x[0])
    .filter((c) => !stateOf(c.id)).slice(0, Math.max(0, nd[2] - nd[1]));
  const q = [...due, ...fresh];
  const sk = home.skipped.filter((id) => q.some((c) => c.id === id));
  return [...q.filter((c) => !sk.includes(c.id)), ...sk.map((id) => q.find((c) => c.id === id))];
}

export function renderDayCard() {
  if (!cards().length) return "";
  const q = homeQueue();
  const c = q[0];
  let body;
  if (c) {
    const box = stateOf(c.id)?.[0] || 0;
    const reversed = st().rev && c.type !== "col" && box >= 3;
    body = `
      ${flipCard(c, reversed, `${q.length > 1 ? `${q.length} cartes aujourd'hui` : "Dernière carte du jour"} · ${esc(c.level)}${box ? ` · boîte ${box}/5` : " · nouvelle"}`, true)}
      <div class="flip-actions">
        <button class="btn btn--ghost" data-enh="hard" data-id="${esc(c.id)}">Difficile</button>
        <button class="btn btn--primary" data-enh="easy" data-id="${esc(c.id)}">Facile</button>
      </div>
      <p class="en-day__links">${q.length > 1 ? `<button class="linkish" data-enh="skip" data-id="${esc(c.id)}">Passer</button> · ` : ""}<a href="#r-anglais">Toutes les cartes →</a></p>`;
  } else {
    const more = cards().some((x) => !stateOf(x.id));
    body = `
      <p class="en-done">Fini pour aujourd'hui. Les cartes reviendront d'elles-mêmes, au bon moment.</p>
      ${more ? `<button class="btn btn--ghost btn--small" data-enh="more">5 nouvelles cartes de plus</button>` : ""}`;
  }
  return `
    <section class="en-day" id="en-day" aria-labelledby="en-day-title">
      <h2 class="en-day__title" id="en-day-title">${esc(DAY_TITLE)}</h2>
      ${body}
      ${c ? "" : `<div class="en-day__foot"><a href="#r-anglais">Toutes les cartes →</a></div>`}
    </section>`;
}

function redrawDay() {
  const el = document.getElementById("en-day");
  if (!el) return;
  el.outerHTML = renderDayCard();
  document.querySelector("#en-day .flip")?.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-enh]");
  if (!b || !b.closest("#en-day")) return;
  const id = b.dataset.id;
  switch (b.dataset.enh) {
    case "easy": case "hard": rate(id, b.dataset.enh === "easy"); home.skipped = home.skipped.filter((x) => x !== id); break;
    case "skip": home.skipped = [...home.skipped.filter((x) => x !== id), id]; break;
    case "more": todayNew(st())[2] += 5; save(); break;
    default: return;
  }
  redrawDay();
});

/* Retourner une carte (accueil et rubrique) : toucher la carte, ou Entrée / Espace. */
function toggleFlip(f) {
  const on = !f.classList.contains("is-flipped");
  f.classList.toggle("is-flipped", on);
  f.setAttribute("aria-pressed", String(on));
  f.querySelector(".flip__face--front").setAttribute("aria-hidden", String(on));
  f.querySelector(".flip__face--back").setAttribute("aria-hidden", String(!on));
  f.parentElement.classList.add("has-flipped"); // les boutons Facile / Difficile apparaissent
  f.classList.remove("flip--hint");
  try { localStorage.setItem(FLIP_SEEN, "1"); } catch { /* navigation privée : tant pis */ }
}
document.addEventListener("click", (e) => {
  const f = e.target.closest(".flip");
  if (!f || e.target.closest("button, a")) return; // « Écouter » ne retourne pas la carte
  toggleFlip(f);
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("flip")) { e.preventDefault(); toggleFlip(e.target); }
});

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
      <div class="en-review">
        ${flipCard(c, reversed, `Carte ${s.i + 1} sur ${s.queue.length} · ${esc(c.level)} · ${esc(TYPE_ONE[c.type])}`)}
        <div class="flip-actions">
          <button class="btn btn--ghost" data-en="again">Difficile</button>
          <button class="btn btn--primary" data-en="got">Facile</button>
        </div>
        <p class="hint flip-hint">Retournez la carte (autant de fois que vous voulez), puis : facile ou difficile ?</p>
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
    <p class="lede">Phrasal verbs, idioms, proverbes et collocations de niveau B2 à C2, en situation à New York. Recto : l'expression en contexte. Verso : l'explication en anglais. Touchez une carte pour la retourner.</p>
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
        ui.session = { queue: [...shuffle(due.map((c) => c.id)), ...shuffle(fresh.map((c) => c.id)).slice(0, NEW_PER_SESSION)], i: 0, retried: new Set() };
        return rerender();
      }
      case "got": case "again": {
        const id = s.queue[s.i];
        rate(id, t.dataset.en === "got");
        if (t.dataset.en === "again" && !s.retried.has(id)) { s.retried.add(id); s.queue.push(id); } // revue une fois en fin de séance
        s.i += 1;
        rerender();
        root.querySelector(".en-review, .en-start")?.scrollIntoView({ block: "nearest" });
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
  if (c) say(spoken(c));
});
