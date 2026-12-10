#!/usr/bin/env python3
"""
Infos pratiques calculées à partir des fiches (lancé par build.py) :

- shelter : « abri » (on y est à l'abri de la pluie), « dehors » ou « mixte ».
  Déduit du type de lieu, avec quelques exceptions par fiche (SHELTER_BY_ID).
- openHours : horaires structurés, seulement quand le texte « hours » est
  sans ambiguïté (« Lun-ven 7h-17h, sam-dim 8h-16h »). Sinon le champ est
  absent et le filtre « Ouvert maintenant » ne montre pas la fiche.
  Format : {"0": [[début, fin], …], …} en minutes, 0 = lundi ; une fin
  après minuit dépasse 1440 (ex. 16h-2h = [960, 1560]).

Usage : python3 tools/practical.py  (après geo_enrich.py)
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent

SHELTER_BY_TYPE = {
    "Balade & itinéraire": "dehors", "Parc & jardin": "dehors", "Plage": "dehors",
    "Central Park": "dehors", "Pique-nique": "dehors",
    "Spa & piscine": "mixte", "Escapade en train": "mixte",
    "Activité en plein air": "dehors",
    "Basket de rue": "dehors", "Match de baseball": "dehors", "Bon plan cinéma": None, "Appli bon plan": None,
    "Rencontres & amitiés": None, "Carte & bon plan": None,
}
SHELTER_BY_ID = {
    "r065": "mixte",   # TKTS : guichet en plein air à Times Square
    "r066": "dehors",  # Shakespeare in the Park
    "r076": "mixte", "r077": "mixte", "r078": "mixte", "r079": "mixte",
    "r094": "dehors",  # Bryant Park
    "r097": "dehors",  # piscines en plein air
    "r099": "abri",    # bains et spas couverts
    "r112": "dehors",  # camion de rue
    "r410": "mixte",   # Langroops : dedans l'hiver, dehors l'été
    "r411": "abri", "r413": "abri", "r414": "abri", "r415": "abri",
    "r416": "abri",    # Dia Beacon (musée couvert)
    "r417": "dehors",
    "r514": "dehors",  # Shakespeare gratuit à Marcus Garvey Park
    "r637": "dehors",  # Chelsea Flea : parking en plein air
    "r638": "mixte",   # Brooklyn Flea : sous l'arche du pont
    # Fiches des autres versions (sans effet si absentes)
    "r335": "abri", "r336": "mixte", "r337": "dehors", "r338": "dehors",
}

DAYS = {"lun": 0, "mar": 1, "mer": 2, "jeu": 3, "ven": 4, "sam": 5, "dim": 6}
DAY = r"(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?)\.?"
DAYS_PART = rf"(?:tous les jours|tlj|{DAY}(?:\s*(?:-|&|et|,)\s*{DAY})*)"
TIME = r"(\d{1,2})h(\d{2})?|(minuit|midi)"
SEG = re.compile(rf"({DAYS_PART})\s*(?:de\s+)?(?:{TIME})\s*(?:-|à)\s*(?:{TIME})", re.I)
CLOSED = re.compile(rf"ferm[ée]s?\s+(?:le\s+)?{DAY}(?:\s*(?:-|&|et|,)\s*{DAY})*", re.I)
# Textes à ne pas interpréter : plusieurs adresses, horaires incertains ou saisonniers.
UNSURE = re.compile(r"variable|selon|saison|env\.|~|\bou\b|non (?:affich|publi|indiqu)|vérifier|:|\||jusqu'à|dès|vers", re.I)


def minutes(h, m, word):
    if word:
        return 0 if word.lower() == "minuit" else 720
    return int(h) * 60 + int(m or 0)


def day_list(part):
    part = part.lower()
    if part in ("tous les jours", "tlj"):
        return list(range(7))
    out = []
    for chunk in re.split(r"\s*(?:&|et|,)\s*", part):
        ends = [DAYS[d[:3]] for d in re.findall(DAY, chunk, re.I)]
        if len(ends) == 2 and "-" in chunk:
            a, b = ends
            out += [(a + i) % 7 for i in range((b - a) % 7 + 1)]
        else:
            out += ends
    return out


def parse_hours(text):
    if not text:
        return None
    t = re.sub(r"\([^)]*\)", "", text)  # « (à confirmer) », « (site officiel) »…
    if UNSURE.search(t):
        return None
    week = {}
    for m in SEG.finditer(t):
        start = minutes(m.group(2), m.group(3), m.group(4))
        end = minutes(m.group(5), m.group(6), m.group(7))
        if end <= start:
            end += 1440
        for d in day_list(m.group(1)):
            week.setdefault(str(d), []).append([start, end])
    rest = CLOSED.sub("", SEG.sub("", t))
    # Tout le texte doit avoir été compris : il ne reste que de la ponctuation.
    if not week or re.search(r"\d|\w{4,}", rest):
        return None
    return week


def main():
    path = ROOT / "data" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    n_open = 0
    for p in data["places"]:
        shelter = SHELTER_BY_ID.get(p["id"], SHELTER_BY_TYPE.get(p.get("placeType"), "abri"))
        if p.get("placeType") is None and p["id"] not in SHELTER_BY_ID:
            shelter = None
        p.pop("shelter", None); p.pop("openHours", None)
        if shelter:
            p["shelter"] = shelter
        oh = parse_hours(p.get("hours"))
        if oh:
            p["openHours"] = oh
            n_open += 1
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Horaires structurés : {n_open} fiches sur {len(data['places'])}")


if __name__ == "__main__":
    main()
