/* ==========================================================================
   Rubrique-guide « L'actu en 3 minutes » (famille Vivre ici).
   - Tout le texte est fixe : résumés réécrits, jamais de phrase ni de photo
     reprise d'un journal, et des liens vers les articles.
   - EDITION : trois sujets par semaine (France, Monde, Sciences).
     À RENOUVELER à chaque mise à jour hebdomadaire : mode d'emploi et règles
     de neutralité dans tools/actu.md.
   - PRESIDENTIELLE : positions des candidats, montrées avant les noms.
   - Une opinion politique est une donnée sensible : RIEN de ce qui est touché
     ici n'est enregistré, ni dans le carnet ni ailleurs.
   ========================================================================== */

export const EDITION = {
  titre: "Semaine du 21 décembre 2026",
  sujets: [
    {
      tone: "hibiscus", k: "France", t: "Le budget 2027 est adopté",
      s: "Le texte est passé définitivement le 18 décembre, sans vote direct des députés.",
      quoi: "Le Premier ministre, Sébastien Lecornu, a utilisé l'article 49.3. La gauche a tenté de renverser le gouvernement, sans réunir assez de voix.",
      pourquoi: "C'est le dernier budget avant la présidentielle. Il vise un déficit de 5 % du PIB en 2027 : le pays dépensera encore nettement plus qu'il n'encaisse.",
      debat: "Le gouvernement veut réduire le déficit. La gauche juge que l'effort pèse sur ceux qu'il fallait épargner. Le RN n'a pas voté la censure, en invoquant le risque d'une crise financière.",
      mot: ["49.3", "Le gouvernement fait passer un texte sans vote. Les députés ne peuvent l'arrêter qu'en renversant le gouvernement."],
      parler: "Le 49.3, tu trouves ça utile pour avancer, ou trop facile ?",
      src: [["https://www.ouest-france.fr/economie/budget-collectivites-etat/les-ultimes-motions-de-censures-contre-le-gouvernement-rejetees-a-lassemblee-le-budget-2027-est-desormais-definitivement-adopte-ddebbe10-fb00-11f1-a606-fb5dc38b9a4b", "Ouest-France"], ["https://www.boursorama.com/actualite-economique/actualites/budgets-2027-les-textes-avancent-a-l-assemblee-les-senateurs-echaudes-56cb9bf536a6429b2336696caef35537", "AFP via Boursorama, 16 déc."], ["https://lcp.fr/dossiers/budget-2027-440523", "LCP, dossier"]],
    },
    {
      tone: "indigo", k: "Monde", t: "Cuba, presque un an sans pétrole",
      s: "Depuis janvier, les États-Unis bloquent les livraisons de pétrole vers l'île.",
      quoi: "Dans certaines régions, le courant a été coupé jusqu'à 20 heures par jour. Washington vient d'ajouter des sanctions, dont deux contre des entreprises solaires liées à la Chine.",
      pourquoi: "L'île est à environ 150 km de la Floride, et la Chine promet de défendre ses intérêts. Une crise locale devient un bras de fer entre deux grandes puissances.",
      debat: "Washington dit viser le pouvoir cubain, pas la population. L'ONU, elle, alerte sur le manque d'eau et de médicaments pour les habitants.",
      mot: ["Blocus", "Empêcher les livraisons d'arriver. Un embargo, lui, interdit le commerce : celui des États-Unis contre Cuba date de 1962."],
      parler: "Peut-on faire pression sur un gouvernement sans punir ses habitants ?",
      src: [["https://www.aljazeera.com/news/2026/12/22/china-warns-the-us-over-threats-to-cuba-what-can-it-do", "Al Jazeera, 22 déc., en anglais"], ["https://www.franceinfo.fr/monde/cuba/il-faut-qu-on-resiste-c-est-tout-cuba-un-pays-asphyxie-par-la-crise_8336844.html", "franceinfo"], ["https://en.wikipedia.org/wiki/2026_Cuban_crisis", "Wikipédia, en anglais"]],
    },
    {
      tone: "jade", k: "Sciences", t: "Cancer du pancréas : un vrai progrès",
      s: "Un nouveau comprimé a presque doublé la durée de survie dans un grand essai.",
      quoi: "Avec le daraxonrasib, la moitié des patients ont vécu plus de 13 mois, contre moins de 7 avec la chimiothérapie. Leur cancer était avancé et déjà traité une première fois.",
      pourquoi: "C'est l'un des cancers les plus difficiles à soigner. La revue Nature a placé le médecin qui a mené l'essai parmi les dix personnes de l'année en sciences.",
      debat: "Ce n'est pas une guérison : le traitement fait gagner du temps. Un autre essai teste s'il est utile dès le premier traitement, avec des résultats attendus en 2028.",
      mot: ["Médiane", "La valeur du milieu : une moitié des patients est au-dessus, l'autre en dessous."],
      parler: "Quelle découverte de cette année t'a le plus surpris ?",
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

/** `h` = briques d'affichage de js/guides.js (évite un import circulaire). */
export function actuParts(h) {
  const { esc, PUB, rub } = h;
  const src = (list) => list.map(([u, l]) => PUB(u, l)).join(", ");

  const sujet = (s) => `
    <details class="actu actu--${s.tone}">
      <summary class="actu__top">
        <span class="actu__k">${esc(s.k)}</span>
        <span class="actu__t">${esc(s.t)}</span>
        <span class="actu__s">${esc(s.s)}</span>
        <span class="actu__go">Comprendre en une minute</span>
      </summary>
      <div class="actu__body">
        <h4>Ce qui se passe</h4><p>${esc(s.quoi)}</p>
        <h4>Pourquoi ça compte</h4><p>${esc(s.pourquoi)}</p>
        <h4>Ce qui fait débat</h4><p>${esc(s.debat)}</p>
        <div class="actu__mot"><strong>${esc(s.mot[0])}</strong><p>${esc(s.mot[1])}</p></div>
        <div class="actu__parler"><strong>Pour en parler</strong><p>« ${esc(s.parler)} »</p></div>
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
      id: "semaine", label: "Cette semaine",
      html: () => `
        <p class="actu__date">${esc(EDITION.titre)}</p>
        ${EDITION.sujets.map(sujet).join("")}
        <div class="actuquiz">
          <h4>${esc(EDITION.quiz.q)}</h4>
          ${EDITION.quiz.r.map(([r], i) => `<button type="button" data-actu-quiz="${i}">${esc(r)}</button>`).join("")}
          <p class="actuquiz__fb" role="status"></p>
        </div>`,
    },
    {
      id: "presidentielle", label: "Présidentielle 2027",
      html: () => {
        const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dates = PRESIDENTIELLE.dates.filter(([iso]) => iso >= today);
        return `
        ${dates.length ? `<ul class="actudates">${dates.map(([, j, x]) => `<li><strong>${esc(j)}</strong><span>${esc(x)}</span></li>`).join("")}</ul>` : ""}
        <h3 class="actu__h">Quelle idée te parle ?</h3>
        <div class="actuthemes">${PRESIDENTIELLE.themes.map((t) => `<button type="button" class="chip" data-actu-theme="${t.id}" aria-pressed="${t.id === theme}">${esc(t.t)}</button>`).join("")}</div>
        <div id="actu-idees">${idees()}</div>
        <div class="actuavis"><h3>Si on te demande ton avis</h3>${PRESIDENTIELLE.avis.map((a) => `<p>« ${esc(a)} »</p>`).join("")}</div>
        <p class="gmore">Pour la suite de l'échange : ${rub("conversation", "L'art de la conversation")}</p>`;
      },
    },
  ];
}

/** Clics propres à la rubrique ; vrai si le clic est traité. Aucune écriture dans le carnet. */
export function onActuClick(e, root) {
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
