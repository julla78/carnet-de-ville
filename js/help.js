/* ==========================================================================
   Questions fréquentes (bouton « ? » discret dans l'en-tête) et signal de
   nouvelle version. Tout le texte est fixe : aucune donnée n'est injectée
   en HTML ici (le numéro de version passe par textContent).
   Le bouton et la fenêtre sont créés par ce script : ils apparaissent même
   si l'ancienne page d'accueil est encore en cache.
   ========================================================================== */
import { exportBackup } from "./carnet.js";
import { lastBackup } from "./store.js";
import { toast } from "./util.js";
import { legendHTML } from "./zone-layer.js";

const LEGEND = legendHTML("fr");

export const isInstalled = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

// Espace insécable avant « ? ! : ; » et à l'intérieur des guillemets : le « ? » ne part jamais seul à la ligne.
const nb = (t) => t.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
const q = (summary, body, extra = "") => `<details class="help__block${extra}"><summary>${nb(summary)}</summary>${nb(body)}</details>`;

const HELP = `
  <div class="sheet__inner help">
    <button class="sheet__close" data-close aria-label="Fermer">×</button>
    <span class="kicker">Questions fréquentes</span>
    <h2 id="help-title">Comment faire pour…</h2>
    <p class="help__lead">Touchez une question pour voir la réponse.</p>

    <h3 class="help__group">Trouver une sortie</h3>
    ${q("Trouver une idée pour ce soir ou ce week-end ?",
      `<p>À l'accueil, touchez « Cette semaine » : ce qui se passe dans les 7 jours et trois idées (apprendre, sortir, manger) à caler. Ou dans Chercher, touchez « Maintenant ».</p>`)}
    ${q("Trouver un brunch dimanche midi (ou autre chose, un autre jour) ?",
      `<p>Dans Chercher, choisissez le jour et le moment sous « Quand ? », puis « Brunch » sous « Quoi ? ». Il ne reste que les lieux ouverts à ce moment-là, heure de New York.</p>`)}
    ${q("Ne voir que les endroits où je peux manger ?",
      `<p>Touchez « Sans gluten sûr » (sous « Pratique »). Éteint, tout reste visible, y compris les bonnes tables pour les amis.</p>`)}
    ${q("Voir tous les films qui passent en ce moment ?",
      `<p>En haut de la rubrique Cinéma (ou dans Chercher, avec « Cinéma » sous « Quoi ? »), deux sites : <strong>CinemaClock</strong> pour tous les films de toutes les salles, <strong>Screen Slate</strong> pour les séances rares (classiques, musées, petits lieux). Touchez-en un pour l'ouvrir.</p>`)}
    ${q("Voir ce qu'il y a autour de moi sur une carte ?",
      `<p>Touchez « Carte » dans la barre du bas : tout ce qui est autour de vous, vos cœurs, les zones à éviter et « ◎ Me situer ». « Tout autour de moi », ou les bascules « ♡ Envies » (cœurs bleus) et « ♥ Favoris » (cœurs rouges) : l'une, l'autre ou les deux ensemble. Les mêmes bascules existent dans Chercher et dans chaque rubrique (« ♡ Mes envies », « ♥ Mes favoris »), en liste comme en carte.</p><p>Pour une carte filtrée (brunch, gratuit, un quartier…), cherchez dans Chercher puis touchez « Carte » juste au-dessus des résultats : elle suit les filtres en direct.</p>`)}
    ${q("Où sont le yoga et les séances à la maison ?",
      `<p>Dans la rubrique « Yoga et sport à la maison » (famille Prendre soin de moi), avec les séances à faire chez soi. Chaque jour, « Ma boussole » (barre du bas) en propose une sous la météo intérieure : « Ma séance du jour ». Le sport dehors (course en groupe, boxe, danse…) est dans la rubrique « Sport et activités ».</p>`)}
    ${q("Revenir en arrière sans perdre ma place ?",
      `<p>Le bouton Retour (ou le geste de retour) vous ramène là où vous étiez sur la page précédente, par exemple à la famille « Sortir » de l'accueil. Noter un lieu, poser un cœur, ouvrir un encadré ou un filtre ne fait plus remonter la page. Seule l'ouverture d'une autre page commence en haut.</p>`)}
    ${q("Aller vite à une partie d'une page ?",
      `<p>En haut des pages à plusieurs parties (Yoga et sport à la maison, Balades, Agenda de l'année, Programme clé en main, Quartiers & balades, Mon Carnet), une rangée de pastilles défile au doigt : touchez-en une pour y aller.</p>`)}
    ${q("Où est passé l'Agenda ?",
      `<p>À l'Accueil, touchez « Cette semaine » (les 7 jours) ou « À venir » (les semaines suivantes), puis « 📅 Tout l'agenda de l'année ». Les événements apparaissent aussi dans Chercher (bouton « Événements » au-dessus des résultats).</p>`)}
    ${q("Trouver un musée gratuit, ou un petit musée secret ?",
      `<p>Ouvrez la rubrique « Musées & art » et touchez « Gratuit » (sous « Pratique ») : il ne reste que les musées gratuits, au moins certains jours. Les petits musées secrets (maisons-musées, livres rares, affiches) arrivent avec un cœur bleu : vous les retrouvez dans Mon Carnet › « ♡ Mes envies ».</p>`)}
    ${q("Aller danser sur du hip-hop ou du R&B ?",
      `<p>Ouvrez la rubrique « Hip-hop & R&B » : soirées où l'on danse, battles à regarder et cours pour adultes (intermédiaire ou tous niveaux). Les grandes fêtes et battles de l'année sont dans l'agenda (Accueil › « Tout l'agenda de l'année »).</p>`)}
    ${q("Voir les expositions du moment d'un musée ?",
      `<p>Sur la fiche du musée, l'encadré « 🖼 Expositions en cours » ouvre directement la page du musée qui liste ce qui est exposé en ce moment, toujours à jour.</p>`)}
    ${q("Savoir où partir en voyage selon la météo ?",
      `<p>Rubrique « Voyage » (famille Découvrir) : entrez vos dates, choisissez le temps voulu, la durée de vol, la zone et le budget. Les destinations au bon climat s'affichent d'abord ; celles en niveau 4 de sécurité sont regroupées tout en bas, avec un bandeau rouge. L'onglet « Ma valise » est une liste à cocher, modifiable, gardée sur ce téléphone.</p>`)}
    ${q("Trouver un livre à lire, en anglais ou en français ?",
      `<p>Rubrique « Lire » (famille Prendre soin de moi). Le bandeau en haut change de partie : <strong>Incontournables</strong>, <strong>Les plus lus</strong>, <strong>Nouveautés</strong>, <strong>Livres jeunesse par âge</strong> (des livres en français pour enfants et ados) et <strong>Emprunter à NY</strong> (carte gratuite de la bibliothèque, livres numériques). Touchez un site pour l'ouvrir.</p>`)}
    ${q("Mieux dormir, méditer, garder un rythme régulier ?",
      `<p>Rubrique « Dormir et apaiser le stress » (famille Prendre soin de moi) : un rythme régulier, mieux dormir, méditer (un centre à Midtown et des cours gratuits en ligne) et des exercices pour apaiser les pensées qui tournent. Chaque conseil cite sa source officielle.</p><p>« Mes repères » : choisissez une heure pour le lever, le premier échange avec quelqu'un, le début de journée, le dîner et le coucher, puis cochez le soir ceux qui ont été tenus. Les points des sept derniers jours restent sur ce téléphone (et dans la sauvegarde), sans score.</p>`)}
    ${q("Noter mon humeur, mon tableau de rêves, les pages du matin ?",
      `<p>« Ma boussole » est dans la barre du bas, à la place de « Ma séance », et reste aussi dans la famille Prendre soin de moi. <strong>Ma météo intérieure</strong> : le matin, le midi et le soir, toucher le temps qu'il fait en soi (de l'orage au grand soleil), plus un mot libre sur la journée si on veut (enregistré à chaque lettre) ; la semaine s'affiche en grille, puis les cinq dernières semaines en couleur du jour. Pas de score. <strong>Mes objectifs (WOOP)</strong> : des fiches simples, chacune avec son souhait, son résultat, son obstacle et son plan « si… alors… ». <strong>The Artist's Way</strong> : la case « Fait » des pages du matin, et le jour (et le lieu) du prochain rendez-vous créatif. Enfin, « S'affirmer, oser, se sentir bien » : trois boutons qui ouvrent chacun ses conseils. Tout reste sur ce téléphone et part dans la sauvegarde du carnet.</p>`)}
    ${q("Mieux m'organiser, me concentrer, retenir ?",
      `<p>Rubrique « Productivité » (famille Vivre ici) : des cartes à retourner, une par théorie (Eisenhower, Pareto, « si… alors… », pratique espacée…). Chacune porte un badge : <strong>🔬 Validé par la recherche</strong> (en premier) ou <strong>🧪 À tester sur soi</strong>. Au dos : ce qu'on sait, une astuce et un mini-défi ; pour les cartes à tester, un essai de trois jours et une case « Je la garde » (gardée sur ce téléphone).</p>`)}
    ${q("Retirer un filtre, ou tout remettre à zéro ?",
      `<p>Touchez à nouveau un bouton allumé (marqué ×) pour le retirer. « Tout effacer », dans la barre collée en haut, retire tout.</p>`)}
    ${q("« Ouvert à ce moment-là » ou « Sans doute ouvert » ?",
      `<ul><li><strong>Ouvert à ce moment-là</strong> : horaires relevés sur Google Maps.</li><li><strong>Sans doute ouvert</strong> : horaires déduits de la fiche, à vérifier avant d'y aller.</li></ul>`)}

    <h3 class="help__group">Cartes et fiches</h3>
    ${q("Que veulent dire le rouge et le jaune sur les cartes ?", `
      <svg class="help__mapdemo" viewBox="0 0 300 120" role="img" aria-label="Exemple : à gauche une zone hachurée de rouge qui suit deux rues, avec un triangle, à éviter le soir ; à droite une place en jaune, très fréquentée, et un pin avec un badge violet.">
        <defs><pattern id="help-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="#B42318" fill-opacity=".10"/><rect width="3" height="8" fill="#B42318" fill-opacity=".55"/></pattern></defs>
        <rect width="300" height="120" rx="10" fill="#F4EFE6"/>
        <path d="M0 40 H300 M0 80 H300 M50 0 V120 M150 0 V120 M240 0 V120" stroke="#fff" stroke-width="9"/>
        <path d="M14 30 H86 Q98 30 98 42 V58 H120 Q130 58 130 68 V92 Q130 100 120 100 H96 Q86 100 86 90 V54 H22 Q12 54 12 44 V38 Q12 30 14 30 Z" fill="url(#help-hatch)" stroke="#B42318" stroke-width="2"/>
        <path d="M60 32 L72 52 H48 Z" fill="#B42318"/><text x="60" y="50" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">!</text>
        <rect x="172" y="22" width="92" height="38" rx="8" fill="#F5C518" fill-opacity=".45" stroke="#9A6B00" stroke-width="2" stroke-dasharray="5 4"/>
        <g transform="translate(228 58)"><path d="M0 0 a11 11 0 0 1 11 11 c0 8 -11 22 -11 22 s-11 -14 -11 -22 a11 11 0 0 1 11 -11z" fill="#B3135F" stroke="#1B1B1B" stroke-width="2"/>
          <circle cx="12" cy="-2" r="9" fill="#6D28D9" stroke="#fff" stroke-width="2"/><rect x="7.5" y="0" width="2.4" height="4" rx=".6" fill="#fff"/><rect x="10.8" y="-3" width="2.4" height="7" rx=".6" fill="#fff"/><rect x="14.1" y="-6" width="2.4" height="10" rx=".6" fill="#fff"/></g>
        <text x="70" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#B42318">À éviter le soir</text>
        <text x="218" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#7A5500">Zone très fréquentée</text>
      </svg>
      <ul>
        <li><strong>Hachures rouges et « ! »</strong> : à éviter le soir et la nuit. De jour, on y passe normalement.</li>
        <li><strong>Jaune</strong> : rue ou place très fréquentée, sans danger.</li>
        <li><strong>Badge violet sur un pin</strong> : lieu très fréquenté ; la fiche donne les heures creuses.</li>
        <li><strong>« ⚠ Chemin à lire »</strong> (sur la liste) : une zone à éviter est proche du chemin. Sur la fiche, l'encadré rouge « ⚠ Attention, zone à éviter : comment y aller » dit par quelle station arriver, quelles rues éviter et quand prendre un taxi.</li>
      </ul>
      <p>La même légende est sous chaque carte :</p>
      <div class="map-legend">${LEGEND}</div>
      <p class="hint">Touchez une zone pour savoir pourquoi. « ⤢ Agrandir » met la carte en plein écran, la légende reste en bas.</p>`)}
    ${q("Choisir une balade, pour moi ou pour des amis ?",
      `<ul><li><strong>Le vrai New York</strong> : rues de quartier, maisons, jardins, peu de touristes. Pour soi et pour les amis qui connaissent déjà la ville.</li><li><strong>Première fois à NY</strong> : les grands monuments et les décors de films, pour les amis qui découvrent New York.</li></ul><p>Les deux sont dans le bandeau en haut de la rubrique Balades ; les filtres Quartier, Durée et Thème s'appliquent ensuite.</p><p>Juste en dessous, l'encadré <strong>Où voir les plus beaux brownstones</strong> liste les plus belles rues de maisons de grès de Manhattan et de Brooklyn, toutes dans des secteurs sûrs, chacune reliée à sa balade.</p>`)}
    ${q("Suivre une balade sur sa carte ?", `
      <svg class="help__mapdemo" viewBox="0 0 300 110" role="img" aria-label="Exemple : un carré noir M pour le métro, un pointillé jusqu'à l'étape 1, puis un trait rose plein qui passe par les étapes 1, 2 et 3, avec une tasse de café et une assiette posées le long du trait.">
        <rect width="300" height="110" rx="10" fill="#F4EFE6"/>
        <path d="M0 35 H300 M0 75 H300 M70 0 V110 M170 0 V110 M250 0 V110" stroke="#fff" stroke-width="9"/>
        <path d="M30 92 H70 V75" fill="none" stroke="#1E1A1D" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>
        <path d="M70 75 V35 H170 V75 H250" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>
        <path d="M70 75 V35 H170 V75 H250" fill="none" stroke="#B3135F" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
        <rect x="18" y="80" width="24" height="24" rx="5" fill="#1E1A1D" stroke="#fff" stroke-width="2"/><text x="30" y="97" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">M</text>
        <g font-size="11" font-weight="700" fill="#fff" text-anchor="middle">
          <circle cx="70" cy="75" r="12" fill="#D6336C" stroke="#1E1A1D" stroke-width="2"/><text x="70" y="79">1</text>
          <circle cx="170" cy="35" r="12" fill="#D6336C" stroke="#1E1A1D" stroke-width="2"/><text x="170" y="39">2</text>
          <circle cx="250" cy="75" r="12" fill="#D6336C" stroke="#1E1A1D" stroke-width="2"/><text x="250" y="79">3</text></g>
        <g font-size="13" text-anchor="middle"><circle cx="118" cy="18" r="12" fill="#fff" stroke="#1E1A1D" stroke-width="2"/><text x="118" y="23">☕</text>
          <circle cx="210" cy="95" r="12" fill="#fff" stroke="#1E1A1D" stroke-width="2"/><text x="210" y="100">🍽</text></g>
      </svg>
      <ul>
        <li><strong>Trait rose plein</strong> : le chemin conseillé, rue par rue, qui contourne les secteurs à éviter. Les cercles numérotés sont les étapes.</li>
        <li><strong>Pointillé noir et carré « M »</strong> : le chemin depuis la station de métro du départ.</li>
        <li><strong>☕ 🍽 🍰 🍷</strong> : une adresse par moment de la journée (café le matin, déjeuner ou brunch à midi, goûter l'après-midi, un verre le soir), rangée dans la liste des étapes à l'endroit où l'on passe devant. Choisissez celle qui tombe à votre heure. Vos favoris sont signalés d'un ♥, vos envies d'un ♡.</li>
      </ul>
      <p class="hint">Google Maps peut proposer un autre chemin : suivez plutôt le trait rose.</p>`)}
    ${q("Que veut dire le petit drapeau d'une fiche ?",
      `<p>D'où vient ce qu'on y trouve (cuisine, musique, théâtre, langue). Plusieurs couleurs : plusieurs pays, nommés sur la fiche.</p>`)}
    ${q("Mettre une sortie dans mon agenda ?",
      `<p>Sur la fiche, touchez « 📅 Je le cale », choisissez le jour, l'heure de début et de fin, puis « Ajouter à mon agenda ». Rien n'est envoyé.</p>`)}
    ${q("Cœur bleu ou cœur rouge : quelle différence ?",
      `<ul><li><strong>♡ Cœur bleu vide = envie</strong> : un lieu que vous voulez tester. Sur la fiche, touchez « ♡ Envie de tester ».</li><li><strong>♥ Cœur rouge plein = favori</strong> : un lieu où vous êtes allée et que vous avez adoré. Il apparaît tout seul quand vous notez le lieu 4 ou 5 étoiles ; vous pouvez aussi toucher « ♥ Favori ».</li></ul><p>Après « J'y suis allée » avec une note de 1 à 3, le lieu quitte vos envies et reste dans « Ce que j'ai vécu ». Les deux listes sont en haut de Mon Carnet, en liste ou sur la carte, et dans Chercher (« ♡ Envies », « ♥ Favoris » sous « Pratique »).</p><p>Certains lieux ont déjà un cœur bleu : touchez-le sur la fiche pour le retirer, il ne reviendra pas.</p>`)}
    ${q("Corriger une info fausse, ou ajouter une adresse ?",
      `<ul><li>Corriger : « Corriger une info », en bas de la fiche (« Revenir aux infos d'origine » annule).</li><li>Ajouter : Mon Carnet › « + Ajouter une adresse ».</li></ul>`)}
    ${q("Où sont passées les comédies musicales, les marchés, le sport ?",
      `<ul><li><strong>Comédies musicales</strong> : dans Spectacles (filtre « Comédie musicale »).</li><li><strong>Marchés fermiers</strong> et <strong>Shopping</strong>, <strong>Fêtes & rituels</strong> : dans Vivre ici.</li><li><strong>Voir un match</strong> : dans Sortir.</li><li><strong>Sport et activités</strong> (course en groupe, boxe, danse, théâtre, art…) : dans Prendre soin de moi.</li><li>Le yoga et les séances à la maison : « Ma séance », dans la barre du bas.</li></ul>`)}
    ${q("Que trouve-t-on dans « J'ai de la visite » ?",
      `<p>Tout ce qui sert quand des amis viennent : « Programme clé en main » (le programme, le guide à leur envoyer, quoi faire selon la saison, les bons plans pour eux), « Monuments & visites » et « Quartiers & balades ». Chaque carte porte une pastille qui dit ce que c'est (Quartier, Balade, Saison, Événement…) ; dans « Quartiers & balades », triez avec Quoi ?, Où ? et Durée.</p>`)}
    ${q("Préparer la venue d'amis ?",
      `<p>En bas de l'accueil, dans les rubriques « J'ai de la visite » : dans « Programme clé en main », « Envoyer le guide » : ils reçoivent un lien vers une page en français, sans rien à installer. Pour chaque jour, le guide donne la station de départ et d'arrivée, les kilomètres à pied, un peu d'histoire, les pauses café en chemin, quoi faire s'il pleut et un avis franc (« vaut l'entrée » ou « de l'extérieur suffit ») . En haut, quatre boutons (3, 5, 7 ou 10 jours) changent le programme : chaque durée a ses propres journées. Choisissez la durée avant d'envoyer, le lien s'ouvre déjà réglé. Le bouton « Programme personnalisé : ma liste d'envies » laisse vos amis cocher les monuments, quartiers, balades et événements qui leur plaisent : le guide les regroupe par journée, dans l'ordre du trajet, avec un café à côté et ce qu'il faut réserver. Leurs choix restent sur leur téléphone, et « Partager mon programme » vous les envoie. À la fin, où voir les plus belles brownstones.</p>`)}
    ${q("Comment marchent les cartes d'anglais ?",
      `<p>Touchez la carte pour la retourner, puis choisissez « Facile » (elle reviendra dans quelques jours) ou « Difficile » (elle revient demain).</p>`)}

    <h3 class="help__group">Mon carnet et l'appli</h3>
    ${q("Noter un lieu où je suis allée ?",
      `<p>Sur la fiche, touchez « ✓ J'y suis allée » : la date, une note de 1 à 5 étoiles et un petit mot (tous deux facultatifs) s'ajoutent à Mon Carnet › « Ce que j'ai vécu », et le passeport se tamponne. 4 ou 5 étoiles : le lieu devient un favori ♥. Pour effacer, touchez × à côté du passage.</p>`)}
    ${q("Ne pas perdre mon carnet ?", `
      <p>Il n'existe que sur ce téléphone. Une fois par mois, exportez une sauvegarde et rangez-la dans Fichiers › iCloud Drive. Pour la retrouver : Mon Carnet › « Importer une sauvegarde ».</p>
      <p class="hint" data-help="last-backup"></p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Exporter ma sauvegarde maintenant</button></div>`, " help__block--key")}
    ${q("Utiliser l'appli sans réseau, dans le métro ?", `
      <p data-help="installed" hidden><strong>C'est déjà fait</strong> : ouvrez-la toujours depuis son icône.</p>
      <p data-help="not-installed">Dans Safari : bouton Partager (carré avec une flèche) › « Sur l'écran d'accueil ». Ouvrez-la ensuite toujours depuis l'icône (la page Safari a un carnet à part).</p>`)}
    ${q("Avoir la dernière version ?", `
      <p>Rien à faire : quand « Nouvelle version prête » apparaît, touchez « Afficher ». Le carnet n'est jamais touché.</p>
      <p class="hint">Version installée : <span data-help="version">…</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">Vérifier maintenant</button></div>`)}
    ${q("Mes données partent-elles quelque part ?",
      `<p>Non. Pas de compte, pas de publicité, aucune mesure d'audience. Le carnet et la position restent sur le téléphone.</p>`)}
    <button class="btn btn--ghost sheet__bottom-close" data-close>Fermer</button>
  </div>`;

let dialog;
function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "help-dialog";
  dialog.className = "sheet";
  dialog.setAttribute("aria-labelledby", "help-title");
  dialog.innerHTML = HELP; // texte fixe, sans donnée
  document.body.append(dialog);
  dialog.addEventListener("click", async (e) => {
    if (e.target === dialog || e.target.closest("[data-close]")) return dialog.close();
    const action = e.target.closest("[data-help]")?.dataset.help;
    if (action === "export") { await exportBackup(); showLastBackup(); }
    if (action === "check") checkForUpdate(true);
  });
  return dialog;
}

function showLastBackup() {
  const el = dialog?.querySelector('[data-help="last-backup"]');
  if (!el) return;
  const d = lastBackup();
  el.textContent = d
    ? `Dernière sauvegarde exportée depuis ce téléphone : ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.`
    : "Aucune sauvegarde exportée depuis ce téléphone pour l'instant.";
}

export function openHelp() {
  const d = ensureDialog();
  d.querySelector('[data-help="installed"]').hidden = !isInstalled();
  d.querySelector('[data-help="not-installed"]').hidden = isInstalled();
  showLastBackup();
  swVersion().then((v) => { d.querySelector('[data-help="version"]').textContent = v || "(version web)"; });
  d.showModal();
}

/** Bouton « ? » discret, en haut à droite de l'en-tête. */
export function mountHelpButton() {
  const head = document.querySelector(".masthead");
  if (!head || head.querySelector(".help-btn")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "help-btn";
  b.setAttribute("aria-label", "Questions fréquentes");
  b.title = "Questions fréquentes";
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17" r=".6" class="dot"/></svg>`;
  b.onclick = openHelp;
  head.append(b);
}

