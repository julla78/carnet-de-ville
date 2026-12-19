#!/usr/bin/env python3
"""Coiffeurs : coupe visagiste et coloristes très bien notés, partout dans Manhattan (19 déc. 2026).
Demande de Julie : retirer l'adresse présentée pour les cheveux bouclés (r443 Onur Salon) et viser des salons
de coupe visagiste (coupe adaptée au visage) et de bons coloristes, n'importe où dans Manhattan, avec des notes
excellentes (Google 4,9 ou plus avec plusieurs centaines d'avis, Yelp en second avis). Prix ni luxe ni discount.
Fiches r691-r696 (plage Beauté). Gardés : r439, r441, r442.
Sécurité : chaque adresse et le trajet à pied depuis les stations proches comparés aux zones de js/zones.js :
aucune zone à moins de 500 m, sauf la station 96 St (Q) pour Davida (Washington Houses à 85 m) : arrivée par 86 St.
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "19 déc. 2026"
def V(extra): return f"Vérifié le {D} : en activité, note Google relevée ; adresse et trajet à pied depuis le métro contrôlés contre les zones à éviter le soir ; {extra}"
BASE = dict(gf="na", gfLabel="Sans objet", gfNote="Sans objet.", seasons=[], toConfirm=False, auditNote="",
            category="Beauté", price="$$", priceFlags={"free": False, "min": 2, "max": 3})
TAGS = ["Beauté", "Cheveux", "Coupe visagiste", "Coloriste"]
HN = "heure de New York"

NEW = [
 dict(BASE, id="r691", name="MEY New York (coupe visagiste à la japonaise, East Village)", zone="Downtown",
  address="90 E 3rd St, New York, NY 10003 (entre 1st et 2nd Ave)",
  hours=f"Lun, mar, jeu-dim 11h-19h, fermé le mer ({HN}, site et page de réservation, relevé le {D})",
  about="Salon tenu par des coiffeurs venus de Tokyo : coupes précises, pensées pour le visage et faciles à coiffer chez soi.",
  desc="Un petit salon japonais calme et très propre, dans l'East Village. Chaque coupe commence par un long échange sur le visage, la façon de se coiffer le matin et la repousse ; les avis parlent de « précision » et de coupes qui tombent bien même sans brushing. On choisit son coiffeur selon son niveau (Director, Master, Owner), ce qui fait varier le prix. Couleur et balayage aussi, avec des produits japonais.",
  priceNote="Coupe 120-170 $ (coiffeur « Director »), 160-210 $ (Master), 230-275 $ (propriétaire) ; couleur une teinte jusqu'à 150 $ ; balayage jusqu'à 250 $ (site du salon, déc. 2026)",
  booking="Réservation en ligne (Square) ou par e-mail et Instagram : le téléphone répond peu. Envoyer une photo pour un devis couleur.",
  tags=TAGS + ["East Village"], url="https://meynewyork.com",
  rating=f"5,0/5 sur Google (1 500 avis) ; 4,9/5 sur Yelp (170 avis), relevé le {D}",
  verification=V("site officiel (tarifs, coiffeurs, jour de fermeture), page de réservation Square (horaires)"),
  sources=["Google Maps", "https://meynewyork.com", "Yelp"],
  trip="≈ 30 min : ligne 6 jusqu'à Bleecker St, puis 10 min à pied par E Houston St ; ou métro F jusqu'à 2 Av (3 min à pied)",
  access="Venir par le métro F à 2 Av (3 min) ou la ligne 6 à Bleecker St (10 min par Houston St) : rues animées, aucune zone à éviter sur le chemin",
  _enrich=[None, "Coiffure & brushing", None, [40.72453, -73.98788]]),
 dict(BASE, id="r692", name="Shear Bliss NYC (coupe et couleur, Kips Bay)", zone="Midtown",
  address="397 3rd Ave, New York, NY 10016 (entre 28th et 29th St)",
  hours=f"Lun-ven 9h-20h, sam 9h-19h, dim 10h-18h ({HN}, site officiel, relevé le {D})",
  about="Grand salon très demandé : les clientes y viennent pour une coupe qui « encadre le visage » et pour le balayage.",
  desc="Un salon lumineux sur la 3e Avenue, avec plus de 1 500 avis Google presque tous à 5 étoiles. Les avis reviennent sur deux points : une coupe qui encadre le visage et des couleurs bien fondues, naturelles. Bon rapport qualité-prix pour une coupe ou une couleur simple ; le balayage et les grosses transformations coûtent nettement plus.",
  priceNote="Coupe et brushing 120 $ (shampooing et coupe seuls 90 $) ; couleur une teinte 99 $ ; balayage 395 $ ; + 5 $ de frais et 4 % de supplément (site du salon, déc. 2026)",
  booking="Réservation en ligne (site du salon) ou par téléphone au (212) 213-6050.",
  tags=TAGS + ["Ligne 6"], url="https://shearblissnyc.com",
  rating=f"4,9/5 sur Google (1 500 avis) ; 4,8/5 sur Yelp (897 avis), relevé le {D}",
  verification=V("site officiel (tarifs, horaires)"),
  sources=["Google Maps", "https://shearblissnyc.com", "https://shearblissnyc.com/contacts-us", "Yelp"],
  trip="≈ 20 min : ligne 6 jusqu'à 28 St, puis 5 min à pied vers l'est",
  access="Venir par la ligne 6 à 28 St (Park Ave South), puis E 28th St jusqu'à la 3e Avenue : aucune zone à éviter sur le chemin",
  _enrich=[None, "Coiffure & brushing", None, [40.74206, -73.98041]]),
 dict(BASE, id="r693", name="Palms Salon (coupe et couleur, Gramercy)", zone="Downtown",
  address="353 E 15th St, 1er étage, New York, NY 10003 (entre 1st et 2nd Ave)",
  hours=f"Lun-ven 10h-20h, sam-dim 10h-19h ({HN}, Yelp et Apple Plans, relevé le {D})",
  about="Salon à taille humaine, réputé pour ses coupes sur mesure et ses balayages, à des prix « raisonnables pour New York » selon les avis.",
  desc="Au premier étage d'un immeuble de la 15e Rue, un salon de quartier sans chichis où les avis parlent de coupes qui dépassent les attentes et d'un vrai talent pour la couleur. Les tarifs de balayage sont affichés par taille (de la petite touche lumineuse à la transformation), ce qui évite les mauvaises surprises.",
  priceNote="Coupe 105-135 $ ; couleur racines 125-145 $, couleur complète 255 $ ; balayage à partir de 225 $ (petite taille) (site du salon, déc. 2026)",
  booking="Sur rendez-vous, en ligne sur le site ou au (646) 599-3342.",
  tags=TAGS, url="https://palms-salon.com",
  rating=f"4,9/5 sur Google (1 400 avis) ; 4,8/5 sur Yelp (517 avis), relevé le {D}",
  verification=V("site officiel (tarifs, adresse), Yelp et Apple Plans (horaires)"),
  sources=["Google Maps", "https://palms-salon.com/services", "Yelp"],
  trip="≈ 25 min : ligne 6 jusqu'à 14 St-Union Sq, puis métro L jusqu'à 1 Av (2 min à pied)",
  access="Venir par le métro L à 1 Av, puis E 15th St (2 min) : aucune zone à éviter sur le chemin",
  _enrich=[None, "Coiffure & brushing", None, [40.73226, -73.98229]]),
 dict(BASE, id="r694", name="Unfade x Muze (coupe et couleur, Chelsea)", zone="Downtown",
  address="141 W 20th St, New York, NY 10011 (entre 6th et 7th Ave)",
  hours=f"Tous les jours 11h-20h ({HN}, site officiel, relevé le {D})",
  about="Salon de Chelsea aux 1 100 avis Google : coupes précises, classiques ou tendance, et couleurs naturelles.",
  desc="Un salon élégant de Chelsea où les avis disent que la coiffeuse « a compris ce qui irait à mon visage » avant de couper. Spécialités : coupes précises, classiques ou plus mode, et couleurs naturelles bien fondues (balayage, couleur fondue). Les tarifs dépendent de la longueur et du niveau du coiffeur ; l'équipe est moins chère que le directeur artistique.",
  priceNote="Coupe et brushing 100-150 $ avec l'équipe (120-200 $ avec le directeur) selon la longueur ; couleur racines dès 140 $ ; balayage partiel 250-350 $ (site du salon, déc. 2026)",
  booking="Réservation en ligne sur le site (choisir le service selon la longueur) ; annulation moins de 24 h avant facturée 50 %.",
  tags=TAGS + ["Chelsea"], url="https://www.unfadexmuze.com",
  rating=f"4,9/5 sur Google (1 100 avis) ; 4,8/5 sur Yelp (1 205 avis), relevé le {D}",
  verification=V("site officiel (tarifs, horaires, conditions)"),
  sources=["Google Maps", "https://www.unfadexmuze.com/services-1", "https://www.unfadexmuze.com/about", "Yelp"],
  trip="≈ 30 min : ligne 6 jusqu'à 23 St, puis 12 min à pied vers l'ouest ; ou ligne 1 jusqu'à 18 St (3 min à pied)",
  access="Venir par la ligne 1 à 18 St ou les lignes F/M à 23 St : rues commerçantes, aucune zone à éviter sur le chemin",
  _enrich=[None, "Coiffure & brushing", None, [40.74193, -73.99573]]),
 dict(BASE, id="r695", name="Davida Salon (coupe et couleur, Yorkville)", zone="East Harlem & UES (103 St)",
  address="1711 2nd Ave, New York, NY 10128 (entre 88th et 89th St) ; 2e salon au 820 Broadway (Union Square)",
  hours=f"Lun-ven 8h-20h, sam 8h-19h, dim 10h-19h ({HN}, site officiel, relevé le {D})",
  about="Le salon de coupe et de couleur le mieux noté de l'Upper East Side : coupes adaptées au style de chacune, balayage, brushing.",
  desc="Un salon chaleureux de Yorkville, ouvert tôt le matin, où les avis insistent sur des coiffeuses qui prennent le temps de chercher « la meilleure coupe pour vous » et sur des balayages miel très naturels. Le même salon a une deuxième adresse à Union Square, notée 5,0/5, pratique avant ou après une sortie Downtown.",
  priceNote="Coupe et brushing 120-155 $ selon le coiffeur ; couleur complète 155-185 $ ; balayage 325-400 $ (site du salon, déc. 2026)",
  booking="Réservation en ligne ou au (212) 722-5900 ; accepte aussi les clientes sans rendez-vous selon les places.",
  tags=TAGS + ["Ligne 6"], url="https://davidasalonny.com",
  rating=f"4,9/5 sur Google (1 000 avis) ; 4,6/5 sur Yelp (859 avis), relevé le {D}",
  verification=V("site officiel (tarifs, horaires, deux adresses)"),
  sources=["Google Maps", "https://davidasalonny.com/hair-services", "https://davidasalonny.com/hair-salon-manhattan", "Yelp"],
  trip="≈ 15 min : ligne 6 jusqu'à 86 St, puis 8 min à pied par la 86th St et la 2e Avenue ; ou métro Q jusqu'à 86 St (2 min)",
  access="Venir par la ligne 6 ou le métro Q à 86 St ; ne pas descendre à 96 St : l'arrivée longe Washington Houses (secteur à éviter le soir)",
  _noWalk103=True,  # la marche depuis 103 St descend Lexington Ave et croise E 102nd St
  _enrich=[None, "Coiffure & brushing", None, [40.77970, -73.95075]]),
 dict(BASE, id="r696", name="Bon Bon Salon (coupe et couleur, Murray Hill)", zone="Midtown",
  address="353 Lexington Ave, New York, NY 10016 (entre 39th et 40th St)",
  hours=f"Lun-sam 9h-20h, dim 10h-19h ({HN}, page de réservation Fresha, relevé le {D})",
  about="Salon de Murray Hill aux 2 400 avis Google, à deux pas de Grand Central : coupes, balayage et mèches.",
  desc="Un grand salon très fréquenté, à quatre minutes de Grand Central, pratique en sortant du travail. Les avis Google saluent des coupes « exactement comme je voulais » et des couleurs soignées ; sur Yelp la note est plus mesurée (4,4/5) : bien préciser ce qu'on veut, photos à l'appui, et demander une coiffeuse expérimentée en coupe.",
  priceNote="Coupe et brushing dès 120 $ (coupe seule dès 100 $) ; retouche couleur racines dès 100 $ (Fresha, déc. 2026)",
  booking="Réservation en ligne (Fresha, depuis le site) ou au (212) 286-5300.",
  tags=TAGS + ["Ligne 6"], url="https://www.bon-bon.com",
  rating=f"4,9/5 sur Google (2 400 avis) ; 4,4/5 sur Yelp (283 avis), relevé le {D}",
  verification=V("Fresha (tarifs, horaires), site officiel"),
  sources=["Google Maps", "https://www.fresha.com/a/bon-bon-salon-new-york-353-lexington-avenue-733o471k", "https://www.bon-bon.com", "Yelp"],
  trip="≈ 15 min : ligne 6 jusqu'à Grand Central-42 St, puis 4 min à pied par Lexington Ave",
  access="Venir par la ligne 6 à Grand Central-42 St, puis Lexington Ave : aucune zone à éviter sur le chemin",
  _enrich=[None, "Coiffure & brushing", None, [40.74992, -73.97683]]),
]
REMOVE = ["r443"]  # présenté pour les cheveux bouclés : retiré à la demande de Julie

x = json.loads(XP.read_text(encoding="utf-8"))
d = json.loads(DP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
for n in NEW:
    n = dict(n); desc = n.pop("desc")
    d["places"][n["id"]] = desc
    if n["id"] in ids: x["places"][ids.index(n["id"])] = n
    else: x["places"].append(n)
for i in REMOVE:
    x["patches"].setdefault(i, {})["_remove"] = True
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(NEW)} fiches coiffure (r691-r696), {len(REMOVE)} retirée")
