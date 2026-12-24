#!/usr/bin/env python3
"""v2.102 : niveau « $$$$$ » = très, très cher (plus de 150 $ par personne),
pour les perles d'exception qu'on garde malgré le prix. Patch dans tools/extra_places.json,
puis data/places.json et data/places.js mis à jour sans relancer build.py. Relançable."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
SRC = {
    # Secchu Yokota : menu unique ~145 $ avant boissons et pourboire, donc plus de 150 $ par personne
    "r878": {"price": "$$$$$", "priceFlags": {"free": False, "min": 5, "max": 5}},
}
XP = ROOT / "tools" / "extra_places.json"
x = json.loads(XP.read_text(encoding="utf-8"))
for i, v in SRC.items():
    x["patches"].setdefault(i, {}).update(v)
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
PJ = ROOT / "data" / "places.json"
d = json.loads(PJ.read_text(encoding="utf-8"))
for p in d["places"]:
    if p["id"] in SRC:
        p.update(SRC[p["id"]])
PJ.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
js = ("/* Fichier généré par tools/build.py à partir de data/places.json : ne pas modifier à la main. */\n"
      "window.ILNY_DATA = window.ILNY_DATA || {};\nwindow.ILNY_DATA.places = %s;\n" % json.dumps(d, ensure_ascii=False))
(ROOT / "data" / "places.js").write_text(js, encoding="utf-8")
print("ok", list(SRC))
