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
  titre: "Semaine du 21 décembre 2026",
  france: [
    {
      tone: "hibiscus", pays: ["FR"], k: "Politique", t: "Le budget 2027 est adopté",
      s: "Le texte est passé définitivement le 18 décembre, sans vote direct des députés.",
      quoi: "Le Premier ministre, Sébastien Lecornu, a utilisé l'article 49.3. La gauche a tenté de renverser le gouvernement, sans réunir assez de voix.",
      pourquoi: "C'est le dernier budget avant la présidentielle. Il vise un déficit de 5 % du PIB en 2027 : le pays dépensera encore nettement plus qu'il n'encaisse.",
      debat: "Le gouvernement veut réduire le déficit. La gauche juge que l'effort pèse sur ceux qu'il fallait épargner. Le RN n'a pas voté la censure, en invoquant le risque d'une crise financière.",
      mot: ["49.3", "Le gouvernement fait passer un texte sans vote. Les députés ne peuvent l'arrêter qu'en renversant le gouvernement."],
      src: [["https://www.ouest-france.fr/economie/budget-collectivites-etat/les-ultimes-motions-de-censures-contre-le-gouvernement-rejetees-a-lassemblee-le-budget-2027-est-desormais-definitivement-adopte-ddebbe10-fb00-11f1-a606-fb5dc38b9a4b", "Ouest-France"], ["https://www.boursorama.com/actualite-economique/actualites/budgets-2027-les-textes-avancent-a-l-assemblee-les-senateurs-echaudes-56cb9bf536a6429b2336696caef35537", "AFP via Boursorama, 16 déc."], ["https://lcp.fr/dossiers/budget-2027-440523", "LCP, dossier"]],
    },
    {
      tone: "indigo", pays: ["FR"], k: "Éducation", t: "Les lycéens ont obtenu des réponses",
      s: "Après un automne de blocages, le gouvernement promet plus de places après le bac, et de réformer Parcoursup pour 2028.",
      quoi: "Depuis septembre, des lycéens protestent contre le manque de professeurs, les classes chargées et les bâtiments abîmés. Le 7 décembre, le Premier ministre a annoncé 60 000 places de plus dans le supérieur et des classes de seconde limitées à 28.",
      pourquoi: "Le 6 octobre, entre 250 000 personnes selon le gouvernement et 450 000 selon les syndicats ont défilé. L'école devient un sujet de la campagne présidentielle.",
      debat: "Le gouvernement dit avoir entendu les demandes. Des syndicats jugent les mesures insuffisantes, et dénoncent aussi les nombreuses gardes à vue de mineurs. Le Conseil d'État vient de rejeter leur recours sur ce point.",
      mot: ["Parcoursup", "Le site où les lycéens de terminale demandent leur place dans le supérieur. On lui reproche surtout d'être opaque et stressant."],
      src: [["https://www.letudiant.fr/lycee/controle-continu-places-dans-le-superieur-parcoursup-quelles-sont-les-dernieres-mesures-pour-les-lyceens.html", "L'Étudiant"], ["https://theconversation.com/manifestations-lyceennes-reponse-du-gouvernement-pourquoi-la-situation-est-inedite-et-imprevisible-293772", "The Conversation, analyse"], ["https://www.franceinfo.fr/societe/education/blocage-des-lycees/le-conseil-d-etat-rejette-un-recours-contre-les-placements-en-garde-a-vue-massifs-de-lyceens_8340746.html", "franceinfo"]],
    },
    {
      tone: "jade", pays: ["FR"], k: "Économie", t: "SFR va être partagé entre ses trois rivaux",
      s: "Orange, Free et Bouygues Telecom ont signé son rachat pour 20,35 milliards d'euros.",
      quoi: "L'accord date du 19 décembre. Bouygues prendrait environ 42 % de l'ensemble, Free 31 % et Orange 27 %. Rien ne change pour les abonnés avant la fin de 2027, au plus tôt.",
      pourquoi: "SFR compte environ 25 millions de clients. La France passerait de quatre grands opérateurs à trois, avec moins de concurrence.",
      debat: "Les acheteurs promettent un emploi aux 8 000 salariés. Reste la question des prix : avec un rival de moins, les forfaits pourraient augmenter. L'Autorité de la concurrence doit trancher.",
      mot: ["Autorité de la concurrence", "L'organisme indépendant qui peut refuser un rachat, ou poser des conditions, pour éviter que les prix montent."],
      src: [["https://siecledigital.fr/2026/12/21/rachat-de-sfr-orange-free-et-bouygues-telecom-saccordent-sur-un-montant-de-2035-milliards-deuros/", "Siècle Digital"], ["https://www.linformatique.org/rachat-sfr-signe-20-35-milliards-bouygues-free-orange-clients/", "L'Informatique"]],
    },
  ],
  monde: [
    {
      tone: "hibiscus", pays: ["UA", "RU"], k: "Guerre", t: "Une trêve de Noël en Ukraine",
      s: "La Russie et l'Ukraine ont accepté de suspendre les combats pendant 48 heures.",
      quoi: "La trêve a commencé le 23 décembre au soir, quelques heures après des frappes russes meurtrières sur Kiev. Deux autres sont prévues, au Nouvel An et pour le Noël orthodoxe.",
      pourquoi: "C'est une première étape possible vers l'arrêt d'une guerre commencée en 2022. Les États-Unis ont servi d'intermédiaires.",
      debat: "Kiev se dit prêt à prolonger la trêve, mais doute que Moscou accepte. La Russie promet de la respecter si l'Ukraine fait de même. L'ONU demande un cessez-le-feu complet.",
      mot: ["Trêve", "Une pause courte, avec une date de fin. Un cessez-le-feu arrête les combats sans limite fixée ; seul un traité de paix met fin à la guerre."],
      src: [["https://news.un.org/fr/story/2026/12/1160060", "ONU Info, 23 déc."], ["https://www.france24.com/fr/europe/20261222-en-direct-ukraine-russie-tirs-missiles-balistiques-russes-kiev-frappes-meurtrieres-zaporijjia", "France 24"], ["https://ouest-france.fr/europe/ukraine/guerre-en-ukraine-debut-de-la-treve-de-noel-macron-denonce-le-cynisme-russe-apres-des-bombardements-le-point-sur-la-nuit-95260408-ff18-11f1-941a-fad2d65d6924", "Ouest-France, 24 déc."]],
    },
    {
      tone: "indigo", pays: ["CU", "US"], k: "Énergie", t: "Cuba, presque un an sans pétrole",
      s: "Depuis janvier, les États-Unis bloquent les livraisons de pétrole vers l'île.",
      quoi: "Dans certaines régions, le courant a été coupé jusqu'à 20 heures par jour. Washington vient d'ajouter des sanctions, dont deux contre des entreprises solaires liées à la Chine.",
      pourquoi: "L'île est à environ 150 km de la Floride, et la Chine promet de défendre ses intérêts. Une crise locale devient un bras de fer entre deux grandes puissances.",
      debat: "Washington dit viser le pouvoir cubain, pas la population. L'ONU, elle, alerte sur le manque d'eau et de médicaments pour les habitants.",
      mot: ["Blocus", "Empêcher les livraisons d'arriver. Un embargo, lui, interdit le commerce : celui des États-Unis contre Cuba date de 1962."],
      src: [["https://www.aljazeera.com/news/2026/12/22/china-warns-the-us-over-threats-to-cuba-what-can-it-do", "Al Jazeera, 22 déc., en anglais"], ["https://www.franceinfo.fr/monde/cuba/il-faut-qu-on-resiste-c-est-tout-cuba-un-pays-asphyxie-par-la-crise_8336844.html", "franceinfo"], ["https://en.wikipedia.org/wiki/2026_Cuban_crisis", "Wikipédia, en anglais"]],
    },
    {
      tone: "jade", pays: ["US"], k: "Sciences", t: "Cancer du pancréas : un vrai progrès",
      s: "Un nouveau comprimé a presque doublé la durée de survie dans un grand essai.",
      quoi: "Avec le daraxonrasib, la moitié des patients ont vécu plus de 13 mois, contre moins de 7 avec la chimiothérapie. Leur cancer était avancé et déjà traité une première fois.",
      pourquoi: "C'est l'un des cancers les plus difficiles à soigner. La revue Nature a placé le médecin qui a mené l'essai parmi les dix personnes de l'année en sciences.",
      debat: "Ce n'est pas une guérison : le traitement fait gagner du temps. Un autre essai teste s'il est utile dès le premier traitement, avec des résultats attendus en 2028.",
      mot: ["Médiane", "La valeur du milieu : une moitié des patients est au-dessus, l'autre en dessous."],
      src: [["https://www.vidal.fr/actualites/37861-a-l-asco-2026-un-accueil-tres-enthousiaste-des-resultats-positifs-du-daraxonrasib-dans-le-cancer-du-pancreas.html", "Vidal"], ["https://ascopost.com/articles/2026/06-june/daraxonrasib-nearly-doubles-survival-in-previously-treated-metastatic-pancreatic-cancer/", "ASCO Post, en anglais"], ["https://www.nature.com/immersive/d41586-026-03739-z/index.html", "Nature, en anglais"]],
    },
  ],
  // Une question sur le mot de la semaine : [réponse, retour, juste ?]. Les pièges existent vraiment, dans un autre cas.
  quiz: {
    q: "Le 49.3, c'est…",
    r: [
      ["une loi votée en urgence, en une seule lecture.", "Ça existe aussi : c'est la procédure accélérée. Mais le Parlement y vote, alors que le 49.3 se passe de vote.", false],
      ["un texte adopté sans vote, sauf si le gouvernement est renversé.", "Oui. C'est ce qui vient de se passer pour le budget.", true],
      ["une question posée directement aux Français.", "Ça existe aussi : c'est le référendum. Le 49.3 se joue entre le gouvernement et les députés.", false],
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

/** Accueil : le premier titre de France et du monde, sous la date. */
export function renderActuHome(esc) {
  const ligne = (part, s) => `<a class="actuhome__l" href="#r-conversation" data-gopart="conversation:moment:${part}">${s.pays.map(drapeau).join("")}<span>${esc(s.t)}</span></a>`;
  return `<section class="actuhome" aria-labelledby="actuhome-t"><h2 id="actuhome-t">Les clés de l'actu</h2>${ligne("france", EDITION.france[0])}${ligne("monde", EDITION.monde[0])}</section>`;
}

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
