#!/usr/bin/env node
/* Test de fumée de Chercher (recherche, filtres, vue Carte, fiche), dans un Chromium normal
   puis en « vieux Safari » : on retire les fonctions absentes d'iOS 15.0-15.3
   (Object.hasOwn, Array.prototype.at, structuredClone, HTMLDialogElement).
   Bug de la v2.30.0 : sans Object.hasOwn, aucune fiche ne s'affichait.
   Usage : node tools/smoke_test.js   (Playwright requis ; sert le dossier lui-même) */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
const OLD = () => { delete Object.hasOwn; delete Array.prototype.at; delete String.prototype.at; delete window.structuredClone; delete window.HTMLDialogElement; };

(async () => {
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/index.html#chercher`;
  const browser = await chromium.launch();
  let failed = 0;
  for (const [label, init] of [["Chromium", null], ["Safari 15.0 simulé", OLD]]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York", serviceWorkers: "block", permissions: ["geolocation"], geolocation: { latitude: 40.758012, longitude: -73.985543 } });
    if (init) await ctx.addInitScript(init);
    await ctx.route(/arcgisonline|openstreetmap|fonts\.|youtube|genius/, (r) => r.abort());
    const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
    const cards = () => pg.$$eval("#results .card", (e) => e.length);
    const check = (name, ok) => { console.log(`${ok ? "OK  " : "ÉCHEC"} ${label} · ${name}`); if (!ok) failed++; };
    await pg.goto(url); await pg.waitForSelector("#search", { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(800);
    check("fiches au repos", (await cards()) > 100);
    const step = async (name, fn) => { try { check(name, await fn()); } catch (e) { check(`${name} (${e.message.split("\n")[0]})`, false); } };
    const T = { timeout: 3000 };
    await step("recherche « jazz »", async () => { await pg.fill("#search", "jazz", T); await pg.waitForTimeout(500); return (await cards()) > 0; });
    let n1 = 0;
    await step("filtre Brunch", async () => { await pg.fill("#search", "", T); await pg.click('[data-multi="brunch"]', T); await pg.waitForTimeout(300); n1 = await cards(); return n1 > 0; });
    await step("Brunch + Manhattan", async () => { await pg.click('[data-filter="zone"][data-value="b:Manhattan"]', T); await pg.waitForTimeout(300); const n2 = await cards(); return n2 > 0 && n2 <= n1; });
    // v2.110 : la marche compte depuis 96 St et 103 St ; un point personnel est arrondi, local et effaçable.
    await step("Près de chez moi, puis point personnel", async () => {
      await pg.click('[data-action="reset-filters"]', T); await pg.click('.quickrow [data-filter="walk"]', T); await pg.waitForTimeout(400);
      const n = await cards();
      await pg.click('[data-start="here"]', T); await pg.waitForSelector('[data-start="reset"]', T);
      const saved = await pg.evaluate(() => localStorage.getItem("iloveny.depart.v1"));
      const inCarnet = await pg.evaluate(() => /40\.7[0-9]+/.test(localStorage.getItem("iloveny.carnet.v1") || ""));
      const n2 = await cards();
      await pg.click('[data-start="reset"]', T); await pg.waitForTimeout(300);
      const gone = await pg.evaluate(() => localStorage.getItem("iloveny.depart.v1") === null);
      return n > 40 && n2 > 0 && saved === '{"lat":40.758,"lng":-73.986}' && !inCarnet && gone;
    });
    await step("Tout effacer", async () => { await pg.click('[data-action="reset-filters"]', T); await pg.waitForTimeout(300); return (await cards()) > 100; });
    const pins = () => pg.$$eval("#bigmap .leaflet-marker-icon.pin", (e) => e.length);
    let p0 = 0;
    await step("vue Carte de Chercher", async () => { await pg.click('[data-action="view-map"]', T); await pg.waitForTimeout(800); p0 = await pins(); return p0 > 100; });
    await step("la carte suit les filtres", async () => { await pg.click('[data-multi="brunch"]', T); await pg.waitForTimeout(800); const p1 = await pins(); await pg.click('[data-action="reset-filters"]', T); await pg.click('[data-action="view-list"]', T); await pg.waitForTimeout(300); return p1 > 0 && p1 < p0; });
    await step("ouvrir une fiche", async () => { await pg.click("#results .card", T); await pg.waitForTimeout(500); return pg.$eval("#sheet", (d) => d.hasAttribute("open")); });
    // v2.51 : onglet Carte (à la place de l'Agenda) ; #agenda reste ouvrable depuis l'Accueil.
    await step("onglet Carte", async () => { await pg.keyboard.press("Escape"); await pg.click('.tabbar [data-tab="carte"]', T); await pg.waitForTimeout(900); return (await pins()) > 50 && (await pg.$(".zone-legend, .leaflet-control .legend, [class*=legend]")) !== null; });
    await step("Carte › Ouvert maintenant", async () => { await pg.click('.quickrow [data-now]', T); await pg.waitForTimeout(600); const n = await pins(); await pg.click('.quickrow [data-now]', T); return n < p0; });
    await step("ancienne adresse #agenda", async () => { await pg.goto(url.replace("#chercher", "#agenda")); await pg.waitForTimeout(800); return (await pg.$$("#agenda-page .agenda-item")).length > 5; });
    await step("lien « Tout l'agenda » à l'accueil", async () => { await pg.goto(url.replace("#chercher", "#accueil")); await pg.waitForTimeout(800); return (await pg.$('a.agenda-all[href="#agenda"]')) !== null; });
    // v2.94 : un carnet rempli survit à la nouvelle version (rien de ce qui est enregistré ne se perd).
    await step("carnet rempli conservé après rechargement", async () => {
      await pg.evaluate(() => localStorage.setItem("iloveny.carnet.v1", JSON.stringify({ schema: 1, recos1: true, hearts2: true, recosHidden: true, recosOff: ["r091"], eventWishes: ["e036"],
        places: { r039: { fav: true, done: true, rating: 5, note: "test", photos: [], edits: {}, visits: [{ date: "2026-12-01", note: "brunch" }] }, r044: { bad: true, photos: [], edits: {}, visits: [] }, r010: { wish: true, photos: [], edits: {}, visits: [] } },
        custom: [{ id: "c-test", name: "Mon adresse test", category: "Pratique" }] })));
      await pg.goto("about:blank"); await pg.goto(url); await pg.waitForTimeout(900);
      const c = await pg.evaluate(() => JSON.parse(localStorage.getItem("iloveny.carnet.v1")));
      const kept = c.places.r039.fav && c.places.r039.done && c.places.r039.rating === 5 && c.places.r039.visits.length === 1 && c.places.r044.bad && c.places.r010.wish
        && c.recosHidden === true && c.recosOff.includes("r091") && c.eventWishes.includes("e036") && c.custom.some((x) => x.id === "c-test");
      const hiddenBad = !(await pg.$('#results [data-open="r044"]'));
      const noReco = !(await pg.$('[data-quick="reco"]')) && !(await pg.$("#results .badge--reco"));
      return kept && hiddenBad && noReco;
    });
    await step("Mon Carnet › Déconseillés", async () => { await pg.goto(url.replace("#chercher", "#carnet")); await pg.waitForTimeout(700); return !!(await pg.$('#masques-title')) && !!(await pg.$('section [data-open="r044"]')); });
    check("aucune erreur JavaScript", !errs.length); if (errs.length) console.log("   ", [...new Set(errs)].join(" | "));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `${failed} échec(s)` : "Tout est bon.");
  process.exit(failed ? 1 : 0);
})();
