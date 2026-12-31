/* ==========================================================================
   « Les clés de l'actu » : onglet de « L'art de la conversation ».
   - Tout le texte est fixe : résumés réécrits, jamais de phrase ni de photo
     reprise d'un journal, et des liens vers les articles.
   - EDITION : chaque semaine, trois sujets en France et trois dans le monde
     (le dernier est une avancée en sciences), chacun avec le drapeau du pays.
     À RENOUVELER à chaque mise à jour hebdomadaire : mode d'emploi et règles
     de neutralité dans les outils
   - PRESIDENTIELLE : positions des candidats, montrées avant les noms.
   - Une opinion politique est une donnée sensible : RIEN de ce qui est touché
     ici n'est enregistré, ni dans le carnet ni ailleurs.
   ========================================================================== */

import { country } from "./flags.js";

export const EDITION = {
  titre: "Édition du 31 décembre 2026",
  france: [
    {
      tone: "hibiscus", pays: ["FR"], k: "Politique", t: "Les budgets 2027 passent le dernier contrôle",
      s: "Le Conseil constitutionnel valide presque tout, deux jours avant le Nouvel An.",
      quoi: "Il avait reçu onze recours contre les budgets de l'État et de la Sécurité sociale. Dans sa décision du 30 décembre, il retire quelques mesures, dont la « taxe lapin », une pénalité pour les rendez-vous médicaux manqués.",
      pourquoi: "Sans budget voté à temps, l'État tourne au ralenti avec une loi provisoire. Le Premier ministre, Sébastien Lecornu, souligne que c'est la première fois depuis la dissolution de 2024 que les deux textes sont prêts au 1er janvier.",
      debat: "Les textes ont été adoptés avec le 49.3, sans vote final des députés. Le gouvernement met en avant la stabilité ; ses opposants contestent toujours des mesures validées, comme celle sur les indemnités de licenciement.",
      mot: ["Promulguer", "Signer une loi déjà votée pour qu'elle puisse s'appliquer. C'est le président de la République qui le fait."],
      src: [["https://www.france24.com/fr/france/20261230-l-essentiel-du-budget-de-l-%C3%A9tat-pour-2027-valid%C3%A9-par-le-conseil-constitutionnel", "France 24, 30 déc."], ["https://fr.news.yahoo.com/france-conseil-constitutionnel-valide-lessentiel-220106702.html", "Yahoo Actualités, 30 déc."], ["https://www.politiquematin.fr/budget-2027-conseil-constitutionnel-decision-censure-919", "Politique Matin, 30 déc."]],
    },
    {
      tone: "indigo", pays: ["FR"], k: "Vie quotidienne", t: "Ce qui change le 1er janvier",
      s: "Le timbre, le gaz, la voiture : plusieurs règles et tarifs bougent en même temps.",
      quoi: "La lettre verte passe de 1,52 à 1,67 €, et le prix repère du gaz monte de 3,9 %. Se garer à moins de 5 mètres avant un passage piéton coûtera 135 €.",
      pourquoi: "Ce sont de petites sommes, mais elles tombent toutes en même temps. Le Smic, lui, n'augmente pas en janvier : sa hausse a été avancée au 1er décembre.",
      debat: "Les aides au logement et la prime d'activité sont gelées. C'est une économie pour l'État, et un peu de pouvoir d'achat en moins pour les ménages qui les touchent.",
      mot: ["Prix repère", "Un prix moyen publié chaque mois par l'État pour comparer les offres de gaz. Chaque fournisseur reste libre du sien."],
      src: [["https://nosparlementaires.fr/actualites/ce-qui-change-1er-janvier-2027-qui-a-vote", "NosParlementaires"], ["https://reussir.fr/articles/ce-qui-change-au-1er-janvier-2027", "Réussir"], ["https://www.laposte.fr/tarifs-postaux-courrier-lettres-timbres-2027", "La Poste, tarifs 2027"], ["https://orne.cerfrance.fr/actualites/loi-de-finances-2027-les-mesures-pour-les-particuliers", "Cerfrance"]],
    },
    {
      tone: "jade", pays: ["FR"], k: "Économie", t: "À Paris, le BHV a fermé ses portes",
      s: "Le grand magasin du Marais, ouvert en 1856, a baissé le rideau pour de bon le 27 décembre.",
      quoi: "Environ 650 emplois sont concernés, avec le magasin de Parly 2. Les BHV des autres villes restent ouverts. Le tribunal doit décider de la liquidation le 11 janvier.",
      pourquoi: "C'est un lieu que beaucoup de Parisiens connaissent depuis l'enfance. Sa fin montre aussi la fragilité des grands magasins face à la vente en ligne.",
      debat: "Pour certains, l'arrivée de la marque Shein, en 2025, a fait fuir des marques et des clients. Pour d'autres, le loyer et les dettes condamnaient déjà le magasin.",
      mot: ["Liquidation judiciaire", "Un tribunal arrête l'activité et fait vendre ce qui reste pour payer les dettes. Le redressement, lui, laisse une chance de continuer."],
      src: [["https://fashionunited.fr/actualite/business/apres-170-ans-le-bhv-ferme-definitivement-ses-portes/2026122943944", "FashionUnited, 29 déc."], ["https://www.economiematin.fr/fermeture-bhv-marais-liquidation-tresorerie", "Économie Matin, 28 déc."]],
    },
  ],
  monde: [
    {
      tone: "hibiscus", pays: ["US", "CU"], k: "Conflit", t: "Les États-Unis ont frappé La Havane",
      s: "C'est la première attaque militaire américaine contre Cuba depuis 1961.",
      quoi: "Le 28 décembre à l'aube, l'armée américaine a visé un chantier naval et des sites militaires. Donald Trump dit avoir détruit des drones qui menaçaient son pays ; Cuba répond qu'elle n'a pas ce type d'armes.",
      pourquoi: "Cuba est à 150 km de la Floride, et vit déjà avec de longues coupures de courant. La France déconseille désormais tout voyage sur l'île.",
      debat: "La France, la Chine et le Brésil condamnent une attaque contraire au droit international ; plusieurs pays d'Amérique latine soutiennent Washington. Donald Trump parle de « très bonnes » discussions, Cuba répond qu'il n'y a aucune négociation.",
      mot: ["Droit de veto", "Au Conseil de sécurité de l'ONU, cinq pays, dont les États-Unis, peuvent bloquer une décision à eux seuls. La réunion du 29 décembre n'a donc rien décidé."],
      src: [["https://www.lavenir.net/actu/2026/12/30/les-etats-unis-en-pourparlers-avec-cuba-apres-les-frappes-donald-trump-VFCV4LQSBJFZFB4L7FQ3EODESI/", "L'Avenir avec l'AFP, 30 déc."], ["https://www.pbs.org/newshour/world/the-latest-on-u-s-strikes-on-cuba", "PBS, 30 déc., en anglais"], ["https://www.business-standard.com/world-news/cuba-denies-talks-with-us-contradicts-trump-s-claims-of-ongoing-dialogue-126123100068_1.html", "Business Standard, 31 déc., en anglais"]],
    },
    {
      tone: "indigo", pays: ["UA", "RU"], k: "Guerre", t: "Une trêve de deux jours en Ukraine",
      s: "Les armes doivent se taire le 31 décembre et le 1er janvier.",
      quoi: "La Russie a annoncé l'arrêt de ses tirs jusqu'au 2 janvier, à minuit une, heure de Moscou. Une autre pause est prévue les 6 et 7 janvier, pour le Noël orthodoxe.",
      pourquoi: "Une trêve respectée peut ouvrir la voie à un accord plus large. Celle de Noël s'est terminée le 25 décembre au soir, et les frappes ont repris aussitôt.",
      debat: "L'Ukraine demandait une seule pause sans coupure, du 24 décembre au 8 janvier. La Russie a préféré des trêves courtes, et promet de répondre à toute violation.",
      mot: ["Noël orthodoxe", "Une partie des Églises orthodoxes suit l'ancien calendrier julien, qui a 13 jours de retard : Noël y tombe le 7 janvier."],
      src: [["https://ma.lapresse.it/etranger/2026/12/31/ukraine-debut-de-la-treve-du-nouvel-an-cessez-le-feu-jusquau-2-janvier/", "LaPresse, 31 déc."], ["https://www.vanguardngr.com/2026/12/russia-ukraine-new-year-ceasefire-begins-after-deadly-strikes/", "Vanguard, 31 déc., en anglais"], ["https://newsukraine.rbc.ua/news/ukraine-backs-16-day-holiday-ceasefire-but-1797610115.html", "RBC-Ukraine, en anglais"]],
    },
    {
      tone: "jade", pays: ["US"], k: "Sciences", t: "L'IA se met aux mathématiques",
      s: "La revue Science en fait la percée scientifique de l'année 2026.",
      quoi: "Des programmes d'intelligence artificielle proposent désormais des démonstrations de problèmes anciens. En novembre, l'un d'eux a servi à annoncer une preuve de l'hypothèse de Riemann, ouverte depuis 1859.",
      pourquoi: "Cette hypothèse porte sur la répartition des nombres premiers, qui servent à protéger nos données. Beaucoup la tiennent pour le plus grand problème ouvert des mathématiques.",
      debat: "La preuve n'a pas encore été relue par des experts indépendants. Et des résultats annoncés par des entreprises d'IA ont déjà dû être retirés.",
      mot: ["Relecture par les pairs", "Avant publication, d'autres spécialistes cherchent les erreurs. Une annonce sans cette étape reste à confirmer."],
      src: [["https://www.science.org/content/article/breakthrough-2026", "Science, 17 déc., en anglais"], ["https://en.people.cn/n3/2026/1218/c90000-20530738.html", "People's Daily, 18 déc., en anglais"]],
    },
  ],
  // Une question sur le mot de la semaine : [réponse, retour, juste ?]. Les pièges existent vraiment, dans un autre cas.
  quiz: {
    q: "Promulguer une loi, c'est…",
    r: [
      ["la voter à l'Assemblée et au Sénat.", "Ça vient avant : c'est l'adoption. Une loi votée n'est pas encore promulguée.", false],
      ["la signer pour qu'elle puisse s'appliquer.", "Oui. En France, c'est le président de la République qui signe.", true],
      ["vérifier qu'elle respecte la Constitution.", "Ça existe aussi : c'est le rôle du Conseil constitutionnel, qui vient de le faire pour les budgets.", false],
    ],
  },
};

