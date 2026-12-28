/* ==========================================================================
   Rubrique-guide « L'art de la conversation » (famille Vivre ici).
   Les phrases à dire sont en anglais ; les explications en français.
   - Tout le texte est fixe (aucune donnée extérieure injectée en HTML).
   - Études vérifiées le 19 déc. 2026.
   - MOMENT : la « carte du moment » (trois sujets dont New York parle).
     À RAFRAÎCHIR le 1er et le 15 de chaque mois (tâche de mise à jour) :
     changer `date` et les trois sujets, sans rien d'autre. Sujets légers
     seulement (sport, culture, ville, saison) : pas de faits divers, pas de
     drame, pas de sujet qui divise ; deux sources datées par sujet.
   ========================================================================== */

import { actuTab } from "./actu.js";
export const MOMENT = {
  date: "28 décembre 2026",
  sujets: [
    {
      t: "Knicks contre Spurs, le match de Noël",
      fr: "Les Knicks, champions en juin pour la première fois depuis 1973, ont perdu 93 à 91 le 25 décembre au Madison Square Garden, contre l'équipe battue en finale. Le Français Victor Wembanyama a marqué 41 points : un sujet tout trouvé quand on parle français.",
      en: "Did you watch the Christmas game? Wembanyama was unreal.",
      src: [["https://bleacherreport.com/articles/25548929-spurs-beat-knicks-nba-finals-rematch-box-score-player-stats-highlights-christmas-day-2026", "Bleacher Report, 25 déc. 2026"], ["https://www.dhnet.be/sports/basket/2026/12/25/nba-les-spurs-de-wembanyama-auteur-de-41-points-soffrent-les-knicks-UH6PGEVBDBGLBHHXU43JDDQ3HY/", "DH, en français"]],
    },
    {
      t: "Le réveillon de Times Square",
      fr: "Une boule lumineuse descend à minuit depuis 1907. Cette année, on annonce Fitz & The Tantrums, Ashe et Jessica Vosk, et un temps sec, autour de 2 °C. Beaucoup de New-Yorkais n'y sont jamais allés, et le disent avec fierté : demander pourquoi suffit à lancer la conversation.",
      en: "Have you ever actually done Times Square on New Year's Eve?",
      src: [["https://www.timessquarenyc.org/news-and-press-releases/nye-2027-artist-release", "Times Square Alliance, 22 déc. 2026"], ["https://www.accuweather.com/en/weather-news/new-years-eve-forecast-west-faces-stormiest-weather-to-end-2026/1980552", "AccuWeather, prévisions"]],
    },
    {
      t: "De la pluie, toujours pas de neige",
      fr: "Central Park a reçu 77 mm d'eau le 24 décembre : autant que le jour de décembre le plus arrosé, en 1909. Une deuxième tempête est annoncée ce lundi 28, avec de fortes rafales. Et toujours pas de Noël blanc.",
      en: "Did you get soaked on Christmas Eve?",
      src: [["https://www.ecoticias.com/en/central-park-december-rain-record-tied-1909-christmas-eve-nws/54965/", "Ecoticias, d'après le National Weather Service"], ["https://www.express-gazette.com/climate-environment/nor-easter-returns-to-batter-new-york-city-with-wind-and-heavy-rain-331372", "Express Gazette, 27 déc. 2026"]],
    },
  ],
};

