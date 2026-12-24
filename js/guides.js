/* ==========================================================================
   Rubriques-guides : « Dormir », « Lire », « Ma boussole », « Productivité »,
   « L'art de la conversation » (contenu dans js/conversation.js),
   « L'actu en 3 minutes » (contenu dans js/actu.js).
   Des encadrés de sites vérifiés, rangés en sous-parties ; un bandeau
   glissant de boutons montre une sous-partie à la fois.
   - Tout le texte est fixe (aucune donnée extérieure injectée en HTML).
   - Sources : sites officiels ou académiques, cités sous chaque conseil.
     Liens vérifiés le 19 déc. 2026.
   - Dormir (v2.70) n'écrit plus aucune heure : une horloge à une aiguille
     montre le moment de la journée. La saisie du lever et du coucher vit dans
     Ma boussole (carnet.reperes reste lu par la sauvegarde).
   ========================================================================== */
import { carnet, save } from "./store.js";
import { esc, safeUrl } from "./util.js";
import { ref } from "./data.js";
import { conversationParts } from "./conversation.js";
import { actuParts, onActuClick } from "./actu.js";
import { renderOutils, renderDefi, onExoClick, onOutilsInput, onOutilsChange, openSos } from "./exercices.js";
import { renderMinute, onMinuteClick } from "./minute.js";
import { renderHumeur, renderBoard, renderCreer, fillBoard, saveNote, onClick as bousClick, onChange as bousChange } from "./boussole.js";