/* ---------- Version et mises à jour ---------- */
function swVersion() {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) return Promise.resolve("");
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(""), 1500);
    ch.port1.onmessage = (e) => { clearTimeout(t); resolve(typeof e.data === "string" ? e.data : ""); };
    sw.postMessage("version", [ch.port2]);
  });
}

let registration = null;
let lastCheck = Date.now();

async function checkForUpdate(manual = false) {
  if (!registration) { if (manual) toast("Les mises à jour automatiques ne marchent qu'en ligne."); return; }
  lastCheck = Date.now();
  try {
    await registration.update();
    if (manual) setTimeout(() => { if (!document.querySelector(".update-banner")) toast("Vous avez la dernière version."); }, 2500);
  } catch { if (manual) toast("Pas de réseau : nouvel essai plus tard."); }
}

function showUpdateBanner() {
  if (document.querySelector(".update-banner")) return;
  const bar = document.createElement("div");
  bar.className = "update-banner";
  bar.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = "Nouvelle version prête.";
  const go = document.createElement("button");
  go.className = "btn btn--primary btn--small";
  go.textContent = "Afficher";
  go.onclick = () => location.reload();
  const later = document.createElement("button");
  later.className = "update-banner__close";
  later.setAttribute("aria-label", "Plus tard");
  later.textContent = "×";
  later.onclick = () => bar.remove();
  bar.append(text, go, later);
  document.body.append(bar);
}

/** Enregistre le service worker, signale une nouvelle version et revérifie au retour dans l'appli. */
export function setupUpdates() {
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register("service-worker.js", { updateViaCache: "none" })
    .then((reg) => { registration = reg; })
    .catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) showUpdateBanner(); });
  // Une appli installée reste souvent ouverte en arrière-plan : on revérifie au retour (au plus toutes les 30 min).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - lastCheck > 30 * 60 * 1000) checkForUpdate();
  });
}
