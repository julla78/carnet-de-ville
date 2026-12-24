/* ==========================================================================
   Onglet « Yoga » : la playlist à la une, des chaînes YouTube classées par
   type de pratique, et « Mes vidéos » (liens ajoutés, gardés sur l'appareil).
   Remplace l'ancien module « Humeurs & Sons ».
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc, safeUrl, toast, undoToast } from "./util.js";
import { renderPartbar } from "./partbar.js";

/** Reprend une seule fois les liens perso de l'ancien module Humeurs. */
function myVideos() {
  if (!carnet.myVideos) {
    const old = (carnet.moods || []).flatMap((m) => m.links || []);
    const known = new Set((ref.yoga?.groups || []).flatMap((g) => g.channels.map((c) => c.url)));
    carnet.myVideos = old.filter((l) => l.url && !known.has(l.url));
  }
  return carnet.myVideos;
}

const card = (c) => `
  <a class="yoga-card" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer">
    <span class="yoga-card__top"><span class="yoga-card__style">${esc(c.style)}</span><span class="yoga-card__lang">${esc(c.lang)}</span></span>
    <span class="yoga-card__name">${esc(c.name)}</span>${c.subs ? `
    <span class="yoga-card__subs">${esc(c.subs)} sur YouTube</span>` : ""}
    <span class="yoga-card__desc">${esc(c.desc)}</span>
  </a>`;

export function renderYoga() {
  const y = ref.yoga;
  if (!y) return `<h2 class="section-title">Yoga et sport à la maison</h2><p class="lede">Contenu indisponible.</p>`;
  const mine = myVideos();
  return `
    <h2 class="section-title">Yoga et sport à la maison</h2>
    ${renderPartbar(y.groups.map((g) => [`yoga-${g.id}`, g.title, g.color]), "Types de séances")}
    ${y.groups.map((g) => `
      <section class="yoga-group" id="yoga-${esc(g.id)}" style="--c:${esc(g.color)}" aria-labelledby="yoga-h-${esc(g.id)}">
        <header class="yoga-group__head${g.img ? " yoga-group__head--img" : ""}">
          ${g.img ? `<img class="yoga-group__img" src="${esc(g.img)}" alt=""${g.pos ? ` style="object-position:${esc(g.pos)}"` : ""} loading="lazy" decoding="async" width="960" height="540">` : ""}
          <h3 id="yoga-h-${esc(g.id)}" tabindex="-1">${esc(g.title)}</h3>
          <p>${esc(g.intro)}</p>
        </header>
        <div class="yoga-grid">${g.channels.map(card).join("")}</div>
      </section>`).join("")}
    <section class="panel">
      <h3>Mes vidéos</h3>
      <ul class="link-list">${mine.map((l, i) => `
        <li><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.title || l.url)}</a>
          <button class="btn btn--ghost btn--small" data-del-video="${i}" aria-label="Supprimer">×</button></li>`).join("") || `<li class="hint">Les vidéos que tu ajoutes restent sur ce téléphone.</li>`}
      </ul>
      <form class="form" data-form="video">
        <label>Lien YouTube <input type="url" name="url" required placeholder="https://"></label>
        <label>Titre (optionnel) <input type="text" name="title"></label>
        <button class="btn btn--primary btn--small" type="submit">Ajouter</button>
      </form>
    </section>`;
}

export function bindYoga(root, rerender) {
  root.querySelectorAll("[data-yoga-jump]").forEach((b) => b.onclick = () => {
    const t = root.querySelector(`#yoga-${b.dataset.yogaJump}`);
    if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); t.querySelector("h3")?.focus({ preventScroll: true }); }
  });
  const form = root.querySelector('[data-form="video"]');
  if (form) form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const url = safeUrl(fd.get("url"));
    if (!url) { toast("Lien invalide : il doit commencer par https://"); return; }
    myVideos().push({ title: fd.get("title").trim(), url });
    save(); toast("Vidéo ajoutée"); rerender();
  };
  root.querySelectorAll("[data-del-video]").forEach((b) => b.onclick = () => {
    const i = Number(b.dataset.delVideo), [gone] = myVideos().splice(i, 1);
    save(); rerender();
    undoToast("Vidéo supprimée", () => { myVideos().splice(i, 0, gone); save(); rerender(); });
  });
}
