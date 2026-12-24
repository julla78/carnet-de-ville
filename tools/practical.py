#!/usr/bin/env python3
"""
Infos pratiques calculées à partir des fiches (lancé par build.py) :

- shelter : « abri » (on y est à l'abri de la pluie), « dehors » ou « mixte ».
  Déduit du type de lieu, avec quelques exceptions par fiche (SHELTER_BY_ID).
- openHours : horaires structurés, seulement quand le texte « hours » est
  sans ambiguïté (« Lun-ven 7h-17h, sam-dim 8h-16h »). Sinon le champ est
  absent et le filtre « Ouvert maintenant » ne montre pas la fiche.
  Si le texte est imprécis, les horaires relevés sur Google Maps
  (tools/maps_hours.json) le remplacent.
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
    "Escapade d'un jour": "mixte", "Escapade de deux jours": "mixte", "Escapade de trois jours": "mixte",
    "Activité en plein air": "dehors",
    "Basket de rue": "dehors", "Match de baseball": "dehors", "Bon plan cinéma": None, "Appli bon plan": None,
    "Rencontres & amitiés": None, "Carte & bon plan": None,
    "Point de vue": "mixte", "Quartier & rue": "dehors", "Monument": "mixte", "Université": "mixte",
    "Marché fermier": "dehors", "Marché couvert": "abri", "Comédie musicale": "abri", "Lieu de culte": "abri",
}
SHELTER_BY_ID = {
    "r737": "dehors", "r734": "mixte", "r739": "mixte",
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
    "r940": "dehors",  # Harlem Run : course en plein air
    # Fiches des autres versions (sans effet si absentes)
    "r335": "abri", "r336": "mixte", "r337": "dehors", "r338": "dehors",
}

DAYS = {"lun": 0, "mar": 1, "mer": 2, "jeu": 3, "ven": 4, "sam": 5, "dim": 6}
DAY = r"(?:lun(?:di)?|mar(?:di)?|mer(?:credi)?|jeu(?:di)?|ven(?:dredi)?|sam(?:edi)?|dim(?:anche)?)\.?"
DAYS_PART = rf"(?:tous les jours|tlj|{DAY}(?:\s*(?:-|&|et|,)\s*{DAY})*)"
TIME = r"(\d{1,2})h(\d{2})?|(minuit|midi)"
SEG = re.compile(rf"({DAYS_PART})\s*(?:de\s+)?(?:{TIME})\s*(?:-|à)\s*(?:{TIME})", re.I)
CLOCK = r"(?:\d{1,2}h(?:\d{2})?|minuit|midi)"
TWICE = re.compile(rf"((?P<days>{DAYS_PART})\s*{CLOCK}\s*-\s*{CLOCK})\s+et\s+(?P<next>{CLOCK}\s*-\s*{CLOCK})", re.I)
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
    # « jeu 12h-15h et 17h-22h » : la seconde plage reprend les mêmes jours.
    t = TWICE.sub(lambda m: f"{m.group(1)}, {m.group('days')} {m.group('next')}", t)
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

JOURS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]


def fmt_time(m):
    m %= 1440
    if m == 0:
        return "minuit"
    return f"{m // 60}h{m % 60:02d}" if m % 60 else f"{m // 60}h"


def fmt_week(week):
    """{"0": [[600, 1260]], …} -> « Lun-ven 10h-21h, sam-dim 11h-22h, fermé le mar »."""
    def rng(rs):
        return " et ".join("24 h/24" if a == 0 and b == 1440 else f"{fmt_time(a)}-{fmt_time(b)}" for a, b in rs)
    days = [rng(week[str(d)]) if str(d) in week else None for d in range(7)]
    if all(x == days[0] and x for x in days):
        return f"Tous les jours {days[0]}"

    def names(ds):  # [0, 1, 2, 4] -> « lun-mer et ven »
        runs, i = [], 0
        while i < len(ds):
            j = i
            while j + 1 < len(ds) and ds[j + 1] == ds[j] + 1:
                j += 1
            a, b = ds[i], ds[j]
            runs += [JOURS[a]] if a == b else ([JOURS[a], JOURS[b]] if b == a + 1 else [f"{JOURS[a]}-{JOURS[b]}"])
            i = j + 1
        return runs[0] if len(runs) == 1 else ", ".join(runs[:-1]) + " et " + runs[-1]

    order = []
    for d, txt in enumerate(days):
        if txt is not None and txt not in order:
            order.append(txt)
    parts = [f"{names([d for d in range(7) if days[d] == txt])} {txt}" for txt in order]
    text = ", ".join(parts)
    closed = [d for d in range(7) if days[d] is None]
    if closed:
        text += ", fermé " + names(closed)
    return text[0].upper() + text[1:]


DAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def fmt_week_en(week):
    """Même chose en anglais (guide des amis) : « Mon-Fri 10 am-9 pm, Sat 11 am-10 pm, closed Sun »."""
    def t(m):
        m %= 1440
        if m == 0: return "midnight"
        if m == 720: return "noon"
        h, mi = divmod(m, 60)
        return f"{(h - 1) % 12 + 1}{':%02d' % mi if mi else ''} {'am' if h < 12 else 'pm'}"
    def rng(rs):
        return " and ".join("24 hours" if a == 0 and b == 1440 else f"{t(a)}-{t(b)}" for a, b in rs)
    days = [rng(week[str(d)]) if str(d) in week else None for d in range(7)]
    if all(x == days[0] and x for x in days):
        return f"Daily {days[0]}"
    def names(ds):
        runs, i = [], 0
        while i < len(ds):
            j = i
            while j + 1 < len(ds) and ds[j + 1] == ds[j] + 1:
                j += 1
            a, b = ds[i], ds[j]
            runs += [DAYS_EN[a]] if a == b else ([DAYS_EN[a], DAYS_EN[b]] if b == a + 1 else [f"{DAYS_EN[a]}-{DAYS_EN[b]}"])
            i = j + 1
        return ", ".join(runs)
    order = []
    for x in days:
        if x is not None and x not in order:
            order.append(x)
    parts = [f"{names([d for d in range(7) if days[d] == x])} {x}" for x in order]
    closed = [d for d in range(7) if days[d] is None]
    if closed:
        parts.append("closed " + names(closed))
    return "; ".join(parts)


def main():
    path = ROOT / "data" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    n_open = 0
    mh = ROOT / "tools" / "maps_hours.json"
    maps = json.loads(mh.read_text(encoding="utf-8"))["places"] if mh.exists() else {}
    for p in data["places"]:
        shelter = SHELTER_BY_ID.get(p["id"], SHELTER_BY_TYPE.get(p.get("placeType"), "abri"))
        if p.get("placeType") is None and p["id"] not in SHELTER_BY_ID:
            shelter = None
        p.pop("shelter", None); p.pop("openHours", None)
        if shelter:
            p["shelter"] = shelter
        m = maps.get(p["id"])
        # « override » : relevé Google Maps de l'audit complet, prioritaire sur le texte saisi.
        oh = None if (m and m.get("override")) else parse_hours(p.get("hours"))
        if not oh and m:
            oh = m["openHours"]
            p["hours"] = fmt_week(oh) + (f" ; {m['note']}" if m.get("note") else "") + " (Google Maps, " + m.get("date", "déc. 2026") + ")"
        if oh:
            p["openHours"] = oh
            n_open += 1
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Horaires structurés : {n_open} fiches sur {len(data['places'])}")


if __name__ == "__main__":
    main()
