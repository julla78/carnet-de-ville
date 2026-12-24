/* Ma boussole (rubrique de « Prendre soin de moi ») : outils personnels.
   - Météo intérieure : une humeur le matin, le midi et le soir (5 temps, de
     l'orage au grand soleil), ce qui a compté (facultatif) et une note courte. Pas de score,
     pas de moyenne : seulement une vue des derniers jours.
   - Tableau de rêves (méthode WOOP) : une image, un souhait, l'obstacle,
     le plan « si… alors… ». Les images restent dans ce téléphone (IndexedDB,
     incluses dans la sauvegarde du carnet).
   - Pages du matin et rendez-vous créatifs : une case par matin, un rendez-vous
     par semaine.
   Tout est dans carnet.boussole (sanitizeBoussole dans store.js). */
import { carnet, save, photos } from "./store.js";
import { compress } from "./photos.js";
import { esc, toast, undoToast } from "./util.js";
import { ref } from "./data.js";
import { openPlan, nextDays, openQuick } from "./plan.js";

export const METEO = [
  [1, "⛈️", "Orage"],
  [2, "🌧️", "Pluie"],
  [3, "⛅", "Variable"],
  [4, "🌤️", "Belles éclaircies"],
  [5, "☀️", "Grand soleil"],
];
const MAX_BOARD = 12;

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysBack = (n) => [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1) + i); return d; });
const B = () => {
  const b = (carnet.boussole ||= {});
  b.h ||= {}; b.b ||= []; b.pm ||= []; b.ad ||= {}; b.ppl ||= [];
  if (typeof b.pn !== "string") b.pn = b.ppl.filter(Boolean).join(", "); // ancien format (3 champs) repris dans le champ unique
  if (!Array.isArray(b.pl)) b.pl = b.pn.split(/[,;\n]| et /).map((x) => x.trim()).filter(Boolean).slice(0, 8); // un champ par personne
  if (!b.pl.length) b.pl = [""];
  b.ad.done ||= [];
  return b;
};
const prune = (b) => {
  const lim = new Date(); lim.setDate(lim.getDate() - 120);
  const min = dayKey(lim);
  for (const k of Object.keys(b.h)) if (k < min) delete b.h[k];
  b.pm = b.pm.filter((k) => k >= min).sort();
  b.ad.done = b.ad.done.slice(-30);
};
const frDay = (k) => { const [y, m, d] = k.split("-").map(Number); return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(y, m - 1, d)); };
/** Le temps le plus fréquent de la journée (à égalité : celui du soir, sinon le dernier noté). */
const dominant = (x) => {
  if (!x) return 0;
  const v = ["a", "b", "c"].map((k) => x[k]).filter(Boolean);
  if (!v.length) return 0;
  const n = {}; v.forEach((m) => { n[m] = (n[m] || 0) + 1; });
  const max = Math.max(...Object.values(n)), top = v.filter((m) => n[m] === max);
  return x.c && top.includes(x.c) ? x.c : top[top.length - 1];
};
const sky = (m) => METEO.find(([v]) => v === m);

/* ---------- Météo intérieure : matin, midi, soir ---------- */
export const MOMENTS = [["a", "🌅", "Ce matin"], ["b", "☀️", "Ce midi"], ["c", "🌙", "Ce soir"]];
/* Jour affiché dans la météo : aujourd'hui par défaut ; on peut revenir sur les 35 derniers jours. */
let selDay = null;
const folded = new Set(); // moments repliés à la main
const editing = new Set(); // saisies rouvertes pour être modifiées (jusqu'au prochain choix)
let noteOpen = false; // « Un mot sur la journée » : rempli = coché et replié, sauf pendant qu'on écrit
let glanceOpen = true, monthView = "m"; // Mon mois : couleur = humeur (m) ou fatigue au réveil (f)
const curDay = () => { const t = dayKey(new Date()); if (!selDay || selDay > t) return t; const lim = new Date(); lim.setDate(lim.getDate() - 34); return selDay < dayKey(lim) ? t : selDay; };
const nowMoment = () => { const h = new Date().getHours(); return h < 11 ? "a" : h < 17 ? "b" : "c"; };
const trio = (x) => MOMENTS.map(([k]) => { const s = x && sky(x[k]); return `<span aria-label="${s ? s[2] : "pas noté"}">${s ? s[1] : "·"}</span>`; }).join("");

/* Repères créatifs : point = pages du matin faites ; rond vide = rendez-vous créatif prévu, plein = fait. */
function marks(b, k) {
  const pm = b.pm.includes(k), talk = b.h[k]?.p === 1;
  const done = b.ad.done.some((x) => x.d === k), plan = !done && b.ad.date === k;
  if (!pm && !done && !plan && !talk) return "";
  return `<span class="bmk">${talk ? `<i class="bmk__p" title="J'ai parlé à quelqu'un"></i>` : ""}${pm ? `<i class="bmk__pm" title="Pages du matin faites"></i>` : ""}${done ? `<i class="bmk__ad is-done" title="Rendez-vous créatif fait"></i>` : plan ? `<i class="bmk__ad" title="Rendez-vous créatif prévu"></i>` : ""}</span>`;
}
const MK_LEGEND = `<p class="bous__legend bmk-legend"><span class="bmk"><i class="bmk__p"></i></span> j'ai parlé à quelqu'un · <span class="bmk"><i class="bmk__pm"></i></span> pages du matin faites · <span class="bmk"><i class="bmk__ad"></i></span> rendez-vous créatif prévu · <span class="bmk"><i class="bmk__ad is-done"></i></span> RV créatif fait</p>`;

