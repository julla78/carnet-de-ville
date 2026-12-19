#!/usr/bin/env python3
"""Programme clé en main : un programme propre à chaque durée (3, 5, 7 ou 10 jours), demande de Julie du 19 déc. 2026.

Comme les itinéraires courts des guides (idée seulement, aucun texte repris) : les formules courtes ne sont pas un
simple sous-ensemble des 10 jours, certaines journées sont recomposées pour couvrir l'essentiel sans courir.
- 3 jours : A Midtown jusqu'à Broadway (jour 1 + la comédie musicale du jour 6) ; B la statue, Lower Manhattan
  puis le pont de Brooklyn à pied et Dumbo (jours 2 et 3 réunis) ; C Central Park, le Met puis Washington Square
  et le West Village (jours 4 et 5 réunis).
- 5 jours : A, puis les jours 2, 3, 4 et 5 du programme complet (Broadway passe le jour 1 ; la High Line saute).
- 7 jours : jours 1 à 7. 10 jours : tout le programme.
Trajets : toutes les étapes sont des fiches déjà contrôlées contre les zones (PR 75 et suivantes) ; les liaisons
nouvelles (Oculus -> pont de Brooklyn par City Hall Park, Dumbo, métro 4/5/6 de 86 St à Union Square puis
Washington Square) restent hors de toute zone (la plus proche, Lower East Side, est à l'est d'Essex St).
Écrit guide.json « formulas » (pour guide.html, ?jours=3|5|7|10) et visite.json « formulas » (rubrique de l'appli).
Relançable, avant build.py. Français seulement.
"""
import copy, json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
F = lambda s: {"fr": s}


def load(p):
    return json.loads((ROOT / p).read_text(encoding="utf-8"))


def save(p, d):
    (ROOT / p).write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


G = load("tools/guide.json")
D = {d["day"]: d for d in G["days"]}


def steps(n, keep=None, drop=()):
    out = [copy.deepcopy(s) for s in D[n]["steps"] if (keep is None or s.get("p") in keep or s.get("w") in keep) and s.get("p") not in drop]
    return out


# ---------- A : Midtown, des gratte-ciel à Broadway (jour 1 + la comédie musicale du jour 6)
A = copy.deepcopy(D[1])
A["title"] = F("Midtown, des gratte-ciel à Broadway")
A["when"] = F("Du lundi au samedi (la salle de lecture de la bibliothèque est fermée le dimanche). Tout se fait à pied, environ 4 km, et le soir une comédie musicale.")
st = [s for s in steps(1) if s.get("p") not in ("r732", "r721")]
for s in st:
    if s.get("p") == "r708":
        s["t"] = "19:00"
        s["n"] = F("Times Square quand les écrans s'allument, juste avant le spectacle. Sac fermé devant soi, et refuser les personnages costumés qui demandent de l'argent. Sans billet : le guichet TKTS sous les marches rouges vend les places du soir à prix réduit.")
st += [copy.deepcopy(s) for s in D[6]["steps"] if s.get("p") in ("r744", "r742", "r741")]
st.append({"t": "", "p": "r721", "o": True, "n": F("Autre possibilité : l'Empire State Building à la place du Top of the Rock, à l'ouverture ou après 21 h, après le spectacle.")})
A["steps"] = st
A["reserve"] = copy.deepcopy(D[1]["reserve"]) + copy.deepcopy(D[6]["reserve"])
A["end"] = F("Times Sq–42 St (presque toutes les lignes), après le spectacle")
A["pauses"] = copy.deepcopy(D[1]["pauses"]) + copy.deepcopy(D[6]["pauses"])
A["planb"] = F("Tout est à l'abri sauf la marche entre les étapes, et le spectacle est en salle. S'il pleut, garder la bibliothèque, Grand Central et la cathédrale, et réserver l'observatoire pour un soir dégagé.")

# ---------- B : la statue, Lower Manhattan et le pont de Brooklyn (jours 2 et 3 réunis)
B = copy.deepcopy(D[2])
B["title"] = F("La statue de la Liberté, Lower Manhattan et le pont de Brooklyn")
B["when"] = F("N'importe quel jour. Prévoir la matinée entière pour la statue (contrôle de sécurité comme à l'aéroport), puis traverser le pont en fin de journée : moins de monde qu'à midi, et Manhattan s'allume.")
st = [s for s in steps(2) if s.get("p") not in ("r486", "r734", "r703")]
for s in st:
    if s.get("p") == "r702":
        s["n"] = F("Les deux bassins du mémorial (gratuit, 30 min). Le musée demande 2 h : seulement si vous avez réservé.")
st += [
    {"t": "16:30", "p": "r706", "n": F("Rejoindre l'entrée du pont par City Hall Park (10 min à pied depuis l'Oculus) et traverser vers Brooklyn, environ 40 min en marchant tranquillement. En hiver, le soleil se couche vers 16 h 30 : la ville s'allume pendant la traversée.")},
    {"t": "17:30", "p": "r311", "n": F("Descendre vers Dumbo : la photo du pont de Manhattan sur Washington Street, puis la vue sur la pointe de Manhattan illuminée depuis les pelouses du Pier 1.")},
    {"t": "19:00", "n": F("Dîner à Dumbo (la pizza au feu de charbon de Juliana's, 19 Old Fulton St, au pied du pont), puis retour par le métro F à York St ou A, C à High St.")},
]
B["steps"] = st
B["end"] = F("Dumbo : York St (ligne F) ou High St (lignes A, C)")
B["fact"] = copy.deepcopy(D[3]["fact"])
B["pauses"] = copy.deepcopy(D[2]["pauses"]) + [p for p in copy.deepcopy(D[3]["pauses"]) if p.get("name") == "Jacques Torres Chocolate"]
B["planb"] = F("Le ferry part même sous la pluie, mais la brume cache la statue : échanger avec un autre jour. Par mauvais temps, remplacer le pont par le musée du 11 Septembre, à l'abri.")

