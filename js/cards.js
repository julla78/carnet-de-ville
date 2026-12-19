/* ==========================================================================
   Cartes de la liste et feuille de détail d'une fiche.
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { GF, SHELTER, findPlace } from "./data.js";
import { isOpenNow, nyClock } from "./hours.js";
import { carnet, peek, entry, save, photos, isSafeImage, isFav, toggleFav, isWish, toggleWish, applyRating, PRE_FAV } from "./store.js";
import { addPhoto, removePhoto } from "./photos.js";
import { esc, bullets, safeUrl, mapsUrl, shareText, toast } from "./util.js";
import { openForm } from "./form.js";
import { flagSvg, flagStyle, country, shownCode, COUNTRIES } from "./flags.js";
import { miniMap } from "./map.js";
import { travel, travelLabel, directionsUrl, around } from "./trajet.js";
import { openPlan } from "./plan.js";
import { zoneAt, zoneWarning } from "./zones.js";
import { isFriendPick, toggleFriendPick } from "./envies.js";

/* ---------- Badges ---------- */
function gfBadge(p) {
  if (p.gf === "100") return `<span class="badge badge--gf100">100 % GF</span>`;
  if (p.gf === "options") return `<span class="badge badge--gfopt">Options GF sûres</span>`;
  if (p.gf === "confirmer" && p.category === "Restaurants & Cafés") return `<span class="badge">GF à confirmer</span>`;
  return "";
}

const servicesLine = (p) => (p.services?.length ? `<span class="badge badge--service">${esc(p.services.join(" · "))}</span>` : "");

function badges(p, mine) {
  return [
    servicesLine(p),
    gfBadge(p),
    p.price ? `<span class="badge">${esc(p.price)}</span>` : "",
    p.seasons?.length ? `<span class="badge">${esc(p.seasons.join(" · "))}</span>` : "",
    p.access ? `<span class="badge badge--access">⚠ Chemin à lire</span>` : "",
    p.toConfirm && !p.isMine ? `<span class="badge badge--confirm">Infos à reconfirmer</span>` : "",
    p.isMine ? `<span class="badge badge--mine">Ajoutée par moi</span>` : "",
    mine?.done ? `<span class="badge badge--done">✓ J'y suis allée</span>` : "",
    mine?.fav ? `<span class="badge badge--fav">♥ Favori</span>` : "",
    mine?.wish ? `<span class="badge badge--wish">♡ Envie</span>` : "",
  ].join("");
}

/** Bandeau cuisine : drapeau + type de cuisine, bien visible près du nom. */
export function cuisineLine(p, full = false) {
  if (!p.cuisine && !p.country) return "";
  // Dans la fiche : le nom des pays quand le drapeau en mêle plusieurs ou qu'aucune cuisine ne l'explique.
  const shown = shownCode(p.country);
  const c = full ? country(shown) : null;
  if (!p.cuisine && !c) return "";
  const names = c && (!p.cuisine || !Object.prototype.hasOwnProperty.call(COUNTRIES, shown)) ? `<span class="cuisine__pays">${esc(c.name)}</span>` : "";
  return `<span class="cuisine">${flagSvg(p.country)}${p.cuisine ? `<span>${esc(p.cuisine)}</span>` : ""}${names}</span>`;
}
const minutes = (p) => (Number.isFinite(Number(p.walk103)) && p.walk103 !== null && p.walk103 !== "" ? Math.round(Number(p.walk103)) : null);
const walk = (p) => minutes(p) != null ? ` · ≈ ${minutes(p)} min à pied de 103 St` : "";
const kickerOf = (p) => esc(p.placeType || p.category);

const stars = (v) => { const n = Math.max(0, Math.min(5, Math.round(Number(v) || 0))); return n ? `<span class="stars-inline" aria-label="${n} étoiles sur 5">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>` : ""; };

/* Vignettes : chargées après rendu, depuis IndexedDB. */
export async function hydrateThumbs(root) {
  for (const img of root.querySelectorAll("img[data-photo]")) {
    const ph = await photos.get(img.dataset.photo);
    if (ph && isSafeImage(ph.dataUrl)) img.src = ph.dataUrl; else img.remove();
  }
}

