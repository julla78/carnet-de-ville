#!/usr/bin/env python3
"""Passe de vérification du 19 déc. 2026 (Google Maps dans le navigateur de Claude + sites officiels).
À lancer APRÈS tools/completer_2026_12_13.py, puis tools/build.py. Relançable (idempotent).
- Lève le champ interne aVerifier et la mention « à vérifier dans Chrome » sur les fiches revérifiées.
- Corrige horaires, adresses, liens et prix trouvés différents."""
import json, pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP = ROOT / "tools" / "extra_places.json"
D = "19 déc. 2026"
GM = f"Google Maps, relevé le {D}"

def R(note, n):  # note Google
    return f"{note}/5 sur Google ({n} avis), relevé le {D}"

FIX = {
 # --- fiches récentes (r886-r953) : écarts trouvés sur Google Maps
 "r900": dict(hours=f"Mer-dim 15h-21h30 ; fermé lundi et mardi ({GM})", rating=R("4,7", 110)),
 "r901": dict(address="1664 Park Ave (entre 117th et 118th St), New York, NY 10035",
              hours=f"Tous les jours 9h-2h ({GM})", rating=R("4,6", 247)),
 "r902": dict(rating=R("4,6", 484)),
 "r903": dict(hours=f"Mer-jeu 12h-19h ; ven-sam 13h-21h ; dim 11h-18h ; fermé lundi et mardi ({GM})", rating=R("4,6", "1 005")),
 "r904": dict(rating=R("4,0", "1 173")),
 "r905": dict(hours=f"Tous les jours 9h30-21h30 ({GM})", rating=R("4,1", "1 732")),
 "r906": dict(hours=f"Lun-ven 10h-19h ; sam 10h-20h ; fermé le dimanche ({GM})", rating=R("4,4", 368),
              auditNote="Sur Google Maps, le comptoir du 254 E 125th St s'appelle désormais « La Pequeña Lechonera » (même adresse, ouvert)."),
 "r907": dict(hours=f"116th St : tous les jours 10h-4h ({GM}) ; E 110th St : jusqu'à 22h", rating=R("4,1", 621)),
 "r908": dict(hours=f"Tous les jours 12h-16h et 17h-22h ({GM})", rating=R("4,7", 455)),
 "r909": dict(rating=R("4,7", "5 978")),
 "r910": dict(hours=f"Mar-mer 18h-22h ; ven-sam 12h-16h et 18h-22h ; dim 12h-16h et 18h-21h ; fermé le lundi ({GM})", rating=R("4,5", 713)),
 "r911": dict(hours=f"Lun et mer-ven 17h-22h ; sam-dim 12h-22h ; fermé le mardi ({GM})", rating=R("4,4", 553)),
 "r912": dict(hours=f"Lun-mer et ven-sam 11h30-13h45 et 18h-22h ; dim 18h-22h ; réservation obligatoire ({GM})", rating=R("4,7", 672)),
 "r922": dict(hours=f"Vendredi, samedi et dimanche 15h30-17h30 ({GM})",
              address="555 Edgecombe Ave, appartement 3F, interphone 107 (160th St), New York, NY 10032"),
 "r886": dict(rating=R("4,6", 182)), "r887": dict(rating=R("4,3", 547)), "r888": dict(rating=R("4,8", 685)),
 "r889": dict(rating=R("4,6", 434)), "r890": dict(rating=R("4,6", 240)),
 "r891": dict(hours=f"Mar-mer et dim 17h-22h30 ; jeu-sam 17h-23h ; fermé le lundi ({GM})", rating=R("4,5", "3 422")),
 "r892": dict(rating=R("4,5", 868)), "r953": dict(rating=R("4,4", 391)),
 # --- fiches complétées le 13 déc. (PR 51) : liens et prix
 "r054": dict(hours=f"1730 2nd Ave : lun-sam 11h-19h, dim 12h-17h (site Housing Works, {D}) | 245 W 10th St : lun-sam 12h-19h, dim 12h-17h (horaires fêtes variables)"),
 "r335": dict(priceNote="Entrée 60 $ (site officiel, relevé le 19 déc. 2026) ; massages et gommages en plus. Mixte presque tout le temps, mais réservé aux hommes le jeudi 12h-17h et le dimanche 9h-14h"),
 "r339": dict(url="https://abracadabranyc.com"),
 "r507": dict(priceNote="En général 30 à 100 $ ; CheapTix : toutes les places à 25 $ aux deux premières représentations de chaque spectacle ; CheapTix Rush à 25 $ le jour même pour certains publics (moins de 25, 65+, artistes, habitants de l'East Village et du Lower East Side), au guichet"),
 "r510": dict(priceNote="En général 50 à 200 $ ; LincTix (18-35, inscription gratuite) : 35,50 $ en ligne, 32 $ au guichet"),
 "r744": dict(url="https://hamiltonmusical.com/new-york/"),
 "r747": dict(url="https://mjthemusical.com"),
 "r750": dict(url="https://broadway.harrypottertheplay.com"),
 "r753": dict(url="https://andjulietbroadway.com"),
 "r815": dict(priceNote="Ferry Seastreak 60 $ l'aller-retour (adulte, tarif 2026), 16 $ jusqu'à 12 ans ; vélo 5 $ ; départs de l'East 35th St ou du Battery Maritime Building (Slip 5) ; plages gratuites pour les piétons"),
 "r818": dict(url="https://www.southamptonvillage.gov"),
 "r820": dict(url="https://riparks.ri.gov",
              hours="Plages surveillées de fin mai à Labor Day ; le carrousel Flying Horse et les boutiques de Watch Hill ne tournent que l'été (carrousel « fermé temporairement » en hiver sur Google Maps)"),
 "r817": dict(hours="Ville ouverte toute l'année ; badges plage de fin mai à fin septembre ; phare ouvert tous les jours en saison, seulement le week-end 12h-15h en hiver (Google Maps, 19 déc. 2026)"),
 "r821": dict(hours="Plage ouverte toute l'année ; baignade surveillée et bus de Babylon seulement l'été ; phare de Fire Island ouvert tous les jours 10h-16h, y compris en hiver (Google Maps, 19 déc. 2026)"),
 "r946": dict(url="https://readingrhythms.co"),
}
NOTE = f"revérifié le {D} (Google Maps et sites officiels)"

