(() => {
  // js/compat.js
  var has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!Object.hasOwn) Object.defineProperty(Object, "hasOwn", { value: (o, k) => has(Object(o), k), configurable: true, writable: true });
  if (!Array.prototype.at) {
    Object.defineProperty(Array.prototype, "at", { value(i) {
      i = Math.trunc(i) || 0;
      if (i < 0) i += this.length;
      return this[i];
    }, configurable: true, writable: true });
  }
  if (!String.prototype.at) {
    Object.defineProperty(String.prototype, "at", { value(i) {
      i = Math.trunc(i) || 0;
      if (i < 0) i += this.length;
      return this[i];
    }, configurable: true, writable: true });
  }
  if (typeof window !== "undefined" && !window.structuredClone) window.structuredClone = (v) => JSON.parse(JSON.stringify(v));
  if (typeof window !== "undefined" && typeof window.HTMLDialogElement === "undefined") {
    const P2 = HTMLElement.prototype;
    const anyOpen = () => document.querySelector("dialog[open]");
    if (!("open" in P2)) {
      Object.defineProperty(P2, "open", { get() {
        return this.hasAttribute("open");
      }, set(v) {
        if (v) this.setAttribute("open", "");
        else this.removeAttribute("open");
      }, configurable: true });
    }
    P2.show = function() {
      this.setAttribute("open", "");
    };
    P2.showModal = function() {
      this.setAttribute("open", "");
      this.classList.add("dialog--modal");
      document.documentElement.classList.add("has-dialog");
    };
    P2.close = function(v) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      this.classList.remove("dialog--modal");
      if (v !== void 0) this.returnValue = v;
      if (!anyOpen()) document.documentElement.classList.remove("has-dialog");
      this.dispatchEvent(new Event("close"));
    };
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const d = [...document.querySelectorAll("dialog[open]")].pop();
        if (d) d.close();
      }
    });
  }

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
  var endUndo = null;
  function undoToast(message, undo, onExpire, ms = 6e3) {
    endUndo?.(false);
    const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
    const el = document.createElement("div");
    el.className = "toast toast--undo is-visible";
    el.setAttribute("role", "status");
    const span = document.createElement("span");
    span.textContent = message;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast__undo";
    btn.textContent = "Annuler";
    el.append(span, btn);
    host.append(el);
    let done2 = false;
    const end = (undone) => {
      if (done2) return;
      done2 = true;
      clearTimeout(timer2);
      el.remove();
      if (endUndo === end) endUndo = null;
      try {
        undone ? undo() : onExpire?.();
      } catch {
      }
    };
    btn.addEventListener("click", () => end(true));
    const timer2 = setTimeout(() => end(false), ms);
    endUndo = end;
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
  var nbsp = (html) => html.replace(/ ([:;?!»])/g, "\xA0$1").replace(/« /g, "\xAB\xA0");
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
    if (items.length < 2) return nbsp(esc(s));
    return `<ul class="bullets">${items.map((x) => `<li>${nbsp(esc(x.charAt(0).toUpperCase() + x.slice(1)))}</li>`).join("")}</ul>`;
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
      // adresses ajoutées à la main
      moods: null,
      // null = humeurs par défaut ; sinon copie modifiée
      myQuotes: [],
      // citations ajoutées localement
      friends: [],
      // sélection « Amis de passage » (ids de lieux)
      heartsOffered: [],
      // lieux déjà proposés en favori d'office (une seule fois chacun)
      heartsAuto: [],
      // cœurs posés d'office et jamais touchés depuis (retirables proprement)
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
        wish: x.wish === true,
        favAuto: x.favAuto === true,
        bad: x.bad === true,
        rating: Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0))),
        note: str(x.note),
        photos: strList(x.photos).filter((p) => SAFE_ID.test(p)),
        edits: sanitizePlace(obj(x.edits)),
        visits: sanitizeVisits(x.visits)
      };
    }
    out.custom = (Array.isArray(c.custom) ? c.custom : []).map((p) => sanitizePlace(obj(p))).filter((p) => SAFE_ID.test(p.id || "") && p.name);
    out.moods = Array.isArray(c.moods) ? c.moods : null;
    out.myQuotes = (Array.isArray(c.myQuotes) ? c.myQuotes : []).map(obj).filter((q2) => q2.text).map((q2) => ({ text: str(q2.text), author: str(q2.author, 300) }));
    out.friends = strList(c.friends);
    out.heartsOffered = strList(c.heartsOffered).filter((id) => SAFE_ID.test(id));
    out.heartsAuto = strList(c.heartsAuto).filter((id) => SAFE_ID.test(id));
    if (c.hearts2 === true) out.hearts2 = true;
    if (c.recos1 === true) out.recos1 = true;
    if (c.recosHidden === true) out.recosHidden = true;
    if ("recosOff" in c) out.recosOff = strList(c.recosOff).filter((id) => SAFE_ID.test(id));
    if ("eventWishes" in c) out.eventWishes = strList(c.eventWishes);
    if ("hiddenQuotes" in c) out.hiddenQuotes = strList(c.hiddenQuotes);
    if ("boost" in c) out.boost = sanitizeBoost(c.boost);
    if ("myVideos" in c) out.myVideos = (Array.isArray(c.myVideos) ? c.myVideos : []).map(obj).map((v) => ({ title: str(v.title, 300), url: str(v.url, 1e3) })).filter((v) => v.url);
    if ("english" in c) out.english = sanitizeEnglish(c.english);
    if ("voyage" in c) out.voyage = sanitizeVoyage(c.voyage);
    if ("reperes" in c) out.reperes = sanitizeReperes(c.reperes);
    if ("boussole" in c) out.boussole = sanitizeBoussole(c.boussole);
    if ("exos" in c) out.exos = sanitizeExos(c.exos);
    if ("outils" in c) out.outils = sanitizeOutils(c.outils);
    if ("garde" in c) out.garde = strList(c.garde).filter((id) => SAFE_ID.test(id)).slice(0, 100);
    out.updatedAt = typeof c.updatedAt === "string" && !Number.isNaN(Date.parse(c.updatedAt)) ? c.updatedAt : null;
    return out;
  }
  var CODE2 = /^[A-Z]{2}$/;
  var PERMITS = ["eee", "us", "ca", "gb", "au", "autre"];
  var BAGS = ["v", "d", "m"];
  function sanitizeVoyage(v) {
    const x = obj(v), out = {}, va = obj(x.valise);
    if (typeof x.passport === "string" && CODE2.test(x.passport)) out.passport = x.passport;
    if (PERMITS.includes(x.permit)) out.permit = x.permit;
    const done2 = {}, where = {};
    for (const [id, on2] of Object.entries(obj(va.done))) if (SAFE_ID.test(id) && on2 === true) done2[id] = true;
    for (const [id, k] of Object.entries(obj(va.where))) if (SAFE_ID.test(id) && BAGS.includes(k)) where[id] = k;
    const custom = (Array.isArray(va.custom) ? va.custom : []).map(obj).filter((c) => SAFE_ID.test(String(c.id)) && typeof c.text === "string" && c.text.trim()).map((c) => ({ id: c.id, text: str(c.text, 120), sec: str(c.sec, 60) })).slice(0, 300);
    out.valise = { done: done2, where, hidden: strList(va.hidden).filter((id) => SAFE_ID.test(id)), custom };
    return out;
  }
  var REPERE_KEYS = ["lever", "contact", "debut", "diner", "coucher"];
  var HHMM = /^\d{2}:\d{2}$/;
  function sanitizeReperes(v) {
    const x = obj(v), t = {}, d = {};
    for (const k of REPERE_KEYS) if (typeof obj(x.t)[k] === "string" && HHMM.test(x.t[k])) t[k] = x.t[k];
    for (const [day3, list2] of Object.entries(obj(x.d)).slice(-60)) {
      if (ISO_DAY.test(day3) && Array.isArray(list2)) d[day3] = REPERE_KEYS.filter((k) => list2.includes(k));
    }
    return { t, d };
  }
  var MOOD_LABELS = [["sommeil", "sommeil"], ["gens", "des gens"], ["bouger", "bouger"], ["dehors", "dehors"], ["creer", "cr\xE9er"], ["travail", "travail"], ["repas", "repas"], ["calme", "calme"]];
  function sanitizeBoussole(v) {
    const x = obj(v), h = {};
    for (const [day3, e] of Object.entries(obj(x.h)).slice(-150)) {
      if (!ISO_DAY.test(day3)) continue;
      const y = obj(e), out2 = {};
      const okMood = (v2) => Number.isInteger(v2) && v2 >= 1 && v2 <= 5;
      for (const k of ["a", "b", "c"]) if (okMood(Number(y[k]))) out2[k] = Number(y[k]);
      if (okMood(Number(y.f))) out2.f = Number(y.f);
      if (y.p === 0 || y.p === 1) out2.p = y.p;
      for (const k of ["l", "w", "d", "k"]) {
        const m = Number(y[k]);
        if (Number.isInteger(m) && m >= 0 && m < 1440 && m % 5 === 0) out2[k] = m;
      }
      if (!out2.c && okMood(Number(y.m))) out2.c = Number(y.m);
      const tags = Array.isArray(y.t) ? MOOD_LABELS.filter(([k]) => y.t.includes(k)).map(([, l]) => l) : [];
      const note = typeof y.n === "string" ? y.n.trim() : "";
      const merged = [tags.length ? `Ce qui a compt\xE9 : ${tags.join(", ")}.` : "", note].filter(Boolean).join(" ");
      if (merged) out2.n = str(merged, 1e3);
      h[day3] = out2;
    }
    const b = (Array.isArray(x.b) ? x.b : []).map(obj).filter((c) => SAFE_ID.test(String(c.id))).slice(0, 12).map((c) => ({ id: c.id, ph: SAFE_ID.test(String(c.ph)) ? c.ph : "", w: str(c.w, 200), o: str(c.o, 200), ob: str(c.ob, 200), p: str(c.p, 200) }));
    const pm = strList(x.pm).filter((d) => ISO_DAY.test(d)).slice(-150);
    const a = obj(x.ad), ad = { done: [] };
    if (typeof a.idea === "string" && a.idea.trim()) ad.idea = str(a.idea, 120);
    if (typeof a.date === "string" && ISO_DAY.test(a.date)) ad.date = a.date;
    ad.done = (Array.isArray(a.done) ? a.done : []).map(obj).filter((d) => typeof d.idea === "string" && ISO_DAY.test(String(d.d))).map((d) => ({ d: d.d, idea: str(d.idea, 120) })).slice(-30);
    const ppl = (Array.isArray(x.ppl) ? x.ppl : []).slice(0, 3).map((n) => typeof n === "string" ? n.slice(0, 40) : "");
    const pn = typeof x.pn === "string" ? x.pn.slice(0, 200) : ppl.filter(Boolean).join(", ");
    const pl = (Array.isArray(x.pl) ? x.pl : pn.split(/[,;\n]| et /)).filter((n) => typeof n === "string").map((n) => n.trim().slice(0, 40)).slice(0, 8);
    const out = { h, b, pm, ad, ppl, pn, pl };
    if (Number.isInteger(x.ct) && x.ct >= 0 && x.ct < 1440) out.ct = x.ct - x.ct % 5;
    return out;
  }
  var DIRE_KEYS = { demander: ["f", "r", "b", "d"], non: ["x", "a"], critique: ["j", "k"], compliment: ["q"] };
  function sanitizeOutils(v) {
    const x = obj(v), out = { dire: {}, oser: { s: [] }, bien: {} };
    const d = obj(x.dire);
    for (const [seg, keys] of Object.entries(DIRE_KEYS)) {
      const src2 = obj(d[seg]), r = {};
      for (const k of keys) if (typeof src2[k] === "string" && src2[k]) r[k] = src2[k].slice(0, 160);
      if (Object.keys(r).length) out.dire[seg] = r;
    }
    const o = obj(x.oser);
    if (typeof o.g === "string") out.oser.g = o.g.slice(0, 120);
    if (Array.isArray(o.s)) for (let i = 0; i < 5; i++) {
      const st2 = obj(o.s[i]), r = {};
      for (const k of ["t", "p", "r"]) if (typeof st2[k] === "string" && st2[k]) r[k] = st2[k].slice(0, 140);
      if (st2.c === true) r.c = true;
      out.oser.s[i] = r;
    }
    const b = obj(x.bien);
    if (ISO_DAY.test(String(b.d)) && Number.isInteger(b.k) && b.k >= 0 && b.k < 20) {
      out.bien = { d: b.d, k: b.k };
      if (b.ok === 0 || b.ok === 1) out.bien.ok = b.ok;
      if (b.v === 2) out.bien.v = 2;
    }
    return out;
  }
  function sanitizeExos(v) {
    const x = obj(v), c = {};
    for (const [id, e] of Object.entries(obj(x.c)).slice(0, 200)) {
      if (SAFE_ID.test(id) && Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 1 && e[0] <= 5 && ISO_DAY.test(String(e[1]))) c[id] = [e[0], e[1]];
    }
    const out = { c };
    if (ISO_DAY.test(String(x.d))) {
      out.d = x.d;
      out.q = strList(x.q).filter((id) => SAFE_ID.test(id)).slice(0, 3);
      out.i = Number.isInteger(x.i) ? Math.max(0, Math.min(3, x.i)) : 0;
      out.n = Number.isInteger(x.n) ? Math.max(1, Math.min(3, x.n)) : 1;
    }
    if (ISO_DAY.test(String(x.vd)) && ["sos", "dire", "oser", "bien"].includes(x.vb)) {
      out.vd = x.vd;
      out.vb = x.vb;
    }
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
  var BOOST_KINDS = ["song", "image", "quote"];
  function sanitizeBoost(v) {
    const x = obj(v), seen = {}, s = obj(x.seen);
    for (const k of BOOST_KINDS) seen[k] = strList(s[k]).slice(0, 1e3);
    const pos2 = Number.isInteger(x.pos) && x.pos >= 0 && x.pos < 5 ? x.pos : -1;
    return { pos: pos2, seen };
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
    for (const k of ["services", "tags", "seasons", "plan"]) if (k in out && !Array.isArray(out[k])) delete out[k];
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
      toast("M\xE9moire locale pleine : exporte une sauvegarde puis retire quelques photos.", 5e3);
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
  var isWish = (placeId) => carnet.places[placeId]?.wish === true;
  var isBad = (placeId) => carnet.places[placeId]?.bad === true;
  function toggleBad(placeId) {
    const e = entry(placeId);
    e.bad = !e.bad;
    save();
    return e.bad;
  }
  var mine = (placeId) => {
    if (carnet.heartsAuto?.length) carnet.heartsAuto = carnet.heartsAuto.filter((id) => id !== placeId);
  };
  function toggleFav(placeId) {
    const e = entry(placeId);
    e.fav = !e.fav;
    e.favAuto = false;
    if (e.fav) e.wish = false;
    mine(placeId);
    save();
    return e.fav;
  }
  function toggleWish(placeId) {
    const e = entry(placeId);
    e.wish = !e.wish;
    if (e.wish) {
      e.fav = false;
      e.favAuto = false;
    }
    mine(placeId);
    save();
    return e.wish;
  }
  function applyRating(e, visited) {
    if (e.rating >= 4) {
      if (!e.fav) {
        e.fav = true;
        e.favAuto = true;
      }
      e.wish = false;
    } else {
      if (e.fav && e.favAuto) {
        e.fav = false;
        e.favAuto = false;
      }
      if (visited) e.wish = false;
    }
  }
  function migrateHearts() {
    if (carnet.hearts2) return 0;
    let n = 0;
    for (const e of Object.values(carnet.places)) {
      const lived = e.done || (e.visits || []).length;
      if (lived && e.rating >= 4) {
        if (!e.fav) {
          e.fav = true;
          e.favAuto = true;
          n++;
        }
        e.wish = false;
      } else if (e.fav) {
        e.fav = false;
        e.wish = true;
        n++;
      }
    }
    carnet.hearts2 = true;
    save();
    return n;
  }
  var PRE_FAV = "Perle cach\xE9e";
  function retireAutoHearts() {
    if (carnet.recos1) return 0;
    const n = withdrawHearts([...carnet.heartsAuto || []]);
    carnet.recos1 = true;
    save();
    return n;
  }
  function withdrawHearts(ids) {
    const out = new Set(ids);
    let n = 0;
    for (const id of carnet.heartsAuto || []) if (out.has(id) && carnet.places[id]?.wish) {
      carnet.places[id].wish = false;
      n++;
    }
    carnet.heartsAuto = (carnet.heartsAuto || []).filter((id) => !out.has(id));
    if (n) save();
    return n;
  }
  function replaceAll(data) {
    const offered = carnet.heartsOffered || [];
    Object.keys(carnet).forEach((k) => delete carnet[k]);
    Object.assign(carnet, sanitizeCarnet(data));
    carnet.heartsOffered = [.../* @__PURE__ */ new Set([...carnet.heartsOffered || [], ...offered])];
    save();
    migrateHearts();
    retireAutoHearts();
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
    const [places, quotes, moods, walks2, events2, rituals2, english, visite, hoods] = await Promise.all([get2("places"), get2("quotes"), get2("moods"), get2("walks").catch(() => ({ walks: [] })), get2("events").catch(() => ({ events: [] })), get2("rituals").catch(() => ({ rituals: [] })), get2("english").catch(() => ({ english: [] })), get2("visite").catch(() => null), get2("hoods").catch(() => null)]);
    ref.places = places.places;
    ref.quotes = quotes.quotes;
    ref.moods = moods.moods;
    ref.yoga = moods.yoga || null;
    ref.walks = walks2.walks;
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
    "Monuments & Visites",
    "Pratique"
  ];
  var SEASONS = ["Printemps", "\xC9t\xE9", "Automne", "Hiver"];
  var SERVICES = ["Brunch", "Caf\xE9", "Resto", "Bar"];
  var OUTDOOR = { terrasse: "\u2600 Terrasse", jardin: "\u{1F33F} Jardin", rooftop: "\u{1F3D9} Rooftop", pleinair: "\u2600 En plein air" };
  var SHELTER = { abri: "\xC0 l'abri", dehors: "En plein air", mixte: "Dedans et dehors" };
  var GF = {
    "100": "100 % GF",
    options: "Options GF s\xFBres",
    confirmer: "GF \xE0 confirmer",
    peu: "Peu d'options GF",
    na: ""
  };
  function view(place) {
    const mine2 = peek(place.id);
    const edits = mine2?.edits || {};
    const merged = { ...place, ...edits };
    if (edits.address) merged.mapsQuery = `${merged.name}, ${edits.address}`;
    if (edits.hours != null && edits.hours !== place.hours) delete merged.openHours;
    merged.isEdited = Object.keys(edits).length > 0;
    return merged;
  }
  function allPlaces({ withBad = false } = {}) {
    const all = [...ref.places.map(view), ...carnet.custom.map((p) => ({ ...p, isMine: true }))];
    return withBad ? all : all.filter((p) => carnet.places[p.id]?.bad !== true);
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
    PE: {
      name: "P\xE9rou",
      stripe: ["#D91023", "#FFFFFF", "#D91023"],
      tint: "#FCEDEF",
      svg: `<rect width="10" height="20" fill="#D91023"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#D91023"/>`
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
    ET: {
      name: "\xC9thiopie",
      stripe: ["#078930", "#FCDD09", "#DA121A"],
      tint: "#EDF6EF",
      svg: `<rect width="30" height="6.7" fill="#078930"/><rect y="6.7" width="30" height="6.6" fill="#FCDD09"/><rect y="13.3" width="30" height="6.7" fill="#DA121A"/><circle cx="15" cy="10" r="4" fill="#0F47AF"/><path d="M15 7.2l.8 2.3h2.4l-1.9 1.4.7 2.3-2-1.4-2 1.4.7-2.3-1.9-1.4h2.4z" fill="#FCDD09"/>`
    },
    YE: {
      name: "Y\xE9men",
      stripe: ["#CE1126", "#FFFFFF", "#000000"],
      tint: "#FBEDEE",
      svg: `<rect width="30" height="6.7" fill="#CE1126"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#000000"/>`
    },
    AF: {
      name: "Afghanistan",
      stripe: ["#000000", "#D32011", "#007A36"],
      tint: "#F3F1EC",
      svg: `<rect width="10" height="20" fill="#000000"/><rect x="10" width="10" height="20" fill="#D32011"/><rect x="20" width="10" height="20" fill="#007A36"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#FFFFFF" stroke-width="1.1"/>`
    },
    PS: {
      name: "Palestine",
      stripe: ["#000000", "#FFFFFF", "#009736"],
      tint: "#EEF6F0",
      svg: `<rect width="30" height="6.7" fill="#000000"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#009736"/><path d="M0 0L11 10L0 20z" fill="#EE2A35"/>`
    },
    GT: {
      name: "Guatemala",
      stripe: ["#4997D0", "#FFFFFF", "#4997D0"],
      tint: "#EEF5FB",
      svg: `<rect width="10" height="20" fill="#4997D0"/><rect x="10" width="10" height="20" fill="#FFFFFF"/><rect x="20" width="10" height="20" fill="#4997D0"/>`
    },
    MD: {
      name: "Moldavie",
      stripe: ["#0046AE", "#FFD200", "#CC092F"],
      tint: "#EEF2FA",
      svg: `<rect width="10" height="20" fill="#0046AE"/><rect x="10" width="10" height="20" fill="#FFD200"/><rect x="20" width="10" height="20" fill="#CC092F"/>`
    },
    PL: {
      name: "Pologne",
      stripe: ["#FFFFFF", "#DC143C", "#DC143C"],
      tint: "#FBEEF1",
      svg: `<rect width="30" height="10" fill="#FFFFFF"/><rect y="10" width="30" height="10" fill="#DC143C"/>`
    },
    GR: {
      name: "Gr\xE8ce",
      stripe: ["#0D5EAF", "#FFFFFF", "#0D5EAF"],
      tint: "#EEF3FA",
      svg: `<rect width="30" height="20" fill="#0D5EAF"/><g fill="#FFFFFF"><rect y="2.2" width="30" height="2.2"/><rect y="6.7" width="30" height="2.2"/><rect y="11.1" width="30" height="2.2"/><rect y="15.6" width="30" height="2.2"/></g><rect width="11" height="11.1" fill="#0D5EAF"/><rect x="4.4" width="2.2" height="11.1" fill="#FFFFFF"/><rect y="4.4" width="11" height="2.2" fill="#FFFFFF"/>`
    },
    PT: {
      name: "Portugal",
      stripe: ["#006600", "#FF0000", "#FF0000"],
      tint: "#FBEEEE",
      svg: `<rect width="12" height="20" fill="#006600"/><rect x="12" width="18" height="20" fill="#FF0000"/><circle cx="12" cy="10" r="3.5" fill="#FFCC00"/>`
    },
    PY: {
      name: "Paraguay",
      stripe: ["#D52B1E", "#FFFFFF", "#0038A8"],
      tint: "#EEF2FA",
      svg: `<rect width="30" height="6.7" fill="#D52B1E"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#0038A8"/><circle cx="15" cy="10" r="2.2" fill="none" stroke="#0038A8" stroke-width=".6"/>`
    },
    UZ: {
      name: "Ouzb\xE9kistan",
      stripe: ["#0099B5", "#FFFFFF", "#1EB53A"],
      tint: "#EEF7F9",
      svg: `<rect width="30" height="6.7" fill="#0099B5"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#1EB53A"/><rect y="6.4" width="30" height=".6" fill="#CE1126"/><rect y="13" width="30" height=".6" fill="#CE1126"/>`
    },
    LK: {
      name: "Sri Lanka",
      stripe: ["#FFBE29", "#8D153A", "#8D153A"],
      tint: "#F8EEF1",
      svg: `<rect width="30" height="20" fill="#FFBE29"/><rect x="1.5" y="1.5" width="4" height="17" fill="#00534E"/><rect x="5.5" y="1.5" width="4" height="17" fill="#EB7400"/><rect x="11" y="1.5" width="17.5" height="17" fill="#8D153A"/>`
    },
    ID: {
      name: "Indon\xE9sie",
      stripe: ["#CE1126", "#FFFFFF", "#FFFFFF"],
      tint: "#FBEEEE",
      svg: `<rect width="30" height="10" fill="#CE1126"/><rect y="10" width="30" height="10" fill="#FFFFFF"/>`
    },
    NP: {
      name: "N\xE9pal",
      stripe: ["#DC143C", "#003893", "#DC143C"],
      tint: "#FBEEF1",
      svg: `<path d="M8 1L22 10H12L22 19H8z" fill="#DC143C" stroke="#003893" stroke-width="1.2"/>`
    },
    IL: {
      name: "Isra\xEBl",
      stripe: ["#FFFFFF", "#0038B8", "#FFFFFF"],
      tint: "#EEF2FB",
      svg: `<rect width="30" height="20" fill="#fff"/><rect y="2" width="30" height="3" fill="#0038B8"/><rect y="15" width="30" height="3" fill="#0038B8"/><g fill="none" stroke="#0038B8" stroke-width="1"><path d="M15 6.3l3.2 5.5h-6.4z"/><path d="M15 13.7l3.2-5.5h-6.4z"/></g>`
    },
    HK: {
      name: "Hong Kong",
      stripe: ["#DE2910", "#FFFFFF", "#DE2910"],
      tint: "#FBEDEA",
      svg: `<rect width="30" height="20" fill="#DE2910"/><g fill="#fff">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="15" cy="7" rx="1.6" ry="3" transform="rotate(${a} 15 10)"/>`).join("")}</g>`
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
    CZ: {
      name: "Tch\xE9quie",
      stripe: ["#FFFFFF", "#D7141A", "#11457E"],
      tint: "#EEF2F8",
      svg: `<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#D7141A"/><path d="M0 0 15 10 0 20z" fill="#11457E"/>`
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
    IR: {
      name: "Iran",
      stripe: ["#239F40", "#FFFFFF", "#DA0000"],
      tint: "#EEF6F0",
      svg: `<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#239F40"/><rect y="13.33" width="30" height="6.67" fill="#DA0000"/><circle cx="15" cy="10" r="1.8" fill="none" stroke="#DA0000" stroke-width="0.8"/>`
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
    },
    HU: {
      name: "Hongrie",
      stripe: ["#CD2A3E", "#FFFFFF", "#436F4D"],
      tint: "#FBEEF0",
      svg: `<rect width="30" height="6.7" fill="#CD2A3E"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#436F4D"/>`
    },
    NO: {
      name: "Norv\xE8ge",
      stripe: ["#BA0C2F", "#FFFFFF", "#00205B"],
      tint: "#FBEDF0",
      svg: `<rect width="30" height="20" fill="#BA0C2F"/><rect x="8" width="6" height="20" fill="#fff"/><rect y="7" width="30" height="6" fill="#fff"/><rect x="9.5" width="3" height="20" fill="#00205B"/><rect y="8.5" width="30" height="3" fill="#00205B"/>`
    },
    SE: {
      name: "Su\xE8de",
      stripe: ["#006AA7", "#FECC00", "#006AA7"],
      tint: "#EBF3F9",
      svg: `<rect width="30" height="20" fill="#006AA7"/><rect x="9" width="3.5" height="20" fill="#FECC00"/><rect y="8.25" width="30" height="3.5" fill="#FECC00"/>`
    },
    CH: {
      name: "Suisse",
      stripe: ["#DA291C", "#FFFFFF", "#DA291C"],
      tint: "#FCEDEC",
      svg: `<rect width="30" height="20" fill="#DA291C"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>`
    },
    UA: {
      name: "Ukraine",
      stripe: ["#0057B7", "#FFD700"],
      tint: "#EBF2FA",
      svg: `<rect width="30" height="10" fill="#0057B7"/><rect y="10" width="30" height="10" fill="#FFD700"/>`
    },
    DZ: {
      name: "Alg\xE9rie",
      stripe: ["#006233", "#FFFFFF", "#D21034"],
      tint: "#EAF4EE",
      svg: `<rect width="15" height="20" fill="#006233"/><rect x="15" width="15" height="20" fill="#fff"/><circle cx="15" cy="10" r="5" fill="#D21034"/><circle cx="16.4" cy="10" r="4" fill="#fff"/><path d="M18.6 10l-2.6.85 1.6-2.2v2.7l-1.6-2.2z" fill="#D21034"/>`
    }
  };
  var INTL_MIX = ["BR", "NG", "IN", "JP", "MX", "IT"];
  function countryCodes(code) {
    if (typeof code !== "string") return [];
    if (code === "INTL") return INTL_MIX;
    return code.split("+").filter((c) => Object.prototype.hasOwnProperty.call(COUNTRIES, c));
  }
  var composites = /* @__PURE__ */ new Map();
  var country = (code) => {
    if (typeof code !== "string") return null;
    if (Object.prototype.hasOwnProperty.call(COUNTRIES, code)) return COUNTRIES[code];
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

  // js/recos.js
  var RECOS = /* @__PURE__ */ new Set([
    "r044",
    // + Hudson Clearwater
    "r922",
    "r091",
    "r215",
    "r982",
    "r986",
    "r1003",
    "r924",
    "r987",
    "r975",
    "r203",
    "r206",
    "r325",
    "r321",
    "r324",
    "r504",
    "r514",
    "r481",
    "r323",
    "r320",
    "r507",
    "r511",
    "r513",
    "r479",
    "r327",
    "r573",
    "r571",
    "r088",
    "r574",
    "r575",
    "r090",
    "r934",
    "r936",
    "r938",
    "r939",
    "r067",
    "r083",
    "r578",
    "r584",
    "r577",
    "r930",
    "r932",
    "r527",
    "r084",
    "r1004",
    "r570",
    "r411",
    "r946",
    "r960",
    "r951",
    "r952",
    "r412",
    "r406",
    "r957",
    "r958",
    "r956",
    "r954",
    "r126",
    "r125",
    "r966",
    "r993",
    "r148",
    "r994",
    "r146",
    "r147",
    "r150",
    "r347",
    "r901",
    "r1135",
    "r990",
    "r969",
    "r965",
    "r037",
    "r010",
    "r329",
    "r959",
    "r970",
    "r627",
    "r628",
    "r061",
    "r629",
    "r060",
    "r335",
    "r686",
    "r448",
    "r099",
    "r688",
    "r021",
    "r310",
    "r313",
    "r078",
    "r081",
    "r073",
    "r587",
    "r735",
    "r338",
    "r498",
    "r488",
    "r480",
    "e036",
    "e303",
    "e012",
    "e027",
    "e028",
    "e040",
    "e023",
    "e202"
  ]);
  var isRecoOff = (id) => (carnet.recosOff || []).includes(id);
  var recosShown = () => carnet.recosHidden !== true;
  function setRecosShown(on2) {
    if (on2) delete carnet.recosHidden;
    else carnet.recosHidden = true;
    save();
  }
  var isReco = (x) => recosShown() && RECOS.has(x?.id) && !isRecoOff(x.id);
  var RECO_LABEL = "\u2605 Reco";
  var recoBadge = (x) => isReco(x) ? `<span class="badge badge--reco">${RECO_LABEL}</span>` : "";
  function setRecoOff(id, off2) {
    const list2 = (carnet.recosOff || []).filter((x) => x !== id);
    carnet.recosOff = off2 ? [...list2, id] : list2;
    save();
  }
  var recoToggle = (x) => !recosShown() || !RECOS.has(x?.id) ? "" : isRecoOff(x.id) ? `<button class="badge reco-back" data-reco="on">\u2606 Reco</button>` : `<button class="badge badge--reco reco-x" data-reco="off" aria-label="Retirer cette reco">${RECO_LABEL} <span aria-hidden="true">\u2715</span></button>`;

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
      const day3 = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday);
      return { day: day3, min: Number(parts.hour) % 24 * 60 + Number(parts.minute) };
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
    const { day: day3, min } = nowInNewYork(date);
    const today4 = oh[day3] || [];
    if (today4.some(([a, b]) => min >= a && min < b)) return true;
    const yesterday = oh[(day3 + 6) % 7] || [];
    return yesterday.some(([, b]) => b > 1440 && min < b - 1440);
  }
  function closesAt(p, date) {
    const oh = p.openHours;
    if (!oh || typeof oh !== "object") return null;
    const { day: day3, min } = nowInNewYork(date);
    const slot = (oh[day3] || []).find(([a2, b2]) => min >= a2 && min < b2) || (oh[(day3 + 6) % 7] || []).filter(([, b2]) => b2 > 1440 && min < b2 - 1440).map(([a2, b2]) => [a2 - 1440, b2 - 1440])[0];
    if (!slot) return null;
    const [a, b] = slot;
    if (b - a >= 1440) return "24 h/24";
    const m = (b % 1440 + 1440) % 1440;
    if (m === 0) return "minuit";
    return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  }

  // js/zones.js
  var ZONES_PERIOD = "janv. 2025 \xE0 sept. 2026";
  var ZONES2 = [
    { "c": [40.86147, -73.89356], "n": 22, "where": "Belmont, Bronx (autour de Webster Avenue)", "rings": [[[40.86667, -73.89798], [40.86753, -73.89851], [40.86787, -73.89835], [40.86813, -73.89756], [40.86841, -73.89714], [40.86842, -73.89687], [40.86832, -73.89661], [40.86794, -73.8964], [40.86451, -73.89328], [40.86427, -73.89291], [40.8639, -73.89285], [40.86278, -73.89231], [40.86245, -73.89203], [40.8621, -73.89207], [40.85857, -73.89122], [40.85837, -73.89136], [40.8582, -73.89171], [40.85675, -73.8934], [40.85636, -73.89366], [40.85472, -73.89418], [40.85436, -73.89417], [40.85419, -73.89431], [40.85408, -73.89457], [40.85419, -73.89505], [40.85449, -73.89527], [40.85525, -73.89626], [40.8554, -73.89661], [40.85561, -73.89676], [40.85589, -73.89671], [40.85613, -73.89638], [40.85765, -73.89518], [40.85803, -73.89504], [40.86023, -73.89504], [40.86054, -73.89516], [40.86083, -73.8951], [40.86447, -73.89573], [40.86467, -73.89591], [40.86503, -73.89686], [40.86537, -73.897], [40.86608, -73.89759], [40.86631, -73.89792]]] },
    { "c": [40.6583, -73.91467], "n": 19, "where": "Brownsville, Brooklyn (autour de Newport Street)", "rings": [[[40.65862, -73.92042], [40.66052, -73.91775], [40.66084, -73.9175], [40.66098, -73.91709], [40.66162, -73.91605], [40.6619, -73.91578], [40.66195, -73.91532], [40.66177, -73.91501], [40.66143, -73.91494], [40.66054, -73.91441], [40.66028, -73.91412], [40.65992, -73.91407], [40.65836, -73.91332], [40.65828, -73.91305], [40.65841, -73.91217], [40.65856, -73.9118], [40.65849, -73.9114], [40.65813, -73.91111], [40.65645, -73.90915], [40.65625, -73.90876], [40.65588, -73.90867], [40.65519, -73.90936], [40.65484, -73.90952], [40.65469, -73.90984], [40.65476, -73.91024], [40.65504, -73.91053], [40.65596, -73.91212], [40.65602, -73.91235], [40.65523, -73.91535], [40.65504, -73.91573], [40.65504, -73.91605], [40.65552, -73.91705], [40.65562, -73.91754], [40.65592, -73.91777], [40.65623, -73.91762], [40.6564, -73.91719], [40.65722, -73.91605], [40.65899, -73.91632], [40.65937, -73.91782], [40.65837, -73.91938], [40.65809, -73.91963], [40.658, -73.91993], [40.65808, -73.9203], [40.65833, -73.92049]]] },
    { "c": [40.84684, -73.91455], "n": 13, "where": "University Heights (South)-Morris Heights, Bronx (autour de Davidson Avenue)", "rings": [[[40.84693, -73.91942], [40.84856, -73.91886], [40.84874, -73.91845], [40.84961, -73.91729], [40.84992, -73.91704], [40.85005, -73.91668], [40.8505, -73.91602], [40.85079, -73.91577], [40.85088, -73.91552], [40.85085, -73.91523], [40.85056, -73.91486], [40.84982, -73.91352], [40.84969, -73.91308], [40.84939, -73.91283], [40.84772, -73.91047], [40.84753, -73.91003], [40.84715, -73.90987], [40.84624, -73.90914], [40.84604, -73.90885], [40.84574, -73.90871], [40.84361, -73.90672], [40.84338, -73.90636], [40.84301, -73.90631], [40.8428, -73.90657], [40.84278, -73.90697], [40.84301, -73.90737], [40.84435, -73.91111], [40.84443, -73.91161], [40.8462, -73.9132], [40.84632, -73.91343], [40.84633, -73.91862], [40.84624, -73.91911], [40.84633, -73.91939], [40.84652, -73.91956], [40.84675, -73.91956]]] },
    { "c": [40.84573, -73.88575], "n": 12, "where": "Tremont, Bronx (autour de Mapes Avenue)", "rings": [[[40.84434, -73.88898], [40.84608, -73.88968], [40.84628, -73.88954], [40.84639, -73.88931], [40.84636, -73.88892], [40.84609, -73.88858], [40.84586, -73.88791], [40.84647, -73.88555], [40.84672, -73.88502], [40.8475, -73.88394], [40.84779, -73.8837], [40.84788, -73.8834], [40.84784, -73.88312], [40.84771, -73.88292], [40.84735, -73.88279], [40.84606, -73.88176], [40.84581, -73.88184], [40.84566, -73.88208], [40.84556, -73.88365], [40.8454, -73.88428], [40.84481, -73.88566], [40.84459, -73.88595], [40.84452, -73.88641], [40.84371, -73.88843], [40.84377, -73.88876], [40.84395, -73.88896]]] },
    { "c": [40.81804, -73.93991], "n": 12, "where": "Harlem (North), Manhattan (autour d'Adam Clayton Powell Jr. Boulevard)", "rings": [[[40.82077, -73.94413], [40.82111, -73.94449], [40.82149, -73.94434], [40.8216, -73.94402], [40.82153, -73.94356], [40.82164, -73.94316], [40.82162, -73.94272], [40.82205, -73.94232], [40.82185, -73.94186], [40.82158, -73.94203], [40.82138, -73.94193], [40.82134, -73.9413], [40.82118, -73.94101], [40.82064, -73.94085], [40.82038, -73.9403], [40.82004, -73.94053], [40.81979, -73.94044], [40.81941, -73.94012], [40.81862, -73.939], [40.81821, -73.93905], [40.81668, -73.93885], [40.81515, -73.93809], [40.8148, -73.93778], [40.81458, -73.9378], [40.8144, -73.938], [40.81433, -73.93826], [40.81437, -73.93854], [40.81461, -73.93887], [40.81578, -73.94177], [40.81617, -73.94182], [40.81644, -73.94149], [40.8177, -73.94058], [40.81787, -73.94058], [40.81925, -73.94234], [40.81942, -73.94273], [40.81969, -73.94292], [40.82016, -73.94354], [40.82033, -73.94393]]] },
    { "c": [40.81335, -73.92351], "n": 11, "where": "Mott Haven-Port Morris, Bronx (autour de Third Avenue)", "rings": [[[40.81167, -73.9265], [40.81312, -73.92548], [40.81357, -73.92579], [40.81388, -73.92575], [40.81405, -73.92549], [40.81408, -73.92506], [40.81423, -73.92468], [40.81575, -73.9236], [40.81537, -73.92247], [40.81419, -73.9214], [40.81386, -73.92199], [40.81359, -73.92197], [40.81289, -73.92033], [40.81054, -73.92206], [40.81098, -73.9231], [40.81118, -73.92301], [40.81147, -73.92318], [40.81217, -73.92424], [40.81238, -73.92476], [40.81237, -73.92499], [40.81164, -73.92644]]] },
    { "c": [40.82433, -73.9089], "n": 11, "where": "Morrisania, Bronx (autour d'East 165th Street)", "rings": [[[40.82401, -73.91471], [40.8242, -73.91509], [40.82445, -73.91521], [40.82472, -73.91509], [40.82486, -73.91474], [40.82477, -73.91428], [40.82477, -73.91286], [40.82485, -73.9124], [40.82474, -73.91198], [40.82461, -73.90969], [40.82467, -73.90925], [40.82459, -73.90888], [40.82463, -73.90576], [40.82473, -73.9052], [40.82485, -73.90496], [40.82523, -73.90475], [40.8264, -73.9043], [40.82647, -73.90404], [40.82668, -73.90391], [40.82635, -73.90248], [40.8261, -73.90257], [40.82594, -73.90248], [40.82583, -73.90176], [40.82554, -73.90148], [40.82519, -73.90162], [40.82496, -73.9023], [40.82473, -73.90249], [40.82288, -73.90321], [40.8234, -73.90557], [40.82179, -73.90835], [40.82181, -73.90865], [40.82204, -73.9092], [40.82205, -73.90966], [40.82227, -73.91001], [40.82347, -73.91378], [40.82352, -73.91422]]] },
    { "c": [40.8006, -73.9498], "n": 10, "where": "Harlem (South), Manhattan (autour de West 112th Street)", "rings": [[[40.80234, -73.95288], [40.8025, -73.9531], [40.80273, -73.95316], [40.80295, -73.95305], [40.80308, -73.95283], [40.80296, -73.95151], [40.80303, -73.95107], [40.80294, -73.95077], [40.80172, -73.94999], [40.80145, -73.94962], [40.80097, -73.94824], [40.80023, -73.94787], [40.79993, -73.94722], [40.79956, -73.94744], [40.79913, -73.94712], [40.79879, -73.94723], [40.79865, -73.94754], [40.79866, -73.94808], [40.79831, -73.9484], [40.79857, -73.94906], [40.7984, -73.94988], [40.79849, -73.95026], [40.79921, -73.95062], [40.7995, -73.95124], [40.79979, -73.95104], [40.79995, -73.95105]], [[40.8031, -73.9553], [40.80334, -73.95512], [40.80331, -73.95504], [40.80306, -73.95522]], [[40.80211, -73.95569], [40.80239, -73.95557], [40.80236, -73.95551]]] },
    { "c": [40.66965, -73.90633], "n": 10, "where": "Brownsville, Brooklyn (autour de Pitkin Avenue)", "rings": [[[40.66882, -73.90997], [40.66913, -73.91016], [40.66939, -73.91011], [40.66992, -73.90921], [40.67009, -73.90912], [40.67072, -73.90973], [40.67095, -73.91014], [40.67116, -73.91022], [40.67136, -73.91016], [40.67155, -73.90989], [40.67155, -73.90953], [40.67091, -73.90862], [40.6709, -73.90832], [40.67104, -73.90817], [40.67187, -73.90798], [40.67226, -73.90801], [40.67244, -73.90784], [40.67254, -73.90756], [40.67244, -73.90715], [40.67216, -73.9069], [40.66992, -73.90347], [40.66978, -73.90308], [40.66952, -73.90289], [40.66927, -73.90295], [40.6691, -73.90321], [40.66895, -73.90475], [40.66879, -73.90519], [40.66916, -73.90638], [40.66914, -73.90663], [40.66758, -73.90767], [40.66717, -73.90782], [40.66704, -73.90808], [40.66705, -73.90867], [40.6669, -73.9091], [40.66696, -73.90945], [40.66718, -73.90967], [40.66756, -73.90965]]] },
    { "c": [40.69827, -73.94417], "n": 10, "where": "Bedford-Stuyvesant (East), Brooklyn (autour de Marcus Garvey Boulevard)", "rings": [[[40.69927, -73.95319], [40.69962, -73.95019], [40.69707, -73.94968], [40.69693, -73.94955], [40.69691, -73.94933], [40.69813, -73.94646], [40.69837, -73.94614], [40.69845, -73.9457], [40.69992, -73.94195], [40.70023, -73.94147], [40.70154, -73.94023], [40.70156, -73.93976], [40.70126, -73.93945], [40.70097, -73.93952], [40.70074, -73.93987], [40.69847, -73.94197], [40.69816, -73.94211], [40.69794, -73.94246], [40.69719, -73.94317], [40.69688, -73.94332], [40.69665, -73.94373], [40.69612, -73.94369], [40.69583, -73.94614], [40.69515, -73.94769], [40.69522, -73.94809], [40.69549, -73.94838], [40.69593, -73.94922], [40.69574, -73.95059], [40.69589, -73.95076], [40.6959, -73.95105], [40.69582, -73.95123], [40.69566, -73.9513], [40.69553, -73.95245]]] },
    { "c": [40.86675, -73.9201], "n": 9, "where": "Inwood, Manhattan (autour de Broadway)", "rings": [[[40.86588, -73.92297], [40.86699, -73.92364], [40.86718, -73.9236], [40.86735, -73.92341], [40.86744, -73.9229], [40.86776, -73.92227], [40.86759, -73.92128], [40.86764, -73.92092], [40.86836, -73.91973], [40.86862, -73.9195], [40.86871, -73.9192], [40.8686, -73.91879], [40.8683, -73.91857], [40.86726, -73.91721], [40.86709, -73.91683], [40.86684, -73.91668], [40.86665, -73.91672], [40.86648, -73.91691], [40.86617, -73.91804], [40.86589, -73.91851], [40.86534, -73.91911], [40.86505, -73.91927], [40.86491, -73.91964], [40.86566, -73.92223], [40.86571, -73.92276]]] },
    { "c": [40.65213, -73.92808], "n": 8, "where": "East Flatbush-Rugby, Brooklyn (autour de Church Avenue)", "rings": [[[40.65243, -73.93088], [40.65273, -73.93103], [40.65297, -73.93097], [40.65322, -73.93062], [40.65379, -73.93015], [40.65412, -73.93001], [40.65427, -73.9296], [40.65287, -73.92582], [40.65281, -73.92536], [40.65267, -73.92516], [40.65245, -73.92508], [40.65223, -73.92516], [40.65203, -73.92545], [40.6515, -73.92587], [40.65116, -73.92599], [40.65101, -73.92623], [40.65098, -73.92654], [40.65112, -73.9269], [40.65134, -73.92852], [40.65127, -73.92878], [40.65103, -73.92884], [40.65041, -73.92826], [40.65022, -73.9282], [40.64993, -73.92835], [40.64981, -73.92872], [40.64986, -73.92899], [40.65011, -73.92931], [40.65071, -73.93075]]] },
    { "c": [40.80875, -73.92213], "n": 8, "where": "Mott Haven-Port Morris, Bronx (autour d'East 140th Street)", "rings": [[[40.80694, -73.92136], [40.80863, -73.92363], [40.80886, -73.92365], [40.80907, -73.9235], [40.80922, -73.92298], [40.81041, -73.92035], [40.81068, -73.91998], [40.81067, -73.91941], [40.81096, -73.91669], [40.8111, -73.91625], [40.81105, -73.91595], [40.81086, -73.91572], [40.81062, -73.91569], [40.81039, -73.91587], [40.81028, -73.91634], [40.80986, -73.91725], [40.80961, -73.91759], [40.80941, -73.9197], [40.80922, -73.92014], [40.80841, -73.92095], [40.80734, -73.92051], [40.807, -73.92025], [40.80673, -73.9203], [40.80656, -73.92056], [40.80653, -73.92087], [40.80664, -73.92114]]] },
    { "c": [40.81864, -73.86713], "n": 8, "where": "Soundview-Clason Point, Bronx (autour de Randall Avenue)", "rings": [[[40.81682, -73.86815], [40.81924, -73.8688], [40.8195, -73.86871], [40.81972, -73.86829], [40.82093, -73.86682], [40.82123, -73.86661], [40.82135, -73.86624], [40.82124, -73.86585], [40.82098, -73.86569], [40.82065, -73.86578], [40.81805, -73.86556], [40.81785, -73.8654], [40.81728, -73.86439], [40.81715, -73.86395], [40.81692, -73.86377], [40.816, -73.86403], [40.81565, -73.86398], [40.81543, -73.86413], [40.81532, -73.86439], [40.81533, -73.86465], [40.81553, -73.86504], [40.81627, -73.86805], [40.81648, -73.86819]]] },
    { "c": [40.67798, -73.92491], "n": 8, "where": "Bedford-Stuyvesant (East), Brooklyn (autour de Herkimer Street)", "rings": [[[40.67497, -73.92763], [40.67635, -73.9275], [40.67632, -73.92683], [40.67643, -73.92662], [40.67702, -73.92625], [40.67732, -73.92619], [40.67756, -73.92597], [40.6789, -73.92544], [40.67913, -73.92552], [40.68096, -73.92734], [40.68119, -73.92771], [40.6814, -73.92779], [40.68161, -73.92773], [40.68179, -73.92746], [40.68179, -73.92706], [40.68148, -73.92667], [40.68109, -73.92583], [40.68122, -73.92558], [40.68146, -73.92558], [40.68177, -73.92273], [40.67909, -73.92219], [40.67912, -73.9239], [40.67892, -73.92416], [40.67841, -73.92414], [40.67599, -73.92347], [40.67582, -73.92326], [40.67575, -73.92208], [40.67584, -73.92186], [40.67603, -73.92179], [40.67597, -73.9206], [40.67537, -73.92065], [40.67541, -73.92195], [40.67525, -73.9221], [40.67467, -73.92216], [40.67468, -73.92374], [40.67496, -73.92457], [40.67482, -73.92487]]] },
    { "c": [40.84081, -73.88204], "n": 8, "where": "West Farms, Bronx (autour de Boston Road)", "rings": [[[40.8416, -73.88642], [40.84244, -73.88575], [40.84255, -73.88527], [40.84224, -73.8848], [40.84168, -73.88355], [40.84112, -73.88174], [40.84119, -73.88154], [40.84177, -73.881], [40.84214, -73.8808], [40.84226, -73.88053], [40.84224, -73.88026], [40.84205, -73.87995], [40.84171, -73.87986], [40.8405, -73.87907], [40.84025, -73.87878], [40.83996, -73.87876], [40.83977, -73.87893], [40.83965, -73.8793], [40.83929, -73.87987], [40.83899, -73.88016], [40.83894, -73.88062], [40.83923, -73.88104], [40.8397, -73.882], [40.83979, -73.88239], [40.83999, -73.88267], [40.84114, -73.88569], [40.84124, -73.88619], [40.84141, -73.88638]]] },
    { "c": [40.83647, -73.91018], "n": 7, "where": "Mount Eden-Claremont (West), Bronx (autour de Webster Avenue)", "rings": [[[40.83472, -73.91383], [40.83625, -73.9119], [40.83669, -73.91153], [40.83794, -73.91079], [40.83831, -73.91071], [40.83846, -73.9105], [40.83851, -73.91025], [40.83833, -73.90979], [40.83795, -73.90968], [40.83732, -73.90916], [40.83701, -73.90906], [40.83553, -73.90791], [40.83531, -73.9076], [40.8351, -73.90752], [40.8348, -73.90768], [40.83469, -73.90809], [40.83478, -73.90839], [40.83514, -73.90877], [40.83519, -73.90906], [40.8343, -73.91285], [40.8341, -73.91337], [40.83419, -73.91372], [40.83443, -73.9139]]] },
    { "c": [40.67109, -73.87304], "n": 7, "where": "East New York-City Line, Brooklyn (autour de Chestnut Street)", "rings": [[[40.67229, -73.87442], [40.67241, -73.87389], [40.67277, -73.87375], [40.67351, -73.87392], [40.67379, -73.8741], [40.67409, -73.87402], [40.67486, -73.87234], [40.67512, -73.87205], [40.67518, -73.8717], [40.6751, -73.87143], [40.6749, -73.87125], [40.67452, -73.87128], [40.67323, -73.87097], [40.67291, -73.87076], [40.6717, -73.86903], [40.6715, -73.869], [40.6713, -73.86911], [40.67115, -73.86959], [40.67123, -73.86986], [40.67149, -73.8701], [40.67185, -73.87072], [40.67188, -73.87097], [40.67169, -73.87117], [40.67122, -73.87107], [40.67103, -73.87236], [40.6709, -73.87255], [40.66989, -73.87235], [40.66975, -73.87222], [40.66971, -73.87203], [40.66989, -73.87074], [40.66811, -73.8703], [40.66697, -73.87187], [40.66946, -73.87373]]] },
    { "c": [40.82922, -73.8738], "n": 7, "where": "Soundview-Bruckner-Bronx River, Bronx (autour de Westchester Avenue)", "rings": [[[40.83001, -73.87596], [40.83025, -73.87626], [40.83055, -73.8763], [40.83079, -73.87605], [40.83083, -73.87564], [40.8306, -73.87523], [40.83016, -73.87393], [40.83008, -73.87343], [40.8298, -73.87314], [40.82931, -73.87212], [40.82912, -73.87201], [40.8289, -73.87203], [40.8287, -73.87227], [40.82865, -73.87263], [40.82912, -73.87369], [40.82912, -73.87395], [40.82806, -73.87465], [40.82766, -73.87476], [40.8275, -73.87505], [40.82751, -73.8754], [40.82782, -73.87572], [40.8291, -73.8755], [40.8295, -73.87561]]] },
    { "c": [40.85287, -73.88454], "n": 7, "where": "Belmont, Bronx (autour de Crotona Avenue)", "rings": [[[40.85462, -73.88546], [40.85492, -73.88558], [40.85515, -73.88552], [40.85532, -73.88526], [40.85535, -73.88494], [40.85523, -73.88467], [40.85492, -73.88448], [40.85449, -73.884], [40.85429, -73.88363], [40.85405, -73.88352], [40.85371, -73.88367], [40.85314, -73.88373], [40.85272, -73.88362], [40.85174, -73.88289], [40.85169, -73.88268], [40.85179, -73.88218], [40.85164, -73.88182], [40.85134, -73.88171], [40.85107, -73.88191], [40.85098, -73.88243], [40.85056, -73.88364], [40.85032, -73.88405], [40.85033, -73.88436], [40.85046, -73.88462], [40.85269, -73.8853], [40.85301, -73.88553], [40.85338, -73.88543]]] },
    { "c": [40.83236, -73.89725], "n": 7, "where": "Morrisania, Bronx (autour de Prospect Avenue)", "rings": [[[40.83353, -73.90052], [40.83376, -73.9003], [40.83382, -73.8999], [40.83362, -73.89947], [40.83291, -73.89672], [40.83396, -73.8949], [40.83429, -73.89452], [40.83426, -73.89402], [40.83395, -73.89378], [40.83367, -73.89389], [40.83347, -73.89425], [40.83155, -73.89623], [40.83112, -73.89651], [40.83011, -73.89687], [40.82975, -73.89688], [40.82957, -73.89707], [40.8295, -73.89733], [40.82957, -73.89767], [40.82978, -73.89788], [40.83016, -73.89784], [40.8315, -73.89812], [40.8318, -73.89831], [40.83297, -73.89997], [40.83314, -73.90039], [40.83334, -73.90053]]] },
    { "c": [40.67927, -73.91159], "n": 7, "where": "Ocean Hill, Brooklyn (autour de Fulton Street)", "rings": [[[40.67741, -73.91182], [40.67814, -73.91393], [40.6785, -73.91408], [40.6788, -73.91377], [40.6788, -73.91301], [40.67887, -73.91271], [40.67899, -73.91258], [40.68044, -73.913], [40.68082, -73.91323], [40.68114, -73.91304], [40.68123, -73.9126], [40.68109, -73.91229], [40.68076, -73.91211], [40.67961, -73.91094], [40.67938, -73.91056], [40.67917, -73.91048], [40.67888, -73.91053], [40.67846, -73.91037], [40.67813, -73.91062], [40.67739, -73.91079], [40.67715, -73.91117], [40.67719, -73.91152]]] },
    { "c": [40.68391, -73.87507], "n": 6, "where": "Cypress Hills, Brooklyn (autour de Ridgewood Avenue)", "rings": [[[40.68174, -73.87825], [40.68631, -73.87411], [40.68634, -73.87369], [40.68615, -73.87331], [40.68546, -73.87076], [40.68544, -73.8703], [40.68526, -73.87003], [40.68487, -73.87003], [40.68466, -73.87044], [40.68504, -73.87241], [40.68499, -73.87267], [40.68406, -73.87377], [40.68376, -73.87396], [40.68359, -73.87436], [40.68239, -73.87603], [40.6821, -73.87625], [40.68194, -73.87665], [40.68122, -73.87754], [40.68121, -73.87795], [40.68143, -73.87824]]] },
    { "c": [40.88353, -73.83253], "n": 6, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Bivona Street)", "rings": [[[40.88379, -73.83392], [40.88406, -73.83413], [40.8843, -73.83413], [40.88459, -73.83381], [40.88556, -73.83314], [40.88589, -73.83305], [40.88608, -73.83274], [40.88606, -73.83234], [40.88582, -73.83207], [40.88549, -73.83206], [40.88274, -73.8309], [40.88246, -73.83061], [40.88188, -73.82926], [40.88163, -73.82911], [40.88137, -73.8292], [40.88122, -73.82948], [40.88122, -73.82984], [40.88147, -73.83021], [40.88263, -73.83307], [40.88273, -73.83355], [40.88295, -73.83376], [40.88327, -73.83375]]] },
    { "c": [40.78771, -73.93987], "n": 6, "where": "East Harlem (South), Manhattan (autour d'East 102nd Street)", "rings": [[[40.78592, -73.94858], [40.78857, -73.94667], [40.789, -73.94674], [40.78994, -73.94742], [40.79022, -73.94733], [40.79039, -73.947], [40.79034, -73.94663], [40.78995, -73.94595], [40.78994, -73.94572], [40.79007, -73.94555], [40.78967, -73.94459], [40.78941, -73.94458], [40.78927, -73.9444], [40.78927, -73.94415], [40.7894, -73.94397], [40.78926, -73.94364], [40.78906, -73.94375], [40.7889, -73.94366], [40.78767, -73.94158], [40.78775, -73.94123], [40.78882, -73.94045], [40.78788, -73.93822], [40.78733, -73.93856], [40.78737, -73.93911], [40.78688, -73.93954], [40.78659, -73.9395], [40.78631, -73.93919], [40.7861, -73.93913], [40.78586, -73.93924], [40.78571, -73.93955], [40.78576, -73.93992], [40.78599, -73.94023], [40.78624, -73.94106], [40.78647, -73.94137], [40.78715, -73.94298], [40.78722, -73.94339], [40.78744, -73.94368], [40.78777, -73.94454], [40.78765, -73.94481], [40.78511, -73.94666]]] },
    { "c": [40.66639, -73.90456], "n": 6, "where": "Brownsville, Brooklyn (autour de Dumont Avenue)", "rings": [[[40.66763, -73.90615], [40.668, -73.90369], [40.66515, -73.90298], [40.66508, -73.90343], [40.66496, -73.90359], [40.66435, -73.90348], [40.66417, -73.90325], [40.66423, -73.90272], [40.66356, -73.90255], [40.6632, -73.90502], [40.66397, -73.90521], [40.66415, -73.90494], [40.66462, -73.90502], [40.66477, -73.90517], [40.66479, -73.90542]]] },
    { "c": [40.84911, -73.90296], "n": 6, "where": "Mount Hope, Bronx (autour d'Anthony Avenue)", "rings": [[[40.84772, -73.90494], [40.84805, -73.90532], [40.84827, -73.90532], [40.84844, -73.90519], [40.84861, -73.90478], [40.84997, -73.90283], [40.85029, -73.90254], [40.85036, -73.9022], [40.85025, -73.90187], [40.84997, -73.90171], [40.84962, -73.90185], [40.84839, -73.90185], [40.8482, -73.90202], [40.84808, -73.90237], [40.8476, -73.90307], [40.84705, -73.90336], [40.84693, -73.90373], [40.84702, -73.90444], [40.84717, -73.90465]]] },
    { "c": [40.57419, -73.99564], "n": 6, "where": "Coney Island-Sea Gate, Brooklyn (autour de Railroad Avenue)", "rings": [[[40.57356, -73.99746], [40.57394, -73.9978], [40.57431, -73.9976], [40.57439, -73.99731], [40.57435, -73.99663], [40.57449, -73.99619], [40.57567, -73.99438], [40.576, -73.99403], [40.57604, -73.99368], [40.57589, -73.99337], [40.57559, -73.99326], [40.57527, -73.99345], [40.57408, -73.99363], [40.57385, -73.99414], [40.57274, -73.99591], [40.57246, -73.99617], [40.57238, -73.99654], [40.57252, -73.99691]]] },
    { "c": [40.69484, -73.97502], "n": 5, "where": "Fort Greene, Brooklyn (autour de North Oxford Walk)", "rings": [[[40.69419, -73.97785], [40.69428, -73.97673], [40.69436, -73.97655], [40.69453, -73.9765], [40.69515, -73.97674], [40.69539, -73.9767], [40.6957, -73.97625], [40.69596, -73.97624], [40.69601, -73.97585], [40.69666, -73.97519], [40.6967, -73.97491], [40.69663, -73.97465], [40.69646, -73.97446], [40.69595, -73.97425], [40.69586, -73.97362], [40.69363, -73.97317], [40.69336, -73.97335], [40.69353, -73.97772]]] },
    { "c": [40.67487, -73.9385], "n": 5, "where": "Crown Heights (North), Brooklyn (autour de Saint Marks Avenue)", "rings": [[[40.67425, -73.94011], [40.67431, -73.94051], [40.67448, -73.94077], [40.67475, -73.94082], [40.67499, -73.94064], [40.67561, -73.938], [40.6758, -73.93762], [40.67573, -73.93713], [40.67527, -73.93677], [40.67523, -73.93624], [40.67436, -73.93632], [40.67444, -73.93801], [40.67417, -73.93837], [40.67387, -73.93857], [40.67376, -73.93893], [40.67381, -73.9392], [40.67401, -73.93948]]] },
    { "c": [40.67137, -73.91425], "n": 5, "where": "Ocean Hill, Brooklyn (autour de Park Place)", "rings": [[[40.67032, -73.91623], [40.67209, -73.91484], [40.67302, -73.9145], [40.6732, -73.91416], [40.67314, -73.91376], [40.67292, -73.91354], [40.67259, -73.91355], [40.67152, -73.9132], [40.67121, -73.91298], [40.67091, -73.91305], [40.67006, -73.91515], [40.66977, -73.91563], [40.66982, -73.91599], [40.67005, -73.91624]]] },
    { "c": [40.65594, -73.8879], "n": 5, "where": "East New York-New Lots, Brooklyn (autour de Pennsylvania Avenue)", "rings": [[[40.65735, -73.89017], [40.6576, -73.89049], [40.6579, -73.89053], [40.65814, -73.89028], [40.65818, -73.88987], [40.65647, -73.88718], [40.65627, -73.88669], [40.65605, -73.88658], [40.65575, -73.88666], [40.65467, -73.88655], [40.65433, -73.88639], [40.654, -73.88659], [40.65392, -73.88686], [40.65395, -73.88713], [40.65426, -73.88751], [40.65458, -73.88824], [40.65496, -73.88839], [40.65583, -73.88904], [40.65605, -73.88934], [40.65636, -73.88943]]] },
    { "c": [40.84008, -73.89827], "n": 5, "where": "Claremont Village-Claremont (East), Bronx (autour de Crotona Park West)", "rings": [[[40.84069, -73.89988], [40.84088, -73.89878], [40.84107, -73.89842], [40.84104, -73.89803], [40.84073, -73.89768], [40.83982, -73.89609], [40.83966, -73.89563], [40.83944, -73.89548], [40.83918, -73.89553], [40.839, -73.89579], [40.83897, -73.89611], [40.83917, -73.89653], [40.83962, -73.8984], [40.83963, -73.89881], [40.83991, -73.89941], [40.83997, -73.89988], [40.84018, -73.90014], [40.84048, -73.90014]]] },
    { "c": [40.73901, -73.86288], "n": 5, "where": "Corona, Queens (autour de 97th Place)", "rings": [[[40.7372, -73.86498], [40.7388, -73.86387], [40.73921, -73.86373], [40.73941, -73.86333], [40.74059, -73.86189], [40.74093, -73.86164], [40.74102, -73.86131], [40.74094, -73.86097], [40.74073, -73.86079], [40.74046, -73.86081], [40.74019, -73.86113], [40.73744, -73.86304], [40.73705, -73.86319], [40.73692, -73.86345], [40.73686, -73.86397], [40.73666, -73.86429], [40.73665, -73.86464], [40.73678, -73.8649], [40.73697, -73.86501]]] },
    { "c": [40.81374, -73.91659], "n": 5, "where": "Mott Haven-Port Morris, Bronx (autour d'East 147th Street)", "rings": [[[40.81388, -73.91789], [40.81418, -73.91603], [40.81454, -73.91575], [40.81468, -73.91545], [40.81462, -73.91505], [40.81436, -73.91482], [40.81379, -73.91504], [40.81345, -73.91536], [40.81311, -73.91543], [40.8129, -73.91579], [40.81304, -73.91639], [40.81315, -73.91735], [40.81311, -73.91774], [40.81319, -73.91801], [40.81343, -73.9182], [40.8137, -73.91815]]] },
    { "c": [40.79444, -73.94854], "n": 5, "where": "East Harlem (South), Manhattan (autour de Madison Avenue)", "rings": [[[40.79274, -73.95074], [40.79416, -73.94958], [40.7948, -73.94926], [40.79501, -73.94897], [40.79573, -73.94844], [40.7964, -73.94809], [40.79657, -73.94775], [40.7965, -73.94735], [40.79628, -73.94714], [40.79582, -73.9471], [40.79549, -73.94635], [40.79503, -73.94668], [40.79537, -73.94762], [40.79528, -73.94781], [40.79489, -73.9481], [40.79462, -73.94805], [40.79426, -73.94722], [40.79363, -73.94768], [40.79396, -73.94848], [40.79392, -73.94878], [40.79275, -73.94966], [40.79242, -73.94976], [40.79224, -73.95007], [40.79225, -73.95044], [40.79246, -73.95072]]] },
    { "c": [40.83344, -73.86215], "n": 5, "where": "Soundview-Bruckner-Bronx River, Bronx (autour de White Plains Road)", "rings": [[[40.83277, -73.86457], [40.83457, -73.86203], [40.83489, -73.86177], [40.83497, -73.86138], [40.83482, -73.86102], [40.83397, -73.86082], [40.83363, -73.86059], [40.83326, -73.86079], [40.83316, -73.86132], [40.83267, -73.86266], [40.83246, -73.86296], [40.83241, -73.86345], [40.83215, -73.86406], [40.83222, -73.86442], [40.83248, -73.86464]]] },
    { "c": [40.85395, -73.89096], "n": 5, "where": "Belmont, Bronx (autour de Bathgate Avenue)", "rings": [[[40.85317, -73.89192], [40.85473, -73.89267], [40.85502, -73.8926], [40.85519, -73.8923], [40.85516, -73.89191], [40.85489, -73.89157], [40.85306, -73.88779], [40.85294, -73.88732], [40.8527, -73.88713], [40.85243, -73.88718], [40.85222, -73.88754], [40.85225, -73.88799], [40.85214, -73.88875], [40.852, -73.88916], [40.85204, -73.88946], [40.8523, -73.8898], [40.85301, -73.89139]]] },
    { "c": [40.88694, -73.85707], "n": 5, "where": "Williamsbridge-Olinville, Bronx", "rings": [[[40.88624, -73.86018], [40.88764, -73.85778], [40.88793, -73.85749], [40.88803, -73.85703], [40.88868, -73.85553], [40.88893, -73.85518], [40.88894, -73.85482], [40.88851, -73.85377], [40.88846, -73.85333], [40.88824, -73.85304], [40.88797, -73.85303], [40.88776, -73.85324], [40.88765, -73.85368], [40.88575, -73.8576], [40.88547, -73.85798], [40.88561, -73.8601], [40.88579, -73.8603], [40.88603, -73.86033]]] },
    { "c": [40.81685, -73.88824], "n": 5, "where": "Hunts Point, Bronx (autour de Lafayette Avenue)", "rings": [[[40.81838, -73.88962], [40.81863, -73.88898], [40.81879, -73.8889], [40.81902, -73.88902], [40.81908, -73.8887], [40.81859, -73.88865], [40.81835, -73.88842], [40.81805, -73.88837], [40.81761, -73.8881], [40.81727, -73.88774], [40.81624, -73.88596], [40.81607, -73.88549], [40.8158, -73.88534], [40.81551, -73.88549], [40.8154, -73.88572], [40.8154, -73.88613], [40.81517, -73.88712], [40.81498, -73.88754], [40.81509, -73.88802], [40.81542, -73.88824], [40.81643, -73.88951], [40.81789, -73.88935]]] },
    { "c": [40.87465, -73.85046], "n": 5, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Boston Road)", "rings": [[[40.87385, -73.85366], [40.87524, -73.85165], [40.87553, -73.85143], [40.87608, -73.85044], [40.87606, -73.85009], [40.87585, -73.84975], [40.87545, -73.84862], [40.87539, -73.84817], [40.87514, -73.8479], [40.87487, -73.84792], [40.87467, -73.84817], [40.87462, -73.84866], [40.87345, -73.85266], [40.87323, -73.8531], [40.87329, -73.8535], [40.87355, -73.85373]]] },
    { "c": [40.82372, -73.89162], "n": 5, "where": "Longwood, Bronx (autour de Westchester Avenue)", "rings": [[[40.82481, -73.89384], [40.82497, -73.89425], [40.82523, -73.89441], [40.82552, -73.89429], [40.82566, -73.89392], [40.82494, -73.89155], [40.8245, -73.89137], [40.82251, -73.89014], [40.82223, -73.88983], [40.822, -73.88981], [40.82179, -73.88996], [40.82168, -73.89027], [40.82174, -73.89129], [40.82165, -73.89172], [40.82177, -73.89211], [40.82202, -73.89226], [40.82234, -73.89217], [40.8236, -73.89227], [40.82384, -73.89243]]] },
    { "c": [40.83989, -73.91635], "n": 5, "where": "Mount Eden-Claremont (West), Bronx (autour de Grand Concourse)", "rings": [[[40.84124, -73.91817], [40.84157, -73.91831], [40.84184, -73.91819], [40.84198, -73.91782], [40.84189, -73.91744], [40.84159, -73.91719], [40.83917, -73.9138], [40.83897, -73.91335], [40.83864, -73.91325], [40.83816, -73.9136], [40.83802, -73.91402], [40.83814, -73.91448], [40.83813, -73.91538], [40.83823, -73.91568], [40.83853, -73.91593], [40.83978, -73.91766], [40.84001, -73.91813], [40.84022, -73.91821], [40.84051, -73.91812]]] },
    { "c": [40.82314, -73.92553], "n": 5, "where": "Concourse-Concourse Village, Bronx (autour de Walton Avenue)", "rings": [[[40.82384, -73.92693], [40.82421, -73.92736], [40.82451, -73.92729], [40.82469, -73.92695], [40.82463, -73.92654], [40.8243, -73.92626], [40.82407, -73.92578], [40.82377, -73.92557], [40.82251, -73.92399], [40.82231, -73.92358], [40.82207, -73.92347], [40.82181, -73.92358], [40.82166, -73.92406], [40.82185, -73.92453], [40.82197, -73.9253], [40.82236, -73.92555]]] },
    { "c": [40.85424, -73.91149], "n": 5, "where": "University Heights (South)-Morris Heights, Bronx (autour de Grand Avenue)", "rings": [[[40.85313, -73.91163], [40.85506, -73.91323], [40.85532, -73.91328], [40.85554, -73.91313], [40.85565, -73.91282], [40.85523, -73.91145], [40.85513, -73.91085], [40.85342, -73.91002], [40.8531, -73.90969], [40.85249, -73.90841], [40.85224, -73.90829], [40.85197, -73.90841], [40.85184, -73.90867], [40.85185, -73.90898], [40.85208, -73.90938], [40.85259, -73.91084], [40.8527, -73.9114]]] },
    { "c": [40.6783, -73.88616], "n": 4, "where": "Cypress Hills, Brooklyn (autour de Cleveland Street)", "rings": [[[40.67886, -73.8872], [40.67927, -73.8874], [40.67959, -73.88713], [40.67966, -73.88664], [40.67998, -73.88564], [40.68018, -73.88532], [40.68025, -73.88478], [40.68048, -73.88438], [40.68046, -73.88402], [40.68029, -73.88376], [40.67989, -73.88376], [40.67965, -73.88411], [40.67758, -73.88586], [40.67726, -73.88599], [40.67711, -73.88623], [40.6771, -73.88664], [40.67732, -73.88693], [40.67774, -73.88693]]] },
    { "c": [40.71287, -73.98201], "n": 4, "where": "Lower East Side, Manhattan (autour de Madison Street)", "rings": [[[40.71314, -73.98376], [40.7133, -73.98298], [40.71394, -73.98298], [40.71404, -73.982], [40.71358, -73.98184], [40.71343, -73.98137], [40.71346, -73.98096], [40.71304, -73.98029], [40.71269, -73.98032], [40.71234, -73.98082], [40.71158, -73.98074], [40.71139, -73.98352]]] },
    { "c": [40.88699, -73.84741], "n": 4, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Laconia Avenue)", "rings": [[[40.88604, -73.84866], [40.88683, -73.84815], [40.88716, -73.84783], [40.88757, -73.84768], [40.88776, -73.84729], [40.88857, -73.84647], [40.88864, -73.84613], [40.88855, -73.84583], [40.88832, -73.84565], [40.88805, -73.8457], [40.88781, -73.84606], [40.88672, -73.84709], [40.88562, -73.84785], [40.88556, -73.84825], [40.88574, -73.84859]]] },
    { "c": [40.82892, -73.93795], "n": 4, "where": "Harlem (North), Manhattan (autour de West 155th Street)", "rings": [[[40.82851, -73.93835], [40.82926, -73.93931], [40.82948, -73.93931], [40.82965, -73.93918], [40.82977, -73.93891], [40.82973, -73.93845], [40.82986, -73.9379], [40.82968, -73.93751], [40.82934, -73.93741], [40.82904, -73.93706], [40.82879, -73.937], [40.82822, -73.9374], [40.8281, -73.93784], [40.82822, -73.93816]]] },
    { "c": [40.66229, -73.91078], "n": 4, "where": "Brownsville, Brooklyn (autour de Livonia Avenue)", "rings": [[[40.6629, -73.91147], [40.6632, -73.91147], [40.66343, -73.91118], [40.66343, -73.91077], [40.66324, -73.9105], [40.6619, -73.91025], [40.66155, -73.91005], [40.66132, -73.91011], [40.66116, -73.91034], [40.66114, -73.91074], [40.66133, -73.91105], [40.66267, -73.9113]]] },
    { "c": [40.68331, -73.90957], "n": 4, "where": "Bushwick (East), Brooklyn", "rings": [[[40.68421, -73.91164], [40.68443, -73.91202], [40.68471, -73.91211], [40.68498, -73.91191], [40.68506, -73.91152], [40.68497, -73.91124], [40.68466, -73.91089], [40.68455, -73.91049], [40.68429, -73.91023], [40.6834, -73.90867], [40.68323, -73.9082], [40.68292, -73.90805], [40.6826, -73.9082], [40.68184, -73.90817], [40.68162, -73.90832], [40.68151, -73.9087], [40.68163, -73.90907], [40.68197, -73.90928]]] },
    { "c": [40.68955, -73.94594], "n": 4, "where": "Bedford-Stuyvesant (West), Brooklyn (autour de Lexington Avenue)", "rings": [[[40.69077, -73.94727], [40.69107, -73.94744], [40.69134, -73.94739], [40.69152, -73.94708], [40.69151, -73.94671], [40.69113, -73.94633], [40.69027, -73.94519], [40.69013, -73.94483], [40.68995, -73.94469], [40.68968, -73.94471], [40.68943, -73.94502], [40.68835, -73.94576], [40.68802, -73.94586], [40.68782, -73.94618], [40.68786, -73.94659], [40.6881, -73.94684], [40.68848, -73.9468]]] },
    { "c": [40.81709, -73.90501], "n": 4, "where": "Melrose, Bronx (autour d'Union Avenue)", "rings": [[[40.81612, -73.90793], [40.81627, -73.90787], [40.81702, -73.90661], [40.81717, -73.90649], [40.81735, -73.90657], [40.8183, -73.90791], [40.81849, -73.90794], [40.8187, -73.90783], [40.81885, -73.90735], [40.81865, -73.90689], [40.81802, -73.90393], [40.81555, -73.90274], [40.81531, -73.9029], [40.8152, -73.90326], [40.81527, -73.90357], [40.81569, -73.90414], [40.81564, -73.90441], [40.81543, -73.90453], [40.81555, -73.90515], [40.81613, -73.90504], [40.81637, -73.90551], [40.81615, -73.90605], [40.81572, -73.90597]]] },
    { "c": [40.85351, -73.90426], "n": 4, "where": "Mount Hope, Bronx (autour de Creston Avenue)", "rings": [[[40.85348, -73.90482], [40.85394, -73.9053], [40.85425, -73.90526], [40.85444, -73.90495], [40.85442, -73.90455], [40.85426, -73.90432], [40.8538, -73.90411], [40.85355, -73.90376], [40.85322, -73.90277], [40.85301, -73.90265], [40.85277, -73.90271], [40.8526, -73.90294], [40.85256, -73.90328], [40.85294, -73.90406], [40.85301, -73.9045], [40.85317, -73.90473]]] },
    { "c": [40.82871, -73.90072], "n": 4, "where": "Morrisania, Bronx (autour d'Union Avenue)", "rings": [[[40.82918, -73.90227], [40.82937, -73.90261], [40.82958, -73.90273], [40.82983, -73.90267], [40.83001, -73.9024], [40.83002, -73.90205], [40.82982, -73.90166], [40.82966, -73.90072], [40.8293, -73.90039], [40.82824, -73.899], [40.82804, -73.89858], [40.82782, -73.89847], [40.82759, -73.89853], [40.82739, -73.89896], [40.82748, -73.89943], [40.82741, -73.90036], [40.82746, -73.90063]]] },
    { "c": [40.84664, -73.92239], "n": 4, "where": "University Heights (South)-Morris Heights, Bronx", "rings": [[[40.8461, -73.92384], [40.84752, -73.92312], [40.84754, -73.92287], [40.84794, -73.92211], [40.84795, -73.92185], [40.84784, -73.92159], [40.84762, -73.92144], [40.84719, -73.92144], [40.84692, -73.92084], [40.84636, -73.9216], [40.84571, -73.92154], [40.84546, -73.92169], [40.84534, -73.92196], [40.84536, -73.92227]]] },
    { "c": [40.60214, -73.75251], "n": 4, "where": "Far Rockaway-Bayswater, Queens (autour de Cornaga Avenue)", "rings": [[[40.60237, -73.75336], [40.60326, -73.75434], [40.60357, -73.75433], [40.60379, -73.75404], [40.60379, -73.75363], [40.6015, -73.75109], [40.60128, -73.75068], [40.60102, -73.75059], [40.60079, -73.75071], [40.60042, -73.7515], [40.6001, -73.75185], [40.60006, -73.75215], [40.60015, -73.75243], [40.60035, -73.7526], [40.60066, -73.7526], [40.60191, -73.75306]]] },
    { "c": [40.87118, -73.86731], "n": 4, "where": "Williamsbridge-Olinville, Bronx", "rings": [[[40.87061, -73.86878], [40.87266, -73.86743], [40.87273, -73.86702], [40.87257, -73.86662], [40.87254, -73.86598], [40.87239, -73.8657], [40.87204, -73.86563], [40.87174, -73.86592], [40.87034, -73.86667], [40.87001, -73.86671], [40.86983, -73.86691], [40.86978, -73.86737], [40.87003, -73.86778], [40.87027, -73.86859]]] },
    { "c": [40.6984, -73.8065], "n": 4, "where": "Jamaica, Queens (autour de Sutphin Boulevard)", "rings": [[[40.69751, -73.8064], [40.69861, -73.80722], [40.69891, -73.80718], [40.6991, -73.80687], [40.69908, -73.80647], [40.69894, -73.80626], [40.69856, -73.80597], [40.69825, -73.8059], [40.698, -73.80561], [40.69761, -73.80566], [40.69744, -73.806]]] },
    { "c": [40.6307, -73.88552], "n": 4, "where": "Canarsie, Brooklyn", "rings": [[[40.6315, -73.88766], [40.63167, -73.88801], [40.63191, -73.88815], [40.63217, -73.88807], [40.63234, -73.88779], [40.63228, -73.88722], [40.63236, -73.88496], [40.63246, -73.88453], [40.63235, -73.88415], [40.63205, -73.88399], [40.63172, -73.88413], [40.62963, -73.88426], [40.62929, -73.88417], [40.62904, -73.88432], [40.62892, -73.88469], [40.62903, -73.88507], [40.62937, -73.88529], [40.63039, -73.88642], [40.63056, -73.88676], [40.63085, -73.88693]]] },
    { "c": [40.57702, -74.00165], "n": 3, "where": "Coney Island-Sea Gate, Brooklyn (autour de Neptune Avenue)", "rings": [[[40.57732, -74.0029], [40.57745, -74.00105], [40.57759, -74.00053], [40.57745, -74.00016], [40.57716, -74.00004], [40.57694, -74.00015], [40.5768, -74.00042], [40.57683, -74.00093], [40.57668, -74.00224], [40.57655, -74.00259], [40.57657, -74.00289], [40.57679, -74.00318], [40.5771, -74.00319]]] },
    { "c": [40.66016, -73.89252], "n": 3, "where": "East New York-New Lots, Brooklyn", "rings": [[[40.66051, -73.89432], [40.661, -73.89296], [40.66125, -73.89262], [40.66127, -73.89222], [40.66006, -73.8904], [40.6599, -73.88996], [40.65972, -73.88982], [40.65949, -73.88982], [40.65927, -73.89004], [40.65921, -73.89037], [40.65937, -73.89083], [40.65982, -73.89366], [40.65981, -73.89415], [40.65997, -73.89444], [40.66026, -73.89451]]] },
    { "c": [40.81052, -73.93697], "n": 3, "where": "East Harlem (North), Manhattan (autour de Madison Avenue)", "rings": [[[40.81021, -73.93794], [40.811, -73.93729], [40.81142, -73.93709], [40.81153, -73.93673], [40.81144, -73.93638], [40.81116, -73.93619], [40.81083, -73.93628], [40.81017, -73.93622], [40.80984, -73.93608], [40.80959, -73.9362], [40.80947, -73.93645], [40.80945, -73.93672], [40.80975, -73.93723], [40.80987, -73.93775]]] },
    { "c": [40.6623, -73.92713], "n": 3, "where": "East Flatbush-Remsen Village, Brooklyn (autour de Rutland Road)", "rings": [[[40.66218, -73.92774], [40.66275, -73.92746], [40.66291, -73.92717], [40.66287, -73.92676], [40.66263, -73.92651], [40.66241, -73.92651], [40.66196, -73.92674], [40.66176, -73.92706], [40.66177, -73.92741], [40.66193, -73.92766]]] },
    { "c": [40.66608, -73.899], "n": 3, "where": "East New York (North), Brooklyn (autour de Hinsdale Street)", "rings": [[[40.66558, -73.89821], [40.66586, -73.90035], [40.666, -73.90062], [40.66624, -73.90073], [40.66647, -73.90065], [40.66664, -73.90035], [40.66662, -73.89986], [40.66678, -73.89927], [40.66624, -73.89791], [40.66616, -73.89741], [40.66581, -73.89717], [40.66553, -73.89733], [40.66542, -73.89771]]] },
    { "c": [40.83494, -73.86998], "n": 3, "where": "Soundview-Bruckner-Bronx River, Bronx", "rings": [[[40.83478, -73.87085], [40.83486, -73.87129], [40.83509, -73.87154], [40.8354, -73.8715], [40.83559, -73.87119], [40.83548, -73.86943], [40.83555, -73.86892], [40.83544, -73.86865], [40.83526, -73.86851], [40.83503, -73.86851], [40.83484, -73.86868], [40.83472, -73.8692], [40.83438, -73.86979], [40.83441, -73.87018]]] },
    { "c": [40.69582, -73.91869], "n": 3, "where": "Bushwick (East), Brooklyn (autour de Grove Street)", "rings": [[[40.69545, -73.9192], [40.69555, -73.91955], [40.6957, -73.91976], [40.69593, -73.91982], [40.69615, -73.91971], [40.69652, -73.91877], [40.6968, -73.9184], [40.69683, -73.91813], [40.69675, -73.91786], [40.69654, -73.91768], [40.6962, -73.9177], [40.69543, -73.91748], [40.69512, -73.91727], [40.6948, -73.91737], [40.69465, -73.91768], [40.69469, -73.91803], [40.69498, -73.91836]]] },
    { "c": [40.65369, -73.96279], "n": 3, "where": "Flatbush, Brooklyn (autour de Woodruff Avenue)", "rings": [[[40.65405, -73.96333], [40.65437, -73.96354], [40.65466, -73.96347], [40.65484, -73.96313], [40.65478, -73.96273], [40.65455, -73.96251], [40.65422, -73.96252], [40.65376, -73.96227], [40.65321, -73.96221], [40.65289, -73.962], [40.65263, -73.96205], [40.65246, -73.96228], [40.65244, -73.96268], [40.65263, -73.96299], [40.65329, -73.96309], [40.65361, -73.96331]]] },
    { "c": [40.83519, -73.87711], "n": 3, "where": "West Farms, Bronx", "rings": [[[40.83469, -73.87966], [40.83582, -73.87835], [40.83584, -73.87804], [40.8357, -73.87759], [40.8361, -73.87657], [40.83603, -73.87534], [40.83421, -73.87491], [40.83401, -73.87629], [40.83354, -73.87662], [40.83343, -73.87709], [40.83364, -73.87753], [40.83411, -73.87959], [40.83428, -73.87975], [40.8345, -73.87978]]] },
    { "c": [40.63757, -73.89711], "n": 3, "where": "Canarsie, Brooklyn (autour d'Avenue L)", "rings": [[[40.6372, -73.89839], [40.63776, -73.89756], [40.63788, -73.89719], [40.63852, -73.89618], [40.63883, -73.89588], [40.63889, -73.89548], [40.63871, -73.89514], [40.63844, -73.89506], [40.63821, -73.89521], [40.63804, -73.89565], [40.63738, -73.89666], [40.63713, -73.89689], [40.63701, -73.89725], [40.63668, -73.89758], [40.63657, -73.89785], [40.63664, -73.89825], [40.6369, -73.89847]]] },
    { "c": [40.83369, -73.92744], "n": 3, "where": "Highbridge, Bronx (autour de Woodycrest Avenue)", "rings": [[[40.83295, -73.92731], [40.83407, -73.9286], [40.83429, -73.92869], [40.83452, -73.92861], [40.83467, -73.92837], [40.83468, -73.928], [40.83447, -73.92763], [40.83436, -73.92706], [40.83331, -73.92651], [40.83301, -73.92621], [40.83263, -73.92631], [40.83249, -73.92668], [40.83258, -73.92706]]] },
    { "c": [40.67692, -73.89215], "n": 3, "where": "East New York (North), Brooklyn (autour d'Atlantic Avenue)", "rings": [[[40.6774, -73.89314], [40.67762, -73.89348], [40.67791, -73.89355], [40.67817, -73.89333], [40.67824, -73.89293], [40.67809, -73.89261], [40.67777, -73.89244], [40.67575, -73.89044], [40.67552, -73.89006], [40.67525, -73.88998], [40.67501, -73.89014], [40.6749, -73.89052], [40.67502, -73.89089], [40.67534, -73.8911], [40.67593, -73.89178], [40.67613, -73.89216], [40.67644, -73.89229]]] },
    { "c": [40.84441, -73.89363], "n": 3, "where": "Tremont, Bronx", "rings": [[[40.84419, -73.89502], [40.84513, -73.89324], [40.84544, -73.89289], [40.84546, -73.89249], [40.84527, -73.89218], [40.84489, -73.89218], [40.84464, -73.89253], [40.84411, -73.89283], [40.84395, -73.89306], [40.84373, -73.89409], [40.84352, -73.89448], [40.84352, -73.89479], [40.84368, -73.89508], [40.84394, -73.89517]]] },
    { "c": [40.82334, -73.9189], "n": 3, "where": "Concourse-Concourse Village, Bronx", "rings": [[[40.82212, -73.92012], [40.82288, -73.91987], [40.82376, -73.91931], [40.82372, -73.91909], [40.8238, -73.91891], [40.82439, -73.91855], [40.82424, -73.91809], [40.82427, -73.91789], [40.82492, -73.91686], [40.82493, -73.91651], [40.82569, -73.91541], [40.8256, -73.9151], [40.82584, -73.91467], [40.82555, -73.91434], [40.82527, -73.91475], [40.82544, -73.91496], [40.82545, -73.91521], [40.82498, -73.91596], [40.82493, -73.91631], [40.82471, -73.91643], [40.82348, -73.91829], [40.8232, -73.91818], [40.82277, -73.91678], [40.82183, -73.91727], [40.82135, -73.9169], [40.82113, -73.91692], [40.82096, -73.91709], [40.82088, -73.91738], [40.82092, -73.91766], [40.82166, -73.91854]]] },
    { "c": [40.86912, -73.90178], "n": 3, "where": "Kingsbridge Heights-Van Cortlandt Village, Bronx (autour d'Eames Place)", "rings": [[[40.86924, -73.90311], [40.86986, -73.90156], [40.87012, -73.90122], [40.87014, -73.90078], [40.86987, -73.90047], [40.8695, -73.9005], [40.86879, -73.90022], [40.86856, -73.90024], [40.86838, -73.90044], [40.86831, -73.90073], [40.86844, -73.90122], [40.86855, -73.90297], [40.86873, -73.90324], [40.869, -73.90329]]] },
    { "c": [40.81598, -73.90806], "n": 3, "where": "Melrose, Bronx (autour de Jackson Avenue)", "rings": [[[40.81616, -73.90902], [40.81642, -73.90879], [40.81649, -73.90838], [40.81632, -73.90798], [40.81628, -73.90733], [40.8161, -73.90713], [40.81586, -73.9071], [40.81565, -73.90725], [40.81554, -73.90751], [40.81566, -73.90814], [40.8156, -73.90864], [40.81581, -73.909]]] },
    { "c": [40.82545, -73.95117], "n": 3, "where": "Hamilton Heights-Sugar Hill, Manhattan (autour de Broadway)", "rings": [[[40.82432, -73.95259], [40.82534, -73.95173], [40.82565, -73.95164], [40.82587, -73.95134], [40.82664, -73.95077], [40.827, -73.95064], [40.82717, -73.9503], [40.8271, -73.9499], [40.82688, -73.94969], [40.82661, -73.94971], [40.82633, -73.95005], [40.82556, -73.95061], [40.82525, -73.9507], [40.82502, -73.95101], [40.82432, -73.95152], [40.82402, -73.95161], [40.82386, -73.95182], [40.82382, -73.95223], [40.82401, -73.95255]]] },
    { "c": [40.79751, -73.94304], "n": 3, "where": "East Harlem (North), Manhattan", "rings": [[[40.79673, -73.94477], [40.79843, -73.94353], [40.79815, -73.94286], [40.79814, -73.94264], [40.79837, -73.94228], [40.79928, -73.94171], [40.79937, -73.94133], [40.79923, -73.94096], [40.79902, -73.94084], [40.79881, -73.94088], [40.79854, -73.94121], [40.79805, -73.94156], [40.79774, -73.94165], [40.79727, -73.94213], [40.79699, -73.94199], [40.79667, -73.94117], [40.79555, -73.94199]]] },
    { "c": [40.83422, -73.90535], "n": 3, "where": "Claremont Village-Claremont (East), Bronx (autour de Washington Avenue)", "rings": [[[40.83351, -73.90689], [40.83557, -73.90573], [40.83493, -73.90374], [40.83291, -73.90508]]] },
    { "c": [40.64069, -73.94848], "n": 3, "where": "East Flatbush-Erasmus, Brooklyn (autour de Nostrand Avenue)", "rings": [[[40.64124, -73.94974], [40.64132, -73.94889], [40.64111, -73.94846], [40.64089, -73.94726], [40.64065, -73.94699], [40.64034, -73.94703], [40.64018, -73.94724], [40.64013, -73.94754], [40.6403, -73.94801], [40.64053, -73.94973], [40.64074, -73.94998], [40.64101, -73.94999]]] },
    { "c": [40.83233, -73.90669], "n": 3, "where": "Claremont Village-Claremont (East), Bronx", "rings": [[[40.83211, -73.90831], [40.83244, -73.907], [40.83265, -73.90699], [40.8328, -73.90727], [40.83328, -73.907], [40.83298, -73.90607], [40.83267, -73.90618], [40.83221, -73.90585], [40.83202, -73.90591], [40.83187, -73.90612], [40.83181, -73.90664], [40.83158, -73.90751], [40.83139, -73.90782], [40.83137, -73.90813], [40.83155, -73.90847], [40.83185, -73.90854]]] },
    { "c": [40.66023, -73.90678], "n": 3, "where": "Brownsville, Brooklyn (autour de Newport Street)", "rings": [[[40.65884, -73.90844], [40.66122, -73.90677], [40.66159, -73.90666], [40.66177, -73.90632], [40.66171, -73.90592], [40.66156, -73.90574], [40.66132, -73.90568], [40.66098, -73.9059], [40.65947, -73.90628], [40.65924, -73.90672], [40.65872, -73.90736], [40.65846, -73.90753], [40.65833, -73.90779], [40.65836, -73.90818], [40.65856, -73.90842]]] },
    { "c": [40.64929, -73.88476], "n": 3, "where": "Spring Creek-Starrett City, Brooklyn", "rings": [[[40.64816, -73.88681], [40.65025, -73.88503], [40.65062, -73.88488], [40.65077, -73.88452], [40.65069, -73.88413], [40.65048, -73.88395], [40.65014, -73.88397], [40.64944, -73.88377], [40.64913, -73.88356], [40.64881, -73.88366], [40.64862, -73.88422], [40.64761, -73.8862], [40.64765, -73.88655], [40.64786, -73.88681]]] },
    { "c": [40.81048, -73.94357], "n": 3, "where": "Harlem (North), Manhattan", "rings": [[[40.8095, -73.94482], [40.81023, -73.94418], [40.81052, -73.94409], [40.81072, -73.94382], [40.81145, -73.94329], [40.81183, -73.94314], [40.81198, -73.94278], [40.8119, -73.94239], [40.81169, -73.94221], [40.81142, -73.94223], [40.81115, -73.94256], [40.81044, -73.94306], [40.81012, -73.94315], [40.80988, -73.94347], [40.8092, -73.94384], [40.80904, -73.94405], [40.809, -73.94446], [40.80919, -73.94478]]] },
    { "c": [40.76353, -73.99701], "n": 3, "where": "Hell's Kitchen, Manhattan", "rings": [[[40.76384, -73.99852], [40.764, -73.99895], [40.76426, -73.99911], [40.76455, -73.99899], [40.76469, -73.99862], [40.76464, -73.99832], [40.76441, -73.99801], [40.76322, -73.99521], [40.76313, -73.99475], [40.76291, -73.99453], [40.76264, -73.99454], [40.76245, -73.99475], [40.76239, -73.99505], [40.76269, -73.99636], [40.76269, -73.99689]]] },
    { "c": [40.87017, -73.85191], "n": 3, "where": "Pelham Gardens, Bronx", "rings": [[[40.86951, -73.85282], [40.87099, -73.85185], [40.87139, -73.85174], [40.87156, -73.8514], [40.87149, -73.851], [40.87128, -73.85079], [40.87104, -73.85079], [40.87074, -73.85109], [40.86959, -73.85175], [40.86928, -73.8518], [40.86911, -73.85199], [40.86904, -73.8524], [40.86921, -73.85274]]] },
    { "c": [40.58879, -73.80936], "n": 3, "where": "Rockaway Beach-Arverne-Edgemere, Queens (autour de Rockaway Beach Boulevard)", "rings": [[[40.58902, -73.81124], [40.58977, -73.81012], [40.58988, -73.80936], [40.5898, -73.80762], [40.58856, -73.80749], [40.58844, -73.80737], [40.58825, -73.80686], [40.58788, -73.80677], [40.58771, -73.80691], [40.5876, -73.80717], [40.58764, -73.80765], [40.58748, -73.80848], [40.58751, -73.80891], [40.58728, -73.81072], [40.58738, -73.81094], [40.58758, -73.81108]]] },
    { "c": [40.59539, -73.93947], "n": 3, "where": "Sheepshead Bay-Manhattan Beach-Gerritsen Beach, Brooklyn (autour de Nostrand Avenue)", "rings": [[[40.59732, -73.94172], [40.59768, -73.94124], [40.59822, -73.94133], [40.5985, -73.93874], [40.59421, -73.93792], [40.59392, -73.94051], [40.59657, -73.94102], [40.59669, -73.94115], [40.59681, -73.94159], [40.59705, -73.94177]]] },
    { "c": [40.66874, -73.93288], "n": 3, "where": "Crown Heights (South), Brooklyn (autour d'Eastern Parkway)", "rings": [[[40.66769, -73.93453], [40.66969, -73.93299], [40.67007, -73.93284], [40.67022, -73.93248], [40.67014, -73.93209], [40.66981, -73.93189], [40.6695, -73.93203], [40.66885, -73.93198], [40.66863, -73.93209], [40.66843, -73.93248], [40.66721, -73.93381], [40.6672, -73.93422], [40.66739, -73.93449]]] },
    { "c": [40.66959, -73.92968], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Lincoln Place)", "rings": [[[40.66866, -73.93026], [40.67022, -73.93001], [40.67063, -73.93008], [40.67087, -73.92983], [40.67091, -73.92942], [40.67077, -73.92915], [40.67053, -73.92904], [40.67017, -73.92919], [40.66901, -73.9293], [40.6687, -73.92921], [40.6685, -73.9293], [40.66833, -73.92964], [40.6684, -73.93004]]] },
    { "c": [40.83505, -73.88284], "n": 3, "where": "Crotona Park East, Bronx", "rings": [[[40.83566, -73.88414], [40.83593, -73.88433], [40.83616, -73.88433], [40.83637, -73.88412], [40.83644, -73.88378], [40.83579, -73.8822], [40.83572, -73.88174], [40.83552, -73.8815], [40.83517, -73.88153], [40.83493, -73.88186], [40.8339, -73.88266], [40.8336, -73.88275], [40.83342, -73.88302], [40.83343, -73.88343], [40.83365, -73.88372], [40.83405, -73.88371]]] },
    { "c": [40.67672, -73.93384], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Pacific Street)", "rings": [[[40.67649, -73.93415], [40.67643, -73.9346], [40.67657, -73.93495], [40.67686, -73.93507], [40.67714, -73.93488], [40.67723, -73.93455], [40.67712, -73.93408], [40.67714, -73.93306], [40.67705, -73.93281], [40.67687, -73.93264], [40.67656, -73.93268], [40.67636, -73.93299]]] },
    { "c": [40.82639, -73.86718], "n": 3, "where": "Soundview-Bruckner-Bronx River, Bronx", "rings": [[[40.82685, -73.87166], [40.82705, -73.8702], [40.82694, -73.87004], [40.82693, -73.86984], [40.82713, -73.86964], [40.82729, -73.86856], [40.82776, -73.86816], [40.8279, -73.86785], [40.82784, -73.86746], [40.82754, -73.86716], [40.82748, -73.86697], [40.82793, -73.86366], [40.82758, -73.86358], [40.82745, -73.86343], [40.82592, -73.86308], [40.82575, -73.86437], [40.82583, -73.86454], [40.82581, -73.86482], [40.82567, -73.86506], [40.82534, -73.86746], [40.82544, -73.86778], [40.82528, -73.868], [40.82491, -73.87031], [40.82502, -73.87062], [40.82523, -73.87077], [40.82584, -73.87059]]] },
    { "c": [40.83013, -73.91441], "n": 3, "where": "Concourse-Concourse Village, Bronx (autour d'East 166th Street)", "rings": [[[40.82999, -73.91505], [40.83005, -73.91552], [40.83026, -73.91578], [40.83057, -73.91577], [40.83079, -73.91548], [40.83079, -73.91512], [40.83055, -73.91465], [40.83049, -73.91418], [40.83027, -73.91379], [40.83021, -73.91332], [40.83005, -73.91309], [40.8298, -73.91303], [40.82953, -73.91323], [40.82945, -73.91362], [40.82971, -73.91419], [40.82977, -73.91467]]] },
    { "c": [40.67094, -73.92629], "n": 3, "where": "Crown Heights (North), Brooklyn (autour de Sterling Place)", "rings": [[[40.67128, -73.92725], [40.67236, -73.92708], [40.67254, -73.92674], [40.67248, -73.92634], [40.67229, -73.92613], [40.67195, -73.92609], [40.67028, -73.92523], [40.66998, -73.92495], [40.66974, -73.92495], [40.66954, -73.92513], [40.66946, -73.92552], [40.66961, -73.92588], [40.66995, -73.92604], [40.67082, -73.92684], [40.67106, -73.92719]]] },
    { "c": [40.71809, -73.93885], "n": 3, "where": "East Williamsburg, Brooklyn", "rings": [[[40.71826, -73.94088], [40.71862, -73.94033], [40.71931, -73.93764], [40.71891, -73.93742], [40.7188, -73.93685], [40.71857, -73.9366], [40.71829, -73.93662], [40.71792, -73.937], [40.71706, -73.93664], [40.71672, -73.93785], [40.71731, -73.93813], [40.71742, -73.93841], [40.717, -73.93914], [40.71701, -73.93959], [40.71723, -73.9399], [40.71725, -73.94011], [40.71754, -73.94021], [40.71791, -73.94086]]] },
    { "c": [40.78992, -73.97342], "n": 3, "where": "Upper West Side (Central), Manhattan (autour d'Amsterdam Avenue)", "rings": [[[40.78879, -73.97481], [40.78951, -73.97417], [40.78982, -73.97408], [40.79003, -73.97378], [40.79106, -73.97303], [40.79142, -73.9729], [40.79159, -73.97256], [40.79152, -73.97216], [40.7913, -73.97195], [40.79103, -73.97197], [40.79075, -73.9723], [40.78973, -73.97305], [40.78942, -73.97314], [40.78918, -73.97345], [40.78849, -73.97383], [40.78833, -73.97404], [40.78829, -73.97445], [40.78848, -73.97477]]] },
    { "c": [40.76862, -73.90997], "n": 3, "where": "Astoria (North)-Ditmars-Steinway, Queens", "rings": [[[40.76877, -73.91099], [40.76954, -73.91075], [40.76972, -73.91061], [40.76983, -73.91025], [40.76974, -73.9099], [40.76933, -73.90966], [40.76805, -73.90856], [40.7678, -73.9082], [40.76756, -73.90814], [40.76735, -73.90826], [40.76721, -73.90857], [40.76726, -73.90893], [40.76757, -73.90924], [40.76833, -73.91041], [40.76847, -73.9108]]] },
    { "c": [40.81771, -73.92397], "n": 3, "where": "Melrose, Bronx (autour d'East 149th Street)", "rings": [[[40.81808, -73.92418], [40.81809, -73.92377], [40.81787, -73.92348], [40.81756, -73.92347], [40.81734, -73.92377], [40.81733, -73.92417], [40.81755, -73.92446], [40.81786, -73.92447]]] },
    { "c": [40.62293, -74.08165], "n": 3, "where": "Tompkinsville-Stapleton-Clifton-Fox Hills, Staten Island (autour de Broad Street)", "rings": [[[40.62264, -74.08273], [40.62331, -74.08381], [40.62351, -74.08382], [40.62372, -74.08367], [40.62415, -74.0821], [40.62436, -74.08171], [40.62435, -74.08134], [40.62413, -74.08105], [40.62372, -74.08107], [40.6233, -74.08084], [40.62321, -74.08062], [40.62329, -74.08029], [40.62172, -74.07948], [40.62095, -74.08182]]] },
    { "c": [40.71853, -73.98493], "n": 3, "where": "Lower East Side, Manhattan", "rings": [[[40.71809, -73.98663], [40.71897, -73.98525], [40.71934, -73.98486], [40.71937, -73.9844], [40.71978, -73.98291], [40.72, -73.98247], [40.71995, -73.98211], [40.71976, -73.98188], [40.71949, -73.98186], [40.71927, -73.98207], [40.71916, -73.98252], [40.71777, -73.9856], [40.71747, -73.98607], [40.71753, -73.98647], [40.71779, -73.9867]]] },
    { "c": [40.867, -73.92903], "n": 3, "where": "Inwood, Manhattan", "rings": [[[40.86734, -73.93001], [40.86753, -73.9304], [40.8678, -73.93052], [40.86808, -73.93036], [40.86819, -73.92998], [40.86807, -73.92961], [40.86777, -73.9294], [40.86665, -73.92804], [40.86648, -73.92768], [40.86599, -73.92725], [40.86579, -73.92685], [40.86553, -73.92674], [40.86528, -73.92686], [40.86513, -73.92722], [40.86523, -73.92761], [40.86556, -73.92786], [40.86592, -73.92844], [40.86621, -73.92865]]] },
    { "c": [40.66427, -73.88922], "n": 3, "where": "East New York-New Lots, Brooklyn", "rings": [[[40.66391, -73.89158], [40.6652, -73.888], [40.66545, -73.88763], [40.66544, -73.88722], [40.66522, -73.88693], [40.66502, -73.8869], [40.66482, -73.88701], [40.66462, -73.88742], [40.66312, -73.88916], [40.66323, -73.89154], [40.66342, -73.89177], [40.66369, -73.89179]]] },
    { "c": [40.79475, -73.93747], "n": 3, "where": "East Harlem (North), Manhattan (autour de 1st Avenue)", "rings": [[[40.79443, -73.93832], [40.79444, -73.93878], [40.79462, -73.93909], [40.79493, -73.93913], [40.79517, -73.93888], [40.7952, -73.9383], [40.79555, -73.93642], [40.79572, -73.93597], [40.79568, -73.93567], [40.79551, -73.93544], [40.79516, -73.93542], [40.79488, -73.93575], [40.79421, -73.93611], [40.79404, -73.93634], [40.79401, -73.93673], [40.79417, -73.93708]]] },
    { "c": [40.59489, -73.78289], "n": 3, "where": "Rockaway Beach-Arverne-Edgemere, Queens", "rings": [[[40.59397, -73.78489], [40.59584, -73.78249], [40.59618, -73.78224], [40.59627, -73.78186], [40.59613, -73.78149], [40.59579, -73.78138], [40.59545, -73.7817], [40.59499, -73.78186], [40.59479, -73.78231], [40.59338, -73.78427], [40.59342, -73.78468], [40.59366, -73.78493]]] }
  ];
  var ALWAYS = [
    { "c": [40.65884, -73.91525], "n": 9, "where": "Brownsville, Brooklyn (autour de Newport Street)", "rings": [[[40.6558, -73.91675], [40.65559, -73.91699], [40.65555, -73.91734], [40.65573, -73.91768], [40.65599, -73.91777], [40.65624, -73.91762], [40.65635, -73.91726], [40.65711, -73.91609], [40.65726, -73.91602], [40.65894, -73.91627], [40.65902, -73.91635], [40.6594, -73.91769], [40.65942, -73.91811], [40.65963, -73.91835], [40.65986, -73.91838], [40.66004, -73.91827], [40.66017, -73.91801], [40.6605, -73.91769], [40.66082, -73.91754], [40.66093, -73.91716], [40.66165, -73.916], [40.66191, -73.91578], [40.66197, -73.91538], [40.66188, -73.91514], [40.66176, -73.91501], [40.66147, -73.91496], [40.66048, -73.91437], [40.66024, -73.9141], [40.66004, -73.91409], [40.65985, -73.91421], [40.65874, -73.91426], [40.65861, -73.91418], [40.65828, -73.91357], [40.65817, -73.91316], [40.658, -73.91303], [40.6578, -73.91302], [40.65754, -73.91324], [40.65748, -73.91358], [40.6558, -73.91675]]] },
    { "c": [40.85288, -73.88432], "n": 6, "where": "Belmont, Bronx (autour de Crotona Avenue)", "rings": [[[40.85052, -73.88373], [40.85037, -73.8839], [40.85031, -73.8842], [40.85037, -73.8845], [40.85052, -73.88467], [40.85071, -73.88473], [40.85088, -73.88469], [40.85276, -73.88533], [40.853, -73.88553], [40.85316, -73.88553], [40.85333, -73.88543], [40.85469, -73.88546], [40.85499, -73.88558], [40.85521, -73.88546], [40.85535, -73.88515], [40.85534, -73.8849], [40.85524, -73.88467], [40.85496, -73.88452], [40.85444, -73.88395], [40.85435, -73.88371], [40.85423, -73.88358], [40.85404, -73.88352], [40.85388, -73.88356], [40.85164, -73.88277], [40.85178, -73.88239], [40.85179, -73.88214], [40.85168, -73.88186], [40.85147, -73.88172], [40.85124, -73.88175], [40.85105, -73.88194], [40.851, -73.88237], [40.85052, -73.88373]]] },
    { "c": [40.81974, -73.94117], "n": 6, "where": "Harlem (North), Manhattan (autour d'Adam Clayton Powell Jr. Boulevard)", "rings": [[[40.81795, -73.93944], [40.81762, -73.93956], [40.81749, -73.93982], [40.81748, -73.94007], [40.81757, -73.94031], [40.81776, -73.94048], [40.81801, -73.94047], [40.81907, -73.94099], [40.81927, -73.9412], [40.82021, -73.94346], [40.82024, -73.94375], [40.82035, -73.94396], [40.82053, -73.94407], [40.82073, -73.94406], [40.82087, -73.94396], [40.82098, -73.94376], [40.82117, -73.94362], [40.82139, -73.94359], [40.82155, -73.94344], [40.82164, -73.9432], [40.82164, -73.943], [40.82149, -73.94268], [40.82131, -73.94168], [40.82135, -73.94135], [40.82121, -73.94104], [40.82089, -73.94092], [40.81888, -73.93933], [40.81879, -73.93913], [40.81862, -73.939], [40.81835, -73.93902], [40.81812, -73.93931], [40.81795, -73.93944]]] },
    { "c": [40.84689, -73.91107], "n": 5, "where": "University Heights (South)-Morris Heights, Bronx (autour de Davidson Avenue)", "rings": [[[40.84476, -73.91079], [40.84448, -73.91094], [40.84437, -73.91127], [40.84443, -73.91162], [40.84462, -73.91181], [40.84494, -73.9118], [40.84801, -73.9128], [40.84818, -73.91297], [40.84836, -73.91301], [40.84899, -73.91357], [40.84909, -73.9138], [40.84926, -73.91393], [40.84957, -73.91389], [40.84975, -73.91362], [40.84978, -73.91337], [40.84969, -73.91308], [40.84944, -73.91289], [40.84767, -73.9104], [40.84756, -73.91006], [40.84739, -73.90993], [40.84719, -73.90992], [40.84658, -73.90949], [40.84636, -73.90921], [40.84617, -73.90917], [40.84599, -73.90926], [40.84581, -73.9096], [40.84476, -73.91079]]] },
    { "c": [40.85885, -73.89257], "n": 5, "where": "Belmont, Bronx (autour de Webster Avenue)", "rings": [[[40.85755, -73.89417], [40.85738, -73.89446], [40.8574, -73.89481], [40.85758, -73.89508], [40.85785, -73.89513], [40.85808, -73.89495], [40.85817, -73.89462], [40.85863, -73.89389], [40.85876, -73.89382], [40.85979, -73.894], [40.85996, -73.89414], [40.86016, -73.89415], [40.86042, -73.89393], [40.86048, -73.89353], [40.86016, -73.89284], [40.8599, -73.89269], [40.85905, -73.89166], [40.85894, -73.89136], [40.85877, -73.89123], [40.85857, -73.89122], [40.85839, -73.89133], [40.85828, -73.89154], [40.85826, -73.8919], [40.85755, -73.89417]]] },
    { "c": [40.84661, -73.88375], "n": 4, "where": "Tremont, Bronx (autour de Mapes Avenue)", "rings": [[[40.84553, -73.88375], [40.84542, -73.88408], [40.84546, -73.88438], [40.8457, -73.88464], [40.84587, -73.88499], [40.84588, -73.88519], [40.84598, -73.88542], [40.84615, -73.88555], [40.84635, -73.88556], [40.84656, -73.88542], [40.84667, -73.88508], [40.84753, -73.88389], [40.84779, -73.8837], [40.84787, -73.88351], [40.84788, -73.88326], [40.84782, -73.88306], [40.84767, -73.88289], [40.84741, -73.88283], [40.8464, -73.88209], [40.84622, -73.88182], [40.84595, -73.88177], [40.84577, -73.88188], [40.84564, -73.88214], [40.84568, -73.88256], [40.84553, -73.88375]]] },
    { "c": [40.84097, -73.88061], "n": 4, "where": "West Farms, Bronx (autour de Boston Road)", "rings": [[[40.84001, -73.87874], [40.83975, -73.87897], [40.83968, -73.87932], [40.83975, -73.87956], [40.83987, -73.87972], [40.84029, -73.88133], [40.84012, -73.88157], [40.83984, -73.88172], [40.83973, -73.8821], [40.83984, -73.88248], [40.84013, -73.88263], [40.84039, -73.88251], [40.84052, -73.88224], [40.84089, -73.88195], [40.84104, -73.88174], [40.84184, -73.88095], [40.84212, -73.88083], [40.84223, -73.88062], [40.84226, -73.88042], [40.8422, -73.88012], [40.84205, -73.87995], [40.84177, -73.8799], [40.84045, -73.87904], [40.84028, -73.8788], [40.84001, -73.87874]]] },
    { "c": [40.84867, -73.90278], "n": 4, "where": "Mount Hope, Bronx (autour d'Anthony Avenue)", "rings": [[[40.84725, -73.90322], [40.84707, -73.90333], [40.84694, -73.90359], [40.84697, -73.90428], [40.84715, -73.90462], [40.84745, -73.9047], [40.84763, -73.90459], [40.84775, -73.90438], [40.84989, -73.90277], [40.85018, -73.90268], [40.85035, -73.90239], [40.85035, -73.90209], [40.85022, -73.90183], [40.85, -73.90171], [40.84969, -73.90185], [40.84874, -73.90193], [40.84859, -73.90184], [40.84839, -73.90185], [40.8482, -73.90202], [40.84811, -73.90227], [40.84725, -73.90322]]] },
    { "c": [40.8127, -73.92163], "n": 3, "where": "Mott Haven-Port Morris, Bronx (autour de Third Avenue)", "rings": [[[40.81262, -73.92111], [40.81236, -73.92133], [40.8123, -73.92173], [40.81248, -73.92207], [40.81278, -73.92215], [40.81304, -73.92193], [40.8131, -73.92153], [40.81292, -73.92119], [40.81262, -73.92111]]] },
    { "c": [40.73809, -73.86368], "n": 3, "where": "Corona, Queens (autour de 97th Place)", "rings": [[[40.73691, -73.86377], [40.73665, -73.86434], [40.73668, -73.86474], [40.73689, -73.86498], [40.73716, -73.865], [40.7374, -73.86472], [40.73886, -73.86383], [40.73918, -73.86375], [40.73935, -73.86346], [40.73935, -73.86316], [40.73922, -73.8629], [40.73896, -73.86278], [40.73867, -73.86294], [40.73751, -73.86315], [40.73718, -73.8631], [40.73694, -73.86336], [40.73691, -73.86377]]] },
    { "c": [40.82916, -73.93821], "n": 3, "where": "Harlem (North), Manhattan (autour de West 155th Street)", "rings": [[[40.82876, -73.93701], [40.82862, -73.93709], [40.82848, -73.93728], [40.82844, -73.93753], [40.82847, -73.93773], [40.82869, -73.93802], [40.82897, -73.93871], [40.82898, -73.93895], [40.82906, -73.93914], [40.82925, -73.93931], [40.82952, -73.93929], [40.82966, -73.93918], [40.82976, -73.93895], [40.82972, -73.93853], [40.82986, -73.93806], [40.82983, -73.93776], [40.82965, -73.93749], [40.82938, -73.93744], [40.82899, -73.93704], [40.82876, -73.93701]]] },
    { "c": [40.82011, -73.86724], "n": 3, "where": "Soundview-Clason Point, Bronx (autour de Randall Avenue)", "rings": [[[40.81919, -73.86775], [40.81893, -73.86797], [40.81887, -73.86837], [40.81905, -73.86871], [40.81935, -73.86879], [40.81956, -73.86865], [40.81967, -73.86835], [40.82098, -73.86676], [40.82126, -73.86657], [40.82135, -73.86623], [40.82129, -73.86592], [40.82103, -73.8657], [40.82073, -73.86578], [40.82055, -73.86614], [40.81919, -73.86775]]] },
    { "c": [40.83378, -73.86173], "n": 3, "where": "Soundview-Bruckner-Bronx River, Bronx (autour de White Plains Road)", "rings": [[[40.83263, -73.86273], [40.83243, -73.86305], [40.83246, -73.86345], [40.8327, -73.86371], [40.83301, -73.86367], [40.83321, -73.86333], [40.83456, -73.86197], [40.83486, -73.86182], [40.83497, -73.86149], [40.83493, -73.86119], [40.83469, -73.86093], [40.8344, -73.86096], [40.8339, -73.8608], [40.83366, -73.8606], [40.83339, -73.86065], [40.83322, -73.86087], [40.83319, -73.86124], [40.83263, -73.86273]]] },
    { "c": [40.88446, -73.83322], "n": 3, "where": "Eastchester-Edenwald-Baychester, Bronx (autour de Bivona Street)", "rings": [[[40.88298, -73.83273], [40.88277, -73.83287], [40.88266, -73.83315], [40.88269, -73.83345], [40.8828, -73.83366], [40.88298, -73.83377], [40.88323, -73.83373], [40.88386, -73.83394], [40.88399, -73.83409], [40.88418, -73.83415], [40.88437, -73.83409], [40.88455, -73.83383], [40.88562, -73.8331], [40.88592, -73.83302], [40.88606, -73.83283], [40.8861, -73.83258], [40.88599, -73.8322], [40.8857, -73.83205], [40.88555, -73.83209], [40.88539, -73.83224], [40.88325, -73.83278], [40.88298, -73.83273]]] },
    { "c": [40.83857, -73.91457], "n": 3, "where": "Mount Eden-Claremont (West), Bronx (autour de Grand Concourse)", "rings": [[[40.83857, -73.91328], [40.83813, -73.91363], [40.83802, -73.91396], [40.83805, -73.91421], [40.83814, -73.91439], [40.83819, -73.91505], [40.83813, -73.91539], [40.83828, -73.91575], [40.83858, -73.91587], [40.83879, -73.91575], [40.83892, -73.91549], [40.83889, -73.91507], [40.83899, -73.91416], [40.83909, -73.91397], [40.83912, -73.91372], [40.83901, -73.91339], [40.8388, -73.91325], [40.83857, -73.91328]]] },
    { "c": [40.66867, -73.9329], "n": 3, "where": "Crown Heights (South), Brooklyn (autour d'Eastern Parkway)", "rings": [[[40.66848, -73.93242], [40.66724, -73.93372], [40.66718, -73.93412], [40.66736, -73.93446], [40.66766, -73.93454], [40.66784, -73.93443], [40.66795, -73.93423], [40.66975, -73.93294], [40.67004, -73.93286], [40.67019, -73.93262], [40.67021, -73.93227], [40.67008, -73.93201], [40.66986, -73.93189], [40.66954, -73.93203], [40.66911, -73.93207], [40.66896, -73.93199], [40.66876, -73.932], [40.66857, -73.93217], [40.66848, -73.93242]]] },
    { "c": [40.67204, -73.91418], "n": 3, "where": "Ocean Hill, Brooklyn (autour de Park Place)", "rings": [[[40.67002, -73.91524], [40.6698, -73.91553], [40.6698, -73.91593], [40.66998, -73.9162], [40.67029, -73.91624], [40.67054, -73.91596], [40.67271, -73.91457], [40.67302, -73.91449], [40.67317, -73.91425], [40.67319, -73.9139], [40.67309, -73.91367], [40.67292, -73.91354], [40.67263, -73.91357], [40.67145, -73.91318], [40.67125, -73.91299], [40.67101, -73.91299], [40.67077, -73.91325], [40.67073, -73.91359], [40.67002, -73.91524]]] },
    { "c": [40.83995, -73.89774], "n": 3, "where": "Claremont Village-Claremont (East), Bronx (autour de Crotona Park West)", "rings": [[[40.83929, -73.89548], [40.83903, -73.8957], [40.83897, -73.89605], [40.83903, -73.8963], [40.83915, -73.89644], [40.83963, -73.89846], [40.83961, -73.8987], [40.83967, -73.89895], [40.83986, -73.89914], [40.84005, -73.89918], [40.84057, -73.89878], [40.84076, -73.89879], [40.8409, -73.89871], [40.84108, -73.89837], [40.84102, -73.89797], [40.84078, -73.89775], [40.83977, -73.89601], [40.83966, -73.89562], [40.83949, -73.89549], [40.83929, -73.89548]]] },
    { "c": [40.80825, -73.92096], "n": 3, "where": "Mott Haven-Port Morris, Bronx (autour d'East 140th Street)", "rings": [[[40.80685, -73.92025], [40.80664, -73.92039], [40.80653, -73.92067], [40.80654, -73.92092], [40.80667, -73.92118], [40.80685, -73.92129], [40.80707, -73.92127], [40.80817, -73.92175], [40.80832, -73.92194], [40.80851, -73.922], [40.80877, -73.92188], [40.80891, -73.92157], [40.80968, -73.92072], [40.80993, -73.9206], [40.81004, -73.92039], [40.81007, -73.92019], [40.80996, -73.91981], [40.80967, -73.91966], [40.80937, -73.91983], [40.80713, -73.92031], [40.80685, -73.92025]]] }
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
  var alwaysWhy = (n) => `${n} fusillades en pleine journ\xE9e (9 h-19 h) dans ce secteur (NYPD, ${ZONES_PERIOD}).`;
  function zoneAt(lat, lng, margin = 50) {
    const p = [lat, lng];
    for (const z of ALWAYS) {
      for (const ring of z.rings) {
        if (inside(p, ring) || ring.some((b, i) => segDist(p, ring[i ? i - 1 : ring.length - 1], b) <= margin))
          return { name: z.where, why: alwaysWhy(z.n), always: true };
      }
    }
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
  var BOXES = null;
  function crossesZone(path, allow = 0) {
    BOXES ||= [...ALWAYS.flatMap((z) => z.rings), ...ZONES2.flatMap((z) => z.rings), ...AREAS.map((a) => a.poly || null).filter(Boolean)].map((r) => ({ r, a: Math.min(...r.map((q2) => q2[0])), b: Math.max(...r.map((q2) => q2[0])), c: Math.min(...r.map((q2) => q2[1])), d: Math.max(...r.map((q2) => q2[1])) }));
    const M = 25, dy = M / M_LAT, dx = M / M_LNG, STEP = 20;
    const end = path[path.length - 1];
    let hit = 0;
    for (let i = 1; i < path.length; i++) {
      const [ex, ey] = xy(path[i], path[i - 1]), n = Math.ceil(Math.hypot(ex, ey) / STEP);
      for (let k = 0; k < n; k++) {
        const q2 = [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k / n, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k / n];
        if (Math.hypot(...xy(q2, end)) <= 60) continue;
        const near = BOXES.some((z) => q2[0] >= z.a - dy && q2[0] <= z.b + dy && q2[1] >= z.c - dx && q2[1] <= z.d + dx && (inside(q2, z.r) || z.r.some((e, j) => segDist(q2, z.r[j ? j - 1 : z.r.length - 1], e) <= M))) || AREAS.some((a) => a.line && a.line.slice(1).some((e, j) => segDist(q2, a.line[j], e) <= M));
        if (near) {
          hit += STEP;
          if (hit > allow) return true;
        }
      }
    }
    return false;
  }
  function zoneWarning(z) {
    if (z.always) return `Secteur \xE0 \xE9viter \xE0 toute heure, m\xEAme de jour${z.name ? ` : ${z.name}` : ""}. ${z.why}`;
    return `Secteur \xE0 \xE9viter le soir et la nuit${z.name ? ` : ${z.name}` : ""}. ${z.why} De jour, rester sur les grandes avenues.`;
  }

  // js/trajet.js
  var STATIONS = [
    { lat: 40.78567, lng: -73.95107, name: "96 St" },
    { lat: 40.7906, lng: -73.94748, name: "103 St" }
  ];
  var FROM = "96 St ou 103 St";
  var START_KEY = "iloveny.depart.v1";
  var NYC = (x) => x && Number.isFinite(x.lat) && Number.isFinite(x.lng) && x.lat > 40.45 && x.lat < 41 && x.lng > -74.3 && x.lng < -73.65;
  var round = (v) => Math.round(v * 1e3) / 1e3;
  var start = null;
  try {
    const s = JSON.parse(localStorage.getItem(START_KEY));
    if (NYC(s)) start = { lat: round(s.lat), lng: round(s.lng) };
  } catch {
  }
  var walks = /* @__PURE__ */ new Map();
  var ownStart = () => start !== null;
  var startCenter = () => [(STATIONS[0].lat + STATIONS[1].lat) / 2, (STATIONS[0].lng + STATIONS[1].lng) / 2];
  function setStart(pos2) {
    if (pos2 && !NYC(pos2)) return false;
    start = pos2 ? { lat: round(pos2.lat), lng: round(pos2.lng) } : null;
    walks = /* @__PURE__ */ new Map();
    try {
      if (start) localStorage.setItem(START_KEY, JSON.stringify(start));
      else localStorage.removeItem(START_KEY);
    } catch {
    }
    return true;
  }
  var km = (a, b) => {
    const dn = (a.lat - b.lat) * 111, de = (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(dn, de);
  };
  var walkMin = (a, b) => Math.round(km(a, b) * 1.3 * 1e3 / 80);
  var T = 29 * Math.PI / 180;
  var N = 111e3;
  var E = 84300;
  function grid(a, b) {
    const dn = (b.lat - a.lat) * N, de = (b.lng - a.lng) * E;
    const along = dn * Math.cos(T) + de * Math.sin(T), across = -dn * Math.sin(T) + de * Math.cos(T);
    const corner = (al, ac) => [a.lat + (al * Math.cos(T) - ac * Math.sin(T)) / N, a.lng + (al * Math.sin(T) + ac * Math.cos(T)) / E];
    const from = [a.lat, a.lng], to = [b.lat, b.lng];
    return { min: Math.round((Math.abs(along) + Math.abs(across)) / 80), paths: [[from, corner(along, 0), to], [from, corner(0, across), to]] };
  }
  var MAX_WALK = 20;
  function walkOf(p) {
    if (!p.pins?.length || p.zone === "Hors de New York") return null;
    if (walks.has(p.id)) return walks.get(p.id);
    let best = null;
    for (const o of start ? [start] : STATIONS) {
      for (const x of p.pins) {
        const g = grid(o, x);
        if (o.name === "96 St" && /ne pas descendre à 96/.test(p.access || "")) continue;
        if (g.min > MAX_WALK || best && g.min >= best.min) continue;
        const ok = o.name === "103 St" && !p.isMine ? p.walk103 != null : g.paths.some((w) => !crossesZone(w, start ? 70 : 0));
        if (ok) best = { min: g.min, from: o.name || null };
      }
    }
    if (!p.isMine) walks.set(p.id, best);
    return best;
  }
  var walkLabel = (p) => {
    const w = walkOf(p);
    return w ? `\u2248 ${Math.max(1, w.min)} min \xE0 pied ${w.from ? `de ${w.from}` : "de chez toi"}` : "";
  };
  function travel(p) {
    const w = walkOf(p);
    if (w) return { min: Math.max(1, w.min), how: "\xE0 pied", estimated: false };
    const m = /^≈\s*(\d+)\s*min/.exec(p.trip || "");
    if (m && p.zone !== "Hors de New York") return { min: +m[1], how: /ligne|métro|bus|train|ferry/i.test(p.trip) ? "en m\xE9tro" : "\xE0 pied", estimated: false };
    if (!p.pins?.length || p.zone === "Hors de New York") return null;
    const d = Math.min(...p.pins.flatMap((x) => (start ? [start] : STATIONS).map((o) => km(o, x)))) * 1.3;
    const transfer = ["Brooklyn", "Queens & \xCEles"].includes(p.zone) || p.zone === "Harlem & Bronx" && p.pins[0].lat > 40.82 ? 8 : 0;
    const min = Math.round((8 + d * 2.2 + 6 + transfer) / 5) * 5;
    return { min: Math.max(min, 15), how: "en m\xE9tro", estimated: true };
  }
  function travelLabel(t) {
    return t ? `\u2248 ${t.min} min ${t.how} depuis ${start ? "chez toi" : FROM}${t.estimated ? " (estimation)" : ""}` : "";
  }
  function directionsUrl(p) {
    const dest = p.mapsQuery || p.address || p.name;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=transit`;
  }
  var NOT_NEAR = /* @__PURE__ */ new Set(["Billets & loteries", "Carte & bon plan", "Appli bon plan", "Supermarch\xE9", "Supermarch\xE9 pas cher", "Supermarch\xE9 bio", "Pharmacie & droguerie", "Universit\xE9", "Ustensiles de cuisine", "D\xE9co & maison", "Poste & colis", "Clinique sans rendez-vous", "Urgences de l'h\xF4pital", "Banque & distributeur", "Pressing & retouches", "Cordonnier & cl\xE9s", "Quincaillerie", "R\xE9paration de t\xE9l\xE9phone", "Papeterie & impression", "Opticien", "Fleuriste"]);
  var kind = (p) => (p.services || []).some((s) => ["Brunch", "Caf\xE9", "Resto", "Bar"].includes(s)) || p.category === "Restaurants & Caf\xE9s" ? "manger" : p.category;
  function around(p, max = 6, limit = 10) {
    if (!p.pins?.length || p.zone === "Hors de New York") return [];
    const near = allPlaces().filter((q2) => q2.id !== p.id && q2.pins?.length && !NOT_NEAR.has(q2.placeType) && !(q2.tags || []).includes("Pour les amis")).map((q2) => ({ q: q2, m: Math.min(...q2.pins.flatMap((a) => p.pins.map((b) => walkMin(a, b)))) })).filter((x) => x.m <= limit).sort((a, b) => a.m - b.m);
    const out = [], seen = /* @__PURE__ */ new Map();
    for (const x of near) {
      const k = kind(x.q);
      if ((seen.get(k) || 0) >= 2) continue;
      seen.set(k, (seen.get(k) || 0) + 1);
      out.push(x);
      if (out.length === max) break;
    }
    return out;
  }

  // js/motscles.js
  var W = {
    "Pharmacie & droguerie": "pharmacie pharmacy drugstore droguerie medicament ordonnance parapharmacie chemist",
    "Poste & colis": "poste bureau de poste post office usps colis parcel package envoyer lettre timbre ups fedex dhl impression imprimer photocopie print",
    "Clinique sans rendez-vous": "medecin docteur doctor clinique urgent care urgence soins malade sante health",
    "Urgences de l'h\xF4pital": "urgences urgence hopital hospital emergency er medecin docteur doctor soins malade sante health",
    "Banque & distributeur": "banque bank distributeur atm retrait argent cash billet",
    "Pressing & retouches": "pressing dry cleaner cleaners nettoyage a sec retouche couturiere couture tailor alteration ourlet",
    "Cordonnier & cl\xE9s": "cordonnier shoe repair chaussure talon cle double serrurier locksmith key",
    "Quincaillerie": "quincaillerie bricolage hardware outil ampoule vis peinture brico pile",
    "R\xE9paration de t\xE9l\xE9phone": "reparation telephone iphone portable smartphone phone repair ecran batterie",
    "Papeterie & impression": "papeterie stationery carnet stylo fourniture impression imprimer photocopie",
    "Biblioth\xE8que": "bibliotheque library livre emprunter wifi",
    "Opticien": "opticien lunette optician glasses eyeglasses lentille vue",
    "Fleuriste": "fleuriste fleur florist flower bouquet",
    "March\xE9 fermier": "marche producteur greenmarket farmers market fruit legume",
    "March\xE9 couvert": "marche market",
    "Supermarch\xE9": "supermarche courses grocery epicerie alimentation",
    "Supermarch\xE9 pas cher": "supermarche courses grocery epicerie pas cher discount",
    "Supermarch\xE9 bio": "supermarche courses grocery bio organic",
    "March\xE9 & \xE9picerie": "epicerie grocery marche",
    "\xC9picerie fine": "epicerie grocery deli traiteur",
    "Spas & Piscines": "piscine pool swimming nager natation spa sauna hammam bain",
    "Spa & piscine": "piscine pool swimming nager natation spa sauna hammam bain",
    "Salle de sport & piscine": "salle de sport gym fitness piscine pool nager natation",
    "Caf\xE9": "cafe coffee",
    "Boulangerie & p\xE2tisserie": "boulangerie patisserie bakery pain gateau croissant",
    "Restaurants & Caf\xE9s": "restaurant resto manger diner dejeuner food",
    "Comptoir & street food": "street food manger sur le pouce",
    "Bar": "bar verre drinks",
    "Bar \xE0 cocktails": "bar cocktail verre drinks",
    "Bar \xE0 vin": "bar vin wine verre",
    "Mus\xE9es & Art": "musee museum expo exposition galerie art",
    "Cin\xE9ma": "cinema film movie seance",
    "Manucure": "manucure ongle nails vernis",
    "Coiffure & brushing": "coiffeur coiffure hair salon cheveux coupe couleur",
    "\xC9pilation": "epilation cire wax",
    "Sourcils": "sourcil epilation fil threading",
    "Massage": "massage",
    "Massage des pieds": "massage pied reflexologie",
    "Librairie": "librairie bookstore livre",
    "Parc & jardin": "parc park jardin garden",
    "Central Park": "parc park central park",
    "Friperie & vintage": "friperie vintage thrift seconde main",
    "Cours & Ateliers": "cours atelier class",
    "Th\xE9\xE2tre & Spectacles": "theatre spectacle show"
  };
  var norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  var KW = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, norm(v)]));
  var OUT_KW = "terrasse terrasses patio jardin garden backyard rooftop toit dehors outdoor exterieur";
  var keywords = (p) => `${KW[p.placeType] || ""} ${KW[p.category] || ""}${p.outdoor ? ` ${OUT_KW}` : p.shelter === "dehors" ? " dehors plein air outdoor exterieur" : ""}`;
  function hasWord(hay, w) {
    const esc3 = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^a-z0-9])${esc3(w)}`).test(hay)) return true;
    if (w.length <= 3 || !/[sx]$/.test(w)) return false;
    return new RegExp(`(^|[^a-z0-9])${esc3(w.slice(0, -1))}([^a-z0-9]|$)`).test(hay);
  }
  function relevance(p, words) {
    const core = `${norm(p.name)} ${norm(p.placeType)} ${keywords(p)}`;
    return words.every((w) => hasWord(core, w)) ? 0 : 1;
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
        const B2 = boros.get(b);
        if (!B2) continue;
        if (!seenB.has(b)) {
          B2.n++;
          seenB.add(b);
        }
        if (h) B2.hoods.set(h, (B2.hoods.get(h) || 0) + 1);
      }
    }
    return { boros, outside };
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
    const start3 = new Date(d);
    start3.setHours(h, m, 0, 0);
    const dur = (toMin(endHHMM) - toMin(hhmm) + 1440) % 1440 || 1440;
    const end = new Date(start3.getTime() + dur * 6e4);
    const pad5 = (n) => String(n).padStart(2, "0");
    const stamp2 = (x) => `${x.getFullYear()}${pad5(x.getMonth() + 1)}${pad5(x.getDate())}T${pad5(x.getHours())}${pad5(x.getMinutes())}00`;
    const txt = (s) => String(s || "").replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const where = item.address || "";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ILoveNY//Je le cale//FR",
      "BEGIN:VEVENT",
      `UID:${item.id}-${stamp2(start3)}@iloveny`,
      `DTSTAMP:${(/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART:${stamp2(start3)}`,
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
  function openQuick(item, opts = {}) {
    let t = Number.isInteger(opts.start) ? opts.start : 1080;
    const dur = opts.minutes || 15, now = /* @__PURE__ */ new Date();
    const d0 = midnight(now);
    if (now.getHours() * 60 + now.getMinutes() > Math.max(t, 1260)) d0.setDate(d0.getDate() + 1);
    sheet().innerHTML = `<div class="sheet__inner">
    <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
    <h2 id="sheet-title">${esc(item.name)}</h2>
    <form class="form quick" novalidate>
      <div class="quick__time">
        <button type="button" class="bous__tbtn" data-q="-15" aria-label="15 minutes plus t\xF4t">\u2212</button>
        <output class="quick__val" aria-live="polite">${hLabel(toHHMM(t))}</output>
        <button type="button" class="bous__tbtn" data-q="15" aria-label="15 minutes plus tard">+</button>
      </div>
      <label class="quick__date"><input type="date" name="d" min="${ymd(midnight(now))}" value="${ymd(d0)}" aria-label="Jour"></label>
      <button type="submit" class="btn btn--primary">\u{1F4C5} Ajouter \xE0 mon agenda</button>
    </form>
  </div>`;
    const form = sheet().querySelector(".quick");
    sheet().onclick = (e) => {
      if (e.target === sheet() || e.target.closest("[data-close]")) return sheet().close();
      const q2 = e.target.closest("[data-q]");
      if (q2) {
        t = (t + Number(q2.dataset.q) + 1440) % 1440;
        form.querySelector(".quick__val").textContent = hLabel(toHHMM(t));
      }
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

  // js/partbar.js
  function renderPartbar(parts, label) {
    return `<nav class="partbar" aria-label="${esc(label)}">${parts.map(([id, l, c]) => `<button type="button" class="partbar__btn" data-part="${esc(id)}"${c ? ` style="--c:${esc(c)}"` : ""}>${esc(l)}</button>`).join("")}</nav>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-part]");
    if (!b) return;
    const t = document.getElementById(b.dataset.part);
    if (!t) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    const h = t.matches("h2,h3,h4") ? t : t.querySelector("h2,h3,h4");
    if (h) {
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  });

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
  function agendaLists() {
    const now = today();
    const all = events().map((e) => ({ e, n: nextEdition(e, now) })).filter(({ n }) => n.confirmed).sort((a, b) => a.n.sort - b.n.sort);
    return {
      now: all.filter(({ n }) => n.ongoing),
      soon: all.filter(({ n }) => !n.ongoing && (n.sort - now) / 864e5 <= 45)
    };
  }
  function eventChip({ e, n }) {
    return `
        <button class="strip__item event-chip" role="listitem" data-event="${esc(e.id)}">
          <span class="strip__new ${n.ongoing ? "is-now" : ""}">${n.ongoing ? "En ce moment" : esc(shortDate(n.date.start))}</span>
          <span class="strip__name">${esc(e.name)}</span>
          <span class="strip__meta">${esc([SHORT[e.kind] || e.kind, e.free ? "Gratuit" : ""].filter(Boolean).join(" \xB7 "))}</span>
        </button>`;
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
  var FILTERS = [["all", "Tout"], ["fetes", "\u{1F389} F\xEAtes am\xE9ricaines"], ["reco", "\u2605 Recos"], ["wish", "Mes envies"], ["free", "Gratuit"], ["gf", "Options GF"], ...KINDS.map((k) => [k, SHORT[k] || k])];
  function matches(e, f) {
    if (f === "all") return true;
    if (f === "fetes") return false;
    if (f === "wish") return wished(e.id);
    if (f === "reco") return isReco(e);
    if (f === "free") return e.free;
    if (f === "gf") return e.gf === "options" || e.gf === "100";
    return e.kind === f;
  }
  function agendaBlocks(filter) {
    const now = today();
    const list2 = events().filter((e) => matches(e, filter));
    const start3 = now.getMonth();
    const blocks = [];
    const months = [];
    const shown2 = /* @__PURE__ */ new Set(), shownR = /* @__PURE__ */ new Set();
    for (let i = 0; i < 12; i++) {
      const m = (start3 + i) % 12 + 1;
      const year = now.getFullYear() + (start3 + i >= 12 ? 1 : 0);
      const first = new Date(year, m - 1, 1), last = new Date(year, m, 0);
      const continues = (e) => shown2.has(e.id) && (e.dates || []).some((x) => day(x.start) < first && day(x.end || x.start) >= first);
      const here = list2.filter((e) => e.months.includes(m) && !continues(e));
      here.forEach((e) => shown2.add(e.id));
      const point = here.filter((e) => !e.season);
      const season = here.filter((e) => e.season);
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
    ${renderPartbar(months.map((m) => [`part-mois-${m}`, MONTHS[m - 1].charAt(0).toUpperCase() + MONTHS[m - 1].slice(1)]), "Aller au mois")}
    <div class="chips agenda-chips">${FILTERS.filter(([v]) => v !== "reco" || recosShown()).map(([v, l]) => `<button class="chip${v === "reco" ? " chip--home" : ""}" data-afilter="${esc(v)}" aria-pressed="${v === filter}">${esc(l)}</button>`).join("")}</div>
    ${blocks.join("") || `<p class="empty">${filter === "wish" ? "Aucune envie not\xE9e : touche \xAB \u2661 Envie d'y aller \xBB sur un \xE9v\xE9nement." : "Aucun \xE9v\xE9nement ne correspond."}</p>`}`;
  }
  var pageFilter = "all";
  var setAgendaFilter = (f) => {
    pageFilter = f;
  };
  function renderAgendaPage() {
    return `
    <h2 class="section-title">Agenda de l'ann\xE9e</h2>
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
  var feteRow = (r) => `<li><button class="agenda-item agenda-item--fete" data-ritual="${esc(r.id)}">
    <span class="agenda-item__when">${esc(r.when)}</span>
    <span class="pick__name">\u{1F389} ${esc(r.name)}</span>
    <span class="pick__meta">F\xEAte am\xE9ricaine \xB7 comment la vivre</span>
  </button></li>`;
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
    ${isReco(e) ? `<span class="badges">${recoBadge(e)}</span>` : ""}
    <span class="pick__meta">${esc([SHORT[e.kind] || e.kind, e.zone !== "Partout" ? hoodsOf(e, "event")[0]?.[0] || e.zone.replace(" (103 St)", "") : "Toute la ville", e.free ? "Gratuit" : ""].filter(Boolean).join(" \xB7 "))}</span>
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
    <div class="badges">${recoToggle(e)}${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : ""}${gfBadge(e)}</div>
    <p class="sheet__desc">${esc(e.desc)}</p>
    <div class="facts">
      ${fact("Quand", `<strong>${esc(whenLine(e, n))}</strong>${dates.filter((x) => x !== whenLine(e, n)).map((x) => `<br>${esc(x)}`).join("")}<br><div class="hint">${bullets(e.pattern)}</div>`)}
      ${fact("O\xF9", bullets(e.where))}
      ${fact("Prix", bullets(e.price))}
      ${fact("Sans gluten", bullets(e.gfNote))}
      ${fact("Le bon plan", bullets(e.tip))}
    </div>
    <div class="btn-row">
      <button class="btn btn--small wish-btn" data-wish aria-pressed="${wished(e.id)}">${wished(e.id) ? "\u2661 Dans mes envies" : "\u2661 Envie d'y aller"}</button>
      <button class="btn btn--primary btn--small" data-ics>\u{1F4C5} Je le cale</button>
      ${e.address ? `<a class="btn btn--ghost btn--small" href="${esc(mapsUrl(e.address))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire</a>` : ""}
      ${url ? `<a class="btn btn--ghost btn--small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Site et programme</a>` : ""}
    </div>
    ${n.confirmed ? "" : `<p class="hint">Les dates de la prochaine \xE9dition sont publi\xE9es en g\xE9n\xE9ral quelques semaines avant : le lien ci-dessus les donne d\xE8s qu'elles sortent.</p>`}
    ${back2 ? `<button class="btn btn--ghost btn--small" data-back>\u2190 Retour \xE0 l'agenda</button>` : ""}`,
      (ev) => {
        const rc = ev.target.closest("[data-reco]");
        if (rc) {
          setRecoOff(id, rc.dataset.reco === "off");
          return openEvent(id, back2);
        }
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
    root.querySelectorAll(".strip [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
  }
  function renderEventWishes() {
    const list2 = events().filter((e) => wished(e.id)).map((e) => ({ e, n: nextEdition(e) })).sort((a, b) => a.n.sort - b.n.sort);
    return `
      <h4 class="carnet__sub">\xC9v\xE9nements not\xE9s${list2.length ? ` (${list2.length})` : ""}</h4>
      ${list2.length ? `<ul class="agenda-list">${list2.map(({ e, n }) => `<li><button class="agenda-item" data-event="${esc(e.id)}">
        <span class="agenda-item__when">${esc(whenLine(e, n))}</span><span class="pick__name">${esc(e.name)}</span></button></li>`).join("")}</ul>` : `<p class="hint">Touche \xAB \u2661 Envie d'y aller \xBB sur un \xE9v\xE9nement (Accueil : Cette semaine, \xC0 venir) pour le retrouver ici.</p>`}`;
  }
  function bindEventWishes(root, rerender2) {
    root.querySelectorAll(".agenda-list [data-event]").forEach((b) => b.onclick = () => openEvent(b.dataset.event));
    onWishChange = rerender2;
  }

  // js/rubriques.js
  var has2 = (p, t) => (p.tags || []).includes(t);
  var type = (p, ...list2) => list2.includes(p.placeType);
  var cat = (p, ...list2) => list2.includes(p.category);
  var FOOD = ["service", "gf", "cuisine", "placeType", "zone", "walk", "season", "country", "status"];
  var PLACES = ["placeType", "zone", "season", "country", "status"];
  var FAMILIES = [
    { id: "sortir", title: "Sortir", color: "hibiscus" },
    { id: "decouvrir", title: "D\xE9couvrir", color: "jade" },
    { id: "vivre", title: "Vivre ici", color: "marigold" },
    { id: "soin", title: "Prendre soin de moi", color: "indigo" },
    { id: "visite", title: "J'ai de la visite", color: "papaya" }
  ];
  var RUBRIQUES = [
    {
      id: "bons-plans",
      fam: "sortir",
      title: "Bons plans new-yorkais",
      groups: PLACES,
      match: (p) => has2(p, "Bon plan new-yorkais") || cat(p, "Comme une New-Yorkaise")
    },
    {
      id: "manger",
      fam: "sortir",
      title: "Manger & boire",
      groups: FOOD,
      match: (p) => cat(p, "Restaurants & Caf\xE9s") || type(p, "Caf\xE9", "Boulangerie & p\xE2tisserie")
    },
    {
      id: "soir",
      fam: "sortir",
      title: "Sortir le soir",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Danse & Musique") && !type(p, "Gospel (culte du dimanche)") || type(p, "Bar musical", "Bar \xE0 cocktails", "Bar", "Bar \xE0 vin", "Stand-up & com\xE9die", "Sc\xE8ne ouverte & r\xE9cits")
    },
    {
      id: "hiphop",
      fam: "sortir",
      title: "Hip-hop & R&B",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => has2(p, "Hip-hop & R&B")
    },
    {
      id: "spectacles",
      fam: "sortir",
      title: "Spectacles",
      lede: "Loteries et places \xAB rush \xBB pour payer moins : cocher les loteries le matin, tenter TKTS l'apr\xE8s-midi.",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Th\xE9\xE2tre & Spectacles")
    },
    {
      id: "cinema",
      fam: "sortir",
      title: "Cin\xE9ma",
      groups: ["zone", "country", "status"],
      match: (p) => cat(p, "Cin\xE9ma")
    },
    {
      id: "sport",
      fam: "sortir",
      title: "Voir un match",
      groups: ["placeType", "zone", "season", "country", "status"],
      match: (p) => cat(p, "Sport") && !type(p, "Course \xE0 pied")
    },
    {
      id: "musees",
      fam: "decouvrir",
      title: "Mus\xE9es & art",
      lede: "La carte IDNYC ouvre une trentaine de mus\xE9es gratuitement.",
      groups: PLACES,
      match: (p) => cat(p, "Mus\xE9es & Art")
    },
    {
      id: "balades",
      fam: "decouvrir",
      title: "Balades",
      walks: true,
      groups: ["zone", "placeType", "season", "country", "status"],
      match: (p) => cat(p, "Balades & Plages")
    },
    {
      id: "parcs",
      fam: "decouvrir",
      title: "Parcs & plages",
      groups: PLACES,
      match: (p) => type(p, "Parc & jardin", "Plage", "Central Park", "Pique-nique", "Activit\xE9 en plein air")
    },
    {
      id: "escapades",
      fam: "decouvrir",
      title: "Escapades d'un \xE0 trois jours",
      groups: ["placeType", "season", "country", "status"],
      match: (p) => cat(p, "Escapades d'un jour")
    },
    { id: "voyage", fam: "decouvrir", title: "Voyage", voyage: true },
    {
      id: "courses",
      fam: "vivre",
      title: "Pratique",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Pratique") || (cat(p, "Courses & Monde") && !type(p, "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine") || type(p, "March\xE9 & \xE9picerie", "\xC9picerie fine", "Supermarch\xE9")) && !type(p, "March\xE9 fermier", "March\xE9 couvert") && p.id !== "r011"
    },
    {
      id: "marches",
      fam: "vivre",
      title: "March\xE9s fermiers",
      groups: ["zone", "season", "country", "status"],
      match: (p) => type(p, "March\xE9 fermier", "March\xE9 couvert") || p.id === "r011"
    },
    {
      id: "shopping",
      fam: "vivre",
      title: "Shopping",
      groups: PLACES,
      match: (p) => cat(p, "Librairies, Papeterie & Cadeaux") || type(p, "Friperie & vintage", "D\xE9guisements", "March\xE9 aux puces", "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine")
    },
    { id: "travail", fam: "vivre", title: "Productivit\xE9", guide: "travail", kw: "productivit\xE9 travail organisation eisenhower pareto concentration procrastination m\xE9moire r\xE9vision" },
    {
      id: "travailler",
      fam: "vivre",
      title: "Travailler dehors",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Travailler") || has2(p, "Travailler")
    },
    { id: "anglais", fam: "vivre", title: "Anglais", english: true },
    {
      id: "rencontres",
      fam: "vivre",
      title: "Rencontres",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Rencontres") || has2(p, "Rencontres")
    },
    { id: "actu", fam: "vivre", title: "L'actu en 3 minutes", guide: "actu", kw: "actualit\xE9 actualit\xE9s infos news politique pr\xE9sidentielle 2027 \xE9lection candidats france monde sciences d\xE9bat" },
    { id: "conversation", fam: "vivre", title: "L'art de la conversation", guide: "conversation", kw: "conversation small talk parler inconnus aborder relance questions compliment actualit\xE9 newsletter sujets de conversation" },
    {
      id: "bien-etre",
      fam: "soin",
      title: "Bien-\xEAtre",
      groups: PLACES,
      match: (p) => cat(p, "Spas & Piscines") || type(p, "Appli bon plan")
    },
    // v2.62 : la page Yoga quitte la barre du bas (remplacée par Ma boussole) et devient une rubrique de Soin.
    { id: "yoga", fam: "soin", title: "Yoga et sport \xE0 la maison", href: "#yoga", kw: "yoga pilates cardio sport maison s\xE9ance vid\xE9o \xE9tirements" },
    { id: "boussole", fam: "soin", title: "Ma boussole", lede: "Tout reste sur ce t\xE9l\xE9phone.", guide: "boussole", kw: "humeur m\xE9t\xE9o \xE9motions r\xEAves objectifs woop d\xE9fi du jour exercices outils dire non compliment affirmer oser pages du matin artist way artist date cr\xE9ativit\xE9 \xE9crire affirmation de soi confiance estime bonheur gratitude dire non oser" },
    { id: "lire", fam: "soin", title: "Lire", guide: "lire", kw: "livres roman lecture biblioth\xE8que best-sellers jeunesse enfants litt\xE9rature jeunesse" },
    { id: "dormir", fam: "soin", title: "Dormir", guide: "dormir", kw: "sommeil dormir rythme circadien horloge interne horaires r\xE9gularit\xE9 rep\xE8res lever coucher r\xEAves cauchemars m\xE9moire sieste insomnie" },
    {
      id: "beaute",
      fam: "soin",
      title: "Beaut\xE9",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => cat(p, "Beaut\xE9")
    },
    {
      id: "cours",
      fam: "soin",
      title: "Sport et activit\xE9s",
      groups: PLACES,
      match: (p) => cat(p, "Cours & Ateliers") || type(p, "Corps & f\xE9minisme", "Histoire des femmes", "Course \xE0 pied")
    },
    /* ---- J'ai de la visite : pour les amis de passage, 3 rubriques (v2.52) ----
       Fusionnées : « Au fil des saisons » et « À conseiller aux amis » dans le programme,
       « Balades architecturales » dans les quartiers, les comédies musicales dans Spectacles,
       les marchés fermiers dans Vivre ici. Anciennes adresses : voir MERGED. */
    { id: "dix-jours", fam: "visite", title: "Guide des visiteurs", visite: "programme" },
    {
      id: "monuments",
      fam: "visite",
      title: "Monuments & visites",
      groups: ["placeType", "zone", "country", "status"],
      match: (p) => has2(p, "Incontournable") && !cat(p, "Restaurants & Caf\xE9s", "Sport") && !type(p, "Com\xE9die musicale", "March\xE9 fermier", "March\xE9 couvert", "March\xE9 & \xE9picerie", "March\xE9 aux puces", "Billets & loteries", "\xC9picerie fine")
    },
    { id: "quartiers", fam: "visite", title: "Quartiers & balades", visite: "quartiers" }
  ];
  for (const r of RUBRIQUES) {
    if (!r.match || r.fam === "visite") continue;
    const m = r.match;
    r.match = (p) => !has2(p, "Pour les amis") && m(p);
  }
  for (const r of RUBRIQUES) {
    if (!r.groups) continue;
    r.groups = [.../* @__PURE__ */ new Set(["when", ...r.groups.filter((g) => g !== "status"), "price", "trip", ...r.groups.includes("status") ? ["status"] : []])];
  }
  var rubrique = (id) => RUBRIQUES.find((r) => r.id === id);
  var MERGED = { "comedies-musicales": "spectacles", saisons: "dix-jours", "pour-amis": "dix-jours", "balades-archi": "quartiers" };
  var LOOK = {
    "bons-plans": ["\u{1F5FD}", "Gospel, stand-up, petits secrets d'ici"],
    manger: ["\u{1F35C}", "Restos, caf\xE9s, brunchs, sans gluten"],
    soir: ["\u{1F3B7}", "Jazz, salsa, bars musicaux"],
    hiphop: ["\u{1F3A4}", "Danser, battles, cours adultes"],
    spectacles: ["\u{1F3AD}", "Th\xE9\xE2tre, com\xE9dies musicales, op\xE9ra, loteries"],
    cinema: ["\u{1F3AC}", "Salles de quartier, 35 mm, festivals"],
    sport: ["\u{1F3C0}", "Basket, baseball, places pas ch\xE8res"],
    musees: ["\u{1F5BC}\uFE0F", "Mus\xE9es, galeries, carte IDNYC"],
    balades: ["\u{1F6B6}\u200D\u2640\uFE0F", "\xC0 pied, \xE0 v\xE9lo, en ferry"],
    parcs: ["\u{1F333}", "Central Park, jardins, plages"],
    escapades: ["\u{1F686}", "En train ou en bus, sans voiture"],
    voyage: ["\u2708\uFE0F", "O\xF9 partir au soleil, ma valise"],
    lire: ["\u{1F4DA}", "Romans en anglais et en fran\xE7ais, jeunesse"],
    travail: ["\u{1F5C2}\uFE0F", "S'organiser, se concentrer, retenir"],
    dormir: ["\u{1F319}", "Ma journ\xE9e, horloge, r\xEAves"],
    yoga: ["\u{1F9D8}", "Yoga, pilates, cardio en vid\xE9o"],
    boussole: ["\u{1F9ED}", "S'affirmer, oser, petits bonheurs"],
    fetes: ["\u{1F389}", "Les f\xEAtes am\xE9ricaines, mois par mois"],
    courses: ["\u{1F6D2}", "Courses, pharmacies, poste, pressing, cl\xE9s"],
    marches: ["\u{1F955}", "Greenmarkets, jour par jour"],
    anglais: ["\u{1F4AC}", "Flashcards B2 \xE0 C2"],
    travailler: ["\u{1F4BB}", "Caf\xE9s et biblioth\xE8ques, wifi, prises"],
    "bien-etre": ["\u{1F486}\u200D\u2640\uFE0F", "Massages, spas, bains, piscines"],
    beaute: ["\u{1F485}", "Manucure, coiffure, \xE9pilation"],
    rencontres: ["\u{1F91D}", "Amiti\xE9s, langues, lecture ; amour \xE0 part"],
    actu: ["\u{1F5DE}\uFE0F", "L'essentiel de la semaine, la pr\xE9sidentielle"],
    conversation: ["\u{1F5E3}\uFE0F", "Ce que dit la recherche, sujets du moment"],
    cours: ["\u{1F3A8}", "Course, boxe, danse, th\xE9\xE2tre, art"],
    shopping: ["\u{1F6CD}\uFE0F", "Friperies, librairies, d\xE9co"],
    "dix-jours": ["\u{1F5FA}\uFE0F", "Coche, le guide se compose"],
    monuments: ["\u{1F3D9}\uFE0F", "Prix, r\xE9servations, heures creuses"],
    quartiers: ["\u{1F9ED}", "Les quartiers, puis les balades"]
  };
  function renderGrid() {
    return `
    <section class="rublist" aria-labelledby="rublist-title">
      <h2 class="section-title" id="rublist-title">Mes rubriques</h2>
      ${FAMILIES.map((f) => `
        <section class="homefam rublist--${f.color}" id="fam-${f.id}" aria-labelledby="fam-${f.id}-t">
          <h3 class="homefam__title" id="fam-${f.id}-t">${esc(f.title)}</h3>${f.note ? `<p class="homefam__note">${esc(f.note)}</p>` : ""}
          <div class="homegrid">
          ${RUBRIQUES.filter((r) => r.fam === f.id).map((r) => {
      const [icon, short] = LOOK[r.id] || ["\u2022", ""];
      return `<a class="hometile" href="${r.href || `#r-${r.id}`}" data-rub="${r.id}" ${short ? `` : ""}>
              <span class="hometile__icon" aria-hidden="true">${icon}</span>
              <span class="hometile__name">${esc(r.title)}</span>${short ? `<span class="hometile__short">${esc(short)}</span>` : ""}
            </a>`;
    }).join("")}
          </div>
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
  var backTarget = null;
  function setBackTarget(t) {
    backTarget = t;
  }
  function renderBackButton(fallbackHome) {
    if (backTarget) return `<button type="button" class="backbtn" data-goback aria-label="Retour \xE0 ${esc(backTarget.label)}"><span class="backbtn__arrow" aria-hidden="true">\u2039</span><span class="backbtn__label">${esc(backTarget.label)}</span></button>`;
    return fallbackHome ? `<a class="backbtn" href="#accueil" aria-label="Retour \xE0 l'accueil"><span class="backbtn__arrow" aria-hidden="true">\u2039</span><span class="backbtn__label">Accueil</span></a>` : "";
  }
  function renderRubStrip(current3) {
    return `<nav class="rubstrip" aria-label="Rubriques">
    ${renderBackButton(true)}
    <div class="rubstrip__row">
    ${RUBRIQUES.map((r) => `<a class="chip rubstrip__chip" href="${r.href || `#r-${r.id}`}" data-rub="${r.id}" ${r.id === current3 ? 'aria-current="page"' : ""}>${esc(r.title)}</a>`).join("")}
    </div>
  </nav>`;
  }
  function revealCurrent(root) {
    const row2 = root.querySelector(".rubstrip__row");
    const cur = row2?.querySelector('[aria-current="page"]');
    if (cur) row2.scrollLeft = cur.offsetLeft - row2.offsetLeft - (row2.clientWidth - cur.offsetWidth) / 2;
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
    const pls = (r.places || []).map((pid) => ref.places.find((p) => p.id === pid)).filter((p) => p && !isBad(p.id));
    return `
    <span class="kicker">F\xEAtes & rituels \xB7 ${esc(r.when)}</span>
    <h2 id="sheet-title">${esc(r.name)}</h2>
    <p class="sheet__desc">${esc(r.desc)}</p>
    ${r.tips?.length ? `<div class="fact"><div class="fact__label">Comment le vivre</div><ul class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${evs.length ? `<div class="fact"><div class="fact__label">\xC0 l'agenda</div>${evs.map((e) => `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta">${esc(nextEdition(e).label || "")}</span></button>`).join("")}</div>` : ""}
    ${pls.length ? `<div class="fact"><div class="fact__label">Adresses</div>${pls.map((p) => `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta">${esc(hoodLabel(p))}</span></button>`).join("")}</div>` : ""}
    <p class="hint">Mois : ${r.months.map((x) => MONTHS2[x - 1]).join(", ")}.</p>`;
  }

  // js/envies.js
  var SKIP = /* @__PURE__ */ new Set(["Billets & loteries", "Supermarch\xE9", "Supermarch\xE9 pas cher", "Supermarch\xE9 bio", "Pharmacie & droguerie", "Grand magasin", "D\xE9co & maison", "Ustensiles de cuisine", "Poste & colis", "Clinique sans rendez-vous", "Urgences de l'h\xF4pital", "Banque & distributeur", "Pressing & retouches", "Cordonnier & cl\xE9s", "Quincaillerie", "R\xE9paration de t\xE9l\xE9phone", "Papeterie & impression", "Opticien", "Fleuriste"]);
  var done = (p) => Boolean(peek(p.id)?.done);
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
    const list2 = allPlaces().filter((p) => !p.isMine && !SKIP.has(p.placeType) && !(p.tags || []).includes("Pour les amis") && (p.seasons?.includes(s) || !p.seasons?.length && SEASON_TYPES[s].includes(p.placeType)));
    const strict = list2.filter((p) => p.seasons?.includes(s));
    return { s, list: strict.sort((a, b) => a.name.localeCompare(b.name, "fr")) };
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
    return list2.map((x) => [rnd(), x]).sort((p, q2) => p[0] - q2[0]).map((x) => x[1]);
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
    <h3 class="strip__title">Trois id\xE9es pour la semaine</h3>
    <div class="week__list">${picks2.map(({ k, p }) => `
      <div class="week__item">
        <button class="pick" data-open="${esc(p.id)}">
          <span class="kicker">${esc(k)} \xB7 ${esc(p.cuisine || p.placeType || p.category)}</span>
          <span class="pick__name">${esc(p.name)}</span>
          <span class="pick__meta">${esc([hoodLabel(p), walkLabel(p)].filter(Boolean).join(" \xB7 "))}</span>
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
  var agTab = null;
  var DAY = 864e5;
  function panelHtml(id) {
    const { now, soon } = agendaLists();
    const t0 = /* @__PURE__ */ new Date();
    t0.setHours(12, 0, 0, 0);
    const inDays = ({ n }) => (n.sort - t0) / DAY;
    if (id === "week") {
      const evs = [...now, ...soon.filter((x) => inDays(x) <= 7)];
      return `<div class="strip" role="list" aria-label="\xC9v\xE9nements de la semaine">${evs.map(eventChip).join("") || `<p class="hint">Rien d'annonc\xE9 cette semaine : \xAB \xC0 venir \xBB montre la suite.</p>`}</div>`;
    }
    if (id === "soon") {
      const evs = soon.filter((x) => inDays(x) > 7);
      return `<div class="strip" role="list" aria-label="\xC9v\xE9nements des semaines qui viennent">${evs.map(eventChip).join("") || `<p class="hint">Rien d'annonc\xE9 dans les semaines qui viennent : l'agenda de l'ann\xE9e montre la suite.</p>`}</div>
      `;
    }
    const { s, list: list2 } = seasonal();
    return `<div class="strip" role="list" aria-label="De saison, ${esc(s.toLowerCase())}">${list2.map((p) => `
      <button class="strip__item" role="listitem" data-open="${esc(p.id)}">
        <span class="strip__name">${esc(p.name)}</span>
        <span class="strip__meta">${p.country ? flagSvg(p.country, "flag flag--chip") : ""}${esc(p.cuisine || p.placeType || p.category)}</span>
      </button>`).join("")}</div>`;
  }
  var SHORTCUTS = [
    ["week", "Cette semaine", "Tout ce qui se passe", "marigold"],
    ["soon", "\xC0 venir", "Les prochaines semaines", "hibiscus"],
    ["season", "De saison", "Ce qui se vit maintenant", "jade"]
  ];
  var panelInner = () => agTab ? `${panelHtml(agTab)}
      <button type="button" class="linklike homeshort__up" data-part="homeshort">\u2191 Revenir aux encadr\xE9s</button>` : "";
  function renderShortcuts() {
    return `
    <section class="homeshort ${agTab ? "is-open" : ""}" id="homeshort" aria-label="Raccourcis">
      <div class="envies__grid">
        ${SHORTCUTS.map(([id, t, sub, c]) => `<button class="envie envie--${c}" aria-expanded="${id === agTab}" aria-controls="hs-panel" data-agtab="${id}"><span class="envie__t">${esc(t)}</span><span class="envie__s">${esc(sub)}</span></button>`).join("")}
        <button class="envie envie--indigo envie--go" data-part="rublist-title"><span class="envie__t">Rubriques <span aria-hidden="true">\u2193</span></span><span class="envie__s">Toutes les rubriques, plus bas</span></button>
      </div>
      <div class="homeshort__panel ${agTab ? `homeshort__panel--${SHORTCUTS.find(([x]) => x === agTab)[3]}` : ""}" id="hs-panel" ${agTab ? "" : "hidden"}>${panelInner()}</div>
      <a class="btn agenda-all" href="#agenda">\u{1F4C5} Tout l'agenda de l'ann\xE9e <span aria-hidden="true">\u2192</span></a>
    </section>`;
  }
  function selectTab(root, id) {
    agTab = agTab === id ? null : id;
    root.classList.toggle("is-open", Boolean(agTab));
    root.querySelectorAll("[data-agtab]").forEach((t) => t.setAttribute("aria-expanded", t.dataset.agtab === agTab));
    const panel = root.querySelector("#hs-panel");
    panel.hidden = !agTab;
    panel.className = `homeshort__panel ${agTab ? `homeshort__panel--${SHORTCUTS.find(([x]) => x === agTab)[3]}` : ""}`;
    panel.innerHTML = panelInner();
    bindAgenda(root);
  }
  function renderPassport() {
    const all = allPlaces();
    const doneList = all.filter(done);
    const { boros } = hoodCounts(all);
    const hoodsDone = new Map(BOROS.map((b) => [b, /* @__PURE__ */ new Set()]));
    for (const p of doneList) for (const [h, b] of hoodsOf(p)) if (h && hoodsDone.has(b)) hoodsDone.get(b).add(h);
    const stamps = BOROS.filter((b) => boros.get(b).hoods.size).map((b) => {
      const got = [...hoodsDone.get(b)].sort((x, y) => x.localeCompare(y, "fr"));
      return `<div class="stamp ${got.length ? "is-inked" : ""}">
      <span class="stamp__name">${esc(b)} \xB7 ${got.length}/${boros.get(b).hoods.size}</span>
      ${got.length ? `<span class="stamp__places">${got.map(esc).join(" \xB7 ")}</span>` : ""}
    </div>`;
    }).join("");
    const codesOf = (p) => p.country === "INTL" ? [] : countryCodes(p.country).filter((c) => c !== "US");
    const countries = [...new Set(ref.places.flatMap(codesOf))];
    const flags = countries.map((c) => {
      const got = doneList.some((p) => codesOf(p).includes(c));
      return `<span class="passport__flag ${got ? "is-inked" : ""}" >${flagSvg(c)}<small>${esc(COUNTRIES[c]?.name || c)}</small></span>`;
    }).join("");
    const zonesDone = [...hoodsDone.values()].reduce((n, x) => n + x.size, 0);
    const zonesAll = [...boros.values()].reduce((n, x) => n + x.hoods.size, 0);
    const flagsDone = countries.filter((c) => doneList.some((p) => codesOf(p).includes(c))).length;
    return `
    <details class="passport">
      <summary>Passeport de New York \xB7 ${zonesDone} quartier${zonesDone > 1 ? "s" : ""} sur ${zonesAll}, ${flagsDone} pays \xE0 table</summary>
      <p class="hint">Un quartier s'allume quand tu notes \xAB J'y suis all\xE9e \xBB sur une de ses adresses.</p>
      <div class="stamps">${stamps}</div>
      <h3>Le tour du monde \xE0 table</h3>
      <div class="passport__flags">${flags}</div>
    </details>`;
  }
  function bindEnvies(root) {
    bindAgenda(root);
    const box = root.querySelector(".homeshort");
    if (!box) return;
    box.addEventListener("click", (e) => {
      const t = e.target.closest("[data-agtab]");
      if (t) return selectTab(box, t.dataset.agtab);
      const pl = e.target.closest("[data-plan]");
      if (pl) return plan(pl.dataset.plan);
      if (e.target.closest("[data-week-again]")) {
        weekShift += 1;
        box.querySelector("#week").outerHTML = renderWeek();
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
    ["courses", "\u{1F6D2} Courses, pharmacie", (p) => inRub("courses")(p) && p.category !== "Pratique"],
    ["medecin", "\u{1FA7A} M\xE9decin, urgences", (p) => ["Clinique sans rendez-vous", "Urgences de l'h\xF4pital"].includes(p.placeType)],
    ["pratique", "\u{1F9F0} Pratique", (p) => p.category === "Pratique" && !["Clinique sans rendez-vous", "Urgences de l'h\xF4pital"].includes(p.placeType)],
    ["cours", "\u{1F3A8} Cours, atelier", inRub("cours")],
    ["travail", "\u{1F4BB} Travailler dehors", inRub("travailler")],
    ["rencontres", "\u{1F91D} Rencontres", inRub("rencontres")]
  ];
  var DAYS = { lun: 0, mar: 1, mer: 2, jeu: 3, ven: 4, sam: 5, dim: 6 };
  var DAY2 = "(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?)\\.?(?![a-z\xE9\xFB])";
  var DAYS_PART = `(?:tous les jours|tlj|7 ?j ?/ ?7|${DAY2}(?:\\s*(?:-|&|et|,|au)\\s*${DAY2})*)`;
  var TIME = "(\\d{1,2})h(\\d{2})?|(minuit|midi)";
  var SEG = new RegExp(`(${DAYS_PART})\\s*[,:]?\\s*(?:de\\s+)?(?:${TIME})\\s*(?:-|\xE0)\\s*(?:${TIME})`, "gi");
  var CLOSED = new RegExp(`ferm[\xE9e]s?\\s+(?:le\\s+)?(${DAY2}(?:\\s*(?:-|&|et|,)\\s*${DAY2})*)`, "gi");
  var DAY_TOKEN = new RegExp(`(${DAY2})(?:\\s*(-|au)\\s*(${DAY2}))?`, "gi");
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
  var OUTDOOR2 = ["Parc & jardin", "Central Park", "Pique-nique", "Balade & itin\xE9raire", "Quartier & rue", "Point de vue", "Plage", "Activit\xE9 en plein air"];
  function typeRule(p, wd, mom) {
    const t = p.placeType, day3 = ["matin", "midi", "aprem"].includes(mom);
    if (OUTDOOR2.includes(t)) return day3 ? "en journ\xE9e, acc\xE8s libre" : null;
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
  var has3 = (p, ...t) => (p.tags || []).some((x) => t.includes(x));
  var solo = (p) => has3(p, "Seule", "Cocon", "Travailler") || SOLO_TYPES.includes(p.placeType) || p.category === "Cours & Ateliers" || p.category === "Cin\xE9ma" || p.category === "Travailler";
  var friends = (p) => has3(p, "Entre amies", "Entre amis", "Amis en visite", "Amis de passage", "Soir\xE9e") || FRIENDS_TYPES.includes(p.placeType) || (p.services || []).some((x) => x === "Resto" || x === "Bar" || x === "Brunch");
  var noBooking = (p) => NO_BOOKING.test(p.booking || "") && !MUST_BOOK.test(p.booking || "");
  function keep(p, { zone = "all", price = "all", trip = "all", inout = "all", who = "all", nobook = false, eat = false }) {
    if (inout === "in" && p.shelter !== "abri") return false;
    if (inout === "out" && !["dehors", "mixte"].includes(p.shelter) && !p.outdoor) return false;
    if (who === "solo" && !solo(p)) return false;
    if (who === "friends" && !friends(p)) return false;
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
    const day3 = nextDays2()[Number(dayIdx)];
    if (!day3) return { level: "open" };
    if (p.seasons?.length && !p.seasons.includes(currentSeason(day3.date))) return { level: "closed" };
    if (mom && mom !== "all") return availability(p, day3.wd, mom);
    let best = { level: "closed" };
    for (const [k] of MOMENTS.slice(0, 4)) {
      const a = availability(p, day3.wd, k);
      if (RANK[a.level] > RANK[best.level]) best = a;
      if (best.level === "open") break;
    }
    return best;
  }
  function eventsOn(dayIdx) {
    const day3 = nextDays2()[Number(dayIdx)];
    if (!day3) return [];
    const d = day3.date, iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
    walk: { label: "\xC0 pied", options: [["all", "Peu importe"], ["5", "\u2264 5 min"], ["10", "\u2264 10 min"], ["15", "\u2264 15 min"]] },
    season: { label: "Saison", options: [["all", "Toute l'ann\xE9e"], ...SEASONS.map((s) => [s, s])] },
    /* v2.24 : « Affiner » (venus de « Quel jour, quelle heure ? ») */
    price: { label: "Prix", lazy: () => PRICES },
    trip: { label: "Trajet (estim\xE9)", lazy: () => TRIPS },
    inout: { label: "\xC0 l'abri ou dehors", options: [["all", "Peu importe"], ["in", "\u2614 \xC0 l'abri"], ["out", "\u{1F33F} Dehors"]] },
    who: { label: "Avec qui", options: [["all", "Peu importe"], ["solo", "Seule"], ["friends", "Avec des amis"]] },
    status: {
      label: "Mon carnet",
      options: [["all", "Tous"], ["todo", "\xC0 faire"], ["done", "J'y suis all\xE9e"], ["five", "5 \xE9toiles"], ["mine", "Ajout\xE9es par moi"], ["photo", "Avec photo"]]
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
    return { q: "", service: "all", gf: "all", zone: "all", category: "all", cuisine: "all", placeType: "all", country: "all", walk: "all", season: "all", status: "all", kind: "all", day: "all", mom: "all", whats: [], prices: [], price: "all", trip: "all", inout: "all", who: "all", nobook: false, unsure: false, reco: false, fav: false, wish: false, rain: false, openNow: false, free: false, canEat: false, open: false, view: "list" };
  }
  var norm2 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function applyFilters(places, f) {
    const q2 = norm2(f.q);
    return places.filter((p) => {
      const mine2 = peek(p.id);
      if (f.service && f.service !== "all" && !(p.services || []).includes(f.service)) return false;
      if (f.gf !== "all" && p.gf !== f.gf) return false;
      if (f.zone !== "all" && !matchHood(p, f.zone)) return false;
      if (f.category !== "all" && p.category !== f.category) return false;
      if (f.cuisine !== "all" && p.cuisine !== f.cuisine) return false;
      if (f.placeType !== "all" && p.placeType !== f.placeType) return false;
      if (f.country && f.country !== "all" && !filterCountries(p.country).some(([c]) => c === f.country)) return false;
      if (f.walk !== "all" && !(walkOf(p)?.min <= Number(f.walk))) return false;
      if (f.season !== "all" && p.seasons?.length && !p.seasons.includes(f.season)) return false;
      const reco = f.reco && recosShown();
      if ((reco || f.fav || f.wish) && !(reco && isReco(p) || f.fav && isFav(p.id) || f.wish && isWish(p.id))) return false;
      if (f.rain && p.shelter !== "abri") return false;
      if (f.free && !f.prices?.length && !isFree(p)) return false;
      if (f.canEat && !canEat(p)) return false;
      if (f.openNow && isOpenNow(p) !== true) return false;
      if (f.prices?.length && !(f.free && isFree(p))) {
        const pf = p.priceFlags || {};
        if (!p.price || pf.max == null) return false;
        const lo = Math.max(1, pf.min ?? 1);
        if (!f.prices.some((l) => l >= lo && l <= pf.max)) return false;
      }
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
          if (mine2?.done) return false;
          break;
        case "done":
          if (!mine2?.done) return false;
          break;
        case "five":
          if (mine2?.rating !== 5) return false;
          break;
        case "mine":
          if (!p.isMine) return false;
          break;
        case "photo":
          if (!mine2?.photos?.length) return false;
          break;
      }
      if (q2) {
        const hay = norm2([p.name, p.zone, hoodLabel(p), p.category, (p.services || []).join(" "), p.cuisine, p.placeType, p.address, p.about, p.desc, (p.tags || []).filter((t) => t !== PRE_FAV).join(" "), (p.plan || []).join(" "), mine2?.note].join(" ")) + " " + keywords(p);
        if (!q2.split(/\s+/).every((w) => hasWord(hay, w))) return false;
      }
      return true;
    });
  }
  var PRACTICAL = [
    ["free", "Gratuit"],
    ["nobook", "Sans r\xE9servation"],
    ["canEat", "Sans gluten s\xFBr"]
  ];
  var PAIRS = { inout: [["in", "\u2614 \xC0 l'abri"], ["out", "\u{1F33F} Dehors"]], who: [["solo", "Seule"], ["friends", "Avec des amis"]] };
  var shortDay = (d, i) => i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : d.label.replace(/^([A-Za-zéû]{3})[a-zéû]*/, "$1.");
  var chip = (attrs, label, on2) => `<button class="chip" ${attrs} aria-pressed="${on2}">${esc(label)}</button>`;
  var labelOf = (g, v, places) => (options(g, places).find(([x]) => x === v) || [v, v])[1];
  var practicalFor = (groups) => PRACTICAL.filter(([k]) => (k !== "canEat" || groups.includes("gf")) && (k !== "free" || !groups.includes("price")));
  var SECONDARY = (groups) => groups.filter((g) => GROUPS[g] && !(g in PAIRS) && g !== "zone" && g !== "price");
  var PILL = {
    zone: (l) => l,
    placeType: (l) => l,
    cuisine: (l) => l,
    country: (l) => l,
    season: (l) => l,
    trip: (l) => `Trajet ${l}`,
    price: (l) => l,
    walk: (l) => l === "\u2264 15 min" ? "\u{1F4CD} Pr\xE8s de chez moi" : `\xC0 pied ${l}`,
    gf: (l) => l,
    service: (l) => l
  };
  var SHORTCUTS2 = [
    [`data-quick="reco"`, "\u2605 Recos", (f) => !!f.reco && recosShown(), "chip--home"],
    [`data-quick="fav"`, "\u2665 Favoris", (f) => !!f.fav, "chip--fav"],
    [`data-quick="wish"`, "\u2661 Mes envies", (f) => !!f.wish, "chip--wish"],
    [`data-filter="status" data-value="done"`, "\u2713 J'y suis all\xE9e", (f) => f.status === "done", ""],
    [`data-filter="status" data-value="todo"`, "Jamais test\xE9", (f) => f.status === "todo", ""],
    [`data-filter="walk" data-value="15" title="\xC0 15 min au plus \xE0 pied, du plus proche au plus loin"`, "\u{1F4CD} Pr\xE8s de chez moi", (f) => f.walk === "15", ""],
    [`data-now`, "\u23F1 Maintenant", (f) => !!f.openNow, ""]
  ];
  var inQuick = (g, f) => g === "walk" && f.walk === "15" || g === "status" && (f.status === "done" || f.status === "todo");
  var quickCount = (f) => SHORTCUTS2.filter(([, , on2]) => on2(f)).length;
  var shortcuts = () => SHORTCUTS2.filter(([a]) => a !== `data-quick="reco"` || recosShown());
  var quickRow = (f, only = null) => `<div class="row quickrow" role="group" aria-label="Raccourcis">
      ${shortcuts().filter(([a]) => !only || only.some((k) => a.includes(k))).map(([a, l, on2, c]) => `<button class="chip${c ? ` ${c}` : ""}" ${a} aria-pressed="${on2(f)}">${esc(l)}</button>`).join("")}
    </div>${f.openNow ? `<p class="hint quickrow__hint">Maintenant : ouvert \xE0 ${nyClock()}, heure de New York</p>` : ""}${f.walk !== "all" && (!only || only.includes("walk")) ? `<p class="hint quickrow__hint">${ownStart() ? `\xC0 pied depuis chez toi \xB7 <button type="button" class="linklike" data-start="reset">Oublier ce point</button>` : `\xC0 pied depuis ${FROM} \xB7 <button type="button" class="linklike" data-start="here">Je suis chez moi : compter d'ici</button>`}</p>` : ""}`;
  function activeCount(f, groups) {
    return quickCount(f) + (groups.includes("when") && f.day !== "all" ? 1 : 0) + (groups.includes("what") ? (f.whats || []).length : 0) + groups.filter((g) => GROUPS[g] && f[g] !== "all" && !inQuick(g, f)).length + practicalFor(groups).filter(([k]) => f[k]).length + (f.rain ? 1 : 0) + (groups.includes("price") ? (f.prices || []).length + (f.free ? 1 : 0) : 0);
  }
  var secondaryCount = (f, groups) => SECONDARY(groups).filter((g) => f[g] !== "all" && !inQuick(g, f)).length;
  function secondaryPills(f, groups, places) {
    const pills = SECONDARY(groups).filter((g) => f[g] !== "all" && !inQuick(g, f)).map((g) => [`data-clear="${g}"`, PILL[g] ? PILL[g](labelOf(g, f[g], places)) : `${GROUPS[g].label} : ${labelOf(g, f[g], places)}`]);
    if (f.rain) pills.push([`data-clear="rain"`, "\u2602 \xC0 l'abri"]);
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
    <input id="search" class="search" type="search" placeholder="${hasWhat ? "Nom, quartier, envie (tacos, jazz\u2026)" : "Chercher dans cette rubrique\u2026"}" value="${esc(f.q)}" autocomplete="off">
    <div class="sumbar" ${n || f.q ? "" : "hidden"}>
      <button class="sumbar__count" data-goto-results><span id="sumcount"></span> \u2193</button>
      <button class="sumbar__reset" data-action="reset-filters">Tout effacer${n ? ` (${n})` : ""}</button>
    </div>

    ${quickRow(f)}

    ${hasWhen ? `<section class="sect">
      ${title("Quand ?", f.day !== "all" ? "1" : "")}
      <div class="row">
        ${chip(`data-filter="day" data-value="all"`, "N'importe quand", f.day === "all" && !f.openNow)}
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

    ${groups.includes("price") ? `<section class="sect">
      ${title("Prix ?", (f.prices || []).length + (f.free ? 1 : 0) || "")}
      <div class="row">
        ${chip(`data-quick="free"`, "Gratuit", f.free)}
        ${[1, 2, 3, 4, 5].map((n3) => chip(`data-price="${n3}"${n3 === 5 ? ` title="Tr\xE8s, tr\xE8s cher : perle d'exception, plus de 150 $ par personne"` : ""}`, "$".repeat(n3), (f.prices || []).includes(n3))).join("")}
      </div>
    </section>` : ""}

    <section class="sect">
      ${title("Pratique", practicalFor(groups).filter(([k]) => f[k]).length + Object.keys(PAIRS).filter((g) => groups.includes(g) && f[g] !== "all").length || "")}
      <div class="row">
        ${practicalFor(groups).map(([k, l]) => chip(`data-quick="${k}"`, l, f[k])).join("")}
        ${Object.entries(PAIRS).filter(([g]) => groups.includes(g)).map(([g, opts]) => `<span class="pair">${opts.map(([v, l]) => chip(`data-filter="${g}" data-value="${v}"`, l, f[g] === v)).join("")}</span>`).join("")}
      </div>
    </section>

    <details class="more-filters" ${f.moreOpen ? "open" : ""}>
      <summary data-more-filters><span class="more-filters__l">Plus de filtres${n2 ? ` <span class="more-filters__n">${n2}</span>` : ""}</span> <span class="more-filters__h">trajet, cuisine, pays\u2026</span><span class="more-filters__c" aria-hidden="true">\u25BE</span></summary>
      ${groupsHtml(f, SECONDARY(groups), places)}
    </details>
    ${secondaryPills(f, groups, places)}`;
  }
  function whereHtml(f, places, title) {
    const { boros, outside } = hoodCounts(places);
    const v = f.zone || "all";
    const boroOn = v.startsWith("b:") ? v.slice(2) : v.startsWith("h:") ? [...boros].find(([, B3]) => B3.hoods.has(v.slice(2)))?.[0] : null;
    const num = (n) => ` <span class="chip__n">${n}</span>`;
    const btn = (val, label, n, on2, off2) => `<button class="chip" data-filter="zone" data-value="${esc(val)}"${off2 ? ` data-off="${esc(off2)}"` : ""} aria-pressed="${on2}">${esc(label)}${n != null ? num(n) : ""}</button>`;
    const B2 = boroOn && boros.get(boroOn);
    const hoods = B2 ? [...B2.hoods].sort((a, b) => a[0].localeCompare(b[0], "fr")) : [];
    return `<section class="sect">
      ${title("O\xF9 ?", v !== "all" ? "1" : "")} <span class="hint sect__hint">${B2 ? "choisis un quartier" : "un borough, puis un quartier"}</span>
      <div class="row">
        ${btn("all", "Partout", null, v === "all" && f.walk === "all")}
        ${BOROS.filter((b) => boros.get(b).n).map((b) => btn(`b:${b}`, b, boros.get(b).n, boroOn === b)).join("")}
        ${outside ? btn("x", OUTSIDE, outside, v === "x") : ""}
      </div>
      ${B2 && hoods.length ? `<div class="hoods">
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
        ${options(g, places).map(([value, label, flag2]) => `
          <button class="chip" data-filter="${g}" data-value="${esc(value)}" aria-pressed="${f[g] === value}">${flag2 ? flagSvg(flag2, "flag flag--chip") : ""}${esc(label)}</button>`).join("")}
      </div>
    </div>`).join("");
  }
  function renderResultsBar(f, counts) {
    const seg = (attrs, label, on2) => `<button class="seg__btn" ${attrs} aria-pressed="${on2}">${label}</button>`;
    return `
    ${counts ? `<div class="seg seg--full seg--type" role="group" aria-label="Type">
      ${seg(`data-filter="kind" data-value="all"`, `Tout <b>${counts.all}</b>`, f.kind === "all")}
      ${seg(`data-filter="kind" data-value="places"`, `Adresses <b>${counts.places}</b>`, f.kind === "places")}
      ${seg(`data-filter="kind" data-value="walks"`, `Balades <b>${counts.walks}</b>`, f.kind === "walks")}
      ${seg(`data-filter="kind" data-value="events"`, `\xC9v\xE9nements <b>${counts.events}</b>`, f.kind === "events")}
    </div>` : ""}
    <div class="seg seg--full" role="group" aria-label="Affichage">
      ${seg(`data-action="view-list"`, "Liste", f.view === "list")}
      ${seg(`data-action="view-map"`, "Carte", f.view === "map")}
    </div>`;
  }
  function renderCarteBar(f) {
    const seg = (attrs, label, on2) => `<button class="seg__btn" ${attrs} aria-pressed="${on2}">${label}</button>`;
    return `
    <div class="seg seg--full" role="group" aria-label="Que montrer sur la carte ?">
      ${seg(`data-action="carte-all"`, "Tout autour de moi", !f.fav && !f.wish && !(f.reco && recosShown()))}
      ${seg(`data-action="wish-map"`, "\u2661 Envies", !!f.wish)}
      ${seg(`data-action="fav-map"`, "\u2665 Favoris", !!f.fav)}
    </div>
    ${quickRow(f, ['"reco"', "status", "data-now"])}`;
  }

  // js/extras.js
  var norm3 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var PLACE_ONLY = ["service", "gf", "cuisine", "placeType", "country", "walk", "category", "season", "status", "trip"];
  var EVENT_WHATS = { Food: ["resto", "cafe"], "Musique & danse": ["musique"], Culture: ["spectacle", "musee"], "F\xEAtes, parades & street fairs": ["balade"], Insolite: ["balade"], "Lumi\xE8res & saison": ["balade"] };
  var durLabel = (d) => d >= 120 ? `${d / 60} h` : Number(d) === 60 ? "1 h" : `${d} min`;
  function extrasFor(f) {
    const none = { walks: [], events: [] };
    if (PLACE_ONLY.some((g) => f[g] && f[g] !== "all") || f.prices?.length && !f.free || f.fav && !(f.reco && recosShown()) || f.canEat || f.openNow || f.inout === "in" || f.rain) return none;
    const words = norm3(f.q).split(/\s+/).filter(Boolean);
    const hit = (txt) => words.every((w) => norm3(txt).includes(w));
    const day3 = f.day && f.day !== "all";
    const whats = f.whats || [];
    const reco = !!f.reco && recosShown();
    const walks2 = reco ? [] : (ref.walks || []).filter((w) => (!whats.length || whats.includes("balade")) && !(day3 && f.mom === "tard") && matchHood(w, f.zone, "walk") && hit([w.title, w.theme, w.area, w.zone, w.desc, ...hoodsOf(w, "walk").map(([h]) => h)].join(" ")));
    const now = /* @__PURE__ */ new Date();
    now.setHours(12, 0, 0, 0);
    const pool2 = day3 ? eventsOn(f.day) : (ref.events || []).filter((e) => {
      if (words.length || reco) return true;
      const n = nextEdition(e, now);
      return n.confirmed && (n.ongoing || (n.sort - now) / 864e5 <= 45);
    });
    const events2 = pool2.filter((e) => (!reco || isReco(e)) && (!(f.free || f.price === "free") || e.free) && (!whats.length || (EVENT_WHATS[e.kind] || []).some((k) => whats.includes(k))) && matchHood(e, f.zone, "event") && hit([e.name, e.kind, e.zone, e.desc, ...hoodsOf(e, "event").map(([h]) => h)].join(" ")));
    return { walks: walks2, events: events2 };
  }
  function walkCard(w) {
    return `<li><button class="card card--walk" data-walk-open="${esc(w.id)}">
    <span class="card__body">
      <span class="kicker kicker--walk">Balade \xB7 ${w.audience === "decouverte" ? "Premi\xE8re fois \xE0 NY" : "Le vrai New York"} \xB7 ${esc(durLabel(w.duration))} \xB7 ${esc(w.theme)}</span>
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
      <span class="badges">${recoBadge(e)}${e.free ? `<span class="badge badge--gfopt">Gratuit</span>` : e.price ? `<span class="badge">${esc(e.price.length > 40 ? e.price.slice(0, 38) + "\u2026" : e.price)}</span>` : ""}</span>
    </span></button></li>`;
  }

  // js/films.js
  var SITES = [
    {
      id: "cinemaclock",
      name: "CinemaClock",
      tag: "Tous les films, toutes les salles",
      url: "https://www.cinemaclock.com/new-york-city-ny/movies-now-playing",
      tone: "jade",
      short: "Toutes les salles",
      points: [
        "Pr\xE8s de 200 films en ce moment, des AMC et Regal jusqu'\xE0 Film Forum, Metrograph, IFC Center, Angelika, Quad, BAM, Nitehawk, MoMA et Museum of the Moving Image.",
        "Par film (o\xF9 et \xE0 quelle heure) ou par salle.",
        "En anglais, avec de la publicit\xE9."
      ]
    },
    {
      id: "screenslate",
      name: "Screen Slate",
      tag: "Les s\xE9ances rares, chaque jour",
      url: "https://www.screenslate.com/",
      tone: "hibiscus",
      short: "S\xE9ances rares",
      points: [
        "Classiques en 35 mm, r\xE9trospectives, avant-premi\xE8res avec l'\xE9quipe du film, projections dans les mus\xE9es, les galeries et les petits lieux associatifs.",
        "Le programme du jour, salle par salle, et une lettre d'info gratuite chaque matin.",
        "Les films qui passent dans plusieurs salles n'y sont pas : ils sont sur CinemaClock."
      ]
    }
  ];
  var card = (s, compact) => `
  <a class="film-site film-site--${s.tone}" href="${s.url}" target="_blank" rel="noopener noreferrer">
    <span class="film-site__strip" aria-hidden="true"></span>
    <span class="film-site__body">
      <span class="film-site__tag">${compact ? s.short : s.tag}</span>
      <span class="film-site__name">${s.name}</span>
      ${compact ? "" : `<ul class="film-site__points">${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>`}
      <span class="film-site__go">Ouvrir le site \u2197</span>
    </span>
  </a>`;
  function renderFilmSites(compact = false) {
    return `<section class="film-sites${compact ? " film-sites--compact" : ""}" aria-labelledby="film-sites-title">
    <h3 class="film-sites__title" id="film-sites-title">Tous les films \xE0 l'affiche</h3>
    <div class="film-sites__row">${SITES.map((s) => card(s, compact)).join("")}</div>
  </section>`;
  }

  // js/conversation.js
  var MOMENT = {
    date: "19 d\xE9cembre 2026",
    sujets: [
      {
        t: "Le baseball \xE0 l'arr\xEAt",
        fr: "Depuis le 2 d\xE9cembre, les propri\xE9taires des \xE9quipes ont ferm\xE9 la porte aux joueurs (\xAB\xA0lockout\xA0\xBB)\xA0: ils veulent un plafond de salaires, les joueurs refusent. Le d\xE9but de saison du 24 mars 2027 est menac\xE9. Les fans des Yankees et des Mets en parlent beaucoup.",
        en: "Do you think there'll even be baseball next spring?",
        src: [["https://www.opb.org/article/2026/12/02/mlb-locks-out-its-players-in-salary-cap-fight-that-risks-2027-season/", "AP via OPB, 2 d\xE9c. 2026"]]
      },
      {
        t: "Le ticket de m\xE9tro va encore augmenter",
        fr: "Le trajet est pass\xE9 \xE0 3 $ en janvier 2026, et le budget de la MTA vot\xE9 le 16 d\xE9cembre pr\xE9voit une nouvelle hausse en avril 2027. Se plaindre du m\xE9tro est le premier sport new-yorkais\xA0: c'est un sujet qui rapproche.",
        en: "Did you hear the fare's going up again in April?",
        src: [["https://ny1.com/nyc/all-boroughs/traffic_and_transit/2026/12/16/some-mta-board-members-question-fare-increase-amid-affordability-concerns", "NY1, 16 d\xE9c. 2026"], ["https://www.amny.com/news/mta-board-approves-budget-concerns-fare-hike/", "amNY"]]
      },
      {
        t: "Les Golden Globes",
        fr: "Les nominations sont sorties le 7 d\xE9cembre\xA0: \xAB\xA0The Odyssey\xA0\xBB de Christopher Nolan en t\xEAte au cin\xE9ma (9), la s\xE9rie \xAB\xA0Beef\xA0\xBB en t\xEAte \xE0 la t\xE9l\xE9vision (5). C\xE9r\xE9monie le 10 janvier. Parfait pour demander ce que l'autre a vu.",
        en: "Have you seen The Odyssey yet? Is it worth the hype?",
        src: [["https://www.kuow.org/npr-news/2026-12-07/2027-golden-globe-nominations-the-full-list", "NPR, 7 d\xE9c. 2026"]]
      }
    ]
  };
  function conversationParts(h) {
    const { cartes: cartes2, LEGENDE: LEGENDE2, sites: sites2, intro: intro2, rub: rub2, PUB: PUB2, esc: esc3 } = h;
    const src2 = (list2) => list2.map(([u, l]) => PUB2(u, l)).join(", ");
    const HUANG = ["https://www.hbs.edu/faculty/Pages/item.aspx?num=52115", "Huang et coll., Journal of Personality and Social Psychology, 2017"];
    const KARDAS = ["https://www.apa.org/news/press/releases/2021/09/deep-conversations-strangers", "Kardas, Kumar et Epley, Journal of Personality and Social Psychology, 2022"];
    const BOOTHBY = ["https://pubmed.ncbi.nlm.nih.gov/30183512/", "Boothby et coll., Psychological Science, 2018"];
    const EPLEY = ["https://pubmed.ncbi.nlm.nih.gov/25019381/", "Epley et Schroeder, Journal of Experimental Psychology: General, 2014"];
    const SANDSTROM = ["https://repository.essex.ac.uk/15300/", "Sandstrom et Dunn, Personality and Social Psychology Bulletin, 2014"];
    const BARISTA = ["https://repository.essex.ac.uk/15301/", "Sandstrom et Dunn, Social Psychological and Personality Science, 2014"];
    const MASTRO = ["https://pmc.ncbi.nlm.nih.gov/articles/PMC7958231/", "Mastroianni et coll., PNAS, 2021"];
    const ZHAO = ["https://bfi.uchicago.edu/news/why-we-dont-dole-out-many-compliments-but-should/", "Zhao et Epley, Journal of Personality and Social Psychology, 2021"];
    return [
      {
        id: "etudes",
        label: "Ce que dit la recherche",
        html: () => `
        ${cartes2([
          {
            t: "Poser des questions de relance",
            lvl: "prouve",
            idea: "Les gens appr\xE9cient davantage ceux qui posent des questions, surtout des questions qui rebondissent sur ce qu'ils viennent de dire.",
            why: "dans des conversations r\xE9elles et des speed datings, ceux qui posaient plus de questions \xE9taient plus appr\xE9ci\xE9s et obtenaient plus de seconds rendez-vous. Ce sont les relances (\xAB\xA0et alors\xA0?\xA0\xBB, \xAB\xA0comment \xE7a\xA0?\xA0\xBB) qui comptent le plus, pas les questions qui changent de sujet.",
            tip: "reprendre un mot de la r\xE9ponse de l'autre et en faire une question\xA0: \xAB\xA0Brooklyn? Which part?\xA0\xBB",
            defi: "dans la prochaine conversation, poser trois relances d'affil\xE9e avant de parler de soi.",
            src: [HUANG]
          },
          {
            t: "Oser aller un peu plus loin",
            lvl: "prouve",
            idea: "On croit que les inconnus pr\xE9f\xE8rent les banalit\xE9s. En fait, ils appr\xE9cient qu'on parle de choses qui comptent.",
            why: "dans douze exp\xE9riences (plus de 1 800 personnes), des inconnus qui devaient se poser des questions profondes ont trouv\xE9 la conversation moins g\xEAnante et plus agr\xE9able qu'ils ne l'avaient pr\xE9vu, et se sont sentis plus proches.",
            tip: "apr\xE8s quelques \xE9changes l\xE9gers, une question sur ce qui compte\xA0: \xAB\xA0What's something you're excited about right now?\xA0\xBB",
            defi: "poser une question \xAB\xA0un cran plus profonde\xA0\xBB \xE0 une personne rencontr\xE9e cette semaine.",
            src: [KARDAS]
          },
          {
            t: "On nous appr\xE9cie plus qu'on ne le croit",
            lvl: "prouve",
            idea: "Apr\xE8s une conversation, on sous-estime \xE0 quel point l'autre nous a trouv\xE9s sympathiques.",
            why: "dans plusieurs \xE9tudes (en laboratoire, entre colocataires d'universit\xE9, en atelier), les gens pensaient avoir moins plu qu'en r\xE9alit\xE9. Les chercheurs appellent cela le \xAB\xA0liking gap\xA0\xBB.",
            tip: "quand on se repasse la conversation en se trouvant maladroite, se rappeler que l'autre en garde presque toujours un meilleur souvenir.",
            defi: "apr\xE8s une rencontre, envoyer le petit message de suite qu'on n'aurait pas os\xE9 envoyer.",
            src: [BOOTHBY]
          },
          {
            t: "Parler \xE0 des inconnus rend plus heureux",
            lvl: "prouve",
            idea: "On pense qu'on sera mieux tranquille dans son coin. Les exp\xE9riences disent le contraire.",
            why: "des voyageurs de trains et de bus de Chicago qui devaient parler \xE0 leur voisin ont eu un trajet plus agr\xE9able que ceux rest\xE9s seuls, alors qu'ils pr\xE9voyaient l'inverse. Et les voisins abord\xE9s \xE9taient, eux aussi, contents.",
            tip: "commencer petit\xA0: un commentaire sur ce que l'on vit ensemble (la file, la m\xE9t\xE9o, le chien d'\xE0 c\xF4t\xE9).",
            defi: "une conversation de deux minutes avec un inconnu aujourd'hui.",
            src: [EPLEY]
          },
          {
            t: "Les petits liens comptent",
            lvl: "probable",
            idea: "Le barista, la voisine de cours, le vendeur du march\xE9\xA0: ces liens l\xE9gers rendent les journ\xE9es meilleures.",
            why: "dans deux \xE9tudes, les jours o\xF9 les gens avaient plus d'\xE9changes avec des connaissances l\xE9g\xE8res, ils se sentaient plus heureux et plus reli\xE9s aux autres. Dans une autre \xE9tude, sourire et \xE9changer trois mots avec le barista rendait de meilleure humeur que payer le plus vite possible.",
            tip: "apprendre le pr\xE9nom d'une personne qu'on croise souvent et s'en servir la fois suivante.",
            defi: "cette semaine, deux vrais \xE9changes avec des habitu\xE9s\xA0: caf\xE9, salle de sport, march\xE9.",
            src: [SANDSTROM, BARISTA]
          },
          {
            t: "Faire un compliment sinc\xE8re",
            lvl: "prouve",
            idea: "On h\xE9site \xE0 complimenter de peur de g\xEAner. On sous-estime beaucoup le plaisir que \xE7a fait.",
            why: "dans plusieurs exp\xE9riences, ceux qui faisaient un compliment pensaient que l'autre serait mal \xE0 l'aise\xA0; en r\xE9alit\xE9, il \xE9tait bien plus content que pr\xE9vu.",
            tip: "complimenter un choix plut\xF4t qu'un physique\xA0: un livre, un sac, une veste, une question pos\xE9e en cours. \xC0 New York, c'est une fa\xE7on tout \xE0 fait normale d'engager la conversation.",
            defi: "un compliment pr\xE9cis et sinc\xE8re \xE0 une inconnue aujourd'hui.",
            src: [ZHAO]
          },
          {
            t: "Savoir quand s'arr\xEAter",
            lvl: "prouve",
            idea: "Les conversations se terminent rarement au moment o\xF9 les deux personnes le voudraient.",
            why: "sur pr\xE8s de mille conversations \xE9tudi\xE9es, elles n'ont presque jamais fini quand les deux le souhaitaient\xA0; souvent, l'une voulait arr\xEAter plus t\xF4t, l'autre continuer. Et on ne devine pas bien ce que l'autre veut.",
            tip: "partir sur une bonne note, avant le silence g\xEAnant, avec une phrase gentille sur l'\xE9change : \xAB\xA0It was so nice talking to you!\xA0\xBB",
            defi: "terminer une conversation au moment o\xF9 elle va bien, et noter la sensation.",
            src: [MASTRO]
          },
          {
            t: "La m\xE9thode FORD",
            lvl: "peu",
            idea: "Quatre r\xE9serves de sujets\xA0: Family, Occupation, Recreation, Dreams (famille, travail, loisirs, r\xEAves).",
            why: "c'est un aide-m\xE9moire de livres de conseils, jamais test\xE9. Il marche surtout parce qu'il pousse \xE0 poser des questions, ce qui est prouv\xE9. Attention, la famille peut \xEAtre un sujet sensible avec un inconnu.",
            tip: "passer vite de \xAB\xA0Occupation\xA0\xBB \xE0 \xAB\xA0Recreation\xA0\xBB et \xAB\xA0Dreams\xA0\xBB\xA0: c'est l\xE0 que les gens s'animent.",
            defi: "dans une conversation, tenter une question \xAB\xA0Dreams\xA0\xBB\xA0: \xAB\xA0If you had a free month, what would you do?\xA0\xBB",
            src: [HUANG]
          }
        ])}
        <p class="gmore">Pour mettre tout \xE7a en pratique\xA0: ${rub2("rencontres", "Rencontres")}</p>`
      },
      {
        id: "moment",
        label: "Actualit\xE9s du moment",
        html: () => `
        <div class="gmoment">
          <p class="gmoment__date">Trois sujets dont New York parle \xB7 ${esc3(MOMENT.date)}</p>
          ${MOMENT.sujets.map((s) => `
            <div class="gmoment__item">
              <h4 class="gtips__title">${s.t}</h4>
              <p>${s.fr}</p>
              <p class="gsay__en" lang="en">${s.en}</p>
              <p class="gtips__src">Sources\xA0: ${src2(s.src)}.</p>
            </div>`).join("")}
        </div>
        ${intro2("Pour suivre l'actualit\xE9 sans y passer des heures\xA0: des lettres d'information gratuites, \xE0 lire en cinq minutes dans le m\xE9tro, et des sites qui se renouvellent chaque jour.")}
        ${sites2([
          {
            name: "Morning Brew",
            tag: "Lettre gratuite \xB7 chaque matin de semaine",
            lang: "en anglais",
            url: "https://www.morningbrew.com/daily",
            tone: "marigold",
            points: ["L'actualit\xE9 \xE9conomique, la tech et la culture, avec humour", "Cinq minutes de lecture"]
          },
          {
            name: "1440 Daily Digest",
            tag: "Lettre gratuite \xB7 chaque matin",
            lang: "en anglais",
            url: "https://join1440.com/",
            tone: "marigold",
            points: ["Les nouvelles du monde, des sciences et de la culture", "Ton neutre, sans parti pris"]
          },
          {
            name: "Up First (NPR)",
            tag: "Podcast gratuit \xB7 chaque matin de semaine",
            lang: "en anglais",
            url: "https://www.npr.org/podcasts/510318/up-first",
            tone: "indigo",
            points: ["Les trois grandes nouvelles du jour en un quart d'heure", "Id\xE9al en marchant vers le m\xE9tro"]
          },
          {
            name: "THE CITY \xB7 Scoop",
            tag: "Lettre gratuite \xB7 New York, chaque matin de semaine",
            lang: "en anglais",
            url: "https://www.thecity.nyc/the-scoop/",
            tone: "jade",
            points: ["M\xE9dia local \xE0 but non lucratif", "Les nouvelles de la ville, les sorties, la m\xE9t\xE9o"]
          },
          {
            name: "Gothamist \xB7 Early Addition",
            tag: "Lettre gratuite \xB7 New York, chaque matin de semaine",
            lang: "en anglais",
            url: "https://gothamist.com/newsletters",
            tone: "jade",
            points: ["Le site de la radio publique WNYC", "Aussi \xAB\xA0On The Way\xA0\xBB, sur le m\xE9tro et les transports"]
          },
          {
            name: "Hell Gate",
            tag: "Site et lettre \xB7 New York",
            lang: "en anglais",
            url: "https://hellgatenyc.com/",
            tone: "jade",
            points: ["La ville vue par des journalistes new-yorkais, ton piquant", "Une partie des articles r\xE9serv\xE9e aux abonn\xE9s"]
          },
          {
            name: "The New Yorker",
            tag: "Magazine \xB7 lettres gratuites",
            lang: "en anglais",
            url: "https://www.newyorker.com/newsletters",
            tone: "hibiscus",
            points: ["\xAB\xA0Goings On\xA0\xBB\xA0: les expositions, pi\xE8ces et concerts qui font parler", "Quelques articles gratuits par mois"]
          },
          {
            name: "Vulture",
            tag: "Culture populaire",
            lang: "en anglais",
            url: "https://www.vulture.com/",
            tone: "hibiscus",
            points: ["S\xE9ries, films, musique, c\xE9l\xE9brit\xE9s\xA0: ce dont tout le monde parle", "Une partie des articles r\xE9serv\xE9e aux abonn\xE9s"]
          },
          {
            name: "Time Out New York",
            tag: "Sorties",
            lang: "en anglais",
            url: "https://www.timeout.com/newyork",
            tone: "hibiscus",
            points: ["Les nouveaut\xE9s et les sorties de la semaine", "Pour r\xE9pondre \xE0 \xAB\xA0Anything fun this weekend?\xA0\xBB"]
          }
        ])}`
      }
    ];
  }

  // js/actu.js
  var EDITION = {
    titre: "Semaine du 21 d\xE9cembre 2026",
    sujets: [
      {
        tone: "hibiscus",
        k: "France",
        t: "Le budget 2027 est adopt\xE9",
        s: "Le texte est pass\xE9 d\xE9finitivement le 18 d\xE9cembre, sans vote direct des d\xE9put\xE9s.",
        quoi: "Le Premier ministre, S\xE9bastien Lecornu, a utilis\xE9 l'article 49.3. La gauche a tent\xE9 de renverser le gouvernement, sans r\xE9unir assez de voix.",
        pourquoi: "C'est le dernier budget avant la pr\xE9sidentielle. Il vise un d\xE9ficit de 5 % du PIB en 2027 : le pays d\xE9pensera encore nettement plus qu'il n'encaisse.",
        debat: "Le gouvernement veut r\xE9duire le d\xE9ficit. La gauche juge que l'effort p\xE8se sur ceux qu'il fallait \xE9pargner. Le RN n'a pas vot\xE9 la censure, en invoquant le risque d'une crise financi\xE8re.",
        mot: ["49.3", "Le gouvernement fait passer un texte sans vote. Les d\xE9put\xE9s ne peuvent l'arr\xEAter qu'en renversant le gouvernement."],
        parler: "Le 49.3, tu trouves \xE7a utile pour avancer, ou trop facile ?",
        src: [["https://www.ouest-france.fr/economie/budget-collectivites-etat/les-ultimes-motions-de-censures-contre-le-gouvernement-rejetees-a-lassemblee-le-budget-2027-est-desormais-definitivement-adopte-ddebbe10-fb00-11f1-a606-fb5dc38b9a4b", "Ouest-France"], ["https://www.boursorama.com/actualite-economique/actualites/budgets-2027-les-textes-avancent-a-l-assemblee-les-senateurs-echaudes-56cb9bf536a6429b2336696caef35537", "AFP via Boursorama, 16 d\xE9c."], ["https://lcp.fr/dossiers/budget-2027-440523", "LCP, dossier"]]
      },
      {
        tone: "indigo",
        k: "Monde",
        t: "Cuba, presque un an sans p\xE9trole",
        s: "Depuis janvier, les \xC9tats-Unis bloquent les livraisons de p\xE9trole vers l'\xEEle.",
        quoi: "Dans certaines r\xE9gions, le courant a \xE9t\xE9 coup\xE9 jusqu'\xE0 20 heures par jour. Washington vient d'ajouter des sanctions, dont deux contre des entreprises solaires li\xE9es \xE0 la Chine.",
        pourquoi: "L'\xEEle est \xE0 environ 150 km de la Floride, et la Chine promet de d\xE9fendre ses int\xE9r\xEAts. Une crise locale devient un bras de fer entre deux grandes puissances.",
        debat: "Washington dit viser le pouvoir cubain, pas la population. L'ONU, elle, alerte sur le manque d'eau et de m\xE9dicaments pour les habitants.",
        mot: ["Blocus", "Emp\xEAcher les livraisons d'arriver. Un embargo, lui, interdit le commerce : celui des \xC9tats-Unis contre Cuba date de 1962."],
        parler: "Peut-on faire pression sur un gouvernement sans punir ses habitants ?",
        src: [["https://www.aljazeera.com/news/2026/12/22/china-warns-the-us-over-threats-to-cuba-what-can-it-do", "Al Jazeera, 22 d\xE9c., en anglais"], ["https://www.franceinfo.fr/monde/cuba/il-faut-qu-on-resiste-c-est-tout-cuba-un-pays-asphyxie-par-la-crise_8336844.html", "franceinfo"], ["https://en.wikipedia.org/wiki/2026_Cuban_crisis", "Wikip\xE9dia, en anglais"]]
      },
      {
        tone: "jade",
        k: "Sciences",
        t: "Cancer du pancr\xE9as : un vrai progr\xE8s",
        s: "Un nouveau comprim\xE9 a presque doubl\xE9 la dur\xE9e de survie dans un grand essai.",
        quoi: "Avec le daraxonrasib, la moiti\xE9 des patients ont v\xE9cu plus de 13 mois, contre moins de 7 avec la chimioth\xE9rapie. Leur cancer \xE9tait avanc\xE9 et d\xE9j\xE0 trait\xE9 une premi\xE8re fois.",
        pourquoi: "C'est l'un des cancers les plus difficiles \xE0 soigner. La revue Nature a plac\xE9 le m\xE9decin qui a men\xE9 l'essai parmi les dix personnes de l'ann\xE9e en sciences.",
        debat: "Ce n'est pas une gu\xE9rison : le traitement fait gagner du temps. Un autre essai teste s'il est utile d\xE8s le premier traitement, avec des r\xE9sultats attendus en 2028.",
        mot: ["M\xE9diane", "La valeur du milieu : une moiti\xE9 des patients est au-dessus, l'autre en dessous."],
        parler: "Quelle d\xE9couverte de cette ann\xE9e t'a le plus surpris ?",
        src: [["https://www.vidal.fr/actualites/37861-a-l-asco-2026-un-accueil-tres-enthousiaste-des-resultats-positifs-du-daraxonrasib-dans-le-cancer-du-pancreas.html", "Vidal"], ["https://ascopost.com/articles/2026/06-june/daraxonrasib-nearly-doubles-survival-in-previously-treated-metastatic-pancreatic-cancer/", "ASCO Post, en anglais"], ["https://www.nature.com/immersive/d41586-026-03739-z/index.html", "Nature, en anglais"]]
      }
    ],
    // Une question sur le mot de la semaine : [réponse, retour, juste ?]. Les pièges existent vraiment, dans un autre cas.
    quiz: {
      q: "Le 49.3, c'est\u2026",
      r: [
        ["une loi vot\xE9e en urgence, en une seule lecture.", "\xC7a existe aussi : c'est la proc\xE9dure acc\xE9l\xE9r\xE9e. Mais le Parlement y vote, alors que le 49.3 se passe de vote.", false],
        ["un texte adopt\xE9 sans vote, sauf si le gouvernement est renvers\xE9.", "Oui. C'est ce qui vient de se passer pour le budget.", true],
        ["une question pos\xE9e directement aux Fran\xE7ais.", "\xC7a existe aussi : c'est le r\xE9f\xE9rendum. Le 49.3 se joue entre le gouvernement et les d\xE9put\xE9s.", false]
      ]
    }
  };
  var CANDIDATS = {
    attal: ["Gabriel Attal", "Renaissance"],
    glucksmann: ["Rapha\xEBl Glucksmann", "Place publique, soutenu par le PS"],
    lepen: ["Marine Le Pen", "Rassemblement national"],
    lisnard: ["David Lisnard", "Nouvelle \xC9nergie"],
    melenchon: ["Jean-Luc M\xE9lenchon", "La France insoumise"],
    philippe: ["\xC9douard Philippe", "Horizons"]
  };
  var PRESIDENTIELLE = {
    regle: "Candidats \xE0 5 % ou plus dans le sondage Toluna Harris Interactive du 15 au 17 d\xE9cembre 2026.",
    dates: [
      ["2027-03-05", "5 mars", "Dernier jour pour r\xE9unir 500 signatures d'\xE9lus. Sans elles, pas de candidature."],
      ["2027-04-11", "11 avril", "Premier tour : on choisit parmi tous les candidats."],
      ["2027-04-25", "25 avril", "Second tour : il n'en reste que deux."]
    ],
    themes: [
      {
        id: "retraites",
        t: "Retraites",
        q: "\xC0 quel \xE2ge partir ? Aujourd'hui, l'\xE2ge l\xE9gal est un peu en dessous de 63.",
        p: [
          ["attal", "Plus d'\xE2ge l\xE9gal : seule compterait la dur\xE9e de cotisation."],
          ["melenchon", "\xC0 60, apr\xE8s 40 ann\xE9es de cotisation."],
          ["philippe", "\xC0 65, atteint progressivement, avec 45 ann\xE9es de cotisation."],
          ["lepen", "Entre 60 et 62, selon l'\xE2ge du premier emploi."],
          ["glucksmann", "Annuler la r\xE9forme de 2023 et revenir \xE0 62, en tenant compte des m\xE9tiers p\xE9nibles."],
          ["lisnard", "\xC0 65, avec une part de la retraite \xE9pargn\xE9e par chacun."]
        ],
        src: [["https://repere2027.fr/programmes/retraites/", "Rep\xE8re 2027"], ["https://lcp.fr/actualites/presidentielle-que-proposent-les-candidats-a-l-elysee-sur-les-retraites-441751", "LCP"]]
      },
      {
        id: "immigration",
        t: "Immigration",
        q: "Accueillir moins, autant, ou autrement ?",
        p: [
          ["glucksmann", "Une convention de citoyens tir\xE9s au sort, puis un vote du Parlement."],
          ["lisnard", "Huit fois moins de titres de s\xE9jour, et des quotas."],
          ["attal", "Un syst\xE8me \xE0 points, et des quotas de travail vot\xE9s par le Parlement."],
          ["lepen", "Moins d'immigration l\xE9gale, et la pr\xE9f\xE9rence nationale dans la Constitution."],
          ["philippe", "Deux fois moins d'immigration l\xE9gale, et le regroupement familial suspendu."],
          ["melenchon", "R\xE9gulariser les travailleurs sans papiers, avec une carte de s\xE9jour de dix ans comme r\xE9f\xE9rence."]
        ],
        src: [["https://repere2027.fr/programmes/immigration/", "Rep\xE8re 2027"], ["https://lhemicycle.com/theme/immigration/", "L'H\xE9micycle"]]
      },
      {
        id: "fortunes",
        t: "Grandes fortunes",
        q: "Faut-il les taxer davantage ?",
        p: [
          ["philippe", "Non : aucun nouvel imp\xF4t pendant cinq ans."],
          ["melenchon", "Oui : 2 % par an au-del\xE0 de 100 millions d'euros, et le retour d'un imp\xF4t sur la fortune."],
          ["lisnard", "Non : supprimer l'imp\xF4t sur la fortune immobili\xE8re, et revoir la fiscalit\xE9 fonci\xE8re."],
          ["glucksmann", "Oui : une contribution exceptionnelle, une seule fois, et plus d'imp\xF4t sur les gros h\xE9ritages."],
          ["lepen", "En partie : taxer la fortune financi\xE8re \xE0 la place de la fortune immobili\xE8re."],
          ["attal", "Pas de retour \xE0 l'ancien imp\xF4t sur la fortune."]
        ],
        src: [["https://www.comparatif2027.fr/theme/fiscalite-dette#q-grandes-fortunes", "Comparatif 2027"], ["https://dechiffrer2027.fr/", "D\xE9chiffrer 2027"]]
      }
    ],
    avis: [
      "Je compare encore. Toi, c'est quel sujet qui te d\xE9cide ?",
      "Sur les retraites, la vraie diff\xE9rence, c'est l'\xE2ge : 60, 62 ou 65.",
      "Je vois l'id\xE9e, pas encore comment c'est financ\xE9. Tu sais, toi ?"
    ]
  };
  var theme = PRESIDENTIELLE.themes[0].id;
  function actuParts(h) {
    const { esc: esc3, PUB: PUB2, rub: rub2 } = h;
    const src2 = (list2) => list2.map(([u, l]) => PUB2(u, l)).join(", ");
    const sujet = (s) => `
    <details class="actu actu--${s.tone}">
      <summary class="actu__top">
        <span class="actu__k">${esc3(s.k)}</span>
        <span class="actu__t">${esc3(s.t)}</span>
        <span class="actu__s">${esc3(s.s)}</span>
        <span class="actu__go">Comprendre en une minute</span>
      </summary>
      <div class="actu__body">
        <h4>Ce qui se passe</h4><p>${esc3(s.quoi)}</p>
        <h4>Pourquoi \xE7a compte</h4><p>${esc3(s.pourquoi)}</p>
        <h4>Ce qui fait d\xE9bat</h4><p>${esc3(s.debat)}</p>
        <div class="actu__mot"><strong>${esc3(s.mot[0])}</strong><p>${esc3(s.mot[1])}</p></div>
        <div class="actu__parler"><strong>Pour en parler</strong><p>\xAB ${esc3(s.parler)} \xBB</p></div>
        <p class="gtips__src">Lire plus : ${src2(s.src)}</p>
      </div>
    </details>`;
    const idees = () => {
      const t = PRESIDENTIELLE.themes.find((x) => x.id === theme);
      return `
      <p class="actu__q">${esc3(t.q)}</p>
      ${t.p.map(([c, x]) => `
        <details class="idee">
          <summary><span>${esc3(x)}</span><span class="idee__go">Qui propose \xE7a ?</span></summary>
          <p><strong>${esc3(CANDIDATS[c][0])}</strong> ${esc3(CANDIDATS[c][1])}</p>
        </details>`).join("")}
      <button type="button" class="btn btn--accent idee__all" data-actu-all>Voir tous les noms</button>
      <p class="gtips__src">${esc3(PRESIDENTIELLE.regle)} Sources : ${src2(t.src)}. Tes choix ne sont pas enregistr\xE9s.</p>`;
    };
    actuParts.idees = idees;
    return [
      {
        id: "semaine",
        label: "Cette semaine",
        html: () => `
        <p class="actu__date">${esc3(EDITION.titre)}</p>
        ${EDITION.sujets.map(sujet).join("")}
        <div class="actuquiz">
          <h4>${esc3(EDITION.quiz.q)}</h4>
          ${EDITION.quiz.r.map(([r], i) => `<button type="button" data-actu-quiz="${i}">${esc3(r)}</button>`).join("")}
          <p class="actuquiz__fb" role="status"></p>
        </div>`
      },
      {
        id: "presidentielle",
        label: "Pr\xE9sidentielle 2027",
        html: () => {
          const d = /* @__PURE__ */ new Date(), today4 = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const dates = PRESIDENTIELLE.dates.filter(([iso]) => iso >= today4);
          return `
        ${dates.length ? `<ul class="actudates">${dates.map(([, j, x]) => `<li><strong>${esc3(j)}</strong><span>${esc3(x)}</span></li>`).join("")}</ul>` : ""}
        <h3 class="actu__h">Quelle id\xE9e te parle ?</h3>
        <div class="actuthemes">${PRESIDENTIELLE.themes.map((t) => `<button type="button" class="chip" data-actu-theme="${t.id}" aria-pressed="${t.id === theme}">${esc3(t.t)}</button>`).join("")}</div>
        <div id="actu-idees">${idees()}</div>
        <div class="actuavis"><h3>Si on te demande ton avis</h3>${PRESIDENTIELLE.avis.map((a) => `<p>\xAB ${esc3(a)} \xBB</p>`).join("")}</div>
        <p class="gmore">Pour la suite de l'\xE9change : ${rub2("conversation", "L'art de la conversation")}</p>`;
        }
      }
    ];
  }
  function onActuClick(e, root) {
    const t = e.target.closest("[data-actu-theme]");
    if (t) {
      theme = t.dataset.actuTheme;
      root.querySelectorAll("[data-actu-theme]").forEach((b) => b.setAttribute("aria-pressed", b === t));
      root.querySelector("#actu-idees").innerHTML = actuParts.idees();
      return true;
    }
    if (e.target.closest("[data-actu-all]")) {
      root.querySelectorAll(".idee").forEach((d) => {
        d.open = true;
      });
      return true;
    }
    const q2 = e.target.closest("[data-actu-quiz]");
    if (q2) {
      const [, retour, juste] = EDITION.quiz.r[+q2.dataset.actuQuiz];
      root.querySelectorAll("[data-actu-quiz]").forEach((b) => {
        b.classList.remove("is-ok", "is-no");
      });
      q2.classList.add(juste ? "is-ok" : "is-no");
      root.querySelector(".actuquiz__fb").textContent = retour;
      return true;
    }
    return false;
  }

  // js/exercices.js
  var FILTRES = [
    ["boucle", "\u{1F300}", "\xC7a tourne en boucle", "jade"],
    ["stress", "\u{1F630}", "Le stress monte", "indigo"],
    ["eviter", "\u{1FAE3}", "J'\xE9vite quelque chose", "marigold"],
    ["remettre", "\u{1F40C}", "Je remets \xE0 plus tard", "jade"],
    ["gris", "\u{1F327}\uFE0F", "Plus d'\xE9lan", "indigo"],
    ["critique", "\u{1F5EF}\uFE0F", "Je me critique", "hibiscus"],
    ["tension", "\u{1F525}", "En tension avec quelqu'un", "hibiscus"],
    ["sommeil", "\u{1F634}", "Le sommeil ne vient pas", "indigo"],
    ["affirmer", "\u{1F64A}", "J'ai du mal \xE0 dire les choses", "hibiscus"],
    ["bien", "\u{1F33B}", "Envie de me sentir mieux", "marigold"]
  ];
  var EXOS = [
    {
      id: "boite",
      f: ["boucle", "sommeil"],
      e: "\u{1F4E6}",
      t: "La bo\xEEte \xE0 soucis",
      when: "Quand une inqui\xE9tude revient sans cesse.",
      dur: "3 min",
      s: ["\xC9cris le souci en une phrase.", "Demande-toi : est-ce que je peux agir dessus ? Si oui, note la toute premi\xE8re action et quand.", "Sinon, range-le pour ton quart d'heure soucis (une heure fixe, pas le soir) et reviens \xE0 ce que tu faisais."]
    },
    {
      id: "comment",
      f: ["boucle"],
      e: "\u{1F9ED}",
      t: "Du \xAB pourquoi \xBB au \xAB comment \xBB",
      when: "Quand on se repose la m\xEAme question sans avancer.",
      dur: "3 min",
      s: ["Rep\xE8re la question qui tourne : \xAB pourquoi \xE7a m'arrive ? \xBB", "Change-la en \xAB comment \xBB : \xAB comment avancer d'un petit pas ? \xBB", "Note une r\xE9ponse concr\xE8te, m\xEAme minuscule."]
    },
    {
      id: "ici",
      f: ["boucle", "stress"],
      e: "\u{1F3AF}",
      t: "Revenir ici et maintenant",
      when: "Quand la t\xEAte est ailleurs et s'emballe.",
      dur: "2 min",
      s: ["Pose les pieds \xE0 plat et sens le contact avec le sol.", "D\xE9cris dans ta t\xEAte ce que tu fais, comme une reporter : \xAB je suis dans le train, je regarde la vitre\u2026 \xBB", "Quand la pens\xE9e revient, dis-toi \xAB pens\xE9e \xBB, sans te gronder, et reprends la description."]
    },
    {
      id: "souffle",
      f: ["stress", "tension", "sommeil"],
      e: "\u{1FAC1}",
      t: "Respirer lentement",
      when: "Quand le c\u0153ur s'acc\xE9l\xE8re ou que la tension monte.",
      dur: "2 min",
      s: ["Inspire par le nez en comptant jusqu'\xE0 4.", "Expire doucement par la bouche en comptant jusqu'\xE0 6.", "Recommence une dizaine de fois : l'expiration plus longue calme le corps."]
    },
    {
      id: "sens",
      f: ["stress"],
      e: "\u{1F590}\uFE0F",
      t: "Le 5-4-3-2-1",
      when: "Quand l'inqui\xE9tude prend toute la place.",
      dur: "2 min",
      s: ["Nomme 5 choses que tu vois.", "Puis 4 que tu sens au toucher et 3 que tu entends.", "Puis 2 odeurs et 1 go\xFBt. Les sens ram\xE8nent l'attention ici."]
    },
    {
      id: "muscles",
      f: ["stress", "sommeil"],
      e: "\u{1F4AA}",
      t: "Serrer, rel\xE2cher",
      when: "Quand le corps est tendu (m\xE2choire, \xE9paules).",
      dur: "4 min",
      s: ["Serre les poings 5 secondes, puis rel\xE2che 10 secondes en sentant la diff\xE9rence.", "Fais pareil avec les \xE9paules, puis le visage.", "Finis par trois longues expirations."]
    },
    {
      id: "escalier",
      f: ["eviter"],
      e: "\u{1FA9C}",
      t: "L'escalier des petits pas",
      when: "Quand on \xE9vite une situation qui fait peur.",
      dur: "8 min",
      s: ["\xC9cris ce que tu \xE9vites, puis 5 marches, de la plus facile (regarder le site) \xE0 la plus dure.", "Fais la premi\xE8re marche, et reste dans la situation jusqu'\xE0 ce que l'inqui\xE9tude baisse un peu.", "Quand une marche devient facile, passe \xE0 la suivante."]
    },
    {
      id: "prediction",
      f: ["eviter", "critique"],
      e: "\u{1F52E}",
      t: "Pr\xE9diction contre r\xE9alit\xE9",
      when: "Quand on est s\xFBre que \xE7a va mal se passer.",
      dur: "5 min",
      s: ["Avant : \xE9cris ce que tu crains, et \xE0 quel point tu y crois, sur 10.", "Fais-le quand m\xEAme, en petit.", "Apr\xE8s : qu'est-ce qui s'est vraiment pass\xE9 ? Compare avec ta pr\xE9diction."]
    },
    {
      id: "cinq",
      f: ["remettre", "gris"],
      e: "\u23F1\uFE0F",
      t: "Juste 5 minutes",
      when: "Quand une t\xE2che para\xEEt trop lourde pour commencer.",
      dur: "5 min",
      s: ["Choisis la t\xE2che.", "Mets un minuteur sur 5 minutes et engage-toi seulement \xE0 \xE7a.", "Quand il sonne, tu as le droit d'arr\xEAter. Souvent, on continue."]
    },
    {
      id: "etape",
      f: ["remettre"],
      e: "\u2702\uFE0F",
      t: "La plus petite \xE9tape",
      when: "Quand on ne sait pas par o\xF9 commencer.",
      dur: "3 min",
      s: ["\xC9cris la t\xE2che.", "D\xE9coupe jusqu'\xE0 une premi\xE8re action de moins de 2 minutes (ouvrir le fichier, \xE9crire le titre).", "Fais-la tout de suite."]
    },
    {
      id: "sialors",
      f: ["remettre", "eviter"],
      e: "\u{1F9E9}",
      t: "Le plan \xAB si\u2026 alors\u2026 \xBB",
      when: "Quand on se promet de le faire \xAB bient\xF4t \xBB.",
      dur: "2 min",
      s: ["Choisis le moment : \xAB Si c'est mardi 18 h\u2026 \xBB", "Ajoute le lieu et l'action : \xAB \u2026alors je m'assois au caf\xE9 et j'ouvre le dossier. \xBB", "\xC9cris-le dans l'agenda."]
    },
    {
      id: "agenda",
      f: ["gris"],
      e: "\u{1F331}",
      t: "Une chose agr\xE9able, une chose qui compte",
      when: "Quand on n'a envie de rien.",
      dur: "5 min",
      s: ["Choisis une activit\xE9 agr\xE9able (un caf\xE9 dehors, une musique) et une qui compte (appeler une amie, ranger un coin).", "Mets-les dans l'agenda avec une heure, sans attendre d'en avoir envie : l'envie vient souvent en faisant.", "Apr\xE8s, note sur 10 le plaisir et la fiert\xE9. C'est souvent plus qu'imagin\xE9."]
    },
    {
      id: "trois",
      f: ["gris", "critique", "bien"],
      e: "\u2728",
      t: "Trois bonnes choses",
      when: "Le soir, quand la journ\xE9e semble grise.",
      dur: "3 min",
      s: ["Note trois choses qui se sont bien pass\xE9es aujourd'hui, m\xEAme petites.", "Pour chacune, \xE9cris ce qui l'a rendue possible.", "Relis-les avant de dormir."]
    },
    {
      id: "colonnes",
      f: ["critique", "boucle"],
      e: "\u{1F5C2}\uFE0F",
      t: "Les trois colonnes",
      when: "Quand une pens\xE9e dure fait mal.",
      dur: "5 min",
      s: ["La situation, en faits : \xAB J'ai oubli\xE9 le rendez-vous. \xBB", "La pens\xE9e qui est venue (\xAB je suis nulle \xBB) et ce que tu ressens.", "Un regard plus juste : \xAB J'ai oubli\xE9 une fois, \xE7a arrive. Je m'excuse et je mets un rappel. \xBB"]
    },
    {
      id: "amie",
      f: ["critique"],
      e: "\u{1F4AC}",
      t: "Comme \xE0 une amie",
      when: "Quand on se parle durement apr\xE8s une erreur.",
      dur: "3 min",
      s: ["\xC9cris ce que tu te dis.", "Imagine une amie dans la m\xEAme situation : que lui dirais-tu ?", "Dis-le-toi, avec le m\xEAme ton."]
    },
    {
      id: "pourcontre",
      f: ["critique", "boucle"],
      e: "\u{1F50E}",
      t: "Pour et contre",
      when: "Quand une pens\xE9e semble vraie mais fait mal.",
      dur: "5 min",
      s: ["\xC9cris la pens\xE9e.", "Deux colonnes : les faits qui la confirment, les faits qui la contredisent.", "\xC9cris une phrase qui tient compte des deux."]
    },
    {
      id: "pause",
      f: ["tension"],
      e: "\u23F8\uFE0F",
      t: "La pause avant de r\xE9pondre",
      when: "Quand la col\xE8re monte pendant un \xE9change.",
      dur: "1 min",
      s: ["Ne r\xE9ponds pas tout de suite : \xAB Je te redis \xE7a dans dix minutes. \xBB", "Respire lentement, marche un peu.", "Reviens avec une phrase qui commence par \xAB je \xBB."]
    },
    {
      id: "demande",
      f: ["tension", "affirmer"],
      e: "\u{1F5E3}\uFE0F",
      t: "La demande en 4 temps",
      when: "Quand quelque chose doit changer avec quelqu'un.",
      dur: "4 min",
      s: ["Les faits, sans jugement : \xAB \xC7a fait trois fois que la r\xE9union d\xE9borde. \xBB", "Ce que je ressens et ce dont j'ai besoin : \xAB Je suis fatigu\xE9e, j'ai besoin de partir \xE0 l'heure. \xBB", "Une demande pr\xE9cise : \xAB Est-ce qu'on peut finir \xE0 18 h ? \xBB"]
    },
    {
      id: "lever",
      f: ["sommeil"],
      e: "\u{1F6CF}\uFE0F",
      t: "Sortir du lit",
      when: "Quand on tourne dans son lit depuis longtemps.",
      dur: "20 min",
      s: ["Si le sommeil ne vient pas apr\xE8s environ 20 minutes, l\xE8ve-toi.", "Fais quelque chose de calme, lumi\xE8re douce, sans \xE9cran.", "Recouche-toi quand les paupi\xE8res sont lourdes."]
    },
    {
      id: "carnet",
      f: ["sommeil", "boucle"],
      e: "\u{1F4D3}",
      t: "Le carnet du soir",
      when: "Quand la liste de demain emp\xEAche de dormir.",
      dur: "3 min",
      s: ["Une heure avant de dormir, \xE9cris ce qui reste \xE0 faire demain.", "Pour chaque chose, choisis un moment.", "Ferme le carnet : c'est not\xE9, \xE7a peut attendre."]
    },
    {
      id: "non",
      f: ["affirmer"],
      e: "\u{1F645}\u200D\u2640\uFE0F",
      t: "Dire non, court et poli",
      when: "Quand on dit oui alors qu'on pense non.",
      dur: "2 min",
      s: ["Pr\xE9pare une phrase courte : \xAB Non merci, ce ne sera pas possible. \xBB Une raison suffit, ou aucune.", "Si l'autre insiste, r\xE9p\xE8te la m\xEAme phrase, sur le m\xEAme ton calme.", "Propose autre chose seulement si tu en as envie : \xAB Pas samedi, mais dimanche, oui. \xBB"]
    },
    {
      id: "compliment",
      f: ["affirmer", "bien"],
      e: "\u{1F490}",
      t: "Recevoir et faire un compliment",
      when: "Quand on a envie de minimiser ou qu'on n'ose pas dire.",
      dur: "1 min",
      s: ["Quand on te complimente, r\xE9ponds juste : \xAB Merci, \xE7a me fait plaisir. \xBB", "R\xE9siste \xE0 l'envie d'ajouter \xAB oh, ce n'est rien \xBB.", "Fais \xE0 ton tour un compliment pr\xE9cis : ce que la personne a fait, pas seulement \xAB c'est bien \xBB."]
    },
    {
      id: "critiquerecue",
      f: ["affirmer", "tension"],
      e: "\u{1F9F1}",
      t: "Accueillir une critique",
      when: "Quand une remarque pique.",
      dur: "3 min",
      s: ["\xC9coute jusqu'au bout, sans te d\xE9fendre tout de suite.", "Demande un exemple pr\xE9cis : \xAB Tu peux me dire quand ? \xBB", "Garde ce qui est juste, et dis calmement ce qui ne l'est pas."]
    },
    {
      id: "liens",
      f: ["bien", "gris"],
      e: "\u{1F46F}",
      t: "Un rendez-vous avec des gens",
      when: "Quand on se sent un peu seule.",
      dur: "3 min",
      s: ["Choisis une personne ou un groupe : une coll\xE8gue, un cours, une chorale.", "\xC9cris le message ou l'inscription tout de suite : \xAB Un caf\xE9 jeudi ? \xBB", "Si \xE7a marche, fais-en un rendez-vous r\xE9gulier : c'est la r\xE9gularit\xE9 qui cr\xE9e les liens."]
    },
    {
      id: "gentil",
      f: ["bien"],
      e: "\u{1F91D}",
      t: "Trois gestes gentils",
      when: "Pour donner un coup de pouce \xE0 une journ\xE9e banale.",
      dur: "1 min",
      s: ["Ce matin, choisis trois petits gestes : un caf\xE9 offert, un coup de main, un merci.", "Fais-les dans la m\xEAme journ\xE9e : c'est plus efficace que d'en \xE9taler un par jour.", "Le soir, repense \xE0 la r\xE9action des gens."]
    },
    {
      id: "nature",
      f: ["bien", "gris"],
      e: "\u{1F333}",
      t: "Deux heures de nature",
      when: "Quand on n'a pas vu un arbre de la semaine.",
      dur: "2 min",
      s: ["Compte ton temps dehors dans la verdure cette semaine.", "Vise environ deux heures en tout, en une ou plusieurs fois.", "Choisis tout de suite un parc ou des berges, et un moment dans l'agenda."]
    },
    {
      id: "merci",
      f: ["bien"],
      e: "\u{1F48C}",
      t: "Le message merci",
      when: "Quand on pense \xE0 quelqu'un qui nous a aid\xE9e.",
      dur: "5 min",
      s: ["Pense \xE0 une personne qui a compt\xE9 pour toi, r\xE9cemment ou il y a longtemps.", "\xC9cris-lui ce que cette personne a fait pour toi et ce que \xE7a t'a apport\xE9, concr\xE8tement.", "Envoie-le. \xC7a fait du bien aux deux."]
    }
  ];
  var SCENES = [
    {
      id: "s1",
      f: "boucle",
      ex: "boite",
      s: "Il est 23 h. Tu repenses pour la dixi\xE8me fois \xE0 ta remarque en r\xE9union.",
      o: [
        ["\xC9crire ce qui s'est pass\xE9 pour y voir plus clair", 0, "\xC9crire aide vraiment, en journ\xE9e et pour trouver une action. Mais \xE0 23 h, raconter la sc\xE8ne en d\xE9tail la rejoue au lieu de la ranger. Mieux : une phrase, puis un rendez-vous demain. (McGowan et Behar, 2013)"],
        ["Noter le souci en une phrase et lui fixer un moment demain", 1, "Oui : une phrase et une heure suffisent pour que le cerveau le l\xE2che. S'il revient, rappelle-toi qu'il a son rendez-vous. (McGowan et Behar, 2013)"],
        ["Faire une m\xE9ditation guid\xE9e pour calmer les pens\xE9es", 0, "C'est une bonne habitude \xE0 long terme. Mais lanc\xE9e pour faire taire une pens\xE9e pr\xE9cise, elle devient une lutte, et la pens\xE9e revient plus fort. Range d'abord le souci, puis d\xE9tends-toi. (Wenzlaff et Wegner, 2000)"]
      ]
    },
    {
      id: "s2",
      f: "boucle",
      ex: "comment",
      s: "Depuis deux jours, tu te demandes \xAB pourquoi je n'ai pas encore d'amies ici ? \xBB.",
      o: [
        ["En parler longuement avec une amie au t\xE9l\xE9phone", 0, "Se confier fait du bien. Mais repasser ensemble les causes, encore et encore, entretient plut\xF4t la tristesse. Mieux : lui demander une id\xE9e concr\xE8te pour cette semaine. (Rose, 2002 ; Watkins, 2008)"],
        ["Chercher quel petit pas tenter cette semaine", 1, "Oui : une question en \xAB comment \xBB appelle une action, par exemple un cours o\xF9 l'on revoit les m\xEAmes personnes chaque semaine. (Watkins, 2008)"],
        ["Te dire que les amiti\xE9s prennent du temps, c'est normal", 0, "C'est vrai, et \xE7a rassure. Mais si la pens\xE9e tourne depuis deux jours, la rassurer ne suffit pas : les liens se cr\xE9ent en allant vers les gens. Mieux : un petit pas concret. (Watkins, 2008)"]
      ]
    },
    {
      id: "s3",
      f: "stress",
      ex: "souffle",
      s: "Dans le m\xE9tro bond\xE9, ton c\u0153ur s'acc\xE9l\xE8re et tu as chaud.",
      o: [
        ["Respirer lentement, en expirant plus longtemps", 1, "Oui : une expiration plus longue que l'inspiration calme le corps en une ou deux minutes, discr\xE8tement, m\xEAme debout. Et tu restes. (Zaccaro et coll., 2018)"],
        ["Descendre une station pour reprendre l'air, puis remonter", 0, "\xC7a soulage sur le moment, et remonter ensuite montre du courage. Mais sortir d\xE8s que \xE7a monte apprend au corps que la sortie est la solution, et la peur revient au prochain trajet. (Craske et coll., 2014)"],
        ["Mettre ta musique et fixer un point pour te concentrer", 0, "\xC7a aide \xE0 patienter. Mais si c'est un bouclier sans lequel le trajet semble impossible, on apprend que le m\xE9tro n'est supportable qu'avec lui. Mieux : respirer lentement, sans \xE9couteurs si tu peux. (Craske et coll., 2014)"]
      ]
    },
    {
      id: "s4",
      f: "stress",
      ex: "sens",
      s: "Avant une pr\xE9sentation, tes pens\xE9es partent dans tous les sens.",
      o: [
        ["Relire seulement ta premi\xE8re phrase, puis la dire tout bas", 0, "Conna\xEEtre son entr\xE9e en mati\xE8re est un bon conseil. Mais juste avant, la r\xE9viser encore sert surtout \xE0 se rassurer, et l'inqui\xE9tude revient aussit\xF4t. Mieux : revenir aux sens. (Rachman, 2002)"],
        ["Revenir \xE0 ce que tu vois, touches et entends, deux minutes", 1, "Oui : porter l'attention sur les sens ram\xE8ne au pr\xE9sent et calme le flot de pens\xE9es, sans chercher \xE0 les chasser. (Hofmann et coll., 2010)"],
        ["Te dire \xAB je suis capable, je l'ai bien pr\xE9par\xE9e \xBB", 0, "Se parler gentiment est utile. Mais quand l'inqui\xE9tude est forte, une phrase positive \xE0 laquelle on ne croit qu'\xE0 moiti\xE9 rassure peu, et fait parfois douter davantage. (Wood, Perunovic et Lee, 2009)"]
      ]
    },
    {
      id: "s5",
      f: "eviter",
      ex: "escalier",
      s: "Tu aimerais aller \xE0 un atelier de th\xE9\xE2tre, mais l'id\xE9e d'entrer seule te bloque.",
      o: [
        ["Proposer \xE0 une amie de venir avec toi la premi\xE8re fois", 0, "Y aller \xE0 deux est agr\xE9able, et parfois c'est la bonne marche. Mais si c'est la condition pour y aller, la peur d'y aller seule reste intacte. Mieux : une petite marche faite seule. (Wolitzky-Taylor et coll., 2008)"],
        ["\xC9crire \xE0 l'atelier pour poser une question", 1, "Oui : une petite marche r\xE9ussie rend la suivante plus facile, et l'inqui\xE9tude baisse \xE0 chaque essai. (Wolitzky-Taylor et coll., 2008)"],
        ["T'inscrire d'abord \xE0 un stage en ligne pour te pr\xE9parer", 0, "Se former est utile. Mais ici, c'est surtout une fa\xE7on douce de repousser le moment d'entrer dans la salle. Mieux : une petite marche vers l'atelier lui-m\xEAme. (Wolitzky-Taylor et coll., 2008)"]
      ]
    },
    {
      id: "s6",
      f: "eviter",
      ex: "prediction",
      s: "Tu es s\xFBre qu'en demandant un renseignement en anglais, on remarquera ton accent.",
      o: [
        ["Pr\xE9parer ta phrase sur ton t\xE9l\xE9phone, au cas o\xF9", 0, "Pr\xE9parer est raisonnable, surtout pour des mots techniques. Mais si c'est un filet de s\xE9curit\xE9, tu attribueras la r\xE9ussite au filet, et la croyance restera. (McManus et coll., 2012)"],
        ["Noter ta crainte, demander, puis comparer", 1, "Oui : comparer la pr\xE9diction et ce qui s'est vraiment pass\xE9 est ce qui fait changer la croyance. (McManus et coll., 2012)"],
        ["Commencer par t'excuser pour ton anglais", 0, "\xC7a semble poli et d\xE9samorce la g\xEAne. Mais tu attires l'attention sur ce que tu crains, et tu ne v\xE9rifies pas si l'autre l'aurait remarqu\xE9. (McManus et coll., 2012)"]
      ]
    },
    {
      id: "s7",
      f: "remettre",
      ex: "cinq",
      s: "Un dossier administratif tra\xEEne depuis trois semaines.",
      o: [
        ["Bloquer deux heures samedi matin dans l'agenda", 0, "Planifier est une tr\xE8s bonne id\xE9e, en g\xE9n\xE9ral. Mais pour une t\xE2che repouss\xE9e depuis trois semaines, un long cr\xE9neau fait encore peur, et saute facilement. Commence par 5 minutes. (Steel, 2007)"],
        ["Lancer un minuteur de 5 minutes et commencer maintenant", 1, "Oui : 5 minutes paraissent faisables, et commencer est souvent le plus dur. Tu as le droit d'arr\xEAter quand \xE7a sonne. (Steel, 2007)"],
        ["Faire d'abord la liste de tous les papiers \xE0 r\xE9unir", 0, "S'organiser rassure, et une liste peut aider. Mais faire la liste devient souvent une fa\xE7on de se sentir active sans toucher au dossier. Mieux : ouvrir le dossier 5 minutes. (Steel, 2007)"]
      ]
    },
    {
      id: "s8",
      f: "remettre",
      ex: "sialors",
      s: "Tu te dis depuis un mois que tu vas reprendre le sport \xAB bient\xF4t \xBB.",
      o: [
        ["D\xE9cider : mardi 18 h, cours pr\xE8s du bureau", 1, "Oui : fixer \xE0 l'avance quand et o\xF9 double presque les chances de passer \xE0 l'acte. (Gollwitzer et Sheeran, 2006)"],
        ["Prendre un abonnement pour te sentir engag\xE9e", 0, "Payer engage un peu, c'est vrai. Mais beaucoup d'abonnements restent inutilis\xE9s, car ils ne disent pas quand on y va. Mieux : un jour, une heure, un lieu. (DellaVigna et Malmendier, 2006)"],
        ["Trouver une amie qui veut s'y remettre aussi", 0, "Une partenaire aide, c'est une bonne id\xE9e. Mais sans moment fix\xE9, vous serez deux \xE0 attendre \xAB bient\xF4t \xBB. Mieux : fixer ensemble un jour et une heure. (Gollwitzer et Sheeran, 2006)"]
      ]
    },
    {
      id: "s9",
      f: "gris",
      ex: "agenda",
      s: "Dimanche : pas envie de sortir, la journ\xE9e te para\xEEt terne.",
      o: [
        ["T'accorder une journ\xE9e cocooning, sans culpabiliser", 0, "Se reposer est parfois exactement ce qu'il faut. Mais quand l'\xE9lan manque, une journ\xE9e enti\xE8re sans rien d'agr\xE9able pr\xE9vu rend souvent plus terne. Un ou deux petits plaisirs suffisent. (Ekers et coll., 2014)"],
        ["Pr\xE9voir un caf\xE9 dehors \xE0 15 h, un appel \xE0 17 h", 1, "Oui : de petites activit\xE9s agr\xE9ables ou qui comptent, mises \xE0 l'agenda, font souvent remonter l'humeur, m\xEAme sans envie au d\xE9part. (Ekers et coll., 2014)"],
        ["Ranger un coin de l'appartement pour te sentir mieux", 0, "\xC7a peut donner un petit sentiment de fiert\xE9. Mais seul, sans rien d'agr\xE9able, \xE7a fait rarement remonter l'humeur. Mieux : un plaisir et une chose qui compte. (Ekers et coll., 2014)"]
      ]
    },
    {
      id: "s10",
      f: "gris",
      ex: "trois",
      s: "Le soir, tu as l'impression que rien de bien ne s'est pass\xE9 aujourd'hui.",
      o: [
        ["Noter trois choses qui se sont bien pass\xE9es, et pourquoi", 1, "Oui : chercher et \xE9crire le bon entra\xEEne l'attention \xE0 le remarquer, et le \xAB pourquoi \xBB compte autant que la liste. (Seligman et coll., 2005)"],
        ["Penser \xE0 ce qui rendra demain plus agr\xE9able", 0, "Pr\xE9voir du bon pour demain est une bonne id\xE9e. Mais \xE7a laisse intacte l'impression que ce jour-ci \xE9tait vide. Mieux : trois bonnes choses d'aujourd'hui. (Seligman et coll., 2005)"],
        ["Noter un merci pour quelque chose de ta vie", 0, "La gratitude aide, c'est prouv\xE9. Mais un merci g\xE9n\xE9ral laisse l'attention loin de la journ\xE9e. Mieux : trois moments pr\xE9cis d'aujourd'hui, avec leur pourquoi. (Seligman et coll., 2005)"]
      ]
    },
    {
      id: "s11",
      f: "critique",
      ex: "amie",
      s: "Tu as oubli\xE9 l'anniversaire d'une amie et tu te dis \xAB je suis vraiment nulle \xBB.",
      o: [
        ["Lui \xE9crire tout de suite pour t'excuser", 0, "S'excuser est juste, et il faudra le faire. Mais \xE9crit sous la honte, le message part souvent en excuses \xE0 rallonge. D'abord te parler gentiment, puis un mot simple. (Ferrari et coll., 2019)"],
        ["Te parler comme \xE0 une amie, puis lui \xE9crire", 1, "Oui : on est souvent plus juste avec les autres qu'avec soi. Ensuite, un message simple et un rappel pour l'an prochain. (Ferrari et coll., 2019)"],
        ["Mettre tous les anniversaires dans ton agenda", 0, "Tr\xE8s utile pour l'an prochain. Mais \xE7a r\xE9pare la cause, pas la pens\xE9e \xAB je suis nulle \xBB, ni l'amie qui attend un mot. (Ferrari et coll., 2019)"]
      ]
    },
    {
      id: "s12",
      f: "critique",
      ex: "colonnes",
      s: "Ton manager a dit \xAB on en reparle \xBB apr\xE8s ton rendu. Tu penses : \xAB il trouve que c'est rat\xE9 \xBB.",
      o: [
        ["Relire ton rendu pour rep\xE9rer ce qui pourrait coincer", 0, "Relire avec un \u0153il neuf est utile. Mais lanc\xE9e par la peur, la relecture trouve des d\xE9fauts partout et confirme la pens\xE9e. Mieux : trier faits et pens\xE9es d'abord. (Hofmann et coll., 2012)"],
        ["S\xE9parer ce qu'il a dit de ce que tu en conclus", 1, "Oui : s\xE9parer les faits (\xAB on en reparle \xBB) de la pens\xE9e (\xAB c'est rat\xE9 \xBB) montre d'autres explications possibles. Ensuite, une question simple. (Hofmann et coll., 2012)"],
        ["Lui demander quand il veut en parler, pour \xEAtre fix\xE9e", 0, "Demander un rendez-vous est une bonne id\xE9e. Mais si c'est pour calmer l'angoisse au plus vite, la prochaine phrase vague fera le m\xEAme effet. Trie d'abord, puis demande. (Rachman, 2002)"]
      ]
    },
    {
      id: "s13",
      f: "tension",
      ex: "pause",
      s: "Un message de ta colocataire t'agace beaucoup. Tu as envie de r\xE9pondre tout de suite.",
      o: [
        ["\xC9crire ta r\xE9ponse maintenant, mais l'envoyer demain", 0, "Attendre avant d'envoyer est bien vu. Mais en \xE9crivant \xE0 chaud, tu rumines la col\xE8re et le brouillon reste agressif. Mieux : d'abord une pause, puis \xE9crire. (Bushman, 2002)"],
        ["Faire une pause, puis r\xE9pondre en \xAB je \xBB", 1, "Oui : quelques minutes de pause font baisser la col\xE8re, et une phrase en \xAB je \xBB passe mieux qu'un reproche. (Bushman, 2002)"],
        ["Raconter le message \xE0 une amie pour te d\xE9fouler", 0, "En parler soulage, c'est vrai. Mais se d\xE9fouler entretient souvent la col\xE8re au lieu de la calmer. Mieux : une pause, puis en parler pour trouver quoi r\xE9pondre. (Bushman, 2002)"]
      ]
    },
    {
      id: "s14",
      f: "tension",
      ex: "demande",
      s: "Une coll\xE8gue te laisse souvent finir son travail. Tu en as assez.",
      o: [
        ["Lui en parler, mais en minimisant pour rester gentille", 0, "Rester aimable est important. Mais si la demande est noy\xE9e (\xAB oh, ce n'est pas grave mais\u2026 \xBB), elle n'est pas entendue. Mieux : aimable et pr\xE9cise. (Speed et coll., 2018)"],
        ["Lui dire les faits, ton ressenti, puis ta demande", 1, "Oui : faits, ressenti, besoin, demande pr\xE9cise. \xC7a donne \xE0 l'autre quelque chose de clair \xE0 quoi r\xE9pondre. (Speed et coll., 2018)"],
        ["Attendre la prochaine fois pour lui en parler sur le fait", 0, "Parler sur un exemple concret est un bon r\xE9flexe. Mais \xE0 chaud, \xE7a risque de sortir en reproche. Mieux : choisir un moment calme, avec un exemple pr\xE9cis. (Speed et coll., 2018)"]
      ]
    },
    {
      id: "s15",
      f: "sommeil",
      ex: "lever",
      s: "\xC7a fait 40 minutes que tu tournes dans ton lit.",
      o: [
        ["Rester allong\xE9e et faire une respiration lente", 0, "La respiration lente aide \xE0 s'endormir, en d\xE9but de nuit. Mais apr\xE8s 40 minutes, rester au lit \xE9veill\xE9e apprend au corps que le lit est un lieu d'\xE9veil. Mieux : se lever un moment. (Morin et coll., 2006)"],
        ["Te lever, lumi\xE8re douce, puis revenir plus tard", 1, "Oui : le lit reste associ\xE9 au sommeil. On revient quand les paupi\xE8res sont lourdes. (Morin et coll., 2006)"],
        ["Te lever et lire un peu sur ta tablette", 0, "Te lever est le bon r\xE9flexe. Mais l'\xE9cran \xE9claire et retarde le sommeil. Mieux : un livre papier, en lumi\xE8re douce. (Chang et coll., 2015)"]
      ]
    },
    {
      id: "s16",
      f: "sommeil",
      ex: "carnet",
      s: "Au coucher, la liste de demain d\xE9file dans ta t\xEAte.",
      o: [
        ["\xC9crire la liste de demain, avec un moment par t\xE2che", 1, "Oui : \xE9crire la liste de demain aide \xE0 s'endormir plus vite, surtout quand elle est pr\xE9cise. (Scullin et coll., 2018)"],
        ["Noter ce que tu as fait aujourd'hui, pour te rassurer", 0, "Voir ce qui est fait rassure, c'est vrai. Mais l'\xE9tude qui l'a compar\xE9 montre que c'est la liste de demain qui aide \xE0 s'endormir, pas le bilan du jour. (Scullin et coll., 2018)"],
        ["Mettre un podcast calme pour penser \xE0 autre chose", 0, "\xC7a peut aider \xE0 se d\xE9tendre. Mais la liste reste en fond et revient d\xE8s que le son s'arr\xEAte. Mieux : la poser sur papier d'abord. (Scullin et coll., 2018)"]
      ]
    },
    {
      id: "s17",
      f: "affirmer",
      ex: "non",
      s: "Une coll\xE8gue te demande, encore, de la remplacer samedi. Tu as d'autres projets.",
      o: [
        ["\xAB Je vais voir si je peux m'arranger. \xBB", 0, "\xC7a semble poli et prudent. Mais c'est un oui en suspens : elle comptera dessus, et dire non plus tard sera plus dur. (Speed et coll., 2018)"],
        ["\xAB Pas ce samedi, mais le suivant, si tu veux. \xBB", 0, "Tr\xE8s bonne r\xE9ponse\u2026 si tu as vraiment envie de la remplacer le suivant. Sinon, c'est un oui d\xE9guis\xE9 pour \xE9viter le malaise. (Speed et coll., 2018)"],
        ["\xAB Non, ce samedi ce ne sera pas possible. \xBB", 1, "Oui : court, poli, sans longue justification. Si elle insiste, r\xE9p\xE8te la m\xEAme phrase, calmement. Tu peux proposer une autre date seulement si tu en as envie. (Speed et coll., 2018)"]
      ]
    },
    {
      id: "s18",
      f: "affirmer",
      ex: "compliment",
      s: "Ton amie te dit : \xAB Ta robe te va super bien ! \xBB",
      o: [
        ["\xAB Merci, \xE7a me fait vraiment plaisir ! \xBB", 1, "Oui : accepter simplement un compliment fait aussi plaisir \xE0 la personne qui le fait. On sous-estime souvent cet effet. (Zhao et Epley, 2021)"],
        ["\xAB Merci ! Je l'ai trouv\xE9e dans une friperie. \xBB", 0, "Rebondir sur la conversation est sympathique. Mais encha\xEEner aussit\xF4t sur le prix ou l'origine d\xE9tourne un peu le compliment. Laisse d'abord le merci exister. (Zhao et Epley, 2021)"],
        ["\xAB Merci ! Toi aussi, tu es superbe aujourd'hui. \xBB", 0, "Renvoyer un compliment est gentil. Mais aussit\xF4t, \xE7a sonne comme une fa\xE7on de rendre la monnaie. Merci d'abord ; ton compliment plus tard, s'il est sinc\xE8re. (Zhao et Epley, 2021)"]
      ]
    },
    {
      id: "s19",
      f: "affirmer",
      ex: "critiquerecue",
      s: "En r\xE9union, quelqu'un dit que ta proposition \xAB ne tient pas la route \xBB.",
      o: [
        ["Reconna\xEEtre que ce n'est pas parfait et proposer de revoir", 0, "\xCAtre ouverte est une qualit\xE9. Mais c\xE9der avant de savoir ce qui coince, c'est accepter une critique peut-\xEAtre injuste. Mieux : demander un exemple d'abord. (Speed et coll., 2018)"],
        ["Demander ce qui coince, avec un exemple pr\xE9cis", 1, "Oui : un exemple pr\xE9cis transforme une critique vague en point de travail. Tu gardes ce qui est juste, et tu d\xE9fends le reste. (Speed et coll., 2018)"],
        ["R\xE9pondre calmement avec tes arguments, un par un", 0, "Argumenter calmement est souvent juste. Mais sans savoir ce qui coince, tu risques de r\xE9pondre \xE0 c\xF4t\xE9. Mieux : demander d'abord un exemple. (Speed et coll., 2018)"]
      ]
    },
    {
      id: "s20",
      f: "bien",
      ex: "liens",
      s: "Semaine charg\xE9e, et tu te sens un peu seule le soir.",
      o: [
        ["Appeler ta famille en visio, un soir de la semaine", 0, "Garder le lien avec ses proches compte beaucoup. Mais ici, la solitude vient du quotidien sur place : il faut aussi des liens que tu peux voir en vrai. (Holt-Lunstad et coll., 2010)"],
        ["Proposer \xE0 une coll\xE8gue un caf\xE9 jeudi midi", 1, "Oui : un petit rendez-vous propos\xE9 tout de suite, sur place. Les liens r\xE9guliers comptent parmi ce qui fait le plus de bien. (Holt-Lunstad et coll., 2010)"],
        ["T'inscrire \xE0 un cours le week-end pour rencontrer du monde", 0, "Excellente id\xE9e \xE0 long terme. Mais \xE7a ne r\xE9pond pas \xE0 cette semaine, et \xE7a repousse le premier contact. Mieux : un caf\xE9 cette semaine, et le cours en plus. (Holt-Lunstad et coll., 2010)"]
      ]
    },
    {
      id: "s21",
      f: "bien",
      ex: "gentil",
      s: "Une journ\xE9e banale. Tu cherches un petit coup de boost.",
      o: [
        ["Faire un geste gentil chaque jour de la semaine", 0, "Bonne habitude, mais l'\xE9tude a montr\xE9 un effet plus net quand les gestes sont r\xE9unis sur une m\xEAme journ\xE9e : un par jour passe inaper\xE7u. (Lyubomirsky, Sheldon et Schkade, 2005)"],
        ["T'offrir un caf\xE9 ou une fleur, juste pour toi", 0, "Se faire plaisir est l\xE9gitime. Mais d\xE9penser un peu pour quelqu'un d'autre rend en g\xE9n\xE9ral plus heureux que d\xE9penser pour soi. (Dunn, Aknin et Norton, 2008)"],
        ["Faire trois petits gestes gentils aujourd'hui", 1, "Oui : rendre service fait du bien \xE0 celle qui donne, surtout quand les gestes sont r\xE9unis sur une m\xEAme journ\xE9e. (Lyubomirsky, Sheldon et Schkade, 2005)"]
      ]
    },
    {
      id: "s22",
      f: "bien",
      ex: "nature",
      s: "Samedi libre, beau temps. Tu h\xE9sites \xE0 sortir.",
      o: [
        ["Un brunch en terrasse avec une amie", 0, "Excellent pour le moral, c'est un lien. Mais tu peux faire les deux : une balade au parc apr\xE8s, et tu ajoutes la nature. (White et coll., 2019)"],
        ["Un footing de 20 minutes dans ta rue", 0, "Bouger fait du bien. Mais 20 minutes en ville comptent peu pour la nature : les \xE9tudes parlent de deux heures par semaine dans la verdure. (White et coll., 2019)"],
        ["Une heure de balade au parc ou au bord de l'eau", 1, "Oui : environ deux heures de nature par semaine sont li\xE9es \xE0 plus de bien-\xEAtre. Une heure samedi, c'est d\xE9j\xE0 la moiti\xE9. (White et coll., 2019)"]
      ]
    }
  ];
  var DELAYS = [1, 3, 7, 14, 30];
  var pad = (n) => String(n).padStart(2, "0");
  var dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  var addDays = (k, n) => {
    const [y, m, d] = k.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  };
  function shuffled(seed, n) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
      h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0;
      const j = h % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  var X = () => {
    const x = carnet.exos ||= {};
    x.c ||= {};
    return x;
  };
  var fil = (id) => FILTRES.find((f) => f[0] === id);
  var PARTS = [
    ["sos", "\u{1F615}", "\xC7a va bof", "Un exercice guid\xE9, 1 \xE0 5 min", "jade"],
    ["dire", "\u{1F5E3}\uFE0F", "Dire les choses", "Je pr\xE9pare ma phrase", "hibiscus"],
    ["oser", "\u{1FA9C}", "Oser un pas", "Mon escalier de petits pas", "marigold"],
    ["bien", "\u{1F33B}", "Me faire du bien", "Je choisis mon geste du jour", "indigo"]
  ];
  var SOS = FILTRES.filter((f) => !["affirmer", "bien"].includes(f[0]));
  var partOf = (f) => f === "affirmer" || f === "tension" ? "dire" : f === "eviter" ? "oser" : f === "bien" ? "bien" : "sos";
  var P = (id) => PARTS.find((x) => x[0] === id);
  var O = () => {
    const o = carnet.outils ||= {};
    o.dire ||= {};
    o.oser ||= { s: [] };
    o.bien ||= {};
    return o;
  };
  var DIRE = {
    demander: {
      l: "Demander",
      slots: [["f", "Les faits", "\xC7a fait trois fois que la r\xE9union d\xE9borde."], ["r", "Ce que je ressens", "je suis fatigu\xE9e"], ["b", "Ce dont j'ai besoin", "partir \xE0 l'heure"], ["d", "Ma demande", "Est-ce qu'on peut finir \xE0 18 h ?"]],
      out: (v) => v.f || v.r || v.b || v.d ? `${v.f ? v.f.replace(/\.?$/, ".") + " " : ""}${v.r ? cap(v.r) + (v.b ? " et j'ai besoin de " + v.b : "") + ". " : v.b ? "J'ai besoin de " + v.b + ". " : ""}${v.d || ""}` : "",
      tip: "Les faits sans \xAB toujours \xBB ni jugement. Une demande pr\xE9cise et faisable."
    },
    non: {
      l: "Dire non",
      slots: [["x", "Pour quoi, ou pour quand", "ce samedi"], ["a", "Une autre id\xE9e, seulement si j'en ai envie", "dimanche matin, oui"]],
      out: (v) => v.x ? `Non, ${v.x}, ce ne sera pas possible.${v.a ? " En revanche, " + v.a + "." : ""}` : "",
      tip: "Si on insiste : r\xE9p\xE8te la m\xEAme phrase, calmement. Pas besoin de te justifier."
    },
    critique: {
      l: "Une critique",
      slots: [["j", "Ce qui est juste dans la remarque", "le d\xE9lai \xE9tait court"], ["k", "Ce qui ne l'est pas", "le fond tient, les chiffres sont bons"]],
      out: (v) => `Tu peux me donner un exemple pr\xE9cis ?${v.j ? " Sur ce point, tu as raison : " + v.j + "." : ""}${v.k ? " En revanche, " + v.k + "." : ""}`,
      tip: "D'abord \xE9couter jusqu'au bout et demander un exemple. Puis garder le juste, et dire le reste."
    },
    compliment: {
      l: "Un compliment",
      slots: [["q", "Ce que la personne a fait", "pr\xE9senter le projet si clairement"]],
      out: (v) => `Pour en recevoir un : \xAB Merci, \xE7a me fait plaisir. \xBB${v.q ? ` Pour en faire un : \xAB J'ai beaucoup aim\xE9 ta fa\xE7on de ${v.q}. \xBB` : ""}`,
      tip: "Un merci suffit, sans minimiser. Un compliment pr\xE9cis touche plus qu'un \xAB c'est bien \xBB."
    }
  };
  var cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  var BIEN = [
    ["\u{1F46F}", "Proposer un caf\xE9", "Envoyer tout de suite \xAB Un caf\xE9 cette semaine ? \xBB \xE0 quelqu'un.", "Les liens r\xE9guliers comptent parmi ce qui p\xE8se le plus sur la sant\xE9 et le bien-\xEAtre, autant que d'autres habitudes bien connues. (Holt-Lunstad et coll., 2010, 148 \xE9tudes)"],
    ["\u{1F91D}", "Cinq gestes gentils", "Un caf\xE9 offert, un coup de main, un merci : cinq petits gestes dans la m\xEAme journ\xE9e.", "R\xE9unir cinq gestes gentils dans une seule journ\xE9e faisait plus de bien que les \xE9taler sur la semaine. (Lyubomirsky, Sheldon et Schkade, 2005)"],
    ["\u{1F333}", "Une heure de nature", "Un parc, des berges ou un jardin, une heure aujourd'hui.", "Environ deux heures de nature par semaine, en une ou plusieurs fois, vont avec plus de bien-\xEAtre. (White et coll., 2019, 20 000 personnes)"],
    ["\u{1F48C}", "Le message merci", "\xC9crire \xE0 quelqu'un, concr\xE8tement, ce qu'il t'a apport\xE9, et l'envoyer.", "\xC9crire puis remettre un remerciement rendait plus heureux, avec un effet encore visible un mois apr\xE8s. (Seligman et coll., 2005)"],
    ["\u2728", "Trois bonnes choses", "Ce soir, noter trois moments qui se sont bien pass\xE9s, et pourquoi.", "Le faire chaque soir pendant une semaine am\xE9liorait le bien-\xEAtre, encore six mois plus tard. (Seligman et coll., 2005)"],
    ["\u{1F4C5}", "Un plaisir \xE0 l'agenda", "Choisir une petite activit\xE9 agr\xE9able et lui donner une heure pr\xE9cise.", "Planifier un plaisir, sans attendre d'en avoir envie, am\xE9liore l'humeur : l'envie vient souvent en faisant. (Mazzucchelli et coll., 2010)"],
    ["\u{1F52D}", "Mon meilleur futur", "\xC9crire 10 minutes la vie que tu aurais dans quelques ann\xE9es si tout se passait bien.", "\xC9crire sur son \xAB meilleur futur possible \xBB rend un peu plus optimiste et de meilleure humeur. (Carrillo et coll., 2019, m\xE9ta-analyse)"],
    ["\u{1F381}", "Un compliment pr\xE9cis", "Dire \xE0 quelqu'un ce que tu as aim\xE9 dans ce qu'il a fait, pr\xE9cis\xE9ment.", "On sous-estime le plaisir qu'un compliment fait \xE0 l'autre, et on surestime sa g\xEAne. (Zhao et Epley, 2021)"]
  ];
  var bienFlip = /* @__PURE__ */ new Set();
  var part = null;
  var sosF = null;
  var sosK = 0;
  var sosStep = 0;
  function openSos(f) {
    part = "sos";
    sosF = f;
    sosK = 0;
    sosStep = 0;
  }
  var direSeg = "demander";
  var train = null;
  var pick = null;
  function validate(by) {
    const x = X(), t = today2();
    if (x.vd === t) return false;
    x.vd = t;
    x.vb = by;
    save();
    return true;
  }
  var direDone = (seg, v) => DIRE[seg].slots.every(([k, ,], i) => seg === "non" && i > 0 || (v[k] || "").trim());
  function renderOutils() {
    return `
  <section class="bous outils" id="bous-outils" aria-label="Ma bo\xEEte \xE0 outils">
    <p class="otabs__q">De quoi as-tu besoin ?</p>
    <div class="otiles">${PARTS.map(([id, e, l, sub, tone]) => `
      <button class="otile otile--${tone}" data-opart="${id}" aria-expanded="${part === id}"><span class="otile__e" aria-hidden="true">${e}</span><b>${l}</b><small>${sub}</small></button>`).join("")}
    </div>
    ${part ? `<div class="opanel opanel--${P(part)[4]}" id="opanel">${{ sos: renderSos, dire: renderDire, oser: renderOser, bien: renderBien }[part]()}</div>` : ""}
  </section>`;
  }
  var sosList = (f) => f ? EXOS.filter((e) => e.f.includes(f)).sort((a, b) => (a.f[0] === f ? 0 : 1) - (b.f[0] === f ? 0 : 1)) : [];
  function renderSos() {
    const list2 = sosList(sosF);
    const e = list2.length ? list2[sosK % list2.length] : null;
    return `
    <h4 class="opanel__h">\u{1F615} \xC7a va bof</h4>
    <div class="ochips" role="group" aria-label="Ce qui se passe">${SOS.map(([id, em, l]) => `<button class="ochip" data-sosf="${id}" aria-pressed="${id === sosF}">${em} ${l}</button>`).join("")}</div>
    ${!e ? `<p class="opanel__hint">Touche ce qui se passe : un exercice s'ouvre, \xE9tape par \xE9tape.</p>` : sosStep < e.s.length ? `
    <div class="xbig xq--${fil(sosF)[3]}">
      <div class="xprog">${e.s.map((_, i) => `<i class="${i <= sosStep ? "on" : ""}"></i>`).join("")}</div>
      <p class="xbig__n">${e.e} ${e.t} \xB7 \xE9tape ${sosStep + 1} sur ${e.s.length} \xB7 \u23F1 ${e.dur}</p>
      <p class="xbig__s" aria-live="polite">${e.s[sosStep]}</p>
      <button class="xgo xgo--train" data-sosnext>${sosStep + 1 < e.s.length ? "\xC9tape suivante \u203A" : "C'est fait \u2713"}</button>
    </div>
    ${list2.length > 1 ? `<button class="xgo xgo--line" data-sosother>\u21BB Une autre id\xE9e pour \xAB ${fil(sosF)[2].toLowerCase()} \xBB</button>` : ""}` : `<div class="xbig xq--${fil(sosF)[3]}"><p class="xbig__s">Bravo, c'est fait. \u{1F33F}</p>
      <button class="xgo xgo--train" data-xtrain="${sosF}">\u{1F3AF} M'entra\xEEner sur ce th\xE8me</button></div>
      <button class="xgo xgo--line" data-sosother>\u21BB Un autre exercice</button>`}`;
  }
  function renderDire() {
    const m = DIRE[direSeg], v = O().dire[direSeg] || {};
    const out = m.out(v);
    return `
    <h4 class="opanel__h">\u{1F5E3}\uFE0F Dire les choses</h4>
    <div class="ochips ochips--2" role="group" aria-label="Situation">${Object.entries(DIRE).map(([k, d]) => `<button class="ochip" data-direseg="${k}" aria-pressed="${k === direSeg}">${d.l}</button>`).join("")}</div>
    ${m.slots.map(([k, l, ph], i) => `
    <label class="oslot"><b>${m.slots.length > 1 ? i + 1 + " \xB7 " : ""}${l}</b><input class="bous__in" data-dire="${k}" maxlength="160" value="${esc(v[k] || "")}" placeholder="Ex. : ${esc(ph)}"></label>`).join("")}
    <p class="opanel__hint">${m.tip}</p>
    <div class="oout" id="dire-out" aria-live="polite">${out ? `\xAB ${esc(out)} \xBB` : "Ta phrase s'\xE9crit ici."}</div>
    <div class="odbtns">${"speechSynthesis" in window ? `<button class="xgo" data-dsay>\u{1F50A} \xC9couter</button>` : ""}<button class="xgo xgo--line" data-dcopy>\u{1F4CB} Copier</button></div>
    <p class="bous__saved">Enregistr\xE9 sur ce t\xE9l\xE9phone \u2713</p>`;
  }
  var OSER_PH = ["Regarder le site", "\xC9crire pour poser une question", "Aller voir le lieu, sans entrer", "Faire une s\xE9ance d'essai", "M'inscrire"];
  function renderOser() {
    const o = O().oser, cur = [0, 1, 2, 3, 4].findIndex((i) => !(o.s[i] || {}).c);
    return `
    <h4 class="opanel__h">\u{1FA9C} Oser un pas</h4>
    <label class="oslot"><b>J'aimerais oser</b><input class="bous__in" data-oser="g" maxlength="120" value="${esc(o.g || "")}" placeholder="Ex. : aller seule \xE0 un atelier de th\xE9\xE2tre"></label>
    <p class="opanel__hint">Cinq marches, de la plus facile (en bas) \xE0 la plus dure (en haut). Coche quand c'est fait.</p>
    <ol class="ostairs">${[4, 3, 2, 1, 0].map((i) => {
      const x = o.s[i] || {};
      return `
      <li class="ostep${x.c ? " is-done" : ""}${i === (cur < 0 ? 5 : cur) ? " is-now" : ""}" style="margin-right:${i * 6}px">
        <input type="checkbox" data-oserc="${i}" ${x.c ? "checked" : ""} aria-label="Marche ${i + 1} faite">
        <input class="ostep__t" data-osert="${i}" maxlength="100" value="${esc(x.t || "")}" placeholder="${i + 1}. ${OSER_PH[i]}">
      </li>`;
    }).join("")}</ol>
    ${cur < 0 ? `<p class="oout">Les cinq marches sont faites. \u{1F33F}</p>` : `
    <div class="opred">
      <label><b>Avant la marche ${cur + 1}, je crains</b><input class="bous__in" data-oserp="${cur}" maxlength="140" value="${esc((o.s[cur] || {}).p || "")}" placeholder="Ex. : qu'on trouve ma question b\xEAte"></label>
      <label><b>Apr\xE8s : il s'est pass\xE9</b><input class="bous__in" data-oserr="${cur}" maxlength="140" value="${esc((o.s[cur] || {}).r || "")}" placeholder="Ex. : r\xE9ponse en une heure, tr\xE8s gentille"></label>
    </div>`}
    <p class="bous__saved">Enregistr\xE9 sur ce t\xE9l\xE9phone \u2713</p>`;
  }
  var today2 = () => dayKey(/* @__PURE__ */ new Date());
  function dealt() {
    const seed = today2();
    return shuffled("bien" + seed, BIEN.length).slice(0, 3);
  }
  function bienCard(n, chosen) {
    const [e, t, d, r] = BIEN[n];
    const pick2 = chosen ? "" : `<button class="xgo obc__pick" data-bien="${n}">\u2713 Je choisis celui-ci</button>`;
    return `<div class="obc${bienFlip.has(n) ? " is-flipped" : ""}${chosen ? " is-chosen" : ""}">
    <div class="obc__in" data-bienflip="${n}" role="button" tabindex="0" aria-label="Retourner la carte ${esc(t)}">
      <div class="obc__f"><span class="obc__e">${e}</span><strong class="obc__t">${t}</strong><span class="obc__d">${d}</span><span class="obc__turn">\u{1F52C} Pourquoi \xE7a marche \u21BB</span>${pick2}</div>
      <div class="obc__b"><strong class="obc__t">\u{1F52C} Ce que dit la recherche</strong><span class="obc__d">${r}</span><span class="obc__turn">\u21BB Retour</span>${pick2}</div>
    </div></div>`;
  }
  function renderBien() {
    const b = O().bien, k = b.d === today2() && b.v === 2 ? b.k : null;
    if (k == null) return `
    <h4 class="opanel__h">\u{1F33B} Me faire du bien</h4>
    <ol class="osteps3"><li>Lis</li><li>Retourne</li><li>Choisis</li></ol>
    ${dealt().map((n) => `<div class="obc__wrap">${bienCard(n)}</div>`).join("")}`;
    return `
    <h4 class="opanel__h">\u{1F33B} Mon geste du jour</h4>
    ${bienCard(k, true)}
    ${b.ok === 1 ? `<p class="obc__st">\u{1F64C} Je l'ai fait. Bravo ! \u{1F33F}</p>` : b.ok === 0 ? `<p class="obc__st">Pas aujourd'hui, ce n'est pas grave.</p>` : `
    <p class="obc__todo">\u{1F449} \xC0 faire aujourd'hui</p>
    <div class="odbtns"><button class="xgo" data-bienok="1">\u{1F64C} Je l'ai fait</button><button class="xgo xgo--line" data-bienok="0">Pas aujourd'hui</button></div>
    <button class="obc__chg" data-bienchg>\u21BA Changer de geste</button>`}`;
  }
  function todayQueue() {
    const x = X(), t = today2();
    if (x.d === t && Array.isArray(x.q) && x.q.length) return x;
    x.n = 1;
    return fillQueue(x, t);
  }
  function fillQueue(x, t) {
    const due = SCENES.filter((s) => x.c[s.id] && x.c[s.id][1] <= t).sort((a, b) => x.c[a.id][1] < x.c[b.id][1] ? -1 : 1);
    const fresh = SCENES.filter((s) => !x.c[s.id]);
    const q2 = [], seen = /* @__PURE__ */ new Set();
    for (const s of [...due, ...fresh]) {
      if (q2.length >= 3) break;
      if (!seen.has(partOf(s.f))) {
        q2.push(s.id);
        seen.add(partOf(s.f));
      }
    }
    for (const s of [...due, ...fresh]) {
      if (q2.length >= 3) break;
      if (!q2.includes(s.id)) q2.push(s.id);
    }
    x.d = t;
    x.q = q2;
    x.i = 0;
    save();
    return x;
  }
  function hasMore() {
    const x = X(), t = today2();
    return SCENES.some((s) => !x.c[s.id] || x.c[s.id][1] <= t);
  }
  function startTrain(f) {
    const x = X(), t = today2();
    const rank = (s) => !x.c[s.id] ? 1 : x.c[s.id][1] <= t ? 0 : 2;
    const seenToday = x.d === t && Array.isArray(x.q) ? x.q.slice(0, (x.i || 0) + 1) : [];
    const all = SCENES.filter((s) => s.f === f).sort((a, b) => rank(a) - rank(b));
    const fresh = all.filter((s) => !seenToday.includes(s.id));
    train = { f, q: (fresh.length ? fresh : all).map((s) => s.id), i: 0 };
    pick = null;
  }
  function renderDefi() {
    const x = train || todayQueue(), X0 = X();
    const vby = X0.vd === today2() && P(X0.vb);
    const vban = vby && !train ? `<div class="xvalid">\u2713 D\xE9fi du jour valid\xE9 par ${vby[1]} ${vby[2]}. Bravo ! \u{1F33F}${x.q.length && x.i < x.q.length ? "<small>Les situations restent l\xE0 si tu veux t'entra\xEEner.</small>" : ""}</div>` : "";
    const head = vban + (train ? `<div class="xtrain"><span>${fil(train.f)[1]} Entra\xEEnement : ${fil(train.f)[2]}</span><button class="xlink" data-xback>D\xE9fi du jour \u203A</button></div>` : "");
    if (!x.q.length || x.i >= x.q.length) {
      const more = !train && x.q.length && (x.n || 1) < 3 && hasMore();
      const msg = train ? "Entra\xEEnement termin\xE9. \u{1F33F} Ces situations reviendront quand il sera temps de les revoir." : !x.q.length ? "Tu as vu toutes les situations. Elles reviendront au fil des jours." : more ? "D\xE9fi termin\xE9. \u{1F33F}" : "D\xE9fi du jour termin\xE9. \u{1F33F} \xC0 demain !";
      return `<section class="bous" id="bous-defi"><h4 class="opanel__h xdefi__h">\u{1F3AF} Le d\xE9fi du jour</h4>${head}${vby && !train && !more ? "" : `<div class="xq xq--done"><p class="xq__s">${msg}</p></div>`}${more ? `<div class="xnext"><button class="xgo" data-xmore>\u{1F3AF} Un autre d\xE9fi</button></div>` : ""}</section>`;
    }
    const s = SCENES.find((y) => y.id === x.q[x.i]);
    const pt = P(partOf(s.f));
    const best = s.o.find((o) => o[1]);
    const order = shuffled(s.id + today2(), s.o.length);
    return `
  <section class="bous" id="bous-defi" aria-label="Le d\xE9fi du jour"><h4 class="opanel__h xdefi__h">\u{1F3AF} Le d\xE9fi du jour</h4>
    ${head}
    <p class="xq__count"><span class="xq__theme xq__theme--${pt[4]}">${pt[1]} ${pt[2]}</span><span>${x.i + 1} sur ${x.q.length}</span></p>
    <div class="xq xq--${pt[4]}"><p class="xq__s">${s.s}</p></div>
    <div class="xopts">${order.map((k) => {
      const [t, ok] = s.o[k];
      const cls = pick === null ? "" : k === pick ? ok ? " is-ok" : " is-pick" : ok ? " is-best" : " is-dim";
      return `<button class="xopt${cls}" data-xopt="${k}" ${pick !== null ? "disabled" : ""}>${t}</button>`;
    }).join("")}</div>
    ${pick === null ? "" : `
      <div class="xfb${s.o[pick][1] ? " xfb--ok" : ""}" aria-live="polite"><strong>${s.o[pick][1] ? "\u2713 Bon choix pour ce moment-l\xE0." : "Pas id\xE9al ici, m\xEAme si \xE7a semble juste."}</strong>${s.o[pick][2]}</div>
      ${s.o[pick][1] ? "" : `<div class="xfb xfb--ok"><strong>Le meilleur choix ici : ${best[0]}</strong>${best[2]}</div>`}
      <div class="xnext"><button class="xlink" data-xsee="${s.id}">Voir l'outil ${pt[1]}</button><button class="xgo" data-xsuiv>${x.i + 1 < x.q.length ? "Suivante \u203A" : "Terminer \u2713"}</button></div>`}
  </section>`;
  }
  function rr(root, id, html, focus) {
    const el = root.querySelector(`#${id}`);
    if (el) el.outerHTML = html;
    const t = focus && root.querySelector(focus);
    if (t) t.scrollIntoView({ block: "nearest" });
  }
  var reOutils = (root, focus) => rr(root, "bous-outils", renderOutils(), focus);
  var reDefi = (root, focus) => rr(root, "bous-defi", renderDefi(), focus);
  function openFor(scene) {
    const p = partOf(scene.f);
    part = p;
    pick = null;
    if (p === "sos") {
      sosF = scene.f;
      const l = sosList(scene.f);
      sosK = Math.max(0, l.findIndex((e) => e.id === scene.ex));
      sosStep = 0;
    }
    if (p === "dire") direSeg = { non: "non", compliment: "compliment", critiquerecue: "critique" }[scene.ex] || "demander";
  }
  function onExoClick(e, root) {
    const t = e.target;
    const op = t.closest("[data-opart]");
    if (op) {
      part = part === op.dataset.opart ? null : op.dataset.opart;
      reOutils(root, part && "#opanel");
      return true;
    }
    const sf = t.closest("[data-sosf]");
    if (sf) {
      sosF = sosF === sf.dataset.sosf ? null : sf.dataset.sosf;
      sosK = 0;
      sosStep = 0;
      reOutils(root);
      return true;
    }
    if (t.closest("[data-sosnext]")) {
      sosStep += 1;
      const e2 = sosList(sosF)[sosK % sosList(sosF).length];
      const v = e2 && sosStep >= e2.s.length && validate("sos");
      reOutils(root);
      if (v) reDefi(root);
      return true;
    }
    if (t.closest("[data-sosother]")) {
      sosK += 1;
      sosStep = 0;
      reOutils(root);
      return true;
    }
    const ds = t.closest("[data-direseg]");
    if (ds) {
      direSeg = ds.dataset.direseg;
      reOutils(root);
      return true;
    }
    if (t.closest("[data-dsay]")) {
      const txt = DIRE[direSeg].out(O().dire[direSeg] || {});
      if (txt) {
        const u = new SpeechSynthesisUtterance(txt);
        u.lang = "fr-FR";
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      }
      return true;
    }
    if (t.closest("[data-dcopy]")) {
      const txt = DIRE[direSeg].out(O().dire[direSeg] || {});
      if (txt) copyText(txt, "Phrase copi\xE9e \u2713");
      return true;
    }
    if (t.closest("[data-bienchg]")) {
      const b = O().bien;
      delete b.k;
      delete b.ok;
      b.d = "";
      save();
      reOutils(root);
      return true;
    }
    const bc = t.closest("[data-bien]");
    if (bc) {
      const b = O().bien;
      b.d = today2();
      b.k = Number(bc.dataset.bien);
      b.v = 2;
      delete b.ok;
      save();
      reOutils(root);
      return true;
    }
    const bf = t.closest("[data-bienflip]");
    if (bf) {
      const n = Number(bf.dataset.bienflip);
      bienFlip.has(n) ? bienFlip.delete(n) : bienFlip.add(n);
      bf.parentElement.classList.toggle("is-flipped", bienFlip.has(n));
      return true;
    }
    const bo = t.closest("[data-bienok]");
    if (bo) {
      O().bien.ok = Number(bo.dataset.bienok);
      save();
      const v = O().bien.ok === 1 && validate("bien");
      reOutils(root);
      if (v) reDefi(root);
      return true;
    }
    const tr2 = t.closest("[data-xtrain]");
    if (tr2) {
      startTrain(tr2.dataset.xtrain);
      reDefi(root, "#bous-defi");
      return true;
    }
    if (t.closest("[data-xback]")) {
      train = null;
      pick = null;
      reDefi(root, "#bous-defi");
      return true;
    }
    const opt = t.closest("[data-xopt]");
    if (opt && pick === null) {
      const x = X(), q2 = train || todayQueue(), s = SCENES.find((y) => y.id === q2.q[q2.i]);
      pick = Number(opt.dataset.xopt);
      const box = s.o[pick][1] ? Math.min(5, ((x.c[s.id] || [0])[0] || 0) + 1) : 1;
      x.c[s.id] = [box, addDays(today2(), s.o[pick][1] ? DELAYS[box - 1] : 1)];
      save();
      reDefi(root);
      return true;
    }
    if (t.closest("[data-xmore]")) {
      const x = X();
      if ((x.n || 1) < 3 && hasMore()) {
        x.n = (x.n || 1) + 1;
        fillQueue(x, today2());
      }
      pick = null;
      reDefi(root, "#bous-defi");
      return true;
    }
    if (t.closest("[data-xsuiv]")) {
      if (train) train.i += 1;
      else {
        X().i += 1;
        save();
      }
      pick = null;
      reDefi(root, "#bous-defi");
      return true;
    }
    const see = t.closest("[data-xsee]");
    if (see) {
      openFor(SCENES.find((y) => y.id === see.dataset.xsee));
      reOutils(root, "#opanel");
      return true;
    }
    return false;
  }
  function onOutilsInput(e, root) {
    const t = e.target, o = O();
    if (t.dataset.dire) {
      (o.dire[direSeg] ||= {})[t.dataset.dire] = t.value.slice(0, 160);
      save();
      const out = DIRE[direSeg].out(o.dire[direSeg]);
      const el = root.querySelector("#dire-out");
      if (el) el.textContent = out ? `\xAB ${out} \xBB` : "Ta phrase s'\xE9crit ici.";
      if (direDone(direSeg, o.dire[direSeg]) && validate("dire")) reDefi(root);
      return true;
    }
    const k = ["osert", "oserp", "oserr"].find((a) => a in t.dataset);
    if (t.dataset.oser === "g") {
      o.oser.g = t.value.slice(0, 120);
      save();
      return true;
    }
    if (k) {
      const i = Number(t.dataset[k]);
      (o.oser.s[i] ||= {})[{ osert: "t", oserp: "p", oserr: "r" }[k]] = t.value.slice(0, 140);
      save();
      return true;
    }
    return false;
  }
  function onOutilsChange(e, root) {
    const t = e.target;
    if (!("oserc" in t.dataset)) return false;
    const o = O(), i = Number(t.dataset.oserc);
    (o.oser.s[i] ||= {}).c = t.checked;
    save();
    const v = t.checked && validate("oser");
    reOutils(root);
    if (v) reDefi(root);
    return true;
  }
  var exoIds = { scenes: SCENES.map((s) => s.id) };

  // js/minute.js
  var MINUTE = [
    // [emoji, titre, consigne, pourquoi ça marche (source qui correspond à CET exercice)]
    [
      "\u{1F32C}\uFE0F",
      "Suivre son souffle",
      "Respire normalement et suis l'air qui entre et qui sort. L'esprit part ailleurs ? Ram\xE8ne-le au souffle, sans te juger.",
      "Quatre courtes s\xE9ances d'attention au souffle ont suffi \xE0 r\xE9duire la fatigue et l'anxi\xE9t\xE9, et \xE0 mieux se concentrer. (Zeidan et coll., 2010)"
    ],
    [
      "\u{1F9CD}",
      "Parcourir le corps",
      "Yeux ferm\xE9s ou baiss\xE9s, prom\xE8ne ton attention des pieds jusqu'aux mains. Remarque juste ce que tu sens.",
      "Pratiqu\xE9 r\xE9guli\xE8rement, ce \xAB scan du corps \xBB r\xE9duit un peu le stress et aide \xE0 mieux sentir ce qui se passe en soi. (Gan et coll., 2022, m\xE9ta-analyse)"
    ],
    [
      "\u{1F442}",
      "\xC9couter",
      "\xC9coute les sons autour de toi, dans le m\xE9tro ou au parc. Un son, tu le nommes, tu passes au suivant.",
      "L'\xE9coute des sons est un exercice de base des programmes de pleine conscience, qui r\xE9duisent le stress chez l'adulte en bonne sant\xE9. (Khoury et coll., 2015, 29 \xE9tudes)"
    ],
    [
      "\u{1F440}",
      "Regarder",
      "Choisis une chose (un nuage, un arbre, l'eau) et observe-la comme si tu la voyais pour la premi\xE8re fois.",
      "Regarder 40 secondes un coin de verdure suffisait \xE0 mieux se concentrer ensuite. (Lee et coll., 2015)"
    ],
    [
      "\u{1F6B6}",
      "Marcher lentement",
      "Sens chaque pas : le pied qui se pose, le poids qui passe, le rythme du souffle.",
      "Quelques minutes de marche attentive am\xE9liorent l'humeur tout de suite, et pratiqu\xE9e chaque semaine elle r\xE9duit le stress. (Edwards et coll., 2018 ; Teut et coll., 2013)"
    ],
    [
      "\u{1F422}",
      "Respirer lentement",
      "Inspire doucement en comptant jusqu'\xE0 4, expire en comptant jusqu'\xE0 6. Recommence jusqu'au bout de la minute.",
      "Respirer lentement, vers six respirations par minute, calme le corps et apaise. (Zaccaro et coll., 2018, revue de 15 \xE9tudes)"
    ]
  ];
  var day2 = () => Math.floor((Date.now() - (/* @__PURE__ */ new Date()).getTimezoneOffset() * 6e4) / 864e5);
  var shift = 0;
  var timer = null;
  var left = 0;
  function renderMinute() {
    const [e, t, d, w] = MINUTE[(day2() + shift) % MINUTE.length];
    return `
  <section class="bmin" id="bous-minute">
    <div class="bmin__card">
      <span class="bmin__e" aria-hidden="true">${e}</span>
      <strong class="bmin__t">${t}</strong>
      <p class="bmin__d">${d}</p>
      <button class="xgo bmin__go" data-mingo aria-live="polite">${timer ? `\u23F3 ${left} s` : "\u25B6 1 minute"}</button>
    </div>
    <button class="obc__chg" data-minother>\u21BB Un autre exercice</button>
    <details class="tcard__why"><summary>\u{1F52C} Pourquoi \xE7a marche</summary><p>${w}</p></details>
  </section>`;
  }
  function paint(root) {
    const b = root.querySelector("[data-mingo]");
    if (b) b.textContent = timer ? `\u23F3 ${left} s` : left === 0 && b.dataset.done ? "\u2713 C'est fait. \u{1F33F}" : "\u25B6 1 minute";
  }
  function onMinuteClick(e, root) {
    const t = e.target;
    if (t.closest("[data-minother]")) {
      shift += 1;
      clearInterval(timer);
      timer = null;
      root.querySelector("#bous-minute").outerHTML = renderMinute();
      return true;
    }
    const go2 = t.closest("[data-mingo]");
    if (go2) {
      if (timer) {
        clearInterval(timer);
        timer = null;
        left = 0;
        delete go2.dataset.done;
        paint(root);
        return true;
      }
      left = 60;
      delete go2.dataset.done;
      timer = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          clearInterval(timer);
          timer = null;
          left = 0;
          const b = root.querySelector("[data-mingo]");
          if (b) b.dataset.done = "1";
          try {
            navigator.vibrate?.(200);
          } catch {
          }
        }
        paint(root);
      }, 1e3);
      paint(root);
      return true;
    }
    return false;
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

  // js/boussole.js
  var METEO = [
    [1, "\u26C8\uFE0F", "Orage"],
    [2, "\u{1F327}\uFE0F", "Pluie"],
    [3, "\u26C5", "Variable"],
    [4, "\u{1F324}\uFE0F", "Belles \xE9claircies"],
    [5, "\u2600\uFE0F", "Grand soleil"]
  ];
  var MAX_BOARD = 12;
  var pad2 = (n) => String(n).padStart(2, "0");
  var dayKey2 = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  var daysBack = (n) => [...Array(n)].map((_, i) => {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - (n - 1) + i);
    return d;
  });
  var B = () => {
    const b = carnet.boussole ||= {};
    b.h ||= {};
    b.b ||= [];
    b.pm ||= [];
    b.ad ||= {};
    b.ppl ||= [];
    if (typeof b.pn !== "string") b.pn = b.ppl.filter(Boolean).join(", ");
    if (!Array.isArray(b.pl)) b.pl = b.pn.split(/[,;\n]| et /).map((x) => x.trim()).filter(Boolean).slice(0, 8);
    if (!b.pl.length) b.pl = [""];
    b.ad.done ||= [];
    return b;
  };
  var prune = (b) => {
    const lim = /* @__PURE__ */ new Date();
    lim.setDate(lim.getDate() - 120);
    const min = dayKey2(lim);
    for (const k of Object.keys(b.h)) if (k < min) delete b.h[k];
    b.pm = b.pm.filter((k) => k >= min).sort();
    b.ad.done = b.ad.done.slice(-30);
  };
  var frDay = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(y, m - 1, d));
  };
  var dominant = (x) => {
    if (!x) return 0;
    const v = ["a", "b", "c"].map((k) => x[k]).filter(Boolean);
    if (!v.length) return 0;
    const n = {};
    v.forEach((m) => {
      n[m] = (n[m] || 0) + 1;
    });
    const max = Math.max(...Object.values(n)), top = v.filter((m) => n[m] === max);
    return x.c && top.includes(x.c) ? x.c : top[top.length - 1];
  };
  var sky = (m) => METEO.find(([v]) => v === m);
  var selDay = null;
  var folded = /* @__PURE__ */ new Set();
  var editing = /* @__PURE__ */ new Set();
  var noteOpen = false;
  var glanceOpen = true;
  var monthView = "m";
  var curDay = () => {
    const t = dayKey2(/* @__PURE__ */ new Date());
    if (!selDay || selDay > t) return t;
    const lim = /* @__PURE__ */ new Date();
    lim.setDate(lim.getDate() - 34);
    return selDay < dayKey2(lim) ? t : selDay;
  };
  var nowMoment = () => {
    const h = (/* @__PURE__ */ new Date()).getHours();
    return h < 11 ? "a" : h < 17 ? "b" : "c";
  };
  var FATIGUE = [[1, "\u{1F634}", "Tr\xE8s fatigu\xE9e"], [2, "\u{1F971}", "Fatigu\xE9e"], [3, "\u{1F610}", "\xC7a va"], [4, "\u{1F642}", "En forme"], [5, "\u26A1", "Pleine d'\xE9nergie"]];
  var fat = (v) => FATIGUE.find((f) => f[0] === v);
  var SHORT_M = [, "Orage", "Pluie", "Variable", "\xC9claircies", "Soleil"];
  var SHORT_F = [, "\xC9puis\xE9e", "Fatigu\xE9e", "\xC7a va", "En forme", "Au top"];
  var HM = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  function lastTime(b, day3, key, dflt) {
    const ks = Object.keys(b.h).filter((k) => k < day3 && Number.isInteger(b.h[k][key])).sort();
    return ks.length ? b.h[ks[ks.length - 1]][key] : dflt;
  }
  var timeRow = (b, day3, h, key, ic, label, dflt) => {
    const set = Number.isInteger(h[key]), v = set ? h[key] : lastTime(b, day3, key, dflt);
    return `
    <div class="bous__time">
      <span class="bous__mlabel">${ic ? ic + " " : ""}${label}</span>
      <div class="bous__tbox">
        <button class="bous__tbtn" data-tadj="${key}" data-d="-15" aria-label="${label} : 15 minutes plus t\xF4t">\u2212</button>
        <button class="bous__tval${set ? " is-set" : ""}" data-tok="${key}" data-v="${v}" aria-label="${label} : ${HM(v)}${set ? ", not\xE9" : ", toucher pour valider"}"><i class="bous__tick" aria-hidden="true">${set ? "\u2713" : ""}</i>${HM(v)}</button>
        <button class="bous__tbtn" data-tadj="${key}" data-d="15" aria-label="${label} : 15 minutes plus tard">+</button>
      </div>
    </div>`;
  };
  var TALK_LINKS = [["#r-rencontres", "\u{1F44B} Rencontres", "langues, lectures, clubs, amours"], ["#r-cours", "\u{1F3A8} Cours et ateliers", "danse, art, chant, sport"], ["#agenda", "\u{1F4C5} \xC9v\xE9nements \xE0 venir", "ce qui se passe en ville"]];
  var personRows = (b) => b.pl.map((n, i) => `
        <div class="tcard__person">
          <input class="bous__in tcard__pn" data-pl="${i}" maxlength="40" value="${esc(n)}" placeholder="${i ? "Pr\xE9nom" : "Ex. : L\xE9a"}" aria-label="Personne ${i + 1}">
          <button class="xgo xgo--line tcard__call" data-calcall="${i}" aria-label="Caler un moment pour parler \xE0 ${esc(n || "cette personne")}">\u{1F4C5} ${n ? `Parler \xE0 ${esc(n)}` : "Caler"}</button>
        </div>`).join("") + (b.pl.length < 8 ? `<button class="tcard__add" data-pladd aria-label="Ajouter une personne">\uFF0B Une personne</button>` : "");
  var talkOpen = null;
  function contactRow(b, day3, h, past) {
    const v = h.p, today4 = !past;
    return `
    <div class="bous__talk" id="bous-contact">
      <strong class="bous__talkh">Parler \xE0 quelqu'un</strong>
      <span class="bous__mlabel">J'ai vraiment parl\xE9 \xE0 quelqu'un ${today4 ? "aujourd'hui" : "ce jour-l\xE0"} ?</span>
      <div class="odbtns"><button class="xgo${v === 1 ? "" : " xgo--line"}" data-talk="1" aria-pressed="${v === 1}">\u2713 Oui</button><button class="xgo${v === 0 ? "" : " xgo--line"}" data-talk="0" aria-pressed="${v === 0}">Pas encore</button></div>
    </div>
    ${v === 0 && talkOpen === day3 ? `
    <div class="tcard">
      <div class="tcard__opt">
        <strong class="obc__t">\u{1F4AC} Parler \xE0 une ou deux personnes</strong>
        <div class="tcard__people" id="bous-calls">${personRows(b)}</div>
        <details class="tcard__why"><summary>\u{1F52C} Pourquoi \xE7a marche</summary>
          <p>Un petit message \xE0 quelqu'un qu'on n'a pas vu depuis un moment fait bien plus plaisir qu'on ne le croit, surtout quand on ne s'y attend pas. (Liu, Rim, Min et Min, 2023, 13 \xE9tudes)</p>
        </details>
      </div>
      <p class="tcard__or">et / ou</p>
      <div class="tcard__opt">
        <strong class="obc__t">\u{1F5E3}\uFE0F Parler \xE0 des inconnus</strong>
        <div class="tcard__links">${TALK_LINKS.map(([h2, l, d]) => `<a class="tcard__ln" href="${h2}">${l}<span>${d}</span></a>`).join("")}</div>
        <details class="tcard__why"><summary>\u{1F52C} Pourquoi \xE7a marche</summary>
          <p>Dans le train, les personnes \xE0 qui l'on demandait de parler \xE0 un inconnu ont fait un trajet plus agr\xE9able que les autres, alors qu'elles s'attendaient au contraire. (Epley et Schroeder, 2014)</p>
          <p>Un simple \xE9change chaleureux avec le serveur d'un caf\xE9 suffisait \xE0 mieux se sentir et \xE0 se sentir plus reli\xE9e. (Sandstrom et Dunn, 2014)</p>
        </details>
      </div>
    </div>` : ""}`;
  }
  var fatRow = (h) => `
    <div class="bous__moment bous__fat">
      <span class="bous__mlabel">Ma fatigue au r\xE9veil</span>
      <div class="bous__sky" role="radiogroup" aria-label="Ma fatigue au r\xE9veil">
        ${FATIGUE.map(([v, e, l]) => `<button class="bous__skybtn" role="radio" aria-checked="${h.f === v}" aria-label="${l}" title="${l}" data-fat="${v}"><span aria-hidden="true">${e}</span><small aria-hidden="true">${SHORT_F[v]}</small></button>`).join("")}
      </div>
    </div>
`;
  var hoursSpan = 7;
  var HCOL = { l: "#C2561A", w: "#2F5FC4", d: "#0B6E4F", k: "#6A4BC4" };
  var HLAB = { l: "Lever", w: "D\xE9but", d: "D\xEEner", k: "Coucher" };
  var tval = (a, m) => Number.isInteger(m) ? (a === "k" || a === "d") && m < 720 ? m + 1440 : m : null;
  var median = (v) => {
    const s = v.slice().sort((x, y) => x - y), n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  };
  function hoursChart(b, day3, n) {
    const days = daysBack(n), today4 = dayKey2(/* @__PURE__ */ new Date()), keys = days.map(dayKey2);
    const pts = keys.map((k) => {
      const x = b.h[k] || {}, o = {};
      ["l", "w", "d", "k"].forEach((a) => {
        const v = tval(a, x[a]);
        if (v !== null) o[a] = v;
      });
      return o;
    });
    const all = [].concat(...pts.map((o) => Object.values(o)));
    const pts0 = all.length;
    if (!pts0) all.push(390, 1290);
    const W2 = 340, H2 = 250, L2 = 34, R = 6, T2 = 8, BOT = 22, GAP = 28, pw = W2 - L2 - R, ph = H2 - T2 - BOT;
    const mor = [].concat(...pts.map((o) => [o.l, o.w])).filter((x) => x !== void 0), eve = [].concat(...pts.map((o) => [o.d, o.k])).filter((x) => x !== void 0);
    const span = (v) => {
      let a = Math.floor((Math.min(...v) - 50) / 60) * 60, z = Math.ceil((Math.max(...v) + 50) / 60) * 60;
      if (z - a < 180) {
        const c = Math.round((a + z) / 120) * 60;
        a = c - 90 - (c - 90) % 60;
        z = a + 180;
      }
      return [a, z];
    };
    let segs;
    const sm = mor.length && span(mor), se = eve.length && span(eve);
    if (sm && se && sm[1] + 120 <= se[0]) {
      const tot = sm[1] - sm[0] + se[1] - se[0], h1 = (ph - GAP) * (sm[1] - sm[0]) / tot;
      segs = [[sm[0], sm[1], T2, T2 + h1], [se[0], se[1], T2 + h1 + GAP, T2 + ph]];
    } else {
      const v = span(all);
      segs = [[v[0], v[1], T2, T2 + ph]];
    }
    const Y = (m) => {
      const s0 = segs[0], s1 = segs[segs.length - 1];
      if (m <= s0[1]) return s0[2] + (m - s0[0]) / (s0[1] - s0[0]) * (s0[3] - s0[2]);
      if (m >= s1[0]) return s1[2] + (m - s1[0]) / (s1[1] - s1[0]) * (s1[3] - s1[2]);
      return s0[3] + (m - s0[1]) / (s1[0] - s0[1]) * GAP;
    };
    const cw = pw / n, X2 = (i) => L2 + cw * (i + 0.5);
    const big2 = n <= 7, rd = big2 ? 5 : 2.6, bw = Math.max(3, Math.min(cw * 0.5, 16));
    let g = "";
    segs.forEach(([a, z]) => {
      const st2 = z - a > 360 ? 120 : 60;
      for (let m = a; m <= z; m += st2) g += `<line x1="${L2}" x2="${W2 - R}" y1="${Y(m)}" y2="${Y(m)}" class="bhours__grid"/><text x="${L2 - 5}" y="${Y(m) + 3.5}" text-anchor="end" class="bhours__ax">${m / 60 % 24} h</text>`;
    });
    if (segs.length > 1) {
      const ya = segs[0][3] + 7, yb = segs[1][2] - 7;
      g += `<rect x="${L2}" width="${pw}" y="${ya}" height="${yb - ya}" class="bhours__cut"/>`;
    }
    ["l", "w", "d", "k"].forEach((a) => {
      const v = pts.map((o) => o[a]).filter((x) => x !== void 0);
      if (v.length >= 3) {
        const md = median(v);
        g += `<rect x="${L2}" width="${pw}" y="${Y(md - 45)}" height="${Y(md + 45) - Y(md - 45)}" fill="${HCOL[a]}" opacity=".10" rx="3"/><line x1="${L2}" x2="${W2 - R}" y1="${Y(md)}" y2="${Y(md)}" stroke="${HCOL[a]}" stroke-dasharray="3 3" opacity=".55"/>`;
      }
    });
    const wd = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
    pts.forEach((o, i) => {
      const k = keys[i], v = Object.values(o), x = X2(i), sel = k === day3 && k !== today4;
      let c = `<rect x="${L2 + cw * i}" y="${T2}" width="${cw}" height="${ph + BOT}" fill="transparent"/>`;
      if (sel) c += `<rect x="${L2 + cw * i + 1}" y="${T2}" width="${cw - 2}" height="${ph}" rx="4" class="bhours__sel"/>`;
      if (v.length > 1) c += `<rect x="${x - bw / 2}" width="${bw}" y="${Y(Math.min(...v))}" height="${Y(Math.max(...v)) - Y(Math.min(...v))}" rx="${bw / 2}" class="bhours__bar"/>`;
      ["l", "w", "d", "k"].forEach((a) => {
        if (o[a] !== void 0) c += `<circle cx="${x}" cy="${Y(o[a])}" r="${rd}" fill="${HCOL[a]}" stroke="#fff" stroke-width="${big2 ? 1.5 : 0.8}"/>`;
      });
      const d = days[i], lab = big2 ? wd.format(d).replace(".", "") : d.getDay() === 1 ? String(d.getDate()) : "";
      if (lab) c += `<text x="${x}" y="${H2 - 6}" text-anchor="middle" class="bhours__ax${k === today4 ? " is-today" : ""}">${lab}</text>`;
      const desc = ["l", "w", "d", "k"].filter((a) => o[a] !== void 0).map((a) => `${HLAB[a].toLowerCase()} ${HM(o[a] % 1440)}`).join(", ");
      g += `<g class="bhours__day" data-bday="${k}" role="button" tabindex="0" aria-label="${frDay(k)}${desc ? " : " + desc : ", rien de not\xE9"}">${c}</g>`;
    });
    return `<svg class="bhours__svg" viewBox="0 0 ${W2} ${H2}" role="group" aria-label="Mes heures, ${n} derniers jours">${g}</svg>`;
  }
  function hoursView(b, day3) {
    return `
      <div class="bhours__seg bhours__seg--sub" role="group" aria-label="P\xE9riode">${[[7, "7 jours"], [35, "5 semaines"]].map(([v, l]) => `<button class="bhours__sbtn" data-hspan="${v}" aria-pressed="${hoursSpan === v}">${l}</button>`).join("")}</div>
      ${hoursChart(b, day3, hoursSpan)}
      <p class="bous__legend bhours__leg">${["l", "w", "d", "k"].map((a) => `<span><i style="background:${HCOL[a]}"></i>${HLAB[a]}</span>`).join("")}<span><i class="bhours__band"></i>\xB1 45 min de mon heure habituelle</span></p>`;
  }
  function renderHumeur() {
    const b = B(), today4 = dayKey2(/* @__PURE__ */ new Date()), day3 = curDay(), past = day3 !== today4;
    const h = b.h[day3] || {}, cur = past ? "" : nowMoment();
    const longDay = (k) => {
      const [y, m, d] = k.split("-").map(Number);
      return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
    };
    const reps = carnet.reperes?.d || {};
    const week = daysBack(7), month = daysBack(35);
    const wd = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
    return `
  <section class="bous" id="bous-humeur" aria-labelledby="bh-humeur">
    ${past ? `<div class="bous__past"><span>\u270F\uFE0F Je compl\xE8te : <b>${longDay(day3)}</b></span><button class="xlink" data-bday="${today4}">Aujourd'hui \u203A</button></div>` : ""}
    ${(() => {
      const groups = [
        // Sous-parties sans icône : l'icône devant « Ce midi » la mettait au même niveau que « Mon humeur ».
        ["a", "", past ? "Le matin" : "Ce matin", [["mood", "a"], ["time", "l", "", "Mon lever", 390], ["fat"], ["time", "w", "", "D\xE9but de ma journ\xE9e", 510]]],
        ["b", "", past ? "Le midi" : "Ce midi", [["mood", "b"]]],
        ["c", "", past ? "Le soir" : "Ce soir", [["mood", "c"], ["talk"], ["time", "d", "", "Mon d\xEEner", 1170], ["time", "k", "", "Mon coucher", 1290]]]
      ];
      const isSet = (it) => it[0] === "mood" ? !!h[it[1]] : it[0] === "time" ? Number.isInteger(h[it[1]]) : it[0] === "fat" ? !!h.f : h.p === 1 || h.p === 0;
      const id = (it) => it[0] === "mood" || it[0] === "time" ? it[1] : it[0];
      const line = (it, txt, val) => `<button class="bous__done" data-bedit="${id(it)}"><span>${txt}</span><em>${val || ""}</em><b aria-hidden="true">\u2713</b></button>`;
      const item = (it, g) => {
        const open = true;
        if (it[0] === "mood") {
          const sk = sky(h[it[1]]);
          return open ? `
      <div class="bous__moment">
        <span class="bous__mlabel">Mon humeur</span>
        <div class="bous__sky" role="radiogroup" aria-label="Mon humeur : ${g[2].toLowerCase()}">
          ${METEO.map(([v, e, l]) => `<button class="bous__skybtn" role="radio" aria-checked="${h[it[1]] === v}" aria-label="${l}" title="${l}" data-mood="${v}" data-moment="${it[1]}"><span aria-hidden="true">${e}</span><small aria-hidden="true">${SHORT_M[v]}</small></button>`).join("")}
        </div>
      </div>` : line(it, "Mon humeur", `${sk[1]} ${SHORT_M[h[it[1]]]}`);
        }
        if (it[0] === "time") return open ? timeRow(b, day3, h, it[1], it[2], it[3], it[4]) : line(it, it[3], HM(h[it[1]]));
        if (it[0] === "fat") return open ? fatRow(h) : line(it, "Ma fatigue au r\xE9veil", `${fat(h.f)[1]} ${SHORT_F[h.f]}`);
        return contactRow(b, day3, h, past);
      };
      return groups.map((g) => {
        const busy = (it) => editing.has(id(it)) || it[0] === "talk" && talkOpen === day3;
        const left2 = g[3].filter((it) => !isSet(it) || busy(it));
        const show = !folded.has(g[0]) && (left2.length > 0 || editing.has("g" + g[0]));
        const badge2 = g[3].some((it) => !isSet(it)) ? `<span class="bous__badge" aria-label="${g[3].length - left2.length} sur ${g[3].length} not\xE9">${g[3].length - left2.length}/${g[3].length}</span>` : `<span class="bous__badge is-ok" aria-label="tout est not\xE9">\u2713</span>`;
        if (!show) return `<button class="bous__gsum" data-bedit="g${g[0]}" aria-expanded="false"><span>${g[2]}</span>${badge2}<i class="bous__chev" aria-hidden="true">\u203A</i></button>`;
        return `<div class="bous__group${g[0] === cur ? " is-now" : ""}"><button class="bous__ghead" data-bfold="${g[0]}" aria-expanded="true"><span>${g[2]}</span>${badge2}<i class="bous__chev is-open" aria-hidden="true">\u203A</i></button><div class="bous__gitems">${g[3].map((it) => item(it, g)).join("")}</div></div>`;
      }).join("");
    })()}
    ${h.n && !noteOpen ? `<button class="bous__gsum" data-bnote aria-expanded="false"><span>Un mot sur la journ\xE9e</span><span class="bous__badge is-ok" aria-label="not\xE9">\u2713</span><i class="bous__chev" aria-hidden="true">\u203A</i></button>` : `
    <div class="bous__group bous__notebox"><label class="bous__ghead" for="bous-note"><span>Un mot sur la journ\xE9e <small>(facultatif)</small></span></label>
    <div class="bous__gitems"><textarea id="bous-note" class="bous__note" data-mnote rows="2" maxlength="1000" placeholder="Ex. : super cours de danse, un peu fatigu\xE9e le soir">${esc(h.n || "")}</textarea>
    <p class="bous__saved" id="bous-saved" aria-live="polite">${h.n ? "Enregistr\xE9 sur ce t\xE9l\xE9phone" : ""}</p>
    <button class="xgo bous__noteok" data-bnoteok${h.n ? "" : " hidden"}>\u2713 C'est not\xE9</button></div></div>`}
    <details class="tcard__why"><summary>\u{1F52C} Pourquoi des heures r\xE9guli\xE8res aident le moral</summary>
      <p>Les personnes qui se l\xE8vent, mangent, voient du monde et se couchent \xE0 peu pr\xE8s aux m\xEAmes heures chaque jour sont un peu plus satisfaites de leur vie et se sentent mieux. (Margraf et coll., 2016, 8 095 personnes aux \xC9tats-Unis, en Russie et en Allemagne)</p>
      <p>Quand l'horloge interne est bien r\xE9gl\xE9e, avec des jours actifs et des nuits calmes, l'humeur est plus stable et la satisfaction de vie plus haute. (Lyall et coll., 2018, 91 000 personnes)</p>
      <p>Chez de jeunes m\xE9decins, plus les heures de sommeil changeaient d'un jour \xE0 l'autre, plus le moral du lendemain baissait. (Fang et coll., 2021)</p>
    </details>

    <details class="bous__glance bous__mois"${glanceOpen ? " open" : ""}><summary>\u{1F5D3}\uFE0F Mon mois</summary>
      <div class="bhours__seg" role="group" aria-label="Couleur des jours">${[["m", "Humeur"], ["f", "Fatigue"], ["h", "Heures"]].map(([v, l]) => `<button class="bhours__sbtn" data-mview="${v}" aria-pressed="${monthView === v}">${l}</button>`).join("")}</div>
      ${monthView === "h" ? hoursView(b, day3) : `<div class="bous__month" aria-label="${monthView === "f" ? "Fatigue au r\xE9veil" : "Humeur"} des 35 derniers jours">
        ${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<b class="bous__wd">${x}</b>`).join("")}
        ${'<span class="bous__cell is-blank"></span>'.repeat((month[0].getDay() + 6) % 7)}
        ${month.map((d) => {
      const k = dayKey2(d), x = b.h[k];
      const v = monthView === "f" ? x?.f || 0 : dominant(x), nm = v ? (monthView === "f" ? SHORT_F : SHORT_M)[v] : "rien de not\xE9";
      return `<button class="bous__cell${v ? ` is-${monthView}${v}` : ""}${k === today4 ? " is-today" : ""}${k === day3 ? " is-sel" : ""}" data-bday="${k}" aria-label="${longDay(k)} : ${nm}, compl\xE9ter">${d.getDate()}</button>`;
    }).join("")}
      </div>
      <p class="bous__legend bmois__leg">${(monthView === "f" ? [5, 4, 3, 2, 1] : [5, 4, 3, 2, 1]).map((v) => `<span><i class="bous__sw is-${monthView}${v}"></i>${(monthView === "f" ? SHORT_F : SHORT_M)[v]}</span>`).join("")}</p>`}
      ${(() => {
      const notes = week.map((d) => [d, b.h[dayKey2(d)]?.n]).filter(([, n]) => n).reverse();
      return notes.length ? `<h4 class="gtips__title">Mes mots de la semaine</h4><ul class="bous__notes">${notes.map(([d, n]) => `<li><span>${wd.format(d)}</span> ${esc(n)}</li>`).join("")}</ul>` : "";
    })()}
    </details>
  </section>`;
  }
  function renderBoard() {
    const b = B();
    return `
  <section class="bous" id="bous-board" aria-label="Mes objectifs">
    <div class="bous__board">
      ${b.b.map((c, i) => `
        <article class="bous__card" data-card="${esc(c.id)}">
          <h4 class="bous__ctitle">Objectif ${i + 1}</h4>
          <label>\u2728 Mon souhait<textarea rows="2" maxlength="200" data-wf="w" placeholder="Ex. : jouer dans une pi\xE8ce cette ann\xE9e">${esc(c.w || "")}</textarea></label>
          <label>\u{1F308} Le meilleur r\xE9sultat<textarea rows="2" maxlength="200" data-wf="o" placeholder="Ce que je ressentirai, ce qui changera">${esc(c.o || "")}</textarea></label>
          <label>\u{1FAA8} Mon obstacle<textarea rows="2" maxlength="200" data-wf="ob" placeholder="Ce qui, en moi, peut m'arr\xEAter">${esc(c.ob || "")}</textarea></label>
          <label>\u{1F9ED} Mon plan : si [mon obstacle], alors je\u2026<textarea rows="2" maxlength="200" data-wf="p" placeholder="Ex. : si j'ai le trac, alors je respire trois fois et j'y vais">${esc(c.p || "")}</textarea></label>
          <button class="bous__del" data-wdel="${esc(c.id)}">Retirer cet objectif</button>
        </article>`).join("")}
    </div>
    ${b.b.length < MAX_BOARD ? `<button class="btn bous__add" data-wnew>\uFF0B Ajouter un objectif</button>` : `<p class="bous__hint">${MAX_BOARD} objectifs au maximum.</p>`}
    <p class="bous__saved" id="woop-saved" aria-live="polite"></p>
  </section>`;
  }
  async function fillBoard(root) {
    for (const el of root.querySelectorAll("[data-img]")) {
      const id = el.dataset.img;
      if (!id) continue;
      const p = await photos.get(id).catch(() => null);
      if (p?.dataUrl) el.innerHTML = `<img src="${p.dataUrl}" alt="">`;
    }
  }
  function renderCreer() {
    const b = B(), today4 = dayKey2(/* @__PURE__ */ new Date()), ad = b.ad, day3 = curDay(), past = day3 !== today4;
    const [y, m, d] = day3.split("-").map(Number);
    const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
    const pm = past ? `data-pmday="${day3}"` : "data-pm";
    return `
  <section class="bous" id="bous-creer" aria-labelledby="bc-t">
    <h4 class="gtips__title" id="bc-t">Mes pages du matin</h4>
    <p class="bous__date">${past ? "\u270F\uFE0F " : ""}${long}</p>
    <label class="reperes__check bous__pm"><input type="checkbox" ${pm} ${b.pm.includes(day3) ? "checked" : ""}> Pages faites</label>

    <h4 class="gtips__title">Mon prochain rendez-vous cr\xE9atif</h4>
    <label class="bous__label">Le jour<input class="bous__in" type="date" data-ad="date" value="${esc(ad.date || "")}"></label>
    <label class="bous__label">Le lieu <small>(facultatif)</small><input class="bous__in" type="text" maxlength="120" data-ad="idea" value="${esc(ad.idea || "")}"></label>
    <button class="xgo xgo--line bous__cal" data-calrv>\u{1F4C5} Je le cale dans mon agenda</button>
    ${past ? `<label class="reperes__check bous__pm"><input type="checkbox" data-adday="${day3}" ${ad.done.some((x) => x.d === day3) ? "checked" : ""}> RV cr\xE9atif fait le ${long}</label>` : `<label class="reperes__check bous__pm"><input type="checkbox" data-adone ${ad.done.some((x) => x.d === (ad.date || today4)) ? "checked" : ""}> RV cr\xE9atif fait${ad.date && ad.date !== today4 ? "" : " aujourd'hui"}</label>`}
  </section>`;
  }
  function saveNote(t, root) {
    const b = B(), k = curDay();
    const h = b.h[k] ||= {};
    const v = t.value.trim().slice(0, 1e3);
    if (v) h.n = v;
    else delete h.n;
    save();
    const ok = root.querySelector("#bous-saved");
    noteOpen = true;
    if (ok) ok.textContent = v ? "Enregistr\xE9 sur ce t\xE9l\xE9phone" : "";
    const done2 = root.querySelector("[data-bnoteok]");
    if (done2) done2.hidden = !v;
  }
  function rerender(root, id, html) {
    const el = root.querySelector(`#${id}`);
    if (el) el.outerHTML = html;
  }
  function onClick(e, root) {
    const t = e.target;
    const mood = t.closest("[data-mood]");
    if (mood) {
      const b = B(), k = curDay();
      const v = Number(mood.dataset.mood), mo = mood.dataset.moment;
      if (!["a", "b", "c"].includes(mo)) return true;
      const h = b.h[k] ||= {};
      if (h[mo] === v) delete h[mo];
      else h[mo] = v;
      editing.delete(mo);
      prune(b);
      save();
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const ta = t.closest("[data-tadj]"), tk = t.closest("[data-tok]");
    if (ta || tk) {
      const b = B(), key = (ta || tk).dataset.tadj || (ta || tk).dataset.tok;
      if (!["l", "w", "d", "k"].includes(key)) return true;
      const h = b.h[curDay()] ||= {};
      const base = Number(root.querySelector(`[data-tok="${key}"]`)?.dataset.v);
      if (ta) {
        h[key] = (((Number.isInteger(base) ? base : 0) + Number(ta.dataset.d)) % 1440 + 1440) % 1440;
        editing.add(key);
      } else if (editing.has(key) || !Number.isInteger(h[key])) {
        h[key] = Number.isInteger(base) ? base : 0;
        editing.delete(key);
      } else delete h[key];
      prune(b);
      save();
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const tl = t.closest("[data-talk]");
    if (tl) {
      const b = B(), h = b.h[curDay()] ||= {}, v = Number(tl.dataset.talk);
      if (v === 0 && h.p === 0 && talkOpen !== curDay()) talkOpen = curDay();
      else {
        if (h.p === v) delete h.p;
        else h.p = v;
        talkOpen = h.p === 0 ? curDay() : null;
      }
      editing.delete("talk");
      prune(b);
      save();
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const ft = t.closest("[data-fat]");
    if (ft) {
      const b = B(), h = b.h[curDay()] ||= {}, v = Number(ft.dataset.fat);
      if (h.f === v) delete h.f;
      else h.f = v;
      editing.delete("fat");
      prune(b);
      save();
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const cc = t.closest("[data-calcall]");
    if (cc) {
      const b = B(), n = (b.pl[Number(cc.dataset.calcall)] || "").trim();
      openQuick(
        { id: "parler-" + (n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "quelquun"), name: `\u{1F4AC} Parler \xE0 ${n || "quelqu'un"}`, details: "Ma boussole" },
        { minutes: 15, start: b.ct, onTime: (m) => {
          B().ct = m;
          save();
        } }
      );
      return true;
    }
    if (t.closest("[data-pladd]")) {
      const b = B();
      if (b.pl.length < 8) {
        b.pl.push("");
        save();
      }
      const c = document.getElementById("bous-calls");
      if (c) c.innerHTML = personRows(b);
      c?.querySelector(`[data-pl="${b.pl.length - 1}"]`)?.focus();
      return true;
    }
    if (t.closest("[data-calrv]")) {
      const ad = B().ad, today4 = dayKey2(/* @__PURE__ */ new Date());
      const days = ad.date && ad.date >= today4 ? [/* @__PURE__ */ new Date(ad.date + "T12:00:00")] : nextDays();
      openPlan({ id: "rv-creatif", name: `\u270D\uFE0F Rendez-vous cr\xE9atif${ad.idea ? " : " + ad.idea : ""}`, address: ad.idea || "", details: "Ma boussole \xB7 The Artist's Way" }, { days, minutes: 120 });
      return true;
    }
    if (t.closest("[data-bnoteok]")) {
      noteOpen = false;
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    if (t.closest("[data-bnote]")) {
      noteOpen = true;
      rerender(root, "bous-humeur", renderHumeur());
      root.querySelector("#bous-note")?.focus();
      return true;
    }
    const bf = t.closest("[data-bfold]");
    if (bf) {
      const g = bf.dataset.bfold;
      if (["a", "b", "c"].includes(g)) {
        folded.add(g);
        editing.delete("g" + g);
      }
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const be = t.closest("[data-bedit]");
    if (be) {
      const k = be.dataset.bedit;
      if (/^(g[abc]|[abc]|l|w|d|k|fat|talk)$/.test(k)) {
        editing.add(k);
        if (k[0] === "g") folded.delete(k[1]);
      }
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const mv = t.closest("[data-mview]");
    if (mv) {
      monthView = ["f", "h"].includes(mv.dataset.mview) ? mv.dataset.mview : "m";
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const hs = t.closest("[data-hspan]");
    if (hs) {
      hoursSpan = Number(hs.dataset.hspan) === 35 ? 35 : 7;
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    const gl = t.closest(".bous__glance > summary");
    if (gl) {
      glanceOpen = !gl.parentElement.open;
      return false;
    }
    const bd = t.closest("[data-bday]");
    if (bd) {
      editing.clear();
      folded.clear();
      noteOpen = false;
      if (bd.closest(".bous__glance:not(.bous__hours)")) glanceOpen = true;
      selDay = bd.dataset.bday === dayKey2(/* @__PURE__ */ new Date()) ? null : bd.dataset.bday;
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
      undoToast("Objectif retir\xE9", () => {
        const bb = B();
        if (c && !bb.b.includes(c)) bb.b.splice(Math.max(0, at), 0, c);
        save();
        rerender(root, "bous-board", renderBoard());
        fillBoard(root);
      }, () => {
        if (c?.ph) photos.delete(c.ph).catch(() => {
        });
      });
      return true;
    }
    return false;
  }
  async function onChange(e, root) {
    const t = e.target;
    if (t.matches("[data-mnote]")) {
      saveNote(t, root);
      return true;
    }
    if (t.matches("[data-pl]")) {
      const b = B(), i = Number(t.dataset.pl), n = t.value.slice(0, 40);
      b.pl[i] = n;
      b.pn = b.pl.map((x2) => x2.trim()).filter(Boolean).join(", ");
      save();
      const btn = t.parentNode.querySelector("[data-calcall]"), x = `\u{1F4C5} ${n.trim() ? `Parler \xE0 ${esc(n.trim())}` : "Caler"}`;
      if (btn && btn.innerHTML !== x) btn.innerHTML = x;
      return true;
    }
    if (t.matches("[data-wf]")) {
      const c = B().b.find((x) => x.id === t.closest("[data-card]").dataset.card);
      if (c) {
        c[t.dataset.wf] = t.value.slice(0, 200);
        save();
        const ok = root.querySelector("#woop-saved");
        if (ok) ok.textContent = "Enregistr\xE9 \u2713";
      }
      return true;
    }
    if (t.matches("[data-wadd]")) {
      const file = t.files?.[0];
      if (!file) return true;
      try {
        const dataUrl = await compress(file);
        const ph = "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        await photos.put({ id: ph, placeId: "boussole", dataUrl, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
        const b = B();
        b.b.push({ id: "c" + ph.slice(1), ph });
        save();
        rerender(root, "bous-board", renderBoard());
        fillBoard(root);
      } catch {
        toast("Cette image n'a pas pu \xEAtre lue.");
      }
      return true;
    }
    if (t.matches("[data-pm]")) {
      const b = B(), k = dayKey2(/* @__PURE__ */ new Date());
      b.pm = b.pm.filter((x) => x !== k);
      if (t.checked) b.pm.push(k);
      prune(b);
      save();
      rerender(root, "bous-creer", renderCreer());
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    if (t.matches("[data-pmday]") || t.matches("[data-adday]")) {
      const b = B(), d = t.dataset.pmday || t.dataset.adday;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > dayKey2(/* @__PURE__ */ new Date())) return true;
      if (t.dataset.pmday) {
        b.pm = b.pm.filter((x) => x !== d);
        if (t.checked) b.pm.push(d);
        b.pm.sort();
      } else {
        b.ad.done = b.ad.done.filter((x) => x.d !== d);
        if (t.checked) b.ad.done.push({ d, idea: "" });
        b.ad.done.sort((x, y) => x.d < y.d ? -1 : 1);
        b.ad.done = b.ad.done.slice(-30);
      }
      save();
      rerender(root, "bous-humeur", renderHumeur());
      rerender(root, "bous-creer", renderCreer());
      return true;
    }
    if (t.matches("[data-adone]")) {
      const ad = B().ad, d = ad.date || dayKey2(/* @__PURE__ */ new Date());
      ad.done = ad.done.filter((x) => x.d !== d);
      if (t.checked) ad.done.push({ d, idea: ad.idea || "" });
      ad.done = ad.done.slice(-30);
      save();
      rerender(root, "bous-humeur", renderHumeur());
      return true;
    }
    if (t.matches("[data-ad]")) {
      const ad = B().ad;
      const v = t.value.trim();
      if (v) ad[t.dataset.ad] = v.slice(0, 120);
      else delete ad[t.dataset.ad];
      save();
      if (t.dataset.ad === "date") {
        rerender(root, "bous-humeur", renderHumeur());
        rerender(root, "bous-creer", renderCreer());
      }
      return true;
    }
    return false;
  }

  // js/guides.js
  var site = (s) => `
  <a class="gsite gsite--${s.tone || "jade"}" href="${s.url}" target="_blank" rel="noopener noreferrer">
    <span class="gsite__strip" aria-hidden="true"></span>
    <span class="gsite__body">
      <span class="gsite__tag">${s.tag}${s.lang ? ` <span class="gsite__lang">${s.lang}</span>` : ""}</span>
      <span class="gsite__name">${s.name}</span>
      ${s.points?.length ? `<ul class="gsite__points">${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>` : ""}
      <span class="gsite__go">Ouvrir \u2197</span>
    </span>
  </a>`;
  var fiche = (id, label, meta2) => `<button class="pick" data-open="${id}"><span class="pick__name">${label}</span><span class="pick__meta">${meta2}</span></button>`;
  var rub = (id, label) => `<a class="glink" href="#r-${id}">${label} \u203A</a>`;
  var lieu = (l) => `
  <div class="glieu">
    <h4 class="glieu__name">${l.name}</h4>
    <p class="glieu__addr">${l.addr}</p>
    <ul class="gsite__points">${l.points.map((p) => `<li>${p}</li>`).join("")}</ul>
    <p class="glieu__links"><a href="${l.url}" target="_blank" rel="noopener noreferrer">Site \u2197</a> \xB7 <a href="https://www.google.com/maps/dir/?api=1&amp;travelmode=transit&amp;destination=${encodeURIComponent(l.dest)}" target="_blank" rel="noopener noreferrer">Itin\xE9raire \u2197</a></p>
  </div>`;
  var sites = (list2) => `<div class="gsites">${list2.map(site).join("")}</div>`;
  var intro = (t) => `<p class="gintro">${t}</p>`;
  var A = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  var PM = (id) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
  var PMQ = (title) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(title)}`;
  var NINDS = "https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-understanding-sleep";
  var S = {
    monk: A(PMQ("The Social Rhythm Metric. An instrument to quantify the daily rhythms of life"), "Monk et coll., 1990"),
    windred: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/", "Windred et coll., 2024"),
    phillips: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5468315/", "Phillips et coll., 2017"),
    wright: A(PM(23910656), "Wright et coll., 2013"),
    brooks: A(PM(16796222), "Brooks et Lack, 2006"),
    drake: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3805807/", "Drake et coll., 2013"),
    stutz: A(PM(30374942), "Stutz et coll., 2019"),
    kredlow: A(PMQ("The effects of physical activity on sleep: a meta-analytic review"), "Kredlow et coll., 2015"),
    ebrahim: A(PM(23347102), "Ebrahim et coll., 2013"),
    chang: A(PM(25535358), "Chang et coll., 2015"),
    gooley: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3047226/", "Gooley et coll., 2011"),
    scullin: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5758411/", "Scullin et coll., 2018"),
    watson: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/", "Watson et coll., 2015"),
    morin: A(PMQ("Psychological and behavioral treatment of insomnia: update of the recent evidence (1998-2004)"), "Morin et coll., 2006"),
    czeisler: A(PM(10381883), "Czeisler et coll., 1999"),
    roenneberg: A(PMQ("A marker for the end of adolescence"), "Roenneberg et coll., 2004"),
    wittmann: A(PM(16687322), "Wittmann et coll., 2006"),
    ninds: A(NINDS, "NIH, 2025"),
    vandongen: A(PM(12683469), "Van Dongen et coll., 2003"),
    xie: A(PMQ("Sleep drives metabolite clearance from the adult brain"), "Xie et coll., 2013"),
    diekelmann: A("https://www.nature.com/articles/nrn2762", "Diekelmann et Born, 2010"),
    wilson: A(PM(8036517), "Wilson et McNaughton, 1994"),
    yoo: A(PM(17956744), "Yoo et coll., 2007"),
    helm: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC3237718/", "van der Helm et coll., 2011"),
    dement: A(PMQ("The relation of eye movements during sleep to dream activity: an objective method for the study of dreaming"), "Dement et Kleitman, 1957"),
    siclari: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC5462120/", "Siclari et coll., 2017"),
    nielsen: A(PMQ("Immediate and delayed incorporations of events into dreams: further replication and implications for dream function"), "Nielsen et coll., 2004"),
    morgenthaler: A(PM(29852917), "Morgenthaler et coll., 2018"),
    saunders: A(PM(27337287), "Saunders et coll., 2016"),
    depner: A(PM(30827911), "Depner et coll., 2019"),
    sandstrom: A(PMQ("Social interactions and well-being: the surprising power of weak ties"), "Sandstrom et Dunn, 2014"),
    epley: A(PM(25019381), "Epley et Schroeder, 2014"),
    harvey: A(PM(12186352), "Harvey, 2002"),
    carney: A("https://doi.org/10.1207/s15402010bsm0401_2", "Carney et Waters, 2006"),
    margraf: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC4783111/", "Margraf et coll., 2016"),
    lyall: A("https://pmc.ncbi.nlm.nih.gov/articles/PMC6154782/", "Lyall et coll., 2018"),
    burkhart: A(PM(20030543), "Burkhart et Phelps, 2009")
  };
  var OK = "ok";
  var PISTE = "piste";
  var FRISE = [
    {
      k: "lever",
      e: "\u{1F441}\uFE0F",
      tone: "marigold",
      h: 7,
      t: "Lever",
      i: "\xC0 peu pr\xE8s \xE0 la m\xEAme heure, week-end compris.",
      facts: [
        [OK, "Des horaires r\xE9guliers d'un jour \xE0 l'autre sont li\xE9s \xE0 une meilleure sant\xE9, plus encore que le nombre d'heures dormies.", `${S.windred}, ${S.phillips}`],
        [OK, "On ne rattrape pas son sommeil le week-end : dormir plus le samedi et le dimanche n'a pas effac\xE9 les effets d'une semaine de nuits courtes, revenus d\xE8s le lundi. Et la grasse matin\xE9e d\xE9cale l'horloge, comme un petit d\xE9calage horaire.", `${S.depner}, ${S.wittmann}`]
      ]
    },
    {
      k: "lumiere",
      e: "\u2600\uFE0F",
      tone: "marigold",
      h: 7.5,
      t: "Lumi\xE8re du matin",
      i: "Dehors, m\xEAme par temps gris.",
      facts: [
        [OK, "La lumi\xE8re du jour, m\xEAme nuageuse, est bien plus forte qu'une lampe. C'est le r\xE9glage le plus puissant de l'horloge interne.", S.wright],
        [OK, "Une semaine de camping, au rythme du soleil et sans lumi\xE8re artificielle, a avanc\xE9 l'horloge d'environ deux heures : on avait sommeil plus t\xF4t, et on se r\xE9veillait plus facilement.", S.wright]
      ]
    },
    {
      k: "contact",
      e: "\u{1F4AC}",
      tone: "jade",
      h: 8,
      t: "Premi\xE8re vraie conversation",
      i: "Un caf\xE9, un appel avec quelqu'un. Pas un simple message.",
      facts: [
        [OK, "Les rendez-vous de la journ\xE9e avec les autres servent aussi de rep\xE8res \xE0 l'horloge, en plus de la lumi\xE8re.", S.monk],
        [OK, "La recherche compte un rep\xE8re comme tenu quand il est v\xE9cu \xE0 45 minutes pr\xE8s de son heure habituelle : pas besoin d'\xEAtre exacte \xE0 la minute.", S.monk],
        [OK, "Dans quatre pays, les personnes aux journ\xE9es les plus r\xE9guli\xE8res avec les autres avaient une meilleure sant\xE9 mentale et moins d'anxi\xE9t\xE9.", S.margraf]
      ]
    },
    {
      k: "debut",
      e: "\u{1F4BC}",
      tone: "jade",
      h: 9,
      t: "D\xE9but du travail",
      i: "Ou la premi\xE8re activit\xE9, le week-end.",
      facts: [
        [OK, "Commencer le travail, ou sa premi\xE8re activit\xE9, vers la m\xEAme heure chaque jour fait partie des cinq rep\xE8res suivis par la recherche sur les rythmes du quotidien.", S.monk],
        [OK, "\xCAtre du matin ou du soir est en partie inn\xE9. Quand on peut choisir, caler les t\xE2ches qui demandent de l'attention sur ses heures les plus vives.", S.roenneberg]
      ]
    },
    {
      k: "sieste",
      e: "\u{1F4A4}",
      tone: "jade",
      h: 14,
      t: "Une sieste ?",
      i: "10 minutes, en d\xE9but d'apr\xE8s-midi.",
      facts: [
        [OK, "Une sieste de 10 minutes a redonn\xE9 de la vigilance pendant plus de deux heures.", S.brooks],
        [OK, "5 minutes ne suffisent pas. \xC0 30 minutes, on se r\xE9veille d'abord groggy, et la sieste peut retarder le sommeil du soir.", S.brooks]
      ]
    },
    {
      k: "cafe",
      e: "\u2615",
      tone: "hibiscus",
      h: 16,
      t: "Dernier caf\xE9",
      i: "Au moins 6 heures avant de dormir.",
      facts: [
        [OK, "Un caf\xE9 fort pris 6 heures avant le coucher fait encore perdre pr\xE8s d'une heure de sommeil, sans que les personnes s'en rendent compte.", S.drake]
      ]
    },
    {
      k: "contact2",
      e: "\u{1F4DE}",
      tone: "jade",
      h: 16.5,
      link: "bous-contact",
      go: "Dans Ma boussole",
      t: "Parler \xE0 quelqu'un",
      i: "Pas encore parl\xE9 \xE0 quelqu'un aujourd'hui ? Un appel, un cours, un caf\xE9 au comptoir.",
      facts: [
        [OK, "Les jours o\xF9 l'on \xE9change davantage, m\xEAme bri\xE8vement, avec des connaissances (le barista, une voisine, un camarade de cours), l'humeur est meilleure.", S.sandstrom],
        [OK, "Dans les transports, ceux qu'on a invit\xE9s \xE0 parler \xE0 un inconnu ont trouv\xE9 le trajet plus agr\xE9able que ceux rest\xE9s seuls, alors qu'ils s'attendaient au contraire.", S.epley],
        [OK, "Des contacts r\xE9guliers d'un jour \xE0 l'autre vont avec une meilleure sant\xE9 mentale.", S.margraf]
      ]
    },
    {
      k: "bouger",
      e: "\u{1F45F}",
      tone: "jade",
      h: 18,
      t: "Bouger",
      i: "Le soir aussi, si l'effort finit au moins 1 h avant le coucher.",
      facts: [
        [OK, "L'activit\xE9 physique aide \xE0 mieux dormir, m\xEAme une seule s\xE9ance dans la journ\xE9e.", S.kredlow],
        [OK, "Le sport du soir ne g\xEAne pas le sommeil, sauf un effort tr\xE8s intense qui finit moins d'une heure avant le coucher.", S.stutz],
        [OK, "Chez 91 000 personnes, des journ\xE9es actives et des nuits calmes, bien contrast\xE9es, allaient avec une humeur plus stable et plus de bien-\xEAtre.", S.lyall]
      ],
      more: `${rub("balades", "Balades")} \xB7 <a class="glink" href="#yoga">Bouger \u203A</a>`
    },
    {
      k: "diner",
      e: "\u{1F37D}\uFE0F",
      tone: "hibiscus",
      h: 20,
      t: "D\xEEner",
      i: "\xC0 heure fixe, sans alcool si possible.",
      facts: [
        [OK, "Le d\xEEner est l'un des cinq rep\xE8res du quotidien suivis par la recherche : \xE0 heure \xE0 peu pr\xE8s fixe, il aide l'horloge.", S.monk],
        [OK, "L'alcool fait s'endormir plus vite, mais rend la seconde moiti\xE9 de la nuit plus agit\xE9e et moins reposante.", S.ebrahim]
      ]
    },
    {
      k: "ecrans",
      e: "\u{1F4F5}",
      tone: "indigo",
      h: 22,
      t: "\xC9crans pos\xE9s",
      i: "Lumi\xE8re basse, une heure avant.",
      facts: [
        [OK, "Lire sur une tablette le soir : il a fallu environ 10 minutes de plus pour s'endormir qu'avec un livre papier, et on \xE9tait moins alerte le lendemain matin.", S.chang],
        [OK, "M\xEAme la lumi\xE8re ordinaire d'un salon, le soir, a retard\xE9 la m\xE9latonine, l'hormone du sommeil, chez presque tous les participants.", S.gooley],
        [PISTE, "Des lunettes \xE0 verres ambr\xE9s port\xE9es 3 heures avant le coucher ont am\xE9lior\xE9 le sommeil et l'humeur en trois semaines, dans un petit essai.", S.burkhart]
      ]
    },
    {
      k: "noter",
      e: "\u{1F4DD}",
      tone: "indigo",
      h: 22.5,
      t: "Vider sa t\xEAte",
      i: "\xC9crire la liste de demain, 5 minutes.",
      facts: [
        [OK, "\xC9crire 5 minutes la liste des t\xE2ches du lendemain a fait s'endormir plus vite que noter ce qui \xE9tait d\xE9j\xE0 fait.", S.scullin],
        [OK, "Plus la liste \xE9tait pr\xE9cise, plus l'endormissement \xE9tait rapide.", S.scullin]
      ]
    },
    {
      k: "coucher",
      e: "\u{1F6CF}\uFE0F",
      tone: "night",
      h: 23,
      t: "Coucher",
      i: "\xC0 peu pr\xE8s \xE0 la m\xEAme heure, pour au moins 7 heures de nuit.",
      facts: [
        [OK, "Les soci\xE9t\xE9s savantes du sommeil recommandent au moins 7 heures par nuit \xE0 un adulte, pas forc\xE9ment 8 : le besoin varie d'une personne \xE0 l'autre.", S.watson],
        [OK, "On ne s'habitue pas \xE0 dormir peu : apr\xE8s deux semaines \xE0 6 heures par nuit, l'attention baissait autant qu'apr\xE8s une nuit blanche, alors qu'on se sentait seulement un peu fatigu\xE9e.", S.vandongen],
        [OK, "Une nuit blanche fait r\xE9agir le cerveau environ 60 % plus fort aux images n\xE9gatives : prot\xE9ger ses nuits, m\xEAme en voyage ou en p\xE9riode de f\xEAtes.", S.yoo]
      ]
    },
    {
      k: "boucle",
      e: "\u{1F300}",
      tone: "night",
      h: 23.5,
      sos: "boucle",
      go: "Ouvrir l'exercice",
      t: "\xC7a tourne en boucle ?",
      i: "L'exercice guid\xE9, pas \xE0 pas, dans Ma boussole.",
      facts: [
        [OK, "Les pens\xE9es qui tournent au coucher entretiennent les nuits difficiles. Surveiller son sommeil, regarder l'heure, s'inqui\xE9ter de ne pas dormir l'\xE9loignent encore.", S.harvey],
        [PISTE, "Prendre un quart d'heure en d\xE9but de soir\xE9e pour \xE9crire ses soucis, avec une prochaine \xE9tape pour chacun, a calm\xE9 l'agitation mentale au moment du coucher.", S.carney]
      ]
    },
    {
      k: "nuit",
      e: "\u{1F634}",
      tone: "night",
      h: 3,
      sos: "sommeil",
      go: "L'exercice guid\xE9",
      t: "Pas sommeil ?",
      i: "Au bout de 20 minutes environ, se lever dans la p\xE9nombre.",
      facts: [
        [OK, "De brefs r\xE9veils entre deux cycles de sommeil sont normaux.", S.ninds],
        [OK, "Rester longtemps \xE9veill\xE9e au lit apprend au corps que le lit est un lieu d'\xE9veil. Se lever, puis revenir quand le sommeil arrive, fait partie des m\xE9thodes les mieux valid\xE9es.", S.morin]
      ]
    }
  ];
  var MOMENT2 = (h) => h < 5 ? "la nuit" : h < 12 ? "le matin" : h < 18 ? "l'apr\xE8s-midi" : "le soir";
  var horloge = (h) => {
    const nuit = h >= 21 || h < 6, a = (h % 12 * 30 - 90) * Math.PI / 180;
    const x = (17 + 10 * Math.cos(a)).toFixed(1), y = (17 + 10 * Math.sin(a)).toFixed(1);
    return `<svg class="gfr__clock${nuit ? " is-night" : ""}" viewBox="0 0 34 34" width="34" height="34" role="img" aria-label="Plut\xF4t ${MOMENT2(h)}">
    <circle cx="17" cy="17" r="15"/>${[0, 90, 180, 270].map((d) => {
      const r = d * Math.PI / 180;
      return `<line class="t" x1="${(17 + 12 * Math.cos(r)).toFixed(1)}" y1="${(17 + 12 * Math.sin(r)).toFixed(1)}" x2="${(17 + 14 * Math.cos(r)).toFixed(1)}" y2="${(17 + 14 * Math.sin(r)).toFixed(1)}"/>`;
    }).join("")}
    <line class="h" x1="17" y1="17" x2="${x}" y2="${y}"/><circle class="c" cx="17" cy="17" r="2"/></svg>`;
  };
  function renderFrise() {
    const steps = FRISE.slice().sort((a, b) => (a.h + 19) % 24 - (b.h + 19) % 24);
    return `
    <ol class="gfr">
      ${steps.map((s) => `
        <li class="gfr__stop gfr__stop--anchor">
          <span class="gfr__h">${horloge(s.h)}</span>
          <div class="gfr__card gfr--${s.tone}">
            <span class="gfr__art" aria-hidden="true">${s.e}</span>
            <div class="gfr__txt">
              ${s.facts ? `<button class="gfr__face" data-frflip="fr-${s.k}" aria-expanded="false" aria-controls="fr-${s.k}">` : `<div class="gfr__face">`}
                <span class="gfr__t">${s.t}</span>
                <span class="gfr__i">${s.i}</span>
                ${s.facts ? `<span class="gfr__turn" aria-hidden="true">\u{1F52C} Pourquoi ? \u25BE</span></button>` : `</div>`}
              ${s.sos ? `<a class="gfr__go" href="#r-boussole" data-gosos="${s.sos}">${s.go} \u203A</a>` : ""}
              ${s.link ? `<a class="gfr__go" href="#r-boussole" data-gobh="${s.link}">${s.go} \u203A</a>` : ""}
            </div>
            ${s.facts ? `<div class="gfr__back" id="fr-${s.k}" hidden>
              <ul class="gfr__facts">${s.facts.map(([lvl, txt, src2]) => `<li>${lvl === OK ? `<span class="lvl lvl--prouve">\u{1F52C} Valid\xE9 par la recherche</span>` : `<span class="lvl lvl--peu">\u{1F9EA} Piste \xE0 confirmer</span>`}<p>${txt} <span class="gtips__src">(${src2})</span></p></li>`).join("")}</ul>
              ${s.more ? `<p class="gfr__more-links">${s.more}</p>` : ""}
            </div>` : ""}
          </div>
        </li>`).join("")}
    </ol>
    <details class="gfr__more" open>
      <summary>Pour aller plus loin</summary>
      ${sites([
      {
        name: "Sant\xE9.fr : bien dormir",
        tag: "Le site public d'information sant\xE9",
        lang: "en fran\xE7ais",
        url: "https://www.sante.fr/insomnie",
        tone: "indigo",
        points: ["Les rep\xE8res du quotidien, expliqu\xE9s simplement."]
      },
      {
        name: "NIH : comprendre le sommeil",
        tag: "Les instituts de sant\xE9 am\xE9ricains",
        lang: "en anglais",
        url: NINDS,
        tone: "jade",
        points: ["Les cycles, les phases, l'horloge interne, les r\xEAves."]
      },
      {
        name: "Insomnia Coach",
        tag: "Appli gratuite d'un organisme public am\xE9ricain",
        lang: "en anglais",
        url: "https://apps.apple.com/us/app/insomnia-coach/id1341944736",
        tone: "marigold",
        points: ["Un programme guid\xE9 de 5 semaines, avec un agenda du sommeil.", "Sans publicit\xE9 ni compte.", `\u{1F52C} Dans un petit essai contr\xF4l\xE9, ses utilisateurs dormaient nettement mieux que ceux qui attendaient leur tour (Kuhn et coll., 2022)`]
      },
      {
        name: "Medito",
        tag: "Appli enti\xE8rement gratuite d'une association",
        lang: "en anglais",
        url: "https://apps.apple.com/app/id1500780518",
        tone: "indigo",
        points: ["Histoires et sons pour s'endormir, m\xE9ditations guid\xE9es.", "Sans publicit\xE9, sans abonnement.", `\u{1F9EA} M\xE9diter avec une appli a am\xE9lior\xE9 le sommeil dans un essai contr\xF4l\xE9 (men\xE9 sur une autre appli, payante) (Huberty et coll., 2021)`]
      },
      {
        name: "Insight Timer",
        tag: "Appli gratuite, option payante facultative",
        lang: "en fran\xE7ais et en anglais",
        url: "https://apps.apple.com/us/app/insight-timer-meditation-timer/id337472899",
        tone: "jade",
        points: ["Des milliers de m\xE9ditations et musiques pour dormir, gratuites.", "Les cours et l'\xE9coute hors connexion sont payants ; le reste suffit."]
      }
    ])}
      <p class="gnote">Ces rep\xE8res accompagnent ; ils ne remplacent pas un professionnel de sant\xE9.</p>
    </details>`;
  }
  var DORMIR = [{ id: "frise", label: "Ma journ\xE9e", html: () => renderFrise() }];
  var LIRE = [
    {
      id: "classiques",
      label: "Incontournables",
      html: () => `
      ${sites([
        {
          name: "Prix Pulitzer de la fiction",
          tag: "Le grand prix am\xE9ricain, depuis 1918",
          lang: "en anglais",
          url: "https://www.pulitzer.org/prize-winners-by-category/219",
          tone: "indigo",
          points: ["Tous les laur\xE9ats et finalistes, ann\xE9e par ann\xE9e."]
        },
        {
          name: "Booker Prize",
          tag: "Le grand prix du roman en anglais",
          lang: "en anglais",
          url: "https://thebookerprizes.com/the-booker-library/prize-years",
          tone: "jade",
          points: ["Les laur\xE9ats et les listes de finalistes depuis 1969, avec un extrait de chaque livre."]
        },
        {
          name: "Les 100 livres du si\xE8cle",
          tag: "Le palmar\xE8s des lecteurs du Monde (1999)",
          lang: "en fran\xE7ais",
          url: "https://en.wikipedia.org/wiki/Le_Monde%27s_100_Books_of_the_Century",
          tone: "marigold",
          points: ["De Camus \xE0 Proust, de Steinbeck \xE0 Kafka : cent classiques du XXe si\xE8cle, toutes langues."]
        },
        {
          name: "Les 50 meilleurs livres de langue fran\xE7aise",
          tag: "La s\xE9lection du Temps, de 1900 \xE0 aujourd'hui",
          lang: "en fran\xE7ais",
          url: "https://www.letemps.ch/culture/livres/50-meilleurs-livres-langue-francaise-1900-aujourdhui",
          tone: "hibiscus",
          points: ["Romans, r\xE9cits et po\xE9sie, avec un mot sur chaque livre."]
        }
      ])}`
    },
    {
      id: "plus-lus",
      label: "Les plus lus",
      html: () => `
      ${sites([
        {
          name: "New York Times Best Sellers",
          tag: "Les meilleures ventes, chaque semaine",
          lang: "en anglais",
          url: "https://www.nytimes.com/books/best-sellers/",
          tone: "indigo",
          points: ["La liste que tout New York regarde : fiction, poche, essais. Consultable sans abonnement."]
        },
        {
          name: "Goodreads Choice Awards 2026",
          tag: "Les livres pr\xE9f\xE9r\xE9s des lecteurs, par vote",
          lang: "en anglais",
          url: "https://www.goodreads.com/choiceawards/best-books-2026",
          tone: "jade",
          points: ["Un gagnant par genre : roman, polar, fantasy, romance, premier roman\u2026"]
        },
        {
          name: "ActuaLitt\xE9 : meilleures ventes",
          tag: "Le classement Edistat, chaque semaine",
          lang: "en fran\xE7ais",
          url: "https://actualitte.com/thematique/70/meilleures-ventes",
          tone: "marigold",
          points: ["Les ventes de livres de la semaine, comment\xE9es."]
        },
        {
          name: "Babelio",
          tag: "Le r\xE9seau des lecteurs en fran\xE7ais",
          lang: "en fran\xE7ais",
          url: "https://www.babelio.com/",
          tone: "hibiscus",
          points: ["Critiques de lecteurs, \xAB les livres les plus populaires de l'ann\xE9e \xBB, listes par th\xE8me et prix Babelio."]
        }
      ])}`
    },
    {
      id: "nouveautes",
      label: "Nouveaut\xE9s",
      html: () => `
      ${sites([
        {
          name: "NYPL : les meilleurs livres de 2026",
          tag: "La s\xE9lection des biblioth\xE9caires de New York",
          lang: "en anglais",
          url: "https://www.nypl.org/spotlight/best-books-2026",
          tone: "indigo",
          points: ["Plus de 150 livres de l'ann\xE9e, empruntables en livre num\xE9rique sans attente sur l'appli Libby jusqu'au 31 d\xE9cembre 2026."]
        },
        {
          name: "Goodreads : les livres de 2026",
          tag: "Les parutions de l'ann\xE9e les plus lues",
          lang: "en anglais",
          url: "https://www.goodreads.com/book/popular_by_date",
          tone: "jade",
          points: ["Class\xE9es selon le nombre de lecteurs qui les ajoutent \xE0 leurs \xE9tag\xE8res, mis \xE0 jour chaque semaine."]
        },
        {
          name: "Babelio : calendrier des sorties",
          tag: "Les parutions \xE0 venir",
          lang: "en fran\xE7ais",
          url: "https://www.babelio.com/",
          tone: "marigold",
          points: ["La rentr\xE9e litt\xE9raire, les nouveaut\xE9s de la semaine et les critiques presse."]
        },
        {
          name: "Livres Hebdo",
          tag: "Le magazine des professionnels du livre",
          lang: "en fran\xE7ais",
          url: "https://www.livreshebdo.fr/",
          tone: "hibiscus",
          points: ["Les nouveaut\xE9s \xE0 ne pas manquer et les palmar\xE8s des prix litt\xE9raires."]
        }
      ])}`
    },
    {
      id: "jeunesse",
      label: "Livres jeunesse par \xE2ge",
      html: () => `
      ${sites([
        {
          name: "Ricochet",
          tag: "La base de la litt\xE9rature jeunesse en fran\xE7ais",
          lang: "en fran\xE7ais",
          url: "https://ricochet-jeunes.org/recherche",
          tone: "indigo",
          points: ["Gratuite, tenue par l'Institut suisse Jeunesse et M\xE9dias.", "Chaque livre a un \xE2ge conseill\xE9 : on filtre par \xE2ge, par th\xE8me ou par prix."]
        },
        {
          name: "BnF : la s\xE9lection annuelle jeunesse",
          tag: "Centre national de la litt\xE9rature pour la jeunesse",
          lang: "en fran\xE7ais",
          url: "https://cnlj.bnf.fr/sites/default/files/flash_2024-2025.pdf",
          tone: "jade",
          points: ["Les meilleurs livres de l'ann\xE9e choisis par les biblioth\xE9caires de la BnF, de l'album au roman ado."]
        }
      ])}`
    },
    {
      id: "emprunter",
      label: "Emprunter \xE0 NY",
      html: () => `
      ${sites([
        {
          name: "Carte de la New York Public Library",
          tag: "Gratuite pour qui vit ou travaille dans l'\xC9tat",
          lang: "en anglais",
          url: "https://nypl.org/library-card",
          tone: "indigo",
          points: ["Demande en ligne ; la carte num\xE9rique donne acc\xE8s aux livres num\xE9riques et audio (appli Libby), la carte physique s'obtient en biblioth\xE8que."]
        }
      ])}
      <div class="gpicks">
        ${fiche("r107", "96th Street Library", "La biblioth\xE8que NYPL du quartier")}
        ${fiche("r100", "Albertine Books", "Livres en fran\xE7ais et traductions, Upper East Side")}
      </div>
      <p class="gmore">Lire avec d'autres : ${rub("rencontres", "Rencontres")} (lectures partag\xE9es) \xB7 Librairies : ${rub("shopping", "Shopping")}</p>`
    }
  ];
  var PUB = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  var BOUSSOLE_TOP = [
    // Dans le train (8 minutes) : météo, outils, une idée, objectifs. À la maison : séance, Artist's Way.
    { id: "humeur", label: "\u{1F324}\uFE0F Ma m\xE9t\xE9o int\xE9rieure", html: () => renderHumeur() },
    { id: "outils", label: "\u{1F9ED} Ma bo\xEEte \xE0 outils", html: () => renderOutils() },
    { id: "defi", label: "\u{1F3AF} Le d\xE9fi du jour", bare: true, html: () => renderDefi() },
    // dans la boîte à outils, sans titre à part
    { id: "minute", label: "\u{1FAE7} Une minute pour moi", html: () => renderMinute() },
    {
      id: "reves",
      label: "\u{1F320} Mes objectifs (WOOP)",
      html: () => `
      ${renderBoard()}
      <p class="gtips__src">La recherche : ${PUB("https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892", "m\xE9ta-analyse de Wang et coll., Frontiers in Psychology, 2021")}, d'apr\xE8s les travaux de Gabriele Oettingen sur le \xAB mental contrasting \xBB (${PUB("https://woopmylife.org/", "woopmylife.org")}).</p>`
    },
    { id: "creer", label: "\u270D\uFE0F The Artist's Way", home: true, html: () => renderCreer() },
    {
      // 19 déc. : repris de Dormir › Méditer (la rubrique Dormir garde le sommeil seulement).
      id: "mediter",
      label: "\u{1F9D8}\u200D\u2640\uFE0F Apprendre \xE0 m\xE9diter",
      home: true,
      html: () => `
      <h4 class="gsub">Sur place, \xE0 New York</h4>
      ${lieu({
        name: "New York Insight Meditation Center",
        addr: "115 W 29th St, 12e \xE9tage (entre 6th et 7th Ave) \xB7 m\xE9tro 28 St (1) ou 34 St-Herald Sq (Q depuis 96 St)",
        url: "https://www.nyimc.org/",
        dest: "New York Insight Meditation Center, 115 W 29th St, New York, NY",
        points: [
          "Mercredi 18h30-20h30 : m\xE9ditation guid\xE9e et causerie, sur place ou en ligne. Don sugg\xE9r\xE9 20 $.",
          "Jeudi 13h-14h : m\xE9ditation libre, sur place ou en ligne. Don sugg\xE9r\xE9 15 $.",
          "Premier dimanche du mois, 10h-12h. Ouvert \xE0 tous, d\xE9butants bienvenus."
        ]
      })}
      <h4 class="gsub">En ligne, gratuit</h4>
      ${sites([
        {
          name: "Petit BamBou",
          tag: "M\xE9ditations guid\xE9es sur YouTube",
          lang: "en fran\xE7ais",
          url: "https://www.youtube.com/channel/UCWtk5On87GoxzgbUbftQSxQ",
          tone: "hibiscus",
          points: ["Respiration, coh\xE9rence cardiaque, sommeil, \xE9motions : des s\xE9ances d'une dizaine de minutes.", "Pour d\xE9buter : le programme \xAB D\xE9couverte de la m\xE9ditation \xBB, en 8 s\xE9ances."]
        },
        {
          name: "Mental Health Foundation : le guide de la pleine conscience",
          tag: "Fondation britannique, guide gratuit",
          lang: "en anglais",
          url: "https://www.mentalhealth.org.uk/explore-mental-health/publications/how-look-after-your-mental-health-using-mindfulness",
          tone: "indigo",
          points: ["Ce qu'est la pleine conscience, ce que dit la recherche, sept fa\xE7ons de la pratiquer dans la journ\xE9e et des exercices d'une minute."]
        },
        {
          name: "Shambhala New York : apprendre \xE0 m\xE9diter",
          tag: "Cours pour d\xE9butants, chaque mardi",
          lang: "en anglais",
          url: "https://ny.shambhala.org/?p=588",
          tone: "indigo",
          points: ["Le mardi \xE0 18h (heure de New York), 45 minutes, gratuit, en visio, \xE0 refaire autant de fois qu'on veut."]
        },
        {
          name: "Palouse Mindfulness",
          tag: "Le programme de huit semaines, en entier",
          lang: "anglais, italien, portugais",
          url: "https://palousemindfulness.com/MBSR/",
          tone: "jade",
          points: ["Le programme de r\xE9duction du stress par la pleine conscience cr\xE9\xE9 \xE0 l'universit\xE9 du Massachusetts, enti\xE8rement gratuit, \xE0 son rythme.", "Vid\xE9os, m\xE9ditations guid\xE9es et cahier d'exercices."]
        },
        {
          name: "UCLA Mindful",
          tag: "Appli gratuite de l'universit\xE9 UCLA",
          lang: "19 langues",
          url: "https://www.uclahealth.org/programs/uclamindful/free-guided-meditations/weekly-meditations-talks/download-ucla-mindful-app",
          tone: "marigold",
          points: ["M\xE9ditations courtes pour d\xE9buter, minuteur, et chaque semaine une s\xE9ance de 30 minutes enregistr\xE9e au Hammer Museum."]
        },
        {
          name: "Rubin Museum : m\xE9ditation guid\xE9e",
          tag: "Podcast gratuit",
          lang: "en anglais",
          url: "https://podcasts.apple.com/us/podcast/mindfulness-meditation-podcast/id1032846074",
          tone: "hibiscus",
          points: ["Les s\xE9ances de m\xE9ditation du mus\xE9e new-yorkais d'art himalayen, enregistr\xE9es, \xE0 \xE9couter quand on veut."]
        }
      ])}
      <p class="gmore">Et pour les nuits : ${rub("dormir", "Dormir")}</p>`
    },
    {
      // v2.62 : l'onglet du bas devient « Ma boussole » ; la séance de yoga reste visible ici, chaque jour.
      id: "seance",
      label: "\u{1F9D8} Ma s\xE9ance du jour",
      home: true,
      html: () => {
        const gs = ref.yoga?.groups || [];
        if (!gs.length) return `<p><a class="glink" href="#yoga">Yoga et sport \xE0 la maison \u203A</a></p>`;
        const d = Math.floor((Date.now() - (/* @__PURE__ */ new Date()).getTimezoneOffset() * 6e4) / 864e5);
        const g = gs[d % gs.length], c = g.channels[Math.floor(d / gs.length) % g.channels.length];
        return `
      <div class="bous-seance1" style="--c:${esc(g.color || "#0B6E4F")}">
        <a class="bous-seance1__go" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer"><b>\u25B6 ${esc(c.name)}</b> <span>${esc(g.title)} \xB7 ${esc(c.style)}</span></a>
        <a class="glink" href="#yoga">Toutes les s\xE9ances \u203A</a>
      </div>`;
      }
    }
  ];
  var LVL = {
    prouve: ["\u{1F52C} Valid\xE9 par la recherche", "lvl--prouve"],
    probable: ["\u{1F52C} Valid\xE9 par la recherche", "lvl--prouve"],
    peu: ["\u{1F9EA} \xC0 tester sur soi", "lvl--peu"]
  };
  var src = (list2) => list2.map(([u, l]) => PUB(u, l)).join(", ");
  var slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  var cardN = 0;
  var carte = (c) => {
    const id = `gc${++cardN}`;
    const [lvl, cls] = LVL[c.lvl];
    const test = c.lvl === "peu", key = slug(c.t);
    const kept = (carnet.garde || []).includes(key);
    return `
  <article class="gcard${kept ? " is-kept" : ""}">
    <div class="gcard__inner">
      <button class="gcard__face gcard__front" data-flip="${id}" aria-expanded="false" aria-controls="${id}">
        <span class="lvl ${cls}">${lvl}</span>
        <span class="gcard__title">${c.t}</span>
        <span class="gcard__idea">${c.idea}</span>
        ${kept ? `<span class="gcard__kept">\u2713 Je la garde</span>` : ""}
        <span class="gcard__turn" aria-hidden="true">Retourner \u21BB</span>
      </button>
      <div class="gcard__face gcard__back" id="${id}" aria-hidden="true">
        <p class="gcard__why"><strong>Ce qu'on sait</strong> : ${c.why}</p>
        <p class="gcard__tip"><strong>L'astuce</strong> : ${c.tip}</p>
        <p class="gcard__defi"><strong>Mini-d\xE9fi</strong> : ${c.defi}</p>
        ${test ? `<label class="gcard__garde"><input type="checkbox" data-garde="${key}" tabindex="-1" ${kept ? "checked" : ""}> Je la garde</label>` : ""}
        <p class="gtips__src">Sources : ${src(c.src)}.</p>
        <button class="gcard__turn gcard__turnback" data-flip="${id}" tabindex="-1">\u21BA Retourner</button>
      </div>
    </div>
  </article>`;
  };
  var RANK2 = { prouve: 0, probable: 0, peu: 1 };
  var cartes = (list2) => `<div class="gcards">${list2.map((c, i) => [c, i]).sort((a, b) => RANK2[a[0].lvl] - RANK2[b[0].lvl] || a[1] - b[1]).map(([c]) => carte(c)).join("")}</div>`;
  var LEGENDE = "";
  var APA = ["https://www.apa.org/topics/research/multitasking", "American Psychological Association"];
  var MONSELL = ["https://pubmed.ncbi.nlm.nih.gov/12639695/", "Monsell, Trends in Cognitive Sciences, 2003"];
  var GOLLW = ["https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f", "Gollwitzer et Sheeran, 2006 (94 \xE9tudes)"];
  var ZEIG = ["https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html", "Ghibellini et Meier, m\xE9ta-analyse, 2025"];
  var DUNL = ["https://www.psychologicalscience.org/journals/pspi/1529100612453266/", "Dunlosky et coll., Psychological Science in the Public Interest, 2013"];
  var TRAVAIL = [
    {
      id: "organiser",
      label: "S'organiser",
      html: () => `
      ${LEGENDE}
      ${cartes([
        {
          t: "La matrice d'Eisenhower",
          lvl: "peu",
          idea: "Trier ses t\xE2ches en quatre cases : urgent ou non, important ou non.",
          why: "la grille elle-m\xEAme n'a pas \xE9t\xE9 test\xE9e. Mais le pi\xE8ge qu'elle vise est prouv\xE9 : face \xE0 deux t\xE2ches, on choisit la plus urgente m\xEAme quand l'autre rapporte plus (\xAB effet d'urgence \xBB).",
          tip: "chaque matin, se demander : quelle t\xE2che importante n'a aucune \xE9ch\xE9ance ? La placer en premier.",
          defi: "aujourd'hui, faire 20 minutes d'une t\xE2che \xAB importante, pas urgente \xBB.",
          src: [["https://www.atticusli.com/blog/posts/mere-urgency-effect-zhu-yang-hsee-eisenhower-matrix/", "Zhu, Yang et Hsee, Journal of Consumer Research, 2018"]]
        },
        {
          t: "La loi de Pareto (80/20)",
          lvl: "peu",
          idea: "20 % des efforts produiraient 80 % des r\xE9sultats.",
          why: "c'est une observation d'\xE9conomiste sur la r\xE9partition des richesses (1896), pas une loi du travail : les chiffres varient d'un domaine \xE0 l'autre et aucune \xE9tude ne valide \xAB 80/20 \xBB pour organiser sa journ\xE9e.",
          tip: "s'en servir comme question, pas comme r\xE8gle : \xAB quelles sont les deux ou trois t\xE2ches qui comptent vraiment cette semaine ? \xBB",
          defi: "entourer, sur la liste de la semaine, les trois t\xE2ches qui changent le plus les choses.",
          src: [["https://en.wikipedia.org/wiki/Pareto_principle", "Principe de Pareto (synth\xE8se)"]]
        },
        {
          t: "\xAB Eat the frog \xBB : le plus dur d'abord",
          lvl: "peu",
          idea: "Commencer la journ\xE9e par la t\xE2che la plus p\xE9nible.",
          why: "aucune \xE9tude directe. L'id\xE9e qu'on aurait une r\xE9serve de volont\xE9 qui s'\xE9puise dans la journ\xE9e n'a pas \xE9t\xE9 confirm\xE9e par les grandes r\xE9plications. Le bon moment d\xE9pend aussi de chacun : certains sont plus vifs le matin, d'autres l'apr\xE8s-midi.",
          tip: "placer la t\xE2che difficile au moment de la journ\xE9e o\xF9 l'on se sent le plus alerte, et la commencer avant d'ouvrir ses mails.",
          defi: "rep\xE9rer pendant trois jours l'heure o\xF9 la concentration est la meilleure.",
          src: [["https://www.apa.org/topics/research/multitasking", "APA"]]
        },
        {
          t: "L'erreur de planification",
          lvl: "prouve",
          idea: "On sous-estime presque toujours le temps qu'une t\xE2che va prendre.",
          why: "observ\xE9 dans de nombreuses \xE9tudes, m\xEAme quand on se souvient que les fois pr\xE9c\xE9dentes ont d\xE9bord\xE9.",
          tip: "estimer, puis ajouter la moiti\xE9. Ou se demander combien de temps la m\xEAme t\xE2che a pris la derni\xE8re fois.",
          defi: "noter l'estimation et le temps r\xE9el de trois t\xE2ches cette semaine.",
          src: [["https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf", "Buehler, Griffin et Ross, Journal of Personality and Social Psychology, 1994"]]
        },
        {
          t: "Les blocs de temps",
          lvl: "probable",
          idea: "R\xE9server dans l'agenda un cr\xE9neau pour chaque t\xE2che importante, comme un rendez-vous.",
          why: "peu d'essais sur la m\xE9thode elle-m\xEAme, mais elle repose sur un m\xE9canisme prouv\xE9 : d\xE9cider \xE0 l'avance du quand et du o\xF9 augmente beaucoup les chances de passer \xE0 l'acte.",
          tip: "des blocs de 60 \xE0 90 minutes pour le travail de fond, une marge entre deux blocs.",
          defi: "bloquer demain un cr\xE9neau d'une heure, sans r\xE9union ni t\xE9l\xE9phone.",
          src: [GOLLW]
        },
        {
          t: "La loi de Parkinson",
          lvl: "peu",
          idea: "\xAB Le travail s'\xE9tale pour remplir le temps disponible. \xBB",
          why: "c'est une phrase d'un essai humoristique (1955). L'\xE9tude la plus cit\xE9e sur les \xE9ch\xE9ances qu'on se fixe soi-m\xEAme n'a pas \xE9t\xE9 r\xE9pliqu\xE9e en 2026.",
          tip: "garder l'id\xE9e d'une \xE9ch\xE9ance proche et r\xE9aliste pour les t\xE2ches sans date, sans en attendre de miracle.",
          defi: "donner une date de fin \xE0 une t\xE2che qui tra\xEEne.",
          src: [["https://journals.sagepub.com/doi/full/10.1177/09567976261460772", "Hyndman et Bisin, Psychological Science, 2026"]]
        },
        {
          t: "La r\xE8gle des deux minutes",
          lvl: "peu",
          idea: "Si une t\xE2che prend moins de deux minutes, la faire tout de suite.",
          why: "une r\xE8gle de bon sens d'un livre de m\xE9thode (David Allen), jamais test\xE9e en tant que telle. Attention : appliqu\xE9e \xE0 tout, elle multiplie les interruptions.",
          tip: "la r\xE9server aux moments entre deux blocs de travail, pas au milieu d'une t\xE2che de fond.",
          defi: "regrouper cinq petites t\xE2ches de deux minutes en un seul quart d'heure.",
          src: [MONSELL]
        }
      ])}`
    },
    {
      id: "concentrer",
      label: "Se concentrer",
      html: () => `
      ${LEGENDE}
      ${cartes([
        {
          t: "Une t\xE2che \xE0 la fois",
          lvl: "prouve",
          idea: "Le multit\xE2che est en r\xE9alit\xE9 un va-et-vient entre t\xE2ches, et chaque bascule co\xFBte.",
          why: "des dizaines d'exp\xE9riences montrent qu'on est plus lent et qu'on fait plus d'erreurs en passant d'une t\xE2che \xE0 l'autre qu'en les faisant \xE0 la suite.",
          tip: "une seule fen\xEAtre ouverte, une seule t\xE2che, jusqu'\xE0 un point d'arr\xEAt naturel.",
          defi: "faire la prochaine t\xE2che importante sans changer d'onglet.",
          src: [MONSELL, APA]
        },
        {
          t: "Le r\xE9sidu d'attention",
          lvl: "probable",
          idea: "Quand on quitte une t\xE2che inachev\xE9e, une partie de l'esprit y reste.",
          why: "montr\xE9 dans des exp\xE9riences en laboratoire ; il diminue quand on note o\xF9 on en est avant de changer de t\xE2che.",
          tip: "avant de passer \xE0 autre chose, \xE9crire en une ligne la prochaine \xE9tape de la t\xE2che qu'on quitte.",
          defi: "essayer la \xAB ligne de reprise \xBB trois fois aujourd'hui.",
          src: [["https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html", "Leroy, Organizational Behavior and Human Decision Processes, 2009"]]
        },
        {
          t: "Couper les notifications",
          lvl: "probable",
          idea: "Chaque alerte casse la concentration, m\xEAme si on ne la regarde pas.",
          why: "dans une \xE9tude, une semaine avec les alertes coup\xE9es a r\xE9duit l'inattention ; les interruptions font travailler plus vite mais avec plus de stress.",
          tip: "mode \xAB Concentration \xBB pendant les blocs de travail ; regarder ses messages \xE0 heures fixes.",
          defi: "une matin\xE9e avec toutes les notifications coup\xE9es sauf les appels.",
          src: [["https://www.interruptions.net/literature/Kushlev-CHI16.pdf", "Kushlev, Proulx et Dunn, CHI, 2016"], ["https://interruptions.net/literature/Mark-CHI08.pdf", "Mark, Gudith et Klocke, CHI, 2008"]]
        },
        {
          t: "Le travail en profondeur (deep work)",
          lvl: "peu",
          idea: "Prot\xE9ger de longues plages sans interruption pour le travail difficile.",
          why: "c'est un livre (Cal Newport, 2016), pas une \xE9tude. Il rassemble pourtant des r\xE9sultats solides : co\xFBt des bascules, r\xE9sidu d'attention, interruptions.",
          tip: "deux ou trois plages par semaine, annonc\xE9es aux coll\xE8gues, t\xE9l\xE9phone dans une autre pi\xE8ce.",
          defi: "une plage de 90 minutes cette semaine.",
          src: [MONSELL, ["https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html", "Leroy, 2009"]]
        },
        {
          t: "Les pauses courtes",
          lvl: "prouve",
          idea: "Des pauses de quelques minutes redonnent de l'\xE9nergie et r\xE9duisent la fatigue.",
          why: "m\xE9ta-analyse de 22 groupes : effet net sur l'\xE9nergie et la fatigue ; sur la performance, l'effet est plus faible et d\xE9pend de la t\xE2che ; les pauses un peu plus longues aident davantage.",
          tip: "se lever, regarder au loin, marcher, boire un verre d'eau ; pas les r\xE9seaux sociaux.",
          defi: "une pause de 5 minutes debout \xE0 chaque fin de bloc aujourd'hui.",
          src: [["https://pmc.ncbi.nlm.nih.gov/articles/PMC9432722/", "Albulescu et coll., PLoS One, 2022"]]
        }
      ])}`
    },
    {
      id: "agir",
      label: "Passer \xE0 l'action",
      html: () => `
      ${LEGENDE}
      ${cartes([
        {
          t: "Le plan \xAB si\u2026 alors\u2026 \xBB",
          lvl: "prouve",
          idea: "\xAB Si c'est lundi 8 h 30, alors j'ouvre le dossier X avant mes mails. \xBB",
          why: "m\xE9ta-analyse de 94 \xE9tudes : pr\xE9ciser le moment, le lieu et le geste aide nettement \xE0 passer de l'intention \xE0 l'action.",
          tip: "un plan par t\xE2che importante, \xE9crit, avec une heure et un lieu pr\xE9cis.",
          defi: "\xE9crire trois plans \xAB si\u2026 alors\u2026 \xBB pour la semaine.",
          src: [GOLLW]
        },
        {
          t: "Des objectifs pr\xE9cis",
          lvl: "prouve",
          idea: "\xAB Finir le plan du rapport mardi \xBB marche mieux que \xAB avancer sur le rapport \xBB.",
          why: "des centaines d'\xE9tudes : un objectif pr\xE9cis et un peu difficile donne de meilleurs r\xE9sultats qu'un vague \xAB faire de son mieux \xBB.",
          tip: "un verbe d'action, un r\xE9sultat visible, une date.",
          defi: "r\xE9\xE9crire la liste de demain avec des objectifs pr\xE9cis.",
          src: [["https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf", "Locke et Latham, American Psychologist, 2002"]]
        },
        {
          t: "D\xE9couper en petites \xE9tapes",
          lvl: "probable",
          idea: "Une grosse t\xE2che fait peur ; une premi\xE8re \xE9tape de 10 minutes, beaucoup moins.",
          why: "les sous-objectifs proches entretiennent la motivation dans plusieurs \xE9tudes ; c'est aussi ce qui rend un objectif pr\xE9cis.",
          tip: "la premi\xE8re \xE9tape doit \xEAtre concr\xE8te et courte : ouvrir le fichier, \xE9crire le titre, trouver trois sources.",
          defi: "d\xE9couper la t\xE2che qui tra\xEEne le plus en cinq \xE9tapes.",
          src: [["https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf", "Locke et Latham, 2002"]]
        },
        {
          t: "Se pardonner d'avoir remis \xE0 plus tard",
          lvl: "probable",
          idea: "Se reprocher sa procrastination la fait durer ; se pardonner aide \xE0 s'y remettre.",
          why: "dans une \xE9tude aupr\xE8s d'\xE9tudiants, ceux qui s'\xE9taient pardonn\xE9 d'avoir repouss\xE9 leurs r\xE9visions ont moins repouss\xE9 \xE0 l'examen suivant.",
          tip: "remplacer \xAB je suis nulle \xBB par \xAB c'est pass\xE9, quelle est la prochaine petite \xE9tape ? \xBB",
          defi: "la prochaine fois, noter la premi\xE8re \xE9tape au lieu du reproche.",
          src: [["https://bps.org.uk/research-digest/cure-procrastination-forgive-yourself", "Wohl, Pychyl et Bennett, Personality and Individual Differences, 2010"]]
        },
        {
          t: "Associer une corv\xE9e \xE0 un plaisir",
          lvl: "probable",
          idea: "N'\xE9couter son podcast pr\xE9f\xE9r\xE9 qu'en faisant la t\xE2che qu'on repousse.",
          why: "dans un essai, r\xE9server des livres audio captivants \xE0 la salle de sport a augment\xE9 la fr\xE9quentation, surtout au d\xE9but.",
          tip: "un plaisir r\xE9serv\xE9 \xE0 une seule t\xE2che : une playlist pour le tri des mails, un caf\xE9 sp\xE9cial pour la compta.",
          defi: "choisir un couple corv\xE9e et plaisir pour cette semaine.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/25843979/", "Milkman, Minson et Volpp, Management Science, 2014"]]
        }
      ])}`
    },
    {
      id: "journee",
      label: "Finir sa journ\xE9e",
      html: () => `
      ${LEGENDE}
      ${cartes([
        {
          t: "Reprendre une t\xE2che interrompue",
          lvl: "prouve",
          idea: "Une t\xE2che laiss\xE9e en plan nous attire : on a envie de la terminer.",
          why: "une m\xE9ta-analyse de 2025 confirme cette tendance \xE0 reprendre ce qui a \xE9t\xE9 interrompu (l'effet Ovsiankina).",
          tip: "s'arr\xEAter le soir au milieu d'une \xE9tape facile : le lendemain, on s'y remet sans effort.",
          defi: "finir la journ\xE9e en laissant une phrase \xE0 moiti\xE9 \xE9crite.",
          src: [ZEIG]
        },
        {
          t: "Le bilan de fin de journ\xE9e",
          lvl: "probable",
          idea: "Noter ce qu'on a fait, ce qui reste, et quand on le fera.",
          why: "des exp\xE9riences montrent que faire un plan pr\xE9cis pour une t\xE2che inachev\xE9e fait taire les pens\xE9es qui y reviennent sans cesse. Ce n'est pas la liste seule qui aide, c'est le plan.",
          tip: "cinq minutes en fin de journ\xE9e : trois choses faites, les t\xE2ches qui restent, et pour chacune un moment dans l'agenda.",
          defi: "faire ce bilan trois soirs de suite.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/21688924/", "Masicampo et Baumeister, Journal of Personality and Social Psychology, 2011"]]
        }
      ])}
      <p class="gmore">Pour la fin de journ\xE9e et le sommeil : ${rub("dormir", "Dormir")}</p>`
    },
    {
      id: "apprendre",
      label: "Apprendre et retenir",
      html: () => `
      ${LEGENDE}
      ${cartes([
        {
          t: "La pratique espac\xE9e",
          lvl: "prouve",
          idea: "R\xE9viser en plusieurs fois, espac\xE9es, plut\xF4t qu'en une longue s\xE9ance.",
          why: "plus de 300 exp\xE9riences : on retient beaucoup mieux \xE0 long terme avec des r\xE9visions r\xE9parties dans le temps.",
          tip: "revoir le lendemain, puis quelques jours apr\xE8s, puis une semaine apr\xE8s.",
          defi: "programmer trois rappels pour une chose \xE0 retenir cette semaine.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/16719566/", "Cepeda et coll., Psychological Bulletin, 2006"], DUNL]
        },
        {
          t: "Se tester plut\xF4t que relire",
          lvl: "prouve",
          idea: "Chercher la r\xE9ponse de m\xE9moire ancre bien mieux que relire.",
          why: "l'une des deux techniques les mieux prouv\xE9es, avec la pratique espac\xE9e ; encore plus efficace avec la correction juste apr\xE8s.",
          tip: "cacher la page et se r\xE9citer l'essentiel, ou faire des fiches question-r\xE9ponse.",
          defi: "apr\xE8s une lecture, \xE9crire de m\xE9moire les trois id\xE9es principales.",
          src: [DUNL, ["https://fondation-lamap.org/sites/default/files/pdf/La%20re%CC%81cupe%CC%81ration%20en%20me%CC%81moire.pdf", "Fondation La main \xE0 la p\xE2te, 2024"]]
        },
        {
          t: "L'effet de g\xE9n\xE9ration",
          lvl: "prouve",
          idea: "On retient mieux ce qu'on produit soi-m\xEAme que ce qu'on lit.",
          why: "m\xE9ta-analyse de 86 \xE9tudes : compl\xE9ter, deviner ou reformuler am\xE9liore la m\xE9moire.",
          tip: "reformuler avec ses mots, compl\xE9ter un texte \xE0 trous, inventer ses propres exemples.",
          defi: "expliquer \xE0 voix haute une notion du jour, sans notes.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/17645161/", "Bertsch et coll., Memory & Cognition, 2007"]]
        },
        {
          t: "M\xE9langer les exercices",
          lvl: "probable",
          idea: "Alterner des probl\xE8mes de types diff\xE9rents plut\xF4t que de faire dix fois le m\xEAme.",
          why: "m\xE9ta-analyse : utile surtout pour apprendre \xE0 distinguer des choses qui se ressemblent (styles de peintres, types de probl\xE8mes) ; moins pour des listes de mots.",
          tip: "m\xE9langer les exercices quand le plus dur est de savoir quelle m\xE9thode choisir.",
          defi: "pour la prochaine r\xE9vision, m\xE9langer deux chapitres.",
          src: [["https://pubmed.ncbi.nlm.nih.gov/31556629/", "Brunmair et Richter, Psychological Bulletin, 2019"]]
        }
      ])}`
    }
  ];
  var CONVERSATION = conversationParts({ cartes, LEGENDE, sites, intro, rub, PUB, esc });
  var ACTU = actuParts({ rub, PUB, esc });
  var GUIDES = { actu: ACTU, dormir: DORMIR, lire: LIRE, boussole: BOUSSOLE_TOP, travail: TRAVAIL, conversation: CONVERSATION };
  var current = {};
  function renderGuide(id) {
    const parts = GUIDES[id];
    if (!parts) return "";
    if (id === "boussole") return `
    <div class="gbody bous-page" id="gbody">
      ${(() => {
      const TONES = [["#FFF4D6", "#B07A00"], ["#E3F3EA", "#0B6E4F"], ["#E6EEFC", "#2F5FC4"], ["#EFEAFB", "#6A4BC4"], ["#FBE6EF", "#B3135F"], ["#E2F3F5", "#0E7A86"], ["#FDEBDD", "#C2561A"]];
      const groups = [];
      BOUSSOLE_TOP.forEach((p) => {
        const last = groups[groups.length - 1];
        if (last && p.bare) last.items.push(p);
        else groups.push({ home: !!p.home, items: [p] });
      });
      return groups.map((g, i) => {
        const [bg, ac] = TONES[i % TONES.length];
        const head = g.home && !(groups[i - 1] && groups[i - 1].home) ? `<p class="bous__homeline">\u{1F3E0} \xC0 la maison</p>` : "";
        return `${head}<section class="bpart" style="--bp:${bg};--ba:${ac}">${g.items.map((p) => `${p.bare ? `<span id="bh-${p.id}"></span>` : `<h3 class="bous__h bpart__h" id="bh-${p.id}">${p.label}</h3>`}${p.html()}`).join("")}</section>`;
      }).join("");
    })()}
    </div>`;
    if (id === "dormir") return `<div class="gbody" id="gbody">${DORMIR[0].html()}</div>`;
    const cur = parts.find((p) => p.id === current[id]) || parts[0];
    return `
    <nav class="gtabs" aria-label="Sous-parties">
      ${parts.map((p) => `<button class="chip gtabs__chip" data-gpart="${p.id}" aria-pressed="${p.id === cur.id}">${p.label}</button>`).join("")}
    </nav>
    <div class="gbody" id="gbody">${cur.html()}</div>`;
  }
  var active = null;
  var bound = /* @__PURE__ */ new WeakSet();
  var pendingAnchor = null;
  function goAnchor(id) {
    const el = document.getElementById(id) || document.getElementById("bh-humeur");
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    window.scrollBy(0, -90);
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 1600);
  }
  function bindGuide(root, id) {
    active = id;
    if (id === "boussole") fillBoard(root);
    if (id === "boussole" && pendingAnchor) {
      const a = pendingAnchor;
      pendingAnchor = null;
      [60, 400, 900].forEach((ms) => setTimeout(() => goAnchor(a), ms));
    }
    if (bound.has(root)) return;
    bound.add(root);
    root.addEventListener("click", (e) => {
      const gp = e.target.closest("[data-gopart]");
      if (gp) {
        const [g, p] = gp.dataset.gopart.split(":");
        current[g] = p;
        return;
      }
      const gb = e.target.closest("[data-gobh]");
      if (gb) {
        pendingAnchor = gb.dataset.gobh;
        return;
      }
      const gs = e.target.closest("[data-gosos]");
      if (gs) {
        openSos(gs.dataset.gosos);
        pendingAnchor = "bh-outils";
        return;
      }
      if (active === "boussole" && (onClick(e, root) || onExoClick(e, root) || onMinuteClick(e, root))) return;
      if (active === "actu" && onActuClick(e, root)) return;
      const ff = e.target.closest("[data-frflip]");
      if (ff) {
        const back2 = root.querySelector(`#${ff.dataset.frflip}`), open = back2.hidden;
        back2.hidden = !open;
        ff.setAttribute("aria-expanded", open);
        ff.querySelector(".gfr__turn").textContent = open ? "Fermer \u25B4" : "\u{1F52C} Pourquoi ? \u25BE";
        return;
      }
      let f = e.target.closest("[data-flip]");
      if (!f && !e.target.closest("a, button, input, label, select, textarea")) f = e.target.closest(".gcard__back")?.querySelector("[data-flip]");
      if (f) {
        const card4 = f.closest(".gcard");
        const open = !card4.classList.contains("is-flipped");
        card4.classList.toggle("is-flipped", open);
        const front2 = card4.querySelector(".gcard__front"), back2 = card4.querySelector(".gcard__back");
        front2.setAttribute("aria-expanded", open);
        front2.tabIndex = open ? -1 : 0;
        back2.setAttribute("aria-hidden", !open);
        const inner = card4.querySelector(".gcard__inner");
        inner.style.minHeight = open ? `${back2.offsetHeight}px` : "";
        back2.querySelectorAll("a, button, input").forEach((x) => {
          x.tabIndex = open ? 0 : -1;
        });
        if (!card4.closest(".dcaro")) (open ? back2.querySelector(".gcard__turnback") : front2).focus({ preventScroll: true });
        return;
      }
      const b = e.target.closest("[data-gpart]");
      if (!b || !GUIDES[active]) return;
      const id2 = active;
      current[id2] = b.dataset.gpart;
      const part2 = GUIDES[id2].find((p) => p.id === b.dataset.gpart);
      root.querySelector("#gbody").innerHTML = part2.html();
      if (id2 === "boussole") fillBoard(root);
      root.querySelectorAll("[data-gpart]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      b.scrollIntoView({ block: "nearest", inline: "center" });
    });
    root.addEventListener("input", (e) => {
      if (active === "boussole" && onOutilsInput(e, root)) return;
      if (active === "boussole" && e.target.matches("[data-mnote]")) saveNote(e.target, root);
      else if (active === "boussole" && e.target.matches("[data-wf], [data-pl]")) onChange(e, root);
    });
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (active === "boussole" && onOutilsChange(e, root)) return;
      if (active === "boussole" && t.closest(".bous")) {
        onChange(e, root);
        return;
      }
      if (t.matches("[data-garde]")) {
        const set = new Set(carnet.garde || []);
        t.checked ? set.add(t.dataset.garde) : set.delete(t.dataset.garde);
        carnet.garde = [...set];
        save();
        const card4 = t.closest(".gcard");
        card4.classList.toggle("is-kept", t.checked);
        const front2 = card4.querySelector(".gcard__front"), tag = front2.querySelector(".gcard__kept");
        if (t.checked && !tag) front2.querySelector(".gcard__turn").insertAdjacentHTML("beforebegin", `<span class="gcard__kept">\u2713 Je la garde</span>`);
        if (!t.checked && tag) tag.remove();
        return;
      }
    });
  }

  // js/form.js
  var dialog = () => document.getElementById("form-dialog");
  var PRICES2 = ["\u{1F193}", "$", "$$", "$$$", "$$$$"];
  var GF_CHOICES = [["na", "Sans objet"], ["100", "100 % GF"], ["options", "Options GF s\xFBres"], ["confirmer", "\xC0 confirmer"], ["peu", "Peu d'options GF"]];
  var OTHER = "__autre";
  var options2 = (list2, current3) => list2.map((v) => {
    const [value, label] = Array.isArray(v) ? v : [v, v];
    return `<option value="${esc(value)}" ${value === current3 ? "selected" : ""}>${esc(label)}</option>`;
  }).join("");
  function selectOther(name, label, list2, current3) {
    const values = list2.map((v) => Array.isArray(v) ? v[0] : v);
    const isOther = Boolean(current3) && !values.includes(current3);
    return `<div class="field-other">
    <label>${esc(label)} <select name="${name}" data-other="${name}">${options2(list2, isOther ? "" : current3)}
      <option value="${OTHER}" ${isOther ? "selected" : ""}>Autre\u2026</option></select></label>
    <label class="field-other__free" ${isOther ? "" : "hidden"}>Pr\xE9cise <input type="text" name="${name}Other" maxlength="80" value="${esc(isOther ? current3 : "")}"></label>
  </div>`;
  }
  function readOther(fd, name) {
    const v = fd.get(name);
    return v === OTHER ? (fd.get(name + "Other") || "").trim() : v;
  }
  var distinct = (key) => [...new Set(ref.places.map((p) => p[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  function priceChoices(current3) {
    const list2 = ["", ...PRICES2];
    if (current3 && !list2.includes(current3)) list2.splice(1, 0, current3);
    return list2.map((v) => [v, v || "Non pr\xE9cis\xE9"]);
  }
  function openForm(place, onChange3) {
    const p = place || { seasons: [], tags: [] };
    const isNew = !place;
    dialog().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <h2 id="form-title">${isNew ? "Ajouter une adresse" : place.isMine ? "Modifier l'adresse" : "Corriger une info"}</h2>
      ${!isNew && !place.isMine ? `<p class="hint">Tes corrections restent sur ce t\xE9l\xE9phone et priment sur les infos d'origine, sans les effacer.</p>` : ""}
      <form class="form" novalidate>
        <label>Nom <input type="text" name="name" required maxlength="120" value="${esc(p.name)}"></label>
        <label>Ce qu'on y trouve <textarea name="desc" maxlength="1200" placeholder="Plats, ambiance, ce qui vaut le d\xE9tour\u2026">${esc(p.desc)}</textarea></label>
        ${selectOther("zone", "Quartier", ZONES.map((z) => [z, z.replace(" (103 St)", "")]), p.zone)}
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
        <label>Trajet (m\xE9tro ou \xE0 pied) <input type="text" name="trip" maxlength="300" value="${esc(p.trip)}" placeholder="Ligne 6 jusqu'\xE0\u2026, puis 10 min \xE0 pied"></label>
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
      onChange3(id);
    };
    d.showModal();
  }

  // js/vendor/leaflet.js
  function extend(dest) {
    var i, j, len, src2;
    for (j = 1, len = arguments.length; j < len; j++) {
      src2 = arguments[j];
      for (i in src2) {
        dest[i] = src2[i];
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
  var lastTime2 = 0;
  function timeoutDefer(fn) {
    var time = +/* @__PURE__ */ new Date(), timeToCall = Math.max(0, 16 - (time - lastTime2));
    lastTime2 = time + timeToCall;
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
  function Point(x, y, round3) {
    this.x = round3 ? Math.round(x) : x;
    this.y = round3 ? Math.round(y) : y;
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
  function toPoint(x, y, round3) {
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
    return new Point(x, y, round3);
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
    getCenter: function(round3) {
      return toPoint(
        (this.min.x + this.max.x) / 2,
        (this.min.y + this.max.y) / 2,
        round3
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
    var pos2 = offset || new Point(0, 0);
    el.style[TRANSFORM] = (Browser.ie3d ? "translate(" + pos2.x + "px," + pos2.y + "px)" : "translate3d(" + pos2.x + "px," + pos2.y + "px,0)") + (scale2 ? " scale(" + scale2 + ")" : "");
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
    _step: function(round3) {
      var elapsed = +/* @__PURE__ */ new Date() - this._startTime, duration = this._duration * 1e3;
      if (elapsed < duration) {
        this._runFrame(this._easeOut(elapsed / duration), round3);
      } else {
        this._runFrame(1);
        this._complete();
      }
    },
    _runFrame: function(progress, round3) {
      var pos2 = this._startPos.add(this._offset.multiplyBy(progress));
      if (round3) {
        pos2._round();
      }
      setPosition(this._el, pos2);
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
      var start3 = Date.now(), S2 = (r(1) - r0) / rho, duration = options3.duration ? 1e3 * options3.duration : 1e3 * S2 * 0.8;
      function frame() {
        var t = (Date.now() - start3) / duration, s = easeOut(t) * S2;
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
    _handleGeolocationResponse: function(pos2) {
      if (!this._container._leaflet_id) {
        return;
      }
      var lat = pos2.coords.latitude, lng = pos2.coords.longitude, latlng = new LatLng(lat, lng), bounds = latlng.toBounds(pos2.coords.accuracy * 2), options3 = this._locateOptions;
      if (options3.setView) {
        var zoom2 = this.getBoundsZoom(bounds);
        this.setView(latlng, options3.maxZoom ? Math.min(zoom2, options3.maxZoom) : zoom2);
      }
      var data = {
        latlng,
        bounds,
        timestamp: pos2.timestamp
      };
      for (var i in pos2.coords) {
        if (typeof pos2.coords[i] === "number") {
          data[i] = pos2.coords[i];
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
      var loading2 = !this._loaded;
      this._loaded = true;
      zoom2 = this._limitZoom(zoom2);
      this.fire("viewprereset");
      var zoomChanged = this._zoom !== zoom2;
      this._moveStart(zoomChanged, noMoveStart)._move(center, zoom2)._moveEnd(zoomChanged);
      this.fire("viewreset");
      if (loading2) {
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
      var pos2 = this._getMapPanePos();
      if (Math.max(Math.abs(pos2.x), Math.abs(pos2.y)) >= this.options.transform3DLimit) {
        this._resetView(this.getCenter(), this.getZoom());
      }
    },
    _findEventTargets: function(e, type2) {
      var targets = [], target, isHover = type2 === "mouseout" || type2 === "mouseover", src2 = e.target || e.srcElement, dragging = false;
      while (src2) {
        target = this._targets[stamp(src2)];
        if (target && (type2 === "click" || type2 === "preclick") && this._draggableMoved(target)) {
          dragging = true;
          break;
        }
        if (target && target.listens(type2, true)) {
          if (isHover && !isExternalTarget(src2, e)) {
            break;
          }
          targets.push(target);
          if (isHover) {
            break;
          }
        }
        if (src2 === this._container) {
          break;
        }
        src2 = src2.parentNode;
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
      var pos2 = this._getMapPanePos();
      return pos2 && !pos2.equals([0, 0]);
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
    _rebound: function(left2, right) {
      return left2 + right > 0 ? Math.round(left2 - right) / 2 : Math.max(0, Math.ceil(left2)) - Math.max(0, Math.floor(right));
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
      var container = this._container = this.onAdd(map), pos2 = this.getPosition(), corner = map._controlCorners[pos2];
      addClass(container, "leaflet-control");
      if (pos2.indexOf("bottom") !== -1) {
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
  function clipPolygon(points, bounds, round3) {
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
            p = _getEdgeIntersection(b, a, edge2, bounds, round3);
            p._code = _getBitCode(p, bounds);
            clippedPoints.push(p);
          }
          clippedPoints.push(a);
        } else if (!(b._code & edge2)) {
          p = _getEdgeIntersection(b, a, edge2, bounds, round3);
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
  function clipSegment(a, b, bounds, useLastCode, round3) {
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
      p = _getEdgeIntersection(a, b, codeOut, bounds, round3);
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
  function _getEdgeIntersection(a, b, code, bounds, round3) {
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
    return new Point(x, y, round3);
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
      var src2 = this._getIconUrl(name);
      if (!src2) {
        if (name === "icon") {
          throw new Error("iconUrl not set in Icon options (see the docs).");
        }
        return null;
      }
      var img = this._createImg(src2, oldIcon && oldIcon.tagName === "IMG" ? oldIcon : null);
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
    _createImg: function(src2, el) {
      el = el || document.createElement("img");
      el.src = src2;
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
        var pos2 = this._map.latLngToLayerPoint(this._latlng).round();
        this._setPos(pos2);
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
    _setPos: function(pos2) {
      if (this._icon) {
        setPosition(this._icon, pos2);
      }
      if (this._shadow) {
        setPosition(this._shadow, pos2);
      }
      this._zIndex = pos2.y + this.options.zIndexOffset;
      this._resetZIndex();
    },
    _updateZIndex: function(offset) {
      if (this._icon) {
        this._icon.style.zIndex = this._zIndex + offset;
      }
    },
    _animateZoom: function(opt) {
      var pos2 = this._map._latLngToNewLayerPoint(this._latlng, opt.zoom, opt.center).round();
      this._setPos(pos2);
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
      var i, j, k, len, len2, part2, w = this._clickTolerance();
      if (!this._pxBounds || !this._pxBounds.contains(p)) {
        return false;
      }
      for (i = 0, len = this._parts.length; i < len; i++) {
        part2 = this._parts[i];
        for (j = 0, len2 = part2.length, k = len2 - 1; j < len2; k = j++) {
          if (!closed && j === 0) {
            continue;
          }
          if (pointToSegmentDistance(p, part2[k], part2[j]) <= w) {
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
      var inside2 = false, part2, p1, p2, i, j, k, len, len2;
      if (!this._pxBounds || !this._pxBounds.contains(p)) {
        return false;
      }
      for (i = 0, len = this._parts.length; i < len; i++) {
        part2 = this._parts[i];
        for (j = 0, len2 = part2.length, k = len2 - 1; j < len2; k = j++) {
          p1 = part2[j];
          p2 = part2[k];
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
      var pos2 = this._map.latLngToLayerPoint(this._latlng), offset = toPoint(this.options.offset), anchor = this._getAnchor();
      if (this._zoomAnimated) {
        setPosition(this._container, pos2.add(anchor));
      } else {
        offset = offset.add(pos2).add(anchor);
      }
      var bottom = this._containerBottom = -offset.y, left2 = this._containerLeft = -Math.round(this._containerWidth / 2) + offset.x;
      this._container.style.bottom = bottom + "px";
      this._container.style.left = left2 + "px";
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
      var pos2 = this._map._latLngToNewLayerPoint(this._latlng, e.zoom, e.center), anchor = this._getAnchor();
      setPosition(this._container, pos2.add(anchor));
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
    _setPosition: function(pos2) {
      var subX, subY, map = this._map, container = this._container, centerPoint = map.latLngToContainerPoint(map.getCenter()), tooltipPoint = map.layerPointToContainerPoint(pos2), direction = this.options.direction, tooltipWidth = container.offsetWidth, tooltipHeight = container.offsetHeight, offset = toPoint(this.options.offset), anchor = this._getAnchor();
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
      pos2 = pos2.subtract(toPoint(subX, subY, true)).add(offset).add(anchor);
      removeClass(container, "leaflet-tooltip-right");
      removeClass(container, "leaflet-tooltip-left");
      removeClass(container, "leaflet-tooltip-top");
      removeClass(container, "leaflet-tooltip-bottom");
      addClass(container, "leaflet-tooltip-" + direction);
      setPosition(container, pos2);
    },
    _updatePosition: function() {
      var pos2 = this._map.latLngToLayerPoint(this._latlng);
      this._setPosition(pos2);
    },
    setOpacity: function(opacity) {
      this.options.opacity = opacity;
      if (this._container) {
        setOpacity(this._container, opacity);
      }
    },
    _animateZoom: function(e) {
      var pos2 = this._map._latLngToNewLayerPoint(this._latlng, e.zoom, e.center);
      this._setPosition(pos2);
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
        var fade2 = Math.min(1, (now - tile.loaded) / 200);
        setOpacity(tile.el, fade2);
        if (fade2 < 1) {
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
        var time = this._lastTime = +/* @__PURE__ */ new Date(), pos2 = this._lastPos = this._draggable._absPos || this._draggable._newPos;
        this._positions.push(pos2);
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
      var body = document.body, docEl = document.documentElement, top = body.scrollTop || docEl.scrollTop, left2 = body.scrollLeft || docEl.scrollLeft;
      this._map._container.focus();
      window.scrollTo(left2, top);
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
      var left2 = Math.max(debounce - (+/* @__PURE__ */ new Date() - this._startTime), 0);
      clearTimeout(this._timer);
      this._timer = setTimeout(bind(this._performZoom, this), left2);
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
  var CROWD_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="11" width="3.4" height="6" rx="1" fill="#fff"/><rect x="8.3" y="7" width="3.4" height="10" rx="1" fill="#fff"/><rect x="13.6" y="3" width="3.4" height="14" rx="1" fill="#fff"/></svg>';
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
  var warnIcon = () => divIcon({ className: "zone-warn", html: "<span>!</span>", iconSize: [24, 24], iconAnchor: [12, 12] });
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
    const add = (shape, center, html) => {
      shape.addTo(map).bindPopup(html);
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
    const always = `<strong class="zone-tip">! ${tr(lang, "\xC0 \xE9viter \xE0 toute heure, m\xEAme de jour", "Avoid at any time, even in daytime")}</strong>`;
    for (const z of ALWAYS) {
      const whereEn = z.where.replace(/\(autour d(?:e |')/, "(around ");
      const html = `${always}<br><strong>${tr(lang, esc2(z.where), esc2(whereEn))}</strong><br><span class="hint">${tr(
        lang,
        `${z.n} fusillades en pleine journ\xE9e (9 h-19 h) dans ce secteur (NYPD, ${ZONES_PERIOD}).`,
        `${z.n} daytime shootings (9am-7pm) in this area (NYPD, ${PERIOD_EN}).`
      )}</span>`;
      polygon(z.rings, { ...style2, weight: 3.5, opacity: 1 }).addTo(map).bindPopup(html);
      marker(z.c, { icon: warnIcon(), keyboard: false, title: lang === "both" ? "!" : "\xC0 \xE9viter \xE0 toute heure" }).bindPopup(html).addTo(map);
    }
  }
  var legendHTML = (lang = "fr") => `<span class="map-legend__item"><span class="map-legend__danger" aria-hidden="true"></span><span>${tr(lang, "<strong>\xC0 \xE9viter</strong> le soir et la nuit", "<strong>Avoid</strong> in the evening and at night")}</span></span>
    <span class="map-legend__item"><span class="map-legend__always" aria-hidden="true"><b>!</b></span><span>${tr(lang, "<strong>\xC0 \xE9viter \xE0 toute heure</strong>, m\xEAme de jour", "<strong>Avoid at any time</strong>, even in daytime")}</span></span>
    <span class="map-legend__item"><span class="map-legend__crowd" aria-hidden="true"></span><span>${tr(lang, "<strong>Zone tr\xE8s fr\xE9quent\xE9e</strong>, sans danger", "<strong>Very busy</strong>, safe")}</span></span>
    ${lang === "fr" ? `<span class="map-legend__item"><span class="map-legend__badge" aria-hidden="true">${CROWD_SVG}</span><span><strong>Lieu tr\xE8s fr\xE9quent\xE9</strong> (sur le pin)</span></span>
    <span class="map-legend__item"><span class="map-legend__heart" aria-hidden="true"><svg viewBox="0 0 32 30" width="22" height="20"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="#FFFFFF" stroke="#1D5FB4" stroke-width="3.4" stroke-linejoin="round"/></svg></span><span><strong>Envie</strong> : c\u0153ur bleu vide</span></span>
    <span class="map-legend__item"><span class="map-legend__heart" aria-hidden="true"><svg viewBox="0 0 32 30" width="22" height="20"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="#B3135F" stroke="#1E1A1D" stroke-width="2.2" stroke-linejoin="round"/></svg></span><span><strong>Favori</strong> : c\u0153ur rouge plein</span></span>` : ""}`;
  function addLegend(map, { lang = "fr" } = {}) {
    const el = map.getContainer();
    const prev = el.nextElementSibling;
    if (prev && prev.classList.contains("map-legend")) prev.remove();
    const box = document.createElement("div");
    box.className = "map-legend";
    box.innerHTML = legendHTML(lang);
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
        if (full) el.style.setProperty("--legend-h", `${legend.offsetHeight}px`);
        else el.style.removeProperty("--legend-h");
        document.documentElement.classList.toggle("has-map-full", full);
        label(full);
        if (full) {
          map._dragWas = map.dragging.enabled();
          map.dragging.enable();
          map.touchZoom.enable();
          map.scrollWheelZoom.enable();
        } else {
          if (!map._dragWas) map.dragging.disable();
          map.scrollWheelZoom.disable();
        }
        setTimeout(() => {
          map.invalidateSize();
          map.fire("fullchange", { full });
        }, 60);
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
  var HEART = (fill, stroke = "#1E1A1D", w = 2.2) => `<svg class="pin__heart" viewBox="0 0 32 30" width="30" height="28" aria-hidden="true"><path d="M16 28.5S2 20 2 10.2C2 5.6 5.5 2 9.8 2c2.7 0 4.9 1.4 6.2 3.5C17.3 3.4 19.5 2 22.2 2 26.5 2 30 5.6 30 10.2 30 20 16 28.5 16 28.5z" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/></svg>`;
  var WISH_HEART = () => HEART("#FFFFFF", "#1D5FB4", 3.4);
  function heartIcon(fill = "#B3135F") {
    return divIcon({ className: "pin pin--fav", html: HEART(fill), iconSize: [30, 28], iconAnchor: [15, 27], popupAnchor: [0, -24] });
  }
  function wishIcon() {
    return divIcon({ className: "pin pin--wish", html: WISH_HEART(), iconSize: [30, 28], iconAnchor: [15, 27], popupAnchor: [0, -24] });
  }
  function pinIcon(p) {
    if (isFav(p.id)) return heartIcon();
    if (isWish(p.id)) return wishIcon();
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
        navigator.geolocation.getCurrentPosition((pos2) => {
          const ll = [pos2.coords.latitude, pos2.coords.longitude];
          if (dot) dot.remove();
          dot = circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1D5FD1", fillOpacity: 1 }).addTo(map).bindTooltip("Tu es ici");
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
        marker([x.lat, x.lng], { icon: pinIcon(p), title: p.name, zIndexOffset: isFav(p.id) ? 500 : isWish(p.id) ? 400 : 0 }).addTo(big).bindPopup(`${label}<br><button class="btn btn--primary btn--small" data-open-map="${esc(p.id)}">Voir la fiche</button>`);
      }
    }
    for (const s of STATIONS) circleMarker([s.lat, s.lng], { radius: 7, color: "#0B6E4F", weight: 3, fillColor: "#FFF7F3", fillOpacity: 1 }).addTo(big).bindTooltip(`${s.name} (ligne 6)`);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-open-map]");
      if (b) onOpen(b.dataset.openMap);
    });
    requestAnimationFrame(() => {
      big.invalidateSize();
      const onlyTrips = list2.every((p) => p.zone === "Hors de New York");
      const near = pts.filter(([lat, lng]) => lat >= 40.49 && lat <= 41.55 && lng >= -74.27 && lng <= -73.7);
      const fit = onlyTrips || !near.length ? pts : near;
      if (aroundHome || !fit.length) big.setView(startCenter(), 15);
      else big.fitBounds(fit, { padding: [28, 28], maxZoom: 16 });
    });
    locateControl(big);
    return pts.length;
  }
  var walkM;
  function decodePath(str2) {
    const out = [];
    let i = 0, lat = 0, lng = 0;
    while (i < (str2 || "").length) {
      for (let k = 0; k < 2; k++) {
        let sh = 0, r = 0, b;
        do {
          b = str2.charCodeAt(i++) - 63;
          r |= (b & 31) << sh;
          sh += 5;
        } while (b >= 32);
        const d = r & 1 ? ~(r >> 1) : r >> 1;
        if (k === 0) lat += d;
        else lng += d;
      }
      out.push([lat / 1e5, lng / 1e5]);
    }
    return out;
  }
  var PAUSE_ICON = { "caf\xE9": "\u2615", brunch: "\u{1F95E}", "d\xE9jeuner": "\u{1F37D}", "go\xFBter": "\u{1F370}", verre: "\u{1F377}" };
  var pauseIcon = (p) => PAUSE_ICON[["d\xE9jeuner", "brunch", "go\xFBter", "caf\xE9", "verre"].find((l) => (p.labels || []).includes(l))] || "\u2615";
  function walkMap(el, walk3) {
    if (!el) return;
    if (walkM) {
      walkM.remove();
      walkM = null;
    }
    walkM = baseMap(el, { dragging: !Browser.mobile, tap: false });
    const pts = walk3.stops.map((s) => [s.lat, s.lng]);
    const route = walk3.route ? decodePath(walk3.route) : pts;
    const bounds = [...route];
    if (walk3.approach) {
      const a = decodePath(walk3.approach.path);
      bounds.push(...a);
      polyline(a, { color: "#1E1A1D", weight: 3, dashArray: "1 7", lineCap: "round", interactive: false }).addTo(walkM);
      marker([walk3.approach.lat, walk3.approach.lng], {
        icon: divIcon({ className: "pin", html: `<span class="pin__metro" aria-hidden="true">M</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
        keyboard: false
      }).addTo(walkM).bindTooltip(`M\xE9tro ${esc(walk3.approach.station)}`);
    }
    polyline(route, { color: "#FFFFFF", weight: 9, opacity: 0.9, lineCap: "round", lineJoin: "round", interactive: false }).addTo(walkM);
    polyline(route, { color: "#B3135F", weight: 5, lineCap: "round", lineJoin: "round", interactive: false }).addTo(walkM);
    (walk3.pauses || []).forEach((p) => {
      if (!p.lat) return;
      marker([p.lat, p.lng], {
        icon: divIcon({ className: "pin", html: `<span class="pin__pause" aria-hidden="true">${pauseIcon(p)}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
        keyboard: false
      }).addTo(walkM).bindTooltip(esc(p.name));
    });
    walk3.stops.forEach((s, i) => {
      marker([s.lat, s.lng], {
        icon: divIcon({ className: "pin", html: `<span class="pin__num">${i + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
        keyboard: false,
        zIndexOffset: 500
      }).addTo(walkM).bindTooltip(esc(s.name));
    });
    requestAnimationFrame(() => {
      walkM.invalidateSize();
      walkM.fitBounds(bounds, { padding: [26, 26], maxZoom: 17 });
    });
  }
  var visitM;
  var visitLayer;
  function visitMap(el, shapes, lit, pins) {
    if (!el) return;
    if (!visitM || visitM.getContainer() !== el) {
      if (visitM) visitM.remove();
      visitM = baseMap(el, { scrollWheelZoom: false, dragging: !Browser.mobile, tap: false });
      visitLayer = null;
      const m = visitM;
      m.on("fullchange", () => {
        if (m._pts?.length) m.fitBounds(m._pts, { padding: [24, 24], maxZoom: 16 });
      });
      m.on("click", () => {
        if (!Browser.mobile || el.classList.contains("map-full")) return;
        el.querySelector(".map-full-btn")?.click();
      });
    }
    if (visitLayer) visitLayer.remove();
    visitLayer = layerGroup().addTo(visitM);
    const pane = visitM.getPane("litPane") || visitM.createPane("litPane");
    pane.style.zIndex = 380;
    const pts = [];
    for (const h of lit) {
      for (const ring of shapes[h] || []) {
        polygon(ring, { pane, color: "#0B6E4F", weight: 2, fillColor: "#0B6E4F", fillOpacity: 0.35, interactive: true }).bindTooltip(esc(h)).addTo(visitLayer);
        pts.push(...ring);
      }
    }
    for (const p of pins) {
      circleMarker([p.lat, p.lng], { radius: 6, color: "#fff", weight: 2, fillColor: "#C8102E", fillOpacity: 1 }).bindTooltip(esc(p.name)).addTo(visitLayer);
      pts.push([p.lat, p.lng]);
    }
    visitM._pts = pts;
    requestAnimationFrame(() => {
      visitM.invalidateSize();
      if (pts.length) visitM.fitBounds(pts, { padding: [18, 18], maxZoom: el.classList.contains("map-full") ? 16 : 14 });
      else visitM.setView([40.735, -73.96], 11);
    });
  }

  // js/guidesel.js
  var KEY2 = "visit-guide";
  var load2 = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY2) || "[]");
    } catch {
      return [];
    }
  };
  var SEL = new Set(load2());
  var saveSel = () => {
    try {
      localStorage.setItem(KEY2, JSON.stringify([...SEL]));
    } catch {
    }
  };
  var replaceSel = (ids) => {
    SEL.clear();
    ids.forEach((x) => SEL.add(x));
    saveSel();
  };
  function migrateFriends() {
    if (!carnet.friends?.length) return;
    carnet.friends.forEach((id) => SEL.add(`p.${id}`));
    saveSel();
    carnet.friends = [];
    save();
  }
  var inGuide = (placeId) => SEL.has(`p.${placeId}`);
  function toggleGuide(placeId) {
    const k = `p.${placeId}`;
    if (SEL.has(k)) SEL.delete(k);
    else SEL.add(k);
    saveSel();
    return SEL.has(k);
  }

  // js/cards.js
  function gfBadge2(p) {
    if (p.gf === "100") return `<span class="badge badge--gf100">100 % GF</span>`;
    if (p.gf === "options") return `<span class="badge badge--gfopt">Options GF s\xFBres</span>`;
    if (p.gf === "confirmer" && p.category === "Restaurants & Caf\xE9s") return `<span class="badge">GF \xE0 confirmer</span>`;
    return "";
  }
  var servicesLine = (p) => p.services?.length ? `<span class="badge badge--service">${esc(p.services.join(" \xB7 "))}</span>` : "";
  function badges(p, mine2, sheet5) {
    return [
      servicesLine(p),
      gfBadge2(p),
      p.outdoor ? `<span class="badge badge--outdoor">${esc(OUTDOOR[p.outdoor] || "\u2600 Dehors")}</span>` : "",
      p.price ? `<span class="badge">${esc(p.price)}</span>` : "",
      p.seasons?.length ? `<span class="badge">${esc(p.seasons.join(" \xB7 "))}</span>` : "",
      p.access ? `<span class="badge badge--access">\u26A0 Chemin \xE0 lire</span>` : "",
      p.toConfirm && !p.isMine ? `<span class="badge badge--confirm">Infos \xE0 reconfirmer</span>` : "",
      p.isMine ? `<span class="badge badge--mine">Ajout\xE9e par moi</span>` : "",
      sheet5 ? recoToggle(p) : recoBadge(p),
      mine2?.done ? `<span class="badge badge--done">\u2713 J'y suis all\xE9e</span>` : "",
      mine2?.fav ? `<span class="badge badge--fav">\u2665 Favori</span>` : "",
      mine2?.wish ? `<span class="badge badge--wish">\u2661 Envie</span>` : ""
    ].join("");
  }
  function cuisineLine(p, full = false) {
    if (!p.cuisine && !p.country) return "";
    const shown2 = shownCode(p.country);
    const c = full ? country(shown2) : null;
    if (!p.cuisine && !c) return "";
    const names = c && (!p.cuisine || !Object.prototype.hasOwnProperty.call(COUNTRIES, shown2)) ? `<span class="cuisine__pays">${esc(c.name)}</span>` : "";
    return `<span class="cuisine">${flagSvg(p.country)}${p.cuisine ? `<span>${esc(p.cuisine)}</span>` : ""}${names}</span>`;
  }
  var walk = (p) => walkOf(p) ? ` \xB7 ${walkLabel(p)}` : "";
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
      const mine2 = peek(p.id);
      const thumb = mine2?.photos?.[0];
      return `<li>
      <button class="card ${mine2?.done ? "is-done" : ""} ${shownCode(p.country) ? "card--flag" : ""}" data-open="${esc(p.id)}" style="${flagStyle(p.country)}">
        ${thumb ? `<img class="card__thumb" alt="" data-photo="${esc(thumb)}">` : ""}
        <span class="card__body">
          <span class="kicker">${kickerOf(p)}</span>
          <h3 class="card__title">${esc(p.name)}</h3>
          ${cuisineLine(p)}
          <span class="card__meta">${esc(hoodLabel(p))}${walk(p) || (travel(p) ? ` \xB7 ${esc(travelLabel(travel(p)))}` : "")} ${stars(mine2?.rating)}</span>
          ${p.desc || p.about ? `<p class="card__about">${esc(p.desc || p.about)}</p>` : ""}
          <span class="badges">${note ? note(p) : ""}${badges(p, mine2)}</span>
        </span>
      </button>
    </li>`;
    }).join("")}</ul>`;
  }
  function today3() {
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
  function exposBlock(p) {
    const links = (Array.isArray(p.expos) ? p.expos : []).map((l) => ({ label: l.label, url: safeUrl(l.url) })).filter((l) => l.url);
    if (!links.length) return "";
    return `<div class="expos"><div class="expos__t">\u{1F5BC} Expositions en cours</div>${links.map((l) => `<a class="expos__a" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label || "Voir ce qui est expos\xE9 en ce moment")} \u2197</a>`).join("")}</div>`;
  }
  var sheet3 = () => document.getElementById("sheet");
  function fact2(label, value, extra = "") {
    return value ? `<div class="fact ${extra}"><div class="fact__label">${esc(label)}</div>${value}</div>` : "";
  }
  async function openDetail(id, onChange3) {
    const p = findPlace(id);
    if (!p) return;
    const prev = sheet3().open && sheet3().dataset.place === p.id && sheet3().querySelector('[data-act="wish"]') ? sheet3().querySelector(".sheet__inner")?.scrollTop || 0 : 0;
    sheet3().dataset.place = p.id;
    const mine2 = entry(p.id);
    const url = safeUrl(p.url);
    const gfText = p.gf === "na" ? "" : [GF[p.gf] ? esc(GF[p.gf]) : "", p.gfNote ? bullets(p.gfNote) : ""].filter(Boolean).join(p.gfNote && p.gfNote.includes(";") ? "" : " : ");
    const brief = p.gf === "na" && p.gfNote && !/^sans objet/i.test(p.gfNote) ? esc(p.gfNote) : "";
    sheet3().innerHTML = `
    <div class="sheet__inner ${shownCode(p.country) ? "sheet--flag" : ""}" style="${flagStyle(p.country)}">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <span class="kicker">${kickerOf(p)} \xB7 ${esc(hoodLabel(p))}</span>
      <h2 id="sheet-title">${esc(p.name)}</h2>
      ${isBad(p.id) ? `<p class="bad-flag"><span class="badge badge--confirm">\u{1F44E} D\xE9conseill\xE9</span><button class="linklike" data-act="bad">Annuler</button></p>` : ""}
      <div class="hearts" role="group" aria-label="Mes c\u0153urs">
        <button class="btn btn--small wish-btn" data-act="wish" aria-pressed="${isWish(p.id)}">${isWish(p.id) ? "\u2661 Dans mes envies" : "\u2661 Envie de tester"}</button>
        <button class="btn btn--small fav-btn" data-act="fav" aria-pressed="${isFav(p.id)}">${isFav(p.id) ? "\u2665 Dans mes favoris" : "\u2665 Favori"}</button>
      </div>
      ${cuisineLine(p, true)}
      ${p.desc || p.about ? `<p class="sheet__desc">${esc(p.desc || p.about)}</p>` : ""}
      <div class="badges">${badges(p, mine2, true)}</div>
      ${p.access ? `<div class="access-warn" role="note"><div class="access-warn__t">\u26A0 Attention, zone \xE0 \xE9viter : comment y aller</div>${bullets(p.access)}</div>` : ""}
      ${exposBlock(p)}
      ${p.pins?.length ? `<div class="minimap" id="minimap" role="img" aria-label="Carte : emplacement de ${esc(p.name)}"></div>` : ""}

      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-act="plan">\u{1F4C5} Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(p.pins?.length || p.address ? directionsUrl(p) : mapsUrl(p.mapsQuery || p.name))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire (Google Maps)</a>
        <button class="btn btn--ghost btn--small" data-act="share">Partager</button>
        <button class="btn btn--ghost btn--small" data-act="friend" aria-pressed="${inGuide(p.id) ? "true" : "false"}">${inGuide(p.id) ? "\u2605 Dans le guide des visiteurs" : "\u2606 Ajouter au guide des visiteurs"}</button>
      </div>

      <section class="mine" aria-label="Mon carnet pour ce lieu">
        <div class="visit">
          ${mine2.done || mine2.visits.length ? `<button class="btn btn--small visit-btn" data-act="visit-undo" aria-pressed="true">\u2713 J'y suis all\xE9e</button>
               <button class="linklike visit-again" data-act="visit-open">+ Un autre passage</button>` : `<button class="btn btn--primary btn--small visit-btn" data-act="visit-open" aria-pressed="false">\u2713 J'y suis all\xE9e</button>`}
          <form class="visit-form" hidden>
            <label>Quand <input type="date" name="date" value="${today3()}" max="${today3()}" required></label>
            <fieldset class="visit-stars"><legend>Ma note (facultatif) : 4 ou 5 \xE9toiles, et le lieu passe en favori \u2665</legend>
              <input type="hidden" name="stars" value="${mine2.rating || 0}">
              <span class="stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star" data-vstar="${n}" aria-pressed="${n <= mine2.rating}" aria-label="${n} \xE9toile${n > 1 ? "s" : ""}">\u2605</button>`).join("")}</span>
            </fieldset>
            <label>Un mot pour m'en souvenir (facultatif) <input type="text" name="note" maxlength="300" placeholder="Avec qui, ce que j'ai pris, l'ambiance\u2026"></label>
            <div class="btn-row"><button type="submit" class="btn btn--primary btn--small">Enregistrer</button>
              <button type="button" class="btn btn--ghost btn--small" data-act="visit-cancel">Annuler</button></div>
          </form>
          ${mine2.visits.length ? `<ul class="visits" aria-label="Mes passages">${[...mine2.visits].map((v, i) => [v, i]).sort((a, b) => b[0].date.localeCompare(a[0].date)).map(([v, i]) => `
            <li><time datetime="${esc(v.date)}">${esc(frenchDate(v.date))}</time><span>${esc(v.note)}</span>
              <button class="btn btn--ghost btn--small link" data-del-visit="${i}" aria-label="Effacer ce passage du ${esc(frenchDate(v.date))}">\xD7</button></li>`).join("")}</ul>` : ""}
        </div>
        <div class="stars" role="group" aria-label="Ma note">
          ${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-star="${n}" aria-pressed="${n <= mine2.rating}" aria-label="${n} \xE9toile${n > 1 ? "s" : ""}">\u2605</button>`).join("")}
        </div>
        <label for="note" class="fact__label">Mon appr\xE9ciation</label>
        <textarea id="note" placeholder="Ce que j'ai aim\xE9, avec qui y retourner, le plat \xE0 recommander\u2026">${esc(mine2.note)}</textarea>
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
        ${fact2("Adresse", esc(p.address) + (walkOf(p) ? `<br><span class="hint">${walkLabel(p)}</span>` : travel(p)?.estimated ? `<br><span class="hint">${esc(travelLabel(travel(p)))} : calcul approximatif, l'itin\xE9raire exact est dans Google Maps</span>` : "") + (p.trip && !(walkOf(p) && /^≈/.test(p.trip)) ? `<div class="hint">Trajet : ${bullets(p.trip)}</div>` : ""), p.isEdited ? "fact--edited" : "")}
        ${fact2("On y vient pour", esc((p.services || []).join(" \xB7 ")))}
        ${fact2("Horaires", bullets(p.hours) + openLine(p))}
        ${fact2("Par temps de pluie", esc(SHELTER[p.shelter] || ""))}
        ${fact2("R\xE9server", bullets(p.booking))}
        ${fact2("Quand c'est tr\xE8s fr\xE9quent\xE9", bullets(p.crowd || ""))}
        ${fact2("Budget", [esc(p.price), p.priceNote ? bullets(p.priceNote) : ""].filter(Boolean).join(p.priceNote?.includes(";") ? "" : " \xB7 "))}
        ${fact2("Sans gluten", gfText)}
        ${fact2("Occasions", esc((p.tags || []).filter((t) => t !== PRE_FAV).join(" \xB7 ")))}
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
        ${isBad(p.id) ? "" : `<button class="btn btn--ghost btn--small bad-btn" data-act="bad">\u{1F44E} D\xE9conseiller</button>`}
      </div>
    </div>`;
    renderPhotos(p.id);
    bindDetail(p, mine2, onChange3);
    if (!sheet3().open) sheet3().showModal();
    if (prev) {
      const inner = sheet3().querySelector(".sheet__inner");
      if (inner) {
        inner.scrollTop = prev;
        requestAnimationFrame(() => {
          inner.scrollTop = prev;
        });
      }
    }
    if (p.pins?.length) miniMap(document.getElementById("minimap"), p);
  }
  function aroundBlock(p) {
    const list2 = around(p);
    if (!list2.length) return "";
    return `<section class="around" aria-labelledby="around-title">
    <h3 id="around-title" class="strip__title">\xC0 faire autour \xB7 moins de 10 min \xE0 pied</h3>
    <div class="around__list">${list2.map(({ q: q2, m }) => `<button class="pick" data-near="${esc(q2.id)}">
      <span class="kicker">${esc(q2.cuisine || q2.placeType || q2.category)} \xB7 ${m <= 1 ? "juste \xE0 c\xF4t\xE9" : `${m} min \xE0 pied`}</span>
      <span class="pick__name">${esc(q2.name)}</span>
      ${q2.hours ? `<span class="hint">${esc(q2.hours.length > 90 ? q2.hours.slice(0, 88) + "\u2026" : q2.hours)}</span>` : ""}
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
  function bindDetail(p, mine2, onChange3) {
    const root = sheet3();
    root.onclick = async (ev) => {
      const t = ev.target.closest("button, [data-close]");
      if (!t) {
        if (ev.target === root) root.close();
        return;
      }
      if (t.hasAttribute("data-close")) return root.close();
      if (t.dataset.reco) {
        const off2 = t.dataset.reco === "off";
        setRecoOff(p.id, off2);
        toast(off2 ? "Reco retir\xE9e" : "Reco remise");
        onChange3();
        return openDetail(p.id, onChange3);
      }
      if (t.dataset.near) {
        root.querySelector(".sheet__inner")?.scrollTo(0, 0);
        return openDetail(t.dataset.near, onChange3);
      }
      if (t.dataset.vstar) {
        const f = t.closest("form"), cur = Number(f.stars.value), n = Number(t.dataset.vstar);
        f.stars.value = cur === n ? 0 : n;
        f.querySelectorAll("[data-vstar]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.vstar) <= Number(f.stars.value)));
        return;
      }
      if (t.dataset.star) {
        const n = Number(t.dataset.star);
        mine2.rating = mine2.rating === n ? 0 : n;
        const wasFav = mine2.fav;
        applyRating(mine2, mine2.done || mine2.visits.length > 0);
        save();
        onChange3();
        if (mine2.fav && !wasFav) toast("4 \xE9toiles ou plus : le lieu passe en favori \u2665");
        return openDetail(p.id, onChange3);
      }
      if (t.dataset.delVisit != null) {
        const i = Number(t.dataset.delVisit), gone = mine2.visits[i], wasDone = mine2.done;
        mine2.visits.splice(i, 1);
        if (!mine2.visits.length) mine2.done = false;
        save();
        onChange3();
        await openDetail(p.id, onChange3);
        return undoToast("Passage effac\xE9", () => {
          mine2.visits.splice(i, 0, gone);
          mine2.done = wasDone;
          save();
          onChange3();
          openDetail(p.id, onChange3);
        });
      }
      if (t.dataset.delPhoto) {
        const id = t.dataset.delPhoto, i = mine2.photos.indexOf(id);
        mine2.photos = mine2.photos.filter((x) => x !== id);
        save();
        onChange3();
        await renderPhotos(p.id);
        return undoToast("Photo supprim\xE9e", () => {
          if (!mine2.photos.includes(id)) mine2.photos.splice(Math.max(0, i), 0, id);
          save();
          onChange3();
          renderPhotos(p.id);
        }, () => photos.delete(id).catch(() => {
        }));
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
          return openDetail(p.id, onChange3);
        case "visit-undo": {
          const before = JSON.stringify({ visits: mine2.visits, done: mine2.done, rating: mine2.rating, fav: mine2.fav, favAuto: mine2.favAuto, wish: mine2.wish });
          mine2.visits = [];
          mine2.done = false;
          mine2.rating = 0;
          applyRating(mine2, false);
          save();
          onChange3();
          await openDetail(p.id, onChange3);
          return undoToast("\xAB J'y suis all\xE9e \xBB retir\xE9", () => {
            Object.assign(mine2, JSON.parse(before));
            save();
            onChange3();
            openDetail(p.id, onChange3);
          });
        }
        case "undone":
          mine2.done = false;
          save();
          onChange3();
          return openDetail(p.id, onChange3);
        case "fav":
          toast(toggleFav(p.id) ? "Ajout\xE9 aux favoris : un c\u0153ur rouge sur toutes les cartes" : "Retir\xE9 des favoris");
          onChange3();
          return openDetail(p.id, onChange3);
        case "wish":
          toast(toggleWish(p.id) ? "Ajout\xE9 \xE0 mes envies : un c\u0153ur bleu sur toutes les cartes" : "Retir\xE9 de mes envies");
          onChange3();
          return openDetail(p.id, onChange3);
        case "bad":
          toast(toggleBad(p.id) ? "Masqu\xE9 partout \xB7 \xE0 retrouver dans Mon Carnet" : "Le lieu revient partout");
          onChange3();
          return openDetail(p.id, onChange3);
        case "friend":
          toast(toggleGuide(p.id) ? "Ajout\xE9 au guide des visiteurs" : "Retir\xE9 du guide des visiteurs");
          return openDetail(p.id, onChange3);
        case "plan":
          return openPlan({ id: p.id, name: p.name, address: p.address, hours: p.hours, details: [p.hours, p.booking].filter(Boolean).join(" \xB7 ") }, { back: () => openDetail(p.id, onChange3) });
        case "share":
          return shareText({ title: p.name, text: [p.address, p.desc || p.about].filter(Boolean).join("\n"), url: safeUrl(p.url) || mapsUrl(p.mapsQuery || p.name) });
        case "edit":
          root.close();
          return openForm(p, onChange3);
        case "reset": {
          const before = mine2.edits;
          mine2.edits = {};
          save();
          onChange3();
          await openDetail(p.id, onChange3);
          return undoToast("Infos d'origine r\xE9tablies", () => {
            mine2.edits = before;
            save();
            onChange3();
            openDetail(p.id, onChange3);
          });
        }
        case "delete":
          if (!confirm(`Supprimer \xAB ${p.name} \xBB de mon carnet ?`)) return;
          {
            const at = carnet.custom.findIndex((c) => c.id === p.id), place = carnet.custom[at], kept = carnet.places[p.id], pics = [...mine2.photos];
            carnet.custom = carnet.custom.filter((c) => c.id !== p.id);
            delete carnet.places[p.id];
            save();
            onChange3();
            root.close();
            return undoToast("Adresse supprim\xE9e", () => {
              if (place) carnet.custom.splice(Math.max(0, at), 0, place);
              if (kept) carnet.places[p.id] = kept;
              save();
              onChange3();
            }, () => pics.forEach((ph) => photos.delete(ph).catch(() => {
            })));
          }
      }
    };
    root.querySelector(".visit-form").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const date = String(fd.get("date") || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        toast("Choisis une date");
        return;
      }
      mine2.visits.push({ date, note: String(fd.get("note") || "").trim().slice(0, 300) });
      mine2.done = true;
      const r = Number(fd.get("stars") || 0);
      if (r >= 1 && r <= 5) mine2.rating = r;
      applyRating(mine2, true);
      save();
      onChange3();
      toast(mine2.fav ? "Souvenir ajout\xE9, et le lieu passe en favori \u2665" : "Souvenir ajout\xE9 au carnet");
      openDetail(p.id, onChange3);
    };
    root.querySelector("#note").oninput = (e) => {
      mine2.note = e.target.value;
      save();
    };
    root.querySelector('[data-act="photo"]').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        await addPhoto(p.id, file);
        toast("Photo ajout\xE9e");
        renderPhotos(p.id);
        onChange3();
      } catch {
        toast("Cette photo n'a pas pu \xEAtre lue.");
      }
      e.target.value = "";
    };
  }

  // js/quotes.js
  var hidden = () => carnet.hiddenQuotes ||= [];
  function pool() {
    const h = new Set(hidden());
    return [...ref.quotes, ...carnet.myQuotes.map((q2) => ({ ...q2, category: "Ma citation" }))].filter((q2) => !h.has(q2.text));
  }
  var shown = null;
  var KINDS2 = ["song", "image", "quote"];
  var CYCLE = ["song", "quote", "song", "image", "quote"];
  var kindOf = (q2) => q2.kind === "song" || q2.kind === "image" ? q2.kind : "quote";
  var boostState = () => {
    const b = carnet.boost ||= { pos: -1, seen: {} };
    for (const k of KINDS2) b.seen[k] ||= [];
    if (!Number.isInteger(b.pos)) b.pos = -1;
    return b;
  };
  function draw(list2 = pool()) {
    if (!list2.length) return void 0;
    const st2 = boostState();
    const byKind = Object.fromEntries(KINDS2.map((k) => [k, list2.filter((q3) => kindOf(q3) === k)]));
    const lastKind = st2.pos >= 0 ? CYCLE[st2.pos % CYCLE.length] : "";
    const onlyOne = KINDS2.filter((k) => byKind[k].length).length === 1;
    let pos2 = -1;
    for (let i = 1; i <= CYCLE.length; i++) {
      const p = (st2.pos + i + CYCLE.length) % CYCLE.length;
      const k = CYCLE[p];
      if (byKind[k].length && (k !== lastKind || onlyOne)) {
        pos2 = p;
        break;
      }
    }
    if (pos2 < 0) return void 0;
    const kind2 = CYCLE[pos2];
    const items = byKind[kind2];
    const seen = new Set(st2.seen[kind2]);
    let fresh = items.filter((q3) => !seen.has(q3.text));
    if (!fresh.length) {
      const lastSeen = st2.seen[kind2][st2.seen[kind2].length - 1];
      st2.seen[kind2] = [];
      fresh = items.length > 1 ? items.filter((q3) => q3.text !== lastSeen) : items;
    }
    const q2 = fresh[Math.floor(Math.random() * fresh.length)];
    st2.seen[kind2].push(q2.text);
    st2.pos = pos2;
    save();
    return q2;
  }
  var LYRICS_TIMEOUT_MS = 9e3;
  function lyricsFallback(el, q2, why) {
    const url = safeUrl(q2.lyrics);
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
  function mountLyrics(root, q2) {
    const el = root.querySelector("[data-lyrics]");
    if (!el) return;
    const t = root.querySelector('[data-action="toggle-lyrics"]');
    if (t) t.outerHTML = lyricsToggle(lyricsOn());
    if (!lyricsOn()) {
      el.innerHTML = "";
      return;
    }
    if (!q2.geniusId) return lyricsFallback(el, q2, "");
    if (!navigator.onLine) return lyricsFallback(el, q2, "Paroles indisponibles hors ligne.");
    el.innerHTML = `<p class="boost__meta lyrics__wait">Chargement des paroles\u2026</p>
    <iframe class="lyrics__frame" title="Paroles de ${esc(q2.text)}" loading="eager"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      src="paroles.html?id=${encodeURIComponent(String(q2.geniusId).replace(/\D/g, ""))}"></iframe>`;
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
        lyricsFallback(el, q2, "Les paroles n'ont pas pu s'afficher.");
      }
    };
    window.addEventListener("message", onMsg);
    setTimeout(() => {
      if (done2 || !el.isConnected) return;
      window.removeEventListener("message", onMsg);
      lyricsFallback(el, q2, "Les paroles n'ont pas pu s'afficher.");
    }, LYRICS_TIMEOUT_MS);
  }
  function quoteHtml(q2) {
    if (!q2) return "";
    const del = `<p class="boost__meta"><button class="linklike" data-action="hide-quote">Retirer du tirage</button></p>`;
    if (q2.kind === "image") {
      return `
    <figure class="boost__poster">
      <img src="${esc(q2.src)}" alt="${esc(q2.text)}" width="720" height="960" decoding="async">
      <figcaption class="boost__poster-alt" lang="en">\xAB ${esc(q2.text)} \xBB</figcaption>
    </figure>${del}`;
    }
    if (q2.kind === "song") {
      const listen = safeUrl(q2.listen);
      return `
    <p class="boost__quote">\u266A ${esc(q2.text)}</p>
    <div class="boost__meta">${esc(q2.author)}</div>
    <div class="btn-row boost__listen">
      ${q2.geniusId || q2.lyrics ? lyricsToggle(lyricsOn()) : ""}
      ${listen ? `<a class="btn btn--listen btn--small" href="${esc(listen)}" target="_blank" rel="noopener noreferrer">\u25B6 \xC9couter sur YouTube</a>` : ""}
    </div>
    <div class="lyrics" data-lyrics></div>${del}`;
    }
    const who = [q2.author, q2.source].filter(Boolean).join(" \xB7 ");
    const lang = q2.lang ? ` lang="${esc(q2.lang)}"` : "";
    return `
    <blockquote class="boost__quote"${lang}>\xAB ${esc(q2.text)} \xBB</blockquote>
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
    body.addEventListener("error", (e) => {
      const f = e.target.closest && e.target.closest(".boost__poster");
      if (f) f.classList.add("is-broken");
    }, true);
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
    let busy = false;
    btn.onclick = () => {
      if (busy) return;
      busy = true;
      const body2 = root.querySelector(".boost__body");
      body2.classList.add("is-leaving");
      setTimeout(() => {
        busy = false;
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
      <ul class="link-list">${carnet.myQuotes.map((q2, i) => `
        <li><span>\xAB ${esc(q2.text)} \xBB${q2.author ? ` \xB7 ${esc(q2.author)}` : ""}</span>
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
  function bindMyQuotes(root, rerender2) {
    const form = root.querySelector('[data-form="quote"]');
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const text = fd.get("text").trim();
      if (!text) return;
      carnet.myQuotes.push({ text, author: fd.get("author").trim() });
      save();
      toast("Citation ajout\xE9e au tirage");
      rerender2();
    };
    root.querySelectorAll("[data-unhide]").forEach((b) => b.onclick = () => {
      hidden().splice(Number(b.dataset.unhide), 1);
      save();
      toast("Remise dans le tirage");
      rerender2();
    });
    root.querySelectorAll("[data-del-quote]").forEach((b) => b.onclick = () => {
      const i = Number(b.dataset.delQuote), [gone] = carnet.myQuotes.splice(i, 1);
      save();
      rerender2();
      undoToast("Citation supprim\xE9e", () => {
        carnet.myQuotes.splice(i, 0, gone);
        save();
        rerender2();
      });
    });
  }

  // js/carnet.js
  var WARN_RATIO = 0.8;
  var LOCALSTORAGE_SOFT_LIMIT = 45e5;
  function renderCarnet() {
    return `
    <h2 class="section-title">Mon Carnet</h2>
    <p class="lede">Tout ce qui est ici reste sur ce t\xE9l\xE9phone. Rien n'est envoy\xE9 ailleurs.</p>
    ${renderPartbar([["envies-c-title", "\u2661 Mes envies"], ["favs-c-title", "\u2665 Mes favoris"], ["souvenirs-title", "Ce que j'ai v\xE9cu"], ["ajouts-title", "Ce que j'ai ajout\xE9"], ["masques-title", "Masqu\xE9s"], ["backup-title", "Sauvegarde"]], "Parties du carnet")}

    <section class="panel carnet__sec carnet__sec--wish" aria-labelledby="envies-c-title">
      <h3 id="envies-c-title"><span class="heart-wish" aria-hidden="true">\u2661</span> Mes envies</h3>
      ${renderFavs("wish")}
      ${renderEventWishes()}
    </section>

    <section class="panel carnet__sec carnet__sec--fav" aria-labelledby="favs-c-title">
      <h3 id="favs-c-title"><span class="heart-fav" aria-hidden="true">\u2665</span> Mes favoris</h3>
      ${renderFavs("fav")}
    </section>

    <section class="panel carnet__sec souvenirs" aria-labelledby="souvenirs-title">
      <h3 id="souvenirs-title">Ce que j'ai v\xE9cu</h3>
      ${renderSouvenirs()}
      ${renderPassport()}
    </section>

    <section class="panel carnet__sec" aria-labelledby="ajouts-title">
      <h3 id="ajouts-title">Ce que j'ai ajout\xE9</h3>
      <h4 class="carnet__sub">Mes adresses${carnet.custom.length ? ` (${carnet.custom.length})` : ""}</h4>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-action="add-place">+ Ajouter une adresse</button></div>
      ${carnet.custom.length ? renderCards(carnet.custom.map((p) => ({ ...p, isMine: true }))) : `<p class="hint">Les adresses que tu ajoutes appara\xEEtront ici et dans tous les onglets.</p>`}
      ${renderMyQuotes()}
    </section>

    <section class="panel carnet__sec" aria-labelledby="masques-title">
      <h3 id="masques-title">Masqu\xE9s</h3>
      <label class="check"><input type="checkbox" data-recos-shown ${recosShown() ? "checked" : ""}> \u2605 Recos</label>
      ${renderBad()}
    </section>

    <section class="panel" aria-labelledby="backup-title">
      <h3 id="backup-title">Sauvegarde</h3>
      <p class="hint">Ton carnet n'existe que sur ce t\xE9l\xE9phone. La sauvegarde en fait une copie que tu ranges o\xF9 tu veux (iCloud Drive conseill\xE9). Sur iPhone : \xAB Exporter \xBB, puis \xAB Enregistrer dans Fichiers \xBB. Pour restaurer : \xAB Importer \xBB et choisir ce fichier.</p>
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
  function renderBad() {
    const list2 = allPlaces({ withBad: true }).filter((p) => carnet.places[p.id]?.bad === true).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    return `<h4 class="carnet__sub">\u{1F44E} D\xE9conseill\xE9s${list2.length ? ` (${list2.length})` : ""}</h4>
      ${list2.length ? list2.map((p) => `<button class="souvenir" data-open="${esc(p.id)}"><strong>${esc(p.name)}</strong><span class="hint">${esc([p.placeType || p.category, hoodLabel(p)].filter(Boolean).join(" \xB7 "))}</span></button>`).join("") : `<p class="hint">Aucun.</p>`}`;
  }
  function renderSouvenirs() {
    const all = [];
    const undated = [];
    for (const [id, e] of Object.entries(carnet.places)) {
      const p = (e.visits || []).length || e.done ? findPlace(id) : null;
      if (!p) continue;
      if ((e.visits || []).length) for (const v of e.visits) all.push({ ...v, id, name: p.name, zone: hoodLabel(p) });
      else undated.push(p);
    }
    all.sort((a, b) => b.date.localeCompare(a.date));
    const months = /* @__PURE__ */ new Map();
    for (const v of all) {
      const [y, m] = v.date.split("-").map(Number);
      const key = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      if (!months.has(key)) months.set(key, []);
      months.get(key).push(v);
    }
    const n = (/* @__PURE__ */ new Set([...all.map((v) => v.id), ...undated.map((p) => p.id)])).size;
    if (!n) return `<p class="hint">Sur la fiche d'un lieu, touche \xAB J'y suis all\xE9e \xBB : la date et un petit mot s'ajoutent ici, pour garder une trace de ton ann\xE9e \xE0 New York.</p>`;
    return `
      <p class="hint">${n} lieu${n > 1 ? "x" : ""} d\xE9couvert${n > 1 ? "s" : ""}.</p>
      ${[...months].map(([month, list2]) => `
        <h4>${esc(month.charAt(0).toUpperCase() + month.slice(1))}</h4>
        ${list2.map((v) => `<button class="souvenir" data-open="${esc(v.id)}"><strong>${esc(v.name)}</strong>
          <span class="hint">${esc(frenchDate(v.date))} \xB7 ${esc((v.zone || "").replace(" (103 St)", ""))}${v.note ? ` \xB7 ${esc(v.note)}` : ""}</span></button>`).join("")}`).join("")}
      ${undated.length ? `<h4>Sans date</h4>${undated.map((p) => `<button class="souvenir" data-open="${esc(p.id)}"><strong>${esc(p.name)}</strong><span class="hint">${esc(hoodLabel(p) || "")}</span></button>`).join("")}` : ""}`;
  }
  function backupLine() {
    const d = lastBackup();
    return d ? `Derni\xE8re sauvegarde export\xE9e depuis ce t\xE9l\xE9phone : ${esc(d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}.` : "Aucune sauvegarde export\xE9e depuis ce t\xE9l\xE9phone pour l'instant.";
  }
  function renderFavs(kind2) {
    const wish = kind2 === "wish";
    const n = allPlaces().filter((p) => carnet.places[p.id]?.[wish ? "wish" : "fav"] === true).length;
    return `
    <div class="favs favs--${kind2}">
      <h4 class="carnet__sub">${wish ? "Lieux \xE0 tester" : "Lieux ador\xE9s"}${n ? ` (${n})` : ""}</h4>
      ${n ? `<div class="favs__go">
          <button class="btn btn--primary" data-fav-go="map" data-fav-kind="${kind2}">Voir sur la carte</button>
          <button class="btn" data-fav-go="list" data-fav-kind="${kind2}">Voir la liste</button>
        </div>` : `<p class="hint">${wish ? "Touche \xAB \u2661 Envie de tester \xBB sur une fiche : un c\u0153ur bleu appara\xEEt ici et sur toutes les cartes." : "Apr\xE8s \xAB J'y suis all\xE9e \xBB, une note de 4 ou 5 \xE9toiles met le lieu ici, en c\u0153ur rouge. Tu peux aussi toucher \xAB \u2665 Favori \xBB sur une fiche."}</p>`}
    </div>`;
  }
  function bindCarnet(root, rerender2) {
    bindMyQuotes(root, rerender2);
    bindEventWishes(root, rerender2);
    const rs = root.querySelector("[data-recos-shown]");
    if (rs) rs.onchange = () => {
      setRecosShown(rs.checked);
      toast(rs.checked ? "Recos affich\xE9es" : "Recos masqu\xE9es partout");
    };
    root.querySelector('[data-action="export"]').onclick = exportBackup;
    root.querySelector('[data-action="import"]').onchange = (e) => importBackup(e.target.files[0], rerender2);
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
    document.getElementById("meter-text").textContent = detail + (ratio > WARN_RATIO ? " \xB7 Pense \xE0 exporter une sauvegarde et \xE0 all\xE9ger quelques photos." : "");
    return ratio;
  }
  async function checkQuota() {
    const ratio = await updateMeter();
    if (ratio > WARN_RATIO) toast("La m\xE9moire locale se remplit : pense \xE0 exporter une sauvegarde.", 5e3);
  }
  async function exportBackup() {
    askPersistence();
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
  async function importBackup(file, rerender2) {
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
      rerender2();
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
  var card2 = (c) => `
  <a class="yoga-card" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer">
    <span class="yoga-card__top"><span class="yoga-card__style">${esc(c.style)}</span><span class="yoga-card__lang">${esc(c.lang)}</span></span>
    <span class="yoga-card__name">${esc(c.name)}</span>${c.subs ? `
    <span class="yoga-card__subs">${esc(c.subs)} sur YouTube</span>` : ""}
    <span class="yoga-card__desc">${esc(c.desc)}</span>
  </a>`;
  function renderYoga() {
    const y = ref.yoga;
    if (!y) return `<h2 class="section-title">Yoga et sport \xE0 la maison</h2><p class="lede">Contenu indisponible.</p>`;
    const mine2 = myVideos();
    return `
    <h2 class="section-title">Yoga et sport \xE0 la maison</h2>
    ${renderPartbar(y.groups.map((g) => [`yoga-${g.id}`, g.title, g.color]), "Types de s\xE9ances")}
    ${y.groups.map((g) => `
      <section class="yoga-group" id="yoga-${esc(g.id)}" style="--c:${esc(g.color)}" aria-labelledby="yoga-h-${esc(g.id)}">
        <header class="yoga-group__head${g.img ? " yoga-group__head--img" : ""}">
          ${g.img ? `<img class="yoga-group__img" src="${esc(g.img)}" alt=""${g.pos ? ` style="object-position:${esc(g.pos)}"` : ""} loading="lazy" decoding="async" width="960" height="540">` : ""}
          <h3 id="yoga-h-${esc(g.id)}" tabindex="-1">${esc(g.title)}</h3>
          <p>${esc(g.intro)}</p>
        </header>
        <div class="yoga-grid">${g.channels.map(card2).join("")}</div>
      </section>`).join("")}
    <section class="panel">
      <h3>Mes vid\xE9os</h3>
      <ul class="link-list">${mine2.map((l, i) => `
        <li><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.title || l.url)}</a>
          <button class="btn btn--ghost btn--small" data-del-video="${i}" aria-label="Supprimer">\xD7</button></li>`).join("") || `<li class="hint">Les vid\xE9os que tu ajoutes restent sur ce t\xE9l\xE9phone.</li>`}
      </ul>
      <form class="form" data-form="video">
        <label>Lien YouTube <input type="url" name="url" required placeholder="https://"></label>
        <label>Titre (optionnel) <input type="text" name="title"></label>
        <button class="btn btn--primary btn--small" type="submit">Ajouter</button>
      </form>
    </section>`;
  }
  function bindYoga(root, rerender2) {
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
      rerender2();
    };
    root.querySelectorAll("[data-del-video]").forEach((b) => b.onclick = () => {
      const i = Number(b.dataset.delVideo), [gone] = myVideos().splice(i, 1);
      save();
      rerender2();
      undoToast("Vid\xE9o supprim\xE9e", () => {
        myVideos().splice(i, 0, gone);
        save();
        rerender2();
      });
    });
  }

  // js/walks.js
  var state = { aud: "habitue", dur: "all", theme: "all", zone: "all" };
  var AUD = {
    habitue: { label: "Le vrai New York", lede: "Pour soi et les amis qui connaissent d\xE9j\xE0 la ville : rues de quartier, maisons, jardins, peu de touristes." },
    decouverte: { label: "Premi\xE8re fois \xE0 NY", lede: "Incontournables pour une premi\xE8re fois \xE0 New York : les grands monuments et les d\xE9cors de films, avec le bon chemin et les bonnes pauses." }
  };
  var audOf = (w) => w.audience === "decouverte" ? "decouverte" : "habitue";
  var sheet4 = () => document.getElementById("sheet");
  var DUR = [["all", "Toutes"], ["30", "30 min"], ["60", "1 h"], ["120", "2 h"]];
  var durLabel2 = (d) => d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`;
  function list() {
    return ref.walks.filter((w) => audOf(w) === state.aud && (state.dur === "all" || String(w.duration) === state.dur) && (state.theme === "all" || w.theme === state.theme) && (state.zone === "all" || hoodsOf(w, "walk").some(([, b]) => b === state.zone)));
  }
  function chips(key, options3) {
    return options3.map(([v, l]) => `<button class="chip" data-walk-f="${key}" data-value="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`).join("");
  }
  var BROWNSTONES = [
    ["Manhattan", [
      ["Upper West Side", "West 71st, 74th et 76th Street, entre Central Park West et Columbus ; West 76th jusqu'\xE0 Riverside Drive", "w27"],
      ["West Village", "Bank Street et Perry Street entre Greenwich Avenue et Hudson Street ; St. Luke's Place, une rang\xE9e intacte des ann\xE9es 1850", "w12"],
      ["Chelsea", "Cushman Row, West 20th Street entre 9th et 10th Avenue, face au s\xE9minaire", "w33"],
      ["Gramercy", "\xAB Block Beautiful \xBB, East 19th Street entre Irving Place et 3rd Avenue", "w20"],
      ["Upper East Side", "East 69th, 73rd et 78th Street, entre Madison et Lexington : maisons de ville et anciennes remises \xE0 cal\xE8ches", "w30"],
      ["Harlem (de jour)", "Mount Morris Park West et West 122nd Street, entre Lenox et le parc", "w21"]
    ]],
    ["Brooklyn", [
      ["Brooklyn Heights", "Willow Street (entre Pierrepont et Middagh), Pierrepont et Remsen Street entre Hicks et Clinton", "w47"],
      ["Cobble Hill", "Strong Place et Tompkins Place, entre Kane et Degraw Street", "w45"],
      ["Carroll Gardens", "Carroll Street et President Street entre Henry et Smith Street, avec leurs jardins de devant", "w46"],
      ["Park Slope", "Montgomery Place et Carroll Street entre 8th Avenue et Prospect Park West", "w13"],
      ["Park Slope nord", "Polhemus Place et Fiske Place, deux ruelles cach\xE9es", "w70"],
      ["Fort Greene et Clinton Hill", "South Portland Avenue et South Oxford Street entre DeKalb et Lafayette ; Clinton Avenue entre Myrtle et Lafayette, les h\xF4tels particuliers", "w48"],
      ["Prospect Heights", "Park Place et Sterling Place entre Vanderbilt et Underhill Avenue", "w80"],
      ["Bed-Stuy (de jour)", "Hancock Street, MacDonough Street et Decatur Street, entre Tompkins et Stuyvesant Avenue", "w52"],
      ["Prospect Lefferts Gardens", "Midwood Street et Rutland Road entre Bedford et Rogers Avenue", "w50"]
    ]]
  ];
  function brownstonesBox() {
    const ids = new Set(ref.walks.map((w) => w.id));
    return `
      <details class="walk-brown">
        <summary><b>O\xF9 voir les plus beaux brownstones</b> <span>Manhattan et Brooklyn, rue par rue</span></summary>
        ${BROWNSTONES.map(([boro, rows]) => `
        <h3 class="walk-brown__boro">${esc(boro)}</h3>
        <ul class="walk-brown__list">${rows.map(([hood, streets, wid]) => `
          <li>${ids.has(wid) ? `<button class="walk-brown__go" data-walk="${esc(wid)}">` : "<span>"}<b>${esc(hood)}</b> ${esc(streets)}${ids.has(wid) ? " \u203A</button>" : "</span>"}</li>`).join("")}
        </ul>`).join("")}
      </details>`;
  }
  function renderWalks() {
    if (!ref.walks?.length) return "";
    const fam = ref.walks.filter((w) => audOf(w) === state.aud);
    const themes = [...new Set(fam.map((w) => w.theme))].sort((a, b) => a.localeCompare(b, "fr"));
    const items = list();
    return `
    <section class="walks" aria-labelledby="walks-title">
      <h2 class="section-title" id="walks-title">Balades \xE0 th\xE8me</h2>
      <div class="partbar walk-aud" role="group" aria-label="Pour qui ?">${Object.entries(AUD).map(([k, a]) => `<button class="partbar__btn walk-aud__btn" data-walk-f="aud" data-value="${k}" aria-pressed="${state.aud === k}">${esc(a.label)} <b>${ref.walks.filter((w) => audOf(w) === k).length}</b></button>`).join("")}</div>
      ${brownstonesBox()}
      <div class="filter-group"><div class="filter-group__label">Quartier</div><div class="chips">${chips("zone", [["all", "Partout"], ...BOROS.filter((b) => fam.some((w) => hoodsOf(w, "walk").some(([, x]) => x === b))).map((b) => [b, b])])}</div></div>
      <div class="filter-group"><div class="filter-group__label">Dur\xE9e</div><div class="chips">${chips("dur", DUR)}</div></div>
      <div class="filter-group"><div class="filter-group__label">Th\xE8me</div><div class="chips">${chips("theme", [["all", "Tous"], ...themes.map((t) => [t, t])])}</div></div>
      <div class="walk-list">
        ${items.map((w) => `
          <button class="walk-card walk-card--${w.duration}" data-walk="${esc(w.id)}">
            <span class="walk-card__dur">${esc(durLabel2(w.duration))}</span>
            <span class="walk-card__body">
              <span class="kicker">${esc(w.theme)} \xB7 ${esc(w.area)}</span>
              <span class="walk-card__title">${esc(w.title)}</span>
              <span class="walk-card__meta">${w.stops.length} \xE9tapes \xB7 \u2248 ${w.walkMinutes} min de marche${pauseSummary(w)}${w.safety && w.safety.level === "jour" ? " \xB7 s\xFBre de jour mais moins le soir" : ""}</span>
              ${w.desc ? `<span class="walk-card__desc">${esc(w.desc)}</span>` : ""}
            </span>
          </button>`).join("") || `<p class="empty">Aucune balade pour cette combinaison.</p>`}
      </div>
    </section>
    <h2 class="section-title">Grandes balades et plages</h2>`;
  }
  function directionsUrl2(w) {
    const pts = w.stops.map((s) => `${s.lat},${s.lng}`);
    const q2 = new URLSearchParams({ api: "1", origin: pts[0], destination: pts[pts.length - 1], travelmode: "walking" });
    if (pts.length > 2) q2.set("waypoints", pts.slice(1, -1).join("|"));
    return `https://www.google.com/maps/dir/?${q2}`;
  }
  var LABELS = ["caf\xE9", "brunch", "d\xE9jeuner", "go\xFBter", "verre"];
  var GF_TAG = { "100": "100 % sans gluten", options: "options sans gluten" };
  function pauseSummary(w) {
    const m = LABELS.filter((l) => (w.pauses || []).some((p) => (p.labels || []).includes(l)));
    return m.length ? ` \xB7 pauses : ${m.join(", ")}` : "";
  }
  function pauseItem(p) {
    if (p.place && isBad(p.place)) return "";
    const name = p.place ? `<button class="stop__name stop__name--link" data-open="${esc(p.place)}">${esc(p.name)}</button>` : `<span class="stop__name">${esc(p.name)}</span>`;
    const tags = [p.place && isFav(p.place) ? `<span class="pause-tag pause-tag--fav">\u2665 dans mes favoris</span>` : p.place && isWish(p.place) ? `<span class="pause-tag pause-tag--wish">\u2661 dans mes envies</span>` : "", GF_TAG[p.gf] ? `<span class="pause-tag">${esc(GF_TAG[p.gf])}</span>` : ""].join("");
    const line = [p.address, p.rating, p.detour ? `\xE0 ${p.detour} min du trac\xE9` : ""].filter(Boolean).join(" \xB7 ");
    return `
          <li class="stop stop--pause">
            <span class="stop__ico" aria-hidden="true">${pauseIcon(p)}</span>
            <span class="stop__body">
              <span class="pause-labels">${(p.labels || []).map((l) => `<span class="pause-label">${PAUSE_ICON[l]} ${esc(l)}</span>`).join("")}</span>
              <span>${name}${tags}</span>
              ${line ? `<span class="stop__note">${esc(line)}</span>` : ""}
              ${p.note ? `<span class="stop__note">${esc(p.note)}</span>` : ""}
            </span>
          </li>`;
  }
  function openWalk(id, openPlace) {
    const w = ref.walks.find((x) => x.id === id);
    if (!w) return;
    sheet4().innerHTML = `
    <div class="sheet__inner">
      <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
      <span class="kicker">${esc(AUD[audOf(w)].label)} \xB7 ${esc(w.theme)} \xB7 ${esc(durLabel2(w.duration))} \xB7 ${esc(w.area)}</span>
      <h2 id="sheet-title">${esc(w.title)}</h2>
      ${w.desc ? `<p class="sheet__desc">${esc(w.desc)}</p>` : ""}
      <div class="walk-start"><b>D\xE9part</b> ${bullets(w.start)}</div>
      ${w.season ? `<div class="walk-season"><b>Au fil des saisons</b> ${bullets(w.season)}</div>` : ""}
      ${w.safety ? `<p class="walk-safety walk-safety--${esc(w.safety.level)}"><b>${w.safety.level === "jour" ? "De jour" : "Le soir"}</b> ${esc(w.safety.text)}</p>` : ""}
      ${walkZoneNote(w)}
      <div class="minimap walkmap" id="walkmap" role="img" aria-label="Carte du parcours : trac\xE9 conseill\xE9, ${w.stops.length} \xE9tapes num\xE9rot\xE9es et ${(w.pauses || []).length} pauses"></div>
      <p class="walk-key"><span><i></i>trac\xE9 conseill\xE9</span>${w.approach ? `<span><i class="metro"></i>depuis le m\xE9tro ${esc(w.approach.station)}</span>` : ""}<span>\u2615 \u{1F95E} \u{1F37D} \u{1F370} \u{1F377} pauses</span></p>
      <ol class="stops">
        ${(w.pauses || []).filter((p) => !p.after).map(pauseItem).join("")}
        ${w.stops.map((s, i) => `
          <li class="stop">
            <span class="stop__n" aria-hidden="true">${i + 1}</span>
            <span class="stop__body">
              ${s.place ? `<button class="stop__name stop__name--link" data-open="${esc(s.place)}">${esc(s.name)}</button>` : `<span class="stop__name">${esc(s.name)}</span>`}
              <span class="stop__note">${esc(s.note)}</span>
            </span>
          </li>${(w.pauses || []).filter((p) => p.after === i + 1).map(pauseItem).join("")}`).join("")}
      </ol>
      ${goodiesBlock(w)}
      <p class="hint">Marche effective \u2248 ${w.walkMinutes} min ; le reste du temps est pour regarder. Le trac\xE9 suit les rues et contourne les secteurs \xE0 \xE9viter ; Google Maps peut proposer un autre chemin : suis plut\xF4t le trac\xE9 rose.</p>
      <div class="btn-row">
        <button class="btn btn--accent btn--small" data-plan-walk>\u{1F4C5} Je le cale</button>
        <a class="btn btn--primary btn--small" href="${esc(directionsUrl2(w))}" target="_blank" rel="noopener noreferrer">Itin\xE9raire \xE0 pied dans Google Maps</a>
      </div>
    </div>`;
    sheet4().onclick = (e) => {
      if (e.target === sheet4() || e.target.closest("[data-close]")) return sheet4().close();
      if (e.target.closest("[data-plan-walk]")) return openPlan({ id: w.id, name: `Balade : ${w.title}`, address: String(w.start || "").split("\n")[0], details: `${durLabel2(w.duration)} \xB7 ${w.area}` }, { minutes: Math.max(60, w.duration), back: () => openWalk(id, openPlace) });
      const o = e.target.closest("[data-open]");
      if (o) openPlace(o.dataset.open);
    };
    if (!sheet4().open) sheet4().showModal();
    walkMap(document.getElementById("walkmap"), w);
  }
  function goodiesBlock(w) {
    const g = (w.goodies || []).map((x) => ({ ...x, p: ref.places.find((p) => p.id === x.place) })).filter((x) => x.p && !isBad(x.place));
    if (!g.length) return "";
    return `
      <section class="walk-goodies">
        <h3 class="walk-goodies__title">Bons plans en chemin</h3>
        <p class="hint">En plus des pauses : les adresses du guide \xE0 deux pas du trac\xE9.</p>
        <ul class="walk-goodies__list">${g.map((x) => `
          <li><button class="stop__name stop__name--link" data-open="${esc(x.place)}">${esc(x.name)}</button>${isFav(x.place) ? `<span class="pause-tag pause-tag--fav">\u2665 dans mes favoris</span>` : ""}${GF_TAG[x.p.gf] ? `<span class="pause-tag">${esc(GF_TAG[x.p.gf])}</span>` : ""}
            <span class="stop__note">Pr\xE8s de l'\xE9tape ${x.near}, \xE0 ${Math.max(1, Math.round(x.d / 80))} min du trac\xE9${x.p.placeType ? ` \xB7 ${esc(x.p.placeType)}` : ""}${x.p.about ? ` \xB7 ${esc(x.p.about)}` : ""}</span></li>`).join("")}
        </ul>
      </section>`;
  }
  function handleWalkClick(t, rerender2, openPlace) {
    if (t.dataset.walkF) {
      state[t.dataset.walkF] = t.dataset.value;
      if (t.dataset.walkF === "aud") {
        state.theme = "all";
        state.zone = "all";
      }
      rerender2();
      return true;
    }
    if (t.dataset.walk) {
      openWalk(t.dataset.walk, openPlace);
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
  var LEGEND = legendHTML("fr");
  var isInstalled = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
  var nb = (t) => t.replace(/ ([?!:;»])/g, "\xA0$1").replace(/« /g, "\xAB\xA0");
  var q = (summary, body, extra = "") => {
    const [ic, text] = summary.includes("|") ? summary.split("|") : ["", summary];
    return `<details class="help__block${extra}"><summary>${ic ? `<span class="help__ic" aria-hidden="true">${ic}</span>` : ""}${nb(text)}</summary>${nb(body)}</details>`;
  };
  var HELP = `
  <div class="sheet__inner help">
    <button class="sheet__close" data-close aria-label="Fermer">\xD7</button>
    <span class="kicker">Questions fr\xE9quentes</span>
    <h2 id="help-title">Comment faire pour\u2026</h2>

    <details class="help__block help__box" open>
      <summary>\u{1F512} Ne jamais perdre ton carnet</summary>
      <p>Tes envies, favoris, notes et ta boussole n'existent que sur ce t\xE9l\xE9phone. Quatre gestes les prot\xE8gent :</p>
      <ol>
        <li><strong>Installe l'appli</strong> sur l'\xE9cran d'accueil et ouvre-la toujours depuis son ic\xF4ne : Safari efface un site non install\xE9 apr\xE8s 7 jours sans visite.
          <span data-help="installed" hidden><strong>\u2713 C'est fait sur ce t\xE9l\xE9phone.</strong></span><span data-help="not-installed">Dans Safari : bouton Partager (carr\xE9 avec une fl\xE8che) \u203A \xAB Sur l'\xE9cran d'accueil \xBB.</span></li>
        <li><strong>Sauvegarde chaque semaine</strong> : Mon Carnet \u203A \xAB Exporter ma sauvegarde \xBB, puis \xAB Enregistrer dans Fichiers \xBB \u203A iCloud Drive. Garde ce fichier. Au bout de 7 jours, l'accueil te le rappelle.
          <span class="help__last" data-help="last-backup"></span>
          <span class="btn-row"><button class="btn btn--primary btn--small" data-help="export">Sauvegarder maintenant</button></span></li>
        <li><strong>Ne supprime pas l'ic\xF4ne</strong> et n'efface pas \xAB l'historique et les donn\xE9es de sites \xBB dans les r\xE9glages de Safari : le carnet partirait avec.</li>
        <li><strong>Nouveau t\xE9l\xE9phone</strong> : installe l'appli, puis Mon Carnet \u203A \xAB Importer une sauvegarde \xBB et choisis le dernier fichier dans iCloud Drive. Tout revient comme au jour de la sauvegarde. M\xEAme geste si tu as commenc\xE9 dans Safari avant d'installer : la page Safari et l'appli ont chacune leur carnet.</li>
      </ol>
      <p class="hint" data-help="persisted" hidden>\u2713 Ce t\xE9l\xE9phone a accept\xE9 de garder le carnet \xE0 l'abri du m\xE9nage automatique.</p>
    </details>

    <details class="help__block help__box help__box--bous" open>
      <summary>\u{1F9ED} Chaque jour, un passage par Ma boussole</summary>
      <p>Le matin, le midi et le soir, ouvre \xAB Ma boussole \xBB (barre du bas) et touche ta m\xE9t\xE9o int\xE9rieure, puis tes heures : quelques secondes suffisent. Ce qui compte, c'est d'y passer chaque jour, pas de tout remplir. Un oubli ? Touche le jour, tu le compl\xE8tes apr\xE8s coup.</p>
      <div class="btn-row"><button class="btn btn--primary btn--small" data-help="boussole">Ouvrir Ma boussole</button></div>
    </details>

    <h3 class="help__group">Chercher</h3>
    ${q(
    "\u26A1|Filtrer vite : recos, envies, favoris, d\xE9j\xE0 test\xE9 ou pas ?",
    `<p>Tout en haut de Chercher et de chaque rubrique, une rang\xE9e de raccourcis : \u2605 Recos, \u2665 Favoris, \u2661 Mes envies, \u2713 J'y suis all\xE9e, Jamais test\xE9, \u{1F4CD} Pr\xE8s de chez moi, \u23F1 Maintenant. Tu peux en allumer plusieurs : Recos, Envies et Favoris s'additionnent ; Pr\xE8s de chez moi et Maintenant resserrent la liste.</p><ul><li><strong>\u2605 Reco</strong> : une adresse ou une exp\xE9rience vraiment conseill\xE9e.</li><li><strong>\u2661 C\u0153ur bleu = envie</strong> : un lieu que tu veux tester (\xAB \u2661 Envie de tester \xBB sur la fiche).</li><li><strong>\u2665 C\u0153ur rouge = favori</strong> : un lieu que tu as ador\xE9 (\xAB \u2665 Favori \xBB sur la fiche).</li><li><strong>\u2713 J'y suis all\xE9e</strong> : sur la fiche, la date, une note de 1 \xE0 5 \xE9toiles et un petit mot, gard\xE9s dans Mon Carnet \u203A \xAB Ce que j'ai v\xE9cu \xBB. 4 ou 5 \xE9toiles : le lieu devient un favori \u2665 ; 1 \xE0 3 : il quitte tes envies.</li></ul>`
  )}
    ${q(
    "\u{1F33F}|Manger dehors, ou rester \xE0 l'abri ?",
    `<p>Sous \xAB Pratique \xBB, \xAB \u{1F33F} Dehors \xBB garde les parcs, les balades et les restos, caf\xE9s et bars \xE0 terrasse, jardin ou rooftop v\xE9rifi\xE9s (badge \u2600 Terrasse, \u{1F33F} Jardin ou \u{1F3D9} Rooftop). \xAB \u2614 \xC0 l'abri \xBB garde ce qui se fait au sec et au chaud. En hiver, beaucoup de terrasses ferment : v\xE9rifie avant d'y aller.</p>`
  )}
    ${q(
    "\u{1F552}|\xAB Ouvert \xE0 ce moment-l\xE0 \xBB ou \xAB Sans doute ouvert \xBB ?",
    `<ul><li><strong>Ouvert \xE0 ce moment-l\xE0</strong> : horaires relev\xE9s sur Google Maps.</li><li><strong>Sans doute ouvert</strong> : horaires d\xE9duits de la fiche, \xE0 v\xE9rifier avant d'y aller.</li></ul>`
  )}

    <h3 class="help__group">Cartes et fiches</h3>
    ${q("\u26A0|Que veulent dire le rouge, le \xAB ! \xBB et le jaune sur les cartes ?", `
      <svg class="help__mapdemo" viewBox="0 0 300 120" role="img" aria-label="Exemple : \xE0 gauche une zone hachur\xE9e de rouge qui suit deux rues, \xE0 \xE9viter le soir ; \xE0 droite une place en jaune, tr\xE8s fr\xE9quent\xE9e, et un pin avec un badge violet.">
        <defs><pattern id="help-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="#B42318" fill-opacity=".10"/><rect width="3" height="8" fill="#B42318" fill-opacity=".55"/></pattern></defs>
        <rect width="300" height="120" rx="10" fill="#F4EFE6"/>
        <path d="M0 40 H300 M0 80 H300 M50 0 V120 M150 0 V120 M240 0 V120" stroke="#fff" stroke-width="9"/>
        <path d="M14 30 H86 Q98 30 98 42 V58 H120 Q130 58 130 68 V92 Q130 100 120 100 H96 Q86 100 86 90 V54 H22 Q12 54 12 44 V38 Q12 30 14 30 Z" fill="url(#help-hatch)" stroke="#B42318" stroke-width="2"/>
        <rect x="172" y="22" width="92" height="38" rx="8" fill="#F5C518" fill-opacity=".45" stroke="#9A6B00" stroke-width="2" stroke-dasharray="5 4"/>
        <g transform="translate(228 58)"><path d="M0 0 a11 11 0 0 1 11 11 c0 8 -11 22 -11 22 s-11 -14 -11 -22 a11 11 0 0 1 11 -11z" fill="#B3135F" stroke="#1B1B1B" stroke-width="2"/>
          <circle cx="12" cy="-2" r="9" fill="#6D28D9" stroke="#fff" stroke-width="2"/><rect x="7.5" y="0" width="2.4" height="4" rx=".6" fill="#fff"/><rect x="10.8" y="-3" width="2.4" height="7" rx=".6" fill="#fff"/><rect x="14.1" y="-6" width="2.4" height="10" rx=".6" fill="#fff"/></g>
        <text x="70" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#B42318">\xC0 \xE9viter le soir</text>
        <text x="218" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#7A5500">Zone tr\xE8s fr\xE9quent\xE9e</text>
      </svg>
      <ul>
        <li><strong>Hachures rouges</strong> : \xE0 \xE9viter le soir et la nuit. De jour, on y passe normalement.</li>
        <li><strong>Rond rouge \xAB ! \xBB</strong> : \xE0 \xE9viter \xE0 toute heure, m\xEAme de jour (fusillades en pleine journ\xE9e, donn\xE9es NYPD). Aucun lieu de l'appli n'y est.</li>
        <li><strong>Jaune</strong> : rue ou place tr\xE8s fr\xE9quent\xE9e, sans danger.</li>
        <li><strong>Badge violet sur un pin</strong> : lieu tr\xE8s fr\xE9quent\xE9 ; la fiche donne les heures creuses.</li>
        <li><strong>\xAB \u26A0 Chemin \xE0 lire \xBB</strong> (sur la liste) : une zone \xE0 \xE9viter est proche du chemin. Sur la fiche, l'encadr\xE9 rouge \xAB \u26A0 Attention, zone \xE0 \xE9viter : comment y aller \xBB dit par quelle station arriver, quelles rues \xE9viter et quand prendre un taxi.</li>
      </ul>
      <p>La m\xEAme l\xE9gende est sous chaque carte :</p>
      <div class="map-legend">${LEGEND}</div>
      <p class="hint">Touche une zone pour savoir pourquoi. \xAB \u2922 Agrandir \xBB met la carte en plein \xE9cran, la l\xE9gende reste en bas.</p>`)}
    ${q(
    "\u{1F6B6}\u200D\u2640\uFE0F|Quelle balade choisir ?",
    `<p>En haut de la rubrique Balades : <strong>Le vrai New York</strong> (rues de quartier, maisons, jardins, peu de touristes) ou <strong>Premi\xE8re fois \xE0 NY</strong> (les grands monuments, pour des amis qui d\xE9couvrent la ville).</p>`
  )}
    ${q(
    "\u{1F648}|Masquer ou d\xE9sactiver quelque chose ?",
    `<ul><li><strong>Un lieu qui t'a d\xE9\xE7ue</strong> : \xAB \u{1F44E} D\xE9conseiller \xBB en bas de sa fiche, il dispara\xEEt de partout.</li><li><strong>Une reco</strong> : le \u2715 du badge \xAB \u2605 Reco \xBB sur la fiche.</li><li><strong>Toutes les recos</strong> : Mon Carnet \u203A \xAB Masqu\xE9s \xBB, d\xE9coche \xAB \u2605 Recos \xBB.</li><li><strong>Une citation, une chanson ou une affiche du Boost</strong> : \xAB Retirer du tirage \xBB, sous elle.</li><li><strong>Les paroles d'une chanson</strong> : \xAB Masquer les paroles \xBB.</li><li><strong>Le rappel de l'accueil</strong> : \xAB Plus tard \xBB ou \xAB Compris \xBB.</li><li><strong>Un filtre</strong> : touche-le \xE0 nouveau (marqu\xE9 \xD7), ou \xAB Tout effacer \xBB.</li></ul><p>Tout se remet : un lieu d\xE9conseill\xE9 depuis Mon Carnet \u203A \xAB Masqu\xE9s \xBB (\xAB Annuler \xBB), une reco avec \xAB \u2606 Reco \xBB sur sa fiche, un Boost retir\xE9 depuis Mon Carnet \u203A \xAB Mes citations \xBB \u203A \xAB Retir\xE9es du tirage \xBB.</p><p><strong>Supprim\xE9 par erreur ?</strong> Apr\xE8s chaque suppression (passage, \xAB J'y suis all\xE9e \xBB, photo, adresse, objectif, citation, vid\xE9o, valise, infos corrig\xE9es), un bandeau \xAB Annuler \xBB reste 6 secondes.</p>`
  )}
    ${q(
    "\u270F\uFE0F|Corriger une info fausse, ou ajouter une adresse ?",
    `<ul><li>Corriger : \xAB Corriger une info \xBB, en bas de la fiche (\xAB Revenir aux infos d'origine \xBB annule).</li><li>Ajouter : Mon Carnet \u203A \xAB + Ajouter une adresse \xBB.</li></ul>`
  )}
    ${q(
    "\u{1F46F}|Pr\xE9parer la venue d'amis ?",
    `<ul><li>Accueil \u203A \xAB J'ai de la visite \xBB \u203A \xAB Guide des visiteurs \xBB : coche ce qui leur pla\xEEt, la dur\xE9e s'additionne en bas.</li><li>Un autre lieu : sur sa fiche, \xAB \u2606 Ajouter au guide des visiteurs \xBB.</li><li>\xAB Voir le guide \xBB regroupe tes choix par borough, avec ce qu'il faut r\xE9server.</li><li>\xAB Partager \xBB leur envoie un lien qui ouvre le guide, cases d\xE9j\xE0 coch\xE9es, sans rien installer.</li></ul>`
  )}
    ${q(
    "\u{1F1EC}\u{1F1E7}|Comment marchent les cartes d'anglais ?",
    `<p>Touche la carte pour la retourner, puis choisis \xAB Facile \xBB (elle reviendra dans quelques jours) ou \xAB Difficile \xBB (elle revient demain).</p>`
  )}

    <h3 class="help__group">Mon carnet, Ma boussole et l'appli</h3>
    ${q(
    "\u2726|Qu'est-ce que le Boost du jour ?",
    `<p>L'encadr\xE9 de l'accueil : chaque toucher de \xAB \u2726 Tirer au sort \xBB donne, \xE0 tour de r\xF4le, une chanson (avec ses paroles), une citation ou une affiche dr\xF4le, jamais deux du m\xEAme genre de suite. Une qui ne te pla\xEEt pas ? \xAB Retirer du tirage \xBB. Tes propres citations s'ajoutent dans Mon Carnet \u203A \xAB Mes citations \xBB.</p>`
  )}
    ${q(
    "\u{1F324}\uFE0F|Ce qui ne se voit pas dans Ma boussole ?",
    `<ul><li>Un moment (Ce matin, Ce midi, Ce soir) se replie tout seul quand tout y est not\xE9 ; touche son titre pour le rouvrir.</li><li>Les heures reprennent celles de la veille : touche l'heure pour la garder telle quelle, \u2212 et + changent de 15 minutes.</li><li>Un oubli ? Touche le jour dans \xAB \u{1F4C8} Mes heures \xBB ou \xAB \u{1F5D3}\uFE0F Mon mois \xBB pour le compl\xE9ter apr\xE8s coup.</li></ul>`
  )}
    ${q("\u{1F504}|Avoir la derni\xE8re version ?", `
      <p>Rien \xE0 faire : quand \xAB Nouvelle version pr\xEAte \xBB appara\xEEt, touche \xAB Afficher \xBB. Le carnet n'est jamais touch\xE9.</p>
      <p class="hint">Version install\xE9e : <span data-help="version">\u2026</span></p>
      <div class="btn-row"><button class="btn btn--ghost btn--small" data-help="check">V\xE9rifier maintenant</button></div>`)}
    ${q(
    "\u{1F512}|Mes donn\xE9es partent-elles quelque part ?",
    `<p>Non. Pas de compte, pas de publicit\xE9, aucune mesure d'audience. Le carnet et la position restent sur le t\xE9l\xE9phone. \xAB Pr\xE8s de chez moi \xBB compte depuis deux stations de m\xE9tro ; si tu choisis \xAB compter d'ici \xBB, le point est arrondi \xE0 100 m environ, absent des sauvegardes et effa\xE7able d'un geste. Seul le fond des cartes vient d'un autre site (Esri ou OpenStreetMap), qui voit donc la partie de la carte affich\xE9e, m\xEAme apr\xE8s \xAB Me situer \xBB, et les paroles de Genius : ils re\xE7oivent la demande d'image ou de page, jamais ton carnet.</p>`
  )}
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
      if (action === "boussole") {
        dialog2.close();
        location.hash = "r-boussole";
      }
    });
    return dialog2;
  }
  function showLastBackup() {
    const el = dialog2?.querySelector('[data-help="last-backup"]');
    if (!el) return;
    const d = lastBackup();
    el.textContent = d ? `Derni\xE8re sauvegarde : ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.` : "Aucune sauvegarde pour l'instant.";
  }
  function openHelp() {
    const d = ensureDialog();
    d.querySelector('[data-help="installed"]').hidden = !isInstalled();
    d.querySelector('[data-help="not-installed"]').hidden = isInstalled();
    showLastBackup();
    const kept = d.querySelector('[data-help="persisted"]');
    try {
      navigator.storage?.persisted?.().then((p) => {
        kept.hidden = !p;
      }, () => {
      });
    } catch {
    }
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
    b.setAttribute("aria-label", "Questions fr\xE9quentes");
    b.title = "Questions fr\xE9quentes";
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
        if (!document.querySelector(".update-banner")) toast("Tu as la derni\xE8re version.");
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
    const openedAt = Date.now();
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      if (Date.now() - openedAt < 15e3 || document.visibilityState === "hidden") location.reload();
      else showUpdateBanner();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck > 60 * 1e3) checkForUpdate();
    });
  }

  // js/hints.js
  var ROWS = ".row, .chips, .strip, .rubstrip__row, .extra__row";
  function fade(el) {
    if (el.classList.contains("chips--wrap")) return;
    const more = el.scrollWidth - el.clientWidth - el.scrollLeft > 6;
    el.classList.toggle("has-more", more);
  }
  var pending = false;
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      document.querySelectorAll(ROWS).forEach(fade);
    });
  }
  function setupRowFades() {
    document.addEventListener("scroll", (e) => {
      if (e.target.matches?.(ROWS)) fade(e.target);
    }, { capture: true, passive: true });
    window.addEventListener("resize", refresh);
    if ("MutationObserver" in window) new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
    refresh();
  }
  var SNOOZE_KEY = "iloveny.tipSnooze";
  var WEEK2 = 7 * 24 * 3600 * 1e3;
  var snoozed = (kind2) => {
    try {
      const v = JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}")[kind2];
      return v && Date.now() < v;
    } catch {
      return false;
    }
  };
  function snooze(kind2, days) {
    try {
      const all = JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}");
      all[kind2] = Date.now() + days * 24 * 3600 * 1e3;
      localStorage.setItem(SNOOZE_KEY, JSON.stringify(all));
    } catch {
    }
  }
  var isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  function whichTip() {
    const last = lastBackup();
    const hasData = Boolean(carnet.updatedAt);
    if (hasData && (!last || Date.now() - last.getTime() > WEEK2) && !snoozed("backup")) return "backup";
    if (isIOS() && !isInstalled() && !snoozed("install")) return "install";
    return null;
  }
  function renderTip() {
    const kind2 = whichTip();
    if (kind2 === "backup") {
      const last = lastBackup();
      return `<aside class="tip" data-tip="backup" role="note">
      <p><strong>Pense \xE0 sauvegarder ton carnet.</strong> ${last ? "Derni\xE8re sauvegarde il y a plus d'une semaine." : "Il n'existe que sur ce t\xE9l\xE9phone."}</p>
      <div class="tip__actions"><button class="btn btn--primary btn--small" data-tip-go>Sauvegarder</button><button class="linkish" data-tip-later>Plus tard</button></div>
    </aside>`;
    }
    if (kind2 === "install") {
      return `<aside class="tip" data-tip="install" role="note">
      <p><strong>Hors ligne, m\xEAme dans le m\xE9tro.</strong> Ajoute l'appli \xE0 l'\xE9cran d'accueil : bouton Partager \u203A \xAB Sur l'\xE9cran d'accueil \xBB.</p>
      <div class="tip__actions"><button class="linkish" data-tip-later>Compris</button></div>
    </aside>`;
    }
    return "";
  }
  function bindTip(root) {
    const tip = root.querySelector(".tip");
    if (!tip) return;
    const kind2 = tip.dataset.tip;
    tip.addEventListener("click", async (e) => {
      if (e.target.closest("[data-tip-go]")) {
        await exportBackup();
        tip.remove();
      } else if (e.target.closest("[data-tip-later]")) {
        snooze(kind2, kind2 === "backup" ? 7 : 3650);
        tip.remove();
      }
    });
  }

  // js/news.js
  var KEY3 = "iloveny.seen.v1";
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
      localStorage.setItem(KEY3, JSON.stringify(snapshot()));
    } catch {
    }
  }
  function compute() {
    let seen = null;
    try {
      seen = JSON.parse(localStorage.getItem(KEY3));
    } catch {
      seen = null;
    }
    if (!seen || !Array.isArray(seen.p) || typeof seen.e !== "object") {
      save2();
      return [];
    }
    const today4 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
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
      const added = (e.dates || []).filter((d) => !known.has(d.start) && (d.end || d.start) >= today4);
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
  var pad3 = (n) => String(n).padStart(2, "0");
  var dayStr = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${pad3(d.getMonth() + 1)}-${pad3(d.getDate())}`;
  var addDays2 = (n) => {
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
      <p class="hint">Retrouve l'expression.</p>`;
    }
    return `
    <p class="en-card__expr">${esc(c.expr)}</p>
    <ul class="en-card__ex">${ex.map((s) => `<li>${sentence(s, "front")}</li>`).join("")}</ul>
    ${!compact && c.type === "col" ? `<p class="hint">Compl\xE8te, puis retourne la carte.</p>` : ""}`;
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
          <p class="flip__cue flip__cue--front"><span aria-hidden="true">\u21BB</span> Retourner</p>
        </div>
        <div class="flip__face flip__face--back" aria-hidden="true">
          <p class="kicker">Verso \xB7 ${esc(c.expr)}</p>
          ${back(c, reversed, compact)}
          <p class="flip__cue">\u21BA Retourner</p>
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
    st().c[id] = easy ? [Math.min(5, box + 1), addDays2(INTERVALS[Math.min(5, box + 1)])] : [1, addDays2(1)];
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
    const today4 = dayStr();
    if (!Array.isArray(e.nd) || e.nd[0] !== today4) e.nd = [today4, 0, NEW_PER_DAY];
    return e.nd;
  }
  function homeQueue() {
    const today4 = dayStr();
    const list2 = cards();
    const due = list2.filter((c) => {
      const s = stateOf(c.id);
      return s && s[1] <= today4;
    }).sort((a, b) => stateOf(a.id)[1].localeCompare(stateOf(b.id)[1]) || a.id.localeCompare(b.id));
    const nd = todayNew(st());
    const fresh = list2.map((c, i) => [c, i * 97 % list2.length]).sort((a, b) => a[1] - b[1]).map((x) => x[0]).filter((c) => !stateOf(c.id)).slice(0, Math.max(0, nd[2] - nd[1]));
    const q2 = [...due, ...fresh];
    const sk = home.skipped.filter((id) => q2.some((c) => c.id === id));
    return [...q2.filter((c) => !sk.includes(c.id)), ...sk.map((id) => q2.find((c) => c.id === id))];
  }
  function renderDayCard() {
    if (!cards().length) return "";
    const q2 = homeQueue();
    const c = q2[0];
    let body;
    if (c) {
      const box = stateOf(c.id)?.[0] || 0;
      const reversed = st().rev && c.type !== "col" && box >= 3;
      body = `
      ${flipCard(c, reversed, `${q2.length > 1 ? `${q2.length} cartes aujourd'hui` : "Derni\xE8re carte du jour"} \xB7 ${esc(c.level)}${box ? ` \xB7 bo\xEEte ${box}/5` : " \xB7 nouvelle"}`, true)}
      <div class="flip-actions">
        <button class="btn btn--ghost" data-enh="hard" data-id="${esc(c.id)}">Difficile</button>
        <button class="btn btn--primary" data-enh="easy" data-id="${esc(c.id)}">Facile</button>
      </div>
      <p class="hint flip-hint">Difficile : elle revient demain. Facile : dans quelques jours.</p>
      <p class="en-day__links">${q2.length > 1 ? `<button class="linkish" data-enh="skip" data-id="${esc(c.id)}">Passer</button> \xB7 ` : ""}<a href="#r-anglais">Toutes les cartes \u2192</a></p>`;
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
    const today4 = dayStr();
    const pool2 = cards().filter(matches2);
    const due = pool2.filter((c) => {
      const s = stateOf(c.id);
      return s && s[1] <= today4;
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
        <p class="hint flip-hint">Difficile : elle revient demain. Facile : dans quelques jours.</p>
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
      ${n ? `<button class="btn btn--primary" data-en="start">R\xE9viser ${n} carte${n > 1 ? "s" : ""}</button>` : `<p class="hint">${next ? `Prochaines cartes le ${(/* @__PURE__ */ new Date(next + "T12:00")).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.` : "Change les filtres pour voir d'autres cartes."}</p>`}
    </div>
    <label class="en-rev"><input type="checkbox" data-en="rev" ${st().rev ? "checked" : ""}> Sens inverse \xE0 partir de la bo\xEEte 3 : voir l'explication, retrouver l'expression</label>`;
  }
  var norm4 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var searchCards = (q2) => {
    const w = norm4(q2).split(/\s+/).filter(Boolean).map((x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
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
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function bindEnglish(root, rerender2) {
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
        return rerender2();
      }
      const s = ui.session;
      switch (t.dataset.en) {
        case "view-review":
          ui.view = "review";
          return rerender2();
        case "view-browse":
          ui.view = "browse";
          return rerender2();
        case "start": {
          const { due, fresh } = dueCards();
          ui.session = { queue: [...shuffle(due.map((c) => c.id)), ...shuffle(fresh.map((c) => c.id)).slice(0, NEW_PER_SESSION)], i: 0, retried: /* @__PURE__ */ new Set() };
          return rerender2();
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
          rerender2();
          root.querySelector(".en-review, .en-start")?.scrollIntoView({ block: "nearest" });
          return;
        }
        case "stop":
          s.i = s.queue.length;
          return rerender2();
      }
    };
  }

  // js/visite.js
  var walk2 = (id) => (ref.walks || []).find((w) => w.id === id);
  var event = (id) => (ref.events || []).find((e) => e.id === id);
  var durLabel3 = (d) => d >= 120 ? `${d / 60} h` : d === 60 ? "1 h" : `${d} min`;
  var BK = ["Brooklyn", "Dumbo", "Williamsburg", "Coney Island", "Ditmas", "Park Slope", "Bushwick", "Greenpoint"];
  var boroughOf = (w) => BK.some((b) => (w.area || "").includes(b)) ? "Brooklyn" : /Roosevelt|Governors|Staten/.test(w.area || "") ? "\xCEles" : /Bronx/.test(w.area || "") ? "Bronx" : /Queens|Astoria|Flushing/.test(w.area || "") ? "Queens" : "Manhattan";
  var walkPick = (id) => {
    const w = walk2(id);
    return w ? `<button class="pick" data-walk-open="${esc(w.id)}" data-vf-kind="balade" data-vf-borough="${esc(boroughOf(w))}" data-vf-dur="${w.duration > 60 ? "long" : "court"}"><span class="pick__name">${esc(w.title)}</span><span class="pick__meta"><span class="vtype vtype--balade">Balade</span> ${esc(durLabel3(w.duration))} \xB7 ${esc(w.area)}${w.theme ? ` \xB7 ${esc(w.theme)}` : ""}</span></button>` : "";
  };
  var placePick = (id) => {
    const p = findPlace(id);
    return p && !isBad(p.id) ? `<button class="pick" data-open="${esc(p.id)}"><span class="pick__name">${esc(p.name)}</span><span class="pick__meta"><span class="vtype">${esc(p.placeType || p.category)}</span>${p.crowd ? " heures creuses indiqu\xE9es" : ""}</span></button>` : "";
  };
  var eventPick = (id) => {
    const e = event(id);
    return e ? `<button class="pick" data-event="${esc(e.id)}"><span class="pick__name">${esc(e.name)}</span><span class="pick__meta"><span class="vtype vtype--event">\xC9v\xE9nement</span> ${esc(e.kind)}</span></button>` : "";
  };
  var picks = (it) => [...(it.walks || []).map(walkPick), ...(it.places || []).map(placePick), ...(it.events || []).map(eventPick)].join("");
  var DUR2 = {
    // minutes de visite (sans le trajet)
    r011: 30,
    r021: 45,
    r043: 60,
    r046: 90,
    r050: 120,
    r051: 180,
    r075: 240,
    r076: 60,
    r079: 240,
    r098: 300,
    r304: 60,
    r306: 60,
    r307: 60,
    r308: 60,
    r310: 150,
    r311: 60,
    r314: 45,
    r315: 120,
    r337: 45,
    r340: 60,
    r342: 45,
    r344: 75,
    r426: 210,
    r638: 75,
    r472: 120,
    r473: 150,
    r474: 180,
    r475: 90,
    r486: 60,
    r497: 60,
    r581: 120,
    r701: 240,
    r702: 120,
    r703: 75,
    r704: 20,
    r705: 40,
    r706: 60,
    r708: 45,
    r710: 30,
    r711: 45,
    r712: 75,
    r713: 45,
    r714: 60,
    r715: 45,
    r716: 30,
    r717: 75,
    r718: 15,
    r719: 60,
    r721: 90,
    r722: 75,
    r723: 90,
    r724: 40,
    r725: 20,
    r726: 60,
    r727: 30,
    r728: 45,
    r729: 60,
    r730: 45,
    r731: 75,
    r732: 120,
    r733: 150,
    r734: 60,
    r735: 120,
    r736: 30,
    r737: 90,
    r738: 120,
    r739: 240,
    r740: 45
  };
  var SKIP2 = /* @__PURE__ */ new Set(["r301", "r065", "r426", "r736", "r497"]);
  var isMusical = (p) => p.placeType === "Com\xE9die musicale";
  var PTYPE = (p) => {
    const c = p.category, t = p.placeType || "";
    if (c === "Mus\xE9es & Art") return "Culture";
    if (/Théâtre|Danse/.test(c)) return "Spectacles";
    if (/Restaurants|Courses/.test(c) || /Marché/.test(t)) return "Food";
    if (t === "Point de vue") return "Vues";
    if (/Parc|Plage|Pique|Central Park|Balade/.test(t) || c === "Balades & Plages") return "Nature";
    if (t === "Quartier & rue") return "Fl\xE2nerie";
    if (/Monument|Lieu de culte|Université/.test(t)) return "Architecture";
    return "Culture";
  };
  var WTYPE = {
    Fl\u00E2nerie: "Fl\xE2nerie",
    Architecture: "Architecture",
    Nature: "Nature",
    Plage: "Nature",
    Films: "Culture",
    Art: "Culture",
    Culture: "Culture",
    Universit\u00E9s: "Culture",
    Histoire: "Histoire",
    Femmes: "Histoire",
    Cuisine: "Food",
    Spectacles: "Spectacles",
    "NYC insolite": "Insolite",
    Saisons: "Fl\xE2nerie"
  };
  var PKIND = (p) => p.category === "Monuments & Visites" ? "monument" : p.category === "Mus\xE9es & Art" ? "musee" : "activite";
  var KIND_L = { monument: "Monument", musee: "Mus\xE9e", activite: "Activit\xE9", quartier: "Quartier", balade: "Balade" };
  var NEEDS_BOOK = (b) => b && !/^(accès libre|entrée libre|pas de réservation|sans réservation|gratuit)/i.test(b.trim());
  var VG_ITEMS = null;
  function vgItems() {
    if (VG_ITEMS) return VG_ITEMS;
    const out = [];
    for (const p of ref.places) {
      if (!(p.tags || []).includes("Incontournable") || SKIP2.has(p.id) || isMusical(p) || (p.tags || []).includes("Pour les amis")) continue;
      const pin = (p.pins || [])[0];
      out.push({
        id: `p.${p.id}`,
        tab: "inc",
        kind: PKIND(p),
        type: PTYPE(p),
        dur: DUR2[p.id] || (p.category === "Mus\xE9es & Art" ? 150 : 60),
        name: p.name,
        hoods: hoodsOf(p),
        pin,
        book: NEEDS_BOOK(p.booking) ? p.booking : "",
        open: `data-open="${esc(p.id)}"`
      });
    }
    const tkts = findPlace("r065"), ts = findPlace("r708");
    out.push({
      id: "g.musical",
      tab: "inc",
      kind: "activite",
      type: "Spectacles",
      dur: 165,
      name: "Voir une com\xE9die musicale \xE0 Broadway",
      hoods: ts ? hoodsOf(ts) : [],
      pin: ts?.pins?.[0],
      book: "Billets sur le site officiel du th\xE9\xE2tre (jamais chez les revendeurs dans la rue). Moins cher : les guichets TKTS le jour m\xEAme, ou les loteries num\xE9riques des spectacles.",
      open: tkts ? `data-open="${esc(tkts.id)}"` : ""
    });
    out.push({
      id: "g.match",
      tab: "inc",
      kind: "activite",
      type: "Spectacles",
      dur: 180,
      name: "Voir un match (baseball au printemps et en \xE9t\xE9, basket et hockey en hiver)",
      hoods: [],
      borough: "Selon le match",
      book: "Billets sur le site officiel de l'\xE9quipe ou de la ligue (MLB, NBA, NHL), quelques jours avant.",
      href: "#r-sport"
    });
    for (const q2 of ref.visite?.quartiers || []) {
      const hs = /* @__PURE__ */ new Map();
      for (const w of q2.walks || []) {
        const x = walk2(w);
        if (x) hoodsOf(x, "walk").forEach((h) => hs.set(h[0], h));
      }
      for (const id of q2.places || []) {
        const x = findPlace(id);
        if (x) hoodsOf(x).forEach((h) => hs.set(h[0], h));
      }
      const w0 = walk2((q2.walks || [])[0]);
      const p0 = findPlace((q2.places || [])[0]);
      const pin = w0?.stops?.[0] || p0?.pins?.[0];
      out.push({
        id: `q.${q2.id}`,
        tab: "inc",
        kind: "quartier",
        type: "Fl\xE2nerie",
        dur: 120,
        name: q2.name,
        hoods: [...hs.values()].filter(([h]) => h),
        borough: q2.borough,
        pin,
        q: q2
      });
    }
    for (const w of ref.walks || []) {
      const pin = (w.stops || [])[0];
      out.push({
        id: `w.${w.id}`,
        tab: w.audience === "decouverte" ? "inc" : "calme",
        kind: "balade",
        type: WTYPE[w.theme] || "Fl\xE2nerie",
        dur: Number(w.duration) || 60,
        name: w.title,
        hoods: hoodsOf(w, "walk"),
        pin,
        day: w.safety?.level === "jour",
        open: `data-walk-open="${esc(w.id)}"`
      });
    }
    for (const it of out) if (!it.borough) it.borough = (it.hoods[0] || [])[1] || "Manhattan";
    VG_ITEMS = out;
    return out;
  }
  var vgById = () => Object.fromEntries(vgItems().map((x) => [x.id, x]));
  var VG = { tab: "inc", kind: "all", type: "all", hood: "all", dur: "all", night: false, view: "pick", reco: false, fav: false, status: "all" };
  (() => {
    const u = new URL(location.href);
    const g = u.searchParams.get("g");
    if (g === null) return;
    replaceSel(g.split(",").filter(Boolean));
    VG.view = "guide";
    u.searchParams.delete("g");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  })();
  var hm = (m) => {
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h} h${r ? ` ${String(r).padStart(2, "0")}` : ""}` : `${r} min`;
  };
  function extraItem(id) {
    const p = id.startsWith("p.") && findPlace(id.slice(2));
    if (!p) return null;
    const hoods = hoodsOf(p);
    return {
      id,
      tab: "inc",
      kind: PKIND(p),
      type: PTYPE(p),
      dur: DUR2[p.id] || 60,
      name: p.name,
      hoods,
      pin: (p.pins || [])[0],
      book: NEEDS_BOOK(p.booking) ? p.booking : "",
      open: `data-open="${esc(p.id)}"`,
      borough: (hoods[0] || [])[1] || "Manhattan",
      extra: true
    };
  }
  var vgChosen = () => {
    migrateFriends();
    const by = vgById();
    return [...SEL].map((id) => by[id] || extraItem(id)).filter(Boolean);
  };
  function vgMatch(it) {
    if (it.tab !== VG.tab) return false;
    const pid = it.id.startsWith("p.") ? it.id.slice(2) : null;
    if (pid && isBad(pid)) return false;
    const reco = VG.reco && recosShown();
    if ((reco || VG.fav || VG.status !== "all") && !pid) return false;
    if ((reco || VG.fav) && !(reco && isReco({ id: pid }) || VG.fav && isFav(pid))) return false;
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
  var chipRow = (key, label, opts) => `<div class="vf__row"><span class="vf__label">${label}</span><div class="chips">${opts.map(([val, l]) => `<button class="chip" data-vg="${key}" data-val="${esc(val)}" aria-pressed="${String(VG[key]) === val}">${esc(l)}</button>`).join("")}</div></div>`;
  function vgFilters() {
    const items = vgItems().filter((x) => x.tab === VG.tab);
    const types = [...new Set(items.map((x) => x.type))].sort((a, b) => a.localeCompare(b, "fr"));
    const boros = BOROS.filter((b) => items.some((x) => x.borough === b || x.hoods.some(([, bb]) => bb === b)));
    const hoodsBy = Object.fromEntries(boros.map((b) => [b, [...new Set(items.flatMap((x) => x.hoods.filter(([h, bb]) => h && bb === b).map(([h]) => h)))].sort((a, c) => a.localeCompare(c, "fr"))]));
    const sel = `<div class="vf__row"><span class="vf__label">Quartier</span><select class="vg-hood" data-vg-select aria-label="Quartier">
    <option value="all">Partout</option>${boros.map((b) => `<optgroup label="${esc(b)}"><option value="b:${esc(b)}"${VG.hood === `b:${b}` ? " selected" : ""}>Tout ${esc(b)}</option>${hoodsBy[b].map((h) => `<option value="h:${esc(h)}"${VG.hood === `h:${h}` ? " selected" : ""}>${esc(h)}</option>`).join("")}</optgroup>`).join("")}</select></div>`;
    const q2 = (a, l, on2, c = "") => `<button class="chip${c}" ${a} aria-pressed="${on2}">${esc(l)}</button>`;
    return `${VG.tab !== "inc" ? "" : `<div class="row quickrow" role="group" aria-label="Raccourcis">
    ${recosShown() ? q2(`data-vg-q="reco"`, "\u2605 Recos", VG.reco, " chip--home") : ""}${q2(`data-vg-q="fav"`, "\u2665 Favoris", VG.fav, " chip--fav")}${q2(`data-vg-s="done"`, "\u2713 J'y suis all\xE9e", VG.status === "done")}${q2(`data-vg-s="todo"`, "Jamais test\xE9", VG.status === "todo")}
  </div>`}
  <div class="vf">
    ${VG.tab === "inc" ? chipRow("kind", "Quoi ?", [["all", "Tout"], ["monument", "Monuments"], ["musee", "Mus\xE9es"], ["activite", "Activit\xE9s"], ["quartier", "Quartiers"], ["balade", "Balades"]]) : ""}
    ${chipRow("type", "Type", [["all", "Tous"], ...types.map((t) => [t, t])])}
    ${sel}
    ${chipRow("dur", "Dur\xE9e", [["all", "Toutes"], ["court", "1 h ou moins"], ["moyen", "1 \xE0 2 h"], ["long", "Plus de 2 h"]])}
    ${VG.tab === "calme" ? `<div class="vf__row"><span class="vf__label">Le soir</span><div class="chips"><button class="chip" data-vg-night aria-pressed="${VG.night}">S\xFBres aussi le soir</button></div></div>` : ""}
  </div>`;
  }
  function vgCard(it) {
    const on2 = SEL.has(it.id);
    const where = it.hoods.map(([h]) => h).filter(Boolean).slice(0, 2).join(" \xB7 ") || it.borough;
    const more = it.q ? `<details class="visit-more"><summary>Ce qu'on y voit</summary><p>${esc(it.q.why)}</p><ul class="visit-see">${it.q.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>${picks({ ...it.q, events: [] })}</details>` : "";
    return `<li class="vg-card${on2 ? " is-on" : ""}">
    <button class="vg-box" data-vg-toggle="${esc(it.id)}" aria-pressed="${on2}" aria-label="${on2 ? "Retirer du guide" : "Ajouter au guide"} : ${esc(it.name)}">${on2 ? "\u2713" : ""}</button>
    <div class="vg-body">
      ${it.href ? `<a class="vg-name" href="${esc(it.href)}">${esc(it.name)}</a>` : it.open ? `<button class="vg-name" ${it.open}>${esc(it.name)}</button>` : `<span class="vg-name">${esc(it.name)}</span>`}
      <span class="vg-meta"><span class="vtype vtype--${it.kind === "balade" ? "balade" : it.kind === "quartier" ? "quartier" : "lieu"}">${KIND_L[it.kind]}</span> <span class="vtype">${esc(it.type)}</span> ${esc(where)}${it.day ? " \xB7 de jour" : ""}</span>
      ${more}
    </div>
    <span class="vg-dur">${hm(it.dur)}</span>
  </li>`;
  }
  function vgList() {
    const list2 = vgItems().filter(vgMatch);
    return `<p class="hint" aria-live="polite">${list2.length} \xE9l\xE9ment${list2.length > 1 ? "s" : ""}</p><ul class="vg-list">${list2.map(vgCard).join("")}</ul>`;
  }
  function vgBar() {
    const ch = vgChosen();
    const m = ch.reduce((s, x) => s + x.dur, 0);
    return `<div class="vg-bar" role="status">
    <div><b>Guide des visiteurs : ${ch.length} choix</b><small>${ch.length ? `${hm(m)} de visite au total, sans les trajets` : "Coche ce qui te pla\xEEt"}</small></div>
    ${VG.view === "pick" ? `<button class="btn btn--primary btn--small" data-vg-view="guide"${ch.length ? "" : " disabled"}>Voir le guide \u203A</button>` : `<button class="btn btn--primary btn--small" data-vg-share${ch.length ? "" : " disabled"}>Partager \u203A</button>`}
  </div>`;
  }
  var METRO = `<div class="visit-card vg-metro"><h3 class="visit-card__title">\u{1F687} Se d\xE9placer</h3>
  <p>Le plan officiel du m\xE9tro, et l'appli officielle de la MTA (sortie en mars 2026) pour calculer chaque trajet en temps r\xE9el, avec les retards et les travaux du week-end.</p>
  <div class="btn-row"><a class="btn btn--ghost btn--small" href="https://www.mta.info/maps/subway" target="_blank" rel="noopener noreferrer">Plan du m\xE9tro</a>
  <a class="btn btn--ghost btn--small" href="https://map.mta.info/" target="_blank" rel="noopener noreferrer">Plan en direct</a>
  <a class="btn btn--ghost btn--small" href="https://apps.apple.com/us/app/id1297605670" target="_blank" rel="noopener noreferrer">Appli MTA (iPhone)</a>
  <a class="btn btn--ghost btn--small" href="https://www.mta.info/apps" target="_blank" rel="noopener noreferrer">Appli MTA (Android)</a></div>
  <p class="hint">On paie en touchant la borne OMNY avec sa carte bancaire ou son t\xE9l\xE9phone : au-del\xE0 de 12 trajets en 7 jours, les suivants sont gratuits.</p></div>`;
  function vgGuide() {
    const ch = vgChosen();
    if (!ch.length) return `<p class="empty">Rien de coch\xE9 pour l'instant. <button class="btn btn--ghost btn--small" data-vg-view="pick">Choisir</button></p>`;
    const byB = /* @__PURE__ */ new Map();
    for (const it of ch) {
      const k = it.borough;
      if (!byB.has(k)) byB.set(k, []);
      byB.get(k).push(it);
    }
    const book = ch.filter((x) => x.book);
    return `
    ${[...byB].map(([b, list2]) => `<h3 class="visit-borough">${esc(b)} \xB7 ${hm(list2.reduce((s, x) => s + x.dur, 0))}</h3><ul class="vg-list">${list2.map(vgCard).join("")}</ul>`).join("")}
    ${book.length ? `<div class="visit-card vg-book"><h3 class="visit-card__title">\xC0 r\xE9server avant de partir</h3><ul>${book.map((x) => `<li><strong>${esc(x.name)}</strong> : ${esc(x.book)}</li>`).join("")}</ul></div>` : ""}
    ${METRO}
    <div class="btn-row"><button class="btn btn--ghost btn--small" data-vg-view="pick">\u2039 Ajouter d'autres choses</button><button class="btn btn--ghost btn--small" data-vg-clear>Tout d\xE9cocher</button></div>`;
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
    if (n) n.textContent = lit.length ? `${lit.length} quartier${lit.length > 1 ? "s" : ""} couvert${lit.length > 1 ? "s" : ""} : ${lit.join(", ")}` : "Les quartiers s'allumeront ici d\xE8s que tu cocheras quelque chose.";
    if (n) n.textContent += " Touche la carte ou \xAB Agrandir \xBB pour la d\xE9placer et zoomer.";
  }
  function vgBody() {
    return VG.view === "guide" ? vgGuide() : `<div class="seg vg-tabs" role="tablist">
      <button class="seg__btn" role="tab" data-vg-tab="inc" aria-pressed="${VG.tab === "inc"}">Incontournables de NY</button>
      <button class="seg__btn" role="tab" data-vg-tab="calme" aria-pressed="${VG.tab === "calme"}">Balades tranquilles</button></div>
    <p class="hint">${VG.tab === "inc" ? "Monuments, mus\xE9es, activit\xE9s, quartiers et balades pour une premi\xE8re fois \xE0 New York." : "Rues de quartier, belles maisons, caf\xE9s : le New York des habitants, peu de touristes."}</p>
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
  <div class="visit-card vg-agenda"><h3 class="visit-card__title">Ce qui se passe pendant votre s\xE9jour</h3>
    <p>Festivals, parades, expositions temporaires, march\xE9s de No\xEBl : ils changent chaque ann\xE9e, donc ils ne sont pas dans le guide. L'agenda de l'appli, tenu \xE0 jour, les donne mois par mois.</p>
    <div class="btn-row"><a class="btn btn--primary btn--small" href="#agenda">Ouvrir l'agenda</a></div></div>
  ${forFriends()}`;
  }
  function bindVisite() {
    if (document.getElementById("vg-root")) vgDrawMap();
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    const tog = t.closest("[data-vg-toggle]");
    if (tog) {
      const id = tog.dataset.vgToggle;
      if (SEL.has(id)) SEL.delete(id);
      else SEL.add(id);
      saveSel();
      const on2 = SEL.has(id);
      document.querySelectorAll(`[data-vg-toggle="${id}"]`).forEach((b) => {
        b.setAttribute("aria-pressed", on2);
        b.textContent = on2 ? "\u2713" : "";
        b.closest(".vg-card")?.classList.toggle("is-on", on2);
      });
      vgRefresh(VG.view === "guide");
      return;
    }
    const f = t.closest("[data-vg]");
    if (f) {
      VG[f.dataset.vg] = f.dataset.val;
      vgRefresh();
      return;
    }
    const tab = t.closest("[data-vg-tab]");
    if (tab) {
      Object.assign(VG, { tab: tab.dataset.vgTab, kind: "all", type: "all", hood: "all", dur: "all", night: false, reco: false, fav: false, status: "all" });
      vgRefresh();
      return;
    }
    if (t.closest("[data-vg-night]")) {
      VG.night = !VG.night;
      vgRefresh();
      return;
    }
    const vq = t.closest("[data-vg-q]");
    if (vq) {
      VG[vq.dataset.vgQ] = !VG[vq.dataset.vgQ];
      vgRefresh();
      return;
    }
    const vs = t.closest("[data-vg-s]");
    if (vs) {
      VG.status = VG.status === vs.dataset.vgS ? "all" : vs.dataset.vgS;
      vgRefresh();
      return;
    }
    const view2 = t.closest("[data-vg-view]");
    if (view2) {
      VG.view = view2.dataset.vgView;
      vgRefresh();
      document.getElementById("vg-root")?.scrollIntoView({ block: "start" });
      return;
    }
    if (t.closest("[data-vg-clear]")) {
      SEL.clear();
      saveSel();
      vgRefresh();
      return;
    }
    if (t.closest("[data-vg-share]")) {
      const u = new URL("index.html", location.href);
      u.searchParams.set("g", [...SEL].join(","));
      u.hash = "r-dix-jours";
      const ch = vgChosen();
      const m = ch.reduce((s, x) => s + x.dur, 0);
      shareText({ title: "Guide des visiteurs : New York", text: `${ch.length} choix, ${hm(m)} de visite au total (sans les trajets) :`, url: u.href });
    }
  });
  document.addEventListener("change", (e) => {
    const s = e.target.closest("[data-vg-select]");
    if (s) {
      VG.hood = s.value;
      vgRefresh();
    }
  });
  function forFriends() {
    const list2 = ref.places.filter((p) => (p.tags || []).includes("Pour les amis"));
    return `
    <h3 class="section-title visit-sub" id="part-amis">Bons plans pour eux</h3>
    <div class="visit-card">
      <p>Les bons plans qui ne te concernent pas (cartes jeunes des th\xE9\xE2tres, avec une limite d'\xE2ge) et les tables o\xF9 le sans gluten est impossible.</p>
      <div class="visit-list">${list2.map((p) => placePick(p.id)).join("")}</div>
      <p>Pour ajouter un autre lieu \xE0 ton guide : sur sa fiche, \xAB \u2606 Ajouter au guide des visiteurs \xBB.</p>
      <div class="btn-row"><a class="btn btn--ghost btn--small" href="#r-balades">Balades : Le vrai NY et Premi\xE8re fois \xE0 NY</a></div>
    </div>`;
  }
  var VF = { kind: "all", borough: "all", dur: "all" };
  function vfBar(v) {
    const boroughs = [...new Set(v.quartiers.map((q2) => q2.borough))];
    const row2 = (key, label, opts) => `<div class="vf__row"><span class="vf__label">${label}</span><div class="chips">${opts.map(([val, l]) => `<button class="chip" data-vf="${key}" data-val="${esc(val)}" aria-pressed="${VF[key] === val}">${esc(l)}</button>`).join("")}</div></div>`;
    return `<div class="vf" aria-label="Filtrer les quartiers et les balades">
    ${row2("kind", "Quoi ?", [["all", "Tout"], ["quartier", "Quartiers"], ["balade", "Balades"]])}
    ${row2("borough", "O\xF9 ?", [["all", "Partout"], ...boroughs.map((b) => [b, b])])}
    ${row2("dur", "Dur\xE9e", [["all", "Toutes"], ["court", "1 h ou moins"], ["long", "2 h"]])}
    <p class="hint vf__count" aria-live="polite"></p>
  </div>`;
  }
  function applyVf(root) {
    let nq = 0, nb2 = 0;
    root.querySelectorAll("[data-vf-kind]").forEach((el) => {
      const k = el.dataset.vfKind;
      const ok = (VF.kind === "all" || VF.kind === k) && (VF.borough === "all" || el.dataset.vfBorough === VF.borough) && (VF.dur === "all" || k !== "balade" || el.dataset.vfDur === VF.dur) && !(VF.dur !== "all" && k === "quartier");
      el.hidden = !ok;
      if (ok) k === "quartier" ? nq++ : nb2++;
    });
    root.querySelectorAll("[data-vf-head]").forEach((h) => {
      h.hidden = !root.querySelector(`[data-vf-kind="quartier"][data-vf-borough="${h.dataset.vfHead}"]:not([hidden])`);
    });
    const bh = root.querySelector("#balades-a-faire");
    if (bh) bh.hidden = !nb2;
    const c = root.querySelector(".vf__count");
    if (c) c.textContent = `${nq} quartier${nq > 1 ? "s" : ""} \xB7 ${nb2} balade${nb2 > 1 ? "s" : ""}`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vf]");
    if (!b) return;
    VF[b.dataset.vf] = b.dataset.val;
    b.parentElement.querySelectorAll("[data-vf]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    applyVf(document.getElementById("main"));
  });
  function quartiers(v) {
    const src2 = (keys) => keys.map((k) => v.sources[k]).filter(Boolean).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(", ");
    let last = "";
    return renderPartbar([["part-quartiers", "Quartiers"], ["balades-a-faire", "Balades \xE0 faire avec eux"]], "Parties de la page") + vfBar(v) + `<span id="part-quartiers"></span>` + v.quartiers.map((q2) => {
      const head = q2.borough !== last ? `<h3 class="visit-borough" data-vf-head="${esc(q2.borough)}">${esc(q2.borough)}</h3>` : "";
      last = q2.borough;
      return `${head}
    <article class="visit-card" data-vf-kind="quartier" data-vf-borough="${esc(q2.borough)}">
      <span class="kicker"><span class="vtype vtype--quartier">Quartier</span> ${esc(q2.borough)}</span>
      <h4 class="visit-card__title">${esc(q2.name)}</h4>
      <p>${esc(q2.why)}</p>
      <ul class="visit-see">${q2.see.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      ${q2.tip ? `<p class="visit-tip">${esc(q2.tip)}</p>` : ""}
      <details class="visit-more"><summary>Balades et adresses du quartier</summary>${picks(q2).replace(/ data-vf-kind="balade"/g, "")}</details>
      ${q2.src.length ? `<p class="hint">Recommand\xE9 par : ${src2(q2.src)}</p>` : ""}
    </article>`;
    }).join("");
  }
  function archi(v) {
    return `<section id="balades-a-faire"><h3 class="section-title visit-sub">Les balades \xE0 faire avec eux</h3>
    <div class="visit-list">${v.archi.map(walkPick).join("")}</div>
    ${v.brownstones ? `<h3 class="section-title visit-sub" id="brownstones">Les plus belles brownstones</h3><p class="lede">${esc(v.brownstones.lede)}</p>
      ${v.brownstones.groups.map((g) => `<h4 class="visit-borough">${esc(g.t)}</h4><div class="visit-list">${g.walks.map(walkPick).join("")}</div>`).join("")}` : ""}
    <p class="hint">Toutes les balades, y compris \xAB Le vrai New York \xBB (rues de quartier, peu de touristes), sont dans la rubrique <a href="#r-balades">Balades</a>.</p></section>`;
  }
  function saisons(v) {
    const m = (/* @__PURE__ */ new Date()).getMonth() + 1;
    const order = [...v.saisons].sort((a, b) => (b.months.includes(m) ? 1 : 0) - (a.months.includes(m) ? 1 : 0));
    return order.map((s) => `
    <details class="visit-card visit-season-card" ${s.months.includes(m) ? "open" : ""}>
      <summary><span class="vtype vtype--saison">Saison</span> <span class="visit-card__title">${esc(s.name)}</span>${s.months.includes(m) ? ` <span class="kicker">En ce moment</span>` : ""}</summary>
      <p>${esc(s.lede)}</p>
      <ul class="visit-season">${s.items.map((it) => `<li><span>${esc(it.text)}</span>${picks(it)}</li>`).join("")}</ul>
    </details>`).join("");
  }
  function renderVisite(kind2) {
    const v = ref.visite;
    if (!v) return `<p class="empty">Contenu indisponible : recharger la page.</p>`;
    if (kind2 === "quartiers") return quartiers(v) + archi(v);
    return { programme, quartiers, archi, saisons }[kind2]?.(v) || "";
  }

  // js/voyage.js
  var loading = null;
  function loadScript(src2) {
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src2;
      s.onload = ok;
      s.onerror = ko;
      document.body.append(s);
    });
  }
  function voyageReady() {
    return !!(window.ILNY_DATA?.voyage && window.ILNY_DATA?.visas);
  }
  function loadVoyage() {
    if (voyageReady()) return Promise.resolve();
    if (!loading) loading = Promise.all([
      window.ILNY_DATA?.voyage ? null : loadScript("data/voyage.js"),
      window.ILNY_DATA?.visas ? null : loadScript("data/visas.js")
    ]).catch((e) => {
      loading = null;
      throw e;
    });
    return loading;
  }
  var V = () => window.ILNY_DATA.voyage;
  var VISAS = () => window.ILNY_DATA.visas;
  var pad4 = (n) => String(n).padStart(2, "0");
  var ui2 = { tab: "ou", months: [((/* @__PURE__ */ new Date()).getMonth() + 1) % 12], envie: "tout", vol: 0, zone: "all", budget: 0, sort: "meteo", q: "", detail: null, more: false, risky: false, adding: false };
  function vstate() {
    const v = carnet.voyage ||= {};
    v.valise ||= { done: {}, where: {}, hidden: [], custom: [] };
    return v;
  }
  var ENVIES = [
    { id: "tout", label: "Peu importe", icon: "\u{1F30D}" },
    { id: "plage", label: "Chaud, plage", icon: "\u2600\uFE0F", type: "p", rule: "25\xB0 ou plus l'apr\xE8s-midi (la \xAB journ\xE9e estivale \xBB de M\xE9t\xE9o-France), peu de pluie, du soleil ; une mer chaude compte en plus." },
    { id: "doux", label: "Doux et ensoleill\xE9", icon: "\u{1F324}\uFE0F", type: "vpnr", rule: "19 \xE0 23\xB0 l'apr\xE8s-midi, beaucoup de soleil, peu de pluie." },
    { id: "rando", label: "Randonn\xE9e", icon: "\u{1F97E}", type: "r", rule: "12 \xE0 24\xB0 le jour, peu de pluie, ni lourd ni venteux, sentiers sans neige." },
    { id: "nature", label: "Nature et grands espaces", icon: "\u{1F33F}", type: "n", rule: "12 \xE0 30\xB0 le jour, pluie mod\xE9r\xE9e, vent raisonnable." },
    { id: "neige", label: "Neige", icon: "\u2744\uFE0F", type: "s", rule: "Chutes de neige r\xE9guli\xE8res et temp\xE9ratures sous 3\xB0 le jour." }
  ];
  var VOLS = [[0, "Peu importe"], [4, "\u2264 4 h"], [8, "\u2264 8 h"], [12, "\u2264 12 h"], [20, "\u2264 20 h"]];
  var BUDGETS = [[0, "Tous"], [1, "$"], [2, "$$ ou moins"], [3, "$$$ ou moins"]];
  var PRICE = ["", "$", "$$", "$$$", "$$$$"];
  var PRICE_TXT = ["", "petit budget", "budget moyen", "cher", "tr\xE8s cher"];
  var MONTHS_LONG = ["janvier", "f\xE9vrier", "mars", "avril", "mai", "juin", "juillet", "ao\xFBt", "septembre", "octobre", "novembre", "d\xE9cembre"];
  var TYPE_LABEL = { p: "plage", v: "ville", r: "randonn\xE9e", n: "nature", s: "neige" };
  var RISK = { C: "criminalit\xE9", T: "terrorisme", K: "enl\xE8vements", U: "troubles et manifestations", H: "sant\xE9", N: "catastrophes naturelles", D: "d\xE9tentions arbitraires", O: "autres risques" };
  var clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  function band(x, lo, hi, softLo, softHi) {
    if (x == null || Number.isNaN(x)) return 0.5;
    if (x >= lo && x <= hi) return 1;
    if (x < lo) return clamp((x - softLo) / (lo - softLo));
    return clamp((softHi - x) / (softHi - hi));
  }
  var daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  function weights(months) {
    const w = new Array(12).fill(0);
    for (const m of months) if (m >= 0 && m < 12) w[m] = 1;
    if (!w.some(Boolean)) w[((/* @__PURE__ */ new Date()).getMonth() + 1) % 12] = 1;
    return { w, n: 30 };
  }
  function monthsLabel(months) {
    const m = [...months].sort((a, b) => a - b);
    if (!m.length) return "";
    if (m.length === 12) return "toute l'ann\xE9e";
    const names = m.map((i) => MONTHS_LONG[i]);
    const contiguous = m.length >= 3 && m.every((x, i) => i === 0 || x === m[i - 1] + 1);
    if (contiguous) return `de ${names[0]} \xE0 ${names[names.length - 1]}`;
    if (names.length === 1) return `en ${names[0]}`;
    return `en ${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
  }
  var K = ["tx", "tn", "rd", "rr", "rh", "td", "ws", "sun", "sn", "sst"];
  function climate(dest, wt) {
    const out = {};
    let tot = 0;
    for (const k of K) out[k] = 0;
    const has4 = { sst: 0 };
    wt.w.forEach((n, m) => {
      if (!n) return;
      const row2 = dest.c[m];
      tot += n;
      const dim = daysIn(2021, m);
      K.forEach((k, i) => {
        let v = row2[i];
        if (k === "sst") {
          if (v == null) return;
          has4.sst += n;
          out.sst += v * n;
          return;
        }
        if (k === "rd" || k === "sn") v = v / dim;
        out[k] += v * n;
      });
    });
    for (const k of K) if (k !== "sst") out[k] /= tot;
    out.sst = has4.sst ? out.sst / has4.sst : null;
    return out;
  }
  var rdEff = (c) => Math.min(c.rd, c.rr / 8 / 30.4);
  function scoreFor(envie, c) {
    const rdE = rdEff(c);
    const R = 1 - clamp((rdE - 0.12) / 0.43);
    const sunN = clamp((c.sun - 3) / 5);
    const muggy = band(c.td, -40, 17, -60, 23);
    const windy = band(c.ws, 0, 24, 0, 40);
    switch (envie) {
      case "plage": {
        const T2 = WARM;
        return 100 * band(c.tx, T2, T2 + 8, T2 - 3, T2 + 12) * R * (0.55 + 0.45 * sunN) * (c.sst == null ? 0.85 : 0.7 + 0.3 * band(c.sst, 22, 30, 17, 32)) * (0.75 + 0.25 * windy) * (0.8 + 0.2 * band(c.td, -40, 22, -60, 26));
      }
      case "doux":
        return 100 * band(c.tx, 19, 23, 15, 27) * R * (0.5 + 0.5 * sunN) * muggy;
      case "rando":
        return 100 * band(c.tx, 12, 24, 6, 29) * R * muggy * windy * (1 - clamp(c.sn / 0.12)) * band(c.tn, 0, 40, -6, 60);
      case "nature":
        return 100 * band(c.tx, 12, 30, 5, 35) * (1 - clamp((c.rd - 0.2) / 0.5)) * (0.7 + 0.3 * windy);
      case "neige":
        return 100 * clamp(c.sn / 0.25) * band(c.tx, -12, 3, -25, 7) * (0.8 + 0.2 * sunN);
      default:
        return 0;
    }
  }
  var fits = (e, d) => !!e.type && [...e.type].some((t) => d.types.includes(t));
  var WARM = 25;
  function evaluate(dest, wt) {
    const c = climate(dest, wt);
    const list2 = ui2.envie === "tout" ? ENVIES.filter((e) => fits(e, dest)) : ENVIES.filter((e) => e.id === ui2.envie);
    let best = { score: 0, envie: list2[0]?.id };
    for (const e of list2) {
      const s = scoreFor(e.id, c);
      if (s > best.score) best = { score: s, envie: e.id };
    }
    return { c, ...best };
  }
  var rainLabel = (p) => p < 0.12 ? "faible" : p < 0.3 ? "moyen" : "\xE9lev\xE9";
  var windLabel = (w) => w < 12 ? "l\xE9ger" : w < 22 ? "mod\xE9r\xE9" : "fort";
  var dewLabel = (td) => td < 10 ? "air sec" : td < 16 ? "agr\xE9able" : td < 20 ? "lourd" : "tr\xE8s lourd";
  var round2 = (x) => Math.round(x);
  function flightTxt(d) {
    const h = Math.floor(d.fly / 60), m = d.fly % 60;
    if (d.ground) return `\u2248 ${h} h${m ? ` ${pad4(m)}` : ""} en train ou en bus`;
    return `\u2248 ${h} h${m ? ` ${pad4(m)}` : ""}${d.direct ? ", vol direct" : ", avec escale"}`;
  }
  var fmtKm = (n) => n.toLocaleString("fr-FR").replace(/\u202f|\s/g, "\xA0");
  var fmtUsDate = (s) => {
    const [y, m, d] = s.split("-");
    return `${Number(d)} ${MONTHS_LONG[Number(m) - 1]} ${y}`;
  };
  function flag(cc) {
    if (cc === "US") return "";
    return String.fromCodePoint(...[...cc].map((ch) => 127462 + ch.charCodeAt(0) - 65));
  }
  var cap2 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  var country2 = (cc) => V().countries[cc];
  var titleOf = (d) => d.name === country2(d.cc).name ? d.name : `${d.name} \xB7 ${country2(d.cc).name}`;
  function levelOf(d) {
    const us = country2(d.cc).us;
    return { lvl: d.lvl || 0, note: d.lvlNote, us };
  }
  function seasonWarnings(d, wt) {
    const months = new Set(wt.w.map((n, m) => n ? m : -1).filter((m) => m >= 0));
    const any = (list2) => list2.some((m) => months.has(m));
    const out = [];
    const { lat, lon } = d;
    const atl = lat > 9 && lat < 36 && lon > -100 && lon < -55;
    if (atl && any([5, 6, 7, 8, 9, 10])) out.push(`\u{1F300} Saison des ouragans (juin \xE0 novembre, pic de fin ao\xFBt \xE0 octobre)${any([7, 8, 9]) ? " : tes dates tombent dans la p\xE9riode la plus active." : "."}`);
    const typhoon = lat > 8 && lat < 40 && lon > 100 && lon < 150 && !["SG", "MY", "ID", "KH", "TH", "LA"].includes(d.cc);
    if (typhoon && any([6, 7, 8, 9])) out.push("\u{1F300} Saison des typhons (juillet \xE0 octobre) : vols et ferries parfois annul\xE9s.");
    const siCyclone = lat < -10 && lat > -26 && lon > 30 && lon < 70;
    if (siCyclone && any([0, 1, 2])) out.push("\u{1F300} Saison des cyclones de l'oc\xE9an Indien (janvier \xE0 mars).");
    const spCyclone = lat < -8 && lat > -25 && (lon > 140 || lon < -140);
    if (spCyclone && any([0, 1, 2])) out.push("\u{1F300} Saison des cyclones du Pacifique Sud (janvier \xE0 mars).");
    const bengal = ["IN", "LK", "BD"].includes(d.cc) && lat < 23;
    if (bengal && any([4, 9, 10])) out.push("\u{1F300} Cyclones possibles dans le golfe du Bengale (mai, octobre et novembre).");
    if (["chiangmai", "luangprabang", "yangon"].includes(d.id) && any([1, 2, 3])) out.push("\u{1F32B}\uFE0F Saison des br\xFBlis : air souvent tr\xE8s pollu\xE9 de f\xE9vrier \xE0 avril.");
    if (["reykjavik", "tromso", "laponie"].includes(d.id) && any([10, 11, 0])) out.push("\u{1F311} Jours tr\xE8s courts (4 \xE0 6 h de lumi\xE8re, voire moins au nord).");
    return out;
  }
  function norm5(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function results(relax = {}) {
    const wt = weights(ui2.months);
    const vol = relax.vol ? 0 : ui2.vol, budget = relax.budget ? 0 : ui2.budget, envie = relax.envie ? "tout" : ui2.envie;
    const all = V().dest.map((d) => ({ d, ...evaluate(d, wt) }));
    const q2 = ui2.zone === "autre" ? norm5(ui2.q) : "";
    const ok = all.filter(({ d }) => (ui2.zone === "all" || (ui2.zone === "autre" ? !q2 || norm5(`${d.name} ${country2(d.cc).name} ${d.sit}`).includes(q2) : d.zones.includes(ui2.zone))) && (!vol || d.fly <= vol * 60) && (!budget || d.price <= budget) && (envie === "tout" ? true : fits(ENVIES.find((e) => e.id === envie), d)));
    const sorter = ui2.sort === "vol" ? (a, b) => a.d.fly - b.d.fly : (a, b) => b.score - a.score;
    const risky = ok.filter((x) => x.d.lvl >= 3).sort((a, b) => a.d.lvl - b.d.lvl || sorter(a, b));
    const rest = ok.filter((x) => x.d.lvl < 3);
    const good = rest.filter((x) => x.score >= 55).sort(sorter);
    const other = rest.filter((x) => x.score < 55).sort(sorter);
    return { wt, good, other, risky };
  }
  function badge(x) {
    const lvl = x.d.lvl;
    if (lvl >= 3) return `<span class="vy-badge vy-badge--lvl">NIVEAU ${lvl}</span>`;
    if (x.score >= 75 && lvl < 3) return `<span class="vy-badge vy-badge--ideal">ID\xC9AL${x.envie === "rando" ? " RANDO" : x.envie === "neige" ? " NEIGE" : ""}</span>`;
    if (x.score >= 55) return `<span class="vy-badge vy-badge--good">BON CLIMAT</span>`;
    return `<span class="vy-badge vy-badge--meh">MOINS FAVORABLE</span>`;
  }
  function wxRow(c, d) {
    const cells = [
      ["\u2600\uFE0F", `${round2(c.sun)} h`, "/jour"],
      ["\u{1F326}\uFE0F", rainLabel(rdEff(c)), "pluie"],
      ["\u{1F4A7}", `${round2(c.rh)} %`, "humid."],
      ["\u{1F32C}\uFE0F", windLabel(c.ws), "vent"],
      ["\u{1F321}\uFE0F", `${round2(c.tx)}\xB0`, `/ ${round2(c.tn)}\xB0`]
    ];
    if (d.types.includes("p") && c.sst != null) cells.push(["\u{1F30A}", `${round2(c.sst)}\xB0`, c.sst >= 21.5 ? "mer, bon bain" : c.sst >= 18.5 ? "mer fra\xEEche" : "mer froide"]);
    return `<div class="vy-wx vy-wx--${cells.length}">${cells.map(([i, s, l]) => `<div><span aria-hidden="true">${i}</span><strong>${esc(s)}</strong>${esc(l)}</div>`).join("")}</div>`;
  }
  function safetyLine(d) {
    const { lvl, note, us } = levelOf(d);
    if (!us && !lvl) return d.cc === "US" ? "" : `<span class="vy-safe">Territoire des \xC9tats-Unis : pas d'avis aux voyageurs.</span>`;
    const why = us?.why ? [...us.why].map((k) => RISK[k]).filter(Boolean).join(", ") : "";
    const src2 = us ? `\xC9tat US, ${fmtUsDate(us.date)}` : "\xC9tat US";
    if (lvl >= 4) return `<span class="vy-safe vy-safe--strong">S\xE9curit\xE9 : niveau 4 sur 4, \xAB ne pas y aller \xBB. ${esc(note || (why ? `Risques : ${why}.` : ""))} <small>${esc(src2)}</small></span>`;
    if (lvl === 3) return `<span class="vy-safe vy-safe--strong">S\xE9curit\xE9 : niveau 3 sur 4, voyage \xE0 reconsid\xE9rer. ${esc(note || (why ? `Risques : ${why}.` : ""))} <small>${esc(src2)}</small></span>`;
    if (lvl === 2) return `<span class="vy-safe">S\xE9curit\xE9 : niveau 2, prudence accrue${why ? ` (${esc(why)})` : ""}. <small>${esc(src2)}</small></span>`;
    return `<span class="vy-safe">S\xE9curit\xE9 : niveau 1, pr\xE9cautions normales${note ? `. ${esc(note)}` : ""}. <small>${esc(src2)}</small></span>`;
  }
  function card3(x) {
    const { d, c } = x;
    const fl = flag(d.cc);
    return `<button class="vy-card" data-vy-open="${esc(d.id)}">
    <span class="vy-card__top"><span><b>${fl ? `<span class="vy-flag" aria-hidden="true">${fl}</span> ` : ""}${esc(titleOf(d))}</b>
      <small>${esc(d.sit)} \xB7 ${esc([...d.types].map((t) => TYPE_LABEL[t]).join(", "))}</small></span>${badge(x)}</span>
    ${wxRow(c, d)}
    <span class="vy-meta"><span>${d.ground ? "\u{1F686}" : "\u2708\uFE0F"} ${fmtKm(d.km)} km</span><span>${esc(flightTxt(d))}</span><span title="${esc(PRICE_TXT[d.price])}">${PRICE[d.price]}</span></span>
    ${safetyLine(d)}
  </button>`;
  }
  function chips3(name, list2, cur) {
    return `<div class="chips vy-chips">${list2.map(([v, l]) => `<button class="chip${String(v) === String(cur) ? " is-on" : ""}" data-vy-set="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(l)}</button>`).join("")}</div>`;
  }
  function renderForm() {
    const zones = [["all", "Partout"], ...V().zones.map((z) => [z.id, z.label]), ["autre", "Autre\u2026"]];
    const env = ENVIES.find((e) => e.id === ui2.envie);
    return `<section class="vy-form" aria-label="Mes dates et mes envies">
    <h2 class="section-title">O\xF9 partir quand il fait beau ?</h2>
    <h3 class="vy-h3">Quel mois ?</h3>
    <div class="chips vy-chips vy-months">${MONTHS_LONG.map((l, m) => {
      const on2 = ui2.months.includes(m);
      return `<button class="chip${on2 ? " is-on" : ""}" data-vy-month="${m}" aria-pressed="${on2}">${esc(l.charAt(0).toUpperCase() + l.slice(1))}</button>`;
    }).join("")}</div>
    <p class="hint">Un ou plusieurs mois. Les r\xE9sultats suivent le climat moyen de ces mois.</p>
    <h3 class="vy-h3">Quel temps id\xE9al ?</h3>
    ${chips3("envie", ENVIES.map((e) => [e.id, `${e.icon} ${e.label}`]), ui2.envie)}
    ${env?.rule ? `<p class="hint">${esc(env.icon)} ${esc(env.label)} = ${esc(env.rule)}</p>` : `<p class="hint">Chaque destination est jug\xE9e selon ce qu'on y fait (plage, ville, randonn\xE9e, nature, neige).</p>`}
    <h3 class="vy-h3">Dur\xE9e de vol</h3>
    ${chips3("vol", VOLS, ui2.vol)}
    <h3 class="vy-h3">O\xF9 dans le monde</h3>
    ${chips3("zone", zones, ui2.zone)}
    ${ui2.zone === "autre" ? `<label class="vy-select vy-q"><span>Autre : un pays, une ville, une \xEEle, une r\xE9gion</span><input type="search" data-vy-q value="${esc(ui2.q)}" placeholder="ex. Japon, Sicile, Patagonie" autocomplete="off"></label>` : ""}
    <h3 class="vy-h3">Budget sur place</h3>
    ${chips3("budget", BUDGETS, ui2.budget)}
  </section>`;
  }
  function renderList() {
    const { good, other, risky } = results();
    const when = esc(monthsLabel(ui2.months));
    let head, body, foldOther = other.length > 0;
    if (good.length) {
      head = `${good.length} destination${good.length > 1 ? "s" : ""} au bon climat<br><small>${when}, climat moyen</small>`;
      body = good.map(card3).join("");
    } else if (other.length) {
      head = `Pas de climat id\xE9al avec ces choix<br><small>${when} : voici les ${other.length} meilleures possibilit\xE9s, de la plus agr\xE9able \xE0 la moins agr\xE9able</small>`;
      body = other.map(card3).join("");
      foldOther = false;
    } else {
      const tries = [
        [{ budget: 1 }, ui2.budget ? `Aucune destination ${PRICE[ui2.budget]}${ui2.budget > 1 ? " ou moins" : ""} ici. Voici les moins ch\xE8res, avec leur co\xFBt :` : ""],
        [{ budget: 1, vol: 1 }, ui2.vol ? `Aucune destination \xE0 moins de ${ui2.vol} h de New York ici. Voici les plus proches :` : ""],
        [{ budget: 1, vol: 1, envie: 1 }, "Aucune destination pour cette envie ici. Voici les autres :"]
      ];
      let alt = null, msg = "";
      for (const [r, m] of tries) {
        if (!m) continue;
        const x = results(r);
        const list2 = [...x.good, ...x.other];
        if (list2.length) {
          alt = { list: list2, r };
          msg = m;
          break;
        }
      }
      if (alt) {
        const list2 = alt.r.vol ? alt.list.sort((a, b) => a.d.fly - b.d.fly) : alt.r.envie ? alt.list : alt.list.sort((a, b) => a.d.price - b.d.price || b.score - a.score);
        head = `0 destination avec tous ces choix<br><small>${esc(msg)}</small>`;
        body = list2.slice(0, 20).map(card3).join("");
      } else if (risky.length) {
        head = `Aucune destination de niveau 1 ou 2 ici<br><small>${when} : seules des destinations de niveau 3 ou 4 correspondent, repli\xE9es plus bas</small>`;
        body = "";
      } else {
        head = `0 destination avec ces choix<br><small>${when}</small>`;
        body = `<p class="empty">Rien dans cette zone. Essaie \xAB Partout \xBB ou une autre zone.</p>`;
      }
    }
    return `<section class="vy-results" aria-live="polite">
    <h2 class="vy-count">${head}</h2>
    ${chips3("sort", [["meteo", "Meilleure m\xE9t\xE9o"], ["vol", "Vol le plus court"]], ui2.sort)}
    ${body}
    ${foldOther ? `<details class="vy-fold"${ui2.more ? " open" : ""} data-vy-fold="more"><summary>${other.length} autre${other.length > 1 ? "s" : ""} destination${other.length > 1 ? "s" : ""}, m\xE9t\xE9o moins favorable ce mois-l\xE0</summary>${ui2.more ? other.map(card3).join("") : ""}</details>` : ""}
    ${risky.length ? `<details class="vy-fold"${ui2.risky ? " open" : ""} data-vy-fold="risky"><summary>Voir aussi les niveaux 3 et 4 de s\xE9curit\xE9 (${risky.length} destination${risky.length > 1 ? "s" : ""})</summary>${ui2.risky ? `<p class="hint vy-fold__hint">Voyage \xE0 reconsid\xE9rer (3) ou \xE0 \xE9viter (4) selon le D\xE9partement d'\xC9tat am\xE9ricain. Lis la rubrique \xAB S\xE9curit\xE9 \xBB de chaque fiche.</p>${risky.map(card3).join("")}` : ""}</details>` : ""}
    <h3 class="vy-h3">Les sites m\xE9t\xE9o-voyage</h3>
    ${HOME_SITES.map(([n, s, u]) => `<a class="vy-site" href="${esc(u)}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(s)}</small></span>\u2197</a>`).join("")}
    <p class="hint">M\xE9t\xE9o : moyennes de la p\xE9riode 1991-2020, pas une pr\xE9vision. Vols : dur\xE9e estim\xE9e depuis JFK. Prix : co\xFBt d'une journ\xE9e sur place (logement et repas).</p>
  </section>`;
  }
  function swimLabel(t) {
    const r = Math.round(t);
    if (r >= 22) return "baignade agr\xE9able";
    if (r >= 19) return "eau fra\xEEche, baignade possible";
    return "trop froide pour se baigner";
  }
  var hasSea = (d) => d.types.includes("p") && d.c.some((r) => r[9] != null);
  function seaRisks(d, wt) {
    if (!d.types.includes("p")) return [];
    const months = new Set(wt.w.map((n, m) => n ? m : -1).filter((m) => m >= 0));
    const any = (list2) => list2.some((m) => months.has(m));
    const out = [];
    if (["honolulu", "maui", "bigisland"].includes(d.id) && any([9, 10, 11, 0, 1, 2, 3])) out.push(["\u{1F30A} Grosses houles d'octobre \xE0 avril sur les c\xF4tes nord : baignade dangereuse ces jours-l\xE0, suivre les drapeaux des sauveteurs.", "Hawaii Beach Safety (sauveteurs d'Hawa\xEF) et National Weather Service de Honolulu"]);
    if (d.id === "goa" && any([5, 6, 7, 8])) out.push(["\u{1F6A9} Mousson de juin \xE0 septembre : la baignade en mer est interdite sur les plages de Goa.", "sauveteurs officiels de Goa (Drishti Marine)"]);
    if (d.id === "colombo" && any([4, 5, 6, 7, 8, 9])) out.push(["\u{1F30A} Mer forte sur la c\xF4te sud-ouest pendant la mousson (mai \xE0 octobre) : courants dangereux, pr\xE9f\xE9rer la c\xF4te est.", "Sri Lanka Tourism"]);
    if (d.id === "trincomalee" && any([10, 11, 0])) out.push(["\u{1F30A} Mer agit\xE9e sur la c\xF4te est pendant la mousson du nord-est (novembre \xE0 janvier).", "Sri Lanka Tourism"]);
    if (["bali", "lombok"].includes(d.id)) out.push(["\u{1F30A} Courants d'arrachement fr\xE9quents sur les plages de surf (Kuta, Seminyak, Canggu) : se baigner entre les drapeaux rouge et jaune.", "sauveteurs de Bali (Balawista)"]);
    if (["cairns", "whitsundays", "darwin"].includes(d.id) && any([10, 11, 0, 1, 2, 3, 4])) out.push(["\u{1FABC} M\xE9duses dangereuses (box jellyfish, Irukandji) de novembre \xE0 mai : se baigner dans les zones prot\xE9g\xE9es par des filets, combinaison conseill\xE9e.", "gouvernement du Queensland (Beachsafe, Surf Life Saving Queensland)"]);
    const sarg = d.zones.includes("car") || ["cancun", "tulum", "puertoviejo", "belize", "roatan", "bocas"].includes(d.id);
    if (sarg && any([3, 4, 5, 6, 7, 8])) out.push(["\u{1F33F} Algues sargasses possibles d'avril \xE0 septembre sur les plages expos\xE9es \xE0 l'est : baignade g\xEAn\xE9e, odeur forte quand elles s'\xE9chouent.", "Sargassum Watch, universit\xE9 de Floride du Sud (USF)"]);
    return out;
  }
  var placeQ = (d) => `${d.name.split(" (")[0].split(" et ")[0]}, ${country2(d.cc).name}`;
  var enc = encodeURIComponent;
  function bookBlock(d) {
    const iata = d.iata, q2 = placeQ(d);
    const flights = [
      ["Google Flights", "le plus simple : calendrier des prix, puis lien vers la compagnie", `https://www.google.com/travel/flights?q=${enc(`Flights from NYC to ${iata}`)}`],
      ["Skyscanner", "compare aussi les petites agences ; tous les a\xE9roports de New York d'un coup", `https://www.skyscanner.com/transport/flights/nyca/${iata.toLowerCase()}/`],
      ["Kayak", "comparateur avec pr\xE9vision \xAB acheter ou attendre \xBB", `https://www.kayak.com/flights/NYC-${iata}`],
      ["Momondo", "trouve souvent des combinaisons moins ch\xE8res", "https://www.momondo.com/"],
      ["Going", "alertes de prix depuis New York (formule gratuite)", "https://www.going.com/"]
    ];
    const stays = [
      ["Booking.com", "h\xF4tels et appartements, souvent annulables gratuitement", `https://www.booking.com/searchresults.html?ss=${enc(q2)}`],
      ["Airbnb", "logements chez l'habitant, chambres ou logements entiers", `https://www.airbnb.com/s/${enc(q2)}/homes`],
      ["Google Hotels", "compare les prix des h\xF4tels sur plusieurs sites", `https://www.google.com/travel/hotels/${enc(q2)}`],
      ["Vrbo", "maisons et appartements entiers, pour un groupe", `https://www.vrbo.com/search?destination=${enc(q2)}`],
      ["Expedia et Hotels.com", "h\xF4tels, et vol + h\xF4tel ensemble", "https://www.expedia.com/"],
      ["Agoda", "tr\xE8s fourni en Asie", "https://www.agoda.com/"],
      ["Hostelworld", "auberges de jeunesse, chambres priv\xE9es comprises", "https://www.hostelworld.com/"]
    ];
    const link = ([n, t, u]) => `<a class="vy-site" href="${esc(safeUrl(u))}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(t)}</small></span>\u2197</a>`;
    return `<section class="vy-sec"><h3 class="vy-h3">\u{1F9F3} R\xE9server</h3>
    <p><strong>Vols</strong> (New York \u2192 ${esc(iata)})</p>${flights.map(link).join("")}
    <p class="hint">Conseil : comparer sur un comparateur, puis acheter directement sur le site de la compagnie a\xE9rienne. En cas d'annulation ou de changement, c'est bien plus simple qu'avec une agence en ligne peu connue.</p>
    <p><strong>Logement</strong> (${esc(q2)})</p>${stays.map(link).join("")}
    <p class="vy-warn">\u{1F512} Contre les arnaques : ne jamais payer en dehors de la plateforme (virement, carte cadeau, lien envoy\xE9 par message), lire les avis r\xE9cents et se m\xE9fier d'un prix tr\xE8s bas. <small>(sources : Airbnb, Booking.com, <a href="https://consumer.ftc.gov/articles/avoid-scams-when-you-travel" target="_blank" rel="noopener">Federal Trade Commission \u2197</a>)</small></p>
  </section>`;
  }
  function monthTable(d, wt) {
    const sea = hasSea(d);
    return `<div class="vy-mt"><table class="vy-table vy-table--months">
    <thead><tr><th>Mois</th><th>Max</th><th>Min</th><th>Pluie</th>${sea ? "<th>Mer</th>" : ""}</tr></thead>
    <tbody>${d.c.map((r, m) => `<tr${wt.w[m] ? ' class="is-on"' : ""}><td>${esc(cap2(MONTHS_LONG[m]))}</td><td>${round2(r[0])}\xB0</td><td>${round2(r[1])}\xB0</td><td>${round2(r[3])} mm \xB7 ${round2(r[2])} j</td>${sea ? `<td>${r[9] == null ? "\u2013" : `${round2(r[9])}\xB0`}</td>` : ""}</tr>`).join("")}</tbody>
  </table></div><p class="hint">Moyennes de chaque mois. Pluie : hauteur d'eau du mois et nombre de jours avec au moins 1 mm. En couleur : les mois choisis.${sea ? " Mer : 22\xB0 et plus, baignade agr\xE9able ; 19 \xE0 21\xB0, fra\xEEche mais possible ; en dessous, trop froide." : ""}</p>`;
  }
  var PARENT = {
    GP: "FR",
    MQ: "FR",
    RE: "FR",
    GF: "FR",
    YT: "FR",
    BL: "FR",
    PF: "FR",
    NC: "FR",
    PR: "US",
    VI: "US",
    GU: "US",
    AW: "NL",
    CW: "NL",
    SX: "NL",
    BQ: "NL",
    AI: "GB",
    BM: "GB",
    KY: "GB",
    TC: "GB",
    VG: "GB",
    CK: "NZ"
  };
  function visaBlock(d) {
    const v = vstate();
    const data = VISAS();
    const c = country2(d.cc);
    const links = `${c.frUrl ? `<a href="${esc(safeUrl(c.frUrl))}" target="_blank" rel="noopener">Entr\xE9e et s\xE9jour (France Diplomatie)</a>` : ""}${c.usUrl ? `<a href="${esc(safeUrl(c.usUrl))}" target="_blank" rel="noopener">Entry requirements (State Dept)</a>` : ""}`;
    const select = `<label class="vy-select"><span>Mon passeport</span><select data-vy-pref="passport"><option value="">Choisir\u2026</option>${data.passports.map((p) => `<option value="${esc(p.cc)}"${v.passport === p.cc ? " selected" : ""}>${esc(p.name)}</option>`).join("")}<option value="ZZ"${v.passport === "ZZ" ? " selected" : ""}>Autre passeport</option></select></label>`;
    let txt = "";
    if (!v.passport) txt = `<p>Choisis ton passeport : l'appli affichera le visa demand\xE9 pour chaque pays. Ce choix reste sur ce t\xE9l\xE9phone.</p>`;
    else {
      const i = v.passport === "ZZ" ? -1 : data.dest.indexOf(d.cc);
      const code = i >= 0 ? (data.t[v.passport] || "").split("|")[i] : "";
      if (v.passport === "ZZ") txt = `<p>Les r\xE8gles d'entr\xE9e de ce pays se lisent sur les pages officielles ci-dessous.</p>`;
      else if (!code && PARENT[d.cc] === v.passport) txt = `<p><strong>Territoire rattach\xE9 au pays du passeport : pas de visa.</strong></p>`;
      else if (!code) txt = `<p>Pas de donn\xE9e pour ce territoire : ses r\xE8gles d'entr\xE9e peuvent diff\xE9rer de celles du pays dont il d\xE9pend. \xC0 v\xE9rifier sur la page officielle.</p>`;
      else if (code === "=") txt = `<p><strong>C'est le pays du passeport : pas de visa.</strong></p>`;
      else {
        const label = /^\d+$/.test(code) ? `Sans visa, jusqu'\xE0 ${code} jours` : {
          f: "Sans visa",
          a: "Visa \xE0 l'arriv\xE9e (d\xE9livr\xE9 \xE0 l'a\xE9roport)",
          t: "Autorisation \xE9lectronique \xE0 demander en ligne avant le d\xE9part (type ESTA ou ETA)",
          e: "E-visa \xE0 demander en ligne avant le d\xE9part",
          v: "Visa \xE0 demander au consulat avant le d\xE9part",
          x: "Entr\xE9e refus\xE9e pour ce passeport"
        }[code] || "\xC0 v\xE9rifier";
        txt = `<p><strong>${esc(label)}.</strong></p>`;
      }
      if (v.passport !== "ZZ") txt += `<p class="hint">Source : ${esc(data.source)}. Les r\xE8gles changent : v\xE9rifie toujours sur la page officielle avant de r\xE9server.</p>`;
    }
    return `<section class="vy-sec"><h3 class="vy-h3">\u{1F6C2} Entr\xE9e dans le pays</h3>${select}${txt}<p class="vy-links">${links}</p></section>`;
  }
  var PERMITS2 = [["", "Choisir\u2026"], ["eee", "Permis europ\xE9en (UE, EEE, Suisse)"], ["us", "Permis am\xE9ricain"], ["ca", "Permis canadien"], ["gb", "Permis britannique"], ["au", "Permis australien ou n\xE9o-z\xE9landais"], ["autre", "Autre permis"]];
  var PERMIT_HOME = { us: ["US", "PR", "VI", "GU"], ca: ["CA"], gb: ["GB"], au: ["AU", "NZ"] };
  function driveBlock(d) {
    const v = vstate();
    const c = country2(d.cc);
    const side = c.side === "G" ? "On conduit \xE0 <strong>gauche</strong>." : "On conduit \xE0 <strong>droite</strong>.";
    const select = `<label class="vy-select"><span>Mon permis</span><select data-vy-pref="permit">${PERMITS2.map(([k, l]) => `<option value="${k}"${(v.permit || "") === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    let rule = "";
    if (v.permit) {
      if (v.permit === "eee" && c.eee || (PERMIT_HOME[v.permit] || []).includes(d.cc)) rule = "Le permis national suffit ici.";
      else if (d.cc === "CN") rule = "Un permis \xE9tranger, m\xEAme international, ne permet pas de conduire en Chine continentale : il faut un permis chinois temporaire. Mieux vaut le train ou un chauffeur.";
      else if (d.cc === "JP") rule = "Seul le permis international de la convention de Gen\xE8ve (1949) est accept\xE9, \xE0 demander avant le d\xE9part dans le pays du permis (certains permis europ\xE9ens passent par une traduction officielle).";
      else if (["US", "PR", "VI", "GU", "CA"].includes(d.cc)) rule = "Le permis national est accept\xE9 pour un court s\xE9jour ; le permis international (traduction) est conseill\xE9 s'il n'est pas en anglais.";
      else rule = "Demande un permis international avant de partir, \xE0 pr\xE9senter avec le permis national : la plupart des loueurs et des polices l'exigent.";
      rule += " \xC2ge minimum chez la plupart des loueurs : 21, avec un suppl\xE9ment en dessous de 25.";
    }
    return `<section class="vy-sec"><h3 class="vy-h3">\u{1F697} Louer une voiture</h3><p>${side}</p>${select}${rule ? `<p>${esc(rule)}</p><p class="hint">Sources : conventions de Gen\xE8ve (1949) et de Vienne (1968) sur la circulation routi\xE8re, conditions des loueurs. \xC0 v\xE9rifier aupr\xE8s du loueur.</p>` : `<p class="hint">Choisis ton permis pour savoir s'il suffit ou s'il faut un permis international. Ce choix reste sur ce t\xE9l\xE9phone.</p>`}</section>`;
  }
  function safetyBlock(d) {
    const c = country2(d.cc);
    const { lvl, note, us } = levelOf(d);
    const why = us?.why ? [...us.why].map((k) => RISK[k]).filter(Boolean).join(", ") : "";
    const head = !us && !lvl ? "Territoire des \xC9tats-Unis : pas d'avis aux voyageurs." : `Niveau ${lvl} sur 4 (${["", "pr\xE9cautions normales", "prudence accrue", "voyage \xE0 reconsid\xE9rer", "ne pas y aller"][lvl]})${note ? ` pour cette destination ; pays : niveau ${us ? us.lvl : "?"}` : ""}.`;
    return `<section class="vy-sec vy-sec--safe"><h3 class="vy-h3">S\xE9curit\xE9</h3>
    <p><strong>${esc(head)}</strong>${note ? ` ${esc(note)}` : ""}</p>
    ${why ? `<p>Risques signal\xE9s : ${esc(why)}.</p>` : ""}
    ${c.zones ? `<p>${esc(c.zones)}</p>` : ""}
    ${us ? `<p class="hint">Source : avis du D\xE9partement d'\xC9tat am\xE9ricain du ${esc(fmtUsDate(us.date))}, relev\xE9 le ${esc(fmtUsDate(V().asof))}. France Diplomatie publie sa propre carte des zones (vert, jaune, orange, rouge) : \xE0 consulter avant de r\xE9server.</p>` : ""}
    <p class="vy-links">${c.usUrl ? `<a href="${esc(safeUrl(c.usUrl))}" target="_blank" rel="noopener">Avis du D\xE9partement d'\xC9tat \u2197</a>` : ""}${c.frUrl ? `<a href="${esc(safeUrl(c.frUrl))}" target="_blank" rel="noopener">Conseils aux voyageurs, France Diplomatie \u2197</a>` : ""}</p>
  </section>`;
  }
  var HOME_SITES = [
    ["O\xF9 et Quand", "o\xF9 partir mois par mois, en fran\xE7ais", "https://www.ou-et-quand.net/"],
    ["Weather Spark", "le temps jour par jour, toute l'ann\xE9e", "https://weatherspark.com/"],
    ["Climate-Data.org", "tableaux climatiques de chaque ville, en fran\xE7ais", "https://fr.climate-data.org/"],
    ["weather2travel", "soleil, pluie et mer, mois par mois", "https://www.weather2travel.com/"],
    ["Holiday-Weather", "moyennes mensuelles et meilleures p\xE9riodes", "https://www.holiday-weather.com/"],
    ["Climates to Travel", "climat expliqu\xE9 pays par pays", "https://www.climatestotravel.com/"]
  ];
  var SITES2 = [
    ["Weather Spark", "courbes jour par jour", "weatherspark"],
    ["Climate-Data.org", "tableau mois par mois", "climate-data.org"],
    ["O\xF9 et Quand", "note du mois, en fran\xE7ais", "ou-et-quand.net"],
    ["weather2travel", "soleil, mer et pluie par mois", "weather2travel.com"]
  ];
  var searchUrl = (site2, q2) => `https://www.google.com/search?q=${encodeURIComponent(`${site2} ${q2}`)}`;
  function renderDetail(id) {
    const d = V().dest.find((x2) => x2.id === id);
    if (!d) {
      ui2.detail = null;
      return renderOu();
    }
    const wt = weights(ui2.months);
    const x = { d, ...evaluate(d, wt) };
    const c = x.c;
    const warns = seasonWarnings(d, wt);
    const elsewhere = V().dest.filter((o) => o.cc === d.cc && o.id !== d.id).map((o) => ({ o, c: climate(o, wt) }));
    const fl = flag(d.cc);
    const { lvl } = levelOf(d);
    const dewTxt = dewLabel(c.td);
    return `<article class="vy-detail">
    <button class="btn btn--small vy-back" data-vy-back>\u2190 R\xE9sultats</button>
    ${lvl >= 4 ? `<p class="vy-safe vy-safe--strong">S\xE9curit\xE9 : niveau 4 sur 4, le D\xE9partement d'\xC9tat am\xE9ricain demande de ne pas y aller. D\xE9tails dans \xAB S\xE9curit\xE9 \xBB plus bas.</p>` : lvl === 3 ? `<p class="vy-safe vy-safe--strong">S\xE9curit\xE9 : niveau 3 sur 4, voyage \xE0 reconsid\xE9rer. D\xE9tails dans \xAB S\xE9curit\xE9 \xBB plus bas.</p>` : ""}
    <h2 class="vy-title">${fl ? `<span aria-hidden="true">${fl}</span> ` : ""}${esc(titleOf(d))}</h2>
    <p class="lede"><strong>O\xF9 :</strong> ${esc(d.sit)} \xB7 ${esc([...d.types].map((t) => TYPE_LABEL[t]).join(", "))}</p>
    <p class="vy-trip">${d.ground ? `\u{1F686} Depuis New York : ${esc(d.ground)} (${fmtKm(d.km)} km).` : `\u2708\uFE0F Depuis New York (JFK ou Newark) jusqu'\xE0 <strong>${esc(d.iata)}</strong> : ${fmtKm(d.km)} km, ${esc(flightTxt(d))}.${d.last ? `<br>\u{1F686} Ensuite : ${esc(d.last)}.` : ""}`}<br>\u{1F4B5} Sur place : ${PRICE[d.price]} (${esc(PRICE_TXT[d.price])}).</p>
    <h3 class="vy-h3">${esc(cap2(monthsLabel(ui2.months)))}, en moyenne ${badge(x)}</h3>
    <table class="vy-table">
      <tr><td>\u2600\uFE0F Soleil</td><td>${round2(c.sun)} h par jour</td></tr>
      <tr><td>\u{1F326}\uFE0F Jours de pluie</td><td>${round2(c.rd * wt.n)} par mois avec au moins 1 mm, ${round2(c.rr)} mm au total (risque ${rainLabel(rdEff(c))}${c.rd > rdEff(c) + 0.1 ? ", surtout des averses br\xE8ves" : ""})</td></tr>
      <tr><td>\u{1F321}\uFE0F Temp\xE9ratures</td><td>${round2(c.tx)}\xB0 au maximum l'apr\xE8s-midi, ${round2(c.tn)}\xB0 au minimum la nuit</td></tr>
      ${c.sst != null && d.types.includes("p") ? `<tr><td>\u{1F30A} Mer</td><td>${round2(c.sst)}\xB0 : ${swimLabel(c.sst)}</td></tr>` : ""}
      <tr><td>\u{1F4A7} Humidit\xE9</td><td>${round2(c.rh)} % (${dewTxt})</td></tr>
      <tr><td>\u{1F32C}\uFE0F Vent</td><td>${round2(c.ws)} km/h en journ\xE9e (${windLabel(c.ws)})</td></tr>
      ${c.sn > 0.02 ? `<tr><td>\u2744\uFE0F Jours de neige</td><td>${Math.max(1, round2(c.sn * wt.n))} par mois</td></tr>` : ""}
    </table>
    ${warns.map((w) => `<p class="vy-warn">${esc(w)}</p>`).join("")}
    ${d.types.includes("p") ? `<section class="vy-sec"><h3 class="vy-h3">\u{1F3D6}\uFE0F Se baigner</h3>
      ${c.sst != null ? `<p><strong>${esc(cap2(swimLabel(c.sst)))}</strong> : mer \xE0 ${round2(c.sst)}\xB0 en moyenne ${esc(monthsLabel(ui2.months))}.</p>` : `<p>Pas de mesure de la mer pour ce lieu.</p>`}
      ${seaRisks(d, wt).map(([t, src2]) => `<p class="vy-warn">${esc(t)} <small>(source : ${esc(src2)})</small></p>`).join("")}
      <p class="hint">Partout : se baigner face aux postes de secours et suivre les drapeaux (vert : baignade surveill\xE9e ; jaune : prudence ; rouge : interdite). Prise dans un courant, nager parall\xE8lement \xE0 la plage pour en sortir (National Weather Service, \xC9tats-Unis).</p></section>` : ""}
    <h3 class="vy-h3">Mois par mois</h3>
    ${monthTable(d, wt)}
    ${bookBlock(d)}
    ${elsewhere.length ? `<section class="vy-sec vy-sec--else"><h3 class="vy-h3">Ailleurs ${esc(d.cc === "US" ? "aux \xC9tats-Unis" : `\xB7 ${country2(d.cc).name}`)} \xE0 la m\xEAme saison</h3><ul>${elsewhere.map(({ o, c: oc }) => `<li><button class="linkish" data-vy-open="${esc(o.id)}"><b>${esc(o.name)}</b></button> (${esc(o.sit)}) : ${round2(oc.tx)}\xB0 / ${round2(oc.tn)}\xB0, pluie ${rainLabel(rdEff(oc))}${o.types.includes("p") && oc.sst != null ? `, mer ${round2(oc.sst)}\xB0` : ""}</li>`).join("")}</ul></section>` : ""}
    ${safetyBlock(d)}
    ${visaBlock(d)}
    ${driveBlock(d)}
    <section class="vy-sec"><h3 class="vy-h3">Le d\xE9tail sur les sites sp\xE9cialis\xE9s</h3>
      ${SITES2.map(([n, s, q2]) => `<a class="vy-site" href="${esc(searchUrl(q2, d.name))}" target="_blank" rel="noopener"><span><b>${esc(n)}</b><small>${esc(s)}</small></span>\u2197</a>`).join("")}
    </section>
    <p class="hint">M\xE9t\xE9o : normales 1991-2020 de la r\xE9analyse ERA5 (Copernicus, ECMWF), via Open-Meteo, licence CC BY 4.0 ; moyennes sur une maille d'environ 25 km, donc un peu liss\xE9es en montagne et sur les petites \xEEles (souvent 1 \xE0 3\xB0 de moins que sur la plage). Heures de soleil : estimation tir\xE9e du rayonnement, plut\xF4t optimiste sous les tropiques. Mer : ERA5, moyennes 2025-2026.</p>
  </article>`;
  }
  function renderOu() {
    if (ui2.detail) return renderDetail(ui2.detail);
    return `${renderForm()}${renderList()}`;
  }
  var VALISE = [
    { sec: "Avant de partir", todo: true, items: [
      ["t-checkin", "Enregistrement en ligne", "24 \xE0 48 h avant le vol"],
      ["t-cles", "Donner un double des cl\xE9s \xE0 quelqu'un"],
      ["t-passeport", "V\xE9rifier la validit\xE9 du passeport", "souvent 6 mois apr\xE8s le retour"],
      ["t-visa", "Visa ou autorisation \xE9lectronique si besoin", "voir la fiche du pays"],
      ["t-assurance", "Assurance voyage et sant\xE9"],
      ["t-banque", "Carte bancaire activ\xE9e pour l'\xE9tranger"],
      ["t-hors-ligne", "Billets et cartes hors ligne dans le t\xE9l\xE9phone"],
      ["t-maison", "Frigo vid\xE9, poubelles sorties, plantes arros\xE9es"],
      ["t-debrancher", "Appareils d\xE9branch\xE9s, fen\xEAtres ferm\xE9es"],
      ["t-mail", "R\xE9ponse automatique des e-mails"],
      ["t-etiquettes", "\xC9tiquettes de bagage pos\xE9es", "nom et num\xE9ro de t\xE9l\xE9phone, sur chaque bagage"]
    ] },
    { sec: "Papiers et argent", items: [
      ["passeport", "Passeport"],
      ["identite", "Pi\xE8ce d'identit\xE9"],
      ["cb", "Carte bancaire et une carte de secours"],
      ["liquide", "Un peu de liquide"],
      ["billets", "Cartes d'embarquement"],
      ["permis", "Permis de conduire (et permis international)"],
      ["copie", "Copie du passeport", "photo dans le t\xE9l\xE9phone"]
    ] },
    { sec: "Cl\xE9s", items: [["cles-maison", "Cl\xE9s de la maison"], ["cles-autres", "Cl\xE9s des autres lieux", "bureau, voiture, chez quelqu'un\u2026"]] },
    { sec: "\xC9lectronique", items: [
      ["tel", "T\xE9l\xE9phone et chargeur"],
      ["ordi", "Ordinateur et chargeur"],
      ["batterie", "Batterie externe", "en cabine seulement, jamais en soute", true],
      ["airtag", "AirTag (ou autre traceur) dans chaque bagage", "pour retrouver une valise \xE9gar\xE9e"],
      ["adaptateur", "Adaptateur de prise"],
      ["ecouteurs", "\xC9couteurs"]
    ] },
    { sec: "Toilette et sant\xE9", items: [
      ["lunettes", "Lunettes"],
      ["lunettes-soleil", "Lunettes de soleil"],
      ["medicaments", "M\xE9dicaments habituels et ordonnance"],
      ["toilette", "Produits de toilette", "liquides en cabine : 100 ml maximum par flacon"],
      ["solaire", "Cr\xE8me solaire"],
      ["brosse", "Brosse \xE0 dents"],
      ["dentifrice", "Dentifrice"],
      ["brosse-cheveux", "Brosse \xE0 cheveux"],
      ["antimoustique", "Anti-moustique", "en spray de 100 ml maximum en cabine"]
    ] },
    { sec: "V\xEAtements", items: [
      ["vetements", "V\xEAtements"],
      ["sous-vetements", "Sous-v\xEAtements"],
      ["maillot", "Maillot de bain"],
      ["tongs", "Tongs"],
      ["chapeau", "Chapeau"],
      ["pyjama", "Pyjama"],
      ["chaussures", "Chaussures de marche"],
      ["pull", "Un pull ou une veste pour l'avion"]
    ] },
    { sec: "Kit 24 h si la valise est perdue", items: [
      ["k-change", "Sous-v\xEAtements et un haut de rechange", "en cabine : sac \xE0 dos ou sac \xE0 main", true],
      ["k-medoc", "M\xE9dicaments pour 24 h au moins", "en cabine", true],
      ["k-chargeur", "Chargeur de t\xE9l\xE9phone", "en cabine", true],
      ["k-lunettes", "Lentilles ou lunettes de rechange", "en cabine", true],
      ["k-trousse", "Mini trousse : brosse \xE0 dents, dentifrice, d\xE9odorant", "flacons de 100 ml maximum", true],
      ["k-copies", "Copies des papiers", "passeport, r\xE9servations, assurance", true]
    ] },
    { sec: "Confort du vol", items: [
      ["gourde", "Gourde vide", "\xE0 remplir apr\xE8s la s\xE9curit\xE9"],
      ["lecture", "De la lecture", "livre, liseuse ou magazines"],
      ["chewing", "Chewing-gum", "pour les oreilles au d\xE9collage et \xE0 l'atterrissage"],
      ["piquenique", "Pique-nique sans gluten pour le trajet", "en cabine ; le solide passe la s\xE9curit\xE9, pas les liquides", true],
      ["masque", "Masque et bouchons d'oreilles"],
      ["stylo", "Un stylo", "pour les formulaires d'arriv\xE9e"]
    ] }
  ];
  var BAGS2 = [["v", "\u{1F9F3}", "valise"], ["d", "\u{1F392}", "sac \xE0 dos"], ["m", "\u{1F45C}", "sac \xE0 main"]];
  function valiseItems() {
    const v = vstate().valise;
    const hidden2 = new Set(v.hidden);
    return VALISE.map((s) => ({
      ...s,
      items: [
        ...s.items.filter(([id]) => !hidden2.has(id)).map(([id, text, note, cabinOnly]) => ({ id, text, note, cabinOnly, custom: false })),
        ...v.custom.filter((c) => c.sec === s.sec).map((c) => ({ id: c.id, text: c.text, custom: true }))
      ]
    }));
  }
  function renderValise() {
    const v = vstate().valise;
    const secs = valiseItems();
    const all = secs.flatMap((s) => s.items.map((it) => ({ it, todo: s.todo })));
    const done2 = all.filter(({ it, todo }) => todo ? v.done[it.id] : v.where[it.id]).length;
    const pct = all.length ? Math.round(done2 / all.length * 100) : 0;
    return `<section class="vy-valise">
    <h2 class="section-title">Partir sans rien oublier</h2>
    <div class="vy-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${done2}"><span style="width:${pct}%"></span></div>
    <p class="hint">${done2} sur ${all.length} \xB7 touche o\xF9 tu ranges chaque chose : \u{1F9F3} valise, \u{1F392} sac \xE0 dos, \u{1F45C} sac \xE0 main. La liste reste sur ce t\xE9l\xE9phone.</p>
    ${secs.map((s) => `<h3 class="vy-h3">${esc(s.sec)}</h3><div class="vy-cl">${s.items.map((it) => {
      const isDone = s.todo ? !!v.done[it.id] : !!v.where[it.id];
      return `<div class="vy-it${isDone ? " is-done" : ""}"><span class="vy-it__t">${esc(it.text)}${it.note ? `<small>${it.cabinOnly ? "\u26A0\uFE0F " : ""}${esc(it.note)}</small>` : ""}</span>
        ${s.todo ? `<button class="vy-bx vy-bx--todo${isDone ? " is-on" : ""}" data-vy-todo="${esc(it.id)}" aria-pressed="${isDone}">${isDone ? "\u2713 fait" : "\xE0 faire"}</button>` : BAGS2.map(([k, icon, label]) => {
        const off2 = it.cabinOnly && k === "v";
        const on2 = v.where[it.id] === k;
        return `<button class="vy-bx${on2 ? " is-on" : ""}" data-vy-bag="${esc(it.id)}" data-k="${k}" aria-pressed="${on2}" aria-label="${esc(it.text)} : ${label}"${off2 ? " disabled" : ""}>${icon}</button>`;
      }).join("")}
        <button class="vy-del" data-vy-del="${esc(it.id)}" data-custom="${it.custom ? 1 : 0}" aria-label="Retirer \xAB ${esc(it.text)} \xBB de ma liste">\xD7</button></div>`;
    }).join("")}</div>`).join("")}
    ${ui2.adding ? `<form class="vy-add" data-vy-addform>
        <label><span>Ce que je veux ajouter</span><input name="text" maxlength="120" required autocomplete="off"></label>
        <label><span>Dans quelle partie</span><select name="sec">${VALISE.map((s) => `<option>${esc(s.sec)}</option>`).join("")}</select></label>
        <div class="vy-add__btns"><button class="btn btn--primary btn--small" type="submit">Ajouter</button><button class="btn btn--small" type="button" data-vy-addcancel>Annuler</button></div>
      </form>` : `<button class="vy-addbtn" data-vy-add>\uFF0B Ajouter un \xE9l\xE9ment</button>`}
    <div class="vy-reset">
      <button class="btn btn--small" data-vy-reset>\u21BA Tout d\xE9cocher pour le prochain voyage</button>
      ${v.hidden.length ? `<button class="btn btn--small" data-vy-restore>Remettre les ${v.hidden.length} \xE9l\xE9ment${v.hidden.length > 1 ? "s" : ""} retir\xE9${v.hidden.length > 1 ? "s" : ""}</button>` : ""}
    </div>
  </section>`;
  }
  function renderVoyage() {
    if (!voyageReady() && ui2.tab === "ou") return `<div class="vy-tabs">${tabs()}</div><p class="lede" id="vy-loading">Chargement des destinations\u2026</p>`;
    return `<div class="vy-tabs">${tabs()}</div><div id="vy-body">${ui2.tab === "ou" ? renderOu() : renderValise()}</div>`;
  }
  function tabs() {
    return [["ou", "O\xF9 partir ?"], ["valise", "Ma valise"]].map(([k, l]) => `<button class="vy-tab${ui2.tab === k ? " is-on" : ""}" data-vy-tab="${k}" aria-pressed="${ui2.tab === k}">${l}</button>`).join("");
  }
  function bindVoyage(root, redraw) {
    const body = () => root.querySelector("#vy-body");
    const refresh2 = (scrollTop = false) => {
      const el = body();
      if (!el) {
        redraw();
        return;
      }
      el.innerHTML = ui2.tab === "ou" ? renderOu() : renderValise();
      root.querySelectorAll(".vy-tab").forEach((b) => {
        const on2 = b.dataset.vyTab === ui2.tab;
        b.classList.toggle("is-on", on2);
        b.setAttribute("aria-pressed", on2);
      });
      if (scrollTop) root.querySelector(".vy-tabs")?.scrollIntoView({ block: "start" });
    };
    const refreshList = () => {
      const el = root.querySelector(".vy-results");
      if (el) el.outerHTML = renderList();
      else refresh2();
    };
    if (!voyageReady()) {
      loadVoyage().then(() => redraw()).catch(() => {
        const el = root.querySelector("#vy-loading");
        if (el) el.textContent = "Les destinations n'ont pas pu se charger. Connecte-toi une fois \xE0 Internet, puis rouvre la rubrique.";
      });
    }
    root.onclick = (e) => {
      const t = e.target.closest("button, summary");
      if (!t) return;
      const v = vstate();
      if (t.dataset.vyTab) {
        ui2.tab = t.dataset.vyTab;
        if (ui2.tab === "ou" && !voyageReady()) {
          redraw();
          return;
        }
        refresh2();
        return;
      }
      if (t.dataset.vyMonth != null) {
        const m = Number(t.dataset.vyMonth);
        if (ui2.months.includes(m)) {
          if (ui2.months.length > 1) ui2.months = ui2.months.filter((x) => x !== m);
        } else ui2.months = [...ui2.months, m];
        root.querySelectorAll("[data-vy-month]").forEach((b) => {
          const on2 = ui2.months.includes(Number(b.dataset.vyMonth));
          b.classList.toggle("is-on", on2);
          b.setAttribute("aria-pressed", on2);
        });
        refreshList();
        return;
      }
      if (t.dataset.vySet) {
        const k = t.dataset.vySet, val = t.dataset.v;
        ui2[k] = ["vol", "budget"].includes(k) ? Number(val) : val;
        if (k === "envie" || k === "zone") {
          const f = root.querySelector(".vy-form");
          if (f) f.outerHTML = renderForm();
          refreshList();
          if (val === "autre") root.querySelector("[data-vy-q]")?.focus();
          return;
        }
        t.parentElement.querySelectorAll(".chip").forEach((b) => {
          const on2 = b === t;
          b.classList.toggle("is-on", on2);
          b.setAttribute("aria-pressed", on2);
        });
        refreshList();
        return;
      }
      if (t.dataset.vyOpen) {
        ui2.detail = t.dataset.vyOpen;
        refresh2(true);
        return;
      }
      if (t.hasAttribute("data-vy-back")) {
        ui2.detail = null;
        refresh2(true);
        return;
      }
      if (t.tagName === "SUMMARY") {
        const fold = t.parentElement.dataset.vyFold;
        if (fold) {
          e.preventDefault();
          ui2[fold] = !ui2[fold];
          refreshList();
        }
        return;
      }
      if (t.dataset.vyTodo) {
        v.valise.done[t.dataset.vyTodo] = !v.valise.done[t.dataset.vyTodo];
        if (!v.valise.done[t.dataset.vyTodo]) delete v.valise.done[t.dataset.vyTodo];
        save();
        refresh2();
        return;
      }
      if (t.dataset.vyBag) {
        const id = t.dataset.vyBag;
        if (v.valise.where[id] === t.dataset.k) delete v.valise.where[id];
        else v.valise.where[id] = t.dataset.k;
        save();
        refresh2();
        return;
      }
      if (t.dataset.vyDel) {
        const id = t.dataset.vyDel, snap = JSON.stringify(v.valise);
        if (t.dataset.custom === "1") v.valise.custom = v.valise.custom.filter((c) => c.id !== id);
        else if (!v.valise.hidden.includes(id)) v.valise.hidden.push(id);
        delete v.valise.where[id];
        delete v.valise.done[id];
        save();
        refresh2();
        undoToast("Retir\xE9 de la liste", () => {
          v.valise = JSON.parse(snap);
          save();
          refresh2();
        });
        return;
      }
      if (t.hasAttribute("data-vy-add")) {
        ui2.adding = true;
        refresh2();
        root.querySelector(".vy-add input")?.focus();
        return;
      }
      if (t.hasAttribute("data-vy-addcancel")) {
        ui2.adding = false;
        refresh2();
        return;
      }
      if (t.hasAttribute("data-vy-reset")) {
        if (!confirm("Tout d\xE9cocher pour le prochain voyage ? Tes ajouts restent dans la liste.")) return;
        v.valise.done = {};
        v.valise.where = {};
        save();
        refresh2();
        return;
      }
      if (t.hasAttribute("data-vy-restore")) {
        v.valise.hidden = [];
        save();
        refresh2();
        return;
      }
    };
    root.onsubmit = (e) => {
      const f = e.target.closest("[data-vy-addform]");
      if (!f) return;
      e.preventDefault();
      const text = f.elements.text.value.trim().slice(0, 120);
      if (!text) return;
      const v = vstate();
      v.valise.custom.push({ id: `c${Date.now().toString(36)}`, text, sec: f.elements.sec.value });
      ui2.adding = false;
      save();
      refresh2();
    };
    root.onchange = (e) => {
      const el = e.target;
      if (el.dataset.vyPref) {
        const v = vstate();
        if (el.value) v[el.dataset.vyPref] = el.value;
        else delete v[el.dataset.vyPref];
        save();
        refresh2();
        return;
      }
    };
    root.oninput = (e) => {
      if (!e.target.hasAttribute("data-vy-q")) return;
      ui2.q = e.target.value.slice(0, 60);
      refreshList();
    };
  }

  // js/app.js
  var ALL_GROUPS = ["what", "when", "service", "gf", "cuisine", "placeType", "country", "walk", "zone", "price", "trip", "inout", "who", "category", "season", "status"];
  var SEARCH = { title: "Chercher", lede: "", groups: ALL_GROUPS, match: () => true };
  var TABS = ["accueil", "chercher", "carte", "r-boussole", "carnet"];
  var CARTE = { title: "Carte", groups: [], match: () => true, mapOnly: true };
  var PARENT2 = { agenda: "accueil", yoga: "accueil" };
  var OLD = { explorer: "accueil", theatre: "r-spectacles", balades: "r-balades", local: "r-quartier", "r-cuisiner": "accueil", boussole: "r-boussole", "r-yoga": "yoga" };
  var filters = {};
  var current2 = "accueil";
  var cfg = null;
  var main = document.getElementById("main");
  var filtersOf = (route) => filters[route] ||= route === "carte" ? { ...initialFilters(), view: "map" } : initialFilters();
  var tabPlaces = (c) => allPlaces().filter(c.match);
  function focusKey(el) {
    if (!el || el === document.body || !main.contains(el)) return null;
    for (const a of el.attributes) if (a.name.startsWith("data-") || a.name === "id") return `[${a.name}="${CSS.escape(a.value)}"]`;
    return null;
  }
  function render(route = current2) {
    const same = (OLD[route] || route) === current2;
    const y = window.scrollY, key = same ? focusKey(document.activeElement) : null;
    renderPage(route);
    if (!same) return;
    window.scrollTo(0, y);
    requestAnimationFrame(() => {
      window.scrollTo(0, y);
      if (key) main.querySelector(key)?.focus({ preventScroll: true });
    });
  }
  function renderPage(route = current2) {
    setBackTarget(backEntry());
    drawPage(route);
    const r = OLD[route] || route;
    if (!main.querySelector(".rubstrip") && (backEntry() || PARENT2[r])) main.insertAdjacentHTML("afterbegin", `<nav class="backbar" aria-label="Retour">${renderBackButton(!!PARENT2[r])}</nav>`);
  }
  function drawPage(route) {
    if (OLD[route]) route = OLD[route];
    if (route === "r-quartier") {
      Object.assign(filtersOf("chercher"), { ...initialFilters(), walk: "15", openNow: true });
      route = "chercher";
      history.replaceState(history.state, "", "#chercher");
    }
    if (route === "r-fetes") {
      setAgendaFilter("fetes");
      route = "agenda";
      history.replaceState(history.state, "", "#agenda");
    }
    if (route.startsWith("r-") && MERGED[route.slice(2)]) {
      const from = route.slice(2);
      route = `r-${MERGED[from]}`;
      if (from === "comedies-musicales") filtersOf(route).placeType = "Com\xE9die musicale";
      history.replaceState(history.state, "", `#${route}`);
    }
    if (!TABS.includes(route) && !PARENT2[route] && !(route.startsWith("r-") && rubrique(route.slice(2)))) route = "accueil";
    current2 = route;
    const tab = TABS.includes(route) ? route : route.startsWith("r-") ? "accueil" : PARENT2[route] || route;
    document.querySelectorAll(".tabbar__item").forEach((b) => {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    cfg = null;
    main.onclick = main.oninput = main.onchange = main.onsubmit = null;
    if (route === "yoga") {
      main.innerHTML = renderRubStrip("yoga") + renderYoga();
      revealCurrent(main);
      bindYoga(main, () => render("yoga"));
      return;
    }
    if (route === "carnet") {
      main.innerHTML = renderCarnet();
      bindCarnet(main, () => render("carnet"));
      hydrateThumbs(main);
      main.querySelectorAll("[data-fav-go]").forEach((b) => b.onclick = () => {
        const key = b.dataset.favKind === "wish" ? "wish" : "fav";
        if (b.dataset.favGo === "map") {
          filters.carte = { ...initialFilters(), view: "map", [key]: true };
          return go("carte");
        }
        filters.chercher = { ...initialFilters(), [key]: true, view: "list" };
        go("chercher");
      });
      return;
    }
    if (route === "agenda") {
      main.innerHTML = renderAgendaPage();
      bindAgendaPage(main);
      return;
    }
    if (route === "accueil") {
      main.innerHTML = `${renderNews()}${renderIntro()}${renderBoost()}${renderShortcuts()}${renderTip()}${renderGrid()}${renderDayCard()}`;
      bindBoost(main);
      bindEnvies(main);
      bindNews(main, openEvent);
      bindTip(main);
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
    if (cfg.voyage) {
      const draw2 = () => {
        main.innerHTML = `${renderRubStrip(cfg.id)}${renderVoyage()}`;
        revealCurrent(main);
        bindVoyage(main, draw2);
      };
      draw2();
      return;
    }
    if (cfg.guide) {
      main.innerHTML = `${renderRubStrip(cfg.id)}<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}${renderGuide(cfg.guide)}`;
      revealCurrent(main);
      bindGuide(main, cfg.guide);
      return;
    }
    if (cfg.visite) {
      main.innerHTML = `${renderRubStrip(cfg.id)}<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}${renderVisite(cfg.visite)}`;
      revealCurrent(main);
      applyVf(main);
      bindVisite();
      return;
    }
    if (cfg.mapOnly) {
      main.innerHTML = `
      <h2 class="section-title">Carte</h2>
      <div id="resbar" class="resbar"></div>
      <div id="results"></div>
      <p class="result-count" id="count" aria-live="polite"></p>
      <p class="hint carte-more">Un brunch, un lieu gratuit, un quartier pr\xE9cis ? <button class="linklike" data-action="carte-to-search">Filtrer dans Chercher</button>, la carte suit les filtres.</p>`;
      renderResults();
      return;
    }
    main.innerHTML = `
    ${isRub ? renderRubStrip(cfg.id) : ""}
    ${cfg.walks ? `<div id="walks-zone">${renderWalks()}</div>` : `<h2 class="section-title">${esc(cfg.title)}</h2>${cfg.lede ? `<p class="lede">${esc(cfg.lede)}</p>` : ""}`}
    ${cfg.id === "cinema" ? renderFilmSites() : ""}
    ${cfg.rituals ? renderRituals() : ""}
    ${cfg.match ? `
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
    const f = filtersOf(current2);
    const allPlacesHere = applyFilters(tabPlaces(cfg), f);
    const ex = current2 === "chercher" ? extrasFor(f) : { walks: [], events: [] };
    const counts = current2 === "chercher" ? { places: allPlacesHere.length, walks: ex.walks.length, events: ex.events.length } : null;
    if (counts) counts.all = counts.places + counts.walks + counts.events;
    const k = f.kind || "all";
    let list2 = k === "all" || k === "places" ? allPlacesHere : [];
    const walks2 = k === "all" || k === "walks" ? ex.walks : [];
    const evs = k === "all" || k === "events" ? ex.events : [];
    if (cfg.mapOnly) f.view = "map";
    document.getElementById("resbar").innerHTML = cfg.mapOnly ? renderCarteBar(f) : renderResultsBar(f, counts);
    const total = list2.length + walks2.length + evs.length;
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
    if (!when && (f.openNow || f.walk !== "all")) {
      const dist = (p) => walkOf(p)?.min ?? travel(p)?.min ?? 999;
      list2 = [...list2].sort((a, b) => dist(a) - dist(b));
    }
    if (f.q && f.q.trim()) {
      const words = norm(f.q).split(/\s+/).filter(Boolean);
      const rel = new Map(list2.map((p) => [p.id, relevance(p, words)]));
      list2 = [...list2].sort((a, b) => rel.get(a.id) - rel.get(b.id));
    }
    if (f.openNow) {
      const unknown = applyFilters(tabPlaces(cfg), { ...f, openNow: false }).filter((p) => isOpenNow(p) === null).length;
      const open = `uverte${list2.length > 1 ? "s" : ""} maintenant`;
      count.textContent = count.textContent ? `${count.textContent} o${open}` : `O${open}`;
      if (unknown) count.textContent += ` \xB7 ${unknown} autre${unknown > 1 ? "s" : ""} sans horaires pr\xE9cis, non affich\xE9e${unknown > 1 ? "s" : ""}`;
    }
    renderExtra(f.q);
    const results2 = document.getElementById("results");
    if (f.view === "map") {
      if (f.fav && f.wish && !list2.length) {
        results2.innerHTML = `<p class="empty">Ni envie ni favori ici pour l'instant : touche \xAB \u2661 Envie de tester \xBB ou \xAB \u2665 Favori \xBB sur une fiche.</p>`;
        return;
      }
      if (f.fav && !list2.length) {
        results2.innerHTML = `<p class="empty">Aucun favori ici pour l'instant. Un lieu devient favori (c\u0153ur rouge) quand tu le notes 4 ou 5 \xE9toiles apr\xE8s \xAB J'y suis all\xE9e \xBB, ou avec \xAB \u2665 Favori \xBB sur sa fiche.</p>`;
        return;
      }
      if (f.wish && !list2.length) {
        results2.innerHTML = `<p class="empty">Aucune envie ici pour l'instant. Ouvre une fiche et touche \xAB \u2661 Envie de tester \xBB : un c\u0153ur bleu appara\xEEtra sur cette carte.</p>`;
        return;
      }
      results2.innerHTML = `<div class="bigmap" id="bigmap"></div>`;
      renderMapView(document.getElementById("bigmap"), list2, (id) => openDetail(id, onChange2), {
        // Carte, ou Chercher sans aucun filtre : on cadre sur le quartier, pas sur toute la ville.
        aroundHome: (current2 === "chercher" || current2 === "carte") && !f.fav && !f.wish && (cfg.mapOnly || list2.length === tabPlaces(cfg).length)
      });
      if (cfg.mapOnly) {
        const n = list2.length, s = n > 1 ? "s" : "";
        count.textContent = f.openNow ? `${n} lieu${n > 1 ? "x" : ""} ouvert${s} maintenant${f.fav && f.wish ? " parmi tes envies et favoris" : f.fav ? " parmi tes favoris" : f.wish ? " parmi tes envies" : ""} (seuls ceux aux horaires connus)` : f.fav && f.wish ? `${n} envie${s} et favori${s}` : f.fav ? `${n} favori${s}` : f.wish ? `${n} envie${s}` : "";
      }
      const off2 = list2.length - list2.filter((p) => p.pins?.length).length;
      if (off2) count.textContent += `${count.textContent ? " \xB7 " : ""}${off2} sans adresse fixe (en ligne ou lieu variable)${cfg.mapOnly ? ", \xE0 retrouver dans Chercher" : `, visible${off2 > 1 ? "s" : ""} en mode Liste`}`;
      return;
    }
    results2.innerHTML = `<p class="add-hint">Une adresse manque ? <button class="linklike" data-action="add-place">L'ajouter</button></p>`;
    const walkFirst = (f.whats || []).includes("balade") || k === "walks";
    const exHtml = (arr) => arr.length ? `<ul class="cards">${arr.join("")}</ul>` : "";
    if (!walkFirst) results2.insertAdjacentHTML("afterbegin", exHtml(walks2.map(walkCard)));
    const closing = f.openNow && !when ? (p) => {
      const c = closesAt(p);
      return c ? `<span class="badge badge--gfopt">${c === "24 h/24" ? "Ouvert 24 h/24" : `Ouvert \xB7 ferme \xE0 ${esc(c)}`}</span>` : "";
    } : null;
    results2.insertAdjacentHTML("afterbegin", list2.length || !total ? renderCards(list2, closing || (when ? (p) => {
      const a = when.get(p.id);
      return a.level === "open" ? `<span class="badge badge--gfopt">Ouvert \xE0 ce moment-l\xE0</span>` : a.level === "likely" ? `<span class="badge">Sans doute ouvert${a.why ? ` : ${a.why}` : ""}</span>` : `<span class="badge badge--confirm">Horaires \xE0 v\xE9rifier</span>`;
    } : null)) : "");
    if (walkFirst) results2.insertAdjacentHTML("afterbegin", exHtml(walks2.map(walkCard)));
    const typeHit = f.q && f.q.trim() && list2.length && relevance(list2[0], norm(f.q).split(/\s+/).filter(Boolean)) === 0;
    if (typeHit) results2.insertAdjacentHTML("beforeend", exHtml(evs.map((e) => eventCard(e, f.day))));
    else results2.insertAdjacentHTML("afterbegin", exHtml(evs.map((e) => eventCard(e, f.day))));
    if (current2 === "chercher" && (f.whats || []).includes("cinema")) results2.insertAdjacentHTML("afterbegin", renderFilmSites(true));
    hydrateThumbs(results2);
  }
  var norm6 = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function renderExtra(q2) {
    const box = document.getElementById("extra");
    if (!box) return;
    const words = norm6(q2).split(/\s+/).filter(Boolean);
    const f = filtersOf(current2);
    const day3 = f.day && f.day !== "all";
    if (current2 !== "chercher" || !words.length) {
      box.innerHTML = "";
      return;
    }
    const hit = (txt) => words.every((w) => norm6(txt).includes(w));
    const rits = words.length ? (ref.rituals || []).filter((r) => hit([r.name, r.desc].join(" "))).slice(0, 4) : [];
    const rubs = words.length ? RUBRIQUES.filter((r) => hit(`${r.title} ${r.kw || ""}`)) : [];
    const cards2 = words.length ? searchCards(q2).slice(0, 6) : [];
    const block = (title, items) => items ? `<div class="extra__block"><div class="filter-group__label">${title}</div><div class="extra__row">${items}</div></div>` : "";
    box.innerHTML = block("Rubriques", rubs.map((r) => `<a class="chip" href="${r.href || `#r-${r.id}`}">${esc(r.title)}</a>`).join(" ")) + block("Anglais", cards2.map((c) => `<button class="pick" data-en-open="${esc(c.id)}"><span class="pick__name">${esc(c.expr)}</span><span class="pick__meta">${esc(c.level)}</span></button>`).join("")) + block("F\xEAtes & rituels", rits.map((r) => `<button class="pick" data-ritual="${esc(r.id)}"><span class="pick__name">${esc(r.name)}</span><span class="pick__meta">${esc(r.when)}</span></button>`).join(""));
  }
  function refreshFilters() {
    const zone = document.getElementById("filter-zone");
    if (zone) zone.innerHTML = renderFilters(filtersOf(current2), cfg.groups, tabPlaces(cfg));
    renderResults();
  }
  function onChange2() {
    if (current2 === "carnet") return render("carnet");
    if (!cfg?.match) return;
    const y = window.scrollY;
    renderResults();
    window.scrollTo(0, y);
    requestAnimationFrame(() => window.scrollTo(0, y));
  }
  function openRitual(id) {
    const sheet5 = document.getElementById("sheet");
    sheet5.innerHTML = `<div class="sheet__inner"><button class="sheet__close" data-close aria-label="Fermer">\xD7</button>${ritualSheet(id)}</div>`;
    sheet5.onclick = (e) => {
      if (e.target === sheet5 || e.target.closest("[data-close]")) return sheet5.close();
      const ev = e.target.closest("[data-event]");
      if (ev) return openEvent(ev.dataset.event, () => openRitual(id));
      const pl = e.target.closest("[data-open]");
      if (pl) return openDetail(pl.dataset.open, onChange2);
    };
    if (!sheet5.open) sheet5.showModal();
  }
  function go(route) {
    if (location.hash.slice(1) === route) {
      render(route);
      window.scrollTo({ top: 0 });
    } else location.hash = route;
  }
  var HIST_KEY = "iloveny.hist";
  var TAB_LABEL = { accueil: "Accueil", chercher: "Chercher", carte: "Carte", carnet: "Mon Carnet", agenda: "Agenda", yoga: "Yoga" };
  function routeLabel(r) {
    r = OLD[r] || r;
    if (TAB_LABEL[r]) return TAB_LABEL[r];
    const rub2 = r.startsWith("r-") && (rubrique(r.slice(2)) || rubrique(MERGED[r.slice(2)]));
    return rub2 ? rub2.title : "Retour";
  }
  var hist = [];
  try {
    hist = JSON.parse(sessionStorage.getItem(HIST_KEY) || "[]");
  } catch {
    hist = [];
  }
  var pos = history.state && typeof history.state.i === "number" ? history.state.i : 0;
  if (!history.state || typeof history.state.i !== "number") {
    hist = [];
    history.replaceState({ i: 0 }, "", location.href);
  }
  var startRoute = location.hash.slice(1) || "accueil";
  if (!hist[pos] || hist[pos].r !== startRoute) hist[pos] = { r: startRoute, y: 0, root: true };
  var saveHist = () => {
    try {
      sessionStorage.setItem(HIST_KEY, JSON.stringify(hist));
    } catch {
    }
  };
  var nextIsRoot = false;
  function backEntry() {
    const here = hist[pos], prev = pos > 0 ? hist[pos - 1] : null;
    if (!here || here.root || !prev) return null;
    if ((OLD[here.r] || here.r) === "accueil") return null;
    return { label: routeLabel(prev.r) };
  }
  function goBack() {
    if (backEntry()) history.back();
    else go("accueil");
  }
  window.addEventListener("hashchange", () => {
    closeSheets();
    const r = location.hash.slice(1) || "accueil";
    if (hist[pos]) hist[pos].y = lastY;
    const st2 = history.state;
    let y = 0;
    if (st2 && typeof st2.i === "number" && hist[st2.i]) {
      pos = st2.i;
      hist[pos].r = r;
      y = hist[pos].y || 0;
    } else {
      pos += 1;
      hist.length = pos;
      hist[pos] = { r, y: 0, root: nextIsRoot };
      history.replaceState({ i: pos }, "", location.href);
    }
    nextIsRoot = false;
    saveHist();
    renderPage(r);
    window.scrollTo(0, y);
    if (y) {
      requestAnimationFrame(() => window.scrollTo(0, y));
      setTimeout(() => window.scrollTo(0, y), 250);
    }
  });
  if (navigator.standalone || window.matchMedia?.("(display-mode: standalone)").matches) {
    let sx = null, sy = 0;
    document.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      sx = e.touches.length === 1 && t.clientX < 24 && !document.querySelector("dialog[open]") && !e.target.closest?.(".leaflet-container") ? t.clientX : null;
      sy = t.clientY;
    }, { passive: true });
    document.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      sx = null;
      if (dx > 70 && dy < 50 && backEntry()) history.back();
    }, { passive: true });
  }
  var lastY = 0;
  window.addEventListener("scroll", () => {
    lastY = window.scrollY;
  }, { passive: true });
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
  document.querySelector(".masthead__home")?.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    closeSheets();
    go("accueil");
  });
  document.querySelector(".tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    nextIsRoot = location.hash.slice(1) !== b.dataset.tab;
    go(b.dataset.tab);
  });
  main.addEventListener("click", (e) => {
    if (e.target.closest("[data-goback]")) return goBack();
    const mf = e.target.closest("[data-more-filters]");
    if (mf && cfg?.match) {
      filtersOf(current2).moreOpen = !mf.parentElement.open;
      return;
    }
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.open) return openDetail(t.dataset.open, onChange2);
    if (t.dataset.ritual) return openRitual(t.dataset.ritual);
    if (t.dataset.enOpen) {
      focusCard(t.dataset.enOpen);
      return go("r-anglais");
    }
    if (t.dataset.walkOpen) return openWalk(t.dataset.walkOpen, (id) => openDetail(id, onChange2));
    if (t.dataset.event && (current2 === "chercher" || cfg?.visite)) return openEvent(t.dataset.event);
    if (t.dataset.action === "add-place") return openForm(null, (id) => {
      onChange2();
      if (id) openDetail(id, onChange2);
    });
    if (handleWalkClick(t, () => {
      document.getElementById("walks-zone").innerHTML = renderWalks();
    }, (id) => openDetail(id, onChange2))) return;
    if (!cfg?.match) return;
    const f = filtersOf(current2);
    if (t.dataset.filter) {
      const g = t.dataset.filter, v = t.dataset.value;
      f[g] = f[g] === v && v !== "all" ? t.dataset.off || "all" : v;
      if (g === "day" && f.day === "all") f.mom = "all";
      if (g === "day") f.openNow = false;
      if (g === "zone" && v === "all") f.walk = "all";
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
      Object.assign(f, { openNow: !f.openNow, day: "all", mom: "all" });
      return refreshFilters();
    }
    if (t.dataset.start === "reset") {
      setStart(null);
      return refreshFilters();
    }
    if (t.dataset.start === "here") {
      t.disabled = true;
      t.textContent = "Je cherche\u2026";
      const fail = (msg) => {
        toast(msg, 5e3);
        refreshFilters();
      };
      if (!navigator.geolocation) return fail("La position n'est pas disponible sur ce t\xE9l\xE9phone.");
      navigator.geolocation.getCurrentPosition((pos2) => {
        if (!setStart({ lat: pos2.coords.latitude, lng: pos2.coords.longitude })) return fail("Tu n'es pas \xE0 New York : recommence une fois chez toi.");
        toast("C'est not\xE9, sur ce t\xE9l\xE9phone seulement.");
        refreshFilters();
      }, () => fail("Position refus\xE9e ou introuvable. R\xE9glages \u203A Confidentialit\xE9 \u203A Service de localisation \u203A Safari."), { enableHighAccuracy: true, timeout: 1e4 });
      return;
    }
    if (t.dataset.clear) {
      const k = t.dataset.clear, init = initialFilters();
      if (k === "day") Object.assign(f, { day: "all", mom: "all" });
      else f[k] = init[k];
      return refreshFilters();
    }
    if (t.dataset.price) {
      const n = Number(t.dataset.price);
      f.prices = (f.prices || []).includes(n) ? f.prices.filter((x) => x !== n) : [...f.prices || [], n];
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
        return refreshFilters();
      // v2.60.1 : Envies et Favoris sont des bascules indépendantes (l'un, l'autre ou les deux).
      case "fav-map":
        f.view = "map";
        f.fav = !f.fav;
        return refreshFilters();
      case "wish-map":
        f.view = "map";
        f.wish = !f.wish;
        return refreshFilters();
      case "carte-all":
        f.fav = false;
        f.wish = false;
        f.reco = false;
        return refreshFilters();
      case "carte-to-search":
        filters.chercher = { ...initialFilters(), view: "map", fav: f.fav, wish: f.wish, openNow: f.openNow };
        return go("chercher");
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
      filtersOf(current2).unsure = e.target.checked;
      refreshFilters();
    }
  });
  main.addEventListener("input", (e) => {
    if (e.target.id === "search" && cfg?.match) {
      filtersOf(current2).q = e.target.value;
      renderResults();
    }
  });
  (async function start2() {
    askPersistence();
    mountHelpButton();
    setupRowFades();
    try {
      await loadReference();
    } catch {
      main.innerHTML = `<p class="empty">Impossible de charger le guide. V\xE9rifie la connexion pour le premier lancement.</p>`;
      return;
    }
    migrateHearts();
    retireAutoHearts();
    render(location.hash.slice(1) || "accueil");
    checkQuota();
    setupUpdates();
  })();
})();
