#!/usr/bin/env python3
"""Terrasse, patio, jardin ou rooftop (20 déc. 2026). Un filtre « patio, terrasse ou jardin »
pour les restaurants, cafés et bars. Seuls les lieux dont l'espace dehors est vérifié sont marqués (champ « outdoor » :
terrasse, jardin, rooftop ou pleinair ; source dans « outdoorSource »).

Méthode (223 restaurants, cafés, bars, boulangeries, comptoirs ; navigateur intégré, Google Maps en anglais) :
- type de places renseigné sur Google Maps « Outdoor patio / terrace » → gardé ;
- sinon sujet d'avis « outdoor seating » : gardé seulement avec au moins 5 avis positifs et au plus 35 % d'avis
  négatifs (écarte les comptoirs sans places, où les avis disent « pas de places dehors » : Gray's Papaya, Joe's Pizza…) ;
- sinon sujet d'avis ou texte précis (« back garden », « backyard », « rooftop garden », texte du lieu) ;
- jardin quand les avis ou le lieu parlent de jardin, d'arrière-cour ou de « back patio » ; rooftop pour un toit.
Aucune preuve trouvée = pas de marque (le lieu peut quand même avoir deux tables sur le trottoir).
Écrit les patchs dans tools/extra_places.json et met à jour data/places.json et data/places.js sans relancer build.py.
Relançable."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
SRC = json.loads((ROOT / "tools" / "exterieur_2026_12_20.json").read_text(encoding="utf-8"))
XP = ROOT / "tools" / "extra_places.json"
x = json.loads(XP.read_text(encoding="utf-8"))
for i, v in SRC.items():
    x["patches"].setdefault(i, {}).update(v)
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
PJ = ROOT / "data" / "places.json"
d = json.loads(PJ.read_text(encoding="utf-8"))
n = 0
for p in d["places"]:
    p.pop("outdoor", None); p.pop("outdoorSource", None)
    if p["id"] in SRC:
        p.update(SRC[p["id"]]); n += 1
PJ.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
js = ("/* Fichier généré par tools/build.py à partir de data/places.json : ne pas modifier à la main. */\n"
      "window.ILNY_DATA = window.ILNY_DATA || {};\nwindow.ILNY_DATA.places = %s;\n" % json.dumps(d, ensure_ascii=False))
(ROOT / "data" / "places.js").write_text(js, encoding="utf-8")
print(f"{n} lieux avec un espace dehors vérifié")
