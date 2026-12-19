#!/usr/bin/env python3
"""
Prépare la version « autonome » de l'application, qui fonctionne aussi bien
sur GitHub Pages qu'en ouvrant index.html par double-clic (file://).

1. data/*.json -> data/*.js (les navigateurs bloquent fetch() en file://,
   mais acceptent un <script src> classique).
2. js/*.js (modules ES) -> js/app.bundle.js (script classique, un seul fichier),
   avec esbuild :  npx esbuild js/app.js --bundle --format=iife --outfile=js/app.bundle.js

Usage : python3 tools/build.py   (depuis la racine du dépôt)
"""
import json, pathlib, subprocess, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import geo_enrich

geo_enrich.main()  # cuisine, type de lieu, pays et pins de carte
import walks
walks.main()  # balades à thème
import practical
practical.main()  # à l'abri ou dehors, horaires structurés (filtres pluie et ouvert maintenant)

# Descriptifs concrets (tools/descriptions.json) ajoutés en champ « desc ».
def add_descriptions():
    root = pathlib.Path(__file__).resolve().parent.parent
    desc = json.loads((root / "tools" / "descriptions.json").read_text(encoding="utf-8"))
    for name, key, items in (("places", "places", "places"), ("walks", "walks", "walks")):
        path = root / "data" / f"{name}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        for it in data[items]:
            if it["id"] in desc[key]:
                it["desc"] = desc[key][it["id"]]
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
add_descriptions()

# Liens « expositions en cours » des musées (tools/expos.json) -> champ « expos » [{label?, url}].
def add_expos():
    root = pathlib.Path(__file__).resolve().parent.parent
    src = json.loads((root / "tools" / "expos.json").read_text(encoding="utf-8"))["places"]
    path = root / "data" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    ids = {it["id"] for it in data["places"]}
    for k in src: assert k in ids, ("expos", k)
    for it in data["places"]:
        links = src.get(it["id"])
        if links:
            assert all(l["url"].startswith("https://") for l in links), it["id"]
            it["expos"] = links
        else: it.pop("expos", None)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
add_expos()

# Ce que sert chaque lieu (tools/services.json, relevé sur Google Maps « Dining options ») -> champ « services ».
# Sans entrée explicite : valeur par défaut selon le type de lieu (un bar musical est un « Bar », etc.).
SERVICE_DEFAULTS = {"Bar à cocktails": ["Bar"], "Bar": ["Bar"], "Bar à vin": ["Bar"], "Bar musical": ["Bar"],
                    "Café": ["Café"], "Boulangerie & pâtisserie": ["Café"], "Restaurant": ["Resto"], "Comptoir & street food": ["Resto"]}
def add_services():
    root = pathlib.Path(__file__).resolve().parent.parent
    src = json.loads((root / "tools" / "services.json").read_text(encoding="utf-8"))["places"]
    path = root / "data" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    order = ["Brunch", "Café", "Resto", "Bar"]
    for it in data["places"]:
        sv = src.get(it["id"], SERVICE_DEFAULTS.get(it.get("placeType"), []))
        assert all(x in order for x in sv), (it["id"], sv)
        if sv: it["services"] = sorted(sv, key=order.index)
        else: it.pop("services", None)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
add_services()

