/* ==========================================================================
   Compatibilité avec les iPhone restés sur iOS 15.0 à 15.3 (Safari 15).
   esbuild transforme la syntaxe récente, mais pas les fonctions manquantes :
   sans Object.hasOwn (iOS 15.4+), aucune fiche ne s'affichait (v2.31.1).
   Ce module est importé en premier par app.js.
   ========================================================================== */
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
if (!Object.hasOwn) Object.defineProperty(Object, "hasOwn", { value: (o, k) => has(Object(o), k), configurable: true, writable: true });
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, "at", { value(i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }, configurable: true, writable: true });
}
if (!String.prototype.at) {
  Object.defineProperty(String.prototype, "at", { value(i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }, configurable: true, writable: true });
}
if (typeof window !== "undefined" && !window.structuredClone) window.structuredClone = (v) => JSON.parse(JSON.stringify(v));

/* <dialog> (showModal, close) n'existe qu'à partir d'iOS 15.4 : sans lui, les
   fiches ne s'ouvraient pas. Repli minimal : attribut open + classe CSS
   .dialog--modal (voir styles.css), touche Échap, événement « close ». */
if (typeof window !== "undefined" && typeof window.HTMLDialogElement === "undefined") {
  const P = HTMLElement.prototype;
  const anyOpen = () => document.querySelector("dialog[open]");
  if (!("open" in P)) {
    Object.defineProperty(P, "open", { get() { return this.hasAttribute("open"); }, set(v) { if (v) this.setAttribute("open", ""); else this.removeAttribute("open"); }, configurable: true });
  }
  P.show = function () { this.setAttribute("open", ""); };
  P.showModal = function () { this.setAttribute("open", ""); this.classList.add("dialog--modal"); document.documentElement.classList.add("has-dialog"); };
  P.close = function (v) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open"); this.classList.remove("dialog--modal");
    if (v !== undefined) this.returnValue = v;
    if (!anyOpen()) document.documentElement.classList.remove("has-dialog");
    this.dispatchEvent(new Event("close"));
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const d = [...document.querySelectorAll("dialog[open]")].pop(); if (d) d.close(); } });
}
