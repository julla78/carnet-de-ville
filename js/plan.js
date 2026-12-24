/* « 📅 Je le cale » : un seul sélecteur pour tout ce qui s'ajoute au calendrier
   (idées de la semaine, fiches, balades, événements de l'agenda).
   On choisit le jour, puis l'heure de début et de fin dans deux menus déroulants
   (par demi-heure, « Autre… » pour une heure précise). Le fichier .ics est créé
   sur le téléphone, en heure locale : rien n'est envoyé. */
import { esc, mapsUrl, toast } from "./util.js";

const sheet = () => document.getElementById("sheet");
const WD = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const MON = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const HALF = [...Array(36)].map((_, i) => { const m = 360 + i * 30; return `${String(m / 60 | 0).padStart(2, "0")}:${m % 60 ? "30" : "00"}`; });
const hLabel = (t) => t.replace(":", "h").replace(/h00$/, "h");
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toHHMM = (n) => { n = ((n % 1440) + 1440) % 1440; return `${String(n / 60 | 0).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const midnight = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/** Heure proposée par défaut : fin d'après-midi en semaine, 11h le week-end. */
export function suggestStart(d) {
  const w = d.getDay();
  return w === 0 || w === 6 ? "11:00" : "17:30";
}

/** Les 7 prochains jours (aujourd'hui compris). */
export function nextDays(n = 7) {
  return [...Array(n)].map((_, i) => { const d = midnight(new Date()); d.setDate(d.getDate() + i); return d; });
}

function dayLabel(d) {
  const t = midnight(new Date());
  if (+d === +t) return "Aujourd'hui";
  return `${WD[d.getDay()]} ${d.getDate()}${d.getMonth() !== t.getMonth() ? ` ${MON[d.getMonth()]}` : ""}`;
}

function timeSelect(name, label, value) {
  const known = HALF.includes(value);
  return `<label>${label} <select name="${name}">
      ${HALF.map((t) => `<option value="${t}" ${t === value ? "selected" : ""}>${hLabel(t)}</option>`).join("")}
      <option value="other" ${known ? "" : "selected"}>Autre…</option></select>
    <input type="time" name="${name}Free" value="${esc(value)}" ${known ? "hidden" : ""} aria-label="${label} : heure précise"></label>`;
}

/**
 * Ouvre le sélecteur.
 * item : { id, name, address, hours, details }
 * opts : { days (dates possibles, 7 prochains jours par défaut), fixedDays (pas d'« Autre date »),
 *          minutes (durée par défaut, 120),
 *          back (retour à la fiche), allDay (fonction : ajouter sur la journée entière) }
 */
export function openPlan(item, opts = {}, dayIdx = null) {
  const days = (opts.days && opts.days.length ? opts.days : nextDays()).map(midnight);
  if (dayIdx == null && days.length === 1) dayIdx = 0;
  const d = dayIdx == null ? null : days[dayIdx];
  const start0 = d ? suggestStart(d) : "17:30";
  const dur0 = opts.minutes || 120;
  sheet().innerHTML = `<div class="sheet__inner">
    <button class="sheet__close" data-close aria-label="Fermer">×</button>
    <span class="kicker">Je le cale</span>
    <h2 id="sheet-title">${esc(item.name)}</h2>
    ${item.hours ? `<p class="hint">Horaires : ${esc(item.hours)}</p>` : ""}
    <h3 class="strip__title">Quel jour ?</h3>
    <div class="chips">${days.map((x, i) => `<button class="chip" data-day="${i}" aria-pressed="${i === dayIdx}">${dayLabel(x)}</button>`).join("")}</div>
    ${opts.fixedDays ? "" : `<label class="plan-date">Autre date <input type="date" name="otherDate" min="${ymd(midnight(new Date()))}" value="${d ? ymd(d) : ""}"></label>`}
    ${d ? `<h3 class="strip__title">À quelle heure ?</h3>
    <form class="form plan-time" novalidate>
      <div class="plan-time__row">${timeSelect("start", "De", start0)}${timeSelect("end", "À", toHHMM(toMin(start0) + dur0))}</div>
      <button type="submit" class="btn btn--primary">📅 Ajouter à mon agenda</button>
    </form>` : ""}
    ${opts.allDay ? `<button class="btn btn--ghost btn--small" data-allday>Ou toute la journée, sans heure</button>` : ""}
    <p class="hint">Le fichier s'ouvre dans l'agenda du téléphone : il suffit de l'ajouter. Rien n'est envoyé.</p>
    ${opts.back ? `<button class="btn btn--ghost btn--small" data-back>← Retour</button>` : ""}
  </div>`;
  sheet().onclick = (e) => {
    if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
    if (e.target.closest("[data-back]")) return opts.back();
    if (e.target.closest("[data-allday]")) { opts.allDay(); return sheet().close(); }
    const b = e.target.closest("[data-day]");
    if (b) return openPlan(item, opts, Number(b.dataset.day));
  };
  if (!sheet().open) sheet().showModal();
  sheet().querySelector(".sheet__inner").scrollTop = 0;
  // Autre date : on l'ajoute à la liste des jours et on la sélectionne.
  sheet().querySelector('[name="otherDate"]')?.addEventListener("change", (e) => {
    if (!e.target.value) return;
    const [y, mo, da] = e.target.value.split("-").map(Number);
    const picked = new Date(y, mo - 1, da);
    const list = days.some((x) => +x === +picked) ? days : [...days, picked].sort((a, b) => a - b);
    openPlan(item, { ...opts, days: list }, list.findIndex((x) => +x === +picked));
  });

  const form = sheet().querySelector(".plan-time");
  if (!form) return;
  let dur = dur0;
  const val = (n) => (form[n].value === "other" ? form[n + "Free"].value || "" : form[n].value);
  const setVal = (n, t) => {
    const known = HALF.includes(t);
    form[n].value = known ? t : "other"; form[n + "Free"].value = t; form[n + "Free"].hidden = known;
  };
  form.addEventListener("change", (e) => {
    const n = e.target.name.replace("Free", "");
    if (e.target.tagName === "SELECT") {
      form[n + "Free"].hidden = e.target.value !== "other";
      if (e.target.value === "other") { form[n + "Free"].value ||= n === "start" ? start0 : toHHMM(toMin(start0) + dur); form[n + "Free"].focus(); }
    }
    // Déplacer le début fait suivre la fin (même durée) ; choisir la fin change la durée.
    if (n === "start" && val("start")) setVal("end", toHHMM(toMin(val("start")) + dur));
    if (n === "end" && val("start") && val("end")) dur = (toMin(val("end")) - toMin(val("start")) + 1440) % 1440 || 1440;
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = val("start"), en = val("end");
    if (!s || !en) return toast("Choisir une heure de début et de fin.");
    downloadIcs(item, d, s, en);
    sheet().close();
  });
}

function downloadIcs(item, d, hhmm, endHHMM) {
  const [h, m] = hhmm.split(":").map(Number);
  const start = new Date(d); start.setHours(h, m, 0, 0);
  // Fin avant ou égale au début : le rendez-vous finit le lendemain (ex. 22h-1h).
  const dur = (toMin(endHHMM) - toMin(hhmm) + 1440) % 1440 || 1440;
  const end = new Date(start.getTime() + dur * 60e3);
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = (x) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const txt = (s) => String(s || "").replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const where = item.address || "";
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ILoveNY//Je le cale//FR", "BEGIN:VEVENT",
    `UID:${item.id}-${stamp(start)}@iloveny`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${txt(item.name)}`, `LOCATION:${txt(where)}`,
    `DESCRIPTION:${txt([item.details, where ? mapsUrl(where) : ""].filter(Boolean).join(" · "))}`,
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${item.id}.ics`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Rendez-vous créé : l'ouvrir pour l'ajouter à l'agenda.");
}

/**
 * « 📅 » direct, sans choisir parmi les jours : la date (aujourd'hui par défaut, demain le soir tard)
 * et surtout l'heure, en gros, avec − / + 15 min. opts : { minutes, start (minutes depuis minuit), onTime(min) }.
 */
export function openQuick(item, opts = {}) {
  let t = Number.isInteger(opts.start) ? opts.start : 1080;
  const dur = opts.minutes || 15, now = new Date();
  const d0 = midnight(now); if (now.getHours() * 60 + now.getMinutes() > Math.max(t, 1260)) d0.setDate(d0.getDate() + 1);
  sheet().innerHTML = `<div class="sheet__inner">
    <button class="sheet__close" data-close aria-label="Fermer">×</button>
    <h2 id="sheet-title">${esc(item.name)}</h2>
    <form class="form quick" novalidate>
      <div class="quick__time">
        <button type="button" class="bous__tbtn" data-q="-15" aria-label="15 minutes plus tôt">−</button>
        <output class="quick__val" aria-live="polite">${hLabel(toHHMM(t))}</output>
        <button type="button" class="bous__tbtn" data-q="15" aria-label="15 minutes plus tard">+</button>
      </div>
      <label class="quick__date"><input type="date" name="d" min="${ymd(midnight(now))}" value="${ymd(d0)}" aria-label="Jour"></label>
      <button type="submit" class="btn btn--primary">📅 Ajouter à mon agenda</button>
    </form>
  </div>`;
  const form = sheet().querySelector(".quick");
  sheet().onclick = (e) => {
    if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
    const q = e.target.closest("[data-q]");
    if (q) { t = (t + Number(q.dataset.q) + 1440) % 1440; form.querySelector(".quick__val").textContent = hLabel(toHHMM(t)); }
  };
  if (!sheet().open) sheet().showModal();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = form.d.value || ymd(d0), [y, mo, da] = v.split("-").map(Number);
    if (opts.onTime) opts.onTime(t);
    downloadIcs(item, new Date(y, mo - 1, da), toHHMM(t), toHHMM(t + dur));
    sheet().close();
  });
}