# Événements récurrents (tools/events.json) -> data/events.json, sans le champ interne « sources ».
def build_events():
    root = pathlib.Path(__file__).resolve().parent.parent
    src = json.loads((root / "tools" / "events.json").read_text(encoding="utf-8"))
    out = []
    for e in src["events"]:
        assert e.get("desc"), f"{e['id']} : descriptif manquant"
        out.append({k: v for k, v in e.items() if k != "sources"})
    (root / "data" / "events.json").write_text(json.dumps({"events": out}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"data/events.json : {len(out)} événements")
build_events()

# Fêtes et rituels (tools/rituals.json) -> data/rituals.json, sans le champ interne « sources ».
def build_rituals():
    root = pathlib.Path(__file__).resolve().parent.parent
    src = json.loads((root / "tools" / "rituals.json").read_text(encoding="utf-8"))
    ev = {e["id"] for e in json.loads((root / "data" / "events.json").read_text(encoding="utf-8"))["events"]}
    pl = {p["id"] for p in json.loads((root / "data" / "places.json").read_text(encoding="utf-8"))["places"]}
    out = []
    for r in src["rituals"]:
        assert r.get("desc") and r.get("months"), r["id"]
        for x in r["events"]: assert x in ev, (r["id"], x)
        for x in r["places"]: assert x in pl, (r["id"], x)
        out.append({k: v for k, v in r.items() if k != "sources"})
    (root / "data" / "rituals.json").write_text(json.dumps({"rituals": out}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"data/rituals.json : {len(out)} fêtes et rituels")
build_rituals()

# Rubriques « Faire visiter New York » (tools/visite.json) -> data/visite.json, références vérifiées.
def build_visite():
    root = pathlib.Path(__file__).resolve().parent.parent
    v = json.loads((root / "tools" / "visite.json").read_text(encoding="utf-8"))
    ev = {e["id"] for e in json.loads((root / "data" / "events.json").read_text(encoding="utf-8"))["events"]}
    pl = {p["id"] for p in json.loads((root / "data" / "places.json").read_text(encoding="utf-8"))["places"]}
    wk = {w["id"] for w in json.loads((root / "data" / "walks.json").read_text(encoding="utf-8"))["walks"]}
    items = v["programme"] + v["quartiers"] + [i for s in v["saisons"] for i in s["items"]]
    for it in items:
        for x in it.get("places", []): assert x in pl, ("visite", x)
        for x in it.get("walks", []): assert x in wk, ("visite", x)
        for x in it.get("events", []): assert x in ev, ("visite", x)
    for q in v["quartiers"]:
        for s in q["src"]: assert s in v["sources"], ("visite", s)
    for x in v["archi"]: assert x in wk, ("visite archi", x)
    for grp in v.get("brownstones", {}).get("groups", []):
        for x in grp["walks"]: assert x in wk, ("visite brownstones", x)
    out = {k: val for k, val in v.items() if k != "_doc"}
    (root / "data" / "visite.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"data/visite.json : {len(v['quartiers'])} quartiers, {len(v['programme'])} jours")
build_visite()

import english
english.main()  # cartes de la rubrique « Anglais » (tools/english.txt)

import guide
guide.main()  # guide pratique bilingue pour les amis de passage (guide.html, tools/guide.json)

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "voyage"))
import build_voyage
build_voyage.main()  # rubrique Voyage : destinations, normales climatiques, avis de sécurité, visas

ROOT = pathlib.Path(__file__).resolve().parent.parent
for name in ("places", "quotes", "moods", "walks", "events", "rituals", "english", "visite", "voyage", "visas"):
    data = json.loads((ROOT / "data" / f"{name}.json").read_text(encoding="utf-8"))
    js = ("/* Fichier généré par tools/build.py à partir de data/%s.json : ne pas modifier à la main. */\n"
          "window.ILNY_DATA = window.ILNY_DATA || {};\nwindow.ILNY_DATA.%s = %s;\n"
          % (name, name, json.dumps(data, ensure_ascii=False)))
    (ROOT / "data" / f"{name}.js").write_text(js, encoding="utf-8")
    print(f"data/{name}.js écrit")

# 3. Polices intégrées en base64 : chargées même en file:// (où Chrome bloque les .woff2).
import base64
faces = [("unbounded.woff2", "200 900", "normal"), ("plusjakarta.woff2", "200 800", "normal")]
css = ["/* Généré par tools/build.py : Unbounded et Plus Jakarta Sans (SIL Open Font License 1.1, via Fontsource). */"]
for file, weight, style in faces:
    b64 = base64.b64encode((ROOT / "fonts" / file).read_bytes()).decode()
    family = "Unbounded" if file.startswith("unbounded") else "Plus Jakarta Sans"
    css.append(f'@font-face {{ font-family: "{family}"; src: url(data:font/woff2;base64,{b64}) format("woff2"); '
               f'font-weight: {weight}; font-style: {style}; font-display: swap; }}')
(ROOT / "css" / "fonts.css").write_text("\n".join(css) + "\n", encoding="utf-8")
print("css/fonts.css écrit")

cmd = ["npx", "--yes", "esbuild", "js/app.js", "--bundle", "--format=iife", "--target=safari15",
       "--outfile=js/app.bundle.js", "--legal-comments=none"]
if subprocess.run(cmd, cwd=ROOT).returncode:
    sys.exit("esbuild a échoué : installer Node.js puis relancer.")
