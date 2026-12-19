#!/usr/bin/env python3
"""Hip-hop, R&B et danse hip-hop (19 déc. 2026 ; niveau des cours : intermédiaire et tous niveaux, à la demande de Julie) : fiches r1001-r1008, événements e301-e306,
tag « Hip-hop & R&B » (rubrique du même nom, js/rubriques.js) sur 4 fiches existantes.
Demande de Julie (19 déc., oral) : danser soi-même avant tout, voir danser (battles, jams, shows),
et des cours adultes (budget cours 300 $/mois, fin d'après-midi en semaine, jeudi/vendredi soir, week-end).
Sécurité : chaque adresse testée contre js/zones.js (aucune zone à moins de 300 m) et trajet à pied
depuis les stations proches calculé sur le réseau des rues (méthode notes/acces-sur-2026-12-19) :
aucun ne traverse ni ne frôle une zone. Écartés : cours du Harlem Oval (Central Park nord, trajets
depuis 103 St et 110 St qui traversent une zone), Soul Summit noté avec un accès par DeKalb Ave.
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP, EP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json", ROOT / "tools" / "events.json"
D = "19 déc. 2026"
TAG = "Hip-hop & R&B"
def V(extra): return f"Vérifié le {D} : en activité ; adresse et trajet à pied depuis le métro contrôlés contre les zones à éviter le soir (aucune à moins de 300 m) ; {extra}"
NA = dict(gf="na", gfLabel="Sans objet", gfNote="", seasons=[], toConfirm=False, auditNote="")
P1 = dict(price="$", priceFlags={"free": False, "min": 1, "max": 1})
P2 = dict(price="$$", priceFlags={"free": False, "min": 2, "max": 2})

NEW = [
 # ---------- Danser soi-même ----------
 dict(NA, **P2, id="r1001", name="Brooklyn Bowl (concerts hip-hop et soirées R&B des années 90-2000, Williamsburg)",
  category="Danse & Musique", zone="Brooklyn",
  address="61 Wythe Ave (entre N 11th et N 12th St), Brooklyn, NY 11249",
  hours=f"Mer-ven 18h-tard ; sam-dim 11h-tard ; fermé lun et mar (site officiel, relevé le {D})",
  about="Bowling, scène et piste de danse dans un ancien entrepôt : légendes du hip-hop en concert et soirées où toute la salle danse sur les tubes R&B.",
  desc="Un immense entrepôt de Williamsburg avec seize pistes de bowling, une vraie scène et une piste de danse devant. La programmation revient souvent au hip-hop et au R&B : soirée « Video Music Box » de Ralph McDaniels (le DJ-présentateur qui a fait connaître le rap new-yorkais à la télé), concert de Slick Rick le 15 janv. 2027, soirées « Love in the Club » sur les tubes des années 2000 (Beyoncé, Usher, Missy Elliott, Ashanti). Cuisine de Blue Ribbon sur place.",
  priceNote="Billet selon la soirée (souvent 20 à 40 $) ; bowling en plus",
  booking="Billets sur Ticketmaster depuis le site ; 21+ pour la plupart des soirées, pièce d'identité avec photo (passeport accepté, pas l'IDNYC).",
  tags=[TAG, "Danser", "Concert", "Soirée", "Williamsburg"], url="https://brooklyn.brooklynbowl.com",
  rating=f"Salle de référence du hip-hop live à Brooklyn (programme relevé sur le site officiel le {D})",
  verification=V("site officiel (horaires, âge, programme jusqu'en janv. 2027), Ticketmaster, ma.to (soirée Love in the Club du 5 sept. 2026)"),
  sources=["https://brooklyn.brooklynbowl.com/faqs", "https://brooklyn.brooklynbowl.com/", "https://www.brooklynbowl.com/brooklyn/events/detail/ralph-mcdaniels-k7vgfbm5unxe_", "https://ma.to/event/love-in-the-club-2000s-hip-hop-rb-party-05-sep-2026"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Bedford Av et 10 min à pied, environ 50 min",
  access="Venir par le métro L à Bedford Av ou G à Nassau Av (rues animées, aucune zone à éviter sur le chemin) ; le soir tard, taxi ou VTC conseillé pour rentrer",
  _enrich=[None, "Danse & musique live", "US", [40.72193, -73.95762]]),
 dict(NA, **P1, id="r1002", name="Lot45 (soirées R&B, hip-hop et caribéennes, Bushwick)",
  category="Danse & Musique", zone="Brooklyn",
  address="411 Troutman St (angle Jefferson St), Brooklyn, NY 11237",
  hours=f"Soirées le vendredi et le samedi, 22h-4h (programme sur ma.to et DoNYC, relevé le {D})",
  about="Grand club de quartier avec une vraie piste et une cour : on vient pour danser sur du R&B, du hip-hop, des classiques et de la musique caribéenne.",
  desc="Un grand club de Bushwick, à une minute du métro Jefferson St : grande piste de danse, cour extérieure, DJ qui enchaînent R&B (slow jams, années 2000, nouveautés), hip-hop, afrobeats et musique caribéenne. Deux soirées reviennent souvent : « RNB Nights » et « Hip-Hop, R&B & Caribbean » (prochaine le samedi 19 déc. 2026). Public jeune et mélangé, on y danse vraiment.",
  priceNote="Entrée 10 $ avant 22h30, environ 20 $ après (RSVP gratuit en ligne)",
  booking="RSVP gratuit sur DoNYC ou ma.to, paiement à l'entrée ; 21+, pièce d'identité avec photo.",
  tags=[TAG, "Danser", "Soirée", "Tard", "Bushwick"], url="https://ma.to/venue/lot45bushwick",
  rating=f"Soirées R&B régulières en 2026 (ma.to, DoNYC, relevé le {D})",
  verification=V("ma.to (programme de déc. 2026), DoNYC (RNB Nights, prix, âge)"),
  sources=["https://ma.to/venue/lot45bushwick", "https://donyc.com/events/2026/11/28/rnb-nights-tickets"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Jefferson St, environ 45 min",
  access="Le club est à 1 minute du métro L (Jefferson St) ; soirée jusqu'à 4h : taxi ou VTC conseillé pour rentrer",
  _enrich=[None, "Danse & musique live", "US", [40.70695, -73.92258]]),
 dict(NA, **P1, id="r1003", name="Xanadu Roller Arts (Grown Folks Adult Skate, R&B et hip-hop sur roulettes, Bushwick)",
  category="Danse & Musique", zone="Brooklyn",
  address="262 Starr St (entre Wyckoff et St Nicholas Ave), Brooklyn, NY 11237",
  hours=f"Soirées adultes en semaine à 20h, selon le programme (Discotech et DoNYC, relevé le {D})",
  about="La grande piste de roller en bois de Bushwick : les soirées « Grown Folks » réservées aux adultes tournent au R&B, au funk et au hip-hop.",
  desc="Une piste de roller en parquet de 1 500 m², la première ouverte à New York depuis plus de dix ans, avec un bar au bord de la piste. Les soirées « Grown Folks Adult Skate » (réservées aux 21+) sont animées par DJ Big Bob : classiques R&B, funk, hip-hop et tubes de fête, on patine et on danse sur roulettes. D'autres soirées adultes ont lieu avec DJ Suave. Location de patins sur place.",
  priceNote="Entrée à partir de 18 $ ; location de patins en plus",
  booking="Billets sur Discotech, DICE ou DoNYC ; 21+ aux soirées adultes, pièce d'identité officielle (pas de photo de pièce).",
  tags=[TAG, "Danser", "Roller", "Soirée", "Perle cachée", "Bushwick"], url="https://dice.fm/venue/xanadu-5knl",
  rating=f"Recommandé par Time Out ; soirées Grown Folks en nov. 2026 (Discotech, relevé le {D})",
  verification=V("Time Out (adresse, piste, prix), Discotech (soirées Grown Folks du 24 nov. 2026 et suivantes, âge, DJ)"),
  sources=["https://timeout.com/newyork/things-to-do/xanadu-roller-arts", "https://app.discotech.me/events/38305374-grown-folks-adult-skate-ft-dj-big-bob-and-donna-edwards-skate-at-xanadu", "https://donyc.com/events/2026/11/6/adult-skate-night-ft-dj-suave-skate-tickets"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis L jusqu'à Jefferson St et 3 min à pied, environ 45 min",
  access="Venir par le métro L à Jefferson St, puis Starr St (2 rues) ; le soir, taxi ou VTC conseillé pour rentrer",
  _enrich=[None, "Danse & musique live", "US", [40.70645, -73.92143]]),
 # ---------- Cours ----------
 dict(NA, **P1, id="r1004", name="Mark Morris Dance Center : hip-hop pour adultes (Fort Greene)",
  category="Cours & Ateliers", zone="Brooklyn",
  address="3 Lafayette Ave (angle Flatbush Ave), Brooklyn, NY 11217",
  hours=f"Hip-hop : lun 19h15-20h45 (Open Level, tous niveaux) ; sam 11h30-13h (Hip-Hop Grooves) (planning 2026, relevé le {D})",
  format="Cours à l'unité de 1 h 30, sans engagement ; niveau ouvert (on suit à son rythme, les habituées dansent déjà) ; même groupe d'habitués d'une semaine à l'autre.",
  about="Le centre de danse d'une grande compagnie de Brooklyn, à côté de BAM : hip-hop pour adultes à petits prix, ambiance de quartier.",
  desc="Les studios lumineux de la compagnie de Mark Morris, en face de BAM. Pour danser sur la musique sans repartir de zéro : le lundi soir, un cours Open Level où se retrouvent des habituées de tous niveaux, et le samedi matin « Hip-Hop Grooves », centré sur le groove et les pas de base enchaînés en musique. Le lundi, un cours de jazz funk au même horaire. Les cours d'à côté : danse ouest-africaine (mercredi et jeudi soir) et afro-caribéenne (samedi après-midi).",
  priceNote="22 $ le cours (23 $ en 2027) ; carte 10 cours 205 $ ; forfait 8 cours par mois 152 $",
  booking="Inscription en ligne sur markmorrisdancegroup.org (planning de la semaine et réservation).",
  tags=[TAG, "Cours", "Danse", "Tous niveaux", "Drop-in", "Perle cachée", "Fort Greene"], url="https://markmorrisdancegroup.org/dance-center/adult-classes/hip-hop",
  rating=f"Centre de la Mark Morris Dance Group ; tarifs et planning relevés sur le site officiel le {D}",
  verification=V("site officiel (tarifs 2026-2027, planning des cours adultes 2026, niveaux)"),
  sources=["https://markmorrisdancegroup.org/dance-center/adult-classes/hip-hop", "https://markmorrisdancegroup.org/dance-center/adult-classes/adult-class-policies/", "https://markmorrisdancegroup.org/wp-content/uploads/2026/03/2026-Class-Schedule.pdf"],
  trip="Métro 4 ou 5 (depuis 86 St) jusqu'à Nevins St, puis 3 min à pied, environ 40 min",
  _enrich=[None, "Cours de danse", "US", [40.68689, -73.97886]]),
 dict(NA, **P2, id="r1005", name="Peridance : street styles niveau intermédiaire, samedi et fin d'après-midi en semaine (Union Square)",
  category="Cours & Ateliers", zone="Downtown",
  address="126 E 13th St (entre 3rd et 4th Ave), New York, NY 10003",
  hours=f"Street styles intermédiaire (chorégraphie hip-hop) : sam 15h-16h30 (Bo Belza) ; lun 18h-19h30 ; mar 16h-17h30 et 17h30-19h ; mer 17h30-19h (Sam Javi) (CourseHorse, planning jusqu'en juin 2027, relevé le {D})",
  format="Cours à l'unité de 1 h 30, petits groupes, niveau intermédiaire : on apprend une chorégraphie hip-hop sur un morceau, sans compétition.",
  about="Grand centre de danse près d'Union Square : des cours de hip-hop de niveau intermédiaire presque tous les jours, avec des profs de la scène street dance.",
  desc="Un des grands centres de danse de Manhattan, à quatre rues d'Union Square, avec des dizaines de cours ouverts chaque jour. Les cours « Street Styles » de niveau intermédiaire (une chorégraphie hip-hop apprise sur un morceau, en petit groupe) ont lieu le samedi après-midi, le lundi, le mardi en fin d'après-midi et le mercredi en début de soirée. L'accueil aide à choisir le niveau (frontdesk@peridance.com). Studios pros, vestiaires, et le reste du planning pour varier : house, heels, afro, contemporain.",
  priceNote="27 $ le cours ; carte 10 cours 250 $ (valable 4 mois)",
  booking="Réservation sur peridance.com ou CourseHorse ; arriver 15 min avant (au-delà de 15 min de retard, la place peut être perdue).",
  tags=[TAG, "Cours", "Danse", "Intermédiaire", "Drop-in", "Union Square"], url="https://www.peridance.com/open-classes",
  rating=f"Centre de danse de référence à Manhattan ; tarifs relevés sur peridance.com le {D}",
  verification=V("peridance.com (tarifs, niveaux, règles), CourseHorse (horaires des cours intermédiaires jusqu'en juin 2027)"),
  sources=["https://www.peridance.com/open-classes", "https://coursehorse.com/nyc/classes/performing-arts/dance/more-dance/street-styles--intermediate-choreography"],
  trip="Métro 6 jusqu'à 14 St-Union Sq, puis 6 min à pied, environ 25 min",
  _enrich=[None, "Cours de danse", "US", [40.73288, -73.98863]]),
 dict(NA, **P2, id="r1006", name="Broadway Dance Center : hip-hop intermédiaire et tous niveaux, tous les jours (Midtown)",
  category="Cours & Ateliers", zone="Midtown",
  address="322 W 45th St (entre 8th et 9th Ave), New York, NY 10036",
  hours=f"Plus de 300 cours par semaine, tous les jours, du matin au soir (site officiel, relevé le {D})",
  format="Cours à l'unité, sans abonnement ; hip-hop, street styles, afro et heels, du niveau intermédiaire au niveau pro ; choisir « Intermediate » ou « Open » dans le planning.",
  about="Le grand centre de danse de Broadway : le plus de cours de hip-hop de la ville, avec des cours intermédiaires chaque jour, aussi en fin d'après-midi et le week-end.",
  desc="Le centre de danse le plus fréquenté de Manhattan, près de Times Square, où passent danseurs pros et amateurs. On y trouve du hip-hop chaque jour à plusieurs niveaux : les cours « Intermediate » et « Open » conviennent pour danser sur la musique et apprendre des chorégraphies, sans esprit de compétition. Aussi du street jazz, de l'afro et du heels. Arriver 45 min avant son premier cours pour créer son compte.",
  priceNote="29 $ le cours ; 5 cours 120 $, 10 cours 230 $ (valables 2 mois)",
  booking="Compte gratuit et réservation sur broadwaydancecenter.com ; sans réservation possible selon les places.",
  tags=[TAG, "Cours", "Danse", "Intermédiaire", "Drop-in", "Times Square"], url="https://broadwaydancecenter.com/drop-in-classes",
  rating=f"Centre de danse de référence ; tarifs et dates relevés sur broadwaydancecenter.com le {D}",
  verification=V("site officiel (tarifs, plus de 300 cours par semaine)"),
  sources=["https://broadwaydancecenter.com/about/class-rates-policies", "https://broadwaydancecenter.com/drop-in-classes", "https://www.timeout.com/newyork/dance/best-hip-hop-dance-classes-in-nyc"],
  trip="Métro 6 jusqu'à Grand Central, navette S jusqu'à Times Sq puis 8 min à pied, environ 35 min",
  _enrich=[None, "Cours de danse", "US", [40.7595, -73.98957]]),
 dict(NA, **P2, id="r1007", name="Steps on Broadway : hip-hop débutant avancé (pour qui danse déjà), Upper West Side",
  category="Cours & Ateliers", zone="Midtown",
  address="2121 Broadway (angle 74th St), New York, NY 10023",
  hours=f"Jusqu'à 50 cours par jour, 7 jours sur 7 ; hip-hop débutant avancé plusieurs fois par semaine (planning sur stepsnyc.com, relevé le {D})",
  format="Cours à l'unité ; le niveau « advanced beginner » demande au moins deux ans de pratique : bon niveau pour une danseuse amatrice qui veut progresser sans compétition.",
  about="Le grand studio de l'Upper West Side : des cours de hip-hop pour danseuses qui ont déjà quelques années de pratique.",
  desc="Studio mythique de l'Upper West Side, au-dessus de Broadway. Jusqu'à 50 cours par jour : le hip-hop « advanced beginner » s'adresse à qui a au moins deux ans de pratique, pour travailler le groove et les chorégraphies. Studios lumineux, ambiance de danseurs du quartier.",
  priceNote="25 $ le cours (26 $ dès le 4 janv. 2027) ; 10 cours 220 $ (valables 60 jours)",
  booking="Réservation en ligne sur stepsnyc.com ou à l'accueil.",
  tags=[TAG, "Cours", "Danse", "Intermédiaire", "Drop-in", "Upper West Side"], url="https://www.stepsnyc.com/",
  rating=f"Studio de référence ; dates et tarifs relevés sur stepsnyc.com le {D}",
  verification=V("stepsnyc.com (tarifs 2026-2027, adresse), Time Out (niveau débutant avancé)"),
  sources=["https://www.stepsnyc.com/classes/rates-regulations/", "https://www.timeout.com/newyork/dance/best-hip-hop-dance-classes-in-nyc"],
  trip="Métro 6 jusqu'à 96 St, bus M96 jusqu'à Broadway puis métro 1 jusqu'à 72 St, environ 35 min",
  _enrich=[None, "Cours de danse", "US", [40.78067, -73.9817]]),
]

# Fiches existantes rattachées à la rubrique (tag) et complétées.
PATCH = {
 "r092": dict(tags_add=[TAG, "Hip-hop"], format="Hip-hop à tous les niveaux, dont Advanced Beginner, Intermediate/Advanced et Open (profs : Robin Dunn, Yancy Greene, Antonio Jefferson, Jonathan Lee, Aaron Thomas, Amy Mitchell) ; aussi house et heels (ailey.org, 19 déc. 2026)."),
 "r093": dict(tags_add=[TAG, "Danser"]),
 "r963": dict(tags_add=[TAG]),
 "r921": dict(tags_add=[TAG]),
}

EVENTS = [
 dict(id="e301", name="Happy hours dansants de S.O.B.'s (Rhythm Revue, soul line dance, hip-hop et R&B des années 90)",
  kind="Musique & danse", zone="Downtown", where="S.O.B.'s, Hudson Square", address="204 Varick St, New York, NY 10014",
  months=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  pattern="Plusieurs fois par mois, en début de soirée (18h-22h) : le programme de S.O.B.'s annonce les dates.",
  dates=[{"start": "2026-10-09", "end": "2026-10-09", "label": "Rhythm Revue, ven. 9 oct. 2026, 18h-22h30"},
         {"start": "2026-11-29", "end": "2026-11-29", "label": "Soul line dance, sam. 29 nov. 2026, 18h"}],
  free=False, price="Gratuit sur RSVP entre 18h et 18h30, sinon 15 à 25 $", gf="na", gfNote="",
  desc="Des soirées dansantes à l'heure de l'apéro, pour rentrer tôt. « Rhythm Revue », la soirée soul, R&B et dance des années 80-90 qui tourne depuis 1991, avec des DJ de la radio 98.7 Kiss FM. « Soul Line Dance » : un cours de line dance soul pour tous niveaux (Go Hard Dance) puis la piste avec DJ Mike Doelo. Et des happy hours hip-hop et R&B des années 90. On peut dîner sur place.",
  tip="Réserver le RSVP gratuit sur sobs.com et arriver avant 18h30. 18+ ou 21+ selon la soirée, pièce d'identité. Métro 1 à Houston St, à 1 minute.",
  url="https://sobs.com", sources=["https://de.ra.co/events/2540157", "https://sobs.com/events/soul-line-dance-saturday-dance-class-happy-hour/", "https://sobs.com/events/soul-line-dance-saturday", "https://events.amny.com/event/90s-hip-hop-rnb-happy-hour-party"]),
 dict(id="e302", name="Everyday People (la day party hip-hop, afrobeats et R&B, l'été)",
  kind="Musique & danse", zone="Downtown", where="Rooftop du Pier 17 (Seaport) ; aussi Elsewhere (Bushwick) en septembre", address="89 South St, New York, NY 10038",
  months=[6, 7, 8, 9],
  pattern="L'été, le samedi ou le dimanche après-midi (de 15h à 22h), une à trois dates par saison.",
  dates=[{"start": "2026-08-15", "end": "2026-08-15", "label": "Rooftop du Pier 17, sam. 15 août 2026, 15h-22h"},
         {"start": "2026-09-13", "end": "2026-09-13", "label": "Elsewhere (Bushwick), dim. 13 sept. 2026, dès 16h"}],
  free=False, price="Billet payant (AXS), prix selon la date", gf="na", gfNote="",
  desc="Née en 2012 comme un brunch dansant entre New-Yorkais stylés, Everyday People est devenue la grande fête de jour de la ville : DJ hip-hop, afrobeats, reggae et R&B, une foule bien habillée qui danse du début à la fin, en plein jour, avec la vue sur le pont de Brooklyn depuis le rooftop du Pier 17.",
  tip="Les billets partent vite : suivre l'annonce au printemps. La fête a lieu même sous la pluie. Rentrer de jour ou en début de soirée par le métro 2/3 à Fulton St.",
  url="https://theseaport.nyc/events/everyday-people/", sources=["https://theseaport.nyc/events/everyday-people/", "https://www.timeout.com/newyork/nightlife/everyday-people", "https://songkick.com/concerts/43138940-everyday-people-at-elsewhere"]),
 dict(id="e303", name="Soul Summit à Fort Greene Park (danse en plein air, gratuit, le dimanche)",
  kind="Musique & danse", zone="Brooklyn", where="Fort Greene Park, Brooklyn", address="Fort Greene Park, DeKalb Ave et S Portland Ave, Brooklyn, NY 11205",
  months=[6, 7, 8],
  pattern="Certains dimanches de l'été, de 15h à 20h.",
  dates=[{"start": "2026-08-09", "end": "2026-08-09", "label": "dim. 9 août 2026, 15h-20h"}],
  free=True, price="Gratuit", gf="na", gfNote="",
  desc="Depuis 2002, le collectif de DJ Soul Summit transforme une pelouse de Fort Greene Park en piste de danse géante : soulful house, soul et funk, des danseurs de house et de hip-hop de tous les âges, des familles, des stands de nourriture. Une fête de quartier où tout le monde danse, sans billet.",
  tip="Arriver par le côté sud du parc (DeKalb Ave, métro B/Q/R à DeKalb Av ou G à Fulton St) et rester de jour ; ne pas traverser le parc vers le nord-est (Myrtle Ave, autour de North Oxford Walk : secteur à éviter le soir).",
  url="https://www.fortgreenepark.org/all-programs/soul-summit", sources=["https://www.fortgreenepark.org/all-programs/soul-summit", "https://www.fortgreenepark.org/calendar/soul-summit-080926", "https://www.timeout.com/newyork/music/meet-the-djs-whove-been-blanketing-fort-greene-in-house-music-for-a-quarter-century"]),
 dict(id="e304", name="First Saturdays du Brooklyn Museum (DJ et danse au musée, gratuit)",
  kind="Musique & danse", zone="Brooklyn", where="Brooklyn Museum, Beaux-Arts Court", address="200 Eastern Pkwy, Brooklyn, NY 11238",
  months=[2, 3, 4, 5, 6, 8],
  pattern="Le premier samedi de certains mois (février à août), en soirée.",
  dates=[{"start": "2026-02-07", "end": "2026-02-07", "label": "sam. 7 févr. 2026"}, {"start": "2026-08-01", "end": "2026-08-01", "label": "sam. 1er août 2026"}],
  free=True, price="Gratuit sur inscription", gf="na", gfNote="",
  desc="Le musée ouvre le soir et devient une fête : DJ dans la grande cour Beaux-Arts où l'on danse sous la verrière, concerts, visites des expositions, marché d'artistes. La programmation met souvent à l'honneur les cultures noires de Brooklyn (en février 2026 : hommage à la poétesse Jayne Cortez, écoute de Fela Kuti, DJ Auntie Spice).",
  tip="Les inscriptions gratuites ouvrent environ trois semaines avant (d'abord aux membres) : s'inscrire dès l'ouverture. Métro 2/3 à Eastern Pkwy-Brooklyn Museum, juste devant.",
  url="https://www.brooklynmuseum.org/visit/first_saturdays", sources=["https://brooklynmuseum.org/press/first-saturdays-2026", "https://www.brooklynmuseum.org/visit/first_saturdays"]),
 dict(id="e305", name="Red Bull Dance Your Style NYC (battle où le public vote, au Brooklyn Museum)",
  kind="Musique & danse", zone="Brooklyn", where="Brooklyn Museum, Beaux-Arts Court", address="200 Eastern Pkwy, Brooklyn, NY 11238",
  months=[4],
  pattern="Au printemps (avril en 2026) : qualification new-yorkaise du championnat.",
  dates=[{"start": "2026-04-11", "end": "2026-04-11", "label": "sam. 11 avr. 2026"}],
  free=False, price="Billet ou inscription selon l'édition (site de Red Bull)", gf="na", gfNote="",
  desc="Un battle de danse de rue tous styles (hip-hop, popping, krump, house, voguing) sans jury : les danseurs ne savent pas quel morceau va passer et improvisent, et c'est le public qui vote en direct pour faire passer l'un ou l'autre. Une soirée à voir, très vivante.",
  tip="Surveiller l'annonce sur le site de Red Bull (février-mars). Métro 2/3 à Eastern Pkwy-Brooklyn Museum.",
  url="https://www.redbull.com/us-en/event-series/red-bull-dance-your-style-usa", sources=["https://www.amny.com/news/red-bull-dance-your-style-brooklyn-museum/", "https://www.brooklynpaper.com/brooklyn-museum-red-bull-dance-your-style"]),
 dict(id="e306", name="Battles de danse hip-hop à voir : Motion/Matter (PAC NYC) et Street Dance Takeover (Lincoln Center)",
  kind="Musique & danse", zone="Partout", where="PAC NYC (World Trade Center) en mars ; Lincoln Center en août", address="251 Fulton St, New York, NY 10007",
  months=[3, 8],
  pattern="Motion/Matter au printemps (mars) ; Street Dance Takeover un dimanche d'août, gratuit.",
  dates=[{"start": "2026-03-21", "end": "2026-03-21", "label": "Motion/Matter, sam. 21 mars 2026, 17h"},
         {"start": "2026-08-02", "end": "2026-08-02", "label": "Street Dance Takeover, dim. 2 août 2026, dès 14h (gratuit)"}],
  free=False, price="Motion/Matter 24 à 129 $ ; Street Dance Takeover gratuit", gf="na", gfNote="",
  desc="Deux rendez-vous pour voir les meilleurs danseurs de rue de New York. Motion/Matter : battle tous styles (locking, popping, breaking) dans la salle du Perelman Performing Arts Center, jury et prix. Street Dance Takeover : une journée gratuite au Lincoln Center, battle tous styles, spectacle, histoire des danses hip-hop et atelier de danse africaine de rue où l'on danse aussi.",
  tip="Motion/Matter : billets sur pacnyc.org ou via TDF (moins cher). Street Dance Takeover : arriver tôt ou réserver la « Fast Track » le lundi d'avant à midi. Métro 1 à 66 St-Lincoln Center ; R/W à Cortlandt St pour PAC NYC.",
  url="https://lincolncenter.org/series/summer-for-the-city/street-dance-takeover-beats-battles-and-breaking", sources=["https://www.tdf.org/shows/22800/motion-matter-all-styles-dance-battle-2026/", "https://lincolncenter.org/series/summer-for-the-city/street-dance-takeover-beats-battles-and-breaking"]),
]

x = json.loads(XP.read_text(encoding="utf-8"))
d = json.loads(DP.read_text(encoding="utf-8"))
ev = json.loads(EP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
for n in NEW:
    n = dict(n); desc = n.pop("desc")
    d["places"][n["id"]] = desc
    if n["id"] in ids: x["places"][ids.index(n["id"])] = n
    else: x["places"].append(n)
for i, patch in PATCH.items():
    cur = x["patches"].setdefault(i, {})
    for k, v in patch.items():
        if k == "tags_add":
            tags = cur.setdefault("tags_add", [])
            tags += [t for t in v if t not in tags]
        else:
            cur[k] = v
# Ailey : le descriptif mentionnait seulement samba, afro et salsa.
HIP = " Aussi du hip-hop jusqu'au niveau intermédiaire-avancé, de la house et du heels."
if HIP not in d["places"]["r092"]: d["places"]["r092"] += HIP
eids = [e["id"] for e in ev["events"]]
for e in EVENTS:
    if e["id"] in eids: ev["events"][eids.index(e["id"])] = e
    else: ev["events"].append(e)
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
EP.write_text(json.dumps(ev, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(NEW)} fiches (r1001-r1007), {len(EVENTS)} événements (e301-e306), {len(PATCH)} fiches taguées")
