#!/usr/bin/env python3
"""Fiches r1352-r1417 : cafés et tables le long des balades, adresses d'East Harlem, ateliers et lieux de rencontre.
Données : tools/adresses_2026_12_24.json. Google Maps du 24 déc. 2026 (ouvert, note, horaires habituels, places
dehors), sites officiels et menus pour le sans gluten, trajet à pied contrôlé contre js/zones.js.
Écrit aussi ce que sert chaque lieu (tools/services.json) et ajoute les pauses des balades
(tools/walks_pauses.json, étiquettes dans « labels »). Relançable. À lancer avant tools/build.py et tools/walks.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from practical import fmt_week  # noqa: E402
from perles_quartiers_2026_12_20 import week, maps, SEL  # noqa: E402
from pauses_2026_12_23 import decode, project  # noqa: E402

DAY = "24 déc. 2026"
FIRST = 1352
GF = {"na": "", "options": "Options GF", "100": "100 % GF"}
SERVES = {"brunch": "Brunch", "café": "Café", "goûter": "Café", "déjeuner": "Resto", "verre": "Bar"}
LABELS = ["café", "brunch", "déjeuner", "goûter", "verre"]
# Pauses déjà présentes dont le moment ne suffit pas à dire ce qu'on y sert.
FIX = {"r990": ["café", "déjeuner"], "r991": ["café", "déjeuner"], "r340": ["déjeuner"]}


def flags(price):
    free, k = "🆓" in price or price == "Gratuit", price.count("$")
    return {"free": free, "min": 0 if free else k, "max": k}


def fiche(i, x):
    food = "labels" in x
    if x.get("hours"):
        hours = f"{fmt_week(week(x['hours']))} (Google Maps, horaires habituels relevés le {DAY}{' ; ' + x['hoursNote'] if x.get('hoursNote') else ''})"
    else:
        hours = x["hoursNote"]
    q = f"{x['name']} {x['address']}"
    f = dict(id=i, name=f"{x['name']} ({x['label']})", category=x.get("category", "Restaurants & Cafés"), zone=x["zone"],
             address=x["address"], hours=hours, about=x["about"], price=x["price"], priceFlags=flags(x["price"]),
             priceNote=x.get("priceNote", ""), gf=x.get("gf", "na"), gfLabel=GF[x.get("gf", "na")],
             booking=x.get("booking", "Sans réservation."), tags=x["tags"] + [SEL], url=x.get("url") or maps(q),
             rating=f"{x['r']}/5 sur Google ({x['n']} avis), relevé le {DAY}",
             verification=f"Vérifié le {DAY} sur Google Maps et le site officiel : ouvert, note, horaires (jours de fête "
                          f"repris d'un jour voisin) ; trajet à pied contrôlé contre les zones à éviter",
             sources=[maps(q)] + ([x["url"]] if x.get("url") else []), trip=x["trip"], seasons=x.get("seasons", []),
             toConfirm=False, auditNote="",
             _enrich=[x.get("cuisine"), x["type"], x.get("country"), [x["lat"], x["lng"]]])
    if food and x.get("gfNote"): f["gfNote"] = x["gfNote"]
    if x.get("access"): f["access"] = x["access"]
    if x["zone"].startswith("East Harlem"): f["_noWalk103"] = True  # à pied depuis 103 St, le chemin longe ou traverse une zone à éviter
    if x.get("out"): f.update(outdoor="terrasse", outdoorSource=f"Google Maps : places dehors (relevé le {DAY})")
    return f


def load(p): return json.loads((ROOT / p).read_text(encoding="utf-8"))


def save(p, d, indent=1): (ROOT / p).write_text(json.dumps(d, ensure_ascii=False, indent=indent) + ("\n" if indent else ""), encoding="utf-8")


if __name__ == "__main__":
    data = load("tools/adresses_2026_12_24.json")
    xp, dp, sv = load("tools/extra_places.json"), load("tools/descriptions.json"), load("tools/services.json")
    pz, bp = load("tools/walks_pauses.json"), load("tools/walks_bonsplans.json")
    walks = {w["id"]: w for w in load("data/walks.json")["walks"]}
    ids = {p["id"]: n for n, p in enumerate(xp["places"])}
    for n, x in enumerate(data):
        i = f"r{FIRST + n}"
        f = fiche(i, x)
        if i in ids: xp["places"][ids[i]] = f
        else: xp["places"].append(f)
        dp["places"][i] = x["desc"]
        if "labels" not in x: continue
        sv["places"][i] = [s for s in ("Brunch", "Café", "Resto", "Bar") if s in {SERVES[k] for k in x["labels"]}]
        w = x.get("walk")
        if not w: continue
        # La fiche remplace l'adresse relevée à part, si elle y était déjà.
        P = [p for p in pz["pauses"].get(w, []) if p.get("place") != i and p.get("name") != x["name"]]
        pts = decode(walks[w]["route"])
        d, pos = project(pts, (x["lat"], x["lng"]))
        p = {"labels": [k for k in LABELS if k in x["labels"]], "place": i}
        if x["gf"] != "na": p["gf"] = x["gf"]
        p.update(lat=x["lat"], lng=x["lng"], after=sum(project(pts, (s["lat"], s["lng"]))[1] <= pos + 1 for s in walks[w]["stops"]))
        if round(d * 1.3 / 80) >= 2: p["detour"] = round(d * 1.3 / 80)
        pz["pauses"][w] = P + [p]
        if w in bp["bonsplans"]: bp["bonsplans"][w] = [b for b in bp["bonsplans"][w] if b["place"] != i]
        print(w, x["name"], round(d), "m, après l'étape", p["after"])
    for L in pz["pauses"].values():
        for p in L:
            if p.get("place") in FIX: p["labels"] = FIX[p["place"]]
    save("tools/extra_places.json", xp); save("tools/descriptions.json", dp); save("tools/services.json", sv)
    save("tools/walks_pauses.json", pz); save("tools/walks_bonsplans.json", bp, 0)
    print(len(data), "fiches", f"r{FIRST}", "à", i)
