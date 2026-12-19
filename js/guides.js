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
      <p class="gnote">Ces outils accompagnent ; ils ne remplacent pas un professionnel de santé.</p>
      ${TALK}`,
  },
];

/* Ligne discrète « Besoin de parler » (à confirmer par Julie : mettre TALK = "" pour la retirer). */
const TALK = `<p class="gtalk"><strong>Besoin de parler à quelqu'un ?</strong> À New York, le <a href="https://www.nyc.gov/site/doh/health/health-topics/988.page" target="_blank" rel="noopener noreferrer">988</a> répond jour et nuit, gratuitement et en toute confidentialité, par appel, SMS ou chat, aussi quand on est simplement stressée ou débordée. Au téléphone, plus de 200 langues.</p>`;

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
    id: "jeunesse", label: "Jeunesse",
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

const GUIDES = { dormir: DORMIR, lire: LIRE, cuisiner: CUISINER };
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
  if (bound.has(root)) return;
  bound.add(root);
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-gpart]");
    if (!b || !GUIDES[active]) return;
    const id = active;
    current[id] = b.dataset.gpart;
    const part = GUIDES[id].find((p) => p.id === b.dataset.gpart);
    root.querySelector("#gbody").innerHTML = part.html();
    root.querySelectorAll("[data-gpart]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    b.scrollIntoView({ block: "nearest", inline: "center" });
  });
  root.addEventListener("change", (e) => {
    const t = e.target;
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
