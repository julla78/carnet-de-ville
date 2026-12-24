/* ==========================================================================
   Onglet « Mon Carnet » (v2.54, 5 sections) : ♡ Mes envies (cœurs bleus +
   événements notés), ♥ Mes favoris (cœurs rouges), Ce que j'ai vécu (souvenirs + passeport replié),
   Ce que j'ai ajouté (adresses, citations), Sauvegarde.
   ========================================================================== */
import { hoodLabel } from "./hoods.js";
import { ref, findPlace, allPlaces } from "./data.js";
import { carnet, save, replaceAll, photos, localStorageBytes, askPersistence, sanitizePhoto, lastBackup, markBackup } from "./store.js";
import { renderCards, frenchDate } from "./cards.js";
import { renderMyQuotes, bindMyQuotes } from "./quotes.js";
import { esc, toast, formatBytes } from "./util.js";
import { renderPassport } from "./envies.js";
import { renderEventWishes, bindEventWishes } from "./agenda.js";
import { renderPartbar } from "./partbar.js";
import { recosShown, setRecosShown } from "./recos.js";

const WARN_RATIO = 0.8;               // alerte douce à 80 % du quota
const LOCALSTORAGE_SOFT_LIMIT = 4.5e6; // Safari limite localStorage à ~5 Mo

export function renderCarnet() {
  // v2.52 : 4 sections, sans doublon.
  return `
    <h2 class="section-title">Mon Carnet</h2>
    <p class="lede">Tout ce qui est ici reste sur ce téléphone. Rien n'est envoyé ailleurs.</p>
    ${renderPartbar([["envies-c-title", "♡ Mes envies"], ["favs-c-title", "♥ Mes favoris"], ["souvenirs-title", "Ce que j'ai vécu"], ["ajouts-title", "Ce que j'ai ajouté"], ["masques-title", "Masqués"], ["backup-title", "Sauvegarde"]], "Parties du carnet")}

    <section class="panel carnet__sec carnet__sec--wish" aria-labelledby="envies-c-title">
      <h3 id="envies-c-title"><span class="heart-wish" aria-hidden="true">♡</span> Mes envies</h3>
      ${renderFavs("wish")}
      ${renderEventWishes()}
    </section>

    <section class="panel carnet__sec carnet__sec--fav" aria-labelledby="favs-c-title">
      <h3 id="favs-c-title"><span class="heart-fav" aria-hidden="true">♥</span> Mes favoris</h3>
      ${renderFavs("fav")}
    </section>

    <section class="panel carnet__sec souvenirs" aria-labelledby="souvenirs-title">
      <h3 id="souvenirs-title">Ce que j'ai vécu</h3>
      ${renderSouvenirs()}
      ${renderPassport()}
    </section>

    <section class="panel carnet__sec" aria-labelledby="ajouts-title">
      <h3 id="ajouts-title">Ce que j'ai ajouté</h3>
      <h4 class="carnet__sub">Mes adresses${carnet.custom.length ? ` (${carnet.custom.length})` : ""}</h4>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-action="add-place">+ Ajouter une adresse</button></div>
      ${carnet.custom.length ? renderCards(carnet.custom.map((p) => ({ ...p, isMine: true }))) : `<p class="hint">Les adresses que tu ajoutes apparaîtront ici et dans tous les onglets.</p>`}
      ${renderMyQuotes()}
    </section>

    <section class="panel carnet__sec" aria-labelledby="masques-title">
      <h3 id="masques-title">Masqués</h3>
      <label class="check"><input type="checkbox" data-recos-shown ${recosShown() ? "checked" : ""}> ★ Recos</label>
      ${renderBad()}
    </section>

    <section class="panel" aria-labelledby="backup-title">
      <h3 id="backup-title">Sauvegarde</h3>
      <p class="hint">Ton carnet n'existe que sur ce téléphone. La sauvegarde en fait une copie que tu ranges où tu veux (iCloud Drive conseillé). Sur iPhone : « Exporter », puis « Enregistrer dans Fichiers ». Pour restaurer : « Importer » et choisir ce fichier.</p>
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

/** v2.94 : les lieux déconseillés (masqués partout ailleurs) ; la fiche permet d'annuler. */
function renderBad() {
  const list = allPlaces({ withBad: true }).filter((p) => carnet.places[p.id]?.bad === true)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return `<h4 class="carnet__sub">👎 Déconseillés${list.length ? ` (${list.length})` : ""}</h4>
      ${list.length ? list.map((p) => `<button class="souvenir" data-open="${esc(p.id)}"><strong>${esc(p.name)}</strong><span class="hint">${esc([p.placeType || p.category, hoodLabel(p)].filter(Boolean).join(" · "))}</span></button>`).join("")
        : `<p class="hint">Aucun.</p>`}`;
}

/** « Mes souvenirs » : tous les passages notés (« J'y suis allée »), du plus récent au plus ancien, par mois. */
function renderSouvenirs() {
  const all = [];
  const undated = [];
  for (const [id, e] of Object.entries(carnet.places)) {
    const p = (e.visits || []).length || e.done ? findPlace(id) : null;
    if (!p) continue;
    if ((e.visits || []).length) for (const v of e.visits) all.push({ ...v, id, name: p.name, zone: hoodLabel(p) });
    else undated.push(p); // cochés « Déjà fait » avant v2.52
  }
  all.sort((a, b) => b.date.localeCompare(a.date));
  const months = new Map();
  for (const v of all) {
    const [y, m] = v.date.split("-").map(Number);
    const key = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(v);
  }
  const n = new Set([...all.map((v) => v.id), ...undated.map((p) => p.id)]).size;
  if (!n) return `<p class="hint">Sur la fiche d'un lieu, touche « J'y suis allée » : la date et un petit mot s'ajoutent ici, pour garder une trace de ton année à New York.</p>`;
  return `
      <p class="hint">${n} lieu${n > 1 ? "x" : ""} découvert${n > 1 ? "s" : ""}.</p>
      ${[...months].map(([month, list]) => `
        <h4>${esc(month.charAt(0).toUpperCase() + month.slice(1))}</h4>
        ${list.map((v) => `<button class="souvenir" data-open="${esc(v.id)}"><strong>${esc(v.name)}</strong>
          <span class="hint">${esc(frenchDate(v.date))} · ${esc((v.zone || "").replace(" (103 St)", ""))}${v.note ? ` · ${esc(v.note)}` : ""}</span></button>`).join("")}`).join("")}
      ${undated.length ? `<h4>Sans date</h4>${undated.map((p) => `<button class="souvenir" data-open="${esc(p.id)}"><strong>${esc(p.name)}</strong><span class="hint">${esc(hoodLabel(p) || "")}</span></button>`).join("")}` : ""}`;
}