/** Contenu de la rubrique. `h` = briques d'affichage de js/guides.js (évite un import circulaire). */
export function conversationParts(h) {
  const { cartes, LEGENDE, sites, intro, rub, PUB, esc } = h;
  const src = (list) => list.map(([u, l]) => PUB(u, l)).join(", ");

  const HUANG = ["https://www.hbs.edu/faculty/Pages/item.aspx?num=52115", "Huang et coll., Journal of Personality and Social Psychology, 2017"];
  const KARDAS = ["https://www.apa.org/news/press/releases/2021/09/deep-conversations-strangers", "Kardas, Kumar et Epley, Journal of Personality and Social Psychology, 2022"];
  const BOOTHBY = ["https://pubmed.ncbi.nlm.nih.gov/30183512/", "Boothby et coll., Psychological Science, 2018"];
  const EPLEY = ["https://pubmed.ncbi.nlm.nih.gov/25019381/", "Epley et Schroeder, Journal of Experimental Psychology: General, 2014"];
  const SANDSTROM = ["https://repository.essex.ac.uk/15300/", "Sandstrom et Dunn, Personality and Social Psychology Bulletin, 2014"];
  const BARISTA = ["https://repository.essex.ac.uk/15301/", "Sandstrom et Dunn, Social Psychological and Personality Science, 2014"];
  const MASTRO = ["https://pmc.ncbi.nlm.nih.gov/articles/PMC7958231/", "Mastroianni et coll., PNAS, 2021"];
  const ZHAO = ["https://bfi.uchicago.edu/news/why-we-dont-dole-out-many-compliments-but-should/", "Zhao et Epley, Journal of Personality and Social Psychology, 2021"];

  return [
    {
      id: "etudes", label: "Ce que dit la recherche",
      html: () => `
        ${cartes([
          { t: "Poser des questions de relance", lvl: "prouve",
            idea: "Les gens apprécient davantage ceux qui posent des questions, surtout des questions qui rebondissent sur ce qu'ils viennent de dire.",
            why: "dans des conversations réelles et des speed datings, ceux qui posaient plus de questions étaient plus appréciés et obtenaient plus de seconds rendez-vous. Ce sont les relances (« et alors ? », « comment ça ? ») qui comptent le plus, pas les questions qui changent de sujet.",
            tip: "reprendre un mot de la réponse de l'autre et en faire une question : « Brooklyn? Which part? »",
            defi: "dans la prochaine conversation, poser trois relances d'affilée avant de parler de soi.",
            src: [HUANG] },
          { t: "Oser aller un peu plus loin", lvl: "prouve",
            idea: "On croit que les inconnus préfèrent les banalités. En fait, ils apprécient qu'on parle de choses qui comptent.",
            why: "dans douze expériences (plus de 1 800 personnes), des inconnus qui devaient se poser des questions profondes ont trouvé la conversation moins gênante et plus agréable qu'ils ne l'avaient prévu, et se sont sentis plus proches.",
            tip: "après quelques échanges légers, une question sur ce qui compte : « What's something you're excited about right now? »",
            defi: "poser une question « un cran plus profonde » à une personne rencontrée cette semaine.",
            src: [KARDAS] },
          { t: "On nous apprécie plus qu'on ne le croit", lvl: "prouve",
            idea: "Après une conversation, on sous-estime à quel point l'autre nous a trouvés sympathiques.",
            why: "dans plusieurs études (en laboratoire, entre colocataires d'université, en atelier), les gens pensaient avoir moins plu qu'en réalité. Les chercheurs appellent cela le « liking gap ».",
            tip: "quand on se repasse la conversation en se trouvant maladroite, se rappeler que l'autre en garde presque toujours un meilleur souvenir.",
            defi: "après une rencontre, envoyer le petit message de suite qu'on n'aurait pas osé envoyer.",
            src: [BOOTHBY] },
          { t: "Parler à des inconnus rend plus heureux", lvl: "prouve",
            idea: "On pense qu'on sera mieux tranquille dans son coin. Les expériences disent le contraire.",
            why: "des voyageurs de trains et de bus de Chicago qui devaient parler à leur voisin ont eu un trajet plus agréable que ceux restés seuls, alors qu'ils prévoyaient l'inverse. Et les voisins abordés étaient, eux aussi, contents.",
            tip: "commencer petit : un commentaire sur ce que l'on vit ensemble (la file, la météo, le chien d'à côté).",
            defi: "une conversation de deux minutes avec un inconnu aujourd'hui.",
            src: [EPLEY] },
          { t: "Les petits liens comptent", lvl: "probable",
            idea: "Le barista, la voisine de cours, le vendeur du marché : ces liens légers rendent les journées meilleures.",
            why: "dans deux études, les jours où les gens avaient plus d'échanges avec des connaissances légères, ils se sentaient plus heureux et plus reliés aux autres. Dans une autre étude, sourire et échanger trois mots avec le barista rendait de meilleure humeur que payer le plus vite possible.",
            tip: "apprendre le prénom d'une personne qu'on croise souvent et s'en servir la fois suivante.",
            defi: "cette semaine, deux vrais échanges avec des habitués : café, salle de sport, marché.",
            src: [SANDSTROM, BARISTA] },
          { t: "Faire un compliment sincère", lvl: "prouve",
            idea: "On hésite à complimenter de peur de gêner. On sous-estime beaucoup le plaisir que ça fait.",
            why: "dans plusieurs expériences, ceux qui faisaient un compliment pensaient que l'autre serait mal à l'aise ; en réalité, il était bien plus content que prévu.",
            tip: "complimenter un choix plutôt qu'un physique : un livre, un sac, une veste, une question posée en cours. À New York, c'est une façon tout à fait normale d'engager la conversation.",
            defi: "un compliment précis et sincère à une inconnue aujourd'hui.",
            src: [ZHAO] },
          { t: "Savoir quand s'arrêter", lvl: "prouve",
            idea: "Les conversations se terminent rarement au moment où les deux personnes le voudraient.",
            why: "sur près de mille conversations étudiées, elles n'ont presque jamais fini quand les deux le souhaitaient ; souvent, l'une voulait arrêter plus tôt, l'autre continuer. Et on ne devine pas bien ce que l'autre veut.",
            tip: "partir sur une bonne note, avant le silence gênant, avec une phrase gentille sur l'échange : « It was so nice talking to you! »",
            defi: "terminer une conversation au moment où elle va bien, et noter la sensation.",
            src: [MASTRO] },
          { t: "La méthode FORD", lvl: "peu",
            idea: "Quatre réserves de sujets : Family, Occupation, Recreation, Dreams (famille, travail, loisirs, rêves).",
            why: "c'est un aide-mémoire de livres de conseils, jamais testé. Il marche surtout parce qu'il pousse à poser des questions, ce qui est prouvé. Attention, la famille peut être un sujet sensible avec un inconnu.",
            tip: "passer vite de « Occupation » à « Recreation » et « Dreams » : c'est là que les gens s'animent.",
            defi: "dans une conversation, tenter une question « Dreams » : « If you had a free month, what would you do? »",
            src: [HUANG] },
        ])}
        <p class="gmore">Pour mettre tout ça en pratique : ${rub("rencontres", "Rencontres")}</p>`,
    },
    {
      id: "moment", label: "Les clés de l'actu",
      html: () => actuTab(h, [{ id: "newyork", label: "🗽 New York", html: () => `
        <div class="gmoment">
          <p class="gmoment__date">Trois sujets dont New York parle · ${esc(MOMENT.date)}</p>
          ${MOMENT.sujets.map((s) => `
            <div class="gmoment__item">
              <h4 class="gtips__title">${s.t}</h4>
              <p>${s.fr}</p>
              <p class="gsay__en" lang="en">${s.en}</p>
              <p class="gtips__src">Sources : ${src(s.src)}.</p>
            </div>`).join("")}
        </div>
        ${intro("Pour suivre l'actualité sans y passer des heures : des lettres d'information gratuites, à lire en cinq minutes dans le métro, et des sites qui se renouvellent chaque jour.")}
        ${sites([
          { name: "Morning Brew", tag: "Lettre gratuite · chaque matin de semaine", lang: "en anglais", url: "https://www.morningbrew.com/daily", tone: "marigold",
            points: ["L'actualité économique, la tech et la culture, avec humour", "Cinq minutes de lecture"] },
          { name: "1440 Daily Digest", tag: "Lettre gratuite · chaque matin", lang: "en anglais", url: "https://join1440.com/", tone: "marigold",
            points: ["Les nouvelles du monde, des sciences et de la culture", "Ton neutre, sans parti pris"] },
          { name: "Up First (NPR)", tag: "Podcast gratuit · chaque matin de semaine", lang: "en anglais", url: "https://www.npr.org/podcasts/510318/up-first", tone: "indigo",
            points: ["Les trois grandes nouvelles du jour en un quart d'heure", "Idéal en marchant vers le métro"] },
          { name: "THE CITY · Scoop", tag: "Lettre gratuite · New York, chaque matin de semaine", lang: "en anglais", url: "https://www.thecity.nyc/the-scoop/", tone: "jade",
            points: ["Média local à but non lucratif", "Les nouvelles de la ville, les sorties, la météo"] },
          { name: "Gothamist · Early Addition", tag: "Lettre gratuite · New York, chaque matin de semaine", lang: "en anglais", url: "https://gothamist.com/newsletters", tone: "jade",
            points: ["Le site de la radio publique WNYC", "Aussi « On The Way », sur le métro et les transports"] },
          { name: "Hell Gate", tag: "Site et lettre · New York", lang: "en anglais", url: "https://hellgatenyc.com/", tone: "jade",
            points: ["La ville vue par des journalistes new-yorkais, ton piquant", "Une partie des articles réservée aux abonnés"] },
          { name: "The New Yorker", tag: "Magazine · lettres gratuites", lang: "en anglais", url: "https://www.newyorker.com/newsletters", tone: "hibiscus",
            points: ["« Goings On » : les expositions, pièces et concerts qui font parler", "Quelques articles gratuits par mois"] },
          { name: "Vulture", tag: "Culture populaire", lang: "en anglais", url: "https://www.vulture.com/", tone: "hibiscus",
            points: ["Séries, films, musique, célébrités : ce dont tout le monde parle", "Une partie des articles réservée aux abonnés"] },
          { name: "Time Out New York", tag: "Sorties", lang: "en anglais", url: "https://www.timeout.com/newyork", tone: "hibiscus",
            points: ["Les nouveautés et les sorties de la semaine", "Pour répondre à « Anything fun this weekend? »"] },
        ])}` }]),
    },
  ];
}
