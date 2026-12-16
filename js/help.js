/* ==========================================================================
   Mode d'emploi (bouton « ? » discret dans l'en-tête) et signal de
   nouvelle version. Tout le texte est fixe : aucune donnée n'est injectée
   en HTML ici (le numéro de version passe par textContent).
   Le bouton et la fenêtre sont créés par ce script : ils apparaissent même
   si l'ancienne page d'accueil est encore en cache.
   ========================================================================== */
import { exportBackup } from "./carnet.js";
import { lastBackup } from "./store.js";
import { toast } from "./util.js";

const isInstalled = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

const HELP = `
  <div class="sheet__inner help">
    <button class="sheet__close" data-close aria-label="Fermer">×</button>
    <span class="kicker">Mode d'emploi</span>
    <h2 id="help-title">Bien utiliser l'appli</h2>
    <p class="help__lead">L'essentiel en deux minutes. Touchez un titre pour l'ouvrir.</p>

    <details class="help__block" open>
      <summary>Se repérer</summary>
      <ul>
        <li><strong>Accueil</strong>, de haut en bas :
          <ul>
            <li>la date du jour ;</li>
            <li>le Boost du jour : « ✦ Tirer au sort » donne tour à tour une chanson, une citation, une chanson, une affiche illustrée, une citation, puis recommence (jamais deux du même genre à la suite, même d'un jour à l'autre, et rien ne revient avant d'avoir tout vu). « Retirer du tirage » écarte ce qui ne plaît pas ;</li>
            <li>les cartes d'anglais du jour (Word on the Street) : touchez la carte pour la retourner ;</li>
            <li>« Envie de quoi ? » › « Quel jour, quelle heure ? » ouvre Chercher avec aujourd'hui et le moment présent déjà choisis, juste en dessous, on choisit son envie dans « Quoi ? » ;</li>
            <li>puis « Cette semaine » : trois idées (un cours, une sortie, un resto où l'on peut manger sans gluten). « 📅 Je le cale » fait choisir un jour, puis l'heure de début et de fin dans deux menus déroulants (« Autre… » pour une heure précise), et crée le rendez-vous pour l'agenda du téléphone. « Trois autres idées » en propose d'autres ;</li>
            <li>« Bientôt à New York » et les idées de saison ;</li>
            <li>« Mes rubriques » : une ligne par rubrique, rangées par famille. Les pastilles de couleur mènent directement à une famille.</li>
          </ul>
        </li>
        <li><strong>Revenir à l'accueil</strong>, de n'importe où : touchez le titre « I ♥ NY » tout en haut (ou « Accueil » dans la barre du bas).</li>
        <li><strong>Dans une rubrique</strong> : la rangée de boutons en haut mène aux autres rubriques ; « ← Accueil » ramène à l'accueil.</li>
        <li><strong>Chercher</strong> : tout sur une seule page, de haut en bas :
          <ul>
            <li><strong>Quand ?</strong> : « Maintenant », ou un jour puis un moment (matin, midi, après-midi, soir, tard). La liste ne garde que ce qui est ouvert à ce moment-là, heure de New York : « Ouvert à ce moment-là » = horaires relevés sur Google Maps ; « Sans doute ouvert » = horaires lus sur la fiche ou habitudes du lieu, à vérifier. Une case montre aussi les lieux aux horaires inconnus ;</li>
            <li><strong>Quoi ?</strong> : une ou plusieurs envies (brunch, balade, musée…) ;</li>
            <li><strong>Où ?</strong> : Manhattan, Brooklyn, Queens, le Bronx, Staten Island ou Hors de New York, puis le quartier (SoHo, NoLita, Upper West Side, Williamsburg…), avec le nombre de fiches de chacun. Le quartier de chaque fiche est aussi écrit sur sa carte, et on peut le taper dans la recherche ;</li>
            <li><strong>Pratique</strong> : Gratuit, Sans réservation, Sans gluten sûr, Favoris, Dedans ou Dehors, Seule ou Avec des amis ;</li>
            <li><strong>Plus de filtres</strong> (replié) : prix, trajet depuis 103 St, cuisine, type de lieu, pays, saison…</li>
          </ul>
          Les rangées de boutons défilent de gauche à droite. Toucher à nouveau un bouton allumé le retire. Dès qu'un choix est fait, une barre reste collée en haut : « N résultats ↓ » descend jusqu'aux fiches, <strong>« Tout effacer »</strong> remet tout à zéro.</li>
        <li><strong>Liste ou Carte</strong> (juste au-dessus des résultats de Chercher) : « Carte » montre les mêmes résultats sur une carte, qui suit la recherche et chaque filtre en direct. Sans filtre, elle est centrée sur le quartier. Les <strong>cœurs</strong> sont vos favoris, « ♥ Favoris » n'affiche qu'eux. « ◎ Me situer » montre où vous êtes, « ⤢ Agrandir » passe en plein écran. Les balades et les événements restent dans la liste.</li>
        <li><strong>Résultats de Chercher</strong> : les balades du guide (bord vert) et les événements de l'agenda (bord rose, avec la date) sont des fiches comme les autres, triées avec les adresses et soumises aux mêmes filtres. Le sélecteur « Tout · Adresses · Balades · Événements » au-dessus des fiches choisit le type, avec le nombre de chaque.</li>
        <li><strong>Dans une rubrique</strong>, la même page existe, avec « Où ? », « Pratique » et « Plus de filtres » (et « Quand ? » quand la rubrique s'y prête).</li>
        <li><strong>« Je peux y manger »</strong> (dans Chercher, Manger & boire et Près de chez moi) : n'affiche que les lieux 100 % sans gluten ou avec des options sans gluten sûres. Éteint, il laisse tout voir, y compris les bonnes tables pour les amis.</li>
        <li><strong>Cours & ateliers</strong> : le tag « En série » signale les cours où l'on retrouve le même groupe chaque semaine.</li>
        <li><strong>Rencontres</strong> : surtout des idées pour se faire des amies ; les soirées pour les rencontres amoureuses portent le tag « Rencontres amoureuses ».</li>
        <li><strong>À conseiller aux amis</strong> (famille « Les incontournables ») : les bons plans qui ne vous concernent pas, gardés pour les amis.</li>
        <li><strong>Les drapeaux</strong> : le petit drapeau d'une fiche dit d'où vient ce qu'on y trouve (cuisine, musique, théâtre, langue). Un drapeau en tranches de plusieurs couleurs = plusieurs pays à la fois ; la fiche donne leurs noms. Les lieux américains n'ont pas de drapeau. Le filtre « Pays » (dans Filtres) retrouve tout, États-Unis compris.</li>
        <li><strong>Une envie précise</strong> (sorbet, cheesecake, bubble tea, banh mi…) : tapez-la dans Chercher. Chaque fiche dit si c'est sans gluten ; « Peu d'options GF » = plutôt pour les amis.</li>
        <li><strong>Balades</strong> : départ en métro, étapes dans l'ordre, une pause sans gluten et un café sur le trajet. Quand c'est le même endroit, il n'apparaît qu'une fois.</li>
        <li><strong>Escapades d'un à trois jours</strong> : le filtre « Type de lieu » trie par durée ; chaque fiche donne le trajet depuis 103 St, le budget, quoi réserver et la liste « Au programme ».</li>
        <li><strong>Agenda</strong> : les événements de l'année, mois par mois.</li>
        <li><strong>Amis de passage</strong> : rubrique « Dix jours à New York » › « Envoyer le guide ». Ils reçoivent un lien vers une page en français et en anglais (adresses, horaires, réservations, cartes), sans rien à installer.</li>
        <li><strong>Yoga</strong> : des séances classées par style.</li>
        <li><strong>Mon Carnet</strong> : vos lieux faits, notes, photos, souvenirs et la sauvegarde.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Fiches : ouvrir, fermer, corriger</summary>
      <ul>
        <li><strong>Temps de trajet</strong> : celui écrit sur la fiche quand il existe ; sinon une estimation (métro + marche depuis 103 St), marquée « estimation ». L'appli ne peut pas interroger Google Maps : « Itinéraire (Google Maps) » ouvre l'itinéraire en transports depuis l'endroit où vous êtes (les photos du lieu sont aussi sur Google Maps).</li>
        <li><strong>À faire autour</strong>, en bas de chaque fiche : les autres adresses du guide à moins de 10 min à pied, variées (un café, un musée, une balade…). Touchez-en une pour l'ouvrir.</li>
        <li>Touchez un lieu pour ouvrir sa fiche.</li>
        <li>Pour la fermer : la croix ✕ en haut à droite (toujours visible), le bouton « Fermer » tout en bas, ou un toucher sur le fond gris.</li>
        <li>« J'y suis allée » ajoute la date et un petit mot dans Mes souvenirs.</li>
        <li>« Corriger une info » (en bas de la fiche) : tout se modifie, et « Revenir aux infos d'origine » annule.</li>
        <li>Ajouter une adresse : Mon Carnet › « + Ajouter une adresse ».</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Favoris</summary>
      <ul>
        <li>Sur une fiche, touchez « ♡ Ajouter aux favoris » : le bouton devient « ♥ Dans mes favoris ». Touchez-le encore pour retirer le lieu.</li>
        <li>Dans chaque rubrique, le bouton « ♥ Favoris » (à côté de Liste et Carte) affiche la carte des favoris de cette rubrique : un cœur par lieu. Touchez un cœur, puis « Voir la fiche ».</li>
        <li>Pratique › « ♥ Favoris » fait la même chose en liste.</li>
        <li>Mon Carnet › « ♥ Mes favoris » : « Voir sur la carte » ou « Voir la liste » ouvre Chercher avec seulement vos favoris ; on peut y ajouter un quartier, une envie, un jour.</li>
        <li>Sur toutes les cartes, un favori est un cœur au lieu d'un pin.</li>
      </ul>
    </details>
    <details class="help__block">
      <summary>Mettre une sortie dans son agenda</summary>
      <ul>
        <li>Sur chaque fiche, chaque balade et chaque événement de l'agenda, touchez « 📅 Je le cale ».</li>
        <li>Choisissez le jour : les 7 prochains jours, ou « Autre date » pour n'importe quel jour (pour un événement, ses dates sont proposées).</li>
        <li>Choisissez l'heure de début (« De ») et l'heure de fin (« À ») dans les deux menus déroulants, par demi-heure. « Autre… » permet une heure précise, par exemple 18h45. Quand on change le début, la fin suit en gardant la même durée.</li>
        <li>Touchez « 📅 Ajouter à mon agenda » : le fichier s'ouvre dans l'agenda du téléphone, il suffit de l'ajouter. Rien n'est envoyé.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Lire les cartes : zones à éviter et lieux fréquentés</summary>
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
        <li><strong>Hachures rouges avec un triangle « ! »</strong> : zone à éviter le soir et la nuit (fusillades relevées par la police de New York). La zone suit au plus près les rues et les cités vraiment touchées (au moins 3 fusillades à moins de 200 m en 21 mois), ce n'est pas un simple rond. De jour, on peut y passer normalement. Touchez la zone pour savoir pourquoi.</li>
        <li><strong>Jaune uni, bord en pointillé</strong> : rue ou place très fréquentée (Times Square, pont de Brooklyn, High Line…), sans aucun danger. Touchez-la pour savoir quand il y a le plus de monde.</li>
        <li><strong>Badge violet à trois barres sur un pin</strong> : lieu très fréquenté. La fiche indique les heures creuses (« Quand c'est très fréquenté »).</li>
        <li>Les deux ne se ressemblent jamais : le rouge hachuré est réservé au danger, le jaune aux zones très fréquentées.</li>
        <li>La <strong>légende</strong> est écrite juste sous chaque carte : elle ne cache plus rien.</li>
        <li><strong>⤢ Agrandir</strong> (en haut à droite de chaque carte) l'ouvre en plein écran, légende en bas. « ✕ Réduire » la remet à sa place.</li>
        <li>Les triangles « ! » apparaissent quand on zoome sur un quartier.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Cartes d'anglais</summary>
      <ul>
        <li>Touchez la carte pour la retourner : recto, l'expression en contexte ; verso, l'explication. On peut la retourner autant de fois qu'on veut.</li>
        <li>Une fois retournée, choisissez « Facile » ou « Difficile ».</li>
        <li>Facile : la carte revient de plus en plus tard (1, 3, 7, 16 puis 35 jours). Difficile : elle revient demain.</li>
        <li>Chaque jour, l'accueil propose les cartes à revoir et 5 nouvelles. « 5 nouvelles cartes de plus » pour continuer.</li>
        <li>Rubrique Anglais : toutes les cartes, avec filtres par niveau, type et thème.</li>
      </ul>
    </details>

    <details class="help__block help__block--key">
      <summary>Sauvegarder mon carnet (une fois par mois)</summary>
      <ul>
        <li>Votre carnet est enregistré seulement dans ce téléphone. Il est perdu si vous changez de téléphone, supprimez l'icône ou effacez les données de Safari.</li>
        <li>Pour le garder : Mon Carnet › « Exporter ma sauvegarde » › « Enregistrer dans Fichiers » › iCloud Drive.</li>
        <li>Pour le retrouver : Mon Carnet › « Importer une sauvegarde » (cela remplace le carnet actuel).</li>
      </ul>
      <p class="hint" data-help="last-backup"></p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Exporter ma sauvegarde maintenant</button></div>
    </details>

    <details class="help__block">
      <summary>Installer l'appli</summary>
      <p data-help="installed" hidden><strong>C'est déjà fait :</strong> ouvrez-la toujours depuis l'icône de l'écran d'accueil.</p>
      <ul>
        <li>Dans Safari : bouton Partager (carré avec une flèche) › « Sur l'écran d'accueil » › « Ajouter ».</li>
        <li>L'appli marche alors sans réseau, dans le métro aussi.</li>
        <li>L'icône et la page Safari ont chacune leur carnet : utilisez toujours l'icône.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Mises à jour</summary>
      <ul>
        <li>Rien à faire : quand le bandeau « Nouvelle version prête » apparaît, touchez « Afficher ».</li>
        <li>Les mises à jour ne touchent jamais au carnet.</li>
      </ul>
      <p class="hint">Version installée : <span data-help="version">…</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">Vérifier maintenant</button></div>
    </details>

    <details class="help__block">
      <summary>Confidentialité</summary>
      <ul>
        <li>Pas de compte, pas de publicité, aucune mesure d'audience.</li>
        <li>Le carnet ne quitte jamais le téléphone, sauf si vous exportez une sauvegarde ou partagez une adresse.</li>
        <li>La position (« Autour de moi ») est calculée sur le téléphone et n'est envoyée nulle part.</li>
      </ul>
    </details>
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
  b.setAttribute("aria-label", "Mode d'emploi");
  b.title = "Mode d'emploi";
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
