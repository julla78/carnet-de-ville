/* ==========================================================================
   Formulaire « + Ajouter une adresse » et correction locale d'une fiche.
   - Adresse ajoutée : stockée entière dans carnet.custom.
   - Fiche de référence : seules les différences sont stockées dans
     carnet.places[id].edits (la référence reste intacte).
   ========================================================================== */
import { ZONES, CATEGORIES, SEASONS, ref } from "./data.js";
import { carnet, entry, peek, save } from "./store.js";
import { addPhoto } from "./photos.js";
import { esc, toast } from "./util.js";

const dialog = () => document.getElementById("form-dialog");
const PRICES = ["🆓", "$", "$$", "$$$", "$$$$"];
const GF_CHOICES = [["na", "Sans objet"], ["100", "100 % GF"], ["options", "Options GF sûres"], ["confirmer", "À confirmer"], ["peu", "Peu d'options GF"]];

const options = (list, current) => list.map((v) => {
  const [value, label] = Array.isArray(v) ? v : [v, v];
  return `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
}).join("");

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
      ${!isNew && !place.isMine ? `<p class="hint">Vos corrections restent sur ce téléphone et priment sur les infos d'origine, sans les effacer.</p>` : ""}
      <form class="form" novalidate>
        <label>Nom <input type="text" name="name" required value="${esc(p.name)}"></label>
        <label>Quartier <select name="zone">${options(ZONES, p.zone)}</select></label>
        <label>Catégorie <select name="category">${options(CATEGORIES, p.category)}</select></label>
        <label>Budget <select name="price">${options(priceChoices(p.price), p.price || "")}</select></label>
        <label>Sans gluten <select name="gf">${options(GF_CHOICES, p.gf || "na")}</select></label>
        <label>Précisions sans gluten <input type="text" name="gfNote" value="${esc(p.gfNote)}"></label>
        <fieldset><legend>Saison</legend>
          <div class="inline-options">${SEASONS.map((s) => `
            <label><input type="checkbox" name="seasons" value="${s}" ${p.seasons?.includes(s) ? "checked" : ""}> ${s}</label>`).join("")}
          </div>
          <span class="hint">Aucune case cochée = toute l'année.</span>
        </fieldset>
        <label>Tags / occasions <input type="text" name="tags" value="${esc((p.tags || []).join(", "))}" placeholder="Brunch, Entre amies, Pluie…"></label>
        <label>Réservation <input type="text" name="booking" value="${esc(p.booking)}"></label>
        <label>Horaires / infos pratiques <input type="text" name="hours" value="${esc(p.hours)}"></label>
        <label>Adresse ou lien Google Maps <input type="text" name="address" value="${esc(p.address)}"></label>
        <label>Site web <input type="url" name="url" value="${esc(p.url)}" placeholder="https://"></label>
        ${isNew || place.isMine ? `
          <label>En quelques mots <textarea name="about">${esc(p.about)}</textarea></label>
          <label>Mon appréciation <textarea name="note">${esc(peek(p.id)?.note)}</textarea></label>
          <label>Photo (optionnelle) <input type="file" name="photo" accept="image/*"></label>` : ""}
        <div class="btn-row"><button class="btn btn--primary" type="submit">Enregistrer</button>
          <button class="btn btn--ghost" type="button" data-close>Annuler</button></div>
      </form>
    </div>`;

  const d = dialog();
  d.onclick = (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); };
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get("name").trim();
    if (!name) { toast("Le nom est obligatoire"); return; }
    const values = {
      name,
      zone: fd.get("zone"),
      category: fd.get("category"),
      price: fd.get("price"),
      gf: fd.get("gf"),
      gfNote: fd.get("gfNote").trim(),
      seasons: fd.getAll("seasons"),
      tags: fd.get("tags").split(",").map((t) => t.trim()).filter(Boolean),
      booking: fd.get("booking").trim(),
      hours: fd.get("hours").trim(),
      address: fd.get("address").trim(),
      url: fd.get("url").trim(),
    };
    // Les saisons sont aussi des tags (cohérent avec les données de référence).
    values.tags = [...values.tags.filter((t) => !SEASONS.includes(t)), ...values.seasons];
    // Un lien Google Maps collé tel quel sert directement de requête de carte.
    values.mapsQuery = /^https?:\/\//.test(values.address) ? values.name : `${values.name}, ${values.address}`;

    let id;
    if (isNew || place.isMine) {
      values.about = (fd.get("about") || "").trim();
      if (isNew) {
        id = "u" + Date.now().toString(36);
        carnet.custom.push({ id, ...values, createdAt: new Date().toISOString() });
      } else {
        id = place.id;
        Object.assign(carnet.custom.find((c) => c.id === id), values);
      }
      entry(id).note = (fd.get("note") || "").trim();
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
      entry(id).edits = edits;
    }
    save();
    d.close();
    toast(isNew ? "Adresse ajoutée à mon carnet" : "Modifications enregistrées");
    onChange(id);
  };
  d.showModal();
}
