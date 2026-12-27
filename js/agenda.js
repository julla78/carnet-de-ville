/* ==========================================================================
   Agenda de New York : les événements originaux qui reviennent chaque année
   (festivals food, fêtes de rue, parades insolites, rendez-vous de saison).
   - « Bientôt à New York » : bandeau de l'accueil (en cours ou dans les 45 jours).
   - Agenda de l'année : 12 mois à partir du mois en cours, filtres par type.
   - Fiche événement : quand, où, prix, sans gluten, bon plan, ajout au calendrier.
   Les dates passées sont la dernière édition confirmée : l'app l'affiche
   comme telle et annonce le mois probable de la prochaine édition.
   « J'ai envie d'y aller » est stocké dans le carnet local (carnet.eventWishes).
   ========================================================================== */
import { hoodsOf } from "./hoods.js";
import { ref } from "./data.js";
import { carnet, save } from "./store.js";
import { esc, bullets, safeUrl, mapsUrl, toast } from "./util.js";
import { openPlan } from "./plan.js";
import { renderPartbar } from "./partbar.js";
import { recoToggle, setRecoOff, recoBadge, isReco, recosShown } from "./recos.js";

const sheet = () => document.getElementById("sheet");
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const KINDS = ["Food", "Fêtes, parades & street fairs", "Insolite", "Musique & danse", "Culture", "Lumières & saison"];
const SHORT = { "Fêtes, parades & street fairs": "Fêtes & parades", "Lumières & saison": "Saison" };

const day = (s) => new Date(s + "T12:00:00");
const today = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const events = () => ref.events || [];
let onWishChange = null; // rafraîchit Mon Carnet quand une envie change
const wished = (id) => (carnet.eventWishes || []).includes(id);

/* ---------- Prochaine édition ---------- */
/** Renvoie { sort, label, confirmed, ongoing, date } pour l'édition à venir. */
export function nextEdition(e, now = today()) {
  const upcoming = (e.dates || []).filter((d) => day(d.end || d.start) >= now)
    .sort((a, b) => day(a.start) - day(b.start));
  if (upcoming.length) {
    const d = upcoming[0];
    return { sort: day(d.start) < now ? now : day(d.start), label: d.label, confirmed: true, ongoing: day(d.start) <= now, date: d, all: upcoming };
  }
  // Pas de date annoncée : premier mois de récurrence à venir.
  const m = now.getMonth() + 1;
  const months = [...e.months].sort((a, b) => a - b);
  const next = months.find((x) => x > m) ?? months[0];
  const year = now.getFullYear() + (next > m ? 0 : 1);
  return { sort: new Date(year, next - 1, 15), label: `Prochaine édition attendue en ${MONTHS[next - 1]} ${year}`, confirmed: false, ongoing: false };
}

function whenLine(e, n) {
  if (n.ongoing) return "En ce moment";
  if (n.confirmed) return n.label;
  return `${MONTHS[n.sort.getMonth()]} ${n.sort.getFullYear()} · date à confirmer`;
}

function gfBadge(e) {
  if (e.gf === "100") return `<span class="badge badge--gf100">100 % GF</span>`;
  if (e.gf === "options") return `<span class="badge badge--gfopt">Options GF</span>`;
  if (e.gf === "confirmer") return `<span class="badge">GF à vérifier</span>`;
  if (e.gf === "peu") return `<span class="badge badge--confirm">Peu d'options GF</span>`;
  return "";
}

/* ---------- Carte Agenda de l'accueil (v2.52) ----------
   En ce moment = éditions en cours ; Bientôt = dans les 45 jours. */
export function agendaLists() {
  const now = today();
  const all = events().map((e) => ({ e, n: nextEdition(e, now) })).filter(({ n }) => n.confirmed)
    .sort((a, b) => a.n.sort - b.n.sort);
  return {
    now: all.filter(({ n }) => n.ongoing),
    soon: all.filter(({ n }) => !n.ongoing && (n.sort - now) / 86400000 <= 45),
  };
}
export function eventChip({ e, n }) {
  return `
        <button class="strip__item event-chip" role="listitem" data-event="${esc(e.id)}">
          <span class="strip__new ${n.ongoing ? "is-now" : ""}">${n.ongoing ? "En ce moment" : esc(shortDate(n.date.start))}</span>
          <span class="strip__name">${esc(e.name)}</span>
          <span class="strip__meta">${esc([SHORT[e.kind] || e.kind, e.free ? "Gratuit" : ""].filter(Boolean).join(" · "))}</span>
        </button>`;
}

