#!/usr/bin/env python3
"""Lieux demandés par Julie le 19 déc. 2026 (appel) : Sugar Monk (déjà r036, complété), Red Rooster, deux
adresses de Harlem qu'elle connaît, jazz gratuits, gospel bien accueilli, diners authentiques et cafés originaux.
Fiches r978-r993. Toutes reçoivent le marqueur interne « Perle cachée » (= cœur proposé une fois, PRE_FAV de
js/store.js). Pastitalia (264 Lenox Ave) écarté : fermé (The Infatuation, The Curious Uptowner).
Accès contrôlés le 19 déc. : graphe piéton Overture, stations MTA, Dijkstra, zones de js/zones.js
(« traverse » = moins de 25 m d'une zone, « frôle » = 25-50 m). Écartés pour l'accès : Mount Zion AME (Madison
et 116th, tous les chemins traversent une zone), First Corinthian Baptist (116th), Jackson Hole Astoria
(1,5 km du métro par Astoria Blvd, qui traverse une zone). Relançable. À lancer avant tools/build.py."""
import json, pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "19 déc. 2026"
def V(extra): return f"Vérifié le {D} : ouvert ; trajet à pied depuis le métro contrôlé contre les zones à éviter le soir ; {extra}"
BASE = dict(seasons=[], toConfirm=False, auditNote="", booking="Sans réservation.")
FREE = dict(price="Gratuit", priceFlags={"free": True, "min": 0, "max": 0})
P1 = dict(price="$", priceFlags={"free": False, "min": 1, "max": 1})
P2 = dict(price="$$", priceFlags={"free": False, "min": 2, "max": 2})
P3 = dict(price="$$$", priceFlags={"free": False, "min": 3, "max": 3})
PEU = dict(gf="peu", gfLabel="Peu d'options GF")
OPT = dict(gf="options", gfLabel="Options GF")
NA = dict(gf="na", gfLabel="Sans objet", gfNote="")
EGLISE = "Sans réservation. Assister au culte en entier (souvent 2 h), tenue soignée (ni short ni casquette), pas de photos ni de vidéos, un petit don à la quête."