export function renderCards(list, note = null) {
  if (!list.length) return `<p class="empty">Aucune adresse ne correspond. Élargissez un filtre, New York fera le reste.</p>`;
  return `<ul class="cards">${list.map((p) => {
    const mine = peek(p.id);
    const thumb = mine?.photos?.[0];
    return `<li>
      <button class="card ${mine?.done ? "is-done" : ""} ${shownCode(p.country) ? "card--flag" : ""}" data-open="${esc(p.id)}" style="${flagStyle(p.country)}">
        ${thumb ? `<img class="card__thumb" alt="" data-photo="${esc(thumb)}">` : ""}
        <span class="card__body">
          <span class="kicker">${kickerOf(p)}</span>
          <h3 class="card__title">${esc(p.name)}</h3>
          ${cuisineLine(p)}
          <span class="card__meta">${esc(hoodLabel(p))}${walk(p) || (travel(p) ? ` · ${esc(travelLabel(travel(p)))}` : "")} ${stars(mine?.rating)}</span>
          ${p.desc || p.about ? `<p class="card__about">${esc(p.desc || p.about)}</p>` : ""}
          <span class="badges">${note ? note(p) : ""}${badges(p, mine)}</span>
        </span>
      </button>
    </li>`;
  }).join("")}</ul>`;
}

/* ---------- Dates et horaires ---------- */
/** Date du jour (heure locale du téléphone) au format AAAA-MM-JJ. */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** « 2026-12-10 » -> « 10 déc. 2026 » (sans passer par UTC). */
export function frenchDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}
function openLine(p) {
  const o = isOpenNow(p);
  return o == null ? "" : `<br><span class="hint">${o ? "Ouvert" : "Fermé"} en ce moment : il est ${nyClock()} à New York</span>`;
}

/* Liens directs vers les expositions du moment (champ expos des musées). */
function exposBlock(p) {
  const links = (Array.isArray(p.expos) ? p.expos : []).map((l) => ({ label: l.label, url: safeUrl(l.url) })).filter((l) => l.url);
  if (!links.length) return "";
  return `<div class="expos"><div class="expos__t">🖼 Expositions en cours</div>${links.map((l) =>
    `<a class="expos__a" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label || "Voir ce qui est exposé en ce moment")} ↗</a>`).join("")}</div>`;
}

/* ---------- Feuille de détail ---------- */
const sheet = () => document.getElementById("sheet");

function fact(label, value, extra = "") {
  return value ? `<div class="fact ${extra}"><div class="fact__label">${esc(label)}</div>${value}</div>` : "";
}

