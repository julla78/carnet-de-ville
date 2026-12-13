/* ==========================================================================
   « Envies » : des raccourcis pour donner envie de sortir, sans pression.
   - Ce soir / ce week-end : 3 questions (énergie, temps, budget) -> 3 lieux.
   - Surprends-moi : une carte à retourner.
   - Autour de moi : position calculée sur le téléphone, jamais envoyée.
   - Amis de passage : sélection partageable en texte.
   - Bientôt à New York : événements récurrents à venir (js/agenda.js).
   - De saison : fil mis en avant selon la saison en cours.
   - Passeport : tampons de quartiers et drapeaux, pour le plaisir de la collection.
   - Cette semaine : 3 idées (apprendre, sortir, manger) et un bouton pour
     choisir un jour et une heure, puis l'ajouter à son agenda (.ics).
   Aucun compteur à remplir, aucune série de jours, aucun rappel.
   ========================================================================== */
import { allPlaces, ZONES, ref } from "./data.js";
import { carnet, peek, save } from "./store.js";
import { esc, mapsUrl, shareText, copyText, toast } from "./util.js";
import { flagSvg, COUNTRIES, countryCodes } from "./flags.js";
import { renderAgendaStrip, bindAgenda } from "./agenda.js";
import { canEat } from "./filters.js";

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
  const list = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) &&
    (p.seasons?.includes(s) || (p.tags || []).includes("Nouveau") || (!p.seasons?.length && SEASON_TYPES[s].includes(p.placeType))));
  const fresh = list.filter((p) => (p.tags || []).includes("Nouveau"));
  return { s, list: [...fresh, ...shuffle(list.filter((p) => !fresh.includes(p)))].slice(0, 10) };
}

/* ---------- Date en haut de l'accueil (v2.20) : le jour à New York, rien d'autre. ---------- */
export function renderIntro(d = new Date()) {
  let date;
  try {
    date = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long" }).format(d);
  } catch { date = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }
  return `<p class="intro__date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</p>`;
}


/* ---------- Cette semaine : 3 idées et un créneau à caler ----------
   Les mêmes idées toute la semaine (tirage fixé par le numéro de semaine),
   « Trois autres idées » en propose d'autres. Décider d'avance du jour et de
   l'heure aide à passer à l'acte : le bouton prépare le rendez-vous (.ics). */
