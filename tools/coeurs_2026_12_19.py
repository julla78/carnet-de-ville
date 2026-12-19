#!/usr/bin/env python3
"""Cœurs proposés, 3e lot (19 déc. 2026) : 26 fiches existantes, bohèmes et originales, reçoivent le
marqueur interne « Perle cachée » (= cœur posé d'office une fois, voir PRE_FAV dans js/store.js).
Choisi par Julie « pour tester » : elle demandera plus tard de les retirer. Pour cela, appeler
withdrawHearts(LOT_3) dans l'appli (ne touche pas aux cœurs touchés à la main) et retirer
le marqueur de ces fiches. Zones à éviter le soir testées (zoneAt, 50/150/300 m) : aucune à moins de 150 m ;
Les lieux dont l'accès frôle une zone gardent leur cœur, avec un avertissement d'accès précis (ACCESS).
Écartés pour la sécurité : Musette, Petit Sénégal, Maysles (< 50 m), Caveat, Jazz Museum (< 150 m, le soir),
Earl's (200 m d'une cité signalée, bar du soir). Relançable. À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
LOT_3 = ["r041", "r060", "r078", "r083", "r091", "r125", "r129", "r148", "r204", "r209", "r211", "r325", "r326",
         "r336", "r338", "r349", "r401", "r406", "r490", "r508", "r628", "r629", "r632", "r633", "r902", "r946"]
# Consigne de Julie (19 déc., oral) : aucun risque sur le chemin. Tous les lieux gardent leur cœur de départ ;
# ceux dont le trajet à pied depuis le métro frôle une zone ont un avertissement précis (champ « access »,
# affiché en haut de la fiche « ⚠ Attention, zone à éviter »).
# Test : station la plus proche (stations MTA, jeu MTAPI), ligne droite et deux trajets en L, un point tous
# les 10 m, zoneAt à 150 m ; itinéraires conseillés recontrôlés sur une grille recalée sur les stations.
D = "Point de vigilance relevé le 19 déc. 2026 (zones NYPD de l'appli)"
ACCESS = {
 "r211": "Secteur à éviter le soir juste au nord-est : de 135th à 141st St, entre Frederick Douglass Blvd et la 5e Avenue (autour d'Adam Clayton Powell Jr. Blvd et de Lenox Ave) ; ne pas prendre le métro 2/3 à 135th St (Lenox Ave) ; venir par le métro A, B, C ou D à 125th St (St Nicholas Ave) : 125th St vers l'est jusqu'à Adam Clayton Powell Jr. Blvd, puis le remonter jusqu'à 134th St (environ 12 min), sans dépasser 135th St ; Shrine ouvre à 18h30 : taxi ou VTC jusqu'à la porte conseillé, surtout au retour",
 "r215": "Deux secteurs à éviter le soir tout près : au nord-est, de 135th à 141st St autour d'Adam Clayton Powell Jr. Blvd et de Lenox Ave ; au sud-est, de 127th à 131st St autour de Lenox Ave ; ne pas prendre le métro 2/3 (Lenox Ave, à 125th ou 135th St) ; venir par le métro A, B, C ou D à 125th St (St Nicholas Ave), remonter Frederick Douglass Blvd jusqu'à 133rd St, puis 133rd St vers l'est jusqu'au n° 148 ; concerts le soir : taxi ou VTC conseillé au retour",
 "r037": "Secteur à éviter le soir à 150 m au nord : de 127th à 131st St, autour de Lenox Ave ; venir par le métro 2/3 à 125th St (Lenox Ave) ou 4/5/6 à 125th St (Lexington Ave), longer 125th St (rue commerçante, très animée) puis tourner sur 126th St ; ne pas remonter au nord de 126th St ; café ouvert 8h-17h : y aller de jour",
 "r210": "Secteur à éviter le soir à 140 m au sud : de 111th à 116th St, entre Adam Clayton Powell Jr. Blvd et Madison Ave (autour de West 112th St) ; venir par le métro B ou C à 116th St (Frederick Douglass Blvd), Silvana est au coin, à 1 minute ; ne pas descendre au sud de 116th St ; le soir et la nuit (ouvert tard) : taxi ou VTC conseillé au retour",
 "r108": "Le café est cerné par deux secteurs à éviter le soir : au sud-est, Madison et Park Ave de 102nd à 110th St ; au nord-ouest, de 111th à 116th St entre Adam Clayton Powell Jr. Blvd et Madison Ave ; café ouvert en journée (8h-16h, fermé le lundi) : y aller de jour, en arrivant par la 5e Avenue côté Central Park ; ne pas couper par Madison ni Park Ave ; en cas de doute, taxi ou VTC jusqu'à la porte",
 "r902": "Secteur à éviter le soir à 230 m à l'ouest : de 112th à 117th St, entre Park Ave et la 3e Avenue ; ne pas prendre le métro 6 à 116th St (Lexington Ave) ; venir par le métro 4, 5 ou 6 à 125th St (Lexington Ave), 125th St vers l'est jusqu'à la 2e Avenue, la descendre jusqu'à 117th St, puis 117th St vers l'ouest jusqu'au n° 209 ; dîner le soir : taxi ou VTC conseillé",
 "r969": "Secteur à éviter le soir sur Broadway, de 141st à 145th St ; ne pas prendre le métro 1 à 145th St ; venir par le métro 1 à 157th St et descendre Broadway jusqu'à 148th St (environ 7 min), ou par le métro C à 155th St (St Nicholas Ave) ; café ouvert en journée (fermeture 17h)",
 "r060": "Secteur à éviter le soir à 330 m à l'est : à l'est d'Essex St, entre Grand St et Rivington St (Norfolk, Suffolk et Clinton St) ; éviter la station Delancey St-Essex St (F, J, M, Z) ; venir par le métro B ou D à Grand St (Chrystie St), puis Grand St vers l'est jusqu'à Orchard St (environ 5 min), ou par le J ou Z à Bowery",
 "r490": "Secteur à éviter le soir à 270 m à l'est : à l'est d'Essex St, entre Grand St et Rivington St (Norfolk, Suffolk et Clinton St) ; éviter la station Delancey St-Essex St (F, J, M, Z) ; venir par le métro B ou D à Grand St (Chrystie St), puis Grand St vers l'est et Orchard St jusqu'à Broome St (environ 6 min), ou par le J ou Z à Bowery ; le soir, repartir par le même chemin ou en taxi",
 "r129": "Secteur à éviter le soir à l'est d'Utica Ave, entre Fulton St et Atlantic Ave (autour de Herkimer St) ; venir par le métro C à Kingston-Throop Avs, puis Fulton St vers l'est jusqu'à Lewis Ave et Lewis Ave vers le nord jusqu'à Halsey St (environ 8 min) ; le soir, ne pas aller au sud de Fulton St ni à l'est d'Utica Ave",
 "r208": "Secteur à éviter le soir à l'est d'Utica Ave, entre Fulton St et Atlantic Ave (autour de Herkimer St) ; venir par le métro C à Kingston-Throop Avs, puis Fulton St vers l'est et Lewis Ave vers le nord jusqu'à Halsey St (environ 9 min) ; concerts le soir : repartir par le même chemin, ou en taxi ou VTC",
 "r091": "La salle (107 Suffolk St) est en bordure d'un secteur à éviter le soir : à l'est d'Essex St, entre Grand St et Rivington St ; venir et repartir en taxi ou VTC jusqu'à la porte, surtout le soir ; éviter la station Delancey St-Essex St",
 "r411": "Lieu différent à chaque séance : vérifier l'adresse sur l'invitation, la chercher dans l'appli (vue Carte de Chercher, zones rouges) avant d'y aller ; si elle est près d'une zone rouge, y aller de jour ou en taxi",
 "r946": "Lieu différent à chaque séance : vérifier l'adresse sur l'invitation, la chercher dans l'appli (vue Carte de Chercher, zones rouges) avant d'y aller ; séances le soir : si l'adresse est près d'une zone rouge, taxi ou VTC",
 # Station la plus proche sans souci, mais une autre station voisine frôle une zone :
 "r349": "Venir par le métro A, B, C ou D à 135th St (St Nicholas Ave) ; ne pas venir depuis 145th St par Adam Clayton Powell Jr. Blvd ni Lenox Ave : secteur à éviter le soir de 135th à 141st St entre Frederick Douglass Blvd et la 5e Avenue",
 "r959": "Venir par le métro F à 2 Av (Houston St) ; éviter la station Delancey St-Essex St et les rues à l'est d'Essex St entre Grand St et Rivington St (secteur à éviter le soir)",
 "r963": "Venir par le métro J ou M à Myrtle Av (Broadway) ; ne pas venir depuis Flushing Av : secteur à éviter le soir côté Bedford-Stuyvesant, autour de Marcus Garvey Blvd",
 "r972": "Venir par le métro B ou Q à Prospect Park ; ne pas venir à pied depuis Parkside Av : secteur à éviter le soir côté Flatbush, autour de Woodruff Ave",
 "r954": "Venir par le métro 2/3 à 125th St (Lenox Ave) ; le soir, éviter Lenox Ave au nord de 126th St (secteur à éviter de 127th à 131st St)",
}
x = json.loads(XP.read_text(encoding="utf-8"))
# Mushtari Cafe (r037, lot du 19 déc.) : trajet depuis 125 St à moins de 150 m d'une zone, mais Julie y est
# allée et l'a jugé sans danger (19 déc.) : cœur de départ gardé.
LOT_3 = LOT_3 + ["r037", "r108", "r208", "r210", "r215", "r411", "r969"]  # perles des lots précédents un temps retirées (19 déc.) : marqueur remis
for i in LOT_3:
    tags = x["patches"].setdefault(i, {}).setdefault("tags_add", [])
    if "Perle cachée" not in tags: tags.append("Perle cachée")
    full = x["patches"][i].get("tags")  # un patch « tags » remplace la liste après tags_add
    if full is not None and "Perle cachée" not in full: full.append("Perle cachée")
x["patches"]["r211"]["auditNote"] = ""  # remplacé par « access »
x["patches"]["r215"]["auditNote"] = ""  # l'ancien conseil passait par Lenox Ave : remplacé par « access »
for i, txt in ACCESS.items():
    x["patches"].setdefault(i, {})["access"] = txt
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(LOT_3)} fiches marquées, {len(ACCESS)} avertissements d'accès")
