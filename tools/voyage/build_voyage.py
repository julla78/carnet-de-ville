#!/usr/bin/env python3
"""Rubrique Voyage : assemble data/voyage.json (destinations, normales mensuelles, avis de sécurité)
et data/visas.json (exigences d'entrée par passeport).

Sources :
- Normales climatiques 1991-2020 : réanalyse ERA5 (Copernicus / ECMWF), servie par Open-Meteo
  sur AWS Open Data (CC BY 4.0). Extraction : tools/voyage/era5_extract.py (hors ligne, longue) ->
  tools/voyage/climat.json (déjà calculé, versionné).
- Température de la mer : ERA5, moyennes 2025-2026 (fichiers récents seulement).
- Avis aux voyageurs : Département d'État américain (relevé du 19 déc. 2026), tools/voyage/risques.py.
- Visas : Passport Index Data (github.com/imorte/passport-index-data, MIT, 17 févr. 2026).
"""
import json, math, pathlib, csv, sys
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
import destinations_a, destinations_b, destinations_c, destinations_d, risques, pays

ZONES = [("nam", "Amérique du Nord"), ("car", "Caraïbes"), ("cam", "Mexique et Amérique centrale"), ("sam", "Amérique du Sud"),
         ("eur", "Europe"), ("cac", "Caucase et Asie centrale"), ("med", "Méditerranée et Moyen-Orient"), ("afr", "Afrique"),
         ("asu", "Asie du Sud"), ("ase", "Asie de l'Est"), ("asse", "Asie du Sud-Est"), ("oce", "Océanie")]
NYC = (40.64, -73.78)  # JFK

def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))

def flight_minutes(dist, direct):
    # estimation : 830 km/h en croisière + 35 min (décollage, approche) ; avec escale : trajet 12 % plus long + 2 h d'attente
    if direct: return round((dist / 830 * 60 + 35) / 15) * 15
    return round((dist * 1.12 / 820 * 60 + 35 + 120) / 15) * 15

# Correction d'altitude des températures. ERA5 donne la moyenne d'une maille de ~25 km : sur une île
# montagneuse ou une côte au pied des reliefs (Tenerife : maille à 630 m), la plage est plus chaude que
# la maille. Pour les destinations de plage, on ramène tx et tn au niveau de la plage avec le gradient
# standard de 6,5 °C par 1000 m. Altitude des mailles : ERA5 « HSURF » (Open-Meteo, CC BY 4.0).
LAPSE = 0.0065
PLAGE_ALT = {"lilongwe": 475}  # lac Malawi ; les autres plages sont au niveau de la mer
# Altitude réelle (m, valeurs arrondies) des villes dont la maille ERA5 est nettement plus haute ou plus basse.
ALT = {"palmsprings": 150, "sedona": 1300, "asheville": 650, "jackson": 1900, "banff": 1380, "whistler": 670,
       "cdmx": 2240, "caracas": 900, "lima": 150, "cuenca": 2560, "bogota": 2640, "arequipa": 2335, "cusco": 3400,
       "atacama": 2400, "salta": 1190, "bariloche": 900, "elcalafate": 200, "ushuaia": 20, "lapaz-bo": 3640,
       "grenade": 740, "galice": 100, "madere": 50, "lyon": 200, "chamonix": 1035, "florence": 50, "dolomites": 1220,
       "turin": 240, "thessalonique": 10, "zurich": 410, "zermatt": 1600, "interlaken": 570, "innsbruck": 575,
       "ljubljana": 295, "sofia": 550, "sarajevo": 520, "skopje": 240, "fes": 410, "amman": 900, "teheran": 1200,
       "tbilissi": 500, "kazbegi": 1740, "erevan": 1000, "dilijan": 1500, "almaty": 800, "bichkek": 800,
       "douchanbe": 800, "oulanbator": 1350, "ladakh": 3500, "bhoutan": 2300, "kandy": 500, "kaboul": 1790,
       "kyoto": 50, "hiroshima": 10, "alpesjaponaises": 570, "taipei": 10, "hualien": 10, "chiangmai": 310,
       "sapa": 1500, "kualalumpur": 60, "queenstown": 330, "rotorua": 280, "johannesburg": 1750, "windhoek": 1650,
       "arusha": 1400, "guilin": 150, "chengdu": 500}

# Deuxième correction, pour les petites îles et les côtes : une maille surtout marine a l'écart jour-nuit
# de la mer (1 à 3 °C), alors qu'une plage a environ 6 °C d'écart (moyennes des stations côtières).
# Si l'écart est plus faible, on l'élargit à 6 °C autour de la même moyenne.
ECART_COTE = 6.0
ILES = {"madere", "lapalma"}  # petites îles sans plage notée, même effet de maille marine

