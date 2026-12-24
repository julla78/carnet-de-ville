#!/usr/bin/env python3
"""Perles repérées via les comptes et la presse new-yorkaise qui relaient Instagram et TikTok
(Secret NYC, Untapped New York, Atly, The Infatuation, Resy, Time Out). Lot 1 : 47 fiches r1251-r1297,
toutes retenues dans la liste cochable du 20 déc. 2026.
Vérifié le 20 déc. 2026 sur Google Maps (Claude in Chrome) : ouvert, note >= 4,5,
nombre d'avis, coordonnées, horaires, places dehors (attribut « Outdoor seating ») et options sans gluten
(attribut « Gluten-free options »). Les jours touchés par Noël (marqués par Google) sont remplacés par
l'horaire d'un jour voisin, et la fiche le dit. Trajet à pied depuis la station la plus proche contrôlé
contre js/zones.js (3 tracés, marge 50 m) : aucun ne traverse ni ne frôle une zone.
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, re, sys
from urllib.parse import quote
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from practical import fmt_week  # noqa: E402

XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "20 déc. 2026"
SEL = "Perle de quartier"
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
JF = {"Mo": "lundi", "Tu": "mardi", "We": "mercredi", "Th": "jeudi", "Fr": "vendredi", "Sa": "samedi", "Su": "dimanche"}
PROXY = {"Mo": ["Tu", "We"], "Tu": ["We", "Mo"], "We": ["Tu", "Mo"], "Th": ["We", "Tu", "Mo"],
         "Fr": ["Th", "We", "Tu"], "Sa": ["Su", "Fr"], "Su": ["Sa"]}


def t2m(t, suf):
    h, m = (t.split(":") + ["0"])[:2]
    h, m = int(h) % 12, int(m)
    return (h + (12 if suf == "PM" else 0)) * 60 + m


def rng(r):
    a, b = [x.strip() for x in r.split("–")]
    bt, bs = b.split(" ")
    if " " in a:
        at, as_ = a.split(" ")
    else:
        at, as_ = a, bs
    s, e = t2m(at, as_), t2m(bt, bs)
    if " " not in a and s >= e and bs == "PM":
        s = t2m(at, "AM")
    if e <= s:
        e += 1440
    return [s, e]


def H(g):
    """« Su 12–10 PM|Mo HOL:Closed|… » (Google Maps) -> texte des horaires."""
    raw = dict(p.split(" ", 1) for p in g.split("|"))
    hol = [d for d in DAYS if raw.get(d, "").startswith("HOL:")]
    for d in hol:
        src = next((x for x in PROXY[d] if x in raw and not raw[x].startswith("HOL:")), None)
        raw[d] = raw[src] if src else raw[d][4:]
    week = {}
    for i, d in enumerate(DAYS):
        v = raw.get(d, "Closed")
        if v != "Closed":
            week[str(i)] = [rng(r) for r in v.split(",")]
    note = ""
    if hol:
        js = [JF[d] for d in DAYS if d in hol]
        note = f" ; {(', '.join(js[:-1]) + ' et ' + js[-1]) if len(js) > 1 else js[0]} déduit{'s' if len(js) > 1 else ''} des jours voisins (semaine de Noël)"
    return f"{fmt_week(week)} (Google Maps, relevé le {D}{note})"


def maps(q):
    return "https://www.google.com/maps/search/?api=1&query=" + quote(q)


V = (f"Vérifié le {D} sur Google Maps : ouvert, note, horaires ; trajet à pied depuis le métro "
     f"contrôlé contre les zones à éviter")
GF = {"na": "", "peu": "Peu d'options GF", "options": "Options GF", "100": "100 % GF"}
OUT = f"Google Maps : places dehors (« Outdoor seating »), relevé le {D}"

# id, nom, catégorie, zone, adresse, horaires Google, prix, gf, gfNote, about, desc, priceNote, tags, url,
# note, avis, trajet, dehors, cuisine, type, pays, [lat, lng], réservation, source
C_R, C_L, C_A, C_C, C_M = "Restaurants & Cafés", "Librairies, Papeterie & Cadeaux", "Cours & Ateliers", "Cinéma", "Danse & Musique"
ROWS = [
("r1251", "The Lavaux (bar à vins suisse dans une télécabine)", C_R, "Downtown", "630 Hudson St (entre Jane St et W 12th St), West Village, New York, NY 10014",
 "Su 12–10 PM|Mo 4–11 PM|Tu 12–11 PM|We 12–11 PM|Th 12–11 PM|Fr HOL:Closed|Sa 12 PM–1 AM", "$$$", "peu",
 "Fondue au fromage : demander des pommes de terre à la place du pain.",
 "Bar à vins suisses et fondue, servis dans une vraie télécabine de montagne des années 1970.",
 "Une télécabine rouge des Alpes suisses installée dans un bar du West Village : on s'y assoit à deux ou quatre, verre de chasselas à la main, fondue qui fume au milieu. Vins suisses rares à New York, ambiance chalet, guirlandes. Une soirée hors du temps, à réserver pour la télécabine.",
 "Environ 50 à 80 $ par personne avec le vin", ["Bar à vins", "Insolite", "Romantique", "Verre entre amies", SEL],
 "http://www.thelavauxwinebar.com/", "4,7", "457", "Métro A, C, E ou L jusqu'à 14 St / 8 Av, puis 5 min à pied", True,
 None, "Bar à vin", "CH", [40.73837, -74.00534], "Réservation conseillée, surtout pour la télécabine.", "Secret NYC"),
("r1252", "La Lanterna di Vittorio (jardin sous verrière et jazz, Village)", C_R, "Downtown", "129 MacDougal St (entre W 3rd St et W 4th St), Greenwich Village, New York, NY 10012",
 "Su 10 AM–1 AM|Mo 10 AM–1 AM|Tu 10 AM–1 AM|We 10 AM–1 AM|Th HOL:10 AM–1 AM|Fr HOL:Closed|Sa 10 AM–2 AM", "$$", "options",
 "Google signale des options sans gluten ; polenta et salades, demander au service.",
 "Café-restaurant italien de MacDougal St : jardin sous verrière, lanternes, cheminée, jazz live le soir.",
 "Une maison de 1830 du Greenwich Village, ses lanternes de cuivre, sa cheminée allumée l'hiver et, au fond, un jardin couvert d'une verrière. On y prend un café l'après-midi, un verre de vin et une petite assiette le soir, au son du jazz live dans la salle du bas. Le Village bohème comme on l'imagine.",
 "Environ 25 à 40 $ par personne", ["Italien", "Jardin", "Jazz", "Cozy", "Romantique", SEL],
 "http://lalanterna.nyc/", "4,5", "2545", "Métro A, B, C, D, E, F ou M jusqu'à W 4 St-Washington Sq, puis 3 min à pied", True,
 "Italienne", "Café", "IT", [40.73067, -74.00005], "Réservation conseillée le soir.", "The Infatuation"),
("r1253", "Little Charli (pizza au feu de bois et cours de pizza)", C_R, "Downtown", "271 Bleecker St (angle Morton St), West Village, New York, NY 10014",
 "Su 2–10 PM|Mo Closed|Tu 4–11 PM|We 4–11 PM|Th 4 PM–12 AM|Fr 4 PM–12 AM|Sa 2 PM–12 AM", "$$", "options",
 "Google signale des options sans gluten : demander la pâte sans gluten.",
 "Pizzeria au feu de bois du West Village, qui donne aussi des cours de pizza en petit groupe.",
 "Une petite pizzeria de Bleecker St au four à bois : pâte légère et bien levée, pizzas classiques ou créatives. Elle propose aussi des cours où l'on pétrit et garnit sa propre pizza autour d'une table commune, une jolie façon de rencontrer du monde.",
 "Environ 25 à 40 $ par personne", ["Pizza", "Cours de cuisine", "Rencontres", "Sans gluten", SEL],
 "https://littlecharli.com/", "4,9", "1013", "Métro 1 jusqu'à Christopher St-Sheridan Sq, puis 3 min à pied", True,
 "Pizza", "Restaurant", "IT", [40.73153, -74.00296], "Réservation conseillée, obligatoire pour les cours.", "Atly"),
("r1254", "LINES Atelier (dessin d'après modèle vivant, Bowery)", C_A, "Downtown", "21 E 1st St (entre Bowery et 2nd Ave), East Village, New York, NY 10003",
 None, "$", "na", "",
 "Atelier d'artistes qui organise des séances de dessin d'après modèle vivant, ouvertes à tous.",
 "Un atelier d'artistes et de tatoueurs du Bowery qui ouvre ses portes pour des séances de dessin d'après modèle vivant : on apporte son carnet, on dessine pendant deux ou trois heures, et on parle avec les autres dessinateurs à la pause. Les dates sont annoncées sur leur site et leur Instagram.",
 "Environ 20 à 40 $ la séance", ["Dessin", "Art", "Rencontres", "Âme d'artiste", SEL],
 "https://www.linesny.com/", "4,9", "190", "Métro F jusqu'à 2 Av, puis 2 min à pied", False,
 None, "Dessin & peinture", None, [40.72418, -73.99122], "Réserver sa place pour chaque séance (site ou Instagram).", "Atly"),
("r1255", "No Nazar (café-galerie ukrainien, East Village)", C_R, "Downtown", "280 E 10th St (entre 1st Ave et Ave A), East Village, New York, NY 10009",
 "Su 10 AM–5 PM|Mo 10 AM–5 PM|Tu 10 AM–5 PM|We 10 AM–5 PM|Th 10 AM–5 PM|Fr 10 AM–5 PM|Sa 10 AM–5 PM", "$", "peu", "",
 "Café ukrainien rempli d'œuvres d'artistes, DJ certains week-ends.",
 "Un petit café du quartier ukrainien de l'East Village, aux murs couverts d'œuvres d'artistes à vendre. Café, thé, pâtisseries, et des DJ certains week-ends. À deux pas de Tompkins Square Park et de St. Mark's Church.",
 "Environ 10 à 20 $", ["Café", "Art", "Bohème", SEL],
 "http://www.nonazar.co/", "4,6", "156", "Métro L jusqu'à 1 Av, puis 5 min à pied", False,
 None, "Café", "UA", [40.72800, -73.98307], "Sans réservation.", "Atly"),
("r1256", "Ngon Vietnamese Kitchen (bún chả de Hanoï)", C_R, "Downtown", "85 2nd Ave (entre E 4th St et E 5th St), East Village, New York, NY 10003",
 "Su 12–10 PM|Mo 12–4 PM,6–9:30 PM|Tu 12–4 PM,6–9:30 PM|We 12–4 PM,6–9:30 PM|Th 12–4 PM,6–9:30 PM|Fr 12–10 PM|Sa 12–10 PM", "$", "options",
 "Bún chả, phở et plats au riz : nouilles de riz, souvent naturellement sans gluten ; demander pour la sauce soja.",
 "Petit restaurant vietnamien : son bún chả Hà Nội a été élu l'un des meilleurs plats de 2026 par Time Out.",
 "Une salle simple de l'East Village et une cuisine du nord du Vietnam faite avec soin : le bún chả, porc grillé, vermicelles de riz, herbes fraîches et sauce aigre-douce à tremper, élu parmi les meilleurs plats de l'année par Time Out. Prix doux, accueil familial.",
 "Environ 20 à 30 $ par personne", ["Vietnamien", "Petit prix", "Sans gluten", SEL],
 "http://www.ngonvietkitchen.com/", "4,8", "152", "Métro F jusqu'à 2 Av, puis 5 min à pied", True,
 "Vietnamienne", "Restaurant", "VN", [40.72680, -73.98929], "Sans réservation.", "Time Out"),
("r1257", "Bar Chucho (petit bar mexicain caché, Two Bridges)", C_R, "Downtown", "37 Market St (entre Henry St et Madison St), Two Bridges, New York, NY 10002",
 "Su Closed|Mo Closed|Tu 5 PM–12 AM|We 5 PM–12 AM|Th 5 PM–12 AM|Fr 5 PM–2 AM|Sa 5 PM–2 AM", "$$", "peu",
 "Cocktails au mezcal ; petites assiettes au maïs, demander.",
 "Petit bar mexicain voisin du restaurant étoilé Corima : mezcal, cocktails et petites assiettes.",
 "Une adresse discrète au pied du pont de Manhattan, choisie par Time Out parmi le meilleur de 2026 : comptoir étroit, mezcals et cocktails soignés, quelques assiettes mexicaines à partager. Le voisin décontracté de Corima, le restaurant étoilé de la même rue.",
 "Environ 30 à 50 $ par personne", ["Bar à cocktails", "Mexicain", "Verre entre amies", SEL],
 maps("Bar Chucho 37 Market St New York"), "4,7", "61", "Métro F jusqu'à East Broadway, puis 6 min à pied", False,
 "Mexicaine", "Bar à cocktails", "MX", [40.71241, -73.99464], "Sans réservation.", "Time Out"),
("r1258", "Voyager Espresso (café caché sous terre, FiDi)", "Travailler", "Downtown", "110 William St (par le hall, niveau inférieur, côté métro), Financial District, New York, NY 10038",
 "Su Closed|Mo 7:30 AM–4 PM|Tu 7:30 AM–4 PM|We 7:30 AM–4 PM|Th 7:30 AM–4 PM|Fr 7:30 AM–4 PM|Sa Closed", "$", "options",
 "Google signale des options sans gluten (pâtisseries) ; demander.",
 "Café de spécialité caché sous un immeuble, dans le passage du métro : petit salon avec canapés et jeu d'échecs.",
 "Il faut traverser le hall du 110 William St et descendre vers le métro pour le trouver : un comptoir de café de spécialité, et à côté un petit salon tranquille avec canapés, lampes et un échiquier. Parfait pour lire ou travailler une heure au calme en plein Financial District. En semaine seulement.",
 "Environ 5 à 12 $", ["Café", "Travailler", "Insolite", "Calme", SEL],
 "http://voyagerespresso.com/", "4,8", "560", "Métro 2, 3, 4, 5, A, C, J ou Z jusqu'à Fulton St, puis 2 min à pied", False,
 None, "Café", None, [40.70884, -74.00701], "Sans réservation.", "Atly"),
("r1259", "Ramini Espresso (café vintage aux chants d'oiseaux, Garment District)", C_R, "Midtown", "265 W 37th St (entre 7th Ave et 8th Ave), Garment District, New York, NY 10018",
 None, "$", "options", "Google signale des options sans gluten ; demander.",
 "Petit espresso bar rétro où l'on entend des chants d'oiseaux à la place de la musique.",
 "Une bulle de calme dans le quartier de la mode : décor vintage, espresso et cappuccino à l'italienne, pâtisseries, et des chants d'oiseaux en fond sonore au lieu de la musique. Idéal pour une pause entre Penn Station et Times Square.",
 "Environ 5 à 15 $", ["Café", "Calme", "Insolite", SEL],
 "http://www.instagram.com/ramini.espresso.bar", "4,8", "412", "Métro A, C ou E jusqu'à 34 St-Penn Station, puis 4 min à pied", True,
 "Café italien", "Café", "IT", [40.75410, -73.99171], "Sans réservation.", "Atly"),
("r1260", "Tiny Dancer Coffee (café dans l'entrée du métro, 50 St)", C_R, "Midtown", "210 W 50th St, dans l'entrée sud de la station 50 St (ligne 1), New York, NY 10019",
 "Su 9 AM–5 PM|Mo 7 AM–6 PM|Tu 7 AM–6 PM|We 7 AM–6 PM|Th HOL:7 AM–3 PM|Fr HOL:Closed|Sa 9 AM–5 PM", "$", "peu", "",
 "Minuscule café installé dans l'entrée d'une station de métro, avec échiquier et prises.",
 "Le café le plus new-yorkais qui soit : un comptoir minuscule dans le couloir d'entrée de la station 50 St, avec quelques places, un échiquier et des prises. Bon café, pâtisseries, à deux pas des théâtres de Broadway.",
 "Environ 5 à 12 $", ["Café", "Insolite", "Typique NY", SEL],
 "https://tinydancercoffee.com/", "4,8", "286", "Métro 1 jusqu'à 50 St : le café est dans l'entrée sud de la station", False,
 None, "Café", None, [40.76145, -73.98452], "Sans réservation.", "Atly"),
("r1261", "Cafe Hatou (café éthiopien caché, Midtown East)", C_R, "Midtown", "875 3rd Ave, niveau inférieur (accès par l'entrée du métro, angle E 53rd St), New York, NY 10022",
 "Su Closed|Mo 8 AM–3:30 PM|Tu 8 AM–4 PM|We 8 AM–4 PM|Th 8 AM–4 PM|Fr HOL:Closed|Sa Closed", "$", "peu", "",
 "Petit café éthiopien au sous-sol, en semaine seulement : café préparé à la mode d'Addis-Abeba.",
 "Au sous-sol, près de l'entrée du métro Lexington Av/53 St : un petit comptoir tenu par une famille éthiopienne, café torréfié et préparé comme à Addis-Abeba, sandwichs et pâtisseries. Ouvert en semaine, jusqu'en milieu d'après-midi.",
 "Environ 5 à 15 $", ["Café", "Éthiopien", "Caché", SEL],
 "http://www.cafehatou.com/", "4,6", "80", "Métro E, M ou 6 jusqu'à Lexington Av/53 St - 51 St, puis 1 min à pied", False,
 "Éthiopienne", "Café", "ET", [40.75719, -73.96918], "Sans réservation.", "Atly"),
("r1262", "Madame George (speakeasy et jazz live, Little Brazil)", C_M, "Midtown", "45 W 45th St (entre 5th Ave et 6th Ave), Midtown, New York, NY 10036",
 "Su Closed|Mo 5 PM–12 AM|Tu 5 PM–2 AM|We 5 PM–2 AM|Th HOL:Closed|Fr HOL:Closed|Sa 5 PM–2 AM", "$$$", "na", "",
 "Bar à cocktails feutré dans l'esprit speakeasy, avec jazz live, surtout le mardi.",
 "Dans la petite rue brésilienne de Midtown, un bar intime aux lumières basses : cocktails soignés, velours, et du jazz live, avec une belle soirée le mardi. À deux rues de Times Square et pourtant loin de sa foule.",
 "Environ 20 $ le cocktail", ["Jazz", "Bar à cocktails", "Musique live", "Romantique", SEL],
 "https://www.madamegeorgenyc.com/", "4,7", "676", "Métro B, D, F ou M jusqu'à 47-50 Sts-Rockefeller Ctr, puis 3 min à pied", True,
 None, "Bar musical", None, [40.75636, -73.98110], "Réservation conseillée les soirs de jazz.", "Atly"),
("r1263", "Drawing Room (atelier d'art en accès libre, Midtown)", C_A, "Midtown", "242 W 30th St, 7e étage (entre 7th Ave et 8th Ave), New York, NY 10001",
 "Su 12–8 PM|Mo Closed|Tu 10 AM–6 PM|We 10 AM–6 PM|Th 10 AM–10 PM|Fr 10 AM–8 PM|Sa 1–8 PM", "$", "na", "",
 "Grand atelier créatif en libre accès : pass à la journée, matériel de dessin, peinture et poterie à peindre.",
 "On vient seule ou entre amies, on enlève ses chaussures, et on dessine, peint ou colore une poterie toute la journée, avec le matériel de l'atelier, le thé et le café compris. Pass journée de 25 $, ambiance de grande table créative où l'on discute avec ses voisins. Une autre adresse à Williamsburg (101 N 10th St).",
 "Pass journée 25 $ ; poteries à peindre de 15 à 115 $", ["Dessin", "Poterie", "Art", "Rencontres", "Âme d'artiste", SEL],
 "https://nycdrawingroom.com/", "4,7", "63", "Métro 1 jusqu'à 28 St, puis 4 min à pied", False,
 None, "Dessin & peinture", None, [40.74917, -73.99435], "Sans réservation ; tables de groupe sur réservation. Chaussettes demandées.", "Site du lieu"),
("r1264", "Sushi Nonaka (sushis et jardin caché, Upper West Side)", C_R, "Midtown", "410 Amsterdam Ave (entre W 79th St et W 80th St), Upper West Side, New York, NY 10024",
 None, "$$$", "options", "Sushis et sashimis : demander de la sauce tamari (sans gluten) et éviter les sauces sucrées.",
 "Comptoir de sushis japonais avec un jardin couvert caché à l'arrière.",
 "Derrière une façade discrète d'Amsterdam Ave, un comptoir de sushis tenu par un chef japonais : poisson très frais, omakase ou à la carte, et au fond un jardin couvert, rare dans le quartier. Une adresse de quartier pour une belle soirée.",
 "Environ 60 à 100 $ par personne", ["Japonais", "Sushis", "Jardin", "Romantique", SEL],
 "http://www.sushinonaka.com/", "4,7", "312", "Métro 1 jusqu'à 79 St, puis 3 min à pied", True,
 "Japonaise", "Restaurant", "JP", [40.78352, -73.97827], "Réservation conseillée.", "The Infatuation"),
("r1265", "The Fountain Bookshop (librairie et soda fountain, Washington Heights)", C_L, "Harlem & Bronx", "803 W 187th St (angle Fort Washington Ave), Washington Heights, New York, NY 10033",
 "Su 10 AM–8 PM|Mo 10 AM–8 PM|Tu 10 AM–8 PM|We 10 AM–8 PM|Th HOL:10 AM–5 PM|Fr HOL:Closed|Sa 10 AM–8 PM", "$", "peu", "Glaces et sodas : demander pour les biscuits.",
 "Librairie de quartier avec un comptoir à sodas et glaces à l'ancienne, sans alcool.",
 "Une librairie indépendante de Hudson Heights qui a remis au goût du jour la soda fountain : comptoir, tabourets, sodas et glaces, comme dans les années 1950. Livres choisis avec soin, rencontres et lectures, à deux pas de Fort Tryon Park et des Cloisters.",
 "Environ 5 à 15 $", ["Librairie", "Rétro", "Glaces", "Calme", SEL],
 "https://www.fountainbookshop.com/", "4,7", "90", "Métro A jusqu'à 181 St, puis 6 min à pied", False,
 None, "Librairie", "US", [40.85530, -73.93718], "Sans réservation.", "Untapped New York"),
("r1266", "Liz's Book Bar (librairie, café et bar à vins, Carroll Gardens)", C_L, "Brooklyn", "315 Smith St (entre President St et Union St), Carroll Gardens, Brooklyn, NY 11231",
 "Su 9 AM–9 PM|Mo 8 AM–9 PM|Tu 8 AM–9 PM|We 8 AM–9 PM|Th HOL:8 AM–2 PM|Fr HOL:Closed|Sa 9 AM–11 PM", "$$", "peu", "",
 "Librairie de 4 000 livres avec café le jour, verre de vin le soir, et rencontres d'auteurs.",
 "Une librairie lumineuse de Smith St où l'on peut lire avec un café le matin et un verre de vin le soir. Rayons choisis avec soin, fauteuils, rencontres d'auteurs et clubs de lecture : un lieu pour lire seule ou rencontrer d'autres lecteurs.",
 "Environ 5 à 25 $", ["Librairie", "Bar à vins", "Café cozy", "Rencontres", SEL],
 "https://lizsbookbar.com/", "4,8", "265", "Métro F ou G jusqu'à Carroll St, puis 2 min à pied", False,
 None, "Librairie", None, [40.68122, -73.99408], "Sans réservation.", "Untapped New York"),
("r1267", "Brooklyn Magic Shop (boutique et ateliers de magie)", C_A, "Brooklyn", "281 Smith St (entre Sackett St et Degraw St), Carroll Gardens, Brooklyn, NY 11231",
 "Su 12–5 PM|Mo Closed|Tu Closed|We Closed|Th Closed|Fr Closed|Sa 12–5 PM", "$", "na", "",
 "Boutique de magie avec ateliers de close-up et un petit théâtre de spectacles.",
 "Une boutique de magiciens comme on n'en fait plus : tours, cartes, livres, et des magiciens qui montrent comment faire. Ateliers de close-up pour adultes et petits spectacles dans le théâtre du fond. On repart avec un tour à montrer aux amis. Boutique ouverte le week-end, ateliers sur réservation.",
 "Ateliers environ 30 à 60 $", ["Insolite", "Atelier", "Spectacle", SEL],
 "http://www.brooklynmagicshop.com/", "5,0", "113", "Métro F ou G jusqu'à Carroll St, puis 4 min à pied", False,
 None, "Atelier & cours", None, [40.68235, -73.99323], "Ateliers et spectacles sur réservation (site).", "Atly"),
("r1268", "Molasses Books (livres d'occasion et bar, Bushwick)", C_L, "Brooklyn", "770 Hart St (angle Saint Nicholas Ave), Bushwick, Brooklyn, NY 11237",
 "Su 11 AM–12 AM|Mo 11 AM–12 AM|Tu 11 AM–12 AM|We 11 AM–12 AM|Th 11 AM–12 AM|Fr 11 AM–12 AM|Sa 11 AM–12 AM", "$", "na", "",
 "Petite librairie d'occasion avec café, bière et vin, ouverte jusqu'à minuit tous les jours.",
 "Le repaire des lecteurs de Bushwick : des piles de livres d'occasion, un comptoir où l'on sert café, bière et vin, et des lectures de poésie certains soirs. Bohème, sans prétention, ouvert jusqu'à minuit.",
 "Environ 5 à 15 $", ["Librairie", "Bohème", "Bar", SEL],
 "http://facebook.com/molassesbooks", "4,6", "472", "Métro M jusqu'à Knickerbocker Av, puis 5 min à pied", False,
 None, "Librairie", None, [40.70062, -73.92376], "Sans réservation.", "Untapped New York"),
("r1269", "Syndicated (cinéma-bar, film et dîner au fauteuil)", C_C, "Brooklyn", "40 Bogart St (angle Thames St), Bushwick, Brooklyn, NY 11206",
 "Su 3 PM–12 AM|Mo 5 PM–12 AM|Tu 5 PM–12 AM|We 5 PM–12 AM|Th HOL:Closed|Fr HOL:Closed|Sa HOL:Closed", "$", "peu",
 "Carte de bar (burgers, frites, salades) : demander.",
 "Cinéma-bar : classiques et films récents à petit prix, avec cocktails et plats servis au fauteuil.",
 "Un bar-restaurant avec une salle de cinéma au fond : on commande un cocktail et un plat, et on regarde un classique ou un film récent pour une dizaine de dollars, servi à sa place. Une soirée ciné originale et pas chère, à deux pas du métro Morgan Av.",
 "Billet environ 10 $ ; plats 15 à 25 $", ["Cinéma", "Ciné-dîner", "Bon plan new-yorkais", SEL],
 "https://syndicatedbk.com/", "4,6", "1045", "Métro L jusqu'à Morgan Av, puis 2 min à pied", True,
 None, "Ciné-dîner", None, [40.70484, -73.93301], "Réserver la séance sur le site.", "Secret NYC"),
("r1270", "Wonderville (bar de jeux vidéo indépendants, Bushwick)", "Rencontres", "Brooklyn", "1186 Broadway (entre Lafayette Ave et Kosciuszko St), Bushwick, Brooklyn, NY 11221",
 "Su 2 PM–2 AM|Mo 5 PM–2 AM|Tu 5 PM–2 AM|We 5 PM–2 AM|Th HOL:Closed|Fr HOL:Closed|Sa 2 PM–4 AM", "$", "na", "",
 "Bar d'arcade où l'on joue gratuitement à des jeux vidéo indépendants, avec soirées et concerts (21+).",
 "Une salle d'arcade qui ne ressemble à aucune autre : des jeux vidéo inventés par des créateurs indépendants, en accès libre, un bar, et des soirées, concerts et projections. On joue à deux contre des inconnus et la conversation vient toute seule.",
 "Entrée libre ; boissons environ 8 à 15 $", ["Jeux", "Insolite", "Rencontres", "Soirée", SEL],
 "http://wonderville.nyc/", "4,8", "682", "Métro J jusqu'à Kosciuszko St, puis 2 min à pied", True,
 None, "Rencontres & amitiés", None, [40.69237, -73.92746], "Sans réservation ; réservé aux 21+.", "Atly"),
("r1271", "Korkscrew Bistro (bistro de quartier et art local, Bed-Stuy)", C_R, "Brooklyn", "165 Tompkins Ave (angle Willoughby Ave), Bedford-Stuyvesant, Brooklyn, NY 11206",
 "Su 11:30 AM–10 PM|Mo Closed|Tu 4–10 PM|We 4–10 PM|Th 4–10 PM|Fr HOL:Closed|Sa 11:30 AM–11 PM", "$$", "peu",
 "Poulet rôti, poisson grillé, salades : demander les plats sans gluten.",
 "Bistro chaleureux aux influences françaises et espagnoles : fruits de mer, poulet rôti, brunch, art local aux murs.",
 "Un bistro de coin de rue, murs couverts d'œuvres d'artistes du quartier, bougies et vin au verre. Crevettes à l'ail, poulet rôti, branzino, steak au chimichurri, et un brunch apprécié le week-end. L'accueil fait partie du charme.",
 "Environ 35 à 55 $ par personne", ["Bistro", "Brunch", "Art", "Cozy", SEL],
 "https://korkscrewbistro.com/", "4,9", "335", "Métro G jusqu'à Myrtle-Willoughby Avs, puis 4 min à pied", True,
 "Française", "Restaurant", None, [40.69378, -73.94580], "Réservation conseillée.", "Atly"),
("r1272", "Lovebirds Wine Bar + Bistro (bar à vins intime, McGolrick Park)", C_R, "Brooklyn", "211 Nassau Ave (angle Russell St), Greenpoint, Brooklyn, NY 11222",
 "Su 1–11 PM|Mo Closed|Tu 3–10 PM|We 3–10 PM|Th HOL:Closed|Fr HOL:Closed|Sa 1–11 PM", "$$", "peu", "",
 "Petit bar à vins et bistro calme près de McGolrick Park, parfait pour lire un jour de pluie.",
 "Une petite salle chaleureuse en face de McGolrick Park : vins choisis, assiettes à partager, brunch le week-end. Calme, intime, de ces endroits où l'on peut rester avec un livre et un verre.",
 "Environ 30 à 50 $ par personne", ["Bar à vins", "Cozy", "Calme", SEL],
 "https://www.lovebirdsbk.com/", "4,7", "114", "Métro G jusqu'à Nassau Av, puis 8 min à pied", True,
 None, "Bar à vin", None, [40.72584, -73.94420], "Sans réservation.", "Secret NYC"),
("r1273", "Red Rover (café le jour, bar le soir, Greenpoint)", "Travailler", "Brooklyn", "928 Manhattan Ave (entre Kent St et Java St), Greenpoint, Brooklyn, NY 11222",
 "Su 8 AM–12 AM|Mo 8 AM–12 AM|Tu 8 AM–12 AM|We 8 AM–12 AM|Th 8 AM–12 AM|Fr 8 AM–2 AM|Sa 8 AM–2 AM", "$$", "peu", "",
 "Café où l'on peut travailler sur son ordinateur le jour, bar à cocktails le soir, canapés dehors.",
 "Le matin on y travaille avec un café, le soir les lumières baissent et les cocktails arrivent. Canapés dehors aux beaux jours, à une minute du métro Greenpoint Av : l'adresse idéale pour passer de l'ordinateur à l'apéritif.",
 "Environ 5 à 20 $", ["Café", "Travailler", "Bar à cocktails", "Terrasse", SEL],
 "http://www.redrover.nyc/", "4,7", "100", "Métro G jusqu'à Greenpoint Av, puis 1 min à pied", True,
 None, "Café", None, [40.73111, -73.95420], "Sans réservation.", "Secret NYC"),
("r1274", "Cafe Alula (café libanais et jardin, Greenpoint)", C_R, "Brooklyn", "252 Franklin St (entre Huron St et India St), Greenpoint, Brooklyn, NY 11222",
 "Su 8 AM–6 PM|Mo 7 AM–6 PM|Tu 7 AM–6 PM|We 7 AM–6 PM|Th 7 AM–6 PM|Fr 7 AM–6 PM|Sa 8 AM–6 PM", "$", "options",
 "Google signale des options sans gluten ; houmous, falafels et salades souvent sans gluten, demander pour le pain.",
 "Café libanais : mezze, falafels, man'ouché et café, dans un jardin arboré à l'arrière.",
 "Sur Franklin St, la rue la plus charmante de Greenpoint : un café libanais où l'on prend mezze, falafels et café à la cardamome, puis on file au fond, dans un jardin ombragé plein de plantes. Simple, maison, prix doux.",
 "Environ 15 à 25 $", ["Libanais", "Jardin", "Brunch", "Petit prix", SEL],
 "http://alulabrooklyn.com/", "4,5", "355", "Métro G jusqu'à Greenpoint Av, puis 6 min à pied", True,
 "Moyen-orientale", "Café", "LB", [40.73460, -73.95823], "Sans réservation.", "The Infatuation"),
("r1275", "Troost (vins nature et arrière-cour, Greenpoint)", C_R, "Brooklyn", "1011 Manhattan Ave (entre Huron St et Green St), Greenpoint, Brooklyn, NY 11222",
 "Su 1 PM–2 AM|Mo 4 PM–2 AM|Tu 4 PM–2 AM|We 4 PM–2 AM|Th 4 PM–2 AM|Fr 1 PM–2 AM|Sa 1 PM–2 AM", "$$", "na", "",
 "Bar de quartier : vins nature, martinis et une belle arrière-cour.",
 "Le bar préféré des habitants de Greenpoint : vins nature choisis, martinis bien faits, lumière douce, et au fond une grande arrière-cour plantée où l'on reste tard les soirs d'été.",
 "Environ 15 $ le verre", ["Bar à vins", "Vin naturel", "Jardin", SEL],
 "http://troostny.com/", "4,5", "229", "Métro G jusqu'à Greenpoint Av, puis 3 min à pied", True,
 None, "Bar à vin", None, [40.73345, -73.95499], "Sans réservation.", "The Infatuation"),
("r1276", "Balkan Grind (café turc préparé devant toi, Williamsburg)", C_R, "Brooklyn", "5 Withers St (angle Union Ave), Williamsburg, Brooklyn, NY 11211",
 "Su 9 AM–5 PM|Mo 9 AM–4 PM|Tu 9 AM–4 PM|We 9 AM–4 PM|Th 8 AM–4 PM|Fr 8 AM–4 PM|Sa 9 AM–5 PM", "$", "peu", "",
 "Petit café turc dans une maison : café cuit au sable, préparé devant les clients, douceurs des Balkans.",
 "Une petite boutique au rez-de-chaussée d'une maison de Williamsburg, où le café turc est cuit dans le sable chaud sous les yeux des clients, servi avec un loukoum. Un rituel de voyage, comme à Istanbul ou Sarajevo.",
 "Environ 5 à 12 $", ["Café", "Turc", "Voyage", SEL],
 "https://balkangrind.com/", "4,8", "300", "Métro L jusqu'à Lorimer St ou G jusqu'à Metropolitan Av, puis 6 min à pied", True,
 None, "Café", "TR", [40.71673, -73.95259], "Sans réservation.", "Atly"),
("r1277", "Café Miguel (café mexicain et patio caché, Williamsburg)", C_R, "Brooklyn", "636 Grand St (entre Leonard St et Manhattan Ave), Williamsburg, Brooklyn, NY 11211",
 "Su 8 AM–4 PM|Mo 8 AM–4 PM|Tu 8 AM–4 PM|We 8 AM–4 PM|Th 8 AM–4 PM|Fr 8 AM–4 PM|Sa 8 AM–4 PM", "$", "peu", "",
 "Café coloré à la déco mexicaine, avec un patio caché à l'arrière.",
 "Couleurs du Mexique, café de olla et cold brew, petites assiettes du matin, et un patio que peu de passants soupçonnent au fond de la salle. Chaleureux et souriant.",
 "Environ 8 à 20 $", ["Café", "Mexicain", "Jardin", SEL],
 maps("Café Miguel 636 Grand St Brooklyn"), "4,8", "505", "Métro L jusqu'à Lorimer St ou G jusqu'à Metropolitan Av, puis 6 min à pied", True,
 "Mexicaine", "Café", "MX", [40.71120, -73.94666], "Sans réservation.", "Atly"),
("r1278", "Iona (pub irlandais et cour sous un grand arbre, Williamsburg)", C_R, "Brooklyn", "180 Grand St (entre Bedford Ave et Driggs Ave), Williamsburg, Brooklyn, NY 11211",
 "Su 12 PM–2 AM|Mo 1 PM–2 AM|Tu 1 PM–2 AM|We 1 PM–2 AM|Th 1 PM–4 AM|Fr 1 PM–4 AM|Sa 12 PM–4 AM", "$", "na", "Cidre et vin sans gluten.",
 "Pub irlandais de quartier avec une arrière-cour ombragée sous un grand arbre.",
 "Un pub simple et convivial où l'on parle avec ses voisins de comptoir, et au fond une arrière-cour sous un grand arbre, rare à Williamsburg. Pinte, cidre, jeux, ambiance de village irlandais.",
 "Environ 8 à 12 $ le verre", ["Pub irlandais", "Jardin", "Verre entre amies", SEL],
 "http://ionabrooklyn.com/", "4,5", "415", "Métro L jusqu'à Bedford Av, puis 7 min à pied", True,
 None, "Bar", "IE", [40.71422, -73.96107], "Sans réservation.", "The Infatuation"),
("r1279", "Casa Ora (cuisine vénézuélienne comme à la maison, Williamsburg)", C_R, "Brooklyn", "148 Meserole St (entre Graham Ave et Humboldt St), East Williamsburg, Brooklyn, NY 11206",
 "Su 11 AM–4 PM,5–10 PM|Mo 5–10 PM|Tu HOL:Closed|We 5–10 PM|Th 5:30–11 PM|Fr 5:30–11 PM|Sa 11 AM–4 PM,5:30–11 PM", "$$", "options",
 "Google signale des options sans gluten ; arepas de maïs naturellement sans gluten.",
 "Restaurant vénézuélien au décor de salon familial : arepas, plats mijotés, brunch.",
 "On entre comme chez quelqu'un : lampes, bibelots, fauteuils, et une cuisine vénézuélienne généreuse, des arepas de maïs aux plats mijotés et au brunch du week-end. Chaleureux, parfait à deux ou entre amies.",
 "Environ 35 à 50 $ par personne", ["Vénézuélien", "Cozy", "Brunch", "Sans gluten", SEL],
 "http://casaoranyc.com/", "4,5", "1278", "Métro L jusqu'à Montrose Av, puis 5 min à pied", True,
 "Latino-américaine", "Restaurant", "VE", [40.70794, -73.94377], "Réservation conseillée.", "Resy"),
("r1280", "Titán (cantina du nord du Mexique, Dumbo)", C_R, "Brooklyn", "5 Front St (angle Old Fulton St), Dumbo, Brooklyn, NY 11201",
 "Su 11 AM–3 PM,5–10 PM|Mo Closed|Tu 5–10 PM|We 5–10 PM|Th HOL:5–10 PM|Fr HOL:Closed|Sa 11 AM–3 PM,5–10 PM", "$$", "peu",
 "Cuisine du nord du Mexique (tortillas de farine et de maïs) : demander les plats au maïs.",
 "Cantina du nord du Mexique sous le pont de Brooklyn, choisie par Time Out parmi le meilleur de 2026.",
 "Au pied du pont de Brooklyn, une cantina qui fait la cuisine du nord du Mexique, celle des grillades, du fromage fondu et des tortillas de farine. Salle chaleureuse, mezcal, et une balade le long de l'eau à la sortie.",
 "Environ 40 à 60 $ par personne", ["Mexicain", "Dumbo", "Brunch", SEL],
 "https://titan-nyc.com/", "4,8", "87", "Métro A ou C jusqu'à High St, puis 6 min à pied", True,
 "Mexicaine", "Restaurant", "MX", [40.70269, -73.99313], "Réservation conseillée.", "Time Out"),
("r1281", "Enso Cafe (petit café cozy et jazz doux, Park Slope)", C_R, "Brooklyn", "665 President St (entre 4th Ave et 5th Ave), Park Slope, Brooklyn, NY 11215",
 "Su 8 AM–4:30 PM|Mo 7:30 AM–5 PM|Tu 7:30 AM–5 PM|We 7:30 AM–5 PM|Th 7:30 AM–5 PM|Fr 7:30 AM–5 PM|Sa 8 AM–4:30 PM", "$", "options",
 "Google signale des options sans gluten ; demander.",
 "Petit café de quartier, jazz doux, latte à la cardamome.",
 "Un café minuscule et lumineux, du jazz doux en fond, un latte à la cardamome et quelques douceurs : de ces endroits où l'on revient parce qu'on s'y sent bien. Quelques places dehors aux beaux jours.",
 "Environ 5 à 15 $", ["Café", "Café cozy", "Calme", SEL],
 maps("Enso Cafe 665 President St Brooklyn"), "4,9", "444", "Métro R jusqu'à Union St, puis 4 min à pied", True,
 None, "Café", None, [40.67573, -73.98054], "Sans réservation.", "Atly"),
("r1282", "al di là Trattoria (pâtes maison, une institution de Park Slope)", C_R, "Brooklyn", "248 5th Ave (angle Carroll St), Park Slope, Brooklyn, NY 11215",
 "Su Closed|Mo 5–9:30 PM|Tu 5–9:30 PM|We 5–9:30 PM|Th HOL:Closed|Fr HOL:Closed|Sa 5–10 PM", "$$", "peu",
 "Polenta, risotto et viandes : demander les plats sans gluten.",
 "Trattoria vénitienne de quartier : pâtes maison servies dans des assiettes dépareillées.",
 "Depuis plus de vingt ans, la trattoria préférée de Park Slope : cuisine du nord de l'Italie, pâtes faites maison, lapin braisé, polenta, servis dans des assiettes dépareillées sous un lustre ancien. Chaleureuse et sans chichis, avec une cave à vin juste à côté.",
 "Environ 40 à 60 $ par personne", ["Italien", "Trattoria", "Cozy", SEL],
 "http://www.aldilatrattoria.com/", "4,5", "1115", "Métro R jusqu'à Union St, puis 4 min à pied", True,
 "Italienne", "Restaurant", "IT", [40.67531, -73.98143], "Réservation conseillée.", "Resy"),
("r1283", "Long Shadow Coffee (café dans l'arrière-cour d'un bar, Gowanus)", C_R, "Brooklyn", "543 3rd Ave (dans le bar Lowlands, entre 13th St et 14th St), Gowanus, Brooklyn, NY 11215",
 "Su 8 AM–3 PM|Mo 7:30 AM–4 PM|Tu 7:30 AM–4 PM|We 7:30 AM–4 PM|Th HOL:9 AM–1 PM|Fr HOL:Closed|Sa 8 AM–3 PM", "$", "peu", "",
 "Café installé le jour dans le bar Lowlands, avec son arrière-cour.",
 "Le matin, le bar Lowlands devient un café : on prend un excellent café et une pâtisserie, puis on s'installe dans l'arrière-cour plantée. Noté 5 sur 5, connu surtout des habitants.",
 "Environ 5 à 12 $", ["Café", "Jardin", "Caché", SEL],
 "https://www.longshadowcoffee.com/", "5,0", "204", "Métro R jusqu'à Prospect Av, puis 5 min à pied", True,
 None, "Café", None, [40.66858, -73.99319], "Sans réservation.", "Atly"),
("r1284", "Brooklyn Glass (initiation au verre soufflé, Gowanus)", C_A, "Brooklyn", "142 13th St (entre 2nd Ave et 3rd Ave), Gowanus, Brooklyn, NY 11215",
 "Su 10 AM–6 PM|Mo 10 AM–6 PM|Tu 10 AM–6 PM|We 10 AM–6 PM|Th 10 AM–6 PM|Fr 10 AM–6 PM|Sa HOL:Closed", "$$$", "na", "",
 "Atelier de verre soufflé : initiations où l'on repart avec son verre, son vase ou son presse-papier.",
 "Un vrai atelier de souffleurs de verre, fours à 1 000 degrés, où l'on apprend en petit groupe à cueillir, souffler et façonner le verre en fusion. Initiations d'une à trois heures, et l'on repart avec sa pièce une fois refroidie. Spectaculaire et apaisant.",
 "Initiation environ 100 à 200 $", ["Atelier", "Art", "Insolite", "Âme d'artiste", SEL],
 "http://www.brooklynglass.com/", "4,8", "182", "Métro F, G ou R jusqu'à 4 Av-9 St, puis 6 min à pied", False,
 None, "Atelier & cours", None, [40.66921, -73.99354], "Réservation obligatoire (site).", "Atly"),
("r1285", "Sunrise Espresso Bar (café jaune soleil, Sunset Park)", C_R, "Brooklyn", "652 5th Ave (angle 19th St), Sunset Park, Brooklyn, NY 11215",
 "Su 7 AM–7 PM|Mo 7 AM–9 PM|Tu 7 AM–9 PM|We 7 AM–9 PM|Th HOL:7 AM–2 PM|Fr HOL:Closed|Sa 7 AM–9 PM", "$", "peu", "",
 "Espresso bar lumineux et souriant, cuisine ouverte, petit-déjeuner et brunch.",
 "Un café peint en jaune soleil, cuisine ouverte, petits-déjeuners et brunchs maison, ouvert dès 7 h. L'accueil est si chaleureux qu'il est noté 4,9. À quelques rues du cimetière de Green-Wood.",
 "Environ 10 à 25 $", ["Café", "Brunch", "Petit-déjeuner", SEL],
 "http://sunriseespressobar.com/", "4,9", "533", "Métro R jusqu'à Prospect Av, puis 4 min à pied", True,
 None, "Café", None, [40.66249, -73.99253], "Sans réservation.", "Atly"),
("r1286", "Healing Bean Cafe (café fleuri et ateliers d'art, Bay Ridge)", C_R, "Brooklyn", "7904 3rd Ave (angle 79th St), Bay Ridge, Brooklyn, NY 11209",
 "Su 9 AM–9 PM|Mo 8 AM–9 PM|Tu 8 AM–9 PM|We 8 AM–9 PM|Th HOL:8 AM–6 PM|Fr 8 AM–9 PM|Sa 9 AM–9 PM", "$", "peu", "",
 "Café-salon de thé rempli de fleurs, latte à la lavande, ateliers d'art.",
 "Des fleurs partout, des tasses dépareillées, un latte à la lavande : un café féerique et doux, qui organise aussi des ateliers d'art et de peinture. Un lieu où se faire du bien, au cœur de Bay Ridge.",
 "Environ 8 à 20 $", ["Café", "Café cozy", "Art", "Bien-être", SEL],
 "https://www.healingbeancafe.com/", "4,9", "747", "Métro R jusqu'à 77 St, puis 5 min à pied", True,
 None, "Café", None, [40.62844, -74.02921], "Sans réservation ; ateliers sur réservation.", "Atly"),
("r1287", "Cafe Mado (salle lumineuse sur jardin, Prospect Heights)", C_R, "Brooklyn", "791 Washington Ave (entre Sterling Pl et St Johns Pl), Prospect Heights, Brooklyn, NY 11238",
 "Su 10:30 AM–3 PM,5–9 PM|Mo 5:30–9 PM|Tu Closed|We 5:30–9 PM|Th HOL:4–9 PM|Fr HOL:Closed|Sa 10:30 AM–3 PM,5–10 PM", "$$", "peu", "",
 "Restaurant de saison dans une salle éclairée sur un jardin, brunch et dîners soignés.",
 "Une salle lumineuse ouverte sur un jardin, des plats de saison soignés, un brunch apprécié le week-end : romantique sans être guindé, à trois minutes du Brooklyn Museum et du jardin botanique.",
 "Environ 40 à 60 $ par personne", ["Brunch", "Jardin", "Romantique", SEL],
 "http://www.cafemadonyc.com/", "4,6", "287", "Métro 2 ou 3 jusqu'à Eastern Pkwy-Brooklyn Museum, puis 3 min à pied", True,
 None, "Restaurant", None, [40.67291, -73.96263], "Réservation conseillée.", "Resy"),
("r1288", "Risbo (comptoir méditerranéen-caribéen et patio, Prospect Lefferts)", C_R, "Brooklyn", "701 Flatbush Ave (angle Winthrop St), Prospect Lefferts Gardens, Brooklyn, NY 11225",
 "Su 11 AM–3 PM,5–10 PM|Mo 11 AM–3 PM,5–10 PM|Tu 11 AM–3 PM,5–10 PM|We 11 AM–3 PM,5–10 PM|Th HOL:11 AM–3 PM,5–10 PM|Fr HOL:Closed|Sa 11 AM–3 PM,5–10 PM", "$", "options",
 "Google signale des options sans gluten ; bols et grillades, demander.",
 "Comptoir aux saveurs méditerranéennes et caribéennes, patio avec coussins et guirlandes lumineuses.",
 "Une cuisine métissée, entre Méditerranée et Caraïbes, servie au comptoir à prix doux, et un patio de coussins et de guirlandes lumineuses à l'arrière. Juste à côté du Prospect Park.",
 "Environ 15 à 30 $ par personne", ["Méditerranéen", "Caribéen", "Terrasse", "Petit prix", SEL],
 "http://www.risbobk.com/", "4,5", "1144", "Métro B ou Q jusqu'à Parkside Av, puis 2 min à pied", True,
 "Méditerranéenne", "Comptoir & street food", "INTL", [40.65606, -73.95979], "Sans réservation.", "The Infatuation"),
("r1289", "OffCity (bar à cocktails façon Broadway et jardin caché, Astoria)", C_R, "Queens & Îles", "32-11 Broadway (entre 32nd St et 33rd St), Astoria, NY 11106",
 "Su 11 AM–12 AM|Mo 4 PM–12 AM|Tu 4 PM–12 AM|We 4 PM–12 AM|Th 4 PM–1 AM|Fr 3 PM–2 AM|Sa 11 AM–2 AM", "$$", "na", "",
 "Bar à cocktails au décor de théâtre de Broadway, avec un jardin caché.",
 "Rideaux de velours, lumières de loges, affiches de comédies musicales : un bar d'Astoria qui joue au théâtre, avec des cocktails soignés et un jardin caché au fond. Noté 4,9 par plus de 700 personnes.",
 "Environ 15 à 18 $ le cocktail", ["Bar à cocktails", "Jardin", "Théâtre", "Verre entre amies", SEL],
 "https://www.offcityastoria.com/", "4,9", "743", "Métro N ou W jusqu'à Broadway, puis 2 min à pied", True,
 None, "Bar à cocktails", None, [40.76154, -73.92404], "Réservation conseillée le week-end.", "Atly"),
("r1290", "DiWine (bar à vins nature et banquettes à rideaux, Astoria)", C_R, "Queens & Îles", "41-15 31st Ave (entre 41st St et 42nd St), Astoria, NY 11103",
 "Su 4–11 PM|Mo 5 PM–12 AM|Tu 5 PM–12 AM|We 5 PM–12 AM|Th HOL:5 PM–12 AM|Fr HOL:Closed|Sa 5 PM–1 AM", "$$", "peu", "",
 "Bar à vins nature sombre et jazzy, banquettes à rideaux, vrai menu de dîner.",
 "Lumière tamisée, jazz, banquettes fermées par des rideaux : le bar à vins le plus intime d'Astoria. Vins nature choisis et une vraie carte de dîner pour rester toute la soirée.",
 "Environ 40 à 60 $ par personne", ["Bar à vins", "Vin naturel", "Romantique", "Jazz", SEL],
 "http://www.diwineonline.com/", "4,6", "597", "Métro M ou R jusqu'à 46 St, puis 7 min à pied", True,
 None, "Bar à vin", None, [40.76082, -73.91564], "Réservation conseillée.", "Resy"),
("r1291", "The Kasbah Café (café algérien et musique live, Sunnyside)", C_R, "Queens & Îles", "39-19 Greenpoint Ave (entre 39th Pl et 40th St), Sunnyside, NY 11104",
 "Su 11:30 AM–9:30 PM|Mo Closed|Tu 11:30 AM–9:30 PM|We 11:30 AM–9:30 PM|Th 11:30 AM–9:30 PM|Fr 3–9:30 PM|Sa 11:30 AM–9:30 PM", "$", "peu",
 "Couscous de blé ; tajines et grillades, demander.",
 "Café algérien : thé à la menthe, pâtisseries, tajines, couscous le dimanche, musique live.",
 "Un petit café d'Afrique du Nord à Sunnyside : thé à la menthe, pâtisseries au miel, tajines, et le couscous du dimanche. Certains soirs, des musiciens jouent du chaâbi. Un vrai voyage, noté 4,9.",
 "Environ 15 à 25 $", ["Algérien", "Musique live", "Voyage", "Petit prix", SEL],
 "https://thekasbahcafe.com/", "4,9", "585", "Métro 7 jusqu'à 40 St-Lowery St, puis 7 min à pied", True,
 "Marocaine", "Café", "DZ", [40.73899, -73.92667], "Sans réservation.", "Atly"),
("r1292", "Upstairs Cocktail Bar (speakeasy au-dessus d'un poulet frit, Jackson Heights)", C_R, "Queens & Îles", "71-22 Roosevelt Ave, 1er étage (entrée par Unidentified Flying Chickens), Jackson Heights, NY 11372",
 None, "$$", "na", "",
 "Bar à cocktails caché à l'étage d'une boutique de poulet frit coréen.",
 "On entre par une boutique de poulet frit coréen et on monte l'escalier : en haut, un bar à cocktails feutré, places au premier arrivé. Une vraie cachette de Jackson Heights.",
 "Environ 15 $ le cocktail", ["Bar à cocktails", "Caché", "Insolite", SEL],
 "https://upstairscocktailbar.com/", "4,6", "113", "Métro 7 jusqu'à 69 St, puis 3 min à pied", True,
 None, "Bar à cocktails", None, [40.74637, -73.89405], "Sans réservation ; places au premier arrivé.", "Secret NYC"),
("r1293", "Red Sorghum (bistro chinois aux lanternes, Long Island City)", C_R, "Queens & Îles", "28-03 Jackson Ave (angle Queens Plaza South), Long Island City, NY 11101",
 "Su 11:30 AM–10 PM|Mo 11:30 AM–10 PM|Tu 11:30 AM–10 PM|We 11:30 AM–10 PM|Th HOL:11:30 AM–10 PM|Fr HOL:11:30 AM–10 PM|Sa 11:30 AM–11 PM", "$$", "peu",
 "Cuisine du Hunan et du Sichuan, beaucoup de sauce soja : demander.",
 "Bistro chinois aux lanternes anciennes : cuisine du Hunan et du Sichuan.",
 "Lanternes rouges, bois sombre, ambiance de vieux Shanghai : une salle chaleureuse à deux pas de Queens Plaza, et une cuisine du Hunan et du Sichuan relevée et généreuse, à partager.",
 "Environ 30 à 45 $ par personne", ["Chinois", "Sichuan", "Cozy", SEL],
 "https://redsorghumlic.com/", "4,5", "1375", "Métro E, M ou R jusqu'à Queens Plaza, puis 2 min à pied", True,
 "Chinoise", "Restaurant", "CN", [40.74850, -73.93904], "Réservation conseillée le soir.", "Resy"),
("r1294", "Rolo's (cuisine au feu de bois, Ridgewood)", C_R, "Queens & Îles", "8-53 Onderdonk Ave (angle Woodward Ave), Ridgewood, NY 11385",
 "Su 11 AM–3 PM,5–10 PM|Mo 5–10 PM|Tu 5–10 PM|We 5–10 PM|Th HOL:Closed|Fr HOL:Closed|Sa 11 AM–3 PM,5–11 PM", "$$", "peu",
 "Viandes et légumes grillés au feu de bois ; pâtes et pains maison avec gluten : demander.",
 "Restaurant de quartier au grill à bois : grandes assiettes à partager, brunch, pains maison.",
 "Le restaurant pour lequel les New-Yorkais traversent la ville : un grand grill à bois, des viandes fumées et des légumes grillés servis en grandes assiettes à partager, des pains et pâtes maison, un brunch réputé. Salle chaleureuse et animée.",
 "Environ 40 à 60 $ par personne", ["Américain", "Feu de bois", "Brunch", SEL],
 "http://www.rolosnyc.com/", "4,5", "2012", "Métro M jusqu'à Forest Av, puis 4 min à pied", True,
 "Américaine", "Restaurant", "US", [40.70194, -73.90354], "Réservation conseillée.", "Resy"),
("r1295", "Topos Too (librairie-café et soirées, Ridgewood)", C_L, "Queens & Îles", "59-22 Myrtle Ave (entre Putnam Ave et Catalpa Ave), Ridgewood, NY 11385",
 "Su 8 AM–8 PM|Mo 8 AM–8 PM|Tu 8 AM–8 PM|We 8 AM–8 PM|Th HOL:8 AM–4 PM|Fr HOL:Closed|Sa 8 AM–8 PM", "$", "peu", "",
 "Librairie de livres neufs avec café et lieu de rencontres, petite sœur de la librairie Topos.",
 "La petite sœur de Topos, la librairie d'occasion de Ridgewood : livres neufs choisis, café, et une salle où ont lieu lectures, clubs et soirées. Une communauté de lecteurs, un endroit où l'on revient.",
 "Environ 5 à 20 $", ["Librairie", "Café", "Rencontres", SEL],
 "http://toposbookstore.com/", "4,7", "183", "Métro M jusqu'à Forest Av, puis 7 min à pied", False,
 None, "Librairie", None, [40.70036, -73.89894], "Sans réservation.", "Untapped New York"),
("r1296", "Busy Bee Coffee (café jazzy et jardin, Flushing)", C_R, "Queens & Îles", "35-20 Leavitt St (entre 35th Ave et 37th Ave), Flushing, NY 11354",
 "Su 7 AM–6 PM|Mo 7 AM–6 PM|Tu 7 AM–6 PM|We 7 AM–6 PM|Th HOL:7 AM–6 PM|Fr HOL:7 AM–6 PM|Sa 7 AM–6 PM", "$", "options",
 "Google signale des options sans gluten ; demander.",
 "Café cozy, jazz, arrière-cour et happy hour en semaine.",
 "Plus de 1 300 avis à 4,9 sur 5 : la pépite de Flushing. Du jazz, des fauteuils, un brunch maison et une arrière-cour au calme, à quelques rues de l'effervescence de Main St.",
 "Environ 10 à 20 $", ["Café", "Café cozy", "Jardin", "Brunch", SEL],
 "http://coffeebusybee.com/", "4,8", "1399", "Métro 7 jusqu'à Flushing-Main St, puis 7 min à pied", True,
 None, "Café", None, [40.76438, -73.82908], "Sans réservation.", "Atly"),
("r1297", "The Lit. Bar (librairie et bar à vins, Mott Haven)", C_L, "Harlem & Bronx", "131 Alexander Ave (entre E 134th St et E 135th St), Mott Haven, Bronx, NY 10454",
 "Su 12–6 PM|Mo Closed|Tu 2–7 PM|We 2–7 PM|Th HOL:Closed|Fr HOL:Closed|Sa 12–8 PM", "$", "na", "",
 "La seule librairie générale du Bronx, avec un bar à vins et des rencontres d'auteurs.",
 "Fondée par une habitante qui voulait une librairie dans son quartier : des rayons lumineux, un bar à vins au fond, des rencontres d'auteurs et des clubs de lecture. Un lieu de quartier chaleureux, à visiter de jour.",
 "Environ 5 à 20 $", ["Librairie", "Bar à vins", "Rencontres", SEL],
 "http://www.thelitbar.com/", "4,8", "437", "Métro 6 jusqu'à 3 Av-138 St, puis 5 min à pied (de jour)", False,
 None, "Librairie", None, [40.80721, -73.92757], "Sans réservation.", "Untapped New York"),
]

FIX_H = {  # horaires lus ailleurs que sur Google Maps (fiche Maps sans horaires)
 "r1254": "Séances selon le calendrier publié sur le site et l'Instagram de l'atelier",
 "r1259": "Horaires sur l'Instagram du café (Google Maps ne les indique pas)",
 "r1264": f"Tous les jours 11h30-16h30 et 17h-23h (Yelp, relevé le {D})",
 "r1292": f"Lun-jeu 18h-0h30, ven-sam 18h-2h30 (site du bar, relevé le {D})",
}
SRC = {"Secret NYC": "https://secretnyc.co/best-micro-experiences-nyc/",
       "Untapped New York": "https://www.untappedcities.com/bookstore-bar-nyc/",
       "Atly": "https://www.atly.com/united-states/new-york/best-coffee-hidden-gems",
       "The Infatuation": "https://www.theinfatuation.com/new-york/guides/secret-patios-nyc",
       "Resy": "https://blog.resy.com/2025/10/cozy-restaurants-nyc/",
       "Time Out": "https://www.timeout.com/newyork/things-to-do/best-of-the-city-the-20-best-things-time-out-new-york-editors-saw-ate-and-visited-in-2026",
       "Site du lieu": "https://www.nycdrawingroom.com/visit"}


def build():
    out = []
    for (i, name, cat, zone, addr, g, px, gf, gfn, about, desc, pn, tags, url, note, n, trip, dehors,
         cui, typ, ctry, ll, book, src) in ROWS:
        k = len(px)
        f = dict(id=i, name=name, category=cat, zone=zone, address=addr,
                 hours=FIX_H.get(i) or H(g), price=px, priceFlags={"free": False, "min": k, "max": k},
                 priceNote=pn, gf=gf, gfLabel=GF[gf], about=about, desc=desc, tags=tags, url=url,
                 rating=f"{note}/5 sur Google ({n} avis), relevé le {D}", verification=V,
                 sources=[maps(name.split(" (")[0] + ", " + addr), SRC[src]], trip=trip,
                 booking=book, seasons=[], toConfirm=False, auditNote="",
                 _enrich=[cui, typ, ctry, ll])
        if gfn:
            f["gfNote"] = gfn
        if dehors:
            f["outdoor"], f["outdoorSource"] = "terrasse", OUT
        out.append(f)
    return out


if __name__ == "__main__":
    x = json.loads(XP.read_text(encoding="utf-8"))
    d = json.loads(DP.read_text(encoding="utf-8"))
    ids = [p["id"] for p in x["places"]]
    for n in build():
        n = dict(n)
        d["places"][n["id"]] = n.pop("desc")
        if n["id"] in ids:
            x["places"][ids.index(n["id"])] = n
        else:
            x["places"].append(n)
    XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(ROWS), "fiches ajoutées ou mises à jour")