let weekShift = 0;
const tagged = (p, t) => (p.tags || []).includes(t);
function weekNumber(d = new Date()) { return Math.floor((d - new Date(2026, 0, 5)) / 6048e5); }
function seeded(list, seed) {
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return list.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
}
function weekPicks() {
  const s = currentSeason();
  const base = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !done(p) && !tagged(p, "Pour les amis") &&
    !tagged(p, "Incontournable") && p.placeType !== "Comédie musicale" && (!p.seasons?.length || p.seasons.includes(s)));
  const learn = base.filter((p) => p.category === "Cours & Ateliers");
  const seed = weekNumber() * 7 + weekShift;
  const groups = [
    ["Apprendre", [...learn.filter((p) => tagged(p, "En série")), ...learn]],   // les cours en série comptent double
    ["Sortir", base.filter((p) => ["Danse & Musique", "Théâtre & Spectacles", "Musées & Art", "Cinéma"].includes(p.category))],
    ["Manger", base.filter((p) => p.category === "Restaurants & Cafés" && canEat(p))],
  ];
  return groups.map(([k, list], i) => ({ k, p: seeded(list, seed + i * 101)[0] })).filter((x) => x.p);
}
function renderWeek() {
  const picks = weekPicks();
  return `<div class="week" id="week">
    <h3 class="strip__title">Cette semaine</h3>
    <div class="week__list">${picks.map(({ k, p }) => `
      <div class="week__item">
        <button class="pick" data-open="${esc(p.id)}">
          <span class="kicker">${esc(k)} · ${esc(p.cuisine || p.placeType || p.category)}</span>
          <span class="pick__name">${esc(p.name)}</span>
          <span class="pick__meta">${esc([p.zone, p.walk103 != null ? `≈ ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" · "))}</span>
        </button>
        <button class="btn btn--ghost btn--small week__plan" data-plan="${esc(p.id)}">📅 Je le cale</button>
      </div>`).join("")}</div>
    <button class="linklike week__again" data-week-again>Trois autres idées</button>
  </div>`;
}

/* Choisir un jour (7 prochains jours) et une heure, puis créer le fichier .ics. */
const WD = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
function slotsFor(d) {
  const w = d.getDay();
  if (w === 0 || w === 6) return ["11:00", "15:00", "19:00"];
  return w >= 4 ? ["17:30", "18:30", "19:30", "20:30"] : ["17:30", "18:30", "19:30"];
}
function plan(id, dayIdx = null) {
  const p = allPlaces().find((x) => x.id === id);
  if (!p) return;
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
  const d = dayIdx == null ? null : days[dayIdx];
  openSheet(`
    <span class="kicker">Je le cale</span>
    <h2 id="sheet-title">${esc(p.name)}</h2>
    ${p.hours ? `<p class="hint">Horaires : ${esc(p.hours)}</p>` : ""}
    <h3 class="strip__title">Quel jour ?</h3>
    <div class="chips">${days.map((x, i) => `<button class="chip" data-day="${i}" aria-pressed="${i === dayIdx}">${i === 0 ? "Aujourd'hui" : `${WD[x.getDay()]} ${x.getDate()}`}</button>`).join("")}</div>
    ${d ? `<h3 class="strip__title">À quelle heure ?</h3>
    <div class="chips">${slotsFor(d).map((t) => `<button class="chip" data-time="${t}">${t.replace(":", "h")}</button>`).join("")}</div>
    <p class="hint">Le fichier s'ouvre dans l'agenda du téléphone : il suffit de l'ajouter. Rien n'est envoyé.</p>` : ""}`,
  (e) => {
    const b = e.target.closest("[data-day]"); if (b) return plan(id, Number(b.dataset.day));
    const t = e.target.closest("[data-time]"); if (t && d) { slotIcs(p, d, t.dataset.time); sheet().close(); }
  });
}
function slotIcs(p, d, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const start = new Date(d); start.setHours(h, m, 0, 0);
  const end = new Date(start.getTime() + 2 * 3600e3);
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = (x) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const txt = (s) => String(s || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ILoveNY//Semaine//FR", "BEGIN:VEVENT",
    `UID:${p.id}-${stamp(start)}@iloveny`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${txt(p.name)}`, `LOCATION:${txt(p.address)}`,
    `DESCRIPTION:${txt([p.hours, p.booking, mapsUrl(p.mapsQuery || p.address || p.name)].filter(Boolean).join(" · "))}`,
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${p.id}.ics`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Rendez-vous créé : l'ouvrir pour l'ajouter à l'agenda.");
}

/* ---------- Rendu de la section d'accueil ---------- */
export function renderEnvies() {
  const { s, list } = seasonal();
  return `
    <section class="envies" aria-labelledby="envies-title">
      <h2 class="section-title" id="envies-title">Envie de quoi ?</h2>
      <div class="envies__grid">
        <button class="envie envie--marigold" data-envie="tonight"><span class="envie__t">Ce soir · ce week-end</span><span class="envie__s">3 questions, 3 idées</span></button>
        <button class="envie envie--hibiscus" data-envie="surprise"><span class="envie__t">Surprends-moi</span><span class="envie__s">Une carte à retourner</span></button>
        <button class="envie envie--jade" data-envie="near"><span class="envie__t">Autour de moi</span><span class="envie__s">À moins de 15 min à pied</span></button>
        <button class="envie envie--indigo" data-envie="friends"><span class="envie__t">Amis de passage</span><span class="envie__s">Une sélection à partager</span></button>
      </div>
      ${renderWeek()}
      ${renderAgendaStrip()}
      <h3 class="strip__title">De saison · ${esc(s.toLowerCase())}</h3>
      <div class="strip" role="list">
        ${list.map((p) => `
          <button class="strip__item" role="listitem" data-open="${esc(p.id)}">
            ${(p.tags || []).includes("Nouveau") ? `<span class="strip__new">Nouveau</span>` : ""}
            <span class="strip__name">${esc(p.name)}</span>
            <span class="strip__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc(p.cuisine || p.placeType || p.category)}</span>
          </button>`).join("")}
      </div>
    </section>`;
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
    <span class="pick__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc([p.cuisine, p.zone, p.walk103 != null ? `≈ ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" · "))}</span>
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

