/* Ma boussole (rubrique de « Prendre soin de moi ») : outils personnels.
   - Météo intérieure : une humeur le matin, le midi et le soir (5 temps, de
     l'orage au grand soleil), ce qui a compté (facultatif) et une note courte. Pas de score,
     pas de moyenne : seulement une vue des derniers jours.
   - Tableau de rêves (méthode WOOP) : une image, un souhait, l'obstacle,
     le plan « si… alors… ». Les images restent dans ce téléphone (IndexedDB,
     incluses dans la sauvegarde du carnet).
   - Pages du matin et rendez-vous créatifs : une case par matin, un rendez-vous
     par semaine.
   Tout est dans carnet.boussole (sanitizeBoussole dans store.js). */
import { carnet, save, photos } from "./store.js";
import { compress } from "./photos.js";
import { esc, toast } from "./util.js";

export const METEO = [
  [1, "⛈️", "Orage"],
  [2, "🌧️", "Pluie"],
  [3, "⛅", "Variable"],
  [4, "🌤️", "Belles éclaircies"],
  [5, "☀️", "Grand soleil"],
];
const MAX_BOARD = 12;

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysBack = (n) => [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1) + i); return d; });
const B = () => {
  const b = (carnet.boussole ||= {});
  b.h ||= {}; b.b ||= []; b.pm ||= []; b.ad ||= {};
  b.ad.done ||= [];
  return b;
};
const prune = (b) => {
  const lim = new Date(); lim.setDate(lim.getDate() - 120);
  const min = dayKey(lim);
  for (const k of Object.keys(b.h)) if (k < min) delete b.h[k];
  b.pm = b.pm.filter((k) => k >= min).sort();
  b.ad.done = b.ad.done.slice(-30);
};
const frDay = (k) => { const [y, m, d] = k.split("-").map(Number); return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(y, m - 1, d)); };
/** Le temps le plus fréquent de la journée (à égalité : celui du soir, sinon le dernier noté). */
const dominant = (x) => {
  if (!x) return 0;
  const v = ["a", "b", "c"].map((k) => x[k]).filter(Boolean);
  if (!v.length) return 0;
  const n = {}; v.forEach((m) => { n[m] = (n[m] || 0) + 1; });
  const max = Math.max(...Object.values(n)), top = v.filter((m) => n[m] === max);
  return x.c && top.includes(x.c) ? x.c : top[top.length - 1];
};
const sky = (m) => METEO.find(([v]) => v === m);

/* ---------- Météo intérieure : matin, midi, soir ---------- */
export const MOMENTS = [["a", "🌅", "Ce matin"], ["b", "☀️", "Ce midi"], ["c", "🌙", "Ce soir"]];
const nowMoment = () => { const h = new Date().getHours(); return h < 11 ? "a" : h < 17 ? "b" : "c"; };
const trio = (x) => MOMENTS.map(([k]) => { const s = x && sky(x[k]); return `<span aria-label="${s ? s[2] : "pas noté"}">${s ? s[1] : "·"}</span>`; }).join("");

