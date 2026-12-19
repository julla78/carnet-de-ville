/* ==========================================================================
   Rubriques : la liste de l'accueil, la rangée collée en haut de chaque
   rubrique, et la rubrique « Fêtes & rituels » (data/rituals.json).
   Pour ajouter une rubrique : une ligne dans RUBRIQUES (match = quelles fiches).
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { ref } from "./data.js";
import { esc } from "./util.js";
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
  { id: "visite", title: "Les incontournables", color: "papaya", note: "Pour les amis de passage : ce que font les touristes, à part de tes rubriques." },
];

export const RUBRIQUES = [
  { id: "bons-plans", fam: "sortir", title: "Bons plans new-yorkais", lede: "Ce que font les gens d'ici : gospel, stand-up, Central Park mode d'emploi, institutions et petits secrets.",
    groups: PLACES, match: (p) => has(p, "Bon plan new-yorkais") || cat(p, "Comme une New-Yorkaise") },
  { id: "manger", fam: "sortir", title: "Manger & boire", lede: "Restaurants, cafés, boulangeries, brunchs : on filtre par cuisine, sans gluten ou quartier.",
    groups: FOOD, match: (p) => cat(p, "Restaurants & Cafés") || type(p, "Café", "Boulangerie & pâtisserie") },
  { id: "soir", fam: "sortir", title: "Sortir le soir", lede: "Bars musicaux, salsa, jazz, stand-up et scènes ouvertes.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => (cat(p, "Danse & Musique") && !type(p, "Gospel (culte du dimanche)")) || type(p, "Bar musical", "Bar à cocktails", "Bar", "Bar à vin", "Stand-up & comédie", "Scène ouverte & récits") },
  { id: "hiphop", fam: "sortir", title: "Hip-hop & R&B", lede: "Pour danser soi-même (soirées R&B, roller, happy hours dansants), voir danser (battles, Amateur Night) et prendre des cours de hip-hop pour adultes, niveau intermédiaire ou tous niveaux. Les fêtes et battles de l'année sont dans l'Agenda de l'année.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => has(p, "Hip-hop & R&B") },
  { id: "spectacles", fam: "sortir", title: "Spectacles", lede: "Théâtre, stand-up, opéra, comédies musicales, et les loteries et places « rush » pour payer moins : cocher les loteries le matin, tenter TKTS l'après-midi.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Théâtre & Spectacles") },
  { id: "cinema", fam: "sortir", title: "Cinéma", lede: "Salles de quartier, classiques en 35 mm, festivals et dîner pendant le film.",
    groups: ["zone", "country", "status"], match: (p) => cat(p, "Cinéma") },
  { id: "sport", fam: "sortir", title: "Sport", lede: "Voir un match comme une New-Yorkaise (basket, baseball, avec les bons plans pour payer moins cher) et courir en groupe.",
    groups: ["placeType", "zone", "season", "country", "status"], match: (p) => cat(p, "Sport") },
  { id: "musees", fam: "decouvrir", title: "Musées & art", lede: "Grands musées, petits musées secrets, galeries et la carte IDNYC qui en ouvre une trentaine gratuitement. Sur chaque fiche, un lien vers les expositions du moment.",
    groups: PLACES, match: (p) => cat(p, "Musées & Art") },
  { id: "balades", fam: "decouvrir", title: "Balades", lede: "À pied, à vélo, en ferry ou en train : New York sans voiture.", walks: true,
    groups: ["zone", "placeType", "season", "country", "status"], match: (p) => cat(p, "Balades & Plages") },
  { id: "parcs", fam: "decouvrir", title: "Parcs & plages", lede: "Central Park par zones, pique-niques, jardins et plages en métro.",
    groups: PLACES, match: (p) => type(p, "Parc & jardin", "Plage", "Central Park", "Pique-nique", "Activité en plein air") },
  { id: "escapades", fam: "decouvrir", title: "Escapades d'un à trois jours", lede: "Sans voiture, en train ou en bus : la vallée de l'Hudson pour une journée, la mer ou la montagne pour un week-end, Philadelphie, Washington ou Boston en trois jours. Chaque fiche donne le trajet depuis 103 St, le budget, quoi faire et quoi réserver.",
    groups: ["placeType", "season", "country", "status"], match: (p) => cat(p, "Escapades d'un jour") },
  { id: "voyage", fam: "decouvrir", title: "Voyage", lede: "Où partir selon la météo, au départ de New York, et la checklist pour ne rien oublier.", voyage: true },
  { id: "lire", fam: "decouvrir", title: "Lire", lede: "Des sites pour choisir un roman en anglais ou en français : les incontournables, les plus lus, les nouveautés, la jeunesse par âge, et où emprunter à New York.", guide: "lire", kw: "livres roman lecture bibliothèque best-sellers jeunesse" },
  { id: "fetes", fam: "decouvrir", title: "Fêtes & rituels", lede: "Les fêtes que vivent les Américains, et comment les New-Yorkais les célèbrent.", rituals: true },
  { id: "quartier", fam: "vivre", title: "Près de chez moi", lede: "Le quotidien autour de 103 St.",
    groups: FOOD, match: (p) => p.zone === "East Harlem & UES (103 St)" },
  { id: "courses", fam: "vivre", title: "Courses & marchés", lede: "Supermarchés (classiques, pas chers, bio), pharmacies, épiceries du monde et marchés.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => (cat(p, "Courses & Monde") && !type(p, "Grand magasin", "Déco & maison", "Ustensiles de cuisine")) || type(p, "Marché & épicerie", "Épicerie fine", "Supermarché", "Marché fermier", "Marché couvert") },
  { id: "anglais", fam: "vivre", title: "Anglais", lede: "Flashcards B2 à C2 : phrasal verbs, idioms, proverbes et collocations, en situation à New York.", english: true },
  { id: "cuisiner", fam: "vivre", title: "Cuisiner", lede: "Des sites de recettes fiables : cuisine française, dîners rapides, équivalences avec les ingrédients d'ici, épices du monde et, si besoin, sans gluten.", guide: "cuisiner", kw: "cuisine recettes épices farine crème sans gluten" },
  { id: "travailler", fam: "vivre", title: "Travailler dehors", lede: "Cafés et bibliothèques où poser l'ordinateur : wifi, prises, calme.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Travailler") || has(p, "Travailler") },
  { id: "bien-etre", fam: "soin", title: "Bien-être", lede: "Massages (dont massages des pieds), spas, bains, saunas et piscines, avec les bons plans pour payer moins cher.",
    groups: PLACES, match: (p) => cat(p, "Spas & Piscines") || type(p, "Appli bon plan") },
  { id: "dormir", fam: "soin", title: "Dormir et apaiser le stress", lede: "Un rythme régulier, un meilleur sommeil, la méditation et des exercices simples pour les pensées qui tournent, d'après des sources de santé publique et de recherche. Rien ici ne remplace un professionnel de santé.", guide: "dormir", kw: "sommeil méditation pleine conscience stress rythme horaires relaxation respiration" },
  { id: "beaute", fam: "soin", title: "Beauté", lede: "Manucure, coiffure, sourcils au fil, épilation des jambes et des aisselles, et les applis pour payer moins : des adresses fiables et bien notées.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Beauté") },
  { id: "rencontres", fam: "soin", title: "Rencontres", lede: "Se faire des amies : échanges de langues, lectures partagées, chorale, course en groupe, bénévolat. Et, à part et clairement signalées, des soirées pour les rencontres amoureuses (tag « Rencontres amoureuses »).",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Rencontres") || has(p, "Rencontres") },
  { id: "cours", fam: "soin", title: "Cours & ateliers", lede: "Danse (salsa, tango, capoeira, afro), musique et chant, écriture, photo, cuisine, poterie, dessin, gravure, sculpture, boxe, self-défense, burlesque, théâtre pour comédiens confirmés, italien et portugais, bricolage, prise de parole, plus des lieux insolites autour du féminisme et de l'histoire des femmes : prix, format et niveau pour chaque cours. Les cours « En série » retrouvent le même groupe chaque semaine : c'est là que naissent les amitiés.",
    groups: PLACES, match: (p) => cat(p, "Cours & Ateliers") || type(p, "Corps & féminisme", "Histoire des femmes") },
  { id: "shopping", fam: "soin", title: "Shopping", lede: "Friperies, librairies, papeteries, cadeaux, grands magasins, déco et cuisine à petits prix.",
    groups: PLACES, match: (p) => cat(p, "Librairies, Papeterie & Cadeaux") || type(p, "Friperie & vintage", "Déguisements", "Marché aux puces", "Grand magasin", "Déco & maison", "Ustensiles de cuisine") },
  /* ---- Faire visiter New York : pour les amis de passage (tools/visite.json) ---- */
  { id: "dix-jours", fam: "visite", title: "Dix jours à New York", lede: "Un programme type pour des amis qui découvrent la ville : un quartier par jour, ce qu'il faut réserver et les heures où c'est très fréquenté.", visite: "programme" },
  { id: "monuments", fam: "visite", title: "Monuments & visites", lede: "Gratte-ciel, observatoires, ponts, musées, cathédrales et universités : prix, réservations et heures creuses.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => has(p, "Incontournable") && !cat(p, "Restaurants & Cafés", "Sport") && !type(p, "Comédie musicale", "Marché fermier", "Marché couvert", "Marché & épicerie", "Marché aux puces", "Billets & loteries", "Épicerie fine") },
  { id: "quartiers", fam: "visite", title: "Quartiers à voir", lede: "Tous les quartiers à montrer en dix jours, d'après Lonely Planet et le Routard, avec les balades et les adresses du guide.", visite: "quartiers" },
  { id: "balades-archi", fam: "visite", title: "Balades architecturales", lede: "", visite: "archi" },
  { id: "comedies-musicales", fam: "visite", title: "Comédies musicales", lede: "Les grands classiques de Broadway à l'affiche (décembre 2026) : lesquelles réserver longtemps avant, lesquelles tenter au TKTS ou en loterie.",
    groups: ["country", "status"], match: (p) => type(p, "Comédie musicale") },
  { id: "saisons", fam: "visite", title: "Au fil des saisons", lede: "Ce qu'on fait à New York selon la saison du séjour : cinéma en plein air l'été, sapins l'hiver, feuillages l'automne, cerisiers au printemps.", visite: "saisons" },
  { id: "pour-amis", fam: "visite", title: "À conseiller aux amis", lede: "Les bons plans qui ne te concernent pas (cartes jeunes des théâtres, avec une limite d'âge à 35 ou 40) et les tables où le sans gluten est impossible : à garder pour les amis.",
    groups: ["zone", "country", "status"], match: (p) => has(p, "Pour les amis") },
  { id: "marches", fam: "visite", title: "Marchés fermiers", lede: "Les Greenmarkets de GrowNYC (fruits, légumes, fromages des fermes de la région) et les marchés couverts, jour par jour.",
    groups: ["zone", "season", "country", "status"], match: (p) => type(p, "Marché fermier", "Marché couvert") || p.id === "r011" },
];

