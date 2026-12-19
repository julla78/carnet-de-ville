/* ==========================================================================
   Rubriques-guides : « Dormir et apaiser le stress », « Lire », « Cuisiner ».
   Des encadrés de sites vérifiés, rangés en sous-parties ; un bandeau
   glissant de boutons montre une sous-partie à la fois.
   - Tout le texte est fixe (aucune donnée extérieure injectée en HTML).
   - Sources : sites officiels ou académiques, cités sous chaque conseil.
     Liens vérifiés le 19 déc. 2026 (voir tools/guides-sources.md).
   - « Mes repères » : horaires visés et cases du jour, gardés seulement sur
     ce téléphone (carnet.reperes, inclus dans la sauvegarde). Pas de score,
     pas de série : juste les sept derniers jours, pour voir.
   ========================================================================== */
import { carnet, save } from "./store.js";
import { esc } from "./util.js";
import { renderHumeur, renderBoard, renderCreer, fillBoard, onClick as bousClick, onChange as bousChange } from "./boussole.js";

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
   1. Dormir et apaiser le stress
   ========================================================================== */
const DORMIR = [
  {
    id: "rythme", label: "Un rythme régulier",
    html: () => `
      ${intro("Le corps a une horloge interne. Ce qui la règle le mieux, c'est la lumière du jour et la régularité des journées : se lever, voir quelqu'un, commencer sa journée, dîner et se coucher à peu près aux mêmes heures, tous les jours.")}
      ${tips({
        title: "Cinq repères par jour",
        items: [
          "<strong>Le lever</strong> : la même heure tous les jours, week-end compris, même après une nuit courte. C'est le repère le plus important.",
          "<strong>Le premier échange avec quelqu'un</strong> : un café avec une collègue, un appel, un message vocal. Le voir chaque jour vers la même heure aide l'horloge.",
          "<strong>Le début de la journée active</strong> : travail, cours, sport, rendez-vous.",
          "<strong>Le dîner</strong> : à heure fixe, plutôt léger le soir.",
          "<strong>Le coucher</strong> : à la même heure, quand le sommeil vient.",
          "Viser chaque repère à trois quarts d'heure près. Une soirée qui finit tard ? On garde au moins l'heure du lever, et on reprend ses repères le lendemain.",
        ],
        src: `<a href="https://www.cdc.gov/sleep/about/" target="_blank" rel="noopener noreferrer">CDC</a>, <a href="https://www.sante.fr/node/1487889" target="_blank" rel="noopener noreferrer">Santé.fr (Réseau Morphée)</a>, <a href="https://nigms.nih.gov/education/fact-sheets/Pages/Circadian-Rhythms.aspx" target="_blank" rel="noopener noreferrer">NIH</a>.`,
      })}
      ${tips({
        title: "Lumière, activité, repas",
        items: [
          "Sortir à la lumière du jour le matin, même par temps gris : la lumière naturelle règle l'horloge bien mieux qu'une lampe. Une balade, le trajet à pied jusqu'au métro, un café en terrasse.",
          "Le soir, baisser les lumières et poser les écrans 30 minutes à 1 heure avant de dormir : leur lumière retarde l'endormissement.",
          "Bouger chaque jour : au moins 150 minutes d'activité modérée par semaine, soit 30 minutes de marche rapide cinq jours sur sept. Plutôt le matin ou l'après-midi, pas tard le soir.",
          "Pas de café, de thé ni de soda à partir de 16 h ; peu d'alcool le soir.",
          "Garder des rendez-vous fixes dans la semaine (un cours, une chorale, un café avec une amie) : ils servent aussi de repères.",
        ],
        src: `<a href="https://presse.inserm.fr/en/privilegier-la-lumiere-naturelle-pour-eviter-les-troubles-du-sommeil-lies-a-lage/68153/" target="_blank" rel="noopener noreferrer">Inserm</a>, <a href="https://www.who.int/news-room/fact-sheets/detail/physical-activity" target="_blank" rel="noopener noreferrer">OMS</a>, <a href="https://www.sante.fr/insomnie" target="_blank" rel="noopener noreferrer">Santé.fr</a>, <a href="https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/" target="_blank" rel="noopener noreferrer">NHS</a>.`,
      })}
      <p class="gmore">Pour bouger : ${rub("balades", "Balades")} · <a class="glink" href="#yoga">Bouger ›</a> · ${rub("cours", "Cours & ateliers")}</p>
      ${renderReperes()}`,
  },
  {
    id: "dormir", label: "Mieux dormir",
    html: () => `
      ${intro("Les conseils sur lesquels les services de santé publique s'accordent. Un adulte a besoin d'au moins 7 heures de sommeil par nuit.")}
      ${tips({
        title: "Ce qui aide le plus",
        items: [
          "Se coucher et se lever à heures fixes, tous les jours.",
          "Une chambre calme, sombre et fraîche (18 à 20 °C) ; bouchons d'oreilles ou bruit blanc contre le bruit de la rue.",
          "Un rituel calme avant de dormir : lecture, musique douce, respiration lente.",
          "Noter avant de se coucher ce qu'il faut faire demain : la tête n'a plus à s'en souvenir.",
          "Pas sommeil au bout de 20 à 30 minutes ? Se lever, faire quelque chose de calme dans la pénombre, revenir quand le sommeil arrive.",
          "Une sieste, si besoin : 20 minutes au plus, en début d'après-midi.",
          "Dîner léger ; éviter café, alcool et gros repas le soir.",
        ],
        src: `<a href="https://www.cdc.gov/sleep/about/" target="_blank" rel="noopener noreferrer">CDC</a>, <a href="https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/" target="_blank" rel="noopener noreferrer">NHS</a>, <a href="https://www.sante.fr/insomnie" target="_blank" rel="noopener noreferrer">Santé.fr</a>.`,
      })}
      ${sites([
        { name: "Santé.fr : bien dormir", tag: "Le site public d'information santé", lang: "en français", url: "https://www.sante.fr/insomnie", tone: "indigo",
          points: ["Les conseils du quotidien, expliqués simplement, mis à jour en août 2026."] },
        { name: "NHS : s'endormir plus vite", tag: "Le service public de santé britannique", lang: "en anglais", url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/", tone: "jade",
          points: ["Six conseils courts, avec des exercices de respiration."] },
        { name: "Insomnia Coach", tag: "Appli gratuite d'un organisme public américain", lang: "en anglais", url: "https://apps.apple.com/us/app/insomnia-coach/id1341944736", tone: "marigold",
          points: ["Un programme guidé de 5 semaines pour retrouver un bon sommeil, avec un agenda du sommeil et 17 petits outils.", "Créée par les services de santé des anciens combattants (VA), sans publicité ni compte.", "Elle ne remplace pas l'avis d'un médecin."] },
      ])}`,
  },
  {
    id: "mediter", label: "Méditer",
    html: () => `
      ${intro("La méditation de pleine conscience s'apprend comme un sport : quelques minutes par jour suffisent pour commencer. Les programmes de huit semaines réduisent nettement le stress chez les adultes en bonne santé (méta-analyse de 29 études, Khoury et coll., Journal of Psychosomatic Research, 2015).")}
      ${tips({
        title: "Une minute, n'importe où",
        items: [
          "<strong>Respirer</strong> : respirer normalement et suivre l'air qui entre et qui sort. L'esprit part ailleurs ? Le ramener doucement au souffle, sans se juger.",
          "<strong>Parcourir le corps</strong> : yeux fermés, porter l'attention des pieds jusqu'aux mains, et simplement remarquer ce qu'on sent.",
          "<strong>Écouter</strong> : une minute pour les sons autour de soi, dans le métro ou au parc. Reconnaître un son, le nommer, passer au suivant.",
          "<strong>Marcher lentement</strong> : sentir chaque pas, les pieds qui touchent le sol, le rythme du souffle. Riverside Park ou Central Park s'y prêtent bien.",
          "<strong>Ralentir</strong> : faire une chose à la fois, sans se presser, et marquer une petite pause avant de répondre.",
          "<strong>Regarder</strong> : choisir une chose de la nature (un nuage, un arbre, l'eau de l'Hudson) et l'observer une ou deux minutes comme si on la voyait pour la première fois.",
          "<strong>Remarquer le bon</strong> : le soir, noter cinq petites choses de la journée qui ont fait du bien.",
        ],
        src: `<a href="https://www.mentalhealth.org.uk/explore-mental-health/publications/how-look-after-your-mental-health-using-mindfulness" target="_blank" rel="noopener noreferrer">Mental Health Foundation</a>, <a href="https://www.nhs.uk/every-mind-matters/" target="_blank" rel="noopener noreferrer">NHS</a>, <a href="https://www.sante.fr/node/6918885" target="_blank" rel="noopener noreferrer">Psycom</a>.`,
      })}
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
      ])}`,
  },
  {
    id: "pensees", label: "Apaiser les pensées",
    html: () => `
      ${intro("Des exercices simples, issus de méthodes que la recherche a validées, pour les pensées qui tournent en boucle, les soucis du soir et les journées chargées.")}
      ${tips({
        title: "Trois gestes",
        items: [
          "<strong>Repérer, vérifier, remplacer</strong> : repérer une pensée qui pèse (« ça va mal se passer »), vérifier ce qui la confirme ou non, et la remplacer par une pensée plus juste. Se demander : que dirais-je à une amie à ma place ?",
          "<strong>Le quart d'heure des soucis</strong> : noter les soucis quand ils arrivent, puis leur donner un rendez-vous fixe, en fin d'après-midi. Pour chacun : est-ce que je peux agir ? Si oui, quel petit pas ; sinon, le laisser passer.",
          "<strong>Revenir au corps</strong> : quelques minutes de respiration lente, ou nommer cinq choses que l'on voit, quatre que l'on entend, trois que l'on touche.",
        ],
        src: `<a href="https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/reframing-unhelpful-thoughts" target="_blank" rel="noopener noreferrer">NHS</a>, <a href="https://www.who.int/publications/i/item/9789240003927" target="_blank" rel="noopener noreferrer">OMS</a>, <a href="https://www.sante.fr/node/6918885" target="_blank" rel="noopener noreferrer">Psycom</a>.`,
      })}
      ${sites([
        { name: "Faire face au stress : le guide illustré de l'OMS", tag: "Livret et exercices audio, gratuits", lang: "en français", url: "https://www.who.int/publications/i/item/9789240003927", tone: "indigo",
          points: ["Cinq techniques de quelques minutes par jour, avec des dessins et des audios en français.", "Licence libre, à télécharger sur le site de l'OMS."] },
        { name: "S'aider soi-même, des outils pour tous", tag: "Psycom, organisme public d'information", lang: "en français", url: "https://www.sante.fr/node/6918885", tone: "jade",
          points: ["Une sélection d'applis et de sites sérieux : méditation, sommeil, respiration, journal de gratitude.", "Avec une mise en garde utile contre les programmes de « développement personnel » douteux."] },
        { name: "NHS : changer une pensée qui pèse", tag: "Exercice pas à pas", lang: "en anglais", url: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/reframing-unhelpful-thoughts", tone: "marigold",
          points: ["Les trois étapes « repérer, vérifier, remplacer », avec des exemples."] },
      ])}
      <p class="gnote">Ces outils accompagnent ; ils ne remplacent pas un professionnel de santé.</p>`,
  },
];


