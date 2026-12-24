/* ==========================================================================
   Formulaire « + Ajouter une adresse » et correction locale d'une fiche.
   - Adresse ajoutée : stockée entière dans carnet.custom.
   - Fiche de référence : seules les différences sont stockées dans
     carnet.places[id].edits (la référence reste intacte).
   ========================================================================== */
import { ZONES, CATEGORIES, SEASONS, SHELTER, SERVICES, ref } from "./data.js";
import { carnet, entry, peek, save } from "./store.js";
import { addPhoto } from "./photos.js";
import { esc, toast } from "./util.js";

const dialog = () => document.getElementById("form-dialog");
const PRICES = ["🆓", "$", "$$", "$$$", "$$$$"];
const GF_CHOICES = [["na", "Sans objet"], ["100", "100 % GF"], ["options", "Options GF sûres"], ["confirmer", "À confirmer"], ["peu", "Peu d'options GF"]];

const OTHER = "__autre";

const options = (list, current) => list.map((v) => {
  const [value, label] = Array.isArray(v) ? v : [v, v];
  return `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
}).join("");

/**
 * Liste de choix + option « Autre… » avec champ libre (règle : toute saisie
 * propose « Autre »). Une valeur absente de la liste ouvre « Autre » pré-rempli.
 */
function selectOther(name, label, list, current) {
  const values = list.map((v) => (Array.isArray(v) ? v[0] : v));
  const isOther = Boolean(current) && !values.includes(current);
  return `<div class="field-other">
    <label>${esc(label)} <select name="${name}" data-other="${name}">${options(list, isOther ? "" : current)}
      <option value="${OTHER}" ${isOther ? "selected" : ""}>Autre…</option></select></label>
    <label class="field-other__free" ${isOther ? "" : "hidden"}>Précise <input type="text" name="${name}Other" maxlength="80" value="${esc(isOther ? current : "")}"></label>
  </div>`;
}

/** Valeur finale d'une liste « Autre » (le champ libre si « Autre… » est choisi). */
function readOther(fd, name) {
  const v = fd.get(name);
  return v === OTHER ? (fd.get(name + "Other") || "").trim() : v;
}

/** Valeurs distinctes présentes dans les fiches (cuisines, types de lieu…). */
const distinct = (key) => [...new Set(ref.places.map((p) => p[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));

/** Budgets proposés ; une valeur d'origine composée (« $–$$ ») reste sélectionnable. */
function priceChoices(current) {
  const list = ["", ...PRICES];
  if (current && !list.includes(current)) list.splice(1, 0, current);
  return list.map((v) => [v, v || "Non précisé"]);
}

/** place = null pour une création, sinon fiche (référence ou ajoutée). */
export function openForm(place, onChange) {
  const p = place || { seasons: [], tags: [] };
  const isNew = !place;
  dialog().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">×</button>
      <h2 id="form-title">${isNew ? "Ajouter une adresse" : place.isMine ? "Modifier l'adresse" : "Corriger une info"}</h2>
      ${!isNew && !place.isMine ? `<p class="hint">Tes corrections restent sur ce téléphone et priment sur les infos d'origine, sans les effacer.</p>` : ""}
      <form class="form" novalidate>
        <label>Nom <input type="text" name="name" required maxlength="120" value="${esc(p.name)}"></label>
        <label>Ce qu'on y trouve <textarea name="desc" maxlength="1200" placeholder="Plats, ambiance, ce qui vaut le détour…">${esc(p.desc)}</textarea></label>
        ${selectOther("zone", "Quartier", ZONES.map((z) => [z, z.replace(" (103 St)", "")]), p.zone)}
        ${selectOther("category", "Catégorie", CATEGORIES, p.category)}
        ${selectOther("placeType", "Type de lieu", [["", "Non précisé"], ...distinct("placeType")], p.placeType || "")}
        ${selectOther("cuisine", "Cuisine", [["", "Non précisée"], ...distinct("cuisine")], p.cuisine || "")}
        ${selectOther("price", "Budget", priceChoices(p.price), p.price || "")}
        ${selectOther("shelter", "Par temps de pluie", [["", "Non précisé"], ...Object.entries(SHELTER)], p.shelter || "")}
        ${selectOther("gf", "Sans gluten", GF_CHOICES, p.gf || "na")}
        <label>Précisions sans gluten <input type="text" name="gfNote" maxlength="300" value="${esc(p.gfNote)}"></label>
        <fieldset><legend>Saison</legend>
          <div class="inline-options">${SEASONS.map((s) => `
            <label><input type="checkbox" name="seasons" value="${esc(s)}" ${p.seasons?.includes(s) ? "checked" : ""}> ${esc(s)}</label>`).join("")}
          </div>
          <label>Autre période <input type="text" name="seasonOther" maxlength="60" value="${esc((p.seasons || []).filter((x) => !SEASONS.includes(x)).join(", "))}" placeholder="Fêtes de fin d'année, Fashion Week…"></label>
          <span class="hint">Aucune case cochée = toute l'année.</span>
        </fieldset>
        <fieldset><legend>On y vient pour</legend>
          <div class="inline-options">${SERVICES.map((s) => `
            <label><input type="checkbox" name="services" value="${esc(s)}" ${p.services?.includes(s) ? "checked" : ""}> ${esc(s)}</label>`).join("")}
          </div>
          <label>Autre <input type="text" name="serviceOther" maxlength="60" value="${esc((p.services || []).filter((x) => !SERVICES.includes(x)).join(", "))}" placeholder="Goûter, Apéro, Petit-déjeuner…"></label>
        </fieldset>
        <label>Tags / occasions <input type="text" name="tags" maxlength="300" value="${esc((p.tags || []).filter((t) => !(p.seasons || []).includes(t)).join(", "))}" placeholder="Brunch, Entre amies, Pluie…"></label>
        <label>Réservation <input type="text" name="booking" maxlength="300" value="${esc(p.booking)}"></label>
        <label>Horaires / infos pratiques <input type="text" name="hours" maxlength="300" value="${esc(p.hours)}"></label>
        <label>Format et niveau (cours) <input type="text" name="format" maxlength="500" value="${esc(p.format)}" placeholder="Cours d'essai, à la séance, session de 6 semaines…"></label>
        <label>Trajet (métro ou à pied) <input type="text" name="trip" maxlength="300" value="${esc(p.trip)}" placeholder="Ligne 6 jusqu'à…, puis 10 min à pied"></label>
        <label>Adresse ou lien Google Maps <input type="text" name="address" maxlength="400" value="${esc(p.address)}"></label>
        <label>Site web <input type="url" name="url" maxlength="500" value="${esc(p.url)}" placeholder="https://"></label>
        <label>En bref <textarea name="about" maxlength="1200">${esc(p.about)}</textarea></label>
        <label>Mon appréciation <textarea name="note" maxlength="4000">${esc(isNew ? "" : peek(p.id)?.note)}</textarea></label>
        ${isNew || place.isMine ? `
          <label>Photo (optionnelle) <input type="file" name="photo" accept="image/*"></label>` : ""}
        <div class="btn-row"><button class="btn btn--primary" type="submit">Enregistrer</button>
          <button class="btn btn--ghost" type="button" data-close>Annuler</button></div>
      </form>
    </div>`;

  const d = dialog();
  d.onclick = (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); };
  // « Autre… » : affiche le champ libre correspondant.
  d.querySelectorAll("select[data-other]").forEach((sel) => sel.onchange = () => {
    const free = sel.closest(".field-other").querySelector(".field-other__free");
    free.hidden = sel.value !== OTHER;
    if (!free.hidden) free.querySelector("input").focus();
  });
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get("name").trim();
    if (!name) { toast("Le nom est obligatoire"); return; }
    const extraSeasons = (fd.get("seasonOther") || "").split(",").map((t) => t.trim()).filter(Boolean);
    const cuisine = readOther(fd, "cuisine");
    const values = {
      name,
      desc: (fd.get("desc") || "").trim(),
      zone: readOther(fd, "zone"),
      category: readOther(fd, "category"),
      placeType: readOther(fd, "placeType"),
      cuisine,
      // Drapeau : celui d'une cuisine connue, sinon aucun.
      country: cuisine === (p.cuisine || "") ? (p.country || "") : (ref.places.find((r) => r.cuisine === cuisine && r.country)?.country || ""),
      price: readOther(fd, "price"),
      shelter: readOther(fd, "shelter"),
      gf: readOther(fd, "gf"),
      gfNote: fd.get("gfNote").trim(),
      seasons: [...fd.getAll("seasons"), ...extraSeasons],
      services: [...fd.getAll("services"), ...(fd.get("serviceOther") || "").split(",").map((t) => t.trim()).filter(Boolean)],
      tags: fd.get("tags").split(",").map((t) => t.trim()).filter(Boolean),
      booking: fd.get("booking").trim(),
      hours: fd.get("hours").trim(),
      format: (fd.get("format") || "").trim(),
      trip: (fd.get("trip") || "").trim(),
      address: fd.get("address").trim(),
      url: fd.get("url").trim(),
      about: (fd.get("about") || "").trim(),
    };
    // Les saisons sont aussi des tags (cohérent avec les données de référence).
    values.tags = [...values.tags.filter((t) => !values.seasons.includes(t)), ...values.seasons];
    // Un lien Google Maps collé tel quel sert directement de requête de carte.
    values.mapsQuery = /^https?:\/\//.test(values.address) ? values.name : `${values.name}, ${values.address}`;
    let id;
    if (isNew || place.isMine) {
      if (isNew) {
        id = "u" + Date.now().toString(36);
        carnet.custom.push({ id, ...values, createdAt: new Date().toISOString() });
      } else {
        id = place.id;
        Object.assign(carnet.custom.find((c) => c.id === id), values);
      }
      const file = fd.get("photo");
      if (file && file.size) { try { await addPhoto(id, file); } catch { toast("Photo illisible, adresse enregistrée sans photo"); } }
    } else {
      // Fiche de référence : on ne garde que ce qui diffère de l'original.
      id = place.id;
      const original = ref.places.find((r) => r.id === id);
      const edits = {};
      for (const [k, v] of Object.entries(values)) {
        if (k === "mapsQuery") continue;
        if (JSON.stringify(v) !== JSON.stringify(original[k] ?? (Array.isArray(v) ? [] : ""))) edits[k] = v;
      }
      if (!values.price) delete edits.price; // « Non précisé » ne remplace pas le budget d'origine
      if (!values.shelter) delete edits.shelter;
      entry(id).edits = edits;
    }
    entry(id).note = (fd.get("note") || "").trim();
    save();
    d.close();
    toast(isNew ? "Adresse ajoutée à mon carnet" : "Modifications enregistrées");
    onChange(id);
  };
  d.showModal();
}
