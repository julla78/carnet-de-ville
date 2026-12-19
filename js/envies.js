/* ==========================================================================
   Accueil (v2.52, demande de Julie : « l'accueil est fouillis ») :
   - la date du jour à New York ;
   - la carte Agenda à trois onglets : En ce moment, Bientôt, De saison
     (événements de js/agenda.js, adresses de saison), lien vers l'agenda de l'année ;
   - deux raccourcis colorés : Ce soir (3 questions, 3 idées) et Quel jour, quelle heure ? (Chercher pré-rempli) ;
   - la sélection « Amis de passage » (ouverte depuis « Faire visiter New York ») ;
   - le passeport de Mon Carnet.
   Retirés : Autour de moi (= onglet Carte), Cette semaine (= carte Agenda),
   Amis de passage (= famille « Faire visiter New York »).
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { allPlaces, ZONES, ref } from "./data.js";
import { carnet, peek, save } from "./store.js";
import { esc, mapsUrl, shareText, copyText } from "./util.js";
import { flagSvg, COUNTRIES, countryCodes } from "./flags.js";
import { bindAgenda, agendaLists, eventChip } from "./agenda.js";

const sheet = () => document.getElementById("sheet");
const SKIP = new Set(["Billets & loteries", "Supermarché", "Supermarché pas cher", "Supermarché bio", "Pharmacie & droguerie", "Grand magasin", "Déco & maison", "Ustensiles de cuisine"]);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const done = (p) => Boolean(peek(p.id)?.done);

/* ---------- Profils des lieux (déduits des données) ---------- */
const LOW = ["Café", "Restaurant", "Bar", "Bar à vin", "Bar à cocktails", "Librairie", "Bibliothèque", "Spa & piscine", "Boulangerie & pâtisserie", "Comptoir & street food", "Épicerie fine", "Papeterie & cadeaux"];
const HIGH = ["Plage", "Balade & itinéraire", "Danse & musique live"];
function energy(p) {
  if (HIGH.includes(p.placeType)) return "haute";
  if (LOW.includes(p.placeType)) return "basse";
  return "moyenne";
}
function timeNeeded(p) {
  const far = p.walk103 == null && ["Queens & Îles", "Harlem & Bronx"].includes(p.zone) && p.category === "Balades & Plages";
  if (far || p.placeType === "Plage") return "journée";
  if (["Musée & galerie", "Atelier & cours", "Parc & jardin", "Spa & piscine", "Danse & musique live", "Théâtre & scène", "Théâtre immersif", "Cours de théâtre & impro", "Salle de sport & piscine", "Balade & itinéraire"].includes(p.placeType)) return "demi";
  return "court";
}
function minPrice(p) {
  if (p.priceFlags?.free || /🆓|Gratuit/.test(p.price || "")) return 0;
  return p.priceFlags?.min ?? 2;
}

/* ---------- Saison en cours ---------- */
export function currentSeason(d = new Date()) {
  const m = d.getMonth();
  return m <= 1 || m === 11 ? "Hiver" : m <= 4 ? "Printemps" : m <= 7 ? "Été" : "Automne";
}
const SEASON_TYPES = {
  Hiver: ["Musée & galerie", "Spa & piscine", "Café", "Librairie", "Théâtre & scène", "Théâtre immersif", "Boulangerie & pâtisserie", "Danse & musique live"],
  Printemps: ["Parc & jardin", "Balade & itinéraire", "Friperie & vintage", "Marché & épicerie"],
  Été: ["Plage", "Parc & jardin", "Balade & itinéraire", "Spa & piscine"],
  Automne: ["Parc & jardin", "Balade & itinéraire", "Musée & galerie", "Café"],
};
function seasonal() {
  const s = currentSeason();
  const list = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !(p.tags || []).includes("Pour les amis") &&
    (p.seasons?.includes(s) || (!p.seasons?.length && SEASON_TYPES[s].includes(p.placeType))));
  // D'abord les adresses vraiment saisonnières (champ seasons), puis les types de lieux de la saison.
  const strict = list.filter((p) => p.seasons?.includes(s));
  return { s, list: [...shuffle(strict), ...shuffle(list.filter((p) => !strict.includes(p)))].slice(0, 10) };
}

