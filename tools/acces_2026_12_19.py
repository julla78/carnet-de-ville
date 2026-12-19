#!/usr/bin/env python3
"""Accès sûrs (19 déc. 2026). Consigne de Julie : aucun trajet à pied qui traverse une zone à éviter.
Contrôle : plus court chemin piéton (plan Overture Maps / OpenStreetMap du 16 déc. 2026) entre la station de
métro la plus proche (stations MTA) et chaque fiche, comparé aux zones de js/zones.js (dedans ou à moins de
25 m = traverse). Calcul hors dépôt ; ses résultats sont recopiés ici. Validé par Julie le 19 déc. :
- 4 fiches situées dans une zone retirées ; le magasin CVS de Lenox Ave retiré de la fiche r161 ;
- fiches au bord d'une zone (< 50 m) gardées « de jour, taxi le soir » ;
- fiches dont l'arrivée habituelle traverse une zone : champ « access » (station et rues à prendre), et
  trajet « trip » par la ligne 6 quand la marche depuis 103 St traverse une zone.
Ne remplace pas un « access » déjà écrit. Relançable. À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
REMOVE = ["r038", "r316", "r407", "r524"]
DAY = "Lieu en bordure d'un secteur à éviter le soir ({z}) ; y aller de jour ; le soir, taxi ou VTC jusqu'à la porte"
# (fiche, zone voisine) : au bord d'une zone, gardés de jour
BORD = {
 "r095": "Harlem, de 111th à 116th St autour de W 112th St", "r571": "Washington Houses, E 97th à E 104th St entre 2nd et 3rd Ave",
 "r436": "E 102nd St, de Lexington à 1st Ave", "r315": "Harlem, de 111th à 116th St autour de W 112th St",
 "r343": "Upper West Side, autour d'Amsterdam Ave", "r344": "Harlem, autour de Lenox Ave", "r004": "E 102nd St, de Lexington à 1st Ave",
 "r733": "Hell's Kitchen, côté 11th Ave", "r011": "East Harlem, autour de Park Ave et de la 116th St",
}
EXTRA_DAY = {"r344": "Brunch et déjeuner : de jour ; le soir, taxi ou VTC jusqu'à la porte et au retour",
             "r343": "Ouvert le matin et le midi : y aller de jour, par Broadway puis la 86th ou la 87th St"}
# Avertissements écrits à la main par tools/coeurs_2026_12_19.py : jamais remplacés ici.
PR72 = {"r211", "r215", "r037", "r210", "r108", "r902", "r969", "r060", "r490", "r129", "r208", "r091", "r411", "r946", "r349", "r959", "r963", "r972", "r954"}
ACCESS = json.loads((ROOT / "tools" / "acces_2026_12_19.json").read_text(encoding="utf-8"))
x = json.loads(XP.read_text(encoding="utf-8"))
P = x["patches"]
for i in REMOVE:
    P.setdefault(i, {})["_remove"] = True
cvs = P.setdefault("r161", {})
cvs["pins"] = [[40.78602, -73.95081, "Lexington & 96th"], [40.78209, -73.95120, "3rd Ave & 92nd"], [40.80810, -73.94640, "125th St"]]
cvs["address"] = "1500 Lexington Ave (96th-97th St), NY 10029 | 1622 3rd Ave (91st-92nd St), NY 10128 | 115 W 125th St, NY 10027"
n = 0
for i, z in BORD.items():
    if i not in PR72:
        P.setdefault(i, {})["access"] = EXTRA_DAY.get(i) or DAY.format(z=z); n += 1
for i, a in ACCESS.items():
    p = P.setdefault(i, {})
    if a.get("trip"): p["trip"] = a["trip"]; p["_noWalk103"] = True  # l'appli ne propose plus la marche depuis 103 St
    if i not in PR72:
        p["access"] = a["access"]; n += 1
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(REMOVE)} fiches retirées, {n} accès écrits")