# ---------- C : Central Park, le Met et le Village (jours 4 et 5 réunis)
C = copy.deepcopy(D[4])
C["title"] = F("Central Park, le Met et le Village")
C["when"] = F("Pas le mercredi (le Met est fermé), ni le lundi pour le petit-déjeuner chez Barney Greengrass. Un seul grand musée ce jour-là, puis le Village en fin de journée.")
st = steps(4, keep={"r343", "r306", "r051"})
for s in st:
    if s.get("p") == "r051":
        s["n"] = F("Choisir trois ou quatre salles (Égypte et temple de Dendour, impressionnistes, armures), compter 3 h. Le toit-terrasse de mai à octobre.")
st += [
    {"t": "14:00", "n": F("Métro 4, 5 ou 6 à 86 St (Lexington Ave), à 10 min du Met, jusqu'à 14 St–Union Sq, puis 10 min à pied jusqu'à Washington Square.")},
]
st += [copy.deepcopy(s) for s in D[5]["steps"] if s.get("p") in ("r713", "r144", "r214") or s.get("w") == "w60"]
for s in st:
    if s.get("p") == "r713":
        s["t"] = "15:00"
    if s.get("w") == "w60":
        s["t"] = "15:45"
    if s.get("p") == "r144":
        s["t"] = "19:00"
    if s.get("p") == "r214":
        s["t"] = "20:30"; s["o"] = True
C["steps"] = st
C["end"] = F("W 4 St–Washington Sq (lignes A, B, C, D, E, F, M)")
C["fact"] = copy.deepcopy(D[5]["fact"])
C["pauses"] = [p for p in copy.deepcopy(D[4]["pauses"]) if p.get("p") == "r130"] + [p for p in copy.deepcopy(D[5]["pauses"]) if p.get("p") == "r961"]
C["planb"] = F("Rester plus longtemps au Met (le Guggenheim est à 6 rues), puis finir au Village dans un café plutôt que la boucle à pied.")

G["formulas"] = {
    "3": {"label": "3 jours", "lede": "L'essentiel sans courir : les gratte-ciel et Broadway, la statue et le pont de Brooklyn, Central Park, le Met et le Village.", "days": [A, B, C]},
    "5": {"label": "5 jours", "lede": "Les incontournables, plus Dumbo et Williamsburg, puis Chinatown, SoHo et le Village. Broadway se fait dès le premier soir.", "days": [A, 2, 3, 4, 5]},
    "7": {"label": "7 jours", "lede": "La High Line et Broadway ont leur journée, et Harlem un dimanche.", "days": [1, 2, 3, 4, 5, 6, 7]},
    "10": {"label": "10 jours", "lede": "Le programme complet : un quartier par jour, avec le Lower East Side, Coney Island ou le Queens, et un jour au choix.", "days": list(range(1, 11))},
}
G.pop("short", None)
save("tools/guide.json", G)

# ---------- rubrique de l'appli (matin, après-midi, soir)
V = load("tools/visite.json")
P = {d["day"]: d for d in V["programme"]}
aA = dict(title="Midtown, des gratte-ciel à Broadway",
          morning="La bibliothèque de la 5e Avenue (salle de lecture avant 11 h), Grand Central et la flèche du Chrysler Building.",
          afternoon="La cathédrale Saint-Patrick, le Rockefeller Center et le Top of the Rock au coucher du soleil.",
          evening="Times Square quand les écrans s'allument, puis une comédie musicale à Broadway.",
          walks=[], places=["r726", "r724", "r725", "r727", "r722", "r708", "r744"], events=[],
          tip="Réserver le Top of the Rock (créneau du coucher du soleil) et les places de la comédie musicale. Sans billet : le guichet TKTS de Times Square.")
aB = dict(title="La statue de la Liberté, Lower Manhattan et le pont de Brooklyn",
          morning="Le premier ferry pour la statue et Ellis Island, à Battery Park.",
          afternoon="Wall Street, les bassins du mémorial du 11 Septembre et l'Oculus.",
          evening="Le pont de Brooklyn à pied quand la ville s'allume, puis Dumbo et ses pelouses face à Manhattan.",
          walks=["w07"], places=["r701", "r705", "r702", "r704", "r706", "r311"], events=[],
          tip="Réserver le ferry sur le site officiel (seul vendeur autorisé). Traverser le pont en fin de journée : moins de monde qu'à midi.")
aC = dict(title="Central Park, le Met et le Village",
          morning="Petit-déjeuner new-yorkais à l'Upper West Side, Central Park par Bethesda Terrace, puis le Met (trois ou quatre salles).",
          afternoon="Métro jusqu'à Union Square : Washington Square et la grande boucle du West Village.",
          evening="Dîner italien au Village, puis jazz gratuit.",
          walks=["w60"], places=["r343", "r306", "r051", "r713", "r144", "r214"], events=[],
          tip="Pas le mercredi (le Met est fermé). Un seul grand musée ce jour-là.")
V["formulas"] = {k: {"label": f["label"], "lede": f["lede"], "days": [d if isinstance(d, int) else None for d in f["days"]]} for k, f in G["formulas"].items()}
V["formulas"]["3"]["days"] = [aA, aB, aC]
V["formulas"]["5"]["days"] = [aA, 2, 3, 4, 5]
V.pop("short", None)
save("tools/visite.json", V)
print("formules 3, 5, 7, 10 écrites")
