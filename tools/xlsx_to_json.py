#!/usr/bin/env python3
"""
Conversion du classeur Excel de référence vers data/places.json.

Usage :
    python3 tools/xlsx_to_json.py chemin/vers/fichier.xlsx data/places.json

Ce script :
  1. lit l'onglet « Adresses & Activités NY » (et uniquement celui-ci) ;
  2. normalise les champs (prix, statut sans gluten, tags, saisons) ;
  3. applique les réécritures éditoriales de tools/overrides.json ;
  4. échoue si un texte contient encore une formule à la 3e personne
     ou une mention biographique (voir tools/privacy_check.py).

Les autres onglets du classeur ne sont jamais lus : ils ne doivent pas
se retrouver dans le dépôt public.
"""
import json, re, sys, pathlib
import openpyxl

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from privacy_check import scan  # noqa: E402

SHEET = "Adresses & Activités NY"

COLS = {
    "ID": "id", "Nom du lieu": "name", "Catégorie": "category", "Quartier": "zone",
    "Adresse exacte": "address", "Niveau Prix": "price", "Tarifs relevés (2026)": "priceNote",
    "Statut Sans Gluten": "gfRaw", "Détails Sans Gluten": "gfNote", "Comment réserver": "booking",
    "Horaires": "hours", "Ambiance & À savoir": "about", "Occasions / Tags": "tags",
    "Site / Liens vérifiés": "url", "Statut & Date vérif.": "verification",
}

# Libellés de catégories : on garde les valeurs du classeur comme clés,
# mais une catégorie est renommée pour un libellé plus neutre.
CATEGORY_RENAME = {"Prof, Librairies & Cadeaux": "Librairies, Papeterie & Cadeaux"}

# Statut sans gluten -> code stable utilisé par les filtres.
GF_MAP = {
    "100 % GF": "100",
    "Options GF sûres": "options",
    "À confirmer": "confirmer",
    "Peu d'options GF": "peu",
    "Options boissons": "na",
    "Options café": "na",
    "Sans objet": "na",
}

SEASONS = ["Printemps", "Été", "Automne", "Hiver"]

TAG_RENAME = {"Proche maison": "Dans le quartier", "Dîner famille": "Dîner convivial", "Prof": None}

def clean(v):
    if v is None:
        return ""
    t = re.sub(r"\s+", " ", str(v)).strip()
    return t.replace(" — ", " ; ").replace("—", " ; ")  # pas de tiret cadratin

def maps_query(name, address):
    """Adresse unique -> adresse sans parenthèses ; sinon nom du lieu + New York."""
    a = re.sub(r"\s*\([^)]*\)", "", address).strip(" ,")
    multi = any(c in address for c in ("|", ";", " & ")) or "variable" in address.lower()
    if multi or not re.match(r"^\d", a):
        base = re.sub(r"\s*\(.*", "", name)
        return f"{base}, New York"
    return f"{re.sub(r'\s*\(.*', '', name)}, {a}"

def norm_price(raw):
    """'$ - $$' -> '$–$$' ; garde la mention 🆓."""
    p = clean(raw).replace(" - ", "-").replace("-", "–")
    return p

def price_flags(p):
    levels = [len(m) for m in re.findall(r"\$+", p)]
    return {"free": "🆓" in p, "min": min(levels) if levels else 0, "max": max(levels) if levels else 0}

def has_doubt(*texts):
    t = " ".join(texts).lower()
    return any(k in t for k in ("à confirmer", "à reconfirmer", "à vérifier", "variable"))

def main(src, dst):
    overrides = json.loads((HERE / "overrides.json").read_text(encoding="utf-8"))
    ws = openpyxl.load_workbook(src, read_only=True)[SHEET]
    rows = list(ws.iter_rows(values_only=True))
    header = [clean(h) for h in rows[0]]
    places = []
    for r in rows[1:]:
        if r[0] is None:
            continue
        raw = {COLS[h]: clean(v) for h, v in zip(header, r) if h in COLS}
        pid = int(raw["id"])
        ov = overrides["places"].get(str(pid), {})
        for k, v in ov.items():
            if not k.startswith("_") and k != "tags_add":
                raw[k] = v
        tags = []
        for t in [x.strip() for x in raw["tags"].split(",") if x.strip()] + ov.get("tags_add", []):
            t = TAG_RENAME.get(t, t)
            if t and t not in tags:
                tags.append(t)
        price = norm_price(raw["price"])
        place = {
            "id": f"r{pid:03d}",
            "name": raw["name"],
            "category": CATEGORY_RENAME.get(raw["category"], raw["category"]),
            "zone": raw["zone"],
            "address": raw["address"],
            "mapsQuery": ov.get("_mapsQuery") or maps_query(raw["name"], raw["address"]),
            "price": price,
            "priceFlags": price_flags(price),
            "priceNote": raw["priceNote"],
            "gf": ov.get("_gf") or GF_MAP.get(raw["gfRaw"], "confirmer"),
            "gfLabel": raw["gfRaw"],
            "gfNote": raw["gfNote"],
            "booking": raw["booking"],
            "hours": raw["hours"],
            "about": raw["about"],
            "tags": tags,
            # Saisons portées par les tags (« Printemps », « Été », « Automne », « Hiver ») ;
            # une fiche sans tag de saison est valable toute l'année.
            "seasons": [t for t in tags if t in SEASONS],
            "url": raw["url"].split(" ")[0],
            "verification": raw["verification"],
            "toConfirm": has_doubt(raw["verification"], raw["hours"], raw["gfNote"], raw["priceNote"], raw["address"]),
            "auditNote": ov.get("_audit", ""),
        }
        places.append(place)

    problems = scan(json.dumps(places, ensure_ascii=False))
    if problems:
        print("Contrôle confidentialité : textes à réécrire dans tools/overrides.json")
        for p in problems:
            print("  -", p)
        sys.exit(1)

    out = {"source": pathlib.Path(src).name.split("_v")[-1] if "_v" in src else "xlsx",
           "count": len(places), "places": places}
    pathlib.Path(dst).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(places)} fiches écrites dans {dst}")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