const CANDIDATS = {
  attal: ["Gabriel Attal", "Renaissance"],
  glucksmann: ["Raphaël Glucksmann", "Place publique, soutenu par le PS"],
  lepen: ["Marine Le Pen", "Rassemblement national"],
  lisnard: ["David Lisnard", "Nouvelle Énergie"],
  melenchon: ["Jean-Luc Mélenchon", "La France insoumise"],
  philippe: ["Édouard Philippe", "Horizons"],
};

/* Qui figure ici : tous les candidats à 5 % ou plus dans le dernier sondage relevé (`regle`).
   Positions recoupées sur deux sources le 23 déc. 2026 ; l'ordre change à chaque thème. */
export const PRESIDENTIELLE = {
  regle: "Candidats à 5 % ou plus dans le sondage Toluna Harris Interactive du 15 au 17 décembre 2026.",
  dates: [
    ["2027-03-05", "5 mars", "Dernier jour pour réunir 500 signatures d'élus. Sans elles, pas de candidature."],
    ["2027-04-11", "11 avril", "Premier tour : on choisit parmi tous les candidats."],
    ["2027-04-25", "25 avril", "Second tour : il n'en reste que deux."],
  ],
  // Vote depuis l'étranger : disparaît seul après le second tour (`fin`), code à retirer fin mai 2027.
  etranger: {
    fin: "2027-04-25",
    etapes: [
      ["Dès maintenant", "Vérifier où l'on est inscrit : liste consulaire, ou commune en France.", "https://www.service-public.fr/particuliers/vosdroits/R51788", "Vérifier son inscription"],
      ["Jusqu'au 5 mars", "S'inscrire sur la liste électorale consulaire. Une inscription en France est alors annulée.", "https://www.service-public.gouv.fr/particuliers/vosdroits/F33307", "S'inscrire en ligne"],
      ["En cas d'absence", "Donner procuration, puis la faire valider au consulat, au plus tard la veille du vote.", "https://maprocuration.gouv.fr", "Faire une procuration"],
      ["10 et 24 avril", "Sur le continent américain, on vote le samedi, un jour avant la France. Pas de vote par internet.", "https://us.diplomatie.gouv.fr/fr/citoyennete/voter-letranger", "Infos des consulats aux États-Unis"],
    ],
  },
  themes: [
    { id: "retraites", t: "Retraites", q: "À quel âge partir ? Aujourd'hui, l'âge légal est un peu en dessous de 63.",
      p: [
        ["attal", "Plus d'âge légal : seule compterait la durée de cotisation."],
        ["melenchon", "À 60, après 40 années de cotisation."],
        ["philippe", "À 65, atteint progressivement, avec 45 années de cotisation."],
        ["lepen", "Entre 60 et 62, selon l'âge du premier emploi."],
        ["glucksmann", "Annuler la réforme de 2023 et revenir à 62, en tenant compte des métiers pénibles."],
        ["lisnard", "À 65, avec une part de la retraite épargnée par chacun."],
      ],
      src: [["https://repere2027.fr/programmes/retraites/", "Repère 2027"], ["https://lcp.fr/actualites/presidentielle-que-proposent-les-candidats-a-l-elysee-sur-les-retraites-441751", "LCP"]] },
    { id: "immigration", t: "Immigration", q: "Accueillir moins, autant, ou autrement ?",
      p: [
        ["glucksmann", "Une convention de citoyens tirés au sort, puis un vote du Parlement."],
        ["lisnard", "Huit fois moins de titres de séjour, et des quotas."],
        ["attal", "Un système à points, et des quotas de travail votés par le Parlement."],
        ["lepen", "Moins d'immigration légale, et la préférence nationale dans la Constitution."],
        ["philippe", "Deux fois moins d'immigration légale, et le regroupement familial suspendu."],
        ["melenchon", "Régulariser les travailleurs sans papiers, avec une carte de séjour de dix ans comme référence."],
      ],
      src: [["https://repere2027.fr/programmes/immigration/", "Repère 2027"], ["https://lhemicycle.com/theme/immigration/", "L'Hémicycle"]] },
    { id: "fortunes", t: "Grandes fortunes", q: "Faut-il les taxer davantage ?",
      p: [
        ["philippe", "Non : aucun nouvel impôt pendant cinq ans."],
        ["melenchon", "Oui : 2 % par an au-delà de 100 millions d'euros, et le retour d'un impôt sur la fortune."],
        ["lisnard", "Non : supprimer l'impôt sur la fortune immobilière, et revoir la fiscalité foncière."],
        ["glucksmann", "Oui : une contribution exceptionnelle, une seule fois, et plus d'impôt sur les gros héritages."],
        ["lepen", "En partie : taxer la fortune financière à la place de la fortune immobilière."],
        ["attal", "Pas de retour à l'ancien impôt sur la fortune."],
      ],
      src: [["https://www.comparatif2027.fr/theme/fiscalite-dette#q-grandes-fortunes", "Comparatif 2027"], ["https://dechiffrer2027.fr/", "Déchiffrer 2027"]] },
  ],
  avis: [
    "Je compare encore. Toi, c'est quel sujet qui te décide ?",
    "Sur les retraites, la vraie différence, c'est l'âge : 60, 62 ou 65.",
    "Je vois l'idée, pas encore comment c'est financé. Tu sais, toi ?",
  ],
};

