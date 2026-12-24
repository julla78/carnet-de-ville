/* ==========================================================================
   Sélection du guide des visiteurs :
   une seule liste pour les amis. L'étoile « ☆ Ajouter au guide des visiteurs » d'une
   fiche et les cases du guide (rubrique « Guide des visiteurs ») écrivent au même endroit.
   L'ancienne « sélection à partager » (carnet.friends) y est reprise une fois.
   ========================================================================== */
import { carnet, save } from "./store.js";

const KEY = "visit-guide";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export const SEL = new Set(load());
export const saveSel = () => { try { localStorage.setItem(KEY, JSON.stringify([...SEL])); } catch { /* stockage plein ou privé */ } };
export const replaceSel = (ids) => { SEL.clear(); ids.forEach((x) => SEL.add(x)); saveSel(); };

/** Reprend l'ancienne sélection amis (à appeler quand le carnet est chargé). */
export function migrateFriends() {
  if (!carnet.friends?.length) return;
  carnet.friends.forEach((id) => SEL.add(`p.${id}`));
  saveSel();
  carnet.friends = [];
  save();
}
export const inGuide = (placeId) => SEL.has(`p.${placeId}`);
export function toggleGuide(placeId) {
  const k = `p.${placeId}`;
  if (SEL.has(k)) SEL.delete(k); else SEL.add(k);
  saveSel();
  return SEL.has(k);
}
