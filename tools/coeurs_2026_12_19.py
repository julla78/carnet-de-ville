#!/usr/bin/env python3
"""Cœurs proposés, 3e lot (19 déc. 2026) : 26 fiches existantes, bohèmes et originales, reçoivent le
marqueur interne « Perle cachée » (= cœur posé d'office une fois, voir PRE_FAV dans js/store.js).
Choisi par Julie « pour tester » : elle demandera plus tard de les retirer. Pour cela, appeler
withdrawHearts(LOT_3) dans l'appli (ne touche pas aux cœurs qu'elle a touchés elle-même) et retirer
le marqueur de ces fiches. Zones à éviter le soir testées (zoneAt, 50/150/300 m) : aucune à moins de 150 m ;
Shrine (r211, lieu du soir) à environ 260 m, conseil d'accès ajouté.
Écartés pour la sécurité : Musette, Petit Sénégal, Maysles (< 50 m), Caveat, Jazz Museum (< 150 m, le soir),
Earl's (200 m d'une cité signalée, bar du soir). Relançable. À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
LOT_3 = ["r041", "r060", "r078", "r083", "r091", "r125", "r129", "r148", "r204", "r209", "r211", "r325", "r326",
         "r336", "r338", "r349", "r401", "r406", "r490", "r508", "r628", "r629", "r632", "r633", "r902", "r946"]
x = json.loads(XP.read_text(encoding="utf-8"))
for i in LOT_3:
    tags = x["patches"].setdefault(i, {}).setdefault("tags_add", [])
    if "Perle cachée" not in tags: tags.append("Perle cachée")
    full = x["patches"][i].get("tags")  # un patch « tags » remplace la liste après tags_add
    if full is not None and "Perle cachée" not in full: full.append("Perle cachée")
x["patches"]["r211"]["auditNote"] = "Le soir : venir et repartir en taxi ou VTC jusqu'à la porte ; un secteur à éviter le soir se trouve à environ 250 m (l'avenue en direction de 130th St et de 140th St en fait partie)."
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(LOT_3)} fiches marquées")
