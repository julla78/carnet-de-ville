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
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York", serviceWorkers: "block" });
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
    await step("Tout effacer", async () => { await pg.click('[data-action="reset-filters"]', T); await pg.waitForTimeout(300); return (await cards()) > 100; });
    const pins = () => pg.$$eval("#bigmap .leaflet-marker-icon.pin", (e) => e.length);
    let p0 = 0;
    await step("vue Carte de Chercher", async () => { await pg.click('[data-action="view-map"]', T); await pg.waitForTimeout(800); p0 = await pins(); return p0 > 100; });
    await step("la carte suit les filtres", async () => { await pg.click('[data-multi="brunch"]', T); await pg.waitForTimeout(800); const p1 = await pins(); await pg.click('[data-action="reset-filters"]', T); await pg.click('[data-action="view-list"]', T); await pg.waitForTimeout(300); return p1 > 0 && p1 < p0; });
    await step("ouvrir une fiche", async () => { await pg.click("#results .card", T); await pg.waitForTimeout(500); return pg.$eval("#sheet", (d) => d.hasAttribute("open")); });
    // v2.51 : onglet Carte (à la place de l'Agenda) ; #agenda reste ouvrable depuis l'Accueil.
    await step("onglet Carte", async () => { await pg.keyboard.press("Escape"); await pg.click('.tabbar [data-tab="carte"]', T); await pg.waitForTimeout(900); return (await pins()) > 50 && (await pg.$(".zone-legend, .leaflet-control .legend, [class*=legend]")) !== null; });
    await step("Carte › Ouvert maintenant", async () => { await pg.click('[data-quick="openNow"]', T); await pg.waitForTimeout(600); const n = await pins(); await pg.click('[data-quick="openNow"]', T); return n < p0; });
    await step("ancienne adresse #agenda", async () => { await pg.goto(url.replace("#chercher", "#agenda")); await pg.waitForTimeout(800); return (await pg.$$("#agenda-page .agenda-item")).length > 5; });
    await step("lien « Tout l'agenda » à l'accueil", async () => { await pg.goto(url.replace("#chercher", "#accueil")); await pg.waitForTimeout(800); return (await pg.$('a.agenda-all[href="#agenda"]')) !== null; });
    check("aucune erreur JavaScript", !errs.length); if (errs.length) console.log("   ", [...new Set(errs)].join(" | "));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `${failed} échec(s)` : "Tout est bon.");
  process.exit(failed ? 1 : 0);
})();
