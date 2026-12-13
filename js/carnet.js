/* ==========================================================================
   Onglet « Mon Carnet » : bilan, adresses ajoutées, citations,
   sauvegarde / restauration JSON et espace local utilisé.
   ========================================================================== */
import { ref, findPlace, allPlaces } from "./data.js";
import { RUBRIQUES, FAMILIES } from "./rubriques.js";
import { favMap } from "./map.js";
import { carnet, save, replaceAll, photos, localStorageBytes, askPersistence, sanitizePhoto, lastBackup, markBackup } from "./store.js";
import { renderCards, frenchDate, openDetail } from "./cards.js";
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

    ${renderFavs()}

    ${renderSouvenirs()}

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
      <p class="hint">Votre carnet n'existe que sur ce téléphone. La sauvegarde en fait une copie que vous rangez où vous voulez (iCloud Drive conseillé). Sur iPhone : « Exporter », puis « Enregistrer dans Fichiers ». Pour restaurer : « Importer » et choisir ce fichier. Le mode d'emploi (bouton ? en haut) explique tout.</p>
      <p class="hint" id="last-backup">${backupLine()}</p>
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

/** « Mes souvenirs » : tous les passages notés (« J'y suis allée »), du plus récent au plus ancien, par mois. */
function renderSouvenirs() {
  const all = [];
  for (const [id, e] of Object.entries(carnet.places)) {
    const p = (e.visits || []).length ? findPlace(id) : null;
    if (p) for (const v of e.visits) all.push({ ...v, id, name: p.name, zone: p.zone });
  }
  all.sort((a, b) => b.date.localeCompare(a.date));
  const months = new Map();
  for (const v of all) {
    const [y, m] = v.date.split("-").map(Number);
    const key = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(v);
  }
  return `
    <section class="panel souvenirs" aria-labelledby="souvenirs-title">
      <h3 id="souvenirs-title">Mes souvenirs</h3>
      ${all.length ? [...months].map(([month, list]) => `
        <h4>${esc(month.charAt(0).toUpperCase() + month.slice(1))}</h4>
        ${list.map((v) => `<button class="souvenir" data-open="${esc(v.id)}"><strong>${esc(v.name)}</strong>
          <span class="hint">${esc(frenchDate(v.date))} · ${esc(v.zone || "")}${v.note ? ` · ${esc(v.note)}` : ""}</span></button>`).join("")}`).join("")
      : `<p class="hint">Sur la fiche d'un lieu, touchez « J'y suis allée » : la date et un petit mot s'ajoutent ici, pour garder une trace de votre année à New York.</p>`}
    </section>`;
}

function backupLine() {
  const d = lastBackup();
  return d ? `Dernière sauvegarde exportée depuis ce téléphone : ${esc(d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}.`
    : "Aucune sauvegarde exportée depuis ce téléphone pour l'instant.";
}

/* ---------- Ma carte des favoris (v2.22) ----------
   Un cœur par favori, coloré selon la famille de rubriques ; des pastilles
   pour n'afficher qu'une rubrique, comme les listes de Google Maps. */
const FAM_COLOR = { sortir: "#B3135F", decouvrir: "#0B6E4F", vivre: "#B4480A", soin: "#5A2A86", visite: "#0B5C8C" };
let favRub = "all";
function favItems() {
  const favs = allPlaces().filter((p) => carnet.places[p.id]?.fav === true);
  const rubs = RUBRIQUES.filter((r) => r.match);
  return favs.map((p) => {
    const mine = rubs.filter((r) => r.match(p));
    const first = mine[0];
    return { p, rubs: mine.map((r) => r.id), rub: first?.title || "", color: FAM_COLOR[first?.fam] || "#B3135F" };
  });
}
function renderFavs() {
  const items = favItems();
  const rubs = RUBRIQUES.filter((r) => items.some((x) => x.rubs.includes(r.id)));
  if (favRub !== "all" && !rubs.some((r) => r.id === favRub)) favRub = "all";
  const shown = favRub === "all" ? items : items.filter((x) => x.rubs.includes(favRub));
  return `
    <section class="panel favs" aria-labelledby="favs-title">
      <h3 id="favs-title">♥ Ma carte des favoris</h3>
      ${items.length ? `
        <div class="chips chips--wrap" role="group" aria-label="Rubrique">
          <button class="chip" data-fav-rub="all" aria-pressed="${favRub === "all"}">Toutes (${items.length})</button>
          ${rubs.map((r) => `<button class="chip" data-fav-rub="${esc(r.id)}" aria-pressed="${favRub === r.id}"><span class="fav-dot" style="background:${FAM_COLOR[r.fam]}"></span>${esc(r.title)} (${items.filter((x) => x.rubs.includes(r.id)).length})</button>`).join("")}
        </div>
        <div class="bigmap favs__map" id="favmap" role="img" aria-label="Carte de mes favoris"></div>
        <p class="hint">${FAMILIES.filter((f) => items.some((x) => x.color === FAM_COLOR[f.id])).map((f) => `<span class="fav-dot" style="background:${FAM_COLOR[f.id]}"></span>${esc(f.title)}`).join(" · ")}</p>
        <details><summary>La liste (${shown.length})</summary>${renderCards(shown.map((x) => x.p))}</details>`
      : `<p class="hint">Touchez « ♡ Ajouter aux favoris » sur une fiche : un cœur s'ajoute ici, sur la carte, et dans la « ♥ Carte des favoris » de sa rubrique.</p>`}
    </section>`;
}

export function bindCarnet(root, rerender) {
  const fm = root.querySelector("#favmap");
  if (fm) {
    const items = favItems();
    favMap(fm, favRub === "all" ? items : items.filter((x) => x.rubs.includes(favRub)), (id) => openDetail(id, rerender));
  }
  root.querySelectorAll("[data-fav-rub]").forEach((b) => b.onclick = () => { favRub = b.dataset.favRub; rerender(); });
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
export async function exportBackup() {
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
    try { await navigator.share({ files: [file], title: name }); backupDone(); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  backupDone();
  toast("Sauvegarde exportée");
}

function backupDone() {
  markBackup();
  const el = document.getElementById("last-backup");
  if (el) el.textContent = backupLine().replace(/&#39;/g, "'");
}

const MAX_BACKUP_BYTES = 200 * 1024 * 1024; // 200 Mo : bien au-delà d'un carnet normal

async function importBackup(file, rerender) {
  if (!file) return;
  if (file.size > MAX_BACKUP_BYTES) { toast("Ce fichier est trop volumineux pour être une sauvegarde I ♥ NY."); return; }
  let data;
  try {
    data = JSON.parse(await file.text());
    if (!data || data.app !== "i-love-ny" || typeof data.carnet !== "object" || !data.carnet) throw new Error("format");
  } catch {
    toast("Ce fichier n'est pas une sauvegarde I ♥ NY valide.");
    return;
  }
  const list = (Array.isArray(data.photos) ? data.photos : []).map(sanitizePhoto).filter(Boolean);
  const when = typeof data.exportedAt === "string" && !Number.isNaN(Date.parse(data.exportedAt))
    ? ` du ${new Date(data.exportedAt).toLocaleDateString("fr-FR")}` : "";
  if (!confirm(`Remplacer le carnet actuel par cette sauvegarde${when} ?\nCe qui n'y figure pas sera perdu.`)) return;
  try {
    replaceAll(data.carnet);
    await photos.clear();
    for (const p of list) await photos.put(p);
    toast("Sauvegarde restaurée");
    rerender();
  } catch {
    toast("La restauration a échoué : la mémoire du téléphone est peut-être pleine.", 5000);
  }
}

export { save };