/* ==========================================================================
   2. Lire
   ========================================================================== */
const LIRE = [
  {
    id: "classiques", label: "Incontournables",
    html: () => `
      ${intro("Les listes de référence pour choisir un grand roman, en anglais comme en français.")}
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
      ${intro("Ce qui se vend et ce que les lecteurs aiment, chaque semaine.")}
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
      ${intro("Les sorties récentes qui valent le détour.")}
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
      ${intro("Des livres pour enfants et ados en français, classés par âge.")}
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
      ${intro("Lire gratuitement à New York, et trouver des livres en français.")}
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
   3. Cuisiner
   ========================================================================== */
const CUISINER = [
  {
    id: "francaise", label: "Cuisine française",
    html: () => `
      ${intro("Les classiques, la cuisine de tous les jours et les desserts, par des sites qui testent leurs recettes.")}
      ${sites([
        { name: "Marmiton", tag: "La plus grande base de recettes en français", lang: "en français", url: "https://www.marmiton.org/", tone: "hibiscus",
          points: ["Des dizaines de milliers de recettes notées par les lecteurs : prendre celles qui ont beaucoup d'avis."] },
        { name: "Ricardo", tag: "Le chef québécois, recettes testées", lang: "français et anglais", url: "https://www.ricardocuisine.com/", tone: "jade",
          points: ["Ingrédients et mesures d'Amérique du Nord : tout se trouve au supermarché d'ici.", "Une catégorie « 30 minutes » pour les soirs de semaine."] },
        { name: "Chocolate & Zucchini", tag: "Une cuisinière parisienne, depuis 2003", lang: "français et anglais", url: "https://cnz.to/vf/", tone: "marigold",
          points: ["Cuisine de marché, simple et de saison, chaque recette dans les deux langues."] },
        { name: "David Lebovitz", tag: "Un pâtissier américain installé à Paris", lang: "en anglais", url: "https://www.davidlebovitz.com/", tone: "indigo",
          points: ["Pâtisseries et plats français expliqués avec les mesures et les ingrédients américains."] },
        { name: "Jacques Pépin : Cooking at Home", tag: "Le grand chef, en vidéos courtes et gratuites", lang: "en anglais", url: "https://jp.foundation/video-series/jacques-at-home-2020", tone: "hibiscus",
          points: ["Omelette, poulet rôti, tartes : les gestes de base de la cuisine française, filmés dans sa cuisine américaine."] },
      ])}`,
  },
  {
    id: "vite", label: "Vite fait",
    html: () => `
      ${intro("Des dîners prêts en 15 à 30 minutes, avec des recettes fiables.")}
      ${sites([
        { name: "Ricardo : recettes en 30 minutes", tag: "Les soirs de semaine", lang: "français et anglais", url: "https://www.ricardocuisine.com/en/articles/recipes/2285-10-ricardo-staff-approved-dinners-you-can-make-in-30-minutes-or-less", tone: "jade",
          points: ["Les dîners préférés de l'équipe, prêts en 30 minutes ou moins."] },
        { name: "RecipeTin Eats", tag: "Plus de 1 500 recettes gratuites, cuisines du monde", lang: "en anglais", url: "https://www.recipetineats.com/", tone: "marigold",
          points: ["Rubriques « Quick & Easy » et repas en 15 minutes ; thaï, vietnamien, japonais, français, italien, mexicain…"] },
        { name: "Just One Cookbook", tag: "La cuisine japonaise de tous les jours", lang: "en anglais", url: "https://www.justonecookbook.com/", tone: "indigo",
          points: ["Une rubrique « moins de 30 minutes », avec photos de chaque étape et vidéos."] },
      ])}`,
  },
  {
    id: "ingredients", label: "Ingrédients d'ici",
    html: () => `
      ${intro("Faire une recette européenne avec ce qu'on trouve dans un supermarché new-yorkais.")}
      ${tips({
        title: "Les équivalences",
        items: [
          "<strong>Farine T45 ou T55</strong> : la farine européenne est plus fine et moins riche en protéines, plus proche de la <em>cake flour</em> ou de la <em>pastry flour</em>. L'<em>all-purpose flour (unbleached)</em> convient à presque tout ; la pâte est juste un peu plus ferme. La T65 correspond à l'<em>all-purpose</em>.",
          "<strong>Beurre</strong> : le beurre américain est un peu moins gras. Pour les pâtisseries et les sauces, prendre un <em>European-style butter</em> (souvent baratté à partir de crème maturée).",
          "<strong>Crème liquide entière</strong> : <em>heavy cream</em>, plus riche (environ 36 % contre 30 %), elle monte très bien en chantilly.",
          "<strong>Crème fraîche</strong> : vendue telle quelle chez les fromagers et chez Whole Foods. Sinon, la faire : de la <em>heavy cream</em> avec une cuillère de <em>buttermilk</em>, couverte, 12 à 24 heures à température ambiante.",
          "<strong>Fromage blanc</strong> : <em>fromage blanc</em> de Vermont Creamery, ou un yaourt grec nature. <strong>Lait ribot</strong> : <em>buttermilk</em>.",
          "<strong>Levure chimique</strong> : <em>baking powder</em>. <strong>Bicarbonate</strong> : <em>baking soda</em>. <strong>Maïzena</strong> : <em>cornstarch</em>. <strong>Sucre glace</strong> : <em>powdered</em> ou <em>confectioners' sugar</em>. <strong>Cassonade</strong> : <em>light brown sugar</em>, le plus proche.",
          "<strong>Mesures</strong> : les recettes d'ici comptent en <em>cups</em> ; le tableau de King Arthur donne le poids en grammes de chaque ingrédient. Four : 180 °C = 350 °F, 200 °C = 400 °F, 220 °C = 425 °F.",
        ],
        src: `<a href="https://www.davidlebovitz.com/american-baking/" target="_blank" rel="noopener noreferrer">David Lebovitz</a>, <a href="https://murrayscheese.com/dp/vermont-creamery-creme-fraiche" target="_blank" rel="noopener noreferrer">Murray's Cheese</a>, <a href="https://smittenkitchen.com/2010/04/make-your-own-creme-fraiche/" target="_blank" rel="noopener noreferrer">Smitten Kitchen</a>.`,
      })}
      ${sites([
        { name: "King Arthur : poids des ingrédients", tag: "Cups et cuillères converties en grammes", lang: "en anglais", url: "https://www.kingarthurbaking.com/learn/ingredient-weight-chart", tone: "jade",
          points: ["Le tableau de référence du plus ancien meunier américain."] },
      ])}
      <h4 class="gsub">Où les trouver</h4>
      <div class="gpicks">
        ${fiche("r154", "Fairway Market (86th St)", "Grand supermarché, fromages et épicerie fine")}
        ${fiche("r096", "Kalustyan's", "Épices, farines, produits de 80 pays")}
      </div>
      <p class="gmore">Plus d'adresses : ${rub("courses", "Courses & marchés")}</p>`,
  },
  {
    id: "epices", label: "Épices du monde",
    html: () => `
      ${intro("Cuisiner avec des épices : les meilleurs sites par cuisine, et où acheter à New York.")}
      ${sites([
        { name: "Ottolenghi", tag: "Moyen-Orient, légumes et épices", lang: "en anglais", url: "https://ottolenghi.co.uk/blogs/stories/ottolenghi-pantry", tone: "hibiscus",
          points: ["Des recettes autour des épices et condiments du chef (sumac, za'atar, harissa…), et beaucoup de légumes."] },
        { name: "Hot Thai Kitchen", tag: "Cuisine thaïe, par la cheffe Pailin", lang: "en anglais", url: "https://hot-thai-kitchen.com/", tone: "jade",
          points: ["Currys, nouilles, salades, avec une vidéo pour chaque recette."] },
        { name: "The Woks of Life", tag: "Cuisine chinoise, recettes d'une famille", lang: "en anglais", url: "https://thewoksoflife.com/", tone: "marigold",
          points: ["Sautés, raviolis, sauces : recettes testées, ingrédients expliqués."] },
        { name: "Maangchi", tag: "Cuisine coréenne", lang: "en anglais", url: "https://www.maangchi.com/", tone: "indigo",
          points: ["Kimchi, japchae, tteokbokki, avec vidéos."] },
        { name: "RecipeTin Eats", tag: "Thaï, vietnamien, indien, mexicain…", lang: "en anglais", url: "https://www.recipetineats.com/", tone: "hibiscus",
          points: ["Recettes du monde entier, testées, faciles à suivre."] },
        { name: "Burlap & Barrel", tag: "Épices d'origine unique, maison new-yorkaise", lang: "en anglais", url: "https://www.burlapandbarrel.com", tone: "jade",
          points: ["Achetées directement aux producteurs, livrées à domicile."] },
      ])}
      <div class="gpicks">${fiche("r096", "Kalustyan's (Murray Hill)", "La caverne aux épices de New York, depuis 1944")}</div>`,
  },
  {
    id: "sans-gluten", label: "Sans gluten",
    html: () => `
      ${intro("Si besoin : des recettes sans gluten testées.")}
      ${sites([
        { name: "King Arthur : recettes sans gluten", tag: "Pain, gâteaux, pâtes à tarte", lang: "en anglais", url: "https://www.kingarthurbaking.com/search?query=gluten-free", tone: "jade",
          points: ["Recettes testées avec leur propre mélange de farines sans gluten, ou d'autres."] },
        { name: "Ricardo : sans gluten", tag: "Des plats de tous les jours", lang: "français et anglais", url: "https://www.ricardocuisine.com/", tone: "marigold",
          points: ["Chercher « sans gluten » dans le site : plats, desserts et pains."] },
      ])}`,
  },
];