/* ---------- Briques d'affichage ---------- */
/** Un site : { name, tag, url, lang, points[] }. */
const site = (s) => `
  <a class="gsite gsite--${s.tone || "jade"}" href="${s.url}" target="_blank" rel="noopener noreferrer">
    <span class="gsite__strip" aria-hidden="true"></span>
    <span class="gsite__body">
      <span class="gsite__tag">${s.tag}${s.lang ? ` <span class="gsite__lang">${s.lang}</span>` : ""}</span>
      <span class="gsite__name">${s.name}</span>
      ${s.points?.length ? `<ul class="gsite__points">${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>` : ""}
      <span class="gsite__go">Ouvrir ↗</span>
    </span>
  </a>`;

/** Un encadré de conseils : { title, items[], src }. */
const tips = (t) => `
  <div class="gtips">
    <h4 class="gtips__title">${t.title}</h4>
    <ul class="gtips__list">${t.items.map((i) => `<li>${i}</li>`).join("")}</ul>
    ${t.src ? `<p class="gtips__src">Sources : ${t.src}</p>` : ""}
  </div>`;

/** Un lieu de l'appli (ouvre la fiche) ou une autre rubrique. */
const fiche = (id, label, meta) => `<button class="pick" data-open="${id}"><span class="pick__name">${label}</span><span class="pick__meta">${meta}</span></button>`;
const rub = (id, label) => `<a class="glink" href="#r-${id}">${label} ›</a>`;

/** Un lieu hors fiches (adresse + itinéraire Google Maps). */
const lieu = (l) => `
  <div class="glieu">
    <h4 class="glieu__name">${l.name}</h4>
    <p class="glieu__addr">${l.addr}</p>
    <ul class="gsite__points">${l.points.map((p) => `<li>${p}</li>`).join("")}</ul>
    <p class="glieu__links"><a href="${l.url}" target="_blank" rel="noopener noreferrer">Site ↗</a> · <a href="https://www.google.com/maps/dir/?api=1&amp;travelmode=transit&amp;destination=${encodeURIComponent(l.dest)}" target="_blank" rel="noopener noreferrer">Itinéraire ↗</a></p>
  </div>`;

const sites = (list) => `<div class="gsites">${list.map(site).join("")}</div>`;
const intro = (t) => `<p class="gintro">${t}</p>`;

/* ==========================================================================
   1. Dormir (v2.70, refonte du 19 déc.)
   - « Ma journée en frise » : du lever à la
     nuit, chaque carte est posée à son heure. Cinq ancres de la journée
     (lever, première vraie conversation, début du travail, dîner,
     coucher) sont encadrées : ce qui compte, c'est la régularité d'un
     jour à l'autre, pas l'heure idéale. Aucune heure écrite.
   - « Ce que dit la recherche » : carrousels de cartes à retourner, une
     donnée courte au recto, l'explication et la source (Auteur, année) au
     verso. 🔬 = établi ; 🧪 = piste à confirmer. Aucun conseil sans étude.
   - Ce qui apaise le stress (méditer, pensées) vit dans Ma boussole.
   Liens vérifiés le 19 déc. 2026.
   ========================================================================== */
const A = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const PM = (id) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
const PMQ = (title) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(title)}`;
const NINDS = "https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-understanding-sleep";
const S = {
  monk: A(PMQ("The Social Rhythm Metric. An instrument to quantify the daily rhythms of life"), "Monk et coll., 1990"),
  windred: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/", "Windred et coll., 2024"),
  phillips: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5468315/", "Phillips et coll., 2017"),
  wright: A(PM(23910656), "Wright et coll., 2013"),
  brooks: A(PM(16796222), "Brooks et Lack, 2006"),
  drake: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3805807/", "Drake et coll., 2013"),
  stutz: A(PM(30374942), "Stutz et coll., 2019"),
  kredlow: A(PMQ("The effects of physical activity on sleep: a meta-analytic review"), "Kredlow et coll., 2015"),
  ebrahim: A(PM(23347102), "Ebrahim et coll., 2013"),
  chang: A(PM(25535358), "Chang et coll., 2015"),
  gooley: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3047226/", "Gooley et coll., 2011"),
  scullin: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5758411/", "Scullin et coll., 2018"),
  watson: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/", "Watson et coll., 2015"),
  morin: A(PMQ("Psychological and behavioral treatment of insomnia: update of the recent evidence (1998-2004)"), "Morin et coll., 2006"),
  czeisler: A(PM(10381883), "Czeisler et coll., 1999"),
  roenneberg: A(PMQ("A marker for the end of adolescence"), "Roenneberg et coll., 2004"),
  wittmann: A(PM(16687322), "Wittmann et coll., 2006"),
  ninds: A(NINDS, "NIH, 2025"),
  vandongen: A(PM(12683469), "Van Dongen et coll., 2003"),
  xie: A(PMQ("Sleep drives metabolite clearance from the adult brain"), "Xie et coll., 2013"),
  diekelmann: A("https://www.nature.com/articles/nrn2762", "Diekelmann et Born, 2010"),
  wilson: A(PM(8036517), "Wilson et McNaughton, 1994"),
  yoo: A(PM(17956744), "Yoo et coll., 2007"),
  helm: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3237718/", "van der Helm et coll., 2011"),
  dement: A(PMQ("The relation of eye movements during sleep to dream activity: an objective method for the study of dreaming"), "Dement et Kleitman, 1957"),
  siclari: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5462120/", "Siclari et coll., 2017"),
  nielsen: A(PMQ("Immediate and delayed incorporations of events into dreams: further replication and implications for dream function"), "Nielsen et coll., 2004"),
  morgenthaler: A(PM(29852917), "Morgenthaler et coll., 2018"),
  saunders: A(PM(27337287), "Saunders et coll., 2016"),
  depner: A(PM(30827911), "Depner et coll., 2019"),
  sandstrom: A(PMQ("Social interactions and well-being: the surprising power of weak ties"), "Sandstrom et Dunn, 2014"),
  epley: A(PM(25019381), "Epley et Schroeder, 2014"),
  harvey: A(PM(12186352), "Harvey, 2002"),
  carney: A("https://doi.org/10.1207/s15402010bsm0401_2", "Carney et Waters, 2006"),
  margraf: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC4783111/", "Margraf et coll., 2016"),
  lyall: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC6154782/", "Lyall et coll., 2018"),
  burkhart: A(PM(20030543), "Burkhart et Phelps, 2009"),
};

/* Les cartes de la frise (h = moment typique, pour la petite horloge). Au verso :
   la raison scientifique de chaque repère, avec son badge et sa source. */
const OK = "ok", PISTE = "piste";
const FRISE = [
  { k: "lever", e: "👁️", tone: "marigold", h: 7,
    t: "Lever", i: "À peu près à la même heure, week-end compris.",
    facts: [
      [OK, "Des horaires réguliers d'un jour à l'autre sont liés à une meilleure santé, plus encore que le nombre d'heures dormies.", `${S.windred}, ${S.phillips}`],
      [OK, "On ne rattrape pas son sommeil le week-end : dormir plus le samedi et le dimanche n'a pas effacé les effets d'une semaine de nuits courtes, revenus dès le lundi. Et la grasse matinée décale l'horloge, comme un petit décalage horaire.", `${S.depner}, ${S.wittmann}`],
    ] },
  { k: "lumiere", e: "☀️", tone: "marigold", h: 7.5,
    t: "Lumière du matin", i: "Dehors, même par temps gris.",
    facts: [
      [OK, "La lumière du jour, même nuageuse, est bien plus forte qu'une lampe. C'est le réglage le plus puissant de l'horloge interne.", S.wright],
      [OK, "Une semaine de camping, au rythme du soleil et sans lumière artificielle, a avancé l'horloge d'environ deux heures : on avait sommeil plus tôt, et on se réveillait plus facilement.", S.wright],
    ] },
  { k: "contact", e: "💬", tone: "jade", h: 8,
    t: "Première vraie conversation", i: "Un café, un appel avec quelqu'un. Pas un simple message.",
    facts: [
      [OK, "Les rendez-vous de la journée avec les autres servent aussi de repères à l'horloge, en plus de la lumière.", S.monk],
      [OK, "La recherche compte un repère comme tenu quand il est vécu à 45 minutes près de son heure habituelle : pas besoin d'être exacte à la minute.", S.monk],
      [OK, "Dans quatre pays, les personnes aux journées les plus régulières avec les autres avaient une meilleure santé mentale et moins d'anxiété.", S.margraf],
    ] },
  { k: "debut", e: "💼", tone: "jade", h: 9,
    t: "Début du travail", i: "Ou la première activité, le week-end.",
    facts: [
      [OK, "Commencer le travail, ou sa première activité, vers la même heure chaque jour fait partie des cinq repères suivis par la recherche sur les rythmes du quotidien.", S.monk],
      [OK, "Être du matin ou du soir est en partie inné. Quand on peut choisir, caler les tâches qui demandent de l'attention sur ses heures les plus vives.", S.roenneberg],
    ] },
  { k: "sieste", e: "💤", tone: "jade", h: 14,
    t: "Une sieste ?", i: "10 minutes, en début d'après-midi.",
    facts: [
      [OK, "Une sieste de 10 minutes a redonné de la vigilance pendant plus de deux heures.", S.brooks],
      [OK, "5 minutes ne suffisent pas. À 30 minutes, on se réveille d'abord groggy, et la sieste peut retarder le sommeil du soir.", S.brooks],
    ] },
  { k: "cafe", e: "☕", tone: "hibiscus", h: 16,
    t: "Dernier café", i: "Au moins 6 heures avant de dormir.",
    facts: [
      [OK, "Un café fort pris 6 heures avant le coucher fait encore perdre près d'une heure de sommeil, sans que les personnes s'en rendent compte.", S.drake],
    ] },
  { k: "contact2", e: "📞", tone: "jade", h: 16.5, link: "bous-contact", go: "Dans Ma boussole",
    t: "Parler à quelqu'un", i: "Pas encore parlé à quelqu'un aujourd'hui ? Un appel, un cours, un café au comptoir.",
    facts: [
      [OK, "Les jours où l'on échange davantage, même brièvement, avec des connaissances (le barista, une voisine, un camarade de cours), l'humeur est meilleure.", S.sandstrom],
      [OK, "Dans les transports, ceux qu'on a invités à parler à un inconnu ont trouvé le trajet plus agréable que ceux restés seuls, alors qu'ils s'attendaient au contraire.", S.epley],
      [OK, "Des contacts réguliers d'un jour à l'autre vont avec une meilleure santé mentale.", S.margraf],
    ] },
  { k: "bouger", e: "👟", tone: "jade", h: 18,
    t: "Bouger", i: "Le soir aussi, si l'effort finit au moins 1 h avant le coucher.",
    facts: [
      [OK, "L'activité physique aide à mieux dormir, même une seule séance dans la journée.", S.kredlow],
      [OK, "Le sport du soir ne gêne pas le sommeil, sauf un effort très intense qui finit moins d'une heure avant le coucher.", S.stutz],
      [OK, "Chez 91 000 personnes, des journées actives et des nuits calmes, bien contrastées, allaient avec une humeur plus stable et plus de bien-être.", S.lyall],
    ],
    more: `${rub("balades", "Balades")} · <a class="glink" href="#yoga">Bouger ›</a>` },
  { k: "diner", e: "🍽️", tone: "hibiscus", h: 20,
    t: "Dîner", i: "À heure fixe, sans alcool si possible.",
    facts: [
      [OK, "Le dîner est l'un des cinq repères du quotidien suivis par la recherche : à heure à peu près fixe, il aide l'horloge.", S.monk],
      [OK, "L'alcool fait s'endormir plus vite, mais rend la seconde moitié de la nuit plus agitée et moins reposante.", S.ebrahim],
    ] },
  { k: "ecrans", e: "📵", tone: "indigo", h: 22,
    t: "Écrans posés", i: "Lumière basse, une heure avant.",
    facts: [
      [OK, "Lire sur une tablette le soir : il a fallu environ 10 minutes de plus pour s'endormir qu'avec un livre papier, et on était moins alerte le lendemain matin.", S.chang],
      [OK, "Même la lumière ordinaire d'un salon, le soir, a retardé la mélatonine, l'hormone du sommeil, chez presque tous les participants.", S.gooley],
      [PISTE, "Des lunettes à verres ambrés portées 3 heures avant le coucher ont amélioré le sommeil et l'humeur en trois semaines, dans un petit essai.", S.burkhart],
    ] },
  { k: "noter", e: "📝", tone: "indigo", h: 22.5,
    t: "Vider sa tête", i: "Écrire la liste de demain, 5 minutes.",
    facts: [
      [OK, "Écrire 5 minutes la liste des tâches du lendemain a fait s'endormir plus vite que noter ce qui était déjà fait.", S.scullin],
      [OK, "Plus la liste était précise, plus l'endormissement était rapide.", S.scullin],
    ] },
  { k: "coucher", e: "🛏️", tone: "night", h: 23,
    t: "Coucher", i: "À peu près à la même heure, pour au moins 7 heures de nuit.",
    facts: [
      [OK, "Les sociétés savantes du sommeil recommandent au moins 7 heures par nuit à un adulte, pas forcément 8 : le besoin varie d'une personne à l'autre.", S.watson],
      [OK, "On ne s'habitue pas à dormir peu : après deux semaines à 6 heures par nuit, l'attention baissait autant qu'après une nuit blanche, alors qu'on se sentait seulement un peu fatiguée.", S.vandongen],
      [OK, "Une nuit blanche fait réagir le cerveau environ 60 % plus fort aux images négatives : protéger ses nuits, même en voyage ou en période de fêtes.", S.yoo],
    ] },
  { k: "boucle", e: "🌀", tone: "night", h: 23.5, sos: "boucle", go: "Ouvrir l'exercice",
    t: "Ça tourne en boucle ?", i: "L'exercice guidé, pas à pas, dans Ma boussole.",
    facts: [
      [OK, "Les pensées qui tournent au coucher entretiennent les nuits difficiles. Surveiller son sommeil, regarder l'heure, s'inquiéter de ne pas dormir l'éloignent encore.", S.harvey],
      [PISTE, "Prendre un quart d'heure en début de soirée pour écrire ses soucis, avec une prochaine étape pour chacun, a calmé l'agitation mentale au moment du coucher.", S.carney],
    ] },
  { k: "nuit", e: "😴", tone: "night", h: 3, sos: "sommeil", go: "L'exercice guidé",
    t: "Pas sommeil ?", i: "Au bout de 20 minutes environ, se lever dans la pénombre.",
    facts: [
      [OK, "De brefs réveils entre deux cycles de sommeil sont normaux.", S.ninds],
      [OK, "Rester longtemps éveillée au lit apprend au corps que le lit est un lieu d'éveil. Se lever, puis revenir quand le sommeil arrive, fait partie des méthodes les mieux validées.", S.morin],
    ] },
];

/* Une petite horloge à une seule aiguille : elle montre le moment de la journée,
   à peu près, sans écrire d'heure. */
const MOMENT = (h) => (h < 5 ? "la nuit" : h < 12 ? "le matin" : h < 18 ? "l'après-midi" : "le soir");
const horloge = (h) => {
  const nuit = h >= 21 || h < 6, a = ((h % 12) * 30 - 90) * Math.PI / 180;
  const x = (17 + 10 * Math.cos(a)).toFixed(1), y = (17 + 10 * Math.sin(a)).toFixed(1);
  return `<svg class="gfr__clock${nuit ? " is-night" : ""}" viewBox="0 0 34 34" width="34" height="34" role="img" aria-label="Plutôt ${MOMENT(h)}">
    <circle cx="17" cy="17" r="15"/>${[0, 90, 180, 270].map((d) => { const r = d * Math.PI / 180; return `<line class="t" x1="${(17 + 12 * Math.cos(r)).toFixed(1)}" y1="${(17 + 12 * Math.sin(r)).toFixed(1)}" x2="${(17 + 14 * Math.cos(r)).toFixed(1)}" y2="${(17 + 14 * Math.sin(r)).toFixed(1)}"/>`; }).join("")}
    <line class="h" x1="17" y1="17" x2="${x}" y2="${y}"/><circle class="c" cx="17" cy="17" r="2"/></svg>`;
};

function renderFrise() {
  const steps = FRISE.slice().sort((a, b) => ((a.h + 19) % 24) - ((b.h + 19) % 24));
  return `
    <ol class="gfr">
      ${steps.map((s) => `
        <li class="gfr__stop gfr__stop--anchor">
          <span class="gfr__h">${horloge(s.h)}</span>
          <div class="gfr__card gfr--${s.tone}">
            <span class="gfr__art" aria-hidden="true">${s.e}</span>
            <div class="gfr__txt">
              ${s.facts ? `<button class="gfr__face" data-frflip="fr-${s.k}" aria-expanded="false" aria-controls="fr-${s.k}">` : `<div class="gfr__face">`}
                <span class="gfr__t">${s.t}</span>
                <span class="gfr__i">${s.i}</span>
                ${s.facts ? `<span class="gfr__turn" aria-hidden="true">🔬 Pourquoi ? ▾</span></button>` : `</div>`}
              ${s.sos ? `<a class="gfr__go" href="#r-boussole" data-gosos="${s.sos}">${s.go} ›</a>` : ""}
              ${s.link ? `<a class="gfr__go" href="#r-boussole" data-gobh="${s.link}">${s.go} ›</a>` : ""}
            </div>
            ${s.facts ? `<div class="gfr__back" id="fr-${s.k}" hidden>
              <ul class="gfr__facts">${s.facts.map(([lvl, txt, src]) => `<li>${lvl === OK ? `<span class="lvl lvl--prouve">🔬 Validé par la recherche</span>` : `<span class="lvl lvl--peu">🧪 Piste à confirmer</span>`}<p>${txt} <span class="gtips__src">(${src})</span></p></li>`).join("")}</ul>
              ${s.more ? `<p class="gfr__more-links">${s.more}</p>` : ""}
            </div>` : ""}
          </div>
        </li>`).join("")}
    </ol>
    <details class="gfr__more" open>
      <summary>Pour aller plus loin</summary>
      ${sites([
        { name: "Santé.fr : bien dormir", tag: "Le site public d'information santé", lang: "en français", url: "https://www.sante.fr/insomnie", tone: "indigo",
          points: ["Les repères du quotidien, expliqués simplement."] },
        { name: "NIH : comprendre le sommeil", tag: "Les instituts de santé américains", lang: "en anglais", url: NINDS, tone: "jade",
          points: ["Les cycles, les phases, l'horloge interne, les rêves."] },
        { name: "Insomnia Coach", tag: "Appli gratuite d'un organisme public américain", lang: "en anglais", url: "https://apps.apple.com/us/app/insomnia-coach/id1341944736", tone: "marigold",
          points: ["Un programme guidé de 5 semaines, avec un agenda du sommeil.", "Sans publicité ni compte.", `🔬 Dans un petit essai contrôlé, ses utilisateurs dormaient nettement mieux que ceux qui attendaient leur tour (Kuhn et coll., 2022)`] },
        { name: "Medito", tag: "Appli entièrement gratuite d'une association", lang: "en anglais", url: "https://apps.apple.com/app/id1500780518", tone: "indigo",
          points: ["Histoires et sons pour s'endormir, méditations guidées.", "Sans publicité, sans abonnement.", `🧪 Méditer avec une appli a amélioré le sommeil dans un essai contrôlé (mené sur une autre appli, payante) (Huberty et coll., 2021)`] },
        { name: "Insight Timer", tag: "Appli gratuite, option payante facultative", lang: "en français et en anglais", url: "https://apps.apple.com/us/app/insight-timer-meditation-timer/id337472899", tone: "jade",
          points: ["Des milliers de méditations et musiques pour dormir, gratuites.", "Les cours et l'écoute hors connexion sont payants ; le reste suffit."] },
      ])}
      <p class="gnote">Ces repères accompagnent ; ils ne remplacent pas un professionnel de santé.</p>
    </details>`;
}

// Méditer est passé dans Ma boussole (🫧 Une minute pour moi, Apprendre à méditer).
const DORMIR = [{ id: "frise", label: "Ma journée", html: () => renderFrise() }];


/* ==========================================================================
   2. Lire
   ========================================================================== */
const LIRE = [
  {
    id: "classiques", label: "Incontournables",
    html: () => `
      ${sites([
        { name: "Prix Pulitzer de la fiction", tag: "Le grand prix américain, depuis 1918", lang: "en anglais", url: "https://www.pulitzer.org/prize-winners-by-category/219", tone: "indigo",
          points: ["Tous les lauréats et finalistes, année par année."] },
        { name: "Booker Prize", tag: "Le grand prix du roman en anglais", lang: "en anglais", url: "https://thebookerprizes.com/the-booker-library/prize-years", tone: "jade",
          points: ["Les lauréats et les listes de finalistes depuis 1969, avec un extrait de chaque livre."] },
        { name: "Les 100 livres du siècle", tag: "Le palmarès des lecteurs du Monde (1999)", lang: "en français", url: "https://en.wikipedia.org/wiki/Le_Monde%27s_100_Books_of_the_Century", tone: "marigold",
          points: ["De Camus à Proust, de Steinbeck à Kafka : cent classiques du XXe siècle, toutes langues."] },
        { name: "Les 50 meilleurs livres de langue française", tag: "La sélection du Temps, de 1900 à aujourd'hui", lang: "en français", url: "https://www.letemps.ch/culture/livres/50-meilleurs-livres-langue-francaise-1900-aujourdhui", tone: "hibiscus",
          points: ["Romans, récits et poésie, avec un mot sur chaque livre."] },
      ])}`,
  },
  {
    id: "plus-lus", label: "Les plus lus",
    html: () => `
      ${sites([
        { name: "New York Times Best Sellers", tag: "Les meilleures ventes, chaque semaine", lang: "en anglais", url: "https://www.nytimes.com/books/best-sellers/", tone: "indigo",
          points: ["La liste que tout New York regarde : fiction, poche, essais. Consultable sans abonnement."] },
        { name: "Goodreads Choice Awards 2026", tag: "Les livres préférés des lecteurs, par vote", lang: "en anglais", url: "https://www.goodreads.com/choiceawards/best-books-2026", tone: "jade",
          points: ["Un gagnant par genre : roman, polar, fantasy, romance, premier roman…"] },
        { name: "ActuaLitté : meilleures ventes", tag: "Le classement Edistat, chaque semaine", lang: "en français", url: "https://actualitte.com/thematique/70/meilleures-ventes", tone: "marigold",
          points: ["Les ventes de livres de la semaine, commentées."] },
        { name: "Babelio", tag: "Le réseau des lecteurs en français", lang: "en français", url: "https://www.babelio.com/", tone: "hibiscus",
          points: ["Critiques de lecteurs, « les livres les plus populaires de l'année », listes par thème et prix Babelio."] },
      ])}`,
  },
  {
    id: "nouveautes", label: "Nouveautés",
    html: () => `
      ${sites([
        { name: "NYPL : les meilleurs livres de 2026", tag: "La sélection des bibliothécaires de New York", lang: "en anglais", url: "https://www.nypl.org/spotlight/best-books-2026", tone: "indigo",
          points: ["Plus de 150 livres de l'année, empruntables en livre numérique sans attente sur l'appli Libby jusqu'au 31 décembre 2026."] },
        { name: "Goodreads : les livres de 2026", tag: "Les parutions de l'année les plus lues", lang: "en anglais", url: "https://www.goodreads.com/book/popular_by_date", tone: "jade",
          points: ["Classées selon le nombre de lecteurs qui les ajoutent à leurs étagères, mis à jour chaque semaine."] },
        { name: "Babelio : calendrier des sorties", tag: "Les parutions à venir", lang: "en français", url: "https://www.babelio.com/", tone: "marigold",
          points: ["La rentrée littéraire, les nouveautés de la semaine et les critiques presse."] },
        { name: "Livres Hebdo", tag: "Le magazine des professionnels du livre", lang: "en français", url: "https://www.livreshebdo.fr/", tone: "hibiscus",
          points: ["Les nouveautés à ne pas manquer et les palmarès des prix littéraires."] },
      ])}`,
  },
  {
    id: "jeunesse", label: "Livres jeunesse par âge",
    html: () => `
      ${sites([
        { name: "Ricochet", tag: "La base de la littérature jeunesse en français", lang: "en français", url: "https://ricochet-jeunes.org/recherche", tone: "indigo",
          points: ["Gratuite, tenue par l'Institut suisse Jeunesse et Médias.", "Chaque livre a un âge conseillé : on filtre par âge, par thème ou par prix."] },
        { name: "BnF : la sélection annuelle jeunesse", tag: "Centre national de la littérature pour la jeunesse", lang: "en français", url: "https://cnlj.bnf.fr/sites/default/files/flash_2024-2025.pdf", tone: "jade",
          points: ["Les meilleurs livres de l'année choisis par les bibliothécaires de la BnF, de l'album au roman ado."] },
      ])}`,
  },
  {
    id: "emprunter", label: "Emprunter à NY",
    html: () => `
      ${sites([
        { name: "Carte de la New York Public Library", tag: "Gratuite pour qui vit ou travaille dans l'État", lang: "en anglais", url: "https://nypl.org/library-card", tone: "indigo",
          points: ["Demande en ligne ; la carte numérique donne accès aux livres numériques et audio (appli Libby), la carte physique s'obtient en bibliothèque."] },
      ])}
      <div class="gpicks">
        ${fiche("r107", "96th Street Library", "La bibliothèque NYPL du quartier")}
        ${fiche("r100", "Albertine Books", "Livres en français et traductions, Upper East Side")}
      </div>
      <p class="gmore">Lire avec d'autres : ${rub("rencontres", "Rencontres")} (lectures partagées) · Librairies : ${rub("shopping", "Shopping")}</p>`,
  },
];

