/* ==========================================================================
   « Faire visiter New York » : rubriques pour les amis de passage, à part des
   rubriques de tous les jours. Guide des visiteurs (cases à cocher, js : vg*), quartiers, balades
   architecturales et saisons (data/visite.json, construit par les outils).
   ========================================================================== */
import { ref, findPlace } from "./data.js";
import { isBad, isFav, peek } from "./store.js";
import { isReco, recosShown } from "./recos.js";
import { esc, shareText } from "./util.js";
import { SEL as VG_SEL, saveSel as vgSave, replaceSel, migrateFriends } from "./guidesel.js";
import { renderPartbar } from "./partbar.js";
import { hoodsOf, BOROS } from "./hoods.js";
import { visitMap } from "./map.js";

const walk = (id) => (ref.walks || []).find((w) => w.id === id);
const event = (id) => (ref.events || []).find((e) => e.id === id);
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`);

/* Arrondissement d'une balade, déduit de son quartier (pour le filtre « Où ? » de Quartiers & balades). */
const BK = ["Brooklyn", "Dumbo", "Williamsburg", "Coney Island", "Ditmas", "Park Slope", "Bushwick", "Greenpoint"];
const boroughOf = (w) => (BK.some((b) => (w.area || "").includes(b)) ? "Brooklyn" : /Roosevelt|Governors|Staten/.test(w.area || "") ? "Îles" : /Bronx/.test(w.area || "") ? "Bronx" : /Queens|Astoria|Flushing/.test(w.area || "") ? "Queens" : "Manhattan");
const walkPick = (id) => {
  const w = walk(id);
  return w ? `<button class="pick" data-walk-open="${esc(w.id)}" data-vf-kind="balade" data-vf-borough="${esc(boroughOf(w))}" data-vf-dur="${w.duration > 60 ? "long" : "court"}"><span class="pick__name">${esc(w.title)}</span><span class="pick__meta"><span class="vtype vtype--balade">Balade</span> ${esc(durLabel(w.duration))} · ${esc(w.area)}${w.theme ? ` · ${esc(w.theme)}` : ""}</span></button>` : "";
};
const placePick = (id) => {
  const p = findPlace(id);
  return p && !isBad(p.id) ? `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta"><span class="vtype">${esc(p.placeType || p.category)}</span>${p.crowd ? " heures creuses indiquées" : ""}</span></button>` : "";
};
const eventPick = (id) => {
  const e = event(id);
  return e ? `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta"><span class="vtype vtype--event">Événement</span> ${esc(e.kind)}</span></button>` : "";
};
const picks = (it) => [...(it.walks || []).map(walkPick), ...(it.places || []).map(placePick), ...(it.events || []).map(eventPick)].join("");

/* ==========================================================================
   v2.65 : le guide des visiteurs, tout dans l'appli.
   Deux onglets, « Incontournables de NY » et « Balades tranquilles », des filtres (quoi, type,
   quartier, durée), une case sur chaque élément. La durée totale s'additionne. Les quartiers cochés s'allument sur la carte. « Partager » envoie
   un lien qui ouvre l'appli sur ce guide, cases déjà cochées (?g=…). Remplace guide.html
   et les formules 3/5/7/10 jours.
   ========================================================================== */
const DUR = { // minutes de visite (sans le trajet)
  r011: 30, r021: 45, r043: 60, r046: 90, r050: 120, r051: 180, r075: 240, r076: 60, r079: 240, r098: 300,
  r304: 60, r306: 60, r307: 60, r308: 60, r310: 150, r311: 60, r314: 45, r315: 120, r337: 45, r340: 60, r342: 45,
  r344: 75, r426: 210, r638: 75, r472: 120, r473: 150, r474: 180, r475: 90, r486: 60, r497: 60, r581: 120,
  r701: 240, r702: 120, r703: 75, r704: 20, r705: 40, r706: 60, r708: 45, r710: 30, r711: 45, r712: 75, r713: 45,
  r714: 60, r715: 45, r716: 30, r717: 75, r718: 15, r719: 60, r721: 90, r722: 75, r723: 90, r724: 40, r725: 20,
  r726: 60, r727: 30, r728: 45, r729: 60, r730: 45, r731: 75, r732: 120, r733: 150, r734: 60, r735: 120,
  r736: 30, r737: 90, r738: 120, r739: 240, r740: 45,
};
/* Hors du guide : mode d'emploi de Central Park, guichet TKTS ; les comédies musicales et le stade (remplacés par
   deux éléments génériques, les spectacles et les équipes changent) ; vitrines de Noël et Winter Village (saisonniers :
   le lien vers l'agenda les couvre). 19 déc. 2026. */