/* ==========================================================================
   4. Ma boussole : météo du jour, tableau de rêves (WOOP), pages du matin et
   rendez-vous créatifs, puis s'affirmer, oser, se sentir bien
   Seulement des pratiques évaluées par des essais contrôlés ou des
   méta-analyses (voir tools/guides-sources.md). Effets modestes : le dire.
   ========================================================================== */
const PUB = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const BOUSSOLE_TOP = [
  {
    id: "humeur", label: "Ma météo intérieure",
    html: () => `
      ${intro("Trois gestes par jour, le matin, le midi et le soir : choisir le temps qu'il fait en soi. Avec les semaines, on voit ce qui va avec les beaux moments, et on peut en prévoir davantage.")}
      ${renderHumeur()}
      ${tips({
        title: "Pourquoi ça aide",
        items: [
          "<strong>Mettre un mot sur ce qu'on ressent</strong> calme déjà un peu l'émotion : nommer, c'est prendre du recul.",
          "<strong>Relier l'humeur à la journée</strong> (des gens, dehors, bouger, une nuit complète) montre ce qui fait du bien. On peut alors le remettre dans l'agenda, sans attendre d'en avoir envie.",
          "Si plusieurs semaines restent grises, ou si ça pèse trop, en parler à un médecin ou à quelqu'un de confiance. Ce suivi ne remplace pas un professionnel.",
        ],
        src: PUB("https://pubmed.ncbi.nlm.nih.gov/17576282/", "Lieberman et coll., Psychological Science, 2007") + ", " + PUB("https://pmc.ncbi.nlm.nih.gov/articles/PMC2882847", "Mazzucchelli et coll., J. of Positive Psychology, 2010") + ".",
      })}`,
  },
  {
    id: "reves", label: "Mes rêves (WOOP)",
    html: () => `
      ${intro("Un tableau de rêves qui marche : chaque image a son obstacle et son plan. Rêver seulement, sans penser aux obstacles, donne une sensation agréable mais fait baisser l'énergie pour agir. Le rêve suivi de l'obstacle, puis du plan, aide vraiment à avancer.")}
      ${tips({
        title: "La méthode WOOP, en quatre temps",
        items: [
          "<strong>Souhait</strong> : quelque chose qui compte et qui est possible, pour les semaines ou les mois qui viennent.",
          "<strong>Résultat</strong> : imaginer, quelques instants, le meilleur résultat et ce qu'on ressentira.",
          "<strong>Obstacle</strong> : chercher l'obstacle intérieur le plus probable (une peur, une habitude, la fatigue du soir), pas celui des autres.",
          "<strong>Plan</strong> : « Si [l'obstacle] arrive, alors je [une action précise]. »",
          "Le refaire de temps en temps : le tableau change avec nous.",
        ],
        src: PUB("https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892", "Wang, Wang et Gai, méta-analyse, Frontiers in Psychology, 2021") + ", " + PUB("https://researchonline.lse.ac.uk/id/eprint/46284", "Kappes et Oettingen, J. of Experimental Social Psychology, 2011") + ", " + PUB("https://woopmylife.org/", "WOOP, le site de la chercheuse Gabriele Oettingen") + ".",
      })}
      ${renderBoard()}`,
  },
  {
    id: "creer", label: "The Artist's Way",
    html: () => `
      ${intro("Deux rituels du livre <cite>The Artist's Way</cite> de Julia Cameron, à lire en entier pour aller plus loin : un chapitre par semaine, pendant douze semaines.")}
      ${tips({
        title: "Les pages du matin",
        items: [
          "Au réveil, avant le reste, écrire trois pages à la main, sans s'arrêter, tout ce qui passe par la tête.",
          "Ce n'est pas de l'écriture « réussie » : les petits soucis, les listes, les idées en vrac, tout y va.",
          "Ne pas les relire au début, ni les montrer : elles servent à vider la tête pour faire de la place.",
        ],
      })}
      ${tips({
        title: "Le rendez-vous créatif (« artist date »)",
        items: [
          "Une fois par semaine, une à deux heures seule, pour quelque chose qui émerveille ou amuse : pas utile, pas un devoir.",
          "Le prévoir à l'avance, comme un rendez-vous, et le protéger.",
          "Idées : dessiner devant un tableau au musée, fouiller une friperie, une balade dans un quartier inconnu, un concert de jazz, un atelier de poterie, un film seule, une librairie.",
        ],
      })}
      <p class="gmore">Des idées dans l'appli : ${rub("musees", "Musées & art")} · ${rub("balades", "Balades")} · ${rub("shopping", "Shopping")} · ${rub("cinema", "Cinéma")} · ${rub("soir", "Sortir le soir")} · ${rub("cours", "Sport et activités")} · ${rub("lire", "Lire")}</p>
      ${renderCreer()}
      ${tips({
        title: "Ce qu'en dit la recherche",
        items: [
          "Les pages du matin elles-mêmes n'ont pas été testées en essai contrôlé : c'est un rituel d'artiste, à essayer pour voir.",
          "Des idées voisines sont étudiées : écrire librement sur ce qu'on vit a un petit effet positif, et les jours où l'on fait quelque chose de créatif, on se sent plus en forme et plus épanouie le lendemain.",
        ],
        src: PUB("https://pubmed.ncbi.nlm.nih.gov/17073523/", "Frattaroli, méta-analyse, Psychological Bulletin, 2006") + ", " + PUB("https://www.tandfonline.com/doi/full/10.1080/17439760.2016.1257049", "Conner, DeYoung et Silvia, J. of Positive Psychology, 2018") + ", " + PUB("https://juliacameronlive.com/", "le site de Julia Cameron") + ".",
      })}`,
  },
];
const OSER = [
  {
    id: "affirmer", label: "S'affirmer",
    html: () => `
      ${intro("S'affirmer, c'est dire ce qu'on pense et ce qu'on veut, calmement, en respectant l'autre et soi-même. Ça s'apprend comme une langue : quelques phrases types, puis de l'entraînement.")}
      ${tips({
        title: "Demander quelque chose, en quatre temps",
        items: [
          "<strong>Les faits</strong>, sans jugement : « Ça fait trois fois que la réunion déborde après 18 h. »",
          "<strong>Ce que je ressens</strong> : « Je suis fatiguée et je rate mon cours. »",
          "<strong>Ce dont j'ai besoin</strong> : « J'ai besoin de partir à l'heure. »",
          "<strong>Une demande précise et faisable</strong> : « Est-ce qu'on peut finir à 18 h, et reporter le reste ? »",
          "Parler en « je » plutôt qu'en « tu » : « je n'ai pas compris » passe mieux que « tu t'expliques mal ».",
        ],
        src: PUB("https://ehs.stonybrook.edu/commcms/psychology/_pdfs/faculty/Speed_et_al-2017-Clinical_Psychology__Science_and_Practice.pdf", "Speed, Goldstein et Goldfried, Clinical Psychology: Science and Practice, 2018") + " (revue des essais sur l'entraînement à l'affirmation de soi).",
      })}
      ${tips({
        title: "Dire non",
        items: [
          "Court et poli : « Non, merci, ce ne sera pas possible. » Une raison suffit, pas besoin de se justifier longuement.",
          "Si l'autre insiste, répéter la même phrase, calmement, sans monter le ton.",
          "Proposer une autre solution seulement si on en a envie : « Pas ce soir, mais samedi, oui. »",
          "Prendre le temps de répondre : « Je te redis demain » est une vraie réponse.",
        ],
      })}
      ${tips({
        title: "Critiques et compliments",
        items: [
          "Une critique : écouter jusqu'au bout, demander un exemple précis, reconnaître ce qui est juste, et dire tranquillement ce qui ne l'est pas.",
          "Un compliment : répondre « merci, ça me fait plaisir », sans le minimiser.",
          "Faire un compliment sincère et précis : « Ta façon de présenter le projet était très claire. »",
        ],
      })}
      ${tips({
        title: "S'entraîner par petits pas",
        items: [
          "Commencer par des situations faciles : demander un renseignement dans un magasin, renvoyer un plat froid, donner son avis dans un petit groupe.",
          "Monter d'un cran quand ça devient facile. L'appréhension baisse à chaque essai.",
          "Répéter la phrase à voix haute avant, comme une réplique.",
        ],
        src: PUB("https://ehs.stonybrook.edu/commcms/psychology/_pdfs/faculty/Speed_et_al-2017-Clinical_Psychology__Science_and_Practice.pdf", "Speed et coll., 2018") + ".",
      })}
      <p class="gmore">Pour pratiquer à l'oral : ${rub("cours", "Cours & ateliers")} (prise de parole, improvisation) · ${rub("rencontres", "Rencontres")}</p>`,
  },
  {
    id: "oser", label: "Oser agir",
    html: () => `
      ${intro("La confiance vient souvent après l'action, pas avant : on ose un petit pas, il se passe mieux que prévu, et le suivant devient plus facile.")}
      ${tips({
        title: "Passer de l'envie à l'action",
        items: [
          "<strong>Transformer une plainte en objectif</strong> : « je ne vois personne » devient « aller à un atelier par semaine en janvier ».",
          "<strong>Rêve, obstacle, plan</strong> : imaginer le résultat souhaité, puis l'obstacle le plus probable (en soi, pas chez les autres), puis la parade.",
          "<strong>Le plan « si… alors… »</strong> : « Si c'est jeudi 18 h, alors je pars au cours directement depuis le bureau. » Décider à l'avance du quand et du où double presque les chances de passer à l'acte.",
          "<strong>Découper</strong> : une première étape si petite qu'elle semble ridicule (regarder le site, réserver une séance d'essai).",
          "<strong>Faire un bilan juste</strong> après : ce qui a marché, une chose à améliorer. Ne pas laisser un détail raté effacer le reste.",
        ],
        src: PUB("https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f", "Gollwitzer et Sheeran, méta-analyse de 94 études, Advances in Experimental Social Psychology, 2006") + ".",
      })}
      ${tips({
        title: "Se parler comme à une amie",
        items: [
          "Après un échec ou une maladresse, se demander : que dirais-je à une amie dans la même situation ? Puis se le dire.",
          "Se rappeler que tout le monde se trompe : ça fait partie de l'expérience commune, ce n'est pas une preuve qu'on est nulle.",
          "Viser « assez bien » plutôt que parfait, surtout pour les premières fois.",
        ],
        src: PUB("https://link.springer.com/10.1007/s12671-019-01134-6", "Ferrari et coll., méta-analyse de 27 essais, Mindfulness, 2019") + ".",
      })}`,
  },
  {
    id: "bien", label: "Se sentir bien",
    html: () => `
      ${intro("Des petites habitudes qui augmentent le bien-être, testées dans des essais contrôlés. Leurs effets sont réels mais modestes : c'est leur répétition, et leur mélange, qui compte.")}
      ${tips({
        title: "Ce qui a fait ses preuves",
        items: [
          "<strong>Voir des gens</strong>, souvent : des liens réguliers comptent autant pour la santé que bouger ou bien manger. Un rendez-vous fixe chaque semaine (cours, chorale, café) est le plus simple.",
          "<strong>Rendre service</strong> : faire quelques petits gestes gentils dans une même journée (un café offert, un coup de main, un mot de remerciement).",
          "<strong>Remarquer le bon</strong> : le soir, noter trois choses qui se sont bien passées et pourquoi ; ou écrire à quelqu'un ce qu'on lui doit.",
          "<strong>Imaginer son meilleur futur</strong> : écrire 15 minutes, quelques jours de suite, la vie qu'on aurait dans quelques années si tout se passait bien. Ça aide à voir l'avenir avec plus d'optimisme et à clarifier ce qu'on veut.",
          "<strong>Prévoir des activités qui font du bien ou qui ont du sens</strong>, et les mettre dans l'agenda comme un rendez-vous : on n'attend pas d'en avoir envie.",
          "<strong>Deux heures de nature par semaine</strong>, en une fois ou en plusieurs : parcs, berges, jardins.",
        ],
        src: [
          PUB("https://journals.plos.org/plosmedicine/article/info:doi/10.1371/journal.pmed.1000316", "Holt-Lunstad et coll., PLoS Medicine, 2010"),
          PUB("https://ora.ox.ac.uk/objects/uuid:4701365b-5760-4ece-a390-857a5f7b3c0c", "Curry et coll., J. of Experimental Social Psychology, 2018"),
          PUB("https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6756746/", "Carrillo et coll., PLoS One, 2019"),
          PUB("https://pmc.ncbi.nlm.nih.gov/articles/PMC2882847", "Mazzucchelli et coll., J. of Positive Psychology, 2010"),
          PUB("https://ore.exeter.ac.uk/repository/handle/10871/37706", "White et coll., Scientific Reports, 2019"),
          PUB("https://pubmed.ncbi.nlm.nih.gov/23390882/", "Bolier et coll., BMC Public Health, 2013"),
        ].join(", ") + ".",
      })}
      <p class="gmore">Pour voir du monde : ${rub("rencontres", "Rencontres")} · ${rub("cours", "Cours & ateliers")} · Nature : ${rub("parcs", "Parcs & plages")} · ${rub("balades", "Balades")}</p>`,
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
/* Deux badges (choix de Julie, 19 déc.) : prouvé et probable = « Validé par la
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
        ${test ? `<p class="gcard__essai">🧪 Essaie-la 3 jours, garde-la si ça marche pour toi.</p>
        <label class="gcard__garde"><input type="checkbox" data-garde="${key}" tabindex="-1" ${kept ? "checked" : ""}> Je la garde</label>` : ""}
        <p class="gtips__src">Sources : ${src(c.src)}.</p>
        <button class="gcard__turn gcard__turnback" data-flip="${id}" tabindex="-1">↺ Retourner</button>
      </div>
    </div>
  </article>`;
};
const RANK = { prouve: 0, probable: 0, peu: 1 };
const cartes = (list) => `<div class="gcards">${list.map((c, i) => [c, i]).sort((a, b) => RANK[a[0].lvl] - RANK[b[0].lvl] || a[1] - b[1]).map(([c]) => carte(c)).join("")}</div>`;
const LEGENDE = `<p class="glegend"><span class="lvl lvl--prouve">🔬 Validé par la recherche</span> : des études solides montrent que ça aide. <span class="lvl lvl--peu">🧪 À tester sur soi</span> : une méthode connue, pas encore vérifiée par la recherche ; on l'essaie trois jours et on la garde si elle marche. Touchez une carte pour la retourner.</p>`;

const APA = ["https://www.apa.org/topics/research/multitasking", "American Psychological Association"];
const MONSELL = ["https://pubmed.ncbi.nlm.nih.gov/12639695/", "Monsell, Trends in Cognitive Sciences, 2003"];
const GOLLW = ["https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f", "Gollwitzer et Sheeran, 2006 (94 études)"];
const ZEIG = ["https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html", "Ghibellini et Meier, méta-analyse, 2025"];
const DUNL = ["https://www.psychologicalscience.org/journals/pspi/1529100612453266/", "Dunlosky et coll., Psychological Science in the Public Interest, 2013"];

const TRAVAIL = [
  {
    id: "organiser", label: "S'organiser",
    html: () => `
      ${intro("Les grandes théories pour choisir quoi faire et quand. D'abord celles que la recherche valide, puis celles à tester sur soi.")}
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
      <p class="gmore">Pour la fin de journée et le sommeil : ${rub("dormir", "Dormir et apaiser le stress")}</p>`,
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

const GUIDES = { dormir: DORMIR, lire: LIRE, cuisiner: CUISINER, boussole: [...BOUSSOLE_TOP, ...OSER], travail: TRAVAIL };
const current = {}; // sous-partie ouverte, par rubrique (le temps de la session)

/* ---------- Mes repères (rythme) ---------- */
const REPERES = [
  ["lever", "Lever"],
  ["contact", "Premier échange"],
  ["debut", "Début de journée"],
  ["diner", "Dîner"],
  ["coucher", "Coucher"],
];
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const R = () => (carnet.reperes ||= { t: {}, d: {} });

function renderReperes() {
  const r = R(), today = dayKey(new Date());
  const done = r.d[today] || [];
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const fmt = new Intl.DateTimeFormat("fr-FR", { weekday: "narrow" });
  return `
    <section class="reperes" aria-labelledby="reperes-t">
      <h4 class="gtips__title" id="reperes-t">Mes repères</h4>
      <p class="reperes__lede">Choisis l'heure visée pour chaque repère, puis coche le soir ceux qui ont été tenus à trois quarts d'heure près. Tout reste sur ce téléphone.</p>
      <ul class="reperes__list">
        ${REPERES.map(([k, label]) => `
          <li class="reperes__row">
            <label class="reperes__check"><input type="checkbox" data-rep-done="${k}" ${done.includes(k) ? "checked" : ""}> ${label}</label>
            <input class="reperes__time" type="time" data-rep-time="${k}" value="${esc(r.t[k] || "")}" aria-label="Heure visée : ${label}">
          </li>`).join("")}
      </ul>
      <p class="reperes__lede">Noter aussi l'humeur du jour : <a class="glink" href="#r-boussole">Ma boussole ›</a></p>
      <div class="reperes__week" aria-label="Les sept derniers jours">
        ${days.map((d) => { const n = (r.d[dayKey(d)] || []).length; return `<span class="reperes__day"><span class="reperes__dots" aria-label="${n} repère${n > 1 ? "s" : ""} sur 5">${REPERES.map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>${fmt.format(d)}</span>`; }).join("")}
      </div>
    </section>`;
}

function keepRecent(r) {
  const limit = new Date(); limit.setDate(limit.getDate() - 30);
  const min = dayKey(limit);
  for (const k of Object.keys(r.d)) if (k < min) delete r.d[k];
}

/* ---------- Rendu et événements ---------- */
export function renderGuide(id) {
  const parts = GUIDES[id];
  if (!parts) return "";
  if (id === "boussole") return `
    <div class="gbody bous-page" id="gbody">
      ${BOUSSOLE_TOP.map((p) => `<h3 class="bous__h">${p.label}</h3>${p.html()}`).join("")}
      <details class="bous__more">
        <summary>Plus de conseils : s'affirmer, oser, se sentir bien</summary>
        ${OSER.map((p) => `<h3 class="bous__h">${p.label}</h3>${p.html()}`).join("")}
      </details>
    </div>`;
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
export function bindGuide(root, id) {
  active = id;
  if (id === "boussole") fillBoard(root);
  if (bound.has(root)) return;
  bound.add(root);
  root.addEventListener("click", (e) => {
    if (active === "boussole" && bousClick(e, root)) return;
    const f = e.target.closest("[data-flip]");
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
      (open ? back.querySelector(".gcard__turnback") : front).focus({ preventScroll: true });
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
  root.addEventListener("change", (e) => {
    const t = e.target;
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
    if (t.matches("[data-rep-time]")) {
      const r = R();
      if (/^\d{2}:\d{2}$/.test(t.value)) r.t[t.dataset.repTime] = t.value; else delete r.t[t.dataset.repTime];
      save();
    } else if (t.matches("[data-rep-done]")) {
      const r = R(), today = dayKey(new Date());
      const set = new Set(r.d[today] || []);
      t.checked ? set.add(t.dataset.repDone) : set.delete(t.dataset.repDone);
      r.d[today] = REPERES.map(([k]) => k).filter((k) => set.has(k));
      keepRecent(r);
      save();
      const week = root.querySelector(".reperes");
      if (week) week.outerHTML = renderReperes();
    }
  });
}