/* ---------- Bandeau d'accueil (avant v2.52) ---------- */
export function renderAgendaStrip() {
  const now = today();
  const soon = events().map((e) => ({ e, n: nextEdition(e, now) }))
    .filter(({ n }) => n.confirmed && (n.ongoing || (n.sort - now) / 86400000 <= 45))
    .sort((a, b) => a.n.sort - b.n.sort).slice(0, 4); // 4 au plus : la suite est dans « Tout l'agenda »
  if (!events().length) return "";
  return `
    <h3 class="strip__title">Bientôt à New York</h3>
    <div class="strip" role="list">
      ${soon.map(({ e, n }) => `
        <button class="strip__item event-chip" role="listitem" data-event="${esc(e.id)}">
          <span class="strip__new ${n.ongoing ? "is-now" : ""}">${n.ongoing ? "En ce moment" : esc(shortDate(n.date.start))}</span>
          <span class="strip__name">${esc(e.name)}</span>
          <span class="strip__meta">${esc([SHORT[e.kind] || e.kind, e.free ? "Gratuit" : ""].filter(Boolean).join(" · "))}</span>
        </button>`).join("") || `<p class="hint">Rien d'annoncé dans les semaines qui viennent : l'agenda de l'année montre la suite.</p>`}
    </div>
    <a class="btn agenda-all" href="#agenda">📅 Tout l'agenda de l'année <span aria-hidden="true">→</span></a>`;
}
const MON = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const shortDate = (s) => { const d = day(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };

/* ---------- Feuilles ---------- */
function openSheet(html, bind) {
  sheet().innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">×</button>${html}</div>`;
  sheet().onclick = (ev) => {
    if (ev.target === sheet() || ev.target.closest("[data-close]")) return sheet().close();
    bind?.(ev);
  };
  if (!sheet().open) sheet().showModal();
  sheet().querySelector(".sheet__inner").scrollTop = 0;
}

const FILTERS = [["all", "Tout"], ["soon", "📅 À venir"], ["fetes", "🎉 Fêtes américaines"], ["reco", "★ Recos"], ["wish", "Mes envies"], ["free", "Gratuit"], ["gf", "Options GF"], ...KINDS.map((k) => [k, SHORT[k] || k])];
function matches(e, f) {
  if (f === "all") return true;
  if (f === "fetes") return false; // ce filtre ne montre que les fêtes (data/rituals.json)
  if (f === "soon") return false; // liste à part, voir agendaBlocks
  if (f === "wish") return wished(e.id);
  if (f === "reco") return isReco(e);
  if (f === "free") return e.free;
  if (f === "gf") return e.gf === "options" || e.gf === "100";
  return e.kind === f;
}

/** Mois de l'agenda (12 mois à partir du mois en cours), pour la feuille et pour l'onglet. */
function agendaBlocks(filter) {
  const now = today();
  const list = events().filter((e) => matches(e, filter));
  const start = now.getMonth();
  // « À venir » : une seule liste, dans l'ordre des dates (la même que sur l'accueil).
  const { now: ongoing, soon } = filter === "soon" ? agendaLists() : { now: [], soon: [] };
  const blocks = [["En ce moment", ongoing], ["Bientôt", soon]].filter(([, l]) => l.length).map(([t, l]) => `
      <section class="agenda-month">
        <h3 class="agenda-month__title agenda-month__title--plain">${t}</h3>
        <ul class="agenda-list">${l.map(({ e, n }) => row(e, n.sort.getMonth() + 1, n.sort.getFullYear(), now)).join("")}</ul>
      </section>`);
  const months = []; // mois affichés, pour le bandeau glissant
  const shown = new Set(), shownR = new Set();
  for (let i = 0; i < 12; i++) {
    const m = (start + i) % 12 + 1;
    const year = now.getFullYear() + (start + i >= 12 ? 1 : 0);
    const first = new Date(year, m - 1, 1), last = new Date(year, m, 0);
    // Une édition déjà affichée qui se poursuit ce mois-ci (marché de Noël jusqu'au 3 janvier…) n'est pas répétée.
    const continues = (e) => shown.has(e.id) && (e.dates || []).some((x) => day(x.start) < first && day(x.end || x.start) >= first);
    const here = list.filter((e) => e.months.includes(m) && !continues(e));
    here.forEach((e) => shown.add(e.id));
    const point = here.filter((e) => !e.season);
    const season = here.filter((e) => e.season);
    // v2.96 : les fêtes américaines (ex-rubrique « Fêtes & rituels ») sont dans l'agenda, une fois chacune.
    const fetes = filter === "all" || filter === "fetes" ? (ref.rituals || []).filter((r) => r.months.includes(m) && !shownR.has(r.id)) : [];
    fetes.forEach((r) => shownR.add(r.id));
    if (!here.length && !fetes.length) continue;
    months.push(m);
    blocks.push(`
      <section class="agenda-month" id="part-mois-${m}">
        <h3 class="agenda-month__title">${MONTHS[m - 1]} <small>${year}</small></h3>
        <ul class="agenda-list">${fetes.map(feteRow).join("")}${point.map((e) => row(e, m, year, now)).join("")}</ul>
        ${season.length ? `<p class="hint agenda-season">Toute la saison : ${season.map((e) => `<button class="linklike" data-event="${esc(e.id)}">${esc(e.name)}</button>`).join(", ")}</p>` : ""}
      </section>`);
  }
  return `
    ${filter === "soon" ? "" : renderPartbar(months.map((m) => [`part-mois-${m}`, MONTHS[m - 1].charAt(0).toUpperCase() + MONTHS[m - 1].slice(1)]), "Aller au mois")}
    <div class="chips chips--wrap agenda-chips">${FILTERS.filter(([v]) => v !== "reco" || recosShown()).map(([v, l]) => `<button class="chip${v === "reco" ? " chip--home" : ""}" data-afilter="${esc(v)}" aria-pressed="${v === filter}">${esc(l)}</button>`).join("")}</div>
    ${blocks.join("") || `<p class="empty">${filter === "wish" ? "Aucune envie notée : touche « ♡ Envie d'y aller » sur un événement." : "Aucun événement ne correspond."}</p>`}`;
}