const SKIP = new Set(["r301", "r065", "r426", "r736", "r497"]);
const isMusical = (p) => p.placeType === "Comédie musicale";
const PTYPE = (p) => {
  const c = p.category, t = p.placeType || "";
  if (c === "Musées & Art") return "Culture";
  if (/Théâtre|Danse/.test(c)) return "Spectacles";
  if (/Restaurants|Courses/.test(c) || /Marché/.test(t)) return "Food";
  if (t === "Point de vue") return "Vues";
  if (/Parc|Plage|Pique|Central Park|Balade/.test(t) || c === "Balades & Plages") return "Nature";
  if (t === "Quartier & rue") return "Flânerie";
  if (/Monument|Lieu de culte|Université/.test(t)) return "Architecture";
  return "Culture";
};
const WTYPE = { Flânerie: "Flânerie", Architecture: "Architecture", Nature: "Nature", Plage: "Nature", Films: "Culture", Art: "Culture",
  Culture: "Culture", Universités: "Culture", Histoire: "Histoire", Femmes: "Histoire", Cuisine: "Food", Spectacles: "Spectacles",
  "NYC insolite": "Insolite", Saisons: "Flânerie" };
const PKIND = (p) => (p.category === "Monuments & Visites" ? "monument" : p.category === "Musées & Art" ? "musee" : "activite");
const KIND_L = { monument: "Monument", musee: "Musée", activite: "Activité", quartier: "Quartier", balade: "Balade" };
const NEEDS_BOOK = (b) => b && !/^(accès libre|entrée libre|pas de réservation|sans réservation|gratuit)/i.test(b.trim());

let VG_ITEMS = null;
function vgItems() {
  if (VG_ITEMS) return VG_ITEMS;
  const out = [];
  for (const p of ref.places) {
    if (!(p.tags || []).includes("Incontournable") || SKIP.has(p.id) || isMusical(p) || (p.tags || []).includes("Pour les amis")) continue;
    const pin = (p.pins || [])[0];
    out.push({ id: `p.${p.id}`, tab: "inc", kind: PKIND(p), type: PTYPE(p), dur: DUR[p.id] || (p.category === "Musées & Art" ? 150 : 60),
      name: p.name, hoods: hoodsOf(p), pin, book: NEEDS_BOOK(p.booking) ? p.booking : "", open: `data-open="${esc(p.id)}"` });
  }
  const tkts = findPlace("r065"), ts = findPlace("r708");
  out.push({ id: "g.musical", tab: "inc", kind: "activite", type: "Spectacles", dur: 165, name: "Voir une comédie musicale à Broadway",
    hoods: ts ? hoodsOf(ts) : [], pin: ts?.pins?.[0],
    book: "Billets sur le site officiel du théâtre (jamais chez les revendeurs dans la rue). Moins cher : les guichets TKTS le jour même, ou les loteries numériques des spectacles.",
    open: tkts ? `data-open="${esc(tkts.id)}"` : "" });
  out.push({ id: "g.match", tab: "inc", kind: "activite", type: "Spectacles", dur: 180, name: "Voir un match (baseball au printemps et en été, basket et hockey en hiver)",
    hoods: [], borough: "Selon le match",
    book: "Billets sur le site officiel de l'équipe ou de la ligue (MLB, NBA, NHL), quelques jours avant.",
    href: "#r-sport" });
  for (const q of ref.visite?.quartiers || []) {
    const hs = new Map();
    for (const w of q.walks || []) { const x = walk(w); if (x) hoodsOf(x, "walk").forEach((h) => hs.set(h[0], h)); }
    for (const id of q.places || []) { const x = findPlace(id); if (x) hoodsOf(x).forEach((h) => hs.set(h[0], h)); }
    const w0 = walk((q.walks || [])[0]); const p0 = findPlace((q.places || [])[0]);
    const pin = w0?.stops?.[0] || p0?.pins?.[0];
    out.push({ id: `q.${q.id}`, tab: "inc", kind: "quartier", type: "Flânerie", dur: 120, name: q.name,
      hoods: [...hs.values()].filter(([h]) => h), borough: q.borough, pin, q });
  }
  for (const w of ref.walks || []) {
    const pin = (w.stops || [])[0];
    out.push({ id: `w.${w.id}`, tab: w.audience === "decouverte" ? "inc" : "calme", kind: "balade", type: WTYPE[w.theme] || "Flânerie",
      dur: Number(w.duration) || 60, name: w.title, hoods: hoodsOf(w, "walk"), pin, day: w.safety?.level === "jour",
      open: `data-walk-open="${esc(w.id)}"` });
  }
  for (const it of out) if (!it.borough) it.borough = (it.hoods[0] || [])[1] || "Manhattan";
  VG_ITEMS = out;
  return out;
}
const vgById = () => Object.fromEntries(vgItems().map((x) => [x.id, x]));