let theme = PRESIDENTIELLE.themes[0].id; // thème affiché, le temps de la session

/** Drapeau d'un pays de l'actualité (États-Unis compris, contrairement aux fiches). */
const drapeau = (c) => `<svg class="flag actu__flag" viewBox="0 0 30 20" aria-hidden="true">${country(c).svg}</svg>`;


/** `h` = briques d'affichage de js/guides.js (évite un import circulaire). */
export function actuParts(h) {
  const { esc, PUB } = h;
  const src = (list) => list.map(([u, l]) => PUB(u, l)).join(", ");

  const drapeaux = (l) => l.map((c) => drapeau(c)).join("");
  const sujet = (s) => `
    <details class="actu actu--${s.tone}">
      <summary class="actu__top">
        <span class="actu__k">${drapeaux(s.pays)}<span>${esc(s.pays.map((c) => country(c).name).join(", "))} · ${esc(s.k)}</span></span>
        <span class="actu__t">${esc(s.t)}</span>
        <span class="actu__s">${esc(s.s)}</span>
        <span class="actu__go">Comprendre</span>
      </summary>
      <div class="actu__body">
        <h4>Ce qui se passe</h4><p>${esc(s.quoi)}</p>
        <h4>Pourquoi ça compte</h4><p>${esc(s.pourquoi)}</p>
        <h4>Ce qui fait débat</h4><p>${esc(s.debat)}</p>
        <div class="actu__mot"><strong>${esc(s.mot[0])}</strong><p>${esc(s.mot[1])}</p></div>
        <p class="gtips__src">Lire plus : ${src(s.src)}</p>
      </div>
    </details>`;

  const idees = () => {
    const t = PRESIDENTIELLE.themes.find((x) => x.id === theme);
    return `
      <p class="actu__q">${esc(t.q)}</p>
      ${t.p.map(([c, x]) => `
        <details class="idee">
          <summary><span>${esc(x)}</span><span class="idee__go">Qui propose ça ?</span></summary>
          <p><strong>${esc(CANDIDATS[c][0])}</strong> ${esc(CANDIDATS[c][1])}</p>
        </details>`).join("")}
      <button type="button" class="btn btn--accent idee__all" data-actu-all>Voir tous les noms</button>
      <p class="gtips__src">${esc(PRESIDENTIELLE.regle)} Sources : ${src(t.src)}. Tes choix ne sont pas enregistrés.</p>`;
  };
  actuParts.idees = idees;

  return [
    {
      id: "france", label: `${drapeau("FR")} France`,
      html: () => `
        <p class="actu__date">${esc(EDITION.titre)}</p>
        ${EDITION.france.map(sujet).join("")}
        <div class="actuquiz">
          <h4>${esc(EDITION.quiz.q)}</h4>
          ${EDITION.quiz.r.map(([r], i) => `<button type="button" data-actu-quiz="${i}">${esc(r)}</button>`).join("")}
          <p class="actuquiz__fb" role="status"></p>
        </div>
        <p class="gmore">Au jour le jour : ${PUB("https://www.franceinfo.fr/", "franceinfo")}, ${PUB("https://www.20minutes.fr/", "20 Minutes")}</p>`,
    },
    {
      id: "monde", label: "🌍 Monde",
      html: () => `
        <p class="actu__date">${esc(EDITION.titre)}</p>
        ${EDITION.monde.map(sujet).join("")}
        <p class="gmore">Au jour le jour : ${PUB("https://www.rfi.fr/fr/", "RFI")}, ${PUB("https://www.france24.com/fr/", "France 24")}</p>`,
    },
    {
      id: "presidentielle", label: "🗳️ Présidentielle",
      html: () => {
        const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dates = PRESIDENTIELLE.dates.filter(([iso]) => iso >= today);
        return `
        ${dates.length ? `<ul class="actudates">${dates.map(([, j, x]) => `<li><strong>${esc(j)}</strong><span>${esc(x)}</span></li>`).join("")}</ul>` : ""}
        ${today <= PRESIDENTIELLE.etranger.fin ? `
        <details class="actuvote">
          <summary>🗳️ Voter depuis l'étranger</summary>
          <ul>${PRESIDENTIELLE.etranger.etapes.map(([q, x, u, l]) => `<li><strong>${esc(q)}</strong><p>${esc(x)}</p>${PUB(u, esc(l))}</li>`).join("")}</ul>
        </details>` : ""}
        <h3 class="actu__h">Quelle idée te parle ?</h3>
        <div class="actuthemes">${PRESIDENTIELLE.themes.map((t) => `<button type="button" class="chip" data-actu-theme="${t.id}" aria-pressed="${t.id === theme}">${esc(t.t)}</button>`).join("")}</div>
        <div id="actu-idees">${idees()}</div>
        <div class="actuavis"><h3>Si on te demande ton avis</h3>${PRESIDENTIELLE.avis.map((a) => `<p>« ${esc(a)} »</p>`).join("")}</div>
        <p class="gmore">Comparer les autres candidats, phrases d'origine à l'appui : ${PUB("https://www.civiqo.fr/presidentielle-2027/positions", "Civiqo")}, gratuit et sans inscription</p>`;
      },
    },
  ];
}