def corrige_altitude(id_, types, c):
    beach = "p" in types
    cell = CELLS.get(id_, 0)
    if cell < -500: cell = 0  # -999 = maille marine, sans altitude
    if id_ in ALT: dz = cell - ALT[id_]
    elif beach or id_ in ILES: dz = cell - PLAGE_ALT.get(id_, 10)
    else: return c
    k = LAPSE * dz if abs(dz) >= 50 else 0.0
    out = []
    for r in c:
        tx, tn = r[0] + k, r[1] + k
        if (beach or id_ in ILES) and tx - tn < ECART_COTE:
            e = (ECART_COTE - (tx - tn)) / 2
            tx, tn = tx + e, tn - e
        out.append([round(tx, 1), round(tn, 1), *r[2:]])
    return out

CELLS = json.loads((HERE / "cellules_altitude.json").read_text(encoding="utf-8"))

def main():
    D = destinations_a.D + destinations_b.D + destinations_c.D + destinations_d.D
    clim = json.loads((HERE / "climat.json").read_text(encoding="utf-8"))
    zone_ids = {z for z, _ in ZONES}
    out = []
    for (id_, name, cc, zones, lat, lon, iata, direct, last, types, price, sit) in D:
        zs = zones.split()
        assert all(z in zone_ids for z in zs), (id_, zones)
        assert id_ in clim, f"{id_} : pas de normales climatiques"
        dist = round(km(NYC, (lat, lon)) / 10) * 10
        us = risques.US.get(cc)
        lvl = risques.DEST.get(id_, (us[0] if us else 0, None))
        out.append({"id": id_, "name": name, "cc": cc, "zones": zs, "lat": lat, "lon": lon, "iata": iata,
                    "direct": bool(direct), "last": last, "types": types, "price": price, "sit": sit,
                    "km": dist, "fly": destinations_d.GROUND[id_][0] if id_ in destinations_d.GROUND else flight_minutes(dist, direct),
                    "ground": destinations_d.GROUND[id_][1] if id_ in destinations_d.GROUND else None, "lvl": lvl[0], "lvlNote": lvl[1],
                    "c": corrige_altitude(id_, types, clim[id_])})
    countries = {}
    for cc in sorted({d["cc"] for d in out}):
        nm, us_slug, fr_slug, side = pays.P[cc]
        us = risques.US.get(cc)
        countries[cc] = {"name": nm, "side": side, "eee": cc in pays.EEE,
                         "us": {"lvl": us[0], "date": us[1], "why": us[2]} if us else None,
                         "usUrl": f"https://travel.state.gov/en/international-travel/travel-advisories/{us_slug}.html" if us_slug else None,
                         "frUrl": f"https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/{fr_slug}/" if fr_slug else None,
                         "zones": risques.ZONES.get(cc)}
    data = {"asof": risques.DATE_AVIS, "zones": [{"id": z, "label": l} for z, l in ZONES],
            "countries": countries, "dest": out}
    (ROOT / "data" / "voyage.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"data/voyage.json : {len(out)} destinations, {len(countries)} pays")
    build_visas({d["cc"] for d in out})

# Codes compacts : nombre = jours sans visa ; f sans visa (durée non précisée) ; a visa à l'arrivée ;
# t autorisation électronique (ETA, ESTA…) ; e e-visa ; v visa consulaire ; x entrée refusée ; = son propre pays.
CODE = {"visa free": "f", "visa on arrival": "a", "eta": "t", "e-visa": "e", "visa required": "v", "no admission": "x"}

def build_visas(dests):
    src = json.loads((HERE / "passport_index.json").read_text(encoding="utf-8"))["data"]
    rows = [{"Passport": p, "Destination": d, "Requirement": r} for p, m in src.items() for d, r in m.items()]
    known = sorted({r["Destination"] for r in rows} & dests)
    names = json.loads((HERE / "pays_noms.json").read_text(encoding="utf-8"))
    table = {}
    for r in rows:
        if r["Destination"] not in known: continue
        req = r["Requirement"]
        code = "=" if req == "-1" else (req if req.isdigit() else CODE[req])
        table.setdefault(r["Passport"], {})[r["Destination"]] = code
    passports = sorted(table, key=lambda p: names.get(p, p))
    data = {"source": "Passport Index Data (imorte/passport-index-data, licence MIT), mise à jour du 17 févr. 2026",
            "dest": known, "passports": [{"cc": p, "name": names.get(p, p)} for p in passports],
            "t": {p: "|".join(table[p].get(d, "") for d in known) for p in passports}}
    (ROOT / "data" / "visas.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"data/visas.json : {len(passports)} passeports, {len(known)} pays de destination")

if __name__ == "__main__":
    main()