const VG = { tab: "inc", kind: "all", type: "all", hood: "all", dur: "all", night: false, view: "pick", reco: false, fav: false, status: "all" };
// Lien partagé : index.html?g=p.r701,w.w21#r-dix-jours (remplace la sélection, ouvre le guide).
(() => {
  const u = new URL(location.href);
  const g = u.searchParams.get("g");
  if (g === null) return;
  replaceSel(g.split(",").filter(Boolean));
  VG.view = "guide";
  u.searchParams.delete("g");
  history.replaceState(null, "", u.pathname + u.search + u.hash);
})();

const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${String(r).padStart(2, "0")}` : ""}` : `${r} min`; };
/** Un lieu ajouté depuis sa fiche (☆) qui n'est pas dans le catalogue du guide. */
function extraItem(id) {
  const p = id.startsWith("p.") && findPlace(id.slice(2));
  if (!p) return null;
  const hoods = hoodsOf(p);
  return { id, tab: "inc", kind: PKIND(p), type: PTYPE(p), dur: DUR[p.id] || 60, name: p.name, hoods, pin: (p.pins || [])[0],
    book: NEEDS_BOOK(p.booking) ? p.booking : "", open: `data-open="${esc(p.id)}"`, borough: (hoods[0] || [])[1] || "Manhattan", extra: true };
}
const vgChosen = () => { migrateFriends(); const by = vgById(); return [...VG_SEL].map((id) => by[id] || extraItem(id)).filter(Boolean); };

function vgMatch(it) {
  if (it.tab !== VG.tab) return false;
  const pid = it.id.startsWith("p.") ? it.id.slice(2) : null;
  if (pid && isBad(pid)) return false; // déconseillé (v2.94)
  // v2.94 : raccourcis comme dans les rubriques ; ils ne concernent que les lieux (pas les quartiers ni les balades).
  const reco = VG.reco && recosShown();
  if ((reco || VG.fav || VG.status !== "all") && !pid) return false;
  if ((reco || VG.fav) && !((reco && isReco({ id: pid })) || (VG.fav && isFav(pid)))) return false;
  if (VG.status === "done" && !peek(pid)?.done) return false;
  if (VG.status === "todo" && peek(pid)?.done) return false;
  if (VG.kind !== "all" && it.kind !== VG.kind) return false;
  if (VG.type !== "all" && it.type !== VG.type) return false;
  if (VG.hood !== "all") {
    if (VG.hood.startsWith("b:") ? !(it.borough === VG.hood.slice(2) || it.hoods.some(([, b]) => b === VG.hood.slice(2))) : !it.hoods.some(([h]) => h === VG.hood.slice(2))) return false;
  }
  if (VG.dur === "court" && it.dur > 60) return false;
  if (VG.dur === "moyen" && (it.dur <= 60 || it.dur > 120)) return false;
  if (VG.dur === "long" && it.dur <= 120) return false;
  if (VG.night && it.day) return false;
  return true;
}
const chipRow = (key, label, opts) => `<div class="vf__row"><span class="vf__label">${label}</span><div class="chips chips--wrap">${opts.map(([val, l]) =>
  `<button class="chip" data-vg="${key}" data-val="${esc(val)}" aria-pressed="${String(VG[key]) === val}">${esc(l)}</button>`).join("")}</div></div>`;