export function renderHumeur() {
  const b = B(), today = dayKey(new Date());
  const h = b.h[today] || {}, cur = nowMoment();
  const reps = carnet.reperes?.d || {};
  const week = daysBack(7), month = daysBack(35);
  const wd = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
  return `
  <section class="bous" id="bous-humeur" aria-labelledby="bh-t">
    <h4 class="gtips__title" id="bh-t">Ma météo d'aujourd'hui</h4>
    <p class="bous__legend">${METEO.map(([, e, l]) => `${e} ${l.toLowerCase()}`).join(" · ")}</p>
    ${MOMENTS.map(([k, ic, label]) => `
      <div class="bous__moment${k === cur ? " is-now" : ""}">
        <span class="bous__mlabel">${ic} ${label}</span>
        <div class="bous__sky" role="radiogroup" aria-label="Mon humeur : ${label.toLowerCase()}">
          ${METEO.map(([v, e, l]) => `<button class="bous__skybtn" role="radio" aria-checked="${h[k] === v}" aria-label="${l}" title="${l}" data-mood="${v}" data-moment="${k}"><span aria-hidden="true">${e}</span></button>`).join("")}
        </div>
      </div>`).join("")}
    <label class="bous__label" for="bous-note">Un mot sur la journée <small>(facultatif)</small></label>
    <textarea id="bous-note" class="bous__note" data-mnote rows="3" maxlength="1000" placeholder="Ce qui a compté aujourd'hui, avec mes mots. Ex. : super cours de danse, un peu fatiguée le soir">${esc(h.n || "")}</textarea>
    <p class="bous__saved" id="bous-saved" aria-live="polite">${h.n ? "Enregistré sur ce téléphone ✓" : ""}</p>

    <h4 class="gtips__title">Ma semaine</h4>
    <table class="bous__grid">
      <thead><tr><th></th>${week.map((d) => `<th scope="col" class="${dayKey(d) === today ? "is-today" : ""}">${wd.format(d).replace(".", "")}</th>`).join("")}</tr></thead>
      <tbody>${MOMENTS.map(([m, ic, label]) => `<tr><th scope="row" aria-label="${label}">${ic}</th>${week.map((d) => { const k = dayKey(d), s = sky(b.h[k]?.[m]); return `<td class="${k === today ? "is-today" : ""}" aria-label="${s ? s[2] : "pas noté"}">${s ? s[1] : ""}</td>`; }).join("")}</tr>`).join("")}</tbody>
    </table>
    ${(() => { const notes = week.map((d) => [d, b.h[dayKey(d)]?.n]).filter(([, n]) => n).reverse();
      return notes.length ? `<ul class="bous__notes" aria-label="Mes mots de la semaine">${notes.map(([d, n]) => `<li><span>${wd.format(d)}</span> ${esc(n)}</li>`).join("")}</ul>` : ""; })()}
    <p class="bous__hint">🌅 matin, ☀️ midi, 🌙 soir. Au fil des semaines, on voit ce qui va avec les beaux jours (des gens, dehors, une nuit complète…). Et pour le rythme : <a class="glink" href="#r-dormir">mes repères ›</a></p>

    <h4 class="gtips__title">Mes cinq dernières semaines</h4>
    <div class="bous__month" aria-label="Météo des 35 derniers jours">
      ${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<b class="bous__wd">${x}</b>`).join("")}
      ${'<span class="bous__cell is-blank"></span>'.repeat((month[0].getDay() + 6) % 7)}
      ${month.map((d) => { const m = dominant(b.h[dayKey(d)]), s = m && sky(m);
        return `<span class="bous__cell${m ? ` is-m${m}` : ""}" aria-label="${d.getDate()} : ${s ? s[2] : "pas noté"}">${d.getDate()}</span>`; }).join("")}
    </div>
    <p class="bous__legend">${METEO.slice().reverse().map(([v, e]) => `<i class="bous__sw is-m${v}"></i>${e}`).join(" ")}</p>
    <p class="bous__hint">Tout reste sur ce téléphone et part dans la sauvegarde du carnet. Ce n'est pas une note : un moment gris n'est pas un échec, c'est une information.</p>
  </section>`;
}

/* ---------- Tableau de rêves (WOOP) ---------- */
export function renderBoard() {
  const b = B();
  return `
  <section class="bous" id="bous-board" aria-label="Mes objectifs">
    <div class="bous__board">
      ${b.b.map((c, i) => `
        <article class="bous__card" data-card="${esc(c.id)}">
          <h4 class="bous__ctitle">Objectif ${i + 1}</h4>
          <label>✨ Mon souhait<textarea rows="2" maxlength="200" data-wf="w" placeholder="Ex. : jouer dans une pièce cette année">${esc(c.w || "")}</textarea></label>
          <label>🌈 Le meilleur résultat<textarea rows="2" maxlength="200" data-wf="o" placeholder="Ce que je ressentirai, ce qui changera">${esc(c.o || "")}</textarea></label>
          <label>🪨 Mon obstacle<textarea rows="2" maxlength="200" data-wf="ob" placeholder="Ce qui, en moi, peut m'arrêter">${esc(c.ob || "")}</textarea></label>
          <label>🧭 Mon plan si… alors…<textarea rows="2" maxlength="200" data-wf="p" placeholder="Si … , alors je …">${esc(c.p || "")}</textarea></label>
          <button class="bous__del" data-wdel="${esc(c.id)}">Retirer cet objectif</button>
        </article>`).join("")}
    </div>
    ${b.b.length < MAX_BOARD ? `<button class="btn bous__add" data-wnew>＋ Ajouter un objectif</button>` : `<p class="bous__hint">${MAX_BOARD} objectifs au maximum.</p>`}
    <p class="bous__hint">Enregistré sur ce téléphone, et dans la sauvegarde du carnet.</p>
  </section>`;
}

/** Charge les vignettes depuis IndexedDB après le rendu. */
export async function fillBoard(root) {
  for (const el of root.querySelectorAll("[data-img]")) {
    const id = el.dataset.img;
    if (!id) continue;
    const p = await photos.get(id).catch(() => null);
    if (p?.dataUrl) el.innerHTML = `<img src="${p.dataUrl}" alt="">`;
  }
}

/* ---------- Pages du matin et rendez-vous créatifs ---------- */
export function renderCreer() {
  const b = B(), today = dayKey(new Date()), ad = b.ad;
  const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return `
  <section class="bous" id="bous-creer" aria-labelledby="bc-t">
    <h4 class="gtips__title" id="bc-t">Mes pages du matin</h4>
    <p class="bous__date">${long}</p>
    <label class="reperes__check bous__pm"><input type="checkbox" data-pm ${b.pm.includes(today) ? "checked" : ""}> Fait</label>

    <h4 class="gtips__title">Mon prochain rendez-vous créatif</h4>
    <label class="bous__label">Le jour<input class="bous__in" type="date" data-ad="date" value="${esc(ad.date || "")}"></label>
    <label class="bous__label">Le lieu <small>(facultatif)</small><input class="bous__in" type="text" maxlength="120" data-ad="idea" value="${esc(ad.idea || "")}"></label>
  </section>`;
}

/* ---------- Événements (appelés par bindGuide) ---------- */
/** Le petit mot du jour : enregistré à chaque frappe (et à la sortie du champ). */
export function saveNote(t, root) {
  const b = B(), k = dayKey(new Date());
  const h = (b.h[k] ||= {});
  const v = t.value.trim().slice(0, 1000);
  if (v) h.n = v; else delete h.n;
  save();
  const ok = root.querySelector("#bous-saved");
  if (ok) ok.textContent = v ? "Enregistré sur ce téléphone ✓" : "";
}
function rerender(root, id, html) {
  const el = root.querySelector(`#${id}`);
  if (el) el.outerHTML = html;
}

