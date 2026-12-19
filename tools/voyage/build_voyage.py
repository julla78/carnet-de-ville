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
import destinations_a, destinations_b, destinations_c, risques, pays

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

def main():
    D = destinations_a.D + destinations_b.D + destinations_c.D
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
                    "km": dist, "fly": flight_minutes(dist, direct), "lvl": lvl[0], "lvlNote": lvl[1],
                    "c": clim[id_]})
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