export async function openDetail(id, onChange) {
  const p = findPlace(id);
  if (!p) return;
  // v2.60.1 : même fiche redessinée (note, envie, passage…) = on reste au même endroit de la fiche.
  const prev = sheet().open && sheet().dataset.place === p.id && sheet().querySelector('[data-act="wish"]') ? sheet().querySelector(".sheet__inner")?.scrollTop || 0 : 0;
  sheet().dataset.place = p.id;
  const mine = entry(p.id);
  const url = safeUrl(p.url);
  // Dans le classeur, pour les lieux « Sans objet », la colonne GF sert de description.
  const gfText = p.gf === "na" ? "" : [GF[p.gf] ? esc(GF[p.gf]) : "", p.gfNote ? bullets(p.gfNote) : ""].filter(Boolean).join(p.gfNote && p.gfNote.includes(";") ? "" : " : ");
  const brief = p.gf === "na" && p.gfNote && !/^sans objet/i.test(p.gfNote) ? esc(p.gfNote) : "";

  sheet().innerHTML = `
    <div class="sheet__inner ${shownCode(p.country) ? "sheet--flag" : ""}" style="${flagStyle(p.country)}">
      <button class="sheet__close" data-close aria-label="Fermer">×</button>
      <span class="kicker">${kickerOf(p)} · ${esc(hoodLabel(p))}</span>
      <h2 id="sheet-title">${esc(p.name)}</h2>
      <div class="hearts" role="group" aria-label="Mes cœurs">
        <button class="btn btn--small wish-btn" data-act="wish" aria-pressed="${isWish(p.id)}">${isWish(p.id) ? "♡ Dans mes envies" : "♡ Envie de tester"}</button>
        <button class="btn btn--small fav-btn" data-act="fav" aria-pressed="${isFav(p.id)}">${isFav(p.id) ? "♥ Dans mes favoris" : "♥ Favori"}</button>
      </div>
      ${cuisineLine(p, true)}
      ${p.desc || p.about ? `<p class="sheet__desc">${esc(p.desc || p.about)}</p>` : ""}
      <div class="badges">${badges(p, mine)}</div>
      ${p.access ? `<div class="access-warn" role="note"><div class="access-warn__t">⚠ Attention, zone à éviter : comment y aller</div>${bullets(p.access)}</div>` : ""}
      ${exposBlock(p)}
      ${p.pins?.length ? `<div class="minimap" id="minimap" role="img" aria-label="Carte : emplacement de ${esc(p.name)}"></div>` : ""}

      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-act="plan">📅 Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(p.pins?.length || p.address ? directionsUrl(p) : mapsUrl(p.mapsQuery || p.name))}" target="_blank" rel="noopener noreferrer">Itinéraire (Google Maps)</a>
        <button class="btn btn--ghost btn--small" data-act="share">Partager</button>
        <button class="btn btn--ghost btn--small" data-act="friend" aria-pressed="${isFriendPick(p.id) ? "true" : "false"}">${isFriendPick(p.id) ? "★ Dans la sélection amis" : "☆ Pour les amis de passage"}</button>
      </div>

      <section class="mine" aria-label="Mon carnet pour ce lieu">
        ${mine.done && !mine.visits.length ? `<p class="hint visit-legacy">✓ Déjà fait (sans date) · <button class="linklike" data-act="undone">Retirer</button></p>` : ""}
        <div class="visit">
          <button class="btn btn--primary btn--small" data-act="visit-open">✓ J'y suis allée</button>
          <form class="visit-form" hidden>
            <label>Quand <input type="date" name="date" value="${today()}" max="${today()}" required></label>
            <fieldset class="visit-stars"><legend>Ma note (facultatif) : 4 ou 5 étoiles, et le lieu passe en favori ♥</legend>
              <input type="hidden" name="stars" value="${mine.rating || 0}">
              <span class="stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star" data-vstar="${n}" aria-pressed="${n <= mine.rating}" aria-label="${n} étoile${n > 1 ? "s" : ""}">★</button>`).join("")}</span>
            </fieldset>
            <label>Un mot pour m'en souvenir (facultatif) <input type="text" name="note" maxlength="300" placeholder="Avec qui, ce que j'ai pris, l'ambiance…"></label>
            <div class="btn-row"><button type="submit" class="btn btn--primary btn--small">Enregistrer</button>
              <button type="button" class="btn btn--ghost btn--small" data-act="visit-cancel">Annuler</button></div>
          </form>
          ${mine.visits.length ? `<ul class="visits" aria-label="Mes passages">${[...mine.visits].map((v, i) => [v, i]).sort((a, b) => b[0].date.localeCompare(a[0].date)).map(([v, i]) => `
            <li><time datetime="${esc(v.date)}">${esc(frenchDate(v.date))}</time><span>${esc(v.note)}</span>
              <button class="btn btn--ghost btn--small link" data-del-visit="${i}" aria-label="Effacer ce passage du ${esc(frenchDate(v.date))}">×</button></li>`).join("")}</ul>` : ""}
        </div>
        <div class="stars" role="group" aria-label="Ma note">
          ${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-star="${n}" aria-pressed="${n <= mine.rating}" aria-label="${n} étoile${n > 1 ? "s" : ""}">★</button>`).join("")}
        </div>
        <label for="note" class="fact__label">Mon appréciation</label>
        <textarea id="note" placeholder="Ce que j'ai aimé, avec qui y retourner, le plat à recommander…">${esc(mine.note)}</textarea>
        <div class="photos" id="photos"></div>
        <label class="btn btn--ghost btn--small">
          + Ajouter une photo
          <input type="file" accept="image/*" data-act="photo" hidden>
        </label>
      </section>

      <div class="facts">
        ${fact("En bref", [p.desc ? esc(p.about) : "", brief].filter(Boolean).join("<br>"))}
        ${fact("Format et niveau", esc(p.format || ""))}
        ${Array.isArray(p.plan) && p.plan.length ? fact("Au programme", `<ul class="fact__list">${p.plan.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
        ${fact("Adresse", esc(p.address) + (minutes(p) != null ? `<br><span class="hint">≈ ${minutes(p)} min à pied de la station 103 St (ligne 6)</span>` : travel(p)?.estimated ? `<br><span class="hint">${esc(travelLabel(travel(p)))} : calcul approximatif, l'itinéraire exact est dans Google Maps</span>` : "")
          + (p.trip && !(minutes(p) != null && /^≈?\s*\d+ min à pied$/.test(p.trip)) ? `<div class="hint">Depuis 103 St : ${bullets(p.trip)}</div>` : ""), p.isEdited ? "fact--edited" : "")}
        ${fact("On y vient pour", esc((p.services || []).join(" · ")))}
        ${fact("Horaires", bullets(p.hours) + openLine(p))}
        ${fact("Par temps de pluie", esc(SHELTER[p.shelter] || ""))}
        ${fact("Réserver", bullets(p.booking))}
        ${fact("Quand c'est très fréquenté", bullets(p.crowd || ""))}
        ${fact("Budget", [esc(p.price), p.priceNote ? bullets(p.priceNote) : ""].filter(Boolean).join(p.priceNote?.includes(";") ? "" : " · "))}
        ${fact("Sans gluten", gfText)}
        ${fact("Occasions", esc((p.tags || []).filter((t) => t !== PRE_FAV).join(" · ")))}
        ${url ? fact("Site", `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url.replace(/^https?:\/\//, ""))}</a>`) : ""}
        ${fact("Vérification", bullets(p.verification))}
        ${fact("Point de vigilance", esc(p.auditNote), "fact--audit")}
        ${fact("Le soir dans le quartier", esc(placeZoneWarning(p)), "fact--audit")}
      </div>

      ${aroundBlock(p)}

      <div class="btn-row">
        <button class="btn btn--ghost btn--small" data-act="edit">${p.isMine ? "Modifier l'adresse" : "Corriger une info"}</button>
        ${p.isEdited ? `<button class="btn btn--ghost btn--small" data-act="reset">Revenir aux infos d'origine</button>` : ""}
        ${p.isMine ? `<button class="btn btn--danger btn--small" data-act="delete">Supprimer</button>` : ""}
      </div>
    </div>`;

  renderPhotos(p.id);
  bindDetail(p, mine, onChange);
  if (!sheet().open) sheet().showModal();
  if (prev) { const inner = sheet().querySelector(".sheet__inner"); if (inner) { inner.scrollTop = prev; requestAnimationFrame(() => { inner.scrollTop = prev; }); } }
  if (p.pins?.length) miniMap(document.getElementById("minimap"), p);
}

/** « À faire autour » : les autres fiches à moins de 10 min à pied (v2.24). */
function aroundBlock(p) {
  const list = around(p);
  if (!list.length) return "";
  return `<section class="around" aria-labelledby="around-title">
    <h3 id="around-title" class="strip__title">À faire autour · moins de 10 min à pied</h3>
    <div class="around__list">${list.map(({ q, m }) => `<button class="pick" data-near="${esc(q.id)}">
      <span class="kicker">${esc(q.cuisine || q.placeType || q.category)} · ${m <= 1 ? "juste à côté" : `${m} min à pied`}</span>
      <span class="pick__name">${esc(q.name)}</span>
      ${q.hours ? `<span class="hint">${esc(q.hours.length > 90 ? q.hours.slice(0, 88) + "…" : q.hours)}</span>` : ""}
    </button>`).join("")}</div>
  </section>`;
}

/** Avertissement si l'un des lieux de la fiche est dans une zone à éviter le soir. */
function placeZoneWarning(p) {
  for (const x of p.pins || []) {
    const z = zoneAt(x.lat, x.lng);
    if (z) return zoneWarning(z);
  }
  return "";
}

async function renderPhotos(placeId) {
  const box = document.getElementById("photos");
  const ids = entry(placeId).photos;
  const items = await Promise.all(ids.map((id) => photos.get(id)));
  box.innerHTML = items.filter((ph) => ph && isSafeImage(ph.dataUrl)).map((ph) => `
    <div class="photo"><img src="${esc(ph.dataUrl)}" alt="Photo souvenir"><button data-del-photo="${esc(ph.id)}" aria-label="Supprimer la photo">×</button></div>`).join("");
}

function bindDetail(p, mine, onChange) {
  const root = sheet();
  root.onclick = async (ev) => {
    const t = ev.target.closest("button, [data-close]");
    if (!t) { if (ev.target === root) root.close(); return; } // clic sur le fond
    if (t.hasAttribute("data-close")) return root.close();
    if (t.dataset.near) { root.querySelector(".sheet__inner")?.scrollTo(0, 0); return openDetail(t.dataset.near, onChange); }
    if (t.dataset.vstar) { // étoiles du formulaire « J'y suis allée » : rien n'est enregistré avant « Enregistrer »
      const f = t.closest("form"), cur = Number(f.stars.value), n = Number(t.dataset.vstar);
      f.stars.value = cur === n ? 0 : n;
      f.querySelectorAll("[data-vstar]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.vstar) <= Number(f.stars.value)));
      return;
    }
    if (t.dataset.star) {
      const n = Number(t.dataset.star);
      mine.rating = mine.rating === n ? 0 : n; // re-cliquer la même étoile efface la note
      const wasFav = mine.fav;
      applyRating(mine, mine.done || mine.visits.length > 0);
      save(); onChange();
      if (mine.fav && !wasFav) toast("4 étoiles ou plus : le lieu passe en favori ♥");
      return openDetail(p.id, onChange);
    }
    if (t.dataset.delVisit != null) {
      mine.visits.splice(Number(t.dataset.delVisit), 1);
      if (!mine.visits.length) mine.done = false; // v2.52 : « J'y suis allée » est le seul geste
      save(); onChange(); return openDetail(p.id, onChange);
    }
    if (t.dataset.delPhoto) {
      await removePhoto(p.id, t.dataset.delPhoto);
      onChange(); return renderPhotos(p.id);
    }
    switch (t.dataset.act) {
      case "visit-open": {
        const form = root.querySelector(".visit-form");
        form.hidden = false; t.hidden = true; form.querySelector('[name="note"]').focus();
        return;
      }
      case "visit-cancel": return openDetail(p.id, onChange);
      case "undone": mine.done = false; save(); onChange(); return openDetail(p.id, onChange);
      case "fav":
        toast(toggleFav(p.id) ? "Ajouté aux favoris : un cœur rouge sur toutes les cartes" : "Retiré des favoris");
        onChange(); return openDetail(p.id, onChange);
      case "wish":
        toast(toggleWish(p.id) ? "Ajouté à mes envies : un cœur bleu sur toutes les cartes" : "Retiré de mes envies");
        onChange(); return openDetail(p.id, onChange);
      case "friend":
        toggleFriendPick(p.id); toast(isFriendPick(p.id) ? "Ajouté à la sélection amis" : "Retiré de la sélection amis");
        return openDetail(p.id, onChange);
      case "plan": return openPlan({ id: p.id, name: p.name, address: p.address, hours: p.hours, details: [p.hours, p.booking].filter(Boolean).join(" · ") }, { back: () => openDetail(p.id, onChange) });
      case "share": return shareText({ title: p.name, text: [p.address, p.desc || p.about].filter(Boolean).join("\n"), url: safeUrl(p.url) || mapsUrl(p.mapsQuery || p.name) });
      case "edit": root.close(); return openForm(p, onChange);
      case "reset":
        mine.edits = {}; save(); onChange(); toast("Infos d'origine rétablies");
        return openDetail(p.id, onChange);
      case "delete":
        if (!confirm(`Supprimer « ${p.name} » de mon carnet ?`)) return;
        for (const ph of mine.photos) await photos.delete(ph);
        carnet.custom = carnet.custom.filter((c) => c.id !== p.id);
        delete carnet.places[p.id];
        save(); onChange(); root.close(); toast("Adresse supprimée");
    }
  };
  root.querySelector(".visit-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const date = String(fd.get("date") || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast("Choisissez une date"); return; }
    mine.visits.push({ date, note: String(fd.get("note") || "").trim().slice(0, 300) });
    mine.done = true;
    const r = Number(fd.get("stars") || 0);
    if (r >= 1 && r <= 5) mine.rating = r;
    applyRating(mine, true);
    save(); onChange();
    toast(mine.fav ? "Souvenir ajouté, et le lieu passe en favori ♥" : "Souvenir ajouté au carnet");
    openDetail(p.id, onChange);
  };
  root.querySelector("#note").oninput = (e) => { mine.note = e.target.value; save(); };
  root.querySelector('[data-act="photo"]').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { await addPhoto(p.id, file); toast("Photo ajoutée"); renderPhotos(p.id); onChange(); }
    catch { toast("Cette photo n'a pas pu être lue."); }
    e.target.value = "";
  };
}
