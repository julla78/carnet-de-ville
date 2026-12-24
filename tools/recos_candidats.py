#!/usr/bin/env python3
"""Tri des candidats aux « Recos » (19 déc. 2026) sur TOUTES les fiches de data/places.json.
Critères mesurables appliqués ici (les autres, particularité unique et ambiance, restent au jugement) :
- hors lieux pratiques (Pratique, Courses & Monde, Beauté, Sport) ;
- note Google >= 4,5 avec au moins 100 avis (champ rating) ; une expérience (cours, rencontre, scène, musée,
  balade, lieu gratuit) sans note Google n'est pas écartée pour ça : à juger ;
- pas touristique (Monuments & Visites, Escapades, tags Incontournable / Amis en visite) ;
- abordable : $ ou $$, ou gratuit ($$$ et plus = « grande occasion », signalé) ;
- pas « à reconfirmer ».
Sortie : un tableau Markdown par rubrique. Usage : python3 tools/recos_candidats.py [racine] > sortie.md"""
import json, pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
P = json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))["places"]
RECOS = set(re.findall(r'"(r\d+)"', (ROOT / "js" / "recos.js").read_text(encoding="utf-8").split("new Set([", 1)[1].split("]);", 1)[0]))
PRATIQUE = {"Pratique", "Courses & Monde", "Beauté", "Sport"}
SANS_NOTE_OK = {"Cours & Ateliers", "Rencontres", "Comme une New-Yorkaise", "Théâtre & Spectacles", "Danse & Musique", "Musées & Art", "Cinéma", "Balades & Plages"}  # expériences : souvent sans fiche Google
TOURISTE = {"Monuments & Visites", "Escapades d'un jour"}
TAGS_TOURISTE = {"Incontournable", "Amis en visite", "Touristique"}

def google(p):
    m = re.search(r"(\d[,.]\d)/5 sur Google \((\d[\d  ]*) avis", p.get("rating") or "")
    return (float(m.group(1).replace(",", ".")), int(re.sub(r"\D", "", m.group(2)))) if m else (None, None)

def verdict(p):
    if p["category"] in PRATIQUE: return None
    why = []
    note, avis = google(p)
    if note is None:
        if p["category"] not in SANS_NOTE_OK and not (p.get("priceFlags") or {}).get("free"): why.append("pas de note Google")
    elif note < 4.5: why.append(f"note {note}")
    elif avis < 100: why.append(f"{avis} avis seulement")
    if p["category"] in TOURISTE or TAGS_TOURISTE & set(p.get("tags") or []): why.append("touristique")
    mx = (p.get("priceFlags") or {}).get("max")
    if mx and mx >= 3: why.append("grande occasion ($$$+)")
    if p.get("toConfirm"): why.append("infos à reconfirmer")
    return why

rows = {}
for p in P:
    v = verdict(p)
    if v is None: continue
    rows.setdefault(p["category"], []).append((p, v))
tot = sum(1 for g in rows.values() for p, v in g if not v)
print(f"# Candidats aux Recos\n\n{tot} fiches passent tous les critères mesurables, sur {sum(map(len, rows.values()))} fiches hors lieux pratiques. "
      "★ = dans la sélection actuelle (js/recos.js), ◆ = ancienne « perle » (cœur posé d'office).\n")
for cat in sorted(rows, key=lambda c: -sum(1 for p, v in rows[c] if not v)):
    g = sorted(rows[cat], key=lambda pv: (bool(pv[1]), -(google(pv[0])[0] or 0)))
    print(f"\n## {cat} ({sum(1 for p, v in g if not v)} sur {len(g)})\n\n| | Fiche | Google | Prix | Critère manqué |\n|---|---|---|---|---|")
    for p, v in g:
        n, a = google(p)
        mark = ("★" if p["id"] in RECOS else "") + ("◆" if "Perle cachée" in (p.get("tags") or []) else "")
        print(f"| {mark} | {p['id']} {p['name']} | {f'{n} ({a})' if n else '–'} | {p.get('price') or '–'} | {', '.join(v) or 'passe'} |")

# Événements récurrents : pas de note Google, tout est au jugement (les très grands rendez-vous touristiques
# sont signalés d'après leur type et leur nom).
E = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
E = E.get("events", E) if isinstance(E, dict) else E
RECO_E = set(re.findall(r'"(e\d+)"', (ROOT / "js" / "recos.js").read_text(encoding="utf-8")))
FOULE = re.compile(r"Rockefeller|Times Square|Macy's|Dyker|Marchés de Noël|Restaurant Week|Broadway Week|Off-Broadway Week|Marathon|Pride|Parade|San Gennaro|Smorgasburg|Shakespeare in the Park|Ninth Avenue|Oysterfest|Fan Week|Thanksgiving|Turkey Trot|Polar Bear|Midnight Run|Train Show|Orchid|Flower Show|Manhattanhenge|Canstruction|Ballons", re.I)
print(f"\n## Événements récurrents ({len(E)})\n\n| | Événement | Type | Remarque |\n|---|---|---|---|")
for e in sorted(E, key=lambda e: (e["id"] not in RECO_E, bool(FOULE.search(e["name"])), e["id"])):
    print(f"| {'★' if e['id'] in RECO_E else ''} | {e['id']} {e['name']} | {e.get('kind') or '–'} | {'très touristique ou grande foule' if FOULE.search(e['name']) else 'à juger'} |")
