/* ==========================================================================
   Bandeau glissant (v2.52, choix de Julie : « le même bandeau partout où une
   page a des parties »). Une rangée de pastilles qui défile au doigt :
   - en mode ancre (data-part) : toucher une pastille descend à la partie ;
   - en mode bascule, chaque page garde son propre attribut (ex. Balades :
     data-walk-f="aud") et ajoute seulement la classe .partbar__btn.
   Utilisé par : Ma séance, Balades, Agenda de l'année, Dix jours,
   Quartiers & balades, Mon Carnet.
   ========================================================================== */
import { esc } from "./util.js";

/** parts : [[id de la section, libellé, couleur facultative]] */
export function renderPartbar(parts, label) {
  return `<nav class="partbar" aria-label="${esc(label)}">${parts.map(([id, l, c]) =>
    `<button type="button" class="partbar__btn" data-part="${esc(id)}"${c ? ` style="--c:${esc(c)}"` : ""}>${esc(l)}</button>`).join("")}</nav>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-part]");
  if (!b) return;
  const t = document.getElementById(b.dataset.part);
  if (!t) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  const h = t.matches("h2,h3,h4") ? t : t.querySelector("h2,h3,h4");
  if (h) { if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
});