/* ---------- Date en haut de l'accueil (v2.20) : le jour à New York, rien d'autre. ---------- */
export function renderIntro(d = new Date()) {
  let date;
  try {
    date = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long" }).format(d);
  } catch { date = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }
  return `<p class="intro__date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</p>`;
}


/* ---------- Carte Agenda (v2.52) : une seule carte, trois onglets ---------- */
let agTab = null; // onglet choisi pendant la visite (sinon : En ce moment s'il y a quelque chose)
export function renderAgendaCard() {
  const { now, soon } = agendaLists();
  const { s, list } = seasonal();
  const tabs = [
    ["now", "En ce moment", now.length, now.map(eventChip).join("") || `<p class="hint">Rien en cours aujourd'hui : regardez « Bientôt ».</p>`],
    ["soon", "Bientôt", soon.length, soon.slice(0, 6).map(eventChip).join("") || `<p class="hint">Rien d'annoncé dans les semaines qui viennent : l'agenda de l'année montre la suite.</p>`],
    ["season", `De saison`, list.length, list.map((p) => `
          <button class="strip__item" role="listitem" data-open="${esc(p.id)}">
            <span class="strip__name">${esc(p.name)}</span>
            <span class="strip__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc(p.cuisine || p.placeType || p.category)}</span>
          </button>`).join("")],
  ];
  const sel = agTab || (now.length ? "now" : "soon");
  return `
    <section class="agcard" aria-labelledby="agcard-title">
      <h2 class="agcard__title" id="agcard-title">Agenda</h2>
      <div class="agcard__tabs" role="tablist" aria-label="Agenda">
        ${tabs.map(([id, label, n]) => `<button class="agcard__tab" role="tab" id="agtab-${id}" aria-controls="agpanel-${id}" aria-selected="${id === sel}" tabindex="${id === sel ? 0 : -1}" data-agtab="${id}">${esc(label)}${id === "season" ? ` <small>${esc(s.toLowerCase())}</small>` : n ? ` <small>${n}</small>` : ""}</button>`).join("")}
      </div>
      ${tabs.map(([id, , , html]) => `<div class="agcard__panel" role="tabpanel" id="agpanel-${id}" aria-labelledby="agtab-${id}" ${id === sel ? "" : "hidden"}><div class="agcard__row" role="list">${html}</div></div>`).join("")}
      <a class="btn agenda-all" href="#agenda">📅 Tout l'agenda de l'année <span aria-hidden="true">→</span></a>
    </section>`;
}
function selectTab(root, id, focus) {
  agTab = id;
  root.querySelectorAll("[data-agtab]").forEach((t) => {
    const on = t.dataset.agtab === id;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  root.querySelectorAll(".agcard__panel").forEach((pnl) => { pnl.hidden = pnl.id !== `agpanel-${id}`; });
}

/* ---------- Raccourcis colorés (v2.52 : deux seulement, ils ne doublent ni la barre du bas ni l'Agenda) ---------- */
export function renderShortcuts() {
  return `
    <nav class="envies__grid envies__grid--two" aria-label="Raccourcis">
      <button class="envie envie--marigold" data-envie="tonight"><span class="envie__t">Ce soir · ce week-end</span><span class="envie__s">3 questions, 3 idées</span></button>
      <button class="envie envie--hibiscus" data-envie="quand"><span class="envie__t">Quel jour, quelle heure ?</span><span class="envie__s">Ce qui est ouvert au bon moment</span></button>
    </nav>`;
}

/* ---------- Feuilles ---------- */
function openSheet(html, bind) {
  sheet().innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">×</button>${html}</div>`;
  sheet().onclick = (e) => {
    if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
    bind?.(e);
  };
  if (!sheet().open) sheet().showModal();
}

function miniCard(p) {
  const fresh = !done(p);
  return `<button class="pick" data-open="${esc(p.id)}">
    <span class="kicker">${esc(p.placeType || p.category)}${fresh ? " · jamais testé" : ""}</span>
    <span class="pick__name">${esc(p.name)}</span>
    <span class="pick__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc([p.cuisine, hoodLabel(p), p.walk103 != null ? `≈ ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" · "))}</span>
  </button>`;
}

/* 1. Ce soir / ce week-end */
const Q = [
  ["energy", "Niveau d'énergie", [["basse", "Basse : cocon"], ["moyenne", "Moyenne : on bouge un peu"], ["haute", "Haute : on y va !"]]],
  ["time", "Temps disponible", [["court", "1 à 2 h"], ["demi", "Une demi-journée"], ["journée", "Toute la journée"]]],
  ["budget", "Budget", [["0", "Gratuit"], ["1", "Petit budget"], ["9", "On se fait plaisir"]]],
];
function tonight(answers = {}) {
  const step = Q.findIndex(([k]) => !(k in answers));
  if (step >= 0) {
    const [k, label, opts] = Q[step];
    return openSheet(`
      <span class="kicker">Question ${step + 1} sur 3</span>
      <h2 id="sheet-title">${esc(label)}</h2>
      <div class="choices">${opts.map(([v, l]) => `<button class="choice" data-k="${k}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>`,
    (e) => { const b = e.target.closest("[data-k]"); if (b) tonight({ ...answers, [b.dataset.k]: b.dataset.v }); });
  }
  const order = { court: 0, demi: 1, journée: 2 };
  const pool = allPlaces().filter((p) => !SKIP.has(p.placeType) && p.pins?.length &&
    energy(p) === answers.energy && order[timeNeeded(p)] <= order[answers.time] && minPrice(p) <= Number(answers.budget));
  const wide = pool.length >= 3 ? pool : allPlaces().filter((p) => !SKIP.has(p.placeType) && p.pins?.length && minPrice(p) <= Number(answers.budget) && order[timeNeeded(p)] <= order[answers.time]);
  const fresh = shuffle(wide.filter((p) => !done(p)));
  const seen = shuffle(wide.filter(done));
  const picks = [];
  const types = new Set();
  for (const p of [...fresh, ...seen]) {
    if (picks.length === 3) break;
    if (types.has(p.placeType) && picks.length < 2) continue; // de la variété
    picks.push(p); types.add(p.placeType);
  }
  openSheet(`
    <span class="kicker">Trois idées</span>
    <h2 id="sheet-title">Et pourquoi pas…</h2>
    <div class="picks">${picks.map(miniCard).join("") || `<p class="empty">Rien ne colle exactement : un autre tirage changera la donne.</p>`}</div>
    <div class="btn-row">
      <button class="btn btn--accent btn--small" data-again>Trois autres idées</button>
      <button class="btn btn--ghost btn--small" data-restart>Changer les réponses</button>
    </div>`,
  (e) => {
    if (e.target.closest("[data-again]")) return tonight(answers);
    if (e.target.closest("[data-restart]")) return tonight({});
    const o = e.target.closest("[data-open]"); if (o) openPlace(o.dataset.open);
  });
}

