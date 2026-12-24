/* Recos : les lieux et les rendez-vous
   recommandés, montrés à part (badge « ★ Reco » sur la fiche, choix « ★ Recos » en haut de Chercher et des rubriques). Ils remplacent les cœurs posés d'office : les cœurs
   ne sont plus que ceux de l'utilisatrice. Sélection triée avec tools/recos_candidats.py ; la
   modifier ici (ids rNNN des fiches, eNNN des événements). */
import { carnet, save } from "./store.js";
export const RECOS = new Set([
  // Sélection du 19 déc. 2026 (questionnaire « Choisir les recos »), 111 recos, plus QC Spa (r044).
  "r044", // + Hudson Clearwater
  "r922", "r091", "r215", "r982", "r986", "r1003", "r924", "r987",
  "r975", "r203", "r206", "r325", "r321", "r324", "r504", "r514", "r481", "r323",
  "r320", "r507", "r511", "r513", "r479", "r327", "r573", "r571", "r088", "r574",
  "r575", "r090", "r934", "r936", "r938", "r939", "r067", "r083", "r578", "r584",
  "r577", "r930", "r932", "r527", "r084", "r1004", "r570", "r411", "r946", "r960",
  "r951", "r952", "r412", "r406", "r957", "r958", "r956", "r954", "r126", "r125",
  "r966", "r993", "r148", "r994", "r146", "r147", "r150", "r347",
  "r901", "r1135", "r990", "r969", "r965", "r037", "r010", "r329", "r959",
  "r970", "r627", "r628", "r061", "r629", "r060", "r335", "r686", "r448", "r099",
  "r688", "r021", "r310", "r313", "r078", "r081", "r073", "r587", "r735", "r338",
  "r498", "r488", "r480", "e036", "e303", "e012", "e027", "e028", "e040", "e023",
  "e202"
]);
/* v2.87 : l'utilisatrice peut retirer une reco qu'elle ne veut plus,
   d'un geste sur la fiche ; c'est gardé dans son carnet (carnet.recosOff) et réversible. */
export const isRecoOff = (id) => (carnet.recosOff || []).includes(id);
/* v2.94 : un seul réglage dans Mon Carnet masque toutes les recos
   (badges et raccourci) ; rien n'est perdu, on peut les rafficher. */
export const recosShown = () => carnet.recosHidden !== true;
export function setRecosShown(on) {
  if (on) delete carnet.recosHidden; else carnet.recosHidden = true;
  save();
}
export const isReco = (x) => recosShown() && RECOS.has(x?.id) && !isRecoOff(x.id);
/** Le badge, identique partout (cartes, fiches, événements, agenda). */
export const RECO_LABEL = "★ Reco";
export const recoBadge = (x) => isReco(x) ? `<span class="badge badge--reco">${RECO_LABEL}</span>` : "";
export function setRecoOff(id, off) {
  const list = (carnet.recosOff || []).filter((x) => x !== id);
  carnet.recosOff = off ? [...list, id] : list;
  save();
}
/** Sur la fiche : le badge se retire d'un toucher (✕) ; une reco retirée peut revenir. */
export const recoToggle = (x) => !recosShown() || !RECOS.has(x?.id) ? ""
  : isRecoOff(x.id) ? `<button class="badge reco-back" data-reco="on">☆ Reco</button>`
  : `<button class="badge badge--reco reco-x" data-reco="off" aria-label="Retirer cette reco">${RECO_LABEL} <span aria-hidden="true">✕</span></button>`;
