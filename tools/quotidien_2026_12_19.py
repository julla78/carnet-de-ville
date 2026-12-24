#!/usr/bin/env python3
"""
Lieux utiles au quotidien à 15 min au plus à pied de la station 103 St (demande du 19 déc. 2026) :
poste et colis, pharmacies, urgent care, banque, pressing et retouches, cordonnier et clés,
quincaillerie, réparation de téléphone, papeterie, bibliothèque, greenmarket, épiceries 24 h/24,
opticiens, fleuristes.
Horaires : Google Maps, relevé du 19 déc. 2026 ; les jours de Noël (24 et 25 déc.) affichés par Maps
en horaires de fête sont remplacés par les horaires habituels lus sur Bing le même jour.
Relançable : réécrit les entrées r1101-r1128 (sauf r1122, écartée) de extra_places.json, descriptions.json et maps_hours.json.
Ensuite : python3 tools/build.py
"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
T = ROOT / "tools"

def hm(s):
    h, _, m = s.partition(":"); return int(h) * 60 + int(m or 0)
def week(spec):
    """{"0-4": "9-17", "5": "10-16"} (0 = lundi) -> openHours ; "24" = 24 h/24."""
    out = {}
    for days, rng in spec.items():
        a, _, b = days.partition("-"); ds = range(int(a), int(b or a) + 1)
        slot = [0, 1440] if rng == "24" else [hm(rng.split("-")[0]), hm(rng.split("-")[1])]
        for d in ds: out[str(d)] = [slot]
    return out

PRATIQUE, COURSES = "Pratique", "Courses & Monde"
# id, nom, type, catégorie, adresse, (lat, lng), note Google (note, avis), url, horaires, desc, tags, sources des horaires
L = [
 ("r1101", "Bureau de poste Hellgate Station (USPS, 110th St)", "Poste & colis", PRATIQUE, "153 E 110th St (entre Lexington et 3rd Ave), New York, NY 10029", (40.79470, -73.94420), ("1,8", "330"), "https://tools.usps.com/find-location.htm",
  {"0-4": "9-17", "5": "9-16"}, "Le bureau de poste le plus proche : lettres, colis, timbres, boîte postale. Comme presque toutes les postes de New York, la file peut être longue : y aller tôt le matin.", ["Quotidien"], "bing"),
 ("r1102", "The UPS Store (95th St) : colis, impression, photocopies", "Poste & colis", PRATIQUE, "300 E 95th St (angle 2nd Ave), New York, NY 10128", (40.78336, -73.94728), ("4,2", "434"), "https://locations.theupsstore.com/ny/new-york/300-east-95th-st",
  {"0-4": "8:30-19", "5": "10-17", "6": "11-16"}, "Envoi et dépôt de colis UPS, emballage sur place, impression et photocopies, scan, boîte aux lettres privée. Ouvert aussi le dimanche.", ["Quotidien", "Impression"], "bing"),
 ("r1103", "Bliss Pharmacy (Madison Ave)", "Pharmacie & droguerie", COURSES, "1590 Madison Ave (angle 107th St), New York, NY 10029", (40.79401, -73.94943), ("4,9", "142"), "",
  {"0-4": "10-18", "5": "10-16"}, "Petite pharmacie indépendante très bien notée : ordonnances, conseils, livraison à domicile. Fermée le dimanche.", ["Quotidien"], "maps"),
 ("r1104", "SmartRx Pharmacy (Lexington Ave)", "Pharmacie & droguerie", COURSES, "1706 Lexington Ave (angle 107th St), New York, NY 10029", (40.79281, -73.94618), ("4,9", "254"), "https://www.smartrxnyc.com/",
  {"0-3": "9-19", "4": "9-17", "5": "9-15"}, "Pharmacie de quartier à deux pas du métro 103 St : ordonnances, vaccins, produits du quotidien, livraison. Fermée le dimanche.", ["Quotidien"], "bing"),
 ("r1105", "Duane Reade by Walgreens (3rd Ave) : ouvert tard", "Pharmacie & droguerie", COURSES, "1915 3rd Ave (angle 106th St), New York, NY 10029", (40.79123, -73.94453), ("3,0", "222"), "https://www.walgreens.com/locator/walgreens-1915+3rd+ave-new+york-ny-10029/id=14317",
  {"0-4": "7-22", "5-6": "9-21"}, "La droguerie ouverte tard tous les jours : médicaments sans ordonnance, hygiène, cosmétiques, en-cas. Le comptoir pharmacie ferme plus tôt (pause à l'heure du déjeuner). Après 22 h, le CVS de Lexington et 96th reste ouvert jusqu'à minuit.", ["Quotidien"], "maps+bing"),
 ("r1106", "CityMD East 96th : urgent care sans rendez-vous", "Clinique sans rendez-vous", PRATIQUE, "1500 Lexington Ave (angle 97th St), New York, NY 10029", (40.78627, -73.95100), ("4,2", "502"), "https://www.citymd.com/urgent-care-locations/ny/east-96th",
  {"0-4": "8-20", "5-6": "9-17"}, "Clinique sans rendez-vous pour les petits soucis (fièvre, angine, entorse, petite coupure, test, vaccin) : on peut réserver sa place en ligne pour moins attendre. Pour une vraie urgence, appeler le 911.", ["Quotidien", "Santé"], "bing"),
 ("r1107", "Chase Bank (3rd Ave) : agence et distributeurs", "Banque & distributeur", PRATIQUE, "1924 3rd Ave (angle 106th St), New York, NY 10029", (40.79185, -73.94476), ("3,3", "44"), "https://www.chase.com/locator/banking/us/ny/new-york/1924-third-ave",
  {"0-4": "9-17", "5": "9-14"}, "L'agence bancaire la plus proche, avec distributeurs dans le hall. Le retrait est sans frais avec une carte Chase ; avec une autre carte, la banque et Chase prennent chacune des frais.", ["Quotidien"], "bing"),
 ("r1108", "VC Cleaners (Madison Ave) : pressing et retouches", "Pressing & retouches", PRATIQUE, "1644 Madison Ave (angle 110th St), New York, NY 10029", (40.79599, -73.94799), ("4,8", "74"), "",
  {"0-4": "10:30-18:30", "5": "9:30-18", "6": "10-16"}, "Pressing soigneux, très bien noté : manteaux, robes, costumes, et retouches (ourlets, tailles). Ouvert le dimanche.", ["Quotidien"], "bing"),
 ("r1109", "East Town 110 Cleaners : pressing, retouches, livraison", "Pressing & retouches", PRATIQUE, "177 E 110th St (entre Lexington et 3rd Ave), New York, NY 10029", (40.79441, -73.94316), ("4,8", "25"), "",
  {"0-4": "7:30-18", "5": "8-16"}, "Pressing et retouches avec ramassage et livraison gratuits. Ouvre tôt (7 h 30) en semaine, pratique avant le travail.", ["Quotidien"], "bing"),
 ("r1110", "97 Tailor & Cleaner (Park Ave) : retouches", "Pressing & retouches", PRATIQUE, "1257 Park Ave (angle 97th St), New York, NY 10029", (40.78730, -73.95167), ("4,4", "37"), "",
  {"0-4": "10-18:30"}, "Couturier-retoucheur de quartier : ourlets, fermetures éclair, ajustements, et pressing. Du lundi au vendredi.", ["Quotidien"], "maps"),
 ("r1111", "Yanz Leather Services : cordonnier et maroquinerie", "Cordonnier & clés", PRATIQUE, "1427 Lexington Ave (angle 93rd St), New York, NY 10128", (40.78402, -73.95205), ("4,8", "103"), "https://www.yanzleatherservices.com/",
  {"0-4": "8-18", "5": "9-17"}, "Cordonnier très bien noté : talons, semelles, ressemelage, cirage, réparation de sacs et de cuir.", ["Quotidien"], "maps"),
 ("r1112", "Palace Shoe Repair (Madison Ave) : cordonnier", "Cordonnier & clés", PRATIQUE, "1406A Madison Ave (angle 98th St), New York, NY 10029", (40.78824, -73.95361), ("4,2", "37"), "",
  {"0-5": "7:30-18"}, "Cordonnier de quartier ouvert dès 7 h 30, samedi compris : talons, semelles, petites réparations de chaussures et de sacs.", ["Quotidien"], "maps"),
 ("r1113", "Award Locksmith & Hardware (96th St) : clés et serrurier", "Cordonnier & clés", PRATIQUE, "115 E 96th St (entre Park et Lexington Ave), New York, NY 10128", (40.78652, -73.95161), ("4,3", "84"), "",
  {"0-6": "24"}, "Double de clés sur place, serrures, et dépannage d'un serrurier 24 h/24 si l'on reste dehors. Petite quincaillerie.", ["Quotidien"], "maps"),
 ("r1114", "El Barrio Hardware (3rd Ave) : quincaillerie", "Quincaillerie", PRATIQUE, "1876 3rd Ave (angle 104th St), New York, NY 10029", (40.79004, -73.94604), ("4,7", "117"), "",
  {"0-4": "8-18:30", "5": "9-18", "6": "10-16"}, "La quincaillerie du quartier, à deux minutes du métro : ampoules, piles, vis, peinture, outils, produits ménagers, doubles de clés. Ouverte le dimanche.", ["Quotidien"], "maps"),
 ("r1115", "Third Ave Hardware (108th St) : quincaillerie", "Quincaillerie", PRATIQUE, "1959 3rd Ave (angle 108th St), New York, NY 10029", (40.79255, -73.94376), ("4,1", "167"), "http://thirdavehardware.com/",
  {"0-5": "8-18:30", "6": "10-17"}, "Grande quincaillerie bien fournie : bricolage, plomberie, électricité, rangement, petit électroménager.", ["Quotidien"], "bing"),
 ("r1116", "Fix and More (110th St) : réparation de téléphone", "Réparation de téléphone", PRATIQUE, "151 E 110th St (entre Lexington et 3rd Ave), New York, NY 10029", (40.79479, -73.94404), ("4,9", "303"), "https://fixandmore.us/",
  {"0-4": "10-19", "5-6": "11-19"}, "Réparation de téléphones, tablettes et ordinateurs (écran, batterie, prise de charge), souvent dans la journée, très bien notée. Ouvert tous les jours.", ["Quotidien"], "maps"),
 ("r1117", "Repair Star One Wireless (3rd Ave) : réparation de téléphone", "Réparation de téléphone", PRATIQUE, "1864 3rd Ave (angle 103rd St), New York, NY 10029", (40.78960, -73.94639), ("4,8", "313"), "https://www.repairstaronewireless.com/",
  {"0-3": "9-21:30", "4": "9-21", "5-6": "9-20:30"}, "Réparation d'écran et de batterie d'iPhone et d'autres téléphones, coques et chargeurs. Ouvert tard, tous les jours.", ["Quotidien"], "maps"),
 ("r1118", "Blacker & Kooby (Lexington Ave) : papeterie", "Papeterie & impression", PRATIQUE, "1390 Lexington Ave (angle 92nd St), New York, NY 10128", (40.78311, -73.95322), ("4,5", "31"), "http://www.blackerandkooby.com/",
  {"0-5": "9:30-17:45"}, "Papeterie de quartier de l'Upper East Side : carnets, cartes, stylos, fournitures de bureau, emballage cadeau. Pour imprimer ou photocopier, voir The UPS Store de la 95th St.", ["Quotidien"], "bing"),
 ("r1119", "Aguilar Library (NYPL, 110th St) : bibliothèque de quartier", "Bibliothèque", PRATIQUE, "174 E 110th St (entre Lexington et 3rd Ave), New York, NY 10029", (40.79423, -73.94344), ("4,0", "85"), "https://www.nypl.org/locations/aguilar",
  {"0-4": "10-18", "5": "10-17"}, "Bibliothèque publique de quartier (NYPL) : prêt gratuit avec la carte de bibliothèque, wifi, prises, tables calmes, impression, ateliers. Carte gratuite pour toute personne qui vit à New York.", ["Quotidien", "Travailler", "Gratuit"], "bing"),
 ("r1120", "Mount Sinai Greenmarket (Madison Ave et 99th St)", "Marché fermier", COURSES, "Madison Ave et E 99th St, New York, NY 10029", (40.78948, -73.95286), ("5,0", "2"), "https://www.grownyc.org/greenmarket/manhattan/mount-sinai",
  {"2": "8-15"}, "Marché de producteurs GrowNYC du mercredi, toute l'année : fruits et légumes de saison, pain, œufs, fromages des fermes de la région.", ["Quotidien"], "maps+bing"),
 ("r1121", "City Fresh Market (106th St) : épicerie ouverte 24 h/24", "Supermarché", COURSES, "235 E 106th St (entre 2nd et 3rd Ave), New York, NY 10029", (40.79112, -73.94311), ("4,1", "371"), "http://mycityfreshmarket.com/235",
  {"0-6": "24"}, "Supermarché de quartier ouvert jour et nuit : courses de base, fruits et légumes, produits frais, ménager. Pour ce qui manque à 23 h.", ["Quotidien"], "maps"),
 ("r1123", "Specs For Less (3rd Ave) : opticien", "Opticien", PRATIQUE, "1904 3rd Ave (angle 105th St), New York, NY 10029", (40.79113, -73.94540), ("4,4", "170"), "https://www.specsforless.com/manhattan-third-avenue.html",
  {"0-4": "9:30-18", "5": "9:30-17"}, "Opticien avec examen de la vue sur place, lunettes et lentilles à prix doux, petites réparations de monture.", ["Quotidien", "Santé"], "maps+bing"),
 ("r1124", "Eyewear on Madison Optical : opticien", "Opticien", PRATIQUE, "1387 Madison Ave (angle 96th St), New York, NY 10029", (40.78746, -73.95380), ("4,6", "28"), "http://www.eyewearonmadison.com/",
  {"1-3": "10-17", "4": "11-16"}, "Opticien indépendant : montures choisies, conseil personnalisé, ajustements et réparations. Du mardi au vendredi.", ["Quotidien"], "maps"),
 ("r1125", "Jerome Florists (Madison Ave) : fleuriste", "Fleuriste", PRATIQUE, "1379 Madison Ave (angle 96th St), New York, NY 10128", (40.78704, -73.95411), ("4,8", "251"), "https://jeromeflorists.com/",
  {"0-4": "9-19", "5": "9-18", "6": "10-18"}, "Fleuriste de quartier depuis des décennies : bouquets du jour, plantes, compositions, livraison. Ouvert le dimanche.", ["Quotidien"], "bing"),
 ("r1126", "Cristal Flower Shop (106th St) : fleuriste", "Fleuriste", PRATIQUE, "234 E 106th St (entre 2nd et 3rd Ave), New York, NY 10029", (40.79080, -73.94340), ("4,6", "32"), "https://www.cristalflowershop.com/",
  {"0-2": "9-20:30", "3-5": "9-21", "6": "9-17"}, "Petit fleuriste ouvert tard tous les jours : bouquets, roses, plantes, ballons pour un anniversaire.", ["Quotidien"], "maps"),
 ("r1127", "Urgences de l'hôpital Mount Sinai (Madison Ave et 101st St)", "Urgences de l'hôpital", PRATIQUE, "1468 Madison Ave (angle 101st St), New York, NY 10029", (40.79022, -73.95234), ("2,9", "359"), "https://www.mountsinai.org/locations/mount-sinai/patient-care/emergency",
  {"0-6": "24"}, "Les urgences de l'hôpital Mount Sinai, ouvertes jour et nuit, pour ce qui ne peut pas attendre (douleur forte, blessure, malaise). Pour les petits soucis, l'urgent care CityMD de la 96th St va plus vite. Urgence grave : appeler le 911.", ["Quotidien", "Santé"], "maps"),
 ("r1128", "Urgences de l'hôpital Metropolitan (1st Ave et 97th St)", "Urgences de l'hôpital", PRATIQUE, "1901 1st Ave (entre 97th et 99th St), New York, NY 10029", (40.78536, -73.94564), ("3,3", "63"), "https://www.nychealthandhospitals.org/metropolitan/",
  {"0-6": "24"}, "Les urgences de l'hôpital public Metropolitan (NYC Health + Hospitals), ouvertes jour et nuit ; on y est soigné même sans assurance. Urgence grave : appeler le 911.", ["Quotidien", "Santé"], "maps"),
]
# Contrôle contre js/zones.js (zoneAt, marge 50 m) : aucun dans un secteur à éviter à toute heure ;
# ceux-ci sont au bord d'un secteur à éviter le soir. Metro Market Place (Madison et 109th, 24 h/24) écartée :
# une épicerie de nuit dans un secteur à éviter la nuit ne sert à rien.
CARVER, WASH = "Carver Houses, E 99th à E 106th St entre Madison et Park Ave", "Washington Houses, E 97th à E 104th St entre 2nd et 3rd Ave"
BORD = {"r1103": CARVER, "r1120": CARVER, "r1127": CARVER, "r1128": WASH, "r1108": "East Harlem, autour de Madison Ave et de la 110th St", "r1114": WASH, "r1117": WASH}
SRC = {"maps": "Google Maps", "bing": "Google Maps et Bing (jours de Noël)", "maps+bing": "Google Maps et Bing"}

def main():
    ex = json.loads((T / "extra_places.json").read_text(encoding="utf-8"))
    ids = {x[0] for x in L}
    old = {p["id"]: i for i, p in enumerate(ex["places"]) if p["id"] in ids}
    desc = json.loads((T / "descriptions.json").read_text(encoding="utf-8"))
    mh = json.loads((T / "maps_hours.json").read_text(encoding="utf-8"))
    for pid, name, ptype, cat, addr, (lat, lng), (note, n), url, hours, d, tags, src in L:
        p = {"id": pid, "name": name, "zone": "East Harlem & UES (103 St)", "address": addr, "price": "", "gf": "na", "gfLabel": "Sans objet",
             "gfNote": "Sans objet.", "booking": "Sans rendez-vous.", "hours": "", "about": d.split(" : ")[0].split(". ")[0] + ".",
             "tags": tags, "url": url, "rating": f"{note}/5 sur Google ({n} avis), relevé le 19 déc. 2026", "category": cat, "seasons": [],
             "verification": f"Vérifié le 19 déc. 2026 sur {SRC[src]} : ouvert, horaires de la semaine ; à 15 min au plus à pied de 103 St",
             "toConfirm": False, "priceNote": "", "auditNote": "", "sources": [f"{SRC[src]} (19 déc. 2026)"] + ([url] if url else []),
             "_enrich": [None, ptype, None, [lat, lng]]}
        if pid == "r1119": p["price"] = "Gratuit"
        if pid == "r1106": p["booking"] = "Sans rendez-vous ; place réservable en ligne."
        if pid in ("r1127", "r1128"):
            p["access"] = f"Au bord d'un secteur à éviter le soir ({BORD[pid]}) ; la nuit, y aller en taxi ou VTC jusqu'à l'entrée des urgences, ou appeler le 911"
        elif pid in BORD: p["access"] = f"Lieu en bordure d'un secteur à éviter le soir ({BORD[pid]}) ; y aller de jour ; le soir, taxi ou VTC jusqu'à la porte"
        if pid in old: ex["places"][old[pid]] = p  # remplace sur place (diff lisible)
        else: ex["places"].append(p)
        desc["places"][pid] = d
        mh["places"][pid] = {"openHours": week(hours), "override": True, "date": "relevé le 19 déc. 2026"}
    (T / "extra_places.json").write_text(json.dumps(ex, ensure_ascii=False, indent=1), encoding="utf-8")
    (T / "descriptions.json").write_text(json.dumps(desc, ensure_ascii=False, indent=1), encoding="utf-8")
    (T / "maps_hours.json").write_text(json.dumps(mh, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(L), "lieux du quotidien")

if __name__ == "__main__":
    main()