/* 2. Quel jour, quelle heure ? : ouvre Chercher avec le jour d'aujourd'hui (v2.24) */
let toSearch = () => {};
function quand() { toSearch(); }

/* 4. Amis de passage */
export function isFriendPick(id) { return carnet.friends?.includes(id); }
export function toggleFriendPick(id) {
  carnet.friends ||= [];
  carnet.friends = isFriendPick(id) ? carnet.friends.filter((x) => x !== id) : [...carnet.friends, id];
  save();
}
export function openFriends() {
  carnet.friends ||= [];
  const all = allPlaces();
  const chosen = carnet.friends.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  const ideas = all.filter((p) => !isFriendPick(p.id) && (p.tags || []).some((t) => ["Amis en visite", "Typique NY", "Entre amis", "Entre potes", "Jazz", "Théâtre"].includes(t))).slice(0, 8);
  openSheet(`<span class="kicker">Amis de passage</span>
    <h2 id="sheet-title">La sélection à partager</h2>
    <p class="hint">Ajoutez un lieu depuis sa fiche (« Pour les amis de passage ») ou ci-dessous.</p>
    <ul class="link-list">${chosen.map((p) => `<li><span>${esc(p.name)}</span><button class="btn btn--ghost btn--small" data-del="${esc(p.id)}" aria-label="Retirer">×</button></li>`).join("") || `<li class="hint">Sélection vide pour l'instant.</li>`}</ul>
    ${chosen.length ? `<div class="btn-row"><button class="btn btn--primary btn--small" data-share>Partager la sélection</button><button class="btn btn--ghost btn--small" data-copy>Copier le texte</button></div>` : ""}
    <h3 class="strip__title">Idées qui plaisent aux visiteurs</h3>
    <div class="choices">${ideas.map((p) => `<button class="choice choice--small" data-add="${esc(p.id)}">+ ${esc(p.name)}</button>`).join("")}</div>`,
  (e) => {
    const add = e.target.closest("[data-add]"), del = e.target.closest("[data-del]");
    if (add || del) { toggleFriendPick((add || del).dataset.add || (add || del).dataset.del); return openFriends(); }
    const text = chosen.map((p) => `• ${p.name}${p.address ? ` : ${p.address}` : ""}\n  ${mapsUrl(p.mapsQuery || p.address || p.name)}`).join("\n");
    if (e.target.closest("[data-share]")) return shareText({ title: "Mes adresses New York", text });
    if (e.target.closest("[data-copy]")) return copyText("Mes adresses New York\n" + text, "Sélection copiée");
  });
}

/* ---------- Passeport (Mon Carnet) ---------- */
export function renderPassport() {
  const all = allPlaces();
  const doneList = all.filter(done);
  const stamps = ZONES.map((z) => {
    const here = doneList.filter((p) => p.zone === z);
    return `<div class="stamp ${here.length ? "is-inked" : ""}">
      <span class="stamp__name">${esc(z.replace(" (103 St)", ""))}</span>
      ${here.length ? `<span class="stamp__places">${here.slice(0, 3).map((p) => esc(p.name.split(" (")[0])).join(" · ")}</span>` : ""}
    </div>`;
  }).join("");
  // Un tampon par pays : une fiche « IT+US » compte pour l'Italie et les États-Unis ; « INTL » ne compte pas.
  const codesOf = (p) => (p.country === "INTL" ? [] : countryCodes(p.country).filter((c) => c !== "US"));
  const countries = [...new Set(ref.places.flatMap(codesOf))];
  const flags = countries.map((c) => {
    const got = doneList.some((p) => codesOf(p).includes(c));
    return `<span class="passport__flag ${got ? "is-inked" : ""}" >${flagSvg(c)}<small>${esc(COUNTRIES[c]?.name || c)}</small></span>`;
  }).join("");
  return `
    <section class="panel passport">
      <h3>Passeport de New York</h3>
      <p class="hint">Un tampon s'imprime quand une adresse du quartier est marquée « déjà fait ».</p>
      <div class="stamps">${stamps}</div>
      <h3>Le tour du monde à table</h3>
      <div class="passport__flags">${flags}</div>
    </section>`;
}
/* ---------- Liaison ---------- */
let openPlace = () => {};
export function bindEnvies(root, open, search) {
  openPlace = open;
  if (search) toSearch = search;
  root.querySelectorAll("[data-envie]").forEach((b) => b.onclick = () => ({ tonight, quand })[b.dataset.envie]());
  bindAgenda(root);
  const card = root.querySelector(".agcard");
  if (!card) return;
  card.addEventListener("click", (e) => { const t = e.target.closest("[data-agtab]"); if (t) selectTab(card, t.dataset.agtab); });
  // Flèches gauche/droite entre les onglets (motif ARIA des onglets).
  card.addEventListener("keydown", (e) => {
    const t = e.target.closest("[data-agtab]"); if (!t || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const all = [...card.querySelectorAll("[data-agtab]")];
    const i = (all.indexOf(t) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length;
    selectTab(card, all[i].dataset.agtab, true); e.preventDefault();
  });
}
