#!/usr/bin/env python3
"""
Balades à pied à thème : génère data/walks.json.
Coordonnées relevées à la main ; la durée de marche est recalculée ici
(distance x 1,3 pour les détours de rue, 80 m/min) et contrôlée contre la
durée annoncée. Lancé par tools/build.py.
"""
import json, math, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent

def S(name, lat, lng, note, place=None):
    d = {"name": name, "lat": lat, "lng": lng, "note": note}
    if place: d["place"] = place
    return d

WALKS = [
 dict(id="w01", title="Museum Mile express", theme="Culture", duration=30, area="East Harlem",
      start="103 St (ligne 6), 5 min à pied jusqu'à la 5e Avenue",
      stops=[S("El Museo del Barrio", 40.79315, -73.95135, "Art latino et caribéen ; la cour et la boutique valent le coup d'œil.", "r045"),
             S("Museum of the City of New York", 40.79250, -73.95190, "Façade néo-géorgienne ; l'expo permanente « New York at Its Core ».", "r046"),
             S("Conservatory Garden (portail Vanderbilt)", 40.79390, -73.95230, "Entrée par les grilles en fer forgé de la 105e rue : trois jardins à la française, à l'italienne et à l'anglaise.", "r021")],
      gf="r004"),
 dict(id="w02", title="East Harlem en couleurs", theme="Art", duration=60, area="East Harlem",
      start="103 St (ligne 6)",
      stops=[S("Fresque « The Spirit of East Harlem »", 40.79020, -73.94640, "Lexington Ave et 104e rue : la grande fresque emblématique du quartier, portraits de ses habitants."),
             S("Julia de Burgos Latino Cultural Center", 40.79190, -73.94530, "Lexington Ave et 106e rue : centre culturel au nom de la poétesse portoricaine ; expos gratuites."),
             S("Graffiti Hall of Fame", 40.79390, -73.94700, "Cour de l'école à Park Ave et 106e rue : un mur légendaire du graffiti depuis 1980 (visible depuis la rue)."),
             S("La Marqueta", 40.79870, -73.94510, "Sous les voies de Park Ave à la 115e : marché historique portoricain.", "r011")],
      gf="r104"),
 dict(id="w03", title="Renaissance de Harlem", theme="Histoire afro-américaine", duration=60, area="Harlem",
      start="135 St (lignes 2 et 3), Malcolm X Blvd",
      stops=[S("Schomburg Center", 40.81430, -73.94080, "Centre de recherche de la NYPL sur la culture noire ; expos gratuites et cosmogramme de Langston Hughes dans le hall."),
             S("Abyssinian Baptist Church", 40.81640, -73.94030, "Une des grandes églises noires de New York (1808, bâtiment de 1923)."),
             S("Strivers' Row", 40.81830, -73.94440, "Rangées de maisons de 1891 sur les 138e et 139e rues ; panneaux « Walk your horses » encore visibles."),
             S("Apollo Theater", 40.81000, -73.95000, "125e rue : la scène d'Ella Fitzgerald et de l'Amateur Night."),
             S("Studio Museum in Harlem", 40.80860, -73.94780, "Musée des artistes d'ascendance africaine, rouvert fin 2025 dans un nouveau bâtiment.")],
      gf="r037"),
 dict(id="w04", title="Bed-Stuy et Weeksville", theme="Histoire afro-américaine", duration=60, area="Brooklyn",
      start="Utica Av (lignes A et C)",
      stops=[S("Weeksville Heritage Center", 40.67470, -73.92580, "Maisons de l'une des premières communautés noires libres d'Amérique (1838)."),
             S("Stuyvesant Heights (MacDonough St)", 40.68240, -73.93420, "Brownstones parmi les plus beaux de Brooklyn ; rues calmes et arborées."),
             S("Restoration Plaza", 40.68000, -73.94780, "Fulton St : premier projet de développement communautaire du pays (1967), aujourd'hui siège de Cumbe.", "r090")],
      gf="r129", gfNote="Pâte sans gluten sur demande, mais four à bois commun : le signaler. À 2 rues de MacDonough St."),
 dict(id="w05", title="Femmes du Village", theme="Femmes", duration=120, area="Downtown",
      start="W 4 St–Washington Sq (lignes A, B, C, D, E, F, M)",
      stops=[S("Brown Building (Triangle Shirtwaist)", 40.73020, -73.99550, "L'incendie de 1911 qui tua 146 ouvrières, en majorité des jeunes femmes immigrées ; il a changé le droit du travail."),
             S("29 Washington Square West", 40.73160, -73.99930, "Appartement d'Eleanor Roosevelt dans les années 1940."),
             S("Café Reggio", 40.73030, -74.00010, "MacDougal St : café de 1927, la pause idéale pour regarder passer le Village."),
             S("75½ Bedford Street", 40.73070, -74.00500, "La maison la plus étroite de Manhattan, où vécut la poétesse Edna St. Vincent Millay."),
             S("555 Hudson Street", 40.73560, -74.00590, "Maison de Jane Jacobs, qui a sauvé le Village des autoroutes de Robert Moses.")],
      gf="r027"),
 dict(id="w06", title="Le Village au cinéma", theme="Films", duration=60, area="Downtown",
      start="Christopher St–Sheridan Sq (lignes 1 et 2)",
      stops=[S("90 Bedford Street", 40.73240, -74.00530, "L'immeuble de la série « Friends » (vue extérieure)."),
             S("66 Perry Street", 40.73550, -74.00360, "Le perron de Carrie Bradshaw ; merci de rester discret, des gens y vivent."),
             S("Café Reggio", 40.73030, -74.00010, "Apparaît dans « Le Parrain II » et « Inside Llewyn Davis »."),
             S("Washington Square Park", 40.73080, -73.99730, "L'arche de « Quand Harry rencontre Sally »." )],
      gf="r030"),
 dict(id="w07", title="Brooklyn Heights, ponts et promenade", theme="Architecture", duration=120, area="Brooklyn",
      start="Borough Hall (lignes 2, 3, 4, 5)",
      stops=[S("Brooklyn Borough Hall", 40.69300, -73.99000, "Hôtel de ville néo-grec de 1848."),
             S("Pierrepont Street", 40.69540, -73.99340, "Brownstones et maisons de style fédéral du premier quartier historique protégé de New York."),
             S("Brooklyn Heights Promenade", 40.69600, -73.99700, "Le panorama sur Lower Manhattan et le Brooklyn Bridge."),
             S("Brooklyn Bridge Park, Pier 1", 40.70200, -73.99650, "Pelouses au bord de l'eau, au pied du pont."),
             S("Jane's Carousel", 40.70460, -73.99150, "Carrousel de 1922 sous verre, dessiné par Jean Nouvel."),
             S("Washington St (DUMBO)", 40.70330, -73.98970, "Le cadrage le plus célèbre du Manhattan Bridge.")],
      gf="r096"),
 dict(id="w08", title="Gowanus et Carroll Gardens gourmand", theme="Cuisine", duration=120, area="Brooklyn",
      start="Union St (ligne R)",
      stops=[S("Sixteen Mill Bakeshop", 40.67950, -73.98600, "Scones au levain, focaccia, babka : 100 % sans gluten.", "r114"),
             S("Everybody Eats", 40.67820, -73.98680, "Pain sans gluten à emporter pour la semaine.", "r115"),
             S("Pont de Union Street (Gowanus Canal)", 40.67900, -73.98840, "Le canal en pleine transformation, entre usines et nouveaux parcs."),
             S("Carroll Street", 40.68000, -73.99570, "Les maisons à jardin de devant de Carroll Gardens."),
             S("Smith Street", 40.68620, -73.99060, "Friperies et boutiques ; Unearth Vintage au 159.", "r061"),
             S("Sahadi's (Atlantic Ave)", 40.69030, -73.99550, "Épices, olives, fruits secs : la caverne d'Ali Baba levantine.", "r096")],
      gf="r114"),
 dict(id="w09", title="Ruelles cachées de Downtown", theme="NYC insolite", duration=30, area="Downtown",
      start="Canal St (lignes 6, J, Z, N, Q, R, W)",
      stops=[S("Cortlandt Alley", 40.71800, -74.00200, "La ruelle des films de gangsters ; Artists Space et la vitrine du Mmuseumm.", "r053"),
             S("Columbus Park", 40.71550, -73.99970, "Joueurs de xiangqi et de cartes, chanteurs d'opéra chinois le week-end."),
             S("Doyers Street", 40.71450, -73.99800, "La rue en coude de Chinatown, ancien « Bloody Angle »."),
             S("Pied du Manhattan Bridge", 40.71630, -73.99380, "L'arche et la colonnade de 1915 côté Canal St.")],
      gf="r109"),
 dict(id="w10", title="Lower East Side gourmand", theme="Cuisine", duration=60, area="Downtown",
      start="2 Av (ligne F)",
      stops=[S("Russ & Daughters", 40.72240, -73.98830, "Saumon fumé, harengs et bagels depuis 1914.", "r042"),
             S("Tenement Museum", 40.71880, -73.99000, "Les appartements d'immigrés du 97 Orchard St (visites guidées)."),
             S("LAAMS", 40.71800, -73.99060, "Art, livres, disques et vintage au 74 Orchard.", "r060"),
             S("Essex Market", 40.71860, -73.98780, "Le marché couvert du quartier depuis 1940.")],
      gf="r042"),
 dict(id="w11", title="Jazz et soul à Harlem", theme="Culture", duration=30, area="Harlem",
      start="125 St (lignes A, B, C, D)",
      stops=[S("Apollo Theater", 40.81000, -73.95000, "La marquise rouge et le Walk of Fame sur le trottoir."),
             S("Sugar Monk", 40.80880, -73.95210, "Speakeasy artistique, jazz live le mardi.", "r036"),
             S("Hotel Theresa", 40.80950, -73.94990, "« Le Waldorf de Harlem », où Fidel Castro et Malcolm X se rencontrèrent en 1960.")],
      gf="r037"),
 dict(id="w12", title="Flânerie dans le West Village", theme="Flânerie", duration=60, area="Downtown",
      start="Christopher St–Sheridan Sq (lignes 1 et 2)",
      stops=[S("Grove Street et Grove Court", 40.73300, -74.00470, "Maisons fédérales, réverbères et une cour privée cachée derrière une grille."),
             S("Twin Peaks (102 Bedford St)", 40.73220, -74.00490, "Une maison de 1830 transformée en chalet à colombages dans les années 1920."),
             S("Commerce Street", 40.73120, -74.00560, "Rue en courbe, Cherry Lane Theatre et deux maisons jumelles face à face."),
             S("St. Luke's Place", 40.72960, -74.00580, "La plus belle rangée de maisons à perron du Village, sous les ginkgos."),
             S("Bleecker Street (entre Christopher et Bank)", 40.73390, -74.00400, "Vitrines, fleuristes et petites boutiques à regarder sans rien acheter."),
             S("Perry Street et Charles Street", 40.73540, -74.00380, "Les rues arborées les plus calmes du quartier, perrons et jardinières.")],
      gf="r031"),
 dict(id="w13", title="Flânerie à Park Slope", theme="Flânerie", duration=60, area="Brooklyn",
      start="Grand Army Plaza (lignes 2 et 3)",
      stops=[S("Grand Army Plaza", 40.67400, -73.97030, "L'arc de triomphe de Brooklyn, et le marché fermier le samedi."),
             S("Montgomery Place", 40.67140, -73.97580, "Une seule rue, que des maisons de 1890 toutes différentes."),
             S("Carroll Street (entre 8th Ave et Prospect Park West)", 40.67500, -73.97440, "Les brownstones les plus photogéniques de Park Slope."),
             S("7th Avenue", 40.67270, -73.97700, "Librairies, cafés et boutiques de quartier."),
             S("Prospect Park, Long Meadow", 40.66820, -73.97200, "La plus longue prairie urbaine des États-Unis pour finir allongée dans l'herbe.")],
      gf="r114", gfNote="100 % sans gluten, à ≈ 15 min à pied de la 7th Avenue en descendant Union Street vers Gowanus."),
]

def walk_min(a, b):
    dn = (a["lat"] - b["lat"]) * 111_000; de = (a["lng"] - b["lng"]) * 84_300
    return math.hypot(dn, de) * 1.3 / 80

def main():
    out = []
    for w in WALKS:
        legs = [walk_min(w["stops"][i], w["stops"][i + 1]) for i in range(len(w["stops"]) - 1)]
        w["walkMinutes"] = round(sum(legs))
        stop_time = w["duration"] - w["walkMinutes"]
        assert stop_time >= 3 * len(w["stops"]) // 2, (w["id"], w["walkMinutes"], w["duration"])
        print(f'{w["id"]} {w["title"]:<42} {w["duration"]:>3} min annoncées · {w["walkMinutes"]:>2} min de marche')
        out.append(w)
    (ROOT / "data" / "walks.json").write_text(json.dumps({"walks": out}, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    main()