/* Niveau de fatigue du jour, 1 = très fatiguée … 5 = pleine d'énergie. */
const FATIGUE = [[1, "😴", "Très fatiguée"], [2, "🥱", "Fatiguée"], [3, "😐", "Ça va"], [4, "🙂", "En forme"], [5, "⚡", "Pleine d'énergie"]];
const fat = (v) => FATIGUE.find((f) => f[0] === v);
// Noms courts sous les boutons.
const SHORT_M = [, "Orage", "Pluie", "Variable", "Éclaircies", "Soleil"];
const SHORT_F = [, "Épuisée", "Fatiguée", "Ça va", "En forme", "Au top"];
/* Heures de lever et de coucher : préremplies avec la dernière notée, − / + de 15 min, toucher l'heure pour la garder telle quelle. */
const HM = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function lastTime(b, day, key, dflt) {
  const ks = Object.keys(b.h).filter((k) => k < day && Number.isInteger(b.h[k][key])).sort();
  return ks.length ? b.h[ks[ks.length - 1]][key] : dflt;
}
const timeRow = (b, day, h, key, ic, label, dflt) => {
  const set = Number.isInteger(h[key]), v = set ? h[key] : lastTime(b, day, key, dflt);
  return `
    <div class="bous__time">
      <span class="bous__mlabel">${ic ? ic + " " : ""}${label}</span>
      <div class="bous__tbox">
        <button class="bous__tbtn" data-tadj="${key}" data-d="-15" aria-label="${label} : 15 minutes plus tôt">−</button>
        <button class="bous__tval${set ? " is-set" : ""}" data-tok="${key}" data-v="${v}" aria-label="${label} : ${HM(v)}${set ? ", noté" : ", toucher pour valider"}"><i class="bous__tick" aria-hidden="true">${set ? "✓" : ""}</i>${HM(v)}</button>
        <button class="bous__tbtn" data-tadj="${key}" data-d="15" aria-label="${label} : 15 minutes plus tard">+</button>
      </div>
    </div>`;
};
/* 💬 Parler à quelqu'un : un toucher le soir ; si « pas encore », une carte avec 3 personnes et des lieux où l'on parle.
   Recherche : Liu, Rim, Min et Min, JPSP, 2023 ; Epley et Schroeder, J Exp Psychol Gen, 2014 ; Sandstrom et Dunn, Soc Psychol Personal Sci, 2014. */
// Les lieux viennent des rubriques vivantes (Rencontres, Cours et ateliers), tenues à jour par la mise à jour bimensuelle.
const TALK_LINKS = [["#r-rencontres", "👋 Rencontres", "langues, lectures, clubs, amours"], ["#r-cours", "🎨 Cours et ateliers", "danse, art, chant, sport"], ["#agenda", "📅 Événements à venir", "ce qui se passe en ville"]];
// Une personne par ligne : son nom, puis « 📅 Parler à … » qui ouvre directement l'heure ; « + » ajoute une personne.
const personRows = (b) => b.pl.map((n, i) => `
        <div class="tcard__person">
          <input class="bous__in tcard__pn" data-pl="${i}" maxlength="40" value="${esc(n)}" placeholder="${i ? "Prénom" : "Ex. : Léa"}" aria-label="Personne ${i + 1}">
          <button class="xgo xgo--line tcard__call" data-calcall="${i}" aria-label="Caler un moment pour parler à ${esc(n || "cette personne")}">📅 ${n ? `Parler à ${esc(n)}` : "Caler"}</button>
        </div>`).join("") + (b.pl.length < 8 ? `<button class="tcard__add" data-pladd aria-label="Ajouter une personne">＋ Une personne</button>` : "");
