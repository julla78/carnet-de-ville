#!/usr/bin/env python3
"""Perles de quartier, lot 2 : Brooklyn.
49 adresses retenues dans la liste cochable (8 écartées : Henry's End, French Louie,
Lele's Roman, La Vara, Saint Julivert, Defonte's, Wheated, Ocean View Cafe ; Brooklyn Curry Project retiré
avant la liste : ouvert seulement le samedi midi). IDs r1225-r1250 puis r1298-r1320.
Vérifié le 20 déc. 2026 sur Google Maps : ouvert, note >= 4,5, avis, coordonnées,
horaires, places dehors (type « Outdoor patio » ou sujet d'avis « outdoor seating » >= 5 avis positifs et
<= 35 % de négatifs). Semaine de Noël : Google n'affiche que les horaires de fête pour certains jours
(24-26 déc.) ; ces jours-là sont repris du jour habituel le plus proche (jeudi = mercredi, vendredi = samedi,
samedi = dimanche). Trajet à pied depuis la station la plus proche contrôlé contre js/zones.js
(3 tracés, marge 25 m) : aucun ne traverse ni ne frôle une zone.
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from perles_quartiers_2026_12_20 import H, R, P, V, BASE, NA, PEU, OPT, OUT_T, OC, maps, SEL  # noqa: E402

D = json.loads((ROOT / "tools" / "perles_brooklyn_2026_12_20.json").read_text(encoding="utf-8"))
IDS = [f"r{n}" for n in list(range(1225, 1251)) + list(range(1298, 1321))]
GF = {"na": NA, "peu": PEU, "opt": OPT}
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
FALLBACK = {"Th": "We", "Fr": "Sa", "Sa": "Su", "Tu": "Mo", "We": "Tu", "Mo": "Su", "Su": "Sa"}


def usual(maps_hours):
    """Jours marqués * (horaires de fête) : repris du jour habituel le plus proche."""
    d = {p.split(" ", 1)[0]: p.split(" ", 1)[1] for p in maps_hours.split("|")}
    for k in list(d):
        j = k
        while d[j].endswith("*"):
            j = FALLBACK[j]
            if j == k: break
        d[k] = d[j].rstrip("*")
    return "|".join(f"{k} {d[k]}" for k in ["Su"] + DAYS[:6])


def fiche(i, x):
    out = {}
    if x["out"] == "patio":
        out = dict(outdoor="terrasse", outdoorSource=OUT_T)
    elif x["out"]:
        out = dict(outdoor="terrasse", outdoorSource=OC(x["out"]))
    return dict(BASE, **GF[x["gf"]], **P(x["price"]), id=i, name=f"{x['name']} ({x['label']})", zone="Brooklyn",
                address=f"{x['addr']}, {x['hood']}, Brooklyn, NY", hours=H(usual(x["hours"])),
                about=x["what"], priceNote=x.get("priceNote", ""), tags=x["tags"] + [SEL],
                booking=x.get("booking", BASE["booking"]), url=x["url"] or maps(f"{x['name']} {x['addr']} Brooklyn"),
                rating=R(x["r"].replace(".", ","), x["n"]), verification=V,
                sources=[maps(f"{x['name']} {x['addr']} Brooklyn")], trip=f"Station {x['metro']} à pied",
                _enrich=[x["cuisine"], x["type"], x["country"], [x["lat"], x["lng"]]], **out,
                **({"gfNote": x["gfNote"]} if x.get("gfNote") else {})), x["why"] + "."


if __name__ == "__main__":
    XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
    xp = json.loads(XP.read_text(encoding="utf-8")); dp = json.loads(DP.read_text(encoding="utf-8"))
    ids = [p["id"] for p in xp["places"]]
    for i, x in zip(IDS, D["places"]):
        f, desc = fiche(i, x)
        dp["places"][i] = desc
        if i in ids: xp["places"][ids.index(i)] = f
        else: xp["places"].append(f)
    XP.write_text(json.dumps(xp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    DP.write_text(json.dumps(dp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(D["places"]), "fiches", IDS[0], "à", IDS[len(D["places"]) - 1])