/* Sous-partie ouverte dans l'onglet (le temps de la session). */
let sous = "france";
export function setActuPart(id) { sous = id; }
/** L'onglet complet : France, Monde, Présidentielle, puis les parties ajoutées par la rubrique (New York). */
export function actuTab(h, autres) {
  const parts = [...actuParts(h), ...autres];
  actuTab.parts = parts;
  const cur = parts.find((p) => p.id === sous) || parts[0];
  return `
    <nav class="actutabs" aria-label="Les clés de l'actu">
      ${parts.map((p) => `<button type="button" data-actu-part="${p.id}" aria-pressed="${p.id === cur.id}">${p.label}</button>`).join("")}
    </nav>
    <div id="actu-corps">${cur.html()}</div>`;
}

/** Clics propres à la rubrique ; vrai si le clic est traité. Aucune écriture dans le carnet. */
export function onActuClick(e, root) {
  const o = e.target.closest("[data-actu-part]");
  if (o) {
    sous = o.dataset.actuPart;
    root.querySelectorAll("[data-actu-part]").forEach((b) => b.setAttribute("aria-pressed", b === o));
    root.querySelector("#actu-corps").innerHTML = actuTab.parts.find((p) => p.id === sous).html();
    return true;
  }
  const t = e.target.closest("[data-actu-theme]");
  if (t) {
    theme = t.dataset.actuTheme;
    root.querySelectorAll("[data-actu-theme]").forEach((b) => b.setAttribute("aria-pressed", b === t));
    root.querySelector("#actu-idees").innerHTML = actuParts.idees();
    return true;
  }
  if (e.target.closest("[data-actu-all]")) {
    root.querySelectorAll(".idee").forEach((d) => { d.open = true; });
    return true;
  }
  const q = e.target.closest("[data-actu-quiz]");
  if (q) {
    const [, retour, juste] = EDITION.quiz.r[+q.dataset.actuQuiz];
    root.querySelectorAll("[data-actu-quiz]").forEach((b) => { b.classList.remove("is-ok", "is-no"); });
    q.classList.add(juste ? "is-ok" : "is-no");
    root.querySelector(".actuquiz__fb").textContent = retour;
    return true;
  }
  return false;
}