// L'encart (personnes, calendrier, lieux) ne s'ouvre qu'au toucher de « Pas encore », jamais par défaut.
let talkOpen = null;
function contactRow(b, day, h, past) {
  const v = h.p, today = !past;
  return `
    <div class="bous__talk" id="bous-contact">
      <strong class="bous__talkh">Parler à quelqu'un</strong>
      <span class="bous__mlabel">J'ai vraiment parlé à quelqu'un ${today ? "aujourd'hui" : "ce jour-là"} ?</span>
      <div class="odbtns"><button class="xgo${v === 1 ? "" : " xgo--line"}" data-talk="1" aria-pressed="${v === 1}">✓ Oui</button><button class="xgo${v === 0 ? "" : " xgo--line"}" data-talk="0" aria-pressed="${v === 0}">Pas encore</button></div>
    </div>
    ${v === 0 && talkOpen === day ? `
    <div class="tcard">
      <div class="tcard__opt">
        <strong class="obc__t">💬 Parler à une ou deux personnes</strong>
        <div class="tcard__people" id="bous-calls">${personRows(b)}</div>
        <details class="tcard__why"><summary>🔬 Pourquoi ça marche</summary>
          <p>Un petit message à quelqu'un qu'on n'a pas vu depuis un moment fait bien plus plaisir qu'on ne le croit, surtout quand on ne s'y attend pas. (Liu, Rim, Min et Min, 2023, 13 études)</p>
        </details>
      </div>
      <p class="tcard__or">et / ou</p>
      <div class="tcard__opt">
        <strong class="obc__t">🗣️ Parler à des inconnus</strong>
        <div class="tcard__links">${TALK_LINKS.map(([h, l, d]) => `<a class="tcard__ln" href="${h}">${l}<span>${d}</span></a>`).join("")}</div>
        <details class="tcard__why"><summary>🔬 Pourquoi ça marche</summary>
          <p>Dans le train, les personnes à qui l'on demandait de parler à un inconnu ont fait un trajet plus agréable que les autres, alors qu'elles s'attendaient au contraire. (Epley et Schroeder, 2014)</p>
          <p>Un simple échange chaleureux avec le serveur d'un café suffisait à mieux se sentir et à se sentir plus reliée. (Sandstrom et Dunn, 2014)</p>
        </details>
      </div>
    </div>` : ""}`;
}
/* Les 5 repères de la journée (frise de Dormir) : 4 heures + parler à quelqu'un. */
const ANCHORS = [["l", "🛏️", "Mon lever"], ["w", "🚀", "Début de ma journée"], ["p", "💬", "J'ai parlé à quelqu'un"], ["d", "🍽️", "Mon dîner"], ["k", "😴", "Mon coucher"]];
const anchorDone = (b, h, k) => (k === "p" ? h.p === 1 : Number.isInteger(h[k]));
const fatRow = (h) => `
    <div class="bous__moment bous__fat">
      <span class="bous__mlabel">Ma fatigue au réveil</span>
      <div class="bous__sky" role="radiogroup" aria-label="Ma fatigue au réveil">
        ${FATIGUE.map(([v, e, l]) => `<button class="bous__skybtn" role="radio" aria-checked="${h.f === v}" aria-label="${l}" title="${l}" data-fat="${v}"><span aria-hidden="true">${e}</span><small aria-hidden="true">${SHORT_F[v]}</small></button>`).join("")}
      </div>
    </div>
`;
/* 📈 Mes heures : comme le sommeil dans Santé d'Apple, une barre par jour du lever au coucher,
   avec le début de la journée et le dîner. La bande de chaque repère = mon heure habituelle (médiane) ± 45 min :
   ce qui en sort se voit sans chiffre ni jugement. Toucher un jour l'ouvre pour le compléter. */