NEW = [
 # ---------- Harlem : adresses connues de Julie ----------
 dict(BASE, **P3, **OPT, id="r978", name="Red Rooster (soul food, live music, Ginny's Supper Club au sous-sol)", category="Restaurants & Cafés", zone="Harlem & Bronx",
  address="310 Malcolm X Blvd (Lenox Ave, entre 125th et 126th St), New York, NY 10027",
  hours=f"Salle : lun-jeu 12h-21h30 ; ven 12h-22h30 ; sam 11h-22h30 ; dim 10h-21h30. Bar jusqu'à 23h (minuit ven-sam) (site officiel, relevé le {D})",
  booking="Réservation conseillée sur OpenTable (obligatoire pour le brunch gospel).",
  about="Le restaurant de Marcus Samuelsson sur Lenox Ave : soul food revisitée, musique live presque tous les soirs, jazz le dimanche midi et brunch gospel au Ginny's Supper Club, le club caché au sous-sol.",
  desc="La grande table de Harlem du chef Marcus Samuelsson : poulet frit, cornbread, crevettes et grits, dans une salle animée ouverte sur Lenox Ave. Un groupe joue presque tous les soirs au bar (programme sur le site). Le dimanche : « Jazzy Sunday » à partir de midi avec Nate Lucas et ses All Stars, et brunch gospel avec le chœur Sing Harlem à 11h et 13h15 (95 $ avec buffet). Au sous-sol, le Ginny's Supper Club, un club de jazz façon speakeasy, ouvre surtout le vendredi et le samedi soir.",
  gfNote="Carte sans gluten dédiée (Atly) : la demander en arrivant.",
  priceNote="Restaurant de chef, prix élevés ; brunch gospel 95 $ par personne (site officiel, relevé le 19 déc. 2026)",
  tags=["Perle cachée", "Soul food", "Musique live", "Jazz", "Gospel", "Harlem", "Soirée"],
  url="https://www.redroosterharlem.com", rating=f"Institution de Harlem depuis 2010 (site officiel, The Infatuation, relevé le {D})",
  verification=V("site officiel (horaires, Jazzy Sunday, brunch gospel), ma.to (concerts de décembre), Atly (carte sans gluten)"),
  sources=["https://www.redroosterharlem.com/rooster-sundays", "https://ma.to/venue/roosterharlem", "https://theinfatuation.com/new-york/reviews/ginnys-supper-club"],
  access="Venir par le métro 2/3 à 125th St (Lenox Ave) : la sortie est devant la porte ; secteur à éviter le soir à 135 m au nord, sur Lenox Ave de 127th à 131st St : ne pas remonter Lenox Ave au-delà de 126th St ; ne pas venir depuis la station 135th St (Lenox Ave) : le chemin traverse ce secteur",
  _enrich=["Américaine", "Restaurant", "US", [40.80795, -73.94527]]),
 dict(BASE, **P2, **OPT, id="r979", name="Sottocasa Pizzeria Harlem (pizza napolitaine, pâte sans gluten)", category="Restaurants & Cafés", zone="Harlem & Bronx",
  address="227 Malcolm X Blvd (Lenox Ave, entre 121st et 122nd St), New York, NY 10027",
  hours=f"Tous les jours 12h-22h (Franki, relevé le {D})",
  about="Pizzeria napolitaine de quartier sur Lenox Ave, avec terrasse : pâte à l'ancienne et pâte sans gluten très réussie.",
  desc="Une pizzeria napolitaine de quartier sur Lenox Ave, qui suit une technique centenaire avec des produits frais : pâte fine et moelleuse, garnitures classiques (margherita, marinara) et plus originales. Ambiance de quartier, terrasse aux beaux jours.",
  gfNote="Pâte à pizza sans gluten, jugée presque aussi bonne que la normale ; Atly la classe « adaptée aux cœliaques » (personnel formé, faible risque de contamination). Le dire en commandant.",
  priceNote="Prix moyens (pizzeria)", tags=["Perle cachée", "Italien", "Pizza", "Sans gluten", "Harlem"],
  url="", rating=f"Recommandée par Atly (« Celiac friendly »), 4,3/5 sur Franki (relevé le {D})",
  verification=V("Atly (adresse, sans gluten), Franki (horaires)"),
  sources=["https://www.atly.com/gluten-free/location/Sottocasa7", "https://frankiapp.com/business/sottocasa-pizzeria-29062.md"],
  _enrich=["Italienne", "Restaurant", "IT", [40.80556, -73.94701]]),
 dict(BASE, **P1, **OPT, id="r980", name="Harlem Shake (burgers et milkshakes, Lenox et 124th)", category="Restaurants & Cafés", zone="Harlem & Bronx",
  address="100 W 124th St (angle Malcolm X Blvd), New York, NY 10027",
  hours=f"Lun-jeu 11h-23h ; ven-sam 11h-2h (Time Out, relevé le {D})",
  about="Diner rétro chromé de Harlem : smash burgers, frites au suif et milkshakes réputés, dont le « Harlem Shake » au red velvet.",
  desc="Un petit diner rétro tout en chrome et néons, ouvert en 2013 et adopté par le quartier. On y va pour le Harlem Classic (smash burger au fromage, autour de 7 $), les frites jerk, le hot-dog Sonoran et surtout les milkshakes, réputés parmi les meilleurs de Harlem : le « Harlem Shake » au red velvet, vanille, chocolat ou cookies. Mur de photos de figures de Harlem.",
  gfNote="Pain à burger sans gluten proposé ; frites cuites dans la même friteuse que le reste (Find Me Gluten Free).",
  priceNote="Burgers 7-9 $, milkshakes 4,50-6,25 $ (Time Out)", tags=["Perle cachée", "Burgers", "Milkshakes", "Diner", "Harlem", "Petit prix"],
  url="", rating=f"Recommandé par Time Out et NYC Tourism (relevé le {D})",
  verification=V("Time Out (adresse, horaires, carte, prix), Find Me Gluten Free (pain sans gluten)"),
  sources=["https://www.timeout.com/newyork/restaurants/harlem-shake", "https://findmeglutenfree.com/biz/harlem-shake/6729679445295104"],
  _enrich=["Américaine", "Restaurant", "US", [40.80707, -73.94591]]),
 dict(BASE, **P2, **OPT, id="r981", name="Dinosaur Bar-B-Que (travers de porc et musique live, West Harlem)", category="Restaurants & Cafés", zone="Harlem & Bronx",
  address="700 W 125th St (angle 12th Ave), New York, NY 10027",
  hours=f"Lun-mer 12h-21h ; jeu 12h-22h ; ven-sam 12h-23h ; dim 12h-21h (site officiel, relevé le {D})",
  about="Grand barbecue façon relais de bikers sous le viaduc de Riverside Drive : travers de porc fumés, ambiance blues, concerts certains soirs.",
  desc="Un immense barbecue au pied du viaduc de Riverside Drive, en West Harlem : travers de porc fumés au bois, brisket, poulet, mac and cheese et cornbread, servis dans une ambiance bruyante et chaleureuse de relais blues. Des groupes de blues et de soul jouent certains soirs (programme « Harlem Events » sur le site), karaoké certains autres. À 5 minutes du métro 1 (125th St) et du quai de Harlem sur l'Hudson.",
  gfNote="Options sans gluten à la carte : demander au serveur (site officiel).",
  priceNote="Prix moyens (barbecue)", tags=["Perle cachée", "Barbecue", "Musique live", "Harlem"],
  url="https://dinosaurbarbque.com/locations/harlem", rating=f"Institution de West Harlem, recommandée par Time Out (relevé le {D})",
  verification=V("site officiel (horaires, options sans gluten, concerts), Time Out"),
  sources=["https://dinosaurbarbque.com/locations/harlem", "https://www.timeout.com/newyork/restaurants/dinosaur-bar-b-que"],
  _enrich=["Américaine", "Restaurant", "US", [40.81795, -73.96042]]),
 # ---------- Jazz gratuit ----------
 dict(BASE, **FREE, **NA, id="r982", name="The Ear Inn (jazz gratuit le dimanche soir, maison de 1817)", category="Danse & Musique", zone="Downtown",
  address="326 Spring St (entre Washington et Greenwich St), New York, NY 10013",
  hours=f"Bar tous les jours 11h30-4h ; jazz le dimanche 20h-23h (site officiel, relevé le {D})",
  about="Un des plus vieux bars de New York, dans une maison de 1817 : chaque dimanche soir, jazz traditionnel gratuit avec les EarRegulars.",
  desc="Une petite maison de briques de 1817, au bout de Spring St, devenue l'un des plus vieux bars de la ville : boiseries sombres et comptoir patiné. Tous les dimanches depuis 2007, de 20h à 23h, le trompettiste Jon-Erik Kellso et le guitariste Matt Munisteri (les EarRegulars) jouent du jazz de La Nouvelle-Orléans et de l'époque swing avec des invités, au milieu des clients. Entrée gratuite : arriver tôt pour avoir une place. Blues certains autres soirs.",
  priceNote="🆓 Pas d'entrée ; on paie ses verres", tags=["Perle cachée", "Gratuit", "Jazz", "Musique live", "Dimanche", "Soirée"],
  url="https://earinn.com/music-schedule", rating=f"Concerts du dimanche depuis 2007, salués par NPR (Fresh Air) (relevé le {D})",
  verification=V("site officiel (programme, horaires, pas d'entrée), Hudson Square BID (programme 2026)"),
  sources=["https://earinn.com/music-schedule", "https://hudsonsquarebid.org/neighborhood/event/ear-inn-the-earregulars-2/"],
  _enrich=[None, "Bar musical", None, [40.72606, -74.00967]]),
 dict(BASE, **FREE, **NA, id="r983", name="Mona's (hot jazz gratuit le mardi soir, East Village)", category="Danse & Musique", zone="Downtown",
  address="224 Avenue B (entre 13th et 14th St), New York, NY 10009",
  hours=f"Jazz le mardi de 21h jusque tard dans la nuit (relevé le {D})",
  about="Bar de quartier sans chichis où, chaque mardi depuis 2007, le Mona's Hot Four joue du jazz des années 1920 et invite les musiciens à le rejoindre.",
  desc="Un bar de quartier un peu usé, avec billard au fond et un très bon juke-box. Chaque mardi depuis 2007, le clarinettiste Dennis Lichtman et le Mona's Hot Four jouent du jazz « hot » des années 1920 et 1930 ; au fil de la soirée, d'autres musiciens les rejoignent et des danseurs de swing se lancent entre les tables. Pas d'entrée : on laisse un pourboire aux musiciens. Mieux vaut y aller tôt (21h-23h) : c'est plus calme et le retour se fait à une heure raisonnable.",
  priceNote="🆓 Pas d'entrée ; verres bon marché pour Manhattan, pourboire aux musiciens", tags=["Perle cachée", "Gratuit", "Jazz", "Musique live", "Swing", "Soirée"],
  url="", rating=f"Session du mardi depuis 2007 (Syncopated Times, Help New York, relevé le {D})",
  auditNote="Programme non publié en ligne : la session du mardi tourne depuis 2007, la vérifier sur Google Maps avant d'y aller.",
  verification=V("Help New York (horaires, pas d'entrée), Syncopated Times et Jazz Generation (session du mardi)"),
  sources=["https://helpnewyork.com/monas-tuesday-night-hot-jazz-east-village/", "https://syncopatedtimes.com/tuesdays-at-monas/"],
  _enrich=[None, "Bar musical", None, [40.72907, -73.97837]]),
 dict(BASE, **FREE, **NA, id="r984", name="11th St. Bar (jazz gratuit le lundi soir, pub irlandais)", category="Danse & Musique", zone="Downtown",
  address="510 E 11th St (entre Avenue A et Avenue B), New York, NY 10009",
  hours=f"Jazz le lundi 20h-23h (Jazz Generation, relevé le {D})",
  about="Pub irlandais de l'East Village : chaque lundi, le pianiste Richard Clements et son quintette jouent du jazz, sans entrée.",
  desc="Un pub irlandais chaleureux, tout en bois sombre, sur une rue calme de l'East Village. Le lundi soir de 20h à 23h, le pianiste Richard Clements (formé auprès de Barry Harris, passé par l'orchestre d'Archie Shepp à Paris) joue avec des pointures du jazz new-yorkais comme Joe Magnarelli ou Grant Stewart. Pas d'entrée : le bar demande seulement de consommer.",
  priceNote="🆓 Pas d'entrée ; on consomme au bar", tags=["Perle cachée", "Gratuit", "Jazz", "Musique live", "Lundi", "Soirée"],
  url="", rating=f"Session du lundi « Keyed Up! » (Jazz Generation, déc. 2025 ; relevé le {D})",
  verification=V("Jazz Generation (lundi 20h-23h, pas d'entrée, musiciens)"),
  sources=["https://jazzgeneration.org/events/g4pgnycszfrhfsg", "https://jazzgeneration.org/keyed-up-key-events/2025/12/15/richard-clements-11th-street-bar"],
  _enrich=[None, "Bar musical", "IE", [40.72796, -73.98063]]),
 dict(BASE, **FREE, **NA, id="r985", name="Bar Bayeux (jazz gratuit presque tous les soirs, Prospect Lefferts Gardens)", category="Danse & Musique", zone="Brooklyn",
  address="1066 Nostrand Ave (entre Rutland Rd et Midwood St), Brooklyn, NY 11225",
  hours=f"Concerts mar-sam : jam session le mardi 20h-23h ; mer, jeu et ven sets à 20h et 21h30 ; happy hour jazz jeu-ven vers 17h30 ; duos le samedi 18h-19h30 (programme ma.to, relevé le {D})",
  about="Petit bar de quartier de Brooklyn devenu une adresse des musiciens de jazz : concerts gratuits presque tous les soirs, jam le mardi.",
  desc="Un petit bar de quartier de Prospect Lefferts Gardens, où jouent presque chaque soir des musiciens de jazz très respectés (trios, quartettes, duos) tout près du public. Entrée gratuite, pas de billet. Jam session ouverte le mardi soir, happy hour en musique le jeudi et le vendredi en fin d'après-midi. Le public est surtout du quartier. Métro 2/5 à Sterling St ou Winthrop St, à 5 minutes.",
  priceNote="🆓 Entrée gratuite ; un verre minimum demandé certains soirs", tags=["Perle cachée", "Gratuit", "Jazz", "Musique live", "Brooklyn", "Soirée"],
  url="", rating=f"Programme 2026 relayé par The New York City Jazz Record (relevé le {D})",
  verification=V("ma.to (programme du 17 déc., entrée gratuite), The New York City Jazz Record (déc. 2025, soirées régulières)"),
  sources=["https://ma.to/venue/barbayeux", "https://nycjazzrecord.com/wp-content/uploads/2025/11/tnycjr202512.pdf"],
  _enrich=[None, "Bar musical", None, [40.65976, -73.95053]]),
 dict(BASE, **FREE, **NA, id="r986", name="American Legion Post 398 (jam de jazz gratuite le dimanche, Harlem)", category="Danse & Musique", zone="Harlem & Bronx",
  address="248 W 132nd St (entre Adam Clayton Powell Jr. Blvd et Frederick Douglass Blvd), New York, NY 10027",
  hours=f"Jam session le dimanche 18h-22h (Big Apple Jazz, nov. 2025 ; relevé le {D})",
  about="Le « secret le mieux gardé de Harlem » : le club des anciens combattants ouvre ses portes à une jam de jazz gratuite chaque dimanche soir, avec soul food à petit prix.",
  desc="Sur 132nd St, le foyer des anciens combattants du Colonel Charles Young Post 398 accueille depuis des années une jam session de jazz ouverte à tous le dimanche soir : un groupe maison et des musiciens de passage qui montent jouer un morceau. On s'installe avec les habitués, on commande un plat de soul food maison et un verre à petit prix. Entrée gratuite. Ambiance familiale, très peu de touristes.",
  priceNote="🆓 Entrée gratuite ; soul food et verres à petits prix", tags=["Perle cachée", "Gratuit", "Jazz", "Musique live", "Harlem", "Dimanche", "Soul food"],
  url="", rating=f"Recommandé par Time Out et Spotted by Locals ; session du dimanche confirmée par Big Apple Jazz (nov. 2025)",
  verification=V("Big Apple Jazz (dimanche 18h-22h, ouvert à tous), Time Out (adresse, entrée gratuite, soul food)"),
  sources=["https://bigapplejazz.com/2025/11/14/real-harlem-jazz-scene-update/", "https://www.timeout.com/newyork/music/american-legion-colonel-charles-young-post-398"],
  access="Venir par le métro A, B, C ou D à 125th St (St Nicholas Ave), puis St Nicholas Ave, W 129th St et Frederick Douglass Blvd jusqu'à 132nd St (environ 9 min), ou par le métro B ou C à 135th St (St Nicholas Ave) ; ne pas venir par Lenox Ave : secteur à éviter le soir de 127th à 131st St autour de Lenox Ave ; ne pas aller au nord de 134th St sur Adam Clayton Powell Jr. Blvd (secteur à éviter de 135th à 141st St) ; retour après 22h : taxi ou VTC conseillé",
  _enrich=["Soul food", "Bar musical", "US", [40.81406, -73.94670]]),
 # ---------- Gospel ----------
 dict(BASE, **FREE, **NA, id="r987", name="Convent Avenue Baptist Church (gospel, Hamilton Heights)", category="Danse & Musique", zone="Harlem & Bronx",
  address="420 W 145th St (angle Convent Ave), New York, NY 10031",
  booking=EGLISE,
  hours=f"Culte le dimanche matin (heure sur le calendrier du site ou au 212-234-6767) ; concert « All-Request » des Voices of Convent le 3e dimanche du mois (relevé le {D})",
  about="Taille : grande église néogothique (capacité non publiée), sept chœurs. Église de quartier de Hamilton Heights, loin des cars de touristes, réputée pour sa musique.",
  desc="Une grande église néogothique de Sugar Hill, fondée en 1940, fréquentée par les familles du quartier plus que par les groupes de touristes, qui se concentrent autour de 125th St. Sa musique est réputée : le Sanctuary Choir a chanté avec Aretha Franklin et enregistré un disque nommé aux Grammy Awards avec la soprano Barbara Conrad ; les Voices of Convent, son chœur gospel, passent pour l'un des meilleurs de la ville ; l'Inspirational Ensemble a chanté à Carnegie Hall. Les offices du dimanche matin se suivent en tenue soignée.",
  priceNote="Gratuit (quête)", tags=["Perle cachée", "Gospel", "Dimanche", "Chorale", "Harlem", "Gratuit"],
  url="https://conventavenuebaptistchurch.snappages.site", rating=f"Chœurs primés (site de l'église), cités par le New York Sun et Lonely Planet (relevé le {D})",
  verification=V("site de l'église (chœurs, Aretha Franklin, Carnegie Hall, Grammy), New York Sun (sept chœurs), Lonely Planet"),
  sources=["https://conventavenuebaptistchurch.snappages.site/cabc-music-ministry", "https://www.nysun.com/article/arts-lift-every-voice-sing"],
  access="Venir par le métro A, B, C ou D à 145th St (St Nicholas Ave), puis 145th St vers l'ouest jusqu'à Convent Ave (3 min) ; ne pas prendre le métro 1 à 145th St (Broadway) : secteur à éviter le soir sur Broadway de 141st à 145th St",
  _enrich=[None, "Gospel (culte du dimanche)", "US", [40.82466, -73.94622]]),
 # ---------- Diners authentiques et cafés originaux ----------
 dict(BASE, **P2, **PEU, id="r988", name="Ellen's Stardust Diner (les serveurs chantent Broadway)", category="Restaurants & Cafés", zone="Midtown",
  address="1650 Broadway (angle 51st St), New York, NY 10019",
  hours=f"Tous les jours 7h-minuit (site officiel, relevé le {D})",
  booking="Pas de réservation : file d'attente fréquente, surtout le soir et le week-end ; venir tôt le matin ou en milieu d'après-midi.",
  about="Diner rétro des années 1950 à Times Square, où les serveurs, futurs artistes de Broadway, chantent des airs de comédies musicales entre deux commandes.",
  desc="Un diner au décor des années 1950 (banquettes, néons, souvenirs de Broadway) où les serveurs, les « Stardusters », sont des chanteurs qui préparent des auditions de Broadway : ils chantent à tour de rôle des airs de comédies musicales, debout sur les banquettes ou dans l'allée, de l'ouverture à la fermeture. La cuisine est celle d'un diner classique (burgers, pancakes, milkshakes) ; on y va pour le spectacle. Lieu touristique, mais à voir une fois.",
  gfNote="Quelques plats « gluten-friendly », signalés sur la carte (site officiel).",
  priceNote="Plats autour de 20-30 $ (prix de Times Square)", tags=["Perle cachée", "Diner", "Comédie musicale", "Insolite", "Amis en visite"],
  url="https://ellensstardustdiner.com", rating=f"Institution depuis 1987 (site officiel, Wikipedia, relevé le {D})",
  verification=V("site officiel (horaires, pas de réservation, sans gluten), NYC Tourism"),
  sources=["https://ellensstardustdiner.com/location/ellens-stardust-diner", "https://en.wikipedia.org/wiki/Ellen%27s_Stardust_Diner"],
  _enrich=["Américaine", "Restaurant", "US", [40.76209, -73.98368]]),
 dict(BASE, **P1, **PEU, id="r989", name="Tom's Restaurant (diner de 1936, Prospect Heights)", category="Restaurants & Cafés", zone="Brooklyn",
  address="782 Washington Ave (angle Sterling Pl), Brooklyn, NY 11238",
  hours=f"Petit-déjeuner et déjeuner, tous les jours dès le matin (relevé le {D})",
  booking="Sans réservation : file d'attente le week-end ; en semaine, c'est calme.",
  about="Diner familial ouvert en 1936, tenu par la troisième génération : banquettes, comptoir, pancakes à la ricotta et au citron, egg cream « exceptionnel ».",
  desc="Ouvert en 1936 et toujours tenu par la même famille (la troisième génération), ce diner de quartier de Prospect Heights a gardé son comptoir et ses banquettes. Les habitués y viennent pour les pancakes à la ricotta et au citron, le French toast, les œufs et l'egg cream, jugé exceptionnel par The Infatuation. À deux pas du Brooklyn Museum et du Jardin botanique.",
  gfNote="Carte de diner au blé ; œufs, omelettes et pommes de terre sans pain possibles.",
  priceNote="Petit budget (diner de quartier)", tags=["Perle cachée", "Diner", "Institution", "Petit-déjeuner", "Brunch", "Brooklyn"],
  url="", rating=f"Recommandé par The Infatuation (17 meilleurs diners de New York, sept. 2025) et Time Out",
  auditNote="Horaires précis non publiés par les guides : vérifier sur Google Maps (petit-déjeuner et déjeuner).",
  verification=V("The Infatuation (plats, file), Wikipedia (1936, famille, adresse)"),
  sources=["https://www.theinfatuation.com/new-york/guides/best-diners-nyc", "https://en.wikipedia.org/wiki/Tom%27s_Restaurant_(Prospect_Heights)"],
  _enrich=["Américaine", "Restaurant", "US", [40.67457, -73.96314]]),
 dict(BASE, **P1, **PEU, id="r990", name="Mike's Coffee Shop (diner des années 1950, Clinton Hill)", category="Restaurants & Cafés", zone="Brooklyn",
  address="328 DeKalb Ave (angle St James Pl), Brooklyn, NY 11205",
  hours=f"Tous les jours 6h-16h (Time Out, relevé le {D})",
  about="Petit diner d'angle qui sert des petits-déjeuners depuis les années 1950, en bordure du campus de Pratt : banquettes en vitrine, café à volonté, espèces seulement.",
  desc="Un petit diner d'angle qui n'a presque pas changé depuis les années 1950 : banquettes le long des vitres, tabourets au comptoir, habitués du quartier et étudiants du Pratt Institute voisin. Sandwichs aux œufs à partir de 3,25 $, œufs et home fries, French toast, grits beurrés, café à volonté à 2,50 $. Espèces seulement.",
  gfNote="Carte de diner au blé ; œufs et pommes de terre sans pain possibles.",
  priceNote="Petit-déjeuner complet pour moins de 20 $ ; espèces seulement (Time Out)", tags=["Perle cachée", "Diner", "Petit-déjeuner", "Petit prix", "Brooklyn"],
  url="", rating="Recommandé par The Infatuation (meilleurs diners de New York, sept. 2025) et Time Out",
  verification=V("Time Out (horaires, prix, espèces), The Infatuation (décor, plats)"),
  sources=["https://timeout.com/newyork/restaurants/mikes-coffee-shop", "https://www.theinfatuation.com/new-york/guides/best-diners-nyc"],
  _enrich=["Américaine", "Restaurant", "US", [40.68978, -73.96519]]),
 dict(BASE, **P1, **PEU, id="r991", name="Joe Junior (le burger de diner, Gramercy)", category="Restaurants & Cafés", zone="Downtown",
  address="167 3rd Ave (angle E 16th St), New York, NY 10003",
  hours=f"Tous les jours tôt le matin jusqu'au soir (Time Out : 6h-23h30 ; relevé le {D})",
  about="Minuscule diner à l'ancienne : comptoir en Formica, banquettes usées, objets oubliés par les clients sur les murs, et l'un des meilleurs burgers sans chichis de la ville.",
  desc="Un tout petit diner de Gramercy : long comptoir en Formica, banquettes usées, et sur les murs les objets oubliés par les clients (lunettes, clés). On y commande le cheeseburger (autour de 7 $), cité parmi les meilleurs burgers simples de New York, ou le tuna melt, encore plus apprécié par The Infatuation. Service rapide, habitués du quartier.",
  gfNote="Carte de diner au blé ; rien de sans gluten signalé.",
  priceNote="Burger autour de 7 $", tags=["Perle cachée", "Diner", "Burgers", "Petit prix", "Typique NY"],
  url="", rating="Recommandé par The Infatuation (meilleurs diners de New York, sept. 2025) et Time Out",
  auditNote="Horaires relevés par Time Out en 2017 : vérifier sur Google Maps.",
  verification=V("The Infatuation (décor, burger, tuna melt), Time Out (horaires, prix)"),
  sources=["https://www.theinfatuation.com/new-york/guides/best-diners-nyc", "https://www.timeout.com/newyork/restaurants/joe-jr"],
  _enrich=["Américaine", "Restaurant", "US", [40.73462, -73.98622]]),
 dict(BASE, **P2, **PEU, id="r992", name="Old John's Luncheonette (diner et glaces maison, près du Lincoln Center)", category="Restaurants & Cafés", zone="Midtown",
  address="148 W 67th St (entre Broadway et Amsterdam Ave), New York, NY 10023",
  hours=f"Petit-déjeuner, déjeuner et dîner (relevé le {D})",
  booking="Réservation possible sur Resy.",
  about="Diner de quartier historique, rénové en 2021 : banquettes, enseigne « Ice Cream » en vitrail, glaces maison, burger épais, egg creams.",
  desc="Le diner du quartier du Lincoln Center, rouvert en 2021 avec un décor rafraîchi mais fidèle : banquettes, comptoir, enseigne « Ice Cream » en vitrail, jazz en fond sonore et serveurs là depuis des années. Burger épais au cheddar blanc (16 $), tuna melt, pain de viande, French toast à la challah, et surtout les glaces et sundaes maison. Pratique avant ou après un spectacle au Lincoln Center.",
  gfNote="Rien de sans gluten signalé : demander.",
  priceNote="Burger 16 $, tuna melt 14 $ (The Infatuation)", tags=["Perle cachée", "Diner", "Glaces", "Brunch", "Lincoln Center"],
  url="", rating="Recommandé par The Infatuation (meilleurs diners de New York, sept. 2025) et Time Out",
  auditNote="Horaires précis non publiés par les guides : vérifier sur Google Maps.",
  verification=V("The Infatuation (décor, plats, prix, Resy), Time Out (réouverture 2021)"),
  sources=["https://www.theinfatuation.com:443/new-york/reviews/old-johns-diner", "https://www.timeout.com/newyork/news/beloved-upper-west-side-diner-old-johns-has-reopened-with-a-fresh-new-look-062421"],
  _enrich=["Américaine", "Restaurant", "US", [40.77485, -73.98260]]),
 dict(BASE, **P1, **PEU, id="r993", name="Brooklyn Farmacy & Soda Fountain (ancienne pharmacie, Carroll Gardens)", category="Restaurants & Cafés", zone="Brooklyn",
  address="513 Henry St (angle Sackett St), Brooklyn, NY 11231",
  hours=f"Lun-jeu 14h-22h ; ven 14h-23h ; sam 13h-23h ; dim 13h-22h (Time Out, relevé le {D})",
  about="Vraie pharmacie d'autrefois transformée en soda fountain : tiroirs d'apothicaire, comptoir d'époque, sundaes, floats et egg creams.",
  desc="Dans une ancienne pharmacie de quartier, avec ses tiroirs d'apothicaire en bois et son comptoir d'origine, on sert des egg creams, des floats (une quinzaine de parfums, dont hibiscus et cherry cola), des milkshakes et des sundaes géants comme le Bandana Split. Ambiance de quartier, familles et voisins. Métro F ou G à Carroll St.",
  gfNote="Glaces et egg creams sans pâte ; garnitures (brownies, biscuits) au blé.",
  priceNote="Milkshakes et sundaes autour de 6-15 $", tags=["Perle cachée", "Goûter", "Glaces", "Typique NY", "Brooklyn"],
  url="", rating="Recommandé par Time Out et ABC7 (relevé le 19 déc. 2026)",
  verification=V("Time Out (adresse, horaires, carte), ABC7 (egg cream, décor d'époque)"),
  sources=["https://timeout.com/newyork/restaurants/brooklyn-farmacy-soda-fountain", "https://abc7ny.com/videoClip/17295722/"],
  _enrich=["Américaine", "Café", "US", [40.68414, -73.99940]]),
]

