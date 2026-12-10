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
        <li><strong>Accueil</strong> : la citation du jour, les cartes d'anglais, puis toutes les rubriques en grille. Touchez une case pour ouvrir une rubrique.</li>
        <li><strong>Dans une rubrique</strong> : la rangée de boutons en haut mène aux autres rubriques ; « ← Accueil » ramène à l'accueil.</li>
        <li><strong>Chercher</strong> : une seule recherche pour tout (adresses, balades, événements, cartes d'anglais), avec des filtres « Plan pluie », « Ouvert maintenant », « Gratuit ».</li>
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
        <li>Touchez un lieu pour ouvrir sa fiche.</li>
        <li>Pour la fermer : la croix ✕ en haut à droite (toujours visible), le bouton « Fermer » tout en bas, ou un toucher sur le fond gris.</li>
        <li>« J'y suis allée » ajoute la date et un petit mot dans Mes souvenirs.</li>
        <li>« Corriger une info » (en bas de la fiche) : tout se modifie, et « Revenir aux infos d'origine » annule.</li>
        <li>Ajouter une adresse : Mon Carnet › « + Ajouter une adresse ».</li>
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
