#!/usr/bin/env python3
"""Attribue un quartier usuel (SoHo, Nolita, Williamsburg…) à chaque fiche, balade et événement.

Source des contours : Pediacities NYC Neighborhoods (via HodgesWardElliott/custom-nyc-neighborhoods),
téléchargés à la demande (non versionnés) :
  curl -sSfL -o /tmp/geo/hoods.geojson \
    https://raw.githubusercontent.com/HodgesWardElliott/custom-nyc-neighborhoods/master/custom-pedia-cities-nyc-Mar2018.geojson
Usage : python3 -I tools/hoods.py /tmp/geo/hoods.geojson
Écrit data/hoods.json et data/hoods.js : {places:{id:[[quartier, borough], …]}, walks:{id:[...]}, events:{id:[...]}}.
Les points sont précis à un pâté de maisons près : une fiche au bord d'un quartier peut tomber chez le voisin.
"""
import json, sys, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BORO_FR = {"Manhattan": "Manhattan", "Brooklyn": "Brooklyn", "Queens": "Queens", "Bronx": "Bronx", "Staten Island": "Staten Island"}
# Noms usuels (Pediacities -> nom que tout le monde emploie)
RENAME = {
    "Clinton": "Hell's Kitchen", "Soho": "SoHo", "Noho": "NoHo", "Nolita": "NoLita", "Tribeca": "TriBeCa",
    "Dumbo": "DUMBO", "Bedford-Stuyvesant": "Bed-Stuy", "Prospect-Lefferts Gardens": "Prospect Lefferts Gardens",
    "Midtown": "Midtown", "Theater District": "Midtown", "Garment District": "Midtown",
    "Murray Hill": "Murray Hill", "Turtle Bay": "Midtown East", "Sutton Place": "Midtown East",
    "Ellis Island": "Liberty & Ellis Island", "Liberty Island": "Liberty & Ellis Island",
    "Central Park": "Central Park", "Two Bridges": "Lower East Side", "Ditmars Steinway": "Astoria",
    "Columbia St": "Carroll Gardens", "Navy Yard": "Brooklyn Navy Yard", "Concourse": "Grand Concourse",
}

def norm(s):
    return unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()

def inside(x, y, ring):
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-18) + xi:
            c = not c
        j = i
    return c