export function onClick(e, root) {
  const t = e.target;
  const mood = t.closest("[data-mood]");
  if (mood) {
    const b = B(), k = dayKey(new Date());
    const v = Number(mood.dataset.mood), mo = mood.dataset.moment;
    if (!["a", "b", "c"].includes(mo)) return true;
    const h = (b.h[k] ||= {});
    if (h[mo] === v) delete h[mo]; else h[mo] = v;
    prune(b); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  if (t.closest("[data-wnew]")) {
    const b = B();
    if (b.b.length < MAX_BOARD) b.b.push({ id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    save();
    rerender(root, "bous-board", renderBoard());
    root.querySelector("#bous-board .bous__card:last-child textarea")?.focus();
    return true;
  }
  const del = t.closest("[data-wdel]");
  if (del) {
    const b = B();
    const c = b.b.find((x) => x.id === del.dataset.wdel);
    if (c?.ph) photos.delete(c.ph).catch(() => {});
    b.b = b.b.filter((x) => x !== c);
    save();
    rerender(root, "bous-board", renderBoard());
    fillBoard(root);
    return true;
  }
  return false;
}

export async function onChange(e, root) {
  const t = e.target;
  if (t.matches("[data-mnote]")) { saveNote(t, root); return true; }
  if (t.matches("[data-wf]")) {
    const c = B().b.find((x) => x.id === t.closest("[data-card]").dataset.card);
    if (c) { c[t.dataset.wf] = t.value.slice(0, 200); save(); }
    return true;
  }
  if (t.matches("[data-wadd]")) {
    const file = t.files?.[0];
    if (!file) return true;
    try {
      const dataUrl = await compress(file);
      const ph = "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await photos.put({ id: ph, placeId: "boussole", dataUrl, createdAt: new Date().toISOString() });
      const b = B();
      b.b.push({ id: "c" + ph.slice(1), ph });
      save();
      rerender(root, "bous-board", renderBoard());
      fillBoard(root);
    } catch { toast("Cette image n'a pas pu être lue."); }
    return true;
  }
  if (t.matches("[data-pm]")) {
    const b = B(), k = dayKey(new Date());
    b.pm = b.pm.filter((x) => x !== k);
    if (t.checked) b.pm.push(k);
    prune(b); save();
    rerender(root, "bous-creer", renderCreer());
    return true;
  }
  if (t.matches("[data-ad]")) {
    const ad = B().ad;
    const v = t.value.trim();
    if (v) ad[t.dataset.ad] = v.slice(0, 120); else delete ad[t.dataset.ad];
    save();
    return true;
  }
  return false;
}
