#!/usr/bin/env python3
"""Pauses et cafés des balades après la règle des notes  (20 déc. 2026 : >= 4,5 pour tout lieu
où l'on mange ou boit). Notes Google relevées le 20 déc. 2026.
- Pause qui renvoie à une fiche retirée (tools/seuil_notes_2026_12_20.py) ou adresse hors fiche notée
  sous 4,5 : remplacée par la fiche food la mieux notée (>= 4,5) à moins de 300 m, pas déjà utilisée
  comme pause ; sinon la pause est retirée.
- Café du trajet (walks_extra.json, « cafes ») dans le même cas : remplacé par une pause gardée de la
  même balade, sinon retiré.
À lancer après seuil_notes_2026_12_20.py et avant tools/build.py. Relançable."""
import json, math, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from seuil_notes_2026_12_20 import DROP  # noqa: E402

# Adresses hors fiche sous 4,5 (Google Maps, 20 déc. 2026)
LOW = {"Chalsty's Cafe (Amy's Bread)": "3,8", "Jacques Torres Chocolate": "4,4", "Café Regular du Nord": "4,4",
       "Irving Farm Coffee": "4,2", "Bubby's": "4,4", "The Bonnefont": "4,2", "Plowshares Coffee": "4,3",
       "Lucali": "4,2", "Joe Coffee": "4,3", "Lark": "4,4", "Mimi's Hummus": "4,2", "Red Hook Lobster Pound": "4,4",
       "Eddie's Sweet Shop": "4,4", "Sweetleaf Coffee Roasters": "4,4", "Moss Café": "4,4", "Johnny's Reef": "4,4",
       "Dani's House of Pizza": "4,4", "Grand Central Oyster Bar": "4,2", "Seven Grams Caffe": "4,2",
       "Cafe By The Girls": "4,3", "Milk & Honey Cafe": "4,3", "Totonno's": "4,1", "Ralph's Coffee": "4,2",
       "Roll N Roaster": "4,4", "Pine Tree Café": "4,0", "Main Street Coffee": "4,0"}
# Fiches food notées >= 4,5 le 20 déc. 2026 (seules candidates au remplacement)
GOOD = set(json.loads((ROOT / "tools" / "notes_google_2026_12_20.json").read_text(encoding="utf-8"))["ok_food"])

def m(a, b):
    return math.hypot((a[0] - b[0]) * 111_000, (a[1] - b[1]) * 84_300)

if __name__ == "__main__":
    places = {p["id"]: p for p in json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))["places"]}
    pp = ROOT / "tools" / "walks_pauses.json"; pd = json.loads(pp.read_text(encoding="utf-8"))
    used = {x["place"] for L in pd["pauses"].values() for x in L if x.get("place")}
    log = []
    for w, L in pd["pauses"].items():
        new = []
        for x in L:
            bad = (x.get("place") in DROP) or (not x.get("place") and x.get("name") in LOW)
            if not bad:
                new.append(x); continue
            src = places.get(x.get("place"))
            at = (x["lat"], x["lng"]) if x.get("lat") else ((src["pins"][0]["lat"], src["pins"][0]["lng"]) if src and src.get("pins") else None)
            cand = []
            if at:
                for i in sorted(GOOD - used - set(DROP)):
                    p = places.get(i)
                    if not p or not p.get("pins"): continue
                    d = min(m(at, (q["lat"], q["lng"])) for q in p["pins"])
                    if d <= 300: cand.append((d, i))
            old = x.get("place") or x["name"]
            if cand:
                d, i = min(cand); used.add(i)
                pin = places[i]["pins"][0]
                new.append({"moment": x["moment"], "place": i, "lat": pin["lat"], "lng": pin["lng"], "after": x.get("after")})
                log.append(f"{w} {x['moment']} : {old} -> {i} ({round(d)} m)")
            else:
                log.append(f"{w} {x['moment']} : {old} retirée")
        pd["pauses"][w] = new
    pp.write_text(json.dumps(pd, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    ep = ROOT / "tools" / "walks_extra.json"; ex = json.loads(ep.read_text(encoding="utf-8"))
    for w, c in list(ex["cafes"].items()):
        if c.get("place") in DROP or (not c.get("place") and c.get("name") in LOW):
            keep = [x for x in pd["pauses"].get(w, []) if x.get("place") or x.get("name") not in LOW]
            if keep:
                k = keep[0]
                ex["cafes"][w] = {"place": k["place"]} if k.get("place") else {kk: k[kk] for kk in ("name", "address", "rating") if k.get(kk)}
                log.append(f"café {w} : {c.get('place') or c.get('name')} -> {k.get('place') or k.get('name')}")
            else:
                del ex["cafes"][w]; log.append(f"café {w} : {c.get('place') or c.get('name')} retiré")
    ep.write_text(json.dumps(ex, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("\n".join(log))
