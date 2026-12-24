/* ==========================================================================
   Rubriques : la liste de l'accueil, la rangée collée en haut de chaque
   rubrique, et la rubrique « Fêtes & rituels » (data/rituals.json).
   Pour ajouter une rubrique : une ligne dans RUBRIQUES (match = quelles fiches).
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { ref } from "./data.js";
import { esc } from "./util.js";
import { isBad } from "./store.js";
import { nextEdition } from "./agenda.js";

const has = (p, t) => (p.tags || []).includes(t);
const type = (p, ...list) => list.includes(p.placeType);
const cat = (p, ...list) => list.includes(p.category);

/** Groupes de filtres proposés selon le type de rubrique. */
const FOOD = ["service", "gf", "cuisine", "placeType", "zone", "walk", "season", "country", "status"];
const PLACES = ["placeType", "zone", "season", "country", "status"];

export const FAMILIES = [
  { id: "sortir", title: "Sortir", color: "hibiscus" },
  { id: "decouvrir", title: "Découvrir", color: "jade" },
  { id: "vivre", title: "Vivre ici", color: "marigold" },
  { id: "soin", title: "Prendre soin de moi", color: "indigo" },
  { id: "visite", title: "J'ai de la visite", color: "papaya" },
];

export const RUBRIQUES = [
  { id: "bons-plans", fam: "sortir", title: "Bons plans new-yorkais",
    groups: PLACES, match: (p) => has(p, "Bon plan new-yorkais") || cat(p, "Comme une New-Yorkaise") },
  { id: "manger", fam: "sortir", title: "Manger & boire", link: ["https://www.theinfatuation.com/new-york/guides/best-new-restaurants-new-york-2026", "The Infatuation", "Les meilleurs nouveaux restos de 2026, en anglais"],
    groups: FOOD, match: (p) => cat(p, "Restaurants & Cafés") || type(p, "Café", "Boulangerie & pâtisserie") },
  { id: "soir", fam: "sortir", title: "Sortir le soir",
    groups: ["placeType", "zone", "country", "status"], match: (p) => (cat(p, "Danse & Musique") && !type(p, "Gospel (culte du dimanche)")) || type(p, "Bar musical", "Bar à cocktails", "Bar", "Bar à vin", "Stand-up & comédie", "Scène ouverte & récits") },
  { id: "hiphop", fam: "sortir", title: "Hip-hop & R&B",
    groups: ["placeType", "zone", "country", "status"], match: (p) => has(p, "Hip-hop & R&B") },
  { id: "spectacles", fam: "sortir", title: "Spectacles", lede: "Loteries et places « rush » pour payer moins : cocher les loteries le matin, tenter TKTS l'après-midi.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Théâtre & Spectacles") },
  { id: "cinema", fam: "sortir", title: "Cinéma",
    groups: ["zone", "country", "status"], match: (p) => cat(p, "Cinéma") },
  { id: "sport", fam: "sortir", title: "Voir un match",
    groups: ["placeType", "zone", "season", "country", "status"], match: (p) => cat(p, "Sport") && !type(p, "Course à pied") },
  { id: "musees", fam: "decouvrir", title: "Musées & art", lede: "La carte IDNYC ouvre une trentaine de musées gratuitement.",
    groups: PLACES, match: (p) => cat(p, "Musées & Art") },
  { id: "balades", fam: "decouvrir", title: "Balades", walks: true,
    groups: ["zone", "placeType", "season", "country", "status"], match: (p) => cat(p, "Balades & Plages") },
  { id: "parcs", fam: "decouvrir", title: "Parcs & plages",
    groups: PLACES, match: (p) => type(p, "Parc & jardin", "Plage", "Central Park", "Pique-nique", "Activité en plein air") },
  { id: "escapades", fam: "decouvrir", title: "Escapades d'un à trois jours",
    groups: ["placeType", "season", "country", "status"], match: (p) => cat(p, "Escapades d'un jour") },
  { id: "voyage", fam: "decouvrir", title: "Voyage", voyage: true },
  { id: "courses", fam: "vivre", title: "Pratique",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Pratique") || ((cat(p, "Courses & Monde") && !type(p, "Grand magasin", "Déco & maison", "Ustensiles de cuisine")) || type(p, "Marché & épicerie", "Épicerie fine", "Supermarché")) && !type(p, "Marché fermier", "Marché couvert") && p.id !== "r011" },
  { id: "marches", fam: "vivre", title: "Marchés fermiers",
    groups: ["zone", "season", "country", "status"], match: (p) => type(p, "Marché fermier", "Marché couvert") || p.id === "r011" },
  { id: "shopping", fam: "vivre", title: "Shopping",
    groups: PLACES, match: (p) => cat(p, "Librairies, Papeterie & Cadeaux") || type(p, "Friperie & vintage", "Déguisements", "Marché aux puces", "Grand magasin", "Déco & maison", "Ustensiles de cuisine") },
  { id: "travail", fam: "vivre", title: "Productivité", guide: "travail", kw: "productivité travail organisation eisenhower pareto concentration procrastination mémoire révision" },
  { id: "travailler", fam: "vivre", title: "Travailler dehors",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Travailler") || has(p, "Travailler") },
  { id: "anglais", fam: "vivre", title: "Anglais", english: true },
  { id: "rencontres", fam: "vivre", title: "Rencontres",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Rencontres") || has(p, "Rencontres") },
  { id: "conversation", fam: "vivre", title: "L'art de la conversation", guide: "conversation", kw: "conversation small talk parler inconnus aborder relance questions compliment actualité actualités infos news newsletter sujets de conversation clés de l'actu politique présidentielle 2027 élection candidats voter france monde sciences débat" },
  { id: "bien-etre", fam: "soin", title: "Bien-être",
    groups: PLACES, match: (p) => cat(p, "Spas & Piscines") || type(p, "Appli bon plan") },
  // v2.62 : la page Yoga quitte la barre du bas (remplacée par Ma boussole) et devient une rubrique de Soin.
  { id: "yoga", fam: "soin", title: "Yoga et sport à la maison", href: "#yoga", kw: "yoga pilates cardio sport maison séance vidéo étirements" },
  { id: "boussole", fam: "soin", title: "Ma boussole", lede: "Tout reste sur ce téléphone.", guide: "boussole", kw: "humeur météo émotions rêves objectifs woop défi du jour exercices outils dire non compliment affirmer oser pages du matin artist way artist date créativité écrire affirmation de soi confiance estime bonheur gratitude dire non oser" },
  { id: "lire", fam: "soin", title: "Lire", guide: "lire", kw: "livres roman lecture bibliothèque best-sellers jeunesse enfants littérature jeunesse" },
  { id: "dormir", fam: "soin", title: "Dormir", guide: "dormir", kw: "sommeil dormir rythme circadien horloge interne horaires régularité repères lever coucher rêves cauchemars mémoire sieste insomnie" },
  { id: "beaute", fam: "soin", title: "Beauté",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Beauté") },
  { id: "cours", fam: "soin", title: "Sport et activités",
    groups: PLACES, match: (p) => cat(p, "Cours & Ateliers") || type(p, "Corps & féminisme", "Histoire des femmes", "Course à pied") },
  /* ---- J'ai de la visite : pour les amis de passage, 3 rubriques (v2.52) ----
     Fusionnées : « Au fil des saisons » et « À conseiller aux amis » dans le programme,
     « Balades architecturales » dans les quartiers, les comédies musicales dans Spectacles,
     les marchés fermiers dans Vivre ici. Anciennes adresses : voir MERGED. */
  { id: "dix-jours", fam: "visite", title: "Guide des visiteurs", visite: "programme" },
  { id: "monuments", fam: "visite", title: "Monuments & visites",
    groups: ["placeType", "zone", "country", "status"], match: (p) => has(p, "Incontournable") && !cat(p, "Restaurants & Cafés", "Sport") && !type(p, "Comédie musicale", "Marché fermier", "Marché couvert", "Marché & épicerie", "Marché aux puces", "Billets & loteries", "Épicerie fine") },
  { id: "quartiers", fam: "visite", title: "Quartiers & balades", visite: "quartiers" },
];

/* Fiches marquées « Pour les amis » (ex. cartes jeunes à limite d'âge) : hors des rubriques
   personnelles, regroupées dans « Dix jours à New York » › « Bons plans pour eux ». */
for (const r of RUBRIQUES) {
  if (!r.match || r.fam === "visite") continue;
  const m = r.match;
  r.match = (p) => !has(p, "Pour les amis") && m(p);
}

/* v2.25 : « Quand ? », prix et trajet dans toutes les rubriques, comme dans Chercher. */
for (const r of RUBRIQUES) {
  if (!r.groups) continue;
  r.groups = [...new Set(["when", ...r.groups.filter((g) => g !== "status"), "price", "trip", ...(r.groups.includes("status") ? ["status"] : [])])];
}

export const rubrique = (id) => RUBRIQUES.find((r) => r.id === id);

/** v2.52 : rubriques fusionnées → où elles vivent maintenant (les vieux liens #r-<id> continuent de marcher). */
export const MERGED = { actu: "conversation", "comedies-musicales": "spectacles", saisons: "dix-jours", "pour-amis": "dix-jours", "balades-archi": "quartiers" };

/* ---------- Liste de l'accueil (v2.20) ----------
   Une famille = un bandeau de couleur ; une rubrique = une ligne lisible
   (icône, nom sur une ligne, ce qu'on y trouve). Des pastilles en tête
   mènent directement à chaque famille (sans toucher à l'adresse #). */
const LOOK = {
  "bons-plans": ["🗽", "Gospel, stand-up, petits secrets d'ici"],
  manger: ["🍜", "Restos, cafés, brunchs, sans gluten"],
  soir: ["🎷", "Jazz, salsa, bars musicaux"],
  hiphop: ["🎤", "Danser, battles, cours adultes"],
  spectacles: ["🎭", "Théâtre, comédies musicales, opéra, loteries"],
  cinema: ["🎬", "Salles de quartier, 35 mm, festivals"],
  sport: ["🏀", "Basket, baseball, places pas chères"],
  musees: ["🖼️", "Musées, galeries, carte IDNYC"],
  balades: ["🚶‍♀️", "À pied, à vélo, en ferry"],
  parcs: ["🌳", "Central Park, jardins, plages"],
  escapades: ["🚆", "En train ou en bus, sans voiture"],
  voyage: ["✈️", "Où partir au soleil, ma valise"],
  lire: ["📚", "Romans en anglais et en français, jeunesse"],
  travail: ["🗂️", "S'organiser, se concentrer, retenir"],
  dormir: ["🌙", "Ma journée, horloge, rêves"],
  yoga: ["🧘", "Yoga, pilates, cardio en vidéo"],
  boussole: ["🧭", "S'affirmer, oser, petits bonheurs"],
  fetes: ["🎉", "Les fêtes américaines, mois par mois"],
  courses: ["🛒", "Courses, pharmacies, poste, pressing, clés"],
  marches: ["🥕", "Greenmarkets, jour par jour"],
  anglais: ["💬", "Flashcards B2 à C2"],
  travailler: ["💻", "Cafés et bibliothèques, wifi, prises"],
  "bien-etre": ["💆‍♀️", "Massages, spas, bains, piscines"],
  beaute: ["💅", "Manucure, coiffure, épilation"],
  rencontres: ["🤝", "Amitiés, langues, lecture ; amour à part"],
  conversation: ["🗣️", "Les clés de l'actu, ce que dit la recherche"],
  cours: ["🎨", "Course, boxe, danse, théâtre, art"],
  shopping: ["🛍️", "Friperies, librairies, déco"],
  "dix-jours": ["🗺️", "Coche, le guide se compose"],
  monuments: ["🏙️", "Prix, réservations, heures creuses"],
  quartiers: ["🧭", "Les quartiers, puis les balades"],
};

export function renderGrid() {
  // v2.52 : grille compacte.
  return `
    <section class="rublist" aria-labelledby="rublist-title">
      <h2 class="section-title" id="rublist-title">Mes rubriques</h2>
      ${FAMILIES.map((f) => `
        <section class="homefam rublist--${f.color}" id="fam-${f.id}" aria-labelledby="fam-${f.id}-t">
          <h3 class="homefam__title" id="fam-${f.id}-t">${esc(f.title)}</h3>${f.note ? `<p class="homefam__note">${esc(f.note)}</p>` : ""}
          <div class="homegrid">
          ${RUBRIQUES.filter((r) => r.fam === f.id).map((r) => {
            const [icon, short] = LOOK[r.id] || ["•", ""];
            return `<a class="hometile" href="${r.href || `#r-${r.id}`}" data-rub="${r.id}" ${short ? `` : ""}>
              <span class="hometile__icon" aria-hidden="true">${icon}</span>
              <span class="hometile__name">${esc(r.title)}</span>${short ? `<span class="hometile__short">${esc(short)}</span>` : ""}
            </a>`;
          }).join("")}
          </div>
        </section>`).join("")}
    </section>`;
}

/* Pastilles : défilement jusqu'à la famille (le # sert au routage, on n'y touche pas). */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-jump]");
  if (!b) return;
  const target = document.getElementById(b.dataset.jump);
  if (!target) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  target.querySelector(".rubrow")?.focus({ preventScroll: true });
});

/* ---------- Rangée collée en haut d'une rubrique ---------- */
/* v2.84 :
   le bouton Retour ne défile plus avec la rangée (avant, « ← Accueil » sortait de l'écran
   dès qu'on centrait la rubrique courante) et il ramène à la page d'où l'on vient.
   app.js fournit la page précédente avec setBackTarget ; sans page précédente, on retombe sur l'accueil. */
let backTarget = null; // { label } ou null
export function setBackTarget(t) { backTarget = t; }
export function renderBackButton(fallbackHome) {
  if (backTarget) return `<button type="button" class="backbtn" data-goback aria-label="Retour à ${esc(backTarget.label)}"><span class="backbtn__arrow" aria-hidden="true">‹</span><span class="backbtn__label">${esc(backTarget.label)}</span></button>`;
  return fallbackHome ? `<a class="backbtn" href="#accueil" aria-label="Retour à l'accueil"><span class="backbtn__arrow" aria-hidden="true">‹</span><span class="backbtn__label">Accueil</span></a>` : "";
}

export function renderRubStrip(current) {
  return `<nav class="rubstrip" aria-label="Rubriques">
    ${renderBackButton(true)}
    <div class="rubstrip__row">
    ${RUBRIQUES.map((r) => `<a class="chip rubstrip__chip" href="${r.href || `#r-${r.id}`}" data-rub="${r.id}" ${r.id === current ? 'aria-current="page"' : ""}>${esc(r.title)}</a>`).join("")}
    </div>
  </nav>`;
}

/** Fait apparaître la rubrique courante dans la rangée (sinon hors écran à droite), sans faire bouger la page. */
export function revealCurrent(root) {
  const row = root.querySelector(".rubstrip__row");
  const cur = row?.querySelector('[aria-current="page"]');
  if (cur) row.scrollLeft = cur.offsetLeft - row.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2;
}

/* ---------- Fêtes & rituels ---------- */
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** Rituels triés à partir du mois en cours. */
function rituals() {
  const m = new Date().getMonth() + 1;
  const dist = (r) => Math.min(...r.months.map((x) => (x - m + 12) % 12));
  return [...(ref.rituals || [])].sort((a, b) => dist(a) - dist(b));
}

export function renderRituals() {
  const m = new Date().getMonth() + 1;
  return `<div class="rituals">${rituals().map((r) => `
    <button class="ritual ${r.months.includes(m) ? "is-now" : ""}" data-ritual="${esc(r.id)}">
      <span class="kicker">${r.months.includes(m) ? "En ce moment · " : ""}${esc(r.when)}</span>
      <span class="ritual__name">${esc(r.name)}</span>
      <span class="ritual__desc">${esc(r.desc)}</span>
    </button>`).join("")}</div>`;
}

/** Fiche d'un rituel : description, conseils, événements et lieux liés. */
export function ritualSheet(id) {
  const r = (ref.rituals || []).find((x) => x.id === id);
  if (!r) return "";
  const evs = (r.events || []).map((eid) => (ref.events || []).find((e) => e.id === eid)).filter(Boolean);
  const pls = (r.places || []).map((pid) => ref.places.find((p) => p.id === pid)).filter((p) => p && !isBad(p.id));
  return `
    <span class="kicker">Fêtes & rituels · ${esc(r.when)}</span>
    <h2 id="sheet-title">${esc(r.name)}</h2>
    <p class="sheet__desc">${esc(r.desc)}</p>
    ${r.tips?.length ? `<div class="fact"><div class="fact__label">Comment le vivre</div><ul class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${evs.length ? `<div class="fact"><div class="fact__label">À l'agenda</div>${evs.map((e) => `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">${esc(nextEdition(e).label || "")}</span></button>`).join("")}</div>` : ""}
    ${pls.length ? `<div class="fact"><div class="fact__label">Adresses</div>${pls.map((p) => `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(hoodLabel(p))}</span></button>`).join("")}</div>` : ""}
    <p class="hint">Mois : ${r.months.map((x) => MONTHS[x - 1]).join(", ")}.</p>`;
}