function vgFilters() {
  const items = vgItems().filter((x) => x.tab === VG.tab);
  const types = [...new Set(items.map((x) => x.type))].sort((a, b) => a.localeCompare(b, "fr"));
  const boros = BOROS.filter((b) => items.some((x) => x.borough === b || x.hoods.some(([, bb]) => bb === b)));
  const hoodsBy = Object.fromEntries(boros.map((b) => [b, [...new Set(items.flatMap((x) => x.hoods.filter(([h, bb]) => h && bb === b).map(([h]) => h)))].sort((a, c) => a.localeCompare(c, "fr"))]));
  const sel = `<div class="vf__row"><span class="vf__label">Quartier</span><select class="vg-hood" data-vg-select aria-label="Quartier">
    <option value="all">Partout</option>${boros.map((b) => `<optgroup label="${esc(b)}"><option value="b:${esc(b)}"${VG.hood === `b:${b}` ? " selected" : ""}>Tout ${esc(b)}</option>${hoodsBy[b].map((h) =>
      `<option value="h:${esc(h)}"${VG.hood === `h:${h}` ? " selected" : ""}>${esc(h)}</option>`).join("")}</optgroup>`).join("")}</select></div>`;
  const q = (a, l, on, c = "") => `<button class="chip${c}" ${a} aria-pressed="${on}">${esc(l)}</button>`;
  return `${VG.tab !== "inc" ? "" : `<div class="row row--wrap quickrow" role="group" aria-label="Raccourcis">
    ${recosShown() ? q(`data-vg-q="reco"`, "★ Recos", VG.reco, " chip--home") : ""}${q(`data-vg-q="fav"`, "♥ Favoris", VG.fav, " chip--fav")}${q(`data-vg-s="done"`, "✓ J'y suis allée", VG.status === "done")}${q(`data-vg-s="todo"`, "Jamais testé", VG.status === "todo")}
  </div>`}
  <div class="vf">
    ${VG.tab === "inc" ? chipRow("kind", "Quoi ?", [["all", "Tout"], ["monument", "Monuments"], ["musee", "Musées"], ["activite", "Activités"], ["quartier", "Quartiers"], ["balade", "Balades"]]) : ""}
    ${chipRow("type", "Type", [["all", "Tous"], ...types.map((t) => [t, t])])}
    ${sel}
    ${chipRow("dur", "Durée", [["all", "Toutes"], ["court", "1 h ou moins"], ["moyen", "1 à 2 h"], ["long", "Plus de 2 h"]])}
    ${VG.tab === "calme" ? `<div class="vf__row"><span class="vf__label">Le soir</span><div class="chips"><button class="chip" data-vg-night aria-pressed="${VG.night}">Sûres aussi le soir</button></div></div>` : ""}
  </div>`;
}
function vgCard(it) {
  const on = VG_SEL.has(it.id);
  const where = it.hoods.map(([h]) => h).filter(Boolean).slice(0, 2).join(" · ") || it.borough;
  const more = it.q ? `<details class="visit-more"><summary>Ce qu'on y voit</summary><p>${esc(it.q.why)}</p><ul class="visit-see">${it.q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>${picks({ ...it.q, events: [] })}</details>` : "";
  return `<li class="vg-card${on ? " is-on" : ""}">
    <button class="vg-box" data-vg-toggle="${esc(it.id)}" aria-pressed="${on}" aria-label="${on ? "Retirer du guide" : "Ajouter au guide"} : ${esc(it.name)}">${on ? "✓" : ""}</button>
    <div class="vg-body">
      ${it.href ? `<a class="vg-name" href="${esc(it.href)}">${esc(it.name)}</a>` : it.open ? `<button class="vg-name" ${it.open}>${esc(it.name)}</button>` : `<span class="vg-name">${esc(it.name)}</span>`}
      <span class="vg-meta"><span class="vtype vtype--${it.kind === "balade" ? "balade" : it.kind === "quartier" ? "quartier" : "lieu"}">${KIND_L[it.kind]}</span> <span class="vtype">${esc(it.type)}</span> ${esc(where)}${it.day ? " · de jour" : ""}</span>
      ${more}
    </div>
    <span class="vg-dur">${hm(it.dur)}</span>
  </li>`;
}
function vgList() {
  const list = vgItems().filter(vgMatch);
  return `<p class="hint" aria-live="polite">${list.length} élément${list.length > 1 ? "s" : ""}</p><ul class="vg-list">${list.map(vgCard).join("")}</ul>`;
}
function vgBar() {
  const ch = vgChosen(); const m = ch.reduce((s, x) => s + x.dur, 0);
  return `<div class="vg-bar" role="status">
    <div><b>Guide des visiteurs : ${ch.length} choix</b><small>${ch.length ? `${hm(m)} de visite au total, sans les trajets` : "Coche ce qui te plaît"}</small></div>
    ${VG.view === "pick" ? `<button class="btn btn--primary btn--small" data-vg-view="guide"${ch.length ? "" : " disabled"}>Voir le guide ›</button>` : `<button class="btn btn--primary btn--small" data-vg-share${ch.length ? "" : " disabled"}>Partager ›</button>`}
  </div>`;
}
const METRO = `<div class="visit-card vg-metro"><h3 class="visit-card__title">🚇 Se déplacer</h3>
  <p>Le plan officiel du métro, et l'appli officielle de la MTA (sortie en mars 2026) pour calculer chaque trajet en temps réel, avec les retards et les travaux du week-end.</p>
  <div class="btn-row"><a class="btn btn--ghost btn--small" href="https://www.mta.info/maps/subway" target="_blank" rel="noopener noreferrer">Plan du métro</a>
  <a class="btn btn--ghost btn--small" href="https://map.mta.info/" target="_blank" rel="noopener noreferrer">Plan en direct</a>
  <a class="btn btn--ghost btn--small" href="https://apps.apple.com/us/app/id1297605670" target="_blank" rel="noopener noreferrer">Appli MTA (iPhone)</a>
  <a class="btn btn--ghost btn--small" href="https://www.mta.info/apps" target="_blank" rel="noopener noreferrer">Appli MTA (Android)</a></div>
  <p class="hint">On paie en touchant la borne OMNY avec sa carte bancaire ou son téléphone : au-delà de 12 trajets en 7 jours, les suivants sont gratuits.</p></div>`;
