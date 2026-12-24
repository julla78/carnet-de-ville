#!/usr/bin/env python3
"""Perles des quartiers presque vides du filtre « Où ? ». Lot 1, Manhattan : fiches r1201-r1224, retenues dans la liste
cochable (Frenchette et Pisillo écartés par elle ; Caffè Roma 4,1 et Penelope 4,2 retirés après
vérification, sous le seuil de 4,3 des perles ; Gigino at Wagner Park fermé, le pavillon a changé d'exploitant).
Vérifié le 20 déc. 2026 sur Google Maps (navigateur intégré) : ouvert, note, nombre d'avis,
coordonnées, horaires habituels (ceux de la semaine de Noël ignorés), places dehors.
Trajet à pied depuis la station la plus proche contrôlé contre js/zones.js (3 tracés, marge 25 m) :
aucun ne traverse ni ne frôle une zone.
seuil STRICT de 4,5 sur Google. Les fiches du lot notées sous 4,5
sont retirées par un patch « _remove » (DROP ci-dessous) : Square Diner, Nish Nush, Le District, Adrienne's, Leo's, Kong Sihk Tong,
Saravanaa Bhavan, Ess-a-Bagel, Friend of a Farmer, Pete's Tavern, Fanelli, Il Buco, Le Chéile, Salento, Max Soha.
Relançable (idempotent). À lancer avant tools/build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, str(ROOT / "tools"))
from practical import fmt_week  # noqa: E402

XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "20 déc. 2026"
SEL = "Perle de quartier"
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]


def mins(t):
    t = t.strip().lower()
    ap = t[-1] if t[-1] in "ap" else None
    t = t.rstrip("ap")
    h, m = (t.split(":") + ["0"])[:2]
    h, m = int(h), int(m)
    if ap == "p" and h != 12:
        h += 12
    if ap == "a" and h == 12:
        h = 0
    return h * 60 + m


def week(maps):
    """« Su 8a–6p|Mo 8a–4p|… » (Google Maps, en anglais) -> {"0": [[480, 960]], …} (0 = lundi)."""
    out = {}
    for part in maps.split("|"):
        day, rng = part.split(" ", 1)
        if rng.strip() == "Closed":
            continue
        for r in rng.split(","):
            a, b = r.split("–")
            if not a[-1] in "ap" and b[-1] in "ap":  # « 12–10p » : même moitié de journée que la fin… sauf midi
                a = a + ("p" if a.startswith("12") or b[-1] == "p" and int(a.split(":")[0]) < int(b.rstrip("ap").split(":")[0]) else b[-1])
            s, e = mins(a), mins(b)
            if e <= s:
                e += 1440
            out.setdefault(str(DAYS.index(day)), []).append([s, e])
    return out


def H(maps, src="Google Maps"):
    return f"{fmt_week(week(maps))} ({src}, horaires habituels relevés le {D})"


def R(note, n):
    return f"{note}/5 sur Google ({n} avis), relevé le {D}"


def P(sym):
    k = len(sym)
    return dict(price=sym, priceFlags={"free": False, "min": k, "max": k})


V = (f"Vérifié le {D} sur Google Maps : ouvert, note, horaires habituels ; trajet à pied depuis le métro "
     f"contrôlé contre les zones à éviter")
BASE = dict(category="Restaurants & Cafés", seasons=[], toConfirm=False, auditNote="", booking="Sans réservation.")
NA = dict(gf="na", gfLabel="")
PEU = dict(gf="peu", gfLabel="Peu d'options GF")
OPT = dict(gf="options", gfLabel="Options GF")
OUT_T = "Google Maps : type de places « Outdoor patio / terrace » (relevé le 20 déc. 2026)"


def OC(pos):
    return f"sujet d'avis Google « outdoor seating » ({pos} avis positifs) (relevé le 20 déc. 2026)"


def maps(q):
    from urllib.parse import quote
    return "https://www.google.com/maps/search/?api=1&query=" + quote(q)


NEW = [
 dict(BASE, **NA, **P("$"), id="r1201", name="Square Diner (diner dans un wagon de 1922, TriBeCa)", zone="Downtown",
  address="33 Leonard St (angle Varick St), TriBeCa, New York, NY 10013",
  hours=H("Su 8a–6p|Mo 8a–4p|Tu 8a–4p|We 8a–9p|Th 8a–9p|Fr 8a–9p|Sa 8a–7p"),
  about="Diner installé dans un ancien wagon-restaurant, l'un des derniers de Manhattan : petit-déjeuner américain, burgers, milkshakes.",
  desc="Le wagon chromé posé au coin de Leonard St et Varick St depuis les années 1920 : comptoir, banquettes, serveuses qui connaissent les habitués. Pancakes, œufs, burgers et milkshakes à prix doux, au milieu d'un quartier très cher.",
  priceNote="Environ 20 à 40 $ par personne (avis Google)", tags=["Diner", "Petit-déjeuner", "Institution", "Petit prix", SEL],
  url="http://squarediner.com/", rating=R("4,4", "1446"), verification=V, sources=[maps("Square Diner 33 Leonard St New York")],
  trip="Métro 1 jusqu'à Franklin St, puis 2 min à pied", outdoor="terrasse", outdoorSource=OC(12),
  _enrich=["Américaine", "Restaurant", "US", [40.71849, -74.00725]]),
 dict(BASE, **OPT, **P("$"), id="r1202", name="Nish Nush (falafels et houmous végétariens, TriBeCa)", zone="Downtown",
  address="88 Reade St (entre Church St et W Broadway), TriBeCa, New York, NY 10013",
  hours=f"Tous les jours 11h-22h (Restaurantji, relevé le {D})",
  gfNote="Cuisine végétarienne du Moyen-Orient : houmous, falafels et salades sont souvent naturellement sans gluten ; demander pour la friture.",
  about="Comptoir végétarien du Moyen-Orient : falafels, houmous, bols et salades.",
  desc="Petite salle simple et lumineuse près de Chambers St. Falafels croustillants, houmous crémeux, bols colorés et salades : tout est végétarien, beaucoup de plats sont naturellement sans gluten, et l'addition reste légère pour TriBeCa.",
  priceNote="Environ 15 à 25 $ par personne", tags=["Végétarien", "Moyen-Orient", "Déjeuner", "Petit prix", SEL],
  url="https://nishnushnyc.com/", rating=R("4,4", "1819"), verification=V, sources=[maps("Nish Nush 88 Reade St New York")],
  trip="Métro 1, 2 ou 3 jusqu'à Chambers St, puis 3 min à pied",
  _enrich=["Moyen-orientale", "Comptoir & street food", "INTL", [40.71562, -74.00765]]),
 dict(BASE, **PEU, **P("$$"), id="r1203", name="Gotan (café-cantine lumineux, TriBeCa)", zone="Downtown",
  address="130 Franklin St (entre Varick St et W Broadway), TriBeCa, New York, NY 10013",
  hours=H("Su 8a–5p|Mo 8a–5p|Tu 8a–5p|We 8a–5p|Th 8a–5p|Fr 8a–5p|Sa 8a–5p"),
  about="Café de jour : petits-déjeuners, bols, sandwichs et pâtisseries, dans une grande salle claire.",
  desc="Grande salle claire aux tables de bois, à deux pas du métro Franklin St. On y vient pour un café et une pâtisserie, un petit-déjeuner ou un bol à midi, au calme, dans l'un des rares endroits abordables de TriBeCa.",
  priceNote="Environ 20 à 30 $ par personne (avis Google)", tags=["Café", "Petit-déjeuner", "Brunch", SEL],
  url="https://www.gotancafe.com/", rating=R("4,5", "1037"), verification=V, sources=[maps("Gotan 130 Franklin St New York")],
  trip="Métro 1 jusqu'à Franklin St, puis 1 min à pied",
  _enrich=["Américaine", "Café", "US", [40.71926, -74.00661]]),
 dict(BASE, **PEU, **P("$$"), id="r1205", name="Le District (marché français couvert, Brookfield Place)", zone="Downtown",
  address="Brookfield Place, 225 Liberty St, Battery Park City, New York, NY 10281",
  hours=H("Su 10a–8:30p|Mo 7:30a–10p|Tu 7:30a–10p|We 7:30a–10p|Th 7:30a–10p|Fr 7:30a–10p|Sa 10a–10p"),
  about="Grande halle gourmande à la française : boulangerie, fromagerie, café, comptoirs et brasserie, au bord de l'Hudson.",
  desc="Une halle à la française dans Brookfield Place : boulangerie, fromages, épicerie, café, comptoirs de crêpes ou de plats du jour et une brasserie. À l'abri quand il pleut, avec la marina et l'Hudson juste derrière les vitres.",
  priceNote="Environ 20 à 40 $ par personne (avis Google)", tags=["Français", "Marché", "À l'abri", SEL],
  url="https://www.ledistrict.com/", rating=R("4,3", "2518"), verification=V, sources=[maps("Le District 225 Liberty St New York")],
  trip="Métro 1 jusqu'à WTC Cortlandt, puis 5 min à pied par le passage couvert", outdoor="terrasse", outdoorSource=OC(11),
  _enrich=["Française", "Marché couvert", "FR", [40.71272, -74.01571]]),
 dict(BASE, **PEU, **P("$$"), id="r1206", name="Adrienne's Pizzabar (pizza fine dans Stone Street)", zone="Downtown",
  address="54 Stone St (ruelle pavée), Financial District, New York, NY 10004",
  hours=H("Su 11:30a–10p|Mo 11:30a–10p|Tu 11:30a–11p|We 11:30a–11p|Th 11:30a–11p|Fr 11:30a–11p|Sa 11:30a–12a"),
  about="Pizza à pâte fine et pâtes, dans Stone Street, la ruelle pavée du XVIIe siècle, avec tables dehors.",
  desc="Stone Street est l'une des plus vieilles rues de Manhattan : pavés, façades basses et longues tablées dehors dès les beaux jours. Adrienne's y sert une pizza à pâte très fine, carrée ou ronde, et des pâtes, dans une ambiance de quartier après le bureau.",
  priceNote="Environ 20 à 30 $ par personne (avis Google)", tags=["Pizza", "Rue pavée", "Terrasse", SEL],
  url="https://www.adriennespizzabar.com/adriennes-pizzabar", rating=R("4,4", "2621"), verification=V,
  sources=[maps("Adrienne's Pizzabar 54 Stone St New York")],
  trip="Métro J ou Z jusqu'à Broad St, puis 4 min à pied", outdoor="terrasse", outdoorSource=OC(31),
  _enrich=["Pizza", "Restaurant", "IT", [40.70429, -74.01006]]),
 dict(BASE, **NA, **P("$"), id="r1207", name="Leo's Bagels (bagels roulés à la main, Hanover Square)", zone="Downtown",
  address="3 Hanover Square (angle Pearl St), Financial District, New York, NY 10004",
  hours=H("Su 7a–5p|Mo 6a–4p|Tu 6a–4p|We 6a–4p|Th 6a–4p|Fr 6a–4p|Sa 7a–5p"),
  about="Bagels roulés à la main, cream cheese et saumon fumé, petit-déjeuner des New-Yorkais du sud de Manhattan.",
  desc="Une file d'employés du quartier dès 7 h : bagels roulés et bouillis à la main, cream cheese maison, saumon fumé. À emporter sur Hanover Square ou vers le bord de l'East River à cinq minutes.",
  priceNote="Environ 10 à 15 $", tags=["Bagels", "Petit-déjeuner", "Petit prix", SEL],
  url="https://leosbagels.com/", rating=R("4,3", "2846"), verification=V, sources=[maps("Leo's Bagels 3 Hanover Square New York")],
  trip="Métro J ou Z jusqu'à Broad St, puis 4 min à pied",
  _enrich=["Bagels", "Comptoir & street food", "US", [40.70494, -74.00973]]),
 dict(BASE, **NA, **P("$"), id="r1208", name="Wah Fung No. 1 (porc laqué à petit prix, Chinatown)", zone="Downtown",
  address="79 Chrystie St (entre Hester St et Grand St), Chinatown, New York, NY 10002",
  hours=H("Su 9a–7p|Mo Closed|Tu 9a–7p|We 9a–7p|Th 9a–7p|Fr 9a–7p|Sa 9a–7p"),
  about="Minuscule comptoir cantonais : porc laqué (char siu) et canard rôti sur riz, environ 7 $ l'assiette.",
  desc="Un comptoir de quelques mètres carrés et une file qui avance vite : on choisit porc laqué, canard ou poulet, servis sur du riz avec un peu de chou. Environ 7 $ la grosse portion, à emporter (pas de places assises), à manger au parc Sara D. Roosevelt juste en face.",
  priceNote="Environ 7 $ l'assiette (avis Google)", booking="Sans réservation ; espèces conseillées.",
  tags=["Chinois", "À emporter", "Très petit prix", SEL],
  url="https://wahfungno1fastfood.site/", rating=R("4,5", "3789"), verification=V, sources=[maps("Wah Fung No 1 79 Chrystie St New York")],
  trip="Métro B ou D jusqu'à Grand St, puis 2 min à pied",
  _enrich=["Cantonaise", "Comptoir & street food", "CN", [40.71732, -73.99446]]),
 dict(BASE, **PEU, **P("$"), id="r1209", name="Kong Sihk Tong (café hongkongais, Chinatown)", zone="Downtown",
  address="65 Bayard St (entre Mott St et Elizabeth St), Chinatown, New York, NY 10013",
  hours=H("Su 8a–9p|Mo 8a–9p|Tu 8a–9p|We 8a–9p|Th 8a–9p|Fr 8a–10p|Sa 8a–10p"),
  about="Cha chaan teng, le café populaire de Hong Kong : toasts épais, thé au lait, nouilles, riz au four.",
  desc="Le café à la mode de Hong Kong : toasts épais au beurre de cacahuète ou au lait concentré, thé au lait « soie », nouilles sautées, riz au four gratiné. Décor rétro, prix doux, ouvert du petit-déjeuner au soir.",
  priceNote="Environ 20 à 30 $ par personne (avis Google)", tags=["Hongkongais", "Café", "Petit prix", SEL],
  url=maps("Kong Sihk Tong 65 Bayard St New York"), rating=R("4,4", "1467"), verification=V,
  sources=[maps("Kong Sihk Tong 65 Bayard St New York")],
  trip="Métro J, N, Q, R, W ou 6 jusqu'à Canal St, puis 6 min à pied",
  _enrich=["Hongkongaise", "Café", "HK", [40.71538, -73.99814]]),
 dict(BASE, **NA, **P("$$"), id="r1210", name="Di Palo's Fine Foods (épicerie italienne depuis 1925)", zone="Downtown",
  address="200 Grand St (angle Mott St), Little Italy, New York, NY 10013",
  hours=H("Su 9:30a–5p|Mo 9:30a–6p|Tu 9:30a–6p|We 9:30a–6p|Th 9:30a–6p|Fr 9:30a–6p|Sa 9:30a–6p"),
  about="Épicerie italienne tenue par la même famille depuis 1925 : mozzarella, parmesan et charcuterie à la coupe.",
  desc="Le vrai Little Italy, loin des rabatteurs de Mulberry St : on prend un ticket, on goûte avant d'acheter, et la famille Di Palo explique chaque fromage et chaque jambon. Mozzarella faite le jour même, parmesan affiné, huiles, pâtes, vins italiens à côté.",
  priceNote="Selon les achats", booking="Sans réservation ; un ticket à l'entrée, file le week-end.",
  tags=["Épicerie italienne", "Institution", "À emporter", SEL],
  url=maps("Di Palo's Fine Foods 200 Grand St New York"), rating=R("4,8", "780"), verification=V,
  sources=[maps("Di Palo's Fine Foods 200 Grand St New York")],
  trip="Métro J ou Z jusqu'à Bowery, puis 4 min à pied",
  _enrich=["Italienne", "Épicerie fine", "IT", [40.71923, -73.99654]]),
 dict(BASE, **NA, **P("$"), id="r1211", name="Piemonte Ravioli (fabrique de pâtes fraîches depuis 1920)", zone="Downtown",
  address="190 Grand St (entre Mott St et Mulberry St), Little Italy, New York, NY 10013",
  hours=H("Su 9:30a–4p|Mo Closed|Tu 9:30a–5p|We 9:30a–5p|Th 9:30a–5p|Fr 9:30a–5p|Sa 9:30a–5p"),
  about="Petite fabrique familiale de pâtes fraîches et de raviolis, à cuisiner chez soi.",
  desc="Une boutique étroite où l'on vend depuis 1920 les pâtes faites sur place : raviolis à la ricotta, tortellinis, gnocchis, lasagnes fraîches, sauces maison. Pour un dîner italien à la maison, à deux portes de Di Palo's.",
  priceNote="Environ 8 à 15 $ la boîte", tags=["Pâtes fraîches", "Épicerie italienne", "Institution", SEL],
  url="http://piemonteravioli.com/", rating=R("4,7", "73"), verification=V, sources=[maps("Piemonte Ravioli 190 Grand St New York")],
  trip="Métro J, N, Q, R, W ou 6 jusqu'à Canal St, puis 5 min à pied",
  _enrich=["Italienne", "Épicerie fine", "IT", [40.71942, -73.99701]]),
 dict(BASE, **OPT, **P("$"), id="r1212", name="Saravanaa Bhavan (dosas du sud de l'Inde, Curry Hill)", zone="Downtown",
  address="81 Lexington Ave (angle E 26th St), Kips Bay, New York, NY 10016",
  hours=H("Su 9a–10p|Mo 9a–10p|Tu 9a–10p|We 9a–10p|Th 9a–10p|Fr 9a–10:30p|Sa 9a–10:30p"),
  gfNote="Les dosas, idlis et uttapams sont faits de riz et de lentilles, donc naturellement sans gluten ; éviter pooris et parathas (farine de blé).",
  about="Cuisine végétarienne du sud de l'Inde : dosas géants, idlis, thalis, café filtre.",
  desc="Au cœur de Curry Hill, la petite Inde de Lexington Ave. Dosas croustillants plus longs que l'assiette, idlis à la vapeur, thalis du midi, café filtre servi dans un gobelet de métal : tout est végétarien et l'essentiel est naturellement sans gluten. Kalustyan's, l'épicerie des épices, est à deux rues.",
  priceNote="Environ 15 à 25 $ par personne", tags=["Indien", "Végétarien", "Sans gluten", "Petit prix", SEL],
  url="https://www.saravanaabhavan.us/", rating=R("4,3", "5918"), verification=V, sources=[maps("Saravanaa Bhavan 81 Lexington Ave New York")],
  trip="Métro 6 jusqu'à 28 St, puis 3 min à pied",
  _enrich=["Indienne", "Restaurant", "IN", [40.74142, -73.98308]]),
 dict(BASE, **NA, **P("$"), id="r1213", name="Ess-a-Bagel (bagels géants, une institution)", zone="Downtown",
  address="324 1st Ave (angle E 19th St), Stuyvesant Town, New York, NY 10009",
  hours=H("Su 6a–5p|Mo 6a–5p|Tu 6a–5p|We 6a–5p|Th 6a–5p|Fr 6a–5p|Sa 6a–5p"),
  about="Institution new-yorkaise des bagels énormes, garnis de cream cheese ou de saumon fumé.",
  desc="Les bagels les plus généreux de Manhattan, roulés à la main depuis les années 1970 : moelleux dedans, brillants dehors, garnis à la demande de cream cheese parfumé, de saumon fumé ou de salade de poisson blanc. File le week-end, qui avance vite.",
  priceNote="Environ 10 à 20 $", tags=["Bagels", "Petit-déjeuner", "Institution", "Petit prix", SEL],
  url="https://www.essabagel.com/", rating=R("4,4", "1144"), verification=V, sources=[maps("Ess-a-Bagel 324 1st Ave New York")],
  trip="Métro L jusqu'à 1 Av, puis 7 min à pied",
  _enrich=["Bagels", "Comptoir & street food", "US", [40.73426, -73.98004]]),
 dict(BASE, **OPT, **P("$$"), id="r1214", name="Friend of a Farmer (brunch cozy dans une maison de campagne)", zone="Downtown",
  address="77 Irving Pl (entre E 18th St et E 19th St), Gramercy, New York, NY 10003",
  hours=H("Su 9a–9:30p|Mo 9a–9:30p|Tu 9a–9:30p|We 9a–9:30p|Th 9a–9:30p|Fr 9a–9:30p|Sa 9a–9:30p"),
  gfNote="Carte avec quelques plats signalés sans gluten ; demander au service.",
  about="Restaurant au décor de maison de campagne : brunch, cuisine de ferme, gâteaux maison.",
  desc="Poutres, fleurs séchées, petite cheminée : une maison de campagne sur Irving Place, l'une des rues les plus jolies de Gramercy. Brunch copieux, plats de ferme, gâteaux maison, et quelques tables dehors aux beaux jours. Très cozy l'hiver.",
  priceNote="Environ 20 à 40 $ par personne (avis Google)", booking="Réservation conseillée pour le brunch du week-end.",
  tags=["Brunch", "Cozy", "Américain", SEL],
  url="http://www.friendofafarmer.com/", rating=R("4,4", "1929"), verification=V, sources=[maps("Friend of a Farmer 77 Irving Pl New York")],
  trip="Métro 4, 5, 6, L, N, Q, R ou W jusqu'à 14 St-Union Sq, puis 6 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Américaine", "Restaurant", "US", [40.73688, -73.98686]]),
 dict(BASE, **PEU, **P("$$"), id="r1215", name="Pete's Tavern (le plus vieux bar-restaurant de New York, 1864)", zone="Downtown",
  address="129 E 18th St (angle Irving Pl), Gramercy, New York, NY 10003",
  hours=H("Su 11a–2a|Mo 11a–2a|Tu 11a–2a|We 11a–2a|Th 11a–2a|Fr 11a–2a|Sa 11a–2a"),
  about="Taverne de 1864, plus vieux bar-restaurant de New York encore ouvert : comptoir d'époque, cuisine italo-américaine, burgers.",
  desc="Ouvert depuis 1864, pendant la Prohibition déguisé en fleuriste : long comptoir de bois sombre, plafond en tôle, box en cuir. On y mange burgers et plats italo-américains, ou on boit un verre au comptoir. Quelques tables dehors sur Irving Place.",
  priceNote="Environ 20 à 40 $ par personne (avis Google)", tags=["Bar historique", "Institution", "Américain", SEL],
  url="https://www.petestavern.com/", rating=R("4,4", "2028"), verification=V, sources=[maps("Pete's Tavern 129 E 18th St New York")],
  trip="Métro 4, 5, 6, L, N, Q, R ou W jusqu'à 14 St-Union Sq, puis 5 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Américaine", "Restaurant", "US", [40.73653, -73.98667]]),
 dict(BASE, **PEU, **P("$$"), id="r1216", name="Fanelli Cafe (bar de 1847, SoHo)", zone="Downtown",
  address="94 Prince St (angle Mercer St), SoHo, New York, NY 10012",
  hours=H("Su 11a–12a|Mo 11a–12a|Tu 11a–12a|We 11a–12a|Th 11a–1a|Fr 11a–1a|Sa 11a–1a"),
  about="Bar de 1847, l'un des plus anciens de la ville : burgers, plats simples, nappes à carreaux.",
  desc="Le SoHo d'avant les boutiques de luxe : un bar ouvert depuis 1847, vieilles photos de boxeurs aux murs, nappes à carreaux rouges dans la salle du fond. Burgers, soupe, plats simples à prix raisonnable, et une foule mêlée d'habitués et de passants.",
  priceNote="Environ 30 à 40 $ par personne (avis Google)", tags=["Bar historique", "Institution", "Burgers", SEL],
  url="https://fanellicafe.nyc/", rating=R("4,3", "1724"), verification=V, sources=[maps("Fanelli Cafe 94 Prince St New York")],
  trip="Métro R ou W jusqu'à Prince St, puis 1 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Américaine", "Restaurant", "US", [40.72458, -73.99888]]),
 dict(BASE, **OPT, **P("$"), id="r1217", name="Hampton Chutney (dosas en wraps, Astor Place)", zone="Downtown",
  address="2 Astor Pl (angle Broadway), NoHo, New York, NY 10003",
  hours=H("Su 11a–8p|Mo 11a–8p|Tu 11a–8p|We 11a–8p|Th 11a–8p|Fr 11a–8p|Sa 11a–8p"),
  gfNote="Les dosas (riz et lentilles) sont naturellement sans gluten ; les wraps au pain ne le sont pas.",
  about="Dosas du sud de l'Inde roulés comme des wraps, garnitures indiennes et américaines, chai.",
  desc="Le dosa du sud de l'Inde revisité : une crêpe de riz et de lentilles, fine et croustillante, roulée autour de garnitures indiennes ou plus inattendues (avocat, épinards, fromage). Végétarien, simple, prix doux. L'adresse de SoHo a déménagé à Astor Place.",
  priceNote="Environ 15 à 25 $ par personne", tags=["Indien", "Végétarien", "Sans gluten", "Petit prix", SEL],
  url="https://hamptonchutney.com/astor-place", rating=R("4,6", "137"), verification=V, sources=[maps("Hampton Chutney 2 Astor Pl New York")],
  trip="Métro R ou W jusqu'à 8 St-NYU, ou 6 jusqu'à Astor Pl, puis 2 min à pied",
  _enrich=["Indienne", "Comptoir & street food", "IN", [40.7298, -73.99269]]),
 dict(BASE, **PEU, **P("$$$$"), id="r1218", name="Il Buco (cave voûtée du XIXe siècle, NoHo)", zone="Downtown",
  address="47 Bond St (entre Bowery et Lafayette St), NoHo, New York, NY 10012",
  hours=H("Su 12–10p|Mo 12–10p|Tu 12–10p|We 12–10p|Th 12–10p|Fr 12–11p|Sa 12–11p"),
  about="Cuisine méditerranéenne et vins dans une ancienne boutique d'antiquités, avec une cave voûtée du XIXe siècle : pour une grande occasion.",
  desc="Une ancienne boutique d'antiquités de Bond St, aux longues tables de ferme, bougies et cuivres pendus au plafond ; en dessous, une cave voûtée du XIXe siècle. Cuisine méditerranéenne de saison, pâtes, jambons, belle carte de vins italiens et espagnols. Une adresse de grande occasion.",
  priceNote="Environ 100 à 150 $ par personne avec le vin (avis Google)", booking="Réservation conseillée.",
  tags=["Méditerranéen", "Grande occasion", "Romantique", "Vins", SEL],
  url="https://ilbuco.com/", rating=R("4,3", "1207"), verification=V, sources=[maps("Il Buco 47 Bond St New York")],
  trip="Métro 6 jusqu'à Bleecker St, puis 4 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Méditerranéenne", "Restaurant", "IT", [40.72583, -73.993]]),
 dict(BASE, **OPT, **P("$"), id="r1219", name="Buunni Coffee (café éthiopien, Hudson Heights)", zone="Harlem & Bronx",
  address="213 Pinehurst Ave (angle W 187th St), Washington Heights, New York, NY 10033",
  hours=H("Su 8a–5p|Mo 7a–5p|Tu 7a–5p|We 7a–5p|Th 7a–5p|Fr 7a–5p|Sa 8a–5p"),
  gfNote="L'injera (galette de teff) peut être sans gluten selon la recette : demander.",
  about="Café de quartier torréfié à la mode éthiopienne : cafés, injera, pâtisseries.",
  desc="Le café des habitants de Hudson Heights, sur une rue calme près de Fort Tryon Park et des Cloisters. Cafés éthiopiens torréfiés par la maison, wraps d'injera, pâtisseries, quelques tables dehors : une pause parfaite avant ou après les Cloisters.",
  priceNote="Environ 10 à 20 $", tags=["Café", "Éthiopien", "Café cozy", SEL],
  url="http://buunnicoffee.com/", rating=R("4,7", "423"), verification=V, sources=[maps("Buunni Coffee 213 Pinehurst Ave New York")],
  trip="Métro A jusqu'à 181 St, puis 6 min à pied (ascenseur de la station jusqu'à Fort Washington Ave)", outdoor="terrasse", outdoorSource=OC(9),
  _enrich=["Éthiopienne", "Café", "ET", [40.85521, -73.93776]]),
 dict(BASE, **PEU, **P("$$"), id="r1220", name="Le Chéile (pub irlandais avec vue sur le pont George Washington)", zone="Harlem & Bronx",
  address="839 W 181st St (angle Cabrini Blvd), Washington Heights, New York, NY 10033",
  hours=H("Su 10a–2a|Mo 12p–12a|Tu 12p–12a|We 12p–12a|Th 12p–2a|Fr 11a–2a|Sa 10a–2a"),
  about="Pub irlandais de quartier, cuisine de pub, brunch le week-end, terrasse avec vue sur le pont George Washington.",
  desc="Tout au bout de la 181st St, là où la ville domine l'Hudson : un pub irlandais chaleureux, ailes de poulet réputées, fish and chips, brunch le week-end, et une terrasse d'où l'on voit le pont George Washington.",
  priceNote="Environ 20 à 30 $ par personne (avis Google)", tags=["Pub irlandais", "Vue", "Brunch", SEL],
  url="https://www.lecheilebarnyc.com/", rating=R("4,4", "1071"), verification=V, sources=[maps("Le Cheile 839 W 181st St New York")],
  trip="Métro A jusqu'à 181 St, puis 3 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Irlandaise", "Restaurant", "IE", [40.8515, -73.93999]]),
 dict(BASE, **OPT, **P("$"), id="r1221", name="Salento (café colombien, Washington Heights)", zone="Harlem & Bronx",
  address="2112 Amsterdam Ave (entre W 165th St et W 166th St), Washington Heights, New York, NY 10032",
  hours=H("Su 8a–8p|Mo 8a–8p|Tu 8a–8p|We 8a–8p|Th 8a–8p|Fr 8a–8p|Sa 8a–8p"),
  gfNote="Pandebonos (fromage et manioc) et arepas de maïs sont naturellement sans gluten.",
  about="Café-boulangerie colombien : empanadas, pandebonos, arepas, bandeja paisa, café de Colombie.",
  desc="Une petite adresse familiale colombienne : pandebonos tièdes au fromage et au manioc, empanadas, arepas, et à midi la bandeja paisa, l'assiette géante de Medellín. Café colombien, prix doux, accueil chaleureux.",
  priceNote="Environ 10 à 25 $", tags=["Colombien", "Café", "Petit prix", SEL],
  url="http://www.salento-ny.com/", rating=R("4,4", "528"), verification=V, sources=[maps("Salento 2112 Amsterdam Ave New York")],
  trip="Métro C jusqu'à 163 St-Amsterdam Av, puis 4 min à pied", outdoor="terrasse", outdoorSource=OC(11),
  _enrich=["Colombienne", "Café", "CO", [40.83786, -73.93863]]),
 dict(BASE, **OPT, **P("$$"), id="r1222", name="Tsion Cafe (éthiopien et israélien, Sugar Hill)", zone="Harlem & Bronx",
  address="763 St Nicholas Ave (entre W 148th St et W 149th St), Hamilton Heights, New York, NY 10031",
  hours="Mar-jeu 18h-22h ; ven-sam 17h-23h ; dim 17h-21h ; fermé le lundi (Restaurantji, relevé le 20 déc. 2026)",
  gfNote="Injera de teff : demander si elle est 100 % teff (sans gluten).",
  about="Cuisine éthiopienne et israélienne dans le Sugar Hill historique, musique live certains soirs.",
  desc="Au cœur de Sugar Hill, le quartier des brownstones où vivaient Duke Ellington et Count Basie : plats éthiopiens à partager sur l'injera, mezzés israéliens, et de la musique live certains soirs. Terrasse aux beaux jours.",
  priceNote="Environ 20 à 35 $ par personne (avis Google)", booking="Réservation conseillée le week-end.",
  tags=["Éthiopien", "Israélien", "Musique live", SEL],
  url="http://www.tsioncafe.com/", rating=R("4,7", "602"), verification=V, sources=[maps("Tsion Cafe 763 St Nicholas Ave New York")],
  trip="Métro A, B, C ou D jusqu'à 145 St, puis 3 min à pied", outdoor="terrasse", outdoorSource=OC(14),
  _enrich=["Éthiopienne", "Restaurant", "ET+IL", [40.82632, -73.9434]]),
 dict(BASE, **OPT, **P("$$"), id="r1223", name="Fumo (italien de quartier, Hamilton Heights)", zone="Harlem & Bronx",
  address="1600 Amsterdam Ave (angle W 139th St), Hamilton Heights, New York, NY 10031",
  hours=H("Su 11a–10p|Mo 11a–10p|Tu 11a–10:30p|We 11a–10:30p|Th 11a–10:30p|Fr 11a–10:30p|Sa 11a–11p"),
  gfNote="Pâtes et pizzas sans gluten souvent proposées : demander.",
  about="Italien chaleureux près de City College : pâtes, pizzas au feu de bois, brunch.",
  desc="Une grande salle chaleureuse en face de City College et de ses bâtiments gothiques : pâtes, pizzas, plats italiens généreux à prix raisonnables, brunch le week-end et tables dehors l'été.",
  priceNote="Environ 25 à 40 $ par personne", tags=["Italien", "Brunch", "Terrasse", SEL],
  url="http://fumorestaurant.com/", rating=R("4,5", "2016"), verification=V, sources=[maps("Fumo 1600 Amsterdam Ave New York")],
  trip="Métro 1 jusqu'à 137 St-City College, puis 5 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Italienne", "Restaurant", "IT", [40.82143, -73.95064]]),
 dict(BASE, **PEU, **P("$$"), id="r1224", name="Max Soha (trattoria familiale près de Columbia)", zone="Harlem & Bronx",
  address="1274 Amsterdam Ave (angle W 123rd St), Morningside Heights, New York, NY 10027",
  hours=H("Su 9a–10:30p|Mo 9a–10:30p|Tu 9a–10:30p|We 9a–10:30p|Th 9a–10:30p|Fr 9a–10:30p|Sa 9a–10:30p"),
  about="Petite trattoria familiale : pâtes, plats du jour, brunch, terrasse.",
  desc="Une trattoria de quartier aux tables serrées, fréquentée par les profs et les étudiants de Columbia : pâtes maison, plats du jour, vin au pichet, brunch le week-end et tables dehors sur Amsterdam Ave.",
  priceNote="Environ 25 à 35 $ par personne", tags=["Italien", "Trattoria", "Brunch", SEL],
  url="http://www.maxsoha.com/", rating=R("4,4", "558"), verification=V, sources=[maps("Max Soha 1274 Amsterdam Ave New York")],
  trip="Métro 1 jusqu'à 125 St, puis 6 min à pied", outdoor="terrasse", outdoorSource=OUT_T,
  _enrich=["Italienne", "Restaurant", "IT", [40.81124, -73.95805]]),
]

DROP = {n["id"] for n in NEW if float(n["rating"].split("/")[0].replace(",", ".")) < 4.5}

if __name__ == "__main__":
    x = json.loads(XP.read_text(encoding="utf-8"))
    d = json.loads(DP.read_text(encoding="utf-8"))
    ids = [p["id"] for p in x["places"]]
    for n in NEW:
        n = dict(n)
        d["places"][n["id"]] = n.pop("desc")
        if n["id"] in ids:
            x["places"][ids.index(n["id"])] = n
        else:
            x["places"].append(n)
    for i in sorted(DROP):
        x["patches"].setdefault(i, {})["_remove"] = True
    XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(NEW) - len(DROP), "fiches gardées,", len(DROP), "retirées (_remove) :", ", ".join(sorted(DROP)))
