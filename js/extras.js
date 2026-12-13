/* ==========================================================================
   Balades du guide et événements de l'agenda, mêlés aux adresses dans
   Chercher (v2.26). Ils suivent les mêmes filtres quand c'est possible
   (jour, envies, quartier, gratuit, dedans/dehors, texte) et sont exclus
   dès qu'un filtre ne concerne que les adresses (cuisine, sans gluten…).
   Le filtre « Type » choisit Adresses, Balades ou Événements.
   ========================================================================== */
import { ref } from "./data.js";
import { esc } from "./util.js";
import { eventsOn, nextDays } from "./quand.js";
import { nextEdition } from "./agenda.js";

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const PLACE_ONLY = ["service", "gf", "cuisine", "placeType", "country", "walk", "category", "season", "status", "trip"];
const WALK_ZONES = { Uptown: ["East Harlem & UES (103 St)", "Harlem & Bronx"], Bronx: ["Harlem & Bronx"], Midtown: ["Midtown"], Downtown: ["Downtown"], Brooklyn: ["Brooklyn"], Queens: ["Queens & Îles"], "Staten Island": ["Queens & Îles"] };
const EVENT_WHATS = { Food: ["resto", "cafe"], "Musique & danse": ["musique"], Culture: ["spectacle", "musee"], "Fêtes, parades & street fairs": ["balade"], Insolite: ["balade"], "Lumières & saison": ["balade"] };
const durLabel = (d) => (d >= 120 ? `${d / 60} h` : Number(d) === 60 ? "1 h" : `${d} min`);

/** { walks, events } qui passent les filtres ; vides si un filtre ne concerne que les adresses. */
export function extrasFor(f) {
  const none = { walks: [], events: [] };
  if (PLACE_ONLY.some((g) => f[g] && f[g] !== "all") || f.fav || f.canEat || f.openNow || f.inout === "in" || f.rain) return none;
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  const hit = (txt) => words.every((w) => norm(txt).includes(w));
  const day = f.day && f.day !== "all";
  const whats = f.whats || [];
  const walks = (ref.walks || []).filter((w) =>
    (!whats.length || whats.includes("balade")) && !(day && f.mom === "tard") &&
    (f.zone === "all" || (WALK_ZONES[w.zone] || []).includes(f.zone)) &&
    hit([w.title, w.theme, w.area, w.zone, w.desc].join(" ")));
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const pool = day ? eventsOn(f.day) : (ref.events || []).filter((e) => {
    if (words.length) return true;
    const n = nextEdition(e, now);
    return n.confirmed && (n.ongoing || (n.sort - now) / 864e5 <= 45); // en cours ou dans les 45 jours
  });
  const events = pool.filter((e) => (!(f.free || f.price === "free") || e.free) &&
    (!whats.length || (EVENT_WHATS[e.kind] || []).some((k) => whats.includes(k))) &&
    (f.zone === "all" || e.zone === f.zone || e.zone === "Partout") &&
    hit([e.name, e.kind, e.zone, e.desc].join(" ")));
  return { walks, events };
}

/** Fiches « Balade » et « Événement », au même format que les fiches d'adresses. */
export function walkCard(w) {
  return `<li><button class="card card--walk" data-walk-open="${esc(w.id)}">
    <span class="card__body">
      <span class="kicker kicker--walk">Balade du guide · ${esc(durLabel(w.duration))} · ${esc(w.theme)}</span>
      <h3 class="card__title">${esc(w.title)}</h3>
      <span class="card__meta">${esc(w.area)}</span>
      ${w.desc ? `<p class="card__about">${esc(w.desc)}</p>` : ""}
      <span class="badges"><span class="badge badge--gfopt">Gratuit</span><span class="badge">En plein air</span></span>
    </span></button></li>`;
}
export function eventCard(e, dayIdx) {
  const n = nextEdition(e);
  const d = dayIdx != null && dayIdx !== "all" ? nextDays()[Number(dayIdx)] : null;
  const when = d ? d.label.replace(/^Aujourd'hui · /, "Aujourd'hui, ").replace(/^Demain · /, "Demain, ") : n.ongoing ? "En ce moment" : n.label;
  return `<li><button class="card card--event" data-event="${esc(e.id)}">
    <span class="card__body">
      <span class="kicker kicker--event">Événement · ${esc(when)}</span>
      <h3 class="card__title">${esc(e.name)}</h3>
      <span class="card__meta">${esc([e.kind, e.zone].filter(Boolean).join(" · "))}</span>
      ${e.desc ? `<p class="card__about">${esc(e.desc)}</p>` : ""}
      <span class="badges">${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : e.price ? `<span class="badge">${esc(e.price.length > 40 ? e.price.slice(0, 38) + "…" : e.price)}</span>` : ""}</span>
    </span></button></li>`;
}