# Fiches existantes complétées
PATCH = {
 # Sugar Monk : la fiche connue de Julie, complétée et passée en cœur.
 "r036": dict(
  name="Sugar Monk (speakeasy de Harlem, jazz le mardi)",
  address="2292 Frederick Douglass Blvd (entre 122nd et 123rd St), Harlem, NY 10027 (tél. 917-409-0028)",
  about="Speakeasy feutré de Harlem, entrée discrète gardée par un portier : cocktails créatifs et petit concert de jazz chaque mardi soir, sans entrée obligatoire.",
  priceNote="Cocktails créatifs ~18-22 $ ; jazz le mardi sans entrée (don libre aux musiciens, 10 $ suggérés)",
  toConfirm=False,
  verification=f"Vérifié le {D} : site officiel (adresse, jazz le mardi avec le trio de Max Bessesen, pas d'entrée obligatoire, don suggéré) ; trajet à pied depuis le métro contrôlé contre les zones à éviter le soir",
  sources=["https://sugarmonklounge.com/", "https://jazzgeneration.org/events/2025/5/9/tuesday-night-jazz-sugar-monk-with-max-bessesen-harlem"],
  access="Venir par le métro A, B, C ou D à 125th St (St Nicholas Ave), puis Frederick Douglass Blvd vers le sud (4 min) ; ou par le métro B ou C à 116th St (Frederick Douglass Blvd) ; ne pas venir à pied depuis la station 116th St de Lenox Ave (2/3) : le chemin traverse un secteur à éviter le soir autour de 116th St",
 ),
 # Gospel : taille de chaque église (demande de Julie) et accès.
 "r315": dict(about_prefix="Taille : moyenne (ancienne synagogue, capacité non publiée)."),
 "r317": dict(about_prefix="Taille : grande (siège national d'une fédération de 450 églises ; chœur d'une soixantaine de voix ; capacité non publiée)."),
 "r318": dict(about_prefix="Taille : moyenne (installée dans une ancienne école ; capacité non publiée)."),
 "r319": dict(about_prefix="Taille : très grande (3 300 places, dans l'ancien cinéma Loew's Metropolitan)."),
}

