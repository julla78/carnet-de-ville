#!/usr/bin/env python3
"""
Zones très fréquentées (foule), dessinées en JAUNE sur toutes les cartes.
Ce ne sont PAS des zones dangereuses : la foule gêne, elle ne menace pas.
Chaque zone suit la rue ou la place concernée (tronçon de rue élargi de
`w` mètres de chaque côté, ou place ronde de rayon `r`), relevée d'après les
pins des fiches et le plan des rues ; précision de l'ordre de 30 à 50 m.
Génère js/crowds.js (contours précalculés, comme js/zones.js).
Usage : python3 tools/crowds.py   (depuis la racine du dépôt ; nécessite shapely)
"""
import json, pathlib
from shapely.geometry import LineString, Point

LAT0, LNG0, MLAT, MLNG = 40.73, -73.95, 111320.0, 84400.0
fw = lambda lat, lng: ((lng - LNG0) * MLNG, (lat - LAT0) * MLAT)
bw = lambda x, y: [round(y / MLAT + LAT0, 5), round(x / MLNG + LNG0, 5)]

# (nom FR, nom EN, quand FR, quand EN, tracé [[lat, lng], ...], demi-largeur ou rayon en m)
CROWDS = [
    ("Times Square", "Times Square", "Tous les jours, surtout le soir et le week-end", "Every day, busiest in the evening and at weekends",
     [[40.7560, -73.9869], [40.7593, -73.9849]], 50),
    ("Rockefeller Center, sapin et patinoire", "Rockefeller Center tree and rink", "Bondé de fin novembre à début janvier", "Packed from late November to early January",
     [[40.7583, -73.9778], [40.7588, -73.9791]], 45),
    ("Cinquième Avenue, des vitrines à St. Patrick", "Fifth Avenue windows and St. Patrick's", "Week-ends et décembre (vitrines de Noël)", "Weekends and December (holiday windows)",
     [[40.7546, -73.9799], [40.7642, -73.9730]], 30),
    ("Grand Central Terminal", "Grand Central Terminal", "Heures de pointe : 8 h-9 h 30 et 17 h-19 h", "Rush hours: 8-9:30 am and 5-7 pm",
     [[40.75273, -73.97723]], 70),
    ("Bryant Park et la bibliothèque", "Bryant Park and the library", "Le soir en hiver (marché de Noël, patinoire)", "Winter evenings (holiday market, rink)",
     [[40.7542, -73.9848], [40.7533, -73.9829]], 60),
    ("34e rue : Empire State, Macy's, Penn Station", "34th Street: Empire State, Macy's, Penn Station", "Week-ends, décembre, heures de pointe", "Weekends, December, rush hours",
     [[40.7484, -73.9857], [40.7509, -73.9909]], 35),
    ("Pont de Brooklyn (promenade)", "Brooklyn Bridge walkway", "De 10 h au coucher du soleil", "From 10 am to sunset",
     [[40.7124, -74.0039], [40.6996, -73.9898]], 25),
    ("DUMBO, Washington Street et le carrousel", "DUMBO, Washington Street and the carousel", "Week-ends, toute la journée (la photo du pont)", "Weekends, all day (the bridge photo)",
     [[40.7024, -73.9897], [40.7036, -73.9894], [40.7046, -73.9905]], 30),
    ("Canal Street", "Canal Street", "L'après-midi, surtout le week-end", "Afternoons, especially at weekends",
     [[40.7193, -74.0018], [40.7166, -73.9958]], 30),
    ("Chinatown : Mott, Pell et Doyers", "Chinatown: Mott, Pell and Doyers", "Week-ends de 11 h à 15 h (dim sum)", "Weekends 11 am to 3 pm (dim sum)",
     [[40.7171, -73.9980], [40.7143, -73.9983]], 35),
    ("Little Italy (Mulberry Street)", "Little Italy (Mulberry Street)", "Soirs d'été et fête de San Gennaro (septembre)", "Summer evenings and the San Gennaro feast (September)",
     [[40.7177, -73.9988], [40.7205, -73.9968]], 25),
    ("Broadway à SoHo (boutiques)", "Broadway in SoHo (shops)", "Samedi et dimanche après-midi", "Saturday and Sunday afternoons",
     [[40.7193, -74.0018], [40.7243, -73.9978], [40.7254, -73.9972]], 30),
    ("Washington Square Park", "Washington Square Park", "Week-ends après-midi (musiciens, foule joyeuse)", "Weekend afternoons (buskers, cheerful crowd)",
     [[40.7308, -73.9973]], 110),
    ("Union Square et son marché", "Union Square and its market", "Lundi, mercredi, vendredi et samedi (marché)", "Monday, Wednesday, Friday and Saturday (market)",
     [[40.7359, -73.9906]], 100),
    ("High Line", "High Line", "Week-ends de 11 h à 17 h", "Weekends 11 am to 5 pm",
     [[40.7398, -74.0081], [40.7420, -74.0080], [40.7454, -74.0063], [40.7478, -74.0050], [40.7503, -74.0029], [40.7531, -74.0013]], 25),
    ("Chelsea Market", "Chelsea Market", "Week-ends de 11 h à 15 h", "Weekends 11 am to 3 pm",
     [[40.7423, -74.0062]], 60),
    ("Little Island", "Little Island", "Week-ends d'été et coucher du soleil", "Summer weekends and sunset",
     [[40.74202, -74.0102]], 70),
    ("Hudson Yards (Vessel, Edge)", "Hudson Yards (Vessel, Edge)", "Coucher du soleil et week-ends", "Sunset and weekends",
     [[40.7538, -74.0022]], 70),
    ("Central Park : le Mall et Bethesda Terrace", "Central Park: the Mall and Bethesda Terrace", "Week-ends de beau temps", "Sunny weekends",
     [[40.7712, -73.9738], [40.7740, -73.9708]], 40),
    ("Mémorial du 11 Septembre et Oculus", "9/11 Memorial and Oculus", "Toute la journée, plus calme tôt le matin", "All day, quieter early morning",
     [[40.71153, -74.01335], [40.71137, -74.01117]], 70),
    ("Wall Street et Charging Bull", "Wall Street and Charging Bull", "En semaine vers midi ; file pour la photo du taureau", "Weekdays around noon; queue for the bull photo",
     [[40.70555, -74.01344], [40.7069, -74.0111], [40.70737, -74.0100]], 30),
    ("Terminal du ferry de Staten Island", "Staten Island Ferry terminal", "Fins de journée d'été", "Summer late afternoons",
     [[40.7014, -74.0132]], 60),
    ("Promenade de Coney Island", "Coney Island boardwalk", "Week-ends d'été et 4 juillet", "Summer weekends and July 4th",
     [[40.5722, -73.9860], [40.5735, -73.9765]], 60),
    ("Flushing, Main Street", "Flushing, Main Street", "Week-ends, toute la journée", "Weekends, all day",
     [[40.7609, -73.8303], [40.7570, -73.8292]], 35),
]

def main():
    out = []
    for fr, en, when_fr, when_en, line, w in CROWDS:
        pts = [fw(*p) for p in line]
        g = (Point(pts[0]).buffer(w, 12) if len(pts) == 1 else LineString(pts).buffer(w, 8)).simplify(2)
        out.append({"name": fr, "nameEn": en, "when": when_fr, "whenEn": when_en,
                    "ring": [bw(x, y) for x, y in list(g.exterior.coords)[:-1]]})
    root = pathlib.Path(__file__).resolve().parent.parent
    body = ",\n".join("  " + json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in out)
    (root / "js" / "crowds.js").write_text(
        "/* Zones très fréquentées (foule, sans danger), en jaune sur les cartes.\n"
        "   Fichier généré par tools/crowds.py : modifier la liste là-bas. */\n"
        f"export const CROWDS = [\n{body}\n];\n", encoding="utf-8")
    print(len(out), "zones fréquentées")

if __name__ == "__main__":
    main()
