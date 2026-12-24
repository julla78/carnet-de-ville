/* Petits utilitaires partagés : échappement HTML, toast, copie, partage. */

/** Échappe une valeur pour l'insérer dans du HTML (toutes les données passent par ici). */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

/** N'accepte que les liens http(s) pour éviter tout lien « javascript: ». */
export function safeUrl(url) {
  try {
    const u = new URL(String(url).trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch { return ""; }
}

let toastTimer;
export function toast(message, ms = 2600) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), ms);
}

/* Bandeau « … · Annuler » après une suppression : quelques secondes pour revenir
   en arrière. Posé dans la fenêtre ouverte s'il y en a une (le reste de la page est alors inerte).
   onExpire : ce qui ne s'efface vraiment qu'à la fin (une photo, par exemple). */
let endUndo = null;
export function undoToast(message, undo, onExpire, ms = 6000) {
  endUndo?.(false); // un seul bandeau à la fois : le précédent devient définitif
  const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
  const el = document.createElement("div");
  el.className = "toast toast--undo is-visible";
  el.setAttribute("role", "status");
  const span = document.createElement("span");
  span.textContent = message;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "toast__undo";
  btn.textContent = "Annuler";
  el.append(span, btn);
  host.append(el);
  let done = false;
  const end = (undone) => {
    if (done) return;
    done = true; clearTimeout(timer); el.remove();
    if (endUndo === end) endUndo = null;
    try { undone ? undo() : onExpire?.(); } catch { /* rien à défaire */ }
  };
  btn.addEventListener("click", () => end(true));
  const timer = setTimeout(() => end(false), ms);
  endUndo = end;
}

export async function copyText(text, okMessage = "Copié") {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMessage);
  } catch {
    // Repli pour les contextes où l'API presse-papiers est refusée.
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta); ta.select();
    try { document.execCommand("copy"); toast(okMessage); } catch { toast("Copie impossible"); }
    ta.remove();
  }
}

/** Partage natif (feuille de partage iOS) avec repli sur la copie. */
export async function shareText({ title, text, url }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  await copyText([title, text, url].filter(Boolean).join("\n"), "Infos copiées, prêtes à coller");
}

export function mapsUrl(query) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
}

export function formatBytes(n) {
  if (!n) return "0 Ko";
  if (n > 1073741824) return (n / 1073741824).toFixed(1) + " Go";
  return n > 1048576 ? (n / 1048576).toFixed(1) + " Mo" : Math.round(n / 1024) + " Ko";
}

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** Plusieurs idées séparées par « ; » (hors parenthèses) : une puce par idée.
    Une seule idée : le texte tel quel. Tout passe par esc(). */
/** Typographie française : espace insécable avant « : ; ? ! » et dans « », pour qu'un signe ne parte jamais seul à la ligne. */
export const nbsp = (html) => html.replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export function bullets(value) {
  const s = String(value ?? "").trim();
  const parts = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === ";" && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  const items = parts.map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
  if (items.length < 2) return nbsp(esc(s));
  return `<ul class="bullets">${items.map((x) => `<li>${nbsp(esc(x.charAt(0).toUpperCase() + x.slice(1)))}</li>`).join("")}</ul>`;
}
