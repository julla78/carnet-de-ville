(() => {
  // js/util.js
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function safeUrl(url) {
    try {
      const u = new URL(String(url).trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }
  var toastTimer;
  function toast(message, ms = 2600) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), ms);
  }
  async function copyText(text, okMessage = "Copi\xE9") {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMessage);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand("copy");
        toast(okMessage);
      } catch {
        toast("Copie impossible");
      }
      ta.remove();
    }
  }
  async function shareText({ title, text, url }) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    await copyText([title, text, url].filter(Boolean).join("\n"), "Infos copi\xE9es, pr\xEAtes \xE0 coller");
  }
  function mapsUrl(query) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
  }
  function formatBytes(n) {
    if (!n) return "0 Ko";
    if (n > 1073741824) return (n / 1073741824).toFixed(1) + " Go";
    return n > 1048576 ? (n / 1048576).toFixed(1) + " Mo" : Math.round(n / 1024) + " Ko";
  }
  function bullets(value) {
    const s = String(value ?? "").trim();
    const parts = [];
    let depth = 0, cur = "";
    for (const ch of s) {
      if (ch === "(") depth++;
      if (ch === ")") depth = Math.max(0, depth - 1);
      if (ch === ";" && depth === 0) {
        parts.push(cur);
        cur = "";
      } else cur += ch;
    }
    parts.push(cur);
    const items = parts.map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
    if (items.length < 2) return esc(s);
    return `<ul class="bullets">${items.map((x) => `<li>${esc(x.charAt(0).toUpperCase() + x.slice(1))}</li>`).join("")}</ul>`;
  }

  // js/store.js
  var KEY = "iloveny.carnet.v1";
  var DB_NAME = "iloveny";
  var DB_STORE = "photos";
  function blank() {
    return {
      schema: 1,
      places: {},
      // { [placeId]: { done, rating, note, photos: [photoId], edits: {} } }
      custom: [],
      // adresses créées par l'utilisatrice
      moods: null,
      // null = humeurs par défaut ; sinon copie modifiée
      myQuotes: [],
      // citations ajoutées localement
      friends: [],
      // sélection « Amis de passage » (ids de lieux)
      updatedAt: null
    };
  }
  var BAD_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
  var MAX_TEXT = 8e3;
  var MAX_ITEMS = 5e3;
  function clean(value, depth = 0) {
    if (depth > 6 || value == null) return null;
    if (typeof value === "string") return value.slice(0, MAX_TEXT);
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value === "boolean") return value;
    if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map((v) => clean(v, depth + 1));
    if (typeof value === "object") {
      const out = {};
      for (const [k, v] of Object.entries(value).slice(0, MAX_ITEMS)) {
        if (!BAD_KEYS.has(k) && k.length <= 80) out[k] = clean(v, depth + 1);
      }
      return out;
    }
    return null;
  }
  var str = (v, max = MAX_TEXT) => typeof v === "string" ? v.slice(0, max) : "";
  var strList = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  var obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  var SAFE_ID = /^[\w.-]{1,60}$/;
  function sanitizeCarnet(raw) {
    const c = obj(clean(raw));
    const out = { ...c, ...blank() };
    out.schema = 1;
    for (const [id, e] of Object.entries(obj(c.places))) {
      if (!SAFE_ID.test(id)) continue;
      const x = obj(e);
      out.places[id] = {
        ...x,
        done: x.done === true,
        fav: x.fav === true,
        rating: Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0))),
        note: str(x.note),
        photos: strList(x.photos).filter((p) => SAFE_ID.test(p)),
        edits: sanitizePlace(obj(x.edits)),
        visits: sanitizeVisits(x.visits)
      };
    }
    out.custom = (Array.isArray(c.custom) ? c.custom : []).map((p) => sanitizePlace(obj(p))).filter((p) => SAFE_ID.test(p.id || "") && p.name);
    out.moods = c.moods ?? null;
    out.myQuotes = (Array.isArray(c.myQuotes) ? c.myQuotes : []).map(obj).filter((q) => q.text).map((q) => ({ text: str(q.text), author: str(q.author, 300) }));
    out.friends = strList(c.friends);
    if ("eventWishes" in c) out.eventWishes = strList(c.eventWishes);
    if ("hiddenQuotes" in c) out.hiddenQuotes = strList(c.hiddenQuotes);
    if ("myVideos" in c) out.myVideos = (Array.isArray(c.myVideos) ? c.myVideos : []).map(obj).map((v) => ({ title: str(v.title, 300), url: str(v.url, 1e3) })).filter((v) => v.url);
    if ("english" in c) out.english = sanitizeEnglish(c.english);
    out.updatedAt = typeof c.updatedAt === "string" && !Number.isNaN(Date.parse(c.updatedAt)) ? c.updatedAt : null;
    return out;
  }
  function sanitizeEnglish(v) {
    const x = obj(v), c = {};
    for (const [id, s] of Object.entries(obj(x.c))) {
      if (!SAFE_ID.test(id) || !Array.isArray(s)) continue;
      const box = Math.round(Number(s[0]));
      if (box >= 1 && box <= 5 && typeof s[1] === "string" && ISO_DAY.test(s[1])) c[id] = [box, s[1]];
    }
    return { c, rev: x.rev === true };
  }
  var ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
  function sanitizeVisits(v) {
    return (Array.isArray(v) ? v : []).map(obj).filter((x) => typeof x.date === "string" && ISO_DAY.test(x.date)).map((x) => ({ date: x.date, note: str(x.note, 300) })).slice(0, 500);
  }
  function sanitizePlace(p) {
    const out = {};
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === "string") out[k] = v.slice(0, 4e3);
      else if (typeof v === "boolean") out[k] = v;
      else if (Array.isArray(v) && k !== "pins") out[k] = strList(v);
    }
    delete out.walk103;
    if (typeof p.walk103 === "number" && Number.isFinite(p.walk103)) out.walk103 = Math.round(p.walk103);
    if (Array.isArray(p.pins)) {
      out.pins = p.pins.map(obj).filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng) && Math.abs(x.lat) <= 90 && Math.abs(x.lng) <= 180).map((x) => ({ lat: x.lat, lng: x.lng, label: str(x.label, 200) }));
    }
    return out;
  }
  var DATA_IMAGE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/;
  function sanitizePhoto(ph) {
    const x = obj(ph);
    if (!SAFE_ID.test(String(x.id)) || typeof x.dataUrl !== "string") return null;
    if (x.dataUrl.length > 12e6 || !DATA_IMAGE.test(x.dataUrl)) return null;
    return { id: x.id, placeId: str(x.placeId, 60), dataUrl: x.dataUrl, createdAt: str(x.createdAt, 40) };
  }
  var isSafeImage = (u) => typeof u === "string" && DATA_IMAGE.test(u);
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      return saved ? sanitizeCarnet(saved) : blank();
    } catch {
      return blank();
    }
  }
  var carnet = load();
  function save() {
    carnet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    try {
      localStorage.setItem(KEY, JSON.stringify(carnet));
      return true;
    } catch {
      toast("M\xE9moire locale pleine : exportez une sauvegarde puis retirez quelques photos.", 5e3);
      return false;
    }
  }
  function entry(placeId) {
    if (!carnet.places[placeId]) carnet.places[placeId] = { done: false, rating: 0, note: "", photos: [], edits: {}, visits: [] };
    const e = carnet.places[placeId];
    e.photos ||= [];
    e.edits ||= {};
    e.visits ||= [];
    return e;
  }
  function peek(placeId) {
    return carnet.places[placeId] || null;
  }
  var isFav = (placeId) => carnet.places[placeId]?.fav === true;
  function toggleFav(placeId) {
    const e = entry(placeId);
    e.fav = !e.fav;
    save();
    return e.fav;
  }
  function replaceAll(data) {
    Object.keys(carnet).forEach((k) => delete carnet[k]);
    Object.assign(carnet, sanitizeCarnet(data));
    save();
  }
  var BACKUP_KEY = "iloveny.lastBackup";
  function lastBackup() {
    const v = localStorage.getItem(BACKUP_KEY);
    return v && !Number.isNaN(Date.parse(v)) ? new Date(v) : null;
  }
  function markBackup() {
    try {
      localStorage.setItem(BACKUP_KEY, (/* @__PURE__ */ new Date()).toISOString());
    } catch {
    }
  }
  var dbPromise;
  function db() {
    dbPromise ||= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(DB_STORE, mode);
      const result = fn(t.objectStore(DB_STORE));
      t.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result);
      t.onerror = () => reject(t.error);
    });
  }
  var photos = {
    put: (photo) => tx("readwrite", (s) => s.put(photo)),
    get: (id) => tx("readonly", (s) => s.get(id)),
    delete: (id) => tx("readwrite", (s) => s.delete(id)),
    all: () => tx("readonly", (s) => s.getAll()),
    clear: () => tx("readwrite", (s) => s.clear())
  };
  function localStorageBytes() {
    return (localStorage.getItem(KEY) || "").length * 2;
  }
  async function askPersistence() {
    try {
      return navigator.storage?.persist ? await navigator.storage.persist() : false;
    } catch {
      return false;
    }
  }

  // js/data.js
  var ref = { hoods: null, places: [], quotes: [], moods: [], walks: [], events: [], rituals: [], english: [], visite: null };
  async function loadReference() {
    const get2 = (name) => window.ILNY_DATA?.[name] ? Promise.resolve(window.ILNY_DATA[name]) : fetch(`data/${name}.json`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(name);
      return r.json();
    });
    const [places, quotes, moods, walks, events2, rituals2, english, visite, hoods] = await Promise.all([get2("places"), get2("quotes"), get2("moods"), get2("walks").catch(() => ({ walks: [] })), get2("events").catch(() => ({ events: [] })), get2("rituals").catch(() => ({ rituals: [] })), get2("english").catch(() => ({ english: [] })), get2("visite").catch(() => null), get2("hoods").catch(() => null)]);
    ref.places = places.places;
    ref.quotes = quotes.quotes;
    ref.moods = moods.moods;
    ref.yoga = moods.yoga || null;
    ref.walks = walks.walks;
    ref.events = events2.events;
    ref.rituals = rituals2.rituals;
    ref.english = english.english;
    ref.visite = visite;
    ref.hoods = hoods;
  }
  var ZONES = ["East Harlem & UES (103 St)", "Harlem & Bronx", "Midtown", "Downtown", "Brooklyn", "Queens & \xCEles", "Hors de New York"];
  var CATEGORIES = [
    "Restaurants & Caf\xE9s",
    "Travailler",
    "Danse & Musique",
    "Mus\xE9es & Art",
    "Th\xE9\xE2tre & Spectacles",
    "Cours & Ateliers",
    "Balades & Plages",
    "Spas & Piscines",
    "Courses & Monde",
    "Librairies, Papeterie & Cadeaux",
    "Comme une New-Yorkaise",
    "Cin\xE9ma",
    "Rencontres",
    "Escapades d'un jour",
    "Sport",
    "Beaut\xE9",
    "Monuments & Visites"
  ];
  var SEASONS = ["Printemps", "\xC9t\xE9", "Automne", "Hiver"];
  var SERVICES = ["Brunch", "Caf\xE9", "Resto", "Bar"];
  var SHELTER = { abri: "\xC0 l'abri", dehors: "En plein air", mixte: "Dedans et dehors" };
  var GF = {
    "100": "100 % GF",
    options: "Options GF s\xFBres",
    confirmer: "GF \xE0 confirmer",
    peu: "Peu d'options GF",
    na: ""
  };
  function view(place) {
    const mine = peek(place.id);
    const edits = mine?.edits || {};
    const merged = { ...place, ...edits };
    if (edits.address) merged.mapsQuery = `${merged.name}, ${edits.address}`;
    if (edits.hours != null && edits.hours !== place.hours) delete merged.openHours;
    merged.isEdited = Object.keys(edits).length > 0;
    return merged;
  }
  function allPlaces() {
    return [...ref.places.map(view), ...carnet.custom.map((p) => ({ ...p, isMine: true }))];
  }
  function findPlace(id) {
    const r = ref.places.find((p) => p.id === id);
    if (r) return view(r);
    const c = carnet.custom.find((p) => p.id === id);
    return c ? { ...c, isMine: true } : null;
  }

  // js/flags.js
  var COUNTRIES = {
    KR: {
      name: "Cor\xE9e du Sud",
      stripe: ["#FFFFFF", "#CD2E3A", "#0047A0"],
      tint: "#F3F4FA",
      svg: `<rect width="30" height="20" fill="#fff"/><path d="M11 10a4 4 0 0 1 8 0z" fill="#CD2E3A"/><path d="M11 10a4 4 0 0 0 8 0z" fill="#0047A0"/><g stroke="#000" stroke-width="1"><path d="M4 4l3 2M5 3l3 2M23 5l3-2M22 4l3-2M4 16l3-2M5 17l3-2M23 15l3 2M22 16l3 2"/></g>`
    },
    CO: {
      name: "Colombie",
      stripe: ["#FCD116", "#003893", "#CE1126"],
      tint: "#FDF8E6",
      svg: `<rect width="30" height="10" fill="#FCD116"/><rect y="10" width="30" height="5" fill="#003893"/><rect y="15" width="30" height="5" fill="#CE1126"/>`
    },
    IN: {
      name: "Inde",
      stripe: ["#FF9933", "#FFFFFF", "#138808"],
      tint: "#FFF4EA",
      svg: `<rect width="30" height="6.7" fill="#FF9933"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#138808"/><circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width=".8"/>`
    },
    BR: {
      name: "Br\xE9sil",
      stripe: ["#009C3B", "#FFDF00", "#002776"],
      tint: "#EAF6EC",
      svg: `<rect width="30" height="20" fill="#009C3B"/><path d="M15 2.5 27.5 10 15 17.5 2.5 10z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/>`
    },
    CU: {
      name: "Cuba",
      stripe: ["#002A8F", "#FFFFFF", "#CF142B"],
      tint: "#EEF1F9",
      svg: `<rect width="30" height="20" fill="#002A8F"/><rect y="4" width="30" height="4" fill="#fff"/><rect y="12" width="30" height="4" fill="#fff"/><path d="M0 0 13 10 0 20z" fill="#CF142B"/><path d="M4.3 7.6l.6 1.8h1.9l-1.5 1.1.6 1.8-1.6-1.1-1.5 1.1.6-1.8-1.5-1.1h1.9z" fill="#fff"/>`
    },
    MX: {
      name: "Mexique",
      stripe: ["#006847", "#FFFFFF", "#CE1126"],
      tint: "#EAF4EF",
      svg: `<rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE1126"/><circle cx="15" cy="10" r="2.6" fill="#8C5A2B"/>`
    },
    IT: {
      name: "Italie",
      stripe: ["#009246", "#FFFFFF", "#CE2B37"],
      tint: "#EEF6EF",
      svg: `<rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE2B37"/>`
    },
    FR: {
      name: "France",
      stripe: ["#002395", "#FFFFFF", "#ED2939"],
      tint: "#EEF1FA",
      svg: `<rect width="10" height="20" fill="#002395"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ED2939"/>`
    },
    TH: {
      name: "Tha\xEFlande",
      stripe: ["#A51931", "#F4F5F8", "#2D2A4A"],
      tint: "#F2F1F7",
      svg: `<rect width="30" height="20" fill="#A51931"/><rect y="3.3" width="30" height="13.4" fill="#F4F5F8"/><rect y="6.7" width="30" height="6.6" fill="#2D2A4A"/>`
    },
    DO: {
      name: "R\xE9publique dominicaine",
      stripe: ["#002D62", "#FFFFFF", "#CE1126"],
      tint: "#EEF1F7",
      svg: `<rect width="30" height="20" fill="#fff"/><rect width="13" height="8.5" fill="#002D62"/><rect x="17" width="13" height="8.5" fill="#CE1126"/><rect y="11.5" width="13" height="8.5" fill="#CE1126"/><rect x="17" y="11.5" width="13" height="8.5" fill="#002D62"/>`
    },
    HT: {
      name: "Ha\xEFti",
      stripe: ["#00209F", "#D21034"],
      tint: "#EEF0F9",
      svg: `<rect width="30" height="10" fill="#00209F"/><rect y="10" width="30" height="10" fill="#D21034"/><rect x="11" y="6.5" width="8" height="7" fill="#fff"/>`
    },
    CN: {
      name: "Chine",
      stripe: ["#DE2910", "#FFDE00"],
      tint: "#FBEDEA",
      svg: `<rect width="30" height="20" fill="#DE2910"/><path d="M6 3.2l1.1 3.3h3.4l-2.8 2 1.1 3.3L6 9.8l-2.8 2 1.1-3.3-2.8-2h3.4z" fill="#FFDE00"/>`
    },
    JP: {
      name: "Japon",
      stripe: ["#FFFFFF", "#BC002D", "#FFFFFF"],
      tint: "#FBEEF1",
      svg: `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="5.5" fill="#BC002D"/>`
    },
    AT: {
      name: "Autriche",
      stripe: ["#ED2939", "#FFFFFF", "#ED2939"],
      tint: "#FCEEEF",
      svg: `<rect width="30" height="20" fill="#ED2939"/><rect y="6.7" width="30" height="6.6" fill="#fff"/>`
    },
    SN: {
      name: "S\xE9n\xE9gal",
      stripe: ["#00853F", "#FDEF42", "#E31B23"],
      tint: "#EEF6EC",
      svg: `<rect width="10" height="20" fill="#00853F"/><rect x="10" width="10" height="20" fill="#FDEF42"/><rect x="20" width="10" height="20" fill="#E31B23"/><path d="M15 6.5l.9 2.6h2.7l-2.2 1.6.8 2.6-2.2-1.6-2.2 1.6.8-2.6-2.2-1.6h2.7z" fill="#00853F"/>`
    },
    GE: {
      name: "G\xE9orgie",
      stripe: ["#FFFFFF", "#E8112D", "#FFFFFF"],
      tint: "#FCEFF1",
      svg: `<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#E8112D"/><rect y="8" width="30" height="4" fill="#E8112D"/><g fill="#E8112D"><path d="M6 2.5h1v1.5h1.5v1H7v1.5H6V5H4.5V4H6zM23 2.5h1v1.5h1.5v1H24v1.5h-1V5h-1.5V4H23zM6 13.5h1V15h1.5v1H7v1.5H6V16H4.5v-1H6zM23 13.5h1V15h1.5v1H24v1.5h-1V16h-1.5v-1H23z"/></g>`
    },
    MA: {
      name: "Maroc",
      stripe: ["#C1272D", "#006233", "#C1272D"],
      tint: "#FBEDEE",
      svg: `<rect width="30" height="20" fill="#C1272D"/><path d="M15 5.2l2.8 8.6-7.3-5.3h9l-7.3 5.3z" fill="none" stroke="#006233" stroke-width=".9" stroke-linejoin="round"/>`
    },
    TW: {
      name: "Ta\xEFwan",
      stripe: ["#FE0000", "#000095"],
      tint: "#FBEDED",
      svg: `<rect width="30" height="20" fill="#FE0000"/><rect width="15" height="10" fill="#000095"/><circle cx="7.5" cy="5" r="2.6" fill="#fff"/>`
    },
    VN: {
      name: "Vi\xEAt Nam",
      stripe: ["#DA251D", "#FFFF00"],
      tint: "#FBEDEC",
      svg: `<rect width="30" height="20" fill="#DA251D"/><path d="M15 4.5l1.6 4.8h5l-4.1 3 1.6 4.8-4.1-3-4.1 3 1.6-4.8-4.1-3h5z" fill="#FFFF00"/>`
    },
    US: {
      name: "\xC9tats-Unis",
      stripe: ["#B22234", "#FFFFFF", "#3C3B6E"],
      tint: "#F2F2F8",
      svg: `<rect width="30" height="20" fill="#fff"/><g fill="#B22234">${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect y="${(i * 20 / 13).toFixed(2)}" width="30" height="1.54"/>`).join("")}</g><rect width="12" height="10.77" fill="#3C3B6E"/><g fill="#fff">${[[2, 2], [5, 2], [8, 2], [3.5, 4.2], [6.5, 4.2], [2, 6.4], [5, 6.4], [8, 6.4], [3.5, 8.6], [6.5, 8.6]].map(([x, y]) => `<circle cx="${x + 1}" cy="${y}" r=".55"/>`).join("")}</g>`
    },
    GB: {
      name: "Royaume-Uni",
      stripe: ["#012169", "#FFFFFF", "#C8102E"],
      tint: "#EEF0F7",
      svg: `<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.4"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#C8102E" stroke-width="3.4"/>`
    },
    IE: {
      name: "Irlande",
      stripe: ["#169B62", "#FFFFFF", "#FF883E"],
      tint: "#EBF6F0",
      svg: `<rect width="10" height="20" fill="#169B62"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#FF883E"/>`
    },
    PR: {
      name: "Porto Rico",
      stripe: ["#ED0000", "#FFFFFF", "#0050F0"],
      tint: "#FCEEEE",
      svg: `<rect width="30" height="20" fill="#fff"/><g fill="#ED0000"><rect width="30" height="4"/><rect y="8" width="30" height="4"/><rect y="16" width="30" height="4"/></g><path d="M0 0 15 10 0 20z" fill="#0050F0"/><path d="M5 7.6l.6 1.8h1.9l-1.5 1.1.6 1.8L5 11.2l-1.6 1.1.6-1.8-1.5-1.1h1.9z" fill="#fff"/>`
    },
    JM: {
      name: "Jama\xEFque",
      stripe: ["#009B3A", "#FED100", "#000000"],
      tint: "#EEF7EE",
      svg: `<rect width="30" height="20" fill="#009B3A"/><path d="M0 0 13 10 0 20zM30 0 17 10 30 20z" fill="#000"/><path d="M0 0l30 20M30 0L0 20" stroke="#FED100" stroke-width="2.6"/>`
    },
    CI: {
      name: "C\xF4te d'Ivoire",
      stripe: ["#F77F00", "#FFFFFF", "#009E60"],
      tint: "#FEF3E8",
      svg: `<rect width="10" height="20" fill="#F77F00"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#009E60"/>`
    },
    AR: {
      name: "Argentine",
      stripe: ["#74ACDF", "#FFFFFF", "#74ACDF"],
      tint: "#EFF5FB",
      svg: `<rect width="30" height="20" fill="#74ACDF"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><circle cx="15" cy="10" r="2" fill="#F6B40E"/>`
    },
    ES: {
      name: "Espagne",
      stripe: ["#AA151B", "#F1BF00", "#AA151B"],
      tint: "#FCF5E3",
      svg: `<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>`
    },
    AU: {
      name: "Australie",
      stripe: ["#012169", "#FFFFFF", "#E4002B"],
      tint: "#EEF0F7",
      svg: `<rect width="30" height="20" fill="#012169"/><path d="M0 0l15 10M15 0L0 10" stroke="#fff" stroke-width="2"/><path d="M0 0l15 10M15 0L0 10" stroke="#E4002B" stroke-width=".7"/><path d="M7.5 0v10M0 5h15" stroke="#fff" stroke-width="3"/><path d="M7.5 0v10M0 5h15" stroke="#E4002B" stroke-width="1.7"/><g fill="#fff"><circle cx="7.5" cy="15" r="1.4"/><circle cx="22.5" cy="4" r=".8"/><circle cx="19.5" cy="9" r=".8"/><circle cx="25.5" cy="8" r=".8"/><circle cx="22.5" cy="16" r=".9"/></g>`
    },
    RU: {
      name: "Russie",
      stripe: ["#FFFFFF", "#0039A6", "#D52B1E"],
      tint: "#F0F2F9",
      svg: `<rect width="30" height="20" fill="#fff"/><rect y="6.7" width="30" height="6.6" fill="#0039A6"/><rect y="13.3" width="30" height="6.7" fill="#D52B1E"/>`
    },
    TR: {
      name: "Turquie",
      stripe: ["#E30A17", "#FFFFFF"],
      tint: "#FCEDEE",
      svg: `<rect width="30" height="20" fill="#E30A17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#E30A17"/><path d="M17.5 10l-2.9.95 1.8-2.45v3l-1.8-2.45z" fill="#fff" transform="translate(1.2 0)"/>`
    },
    LB: {
      name: "Liban",
      stripe: ["#ED1C24", "#FFFFFF", "#00A651"],
      tint: "#FCEEEF",
      svg: `<rect width="30" height="20" fill="#ED1C24"/><rect y="5" width="30" height="10" fill="#fff"/><path d="M15 6.2l4 6.4h-3.2v1.4h-1.6v-1.4H11z" fill="#00A651"/>`
    },
    DE: {
      name: "Allemagne",
      stripe: ["#000000", "#DD0000", "#FFCE00"],
      tint: "#FBF3E6",
      svg: `<rect width="30" height="6.7" fill="#000"/><rect y="6.7" width="30" height="6.6" fill="#DD0000"/><rect y="13.3" width="30" height="6.7" fill="#FFCE00"/>`
    },
    NG: {
      name: "Nigeria",
      stripe: ["#008751", "#FFFFFF", "#008751"],
      tint: "#EAF5EF",
      svg: `<rect width="30" height="20" fill="#008751"/><rect x="10" width="10" height="20" fill="#fff"/>`
    },
    GN: {
      name: "Guin\xE9e",
      stripe: ["#CE1126", "#FCD116", "#009460"],
      tint: "#FDF6E4",
      svg: `<rect width="10" height="20" fill="#CE1126"/><rect x="10" width="10" height="20" fill="#FCD116"/><rect x="20" width="10" height="20" fill="#009460"/>`
    },
    GH: {
      name: "Ghana",
      stripe: ["#CE1126", "#FCD116", "#006B3F"],
      tint: "#FDF6E4",
      svg: `<rect width="30" height="6.7" fill="#CE1126"/><rect y="6.7" width="30" height="6.6" fill="#FCD116"/><rect y="13.3" width="30" height="6.7" fill="#006B3F"/><path d="M15 7.2l.75 2.2h2.3l-1.85 1.35.7 2.2L15 11.6l-1.9 1.35.7-2.2-1.85-1.35h2.3z" fill="#000"/>`
    },
    VE: {
      name: "Venezuela",
      stripe: ["#FFCC00", "#00247D", "#CF142B"],
      tint: "#FDF8E6",
      svg: `<rect width="30" height="6.7" fill="#FFCC00"/><rect y="6.7" width="30" height="6.6" fill="#00247D"/><rect y="13.3" width="30" height="6.7" fill="#CF142B"/><g fill="#fff">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = Math.PI * (0.15 + 0.7 * i / 7);
        return `<circle cx="${(15 - 4 * Math.cos(a)).toFixed(2)}" cy="${(12 - 3.5 * Math.sin(a)).toFixed(2)}" r=".45"/>`;
      }).join("")}</g>`
    },
    EU: {
      name: "Europe",
      stripe: ["#003399", "#FFCC00"],
      tint: "#EEF1F9",
      svg: `<rect width="30" height="20" fill="#003399"/><g fill="#FFCC00">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(15 + 6 * Math.cos(i * Math.PI / 6)).toFixed(2)}" cy="${(10 + 6 * Math.sin(i * Math.PI / 6)).toFixed(2)}" r=".75"/>`).join("")}</g>`
    }
  };
  var INTL_MIX = ["BR", "NG", "IN", "JP", "MX", "IT"];
  function countryCodes(code) {
    if (typeof code !== "string") return [];
    if (code === "INTL") return INTL_MIX;
    return code.split("+").filter((c) => Object.hasOwn(COUNTRIES, c));
  }
  var composites = /* @__PURE__ */ new Map();
  var country = (code) => {
    if (typeof code !== "string") return null;
    if (Object.hasOwn(COUNTRIES, code)) return COUNTRIES[code];
    if (composites.has(code)) return composites.get(code);
    const codes = countryCodes(code);
    if (codes.length < 2) return codes.length ? COUNTRIES[codes[0]] : null;
    const w = 30 / codes.length;
    const main2 = (c2) => COUNTRIES[c2].stripe.find((x) => x.toUpperCase() !== "#FFFFFF");
    const c = {
      name: code === "INTL" ? "International" : codes.map((k) => COUNTRIES[k].name).join(" \xB7 "),
      stripe: codes.map(main2),
      tint: "#F7F4EF",
      // Une tranche verticale de chaque drapeau, centrée (preserveAspectRatio « slice »).
      svg: codes.map((k, i) => `<svg x="${(i * w).toFixed(2)}" width="${w.toFixed(2)}" height="20" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">${COUNTRIES[k].svg}</svg>`).join("")
    };
    composites.set(code, c);
    return c;
  };
  var NO_FLAG = /* @__PURE__ */ new Set(["US"]);
  function shownCode(code) {
    if (typeof code !== "string" || code === "INTL") return code === "INTL" ? code : "";
    return code.split("+").filter((c) => !NO_FLAG.has(c)).join("+");
  }
  function filterCountries(code) {
    if (code === "INTL") return [["INTL", "International"]];
    return countryCodes(code).map((c) => [c, COUNTRIES[c].name]);
  }
  function flagSvg(code, cls = "flag") {
    const c = country(shownCode(code));
    if (!c) return "";
    return `<svg class="${cls}" viewBox="0 0 30 20" role="img" aria-label="${esc(c.name)}"><title>${esc(c.name)}</title>${c.svg}<rect width="30" height="20" fill="none" stroke="rgba(31,26,23,.25)"/></svg>`;
  }
  function flagStyle(code) {
    const c = country(shownCode(code));
    if (!c) return "";
    const n = c.stripe.length;
    const stops = c.stripe.map((col, i) => `${col} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(", ");
    return `--flag: linear-gradient(180deg, ${stops}); --flag-tint: ${c.tint};`;
  }

  // js/hours.js
  function nowInNewYork(date = /* @__PURE__ */ new Date()) {
    try {
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).formatToParts(date).map((x) => [x.type, x.value]));
      const day2 = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday);
      return { day: day2, min: Number(parts.hour) % 24 * 60 + Number(parts.minute) };
    } catch {
      return { day: (date.getDay() + 6) % 7, min: date.getHours() * 60 + date.getMinutes() };
    }
  }
  function nyClock(date = /* @__PURE__ */ new Date()) {
    const { min } = nowInNewYork(date);
    return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
  }
  function isOpenNow(p, date) {
    const oh = p.openHours;
    if (!oh || typeof oh !== "object") return null;
    const { day: day2, min } = nowInNewYork(date);
    const today3 = oh[day2] || [];
    if (today3.some(([a, b]) => min >= a && min < b)) return true;
    const yesterday = oh[(day2 + 6) % 7] || [];
    return yesterday.some(([, b]) => b > 1440 && min < b - 1440);
  }

  // js/hoods.js
  var BOROS = ["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"];
  var OUTSIDE = "Hors de New York";
  var ZONE_BORO = {
    "East Harlem & UES (103 St)": "Manhattan",
    "Harlem & Bronx": "Manhattan",
    Midtown: "Manhattan",
    Downtown: "Manhattan",
    Uptown: "Manhattan",
    Brooklyn: "Brooklyn",
    "Queens & \xCEles": "Queens",
    Queens: "Queens",
    Bronx: "Bronx",
    "Staten Island": "Staten Island"
  };
  var H = () => ref.hoods || { places: {}, walks: {}, events: {} };
  function hoodsOf(x, kind2 = "place") {
    const list2 = H()[kind2 === "walk" ? "walks" : kind2 === "event" ? "events" : "places"][x.id];
    if (list2?.length) return list2;
    const b = ZONE_BORO[x.zone];
    return b ? [[null, b]] : [];
  }
  function hoodLabel(p) {
    if (p.zone === OUTSIDE) return OUTSIDE;
    const names = hoodsOf(p).map(([h]) => h).filter(Boolean);
    if (!names.length) return p.zone || "";
    return names.length > 2 ? `${names[0]} \xB7 ${names[1]}\u2026` : names.join(" \xB7 ");
  }
  function matchHood(x, v, kind2 = "place") {
    if (!v || v === "all") return true;
    if (v === "x") return x.zone === OUTSIDE;
    if (kind2 === "event" && x.zone === "Partout") return v.startsWith("b:");
    const hs = hoodsOf(x, kind2);
    if (v.startsWith("b:")) return hs.some(([, b]) => b === v.slice(2));
    if (v.startsWith("h:")) return hs.some(([h]) => h === v.slice(2));
    return x.zone === v;
  }
  function hoodCounts(places) {
    const boros = new Map(BOROS.map((b) => [b, { n: 0, hoods: /* @__PURE__ */ new Map() }]));
    let outside = 0;
    for (const p of places) {
      if (p.zone === OUTSIDE) {
        outside++;
        continue;
      }
      const seenB = /* @__PURE__ */ new Set();
      for (const [h, b] of hoodsOf(p)) {
        const B = boros.get(b);
        if (!B) continue;
        if (!seenB.has(b)) {
          B.n++;
          seenB.add(b);
        }
        if (h) B.hoods.set(h, (B.hoods.get(h) || 0) + 1);
      }
    }
    return { boros, outside };
  }

  // js/trajet.js
  var HOME = { lat: 40.7906, lng: -73.9475 };
  var km = (a, b) => {
    const dn = (a.lat - b.lat) * 111, de = (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(dn, de);
  };
  var walkMin = (a, b) => Math.round(km(a, b) * 1.3 * 1e3 / 80);
  function travel(p) {
    const m = /^≈\s*(\d+)\s*min/.exec(p.trip || "");
    if (m && p.zone !== "Hors de New York") return { min: +m[1], how: /ligne|métro|bus|train|ferry/i.test(p.trip) ? "en m\xE9tro" : "\xE0 pied", estimated: false };
    if (p.walk103 != null && p.walk103 <= 20) return { min: Math.round(p.walk103), how: "\xE0 pied", estimated: false };
    if (!p.pins?.length || p.zone === "Hors de New York") return null;
    const d = Math.min(...p.pins.map((x) => km(HOME, x))) * 1.3;
    const transfer = ["Brooklyn", "Queens & \xCEles"].includes(p.zone) || p.zone === "Harlem & Bronx" && p.pins[0].lat > 40.82 ? 8 : 0;
    const min = Math.round((8 + d * 2.2 + 6 + transfer) / 5) * 5;
    return { min: Math.max(min, 15), how: "en m\xE9tro", estimated: true };
  }
  function travelLabel(t) {
    return t ? `\u2248 ${t.min} min ${t.how} depuis 103 St${t.estimated ? " (estimation)" : ""}` : "";
  }
  function directionsUrl(p) {
    const dest = p.mapsQuery || p.address || p.name;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=transit`;
  }
  var NOT_NEAR = /* @__PURE__ */ new Set(["Billets & loteries", "Carte & bon plan", "Appli bon plan", "Supermarch\xE9", "Supermarch\xE9 pas cher", "Supermarch\xE9 bio", "Pharmacie & droguerie", "Universit\xE9", "Ustensiles de cuisine", "D\xE9co & maison"]);
  var kind = (p) => (p.services || []).some((s) => ["Brunch", "Caf\xE9", "Resto", "Bar"].includes(s)) || p.category === "Restaurants & Caf\xE9s" ? "manger" : p.category;
  function around(p, max = 6, limit = 10) {
    if (!p.pins?.length || p.zone === "Hors de New York") return [];
    const near2 = allPlaces().filter((q) => q.id !== p.id && q.pins?.length && !NOT_NEAR.has(q.placeType) && !(q.tags || []).includes("Pour les amis")).map((q) => ({ q, m: Math.min(...q.pins.flatMap((a) => p.pins.map((b) => walkMin(a, b)))) })).filter((x) => x.m <= limit).sort((a, b) => a.m - b.m);
    const out = [], seen = /* @__PURE__ */ new Map();
    for (const x of near2) {
      const k = kind(x.q);
      if ((seen.get(k) || 0) >= 2) continue;
      seen.set(k, (seen.get(k) || 0) + 1);
      out.push(x);
      if (out.length === max) break;
    }
    return out;
  }

  // js/plan.js
  var sheet = () => document.getElementById("sheet");
  var WD = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  var MON = ["janv.", "f\xE9vr.", "mars", "avr.", "mai", "juin", "juil.", "ao\xFBt", "sept.", "oct.", "nov.", "d\xE9c."];
  var HALF = [...Array(36)].map((_, i) => {
    const m = 360 + i * 30;
    return `${String(m / 60 | 0).padStart(2, "0")}:${m % 60 ? "30" : "00"}`;
  });
  var hLabel = (t) => t.replace(":", "h").replace(/h00$/, "h");
  var toMin = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  var toHHMM = (n) => {
    n = (n % 1440 + 1440) % 1440;
    return `${String(n / 60 | 0).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  };
  var ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  var midnight = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  };
  function suggestStart(d) {
    const w = d.getDay();
    return w === 0 || w === 6 ? "11:00" : "17:30";
  }
  function nextDays(n = 7) {
    return [...Array(n)].map((_, i) => {
      const d = midnight(/* @__PURE__ */ new Date());
      d.setDate(d.getDate() + i);
      return d;
    });
  }
  function dayLabel(d) {
    const t = midnight(/* @__PURE__ */ new Date());
    if (+d === +t) return "Aujourd'hui";
    return `${WD[d.getDay()]} ${d.getDate()}${d.getMonth() !== t.getMonth() ? ` ${MON[d.getMonth()]}` : ""}`;
  }
  function timeSelect(name, label, value) {
    const known = HALF.includes(value);
    return `<label>${label} <select name="${name}">
      ${HALF.map((t) => `<option value="${t}" ${t === value ? "selected" : ""}>${hLabel(t)}</option>`).join("")}
      <option value="other" ${known ? "" : "selected"}>Autre\u2026</option></select>
    <input type="time" name="${name}Free" value="${esc(value)}" ${known ? "hidden" : ""} aria-label="${label} : heure pr\xE9cise"></label>`;
  }
  function openPlan(item, opts = {}, dayIdx = null) {
    const days = (opts.days && opts.days.length ? opts.days : nextDays()).map(midnight);
    if (dayIdx == null && days.length === 1) dayIdx = 0;
    const d = dayIdx == null ? null : days[dayIdx];
    const start0 = d ? suggestStart(d) : "17:30";
    const dur0 = opts.minutes || 120;
    sheet().innerHTML = `<div class="sheet__inner">
    <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
    <span class="kicker">Je le cale</span>
    <h2 id="sheet-title">${esc(item.name)}</h2>
    ${item.hours ? `<p class="hint">Horaires : ${esc(item.hours)}</p>` : ""}
    <h3 class="strip__title">Quel jour ?</h3>
    <div class="chips">${days.map((x, i) => `<button class="chip" data-day="${i}" aria-pressed="${i === dayIdx}">${dayLabel(x)}</button>`).join("")}</div>
    ${opts.fixedDays ? "" : `<label class="plan-date">Autre date <input type="date" name="otherDate" min="${ymd(midnight(/* @__PURE__ */ new Date()))}" value="${d ? ymd(d) : ""}"></label>`}
    ${d ? `<h3 class="strip__title">\xC0 quelle heure ?</h3>
    <form class="form plan-time" novalidate>
      <div class="plan-time__row">${timeSelect("start", "De", start0)}${timeSelect("end", "\xC0", toHHMM(toMin(start0) + dur0))}</div>
      <button type="submit" class="btn btn--primary">\u{1F4C5} Ajouter \xE0 mon agenda</button>
    </form>` : ""}
    ${opts.allDay ? `<button class="btn btn--ghost btn--small" data-allday>Ou toute la journ\xE9e, sans heure</button>` : ""}
    <p class="hint">Le fichier s'ouvre dans l'agenda du t\xE9l\xE9phone : il suffit de l'ajouter. Rien n'est envoy\xE9.</p>
    ${opts.back ? `<button class="btn btn--ghost btn--small" data-back>\u2190 Retour</button>` : ""}
  </div>`;
    sheet().onclick = (e) => {
      if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
      if (e.target.closest("[data-back]")) return opts.back();
      if (e.target.closest("[data-allday]")) {
        opts.allDay();
        return sheet().close();
      }
      const b = e.target.closest("[data-day]");
      if (b) return openPlan(item, opts, Number(b.dataset.day));
    };
    if (!sheet().open) sheet().showModal();
    sheet().querySelector(".sheet__inner").scrollTop = 0;
    sheet().querySelector('[name="otherDate"]')?.addEventListener("change", (e) => {
      if (!e.target.value) return;
      const [y, mo, da] = e.target.value.split("-").map(Number);
      const picked = new Date(y, mo - 1, da);
      const list2 = days.some((x) => +x === +picked) ? days : [...days, picked].sort((a, b) => a - b);
      openPlan(item, { ...opts, days: list2 }, list2.findIndex((x) => +x === +picked));
    });
    const form = sheet().querySelector(".plan-time");
    if (!form) return;
    let dur = dur0;
    const val = (n) => form[n].value === "other" ? form[n + "Free"].value || "" : form[n].value;
    const setVal = (n, t) => {
      const known = HALF.includes(t);
      form[n].value = known ? t : "other";
      form[n + "Free"].value = t;
      form[n + "Free"].hidden = known;
    };
    form.addEventListener("change", (e) => {
      const n = e.target.name.replace("Free", "");
      if (e.target.tagName === "SELECT") {
        form[n + "Free"].hidden = e.target.value !== "other";
        if (e.target.value === "other") {
          form[n + "Free"].value ||= n === "start" ? start0 : toHHMM(toMin(start0) + dur);
          form[n + "Free"].focus();
        }
      }
      if (n === "start" && val("start")) setVal("end", toHHMM(toMin(val("start")) + dur));
      if (n === "end" && val("start") && val("end")) dur = (toMin(val("end")) - toMin(val("start")) + 1440) % 1440 || 1440;
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const s = val("start"), en = val("end");
      if (!s || !en) return toast("Choisir une heure de d\xE9but et de fin.");
      downloadIcs(item, d, s, en);
      sheet().close();
    });
  }
  function downloadIcs(item, d, hhmm, endHHMM) {
    const [h, m] = hhmm.split(":").map(Number);
    const start2 = new Date(d);
    start2.setHours(h, m, 0, 0);
    const dur = (toMin(endHHMM) - toMin(hhmm) + 1440) % 1440 || 1440;
    const end = new Date(start2.getTime() + dur * 6e4);
    const pad2 = (n) => String(n).padStart(2, "0");
    const stamp2 = (x) => `${x.getFullYear()}${pad2(x.getMonth() + 1)}${pad2(x.getDate())}T${pad2(x.getHours())}${pad2(x.getMinutes())}00`;
    const txt = (s) => String(s || "").replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const where = item.address || "";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ILoveNY//Je le cale//FR",
      "BEGIN:VEVENT",
      `UID:${item.id}-${stamp2(start2)}@iloveny`,
      `DTSTAMP:${(/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART:${stamp2(start2)}`,
      `DTEND:${stamp2(end)}`,
      `SUMMARY:${txt(item.name)}`,
      `LOCATION:${txt(where)}`,
      `DESCRIPTION:${txt([item.details, where ? mapsUrl(where) : ""].filter(Boolean).join(" \xB7 "))}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = `${item.id}.ics`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
    toast("Rendez-vous cr\xE9\xE9 : l'ouvrir pour l'ajouter \xE0 l'agenda.");
  }

  // js/agenda.js
  var sheet2 = () => document.getElementById("sheet");
  var MONTHS = ["janvier", "f\xE9vrier", "mars", "avril", "mai", "juin", "juillet", "ao\xFBt", "septembre", "octobre", "novembre", "d\xE9cembre"];
  var KINDS = ["Food", "F\xEAtes, parades & street fairs", "Insolite", "Musique & danse", "Culture", "Lumi\xE8res & saison"];
  var SHORT = { "F\xEAtes, parades & street fairs": "F\xEAtes & parades", "Lumi\xE8res & saison": "Saison" };
  var day = (s) => /* @__PURE__ */ new Date(s + "T12:00:00");
  var today = () => {
    const d = /* @__PURE__ */ new Date();
    d.setHours(12, 0, 0, 0);
    return d;
  };
  var events = () => ref.events || [];
  var onWishChange = null;
  var wished = (id) => (carnet.eventWishes || []).includes(id);
  function nextEdition(e, now = today()) {
    const upcoming = (e.dates || []).filter((d) => day(d.end || d.start) >= now).sort((a, b) => day(a.start) - day(b.start));
    if (upcoming.length) {
      const d = upcoming[0];
      return { sort: day(d.start) < now ? now : day(d.start), label: d.label, confirmed: true, ongoing: day(d.start) <= now, date: d, all: upcoming };
    }
    const m = now.getMonth() + 1;
    const months = [...e.months].sort((a, b) => a - b);
    const next = months.find((x) => x > m) ?? months[0];
    const year = now.getFullYear() + (next > m ? 0 : 1);
    return { sort: new Date(year, next - 1, 15), label: `Prochaine \xE9dition attendue en ${MONTHS[next - 1]} ${year}`, confirmed: false, ongoing: false };
  }
  function whenLine(e, n) {
    if (n.ongoing) return "En ce moment";
    if (n.confirmed) return n.label;
    return `${MONTHS[n.sort.getMonth()]} ${n.sort.getFullYear()} \xB7 date \xE0 confirmer`;
  }
  function gfBadge(e) {
    if (e.gf === "100") return `<span class="badge badge--gf100">100 % GF</span>`;
    if (e.gf === "options") return `<span class="badge badge--gfopt">Options GF</span>`;
    if (e.gf === "confirmer") return `<span class="badge">GF \xE0 v\xE9rifier</span>`;
    if (e.gf === "peu") return `<span class="badge badge--confirm">Peu d'options GF</span>`;
    return "";
  }
  function renderAgendaStrip() {
    const now = today();
    const soon = events().map((e) => ({ e, n: nextEdition(e, now) })).filter(({ n }) => n.confirmed && (n.ongoing || (n.sort - now) / 864e5 <= 45)).sort((a, b) => a.n.sort - b.n.sort).slice(0, 10);
    if (!events().length) return "";
    return `
    <div class="agenda-head">
      <h3 class="strip__title">Bient\xF4t \xE0 New York</h3>
      <button class="btn btn--ghost btn--small" data-agenda="all">Agenda de l'ann\xE9e</button>
    </div>
    <div class="strip" role="list">
      ${soon.map(({ e, n }) => `
        <button class="strip__item event-chip" role="listitem" data-event="${esc(e.id)}">
          <span class="strip__new ${n.ongoing ? "is-now" : ""}">${n.ongoing ? "En ce moment" : esc(shortDate(n.date.start))}</span>
          <span class="strip__name">${esc(e.name)}</span>
          <span class="strip__meta">${esc([SHORT[e.kind] || e.kind, e.free ? "Gratuit" : ""].filter(Boolean).join(" \xB7 "))}</span>
        </button>`).join("") || `<p class="hint">Rien d'annonc\xE9 dans les semaines qui viennent : l'agenda de l'ann\xE9e montre la suite.</p>`}
    </div>`;
  }
  var MON2 = ["janv.", "f\xE9vr.", "mars", "avr.", "mai", "juin", "juil.", "ao\xFBt", "sept.", "oct.", "nov.", "d\xE9c."];
  var shortDate = (s) => {
    const d = day(s);
    return `${d.getDate()} ${MON2[d.getMonth()]}`;
  };
  function openSheet(html, bind2) {
    sheet2().innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">\xD7</button>${html}</div>`;
    sheet2().onclick = (ev) => {
      if (ev.target === sheet2() || ev.target.closest("[data-close]")) return sheet2().close();
      bind2?.(ev);
    };
    if (!sheet2().open) sheet2().showModal();
    sheet2().querySelector(".sheet__inner").scrollTop = 0;
  }
  var FILTERS = [["all", "Tout"], ["wish", "Mes envies"], ["free", "Gratuit"], ["gf", "Options GF"], ...KINDS.map((k) => [k, SHORT[k] || k])];
  function matches(e, f) {
    if (f === "all") return true;
    if (f === "wish") return wished(e.id);
    if (f === "free") return e.free;
    if (f === "gf") return e.gf === "options" || e.gf === "100";
    return e.kind === f;
  }
  function agendaBlocks(filter) {
    const now = today();
    const list2 = events().filter((e) => matches(e, filter));
    const start2 = now.getMonth();
    const blocks = [];
    for (let i = 0; i < 12; i++) {
      const m = (start2 + i) % 12 + 1;
      const year = now.getFullYear() + (start2 + i >= 12 ? 1 : 0);
      const here = list2.filter((e) => e.months.includes(m));
      const point = here.filter((e) => !e.season);
      const season = here.filter((e) => e.season);
      if (!here.length) continue;
      blocks.push(`
      <section class="agenda-month">
        <h3 class="agenda-month__title">${MONTHS[m - 1]} <small>${year}</small></h3>
        <ul class="agenda-list">${point.map((e) => row(e, m, year, now)).join("")}</ul>
        ${season.length ? `<p class="hint agenda-season">Toute la saison : ${season.map((e) => `<button class="linklike" data-event="${esc(e.id)}">${esc(e.name)}</button>`).join(", ")}</p>` : ""}
      </section>`);
    }
    return `
    <div class="chips agenda-chips">${FILTERS.map(([v, l]) => `<button class="chip" data-afilter="${esc(v)}" aria-pressed="${v === filter}">${esc(l)}</button>`).join("")}</div>
    ${blocks.join("") || `<p class="empty">${filter === "wish" ? "Aucune envie not\xE9e : touchez \xAB J'ai envie d'y aller \xBB sur un \xE9v\xE9nement." : "Aucun \xE9v\xE9nement ne correspond."}</p>`}`;
  }
  function openAgenda(filter = "all") {
    openSheet(
      `
    <span class="kicker">Agenda de New York</span>
    <h2 id="sheet-title">Les rendez-vous de l'ann\xE9e</h2>
    <p class="hint">Festivals, f\xEAtes de rue et traditions insolites qui reviennent chaque ann\xE9e. Quand la date n'est pas encore annonc\xE9e, c'est la derni\xE8re \xE9dition qui est indiqu\xE9e.</p>
    ${agendaBlocks(filter)}`,
      (ev) => {
        const f = ev.target.closest("[data-afilter]");
        if (f) return openAgenda(f.dataset.afilter);
        const o = ev.target.closest("[data-event]");
        if (o) return openEvent(o.dataset.event, () => openAgenda(filter));
      }
    );
  }
  var pageFilter = "all";
  function renderAgendaPage() {
    return `
    <h2 class="section-title">Agenda</h2>
    <p class="lede">Festivals, f\xEAtes de rue et traditions qui reviennent chaque ann\xE9e, mois par mois. Quand la date n'est pas encore annonc\xE9e, c'est la derni\xE8re \xE9dition qui est indiqu\xE9e.</p>
    <div id="agenda-page">${agendaBlocks(pageFilter)}</div>`;
  }
  function bindAgendaPage(root) {
    root.querySelector("#agenda-page").onclick = (ev) => {
      const f = ev.target.closest("[data-afilter]");
      if (f) {
        pageFilter = f.dataset.afilter;
        root.querySelector("#agenda-page").innerHTML = agendaBlocks(pageFilter);
        return;
      }
      const o = ev.target.closest("[data-event]");
      if (o) return openEvent(o.dataset.event);
    };
  }
  function row(e, m, year, now) {
    const d = (e.dates || []).find((x) => {
      const s = day(x.start);
      return s.getMonth() + 1 === m && s.getFullYear() === year;
    });
    const n = nextEdition(e, now);
    const thisMonth = m === now.getMonth() + 1 && year === now.getFullYear();
    const when = n.ongoing && thisMonth ? "En ce moment" : d ? d.label.replace(/^Édition \d{4} : /, "") : "Date \xE0 confirmer";
    return `<li><button class="agenda-item" data-event="${esc(e.id)}">
    <span class="agenda-item__when">${esc(when)}</span>
    <span class="pick__name">${wished(e.id) ? "\u2665 " : ""}${esc(e.name)}</span>
    <span class="pick__meta">${esc([SHORT[e.kind] || e.kind, e.zone !== "Partout" ? e.zone.replace(" (103 St)", "") : "Toute la ville", e.free ? "Gratuit" : ""].filter(Boolean).join(" \xB7 "))}</span>
  </button></li>`;
  }
  var fact = (label, html) => html ? `<div class="fact"><div class="fact__label">${label}</div>${html}</div>` : "";
  function openEvent(id, back2) {
    const e = events().find((x) => x.id === id);
    if (!e) return;
    const n = nextEdition(e);
    const url = safeUrl(e.url);
    const dates = n.confirmed ? n.all.map((d) => d.label) : [(e.dates || []).slice(-1)[0]?.label].filter(Boolean);
    openSheet(
      `
    <span class="kicker">${esc(e.kind)}</span>
    <h2 id="sheet-title">${esc(e.name)}</h2>
    <div class="badges">${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : ""}${gfBadge(e)}</div>
    <p class="sheet__desc">${esc(e.desc)}</p>
    <div class="facts">
      ${fact("Quand", `<strong>${esc(whenLine(e, n))}</strong>${dates.filter((x) => x !== whenLine(e, n)).map((x) => `<br>${esc(x)}`).join("")}<br><div class="hint">${bullets(e.pattern)}</div>`)}
      ${fact("O\xF9", bullets(e.where))}
      ${fact("Prix", bullets(e.price))}
      ${fact("Sans gluten", bullets(e.gfNote))}
      ${fact("Le bon plan", bullets(e.tip))}
    </div>
    <div class="btn-row">
      <button class="btn ${wished(e.id) ? "btn--accent" : "btn--ghost"} btn--small" data-wish aria-pressed="${wished(e.id)}">${wished(e.id) ? "\u2665 J'ai envie d'y aller" : "\u2661 J'ai envie d'y aller"}</button>
      <button class="btn btn--primary btn--small" data-ics>\u{1F4C5} Je le cale</button>
      ${e.address ? `<a class="btn btn--ghost btn--small" href="${esc(mapsUrl(e.address))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire</a>` : ""}
      ${url ? `<a class="btn btn--ghost btn--small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Site et programme</a>` : ""}
    </div>
    ${n.confirmed ? "" : `<p class="hint">Les dates de la prochaine \xE9dition sont publi\xE9es en g\xE9n\xE9ral quelques semaines avant : le lien ci-dessus les donne d\xE8s qu'elles sortent.</p>`}
    ${back2 ? `<button class="btn btn--ghost btn--small" data-back>\u2190 Retour \xE0 l'agenda</button>` : ""}`,
      (ev) => {
        if (ev.target.closest("[data-back]")) return back2();
        if (ev.target.closest("[data-wish]")) {
          carnet.eventWishes ||= [];
          carnet.eventWishes = wished(e.id) ? carnet.eventWishes.filter((x) => x !== e.id) : [...carnet.eventWishes, e.id];
          save();
          onWishChange?.();
          return openEvent(id, back2);
        }
        if (ev.target.closest("[data-ics]")) {
          const days = [];
          if (n.confirmed) for (const d of n.all) {
            for (let x = day(d.start); x <= day(d.end || d.start) && days.length < 31; x = new Date(x.getTime() + 864e5)) if (x >= today()) days.push(x);
          }
          return openPlan(
            { id: e.id, name: e.name, address: e.address || String(e.where || "").split("\n")[0], details: [n.label, e.tip, e.url].filter(Boolean).join(" \xB7 ") },
            { days, back: () => openEvent(id, back2), allDay: n.confirmed ? () => downloadIcs2(e, n.date) : null }
          );
        }
      }
    );
  }
  function downloadIcs2(e, d) {
    const ymd2 = (s) => s.replaceAll("-", "");
    const end = new Date(day(d.end || d.start).getTime() + 864e5).toISOString().slice(0, 10);
    const txt = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ILoveNY//Agenda//FR",
      "BEGIN:VEVENT",
      `UID:${e.id}-${ymd2(d.start)}@iloveny`,
      `DTSTAMP:${(/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ymd2(d.start)}`,
      `DTEND;VALUE=DATE:${ymd2(end)}`,
      `SUMMARY:${txt(e.name)}`,
      `LOCATION:${txt(e.address || e.where)}`,
      `DESCRIPTION:${txt(`${d.label}. ${e.tip || ""} ${e.url || ""}`)}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = `${e.id}.ics`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
    toast("Fichier calendrier cr\xE9\xE9 : l'ouvrir pour l'ajouter.");
  }
  function bindAgenda(root) {
    onWishChange = null;
    root.querySelectorAll("[data-agenda]").forEach((b) => b.onclick = () => openAgenda());
    root.querySelectorAll(".strip [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
  }
  function renderEventWishes() {
    const list2 = events().filter((e) => wished(e.id)).map((e) => ({ e, n: nextEdition(e) })).sort((a, b) => a.n.sort - b.n.sort);
    return `
    <section class="panel">
      <h3>Mes envies d'\xE9v\xE9nements</h3>
      ${list2.length ? `<ul class="agenda-list">${list2.map(({ e, n }) => `<li><button class="agenda-item" data-event="${esc(e.id)}">
        <span class="agenda-item__when">${esc(whenLine(e, n))}</span><span class="pick__name">${esc(e.name)}</span></button></li>`).join("")}</ul>` : `<p class="hint">Touchez \xAB J'ai envie d'y aller \xBB sur un \xE9v\xE9nement de l'agenda pour le retrouver ici.</p>`}
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-agenda="all">Ouvrir l'agenda de l'ann\xE9e</button></div>
    </section>`;
  }
  function bindEventWishes(root, rerender) {
    root.querySelectorAll("[data-agenda]").forEach((b) => b.onclick = () => openAgenda());
    root.querySelectorAll(".agenda-list [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
    onWishChange = rerender;
  }

  // js/rubriques.js
  var has = (p, t) => (p.tags || []).includes(t);
  var type = (p, ...list2) => list2.includes(p.placeType);
  var cat = (p, ...list2) => list2.includes(p.category);
  var FOOD = ["service", "gf", "cuisine", "placeType", "zone", "walk", "season", "country", "status"];
  var PLACES = ["placeType", "zone", "season", "country", "status"];
  var FAMILIES = [
    { id: "sortir", title: "Sortir", color: "hibiscus" },
    { id: "decouvrir", title: "D\xE9couvrir", color: "jade" },
    { id: "vivre", title: "Vivre ici", color: "marigold" },
    { id: "soin", title: "Prendre soin de moi", color: "indigo" },
    { id: "visite", title: "Les incontournables", color: "papaya", note: "Pour les amis de passage : ce que font les touristes, \xE0 part de tes rubriques." }
  ];
  var RUBRIQUES = [
    {
      id: "bons-plans",
      fam: "sortir",
      title: "Bons plans new-yorkais",
      lede: "Ce que font les gens d'ici : gospel, stand-up, Central Park mode d'emploi, institutions et petits secrets.",
      groups: PLACES,
      match: (p) => has(p, "Bon plan new-yorkais") || cat(p, "Comme une New-Yorkaise")
    },
    {
      id: "manger",
      fam: "sortir",
      title: "Manger & boire",
      lede: "Restaurants, caf\xE9s, boulangeries, brunchs : on filtre par cuisine, sans gluten ou quartier.",
      groups: FOOD,
      match: (p) => cat(p, "Restaurants & Caf\xE9s") || type(p, "Caf\xE9", "Boulangerie & p\xE2tisserie")
    },
    {
      id: "soir",
      fam: "sortir",
      title: "Sortir le soir",
      lede: "Bars musicaux, salsa, jazz, stand-up et sc\xE8nes ouvertes.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Danse & Musique") && !type(p, "Gospel (culte du dimanche)") || type(p, "Bar musical", "Bar \xE0 cocktails", "Bar", "Bar \xE0 vin", "Stand-up & com\xE9die", "Sc\xE8ne ouverte & r\xE9cits")
    },
    {
      id: "spectacles",
      fam: "sortir",
      title: "Spectacles",
      lede: "Th\xE9\xE2tre, stand-up, op\xE9ra, com\xE9dies musicales, et les loteries et places \xAB rush \xBB pour payer moins : cocher les loteries le matin, tenter TKTS l'apr\xE8s-midi.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Th\xE9\xE2tre & Spectacles")
    },
    {
      id: "cinema",
      fam: "sortir",
      title: "Cin\xE9ma",
      lede: "Salles de quartier, classiques en 35 mm, festivals et d\xEEner pendant le film.",
      groups: ["zone", "country", "status"],
      match: (p) => cat(p, "Cin\xE9ma")
    },
    {
      id: "sport",
      fam: "sortir",
      title: "Sport",
      lede: "Voir un match comme une New-Yorkaise (basket, baseball, avec les bons plans pour payer moins cher) et courir en groupe.",
      groups: ["placeType", "zone", "season", "country", "status"],
      match: (p) => cat(p, "Sport")
    },
    {
      id: "musees",
      fam: "decouvrir",
      title: "Mus\xE9es & art",
      lede: "Mus\xE9es, galeries et la carte IDNYC qui en ouvre une trentaine gratuitement.",
      groups: PLACES,
      match: (p) => cat(p, "Mus\xE9es & Art")
    },
    {
      id: "balades",
      fam: "decouvrir",
      title: "Balades",
      lede: "\xC0 pied, \xE0 v\xE9lo, en ferry ou en train : New York sans voiture.",
      walks: true,
      groups: ["zone", "placeType", "season", "country", "status"],
      match: (p) => cat(p, "Balades & Plages")
    },
    {
      id: "parcs",
      fam: "decouvrir",
      title: "Parcs & plages",
      lede: "Central Park par zones, pique-niques, jardins et plages en m\xE9tro.",
      groups: PLACES,
      match: (p) => type(p, "Parc & jardin", "Plage", "Central Park", "Pique-nique", "Activit\xE9 en plein air")
    },
    {
      id: "escapades",
      fam: "decouvrir",
      title: "Escapades d'un \xE0 trois jours",
      lede: "Sans voiture, en train ou en bus : la vall\xE9e de l'Hudson pour une journ\xE9e, la mer ou la montagne pour un week-end, Philadelphie, Washington ou Boston en trois jours. Chaque fiche donne le trajet depuis 103 St, le budget, quoi faire et quoi r\xE9server.",
      groups: ["placeType", "season", "country", "status"],
      match: (p) => cat(p, "Escapades d'un jour")
    },
    { id: "fetes", fam: "decouvrir", title: "F\xEAtes & rituels", lede: "Les f\xEAtes que vivent les Am\xE9ricains, et comment les New-Yorkais les c\xE9l\xE8brent.", rituals: true },
    {
      id: "quartier",
      fam: "vivre",
      title: "Pr\xE8s de chez moi",
      lede: "Le quotidien autour de 103 St.",
      groups: FOOD,
      match: (p) => p.zone === "East Harlem & UES (103 St)"
    },
    {
      id: "courses",
      fam: "vivre",
      title: "Courses & march\xE9s",
      lede: "Supermarch\xE9s (classiques, pas chers, bio), pharmacies, \xE9piceries du monde et march\xE9s.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Courses & Monde") && !type(p, "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine") || type(p, "March\xE9 & \xE9picerie", "\xC9picerie fine", "Supermarch\xE9", "March\xE9 fermier", "March\xE9 couvert")
    },
    { id: "anglais", fam: "vivre", title: "Anglais", lede: "Flashcards B2 \xE0 C2 : phrasal verbs, idioms, proverbes et collocations, en situation \xE0 New York.", english: true },
    {
      id: "travailler",
      fam: "vivre",
      title: "Travailler dehors",
      lede: "Caf\xE9s et biblioth\xE8ques o\xF9 poser l'ordinateur : wifi, prises, calme.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Travailler") || has(p, "Travailler")
    },
    {
      id: "bien-etre",
      fam: "soin",
      title: "Bien-\xEAtre",
      lede: "Massages (dont massages des pieds), spas, bains, saunas et piscines, avec les bons plans pour payer moins cher.",
      groups: PLACES,
      match: (p) => cat(p, "Spas & Piscines") || type(p, "Appli bon plan")
    },
    {
      id: "beaute",
      fam: "soin",
      title: "Beaut\xE9",
      lede: "Manucure, coiffure, sourcils au fil, \xE9pilation des jambes et des aisselles, et les applis pour payer moins : des adresses fiables et bien not\xE9es.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Beaut\xE9")
    },
    {
      id: "rencontres",
      fam: "soin",
      title: "Rencontres",
      lede: "Se faire des amies : \xE9changes de langues, lectures partag\xE9es, chorale, course en groupe, b\xE9n\xE9volat. Et, \xE0 part et clairement signal\xE9es, des soir\xE9es pour les rencontres amoureuses (tag \xAB Rencontres amoureuses \xBB).",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Rencontres") || has(p, "Rencontres")
    },
    {
      id: "cours",
      fam: "soin",
      title: "Cours & ateliers",
      lede: "Danse (salsa, tango, capoeira, afro), musique et chant, \xE9criture, photo, cuisine, poterie, dessin, gravure, sculpture, boxe, self-d\xE9fense, burlesque, th\xE9\xE2tre pour com\xE9diens confirm\xE9s, italien et portugais, bricolage, prise de parole, plus des lieux insolites autour du f\xE9minisme et de l'histoire des femmes : prix, format et niveau pour chaque cours. Les cours \xAB En s\xE9rie \xBB retrouvent le m\xEAme groupe chaque semaine : c'est l\xE0 que naissent les amiti\xE9s.",
      groups: PLACES,
      match: (p) => cat(p, "Cours & Ateliers") || type(p, "Corps & f\xE9minisme", "Histoire des femmes")
    },
    {
      id: "shopping",
      fam: "soin",
      title: "Shopping",
      lede: "Friperies, librairies, papeteries, cadeaux, grands magasins, d\xE9co et cuisine \xE0 petits prix.",
      groups: PLACES,
      match: (p) => cat(p, "Librairies, Papeterie & Cadeaux") || type(p, "Friperie & vintage", "D\xE9guisements", "March\xE9 aux puces", "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine")
    },
    /* ---- Faire visiter New York : pour les amis de passage (tools/visite.json) ---- */
    { id: "dix-jours", fam: "visite", title: "Dix jours \xE0 New York", lede: "Un programme type pour des amis qui d\xE9couvrent la ville : un quartier par jour, ce qu'il faut r\xE9server et les heures o\xF9 c'est tr\xE8s fr\xE9quent\xE9.", visite: "programme" },
    {
      id: "monuments",
      fam: "visite",
      title: "Monuments & visites",
      lede: "Gratte-ciel, observatoires, ponts, mus\xE9es, cath\xE9drales et universit\xE9s : prix, r\xE9servations et heures creuses.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => has(p, "Incontournable") && !cat(p, "Restaurants & Caf\xE9s", "Sport") && !type(p, "Com\xE9die musicale", "March\xE9 fermier", "March\xE9 couvert", "March\xE9 & \xE9picerie", "March\xE9 aux puces", "Billets & loteries", "\xC9picerie fine")
    },
    { id: "quartiers", fam: "visite", title: "Quartiers \xE0 voir", lede: "Tous les quartiers \xE0 montrer en dix jours, d'apr\xE8s Lonely Planet et le Routard, avec les balades et les adresses du guide.", visite: "quartiers" },
    { id: "balades-archi", fam: "visite", title: "Balades architecturales", lede: "", visite: "archi" },
    {
      id: "comedies-musicales",
      fam: "visite",
      title: "Com\xE9dies musicales",
      lede: "Les grands classiques de Broadway \xE0 l'affiche (d\xE9cembre 2026) : lesquelles r\xE9server longtemps avant, lesquelles tenter au TKTS ou en loterie.",
      groups: ["country", "status"],
      match: (p) => type(p, "Com\xE9die musicale")
    },
    { id: "saisons", fam: "visite", title: "Au fil des saisons", lede: "Ce qu'on fait \xE0 New York selon la saison du s\xE9jour : cin\xE9ma en plein air l'\xE9t\xE9, sapins l'hiver, feuillages l'automne, cerisiers au printemps.", visite: "saisons" },
    {
      id: "pour-amis",
      fam: "visite",
      title: "\xC0 conseiller aux amis",
      lede: "Les bons plans qui ne te concernent pas (cartes jeunes des th\xE9\xE2tres, avec une limite d'\xE2ge \xE0 35 ou 40) et les tables o\xF9 le sans gluten est impossible : \xE0 garder pour les amis.",
      groups: ["zone", "country", "status"],
      match: (p) => has(p, "Pour les amis")
    },
    {
      id: "marches",
      fam: "visite",
      title: "March\xE9s fermiers",
      lede: "Les Greenmarkets de GrowNYC (fruits, l\xE9gumes, fromages des fermes de la r\xE9gion) et les march\xE9s couverts, jour par jour.",
      groups: ["zone", "season", "country", "status"],
      match: (p) => type(p, "March\xE9 fermier", "March\xE9 couvert") || p.id === "r011"
    }
  ];
  for (const r of RUBRIQUES) {
    if (!r.match || r.fam === "visite") continue;
    const m = r.match;
    r.match = (p) => !has(p, "Pour les amis") && m(p);
  }
  for (const r of RUBRIQUES) {
    if (!r.groups) continue;
    r.groups = [.../* @__PURE__ */ new Set(["when", ...r.groups.filter((g) => g !== "status"), "price", "trip", ...r.groups.includes("status") ? ["status"] : []])];
  }
  var rubrique = (id) => RUBRIQUES.find((r) => r.id === id);
  var LOOK = {
    "bons-plans": ["\u{1F5FD}", "Gospel, stand-up, petits secrets d'ici"],
    manger: ["\u{1F35C}", "Restos, caf\xE9s, brunchs, sans gluten"],
    soir: ["\u{1F3B7}", "Jazz, salsa, bars musicaux"],
    spectacles: ["\u{1F3AD}", "Th\xE9\xE2tre, op\xE9ra, loteries et places rush"],
    cinema: ["\u{1F3AC}", "Salles de quartier, 35 mm, festivals"],
    sport: ["\u{1F3C0}", "Matchs pas chers, course en groupe"],
    musees: ["\u{1F5BC}\uFE0F", "Mus\xE9es, galeries, carte IDNYC"],
    balades: ["\u{1F6B6}\u200D\u2640\uFE0F", "\xC0 pied, \xE0 v\xE9lo, en ferry"],
    parcs: ["\u{1F333}", "Central Park, jardins, plages"],
    escapades: ["\u{1F686}", "En train ou en bus, sans voiture"],
    fetes: ["\u{1F389}", "Les f\xEAtes am\xE9ricaines, mois par mois"],
    quartier: ["\u{1F3E0}", "Le quotidien autour de 103 St"],
    courses: ["\u{1F6D2}", "Supermarch\xE9s, pharmacies, \xE9piceries"],
    anglais: ["\u{1F4AC}", "Flashcards B2 \xE0 C2"],
    travailler: ["\u{1F4BB}", "Caf\xE9s et biblioth\xE8ques, wifi, prises"],
    "bien-etre": ["\u{1F486}\u200D\u2640\uFE0F", "Massages, spas, bains, piscines"],
    beaute: ["\u{1F485}", "Manucure, coiffure, \xE9pilation"],
    rencontres: ["\u{1F91D}", "Amiti\xE9s, langues, lecture ; amour \xE0 part"],
    cours: ["\u{1F3A8}", "Danse, musique, photo, poterie, th\xE9\xE2tre"],
    shopping: ["\u{1F6CD}\uFE0F", "Friperies, librairies, d\xE9co"],
    "dix-jours": ["\u{1F5D3}\uFE0F", "Le programme type, jour par jour"],
    monuments: ["\u{1F3D9}\uFE0F", "Prix, r\xE9servations, heures creuses"],
    quartiers: ["\u{1F9ED}", "Les quartiers \xE0 montrer"],
    "balades-archi": ["\u{1F3DB}\uFE0F", "Fa\xE7ades, gratte-ciel, styles"],
    "comedies-musicales": ["\u{1F3A4}", "R\xE9server ou tenter la loterie"],
    saisons: ["\u{1F342}", "Selon la saison du s\xE9jour"],
    marches: ["\u{1F955}", "Greenmarkets, jour par jour"],
    "pour-amis": ["\u{1F381}", "Bons plans pour les autres"]
  };
  function renderGrid() {
    return `
    <section class="rublist" aria-labelledby="rublist-title">
      <h2 class="section-title" id="rublist-title">Mes rubriques</h2>
      <nav class="rublist__jump" aria-label="Aller \xE0 une famille de rubriques">
        ${FAMILIES.map((f) => `<button class="rublist__pill rublist--${f.color}" data-jump="fam-${f.id}">${esc(f.title)}</button>`).join("")}
      </nav>
      ${FAMILIES.map((f) => `
        <section class="rublist__fam rublist--${f.color}" id="fam-${f.id}" aria-labelledby="fam-${f.id}-t">
          <h3 class="rublist__title" id="fam-${f.id}-t">${esc(f.title)}</h3>${f.note ? `<p class="rublist__note">${esc(f.note)}</p>` : ""}
          ${RUBRIQUES.filter((r) => r.fam === f.id).map((r) => {
      const [icon, short] = LOOK[r.id] || ["\u2022", ""];
      return `<a class="rubrow" href="#r-${r.id}" data-rub="${r.id}">
              <span class="rubrow__icon" aria-hidden="true">${icon}</span>
              <span class="rubrow__text"><span class="rubrow__name">${esc(r.title)}</span>${short ? `<span class="rubrow__short">${esc(short)}</span>` : ""}</span>
              <span class="rubrow__chev" aria-hidden="true">\u203A</span>
            </a>`;
    }).join("")}
        </section>`).join("")}
    </section>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-jump]");
    if (!b) return;
    const target = document.getElementById(b.dataset.jump);
    if (!target) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    target.querySelector(".rubrow")?.focus({ preventScroll: true });
  });
  function renderRubStrip(current2) {
    return `<nav class="rubstrip" aria-label="Rubriques">
    <a class="rubstrip__home" href="#accueil" data-rub-home>\u2190 Accueil</a>
    ${RUBRIQUES.map((r) => `<a class="chip rubstrip__chip" href="#r-${r.id}" data-rub="${r.id}" ${r.id === current2 ? 'aria-current="page"' : ""}>${esc(r.title)}</a>`).join("")}
  </nav>`;
  }
  function revealCurrent(root) {
    const cur = root.querySelector('.rubstrip [aria-current="page"]');
    cur?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  var MONTHS2 = ["janvier", "f\xE9vrier", "mars", "avril", "mai", "juin", "juillet", "ao\xFBt", "septembre", "octobre", "novembre", "d\xE9cembre"];
  function rituals() {
    const m = (/* @__PURE__ */ new Date()).getMonth() + 1;
    const dist = (r) => Math.min(...r.months.map((x) => (x - m + 12) % 12));
    return [...ref.rituals || []].sort((a, b) => dist(a) - dist(b));
  }
  function renderRituals() {
    const m = (/* @__PURE__ */ new Date()).getMonth() + 1;
    return `<div class="rituals">${rituals().map((r) => `
    <button class="ritual ${r.months.includes(m) ? "is-now" : ""}" data-ritual="${esc(r.id)}">
      <span class="kicker">${r.months.includes(m) ? "En ce moment \xB7 " : ""}${esc(r.when)}</span>
      <span class="ritual__name">${esc(r.name)}</span>
      <span class="ritual__desc">${esc(r.desc)}</span>
    </button>`).join("")}</div>`;
  }
  function ritualSheet(id) {
    const r = (ref.rituals || []).find((x) => x.id === id);
    if (!r) return "";
    const evs = (r.events || []).map((eid) => (ref.events || []).find((e) => e.id === eid)).filter(Boolean);
    const pls = (r.places || []).map((pid) => ref.places.find((p) => p.id === pid)).filter(Boolean);
    return `
    <span class="kicker">F\xEAtes & rituels \xB7 ${esc(r.when)}</span>
    <h2 id="sheet-title">${esc(r.name)}</h2>
    <p class="sheet__desc">${esc(r.desc)}</p>
    ${r.tips?.length ? `<div class="fact"><div class="fact__label">Comment le vivre</div><ul class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${evs.length ? `<div class="fact"><div class="fact__label">\xC0 l'agenda</div>${evs.map((e) => `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">${esc(nextEdition(e).label || "")}</span></button>`).join("")}</div>` : ""}
    ${pls.length ? `<div class="fact"><div class="fact__label">Adresses</div>${pls.map((p) => `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(p.zone)}</span></button>`).join("")}</div>` : ""}
    <p class="hint">Mois : ${r.months.map((x) => MONTHS2[x - 1]).join(", ")}.</p>`;
  }

  // js/envies.js
  var sheet3 = () => document.getElementById("sheet");
  var SKIP = /* @__PURE__ */ new Set(["Billets & loteries", "Supermarch\xE9", "Supermarch\xE9 pas cher", "Supermarch\xE9 bio", "Pharmacie & droguerie", "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine"]);
  var shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  var done = (p) => Boolean(peek(p.id)?.done);
  var LOW = ["Caf\xE9", "Restaurant", "Bar", "Bar \xE0 vin", "Bar \xE0 cocktails", "Librairie", "Biblioth\xE8que", "Spa & piscine", "Boulangerie & p\xE2tisserie", "Comptoir & street food", "\xC9picerie fine", "Papeterie & cadeaux"];
  var HIGH = ["Plage", "Balade & itin\xE9raire", "Danse & musique live"];
  function energy(p) {
    if (HIGH.includes(p.placeType)) return "haute";
    if (LOW.includes(p.placeType)) return "basse";
    return "moyenne";
  }
  function timeNeeded(p) {
    const far = p.walk103 == null && ["Queens & \xCEles", "Harlem & Bronx"].includes(p.zone) && p.category === "Balades & Plages";
    if (far || p.placeType === "Plage") return "journ\xE9e";
    if (["Mus\xE9e & galerie", "Atelier & cours", "Parc & jardin", "Spa & piscine", "Danse & musique live", "Th\xE9\xE2tre & sc\xE8ne", "Th\xE9\xE2tre immersif", "Cours de th\xE9\xE2tre & impro", "Salle de sport & piscine", "Balade & itin\xE9raire"].includes(p.placeType)) return "demi";
    return "court";
  }
  function minPrice(p) {
    if (p.priceFlags?.free || /🆓|Gratuit/.test(p.price || "")) return 0;
    return p.priceFlags?.min ?? 2;
  }
  function currentSeason(d = /* @__PURE__ */ new Date()) {
    const m = d.getMonth();
    return m <= 1 || m === 11 ? "Hiver" : m <= 4 ? "Printemps" : m <= 7 ? "\xC9t\xE9" : "Automne";
  }
  var SEASON_TYPES = {
    Hiver: ["Mus\xE9e & galerie", "Spa & piscine", "Caf\xE9", "Librairie", "Th\xE9\xE2tre & sc\xE8ne", "Th\xE9\xE2tre immersif", "Boulangerie & p\xE2tisserie", "Danse & musique live"],
    Printemps: ["Parc & jardin", "Balade & itin\xE9raire", "Friperie & vintage", "March\xE9 & \xE9picerie"],
    \u00C9t\u00E9: ["Plage", "Parc & jardin", "Balade & itin\xE9raire", "Spa & piscine"],
    Automne: ["Parc & jardin", "Balade & itin\xE9raire", "Mus\xE9e & galerie", "Caf\xE9"]
  };
  function seasonal() {
    const s = currentSeason();
    const list2 = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && (p.seasons?.includes(s) || (p.tags || []).includes("Nouveau") || !p.seasons?.length && SEASON_TYPES[s].includes(p.placeType)));
    const fresh = list2.filter((p) => (p.tags || []).includes("Nouveau"));
    return { s, list: [...fresh, ...shuffle(list2.filter((p) => !fresh.includes(p)))].slice(0, 10) };
  }
  function renderIntro(d = /* @__PURE__ */ new Date()) {
    let date;
    try {
      date = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long" }).format(d);
    } catch {
      date = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    }
    return `<p class="intro__date">${esc(date.charAt(0).toUpperCase() + date.slice(1))}</p>`;
  }
  var weekShift = 0;
  var tagged = (p, t) => (p.tags || []).includes(t);
  function weekNumber(d = /* @__PURE__ */ new Date()) {
    return Math.floor((d - new Date(2026, 0, 5)) / 6048e5);
  }
  function seeded(list2, seed) {
    let a = seed * 2654435761 >>> 0;
    const rnd = () => {
      a = a + 1831565813 >>> 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return list2.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  }
  function weekPicks() {
    const s = currentSeason();
    const base = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !done(p) && !tagged(p, "Pour les amis") && !tagged(p, "Incontournable") && p.placeType !== "Com\xE9die musicale" && (!p.seasons?.length || p.seasons.includes(s)));
    const learn = base.filter((p) => p.category === "Cours & Ateliers");
    const seed = weekNumber() * 7 + weekShift;
    const groups = [
      ["Apprendre", [...learn.filter((p) => tagged(p, "En s\xE9rie")), ...learn]],
      // les cours en série comptent double
      ["Sortir", base.filter((p) => ["Danse & Musique", "Th\xE9\xE2tre & Spectacles", "Mus\xE9es & Art", "Cin\xE9ma"].includes(p.category))],
      ["Manger", base.filter((p) => p.category === "Restaurants & Caf\xE9s" && canEat(p))]
    ];
    return groups.map(([k, list2], i) => ({ k, p: seeded(list2, seed + i * 101)[0] })).filter((x) => x.p);
  }
  function renderWeek() {
    const picks2 = weekPicks();
    return `<div class="week" id="week">
    <h3 class="strip__title">Cette semaine</h3>
    <div class="week__list">${picks2.map(({ k, p }) => `
      <div class="week__item">
        <button class="pick" data-open="${esc(p.id)}">
          <span class="kicker">${esc(k)} \xB7 ${esc(p.cuisine || p.placeType || p.category)}</span>
          <span class="pick__name">${esc(p.name)}</span>
          <span class="pick__meta">${esc([p.zone, p.walk103 != null ? `\u2248 ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" \xB7 "))}</span>
        </button>
        <button class="btn btn--ghost btn--small week__plan" data-plan="${esc(p.id)}">\u{1F4C5} Je le cale</button>
      </div>`).join("")}</div>
    <button class="linklike week__again" data-week-again>Trois autres id\xE9es</button>
  </div>`;
  }
  function plan(id) {
    const p = allPlaces().find((x) => x.id === id);
    if (p) openPlan({ id: p.id, name: p.name, address: p.address, hours: p.hours, details: [p.hours, p.booking].filter(Boolean).join(" \xB7 ") });
  }
  function renderEnvies() {
    const { s, list: list2 } = seasonal();
    return `
    <section class="envies" aria-labelledby="envies-title">
      <h2 class="section-title" id="envies-title">Envie de quoi ?</h2>
      <div class="envies__grid">
        <button class="envie envie--marigold" data-envie="tonight"><span class="envie__t">Ce soir \xB7 ce week-end</span><span class="envie__s">3 questions, 3 id\xE9es</span></button>
        <button class="envie envie--hibiscus" data-envie="quand"><span class="envie__t">Quel jour, quelle heure ?</span><span class="envie__s">Jour, moment, envie : ce qui est ouvert</span></button>
        <button class="envie envie--jade" data-envie="near"><span class="envie__t">Autour de moi</span><span class="envie__s">\xC0 moins de 15 min \xE0 pied</span></button>
        <button class="envie envie--indigo" data-envie="friends"><span class="envie__t">Amis de passage</span><span class="envie__s">Une s\xE9lection \xE0 partager</span></button>
      </div>
      ${renderWeek()}
      ${renderAgendaStrip()}
      <h3 class="strip__title">De saison \xB7 ${esc(s.toLowerCase())}</h3>
      <div class="strip" role="list">
        ${list2.map((p) => `
          <button class="strip__item" role="listitem" data-open="${esc(p.id)}">
            ${(p.tags || []).includes("Nouveau") ? `<span class="strip__new">Nouveau</span>` : ""}
            <span class="strip__name">${esc(p.name)}</span>
            <span class="strip__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc(p.cuisine || p.placeType || p.category)}</span>
          </button>`).join("")}
      </div>
    </section>`;
  }
  function openSheet2(html, bind2) {
    sheet3().innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">\xD7</button>${html}</div>`;
    sheet3().onclick = (e) => {
      if (e.target === sheet3() || e.target.closest("[data-close]")) return sheet3().close();
      bind2?.(e);
    };
    if (!sheet3().open) sheet3().showModal();
  }
  function miniCard(p) {
    const fresh = !done(p);
    return `<button class="pick" data-open="${esc(p.id)}">
    <span class="kicker">${esc(p.placeType || p.category)}${fresh ? " \xB7 jamais test\xE9" : ""}</span>
    <span class="pick__name">${esc(p.name)}</span>
    <span class="pick__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc([p.cuisine, p.zone, p.walk103 != null ? `\u2248 ${p.walk103} min de 103 St` : ""].filter(Boolean).join(" \xB7 "))}</span>
  </button>`;
  }
  var Q = [
    ["energy", "Niveau d'\xE9nergie", [["basse", "Basse : cocon"], ["moyenne", "Moyenne : on bouge un peu"], ["haute", "Haute : on y va !"]]],
    ["time", "Temps disponible", [["court", "1 \xE0 2 h"], ["demi", "Une demi-journ\xE9e"], ["journ\xE9e", "Toute la journ\xE9e"]]],
    ["budget", "Budget", [["0", "Gratuit"], ["1", "Petit budget"], ["9", "On se fait plaisir"]]]
  ];
  function tonight(answers = {}) {
    const step = Q.findIndex(([k]) => !(k in answers));
    if (step >= 0) {
      const [k, label, opts] = Q[step];
      return openSheet2(
        `
      <span class="kicker">Question ${step + 1} sur 3</span>
      <h2 id="sheet-title">${esc(label)}</h2>
      <div class="choices">${opts.map(([v, l]) => `<button class="choice" data-k="${k}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>`,
        (e) => {
          const b = e.target.closest("[data-k]");
          if (b) tonight({ ...answers, [b.dataset.k]: b.dataset.v });
        }
      );
    }
    const order = { court: 0, demi: 1, journ\u00E9e: 2 };
    const pool2 = allPlaces().filter((p) => !SKIP.has(p.placeType) && p.pins?.length && energy(p) === answers.energy && order[timeNeeded(p)] <= order[answers.time] && minPrice(p) <= Number(answers.budget));
    const wide = pool2.length >= 3 ? pool2 : allPlaces().filter((p) => !SKIP.has(p.placeType) && p.pins?.length && minPrice(p) <= Number(answers.budget) && order[timeNeeded(p)] <= order[answers.time]);
    const fresh = shuffle(wide.filter((p) => !done(p)));
    const seen = shuffle(wide.filter(done));
    const picks2 = [];
    const types = /* @__PURE__ */ new Set();
    for (const p of [...fresh, ...seen]) {
      if (picks2.length === 3) break;
      if (types.has(p.placeType) && picks2.length < 2) continue;
      picks2.push(p);
      types.add(p.placeType);
    }
    openSheet2(
      `
    <span class="kicker">Trois id\xE9es</span>
    <h2 id="sheet-title">Et pourquoi pas\u2026</h2>
    <div class="picks">${picks2.map(miniCard).join("") || `<p class="empty">Rien ne colle exactement : un autre tirage changera la donne.</p>`}</div>
    <div class="btn-row">
      <button class="btn btn--accent btn--small" data-again>Trois autres id\xE9es</button>
      <button class="btn btn--ghost btn--small" data-restart>Changer les r\xE9ponses</button>
    </div>`,
      (e) => {
        if (e.target.closest("[data-again]")) return tonight(answers);
        if (e.target.closest("[data-restart]")) return tonight({});
        const o = e.target.closest("[data-open]");
        if (o) openPlace(o.dataset.open);
      }
    );
  }
  var toSearch = () => {
  };
  function quand() {
    toSearch();
  }
  function minutesFrom(lat, lng, p) {
    return Math.min(...p.pins.map((x) => {
      const dn = (x.lat - lat) * 111e3, de = (x.lng - lng) * 111e3 * Math.cos(lat * Math.PI / 180);
      return Math.round(Math.hypot(dn, de) * 1.3 / 80);
    }));
  }
  function near(origin) {
    if (!origin) {
      openSheet2(
        `<span class="kicker">Autour de moi</span><h2 id="sheet-title">O\xF9 \xEAtes-vous ?</h2>
      <p>La position reste sur ce t\xE9l\xE9phone : le calcul des distances se fait ici, rien n'est envoy\xE9.</p>
      <div class="choices">
        <button class="choice" data-geo>Utiliser ma position</button>
        <button class="choice" data-home>Partir de la station 103 St</button>
      </div>`,
        (e) => {
          if (e.target.closest("[data-home]")) return near({ lat: 40.7906, lng: -73.9475, label: "la station 103 St" });
          if (!e.target.closest("[data-geo]")) return;
          if (!navigator.geolocation) return toast("Position indisponible sur cet appareil.");
          toast("Recherche de la position\u2026");
          navigator.geolocation.getCurrentPosition(
            (pos) => near({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "votre position" }),
            () => toast("Position refus\xE9e ou indisponible : essayez \xAB Partir de la station 103 St \xBB."),
            { enableHighAccuracy: false, timeout: 1e4, maximumAge: 3e5 }
          );
        }
      );
      return;
    }
    const list2 = allPlaces().filter((p) => p.pins?.length && !SKIP.has(p.placeType)).map((p) => ({ p, m: minutesFrom(origin.lat, origin.lng, p) })).filter((x) => x.m <= 15).sort((a, b) => a.m - b.m);
    openSheet2(
      `<span class="kicker">Autour de ${esc(origin.label)}</span>
    <h2 id="sheet-title">\xC0 moins de 15 min \xE0 pied</h2>
    <p class="hint">Horaires affich\xE9s pour v\xE9rifier avant d'y aller ; les temps de marche sont approximatifs.</p>
    <ul class="near">${list2.map(({ p, m }) => `
      <li><button class="near__item" data-open="${esc(p.id)}">
        <span class="near__min">${m}<small>min</small></span>
        <span><span class="pick__name">${esc(p.name)}</span>
        <span class="pick__meta">${esc([p.cuisine || p.placeType, done(p) ? "d\xE9j\xE0 fait" : "jamais test\xE9"].filter(Boolean).join(" \xB7 "))}</span>
        ${p.hours ? `<span class="hint">${esc(p.hours)}</span>` : ""}</span>
      </button></li>`).join("") || `<li class="empty">Rien \xE0 moins de 15 min ici : la vue Carte montre les adresses les plus proches.</li>`}</ul>`,
      (e) => {
        const o = e.target.closest("[data-open]");
        if (o) openPlace(o.dataset.open);
      }
    );
  }
  function isFriendPick(id) {
    return carnet.friends?.includes(id);
  }
  function toggleFriendPick(id) {
    carnet.friends ||= [];
    carnet.friends = isFriendPick(id) ? carnet.friends.filter((x) => x !== id) : [...carnet.friends, id];
    save();
  }
  function friends() {
    carnet.friends ||= [];
    const all = allPlaces();
    const chosen = carnet.friends.map((id) => all.find((p) => p.id === id)).filter(Boolean);
    const ideas = all.filter((p) => !isFriendPick(p.id) && (p.tags || []).some((t) => ["Amis en visite", "Typique NY", "Entre amis", "Entre potes", "Jazz", "Th\xE9\xE2tre"].includes(t))).slice(0, 8);
    openSheet2(
      `<span class="kicker">Amis de passage</span>
    <h2 id="sheet-title">La s\xE9lection \xE0 partager</h2>
    <p class="hint">Ajoutez un lieu depuis sa fiche (\xAB Pour les amis de passage \xBB) ou ci-dessous.</p>
    <ul class="link-list">${chosen.map((p) => `<li><span>${esc(p.name)}</span><button class="btn btn--ghost btn--small" data-del="${esc(p.id)}" aria-label="Retirer">\xD7</button></li>`).join("") || `<li class="hint">S\xE9lection vide pour l'instant.</li>`}</ul>
    ${chosen.length ? `<div class="btn-row"><button class="btn btn--primary btn--small" data-share>Partager la s\xE9lection</button><button class="btn btn--ghost btn--small" data-copy>Copier le texte</button></div>` : ""}
    <h3 class="strip__title">Id\xE9es qui plaisent aux visiteurs</h3>
    <div class="choices">${ideas.map((p) => `<button class="choice choice--small" data-add="${esc(p.id)}">+ ${esc(p.name)}</button>`).join("")}</div>`,
      (e) => {
        const add = e.target.closest("[data-add]"), del = e.target.closest("[data-del]");
        if (add || del) {
          toggleFriendPick((add || del).dataset.add || (add || del).dataset.del);
          return friends();
        }
        const text = chosen.map((p) => `\u2022 ${p.name}${p.address ? ` : ${p.address}` : ""}
  ${mapsUrl(p.mapsQuery || p.address || p.name)}`).join("\n");
        if (e.target.closest("[data-share]")) return shareText({ title: "Mes adresses New York", text });
        if (e.target.closest("[data-copy]")) return copyText("Mes adresses New York\n" + text, "S\xE9lection copi\xE9e");
      }
    );
  }
  function renderPassport() {
    const all = allPlaces();
    const doneList = all.filter(done);
    const stamps = ZONES.map((z) => {
      const here = doneList.filter((p) => p.zone === z);
      return `<div class="stamp ${here.length ? "is-inked" : ""}">
      <span class="stamp__name">${esc(z.replace(" (103 St)", ""))}</span>
      ${here.length ? `<span class="stamp__places">${here.slice(0, 3).map((p) => esc(p.name.split(" (")[0])).join(" \xB7 ")}</span>` : ""}
    </div>`;
    }).join("");
    const codesOf = (p) => p.country === "INTL" ? [] : countryCodes(p.country).filter((c) => c !== "US");
    const countries = [...new Set(ref.places.flatMap(codesOf))];
    const flags = countries.map((c) => {
      const got = doneList.some((p) => codesOf(p).includes(c));
      return `<span class="passport__flag ${got ? "is-inked" : ""}" >${flagSvg(c)}<small>${esc(COUNTRIES[c]?.name || c)}</small></span>`;
    }).join("");
    return `
    <section class="panel passport">
      <h3>Passeport de New York</h3>
      <p class="hint">Un tampon s'imprime quand une adresse du quartier est marqu\xE9e \xAB d\xE9j\xE0 fait \xBB.</p>
      <div class="stamps">${stamps}</div>
      <h3>Le tour du monde \xE0 table</h3>
      <div class="passport__flags">${flags}</div>
    </section>`;
  }
  var openPlace = () => {
  };
  function bindEnvies(root, open, search) {
    openPlace = open;
    if (search) toSearch = search;
    bindAgenda(root);
    root.querySelectorAll("[data-envie]").forEach((b) => b.onclick = () => ({ tonight, quand, near, friends })[b.dataset.envie]());
    const week = root.querySelector("#week");
    if (week) week.addEventListener("click", (e) => {
      const pl = e.target.closest("[data-plan]");
      if (pl) return plan(pl.dataset.plan);
      if (e.target.closest("[data-week-again]")) {
        weekShift += 1;
        week.outerHTML = renderWeek();
        bindEnvies(root, openPlace, toSearch);
      }
    });
  }

  // js/quand.js
  function nyParts(d = /* @__PURE__ */ new Date()) {
    try {
      const o = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).formatToParts(d).map((x) => [x.type, x.value]));
      return { y: +o.year, m: +o.month, d: +o.day, min: +o.hour % 24 * 60 + +o.minute };
    } catch {
      return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }
  var WEEK = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function nextDays2() {
    const t = nyParts();
    return [...Array(7)].map((_, i) => {
      const date = new Date(t.y, t.m - 1, t.d + i, 12);
      const name = WEEK[date.getDay()];
      const label = i === 0 ? `Aujourd'hui \xB7 ${name}` : i === 1 ? `Demain \xB7 ${name}` : `${name.charAt(0).toUpperCase() + name.slice(1)} ${date.getDate()}`;
      return { date, wd: (date.getDay() + 6) % 7, label };
    });
  }
  var MOMENTS = [
    ["matin", "Matin", "8h-11h30", 480, 690],
    ["midi", "Midi", "11h30-14h30", 690, 870],
    ["aprem", "Apr\xE8s-midi", "14h30-18h", 870, 1080],
    ["soir", "Soir", "18h-22h", 1080, 1320],
    ["tard", "Tard", "apr\xE8s 22h", 1320, 1500]
  ];
  function momentNow() {
    const { min } = nyParts();
    const m = MOMENTS.find(([, , , a, b]) => min >= a && min < b);
    return m ? m[0] : min < 480 ? "matin" : "tard";
  }
  var svc = (p, s) => (p.services || []).includes(s);
  var inRub = (id) => (p) => rubrique(id)?.match?.(p);
  var WHATS = [
    ["brunch", "\u{1F95E} Brunch", (p) => svc(p, "Brunch")],
    ["resto", "\u{1F35C} D\xE9jeuner, d\xEEner", (p) => svc(p, "Resto")],
    ["cafe", "\u2615 Caf\xE9, go\xFBter", (p) => svc(p, "Caf\xE9") || p.placeType === "Boulangerie & p\xE2tisserie"],
    ["verre", "\u{1F378} Un verre", (p) => svc(p, "Bar") || ["Bar", "Bar \xE0 vin", "Bar \xE0 cocktails"].includes(p.placeType)],
    ["balade", "\u{1F6B6}\u200D\u2640\uFE0F Balade", (p) => p.category === "Balades & Plages" || ["Quartier & rue", "Point de vue"].includes(p.placeType), true],
    ["parc", "\u{1F333} Parc, jardin", inRub("parcs")],
    ["musee", "\u{1F5BC}\uFE0F Mus\xE9e, expo", (p) => p.category === "Mus\xE9es & Art" || p.placeType === "Mus\xE9e & galerie"],
    ["spectacle", "\u{1F3AD} Spectacle", (p) => p.category === "Th\xE9\xE2tre & Spectacles" || ["Stand-up & com\xE9die", "Sc\xE8ne ouverte & r\xE9cits"].includes(p.placeType)],
    ["musique", "\u{1F3B7} Musique, danse", inRub("soir")],
    ["cinema", "\u{1F3AC} Cin\xE9ma", (p) => p.category === "Cin\xE9ma"],
    ["soin", "\u{1F486}\u200D\u2640\uFE0F Bien-\xEAtre, beaut\xE9", (p) => inRub("bien-etre")(p) || inRub("beaute")(p)],
    ["shopping", "\u{1F6CD}\uFE0F Shopping", inRub("shopping")],
    ["cours", "\u{1F3A8} Cours, atelier", inRub("cours")],
    ["travail", "\u{1F4BB} Travailler dehors", inRub("travailler")],
    ["rencontres", "\u{1F91D} Rencontres", inRub("rencontres")]
  ];
  var DAYS = { lun: 0, mar: 1, mer: 2, jeu: 3, ven: 4, sam: 5, dim: 6 };
  var DAY = "(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?)\\.?(?![a-z\xE9\xFB])";
  var DAYS_PART = `(?:tous les jours|tlj|7 ?j ?/ ?7|${DAY}(?:\\s*(?:-|&|et|,|au)\\s*${DAY})*)`;
  var TIME = "(\\d{1,2})h(\\d{2})?|(minuit|midi)";
  var SEG = new RegExp(`(${DAYS_PART})\\s*[,:]?\\s*(?:de\\s+)?(?:${TIME})\\s*(?:-|\xE0)\\s*(?:${TIME})`, "gi");
  var CLOSED = new RegExp(`ferm[\xE9e]s?\\s+(?:le\\s+)?(${DAY}(?:\\s*(?:-|&|et|,)\\s*${DAY})*)`, "gi");
  var DAY_TOKEN = new RegExp(`(${DAY})(?:\\s*(-|au)\\s*(${DAY}))?`, "gi");
  function daysOf(txt) {
    const t = txt.toLowerCase();
    if (/tous les jours|tlj|7 ?j/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
    const out = /* @__PURE__ */ new Set();
    for (const m of t.matchAll(DAY_TOKEN)) {
      const a = DAYS[m[1].slice(0, 3)], b = m[3] ? DAYS[m[3].slice(0, 3)] : a;
      for (let i = a; ; i = (i + 1) % 7) {
        out.add(i);
        if (i === b) break;
      }
    }
    return [...out];
  }
  var minutesOf = (h, mm, word) => word ? word.toLowerCase() === "midi" ? 720 : 1440 : +h * 60 + (+mm || 0);
  function parseHoursText(text) {
    const s = String(text || "");
    if (!s || /ferm[ée] (?:temporairement|définitivement)|temporarily closed/i.test(s)) return null;
    const week = {};
    for (const m of s.matchAll(SEG)) {
      let a = minutesOf(m[2], m[3], m[4]), b = minutesOf(m[5], m[6], m[7]);
      if (b <= a) b += 1440;
      for (const d of daysOf(m[1])) (week[d] ||= []).push([a, b]);
    }
    for (const m of s.matchAll(CLOSED)) for (const d of daysOf(m[1])) delete week[d];
    return Object.keys(week).length ? week : null;
  }
  var OUTDOOR = ["Parc & jardin", "Central Park", "Pique-nique", "Balade & itin\xE9raire", "Quartier & rue", "Point de vue", "Plage", "Activit\xE9 en plein air"];
  function typeRule(p, wd, mom) {
    const t = p.placeType, day2 = ["matin", "midi", "aprem"].includes(mom);
    if (OUTDOOR.includes(t)) return day2 ? "en journ\xE9e, acc\xE8s libre" : null;
    if (["Th\xE9\xE2tre & sc\xE8ne", "Th\xE9\xE2tre immersif", "Com\xE9die musicale"].includes(t)) {
      if (mom === "soir" && wd !== 0) return "repr\xE9sentations du mardi au dimanche soir";
      if (mom === "aprem" && (wd >= 5 || wd === 2 && t === "Com\xE9die musicale")) return "matin\xE9e le week-end";
      return null;
    }
    if (t === "Stand-up & com\xE9die") return mom === "soir" || mom === "tard" ? "spectacles chaque soir" : null;
    if (t === "Bar musical" || t === "Danse & musique live") return mom === "soir" || mom === "tard" ? "musique le soir" : null;
    if (p.category === "Cin\xE9ma") return ["midi", "aprem", "soir"].includes(mom) ? "s\xE9ances tous les jours" : null;
    if (t === "Gospel (culte du dimanche)") return wd === 6 && (mom === "matin" || mom === "midi") ? "office du dimanche matin" : null;
    return void 0;
  }
  function overlap(week, wd, a, b) {
    const slots = [...week[wd] || [], ...(week[(wd + 6) % 7] || []).filter(([, e]) => e > 1440).map(([s, e]) => [s - 1440, e - 1440])];
    return slots.reduce((n, [s, e]) => n + Math.max(0, Math.min(b, e) - Math.max(a, s)), 0);
  }
  function availability(p, wd, mom) {
    const [, , , a, b] = MOMENTS.find(([k]) => k === mom);
    const need = Math.min(60, b - a);
    if (p.openHours && typeof p.openHours === "object") {
      return overlap(p.openHours, wd, a, b) >= need ? { level: "open" } : { level: "closed" };
    }
    if (/ferm[ée] (?:temporairement|définitivement)/i.test(p.hours || "")) return { level: "closed" };
    const txt = parseHoursText(p.hours);
    if (txt && !/selon|variable/i.test(p.hours)) return overlap(txt, wd, a, b) >= need ? { level: "likely", why: "d'apr\xE8s les horaires de la fiche" } : { level: "closed" };
    const r = typeRule(p, wd, mom);
    if (r) return { level: "likely", why: r };
    if (r === null) return { level: "closed" };
    if (txt) return overlap(txt, wd, a, b) >= need ? { level: "likely", why: "d'apr\xE8s les horaires de la fiche" } : { level: "check" };
    return { level: "check" };
  }
  var PRICES = [["all", "Tous les prix"], ["free", "Gratuit"], ["1", "$ petit budget"], ["2", "Jusqu'\xE0 $$"]];
  var TRIPS = [["all", "Peu importe"], ["15", "\u2264 15 min"], ["30", "\u2264 30 min"], ["45", "\u2264 45 min"]];
  var NO_BOOKING = /sans réserv|pas de réserv|walk-in|accès libre|entrée libre|pas besoin de réserv|sans rendez|premier arrivé|libre accès/i;
  var MUST_BOOK = /obligatoire|indispensable|uniquement sur réservation|sur rendez-vous/i;
  var SOLO_TYPES = ["Caf\xE9", "Mus\xE9e & galerie", "Librairie", "Biblioth\xE8que", "Spa & piscine", "Balade & itin\xE9raire", "Parc & jardin", "Central Park", "Boulangerie & p\xE2tisserie", "Papeterie & cadeaux", "Friperie & vintage", "Massage", "Massage des pieds", "Manucure"];
  var FRIENDS_TYPES = ["Bar musical", "Bar \xE0 cocktails", "Bar", "Bar \xE0 vin", "Stand-up & com\xE9die", "Pique-nique", "Danse & musique live", "Com\xE9die musicale", "Match de basket", "Match de baseball", "Th\xE9\xE2tre immersif"];
  var has2 = (p, ...t) => (p.tags || []).some((x) => t.includes(x));
  var solo = (p) => has2(p, "Seule", "Cocon", "Travailler") || SOLO_TYPES.includes(p.placeType) || p.category === "Cours & Ateliers" || p.category === "Cin\xE9ma" || p.category === "Travailler";
  var friends2 = (p) => has2(p, "Entre amies", "Entre amis", "Amis en visite", "Amis de passage", "Soir\xE9e") || FRIENDS_TYPES.includes(p.placeType) || (p.services || []).some((x) => x === "Resto" || x === "Bar" || x === "Brunch");
  var noBooking = (p) => NO_BOOKING.test(p.booking || "") && !MUST_BOOK.test(p.booking || "");
  function keep(p, { zone = "all", price = "all", trip = "all", inout = "all", who = "all", nobook = false, eat = false }) {
    if (inout === "in" && p.shelter !== "abri") return false;
    if (inout === "out" && !["dehors", "mixte"].includes(p.shelter)) return false;
    if (who === "solo" && !solo(p)) return false;
    if (who === "friends" && !friends2(p)) return false;
    if (nobook && !noBooking(p)) return false;
    if (eat && (p.services?.length || p.category === "Restaurants & Caf\xE9s") && !canEat(p)) return false;
    if (zone !== "all" && p.zone !== zone) return false;
    if (price === "free" && !isFree(p)) return false;
    if (price !== "all" && price !== "free" && !(isFree(p) || (p.priceFlags?.min ?? 9) <= Number(price))) return false;
    if (trip !== "all") {
      const t = travel(p);
      if (!t || t.min > Number(trip)) return false;
    }
    return true;
  }
  var keepExtra = keep;
  function matchWhats(p, whats) {
    if (!whats?.length) return true;
    return WHATS.some(([k, , fn]) => whats.includes(k) && fn(p));
  }
  var RANK = { open: 3, likely: 2, check: 1, closed: 0 };
  function availabilityOn(p, dayIdx, mom) {
    const day2 = nextDays2()[Number(dayIdx)];
    if (!day2) return { level: "open" };
    if (p.seasons?.length && !p.seasons.includes(currentSeason(day2.date))) return { level: "closed" };
    if (mom && mom !== "all") return availability(p, day2.wd, mom);
    let best = { level: "closed" };
    for (const [k] of MOMENTS.slice(0, 4)) {
      const a = availability(p, day2.wd, k);
      if (RANK[a.level] > RANK[best.level]) best = a;
      if (best.level === "open") break;
    }
    return best;
  }
  function eventsOn(dayIdx) {
    const day2 = nextDays2()[Number(dayIdx)];
    if (!day2) return [];
    const d = day2.date, iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return (ref.events || []).filter((e) => (e.dates || []).some((x) => x.start <= iso && iso <= (x.end || x.start)));
  }

  // js/filters.js
  var GROUPS = {
    service: { label: "Brunch, caf\xE9, resto, bar", options: [["all", "Tous"], ...SERVICES.map((s) => [s, s])] },
    gf: { label: "Sans gluten", options: [["all", "Tous"], ["100", "100 % GF"], ["options", "Options GF s\xFBres"]] },
    zone: { label: "Quartier", options: [["all", "Tous"], ...ZONES.map((z) => [z, z])] },
    category: { label: "Cat\xE9gorie / Occasion", options: [["all", "Tous"], ...CATEGORIES.map((c) => [c, c])] },
    cuisine: { label: "Type de cuisine", dynamic: "cuisine" },
    placeType: { label: "Type de lieu", dynamic: "placeType" },
    country: { label: "Pays", dynamic: "country" },
    walk: { label: "\xC0 pied de 103 St", options: [["all", "Peu importe"], ["5", "\u2264 5 min"], ["10", "\u2264 10 min"], ["15", "\u2264 15 min"]] },
    season: { label: "Saison", options: [["all", "Toute l'ann\xE9e"], ...SEASONS.map((s) => [s, s])] },
    /* v2.24 : « Affiner » (venus de « Quel jour, quelle heure ? ») */
    price: { label: "Prix", lazy: () => PRICES },
    trip: { label: "Trajet depuis 103 St (estim\xE9)", lazy: () => TRIPS },
    inout: { label: "Dedans ou dehors", options: [["all", "Peu importe"], ["in", "\u2602 Dedans, \xE0 l'abri"], ["out", "\u2600 Dehors"]] },
    who: { label: "Avec qui", options: [["all", "Peu importe"], ["solo", "Seule"], ["friends", "Avec des amis"]] },
    status: {
      label: "Mon carnet",
      options: [["all", "Tous"], ["todo", "\xC0 faire"], ["done", "D\xE9j\xE0 fait"], ["five", "5 \xE9toiles"], ["mine", "Ajout\xE9es par moi"], ["photo", "Avec photo"]]
    }
  };
  var canEat = (p) => p.gf === "100" || p.gf === "options";
  var isFree = (p) => Boolean(p.priceFlags?.free) || /🆓|gratuit/i.test(p.price || "") || (p.tags || []).includes("Gratuit");
  function options(g, places) {
    const def = GROUPS[g];
    if (def.lazy) return def.lazy();
    if (!def.dynamic) return def.options;
    if (g === "country") {
      const counts2 = /* @__PURE__ */ new Map(), names = /* @__PURE__ */ new Map();
      for (const p of places) for (const [c, n] of filterCountries(p.country)) {
        counts2.set(c, (counts2.get(c) || 0) + 1);
        names.set(c, n);
      }
      const sorted2 = [...counts2].sort((a, b) => b[1] - a[1] || names.get(a[0]).localeCompare(names.get(b[0]), "fr"));
      return [["all", "Tous"], ...sorted2.map(([c]) => [c, names.get(c), c === "INTL" ? null : c])];
    }
    const counts = /* @__PURE__ */ new Map();
    for (const p of places) if (p[def.dynamic]) counts.set(p[def.dynamic], (counts.get(p[def.dynamic]) || 0) + 1);
    const flagOf = new Map(ref.places.filter((p) => p.country && p.cuisine).map((p) => [p.cuisine, p.country]));
    const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
    return [["all", "Tous"], ...sorted.map(([v]) => [v, v, def.dynamic === "cuisine" ? flagOf.get(v) : null])];
  }
  function initialFilters() {
    return { q: "", service: "all", gf: "all", zone: "all", category: "all", cuisine: "all", placeType: "all", country: "all", walk: "all", season: "all", status: "all", kind: "all", day: "all", mom: "all", whats: [], price: "all", trip: "all", inout: "all", who: "all", nobook: false, unsure: false, fav: false, rain: false, openNow: false, free: false, canEat: false, open: false, view: "list" };
  }
  var norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function applyFilters(places, f) {
    const q = norm(f.q);
    return places.filter((p) => {
      const mine = peek(p.id);
      if (f.service && f.service !== "all" && !(p.services || []).includes(f.service)) return false;
      if (f.gf !== "all" && p.gf !== f.gf) return false;
      if (f.zone !== "all" && !matchHood(p, f.zone)) return false;
      if (f.category !== "all" && p.category !== f.category) return false;
      if (f.cuisine !== "all" && p.cuisine !== f.cuisine) return false;
      if (f.placeType !== "all" && p.placeType !== f.placeType) return false;
      if (f.country && f.country !== "all" && !filterCountries(p.country).some(([c]) => c === f.country)) return false;
      if (f.walk !== "all" && !(p.walk103 != null && p.walk103 <= Number(f.walk))) return false;
      if (f.season !== "all" && p.seasons?.length && !p.seasons.includes(f.season)) return false;
      if (f.fav && !isFav(p.id)) return false;
      if (f.rain && p.shelter !== "abri") return false;
      if (f.free && !isFree(p)) return false;
      if (f.canEat && !canEat(p)) return false;
      if (f.openNow && isOpenNow(p) !== true) return false;
      if (f.whats?.length && !matchWhats(p, f.whats)) return false;
      if (f.price && f.price !== "all" || f.trip && f.trip !== "all" || f.inout && f.inout !== "all" || f.who && f.who !== "all" || f.nobook) {
        if (!keepExtra(p, { price: f.price, trip: f.trip, inout: f.inout, who: f.who, nobook: f.nobook })) return false;
      }
      if (f.day && f.day !== "all") {
        const lv = availabilityOn(p, f.day, f.mom).level;
        if (lv === "closed" || lv === "check" && !f.unsure) return false;
      }
      switch (f.status) {
        case "todo":
          if (mine?.done) return false;
          break;
        case "done":
          if (!mine?.done) return false;
          break;
        case "five":
          if (mine?.rating !== 5) return false;
          break;
        case "mine":
          if (!p.isMine) return false;
          break;
        case "photo":
          if (!mine?.photos?.length) return false;
          break;
      }
      if (q) {
        const hay = norm([p.name, p.zone, hoodLabel(p), p.category, (p.services || []).join(" "), p.cuisine, p.placeType, p.address, p.about, p.desc, (p.tags || []).join(" "), (p.plan || []).join(" "), mine?.note].join(" "));
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }
  var PRACTICAL = [
    ["free", "Gratuit"],
    ["nobook", "Sans r\xE9servation"],
    ["canEat", "Sans gluten s\xFBr"],
    ["fav", "\u2665 Favoris"]
  ];
  var PAIRS = { inout: [["in", "\u2602 Dedans"], ["out", "\u2600 Dehors"]], who: [["solo", "Seule"], ["friends", "Avec des amis"]] };
  var shortDay = (d, i) => i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : d.label.replace(/^([A-Za-zéû]{3})[a-zéû]*/, "$1.");
  var chip = (attrs, label, on2) => `<button class="chip" ${attrs} aria-pressed="${on2}">${esc(label)}</button>`;
  var labelOf = (g, v, places) => (options(g, places).find(([x]) => x === v) || [v, v])[1];
  var practicalFor = (groups) => PRACTICAL.filter(([k]) => k !== "canEat" || groups.includes("gf"));
  var SECONDARY = (groups) => groups.filter((g) => GROUPS[g] && !(g in PAIRS) && g !== "zone");
  var PILL = {
    zone: (l) => l,
    placeType: (l) => l,
    cuisine: (l) => l,
    country: (l) => l,
    season: (l) => l,
    trip: (l) => `Trajet ${l}`,
    price: (l) => l,
    walk: (l) => `\xC0 pied ${l}`,
    gf: (l) => l,
    service: (l) => l
  };
  function activeCount(f, groups) {
    return (groups.includes("when") && f.day !== "all" ? 1 : 0) + (groups.includes("what") ? (f.whats || []).length : 0) + groups.filter((g) => GROUPS[g] && f[g] !== "all").length + practicalFor(groups).filter(([k]) => f[k]).length + (f.rain ? 1 : 0) + (f.openNow ? 1 : 0);
  }
  var secondaryCount = (f, groups) => SECONDARY(groups).filter((g) => f[g] !== "all").length;
  function secondaryPills(f, groups, places) {
    const pills = SECONDARY(groups).filter((g) => f[g] !== "all").map((g) => [`data-clear="${g}"`, PILL[g] ? PILL[g](labelOf(g, f[g], places)) : `${GROUPS[g].label} : ${labelOf(g, f[g], places)}`]);
    if (f.rain) pills.push([`data-clear="rain"`, "\u2602 \xC0 l'abri"]);
    if (f.openNow) pills.push([`data-clear="openNow"`, "Ouvert maintenant"]);
    return pills.length ? `<div class="active">${pills.map(([a, l]) => `<button class="pill" ${a} aria-label="Retirer : ${esc(l)}">${esc(l)} <span aria-hidden="true">\xD7</span></button>`).join("")}</div>` : "";
  }
  function renderFilters(f, groups, places = []) {
    const hasWhen = groups.includes("when");
    const hasWhat = groups.includes("what");
    const n = activeCount(f, groups);
    const n2 = secondaryCount(f, groups);
    const days = nextDays2();
    const title = (t, k) => `<h3 class="sect__t">${t}${k ? ` <span class="sect__n">${k}</span>` : ""}</h3>`;
    return `
    <label class="visually-hidden" for="search">Rechercher</label>
    <input id="search" class="search" type="search" placeholder="${hasWhat ? "Un nom, un quartier, une envie (tacos, jazz\u2026)" : "Chercher dans cette rubrique\u2026"}" value="${esc(f.q)}" autocomplete="off">
    <div class="sumbar" ${n || f.q ? "" : "hidden"}>
      <button class="sumbar__count" data-goto-results><span id="sumcount"></span> \u2193</button>
      <button class="sumbar__reset" data-action="reset-filters">Tout effacer${n ? ` (${n})` : ""}</button>
    </div>

    ${hasWhen ? `<section class="sect">
      ${title("Quand ?", f.day !== "all" ? "1" : "")}
      <div class="row">
        ${chip(`data-filter="day" data-value="all"`, "N'importe quand", f.day === "all")}
        ${chip(`data-now`, "Maintenant", false)}
        ${days.map((d, i) => chip(`data-filter="day" data-value="${i}"`, shortDay(d, i), f.day === String(i))).join("")}
      </div>
      ${f.day !== "all" ? `<div class="row">
        ${chip(`data-filter="mom" data-value="all"`, "Toute la journ\xE9e", f.mom === "all")}
        ${MOMENTS.map(([k, l, h]) => chip(`data-filter="mom" data-value="${k}" title="${esc(h)}"`, l, f.mom === k)).join("")}
      </div>
      <label class="check sect__check"><input type="checkbox" data-unsure ${f.unsure ? "checked" : ""}> Montrer aussi les lieux aux horaires inconnus</label>` : ""}
    </section>` : ""}

    ${hasWhat ? `<section class="sect">
      ${title("Quoi ?", (f.whats || []).length || "")} <span class="hint sect__hint">plusieurs possibles</span>
      <div class="row row--two">${WHATS.map(([k, l]) => chip(`data-multi="${esc(k)}"`, l, (f.whats || []).includes(k))).join("")}</div>
    </section>` : ""}

    ${groups.includes("zone") ? whereHtml(f, places, title) : ""}

    <section class="sect">
      ${title("Pratique", practicalFor(groups).filter(([k]) => f[k]).length + Object.keys(PAIRS).filter((g) => groups.includes(g) && f[g] !== "all").length || "")}
      <div class="row">
        ${practicalFor(groups).map(([k, l]) => chip(`data-quick="${k}"`, l, f[k])).join("")}
        ${Object.entries(PAIRS).filter(([g]) => groups.includes(g)).map(([g, opts]) => `<span class="pair">${opts.map(([v, l]) => chip(`data-filter="${g}" data-value="${v}"`, l, f[g] === v)).join("")}</span>`).join("")}
      </div>
    </section>

    <details class="more-filters" ${f.moreOpen ? "open" : ""}>
      <summary data-more-filters>Plus de filtres${n2 ? ` (${n2})` : ""} \xB7 <span class="hint">prix, trajet, cuisine, pays\u2026</span></summary>
      ${groupsHtml(f, SECONDARY(groups), places)}
    </details>
    ${secondaryPills(f, groups, places)}`;
  }
  function whereHtml(f, places, title) {
    const { boros, outside } = hoodCounts(places);
    const v = f.zone || "all";
    const boroOn = v.startsWith("b:") ? v.slice(2) : v.startsWith("h:") ? [...boros].find(([, B2]) => B2.hoods.has(v.slice(2)))?.[0] : null;
    const num = (n) => ` <span class="chip__n">${n}</span>`;
    const btn = (val, label, n, on2, off2) => `<button class="chip" data-filter="zone" data-value="${esc(val)}"${off2 ? ` data-off="${esc(off2)}"` : ""} aria-pressed="${on2}">${esc(label)}${n != null ? num(n) : ""}</button>`;
    const B = boroOn && boros.get(boroOn);
    const hoods = B ? [...B.hoods].sort((a, b) => a[0].localeCompare(b[0], "fr")) : [];
    return `<section class="sect">
      ${title("O\xF9 ?", v !== "all" ? "1" : "")} <span class="hint sect__hint">${B ? "choisis un quartier" : "un borough, puis un quartier"}</span>
      <div class="row">
        ${btn("all", "Partout", null, v === "all")}
        ${BOROS.filter((b) => boros.get(b).n).map((b) => btn(`b:${b}`, b, boros.get(b).n, boroOn === b)).join("")}
        ${outside ? btn("x", OUTSIDE, outside, v === "x") : ""}
      </div>
      ${B && hoods.length ? `<div class="hoods">
        ${btn(`b:${boroOn}`, `Tout ${boroOn}`, null, v === `b:${boroOn}`)}
        ${hoods.map(([h, n]) => btn(`h:${h}`, h, n, v === `h:${h}`, `b:${boroOn}`)).join("")}
      </div>` : ""}
    </section>`;
  }
  function groupsHtml(f, gs, places) {
    return gs.filter((g) => GROUPS[g] && options(g, places).length > 2).map((g) => `
    <div class="filter-group" role="group" aria-label="${esc(GROUPS[g].label)}">
      <div class="filter-group__label">${esc(GROUPS[g].label)}</div>
      <div class="chips chips--wrap">
        ${options(g, places).map(([value, label, flag]) => `
          <button class="chip" data-filter="${g}" data-value="${esc(value)}" aria-pressed="${f[g] === value}">${flag ? flagSvg(flag, "flag flag--chip") : ""}${esc(label)}</button>`).join("")}
      </div>
    </div>`).join("");
  }
  function renderResultsBar(f, counts, mapOnly = false) {
    const seg = (attrs, label, on2) => `<button class="seg__btn" ${attrs} aria-pressed="${on2}">${label}</button>`;
    return `
    ${counts ? `<div class="seg seg--full seg--type" role="group" aria-label="Type">
      ${seg(`data-filter="kind" data-value="all"`, `Tout <b>${counts.all}</b>`, f.kind === "all")}
      ${seg(`data-filter="kind" data-value="places"`, `Adresses <b>${counts.places}</b>`, f.kind === "places")}
      ${seg(`data-filter="kind" data-value="walks"`, `Balades <b>${counts.walks}</b>`, f.kind === "walks")}
      ${seg(`data-filter="kind" data-value="events"`, `\xC9v\xE9nements <b>${counts.events}</b>`, f.kind === "events")}
    </div>` : ""}
    <div class="seg seg--full" role="group" aria-label="Affichage">
      ${mapOnly ? "" : seg(`data-action="view-list"`, "Liste", f.view === "list")}
      ${seg(`data-action="view-map"`, mapOnly ? "Toutes les adresses" : "Carte", f.view === "map" && !f.fav)}
      ${seg(`data-action="fav-map"`, "\u2665 Favoris", f.view === "map" && f.fav)}
    </div>`;
  }

  // js/extras.js
  var norm2 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var PLACE_ONLY = ["service", "gf", "cuisine", "placeType", "country", "walk", "category", "season", "status", "trip"];
  var EVENT_WHATS = { Food: ["resto", "cafe"], "Musique & danse": ["musique"], Culture: ["spectacle", "musee"], "F\xEAtes, parades & street fairs": ["balade"], Insolite: ["balade"], "Lumi\xE8res & saison": ["balade"] };
  var durLabel = (d) => d >= 120 ? `${d / 60} h` : Number(d) === 60 ? "1 h" : `${d} min`;
  function extrasFor(f) {
    const none = { walks: [], events: [] };
    if (PLACE_ONLY.some((g) => f[g] && f[g] !== "all") || f.fav || f.canEat || f.openNow || f.inout === "in" || f.rain) return none;
    const words = norm2(f.q).split(/\s+/).filter(Boolean);
    const hit = (txt) => words.every((w) => norm2(txt).includes(w));
    const day2 = f.day && f.day !== "all";
    const whats = f.whats || [];
    const walks = (ref.walks || []).filter((w) => (!whats.length || whats.includes("balade")) && !(day2 && f.mom === "tard") && matchHood(w, f.zone, "walk") && hit([w.title, w.theme, w.area, w.zone, w.desc, ...hoodsOf(w, "walk").map(([h]) => h)].join(" ")));
    const now = /* @__PURE__ */ new Date();
    now.setHours(12, 0, 0, 0);
    const pool2 = day2 ? eventsOn(f.day) : (ref.events || []).filter((e) => {
      if (words.length) return true;
      const n = nextEdition(e, now);
      return n.confirmed && (n.ongoing || (n.sort - now) / 864e5 <= 45);
    });
    const events2 = pool2.filter((e) => (!(f.free || f.price === "free") || e.free) && (!whats.length || (EVENT_WHATS[e.kind] || []).some((k) => whats.includes(k))) && matchHood(e, f.zone, "event") && hit([e.name, e.kind, e.zone, e.desc, ...hoodsOf(e, "event").map(([h]) => h)].join(" ")));
    return { walks, events: events2 };
  }
  function walkCard(w) {
    return `<li><button class="card card--walk" data-walk-open="${esc(w.id)}">
    <span class="card__body">
      <span class="kicker kicker--walk">Balade du guide \xB7 ${esc(durLabel(w.duration))} \xB7 ${esc(w.theme)}</span>
      <h3 class="card__title">${esc(w.title)}</h3>
      <span class="card__meta">${esc(w.area)}</span>
      ${w.desc ? `<p class="card__about">${esc(w.desc)}</p>` : ""}
      <span class="badges"><span class="badge badge--gfopt">Gratuit</span><span class="badge">En plein air</span></span>
    </span></button></li>`;
  }
  function eventCard(e, dayIdx) {
    const n = nextEdition(e);
    const d = dayIdx != null && dayIdx !== "all" ? nextDays2()[Number(dayIdx)] : null;
    const when = d ? d.label.replace(/^Aujourd'hui · /, "Aujourd'hui, ").replace(/^Demain · /, "Demain, ") : n.ongoing ? "En ce moment" : n.label;
    return `<li><button class="card card--event" data-event="${esc(e.id)}">
    <span class="card__body">
      <span class="kicker kicker--event">\xC9v\xE9nement \xB7 ${esc(when)}</span>
      <h3 class="card__title">${esc(e.name)}</h3>
      <span class="card__meta">${esc([e.kind, hoodsOf(e, "event")[0]?.[0] || e.zone].filter(Boolean).join(" \xB7 "))}</span>
      ${e.desc ? `<p class="card__about">${esc(e.desc)}</p>` : ""}
      <span class="badges">${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : e.price ? `<span class="badge">${esc(e.price.length > 40 ? e.price.slice(0, 38) + "\u2026" : e.price)}</span>` : ""}</span>
    </span></button></li>`;
  }

  // js/photos.js
  var MAX_WIDTH = 800;
  var TARGET_BYTES = 220 * 1024;
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Image illisible"));
      };
      img.src = url;
    });
  }
  async function compress(file) {
    const img = await loadImage(file);
    const scale2 = Math.min(1, MAX_WIDTH / img.naturalWidth);
    const canvas2 = document.createElement("canvas");
    canvas2.width = Math.round(img.naturalWidth * scale2);
    canvas2.height = Math.round(img.naturalHeight * scale2);
    canvas2.getContext("2d").drawImage(img, 0, 0, canvas2.width, canvas2.height);
    let quality = 0.78, dataUrl;
    do {
      dataUrl = canvas2.toDataURL("image/jpeg", quality);
      quality -= 0.12;
    } while (dataUrl.length * 0.75 > TARGET_BYTES && quality > 0.35);
    return dataUrl;
  }
  async function addPhoto(placeId, file) {
    const dataUrl = await compress(file);
    const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await photos.put({ id, placeId, dataUrl, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
    entry(placeId).photos.push(id);
    save();
    return id;
  }
  async function removePhoto(placeId, photoId) {
    await photos.delete(photoId);
    const e = entry(placeId);
    e.photos = e.photos.filter((p) => p !== photoId);
    save();
  }

  // js/form.js
  var dialog = () => document.getElementById("form-dialog");
  var PRICES2 = ["\u{1F193}", "$", "$$", "$$$", "$$$$"];
  var GF_CHOICES = [["na", "Sans objet"], ["100", "100 % GF"], ["options", "Options GF s\xFBres"], ["confirmer", "\xC0 confirmer"], ["peu", "Peu d'options GF"]];
  var OTHER = "__autre";
  var options2 = (list2, current2) => list2.map((v) => {
    const [value, label] = Array.isArray(v) ? v : [v, v];
    return `<option value="${esc(value)}" ${value === current2 ? "selected" : ""}>${esc(label)}</option>`;
  }).join("");
  function selectOther(name, label, list2, current2) {
    const values = list2.map((v) => Array.isArray(v) ? v[0] : v);
    const isOther = Boolean(current2) && !values.includes(current2);
    return `<div class="field-other">
    <label>${esc(label)} <select name="${name}" data-other="${name}">${options2(list2, isOther ? "" : current2)}
      <option value="${OTHER}" ${isOther ? "selected" : ""}>Autre\u2026</option></select></label>
    <label class="field-other__free" ${isOther ? "" : "hidden"}>Pr\xE9cisez <input type="text" name="${name}Other" maxlength="80" value="${esc(isOther ? current2 : "")}"></label>
  </div>`;
  }
  function readOther(fd, name) {
    const v = fd.get(name);
    return v === OTHER ? (fd.get(name + "Other") || "").trim() : v;
  }
  var distinct = (key) => [...new Set(ref.places.map((p) => p[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  function priceChoices(current2) {
    const list2 = ["", ...PRICES2];
    if (current2 && !list2.includes(current2)) list2.splice(1, 0, current2);
    return list2.map((v) => [v, v || "Non pr\xE9cis\xE9"]);
  }
  function openForm(place, onChange2) {
    const p = place || { seasons: [], tags: [] };
    const isNew = !place;
    dialog().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <h2 id="form-title">${isNew ? "Ajouter une adresse" : place.isMine ? "Modifier l'adresse" : "Corriger une info"}</h2>
      ${!isNew && !place.isMine ? `<p class="hint">Vos corrections restent sur ce t\xE9l\xE9phone et priment sur les infos d'origine, sans les effacer.</p>` : ""}
      <form class="form" novalidate>
        <label>Nom <input type="text" name="name" required maxlength="120" value="${esc(p.name)}"></label>
        <label>Ce qu'on y trouve <textarea name="desc" maxlength="1200" placeholder="Plats, ambiance, ce qui vaut le d\xE9tour\u2026">${esc(p.desc)}</textarea></label>
        ${selectOther("zone", "Quartier", ZONES, p.zone)}
        ${selectOther("category", "Cat\xE9gorie", CATEGORIES, p.category)}
        ${selectOther("placeType", "Type de lieu", [["", "Non pr\xE9cis\xE9"], ...distinct("placeType")], p.placeType || "")}
        ${selectOther("cuisine", "Cuisine", [["", "Non pr\xE9cis\xE9e"], ...distinct("cuisine")], p.cuisine || "")}
        ${selectOther("price", "Budget", priceChoices(p.price), p.price || "")}
        ${selectOther("shelter", "Par temps de pluie", [["", "Non pr\xE9cis\xE9"], ...Object.entries(SHELTER)], p.shelter || "")}
        ${selectOther("gf", "Sans gluten", GF_CHOICES, p.gf || "na")}
        <label>Pr\xE9cisions sans gluten <input type="text" name="gfNote" maxlength="300" value="${esc(p.gfNote)}"></label>
        <fieldset><legend>Saison</legend>
          <div class="inline-options">${SEASONS.map((s) => `
            <label><input type="checkbox" name="seasons" value="${esc(s)}" ${p.seasons?.includes(s) ? "checked" : ""}> ${esc(s)}</label>`).join("")}
          </div>
          <label>Autre p\xE9riode <input type="text" name="seasonOther" maxlength="60" value="${esc((p.seasons || []).filter((x) => !SEASONS.includes(x)).join(", "))}" placeholder="F\xEAtes de fin d'ann\xE9e, Fashion Week\u2026"></label>
          <span class="hint">Aucune case coch\xE9e = toute l'ann\xE9e.</span>
        </fieldset>
        <fieldset><legend>On y vient pour</legend>
          <div class="inline-options">${SERVICES.map((s) => `
            <label><input type="checkbox" name="services" value="${esc(s)}" ${p.services?.includes(s) ? "checked" : ""}> ${esc(s)}</label>`).join("")}
          </div>
          <label>Autre <input type="text" name="serviceOther" maxlength="60" value="${esc((p.services || []).filter((x) => !SERVICES.includes(x)).join(", "))}" placeholder="Go\xFBter, Ap\xE9ro, Petit-d\xE9jeuner\u2026"></label>
        </fieldset>
        <label>Tags / occasions <input type="text" name="tags" maxlength="300" value="${esc((p.tags || []).filter((t) => !(p.seasons || []).includes(t)).join(", "))}" placeholder="Brunch, Entre amies, Pluie\u2026"></label>
        <label>R\xE9servation <input type="text" name="booking" maxlength="300" value="${esc(p.booking)}"></label>
        <label>Horaires / infos pratiques <input type="text" name="hours" maxlength="300" value="${esc(p.hours)}"></label>
        <label>Format et niveau (cours) <input type="text" name="format" maxlength="500" value="${esc(p.format)}" placeholder="Cours d'essai, \xE0 la s\xE9ance, session de 6 semaines\u2026"></label>
        <label>Trajet depuis 103 St <input type="text" name="trip" maxlength="300" value="${esc(p.trip)}" placeholder="Ligne 6 jusqu'\xE0\u2026, puis 10 min \xE0 pied"></label>
        <label>Adresse ou lien Google Maps <input type="text" name="address" maxlength="400" value="${esc(p.address)}"></label>
        <label>Site web <input type="url" name="url" maxlength="500" value="${esc(p.url)}" placeholder="https://"></label>
        <label>En bref <textarea name="about" maxlength="1200">${esc(p.about)}</textarea></label>
        <label>Mon appr\xE9ciation <textarea name="note" maxlength="4000">${esc(isNew ? "" : peek(p.id)?.note)}</textarea></label>
        ${isNew || place.isMine ? `
          <label>Photo (optionnelle) <input type="file" name="photo" accept="image/*"></label>` : ""}
        <div class="btn-row"><button class="btn btn--primary" type="submit">Enregistrer</button>
          <button class="btn btn--ghost" type="button" data-close>Annuler</button></div>
      </form>
    </div>`;
    const d = dialog();
    d.onclick = (e) => {
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    };
    d.querySelectorAll("select[data-other]").forEach((sel) => sel.onchange = () => {
      const free = sel.closest(".field-other").querySelector(".field-other__free");
      free.hidden = sel.value !== OTHER;
      if (!free.hidden) free.querySelector("input").focus();
    });
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = fd.get("name").trim();
      if (!name) {
        toast("Le nom est obligatoire");
        return;
      }
      const extraSeasons = (fd.get("seasonOther") || "").split(",").map((t) => t.trim()).filter(Boolean);
      const cuisine = readOther(fd, "cuisine");
      const values = {
        name,
        desc: (fd.get("desc") || "").trim(),
        zone: readOther(fd, "zone"),
        category: readOther(fd, "category"),
        placeType: readOther(fd, "placeType"),
        cuisine,
        // Drapeau : celui d'une cuisine connue, sinon aucun.
        country: cuisine === (p.cuisine || "") ? p.country || "" : ref.places.find((r) => r.cuisine === cuisine && r.country)?.country || "",
        price: readOther(fd, "price"),
        shelter: readOther(fd, "shelter"),
        gf: readOther(fd, "gf"),
        gfNote: fd.get("gfNote").trim(),
        seasons: [...fd.getAll("seasons"), ...extraSeasons],
        services: [...fd.getAll("services"), ...(fd.get("serviceOther") || "").split(",").map((t) => t.trim()).filter(Boolean)],
        tags: fd.get("tags").split(",").map((t) => t.trim()).filter(Boolean),
        booking: fd.get("booking").trim(),
        hours: fd.get("hours").trim(),
        format: (fd.get("format") || "").trim(),
        trip: (fd.get("trip") || "").trim(),
        address: fd.get("address").trim(),
        url: fd.get("url").trim(),
        about: (fd.get("about") || "").trim()
      };
      values.tags = [...values.tags.filter((t) => !values.seasons.includes(t)), ...values.seasons];
      values.mapsQuery = /^https?:\/\//.test(values.address) ? values.name : `${values.name}, ${values.address}`;
      let id;
      if (isNew || place.isMine) {
        if (isNew) {
          id = "u" + Date.now().toString(36);
          carnet.custom.push({ id, ...values, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
        } else {
          id = place.id;
          Object.assign(carnet.custom.find((c) => c.id === id), values);
        }
        const file = fd.get("photo");
        if (file && file.size) {
          try {
            await addPhoto(id, file);
          } catch {
            toast("Photo illisible, adresse enregistr\xE9e sans photo");
          }
        }
      } else {
        id = place.id;
        const original = ref.places.find((r) => r.id === id);
        const edits = {};
        for (const [k, v] of Object.entries(values)) {
          if (k === "mapsQuery") continue;
          if (JSON.stringify(v) !== JSON.stringify(original[k] ?? (Array.isArray(v) ? [] : ""))) edits[k] = v;
        }
        if (!values.price) delete edits.price;
        if (!values.shelter) delete edits.shelter;
        entry(id).edits = edits;
      }
      entry(id).note = (fd.get("note") || "").trim();
      save();
      d.close();
      toast(isNew ? "Adresse ajout\xE9e \xE0 mon carnet" : "Modifications enregistr\xE9es");
      onChange2(id);
    };
    d.showModal();
  }

  // js/vendor/leaflet.js
  function extend(dest) {
    var i, j, len, src;
    for (j = 1, len = arguments.length; j < len; j++) {
      src = arguments[j];
      for (i in src) {
        dest[i] = src[i];
      }
    }
    return dest;
  }
  var create$2 = Object.create || /* @__PURE__ */ (function() {
    function F() {
    }
    return function(proto) {
      F.prototype = proto;
      return new F();
    };
  })();
  function bind(fn, obj2) {
    var slice = Array.prototype.slice;
    if (fn.bind) {
      return fn.bind.apply(fn, slice.call(arguments, 1));
    }
    var args = slice.call(arguments, 2);
    return function() {
      return fn.apply(obj2, args.length ? args.concat(slice.call(arguments)) : arguments);
    };
  }
  var lastId = 0;
  function stamp(obj2) {
    if (!("_leaflet_id" in obj2)) {
      obj2["_leaflet_id"] = ++lastId;
    }
    return obj2._leaflet_id;
  }
  function throttle(fn, time, context) {
    var lock, args, wrapperFn, later;
    later = function() {
      lock = false;
      if (args) {
        wrapperFn.apply(context, args);
        args = false;
      }
    };
    wrapperFn = function() {
      if (lock) {
        args = arguments;
      } else {
        fn.apply(context, arguments);
        setTimeout(later, time);
        lock = true;
      }
    };
    return wrapperFn;
  }
  function wrapNum(x, range, includeMax) {
    var max = range[1], min = range[0], d = max - min;
    return x === max && includeMax ? x : ((x - min) % d + d) % d + min;
  }
  function falseFn() {
    return false;
  }
  function formatNum(num, precision) {
    if (precision === false) {
      return num;
    }
    var pow = Math.pow(10, precision === void 0 ? 6 : precision);
    return Math.round(num * pow) / pow;
  }
  function trim(str2) {
    return str2.trim ? str2.trim() : str2.replace(/^\s+|\s+$/g, "");
  }
  function splitWords(str2) {
    return trim(str2).split(/\s+/);
  }
  function setOptions(obj2, options3) {
    if (!Object.prototype.hasOwnProperty.call(obj2, "options")) {
      obj2.options = obj2.options ? create$2(obj2.options) : {};
    }
    for (var i in options3) {
      obj2.options[i] = options3[i];
    }
    return obj2.options;
  }
  function getParamString(obj2, existingUrl, uppercase) {
    var params = [];
    for (var i in obj2) {
      params.push(encodeURIComponent(uppercase ? i.toUpperCase() : i) + "=" + encodeURIComponent(obj2[i]));
    }
    return (!existingUrl || existingUrl.indexOf("?") === -1 ? "?" : "&") + params.join("&");
  }
  var templateRe = /\{ *([\w_ -]+) *\}/g;
  function template(str2, data) {
    return str2.replace(templateRe, function(str3, key) {
      var value = data[key];
      if (value === void 0) {
        throw new Error("No value provided for variable " + str3);
      } else if (typeof value === "function") {
        value = value(data);
      }
      return value;
    });
  }
  var isArray = Array.isArray || function(obj2) {
    return Object.prototype.toString.call(obj2) === "[object Array]";
  };
  function indexOf(array, el) {
    for (var i = 0; i < array.length; i++) {
      if (array[i] === el) {
        return i;
      }
    }
    return -1;
  }
  var emptyImageUrl = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
  function getPrefixed(name) {
    return window["webkit" + name] || window["moz" + name] || window["ms" + name];
  }
  var lastTime = 0;
  function timeoutDefer(fn) {
    var time = +/* @__PURE__ */ new Date(), timeToCall = Math.max(0, 16 - (time - lastTime));
    lastTime = time + timeToCall;
    return window.setTimeout(fn, timeToCall);
  }
  var requestFn = window.requestAnimationFrame || getPrefixed("RequestAnimationFrame") || timeoutDefer;
  var cancelFn = window.cancelAnimationFrame || getPrefixed("CancelAnimationFrame") || getPrefixed("CancelRequestAnimationFrame") || function(id) {
    window.clearTimeout(id);
  };
  function requestAnimFrame(fn, context, immediate) {
    if (immediate && requestFn === timeoutDefer) {
      fn.call(context);
    } else {
      return requestFn.call(window, bind(fn, context));
    }
  }
  function cancelAnimFrame(id) {
    if (id) {
      cancelFn.call(window, id);
    }
  }
  function Class() {
  }
  Class.extend = function(props) {
    var NewClass = function() {
      setOptions(this);
      if (this.initialize) {
        this.initialize.apply(this, arguments);
      }
      this.callInitHooks();
    };
    var parentProto = NewClass.__super__ = this.prototype;
    var proto = create$2(parentProto);
    proto.constructor = NewClass;
    NewClass.prototype = proto;
    for (var i in this) {
      if (Object.prototype.hasOwnProperty.call(this, i) && i !== "prototype" && i !== "__super__") {
        NewClass[i] = this[i];
      }
    }
    if (props.statics) {
      extend(NewClass, props.statics);
    }
    if (props.includes) {
      checkDeprecatedMixinEvents(props.includes);
      extend.apply(null, [proto].concat(props.includes));
    }
    extend(proto, props);
    delete proto.statics;
    delete proto.includes;
    if (proto.options) {
      proto.options = parentProto.options ? create$2(parentProto.options) : {};
      extend(proto.options, props.options);
    }
    proto._initHooks = [];
    proto.callInitHooks = function() {
      if (this._initHooksCalled) {
        return;
      }
      if (parentProto.callInitHooks) {
        parentProto.callInitHooks.call(this);
      }
      this._initHooksCalled = true;
      for (var i2 = 0, len = proto._initHooks.length; i2 < len; i2++) {
        proto._initHooks[i2].call(this);
      }
    };
    return NewClass;
  };
  Class.include = function(props) {
    var parentOptions = this.prototype.options;
    extend(this.prototype, props);
    if (props.options) {
      this.prototype.options = parentOptions;
      this.mergeOptions(props.options);
    }
    return this;
  };
  Class.mergeOptions = function(options3) {
    extend(this.prototype.options, options3);
    return this;
  };
  Class.addInitHook = function(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var init = typeof fn === "function" ? fn : function() {
      this[fn].apply(this, args);
    };
    this.prototype._initHooks = this.prototype._initHooks || [];
    this.prototype._initHooks.push(init);
    return this;
  };
  function checkDeprecatedMixinEvents(includes) {
    if (typeof L === "undefined" || !L || !L.Mixin) {
      return;
    }
    includes = isArray(includes) ? includes : [includes];
    for (var i = 0; i < includes.length; i++) {
      if (includes[i] === L.Mixin.Events) {
        console.warn("Deprecated include of L.Mixin.Events: this property will be removed in future releases, please inherit from L.Evented instead.", new Error().stack);
      }
    }
  }
  var Events = {
    /* @method on(type: String, fn: Function, context?: Object): this
     * Adds a listener function (`fn`) to a particular event type of the object. You can optionally specify the context of the listener (object the this keyword will point to). You can also pass several space-separated types (e.g. `'click dblclick'`).
     *
     * @alternative
     * @method on(eventMap: Object): this
     * Adds a set of type/listener pairs, e.g. `{click: onClick, mousemove: onMouseMove}`
     */
    on: function(types, fn, context) {
      if (typeof types === "object") {
        for (var type2 in types) {
          this._on(type2, types[type2], fn);
        }
      } else {
        types = splitWords(types);
        for (var i = 0, len = types.length; i < len; i++) {
          this._on(types[i], fn, context);
        }
      }
      return this;
    },
    /* @method off(type: String, fn?: Function, context?: Object): this
     * Removes a previously added listener function. If no function is specified, it will remove all the listeners of that particular event from the object. Note that if you passed a custom context to `on`, you must pass the same context to `off` in order to remove the listener.
     *
     * @alternative
     * @method off(eventMap: Object): this
     * Removes a set of type/listener pairs.
     *
     * @alternative
     * @method off: this
     * Removes all listeners to all events on the object. This includes implicitly attached events.
     */
    off: function(types, fn, context) {
      if (!arguments.length) {
        delete this._events;
      } else if (typeof types === "object") {
        for (var type2 in types) {
          this._off(type2, types[type2], fn);
        }
      } else {
        types = splitWords(types);
        var removeAll = arguments.length === 1;
        for (var i = 0, len = types.length; i < len; i++) {
          if (removeAll) {
            this._off(types[i]);
          } else {
            this._off(types[i], fn, context);
          }
        }
      }
      return this;
    },
    // attach listener (without syntactic sugar now)
    _on: function(type2, fn, context, _once) {
      if (typeof fn !== "function") {
        console.warn("wrong listener type: " + typeof fn);
        return;
      }
      if (this._listens(type2, fn, context) !== false) {
        return;
      }
      if (context === this) {
        context = void 0;
      }
      var newListener = { fn, ctx: context };
      if (_once) {
        newListener.once = true;
      }
      this._events = this._events || {};
      this._events[type2] = this._events[type2] || [];
      this._events[type2].push(newListener);
    },
    _off: function(type2, fn, context) {
      var listeners, i, len;
      if (!this._events) {
        return;
      }
      listeners = this._events[type2];
      if (!listeners) {
        return;
      }
      if (arguments.length === 1) {
        if (this._firingCount) {
          for (i = 0, len = listeners.length; i < len; i++) {
            listeners[i].fn = falseFn;
          }
        }
        delete this._events[type2];
        return;
      }
      if (typeof fn !== "function") {
        console.warn("wrong listener type: " + typeof fn);
        return;
      }
      var index = this._listens(type2, fn, context);
      if (index !== false) {
        var listener = listeners[index];
        if (this._firingCount) {
          listener.fn = falseFn;
          this._events[type2] = listeners = listeners.slice();
        }
        listeners.splice(index, 1);
      }
    },
    // @method fire(type: String, data?: Object, propagate?: Boolean): this
    // Fires an event of the specified type. You can optionally provide a data
    // object — the first argument of the listener function will contain its
    // properties. The event can optionally be propagated to event parents.
    fire: function(type2, data, propagate) {
      if (!this.listens(type2, propagate)) {
        return this;
      }
      var event2 = extend({}, data, {
        type: type2,
        target: this,
        sourceTarget: data && data.sourceTarget || this
      });
      if (this._events) {
        var listeners = this._events[type2];
        if (listeners) {
          this._firingCount = this._firingCount + 1 || 1;
          for (var i = 0, len = listeners.length; i < len; i++) {
            var l = listeners[i];
            var fn = l.fn;
            if (l.once) {
              this.off(type2, fn, l.ctx);
            }
            fn.call(l.ctx || this, event2);
          }
          this._firingCount--;
        }
      }
      if (propagate) {
        this._propagateEvent(event2);
      }
      return this;
    },
    // @method listens(type: String, propagate?: Boolean): Boolean
    // @method listens(type: String, fn: Function, context?: Object, propagate?: Boolean): Boolean
    // Returns `true` if a particular event type has any listeners attached to it.
    // The verification can optionally be propagated, it will return `true` if parents have the listener attached to it.
    listens: function(type2, fn, context, propagate) {
      if (typeof type2 !== "string") {
        console.warn('"string" type argument expected');
      }
      var _fn = fn;
      if (typeof fn !== "function") {
        propagate = !!fn;
        _fn = void 0;
        context = void 0;
      }
      var listeners = this._events && this._events[type2];
      if (listeners && listeners.length) {
        if (this._listens(type2, _fn, context) !== false) {
          return true;
        }
      }
      if (propagate) {
        for (var id in this._eventParents) {
          if (this._eventParents[id].listens(type2, fn, context, propagate)) {
            return true;
          }
        }
      }
      return false;
    },
    // returns the index (number) or false
    _listens: function(type2, fn, context) {
      if (!this._events) {
        return false;
      }
      var listeners = this._events[type2] || [];
      if (!fn) {
        return !!listeners.length;
      }
      if (context === this) {
        context = void 0;
      }
      for (var i = 0, len = listeners.length; i < len; i++) {
        if (listeners[i].fn === fn && listeners[i].ctx === context) {
          return i;
        }
      }
      return false;
    },
    // @method once(…): this
    // Behaves as [`on(…)`](#evented-on), except the listener will only get fired once and then removed.
    once: function(types, fn, context) {
      if (typeof types === "object") {
        for (var type2 in types) {
          this._on(type2, types[type2], fn, true);
        }
      } else {
        types = splitWords(types);
        for (var i = 0, len = types.length; i < len; i++) {
          this._on(types[i], fn, context, true);
        }
      }
      return this;
    },
    // @method addEventParent(obj: Evented): this
    // Adds an event parent - an `Evented` that will receive propagated events
    addEventParent: function(obj2) {
      this._eventParents = this._eventParents || {};
      this._eventParents[stamp(obj2)] = obj2;
      return this;
    },
    // @method removeEventParent(obj: Evented): this
    // Removes an event parent, so it will stop receiving propagated events
    removeEventParent: function(obj2) {
      if (this._eventParents) {
        delete this._eventParents[stamp(obj2)];
      }
      return this;
    },
    _propagateEvent: function(e) {
      for (var id in this._eventParents) {
        this._eventParents[id].fire(e.type, extend({
          layer: e.target,
          propagatedFrom: e.target
        }, e), true);
      }
    }
  };
  Events.addEventListener = Events.on;
  Events.removeEventListener = Events.clearAllEventListeners = Events.off;
  Events.addOneTimeEventListener = Events.once;
  Events.fireEvent = Events.fire;
  Events.hasEventListeners = Events.listens;
  var Evented = Class.extend(Events);
  function Point(x, y, round) {
    this.x = round ? Math.round(x) : x;
    this.y = round ? Math.round(y) : y;
  }
  var trunc = Math.trunc || function(v) {
    return v > 0 ? Math.floor(v) : Math.ceil(v);
  };
  Point.prototype = {
    // @method clone(): Point
    // Returns a copy of the current point.
    clone: function() {
      return new Point(this.x, this.y);
    },
    // @method add(otherPoint: Point): Point
    // Returns the result of addition of the current and the given points.
    add: function(point) {
      return this.clone()._add(toPoint(point));
    },
    _add: function(point) {
      this.x += point.x;
      this.y += point.y;
      return this;
    },
    // @method subtract(otherPoint: Point): Point
    // Returns the result of subtraction of the given point from the current.
    subtract: function(point) {
      return this.clone()._subtract(toPoint(point));
    },
    _subtract: function(point) {
      this.x -= point.x;
      this.y -= point.y;
      return this;
    },
    // @method divideBy(num: Number): Point
    // Returns the result of division of the current point by the given number.
    divideBy: function(num) {
      return this.clone()._divideBy(num);
    },
    _divideBy: function(num) {
      this.x /= num;
      this.y /= num;
      return this;
    },
    // @method multiplyBy(num: Number): Point
    // Returns the result of multiplication of the current point by the given number.
    multiplyBy: function(num) {
      return this.clone()._multiplyBy(num);
    },
    _multiplyBy: function(num) {
      this.x *= num;
      this.y *= num;
      return this;
    },
    // @method scaleBy(scale: Point): Point
    // Multiply each coordinate of the current point by each coordinate of
    // `scale`. In linear algebra terms, multiply the point by the
    // [scaling matrix](https://en.wikipedia.org/wiki/Scaling_%28geometry%29#Matrix_representation)
    // defined by `scale`.
    scaleBy: function(point) {
      return new Point(this.x * point.x, this.y * point.y);
    },
    // @method unscaleBy(scale: Point): Point
    // Inverse of `scaleBy`. Divide each coordinate of the current point by
    // each coordinate of `scale`.
    unscaleBy: function(point) {
      return new Point(this.x / point.x, this.y / point.y);
    },
    // @method round(): Point
    // Returns a copy of the current point with rounded coordinates.
    round: function() {
      return this.clone()._round();
    },
    _round: function() {
      this.x = Math.round(this.x);
      this.y = Math.round(this.y);
      return this;
    },
    // @method floor(): Point
    // Returns a copy of the current point with floored coordinates (rounded down).
    floor: function() {
      return this.clone()._floor();
    },
    _floor: function() {
      this.x = Math.floor(this.x);
      this.y = Math.floor(this.y);
      return this;
    },
    // @method ceil(): Point
    // Returns a copy of the current point with ceiled coordinates (rounded up).
    ceil: function() {
      return this.clone()._ceil();
    },
    _ceil: function() {
      this.x = Math.ceil(this.x);
      this.y = Math.ceil(this.y);
      return this;
    },
    // @method trunc(): Point
    // Returns a copy of the current point with truncated coordinates (rounded towards zero).
    trunc: function() {
      return this.clone()._trunc();
    },
    _trunc: function() {
      this.x = trunc(this.x);
      this.y = trunc(this.y);
      return this;
    },
    // @method distanceTo(otherPoint: Point): Number
    // Returns the cartesian distance between the current and the given points.
    distanceTo: function(point) {
      point = toPoint(point);
      var x = point.x - this.x, y = point.y - this.y;
      return Math.sqrt(x * x + y * y);
    },
    // @method equals(otherPoint: Point): Boolean
    // Returns `true` if the given point has the same coordinates.
    equals: function(point) {
      point = toPoint(point);
      return point.x === this.x && point.y === this.y;
    },
    // @method contains(otherPoint: Point): Boolean
    // Returns `true` if both coordinates of the given point are less than the corresponding current point coordinates (in absolute values).
    contains: function(point) {
      point = toPoint(point);
      return Math.abs(point.x) <= Math.abs(this.x) && Math.abs(point.y) <= Math.abs(this.y);
    },
    // @method toString(): String
    // Returns a string representation of the point for debugging purposes.
    toString: function() {
      return "Point(" + formatNum(this.x) + ", " + formatNum(this.y) + ")";
    }
  };
  function toPoint(x, y, round) {
    if (x instanceof Point) {
      return x;
    }
    if (isArray(x)) {
      return new Point(x[0], x[1]);
    }
    if (x === void 0 || x === null) {
      return x;
    }
    if (typeof x === "object" && "x" in x && "y" in x) {
      return new Point(x.x, x.y);
    }
    return new Point(x, y, round);
  }
  function Bounds(a, b) {
    if (!a) {
      return;
    }
    var points = b ? [a, b] : a;
    for (var i = 0, len = points.length; i < len; i++) {
      this.extend(points[i]);
    }
  }
  Bounds.prototype = {
    // @method extend(point: Point): this
    // Extends the bounds to contain the given point.
    // @alternative
    // @method extend(otherBounds: Bounds): this
    // Extend the bounds to contain the given bounds
    extend: function(obj2) {
      var min2, max2;
      if (!obj2) {
        return this;
      }
      if (obj2 instanceof Point || typeof obj2[0] === "number" || "x" in obj2) {
        min2 = max2 = toPoint(obj2);
      } else {
        obj2 = toBounds(obj2);
        min2 = obj2.min;
        max2 = obj2.max;
        if (!min2 || !max2) {
          return this;
        }
      }
      if (!this.min && !this.max) {
        this.min = min2.clone();
        this.max = max2.clone();
      } else {
        this.min.x = Math.min(min2.x, this.min.x);
        this.max.x = Math.max(max2.x, this.max.x);
        this.min.y = Math.min(min2.y, this.min.y);
        this.max.y = Math.max(max2.y, this.max.y);
      }
      return this;
    },
    // @method getCenter(round?: Boolean): Point
    // Returns the center point of the bounds.
    getCenter: function(round) {
      return toPoint(
        (this.min.x + this.max.x) / 2,
        (this.min.y + this.max.y) / 2,
        round
      );
    },
    // @method getBottomLeft(): Point
    // Returns the bottom-left point of the bounds.
    getBottomLeft: function() {
      return toPoint(this.min.x, this.max.y);
    },
    // @method getTopRight(): Point
    // Returns the top-right point of the bounds.
    getTopRight: function() {
      return toPoint(this.max.x, this.min.y);
    },
    // @method getTopLeft(): Point
    // Returns the top-left point of the bounds (i.e. [`this.min`](#bounds-min)).
    getTopLeft: function() {
      return this.min;
    },
    // @method getBottomRight(): Point
    // Returns the bottom-right point of the bounds (i.e. [`this.max`](#bounds-max)).
    getBottomRight: function() {
      return this.max;
    },
    // @method getSize(): Point
    // Returns the size of the given bounds
    getSize: function() {
      return this.max.subtract(this.min);
    },
    // @method contains(otherBounds: Bounds): Boolean
    // Returns `true` if the rectangle contains the given one.
    // @alternative
    // @method contains(point: Point): Boolean
    // Returns `true` if the rectangle contains the given point.
    contains: function(obj2) {
      var min, max;
      if (typeof obj2[0] === "number" || obj2 instanceof Point) {
        obj2 = toPoint(obj2);
      } else {
        obj2 = toBounds(obj2);
      }
      if (obj2 instanceof Bounds) {
        min = obj2.min;
        max = obj2.max;
      } else {
        min = max = obj2;
      }
      return min.x >= this.min.x && max.x <= this.max.x && min.y >= this.min.y && max.y <= this.max.y;
    },
    // @method intersects(otherBounds: Bounds): Boolean
    // Returns `true` if the rectangle intersects the given bounds. Two bounds
    // intersect if they have at least one point in common.
    intersects: function(bounds) {
      bounds = toBounds(bounds);
      var min = this.min, max = this.max, min2 = bounds.min, max2 = bounds.max, xIntersects = max2.x >= min.x && min2.x <= max.x, yIntersects = max2.y >= min.y && min2.y <= max.y;
      return xIntersects && yIntersects;
    },
    // @method overlaps(otherBounds: Bounds): Boolean
    // Returns `true` if the rectangle overlaps the given bounds. Two bounds
    // overlap if their intersection is an area.
    overlaps: function(bounds) {
      bounds = toBounds(bounds);
      var min = this.min, max = this.max, min2 = bounds.min, max2 = bounds.max, xOverlaps = max2.x > min.x && min2.x < max.x, yOverlaps = max2.y > min.y && min2.y < max.y;
      return xOverlaps && yOverlaps;
    },
    // @method isValid(): Boolean
    // Returns `true` if the bounds are properly initialized.
    isValid: function() {
      return !!(this.min && this.max);
    },
    // @method pad(bufferRatio: Number): Bounds
    // Returns bounds created by extending or retracting the current bounds by a given ratio in each direction.
    // For example, a ratio of 0.5 extends the bounds by 50% in each direction.
    // Negative values will retract the bounds.
    pad: function(bufferRatio) {
      var min = this.min, max = this.max, heightBuffer = Math.abs(min.x - max.x) * bufferRatio, widthBuffer = Math.abs(min.y - max.y) * bufferRatio;
      return toBounds(
        toPoint(min.x - heightBuffer, min.y - widthBuffer),
        toPoint(max.x + heightBuffer, max.y + widthBuffer)
      );
    },
    // @method equals(otherBounds: Bounds): Boolean
    // Returns `true` if the rectangle is equivalent to the given bounds.
    equals: function(bounds) {
      if (!bounds) {
        return false;
      }
      bounds = toBounds(bounds);
      return this.min.equals(bounds.getTopLeft()) && this.max.equals(bounds.getBottomRight());
    }
  };
  function toBounds(a, b) {
    if (!a || a instanceof Bounds) {
      return a;
    }
    return new Bounds(a, b);
  }
  function LatLngBounds(corner1, corner2) {
    if (!corner1) {
      return;
    }
    var latlngs = corner2 ? [corner1, corner2] : corner1;
    for (var i = 0, len = latlngs.length; i < len; i++) {
      this.extend(latlngs[i]);
    }
  }
  LatLngBounds.prototype = {
    // @method extend(latlng: LatLng): this
    // Extend the bounds to contain the given point
    // @alternative
    // @method extend(otherBounds: LatLngBounds): this
    // Extend the bounds to contain the given bounds
    extend: function(obj2) {
      var sw = this._southWest, ne = this._northEast, sw2, ne2;
      if (obj2 instanceof LatLng) {
        sw2 = obj2;
        ne2 = obj2;
      } else if (obj2 instanceof LatLngBounds) {
        sw2 = obj2._southWest;
        ne2 = obj2._northEast;
        if (!sw2 || !ne2) {
          return this;
        }
      } else {
        return obj2 ? this.extend(toLatLng(obj2) || toLatLngBounds(obj2)) : this;
      }
      if (!sw && !ne) {
        this._southWest = new LatLng(sw2.lat, sw2.lng);
        this._northEast = new LatLng(ne2.lat, ne2.lng);
      } else {
        sw.lat = Math.min(sw2.lat, sw.lat);
        sw.lng = Math.min(sw2.lng, sw.lng);
        ne.lat = Math.max(ne2.lat, ne.lat);
        ne.lng = Math.max(ne2.lng, ne.lng);
      }
      return this;
    },
    // @method pad(bufferRatio: Number): LatLngBounds
    // Returns bounds created by extending or retracting the current bounds by a given ratio in each direction.
    // For example, a ratio of 0.5 extends the bounds by 50% in each direction.
    // Negative values will retract the bounds.
    pad: function(bufferRatio) {
      var sw = this._southWest, ne = this._northEast, heightBuffer = Math.abs(sw.lat - ne.lat) * bufferRatio, widthBuffer = Math.abs(sw.lng - ne.lng) * bufferRatio;
      return new LatLngBounds(
        new LatLng(sw.lat - heightBuffer, sw.lng - widthBuffer),
        new LatLng(ne.lat + heightBuffer, ne.lng + widthBuffer)
      );
    },
    // @method getCenter(): LatLng
    // Returns the center point of the bounds.
    getCenter: function() {
      return new LatLng(
        (this._southWest.lat + this._northEast.lat) / 2,
        (this._southWest.lng + this._northEast.lng) / 2
      );
    },
    // @method getSouthWest(): LatLng
    // Returns the south-west point of the bounds.
    getSouthWest: function() {
      return this._southWest;
    },
    // @method getNorthEast(): LatLng
    // Returns the north-east point of the bounds.
    getNorthEast: function() {
      return this._northEast;
    },
    // @method getNorthWest(): LatLng
    // Returns the north-west point of the bounds.
    getNorthWest: function() {
      return new LatLng(this.getNorth(), this.getWest());
    },
    // @method getSouthEast(): LatLng
    // Returns the south-east point of the bounds.
    getSouthEast: function() {
      return new LatLng(this.getSouth(), this.getEast());
    },
    // @method getWest(): Number
    // Returns the west longitude of the bounds
    getWest: function() {
      return this._southWest.lng;
    },
    // @method getSouth(): Number
    // Returns the south latitude of the bounds
    getSouth: function() {
      return this._southWest.lat;
    },
    // @method getEast(): Number
    // Returns the east longitude of the bounds
    getEast: function() {
      return this._northEast.lng;
    },
    // @method getNorth(): Number
    // Returns the north latitude of the bounds
    getNorth: function() {
      return this._northEast.lat;
    },
    // @method contains(otherBounds: LatLngBounds): Boolean
    // Returns `true` if the rectangle contains the given one.
    // @alternative
    // @method contains (latlng: LatLng): Boolean
    // Returns `true` if the rectangle contains the given point.
    contains: function(obj2) {
      if (typeof obj2[0] === "number" || obj2 instanceof LatLng || "lat" in obj2) {
        obj2 = toLatLng(obj2);
      } else {
        obj2 = toLatLngBounds(obj2);
      }
      var sw = this._southWest, ne = this._northEast, sw2, ne2;
      if (obj2 instanceof LatLngBounds) {
        sw2 = obj2.getSouthWest();
        ne2 = obj2.getNorthEast();
      } else {
        sw2 = ne2 = obj2;
      }
      return sw2.lat >= sw.lat && ne2.lat <= ne.lat && sw2.lng >= sw.lng && ne2.lng <= ne.lng;
    },
    // @method intersects(otherBounds: LatLngBounds): Boolean
    // Returns `true` if the rectangle intersects the given bounds. Two bounds intersect if they have at least one point in common.
    intersects: function(bounds) {
      bounds = toLatLngBounds(bounds);
      var sw = this._southWest, ne = this._northEast, sw2 = bounds.getSouthWest(), ne2 = bounds.getNorthEast(), latIntersects = ne2.lat >= sw.lat && sw2.lat <= ne.lat, lngIntersects = ne2.lng >= sw.lng && sw2.lng <= ne.lng;
      return latIntersects && lngIntersects;
    },
    // @method overlaps(otherBounds: LatLngBounds): Boolean
    // Returns `true` if the rectangle overlaps the given bounds. Two bounds overlap if their intersection is an area.
    overlaps: function(bounds) {
      bounds = toLatLngBounds(bounds);
      var sw = this._southWest, ne = this._northEast, sw2 = bounds.getSouthWest(), ne2 = bounds.getNorthEast(), latOverlaps = ne2.lat > sw.lat && sw2.lat < ne.lat, lngOverlaps = ne2.lng > sw.lng && sw2.lng < ne.lng;
      return latOverlaps && lngOverlaps;
    },
    // @method toBBoxString(): String
    // Returns a string with bounding box coordinates in a 'southwest_lng,southwest_lat,northeast_lng,northeast_lat' format. Useful for sending requests to web services that return geo data.
    toBBoxString: function() {
      return [this.getWest(), this.getSouth(), this.getEast(), this.getNorth()].join(",");
    },
    // @method equals(otherBounds: LatLngBounds, maxMargin?: Number): Boolean
    // Returns `true` if the rectangle is equivalent (within a small margin of error) to the given bounds. The margin of error can be overridden by setting `maxMargin` to a small number.
    equals: function(bounds, maxMargin) {
      if (!bounds) {
        return false;
      }
      bounds = toLatLngBounds(bounds);
      return this._southWest.equals(bounds.getSouthWest(), maxMargin) && this._northEast.equals(bounds.getNorthEast(), maxMargin);
    },
    // @method isValid(): Boolean
    // Returns `true` if the bounds are properly initialized.
    isValid: function() {
      return !!(this._southWest && this._northEast);
    }
  };
  function toLatLngBounds(a, b) {
    if (a instanceof LatLngBounds) {
      return a;
    }
    return new LatLngBounds(a, b);
  }
  function LatLng(lat, lng, alt) {
    if (isNaN(lat) || isNaN(lng)) {
      throw new Error("Invalid LatLng object: (" + lat + ", " + lng + ")");
    }
    this.lat = +lat;
    this.lng = +lng;
    if (alt !== void 0) {
      this.alt = +alt;
    }
  }
  LatLng.prototype = {
    // @method equals(otherLatLng: LatLng, maxMargin?: Number): Boolean
    // Returns `true` if the given `LatLng` point is at the same position (within a small margin of error). The margin of error can be overridden by setting `maxMargin` to a small number.
    equals: function(obj2, maxMargin) {
      if (!obj2) {
        return false;
      }
      obj2 = toLatLng(obj2);
      var margin = Math.max(
        Math.abs(this.lat - obj2.lat),
        Math.abs(this.lng - obj2.lng)
      );
      return margin <= (maxMargin === void 0 ? 1e-9 : maxMargin);
    },
    // @method toString(): String
    // Returns a string representation of the point (for debugging purposes).
    toString: function(precision) {
      return "LatLng(" + formatNum(this.lat, precision) + ", " + formatNum(this.lng, precision) + ")";
    },
    // @method distanceTo(otherLatLng: LatLng): Number
    // Returns the distance (in meters) to the given `LatLng` calculated using the [Spherical Law of Cosines](https://en.wikipedia.org/wiki/Spherical_law_of_cosines).
    distanceTo: function(other) {
      return Earth.distance(this, toLatLng(other));
    },
    // @method wrap(): LatLng
    // Returns a new `LatLng` object with the longitude wrapped so it's always between -180 and +180 degrees.
    wrap: function() {
      return Earth.wrapLatLng(this);
    },
    // @method toBounds(sizeInMeters: Number): LatLngBounds
    // Returns a new `LatLngBounds` object in which each boundary is `sizeInMeters/2` meters apart from the `LatLng`.
    toBounds: function(sizeInMeters) {
      var latAccuracy = 180 * sizeInMeters / 40075017, lngAccuracy = latAccuracy / Math.cos(Math.PI / 180 * this.lat);
      return toLatLngBounds(
        [this.lat - latAccuracy, this.lng - lngAccuracy],
        [this.lat + latAccuracy, this.lng + lngAccuracy]
      );
    },
    clone: function() {
      return new LatLng(this.lat, this.lng, this.alt);
    }
  };
  function toLatLng(a, b, c) {
    if (a instanceof LatLng) {
      return a;
    }
    if (isArray(a) && typeof a[0] !== "object") {
      if (a.length === 3) {
        return new LatLng(a[0], a[1], a[2]);
      }
      if (a.length === 2) {
        return new LatLng(a[0], a[1]);
      }
      return null;
    }
    if (a === void 0 || a === null) {
      return a;
    }
    if (typeof a === "object" && "lat" in a) {
      return new LatLng(a.lat, "lng" in a ? a.lng : a.lon, a.alt);
    }
    if (b === void 0) {
      return null;
    }
    return new LatLng(a, b, c);
  }
  var CRS = {
    // @method latLngToPoint(latlng: LatLng, zoom: Number): Point
    // Projects geographical coordinates into pixel coordinates for a given zoom.
    latLngToPoint: function(latlng, zoom2) {
      var projectedPoint = this.projection.project(latlng), scale2 = this.scale(zoom2);
      return this.transformation._transform(projectedPoint, scale2);
    },
    // @method pointToLatLng(point: Point, zoom: Number): LatLng
    // The inverse of `latLngToPoint`. Projects pixel coordinates on a given
    // zoom into geographical coordinates.
    pointToLatLng: function(point, zoom2) {
      var scale2 = this.scale(zoom2), untransformedPoint = this.transformation.untransform(point, scale2);
      return this.projection.unproject(untransformedPoint);
    },
    // @method project(latlng: LatLng): Point
    // Projects geographical coordinates into coordinates in units accepted for
    // this CRS (e.g. meters for EPSG:3857, for passing it to WMS services).
    project: function(latlng) {
      return this.projection.project(latlng);
    },
    // @method unproject(point: Point): LatLng
    // Given a projected coordinate returns the corresponding LatLng.
    // The inverse of `project`.
    unproject: function(point) {
      return this.projection.unproject(point);
    },
    // @method scale(zoom: Number): Number
    // Returns the scale used when transforming projected coordinates into
    // pixel coordinates for a particular zoom. For example, it returns
    // `256 * 2^zoom` for Mercator-based CRS.
    scale: function(zoom2) {
      return 256 * Math.pow(2, zoom2);
    },
    // @method zoom(scale: Number): Number
    // Inverse of `scale()`, returns the zoom level corresponding to a scale
    // factor of `scale`.
    zoom: function(scale2) {
      return Math.log(scale2 / 256) / Math.LN2;
    },
    // @method getProjectedBounds(zoom: Number): Bounds
    // Returns the projection's bounds scaled and transformed for the provided `zoom`.
    getProjectedBounds: function(zoom2) {
      if (this.infinite) {
        return null;
      }
      var b = this.projection.bounds, s = this.scale(zoom2), min = this.transformation.transform(b.min, s), max = this.transformation.transform(b.max, s);
      return new Bounds(min, max);
    },
    // @method distance(latlng1: LatLng, latlng2: LatLng): Number
    // Returns the distance between two geographical coordinates.
    // @property code: String
    // Standard code name of the CRS passed into WMS services (e.g. `'EPSG:3857'`)
    //
    // @property wrapLng: Number[]
    // An array of two numbers defining whether the longitude (horizontal) coordinate
    // axis wraps around a given range and how. Defaults to `[-180, 180]` in most
    // geographical CRSs. If `undefined`, the longitude axis does not wrap around.
    //
    // @property wrapLat: Number[]
    // Like `wrapLng`, but for the latitude (vertical) axis.
    // wrapLng: [min, max],
    // wrapLat: [min, max],
    // @property infinite: Boolean
    // If true, the coordinate space will be unbounded (infinite in both axes)
    infinite: false,
    // @method wrapLatLng(latlng: LatLng): LatLng
    // Returns a `LatLng` where lat and lng has been wrapped according to the
    // CRS's `wrapLat` and `wrapLng` properties, if they are outside the CRS's bounds.
    wrapLatLng: function(latlng) {
      var lng = this.wrapLng ? wrapNum(latlng.lng, this.wrapLng, true) : latlng.lng, lat = this.wrapLat ? wrapNum(latlng.lat, this.wrapLat, true) : latlng.lat, alt = latlng.alt;
      return new LatLng(lat, lng, alt);
    },
    // @method wrapLatLngBounds(bounds: LatLngBounds): LatLngBounds
    // Returns a `LatLngBounds` with the same size as the given one, ensuring
    // that its center is within the CRS's bounds.
    // Only accepts actual `L.LatLngBounds` instances, not arrays.
    wrapLatLngBounds: function(bounds) {
      var center = bounds.getCenter(), newCenter = this.wrapLatLng(center), latShift = center.lat - newCenter.lat, lngShift = center.lng - newCenter.lng;
      if (latShift === 0 && lngShift === 0) {
        return bounds;
      }
      var sw = bounds.getSouthWest(), ne = bounds.getNorthEast(), newSw = new LatLng(sw.lat - latShift, sw.lng - lngShift), newNe = new LatLng(ne.lat - latShift, ne.lng - lngShift);
      return new LatLngBounds(newSw, newNe);
    }
  };
  var Earth = extend({}, CRS, {
    wrapLng: [-180, 180],
    // Mean Earth Radius, as recommended for use by
    // the International Union of Geodesy and Geophysics,
    // see https://rosettacode.org/wiki/Haversine_formula
    R: 6371e3,
    // distance between two geographical points using spherical law of cosines approximation
    distance: function(latlng1, latlng2) {
      var rad = Math.PI / 180, lat1 = latlng1.lat * rad, lat2 = latlng2.lat * rad, sinDLat = Math.sin((latlng2.lat - latlng1.lat) * rad / 2), sinDLon = Math.sin((latlng2.lng - latlng1.lng) * rad / 2), a = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon, c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return this.R * c;
    }
  });
  var earthRadius = 6378137;
  var SphericalMercator = {
    R: earthRadius,
    MAX_LATITUDE: 85.0511287798,
    project: function(latlng) {
      var d = Math.PI / 180, max = this.MAX_LATITUDE, lat = Math.max(Math.min(max, latlng.lat), -max), sin = Math.sin(lat * d);
      return new Point(
        this.R * latlng.lng * d,
        this.R * Math.log((1 + sin) / (1 - sin)) / 2
      );
    },
    unproject: function(point) {
      var d = 180 / Math.PI;
      return new LatLng(
        (2 * Math.atan(Math.exp(point.y / this.R)) - Math.PI / 2) * d,
        point.x * d / this.R
      );
    },
    bounds: (function() {
      var d = earthRadius * Math.PI;
      return new Bounds([-d, -d], [d, d]);
    })()
  };
  function Transformation(a, b, c, d) {
    if (isArray(a)) {
      this._a = a[0];
      this._b = a[1];
      this._c = a[2];
      this._d = a[3];
      return;
    }
    this._a = a;
    this._b = b;
    this._c = c;
    this._d = d;
  }
  Transformation.prototype = {
    // @method transform(point: Point, scale?: Number): Point
    // Returns a transformed point, optionally multiplied by the given scale.
    // Only accepts actual `L.Point` instances, not arrays.
    transform: function(point, scale2) {
      return this._transform(point.clone(), scale2);
    },
    // destructive transform (faster)
    _transform: function(point, scale2) {
      scale2 = scale2 || 1;
      point.x = scale2 * (this._a * point.x + this._b);
      point.y = scale2 * (this._c * point.y + this._d);
      return point;
    },
    // @method untransform(point: Point, scale?: Number): Point
    // Returns the reverse transformation of the given point, optionally divided
    // by the given scale. Only accepts actual `L.Point` instances, not arrays.
    untransform: function(point, scale2) {
      scale2 = scale2 || 1;
      return new Point(
        (point.x / scale2 - this._b) / this._a,
        (point.y / scale2 - this._d) / this._c
      );
    }
  };
  function toTransformation(a, b, c, d) {
    return new Transformation(a, b, c, d);
  }
  var EPSG3857 = extend({}, Earth, {
    code: "EPSG:3857",
    projection: SphericalMercator,
    transformation: (function() {
      var scale2 = 0.5 / (Math.PI * SphericalMercator.R);
      return toTransformation(scale2, 0.5, -scale2, 0.5);
    })()
  });
  var EPSG900913 = extend({}, EPSG3857, {
    code: "EPSG:900913"
  });
  function svgCreate(name) {
    return document.createElementNS("http://www.w3.org/2000/svg", name);
  }
  function pointsToPath(rings, closed) {
    var str2 = "", i, j, len, len2, points, p;
    for (i = 0, len = rings.length; i < len; i++) {
      points = rings[i];
      for (j = 0, len2 = points.length; j < len2; j++) {
        p = points[j];
        str2 += (j ? "L" : "M") + p.x + " " + p.y;
      }
      str2 += closed ? Browser.svg ? "z" : "x" : "";
    }
    return str2 || "M0 0";
  }
  var style = document.documentElement.style;
  var ie = "ActiveXObject" in window;
  var ielt9 = ie && !document.addEventListener;
  var edge = "msLaunchUri" in navigator && !("documentMode" in document);
  var webkit = userAgentContains("webkit");
  var android = userAgentContains("android");
  var android23 = userAgentContains("android 2") || userAgentContains("android 3");
  var webkitVer = parseInt(/WebKit\/([0-9]+)|$/.exec(navigator.userAgent)[1], 10);
  var androidStock = android && userAgentContains("Google") && webkitVer < 537 && !("AudioNode" in window);
  var opera = !!window.opera;
  var chrome = !edge && userAgentContains("chrome");
  var gecko = userAgentContains("gecko") && !webkit && !opera && !ie;
  var safari = !chrome && userAgentContains("safari");
  var phantom = userAgentContains("phantom");
  var opera12 = "OTransition" in style;
  var win = navigator.platform.indexOf("Win") === 0;
  var ie3d = ie && "transition" in style;
  var webkit3d = "WebKitCSSMatrix" in window && "m11" in new window.WebKitCSSMatrix() && !android23;
  var gecko3d = "MozPerspective" in style;
  var any3d = !window.L_DISABLE_3D && (ie3d || webkit3d || gecko3d) && !opera12 && !phantom;
  var mobile = typeof orientation !== "undefined" || userAgentContains("mobile");
  var mobileWebkit = mobile && webkit;
  var mobileWebkit3d = mobile && webkit3d;
  var msPointer = !window.PointerEvent && window.MSPointerEvent;
  var pointer = !!(window.PointerEvent || msPointer);
  var touchNative = "ontouchstart" in window || !!window.TouchEvent;
  var touch = !window.L_NO_TOUCH && (touchNative || pointer);
  var mobileOpera = mobile && opera;
  var mobileGecko = mobile && gecko;
  var retina = (window.devicePixelRatio || window.screen.deviceXDPI / window.screen.logicalXDPI) > 1;
  var passiveEvents = (function() {
    var supportsPassiveOption = false;
    try {
      var opts = Object.defineProperty({}, "passive", {
        get: function() {
          supportsPassiveOption = true;
        }
      });
      window.addEventListener("testPassiveEventSupport", falseFn, opts);
      window.removeEventListener("testPassiveEventSupport", falseFn, opts);
    } catch (e) {
    }
    return supportsPassiveOption;
  })();
  var canvas$1 = (function() {
    return !!document.createElement("canvas").getContext;
  })();
  var svg$1 = !!(document.createElementNS && svgCreate("svg").createSVGRect);
  var inlineSvg = !!svg$1 && (function() {
    var div = document.createElement("div");
    div.innerHTML = "<svg/>";
    return (div.firstChild && div.firstChild.namespaceURI) === "http://www.w3.org/2000/svg";
  })();
  var vml = !svg$1 && (function() {
    try {
      var div = document.createElement("div");
      div.innerHTML = '<v:shape adj="1"/>';
      var shape = div.firstChild;
      shape.style.behavior = "url(#default#VML)";
      return shape && typeof shape.adj === "object";
    } catch (e) {
      return false;
    }
  })();
  var mac = navigator.platform.indexOf("Mac") === 0;
  var linux = navigator.platform.indexOf("Linux") === 0;
  function userAgentContains(str2) {
    return navigator.userAgent.toLowerCase().indexOf(str2) >= 0;
  }
  var Browser = {
    ie,
    ielt9,
    edge,
    webkit,
    android,
    android23,
    androidStock,
    opera,
    chrome,
    gecko,
    safari,
    phantom,
    opera12,
    win,
    ie3d,
    webkit3d,
    gecko3d,
    any3d,
    mobile,
    mobileWebkit,
    mobileWebkit3d,
    msPointer,
    pointer,
    touch,
    touchNative,
    mobileOpera,
    mobileGecko,
    retina,
    passiveEvents,
    canvas: canvas$1,
    svg: svg$1,
    vml,
    inlineSvg,
    mac,
    linux
  };
  var POINTER_DOWN = Browser.msPointer ? "MSPointerDown" : "pointerdown";
  var POINTER_MOVE = Browser.msPointer ? "MSPointerMove" : "pointermove";
  var POINTER_UP = Browser.msPointer ? "MSPointerUp" : "pointerup";
  var POINTER_CANCEL = Browser.msPointer ? "MSPointerCancel" : "pointercancel";
  var pEvent = {
    touchstart: POINTER_DOWN,
    touchmove: POINTER_MOVE,
    touchend: POINTER_UP,
    touchcancel: POINTER_CANCEL
  };
  var handle = {
    touchstart: _onPointerStart,
    touchmove: _handlePointer,
    touchend: _handlePointer,
    touchcancel: _handlePointer
  };
  var _pointers = {};
  var _pointerDocListener = false;
  function addPointerListener(obj2, type2, handler) {
    if (type2 === "touchstart") {
      _addPointerDocListener();
    }
    if (!handle[type2]) {
      console.warn("wrong event specified:", type2);
      return falseFn;
    }
    handler = handle[type2].bind(this, handler);
    obj2.addEventListener(pEvent[type2], handler, false);
    return handler;
  }
  function removePointerListener(obj2, type2, handler) {
    if (!pEvent[type2]) {
      console.warn("wrong event specified:", type2);
      return;
    }
    obj2.removeEventListener(pEvent[type2], handler, false);
  }
  function _globalPointerDown(e) {
    _pointers[e.pointerId] = e;
  }
  function _globalPointerMove(e) {
    if (_pointers[e.pointerId]) {
      _pointers[e.pointerId] = e;
    }
  }
  function _globalPointerUp(e) {
    delete _pointers[e.pointerId];
  }
  function _addPointerDocListener() {
    if (!_pointerDocListener) {
      document.addEventListener(POINTER_DOWN, _globalPointerDown, true);
      document.addEventListener(POINTER_MOVE, _globalPointerMove, true);
      document.addEventListener(POINTER_UP, _globalPointerUp, true);
      document.addEventListener(POINTER_CANCEL, _globalPointerUp, true);
      _pointerDocListener = true;
    }
  }
  function _handlePointer(handler, e) {
    if (e.pointerType === (e.MSPOINTER_TYPE_MOUSE || "mouse")) {
      return;
    }
    e.touches = [];
    for (var i in _pointers) {
      e.touches.push(_pointers[i]);
    }
    e.changedTouches = [e];
    handler(e);
  }
  function _onPointerStart(handler, e) {
    if (e.MSPOINTER_TYPE_TOUCH && e.pointerType === e.MSPOINTER_TYPE_TOUCH) {
      preventDefault(e);
    }
    _handlePointer(handler, e);
  }
  function makeDblclick(event2) {
    var newEvent = {}, prop, i;
    for (i in event2) {
      prop = event2[i];
      newEvent[i] = prop && prop.bind ? prop.bind(event2) : prop;
    }
    event2 = newEvent;
    newEvent.type = "dblclick";
    newEvent.detail = 2;
    newEvent.isTrusted = false;
    newEvent._simulated = true;
    return newEvent;
  }
  var delay = 200;
  function addDoubleTapListener(obj2, handler) {
    obj2.addEventListener("dblclick", handler);
    var last = 0, detail;
    function simDblclick(e) {
      if (e.detail !== 1) {
        detail = e.detail;
        return;
      }
      if (e.pointerType === "mouse" || e.sourceCapabilities && !e.sourceCapabilities.firesTouchEvents) {
        return;
      }
      var path = getPropagationPath(e);
      if (path.some(function(el) {
        return el instanceof HTMLLabelElement && el.attributes.for;
      }) && !path.some(function(el) {
        return el instanceof HTMLInputElement || el instanceof HTMLSelectElement;
      })) {
        return;
      }
      var now = Date.now();
      if (now - last <= delay) {
        detail++;
        if (detail === 2) {
          handler(makeDblclick(e));
        }
      } else {
        detail = 1;
      }
      last = now;
    }
    obj2.addEventListener("click", simDblclick);
    return {
      dblclick: handler,
      simDblclick
    };
  }
  function removeDoubleTapListener(obj2, handlers) {
    obj2.removeEventListener("dblclick", handlers.dblclick);
    obj2.removeEventListener("click", handlers.simDblclick);
  }
  var TRANSFORM = testProp(
    ["transform", "webkitTransform", "OTransform", "MozTransform", "msTransform"]
  );
  var TRANSITION = testProp(
    ["webkitTransition", "transition", "OTransition", "MozTransition", "msTransition"]
  );
  var TRANSITION_END = TRANSITION === "webkitTransition" || TRANSITION === "OTransition" ? TRANSITION + "End" : "transitionend";
  function get(id) {
    return typeof id === "string" ? document.getElementById(id) : id;
  }
  function getStyle(el, style2) {
    var value = el.style[style2] || el.currentStyle && el.currentStyle[style2];
    if ((!value || value === "auto") && document.defaultView) {
      var css = document.defaultView.getComputedStyle(el, null);
      value = css ? css[style2] : null;
    }
    return value === "auto" ? null : value;
  }
  function create$1(tagName, className, container) {
    var el = document.createElement(tagName);
    el.className = className || "";
    if (container) {
      container.appendChild(el);
    }
    return el;
  }
  function remove(el) {
    var parent = el.parentNode;
    if (parent) {
      parent.removeChild(el);
    }
  }
  function empty(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }
  function toFront(el) {
    var parent = el.parentNode;
    if (parent && parent.lastChild !== el) {
      parent.appendChild(el);
    }
  }
  function toBack(el) {
    var parent = el.parentNode;
    if (parent && parent.firstChild !== el) {
      parent.insertBefore(el, parent.firstChild);
    }
  }
  function hasClass(el, name) {
    if (el.classList !== void 0) {
      return el.classList.contains(name);
    }
    var className = getClass(el);
    return className.length > 0 && new RegExp("(^|\\s)" + name + "(\\s|$)").test(className);
  }
  function addClass(el, name) {
    if (el.classList !== void 0) {
      var classes = splitWords(name);
      for (var i = 0, len = classes.length; i < len; i++) {
        el.classList.add(classes[i]);
      }
    } else if (!hasClass(el, name)) {
      var className = getClass(el);
      setClass(el, (className ? className + " " : "") + name);
    }
  }
  function removeClass(el, name) {
    if (el.classList !== void 0) {
      el.classList.remove(name);
    } else {
      setClass(el, trim((" " + getClass(el) + " ").replace(" " + name + " ", " ")));
    }
  }
  function setClass(el, name) {
    if (el.className.baseVal === void 0) {
      el.className = name;
    } else {
      el.className.baseVal = name;
    }
  }
  function getClass(el) {
    if (el.correspondingElement) {
      el = el.correspondingElement;
    }
    return el.className.baseVal === void 0 ? el.className : el.className.baseVal;
  }
  function setOpacity(el, value) {
    if ("opacity" in el.style) {
      el.style.opacity = value;
    } else if ("filter" in el.style) {
      _setOpacityIE(el, value);
    }
  }
  function _setOpacityIE(el, value) {
    var filter = false, filterName = "DXImageTransform.Microsoft.Alpha";
    try {
      filter = el.filters.item(filterName);
    } catch (e) {
      if (value === 1) {
        return;
      }
    }
    value = Math.round(value * 100);
    if (filter) {
      filter.Enabled = value !== 100;
      filter.Opacity = value;
    } else {
      el.style.filter += " progid:" + filterName + "(opacity=" + value + ")";
    }
  }
  function testProp(props) {
    var style2 = document.documentElement.style;
    for (var i = 0; i < props.length; i++) {
      if (props[i] in style2) {
        return props[i];
      }
    }
    return false;
  }
  function setTransform(el, offset, scale2) {
    var pos = offset || new Point(0, 0);
    el.style[TRANSFORM] = (Browser.ie3d ? "translate(" + pos.x + "px," + pos.y + "px)" : "translate3d(" + pos.x + "px," + pos.y + "px,0)") + (scale2 ? " scale(" + scale2 + ")" : "");
  }
  function setPosition(el, point) {
    el._leaflet_pos = point;
    if (Browser.any3d) {
      setTransform(el, point);
    } else {
      el.style.left = point.x + "px";
      el.style.top = point.y + "px";
    }
  }
  function getPosition(el) {
    return el._leaflet_pos || new Point(0, 0);
  }
  var disableTextSelection;
  var enableTextSelection;
  var _userSelect;
  if ("onselectstart" in document) {
    disableTextSelection = function() {
      on(window, "selectstart", preventDefault);
    };
    enableTextSelection = function() {
      off(window, "selectstart", preventDefault);
    };
  } else {
    userSelectProperty = testProp(
      ["userSelect", "WebkitUserSelect", "OUserSelect", "MozUserSelect", "msUserSelect"]
    );
    disableTextSelection = function() {
      if (userSelectProperty) {
        var style2 = document.documentElement.style;
        _userSelect = style2[userSelectProperty];
        style2[userSelectProperty] = "none";
      }
    };
    enableTextSelection = function() {
      if (userSelectProperty) {
        document.documentElement.style[userSelectProperty] = _userSelect;
        _userSelect = void 0;
      }
    };
  }
  var userSelectProperty;
  function disableImageDrag() {
    on(window, "dragstart", preventDefault);
  }
  function enableImageDrag() {
    off(window, "dragstart", preventDefault);
  }
  var _outlineElement;
  var _outlineStyle;
  function preventOutline(element) {
    while (element.tabIndex === -1) {
      element = element.parentNode;
    }
    if (!element.style) {
      return;
    }
    restoreOutline();
    _outlineElement = element;
    _outlineStyle = element.style.outlineStyle;
    element.style.outlineStyle = "none";
    on(window, "keydown", restoreOutline);
  }
  function restoreOutline() {
    if (!_outlineElement) {
      return;
    }
    _outlineElement.style.outlineStyle = _outlineStyle;
    _outlineElement = void 0;
    _outlineStyle = void 0;
    off(window, "keydown", restoreOutline);
  }
  function getSizedParentNode(element) {
    do {
      element = element.parentNode;
    } while ((!element.offsetWidth || !element.offsetHeight) && element !== document.body);
    return element;
  }
  function getScale(element) {
    var rect = element.getBoundingClientRect();
    return {
      x: rect.width / element.offsetWidth || 1,
      y: rect.height / element.offsetHeight || 1,
      boundingClientRect: rect
    };
  }
  var DomUtil = {
    __proto__: null,
    TRANSFORM,
    TRANSITION,
    TRANSITION_END,
    get,
    getStyle,
    create: create$1,
    remove,
    empty,
    toFront,
    toBack,
    hasClass,
    addClass,
    removeClass,
    setClass,
    getClass,
    setOpacity,
    testProp,
    setTransform,
    setPosition,
    getPosition,
    get disableTextSelection() {
      return disableTextSelection;
    },
    get enableTextSelection() {
      return enableTextSelection;
    },
    disableImageDrag,
    enableImageDrag,
    preventOutline,
    restoreOutline,
    getSizedParentNode,
    getScale
  };
  function on(obj2, types, fn, context) {
    if (types && typeof types === "object") {
      for (var type2 in types) {
        addOne(obj2, type2, types[type2], fn);
      }
    } else {
      types = splitWords(types);
      for (var i = 0, len = types.length; i < len; i++) {
        addOne(obj2, types[i], fn, context);
      }
    }
    return this;
  }
  var eventsKey = "_leaflet_events";
  function off(obj2, types, fn, context) {
    if (arguments.length === 1) {
      batchRemove(obj2);
      delete obj2[eventsKey];
    } else if (types && typeof types === "object") {
      for (var type2 in types) {
        removeOne(obj2, type2, types[type2], fn);
      }
    } else {
      types = splitWords(types);
      if (arguments.length === 2) {
        batchRemove(obj2, function(type3) {
          return indexOf(types, type3) !== -1;
        });
      } else {
        for (var i = 0, len = types.length; i < len; i++) {
          removeOne(obj2, types[i], fn, context);
        }
      }
    }
    return this;
  }
  function batchRemove(obj2, filterFn) {
    for (var id in obj2[eventsKey]) {
      var type2 = id.split(/\d/)[0];
      if (!filterFn || filterFn(type2)) {
        removeOne(obj2, type2, null, null, id);
      }
    }
  }
  var mouseSubst = {
    mouseenter: "mouseover",
    mouseleave: "mouseout",
    wheel: !("onwheel" in window) && "mousewheel"
  };
  function addOne(obj2, type2, fn, context) {
    var id = type2 + stamp(fn) + (context ? "_" + stamp(context) : "");
    if (obj2[eventsKey] && obj2[eventsKey][id]) {
      return this;
    }
    var handler = function(e) {
      return fn.call(context || obj2, e || window.event);
    };
    var originalHandler = handler;
    if (!Browser.touchNative && Browser.pointer && type2.indexOf("touch") === 0) {
      handler = addPointerListener(obj2, type2, handler);
    } else if (Browser.touch && type2 === "dblclick") {
      handler = addDoubleTapListener(obj2, handler);
    } else if ("addEventListener" in obj2) {
      if (type2 === "touchstart" || type2 === "touchmove" || type2 === "wheel" || type2 === "mousewheel") {
        obj2.addEventListener(mouseSubst[type2] || type2, handler, Browser.passiveEvents ? { passive: false } : false);
      } else if (type2 === "mouseenter" || type2 === "mouseleave") {
        handler = function(e) {
          e = e || window.event;
          if (isExternalTarget(obj2, e)) {
            originalHandler(e);
          }
        };
        obj2.addEventListener(mouseSubst[type2], handler, false);
      } else {
        obj2.addEventListener(type2, originalHandler, false);
      }
    } else {
      obj2.attachEvent("on" + type2, handler);
    }
    obj2[eventsKey] = obj2[eventsKey] || {};
    obj2[eventsKey][id] = handler;
  }
  function removeOne(obj2, type2, fn, context, id) {
    id = id || type2 + stamp(fn) + (context ? "_" + stamp(context) : "");
    var handler = obj2[eventsKey] && obj2[eventsKey][id];
    if (!handler) {
      return this;
    }
    if (!Browser.touchNative && Browser.pointer && type2.indexOf("touch") === 0) {
      removePointerListener(obj2, type2, handler);
    } else if (Browser.touch && type2 === "dblclick") {
      removeDoubleTapListener(obj2, handler);
    } else if ("removeEventListener" in obj2) {
      obj2.removeEventListener(mouseSubst[type2] || type2, handler, false);
    } else {
      obj2.detachEvent("on" + type2, handler);
    }
    obj2[eventsKey][id] = null;
  }
  function stopPropagation(e) {
    if (e.stopPropagation) {
      e.stopPropagation();
    } else if (e.originalEvent) {
      e.originalEvent._stopped = true;
    } else {
      e.cancelBubble = true;
    }
    return this;
  }
  function disableScrollPropagation(el) {
    addOne(el, "wheel", stopPropagation);
    return this;
  }
  function disableClickPropagation(el) {
    on(el, "mousedown touchstart dblclick contextmenu", stopPropagation);
    el["_leaflet_disable_click"] = true;
    return this;
  }
  function preventDefault(e) {
    if (e.preventDefault) {
      e.preventDefault();
    } else {
      e.returnValue = false;
    }
    return this;
  }
  function stop(e) {
    preventDefault(e);
    stopPropagation(e);
    return this;
  }
  function getPropagationPath(ev) {
    if (ev.composedPath) {
      return ev.composedPath();
    }
    var path = [];
    var el = ev.target;
    while (el) {
      path.push(el);
      el = el.parentNode;
    }
    return path;
  }
  function getMousePosition(e, container) {
    if (!container) {
      return new Point(e.clientX, e.clientY);
    }
    var scale2 = getScale(container), offset = scale2.boundingClientRect;
    return new Point(
      // offset.left/top values are in page scale (like clientX/Y),
      // whereas clientLeft/Top (border width) values are the original values (before CSS scale applies).
      (e.clientX - offset.left) / scale2.x - container.clientLeft,
      (e.clientY - offset.top) / scale2.y - container.clientTop
    );
  }
  var wheelPxFactor = Browser.linux && Browser.chrome ? window.devicePixelRatio : Browser.mac ? window.devicePixelRatio * 3 : window.devicePixelRatio > 0 ? 2 * window.devicePixelRatio : 1;
  function getWheelDelta(e) {
    return Browser.edge ? e.wheelDeltaY / 2 : (
      // Don't trust window-geometry-based delta
      e.deltaY && e.deltaMode === 0 ? -e.deltaY / wheelPxFactor : (
        // Pixels
        e.deltaY && e.deltaMode === 1 ? -e.deltaY * 20 : (
          // Lines
          e.deltaY && e.deltaMode === 2 ? -e.deltaY * 60 : (
            // Pages
            e.deltaX || e.deltaZ ? 0 : (
              // Skip horizontal/depth wheel events
              e.wheelDelta ? (e.wheelDeltaY || e.wheelDelta) / 2 : (
                // Legacy IE pixels
                e.detail && Math.abs(e.detail) < 32765 ? -e.detail * 20 : (
                  // Legacy Moz lines
                  e.detail ? e.detail / -32765 * 60 : (
                    // Legacy Moz pages
                    0
                  )
                )
              )
            )
          )
        )
      )
    );
  }
  function isExternalTarget(el, e) {
    var related = e.relatedTarget;
    if (!related) {
      return true;
    }
    try {
      while (related && related !== el) {
        related = related.parentNode;
      }
    } catch (err) {
      return false;
    }
    return related !== el;
  }
  var DomEvent = {
    __proto__: null,
    on,
    off,
    stopPropagation,
    disableScrollPropagation,
    disableClickPropagation,
    preventDefault,
    stop,
    getPropagationPath,
    getMousePosition,
    getWheelDelta,
    isExternalTarget,
    addListener: on,
    removeListener: off
  };
  var PosAnimation = Evented.extend({
    // @method run(el: HTMLElement, newPos: Point, duration?: Number, easeLinearity?: Number)
    // Run an animation of a given element to a new position, optionally setting
    // duration in seconds (`0.25` by default) and easing linearity factor (3rd
    // argument of the [cubic bezier curve](https://cubic-bezier.com/#0,0,.5,1),
    // `0.5` by default).
    run: function(el, newPos, duration, easeLinearity) {
      this.stop();
      this._el = el;
      this._inProgress = true;
      this._duration = duration || 0.25;
      this._easeOutPower = 1 / Math.max(easeLinearity || 0.5, 0.2);
      this._startPos = getPosition(el);
      this._offset = newPos.subtract(this._startPos);
      this._startTime = +/* @__PURE__ */ new Date();
      this.fire("start");
      this._animate();
    },
    // @method stop()
    // Stops the animation (if currently running).
    stop: function() {
      if (!this._inProgress) {
        return;
      }
      this._step(true);
      this._complete();
    },
    _animate: function() {
      this._animId = requestAnimFrame(this._animate, this);
      this._step();
    },
    _step: function(round) {
      var elapsed = +/* @__PURE__ */ new Date() - this._startTime, duration = this._duration * 1e3;
      if (elapsed < duration) {
        this._runFrame(this._easeOut(elapsed / duration), round);
      } else {
        this._runFrame(1);
        this._complete();
      }
    },
    _runFrame: function(progress, round) {
      var pos = this._startPos.add(this._offset.multiplyBy(progress));
      if (round) {
        pos._round();
      }
      setPosition(this._el, pos);
      this.fire("step");
    },
    _complete: function() {
      cancelAnimFrame(this._animId);
      this._inProgress = false;
      this.fire("end");
    },
    _easeOut: function(t) {
      return 1 - Math.pow(1 - t, this._easeOutPower);
    }
  });
  var Map2 = Evented.extend({
    options: {
      // @section Map State Options
      // @option crs: CRS = L.CRS.EPSG3857
      // The [Coordinate Reference System](#crs) to use. Don't change this if you're not
      // sure what it means.
      crs: EPSG3857,
      // @option center: LatLng = undefined
      // Initial geographic center of the map
      center: void 0,
      // @option zoom: Number = undefined
      // Initial map zoom level
      zoom: void 0,
      // @option minZoom: Number = *
      // Minimum zoom level of the map.
      // If not specified and at least one `GridLayer` or `TileLayer` is in the map,
      // the lowest of their `minZoom` options will be used instead.
      minZoom: void 0,
      // @option maxZoom: Number = *
      // Maximum zoom level of the map.
      // If not specified and at least one `GridLayer` or `TileLayer` is in the map,
      // the highest of their `maxZoom` options will be used instead.
      maxZoom: void 0,
      // @option layers: Layer[] = []
      // Array of layers that will be added to the map initially
      layers: [],
      // @option maxBounds: LatLngBounds = null
      // When this option is set, the map restricts the view to the given
      // geographical bounds, bouncing the user back if the user tries to pan
      // outside the view. To set the restriction dynamically, use
      // [`setMaxBounds`](#map-setmaxbounds) method.
      maxBounds: void 0,
      // @option renderer: Renderer = *
      // The default method for drawing vector layers on the map. `L.SVG`
      // or `L.Canvas` by default depending on browser support.
      renderer: void 0,
      // @section Animation Options
      // @option zoomAnimation: Boolean = true
      // Whether the map zoom animation is enabled. By default it's enabled
      // in all browsers that support CSS3 Transitions except Android.
      zoomAnimation: true,
      // @option zoomAnimationThreshold: Number = 4
      // Won't animate zoom if the zoom difference exceeds this value.
      zoomAnimationThreshold: 4,
      // @option fadeAnimation: Boolean = true
      // Whether the tile fade animation is enabled. By default it's enabled
      // in all browsers that support CSS3 Transitions except Android.
      fadeAnimation: true,
      // @option markerZoomAnimation: Boolean = true
      // Whether markers animate their zoom with the zoom animation, if disabled
      // they will disappear for the length of the animation. By default it's
      // enabled in all browsers that support CSS3 Transitions except Android.
      markerZoomAnimation: true,
      // @option transform3DLimit: Number = 2^23
      // Defines the maximum size of a CSS translation transform. The default
      // value should not be changed unless a web browser positions layers in
      // the wrong place after doing a large `panBy`.
      transform3DLimit: 8388608,
      // Precision limit of a 32-bit float
      // @section Interaction Options
      // @option zoomSnap: Number = 1
      // Forces the map's zoom level to always be a multiple of this, particularly
      // right after a [`fitBounds()`](#map-fitbounds) or a pinch-zoom.
      // By default, the zoom level snaps to the nearest integer; lower values
      // (e.g. `0.5` or `0.1`) allow for greater granularity. A value of `0`
      // means the zoom level will not be snapped after `fitBounds` or a pinch-zoom.
      zoomSnap: 1,
      // @option zoomDelta: Number = 1
      // Controls how much the map's zoom level will change after a
      // [`zoomIn()`](#map-zoomin), [`zoomOut()`](#map-zoomout), pressing `+`
      // or `-` on the keyboard, or using the [zoom controls](#control-zoom).
      // Values smaller than `1` (e.g. `0.5`) allow for greater granularity.
      zoomDelta: 1,
      // @option trackResize: Boolean = true
      // Whether the map automatically handles browser window resize to update itself.
      trackResize: true
    },
    initialize: function(id, options3) {
      options3 = setOptions(this, options3);
      this._handlers = [];
      this._layers = {};
      this._zoomBoundLayers = {};
      this._sizeChanged = true;
      this._initContainer(id);
      this._initLayout();
      this._onResize = bind(this._onResize, this);
      this._initEvents();
      if (options3.maxBounds) {
        this.setMaxBounds(options3.maxBounds);
      }
      if (options3.zoom !== void 0) {
        this._zoom = this._limitZoom(options3.zoom);
      }
      if (options3.center && options3.zoom !== void 0) {
        this.setView(toLatLng(options3.center), options3.zoom, { reset: true });
      }
      this.callInitHooks();
      this._zoomAnimated = TRANSITION && Browser.any3d && !Browser.mobileOpera && this.options.zoomAnimation;
      if (this._zoomAnimated) {
        this._createAnimProxy();
        on(this._proxy, TRANSITION_END, this._catchTransitionEnd, this);
      }
      this._addLayers(this.options.layers);
    },
    // @section Methods for modifying map state
    // @method setView(center: LatLng, zoom: Number, options?: Zoom/pan options): this
    // Sets the view of the map (geographical center and zoom) with the given
    // animation options.
    setView: function(center, zoom2, options3) {
      zoom2 = zoom2 === void 0 ? this._zoom : this._limitZoom(zoom2);
      center = this._limitCenter(toLatLng(center), zoom2, this.options.maxBounds);
      options3 = options3 || {};
      this._stop();
      if (this._loaded && !options3.reset && options3 !== true) {
        if (options3.animate !== void 0) {
          options3.zoom = extend({ animate: options3.animate }, options3.zoom);
          options3.pan = extend({ animate: options3.animate, duration: options3.duration }, options3.pan);
        }
        var moved = this._zoom !== zoom2 ? this._tryAnimatedZoom && this._tryAnimatedZoom(center, zoom2, options3.zoom) : this._tryAnimatedPan(center, options3.pan);
        if (moved) {
          clearTimeout(this._sizeTimer);
          return this;
        }
      }
      this._resetView(center, zoom2, options3.pan && options3.pan.noMoveStart);
      return this;
    },
    // @method setZoom(zoom: Number, options?: Zoom/pan options): this
    // Sets the zoom of the map.
    setZoom: function(zoom2, options3) {
      if (!this._loaded) {
        this._zoom = zoom2;
        return this;
      }
      return this.setView(this.getCenter(), zoom2, { zoom: options3 });
    },
    // @method zoomIn(delta?: Number, options?: Zoom options): this
    // Increases the zoom of the map by `delta` ([`zoomDelta`](#map-zoomdelta) by default).
    zoomIn: function(delta, options3) {
      delta = delta || (Browser.any3d ? this.options.zoomDelta : 1);
      return this.setZoom(this._zoom + delta, options3);
    },
    // @method zoomOut(delta?: Number, options?: Zoom options): this
    // Decreases the zoom of the map by `delta` ([`zoomDelta`](#map-zoomdelta) by default).
    zoomOut: function(delta, options3) {
      delta = delta || (Browser.any3d ? this.options.zoomDelta : 1);
      return this.setZoom(this._zoom - delta, options3);
    },
    // @method setZoomAround(latlng: LatLng, zoom: Number, options: Zoom options): this
    // Zooms the map while keeping a specified geographical point on the map
    // stationary (e.g. used internally for scroll zoom and double-click zoom).
    // @alternative
    // @method setZoomAround(offset: Point, zoom: Number, options: Zoom options): this
    // Zooms the map while keeping a specified pixel on the map (relative to the top-left corner) stationary.
    setZoomAround: function(latlng, zoom2, options3) {
      var scale2 = this.getZoomScale(zoom2), viewHalf = this.getSize().divideBy(2), containerPoint = latlng instanceof Point ? latlng : this.latLngToContainerPoint(latlng), centerOffset = containerPoint.subtract(viewHalf).multiplyBy(1 - 1 / scale2), newCenter = this.containerPointToLatLng(viewHalf.add(centerOffset));
      return this.setView(newCenter, zoom2, { zoom: options3 });
    },
    _getBoundsCenterZoom: function(bounds, options3) {
      options3 = options3 || {};
      bounds = bounds.getBounds ? bounds.getBounds() : toLatLngBounds(bounds);
      var paddingTL = toPoint(options3.paddingTopLeft || options3.padding || [0, 0]), paddingBR = toPoint(options3.paddingBottomRight || options3.padding || [0, 0]), zoom2 = this.getBoundsZoom(bounds, false, paddingTL.add(paddingBR));
      zoom2 = typeof options3.maxZoom === "number" ? Math.min(options3.maxZoom, zoom2) : zoom2;
      if (zoom2 === Infinity) {
        return {
          center: bounds.getCenter(),
          zoom: zoom2
        };
      }
      var paddingOffset = paddingBR.subtract(paddingTL).divideBy(2), swPoint = this.project(bounds.getSouthWest(), zoom2), nePoint = this.project(bounds.getNorthEast(), zoom2), center = this.unproject(swPoint.add(nePoint).divideBy(2).add(paddingOffset), zoom2);
      return {
        center,
        zoom: zoom2
      };
    },
    // @method fitBounds(bounds: LatLngBounds, options?: fitBounds options): this
    // Sets a map view that contains the given geographical bounds with the
    // maximum zoom level possible.
    fitBounds: function(bounds, options3) {
      bounds = toLatLngBounds(bounds);
      if (!bounds.isValid()) {
        throw new Error("Bounds are not valid.");
      }
      var target = this._getBoundsCenterZoom(bounds, options3);
      return this.setView(target.center, target.zoom, options3);
    },
    // @method fitWorld(options?: fitBounds options): this
    // Sets a map view that mostly contains the whole world with the maximum
    // zoom level possible.
    fitWorld: function(options3) {
      return this.fitBounds([[-90, -180], [90, 180]], options3);
    },
    // @method panTo(latlng: LatLng, options?: Pan options): this
    // Pans the map to a given center.
    panTo: function(center, options3) {
      return this.setView(center, this._zoom, { pan: options3 });
    },
    // @method panBy(offset: Point, options?: Pan options): this
    // Pans the map by a given number of pixels (animated).
    panBy: function(offset, options3) {
      offset = toPoint(offset).round();
      options3 = options3 || {};
      if (!offset.x && !offset.y) {
        return this.fire("moveend");
      }
      if (options3.animate !== true && !this.getSize().contains(offset)) {
        this._resetView(this.unproject(this.project(this.getCenter()).add(offset)), this.getZoom());
        return this;
      }
      if (!this._panAnim) {
        this._panAnim = new PosAnimation();
        this._panAnim.on({
          "step": this._onPanTransitionStep,
          "end": this._onPanTransitionEnd
        }, this);
      }
      if (!options3.noMoveStart) {
        this.fire("movestart");
      }
      if (options3.animate !== false) {
        addClass(this._mapPane, "leaflet-pan-anim");
        var newPos = this._getMapPanePos().subtract(offset).round();
        this._panAnim.run(this._mapPane, newPos, options3.duration || 0.25, options3.easeLinearity);
      } else {
        this._rawPanBy(offset);
        this.fire("move").fire("moveend");
      }
      return this;
    },
    // @method flyTo(latlng: LatLng, zoom?: Number, options?: Zoom/pan options): this
    // Sets the view of the map (geographical center and zoom) performing a smooth
    // pan-zoom animation.
    flyTo: function(targetCenter, targetZoom, options3) {
      options3 = options3 || {};
      if (options3.animate === false || !Browser.any3d) {
        return this.setView(targetCenter, targetZoom, options3);
      }
      this._stop();
      var from = this.project(this.getCenter()), to = this.project(targetCenter), size = this.getSize(), startZoom = this._zoom;
      targetCenter = toLatLng(targetCenter);
      targetZoom = targetZoom === void 0 ? startZoom : targetZoom;
      var w0 = Math.max(size.x, size.y), w1 = w0 * this.getZoomScale(startZoom, targetZoom), u1 = to.distanceTo(from) || 1, rho = 1.42, rho2 = rho * rho;
      function r(i) {
        var s1 = i ? -1 : 1, s2 = i ? w1 : w0, t1 = w1 * w1 - w0 * w0 + s1 * rho2 * rho2 * u1 * u1, b1 = 2 * s2 * rho2 * u1, b = t1 / b1, sq = Math.sqrt(b * b + 1) - b;
        var log = sq < 1e-9 ? -18 : Math.log(sq);
        return log;
      }
      function sinh(n) {
        return (Math.exp(n) - Math.exp(-n)) / 2;
      }
      function cosh(n) {
        return (Math.exp(n) + Math.exp(-n)) / 2;
      }
      function tanh(n) {
        return sinh(n) / cosh(n);
      }
      var r0 = r(0);
      function w(s) {
        return w0 * (cosh(r0) / cosh(r0 + rho * s));
      }
      function u(s) {
        return w0 * (cosh(r0) * tanh(r0 + rho * s) - sinh(r0)) / rho2;
      }
      function easeOut(t) {
        return 1 - Math.pow(1 - t, 1.5);
      }
      var start2 = Date.now(), S = (r(1) - r0) / rho, duration = options3.duration ? 1e3 * options3.duration : 1e3 * S * 0.8;
      function frame() {
        var t = (Date.now() - start2) / duration, s = easeOut(t) * S;
        if (t <= 1) {
          this._flyToFrame = requestAnimFrame(frame, this);
          this._move(
            this.unproject(from.add(to.subtract(from).multiplyBy(u(s) / u1)), startZoom),
            this.getScaleZoom(w0 / w(s), startZoom),
            { flyTo: true }
          );
        } else {
          this._move(targetCenter, targetZoom)._moveEnd(true);
        }
      }
      this._moveStart(true, options3.noMoveStart);
      frame.call(this);
      return this;
    },
    // @method flyToBounds(bounds: LatLngBounds, options?: fitBounds options): this
    // Sets the view of the map with a smooth animation like [`flyTo`](#map-flyto),
    // but takes a bounds parameter like [`fitBounds`](#map-fitbounds).
    flyToBounds: function(bounds, options3) {
      var target = this._getBoundsCenterZoom(bounds, options3);
      return this.flyTo(target.center, target.zoom, options3);
    },
    // @method setMaxBounds(bounds: LatLngBounds): this
    // Restricts the map view to the given bounds (see the [maxBounds](#map-maxbounds) option).
    setMaxBounds: function(bounds) {
      bounds = toLatLngBounds(bounds);
      if (this.listens("moveend", this._panInsideMaxBounds)) {
        this.off("moveend", this._panInsideMaxBounds);
      }
      if (!bounds.isValid()) {
        this.options.maxBounds = null;
        return this;
      }
      this.options.maxBounds = bounds;
      if (this._loaded) {
        this._panInsideMaxBounds();
      }
      return this.on("moveend", this._panInsideMaxBounds);
    },
    // @method setMinZoom(zoom: Number): this
    // Sets the lower limit for the available zoom levels (see the [minZoom](#map-minzoom) option).
    setMinZoom: function(zoom2) {
      var oldZoom = this.options.minZoom;
      this.options.minZoom = zoom2;
      if (this._loaded && oldZoom !== zoom2) {
        this.fire("zoomlevelschange");
        if (this.getZoom() < this.options.minZoom) {
          return this.setZoom(zoom2);
        }
      }
      return this;
    },
    // @method setMaxZoom(zoom: Number): this
    // Sets the upper limit for the available zoom levels (see the [maxZoom](#map-maxzoom) option).
    setMaxZoom: function(zoom2) {
      var oldZoom = this.options.maxZoom;
      this.options.maxZoom = zoom2;
      if (this._loaded && oldZoom !== zoom2) {
        this.fire("zoomlevelschange");
        if (this.getZoom() > this.options.maxZoom) {
          return this.setZoom(zoom2);
        }
      }
      return this;
    },
    // @method panInsideBounds(bounds: LatLngBounds, options?: Pan options): this
    // Pans the map to the closest view that would lie inside the given bounds (if it's not already), controlling the animation using the options specific, if any.
    panInsideBounds: function(bounds, options3) {
      this._enforcingBounds = true;
      var center = this.getCenter(), newCenter = this._limitCenter(center, this._zoom, toLatLngBounds(bounds));
      if (!center.equals(newCenter)) {
        this.panTo(newCenter, options3);
      }
      this._enforcingBounds = false;
      return this;
    },
    // @method panInside(latlng: LatLng, options?: padding options): this
    // Pans the map the minimum amount to make the `latlng` visible. Use
    // padding options to fit the display to more restricted bounds.
    // If `latlng` is already within the (optionally padded) display bounds,
    // the map will not be panned.
    panInside: function(latlng, options3) {
      options3 = options3 || {};
      var paddingTL = toPoint(options3.paddingTopLeft || options3.padding || [0, 0]), paddingBR = toPoint(options3.paddingBottomRight || options3.padding || [0, 0]), pixelCenter = this.project(this.getCenter()), pixelPoint = this.project(latlng), pixelBounds = this.getPixelBounds(), paddedBounds = toBounds([pixelBounds.min.add(paddingTL), pixelBounds.max.subtract(paddingBR)]), paddedSize = paddedBounds.getSize();
      if (!paddedBounds.contains(pixelPoint)) {
        this._enforcingBounds = true;
        var centerOffset = pixelPoint.subtract(paddedBounds.getCenter());
        var offset = paddedBounds.extend(pixelPoint).getSize().subtract(paddedSize);
        pixelCenter.x += centerOffset.x < 0 ? -offset.x : offset.x;
        pixelCenter.y += centerOffset.y < 0 ? -offset.y : offset.y;
        this.panTo(this.unproject(pixelCenter), options3);
        this._enforcingBounds = false;
      }
      return this;
    },
    // @method invalidateSize(options: Zoom/pan options): this
    // Checks if the map container size changed and updates the map if so —
    // call it after you've changed the map size dynamically, also animating
    // pan by default. If `options.pan` is `false`, panning will not occur.
    // If `options.debounceMoveend` is `true`, it will delay `moveend` event so
    // that it doesn't happen often even if the method is called many
    // times in a row.
    // @alternative
    // @method invalidateSize(animate: Boolean): this
    // Checks if the map container size changed and updates the map if so —
    // call it after you've changed the map size dynamically, also animating
    // pan by default.
    invalidateSize: function(options3) {
      if (!this._loaded) {
        return this;
      }
      options3 = extend({
        animate: false,
        pan: true
      }, options3 === true ? { animate: true } : options3);
      var oldSize = this.getSize();
      this._sizeChanged = true;
      this._lastCenter = null;
      var newSize = this.getSize(), oldCenter = oldSize.divideBy(2).round(), newCenter = newSize.divideBy(2).round(), offset = oldCenter.subtract(newCenter);
      if (!offset.x && !offset.y) {
        return this;
      }
      if (options3.animate && options3.pan) {
        this.panBy(offset);
      } else {
        if (options3.pan) {
          this._rawPanBy(offset);
        }
        this.fire("move");
        if (options3.debounceMoveend) {
          clearTimeout(this._sizeTimer);
          this._sizeTimer = setTimeout(bind(this.fire, this, "moveend"), 200);
        } else {
          this.fire("moveend");
        }
      }
      return this.fire("resize", {
        oldSize,
        newSize
      });
    },
    // @section Methods for modifying map state
    // @method stop(): this
    // Stops the currently running `panTo` or `flyTo` animation, if any.
    stop: function() {
      this.setZoom(this._limitZoom(this._zoom));
      if (!this.options.zoomSnap) {
        this.fire("viewreset");
      }
      return this._stop();
    },
    // @section Geolocation methods
    // @method locate(options?: Locate options): this
    // Tries to locate the user using the Geolocation API, firing a [`locationfound`](#map-locationfound)
    // event with location data on success or a [`locationerror`](#map-locationerror) event on failure,
    // and optionally sets the map view to the user's location with respect to
    // detection accuracy (or to the world view if geolocation failed).
    // Note that, if your page doesn't use HTTPS, this method will fail in
    // modern browsers ([Chrome 50 and newer](https://sites.google.com/a/chromium.org/dev/Home/chromium-security/deprecating-powerful-features-on-insecure-origins))
    // See `Locate options` for more details.
    locate: function(options3) {
      options3 = this._locateOptions = extend({
        timeout: 1e4,
        watch: false
        // setView: false
        // maxZoom: <Number>
        // maximumAge: 0
        // enableHighAccuracy: false
      }, options3);
      if (!("geolocation" in navigator)) {
        this._handleGeolocationError({
          code: 0,
          message: "Geolocation not supported."
        });
        return this;
      }
      var onResponse = bind(this._handleGeolocationResponse, this), onError = bind(this._handleGeolocationError, this);
      if (options3.watch) {
        this._locationWatchId = navigator.geolocation.watchPosition(onResponse, onError, options3);
      } else {
        navigator.geolocation.getCurrentPosition(onResponse, onError, options3);
      }
      return this;
    },
    // @method stopLocate(): this
    // Stops watching location previously initiated by `map.locate({watch: true})`
    // and aborts resetting the map view if map.locate was called with
    // `{setView: true}`.
    stopLocate: function() {
      if (navigator.geolocation && navigator.geolocation.clearWatch) {
        navigator.geolocation.clearWatch(this._locationWatchId);
      }
      if (this._locateOptions) {
        this._locateOptions.setView = false;
      }
      return this;
    },
    _handleGeolocationError: function(error) {
      if (!this._container._leaflet_id) {
        return;
      }
      var c = error.code, message = error.message || (c === 1 ? "permission denied" : c === 2 ? "position unavailable" : "timeout");
      if (this._locateOptions.setView && !this._loaded) {
        this.fitWorld();
      }
      this.fire("locationerror", {
        code: c,
        message: "Geolocation error: " + message + "."
      });
    },
    _handleGeolocationResponse: function(pos) {
      if (!this._container._leaflet_id) {
        return;
      }
      var lat = pos.coords.latitude, lng = pos.coords.longitude, latlng = new LatLng(lat, lng), bounds = latlng.toBounds(pos.coords.accuracy * 2), options3 = this._locateOptions;
      if (options3.setView) {
        var zoom2 = this.getBoundsZoom(bounds);
        this.setView(latlng, options3.maxZoom ? Math.min(zoom2, options3.maxZoom) : zoom2);
      }
      var data = {
        latlng,
        bounds,
        timestamp: pos.timestamp
      };
      for (var i in pos.coords) {
        if (typeof pos.coords[i] === "number") {
          data[i] = pos.coords[i];
        }
      }
      this.fire("locationfound", data);
    },
    // TODO Appropriate docs section?
    // @section Other Methods
    // @method addHandler(name: String, HandlerClass: Function): this
    // Adds a new `Handler` to the map, given its name and constructor function.
    addHandler: function(name, HandlerClass) {
      if (!HandlerClass) {
        return this;
      }
      var handler = this[name] = new HandlerClass(this);
      this._handlers.push(handler);
      if (this.options[name]) {
        handler.enable();
      }
      return this;
    },
    // @method remove(): this
    // Destroys the map and clears all related event listeners.
    remove: function() {
      this._initEvents(true);
      if (this.options.maxBounds) {
        this.off("moveend", this._panInsideMaxBounds);
      }
      if (this._containerId !== this._container._leaflet_id) {
        throw new Error("Map container is being reused by another instance");
      }
      try {
        delete this._container._leaflet_id;
        delete this._containerId;
      } catch (e) {
        this._container._leaflet_id = void 0;
        this._containerId = void 0;
      }
      if (this._locationWatchId !== void 0) {
        this.stopLocate();
      }
      this._stop();
      remove(this._mapPane);
      if (this._clearControlPos) {
        this._clearControlPos();
      }
      if (this._resizeRequest) {
        cancelAnimFrame(this._resizeRequest);
        this._resizeRequest = null;
      }
      this._clearHandlers();
      if (this._loaded) {
        this.fire("unload");
      }
      var i;
      for (i in this._layers) {
        this._layers[i].remove();
      }
      for (i in this._panes) {
        remove(this._panes[i]);
      }
      this._layers = [];
      this._panes = [];
      delete this._mapPane;
      delete this._renderer;
      return this;
    },
    // @section Other Methods
    // @method createPane(name: String, container?: HTMLElement): HTMLElement
    // Creates a new [map pane](#map-pane) with the given name if it doesn't exist already,
    // then returns it. The pane is created as a child of `container`, or
    // as a child of the main map pane if not set.
    createPane: function(name, container) {
      var className = "leaflet-pane" + (name ? " leaflet-" + name.replace("Pane", "") + "-pane" : ""), pane = create$1("div", className, container || this._mapPane);
      if (name) {
        this._panes[name] = pane;
      }
      return pane;
    },
    // @section Methods for Getting Map State
    // @method getCenter(): LatLng
    // Returns the geographical center of the map view
    getCenter: function() {
      this._checkIfLoaded();
      if (this._lastCenter && !this._moved()) {
        return this._lastCenter.clone();
      }
      return this.layerPointToLatLng(this._getCenterLayerPoint());
    },
    // @method getZoom(): Number
    // Returns the current zoom level of the map view
    getZoom: function() {
      return this._zoom;
    },
    // @method getBounds(): LatLngBounds
    // Returns the geographical bounds visible in the current map view
    getBounds: function() {
      var bounds = this.getPixelBounds(), sw = this.unproject(bounds.getBottomLeft()), ne = this.unproject(bounds.getTopRight());
      return new LatLngBounds(sw, ne);
    },
    // @method getMinZoom(): Number
    // Returns the minimum zoom level of the map (if set in the `minZoom` option of the map or of any layers), or `0` by default.
    getMinZoom: function() {
      return this.options.minZoom === void 0 ? this._layersMinZoom || 0 : this.options.minZoom;
    },
    // @method getMaxZoom(): Number
    // Returns the maximum zoom level of the map (if set in the `maxZoom` option of the map or of any layers).
    getMaxZoom: function() {
      return this.options.maxZoom === void 0 ? this._layersMaxZoom === void 0 ? Infinity : this._layersMaxZoom : this.options.maxZoom;
    },
    // @method getBoundsZoom(bounds: LatLngBounds, inside?: Boolean, padding?: Point): Number
    // Returns the maximum zoom level on which the given bounds fit to the map
    // view in its entirety. If `inside` (optional) is set to `true`, the method
    // instead returns the minimum zoom level on which the map view fits into
    // the given bounds in its entirety.
    getBoundsZoom: function(bounds, inside2, padding) {
      bounds = toLatLngBounds(bounds);
      padding = toPoint(padding || [0, 0]);
      var zoom2 = this.getZoom() || 0, min = this.getMinZoom(), max = this.getMaxZoom(), nw = bounds.getNorthWest(), se = bounds.getSouthEast(), size = this.getSize().subtract(padding), boundsSize = toBounds(this.project(se, zoom2), this.project(nw, zoom2)).getSize(), snap = Browser.any3d ? this.options.zoomSnap : 1, scalex = size.x / boundsSize.x, scaley = size.y / boundsSize.y, scale2 = inside2 ? Math.max(scalex, scaley) : Math.min(scalex, scaley);
      zoom2 = this.getScaleZoom(scale2, zoom2);
      if (snap) {
        zoom2 = Math.round(zoom2 / (snap / 100)) * (snap / 100);
        zoom2 = inside2 ? Math.ceil(zoom2 / snap) * snap : Math.floor(zoom2 / snap) * snap;
      }
      return Math.max(min, Math.min(max, zoom2));
    },
    // @method getSize(): Point
    // Returns the current size of the map container (in pixels).
    getSize: function() {
      if (!this._size || this._sizeChanged) {
        this._size = new Point(
          this._container.clientWidth || 0,
          this._container.clientHeight || 0
        );
        this._sizeChanged = false;
      }
      return this._size.clone();
    },
    // @method getPixelBounds(): Bounds
    // Returns the bounds of the current map view in projected pixel
    // coordinates (sometimes useful in layer and overlay implementations).
    getPixelBounds: function(center, zoom2) {
      var topLeftPoint = this._getTopLeftPoint(center, zoom2);
      return new Bounds(topLeftPoint, topLeftPoint.add(this.getSize()));
    },
    // TODO: Check semantics - isn't the pixel origin the 0,0 coord relative to
    // the map pane? "left point of the map layer" can be confusing, specially
    // since there can be negative offsets.
    // @method getPixelOrigin(): Point
    // Returns the projected pixel coordinates of the top left point of
    // the map layer (useful in custom layer and overlay implementations).
    getPixelOrigin: function() {
      this._checkIfLoaded();
      return this._pixelOrigin;
    },
    // @method getPixelWorldBounds(zoom?: Number): Bounds
    // Returns the world's bounds in pixel coordinates for zoom level `zoom`.
    // If `zoom` is omitted, the map's current zoom level is used.
    getPixelWorldBounds: function(zoom2) {
      return this.options.crs.getProjectedBounds(zoom2 === void 0 ? this.getZoom() : zoom2);
    },
    // @section Other Methods
    // @method getPane(pane: String|HTMLElement): HTMLElement
    // Returns a [map pane](#map-pane), given its name or its HTML element (its identity).
    getPane: function(pane) {
      return typeof pane === "string" ? this._panes[pane] : pane;
    },
    // @method getPanes(): Object
    // Returns a plain object containing the names of all [panes](#map-pane) as keys and
    // the panes as values.
    getPanes: function() {
      return this._panes;
    },
    // @method getContainer: HTMLElement
    // Returns the HTML element that contains the map.
    getContainer: function() {
      return this._container;
    },
    // @section Conversion Methods
    // @method getZoomScale(toZoom: Number, fromZoom: Number): Number
    // Returns the scale factor to be applied to a map transition from zoom level
    // `fromZoom` to `toZoom`. Used internally to help with zoom animations.
    getZoomScale: function(toZoom, fromZoom) {
      var crs = this.options.crs;
      fromZoom = fromZoom === void 0 ? this._zoom : fromZoom;
      return crs.scale(toZoom) / crs.scale(fromZoom);
    },
    // @method getScaleZoom(scale: Number, fromZoom: Number): Number
    // Returns the zoom level that the map would end up at, if it is at `fromZoom`
    // level and everything is scaled by a factor of `scale`. Inverse of
    // [`getZoomScale`](#map-getZoomScale).
    getScaleZoom: function(scale2, fromZoom) {
      var crs = this.options.crs;
      fromZoom = fromZoom === void 0 ? this._zoom : fromZoom;
      var zoom2 = crs.zoom(scale2 * crs.scale(fromZoom));
      return isNaN(zoom2) ? Infinity : zoom2;
    },
    // @method project(latlng: LatLng, zoom: Number): Point
    // Projects a geographical coordinate `LatLng` according to the projection
    // of the map's CRS, then scales it according to `zoom` and the CRS's
    // `Transformation`. The result is pixel coordinate relative to
    // the CRS origin.
    project: function(latlng, zoom2) {
      zoom2 = zoom2 === void 0 ? this._zoom : zoom2;
      return this.options.crs.latLngToPoint(toLatLng(latlng), zoom2);
    },
    // @method unproject(point: Point, zoom: Number): LatLng
    // Inverse of [`project`](#map-project).
    unproject: function(point, zoom2) {
      zoom2 = zoom2 === void 0 ? this._zoom : zoom2;
      return this.options.crs.pointToLatLng(toPoint(point), zoom2);
    },
    // @method layerPointToLatLng(point: Point): LatLng
    // Given a pixel coordinate relative to the [origin pixel](#map-getpixelorigin),
    // returns the corresponding geographical coordinate (for the current zoom level).
    layerPointToLatLng: function(point) {
      var projectedPoint = toPoint(point).add(this.getPixelOrigin());
      return this.unproject(projectedPoint);
    },
    // @method latLngToLayerPoint(latlng: LatLng): Point
    // Given a geographical coordinate, returns the corresponding pixel coordinate
    // relative to the [origin pixel](#map-getpixelorigin).
    latLngToLayerPoint: function(latlng) {
      var projectedPoint = this.project(toLatLng(latlng))._round();
      return projectedPoint._subtract(this.getPixelOrigin());
    },
    // @method wrapLatLng(latlng: LatLng): LatLng
    // Returns a `LatLng` where `lat` and `lng` has been wrapped according to the
    // map's CRS's `wrapLat` and `wrapLng` properties, if they are outside the
    // CRS's bounds.
    // By default this means longitude is wrapped around the dateline so its
    // value is between -180 and +180 degrees.
    wrapLatLng: function(latlng) {
      return this.options.crs.wrapLatLng(toLatLng(latlng));
    },
    // @method wrapLatLngBounds(bounds: LatLngBounds): LatLngBounds
    // Returns a `LatLngBounds` with the same size as the given one, ensuring that
    // its center is within the CRS's bounds.
    // By default this means the center longitude is wrapped around the dateline so its
    // value is between -180 and +180 degrees, and the majority of the bounds
    // overlaps the CRS's bounds.
    wrapLatLngBounds: function(latlng) {
      return this.options.crs.wrapLatLngBounds(toLatLngBounds(latlng));
    },
    // @method distance(latlng1: LatLng, latlng2: LatLng): Number
    // Returns the distance between two geographical coordinates according to
    // the map's CRS. By default this measures distance in meters.
    distance: function(latlng1, latlng2) {
      return this.options.crs.distance(toLatLng(latlng1), toLatLng(latlng2));
    },
    // @method containerPointToLayerPoint(point: Point): Point
    // Given a pixel coordinate relative to the map container, returns the corresponding
    // pixel coordinate relative to the [origin pixel](#map-getpixelorigin).
    containerPointToLayerPoint: function(point) {
      return toPoint(point).subtract(this._getMapPanePos());
    },
    // @method layerPointToContainerPoint(point: Point): Point
    // Given a pixel coordinate relative to the [origin pixel](#map-getpixelorigin),
    // returns the corresponding pixel coordinate relative to the map container.
    layerPointToContainerPoint: function(point) {
      return toPoint(point).add(this._getMapPanePos());
    },
    // @method containerPointToLatLng(point: Point): LatLng
    // Given a pixel coordinate relative to the map container, returns
    // the corresponding geographical coordinate (for the current zoom level).
    containerPointToLatLng: function(point) {
      var layerPoint = this.containerPointToLayerPoint(toPoint(point));
      return this.layerPointToLatLng(layerPoint);
    },
    // @method latLngToContainerPoint(latlng: LatLng): Point
    // Given a geographical coordinate, returns the corresponding pixel coordinate
    // relative to the map container.
    latLngToContainerPoint: function(latlng) {
      return this.layerPointToContainerPoint(this.latLngToLayerPoint(toLatLng(latlng)));
    },
    // @method mouseEventToContainerPoint(ev: MouseEvent): Point
    // Given a MouseEvent object, returns the pixel coordinate relative to the
    // map container where the event took place.
    mouseEventToContainerPoint: function(e) {
      return getMousePosition(e, this._container);
    },
    // @method mouseEventToLayerPoint(ev: MouseEvent): Point
    // Given a MouseEvent object, returns the pixel coordinate relative to
    // the [origin pixel](#map-getpixelorigin) where the event took place.
    mouseEventToLayerPoint: function(e) {
      return this.containerPointToLayerPoint(this.mouseEventToContainerPoint(e));
    },
    // @method mouseEventToLatLng(ev: MouseEvent): LatLng
    // Given a MouseEvent object, returns geographical coordinate where the
    // event took place.
    mouseEventToLatLng: function(e) {
      return this.layerPointToLatLng(this.mouseEventToLayerPoint(e));
    },
    // map initialization methods
    _initContainer: function(id) {
      var container = this._container = get(id);
      if (!container) {
        throw new Error("Map container not found.");
      } else if (container._leaflet_id) {
        throw new Error("Map container is already initialized.");
      }
      on(container, "scroll", this._onScroll, this);
      this._containerId = stamp(container);
    },
    _initLayout: function() {
      var container = this._container;
      this._fadeAnimated = this.options.fadeAnimation && Browser.any3d;
      addClass(container, "leaflet-container" + (Browser.touch ? " leaflet-touch" : "") + (Browser.retina ? " leaflet-retina" : "") + (Browser.ielt9 ? " leaflet-oldie" : "") + (Browser.safari ? " leaflet-safari" : "") + (this._fadeAnimated ? " leaflet-fade-anim" : ""));
      var position = getStyle(container, "position");
      if (position !== "absolute" && position !== "relative" && position !== "fixed" && position !== "sticky") {
        container.style.position = "relative";
      }
      this._initPanes();
      if (this._initControlPos) {
        this._initControlPos();
      }
    },
    _initPanes: function() {
      var panes = this._panes = {};
      this._paneRenderers = {};
      this._mapPane = this.createPane("mapPane", this._container);
      setPosition(this._mapPane, new Point(0, 0));
      this.createPane("tilePane");
      this.createPane("overlayPane");
      this.createPane("shadowPane");
      this.createPane("markerPane");
      this.createPane("tooltipPane");
      this.createPane("popupPane");
      if (!this.options.markerZoomAnimation) {
        addClass(panes.markerPane, "leaflet-zoom-hide");
        addClass(panes.shadowPane, "leaflet-zoom-hide");
      }
    },
    // private methods that modify map state
    // @section Map state change events
    _resetView: function(center, zoom2, noMoveStart) {
      setPosition(this._mapPane, new Point(0, 0));
      var loading = !this._loaded;
      this._loaded = true;
      zoom2 = this._limitZoom(zoom2);
      this.fire("viewprereset");
      var zoomChanged = this._zoom !== zoom2;
      this._moveStart(zoomChanged, noMoveStart)._move(center, zoom2)._moveEnd(zoomChanged);
      this.fire("viewreset");
      if (loading) {
        this.fire("load");
      }
    },
    _moveStart: function(zoomChanged, noMoveStart) {
      if (zoomChanged) {
        this.fire("zoomstart");
      }
      if (!noMoveStart) {
        this.fire("movestart");
      }
      return this;
    },
    _move: function(center, zoom2, data, supressEvent) {
      if (zoom2 === void 0) {
        zoom2 = this._zoom;
      }
      var zoomChanged = this._zoom !== zoom2;
      this._zoom = zoom2;
      this._lastCenter = center;
      this._pixelOrigin = this._getNewPixelOrigin(center);
      if (!supressEvent) {
        if (zoomChanged || data && data.pinch) {
          this.fire("zoom", data);
        }
        this.fire("move", data);
      } else if (data && data.pinch) {
        this.fire("zoom", data);
      }
      return this;
    },
    _moveEnd: function(zoomChanged) {
      if (zoomChanged) {
        this.fire("zoomend");
      }
      return this.fire("moveend");
    },
    _stop: function() {
      cancelAnimFrame(this._flyToFrame);
      if (this._panAnim) {
        this._panAnim.stop();
      }
      return this;
    },
    _rawPanBy: function(offset) {
      setPosition(this._mapPane, this._getMapPanePos().subtract(offset));
    },
    _getZoomSpan: function() {
      return this.getMaxZoom() - this.getMinZoom();
    },
    _panInsideMaxBounds: function() {
      if (!this._enforcingBounds) {
        this.panInsideBounds(this.options.maxBounds);
      }
    },
    _checkIfLoaded: function() {
      if (!this._loaded) {
        throw new Error("Set map center and zoom first.");
      }
    },
    // DOM event handling
    // @section Interaction events
    _initEvents: function(remove2) {
      this._targets = {};
      this._targets[stamp(this._container)] = this;
      var onOff = remove2 ? off : on;
      onOff(this._container, "click dblclick mousedown mouseup mouseover mouseout mousemove contextmenu keypress keydown keyup", this._handleDOMEvent, this);
      if (this.options.trackResize) {
        onOff(window, "resize", this._onResize, this);
      }
      if (Browser.any3d && this.options.transform3DLimit) {
        (remove2 ? this.off : this.on).call(this, "moveend", this._onMoveEnd);
      }
    },
    _onResize: function() {
      cancelAnimFrame(this._resizeRequest);
      this._resizeRequest = requestAnimFrame(
        function() {
          this.invalidateSize({ debounceMoveend: true });
        },
        this
      );
    },
    _onScroll: function() {
      this._container.scrollTop = 0;
      this._container.scrollLeft = 0;
    },
    _onMoveEnd: function() {
      var pos = this._getMapPanePos();
      if (Math.max(Math.abs(pos.x), Math.abs(pos.y)) >= this.options.transform3DLimit) {
        this._resetView(this.getCenter(), this.getZoom());
      }
    },
    _findEventTargets: function(e, type2) {
      var targets = [], target, isHover = type2 === "mouseout" || type2 === "mouseover", src = e.target || e.srcElement, dragging = false;
      while (src) {
        target = this._targets[stamp(src)];
        if (target && (type2 === "click" || type2 === "preclick") && this._draggableMoved(target)) {
          dragging = true;
          break;
        }
        if (target && target.listens(type2, true)) {
          if (isHover && !isExternalTarget(src, e)) {
            break;
          }
          targets.push(target);
          if (isHover) {
            break;
          }
        }
        if (src === this._container) {
          break;
        }
        src = src.parentNode;
      }
      if (!targets.length && !dragging && !isHover && this.listens(type2, true)) {
        targets = [this];
      }
      return targets;
    },
    _isClickDisabled: function(el) {
      while (el && el !== this._container) {
        if (el["_leaflet_disable_click"]) {
          return true;
        }
        el = el.parentNode;
      }
    },
    _handleDOMEvent: function(e) {
      var el = e.target || e.srcElement;
      if (!this._loaded || el["_leaflet_disable_events"] || e.type === "click" && this._isClickDisabled(el)) {
        return;
      }
      var type2 = e.type;
      if (type2 === "mousedown") {
        preventOutline(el);
      }
      this._fireDOMEvent(e, type2);
    },
    _mouseEvents: ["click", "dblclick", "mouseover", "mouseout", "contextmenu"],
    _fireDOMEvent: function(e, type2, canvasTargets) {
      if (e.type === "click") {
        var synth = extend({}, e);
        synth.type = "preclick";
        this._fireDOMEvent(synth, synth.type, canvasTargets);
      }
      var targets = this._findEventTargets(e, type2);
      if (canvasTargets) {
        var filtered = [];
        for (var i = 0; i < canvasTargets.length; i++) {
          if (canvasTargets[i].listens(type2, true)) {
            filtered.push(canvasTargets[i]);
          }
        }
        targets = filtered.concat(targets);
      }
      if (!targets.length) {
        return;
      }
      if (type2 === "contextmenu") {
        preventDefault(e);
      }
      var target = targets[0];
      var data = {
        originalEvent: e
      };
      if (e.type !== "keypress" && e.type !== "keydown" && e.type !== "keyup") {
        var isMarker = target.getLatLng && (!target._radius || target._radius <= 10);
        data.containerPoint = isMarker ? this.latLngToContainerPoint(target.getLatLng()) : this.mouseEventToContainerPoint(e);
        data.layerPoint = this.containerPointToLayerPoint(data.containerPoint);
        data.latlng = isMarker ? target.getLatLng() : this.layerPointToLatLng(data.layerPoint);
      }
      for (i = 0; i < targets.length; i++) {
        targets[i].fire(type2, data, true);
        if (data.originalEvent._stopped || targets[i].options.bubblingMouseEvents === false && indexOf(this._mouseEvents, type2) !== -1) {
          return;
        }
      }
    },
    _draggableMoved: function(obj2) {
      obj2 = obj2.dragging && obj2.dragging.enabled() ? obj2 : this;
      return obj2.dragging && obj2.dragging.moved() || this.boxZoom && this.boxZoom.moved();
    },
    _clearHandlers: function() {
      for (var i = 0, len = this._handlers.length; i < len; i++) {
        this._handlers[i].disable();
      }
    },
    // @section Other Methods
    // @method whenReady(fn: Function, context?: Object): this
    // Runs the given function `fn` when the map gets initialized with
    // a view (center and zoom) and at least one layer, or immediately
    // if it's already initialized, optionally passing a function context.
    whenReady: function(callback, context) {
      if (this._loaded) {
        callback.call(context || this, { target: this });
      } else {
        this.on("load", callback, context);
      }
      return this;
    },
    // private methods for getting map state
    _getMapPanePos: function() {
      return getPosition(this._mapPane) || new Point(0, 0);
    },
    _moved: function() {
      var pos = this._getMapPanePos();
      return pos && !pos.equals([0, 0]);
    },
    _getTopLeftPoint: function(center, zoom2) {
      var pixelOrigin = center && zoom2 !== void 0 ? this._getNewPixelOrigin(center, zoom2) : this.getPixelOrigin();
      return pixelOrigin.subtract(this._getMapPanePos());
    },
    _getNewPixelOrigin: function(center, zoom2) {
      var viewHalf = this.getSize()._divideBy(2);
      return this.project(center, zoom2)._subtract(viewHalf)._add(this._getMapPanePos())._round();
    },
    _latLngToNewLayerPoint: function(latlng, zoom2, center) {
      var topLeft = this._getNewPixelOrigin(center, zoom2);
      return this.project(latlng, zoom2)._subtract(topLeft);
    },
    _latLngBoundsToNewLayerBounds: function(latLngBounds, zoom2, center) {
      var topLeft = this._getNewPixelOrigin(center, zoom2);
      return toBounds([
        this.project(latLngBounds.getSouthWest(), zoom2)._subtract(topLeft),
        this.project(latLngBounds.getNorthWest(), zoom2)._subtract(topLeft),
        this.project(latLngBounds.getSouthEast(), zoom2)._subtract(topLeft),
        this.project(latLngBounds.getNorthEast(), zoom2)._subtract(topLeft)
      ]);
    },
    // layer point of the current center
    _getCenterLayerPoint: function() {
      return this.containerPointToLayerPoint(this.getSize()._divideBy(2));
    },
    // offset of the specified place to the current center in pixels
    _getCenterOffset: function(latlng) {
      return this.latLngToLayerPoint(latlng).subtract(this._getCenterLayerPoint());
    },
    // adjust center for view to get inside bounds
    _limitCenter: function(center, zoom2, bounds) {
      if (!bounds) {
        return center;
      }
      var centerPoint = this.project(center, zoom2), viewHalf = this.getSize().divideBy(2), viewBounds = new Bounds(centerPoint.subtract(viewHalf), centerPoint.add(viewHalf)), offset = this._getBoundsOffset(viewBounds, bounds, zoom2);
      if (Math.abs(offset.x) <= 1 && Math.abs(offset.y) <= 1) {
        return center;
      }
      return this.unproject(centerPoint.add(offset), zoom2);
    },
    // adjust offset for view to get inside bounds
    _limitOffset: function(offset, bounds) {
      if (!bounds) {
        return offset;
      }
      var viewBounds = this.getPixelBounds(), newBounds = new Bounds(viewBounds.min.add(offset), viewBounds.max.add(offset));
      return offset.add(this._getBoundsOffset(newBounds, bounds));
    },
    // returns offset needed for pxBounds to get inside maxBounds at a specified zoom
    _getBoundsOffset: function(pxBounds, maxBounds, zoom2) {
      var projectedMaxBounds = toBounds(
        this.project(maxBounds.getNorthEast(), zoom2),
        this.project(maxBounds.getSouthWest(), zoom2)
      ), minOffset = projectedMaxBounds.min.subtract(pxBounds.min), maxOffset = projectedMaxBounds.max.subtract(pxBounds.max), dx = this._rebound(minOffset.x, -maxOffset.x), dy = this._rebound(minOffset.y, -maxOffset.y);
      return new Point(dx, dy);
    },
    _rebound: function(left, right) {
      return left + right > 0 ? Math.round(left - right) / 2 : Math.max(0, Math.ceil(left)) - Math.max(0, Math.floor(right));
    },
    _limitZoom: function(zoom2) {
      var min = this.getMinZoom(), max = this.getMaxZoom(), snap = Browser.any3d ? this.options.zoomSnap : 1;
      if (snap) {
        zoom2 = Math.round(zoom2 / snap) * snap;
      }
      return Math.max(min, Math.min(max, zoom2));
    },
    _onPanTransitionStep: function() {
      this.fire("move");
    },
    _onPanTransitionEnd: function() {
      removeClass(this._mapPane, "leaflet-pan-anim");
      this.fire("moveend");
    },
    _tryAnimatedPan: function(center, options3) {
      var offset = this._getCenterOffset(center)._trunc();
      if ((options3 && options3.animate) !== true && !this.getSize().contains(offset)) {
        return false;
      }
      this.panBy(offset, options3);
      return true;
    },
    _createAnimProxy: function() {
      var proxy = this._proxy = create$1("div", "leaflet-proxy leaflet-zoom-animated");
      this._panes.mapPane.appendChild(proxy);
      this.on("zoomanim", function(e) {
        var prop = TRANSFORM, transform = this._proxy.style[prop];
        setTransform(this._proxy, this.project(e.center, e.zoom), this.getZoomScale(e.zoom, 1));
        if (transform === this._proxy.style[prop] && this._animatingZoom) {
          this._onZoomTransitionEnd();
        }
      }, this);
      this.on("load moveend", this._animMoveEnd, this);
      this._on("unload", this._destroyAnimProxy, this);
    },
    _destroyAnimProxy: function() {
      remove(this._proxy);
      this.off("load moveend", this._animMoveEnd, this);
      delete this._proxy;
    },
    _animMoveEnd: function() {
      var c = this.getCenter(), z = this.getZoom();
      setTransform(this._proxy, this.project(c, z), this.getZoomScale(z, 1));
    },
    _catchTransitionEnd: function(e) {
      if (this._animatingZoom && e.propertyName.indexOf("transform") >= 0) {
        this._onZoomTransitionEnd();
      }
    },
    _nothingToAnimate: function() {
      return !this._container.getElementsByClassName("leaflet-zoom-animated").length;
    },
    _tryAnimatedZoom: function(center, zoom2, options3) {
      if (this._animatingZoom) {
        return true;
      }
      options3 = options3 || {};
      if (!this._zoomAnimated || options3.animate === false || this._nothingToAnimate() || Math.abs(zoom2 - this._zoom) > this.options.zoomAnimationThreshold) {
        return false;
      }
      var scale2 = this.getZoomScale(zoom2), offset = this._getCenterOffset(center)._divideBy(1 - 1 / scale2);
      if (options3.animate !== true && !this.getSize().contains(offset)) {
        return false;
      }
      requestAnimFrame(function() {
        this._moveStart(true, options3.noMoveStart || false)._animateZoom(center, zoom2, true);
      }, this);
      return true;
    },
    _animateZoom: function(center, zoom2, startAnim, noUpdate) {
      if (!this._mapPane) {
        return;
      }
      if (startAnim) {
        this._animatingZoom = true;
        this._animateToCenter = center;
        this._animateToZoom = zoom2;
        addClass(this._mapPane, "leaflet-zoom-anim");
      }
      this.fire("zoomanim", {
        center,
        zoom: zoom2,
        noUpdate
      });
      if (!this._tempFireZoomEvent) {
        this._tempFireZoomEvent = this._zoom !== this._animateToZoom;
      }
      this._move(this._animateToCenter, this._animateToZoom, void 0, true);
      setTimeout(bind(this._onZoomTransitionEnd, this), 250);
    },
    _onZoomTransitionEnd: function() {
      if (!this._animatingZoom) {
        return;
      }
      if (this._mapPane) {
        removeClass(this._mapPane, "leaflet-zoom-anim");
      }
      this._animatingZoom = false;
      this._move(this._animateToCenter, this._animateToZoom, void 0, true);
      if (this._tempFireZoomEvent) {
        this.fire("zoom");
      }
      delete this._tempFireZoomEvent;
      this.fire("move");
      this._moveEnd(true);
    }
  });
  function createMap(id, options3) {
    return new Map2(id, options3);
  }
  var Control = Class.extend({
    // @section
    // @aka Control Options
    options: {
      // @option position: String = 'topright'
      // The position of the control (one of the map corners). Possible values are `'topleft'`,
      // `'topright'`, `'bottomleft'` or `'bottomright'`
      position: "topright"
    },
    initialize: function(options3) {
      setOptions(this, options3);
    },
    /* @section
     * Classes extending L.Control will inherit the following methods:
     *
     * @method getPosition: string
     * Returns the position of the control.
     */
    getPosition: function() {
      return this.options.position;
    },
    // @method setPosition(position: string): this
    // Sets the position of the control.
    setPosition: function(position) {
      var map = this._map;
      if (map) {
        map.removeControl(this);
      }
      this.options.position = position;
      if (map) {
        map.addControl(this);
      }
      return this;
    },
    // @method getContainer: HTMLElement
    // Returns the HTMLElement that contains the control.
    getContainer: function() {
      return this._container;
    },
    // @method addTo(map: Map): this
    // Adds the control to the given map.
    addTo: function(map) {
      this.remove();
      this._map = map;
      var container = this._container = this.onAdd(map), pos = this.getPosition(), corner = map._controlCorners[pos];
      addClass(container, "leaflet-control");
      if (pos.indexOf("bottom") !== -1) {
        corner.insertBefore(container, corner.firstChild);
      } else {
        corner.appendChild(container);
      }
      this._map.on("unload", this.remove, this);
      return this;
    },
    // @method remove: this
    // Removes the control from the map it is currently active on.
    remove: function() {
      if (!this._map) {
        return this;
      }
      remove(this._container);
      if (this.onRemove) {
        this.onRemove(this._map);
      }
      this._map.off("unload", this.remove, this);
      this._map = null;
      return this;
    },
    _refocusOnMap: function(e) {
      if (this._map && e && e.screenX > 0 && e.screenY > 0) {
        this._map.getContainer().focus();
      }
    }
  });
  var control = function(options3) {
    return new Control(options3);
  };
  Map2.include({
    // @method addControl(control: Control): this
    // Adds the given control to the map
    addControl: function(control2) {
      control2.addTo(this);
      return this;
    },
    // @method removeControl(control: Control): this
    // Removes the given control from the map
    removeControl: function(control2) {
      control2.remove();
      return this;
    },
    _initControlPos: function() {
      var corners = this._controlCorners = {}, l = "leaflet-", container = this._controlContainer = create$1("div", l + "control-container", this._container);
      function createCorner(vSide, hSide) {
        var className = l + vSide + " " + l + hSide;
        corners[vSide + hSide] = create$1("div", className, container);
      }
      createCorner("top", "left");
      createCorner("top", "right");
      createCorner("bottom", "left");
      createCorner("bottom", "right");
    },
    _clearControlPos: function() {
      for (var i in this._controlCorners) {
        remove(this._controlCorners[i]);
      }
      remove(this._controlContainer);
      delete this._controlCorners;
      delete this._controlContainer;
    }
  });
  var Layers = Control.extend({
    // @section
    // @aka Control.Layers options
    options: {
      // @option collapsed: Boolean = true
      // If `true`, the control will be collapsed into an icon and expanded on mouse hover, touch, or keyboard activation.
      collapsed: true,
      position: "topright",
      // @option autoZIndex: Boolean = true
      // If `true`, the control will assign zIndexes in increasing order to all of its layers so that the order is preserved when switching them on/off.
      autoZIndex: true,
      // @option hideSingleBase: Boolean = false
      // If `true`, the base layers in the control will be hidden when there is only one.
      hideSingleBase: false,
      // @option sortLayers: Boolean = false
      // Whether to sort the layers. When `false`, layers will keep the order
      // in which they were added to the control.
      sortLayers: false,
      // @option sortFunction: Function = *
      // A [compare function](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)
      // that will be used for sorting the layers, when `sortLayers` is `true`.
      // The function receives both the `L.Layer` instances and their names, as in
      // `sortFunction(layerA, layerB, nameA, nameB)`.
      // By default, it sorts layers alphabetically by their name.
      sortFunction: function(layerA, layerB, nameA, nameB) {
        return nameA < nameB ? -1 : nameB < nameA ? 1 : 0;
      }
    },
    initialize: function(baseLayers, overlays, options3) {
      setOptions(this, options3);
      this._layerControlInputs = [];
      this._layers = [];
      this._lastZIndex = 0;
      this._handlingClick = false;
      this._preventClick = false;
      for (var i in baseLayers) {
        this._addLayer(baseLayers[i], i);
      }
      for (i in overlays) {
        this._addLayer(overlays[i], i, true);
      }
    },
    onAdd: function(map) {
      this._initLayout();
      this._update();
      this._map = map;
      map.on("zoomend", this._checkDisabledLayers, this);
      for (var i = 0; i < this._layers.length; i++) {
        this._layers[i].layer.on("add remove", this._onLayerChange, this);
      }
      return this._container;
    },
    addTo: function(map) {
      Control.prototype.addTo.call(this, map);
      return this._expandIfNotCollapsed();
    },
    onRemove: function() {
      this._map.off("zoomend", this._checkDisabledLayers, this);
      for (var i = 0; i < this._layers.length; i++) {
        this._layers[i].layer.off("add remove", this._onLayerChange, this);
      }
    },
    // @method addBaseLayer(layer: Layer, name: String): this
    // Adds a base layer (radio button entry) with the given name to the control.
    addBaseLayer: function(layer, name) {
      this._addLayer(layer, name);
      return this._map ? this._update() : this;
    },
    // @method addOverlay(layer: Layer, name: String): this
    // Adds an overlay (checkbox entry) with the given name to the control.
    addOverlay: function(layer, name) {
      this._addLayer(layer, name, true);
      return this._map ? this._update() : this;
    },
    // @method removeLayer(layer: Layer): this
    // Remove the given layer from the control.
    removeLayer: function(layer) {
      layer.off("add remove", this._onLayerChange, this);
      var obj2 = this._getLayer(stamp(layer));
      if (obj2) {
        this._layers.splice(this._layers.indexOf(obj2), 1);
      }
      return this._map ? this._update() : this;
    },
    // @method expand(): this
    // Expand the control container if collapsed.
    expand: function() {
      addClass(this._container, "leaflet-control-layers-expanded");
      this._section.style.height = null;
      var acceptableHeight = this._map.getSize().y - (this._container.offsetTop + 50);
      if (acceptableHeight < this._section.clientHeight) {
        addClass(this._section, "leaflet-control-layers-scrollbar");
        this._section.style.height = acceptableHeight + "px";
      } else {
        removeClass(this._section, "leaflet-control-layers-scrollbar");
      }
      this._checkDisabledLayers();
      return this;
    },
    // @method collapse(): this
    // Collapse the control container if expanded.
    collapse: function() {
      removeClass(this._container, "leaflet-control-layers-expanded");
      return this;
    },
    _initLayout: function() {
      var className = "leaflet-control-layers", container = this._container = create$1("div", className), collapsed = this.options.collapsed;
      container.setAttribute("aria-haspopup", true);
      disableClickPropagation(container);
      disableScrollPropagation(container);
      var section = this._section = create$1("section", className + "-list");
      if (collapsed) {
        this._map.on("click", this.collapse, this);
        on(container, {
          mouseenter: this._expandSafely,
          mouseleave: this.collapse
        }, this);
      }
      var link = this._layersLink = create$1("a", className + "-toggle", container);
      link.href = "#";
      link.title = "Layers";
      link.setAttribute("role", "button");
      on(link, {
        keydown: function(e) {
          if (e.keyCode === 13) {
            this._expandSafely();
          }
        },
        // Certain screen readers intercept the key event and instead send a click event
        click: function(e) {
          preventDefault(e);
          this._expandSafely();
        }
      }, this);
      if (!collapsed) {
        this.expand();
      }
      this._baseLayersList = create$1("div", className + "-base", section);
      this._separator = create$1("div", className + "-separator", section);
      this._overlaysList = create$1("div", className + "-overlays", section);
      container.appendChild(section);
    },
    _getLayer: function(id) {
      for (var i = 0; i < this._layers.length; i++) {
        if (this._layers[i] && stamp(this._layers[i].layer) === id) {
          return this._layers[i];
        }
      }
    },
    _addLayer: function(layer, name, overlay) {
      if (this._map) {
        layer.on("add remove", this._onLayerChange, this);
      }
      this._layers.push({
        layer,
        name,
        overlay
      });
      if (this.options.sortLayers) {
        this._layers.sort(bind(function(a, b) {
          return this.options.sortFunction(a.layer, b.layer, a.name, b.name);
        }, this));
      }
      if (this.options.autoZIndex && layer.setZIndex) {
        this._lastZIndex++;
        layer.setZIndex(this._lastZIndex);
      }
      this._expandIfNotCollapsed();
    },
    _update: function() {
      if (!this._container) {
        return this;
      }
      empty(this._baseLayersList);
      empty(this._overlaysList);
      this._layerControlInputs = [];
      var baseLayersPresent, overlaysPresent, i, obj2, baseLayersCount = 0;
      for (i = 0; i < this._layers.length; i++) {
        obj2 = this._layers[i];
        this._addItem(obj2);
        overlaysPresent = overlaysPresent || obj2.overlay;
        baseLayersPresent = baseLayersPresent || !obj2.overlay;
        baseLayersCount += !obj2.overlay ? 1 : 0;
      }
      if (this.options.hideSingleBase) {
        baseLayersPresent = baseLayersPresent && baseLayersCount > 1;
        this._baseLayersList.style.display = baseLayersPresent ? "" : "none";
      }
      this._separator.style.display = overlaysPresent && baseLayersPresent ? "" : "none";
      return this;
    },
    _onLayerChange: function(e) {
      if (!this._handlingClick) {
        this._update();
      }
      var obj2 = this._getLayer(stamp(e.target));
      var type2 = obj2.overlay ? e.type === "add" ? "overlayadd" : "overlayremove" : e.type === "add" ? "baselayerchange" : null;
      if (type2) {
        this._map.fire(type2, obj2);
      }
    },
    // IE7 bugs out if you create a radio dynamically, so you have to do it this hacky way (see https://stackoverflow.com/a/119079)
    _createRadioElement: function(name, checked) {
      var radioHtml = '<input type="radio" class="leaflet-control-layers-selector" name="' + name + '"' + (checked ? ' checked="checked"' : "") + "/>";
      var radioFragment = document.createElement("div");
      radioFragment.innerHTML = radioHtml;
      return radioFragment.firstChild;
    },
    _addItem: function(obj2) {
      var label = document.createElement("label"), checked = this._map.hasLayer(obj2.layer), input;
      if (obj2.overlay) {
        input = document.createElement("input");
        input.type = "checkbox";
        input.className = "leaflet-control-layers-selector";
        input.defaultChecked = checked;
      } else {
        input = this._createRadioElement("leaflet-base-layers_" + stamp(this), checked);
      }
      this._layerControlInputs.push(input);
      input.layerId = stamp(obj2.layer);
      on(input, "click", this._onInputClick, this);
      var name = document.createElement("span");
      name.innerHTML = " " + obj2.name;
      var holder = document.createElement("span");
      label.appendChild(holder);
      holder.appendChild(input);
      holder.appendChild(name);
      var container = obj2.overlay ? this._overlaysList : this._baseLayersList;
      container.appendChild(label);
      this._checkDisabledLayers();
      return label;
    },
    _onInputClick: function() {
      if (this._preventClick) {
        return;
      }
      var inputs = this._layerControlInputs, input, layer;
      var addedLayers = [], removedLayers = [];
      this._handlingClick = true;
      for (var i = inputs.length - 1; i >= 0; i--) {
        input = inputs[i];
        layer = this._getLayer(input.layerId).layer;
        if (input.checked) {
          addedLayers.push(layer);
        } else if (!input.checked) {
          removedLayers.push(layer);
        }
      }
      for (i = 0; i < removedLayers.length; i++) {
        if (this._map.hasLayer(removedLayers[i])) {
          this._map.removeLayer(removedLayers[i]);
        }
      }
      for (i = 0; i < addedLayers.length; i++) {
        if (!this._map.hasLayer(addedLayers[i])) {
          this._map.addLayer(addedLayers[i]);
        }
      }
      this._handlingClick = false;
      this._refocusOnMap();
    },
    _checkDisabledLayers: function() {
      var inputs = this._layerControlInputs, input, layer, zoom2 = this._map.getZoom();
      for (var i = inputs.length - 1; i >= 0; i--) {
        input = inputs[i];
        layer = this._getLayer(input.layerId).layer;
        input.disabled = layer.options.minZoom !== void 0 && zoom2 < layer.options.minZoom || layer.options.maxZoom !== void 0 && zoom2 > layer.options.maxZoom;
      }
    },
    _expandIfNotCollapsed: function() {
      if (this._map && !this.options.collapsed) {
        this.expand();
      }
      return this;
    },
    _expandSafely: function() {
      var section = this._section;
      this._preventClick = true;
      on(section, "click", preventDefault);
      this.expand();
      var that = this;
      setTimeout(function() {
        off(section, "click", preventDefault);
        that._preventClick = false;
      });
    }
  });
  var layers = function(baseLayers, overlays, options3) {
    return new Layers(baseLayers, overlays, options3);
  };
  var Zoom = Control.extend({
    // @section
    // @aka Control.Zoom options
    options: {
      position: "topleft",
      // @option zoomInText: String = '<span aria-hidden="true">+</span>'
      // The text set on the 'zoom in' button.
      zoomInText: '<span aria-hidden="true">+</span>',
      // @option zoomInTitle: String = 'Zoom in'
      // The title set on the 'zoom in' button.
      zoomInTitle: "Zoom in",
      // @option zoomOutText: String = '<span aria-hidden="true">&#x2212;</span>'
      // The text set on the 'zoom out' button.
      zoomOutText: '<span aria-hidden="true">&#x2212;</span>',
      // @option zoomOutTitle: String = 'Zoom out'
      // The title set on the 'zoom out' button.
      zoomOutTitle: "Zoom out"
    },
    onAdd: function(map) {
      var zoomName = "leaflet-control-zoom", container = create$1("div", zoomName + " leaflet-bar"), options3 = this.options;
      this._zoomInButton = this._createButton(
        options3.zoomInText,
        options3.zoomInTitle,
        zoomName + "-in",
        container,
        this._zoomIn
      );
      this._zoomOutButton = this._createButton(
        options3.zoomOutText,
        options3.zoomOutTitle,
        zoomName + "-out",
        container,
        this._zoomOut
      );
      this._updateDisabled();
      map.on("zoomend zoomlevelschange", this._updateDisabled, this);
      return container;
    },
    onRemove: function(map) {
      map.off("zoomend zoomlevelschange", this._updateDisabled, this);
    },
    disable: function() {
      this._disabled = true;
      this._updateDisabled();
      return this;
    },
    enable: function() {
      this._disabled = false;
      this._updateDisabled();
      return this;
    },
    _zoomIn: function(e) {
      if (!this._disabled && this._map._zoom < this._map.getMaxZoom()) {
        this._map.zoomIn(this._map.options.zoomDelta * (e.shiftKey ? 3 : 1));
      }
    },
    _zoomOut: function(e) {
      if (!this._disabled && this._map._zoom > this._map.getMinZoom()) {
        this._map.zoomOut(this._map.options.zoomDelta * (e.shiftKey ? 3 : 1));
      }
    },
    _createButton: function(html, title, className, container, fn) {
      var link = create$1("a", className, container);
      link.innerHTML = html;
      link.href = "#";
      link.title = title;
      link.setAttribute("role", "button");
      link.setAttribute("aria-label", title);
      disableClickPropagation(link);
      on(link, "click", stop);
      on(link, "click", fn, this);
      on(link, "click", this._refocusOnMap, this);
      return link;
    },
    _updateDisabled: function() {
      var map = this._map, className = "leaflet-disabled";
      removeClass(this._zoomInButton, className);
      removeClass(this._zoomOutButton, className);
      this._zoomInButton.setAttribute("aria-disabled", "false");
      this._zoomOutButton.setAttribute("aria-disabled", "false");
      if (this._disabled || map._zoom === map.getMinZoom()) {
        addClass(this._zoomOutButton, className);
        this._zoomOutButton.setAttribute("aria-disabled", "true");
      }
      if (this._disabled || map._zoom === map.getMaxZoom()) {
        addClass(this._zoomInButton, className);
        this._zoomInButton.setAttribute("aria-disabled", "true");
      }
    }
  });
  Map2.mergeOptions({
    zoomControl: true
  });
  Map2.addInitHook(function() {
    if (this.options.zoomControl) {
      this.zoomControl = new Zoom();
      this.addControl(this.zoomControl);
    }
  });
  var zoom = function(options3) {
    return new Zoom(options3);
  };
  var Scale = Control.extend({
    // @section
    // @aka Control.Scale options
    options: {
      position: "bottomleft",
      // @option maxWidth: Number = 100
      // Maximum width of the control in pixels. The width is set dynamically to show round values (e.g. 100, 200, 500).
      maxWidth: 100,
      // @option metric: Boolean = True
      // Whether to show the metric scale line (m/km).
      metric: true,
      // @option imperial: Boolean = True
      // Whether to show the imperial scale line (mi/ft).
      imperial: true
      // @option updateWhenIdle: Boolean = false
      // If `true`, the control is updated on [`moveend`](#map-moveend), otherwise it's always up-to-date (updated on [`move`](#map-move)).
    },
    onAdd: function(map) {
      var className = "leaflet-control-scale", container = create$1("div", className), options3 = this.options;
      this._addScales(options3, className + "-line", container);
      map.on(options3.updateWhenIdle ? "moveend" : "move", this._update, this);
      map.whenReady(this._update, this);
      return container;
    },
    onRemove: function(map) {
      map.off(this.options.updateWhenIdle ? "moveend" : "move", this._update, this);
    },
    _addScales: function(options3, className, container) {
      if (options3.metric) {
        this._mScale = create$1("div", className, container);
      }
      if (options3.imperial) {
        this._iScale = create$1("div", className, container);
      }
    },
    _update: function() {
      var map = this._map, y = map.getSize().y / 2;
      var maxMeters = map.distance(
        map.containerPointToLatLng([0, y]),
        map.containerPointToLatLng([this.options.maxWidth, y])
      );
      this._updateScales(maxMeters);
    },
    _updateScales: function(maxMeters) {
      if (this.options.metric && maxMeters) {
        this._updateMetric(maxMeters);
      }
      if (this.options.imperial && maxMeters) {
        this._updateImperial(maxMeters);
      }
    },
    _updateMetric: function(maxMeters) {
      var meters = this._getRoundNum(maxMeters), label = meters < 1e3 ? meters + " m" : meters / 1e3 + " km";
      this._updateScale(this._mScale, label, meters / maxMeters);
    },
    _updateImperial: function(maxMeters) {
      var maxFeet = maxMeters * 3.2808399, maxMiles, miles, feet;
      if (maxFeet > 5280) {
        maxMiles = maxFeet / 5280;
        miles = this._getRoundNum(maxMiles);
        this._updateScale(this._iScale, miles + " mi", miles / maxMiles);
      } else {
        feet = this._getRoundNum(maxFeet);
        this._updateScale(this._iScale, feet + " ft", feet / maxFeet);
      }
    },
    _updateScale: function(scale2, text, ratio) {
      scale2.style.width = Math.round(this.options.maxWidth * ratio) + "px";
      scale2.innerHTML = text;
    },
    _getRoundNum: function(num) {
      var pow10 = Math.pow(10, (Math.floor(num) + "").length - 1), d = num / pow10;
      d = d >= 10 ? 10 : d >= 5 ? 5 : d >= 3 ? 3 : d >= 2 ? 2 : 1;
      return pow10 * d;
    }
  });
  var scale = function(options3) {
    return new Scale(options3);
  };
  var ukrainianFlag = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="8" viewBox="0 0 12 8" class="leaflet-attribution-flag"><path fill="#4C7BE1" d="M0 0h12v4H0z"/><path fill="#FFD500" d="M0 4h12v3H0z"/><path fill="#E0BC00" d="M0 7h12v1H0z"/></svg>';
  var Attribution = Control.extend({
    // @section
    // @aka Control.Attribution options
    options: {
      position: "bottomright",
      // @option prefix: String|false = 'Leaflet'
      // The HTML text shown before the attributions. Pass `false` to disable.
      prefix: '<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">' + (Browser.inlineSvg ? ukrainianFlag + " " : "") + "Leaflet</a>"
    },
    initialize: function(options3) {
      setOptions(this, options3);
      this._attributions = {};
    },
    onAdd: function(map) {
      map.attributionControl = this;
      this._container = create$1("div", "leaflet-control-attribution");
      disableClickPropagation(this._container);
      for (var i in map._layers) {
        if (map._layers[i].getAttribution) {
          this.addAttribution(map._layers[i].getAttribution());
        }
      }
      this._update();
      map.on("layeradd", this._addAttribution, this);
      return this._container;
    },
    onRemove: function(map) {
      map.off("layeradd", this._addAttribution, this);
    },
    _addAttribution: function(ev) {
      if (ev.layer.getAttribution) {
        this.addAttribution(ev.layer.getAttribution());
        ev.layer.once("remove", function() {
          this.removeAttribution(ev.layer.getAttribution());
        }, this);
      }
    },
    // @method setPrefix(prefix: String|false): this
    // The HTML text shown before the attributions. Pass `false` to disable.
    setPrefix: function(prefix) {
      this.options.prefix = prefix;
      this._update();
      return this;
    },
    // @method addAttribution(text: String): this
    // Adds an attribution text (e.g. `'&copy; OpenStreetMap contributors'`).
    addAttribution: function(text) {
      if (!text) {
        return this;
      }
      if (!this._attributions[text]) {
        this._attributions[text] = 0;
      }
      this._attributions[text]++;
      this._update();
      return this;
    },
    // @method removeAttribution(text: String): this
    // Removes an attribution text.
    removeAttribution: function(text) {
      if (!text) {
        return this;
      }
      if (this._attributions[text]) {
        this._attributions[text]--;
        this._update();
      }
      return this;
    },
    _update: function() {
      if (!this._map) {
        return;
      }
      var attribs = [];
      for (var i in this._attributions) {
        if (this._attributions[i]) {
          attribs.push(i);
        }
      }
      var prefixAndAttribs = [];
      if (this.options.prefix) {
        prefixAndAttribs.push(this.options.prefix);
      }
      if (attribs.length) {
        prefixAndAttribs.push(attribs.join(", "));
      }
      this._container.innerHTML = prefixAndAttribs.join(' <span aria-hidden="true">|</span> ');
    }
  });
  Map2.mergeOptions({
    attributionControl: true
  });
  Map2.addInitHook(function() {
    if (this.options.attributionControl) {
      new Attribution().addTo(this);
    }
  });
  var attribution = function(options3) {
    return new Attribution(options3);
  };
  Control.Layers = Layers;
  Control.Zoom = Zoom;
  Control.Scale = Scale;
  Control.Attribution = Attribution;
  control.layers = layers;
  control.zoom = zoom;
  control.scale = scale;
  control.attribution = attribution;
  var Handler = Class.extend({
    initialize: function(map) {
      this._map = map;
    },
    // @method enable(): this
    // Enables the handler
    enable: function() {
      if (this._enabled) {
        return this;
      }
      this._enabled = true;
      this.addHooks();
      return this;
    },
    // @method disable(): this
    // Disables the handler
    disable: function() {
      if (!this._enabled) {
        return this;
      }
      this._enabled = false;
      this.removeHooks();
      return this;
    },
    // @method enabled(): Boolean
    // Returns `true` if the handler is enabled
    enabled: function() {
      return !!this._enabled;
    }
    // @section Extension methods
    // Classes inheriting from `Handler` must implement the two following methods:
    // @method addHooks()
    // Called when the handler is enabled, should add event hooks.
    // @method removeHooks()
    // Called when the handler is disabled, should remove the event hooks added previously.
  });
  Handler.addTo = function(map, name) {
    map.addHandler(name, this);
    return this;
  };
  var START = Browser.touch ? "touchstart mousedown" : "mousedown";
  var Draggable = Evented.extend({
    options: {
      // @section
      // @aka Draggable options
      // @option clickTolerance: Number = 3
      // The max number of pixels a user can shift the mouse pointer during a click
      // for it to be considered a valid click (as opposed to a mouse drag).
      clickTolerance: 3
    },
    // @constructor L.Draggable(el: HTMLElement, dragHandle?: HTMLElement, preventOutline?: Boolean, options?: Draggable options)
    // Creates a `Draggable` object for moving `el` when you start dragging the `dragHandle` element (equals `el` itself by default).
    initialize: function(element, dragStartTarget, preventOutline2, options3) {
      setOptions(this, options3);
      this._element = element;
      this._dragStartTarget = dragStartTarget || element;
      this._preventOutline = preventOutline2;
    },
    // @method enable()
    // Enables the dragging ability
    enable: function() {
      if (this._enabled) {
        return;
      }
      on(this._dragStartTarget, START, this._onDown, this);
      this._enabled = true;
    },
    // @method disable()
    // Disables the dragging ability
    disable: function() {
      if (!this._enabled) {
        return;
      }
      if (Draggable._dragging === this) {
        this.finishDrag(true);
      }
      off(this._dragStartTarget, START, this._onDown, this);
      this._enabled = false;
      this._moved = false;
    },
    _onDown: function(e) {
      if (!this._enabled) {
        return;
      }
      this._moved = false;
      if (hasClass(this._element, "leaflet-zoom-anim")) {
        return;
      }
      if (e.touches && e.touches.length !== 1) {
        if (Draggable._dragging === this) {
          this.finishDrag();
        }
        return;
      }
      if (Draggable._dragging || e.shiftKey || e.which !== 1 && e.button !== 1 && !e.touches) {
        return;
      }
      Draggable._dragging = this;
      if (this._preventOutline) {
        preventOutline(this._element);
      }
      disableImageDrag();
      disableTextSelection();
      if (this._moving) {
        return;
      }
      this.fire("down");
      var first = e.touches ? e.touches[0] : e, sizedParent = getSizedParentNode(this._element);
      this._startPoint = new Point(first.clientX, first.clientY);
      this._startPos = getPosition(this._element);
      this._parentScale = getScale(sizedParent);
      var mouseevent = e.type === "mousedown";
      on(document, mouseevent ? "mousemove" : "touchmove", this._onMove, this);
      on(document, mouseevent ? "mouseup" : "touchend touchcancel", this._onUp, this);
    },
    _onMove: function(e) {
      if (!this._enabled) {
        return;
      }
      if (e.touches && e.touches.length > 1) {
        this._moved = true;
        return;
      }
      var first = e.touches && e.touches.length === 1 ? e.touches[0] : e, offset = new Point(first.clientX, first.clientY)._subtract(this._startPoint);
      if (!offset.x && !offset.y) {
        return;
      }
      if (Math.abs(offset.x) + Math.abs(offset.y) < this.options.clickTolerance) {
        return;
      }
      offset.x /= this._parentScale.x;
      offset.y /= this._parentScale.y;
      preventDefault(e);
      if (!this._moved) {
        this.fire("dragstart");
        this._moved = true;
        addClass(document.body, "leaflet-dragging");
        this._lastTarget = e.target || e.srcElement;
        if (window.SVGElementInstance && this._lastTarget instanceof window.SVGElementInstance) {
          this._lastTarget = this._lastTarget.correspondingUseElement;
        }
        addClass(this._lastTarget, "leaflet-drag-target");
      }
      this._newPos = this._startPos.add(offset);
      this._moving = true;
      this._lastEvent = e;
      this._updatePosition();
    },
    _updatePosition: function() {
      var e = { originalEvent: this._lastEvent };
      this.fire("predrag", e);
      setPosition(this._element, this._newPos);
      this.fire("drag", e);
    },
    _onUp: function() {
      if (!this._enabled) {
        return;
      }
      this.finishDrag();
    },
    finishDrag: function(noInertia) {
      removeClass(document.body, "leaflet-dragging");
      if (this._lastTarget) {
        removeClass(this._lastTarget, "leaflet-drag-target");
        this._lastTarget = null;
      }
      off(document, "mousemove touchmove", this._onMove, this);
      off(document, "mouseup touchend touchcancel", this._onUp, this);
      enableImageDrag();
      enableTextSelection();
      var fireDragend = this._moved && this._moving;
      this._moving = false;
      Draggable._dragging = false;
      if (fireDragend) {
        this.fire("dragend", {
          noInertia,
          distance: this._newPos.distanceTo(this._startPos)
        });
      }
    }
  });
  function clipPolygon(points, bounds, round) {
    var clippedPoints, edges = [1, 4, 2, 8], i, j, k, a, b, len, edge2, p;
    for (i = 0, len = points.length; i < len; i++) {
      points[i]._code = _getBitCode(points[i], bounds);
    }
    for (k = 0; k < 4; k++) {
      edge2 = edges[k];
      clippedPoints = [];
      for (i = 0, len = points.length, j = len - 1; i < len; j = i++) {
        a = points[i];
        b = points[j];
        if (!(a._code & edge2)) {
          if (b._code & edge2) {
            p = _getEdgeIntersection(b, a, edge2, bounds, round);
            p._code = _getBitCode(p, bounds);
            clippedPoints.push(p);
          }
          clippedPoints.push(a);
        } else if (!(b._code & edge2)) {
          p = _getEdgeIntersection(b, a, edge2, bounds, round);
          p._code = _getBitCode(p, bounds);
          clippedPoints.push(p);
        }
      }
      points = clippedPoints;
    }
    return points;
  }
  function polygonCenter(latlngs, crs) {
    var i, j, p1, p2, f, area, x, y, center;
    if (!latlngs || latlngs.length === 0) {
      throw new Error("latlngs not passed");
    }
    if (!isFlat(latlngs)) {
      console.warn("latlngs are not flat! Only the first ring will be used");
      latlngs = latlngs[0];
    }
    var centroidLatLng = toLatLng([0, 0]);
    var bounds = toLatLngBounds(latlngs);
    var areaBounds = bounds.getNorthWest().distanceTo(bounds.getSouthWest()) * bounds.getNorthEast().distanceTo(bounds.getNorthWest());
    if (areaBounds < 1700) {
      centroidLatLng = centroid(latlngs);
    }
    var len = latlngs.length;
    var points = [];
    for (i = 0; i < len; i++) {
      var latlng = toLatLng(latlngs[i]);
      points.push(crs.project(toLatLng([latlng.lat - centroidLatLng.lat, latlng.lng - centroidLatLng.lng])));
    }
    area = x = y = 0;
    for (i = 0, j = len - 1; i < len; j = i++) {
      p1 = points[i];
      p2 = points[j];
      f = p1.y * p2.x - p2.y * p1.x;
      x += (p1.x + p2.x) * f;
      y += (p1.y + p2.y) * f;
      area += f * 3;
    }
    if (area === 0) {
      center = points[0];
    } else {
      center = [x / area, y / area];
    }
    var latlngCenter = crs.unproject(toPoint(center));
    return toLatLng([latlngCenter.lat + centroidLatLng.lat, latlngCenter.lng + centroidLatLng.lng]);
  }
  function centroid(coords) {
    var latSum = 0;
    var lngSum = 0;
    var len = 0;
    for (var i = 0; i < coords.length; i++) {
      var latlng = toLatLng(coords[i]);
      latSum += latlng.lat;
      lngSum += latlng.lng;
      len++;
    }
    return toLatLng([latSum / len, lngSum / len]);
  }
  function simplify(points, tolerance) {
    if (!tolerance || !points.length) {
      return points.slice();
    }
    var sqTolerance = tolerance * tolerance;
    points = _reducePoints(points, sqTolerance);
    points = _simplifyDP(points, sqTolerance);
    return points;
  }
  function pointToSegmentDistance(p, p1, p2) {
    return Math.sqrt(_sqClosestPointOnSegment(p, p1, p2, true));
  }
  function _simplifyDP(points, sqTolerance) {
    var len = points.length, ArrayConstructor = typeof Uint8Array !== "undefined" ? Uint8Array : Array, markers = new ArrayConstructor(len);
    markers[0] = markers[len - 1] = 1;
    _simplifyDPStep(points, markers, sqTolerance, 0, len - 1);
    var i, newPoints = [];
    for (i = 0; i < len; i++) {
      if (markers[i]) {
        newPoints.push(points[i]);
      }
    }
    return newPoints;
  }
  function _simplifyDPStep(points, markers, sqTolerance, first, last) {
    var maxSqDist = 0, index, i, sqDist;
    for (i = first + 1; i <= last - 1; i++) {
      sqDist = _sqClosestPointOnSegment(points[i], points[first], points[last], true);
      if (sqDist > maxSqDist) {
        index = i;
        maxSqDist = sqDist;
      }
    }
    if (maxSqDist > sqTolerance) {
      markers[index] = 1;
      _simplifyDPStep(points, markers, sqTolerance, first, index);
      _simplifyDPStep(points, markers, sqTolerance, index, last);
    }
  }
  function _reducePoints(points, sqTolerance) {
    var reducedPoints = [points[0]];
    for (var i = 1, prev = 0, len = points.length; i < len; i++) {
      if (_sqDist(points[i], points[prev]) > sqTolerance) {
        reducedPoints.push(points[i]);
        prev = i;
      }
    }
    if (prev < len - 1) {
      reducedPoints.push(points[len - 1]);
    }
    return reducedPoints;
  }
  var _lastCode;
  function clipSegment(a, b, bounds, useLastCode, round) {
    var codeA = useLastCode ? _lastCode : _getBitCode(a, bounds), codeB = _getBitCode(b, bounds), codeOut, p, newCode;
    _lastCode = codeB;
    while (true) {
      if (!(codeA | codeB)) {
        return [a, b];
      }
      if (codeA & codeB) {
        return false;
      }
      codeOut = codeA || codeB;
      p = _getEdgeIntersection(a, b, codeOut, bounds, round);
      newCode = _getBitCode(p, bounds);
      if (codeOut === codeA) {
        a = p;
        codeA = newCode;
      } else {
        b = p;
        codeB = newCode;
      }
    }
  }
  function _getEdgeIntersection(a, b, code, bounds, round) {
    var dx = b.x - a.x, dy = b.y - a.y, min = bounds.min, max = bounds.max, x, y;
    if (code & 8) {
      x = a.x + dx * (max.y - a.y) / dy;
      y = max.y;
    } else if (code & 4) {
      x = a.x + dx * (min.y - a.y) / dy;
      y = min.y;
    } else if (code & 2) {
      x = max.x;
      y = a.y + dy * (max.x - a.x) / dx;
    } else if (code & 1) {
      x = min.x;
      y = a.y + dy * (min.x - a.x) / dx;
    }
    return new Point(x, y, round);
  }
  function _getBitCode(p, bounds) {
    var code = 0;
    if (p.x < bounds.min.x) {
      code |= 1;
    } else if (p.x > bounds.max.x) {
      code |= 2;
    }
    if (p.y < bounds.min.y) {
      code |= 4;
    } else if (p.y > bounds.max.y) {
      code |= 8;
    }
    return code;
  }
  function _sqDist(p1, p2) {
    var dx = p2.x - p1.x, dy = p2.y - p1.y;
    return dx * dx + dy * dy;
  }
  function _sqClosestPointOnSegment(p, p1, p2, sqDist) {
    var x = p1.x, y = p1.y, dx = p2.x - x, dy = p2.y - y, dot = dx * dx + dy * dy, t;
    if (dot > 0) {
      t = ((p.x - x) * dx + (p.y - y) * dy) / dot;
      if (t > 1) {
        x = p2.x;
        y = p2.y;
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = p.x - x;
    dy = p.y - y;
    return sqDist ? dx * dx + dy * dy : new Point(x, y);
  }
  function isFlat(latlngs) {
    return !isArray(latlngs[0]) || typeof latlngs[0][0] !== "object" && typeof latlngs[0][0] !== "undefined";
  }
  function _flat(latlngs) {
    console.warn("Deprecated use of _flat, please use L.LineUtil.isFlat instead.");
    return isFlat(latlngs);
  }
  function polylineCenter(latlngs, crs) {
    var i, halfDist, segDist2, dist, p1, p2, ratio, center;
    if (!latlngs || latlngs.length === 0) {
      throw new Error("latlngs not passed");
    }
    if (!isFlat(latlngs)) {
      console.warn("latlngs are not flat! Only the first ring will be used");
      latlngs = latlngs[0];
    }
    var centroidLatLng = toLatLng([0, 0]);
    var bounds = toLatLngBounds(latlngs);
    var areaBounds = bounds.getNorthWest().distanceTo(bounds.getSouthWest()) * bounds.getNorthEast().distanceTo(bounds.getNorthWest());
    if (areaBounds < 1700) {
      centroidLatLng = centroid(latlngs);
    }
    var len = latlngs.length;
    var points = [];
    for (i = 0; i < len; i++) {
      var latlng = toLatLng(latlngs[i]);
      points.push(crs.project(toLatLng([latlng.lat - centroidLatLng.lat, latlng.lng - centroidLatLng.lng])));
    }
    for (i = 0, halfDist = 0; i < len - 1; i++) {
      halfDist += points[i].distanceTo(points[i + 1]) / 2;
    }
    if (halfDist === 0) {
      center = points[0];
    } else {
      for (i = 0, dist = 0; i < len - 1; i++) {
        p1 = points[i];
        p2 = points[i + 1];
        segDist2 = p1.distanceTo(p2);
        dist += segDist2;
        if (dist > halfDist) {
          ratio = (dist - halfDist) / segDist2;
          center = [
            p2.x - ratio * (p2.x - p1.x),
            p2.y - ratio * (p2.y - p1.y)
          ];
          break;
        }
      }
    }
    var latlngCenter = crs.unproject(toPoint(center));
    return toLatLng([latlngCenter.lat + centroidLatLng.lat, latlngCenter.lng + centroidLatLng.lng]);
  }
  var LonLat = {
    project: function(latlng) {
      return new Point(latlng.lng, latlng.lat);
    },
    unproject: function(point) {
      return new LatLng(point.y, point.x);
    },
    bounds: new Bounds([-180, -90], [180, 90])
  };
  var Mercator = {
    R: 6378137,
    R_MINOR: 6356752314245179e-9,
    bounds: new Bounds([-2003750834279e-5, -1549657073972e-5], [2003750834279e-5, 1876465623138e-5]),
    project: function(latlng) {
      var d = Math.PI / 180, r = this.R, y = latlng.lat * d, tmp = this.R_MINOR / r, e = Math.sqrt(1 - tmp * tmp), con = e * Math.sin(y);
      var ts = Math.tan(Math.PI / 4 - y / 2) / Math.pow((1 - con) / (1 + con), e / 2);
      y = -r * Math.log(Math.max(ts, 1e-10));
      return new Point(latlng.lng * d * r, y);
    },
    unproject: function(point) {
      var d = 180 / Math.PI, r = this.R, tmp = this.R_MINOR / r, e = Math.sqrt(1 - tmp * tmp), ts = Math.exp(-point.y / r), phi = Math.PI / 2 - 2 * Math.atan(ts);
      for (var i = 0, dphi = 0.1, con; i < 15 && Math.abs(dphi) > 1e-7; i++) {
        con = e * Math.sin(phi);
        con = Math.pow((1 - con) / (1 + con), e / 2);
        dphi = Math.PI / 2 - 2 * Math.atan(ts * con) - phi;
        phi += dphi;
      }
      return new LatLng(phi * d, point.x * d / r);
    }
  };
  var EPSG3395 = extend({}, Earth, {
    code: "EPSG:3395",
    projection: Mercator,
    transformation: (function() {
      var scale2 = 0.5 / (Math.PI * Mercator.R);
      return toTransformation(scale2, 0.5, -scale2, 0.5);
    })()
  });
  var EPSG4326 = extend({}, Earth, {
    code: "EPSG:4326",
    projection: LonLat,
    transformation: toTransformation(1 / 180, 1, -1 / 180, 0.5)
  });
  var Simple = extend({}, CRS, {
    projection: LonLat,
    transformation: toTransformation(1, 0, -1, 0),
    scale: function(zoom2) {
      return Math.pow(2, zoom2);
    },
    zoom: function(scale2) {
      return Math.log(scale2) / Math.LN2;
    },
    distance: function(latlng1, latlng2) {
      var dx = latlng2.lng - latlng1.lng, dy = latlng2.lat - latlng1.lat;
      return Math.sqrt(dx * dx + dy * dy);
    },
    infinite: true
  });
  CRS.Earth = Earth;
  CRS.EPSG3395 = EPSG3395;
  CRS.EPSG3857 = EPSG3857;
  CRS.EPSG900913 = EPSG900913;
  CRS.EPSG4326 = EPSG4326;
  CRS.Simple = Simple;
  var Layer = Evented.extend({
    // Classes extending `L.Layer` will inherit the following options:
    options: {
      // @option pane: String = 'overlayPane'
      // By default the layer will be added to the map's [overlay pane](#map-overlaypane). Overriding this option will cause the layer to be placed on another pane by default.
      pane: "overlayPane",
      // @option attribution: String = null
      // String to be shown in the attribution control, e.g. "© OpenStreetMap contributors". It describes the layer data and is often a legal obligation towards copyright holders and tile providers.
      attribution: null,
      bubblingMouseEvents: true
    },
    /* @section
     * Classes extending `L.Layer` will inherit the following methods:
     *
     * @method addTo(map: Map|LayerGroup): this
     * Adds the layer to the given map or layer group.
     */
    addTo: function(map) {
      map.addLayer(this);
      return this;
    },
    // @method remove: this
    // Removes the layer from the map it is currently active on.
    remove: function() {
      return this.removeFrom(this._map || this._mapToAdd);
    },
    // @method removeFrom(map: Map): this
    // Removes the layer from the given map
    //
    // @alternative
    // @method removeFrom(group: LayerGroup): this
    // Removes the layer from the given `LayerGroup`
    removeFrom: function(obj2) {
      if (obj2) {
        obj2.removeLayer(this);
      }
      return this;
    },
    // @method getPane(name? : String): HTMLElement
    // Returns the `HTMLElement` representing the named pane on the map. If `name` is omitted, returns the pane for this layer.
    getPane: function(name) {
      return this._map.getPane(name ? this.options[name] || name : this.options.pane);
    },
    addInteractiveTarget: function(targetEl) {
      this._map._targets[stamp(targetEl)] = this;
      return this;
    },
    removeInteractiveTarget: function(targetEl) {
      delete this._map._targets[stamp(targetEl)];
      return this;
    },
    // @method getAttribution: String
    // Used by the `attribution control`, returns the [attribution option](#gridlayer-attribution).
    getAttribution: function() {
      return this.options.attribution;
    },
    _layerAdd: function(e) {
      var map = e.target;
      if (!map.hasLayer(this)) {
        return;
      }
      this._map = map;
      this._zoomAnimated = map._zoomAnimated;
      if (this.getEvents) {
        var events2 = this.getEvents();
        map.on(events2, this);
        this.once("remove", function() {
          map.off(events2, this);
        }, this);
      }
      this.onAdd(map);
      this.fire("add");
      map.fire("layeradd", { layer: this });
    }
  });
  Map2.include({
    // @method addLayer(layer: Layer): this
    // Adds the given layer to the map
    addLayer: function(layer) {
      if (!layer._layerAdd) {
        throw new Error("The provided object is not a Layer.");
      }
      var id = stamp(layer);
      if (this._layers[id]) {
        return this;
      }
      this._layers[id] = layer;
      layer._mapToAdd = this;
      if (layer.beforeAdd) {
        layer.beforeAdd(this);
      }
      this.whenReady(layer._layerAdd, layer);
      return this;
    },
    // @method removeLayer(layer: Layer): this
    // Removes the given layer from the map.
    removeLayer: function(layer) {
      var id = stamp(layer);
      if (!this._layers[id]) {
        return this;
      }
      if (this._loaded) {
        layer.onRemove(this);
      }
      delete this._layers[id];
      if (this._loaded) {
        this.fire("layerremove", { layer });
        layer.fire("remove");
      }
      layer._map = layer._mapToAdd = null;
      return this;
    },
    // @method hasLayer(layer: Layer): Boolean
    // Returns `true` if the given layer is currently added to the map
    hasLayer: function(layer) {
      return stamp(layer) in this._layers;
    },
    /* @method eachLayer(fn: Function, context?: Object): this
     * Iterates over the layers of the map, optionally specifying context of the iterator function.
     * ```
     * map.eachLayer(function(layer){
     *     layer.bindPopup('Hello');
     * });
     * ```
     */
    eachLayer: function(method, context) {
      for (var i in this._layers) {
        method.call(context, this._layers[i]);
      }
      return this;
    },
    _addLayers: function(layers2) {
      layers2 = layers2 ? isArray(layers2) ? layers2 : [layers2] : [];
      for (var i = 0, len = layers2.length; i < len; i++) {
        this.addLayer(layers2[i]);
      }
    },
    _addZoomLimit: function(layer) {
      if (!isNaN(layer.options.maxZoom) || !isNaN(layer.options.minZoom)) {
        this._zoomBoundLayers[stamp(layer)] = layer;
        this._updateZoomLevels();
      }
    },
    _removeZoomLimit: function(layer) {
      var id = stamp(layer);
      if (this._zoomBoundLayers[id]) {
        delete this._zoomBoundLayers[id];
        this._updateZoomLevels();
      }
    },
    _updateZoomLevels: function() {
      var minZoom = Infinity, maxZoom = -Infinity, oldZoomSpan = this._getZoomSpan();
      for (var i in this._zoomBoundLayers) {
        var options3 = this._zoomBoundLayers[i].options;
        minZoom = options3.minZoom === void 0 ? minZoom : Math.min(minZoom, options3.minZoom);
        maxZoom = options3.maxZoom === void 0 ? maxZoom : Math.max(maxZoom, options3.maxZoom);
      }
      this._layersMaxZoom = maxZoom === -Infinity ? void 0 : maxZoom;
      this._layersMinZoom = minZoom === Infinity ? void 0 : minZoom;
      if (oldZoomSpan !== this._getZoomSpan()) {
        this.fire("zoomlevelschange");
      }
      if (this.options.maxZoom === void 0 && this._layersMaxZoom && this.getZoom() > this._layersMaxZoom) {
        this.setZoom(this._layersMaxZoom);
      }
      if (this.options.minZoom === void 0 && this._layersMinZoom && this.getZoom() < this._layersMinZoom) {
        this.setZoom(this._layersMinZoom);
      }
    }
  });
  var LayerGroup = Layer.extend({
    initialize: function(layers2, options3) {
      setOptions(this, options3);
      this._layers = {};
      var i, len;
      if (layers2) {
        for (i = 0, len = layers2.length; i < len; i++) {
          this.addLayer(layers2[i]);
        }
      }
    },
    // @method addLayer(layer: Layer): this
    // Adds the given layer to the group.
    addLayer: function(layer) {
      var id = this.getLayerId(layer);
      this._layers[id] = layer;
      if (this._map) {
        this._map.addLayer(layer);
      }
      return this;
    },
    // @method removeLayer(layer: Layer): this
    // Removes the given layer from the group.
    // @alternative
    // @method removeLayer(id: Number): this
    // Removes the layer with the given internal ID from the group.
    removeLayer: function(layer) {
      var id = layer in this._layers ? layer : this.getLayerId(layer);
      if (this._map && this._layers[id]) {
        this._map.removeLayer(this._layers[id]);
      }
      delete this._layers[id];
      return this;
    },
    // @method hasLayer(layer: Layer): Boolean
    // Returns `true` if the given layer is currently added to the group.
    // @alternative
    // @method hasLayer(id: Number): Boolean
    // Returns `true` if the given internal ID is currently added to the group.
    hasLayer: function(layer) {
      var layerId = typeof layer === "number" ? layer : this.getLayerId(layer);
      return layerId in this._layers;
    },
    // @method clearLayers(): this
    // Removes all the layers from the group.
    clearLayers: function() {
      return this.eachLayer(this.removeLayer, this);
    },
    // @method invoke(methodName: String, …): this
    // Calls `methodName` on every layer contained in this group, passing any
    // additional parameters. Has no effect if the layers contained do not
    // implement `methodName`.
    invoke: function(methodName) {
      var args = Array.prototype.slice.call(arguments, 1), i, layer;
      for (i in this._layers) {
        layer = this._layers[i];
        if (layer[methodName]) {
          layer[methodName].apply(layer, args);
        }
      }
      return this;
    },
    onAdd: function(map) {
      this.eachLayer(map.addLayer, map);
    },
    onRemove: function(map) {
      this.eachLayer(map.removeLayer, map);
    },
    // @method eachLayer(fn: Function, context?: Object): this
    // Iterates over the layers of the group, optionally specifying context of the iterator function.
    // ```js
    // group.eachLayer(function (layer) {
    // 	layer.bindPopup('Hello');
    // });
    // ```
    eachLayer: function(method, context) {
      for (var i in this._layers) {
        method.call(context, this._layers[i]);
      }
      return this;
    },
    // @method getLayer(id: Number): Layer
    // Returns the layer with the given internal ID.
    getLayer: function(id) {
      return this._layers[id];
    },
    // @method getLayers(): Layer[]
    // Returns an array of all the layers added to the group.
    getLayers: function() {
      var layers2 = [];
      this.eachLayer(layers2.push, layers2);
      return layers2;
    },
    // @method setZIndex(zIndex: Number): this
    // Calls `setZIndex` on every layer contained in this group, passing the z-index.
    setZIndex: function(zIndex) {
      return this.invoke("setZIndex", zIndex);
    },
    // @method getLayerId(layer: Layer): Number
    // Returns the internal ID for a layer
    getLayerId: function(layer) {
      return stamp(layer);
    }
  });
  var layerGroup = function(layers2, options3) {
    return new LayerGroup(layers2, options3);
  };
  var FeatureGroup = LayerGroup.extend({
    addLayer: function(layer) {
      if (this.hasLayer(layer)) {
        return this;
      }
      layer.addEventParent(this);
      LayerGroup.prototype.addLayer.call(this, layer);
      return this.fire("layeradd", { layer });
    },
    removeLayer: function(layer) {
      if (!this.hasLayer(layer)) {
        return this;
      }
      if (layer in this._layers) {
        layer = this._layers[layer];
      }
      layer.removeEventParent(this);
      LayerGroup.prototype.removeLayer.call(this, layer);
      return this.fire("layerremove", { layer });
    },
    // @method setStyle(style: Path options): this
    // Sets the given path options to each layer of the group that has a `setStyle` method.
    setStyle: function(style2) {
      return this.invoke("setStyle", style2);
    },
    // @method bringToFront(): this
    // Brings the layer group to the top of all other layers
    bringToFront: function() {
      return this.invoke("bringToFront");
    },
    // @method bringToBack(): this
    // Brings the layer group to the back of all other layers
    bringToBack: function() {
      return this.invoke("bringToBack");
    },
    // @method getBounds(): LatLngBounds
    // Returns the LatLngBounds of the Feature Group (created from bounds and coordinates of its children).
    getBounds: function() {
      var bounds = new LatLngBounds();
      for (var id in this._layers) {
        var layer = this._layers[id];
        bounds.extend(layer.getBounds ? layer.getBounds() : layer.getLatLng());
      }
      return bounds;
    }
  });
  var Icon = Class.extend({
    /* @section
     * @aka Icon options
     *
     * @option iconUrl: String = null
     * **(required)** The URL to the icon image (absolute or relative to your script path).
     *
     * @option iconRetinaUrl: String = null
     * The URL to a retina sized version of the icon image (absolute or relative to your
     * script path). Used for Retina screen devices.
     *
     * @option iconSize: Point = null
     * Size of the icon image in pixels.
     *
     * @option iconAnchor: Point = null
     * The coordinates of the "tip" of the icon (relative to its top left corner). The icon
     * will be aligned so that this point is at the marker's geographical location. Centered
     * by default if size is specified, also can be set in CSS with negative margins.
     *
     * @option popupAnchor: Point = [0, 0]
     * The coordinates of the point from which popups will "open", relative to the icon anchor.
     *
     * @option tooltipAnchor: Point = [0, 0]
     * The coordinates of the point from which tooltips will "open", relative to the icon anchor.
     *
     * @option shadowUrl: String = null
     * The URL to the icon shadow image. If not specified, no shadow image will be created.
     *
     * @option shadowRetinaUrl: String = null
     *
     * @option shadowSize: Point = null
     * Size of the shadow image in pixels.
     *
     * @option shadowAnchor: Point = null
     * The coordinates of the "tip" of the shadow (relative to its top left corner) (the same
     * as iconAnchor if not specified).
     *
     * @option className: String = ''
     * A custom class name to assign to both icon and shadow images. Empty by default.
     */
    options: {
      popupAnchor: [0, 0],
      tooltipAnchor: [0, 0],
      // @option crossOrigin: Boolean|String = false
      // Whether the crossOrigin attribute will be added to the tiles.
      // If a String is provided, all tiles will have their crossOrigin attribute set to the String provided. This is needed if you want to access tile pixel data.
      // Refer to [CORS Settings](https://developer.mozilla.org/en-US/docs/Web/HTML/CORS_settings_attributes) for valid String values.
      crossOrigin: false
    },
    initialize: function(options3) {
      setOptions(this, options3);
    },
    // @method createIcon(oldIcon?: HTMLElement): HTMLElement
    // Called internally when the icon has to be shown, returns a `<img>` HTML element
    // styled according to the options.
    createIcon: function(oldIcon) {
      return this._createIcon("icon", oldIcon);
    },
    // @method createShadow(oldIcon?: HTMLElement): HTMLElement
    // As `createIcon`, but for the shadow beneath it.
    createShadow: function(oldIcon) {
      return this._createIcon("shadow", oldIcon);
    },
    _createIcon: function(name, oldIcon) {
      var src = this._getIconUrl(name);
      if (!src) {
        if (name === "icon") {
          throw new Error("iconUrl not set in Icon options (see the docs).");
        }
        return null;
      }
      var img = this._createImg(src, oldIcon && oldIcon.tagName === "IMG" ? oldIcon : null);
      this._setIconStyles(img, name);
      if (this.options.crossOrigin || this.options.crossOrigin === "") {
        img.crossOrigin = this.options.crossOrigin === true ? "" : this.options.crossOrigin;
      }
      return img;
    },
    _setIconStyles: function(img, name) {
      var options3 = this.options;
      var sizeOption = options3[name + "Size"];
      if (typeof sizeOption === "number") {
        sizeOption = [sizeOption, sizeOption];
      }
      var size = toPoint(sizeOption), anchor = toPoint(name === "shadow" && options3.shadowAnchor || options3.iconAnchor || size && size.divideBy(2, true));
      img.className = "leaflet-marker-" + name + " " + (options3.className || "");
      if (anchor) {
        img.style.marginLeft = -anchor.x + "px";
        img.style.marginTop = -anchor.y + "px";
      }
      if (size) {
        img.style.width = size.x + "px";
        img.style.height = size.y + "px";
      }
    },
    _createImg: function(src, el) {
      el = el || document.createElement("img");
      el.src = src;
      return el;
    },
    _getIconUrl: function(name) {
      return Browser.retina && this.options[name + "RetinaUrl"] || this.options[name + "Url"];
    }
  });
  var IconDefault = Icon.extend({
    options: {
      iconUrl: "marker-icon.png",
      iconRetinaUrl: "marker-icon-2x.png",
      shadowUrl: "marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      tooltipAnchor: [16, -28],
      shadowSize: [41, 41]
    },
    _getIconUrl: function(name) {
      if (typeof IconDefault.imagePath !== "string") {
        IconDefault.imagePath = this._detectIconPath();
      }
      return (this.options.imagePath || IconDefault.imagePath) + Icon.prototype._getIconUrl.call(this, name);
    },
    _stripUrl: function(path) {
      var strip = function(str2, re, idx) {
        var match = re.exec(str2);
        return match && match[idx];
      };
      path = strip(path, /^url\((['"])?(.+)\1\)$/, 2);
      return path && strip(path, /^(.*)marker-icon\.png$/, 1);
    },
    _detectIconPath: function() {
      var el = create$1("div", "leaflet-default-icon-path", document.body);
      var path = getStyle(el, "background-image") || getStyle(el, "backgroundImage");
      document.body.removeChild(el);
      path = this._stripUrl(path);
      if (path) {
        return path;
      }
      var link = document.querySelector('link[href$="leaflet.css"]');
      if (!link) {
        return "";
      }
      return link.href.substring(0, link.href.length - "leaflet.css".length - 1);
    }
  });
  var MarkerDrag = Handler.extend({
    initialize: function(marker2) {
      this._marker = marker2;
    },
    addHooks: function() {
      var icon = this._marker._icon;
      if (!this._draggable) {
        this._draggable = new Draggable(icon, icon, true);
      }
      this._draggable.on({
        dragstart: this._onDragStart,
        predrag: this._onPreDrag,
        drag: this._onDrag,
        dragend: this._onDragEnd
      }, this).enable();
      addClass(icon, "leaflet-marker-draggable");
    },
    removeHooks: function() {
      this._draggable.off({
        dragstart: this._onDragStart,
        predrag: this._onPreDrag,
        drag: this._onDrag,
        dragend: this._onDragEnd
      }, this).disable();
      if (this._marker._icon) {
        removeClass(this._marker._icon, "leaflet-marker-draggable");
      }
    },
    moved: function() {
      return this._draggable && this._draggable._moved;
    },
    _adjustPan: function(e) {
      var marker2 = this._marker, map = marker2._map, speed = this._marker.options.autoPanSpeed, padding = this._marker.options.autoPanPadding, iconPos = getPosition(marker2._icon), bounds = map.getPixelBounds(), origin = map.getPixelOrigin();
      var panBounds = toBounds(
        bounds.min._subtract(origin).add(padding),
        bounds.max._subtract(origin).subtract(padding)
      );
      if (!panBounds.contains(iconPos)) {
        var movement = toPoint(
          (Math.max(panBounds.max.x, iconPos.x) - panBounds.max.x) / (bounds.max.x - panBounds.max.x) - (Math.min(panBounds.min.x, iconPos.x) - panBounds.min.x) / (bounds.min.x - panBounds.min.x),
          (Math.max(panBounds.max.y, iconPos.y) - panBounds.max.y) / (bounds.max.y - panBounds.max.y) - (Math.min(panBounds.min.y, iconPos.y) - panBounds.min.y) / (bounds.min.y - panBounds.min.y)
        ).multiplyBy(speed);
        map.panBy(movement, { animate: false });
        this._draggable._newPos._add(movement);
        this._draggable._startPos._add(movement);
        setPosition(marker2._icon, this._draggable._newPos);
        this._onDrag(e);
        this._panRequest = requestAnimFrame(this._adjustPan.bind(this, e));
      }
    },
    _onDragStart: function() {
      this._oldLatLng = this._marker.getLatLng();
      this._marker.closePopup && this._marker.closePopup();
      this._marker.fire("movestart").fire("dragstart");
    },
    _onPreDrag: function(e) {
      if (this._marker.options.autoPan) {
        cancelAnimFrame(this._panRequest);
        this._panRequest = requestAnimFrame(this._adjustPan.bind(this, e));
      }
    },
    _onDrag: function(e) {
      var marker2 = this._marker, shadow = marker2._shadow, iconPos = getPosition(marker2._icon), latlng = marker2._map.layerPointToLatLng(iconPos);
      if (shadow) {
        setPosition(shadow, iconPos);
      }
      marker2._latlng = latlng;
      e.latlng = latlng;
      e.oldLatLng = this._oldLatLng;
      marker2.fire("move", e).fire("drag", e);
    },
    _onDragEnd: function(e) {
      cancelAnimFrame(this._panRequest);
      delete this._oldLatLng;
      this._marker.fire("moveend").fire("dragend", e);
    }
  });
  var Marker = Layer.extend({
    // @section
    // @aka Marker options
    options: {
      // @option icon: Icon = *
      // Icon instance to use for rendering the marker.
      // See [Icon documentation](#L.Icon) for details on how to customize the marker icon.
      // If not specified, a common instance of `L.Icon.Default` is used.
      icon: new IconDefault(),
      // Option inherited from "Interactive layer" abstract class
      interactive: true,
      // @option keyboard: Boolean = true
      // Whether the marker can be tabbed to with a keyboard and clicked by pressing enter.
      keyboard: true,
      // @option title: String = ''
      // Text for the browser tooltip that appear on marker hover (no tooltip by default).
      // [Useful for accessibility](https://leafletjs.com/examples/accessibility/#markers-must-be-labelled).
      title: "",
      // @option alt: String = 'Marker'
      // Text for the `alt` attribute of the icon image.
      // [Useful for accessibility](https://leafletjs.com/examples/accessibility/#markers-must-be-labelled).
      alt: "Marker",
      // @option zIndexOffset: Number = 0
      // By default, marker images zIndex is set automatically based on its latitude. Use this option if you want to put the marker on top of all others (or below), specifying a high value like `1000` (or high negative value, respectively).
      zIndexOffset: 0,
      // @option opacity: Number = 1.0
      // The opacity of the marker.
      opacity: 1,
      // @option riseOnHover: Boolean = false
      // If `true`, the marker will get on top of others when you hover the mouse over it.
      riseOnHover: false,
      // @option riseOffset: Number = 250
      // The z-index offset used for the `riseOnHover` feature.
      riseOffset: 250,
      // @option pane: String = 'markerPane'
      // `Map pane` where the markers icon will be added.
      pane: "markerPane",
      // @option shadowPane: String = 'shadowPane'
      // `Map pane` where the markers shadow will be added.
      shadowPane: "shadowPane",
      // @option bubblingMouseEvents: Boolean = false
      // When `true`, a mouse event on this marker will trigger the same event on the map
      // (unless [`L.DomEvent.stopPropagation`](#domevent-stoppropagation) is used).
      bubblingMouseEvents: false,
      // @option autoPanOnFocus: Boolean = true
      // When `true`, the map will pan whenever the marker is focused (via
      // e.g. pressing `tab` on the keyboard) to ensure the marker is
      // visible within the map's bounds
      autoPanOnFocus: true,
      // @section Draggable marker options
      // @option draggable: Boolean = false
      // Whether the marker is draggable with mouse/touch or not.
      draggable: false,
      // @option autoPan: Boolean = false
      // Whether to pan the map when dragging this marker near its edge or not.
      autoPan: false,
      // @option autoPanPadding: Point = Point(50, 50)
      // Distance (in pixels to the left/right and to the top/bottom) of the
      // map edge to start panning the map.
      autoPanPadding: [50, 50],
      // @option autoPanSpeed: Number = 10
      // Number of pixels the map should pan by.
      autoPanSpeed: 10
    },
    /* @section
     *
     * In addition to [shared layer methods](#Layer) like `addTo()` and `remove()` and [popup methods](#Popup) like bindPopup() you can also use the following methods:
     */
    initialize: function(latlng, options3) {
      setOptions(this, options3);
      this._latlng = toLatLng(latlng);
    },
    onAdd: function(map) {
      this._zoomAnimated = this._zoomAnimated && map.options.markerZoomAnimation;
      if (this._zoomAnimated) {
        map.on("zoomanim", this._animateZoom, this);
      }
      this._initIcon();
      this.update();
    },
    onRemove: function(map) {
      if (this.dragging && this.dragging.enabled()) {
        this.options.draggable = true;
        this.dragging.removeHooks();
      }
      delete this.dragging;
      if (this._zoomAnimated) {
        map.off("zoomanim", this._animateZoom, this);
      }
      this._removeIcon();
      this._removeShadow();
    },
    getEvents: function() {
      return {
        zoom: this.update,
        viewreset: this.update
      };
    },
    // @method getLatLng: LatLng
    // Returns the current geographical position of the marker.
    getLatLng: function() {
      return this._latlng;
    },
    // @method setLatLng(latlng: LatLng): this
    // Changes the marker position to the given point.
    setLatLng: function(latlng) {
      var oldLatLng = this._latlng;
      this._latlng = toLatLng(latlng);
      this.update();
      return this.fire("move", { oldLatLng, latlng: this._latlng });
    },
    // @method setZIndexOffset(offset: Number): this
    // Changes the [zIndex offset](#marker-zindexoffset) of the marker.
    setZIndexOffset: function(offset) {
      this.options.zIndexOffset = offset;
      return this.update();
    },
    // @method getIcon: Icon
    // Returns the current icon used by the marker
    getIcon: function() {
      return this.options.icon;
    },
    // @method setIcon(icon: Icon): this
    // Changes the marker icon.
    setIcon: function(icon) {
      this.options.icon = icon;
      if (this._map) {
        this._initIcon();
        this.update();
      }
      if (this._popup) {
        this.bindPopup(this._popup, this._popup.options);
      }
      return this;
    },
    getElement: function() {
      return this._icon;
    },
    update: function() {
      if (this._icon && this._map) {
        var pos = this._map.latLngToLayerPoint(this._latlng).round();
        this._setPos(pos);
      }
      return this;
    },
    _initIcon: function() {
      var options3 = this.options, classToAdd = "leaflet-zoom-" + (this._zoomAnimated ? "animated" : "hide");
      var icon = options3.icon.createIcon(this._icon), addIcon = false;
      if (icon !== this._icon) {
        if (this._icon) {
          this._removeIcon();
        }
        addIcon = true;
        if (options3.title) {
          icon.title = options3.title;
        }
        if (icon.tagName === "IMG") {
          icon.alt = options3.alt || "";
        }
      }
      addClass(icon, classToAdd);
      if (options3.keyboard) {
        icon.tabIndex = "0";
        icon.setAttribute("role", "button");
      }
      this._icon = icon;
      if (options3.riseOnHover) {
        this.on({
          mouseover: this._bringToFront,
          mouseout: this._resetZIndex
        });
      }
      if (this.options.autoPanOnFocus) {
        on(icon, "focus", this._panOnFocus, this);
      }
      var newShadow = options3.icon.createShadow(this._shadow), addShadow = false;
      if (newShadow !== this._shadow) {
        this._removeShadow();
        addShadow = true;
      }
      if (newShadow) {
        addClass(newShadow, classToAdd);
        newShadow.alt = "";
      }
      this._shadow = newShadow;
      if (options3.opacity < 1) {
        this._updateOpacity();
      }
      if (addIcon) {
        this.getPane().appendChild(this._icon);
      }
      this._initInteraction();
      if (newShadow && addShadow) {
        this.getPane(options3.shadowPane).appendChild(this._shadow);
      }
    },
    _removeIcon: function() {
      if (this.options.riseOnHover) {
        this.off({
          mouseover: this._bringToFront,
          mouseout: this._resetZIndex
        });
      }
      if (this.options.autoPanOnFocus) {
        off(this._icon, "focus", this._panOnFocus, this);
      }
      remove(this._icon);
      this.removeInteractiveTarget(this._icon);
      this._icon = null;
    },
    _removeShadow: function() {
      if (this._shadow) {
        remove(this._shadow);
      }
      this._shadow = null;
    },
    _setPos: function(pos) {
      if (this._icon) {
        setPosition(this._icon, pos);
      }
      if (this._shadow) {
        setPosition(this._shadow, pos);
      }
      this._zIndex = pos.y + this.options.zIndexOffset;
      this._resetZIndex();
    },
    _updateZIndex: function(offset) {
      if (this._icon) {
        this._icon.style.zIndex = this._zIndex + offset;
      }
    },
    _animateZoom: function(opt) {
      var pos = this._map._latLngToNewLayerPoint(this._latlng, opt.zoom, opt.center).round();
      this._setPos(pos);
    },
    _initInteraction: function() {
      if (!this.options.interactive) {
        return;
      }
      addClass(this._icon, "leaflet-interactive");
      this.addInteractiveTarget(this._icon);
      if (MarkerDrag) {
        var draggable = this.options.draggable;
        if (this.dragging) {
          draggable = this.dragging.enabled();
          this.dragging.disable();
        }
        this.dragging = new MarkerDrag(this);
        if (draggable) {
          this.dragging.enable();
        }
      }
    },
    // @method setOpacity(opacity: Number): this
    // Changes the opacity of the marker.
    setOpacity: function(opacity) {
      this.options.opacity = opacity;
      if (this._map) {
        this._updateOpacity();
      }
      return this;
    },
    _updateOpacity: function() {
      var opacity = this.options.opacity;
      if (this._icon) {
        setOpacity(this._icon, opacity);
      }
      if (this._shadow) {
        setOpacity(this._shadow, opacity);
      }
    },
    _bringToFront: function() {
      this._updateZIndex(this.options.riseOffset);
    },
    _resetZIndex: function() {
      this._updateZIndex(0);
    },
    _panOnFocus: function() {
      var map = this._map;
      if (!map) {
        return;
      }
      var iconOpts = this.options.icon.options;
      var size = iconOpts.iconSize ? toPoint(iconOpts.iconSize) : toPoint(0, 0);
      var anchor = iconOpts.iconAnchor ? toPoint(iconOpts.iconAnchor) : toPoint(0, 0);
      map.panInside(this._latlng, {
        paddingTopLeft: anchor,
        paddingBottomRight: size.subtract(anchor)
      });
    },
    _getPopupAnchor: function() {
      return this.options.icon.options.popupAnchor;
    },
    _getTooltipAnchor: function() {
      return this.options.icon.options.tooltipAnchor;
    }
  });
  function marker(latlng, options3) {
    return new Marker(latlng, options3);
  }
  var Path = Layer.extend({
    // @section
    // @aka Path options
    options: {
      // @option stroke: Boolean = true
      // Whether to draw stroke along the path. Set it to `false` to disable borders on polygons or circles.
      stroke: true,
      // @option color: String = '#3388ff'
      // Stroke color
      color: "#3388ff",
      // @option weight: Number = 3
      // Stroke width in pixels
      weight: 3,
      // @option opacity: Number = 1.0
      // Stroke opacity
      opacity: 1,
      // @option lineCap: String= 'round'
      // A string that defines [shape to be used at the end](https://developer.mozilla.org/docs/Web/SVG/Attribute/stroke-linecap) of the stroke.
      lineCap: "round",
      // @option lineJoin: String = 'round'
      // A string that defines [shape to be used at the corners](https://developer.mozilla.org/docs/Web/SVG/Attribute/stroke-linejoin) of the stroke.
      lineJoin: "round",
      // @option dashArray: String = null
      // A string that defines the stroke [dash pattern](https://developer.mozilla.org/docs/Web/SVG/Attribute/stroke-dasharray). Doesn't work on `Canvas`-powered layers in [some old browsers](https://developer.mozilla.org/docs/Web/API/CanvasRenderingContext2D/setLineDash#Browser_compatibility).
      dashArray: null,
      // @option dashOffset: String = null
      // A string that defines the [distance into the dash pattern to start the dash](https://developer.mozilla.org/docs/Web/SVG/Attribute/stroke-dashoffset). Doesn't work on `Canvas`-powered layers in [some old browsers](https://developer.mozilla.org/docs/Web/API/CanvasRenderingContext2D/setLineDash#Browser_compatibility).
      dashOffset: null,
      // @option fill: Boolean = depends
      // Whether to fill the path with color. Set it to `false` to disable filling on polygons or circles.
      fill: false,
      // @option fillColor: String = *
      // Fill color. Defaults to the value of the [`color`](#path-color) option
      fillColor: null,
      // @option fillOpacity: Number = 0.2
      // Fill opacity.
      fillOpacity: 0.2,
      // @option fillRule: String = 'evenodd'
      // A string that defines [how the inside of a shape](https://developer.mozilla.org/docs/Web/SVG/Attribute/fill-rule) is determined.
      fillRule: "evenodd",
      // className: '',
      // Option inherited from "Interactive layer" abstract class
      interactive: true,
      // @option bubblingMouseEvents: Boolean = true
      // When `true`, a mouse event on this path will trigger the same event on the map
      // (unless [`L.DomEvent.stopPropagation`](#domevent-stoppropagation) is used).
      bubblingMouseEvents: true
    },
    beforeAdd: function(map) {
      this._renderer = map.getRenderer(this);
    },
    onAdd: function() {
      this._renderer._initPath(this);
      this._reset();
      this._renderer._addPath(this);
    },
    onRemove: function() {
      this._renderer._removePath(this);
    },
    // @method redraw(): this
    // Redraws the layer. Sometimes useful after you changed the coordinates that the path uses.
    redraw: function() {
      if (this._map) {
        this._renderer._updatePath(this);
      }
      return this;
    },
    // @method setStyle(style: Path options): this
    // Changes the appearance of a Path based on the options in the `Path options` object.
    setStyle: function(style2) {
      setOptions(this, style2);
      if (this._renderer) {
        this._renderer._updateStyle(this);
        if (this.options.stroke && style2 && Object.prototype.hasOwnProperty.call(style2, "weight")) {
          this._updateBounds();
        }
      }
      return this;
    },
    // @method bringToFront(): this
    // Brings the layer to the top of all path layers.
    bringToFront: function() {
      if (this._renderer) {
        this._renderer._bringToFront(this);
      }
      return this;
    },
    // @method bringToBack(): this
    // Brings the layer to the bottom of all path layers.
    bringToBack: function() {
      if (this._renderer) {
        this._renderer._bringToBack(this);
      }
      return this;
    },
    getElement: function() {
      return this._path;
    },
    _reset: function() {
      this._project();
      this._update();
    },
    _clickTolerance: function() {
      return (this.options.stroke ? this.options.weight / 2 : 0) + (this._renderer.options.tolerance || 0);
    }
  });
  var CircleMarker = Path.extend({
    // @section
    // @aka CircleMarker options
    options: {
      fill: true,
      // @option radius: Number = 10
      // Radius of the circle marker, in pixels
      radius: 10
    },
    initialize: function(latlng, options3) {
      setOptions(this, options3);
      this._latlng = toLatLng(latlng);
      this._radius = this.options.radius;
    },
    // @method setLatLng(latLng: LatLng): this
    // Sets the position of a circle marker to a new location.
    setLatLng: function(latlng) {
      var oldLatLng = this._latlng;
      this._latlng = toLatLng(latlng);
      this.redraw();
      return this.fire("move", { oldLatLng, latlng: this._latlng });
    },
    // @method getLatLng(): LatLng
    // Returns the current geographical position of the circle marker
    getLatLng: function() {
      return this._latlng;
    },
    // @method setRadius(radius: Number): this
    // Sets the radius of a circle marker. Units are in pixels.
    setRadius: function(radius) {
      this.options.radius = this._radius = radius;
      return this.redraw();
    },
    // @method getRadius(): Number
    // Returns the current radius of the circle
    getRadius: function() {
      return this._radius;
    },
    setStyle: function(options3) {
      var radius = options3 && options3.radius || this._radius;
      Path.prototype.setStyle.call(this, options3);
      this.setRadius(radius);
      return this;
    },
    _project: function() {
      this._point = this._map.latLngToLayerPoint(this._latlng);
      this._updateBounds();
    },
    _updateBounds: function() {
      var r = this._radius, r2 = this._radiusY || r, w = this._clickTolerance(), p = [r + w, r2 + w];
      this._pxBounds = new Bounds(this._point.subtract(p), this._point.add(p));
    },
    _update: function() {
      if (this._map) {
        this._updatePath();
      }
    },
    _updatePath: function() {
      this._renderer._updateCircle(this);
    },
    _empty: function() {
      return this._radius && !this._renderer._bounds.intersects(this._pxBounds);
    },
    // Needed by the `Canvas` renderer for interactivity
    _containsPoint: function(p) {
      return p.distanceTo(this._point) <= this._radius + this._clickTolerance();
    }
  });
  function circleMarker(latlng, options3) {
    return new CircleMarker(latlng, options3);
  }
  var Circle = CircleMarker.extend({
    initialize: function(latlng, options3, legacyOptions) {
      if (typeof options3 === "number") {
        options3 = extend({}, legacyOptions, { radius: options3 });
      }
      setOptions(this, options3);
      this._latlng = toLatLng(latlng);
      if (isNaN(this.options.radius)) {
        throw new Error("Circle radius cannot be NaN");
      }
      this._mRadius = this.options.radius;
    },
    // @method setRadius(radius: Number): this
    // Sets the radius of a circle. Units are in meters.
    setRadius: function(radius) {
      this._mRadius = radius;
      return this.redraw();
    },
    // @method getRadius(): Number
    // Returns the current radius of a circle. Units are in meters.
    getRadius: function() {
      return this._mRadius;
    },
    // @method getBounds(): LatLngBounds
    // Returns the `LatLngBounds` of the path.
    getBounds: function() {
      var half = [this._radius, this._radiusY || this._radius];
      return new LatLngBounds(
        this._map.layerPointToLatLng(this._point.subtract(half)),
        this._map.layerPointToLatLng(this._point.add(half))
      );
    },
    setStyle: Path.prototype.setStyle,
    _project: function() {
      var lng = this._latlng.lng, lat = this._latlng.lat, map = this._map, crs = map.options.crs;
      if (crs.distance === Earth.distance) {
        var d = Math.PI / 180, latR = this._mRadius / Earth.R / d, top = map.project([lat + latR, lng]), bottom = map.project([lat - latR, lng]), p = top.add(bottom).divideBy(2), lat2 = map.unproject(p).lat, lngR = Math.acos((Math.cos(latR * d) - Math.sin(lat * d) * Math.sin(lat2 * d)) / (Math.cos(lat * d) * Math.cos(lat2 * d))) / d;
        if (isNaN(lngR) || lngR === 0) {
          lngR = latR / Math.cos(Math.PI / 180 * lat);
        }
        this._point = p.subtract(map.getPixelOrigin());
        this._radius = isNaN(lngR) ? 0 : p.x - map.project([lat2, lng - lngR]).x;
        this._radiusY = p.y - top.y;
      } else {
        var latlng2 = crs.unproject(crs.project(this._latlng).subtract([this._mRadius, 0]));
        this._point = map.latLngToLayerPoint(this._latlng);
        this._radius = this._point.x - map.latLngToLayerPoint(latlng2).x;
      }
      this._updateBounds();
    }
  });
  var Polyline = Path.extend({
    // @section
    // @aka Polyline options
    options: {
      // @option smoothFactor: Number = 1.0
      // How much to simplify the polyline on each zoom level. More means
      // better performance and smoother look, and less means more accurate representation.
      smoothFactor: 1,
      // @option noClip: Boolean = false
      // Disable polyline clipping.
      noClip: false
    },
    initialize: function(latlngs, options3) {
      setOptions(this, options3);
      this._setLatLngs(latlngs);
    },
    // @method getLatLngs(): LatLng[]
    // Returns an array of the points in the path, or nested arrays of points in case of multi-polyline.
    getLatLngs: function() {
      return this._latlngs;
    },
    // @method setLatLngs(latlngs: LatLng[]): this
    // Replaces all the points in the polyline with the given array of geographical points.
    setLatLngs: function(latlngs) {
      this._setLatLngs(latlngs);
      return this.redraw();
    },
    // @method isEmpty(): Boolean
    // Returns `true` if the Polyline has no LatLngs.
    isEmpty: function() {
      return !this._latlngs.length;
    },
    // @method closestLayerPoint(p: Point): Point
    // Returns the point closest to `p` on the Polyline.
    closestLayerPoint: function(p) {
      var minDistance = Infinity, minPoint = null, closest = _sqClosestPointOnSegment, p1, p2;
      for (var j = 0, jLen = this._parts.length; j < jLen; j++) {
        var points = this._parts[j];
        for (var i = 1, len = points.length; i < len; i++) {
          p1 = points[i - 1];
          p2 = points[i];
          var sqDist = closest(p, p1, p2, true);
          if (sqDist < minDistance) {
            minDistance = sqDist;
            minPoint = closest(p, p1, p2);
          }
        }
      }
      if (minPoint) {
        minPoint.distance = Math.sqrt(minDistance);
      }
      return minPoint;
    },
    // @method getCenter(): LatLng
    // Returns the center ([centroid](https://en.wikipedia.org/wiki/Centroid)) of the polyline.
    getCenter: function() {
      if (!this._map) {
        throw new Error("Must add layer to map before using getCenter()");
      }
      return polylineCenter(this._defaultShape(), this._map.options.crs);
    },
    // @method getBounds(): LatLngBounds
    // Returns the `LatLngBounds` of the path.
    getBounds: function() {
      return this._bounds;
    },
    // @method addLatLng(latlng: LatLng, latlngs?: LatLng[]): this
    // Adds a given point to the polyline. By default, adds to the first ring of
    // the polyline in case of a multi-polyline, but can be overridden by passing
    // a specific ring as a LatLng array (that you can earlier access with [`getLatLngs`](#polyline-getlatlngs)).
    addLatLng: function(latlng, latlngs) {
      latlngs = latlngs || this._defaultShape();
      latlng = toLatLng(latlng);
      latlngs.push(latlng);
      this._bounds.extend(latlng);
      return this.redraw();
    },
    _setLatLngs: function(latlngs) {
      this._bounds = new LatLngBounds();
      this._latlngs = this._convertLatLngs(latlngs);
    },
    _defaultShape: function() {
      return isFlat(this._latlngs) ? this._latlngs : this._latlngs[0];
    },
    // recursively convert latlngs input into actual LatLng instances; calculate bounds along the way
    _convertLatLngs: function(latlngs) {
      var result = [], flat = isFlat(latlngs);
      for (var i = 0, len = latlngs.length; i < len; i++) {
        if (flat) {
          result[i] = toLatLng(latlngs[i]);
          this._bounds.extend(result[i]);
        } else {
          result[i] = this._convertLatLngs(latlngs[i]);
        }
      }
      return result;
    },
    _project: function() {
      var pxBounds = new Bounds();
      this._rings = [];
      this._projectLatlngs(this._latlngs, this._rings, pxBounds);
      if (this._bounds.isValid() && pxBounds.isValid()) {
        this._rawPxBounds = pxBounds;
        this._updateBounds();
      }
    },
    _updateBounds: function() {
      var w = this._clickTolerance(), p = new Point(w, w);
      if (!this._rawPxBounds) {
        return;
      }
      this._pxBounds = new Bounds([
        this._rawPxBounds.min.subtract(p),
        this._rawPxBounds.max.add(p)
      ]);
    },
    // recursively turns latlngs into a set of rings with projected coordinates
    _projectLatlngs: function(latlngs, result, projectedBounds) {
      var flat = latlngs[0] instanceof LatLng, len = latlngs.length, i, ring;
      if (flat) {
        ring = [];
        for (i = 0; i < len; i++) {
          ring[i] = this._map.latLngToLayerPoint(latlngs[i]);
          projectedBounds.extend(ring[i]);
        }
        result.push(ring);
      } else {
        for (i = 0; i < len; i++) {
          this._projectLatlngs(latlngs[i], result, projectedBounds);
        }
      }
    },
    // clip polyline by renderer bounds so that we have less to render for performance
    _clipPoints: function() {
      var bounds = this._renderer._bounds;
      this._parts = [];
      if (!this._pxBounds || !this._pxBounds.intersects(bounds)) {
        return;
      }
      if (this.options.noClip) {
        this._parts = this._rings;
        return;
      }
      var parts = this._parts, i, j, k, len, len2, segment, points;
      for (i = 0, k = 0, len = this._rings.length; i < len; i++) {
        points = this._rings[i];
        for (j = 0, len2 = points.length; j < len2 - 1; j++) {
          segment = clipSegment(points[j], points[j + 1], bounds, j, true);
          if (!segment) {
            continue;
          }
          parts[k] = parts[k] || [];
          parts[k].push(segment[0]);
          if (segment[1] !== points[j + 1] || j === len2 - 2) {
            parts[k].push(segment[1]);
            k++;
          }
        }
      }
    },
    // simplify each clipped part of the polyline for performance
    _simplifyPoints: function() {
      var parts = this._parts, tolerance = this.options.smoothFactor;
      for (var i = 0, len = parts.length; i < len; i++) {
        parts[i] = simplify(parts[i], tolerance);
      }
    },
    _update: function() {
      if (!this._map) {
        return;
      }
      this._clipPoints();
      this._simplifyPoints();
      this._updatePath();
    },
    _updatePath: function() {
      this._renderer._updatePoly(this);
    },
    // Needed by the `Canvas` renderer for interactivity
    _containsPoint: function(p, closed) {
      var i, j, k, len, len2, part, w = this._clickTolerance();
      if (!this._pxBounds || !this._pxBounds.contains(p)) {
        return false;
      }
      for (i = 0, len = this._parts.length; i < len; i++) {
        part = this._parts[i];
        for (j = 0, len2 = part.length, k = len2 - 1; j < len2; k = j++) {
          if (!closed && j === 0) {
            continue;
          }
          if (pointToSegmentDistance(p, part[k], part[j]) <= w) {
            return true;
          }
        }
      }
      return false;
    }
  });
  function polyline(latlngs, options3) {
    return new Polyline(latlngs, options3);
  }
  Polyline._flat = _flat;
  var Polygon = Polyline.extend({
    options: {
      fill: true
    },
    isEmpty: function() {
      return !this._latlngs.length || !this._latlngs[0].length;
    },
    // @method getCenter(): LatLng
    // Returns the center ([centroid](http://en.wikipedia.org/wiki/Centroid)) of the Polygon.
    getCenter: function() {
      if (!this._map) {
        throw new Error("Must add layer to map before using getCenter()");
      }
      return polygonCenter(this._defaultShape(), this._map.options.crs);
    },
    _convertLatLngs: function(latlngs) {
      var result = Polyline.prototype._convertLatLngs.call(this, latlngs), len = result.length;
      if (len >= 2 && result[0] instanceof LatLng && result[0].equals(result[len - 1])) {
        result.pop();
      }
      return result;
    },
    _setLatLngs: function(latlngs) {
      Polyline.prototype._setLatLngs.call(this, latlngs);
      if (isFlat(this._latlngs)) {
        this._latlngs = [this._latlngs];
      }
    },
    _defaultShape: function() {
      return isFlat(this._latlngs[0]) ? this._latlngs[0] : this._latlngs[0][0];
    },
    _clipPoints: function() {
      var bounds = this._renderer._bounds, w = this.options.weight, p = new Point(w, w);
      bounds = new Bounds(bounds.min.subtract(p), bounds.max.add(p));
      this._parts = [];
      if (!this._pxBounds || !this._pxBounds.intersects(bounds)) {
        return;
      }
      if (this.options.noClip) {
        this._parts = this._rings;
        return;
      }
      for (var i = 0, len = this._rings.length, clipped; i < len; i++) {
        clipped = clipPolygon(this._rings[i], bounds, true);
        if (clipped.length) {
          this._parts.push(clipped);
        }
      }
    },
    _updatePath: function() {
      this._renderer._updatePoly(this, true);
    },
    // Needed by the `Canvas` renderer for interactivity
    _containsPoint: function(p) {
      var inside2 = false, part, p1, p2, i, j, k, len, len2;
      if (!this._pxBounds || !this._pxBounds.contains(p)) {
        return false;
      }
      for (i = 0, len = this._parts.length; i < len; i++) {
        part = this._parts[i];
        for (j = 0, len2 = part.length, k = len2 - 1; j < len2; k = j++) {
          p1 = part[j];
          p2 = part[k];
          if (p1.y > p.y !== p2.y > p.y && p.x < (p2.x - p1.x) * (p.y - p1.y) / (p2.y - p1.y) + p1.x) {
            inside2 = !inside2;
          }
        }
      }
      return inside2 || Polyline.prototype._containsPoint.call(this, p, true);
    }
  });
  function polygon(latlngs, options3) {
    return new Polygon(latlngs, options3);
  }
  var GeoJSON = FeatureGroup.extend({
    /* @section
     * @aka GeoJSON options
     *
     * @option pointToLayer: Function = *
     * A `Function` defining how GeoJSON points spawn Leaflet layers. It is internally
     * called when data is added, passing the GeoJSON point feature and its `LatLng`.
     * The default is to spawn a default `Marker`:
     * ```js
     * function(geoJsonPoint, latlng) {
     * 	return L.marker(latlng);
     * }
     * ```
     *
     * @option style: Function = *
     * A `Function` defining the `Path options` for styling GeoJSON lines and polygons,
     * called internally when data is added.
     * The default value is to not override any defaults:
     * ```js
     * function (geoJsonFeature) {
     * 	return {}
     * }
     * ```
     *
     * @option onEachFeature: Function = *
     * A `Function` that will be called once for each created `Feature`, after it has
     * been created and styled. Useful for attaching events and popups to features.
     * The default is to do nothing with the newly created layers:
     * ```js
     * function (feature, layer) {}
     * ```
     *
     * @option filter: Function = *
     * A `Function` that will be used to decide whether to include a feature or not.
     * The default is to include all features:
     * ```js
     * function (geoJsonFeature) {
     * 	return true;
     * }
     * ```
     * Note: dynamically changing the `filter` option will have effect only on newly
     * added data. It will _not_ re-evaluate already included features.
     *
     * @option coordsToLatLng: Function = *
     * A `Function` that will be used for converting GeoJSON coordinates to `LatLng`s.
     * The default is the `coordsToLatLng` static method.
     *
     * @option markersInheritOptions: Boolean = false
     * Whether default Markers for "Point" type Features inherit from group options.
     */
    initialize: function(geojson, options3) {
      setOptions(this, options3);
      this._layers = {};
      if (geojson) {
        this.addData(geojson);
      }
    },
    // @method addData( <GeoJSON> data ): this
    // Adds a GeoJSON object to the layer.
    addData: function(geojson) {
      var features = isArray(geojson) ? geojson : geojson.features, i, len, feature;
      if (features) {
        for (i = 0, len = features.length; i < len; i++) {
          feature = features[i];
          if (feature.geometries || feature.geometry || feature.features || feature.coordinates) {
            this.addData(feature);
          }
        }
        return this;
      }
      var options3 = this.options;
      if (options3.filter && !options3.filter(geojson)) {
        return this;
      }
      var layer = geometryToLayer(geojson, options3);
      if (!layer) {
        return this;
      }
      layer.feature = asFeature(geojson);
      layer.defaultOptions = layer.options;
      this.resetStyle(layer);
      if (options3.onEachFeature) {
        options3.onEachFeature(geojson, layer);
      }
      return this.addLayer(layer);
    },
    // @method resetStyle( <Path> layer? ): this
    // Resets the given vector layer's style to the original GeoJSON style, useful for resetting style after hover events.
    // If `layer` is omitted, the style of all features in the current layer is reset.
    resetStyle: function(layer) {
      if (layer === void 0) {
        return this.eachLayer(this.resetStyle, this);
      }
      layer.options = extend({}, layer.defaultOptions);
      this._setLayerStyle(layer, this.options.style);
      return this;
    },
    // @method setStyle( <Function> style ): this
    // Changes styles of GeoJSON vector layers with the given style function.
    setStyle: function(style2) {
      return this.eachLayer(function(layer) {
        this._setLayerStyle(layer, style2);
      }, this);
    },
    _setLayerStyle: function(layer, style2) {
      if (layer.setStyle) {
        if (typeof style2 === "function") {
          style2 = style2(layer.feature);
        }
        layer.setStyle(style2);
      }
    }
  });
  function geometryToLayer(geojson, options3) {
    var geometry = geojson.type === "Feature" ? geojson.geometry : geojson, coords = geometry ? geometry.coordinates : null, layers2 = [], pointToLayer = options3 && options3.pointToLayer, _coordsToLatLng = options3 && options3.coordsToLatLng || coordsToLatLng, latlng, latlngs, i, len;
    if (!coords && !geometry) {
      return null;
    }
    switch (geometry.type) {
      case "Point":
        latlng = _coordsToLatLng(coords);
        return _pointToLayer(pointToLayer, geojson, latlng, options3);
      case "MultiPoint":
        for (i = 0, len = coords.length; i < len; i++) {
          latlng = _coordsToLatLng(coords[i]);
          layers2.push(_pointToLayer(pointToLayer, geojson, latlng, options3));
        }
        return new FeatureGroup(layers2);
      case "LineString":
      case "MultiLineString":
        latlngs = coordsToLatLngs(coords, geometry.type === "LineString" ? 0 : 1, _coordsToLatLng);
        return new Polyline(latlngs, options3);
      case "Polygon":
      case "MultiPolygon":
        latlngs = coordsToLatLngs(coords, geometry.type === "Polygon" ? 1 : 2, _coordsToLatLng);
        return new Polygon(latlngs, options3);
      case "GeometryCollection":
        for (i = 0, len = geometry.geometries.length; i < len; i++) {
          var geoLayer = geometryToLayer({
            geometry: geometry.geometries[i],
            type: "Feature",
            properties: geojson.properties
          }, options3);
          if (geoLayer) {
            layers2.push(geoLayer);
          }
        }
        return new FeatureGroup(layers2);
      case "FeatureCollection":
        for (i = 0, len = geometry.features.length; i < len; i++) {
          var featureLayer = geometryToLayer(geometry.features[i], options3);
          if (featureLayer) {
            layers2.push(featureLayer);
          }
        }
        return new FeatureGroup(layers2);
      default:
        throw new Error("Invalid GeoJSON object.");
    }
  }
  function _pointToLayer(pointToLayerFn, geojson, latlng, options3) {
    return pointToLayerFn ? pointToLayerFn(geojson, latlng) : new Marker(latlng, options3 && options3.markersInheritOptions && options3);
  }
  function coordsToLatLng(coords) {
    return new LatLng(coords[1], coords[0], coords[2]);
  }
  function coordsToLatLngs(coords, levelsDeep, _coordsToLatLng) {
    var latlngs = [];
    for (var i = 0, len = coords.length, latlng; i < len; i++) {
      latlng = levelsDeep ? coordsToLatLngs(coords[i], levelsDeep - 1, _coordsToLatLng) : (_coordsToLatLng || coordsToLatLng)(coords[i]);
      latlngs.push(latlng);
    }
    return latlngs;
  }
  function latLngToCoords(latlng, precision) {
    latlng = toLatLng(latlng);
    return latlng.alt !== void 0 ? [formatNum(latlng.lng, precision), formatNum(latlng.lat, precision), formatNum(latlng.alt, precision)] : [formatNum(latlng.lng, precision), formatNum(latlng.lat, precision)];
  }
  function latLngsToCoords(latlngs, levelsDeep, closed, precision) {
    var coords = [];
    for (var i = 0, len = latlngs.length; i < len; i++) {
      coords.push(levelsDeep ? latLngsToCoords(latlngs[i], isFlat(latlngs[i]) ? 0 : levelsDeep - 1, closed, precision) : latLngToCoords(latlngs[i], precision));
    }
    if (!levelsDeep && closed && coords.length > 0) {
      coords.push(coords[0].slice());
    }
    return coords;
  }
  function getFeature(layer, newGeometry) {
    return layer.feature ? extend({}, layer.feature, { geometry: newGeometry }) : asFeature(newGeometry);
  }
  function asFeature(geojson) {
    if (geojson.type === "Feature" || geojson.type === "FeatureCollection") {
      return geojson;
    }
    return {
      type: "Feature",
      properties: {},
      geometry: geojson
    };
  }
  var PointToGeoJSON = {
    toGeoJSON: function(precision) {
      return getFeature(this, {
        type: "Point",
        coordinates: latLngToCoords(this.getLatLng(), precision)
      });
    }
  };
  Marker.include(PointToGeoJSON);
  Circle.include(PointToGeoJSON);
  CircleMarker.include(PointToGeoJSON);
  Polyline.include({
    toGeoJSON: function(precision) {
      var multi = !isFlat(this._latlngs);
      var coords = latLngsToCoords(this._latlngs, multi ? 1 : 0, false, precision);
      return getFeature(this, {
        type: (multi ? "Multi" : "") + "LineString",
        coordinates: coords
      });
    }
  });
  Polygon.include({
    toGeoJSON: function(precision) {
      var holes = !isFlat(this._latlngs), multi = holes && !isFlat(this._latlngs[0]);
      var coords = latLngsToCoords(this._latlngs, multi ? 2 : holes ? 1 : 0, true, precision);
      if (!holes) {
        coords = [coords];
      }
      return getFeature(this, {
        type: (multi ? "Multi" : "") + "Polygon",
        coordinates: coords
      });
    }
  });
  LayerGroup.include({
    toMultiPoint: function(precision) {
      var coords = [];
      this.eachLayer(function(layer) {
        coords.push(layer.toGeoJSON(precision).geometry.coordinates);
      });
      return getFeature(this, {
        type: "MultiPoint",
        coordinates: coords
      });
    },
    // @method toGeoJSON(precision?: Number|false): Object
    // Coordinates values are rounded with [`formatNum`](#util-formatnum) function with given `precision`.
    // Returns a [`GeoJSON`](https://en.wikipedia.org/wiki/GeoJSON) representation of the layer group (as a GeoJSON `FeatureCollection`, `GeometryCollection`, or `MultiPoint`).
    toGeoJSON: function(precision) {
      var type2 = this.feature && this.feature.geometry && this.feature.geometry.type;
      if (type2 === "MultiPoint") {
        return this.toMultiPoint(precision);
      }
      var isGeometryCollection = type2 === "GeometryCollection", jsons = [];
      this.eachLayer(function(layer) {
        if (layer.toGeoJSON) {
          var json = layer.toGeoJSON(precision);
          if (isGeometryCollection) {
            jsons.push(json.geometry);
          } else {
            var feature = asFeature(json);
            if (feature.type === "FeatureCollection") {
              jsons.push.apply(jsons, feature.features);
            } else {
              jsons.push(feature);
            }
          }
        }
      });
      if (isGeometryCollection) {
        return getFeature(this, {
          geometries: jsons,
          type: "GeometryCollection"
        });
      }
      return {
        type: "FeatureCollection",
        features: jsons
      };
    }
  });
  var ImageOverlay = Layer.extend({
    // @section
    // @aka ImageOverlay options
    options: {
      // @option opacity: Number = 1.0
      // The opacity of the image overlay.
      opacity: 1,
      // @option alt: String = ''
      // Text for the `alt` attribute of the image (useful for accessibility).
      alt: "",
      // @option interactive: Boolean = false
      // If `true`, the image overlay will emit [mouse events](#interactive-layer) when clicked or hovered.
      interactive: false,
      // @option crossOrigin: Boolean|String = false
      // Whether the crossOrigin attribute will be added to the image.
      // If a String is provided, the image will have its crossOrigin attribute set to the String provided. This is needed if you want to access image pixel data.
      // Refer to [CORS Settings](https://developer.mozilla.org/en-US/docs/Web/HTML/CORS_settings_attributes) for valid String values.
      crossOrigin: false,
      // @option errorOverlayUrl: String = ''
      // URL to the overlay image to show in place of the overlay that failed to load.
      errorOverlayUrl: "",
      // @option zIndex: Number = 1
      // The explicit [zIndex](https://developer.mozilla.org/docs/Web/CSS/CSS_Positioning/Understanding_z_index) of the overlay layer.
      zIndex: 1,
      // @option className: String = ''
      // A custom class name to assign to the image. Empty by default.
      className: ""
    },
    initialize: function(url, bounds, options3) {
      this._url = url;
      this._bounds = toLatLngBounds(bounds);
      setOptions(this, options3);
    },
    onAdd: function() {
      if (!this._image) {
        this._initImage();
        if (this.options.opacity < 1) {
          this._updateOpacity();
        }
      }
      if (this.options.interactive) {
        addClass(this._image, "leaflet-interactive");
        this.addInteractiveTarget(this._image);
      }
      this.getPane().appendChild(this._image);
      this._reset();
    },
    onRemove: function() {
      remove(this._image);
      if (this.options.interactive) {
        this.removeInteractiveTarget(this._image);
      }
    },
    // @method setOpacity(opacity: Number): this
    // Sets the opacity of the overlay.
    setOpacity: function(opacity) {
      this.options.opacity = opacity;
      if (this._image) {
        this._updateOpacity();
      }
      return this;
    },
    setStyle: function(styleOpts) {
      if (styleOpts.opacity) {
        this.setOpacity(styleOpts.opacity);
      }
      return this;
    },
    // @method bringToFront(): this
    // Brings the layer to the top of all overlays.
    bringToFront: function() {
      if (this._map) {
        toFront(this._image);
      }
      return this;
    },
    // @method bringToBack(): this
    // Brings the layer to the bottom of all overlays.
    bringToBack: function() {
      if (this._map) {
        toBack(this._image);
      }
      return this;
    },
    // @method setUrl(url: String): this
    // Changes the URL of the image.
    setUrl: function(url) {
      this._url = url;
      if (this._image) {
        this._image.src = url;
      }
      return this;
    },
    // @method setBounds(bounds: LatLngBounds): this
    // Update the bounds that this ImageOverlay covers
    setBounds: function(bounds) {
      this._bounds = toLatLngBounds(bounds);
      if (this._map) {
        this._reset();
      }
      return this;
    },
    getEvents: function() {
      var events2 = {
        zoom: this._reset,
        viewreset: this._reset
      };
      if (this._zoomAnimated) {
        events2.zoomanim = this._animateZoom;
      }
      return events2;
    },
    // @method setZIndex(value: Number): this
    // Changes the [zIndex](#imageoverlay-zindex) of the image overlay.
    setZIndex: function(value) {
      this.options.zIndex = value;
      this._updateZIndex();
      return this;
    },
    // @method getBounds(): LatLngBounds
    // Get the bounds that this ImageOverlay covers
    getBounds: function() {
      return this._bounds;
    },
    // @method getElement(): HTMLElement
    // Returns the instance of [`HTMLImageElement`](https://developer.mozilla.org/docs/Web/API/HTMLImageElement)
    // used by this overlay.
    getElement: function() {
      return this._image;
    },
    _initImage: function() {
      var wasElementSupplied = this._url.tagName === "IMG";
      var img = this._image = wasElementSupplied ? this._url : create$1("img");
      addClass(img, "leaflet-image-layer");
      if (this._zoomAnimated) {
        addClass(img, "leaflet-zoom-animated");
      }
      if (this.options.className) {
        addClass(img, this.options.className);
      }
      img.onselectstart = falseFn;
      img.onmousemove = falseFn;
      img.onload = bind(this.fire, this, "load");
      img.onerror = bind(this._overlayOnError, this, "error");
      if (this.options.crossOrigin || this.options.crossOrigin === "") {
        img.crossOrigin = this.options.crossOrigin === true ? "" : this.options.crossOrigin;
      }
      if (this.options.zIndex) {
        this._updateZIndex();
      }
      if (wasElementSupplied) {
        this._url = img.src;
        return;
      }
      img.src = this._url;
      img.alt = this.options.alt;
    },
    _animateZoom: function(e) {
      var scale2 = this._map.getZoomScale(e.zoom), offset = this._map._latLngBoundsToNewLayerBounds(this._bounds, e.zoom, e.center).min;
      setTransform(this._image, offset, scale2);
    },
    _reset: function() {
      var image = this._image, bounds = new Bounds(
        this._map.latLngToLayerPoint(this._bounds.getNorthWest()),
        this._map.latLngToLayerPoint(this._bounds.getSouthEast())
      ), size = bounds.getSize();
      setPosition(image, bounds.min);
      image.style.width = size.x + "px";
      image.style.height = size.y + "px";
    },
    _updateOpacity: function() {
      setOpacity(this._image, this.options.opacity);
    },
    _updateZIndex: function() {
      if (this._image && this.options.zIndex !== void 0 && this.options.zIndex !== null) {
        this._image.style.zIndex = this.options.zIndex;
      }
    },
    _overlayOnError: function() {
      this.fire("error");
      var errorUrl = this.options.errorOverlayUrl;
      if (errorUrl && this._url !== errorUrl) {
        this._url = errorUrl;
        this._image.src = errorUrl;
      }
    },
    // @method getCenter(): LatLng
    // Returns the center of the ImageOverlay.
    getCenter: function() {
      return this._bounds.getCenter();
    }
  });
  var VideoOverlay = ImageOverlay.extend({
    // @section
    // @aka VideoOverlay options
    options: {
      // @option autoplay: Boolean = true
      // Whether the video starts playing automatically when loaded.
      // On some browsers autoplay will only work with `muted: true`
      autoplay: true,
      // @option loop: Boolean = true
      // Whether the video will loop back to the beginning when played.
      loop: true,
      // @option keepAspectRatio: Boolean = true
      // Whether the video will save aspect ratio after the projection.
      // Relevant for supported browsers. See [browser compatibility](https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit)
      keepAspectRatio: true,
      // @option muted: Boolean = false
      // Whether the video starts on mute when loaded.
      muted: false,
      // @option playsInline: Boolean = true
      // Mobile browsers will play the video right where it is instead of open it up in fullscreen mode.
      playsInline: true
    },
    _initImage: function() {
      var wasElementSupplied = this._url.tagName === "VIDEO";
      var vid = this._image = wasElementSupplied ? this._url : create$1("video");
      addClass(vid, "leaflet-image-layer");
      if (this._zoomAnimated) {
        addClass(vid, "leaflet-zoom-animated");
      }
      if (this.options.className) {
        addClass(vid, this.options.className);
      }
      vid.onselectstart = falseFn;
      vid.onmousemove = falseFn;
      vid.onloadeddata = bind(this.fire, this, "load");
      if (wasElementSupplied) {
        var sourceElements = vid.getElementsByTagName("source");
        var sources = [];
        for (var j = 0; j < sourceElements.length; j++) {
          sources.push(sourceElements[j].src);
        }
        this._url = sourceElements.length > 0 ? sources : [vid.src];
        return;
      }
      if (!isArray(this._url)) {
        this._url = [this._url];
      }
      if (!this.options.keepAspectRatio && Object.prototype.hasOwnProperty.call(vid.style, "objectFit")) {
        vid.style["objectFit"] = "fill";
      }
      vid.autoplay = !!this.options.autoplay;
      vid.loop = !!this.options.loop;
      vid.muted = !!this.options.muted;
      vid.playsInline = !!this.options.playsInline;
      for (var i = 0; i < this._url.length; i++) {
        var source = create$1("source");
        source.src = this._url[i];
        vid.appendChild(source);
      }
    }
    // @method getElement(): HTMLVideoElement
    // Returns the instance of [`HTMLVideoElement`](https://developer.mozilla.org/docs/Web/API/HTMLVideoElement)
    // used by this overlay.
  });
  var SVGOverlay = ImageOverlay.extend({
    _initImage: function() {
      var el = this._image = this._url;
      addClass(el, "leaflet-image-layer");
      if (this._zoomAnimated) {
        addClass(el, "leaflet-zoom-animated");
      }
      if (this.options.className) {
        addClass(el, this.options.className);
      }
      el.onselectstart = falseFn;
      el.onmousemove = falseFn;
    }
    // @method getElement(): SVGElement
    // Returns the instance of [`SVGElement`](https://developer.mozilla.org/docs/Web/API/SVGElement)
    // used by this overlay.
  });
  var DivOverlay = Layer.extend({
    // @section
    // @aka DivOverlay options
    options: {
      // @option interactive: Boolean = false
      // If true, the popup/tooltip will listen to the mouse events.
      interactive: false,
      // @option offset: Point = Point(0, 0)
      // The offset of the overlay position.
      offset: [0, 0],
      // @option className: String = ''
      // A custom CSS class name to assign to the overlay.
      className: "",
      // @option pane: String = undefined
      // `Map pane` where the overlay will be added.
      pane: void 0,
      // @option content: String|HTMLElement|Function = ''
      // Sets the HTML content of the overlay while initializing. If a function is passed the source layer will be
      // passed to the function. The function should return a `String` or `HTMLElement` to be used in the overlay.
      content: ""
    },
    initialize: function(options3, source) {
      if (options3 && (options3 instanceof LatLng || isArray(options3))) {
        this._latlng = toLatLng(options3);
        setOptions(this, source);
      } else {
        setOptions(this, options3);
        this._source = source;
      }
      if (this.options.content) {
        this._content = this.options.content;
      }
    },
    // @method openOn(map: Map): this
    // Adds the overlay to the map.
    // Alternative to `map.openPopup(popup)`/`.openTooltip(tooltip)`.
    openOn: function(map) {
      map = arguments.length ? map : this._source._map;
      if (!map.hasLayer(this)) {
        map.addLayer(this);
      }
      return this;
    },
    // @method close(): this
    // Closes the overlay.
    // Alternative to `map.closePopup(popup)`/`.closeTooltip(tooltip)`
    // and `layer.closePopup()`/`.closeTooltip()`.
    close: function() {
      if (this._map) {
        this._map.removeLayer(this);
      }
      return this;
    },
    // @method toggle(layer?: Layer): this
    // Opens or closes the overlay bound to layer depending on its current state.
    // Argument may be omitted only for overlay bound to layer.
    // Alternative to `layer.togglePopup()`/`.toggleTooltip()`.
    toggle: function(layer) {
      if (this._map) {
        this.close();
      } else {
        if (arguments.length) {
          this._source = layer;
        } else {
          layer = this._source;
        }
        this._prepareOpen();
        this.openOn(layer._map);
      }
      return this;
    },
    onAdd: function(map) {
      this._zoomAnimated = map._zoomAnimated;
      if (!this._container) {
        this._initLayout();
      }
      if (map._fadeAnimated) {
        setOpacity(this._container, 0);
      }
      clearTimeout(this._removeTimeout);
      this.getPane().appendChild(this._container);
      this.update();
      if (map._fadeAnimated) {
        setOpacity(this._container, 1);
      }
      this.bringToFront();
      if (this.options.interactive) {
        addClass(this._container, "leaflet-interactive");
        this.addInteractiveTarget(this._container);
      }
    },
    onRemove: function(map) {
      if (map._fadeAnimated) {
        setOpacity(this._container, 0);
        this._removeTimeout = setTimeout(bind(remove, void 0, this._container), 200);
      } else {
        remove(this._container);
      }
      if (this.options.interactive) {
        removeClass(this._container, "leaflet-interactive");
        this.removeInteractiveTarget(this._container);
      }
    },
    // @namespace DivOverlay
    // @method getLatLng: LatLng
    // Returns the geographical point of the overlay.
    getLatLng: function() {
      return this._latlng;
    },
    // @method setLatLng(latlng: LatLng): this
    // Sets the geographical point where the overlay will open.
    setLatLng: function(latlng) {
      this._latlng = toLatLng(latlng);
      if (this._map) {
        this._updatePosition();
        this._adjustPan();
      }
      return this;
    },
    // @method getContent: String|HTMLElement
    // Returns the content of the overlay.
    getContent: function() {
      return this._content;
    },
    // @method setContent(htmlContent: String|HTMLElement|Function): this
    // Sets the HTML content of the overlay. If a function is passed the source layer will be passed to the function.
    // The function should return a `String` or `HTMLElement` to be used in the overlay.
    setContent: function(content) {
      this._content = content;
      this.update();
      return this;
    },
    // @method getElement: String|HTMLElement
    // Returns the HTML container of the overlay.
    getElement: function() {
      return this._container;
    },
    // @method update: null
    // Updates the overlay content, layout and position. Useful for updating the overlay after something inside changed, e.g. image loaded.
    update: function() {
      if (!this._map) {
        return;
      }
      this._container.style.visibility = "hidden";
      this._updateContent();
      this._updateLayout();
      this._updatePosition();
      this._container.style.visibility = "";
      this._adjustPan();
    },
    getEvents: function() {
      var events2 = {
        zoom: this._updatePosition,
        viewreset: this._updatePosition
      };
      if (this._zoomAnimated) {
        events2.zoomanim = this._animateZoom;
      }
      return events2;
    },
    // @method isOpen: Boolean
    // Returns `true` when the overlay is visible on the map.
    isOpen: function() {
      return !!this._map && this._map.hasLayer(this);
    },
    // @method bringToFront: this
    // Brings this overlay in front of other overlays (in the same map pane).
    bringToFront: function() {
      if (this._map) {
        toFront(this._container);
      }
      return this;
    },
    // @method bringToBack: this
    // Brings this overlay to the back of other overlays (in the same map pane).
    bringToBack: function() {
      if (this._map) {
        toBack(this._container);
      }
      return this;
    },
    // prepare bound overlay to open: update latlng pos / content source (for FeatureGroup)
    _prepareOpen: function(latlng) {
      var source = this._source;
      if (!source._map) {
        return false;
      }
      if (source instanceof FeatureGroup) {
        source = null;
        var layers2 = this._source._layers;
        for (var id in layers2) {
          if (layers2[id]._map) {
            source = layers2[id];
            break;
          }
        }
        if (!source) {
          return false;
        }
        this._source = source;
      }
      if (!latlng) {
        if (source.getCenter) {
          latlng = source.getCenter();
        } else if (source.getLatLng) {
          latlng = source.getLatLng();
        } else if (source.getBounds) {
          latlng = source.getBounds().getCenter();
        } else {
          throw new Error("Unable to get source layer LatLng.");
        }
      }
      this.setLatLng(latlng);
      if (this._map) {
        this.update();
      }
      return true;
    },
    _updateContent: function() {
      if (!this._content) {
        return;
      }
      var node = this._contentNode;
      var content = typeof this._content === "function" ? this._content(this._source || this) : this._content;
      if (typeof content === "string") {
        node.innerHTML = content;
      } else {
        while (node.hasChildNodes()) {
          node.removeChild(node.firstChild);
        }
        node.appendChild(content);
      }
      this.fire("contentupdate");
    },
    _updatePosition: function() {
      if (!this._map) {
        return;
      }
      var pos = this._map.latLngToLayerPoint(this._latlng), offset = toPoint(this.options.offset), anchor = this._getAnchor();
      if (this._zoomAnimated) {
        setPosition(this._container, pos.add(anchor));
      } else {
        offset = offset.add(pos).add(anchor);
      }
      var bottom = this._containerBottom = -offset.y, left = this._containerLeft = -Math.round(this._containerWidth / 2) + offset.x;
      this._container.style.bottom = bottom + "px";
      this._container.style.left = left + "px";
    },
    _getAnchor: function() {
      return [0, 0];
    }
  });
  Map2.include({
    _initOverlay: function(OverlayClass, content, latlng, options3) {
      var overlay = content;
      if (!(overlay instanceof OverlayClass)) {
        overlay = new OverlayClass(options3).setContent(content);
      }
      if (latlng) {
        overlay.setLatLng(latlng);
      }
      return overlay;
    }
  });
  Layer.include({
    _initOverlay: function(OverlayClass, old, content, options3) {
      var overlay = content;
      if (overlay instanceof OverlayClass) {
        setOptions(overlay, options3);
        overlay._source = this;
      } else {
        overlay = old && !options3 ? old : new OverlayClass(options3, this);
        overlay.setContent(content);
      }
      return overlay;
    }
  });
  var Popup = DivOverlay.extend({
    // @section
    // @aka Popup options
    options: {
      // @option pane: String = 'popupPane'
      // `Map pane` where the popup will be added.
      pane: "popupPane",
      // @option offset: Point = Point(0, 7)
      // The offset of the popup position.
      offset: [0, 7],
      // @option maxWidth: Number = 300
      // Max width of the popup, in pixels.
      maxWidth: 300,
      // @option minWidth: Number = 50
      // Min width of the popup, in pixels.
      minWidth: 50,
      // @option maxHeight: Number = null
      // If set, creates a scrollable container of the given height
      // inside a popup if its content exceeds it.
      // The scrollable container can be styled using the
      // `leaflet-popup-scrolled` CSS class selector.
      maxHeight: null,
      // @option autoPan: Boolean = true
      // Set it to `false` if you don't want the map to do panning animation
      // to fit the opened popup.
      autoPan: true,
      // @option autoPanPaddingTopLeft: Point = null
      // The margin between the popup and the top left corner of the map
      // view after autopanning was performed.
      autoPanPaddingTopLeft: null,
      // @option autoPanPaddingBottomRight: Point = null
      // The margin between the popup and the bottom right corner of the map
      // view after autopanning was performed.
      autoPanPaddingBottomRight: null,
      // @option autoPanPadding: Point = Point(5, 5)
      // Equivalent of setting both top left and bottom right autopan padding to the same value.
      autoPanPadding: [5, 5],
      // @option keepInView: Boolean = false
      // Set it to `true` if you want to prevent users from panning the popup
      // off of the screen while it is open.
      keepInView: false,
      // @option closeButton: Boolean = true
      // Controls the presence of a close button in the popup.
      closeButton: true,
      // @option autoClose: Boolean = true
      // Set it to `false` if you want to override the default behavior of
      // the popup closing when another popup is opened.
      autoClose: true,
      // @option closeOnEscapeKey: Boolean = true
      // Set it to `false` if you want to override the default behavior of
      // the ESC key for closing of the popup.
      closeOnEscapeKey: true,
      // @option closeOnClick: Boolean = *
      // Set it if you want to override the default behavior of the popup closing when user clicks
      // on the map. Defaults to the map's [`closePopupOnClick`](#map-closepopuponclick) option.
      // @option className: String = ''
      // A custom CSS class name to assign to the popup.
      className: ""
    },
    // @namespace Popup
    // @method openOn(map: Map): this
    // Alternative to `map.openPopup(popup)`.
    // Adds the popup to the map and closes the previous one.
    openOn: function(map) {
      map = arguments.length ? map : this._source._map;
      if (!map.hasLayer(this) && map._popup && map._popup.options.autoClose) {
        map.removeLayer(map._popup);
      }
      map._popup = this;
      return DivOverlay.prototype.openOn.call(this, map);
    },
    onAdd: function(map) {
      DivOverlay.prototype.onAdd.call(this, map);
      map.fire("popupopen", { popup: this });
      if (this._source) {
        this._source.fire("popupopen", { popup: this }, true);
        if (!(this._source instanceof Path)) {
          this._source.on("preclick", stopPropagation);
        }
      }
    },
    onRemove: function(map) {
      DivOverlay.prototype.onRemove.call(this, map);
      map.fire("popupclose", { popup: this });
      if (this._source) {
        this._source.fire("popupclose", { popup: this }, true);
        if (!(this._source instanceof Path)) {
          this._source.off("preclick", stopPropagation);
        }
      }
    },
    getEvents: function() {
      var events2 = DivOverlay.prototype.getEvents.call(this);
      if (this.options.closeOnClick !== void 0 ? this.options.closeOnClick : this._map.options.closePopupOnClick) {
        events2.preclick = this.close;
      }
      if (this.options.keepInView) {
        events2.moveend = this._adjustPan;
      }
      return events2;
    },
    _initLayout: function() {
      var prefix = "leaflet-popup", container = this._container = create$1(
        "div",
        prefix + " " + (this.options.className || "") + " leaflet-zoom-animated"
      );
      var wrapper = this._wrapper = create$1("div", prefix + "-content-wrapper", container);
      this._contentNode = create$1("div", prefix + "-content", wrapper);
      disableClickPropagation(container);
      disableScrollPropagation(this._contentNode);
      on(container, "contextmenu", stopPropagation);
      this._tipContainer = create$1("div", prefix + "-tip-container", container);
      this._tip = create$1("div", prefix + "-tip", this._tipContainer);
      if (this.options.closeButton) {
        var closeButton = this._closeButton = create$1("a", prefix + "-close-button", container);
        closeButton.setAttribute("role", "button");
        closeButton.setAttribute("aria-label", "Close popup");
        closeButton.href = "#close";
        closeButton.innerHTML = '<span aria-hidden="true">&#215;</span>';
        on(closeButton, "click", function(ev) {
          preventDefault(ev);
          this.close();
        }, this);
      }
    },
    _updateLayout: function() {
      var container = this._contentNode, style2 = container.style;
      style2.width = "";
      style2.whiteSpace = "nowrap";
      var width = container.offsetWidth;
      width = Math.min(width, this.options.maxWidth);
      width = Math.max(width, this.options.minWidth);
      style2.width = width + 1 + "px";
      style2.whiteSpace = "";
      style2.height = "";
      var height = container.offsetHeight, maxHeight = this.options.maxHeight, scrolledClass = "leaflet-popup-scrolled";
      if (maxHeight && height > maxHeight) {
        style2.height = maxHeight + "px";
        addClass(container, scrolledClass);
      } else {
        removeClass(container, scrolledClass);
      }
      this._containerWidth = this._container.offsetWidth;
    },
    _animateZoom: function(e) {
      var pos = this._map._latLngToNewLayerPoint(this._latlng, e.zoom, e.center), anchor = this._getAnchor();
      setPosition(this._container, pos.add(anchor));
    },
    _adjustPan: function() {
      if (!this.options.autoPan) {
        return;
      }
      if (this._map._panAnim) {
        this._map._panAnim.stop();
      }
      if (this._autopanning) {
        this._autopanning = false;
        return;
      }
      var map = this._map, marginBottom = parseInt(getStyle(this._container, "marginBottom"), 10) || 0, containerHeight = this._container.offsetHeight + marginBottom, containerWidth = this._containerWidth, layerPos = new Point(this._containerLeft, -containerHeight - this._containerBottom);
      layerPos._add(getPosition(this._container));
      var containerPos = map.layerPointToContainerPoint(layerPos), padding = toPoint(this.options.autoPanPadding), paddingTL = toPoint(this.options.autoPanPaddingTopLeft || padding), paddingBR = toPoint(this.options.autoPanPaddingBottomRight || padding), size = map.getSize(), dx = 0, dy = 0;
      if (containerPos.x + containerWidth + paddingBR.x > size.x) {
        dx = containerPos.x + containerWidth - size.x + paddingBR.x;
      }
      if (containerPos.x - dx - paddingTL.x < 0) {
        dx = containerPos.x - paddingTL.x;
      }
      if (containerPos.y + containerHeight + paddingBR.y > size.y) {
        dy = containerPos.y + containerHeight - size.y + paddingBR.y;
      }
      if (containerPos.y - dy - paddingTL.y < 0) {
        dy = containerPos.y - paddingTL.y;
      }
      if (dx || dy) {
        if (this.options.keepInView) {
          this._autopanning = true;
        }
        map.fire("autopanstart").panBy([dx, dy]);
      }
    },
    _getAnchor: function() {
      return toPoint(this._source && this._source._getPopupAnchor ? this._source._getPopupAnchor() : [0, 0]);
    }
  });
  Map2.mergeOptions({
    closePopupOnClick: true
  });
  Map2.include({
    // @method openPopup(popup: Popup): this
    // Opens the specified popup while closing the previously opened (to make sure only one is opened at one time for usability).
    // @alternative
    // @method openPopup(content: String|HTMLElement, latlng: LatLng, options?: Popup options): this
    // Creates a popup with the specified content and options and opens it in the given point on a map.
    openPopup: function(popup, latlng, options3) {
      this._initOverlay(Popup, popup, latlng, options3).openOn(this);
      return this;
    },
    // @method closePopup(popup?: Popup): this
    // Closes the popup previously opened with [openPopup](#map-openpopup) (or the given one).
    closePopup: function(popup) {
      popup = arguments.length ? popup : this._popup;
      if (popup) {
        popup.close();
      }
      return this;
    }
  });
  Layer.include({
    // @method bindPopup(content: String|HTMLElement|Function|Popup, options?: Popup options): this
    // Binds a popup to the layer with the passed `content` and sets up the
    // necessary event listeners. If a `Function` is passed it will receive
    // the layer as the first argument and should return a `String` or `HTMLElement`.
    bindPopup: function(content, options3) {
      this._popup = this._initOverlay(Popup, this._popup, content, options3);
      if (!this._popupHandlersAdded) {
        this.on({
          click: this._openPopup,
          keypress: this._onKeyPress,
          remove: this.closePopup,
          move: this._movePopup
        });
        this._popupHandlersAdded = true;
      }
      return this;
    },
    // @method unbindPopup(): this
    // Removes the popup previously bound with `bindPopup`.
    unbindPopup: function() {
      if (this._popup) {
        this.off({
          click: this._openPopup,
          keypress: this._onKeyPress,
          remove: this.closePopup,
          move: this._movePopup
        });
        this._popupHandlersAdded = false;
        this._popup = null;
      }
      return this;
    },
    // @method openPopup(latlng?: LatLng): this
    // Opens the bound popup at the specified `latlng` or at the default popup anchor if no `latlng` is passed.
    openPopup: function(latlng) {
      if (this._popup) {
        if (!(this instanceof FeatureGroup)) {
          this._popup._source = this;
        }
        if (this._popup._prepareOpen(latlng || this._latlng)) {
          this._popup.openOn(this._map);
        }
      }
      return this;
    },
    // @method closePopup(): this
    // Closes the popup bound to this layer if it is open.
    closePopup: function() {
      if (this._popup) {
        this._popup.close();
      }
      return this;
    },
    // @method togglePopup(): this
    // Opens or closes the popup bound to this layer depending on its current state.
    togglePopup: function() {
      if (this._popup) {
        this._popup.toggle(this);
      }
      return this;
    },
    // @method isPopupOpen(): boolean
    // Returns `true` if the popup bound to this layer is currently open.
    isPopupOpen: function() {
      return this._popup ? this._popup.isOpen() : false;
    },
    // @method setPopupContent(content: String|HTMLElement|Popup): this
    // Sets the content of the popup bound to this layer.
    setPopupContent: function(content) {
      if (this._popup) {
        this._popup.setContent(content);
      }
      return this;
    },
    // @method getPopup(): Popup
    // Returns the popup bound to this layer.
    getPopup: function() {
      return this._popup;
    },
    _openPopup: function(e) {
      if (!this._popup || !this._map) {
        return;
      }
      stop(e);
      var target = e.layer || e.target;
      if (this._popup._source === target && !(target instanceof Path)) {
        if (this._map.hasLayer(this._popup)) {
          this.closePopup();
        } else {
          this.openPopup(e.latlng);
        }
        return;
      }
      this._popup._source = target;
      this.openPopup(e.latlng);
    },
    _movePopup: function(e) {
      this._popup.setLatLng(e.latlng);
    },
    _onKeyPress: function(e) {
      if (e.originalEvent.keyCode === 13) {
        this._openPopup(e);
      }
    }
  });
  var Tooltip = DivOverlay.extend({
    // @section
    // @aka Tooltip options
    options: {
      // @option pane: String = 'tooltipPane'
      // `Map pane` where the tooltip will be added.
      pane: "tooltipPane",
      // @option offset: Point = Point(0, 0)
      // Optional offset of the tooltip position.
      offset: [0, 0],
      // @option direction: String = 'auto'
      // Direction where to open the tooltip. Possible values are: `right`, `left`,
      // `top`, `bottom`, `center`, `auto`.
      // `auto` will dynamically switch between `right` and `left` according to the tooltip
      // position on the map.
      direction: "auto",
      // @option permanent: Boolean = false
      // Whether to open the tooltip permanently or only on mouseover.
      permanent: false,
      // @option sticky: Boolean = false
      // If true, the tooltip will follow the mouse instead of being fixed at the feature center.
      sticky: false,
      // @option opacity: Number = 0.9
      // Tooltip container opacity.
      opacity: 0.9
    },
    onAdd: function(map) {
      DivOverlay.prototype.onAdd.call(this, map);
      this.setOpacity(this.options.opacity);
      map.fire("tooltipopen", { tooltip: this });
      if (this._source) {
        this.addEventParent(this._source);
        this._source.fire("tooltipopen", { tooltip: this }, true);
      }
    },
    onRemove: function(map) {
      DivOverlay.prototype.onRemove.call(this, map);
      map.fire("tooltipclose", { tooltip: this });
      if (this._source) {
        this.removeEventParent(this._source);
        this._source.fire("tooltipclose", { tooltip: this }, true);
      }
    },
    getEvents: function() {
      var events2 = DivOverlay.prototype.getEvents.call(this);
      if (!this.options.permanent) {
        events2.preclick = this.close;
      }
      return events2;
    },
    _initLayout: function() {
      var prefix = "leaflet-tooltip", className = prefix + " " + (this.options.className || "") + " leaflet-zoom-" + (this._zoomAnimated ? "animated" : "hide");
      this._contentNode = this._container = create$1("div", className);
      this._container.setAttribute("role", "tooltip");
      this._container.setAttribute("id", "leaflet-tooltip-" + stamp(this));
    },
    _updateLayout: function() {
    },
    _adjustPan: function() {
    },
    _setPosition: function(pos) {
      var subX, subY, map = this._map, container = this._container, centerPoint = map.latLngToContainerPoint(map.getCenter()), tooltipPoint = map.layerPointToContainerPoint(pos), direction = this.options.direction, tooltipWidth = container.offsetWidth, tooltipHeight = container.offsetHeight, offset = toPoint(this.options.offset), anchor = this._getAnchor();
      if (direction === "top") {
        subX = tooltipWidth / 2;
        subY = tooltipHeight;
      } else if (direction === "bottom") {
        subX = tooltipWidth / 2;
        subY = 0;
      } else if (direction === "center") {
        subX = tooltipWidth / 2;
        subY = tooltipHeight / 2;
      } else if (direction === "right") {
        subX = 0;
        subY = tooltipHeight / 2;
      } else if (direction === "left") {
        subX = tooltipWidth;
        subY = tooltipHeight / 2;
      } else if (tooltipPoint.x < centerPoint.x) {
        direction = "right";
        subX = 0;
        subY = tooltipHeight / 2;
      } else {
        direction = "left";
        subX = tooltipWidth + (offset.x + anchor.x) * 2;
        subY = tooltipHeight / 2;
      }
      pos = pos.subtract(toPoint(subX, subY, true)).add(offset).add(anchor);
      removeClass(container, "leaflet-tooltip-right");
      removeClass(container, "leaflet-tooltip-left");
      removeClass(container, "leaflet-tooltip-top");
      removeClass(container, "leaflet-tooltip-bottom");
      addClass(container, "leaflet-tooltip-" + direction);
      setPosition(container, pos);
    },
    _updatePosition: function() {
      var pos = this._map.latLngToLayerPoint(this._latlng);
      this._setPosition(pos);
    },
    setOpacity: function(opacity) {
      this.options.opacity = opacity;
      if (this._container) {
        setOpacity(this._container, opacity);
      }
    },
    _animateZoom: function(e) {
      var pos = this._map._latLngToNewLayerPoint(this._latlng, e.zoom, e.center);
      this._setPosition(pos);
    },
    _getAnchor: function() {
      return toPoint(this._source && this._source._getTooltipAnchor && !this.options.sticky ? this._source._getTooltipAnchor() : [0, 0]);
    }
  });
  Map2.include({
    // @method openTooltip(tooltip: Tooltip): this
    // Opens the specified tooltip.
    // @alternative
    // @method openTooltip(content: String|HTMLElement, latlng: LatLng, options?: Tooltip options): this
    // Creates a tooltip with the specified content and options and open it.
    openTooltip: function(tooltip, latlng, options3) {
      this._initOverlay(Tooltip, tooltip, latlng, options3).openOn(this);
      return this;
    },
    // @method closeTooltip(tooltip: Tooltip): this
    // Closes the tooltip given as parameter.
    closeTooltip: function(tooltip) {
      tooltip.close();
      return this;
    }
  });
  Layer.include({
    // @method bindTooltip(content: String|HTMLElement|Function|Tooltip, options?: Tooltip options): this
    // Binds a tooltip to the layer with the passed `content` and sets up the
    // necessary event listeners. If a `Function` is passed it will receive
    // the layer as the first argument and should return a `String` or `HTMLElement`.
    bindTooltip: function(content, options3) {
      if (this._tooltip && this.isTooltipOpen()) {
        this.unbindTooltip();
      }
      this._tooltip = this._initOverlay(Tooltip, this._tooltip, content, options3);
      this._initTooltipInteractions();
      if (this._tooltip.options.permanent && this._map && this._map.hasLayer(this)) {
        this.openTooltip();
      }
      return this;
    },
    // @method unbindTooltip(): this
    // Removes the tooltip previously bound with `bindTooltip`.
    unbindTooltip: function() {
      if (this._tooltip) {
        this._initTooltipInteractions(true);
        this.closeTooltip();
        this._tooltip = null;
      }
      return this;
    },
    _initTooltipInteractions: function(remove2) {
      if (!remove2 && this._tooltipHandlersAdded) {
        return;
      }
      var onOff = remove2 ? "off" : "on", events2 = {
        remove: this.closeTooltip,
        move: this._moveTooltip
      };
      if (!this._tooltip.options.permanent) {
        events2.mouseover = this._openTooltip;
        events2.mouseout = this.closeTooltip;
        events2.click = this._openTooltip;
        if (this._map) {
          this._addFocusListeners();
        } else {
          events2.add = this._addFocusListeners;
        }
      } else {
        events2.add = this._openTooltip;
      }
      if (this._tooltip.options.sticky) {
        events2.mousemove = this._moveTooltip;
      }
      this[onOff](events2);
      this._tooltipHandlersAdded = !remove2;
    },
    // @method openTooltip(latlng?: LatLng): this
    // Opens the bound tooltip at the specified `latlng` or at the default tooltip anchor if no `latlng` is passed.
    openTooltip: function(latlng) {
      if (this._tooltip) {
        if (!(this instanceof FeatureGroup)) {
          this._tooltip._source = this;
        }
        if (this._tooltip._prepareOpen(latlng)) {
          this._tooltip.openOn(this._map);
          if (this.getElement) {
            this._setAriaDescribedByOnLayer(this);
          } else if (this.eachLayer) {
            this.eachLayer(this._setAriaDescribedByOnLayer, this);
          }
        }
      }
      return this;
    },
    // @method closeTooltip(): this
    // Closes the tooltip bound to this layer if it is open.
    closeTooltip: function() {
      if (this._tooltip) {
        return this._tooltip.close();
      }
    },
    // @method toggleTooltip(): this
    // Opens or closes the tooltip bound to this layer depending on its current state.
    toggleTooltip: function() {
      if (this._tooltip) {
        this._tooltip.toggle(this);
      }
      return this;
    },
    // @method isTooltipOpen(): boolean
    // Returns `true` if the tooltip bound to this layer is currently open.
    isTooltipOpen: function() {
      return this._tooltip.isOpen();
    },
    // @method setTooltipContent(content: String|HTMLElement|Tooltip): this
    // Sets the content of the tooltip bound to this layer.
    setTooltipContent: function(content) {
      if (this._tooltip) {
        this._tooltip.setContent(content);
      }
      return this;
    },
    // @method getTooltip(): Tooltip
    // Returns the tooltip bound to this layer.
    getTooltip: function() {
      return this._tooltip;
    },
    _addFocusListeners: function() {
      if (this.getElement) {
        this._addFocusListenersOnLayer(this);
      } else if (this.eachLayer) {
        this.eachLayer(this._addFocusListenersOnLayer, this);
      }
    },
    _addFocusListenersOnLayer: function(layer) {
      var el = typeof layer.getElement === "function" && layer.getElement();
      if (el) {
        on(el, "focus", function() {
          this._tooltip._source = layer;
          this.openTooltip();
        }, this);
        on(el, "blur", this.closeTooltip, this);
      }
    },
    _setAriaDescribedByOnLayer: function(layer) {
      var el = typeof layer.getElement === "function" && layer.getElement();
      if (el) {
        el.setAttribute("aria-describedby", this._tooltip._container.id);
      }
    },
    _openTooltip: function(e) {
      if (!this._tooltip || !this._map) {
        return;
      }
      if (this._map.dragging && this._map.dragging.moving() && !this._openOnceFlag) {
        this._openOnceFlag = true;
        var that = this;
        this._map.once("moveend", function() {
          that._openOnceFlag = false;
          that._openTooltip(e);
        });
        return;
      }
      this._tooltip._source = e.layer || e.target;
      this.openTooltip(this._tooltip.options.sticky ? e.latlng : void 0);
    },
    _moveTooltip: function(e) {
      var latlng = e.latlng, containerPoint, layerPoint;
      if (this._tooltip.options.sticky && e.originalEvent) {
        containerPoint = this._map.mouseEventToContainerPoint(e.originalEvent);
        layerPoint = this._map.containerPointToLayerPoint(containerPoint);
        latlng = this._map.layerPointToLatLng(layerPoint);
      }
      this._tooltip.setLatLng(latlng);
    }
  });
  var DivIcon = Icon.extend({
    options: {
      // @section
      // @aka DivIcon options
      iconSize: [12, 12],
      // also can be set through CSS
      // iconAnchor: (Point),
      // popupAnchor: (Point),
      // @option html: String|HTMLElement = ''
      // Custom HTML code to put inside the div element, empty by default. Alternatively,
      // an instance of `HTMLElement`.
      html: false,
      // @option bgPos: Point = [0, 0]
      // Optional relative position of the background, in pixels
      bgPos: null,
      className: "leaflet-div-icon"
    },
    createIcon: function(oldIcon) {
      var div = oldIcon && oldIcon.tagName === "DIV" ? oldIcon : document.createElement("div"), options3 = this.options;
      if (options3.html instanceof Element) {
        empty(div);
        div.appendChild(options3.html);
      } else {
        div.innerHTML = options3.html !== false ? options3.html : "";
      }
      if (options3.bgPos) {
        var bgPos = toPoint(options3.bgPos);
        div.style.backgroundPosition = -bgPos.x + "px " + -bgPos.y + "px";
      }
      this._setIconStyles(div, "icon");
      return div;
    },
    createShadow: function() {
      return null;
    }
  });
  function divIcon(options3) {
    return new DivIcon(options3);
  }
  Icon.Default = IconDefault;
  var GridLayer = Layer.extend({
    // @section
    // @aka GridLayer options
    options: {
      // @option tileSize: Number|Point = 256
      // Width and height of tiles in the grid. Use a number if width and height are equal, or `L.point(width, height)` otherwise.
      tileSize: 256,
      // @option opacity: Number = 1.0
      // Opacity of the tiles. Can be used in the `createTile()` function.
      opacity: 1,
      // @option updateWhenIdle: Boolean = (depends)
      // Load new tiles only when panning ends.
      // `true` by default on mobile browsers, in order to avoid too many requests and keep smooth navigation.
      // `false` otherwise in order to display new tiles _during_ panning, since it is easy to pan outside the
      // [`keepBuffer`](#gridlayer-keepbuffer) option in desktop browsers.
      updateWhenIdle: Browser.mobile,
      // @option updateWhenZooming: Boolean = true
      // By default, a smooth zoom animation (during a [touch zoom](#map-touchzoom) or a [`flyTo()`](#map-flyto)) will update grid layers every integer zoom level. Setting this option to `false` will update the grid layer only when the smooth animation ends.
      updateWhenZooming: true,
      // @option updateInterval: Number = 200
      // Tiles will not update more than once every `updateInterval` milliseconds when panning.
      updateInterval: 200,
      // @option zIndex: Number = 1
      // The explicit zIndex of the tile layer.
      zIndex: 1,
      // @option bounds: LatLngBounds = undefined
      // If set, tiles will only be loaded inside the set `LatLngBounds`.
      bounds: null,
      // @option minZoom: Number = 0
      // The minimum zoom level down to which this layer will be displayed (inclusive).
      minZoom: 0,
      // @option maxZoom: Number = undefined
      // The maximum zoom level up to which this layer will be displayed (inclusive).
      maxZoom: void 0,
      // @option maxNativeZoom: Number = undefined
      // Maximum zoom number the tile source has available. If it is specified,
      // the tiles on all zoom levels higher than `maxNativeZoom` will be loaded
      // from `maxNativeZoom` level and auto-scaled.
      maxNativeZoom: void 0,
      // @option minNativeZoom: Number = undefined
      // Minimum zoom number the tile source has available. If it is specified,
      // the tiles on all zoom levels lower than `minNativeZoom` will be loaded
      // from `minNativeZoom` level and auto-scaled.
      minNativeZoom: void 0,
      // @option noWrap: Boolean = false
      // Whether the layer is wrapped around the antimeridian. If `true`, the
      // GridLayer will only be displayed once at low zoom levels. Has no
      // effect when the [map CRS](#map-crs) doesn't wrap around. Can be used
      // in combination with [`bounds`](#gridlayer-bounds) to prevent requesting
      // tiles outside the CRS limits.
      noWrap: false,
      // @option pane: String = 'tilePane'
      // `Map pane` where the grid layer will be added.
      pane: "tilePane",
      // @option className: String = ''
      // A custom class name to assign to the tile layer. Empty by default.
      className: "",
      // @option keepBuffer: Number = 2
      // When panning the map, keep this many rows and columns of tiles before unloading them.
      keepBuffer: 2
    },
    initialize: function(options3) {
      setOptions(this, options3);
    },
    onAdd: function() {
      this._initContainer();
      this._levels = {};
      this._tiles = {};
      this._resetView();
    },
    beforeAdd: function(map) {
      map._addZoomLimit(this);
    },
    onRemove: function(map) {
      this._removeAllTiles();
      remove(this._container);
      map._removeZoomLimit(this);
      this._container = null;
      this._tileZoom = void 0;
    },
    // @method bringToFront: this
    // Brings the tile layer to the top of all tile layers.
    bringToFront: function() {
      if (this._map) {
        toFront(this._container);
        this._setAutoZIndex(Math.max);
      }
      return this;
    },
    // @method bringToBack: this
    // Brings the tile layer to the bottom of all tile layers.
    bringToBack: function() {
      if (this._map) {
        toBack(this._container);
        this._setAutoZIndex(Math.min);
      }
      return this;
    },
    // @method getContainer: HTMLElement
    // Returns the HTML element that contains the tiles for this layer.
    getContainer: function() {
      return this._container;
    },
    // @method setOpacity(opacity: Number): this
    // Changes the [opacity](#gridlayer-opacity) of the grid layer.
    setOpacity: function(opacity) {
      this.options.opacity = opacity;
      this._updateOpacity();
      return this;
    },
    // @method setZIndex(zIndex: Number): this
    // Changes the [zIndex](#gridlayer-zindex) of the grid layer.
    setZIndex: function(zIndex) {
      this.options.zIndex = zIndex;
      this._updateZIndex();
      return this;
    },
    // @method isLoading: Boolean
    // Returns `true` if any tile in the grid layer has not finished loading.
    isLoading: function() {
      return this._loading;
    },
    // @method redraw: this
    // Causes the layer to clear all the tiles and request them again.
    redraw: function() {
      if (this._map) {
        this._removeAllTiles();
        var tileZoom = this._clampZoom(this._map.getZoom());
        if (tileZoom !== this._tileZoom) {
          this._tileZoom = tileZoom;
          this._updateLevels();
        }
        this._update();
      }
      return this;
    },
    getEvents: function() {
      var events2 = {
        viewprereset: this._invalidateAll,
        viewreset: this._resetView,
        zoom: this._resetView,
        moveend: this._onMoveEnd
      };
      if (!this.options.updateWhenIdle) {
        if (!this._onMove) {
          this._onMove = throttle(this._onMoveEnd, this.options.updateInterval, this);
        }
        events2.move = this._onMove;
      }
      if (this._zoomAnimated) {
        events2.zoomanim = this._animateZoom;
      }
      return events2;
    },
    // @section Extension methods
    // Layers extending `GridLayer` shall reimplement the following method.
    // @method createTile(coords: Object, done?: Function): HTMLElement
    // Called only internally, must be overridden by classes extending `GridLayer`.
    // Returns the `HTMLElement` corresponding to the given `coords`. If the `done` callback
    // is specified, it must be called when the tile has finished loading and drawing.
    createTile: function() {
      return document.createElement("div");
    },
    // @section
    // @method getTileSize: Point
    // Normalizes the [tileSize option](#gridlayer-tilesize) into a point. Used by the `createTile()` method.
    getTileSize: function() {
      var s = this.options.tileSize;
      return s instanceof Point ? s : new Point(s, s);
    },
    _updateZIndex: function() {
      if (this._container && this.options.zIndex !== void 0 && this.options.zIndex !== null) {
        this._container.style.zIndex = this.options.zIndex;
      }
    },
    _setAutoZIndex: function(compare) {
      var layers2 = this.getPane().children, edgeZIndex = -compare(-Infinity, Infinity);
      for (var i = 0, len = layers2.length, zIndex; i < len; i++) {
        zIndex = layers2[i].style.zIndex;
        if (layers2[i] !== this._container && zIndex) {
          edgeZIndex = compare(edgeZIndex, +zIndex);
        }
      }
      if (isFinite(edgeZIndex)) {
        this.options.zIndex = edgeZIndex + compare(-1, 1);
        this._updateZIndex();
      }
    },
    _updateOpacity: function() {
      if (!this._map) {
        return;
      }
      if (Browser.ielt9) {
        return;
      }
      setOpacity(this._container, this.options.opacity);
      var now = +/* @__PURE__ */ new Date(), nextFrame = false, willPrune = false;
      for (var key in this._tiles) {
        var tile = this._tiles[key];
        if (!tile.current || !tile.loaded) {
          continue;
        }
        var fade = Math.min(1, (now - tile.loaded) / 200);
        setOpacity(tile.el, fade);
        if (fade < 1) {
          nextFrame = true;
        } else {
          if (tile.active) {
            willPrune = true;
          } else {
            this._onOpaqueTile(tile);
          }
          tile.active = true;
        }
      }
      if (willPrune && !this._noPrune) {
        this._pruneTiles();
      }
      if (nextFrame) {
        cancelAnimFrame(this._fadeFrame);
        this._fadeFrame = requestAnimFrame(this._updateOpacity, this);
      }
    },
    _onOpaqueTile: falseFn,
    _initContainer: function() {
      if (this._container) {
        return;
      }
      this._container = create$1("div", "leaflet-layer " + (this.options.className || ""));
      this._updateZIndex();
      if (this.options.opacity < 1) {
        this._updateOpacity();
      }
      this.getPane().appendChild(this._container);
    },
    _updateLevels: function() {
      var zoom2 = this._tileZoom, maxZoom = this.options.maxZoom;
      if (zoom2 === void 0) {
        return void 0;
      }
      for (var z in this._levels) {
        z = Number(z);
        if (this._levels[z].el.children.length || z === zoom2) {
          this._levels[z].el.style.zIndex = maxZoom - Math.abs(zoom2 - z);
          this._onUpdateLevel(z);
        } else {
          remove(this._levels[z].el);
          this._removeTilesAtZoom(z);
          this._onRemoveLevel(z);
          delete this._levels[z];
        }
      }
      var level = this._levels[zoom2], map = this._map;
      if (!level) {
        level = this._levels[zoom2] = {};
        level.el = create$1("div", "leaflet-tile-container leaflet-zoom-animated", this._container);
        level.el.style.zIndex = maxZoom;
        level.origin = map.project(map.unproject(map.getPixelOrigin()), zoom2).round();
        level.zoom = zoom2;
        this._setZoomTransform(level, map.getCenter(), map.getZoom());
        falseFn(level.el.offsetWidth);
        this._onCreateLevel(level);
      }
      this._level = level;
      return level;
    },
    _onUpdateLevel: falseFn,
    _onRemoveLevel: falseFn,
    _onCreateLevel: falseFn,
    _pruneTiles: function() {
      if (!this._map) {
        return;
      }
      var key, tile;
      var zoom2 = this._map.getZoom();
      if (zoom2 > this.options.maxZoom || zoom2 < this.options.minZoom) {
        this._removeAllTiles();
        return;
      }
      for (key in this._tiles) {
        tile = this._tiles[key];
        tile.retain = tile.current;
      }
      for (key in this._tiles) {
        tile = this._tiles[key];
        if (tile.current && !tile.active) {
          var coords = tile.coords;
          if (!this._retainParent(coords.x, coords.y, coords.z, coords.z - 5)) {
            this._retainChildren(coords.x, coords.y, coords.z, coords.z + 2);
          }
        }
      }
      for (key in this._tiles) {
        if (!this._tiles[key].retain) {
          this._removeTile(key);
        }
      }
    },
    _removeTilesAtZoom: function(zoom2) {
      for (var key in this._tiles) {
        if (this._tiles[key].coords.z !== zoom2) {
          continue;
        }
        this._removeTile(key);
      }
    },
    _removeAllTiles: function() {
      for (var key in this._tiles) {
        this._removeTile(key);
      }
    },
    _invalidateAll: function() {
      for (var z in this._levels) {
        remove(this._levels[z].el);
        this._onRemoveLevel(Number(z));
        delete this._levels[z];
      }
      this._removeAllTiles();
      this._tileZoom = void 0;
    },
    _retainParent: function(x, y, z, minZoom) {
      var x2 = Math.floor(x / 2), y2 = Math.floor(y / 2), z2 = z - 1, coords2 = new Point(+x2, +y2);
      coords2.z = +z2;
      var key = this._tileCoordsToKey(coords2), tile = this._tiles[key];
      if (tile && tile.active) {
        tile.retain = true;
        return true;
      } else if (tile && tile.loaded) {
        tile.retain = true;
      }
      if (z2 > minZoom) {
        return this._retainParent(x2, y2, z2, minZoom);
      }
      return false;
    },
    _retainChildren: function(x, y, z, maxZoom) {
      for (var i = 2 * x; i < 2 * x + 2; i++) {
        for (var j = 2 * y; j < 2 * y + 2; j++) {
          var coords = new Point(i, j);
          coords.z = z + 1;
          var key = this._tileCoordsToKey(coords), tile = this._tiles[key];
          if (tile && tile.active) {
            tile.retain = true;
            continue;
          } else if (tile && tile.loaded) {
            tile.retain = true;
          }
          if (z + 1 < maxZoom) {
            this._retainChildren(i, j, z + 1, maxZoom);
          }
        }
      }
    },
    _resetView: function(e) {
      var animating = e && (e.pinch || e.flyTo);
      this._setView(this._map.getCenter(), this._map.getZoom(), animating, animating);
    },
    _animateZoom: function(e) {
      this._setView(e.center, e.zoom, true, e.noUpdate);
    },
    _clampZoom: function(zoom2) {
      var options3 = this.options;
      if (void 0 !== options3.minNativeZoom && zoom2 < options3.minNativeZoom) {
        return options3.minNativeZoom;
      }
      if (void 0 !== options3.maxNativeZoom && options3.maxNativeZoom < zoom2) {
        return options3.maxNativeZoom;
      }
      return zoom2;
    },
    _setView: function(center, zoom2, noPrune, noUpdate) {
      var tileZoom = Math.round(zoom2);
      if (this.options.maxZoom !== void 0 && tileZoom > this.options.maxZoom || this.options.minZoom !== void 0 && tileZoom < this.options.minZoom) {
        tileZoom = void 0;
      } else {
        tileZoom = this._clampZoom(tileZoom);
      }
      var tileZoomChanged = this.options.updateWhenZooming && tileZoom !== this._tileZoom;
      if (!noUpdate || tileZoomChanged) {
        this._tileZoom = tileZoom;
        if (this._abortLoading) {
          this._abortLoading();
        }
        this._updateLevels();
        this._resetGrid();
        if (tileZoom !== void 0) {
          this._update(center);
        }
        if (!noPrune) {
          this._pruneTiles();
        }
        this._noPrune = !!noPrune;
      }
      this._setZoomTransforms(center, zoom2);
    },
    _setZoomTransforms: function(center, zoom2) {
      for (var i in this._levels) {
        this._setZoomTransform(this._levels[i], center, zoom2);
      }
    },
    _setZoomTransform: function(level, center, zoom2) {
      var scale2 = this._map.getZoomScale(zoom2, level.zoom), translate = level.origin.multiplyBy(scale2).subtract(this._map._getNewPixelOrigin(center, zoom2)).round();
      if (Browser.any3d) {
        setTransform(level.el, translate, scale2);
      } else {
        setPosition(level.el, translate);
      }
    },
    _resetGrid: function() {
      var map = this._map, crs = map.options.crs, tileSize = this._tileSize = this.getTileSize(), tileZoom = this._tileZoom;
      var bounds = this._map.getPixelWorldBounds(this._tileZoom);
      if (bounds) {
        this._globalTileRange = this._pxBoundsToTileRange(bounds);
      }
      this._wrapX = crs.wrapLng && !this.options.noWrap && [
        Math.floor(map.project([0, crs.wrapLng[0]], tileZoom).x / tileSize.x),
        Math.ceil(map.project([0, crs.wrapLng[1]], tileZoom).x / tileSize.y)
      ];
      this._wrapY = crs.wrapLat && !this.options.noWrap && [
        Math.floor(map.project([crs.wrapLat[0], 0], tileZoom).y / tileSize.x),
        Math.ceil(map.project([crs.wrapLat[1], 0], tileZoom).y / tileSize.y)
      ];
    },
    _onMoveEnd: function() {
      if (!this._map || this._map._animatingZoom) {
        return;
      }
      this._update();
    },
    _getTiledPixelBounds: function(center) {
      var map = this._map, mapZoom = map._animatingZoom ? Math.max(map._animateToZoom, map.getZoom()) : map.getZoom(), scale2 = map.getZoomScale(mapZoom, this._tileZoom), pixelCenter = map.project(center, this._tileZoom).floor(), halfSize = map.getSize().divideBy(scale2 * 2);
      return new Bounds(pixelCenter.subtract(halfSize), pixelCenter.add(halfSize));
    },
    // Private method to load tiles in the grid's active zoom level according to map bounds
    _update: function(center) {
      var map = this._map;
      if (!map) {
        return;
      }
      var zoom2 = this._clampZoom(map.getZoom());
      if (center === void 0) {
        center = map.getCenter();
      }
      if (this._tileZoom === void 0) {
        return;
      }
      var pixelBounds = this._getTiledPixelBounds(center), tileRange = this._pxBoundsToTileRange(pixelBounds), tileCenter = tileRange.getCenter(), queue = [], margin = this.options.keepBuffer, noPruneRange = new Bounds(
        tileRange.getBottomLeft().subtract([margin, -margin]),
        tileRange.getTopRight().add([margin, -margin])
      );
      if (!(isFinite(tileRange.min.x) && isFinite(tileRange.min.y) && isFinite(tileRange.max.x) && isFinite(tileRange.max.y))) {
        throw new Error("Attempted to load an infinite number of tiles");
      }
      for (var key in this._tiles) {
        var c = this._tiles[key].coords;
        if (c.z !== this._tileZoom || !noPruneRange.contains(new Point(c.x, c.y))) {
          this._tiles[key].current = false;
        }
      }
      if (Math.abs(zoom2 - this._tileZoom) > 1) {
        this._setView(center, zoom2);
        return;
      }
      for (var j = tileRange.min.y; j <= tileRange.max.y; j++) {
        for (var i = tileRange.min.x; i <= tileRange.max.x; i++) {
          var coords = new Point(i, j);
          coords.z = this._tileZoom;
          if (!this._isValidTile(coords)) {
            continue;
          }
          var tile = this._tiles[this._tileCoordsToKey(coords)];
          if (tile) {
            tile.current = true;
          } else {
            queue.push(coords);
          }
        }
      }
      queue.sort(function(a, b) {
        return a.distanceTo(tileCenter) - b.distanceTo(tileCenter);
      });
      if (queue.length !== 0) {
        if (!this._loading) {
          this._loading = true;
          this.fire("loading");
        }
        var fragment = document.createDocumentFragment();
        for (i = 0; i < queue.length; i++) {
          this._addTile(queue[i], fragment);
        }
        this._level.el.appendChild(fragment);
      }
    },
    _isValidTile: function(coords) {
      var crs = this._map.options.crs;
      if (!crs.infinite) {
        var bounds = this._globalTileRange;
        if (!crs.wrapLng && (coords.x < bounds.min.x || coords.x > bounds.max.x) || !crs.wrapLat && (coords.y < bounds.min.y || coords.y > bounds.max.y)) {
          return false;
        }
      }
      if (!this.options.bounds) {
        return true;
      }
      var tileBounds = this._tileCoordsToBounds(coords);
      return toLatLngBounds(this.options.bounds).overlaps(tileBounds);
    },
    _keyToBounds: function(key) {
      return this._tileCoordsToBounds(this._keyToTileCoords(key));
    },
    _tileCoordsToNwSe: function(coords) {
      var map = this._map, tileSize = this.getTileSize(), nwPoint = coords.scaleBy(tileSize), sePoint = nwPoint.add(tileSize), nw = map.unproject(nwPoint, coords.z), se = map.unproject(sePoint, coords.z);
      return [nw, se];
    },
    // converts tile coordinates to its geographical bounds
    _tileCoordsToBounds: function(coords) {
      var bp = this._tileCoordsToNwSe(coords), bounds = new LatLngBounds(bp[0], bp[1]);
      if (!this.options.noWrap) {
        bounds = this._map.wrapLatLngBounds(bounds);
      }
      return bounds;
    },
    // converts tile coordinates to key for the tile cache
    _tileCoordsToKey: function(coords) {
      return coords.x + ":" + coords.y + ":" + coords.z;
    },
    // converts tile cache key to coordinates
    _keyToTileCoords: function(key) {
      var k = key.split(":"), coords = new Point(+k[0], +k[1]);
      coords.z = +k[2];
      return coords;
    },
    _removeTile: function(key) {
      var tile = this._tiles[key];
      if (!tile) {
        return;
      }
      remove(tile.el);
      delete this._tiles[key];
      this.fire("tileunload", {
        tile: tile.el,
        coords: this._keyToTileCoords(key)
      });
    },
    _initTile: function(tile) {
      addClass(tile, "leaflet-tile");
      var tileSize = this.getTileSize();
      tile.style.width = tileSize.x + "px";
      tile.style.height = tileSize.y + "px";
      tile.onselectstart = falseFn;
      tile.onmousemove = falseFn;
      if (Browser.ielt9 && this.options.opacity < 1) {
        setOpacity(tile, this.options.opacity);
      }
    },
    _addTile: function(coords, container) {
      var tilePos = this._getTilePos(coords), key = this._tileCoordsToKey(coords);
      var tile = this.createTile(this._wrapCoords(coords), bind(this._tileReady, this, coords));
      this._initTile(tile);
      if (this.createTile.length < 2) {
        requestAnimFrame(bind(this._tileReady, this, coords, null, tile));
      }
      setPosition(tile, tilePos);
      this._tiles[key] = {
        el: tile,
        coords,
        current: true
      };
      container.appendChild(tile);
      this.fire("tileloadstart", {
        tile,
        coords
      });
    },
    _tileReady: function(coords, err, tile) {
      if (err) {
        this.fire("tileerror", {
          error: err,
          tile,
          coords
        });
      }
      var key = this._tileCoordsToKey(coords);
      tile = this._tiles[key];
      if (!tile) {
        return;
      }
      tile.loaded = +/* @__PURE__ */ new Date();
      if (this._map._fadeAnimated) {
        setOpacity(tile.el, 0);
        cancelAnimFrame(this._fadeFrame);
        this._fadeFrame = requestAnimFrame(this._updateOpacity, this);
      } else {
        tile.active = true;
        this._pruneTiles();
      }
      if (!err) {
        addClass(tile.el, "leaflet-tile-loaded");
        this.fire("tileload", {
          tile: tile.el,
          coords
        });
      }
      if (this._noTilesToLoad()) {
        this._loading = false;
        this.fire("load");
        if (Browser.ielt9 || !this._map._fadeAnimated) {
          requestAnimFrame(this._pruneTiles, this);
        } else {
          setTimeout(bind(this._pruneTiles, this), 250);
        }
      }
    },
    _getTilePos: function(coords) {
      return coords.scaleBy(this.getTileSize()).subtract(this._level.origin);
    },
    _wrapCoords: function(coords) {
      var newCoords = new Point(
        this._wrapX ? wrapNum(coords.x, this._wrapX) : coords.x,
        this._wrapY ? wrapNum(coords.y, this._wrapY) : coords.y
      );
      newCoords.z = coords.z;
      return newCoords;
    },
    _pxBoundsToTileRange: function(bounds) {
      var tileSize = this.getTileSize();
      return new Bounds(
        bounds.min.unscaleBy(tileSize).floor(),
        bounds.max.unscaleBy(tileSize).ceil().subtract([1, 1])
      );
    },
    _noTilesToLoad: function() {
      for (var key in this._tiles) {
        if (!this._tiles[key].loaded) {
          return false;
        }
      }
      return true;
    }
  });
  var TileLayer = GridLayer.extend({
    // @section
    // @aka TileLayer options
    options: {
      // @option minZoom: Number = 0
      // The minimum zoom level down to which this layer will be displayed (inclusive).
      minZoom: 0,
      // @option maxZoom: Number = 18
      // The maximum zoom level up to which this layer will be displayed (inclusive).
      maxZoom: 18,
      // @option subdomains: String|String[] = 'abc'
      // Subdomains of the tile service. Can be passed in the form of one string (where each letter is a subdomain name) or an array of strings.
      subdomains: "abc",
      // @option errorTileUrl: String = ''
      // URL to the tile image to show in place of the tile that failed to load.
      errorTileUrl: "",
      // @option zoomOffset: Number = 0
      // The zoom number used in tile URLs will be offset with this value.
      zoomOffset: 0,
      // @option tms: Boolean = false
      // If `true`, inverses Y axis numbering for tiles (turn this on for [TMS](https://en.wikipedia.org/wiki/Tile_Map_Service) services).
      tms: false,
      // @option zoomReverse: Boolean = false
      // If set to true, the zoom number used in tile URLs will be reversed (`maxZoom - zoom` instead of `zoom`)
      zoomReverse: false,
      // @option detectRetina: Boolean = false
      // If `true` and user is on a retina display, it will request four tiles of half the specified size and a bigger zoom level in place of one to utilize the high resolution.
      detectRetina: false,
      // @option crossOrigin: Boolean|String = false
      // Whether the crossOrigin attribute will be added to the tiles.
      // If a String is provided, all tiles will have their crossOrigin attribute set to the String provided. This is needed if you want to access tile pixel data.
      // Refer to [CORS Settings](https://developer.mozilla.org/en-US/docs/Web/HTML/CORS_settings_attributes) for valid String values.
      crossOrigin: false,
      // @option referrerPolicy: Boolean|String = false
      // Whether the referrerPolicy attribute will be added to the tiles.
      // If a String is provided, all tiles will have their referrerPolicy attribute set to the String provided.
      // This may be needed if your map's rendering context has a strict default but your tile provider expects a valid referrer
      // (e.g. to validate an API token).
      // Refer to [HTMLImageElement.referrerPolicy](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/referrerPolicy) for valid String values.
      referrerPolicy: false
    },
    initialize: function(url, options3) {
      this._url = url;
      options3 = setOptions(this, options3);
      if (options3.detectRetina && Browser.retina && options3.maxZoom > 0) {
        options3.tileSize = Math.floor(options3.tileSize / 2);
        if (!options3.zoomReverse) {
          options3.zoomOffset++;
          options3.maxZoom = Math.max(options3.minZoom, options3.maxZoom - 1);
        } else {
          options3.zoomOffset--;
          options3.minZoom = Math.min(options3.maxZoom, options3.minZoom + 1);
        }
        options3.minZoom = Math.max(0, options3.minZoom);
      } else if (!options3.zoomReverse) {
        options3.maxZoom = Math.max(options3.minZoom, options3.maxZoom);
      } else {
        options3.minZoom = Math.min(options3.maxZoom, options3.minZoom);
      }
      if (typeof options3.subdomains === "string") {
        options3.subdomains = options3.subdomains.split("");
      }
      this.on("tileunload", this._onTileRemove);
    },
    // @method setUrl(url: String, noRedraw?: Boolean): this
    // Updates the layer's URL template and redraws it (unless `noRedraw` is set to `true`).
    // If the URL does not change, the layer will not be redrawn unless
    // the noRedraw parameter is set to false.
    setUrl: function(url, noRedraw) {
      if (this._url === url && noRedraw === void 0) {
        noRedraw = true;
      }
      this._url = url;
      if (!noRedraw) {
        this.redraw();
      }
      return this;
    },
    // @method createTile(coords: Object, done?: Function): HTMLElement
    // Called only internally, overrides GridLayer's [`createTile()`](#gridlayer-createtile)
    // to return an `<img>` HTML element with the appropriate image URL given `coords`. The `done`
    // callback is called when the tile has been loaded.
    createTile: function(coords, done2) {
      var tile = document.createElement("img");
      on(tile, "load", bind(this._tileOnLoad, this, done2, tile));
      on(tile, "error", bind(this._tileOnError, this, done2, tile));
      if (this.options.crossOrigin || this.options.crossOrigin === "") {
        tile.crossOrigin = this.options.crossOrigin === true ? "" : this.options.crossOrigin;
      }
      if (typeof this.options.referrerPolicy === "string") {
        tile.referrerPolicy = this.options.referrerPolicy;
      }
      tile.alt = "";
      tile.src = this.getTileUrl(coords);
      return tile;
    },
    // @section Extension methods
    // @uninheritable
    // Layers extending `TileLayer` might reimplement the following method.
    // @method getTileUrl(coords: Object): String
    // Called only internally, returns the URL for a tile given its coordinates.
    // Classes extending `TileLayer` can override this function to provide custom tile URL naming schemes.
    getTileUrl: function(coords) {
      var data = {
        r: Browser.retina ? "@2x" : "",
        s: this._getSubdomain(coords),
        x: coords.x,
        y: coords.y,
        z: this._getZoomForUrl()
      };
      if (this._map && !this._map.options.crs.infinite) {
        var invertedY = this._globalTileRange.max.y - coords.y;
        if (this.options.tms) {
          data["y"] = invertedY;
        }
        data["-y"] = invertedY;
      }
      return template(this._url, extend(data, this.options));
    },
    _tileOnLoad: function(done2, tile) {
      if (Browser.ielt9) {
        setTimeout(bind(done2, this, null, tile), 0);
      } else {
        done2(null, tile);
      }
    },
    _tileOnError: function(done2, tile, e) {
      var errorUrl = this.options.errorTileUrl;
      if (errorUrl && tile.getAttribute("src") !== errorUrl) {
        tile.src = errorUrl;
      }
      done2(e, tile);
    },
    _onTileRemove: function(e) {
      e.tile.onload = null;
    },
    _getZoomForUrl: function() {
      var zoom2 = this._tileZoom, maxZoom = this.options.maxZoom, zoomReverse = this.options.zoomReverse, zoomOffset = this.options.zoomOffset;
      if (zoomReverse) {
        zoom2 = maxZoom - zoom2;
      }
      return zoom2 + zoomOffset;
    },
    _getSubdomain: function(tilePoint) {
      var index = Math.abs(tilePoint.x + tilePoint.y) % this.options.subdomains.length;
      return this.options.subdomains[index];
    },
    // stops loading all tiles in the background layer
    _abortLoading: function() {
      var i, tile;
      for (i in this._tiles) {
        if (this._tiles[i].coords.z !== this._tileZoom) {
          tile = this._tiles[i].el;
          tile.onload = falseFn;
          tile.onerror = falseFn;
          if (!tile.complete) {
            tile.src = emptyImageUrl;
            var coords = this._tiles[i].coords;
            remove(tile);
            delete this._tiles[i];
            this.fire("tileabort", {
              tile,
              coords
            });
          }
        }
      }
    },
    _removeTile: function(key) {
      var tile = this._tiles[key];
      if (!tile) {
        return;
      }
      tile.el.setAttribute("src", emptyImageUrl);
      return GridLayer.prototype._removeTile.call(this, key);
    },
    _tileReady: function(coords, err, tile) {
      if (!this._map || tile && tile.getAttribute("src") === emptyImageUrl) {
        return;
      }
      return GridLayer.prototype._tileReady.call(this, coords, err, tile);
    }
  });
  function tileLayer(url, options3) {
    return new TileLayer(url, options3);
  }
  var TileLayerWMS = TileLayer.extend({
    // @section
    // @aka TileLayer.WMS options
    // If any custom options not documented here are used, they will be sent to the
    // WMS server as extra parameters in each request URL. This can be useful for
    // [non-standard vendor WMS parameters](https://docs.geoserver.org/stable/en/user/services/wms/vendor.html).
    defaultWmsParams: {
      service: "WMS",
      request: "GetMap",
      // @option layers: String = ''
      // **(required)** Comma-separated list of WMS layers to show.
      layers: "",
      // @option styles: String = ''
      // Comma-separated list of WMS styles.
      styles: "",
      // @option format: String = 'image/jpeg'
      // WMS image format (use `'image/png'` for layers with transparency).
      format: "image/jpeg",
      // @option transparent: Boolean = false
      // If `true`, the WMS service will return images with transparency.
      transparent: false,
      // @option version: String = '1.1.1'
      // Version of the WMS service to use
      version: "1.1.1"
    },
    options: {
      // @option crs: CRS = null
      // Coordinate Reference System to use for the WMS requests, defaults to
      // map CRS. Don't change this if you're not sure what it means.
      crs: null,
      // @option uppercase: Boolean = false
      // If `true`, WMS request parameter keys will be uppercase.
      uppercase: false
    },
    initialize: function(url, options3) {
      this._url = url;
      var wmsParams = extend({}, this.defaultWmsParams);
      for (var i in options3) {
        if (!(i in this.options)) {
          wmsParams[i] = options3[i];
        }
      }
      options3 = setOptions(this, options3);
      var realRetina = options3.detectRetina && Browser.retina ? 2 : 1;
      var tileSize = this.getTileSize();
      wmsParams.width = tileSize.x * realRetina;
      wmsParams.height = tileSize.y * realRetina;
      this.wmsParams = wmsParams;
    },
    onAdd: function(map) {
      this._crs = this.options.crs || map.options.crs;
      this._wmsVersion = parseFloat(this.wmsParams.version);
      var projectionKey = this._wmsVersion >= 1.3 ? "crs" : "srs";
      this.wmsParams[projectionKey] = this._crs.code;
      TileLayer.prototype.onAdd.call(this, map);
    },
    getTileUrl: function(coords) {
      var tileBounds = this._tileCoordsToNwSe(coords), crs = this._crs, bounds = toBounds(crs.project(tileBounds[0]), crs.project(tileBounds[1])), min = bounds.min, max = bounds.max, bbox = (this._wmsVersion >= 1.3 && this._crs === EPSG4326 ? [min.y, min.x, max.y, max.x] : [min.x, min.y, max.x, max.y]).join(","), url = TileLayer.prototype.getTileUrl.call(this, coords);
      return url + getParamString(this.wmsParams, url, this.options.uppercase) + (this.options.uppercase ? "&BBOX=" : "&bbox=") + bbox;
    },
    // @method setParams(params: Object, noRedraw?: Boolean): this
    // Merges an object with the new parameters and re-requests tiles on the current screen (unless `noRedraw` was set to true).
    setParams: function(params, noRedraw) {
      extend(this.wmsParams, params);
      if (!noRedraw) {
        this.redraw();
      }
      return this;
    }
  });
  function tileLayerWMS(url, options3) {
    return new TileLayerWMS(url, options3);
  }
  TileLayer.WMS = TileLayerWMS;
  tileLayer.wms = tileLayerWMS;
  var Renderer = Layer.extend({
    // @section
    // @aka Renderer options
    options: {
      // @option padding: Number = 0.1
      // How much to extend the clip area around the map view (relative to its size)
      // e.g. 0.1 would be 10% of map view in each direction
      padding: 0.1
    },
    initialize: function(options3) {
      setOptions(this, options3);
      stamp(this);
      this._layers = this._layers || {};
    },
    onAdd: function() {
      if (!this._container) {
        this._initContainer();
        addClass(this._container, "leaflet-zoom-animated");
      }
      this.getPane().appendChild(this._container);
      this._update();
      this.on("update", this._updatePaths, this);
    },
    onRemove: function() {
      this.off("update", this._updatePaths, this);
      this._destroyContainer();
    },
    getEvents: function() {
      var events2 = {
        viewreset: this._reset,
        zoom: this._onZoom,
        moveend: this._update,
        zoomend: this._onZoomEnd
      };
      if (this._zoomAnimated) {
        events2.zoomanim = this._onAnimZoom;
      }
      return events2;
    },
    _onAnimZoom: function(ev) {
      this._updateTransform(ev.center, ev.zoom);
    },
    _onZoom: function() {
      this._updateTransform(this._map.getCenter(), this._map.getZoom());
    },
    _updateTransform: function(center, zoom2) {
      var scale2 = this._map.getZoomScale(zoom2, this._zoom), viewHalf = this._map.getSize().multiplyBy(0.5 + this.options.padding), currentCenterPoint = this._map.project(this._center, zoom2), topLeftOffset = viewHalf.multiplyBy(-scale2).add(currentCenterPoint).subtract(this._map._getNewPixelOrigin(center, zoom2));
      if (Browser.any3d) {
        setTransform(this._container, topLeftOffset, scale2);
      } else {
        setPosition(this._container, topLeftOffset);
      }
    },
    _reset: function() {
      this._update();
      this._updateTransform(this._center, this._zoom);
      for (var id in this._layers) {
        this._layers[id]._reset();
      }
    },
    _onZoomEnd: function() {
      for (var id in this._layers) {
        this._layers[id]._project();
      }
    },
    _updatePaths: function() {
      for (var id in this._layers) {
        this._layers[id]._update();
      }
    },
    _update: function() {
      var p = this.options.padding, size = this._map.getSize(), min = this._map.containerPointToLayerPoint(size.multiplyBy(-p)).round();
      this._bounds = new Bounds(min, min.add(size.multiplyBy(1 + p * 2)).round());
      this._center = this._map.getCenter();
      this._zoom = this._map.getZoom();
    }
  });
  var Canvas = Renderer.extend({
    // @section
    // @aka Canvas options
    options: {
      // @option tolerance: Number = 0
      // How much to extend the click tolerance around a path/object on the map.
      tolerance: 0
    },
    getEvents: function() {
      var events2 = Renderer.prototype.getEvents.call(this);
      events2.viewprereset = this._onViewPreReset;
      return events2;
    },
    _onViewPreReset: function() {
      this._postponeUpdatePaths = true;
    },
    onAdd: function() {
      Renderer.prototype.onAdd.call(this);
      this._draw();
    },
    _initContainer: function() {
      var container = this._container = document.createElement("canvas");
      on(container, "mousemove", this._onMouseMove, this);
      on(container, "click dblclick mousedown mouseup contextmenu", this._onClick, this);
      on(container, "mouseout", this._handleMouseOut, this);
      container["_leaflet_disable_events"] = true;
      this._ctx = container.getContext("2d");
    },
    _destroyContainer: function() {
      cancelAnimFrame(this._redrawRequest);
      delete this._ctx;
      remove(this._container);
      off(this._container);
      delete this._container;
    },
    _updatePaths: function() {
      if (this._postponeUpdatePaths) {
        return;
      }
      var layer;
      this._redrawBounds = null;
      for (var id in this._layers) {
        layer = this._layers[id];
        layer._update();
      }
      this._redraw();
    },
    _update: function() {
      if (this._map._animatingZoom && this._bounds) {
        return;
      }
      Renderer.prototype._update.call(this);
      var b = this._bounds, container = this._container, size = b.getSize(), m = Browser.retina ? 2 : 1;
      setPosition(container, b.min);
      container.width = m * size.x;
      container.height = m * size.y;
      container.style.width = size.x + "px";
      container.style.height = size.y + "px";
      if (Browser.retina) {
        this._ctx.scale(2, 2);
      }
      this._ctx.translate(-b.min.x, -b.min.y);
      this.fire("update");
    },
    _reset: function() {
      Renderer.prototype._reset.call(this);
      if (this._postponeUpdatePaths) {
        this._postponeUpdatePaths = false;
        this._updatePaths();
      }
    },
    _initPath: function(layer) {
      this._updateDashArray(layer);
      this._layers[stamp(layer)] = layer;
      var order = layer._order = {
        layer,
        prev: this._drawLast,
        next: null
      };
      if (this._drawLast) {
        this._drawLast.next = order;
      }
      this._drawLast = order;
      this._drawFirst = this._drawFirst || this._drawLast;
    },
    _addPath: function(layer) {
      this._requestRedraw(layer);
    },
    _removePath: function(layer) {
      var order = layer._order;
      var next = order.next;
      var prev = order.prev;
      if (next) {
        next.prev = prev;
      } else {
        this._drawLast = prev;
      }
      if (prev) {
        prev.next = next;
      } else {
        this._drawFirst = next;
      }
      delete layer._order;
      delete this._layers[stamp(layer)];
      this._requestRedraw(layer);
    },
    _updatePath: function(layer) {
      this._extendRedrawBounds(layer);
      layer._project();
      layer._update();
      this._requestRedraw(layer);
    },
    _updateStyle: function(layer) {
      this._updateDashArray(layer);
      this._requestRedraw(layer);
    },
    _updateDashArray: function(layer) {
      if (typeof layer.options.dashArray === "string") {
        var parts = layer.options.dashArray.split(/[, ]+/), dashArray = [], dashValue, i;
        for (i = 0; i < parts.length; i++) {
          dashValue = Number(parts[i]);
          if (isNaN(dashValue)) {
            return;
          }
          dashArray.push(dashValue);
        }
        layer.options._dashArray = dashArray;
      } else {
        layer.options._dashArray = layer.options.dashArray;
      }
    },
    _requestRedraw: function(layer) {
      if (!this._map) {
        return;
      }
      this._extendRedrawBounds(layer);
      this._redrawRequest = this._redrawRequest || requestAnimFrame(this._redraw, this);
    },
    _extendRedrawBounds: function(layer) {
      if (layer._pxBounds) {
        var padding = (layer.options.weight || 0) + 1;
        this._redrawBounds = this._redrawBounds || new Bounds();
        this._redrawBounds.extend(layer._pxBounds.min.subtract([padding, padding]));
        this._redrawBounds.extend(layer._pxBounds.max.add([padding, padding]));
      }
    },
    _redraw: function() {
      this._redrawRequest = null;
      if (this._redrawBounds) {
        this._redrawBounds.min._floor();
        this._redrawBounds.max._ceil();
      }
      this._clear();
      this._draw();
      this._redrawBounds = null;
    },
    _clear: function() {
      var bounds = this._redrawBounds;
      if (bounds) {
        var size = bounds.getSize();
        this._ctx.clearRect(bounds.min.x, bounds.min.y, size.x, size.y);
      } else {
        this._ctx.save();
        this._ctx.setTransform(1, 0, 0, 1, 0, 0);
        this._ctx.clearRect(0, 0, this._container.width, this._container.height);
        this._ctx.restore();
      }
    },
    _draw: function() {
      var layer, bounds = this._redrawBounds;
      this._ctx.save();
      if (bounds) {
        var size = bounds.getSize();
        this._ctx.beginPath();
        this._ctx.rect(bounds.min.x, bounds.min.y, size.x, size.y);
        this._ctx.clip();
      }
      this._drawing = true;
      for (var order = this._drawFirst; order; order = order.next) {
        layer = order.layer;
        if (!bounds || layer._pxBounds && layer._pxBounds.intersects(bounds)) {
          layer._updatePath();
        }
      }
      this._drawing = false;
      this._ctx.restore();
    },
    _updatePoly: function(layer, closed) {
      if (!this._drawing) {
        return;
      }
      var i, j, len2, p, parts = layer._parts, len = parts.length, ctx = this._ctx;
      if (!len) {
        return;
      }
      ctx.beginPath();
      for (i = 0; i < len; i++) {
        for (j = 0, len2 = parts[i].length; j < len2; j++) {
          p = parts[i][j];
          ctx[j ? "lineTo" : "moveTo"](p.x, p.y);
        }
        if (closed) {
          ctx.closePath();
        }
      }
      this._fillStroke(ctx, layer);
    },
    _updateCircle: function(layer) {
      if (!this._drawing || layer._empty()) {
        return;
      }
      var p = layer._point, ctx = this._ctx, r = Math.max(Math.round(layer._radius), 1), s = (Math.max(Math.round(layer._radiusY), 1) || r) / r;
      if (s !== 1) {
        ctx.save();
        ctx.scale(1, s);
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y / s, r, 0, Math.PI * 2, false);
      if (s !== 1) {
        ctx.restore();
      }
      this._fillStroke(ctx, layer);
    },
    _fillStroke: function(ctx, layer) {
      var options3 = layer.options;
      if (options3.fill) {
        ctx.globalAlpha = options3.fillOpacity;
        ctx.fillStyle = options3.fillColor || options3.color;
        ctx.fill(options3.fillRule || "evenodd");
      }
      if (options3.stroke && options3.weight !== 0) {
        if (ctx.setLineDash) {
          ctx.setLineDash(layer.options && layer.options._dashArray || []);
        }
        ctx.globalAlpha = options3.opacity;
        ctx.lineWidth = options3.weight;
        ctx.strokeStyle = options3.color;
        ctx.lineCap = options3.lineCap;
        ctx.lineJoin = options3.lineJoin;
        ctx.stroke();
      }
    },
    // Canvas obviously doesn't have mouse events for individual drawn objects,
    // so we emulate that by calculating what's under the mouse on mousemove/click manually
    _onClick: function(e) {
      var point = this._map.mouseEventToLayerPoint(e), layer, clickedLayer;
      for (var order = this._drawFirst; order; order = order.next) {
        layer = order.layer;
        if (layer.options.interactive && layer._containsPoint(point)) {
          if (!(e.type === "click" || e.type === "preclick") || !this._map._draggableMoved(layer)) {
            clickedLayer = layer;
          }
        }
      }
      this._fireEvent(clickedLayer ? [clickedLayer] : false, e);
    },
    _onMouseMove: function(e) {
      if (!this._map || this._map.dragging.moving() || this._map._animatingZoom) {
        return;
      }
      var point = this._map.mouseEventToLayerPoint(e);
      this._handleMouseHover(e, point);
    },
    _handleMouseOut: function(e) {
      var layer = this._hoveredLayer;
      if (layer) {
        removeClass(this._container, "leaflet-interactive");
        this._fireEvent([layer], e, "mouseout");
        this._hoveredLayer = null;
        this._mouseHoverThrottled = false;
      }
    },
    _handleMouseHover: function(e, point) {
      if (this._mouseHoverThrottled) {
        return;
      }
      var layer, candidateHoveredLayer;
      for (var order = this._drawFirst; order; order = order.next) {
        layer = order.layer;
        if (layer.options.interactive && layer._containsPoint(point)) {
          candidateHoveredLayer = layer;
        }
      }
      if (candidateHoveredLayer !== this._hoveredLayer) {
        this._handleMouseOut(e);
        if (candidateHoveredLayer) {
          addClass(this._container, "leaflet-interactive");
          this._fireEvent([candidateHoveredLayer], e, "mouseover");
          this._hoveredLayer = candidateHoveredLayer;
        }
      }
      this._fireEvent(this._hoveredLayer ? [this._hoveredLayer] : false, e);
      this._mouseHoverThrottled = true;
      setTimeout(bind(function() {
        this._mouseHoverThrottled = false;
      }, this), 32);
    },
    _fireEvent: function(layers2, e, type2) {
      this._map._fireDOMEvent(e, type2 || e.type, layers2);
    },
    _bringToFront: function(layer) {
      var order = layer._order;
      if (!order) {
        return;
      }
      var next = order.next;
      var prev = order.prev;
      if (next) {
        next.prev = prev;
      } else {
        return;
      }
      if (prev) {
        prev.next = next;
      } else if (next) {
        this._drawFirst = next;
      }
      order.prev = this._drawLast;
      this._drawLast.next = order;
      order.next = null;
      this._drawLast = order;
      this._requestRedraw(layer);
    },
    _bringToBack: function(layer) {
      var order = layer._order;
      if (!order) {
        return;
      }
      var next = order.next;
      var prev = order.prev;
      if (prev) {
        prev.next = next;
      } else {
        return;
      }
      if (next) {
        next.prev = prev;
      } else if (prev) {
        this._drawLast = prev;
      }
      order.prev = null;
      order.next = this._drawFirst;
      this._drawFirst.prev = order;
      this._drawFirst = order;
      this._requestRedraw(layer);
    }
  });
  function canvas(options3) {
    return Browser.canvas ? new Canvas(options3) : null;
  }
  var vmlCreate = (function() {
    try {
      document.namespaces.add("lvml", "urn:schemas-microsoft-com:vml");
      return function(name) {
        return document.createElement("<lvml:" + name + ' class="lvml">');
      };
    } catch (e) {
    }
    return function(name) {
      return document.createElement("<" + name + ' xmlns="urn:schemas-microsoft.com:vml" class="lvml">');
    };
  })();
  var vmlMixin = {
    _initContainer: function() {
      this._container = create$1("div", "leaflet-vml-container");
    },
    _update: function() {
      if (this._map._animatingZoom) {
        return;
      }
      Renderer.prototype._update.call(this);
      this.fire("update");
    },
    _initPath: function(layer) {
      var container = layer._container = vmlCreate("shape");
      addClass(container, "leaflet-vml-shape " + (this.options.className || ""));
      container.coordsize = "1 1";
      layer._path = vmlCreate("path");
      container.appendChild(layer._path);
      this._updateStyle(layer);
      this._layers[stamp(layer)] = layer;
    },
    _addPath: function(layer) {
      var container = layer._container;
      this._container.appendChild(container);
      if (layer.options.interactive) {
        layer.addInteractiveTarget(container);
      }
    },
    _removePath: function(layer) {
      var container = layer._container;
      remove(container);
      layer.removeInteractiveTarget(container);
      delete this._layers[stamp(layer)];
    },
    _updateStyle: function(layer) {
      var stroke = layer._stroke, fill = layer._fill, options3 = layer.options, container = layer._container;
      container.stroked = !!options3.stroke;
      container.filled = !!options3.fill;
      if (options3.stroke) {
        if (!stroke) {
          stroke = layer._stroke = vmlCreate("stroke");
        }
        container.appendChild(stroke);
        stroke.weight = options3.weight + "px";
        stroke.color = options3.color;
        stroke.opacity = options3.opacity;
        if (options3.dashArray) {
          stroke.dashStyle = isArray(options3.dashArray) ? options3.dashArray.join(" ") : options3.dashArray.replace(/( *, *)/g, " ");
        } else {
          stroke.dashStyle = "";
        }
        stroke.endcap = options3.lineCap.replace("butt", "flat");
        stroke.joinstyle = options3.lineJoin;
      } else if (stroke) {
        container.removeChild(stroke);
        layer._stroke = null;
      }
      if (options3.fill) {
        if (!fill) {
          fill = layer._fill = vmlCreate("fill");
        }
        container.appendChild(fill);
        fill.color = options3.fillColor || options3.color;
        fill.opacity = options3.fillOpacity;
      } else if (fill) {
        container.removeChild(fill);
        layer._fill = null;
      }
    },
    _updateCircle: function(layer) {
      var p = layer._point.round(), r = Math.round(layer._radius), r2 = Math.round(layer._radiusY || r);
      this._setPath(layer, layer._empty() ? "M0 0" : "AL " + p.x + "," + p.y + " " + r + "," + r2 + " 0," + 65535 * 360);
    },
    _setPath: function(layer, path) {
      layer._path.v = path;
    },
    _bringToFront: function(layer) {
      toFront(layer._container);
    },
    _bringToBack: function(layer) {
      toBack(layer._container);
    }
  };
  var create = Browser.vml ? vmlCreate : svgCreate;
  var SVG = Renderer.extend({
    _initContainer: function() {
      this._container = create("svg");
      this._container.setAttribute("pointer-events", "none");
      this._rootGroup = create("g");
      this._container.appendChild(this._rootGroup);
    },
    _destroyContainer: function() {
      remove(this._container);
      off(this._container);
      delete this._container;
      delete this._rootGroup;
      delete this._svgSize;
    },
    _update: function() {
      if (this._map._animatingZoom && this._bounds) {
        return;
      }
      Renderer.prototype._update.call(this);
      var b = this._bounds, size = b.getSize(), container = this._container;
      if (!this._svgSize || !this._svgSize.equals(size)) {
        this._svgSize = size;
        container.setAttribute("width", size.x);
        container.setAttribute("height", size.y);
      }
      setPosition(container, b.min);
      container.setAttribute("viewBox", [b.min.x, b.min.y, size.x, size.y].join(" "));
      this.fire("update");
    },
    // methods below are called by vector layers implementations
    _initPath: function(layer) {
      var path = layer._path = create("path");
      if (layer.options.className) {
        addClass(path, layer.options.className);
      }
      if (layer.options.interactive) {
        addClass(path, "leaflet-interactive");
      }
      this._updateStyle(layer);
      this._layers[stamp(layer)] = layer;
    },
    _addPath: function(layer) {
      if (!this._rootGroup) {
        this._initContainer();
      }
      this._rootGroup.appendChild(layer._path);
      layer.addInteractiveTarget(layer._path);
    },
    _removePath: function(layer) {
      remove(layer._path);
      layer.removeInteractiveTarget(layer._path);
      delete this._layers[stamp(layer)];
    },
    _updatePath: function(layer) {
      layer._project();
      layer._update();
    },
    _updateStyle: function(layer) {
      var path = layer._path, options3 = layer.options;
      if (!path) {
        return;
      }
      if (options3.stroke) {
        path.setAttribute("stroke", options3.color);
        path.setAttribute("stroke-opacity", options3.opacity);
        path.setAttribute("stroke-width", options3.weight);
        path.setAttribute("stroke-linecap", options3.lineCap);
        path.setAttribute("stroke-linejoin", options3.lineJoin);
        if (options3.dashArray) {
          path.setAttribute("stroke-dasharray", options3.dashArray);
        } else {
          path.removeAttribute("stroke-dasharray");
        }
        if (options3.dashOffset) {
          path.setAttribute("stroke-dashoffset", options3.dashOffset);
        } else {
          path.removeAttribute("stroke-dashoffset");
        }
      } else {
        path.setAttribute("stroke", "none");
      }
      if (options3.fill) {
        path.setAttribute("fill", options3.fillColor || options3.color);
        path.setAttribute("fill-opacity", options3.fillOpacity);
        path.setAttribute("fill-rule", options3.fillRule || "evenodd");
      } else {
        path.setAttribute("fill", "none");
      }
    },
    _updatePoly: function(layer, closed) {
      this._setPath(layer, pointsToPath(layer._parts, closed));
    },
    _updateCircle: function(layer) {
      var p = layer._point, r = Math.max(Math.round(layer._radius), 1), r2 = Math.max(Math.round(layer._radiusY), 1) || r, arc = "a" + r + "," + r2 + " 0 1,0 ";
      var d = layer._empty() ? "M0 0" : "M" + (p.x - r) + "," + p.y + arc + r * 2 + ",0 " + arc + -r * 2 + ",0 ";
      this._setPath(layer, d);
    },
    _setPath: function(layer, path) {
      layer._path.setAttribute("d", path);
    },
    // SVG does not have the concept of zIndex so we resort to changing the DOM order of elements
    _bringToFront: function(layer) {
      toFront(layer._path);
    },
    _bringToBack: function(layer) {
      toBack(layer._path);
    }
  });
  if (Browser.vml) {
    SVG.include(vmlMixin);
  }
  function svg(options3) {
    return Browser.svg || Browser.vml ? new SVG(options3) : null;
  }
  Map2.include({
    // @namespace Map; @method getRenderer(layer: Path): Renderer
    // Returns the instance of `Renderer` that should be used to render the given
    // `Path`. It will ensure that the `renderer` options of the map and paths
    // are respected, and that the renderers do exist on the map.
    getRenderer: function(layer) {
      var renderer = layer.options.renderer || this._getPaneRenderer(layer.options.pane) || this.options.renderer || this._renderer;
      if (!renderer) {
        renderer = this._renderer = this._createRenderer();
      }
      if (!this.hasLayer(renderer)) {
        this.addLayer(renderer);
      }
      return renderer;
    },
    _getPaneRenderer: function(name) {
      if (name === "overlayPane" || name === void 0) {
        return false;
      }
      var renderer = this._paneRenderers[name];
      if (renderer === void 0) {
        renderer = this._createRenderer({ pane: name });
        this._paneRenderers[name] = renderer;
      }
      return renderer;
    },
    _createRenderer: function(options3) {
      return this.options.preferCanvas && canvas(options3) || svg(options3);
    }
  });
  var Rectangle = Polygon.extend({
    initialize: function(latLngBounds, options3) {
      Polygon.prototype.initialize.call(this, this._boundsToLatLngs(latLngBounds), options3);
    },
    // @method setBounds(latLngBounds: LatLngBounds): this
    // Redraws the rectangle with the passed bounds.
    setBounds: function(latLngBounds) {
      return this.setLatLngs(this._boundsToLatLngs(latLngBounds));
    },
    _boundsToLatLngs: function(latLngBounds) {
      latLngBounds = toLatLngBounds(latLngBounds);
      return [
        latLngBounds.getSouthWest(),
        latLngBounds.getNorthWest(),
        latLngBounds.getNorthEast(),
        latLngBounds.getSouthEast()
      ];
    }
  });
  SVG.create = create;
  SVG.pointsToPath = pointsToPath;
  GeoJSON.geometryToLayer = geometryToLayer;
  GeoJSON.coordsToLatLng = coordsToLatLng;
  GeoJSON.coordsToLatLngs = coordsToLatLngs;
  GeoJSON.latLngToCoords = latLngToCoords;
  GeoJSON.latLngsToCoords = latLngsToCoords;
  GeoJSON.getFeature = getFeature;
  GeoJSON.asFeature = asFeature;
  Map2.mergeOptions({
    // @option boxZoom: Boolean = true
    // Whether the map can be zoomed to a rectangular area specified by
    // dragging the mouse while pressing the shift key.
    boxZoom: true
  });
  var BoxZoom = Handler.extend({
    initialize: function(map) {
      this._map = map;
      this._container = map._container;
      this._pane = map._panes.overlayPane;
      this._resetStateTimeout = 0;
      map.on("unload", this._destroy, this);
    },
    addHooks: function() {
      on(this._container, "mousedown", this._onMouseDown, this);
    },
    removeHooks: function() {
      off(this._container, "mousedown", this._onMouseDown, this);
    },
    moved: function() {
      return this._moved;
    },
    _destroy: function() {
      remove(this._pane);
      delete this._pane;
    },
    _resetState: function() {
      this._resetStateTimeout = 0;
      this._moved = false;
    },
    _clearDeferredResetState: function() {
      if (this._resetStateTimeout !== 0) {
        clearTimeout(this._resetStateTimeout);
        this._resetStateTimeout = 0;
      }
    },
    _onMouseDown: function(e) {
      if (!e.shiftKey || e.which !== 1 && e.button !== 1) {
        return false;
      }
      this._clearDeferredResetState();
      this._resetState();
      disableTextSelection();
      disableImageDrag();
      this._startPoint = this._map.mouseEventToContainerPoint(e);
      on(document, {
        contextmenu: stop,
        mousemove: this._onMouseMove,
        mouseup: this._onMouseUp,
        keydown: this._onKeyDown
      }, this);
    },
    _onMouseMove: function(e) {
      if (!this._moved) {
        this._moved = true;
        this._box = create$1("div", "leaflet-zoom-box", this._container);
        addClass(this._container, "leaflet-crosshair");
        this._map.fire("boxzoomstart");
      }
      this._point = this._map.mouseEventToContainerPoint(e);
      var bounds = new Bounds(this._point, this._startPoint), size = bounds.getSize();
      setPosition(this._box, bounds.min);
      this._box.style.width = size.x + "px";
      this._box.style.height = size.y + "px";
    },
    _finish: function() {
      if (this._moved) {
        remove(this._box);
        removeClass(this._container, "leaflet-crosshair");
      }
      enableTextSelection();
      enableImageDrag();
      off(document, {
        contextmenu: stop,
        mousemove: this._onMouseMove,
        mouseup: this._onMouseUp,
        keydown: this._onKeyDown
      }, this);
    },
    _onMouseUp: function(e) {
      if (e.which !== 1 && e.button !== 1) {
        return;
      }
      this._finish();
      if (!this._moved) {
        return;
      }
      this._clearDeferredResetState();
      this._resetStateTimeout = setTimeout(bind(this._resetState, this), 0);
      var bounds = new LatLngBounds(
        this._map.containerPointToLatLng(this._startPoint),
        this._map.containerPointToLatLng(this._point)
      );
      this._map.fitBounds(bounds).fire("boxzoomend", { boxZoomBounds: bounds });
    },
    _onKeyDown: function(e) {
      if (e.keyCode === 27) {
        this._finish();
        this._clearDeferredResetState();
        this._resetState();
      }
    }
  });
  Map2.addInitHook("addHandler", "boxZoom", BoxZoom);
  Map2.mergeOptions({
    // @option doubleClickZoom: Boolean|String = true
    // Whether the map can be zoomed in by double clicking on it and
    // zoomed out by double clicking while holding shift. If passed
    // `'center'`, double-click zoom will zoom to the center of the
    //  view regardless of where the mouse was.
    doubleClickZoom: true
  });
  var DoubleClickZoom = Handler.extend({
    addHooks: function() {
      this._map.on("dblclick", this._onDoubleClick, this);
    },
    removeHooks: function() {
      this._map.off("dblclick", this._onDoubleClick, this);
    },
    _onDoubleClick: function(e) {
      var map = this._map, oldZoom = map.getZoom(), delta = map.options.zoomDelta, zoom2 = e.originalEvent.shiftKey ? oldZoom - delta : oldZoom + delta;
      if (map.options.doubleClickZoom === "center") {
        map.setZoom(zoom2);
      } else {
        map.setZoomAround(e.containerPoint, zoom2);
      }
    }
  });
  Map2.addInitHook("addHandler", "doubleClickZoom", DoubleClickZoom);
  Map2.mergeOptions({
    // @option dragging: Boolean = true
    // Whether the map is draggable with mouse/touch or not.
    dragging: true,
    // @section Panning Inertia Options
    // @option inertia: Boolean = *
    // If enabled, panning of the map will have an inertia effect where
    // the map builds momentum while dragging and continues moving in
    // the same direction for some time. Feels especially nice on touch
    // devices. Enabled by default.
    inertia: true,
    // @option inertiaDeceleration: Number = 3000
    // The rate with which the inertial movement slows down, in pixels/second².
    inertiaDeceleration: 3400,
    // px/s^2
    // @option inertiaMaxSpeed: Number = Infinity
    // Max speed of the inertial movement, in pixels/second.
    inertiaMaxSpeed: Infinity,
    // px/s
    // @option easeLinearity: Number = 0.2
    easeLinearity: 0.2,
    // TODO refactor, move to CRS
    // @option worldCopyJump: Boolean = false
    // With this option enabled, the map tracks when you pan to another "copy"
    // of the world and seamlessly jumps to the original one so that all overlays
    // like markers and vector layers are still visible.
    worldCopyJump: false,
    // @option maxBoundsViscosity: Number = 0.0
    // If `maxBounds` is set, this option will control how solid the bounds
    // are when dragging the map around. The default value of `0.0` allows the
    // user to drag outside the bounds at normal speed, higher values will
    // slow down map dragging outside bounds, and `1.0` makes the bounds fully
    // solid, preventing the user from dragging outside the bounds.
    maxBoundsViscosity: 0
  });
  var Drag = Handler.extend({
    addHooks: function() {
      if (!this._draggable) {
        var map = this._map;
        this._draggable = new Draggable(map._mapPane, map._container);
        this._draggable.on({
          dragstart: this._onDragStart,
          drag: this._onDrag,
          dragend: this._onDragEnd
        }, this);
        this._draggable.on("predrag", this._onPreDragLimit, this);
        if (map.options.worldCopyJump) {
          this._draggable.on("predrag", this._onPreDragWrap, this);
          map.on("zoomend", this._onZoomEnd, this);
          map.whenReady(this._onZoomEnd, this);
        }
      }
      addClass(this._map._container, "leaflet-grab leaflet-touch-drag");
      this._draggable.enable();
      this._positions = [];
      this._times = [];
    },
    removeHooks: function() {
      removeClass(this._map._container, "leaflet-grab");
      removeClass(this._map._container, "leaflet-touch-drag");
      this._draggable.disable();
    },
    moved: function() {
      return this._draggable && this._draggable._moved;
    },
    moving: function() {
      return this._draggable && this._draggable._moving;
    },
    _onDragStart: function() {
      var map = this._map;
      map._stop();
      if (this._map.options.maxBounds && this._map.options.maxBoundsViscosity) {
        var bounds = toLatLngBounds(this._map.options.maxBounds);
        this._offsetLimit = toBounds(
          this._map.latLngToContainerPoint(bounds.getNorthWest()).multiplyBy(-1),
          this._map.latLngToContainerPoint(bounds.getSouthEast()).multiplyBy(-1).add(this._map.getSize())
        );
        this._viscosity = Math.min(1, Math.max(0, this._map.options.maxBoundsViscosity));
      } else {
        this._offsetLimit = null;
      }
      map.fire("movestart").fire("dragstart");
      if (map.options.inertia) {
        this._positions = [];
        this._times = [];
      }
    },
    _onDrag: function(e) {
      if (this._map.options.inertia) {
        var time = this._lastTime = +/* @__PURE__ */ new Date(), pos = this._lastPos = this._draggable._absPos || this._draggable._newPos;
        this._positions.push(pos);
        this._times.push(time);
        this._prunePositions(time);
      }
      this._map.fire("move", e).fire("drag", e);
    },
    _prunePositions: function(time) {
      while (this._positions.length > 1 && time - this._times[0] > 50) {
        this._positions.shift();
        this._times.shift();
      }
    },
    _onZoomEnd: function() {
      var pxCenter = this._map.getSize().divideBy(2), pxWorldCenter = this._map.latLngToLayerPoint([0, 0]);
      this._initialWorldOffset = pxWorldCenter.subtract(pxCenter).x;
      this._worldWidth = this._map.getPixelWorldBounds().getSize().x;
    },
    _viscousLimit: function(value, threshold) {
      return value - (value - threshold) * this._viscosity;
    },
    _onPreDragLimit: function() {
      if (!this._viscosity || !this._offsetLimit) {
        return;
      }
      var offset = this._draggable._newPos.subtract(this._draggable._startPos);
      var limit = this._offsetLimit;
      if (offset.x < limit.min.x) {
        offset.x = this._viscousLimit(offset.x, limit.min.x);
      }
      if (offset.y < limit.min.y) {
        offset.y = this._viscousLimit(offset.y, limit.min.y);
      }
      if (offset.x > limit.max.x) {
        offset.x = this._viscousLimit(offset.x, limit.max.x);
      }
      if (offset.y > limit.max.y) {
        offset.y = this._viscousLimit(offset.y, limit.max.y);
      }
      this._draggable._newPos = this._draggable._startPos.add(offset);
    },
    _onPreDragWrap: function() {
      var worldWidth = this._worldWidth, halfWidth = Math.round(worldWidth / 2), dx = this._initialWorldOffset, x = this._draggable._newPos.x, newX1 = (x - halfWidth + dx) % worldWidth + halfWidth - dx, newX2 = (x + halfWidth + dx) % worldWidth - halfWidth - dx, newX = Math.abs(newX1 + dx) < Math.abs(newX2 + dx) ? newX1 : newX2;
      this._draggable._absPos = this._draggable._newPos.clone();
      this._draggable._newPos.x = newX;
    },
    _onDragEnd: function(e) {
      var map = this._map, options3 = map.options, noInertia = !options3.inertia || e.noInertia || this._times.length < 2;
      map.fire("dragend", e);
      if (noInertia) {
        map.fire("moveend");
      } else {
        this._prunePositions(+/* @__PURE__ */ new Date());
        var direction = this._lastPos.subtract(this._positions[0]), duration = (this._lastTime - this._times[0]) / 1e3, ease = options3.easeLinearity, speedVector = direction.multiplyBy(ease / duration), speed = speedVector.distanceTo([0, 0]), limitedSpeed = Math.min(options3.inertiaMaxSpeed, speed), limitedSpeedVector = speedVector.multiplyBy(limitedSpeed / speed), decelerationDuration = limitedSpeed / (options3.inertiaDeceleration * ease), offset = limitedSpeedVector.multiplyBy(-decelerationDuration / 2).round();
        if (!offset.x && !offset.y) {
          map.fire("moveend");
        } else {
          offset = map._limitOffset(offset, map.options.maxBounds);
          requestAnimFrame(function() {
            map.panBy(offset, {
              duration: decelerationDuration,
              easeLinearity: ease,
              noMoveStart: true,
              animate: true
            });
          });
        }
      }
    }
  });
  Map2.addInitHook("addHandler", "dragging", Drag);
  Map2.mergeOptions({
    // @option keyboard: Boolean = true
    // Makes the map focusable and allows users to navigate the map with keyboard
    // arrows and `+`/`-` keys.
    keyboard: true,
    // @option keyboardPanDelta: Number = 80
    // Amount of pixels to pan when pressing an arrow key.
    keyboardPanDelta: 80
  });
  var Keyboard = Handler.extend({
    keyCodes: {
      left: [37],
      right: [39],
      down: [40],
      up: [38],
      zoomIn: [187, 107, 61, 171],
      zoomOut: [189, 109, 54, 173]
    },
    initialize: function(map) {
      this._map = map;
      this._setPanDelta(map.options.keyboardPanDelta);
      this._setZoomDelta(map.options.zoomDelta);
    },
    addHooks: function() {
      var container = this._map._container;
      if (container.tabIndex <= 0) {
        container.tabIndex = "0";
      }
      on(container, {
        focus: this._onFocus,
        blur: this._onBlur,
        mousedown: this._onMouseDown
      }, this);
      this._map.on({
        focus: this._addHooks,
        blur: this._removeHooks
      }, this);
    },
    removeHooks: function() {
      this._removeHooks();
      off(this._map._container, {
        focus: this._onFocus,
        blur: this._onBlur,
        mousedown: this._onMouseDown
      }, this);
      this._map.off({
        focus: this._addHooks,
        blur: this._removeHooks
      }, this);
    },
    _onMouseDown: function() {
      if (this._focused) {
        return;
      }
      var body = document.body, docEl = document.documentElement, top = body.scrollTop || docEl.scrollTop, left = body.scrollLeft || docEl.scrollLeft;
      this._map._container.focus();
      window.scrollTo(left, top);
    },
    _onFocus: function() {
      this._focused = true;
      this._map.fire("focus");
    },
    _onBlur: function() {
      this._focused = false;
      this._map.fire("blur");
    },
    _setPanDelta: function(panDelta) {
      var keys = this._panKeys = {}, codes = this.keyCodes, i, len;
      for (i = 0, len = codes.left.length; i < len; i++) {
        keys[codes.left[i]] = [-1 * panDelta, 0];
      }
      for (i = 0, len = codes.right.length; i < len; i++) {
        keys[codes.right[i]] = [panDelta, 0];
      }
      for (i = 0, len = codes.down.length; i < len; i++) {
        keys[codes.down[i]] = [0, panDelta];
      }
      for (i = 0, len = codes.up.length; i < len; i++) {
        keys[codes.up[i]] = [0, -1 * panDelta];
      }
    },
    _setZoomDelta: function(zoomDelta) {
      var keys = this._zoomKeys = {}, codes = this.keyCodes, i, len;
      for (i = 0, len = codes.zoomIn.length; i < len; i++) {
        keys[codes.zoomIn[i]] = zoomDelta;
      }
      for (i = 0, len = codes.zoomOut.length; i < len; i++) {
        keys[codes.zoomOut[i]] = -zoomDelta;
      }
    },
    _addHooks: function() {
      on(document, "keydown", this._onKeyDown, this);
    },
    _removeHooks: function() {
      off(document, "keydown", this._onKeyDown, this);
    },
    _onKeyDown: function(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) {
        return;
      }
      var key = e.keyCode, map = this._map, offset;
      if (key in this._panKeys) {
        if (!map._panAnim || !map._panAnim._inProgress) {
          offset = this._panKeys[key];
          if (e.shiftKey) {
            offset = toPoint(offset).multiplyBy(3);
          }
          if (map.options.maxBounds) {
            offset = map._limitOffset(toPoint(offset), map.options.maxBounds);
          }
          if (map.options.worldCopyJump) {
            var newLatLng = map.wrapLatLng(map.unproject(map.project(map.getCenter()).add(offset)));
            map.panTo(newLatLng);
          } else {
            map.panBy(offset);
          }
        }
      } else if (key in this._zoomKeys) {
        map.setZoom(map.getZoom() + (e.shiftKey ? 3 : 1) * this._zoomKeys[key]);
      } else if (key === 27 && map._popup && map._popup.options.closeOnEscapeKey) {
        map.closePopup();
      } else {
        return;
      }
      stop(e);
    }
  });
  Map2.addInitHook("addHandler", "keyboard", Keyboard);
  Map2.mergeOptions({
    // @section Mouse wheel options
    // @option scrollWheelZoom: Boolean|String = true
    // Whether the map can be zoomed by using the mouse wheel. If passed `'center'`,
    // it will zoom to the center of the view regardless of where the mouse was.
    scrollWheelZoom: true,
    // @option wheelDebounceTime: Number = 40
    // Limits the rate at which a wheel can fire (in milliseconds). By default
    // user can't zoom via wheel more often than once per 40 ms.
    wheelDebounceTime: 40,
    // @option wheelPxPerZoomLevel: Number = 60
    // How many scroll pixels (as reported by [L.DomEvent.getWheelDelta](#domevent-getwheeldelta))
    // mean a change of one full zoom level. Smaller values will make wheel-zooming
    // faster (and vice versa).
    wheelPxPerZoomLevel: 60
  });
  var ScrollWheelZoom = Handler.extend({
    addHooks: function() {
      on(this._map._container, "wheel", this._onWheelScroll, this);
      this._delta = 0;
    },
    removeHooks: function() {
      off(this._map._container, "wheel", this._onWheelScroll, this);
    },
    _onWheelScroll: function(e) {
      var delta = getWheelDelta(e);
      var debounce = this._map.options.wheelDebounceTime;
      this._delta += delta;
      this._lastMousePos = this._map.mouseEventToContainerPoint(e);
      if (!this._startTime) {
        this._startTime = +/* @__PURE__ */ new Date();
      }
      var left = Math.max(debounce - (+/* @__PURE__ */ new Date() - this._startTime), 0);
      clearTimeout(this._timer);
      this._timer = setTimeout(bind(this._performZoom, this), left);
      stop(e);
    },
    _performZoom: function() {
      var map = this._map, zoom2 = map.getZoom(), snap = this._map.options.zoomSnap || 0;
      map._stop();
      var d2 = this._delta / (this._map.options.wheelPxPerZoomLevel * 4), d3 = 4 * Math.log(2 / (1 + Math.exp(-Math.abs(d2)))) / Math.LN2, d4 = snap ? Math.ceil(d3 / snap) * snap : d3, delta = map._limitZoom(zoom2 + (this._delta > 0 ? d4 : -d4)) - zoom2;
      this._delta = 0;
      this._startTime = null;
      if (!delta) {
        return;
      }
      if (map.options.scrollWheelZoom === "center") {
        map.setZoom(zoom2 + delta);
      } else {
        map.setZoomAround(this._lastMousePos, zoom2 + delta);
      }
    }
  });
  Map2.addInitHook("addHandler", "scrollWheelZoom", ScrollWheelZoom);
  var tapHoldDelay = 600;
  Map2.mergeOptions({
    // @section Touch interaction options
    // @option tapHold: Boolean
    // Enables simulation of `contextmenu` event, default is `true` for mobile Safari.
    tapHold: Browser.touchNative && Browser.safari && Browser.mobile,
    // @option tapTolerance: Number = 15
    // The max number of pixels a user can shift his finger during touch
    // for it to be considered a valid tap.
    tapTolerance: 15
  });
  var TapHold = Handler.extend({
    addHooks: function() {
      on(this._map._container, "touchstart", this._onDown, this);
    },
    removeHooks: function() {
      off(this._map._container, "touchstart", this._onDown, this);
    },
    _onDown: function(e) {
      clearTimeout(this._holdTimeout);
      if (e.touches.length !== 1) {
        return;
      }
      var first = e.touches[0];
      this._startPos = this._newPos = new Point(first.clientX, first.clientY);
      this._holdTimeout = setTimeout(bind(function() {
        this._cancel();
        if (!this._isTapValid()) {
          return;
        }
        on(document, "touchend", preventDefault);
        on(document, "touchend touchcancel", this._cancelClickPrevent);
        this._simulateEvent("contextmenu", first);
      }, this), tapHoldDelay);
      on(document, "touchend touchcancel contextmenu", this._cancel, this);
      on(document, "touchmove", this._onMove, this);
    },
    _cancelClickPrevent: function cancelClickPrevent() {
      off(document, "touchend", preventDefault);
      off(document, "touchend touchcancel", cancelClickPrevent);
    },
    _cancel: function() {
      clearTimeout(this._holdTimeout);
      off(document, "touchend touchcancel contextmenu", this._cancel, this);
      off(document, "touchmove", this._onMove, this);
    },
    _onMove: function(e) {
      var first = e.touches[0];
      this._newPos = new Point(first.clientX, first.clientY);
    },
    _isTapValid: function() {
      return this._newPos.distanceTo(this._startPos) <= this._map.options.tapTolerance;
    },
    _simulateEvent: function(type2, e) {
      var simulatedEvent = new MouseEvent(type2, {
        bubbles: true,
        cancelable: true,
        view: window,
        // detail: 1,
        screenX: e.screenX,
        screenY: e.screenY,
        clientX: e.clientX,
        clientY: e.clientY
        // button: 2,
        // buttons: 2
      });
      simulatedEvent._simulated = true;
      e.target.dispatchEvent(simulatedEvent);
    }
  });
  Map2.addInitHook("addHandler", "tapHold", TapHold);
  Map2.mergeOptions({
    // @section Touch interaction options
    // @option touchZoom: Boolean|String = *
    // Whether the map can be zoomed by touch-dragging with two fingers. If
    // passed `'center'`, it will zoom to the center of the view regardless of
    // where the touch events (fingers) were. Enabled for touch-capable web
    // browsers.
    touchZoom: Browser.touch,
    // @option bounceAtZoomLimits: Boolean = true
    // Set it to false if you don't want the map to zoom beyond min/max zoom
    // and then bounce back when pinch-zooming.
    bounceAtZoomLimits: true
  });
  var TouchZoom = Handler.extend({
    addHooks: function() {
      addClass(this._map._container, "leaflet-touch-zoom");
      on(this._map._container, "touchstart", this._onTouchStart, this);
    },
    removeHooks: function() {
      removeClass(this._map._container, "leaflet-touch-zoom");
      off(this._map._container, "touchstart", this._onTouchStart, this);
    },
    _onTouchStart: function(e) {
      var map = this._map;
      if (!e.touches || e.touches.length !== 2 || map._animatingZoom || this._zooming) {
        return;
      }
      var p1 = map.mouseEventToContainerPoint(e.touches[0]), p2 = map.mouseEventToContainerPoint(e.touches[1]);
      this._centerPoint = map.getSize()._divideBy(2);
      this._startLatLng = map.containerPointToLatLng(this._centerPoint);
      if (map.options.touchZoom !== "center") {
        this._pinchStartLatLng = map.containerPointToLatLng(p1.add(p2)._divideBy(2));
      }
      this._startDist = p1.distanceTo(p2);
      this._startZoom = map.getZoom();
      this._moved = false;
      this._zooming = true;
      map._stop();
      on(document, "touchmove", this._onTouchMove, this);
      on(document, "touchend touchcancel", this._onTouchEnd, this);
      preventDefault(e);
    },
    _onTouchMove: function(e) {
      if (!e.touches || e.touches.length !== 2 || !this._zooming) {
        return;
      }
      var map = this._map, p1 = map.mouseEventToContainerPoint(e.touches[0]), p2 = map.mouseEventToContainerPoint(e.touches[1]), scale2 = p1.distanceTo(p2) / this._startDist;
      this._zoom = map.getScaleZoom(scale2, this._startZoom);
      if (!map.options.bounceAtZoomLimits && (this._zoom < map.getMinZoom() && scale2 < 1 || this._zoom > map.getMaxZoom() && scale2 > 1)) {
        this._zoom = map._limitZoom(this._zoom);
      }
      if (map.options.touchZoom === "center") {
        this._center = this._startLatLng;
        if (scale2 === 1) {
          return;
        }
      } else {
        var delta = p1._add(p2)._divideBy(2)._subtract(this._centerPoint);
        if (scale2 === 1 && delta.x === 0 && delta.y === 0) {
          return;
        }
        this._center = map.unproject(map.project(this._pinchStartLatLng, this._zoom).subtract(delta), this._zoom);
      }
      if (!this._moved) {
        map._moveStart(true, false);
        this._moved = true;
      }
      cancelAnimFrame(this._animRequest);
      var moveFn = bind(map._move, map, this._center, this._zoom, { pinch: true, round: false }, void 0);
      this._animRequest = requestAnimFrame(moveFn, this, true);
      preventDefault(e);
    },
    _onTouchEnd: function() {
      if (!this._moved || !this._zooming) {
        this._zooming = false;
        return;
      }
      this._zooming = false;
      cancelAnimFrame(this._animRequest);
      off(document, "touchmove", this._onTouchMove, this);
      off(document, "touchend touchcancel", this._onTouchEnd, this);
      if (this._map.options.zoomAnimation) {
        this._map._animateZoom(this._center, this._map._limitZoom(this._zoom), true, this._map.options.zoomSnap);
      } else {
        this._map._resetView(this._center, this._map._limitZoom(this._zoom));
      }
    }
  });
  Map2.addInitHook("addHandler", "touchZoom", TouchZoom);
  Map2.BoxZoom = BoxZoom;
  Map2.DoubleClickZoom = DoubleClickZoom;
  Map2.Drag = Drag;
  Map2.Keyboard = Keyboard;
  Map2.ScrollWheelZoom = ScrollWheelZoom;
  Map2.TapHold = TapHold;
  Map2.TouchZoom = TouchZoom;

  // js/zones.js
  var ZONES_PERIOD = "janv. 2025 \xE0 sept. 2026";
  var ZONES2 = [
    { "c": [40.86147, -73.89357], "n": 22, "where": "Belmont, Bronx (autour de Webster Avenue)", "rings": [[[40.86621, -73.89818], [40.86757, -73.89881], [40.86803, -73.89856], [40.86816, -73.89829], [40.86824, -73.89783], [40.86863, -73.89722], [40.86864, -73.89681], [40.86851, -73.89645], [40.86827, -73.89622], [40.86793, -73.8961], [40.86473, -73.89319], [40.86437, -73.89265], [40.86381, -73.89256], [40.86295, -73.89214], [40.8625, -73.89174], [40.862, -73.89181], [40.85918, -73.8912], [40.85884, -73.89095], [40.85852, -73.89093], [40.85821, -73.89115], [40.85799, -73.89163], [40.85673, -73.8931], [40.85619, -73.89347], [40.85479, -73.89391], [40.85424, -73.89391], [40.854, -73.89415], [40.85386, -73.89451], [40.85386, -73.89485], [40.854, -73.89521], [40.85446, -73.89557], [40.85503, -73.8963], [40.85524, -73.89682], [40.85556, -73.89705], [40.85598, -73.89697], [40.85632, -73.89651], [40.85763, -73.89548], [40.85817, -73.89528], [40.86009, -73.89528], [40.86054, -73.89546], [40.86094, -73.89535], [40.86433, -73.89595], [40.86458, -73.89619], [40.86468, -73.89674], [40.86491, -73.89711], [40.86539, -73.89729], [40.86587, -73.89769]]] },
    { "c": [40.65833, -73.91369], "n": 19, "where": "Brownsville, Brooklyn (autour de Newport Street)", "rings": [[[40.65902, -73.92014], [40.66055, -73.91805], [40.66101, -73.91769], [40.6612, -73.9171], [40.66168, -73.91634], [40.66212, -73.91588], [40.6622, -73.91555], [40.66215, -73.91517], [40.66187, -73.91475], [40.66138, -73.91465], [40.66074, -73.91427], [40.66037, -73.91385], [40.65988, -73.9138], [40.65857, -73.91316], [40.65848, -73.91293], [40.65855, -73.91242], [40.65879, -73.91177], [40.65865, -73.91118], [40.65816, -73.91083], [40.65667, -73.90909], [40.65635, -73.90849], [40.65607, -73.90836], [40.65576, -73.90841], [40.65521, -73.90907], [40.6547, -73.90929], [40.65447, -73.90979], [40.65456, -73.91039], [40.65498, -73.91082], [40.65575, -73.91215], [40.6558, -73.91245], [40.65511, -73.9151], [40.65482, -73.91564], [40.65484, -73.9162], [40.65519, -73.91673], [40.65546, -73.91776], [40.65589, -73.91807], [40.65614, -73.91803], [40.65639, -73.91783], [40.65661, -73.91723], [40.6572, -73.91637], [40.65744, -73.91628], [40.65882, -73.91652], [40.65916, -73.91752], [40.65915, -73.9178], [40.65831, -73.91911], [40.65791, -73.91945], [40.65777, -73.92004], [40.65795, -73.92055], [40.65834, -73.9208], [40.65875, -73.92066]]] },
    { "c": [40.84697, -73.91457], "n": 13, "where": "University Heights (South)-Morris Heights, Bronx (autour de Davidson Avenue)", "rings": [[[40.84711, -73.9196], [40.84802, -73.91922], [40.84844, -73.91925], [40.84871, -73.91908], [40.84898, -73.91846], [40.84966, -73.91756], [40.85006, -73.91728], [40.85026, -73.91673], [40.85055, -73.91629], [40.85097, -73.91595], [40.8511, -73.91551], [40.85106, -73.91511], [40.85092, -73.91483], [40.85062, -73.91458], [40.85005, -73.91353], [40.84986, -73.91289], [40.84943, -73.91253], [40.84793, -73.91042], [40.84767, -73.9098], [40.84713, -73.90957], [40.84616, -73.90861], [40.84573, -73.90842], [40.8438, -73.90661], [40.8435, -73.90612], [40.84322, -73.90598], [40.84292, -73.90604], [40.8426, -73.90643], [40.84256, -73.90704], [40.84291, -73.90764], [40.84413, -73.91105], [40.84422, -73.91172], [40.84442, -73.91201], [40.84483, -73.91219], [40.84599, -73.91328], [40.84615, -73.91364], [40.84615, -73.91844], [40.84602, -73.91896], [40.84606, -73.91936], [40.84624, -73.91969], [40.84652, -73.91986], [40.84683, -73.91984]]] },
    { "c": [40.84587, -73.88573], "n": 12, "where": "Tremont, Bronx (autour de Mapes Avenue)", "rings": [[[40.84543, -73.88963], [40.84571, -73.88989], [40.84601, -73.88999], [40.84634, -73.88985], [40.84655, -73.88956], [40.8466, -73.88891], [40.84648, -73.88863], [40.84612, -73.88821], [40.84609, -73.88772], [40.84659, -73.8858], [40.84692, -73.88509], [40.84754, -73.88423], [40.84793, -73.88394], [40.8481, -73.88345], [40.84806, -73.88305], [40.84787, -73.88271], [40.84732, -73.8825], [40.84665, -73.882], [40.84637, -73.8816], [40.8461, -73.88147], [40.84574, -73.88156], [40.84547, -73.88191], [40.8454, -73.88222], [40.84548, -73.88276], [40.8454, -73.88343], [40.84522, -73.88388], [40.84517, -73.88432], [40.84472, -73.88539], [40.84439, -73.88581], [40.84429, -73.88647], [40.84385, -73.88767], [40.84359, -73.888], [40.84348, -73.88838], [40.84356, -73.88887], [40.84382, -73.8892], [40.84405, -73.8893], [40.8444, -73.88925]]] },
    { "c": [40.8184, -73.94017], "n": 12, "where": "Harlem (North), Manhattan (autour d'Adam Clayton Powell Jr. Boulevard)", "rings": [[[40.82017, -73.94414], [40.82095, -73.94473], [40.82127, -73.94479], [40.8216, -73.9446], [40.8218, -73.9442], [40.82185, -73.94277], [40.82218, -73.94229], [40.82195, -73.94174], [40.82162, -73.94156], [40.82151, -73.94107], [40.82134, -73.9408], [40.82108, -73.94064], [40.82071, -73.94061], [40.82042, -73.94014], [40.8201, -73.94028], [40.81996, -73.94024], [40.81944, -73.93982], [40.81915, -73.93943], [40.81898, -73.93898], [40.81869, -73.93872], [40.81811, -73.9388], [40.81684, -73.93863], [40.81653, -73.93843], [40.81615, -73.9384], [40.81535, -73.93794], [40.81508, -73.93761], [40.81485, -73.93749], [40.81449, -73.93753], [40.81424, -73.93778], [40.81411, -73.93821], [40.81415, -73.93862], [40.81452, -73.93915], [40.81536, -73.94112], [40.81543, -73.94164], [40.81562, -73.94198], [40.81594, -73.94215], [40.81625, -73.9421], [40.81665, -73.94161], [40.81767, -73.94087], [40.81784, -73.94087], [40.81904, -73.94241], [40.81926, -73.94294], [40.81964, -73.9432], [40.81994, -73.94358]]] },
    { "c": [40.81335, -73.92348], "n": 11, "where": "Mott Haven-Port Morris, Bronx (autour de Third Avenue)", "rings": [[[40.81295, -73.92579], [40.81314, -73.92577], [40.81356, -73.92609], [40.81398, -73.92601], [40.81426, -73.9256], [40.81438, -73.92478], [40.81581, -73.92376], [40.81588, -73.9236], [40.8156, -73.92261], [40.81541, -73.92228], [40.81423, -73.92123], [40.8141, -73.92127], [40.81386, -73.92166], [40.81363, -73.92165], [40.813, -73.92023], [40.81289, -73.92015], [40.8111, -73.9214], [40.81041, -73.92206], [40.81087, -73.92321], [40.81143, -73.92347], [40.81195, -73.92426], [40.81216, -73.92488], [40.81214, -73.92511], [40.81151, -73.92637], [40.81153, -73.92657], [40.81172, -73.92667]]] },
    { "c": [40.824, -73.90888], "n": 11, "where": "Morrisania, Bronx (autour d'East 165th Street)", "rings": [[[40.82387, -73.91498], [40.82412, -73.91537], [40.82453, -73.9155], [40.82491, -73.91526], [40.82508, -73.91477], [40.82495, -73.9141], [40.82495, -73.91304], [40.82508, -73.91237], [40.82491, -73.91179], [40.82479, -73.90982], [40.82489, -73.90922], [40.82477, -73.9087], [40.82481, -73.90592], [40.82496, -73.90521], [40.82527, -73.90494], [40.82646, -73.90446], [40.82682, -73.90394], [40.82646, -73.90239], [40.82616, -73.90221], [40.82599, -73.90153], [40.82559, -73.90119], [40.82529, -73.9012], [40.82503, -73.90141], [40.82489, -73.90169], [40.82481, -73.90215], [40.82469, -73.9023], [40.82122, -73.90371], [40.82113, -73.90385], [40.82158, -73.90564], [40.82277, -73.90525], [40.82301, -73.90545], [40.8229, -73.90585], [40.82247, -73.9061], [40.82252, -73.90679], [40.82206, -73.9076], [40.82167, -73.90798], [40.82157, -73.90854], [40.8218, -73.90916], [40.82185, -73.90978], [40.82215, -73.91027], [40.82326, -73.91371], [40.82331, -73.91433], [40.82349, -73.91465]]] },
    { "c": [40.79999, -73.94923], "n": 10, "where": "Harlem (South), Manhattan (autour de West 112th Street)", "rings": [[[40.80214, -73.95301], [40.80235, -73.95332], [40.80264, -73.95346], [40.80299, -73.95336], [40.80323, -73.95308], [40.80333, -73.95262], [40.80317, -73.95199], [40.80326, -73.95112], [40.80319, -73.95073], [40.80292, -73.95038], [40.80248, -73.95026], [40.80195, -73.94989], [40.80158, -73.94941], [40.8013, -73.94877], [40.80124, -73.94826], [40.80105, -73.94793], [40.80024, -73.94759], [40.79872, -73.94391], [40.79855, -73.94387], [40.79688, -73.9451], [40.79685, -73.94532], [40.79838, -73.94896], [40.79837, -73.94928], [40.79817, -73.94985], [40.79832, -73.95045], [40.79856, -73.95069], [40.79915, -73.95085], [40.79945, -73.9514], [40.79981, -73.95131], [40.80016, -73.95163], [40.80055, -73.95172]], [[40.80339, -73.9549], [40.80326, -73.95487], [40.80296, -73.9551], [40.80301, -73.95543], [40.80314, -73.95546], [40.80344, -73.95524], [40.80347, -73.95509]], [[40.80244, -73.95537], [40.80232, -73.95535], [40.80202, -73.95557], [40.80204, -73.95587], [40.80217, -73.95592], [40.80248, -73.9557], [40.80252, -73.95554]]] },
    { "c": [40.66881, -73.90844], "n": 10, "where": "Brownsville, Brooklyn (autour de Pitkin Avenue)", "rings": [[[40.67188, -73.91099], [40.67234, -73.91076], [40.67353, -73.90791], [40.67281, -73.90757], [40.67262, -73.90697], [40.67221, -73.90661], [40.67014, -73.90345], [40.67, -73.90297], [40.66977, -73.90269], [40.66953, -73.90259], [40.66922, -73.90266], [40.66895, -73.90295], [40.66875, -73.90356], [40.66821, -73.90352], [40.66809, -73.90364], [40.66799, -73.90448], [40.66855, -73.90478], [40.66859, -73.9055], [40.66895, -73.90631], [40.66888, -73.90657], [40.66849, -73.90683], [40.6677, -73.90672], [40.6675, -73.90732], [40.6671, -73.90745], [40.66694, -73.90719], [40.66705, -73.90636], [40.66698, -73.90619], [40.66477, -73.90561], [40.66463, -73.9057], [40.66411, -73.90914], [40.66417, -73.90932], [40.66505, -73.90955], [40.66525, -73.90908], [40.66545, -73.90899], [40.66562, -73.90915], [40.66562, -73.9096], [40.66572, -73.90973], [40.66706, -73.91007], [40.66766, -73.90991], [40.66868, -73.91017], [40.66914, -73.91047], [40.66982, -73.91017], [40.6701, -73.91053]]] },
    { "c": [40.69956, -73.94201], "n": 10, "where": "Bedford-Stuyvesant (East), Brooklyn (autour de Marcus Garvey Boulevard)", "rings": [[[40.69541, -73.95254], [40.69926, -73.95337], [40.69939, -73.95328], [40.69973, -73.95009], [40.69733, -73.94956], [40.69719, -73.94942], [40.69717, -73.94917], [40.69823, -73.94671], [40.69857, -73.94628], [40.69867, -73.94564], [40.70001, -73.94224], [40.70043, -73.94157], [40.70114, -73.94084], [40.70166, -73.94058], [40.7038, -73.94092], [40.70392, -73.94085], [40.7041, -73.93917], [40.70408, -73.9386], [40.70341, -73.93766], [40.70192, -73.93702], [40.70133, -73.93904], [40.70084, -73.93928], [40.70053, -73.93978], [40.69881, -73.94131], [40.69865, -73.94123], [40.69858, -73.94103], [40.69885, -73.93862], [40.69865, -73.9382], [40.69679, -73.93779], [40.69666, -73.93788], [40.69573, -73.9459], [40.69531, -73.94698], [40.695, -73.94739], [40.69492, -73.9478], [40.69503, -73.94826], [40.69542, -73.94864], [40.69575, -73.94928], [40.6956, -73.95059], [40.69569, -73.95093], [40.69553, -73.95126]]] },
    { "c": [40.8668, -73.92013], "n": 9, "where": "Inwood, Manhattan (autour de Broadway)", "rings": [[[40.86576, -73.92323], [40.86678, -73.92388], [40.86708, -73.92394], [40.86732, -73.92384], [40.86754, -73.92358], [40.86767, -73.92294], [40.86798, -73.92232], [40.86796, -73.92194], [40.86778, -73.92142], [40.86787, -73.92093], [40.86842, -73.92002], [40.8688, -73.91968], [40.86894, -73.91917], [40.86875, -73.91857], [40.86833, -73.91827], [40.86747, -73.91715], [40.86721, -73.91657], [40.86682, -73.91638], [40.86656, -73.91645], [40.86633, -73.91668], [40.86604, -73.91782], [40.86565, -73.91848], [40.86533, -73.91881], [40.86486, -73.9191], [40.86468, -73.91967], [40.86475, -73.92006], [40.865, -73.92047], [40.86544, -73.92214], [40.86544, -73.92265], [40.86554, -73.92295]]] },
    { "c": [40.65198, -73.92809], "n": 8, "where": "East Flatbush-Rugby, Brooklyn (autour de Church Avenue)", "rings": [[[40.65228, -73.9311], [40.65271, -73.93132], [40.65307, -73.93123], [40.65343, -73.93073], [40.65376, -73.93045], [40.65427, -73.93023], [40.65445, -73.92991], [40.6545, -73.9296], [40.65443, -73.92921], [40.65412, -73.92876], [40.65309, -73.92588], [40.653, -73.92521], [40.65279, -73.92492], [40.65245, -73.92478], [40.65215, -73.92488], [40.65182, -73.92534], [40.65148, -73.9256], [40.65108, -73.92571], [40.65083, -73.92604], [40.65076, -73.92653], [40.65097, -73.92715], [40.65108, -73.92798], [40.65103, -73.92819], [40.6508, -73.92829], [40.6504, -73.92794], [40.65003, -73.92793], [40.64972, -73.92821], [40.64958, -73.92872], [40.64966, -73.92913], [40.65002, -73.92959], [40.65028, -73.93014], [40.65037, -73.93068], [40.65059, -73.93099], [40.65092, -73.93113], [40.65133, -73.931]]] },
    { "c": [40.80878, -73.92414], "n": 8, "where": "Mott Haven-Port Morris, Bronx (autour d'East 140th Street)", "rings": [[[40.80856, -73.9259], [40.80856, -73.9262], [40.80825, -73.92648], [40.80821, -73.92665], [40.80901, -73.92849], [40.81086, -73.92718], [40.8101, -73.92526], [40.80997, -73.92521], [40.80946, -73.92548], [40.80934, -73.92536], [40.80918, -73.9249], [40.80924, -73.92469], [40.80967, -73.92428], [40.80938, -73.92351], [40.80943, -73.92297], [40.8105, -73.92062], [40.81079, -73.9203], [40.81093, -73.91994], [40.81086, -73.91926], [40.81113, -73.91687], [40.81133, -73.9162], [40.81119, -73.91569], [40.81088, -73.91541], [40.81052, -73.91541], [40.81025, -73.91563], [40.8101, -73.91596], [40.81005, -73.91637], [40.80978, -73.91698], [40.80941, -73.91745], [40.80934, -73.91782], [40.80941, -73.91829], [40.80926, -73.91949], [40.809, -73.92008], [40.80853, -73.9206], [40.8083, -73.92067], [40.8075, -73.92033], [40.80717, -73.92], [40.80686, -73.91995], [40.80653, -73.92013], [40.80633, -73.92054], [40.80631, -73.92094], [40.80645, -73.9213], [40.8069, -73.92164], [40.80814, -73.92324], [40.80811, -73.92359], [40.80735, -73.92416], [40.8073, -73.92433], [40.80779, -73.92552], [40.80835, -73.92553]]] },
    { "c": [40.81804, -73.86774], "n": 8, "where": "Soundview-Clason Point, Bronx (autour de Randall Avenue)", "rings": [[[40.81855, -73.86881], [40.81921, -73.8691], [40.81967, -73.86891], [40.81994, -73.86834], [40.82096, -73.8671], [40.82129, -73.86692], [40.82147, -73.8667], [40.82158, -73.86621], [40.82143, -73.86569], [40.82101, -73.86539], [40.82052, -73.86553], [40.8182, -73.86534], [40.81792, -73.86512], [40.81751, -73.86439], [40.81732, -73.86376], [40.81697, -73.86348], [40.81666, -73.86349], [40.8161, -73.86377], [40.8156, -73.86369], [40.81528, -73.86391], [40.8151, -73.86441], [40.81516, -73.86509], [40.81504, -73.86525], [40.81473, -73.86537], [40.81457, -73.86665], [40.81474, -73.86715], [40.81512, -73.86719], [40.81527, -73.86732], [40.81534, -73.86787], [40.81558, -73.86827], [40.81567, -73.86865], [40.8163, -73.86867], [40.81645, -73.86879], [40.81645, -73.86957], [40.81653, -73.86991], [40.81816, -73.8703], [40.81825, -73.87018], [40.81842, -73.86895]]] },
    { "c": [40.67804, -73.92491], "n": 8, "where": "Bedford-Stuyvesant (East), Brooklyn (autour de Herkimer Street)", "rings": [[[40.68075, -73.92742], [40.68101, -73.9279], [40.68135, -73.92809], [40.68176, -73.92795], [40.68201, -73.92751], [40.68196, -73.92686], [40.68156, -73.92641], [40.68139, -73.92602], [40.68159, -73.92561], [40.68187, -73.9226], [40.67908, -73.92201], [40.67897, -73.92212], [40.67892, -73.92251], [40.67896, -73.92357], [40.67881, -73.92379], [40.67833, -73.92387], [40.67611, -73.92326], [40.67594, -73.92305], [40.6759, -73.92224], [40.67617, -73.92182], [40.67609, -73.92053], [40.67597, -73.92042], [40.67527, -73.92053], [40.67528, -73.92173], [40.67515, -73.92192], [40.67455, -73.92206], [40.67458, -73.92308], [40.67445, -73.92357], [40.67448, -73.92389], [40.67465, -73.92432], [40.67487, -73.92776], [40.67641, -73.92766], [40.67649, -73.92751], [40.67647, -73.92698], [40.67657, -73.92679], [40.677, -73.92653], [40.67741, -73.92646], [40.67774, -73.92614], [40.67883, -73.92572], [40.67911, -73.9258]]] },
    { "c": [40.84081, -73.88218], "n": 8, "where": "West Farms, Bronx (autour de Boston Road)", "rings": [[[40.84191, -73.88658], [40.84264, -73.8859], [40.84277, -73.88555], [40.84277, -73.88521], [40.84264, -73.88486], [40.84234, -73.88456], [40.84216, -73.88421], [40.84209, -73.88376], [40.84179, -73.88329], [40.84134, -73.88182], [40.84142, -73.88162], [40.84176, -73.8813], [40.84211, -73.88118], [40.84234, -73.88095], [40.84248, -73.88057], [40.84244, -73.88011], [40.84216, -73.87969], [40.84167, -73.87957], [40.8407, -73.87894], [40.84033, -73.8785], [40.83985, -73.8785], [40.8396, -73.87875], [40.83924, -73.87958], [40.83879, -73.88001], [40.83869, -73.88039], [40.83874, -73.88077], [40.83916, -73.88132], [40.83948, -73.88197], [40.8396, -73.88255], [40.83989, -73.88293], [40.84092, -73.88564], [40.84108, -73.88641], [40.84132, -73.88665], [40.84163, -73.88672]]] },
    { "c": [40.83617, -73.91023], "n": 7, "where": "Mount Eden-Claremont (West), Bronx (autour de Webster Avenue)", "rings": [[[40.8351, -73.91361], [40.83629, -73.91219], [40.83661, -73.91202], [40.83687, -73.91169], [40.83789, -73.91108], [40.8384, -73.91097], [40.83869, -73.91056], [40.83871, -73.91001], [40.8385, -73.90959], [40.83776, -73.9093], [40.83747, -73.90894], [40.83698, -73.90876], [40.83602, -73.90802], [40.83593, -73.90782], [40.83605, -73.90752], [40.83846, -73.906], [40.83848, -73.90582], [40.83814, -73.90468], [40.83345, -73.90733], [40.83349, -73.90759], [40.83364, -73.90779], [40.83392, -73.9086], [40.8345, -73.90847], [40.83492, -73.90888], [40.83498, -73.90908], [40.83416, -73.91261], [40.8339, -73.91313], [40.8339, -73.91363], [40.83415, -73.91407], [40.83451, -73.91421], [40.83489, -73.91403]]] },
    { "c": [40.67117, -73.87264], "n": 7, "where": "East New York-City Line, Brooklyn (autour de Chestnut Street)", "rings": [[[40.67332, -73.87411], [40.67385, -73.87441], [40.6743, -73.87417], [40.67451, -73.87346], [40.67494, -73.87263], [40.67534, -73.87214], [40.67541, -73.87177], [40.67536, -73.87145], [40.67522, -73.87117], [40.67497, -73.87097], [40.67444, -73.87101], [40.6734, -73.87077], [40.67294, -73.87046], [40.67221, -73.86949], [40.672, -73.86895], [40.67173, -73.86873], [40.67125, -73.8688], [40.67095, -73.86928], [40.671, -73.86993], [40.67143, -73.87039], [40.6715, -73.87061], [40.67141, -73.87084], [40.6711, -73.87098], [40.67092, -73.87215], [40.67079, -73.87234], [40.67005, -73.87221], [40.66991, -73.87208], [40.66987, -73.87189], [40.67003, -73.87075], [40.66996, -73.87059], [40.66812, -73.87012], [40.66684, -73.87183], [40.6669, -73.87203], [40.66943, -73.8739], [40.67229, -73.8746], [40.6724, -73.87453], [40.67258, -73.87412], [40.6729, -73.87402]]] },
    { "c": [40.82908, -73.87375], "n": 7, "where": "Soundview-Bruckner-Bronx River, Bronx (autour de Westchester Avenue)", "rings": [[[40.82952, -73.8759], [40.83019, -73.87655], [40.83063, -73.87658], [40.83099, -73.87619], [40.83104, -73.87556], [40.83071, -73.87497], [40.83038, -73.87399], [40.83037, -73.87356], [40.83024, -73.87321], [40.82986, -73.87285], [40.82944, -73.87188], [40.82918, -73.87172], [40.82887, -73.87173], [40.82856, -73.87201], [40.82842, -73.87252], [40.8285, -73.87293], [40.82888, -73.87357], [40.82887, -73.87386], [40.82809, -73.87437], [40.82776, -73.87439], [40.8275, -73.87455], [40.82729, -73.87495], [40.82729, -73.87543], [40.82749, -73.87584], [40.82777, -73.87601], [40.82807, -73.876], [40.82836, -73.87581], [40.82898, -73.87575]]] },
    { "c": [40.85283, -73.88454], "n": 7, "where": "Belmont, Bronx (autour de Crotona Avenue)", "rings": [[[40.85448, -73.88569], [40.85501, -73.88588], [40.8554, -73.88563], [40.85558, -73.88504], [40.85539, -73.88446], [40.85491, -73.88416], [40.85468, -73.88389], [40.85449, -73.88347], [40.85428, -73.88328], [40.85397, -73.88323], [40.85359, -73.88344], [40.85322, -73.88348], [40.85269, -73.88332], [40.85208, -73.8829], [40.85197, -73.88268], [40.85197, -73.88192], [40.85164, -73.88148], [40.85126, -73.88143], [40.85091, -73.88171], [40.85079, -73.88201], [40.85076, -73.88249], [40.85045, -73.88338], [40.85011, -73.88397], [40.85011, -73.88445], [40.85031, -73.88484], [40.85058, -73.88501], [40.85101, -73.88498], [40.85251, -73.88549], [40.85296, -73.88582], [40.85351, -73.88567]]] },
    { "c": [40.83226, -73.89725], "n": 7, "where": "Morrisania, Bronx (autour de Prospect Avenue)", "rings": [[[40.8336, -73.90081], [40.83395, -73.90046], [40.83404, -73.89985], [40.83374, -73.89922], [40.83313, -73.89682], [40.83319, -73.89652], [40.83401, -73.89519], [40.83436, -73.8949], [40.83452, -73.89456], [40.83454, -73.89422], [40.83444, -73.89384], [40.83422, -73.89358], [40.83398, -73.89348], [40.83353, -73.89366], [40.83327, -73.89415], [40.83155, -73.89593], [40.83122, -73.89607], [40.83094, -73.89633], [40.8302, -73.89659], [40.82966, -73.89661], [40.82938, -73.89691], [40.82928, -73.8973], [40.82938, -73.89783], [40.82967, -73.89814], [40.82991, -73.8982], [40.83026, -73.89811], [40.83134, -73.89832], [40.83176, -73.8986], [40.83276, -73.90002], [40.83298, -73.9006], [40.83329, -73.90082]]] },
    { "c": [40.67934, -73.91161], "n": 7, "where": "Ocean Hill, Brooklyn (autour de Fulton Street)", "rings": [[[40.6778, -73.91346], [40.67785, -73.91387], [40.67799, -73.91415], [40.67824, -73.91435], [40.67855, -73.91437], [40.67878, -73.91425], [40.67898, -73.91396], [40.67905, -73.9131], [40.67917, -73.9129], [40.68027, -73.91319], [40.68059, -73.91347], [40.6809, -73.91352], [40.68132, -73.91322], [40.68145, -73.91287], [40.68145, -73.91255], [40.68123, -73.91206], [40.68077, -73.91181], [40.67981, -73.91084], [40.6795, -73.91032], [40.67841, -73.91008], [40.67795, -73.91044], [40.67726, -73.91055], [40.67706, -73.91076], [40.67693, -73.91111], [40.67699, -73.91166], [40.67731, -73.91209]]] },
    { "c": [40.68382, -73.87509], "n": 6, "where": "Cypress Hills, Brooklyn (autour de Ridgewood Avenue)", "rings": [[[40.68217, -73.87807], [40.68586, -73.87473], [40.68631, -73.87454], [40.68652, -73.87423], [40.68656, -73.8736], [40.68627, -73.87306], [40.68567, -73.87083], [40.68564, -73.87018], [40.68535, -73.86977], [40.68507, -73.86967], [40.68481, -73.86974], [40.68458, -73.86997], [40.68446, -73.87027], [40.68444, -73.87067], [40.68466, -73.8712], [40.68483, -73.87228], [40.68477, -73.87261], [40.68404, -73.87347], [40.6836, -73.87375], [40.68337, -73.87433], [40.68233, -73.87575], [40.68195, -73.87603], [40.68172, -73.87662], [40.68151, -73.8769], [40.68119, -73.87711], [40.68101, -73.87743], [40.68101, -73.87806], [40.68134, -73.87851], [40.68183, -73.87852]]] },
    { "c": [40.8838, -73.83268], "n": 6, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Bivona Street)", "rings": [[[40.88361, -73.8341], [40.88399, -73.83441], [40.88436, -73.83442], [40.8848, -73.83393], [40.88552, -73.83344], [40.886, -73.83331], [40.8863, -73.83281], [40.88625, -73.83218], [40.88589, -73.83179], [40.88541, -73.83178], [40.88293, -73.83073], [40.88254, -73.83032], [40.882, -73.829], [40.88166, -73.82881], [40.8813, -73.82891], [40.88102, -73.82933], [40.881, -73.82989], [40.88138, -73.83048], [40.88241, -73.83302], [40.88251, -73.83365], [40.88287, -73.83404]]] },
    { "c": [40.78772, -73.9428], "n": 6, "where": "East Harlem (South), Manhattan (autour d'East 102nd Street)", "rings": [[[40.78586, -73.94874], [40.78848, -73.94694], [40.78903, -73.94702], [40.7894, -73.94725], [40.78969, -73.94762], [40.78998, -73.94772], [40.79039, -73.94753], [40.79061, -73.94698], [40.79054, -73.94649], [40.79015, -73.94593], [40.79019, -73.94547], [40.78977, -73.94448], [40.78955, -73.94428], [40.78953, -73.94393], [40.78938, -73.94355], [40.78897, -73.9434], [40.78791, -73.94161], [40.78798, -73.94127], [40.78889, -73.9406], [40.78895, -73.94046], [40.78789, -73.93805], [40.78724, -73.93843], [40.78723, -73.939], [40.78691, -73.9393], [40.78672, -73.9393], [40.78635, -73.93889], [40.78604, -73.93884], [40.78567, -73.93907], [40.78549, -73.93957], [40.78556, -73.94006], [40.7859, -73.94051], [40.78604, -73.9412], [40.78638, -73.94165], [40.78692, -73.94294], [40.78701, -73.94351], [40.78735, -73.94395], [40.78755, -73.94453], [40.78743, -73.94477], [40.78503, -73.94651], [40.78498, -73.94671]]] },
    { "c": [40.66644, -73.90456], "n": 6, "where": "Brownsville, Brooklyn (autour de Dumont Avenue)", "rings": [[[40.66474, -73.90559], [40.66772, -73.90629], [40.6681, -73.90357], [40.66516, -73.9028], [40.66504, -73.90289], [40.66492, -73.9033], [40.66465, -73.90338], [40.66435, -73.90319], [40.6643, -73.90257], [40.66347, -73.90242], [40.66307, -73.90499], [40.6631, -73.90514], [40.66396, -73.90539], [40.66422, -73.90515], [40.66447, -73.90517]]] },
    { "c": [40.8487, -73.90337], "n": 6, "where": "Mount Hope, Bronx (autour d'Anthony Avenue)", "rings": [[[40.84751, -73.90505], [40.84776, -73.90545], [40.84798, -73.90561], [40.84829, -73.90562], [40.84856, -73.90545], [40.84883, -73.90481], [40.85003, -73.90311], [40.85049, -73.90269], [40.85059, -73.90217], [40.85044, -73.90171], [40.85021, -73.90148], [40.84995, -73.90141], [40.84949, -73.90162], [40.84892, -73.90167], [40.84845, -73.90153], [40.84811, -73.90172], [40.84785, -73.90235], [40.84755, -73.90278], [40.84698, -73.90305], [40.84671, -73.90357], [40.84675, -73.90433], [40.84685, -73.90465], [40.84712, -73.90494]]] },
    { "c": [40.57393, -73.99602], "n": 6, "where": "Coney Island-Sea Gate, Brooklyn (autour de Railroad Avenue)", "rings": [[[40.57478, -73.99862], [40.57496, -73.99749], [40.57464, -73.99721], [40.57456, -73.99675], [40.57474, -73.99617], [40.57573, -73.99465], [40.57619, -73.99419], [40.57626, -73.9937], [40.57608, -73.9932], [40.57563, -73.99296], [40.57511, -73.99324], [40.57406, -73.99331], [40.57381, -73.99355], [40.57364, -73.9941], [40.57303, -73.99499], [40.57166, -73.99459], [40.57154, -73.99465], [40.57148, -73.99515], [40.57165, -73.99543], [40.57168, -73.99595], [40.57182, -73.99627], [40.57166, -73.99706], [40.5715, -73.99734], [40.57158, -73.99793], [40.57263, -73.99807], [40.57283, -73.99779], [40.57299, -73.99774], [40.57316, -73.9979], [40.57316, -73.99835], [40.57324, -73.99848], [40.57464, -73.99875]], [[40.57544, -73.99856], [40.57534, -73.99871], [40.57524, -73.99958], [40.5753, -73.99973], [40.57712, -74.00009], [40.57725, -74.00001], [40.57736, -73.99908], [40.5773, -73.99892]]] },
    { "c": [40.69493, -73.97508], "n": 5, "where": "Fort Greene, Brooklyn (autour de North Oxford Walk)", "rings": [[[40.6947, -73.97677], [40.69517, -73.97704], [40.69562, -73.97686], [40.69584, -73.97649], [40.69606, -73.97635], [40.69617, -73.97598], [40.69679, -73.97547], [40.69692, -73.97504], [40.69688, -73.97463], [40.6966, -73.97422], [40.69608, -73.97405], [40.6959, -73.97345], [40.69365, -73.973], [40.69344, -73.97305], [40.69323, -73.97335], [40.69342, -73.97782], [40.69426, -73.978], [40.69441, -73.97693], [40.69451, -73.97678]]] },
    { "c": [40.67431, -73.93853], "n": 5, "where": "Crown Heights (North), Brooklyn (autour de Saint Marks Avenue)", "rings": [[[40.67403, -73.94005], [40.67413, -73.9407], [40.67449, -73.94109], [40.67497, -73.94103], [40.67526, -73.94061], [40.6753, -73.93994], [40.67574, -73.93822], [40.67597, -73.93785], [40.67604, -73.93747], [40.67593, -73.937], [40.67543, -73.93656], [40.67528, -73.93607], [40.67279, -73.9363], [40.67268, -73.93641], [40.67281, -73.93899], [40.67291, -73.9391], [40.6735, -73.93911]]] },
    { "c": [40.67141, -73.91418], "n": 5, "where": "Ocean Hill, Brooklyn (autour de Park Place)", "rings": [[[40.66983, -73.91661], [40.67042, -73.91649], [40.67079, -73.91602], [40.67156, -73.91544], [40.67195, -73.91535], [40.67254, -73.91487], [40.67304, -73.91482], [40.67328, -73.91458], [40.67343, -73.91398], [40.67324, -73.91339], [40.67311, -73.91164], [40.67291, -73.91166], [40.67228, -73.91311], [40.67167, -73.91301], [40.67126, -73.91269], [40.67089, -73.91273], [40.6706, -73.91305], [40.67044, -73.91367], [40.6701, -73.91383], [40.66994, -73.91451], [40.66946, -73.91461], [40.66928, -73.91501], [40.66914, -73.91602], [40.66942, -73.91657]]] },
    { "c": [40.65601, -73.88796], "n": 5, "where": "East New York-New Lots, Brooklyn (autour de Pennsylvania Avenue)", "rings": [[[40.65714, -73.89029], [40.6575, -73.89075], [40.65796, -73.89082], [40.65831, -73.89047], [40.6584, -73.88985], [40.65827, -73.88949], [40.6579, -73.88916], [40.65669, -73.88718], [40.65642, -73.88647], [40.65608, -73.88628], [40.65562, -73.88641], [40.6548, -73.88632], [40.65433, -73.88609], [40.65407, -73.88616], [40.65384, -73.88639], [40.6537, -73.88677], [40.65374, -73.88723], [40.65416, -73.88777], [40.65443, -73.88846], [40.65499, -73.88868], [40.65563, -73.88916], [40.65595, -73.8896], [40.65639, -73.88972]]] },
    { "c": [40.83999, -73.89811], "n": 5, "where": "Claremont Village-Claremont (East), Bronx (autour de Crotona Park West)", "rings": [[[40.83962, -73.8993], [40.83975, -73.89996], [40.83994, -73.90029], [40.84026, -73.90046], [40.84062, -73.90037], [40.84091, -73.89995], [40.84094, -73.89927], [40.84126, -73.89859], [40.8413, -73.89818], [40.84117, -73.89775], [40.84081, -73.89742], [40.84004, -73.89609], [40.83985, -73.89547], [40.83961, -73.89523], [40.8393, -73.89518], [40.83888, -73.89548], [40.83875, -73.89609], [40.83904, -73.89678], [40.83941, -73.8983], [40.83941, -73.8989]]] },
    { "c": [40.73894, -73.86293], "n": 5, "where": "Corona, Queens (autour de 97th Place)", "rings": [[[40.73757, -73.86494], [40.73875, -73.86416], [40.73914, -73.86411], [40.73936, -73.86395], [40.73963, -73.86338], [40.74063, -73.86217], [40.74096, -73.86199], [40.74114, -73.86177], [40.74125, -73.86123], [40.7411, -73.86077], [40.74075, -73.86049], [40.74038, -73.86053], [40.73998, -73.86101], [40.73748, -73.86275], [40.7369, -73.86297], [40.73674, -73.86323], [40.73666, -73.86378], [40.73644, -73.86424], [40.73646, -73.86481], [40.73669, -73.86518], [40.73698, -73.86532], [40.73733, -73.86522]]] },
    { "c": [40.81366, -73.91665], "n": 5, "where": "Mott Haven-Port Morris, Bronx (autour d'East 147th Street)", "rings": [[[40.81411, -73.91743], [40.81431, -73.91629], [40.81473, -73.91592], [40.8149, -73.91543], [40.81477, -73.91482], [40.81435, -73.91452], [40.81404, -73.91457], [40.81341, -73.91504], [40.813, -73.91517], [40.81278, -73.91543], [40.81268, -73.91581], [40.81295, -73.91718], [40.81289, -73.91785], [40.81311, -73.91832], [40.81345, -73.91851], [40.81386, -73.91837], [40.81411, -73.91793]]] },
    { "c": [40.79437, -73.94852], "n": 5, "where": "East Harlem (South), Manhattan (autour de Madison Avenue)", "rings": [[[40.79317, -73.95062], [40.79415, -73.94986], [40.79447, -73.9498], [40.7949, -73.94952], [40.79522, -73.94908], [40.7957, -73.94873], [40.7961, -73.94864], [40.79656, -73.9483], [40.79679, -73.94774], [40.79666, -73.94713], [40.79636, -73.94686], [40.79586, -73.9468], [40.79559, -73.94624], [40.79548, -73.94617], [40.79491, -73.9466], [40.79517, -73.94744], [40.79511, -73.94766], [40.79492, -73.94781], [40.79465, -73.94776], [40.79428, -73.94705], [40.79355, -73.94754], [40.79351, -73.94774], [40.79376, -73.94838], [40.7937, -73.94866], [40.79276, -73.94938], [40.79228, -73.94954], [40.792, -73.95008], [40.79209, -73.95068], [40.79243, -73.95102], [40.79286, -73.951]]] },
    { "c": [40.83344, -73.86213], "n": 5, "where": "Soundview-Bruckner-Bronx River, Bronx (autour de White Plains Road)", "rings": [[[40.83317, -73.86429], [40.8346, -73.86233], [40.8351, -73.86189], [40.83519, -73.86127], [40.83491, -73.86075], [40.83464, -73.86062], [40.83414, -73.86063], [40.83383, -73.86036], [40.83359, -73.86029], [40.83329, -73.86039], [40.83305, -73.86067], [40.83294, -73.86138], [40.83256, -73.8624], [40.83226, -73.86282], [40.83218, -73.8634], [40.83197, -73.8638], [40.83192, -73.86413], [40.8321, -73.8647], [40.83249, -73.86495], [40.83294, -73.86477]]] },
    { "c": [40.85349, -73.89029], "n": 5, "where": "Belmont, Bronx (autour de Bathgate Avenue)", "rings": [[[40.8537, -73.89234], [40.85467, -73.89296], [40.8551, -73.89288], [40.8554, -73.8924], [40.85538, -73.89183], [40.85497, -73.89129], [40.85328, -73.88781], [40.85311, -73.88713], [40.8528, -73.88685], [40.85237, -73.88689], [40.85214, -73.88712], [40.85202, -73.88742], [40.85205, -73.8881], [40.85199, -73.88856], [40.85178, -73.88905], [40.85182, -73.88954], [40.85221, -73.89007], [40.8528, -73.89138], [40.85287, -73.89185], [40.85301, -73.89213], [40.85326, -73.89233]]] },
    { "c": [40.887, -73.85689], "n": 5, "where": "Williamsbridge-Olinville, Bronx", "rings": [[[40.88657, -73.85991], [40.88769, -73.85807], [40.88812, -73.85766], [40.88826, -73.85699], [40.88877, -73.85581], [40.88904, -73.85551], [40.88916, -73.85523], [40.88916, -73.85473], [40.88873, -73.85384], [40.88867, -73.85322], [40.88853, -73.85295], [40.88828, -73.85275], [40.88791, -73.85274], [40.8876, -73.85302], [40.88743, -73.8537], [40.88567, -73.85732], [40.8854, -73.8576], [40.88524, -73.85793], [40.88523, -73.85834], [40.88538, -73.85879], [40.88542, -73.85926], [40.88533, -73.8599], [40.88547, -73.86034], [40.88576, -73.8606], [40.88613, -73.86061], [40.88643, -73.86034]]] },
    { "c": [40.81684, -73.88817], "n": 5, "where": "Hunts Point, Bronx (autour de Lafayette Avenue)", "rings": [[[40.81776, -73.88959], [40.81844, -73.88978], [40.81879, -73.88924], [40.81911, -73.88915], [40.81918, -73.88858], [40.81873, -73.88842], [40.81838, -73.88812], [40.81798, -73.88807], [40.81736, -73.88749], [40.81646, -73.88595], [40.81634, -73.88547], [40.81614, -73.88518], [40.81578, -73.88504], [40.81539, -73.88523], [40.81519, -73.88564], [40.81519, -73.88621], [40.81503, -73.88691], [40.81476, -73.88748], [40.81476, -73.88782], [40.8149, -73.88818], [40.8154, -73.88854], [40.81592, -73.88913], [40.81614, -73.88961], [40.81639, -73.88981], [40.81665, -73.88984], [40.81704, -73.88964]]] },
    { "c": [40.87463, -73.85034], "n": 5, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Boston Road)", "rings": [[[40.87425, -73.85337], [40.87528, -73.85193], [40.87569, -73.85164], [40.8763, -73.85046], [40.87627, -73.84996], [40.87595, -73.84949], [40.87566, -73.84866], [40.87559, -73.84803], [40.87542, -73.84776], [40.87516, -73.8476], [40.87478, -73.84765], [40.87447, -73.84803], [40.8744, -73.84874], [40.87333, -73.85241], [40.87301, -73.85304], [40.8731, -73.85366], [40.8735, -73.85402], [40.87397, -73.8539]]] },
    { "c": [40.82362, -73.89159], "n": 5, "where": "Longwood, Bronx (autour de Westchester Avenue)", "rings": [[[40.82459, -73.89387], [40.82481, -73.89446], [40.82519, -73.8947], [40.8256, -73.89457], [40.82586, -73.89411], [40.82584, -73.89357], [40.82555, -73.89307], [40.82528, -73.89222], [40.82526, -73.89168], [40.82511, -73.89135], [40.82485, -73.89114], [40.82445, -73.89108], [40.82271, -73.89], [40.82227, -73.88954], [40.82195, -73.88952], [40.82164, -73.88974], [40.82146, -73.89024], [40.82157, -73.89111], [40.82142, -73.89172], [40.8216, -73.89231], [40.82199, -73.89256], [40.82246, -73.89241], [40.82345, -73.8925], [40.8238, -73.89273]]] },
    { "c": [40.84005, -73.91657], "n": 5, "where": "Mount Eden-Claremont (West), Bronx (autour de Grand Concourse)", "rings": [[[40.84109, -73.9184], [40.84157, -73.91861], [40.84198, -73.91842], [40.84221, -73.91785], [40.84207, -73.91726], [40.84163, -73.91689], [40.83939, -73.91377], [40.83907, -73.91308], [40.83859, -73.91296], [40.83803, -73.91336], [40.83784, -73.91369], [40.83779, -73.91402], [40.83798, -73.91466], [40.83791, -73.91541], [40.83805, -73.91586], [40.83849, -73.91622], [40.83957, -73.91771], [40.8397, -73.91813], [40.83989, -73.91837], [40.84022, -73.91851], [40.84062, -73.91837]]] },
    { "c": [40.82319, -73.92556], "n": 5, "where": "Concourse-Concourse Village, Bronx (autour de Walton Avenue)", "rings": [[[40.82377, -73.9273], [40.82416, -73.92765], [40.82463, -73.92753], [40.82491, -73.92701], [40.82481, -73.92638], [40.82443, -73.92598], [40.82419, -73.92552], [40.82381, -73.92529], [40.82273, -73.92394], [40.82245, -73.92335], [40.82207, -73.92317], [40.82171, -73.92331], [40.8215, -73.92362], [40.82143, -73.92401], [40.82165, -73.92467], [40.82176, -73.92543], [40.82199, -73.9257], [40.82237, -73.92584], [40.82364, -73.92704]]] },
    { "c": [40.85409, -73.91137], "n": 5, "where": "University Heights (South)-Morris Heights, Bronx (autour de Grand Avenue)", "rings": [[[40.85461, -73.91302], [40.8549, -73.91345], [40.85524, -73.91359], [40.85559, -73.91345], [40.85583, -73.91307], [40.85585, -73.91253], [40.85556, -73.91197], [40.85543, -73.91149], [40.85543, -73.91096], [40.85531, -73.91067], [40.85506, -73.91043], [40.85459, -73.91038], [40.85359, -73.90985], [40.85317, -73.90941], [40.85288, -73.90887], [40.85276, -73.90836], [40.85253, -73.90809], [40.85217, -73.90799], [40.85184, -73.90817], [40.85163, -73.90857], [40.85163, -73.90905], [40.85197, -73.90964], [40.85238, -73.91081], [40.85239, -73.91123], [40.85252, -73.91158], [40.85277, -73.91183], [40.85316, -73.91193]]] },
    { "c": [40.67885, -73.88601], "n": 4, "where": "Cypress Hills, Brooklyn (autour de Cleveland Street)", "rings": [[[40.6787, -73.8874], [40.679, -73.88764], [40.6793, -73.8877], [40.67958, -73.88756], [40.67979, -73.88727], [40.67987, -73.88657], [40.68009, -73.8859], [40.68037, -73.88549], [40.68045, -73.88496], [40.68071, -73.8844], [40.68067, -73.88391], [40.68039, -73.8835], [40.6801, -73.8834], [40.67979, -73.8835], [40.67944, -73.88401], [40.67758, -73.88558], [40.67714, -73.88575], [40.67693, -73.88604], [40.67688, -73.88667], [40.67718, -73.88717], [40.67747, -73.88727], [40.67782, -73.88719]]] },
    { "c": [40.71252, -73.98179], "n": 4, "where": "Lower East Side, Manhattan (autour de Madison Street)", "rings": [[[40.71332, -73.98343], [40.71346, -73.9832], [40.71404, -73.98309], [40.71417, -73.98198], [40.7141, -73.98184], [40.71372, -73.98166], [40.71359, -73.98129], [40.71366, -73.97993], [40.71339, -73.97949], [40.71305, -73.97943], [40.71279, -73.97972], [40.71225, -73.97974], [40.71216, -73.98039], [40.71206, -73.98057], [40.71157, -73.98056], [40.71146, -73.98065], [40.71125, -73.98353], [40.71136, -73.9837], [40.71315, -73.98394], [40.71327, -73.98383]]] },
    { "c": [40.88707, -73.84737], "n": 4, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Laconia Avenue)", "rings": [[[40.88647, -73.84863], [40.88693, -73.84841], [40.88721, -73.84812], [40.88765, -73.84796], [40.88823, -73.84706], [40.88869, -73.84675], [40.88887, -73.84616], [40.88868, -73.84558], [40.88831, -73.84535], [40.88795, -73.84544], [40.88759, -73.84598], [40.88673, -73.8468], [40.88634, -73.84695], [40.88604, -73.84729], [40.88567, -73.84741], [40.88544, -73.84767], [40.88534, -73.84829], [40.88561, -73.84883], [40.88608, -73.84895]]] },
    { "c": [40.83057, -73.93799], "n": 4, "where": "Harlem (North), Manhattan (autour de West 155th Street)", "rings": [[[40.82944, -73.93962], [40.83001, -73.93941], [40.83024, -73.93982], [40.83037, -73.93985], [40.83287, -73.93803], [40.83288, -73.93784], [40.83184, -73.93545], [40.8317, -73.93544], [40.83162, -73.9356], [40.83179, -73.93629], [40.83148, -73.93659], [40.83131, -73.93657], [40.83076, -73.93614], [40.82951, -73.93702], [40.82936, -73.93701], [40.82903, -73.93674], [40.82877, -73.93671], [40.8282, -73.93705], [40.82798, -73.93731], [40.82788, -73.93787], [40.8281, -73.93842], [40.82851, -73.93867], [40.82873, -73.93893], [40.82889, -73.93933], [40.82912, -73.93956]]] },
    { "c": [40.66229, -73.91078], "n": 4, "where": "Brownsville, Brooklyn (autour de Livonia Avenue)", "rings": [[[40.66282, -73.91174], [40.66324, -73.91176], [40.66361, -73.91137], [40.66367, -73.9108], [40.66341, -73.91029], [40.66312, -73.91015], [40.66272, -73.91022], [40.66206, -73.91006], [40.66158, -73.90975], [40.66123, -73.90985], [40.661, -73.91011], [40.6609, -73.91073], [40.66117, -73.91127], [40.66145, -73.9114], [40.66185, -73.91133], [40.66251, -73.9115]]] },
    { "c": [40.68317, -73.90936], "n": 4, "where": "Bushwick (East), Brooklyn", "rings": [[[40.68399, -73.91171], [40.68432, -73.91227], [40.68478, -73.9124], [40.68518, -73.91205], [40.68528, -73.91143], [40.68515, -73.91106], [40.68488, -73.91076], [40.68472, -73.9103], [40.68436, -73.90997], [40.68362, -73.90867], [40.6834, -73.908], [40.68294, -73.90775], [40.68245, -73.90798], [40.68179, -73.90788], [40.68147, -73.9081], [40.68128, -73.90868], [40.68146, -73.90927], [40.68196, -73.90958]]] },
    { "c": [40.68967, -73.94585], "n": 4, "where": "Bedford-Stuyvesant (West), Brooklyn (autour de Lexington Avenue)", "rings": [[[40.69061, -73.94747], [40.69102, -73.94773], [40.69143, -73.94765], [40.69172, -73.94724], [40.69176, -73.94675], [40.69159, -73.94634], [40.69117, -73.94603], [40.6905, -73.94515], [40.69032, -73.94467], [40.69008, -73.94443], [40.68978, -73.94437], [40.68955, -73.94447], [40.6892, -73.9449], [40.68837, -73.94548], [40.68787, -73.94564], [40.68763, -73.94602], [40.68763, -73.94665], [40.68797, -73.9471], [40.68822, -73.94716], [40.68859, -73.94707]]] },
    { "c": [40.81675, -73.90527], "n": 4, "where": "Melrose, Bronx (autour d'Union Avenue)", "rings": [[[40.81777, -73.90745], [40.818, -73.908], [40.81839, -73.90824], [40.81884, -73.90806], [40.81906, -73.90757], [40.81904, -73.90717], [40.81879, -73.90667], [40.81834, -73.90469], [40.81835, -73.90421], [40.81825, -73.90383], [40.81797, -73.90353], [40.81749, -73.90349], [40.8162, -73.90287], [40.81579, -73.90248], [40.81553, -73.90245], [40.81525, -73.90258], [40.81502, -73.90295], [40.81497, -73.90334], [40.81507, -73.90372], [40.81536, -73.90413], [40.8153, -73.90455], [40.81543, -73.90522], [40.81566, -73.90542], [40.81577, -73.90527], [40.81594, -73.90524], [40.8161, -73.90548], [40.81601, -73.90579], [40.81584, -73.90583], [40.81569, -73.90573], [40.81558, -73.90596], [40.81601, -73.90803], [40.81613, -73.9081], [40.81636, -73.90801], [40.81713, -73.90681], [40.81732, -73.90687]]] },
    { "c": [40.85345, -73.90395], "n": 4, "where": "Mount Hope, Bronx (autour de Creston Avenue)", "rings": [[[40.85335, -73.90509], [40.85382, -73.90556], [40.85425, -73.90558], [40.85462, -73.90517], [40.85466, -73.90456], [40.85445, -73.90414], [40.85398, -73.90392], [40.85365, -73.9035], [40.85354, -73.90287], [40.85336, -73.90254], [40.85309, -73.90237], [40.85278, -73.90238], [40.85241, -73.90278], [40.85236, -73.90341], [40.85272, -73.90401], [40.85288, -73.90478], [40.85308, -73.905]]] },
    { "c": [40.82871, -73.90069], "n": 4, "where": "Morrisania, Bronx (autour d'Union Avenue)", "rings": [[[40.82897, -73.90235], [40.82919, -73.90279], [40.8295, -73.90301], [40.82987, -73.90297], [40.83015, -73.90267], [40.83025, -73.90205], [40.82993, -73.90134], [40.82989, -73.90066], [40.82971, -73.90034], [40.82935, -73.90011], [40.82846, -73.89896], [40.82818, -73.89835], [40.82786, -73.89818], [40.82754, -73.89824], [40.8273, -73.89848], [40.82717, -73.89885], [40.8273, -73.89962], [40.82718, -73.9003], [40.82723, -73.90069], [40.82746, -73.90106], [40.82786, -73.90124]]] },
    { "c": [40.84662, -73.92239], "n": 4, "where": "University Heights (South)-Morris Heights, Bronx", "rings": [[[40.84615, -73.92401], [40.84761, -73.92326], [40.84808, -73.92241], [40.84817, -73.92187], [40.84799, -73.92137], [40.84768, -73.92115], [40.84725, -73.92114], [40.84692, -73.92067], [40.84632, -73.92137], [40.84568, -73.92124], [40.84529, -73.92149], [40.84512, -73.9219], [40.84516, -73.92238], [40.84553, -73.9229], [40.84601, -73.92397]]] },
    { "c": [40.60187, -73.75228], "n": 4, "where": "Far Rockaway-Bayswater, Queens (autour de Cornaga Avenue)", "rings": [[[40.60235, -73.75364], [40.60317, -73.75461], [40.60365, -73.75461], [40.60399, -73.75417], [40.604, -73.75353], [40.60382, -73.75321], [40.60341, -73.75297], [40.60172, -73.75103], [40.6014, -73.75043], [40.60104, -73.75029], [40.60066, -73.75047], [40.60038, -73.75119], [40.60006, -73.75145], [40.59988, -73.75177], [40.59984, -73.75218], [40.59997, -73.75261], [40.60028, -73.75289], [40.60075, -73.75288], [40.60173, -73.75324], [40.602, -73.7535]]] },
    { "c": [40.87133, -73.86721], "n": 4, "where": "Williamsbridge-Olinville, Bronx", "rings": [[[40.87111, -73.86869], [40.87215, -73.86797], [40.87262, -73.86786], [40.87288, -73.86753], [40.87296, -73.86706], [40.87277, -73.86646], [40.87276, -73.86591], [40.87246, -73.86541], [40.87222, -73.86531], [40.87192, -73.86537], [40.87155, -73.86576], [40.87038, -73.86639], [40.86991, -73.86645], [40.86961, -73.86681], [40.86956, -73.86746], [40.86992, -73.86803], [40.86998, -73.8685], [40.87014, -73.86884], [40.87039, -73.86904], [40.87065, -73.86907], [40.87092, -73.86894]]] },
    { "c": [40.69837, -73.80643], "n": 4, "where": "Jamaica, Queens (autour de Sutphin Boulevard)", "rings": [[[40.69788, -73.80695], [40.69865, -73.80753], [40.69906, -73.8074], [40.69932, -73.80696], [40.6993, -73.80639], [40.69906, -73.80602], [40.69809, -73.80534], [40.69759, -73.80534], [40.69726, -73.80579], [40.69726, -73.80642], [40.6975, -73.80679]]] },
    { "c": [40.63063, -73.88553], "n": 4, "where": "Canarsie, Brooklyn", "rings": [[[40.63128, -73.88773], [40.63155, -73.88826], [40.63188, -73.88845], [40.63225, -73.88835], [40.63253, -73.88795], [40.63258, -73.88755], [40.63247, -73.88705], [40.63253, -73.88515], [40.63269, -73.88453], [40.63254, -73.88399], [40.6323, -73.88375], [40.63205, -73.88369], [40.63157, -73.8839], [40.62973, -73.88402], [40.62931, -73.88387], [40.62892, -73.88406], [40.62869, -73.88463], [40.62884, -73.88523], [40.62936, -73.88559], [40.63017, -73.88649], [40.63042, -73.88699], [40.63083, -73.88723]]] },
    { "c": [40.57713, -74.00161], "n": 3, "where": "Coney Island-Sea Gate, Brooklyn (autour de Neptune Avenue)", "rings": [[[40.57753, -74.003], [40.57761, -74.00127], [40.57779, -74.0008], [40.57781, -74.0004], [40.57753, -73.99988], [40.57706, -73.99976], [40.57675, -73.99998], [40.57659, -74.00034], [40.57663, -74.00107], [40.57652, -74.00202], [40.57633, -74.00254], [40.57637, -74.00301], [40.57671, -74.00346], [40.5772, -74.00345]]] },
    { "c": [40.66015, -73.8924], "n": 3, "where": "East New York-New Lots, Brooklyn", "rings": [[[40.66068, -73.89451], [40.6611, -73.89321], [40.66147, -73.8927], [40.66147, -73.89206], [40.66129, -73.89174], [40.661, -73.89152], [40.66028, -73.89038], [40.66001, -73.88969], [40.65973, -73.88952], [40.65936, -73.88957], [40.65908, -73.88988], [40.65898, -73.8904], [40.65922, -73.89106], [40.65962, -73.89356], [40.65961, -73.89431], [40.6599, -73.89472], [40.66032, -73.8948]]] },
    { "c": [40.81086, -73.937], "n": 3, "where": "East Harlem (North), Manhattan (autour de Madison Avenue)", "rings": [[[40.80994, -73.93818], [40.81052, -73.93829], [40.81079, -73.9389], [40.81092, -73.93897], [40.81236, -73.93788], [40.81208, -73.93702], [40.81227, -73.9365], [40.81154, -73.9349], [40.81053, -73.93515], [40.80963, -73.9358], [40.80929, -73.93623], [40.80925, -73.93684], [40.80953, -73.93737], [40.80966, -73.93788]]] },
    { "c": [40.66236, -73.92711], "n": 3, "where": "East Flatbush-Remsen Village, Brooklyn (autour de Rutland Road)", "rings": [[[40.6622, -73.92804], [40.66297, -73.9276], [40.66315, -73.92703], [40.66297, -73.92644], [40.66253, -73.92619], [40.66175, -73.92657], [40.66159, -73.92683], [40.66152, -73.9272], [40.6616, -73.92761], [40.66186, -73.92795]]] },
    { "c": [40.66622, -73.89906], "n": 3, "where": "East New York (North), Brooklyn (autour de Hinsdale Street)", "rings": [[[40.66681, -73.90058], [40.667, -73.89911], [40.66646, -73.89797], [40.66637, -73.8973], [40.666, -73.8969], [40.66552, -73.89697], [40.66527, -73.8973], [40.66519, -73.89777], [40.66544, -73.89844], [40.66567, -73.89978], [40.66562, -73.90021], [40.6657, -73.9006], [40.66606, -73.90099], [40.66649, -73.90097]]] },
    { "c": [40.83519, -73.87003], "n": 3, "where": "Soundview-Bruckner-Bronx River, Bronx", "rings": [[[40.83421, -73.87032], [40.83458, -73.87086], [40.83466, -73.87143], [40.83496, -73.87179], [40.8354, -73.87182], [40.83576, -73.87143], [40.83584, -73.87096], [40.83569, -73.87043], [40.83566, -73.8696], [40.83577, -73.86893], [40.83567, -73.86855], [40.83545, -73.86829], [40.83497, -73.86822], [40.8346, -73.86862], [40.8345, -73.86912], [40.83424, -73.86949], [40.83414, -73.86987]]] },
    { "c": [40.69576, -73.9187], "n": 3, "where": "Bushwick (East), Brooklyn (autour de Grove Street)", "rings": [[[40.69523, -73.91919], [40.69535, -73.91969], [40.6956, -73.92002], [40.69591, -73.92012], [40.69624, -73.91998], [40.69646, -73.91967], [40.6966, -73.91905], [40.69701, -73.91851], [40.69706, -73.91812], [40.69696, -73.91774], [40.69662, -73.9174], [40.69611, -73.91743], [40.69561, -73.91728], [40.69518, -73.91698], [40.69471, -73.9171], [40.69445, -73.91754], [40.69445, -73.91804], [40.69457, -73.91832], [40.69492, -73.91864]]] },
    { "c": [40.65365, -73.9628], "n": 3, "where": "Flatbush, Brooklyn (autour de Woodruff Avenue)", "rings": [[[40.6535, -73.96359], [40.6545, -73.96385], [40.65492, -73.96355], [40.65507, -73.96295], [40.65484, -73.96238], [40.65456, -73.96221], [40.65416, -73.96221], [40.6538, -73.96198], [40.65336, -73.962], [40.65289, -73.9617], [40.65257, -73.96176], [40.6523, -73.96205], [40.6522, -73.96267], [40.65247, -73.96321], [40.65275, -73.96334], [40.65312, -73.9633]]] },
    { "c": [40.83446, -73.87742], "n": 3, "where": "West Farms, Bronx", "rings": [[[40.83503, -73.8795], [40.83542, -73.87902], [40.83584, -73.87879], [40.83604, -73.8784], [40.83606, -73.878], [40.83592, -73.87751], [40.83624, -73.87656], [40.83616, -73.87528], [40.83606, -73.87517], [40.83369, -73.8746], [40.83361, -73.87472], [40.83351, -73.87548], [40.83374, -73.87578], [40.83375, -73.87606], [40.83315, -73.87664], [40.83288, -73.87672], [40.8328, -73.87728], [40.83331, -73.8775], [40.83349, -73.87772], [40.83381, -73.87892], [40.83383, -73.8795], [40.83403, -73.8799], [40.83431, -73.88007], [40.83461, -73.88005], [40.83487, -73.87984]]] },
    { "c": [40.63758, -73.89712], "n": 3, "where": "Canarsie, Brooklyn (autour d'Avenue L)", "rings": [[[40.63727, -73.89868], [40.63793, -73.89775], [40.6381, -73.89721], [40.63857, -73.89647], [40.63889, -73.89623], [40.63907, -73.89591], [40.63907, -73.89528], [40.63874, -73.89483], [40.63837, -73.89478], [40.63805, -73.895], [40.63782, -73.89563], [40.63734, -73.89637], [40.63699, -73.89665], [40.6368, -73.8971], [40.63652, -73.89737], [40.63637, -73.89772], [40.63642, -73.89835], [40.63679, -73.89875]]] },
    { "c": [40.83356, -73.92732], "n": 3, "where": "Highbridge, Bronx (autour de Woodycrest Avenue)", "rings": [[[40.83363, -73.9283], [40.83385, -73.92874], [40.83412, -73.92896], [40.83448, -73.92896], [40.83475, -73.92874], [40.8349, -73.92841], [40.83492, -73.92807], [40.83458, -73.92695], [40.83429, -73.92663], [40.83387, -73.92658], [40.83349, -73.92636], [40.83308, -73.92593], [40.83282, -73.9259], [40.83255, -73.92603], [40.83227, -73.92655], [40.83236, -73.92717], [40.83259, -73.92745], [40.83293, -73.92759]]] },
    { "c": [40.67682, -73.89205], "n": 3, "where": "East New York (North), Brooklyn (autour d'Atlantic Avenue)", "rings": [[[40.67718, -73.89323], [40.67754, -73.89376], [40.67797, -73.89384], [40.67837, -73.89348], [40.67846, -73.89286], [40.67824, -73.89239], [40.67777, -73.89214], [40.67595, -73.89033], [40.67564, -73.88982], [40.67524, -73.88968], [40.67486, -73.88992], [40.67467, -73.8905], [40.67485, -73.89109], [40.67532, -73.8914], [40.6757, -73.89184], [40.67601, -73.89241], [40.67645, -73.89258]]] },
    { "c": [40.84464, -73.89339], "n": 3, "where": "Tremont, Bronx", "rings": [[[40.84431, -73.89528], [40.84519, -73.89353], [40.84552, -73.89324], [40.84568, -73.8929], [40.84564, -73.89227], [40.84527, -73.89186], [40.84483, -73.89189], [40.84444, -73.89242], [40.84386, -73.89272], [40.84371, -73.89307], [40.84362, -73.89384], [40.84338, -73.89419], [40.84328, -73.89457], [40.84342, -73.89517], [40.84385, -73.89547]]] },
    { "c": [40.82252, -73.91848], "n": 3, "where": "Concourse-Concourse Village, Bronx", "rings": [[[40.82178, -73.92082], [40.82221, -73.92026], [40.82303, -73.9201], [40.82331, -73.91976], [40.82385, -73.91944], [40.82398, -73.91899], [40.82449, -73.91866], [40.82442, -73.91792], [40.82503, -73.91696], [40.82509, -73.9166], [40.82582, -73.91547], [40.82578, -73.9151], [40.82597, -73.91463], [40.82562, -73.9142], [40.82546, -73.91419], [40.82515, -73.91466], [40.82526, -73.91521], [40.82487, -73.91586], [40.8248, -73.91614], [40.82461, -73.91631], [40.82354, -73.91794], [40.82337, -73.91796], [40.82325, -73.91784], [40.82283, -73.91662], [40.82194, -73.91701], [40.82153, -73.91666], [40.82122, -73.91659], [40.82079, -73.9169], [40.82056, -73.91768], [40.81939, -73.91828], [40.82021, -73.92147]]] },
    { "c": [40.86925, -73.9018], "n": 3, "where": "Kingsbridge Heights-Van Cortlandt Village, Bronx (autour d'Eames Place)", "rings": [[[40.86945, -73.90324], [40.86995, -73.90181], [40.87034, -73.9013], [40.87039, -73.90091], [40.87031, -73.90058], [40.87015, -73.90033], [40.86989, -73.90017], [40.86939, -73.90023], [40.86877, -73.89991], [40.86841, -73.90001], [40.86816, -73.90034], [40.86808, -73.90073], [40.86829, -73.90143], [40.86838, -73.90229], [40.8683, -73.90284], [40.86838, -73.90317], [40.86869, -73.90354], [40.86911, -73.90357]]] },
    { "c": [40.81614, -73.90779], "n": 3, "where": "Melrose, Bronx (autour de Jackson Avenue)", "rings": [[[40.81583, -73.91024], [40.81605, -73.90994], [40.81727, -73.90943], [40.81747, -73.90897], [40.81861, -73.9085], [40.81869, -73.90837], [40.81842, -73.90712], [40.81819, -73.90681], [40.81821, -73.9063], [40.81809, -73.90621], [40.81777, -73.9063], [40.81761, -73.90613], [40.81761, -73.90588], [40.81793, -73.90517], [40.81778, -73.90438], [40.8175, -73.9042], [40.8173, -73.90371], [40.81532, -73.90442], [40.81546, -73.90528], [40.81566, -73.90542], [40.81579, -73.90526], [40.81605, -73.90522], [40.81622, -73.90551], [40.81607, -73.90584], [40.81569, -73.90573], [40.81559, -73.90592], [40.81571, -73.90673], [40.81541, -73.90717], [40.81531, -73.90755], [40.81542, -73.90815], [40.81543, -73.90912], [40.81528, -73.90928], [40.81354, -73.90991], [40.81345, -73.91008], [40.8136, -73.91087], [40.81373, -73.91097]]] },
    { "c": [40.82545, -73.95117], "n": 3, "where": "Hamilton Heights-Sugar Hill, Manhattan (autour de Broadway)", "rings": [[[40.82439, -73.95288], [40.82531, -73.95202], [40.82575, -73.9519], [40.82607, -73.95146], [40.82661, -73.95106], [40.82717, -73.95084], [40.8274, -73.95027], [40.82725, -73.94967], [40.8269, -73.94939], [40.82652, -73.94944], [40.82613, -73.94993], [40.82559, -73.95032], [40.82515, -73.95044], [40.82483, -73.95088], [40.82435, -73.95123], [40.82392, -73.95135], [40.82366, -73.95168], [40.82361, -73.95231], [40.82391, -73.95281]]] },
    { "c": [40.79743, -73.94303], "n": 3, "where": "East Harlem (North), Manhattan", "rings": [[[40.79543, -73.94207], [40.79661, -73.94486], [40.79672, -73.94495], [40.79849, -73.94368], [40.79856, -73.9435], [40.79835, -73.94298], [40.79836, -73.94275], [40.79858, -73.9424], [40.79885, -73.94221], [40.79922, -73.94213], [40.79945, -73.9419], [40.7996, -73.94144], [40.79952, -73.94097], [40.79921, -73.9406], [40.79879, -73.94057], [40.79833, -73.94109], [40.79765, -73.94139], [40.79722, -73.94184], [40.79704, -73.94174], [40.79679, -73.94108], [40.79665, -73.941], [40.79549, -73.94184]]] },
    { "c": [40.83422, -73.90535], "n": 3, "where": "Claremont Village-Claremont (East), Bronx (autour de Washington Avenue)", "rings": [[[40.83278, -73.90512], [40.83339, -73.90697], [40.83351, -73.90707], [40.83563, -73.90589], [40.83571, -73.90572], [40.83505, -73.90366], [40.83492, -73.90356], [40.83282, -73.90494]]] },
    { "c": [40.64087, -73.94857], "n": 3, "where": "East Flatbush-Erasmus, Brooklyn (autour de Nostrand Avenue)", "rings": [[[40.64144, -73.94988], [40.64152, -73.94877], [40.64124, -73.94822], [40.64105, -73.94703], [40.64065, -73.94669], [40.64018, -73.94681], [40.63995, -73.94718], [40.6399, -73.94757], [40.64015, -73.94824], [40.64029, -73.94901], [40.64027, -73.94964], [40.64037, -73.94995], [40.6407, -73.95028], [40.64112, -73.95025]]] },
    { "c": [40.83222, -73.90705], "n": 3, "where": "Claremont Village-Claremont (East), Bronx", "rings": [[[40.8323, -73.90847], [40.83251, -73.90743], [40.83285, -73.90743], [40.83335, -73.90715], [40.83341, -73.90697], [40.83307, -73.90594], [40.83278, -73.90591], [40.83247, -73.90562], [40.83215, -73.90556], [40.83187, -73.90569], [40.83166, -73.906], [40.83161, -73.9067], [40.83144, -73.90728], [40.83119, -73.90771], [40.83115, -73.90819], [40.83143, -73.90871], [40.8319, -73.90883]]] },
    { "c": [40.66041, -73.90671], "n": 3, "where": "Brownsville, Brooklyn (autour de Newport Street)", "rings": [[[40.65926, -73.90837], [40.66118, -73.90706], [40.66176, -73.90686], [40.66199, -73.9063], [40.66186, -73.90569], [40.66161, -73.90544], [40.6613, -73.90539], [40.66081, -73.90571], [40.66, -73.90596], [40.65957, -73.90592], [40.6593, -73.90608], [40.65902, -73.90667], [40.6587, -73.90706], [40.65824, -73.9074], [40.65809, -73.90793], [40.6582, -73.9084], [40.65854, -73.90873], [40.65895, -73.9087]]] },
    { "c": [40.64936, -73.88473], "n": 3, "where": "Spring Creek-Starrett City, Brooklyn", "rings": [[[40.64857, -73.88669], [40.65023, -73.88533], [40.65061, -73.88523], [40.65081, -73.88505], [40.651, -73.88447], [40.65082, -73.88388], [40.65049, -73.88365], [40.65007, -73.8837], [40.64959, -73.88357], [40.64913, -73.88326], [40.64887, -73.88329], [40.64862, -73.88349], [40.64848, -73.88377], [40.6484, -73.88425], [40.64782, -73.88548], [40.64748, -73.88586], [40.64738, -73.8863], [40.64752, -73.88683], [40.64788, -73.88712], [40.6483, -73.88704]]] },
    { "c": [40.81054, -73.94355], "n": 3, "where": "Harlem (North), Manhattan", "rings": [[[40.80957, -73.94511], [40.8102, -73.94447], [40.81062, -73.94435], [40.81093, -73.94394], [40.81142, -73.94358], [40.81177, -73.94351], [40.81202, -73.94331], [40.81221, -73.94273], [40.81203, -73.94214], [40.81171, -73.94191], [40.81133, -73.94196], [40.81094, -73.94244], [40.81045, -73.94278], [40.81003, -73.94289], [40.8097, -73.94333], [40.8091, -73.94358], [40.80884, -73.94391], [40.80879, -73.94455], [40.80909, -73.94504]]] },
    { "c": [40.76353, -73.99693], "n": 3, "where": "Hell's Kitchen, Manhattan", "rings": [[[40.76362, -73.99854], [40.76385, -73.99917], [40.76428, -73.99941], [40.76473, -73.99917], [40.76492, -73.99859], [40.76484, -73.99818], [40.76451, -73.99776], [40.76345, -73.99525], [40.76331, -73.99457], [40.76298, -73.99425], [40.7626, -73.99425], [40.7623, -73.99452], [40.76216, -73.99497], [40.76249, -73.99624], [40.76247, -73.99694], [40.76262, -73.99727], [40.76298, -73.99755]]] },
    { "c": [40.87009, -73.85197], "n": 3, "where": "Pelham Gardens, Bronx", "rings": [[[40.86956, -73.85311], [40.87094, -73.85214], [40.87134, -73.8521], [40.8716, -73.85189], [40.87179, -73.85131], [40.87161, -73.85072], [40.87134, -73.8505], [40.87097, -73.85051], [40.87054, -73.85095], [40.86964, -73.85146], [40.86921, -73.85152], [40.86892, -73.85183], [40.86882, -73.85245], [40.86909, -73.85299]]] },
    { "c": [40.58858, -73.80918], "n": 3, "where": "Rockaway Beach-Arverne-Edgemere, Queens (autour de Rockaway Beach Boulevard)", "rings": [[[40.58759, -73.81138], [40.5891, -73.81138], [40.58983, -73.81033], [40.59002, -73.80937], [40.5899, -73.80749], [40.58875, -73.80732], [40.5884, -73.80664], [40.58801, -73.80645], [40.58765, -73.80659], [40.5874, -73.80703], [40.58745, -73.80776], [40.58726, -73.80849], [40.58732, -73.80903], [40.58723, -73.80987], [40.58703, -73.81055], [40.5871, -73.81094], [40.58731, -73.81125]]] },
    { "c": [40.59529, -73.93945], "n": 3, "where": "Sheepshead Bay-Manhattan Beach-Gerritsen Beach, Brooklyn (autour de Nostrand Avenue)", "rings": [[[40.59741, -73.94198], [40.59783, -73.94146], [40.59823, -73.9415], [40.59834, -73.94139], [40.59864, -73.93876], [40.59859, -73.9386], [40.59423, -73.93774], [40.5941, -73.93781], [40.59379, -73.94048], [40.59384, -73.94065], [40.59635, -73.94116], [40.59667, -73.94183], [40.597, -73.94206]]] },
    { "c": [40.66879, -73.93282], "n": 3, "where": "Crown Heights (South), Brooklyn (autour d'Eastern Parkway)", "rings": [[[40.66813, -73.93441], [40.66965, -73.93328], [40.67022, -73.93306], [40.67045, -73.93249], [40.6703, -73.93189], [40.66988, -73.93159], [40.66933, -73.93181], [40.66894, -73.93168], [40.66864, -73.93174], [40.6684, -73.93198], [40.66821, -73.93242], [40.66703, -73.93362], [40.66698, -73.93425], [40.66728, -73.93475], [40.66776, -73.93482]]] },
    { "c": [40.66959, -73.92969], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Lincoln Place)", "rings": [[[40.66866, -73.93056], [40.6701, -73.93026], [40.67046, -73.9304], [40.67077, -73.93033], [40.6711, -73.92988], [40.6711, -73.92925], [40.67086, -73.92888], [40.67053, -73.92874], [40.67005, -73.92896], [40.66913, -73.92905], [40.66867, -73.92891], [40.66834, -73.92909], [40.66811, -73.92965], [40.66824, -73.93026]]] },
    { "c": [40.8349, -73.88284], "n": 3, "where": "Crotona Park East, Bronx", "rings": [[[40.83549, -73.88434], [40.83586, -73.88462], [40.83622, -73.88462], [40.83653, -73.88434], [40.83667, -73.88389], [40.8366, -73.88344], [40.83629, -73.88302], [40.83602, -73.88226], [40.83593, -73.88162], [40.83566, -73.88127], [40.83538, -73.88117], [40.83508, -73.88127], [40.83472, -73.88175], [40.83393, -73.88236], [40.8335, -73.88249], [40.83324, -73.88284], [40.8332, -73.88347], [40.83351, -73.88395], [40.83379, -73.88405], [40.83413, -73.88398]]] },
    { "c": [40.67676, -73.93384], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Pacific Street)", "rings": [[[40.6763, -73.93399], [40.67621, -73.93469], [40.67644, -73.93519], [40.6769, -73.93536], [40.67732, -73.93506], [40.67746, -73.93455], [40.67727, -73.9337], [40.67737, -73.93306], [40.67727, -73.9327], [40.6771, -73.93247], [40.67663, -73.93234], [40.67623, -73.93269], [40.67612, -73.93323]]] },
    { "c": [40.82635, -73.86718], "n": 3, "where": "Soundview-Bruckner-Bronx River, Bronx", "rings": [[[40.82537, -73.87108], [40.82591, -73.8709], [40.82678, -73.87181], [40.82695, -73.87179], [40.82718, -73.87023], [40.82715, -73.86992], [40.82726, -73.86968], [40.82738, -73.86879], [40.82795, -73.86833], [40.82813, -73.86776], [40.82803, -73.8673], [40.82771, -73.86694], [40.82765, -73.86675], [40.82805, -73.86357], [40.82749, -73.86326], [40.82593, -73.8629], [40.82579, -73.86305], [40.82562, -73.86435], [40.82569, -73.86471], [40.82553, -73.86504], [40.82521, -73.86744], [40.82524, -73.86772], [40.82491, -73.86956], [40.82468, -73.87024], [40.82478, -73.8707], [40.82502, -73.87098]]] },
    { "c": [40.83006, -73.91436], "n": 3, "where": "Concourse-Concourse Village, Bronx (autour d'East 166th Street)", "rings": [[[40.82971, -73.91504], [40.82988, -73.91573], [40.83023, -73.91608], [40.83071, -73.91601], [40.83101, -73.91551], [40.83101, -73.91503], [40.83078, -73.91457], [40.83069, -73.91404], [40.8305, -73.91372], [40.83041, -73.91318], [40.8302, -73.91287], [40.82992, -73.91274], [40.82946, -73.91291], [40.82923, -73.91347], [40.82927, -73.91387], [40.82948, -73.91427], [40.82955, -73.91473]]] },
    { "c": [40.67081, -73.92623], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Sterling Place)", "rings": [[[40.67162, -73.92739], [40.67226, -73.92744], [40.67262, -73.92716], [40.67277, -73.92656], [40.67254, -73.92599], [40.67227, -73.92582], [40.67189, -73.9258], [40.67047, -73.92507], [40.67004, -73.92466], [40.66967, -73.92467], [40.66938, -73.92493], [40.66923, -73.92553], [40.66946, -73.9261], [40.66996, -73.92634], [40.67061, -73.92693], [40.671, -73.92748], [40.67132, -73.92754]]] },
    { "c": [40.7179, -73.93888], "n": 3, "where": "East Williamsburg, Brooklyn", "rings": [[[40.71739, -73.94035], [40.71766, -73.94098], [40.71803, -73.94121], [40.71844, -73.94108], [40.71868, -73.9407], [40.71945, -73.93764], [40.71912, -73.93732], [40.719, -73.93671], [40.71869, -73.93634], [40.71826, -73.93632], [40.71777, -73.93675], [40.717, -73.93648], [40.71659, -73.93779], [40.71663, -73.93799], [40.71699, -73.93817], [40.7171, -73.93839], [40.71677, -73.9391], [40.71679, -73.93967], [40.71716, -73.94024]]] },
    { "c": [40.79008, -73.97332], "n": 3, "where": "Upper West Side (Central), Manhattan (autour d'Amsterdam Avenue)", "rings": [[[40.78886, -73.9751], [40.78948, -73.97446], [40.78992, -73.97434], [40.79024, -73.9739], [40.79103, -73.97332], [40.79159, -73.9731], [40.79182, -73.97253], [40.79167, -73.97193], [40.79132, -73.97165], [40.79094, -73.9717], [40.79057, -73.97217], [40.78978, -73.97275], [40.78943, -73.97282], [40.78872, -73.97323], [40.78813, -73.9739], [40.78808, -73.97453], [40.78838, -73.97503]]] },
    { "c": [40.76861, -73.90998], "n": 3, "where": "Astoria (North)-Ditmars-Steinway, Queens", "rings": [[[40.76879, -73.91129], [40.76967, -73.91101], [40.76995, -73.91071], [40.77006, -73.91017], [40.76991, -73.90971], [40.76968, -73.90948], [40.76933, -73.90938], [40.76826, -73.90846], [40.76786, -73.90791], [40.76749, -73.90786], [40.76721, -73.90803], [40.76698, -73.9086], [40.76713, -73.9092], [40.76754, -73.90955], [40.76812, -73.91045], [40.76823, -73.91086], [40.76843, -73.91115]]] },
    { "c": [40.81771, -73.92397], "n": 3, "where": "Melrose, Bronx (autour d'East 149th Street)", "rings": [[[40.81829, -73.92429], [40.81829, -73.92366], [40.81796, -73.92321], [40.81747, -73.9232], [40.81713, -73.92365], [40.81713, -73.92428], [40.81746, -73.92474], [40.81794, -73.92474]]] },
    { "c": [40.62273, -74.0816], "n": 3, "where": "Tompkinsville-Stapleton-Clifton-Fox Hills, Staten Island (autour de Broad Street)", "rings": [[[40.62243, -74.08282], [40.62303, -74.08394], [40.6233, -74.08411], [40.62361, -74.0841], [40.62387, -74.08389], [40.62403, -74.08355], [40.62405, -74.08304], [40.62426, -74.08236], [40.62456, -74.08186], [40.62458, -74.0813], [40.62443, -74.08097], [40.62422, -74.08078], [40.62347, -74.08074], [40.62336, -74.08013], [40.62167, -74.07931], [40.62082, -74.08188]]] },
    { "c": [40.71858, -73.9848], "n": 3, "where": "Lower East Side, Manhattan", "rings": [[[40.71822, -73.98687], [40.71901, -73.98554], [40.71936, -73.9853], [40.71955, -73.98496], [40.71959, -73.98431], [40.71991, -73.98314], [40.72013, -73.98282], [40.72022, -73.98246], [40.72015, -73.98197], [40.71984, -73.9816], [40.71942, -73.98157], [40.71911, -73.98185], [40.71894, -73.98255], [40.71768, -73.98533], [40.71738, -73.98566], [40.71725, -73.98603], [40.71735, -73.98665], [40.71775, -73.98699]]] },
    { "c": [40.86675, -73.92867], "n": 3, "where": "Inwood, Manhattan", "rings": [[[40.86712, -73.93006], [40.8674, -73.93064], [40.86785, -73.93082], [40.86827, -73.93052], [40.86842, -73.92992], [40.86824, -73.92941], [40.86779, -73.9291], [40.86686, -73.92797], [40.86664, -73.92747], [40.86619, -73.92716], [40.86593, -73.92662], [40.86554, -73.92644], [40.86514, -73.92662], [40.86491, -73.92718], [40.86505, -73.92779], [40.86553, -73.92815], [40.86576, -73.92865], [40.86618, -73.92893]]] },
    { "c": [40.6643, -73.88921], "n": 3, "where": "East New York-New Lots, Brooklyn", "rings": [[[40.66421, -73.8912], [40.6653, -73.88827], [40.66567, -73.88766], [40.66562, -73.88703], [40.66525, -73.88663], [40.66494, -73.88662], [40.66468, -73.88678], [40.6644, -73.88737], [40.66348, -73.88849], [40.6631, -73.88872], [40.6629, -73.88912], [40.66288, -73.88945], [40.66303, -73.88997], [40.66306, -73.89071], [40.66295, -73.89135], [40.6631, -73.89181], [40.66345, -73.89209], [40.66383, -73.89204], [40.66413, -73.89168]]] },
    { "c": [40.79535, -73.93842], "n": 3, "where": "East Harlem (North), Manhattan (autour de 1st Avenue)", "rings": [[[40.79348, -73.93735], [40.79532, -73.94174], [40.79546, -73.94182], [40.79722, -73.94046], [40.7957, -73.93681], [40.79571, -73.9366], [40.79594, -73.93608], [40.7959, -73.93559], [40.79567, -73.93522], [40.79538, -73.93508], [40.79503, -73.93518], [40.79468, -73.93564], [40.79396, -73.936], [40.79378, -73.93642], [40.79377, -73.93699]]] },
    { "c": [40.59413, -73.78457], "n": 3, "where": "Rockaway Beach-Arverne-Edgemere, Queens", "rings": [[[40.59236, -73.78499], [40.59242, -73.78593], [40.59251, -73.78607], [40.5949, -73.78628], [40.59517, -73.78366], [40.59588, -73.78277], [40.59621, -73.78259], [40.59639, -73.78237], [40.5965, -73.78191], [40.5964, -73.78145], [40.59616, -73.78117], [40.59581, -73.78107], [40.5949, -73.78158], [40.59472, -73.78182], [40.59457, -73.78228], [40.5937, -73.78355], [40.59332, -73.78384], [40.59312, -73.78422], [40.59245, -73.78431]], [[40.59209, -73.79121], [40.59219, -73.79143], [40.59311, -73.79147], [40.59306, -73.79009], [40.59234, -73.79002]]] }
  ];
  var AREAS = [
    {
      name: "Washington Houses (E 97th \xE0 E 104th St, entre 2nd et 3rd Ave)",
      why: "Agressions et vols avec violence r\xE9p\xE9t\xE9s, fusillades en 2024 et 2025, rivalit\xE9 de bandes document\xE9e.",
      poly: [[40.785888, -73.948828], [40.784945, -73.946592], [40.789317, -73.943398], [40.790252, -73.945638]]
    },
    {
      name: "East 102nd Street, de Lexington \xE0 1st Ave",
      why: "Rue la plus touch\xE9e du secteur par les agressions (plaintes NYPD 2025-2026), le long des Washington et East River Houses.",
      line: [[40.78969, -73.948155], [40.78706, -73.941936]]
    },
    {
      name: "Carver Houses (E 99th \xE0 E 106th St, entre Madison et Park Ave)",
      why: "Agressions r\xE9p\xE9t\xE9es dans la cit\xE9 et ses abords (plaintes NYPD 2025-2026).",
      poly: [[40.789182, -73.952742], [40.788496, -73.95113], [40.792928, -73.9479], [40.793616, -73.949506]]
    }
  ];
  var M_LAT = 111320;
  var M_LNG = 84300;
  var xy = (p, o) => [(p[1] - o[1]) * M_LNG, (p[0] - o[0]) * M_LAT];
  function segDist(p, a, b) {
    const [px, py] = xy(p, a), [bx, by] = xy(b, a);
    const t = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1)));
    return Math.hypot(px - t * bx, py - t * by);
  }
  function inside(p, poly) {
    let ok = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [yi, xi] = poly[i], [yj, xj] = poly[j];
      if (yi > p[0] !== yj > p[0] && p[1] < (xj - xi) * (p[0] - yi) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  }
  var zoneWhy = (n) => `${n} fusillades dans ce secteur (NYPD, ${ZONES_PERIOD}).`;
  function zoneAt(lat, lng, margin = 50) {
    const p = [lat, lng];
    for (const a of AREAS) {
      const pts = a.poly || a.line;
      const edges = pts.slice(1).map((b, i) => segDist(p, pts[i], b));
      if (a.poly) edges.push(segDist(p, pts[pts.length - 1], pts[0]));
      if (a.poly && inside(p, a.poly) || Math.min(...edges) <= (a.line ? 30 : 0) + margin) return { name: a.name, why: a.why };
    }
    for (const z of ZONES2) {
      for (const ring of z.rings) {
        if (inside(p, ring) || ring.some((b, i) => segDist(p, ring[i ? i - 1 : ring.length - 1], b) <= margin))
          return { name: z.where, why: zoneWhy(z.n) };
      }
    }
    return null;
  }
  function zoneWarning(z) {
    return `Secteur \xE0 \xE9viter le soir et la nuit${z.name ? ` : ${z.name}` : ""}. ${z.why} De jour, rester sur les grandes avenues.`;
  }

  // js/crowds.js
  var CROWDS = [
    { "name": "Times Square", "nameEn": "Times Square", "when": "Tous les jours, surtout le soir et le week-end", "whenEn": "Every day, busiest in the evening and at weekends", "ring": [[40.75949, -73.98544], [40.75963, -73.9853], [40.75972, -73.98511], [40.75974, -73.98476], [40.75966, -73.98455], [40.75954, -73.9844], [40.75937, -73.98431], [40.7592, -73.98432], [40.75581, -73.98636], [40.75567, -73.9865], [40.75558, -73.98669], [40.75556, -73.98704], [40.75564, -73.98725], [40.75576, -73.9874], [40.75593, -73.98749], [40.7561, -73.98748]] },
    { "name": "Rockefeller Center, sapin et patinoire", "nameEn": "Rockefeller Center tree and rink", "when": "Bond\xE9 de fin novembre \xE0 d\xE9but janvier", "whenEn": "Packed from late November to early January", "ring": [[40.75844, -73.97934], [40.75854, -73.9795], [40.75867, -73.97961], [40.75891, -73.97961], [40.75911, -73.97945], [40.75918, -73.97927], [40.7592, -73.97906], [40.75916, -73.97886], [40.75862, -73.97747], [40.75843, -73.97729], [40.75827, -73.97727], [40.75812, -73.97732], [40.75799, -73.97745], [40.75792, -73.97763], [40.7579, -73.97784], [40.75794, -73.97804]] },
    { "name": "Cinqui\xE8me Avenue, des vitrines \xE0 St. Patrick", "nameEn": "Fifth Avenue windows and St. Patrick's", "when": "Week-ends et d\xE9cembre (vitrines de No\xEBl)", "whenEn": "Weekends and December (holiday windows)", "ring": [[40.76433, -73.97331], [40.76441, -73.97322], [40.76446, -73.9731], [40.76447, -73.97296], [40.76444, -73.97283], [40.76437, -73.97272], [40.76428, -73.97266], [40.76417, -73.97265], [40.76407, -73.97269], [40.75447, -73.97959], [40.75439, -73.97968], [40.75434, -73.9798], [40.75433, -73.97994], [40.75436, -73.98007], [40.75443, -73.98018], [40.75452, -73.98024], [40.75463, -73.98025], [40.75473, -73.98021]] },
    { "name": "Grand Central Terminal", "nameEn": "Grand Central Terminal", "when": "Heures de pointe : 8 h-9 h 30 et 17 h-19 h", "whenEn": "Rush hours: 8-9:30 am and 5-7 pm", "ring": [[40.75273, -73.9764], [40.75249, -73.97646], [40.75229, -73.97664], [40.75215, -73.97691], [40.7521, -73.97723], [40.75215, -73.97755], [40.75229, -73.97782], [40.75249, -73.978], [40.75273, -73.97806], [40.75297, -73.978], [40.75317, -73.97782], [40.75331, -73.97755], [40.75336, -73.97723], [40.75331, -73.97691], [40.75317, -73.97664], [40.75297, -73.97646]] },
    { "name": "Bryant Park et la biblioth\xE8que", "nameEn": "Bryant Park and the library", "when": "Le soir en hiver (march\xE9 de No\xEBl, patinoire)", "whenEn": "Winter evenings (holiday market, rink)", "ring": [[40.75376, -73.98252], [40.75361, -73.98232], [40.75342, -73.98221], [40.75321, -73.9822], [40.75311, -73.98224], [40.75293, -73.98238], [40.75281, -73.98261], [40.75277, -73.98274], [40.75277, -73.98302], [40.75284, -73.98328], [40.75381, -73.98529], [40.75398, -73.98545], [40.75408, -73.98549], [40.75429, -73.9855], [40.75449, -73.9854], [40.75464, -73.98521], [40.75473, -73.98496], [40.75473, -73.98468], [40.75466, -73.98442]] },
    { "name": "34e rue : Empire State, Macy's, Penn Station", "nameEn": "34th Street: Empire State, Macy's, Penn Station", "when": "Week-ends, d\xE9cembre, heures de pointe", "whenEn": "Weekends, December, rush hours", "ring": [[40.75063, -73.99112], [40.75072, -73.99124], [40.75083, -73.9913], [40.75095, -73.99131], [40.75107, -73.99125], [40.75116, -73.99114], [40.75121, -73.99099], [40.75121, -73.99083], [40.75117, -73.99068], [40.74867, -73.98548], [40.74858, -73.98536], [40.74847, -73.9853], [40.74835, -73.98529], [40.74823, -73.98535], [40.74814, -73.98546], [40.74809, -73.98561], [40.74809, -73.98577], [40.74813, -73.98592]] },
    { "name": "Pont de Brooklyn (promenade)", "nameEn": "Brooklyn Bridge walkway", "when": "De 10 h au coucher du soleil", "whenEn": "From 10 am to sunset", "ring": [[40.69974, -73.98957], [40.69958, -73.9895], [40.69943, -73.98961], [40.69938, -73.98983], [40.69946, -73.99003], [40.71226, -74.00413], [40.71242, -74.0042], [40.71257, -74.00409], [40.71262, -74.00387], [40.71254, -74.00367]] },
    { "name": "DUMBO, Washington Street et le carrousel", "nameEn": "DUMBO, Washington Street and the carousel", "when": "Week-ends, toute la journ\xE9e (la photo du pont)", "whenEn": "Weekends, all day (the bridge photo)", "ring": [[40.70353, -73.98978], [40.70447, -73.99081], [40.70457, -73.99085], [40.70468, -73.99084], [40.70477, -73.99078], [40.70484, -73.99067], [40.70487, -73.99047], [40.70481, -73.99028], [40.70377, -73.98913], [40.70367, -73.98906], [40.70355, -73.98905], [40.7023, -73.98937], [40.70218, -73.9895], [40.70213, -73.9897], [40.70215, -73.98983], [40.70221, -73.98995], [40.70229, -73.99003], [40.7024, -73.99006]] },
    { "name": "Canal Street", "nameEn": "Canal Street", "when": "L'apr\xE8s-midi, surtout le week-end", "whenEn": "Afternoons, especially at weekends", "ring": [[40.71683, -73.99562], [40.71676, -73.99552], [40.71667, -73.99546], [40.71656, -73.99545], [40.71646, -73.99549], [40.71638, -73.99559], [40.71634, -73.99571], [40.71633, -73.99585], [40.71637, -73.99598], [40.71907, -74.00198], [40.71914, -74.00208], [40.71923, -74.00214], [40.71934, -74.00215], [40.71944, -74.00211], [40.71952, -74.00201], [40.71956, -74.00189], [40.71957, -74.00175], [40.71953, -74.00162]] },
    { "name": "Chinatown : Mott, Pell et Doyers", "nameEn": "Chinatown: Mott, Pell and Doyers", "when": "Week-ends de 11 h \xE0 15 h (dim sum)", "whenEn": "Weekends 11 am to 3 pm (dim sum)", "ring": [[40.71427, -73.99789], [40.71416, -73.99793], [40.71406, -73.99803], [40.71399, -73.99825], [40.714, -73.99841], [40.71405, -73.99856], [40.71415, -73.99866], [40.71426, -73.99871], [40.71713, -73.99841], [40.71724, -73.99837], [40.71734, -73.99827], [40.71741, -73.99805], [40.7174, -73.99789], [40.71735, -73.99774], [40.71725, -73.99764], [40.71714, -73.99759]] },
    { "name": "Little Italy (Mulberry Street)", "nameEn": "Little Italy (Mulberry Street)", "when": "Soirs d'\xE9t\xE9 et f\xEAte de San Gennaro (septembre)", "whenEn": "Summer evenings and the San Gennaro feast (September)", "ring": [[40.72061, -73.99706], [40.72072, -73.99688], [40.7207, -73.99666], [40.72056, -73.99652], [40.72039, -73.99654], [40.71759, -73.99854], [40.71748, -73.99872], [40.7175, -73.99894], [40.71764, -73.99908], [40.71781, -73.99906]] },
    { "name": "Broadway \xE0 SoHo (boutiques)", "nameEn": "Broadway in SoHo (shops)", "when": "Samedi et dimanche apr\xE8s-midi", "whenEn": "Saturday and Sunday afternoons", "ring": [[40.72442, -73.99812], [40.72555, -73.9975], [40.72562, -73.9974], [40.72566, -73.99727], [40.72566, -73.99713], [40.72562, -73.997], [40.7255, -73.99687], [40.72535, -73.99685], [40.72416, -73.9975], [40.71916, -74.0015], [40.71908, -74.00159], [40.71904, -74.00172], [40.71903, -74.00185], [40.71907, -74.00198], [40.71914, -74.00209], [40.71924, -74.00215], [40.71934, -74.00215], [40.71944, -74.0021]] },
    { "name": "Washington Square Park", "nameEn": "Washington Square Park", "when": "Week-ends apr\xE8s-midi (musiciens, foule joyeuse)", "whenEn": "Weekend afternoons (buskers, cheerful crowd)", "ring": [[40.7308, -73.996], [40.73042, -73.9961], [40.7301, -73.99638], [40.72989, -73.9968], [40.72981, -73.9973], [40.72989, -73.9978], [40.7301, -73.99822], [40.73042, -73.9985], [40.7308, -73.9986], [40.73118, -73.9985], [40.7315, -73.99822], [40.73171, -73.9978], [40.73179, -73.9973], [40.73171, -73.9968], [40.7315, -73.99638], [40.73118, -73.9961]] },
    { "name": "Union Square et son march\xE9", "nameEn": "Union Square and its market", "when": "Lundi, mercredi, vendredi et samedi (march\xE9)", "whenEn": "Monday, Wednesday, Friday and Saturday (market)", "ring": [[40.7359, -73.98942], [40.73556, -73.98951], [40.73526, -73.98976], [40.73507, -73.99015], [40.735, -73.9906], [40.73507, -73.99105], [40.73526, -73.99144], [40.73556, -73.99169], [40.7359, -73.99178], [40.73624, -73.99169], [40.73654, -73.99144], [40.73673, -73.99105], [40.7368, -73.9906], [40.73673, -73.99015], [40.73654, -73.98976], [40.73624, -73.98951]] },
    { "name": "High Line", "nameEn": "High Line", "when": "Week-ends de 11 h \xE0 17 h", "whenEn": "Weekends 11 am to 5 pm", "ring": [[40.74201, -74.0083], [40.74548, -74.00658], [40.74789, -74.00527], [40.75041, -74.00316], [40.75323, -74.00154], [40.75331, -74.00141], [40.75331, -74.00118], [40.75318, -74.00102], [40.75301, -74.00103], [40.75021, -74.00263], [40.7477, -74.00474], [40.74532, -74.00602], [40.74196, -74.00771], [40.73979, -74.0078], [40.73967, -74.00786], [40.73958, -74.00805], [40.73962, -74.00827], [40.73976, -74.00839]] },
    { "name": "Chelsea Market", "nameEn": "Chelsea Market", "when": "Week-ends de 11 h \xE0 15 h", "whenEn": "Weekends 11 am to 3 pm", "ring": [[40.7423, -74.00549], [40.74209, -74.00554], [40.74192, -74.0057], [40.7418, -74.00593], [40.74176, -74.0062], [40.7418, -74.00647], [40.74192, -74.0067], [40.74209, -74.00686], [40.7423, -74.00691], [40.74251, -74.00686], [40.74268, -74.0067], [40.7428, -74.00647], [40.74284, -74.0062], [40.7428, -74.00593], [40.74268, -74.0057], [40.74251, -74.00554]] },
    { "name": "Little Island", "nameEn": "Little Island", "when": "Week-ends d'\xE9t\xE9 et coucher du soleil", "whenEn": "Summer weekends and sunset", "ring": [[40.74202, -74.00937], [40.74178, -74.00943], [40.74158, -74.00961], [40.74144, -74.00988], [40.74139, -74.0102], [40.74144, -74.01052], [40.74158, -74.01079], [40.74178, -74.01097], [40.74202, -74.01103], [40.74226, -74.01097], [40.74246, -74.01079], [40.7426, -74.01052], [40.74265, -74.0102], [40.7426, -74.00988], [40.74246, -74.00961], [40.74226, -74.00943]] },
    { "name": "Hudson Yards (Vessel, Edge)", "nameEn": "Hudson Yards (Vessel, Edge)", "when": "Coucher du soleil et week-ends", "whenEn": "Sunset and weekends", "ring": [[40.7538, -74.00137], [40.75356, -74.00143], [40.75336, -74.00161], [40.75322, -74.00188], [40.75317, -74.0022], [40.75322, -74.00252], [40.75336, -74.00279], [40.75356, -74.00297], [40.7538, -74.00303], [40.75404, -74.00297], [40.75424, -74.00279], [40.75438, -74.00252], [40.75443, -74.0022], [40.75438, -74.00188], [40.75424, -74.00161], [40.75404, -74.00143]] },
    { "name": "Central Park : le Mall et Bethesda Terrace", "nameEn": "Central Park: the Mall and Bethesda Terrace", "when": "Week-ends de beau temps", "whenEn": "Sunny weekends", "ring": [[40.77423, -73.97117], [40.77432, -73.97103], [40.77436, -73.97085], [40.77434, -73.97066], [40.77428, -73.9705], [40.77417, -73.97038], [40.77404, -73.97033], [40.77383, -73.97038], [40.77097, -73.97343], [40.77088, -73.97357], [40.77084, -73.97375], [40.77088, -73.97402], [40.77097, -73.97416], [40.77109, -73.97425], [40.77123, -73.97427], [40.77137, -73.97422]] },
    { "name": "M\xE9morial du 11 Septembre et Oculus", "nameEn": "9/11 Memorial and Oculus", "when": "Toute la journ\xE9e, plus calme t\xF4t le matin", "whenEn": "All day, quieter early morning", "ring": [[40.712, -74.01109], [40.71193, -74.01078], [40.71177, -74.01053], [40.71155, -74.01038], [40.71143, -74.01034], [40.71119, -74.01038], [40.71097, -74.01053], [40.71088, -74.01064], [40.71077, -74.01093], [40.71074, -74.01125], [40.71093, -74.01359], [40.71104, -74.01388], [40.71113, -74.01399], [40.71135, -74.01414], [40.71159, -74.01418], [40.71183, -74.01408], [40.71202, -74.01388], [40.71213, -74.01359], [40.71216, -74.01327]] },
    { "name": "Wall Street et Charging Bull", "nameEn": "Wall Street and Charging Bull", "when": "En semaine vers midi ; file pour la photo du taureau", "whenEn": "Weekdays around noon; queue for the bull photo", "ring": [[40.70711, -74.01132], [40.70763, -74.01011], [40.70764, -74.00997], [40.70761, -74.00984], [40.70755, -74.00973], [40.70745, -74.00966], [40.7073, -74.00966], [40.70717, -74.00977], [40.70667, -74.0109], [40.70534, -74.01322], [40.70529, -74.01335], [40.70528, -74.01349], [40.70535, -74.01368], [40.70543, -74.01376], [40.70553, -74.01379], [40.70564, -74.01378], [40.70573, -74.01371]] },
    { "name": "Terminal du ferry de Staten Island", "nameEn": "Staten Island Ferry terminal", "when": "Fins de journ\xE9e d'\xE9t\xE9", "whenEn": "Summer late afternoons", "ring": [[40.7014, -74.01249], [40.70119, -74.01254], [40.70102, -74.0127], [40.7009, -74.01293], [40.70086, -74.0132], [40.7009, -74.01347], [40.70102, -74.0137], [40.70119, -74.01386], [40.7014, -74.01391], [40.70161, -74.01386], [40.70178, -74.0137], [40.7019, -74.01347], [40.70194, -74.0132], [40.7019, -74.01293], [40.70178, -74.0127], [40.70161, -74.01254]] },
    { "name": "Promenade de Coney Island", "nameEn": "Coney Island boardwalk", "when": "Week-ends d'\xE9t\xE9 et 4 juillet", "whenEn": "Summer weekends and July 4th", "ring": [[40.57403, -73.97663], [40.57403, -73.97635], [40.57394, -73.97609], [40.57379, -73.9759], [40.5736, -73.9758], [40.57339, -73.97581], [40.57319, -73.97592], [40.57305, -73.97612], [40.57297, -73.97637], [40.57167, -73.98587], [40.57167, -73.98615], [40.57176, -73.98641], [40.57191, -73.9866], [40.5721, -73.9867], [40.57231, -73.98669], [40.57251, -73.98658], [40.57265, -73.98638], [40.57273, -73.98613]] },
    { "name": "Flushing, Main Street", "nameEn": "Flushing, Main Street", "when": "Week-ends, toute la journ\xE9e", "whenEn": "Weekends, all day", "ring": [[40.75707, -73.82879], [40.75694, -73.82879], [40.75683, -73.82885], [40.75674, -73.82896], [40.75669, -73.82911], [40.75669, -73.82928], [40.75674, -73.82943], [40.75682, -73.82954], [40.75693, -73.82961], [40.76083, -73.83071], [40.76096, -73.83071], [40.76107, -73.83065], [40.76116, -73.83054], [40.76121, -73.83039], [40.76121, -73.83022], [40.76116, -73.83007], [40.76108, -73.82996], [40.76097, -73.82989]] }
  ];

  // js/zone-layer.js
  var esc2 = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var tr = (lang, fr, en) => lang === "both" ? `<span lang="fr">${fr}</span><span lang="en">${en}</span>` : fr;
  var PERIOD_EN = "Jan 2025 to Sept 2026";
  var CROWD_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="6" r="3" fill="#1B1B1B"/><circle cx="14" cy="7" r="2.5" fill="#1B1B1B"/><path d="M1.5 17c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6z" fill="#1B1B1B"/><path d="M13 17c0-2.2-.6-4-1.8-5.3.6-.4 1.3-.7 2.3-.7 2.6 0 4.5 2.2 4.5 6z" fill="#1B1B1B"/></svg>';
  var CROWD = "#F5C518";
  var CROWD_EDGE = "#9A6B00";
  var CROWD_STYLE = { color: CROWD_EDGE, weight: 2, dashArray: "5 4", opacity: 0.95, fillColor: CROWD, fillOpacity: 0.38, interactive: true };
  var DANGER = "#B42318";
  var ZONE_STYLE = { color: DANGER, weight: 2, opacity: 0.9, fillOpacity: 1, interactive: true };
  var M_LAT2 = 111320;
  var M_LNG2 = 84400;
  var hatchSeq = 0;
  function hatchRenderer(map) {
    const r = svg({ padding: 0.5 }).addTo(map);
    const id = `zone-hatch-${++hatchSeq}`;
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      return e;
    };
    const pat = mk("pattern", { id, patternUnits: "userSpaceOnUse", width: 8, height: 8, patternTransform: "rotate(45)" });
    pat.append(
      mk("rect", { width: 8, height: 8, fill: DANGER, "fill-opacity": 0.1 }),
      mk("rect", { width: 3, height: 8, fill: DANGER, "fill-opacity": 0.55 })
    );
    const defs = mk("defs", {});
    defs.appendChild(pat);
    map.whenReady(() => r._container.insertBefore(defs, r._container.firstChild));
    return { renderer: r, fill: `url(#${id})` };
  }
  function corridor(line, half = 25) {
    const [[la1, ln1], [la2, ln2]] = [line[0], line[line.length - 1]];
    const dx = (ln2 - ln1) * M_LNG2, dy = (la2 - la1) * M_LAT2, len = Math.hypot(dx, dy) || 1;
    const ox = -dy / len * half / M_LNG2, oy = dx / len * half / M_LAT2;
    return [[la1 + oy, ln1 + ox], [la2 + oy, ln2 + ox], [la2 - oy, ln2 - ox], [la1 - oy, ln1 - ox]];
  }
  var warnIcon = () => divIcon({ className: "zone-warn", html: "<span>!</span>", iconSize: [22, 20], iconAnchor: [11, 10] });
  function drawCrowds(map, lang) {
    const pane = map.getPane("crowdPane") || map.createPane("crowdPane");
    pane.style.zIndex = 390;
    for (const c of CROWDS) {
      polygon(c.ring, { ...CROWD_STYLE, pane }).addTo(map).bindPopup(
        `<strong class="crowd-tip">${tr(lang, "Zone tr\xE8s fr\xE9quent\xE9e, sans danger", "Very busy area, not dangerous")}</strong><br><strong>${tr(lang, esc2(c.name), esc2(c.nameEn))}</strong><br><span class="hint">${tr(lang, esc2(c.when), esc2(c.whenEn))}</span>`
      );
    }
  }
  function drawZones(map, lang = "fr") {
    drawCrowds(map, lang);
    const head = `<strong class="zone-tip">\u26A0 ${tr(lang, "\xC0 \xE9viter le soir et la nuit", "Avoid in the evening and at night")}</strong>`;
    const tip = (title, why) => `${head}<br><strong>${title}</strong><br><span class="hint">${why}</span>`;
    const { renderer, fill } = hatchRenderer(map);
    const style2 = { ...ZONE_STYLE, fillColor: fill, renderer };
    const warns = layerGroup();
    const add = (shape, center, html) => {
      shape.addTo(map).bindPopup(html);
      marker(center, { icon: warnIcon(), keyboard: false, title: lang === "both" ? "\u26A0" : "Zone \xE0 \xE9viter le soir" }).bindPopup(html).addTo(warns);
    };
    for (const z of ZONES2) {
      const whereEn = z.where.replace(/\(autour d(?:e |')/, "(around ");
      const shape = polygon(z.rings, style2);
      add(shape, z.c, tip(
        tr(lang, esc2(z.where), esc2(whereEn)),
        tr(lang, `${z.n} fusillades dans ce secteur (NYPD, ${ZONES_PERIOD}).`, `${z.n} shootings in this area (NYPD, ${PERIOD_EN}).`)
      ));
    }
    for (const a of AREAS) {
      const shape = polygon(a.poly || corridor(a.line), style2);
      add(shape, shape.getBounds().getCenter(), tip(
        esc2(a.name),
        tr(lang, esc2(a.why), "Repeated assaults and robberies (NYPD complaints, 2025-2026).")
      ));
    }
    const sync = () => {
      if (map.getZoom() >= 13) warns.addTo(map);
      else warns.remove();
    };
    map.on("zoomend", sync);
    map.whenReady(sync);
  }
  function addLegend(map, { lang = "fr" } = {}) {
    const el = map.getContainer();
    const prev = el.nextElementSibling;
    if (prev && prev.classList.contains("map-legend")) prev.remove();
    const box = document.createElement("div");
    box.className = "map-legend";
    box.innerHTML = `<span class="map-legend__item"><span class="map-legend__danger" aria-hidden="true"><b>!</b></span><span>${tr(lang, "<strong>\xC0 \xE9viter</strong> le soir et la nuit", "<strong>Avoid</strong> in the evening and at night")}</span></span>
    <span class="map-legend__item"><span class="map-legend__crowd" aria-hidden="true">${CROWD_SVG}</span><span>${tr(lang, "<strong>Zone tr\xE8s fr\xE9quent\xE9e</strong>, sans danger", "<strong>Very busy</strong>, safe")}</span></span>`;
    el.insertAdjacentElement("afterend", box);
    map.on("unload", () => box.remove());
    addFullscreen(map, box, lang);
  }
  function addFullscreen(map, legend, lang) {
    const el = map.getContainer();
    const ctl = control({ position: "topright" });
    ctl.onAdd = () => {
      const btn = DomUtil.create("button", "map-full-btn");
      btn.type = "button";
      const label = (full) => {
        btn.innerHTML = full ? `\u2715 ${tr(lang, "R\xE9duire", "Close")}` : `\u2922 ${tr(lang, "Agrandir", "Full screen")}`;
        btn.setAttribute("aria-label", full ? "R\xE9duire la carte" : "Agrandir la carte en plein \xE9cran");
      };
      label(false);
      const set = (full) => {
        el.classList.toggle("map-full", full);
        legend.classList.toggle("map-legend--full", full);
        document.documentElement.classList.toggle("has-map-full", full);
        label(full);
        setTimeout(() => map.invalidateSize(), 60);
      };
      const onKey = (e) => {
        if (e.key === "Escape" && el.classList.contains("map-full")) {
          e.preventDefault();
          set(false);
        }
      };
      document.addEventListener("keydown", onKey);
      map.on("unload", () => {
        document.removeEventListener("keydown", onKey);
        document.documentElement.classList.remove("has-map-full");
      });
      DomEvent.on(btn, "click", (e) => {
        DomEvent.stop(e);
        set(!el.classList.contains("map-full"));
      });
      DomEvent.disableClickPropagation(btn);
      return btn;
    };
    ctl.addTo(map);
  }

  // js/map.js
  var PROVIDERS = [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      attribution: 'Fond \xA9 <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a>, HERE, Garmin, \xA9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxNativeZoom: 19
    },
    {
      url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
      attribution: '\xA9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> \xB7 tuiles <a href="https://www.openstreetmap.fr" target="_blank" rel="noopener noreferrer">OSM France</a>',
      subdomains: "abc",
      maxNativeZoom: 19
    }
  ];
  var HOME2 = [40.7906, -73.9475];
  var HEART = (fill) => `<svg class="pin__heart" viewBox="0 0 32 30" width="30" height="28" aria-hidden="true"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="${fill}" stroke="#1E1A1D" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
  function heartIcon(fill = "#B3135F") {
    return divIcon({ className: "pin pin--fav", html: HEART(fill), iconSize: [30, 28], iconAnchor: [15, 27], popupAnchor: [0, -24] });
  }
  function pinIcon(p) {
    if (isFav(p.id)) return heartIcon();
    const c = country(shownCode(p.country));
    const fill = c ? c.stripe.find((x) => x.toUpperCase() !== "#FFFFFF") : "#B3135F";
    const crowd = p.crowd ? `<span class="pin__crowd" title="Lieu tr\xE8s fr\xE9quent\xE9">${CROWD_SVG}</span>` : "";
    return divIcon({
      className: "pin",
      html: `<span class="pin__dot" style="background:${fill}"></span>${crowd}`,
      iconSize: [26, 34],
      iconAnchor: [13, 32],
      popupAnchor: [0, -28]
    });
  }
  function baseMap(el, opts = {}, legend = {}) {
    const map = createMap(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, ...opts });
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
    addTiles(map, el, 0);
    if (!navigator.onLine) offline(el);
    drawZones(map);
    addLegend(map, legend);
    return map;
  }
  function addTiles(map, el, i) {
    const pr = PROVIDERS[i];
    if (!pr) {
      offline(el);
      return;
    }
    const layer = tileLayer(pr.url, {
      attribution: pr.attribution,
      subdomains: pr.subdomains || "abc",
      maxZoom: 19,
      maxNativeZoom: pr.maxNativeZoom,
      referrerPolicy: "no-referrer"
    });
    let loaded = 0, errors = 0;
    layer.on("tileload", () => {
      loaded++;
    });
    layer.on("tileerror", () => {
      if (loaded || ++errors !== 3) return;
      map.removeLayer(layer);
      addTiles(map, el, i + 1);
    });
    layer.addTo(map);
  }
  function offline(el) {
    if (el.querySelector(".map-offline")) return;
    const msg = document.createElement("div");
    msg.className = "map-offline";
    msg.textContent = "Fond de carte indisponible hors connexion. Les pins restent plac\xE9s ; le bouton Google Maps de chaque fiche fonctionne d\xE8s le retour du r\xE9seau.";
    el.appendChild(msg);
  }
  var mini;
  function miniMap(el, p) {
    if (!el) return;
    if (mini) {
      mini.remove();
      mini = null;
    }
    mini = baseMap(el, { dragging: !Browser.mobile, tap: false });
    const pts = p.pins.map((x) => [x.lat, x.lng]);
    p.pins.forEach((x) => {
      const m = marker([x.lat, x.lng], { icon: pinIcon(p), keyboard: false }).addTo(mini);
      if (x.label) m.bindTooltip(esc(x.label));
    });
    requestAnimationFrame(() => {
      mini.invalidateSize();
      if (pts.length === 1) mini.setView(pts[0], 16);
      else mini.fitBounds(pts, { padding: [24, 24], maxZoom: 15 });
    });
  }
  function locateControl(map) {
    if (!navigator.geolocation) return;
    const ctl = control({ position: "topright" });
    let dot = null;
    ctl.onAdd = () => {
      const btn = DomUtil.create("button", "map-full-btn map-locate-btn");
      btn.type = "button";
      btn.textContent = "\u25CE Me situer";
      btn.setAttribute("aria-label", "Me situer sur la carte");
      DomEvent.on(btn, "click", (e) => {
        DomEvent.stop(e);
        btn.textContent = "\u25CE \u2026";
        navigator.geolocation.getCurrentPosition((pos) => {
          const ll = [pos.coords.latitude, pos.coords.longitude];
          if (dot) dot.remove();
          dot = circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1D5FD1", fillOpacity: 1 }).addTo(map).bindTooltip("Vous \xEAtes ici");
          map.setView(ll, 16);
          btn.textContent = "\u25CE Me situer";
        }, () => {
          btn.textContent = "\u25CE Position indisponible";
          setTimeout(() => btn.textContent = "\u25CE Me situer", 3e3);
        }, { enableHighAccuracy: true, timeout: 1e4 });
      });
      DomEvent.disableClickPropagation(btn);
      return btn;
    };
    ctl.addTo(map);
  }
  var big;
  function renderMapView(el, list2, onOpen, { aroundHome = false } = {}) {
    if (big) {
      big.remove();
      big = null;
    }
    big = baseMap(el, { scrollWheelZoom: true });
    const pts = [];
    for (const p of list2) {
      for (const x of p.pins || []) {
        pts.push([x.lat, x.lng]);
        const label = `<strong>${esc(p.name)}</strong>${x.label ? `<br>${esc(x.label)}` : ""}${p.cuisine ? `<br>${esc(p.cuisine)}` : ""}`;
        marker([x.lat, x.lng], { icon: isFav(p.id) ? heartIcon() : pinIcon(p), title: p.name, zIndexOffset: isFav(p.id) ? 500 : 0 }).addTo(big).bindPopup(`${label}<br><button class="btn btn--primary btn--small" data-open-map="${esc(p.id)}">Voir la fiche</button>`);
      }
    }
    circleMarker(HOME2, { radius: 7, color: "#0B6E4F", weight: 3, fillColor: "#FFF7F3", fillOpacity: 1 }).addTo(big).bindTooltip("103 St (ligne 6)");
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-open-map]");
      if (b) onOpen(b.dataset.openMap);
    });
    requestAnimationFrame(() => {
      big.invalidateSize();
      const onlyTrips = list2.every((p) => p.zone === "Hors de New York");
      const near2 = pts.filter(([lat, lng]) => lat >= 40.49 && lat <= 41.55 && lng >= -74.27 && lng <= -73.7);
      const fit = onlyTrips || !near2.length ? pts : near2;
      if (aroundHome || !fit.length) big.setView(HOME2, 15);
      else big.fitBounds(fit, { padding: [28, 28], maxZoom: 16 });
    });
    locateControl(big);
    return pts.length;
  }
  var favM;
  function favMap(el, items, onOpen) {
    if (favM) {
      favM.remove();
      favM = null;
    }
    if (!el) return;
    favM = baseMap(el, { scrollWheelZoom: true });
    const pts = [];
    for (const { p, color, rub } of items) {
      for (const x of p.pins || []) {
        pts.push([x.lat, x.lng]);
        marker([x.lat, x.lng], { icon: heartIcon(color), title: p.name }).addTo(favM).bindPopup(`<strong>${esc(p.name)}</strong>${rub ? `<br>${esc(rub)}` : ""}${x.label ? `<br>${esc(x.label)}` : ""}<br><button class="btn btn--primary btn--small" data-open-map="${esc(p.id)}">Voir la fiche</button>`);
      }
    }
    circleMarker(HOME2, { radius: 7, color: "#0B6E4F", weight: 3, fillColor: "#FFF7F3", fillOpacity: 1 }).addTo(favM).bindTooltip("103 St (ligne 6)");
    el.onclick = (e) => {
      const b = e.target.closest("[data-open-map]");
      if (b) onOpen(b.dataset.openMap);
    };
    requestAnimationFrame(() => {
      favM.invalidateSize();
      const near2 = pts.filter(([lat, lng]) => lat >= 40.49 && lat <= 41.55 && lng >= -74.27 && lng <= -73.7);
      const fit = near2.length ? near2 : pts;
      if (fit.length) favM.fitBounds(fit, { padding: [28, 28], maxZoom: 15 });
      else favM.setView(HOME2, 13);
    });
  }
  var walkM;
  function walkMap(el, walk3) {
    if (!el) return;
    if (walkM) {
      walkM.remove();
      walkM = null;
    }
    walkM = baseMap(el, { dragging: !Browser.mobile, tap: false });
    const pts = walk3.stops.map((s) => [s.lat, s.lng]);
    polyline(pts, { color: "#B3135F", weight: 4, dashArray: "2 8", lineCap: "round" }).addTo(walkM);
    walk3.stops.forEach((s, i) => {
      marker([s.lat, s.lng], {
        icon: divIcon({ className: "pin", html: `<span class="pin__num">${i + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
        keyboard: false
      }).addTo(walkM).bindTooltip(esc(s.name));
    });
    requestAnimationFrame(() => {
      walkM.invalidateSize();
      walkM.fitBounds(pts, { padding: [26, 26], maxZoom: 17 });
    });
  }

  // js/cards.js
  function gfBadge2(p) {
    if (p.gf === "100") return `<span class="badge badge--gf100">100 % GF</span>`;
    if (p.gf === "options") return `<span class="badge badge--gfopt">Options GF s\xFBres</span>`;
    if (p.gf === "confirmer" && p.category === "Restaurants & Caf\xE9s") return `<span class="badge">GF \xE0 confirmer</span>`;
    return "";
  }
  var servicesLine = (p) => p.services?.length ? `<span class="badge badge--service">${esc(p.services.join(" \xB7 "))}</span>` : "";
  function badges(p, mine) {
    return [
      servicesLine(p),
      gfBadge2(p),
      p.price ? `<span class="badge">${esc(p.price)}</span>` : "",
      p.seasons?.length ? `<span class="badge">${esc(p.seasons.join(" \xB7 "))}</span>` : "",
      p.toConfirm && !p.isMine ? `<span class="badge badge--confirm">Infos \xE0 reconfirmer</span>` : "",
      p.isMine ? `<span class="badge badge--mine">Ajout\xE9e par moi</span>` : "",
      mine?.done ? `<span class="badge badge--done">\u2713 D\xE9j\xE0 fait</span>` : "",
      mine?.fav ? `<span class="badge badge--fav">\u2665 Favori</span>` : ""
    ].join("");
  }
  function cuisineLine(p, full = false) {
    if (!p.cuisine && !p.country) return "";
    const shown2 = shownCode(p.country);
    const c = full ? country(shown2) : null;
    if (!p.cuisine && !c) return "";
    const names = c && (!p.cuisine || !Object.hasOwn(COUNTRIES, shown2)) ? `<span class="cuisine__pays">${esc(c.name)}</span>` : "";
    return `<span class="cuisine">${flagSvg(p.country)}${p.cuisine ? `<span>${esc(p.cuisine)}</span>` : ""}${names}</span>`;
  }
  var minutes = (p) => Number.isFinite(Number(p.walk103)) && p.walk103 !== null && p.walk103 !== "" ? Math.round(Number(p.walk103)) : null;
  var walk = (p) => minutes(p) != null ? ` \xB7 \u2248 ${minutes(p)} min \xE0 pied de 103 St` : "";
  var kickerOf = (p) => esc(p.placeType || p.category);
  var stars = (v) => {
    const n = Math.max(0, Math.min(5, Math.round(Number(v) || 0)));
    return n ? `<span class="stars-inline" aria-label="${n} \xE9toiles sur 5">${"\u2605".repeat(n)}${"\u2606".repeat(5 - n)}</span>` : "";
  };
  async function hydrateThumbs(root) {
    for (const img of root.querySelectorAll("img[data-photo]")) {
      const ph = await photos.get(img.dataset.photo);
      if (ph && isSafeImage(ph.dataUrl)) img.src = ph.dataUrl;
      else img.remove();
    }
  }
  function renderCards(list2, note = null) {
    if (!list2.length) return `<p class="empty">Aucune adresse ne correspond. \xC9largissez un filtre, New York fera le reste.</p>`;
    return `<ul class="cards">${list2.map((p) => {
      const mine = peek(p.id);
      const thumb = mine?.photos?.[0];
      return `<li>
      <button class="card ${mine?.done ? "is-done" : ""} ${shownCode(p.country) ? "card--flag" : ""}" data-open="${esc(p.id)}" style="${flagStyle(p.country)}">
        ${thumb ? `<img class="card__thumb" alt="" data-photo="${esc(thumb)}">` : ""}
        <span class="card__body">
          <span class="kicker">${kickerOf(p)}</span>
          <h3 class="card__title">${esc(p.name)}</h3>
          ${cuisineLine(p)}
          <span class="card__meta">${esc(hoodLabel(p))}${walk(p) || (travel(p) ? ` \xB7 ${esc(travelLabel(travel(p)))}` : "")} ${stars(mine?.rating)}</span>
          ${p.desc || p.about ? `<p class="card__about">${esc(p.desc || p.about)}</p>` : ""}
          <span class="badges">${note ? note(p) : ""}${badges(p, mine)}</span>
        </span>
      </button>
    </li>`;
    }).join("")}</ul>`;
  }
  function today2() {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function frenchDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  }
  function openLine(p) {
    const o = isOpenNow(p);
    return o == null ? "" : `<br><span class="hint">${o ? "Ouvert" : "Ferm\xE9"} en ce moment : il est ${nyClock()} \xE0 New York</span>`;
  }
  var sheet4 = () => document.getElementById("sheet");
  function fact2(label, value, extra = "") {
    return value ? `<div class="fact ${extra}"><div class="fact__label">${esc(label)}</div>${value}</div>` : "";
  }
  async function openDetail(id, onChange2) {
    const p = findPlace(id);
    if (!p) return;
    const mine = entry(p.id);
    const url = safeUrl(p.url);
    const gfText = p.gf === "na" ? "" : [GF[p.gf] ? esc(GF[p.gf]) : "", p.gfNote ? bullets(p.gfNote) : ""].filter(Boolean).join(p.gfNote && p.gfNote.includes(";") ? "" : " : ");
    const brief = p.gf === "na" && p.gfNote && !/^sans objet/i.test(p.gfNote) ? esc(p.gfNote) : "";
    sheet4().innerHTML = `
    <div class="sheet__inner ${shownCode(p.country) ? "sheet--flag" : ""}" style="${flagStyle(p.country)}">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <span class="kicker">${kickerOf(p)} \xB7 ${esc(hoodLabel(p))}</span>
      <h2 id="sheet-title">${esc(p.name)}</h2>
      <button class="btn btn--small fav-btn" data-act="fav" aria-pressed="${isFav(p.id)}">${isFav(p.id) ? "\u2665 Dans mes favoris" : "\u2661 Ajouter aux favoris"}</button>
      ${cuisineLine(p, true)}
      ${p.desc || p.about ? `<p class="sheet__desc">${esc(p.desc || p.about)}</p>` : ""}
      <div class="badges">${badges(p, mine)}</div>
      ${p.pins?.length ? `<div class="minimap" id="minimap" role="img" aria-label="Carte : emplacement de ${esc(p.name)}"></div>` : ""}

      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-act="plan">\u{1F4C5} Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(p.pins?.length || p.address ? directionsUrl(p) : mapsUrl(p.mapsQuery || p.name))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire (Google Maps)</a>
        <button class="btn btn--ghost btn--small" data-act="share">Partager</button>
        <button class="btn btn--ghost btn--small" data-act="friend" aria-pressed="${isFriendPick(p.id) ? "true" : "false"}">${isFriendPick(p.id) ? "\u2605 Dans la s\xE9lection amis" : "\u2606 Pour les amis de passage"}</button>
      </div>

      <section class="mine" aria-label="Mon carnet pour ce lieu">
        <label class="check"><input type="checkbox" data-act="done" ${mine.done ? "checked" : ""}> D\xE9j\xE0 fait</label>
        <div class="visit">
          <button class="btn btn--primary btn--small" data-act="visit-open">\u2713 J'y suis all\xE9e</button>
          <form class="visit-form" hidden>
            <label>Quand <input type="date" name="date" value="${today2()}" max="${today2()}" required></label>
            <label>Un mot pour m'en souvenir (facultatif) <input type="text" name="note" maxlength="300" placeholder="Avec qui, ce que j'ai pris, l'ambiance\u2026"></label>
            <div class="btn-row"><button type="submit" class="btn btn--primary btn--small">Enregistrer</button>
              <button type="button" class="btn btn--ghost btn--small" data-act="visit-cancel">Annuler</button></div>
          </form>
          ${mine.visits.length ? `<ul class="visits" aria-label="Mes passages">${[...mine.visits].map((v, i) => [v, i]).sort((a, b) => b[0].date.localeCompare(a[0].date)).map(([v, i]) => `
            <li><time datetime="${esc(v.date)}">${esc(frenchDate(v.date))}</time><span>${esc(v.note)}</span>
              <button class="btn btn--ghost btn--small link" data-del-visit="${i}" aria-label="Effacer ce passage du ${esc(frenchDate(v.date))}">\xD7</button></li>`).join("")}</ul>` : ""}
        </div>
        <div class="stars" role="group" aria-label="Ma note">
          ${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-star="${n}" aria-pressed="${n <= mine.rating}" aria-label="${n} \xE9toile${n > 1 ? "s" : ""}">\u2605</button>`).join("")}
        </div>
        <label for="note" class="fact__label">Mon appr\xE9ciation</label>
        <textarea id="note" placeholder="Ce que j'ai aim\xE9, avec qui y retourner, le plat \xE0 recommander\u2026">${esc(mine.note)}</textarea>
        <div class="photos" id="photos"></div>
        <label class="btn btn--ghost btn--small">
          + Ajouter une photo
          <input type="file" accept="image/*" data-act="photo" hidden>
        </label>
      </section>

      <div class="facts">
        ${fact2("En bref", [p.desc ? esc(p.about) : "", brief].filter(Boolean).join("<br>"))}
        ${fact2("Format et niveau", esc(p.format || ""))}
        ${Array.isArray(p.plan) && p.plan.length ? fact2("Au programme", `<ul class="fact__list">${p.plan.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
        ${fact2("Adresse", esc(p.address) + (minutes(p) != null ? `<br><span class="hint">\u2248 ${minutes(p)} min \xE0 pied de la station 103 St (ligne 6)</span>` : travel(p)?.estimated ? `<br><span class="hint">${esc(travelLabel(travel(p)))} : calcul approximatif, l'itin\xE9raire exact est dans Google Maps</span>` : "") + (p.trip && !(minutes(p) != null && /^≈?\s*\d+ min à pied$/.test(p.trip)) ? `<div class="hint">Depuis 103 St : ${bullets(p.trip)}</div>` : ""), p.isEdited ? "fact--edited" : "")}
        ${fact2("On y vient pour", esc((p.services || []).join(" \xB7 ")))}
        ${fact2("Horaires", bullets(p.hours) + openLine(p))}
        ${fact2("Par temps de pluie", esc(SHELTER[p.shelter] || ""))}
        ${fact2("R\xE9server", bullets(p.booking))}
        ${fact2("Quand c'est tr\xE8s fr\xE9quent\xE9", bullets(p.crowd || ""))}
        ${fact2("Budget", [esc(p.price), p.priceNote ? bullets(p.priceNote) : ""].filter(Boolean).join(p.priceNote?.includes(";") ? "" : " \xB7 "))}
        ${fact2("Sans gluten", gfText)}
        ${fact2("Occasions", esc((p.tags || []).join(" \xB7 ")))}
        ${url ? fact2("Site", `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url.replace(/^https?:\/\//, ""))}</a>`) : ""}
        ${fact2("V\xE9rification", bullets(p.verification))}
        ${fact2("Point de vigilance", esc(p.auditNote), "fact--audit")}
        ${fact2("Le soir dans le quartier", esc(placeZoneWarning(p)), "fact--audit")}
      </div>

      ${aroundBlock(p)}

      <div class="btn-row">
        <button class="btn btn--ghost btn--small" data-act="edit">${p.isMine ? "Modifier l'adresse" : "Corriger une info"}</button>
        ${p.isEdited ? `<button class="btn btn--ghost btn--small" data-act="reset">Revenir aux infos d'origine</button>` : ""}
        ${p.isMine ? `<button class="btn btn--danger btn--small" data-act="delete">Supprimer</button>` : ""}
      </div>
    </div>`;
    renderPhotos(p.id);
    bindDetail(p, mine, onChange2);
    if (!sheet4().open) sheet4().showModal();
    if (p.pins?.length) miniMap(document.getElementById("minimap"), p);
  }
  function aroundBlock(p) {
    const list2 = around(p);
    if (!list2.length) return "";
    return `<section class="around" aria-labelledby="around-title">
    <h3 id="around-title" class="strip__title">\xC0 faire autour \xB7 moins de 10 min \xE0 pied</h3>
    <div class="around__list">${list2.map(({ q, m }) => `<button class="pick" data-near="${esc(q.id)}">
      <span class="kicker">${esc(q.cuisine || q.placeType || q.category)} \xB7 ${m <= 1 ? "juste \xE0 c\xF4t\xE9" : `${m} min \xE0 pied`}</span>
      <span class="pick__name">${esc(q.name)}</span>
      ${q.hours ? `<span class="hint">${esc(q.hours.length > 90 ? q.hours.slice(0, 88) + "\u2026" : q.hours)}</span>` : ""}
    </button>`).join("")}</div>
  </section>`;
  }
  function placeZoneWarning(p) {
    for (const x of p.pins || []) {
      const z = zoneAt(x.lat, x.lng);
      if (z) return zoneWarning(z);
    }
    return "";
  }
  async function renderPhotos(placeId) {
    const box = document.getElementById("photos");
    const ids = entry(placeId).photos;
    const items = await Promise.all(ids.map((id) => photos.get(id)));
    box.innerHTML = items.filter((ph) => ph && isSafeImage(ph.dataUrl)).map((ph) => `
    <div class="photo"><img src="${esc(ph.dataUrl)}" alt="Photo souvenir"><button data-del-photo="${esc(ph.id)}" aria-label="Supprimer la photo">\xD7</button></div>`).join("");
  }
  function bindDetail(p, mine, onChange2) {
    const root = sheet4();
    root.onclick = async (ev) => {
      const t = ev.target.closest("button, [data-close]");
      if (!t) {
        if (ev.target === root) root.close();
        return;
      }
      if (t.hasAttribute("data-close")) return root.close();
      if (t.dataset.near) {
        root.querySelector(".sheet__inner")?.scrollTo(0, 0);
        return openDetail(t.dataset.near, onChange2);
      }
      if (t.dataset.star) {
        const n = Number(t.dataset.star);
        mine.rating = mine.rating === n ? 0 : n;
        save();
        onChange2();
        return openDetail(p.id, onChange2);
      }
      if (t.dataset.delVisit != null) {
        mine.visits.splice(Number(t.dataset.delVisit), 1);
        save();
        onChange2();
        return openDetail(p.id, onChange2);
      }
      if (t.dataset.delPhoto) {
        await removePhoto(p.id, t.dataset.delPhoto);
        onChange2();
        return renderPhotos(p.id);
      }
      switch (t.dataset.act) {
        case "visit-open": {
          const form = root.querySelector(".visit-form");
          form.hidden = false;
          t.hidden = true;
          form.querySelector('[name="note"]').focus();
          return;
        }
        case "visit-cancel":
          return openDetail(p.id, onChange2);
        case "fav":
          toast(toggleFav(p.id) ? "Ajout\xE9 aux favoris : il appara\xEEt sur la carte des favoris" : "Retir\xE9 des favoris");
          onChange2();
          return openDetail(p.id, onChange2);
        case "friend":
          toggleFriendPick(p.id);
          toast(isFriendPick(p.id) ? "Ajout\xE9 \xE0 la s\xE9lection amis" : "Retir\xE9 de la s\xE9lection amis");
          return openDetail(p.id, onChange2);
        case "plan":
          return openPlan({ id: p.id, name: p.name, address: p.address, hours: p.hours, details: [p.hours, p.booking].filter(Boolean).join(" \xB7 ") }, { back: () => openDetail(p.id, onChange2) });
        case "share":
          return shareText({ title: p.name, text: [p.address, p.desc || p.about].filter(Boolean).join("\n"), url: safeUrl(p.url) || mapsUrl(p.mapsQuery || p.name) });
        case "edit":
          root.close();
          return openForm(p, onChange2);
        case "reset":
          mine.edits = {};
          save();
          onChange2();
          toast("Infos d'origine r\xE9tablies");
          return openDetail(p.id, onChange2);
        case "delete":
          if (!confirm(`Supprimer \xAB ${p.name} \xBB de mon carnet ?`)) return;
          for (const ph of mine.photos) await photos.delete(ph);
          carnet.custom = carnet.custom.filter((c) => c.id !== p.id);
          delete carnet.places[p.id];
          save();
          onChange2();
          root.close();
          toast("Adresse supprim\xE9e");
      }
    };
    root.querySelector('[data-act="done"]').onchange = (e) => {
      mine.done = e.target.checked;
      save();
      onChange2();
    };
    root.querySelector(".visit-form").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const date = String(fd.get("date") || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        toast("Choisissez une date");
        return;
      }
      mine.visits.push({ date, note: String(fd.get("note") || "").trim().slice(0, 300) });
      mine.done = true;
      save();
      onChange2();
      toast("Souvenir ajout\xE9 au carnet");
      openDetail(p.id, onChange2);
    };
    root.querySelector("#note").oninput = (e) => {
      mine.note = e.target.value;
      save();
    };
    root.querySelector('[data-act="photo"]').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        await addPhoto(p.id, file);
        toast("Photo ajout\xE9e");
        renderPhotos(p.id);
        onChange2();
      } catch {
        toast("Cette photo n'a pas pu \xEAtre lue.");
      }
      e.target.value = "";
    };
  }

  // js/quotes.js
  var lastIndex = -1;
  var hidden = () => carnet.hiddenQuotes ||= [];
  function pool() {
    const h = new Set(hidden());
    return [...ref.quotes, ...carnet.myQuotes.map((q) => ({ ...q, category: "Ma citation" }))].filter((q) => !h.has(q.text));
  }
  var shown = null;
  function draw() {
    const list2 = pool();
    if (list2.length < 2) return list2[0];
    let i;
    do {
      i = Math.floor(Math.random() * list2.length);
    } while (i === lastIndex);
    lastIndex = i;
    return list2[i];
  }
  var LYRICS_TIMEOUT_MS = 9e3;
  function lyricsFallback(el, q, why) {
    const url = safeUrl(q.lyrics);
    el.innerHTML = url ? `<p class="boost__meta">${why} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Voir les paroles sur Genius</a></p>` : "";
  }
  var lyricsOpen = false;
  var lyricsOn = () => lyricsOpen;
  function setLyricsOn(on2) {
    lyricsOpen = on2;
  }
  function lyricsToggle(on2) {
    return `<button class="btn btn--listen btn--small" data-action="toggle-lyrics" aria-expanded="${on2}">${on2 ? "Masquer les paroles" : "\u266A Voir les paroles"}</button>`;
  }
  function mountLyrics(root, q) {
    const el = root.querySelector("[data-lyrics]");
    if (!el) return;
    const t = root.querySelector('[data-action="toggle-lyrics"]');
    if (t) t.outerHTML = lyricsToggle(lyricsOn());
    if (!lyricsOn()) {
      el.innerHTML = "";
      return;
    }
    if (!q.geniusId) return lyricsFallback(el, q, "");
    if (!navigator.onLine) return lyricsFallback(el, q, "Paroles indisponibles hors ligne.");
    el.innerHTML = `<p class="boost__meta lyrics__wait">Chargement des paroles\u2026</p>
    <iframe class="lyrics__frame" title="Paroles de ${esc(q.text)}" loading="eager"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      src="paroles.html?id=${encodeURIComponent(String(q.geniusId).replace(/\D/g, ""))}"></iframe>`;
    const frame = el.querySelector("iframe");
    let done2 = false;
    const onMsg = (e) => {
      if (e.source !== frame.contentWindow || !e.data || !e.data.paroles) return;
      if (!el.isConnected) return window.removeEventListener("message", onMsg);
      if (e.data.paroles === "ok") {
        done2 = true;
        el.classList.add("is-ready");
        frame.style.height = Math.min(Math.max(Number(e.data.h) || 0, 120), 4e3) + "px";
      } else if (!done2) {
        window.removeEventListener("message", onMsg);
        lyricsFallback(el, q, "Les paroles n'ont pas pu s'afficher.");
      }
    };
    window.addEventListener("message", onMsg);
    setTimeout(() => {
      if (done2 || !el.isConnected) return;
      window.removeEventListener("message", onMsg);
      lyricsFallback(el, q, "Les paroles n'ont pas pu s'afficher.");
    }, LYRICS_TIMEOUT_MS);
  }
  function quoteHtml(q) {
    if (!q) return "";
    const del = `<p class="boost__meta"><button class="linklike" data-action="hide-quote">Retirer du tirage</button></p>`;
    if (q.kind === "song") {
      const listen = safeUrl(q.listen);
      return `
    <p class="boost__quote">\u266A ${esc(q.text)}</p>
    <div class="boost__meta">${esc(q.author)}</div>
    <div class="btn-row boost__listen">
      ${q.geniusId || q.lyrics ? lyricsToggle(lyricsOn()) : ""}
      ${listen ? `<a class="btn btn--listen btn--small" href="${esc(listen)}" target="_blank" rel="noopener noreferrer">\u25B6 \xC9couter sur YouTube</a>` : ""}
    </div>
    <div class="lyrics" data-lyrics></div>${del}`;
    }
    const who = [q.author, q.source].filter(Boolean).join(" \xB7 ");
    const lang = q.lang ? ` lang="${esc(q.lang)}"` : "";
    return `
    <blockquote class="boost__quote"${lang}>\xAB ${esc(q.text)} \xBB</blockquote>
    ${who ? `<div class="boost__meta">${esc(who)}</div>` : ""}${del}`;
  }
  function renderBoost() {
    return `
    <section class="boost" aria-labelledby="boost-title">
      <span class="kicker" id="boost-title">Boost du jour</span>
      <div class="boost__body is-empty" aria-live="polite"></div>
      <div class="btn-row"><button class="btn btn--accent btn--small" data-action="draw-quote">\u2726 Tirer au sort</button></div>
    </section>`;
  }
  function bindBoost(root) {
    const btn = root.querySelector('[data-action="draw-quote"]');
    if (!btn) return;
    const body = root.querySelector(".boost__body");
    body.addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b || !shown) return;
      if (b.dataset.action === "toggle-lyrics") {
        setLyricsOn(!lyricsOn());
        mountLyrics(body, shown);
      } else if (b.dataset.action === "hide-quote") {
        hidden().push(shown.text);
        save();
        body.innerHTML = `<p class="boost__meta">Retir\xE9e du tirage. <button class="linklike" data-action="undo-hide">Annuler</button></p>`;
      } else if (b.dataset.action === "undo-hide") {
        const i = hidden().lastIndexOf(shown.text);
        if (i > -1) hidden().splice(i, 1);
        save();
        body.innerHTML = quoteHtml(shown);
        if (shown.kind === "song") mountLyrics(body, shown);
      }
    });
    btn.onclick = () => {
      const body2 = root.querySelector(".boost__body");
      body2.classList.add("is-leaving");
      setTimeout(() => {
        shown = draw();
        lyricsOpen = false;
        body2.innerHTML = quoteHtml(shown);
        body2.classList.toggle("is-empty", !shown);
        if (shown && shown.kind === "song") mountLyrics(body2, shown);
        body2.classList.remove("is-leaving");
      }, 350);
    };
  }
  function renderMyQuotes() {
    return `
    <details class="panel">
      <summary>Mes citations (${carnet.myQuotes.length})${hidden().length ? ` \xB7 ${hidden().length} retir\xE9e(s)` : ""}</summary>
      <p class="hint">Elles rejoignent le tirage au sort et restent uniquement sur ce t\xE9l\xE9phone.</p>
      <ul class="link-list">${carnet.myQuotes.map((q, i) => `
        <li><span>\xAB ${esc(q.text)} \xBB${q.author ? ` \xB7 ${esc(q.author)}` : ""}</span>
        <button class="btn btn--ghost btn--small" data-del-quote="${i}" aria-label="Supprimer">\xD7</button></li>`).join("")}
      </ul>
      ${hidden().length ? `<div class="filter-group__label">Retir\xE9es du tirage (${hidden().length})</div>
      <ul class="link-list">${hidden().map((t, i) => `
        <li><span>\xAB ${esc(t)} \xBB</span>
        <button class="btn btn--ghost btn--small" data-unhide="${i}">Remettre</button></li>`).join("")}</ul>` : ""}
      <form class="form" data-form="quote">
        <label>Citation <textarea name="text" required></textarea></label>
        <label>Auteur ou source (optionnel) <input type="text" name="author"></label>
        <button class="btn btn--primary btn--small" type="submit">Ajouter</button>
      </form>
    </details>`;
  }
  function bindMyQuotes(root, rerender) {
    const form = root.querySelector('[data-form="quote"]');
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const text = fd.get("text").trim();
      if (!text) return;
      carnet.myQuotes.push({ text, author: fd.get("author").trim() });
      save();
      toast("Citation ajout\xE9e au tirage");
      rerender();
    };
    root.querySelectorAll("[data-unhide]").forEach((b) => b.onclick = () => {
      hidden().splice(Number(b.dataset.unhide), 1);
      save();
      toast("Remise dans le tirage");
      rerender();
    });
    root.querySelectorAll("[data-del-quote]").forEach((b) => b.onclick = () => {
      carnet.myQuotes.splice(Number(b.dataset.delQuote), 1);
      save();
      rerender();
    });
  }

  // js/carnet.js
  var WARN_RATIO = 0.8;
  var LOCALSTORAGE_SOFT_LIMIT = 45e5;
  function renderCarnet() {
    const entries = Object.values(carnet.places);
    const done2 = entries.filter((e) => e.done).length;
    const five = entries.filter((e) => e.rating === 5).length;
    const total = ref.places.length + carnet.custom.length;
    return `
    <h2 class="section-title">Mon Carnet</h2>
    <p class="lede">Tout ce qui est ici reste sur ce t\xE9l\xE9phone. Rien n'est envoy\xE9 ailleurs.</p>

    <section class="panel stats" aria-label="Bilan">
      <div><div class="stat__n">${done2}</div><div class="stat__l">d\xE9j\xE0 faits sur ${total}</div></div>
      <div><div class="stat__n">${five}</div><div class="stat__l">coups de c\u0153ur \u2605\u2605\u2605\u2605\u2605</div></div>
      <div><div class="stat__n">${carnet.custom.length}</div><div class="stat__l">adresses ajout\xE9es</div></div>
    </section>

    ${renderFavs()}

    ${renderSouvenirs()}

    ${renderPassport()}

    ${renderEventWishes()}

    <section class="panel">
      <h3>Mes adresses</h3>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-action="add-place">+ Ajouter une adresse</button></div>
      ${carnet.custom.length ? renderCards(carnet.custom.map((p) => ({ ...p, isMine: true }))) : `<p class="hint">Les adresses que vous ajoutez appara\xEEtront ici et dans tous les onglets.</p>`}
    </section>

    ${renderMyQuotes()}

    <section class="panel" aria-labelledby="backup-title">
      <h3 id="backup-title">Sauvegarde</h3>
      <p class="hint">Votre carnet n'existe que sur ce t\xE9l\xE9phone. La sauvegarde en fait une copie que vous rangez o\xF9 vous voulez (iCloud Drive conseill\xE9). Sur iPhone : \xAB Exporter \xBB, puis \xAB Enregistrer dans Fichiers \xBB. Pour restaurer : \xAB Importer \xBB et choisir ce fichier. Le mode d'emploi (bouton ? en haut) explique tout.</p>
      <p class="hint" id="last-backup">${backupLine()}</p>
      <div class="btn-row">
        <button class="btn btn--primary btn--small" data-action="export">Exporter ma sauvegarde (JSON)</button>
        <label class="btn btn--ghost btn--small">Importer une sauvegarde (JSON)
          <input type="file" accept="application/json,.json" data-action="import" hidden></label>
      </div>
      <p class="hint">${carnet.updatedAt ? `Derni\xE8re modification : ${new Date(carnet.updatedAt).toLocaleString("fr-FR")}` : "Aucune donn\xE9e personnelle pour l'instant."}</p>
      <div class="filter-group__label">Espace local utilis\xE9</div>
      <div class="meter" id="meter"><span style="width:0%"></span></div>
      <p class="hint" id="meter-text">Calcul en cours\u2026</p>
    </section>`;
  }
  function renderSouvenirs() {
    const all = [];
    for (const [id, e] of Object.entries(carnet.places)) {
      const p = (e.visits || []).length ? findPlace(id) : null;
      if (p) for (const v of e.visits) all.push({ ...v, id, name: p.name, zone: p.zone });
    }
    all.sort((a, b) => b.date.localeCompare(a.date));
    const months = /* @__PURE__ */ new Map();
    for (const v of all) {
      const [y, m] = v.date.split("-").map(Number);
      const key = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      if (!months.has(key)) months.set(key, []);
      months.get(key).push(v);
    }
    return `
    <section class="panel souvenirs" aria-labelledby="souvenirs-title">
      <h3 id="souvenirs-title">Mes souvenirs</h3>
      ${all.length ? [...months].map(([month, list2]) => `
        <h4>${esc(month.charAt(0).toUpperCase() + month.slice(1))}</h4>
        ${list2.map((v) => `<button class="souvenir" data-open="${esc(v.id)}"><strong>${esc(v.name)}</strong>
          <span class="hint">${esc(frenchDate(v.date))} \xB7 ${esc(v.zone || "")}${v.note ? ` \xB7 ${esc(v.note)}` : ""}</span></button>`).join("")}`).join("") : `<p class="hint">Sur la fiche d'un lieu, touchez \xAB J'y suis all\xE9e \xBB : la date et un petit mot s'ajoutent ici, pour garder une trace de votre ann\xE9e \xE0 New York.</p>`}
    </section>`;
  }
  function backupLine() {
    const d = lastBackup();
    return d ? `Derni\xE8re sauvegarde export\xE9e depuis ce t\xE9l\xE9phone : ${esc(d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}.` : "Aucune sauvegarde export\xE9e depuis ce t\xE9l\xE9phone pour l'instant.";
  }
  var FAM_COLOR = { sortir: "#B3135F", decouvrir: "#0B6E4F", vivre: "#B4480A", soin: "#5A2A86", visite: "#0B5C8C" };
  var favRub = "all";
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
    const shown2 = favRub === "all" ? items : items.filter((x) => x.rubs.includes(favRub));
    return `
    <section class="panel favs" aria-labelledby="favs-title">
      <h3 id="favs-title">\u2665 Ma carte des favoris</h3>
      ${items.length ? `
        <div class="chips chips--wrap" role="group" aria-label="Rubrique">
          <button class="chip" data-fav-rub="all" aria-pressed="${favRub === "all"}">Toutes (${items.length})</button>
          ${rubs.map((r) => `<button class="chip" data-fav-rub="${esc(r.id)}" aria-pressed="${favRub === r.id}"><span class="fav-dot" style="background:${FAM_COLOR[r.fam]}"></span>${esc(r.title)} (${items.filter((x) => x.rubs.includes(r.id)).length})</button>`).join("")}
        </div>
        <div class="bigmap favs__map" id="favmap" role="img" aria-label="Carte de mes favoris"></div>
        <p class="hint">${FAMILIES.filter((f) => items.some((x) => x.color === FAM_COLOR[f.id])).map((f) => `<span class="fav-dot" style="background:${FAM_COLOR[f.id]}"></span>${esc(f.title)}`).join(" \xB7 ")}</p>
        <details><summary>La liste (${shown2.length})</summary>${renderCards(shown2.map((x) => x.p))}</details>` : `<p class="hint">Touchez \xAB \u2661 Ajouter aux favoris \xBB sur une fiche : un c\u0153ur s'ajoute ici, sur la carte, et dans la \xAB \u2665 Carte des favoris \xBB de sa rubrique.</p>`}
    </section>`;
  }
  function bindCarnet(root, rerender) {
    const fm = root.querySelector("#favmap");
    if (fm) {
      const items = favItems();
      favMap(fm, favRub === "all" ? items : items.filter((x) => x.rubs.includes(favRub)), (id) => openDetail(id, rerender));
    }
    root.querySelectorAll("[data-fav-rub]").forEach((b) => b.onclick = () => {
      favRub = b.dataset.favRub;
      rerender();
    });
    bindMyQuotes(root, rerender);
    bindEventWishes(root, rerender);
    root.querySelector('[data-action="export"]').onclick = exportBackup;
    root.querySelector('[data-action="import"]').onchange = (e) => importBackup(e.target.files[0], rerender);
    updateMeter();
  }
  async function updateMeter() {
    const ls = localStorageBytes();
    const all = await photos.all().catch(() => []);
    const photoBytes = all.reduce((n, p) => n + p.dataUrl.length * 0.75, 0);
    let ratio = ls / LOCALSTORAGE_SOFT_LIMIT;
    let detail = `Carnet ${formatBytes(ls)} \xB7 ${all.length} photo(s) ${formatBytes(photoBytes)}`;
    if (navigator.storage?.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      if (quota) {
        ratio = Math.max(ratio, usage / quota);
        detail += ` \xB7 ${formatBytes(usage)} utilis\xE9s sur ${formatBytes(quota)} disponibles`;
      }
    }
    const meter = document.getElementById("meter");
    if (!meter) return ratio;
    meter.firstElementChild.style.width = Math.min(100, Math.max(2, ratio * 100)).toFixed(0) + "%";
    meter.classList.toggle("is-high", ratio > WARN_RATIO);
    document.getElementById("meter-text").textContent = detail + (ratio > WARN_RATIO ? " \xB7 Pensez \xE0 exporter une sauvegarde et \xE0 all\xE9ger quelques photos." : "");
    return ratio;
  }
  async function checkQuota() {
    await askPersistence();
    const ratio = await updateMeter();
    if (ratio > WARN_RATIO) toast("La m\xE9moire locale se remplit : pensez \xE0 exporter une sauvegarde.", 5e3);
  }
  async function exportBackup() {
    const payload = {
      app: "i-love-ny",
      format: 1,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      carnet,
      photos: await photos.all()
    };
    const name = `i-love-ny-sauvegarde-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: name });
        backupDone();
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
    backupDone();
    toast("Sauvegarde export\xE9e");
  }
  function backupDone() {
    markBackup();
    const el = document.getElementById("last-backup");
    if (el) el.textContent = backupLine().replace(/&#39;/g, "'");
  }
  var MAX_BACKUP_BYTES = 200 * 1024 * 1024;
  async function importBackup(file, rerender) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      toast("Ce fichier est trop volumineux pour \xEAtre une sauvegarde I \u2665 NY.");
      return;
    }
    let data;
    try {
      data = JSON.parse(await file.text());
      if (!data || data.app !== "i-love-ny" || typeof data.carnet !== "object" || !data.carnet) throw new Error("format");
    } catch {
      toast("Ce fichier n'est pas une sauvegarde I \u2665 NY valide.");
      return;
    }
    const list2 = (Array.isArray(data.photos) ? data.photos : []).map(sanitizePhoto).filter(Boolean);
    const when = typeof data.exportedAt === "string" && !Number.isNaN(Date.parse(data.exportedAt)) ? ` du ${new Date(data.exportedAt).toLocaleDateString("fr-FR")}` : "";
    if (!confirm(`Remplacer le carnet actuel par cette sauvegarde${when} ?
Ce qui n'y figure pas sera perdu.`)) return;
    try {
      replaceAll(data.carnet);
      await photos.clear();
      for (const p of list2) await photos.put(p);
      toast("Sauvegarde restaur\xE9e");
      rerender();
    } catch {
      toast("La restauration a \xE9chou\xE9 : la m\xE9moire du t\xE9l\xE9phone est peut-\xEAtre pleine.", 5e3);
    }
  }

  // js/moods.js
  function myVideos() {
    if (!carnet.myVideos) {
      const old = (carnet.moods || []).flatMap((m) => m.links || []);
      const known = new Set((ref.yoga?.groups || []).flatMap((g) => g.channels.map((c) => c.url)));
      carnet.myVideos = old.filter((l) => l.url && !known.has(l.url));
    }
    return carnet.myVideos;
  }
  var card = (c) => `
  <a class="yoga-card" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer">
    <span class="yoga-card__top"><span class="yoga-card__style">${esc(c.style)}</span><span class="yoga-card__lang">${esc(c.lang)}</span></span>
    <span class="yoga-card__name">${esc(c.name)}</span>${c.subs ? `
    <span class="yoga-card__subs">${esc(c.subs)} sur YouTube</span>` : ""}
    <span class="yoga-card__desc">${esc(c.desc)}</span>
  </a>`;
  function renderYoga() {
    const y = ref.yoga;
    if (!y) return `<h2 class="section-title">Yoga</h2><p class="lede">Contenu indisponible.</p>`;
    const mine = myVideos();
    return `
    <h2 class="section-title">Yoga</h2>
    <nav class="yoga-nav" aria-label="Types de yoga">${y.groups.map((g) => `
      <button type="button" data-yoga-jump="${esc(g.id)}" style="--c:${esc(g.color)}">${esc(g.title)}</button>`).join("")}
    </nav>
    ${y.groups.map((g) => `
      <section class="yoga-group" id="yoga-${esc(g.id)}" style="--c:${esc(g.color)}" aria-labelledby="yoga-h-${esc(g.id)}">
        <header class="yoga-group__head${g.img ? " yoga-group__head--img" : ""}">
          ${g.img ? `<img class="yoga-group__img" src="${esc(g.img)}" alt=""${g.pos ? ` style="object-position:${esc(g.pos)}"` : ""} loading="lazy" decoding="async" width="960" height="540">` : ""}
          <h3 id="yoga-h-${esc(g.id)}" tabindex="-1">${esc(g.title)}</h3>
          <p>${esc(g.intro)}</p>
        </header>
        <div class="yoga-grid">${g.channels.map(card).join("")}</div>
      </section>`).join("")}
    <section class="panel">
      <h3>Mes vid\xE9os</h3>
      <ul class="link-list">${mine.map((l, i) => `
        <li><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.title || l.url)}</a>
          <button class="btn btn--ghost btn--small" data-del-video="${i}" aria-label="Supprimer">\xD7</button></li>`).join("") || `<li class="hint">Les vid\xE9os que vous ajoutez restent sur ce t\xE9l\xE9phone.</li>`}
      </ul>
      <form class="form" data-form="video">
        <label>Lien YouTube <input type="url" name="url" required placeholder="https://"></label>
        <label>Titre (optionnel) <input type="text" name="title"></label>
        <button class="btn btn--primary btn--small" type="submit">Ajouter</button>
      </form>
    </section>`;
  }
  function bindYoga(root, rerender) {
    root.querySelectorAll("[data-yoga-jump]").forEach((b) => b.onclick = () => {
      const t = root.querySelector(`#yoga-${b.dataset.yogaJump}`);
      if (t) {
        t.scrollIntoView({ behavior: "smooth", block: "start" });
        t.querySelector("h3")?.focus({ preventScroll: true });
      }
    });
    const form = root.querySelector('[data-form="video"]');
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const url = safeUrl(fd.get("url"));
      if (!url) {
        toast("Lien invalide : il doit commencer par https://");
        return;
      }
      myVideos().push({ title: fd.get("title").trim(), url });
      save();
      toast("Vid\xE9o ajout\xE9e");
      rerender();
    };
    root.querySelectorAll("[data-del-video]").forEach((b) => b.onclick = () => {
      myVideos().splice(Number(b.dataset.delVideo), 1);
      save();
      rerender();
    });
  }

  // js/walks.js
  var state = { dur: "all", theme: "all", zone: "all" };
  var ZONES3 = ["Uptown", "Midtown", "Downtown", "Brooklyn", "Queens", "Bronx", "Staten Island"];
  var sheet5 = () => document.getElementById("sheet");
  var DUR = [["all", "Toutes"], ["30", "30 min"], ["60", "1 h"], ["120", "2 h"]];
  var durLabel2 = (d) => d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`;
  function list() {
    return ref.walks.filter((w) => (state.dur === "all" || String(w.duration) === state.dur) && (state.theme === "all" || w.theme === state.theme) && (state.zone === "all" || w.zone === state.zone));
  }
  function chips(key, options3) {
    return options3.map(([v, l]) => `<button class="chip" data-walk-f="${key}" data-value="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`).join("");
  }
  function renderWalks() {
    if (!ref.walks?.length) return "";
    const themes = [...new Set(ref.walks.map((w) => w.theme))].sort((a, b) => a.localeCompare(b, "fr"));
    const items = list();
    return `
    <section class="walks" aria-labelledby="walks-title">
      <h2 class="section-title" id="walks-title">Balades \xE0 th\xE8me</h2>
      <p class="lede">Un d\xE9part en m\xE9tro, des \xE9tapes dans l'ordre, une pause sans gluten. Ou simplement fl\xE2ner.</p>
      <div class="filter-group"><div class="filter-group__label">Quartier</div><div class="chips">${chips("zone", [["all", "Partout"], ...ZONES3.filter((z) => ref.walks.some((w) => w.zone === z)).map((z) => [z, z])])}</div></div>
      <div class="filter-group"><div class="filter-group__label">Dur\xE9e</div><div class="chips">${chips("dur", DUR)}</div></div>
      <div class="filter-group"><div class="filter-group__label">Th\xE8me</div><div class="chips">${chips("theme", [["all", "Tous"], ...themes.map((t) => [t, t])])}</div></div>
      <div class="walk-list">
        ${items.map((w) => `
          <button class="walk-card walk-card--${w.duration}" data-walk="${esc(w.id)}">
            <span class="walk-card__dur">${esc(durLabel2(w.duration))}</span>
            <span class="walk-card__body">
              <span class="kicker">${esc(w.theme)} \xB7 ${esc(w.area)}</span>
              <span class="walk-card__title">${esc(w.title)}</span>
              <span class="walk-card__meta">${w.stops.length} \xE9tapes \xB7 \u2248 ${w.walkMinutes} min de marche${w.gf && w.cafe && walkPauses(w).cafeIsGf ? " \xB7 caf\xE9 sans gluten" : `${w.cafe ? " \xB7 caf\xE9" : ""}${w.gf ? " \xB7 pause GF" : ""}`}${w.safety && w.safety.level === "jour" ? " \xB7 s\xFBre de jour mais moins le soir" : ""}</span>
              ${w.desc ? `<span class="walk-card__desc">${esc(w.desc)}</span>` : ""}
            </span>
          </button>`).join("") || `<p class="empty">Aucune balade pour cette combinaison.</p>`}
      </div>
    </section>
    <h2 class="section-title">Grandes balades et plages</h2>`;
  }
  function directionsUrl2(w) {
    const pts = w.stops.map((s) => `${s.lat},${s.lng}`);
    const q = new URLSearchParams({ api: "1", origin: pts[0], destination: pts[pts.length - 1], travelmode: "walking" });
    if (pts.length > 2) q.set("waypoints", pts.slice(1, -1).join("|"));
    return `https://www.google.com/maps/dir/?${q}`;
  }
  var norm3 = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
  var sameName = (a, b) => {
    const x = norm3(a), y = norm3(b);
    return !!x && !!y && (x === y || Math.min(x.length, y.length) >= 6 && (x.startsWith(y) || y.startsWith(x)));
  };
  function walkPauses(w) {
    const gf = w.gf ? findPlace(w.gf) : null;
    const c = w.cafe || null;
    const isStop = (id, name) => w.stops.findIndex((s) => id && s.place === id || sameName(s.name, name));
    const gfStop = gf ? isStop(gf.id, gf.name) : -1;
    const cafeIsGf = !!(gf && c && (c.place === gf.id || sameName(c.name, gf.name)));
    const cafeStop = c && !cafeIsGf ? isStop(c.place, c.name) : -1;
    return { gf, gfStop, cafeIsGf, cafeStop };
  }
  function cafeBlock(w) {
    const c = w.cafe;
    const d = walkPauses(w);
    if (!c || d.cafeIsGf || d.cafeStop >= 0) return "";
    const p = c.place ? findPlace(c.place) : null;
    const name = p ? `<button class="stop__name stop__name--link" data-open="${esc(p.id)}">${esc(c.name)}</button>` : `<span class="stop__name">${esc(c.name)}</span>`;
    const line = [c.address, c.rating].filter(Boolean).join(" \xB7 ");
    return `<div class="walk-gf walk-cafe"><span class="kicker">Caf\xE9 en route</span>${name}<span class="stop__note">${esc(line)}</span>${c.note ? `<span class="stop__note">${esc(c.note)}</span>` : ""}</div>`;
  }
  function openWalk(id, openPlace2) {
    const w = ref.walks.find((x) => x.id === id);
    if (!w) return;
    const { gf, gfStop, cafeIsGf, cafeStop } = walkPauses(w);
    const c = w.cafe;
    const stopBadge = (i) => [i === gfStop ? cafeIsGf ? "Pause caf\xE9, sans gluten" : "Pause sans gluten" : "", i === cafeStop ? "Caf\xE9 en route" : ""].filter(Boolean).join(" \xB7 ");
    sheet5().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <span class="kicker">${esc(w.theme)} \xB7 ${esc(durLabel2(w.duration))} \xB7 ${esc(w.area)}</span>
      <h2 id="sheet-title">${esc(w.title)}</h2>
      ${w.desc ? `<p class="sheet__desc">${esc(w.desc)}</p>` : ""}
      <div class="walk-start"><b>D\xE9part</b> ${bullets(w.start)}</div>
      ${w.season ? `<div class="walk-season"><b>Au fil des saisons</b> ${bullets(w.season)}</div>` : ""}
      ${w.safety ? `<p class="walk-safety walk-safety--${esc(w.safety.level)}"><b>${w.safety.level === "jour" ? "De jour" : "Le soir"}</b> ${esc(w.safety.text)}</p>` : ""}
      ${walkZoneNote(w)}
      <div class="minimap walkmap" id="walkmap" role="img" aria-label="Carte du parcours : ${w.stops.length} \xE9tapes num\xE9rot\xE9es"></div>
      <ol class="stops">
        ${w.stops.map((s, i) => `
          <li class="stop">
            <span class="stop__n" aria-hidden="true">${i + 1}</span>
            <span class="stop__body">
              ${stopBadge(i) ? `<span class="kicker">${esc(stopBadge(i))}</span>` : ""}
              ${s.place ? `<button class="stop__name stop__name--link" data-open="${esc(s.place)}">${esc(s.name)}</button>` : `<span class="stop__name">${esc(s.name)}</span>`}
              <span class="stop__note">${esc(s.note)}</span>
              ${i === gfStop && w.gfNote ? `<div class="stop__note">${bullets(w.gfNote)}</div>` : ""}
            </span>
          </li>`).join("")}
      </ol>
      ${gf && gfStop >= 0 ? "" : gf ? `<div class="walk-gf${cafeIsGf ? " walk-cafe" : ""}"><span class="kicker">${cafeIsGf ? "Pause caf\xE9, sans gluten" : "Pause sans gluten"}</span>
        <button class="stop__name stop__name--link" data-open="${esc(gf.id)}">${esc(gf.name)}</button>
        <span class="stop__note">${esc([gf.cuisine || gf.placeType, gf.address].filter(Boolean).join(" \xB7 "))}${cafeIsGf && c.rating ? ` \xB7 ${esc(c.rating)}` : ""}</span>
        ${w.gfNote ? `<div class="stop__note">${bullets(w.gfNote)}</div>` : ""}
        ${cafeIsGf && c.note ? `<span class="stop__note">${esc(c.note)}</span>` : ""}</div>` : w.gfNote ? `<div class="walk-gf"><span class="kicker">Pause sans gluten</span><div class="stop__note">${bullets(w.gfNote)}</div></div>` : ""}
      ${cafeBlock(w)}
      <p class="hint">Marche effective \u2248 ${w.walkMinutes} min ; le reste du temps est pour regarder. Trac\xE9 indicatif : Google Maps donne le chemin exact.</p>
      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-plan-walk>\u{1F4C5} Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(directionsUrl2(w))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire \xE0 pied dans Google Maps</a>
      </div>
    </div>`;
    sheet5().onclick = (e) => {
      if (e.target === sheet5() || e.target.closest("[data-close]")) return sheet5().close();
      if (e.target.closest("[data-plan-walk]")) return openPlan({ id: w.id, name: `Balade : ${w.title}`, address: String(w.start || "").split("\n")[0], details: `${durLabel2(w.duration)} \xB7 ${w.area}` }, { minutes: Math.max(60, w.duration), back: () => openWalk(id, openPlace2) });
      const o = e.target.closest("[data-open]");
      if (o) openPlace2(o.dataset.open);
    };
    if (!sheet5().open) sheet5().showModal();
    walkMap(document.getElementById("walkmap"), w);
  }
  function handleWalkClick(t, rerender, openPlace2) {
    if (t.dataset.walkF) {
      state[t.dataset.walkF] = t.dataset.value;
      rerender();
      return true;
    }
    if (t.dataset.walk) {
      openWalk(t.dataset.walk, openPlace2);
      return true;
    }
    return false;
  }
  function walkZoneNote(w) {
    const hit = w.stops.map((s, i) => zoneAt(s.lat, s.lng) ? i + 1 : 0).filter(Boolean);
    if (!hit.length) return "";
    return `<p class="walk-safety walk-safety--jour"><b>Le soir</b> ${hit.length > 1 ? "Les \xE9tapes" : "L'\xE9tape"} ${hit.join(", ")} ${hit.length > 1 ? "sont" : "est"} dans un secteur \xE0 \xE9viter le soir et la nuit (en rouge sur la carte) : faire cette balade de jour.</p>`;
  }

  // js/help.js
  var isInstalled = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
  var HELP = `
  <div class="sheet__inner help">
    <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
    <span class="kicker">Mode d'emploi</span>
    <h2 id="help-title">Bien utiliser l'appli</h2>
    <p class="help__lead">L'essentiel en deux minutes. Touchez un titre pour l'ouvrir.</p>

    <details class="help__block" open>
      <summary>Se rep\xE9rer</summary>
      <ul>
        <li><strong>Accueil</strong>, de haut en bas :
          <ul>
            <li>la date du jour ;</li>
            <li>le Boost du jour ;</li>
            <li>les cartes d'anglais du jour (Word on the Street) : touchez la carte pour la retourner ;</li>
            <li>\xAB Envie de quoi ? \xBB \u203A \xAB Quel jour, quelle heure ? \xBB ouvre Chercher avec aujourd'hui et le moment pr\xE9sent d\xE9j\xE0 choisis, juste en dessous, on choisit son envie dans \xAB Quoi ? \xBB ;</li>
            <li>puis \xAB Cette semaine \xBB : trois id\xE9es (un cours, une sortie, un resto o\xF9 l'on peut manger sans gluten). \xAB \u{1F4C5} Je le cale \xBB fait choisir un jour, puis l'heure de d\xE9but et de fin dans deux menus d\xE9roulants (\xAB Autre\u2026 \xBB pour une heure pr\xE9cise), et cr\xE9e le rendez-vous pour l'agenda du t\xE9l\xE9phone. \xAB Trois autres id\xE9es \xBB en propose d'autres ;</li>
            <li>\xAB Bient\xF4t \xE0 New York \xBB et les id\xE9es de saison ;</li>
            <li>\xAB Mes rubriques \xBB : une ligne par rubrique, rang\xE9es par famille. Les pastilles de couleur m\xE8nent directement \xE0 une famille.</li>
          </ul>
        </li>
        <li><strong>Dans une rubrique</strong> : la rang\xE9e de boutons en haut m\xE8ne aux autres rubriques ; \xAB \u2190 Accueil \xBB ram\xE8ne \xE0 l'accueil.</li>
        <li><strong>Chercher</strong> : tout sur une seule page, de haut en bas :
          <ul>
            <li><strong>Quand ?</strong> : \xAB Maintenant \xBB, ou un jour puis un moment (matin, midi, apr\xE8s-midi, soir, tard). La liste ne garde que ce qui est ouvert \xE0 ce moment-l\xE0, heure de New York : \xAB Ouvert \xE0 ce moment-l\xE0 \xBB = horaires relev\xE9s sur Google Maps ; \xAB Sans doute ouvert \xBB = horaires lus sur la fiche ou habitudes du lieu, \xE0 v\xE9rifier. Une case montre aussi les lieux aux horaires inconnus ;</li>
            <li><strong>Quoi ?</strong> : une ou plusieurs envies (brunch, balade, mus\xE9e\u2026) ;</li>
            <li><strong>O\xF9 ?</strong> : Manhattan, Brooklyn, Queens, le Bronx, Staten Island ou Hors de New York, puis le quartier (SoHo, NoLita, Upper West Side, Williamsburg\u2026), avec le nombre de fiches de chacun. Le quartier de chaque fiche est aussi \xE9crit sur sa carte, et on peut le taper dans la recherche ;</li>
            <li><strong>Pratique</strong> : Gratuit, Sans r\xE9servation, Sans gluten s\xFBr, Favoris, Dedans ou Dehors, Seule ou Avec des amis ;</li>
            <li><strong>Plus de filtres</strong> (repli\xE9) : prix, trajet depuis 103 St, cuisine, type de lieu, pays, saison\u2026</li>
          </ul>
          Les rang\xE9es de boutons d\xE9filent de gauche \xE0 droite. Toucher \xE0 nouveau un bouton allum\xE9 le retire. D\xE8s qu'un choix est fait, une barre reste coll\xE9e en haut : \xAB N r\xE9sultats \u2193 \xBB descend jusqu'aux fiches, <strong>\xAB Tout effacer \xBB</strong> remet tout \xE0 z\xE9ro.</li>
        <li><strong>Carte</strong> (menu du bas) : toutes les adresses sur une seule carte, centr\xE9e sur le quartier. Les <strong>c\u0153urs</strong> sont vos favoris, \xAB \u2665 Favoris \xBB n'affiche qu'eux. Les filtres sont ceux de Chercher (Quand ? Quoi ? O\xF9 ?\u2026). \xAB \u25CE Me situer \xBB montre o\xF9 vous \xEAtes, \xAB \u2922 Agrandir \xBB passe en plein \xE9cran.</li>
        <li><strong>R\xE9sultats de Chercher</strong> : les balades du guide (bord vert) et les \xE9v\xE9nements de l'agenda (bord rose, avec la date) sont des fiches comme les autres, tri\xE9es avec les adresses et soumises aux m\xEAmes filtres. Le s\xE9lecteur \xAB Tout \xB7 Adresses \xB7 Balades \xB7 \xC9v\xE9nements \xBB au-dessus des fiches choisit le type, avec le nombre de chaque.</li>
        <li><strong>Dans une rubrique</strong>, la m\xEAme page existe, avec \xAB O\xF9 ? \xBB, \xAB Pratique \xBB et \xAB Plus de filtres \xBB (et \xAB Quand ? \xBB quand la rubrique s'y pr\xEAte).</li>
        <li><strong>\xAB Je peux y manger \xBB</strong> (dans Chercher, Manger & boire et Pr\xE8s de chez moi) : n'affiche que les lieux 100 % sans gluten ou avec des options sans gluten s\xFBres. \xC9teint, il laisse tout voir, y compris les bonnes tables pour les amis.</li>
        <li><strong>Cours & ateliers</strong> : le tag \xAB En s\xE9rie \xBB signale les cours o\xF9 l'on retrouve le m\xEAme groupe chaque semaine.</li>
        <li><strong>Rencontres</strong> : surtout des id\xE9es pour se faire des amies ; les soir\xE9es pour les rencontres amoureuses portent le tag \xAB Rencontres amoureuses \xBB.</li>
        <li><strong>\xC0 conseiller aux amis</strong> (famille \xAB Les incontournables \xBB) : les bons plans qui ne vous concernent pas, gard\xE9s pour les amis.</li>
        <li><strong>Les drapeaux</strong> : le petit drapeau d'une fiche dit d'o\xF9 vient ce qu'on y trouve (cuisine, musique, th\xE9\xE2tre, langue). Un drapeau en tranches de plusieurs couleurs = plusieurs pays \xE0 la fois ; la fiche donne leurs noms. Les lieux am\xE9ricains n'ont pas de drapeau. Le filtre \xAB Pays \xBB (dans Filtres) retrouve tout, \xC9tats-Unis compris.</li>
        <li><strong>Une envie pr\xE9cise</strong> (sorbet, cheesecake, bubble tea, banh mi\u2026) : tapez-la dans Chercher. Chaque fiche dit si c'est sans gluten ; \xAB Peu d'options GF \xBB = plut\xF4t pour les amis.</li>
        <li><strong>Balades</strong> : d\xE9part en m\xE9tro, \xE9tapes dans l'ordre, une pause sans gluten et un caf\xE9 sur le trajet. Quand c'est le m\xEAme endroit, il n'appara\xEEt qu'une fois.</li>
        <li><strong>Escapades d'un \xE0 trois jours</strong> : le filtre \xAB Type de lieu \xBB trie par dur\xE9e ; chaque fiche donne le trajet depuis 103 St, le budget, quoi r\xE9server et la liste \xAB Au programme \xBB.</li>
        <li><strong>Agenda</strong> : les \xE9v\xE9nements de l'ann\xE9e, mois par mois.</li>
        <li><strong>Amis de passage</strong> : rubrique \xAB Dix jours \xE0 New York \xBB \u203A \xAB Envoyer le guide \xBB. Ils re\xE7oivent un lien vers une page en fran\xE7ais et en anglais (adresses, horaires, r\xE9servations, cartes), sans rien \xE0 installer.</li>
        <li><strong>Yoga</strong> : des s\xE9ances class\xE9es par style.</li>
        <li><strong>Mon Carnet</strong> : vos lieux faits, notes, photos, souvenirs et la sauvegarde.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Fiches : ouvrir, fermer, corriger</summary>
      <ul>
        <li><strong>Temps de trajet</strong> : celui \xE9crit sur la fiche quand il existe ; sinon une estimation (m\xE9tro + marche depuis 103 St), marqu\xE9e \xAB estimation \xBB. L'appli ne peut pas interroger Google Maps : \xAB Itin\xE9raire (Google Maps) \xBB ouvre l'itin\xE9raire en transports depuis l'endroit o\xF9 vous \xEAtes (les photos du lieu sont aussi sur Google Maps).</li>
        <li><strong>\xC0 faire autour</strong>, en bas de chaque fiche : les autres adresses du guide \xE0 moins de 10 min \xE0 pied, vari\xE9es (un caf\xE9, un mus\xE9e, une balade\u2026). Touchez-en une pour l'ouvrir.</li>
        <li>Touchez un lieu pour ouvrir sa fiche.</li>
        <li>Pour la fermer : la croix \u2715 en haut \xE0 droite (toujours visible), le bouton \xAB Fermer \xBB tout en bas, ou un toucher sur le fond gris.</li>
        <li>\xAB J'y suis all\xE9e \xBB ajoute la date et un petit mot dans Mes souvenirs.</li>
        <li>\xAB Corriger une info \xBB (en bas de la fiche) : tout se modifie, et \xAB Revenir aux infos d'origine \xBB annule.</li>
        <li>Ajouter une adresse : Mon Carnet \u203A \xAB + Ajouter une adresse \xBB.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Favoris et carte des favoris</summary>
      <ul>
        <li>Sur une fiche, touchez \xAB \u2661 Ajouter aux favoris \xBB : le bouton devient \xAB \u2665 Dans mes favoris \xBB. Touchez-le encore pour retirer le lieu.</li>
        <li>Dans chaque rubrique, le bouton \xAB \u2665 Favoris \xBB (\xE0 c\xF4t\xE9 de Liste et Carte) affiche la carte des favoris de cette rubrique : un c\u0153ur par lieu. Touchez un c\u0153ur, puis \xAB Voir la fiche \xBB.</li>
        <li>Pratique \u203A \xAB \u2665 Favoris \xBB fait la m\xEAme chose en liste.</li>
        <li>Mon Carnet \u203A \xAB Ma carte des favoris \xBB : tous les favoris sur une seule carte, avec une couleur par famille de rubriques et des pastilles pour n'afficher qu'une rubrique.</li>
        <li>Sur toutes les cartes, un favori est un c\u0153ur au lieu d'un pin.</li>
      </ul>
    </details>
    <details class="help__block">
      <summary>Mettre une sortie dans son agenda</summary>
      <ul>
        <li>Sur chaque fiche, chaque balade et chaque \xE9v\xE9nement de l'agenda, touchez \xAB \u{1F4C5} Je le cale \xBB.</li>
        <li>Choisissez le jour : les 7 prochains jours, ou \xAB Autre date \xBB pour n'importe quel jour (pour un \xE9v\xE9nement, ses dates sont propos\xE9es).</li>
        <li>Choisissez l'heure de d\xE9but (\xAB De \xBB) et l'heure de fin (\xAB \xC0 \xBB) dans les deux menus d\xE9roulants, par demi-heure. \xAB Autre\u2026 \xBB permet une heure pr\xE9cise, par exemple 18h45. Quand on change le d\xE9but, la fin suit en gardant la m\xEAme dur\xE9e.</li>
        <li>Touchez \xAB \u{1F4C5} Ajouter \xE0 mon agenda \xBB : le fichier s'ouvre dans l'agenda du t\xE9l\xE9phone, il suffit de l'ajouter. Rien n'est envoy\xE9.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Lire les cartes : zones \xE0 \xE9viter et lieux fr\xE9quent\xE9s</summary>
      <svg class="help__mapdemo" viewBox="0 0 300 120" role="img" aria-label="Exemple : \xE0 gauche une zone hachur\xE9e de rouge qui suit deux rues, avec un triangle, \xE0 \xE9viter le soir ; \xE0 droite une place en jaune, tr\xE8s fr\xE9quent\xE9e, et un pin avec un badge jaune.">
        <defs><pattern id="help-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="#B42318" fill-opacity=".10"/><rect width="3" height="8" fill="#B42318" fill-opacity=".55"/></pattern></defs>
        <rect width="300" height="120" rx="10" fill="#F4EFE6"/>
        <path d="M0 40 H300 M0 80 H300 M50 0 V120 M150 0 V120 M240 0 V120" stroke="#fff" stroke-width="9"/>
        <path d="M14 30 H86 Q98 30 98 42 V58 H120 Q130 58 130 68 V92 Q130 100 120 100 H96 Q86 100 86 90 V54 H22 Q12 54 12 44 V38 Q12 30 14 30 Z" fill="url(#help-hatch)" stroke="#B42318" stroke-width="2"/>
        <path d="M60 32 L72 52 H48 Z" fill="#B42318"/><text x="60" y="50" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">!</text>
        <rect x="172" y="22" width="92" height="38" rx="8" fill="#F5C518" fill-opacity=".45" stroke="#9A6B00" stroke-width="2" stroke-dasharray="5 4"/>
        <g transform="translate(228 58)"><path d="M0 0 a11 11 0 0 1 11 11 c0 8 -11 22 -11 22 s-11 -14 -11 -22 a11 11 0 0 1 11 -11z" fill="#B3135F" stroke="#1B1B1B" stroke-width="2"/>
          <circle cx="12" cy="-2" r="9" fill="#F5C518" stroke="#1B1B1B" stroke-width="2"/><circle cx="9.5" cy="-5" r="2" fill="#1B1B1B"/><circle cx="14.5" cy="-4.5" r="1.7" fill="#1B1B1B"/><path d="M5.5 2.5c0-2.6 1.8-4.2 4-4.2s4 1.6 4 4.2zM13.5 2.5c0-1.6-.4-2.8-1.2-3.6.4-.3.9-.5 1.6-.5 1.8 0 3.1 1.6 3.1 4.1z" fill="#1B1B1B"/></g>
        <text x="70" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#B42318">\xC0 \xE9viter le soir</text>
        <text x="218" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#7A5500">Zone tr\xE8s fr\xE9quent\xE9e</text>
      </svg>
      <ul>
        <li><strong>Hachures rouges avec un triangle \xAB ! \xBB</strong> : zone \xE0 \xE9viter le soir et la nuit (fusillades relev\xE9es par la police de New York). La zone suit les rues et les blocs vraiment touch\xE9s, ce n'est plus un simple rond. De jour, on peut y passer normalement. Touchez la zone pour savoir pourquoi.</li>
        <li><strong>Jaune uni, bord en pointill\xE9</strong> : rue ou place tr\xE8s fr\xE9quent\xE9e (Times Square, pont de Brooklyn, High Line\u2026), sans aucun danger. Touchez-la pour savoir quand il y a le plus de monde.</li>
        <li><strong>Badge jaune sur un pin</strong> : lieu tr\xE8s fr\xE9quent\xE9. La fiche indique les heures creuses (\xAB Quand c'est tr\xE8s fr\xE9quent\xE9 \xBB).</li>
        <li>Les deux ne se ressemblent jamais : le rouge hachur\xE9 est r\xE9serv\xE9 au danger, le jaune aux zones tr\xE8s fr\xE9quent\xE9es.</li>
        <li>La <strong>l\xE9gende</strong> est \xE9crite juste sous chaque carte : elle ne cache plus rien.</li>
        <li><strong>\u2922 Agrandir</strong> (en haut \xE0 droite de chaque carte) l'ouvre en plein \xE9cran, l\xE9gende en bas. \xAB \u2715 R\xE9duire \xBB la remet \xE0 sa place.</li>
        <li>Les triangles \xAB ! \xBB apparaissent quand on zoome sur un quartier.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Cartes d'anglais</summary>
      <ul>
        <li>Touchez la carte pour la retourner : recto, l'expression en contexte ; verso, l'explication. On peut la retourner autant de fois qu'on veut.</li>
        <li>Une fois retourn\xE9e, choisissez \xAB Facile \xBB ou \xAB Difficile \xBB.</li>
        <li>Facile : la carte revient de plus en plus tard (1, 3, 7, 16 puis 35 jours). Difficile : elle revient demain.</li>
        <li>Chaque jour, l'accueil propose les cartes \xE0 revoir et 5 nouvelles. \xAB 5 nouvelles cartes de plus \xBB pour continuer.</li>
        <li>Rubrique Anglais : toutes les cartes, avec filtres par niveau, type et th\xE8me.</li>
      </ul>
    </details>

    <details class="help__block help__block--key">
      <summary>Sauvegarder mon carnet (une fois par mois)</summary>
      <ul>
        <li>Votre carnet est enregistr\xE9 seulement dans ce t\xE9l\xE9phone. Il est perdu si vous changez de t\xE9l\xE9phone, supprimez l'ic\xF4ne ou effacez les donn\xE9es de Safari.</li>
        <li>Pour le garder : Mon Carnet \u203A \xAB Exporter ma sauvegarde \xBB \u203A \xAB Enregistrer dans Fichiers \xBB \u203A iCloud Drive.</li>
        <li>Pour le retrouver : Mon Carnet \u203A \xAB Importer une sauvegarde \xBB (cela remplace le carnet actuel).</li>
      </ul>
      <p class="hint" data-help="last-backup"></p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Exporter ma sauvegarde maintenant</button></div>
    </details>

    <details class="help__block">
      <summary>Installer l'appli</summary>
      <p data-help="installed" hidden><strong>C'est d\xE9j\xE0 fait :</strong> ouvrez-la toujours depuis l'ic\xF4ne de l'\xE9cran d'accueil.</p>
      <ul>
        <li>Dans Safari : bouton Partager (carr\xE9 avec une fl\xE8che) \u203A \xAB Sur l'\xE9cran d'accueil \xBB \u203A \xAB Ajouter \xBB.</li>
        <li>L'appli marche alors sans r\xE9seau, dans le m\xE9tro aussi.</li>
        <li>L'ic\xF4ne et la page Safari ont chacune leur carnet : utilisez toujours l'ic\xF4ne.</li>
      </ul>
    </details>

    <details class="help__block">
      <summary>Mises \xE0 jour</summary>
      <ul>
        <li>Rien \xE0 faire : quand le bandeau \xAB Nouvelle version pr\xEAte \xBB appara\xEEt, touchez \xAB Afficher \xBB.</li>
        <li>Les mises \xE0 jour ne touchent jamais au carnet.</li>
      </ul>
      <p class="hint">Version install\xE9e : <span data-help="version">\u2026</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">V\xE9rifier maintenant</button></div>
    </details>

    <details class="help__block">
      <summary>Confidentialit\xE9</summary>
      <ul>
        <li>Pas de compte, pas de publicit\xE9, aucune mesure d'audience.</li>
        <li>Le carnet ne quitte jamais le t\xE9l\xE9phone, sauf si vous exportez une sauvegarde ou partagez une adresse.</li>
        <li>La position (\xAB Autour de moi \xBB) est calcul\xE9e sur le t\xE9l\xE9phone et n'est envoy\xE9e nulle part.</li>
      </ul>
    </details>
    <button class="btn btn--ghost sheet__bottom-close" data-close>Fermer</button>
  </div>`;
  var dialog2;
  function ensureDialog() {
    if (dialog2) return dialog2;
    dialog2 = document.createElement("dialog");
    dialog2.id = "help-dialog";
    dialog2.className = "sheet";
    dialog2.setAttribute("aria-labelledby", "help-title");
    dialog2.innerHTML = HELP;
    document.body.append(dialog2);
    dialog2.addEventListener("click", async (e) => {
      if (e.target === dialog2 || e.target.closest("[data-close]")) return dialog2.close();
      const action = e.target.closest("[data-help]")?.dataset.help;
      if (action === "export") {
        await exportBackup();
        showLastBackup();
      }
      if (action === "check") checkForUpdate(true);
    });
    return dialog2;
  }
  function showLastBackup() {
    const el = dialog2?.querySelector('[data-help="last-backup"]');
    if (!el) return;
    const d = lastBackup();
    el.textContent = d ? `Derni\xE8re sauvegarde export\xE9e depuis ce t\xE9l\xE9phone : ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.` : "Aucune sauvegarde export\xE9e depuis ce t\xE9l\xE9phone pour l'instant.";
  }
  function openHelp() {
    const d = ensureDialog();
    d.querySelector('[data-help="installed"]').hidden = !isInstalled();
    showLastBackup();
    swVersion().then((v) => {
      d.querySelector('[data-help="version"]').textContent = v || "(version web)";
    });
    d.showModal();
  }
  function mountHelpButton() {
    const head = document.querySelector(".masthead");
    if (!head || head.querySelector(".help-btn")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "help-btn";
    b.setAttribute("aria-label", "Mode d'emploi");
    b.title = "Mode d'emploi";
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17" r=".6" class="dot"/></svg>`;
    b.onclick = openHelp;
    head.append(b);
  }
  function swVersion() {
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return Promise.resolve("");
    return new Promise((resolve) => {
      const ch = new MessageChannel();
      const t = setTimeout(() => resolve(""), 1500);
      ch.port1.onmessage = (e) => {
        clearTimeout(t);
        resolve(typeof e.data === "string" ? e.data : "");
      };
      sw.postMessage("version", [ch.port2]);
    });
  }
  var registration = null;
  var lastCheck = Date.now();
  async function checkForUpdate(manual = false) {
    if (!registration) {
      if (manual) toast("Les mises \xE0 jour automatiques ne marchent qu'en ligne.");
      return;
    }
    lastCheck = Date.now();
    try {
      await registration.update();
      if (manual) setTimeout(() => {
        if (!document.querySelector(".update-banner")) toast("Vous avez la derni\xE8re version.");
      }, 2500);
    } catch {
      if (manual) toast("Pas de r\xE9seau : nouvel essai plus tard.");
    }
  }
  function showUpdateBanner() {
    if (document.querySelector(".update-banner")) return;
    const bar = document.createElement("div");
    bar.className = "update-banner";
    bar.setAttribute("role", "status");
    const text = document.createElement("span");
    text.textContent = "Nouvelle version pr\xEAte.";
    const go2 = document.createElement("button");
    go2.className = "btn btn--primary btn--small";
    go2.textContent = "Afficher";
    go2.onclick = () => location.reload();
    const later = document.createElement("button");
    later.className = "update-banner__close";
    later.setAttribute("aria-label", "Plus tard");
    later.textContent = "\xD7";
    later.onclick = () => bar.remove();
    bar.append(text, go2, later);
    document.body.append(bar);
  }
  function setupUpdates() {
    if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.register("service-worker.js", { updateViaCache: "none" }).then((reg) => {
      registration = reg;
    }).catch(() => {
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController) showUpdateBanner();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck > 30 * 60 * 1e3) checkForUpdate();
    });
  }

  // js/news.js
  var KEY2 = "iloveny.seen.v1";
  var MAX = 8;
  var news = null;
  function snapshot() {
    return {
      p: ref.places.map((p) => p.id),
      e: Object.fromEntries((ref.events || []).map((e) => [e.id, (e.dates || []).map((d) => d.start)]))
    };
  }
  function save2() {
    try {
      localStorage.setItem(KEY2, JSON.stringify(snapshot()));
    } catch {
    }
  }
  function compute() {
    let seen = null;
    try {
      seen = JSON.parse(localStorage.getItem(KEY2));
    } catch {
      seen = null;
    }
    if (!seen || !Array.isArray(seen.p) || typeof seen.e !== "object") {
      save2();
      return [];
    }
    const today3 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const oldP = new Set(seen.p);
    const items = [];
    for (const p of ref.places) {
      if (!oldP.has(p.id)) items.push({ kind: "Nouvelle adresse", name: p.name, open: p.id });
    }
    for (const e of ref.events || []) {
      const before = seen.e[e.id];
      if (!before) {
        items.push({ kind: "Nouvel \xE9v\xE9nement", name: e.name, event: e.id });
        continue;
      }
      const known = new Set(before);
      const added = (e.dates || []).filter((d) => !known.has(d.start) && (d.end || d.start) >= today3);
      if (added.length) items.push({ kind: "Date annonc\xE9e", name: e.name, detail: added.map((d) => d.label).join(" \xB7 "), event: e.id });
    }
    return items;
  }
  function renderNews() {
    if (news === null) news = compute();
    if (!news.length) return "";
    const shown2 = news.slice(0, MAX);
    const more = news.length - shown2.length;
    return `
    <section class="news" aria-labelledby="news-title">
      <div class="news__head">
        <h2 class="news__title" id="news-title">Quoi de neuf</h2>
        <button class="btn btn--ghost btn--small" data-news="close" aria-label="Fermer \xAB Quoi de neuf \xBB">Vu</button>
      </div>
      <ul class="news__list">
        ${shown2.map((it) => `<li><button class="news__item" ${it.open ? `data-open="${esc(it.open)}"` : `data-event="${esc(it.event)}"`}>
          <span class="news__kind">${esc(it.kind)}</span>
          <span class="news__name">${esc(it.name)}</span>${it.detail ? `<span class="news__detail">${esc(it.detail)}</span>` : ""}
        </button></li>`).join("")}
      </ul>
      ${more > 0 ? `<p class="hint">Et ${more} autre${more > 1 ? "s" : ""} nouveaut\xE9${more > 1 ? "s" : ""} \xE0 d\xE9couvrir dans le guide.</p>` : ""}
    </section>`;
  }
  function bindNews(root, openEvent2) {
    const box = root.querySelector(".news");
    if (!box) return;
    box.querySelector('[data-news="close"]').onclick = () => {
      save2();
      news = [];
      box.remove();
    };
    box.querySelectorAll("[data-event]").forEach((b) => b.onclick = () => openEvent2(b.dataset.event));
  }

  // js/anglais.js
  var DAY_TITLE = "Word on the Street";
  var INTERVALS = [0, 1, 3, 7, 16, 35];
  var NEW_PER_SESSION = 10;
  var NEW_PER_DAY = 5;
  var TYPES = { pv: "Phrasal verbs", idiom: "Idioms", proverb: "Proverbs", col: "Collocations \xE0 compl\xE9ter" };
  var TYPE_ONE = { pv: "phrasal verb", idiom: "idiom", proverb: "proverb", col: "collocation \xE0 compl\xE9ter" };
  var THEMES = {
    metro: "M\xE9tro & rue",
    work: "Bureau",
    social: "Small talk & amiti\xE9",
    out: "Sorties",
    home: "Logement & quotidien",
    money: "Argent & achats",
    mood: "Humeur & caract\xE8re"
  };
  var LEVELS = ["B2", "C1", "C2"];
  var st = () => {
    const e = carnet.english ||= { c: {}, rev: false };
    e.c ||= {};
    return e;
  };
  var pad = (n) => String(n).padStart(2, "0");
  var dayStr = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  var addDays = (n) => {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() + n);
    return dayStr(d);
  };
  var cards = () => ref.english || [];
  var stateOf = (id) => st().c[id] || null;
  var ui = { view: "review", level: "all", type: "all", theme: "all", q: "", focus: null, session: null };
  var matches2 = (c) => (ui.level === "all" || c.level === ui.level) && (ui.type === "all" || c.type === ui.type) && (ui.theme === "all" || c.theme === ui.theme);
  function sentence(s, mode) {
    let t = esc(s).replace(/\{\{([^|}]+)\|([^}]+)\}\}/g, (_, full, cue) => mode === "front" ? cue : full);
    t = t.replace(/\*\*(.+?)\*\*/g, (_, x) => mode === "mask" ? `<mark class="en-gap">_____</mark>` : `<mark>${x}</mark>`);
    return t;
  }
  var plain = (s) => String(s).replace(/\{\{([^|}]+)\|[^}]+\}\}/g, "$1").replace(/\*\*/g, "");
  var meta = (c) => `<span class="badge">${esc(c.level)}</span> <span class="badge">${esc(TYPE_ONE[c.type])}</span> <span class="badge">${esc(THEMES[c.theme] || "")}</span>`;
  function front(c, reversed, compact = false) {
    const ex = compact ? c.front.slice(0, 1) : c.front;
    if (reversed) {
      return `
      <p class="en-card__expl">${esc(c.back)}</p>
      <ul class="en-card__ex">${ex.map((s) => `<li>${sentence(s, "mask")}</li>`).join("")}</ul>
      <p class="hint">Retrouvez l'expression.</p>`;
    }
    return `
    <p class="en-card__expr">${esc(c.expr)}</p>
    <ul class="en-card__ex">${ex.map((s) => `<li>${sentence(s, "front")}</li>`).join("")}</ul>
    ${!compact && c.type === "col" ? `<p class="hint">Compl\xE9tez, puis retournez la carte.</p>` : ""}`;
  }
  function back(c, reversed, compact = false) {
    if (compact) {
      const head = c.type === "col" || reversed;
      return `
    ${head ? `<p class="en-card__answer">${esc(c.answer || c.expr)}</p>` : ""}
    ${reversed ? "" : `<p class="en-card__expl">${esc(c.back)}</p>`}`;
    }
    return `
    ${c.type === "col" || reversed ? `<p class="en-card__answer">${esc(c.answer || c.expr)}</p>` : ""}
    ${c.type === "col" || reversed ? `<ul class="en-card__ex">${c.front.map((s) => `<li>${sentence(s, "back")}</li>`).join("")}</ul>` : ""}
    ${reversed ? "" : `<p class="en-card__expl">${esc(c.back)}</p>`}
    ${c.origin ? `<p class="en-card__origin"><em>Origin</em> : ${esc(c.origin)}</p>` : ""}
    ${c.note ? `<p class="en-card__note">${esc(c.note)}</p>` : ""}`;
  }
  var FLIP_SEEN = "iloveny.flipSeen";
  var flipSeen = () => {
    try {
      return localStorage.getItem(FLIP_SEEN) === "1";
    } catch {
      return true;
    }
  };
  function flipCard(c, reversed, kicker, compact = false) {
    return `
    <div class="flip en-flip${compact ? " flip--compact" : ""}${flipSeen() ? "" : " flip--hint"}" role="button" tabindex="0" aria-pressed="false" aria-label="Carte ${esc(c.expr)} : toucher pour retourner">
      <div class="flip__inner">
        <div class="flip__face flip__face--front">
          <p class="kicker">${kicker}</p>
          ${front(c, reversed, compact)}
          <p class="flip__cue flip__cue--front"><span aria-hidden="true">\u21BB</span> Touchez la carte pour la retourner</p>
        </div>
        <div class="flip__face flip__face--back" aria-hidden="true">
          <p class="kicker">Verso \xB7 ${esc(c.expr)}</p>
          ${back(c, reversed, compact)}
          <p class="flip__cue">Touchez pour revoir le recto \u21BB</p>
        </div>
      </div>
    </div>`;
  }
  function rate(id, easy) {
    const box = stateOf(id)?.[0] || 0;
    if (!box) {
      const e = st();
      todayNew(e);
      e.nd[1] += 1;
    }
    st().c[id] = easy ? [Math.min(5, box + 1), addDays(INTERVALS[Math.min(5, box + 1)])] : [1, addDays(1)];
    save();
  }
  function foldCard(c, open = false) {
    const s = stateOf(c.id);
    const where = s ? `Bo\xEEte ${s[0]} sur 5 \xB7 revient le ${(/* @__PURE__ */ new Date(s[1] + "T12:00")).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : "Pas encore r\xE9vis\xE9e";
    return `
    <details class="en-fold" ${open ? "open" : ""} id="en-${esc(c.id)}">
      <summary><span class="en-fold__expr">${esc(c.expr)}</span><span class="en-fold__meta">${esc(c.level)} \xB7 ${esc(TYPE_ONE[c.type])}</span></summary>
      <div class="en-fold__body">
        <ul class="en-card__ex">${c.front.map((s2) => `<li>${sentence(s2, "back")}</li>`).join("")}</ul>
        ${c.type === "col" ? `<p class="en-card__answer">${esc(c.answer)}</p>` : ""}
        <p class="en-card__expl">${esc(c.back)}</p>
        ${c.origin ? `<p class="en-card__origin"><em>Origin</em> : ${esc(c.origin)}</p>` : ""}
        ${c.note ? `<p class="en-card__note">${esc(c.note)}</p>` : ""}
        <p class="en-card__tags">${meta(c)}</p>
        <div class="en-fold__foot"><span class="hint">${esc(where)}</span></div>
      </div>
    </details>`;
  }
  var home = { skipped: [] };
  function todayNew(e) {
    const today3 = dayStr();
    if (!Array.isArray(e.nd) || e.nd[0] !== today3) e.nd = [today3, 0, NEW_PER_DAY];
    return e.nd;
  }
  function homeQueue() {
    const today3 = dayStr();
    const list2 = cards();
    const due = list2.filter((c) => {
      const s = stateOf(c.id);
      return s && s[1] <= today3;
    }).sort((a, b) => stateOf(a.id)[1].localeCompare(stateOf(b.id)[1]) || a.id.localeCompare(b.id));
    const nd = todayNew(st());
    const fresh = list2.map((c, i) => [c, i * 97 % list2.length]).sort((a, b) => a[1] - b[1]).map((x) => x[0]).filter((c) => !stateOf(c.id)).slice(0, Math.max(0, nd[2] - nd[1]));
    const q = [...due, ...fresh];
    const sk = home.skipped.filter((id) => q.some((c) => c.id === id));
    return [...q.filter((c) => !sk.includes(c.id)), ...sk.map((id) => q.find((c) => c.id === id))];
  }
  function renderDayCard() {
    if (!cards().length) return "";
    const q = homeQueue();
    const c = q[0];
    let body;
    if (c) {
      const box = stateOf(c.id)?.[0] || 0;
      const reversed = st().rev && c.type !== "col" && box >= 3;
      body = `
      ${flipCard(c, reversed, `${q.length > 1 ? `${q.length} cartes aujourd'hui` : "Derni\xE8re carte du jour"} \xB7 ${esc(c.level)}${box ? ` \xB7 bo\xEEte ${box}/5` : " \xB7 nouvelle"}`, true)}
      <div class="flip-actions">
        <button class="btn btn--ghost" data-enh="hard" data-id="${esc(c.id)}">Difficile</button>
        <button class="btn btn--primary" data-enh="easy" data-id="${esc(c.id)}">Facile</button>
      </div>
      <p class="en-day__links">${q.length > 1 ? `<button class="linkish" data-enh="skip" data-id="${esc(c.id)}">Passer</button> \xB7 ` : ""}<a href="#r-anglais">Toutes les cartes \u2192</a></p>`;
    } else {
      const more = cards().some((x) => !stateOf(x.id));
      body = `
      <p class="en-done">Fini pour aujourd'hui. Les cartes reviendront d'elles-m\xEAmes, au bon moment.</p>
      ${more ? `<button class="btn btn--ghost btn--small" data-enh="more">5 nouvelles cartes de plus</button>` : ""}`;
    }
    return `
    <section class="en-day" id="en-day" aria-labelledby="en-day-title">
      <h2 class="en-day__title" id="en-day-title">${esc(DAY_TITLE)}</h2>
      ${body}
      ${c ? "" : `<div class="en-day__foot"><a href="#r-anglais">Toutes les cartes \u2192</a></div>`}
    </section>`;
  }
  function redrawDay() {
    const el = document.getElementById("en-day");
    if (!el) return;
    el.outerHTML = renderDayCard();
    document.querySelector("#en-day .flip")?.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-enh]");
    if (!b || !b.closest("#en-day")) return;
    const id = b.dataset.id;
    switch (b.dataset.enh) {
      case "easy":
      case "hard":
        rate(id, b.dataset.enh === "easy");
        home.skipped = home.skipped.filter((x) => x !== id);
        break;
      case "skip":
        home.skipped = [...home.skipped.filter((x) => x !== id), id];
        break;
      case "more":
        todayNew(st())[2] += 5;
        save();
        break;
      default:
        return;
    }
    redrawDay();
  });
  function toggleFlip(f) {
    const on2 = !f.classList.contains("is-flipped");
    f.classList.toggle("is-flipped", on2);
    f.setAttribute("aria-pressed", String(on2));
    f.querySelector(".flip__face--front").setAttribute("aria-hidden", String(on2));
    f.querySelector(".flip__face--back").setAttribute("aria-hidden", String(!on2));
    f.parentElement.classList.add("has-flipped");
    f.classList.remove("flip--hint");
    try {
      localStorage.setItem(FLIP_SEEN, "1");
    } catch {
    }
  }
  document.addEventListener("click", (e) => {
    const f = e.target.closest(".flip");
    if (!f || e.target.closest("button, a")) return;
    toggleFlip(f);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("flip")) {
      e.preventDefault();
      toggleFlip(e.target);
    }
  });
  function chips2(name, options3, value) {
    return `<div class="chips" role="group" aria-label="${esc(name)}">
    ${options3.map(([v, label]) => `<button class="chip" data-en-filter="${esc(name)}" data-value="${esc(v)}" aria-pressed="${value === v}">${esc(label)}</button>`).join("")}
  </div>`;
  }
  function filtersBlock() {
    return `
    <div class="en-filters">
      <div class="filter-group"><div class="filter-group__label">Niveau</div>${chips2("level", [["all", "Tous"], ...LEVELS.map((l) => [l, l])], ui.level)}</div>
      <div class="filter-group"><div class="filter-group__label">Type</div>${chips2("type", [["all", "Tous"], ...Object.entries(TYPES)], ui.type)}</div>
      <div class="filter-group"><div class="filter-group__label">Th\xE8me</div>${chips2("theme", [["all", "Tous"], ...Object.entries(THEMES)], ui.theme)}</div>
    </div>`;
  }
  function dueCards() {
    const today3 = dayStr();
    const pool2 = cards().filter(matches2);
    const due = pool2.filter((c) => {
      const s = stateOf(c.id);
      return s && s[1] <= today3;
    });
    const fresh = pool2.filter((c) => !stateOf(c.id));
    return { due, fresh, pool: pool2 };
  }
  function reviewBlock() {
    const s = ui.session;
    if (s && s.i < s.queue.length) {
      const c = cards().find((x) => x.id === s.queue[s.i]);
      const box = stateOf(c.id)?.[0] || 0;
      const reversed = st().rev && c.type !== "col" && box >= 3;
      return `
      <div class="en-review">
        ${flipCard(c, reversed, `Carte ${s.i + 1} sur ${s.queue.length} \xB7 ${esc(c.level)} \xB7 ${esc(TYPE_ONE[c.type])}`)}
        <div class="flip-actions">
          <button class="btn btn--ghost" data-en="again">Difficile</button>
          <button class="btn btn--primary" data-en="got">Facile</button>
        </div>
        <p class="hint flip-hint">Retournez la carte (autant de fois que vous voulez), puis : facile ou difficile ?</p>
      </div>
      <p class="hint"><button class="linkish" data-en="stop">Arr\xEAter l\xE0</button> \xB7 rien n'est perdu, les cartes reviendront.</p>`;
    }
    const { due, fresh } = dueCards();
    const next = Object.values(st().c).map((x) => x[1]).filter((d) => d > dayStr()).sort()[0];
    const n = due.length + Math.min(fresh.length, NEW_PER_SESSION);
    const done2 = s ? `<p class="en-done">C'est tout pour cette fois. Les cartes reviendront d'elles-m\xEAmes, au bon moment.</p>` : "";
    return `
    ${done2}
    <div class="en-start">
      <p>${due.length ? `${due.length} carte${due.length > 1 ? "s" : ""} \xE0 revoir aujourd'hui` : "Aucune carte \xE0 revoir aujourd'hui"}${fresh.length ? ` \xB7 ${fresh.length} jamais vue${fresh.length > 1 ? "s" : ""} (${Math.min(fresh.length, NEW_PER_SESSION)} par s\xE9ance)` : ""}.</p>
      ${n ? `<button class="btn btn--primary" data-en="start">R\xE9viser ${n} carte${n > 1 ? "s" : ""}</button>` : `<p class="hint">${next ? `Prochaines cartes le ${(/* @__PURE__ */ new Date(next + "T12:00")).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.` : "Changez les filtres pour voir d'autres cartes."}</p>`}
    </div>
    <label class="en-rev"><input type="checkbox" data-en="rev" ${st().rev ? "checked" : ""}> Sens inverse \xE0 partir de la bo\xEEte 3 : voir l'explication, retrouver l'expression</label>`;
  }
  var norm4 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var searchCards = (q) => {
    const w = norm4(q).split(/\s+/).filter(Boolean).map((x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    return w.length ? cards().filter((c) => w.every((x) => x.test(norm4([c.expr, c.answer, c.back, ...c.front.map(plain)].join(" "))))) : [];
  };
  function browseBlock() {
    let list2 = cards().filter(matches2);
    if (ui.q.trim()) {
      const hits = new Set(searchCards(ui.q).map((c) => c.id));
      list2 = list2.filter((c) => hits.has(c.id));
    }
    if (ui.focus) list2 = [...list2.filter((c) => c.id === ui.focus), ...list2.filter((c) => c.id !== ui.focus)];
    return `
    <p class="result-count">${list2.length} carte${list2.length > 1 ? "s" : ""}</p>
    <div class="en-list">${list2.map((c) => foldCard(c, c.id === ui.focus)).join("")}</div>`;
  }
  function renderEnglish() {
    return `
    <h2 class="section-title">Anglais</h2>
    <p class="lede">Phrasal verbs, idioms, proverbes et collocations de niveau B2 \xE0 C2, en situation \xE0 New York. Recto : l'expression en contexte. Verso : l'explication en anglais. Touchez une carte pour la retourner.</p>
    <div class="en-tabs" role="group" aria-label="Mode">
      <button class="chip" data-en="view-review" aria-pressed="${ui.view === "review"}">R\xE9viser</button>
      <button class="chip" data-en="view-browse" aria-pressed="${ui.view === "browse"}">Toutes les cartes</button>
    </div>
    ${ui.view === "browse" ? `<input class="search" type="search" id="en-search" placeholder="Chercher une expression, un mot\u2026" value="${esc(ui.q)}" aria-label="Chercher une carte">` : ""}
    ${ui.session && ui.session.i < ui.session.queue.length ? "" : filtersBlock()}
    <div id="en-zone">${ui.view === "browse" ? browseBlock() : reviewBlock()}</div>`;
  }
  function focusCard(id) {
    Object.assign(ui, { view: "browse", focus: id, q: "", level: "all", type: "all", theme: "all", session: null });
  }
  function shuffle2(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function bindEnglish(root, rerender) {
    root.onchange = (e) => {
      if (e.target.dataset.en === "rev") {
        st().rev = e.target.checked;
        save();
      }
    };
    root.oninput = (e) => {
      if (e.target.id !== "en-search") return;
      ui.q = e.target.value;
      ui.focus = null;
      root.querySelector("#en-zone").innerHTML = browseBlock();
    };
    root.onclick = (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.enFilter) {
        ui[t.dataset.enFilter] = t.dataset.value;
        ui.focus = null;
        return rerender();
      }
      const s = ui.session;
      switch (t.dataset.en) {
        case "view-review":
          ui.view = "review";
          return rerender();
        case "view-browse":
          ui.view = "browse";
          return rerender();
        case "start": {
          const { due, fresh } = dueCards();
          ui.session = { queue: [...shuffle2(due.map((c) => c.id)), ...shuffle2(fresh.map((c) => c.id)).slice(0, NEW_PER_SESSION)], i: 0, retried: /* @__PURE__ */ new Set() };
          return rerender();
        }
        case "got":
        case "again": {
          const id = s.queue[s.i];
          rate(id, t.dataset.en === "got");
          if (t.dataset.en === "again" && !s.retried.has(id)) {
            s.retried.add(id);
            s.queue.push(id);
          }
          s.i += 1;
          rerender();
          root.querySelector(".en-review, .en-start")?.scrollIntoView({ block: "nearest" });
          return;
        }
        case "stop":
          s.i = s.queue.length;
          return rerender();
      }
    };
  }

  // js/visite.js
  var walk2 = (id) => (ref.walks || []).find((w) => w.id === id);
  var event = (id) => (ref.events || []).find((e) => e.id === id);
  var durLabel3 = (d) => d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`;
  var walkPick = (id) => {
    const w = walk2(id);
    return w ? `<button class="pick" data-walk-open="${esc(w.id)}"><span class="pick__name">${esc(w.title)}</span><span class="pick__meta">Balade \xB7 ${esc(durLabel3(w.duration))} \xB7 ${esc(w.area)}</span></button>` : "";
  };
  var placePick = (id) => {
    const p = findPlace(id);
    return p ? `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(p.placeType || p.category)}${p.crowd ? " \xB7 heures creuses" : ""}</span></button>` : "";
  };
  var eventPick = (id) => {
    const e = event(id);
    return e ? `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">Agenda \xB7 ${esc(e.kind)}</span></button>` : "";
  };
  var picks = (it) => [...(it.walks || []).map(walkPick), ...(it.places || []).map(placePick), ...(it.events || []).map(eventPick)].join("");
  var GUIDE_URL = () => new URL("guide.html", location.href).href;
  var guideBox = () => `
    <div class="visit-card visit-guide">
      <h3 class="visit-card__title">Le guide \xE0 envoyer aux amis</h3>
      <p>Une page en fran\xE7ais et en anglais, \xE0 ouvrir sur n'importe quel t\xE9l\xE9phone, sans rien installer :</p>
      <ul>
        <li>chaque jour, les \xE9tapes dans l'ordre avec une heure conseill\xE9e ;</li>
        <li>pour chaque lieu : adresse, horaires, prix, r\xE9servation, heures \xE0 \xE9viter ;</li>
        <li>un bouton \xAB Itin\xE9raire \xBB vers Google Maps et une carte par jour ;</li>
        <li>en t\xEAte, tout ce qu'il faut r\xE9server avant de partir.</li>
      </ul>
      <div class="btn-row">
        <button class="btn btn--primary btn--small" data-guide-share>Envoyer le guide</button>
        <a class="btn btn--ghost btn--small" href="guide.html" target="_blank" rel="noopener">Ouvrir le guide</a>
      </div>
    </div>`;
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-guide-share]")) return;
    shareText({ title: "New York en 10 jours \xB7 New York in 10 days", text: "Le guide pratique pour votre s\xE9jour (fran\xE7ais / English) :", url: GUIDE_URL() });
  });
  function programme(v) {
    return `${guideBox()}<ol class="visit-days">${v.programme.map((d) => `
    <li class="visit-card">
      <span class="kicker">Jour ${d.day}</span>
      <h3 class="visit-card__title">${esc(d.title)}</h3>
      <dl class="visit-day">
        <dt>Matin</dt><dd>${esc(d.morning)}</dd>
        <dt>Apr\xE8s-midi</dt><dd>${esc(d.afternoon)}</dd>
        <dt>Soir</dt><dd>${esc(d.evening)}</dd>
      </dl>
      ${d.tip ? `<p class="visit-tip">${esc(d.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du jour</summary>${picks(d)}</details>
    </li>`).join("")}</ol>
    <p class="hint">Le jour 7 tombe id\xE9alement un dimanche (gospel). Pour la saison du s\xE9jour, voir \xAB Au fil des saisons \xBB.</p>`;
  }
  function quartiers(v) {
    const src = (keys) => keys.map((k) => v.sources[k]).filter(Boolean).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(", ");
    let last = "";
    return v.quartiers.map((q) => {
      const head = q.borough !== last ? `<h3 class="visit-borough">${esc(q.borough)}</h3>` : "";
      last = q.borough;
      return `${head}
    <article class="visit-card">
      <h4 class="visit-card__title">${esc(q.name)}</h4>
      <p>${esc(q.why)}</p>
      <ul class="visit-see">${q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      ${q.tip ? `<p class="visit-tip">${esc(q.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses</summary>${picks(q)}</details>
      ${q.src.length ? `<p class="hint">Recommand\xE9 par : ${src(q.src)}</p>` : ""}
    </article>`;
    }).join("");
  }
  function archi(v) {
    return `<p class="lede">${esc(v.archiLede)}</p><div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    <p class="hint">Toutes les balades du guide sont dans la rubrique <a href="#r-balades">Balades</a>.</p>`;
  }
  function saisons(v) {
    const m = (/* @__PURE__ */ new Date()).getMonth() + 1;
    const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
    return order.map((s) => `
    <section class="visit-card">
      <span class="kicker">${s.months.includes(m) ? "En ce moment" : ""}</span>
      <h3 class="visit-card__title">${esc(s.name)}</h3>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </section>`).join("");
  }
  function renderVisite(kind2) {
    const v = ref.visite;
    if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
    return { programme, quartiers, archi, saisons }[kind2]?.(v) || "";
  }

  // js/app.js
  var ALL_GROUPS = ["what", "when", "service", "gf", "cuisine", "placeType", "country", "walk", "zone", "price", "trip", "inout", "who", "category", "season", "status"];
  var SEARCH = { title: "Chercher", lede: "", groups: ALL_GROUPS, match: () => true };
  var TABS = ["accueil", "chercher", "carte", "agenda", "yoga", "carnet"];
  var CARTE = { title: "Carte", lede: "Toutes les adresses autour de vous. Les c\u0153urs sont vos favoris. Les filtres sont sous la carte.", groups: ALL_GROUPS, match: () => true, mapOnly: true };
  var OLD = { explorer: "accueil", theatre: "r-spectacles", balades: "r-balades", local: "r-quartier" };
  var filters = {};
  var current = "accueil";
  var cfg = null;
  var main = document.getElementById("main");
  var filtersOf = (route) => filters[route] ||= route === "carte" ? { ...initialFilters(), view: "map" } : initialFilters();
  var tabPlaces = (c) => allPlaces().filter(c.match);
  function render(route = current) {
    if (OLD[route]) route = OLD[route];
    if (!TABS.includes(route) && !(route.startsWith("r-") && rubrique(route.slice(2)))) route = "accueil";
    current = route;
    const tab = route.startsWith("r-") ? "accueil" : route;
    document.querySelectorAll(".tabbar__item").forEach((b) => {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    cfg = null;
    main.onclick = main.oninput = main.onchange = null;
    if (route === "yoga") {
      main.innerHTML = renderYoga();
      bindYoga(main, () => render("yoga"));
      return;
    }
    if (route === "carnet") {
      main.innerHTML = renderCarnet();
      bindCarnet(main, () => render("carnet"));
      hydrateThumbs(main);
      return;
    }
    if (route === "agenda") {
      main.innerHTML = renderAgendaPage();
      bindAgendaPage(main);
      return;
    }
    if (route === "accueil") {
      main.innerHTML = `${renderNews()}${renderIntro()}${renderBoost()}${renderDayCard()}${renderEnvies()}${renderGrid()}`;
      bindBoost(main);
      bindEnvies(main, (id) => openDetail(id, onChange), () => {
        Object.assign(filtersOf("chercher"), { day: "0", mom: momentNow(), view: "list" });
        go("chercher");
      });
      bindNews(main, openEvent);
      return;
    }
    cfg = route === "chercher" ? SEARCH : route === "carte" ? CARTE : rubrique(route.slice(2));
    const isRub = route.startsWith("r-");
    if (cfg.english) {
      const draw2 = () => {
        main.innerHTML = `${renderRubStrip(cfg.id)}${renderEnglish()}`;
        revealCurrent(main);
      };
      draw2();
      bindEnglish(main, draw2);
      return;
    }
    if (cfg.visite) {
      main.innerHTML = `${renderRubStrip(cfg.id)}<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}${renderVisite(cfg.visite)}`;
      revealCurrent(main);
      return;
    }
    main.innerHTML = `
    ${isRub ? renderRubStrip(cfg.id) : ""}
    ${cfg.walks ? `<div id="walks-zone">${renderWalks()}</div>` : `<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}`}
    ${cfg.rituals ? renderRituals() : ""}
    ${cfg.mapOnly ? `
      <div id="resbar" class="resbar"></div>
      <div id="results"></div>
      <p class="result-count" id="count" aria-live="polite"></p>
      <div id="extra"></div>
      <h3 class="section-title section-title--small">Filtrer la carte</h3>
      <div id="filter-zone">${renderFilters(filtersOf(route), cfg.groups, tabPlaces(cfg))}</div>` : cfg.match ? `
      <div id="filter-zone">${renderFilters(filtersOf(route), cfg.groups, tabPlaces(cfg))}</div>
      <div id="resbar" class="resbar"></div>
      <p class="result-count" id="count" aria-live="polite"></p>
      <div id="extra"></div>
      <div id="results"></div>` : ""}`;
    if (isRub) revealCurrent(main);
    if (cfg.match) renderResults();
  }
  function renderResults() {
    if (!cfg?.match) return;
    const f = filtersOf(current);
    const allPlacesHere = applyFilters(tabPlaces(cfg), f);
    const ex = current === "chercher" ? extrasFor(f) : { walks: [], events: [] };
    const counts = current === "chercher" ? { places: allPlacesHere.length, walks: ex.walks.length, events: ex.events.length } : null;
    if (counts) counts.all = counts.places + counts.walks + counts.events;
    const k = f.kind || "all";
    let list2 = k === "all" || k === "places" ? allPlacesHere : [];
    const walks = k === "all" || k === "walks" ? ex.walks : [];
    const evs = k === "all" || k === "events" ? ex.events : [];
    if (cfg.mapOnly) f.view = "map";
    document.getElementById("resbar").innerHTML = renderResultsBar(f, counts, !!cfg.mapOnly);
    const total = list2.length + walks.length + evs.length;
    const sum = document.getElementById("sumcount");
    if (sum) sum.textContent = `${total} r\xE9sultat${total > 1 ? "s" : ""}`;
    const count = document.getElementById("count");
    count.textContent = `${list2.length} adresse${list2.length > 1 ? "s" : ""}`;
    if (counts) count.textContent = "";
    let when = null;
    if (f.day && f.day !== "all") {
      const rank = { open: 0, likely: 1, check: 2 };
      when = new Map(list2.map((p) => [p.id, availabilityOn(p, f.day, f.mom)]));
      list2 = [...list2].sort((a, b) => rank[when.get(a.id).level] - rank[when.get(b.id).level] || (travel(a)?.min ?? 999) - (travel(b)?.min ?? 999));
      const d = nextDays2()[Number(f.day)], m = MOMENTS.find(([k2]) => k2 === f.mom);
      count.textContent = `${count.textContent ? `${count.textContent} \xB7 o` : "O"}uvert ${d.label.toLowerCase()}${m ? `, ${m[1].toLowerCase()}` : ""}`;
      if (!f.unsure && (k === "all" || k === "places")) {
        const hidden2 = applyFilters(tabPlaces(cfg), { ...f, unsure: true }).length - allPlacesHere.length;
        if (hidden2) count.textContent += ` \xB7 ${hidden2} autre${hidden2 > 1 ? "s" : ""} sans horaires pr\xE9cis, masqu\xE9e${hidden2 > 1 ? "s" : ""}`;
      }
    }
    if (f.openNow) {
      const unknown = applyFilters(tabPlaces(cfg), { ...f, openNow: false }).filter((p) => isOpenNow(p) === null).length;
      if (unknown) count.textContent += ` ouverte${list2.length > 1 ? "s" : ""} maintenant \xB7 ${unknown} autre${unknown > 1 ? "s" : ""} sans horaires pr\xE9cis, non affich\xE9e${unknown > 1 ? "s" : ""}`;
    }
    renderExtra(f.q);
    const results = document.getElementById("results");
    if (f.view === "map") {
      if (f.fav && !list2.length) {
        results.innerHTML = `<p class="empty">Aucun favori ici pour l'instant. Ouvrez une fiche et touchez \xAB \u2661 Ajouter aux favoris \xBB : son pin appara\xEEtra sur cette carte.</p>`;
        return;
      }
      results.innerHTML = `<div class="bigmap" id="bigmap"></div>`;
      renderMapView(document.getElementById("bigmap"), list2, (id) => openDetail(id, onChange), {
        // Onglet Carte sans filtre : on cadre sur le quartier, pas sur toute la ville.
        aroundHome: !!cfg.mapOnly && !f.fav && list2.length === tabPlaces(cfg).length
      });
      const off2 = list2.length - list2.filter((p) => p.pins?.length).length;
      if (off2) count.textContent += ` \xB7 ${off2} sans adresse fixe (en ligne ou lieu variable)${cfg.mapOnly ? ", \xE0 retrouver dans Chercher" : `, visible${off2 > 1 ? "s" : ""} en mode Liste`}`;
      return;
    }
    results.innerHTML = `<p class="add-hint">Une adresse manque ? <button class="linklike" data-action="add-place">L'ajouter</button></p>`;
    const walkFirst = (f.whats || []).includes("balade") || k === "walks";
    const exHtml = (arr) => arr.length ? `<ul class="cards">${arr.join("")}</ul>` : "";
    if (!walkFirst) results.insertAdjacentHTML("afterbegin", exHtml(walks.map(walkCard)));
    results.insertAdjacentHTML("afterbegin", list2.length || !total ? renderCards(list2, when ? (p) => {
      const a = when.get(p.id);
      return a.level === "open" ? `<span class="badge badge--gfopt">Ouvert \xE0 ce moment-l\xE0</span>` : a.level === "likely" ? `<span class="badge">Sans doute ouvert${a.why ? ` : ${a.why}` : ""}</span>` : `<span class="badge badge--confirm">Horaires \xE0 v\xE9rifier</span>`;
    } : null) : "");
    if (walkFirst) results.insertAdjacentHTML("afterbegin", exHtml(walks.map(walkCard)));
    results.insertAdjacentHTML("afterbegin", exHtml(evs.map((e) => eventCard(e, f.day))));
    hydrateThumbs(results);
  }
  var norm5 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function renderExtra(q) {
    const box = document.getElementById("extra");
    if (!box) return;
    const words = norm5(q).split(/\s+/).filter(Boolean);
    const f = filtersOf(current);
    const day2 = f.day && f.day !== "all";
    if (current !== "chercher" || !words.length) {
      box.innerHTML = "";
      return;
    }
    const hit = (txt) => words.every((w) => norm5(txt).includes(w));
    const rits = words.length ? (ref.rituals || []).filter((r) => hit([r.name, r.desc].join(" "))).slice(0, 4) : [];
    const rubs = words.length ? RUBRIQUES.filter((r) => hit(r.title)) : [];
    const cards2 = words.length ? searchCards(q).slice(0, 6) : [];
    const block = (title, items) => items ? `<div class="extra__block"><div class="filter-group__label">${title}</div><div class="extra__row">${items}</div></div>` : "";
    box.innerHTML = block("Rubriques", rubs.map((r) => `<a class="chip" href="#r-${r.id}">${esc(r.title)}</a>`).join(" ")) + block("Anglais", cards2.map((c) => `<button class="pick" data-en-open="${esc(c.id)}"><span class="pick__name">${esc(c.expr)}</span><span class="pick__meta">${esc(c.level)}</span></button>`).join("")) + block("F\xEAtes & rituels", rits.map((r) => `<button class="pick" data-ritual="${esc(r.id)}"><span class="pick__name">${esc(r.name)}</span><span class="pick__meta">${esc(r.when)}</span></button>`).join(""));
  }
  function refreshFilters() {
    document.getElementById("filter-zone").innerHTML = renderFilters(filtersOf(current), cfg.groups, tabPlaces(cfg));
    renderResults();
  }
  function onChange() {
    if (current === "carnet") render("carnet");
    else if (cfg?.match) renderResults();
  }
  function openRitual(id) {
    const sheet6 = document.getElementById("sheet");
    sheet6.innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">\xD7</button>${ritualSheet(id)}</div>`;
    sheet6.onclick = (e) => {
      if (e.target === sheet6 || e.target.closest("[data-close]")) return sheet6.close();
      const ev = e.target.closest("[data-event]");
      if (ev) return openEvent(ev.dataset.event, () => openRitual(id));
      const pl = e.target.closest("[data-open]");
      if (pl) return openDetail(pl.dataset.open, onChange);
    };
    if (!sheet6.open) sheet6.showModal();
  }
  function go(route) {
    if (location.hash.slice(1) === route) {
      render(route);
      window.scrollTo({ top: 0 });
    } else location.hash = route;
  }
  window.addEventListener("hashchange", () => {
    closeSheets();
    render(location.hash.slice(1) || "accueil");
    window.scrollTo({ top: 0 });
  });
  function closeSheets() {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  }
  function addBottomClose(d) {
    const inner = d.querySelector(".sheet__inner");
    if (!inner || inner.querySelector(".sheet__bottom-close")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn--ghost sheet__bottom-close";
    b.setAttribute("data-close", "");
    b.textContent = "Fermer";
    inner.append(b);
  }
  for (const d of document.querySelectorAll("#sheet")) {
    new MutationObserver(() => addBottomClose(d)).observe(d, { childList: true });
  }
  document.querySelector(".tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) go(b.dataset.tab);
  });
  main.addEventListener("click", (e) => {
    const mf = e.target.closest("[data-more-filters]");
    if (mf && cfg?.match) {
      filtersOf(current).moreOpen = !mf.parentElement.open;
      return;
    }
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.open) return openDetail(t.dataset.open, onChange);
    if (t.dataset.ritual) return openRitual(t.dataset.ritual);
    if (t.dataset.enOpen) {
      focusCard(t.dataset.enOpen);
      return go("r-anglais");
    }
    if (t.dataset.walkOpen) return openWalk(t.dataset.walkOpen, (id) => openDetail(id, onChange));
    if (t.dataset.event && (current === "chercher" || cfg?.visite)) return openEvent(t.dataset.event);
    if (t.dataset.action === "add-place") return openForm(null, (id) => {
      onChange();
      if (id) openDetail(id, onChange);
    });
    if (handleWalkClick(t, () => {
      document.getElementById("walks-zone").innerHTML = renderWalks();
    }, (id) => openDetail(id, onChange))) return;
    if (!cfg?.match) return;
    const f = filtersOf(current);
    if (t.dataset.filter) {
      const g = t.dataset.filter, v = t.dataset.value;
      f[g] = f[g] === v && v !== "all" ? t.dataset.off || "all" : v;
      if (g === "day" && f.day === "all") f.mom = "all";
      return refreshFilters();
    }
    if (t.hasAttribute("data-goto-results")) return document.getElementById("resbar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (t.dataset.quick) {
      f[t.dataset.quick] = !f[t.dataset.quick];
      return refreshFilters();
    }
    if (t.dataset.panel) {
      f.panel = t.dataset.panel === "none" || f.panel === t.dataset.panel ? null : t.dataset.panel;
      refreshFilters();
      if (!f.panel) document.getElementById("count")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (t.hasAttribute("data-now")) {
      Object.assign(f, { day: "0", mom: momentNow() });
      return refreshFilters();
    }
    if (t.dataset.clear) {
      const k = t.dataset.clear, init = initialFilters();
      if (k === "day") Object.assign(f, { day: "all", mom: "all" });
      else f[k] = init[k];
      return refreshFilters();
    }
    if (t.dataset.multi) {
      const k = t.dataset.multi;
      f.whats = (f.whats || []).includes(k) ? f.whats.filter((x) => x !== k) : [...f.whats || [], k];
      return refreshFilters();
    }
    switch (t.dataset.action) {
      case "view-list":
        f.view = "list";
        return refreshFilters();
      case "view-map":
        f.view = "map";
        f.fav = false;
        return refreshFilters();
      case "fav-map":
        f.view = "map";
        f.fav = true;
        return refreshFilters();
      case "toggle-filters":
        f.open = !f.open;
        return refreshFilters();
      case "reset-filters":
        Object.assign(f, initialFilters(), { panel: f.panel, view: f.view });
        return refreshFilters();
    }
  });
  main.addEventListener("change", (e) => {
    if (e.target.matches("[data-unsure]") && cfg?.match) {
      filtersOf(current).unsure = e.target.checked;
      refreshFilters();
    }
  });
  main.addEventListener("input", (e) => {
    if (e.target.id === "search" && cfg?.match) {
      filtersOf(current).q = e.target.value;
      renderResults();
    }
  });
  (async function start() {
    mountHelpButton();
    try {
      await loadReference();
    } catch {
      main.innerHTML = `<p class="empty">Impossible de charger le guide. V\xE9rifiez la connexion pour le premier lancement.</p>`;
      return;
    }
    render(location.hash.slice(1) || "accueil");
    checkQuota();
    setupUpdates();
  })();
})();