let hoursSpan = 7;
const HCOL = { l: "#C2561A", w: "#2F5FC4", d: "#0B6E4F", k: "#6A4BC4" };
const HLAB = { l: "Lever", w: "Début", d: "Dîner", k: "Coucher" };
// Coucher (ou dîner) après minuit : compté sur la même journée, à la suite (0 h 30 → 24 h 30).
const tval = (a, m) => (Number.isInteger(m) ? ((a === "k" || a === "d") && m < 720 ? m + 1440 : m) : null);
const median = (v) => { const s = v.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
function hoursChart(b, day, n) {
  const days = daysBack(n), today = dayKey(new Date()), keys = days.map(dayKey);
  const pts = keys.map((k) => { const x = b.h[k] || {}, o = {}; ["l", "w", "d", "k"].forEach((a) => { const v = tval(a, x[a]); if (v !== null) o[a] = v; }); return o; });
  const all = [].concat(...pts.map((o) => Object.values(o)));
  const pts0 = all.length; if (!pts0) all.push(390, 1290); // rien de noté : la grille seule (6 h 30 - 21 h 30)
  // Axe vertical : du plus tôt (en haut, comme Santé) au plus tard. Le milieu de journée, sans repère, est replié
  // (axe coupé) pour que le matin et le soir aient chacun une échelle lisible : 45 min d'écart se voient.
  const W = 340, H = 250, L = 34, R = 6, T = 8, BOT = 22, GAP = 28, pw = W - L - R, ph = H - T - BOT;
  const mor = [].concat(...pts.map((o) => [o.l, o.w])).filter((x) => x !== undefined), eve = [].concat(...pts.map((o) => [o.d, o.k])).filter((x) => x !== undefined);
  const span = (v) => { let a = Math.floor((Math.min(...v) - 50) / 60) * 60, z = Math.ceil((Math.max(...v) + 50) / 60) * 60; if (z - a < 180) { const c = Math.round((a + z) / 120) * 60; a = c - 90 - ((c - 90) % 60); z = a + 180; } return [a, z]; };
  let segs;
  const sm = mor.length && span(mor), se = eve.length && span(eve);
  if (sm && se && sm[1] + 120 <= se[0]) {
    const tot = sm[1] - sm[0] + se[1] - se[0], h1 = ((ph - GAP) * (sm[1] - sm[0])) / tot;
    segs = [[sm[0], sm[1], T, T + h1], [se[0], se[1], T + h1 + GAP, T + ph]];
  } else { const v = span(all); segs = [[v[0], v[1], T, T + ph]]; }
  const Y = (m) => { const s0 = segs[0], s1 = segs[segs.length - 1];
    if (m <= s0[1]) return s0[2] + ((m - s0[0]) / (s0[1] - s0[0])) * (s0[3] - s0[2]);
    if (m >= s1[0]) return s1[2] + ((m - s1[0]) / (s1[1] - s1[0])) * (s1[3] - s1[2]);
    return s0[3] + ((m - s0[1]) / (s1[0] - s0[1])) * GAP; };
  const cw = pw / n, X = (i) => L + cw * (i + 0.5);
  const big = n <= 7, rd = big ? 5 : 2.6, bw = Math.max(3, Math.min(cw * 0.5, 16));
  let g = "";
  segs.forEach(([a, z]) => { const st = z - a > 360 ? 120 : 60;
    for (let m = a; m <= z; m += st) g += `<line x1="${L}" x2="${W - R}" y1="${Y(m)}" y2="${Y(m)}" class="bhours__grid"/><text x="${L - 5}" y="${Y(m) + 3.5}" text-anchor="end" class="bhours__ax">${(m / 60) % 24} h</text>`; });
  if (segs.length > 1) { const ya = segs[0][3] + 7, yb = segs[1][2] - 7; g += `<rect x="${L}" width="${pw}" y="${ya}" height="${yb - ya}" class="bhours__cut"/>`; }
  // Bandes « mon heure habituelle ± 45 min » (au moins 3 jours notés pour ce repère).
  ["l", "w", "d", "k"].forEach((a) => { const v = pts.map((o) => o[a]).filter((x) => x !== undefined);
    if (v.length >= 3) { const md = median(v); g += `<rect x="${L}" width="${pw}" y="${Y(md - 45)}" height="${Y(md + 45) - Y(md - 45)}" fill="${HCOL[a]}" opacity=".10" rx="3"/><line x1="${L}" x2="${W - R}" y1="${Y(md)}" y2="${Y(md)}" stroke="${HCOL[a]}" stroke-dasharray="3 3" opacity=".55"/>`; } });
  const wd = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
  pts.forEach((o, i) => {
    const k = keys[i], v = Object.values(o), x = X(i), sel = k === day && k !== today;
    let c = `<rect x="${L + cw * i}" y="${T}" width="${cw}" height="${ph + BOT}" fill="transparent"/>`;
    if (sel) c += `<rect x="${L + cw * i + 1}" y="${T}" width="${cw - 2}" height="${ph}" rx="4" class="bhours__sel"/>`;
    if (v.length > 1) c += `<rect x="${x - bw / 2}" width="${bw}" y="${Y(Math.min(...v))}" height="${Y(Math.max(...v)) - Y(Math.min(...v))}" rx="${bw / 2}" class="bhours__bar"/>`;
    ["l", "w", "d", "k"].forEach((a) => { if (o[a] !== undefined) c += `<circle cx="${x}" cy="${Y(o[a])}" r="${rd}" fill="${HCOL[a]}" stroke="#fff" stroke-width="${big ? 1.5 : 0.8}"/>`; });
    const d = days[i], lab = big ? wd.format(d).replace(".", "") : d.getDay() === 1 ? String(d.getDate()) : "";
    if (lab) c += `<text x="${x}" y="${H - 6}" text-anchor="middle" class="bhours__ax${k === today ? " is-today" : ""}">${lab}</text>`;
    const desc = ["l", "w", "d", "k"].filter((a) => o[a] !== undefined).map((a) => `${HLAB[a].toLowerCase()} ${HM(o[a] % 1440)}`).join(", ");
    g += `<g class="bhours__day" data-bday="${k}" role="button" tabindex="0" aria-label="${frDay(k)}${desc ? " : " + desc : ", rien de noté"}">${c}</g>`;
  });
  return `<svg class="bhours__svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Mes heures, ${n} derniers jours">${g}</svg>`;
}
// Vue « Heures » de Mon mois.
function hoursView(b, day) {
  return `
      <div class="bhours__seg bhours__seg--sub" role="group" aria-label="Période">${[[7, "7 jours"], [35, "5 semaines"]].map(([v, l]) => `<button class="bhours__sbtn" data-hspan="${v}" aria-pressed="${hoursSpan === v}">${l}</button>`).join("")}</div>
      ${hoursChart(b, day, hoursSpan)}
      <p class="bous__legend bhours__leg">${["l", "w", "d", "k"].map((a) => `<span><i style="background:${HCOL[a]}"></i>${HLAB[a]}</span>`).join("")}<span><i class="bhours__band"></i>± 45 min de mon heure habituelle</span></p>`;
}
export function renderHumeur() {
  const b = B(), today = dayKey(new Date()), day = curDay(), past = day !== today;
  const h = b.h[day] || {}, cur = past ? "" : nowMoment();
  const longDay = (k) => { const [y, m, d] = k.split("-").map(Number); return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d)); };
  const reps = carnet.reperes?.d || {};
  const week = daysBack(7), month = daysBack(35);
  const wd = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
  return `
  <section class="bous" id="bous-humeur" aria-labelledby="bh-humeur">
    ${past ? `<div class="bous__past"><span>✏️ Je complète : <b>${longDay(day)}</b></span><button class="xlink" data-bday="${today}">Aujourd'hui ›</button></div>` : ""}
    ${(() => {
      // « À remplir » : seulement ce qui se saisit, par moment ; une saisie faite se replie en une ligne ✓.
      const groups = [
        // Sous-parties sans icône : l'icône devant « Ce midi » la mettait au même niveau que « Mon humeur ».
        ["a", "", past ? "Le matin" : "Ce matin", [["mood", "a"], ["time", "l", "", "Mon lever", 390], ["fat"], ["time", "w", "", "Début de ma journée", 510]]],
        ["b", "", past ? "Le midi" : "Ce midi", [["mood", "b"]]],
        ["c", "", past ? "Le soir" : "Ce soir", [["mood", "c"], ["talk"], ["time", "d", "", "Mon dîner", 1170], ["time", "k", "", "Mon coucher", 1290]]],
      ];
      const isSet = (it) => it[0] === "mood" ? !!h[it[1]] : it[0] === "time" ? Number.isInteger(h[it[1]]) : it[0] === "fat" ? !!h.f : h.p === 1 || h.p === 0;
      const id = (it) => it[0] === "mood" || it[0] === "time" ? it[1] : it[0];
      const line = (it, txt, val) => `<button class="bous__done" data-bedit="${id(it)}"><span>${txt}</span><em>${val || ""}</em><b aria-hidden="true">✓</b></button>`;
      const item = (it, g) => {
        const open = true; // tout reste déplié, le choix fait reste en surbrillance
        if (it[0] === "mood") { const sk = sky(h[it[1]]); return open ? `
      <div class="bous__moment">
        <span class="bous__mlabel">Mon humeur</span>
        <div class="bous__sky" role="radiogroup" aria-label="Mon humeur : ${g[2].toLowerCase()}">
          ${METEO.map(([v, e, l]) => `<button class="bous__skybtn" role="radio" aria-checked="${h[it[1]] === v}" aria-label="${l}" title="${l}" data-mood="${v}" data-moment="${it[1]}"><span aria-hidden="true">${e}</span><small aria-hidden="true">${SHORT_M[v]}</small></button>`).join("")}
        </div>
      </div>` : line(it, "Mon humeur", `${sk[1]} ${SHORT_M[h[it[1]]]}`); }
        if (it[0] === "time") return open ? timeRow(b, day, h, it[1], it[2], it[3], it[4]) : line(it, it[3], HM(h[it[1]]));
        if (it[0] === "fat") return open ? fatRow(h) : line(it, "Ma fatigue au réveil", `${fat(h.f)[1]} ${SHORT_F[h.f]}`);
        return contactRow(b, day, h, past);
      };
      return groups.map((g) => {
        // Encore à faire : pas noté, en cours de réglage (− / +), ou l'encart « Pas encore » ouvert.
        const busy = (it) => editing.has(id(it)) || (it[0] === "talk" && talkOpen === day);
        const left = g[3].filter((it) => !isSet(it) || busy(it));
        // Tout déplié par défaut ; un moment se referme seul dès que tout y est noté ;
        // toucher le titre replie ou rouvre.
        const show = !folded.has(g[0]) && (left.length > 0 || editing.has("g" + g[0]));
        const badge = g[3].some((it) => !isSet(it)) ? `<span class="bous__badge" aria-label="${g[3].length - left.length} sur ${g[3].length} noté">${g[3].length - left.length}/${g[3].length}</span>` : `<span class="bous__badge is-ok" aria-label="tout est noté">✓</span>`;
        if (!show) return `<button class="bous__gsum" data-bedit="g${g[0]}" aria-expanded="false"><span>${g[2]}</span>${badge}<i class="bous__chev" aria-hidden="true">›</i></button>`;
        return `<div class="bous__group${g[0] === cur ? " is-now" : ""}"><button class="bous__ghead" data-bfold="${g[0]}" aria-expanded="true"><span>${g[2]}</span>${badge}<i class="bous__chev is-open" aria-hidden="true">›</i></button><div class="bous__gitems">${g[3].map((it) => item(it, g)).join("")}</div></div>`;
      }).join("");
    })()}
    ${h.n && !noteOpen ? `<button class="bous__gsum" data-bnote aria-expanded="false"><span>Un mot sur la journée</span><span class="bous__badge is-ok" aria-label="noté">✓</span><i class="bous__chev" aria-hidden="true">›</i></button>` : `
    <div class="bous__group bous__notebox"><label class="bous__ghead" for="bous-note"><span>Un mot sur la journée <small>(facultatif)</small></span></label>
    <div class="bous__gitems"><textarea id="bous-note" class="bous__note" data-mnote rows="2" maxlength="1000" placeholder="Ex. : super cours de danse, un peu fatiguée le soir">${esc(h.n || "")}</textarea>
    <p class="bous__saved" id="bous-saved" aria-live="polite">${h.n ? "Enregistré sur ce téléphone" : ""}</p>
    <button class="xgo bous__noteok" data-bnoteok${h.n ? "" : " hidden"}>✓ C'est noté</button></div></div>`}
    <details class="tcard__why"><summary>🔬 Pourquoi des heures régulières aident le moral</summary>
      <p>Les personnes qui se lèvent, mangent, voient du monde et se couchent à peu près aux mêmes heures chaque jour sont un peu plus satisfaites de leur vie et se sentent mieux. (Margraf et coll., 2016, 8 095 personnes aux États-Unis, en Russie et en Allemagne)</p>
      <p>Quand l'horloge interne est bien réglée, avec des jours actifs et des nuits calmes, l'humeur est plus stable et la satisfaction de vie plus haute. (Lyall et coll., 2018, 91 000 personnes)</p>
      <p>Chez de jeunes médecins, plus les heures de sommeil changeaient d'un jour à l'autre, plus le moral du lendemain baissait. (Fang et coll., 2021)</p>
    </details>

    <details class="bous__glance bous__mois"${glanceOpen ? " open" : ""}><summary>🗓️ Mon mois</summary>
      <div class="bhours__seg" role="group" aria-label="Couleur des jours">${[["m", "Humeur"], ["f", "Fatigue"], ["h", "Heures"]].map(([v, l]) => `<button class="bhours__sbtn" data-mview="${v}" aria-pressed="${monthView === v}">${l}</button>`).join("")}</div>
      ${monthView === "h" ? hoursView(b, day) : `<div class="bous__month" aria-label="${monthView === "f" ? "Fatigue au réveil" : "Humeur"} des 35 derniers jours">
        ${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<b class="bous__wd">${x}</b>`).join("")}
        ${'<span class="bous__cell is-blank"></span>'.repeat((month[0].getDay() + 6) % 7)}
        ${month.map((d) => { const k = dayKey(d), x = b.h[k];
          const v = monthView === "f" ? x?.f || 0 : dominant(x), nm = v ? (monthView === "f" ? SHORT_F : SHORT_M)[v] : "rien de noté";
          return `<button class="bous__cell${v ? ` is-${monthView}${v}` : ""}${k === today ? " is-today" : ""}${k === day ? " is-sel" : ""}" data-bday="${k}" aria-label="${longDay(k)} : ${nm}, compléter">${d.getDate()}</button>`; }).join("")}
      </div>
      <p class="bous__legend bmois__leg">${(monthView === "f" ? [5, 4, 3, 2, 1] : [5, 4, 3, 2, 1]).map((v) => `<span><i class="bous__sw is-${monthView}${v}"></i>${(monthView === "f" ? SHORT_F : SHORT_M)[v]}</span>`).join("")}</p>`}
      ${(() => { const notes = week.map((d) => [d, b.h[dayKey(d)]?.n]).filter(([, n]) => n).reverse();
        return notes.length ? `<h4 class="gtips__title">Mes mots de la semaine</h4><ul class="bous__notes">${notes.map(([d, n]) => `<li><span>${wd.format(d)}</span> ${esc(n)}</li>`).join("")}</ul>` : ""; })()}
    </details>
  </section>`;
}