/* ==========================================================================
   4. Ma boussole : météo du jour, tableau de rêves (WOOP), pages du matin et
   rendez-vous créatifs, puis s'affirmer, oser, se sentir bien
   Seulement des pratiques évaluées par des essais contrôlés ou des
   méta-analyses. Effets modestes : le dire.
   ========================================================================== */
const PUB = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const BOUSSOLE_TOP = [
  // Dans le train (8 minutes) : météo, outils, une idée, objectifs. À la maison : séance, Artist's Way.
  { id: "humeur", label: "🌤️ Ma météo intérieure", html: () => renderHumeur() },
  { id: "outils", label: "🧭 Ma boîte à outils", html: () => renderOutils() },
  { id: "defi", label: "🎯 Le défi du jour", bare: true, html: () => renderDefi() }, // dans la boîte à outils, sans titre à part
  { id: "minute", label: "🫧 Une minute pour moi", html: () => renderMinute() },
  {
    id: "reves", label: "🌠 Mes objectifs (WOOP)",
    html: () => `
      ${renderBoard()}
      <p class="gtips__src">La recherche : ${PUB("https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892", "méta-analyse de Wang et coll., Frontiers in Psychology, 2021")}, d'après les travaux de Gabriele Oettingen sur le « mental contrasting » (${PUB("https://woopmylife.org/", "woopmylife.org")}).</p>`
  },
  { id: "creer", label: "✍️ The Artist's Way", home: true, html: () => renderCreer() },
  {
    // 19 déc. : repris de Dormir › Méditer (la rubrique Dormir garde le sommeil seulement).
    id: "mediter", label: "🧘‍♀️ Apprendre à méditer", home: true,
    html: () => `
      <h4 class="gsub">Sur place, à New York</h4>
      ${lieu({
        name: "New York Insight Meditation Center",
        addr: "115 W 29th St, 12e étage (entre 6th et 7th Ave) · métro 28 St (1) ou 34 St-Herald Sq (Q depuis 96 St)",
        url: "https://www.nyimc.org/", dest: "New York Insight Meditation Center, 115 W 29th St, New York, NY",
        points: [
          "Mercredi 18h30-20h30 : méditation guidée et causerie, sur place ou en ligne. Don suggéré 20 $.",
          "Jeudi 13h-14h : méditation libre, sur place ou en ligne. Don suggéré 15 $.",
          "Premier dimanche du mois, 10h-12h. Ouvert à tous, débutants bienvenus.",
        ],
      })}
      <h4 class="gsub">En ligne, gratuit</h4>
      ${sites([
        { name: "Petit BamBou", tag: "Méditations guidées sur YouTube", lang: "en français", url: "https://www.youtube.com/channel/UCWtk5On87GoxzgbUbftQSxQ", tone: "hibiscus",
          points: ["Respiration, cohérence cardiaque, sommeil, émotions : des séances d'une dizaine de minutes.", "Pour débuter : le programme « Découverte de la méditation », en 8 séances."] },
        { name: "Mental Health Foundation : le guide de la pleine conscience", tag: "Fondation britannique, guide gratuit", lang: "en anglais", url: "https://www.mentalhealth.org.uk/explore-mental-health/publications/how-look-after-your-mental-health-using-mindfulness", tone: "indigo",
          points: ["Ce qu'est la pleine conscience, ce que dit la recherche, sept façons de la pratiquer dans la journée et des exercices d'une minute."] },
        { name: "Shambhala New York : apprendre à méditer", tag: "Cours pour débutants, chaque mardi", lang: "en anglais", url: "https://ny.shambhala.org/?p=588", tone: "indigo",
          points: ["Le mardi à 18h (heure de New York), 45 minutes, gratuit, en visio, à refaire autant de fois qu'on veut."] },
        { name: "Palouse Mindfulness", tag: "Le programme de huit semaines, en entier", lang: "anglais, italien, portugais", url: "https://palousemindfulness.com/MBSR/", tone: "jade",
          points: ["Le programme de réduction du stress par la pleine conscience créé à l'université du Massachusetts, entièrement gratuit, à son rythme.", "Vidéos, méditations guidées et cahier d'exercices."] },
        { name: "UCLA Mindful", tag: "Appli gratuite de l'université UCLA", lang: "19 langues", url: "https://www.uclahealth.org/programs/uclamindful/free-guided-meditations/weekly-meditations-talks/download-ucla-mindful-app", tone: "marigold",
          points: ["Méditations courtes pour débuter, minuteur, et chaque semaine une séance de 30 minutes enregistrée au Hammer Museum."] },
        { name: "Rubin Museum : méditation guidée", tag: "Podcast gratuit", lang: "en anglais", url: "https://podcasts.apple.com/us/podcast/mindfulness-meditation-podcast/id1032846074", tone: "hibiscus",
          points: ["Les séances de méditation du musée new-yorkais d'art himalayen, enregistrées, à écouter quand on veut."] },
      ])}
      <p class="gmore">Et pour les nuits : ${rub("dormir", "Dormir")}</p>`,
  },
  {
    // v2.62 : l'onglet du bas devient « Ma boussole » ; la séance de yoga reste visible ici, chaque jour.
    id: "seance", label: "🧘 Ma séance du jour", home: true,
    html: () => {
      const gs = ref.yoga?.groups || [];
      if (!gs.length) return `<p><a class="glink" href="#yoga">Yoga et sport à la maison ›</a></p>`;
      const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
      const g = gs[d % gs.length], c = g.channels[Math.floor(d / gs.length) % g.channels.length];
      return `
      <div class="bous-seance1" style="--c:${esc(g.color || "#0B6E4F")}">
        <a class="bous-seance1__go" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer"><b>▶ ${esc(c.name)}</b> <span>${esc(g.title)} · ${esc(c.style)}</span></a>
        <a class="glink" href="#yoga">Toutes les séances ›</a>
      </div>`;
    },
  },
];