/* Fiches marquées « Pour les amis » (ex. cartes jeunes à limite d'âge) : hors des rubriques
   personnelles, regroupées dans « À conseiller aux amis ». */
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

/* ---------- Liste de l'accueil (v2.20) ----------
   Une famille = un bandeau de couleur ; une rubrique = une ligne lisible
   (icône, nom sur une ligne, ce qu'on y trouve). Des pastilles en tête
   mènent directement à chaque famille (sans toucher à l'adresse #). */
const LOOK = {
  "bons-plans": ["🗽", "Gospel, stand-up, petits secrets d'ici"],
  manger: ["🍜", "Restos, cafés, brunchs, sans gluten"],
  soir: ["🎷", "Jazz, salsa, bars musicaux"],
  hiphop: ["🎤", "Danser, battles, cours adultes"],
  spectacles: ["🎭", "Théâtre, opéra, loteries et places rush"],
  cinema: ["🎬", "Salles de quartier, 35 mm, festivals"],
  sport: ["🏀", "Matchs pas chers, course en groupe"],
  musees: ["🖼️", "Musées, galeries, carte IDNYC"],
  balades: ["🚶‍♀️", "À pied, à vélo, en ferry"],
  parcs: ["🌳", "Central Park, jardins, plages"],
  escapades: ["🚆", "En train ou en bus, sans voiture"],
  voyage: ["✈️", "Où partir au soleil, ma valise"],
  lire: ["📚", "Romans en anglais et en français, jeunesse"],
  cuisiner: ["🍳", "Recettes rapides, françaises, épices"],
  dormir: ["🌙", "Rythme, sommeil, méditation"],
  fetes: ["🎉", "Les fêtes américaines, mois par mois"],
  quartier: ["🏠", "Le quotidien autour de 103 St"],
  courses: ["🛒", "Supermarchés, pharmacies, épiceries"],
  anglais: ["💬", "Flashcards B2 à C2"],
  travailler: ["💻", "Cafés et bibliothèques, wifi, prises"],
  "bien-etre": ["💆‍♀️", "Massages, spas, bains, piscines"],
  beaute: ["💅", "Manucure, coiffure, épilation"],
  rencontres: ["🤝", "Amitiés, langues, lecture ; amour à part"],
  cours: ["🎨", "Danse, musique, photo, poterie, théâtre"],
  shopping: ["🛍️", "Friperies, librairies, déco"],
  "dix-jours": ["🗓️", "Le programme type, jour par jour"],
  monuments: ["🏙️", "Prix, réservations, heures creuses"],
  quartiers: ["🧭", "Les quartiers à montrer"],
  "balades-archi": ["🏛️", "Façades, gratte-ciel, styles"],
  "comedies-musicales": ["🎤", "Réserver ou tenter la loterie"],
  saisons: ["🍂", "Selon la saison du séjour"],
  marches: ["🥕", "Greenmarkets, jour par jour"],
  "pour-amis": ["🎁", "Bons plans pour les autres"],
};

