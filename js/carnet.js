/* ==========================================================================
   Onglet « Mon Carnet » : bilan, adresses ajoutées, citations,
   sauvegarde / restauration JSON et espace local utilisé.
   ========================================================================== */
import { ref } from "./data.js";
import { carnet, save, replaceAll, photos, localStorageBytes, askPersistence } from "./store.js";
import { renderCards } from "./cards.js";
import { renderMyQuotes, bindMyQuotes } from "./quotes.js";
import { esc, toast, formatBytes } from "./util.js";
import { renderPassport } from "./envies.js";
import { renderEventWishes, bindEventWishes } from "./agenda.js";

const WARN_RATIO = 0.8;               // alerte douce à 80 % du quota
const LOCALSTORAGE_SOFT_LIMIT = 4.5e6; // Safari limite localStorage à ~5 Mo

export function renderCarnet() {
  const entries = Object.values(carnet.places);
  const done = entries.filter((e) => e.done).length;
  const five = entries.filter((e) => e.rating === 5).length;
  const total = ref.places.length + carnet.custom.length;
  return `
    <h2 class="section-title">Mon Carnet</h2>
    <p class="lede">Tout ce qui est ici reste sur ce téléphone. Rien n'est envoyé ailleurs.</p>

    <section class="panel stats" aria-label="Bilan">
      <div><div class="stat__n">${done}</div><div class="stat__l">déjà faits sur ${total}</div></div>
      <div><div class="stat__n">${five}</div><div class="stat__l">coups de cœur ★★★★★</div></div>
      <div><div class="stat__n">${carnet.custom.length}</div><div class="stat__l">adresses ajoutées</div></div>
    </section>

    ${renderPassport()}

    ${renderEventWishes()}

    <section class="panel">
      <h3>Mes adresses</h3>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-action="add-place">+ Ajouter une adresse</button></div>
      ${carnet.custom.length ? renderCards(carnet.custom.map((p) => ({ ...p, isMine: true }))) : `<p class="hint">Les adresses que vous ajoutez apparaîtront ici et dans tous les onglets.</p>`}
    </section>

    ${renderMyQuotes()}

    <section class="panel" aria-labelledby="backup-title">
      <h3 id="backup-title">Sauvegarde</h3>
      <p class="hint">Une sauvegarde par mois suffit. Sur iPhone : « Exporter », puis « Enregistrer dans Fichiers » et choisir iCloud Drive. Pour restaurer, « Importer » et sélectionner ce fichier.</p>
      <div class="btn-row">
        <button class="btn btn--primary btn--small" data-action="export">Exporter ma sauvegarde (JSON)</button>
        <label class="btn btn--ghost btn--small">Importer une sauvegarde (JSON)
          <input type="file" accept="application/json,.json" data-action="import" hidden></label>
      </div>
      <p class="hint">${carnet.updatedAt ? `Dernière modification : ${new Date(carnet.updatedAt).toLocaleString("fr-FR")}` : "Aucune donnée personnelle pour l'instant."}</p>
      <div class="filter-group__label">Espace local utilisé</div>
      <div class="meter" id="meter"><span style="width:0%"></span></div>
      <p class="hint" id="meter-text">Calcul en cours…</p>
    </section>`;
}

export function bindCarnet(root, rerender) {
  bindMyQuotes(root, rerender);
  bindEventWishes(root, rerender);
  root.querySelector('[data-action="export"]').onclick = exportBackup;
  root.querySelector('[data-action="import"]').onchange = (e) => importBackup(e.target.files[0], rerender);
  updateMeter();
}

/* ---------- Espace de stockage ---------- */
export async function updateMeter() {
  const ls = localStorageBytes();
  const all = await photos.all().catch(() => []);
  const photoBytes = all.reduce((n, p) => n + p.dataUrl.length * 0.75, 0);
  let ratio = ls / LOCALSTORAGE_SOFT_LIMIT;
  let detail = `Carnet ${formatBytes(ls)} · ${all.length} photo(s) ${formatBytes(photoBytes)}`;
  if (navigator.storage?.estimate) {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    if (quota) { ratio = Math.max(ratio, usage / quota); detail += ` · ${formatBytes(usage)} utilisés sur ${formatBytes(quota)} disponibles`; }
  }
  const meter = document.getElementById("meter");
  if (!meter) return ratio;
  meter.firstElementChild.style.width = Math.min(100, Math.max(2, ratio * 100)).toFixed(0) + "%";
  meter.classList.toggle("is-high", ratio > WARN_RATIO);
  document.getElementById("meter-text").textContent = detail + (ratio > WARN_RATIO ? " · Pensez à exporter une sauvegarde et à alléger quelques photos." : "");
  return ratio;
}

/** Vérification discrète au démarrage. */
export async function checkQuota() {
  await askPersistence();
  const ratio = await updateMeter();
  if (ratio > WARN_RATIO) toast("La mémoire locale se remplit : pensez à exporter une sauvegarde.", 5000);
}

/* ---------- Export / import ---------- */
async function exportBackup() {
  const payload = {
    app: "i-love-ny",
    format: 1,
    exportedAt: new Date().toISOString(),
    carnet,
    photos: await photos.all(),
  };
  const name = `i-love-ny-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
  const file = new File([blob], name, { type: "application/json" });
  // Sur iPhone, la feuille de partage propose « Enregistrer dans Fichiers ».
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Sauvegarde exportée");
}

async function importBackup(file, rerender) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== "i-love-ny" || !data.carnet) throw new Error("format");
    if (!confirm("Remplacer le carnet actuel par cette sauvegarde ?")) return;
    replaceAll(data.carnet);
    await photos.clear();
    for (const p of data.photos || []) if (p?.id && String(p.dataUrl).startsWith("data:image/")) await photos.put(p);
    toast("Sauvegarde restaurée");
    rerender();
  } catch {
    toast("Ce fichier n'est pas une sauvegarde I ♥ NY valide.");
  }
}

export { save };
