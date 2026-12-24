#!/usr/bin/env python3
"""Seuils de notes Google :
- restos, cafés, boulangeries, bars (tout lieu où l'on mange ou boit) : >= 4,5 ;
- lieux et activités originaux : >= 3,9 ;
- gardés quelle que soit la note : Russian & Turkish Baths (r335) et Cha-An (r126) ;
- hors règle : rubriques pratiques (Pratique, Courses & Monde, Beauté, Sport, YMCA, multiplexes).
Notes relevées le 20 déc. 2026 sur Google Maps (navigateur intégré puis Chrome) pour 430 fiches.
Les fiches sous le seuil sont retirées par un patch « _remove » (le carnet garde ses données) et
retirées aussi de js/recos.js, tools/visite.json et tools/rituals.json. Les pauses et cafés des balades
sont traités par tools/seuil_pauses_2026_12_20.py.
Relançable (idempotent)."""
import json, pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")

# id : note Google relevée le 20 déc. 2026 (nombre d'avis)
DROP = {
 "r004": "4,4 (522)", "r009": "4,2 (534)", "r012": "4,2 (1940)", "r015": "4,4 (3766)", "r023": "4,1 (290)",
 "r025": "4,3 (959)", "r027": "4,4 (1641)", "r030": "4,4 (1945)", "r039": "4,4 (1259)", "r111": "4,3 (373)",
 "r123": "4,4 (2437)", "r127": "4,3 (3199)", "r128": "4,3 (2969)", "r130": "4,2 (867)", "r136": "4,4 (674)",
 "r137": "4,0 (26)", "r141": "3,3 (966)", "r142": "4,4 (343)", "r149": "4,4 (4150)", "r204": "4,3 (1388)",
 "r209": "4,4 (927)", "r210": "4,4 (1557)", "r214": "4,3 (1139)", "r328": "4,4 (352)", "r331": "4,4 (979)",
 "r332": "4,3 (1037)", "r341": "4,2 (6994)", "r342": "4,3 (15882)", "r343": "4,4 (1727)", "r344": "4,3 (9221)",
 "r345": "4,4 (10877)", "r346": "4,4 (13290)", "r350": "4,4 (1237)", "r490": "4,4 (891)", "r863": "4,4 (1653)",
 "r865": "4,3 (934)", "r867": "4,4 (3226)", "r870": "4,3 (341)", "r872": "4,3 (603)", "r877": "4,3 (1911)",
 "r904": "4,0 (1174)", "r905": "4,1 (1732)", "r906": "4,4 (368)", "r907": "4,1 (621)", "r911": "4,4 (554)",
 "r953": "4,4 (395)", "r955": "3,6 (5)", "r961": "4,2 (2179)", "r963": "4,3 (417)", "r967": "4,4 (262)",
 "r968": "3,9 (3766)", "r974": "4,4 (471)", "r976": "4,3 (714)", "r977": "4,3 (2472)", "r978": "4,4 (7949)",
 "r980": "4,3 (4611)", "r981": "4,4 (7632)", "r983": "4,1 (439)", "r988": "4,4 (25393)", "r989": "4,4 (2760)",
 "r992": "4,4 (1700)", "r996": "4,4 (1567)", "r1134": "4,4 (1032)", "r1136": "4,3 (671)", "r1138": "4,4 (2076)",
 "r1142": "4,4 (472)", "r1152": "4,4 (782)", "r887": "4,3 (548)",
}

def jload(p): return json.loads((ROOT / p).read_text(encoding="utf-8"))

if __name__ == "__main__":
    x = jload("tools/extra_places.json")
    for i in DROP:
        x["patches"].setdefault(i, {})["_remove"] = True
    (ROOT / "tools/extra_places.json").write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    # recos
    rp = ROOT / "js/recos.js"; s = rp.read_text(encoding="utf-8")
    for i in DROP:
        s = re.sub(r'\s*"%s",?' % i, "", s)
    s = re.sub(r",(\s*\])", r"\1", s)
    rp.write_text(s, encoding="utf-8")
    # visite et rituels
    v = jload("tools/visite.json")
    def clean(o):
        if isinstance(o, dict):
            if isinstance(o.get("places"), list): o["places"] = [p for p in o["places"] if p not in DROP]
            for val in o.values(): clean(val)
        elif isinstance(o, list):
            for val in o: clean(val)
    clean(v)
    (ROOT / "tools/visite.json").write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    rp2 = ROOT / "tools/rituals.json"; s = rp2.read_text(encoding="utf-8")
    for i in DROP:
        s = re.sub(r'"%s", ' % i, "", s); s = re.sub(r', "%s"' % i, "", s); s = s.replace('["%s"]' % i, "[]")
    rp2.write_text(s, encoding="utf-8")
    print(len(DROP), "fiches retirées")