/* 2. Surprends-moi */
function surprise() {
  const pool = allPlaces().filter((p) => !SKIP.has(p.placeType) && !done(p));
  const p = pool[Math.floor(Math.random() * pool.length)];
  if (!p) return toast("Tout a déjà été testé : bravo, et place aux nouvelles adresses !");
  openSheet(`
    <span class="kicker">Surprends-moi</span>
    <div class="flip" data-flip tabindex="0" role="button" aria-label="Retourner la carte">
      <div class="flip__inner">
        <div class="flip__face flip__front"><span>I <b>♥</b> NY</span><small>Toucher pour retourner</small></div>
        <div class="flip__face flip__back">
          <span class="kicker">${esc(p.placeType || p.category)}</span>
          <span class="flip__name">${esc(p.name.split(" (")[0])}</span>
          <span class="pick__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc([p.cuisine, p.zone].filter(Boolean).join(" · "))}</span>
          ${p.about ? `<p>${esc(p.about)}</p>` : ""}
        </div>
      </div>
    </div>
    <div class="btn-row">
      <button class="btn btn--primary btn--small" data-open="${esc(p.id)}">Voir la fiche</button>
      <button class="btn btn--ghost btn--small" data-again>Une autre carte</button>
    </div>`,
  (e) => {
    if (e.target.closest("[data-flip]")) return e.target.closest("[data-flip]").classList.toggle("is-flipped");
    if (e.target.closest("[data-again]")) return surprise();
    const o = e.target.closest("[data-open]"); if (o) openPlace(o.dataset.open);
  });
  sheet().querySelector("[data-flip]").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.classList.toggle("is-flipped"); } };
}

/* 3. Autour de moi : calcul local, rien n'est envoyé */
function minutesFrom(lat, lng, p) {
  return Math.min(...p.pins.map((x) => {
    const dn = (x.lat - lat) * 111000, de = (x.lng - lng) * 111000 * Math.cos(lat * Math.PI / 180);
    return Math.round(Math.hypot(dn, de) * 1.3 / 80);
  }));
}
function near(origin) {
  if (!origin) {
    openSheet(`<span class="kicker">Autour de moi</span><h2 id="sheet-title">Où êtes-vous ?</h2>
      <p>La position reste sur ce téléphone : le calcul des distances se fait ici, rien n'est envoyé.</p>
      <div class="choices">
        <button class="choice" data-geo>Utiliser ma position</button>
        <button class="choice" data-home>Partir de la station 103 St</button>
      </div>`,
    (e) => {
      if (e.target.closest("[data-home]")) return near({ lat: 40.7906, lng: -73.9475, label: "la station 103 St" });
      if (!e.target.closest("[data-geo]")) return;
      if (!navigator.geolocation) return toast("Position indisponible sur cet appareil.");
      toast("Recherche de la position…");
      navigator.geolocation.getCurrentPosition(
        (pos) => near({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "votre position" }),
        () => toast("Position refusée ou indisponible : essayez « Partir de la station 103 St »."),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    });
    return;
  }
  const list = allPlaces().filter((p) => p.pins?.length && !SKIP.has(p.placeType))
    .map((p) => ({ p, m: minutesFrom(origin.lat, origin.lng, p) }))
    .filter((x) => x.m <= 15).sort((a, b) => a.m - b.m);
  openSheet(`<span class="kicker">Autour de ${esc(origin.label)}</span>
    <h2 id="sheet-title">À moins de 15 min à pied</h2>
    <p class="hint">Horaires affichés pour vérifier avant d'y aller ; les temps de marche sont approximatifs.</p>
    <ul class="near">${list.map(({ p, m }) => `
      <li><button class="near__item" data-open="${esc(p.id)}">
        <span class="near__min">${m}<small>min</small></span>
        <span><span class="pick__name">${esc(p.name)}</span>
        <span class="pick__meta">${esc([p.cuisine || p.placeType, done(p) ? "déjà fait" : "jamais testé"].filter(Boolean).join(" · "))}</span>
        ${p.hours ? `<span class="hint">${esc(p.hours)}</span>` : ""}</span>
      </button></li>`).join("") || `<li class="empty">Rien à moins de 15 min ici : la vue Carte montre les adresses les plus proches.</li>`}</ul>`,
  (e) => { const o = e.target.closest("[data-open]"); if (o) openPlace(o.dataset.open); });
}

/* 4. Amis de passage */
export function isFriendPick(id) { return carnet.friends?.includes(id); }
export function toggleFriendPick(id) {
  carnet.friends ||= [];
  carnet.friends = isFriendPick(id) ? carnet.friends.filter((x) => x !== id) : [...carnet.friends, id];
  save();
}
function friends() {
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
    if (add || del) { toggleFriendPick((add || del).dataset.add || (add || del).dataset.del); return friends(); }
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
export function bindEnvies(root, open) {
  openPlace = open;
  bindAgenda(root);
  root.querySelectorAll("[data-envie]").forEach((b) => b.onclick = () => ({ tonight, surprise, near, friends })[b.dataset.envie]());
  const week = root.querySelector("#week");
  if (week) week.addEventListener("click", (e) => {
    const pl = e.target.closest("[data-plan]"); if (pl) return plan(pl.dataset.plan);
    if (e.target.closest("[data-week-again]")) { weekShift += 1; week.outerHTML = renderWeek(); bindEnvies(root, openPlace); }
  });
}
