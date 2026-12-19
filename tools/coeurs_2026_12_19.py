#!/usr/bin/env python3
"""Cœurs proposés, 3e lot (19 déc. 2026) : 26 fiches existantes, bohèmes et originales, reçoivent le
marqueur interne « Perle cachée » (= cœur posé d'office une fois, voir PRE_FAV dans js/store.js).
Choisi par Julie « pour tester » : elle demandera plus tard de les retirer. Pour cela, appeler
withdrawHearts(LOT_3) dans l'appli (ne touche pas aux cœurs touchés à la main) et retirer
le marqueur de ces fiches. Zones à éviter le soir testées (zoneAt, 50/150/300 m) : aucune à moins de 150 m ;
Shrine (r211) finalement retiré du pré-choix (voir RETIRES) ; son conseil taxi le soir reste sur la fiche.
Écartés pour la sécurité : Musette, Petit Sénégal, Maysles (< 50 m), Caveat, Jazz Museum (< 150 m, le soir),
Earl's (200 m d'une cité signalée, bar du soir). Relançable. À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
LOT_3 = ["r041", "r060", "r078", "r083", "r091", "r125", "r129", "r148", "r204", "r209", "r211", "r325", "r326",
         "r336", "r338", "r349", "r401", "r406", "r490", "r508", "r628", "r629", "r632", "r633", "r902", "r946"]
# Consigne de Julie (19 déc., oral) : aucun risque, jamais de rue dangereuse sur le chemin.
# Test du trajet à pied depuis la station de métro la plus proche (stations MTA, jeu MTAPI) :
# ligne droite et deux trajets en L le long de la grille, points tous les 10 m, zoneAt à 150 m.
# Retirés du pré-choix (le marqueur est ôté ; les fiches restent dans l'appli) :
RETIRES = {
 "r211": "Shrine : demande explicite de Julie (zone à 260 m)",
 "r108": "CUP @ Africa Center : trajet depuis 110 St à moins de 75 m d'une zone",
 "r902": "El Kallejon : trajet depuis 116 St à moins de 75 m d'une zone",
 "r969": "The Chipped Cup : trajet depuis 145 St à moins de 75 m d'une zone",
 "r210": "Silvana : trajet depuis 116 St à moins de 150 m d'une zone",
 "r215": "Bill's Place : trajet depuis 135 St à moins de 150 m d'une zone",
 "r060": "LAAMS : trajet depuis Delancey St à moins de 150 m d'une zone (accès propre par Grand St)",
 "r490": "The Ten Bells : trajet depuis Delancey St à moins de 150 m d'une zone (accès propre par Grand St)",
 "r129": "Pizzeria Saraghina : un des trajets depuis Utica Av à moins de 150 m d'une zone",
 "r208": "LunÀtico : un des trajets depuis Utica Av à moins de 150 m d'une zone",
 "r091": "Forró New York : la salle (107 Suffolk St) est à 150 m d'une zone",
 "r411": "Silent Book Club : lieux qui changent, trajet impossible à vérifier",
 "r946": "Reading Rhythms : lieux qui changent, trajet impossible à vérifier",
}
x = json.loads(XP.read_text(encoding="utf-8"))
# Mushtari Cafe (r037, lot du 19 déc.) : trajet depuis 125 St à moins de 150 m d'une zone, mais Julie y est
# allée et l'a jugé sans danger (19 déc.) : cœur de départ gardé.
LOT_3 = [i for i in LOT_3 + ["r037"] if i not in RETIRES]
for i in LOT_3:
    tags = x["patches"].setdefault(i, {}).setdefault("tags_add", [])
    if "Perle cachée" not in tags: tags.append("Perle cachée")
    full = x["patches"][i].get("tags")  # un patch « tags » remplace la liste après tags_add
    if full is not None and "Perle cachée" not in full: full.append("Perle cachée")
x["patches"]["r211"]["auditNote"] = "Le soir : venir et repartir en taxi ou VTC jusqu'à la porte ; un secteur à éviter le soir se trouve à environ 250 m (l'avenue en direction de 130th St et de 140th St en fait partie)."
def strip(tags):
    while "Perle cachée" in tags: tags.remove("Perle cachée")
for i in RETIRES:
    pa = x["patches"].get(i, {})
    for k in ("tags_add", "tags"):
        if k in pa: strip(pa[k])
    for n in x["places"]:
        if n["id"] == i: strip(n.get("tags", []))
# geo_enrich repart de data/places.json pour les fiches du classeur : on y ôte aussi le marqueur.
DPL = ROOT / "data" / "places.json"
dp = json.loads(DPL.read_text(encoding="utf-8"))
for n in dp["places"]:
    if n["id"] in RETIRES: strip(n.get("tags", []))
DPL.write_text(json.dumps(dp, ensure_ascii=False, indent=1), encoding="utf-8")
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(LOT_3)} fiches marquées, {len(RETIRES)} retirées du pré-choix")