/** Page Agenda (#agenda, ouverte depuis l'Accueil) : les mêmes 12 mois, dans la page. */
let pageFilter = "all";
/** Ouvre l'agenda sur un filtre (ex. ancien lien #r-fetes → « Fêtes américaines »). */
export const setAgendaFilter = (f) => { pageFilter = f; };
export function renderAgendaPage() {
  return `
    <h2 class="section-title">Agenda de l'année</h2>
    <div id="agenda-page">${agendaBlocks(pageFilter)}</div>`;
}
export function bindAgendaPage(root) {
  root.querySelector("#agenda-page").onclick = (ev) => {
    const f = ev.target.closest("[data-afilter]");
    if (f) { pageFilter = f.dataset.afilter; root.querySelector("#agenda-page").innerHTML = agendaBlocks(pageFilter); return; }
    const o = ev.target.closest("[data-event]"); if (o) return openEvent(o.dataset.event);
  };
}

/** Une fête américaine dans l'agenda : ouvre sa fiche (conseils, événements liés). */
const feteRow = (r) => `<li><button class="agenda-item agenda-item--fete" data-ritual="${esc(r.id)}">
    <span class="agenda-item__when">${esc(r.when)}</span>
    <span class="pick__name">🎉 ${esc(r.name)}</span>
    <span class="pick__meta">Fête américaine · comment la vivre</span>
  </button></li>`;

function row(e, m, year, now) {
  // Date de ce mois-ci si elle est connue, sinon la récurrence.
  const d = (e.dates || []).find((x) => { const s = day(x.start); return s.getMonth() + 1 === m && s.getFullYear() === year; });
  const n = nextEdition(e, now);
  const thisMonth = m === now.getMonth() + 1 && year === now.getFullYear();
  const when = n.ongoing && thisMonth ? "En ce moment" : d ? d.label.replace(/^Édition \d{4} : /, "") : "Date à confirmer";
  return `<li><button class="agenda-item" data-event="${esc(e.id)}">
    <span class="agenda-item__when">${esc(when)}</span>
    <span class="pick__name">${wished(e.id) ? "♥ " : ""}${esc(e.name)}</span>
    ${isReco(e) ? `<span class="badges">${recoBadge(e)}</span>` : ""}
    <span class="pick__meta">${esc([SHORT[e.kind] || e.kind, e.zone !== "Partout" ? (hoodsOf(e, "event")[0]?.[0] || e.zone.replace(" (103 St)", "")) : "Toute la ville", e.free ? "Gratuit" : ""].filter(Boolean).join(" · "))}</span>
  </button></li>`;
}

const fact = (label, html) => html ? `<div class="fact"><div class="fact__label">${label}</div>${html}</div>` : "";

