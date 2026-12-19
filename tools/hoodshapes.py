"""
Contours simplifiés des quartiers utiles au guide des visiteurs (data/hoodshapes.js).
Source : contours Pediacities (mêmes que tools/hoods.py).
  curl -sSfL -o /tmp/geo/hoods.geojson \
    https://raw.githubusercontent.com/HodgesWardElliott/custom-nyc-neighborhoods/master/custom-pedia-cities-nyc-Mar2018.geojson
Usage : python3 -I tools/hoodshapes.py /tmp/geo/hoods.geojson
Seuls les quartiers des fiches « Incontournable », des balades et des quartiers de visite sont gardés.
"""
import json, sys
from pathlib import Path
from shapely.geometry import shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hoods import RENAME  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
H = json.loads((ROOT / "data/hoods.json").read_text(encoding="utf-8"))
P = json.loads((ROOT / "data/places.json").read_text(encoding="utf-8"))
P = P if isinstance(P, list) else P["places"]
V = json.loads((ROOT / "data/visite.json").read_text(encoding="utf-8"))
need = set()
for p in P:
    if "Incontournable" in (p.get("tags") or []):
        need |= {h for h, _ in H["places"].get(p["id"], []) if h}
for lst in H["walks"].values():
    need |= {h for h, _ in lst if h}
for q in V["quartiers"]:
    for w in q.get("walks", []):
        need |= {h for h, _ in H["walks"].get(w, []) if h}
    for pid in q.get("places", []):
        need |= {h for h, _ in H["places"].get(pid, []) if h}

g = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out = {}
for f in g["features"]:
    n = f["properties"]["neighborhood"]
    n = RENAME.get(n, n)
    if n not in need:
        continue
    s = shape(f["geometry"]).simplify(0.00035, preserve_topology=True)
    polys = [s] if s.geom_type == "Polygon" else list(s.geoms)
    rings = [[[round(y, 5), round(x, 5)] for x, y in poly.exterior.coords] for poly in polys if poly.area > 1e-7]
    out.setdefault(n, []).extend(rings)
missing = need - set(out)
js = "/* Fichier généré par tools/hoodshapes.py : ne pas modifier à la main. */\nwindow.ILNY_DATA = window.ILNY_DATA || {};\nwindow.ILNY_DATA.hoodshapes = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
(ROOT / "data/hoodshapes.js").write_text(js, encoding="utf-8")
print(f"data/hoodshapes.js : {len(out)} quartiers, {len(js)//1024} Ko ; sans contour : {sorted(missing)}")