/* ==========================================================================
   5. Travail et productivité : des cartes à retourner. Chaque carte est une
   « théorie » avec son niveau de preuve :
     prouve   = méta-analyses ou nombreux essais concordants
     probable = quelques études solides, ou un mécanisme prouvé
     peu      = idée populaire sans preuve directe, ou non répliquée
     refute   = contredit par les études
   ========================================================================== */
/* Deux badges : prouvé et probable = « Validé par la
   recherche » ; peu prouvé = « À tester sur soi », avec un essai de 3 jours et
   une case locale « Je la garde » (carnet.garde). Les cartes validées d'abord. */
const LVL = {
  prouve: ["🔬 Validé par la recherche", "lvl--prouve"],
  probable: ["🔬 Validé par la recherche", "lvl--prouve"],
  peu: ["🧪 À tester sur soi", "lvl--peu"],
};
const src = (list) => list.map(([u, l]) => PUB(u, l)).join(", ");
const slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
let cardN = 0;
const carte = (c) => {
  const id = `gc${++cardN}`;
  const [lvl, cls] = LVL[c.lvl];
  const test = c.lvl === "peu", key = slug(c.t);
  const kept = (carnet.garde || []).includes(key);
  return `
  <article class="gcard${kept ? " is-kept" : ""}">
    <div class="gcard__inner">
      <button class="gcard__face gcard__front" data-flip="${id}" aria-expanded="false" aria-controls="${id}">
        <span class="lvl ${cls}">${lvl}</span>
        <span class="gcard__title">${c.t}</span>
        <span class="gcard__idea">${c.idea}</span>
        ${kept ? `<span class="gcard__kept">✓ Je la garde</span>` : ""}
        <span class="gcard__turn" aria-hidden="true">Retourner ↻</span>
      </button>
      <div class="gcard__face gcard__back" id="${id}" aria-hidden="true">
        <p class="gcard__why"><strong>Ce qu'on sait</strong> : ${c.why}</p>
        <p class="gcard__tip"><strong>L'astuce</strong> : ${c.tip}</p>
        <p class="gcard__defi"><strong>Mini-défi</strong> : ${c.defi}</p>
        ${test ? `<label class="gcard__garde"><input type="checkbox" data-garde="${key}" tabindex="-1" ${kept ? "checked" : ""}> Je la garde</label>` : ""}
        <p class="gtips__src">Sources : ${src(c.src)}.</p>
        <button class="gcard__turn gcard__turnback" data-flip="${id}" tabindex="-1">↺ Retourner</button>
      </div>
    </div>
  </article>`;
};
const RANK = { prouve: 0, probable: 0, peu: 1 };
const cartes = (list) => `<div class="gcards">${list.map((c, i) => [c, i]).sort((a, b) => RANK[a[0].lvl] - RANK[b[0].lvl] || a[1] - b[1]).map(([c]) => carte(c)).join("")}</div>`;
// pas de texte d'explication, les badges se comprennent seuls.
const LEGENDE = "";