x = json.loads(XP.read_text())
BASE = {p["id"]: p for p in json.loads((ROOT / "data" / "places.json").read_text())["places"]}
def base_verif(pid):
    v = BASE.get(pid, {}).get("verification") or ""
    v = v.split(f" ; {NOTE}")[0]
    return re.sub(r"\s*;\s*à vérifier dans Chrome\s*:[^|]*$", "", v).rstrip(" ;")
byid = {p["id"]: p for p in x["places"]}
n_av = 0
def clean(d):
    global n_av
    if d.pop("aVerifier", None) is not None: n_av += 1
    v = d.get("verification")
    if v and "à vérifier dans Chrome" in v:
        v = re.sub(r"\s*;\s*à vérifier dans Chrome\s*:[^|]*$", "", v).rstrip(" ;")
        d["verification"] = f"{v} ; {NOTE}"
for p in x["places"]: clean(p)
for pid, d in x["patches"].items():
    clean(d)
    if BASE.get(pid, {}).get("aVerifier"):
        d["aVerifier"] = []  # efface le champ hérité des fiches déjà construites
        n_av += 1
        if "verification" not in d: d["verification"] = base_verif(pid)
for pid, f in FIX.items():
    pt = x["patches"].get(pid)
    if pid in byid:
        tgt = byid[pid]
        if pt:
            for k in f: pt.pop(k, None)  # la correction doit gagner sur un ancien patch
    else:
        tgt = x["patches"].setdefault(pid, {})
        if "verification" not in tgt: tgt["verification"] = base_verif(pid)
    tgt.update(f)
    if NOTE not in (tgt.get("verification") or ""):
        tgt["verification"] = ((tgt.get("verification") or "") + f" ; {NOTE}").lstrip(" ;")
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n")
print(f"aVerifier levé sur {n_av} fiches, {len(FIX)} fiches corrigées")
