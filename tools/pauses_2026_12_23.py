#!/usr/bin/env python3
"""Pauses des balades complétées avec les fiches du guide (23 déc. 2026).
Balades qui avaient perdu une pause avec la règle des notes : on y remet une fiche déjà dans le guide,
notée 4,5 ou plus sur Google, ouverte au bon moment, à moins de 400 m du tracé, chemin contrôlé contre
les zones à éviter, et jamais utilisée deux fois. À lancer avant tools/walks.py. Relançable."""
import json, math, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
ADD = {
    "w05": [("soir", "r1253")], "w07": [("gouter", "r1226")], "w08": [("matin", "r1315"), ("midi", "r1314")],
    "w14": [("matin", "r024")], "w17": [("soir", "r1251")], "w26": [("gouter", "r1219")],
    "w49": [("midi", "r1248")], "w53": [("midi", "r1306"), ("soir", "r1307")], "w57": [("soir", "r1326")],
    "w58": [("gouter", "r1323"), ("soir", "r1321")], "w60": [("midi", "r1137")], "w63": [("midi", "r019")],
    "w66": [("matin", "r1252")], "w80": [("soir", "r1237")], "w81": [("soir", "r1351")], "w82": [("soir", "r1341")],
    "w102": [("soir", "r890")], "w106": [("gouter", "r1260")], "w107": [("matin", "r1139")],
    "w108": [("midi", "r1217")], "w109": [("matin", "r1309"), ("midi", "r1308")],
}
ORDER = ["matin", "midi", "gouter", "soir"]

def decode(s):
    i = a = b = 0; out = []
    while i < len(s):
        for k in (0, 1):
            r = h = 0
            while True:
                c = ord(s[i]) - 63; i += 1; r |= (c & 31) << h; h += 5
                if c < 32: break
            v = ~(r >> 1) if r & 1 else r >> 1
            if k: b += v
            else: a += v
        out.append((a / 1e5, b / 1e5))
    return out

def project(pts, q):
    """(distance au tracé, position le long du tracé), en mètres."""
    best, acc = (1e9, 0), 0
    for p, r in zip(pts, pts[1:]):
        ax, ay = (p[1] - q[1]) * 84_300, (p[0] - q[0]) * 111_000
        dx, dy = (r[1] - p[1]) * 84_300, (r[0] - p[0]) * 111_000
        L = math.hypot(dx, dy); t = max(0, min(1, -(ax * dx + ay * dy) / L ** 2)) if L else 0
        d = math.hypot(ax + t * dx, ay + t * dy)
        if d < best[0]: best = (d, acc + t * L)
        acc += L
    return best

if __name__ == "__main__":
    places = {p["id"]: p for p in json.loads((ROOT / "data/places.json").read_text(encoding="utf-8"))["places"]}
    walks = {w["id"]: w for w in json.loads((ROOT / "data/walks.json").read_text(encoding="utf-8"))["walks"]}
    path = ROOT / "tools/walks_pauses.json"; doc = json.loads(path.read_text(encoding="utf-8")); P = doc["pauses"]
    bp = ROOT / "tools/walks_bonsplans.json"; bdoc = json.loads(bp.read_text(encoding="utf-8"))
    for w, adds in ADD.items():
        pts = decode(walks[w]["route"])
        for moment, pid in adds:
            if any(x.get("place") == pid for L in P.values() for x in L):
                continue
            pin = min(places[pid]["pins"], key=lambda q: project(pts, (q["lat"], q["lng"]))[0])
            d, pos = project(pts, (pin["lat"], pin["lng"]))
            after = sum(project(pts, (s["lat"], s["lng"]))[1] <= pos + 1 for s in walks[w]["stops"])
            x = {"moment": moment, "place": pid}
            if places[pid].get("gf") in ("100", "options"): x["gf"] = places[pid]["gf"]
            x.update(lat=pin["lat"], lng=pin["lng"], after=after)
            if round(d * 1.3 / 80) >= 2: x["detour"] = round(d * 1.3 / 80)
            P.setdefault(w, []).append(x)
            print(w, moment, places[pid]["name"], round(d), "m, après l'étape", after)
        P[w].sort(key=lambda x: ORDER.index(x["moment"]))
        ids = {x.get("place") for x in P[w]}
        if w in bdoc["bonsplans"]:
            bdoc["bonsplans"][w] = [b for b in bdoc["bonsplans"][w] if b["place"] not in ids]
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    bp.write_text(json.dumps(bdoc, ensure_ascii=False, indent=0), encoding="utf-8")
