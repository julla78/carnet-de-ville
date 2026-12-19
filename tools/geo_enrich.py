#!/usr/bin/env python3
"""
Enrichit data/places.json : type de cuisine, type de lieu, pays (drapeau) et
coordonnées des pins de carte. Calculé une fois ici, jamais sur le téléphone.

Coordonnées : grille de Manhattan recalée sur les stations de métro de
Lexington Ave (données MTA) pour les adresses « avenue + rue », relevés
manuels pour le reste. Précision visée : environ un pâté de maisons ;
le bouton Google Maps reste la référence pour s'y rendre.
Usage : python3 tools/geo_enrich.py   (puis tools/build.py)
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# --- Grille de Manhattan (Upper East Side / East Harlem) ---------------------
LEX86 = (40.779492, -73.955589)          # station 86 St (Lexington Ave)
STEP = (0.000618, 0.000452)              # une rue vers le nord le long des avenues
WEST = (0.000538, -0.001586)             # une avenue vers l'ouest entre Lex et 5th
EAST2 = (-0.000800, 0.001900)            # une avenue vers l'est à partir de Lex

# Stations de la ligne Lexington Ave (MTA GTFS) : interpolation par morceaux.
LEX_STATIONS = [(59, 40.762526, -73.967967), (68, 40.768141, -73.963870), (77, 40.773620, -73.959874),
                (86, 40.779492, -73.955589), (96, 40.785672, -73.951070), (103, 40.790600, -73.947478),
                (110, 40.795020, -73.944250), (116, 40.798629, -73.941617), (125, 40.804138, -73.937594)]

def lex(s):
    pts = LEX_STATIONS
    if s <= pts[0][0]: a, b = pts[0], pts[1]
    elif s >= pts[-1][0]: a, b = pts[-2], pts[-1]
    else: a, b = next((pts[i], pts[i + 1]) for i in range(len(pts) - 1) if pts[i][0] <= s <= pts[i + 1][0])
    t = (s - a[0]) / (b[0] - a[0])
    return (a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]))
def shift(p, v, k=1): return (p[0] + v[0] * k, p[1] + v[1] * k)
def park(s):  return shift(lex(s), WEST, 1)
def mad(s):   return shift(lex(s), WEST, 2)
def fifth(s): return shift(lex(s), WEST, 3)
def third(s): return shift(lex(s), EAST2, 1)
def second(s): return shift(lex(s), EAST2, 2)
def first(s): return shift(lex(s), EAST2, 3)

def pin(p, label=None):
    d = {"lat": round(p[0], 5), "lng": round(p[1], 5)}
    if label: d["label"] = label
    return d

# --- Fiches : cuisine, type de lieu, pays, pins ------------------------------
# cuisine : regroupée (filtre) ; country : code ISO pour le drapeau, seulement
# quand un seul pays est clairement représenté.
E = {
 "r001": ("Thaïe", "Restaurant", "TH", [pin(lex(100.5))]),
 "r002": ("Brésilienne", "Bar à cocktails", "BR", [pin(shift(lex(100), (0.00004, -0.00012)))]),
 "r003": ("Italienne", "Restaurant", "IT", [pin(shift(lex(100), (-0.00004, -0.00020)))]),
 "r004": ("Française", "Café", "FR", [pin(shift(lex(102), WEST, 0.5))]),
 "r005": ("Pâtisserie", "Boulangerie & pâtisserie", None, [pin(lex(105))]),
 "r006": ("Thaïe", "Restaurant", "TH", [pin(second(105))]),
 "r007": ("Américaine", "Bar à cocktails", None, [pin(lex(106.5))]),
 "r008": ("Américaine", "Restaurant", None, [pin(lex(107))]),
 "r009": ("Mexicaine", "Restaurant", "MX", [pin(shift(lex(108), EAST2, 2.6))]),
 "r010": ("Café & boulangerie", "Café", None, [pin(shift(lex(110), WEST, 0.3))]),
 "r011": ("Latino-caribéenne", "Marché & épicerie", None, [pin(park(115.5))]),
 "r012": ("Mexicaine", "Comptoir & street food", "MX", [pin(shift(lex(116), EAST2, 1.5))]),
 "r013": ("Dominicaine", "Restaurant", "DO", [pin(shift(lex(116), EAST2, 2.6))]),
 "r014": ("Italienne", "Restaurant", "IT", [pin(shift(lex(116), EAST2, 1.45))]),
 "r015": ("Pizza", "Restaurant", "IT", [pin(first(117.5))]),
 "r016": (None, "Supermarché pas cher", None, [pin((40.79650, -73.93270))]),
 "r017": ("Mexicaine", "Restaurant", "MX", [pin(shift(lex(118), EAST2, 3.9))]),
 "r018": ("Haïtienne", "Restaurant", "HT", [pin(park(119))]),
 "r019": ("Mexicaine", "Comptoir & street food", "MX", [pin(lex(97))]),
 "r020": ("Américaine", "Bar", None, [pin(park(97))]),
 "r021": (None, "Parc & jardin", None, [pin((40.79350, -73.95270))]),
 "r022": ("Française", "Boulangerie & pâtisserie", "FR", [pin(mad(90))]),
 "r023": ("Bagels", "Café", None, [pin(third(81), "UES"), pin((40.73800, -73.99820), "Chelsea"),
                                   pin(lex(52.5), "Midtown"), pin((40.78160, -73.97640), "Upper West Side")]),
 "r024": ("Pâtisserie", "Boulangerie & pâtisserie", None, [pin(lex(84))]),
 "r025": ("Chinoise", "Restaurant", "CN", [pin(lex(61))]),
 "r026": ("Brésilienne", "Café", "BR", [pin((40.77660, -73.97920))]),
 "r027": ("Italienne", "Restaurant", "IT", [pin((40.72930, -73.99990))]),
 "r028": ("Italienne", "Boulangerie & pâtisserie", "IT", [pin((40.72800, -74.00100), "Café, Sullivan St"),
                                                         pin((40.76090, -73.99350), "Restaurant, Hell's Kitchen")]),
 "r029": ("Italienne", "Restaurant", "IT", [pin((40.72660, -73.98860))]),
 "r030": ("Japonaise", "Restaurant", "JP", [pin((40.73030, -74.00290), "West Village"),
                                          pin((40.72060, -73.95470), "Williamsburg")]),
 "r031": ("Italienne", "Restaurant", "IT", [pin((40.73100, -74.00210))]),
 "r032": ("Pizza", "Restaurant", "IT", [pin((40.72290, -73.99600))]),
 "r033": ("Bols & healthy", "Comptoir & street food", None, [pin((40.70440, -74.00920), "Pearl St"),
                                   pin((40.75950, -73.98700), "Midtown"), pin((40.69070, -73.98320), "Brooklyn")]),
 "r034": ("Américaine", "Restaurant", None, []),
 "r035": ("Italienne", "Restaurant", "IT", [pin((40.67290, -73.98430))]),
 "r036": (None, "Bar à cocktails", None, [pin((40.80880, -73.95210))]),
 "r037": (None, "Café", None, [pin((40.80700, -73.94400))]),
 "r038": (None, "Bar à vin", None, [pin((40.81180, -73.94260))]),
 "r039": ("Américaine", "Restaurant", None, [pin((40.73030, -74.00700))]),
 "r040": (None, "Café", None, [pin((40.73430, -74.00830))]),
 "r041": (None, "Épicerie fine", None, [pin((40.72990, -74.00100))]),
 "r042": ("Deli & bagels", "Épicerie fine", None, [pin((40.72240, -73.98830), "Boutique"), pin((40.71930, -73.98970), "Café")]),
 "r043": (None, "Parc & jardin", None, [pin((40.73980, -74.00810), "Entrée Gansevoort St")]),
 "r044": (None, "Spa & piscine", None, [pin((40.68700, -74.01900))]),
 "r045": (None, "Musée & galerie", None, [pin(shift(fifth(104), (0, 0.0002)))]),
 "r046": (None, "Musée & galerie", None, [pin(shift(fifth(103), (0, 0.0002)))]),
 "r047": (None, "Musée & galerie", None, [pin(shift(fifth(91), (0, 0.0004)))]),
 "r048": (None, "Musée & galerie", None, [pin(shift(fifth(92), (0, 0.0002)))]),
 "r049": ("Autrichienne", "Musée & galerie", "AT", [pin(shift(fifth(86), (0, 0.0002)))]),
 "r050": (None, "Musée & galerie", None, [pin((40.78296, -73.95899))]),
 "r051": (None, "Musée & galerie", None, [pin((40.77944, -73.96324))]),
 "r052": (None, "Bibliothèque", None, [pin(shift(lex(110), EAST2, 0.5))]),
 "r053": (None, "Musée & galerie", None, [pin((40.72240, -74.00270), "The Drawing Center"), pin((40.71830, -74.00190), "Artists Space")]),
 "r054": (None, "Friperie & vintage", None, [pin(second(90), "Yorkville"), pin((40.73530, -74.00520), "West Village")]),
 "r055": (None, "Friperie & vintage", None, [pin(shift(lex(81), EAST2, 2.5))]),
 "r056": (None, "Friperie & vintage", None, [pin(third(74))]),
 "r057": (None, "Friperie & vintage", None, [pin((40.73190, -73.98680))]),
 "r058": (None, "Friperie & vintage", None, [pin((40.73000, -73.98230))]),
 "r059": (None, "Friperie & vintage", None, [pin((40.72730, -73.98630))]),
 "r060": (None, "Friperie & vintage", None, [pin((40.71800, -73.99060))]),
 "r061": (None, "Friperie & vintage", None, [pin((40.68620, -73.99060))]),
 "r062": (None, "Billets & loteries", None, []),
 "r063": (None, "Billets & loteries", None, []),
 "r064": (None, "Billets & loteries", None, []),
 "r065": (None, "Billets & loteries", None, [pin((40.75900, -73.98450), "Times Square"), pin((40.77120, -73.98260), "Lincoln Center")]),
 "r066": (None, "Théâtre & scène", None, [pin((40.78020, -73.96890))]),
 "r067": (None, "Atelier & cours", None, [pin((40.75350, -73.99250), "The Barrow Group"), pin((40.73600, -74.00900), "HB Studio")]),
 "r068": (None, "Balade & itinéraire", None, []),
 "r069": (None, "Balade & itinéraire", None, []),
 "r070": (None, "Balade & itinéraire", None, []),
 "r071": (None, "Balade & itinéraire", None, [pin((40.77520, -73.94310), "East River Esplanade"), pin((40.78400, -73.98620), "Hudson River Greenway")]),
 "r072": (None, "Balade & itinéraire", None, [pin((40.71930, -73.99750), "Départ : Mulberry St")]),
 "r073": (None, "Balade & itinéraire", None, [pin((40.89600, -73.89600))]),
 "r074": (None, "Balade & itinéraire", None, [pin((40.64780, -73.97530))]),
 "r075": (None, "Plage", None, [pin((40.57300, -73.97950), "Coney Island"), pin((40.57650, -73.96150), "Brighton Beach")]),
 "r076": (None, "Balade & itinéraire", None, [pin((40.76100, -73.96400), "Tramway"), pin((40.75030, -73.96120), "Four Freedoms Park")]),
 "r077": (None, "Balade & itinéraire", None, [pin((40.77760, -73.94340), "Embarcadère E 90th St")]),
 "r078": (None, "Balade & itinéraire", None, [pin((40.84670, -73.78690))]),
 "r079": ("Italienne", "Parc & jardin", None, [pin((40.86160, -73.88050), "Jardin botanique"), pin((40.85470, -73.88810), "Arthur Ave")]),
 "r080": (None, "Balade & itinéraire", None, [pin((41.41510, -73.95800), "Gare de Cold Spring")]),
 "r081": (None, "Parc & jardin", None, [pin((40.68950, -74.01680))]),
 "r082": (None, "Atelier & cours", None, []),
 "r083": (None, "Librairie", None, [pin((40.73790, -74.00580), "Manhattan"), pin((40.68650, -73.99370), "Brooklyn")]),
 "r084": (None, "Atelier & cours", None, [pin((40.74720, -73.99270))]),
 "r085": (None, "Bibliothèque", None, [pin(shift(lex(110), EAST2, 0.5))]),
 "r086": (None, "Atelier & cours", None, [pin(lex(92))]),
 "r087": (None, "Atelier & cours", None, [pin((40.73200, -74.00290))]),
 "r088": (None, "Atelier & cours", None, [pin((40.76630, -73.97970))]),
 "r089": (None, "Atelier & cours", None, [pin((40.71340, -73.95920))]),
 "r090": (None, "Danse & musique live", None, [pin((40.68000, -73.94780))]),
 "r091": (None, "Danse & musique live", "BR", []),
 "r092": (None, "Danse & musique live", None, [pin((40.76630, -73.98760))]),
 "r093": (None, "Danse & musique live", None, [pin((40.72830, -74.00550), "S.O.B.'s")]),
 "r094": (None, "Atelier & cours", None, [pin((40.75360, -73.98320))]),
 "r095": ("Ouest-africaine", "Marché & épicerie", "SN", [pin((40.80310, -73.95200))]),
 "r096": ("Épices du monde", "Épicerie fine", None, [pin((40.74320, -73.98230), "Kalustyan's"), pin((40.69030, -73.99550), "Sahadi's")]),
 "r097": (None, "Spa & piscine", None, [pin((40.79300, -73.93550), "Thomas Jefferson Pool")]),
 "r098": (None, "Plage", None, [pin((40.58500, -73.81600))]),
 "r099": (None, "Spa & piscine", None, [pin((40.72130, -73.95810), "Bathhouse Williamsburg"), pin((40.71780, -74.00450), "AIRE Tribeca")]),
 "r100": (None, "Librairie", "FR", [pin((40.77660, -73.96350))]),
 "r101": (None, "Librairie", None, [pin((40.73880, -73.99340), "Books of Wonder"), pin(mad(93), "The Corner Bookstore")]),
 "r102": (None, "Papeterie & cadeaux", None, [pin((40.75420, -73.98450), "Kinokuniya"), pin((40.78020, -73.98140), "Goods for the Study")]),
 "r103": (None, "Papeterie & cadeaux", None, [pin((40.73890, -73.99030), "Fishs Eddy"), pin((40.76230, -73.92100), "Lockwood")]),
}

# --- Drapeaux ajoutés (13 déc. 2026, demande de Julie) ------------------------
# Un drapeau quand l'origine est le sujet du lieu (cuisine, répertoire, langue,
# musique, enseigne venue d'ailleurs). Drapeau US seulement quand l'américain
# est le sujet (cuisine américaine, jazz, gospel, baseball, Broadway…), pas sur
# les parcs, supermarchés ou salons. Plusieurs pays : codes joints par « + »
# (drapeau multicolore) ; « INTL » = international sans liste précise.
COUNTRY_FIX = {
 # Cuisine américaine, delis et douceurs new-yorkaises
 **{k: "US" for k in "r005 r007 r008 r020 r023 r034 r039 r042 r143 r149 r150 r340 r341 r342 r343 r344 r346 r350 r491 r864 r881 r882".split()},
 "r345": "IT+US",            # pizza italo-américaine
 "r349": "JM+GB",            # cuisine jamaïcaine et britannique
 "r010": "CO",               # pandebono colombien
 "r134": "MX+CO+BR",         # tacos, arepas, pain au fromage brésilien
 **{k: "PR" for k in "r330 r903 r904 r905 r906".split()},
 "r901": "CI",
 "r910": "VN", "r911": "VN",
 "r011": "PR+DO+CU",         # stands latino-caribéens
 "r096": "IN+LB",            # Kalustyan's, Sahadi's (levantin)
 "r155": "INTL",             # produits du monde entier
 "r729": "MX+JP+US",         # tacos, ramen, homard
 "r730": "INTL",             # épiceries du monde
 "r737": "JP+MX+CN",         # ramen, tacos, dumplings
 "r939": "INTL",             # cuisinières venues d'ailleurs
 # Musique et danse
 **{k: "US" for k in "r214 r215 r479 r921 r922 r924".split()},   # jazz, Apollo
 **{k: "US" for k in "r315 r316 r317 r318 r319".split()},        # gospel
 "r202": "PR+CU",            # salsa
 "r204": "CU+JM+DO+NG",      # afro-latin, reggae, bachata, afrobeats
 "r207": "BR",               # Baretto de São Paulo, bossa nova
 "r208": "US+BR",            # jazz et musiciens brésiliens
 "r209": "CU+BR",            # jazz latin et brésilien
 "r210": "INTL",             # groupes du monde
 "r211": "NG+JM+US",         # afrobeat, reggae, jazz, soul
 "r213": "CO+VE+FR+GN",      # cumbia, joropo, musette, guitare mandingue
 "r090": "GN+SN+NG+BR",      # danses guinéennes, sénégalaises, afrobeat, samba
 "r092": "US+BR+NG+CU",      # Horton, samba, afrobeat, salsa
 "r093": "BR+NG",            # S.O.B.'s, Nublu
 "r930": "CU+AR+US",         # salsa, tango, hip-hop
 "r932": "AR",               # tango
 # Langues
 "r082": "US+ES+BR+IT", "r410": "IT+BR+ES+JP+US", "r083": "ES+FR+IT", "r084": "IT+BR",
 # Théâtre et spectacle
 **{k: "GB" for k in "r066 r501 r513 r514 r515 r524".split()},   # Shakespeare
 "r502": "RU+GB+DE",         # Tchekhov, Shakespeare, Brecht
 "r503": "INTL",             # mises en scène internationales
 "r504": "GB+IE+EU",         # compagnies du Royaume-Uni, d'Irlande, d'Europe
 "r511": "IE",
 "r512": "FR+GB",            # Le Fantôme de l'Opéra
 **{k: "FR" for k in "r413 r516 r517 r518 r519".split()},
 "r326": "PR+US",            # Nuyorican
 **{k: "US" for k in "r741 r742 r743 r744 r745 r746 r747 r748 r751 r754".split()},
 **{k: "GB" for k in "r749 r750 r753".split()},                  # créations londoniennes
 "r752": "KR+US",            # histoire coréenne, auteurs coréen et américain
 # Sport américain
 **{k: "US" for k in "r420 r421 r422 r423 r424 r425 r426 r427 r428".split()},
 # Lieux, musées, quartiers
 "r045": "PR+DO+CU+MX",      # art latino-américain et caribéen
 "r108": "SN+NG+GH+CI",      # The Africa Center
 "r472": "US",               # musée d'art américain
 "r701": "US", "r731": "INTL",
 "r710": "IT", "r711": "CN", "r079": "IT",
 "r712": "DE+IT+IE+CN",      # familles allemandes, italiennes, irlandaises, chinoises
 # Bains, soins, boutiques venues d'ailleurs
 "r335": "RU+TR", "r447": "RU", "r448": "INTL", "r690": "CN",
 "r056": "JP", "r059": "JP", "r170": "JP", "r627": "ES", "r631": "AU",
}

# Boîte englobante de contrôle (NYC + Hudson Valley) : toute erreur grossière saute.
def in_bounds(p, far=False):
    if far:  # escapades « Hors de New York » : de Washington à Boston
        return 38.8 <= p["lat"] <= 42.5 and -77.1 <= p["lng"] <= -71.0
    return 40.49 <= p["lat"] <= 41.55 and -74.27 <= p["lng"] <= -73.70

import math
STATION_103 = (40.790600, -73.947478)

def walk_minutes(p):
    """Temps de marche approximatif : distance « en L » sur la grille, 80 m/min."""
    dn = (p["lat"] - STATION_103[0]) * 111_000
    de = (p["lng"] - STATION_103[1]) * 84_300
    # projection sur les axes de la grille de Manhattan (inclinée d'environ 29°)
    a = math.radians(29)
    along = abs(dn * math.cos(a) + de * math.sin(a)); across = abs(-dn * math.sin(a) + de * math.cos(a))
    return round((along + across) / 80)

def maps_query(name, address):
    return f"{name}, {address.split(' (')[0]}"

def main():
    path = ROOT / "data" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    extra = json.loads((ROOT / "tools" / "extra_places.json").read_text(encoding="utf-8"))
    data["places"] = [p for p in data["places"] if p["id"] not in {x["id"] for x in extra["places"]}]
    for x in extra["places"]:
        x = dict(x)
        cu, ty, co, ll = x.pop("_enrich")
        MULTI = {
            "r161": [pin((40.78602, -73.95081), "Lexington & 96th"), pin((40.78209, -73.95120), "3rd Ave & 92nd"), pin((40.80195, -73.94995), "Lenox & 116th"), pin((40.80810, -73.94640), "125th St")],
            "r165": [pin((40.79680, -73.93250), "East River Plaza"), pin((40.80830, -73.94720), "125th St")],
            "r112": [pin((40.74690, -73.88880), "Jackson Heights"), pin((40.71430, -73.95500), "Williamsburg"), pin((40.72450, -73.99240), "E Houston St & Bowery")],
            "r116": [pin((40.78540, -73.97450), "Upper West Side"), pin((40.75620, -73.99250), "Midtown")],
            "r117": [pin((40.70860, -73.95520), "Williamsburg"), pin((40.72640, -73.98380), "East Village")],
            "r138": [pin((40.75960, -73.96920), "E 55th St"), pin((40.75190, -73.98680), "W 37th St"), pin((40.75100, -73.97880), "100 Park Ave")],
            "r119": [pin((40.73339, -74.00562), "West Village"), pin((40.72890, -73.98000), "East Village"), pin((40.75860, -73.97610), "Midtown"), pin((40.76740, -73.95660), "Upper East Side")],
        }
        # ll : [lat, lng], liste de [lat, lng, label] (plusieurs lieux) ou None (en ligne / lieux variables).
        pins = [pin(q[:2], q[2] if len(q) > 2 else None) for q in ll] if ll and isinstance(ll[0], list) else ([pin(ll)] if ll else [])
        E[x["id"]] = (cu, ty, co, MULTI.get(x["id"]) or pins)
        x.setdefault("mapsQuery", maps_query(x["name"], x["address"]))
        x.setdefault("priceFlags", {"free": x.get("price") == "Gratuit", "min": 1, "max": 1})
        x.setdefault("priceNote", ""); x.setdefault("seasons", []); x.setdefault("auditNote", "")
        data["places"].append(x)
    removed = {pid for pid, patch in extra["patches"].items() if patch.get("_remove")}
    data["places"] = [p for p in data["places"] if p["id"] not in removed]
    for pid, patch in extra["patches"].items():
        if pid in removed: continue
        pl = next(p for p in data["places"] if p["id"] == pid)
        patch = dict(patch)
        for t in patch.pop("tags_add", []):
            if t not in pl["tags"]: pl["tags"].append(t)
        if "placeType" in patch:
            cu, _, co, pn = E[pid]; E[pid] = (cu, patch.pop("placeType"), co, pn)
        if "pins" in patch:
            cu, ty, co, _ = E[pid]; E[pid] = (cu, ty, co, [pin(ll[:2], ll[2] if len(ll) > 2 else None) for ll in patch.pop("pins")])
        if "address" in patch: pl["mapsQuery"] = maps_query(patch.get("name", pl["name"]), patch["address"])
        pl.update(patch)
    data["count"] = len(data["places"])
    missing = []
    for pl in data["places"]:
        cuisine, ptype, country, pins = E[pl["id"]]
        country = COUNTRY_FIX.get(pl["id"], country)
        pl["cuisine"], pl["placeType"], pl["country"], pl["pins"] = cuisine, ptype, country, pins
        for p in pins:
            assert in_bounds(p, pl.get("zone") == "Hors de New York"), (pl["id"], p)
        if not pins: missing.append(pl["id"])
        if pins:
            m = min(walk_minutes(p) for p in pins)
            pl["walk103"] = m if m <= 30 else None
        if pl.pop("_noWalk103", False):  # marche depuis 103 St qui traverse une zone à éviter (tools/acces_2026_12_19.py)
            pl["walk103"] = None
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(data['places'])} fiches enrichies ; sans pin (en ligne ou lieux variables) : {', '.join(missing)}")

if __name__ == "__main__":
    main()