/* ---------- Tableau de rêves (WOOP) ---------- */
export function renderBoard() {
  const b = B();
  return `
  <section class="bous" id="bous-board" aria-label="Mes objectifs">
    <div class="bous__board">
      ${b.b.map((c, i) => `
        <article class="bous__card" data-card="${esc(c.id)}">
          <h4 class="bous__ctitle">Objectif ${i + 1}</h4>
          <label>✨ Mon souhait<textarea rows="2" maxlength="200" data-wf="w" placeholder="Ex. : jouer dans une pièce cette année">${esc(c.w || "")}</textarea></label>
          <label>🌈 Le meilleur résultat<textarea rows="2" maxlength="200" data-wf="o" placeholder="Ce que je ressentirai, ce qui changera">${esc(c.o || "")}</textarea></label>
          <label>🪨 Mon obstacle<textarea rows="2" maxlength="200" data-wf="ob" placeholder="Ce qui, en moi, peut m'arrêter">${esc(c.ob || "")}</textarea></label>
          <label>🧭 Mon plan : si [mon obstacle], alors je…<textarea rows="2" maxlength="200" data-wf="p" placeholder="Ex. : si j'ai le trac, alors je respire trois fois et j'y vais">${esc(c.p || "")}</textarea></label>
          <button class="bous__del" data-wdel="${esc(c.id)}">Retirer cet objectif</button>
        </article>`).join("")}
    </div>
    ${b.b.length < MAX_BOARD ? `<button class="btn bous__add" data-wnew>＋ Ajouter un objectif</button>` : `<p class="bous__hint">${MAX_BOARD} objectifs au maximum.</p>`}
    <p class="bous__saved" id="woop-saved" aria-live="polite"></p>
  </section>`;
}

