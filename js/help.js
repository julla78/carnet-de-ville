/* ==========================================================================
   Questions fréquentes (bouton « ? » discret dans l'en-tête) et signal de
   nouvelle version. Tout le texte est fixe : aucune donnée n'est injectée
   en HTML ici (le numéro de version passe par textContent).
   Le bouton et la fenêtre sont créés par ce script : ils apparaissent même
   si l'ancienne page d'accueil est encore en cache.
   ========================================================================== */
import { exportBackup } from "./carnet.js";
import { carnet, lastBackup } from "./store.js";
import { toast } from "./util.js";
import { legendHTML } from "./zone-layer.js";

const LEGEND = legendHTML("fr");

export const isInstalled = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

// Espace insécable avant « ? ! : ; » et à l'intérieur des guillemets : le « ? » ne part jamais seul à la ligne.
const nb = (t) => t.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
// « icône|question » : l'icône reprend celle du bouton concerné dans l'appli.
const q = (summary, body, extra = "") => {
  const [ic, text] = summary.includes("|") ? summary.split("|") : ["", summary];
  return `<details class="help__block${extra}"><summary>${ic ? `<span class="help__ic" aria-hidden="true">${ic}</span>` : ""}${nb(text)}</summary>${nb(body)}</details>`;
};

const HELP = `
  <div class="sheet__inner help">
    <button class="sheet__close" data-close aria-label="Fermer">×</button>
    <span class="kicker">Questions fréquentes</span>
    <h2 id="help-title">Comment faire pour…</h2>

    <details class="help__block help__box" open>
      <summary>🔒 Ne jamais perdre ton carnet</summary>
      <p>Tes envies, favoris, notes et ta boussole n'existent que sur ce téléphone. Quatre gestes les protègent :</p>
      <ol>
        <li><strong>Installe l'appli</strong> sur l'écran d'accueil et ouvre-la toujours depuis son icône : Safari efface un site non installé après 7 jours sans visite.
          <span data-help="installed" hidden><strong>✓ C'est fait sur ce téléphone.</strong></span><span data-help="not-installed">Dans Safari : bouton Partager (carré avec une flèche) › « Sur l'écran d'accueil ».</span></li>
        <li><strong>Sauvegarde chaque semaine</strong> : Mon Carnet › « Exporter ma sauvegarde », puis « Enregistrer dans Fichiers » › iCloud Drive. Garde ce fichier. Au bout de 7 jours, l'accueil te le rappelle.
          <span class="help__last" data-help="last-backup"></span>
          <span class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Sauvegarder maintenant</button></span></li>
        <li><strong>Ne supprime pas l'icône</strong> et n'efface pas « l'historique et les données de sites » dans les réglages de Safari : le carnet partirait avec.</li>
        <li><strong>Nouveau téléphone</strong> : installe l'appli, puis Mon Carnet › « Importer une sauvegarde » et choisis le dernier fichier dans iCloud Drive. Tout revient comme au jour de la sauvegarde. Même geste si tu as commencé dans Safari avant d'installer : la page Safari et l'appli ont chacune leur carnet.</li>
      </ol>
      <p class="hint" data-help="persisted" hidden>✓ Ce téléphone a accepté de garder le carnet à l'abri du ménage automatique.</p>
    </details>

    <details class="help__block help__box help__box--bous" open>
      <summary>🧭 Chaque jour, un passage par Ma boussole</summary>
      <p>Le matin, le midi et le soir, ouvre « Ma boussole » (barre du bas) et touche ta météo intérieure, puis tes heures : quelques secondes suffisent. Ce qui compte, c'est d'y passer chaque jour, pas de tout remplir. Un oubli ? Touche le jour, tu le complètes après coup.</p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="boussole">Ouvrir Ma boussole</button></div>
    </details>

    <h3 class="help__group">Chercher</h3>
    ${q("⚡|Filtrer vite : recos, envies, favoris, déjà testé ou pas ?",
      `<p>Tout en haut de Chercher et de chaque rubrique, une rangée de raccourcis : ★ Recos, ♥ Favoris, ♡ Mes envies, ✓ J'y suis allée, Jamais testé, 📍 Près de chez moi, ⏱ Maintenant. Tu peux en allumer plusieurs : Recos, Envies et Favoris s'additionnent ; Près de chez moi et Maintenant resserrent la liste.</p><ul><li><strong>★ Reco</strong> : une adresse ou une expérience vraiment conseillée.</li><li><strong>♡ Cœur bleu = envie</strong> : un lieu que tu veux tester (« ♡ Envie de tester » sur la fiche).</li><li><strong>♥ Cœur rouge = favori</strong> : un lieu que tu as adoré (« ♥ Favori » sur la fiche).</li><li><strong>✓ J'y suis allée</strong> : sur la fiche, la date, une note de 1 à 5 étoiles et un petit mot, gardés dans Mon Carnet › « Ce que j'ai vécu ». 4 ou 5 étoiles : le lieu devient un favori ♥ ; 1 à 3 : il quitte tes envies.</li></ul>`)}
    ${q("🌿|Manger dehors, ou rester à l'abri ?",
      `<p>Sous « Pratique », « 🌿 Dehors » garde les parcs, les balades et les restos, cafés et bars à terrasse, jardin ou rooftop vérifiés (badge ☀ Terrasse, 🌿 Jardin ou 🏙 Rooftop). « ☔ À l'abri » garde ce qui se fait au sec et au chaud. En hiver, beaucoup de terrasses ferment : vérifie avant d'y aller.</p>`)}
    ${q("🕒|« Ouvert à ce moment-là » ou « Sans doute ouvert » ?",
      `<ul><li><strong>Ouvert à ce moment-là</strong> : horaires relevés sur Google Maps.</li><li><strong>Sans doute ouvert</strong> : horaires déduits de la fiche, à vérifier avant d'y aller.</li></ul>`)}

    <h3 class="help__group">Cartes et fiches</h3>
    ${q("⚠|Que veulent dire le rouge, le « ! » et le jaune sur les cartes ?", `
      <svg class="help__mapdemo" viewBox="0 0 300 120" role="img" aria-label="Exemple : à gauche une zone hachurée de rouge qui suit deux rues, à éviter le soir ; à droite une place en jaune, très fréquentée, et un pin avec un badge violet.">
        <defs><pattern id="help-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="#B42318" fill-opacity=".10"/><rect width="3" height="8" fill="#B42318" fill-opacity=".55"/></pattern></defs>
        <rect width="300" height="120" rx="10" fill="#F4EFE6"/>
        <path d="M0 40 H300 M0 80 H300 M50 0 V120 M150 0 V120 M240 0 V120" stroke="#fff" stroke-width="9"/>
        <path d="M14 30 H86 Q98 30 98 42 V58 H120 Q130 58 130 68 V92 Q130 100 120 100 H96 Q86 100 86 90 V54 H22 Q12 54 12 44 V38 Q12 30 14 30 Z" fill="url(#help-hatch)" stroke="#B42318" stroke-width="2"/>
        <rect x="172" y="22" width="92" height="38" rx="8" fill="#F5C518" fill-opacity=".45" stroke="#9A6B00" stroke-width="2" stroke-dasharray="5 4"/>
        <g transform="translate(228 58)"><path d="M0 0 a11 11 0 0 1 11 11 c0 8 -11 22 -11 22 s-11 -14 -11 -22 a11 11 0 0 1 11 -11z" fill="#B3135F" stroke="#1B1B1B" stroke-width="2"/>
          <circle cx="12" cy="-2" r="9" fill="#6D28D9" stroke="#fff" stroke-width="2"/><rect x="7.5" y="0" width="2.4" height="4" rx=".6" fill="#fff"/><rect x="10.8" y="-3" width="2.4" height="7" rx=".6" fill="#fff"/><rect x="14.1" y="-6" width="2.4" height="10" rx=".6" fill="#fff"/></g>
        <text x="70" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#B42318">À éviter le soir</text>
        <text x="218" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#7A5500">Zone très fréquentée</text>
      </svg>
      <ul>
        <li><strong>Hachures rouges</strong> : à éviter le soir et la nuit. De jour, on y passe normalement.</li>
        <li><strong>Rond rouge « ! »</strong> : à éviter à toute heure, même de jour (fusillades en pleine journée, données NYPD). Aucun lieu de l'appli n'y est.</li>
        <li><strong>Jaune</strong> : rue ou place très fréquentée, sans danger.</li>
        <li><strong>Badge violet sur un pin</strong> : lieu très fréquenté ; la fiche donne les heures creuses.</li>
        <li><strong>« ⚠ Chemin à lire »</strong> (sur la liste) : une zone à éviter est proche du chemin. Sur la fiche, l'encadré rouge « ⚠ Attention, zone à éviter : comment y aller » dit par quelle station arriver, quelles rues éviter et quand prendre un taxi.</li>
      </ul>
      <p>La même légende est sous chaque carte :</p>
      <div class="map-legend">${LEGEND}</div>
      <p class="hint">Touche une zone pour savoir pourquoi. « ⤢ Agrandir » met la carte en plein écran, la légende reste en bas.</p>`)}
    ${q("🚶‍♀️|Quelle balade choisir ?",
      `<p>En haut de la rubrique Balades : <strong>Le vrai New York</strong> (rues de quartier, maisons, jardins, peu de touristes) ou <strong>Première fois à NY</strong> (les grands monuments, pour des amis qui découvrent la ville).</p>`)}
    ${q("🙈|Masquer ou désactiver quelque chose ?",
      `<ul><li><strong>Un lieu qui t'a déçue</strong> : « 👎 Déconseiller » en bas de sa fiche, il disparaît de partout.</li><li><strong>Une reco</strong> : le ✕ du badge « ★ Reco » sur la fiche.</li><li><strong>Toutes les recos</strong> : Mon Carnet › « Masqués », décoche « ★ Recos ».</li><li><strong>Une citation, une chanson ou une affiche du Boost</strong> : « Retirer du tirage », sous elle.</li><li><strong>Les paroles d'une chanson</strong> : « Masquer les paroles ».</li><li><strong>Le rappel de l'accueil</strong> : « Plus tard » ou « Compris ».</li><li><strong>Un filtre</strong> : touche-le à nouveau (marqué ×), ou « Tout effacer ».</li></ul><p>Tout se remet : un lieu déconseillé depuis Mon Carnet › « Masqués » (« Annuler »), une reco avec « ☆ Reco » sur sa fiche, un Boost retiré depuis Mon Carnet › « Mes citations » › « Retirées du tirage ».</p><p><strong>Supprimé par erreur ?</strong> Après chaque suppression (passage, « J'y suis allée », photo, adresse, objectif, citation, vidéo, valise, infos corrigées), un bandeau « Annuler » reste 6 secondes.</p>`)}
    ${q("✏️|Corriger une info fausse, ou ajouter une adresse ?",
      `<ul><li>Corriger : « Corriger une info », en bas de la fiche (« Revenir aux infos d'origine » annule).</li><li>Ajouter : Mon Carnet › « + Ajouter une adresse ».</li></ul>`)}
    ${q("👯|Préparer la venue d'amis ?",
      `<ul><li>Accueil › « J'ai de la visite » › « Guide des visiteurs » : coche ce qui leur plaît, la durée s'additionne en bas.</li><li>Un autre lieu : sur sa fiche, « ☆ Ajouter au guide des visiteurs ».</li><li>« Voir le guide » regroupe tes choix par borough, avec ce qu'il faut réserver.</li><li>« Partager » leur envoie un lien qui ouvre le guide, cases déjà cochées, sans rien installer.</li></ul>`)}
    ${q("🗞️|Où suivre l'actualité ?",
      `<p>Accueil › « Les clés de l'actu », aussi dans la rubrique « L'art de la conversation ». Quatre parties : France, Monde, Présidentielle (avec comment voter depuis l'étranger) et New York. Touche un sujet pour le comprendre.</p>`)}
    ${q("🇬🇧|Comment marchent les cartes d'anglais ?",
      `<p>Touche la carte pour la retourner, puis choisis « Facile » (elle reviendra dans quelques jours) ou « Difficile » (elle revient demain).</p>`)}

    <h3 class="help__group">Mon carnet, Ma boussole et l'appli</h3>
    ${q("✦|Qu'est-ce que le Boost du jour ?",
      `<p>L'encadré de l'accueil : chaque toucher de « ✦ Tirer au sort » donne, à tour de rôle, une chanson (avec ses paroles), une citation ou une affiche drôle, jamais deux du même genre de suite. Une qui ne te plaît pas ? « Retirer du tirage ». Tes propres citations s'ajoutent dans Mon Carnet › « Mes citations ».</p>`)}
    ${q("🌤️|Ce qui ne se voit pas dans Ma boussole ?",
      `<ul><li>Un moment (Ce matin, Ce midi, Ce soir) se replie tout seul quand tout y est noté ; touche son titre pour le rouvrir.</li><li>Les heures reprennent celles de la veille : touche l'heure pour la garder telle quelle, − et + changent de 15 minutes.</li><li>Un oubli ? Touche le jour dans « 📈 Mes heures » ou « 🗓️ Mon mois » pour le compléter après coup.</li></ul>`)}
    ${q("🔄|Avoir la dernière version ?", `
      <p>Rien à faire : quand « Nouvelle version prête » apparaît, touche le bouton. « Plus tard » (×) ne change rien. Le carnet n'est jamais touché.</p>
      <p class="hint">Version installée : <span data-help="version">…</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">Vérifier maintenant</button></div>`)}
    ${q("🔒|Mes données partent-elles quelque part ?",
      `<p>Non. Pas de compte, pas de publicité, aucune mesure d'audience. Le carnet et la position restent sur le téléphone. « Près de chez moi » compte depuis deux stations de métro ; si tu choisis « compter d'ici », le point est arrondi à 100 m environ, absent des sauvegardes et effaçable d'un geste. Seul le fond des cartes vient d'un autre site (Esri ou OpenStreetMap), qui voit donc la partie de la carte affichée, même après « Me situer », et les paroles de Genius : ils reçoivent la demande d'image ou de page, jamais ton carnet.</p>`)}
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
    if (action === "boussole") { dialog.close(); location.hash = "r-boussole"; }
  });
  return dialog;
}

