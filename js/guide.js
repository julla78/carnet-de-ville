/* ==========================================================================
   Guide pratique pour les amis de passage (guide.html), en français :
   carte de chaque jour (Leaflet, pins numérotés). La page se lit sans ce
   script ; il n'enregistre rien.
   ========================================================================== */
import * as L from "./vendor/leaflet.js";
import { drawZones, addLegend } from "./zone-layer.js";

/* ---- Le guide est en français seulement (19 déc. 2026) : l'ancien lien ?lang=en mène à la même page, sans le paramètre. */
if (location.search && /[?&]lang=/.test(location.search) && history.replaceState) {
  const q = new URLSearchParams(location.search); q.delete("lang");
  history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + location.hash);
}

/* ---- Cartes : fond Esri sans clé, secours OSM France (comme dans l'appli). */
const PROVIDERS = [
  { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: 'Esri, HERE, Garmin, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' },
  { url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · OSM France' },
];
function tiles(map, el, i) {
  const pr = PROVIDERS[i];
  if (!pr) { el.insertAdjacentHTML("beforeend", '<div class="map-offline">Carte indisponible hors connexion</div>'); return; }
  const layer = L.tileLayer(pr.url, { attribution: pr.attribution, maxZoom: 19, referrerPolicy: "no-referrer" });
  let loaded = 0, errors = 0;
  layer.on("tileload", () => { loaded++; });
  layer.on("tileerror", () => { if (loaded || ++errors !== 3) return; map.removeLayer(layer); tiles(map, el, i + 1); });
  layer.addTo(map);
}
function draw(el) {
  const pins = JSON.parse(el.dataset.pins || "[]");
  if (!pins.length) { el.remove(); return; }
  const map = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false });
  map.attributionControl.setPrefix(false);
  tiles(map, el, 0);
  // Zones à éviter le soir (hachures rouges) et zones très fréquentées (jaune), comme dans l'appli.
  drawZones(map, "fr");
  addLegend(map, { lang: "fr" });
  pins.forEach((p) => L.marker([p.lat, p.lng], {
    keyboard: false,
    icon: L.divIcon({ className: "", html: p.k === "c" ? '<span class="gpin gpin--cafe" aria-label="Pause café">☕</span>' : `<span class="gpin${p.n ? "" : " gpin--opt"}">${p.n || "+"}</span>`, iconSize: [24, 24], iconAnchor: [12, 12] }),
  }).addTo(map));
  map.fitBounds(pins.map((p) => [p.lat, p.lng]), { padding: [24, 24], maxZoom: 15 });
}
const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); draw(en.target); } });
}, { rootMargin: "300px" }) : null;
document.querySelectorAll(".daymap").forEach((el) => (io ? io.observe(el) : draw(el)));

/* ---- Durée du séjour (19 déc. 2026) : 3, 5, 7 ou 10 jours, ou « ma liste d'envies ». ?jours=5 ouvre la formule. */
const FORMS = ["3", "5", "7", "10", "envies"];
function showForm(f, push) {
  if (!FORMS.includes(f)) f = "10";
  document.querySelectorAll("[data-f]").forEach((el) => {
    if (el.classList.contains("fpick")) el.setAttribute("aria-pressed", String(el.dataset.f === f));
    else el.hidden = el.dataset.f !== f;
  });
  document.querySelectorAll("[data-f-not]").forEach((el) => { el.hidden = el.dataset.fNot === f; });
  document.querySelectorAll("[data-f-only]").forEach((el) => { el.hidden = el.dataset.fOnly !== f; });
  if (push && history.replaceState) {
    const q = new URLSearchParams(location.search); q.set("jours", f);
    if (f !== "envies") q.delete("e");
    history.replaceState(null, "", location.pathname + "?" + q.toString());
  }
  if (f === "envies") renderPick();
  document.querySelectorAll(".daymap").forEach((el) => { if (!el.hidden && el.offsetParent && !el.dataset.done && !io) draw(el); });
}
document.querySelectorAll(".fpick").forEach((a) => a.addEventListener("click", (ev) => { ev.preventDefault(); showForm(a.dataset.f, true); }));

/* ---- Programme personnalisé : cases à cocher, regroupement par quartier, ordre de trajet, pause café. */
const dataEl = document.getElementById("envies-data");
const CAT = dataEl ? JSON.parse(dataEl.textContent) : { groups: [], cafes: [] };
const ALL = {};
CAT.groups.forEach(([, items]) => items.forEach((x) => { ALL[x.id] = x; }));
const KEY = "guide-envies";
let sel = new Set();
try { (JSON.parse(localStorage.getItem(KEY) || "[]") || []).forEach((id) => ALL[id] && sel.add(id)); } catch (_) { /* rien */ }
const fromLink = new URLSearchParams(location.search).get("e");
if (fromLink) sel = new Set(fromLink.split(".").filter((id) => ALL[id]));
const nLink = parseInt(new URLSearchParams(location.search).get("n"), 10);
const saveSel = () => { try { localStorage.setItem(KEY, JSON.stringify([...sel])); } catch (_) { /* navigation privée */ } };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const dirUrl = (a) => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(a);
const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");