/** Charge les vignettes depuis IndexedDB après le rendu. */
export async function fillBoard(root) {
  for (const el of root.querySelectorAll("[data-img]")) {
    const id = el.dataset.img;
    if (!id) continue;
    const p = await photos.get(id).catch(() => null);
    if (p?.dataUrl) el.innerHTML = `<img src="${p.dataUrl}" alt="">`;
  }
}

/* ---------- Pages du matin et rendez-vous créatifs ---------- */
export function renderCreer() {
  // Suit le jour choisi dans la météo (un oubli se complète ici, une seule fois sur la page).
  const b = B(), today = dayKey(new Date()), ad = b.ad, day = curDay(), past = day !== today;
  const [y, m, d] = day.split("-").map(Number);
  const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
  const pm = past ? `data-pmday="${day}"` : "data-pm";
  return `
  <section class="bous" id="bous-creer" aria-labelledby="bc-t">
    <h4 class="gtips__title" id="bc-t">Mes pages du matin</h4>
    <p class="bous__date">${past ? "✏️ " : ""}${long}</p>
    <label class="reperes__check bous__pm"><input type="checkbox" ${pm} ${b.pm.includes(day) ? "checked" : ""}> Pages faites</label>

    <h4 class="gtips__title">Mon prochain rendez-vous créatif</h4>
    <label class="bous__label">Le jour<input class="bous__in" type="date" data-ad="date" value="${esc(ad.date || "")}"></label>
    <label class="bous__label">Le lieu <small>(facultatif)</small><input class="bous__in" type="text" maxlength="120" data-ad="idea" value="${esc(ad.idea || "")}"></label>
    <button class="xgo xgo--line bous__cal" data-calrv>📅 Je le cale dans mon agenda</button>
    ${past ? `<label class="reperes__check bous__pm"><input type="checkbox" data-adday="${day}" ${ad.done.some((x) => x.d === day) ? "checked" : ""}> RV créatif fait le ${long}</label>`
      : `<label class="reperes__check bous__pm"><input type="checkbox" data-adone ${ad.done.some((x) => x.d === (ad.date || today)) ? "checked" : ""}> RV créatif fait${ad.date && ad.date !== today ? "" : " aujourd'hui"}</label>`}
  </section>`;
}