def load(path):
    feats = []
    for f in json.load(open(path))["features"]:
        g, pr = f["geometry"], f["properties"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        name = RENAME.get(pr["neighborhood"], pr["neighborhood"])
        xs = [p[0] for poly in polys for p in poly[0]]; ys = [p[1] for poly in polys for p in poly[0]]
        feats.append((name, BORO_FR.get(pr["borough"], pr["borough"]), polys, (min(xs), max(xs), min(ys), max(ys))))
    return feats

def locate(feats, lat, lng):
    for name, boro, polys, (x0, x1, y0, y1) in feats:
        if not (x0 <= lng <= x1 and y0 <= lat <= y1):
            continue
        for poly in polys:
            if inside(lng, lat, poly[0]) and not any(inside(lng, lat, h) for h in poly[1:]):
                return [name, boro]
    # point dans l'eau ou sur un quai : quartier le plus proche (centre des contours)
    best = None
    for name, boro, polys, (x0, x1, y0, y1) in feats:
        d = ((lng - (x0 + x1) / 2) * 0.76) ** 2 + (lat - (y0 + y1) / 2) ** 2
        if best is None or d < best[0]:
            best = (d, [name, boro])
    return best[1] if best and best[0] < 0.0004 else None

ZONE_BORO = {"Midtown": "Manhattan", "Downtown": "Manhattan", "East Harlem & UES (103 St)": "Manhattan",
             "Uptown": "Manhattan", "Brooklyn": "Brooklyn", "Queens": "Queens", "Bronx": "Bronx",
             "Staten Island": "Staten Island", "Queens & Îles": "Queens", "Harlem & Bronx": "Manhattan"}

def main():
    feats = load(sys.argv[1] if len(sys.argv) > 1 else "/tmp/geo/hoods.geojson")
    names = sorted({f[0] for f in feats}, key=len, reverse=True)
    # Un nom de quartier suivi de « Ave », « St »… est une rue (Flatbush Ave, Flushing Ave, Woodside Ave,
    # Midwood St, City Island Ave), et « Central Park West », « Mount Morris Park » ne sont pas des quartiers.
    ROAD = r"\s+(?:ave|avenue|st|street|pl|place|rd|road|blvd|boulevard|ext|expy|pkwy|parkway|ln|dr)\b"
    SIDE = r"\s+(?:west|east|north|south|w|e|n|s)\b"
    def by_text(txt):
        t = norm(txt)
        hits = []
        for n in names:
            if len(n) <= 4:
                continue
            for m in re.finditer(r"\b" + re.escape(norm(n)) + r"\b", t):
                after = t[m.end():]
                if re.match(ROAD, after) or (n.endswith("Park") and re.match(SIDE, after)):
                    continue
                if t[max(0, m.start() - 6):m.start()] == "mount ":
                    continue
                hits.append((m.start(), -len(n), n))
        if not hits:
            return None
        n = min(hits)[2]  # le premier nommé dans l'adresse (« Chinatown / Lower East Side » → Chinatown)
        return next([f[0], f[1]] for f in feats if f[0] == n)
    def near(h, pin, m=350):
        """Le point est-il dans le quartier h ou à moins de m mètres de son bord ?"""
        x, y = pin["lng"], pin["lat"]
        for name, boro, polys, _ in feats:
            if name != h[0]:
                continue
            for poly in polys:
                if inside(x, y, poly[0]) and not any(inside(x, y, r) for r in poly[1:]):
                    return True
                ring = poly[0]
                for i in range(len(ring) - 1):
                    (x1, y1), (x2, y2) = ring[i][:2], ring[i + 1][:2]
                    dx, dy = (x2 - x1) * 0.76, y2 - y1
                    px, py = (x - x1) * 0.76, y - y1
                    k = max(0, min(1, (px * dx + py * dy) / (dx * dx + dy * dy + 1e-18)))
                    if ((px - k * dx) ** 2 + (py - k * dy) ** 2) ** 0.5 * 111000 < m:
                        return True
        return False
    P = json.load(open(os.path.join(ROOT, "data/places.json")))["places"]
    W = json.load(open(os.path.join(ROOT, "data/walks.json")))["walks"]
    E = json.load(open(os.path.join(ROOT, "data/events.json")))["events"]
    out = {"places": {}, "walks": {}, "events": {}}
    for p in P:
        if p.get("zone") == "Hors de New York":
            continue
        # 1) quartier écrit en tête d'adresse (plus sûr qu'un point à un pâté près), 2) chaque adresse épinglée
        hs = []
        first = re.split(r"[|;]", p.get("address", ""))[0]
        t = by_text(first)
        if t:
            hs.append(t)
        pins = p.get("pins") or []
        if t and pins and not any(near(t, pin) for pin in pins):
            hs, t = [], None  # quartier nommé loin de tous les points : c'est une erreur de texte, on suit les points
        if t and len(pins) <= 1:
            pins = []  # une seule adresse, déjà nommée : le point (à un pâté près) ne doit pas ajouter le voisin
        for pin in pins:
            h = locate(feats, pin["lat"], pin["lng"])
            if h and h not in hs:
                hs.append(h)
        if not hs:
            t = by_text(" ".join([p.get("address", ""), p.get("name", "")]))
            if t:
                hs.append(t)
        if hs:
            out["places"][p["id"]] = hs
    for w in W:
        hs = []
        for s in w.get("stops", []):
            if s.get("lat"):
                h = locate(feats, s["lat"], s["lng"])
                if h and h not in hs:
                    hs.append(h)
        if hs:
            out["walks"][w["id"]] = hs
    for e in E:
        h = by_text(" ".join([e.get("where", ""), e.get("address", ""), e.get("name", "")]))
        if h:
            out["events"][e["id"]] = [h]
    json.dump(out, open(os.path.join(ROOT, "data/hoods.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(ROOT, "data/hoods.js"), "w") as fh:
        fh.write("/* Fichier généré par tools/hoods.py : ne pas modifier à la main. */\n")
        fh.write("window.ILNY_DATA = window.ILNY_DATA || {};\nwindow.ILNY_DATA.hoods = ")
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print(len(out["places"]), "fiches sur", len(P), "·", len(out["walks"]), "balades ·", len(out["events"]), "événements")

if __name__ == "__main__":
    main()
