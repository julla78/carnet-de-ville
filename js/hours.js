/* ==========================================================================
   « Ouvert maintenant » : lit les horaires structurés (openHours, calculés
   par tools/practical.py à partir du texte des horaires) à l'heure de New York.
   ========================================================================== */

/** Jour (0 = lundi) et minute de la journée, à l'heure de New York. */
function nowInNewYork(date = new Date()) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map((x) => [x.type, x.value]));
    const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday);
    return { day, min: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
  } catch {
    return { day: (date.getDay() + 6) % 7, min: date.getHours() * 60 + date.getMinutes() };
  }
}

/** Heure actuelle à New York, en clair (« 6 h 47 »), pour l'afficher à côté de « ouvert / fermé ». */
export function nyClock(date = new Date()) {
  const { min } = nowInNewYork(date);
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}

/** true / false si les horaires sont connus, null sinon. */
export function isOpenNow(p, date) {
  const oh = p.openHours;
  if (!oh || typeof oh !== "object") return null;
  const { day, min } = nowInNewYork(date);
  const today = oh[day] || [];
  if (today.some(([a, b]) => min >= a && min < b)) return true;
  // Créneau de la veille qui déborde après minuit (ex. 17h-2h).
  const yesterday = oh[(day + 6) % 7] || [];
  return yesterday.some(([, b]) => b > 1440 && min < b - 1440);
}

/** v2.72 : heure de fermeture du créneau en cours (« 21 h », « minuit », « 1 h 30 »), ou null. */
export function closesAt(p, date) {
  const oh = p.openHours;
  if (!oh || typeof oh !== "object") return null;
  const { day, min } = nowInNewYork(date);
  const slot = (oh[day] || []).find(([a, b]) => min >= a && min < b)
    || (oh[(day + 6) % 7] || []).filter(([, b]) => b > 1440 && min < b - 1440).map(([a, b]) => [a - 1440, b - 1440])[0];
  if (!slot) return null;
  const [a, b] = slot;
  if (b - a >= 1440) return "24 h/24";
  const m = ((b % 1440) + 1440) % 1440;
  if (m === 0) return "minuit";
  return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
}
