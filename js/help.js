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
    <p class="help__lead">Cinq minutes pour tout comprendre. Touchez un titre pour l'ouvrir.</p>

    <details class="help__block" open>
      <summary>Les onglets, en un coup d'œil</summary>
      <dl class="help__tabs">
        <dt>Accueil</dt>
        <dd>Après une mise à jour, un encart « Quoi de neuf » liste d'abord les nouveautés depuis votre dernière visite (touchez « Vu » pour le fermer). Puis la citation du jour et toutes les rubriques en grille, rangées en quatre familles : Sortir, Découvrir, Vivre ici, Prendre soin de moi. Touchez une case pour ouvrir la rubrique ; en haut de chaque rubrique, une rangée de boutons permet de passer directement à une autre. En bas de l'accueil, « Envie de quoi ? » propose des idées en 3 questions, une carte surprise et des lieux proches de 103 St.</dd>
        <dt>Chercher</dt>
        <dd>Une seule recherche pour tout : adresses, rubriques, balades, événements, fêtes. Sous la recherche, trois boutons s'activent d'un geste : « ☂ Plan pluie » (seulement les lieux à l'abri), « Ouvert maintenant » (à l'heure de New York, seulement pour les lieux dont les horaires sont précis) et « Gratuit ». Les autres filtres (sans gluten, cuisine, quartier, type de lieu…) et la vue Carte se combinent avec eux.</dd>
        <dt>Manger &amp; boire</dt>
        <dd>Le filtre « Brunch, café, resto, bar » montre ce que sert chaque lieu : un même endroit peut faire à la fois brunch, café et resto. Ces services s'affichent en badge sur chaque carte et dans la fiche (« On y vient pour »), et vous pouvez les corriger dans la fiche (avec « Autre… » pour le reste).</dd>
        <dt>Agenda</dt>
        <dd>Tous les événements de l'année, mois par mois, avec des filtres (mes envies, gratuit, options sans gluten, type d'événement).</dd>
        <dt>Yoga</dt>
        <dd>Des chaînes et séances classées par style (somatique, doux, yin, vinyasa, visage, à la maison). Vous pouvez ajouter vos propres vidéos.</dd>
        <dt>Escapades</dt>
        <dd>Rubrique « Escapades d'un à trois jours » (famille Découvrir). Le filtre « Type de lieu » trie par durée : un jour, deux jours, trois jours. Chaque fiche donne le trajet depuis 103 St, le budget, ce qu'il faut réserver et, en liste, ce qu'on fait sur place (« Au programme »).</dd>
        <dt>Mon Carnet</dt>
        <dd>Tout ce qui est à vous : lieux faits, notes en étoiles, appréciations, photos, adresses ajoutées, citations, envies d'événements, passeport des quartiers, et « Mes souvenirs » : chaque fois que vous touchez « J'y suis allée » sur une fiche, la date et un petit mot s'y ajoutent, mois par mois. C'est aussi là que se font les sauvegardes.</dd>
      </dl>
    </details>

    <details class="help__block help__block--key">
      <summary>Sauvegarder mon carnet : pourquoi et comment</summary>
      <p><strong>Pourquoi ?</strong> Votre carnet (notes, photos, adresses ajoutées…) est enregistré <em>uniquement dans ce téléphone</em>, dans la mémoire de l'appli. Il n'existe nulle part ailleurs. Il disparaît si :</p>
      <ul>
        <li>vous changez de téléphone ou le réinitialisez ;</li>
        <li>vous supprimez l'icône de l'écran d'accueil ;</li>
        <li>vous effacez l'historique et les données de Safari (Réglages › Safari › Effacer historique et données) ;</li>
        <li>vous utilisez la page dans Safari sans l'installer et ne l'ouvrez pas pendant plusieurs jours : Safari peut alors faire le ménage tout seul.</li>
      </ul>
      <p>La sauvegarde est une copie de votre carnet dans un fichier que vous rangez où vous voulez. Avec elle, rien n'est perdu.</p>
      <p><strong>Comment ?</strong></p>
      <ol>
        <li>Onglet Mon Carnet, rubrique « Sauvegarde », touchez « Exporter ma sauvegarde ».</li>
        <li>Dans la fenêtre de partage, choisissez « Enregistrer dans Fichiers », puis iCloud Drive (le fichier sera aussi à l'abri sur vos autres appareils).</li>
        <li>C'est fait. Le fichier s'appelle « i-love-ny-sauvegarde-date.json ».</li>
      </ol>
      <p><strong>Quand ?</strong> Une fois par mois, et toujours avant de changer de téléphone ou de faire du ménage dans Safari. Après une grosse séance de notes ou de photos, ça vaut aussi le coup.</p>
      <p><strong>Restaurer :</strong> Mon Carnet › « Importer une sauvegarde », puis choisissez le fichier. Attention : l'import <em>remplace</em> le carnet actuel par celui du fichier.</p>
      <p class="hint" data-help="last-backup"></p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Exporter ma sauvegarde maintenant</button></div>
      <p class="hint">Un fichier de sauvegarde contient vos notes et photos : gardez-le pour vous. N'importez que vos propres sauvegardes.</p>
    </details>

    <details class="help__block">
      <summary>Corriger une fiche, ajouter une adresse</summary>
      <p><strong>Toutes les fiches se corrigent</strong>, y compris celles fournies avec l'appli : ouvrez la fiche, puis « Corriger une info » tout en bas. Nom, ce qu'on y trouve, quartier, type, cuisine, budget, brunch / café / resto / bar, sans gluten, horaires, adresse, site, appréciation : tout est modifiable.</p>
      <p>Vos corrections restent sur ce téléphone et passent devant les infos d'origine sans les effacer. Le bouton « Revenir aux infos d'origine » annule toutes vos corrections de la fiche. Elles sont incluses dans la sauvegarde.</p>
      <p><strong>Option « Autre… »</strong> : dans chaque liste de choix (quartier, catégorie, type de lieu, cuisine, budget, sans gluten), « Autre… » ouvre un champ libre si rien ne correspond. Pour la saison, le champ « Autre période » accepte par exemple « Fêtes de fin d'année ».</p>
      <p><strong>Ajouter une adresse :</strong> Mon Carnet › « + Ajouter une adresse ». Elle apparaît ensuite dans tous les onglets, avec le badge « Ajoutée par moi ».</p>
    </details>

    <details class="help__block">
      <summary>Installer l'appli sur l'écran d'accueil</summary>
      <p data-help="installed" hidden><strong>C'est déjà fait :</strong> vous utilisez l'appli installée. Ouvrez-la toujours depuis cette icône.</p>
      <ol>
        <li>Ouvrez l'adresse de l'appli dans <strong>Safari</strong>.</li>
        <li>Touchez le bouton Partager (le carré avec une flèche vers le haut).</li>
        <li>Choisissez « Sur l'écran d'accueil », puis « Ajouter ».</li>
      </ol>
      <p>Pourquoi l'installer : l'appli s'ouvre en plein écran, fonctionne sans réseau (dans le métro aussi), et le carnet échappe au ménage automatique que Safari fait sur les sites peu visités. La sauvegarde reste utile : elle seule protège d'un changement de téléphone.</p>
      <p class="hint">Bon à savoir : l'appli installée et la page ouverte dans Safari ont chacune leur propre carnet. Utilisez toujours l'icône de l'écran d'accueil. Si vous aviez commencé dans Safari, exportez la sauvegarde depuis Safari puis importez-la dans l'appli.</p>
    </details>

    <details class="help__block">
      <summary>Les mises à jour</summary>
      <p>Rien à faire : quand le téléphone a du réseau, l'appli vérifie toute seule s'il existe une nouvelle version et la télécharge. Un bandeau « Nouvelle version prête » s'affiche alors en bas de l'écran : touchez « Afficher » pour en profiter tout de suite.</p>
      <p>Les mises à jour ne touchent jamais à votre carnet : vos notes, photos et corrections restent en place. Inutile de réinstaller l'appli.</p>
      <p class="hint">Version installée : <span data-help="version">…</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">Vérifier maintenant</button></div>
    </details>

    <details class="help__block">
      <summary>Confidentialité</summary>
      <ul>
        <li>Pas de compte, pas de mot de passe, pas de publicité, aucun outil de mesure d'audience. Comme tout hébergeur, GitHub (qui héberge l'appli) voit passer l'adresse internet du téléphone quand l'appli se charge.</li>
        <li>Votre carnet ne quitte jamais le téléphone, sauf quand vous exportez vous-même une sauvegarde ou partagez une adresse.</li>
        <li>Le guide (adresses, balades, citations) est le même pour tout le monde et ne contient aucune information personnelle. Il n'est pas référencé par les moteurs de recherche.</li>
        <li>Les cartes viennent d'Esri ou d'OpenStreetMap : pour afficher un quartier, le téléphone leur demande les images de ce quartier, comme n'importe quelle appli de cartes. Les liens Google Maps, YouTube ou sites de lieux ouvrent ces services, qui ont leurs propres règles.</li>
        <li>Quelqu'un qui a votre téléphone déverrouillé peut lire le carnet : le code de verrouillage du téléphone le protège.</li>
      </ul>
    </details>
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
