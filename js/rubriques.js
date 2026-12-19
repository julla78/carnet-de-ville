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
  { id: "visite", title: "J'ai de la visite", color: "papaya", note: "Pour les amis de passage : le programme, les monuments et les quartiers à leur montrer." },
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
  { id: "spectacles", fam: "sortir", title: "Spectacles", lede: "Théâtre, stand-up, opéra, comédies musicales de Broadway (filtre « Comédie musicale »), et les loteries et places « rush » pour payer moins : cocher les loteries le matin, tenter TKTS l'après-midi.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Théâtre & Spectacles") },
  { id: "cinema", fam: "sortir", title: "Cinéma", lede: "Salles de quartier, classiques en 35 mm, festivals et dîner pendant le film.",
    groups: ["zone", "country", "status"], match: (p) => cat(p, "Cinéma") },
  { id: "sport", fam: "sortir", title: "Voir un match", lede: "Voir un match comme une New-Yorkaise : basket, baseball, basket de rue, avec les bons plans pour payer moins cher. Pour bouger soi-même, voir « Sport et activités ».",
    groups: ["placeType", "zone", "season", "country", "status"], match: (p) => cat(p, "Sport") && !type(p, "Course à pied") },
  { id: "musees", fam: "decouvrir", title: "Musées & art", lede: "Grands musées, petits musées secrets, galeries et la carte IDNYC qui en ouvre une trentaine gratuitement. Sur chaque fiche, un lien vers les expositions du moment.",
    groups: PLACES, match: (p) => cat(p, "Musées & Art") },
  { id: "balades", fam: "decouvrir", title: "Balades", lede: "À pied, à vélo, en ferry ou en train : New York sans voiture.", walks: true,
    groups: ["zone", "placeType", "season", "country", "status"], match: (p) => cat(p, "Balades & Plages") },
  { id: "parcs", fam: "decouvrir", title: "Parcs & plages", lede: "Central Park par zones, pique-niques, jardins et plages en métro.",
    groups: PLACES, match: (p) => type(p, "Parc & jardin", "Plage", "Central Park", "Pique-nique", "Activité en plein air") },
  { id: "escapades", fam: "decouvrir", title: "Escapades d'un à trois jours", lede: "Sans voiture, en train ou en bus : la vallée de l'Hudson pour une journée, la mer ou la montagne pour un week-end, Philadelphie, Washington ou Boston en trois jours. Chaque fiche donne le trajet depuis 103 St, le budget, quoi faire et quoi réserver.",
    groups: ["placeType", "season", "country", "status"], match: (p) => cat(p, "Escapades d'un jour") },
  { id: "voyage", fam: "decouvrir", title: "Voyage", lede: "Où partir selon la météo, au départ de New York, et la checklist pour ne rien oublier.", voyage: true },
  { id: "quartier", fam: "vivre", title: "Près de chez moi", lede: "Le quotidien autour de 103 St.",
    groups: FOOD, match: (p) => p.zone === "East Harlem & UES (103 St)" },
  { id: "courses", fam: "vivre", title: "Courses", lede: "Supermarchés (classiques, pas chers, bio), pharmacies et épiceries du monde. Les marchés fermiers ont leur rubrique.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => ((cat(p, "Courses & Monde") && !type(p, "Grand magasin", "Déco & maison", "Ustensiles de cuisine")) || type(p, "Marché & épicerie", "Épicerie fine", "Supermarché")) && !type(p, "Marché fermier", "Marché couvert") && p.id !== "r011" },
  { id: "marches", fam: "vivre", title: "Marchés fermiers", lede: "Les Greenmarkets de GrowNYC (fruits, légumes, fromages des fermes de la région) et les marchés couverts, jour par jour.",
    groups: ["zone", "season", "country", "status"], match: (p) => type(p, "Marché fermier", "Marché couvert") || p.id === "r011" },
  { id: "shopping", fam: "vivre", title: "Shopping", lede: "Friperies, librairies, papeteries, cadeaux, grands magasins, déco et cuisine à petits prix.",
    groups: PLACES, match: (p) => cat(p, "Librairies, Papeterie & Cadeaux") || type(p, "Friperie & vintage", "Déguisements", "Marché aux puces", "Grand magasin", "Déco & maison", "Ustensiles de cuisine") },
  { id: "fetes", fam: "vivre", title: "Fêtes & rituels", lede: "Les fêtes que vivent les Américains, et comment les New-Yorkais les célèbrent.", rituals: true },
  { id: "travail", fam: "vivre", title: "Productivité", lede: "Les théories pour s'organiser, se concentrer, passer à l'action, finir sa journée et apprendre, en cartes à retourner : d'abord ce que la recherche valide, puis des méthodes à tester sur soi.", guide: "travail", kw: "productivité travail organisation eisenhower pareto concentration procrastination mémoire révision" },
  { id: "travailler", fam: "vivre", title: "Travailler dehors", lede: "Cafés et bibliothèques où poser l'ordinateur : wifi, prises, calme.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Travailler") || has(p, "Travailler") },
  { id: "anglais", fam: "vivre", title: "Anglais", lede: "Flashcards B2 à C2 : phrasal verbs, idioms, proverbes et collocations, en situation à New York.", english: true },
  { id: "rencontres", fam: "vivre", title: "Rencontres", lede: "Se faire des amies : échanges de langues, lectures partagées, chorale, course en groupe, bénévolat. Et, à part et clairement signalées, des soirées pour les rencontres amoureuses (tag « Rencontres amoureuses »).",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Rencontres") || has(p, "Rencontres") },
  { id: "bien-etre", fam: "soin", title: "Bien-être", lede: "Massages (dont massages des pieds), spas, bains, saunas et piscines, avec les bons plans pour payer moins cher.",
    groups: PLACES, match: (p) => cat(p, "Spas & Piscines") || type(p, "Appli bon plan") },
  // v2.62 : la page Yoga quitte la barre du bas (remplacée par Ma boussole) et devient une rubrique de Soin.
  { id: "yoga", fam: "soin", title: "Yoga et sport à la maison", href: "#yoga", lede: "Des chaînes YouTube choisies : yoga, pilates, cardio, étirements.", kw: "yoga pilates cardio sport maison séance vidéo étirements" },
  { id: "boussole", fam: "soin", title: "Ma boussole", lede: "Ma météo du jour, mon tableau de rêves, les pages du matin et les rendez-vous créatifs, puis s'affirmer, oser et se sentir bien, d'après des études publiées. Tout reste sur ce téléphone.", guide: "boussole", kw: "humeur météo émotions rêves objectifs woop tableau vision board pages du matin artist way artist date créativité écrire affirmation de soi confiance estime bonheur gratitude dire non oser" },
  { id: "lire", fam: "soin", title: "Lire", lede: "Des sites pour choisir un roman en anglais ou en français : les incontournables, les plus lus, les nouveautés, des livres jeunesse par âge et où emprunter à New York.", guide: "lire", kw: "livres roman lecture bibliothèque best-sellers jeunesse enfants littérature jeunesse" },
  { id: "dormir", fam: "soin", title: "Dormir et apaiser le stress", lede: "Un rythme régulier, un meilleur sommeil, la méditation et des exercices simples pour les pensées qui tournent, d'après des sources de santé publique et de recherche. Rien ici ne remplace un professionnel de santé.", guide: "dormir", kw: "sommeil méditation pleine conscience stress rythme horaires relaxation respiration" },
  { id: "beaute", fam: "soin", title: "Beauté", lede: "Manucure, coiffure, sourcils au fil, épilation des jambes et des aisselles, et les applis pour payer moins : des adresses fiables et bien notées.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => cat(p, "Beauté") },
  { id: "cours", fam: "soin", title: "Sport et activités", lede: "Bouger et apprendre : course en groupe, boxe, self-défense, danse (salsa, tango, capoeira, afro), musique et chant, écriture, photo, cuisine, poterie, dessin, gravure, sculpture, boxe, self-défense, burlesque, théâtre pour comédiens confirmés, italien et portugais, bricolage, prise de parole, plus des lieux insolites autour du féminisme et de l'histoire des femmes : prix, format et niveau pour chaque cours. Les cours « En série » retrouvent le même groupe chaque semaine : c'est là que naissent les amitiés.",
    groups: PLACES, match: (p) => cat(p, "Cours & Ateliers") || type(p, "Corps & féminisme", "Histoire des femmes", "Course à pied") },
  /* ---- J'ai de la visite : pour les amis de passage (tools/visite.json), 3 rubriques (v2.52) ----
     Fusionnées : « Au fil des saisons » et « À conseiller aux amis » dans le programme,
     « Balades architecturales » dans les quartiers, les comédies musicales dans Spectacles,
     les marchés fermiers dans Vivre ici. Anciennes adresses : voir MERGED. */
  { id: "dix-jours", fam: "visite", title: "Programme clé en main", lede: "Un programme tout prêt pour des amis qui découvrent la ville, à faire en 3, 5, 7 ou 10 jours : un quartier par jour, ce qu'il faut réserver et les heures où c'est très fréquenté. En dessous : quoi faire selon la saison du séjour, et les bons plans pour eux.", visite: "programme" },
  { id: "monuments", fam: "visite", title: "Monuments & visites", lede: "Gratte-ciel, observatoires, ponts, musées, cathédrales et universités : prix, réservations et heures creuses.",
    groups: ["placeType", "zone", "country", "status"], match: (p) => has(p, "Incontournable") && !cat(p, "Restaurants & Cafés", "Sport") && !type(p, "Comédie musicale", "Marché fermier", "Marché couvert", "Marché & épicerie", "Marché aux puces", "Billets & loteries", "Épicerie fine") },
  { id: "quartiers", fam: "visite", title: "Quartiers & balades", lede: "Les quartiers à montrer pendant leur séjour, d'après Lonely Planet et le Routard, puis les balades à faire avec eux.", visite: "quartiers" },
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
export const MERGED = { "comedies-musicales": "spectacles", saisons: "dix-jours", "pour-amis": "dix-jours", "balades-archi": "quartiers" };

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
  dormir: ["🌙", "Rythme, sommeil, méditation"],
  yoga: ["🧘", "Yoga, pilates, cardio en vidéo"],
  boussole: ["🧭", "S'affirmer, oser, petits bonheurs"],
  fetes: ["🎉", "Les fêtes américaines, mois par mois"],
  quartier: ["🏠", "Le quotidien autour de 103 St"],
  courses: ["🛒", "Supermarchés, pharmacies, épiceries"],
  marches: ["🥕", "Greenmarkets, jour par jour"],
  anglais: ["💬", "Flashcards B2 à C2"],
  travailler: ["💻", "Cafés et bibliothèques, wifi, prises"],
  "bien-etre": ["💆‍♀️", "Massages, spas, bains, piscines"],
  beaute: ["💅", "Manucure, coiffure, épilation"],
  rencontres: ["🤝", "Amitiés, langues, lecture ; amour à part"],
  cours: ["🎨", "Course, boxe, danse, théâtre, art"],
  shopping: ["🛍️", "Friperies, librairies, déco"],
  "dix-jours": ["🗓️", "En 3, 5, 7 ou 10 jours"],
  monuments: ["🏙️", "Prix, réservations, heures creuses"],
  quartiers: ["🧭", "Les quartiers, puis les balades"],
};

export function renderGrid() {
  // v2.52 : grille compacte (icône, nom, et une ligne qui dit ce qu'on y trouve : Julie, « avec seulement le titre on ne sait pas »).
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
export function renderRubStrip(current) {
  return `<nav class="rubstrip" aria-label="Rubriques">
    <a class="rubstrip__home" href="#accueil" data-rub-home>← Accueil</a>
    ${RUBRIQUES.map((r) => `<a class="chip rubstrip__chip" href="${r.href || `#r-${r.id}`}" data-rub="${r.id}" ${r.id === current ? 'aria-current="page"' : ""}>${esc(r.title)}</a>`).join("")}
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
