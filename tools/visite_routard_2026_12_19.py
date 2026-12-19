#!/usr/bin/env python3
"""Programme de visite amélioré (19 déc. 2026), d'après les idées du Routard et de Frommer's, sans reprendre leurs textes.

- Jour 7 refait du sud au nord, sans retour en arrière : gospel à Mount Neboh, brunch jazz au Red Rooster,
  brownstones de Mount Morris (w21), Sylvan Terrace (w25) et le jazz chez Marjorie Eliot (r922), taxi le soir.
  Le parcours du Routard (Astor Row, 129e-130e rue, Lenox au nord de la 126e, Adam Clayton Powell de la 116e à
  la 121e) passe dans des zones à éviter le soir : seuls les tronçons sûrs sont gardés. Columbia et la cathédrale
  passent dans les choix du jour 10 (balade w61, avec Riverside Church r740).
- Pour chaque jour : départ et arrivée (stations), « Un peu d'histoire », « Le saviez-vous ? », plan B s'il pleut,
  pauses en chemin (cœurs d'abord), avis franc sur les étapes (« vaut l'entrée » / « de l'extérieur suffit »).
- Guide : « Vous n'avez que 1, 2 ou 3 jours ? » et « Les plus belles brownstones, rues sûres ».
- Nouvelles fiches : r995 Lee Lee's Baked Goods, r996 Bo's Bagels, r740 Riverside Church. Accès contrôlés
  contre les zones (segments Overture, 19 déc.) : Lee Lee's à 260 m d'une zone, Bo's à 95 m (venir par 116 St B/C,
  pas par Adam Clayton Powell), Riverside Church à plus de 1 km.
- Parade de Halloween (e042) : conseils pour la regarder.
Relançable, avant build.py.
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
D = "19 déc. 2026"
T = lambda fr, en: {"fr": fr, "en": en}


def load(p):
    return json.loads((ROOT / p).read_text(encoding="utf-8"))


def save(p, d):
    (ROOT / p).write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- fiches nouvelles
NEW = [
    dict(id="r995", name="Lee Lee's Baked Goods (rugelach, Harlem)", category="Restaurants & Cafés", zone="Harlem & Bronx",
         address="283 W 118th St (entre Frederick Douglass Blvd et St Nicholas Ave), New York, NY 10026",
         price="$", priceFlags={"free": False, "min": 1, "max": 1},
         hours=f"Lun-sam 11h-19h ; dim 12h-17h (Restaurantji, relevé le {D})",
         booking="Sans réservation. Comptoir à emporter.",
         about="La petite boutique d'Alvin Lee Smalls, célèbre pour ses rugelach (petits croissants fourrés) au beurre, abricot ou chocolat, et ses gâteaux maison.",
         gf="peu", gfLabel="Peu d'options GF", gfNote="Pâtisseries au blé uniquement : pour les amis.",
         tags=["Perle cachée", "Goûter", "Pas cher", "Harlem"],
         url="", rating=f"4,7/5 sur Restaurantji (234 avis, relevé le {D})",
         verification=f"Vérifié le {D} : NYC Tourism (adresse), Restaurantji (horaires, note), Afar et Forward (spécialité) ; trajet depuis le métro contrôlé contre les zones",
         access="Venir par le métro B ou C à 116th St (Frederick Douglass Blvd), puis Frederick Douglass Blvd jusqu'à la 118e rue et à gauche (5 min).",
         seasons=[], toConfirm=False, auditNote="",
         _enrich=["Pâtisserie", "Boulangerie & pâtisserie", None, [40.80541, -73.95367]]),
    dict(id="r996", name="Bo's Bagels (bagels faits main, Harlem)", category="Restaurants & Cafés", zone="Harlem & Bronx",
         address="235 W 116th St (entre Frederick Douglass Blvd et Adam Clayton Powell Jr Blvd), New York, NY 10026",
         price="$", priceFlags={"free": False, "min": 1, "max": 1},
         hours=f"Tous les jours 8h-15h (Time Out, relevé le {D})",
         booking="Sans réservation. File rapide, quelques places assises.",
         about="Bagels roulés à la main et bouillis avant cuisson, bialys et cream cheese maison aux parfums originaux (tofu-ciboule, érable-noix). Ouvert depuis 2017.",
         gf="peu", gfLabel="Peu d'options GF", gfNote="Bagels au blé : pour les amis.",
         tags=["Perle cachée", "Brunch", "Pas cher", "Harlem"],
         url="", rating=f"Parmi les meilleurs bagels de la ville selon Time Out (relevé le {D})",
         verification=f"Vérifié le {D} : Time Out (adresse, horaires), Toast (commande en ligne active), Amsterdam News (ouverture en 2017) ; trajet depuis le métro contrôlé contre les zones",
         access="Venir par le métro B ou C à 116th St (Frederick Douglass Blvd), puis 1 min vers l'est sur la 116e rue ; ne pas continuer jusqu'à Adam Clayton Powell Jr Blvd (secteur à éviter le soir).",
         seasons=[], toConfirm=False, auditNote="Fermé l'après-midi : y aller le matin.",
         _enrich=["Bagels", "Boulangerie & pâtisserie", None, [40.80403, -73.95445]]),
    dict(id="r740", name="Riverside Church (la plus haute église des États-Unis, Morningside)", category="Monuments & Visites", zone="Harlem & Bronx",
         address="490 Riverside Dr (entre 120th et 122nd St), New York, NY 10027",
         price="Gratuit (tour : 20 $, 25 $ le dimanche)", priceFlags={"free": True, "min": 0, "max": 2},
         hours=f"Nef ouverte au public le dimanche 9h-15h, hors culte (10h30-12h30). Visite de la tour mer-sam à 11h et 14h, dim à 13h30 (site officiel, relevé le {D})",
         booking="Visite de la tour : billet en ligne sur trcnyc.org/tour, places limitées (12 ans minimum, environ 145 marches).",
         crowd="Calme, sauf à la sortie du culte du dimanche.",
         about="Église néogothique inspirée de la cathédrale de Chartres, financée par John D. Rockefeller Jr. et ouverte en 1930. Son carillon de 74 cloches est l'un des plus grands du monde ; Martin Luther King y a prononcé en 1967 son discours contre la guerre du Vietnam.",
         gf="na", gfLabel="Sans objet", gfNote="",
         tags=["Incontournable", "Amis en visite", "Architecture", "Pluie", "Gratuit"],
         url="https://www.trcnyc.org/tour", rating="",
         verification=f"Vérifié le {D} : site officiel trcnyc.org (tour, nef, horaires, prix) ; à plus de 1 km de toute zone à éviter",
         seasons=[], toConfirm=False, auditNote="",
         _enrich=[None, "Lieu de culte", None, [40.81179, -73.96314]]),
]
DESC = {
    "r995": "Une minuscule boutique de Harlem, tenue depuis des années par Alvin Lee Smalls, que les New-Yorkais traversent la ville pour ses rugelach : petits croissants roulés à la pâte au beurre et au fromage frais, fourrés d'abricot, de framboise ou de chocolat, vendus au poids. Aussi des gâteaux et des cookies maison. Comptoir à emporter, à deux rues de Levain.",
    "r996": "Une boutique de bagels de quartier sur la 116e rue : bagels roulés à la main, bouillis puis cuits, bialys, saumon fumé et cream cheese maison aux parfums inattendus (tofu-ciboule, érable-noix, fruits rouges-amande). À prendre le matin, avant 15 h.",
    "r740": "La grande église de Morningside Heights, au bord de l'Hudson : une nef néogothique inspirée de Chartres, des vitraux et un clocher de 120 m. La visite guidée de la tour (environ 145 marches) mène au carillon de 74 cloches et à la vue sur l'Hudson et Harlem. La nef se visite librement le dimanche, hors culte.",
}

# ---------------------------------------------------------------- guide : jours
G = load("tools/guide.json")
days = {d["day"]: d for d in G["days"]}

INFO = {
    1: dict(start=T("42 St–Bryant Park (lignes B, D, F, M) ou 5 Av (ligne 7)", "42 St–Bryant Park (B, D, F, M trains) or 5 Av (7 train)"),
            end=T("Times Sq–42 St (presque toutes les lignes)", "Times Sq–42 St (most lines)"),
            story=T("Entre 1929 et 1931, trois tours de Midtown se disputent le titre de plus haute du monde. L'Empire State Building l'emporte et le garde quarante ans. Toute la journée suit cette course au ciel, de la bibliothèque à Times Square.",
                    "Between 1929 and 1931, three Midtown towers raced for the title of world's tallest. The Empire State Building won and kept it for forty years. The whole day follows that race to the sky, from the library to Times Square."),
            fact=T("La flèche du Chrysler Building a été assemblée en secret à l'intérieur de la tour, puis hissée d'un seul coup en une heure et demie, en octobre 1929, pour dépasser sa rivale du 40 Wall Street.",
                   "The Chrysler Building's spire was assembled in secret inside the tower, then hoisted in one go in about ninety minutes in October 1929, to beat its rival at 40 Wall Street."),
            planb=T("Tout est à l'abri sauf la marche entre les étapes. S'il pleut, garder la bibliothèque, Grand Central et la cathédrale, et réserver l'observatoire pour un soir dégagé (choisir le créneau la veille, d'après la météo).",
                    "Everything is indoors except the walk between stops. If it rains, keep the library, Grand Central and the cathedral, and save the observation deck for a clear evening (pick the slot the day before, based on the forecast)."),
            pauses=[dict(p="r958", en="Swedish Church café (hidden Swedish café near Rockefeller Center)",
                         fr="Cannelle, café et pain d'épices dans l'église suédoise, à deux rues de la cathédrale (mer-sam 12h-18h, dim 12h30-16h).",
                         en_n="Cinnamon buns, coffee and gingerbread inside the Swedish church, two blocks from the cathedral (Wed-Sat noon-6 pm, Sun 12:30-4 pm).")]),
    2: dict(start=T("South Ferry (ligne 1) ou Bowling Green (lignes 4, 5)", "South Ferry (1 train) or Bowling Green (4, 5 trains)"),
            end=T("Terminal du ferry de Staten Island, Whitehall St (lignes R, W) ou South Ferry (ligne 1)", "Staten Island Ferry terminal, Whitehall St (R, W trains) or South Ferry (1 train)"),
            story=T("Lower Manhattan est le New York d'origine : le comptoir hollandais de La Nouvelle-Amsterdam, rebaptisé New York par les Anglais en 1664. Wall Street doit son nom à la palissade de bois qui fermait la petite ville au nord.",
                    "Lower Manhattan is the original New York: the Dutch trading post of New Amsterdam, renamed New York by the English in 1664. Wall Street takes its name from the wooden wall that closed off the little town to the north."),
            fact=T("Entre 1892 et 1954, environ 12 millions d'immigrants sont passés par Ellis Island. On estime qu'à peu près 4 Américains sur 10 ont un ancêtre qui y a débarqué.",
                   "Between 1892 and 1954, about 12 million immigrants came through Ellis Island. Roughly 4 in 10 Americans are thought to have an ancestor who landed there."),
            planb=T("Le ferry part même sous la pluie, mais la brume cache la statue : échanger avec un autre jour. Le musée du 11 Septembre et l'Oculus sont à l'abri.",
                    "The ferry runs in the rain, but fog hides the statue: swap with another day. The 9/11 Museum and the Oculus are indoors."),
            pauses=[dict(p="r332", en="Conwell Coffee & Cocktail Hall (Financial District)",
                         fr="Grand café dans un ancien hall de banque, près de Wall Street.",
                         en_n="A big café in a former banking hall, near Wall Street."),
                    dict(name="La Colombe Coffee", addr="67 Wall St, New York, NY 10005", lat=40.70577, lng=-74.0085,
                         fr="Le café au lait « draft » glacé, sur Wall Street (4,5/5 sur Google).",
                         en_n="The iced “draft latte”, right on Wall Street (4.5/5 on Google).")]),
    3: dict(start=T("Brooklyn Bridge–City Hall (lignes 4, 5, 6)", "Brooklyn Bridge–City Hall (4, 5, 6 trains)"),
            end=T("Bedford Av (ligne L)", "Bedford Av (L train)"),
            story=T("Ouvert en 1883, le pont de Brooklyn fut le plus long pont suspendu du monde. Brooklyn était alors une grande ville à part, rattachée à New York en 1898 seulement.",
                    "Opened in 1883, the Brooklyn Bridge was the longest suspension bridge in the world. Brooklyn was then a large city of its own, only joined to New York in 1898."),
            fact=T("Quand l'ingénieur Washington Roebling tomba malade, sa femme Emily fit le lien avec le chantier pendant des années. Elle fut la première à traverser le pont, un coq dans les bras, en signe de victoire.",
                   "When engineer Washington Roebling fell ill, his wife Emily relayed his instructions to the site for years. She was the first to cross the bridge, holding a rooster as a sign of victory."),
            planb=T("Ce jour se passe dehors : s'il pleut, l'échanger avec le jour 4 ou le jour 6.",
                    "This day is outdoors: if it rains, swap it with day 4 or day 6."),
            pauses=[dict(name="Jacques Torres Chocolate", addr="66 Water St, Brooklyn, NY 11201", lat=40.70323, lng=-73.99142,
                         fr="La chocolaterie historique de Dumbo : chocolat chaud épais et cookies.",
                         en_n="Dumbo's historic chocolate shop: thick hot chocolate and cookies."),
                    dict(p="r965", en="Mya Coffee, Bakery & Wine Bar (Williamsburg)",
                         fr="Café et viennoiseries à Williamsburg, avant la balade.",
                         en_n="Coffee and pastries in Williamsburg, before the walk.")]),
    4: dict(start=T("86 St (ligne 1), pour le petit-déjeuner", "86 St (1 train), for breakfast"),
            end=T("66 St–Lincoln Center (ligne 1)", "66 St–Lincoln Center (1 train)"),
            story=T("Rien n'est naturel dans Central Park : lacs, collines et rochers ont été mis en scène par Frederick Law Olmsted et Calvert Vaux à partir de 1858. Le Metropolitan Museum, fondé en 1870, s'est installé au bord du parc.",
                    "Nothing in Central Park is natural: lakes, hills and rocks were staged by Frederick Law Olmsted and Calvert Vaux from 1858. The Metropolitan Museum, founded in 1870, settled on the park's edge."),
            fact=T("Le temple de Dendour, au Met, est un vrai temple égyptien : l'Égypte l'a offert aux États-Unis pour les remercier d'avoir aidé à sauver les monuments de Nubie menacés par le barrage d'Assouan.",
                   "The Temple of Dendur at the Met is a real Egyptian temple: Egypt gave it to the United States in thanks for helping save the Nubian monuments threatened by the Aswan Dam."),
            planb=T("Rester au Met et au Guggenheim, et traverser le parc en bus (ligne M79, par la 79e et la 81e rue).",
                    "Stay in the Met and the Guggenheim, and cross the park by bus (M79, via 79th and 81st Streets)."),
            pauses=[dict(p="r130", en="Glace (ice cream, Madison Avenue)",
                         fr="Glaces artisanales sur Madison Avenue, à deux rues du Guggenheim.",
                         en_n="Artisan ice cream on Madison Avenue, two blocks from the Guggenheim."),
                    dict(p="r116", en="Posh Pop Bakeshop (Upper West Side)",
                         fr="Pâtisserie de l'Upper West Side, sur le chemin du dîner.",
                         en_n="Upper West Side bakery, on the way to dinner.")]),
    5: dict(start=T("Canal St (lignes J, N, Q, R, W, Z, 6)", "Canal St (J, N, Q, R, W, Z, 6 trains)"),
            end=T("W 4 St–Washington Sq (lignes A, B, C, D, E, F, M)", "W 4 St–Washington Sq (A, B, C, D, E, F, M trains)"),
            story=T("Au XIXe siècle, SoHo était un quartier d'entrepôts et d'ateliers : les façades en fonte se commandaient sur catalogue, comme des pièces détachées. Dans les années 1960, le quartier a failli disparaître sous une autoroute urbaine, abandonnée après la mobilisation des habitants.",
                    "In the 19th century SoHo was a district of warehouses and workshops: the cast-iron façades were ordered from catalogues, like spare parts. In the 1960s the area nearly vanished under an urban expressway, dropped after residents fought it."),
            fact=T("L'arc de Washington Square a d'abord été construit en bois et en plâtre, pour le centenaire de l'investiture de George Washington, en 1889. Les New-Yorkais l'ont tant aimé qu'il a été refait en marbre.",
                   "The Washington Square arch was first built of wood and plaster, for the centennial of George Washington's inauguration in 1889. New Yorkers loved it so much that it was rebuilt in marble."),
            planb=T("Chinatown et SoHo se font en partie à l'abri (épiceries, boutiques). Remplacer la boucle du West Village par un café du Village.",
                    "Chinatown and SoHo can be done partly indoors (grocers, shops). Replace the West Village loop with a Village café."),
            pauses=[dict(p="r961", en="Caffe Reggio (the 1927 café, Greenwich Village)",
                         fr="Le café de 1927 du Village, où serait né le cappuccino américain, ouvert jusque tard.",
                         en_n="The Village's 1927 café, said to have served America's first cappuccino, open late."),
                    dict(p="r885", en="Chicha San Chen (Taiwanese bubble tea, Chinatown)",
                         fr="Thé taïwanais infusé à la minute, à Chinatown.",
                         en_n="Taiwanese tea brewed to order, in Chinatown."),
                    dict(p="r881", en="Eileen's Special Cheesecake (Nolita)",
                         fr="Petits cheesecakes légers, en passant par Nolita.",
                         en_n="Light little cheesecakes, on the way through Nolita.")]),
    6: dict(start=T("14 St (lignes A, C, E) ou 8 Av (ligne L), pour l'entrée de Gansevoort St", "14 St (A, C, E trains) or 8 Av (L train), for the Gansevoort St entrance"),
            end=T("Times Sq–42 St (presque toutes les lignes)", "Times Sq–42 St (most lines)"),
            story=T("La High Line est une ancienne voie ferrée de marchandises suspendue, construite dans les années 1930 pour sortir les trains des rues. Abandonnée en 1980, la voie a été sauvée par deux habitants du quartier et transformée en jardin, ouvert en 2009.",
                    "The High Line is a former elevated freight railway, built in the 1930s to take trains off the streets. Abandoned in 1980, it was saved by two neighbours and turned into a garden, opened in 2009."),
            fact=T("« Broadway », c'est une quarantaine de grandes salles, presque toutes dans les rues autour de Times Square : on dit Broadway même quand le théâtre est sur la 45e rue.",
                   "“Broadway” means some forty large theatres, almost all on the side streets around Times Square: it's still Broadway when the theatre is on 45th Street."),
            planb=T("La High Line est à ciel ouvert : commencer par le Whitney et Chelsea Market, à l'abri.",
                    "The High Line is open-air: start with the Whitney and Chelsea Market, which are indoors."),
            pauses=[dict(p="r988", en="Ellen's Stardust Diner (singing waiters)",
                         fr="Le diner où les serveurs chantent Broadway, avant le spectacle.",
                         en_n="The diner where the waiters sing Broadway, before the show.")]),
    7: dict(start=T("116 St (lignes B, C), sur Frederick Douglass Blvd", "116 St (B, C trains), on Frederick Douglass Blvd"),
            end=T("Taxi depuis Sugar Hill ou Sylvia's, ou 163 St–Amsterdam Av (ligne C) avant la nuit", "Taxi from Sugar Hill or Sylvia's, or 163 St–Amsterdam Av (C train) before dark"),
            story=T("Harlem a été bâti dans les années 1880 pour une bourgeoisie qui attendait le métro aérien. On a trop construit, les loyers se sont effondrés vers 1904 et des familles afro-américaines s'y sont installées. Dans les années 1920, Harlem devient la capitale de la culture noire américaine : c'est la Renaissance de Harlem.",
                    "Harlem was built in the 1880s for a middle class waiting for the elevated train. Too much was built, rents collapsed around 1904 and African American families moved in. In the 1920s Harlem became the capital of Black American culture: the Harlem Renaissance."),
            fact=T("Dans Marcus Garvey Park, la tour de guet en fonte de 1856 servait à repérer les incendies. C'est la dernière de ce type à New York ; restaurée, la tour a retrouvé sa colline en 2019.",
                   "In Marcus Garvey Park, the 1856 cast-iron watchtower was used to spot fires. It is the last one of its kind in New York; restored, it returned to its hilltop in 2019."),
            planb=T("Remplacer la balade de Mount Morris par le Studio Museum, sur la 125e rue, à côté du Red Rooster (mercredi-dimanche 11h-18h).",
                    "Replace the Mount Morris walk with the Studio Museum on 125th Street, next to Red Rooster (Wednesday-Sunday 11 am-6 pm)."),
            pauses=[dict(p="r864", en="Levain Bakery (Harlem)",
                         fr="Les gros cookies de Levain, sur Frederick Douglass Blvd, entre l'église et le brunch.",
                         en_n="Levain's giant cookies on Frederick Douglass Blvd, between church and brunch."),
                    dict(p="r995", en="Lee Lee's Baked Goods (rugelach)",
                         fr="Les rugelach de Lee Lee's, à deux rues (dim 12h-17h) : en emporter pour le goûter.",
                         en_n="Lee Lee's rugelach, two blocks away (Sun noon-5 pm): take some for later."),
                    dict(p="r996", en="Bo's Bagels (hand-rolled bagels)",
                         fr="Un bagel avant le culte, à 1 min du métro 116 St (8h-15h).",
                         en_n="A bagel before church, 1 minute from 116 St station (8 am-3 pm)."),
                    dict(name="Duaa's Cafe", addr="500 W 162nd St, New York, NY 10032", lat=40.83643, lng=-73.94046,
                         fr="Café à côté de Sylvan Terrace, avant le concert (4,8/5 sur Google).",
                         en_n="Café next to Sylvan Terrace, before the concert (4.8/5 on Google).")]),
    8: dict(start=T("14 St–Union Sq (lignes 4, 5, 6, L, N, Q, R, W)", "14 St–Union Sq (4, 5, 6, L, N, Q, R, W trains)"),
            end=T("Delancey St–Essex St (lignes F, J, M, Z)", "Delancey St–Essex St (F, J, M, Z trains)"),
            story=T("Le Flatiron, achevé en 1902, est l'un des premiers gratte-ciel de la ville. Un peu plus au sud, le Lower East Side a accueilli des générations d'immigrants, entassés dans des immeubles sans eau courante : les « tenements ».",
                    "The Flatiron, finished in 1902, is one of the city's first skyscrapers. Further south, the Lower East Side took in generations of immigrants, crowded into buildings without running water: the tenements."),
            fact=T("La légende raconte que les policiers chassaient les curieux qui guettaient, au pied du Flatiron, les jupes soulevées par les rafales de vent. D'où l'expression « 23 skidoo » : filez de la 23e rue.",
                   "Legend has it that police shooed away the onlookers who waited at the foot of the Flatiron for gusts of wind to lift skirts. Hence the phrase “23 skidoo”: get off 23rd Street."),
            planb=T("Le Tenement Museum et l'Essex Market sont à l'abri ; le marché d'Union Square se tient aussi sous la pluie, avec moins d'étals.",
                    "The Tenement Museum and Essex Market are indoors; the Union Square market also runs in the rain, with fewer stalls."),
            pauses=[dict(p="r042", en="Russ & Daughters Cafe (Lower East Side)",
                         fr="Le café de Russ & Daughters, au 127 Orchard St, à deux pas du Tenement Museum : bagel au saumon fumé ou chocolat chaud.",
                         en_n="The Russ & Daughters café at 127 Orchard St, steps from the Tenement Museum: smoked salmon bagel or hot chocolate."),
                    dict(p="r882", en="Petee's Pie Company (pecan pie)",
                         fr="Tartes américaines (noix de pécan, pommes), près d'Essex Market.",
                         en_n="American pies (pecan, apple), near Essex Market.")]),
    9: dict(start=T("L'été : Coney Island–Stillwell Av (lignes D, F, N, Q). L'hiver : Vernon Blvd–Jackson Av (ligne 7)", "Summer: Coney Island–Stillwell Av (D, F, N, Q trains). Winter: Vernon Blvd–Jackson Av (7 train)"),
            end=T("L'été : Coney Island–Stillwell Av. L'hiver : Grand Central–42 St (ligne 7)", "Summer: Coney Island–Stillwell Av. Winter: Grand Central–42 St (7 train)"),
            story=T("Coney Island est la plage populaire des New-Yorkais depuis plus d'un siècle, au bout de quatre lignes de métro. Le Queens, lui, est l'un des endroits du monde où l'on parle le plus de langues.",
                    "Coney Island has been New Yorkers' everyday beach for over a century, at the end of four subway lines. Queens is one of the places in the world where the most languages are spoken."),
            fact=T("Nathan's a ouvert en 1916 en vendant son hot-dog 5 cents, moitié moins cher que la concurrence. Chaque 4 juillet, on y organise un concours de mangeurs de hot-dogs.",
                   "Nathan's opened in 1916 selling its hot dog for 5 cents, half the competition's price. Every Fourth of July it hosts a hot-dog eating contest."),
            planb=T("Prendre la version d'hiver : tout se fait en métro, avec des arrêts au chaud.",
                    "Take the winter version: it is all by subway, with warm stops."),
            pauses=[dict(name="Santuario Café", addr="81-17 37th Ave, Jackson Heights, NY 11372", lat=40.74965, lng=-73.88544,
                         fr="L'hiver, café colombien à Jackson Heights (4,7/5 sur Google).",
                         en_n="In winter, a Colombian café in Jackson Heights (4.7/5 on Google).")]),
    10: dict(start=T("Selon le choix du jour", "Depends on what you choose"),
             end=T("Selon le choix du jour", "Depends on what you choose"),
             story=T("Un jour pour souffler et choisir : un musée, un borough moins connu, ou une dernière vue.",
                     "A day to slow down and choose: a museum, a lesser-known borough, or one last view."),
             fact=T("Les Cloîtres sont faits de morceaux de vrais cloîtres et chapelles du Moyen Âge, surtout français, démontés puis remontés au-dessus de l'Hudson. John D. Rockefeller Jr. a aussi acheté la rive d'en face pour que la vue reste sauvage.",
                    "The Cloisters are made of pieces of real medieval cloisters and chapels, mostly French, taken apart and rebuilt above the Hudson. John D. Rockefeller Jr. also bought the opposite shore so the view would stay wild."),
             planb=T("Le Muséum d'histoire naturelle, l'Intrepid ou la visite de l'ONU se font à l'abri.",
                     "The Natural History Museum, the Intrepid or the UN tour are all indoors."),
             pauses=[dict(p="r956", en="The Hungarian Pastry Shop (Morningside)",
                          fr="Le café des étudiants et des écrivains, face à la cathédrale, si vous choisissez Morningside.",
                          en_n="The students' and writers' café, facing the cathedral, if you choose Morningside."),
                     dict(name="Buunni Coffee", addr="213 Pinehurst Ave, New York, NY 10033", lat=40.85519, lng=-73.93781,
                          fr="Café éthiopien, sur le chemin des Cloîtres (4,7/5 sur Google).",
                          en_n="Ethiopian coffee, on the way to the Cloisters (4.7/5 on Google).")]),
}
for n, inf in INFO.items():
    for k, v in inf.items():
        days[n][k] = v

# Avis franc sur les étapes (v : « in » vaut l'entrée, « out » de l'extérieur suffit).
VERDICT = {1: {"r726": "in", "r724": "in", "r725": "out", "r727": "in", "r722": "in", "r708": "out"},
           2: {"r701": "in", "r705": "out", "r702": "in", "r704": "in"},
           4: {"r051": "in"},
           5: {"r710": "out"},
           6: {"r472": "in"},
           8: {"r718": "out", "r712": "in"}}
for n, m in VERDICT.items():
    for s in days[n]["steps"]:
        if s.get("p") in m:
            s["v"] = m[s["p"]]

days[7]["title"] = T("Harlem et Sugar Hill, un dimanche", "Harlem and Sugar Hill on a Sunday")
days[7]["when"] = T("Un dimanche : gospel le matin, jazz l'après-midi chez Marjorie Eliot. Tout se fait de jour, du sud au nord, sans revenir en arrière ; le soir, rentrer en taxi.",
                    "A Sunday: gospel in the morning, jazz in the afternoon at Marjorie Eliot's. All by day, from south to north with no backtracking; take a taxi back in the evening.")
days[7]["reserve"] = [
    {"p": "r978", "fr": "Red Rooster : table pour le brunch jazz du dimanche, sur OpenTable (le jazz commence à midi).", "en": "Red Rooster: table for Sunday jazz brunch on OpenTable (jazz starts at noon)."},
    {"p": "r344", "fr": "Sylvia's : table pour le dîner du dimanche.", "en": "Sylvia's: table for Sunday dinner."},
]
days[7]["steps"] = [
    {"t": "09:00", "p": "r315", "v": "in", "n": T(
        "Arriver 30 min avant le culte de 9h30, tenue soignée, rester jusqu'à la fin, pas de photos. Depuis le métro 116 St : descendre Frederick Douglass Blvd jusqu'à la 114e rue, puis à gauche (6 min).",
        "Arrive 30 minutes before the 9:30 am service, dress smartly, stay until the end, no photos. From 116 St station: walk down Frederick Douglass Blvd to 114th Street, then left (6 minutes).")},
    {"t": "11:45", "p": "r978", "n": T(
        "Brunch du dimanche en musique : le jazz commence à midi. Pour y aller, remonter Frederick Douglass Blvd jusqu'à la 124e rue, puis à droite jusqu'à Lenox Ave (20 min, en passant devant Levain). Éviter Adam Clayton Powell Jr Blvd entre la 114e et la 121e rue.",
        "Sunday brunch with live music: jazz starts at noon. To get there, walk up Frederick Douglass Blvd to 124th Street, then right to Lenox Ave (20 minutes, past Levain). Avoid Adam Clayton Powell Jr Blvd between 114th and 121st Streets.")},
    {"t": "13:30", "w": "w21", "n": T(
        "Les plus belles maisons de Harlem : la rangée de style Queen Anne de la 122e rue, juste à l'ouest de Lenox, les brownstones de Mount Morris Park West et la tour de guet du parc. Ne pas remonter Lenox au nord de la 126e rue.",
        "Harlem's finest houses: the Queen Anne row on 122nd Street just west of Lenox, the Mount Morris Park West brownstones and the park's watchtower. Don't go up Lenox north of 126th Street.")},
    {"t": "14:30", "n": T(
        "Rejoindre le métro 125 St (St Nicholas Ave) par la 121e rue et Frederick Douglass Blvd (15 min), puis la ligne C jusqu'à 163 St–Amsterdam Av (le A ne s'y arrête pas).",
        "Walk to 125 St station (St Nicholas Ave) via 121st Street and Frederick Douglass Blvd (15 minutes), then take the C train to 163 St–Amsterdam Av (the A doesn't stop there).")},
    {"t": "15:00", "w": "w25", "v": "out", "n": T(
        "Sylvan Terrace, ruelle pavée de maisons en bois de 1882, et le manoir Morris-Jumel, quartier général de George Washington à l'automne 1776. L'intérieur du manoir est fermé aux visites pour l'instant : le parc (10h-17h) et les façades suffisent.",
        "Sylvan Terrace, a cobbled lane of 1882 wooden houses, and the Morris-Jumel Mansion, George Washington's headquarters in autumn 1776. The mansion's interior is closed to visitors for now: the park (10 am-5 pm) and the façades are enough.")},
    {"t": "15:30", "p": "r922", "v": "in", "n": T(
        "Au 3e étage du 555 Edgecombe Ave, à deux rues : Marjorie Eliot ouvre son salon tous les dimanches depuis plus de trente ans. Gratuit, places limitées : arriver un peu avant. On écoute en silence ; un don est bienvenu.",
        "On the 3rd floor of 555 Edgecombe Ave, two blocks away: Marjorie Eliot has opened her living room every Sunday for over thirty years. Free, limited seats: arrive a little early. Listen quietly; a donation is welcome.")},
    {"t": "18:00", "p": "r344", "n": T(
        "Dîner de soul food (le dimanche, fermeture à 20h). Y aller en taxi depuis Sugar Hill (10 min).",
        "Soul food dinner (closes at 8 pm on Sundays). Take a taxi from Sugar Hill (10 minutes).")},
    {"t": "19:30", "p": "r036", "o": True, "n": T("Un cocktail dans un speakeasy de Harlem, puis taxi.", "A cocktail in a Harlem speakeasy, then a taxi home.")},
]

# Jour 10 : Morningside rejoint les après-midi au choix (Columbia, cathédrale, Riverside Church).
st10 = days[10]["steps"]
if not any(s.get("w") == "w61" for s in st10):
    i = next(k for k, s in enumerate(st10) if s.get("h", {}).get("fr", "").startswith("Le dernier soir"))
    st10.insert(i, {"t": "14:00", "w": "w61", "n": T(
        "Morningside Heights (ligne 1 jusqu'à Cathedral Pkwy–110 St) : la cathédrale inachevée, le campus de Columbia, la pâtisserie hongroise et Riverside Church, dont on monte la tour du mercredi au samedi (11h et 14h, 20 $, à réserver).",
        "Morningside Heights (1 train to Cathedral Pkwy–110 St): the unfinished cathedral, the Columbia campus, the Hungarian pastry shop and Riverside Church, whose tower you can climb Wednesday to Saturday (11 am and 2 pm, $20, book ahead).")})
days[10]["reserve"] = [r for r in days[10]["reserve"] if r.get("p") != "r740"] + [
    {"p": "r740", "fr": "Riverside Church : la visite de la tour, sur trcnyc.org/tour (places limitées).", "en": "Riverside Church: the tower tour, on trcnyc.org/tour (limited places)."}]

# Traductions des fiches nouvellement citées dans le guide.
G["places"].update({
    "r978": {"en": {"name": "Red Rooster (soul food and live music, Harlem)", "type": "Restaurant",
                    "hours": "Dining room: Mon-Thu noon-9:30 pm, Fri noon-10:30 pm, Sat 11 am-10:30 pm, Sun 10 am-9:30 pm",
                    "price": "$$$ (chef's restaurant; gospel brunch $95 per person)",
                    "booking": "Book on OpenTable (required for the gospel brunch).",
                    "crowd": "Sunday brunch is very popular: book a few days ahead.",
                    "about": "Marcus Samuelsson's restaurant on Lenox Ave: updated soul food, live music most nights, jazz at Sunday lunch and a gospel brunch in Ginny's Supper Club, the hidden club downstairs."},
             "fr": {"crowd": "Le brunch du dimanche est très demandé : réserver quelques jours avant."},
             "addr": "310 Malcolm X Blvd (Lenox Ave), New York, NY 10027"},
    "r922": {"en": {"name": "Marjorie Eliot's Parlor Jazz (free jazz in a Sugar Hill living room)", "type": "Live music",
                    "hours": "Sundays 3:30-5:30 pm", "price": "Free; a donation is welcome",
                    "booking": "No booking; arrive early, the room fills up fast.",
                    "about": "For more than three decades Marjorie Eliot has opened her living room to free jazz concerts: a moment out of time."},
             "fr": {"hours": "Le dimanche 15h30-17h30"},
             "addr": "555 Edgecombe Ave, apt 3F, New York, NY 10032"},
})
G["walks_en"].update({"w21": "Mount Morris Park, Harlem's brownstones", "w25": "Sylvan Terrace and the Morris-Jumel Mansion",
                      "w61": "Morningside Heights, from the cathedral to the Hungarian pastry shop"})

# « Vous n'avez que 1, 2 ou 3 jours ? » (à la manière des itinéraires courts de Frommer's).
G["short"] = [
    T("1 jour : le jour 1 (Midtown), en terminant par le pont de Brooklyn au coucher du soleil si vous avez encore des jambes (métro 4, 5 ou 6 jusqu'à Brooklyn Bridge–City Hall).",
      "1 day: day 1 (Midtown), ending on the Brooklyn Bridge at sunset if your legs still work (4, 5 or 6 train to Brooklyn Bridge–City Hall)."),
    T("2 jours : ajouter le jour 4 (Central Park et le Met).", "2 days: add day 4 (Central Park and the Met)."),
    T("3 jours : ajouter le jour 2 (la statue de la Liberté et Lower Manhattan), en finissant à pied sur le pont de Brooklyn plutôt qu'en ferry.",
      "3 days: add day 2 (the Statue of Liberty and Lower Manhattan), finishing on foot across the Brooklyn Bridge instead of the ferry."),
    T("4 ou 5 jours : ajouter le jour 5 (Chinatown, SoHo, le Village) puis le jour 3 (Dumbo et Williamsburg). Si un dimanche tombe pendant le séjour, gardez-le pour le jour 7 (Harlem).",
      "4 or 5 days: add day 5 (Chinatown, SoHo, the Village), then day 3 (Dumbo and Williamsburg). If a Sunday falls during your stay, keep it for day 7 (Harlem)."),
]

# Les plus belles brownstones, dans des rues sûres (balades de l'appli, contrôlées avec les données NYPD).
G["brownstones"] = {
    "lede": T("Les maisons de grès brun (brownstones) sont l'image du New York résidentiel. Voici où voir les plus belles. Les premières sont sûres de jour comme le soir ; celles de Harlem et Bed-Stuy sont à faire de jour.",
              "Brownstone row houses are the image of residential New York. Here is where to see the finest. The first ones are safe by day and in the evening; the Harlem and Bed-Stuy ones are for daytime."),
    "groups": [
        {"t": T("Sûres de jour comme le soir", "Safe by day and in the evening"),
         "walks": ["w07", "w45", "w69", "w48", "w80", "w13", "w70", "w50", "w27"]},
        {"t": T("De jour seulement", "Daytime only"), "walks": ["w21", "w23", "w24", "w52"]},
    ],
}
G["walks_en"].update({
    "w45": "Cobble Hill, mews and hidden houses", "w69": "Boerum Hill, Bergen Street and Smith Street",
    "w48": "Fort Greene and Clinton Hill", "w80": "Prospect Heights, Park Place and Vanderbilt Avenue",
    "w13": "A stroll through Park Slope", "w70": "North Park Slope, Polhemus and Fiske", "w50": "Prospect Lefferts Gardens",
    "w27": "Upper West Side brownstones", "w23": "Strivers' Row, street by street", "w52": "Bed-Stuy, Hancock Street and Jefferson Avenue",
})
save("tools/guide.json", G)

# ---------------------------------------------------------------- programme de l'appli (rubrique « Dix jours »)
V = load("tools/visite.json")
p7 = next(d for d in V["programme"] if d["day"] == 7)
p7.update(title="Harlem et Sugar Hill (un dimanche)",
          morning="Un culte gospel à Mount Neboh (arriver tôt, tenue correcte, rester jusqu'à la fin), puis le brunch jazz du dimanche au Red Rooster.",
          afternoon="Les brownstones de Mount Morris Park, puis la ligne C jusqu'à Sugar Hill : Sylvan Terrace, le manoir Morris-Jumel et le jazz gratuit chez Marjorie Eliot à 15h30.",
          evening="Soul food chez Sylvia's (en taxi), et un cocktail à Harlem pour les courageux.",
          walks=["w21", "w25"], places=["r315", "r978", "r922", "r344", "r864", "r995"],
          tip="Tout du sud au nord, sans revenir en arrière. Réserver le Red Rooster et Sylvia's. Éviter Adam Clayton Powell Jr Blvd entre la 114e et la 121e rue et Lenox Ave au nord de la 126e : rester sur Frederick Douglass Blvd, et rentrer en taxi le soir.")
p10 = next(d for d in V["programme"] if d["day"] == 10)
p10["afternoon"] = ("Le téléphérique de Roosevelt Island, le Bronx (jardin botanique, Arthur Avenue), Morningside Heights (la cathédrale, Columbia, Riverside Church) "
                    "ou un match. Autres idées : la visite guidée de l'ONU, le porte-avions Intrepid ou le Bronx Zoo.")
for k, x in (("walks", "w61"), ("places", "r728"), ("places", "r740"), ("places", "r714")):
    if x not in p10[k]:
        p10[k].append(x)
V["brownstones"] = {"lede": G["brownstones"]["lede"]["fr"],
                    "groups": [{"t": g["t"]["fr"], "walks": g["walks"]} for g in G["brownstones"]["groups"]]}
save("tools/visite.json", V)

# ---------------------------------------------------------------- fiches et descriptions
X = load("tools/extra_places.json")
DS = load("tools/descriptions.json")
ids = [p["id"] for p in X["places"]]
for n in NEW:
    if n["id"] in ids:
        X["places"][ids.index(n["id"])] = n
    else:
        X["places"].append(n)
    DS["places"][n["id"]] = DESC[n["id"]]
save("tools/extra_places.json", X)
save("tools/descriptions.json", DS)

# ---------------------------------------------------------------- parade de Halloween : où se placer
EV = load("tools/events.json")
evs = EV if isinstance(EV, list) else EV["events"]
e = next(x for x in evs if x["id"] == "e042")
e["tip"] = ("Pour défiler : rendez-vous costumée vers 18h30 près de Canal St et 6th Ave. Pour regarder : arriver vers 18h sur la 6e Avenue entre Spring St et "
            "la 8e rue, la portion la plus animée ; les angles de rue (Spring St, Houston St) offrent la meilleure vue. Rester au même endroit : les groupes, "
            "dont les zombies de « Thriller », refont leur numéro tout le long du parcours. On ne peut pas traverser la 6e Avenue pendant le défilé : choisir son côté avant. "
            "Métro conseillé : C ou E à Spring St, ou A, B, C, D, E, F, M à W 4th St.")
save("tools/events.json", EV)
print("visite_routard_2026_12_19 : jour 7 refait, 10 jours complétés, r740 r995 r996, e042")