const APA = ["https://www.apa.org/topics/research/multitasking", "American Psychological Association"];
const MONSELL = ["https://pubmed.ncbi.nlm.nih.gov/12639695/", "Monsell, Trends in Cognitive Sciences, 2003"];
const GOLLW = ["https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f", "Gollwitzer et Sheeran, 2006 (94 études)"];
const ZEIG = ["https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html", "Ghibellini et Meier, méta-analyse, 2025"];
const DUNL = ["https://www.psychologicalscience.org/journals/pspi/1529100612453266/", "Dunlosky et coll., Psychological Science in the Public Interest, 2013"];

const TRAVAIL = [
  {
    id: "organiser", label: "S'organiser",
    html: () => `
      ${LEGENDE}
      ${cartes([
        { t: "La matrice d'Eisenhower", lvl: "peu",
          idea: "Trier ses tâches en quatre cases : urgent ou non, important ou non.",
          why: "la grille elle-même n'a pas été testée. Mais le piège qu'elle vise est prouvé : face à deux tâches, on choisit la plus urgente même quand l'autre rapporte plus (« effet d'urgence »).",
          tip: "chaque matin, se demander : quelle tâche importante n'a aucune échéance ? La placer en premier.",
          defi: "aujourd'hui, faire 20 minutes d'une tâche « importante, pas urgente ».",
          src: [["https://www.atticusli.com/blog/posts/mere-urgency-effect-zhu-yang-hsee-eisenhower-matrix/", "Zhu, Yang et Hsee, Journal of Consumer Research, 2018"]] },
        { t: "La loi de Pareto (80/20)", lvl: "peu",
          idea: "20 % des efforts produiraient 80 % des résultats.",
          why: "c'est une observation d'économiste sur la répartition des richesses (1896), pas une loi du travail : les chiffres varient d'un domaine à l'autre et aucune étude ne valide « 80/20 » pour organiser sa journée.",
          tip: "s'en servir comme question, pas comme règle : « quelles sont les deux ou trois tâches qui comptent vraiment cette semaine ? »",
          defi: "entourer, sur la liste de la semaine, les trois tâches qui changent le plus les choses.",
          src: [["https://en.wikipedia.org/wiki/Pareto_principle", "Principe de Pareto (synthèse)"]] },
        { t: "« Eat the frog » : le plus dur d'abord", lvl: "peu",
          idea: "Commencer la journée par la tâche la plus pénible.",
          why: "aucune étude directe. L'idée qu'on aurait une réserve de volonté qui s'épuise dans la journée n'a pas été confirmée par les grandes réplications. Le bon moment dépend aussi de chacun : certains sont plus vifs le matin, d'autres l'après-midi.",
          tip: "placer la tâche difficile au moment de la journée où l'on se sent le plus alerte, et la commencer avant d'ouvrir ses mails.",
          defi: "repérer pendant trois jours l'heure où la concentration est la meilleure.",
          src: [["https://www.apa.org/topics/research/multitasking", "APA"]] },
        { t: "L'erreur de planification", lvl: "prouve",
          idea: "On sous-estime presque toujours le temps qu'une tâche va prendre.",
          why: "observé dans de nombreuses études, même quand on se souvient que les fois précédentes ont débordé.",
          tip: "estimer, puis ajouter la moitié. Ou se demander combien de temps la même tâche a pris la dernière fois.",
          defi: "noter l'estimation et le temps réel de trois tâches cette semaine.",
          src: [["https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf", "Buehler, Griffin et Ross, Journal of Personality and Social Psychology, 1994"]] },
        { t: "Les blocs de temps", lvl: "probable",
          idea: "Réserver dans l'agenda un créneau pour chaque tâche importante, comme un rendez-vous.",
          why: "peu d'essais sur la méthode elle-même, mais elle repose sur un mécanisme prouvé : décider à l'avance du quand et du où augmente beaucoup les chances de passer à l'acte.",
          tip: "des blocs de 60 à 90 minutes pour le travail de fond, une marge entre deux blocs.",
          defi: "bloquer demain un créneau d'une heure, sans réunion ni téléphone.",
          src: [GOLLW] },
        { t: "La loi de Parkinson", lvl: "peu",
          idea: "« Le travail s'étale pour remplir le temps disponible. »",
          why: "c'est une phrase d'un essai humoristique (1955). L'étude la plus citée sur les échéances qu'on se fixe soi-même n'a pas été répliquée en 2026.",
          tip: "garder l'idée d'une échéance proche et réaliste pour les tâches sans date, sans en attendre de miracle.",
          defi: "donner une date de fin à une tâche qui traîne.",
          src: [["https://journals.sagepub.com/doi/full/10.1177/09567976261460772", "Hyndman et Bisin, Psychological Science, 2026"]] },
        { t: "La règle des deux minutes", lvl: "peu",
          idea: "Si une tâche prend moins de deux minutes, la faire tout de suite.",
          why: "une règle de bon sens d'un livre de méthode (David Allen), jamais testée en tant que telle. Attention : appliquée à tout, elle multiplie les interruptions.",
          tip: "la réserver aux moments entre deux blocs de travail, pas au milieu d'une tâche de fond.",
          defi: "regrouper cinq petites tâches de deux minutes en un seul quart d'heure.",
          src: [MONSELL] },
      ])}`,
  },
  {
    id: "concentrer", label: "Se concentrer",
    html: () => `
      ${LEGENDE}
      ${cartes([
        { t: "Une tâche à la fois", lvl: "prouve",
          idea: "Le multitâche est en réalité un va-et-vient entre tâches, et chaque bascule coûte.",
          why: "des dizaines d'expériences montrent qu'on est plus lent et qu'on fait plus d'erreurs en passant d'une tâche à l'autre qu'en les faisant à la suite.",
          tip: "une seule fenêtre ouverte, une seule tâche, jusqu'à un point d'arrêt naturel.",
          defi: "faire la prochaine tâche importante sans changer d'onglet.",
          src: [MONSELL, APA] },
        { t: "Le résidu d'attention", lvl: "probable",
          idea: "Quand on quitte une tâche inachevée, une partie de l'esprit y reste.",
          why: "montré dans des expériences en laboratoire ; il diminue quand on note où on en est avant de changer de tâche.",
          tip: "avant de passer à autre chose, écrire en une ligne la prochaine étape de la tâche qu'on quitte.",
          defi: "essayer la « ligne de reprise » trois fois aujourd'hui.",
          src: [["https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html", "Leroy, Organizational Behavior and Human Decision Processes, 2009"]] },
        { t: "Couper les notifications", lvl: "probable",
          idea: "Chaque alerte casse la concentration, même si on ne la regarde pas.",
          why: "dans une étude, une semaine avec les alertes coupées a réduit l'inattention ; les interruptions font travailler plus vite mais avec plus de stress.",
          tip: "mode « Concentration » pendant les blocs de travail ; regarder ses messages à heures fixes.",
          defi: "une matinée avec toutes les notifications coupées sauf les appels.",
          src: [["https://www.interruptions.net/literature/Kushlev-CHI16.pdf", "Kushlev, Proulx et Dunn, CHI, 2016"], ["https://interruptions.net/literature/Mark-CHI08.pdf", "Mark, Gudith et Klocke, CHI, 2008"]] },
        { t: "Le travail en profondeur (deep work)", lvl: "peu",
          idea: "Protéger de longues plages sans interruption pour le travail difficile.",
          why: "c'est un livre (Cal Newport, 2016), pas une étude. Il rassemble pourtant des résultats solides : coût des bascules, résidu d'attention, interruptions.",
          tip: "deux ou trois plages par semaine, annoncées aux collègues, téléphone dans une autre pièce.",
          defi: "une plage de 90 minutes cette semaine.",
          src: [MONSELL, ["https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html", "Leroy, 2009"]] },
        { t: "Les pauses courtes", lvl: "prouve",
          idea: "Des pauses de quelques minutes redonnent de l'énergie et réduisent la fatigue.",
          why: "méta-analyse de 22 groupes : effet net sur l'énergie et la fatigue ; sur la performance, l'effet est plus faible et dépend de la tâche ; les pauses un peu plus longues aident davantage.",
          tip: "se lever, regarder au loin, marcher, boire un verre d'eau ; pas les réseaux sociaux.",
          defi: "une pause de 5 minutes debout à chaque fin de bloc aujourd'hui.",
          src: [["https://pmc.ncbi.nlm.nih.gov/articles/PMC9432722/", "Albulescu et coll., PLoS One, 2022"]] },
      ])}`,
  },
  {
    id: "agir", label: "Passer à l'action",
    html: () => `
      ${LEGENDE}
      ${cartes([
        { t: "Le plan « si… alors… »", lvl: "prouve",
          idea: "« Si c'est lundi 8 h 30, alors j'ouvre le dossier X avant mes mails. »",
          why: "méta-analyse de 94 études : préciser le moment, le lieu et le geste aide nettement à passer de l'intention à l'action.",
          tip: "un plan par tâche importante, écrit, avec une heure et un lieu précis.",
          defi: "écrire trois plans « si… alors… » pour la semaine.",
          src: [GOLLW] },
        { t: "Des objectifs précis", lvl: "prouve",
          idea: "« Finir le plan du rapport mardi » marche mieux que « avancer sur le rapport ».",
          why: "des centaines d'études : un objectif précis et un peu difficile donne de meilleurs résultats qu'un vague « faire de son mieux ».",
          tip: "un verbe d'action, un résultat visible, une date.",
          defi: "réécrire la liste de demain avec des objectifs précis.",
          src: [["https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf", "Locke et Latham, American Psychologist, 2002"]] },
        { t: "Découper en petites étapes", lvl: "probable",
          idea: "Une grosse tâche fait peur ; une première étape de 10 minutes, beaucoup moins.",
          why: "les sous-objectifs proches entretiennent la motivation dans plusieurs études ; c'est aussi ce qui rend un objectif précis.",
          tip: "la première étape doit être concrète et courte : ouvrir le fichier, écrire le titre, trouver trois sources.",
          defi: "découper la tâche qui traîne le plus en cinq étapes.",
          src: [["https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf", "Locke et Latham, 2002"]] },
        { t: "Se pardonner d'avoir remis à plus tard", lvl: "probable",
          idea: "Se reprocher sa procrastination la fait durer ; se pardonner aide à s'y remettre.",
          why: "dans une étude auprès d'étudiants, ceux qui s'étaient pardonné d'avoir repoussé leurs révisions ont moins repoussé à l'examen suivant.",
          tip: "remplacer « je suis nulle » par « c'est passé, quelle est la prochaine petite étape ? »",
          defi: "la prochaine fois, noter la première étape au lieu du reproche.",
          src: [["https://bps.org.uk/research-digest/cure-procrastination-forgive-yourself", "Wohl, Pychyl et Bennett, Personality and Individual Differences, 2010"]] },
        { t: "Associer une corvée à un plaisir", lvl: "probable",
          idea: "N'écouter son podcast préféré qu'en faisant la tâche qu'on repousse.",
          why: "dans un essai, réserver des livres audio captivants à la salle de sport a augmenté la fréquentation, surtout au début.",
          tip: "un plaisir réservé à une seule tâche : une playlist pour le tri des mails, un café spécial pour la compta.",
          defi: "choisir un couple corvée et plaisir pour cette semaine.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/25843979/", "Milkman, Minson et Volpp, Management Science, 2014"]] },
      ])}`,
  },
  {
    id: "journee", label: "Finir sa journée",
    html: () => `
      ${LEGENDE}
      ${cartes([
        { t: "Reprendre une tâche interrompue", lvl: "prouve",
          idea: "Une tâche laissée en plan nous attire : on a envie de la terminer.",
          why: "une méta-analyse de 2025 confirme cette tendance à reprendre ce qui a été interrompu (l'effet Ovsiankina).",
          tip: "s'arrêter le soir au milieu d'une étape facile : le lendemain, on s'y remet sans effort.",
          defi: "finir la journée en laissant une phrase à moitié écrite.",
          src: [ZEIG] },
        { t: "Le bilan de fin de journée", lvl: "probable",
          idea: "Noter ce qu'on a fait, ce qui reste, et quand on le fera.",
          why: "des expériences montrent que faire un plan précis pour une tâche inachevée fait taire les pensées qui y reviennent sans cesse. Ce n'est pas la liste seule qui aide, c'est le plan.",
          tip: "cinq minutes en fin de journée : trois choses faites, les tâches qui restent, et pour chacune un moment dans l'agenda.",
          defi: "faire ce bilan trois soirs de suite.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/21688924/", "Masicampo et Baumeister, Journal of Personality and Social Psychology, 2011"]] },
      ])}
      <p class="gmore">Pour la fin de journée et le sommeil : ${rub("dormir", "Dormir")}</p>`,
  },
  {
    id: "apprendre", label: "Apprendre et retenir",
    html: () => `
      ${LEGENDE}
      ${cartes([
        { t: "La pratique espacée", lvl: "prouve",
          idea: "Réviser en plusieurs fois, espacées, plutôt qu'en une longue séance.",
          why: "plus de 300 expériences : on retient beaucoup mieux à long terme avec des révisions réparties dans le temps.",
          tip: "revoir le lendemain, puis quelques jours après, puis une semaine après.",
          defi: "programmer trois rappels pour une chose à retenir cette semaine.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/16719566/", "Cepeda et coll., Psychological Bulletin, 2006"], DUNL] },
        { t: "Se tester plutôt que relire", lvl: "prouve",
          idea: "Chercher la réponse de mémoire ancre bien mieux que relire.",
          why: "l'une des deux techniques les mieux prouvées, avec la pratique espacée ; encore plus efficace avec la correction juste après.",
          tip: "cacher la page et se réciter l'essentiel, ou faire des fiches question-réponse.",
          defi: "après une lecture, écrire de mémoire les trois idées principales.",
          src: [DUNL, ["https://fondation-lamap.org/sites/default/files/pdf/La%20re%CC%81cupe%CC%81ration%20en%20me%CC%81moire.pdf", "Fondation La main à la pâte, 2024"]] },
        { t: "L'effet de génération", lvl: "prouve",
          idea: "On retient mieux ce qu'on produit soi-même que ce qu'on lit.",
          why: "méta-analyse de 86 études : compléter, deviner ou reformuler améliore la mémoire.",
          tip: "reformuler avec ses mots, compléter un texte à trous, inventer ses propres exemples.",
          defi: "expliquer à voix haute une notion du jour, sans notes.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/17645161/", "Bertsch et coll., Memory & Cognition, 2007"]] },
        { t: "Mélanger les exercices", lvl: "probable",
          idea: "Alterner des problèmes de types différents plutôt que de faire dix fois le même.",
          why: "méta-analyse : utile surtout pour apprendre à distinguer des choses qui se ressemblent (styles de peintres, types de problèmes) ; moins pour des listes de mots.",
          tip: "mélanger les exercices quand le plus dur est de savoir quelle méthode choisir.",
          defi: "pour la prochaine révision, mélanger deux chapitres.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/31556629/", "Brunmair et Richter, Psychological Bulletin, 2019"]] },
      ])}`,
  },
];