function vgGuide() {
  const ch = vgChosen();
  if (!ch.length) return `<p class="empty">Rien de coché pour l'instant. <button class="btn btn--ghost btn--small" data-vg-view="pick">Choisir</button></p>`;
  const byB = new Map();
  for (const it of ch) { const k = it.borough; if (!byB.has(k)) byB.set(k, []); byB.get(k).push(it); }
  const book = ch.filter((x) => x.book);
  return `
    ${[...byB].map(([b, list]) => `<h3 class="visit-borough">${esc(b)} · ${hm(list.reduce((s, x) => s + x.dur, 0))}</h3><ul class="vg-list">${list.map(vgCard).join("")}</ul>`).join("")}
    ${book.length ? `<div class="visit-card vg-book"><h3 class="visit-card__title">À réserver avant de partir</h3><ul>${book.map((x) => `<li><strong>${esc(x.name)}</strong> : ${esc(x.book)}</li>`).join("")}</ul></div>` : ""}
    ${METRO}
    <div class="btn-row"><button class="btn btn--ghost btn--small" data-vg-view="pick">‹ Ajouter d'autres choses</button><button class="btn btn--ghost btn--small" data-vg-clear>Tout décocher</button></div>`;
}
function vgMapData() {
  const ch = vgChosen();
  const lit = [...new Set(ch.flatMap((x) => x.hoods.map(([h]) => h)).filter(Boolean))];
  const pins = ch.filter((x) => x.pin).map((x) => ({ lat: x.pin.lat, lng: x.pin.lng, name: x.name }));
  return [lit, pins];
}
function vgDrawMap() {
  const el = document.getElementById("vg-map");
  if (!el) return;
  const [lit, pins] = vgMapData();
  visitMap(el, window.ILNY_DATA?.hoodshapes || {}, lit, pins);
  const n = document.getElementById("vg-map-n");
  if (n) n.textContent = lit.length ? `${lit.length} quartier${lit.length > 1 ? "s" : ""} couvert${lit.length > 1 ? "s" : ""} : ${lit.join(", ")}` : "Les quartiers s'allumeront ici dès que tu cocheras quelque chose.";
  if (n) n.textContent += " Touche la carte ou « Agrandir » pour la déplacer et zoomer.";
}
function vgBody() {
  return VG.view === "guide" ? vgGuide() : `<div class="seg vg-tabs" role="tablist">
      <button class="seg__btn" role="tab" data-vg-tab="inc" aria-pressed="${VG.tab === "inc"}">Incontournables de NY</button>
      <button class="seg__btn" role="tab" data-vg-tab="calme" aria-pressed="${VG.tab === "calme"}">Balades tranquilles</button></div>
    <p class="hint">${VG.tab === "inc" ? "Monuments, musées, activités, quartiers et balades pour une première fois à New York." : "Rues de quartier, belles maisons, cafés : le New York des habitants, peu de touristes."}</p>
    ${vgFilters()}<div id="vg-list">${vgList()}</div>`;
}
function vgRefresh(all = true) {
  const root = document.getElementById("vg-root");
  if (!root) return;
  if (all) document.getElementById("vg-body").innerHTML = vgBody();
  document.getElementById("vg-bar").innerHTML = vgBar();
  vgDrawMap();
}
function programme(v) {
  return `<div id="vg-root" class="vg">
    <div id="vg-map" class="vg-map" aria-label="Carte des quartiers couverts"></div>
    <p class="hint" id="vg-map-n"></p>
    <div id="vg-body">${vgBody()}</div>
    <div id="vg-bar" class="vg-bar-wrap">${vgBar()}</div>
  </div>
  <div class="visit-card vg-agenda"><h3 class="visit-card__title">Ce qui se passe pendant votre séjour</h3>
    <p>Festivals, parades, expositions temporaires, marchés de Noël : ils changent chaque année, donc ils ne sont pas dans le guide. L'agenda de l'appli, tenu à jour, les donne mois par mois.</p>
    <div class="btn-row"><a class="btn btn--primary btn--small" href="#agenda">Ouvrir l'agenda</a></div></div>
  ${forFriends()}`;
}
export function bindVisite() { if (document.getElementById("vg-root")) vgDrawMap(); }
document.addEventListener("click", (e) => {
  const t = e.target;
  const tog = t.closest("[data-vg-toggle]");
  if (tog) {
    const id = tog.dataset.vgToggle;
    if (VG_SEL.has(id)) VG_SEL.delete(id); else VG_SEL.add(id);
    vgSave();
    const on = VG_SEL.has(id);
    document.querySelectorAll(`[data-vg-toggle="${id}"]`).forEach((b) => {
      b.setAttribute("aria-pressed", on); b.textContent = on ? "✓" : ""; b.closest(".vg-card")?.classList.toggle("is-on", on);
    });
    vgRefresh(VG.view === "guide");
    return;
  }
  const f = t.closest("[data-vg]");
  if (f) { VG[f.dataset.vg] = f.dataset.val; vgRefresh(); return; }
  const tab = t.closest("[data-vg-tab]");
  if (tab) { Object.assign(VG, { tab: tab.dataset.vgTab, kind: "all", type: "all", hood: "all", dur: "all", night: false, reco: false, fav: false, status: "all" }); vgRefresh(); return; }
  if (t.closest("[data-vg-night]")) { VG.night = !VG.night; vgRefresh(); return; }
  const vq = t.closest("[data-vg-q]"); if (vq) { VG[vq.dataset.vgQ] = !VG[vq.dataset.vgQ]; vgRefresh(); return; }
  const vs = t.closest("[data-vg-s]"); if (vs) { VG.status = VG.status === vs.dataset.vgS ? "all" : vs.dataset.vgS; vgRefresh(); return; }
  const view = t.closest("[data-vg-view]");
  if (view) { VG.view = view.dataset.vgView; vgRefresh(); document.getElementById("vg-root")?.scrollIntoView({ block: "start" }); return; }
  if (t.closest("[data-vg-clear]")) { VG_SEL.clear(); vgSave(); vgRefresh(); return; }
  if (t.closest("[data-vg-share]")) {
    const u = new URL("index.html", location.href);
    u.searchParams.set("g", [...VG_SEL].join(","));
    u.hash = "r-dix-jours";
    const ch = vgChosen(); const m = ch.reduce((s, x) => s + x.dur, 0);
    shareText({ title: "Guide des visiteurs : New York", text: `${ch.length} choix, ${hm(m)} de visite au total (sans les trajets) :`, url: u.href });
  }
});
document.addEventListener("change", (e) => {
  const s = e.target.closest("[data-vg-select]");
  if (s) { VG.hood = s.value; vgRefresh(); }
});