function showLastBackup() {
  const el = dialog?.querySelector('[data-help="last-backup"]');
  if (!el) return;
  const d = lastBackup();
  el.textContent = d
    ? `Dernière sauvegarde : ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.`
    : "Aucune sauvegarde pour l'instant.";
}

export function openHelp() {
  const d = ensureDialog();
  d.querySelector('[data-help="installed"]').hidden = !isInstalled();
  d.querySelector('[data-help="not-installed"]').hidden = isInstalled();
  showLastBackup();
  // Le navigateur a-t-il accepté de ne pas purger le carnet ? (absent des vieux iPhone : rien ne s'affiche)
  const kept = d.querySelector('[data-help="persisted"]');
  try { navigator.storage?.persisted?.().then((p) => { kept.hidden = !p; }, () => {}); } catch { /* vieux Safari */ }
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
/** Question au service worker ; null s'il n'y en a pas ou s'il ne répond pas. */
function askWorker(message, wait = 1500) {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(null), wait);
    ch.port1.onmessage = (e) => { clearTimeout(t); resolve(e.data); };
    sw.postMessage(message, [ch.port2]);
  });
}
const swVersion = () => askWorker("version").then((v) => (typeof v === "string" ? v : ""));

let registration = null;
let lastCheck = Date.now();