x = json.loads(XP.read_text(encoding="utf-8"))
d = json.loads(DP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
for n in NEW:
    n = dict(n); desc = n.pop("desc")
    d["places"][n["id"]] = desc
    if n["id"] in ids: x["places"][ids.index(n["id"])] = n
    else: x["places"].append(n)
BASE_ABOUT = {}
for p in json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))["places"]:
    BASE_ABOUT[p["id"]] = p.get("about", "")
for i, ch in PATCH.items():
    ch = dict(ch); pt = x["patches"].setdefault(i, {})
    pre = ch.pop("about_prefix", None)
    if pre:
        orig = re.sub(r"^Taille : [^)]*\)\.\s*", "", BASE_ABOUT.get(i, ""))
        pt["about"] = f"{pre} {orig}"
    pt.update(ch)
for i in ["r036"]:
    tags = x["patches"].setdefault(i, {}).setdefault("tags_add", [])
    if "Perle cachée" not in tags: tags.append("Perle cachée")
    full = x["patches"][i].get("tags")
    if full is not None and "Perle cachée" not in full: full.append("Perle cachée")
d["places"]["r036"] = ("Un speakeasy feutré de Harlem, sur Frederick Douglass Blvd : on entre par une porte discrète gardée par un portier, "
  "puis on s'installe dans une salle tamisée aux cocktails créatifs (18 à 22 $). Le mardi soir, petit concert de jazz avec le trio du "
  "saxophoniste Max Bessesen : pas d'entrée obligatoire, on laisse ce qu'on veut aux musiciens (10 $ suggérés). Réserver sur Resy pour être sûre d'avoir une place.")
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(NEW)} fiches écrites (r978-r993), {len(PATCH)} fiches complétées")
