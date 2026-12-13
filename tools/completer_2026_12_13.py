#!/usr/bin/env python3
"""Complète les infos manquantes (13 déc. 2026, sans Google Maps) et ajoute les plages
des escapades (r813-r821). Réécrit tools/extra_places.json ; relançable (idempotent).
Chaque complément est noté dans `verification` ; les champs à repasser dans Chrome
sont listés dans le champ interne `aVerifier`."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
DAY = "13 déc. 2026"

def V(src, check=None):
    t = f"Complété le {DAY} sans Google Maps ({src})"
    if check: t += f" ; à vérifier dans Chrome : {check}"
    return t

# ---------------------------------------------------------------- plages (nouvelles fiches)
TRIP_GCM = "≈ 20 min jusqu'à Grand Central (ligne 6)"
TRIP_PENN = "≈ 35 min jusqu'à Penn Station / Moynihan : ligne 6 jusqu'à 33 St, puis 15 min à pied vers l'ouest"
TRIP_PA = "≈ 35 min jusqu'à Port Authority : ligne 6 jusqu'à Grand Central, navette S vers Times Square, puis 5 min à pied"
BEACH = dict(category="Escapades d'un jour", zone="Hors de New York", gf="na", gfLabel="Sans objet",
             gfNote="Restaurants non vérifiés pour le sans gluten : repérer une adresse sur place avant de partir.",
             auditNote="", toConfirm=False)
NEW = [
 dict(id="r813", desc="Une plage océane de 10 km de sable blanc, bordée d'un boardwalk de 1929 et de deux bains publics en briques Art déco. On y va pour nager l'été (maîtres-nageurs de fin mai à début septembre), marcher sur le boardwalk et, certains soirs, écouter un concert en plein air. Accès sans voiture : train LIRR jusqu'à Freeport puis bus d'été n88X. Plage gratuite à pied.", name="Jones Beach (10 km de sable blanc et boardwalk Art déco, Long Island)",
  address="Jones Beach State Park, 1 Ocean Pkwy, Wantagh, NY 11793 ; bus depuis la gare LIRR de Freeport",
  price="$", priceFlags={"free": False, "min": 1, "max": 1},
  priceNote="LIRR jusqu'à Freeport, environ 10 à 14 $ l'aller selon l'heure ; bus n88X environ 3 $ l'aller ; plage gratuite à pied (seules les voitures paient)",
  booking="Sans réservation. Billets de train sur l'appli TrainTime ; le LIRR vend l'été une formule train + bus (« Jones Beach Deal »). Le bus n88X part du coin nord-est de la gare de Freeport et va jusqu'au West Bathhouse ; il ne prend pas OMNY.",
  hours="Plage ouverte toute l'année ; baignade surveillée de Memorial Day (fin mai) à Labor Day (début septembre) ; bus n88X seulement l'été",
  about="La grande plage océane des New-Yorkais : sable blanc, boardwalk de 1929 et concerts en plein air.",
  tags=["Escapade train", "Mer", "Plage"], seasons=["Été"],
  trip=TRIP_PENN + " ; puis 40 à 55 min en LIRR (ligne de Babylon) jusqu'à Freeport et 15 min de bus n88X (l'été). Compter 1 h 45 à 2 h porte à porte.",
  plan=["Le boardwalk de près de 4 km et ses deux bains publics de 1929 en briques (West et East Bathhouse)",
        "Les plages des Fields 6 et 4, plus calmes que le Central Mall le week-end",
        "Un concert à la Northwell at Jones Beach Theater l'été (billets à réserver)",
        "Le feu d'artifice du 4 Juillet et le Bethpage Air Show fin mai (énorme foule : partir très tôt)"],
  crowd="Le week-end de juillet-août, bus et trains sont pleins dès 10 h : partir avant 9 h ou venir en semaine. Le Central Mall est le plus bondé ; marcher vers l'est (Field 6) pour avoir de la place.",
  url="https://parks.ny.gov/parks/jonesbeach/",
  verification="Vérifié le 13 déc. 2026 : National Geographic (accès LIRR + n88X, durée), nicebus.com (bus n88X, tarif, OMNY), away.mta.info (formule LIRR) ; à vérifier dans Chrome : tarif LIRR 2027 et dates du bus",
  aVerifier=["priceNote", "hours"],
  sources=["https://www.nationalgeographic.com/travel/article/weekend-getaway-beaches-nyc-new-york-city", "https://nicebus.com/Passenger-Information/Jones-Beach", "https://away.mta.info/articles/car-free-beach-guide-long-island-edition"],
  _enrich=[None, "Escapade d'un jour", None, [[40.5960, -73.5090, "Jones Beach, Central Mall"], [40.6576, -73.5832, "Gare de Freeport (bus n88X)"]]]),
 dict(id="r814", desc="La plage la plus simple à rejoindre en train : la gare est à trois rues du sable. Un boardwalk de 3,5 km, des surfeurs vers Lincoln Boulevard, des bars de plage et des fruits de mer dans le West End. L'été, bracelet plage de 16 $ la journée pour les visiteurs ; hors saison, sable gratuit et presque désert.", name="Long Beach (la plage à 5 minutes à pied du train, Long Island)",
  address="Gare LIRR de Long Beach, Park Pl & Park Ave, Long Beach, NY 11561 ; plage et boardwalk à 3 rues au sud",
  price="$", priceFlags={"free": False, "min": 1, "max": 1},
  priceNote="Bracelet plage 16 $ la journée pour les non-résidents (vendu à l'entrée, y compris à la gare) ; LIRR environ 10 à 14 $ l'aller",
  booking="Sans réservation. L'été, le LIRR vend une formule train + bracelet plage (« Long Beach Deal ») sur l'appli TrainTime.",
  hours="Plage payante et surveillée : le week-end de fin mai à mi-juin, puis tous les jours de mi-juin à Labor Day (en 2026 : 10h-18h en semaine, 9h-18h le week-end). Hors saison, accès libre au sable et au boardwalk",
  about="Une vraie ville de plage au bout de la ligne : on descend du train et on est sur le sable.",
  tags=["Escapade train", "Mer", "Plage"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis 50 à 60 min en LIRR direct jusqu'au terminus de Long Beach (parfois changement à Jamaica). Aucun bus à prendre.",
  plan=["Le boardwalk de 3,5 km, à pied ou à vélo (location en ville)",
        "Regarder les surfeurs vers Lincoln Boulevard, ou prendre un cours (écoles sur la plage l'été)",
        "Le West End : petits bungalows des années 1920, bars de plage et fruits de mer",
        "Le samedi d'été, le marché d'artisans « Arts in the Plaza » près de la gare",
        "Hors saison : la plage est gratuite et presque vide, parfaite pour une marche d'automne"],
  crowd="Les samedis et dimanches de juillet-août, train bondé vers 10-11 h ; l'idéal est un jour de semaine ou après 15 h (bracelet toujours exigé jusqu'à 18 h). Septembre est la meilleure période : eau encore chaude, peu de monde.",
  url="https://www.longbeachny.gov/beachfaq",
  verification="Vérifié le 13 déc. 2026 : longbeachny.gov (tarif non-résidents 16 $, dates et horaires de la saison 2026), National Geographic (LIRR direct, moins d'une heure) ; à vérifier dans Chrome : tarifs 2027",
  aVerifier=["priceNote"],
  sources=["https://www.longbeachny.gov/beachfaq", "https://www.nationalgeographic.com/travel/article/weekend-getaway-beaches-nyc-new-york-city"],
  _enrich=[None, "Escapade d'un jour", None, [[40.5860, -73.6640, "Long Beach, boardwalk"], [40.5893, -73.6646, "Gare LIRR de Long Beach"]]]),
 dict(id="r815", desc="Une presqu'île sauvage du New Jersey, à 50 minutes de ferry depuis Manhattan : plages de sable, dunes, forêt de houx, le plus ancien phare des États-Unis en service (1764) et les maisons jaunes de Fort Hancock. Depuis North Beach, on voit la skyline de Manhattan. Ferry Seastreak l'été, 60 $ l'aller-retour en 2026. Gunnison Beach est naturiste : choisir North Beach ou les plages B à D.", name="Sandy Hook (plages, phare de 1764 et vue sur Manhattan, en ferry)",
  address="Ferry Seastreak depuis l'East 35th St (FDR Drive) ou le Battery Maritime Building ; débarcadère de Fort Hancock, Sandy Hook, NJ 07732",
  price="$$", priceFlags={"free": False, "min": 2, "max": 2},
  priceNote="Ferry Seastreak 60 $ l'aller-retour en 2026 (adulte) ; vélo 5 $ ; navette de plage sur place et plages gratuites pour les piétons",
  booking="Billets aller-retour sur seastreak.com, à prendre à l'avance pour les week-ends de juillet-août. Pas de service le 4 Juillet.",
  hours="Ferry de plage seulement l'été (environ fin mai à début septembre, surtout le week-end) ; le parc national est ouvert toute l'année",
  about="Une longue presqu'île sauvage du New Jersey, à 50 minutes de bateau, avec Manhattan à l'horizon.",
  tags=["Escapade train", "Mer", "Plage", "Nature"], seasons=["Été"],
  trip="≈ 30 min jusqu'au quai de l'East 35th St : ligne 6 jusqu'à 33 St, puis 10 min à pied vers l'East River ; puis environ 50 min de ferry Seastreak.",
  plan=["Le phare de Sandy Hook (1764), le plus ancien phare des États-Unis encore en service",
        "Les maisons d'officiers jaunes de Fort Hancock et les batteries militaires",
        "North Beach et sa plateforme d'observation face à la skyline de Manhattan",
        "La piste cyclable qui longe toute la presqu'île (emporter son vélo sur le ferry)",
        "À savoir : Gunnison Beach est une plage naturiste ; North Beach et les plages B à D sont classiques"],
  crowd="Le ferry du samedi matin est souvent complet en juillet-août : réserver une semaine avant. Sur place, il y a de la place dès qu'on s'éloigne du débarcadère.",
  url="https://seastreak.com/ferry-routes-and-schedules/between-new-york-city-sandy-hook-beach-nj/",
  verification="Vérifié le 13 déc. 2026 : seastreak.com (quais, prix 2026, pas de service le 4 Juillet), National Geographic (50 min, phare, Fort Hancock) ; à vérifier dans Chrome : calendrier 2027",
  aVerifier=["hours", "priceNote"],
  sources=["https://seastreak.com/ferry-routes-and-schedules/between-new-york-city-sandy-hook-beach-nj/", "https://www.nationalgeographic.com/travel/article/weekend-getaway-beaches-nyc-new-york-city"],
  _enrich=[None, "Escapade d'un jour", None, [[40.4617, -74.0022, "Phare de Sandy Hook"], [40.4710, -74.0060, "North Beach"]]]),
 dict(id="r816", desc="Une ville de plage rock et artiste : boardwalk, Convention Hall de 1930, la salle mythique du Stone Pony, un musée de flippers où l'on joue, et des fresques géantes. À 10 minutes à pied au sud, Ocean Grove aligne ses maisons victoriennes et ses tentes de toile de 1869. Train NJ Transit depuis Penn Station, environ 1 h 30 ; badge plage de 7 à 13 $ la journée l'été.", name="Asbury Park et Ocean Grove (boardwalk, rock et maisons victoriennes, New Jersey)",
  address="Gare NJ Transit d'Asbury Park, Main St & Cookman Ave, Asbury Park, NJ 07712 ; Convention Hall, 1300 Ocean Ave",
  price="$", priceFlags={"free": False, "min": 1, "max": 2},
  priceNote="Badge plage d'Asbury Park 7 $ en semaine, 10 $ le week-end ; bracelet d'Ocean Grove 13 $ la journée (tarifs 2026) ; train NJ Transit environ 18 à 20 $ l'aller",
  booking="Sans réservation pour la plage (badge acheté à l'entrée). Billets de train sur l'appli NJ Transit. Pour un concert au Stone Pony, réserver sur stoneponyonline.com.",
  hours="Badges exigés de fin mai à Labor Day ; boardwalk, cafés et bars ouverts toute l'année (plus calmes l'hiver)",
  about="Une ville de plage rock et artiste, et juste à côté un village victorien aux maisons en dentelle.",
  tags=["Escapade train", "Mer", "Plage", "Musique"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis 1 h 30 à 1 h 50 en NJ Transit (ligne North Jersey Coast, parfois changement à Long Branch) ; la plage est à 15 min à pied de la gare.",
  plan=["Le boardwalk, le Convention Hall de 1930 et le Paramount Theatre",
        "The Stone Pony, la salle où ont joué Bruce Springsteen et Bon Jovi",
        "Silverball, musée-salle de jeux de flippers en libre accès à l'heure",
        "Les fresques géantes du Wooden Walls Project autour du Carousel",
        "À 10 min à pied au sud, Ocean Grove : maisons victoriennes, tentes de toile de 1869 et le Great Auditorium et son orgue"],
  crowd="Le samedi d'été, train plein en fin de matinée et plage dense près du Convention Hall : marcher vers le sud (Ocean Grove) pour plus de calme. En septembre et octobre, festivals et terrasses sans la foule.",
  url="https://www.cityofasburypark.com",
  verification="Vérifié le 13 déc. 2026 : National Geographic (NJ Transit, 1 h 30, lieux), Inquirer et The Local Girl (badges 2026 d'Asbury Park et d'Ocean Grove) ; à vérifier dans Chrome : prix du train et site de la ville",
  aVerifier=["priceNote", "url"],
  sources=["https://www.nationalgeographic.com/travel/article/weekend-getaway-beaches-nyc-new-york-city", "https://www.inquirer.com/news/new-jersey/jersey-shore-beach-badges-prices-2026-wildwood-sea-isle-20260403.html", "https://thelocalgirl.com/news/beach-badge-prices-2026-jersey-shore/"],
  _enrich=[None, "Escapade d'un jour", None, [[40.2251, -73.9985, "Convention Hall, Asbury Park"], [40.2160, -74.0145, "Gare d'Asbury Park"], [40.2118, -74.0068, "Ocean Grove, Great Auditorium"]]]),
 dict(id="r817", desc='Toute la ville est classée : des centaines de maisons victoriennes colorées, une rue piétonne, un phare à monter (199 marches) et des plages calmes. Au Sunset Beach, on cherche les « Cape May diamonds » (galets de quartz) et on regarde le soleil se coucher sur la baie. Bus depuis Port Authority (4 h 30 à 5 h) : prévoir 2 ou 3 jours, de préférence en juin ou en septembre.', name="Cape May (ville victorienne, phare et couchers de soleil sur la baie)",
  address="Arrêt de bus du Welcome Center, 609 Lafayette St, Cape May, NJ 08204 ; phare de Cape May Point, 215 Lighthouse Ave",
  price="$$", priceFlags={"free": False, "min": 2, "max": 3},
  priceNote="Bus depuis Port Authority environ 30 à 80 $ l'aller selon la formule ; badge plage 10 $ la journée ou 20 $ pour 3 jours (2026) ; montée au phare payante",
  booking="Bus NJ Transit (via Atlantic City) à réserver sur l'appli NJ Transit ou au guichet de Port Authority. Hébergement : réserver des semaines avant pour un week-end d'été ; les B&B victoriens imposent souvent 2 nuits minimum.",
  hours="Ville ouverte toute l'année ; badges plage de fin mai à fin septembre ; phare ouvert presque tous les jours en saison",
  about="La pointe sud du New Jersey : des centaines de maisons victoriennes colorées, un phare et des plages au calme.",
  tags=["Escapade train", "Mer", "Plage", "Nature"], seasons=["Été", "Printemps", "Automne"],
  trip=TRIP_PA + " ; puis 4 h 30 à 5 h de bus NJ Transit (ligne 319, avec parfois un changement à Atlantic City). Prévoir 2 ou 3 jours.",
  plan=["Une balade dans le quartier historique, classé : maisons « gingerbread » et Emlen Physick Estate (visite guidée)",
        "Monter les 199 marches du phare de Cape May Point",
        "Sunset Beach : chercher les « Cape May diamonds » (galets de quartz) et assister au coucher du soleil et à la cérémonie du drapeau",
        "Observer les oiseaux migrateurs au Cape May Point State Park (au printemps et à l'automne)",
        "Le Washington Street Mall, rue piétonne de boutiques et glaciers"],
  crowd="En juillet-août, les prix des chambres doublent et la ville est pleine : juin et septembre sont les meilleurs mois. Le Sunset Beach est très fréquenté au coucher du soleil, arriver 30 min avant.",
  url="https://www.capemaymac.org",
  verification="Vérifié le 13 déc. 2026 : rome2rio (bus 319 et 552 depuis Port Authority, 5 h, 26 à 84 $), Inquirer (badges 2026) ; à vérifier dans Chrome : ligne de bus directe, horaires du phare, site officiel",
  aVerifier=["trip", "priceNote", "hours", "url"],
  sources=["https://www.rome2rio.com/s/Manhattan/Cape-May", "https://www.inquirer.com/news/new-jersey/jersey-shore-beach-badges-prices-2026-wildwood-sea-isle-20260403.html"],
  _enrich=[None, "Escapade de trois jours", None, [[38.9351, -74.9244, "Cape May, Welcome Center (bus)"], [38.9332, -74.9600, "Phare de Cape May Point"]]]),
 dict(id="r818", desc="La plage des Hamptons qu'on rejoint en train : sable fin, dunes et eau claire, souvent classée parmi les plus belles des États-Unis. Autour, le village de Southampton (boutiques, glaciers) et le Parrish Art Museum. Train LIRR jusqu'à Southampton puis 8 minutes de taxi. Plage payante pour les visiteurs l'été, hébergement cher : un week-end de septembre est le meilleur compromis.", name="Southampton et Coopers Beach (la plage des Hamptons, en train)",
  address="Gare LIRR de Southampton, 37 Railroad Plaza, Southampton, NY 11968 ; Coopers Beach, 268 Meadow Ln",
  price="$$$", priceFlags={"free": False, "min": 2, "max": 3},
  priceNote="LIRR environ 20 à 30 $ l'aller (Hampton Jitney en car, plus cher) ; plage payante pour les non-résidents l'été (le tarif de 50 $ concerne le parking) ; hébergement cher",
  booking="Billets LIRR sur TrainTime ; l'été, le Cannonball express (vendredi, retour dimanche) se réserve à l'avance. Taxi ou VTC de la gare à la plage (8 min).",
  hours="Plage surveillée de fin mai à Labor Day ; village et musée toute l'année",
  about="Une plage de sable fin souvent classée parmi les plus belles des États-Unis, au bout d'un trajet en train.",
  tags=["Escapade train", "Mer", "Plage"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis 2 h 15 à 2 h 45 en LIRR (ligne de Montauk) jusqu'à Southampton, et 8 min de taxi jusqu'à la plage.",
  plan=["Coopers Beach : dunes, eau claire, buvette et transats à louer",
        "Job's Lane et Main Street : boutiques, glaciers et la Rogers Memorial Library",
        "Le Parrish Art Museum à Water Mill (10 min en taxi), musée d'art américain dans un grand hangar en bois",
        "Les fermes et stands de produits frais de la route 27 en saison"],
  crowd="Le samedi de juillet-août, train complet et plage pleine à midi : venir en semaine ou en septembre. Le Cannonball du vendredi soir est le plus demandé.",
  url="https://www.southamptonvillage.org",
  verification="Vérifié le 13 déc. 2026 : away.mta.info (LIRR jusqu'à Southampton puis 8 min en VTC, plage payante pour les non-résidents), Social Life Magazine (forfait de 50 $) ; à vérifier dans Chrome : tarif piéton de Coopers Beach, prix du LIRR",
  aVerifier=["priceNote", "url"],
  sources=["https://away.mta.info/articles/car-free-beach-guide-long-island-edition", "https://sociallifemagazine.com/luxury-lifestyle/southampton-beaches-coopers-beach/"],
  _enrich=[None, "Escapade de deux jours", None, [[40.8642, -72.3935, "Coopers Beach"], [40.8946, -72.3900, "Gare de Southampton"]]]),
 dict(id="r819", desc="Une petite île de Rhode Island, sans chaînes ni immeubles : falaises d'argile de Mohegan Bluffs, deux phares, landes et 27 km de plages qu'on parcourt à vélo. Amtrak jusqu'à Kingston, taxi jusqu'au port de Point Judith, puis 30 à 55 minutes de ferry. À faire en 2 ou 3 jours, idéalement en juin ou en septembre.", name="Block Island (falaises, phares et plages à vélo, Rhode Island)",
  address="Ferry depuis Point Judith, Galilee State Pier, Narragansett, RI 02882 ; arrivée à Old Harbor, Block Island, RI 02807",
  price="$$$", priceFlags={"free": False, "min": 2, "max": 3},
  priceNote="Amtrak jusqu'à Kingston (RI), prix variable selon la date ; taxi jusqu'au ferry environ 20 min ; ferry traditionnel ou rapide (aller-retour à vérifier) ; vélo à louer sur l'île",
  booking="Amtrak à réserver tôt ; ferry sur blockislandferry.com (le rapide l'été est souvent complet) ; hébergement à réserver longtemps avant pour juillet-août.",
  hours="Ferry traditionnel toute l'année (55 min), ferry rapide l'été (30 min) ; l'île vit surtout de juin à septembre",
  about="Une petite île sans gratte-ciel ni chaînes : falaises d'argile, deux phares et 27 km de plages.",
  tags=["Escapade train", "Mer", "Plage", "Nature"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis environ 3 h en Amtrak jusqu'à Kingston (RI), 20 min de taxi jusqu'à Point Judith, et 30 à 55 min de ferry. Prévoir 2 ou 3 jours.",
  plan=["Mohegan Bluffs : les 141 marches qui descendent des falaises à la plage",
        "Le phare de Southeast Light, en briques rouges, au bord des falaises",
        "Crescent Beach (Fred Benson Town Beach), la plage familiale à pied depuis le port",
        "Le tour de l'île à vélo jusqu'au phare de North Light et Sandy Point",
        "Les sentiers de Clay Head et du Greenway, entre landes et murets de pierre"],
  crowd="Le samedi matin de juillet-août, ferry et port d'Old Harbor sont pleins : arriver un jeudi ou venir en juin ou en septembre, quand l'île est calme et l'eau encore douce.",
  url="https://www.blockislandferry.com",
  verification="Vérifié le 13 déc. 2026 : blockislandferry.com (durées des ferries, saison du rapide, 20 min de Kingston), rome2rio (Amtrak jusqu'à Kingston) ; à vérifier dans Chrome : tarifs du ferry 2027",
  aVerifier=["priceNote"],
  sources=["https://www.blockislandferry.com/faqs/", "https://www.rome2rio.com/s/Manhattan/Point-Judith"],
  _enrich=[None, "Escapade de trois jours", None, [[41.1722, -71.5560, "Old Harbor (arrivée du ferry)"], [41.1530, -71.5520, "Mohegan Bluffs"]]]),
 dict(id="r820", desc="Un petit port chic de Nouvelle-Angleterre avec un carrousel de chevaux suspendus parmi les plus anciens des États-Unis, un phare de 1856 et la pointe sauvage de Napatree Point. Juste à côté, Misquamicut State Beach, longue plage populaire avec son vieux parc d'attractions. Amtrak jusqu'à Westerly (environ 3 h), puis 10 minutes de taxi.", name="Watch Hill et Misquamicut (plages et carrousel ancien, Rhode Island)",
  address="Gare Amtrak de Westerly, 14 Railroad Ave, Westerly, RI 02891 ; Watch Hill, Bay St ; Misquamicut State Beach, 257 Atlantic Ave",
  price="$$", priceFlags={"free": False, "min": 2, "max": 3},
  priceNote="Amtrak jusqu'à Westerly, prix variable (moins cher en réservant tôt) ; plages d'État gratuites pour les piétons (seul le parking est payant) ; tour de carrousel quelques dollars",
  booking="Amtrak (Northeast Regional) à réserver tôt ; taxi ou VTC de la gare à Watch Hill (10 min). Hébergement à réserver à l'avance l'été.",
  hours="Plages surveillées de fin mai à Labor Day ; le carrousel et les boutiques de Watch Hill tournent surtout l'été",
  about="Un petit port chic de Nouvelle-Angleterre, une pointe sauvage et une longue plage populaire, à 3 h de train.",
  tags=["Escapade train", "Mer", "Plage", "Nature"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis environ 2 h 45 à 3 h en Amtrak jusqu'à Westerly, et 10 min de taxi jusqu'à Watch Hill ou Misquamicut.",
  plan=["Le Flying Horse Carousel de Watch Hill, l'un des plus anciens des États-Unis (chevaux suspendus)",
        "La pointe de Napatree Point : réserve naturelle et plage sauvage à pied",
        "Le phare de Watch Hill (1856) et son petit musée gratuit",
        "Misquamicut State Beach et Atlantic Beach Park (manège et salle de jeux de 1921)",
        "Un dîner face à l'eau, puis le Westerly Museum of American Impressionism"],
  crowd="En juillet-août, Watch Hill est bondé le week-end en fin de matinée ; Napatree Point reste calme tôt le matin. Juin et septembre sont parfaits.",
  url="https://www.watchhillri.org",
  verification="Vérifié le 13 déc. 2026 : Inquirer (Atlantic Beach Park, phare et musée gratuit, musée de l'impressionnisme, juil. 2026), Wikivoyage (Misquamicut) ; à vérifier dans Chrome : site officiel, prix et horaires du carrousel",
  aVerifier=["url", "priceNote", "hours"],
  sources=["https://www.inquirer.com/life/field-trip-westerly-ri-watch-hill-ocean-house-weekapaug-inn-beaches-lighthouse-20260718.html", "https://en.wikivoyage.org/wiki/Misquamicut"],
  _enrich=[None, "Escapade de deux jours", None, [[41.3105, -71.8586, "Watch Hill"], [41.3220, -71.8030, "Misquamicut State Beach"], [41.3814, -71.8306, "Gare de Westerly"]]]),
 dict(id="r821", desc="La pointe ouest de Fire Island : une plage océane immense et surveillée l'été, des dunes et une promenade en planches jusqu'au phare noir et blanc, qu'on peut monter pour la vue. Train LIRR jusqu'à Babylon puis bus d'été. La plage à l'est du phare est naturiste : rester côté Fields 2 à 5.", name="Robert Moses et le phare de Fire Island (plage océane, sans voiture)",
  address="Robert Moses State Park, Field 5, Babylon, NY 11702 ; phare de Fire Island, 4640 Captree Island",
  price="$", priceFlags={"free": False, "min": 1, "max": 1},
  priceNote="LIRR jusqu'à Babylon environ 10 à 14 $ l'aller ; bus Suffolk County Transit l'été quelques dollars ; plage gratuite à pied ; montée au phare payante",
  booking="Sans réservation. L'été, le LIRR vend une formule train + bus (« Robert Moses Deal ») sur TrainTime.",
  hours="Plage ouverte toute l'année ; baignade surveillée et bus de Babylon seulement l'été ; phare ouvert surtout d'avril à décembre",
  about="La pointe ouest de Fire Island : plage immense, dunes et phare noir et blanc, sans voiture.",
  tags=["Escapade train", "Mer", "Plage", "Nature"], seasons=["Été", "Automne"],
  trip=TRIP_PENN + " ; puis environ 1 h en LIRR (ligne de Babylon) et 30 min de bus l'été jusqu'à Robert Moses.",
  plan=["Les plages des Fields 2 à 5, larges et surveillées",
        "La promenade en planches depuis le Field 5 jusqu'au phare de Fire Island (environ 1 km)",
        "Monter au sommet du phare pour la vue sur l'océan et la Great South Bay",
        "À savoir : la plage à l'est du phare est naturiste ; rester côté Fields 2 à 5"],
  crowd="Le week-end d'été, Field 5 est le plus chargé ; le Field 2 est plus calme. Partir tôt : le dernier bus du retour part en fin d'après-midi.",
  url="https://parks.ny.gov/parks/robertmoses/",
  verification="Vérifié le 13 déc. 2026 : away.mta.info (LIRR jusqu'à Babylon puis bus Suffolk County Transit, formule « Robert Moses Deal ») ; à vérifier dans Chrome : numéro de la ligne de bus, horaires du phare",
  aVerifier=["priceNote", "hours", "trip"],
  sources=["https://away.mta.info/articles/car-free-beach-guide-long-island-edition"],
  _enrich=[None, "Escapade d'un jour", None, [[40.6262, -73.2470, "Robert Moses, Field 5"], [40.6326, -73.2188, "Phare de Fire Island"]]]),
]

# ---------------------------------------------------------------- compléments des fiches existantes
GM = "vérification Google Maps du 10 déc. 2026 déjà faite"
P = {}
def patch(ids, **kw):
    for i in ids if isinstance(ids, (list, tuple)) else [ids]:
        P.setdefault(i, {}).update(kw)

# Fiches déjà vérifiées (Google Maps ou site officiel, 10-13 déc.) : le drapeau « à reconfirmer »
# venait seulement des mots « variable », « à vérifier » du classeur d'origine.
for i in ["r043", "r044", "r045", "r047", "r048", "r049", "r050", "r051", "r065", "r066", "r069", "r070",
          "r071", "r073", "r075", "r076", "r077", "r079", "r081", "r082", "r084", "r086", "r088", "r089",
          "r090", "r091", "r092", "r094", "r097", "r099", "r100", "r101", "r102", "r103", "r505", "r509",
          "r517", "r518", "r524", "r531", "r004", "r037", "r038", "r083", "r098", "r080", "r078", "r515"]:
    patch(i, toConfirm=False)
# Fiches « Vérifié web déc. 2026 » sans date précise : on garde la levée du drapeau, mais à repasser.
for i in ["r054", "r062", "r063", "r064", "r068", "r072"]:
    patch(i, toConfirm=False, aVerifier=["hours"])

# --- Musées : prix et liens des bons plans, foule
patch("r472", priceNote="🆓 Gratuit le vendredi 17h-22h et le 2e dimanche du mois (billet gratuit à réserver) ; sinon environ 30 $", url="https://whitney.org/visit",
      crowd="Les billets gratuits du vendredi partent vite : réserver dès leur mise en ligne. Sur place, le monde arrive vers 18h30 ; les terrasses du haut sont plus calmes vers 21h.")
patch("r473", priceNote="🆓 Gratuit le vendredi 17h30-20h30 pour les résidents de l'État de New York (billet à réserver) ; sinon environ 30 $", url="https://www.moma.org/visit",
      crowd="Le vendredi soir, file au 5e étage (Van Gogh, Monet) : commencer par le haut dès l'ouverture puis redescendre.")
patch("r474", priceNote="🆓 Prix libre pour l'entrée générale avec une pièce d'identité de l'État de New York ; expositions spéciales payantes", url="https://www.amnh.org/plan-your-visit",
      crowd="Vacances scolaires et week-end : familles et groupes dès 10h. Venir en semaine après 15h, ou entrer par la 81st St (station du métro B/C) pour éviter la file de Central Park West.")
patch("r475", priceNote="🆓 Gratuit le premier vendredi du mois en nocturne (sauf janvier et septembre) ; prix libre le mercredi 13h30-17h30 ; sinon environ 30 $", url="https://www.frick.org/visit",
      crowd="Les billets gratuits du premier vendredi partent en quelques minutes : les guetter en ligne. Le mercredi à prix libre est plus facile.")
patch("r476", priceNote="🆓 Gratuit le vendredi 17h-19h (billet à réserver) ; sinon environ 25 $", url="https://www.themorgan.org/visit",
      crowd="Le créneau gratuit du vendredi se remplit : réserver quelques jours avant. La grande bibliothèque de Pierpont Morgan est plus calme en fin de créneau.")
patch("r489", priceNote="🆓 Entrée libre ; un verre de vin est souvent offert aux vernissages", url="https://www.nyartbeat.com",
      crowd="Le jeudi entre 18h30 et 19h30, les galeries des 20th à 26th St sont pleines : commencer par celles du nord (26th St) à 18h.")
patch("r923", priceNote="🆓 Entrée libre pour les expositions ; conférences et projections parfois payantes")
patch("r046", crowd="Le mercredi gratuit (jusqu'à 21h) attire du monde en fin d'après-midi ; en semaine le matin, le musée est presque vide.")
patch("r053", crowd="Rarement plein ; les vernissages le soir sont animés. Le week-end après-midi, SoHo est bondé dans la rue mais pas dans la galerie.")
patch("r580", crowd="Le samedi soir, file à l'entrée : venir en semaine en début d'après-midi.")
patch("r581", crowd="Les First Saturdays (gratuits) sont très fréquentés le soir : s'inscrire et arriver à l'ouverture. En semaine, « The Dinner Party » se visite au calme.")
patch("r920", crowd="Le dimanche gratuit et le vendredi soir sont les moments les plus fréquentés ; en semaine à 11h, on a les salles pour soi.")
patch("r052", crowd="Les réservations Culture Pass des grands musées (Guggenheim, MoMA) partent vite : réserver dès la mise en ligne, le matin.")

# --- Parcs et balades
CP = "https://www.centralparknyc.org"
for i, u in {"r301": CP, "r302": "https://daviscenter.centralparknyc.org", "r303": CP + "/locations/jacqueline-kennedy-onassis-reservoir",
             "r304": CP + "/locations/belvedere-castle", "r305": CP + "/locations/the-ramble", "r306": CP + "/locations/bethesda-terrace",
             "r307": CP + "/locations/sheep-meadow", "r308": CP + "/locations/hallett-nature-sanctuary"}.items():
    patch(i, url=u)
patch(["r301", "r303", "r304", "r306", "r307", "r308", "r309", "r311", "r312", "r314", "r498", "r713"], priceNote="🆓 100 % gratuit")
patch("r302", priceNote="Parc gratuit ; patinoire du Davis Center payante l'hiver (location de patins 10 $), piscine gratuite l'été")
patch("r305", priceNote="Parc gratuit ; barques 25 $ l'heure du lundi au jeudi, 30 $ du vendredi au dimanche")
patch("r310", priceNote="Parc gratuit ; The Met Cloisters à prix libre pour les résidents de l'État de New York, sinon environ 30 $", url="https://www.metmuseum.org/plan-your-visit/met-cloisters")
patch("r309", url="https://www.carlschurzparknyc.org")
patch("r311", url="https://www.brooklynbridgepark.org")
patch("r312", url="https://www.prospectpark.org")
patch("r313", priceNote="Adultes 10 $, étudiants et seniors 6 $ ; 🆓 gratuit le jeudi toute la journée", url="https://www.wavehill.org/visit",
      hours="Mar-dim 10h-16h30, fermé le lundi ; horaires prolongés certains jeudis et samedis de décembre",
      verification="Vérifié le 13 déc. 2026 sur wavehill.org : tarifs, jeudi gratuit, horaires")
patch("r314", url="https://www.dominopark.com")
patch("r338", priceNote="🆓 Gratuit (kayak, pagaie et gilet fournis)", url="https://www.downtownboathouse.org",
      crowd="Le samedi et le dimanche de juillet, file d'attente d'une heure vers midi : venir à l'ouverture ou un soir de semaine.")
patch("r497", priceNote="🆓 Patinoire gratuite avec ses patins ; location de patins environ 19 à 65 $ selon le créneau", url="https://bryantpark.org",
      crowd="En soirée et le week-end de décembre, les créneaux partent dès leur mise en ligne : réserver une semaine avant, ou patiner tôt le matin en semaine.")
patch("r498", crowd="À midi en semaine, les employés du quartier prennent toutes les tables : venir avant 11h30 ou après 14h.")
patch("r713", url="https://www.nycgovparks.org/parks/washington-square-park")
patch("r021", crowd="Le samedi de printemps, séances photo de mariages et de quinceañeras : venir en semaine ou tôt le matin pour le calme.")
patch("r301", crowd="Le parc est immense : le monde se concentre au sud de la 72nd St. Au nord de la 86th St, même un dimanche, on trouve le calme.")
patch("r303", crowd="Le tour du Réservoir est chargé de coureurs de 7h à 9h et de 17h à 19h en semaine.")
patch("r304", crowd="Belvedere Castle a une petite file l'après-midi le week-end ; le Shakespeare Garden reste calme.")
patch("r305", crowd="Les barques font la queue le week-end après-midi : venir en semaine ou vers 10h.")
patch("r306", crowd="Bethesda Terrace est très touristique de 11h à 18h ; tôt le matin, on a la fontaine pour soi.")
patch("r307", crowd="Sheep Meadow est pleine les après-midi ensoleillés du week-end ; Strawberry Fields est bondé autour du 8 décembre (anniversaire de la mort de Lennon).")
patch("r308", crowd="Le sud du parc est le plus touristique ; Wollman Rink est plein le week-end en décembre. Hallett reste calme (accès limité).")
patch("r309", crowd="Calme en semaine ; le week-end, beaucoup de familles près des aires de jeux, mais la promenade reste agréable.")
patch("r310", crowd="Les Cloisters sont plus calmes en semaine le matin ; le Heather Garden est superbe et peu fréquenté hors week-end.")
patch("r311", crowd="Le week-end d'été, les pelouses du Pier 1 sont prises dès midi ; les piers 5-6 sont plus tranquilles.")
patch("r312", crowd="Le Long Meadow est grand : même un samedi d'été on trouve de la place, en s'éloignant de l'entrée de Grand Army Plaza.")
patch("r313", crowd="Le jeudi gratuit attire du monde l'après-midi ; le matin en semaine, les jardins sont presque vides.")
patch("r314", crowd="Le soir d'été et le week-end, la promenade est très animée ; en semaine le matin, c'est calme.")
patch(["r071", "r078", "r098"], booking="Sans réservation.")
patch("r076", booking="Sans réservation : on passe le tourniquet avec OMNY ou une MetroCard, comme dans le métro.")
patch("r080", booking="Sans réservation : billets Metro-North sur l'appli TrainTime (moins cher hors heures de pointe).")
patch("r074", crowd="Les promenades du week-end se réservent quelques jours avant ; en semaine, plus de créneaux.")
patch("r587", crowd="Groupes limités : réserver une semaine avant pour le week-end.")

# --- Escapades existantes : foule
patch("r416", crowd="Le samedi d'automne (feuillages), trains et musée sont pleins : venir le vendredi ou le lundi, ou dès l'ouverture.")
patch("r417", crowd="Week-ends de mai et d'octobre très fréquentés : billets horodatés complets, réserver une à deux semaines avant.")
patch("r418", crowd="En octobre, Sleepy Hollow est pris d'assaut pour Halloween (billets des événements complets des semaines avant) ; le reste de l'année, c'est calme.")
patch("r801", crowd="La Liberty Bell a une file en milieu de journée : y aller à l'ouverture (9h). Le Barnes se réserve à l'avance le week-end.")
patch("r802", crowd="Pendant les cerisiers (fin mars-début avril), la ville est pleine et les trains chers : réserver tôt. Les musées du Smithsonian sont plus calmes en semaine le matin.")
patch("r803", crowd="Le Freedom Trail est encombré l'été vers midi ; le musée Gardner se réserve pour le week-end. Octobre (feuillages) est la saison la plus demandée.")
patch("r804", crowd="Warren Street est animée le samedi ; la maison d'Olana se visite en petits groupes, à réserver pour le week-end.")
patch("r805", crowd="Les parkings de Minnewaska et Mohonk ferment quand ils sont pleins, mais à pied ou en bus on entre quand même. Le samedi d'octobre est le plus chargé.")
patch("r806", crowd="Calme en semaine ; le week-end d'automne, le pont est plein en milieu de journée. Le coucher de soleil vaut le détour.")
patch("r807", crowd="Le samedi de juillet-août, le village et les vignobles sont pleins ; septembre (vendanges) est plus agréable.")
patch("r808", crowd="Juillet-août : Montauk est très fréquenté et les hébergements chers ; juin et septembre sont plus calmes, l'eau reste bonne en septembre.")
patch("r809", crowd="Pendant les week-ends de remise des diplômes (fin mai) et de rentrée (septembre), le campus est très fréquenté ; sinon calme.")
patch("r810", crowd="Les pizzerias (Frank Pepe, Sally's) ont des files le soir et le week-end : y aller vers 16h.")
patch("r811", crowd="Les manoirs de Newport sont pleins en juillet-août ; décembre (décorations de Noël) et septembre sont plus calmes. Les soirs de WaterFire à Providence, la ville est bondée.")
patch("r812", crowd="Le week-end d'octobre (feuillages), bus complets : réserver. Le reste de l'année, village calme.")

# --- Spectacles
patch("r320", priceNote="Environ 15 à 30 $ la place, plus un minimum de 2 consommations par personne", url="https://www.comedycellar.com",
      aVerifier=["priceNote"])
patch("r321", priceNote="Environ 10 à 25 $ selon la soirée", url="https://caveat.nyc", aVerifier=["priceNote"])
patch("r322", priceNote="Environ 15 à 40 $ la place, plus un minimum de consommation", url="https://www.thestandnyc.com", aVerifier=["priceNote"])
patch("r323", url="https://www.brooklyncomedy.com")
patch("r324", priceNote="Souvent 5 à 20 $ la soirée", url="https://www.qedastoria.com", aVerifier=["priceNote"])
patch("r325", priceNote="Environ 20 $ la soirée (billets en ligne)", url="https://themoth.org/events")
patch("r326", priceNote="Environ 10 à 20 $ selon la soirée", url="https://www.nuyorican.org", aVerifier=["priceNote"])
patch("r327", priceNote="25 $ la place « Rush » (frais compris)", url="https://www.metopera.org/tickets/rush-tickets/", aVerifier=["url"])
patch("r479", priceNote="Hot Seats : 10 $ ; 54 Below : places au bar et soirées à petit prix, plus un minimum de consommation", url="https://jazz.org", aVerifier=["url"])
patch("r481", priceNote="🆓 Beaucoup de représentations gratuites ; certaines à prix libre ou à petit prix", url="https://www.juilliard.edu/calendar", aVerifier=["url"])
patch("r503", priceNote="En général 25 à 120 $ selon le spectacle ; places à petit prix pour certains âges et en dernière minute", aVerifier=["priceNote"])
patch("r504", priceNote="En général 40 à 100 $ ; quelques places à petit prix par spectacle", aVerifier=["priceNote"])
patch("r505", priceNote="En général 40 à 150 $ selon la production ; quelques places à prix réduit", aVerifier=["priceNote"])
patch("r506", priceNote="En général 30 à 120 $ ; rush numérique à petit prix le jour même sur certains spectacles ; Joe's Pub environ 20 à 40 $", aVerifier=["priceNote"])
patch("r507", priceNote="En général 30 à 100 $ ; places « CheapTix » à petit prix certains soirs", aVerifier=["priceNote"])
patch("r508", priceNote="Souvent 20 à 40 $")
patch("r510", priceNote="En général 50 à 200 $ ; LincTix (jeunes adultes) 35 à 40,50 $", aVerifier=["priceNote"])
patch("r511", priceNote="En général 40 à 90 $", aVerifier=["priceNote"])
patch("r513", priceNote="Environ 49 à 119 $ (21+, pièce d'identité demandée)")
patch("r514", priceNote="🆓 Gratuit")
patch("r515", priceNote="Soirées souvent gratuites ou à petit prix (conférences, lectures)", aVerifier=["priceNote"])
patch("r516", priceNote="En général 20 à 40 $ ; réductions pour les membres", aVerifier=["priceNote"])
patch("r517", priceNote="Souvent 15 à 30 $, certaines rencontres gratuites", aVerifier=["priceNote"])
patch("r519", priceNote="🆓 Gratuit")
MUS = {"r741": "https://chicagothemusical.com", "r742": "https://www.lionking.com", "r743": "https://wickedthemusical.com",
       "r744": "https://hamiltonmusical.com", "r745": "https://www.aladdinthemusical.com", "r746": "https://bookofmormonbroadway.com",
       "r747": "https://broadwaydirect.com/show/mj/", "r748": "https://www.hadestown.com", "r749": "https://broadwaydirect.com/show/six/",
       "r750": "https://www.harrypottertheplay.com/us/", "r751": "https://broadwaydirect.com/show/the-great-gatsby/",
       "r752": "https://www.maybehappyending.com", "r753": "https://broadwaydirect.com/show/and-juliet/",
       "r754": "https://broadwaydirect.com/show/the-outsiders/"}
for i, u in MUS.items():
    patch(i, url=u, aVerifier=["url"])

# --- Bien-être
patch("r335", priceNote="Entrée à la journée environ 60 $ ; massages et gommages en plus (petit budget selon Time Out)", url="https://www.russianturkishbaths.com",
      crowd="Le samedi et le dimanche après-midi, les salles sont pleines : venir en semaine à l'ouverture (12h). Se renseigner sur les créneaux réservés aux femmes.", aVerifier=["priceNote"])
patch("r099", crowd="Le week-end après 14h, bassins pleins et attente : réserver le matin ou en semaine.")
patch("r044", crowd="Le week-end, l'île et le spa sont très demandés : réserver le créneau et le ferry ; en semaine c'est bien plus calme.")
patch("r097", crowd="Le samedi de canicule, file avant l'ouverture (11h) : y aller en semaine ou après la pause de 15h-16h.")

# --- Travailler dehors
patch("r107", priceNote="🆓 Gratuit (wifi et prises)")
patch("r333", priceNote="🆓 Gratuit (wifi, prises, terrasse sur le toit)", url="https://www.nypl.org/locations/snfl",
      crowd="Les grandes tables du haut sont prises dès 10h30 en semaine ; arriver à l'ouverture.")
patch("r108", priceNote="Petit budget : café et pâtisserie autour de 5 à 12 $", aVerifier=["priceNote"])
for i in ["r328", "r329", "r330", "r331", "r334"]:
    patch(i, priceNote="Petit budget : boisson et pâtisserie autour de 5 à 12 $ ; consommer régulièrement si l'on reste longtemps", aVerifier=["priceNote"])
patch("r332", priceNote="Café le jour (5 à 12 $), cocktails le soir ; places de travail réservables sur Resy", aVerifier=["priceNote"])
patch("r330", url="https://787coffee.com", aVerifier=["priceNote", "url"])
patch("r331", url="https://www.varietycoffeeroasters.com", aVerifier=["priceNote", "url"])

# --- Rencontres et cours
patch("r524", priceNote="Don suggéré de 5 $")
patch("r940", priceNote="🆓 Gratuit, sans inscription", url="https://www.strava.com/clubs/HarlemRun",
      verification="Vérifié le 13 déc. 2026 : runningcrews.com (lundi 19h, départ à l'heure, gratuit), club Strava")
patch("r934", url="https://www.meetup.com/gotham-rock-choir/")
patch("r931", url="https://www.momoyoga.com/capoeiraguatambu-les/")
patch("r932", url="https://www.dance.nyc/for-audiences/community-calendar/", aVerifier=["hours"])
patch("r946", url="https://luma.com/dmf63e70", aVerifier=["url"])
patch("r945", url="https://www.eventbrite.com", aVerifier=["url"])

# --- Shopping
patch("r336", priceNote="🆓 Entrée libre ; vintage, artisanat et antiquités de quelques dollars à plusieurs centaines", url="https://grandbazaarnyc.org",
      crowd="Le dimanche vers 13h, les allées intérieures sont bondées : venir à l'ouverture (10h).", aVerifier=["url"])
patch("r339", priceNote="Accessoires dès quelques dollars ; costumes de 40 à plus de 100 $ ; location à partir d'environ 100 $ avec caution", url="https://www.abracadabrasuperstore.com",
      crowd="En octobre, file sur le trottoir le week-end avant Halloween : venir début octobre en semaine.", aVerifier=["priceNote", "url"])
patch("r629", url="https://www.screamingmimis.com", aVerifier=["url"])
patch(["r165", "r166"], priceNote="Petits prix : marques dégriffées, souvent 20 à 60 % sous le prix d'origine")
patch("r167", priceNote="Meubles à petits prix (canapés dès quelques centaines de dollars) ; livraison payante")
patch("r168", priceNote="Petits prix : déco et linge de maison dégriffés")
patch("r169", priceNote="Petits prix (meubles en kit, déco, cuisine) ; navette en ferry depuis Wall Street (pier 11)")
patch("r170", priceNote="Petits prix : la plupart des articles entre 2 et 10 $")
patch("r171", priceNote="Prix de grossiste : ustensiles et vaisselle souvent moins chers qu'en boutique")
patch("r639", hours="Selon les dates de chaque vente (voir le détail ci-dessous)")
for i in ["r165", "r166", "r167", "r168", "r169", "r170", "r171"]:
    P[i].setdefault("aVerifier", ["priceNote"])

def main():
    extra = json.loads(XP.read_text(encoding="utf-8"))
    ids = {x["id"] for x in extra["places"]}
    for n in NEW:
        n = {**BEACH, **n}
        if n["id"] in ids:
            extra["places"] = [n if x["id"] == n["id"] else x for x in extra["places"]]
        else:
            extra["places"].append(n)
    base = {p["id"]: p for p in json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))["places"]}
    for pid, pt in P.items():
        assert pid in base, pid
        pt = dict(pt)
        filled = [k for k in pt if k not in ("toConfirm", "aVerifier", "verification")]
        cur = extra["patches"].setdefault(pid, {})
        if filled and "verification" not in pt:
            old = base[pid]["verification"].split(" | Complété le")[0]
            check = ", ".join({"priceNote": "prix", "url": "lien", "hours": "horaires", "trip": "trajet"}.get(k, k) for k in pt.get("aVerifier", [])) or None
            pt["verification"] = f"{old} | " + V("sites officiels, Time Out, presse locale", check)
        cur.update(pt)
    XP.write_text(json.dumps(extra, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(NEW)} plages, {len(P)} fiches complétées")

if __name__ == "__main__":
    main()