const CONVERSATION = conversationParts({ cartes, LEGENDE, sites, intro, rub, PUB, esc });
const ACTU = actuParts({ rub, PUB, esc });
const GUIDES = { actu: ACTU, dormir: DORMIR, lire: LIRE, boussole: BOUSSOLE_TOP, travail: TRAVAIL, conversation: CONVERSATION };
const current = {}; // sous-partie ouverte, par rubrique (le temps de la session)

/** Choisit la sous-partie à montrer avant d'ouvrir une rubrique (« actu:monde »). */
export function openPart(ref) { const [g, p] = ref.split(":"); current[g] = p; }

/* ---------- Rendu et événements ---------- */
export function renderGuide(id) {
  const parts = GUIDES[id];
  if (!parts) return "";
  if (id === "boussole") return `
    <div class="gbody bous-page" id="gbody">
      ${(() => {
        // 7 encadrés de couleur distincts, un par partie ; le défi reste dans celui de la boîte à outils ; en bas, une ligne « À la maison ».
        const TONES = [["#FFF4D6", "#B07A00"], ["#E3F3EA", "#0B6E4F"], ["#E6EEFC", "#2F5FC4"], ["#EFEAFB", "#6A4BC4"], ["#FBE6EF", "#B3135F"], ["#E2F3F5", "#0E7A86"], ["#FDEBDD", "#C2561A"]];
        const groups = [];
        BOUSSOLE_TOP.forEach((p) => {
          const last = groups[groups.length - 1];
          if (last && p.bare) last.items.push(p);
          else groups.push({ home: !!p.home, items: [p] });
        });
        return groups.map((g, i) => {
          const [bg, ac] = TONES[i % TONES.length];
          // Un seul petit titre « À la maison » avant la première partie à faire chez soi.
          const head = g.home && !(groups[i - 1] && groups[i - 1].home) ? `<p class="bous__homeline">🏠 À la maison</p>` : "";
          return `${head}<section class="bpart" style="--bp:${bg};--ba:${ac}">${g.items.map((p) => `${p.bare ? `<span id="bh-${p.id}"></span>` : `<h3 class="bous__h bpart__h" id="bh-${p.id}">${p.label}</h3>`}${p.html()}`).join("")}</section>`;
        }).join("");
      })()}
    </div>`;
  if (id === "dormir") return `<div class="gbody" id="gbody">${DORMIR[0].html()}</div>`;
  const cur = parts.find((p) => p.id === current[id]) || parts[0];
  return `
    <nav class="gtabs" aria-label="Sous-parties">
      ${parts.map((p) => `<button class="chip gtabs__chip" data-gpart="${p.id}" aria-pressed="${p.id === cur.id}">${p.label}</button>`).join("")}
    </nav>
    <div class="gbody" id="gbody">${cur.html()}</div>`;
}

