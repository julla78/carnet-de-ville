/* ==========================================================================
   Aide juste-à-temps : l'interface se montre d'elle-même, sans mode d'emploi.
   1. Rangées qui défilent de côté : le bord droit s'estompe tant qu'il reste
      des boutons cachés (on voit qu'il y a une suite).
   2. Accueil : un rappel doux, une ligne, qu'on peut écarter :
      - sauvegarde du carnet quand la dernière date de plus d'un mois ;
      - sinon, dans Safari (appli pas encore sur l'écran d'accueil), comment l'installer.
   Texte fixe, aucune donnée injectée en HTML.
   ========================================================================== */
import { carnet, lastBackup } from "./store.js";
import { exportBackup } from "./carnet.js";
import { isInstalled, updateOffered } from "./help.js";

/* ---------- 1. Rangées qui défilent ---------- */
const ROWS = ".row, .chips, .strip, .rubstrip__row, .extra__row";
function fade(el) {
  if (el.classList.contains("chips--wrap")) return;
  const more = el.scrollWidth - el.clientWidth - el.scrollLeft > 6;
  el.classList.toggle("has-more", more);
}
let pending = false;
function refresh() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; document.querySelectorAll(ROWS).forEach(fade); });
}
export function setupRowFades() {
  document.addEventListener("scroll", (e) => { if (e.target.matches?.(ROWS)) fade(e.target); }, { capture: true, passive: true });
  window.addEventListener("resize", refresh);
  if ("MutationObserver" in window) new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
  refresh();
}

/* ---------- 2. Rappel du jour, à l'accueil ---------- */
const SNOOZE_KEY = "iloveny.tipSnooze";
const WEEK = 7 * 24 * 3600 * 1000; // rappel de sauvegarde chaque semaine
const snoozed = (kind) => {
  try { const v = JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}")[kind]; return v && Date.now() < v; } catch { return false; }
};
function snooze(kind, days) {
  try {
    const all = JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}");
    all[kind] = Date.now() + days * 24 * 3600 * 1000;
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(all));
  } catch { /* navigation privée */ }
}
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function whichTip() {
  const last = lastBackup();
  const hasData = Boolean(carnet.updatedAt);
  if (hasData && (!last || Date.now() - last.getTime() > WEEK) && !snoozed("backup") && !updateOffered()) return "backup";
  if (isIOS() && !isInstalled() && !snoozed("install")) return "install";
  return null;
}

export function renderTip() {
  const kind = whichTip();
  if (kind === "backup") {
    const last = lastBackup();
    return `<aside class="tip" data-tip="backup" role="note">
      <p><strong>Pense à sauvegarder ton carnet.</strong> ${last ? "Dernière sauvegarde il y a plus d'une semaine." : "Il n'existe que sur ce téléphone."}</p>
      <div class="tip__actions"><button class="btn btn--primary btn--small" data-tip-go>Sauvegarder</button><button class="linkish" data-tip-later>Plus tard</button></div>
    </aside>`;
  }
  if (kind === "install") {
    return `<aside class="tip" data-tip="install" role="note">
      <p><strong>Hors ligne, même dans le métro.</strong> Ajoute l'appli à l'écran d'accueil : bouton Partager › « Sur l'écran d'accueil ».</p>
      <div class="tip__actions"><button class="linkish" data-tip-later>Compris</button></div>
    </aside>`;
  }
  return "";
}

export function bindTip(root) {
  const tip = root.querySelector(".tip");
  if (!tip) return;
  const kind = tip.dataset.tip;
  tip.addEventListener("click", async (e) => {
    if (e.target.closest("[data-tip-go]")) { await exportBackup(); tip.remove(); }
    else if (e.target.closest("[data-tip-later]")) { snooze(kind, kind === "backup" ? 7 : 3650); tip.remove(); }
  });
}