function backupLine() {
  const d = lastBackup();
  return d ? `Dernière sauvegarde exportée depuis ce téléphone : ${esc(d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}.`
    : "Aucune sauvegarde exportée depuis ce téléphone pour l'instant.";
}

/* ---------- Mes favoris ----------
   v2.31 : plus de seconde carte ici.
   Deux boutons : la carte (onglet Carte, mode favoris) ou la liste (Chercher filtré sur les favoris) :
   on y garde tous les filtres (Quoi ? Où ? Quand ?…). */
function renderFavs(kind) {
  // v2.54 : envies = cœur bleu (« je veux tester ») ; favoris = cœur rouge (« j'y suis allée et j'ai adoré »).
  const wish = kind === "wish";
  const n = allPlaces().filter((p) => carnet.places[p.id]?.[wish ? "wish" : "fav"] === true).length;
  return `
    <div class="favs favs--${kind}">
      <h4 class="carnet__sub">${wish ? "Lieux à tester" : "Lieux adorés"}${n ? ` (${n})` : ""}</h4>
      ${n ? `<div class="favs__go">
          <button class="btn btn--primary" data-fav-go="map" data-fav-kind="${kind}">Voir sur la carte</button>
          <button class="btn" data-fav-go="list" data-fav-kind="${kind}">Voir la liste</button>
        </div>`
      : `<p class="hint">${wish ? "Touche « ♡ Envie de tester » sur une fiche : un cœur bleu apparaît ici et sur toutes les cartes."
        : "Après « J'y suis allée », une note de 4 ou 5 étoiles met le lieu ici, en cœur rouge. Tu peux aussi toucher « ♥ Favori » sur une fiche."}</p>`}
    </div>`;
}

export function bindCarnet(root, rerender) {
  bindMyQuotes(root, rerender);
  bindEventWishes(root, rerender);
  const rs = root.querySelector("[data-recos-shown]");
  if (rs) rs.onchange = () => { setRecosShown(rs.checked); toast(rs.checked ? "Recos affichées" : "Recos masquées partout"); };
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
  document.getElementById("meter-text").textContent = detail + (ratio > WARN_RATIO ? " · Pense à exporter une sauvegarde et à alléger quelques photos." : "");
  return ratio;
}

/** Vérification discrète au démarrage. */
export async function checkQuota() {
  const ratio = await updateMeter();
  if (ratio > WARN_RATIO) toast("La mémoire locale se remplit : pense à exporter une sauvegarde.", 5000);
}

/* ---------- Export / import ---------- */
export async function exportBackup() {
  askPersistence(); // geste de l'utilisatrice : bon moment pour redemander au navigateur de garder le carnet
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