let active = null;
const bound = new WeakSet();
/** Branche les événements une seule fois sur la zone principale (elle est réutilisée d'une page à l'autre). */
let pendingAnchor = null; // ancre à atteindre une fois la Boussole affichée (liens depuis Dormir)
function goAnchor(id) {
  const el = document.getElementById(id) || document.getElementById("bh-humeur");
  if (!el) return;
  el.scrollIntoView({ block: "start" });
  window.scrollBy(0, -90); // sous les barres collées en haut
  el.classList.add("is-flash"); setTimeout(() => el.classList.remove("is-flash"), 1600);
}
export function bindGuide(root, id) {
  active = id;
  if (id === "boussole") fillBoard(root);
  if (id === "boussole" && pendingAnchor) { const a = pendingAnchor; pendingAnchor = null; [60, 400, 900].forEach((ms) => setTimeout(() => goAnchor(a), ms)); }
  if (bound.has(root)) return;
  bound.add(root);
  root.addEventListener("click", (e) => {
    const gp = e.target.closest("[data-gopart]");
    if (gp) { const [g, p] = gp.dataset.gopart.split(":"); current[g] = p; return; }
    const gb = e.target.closest("[data-gobh]");
    if (gb) { pendingAnchor = gb.dataset.gobh; return; }
    const gs = e.target.closest("[data-gosos]");
    if (gs) { openSos(gs.dataset.gosos); pendingAnchor = "bh-outils"; return; }
    if (active === "boussole" && (bousClick(e, root) || onExoClick(e, root) || onMinuteClick(e, root))) return;
    if (active === "actu" && onActuClick(e, root)) return;
    const ff = e.target.closest("[data-frflip]");
    if (ff) {
      const back = root.querySelector(`#${ff.dataset.frflip}`), open = back.hidden;
      back.hidden = !open;
      ff.setAttribute("aria-expanded", open);
      ff.querySelector(".gfr__turn").textContent = open ? "Fermer ▴" : "🔬 Pourquoi ? ▾";
      return;
    }
    // toucher n'importe où sur la carte la retourne, au verso aussi ; liens, boutons et « Je la garde » gardent leur rôle.
    let f = e.target.closest("[data-flip]");
    if (!f && !e.target.closest("a, button, input, label, select, textarea")) f = e.target.closest(".gcard__back")?.querySelector("[data-flip]");
    if (f) {
      const card = f.closest(".gcard");
      const open = !card.classList.contains("is-flipped");
      card.classList.toggle("is-flipped", open);
      const front = card.querySelector(".gcard__front"), back = card.querySelector(".gcard__back");
      front.setAttribute("aria-expanded", open);
      front.tabIndex = open ? -1 : 0;
      back.setAttribute("aria-hidden", !open);
      const inner = card.querySelector(".gcard__inner");
      inner.style.minHeight = open ? `${back.offsetHeight}px` : "";
      back.querySelectorAll("a, button, input").forEach((x) => { x.tabIndex = open ? 0 : -1; });
      // Dans un carrousel, pas de focus : les anciens iPhone ignorent preventScroll et font sauter le défilement.
      if (!card.closest(".dcaro")) (open ? back.querySelector(".gcard__turnback") : front).focus({ preventScroll: true });
      return;
    }
    const b = e.target.closest("[data-gpart]");
    if (!b || !GUIDES[active]) return;
    const id = active;
    current[id] = b.dataset.gpart;
    const part = GUIDES[id].find((p) => p.id === b.dataset.gpart);
    root.querySelector("#gbody").innerHTML = part.html();
    if (id === "boussole") fillBoard(root);
    root.querySelectorAll("[data-gpart]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    b.scrollIntoView({ block: "nearest", inline: "center" });
  });
  root.addEventListener("input", (e) => {
    if (active === "boussole" && onOutilsInput(e, root)) return;
    if (active === "boussole" && e.target.matches("[data-mnote]")) saveNote(e.target, root);
    else if (active === "boussole" && e.target.matches("[data-wf], [data-pl]")) bousChange(e, root);
  });
  root.addEventListener("change", (e) => {
    const t = e.target;
    if (active === "boussole" && onOutilsChange(e, root)) return;
    if (active === "boussole" && t.closest(".bous")) { bousChange(e, root); return; }
    if (t.matches("[data-garde]")) {
      const set = new Set(carnet.garde || []);
      t.checked ? set.add(t.dataset.garde) : set.delete(t.dataset.garde);
      carnet.garde = [...set];
      save();
      const card = t.closest(".gcard");
      card.classList.toggle("is-kept", t.checked);
      const front = card.querySelector(".gcard__front"), tag = front.querySelector(".gcard__kept");
      if (t.checked && !tag) front.querySelector(".gcard__turn").insertAdjacentHTML("beforebegin", `<span class="gcard__kept">✓ Je la garde</span>`);
      if (!t.checked && tag) tag.remove();
      return;
    }
  });
}