export function renderGrid() {
  return `
    <section class="rublist" aria-labelledby="rublist-title">
      <h2 class="section-title" id="rublist-title">Mes rubriques</h2>
      <nav class="rublist__jump" aria-label="Aller à une famille de rubriques">
        ${FAMILIES.map((f) => `<button class="rublist__pill rublist--${f.color}" data-jump="fam-${f.id}">${esc(f.title)}</button>`).join("")}
      </nav>
      ${FAMILIES.map((f) => `
        <section class="rublist__fam rublist--${f.color}" id="fam-${f.id}" aria-labelledby="fam-${f.id}-t">
          <h3 class="rublist__title" id="fam-${f.id}-t">${esc(f.title)}</h3>${f.note ? `<p class="rublist__note">${esc(f.note)}</p>` : ""}
          ${RUBRIQUES.filter((r) => r.fam === f.id).map((r) => {
            const [icon, short] = LOOK[r.id] || ["•", ""];
            return `<a class="rubrow" href="#r-${r.id}" data-rub="${r.id}">
              <span class="rubrow__icon" aria-hidden="true">${icon}</span>
              <span class="rubrow__text"><span class="rubrow__name">${esc(r.title)}</span>${short ? `<span class="rubrow__short">${esc(short)}</span>` : ""}</span>
              <span class="rubrow__chev" aria-hidden="true">›</span>
            </a>`;
          }).join("")}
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
export function renderRubStrip(current) {
  return `<nav class="rubstrip" aria-label="Rubriques">
    <a class="rubstrip__home" href="#accueil" data-rub-home>← Accueil</a>
    ${RUBRIQUES.map((r) => `<a class="chip rubstrip__chip" href="#r-${r.id}" data-rub="${r.id}" ${r.id === current ? 'aria-current="page"' : ""}>${esc(r.title)}</a>`).join("")}
  </nav>`;
}

/** Fait apparaître la rubrique courante dans la rangée (sinon hors écran à droite). */
export function revealCurrent(root) {
  const cur = root.querySelector('.rubstrip [aria-current="page"]');
  cur?.scrollIntoView({ block: "nearest", inline: "center" });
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
  const pls = (r.places || []).map((pid) => ref.places.find((p) => p.id === pid)).filter(Boolean);
  return `
    <span class="kicker">Fêtes & rituels · ${esc(r.when)}</span>
    <h2 id="sheet-title">${esc(r.name)}</h2>
    <p class="sheet__desc">${esc(r.desc)}</p>
    ${r.tips?.length ? `<div class="fact"><div class="fact__label">Comment le vivre</div><ul class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${evs.length ? `<div class="fact"><div class="fact__label">À l'agenda</div>${evs.map((e) => `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">${esc(nextEdition(e).label || "")}</span></button>`).join("")}</div>` : ""}
    ${pls.length ? `<div class="fact"><div class="fact__label">Adresses</div>${pls.map((p) => `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(hoodLabel(p))}</span></button>`).join("")}</div>` : ""}
    <p class="hint">Mois : ${r.months.map((x) => MONTHS[x - 1]).join(", ")}.</p>`;
}