/* ---------- Événements (appelés par bindGuide) ---------- */
/** Le petit mot du jour : enregistré à chaque frappe (et à la sortie du champ). */
export function saveNote(t, root) {
  const b = B(), k = curDay();
  const h = (b.h[k] ||= {});
  const v = t.value.trim().slice(0, 1000);
  if (v) h.n = v; else delete h.n;
  save();
  const ok = root.querySelector("#bous-saved");
  noteOpen = true;
  if (ok) ok.textContent = v ? "Enregistré sur ce téléphone" : "";
  const done = root.querySelector("[data-bnoteok]");
  if (done) done.hidden = !v;
}
function rerender(root, id, html) {
  const el = root.querySelector(`#${id}`);
  if (el) el.outerHTML = html;
}

export function onClick(e, root) {
  const t = e.target;
  const mood = t.closest("[data-mood]");
  if (mood) {
    const b = B(), k = curDay();
    const v = Number(mood.dataset.mood), mo = mood.dataset.moment;
    if (!["a", "b", "c"].includes(mo)) return true;
    const h = (b.h[k] ||= {});
    if (h[mo] === v) delete h[mo]; else h[mo] = v;
    editing.delete(mo);
    prune(b); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const ta = t.closest("[data-tadj]"), tk = t.closest("[data-tok]");
  if (ta || tk) {
    const b = B(), key = (ta || tk).dataset.tadj || (ta || tk).dataset.tok;
    if (!["l", "w", "d", "k"].includes(key)) return true;
    const h = (b.h[curDay()] ||= {});
    const base = Number(root.querySelector(`[data-tok="${key}"]`)?.dataset.v);
    // − / + : on reste ouvert pour ajuster ; toucher l'heure la garde et replie la ligne.
    if (ta) { h[key] = (((Number.isInteger(base) ? base : 0) + Number(ta.dataset.d)) % 1440 + 1440) % 1440; editing.add(key); }
    else if (editing.has(key) || !Number.isInteger(h[key])) { h[key] = Number.isInteger(base) ? base : 0; editing.delete(key); }
    else delete h[key];
    prune(b); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const tl = t.closest("[data-talk]");
  if (tl) {
    const b = B(), h = (b.h[curDay()] ||= {}), v = Number(tl.dataset.talk);
    // « Pas encore » déjà noté mais encart fermé : le toucher rouvre l'encart (sans effacer la réponse).
    if (v === 0 && h.p === 0 && talkOpen !== curDay()) talkOpen = curDay();
    else { if (h.p === v) delete h.p; else h.p = v; talkOpen = h.p === 0 ? curDay() : null; }
    editing.delete("talk");
    prune(b); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const ft = t.closest("[data-fat]");
  if (ft) {
    const b = B(), h = (b.h[curDay()] ||= {}), v = Number(ft.dataset.fat);
    if (h.f === v) delete h.f; else h.f = v;
    editing.delete("fat");
    prune(b); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const cc = t.closest("[data-calcall]");
  if (cc) {
    const b = B(), n = (b.pl[Number(cc.dataset.calcall)] || "").trim();
    openQuick({ id: "parler-" + (n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "quelquun"), name: `💬 Parler à ${n || "quelqu'un"}`, details: "Ma boussole" },
      { minutes: 15, start: b.ct, onTime: (m) => { B().ct = m; save(); } });
    return true;
  }
  if (t.closest("[data-pladd]")) {
    const b = B();
    if (b.pl.length < 8) { b.pl.push(""); save(); }
    const c = document.getElementById("bous-calls"); if (c) c.innerHTML = personRows(b);
    c?.querySelector(`[data-pl="${b.pl.length - 1}"]`)?.focus();
    return true;
  }
  if (t.closest("[data-calrv]")) {
    const ad = B().ad, today = dayKey(new Date());
    const days = ad.date && ad.date >= today ? [new Date(ad.date + "T12:00:00")] : nextDays();
    openPlan({ id: "rv-creatif", name: `✍️ Rendez-vous créatif${ad.idea ? " : " + ad.idea : ""}`, address: ad.idea || "", details: "Ma boussole · The Artist's Way" }, { days, minutes: 120 });
    return true;
  }
  if (t.closest("[data-bnoteok]")) { noteOpen = false; rerender(root, "bous-humeur", renderHumeur()); return true; }
  if (t.closest("[data-bnote]")) { noteOpen = true; rerender(root, "bous-humeur", renderHumeur()); root.querySelector("#bous-note")?.focus(); return true; }
  const bf = t.closest("[data-bfold]");
  if (bf) {
    const g = bf.dataset.bfold;
    if (["a", "b", "c"].includes(g)) { folded.add(g); editing.delete("g" + g); }
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const be = t.closest("[data-bedit]");
  if (be) {
    const k = be.dataset.bedit;
    if (/^(g[abc]|[abc]|l|w|d|k|fat|talk)$/.test(k)) { editing.add(k); if (k[0] === "g") folded.delete(k[1]); }
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  const mv = t.closest("[data-mview]");
  if (mv) { monthView = ["f", "h"].includes(mv.dataset.mview) ? mv.dataset.mview : "m"; rerender(root, "bous-humeur", renderHumeur()); return true; }
  const hs = t.closest("[data-hspan]");
  if (hs) { hoursSpan = Number(hs.dataset.hspan) === 35 ? 35 : 7; rerender(root, "bous-humeur", renderHumeur()); return true; }
  const gl = t.closest(".bous__glance > summary");
  if (gl) { glanceOpen = !gl.parentElement.open; return false; }
  const bd = t.closest("[data-bday]");
  if (bd) {
    editing.clear(); folded.clear(); noteOpen = false;
    if (bd.closest(".bous__glance:not(.bous__hours)")) glanceOpen = true;
    selDay = bd.dataset.bday === dayKey(new Date()) ? null : bd.dataset.bday;
    rerender(root, "bous-humeur", renderHumeur());
    rerender(root, "bous-creer", renderCreer());
    root.querySelector("#bous-humeur")?.scrollIntoView({ block: "start", behavior: "smooth" });
    return true;
  }
  if (t.closest("[data-wnew]")) {
    const b = B();
    if (b.b.length < MAX_BOARD) b.b.push({ id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    save();
    rerender(root, "bous-board", renderBoard());
    root.querySelector("#bous-board .bous__card:last-child textarea")?.focus();
    return true;
  }
  const del = t.closest("[data-wdel]");
  if (del) {
    const b = B();
    const c = b.b.find((x) => x.id === del.dataset.wdel);
    const at = b.b.indexOf(c);
    b.b = b.b.filter((x) => x !== c);
    save();
    rerender(root, "bous-board", renderBoard());
    fillBoard(root);
    // La photo de l'objectif ne part qu'à la fin du bandeau « Annuler ».
    undoToast("Objectif retiré", () => {
      const bb = B(); if (c && !bb.b.includes(c)) bb.b.splice(Math.max(0, at), 0, c);
      save(); rerender(root, "bous-board", renderBoard()); fillBoard(root);
    }, () => { if (c?.ph) photos.delete(c.ph).catch(() => {}); });
    return true;
  }
  return false;
}

export async function onChange(e, root) {
  const t = e.target;
  if (t.matches("[data-mnote]")) { saveNote(t, root); return true; }
  if (t.matches("[data-pl]")) {
    // On ne réécrit que le bouton de la ligne : le champ garde le clavier et le premier toucher sur un bouton n'est pas perdu.
    const b = B(), i = Number(t.dataset.pl), n = t.value.slice(0, 40); b.pl[i] = n; b.pn = b.pl.map((x) => x.trim()).filter(Boolean).join(", "); save();
    const btn = t.parentNode.querySelector("[data-calcall]"), x = `📅 ${n.trim() ? `Parler à ${esc(n.trim())}` : "Caler"}`;
    if (btn && btn.innerHTML !== x) btn.innerHTML = x;
    return true;
  }
  if (t.matches("[data-wf]")) {
    const c = B().b.find((x) => x.id === t.closest("[data-card]").dataset.card);
    if (c) { c[t.dataset.wf] = t.value.slice(0, 200); save(); const ok = root.querySelector("#woop-saved"); if (ok) ok.textContent = "Enregistré ✓"; }
    return true;
  }
  if (t.matches("[data-wadd]")) {
    const file = t.files?.[0];
    if (!file) return true;
    try {
      const dataUrl = await compress(file);
      const ph = "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await photos.put({ id: ph, placeId: "boussole", dataUrl, createdAt: new Date().toISOString() });
      const b = B();
      b.b.push({ id: "c" + ph.slice(1), ph });
      save();
      rerender(root, "bous-board", renderBoard());
      fillBoard(root);
    } catch { toast("Cette image n'a pas pu être lue."); }
    return true;
  }
  if (t.matches("[data-pm]")) {
    const b = B(), k = dayKey(new Date());
    b.pm = b.pm.filter((x) => x !== k);
    if (t.checked) b.pm.push(k);
    prune(b); save();
    rerender(root, "bous-creer", renderCreer());
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  if (t.matches("[data-pmday]") || t.matches("[data-adday]")) {
    const b = B(), d = t.dataset.pmday || t.dataset.adday;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > dayKey(new Date())) return true;
    if (t.dataset.pmday) { b.pm = b.pm.filter((x) => x !== d); if (t.checked) b.pm.push(d); b.pm.sort(); }
    else { b.ad.done = b.ad.done.filter((x) => x.d !== d); if (t.checked) b.ad.done.push({ d, idea: "" }); b.ad.done.sort((x, y) => (x.d < y.d ? -1 : 1)); b.ad.done = b.ad.done.slice(-30); }
    save();
    rerender(root, "bous-humeur", renderHumeur());
    rerender(root, "bous-creer", renderCreer());
    return true;
  }
  if (t.matches("[data-adone]")) {
    const ad = B().ad, d = ad.date || dayKey(new Date());
    ad.done = ad.done.filter((x) => x.d !== d);
    if (t.checked) ad.done.push({ d, idea: ad.idea || "" });
    ad.done = ad.done.slice(-30); save();
    rerender(root, "bous-humeur", renderHumeur());
    return true;
  }
  if (t.matches("[data-ad]")) {
    const ad = B().ad;
    const v = t.value.trim();
    if (v) ad[t.dataset.ad] = v.slice(0, 120); else delete ad[t.dataset.ad];
    save();
    if (t.dataset.ad === "date") { rerender(root, "bous-humeur", renderHumeur()); rerender(root, "bous-creer", renderCreer()); }
    return true;
  }
  return false;
}
