#!/usr/bin/env python3
"""Adresses sans gluten tirées des listes retenues le 19 déc. 2026 (Find Me Gluten Free,
Sunny with LaChance, The Gluten Free Groupchat, The Celiac Chronicle, Tasting Table) : fiches r1131-r1152,
retenues parmi les lieux absents de l'appli (critères : original, très bon, pas trop cher,
très bien noté, endroit spécial, mignon, patio, typique, authentique, pas touristique).
Vérifié le 19 déc. 2026 : note et ouverture sur Google Maps, horaires sur Bing (fiche du lieu),
coordonnées Google Maps. Trajet à pied depuis les stations de métro proches calculé sur le réseau des
rues (méthode notes/acces-sur-2026-12-19) contre js/zones.js : aucune station la plus proche ne traverse
ni ne frôle une zone ; seule Eyval reçoit un « access » (la station Flushing Av, ligne M, traverse une zone).
Complète aussi Restaurant Week (e009), Uva (Uva Next Door) et trois succursales (By the Way, Posh Pop, TAP).
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP, EP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json", ROOT / "tools" / "events.json"
D = "19 déc. 2026"
SEL = "Sélection gourmande"


def V(extra):
    return (f"Vérifié le {D} : ouvert, note Google Maps ; horaires relevés sur Bing ; trajet à pied depuis le métro "
            f"contrôlé contre les zones à éviter ; {extra}")


def R(note, n):
    return f"{note}/5 sur Google ({n} avis), relevé le {D}"


def P(sym):
    k = len(sym)
    return dict(price=sym, priceFlags={"free": False, "min": k, "max": k})


G100 = dict(gf="100", gfLabel="100 % GF")
GOPT = dict(gf="options", gfLabel="Options GF")
BASE = dict(category="Restaurants & Cafés", seasons=[], toConfirm=False, auditNote="")

FMGF = "https://www.findmeglutenfree.com"
GC = "https://nycbutglutenfree.substack.com"
SUNNY = "https://sunnywithlachance.substack.com/p/the-ultimate-nyc-gluten-free-guide"

UME_HOURS = "Mar-dim 13h-16h, mar-dim 17h-22h ; fermé lun (Bing, relevé le 19 déc. 2026)"

NEW = [
 # ---------- Liste Find Me Gluten Free ----------
 dict(BASE, **G100, **P("$"), id="r1131", name="dùndú (cuisine nigériane sans gluten, Grand Central)", zone="Midtown",
  address="140 E 41st St (entre Lexington et 3rd Ave), New York, NY 10017",
  hours=f"Lun-jeu 11h-19h ; ven 11h-14h30 ; fermé sam et dim (Bing, relevé le {D})",
  gfNote="Signalé 100 % sans gluten par Find Me Gluten Free et Atly ; la carte en ligne marque aussi chaque plat (GF).",
  about="Bols nigérians à emporter près de Grand Central : riz jollof, ragoût de chèvre épicé, plantains, moin moin. Tenu par des femmes, cuisine d'Afrique de l'Ouest.",
  desc="Un comptoir lumineux vert et blanc, musique afrobeats, à deux rues de Grand Central. On compose un bol : riz jollof, poulet grillé au piment ou ragoût de chèvre épicé, plantains doux, moin moin (gâteau de haricots à la vapeur), akara (beignets de haricots). Portions copieuses. Pas de salle : à emporter, à manger dans le passage couvert voisin ou à Bryant Park.",
  priceNote="Bols 14 à 17 $ (carte Toast, déc. 2026)",
  booking="Sans réservation ; commande en ligne possible (eatdundu.com).",
  tags=["Sans gluten", "Africain", "À emporter", "Déjeuner", "Pas cher", SEL], url="https://eatdundu.com",
  rating=R("4,6", "469"), verification=V("carte Toast (plats et prix), Find Me Gluten Free et Atly (sans gluten)"),
  sources=["https://www.toasttab.com/local/order/dundu-140-east-41st-street", "https://www.atly.com/location/dùndú", FMGF],
  trip="Métro 6 jusqu'à Grand Central-42 St, puis 3 min à pied, environ 20 min",
  _enrich=["Ouest-africaine", "Comptoir & street food", "NG", [40.75036, -73.97613]]),
 dict(BASE, **G100, **P("$"), id="r1132", name="Kimbap Lab (kimbap coréen 100 % sans gluten, Chelsea Market)", zone="Downtown",
  address="Chelsea Market, niveau inférieur (dans Pearl River Mart), 75 9th Ave, New York, NY 10011",
  hours=f"Mer-dim 11h-19h ; fermé lun et mar (Bing, relevé le {D})",
  gfNote="Carte entièrement sans gluten (Find Me Gluten Free, Atly, compte Instagram du lieu).",
  about="Petit comptoir coréen au sous-sol de Chelsea Market : kimbap (rouleaux de riz et d'algue), bols bulgogi et bibimbap, tout sans gluten.",
  desc="Un comptoir propre et rapide, dans le coin de Pearl River Mart au niveau inférieur de Chelsea Market. Le kimbap est le rouleau coréen de riz assaisonné et d'algue : au porc épicé, au bœuf bulgogi, au thon et fromage, au yubu (peau de tofu). Aussi des bols bulgogi ou poulet au gochujang et du bibimbap. Pratique avant une balade sur la High Line.",
  priceNote="Environ 12 à 18 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Coréen", "Déjeuner", "Pas cher", "Chelsea", SEL], url="https://www.kimbaplab.com",
  rating=R("4,6", "137"), verification=V("Find Me Gluten Free (100 % sans gluten, plats cités), Atly"),
  sources=[FMGF + "/biz/kimbap-lab/5682270946590720", "https://www.atly.com/location/KimbapLab", "https://www.kimbaplab.com"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à 8 Av et 6 min à pied, environ 40 min",
  _enrich=["Coréenne", "Comptoir & street food", "KR", [40.74271, -74.0062]]),
 dict(BASE, **G100, **P("$"), id="r1133", name="Seed + Mill (halva et glace au tahini, Chelsea Market)", zone="Downtown",
  address="Chelsea Market, rez-de-chaussée, 409 W 15th St, New York, NY 10011",
  hours=f"Lun-jeu 10h45-18h30 ; ven-dim 10h45-19h (Bing, relevé le {D})",
  gfNote="Comptoir signalé entièrement sans gluten par les avis Find Me Gluten Free (halva, tahini, soft-serve au tahini et lait d'avoine).",
  about="Comptoir unique à New York consacré au sésame : plus de 30 halvas maison, tahini moulu sur place et glace à l'italienne au tahini.",
  desc="Un petit comptoir de Chelsea Market entièrement consacré au sésame d'Éthiopie (graines de Humera grillées et moulues en petites quantités). Plus de 30 halvas maison au détail (pistache, chocolat noir et sel, café, rose…), trois tahinis et une glace à l'italienne au tahini et lait d'avoine, nature ou avec halva émiettée et sirop de dattes. On peut goûter avant d'acheter.",
  priceNote="Glace environ 7 à 9 $ ; halva au poids (environ 10 $ en moyenne selon Time Out)",
  booking="Sans réservation.",
  tags=["Sans gluten", "Glaces", "Douceurs", "Chelsea", "Insolite", SEL], url="https://www.seedandmill.com",
  rating=R("4,6", "548"), verification=V("site officiel (adresse, horaires), Time Out, Find Me Gluten Free (sans gluten)"),
  sources=["https://www.seedandmill.com/pages/find-us", "https://www.timeout.com/newyork/restaurants/seed-mill", FMGF + "/biz/seed-and-mill/6607067126956032"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à 8 Av et 5 min à pied, environ 40 min",
  _enrich=["Glaces", "Comptoir & street food", "INTL", [40.74211, -74.00562]]),
 dict(BASE, **G100, **P("$"), id="r1134", name="El Churro (churros sans gluten et vegan, Lower East Side)", zone="Downtown",
  address="175 E Houston St (angle Allen St), New York, NY 10002",
  hours=f"Lun-mer 12h-minuit ; jeu 12h-2h ; ven 12h-3h ; sam 9h-3h ; dim 10h-minuit (Bing, relevé le {D})",
  gfNote="Lieu dédié sans gluten avec friteuse dédiée selon Atly (risque de contamination jugé faible) ; churros aussi vegan.",
  about="Churros sans gluten frits sous tes yeux dans la vitrine, avec dip dulce de leche ou chocolat, soft-serve et cafés, ouvert tard.",
  desc="Une petite boutique blanche et minimaliste à l'angle d'Allen St, où l'on voit les churros sortir de la friteuse dans la vitrine. Croustillants dehors, moelleux dedans, sans gluten et vegan, à tremper dans le dulce de leche (le plus cité), le chocolat ou la pistache. Aussi soft-serve, matcha et cafés. Peu de places et pas de toilettes : plutôt à emporter, idéal pour finir une soirée au Lower East Side.",
  priceNote="3 churros 8 $, dip 3,50 $ (Atly)",
  booking="Sans réservation.",
  tags=["Sans gluten", "Douceurs", "Tard", "Pas cher", "Lower East Side", SEL], url="https://elchurro.org",
  rating=R("4,4", "1 032"), verification=V("Atly (lieu dédié, friteuse dédiée, prix), site officiel"),
  sources=["https://www.atly.com/gluten-free/location/ElChurro2", "https://elchurro.org", "https://evgrieve.com/2022/07/openings-el-churro-on-houston-and-allen.html"],
  trip="Métro 6 jusqu'à Bleecker St, puis F jusqu'à 2 Av et 2 min à pied, environ 35 min",
  _enrich=["Pâtisserie", "Comptoir & street food", "ES", [40.72266, -73.98851]]),
 # ---------- Sunny with LaChance, The Gluten Free Groupchat, Celiac Chronicle ----------
 dict(BASE, **GOPT, **P("$$"), id="r1135", name="S&P Lunch (luncheonette centenaire, Flatiron)", zone="Midtown",
  address="174 5th Ave (angle W 22nd St), New York, NY 10010",
  hours=f"Lun-ven 8h-20h ; sam-dim 9h-20h (Bing, relevé le {D})",
  gfNote="Pain et buns sans gluten parmi les meilleurs de la ville selon The Gluten Free Groupchat (cœliaque) ; signaler l'intolérance au comptoir.",
  about="Luncheonette new-yorkaise de plus de cent ans (l'ancien Eisenberg's), au comptoir : pastrami, tuna melt, soupe aux boulettes de matsa, avec pain sans gluten.",
  desc="Un des derniers comptoirs de quartier à l'ancienne de Manhattan : long zinc, tabourets, carrelage d'origine, sandwichs préparés devant toi. Dans la liste des 100 meilleurs restaurants du New York Times. On prend le tuna melt ou le « Flatiron Delight » (pastrami, coleslaw, emmental, sauce russe) sur pain sans gluten, un BLT, des œufs le matin, la soupe aux boulettes de matsa. Monde à midi.",
  priceNote="Sandwichs environ 15 à 25 $ (tuna melt 17 $ selon Atly)",
  booking="Sans réservation ; file à l'heure du déjeuner.",
  tags=["Sans gluten", "Typique", "Déjeuner", "Petit-déjeuner", "Flatiron", SEL], url="https://www.sandpnyc.com",
  rating=R("4,6", "751"), verification=V("The Gluten Free Groupchat (Q1 2026, pain sans gluten), Atly (ambiance, prix)"),
  sources=[GC + "/p/best-nyc-gluten-free-bites-of-q1", "https://www.atly.com/location/SP-Lunch"],
  trip="Métro 6 jusqu'à 23 St, puis 7 min à pied par la 23rd St, environ 25 min",
  _enrich=["Deli juive new-yorkaise", "Restaurant", "US", [40.74114, -73.99015]]),
 dict(BASE, **GOPT, **P("$$$"), id="r1136", name="The Commerce Inn (taverne d'inspiration shaker, West Village)", zone="Downtown",
  address="50 Commerce St (angle Barrow St), New York, NY 10014",
  hours=f"Tous les jours 9h-15h, tous les jours 16h-23h (Bing, relevé le {D})",
  gfNote="Les grands pancakes sont toujours sans gluten, sans que la carte le dise ; le personnel connaît bien le sujet (The Gluten Free Groupchat, Sunny with LaChance). Demander pour le reste de la carte.",
  about="Taverne américaine à l'ancienne de l'équipe de Via Carota et Buvette, dans une maison de la petite Commerce St : pancakes sans gluten au brunch.",
  desc="Murs de plâtre, boiseries faites sur mesure, menus à la craie et chopes en verre épais : une taverne inspirée des Shakers, au coin d'une des rues les plus mignonnes du West Village. Au brunch, les grands pancakes (sans gluten, avec fruits rouges en plus), le steak-œufs ; plus tard, le toast au homard et le patty melt. Cuisine simple et soignée, très fréquenté le week-end.",
  priceNote="Plats environ 20 à 40 $",
  booking="Réserver sur Resy, surtout pour le brunch du week-end.",
  tags=["Sans gluten", "Brunch", "Mignon", "West Village", SEL], url="https://www.thecommerceinn.com",
  rating=R("4,3", "670"), verification=V("The Infatuation (décor, plats), The Gluten Free Groupchat (pancakes sans gluten), Resy"),
  sources=["https://www.theinfatuation.com/new-york/reviews/commerce-inn-west-village", GC + "/p/best-nyc-gluten-free-bites-of-q1", SUNNY],
  trip="Métro 6 jusqu'à Bleecker St, puis F jusqu'à W 4 St, 1 jusqu'à Christopher St et 5 min à pied, environ 40 min",
  _enrich=["Américaine", "Restaurant", "US", [40.73135, -74.00571]]),
 dict(BASE, **GOPT, **P("$$$"), id="r1137", name="Askili Orchard (géorgien, khachapuri sans gluten, West Village)", zone="Downtown",
  address="401 6th Ave (angle Waverly Pl), New York, NY 10014",
  hours=f"Lun-jeu 12h-22h ; ven 12h-23h ; sam 11h-23h ; dim 11h-22h (Bing, relevé le {D})",
  gfNote="Le seul géorgien qui fait un khachapuri sans gluten (adjaruli rond, 27 $) ; plusieurs plats marqués GF (OpenTable, The Celiac Chronicle).",
  about="Cuisine géorgienne revisitée : khachapuri sans gluten (le « bateau » de pain au fromage et à l'œuf), khinkali, chakapuli, vins géorgiens, salle lumineuse et terrasse.",
  desc="Une salle claire pleine de plantes et une terrasse sur la 6th Ave. La cuisine géorgienne y est revisitée avec des épices de la route de la soie. La star : l'adjaruli khachapuri, le pain en forme de bateau garni de fromage fondu, d'œuf et de beurre, ici en version sans gluten. Aussi les tartinades « jardin géorgien », la roulade d'aubergine aux noix, le tartare de truite, le chakapuli (ragoût à l'estragon), et des vins orange géorgiens.",
  priceNote="Plats 34 à 49 $ ; khachapuri sans gluten 27 $ (OpenTable)",
  booking="Réserver sur OpenTable ; venir avec appétit.",
  tags=["Sans gluten", "Géorgien", "Dîner", "Patio", "West Village", SEL], url="https://www.askiliorchard.com",
  rating=R("4,8", "1 249"), verification=V("OpenTable (carte, prix, horaires, terrasse), The Celiac Chronicle et Sunny with LaChance (sans gluten)"),
  sources=["https://www.opentable.com.au/r/askili-orchard-new-york", "https://celiacchronicle.substack.com", SUNNY],
  trip="Métro 6 jusqu'à Bleecker St, puis F jusqu'à W 4 St et 2 min à pied, environ 30 min",
  _enrich=["Géorgienne", "Restaurant", "GE", [40.73348, -73.9999]]),
 dict(BASE, **GOPT, **P("$$"), id="r1138", name="Pappardella (trattoria à l'ancienne, pâtes sans gluten, Upper West Side)", zone="Midtown",
  address="316 Columbus Ave (angle W 75th St), New York, NY 10023",
  hours=f"Lun-jeu 12h-22h ; ven 12h-22h30 ; sam 11h-22h30 ; dim 11h-22h (Bing, relevé le {D})",
  gfNote="Pâtes et pain sans gluten parmi les meilleurs de la ville, et une friteuse pour la burrata frite, le pain à l'ail et la pizza (The Gluten Free Groupchat). Signaler l'intolérance.",
  about="Restaurant italien de quartier de l'Upper West Side, sauces rouges à l'ancienne, fusilli géants sans gluten et fondant au chocolat.",
  desc="Une trattoria de quartier comme on en trouve de moins en moins, avec terrasse sur Columbus Ave aux beaux jours. On choisit sa sauce (vodka, bolognaise, pesto, fruits de mer…) sur des fusilli géants ou d'autres pâtes sans gluten, avec pain à l'ail, burrata frite ou pizza sans gluten. Le fondant au chocolat est réputé. Aussi au programme de Restaurant Week.",
  priceNote="Pâtes environ 25 à 35 $",
  booking="Réservation facile en ligne ; sans réservation en semaine.",
  tags=["Sans gluten", "Italien", "Dîner", "Patio", "Upper West Side", SEL], url="https://www.pappardella.com",
  rating=R("4,4", "2 074"), verification=V("The Gluten Free Groupchat (pâtes partie 2 et Restaurant Week 2026)"),
  sources=[GC, "https://www.pappardella.com"],
  trip="Métro 6 jusqu'à 86 St, bus M86 jusqu'à Columbus Ave puis 10 min à pied, environ 35 min",
  _enrich=["Italienne", "Restaurant", "IT", [40.77933, -73.97761]]),
 dict(BASE, **GOPT, **P("$"), id="r1139", name="Sogno Toscano (épicerie-café toscane, panini sans gluten, Chelsea)", zone="Midtown",
  address="508 W 28th St (entre 10th et 11th Ave), New York, NY 10001",
  hours=f"Tous les jours 8h30-22h (Bing, relevé le {D})",
  gfNote="Panini proposé sur pain sans gluten (Sunny with LaChance) ; préparé dans une cuisine où il y a du gluten.",
  about="Épicerie fine et bar à vin toscan au pied de la High Line : panini à l'italienne sur pain sans gluten, charcuterie, café.",
  desc="Une épicerie-café tenue à la toscane, au pied de la High Line et des galeries de Chelsea. Au comptoir, des panini garnis de charcuterie, fromage et légumes grillés, possibles sur pain sans gluten, des salades, des cafés italiens ; le soir, un verre de vin toscan. Bonne pause avant ou après une balade sur la High Line.",
  priceNote="Panini environ 15 à 20 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Italien", "Déjeuner", "Chelsea", SEL], url="https://www.sognotoscano.com",
  rating=R("4,8", "761"), verification=V("Sunny with LaChance (panini sans gluten)"),
  sources=[SUNNY],
  trip="Métro 6 jusqu'à Grand Central, 7 jusqu'à 34 St-Hudson Yards, puis 8 min à pied par la High Line, environ 40 min",
  _enrich=["Italienne", "Café", "IT", [40.75094, -74.00247]]),
 dict(BASE, **GOPT, **P("$"), id="r1140", name="Mommy Pai's (chicken fingers thaï sans gluten, Nolita)", zone="Downtown",
  address="203 Mott St (entre Spring et Kenmare St), New York, NY 10012",
  hours=f"Dim-jeu 11h-21h ; ven-sam 11h-22h (Bing, relevé le {D})",
  gfNote="Les chicken fingers sont sans gluten, sans lait et halal (Tasting Table) ; la carte en ligne peut différer de celle du jour.",
  about="Comptoir à emporter de l'équipe de Thai Diner : chicken fingers à la thaïe, riz coco et haricots, crêpes à la ciboulette.",
  desc="Le petit comptoir de l'équipe de Thai Diner, dans l'ancien Uncle Boons Sister. La formule Mommy Combo : chicken fingers « Muay Thai » croustillants (sans gluten), riz coco aux haricots, sauce Phuket Island et thé glacé thaï. À essayer aussi : les crêpes à la ciboulette. À emporter, à manger sur un banc de Nolita.",
  priceNote="Mommy Combo 20 $ (Hell Gate)",
  booking="Sans réservation ; à emporter.",
  tags=["Sans gluten", "Thaï", "À emporter", "Pas cher", "Nolita", SEL], url="https://www.mommypais.com",
  rating=R("4,5", "133"), verification=V("Hell Gate (formule, prix), Tasting Table (sans gluten), Sunny with LaChance"),
  sources=["https://hellgatenyc.com/mommy-pais-thai-diner-chicken-fingers/", "https://www.tastingtable.com/2100910/best-gluten-free-fried-chicken-restaurants-nyc/", SUNNY],
  trip="Métro 6 jusqu'à Spring St, puis 3 min à pied, environ 25 min",
  _enrich=["Thaïe", "Comptoir & street food", "TH", [40.72144, -73.9957]]),
 dict(BASE, **GOPT, **P("$$"), id="r1141", name="Casa Thirteen (burger au bleu sur pain sans gluten, Bowery)", zone="Downtown",
  address="173 Bowery (angle Delancey St), New York, NY 10002",
  hours=f"Mar 17h-22h ; mer 16h-minuit ; jeu-ven 16h-2h ; sam 11h-2h ; dim 11h-22h ; fermé le lundi (Bing, relevé le {D})",
  gfNote="Tout peut être fait sans gluten sauf les rondelles d'oignon, frites en friteuse dédiée (Tasting Table, The Gluten Free Groupchat).",
  about="Bar à burgers ouvert tard sur le Bowery : burger au gorgonzola, oignons frits et sauce au poivre sur pain sans gluten, frites en friteuse dédiée.",
  desc="Un bar-restaurant sans chichi à l'angle du Bowery et de Delancey, ouvert jusqu'à 2h le week-end. Le burger au bleu (gorgonzola, oignons frits, mayo, sauce au poivre), d'abord réservé à l'happy hour, est maintenant servi toute la soirée ; pain sans gluten et frites croustillantes cuites dans une friteuse dédiée.",
  priceNote="Burger environ 20 à 25 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Burger", "Tard", "Lower East Side", SEL], url="",
  rating=R("4,5", "98"), verification=V("The Gluten Free Groupchat (burgers 2026, Q1 2026), Tasting Table (sans gluten, friteuse)"),
  sources=[GC + "/p/the-best-nyc-burgers-with-a-gluten", "https://www.tastingtable.com/2100910/best-gluten-free-fried-chicken-restaurants-nyc/"],
  trip="Métro 6 jusqu'à Spring St, puis 7 min à pied par Kenmare St, environ 30 min",
  _enrich=["Américaine", "Restaurant", "US", [40.72007, -73.99393]]),
 dict(BASE, **GOPT, **P("$$$"), id="r1142", name="Virginia's (bistro mignon, burger sur pain sans gluten, East Village)", zone="Downtown",
  address="200 E 3rd St (entre Avenue A et Avenue B), New York, NY 10009",
  hours=f"Lun-mer 17h-22h ; jeu 17h-22h30 ; ven 12h-23h ; sam 11h-23h ; dim 11h-21h30 (Bing, relevé le {D})",
  gfNote="Burger sur pain sans gluten, épais et juteux, à prendre avec bacon et œuf (The Gluten Free Groupchat). Signaler l'intolérance pour le reste.",
  about="Bistro de quartier en brique et touches rouges, au calme dans l'East Village : steak-frites, crudo, et l'un des meilleurs burgers sans gluten de la ville.",
  desc="Un bistro chaleureux aux murs de brique, chaises d'écolier et touches rouges, avec quelques tables sur le trottoir. Petites assiettes à partager (crudo de sériole, palourdes, risotto), steak-frites, cocktails et vins. Le burger se prend sur pain sans gluten, avec bacon et œuf au plat. Bien pour un dîner en tête-à-tête ou entre amies.",
  priceNote="Petites assiettes 16 à 26 $, steak-frites 40 $ (Time Out)",
  booking="Réserver sur Resy.",
  tags=["Sans gluten", "Burger", "Dîner", "Romantique", "East Village", SEL], url="https://www.virginiasnyc.com",
  rating=R("4,4", "471"), verification=V("Time Out (décor, prix), The Gluten Free Groupchat (burgers 2026)"),
  sources=["https://www.timeout.com/newyork/restaurants/virginias-2", GC + "/p/the-best-nyc-burgers-with-a-gluten"],
  trip="Métro 6 jusqu'à Bleecker St, puis F jusqu'à 2 Av et 9 min à pied, environ 35 min",
  _enrich=["Américaine", "Restaurant", "US", [40.72264, -73.98321]]),
 dict(BASE, **GOPT, **P("$$"), id="r1143", name="Good, Thanks (café australien, brunch, Lower East Side)", zone="Downtown",
  address="131 Orchard St (entre Delancey et Rivington St), New York, NY 10002",
  hours=f"Lun-mar 8h-16h ; mer-jeu 8h-22h ; ven 8h-23h ; sam 8h30-23h ; dim 8h30-16h (Bing, relevé le {D})",
  gfNote="Plats sans gluten marqués à la carte, banana bread sans gluten, pain sans gluten sur demande ; cuisine partagée, demander pour une cœliaque (avis Find Me Gluten Free).",
  about="Café-brunch australien très apprécié du Lower East Side : bols, toasts, œufs, bon café, et des options sans gluten.",
  desc="Un café australien lumineux et décontracté, de ceux qui ont fait la réputation des brunchs « aussie » à New York. Œufs, bols, toasts et banana bread sans gluten, flat white soigné ; le soir, quelques assiettes et un verre. File le week-end à l'heure du brunch, plus calme en semaine.",
  priceNote="Brunch environ 20 à 30 $",
  booking="Sans réservation pour le brunch.",
  tags=["Sans gluten", "Brunch", "Café", "Lower East Side", SEL], url="https://www.goodthanks.nyc",
  rating=R("4,6", "938"), verification=V("Find Me Gluten Free (sans gluten), Sunny with LaChance"),
  sources=[FMGF + "/biz/good-thanks-cafe/6599074386673664", SUNNY],
  trip="Métro 6 jusqu'à Bleecker St, puis F jusqu'à Delancey St-Essex St et 3 min à pied, environ 35 min",
  _enrich=["Australienne", "Café", "AU", [40.71974, -73.98951]]),
 dict(BASE, **GOPT, **P("$"), id="r1144", name="Best Sicily Bottega (grosses arancini sans gluten, Financial District)", zone="Downtown",
  address="85 Beaver St (entre Hanover St et Pearl St), New York, NY 10005",
  hours=f"Tous les jours 7h30-19h30 (Bing, relevé le {D})",
  gfNote="Les trois arancini sont sans gluten et frites dans une friteuse dédiée ; peu d'autres choses sans gluten (The Gluten Free Groupchat).",
  about="Minuscule épicerie-café sicilienne : arancini grosses comme une balle de softball, toutes sans gluten, sauces Partanna, café.",
  desc="Une épicerie-café sicilienne minuscule (trois tables dedans, deux dehors), ouverte par une Sicilienne en 2023 près de Wall Street. On y vient pour les arancini à la sicilienne, grosses comme une balle, toutes les trois sans gluten et frites à part. Aussi des produits secs italiens, les sauces Partanna, des cafés.",
  priceNote="Arancini environ 8 à 12 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Italien", "Déjeuner", "Pas cher", "Financial District", SEL], url="https://www.bestsicily.com/bottega",
  rating=R("4,8", "380"), verification=V("Time Out (lieu, horaires de semaine), The Gluten Free Groupchat (arancini sans gluten, friteuse dédiée)"),
  sources=["https://www.timeout.com/newyork/restaurants/best-sicily-bottega", GC + "/p/best-nyc-gluten-free-bites-of-q1"],
  trip="Métro 4 ou 5 (depuis 86 St) jusqu'à Wall St, puis 3 min à pied, environ 35 min",
  _enrich=["Italienne", "Comptoir & street food", "IT", [40.70542, -74.00874]]),
 dict(BASE, **GOPT, **P("$$$"), id="r1145", name="Eyval (persan, presque tout sans gluten, Bushwick)", zone="Brooklyn",
  address="25 Bogart St (angle Seigel St), Brooklyn, NY 11206",
  hours=f"Mar-sam 18h-22h ; dim 17h-21h30 ; fermé le lundi (Bing, relevé le {D})",
  gfNote="Presque toute la carte est sans gluten sauf les pains (The Gluten Free Groupchat, cœliaque).",
  about="Cuisine persane créative à Bushwick : borani aux fèves, tahdig de pommes de terre, kashke bademjan, fesenjan, glace safran-pistache.",
  desc="Murs de brique blanche, lettres persanes au néon : une des tables les plus aimées de Brooklyn. Carte de saison de petites assiettes à partager : borani aux fèves, tahdig de pommes de terre (le riz croustillant du fond de la marmite, ici en pommes de terre), kashke bademjan (aubergine au petit-lait), salade de dattes, travers, fesenjan (grenade et noix). En dessert, le sundae safran-pistache. Presque tout est sans gluten sauf les pains.",
  priceNote="Environ 60 à 80 $ par personne (petites assiettes, portions parfois petites)",
  booking="Réserver sur Resy, très demandé le week-end.",
  tags=["Sans gluten", "Persan", "Dîner", "Grande occasion", "Bushwick", SEL], url="https://www.eyval.com",
  rating=R("4,6", "1 104"), verification=V("The Infatuation (8,5/10, plats), The Gluten Free Groupchat (sans gluten)"),
  sources=["https://theinfatuation.com/new-york/reviews/eyval", GC + "/p/best-nyc-gluten-free-bites-of-q1"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Morgan Av et 3 min à pied, environ 50 min",
  access="Venir par le métro L à Morgan Av (3 min à pied par Bogart St) ; ne pas venir depuis la station Flushing Av (ligne M) : le chemin traverse un secteur à éviter le soir",
  _enrich=["Persane", "Restaurant", "IR", [40.70414, -73.93316]]),
 dict(BASE, **GOPT, **P("$$"), id="r1146", name="Acre (bento japonais, jardin, Greenpoint)", zone="Brooklyn",
  address="64 Meserole Ave (angle Guernsey St), Brooklyn, NY 11222",
  hours=f"Tous les jours 8h-17h (Bing, relevé le {D})",
  gfNote="Bento au karaage (poulet frit à la japonaise) sans gluten ; classé n° 1 du sans gluten à Greenpoint par Atly ; demander pour une cœliaque.",
  about="Café-cantine japonais calme, inspiré des jardins japonais, avec un patio à l'arrière : bentos au saumon ou au karaage, cookies.",
  desc="Un lieu calme et épuré, au style de jardin japonais, avec une grande salle et un patio à l'arrière. On commande au comptoir puis on s'installe : bentos au saumon grillé ou au karaage (poulet frit à la japonaise) sans gluten, sandwich au poulet, cookies. Bien pour un déjeuner tranquille, à combiner avec Uzuki ou une balade à Greenpoint.",
  priceNote="Bentos environ 20 à 25 $",
  booking="Sans réservation, premier arrivé premier servi.",
  tags=["Sans gluten", "Japonais", "Déjeuner", "Patio", "Greenpoint", SEL], url="",
  rating=R("4,7", "638"), verification=V("Atly (ambiance, patio, plats), Sunny with LaChance (bento sans gluten), The Infatuation (cité avec Uzuki)"),
  sources=["https://www.atly.com/location/ACRE", SUNNY, "https://theinfatuation.com/new-york/guides/best-gluten-free-restaurants-nyc"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, L jusqu'à Lorimer St, G jusqu'à Nassau Av et 7 min à pied, environ 55 min",
  _enrich=["Japonaise", "Café", "JP", [40.72628, -73.9547]]),
 dict(BASE, **GOPT, **P("$$"), id="r1147", name="Forma Pasta Factory (pâtes fraîches, spaghetti sans gluten, Greenpoint)", zone="Brooklyn",
  address="14 Bedford Ave (angle Manhattan Ave), Brooklyn, NY 11222",
  hours=f"Tous les jours 12h-22h (Bing, relevé le {D})",
  gfNote="Spaghetti sans gluten cuits dans une eau à part, sauces sans gluten selon les avis Find Me Gluten Free ; personnel attentif.",
  about="Fabrique de pâtes fraîches de Greenpoint, simple et pas chère : on choisit sa sauce, sur place ou à emporter.",
  desc="Une petite fabrique de pâtes fraîches juste à la sortie du métro Nassau Av. On choisit ses pâtes et sa sauce (cacio e pepe, vodka, ragù, pesto…) ; un spaghetti sans gluten, cuit dans une eau séparée, se prend avec la plupart des sauces. Cadre décontracté, prix doux, aussi à emporter.",
  priceNote="Pâtes environ 15 à 22 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Italien", "Pas cher", "Greenpoint", SEL], url="https://www.formapasta.com",
  rating=R("4,6", "2 080"), verification=V("Find Me Gluten Free (eau séparée, sauces), Sunny with LaChance"),
  sources=[FMGF + "/biz/forma-pasta-factory/4996872664645632", SUNNY],
  trip="Métro 6 jusqu'à 14 St-Union Sq, L jusqu'à Lorimer St, G jusqu'à Nassau Av et 1 min à pied, environ 50 min",
  _enrich=["Italienne", "Restaurant", "IT", [40.72379, -73.95152]]),
 # ---------- Tasting Table, Gluten Free Groupchat (Williamsburg) ----------
 dict(BASE, **GOPT, **P("$$"), id="r1148", name="Aunt Jake's (pâtes fraîches sans gluten et cours de pâtes, Upper East Side)", zone="East Harlem & UES (103 St)",
  address="1555 2nd Ave (angle E 81st St), New York, NY 10028",
  hours=f"Lun-jeu 17h-22h ; ven 17h-23h ; sam 11h-23h ; dim 11h-22h (Bing, relevé le {D})",
  gfNote="Pâtes sans gluten fraîches faites chaque jour (rigati ou nouilles de butternut), sept sauces au choix ; au cours de pâtes, on peut faire les siennes sans gluten (Tasting Table).",
  about="Petite trattoria qui ressemble à une maison : pâtes fraîches du jour, aussi sans gluten, et un cours de pâtes où l'on peut faire les siennes sans gluten.",
  desc="Une salle petite et chaleureuse, décorée comme une maison de famille. On compose son plat : les pâtes (dont des rigati sans gluten fraîches du jour, ou des nouilles de courge butternut) et l'une des sept sauces, comme le cacio e pepe ou la vodka épicée. Les pâtes sans gluten tiennent la cuisson au point qu'on doute qu'elles le soient. Aunt Jake's organise aussi des cours de pâtes : prévenir qu'on mange sans gluten pour faire les siennes.",
  priceNote="Pâtes environ 20 à 30 $",
  booking="Réserver en ligne le week-end ; cours de pâtes sur le site.",
  tags=["Sans gluten", "Italien", "Dîner", "Cours de cuisine", "Upper East Side", SEL], url="https://auntjakesnyc.com",
  rating=R("4,5", "602"), verification=V("Tasting Table (pâtes sans gluten fraîches, cours), site officiel"),
  sources=["https://www.tastingtable.com/1774126/absolute-best-gluten-free-pasta-nyc/", "https://auntjakesnyc.com"],
  trip="Métro Q (96 St-2 Av) jusqu'à 86 St, puis 6 min à pied par la 2nd Ave, environ 15 min",
  _enrich=["Italienne", "Restaurant", "IT", [40.77457, -73.95448]]),
 dict(BASE, **GOPT, **P("$$"), id="r1149", name="Macoletta (pizza au four en brique, pâte sans gluten maison, Williamsburg)", zone="Brooklyn",
  address="58 N 9th St (entre Kent et Wythe Ave), Brooklyn, NY 11249",
  hours=f"Lun-jeu 16h-20h30 ; ven-sam 12h-22h ; dim 12h-20h30 (Bing, relevé le {D})",
  gfNote="Pâte à pizza sans gluten faite maison, qu'on peut même acheter pour la maison ; gâteau au chocolat sans farine (The Gluten Free Groupchat).",
  about="Pizzeria de quartier à Williamsburg : pizzas au four en brique, pâte sans gluten maison, planches de charcuterie, gâteau au chocolat sans farine.",
  desc="Une pizzeria de quartier, classique et décontractée, à deux rues de l'East River. La pâte sans gluten est faite maison : bords gonflés, croustillant du four en brique, au point qu'on ne voit pas la différence. Salades, planches de charcuterie à composer, et un vrai bon gâteau au chocolat sans farine. On peut acheter la pâte sans gluten à emporter.",
  priceNote="Pizzas environ 20 à 28 $",
  booking="Sans réservation en semaine ; réserver le week-end.",
  tags=["Sans gluten", "Pizza", "Dîner", "Williamsburg", SEL], url="https://www.macoletta.com",
  rating=R("4,9", "997"), verification=V("The Gluten Free Groupchat (Williamsburg, janv. 2026)"),
  sources=[GC + "/p/gluten-free-guide-to-williamsburg"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Bedford Av et 9 min à pied, environ 45 min",
  _enrich=["Pizza", "Restaurant", "IT", [40.72099, -73.96027]]),
 dict(BASE, **GOPT, **P("$$"), id="r1150", name="Layla (café européen, jardin chauffé l'hiver, Williamsburg)", zone="Brooklyn",
  address="352 Bedford Ave (entre S 3rd et S 4th St), Brooklyn, NY 11249",
  hours=f"Lun-mar 16h-minuit ; jeu 16h-1h ; ven 16h-2h ; sam 11h-2h ; dim 11h-minuit ; fermé le mercredi (Bing, relevé le {D})",
  gfNote="Brunch du week-end avec beaucoup d'options sans gluten : banana bread sans gluten, burrito du matin en galette sans gluten ; plats naturellement sans gluten le reste du temps (The Gluten Free Groupchat).",
  about="Café d'inspiration européenne avec un jardin à l'arrière, couvert et chauffé l'hiver : brunch sans gluten le week-end, banana bread.",
  desc="Un café-bar d'inspiration européenne sur Bedford Ave, avec un jardin à l'arrière, couvert et chauffé en hiver. C'est au brunch du week-end que le sans gluten brille : banana bread sans gluten (parmi les meilleurs de la ville selon une blogueuse cœliaque), burrito du matin en galette sans gluten, œufs, salades. Le soir, verres et petites assiettes.",
  priceNote="Brunch environ 20 à 30 $",
  booking="Sans réservation pour le brunch.",
  tags=["Sans gluten", "Brunch", "Jardin", "Patio", "Williamsburg", SEL], url="",
  rating=R("4,6", "258"), verification=V("The Gluten Free Groupchat (Williamsburg, janv. 2026)"),
  sources=[GC + "/p/gluten-free-guide-to-williamsburg"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Bedford Av et 10 min à pied par Bedford Ave, environ 45 min",
  _enrich=[None, "Café", "INTL", [40.71233, -73.96296]]),
 dict(BASE, **GOPT, **P("$$"), id="r1151", name="Mommy's (bar de quartier, poulet frit sans gluten, Williamsburg)", zone="Brooklyn",
  address="323 Graham Ave (angle Ainslie St), Brooklyn, NY 11211",
  hours=f"Lun-mer 17h-1h ; jeu 16h-2h ; ven 16h-4h ; sam 12h-4h ; dim 12h-1h (Bing, relevé le {D})",
  gfNote="Friteuse sans gluten pour les nuggets, le poulet frit et les frites ; buns, pain et wraps sans gluten (The Gluten Free Groupchat).",
  about="Bar à cocktails de quartier, juste au métro Graham Av : nuggets, poulet frit et frites d'une friteuse sans gluten, burgers sur pain sans gluten.",
  desc="Un bar à cocktails de quartier, à une minute du métro Graham Av, très bien noté. Rare : une friteuse réservée au sans gluten, donc nuggets croustillants, poulet frit et frites sans risque, et des burgers ou sandwichs sur pain sans gluten. Bien pour un verre et un vrai repas entre amies.",
  priceNote="Plats environ 15 à 25 $, cocktails environ 15 $",
  booking="Sans réservation.",
  tags=["Sans gluten", "Bar", "Soirée", "Entre amies", "Williamsburg", SEL], url="",
  rating=R("4,9", "581"), verification=V("The Gluten Free Groupchat (Williamsburg, janv. 2026)"),
  sources=[GC + "/p/gluten-free-guide-to-williamsburg"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Graham Av et 1 min à pied, environ 45 min",
  _enrich=["Américaine", "Bar à cocktails", "US", [40.71397, -73.94453]]),
 dict(BASE, **GOPT, **P("$$$$"), id="r1152", name="Ume (sushis pieds nus dans un jardin japonais, Williamsburg)", zone="Brooklyn",
  address="237 Kent Ave (angle Metropolitan Ave), Brooklyn, NY 11249",
  hours="HOURS_UME",
  gfNote="Le plateau de dégustation et la plupart des donburi peuvent être faits sans gluten avec quelques substitutions (The Gluten Free Groupchat) ; le préciser en réservant.",
  about="Pour une occasion : on retire ses chaussures, on se lave les mains, et on dîne sur des coussins dans un jardin japonais. Omakase à composer soi-même.",
  desc="Une expérience plus qu'un repas : à l'entrée, on range ses chaussures et on se lave les mains, puis on est conduit au jardin, où l'on mange assis sur des coussins, sans chaises. La formule phare est un omakase à composer soi-même : 12 combinaisons de poisson cru, riz vinaigré, algue, soupe miso et sels parfumés, à assembler à sa façon. Omakase classique de 15 pièces au comptoir. Sans gluten possible avec quelques substitutions.",
  priceNote="Omakase à composer 78 $, omakase au comptoir 125 $, plats 20 à 60 $ (Secret NYC)",
  booking="Réserver sur umenewyork.com ; préciser « sans gluten ».",
  tags=["Sans gluten", "Japonais", "Sushi", "Grande occasion", "Jardin", "Insolite", "Williamsburg", SEL], url="https://www.umenewyork.com",
  rating=R("4,4", "782"), verification=V("Secret NYC (formules, prix, déroulé), The Gluten Free Groupchat (sans gluten, jardin)"),
  sources=["https://secretnyc.co/build-your-own-omakase-ume-nyc/", GC + "/p/gluten-free-guide-to-williamsburg"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Bedford Av et 12 min à pied par Metropolitan Ave, environ 50 min",
  _enrich=["Japonaise", "Restaurant", "JP", [40.71655, -73.96552]]),
]

# Fiches existantes complétées (succursales, voisin, liste Restaurant Week)
PATCH = {
 "r142": dict(name="Uva et Uva Next Door", address="Uva : 1486 2nd Ave (entre 77th et 78th St) ; Uva Next Door : 1484 2nd Ave, Upper East Side, NY 10075"),
 "r024": dict(name="By the Way Bakery", address="1236 Lexington Ave (84th St), Upper East Side, NY 10028 (tél. 212-988-3300) ; aussi 2440 Broadway (90th-91st St), Upper West Side",
              pins=[[40.77819, -73.95654, "Upper East Side"], [40.79030, -73.97510, "Upper West Side"]]),
 "r116": dict(address="483 Columbus Ave (83rd-84th St), Upper West Side, NY 10024 ; aussi 315 W 39th St (Midtown) et 154 Bleecker St (Greenwich Village)",
              pins=[[40.78540, -73.97450, "Upper West Side"], [40.75620, -73.99250, "Midtown"], [40.72850, -74.00030, "Bleecker St"]]),
 "r026": dict(name="TAP NYC", address="267 Columbus Ave (72nd St), Upper West Side, NY 10023 (tél. 929-930-3095) ; aussi 685 3rd Ave (43rd-44th St), Midtown East",
              pins=[[40.77660, -73.97920, "Upper West Side"], [40.75180, -73.97250, "3rd Ave"]]),
}
UVA_DESC = " Juste à côté, Uva Next Door (même maison) fait ses pâtes sans gluten maison de toutes formes, de la pizza, du calamar frit (friteuse à part) et plusieurs gâteaux sans gluten."

RW_NOTE = ("Tables sans gluten repérées à l'édition de l'hiver 2026 (The Gluten Free Groupchat), à recontrôler sur la liste 2027 publiée le 6 janv. : "
           "déjà dans l'appli, Coqodaq (nugget et seau de poulet frit), Cosme (carte naturellement sans gluten), Nami Nori (100 % sans gluten), "
           "Twin Tails, Dinosaur Bar-B-Que, Nizza, Rosemary's, Uva Next Door et Pappardella ; et, pour l'occasion, Maison Passerelle "
           "(franco-haïtien 100 % sans gluten dans le grand magasin Printemps, 90 $ d'habitude, 45 $ le midi et 60 $ le soir), "
           "Union Square Cafe et Gramercy Tavern (pain et pâtes sans gluten maison, très bon protocole allergies). "
           "Ailleurs, demander à la réservation si une variante sans gluten existe.")

x = json.loads(XP.read_text(encoding="utf-8"))
d = json.loads(DP.read_text(encoding="utf-8"))
ev = json.loads(EP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
for n in NEW:
    n = dict(n); desc = n.pop("desc")
    if n["hours"] == "HOURS_UME":
        n["hours"] = UME_HOURS
    d["places"][n["id"]] = desc
    if n["id"] in ids: x["places"][ids.index(n["id"])] = n
    else: x["places"].append(n)
for i, patch in PATCH.items():
    x["patches"].setdefault(i, {}).update(patch)
if UVA_DESC not in d["places"]["r142"]:
    d["places"]["r142"] += UVA_DESC
e009 = next(e for e in ev["events"] if e["id"] == "e009")
e009["gfNote"] = RW_NOTE
e009["gf"] = "options"
src = "https://nycbutglutenfree.substack.com/p/nyc-restaurant-week-2026-gluten-free"
if src not in e009["sources"]: e009["sources"].append(src)
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
EP.write_text(json.dumps(ev, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(NEW)} fiches (r1131-r1152), {len(PATCH)} fiches complétées, Restaurant Week mise à jour")
