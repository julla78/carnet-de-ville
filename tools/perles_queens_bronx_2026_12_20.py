#!/usr/bin/env python3
"""Perles de quartier, lot 3 : Queens et Bronx. 31 adresses retenues dans la
liste cochable (11 écartées par elle). IDs r1321-r1351. Même méthode que tools/perles_brooklyn_2026_12_20.py :
Google Maps du 20 déc. 2026 (ouvert, note >= 4,5, horaires habituels, places dehors), trajet à pied depuis la
station la plus proche contrôlé contre js/zones.js. Arthur Avenue, Mott Haven et Hunts Point écartés avant la
liste (trajet par une zone à éviter). Relançable. À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from perles_quartiers_2026_12_20 import H, R, P, V, BASE, NA, PEU, OPT, OUT_T, OC, maps, SEL  # noqa: E402
from perles_brooklyn_2026_12_20 import usual  # noqa: E402

D = json.loads((ROOT / "tools" / "perles_queens_bronx_2026_12_20.json").read_text(encoding="utf-8"))
IDS = [f"r{n}" for n in range(1321, 1321 + len(D["places"]))]
GF = {"na": NA, "peu": PEU, "opt": OPT}

if __name__ == "__main__":
    XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
    xp = json.loads(XP.read_text(encoding="utf-8")); dp = json.loads(DP.read_text(encoding="utf-8"))
    ids = [p["id"] for p in xp["places"]]
    for i, x in zip(IDS, D["places"]):
        out = {}
        if x["out"] == "patio": out = dict(outdoor="terrasse", outdoorSource=OUT_T)
        elif x["out"]: out = dict(outdoor="terrasse", outdoorSource=OC(x["out"]))
        boro = x["boro"]
        f = dict(BASE, **GF[x["gf"]], **P(x["price"]), id=i, name=f"{x['name']} ({x['label']})",
                 zone="Queens & Îles" if boro == "Queens" else "Harlem & Bronx",
                 address=f"{x['addr']}, {x['hood']}, {boro}, NY", hours=H(usual(x["hours"])), about=x["what"],
                 priceNote="", tags=x["tags"] + [SEL], url=x["url"] or maps(f"{x['name']} {x['addr']} {boro}"),
                 rating=R(x["r"].replace(".", ","), x["n"]), verification=V,
                 sources=[maps(f"{x['name']} {x['addr']} {boro}")], trip=x["trip"],
                 _enrich=[x["cuisine"], x["type"], x["country"], [x["lat"], x["lng"]]], **out)
        if x.get("booking"): f["booking"] = x["booking"]
        dp["places"][i] = x["why"] + "."
        if i in ids: xp["places"][ids.index(i)] = f
        else: xp["places"].append(f)
    XP.write_text(json.dumps(xp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    DP.write_text(json.dumps(dp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(D["places"]), "fiches", IDS[0], "à", IDS[-1])