/** Fiche d'un événement. */
export function openEvent(id, back) {
  const e = events().find((x) => x.id === id);
  if (!e) return;
  const n = nextEdition(e);
  const url = safeUrl(e.url);
  const dates = n.confirmed ? n.all.map((d) => d.label) : [(e.dates || []).slice(-1)[0]?.label].filter(Boolean);
  openSheet(`
    <span class="kicker">${esc(e.kind)}</span>
    <h2 id="sheet-title">${esc(e.name)}</h2>
    <div class="badges">${recoToggle(e)}${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : ""}${gfBadge(e)}</div>
    <p class="sheet__desc">${esc(e.desc)}</p>
    <div class="facts">
      ${fact("Quand", `<strong>${esc(whenLine(e, n))}</strong>${dates.filter((x) => x !== whenLine(e, n)).map((x) => `<br>${esc(x)}`).join("")}<br><div class="hint">${bullets(e.pattern)}</div>`)}
      ${fact("Où", bullets(e.where))}
      ${fact("Prix", bullets(e.price))}
      ${fact("Sans gluten", bullets(e.gfNote))}
      ${fact("Le bon plan", bullets(e.tip))}
    </div>
    <div class="btn-row">
      <button class="btn btn--small wish-btn" data-wish aria-pressed="${wished(e.id)}">${wished(e.id) ? "♡ Dans mes envies" : "♡ Envie d'y aller"}</button>
      <button class="btn btn--primary btn--small" data-ics>📅 Je le cale</button>
      ${e.address ? `<a class="btn btn--ghost btn--small" href="${esc(mapsUrl(e.address))}" target="_blank" rel="noopener noreferrer">Itinéraire</a>` : ""}
      ${url ? `<a class="btn btn--ghost btn--small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Site et programme</a>` : ""}
    </div>
    ${n.confirmed ? "" : `<p class="hint">Les dates de la prochaine édition sont publiées en général quelques semaines avant : le lien ci-dessus les donne dès qu'elles sortent.</p>`}
    ${back ? `<button class="btn btn--ghost btn--small" data-back>← Retour à l'agenda</button>` : ""}`,
  (ev) => {
    const rc = ev.target.closest("[data-reco]");
    if (rc) { setRecoOff(id, rc.dataset.reco === "off"); return openEvent(id, back); }
    if (ev.target.closest("[data-back]")) return back();
    if (ev.target.closest("[data-wish]")) {
      carnet.eventWishes ||= [];
      carnet.eventWishes = wished(e.id) ? carnet.eventWishes.filter((x) => x !== e.id) : [...carnet.eventWishes, e.id];
      save();
      onWishChange?.();
      return openEvent(id, back);
    }
    if (ev.target.closest("[data-ics]")) {
      // Jours de l'édition annoncée (à partir d'aujourd'hui, 31 au plus) ; sinon, n'importe quel jour.
      const days = [];
      if (n.confirmed) for (const d of n.all) {
        for (let x = day(d.start); x <= day(d.end || d.start) && days.length < 31; x = new Date(x.getTime() + 86400000)) if (x >= today()) days.push(x);
      }
      return openPlan({ id: e.id, name: e.name, address: e.address || String(e.where || "").split("\n")[0], details: [n.label, e.tip, e.url].filter(Boolean).join(" · ") },
        { days, back: () => openEvent(id, back), allDay: n.confirmed ? () => downloadIcs(e, n.date) : null });
    }
  });
}

/* ---------- Export calendrier (.ics, généré sur le téléphone) ---------- */
function downloadIcs(e, d) {
  const ymd = (s) => s.replaceAll("-", "");
  const end = new Date(day(d.end || d.start).getTime() + 86400000).toISOString().slice(0, 10);
  const txt = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ILoveNY//Agenda//FR", "BEGIN:VEVENT",
    `UID:${e.id}-${ymd(d.start)}@iloveny`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${ymd(d.start)}`, `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${txt(e.name)}`, `LOCATION:${txt(e.address || e.where)}`,
    `DESCRIPTION:${txt(`${d.label}. ${e.tip || ""} ${e.url || ""}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${e.id}.ics`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Fichier calendrier créé : l'ouvrir pour l'ajouter.");
}

/** Liaison des boutons du bandeau d'accueil. */
export function bindAgenda(root) {
  onWishChange = null;
  root.querySelectorAll(".strip [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
}

/* ---------- Mon Carnet : événements notés ---------- */
export function renderEventWishes() {
  // v2.52 : dans la section « ♥ Mes envies » de Mon Carnet, sous les lieux favoris.
  const list = events().filter((e) => wished(e.id)).map((e) => ({ e, n: nextEdition(e) })).sort((a, b) => a.n.sort - b.n.sort);
  return `
      <h4 class="carnet__sub">Événements notés${list.length ? ` (${list.length})` : ""}</h4>
      ${list.length ? `<ul class="agenda-list">${list.map(({ e, n }) => `<li><button class="agenda-item" data-event="${esc(e.id)}">
        <span class="agenda-item__when">${esc(whenLine(e, n))}</span><span class="pick__name">${esc(e.name)}</span></button></li>`).join("")}</ul>`
        : `<p class="hint">Touche « ♡ Envie d'y aller » sur un événement (Accueil › « À venir ») pour le retrouver ici.</p>`}`;
}
export function bindEventWishes(root, rerender) {
  root.querySelectorAll(".agenda-list [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
  onWishChange = rerender;
}