/* v2.52 : ex-rubrique « À conseiller aux amis » + la sélection à partager (ex-raccourci de l'accueil). */
function forFriends() {
  const list = ref.places.filter((p) => (p.tags || []).includes("Pour les amis"));
  return `
    <h3 class="section-title visit-sub" id="part-amis">Bons plans pour eux</h3>
    <div class="visit-card">
      <p>Les bons plans qui ne te concernent pas (cartes jeunes des théâtres, avec une limite d'âge) et les tables où le sans gluten est impossible.</p>
      <div class="visit-list">${list.map((p) => placePick(p.id)).join("")}</div>
      <p>Pour ajouter un autre lieu à ton guide : sur sa fiche, « ☆ Ajouter au guide des visiteurs ».</p>
      <div class="btn-row"><a class="btn btn--ghost btn--small" href="#r-balades">Balades : Le vrai NY et Première fois à NY</a></div>
    </div>`;
}

/* v2.52 : chaque carte dit son type,
   et une barre de filtres Quoi / Où / Durée trie les quartiers et les balades. */
const VF = { kind: "all", borough: "all", dur: "all" };
function vfBar(v) {
  const boroughs = [...new Set(v.quartiers.map((q) => q.borough))];
  const row = (key, label, opts) => `<div class="vf__row"><span class="vf__label">${label}</span><div class="chips chips--wrap">${opts.map(([val, l]) =>
    `<button class="chip" data-vf="${key}" data-val="${esc(val)}" aria-pressed="${VF[key] === val}">${esc(l)}</button>`).join("")}</div></div>`;
  return `<div class="vf" aria-label="Filtrer les quartiers et les balades">
    ${row("kind", "Quoi ?", [["all", "Tout"], ["quartier", "Quartiers"], ["balade", "Balades"]])}
    ${row("borough", "Où ?", [["all", "Partout"], ...boroughs.map((b) => [b, b])])}
    ${row("dur", "Durée", [["all", "Toutes"], ["court", "1 h ou moins"], ["long", "2 h"]])}
    <p class="hint vf__count" aria-live="polite"></p>
  </div>`;
}
function applyVf(root) {
  let nq = 0, nb = 0;
  root.querySelectorAll("[data-vf-kind]").forEach((el) => {
    const k = el.dataset.vfKind;
    const ok = (VF.kind === "all" || VF.kind === k) && (VF.borough === "all" || el.dataset.vfBorough === VF.borough) &&
      (VF.dur === "all" || k !== "balade" || el.dataset.vfDur === VF.dur) && !(VF.dur !== "all" && k === "quartier");
    el.hidden = !ok;
    if (ok) (k === "quartier" ? nq++ : nb++);
  });
  root.querySelectorAll("[data-vf-head]").forEach((h) => { h.hidden = !root.querySelector(`[data-vf-kind="quartier"][data-vf-borough="${h.dataset.vfHead}"]:not([hidden])`); });
  const bh = root.querySelector("#balades-a-faire"); if (bh) bh.hidden = !nb;
  const c = root.querySelector(".vf__count"); if (c) c.textContent = `${nq} quartier${nq > 1 ? "s" : ""} · ${nb} balade${nb > 1 ? "s" : ""}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-vf]"); if (!b) return;
  VF[b.dataset.vf] = b.dataset.val;
  b.parentElement.querySelectorAll("[data-vf]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  applyVf(document.getElementById("main"));
});

function quartiers(v) {
  const src = (keys) => keys.map((k) => v.sources[k]).filter(Boolean)
    .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(", ");
  let last = "";
  return renderPartbar([["part-quartiers", "Quartiers"], ["balades-a-faire", "Balades à faire avec eux"]], "Parties de la page") + vfBar(v) + `<span id="part-quartiers"></span>` + v.quartiers.map((q) => {
    const head = q.borough !== last ? `<h3 class="visit-borough" data-vf-head="${esc(q.borough)}">${esc(q.borough)}</h3>` : "";
    last = q.borough;
    return `${head}
    <article class="visit-card" data-vf-kind="quartier" data-vf-borough="${esc(q.borough)}">
      <span class="kicker"><span class="vtype vtype--quartier">Quartier</span> ${esc(q.borough)}</span>
      <h4 class="visit-card__title">${esc(q.name)}</h4>
      <p>${esc(q.why)}</p>
      <ul class="visit-see">${q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      ${q.tip ? `<p class="visit-tip">${esc(q.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du quartier</summary>${picks(q).replace(/ data-vf-kind="balade"/g, "")}</details>
      ${q.src.length ? `<p class="hint">Recommandé par : ${src(q.src)}</p>` : ""}
    </article>`;
  }).join("");
}