let picked = false;
function renderPick() {
  const box = document.getElementById("envies-pick");
  if (!box) return;
  if (!picked) {
    picked = true;
    box.innerHTML = CAT.groups.map(([title, items], gi) => `<details class="egroup"${gi === 0 ? " open" : ""}><summary>${esc(title)} <span class="ecount" data-g="${gi}"></span></summary>
      <ul class="elist">${items.map((x) => `<li><label><input type="checkbox" data-id="${esc(x.id)}"> <span><b>${esc(x.name)}</b><br><small>${esc(x.type)}${x.when ? " · " + esc(x.when) : ""}</small></span></label></li>`).join("")}</ul></details>`).join("");
    box.addEventListener("change", (ev) => {
      const c = ev.target.closest("input[data-id]"); if (!c) return;
      if (c.checked) sel.add(c.dataset.id); else sel.delete(c.dataset.id);
      saveSel(); counts();
    });
    const n = document.getElementById("envies-n");
    if (nLink > 0 && n) { n.value = Math.min(14, nLink); nTouched = true; }
    if (n) n.addEventListener("input", () => { nTouched = true; });
  }
  box.querySelectorAll("input[data-id]").forEach((c) => { c.checked = sel.has(c.dataset.id); });
  counts();
  if (fromLink && sel.size) build();
}
let nTouched = false;
function counts() {
  CAT.groups.forEach(([, items], gi) => {
    const k = items.filter((x) => sel.has(x.id)).length;
    const el = document.querySelector(`.ecount[data-g="${gi}"]`); if (el) el.textContent = k ? `(${k})` : "";
  });
  const placeN = [...sel].filter((id) => ALL[id].k !== "e").length;
  const c = document.getElementById("envies-count");
  const sug = Math.max(1, Math.ceil(placeN / 4));
  const nf = document.getElementById("envies-n");
  if (nf && !nTouched && sel.size) nf.value = Math.min(14, sug);
  if (c) c.textContent = sel.size ? `${sel.size} choix · environ ${sug} jour(s) conseillé(s), modifiable` : "Rien de coché pour l'instant.";
}
const dist = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lng - b.lng) * 84.3); // km
function clusters(items, k) {
  // k-moyennes déterministes : centres de départ les plus éloignés les uns des autres.
  k = Math.max(1, Math.min(k, items.length));
  const cs = [items.reduce((m, x) => (x.lat < m.lat ? x : m), items[0])].map((x) => ({ lat: x.lat, lng: x.lng }));
  while (cs.length < k) {
    let best = null, bd = -1;
    items.forEach((x) => { const d = Math.min(...cs.map((c) => dist(c, x))); if (d > bd) { bd = d; best = x; } });
    cs.push({ lat: best.lat, lng: best.lng });
  }
  let groups = [];
  for (let it = 0; it < 12; it++) {
    groups = cs.map(() => []);
    items.forEach((x) => { let bi = 0; cs.forEach((c, i) => { if (dist(c, x) < dist(cs[bi], x)) bi = i; }); groups[bi].push(x); });
    groups.forEach((g, i) => { if (g.length) cs[i] = { lat: g.reduce((s, x) => s + x.lat, 0) / g.length, lng: g.reduce((s, x) => s + x.lng, 0) / g.length }; });
  }
  return groups.filter((g) => g.length);
}
function order(g) {
  // Du point le plus au sud, puis toujours le plus proche : un trajet sans allers-retours.
  const rest = g.slice(); const out = [rest.splice(rest.indexOf(rest.reduce((m, x) => (x.lat < m.lat ? x : m), rest[0])), 1)[0]];
  while (rest.length) { const last = out[out.length - 1]; let bi = 0; rest.forEach((x, i) => { if (dist(last, x) < dist(last, rest[bi])) bi = i; }); out.push(rest.splice(bi, 1)[0]); }
  return out;
}
function cafeNear(g) {
  const c = { lat: g.reduce((s, x) => s + x.lat, 0) / g.length, lng: g.reduce((s, x) => s + x.lng, 0) / g.length };
  let best = null; CAT.cafes.forEach((x) => { if (!best || dist(c, x) < dist(c, best)) best = x; });
  return best && dist(c, best) < 1.5 ? best : null;
}
function card(x, i) {
  const facts = [];
  if (x.hours) facts.push(`<li><b>Horaires</b> ${esc(x.hours)}</li>`);
  if (x.price) facts.push(`<li><b>Prix</b> ${esc(x.price)}</li>`);
  if (x.booking) facts.push(`<li><b>Réserver</b> ${esc(x.booking)}</li>`);
  if (x.crowd) facts.push(`<li><b>Affluence</b> ${esc(x.crowd)}</li>`);
  if (x.access) facts.push(`<li><b>Accès sûr</b> ${esc(x.access)}</li>`);
  if (x.why) facts.push(`<li>${esc(x.why)}</li>`);
  if (x.start) facts.push(`<li><b>Départ</b> ${esc(x.start)}</li>`);
  if (x.day) facts.push(`<li><b>À faire de jour</b> ; le soir, rester sur les avenues animées et rentrer en taxi.</li>`);
  const btns = [];
  if (x.route) btns.push(`<a class="btn" href="${esc(x.route)}" target="_blank" rel="noopener noreferrer">Le parcours à pied</a>`);
  else if (x.addr) btns.push(`<a class="btn" href="${esc(dirUrl(x.addr))}" target="_blank" rel="noopener noreferrer">Itinéraire</a>`);
  if (safeUrl(x.url)) btns.push(`<a class="btn btn--light" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer">Site officiel</a>`);
  return `<li class="stop"><div class="stop__head"><span class="stop__n">${i}</span><span class="stop__type">${esc(x.type)}</span></div>
    <h3>${esc(x.name)}</h3>${x.addr ? `<p class="stop__addr">${esc(x.addr)}</p>` : ""}<ul class="facts">${facts.join("")}</ul><div class="btns">${btns.join("")}</div></li>`;
}
function build() {
  const out = document.getElementById("envies-out"); if (!out) return;
  const n = Math.max(1, Math.min(14, parseInt(document.getElementById("envies-n").value, 10) || 1));
  const items = [...sel].map((id) => ALL[id]).filter((x) => x.k !== "e" && x.lat);
  const evs = [...sel].map((id) => ALL[id]).filter((x) => x.k === "e");
  if (!items.length && !evs.length) { out.innerHTML = `<p class="planb">Cochez au moins un lieu, un quartier ou une balade.</p>`; return; }
  const days = items.length ? clusters(items, n).map(order).sort((a, b) => a[0].lat - b[0].lat) : [];
  const book = items.filter((x) => /réserv|billet|résa/i.test(x.booking || ""));
  let html = `<h2>Mon programme : ${days.length} jour${days.length > 1 ? "s" : ""}</h2>`;
  if (days.length < n && items.length) html += `<p class="hint">Vos choix tiennent en ${days.length} jour${days.length > 1 ? "s" : ""} : ajoutez des envies pour remplir les autres.</p>`;
  if (book.length) html += `<div class="reserve"><b>À réserver</b><ul>${book.map((x) => `<li>${esc(x.name)} : ${esc(x.booking)}</li>`).join("")}</ul></div>`;
  days.forEach((g, di) => {
    const cafe = cafeNear(g);
    const pins = g.map((x, i) => ({ lat: x.lat, lng: x.lng, n: i + 1 })).concat(cafe ? [{ lat: cafe.lat, lng: cafe.lng, n: 0, k: "c" }] : []);
    html += `<section class="day"><h2><span class="day__k">Jour ${di + 1}</span>${esc(g.map((x) => x.name.split(" (")[0].split(" : ")[0]).slice(0, 2).join(", "))}${g.length > 2 ? "…" : ""}</h2>
      <p class="day__when">Vérifiez les jours de fermeture dans les horaires de chaque lieu, et gardez un lieu à l'abri s'il pleut.</p>
      <div class="daymap" data-pins='${esc(JSON.stringify(pins))}'></div>
      <ol class="stops">${g.map((x, i) => card(x, i + 1)).join("")}</ol>
      ${cafe ? `<div class="pauses"><b>☕ Pause en chemin</b><ul><li><b>${esc(cafe.name)}</b> · <a href="${esc(dirUrl(cafe.addr))}" target="_blank" rel="noopener noreferrer">${esc(cafe.addr)}</a><br>${esc(cafe.note)}</li></ul></div>` : ""}</section>`;
  });
  if (evs.length) html += `<section class="day"><h2><span class="day__k">À caler selon les dates</span>Événements choisis</h2><ul class="facts">${evs.map((x) => `<li><b>${esc(x.name)}</b> · ${esc(x.where)}<br>${esc(x.when)}${x.price ? " · " + esc(x.price) : ""}</li>`).join("")}</ul></section>`;
  out.innerHTML = html;
  out.querySelectorAll(".daymap").forEach((el) => (io ? io.observe(el) : draw(el)));
  out.scrollIntoView({ behavior: "smooth", block: "start" });
}
const $ = (id) => document.getElementById(id);
if ($("envies-go")) {
  $("envies-go").addEventListener("click", build);
  $("envies-clear").addEventListener("click", () => { sel.clear(); saveSel(); renderPick(); $("envies-out").innerHTML = ""; });
  $("envies-share").addEventListener("click", async () => {
    const url = `${location.origin}${location.pathname}?jours=envies&n=${encodeURIComponent($("envies-n").value)}&e=${[...sel].join(".")}`;
    try {
      if (navigator.share) await navigator.share({ title: "Mon programme à New York", url });
      else { await navigator.clipboard.writeText(url); $("envies-share").textContent = "Lien copié"; }
    } catch (_) { /* partage annulé */ }
  });
}
showForm(new URLSearchParams(location.search).get("jours") || "10", false);