async function checkForUpdate(manual = false) {
  if (!registration) { if (manual) toast("Les mises à jour automatiques ne marchent qu'en ligne."); return; }
  lastCheck = Date.now();
  try {
    await registration.update();
    if (manual) setTimeout(() => { if (!document.querySelector(".update-banner")) toast("Tu as la dernière version."); }, 2500);
  } catch { if (manual) toast("Pas de réseau : nouvel essai plus tard."); }
}

const LATER_MS = 12 * 3600 * 1000;
let laterUntil = 0; // « Plus tard » : le bandeau revient à la prochaine ouverture, ou après 12 h

/** Un bandeau de mise à jour est affiché : le rappel de sauvegarde de l'accueil se tait. */
export const updateOffered = () => Boolean(document.querySelector(".update-banner"));

async function offerUpdate() {
  if (updateOffered() || Date.now() < laterUntil) return;
  const state = await askWorker("etat");
  if (state?.ready && state.ready !== state.shown && !updateOffered()) showUpdateBanner();
}

/** Carnet modifié depuis la dernière sauvegarde (ou jamais sauvegardé). */
function needsBackup() {
  if (!carnet.updatedAt) return false;
  const last = lastBackup();
  return !last || last < new Date(carnet.updatedAt);
}

function showUpdateBanner() {
  document.querySelector('.tip[data-tip="backup"]')?.remove();
  const bar = document.createElement("div");
  bar.className = "update-banner";
  bar.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = "Nouvelle version prête.";
  const go = document.createElement("button");
  go.className = "btn btn--primary btn--small";
  go.textContent = needsBackup() ? "Sauvegarder et mettre à jour" : "Mettre à jour";
  let busy = false;
  go.onclick = async () => {
    if (busy) return;
    busy = true;
    // Sauvegarde annulée ou impossible : on met quand même à jour, le carnet n'est pas concerné.
    if (needsBackup()) {
      try { await exportBackup(); } catch { /* la mise à jour ne dépend pas de la sauvegarde */ }
      await new Promise((r) => setTimeout(r, 600)); // laisse partir le téléchargement
    }
    if (await askWorker("mettre-a-jour", 5000)) location.reload();
    else { busy = false; toast("Pas cette fois : réessaie dans un instant."); }
  };
  const later = document.createElement("button");
  later.className = "update-banner__close";
  later.setAttribute("aria-label", "Plus tard");
  later.textContent = "×";
  later.onclick = () => { laterUntil = Date.now() + LATER_MS; bar.remove(); };
  bar.append(text, go, later);
  document.body.append(bar);
}

/** Enregistre le service worker, propose une nouvelle version et revérifie au retour dans l'appli. */
export function setupUpdates() {
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
  navigator.serviceWorker.register("service-worker.js", { updateViaCache: "none" })
    .then((reg) => { registration = reg; })
    .catch(() => {});
  offerUpdate(); // version téléchargée lors d'une ouverture précédente
  navigator.serviceWorker.addEventListener("controllerchange", offerUpdate); // version téléchargée à l'instant
  // Une appli installée reste souvent ouverte en arrière-plan : on revérifie au retour (au plus une fois par minute).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    offerUpdate();
    if (Date.now() - lastCheck > 60 * 1000) checkForUpdate();
  });
}