function archi(v) {
  return `<section id="balades-a-faire"><h3 class="section-title visit-sub">Les balades à faire avec eux</h3>
    <div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    ${v.brownstones ? `<h3 class="section-title visit-sub" id="brownstones">Les plus belles brownstones</h3><p class="lede">${esc(v.brownstones.lede)}</p>
      ${v.brownstones.groups.map((g) => `<h4 class="visit-borough">${esc(g.t)}</h4><div class="visit-list">${g.walks.map(walkPick).join("")}</div>`).join("")}` : ""}
    <p class="hint">Toutes les balades, y compris « Le vrai New York » (rues de quartier, peu de touristes), sont dans la rubrique <a href="#r-balades">Balades</a>.</p></section>`;
}

function saisons(v) {
  // v2.52 : la saison en cours est ouverte, les trois autres repliées (la page du programme reste courte).
  const m = new Date().getMonth() + 1;
  const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
  return order.map((s) => `
    <details class="visit-card visit-season-card" ${s.months.includes(m) ? "open" : ""}>
      <summary><span class="vtype vtype--saison">Saison</span> <span class="visit-card__title">${esc(s.name)}</span>${s.months.includes(m) ? ` <span class="kicker">En ce moment</span>` : ""}</summary>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </details>`).join("");
}

export { applyVf };
export function renderVisite(kind) {
  const v = ref.visite;
  if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
  // v2.52 : les quartiers sont suivis des balades architecturales (rubriques fusionnées).
  if (kind === "quartiers") return quartiers(v) + archi(v);
  return { programme, quartiers, archi, saisons }[kind]?.(v) || "";
}
