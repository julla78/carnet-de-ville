#!/usr/bin/env python3
"""Perles cachées, 2e lot (19 déc. 2026) : fiches r968-r977 + tag « Perle cachée » sur 14 fiches existantes.
Choisies par Julie le 19 déc. (« tout ce qui passe le test ») : chaque adresse testée avec js/zones.js
(zoneAt, aucune à moins de 50 m d'une zone à éviter le soir). The Owl Music Parlor écarté (fermé fin 2025).
Relançable (idempotent). À lancer après tools/perles_2026_12_19.py et avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "19 déc. 2026"
def R(note, n=None): return f"{note}/5 sur Google" + (f" ({n} avis)" if n else "") + f", relevé le {D}"
def V(extra): return f"Vérifié le {D} : ouvert ; zones à éviter le soir contrôlées (aucune à moins de 300 m) ; {extra}"
BASE = dict(price="$", priceFlags={"free": False, "min": 1, "max": 1}, seasons=[], toConfirm=False, auditNote="", booking="Sans réservation.")
PEU = dict(gf="peu", gfLabel="Peu d'options GF")
OPT = dict(gf="options", gfLabel="Options GF")
NA = dict(gf="na", gfLabel="Sans objet", gfNote="")

NEW = [
 dict(BASE, **PEU, id="r968", name="Lexington Candy Shop (comptoir de 1925, Lexington et 83rd)", category="Restaurants & Cafés", zone="East Harlem & UES (103 St)",
  address="1226 Lexington Ave (angle 83rd St), New York, NY 10028",
  hours=f"Lun-ven 7h-18h ; sam 8h-18h ; dim 8h-16h (site officiel, relevé le {D})",
  about="Luncheonette ouverte en 1925 et restée dans son jus : comptoir, tabourets, milkshakes et egg creams faits à l'ancienne.",
  desc="Ouverte en 1925, cette luncheonette de l'Upper East Side n'a presque pas changé : long comptoir, tabourets pivotants, vieux mixeur à milkshakes, carrelage d'origine. On y prend un egg cream (lait, sirop de chocolat et eau gazeuse, sans œuf ni crème), un milkshake ou un petit-déjeuner servi toute la journée : pancakes, French toast, omelettes, burgers, sundaes.",
  gfNote="Carte de diner classique au blé ; omelettes et œufs sans pain possibles, rien de certifié sans gluten.",
  priceNote="Petit budget (diner de quartier)", tags=["Perle cachée", "Institution", "Typique NY", "Petit-déjeuner", "Goûter"],
  url="https://lexingtoncandyshop.com", rating=f"Institution ouverte depuis 1925, toujours en activité (site officiel et Wikipedia, relevé le {D})",
  verification=V("site officiel (horaires), Wikipedia (histoire), Secret NYC (centenaire)"),
  sources=["https://lexingtoncandyshop.com", "https://en.wikipedia.org/wiki/Lexington_Candy_Shop", "https://secretnyc.co/lexington-candy-shop-turns-100/"],
  _enrich=["Américaine", "Restaurant", "US", [40.7774, -73.9540]]),
 dict(BASE, **PEU, id="r969", name="The Chipped Cup (café avec jardin caché, Hamilton Heights)", category="Travailler", zone="Harlem & Bronx",
  address="3610 Broadway (entre 148th et 149th St), New York, NY 10031",
  hours=f"Lun-ven 7h-17h ; sam-dim 8h-17h (relevé le {D})",
  about="Petit café de quartier aux allures de speakeasy, avec un grand jardin à l'arrière : calme le matin, parfait pour lire ou travailler.",
  desc="Derrière une façade discrète de Broadway, un café de quartier tout en bois et bric-à-brac, avec au fond un grand jardin et une terrasse en bois. Le matin, c'est calme : on y lit, on travaille, on discute. Café, lattes, muffins, gaufres et quelques plats végétariens. À deux pas du métro 1 (145th St) et du quartier historique de Hamilton Heights.",
  gfNote="Pâtisseries et gaufres au blé ; rien de sans gluten signalé.",
  priceNote="Petit budget", tags=["Perle cachée", "Café cozy", "Télétravail", "Jardin", "Harlem"],
  url="", rating=R("4,6", 888), verification=V("Google Maps (note, ouvert), Spinach (horaires, jardin)"),
  sources=["https://spinach.guide/venues/the-chipped-cup-153049/"],
  _enrich=[None, "Café", None, [40.8291, -73.9467]]),
 dict(BASE, **PEU, id="r970", name="Housing Works Bookstore Café (librairie solidaire, SoHo)", category="Librairies, Papeterie & Cadeaux", zone="Downtown",
  address="126 Crosby St (entre Houston et Prince St), New York, NY 10012",
  hours=f"Lun-sam 11h-19h ; dim 11h-17h (site officiel, relevé le {D})",
  about="Grande librairie d'occasion avec mezzanine en bois et café : tous les bénéfices financent une association.",
  desc="Une grande salle aux étagères en bois sur deux niveaux, avec mezzanine et escaliers en colimaçon, remplie de livres d'occasion donnés, de vinyles et de CD. Au fond, un petit café (café, vin, bière, en-cas) pour lire sur place. 100 % des bénéfices vont à l'association Housing Works. Lectures et soirées certains soirs.",
  gfNote="Petite carte d'en-cas ; rien de sans gluten signalé.",
  priceNote="Livres d'occasion à petits prix", tags=["Perle cachée", "Café cozy", "Livres", "Seule", "Pluie"],
  url="https://www.housingworks.org/locations/bookstore-cafe", rating=R("4,6"),
  verification=V("site officiel (horaires, café, bénéfices reversés), Time Out"),
  sources=["https://www.housingworks.org/locations/bookstore-cafe", "https://timeout.com/newyork/shopping/housing-works-bookstore-cafe-1"],
  _enrich=[None, "Librairie", None, [40.7247, -73.9965]]),
 dict(BASE, **PEU, id="r971", name="Cafe con Libros (librairie-café féministe, Crown Heights)", category="Librairies, Papeterie & Cadeaux", zone="Brooklyn",
  address="724 Prospect Pl (entre Rogers et Nostrand Ave), Brooklyn, NY 11216",
  hours=f"En journée, souvent 10h-16h ; horaires variables selon le jour (relevé le {D})",
  about="Minuscule librairie-café féministe ouverte par un couple : romans de femmes, café, club de lecture.",
  desc="Une toute petite librairie-café de Crown Heights, consacrée aux autrices et aux livres féministes. Son nom vient du « café con leche » du Panama, le pays des parents de la fondatrice. On y boit un café entre les étagères, on y trouve un club de lecture et des rencontres d'autrices, de films et de jeux. Ambiance de quartier, très accueillante.",
  gfNote="Boissons surtout ; rien de sans gluten signalé.",
  priceNote="Petit budget", tags=["Perle cachée", "Café cozy", "Livres", "Femmes", "Seule"],
  url="", rating=R("4,7", 274), auditNote="Horaires variables : vérifier sur Google Maps le jour même.",
  verification=V("Google Maps (note), Wikipedia et Brownstoner (concept, fondateurs)"),
  sources=["https://en.wikipedia.org/wiki/Caf%C3%A9_con_Libros", "https://www.brownstoner.com/brooklyn-life/crown-heights-bookstore-cafe-con-libros-724-prospect-place-feminist-bookclub-kalima-desuze"],
  _enrich=[None, "Librairie", None, [40.6745, -73.9518]]),
 dict(BASE, **OPT, id="r972", name="Hibiscus Brew (café caribéen, Flatbush)", category="Restaurants & Cafés", zone="Brooklyn",
  address="546 Flatbush Ave (près de Lincoln Rd, au bord de Prospect Park), Brooklyn, NY 11225",
  hours=f"Lun-ven 7h30-18h ; sam-dim 8h30-18h (relevé le {D})",
  about="Café caribéen coloré : lattes au red velvet, glace à l'hibiscus, pâtisseries végétaliennes et options sans gluten.",
  desc="À deux pas de Prospect Park, un café caribéen : murs colorés, musique des îles, lattes red velvet, thé et glace molle à l'hibiscus ou au matcha, pâtisseries végétaliennes. Le métro Prospect Park (B, Q, S) est à quelques minutes, pratique avant ou après une balade dans le parc.",
  gfNote="Options sans gluten proposées (cookies notamment) : demander au comptoir.",
  priceNote="Petit budget", tags=["Perle cachée", "Café cozy", "Goûter", "Prospect Park"],
  url="", rating=R("4,8", 418), verification=V("Google Maps (note), Spinach (horaires, options sans gluten), EatOkra"),
  sources=["https://spinach.guide/venues/hibiscus-brew-161681/", "https://www.eatokra.com/businesses/hibiscus-brew"],
  _enrich=["Latino-caribéenne", "Café", None, [40.6607, -73.9612]]),
 dict(BASE, **PEU, id="r973", name="Milk & Roses (bistro italien, mur de livres et jardin, Greenpoint)", category="Restaurants & Cafés", zone="Brooklyn",
  address="1110 Manhattan Ave (angle Box St), Brooklyn, NY 11222",
  price="$$", priceFlags={"free": False, "min": 2, "max": 2},
  hours=f"Lun-jeu 11h-22h ; ven 11h-23h ; sam 10h-23h ; dim 10h-21h (site officiel, relevé le {D})",
  about="Bistro intimiste à l'italienne avec un mur de livres, des bougies et un jardin : brunch du week-end réputé.",
  desc="Au bout de Manhattan Avenue, un bistro à la lumière tamisée : mur de bibliothèque, bougies, et un jardin à l'arrière. Cuisine américaine aux accents d'Italie du Sud, vins de petits producteurs. Le brunch du week-end est la raison d'y aller (French toast coco-citron vert, poulet et pancakes).",
  gfNote="Rien de sans gluten signalé sur la carte : demander.",
  priceNote="Prix moyens (bistro)", tags=["Perle cachée", "Brunch", "Jardin", "Cocon", "Greenpoint"],
  url="https://milkandrosesbk.com", rating=R("4,2"),
  verification=V("site officiel (horaires, jardin), Time Out (mur de livres, brunch)"),
  sources=["https://milkandrosesbk.com", "https://www.timeout.com/newyork/bars/milk-and-roses"],
  _enrich=["Italienne", "Restaurant", "IT", [40.7375, -73.9553]]),
 dict(BASE, **OPT, id="r974", name="Palenque (arepas colombiennes sans gluten, East Williamsburg)", category="Restaurants & Cafés", zone="Brooklyn",
  address="298 Graham Ave (entre Ainslie et Devoe St), Brooklyn, NY 11211",
  price="$$", priceFlags={"free": False, "min": 2, "max": 2},
  hours=f"Midi et soir ; happy hour en semaine 17h-20h (relevé le {D})",
  about="Petit restaurant colombien chaleureux : arepas sans gluten (quinoa, maïs, multicéréales), empanadas, plantains.",
  desc="Une petite adresse colombienne à l'ambiance familiale, sur l'avenue commerçante de Graham Ave. La spécialité : des arepas sans gluten à la farine de quinoa, de maïs ou multicéréales, garnies (champignons, viande, fromage), plus des empanadas, des crevettes à l'ail sur plantains et la picada à partager. Happy hour en semaine de 17h à 20h.",
  gfNote="Arepas annoncées sans gluten sur la carte ; empanadas sans gluten signalées. Pas de cuisine séparée : risque de contamination croisée, prévenir en commandant.",
  priceNote="Plats de 4 $ à 28 $ (carte relevée le 19 déc. 2026)", tags=["Perle cachée", "Petit prix", "Sans gluten", "Williamsburg"],
  url="", rating=R("4,4"), verification=V("carte en ligne (arepas sans gluten, prix), Atly (empanadas sans gluten, happy hour)"),
  sources=["https://places.singleplatform.com/palenque-colombian-food/menu", "https://www.atly.com/gluten-free/location/PalenqueColombianFood1"],
  _enrich=["Colombienne", "Restaurant", "CO", [40.7134, -73.9444]]),
 dict(BASE, **NA, id="r975", name="Pete's Candy Store (concerts gratuits et quiz, Williamsburg)", category="Danse & Musique", zone="Brooklyn",
  price="Gratuit", priceFlags={"free": True, "min": 1, "max": 1},
  address="709 Lorimer St (entre Frost et Richardson St), Brooklyn, NY 11211",
  hours=f"Tous les soirs à partir de 17h ; concerts chaque soir (programme sur petescandystore.com, relevé le {D})",
  about="Ancienne confiserie des années 1920 devenue petit bar à concerts : musique gratuite chaque soir dans une salle en wagon de train, quiz et Scrabble.",
  desc="Le premier lieu de concerts de Williamsburg (1999), installé dans une ancienne confiserie : on boit un verre au bar, puis on passe dans une petite salle en forme de wagon Pullman où jouent chaque soir des musiciens encore inconnus, entrée gratuite (don suggéré). Soirée quiz, Scrabble, lectures et poésie certains soirs. Petite cour l'été. Public de tous âges, ambiance de quartier.",
  priceNote="🆓 Entrée gratuite, don suggéré aux musiciens", tags=["Perle cachée", "Gratuit", "Musique live", "Soirée", "Williamsburg"],
  url="https://petescandystore.com", rating=f"Lieu culte depuis 1999, concerts gratuits (site officiel, relevé le {D})",
  verification=V("site officiel (histoire, concerts gratuits), Time Out (salle, quiz, Scrabble)"),
  sources=["https://petescandystore.com/history", "https://www.timeout.com/newyork/bars/petes-candy-store"],
  _enrich=[None, "Bar musical", None, [40.7181, -73.9506]]),
 dict(BASE, **NA, id="r976", name="Cellar Dog (jazz, ping-pong et échecs, West Village)", category="Danse & Musique", zone="Downtown",
  address="75 Christopher St (entre 7th Ave South et Bleecker St), New York, NY 10014",
  hours=f"Lun-mar 16h-1h ; mer 16h-2h ; jeu 16h-3h ; ven 16h-4h ; sam 14h-4h ; dim 16h-2h (Time Out, relevé le {D})",
  about="Grande cave du West Village (l'ancien Fat Cat) : jazz live le soir, billard, ping-pong, baby-foot, échecs et dames.",
  desc="Dans l'ancienne cave du Fat Cat, une immense salle en sous-sol où l'on joue au billard, au ping-pong, au shuffleboard, au baby-foot, aux échecs ou aux dames pendant qu'un groupe de jazz joue le soir. On peut aussi juste s'asseoir et écouter. Ambiance mélangée, sans chichis, à la sortie du métro 1 (Christopher St).",
  priceNote="Petit budget (verres et parties de jeux)", tags=["Perle cachée", "Jazz", "Musique live", "Jeux", "West Village", "Soirée"],
  url="", rating=f"Recommandé par Time Out (relevé le {D})",
  verification=V("Time Out (horaires, jazz), Cititour (jeux, ancien Fat Cat)"),
  sources=["https://www.timeout.com/newyork/music/cellar-dog", "https://m.cititour.com/NYC_News/GAME-ON-CELLAR-DOG-OPENS-IN-WEST-VILLAGE/5491"],
  _enrich=[None, "Bar musical", None, [40.7334, -74.0028]]),
 dict(BASE, **PEU, id="r977", name="Bohemian Hall & Beer Garden (brasserie tchèque de 1910, Astoria)", category="Restaurants & Cafés", zone="Queens & Îles",
  address="29-19 24th Ave (entre 29th et 31st St), Astoria, NY 11102",
  hours=f"Lun-jeu 17h-1h ; ven 15h-3h ; sam 12h-3h ; dim 12h-minuit (Time Out, relevé le {D})",
  about="La plus ancienne brasserie en plein air de New York, tenue par une association tchèque et slovaque : grand jardin sous les arbres, bières d'Europe centrale.",
  desc="Fondée en 1910 par des immigrés tchèques et slovaques, toujours tenue par leur association : un grand jardin sous les arbres avec de longues tables où l'on s'assoit avec des inconnus, des bières tchèques à la pression et des assiettes de saucisses, goulasch et knedlíky. Ouvert toute l'année (salle intérieure l'hiver), le plus beau moment reste l'été. Métro N ou W à Astoria Blvd.",
  gfNote="Cuisine tchèque (pain, knedlíky, panure) ; peu d'options sans gluten.",
  priceNote="Petit budget : bière autour de 7 $", tags=["Perle cachée", "Institution", "Jardin", "Été", "Astoria"],
  url="", rating=f"Institution depuis 1910, recommandée par Time Out (relevé le {D})",
  verification=V("Time Out (fondation, horaires, prix), Bowery Boys (histoire)"),
  sources=["https://www.timeout.com/newyork/bars/bohemian-hall-and-beer-garden", "https://boweryboyshistory.com/?p=1151"],
  _enrich=["Tchèque", "Bar", "CZ", [40.7726, -73.9155]]),
]
EXIST = ["r922", "r215", "r213", "r208", "r212", "r214", "r126", "r108", "r037", "r498", "r409", "r411", "r489", "r335"]

x = json.loads(XP.read_text(encoding="utf-8"))
d = json.loads(DP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
for n in NEW:
    n = dict(n); desc = n.pop("desc")
    d["places"][n["id"]] = desc
    if n["id"] in ids: x["places"][ids.index(n["id"])] = n
    else: x["places"].append(n)
for i in EXIST:
    tags = x["patches"].setdefault(i, {}).setdefault("tags_add", [])
    if "Perle cachée" not in tags: tags.append("Perle cachée")
# Bill's Place : sortie du soir à environ 180 m d'une zone signalée.
x["patches"]["r215"]["auditNote"] = "Le soir : arriver et repartir par Malcolm X Blvd (Lenox Ave, avenue animée, métro 2/3 à 135th St) ou en taxi ; un secteur à éviter le soir se trouve à environ 200 m."
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(NEW)} perles écrites (r968-r977), {len(EXIST)} fiches taguées")
