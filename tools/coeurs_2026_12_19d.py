#!/usr/bin/env python3
"""Harlemite Peruvian Cuisine (r994), restaurant péruvien de Lenox Ave décrit par Julie le 19 déc. 2026 (appel) :
brunch, tables dehors, patio. Marqueur « Perle cachée » = cœur proposé une fois (PRE_FAV, js/store.js).
Accès contrôlé le 19 déc. (même point que Sottocasa r979, 227 Lenox Ave) : métro 2/3 à 125th St ou 116th St
par Lenox Ave, aucun tronçon à moins de 25 m d'une zone. Drapeau Pérou ajouté. Relançable, avant build.py."""
import json, pathlib, sys
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
XP, DP = ROOT / "tools" / "extra_places.json", ROOT / "tools" / "descriptions.json"
D = "19 déc. 2026"
N = dict(id="r994", name="Harlemite Peruvian Cuisine (péruvien, jardin caché, Lenox Ave)", category="Restaurants & Cafés", zone="Harlem & Bronx",
 address="231 Malcolm X Blvd (Lenox Ave, entre 121st et 122nd St), New York, NY 10027",
 price="$$", priceFlags={"free": False, "min": 2, "max": 2},
 hours=f"Lun-mer 16h-22h ; jeu 16h-21h ; ven fermé ; sam 12h-22h ; dim 12h-21h (site officiel, relevé le {D})",
 booking="Réservation conseillée le week-end (site officiel).",
 about="Restaurant péruvien de quartier sur Lenox Ave : quelques tables sur le perron et un jardin caché à l'arrière, sous les guirlandes et le lierre.",
 gf="options", gfLabel="Options GF", gfNote="Ceviche, poulet rôti (pollo a la brasa) et poisson grillé souvent sans gluten par nature ; le lomo saltado contient de la sauce soja : le dire en commandant.",
 priceNote="Prix de quartier ; happy hour en semaine (site officiel)", tags=["Perle cachée", "Péruvien", "Brunch", "Jardin", "Harlem"],
 url="https://harlemiterestaurant.com", rating=f"9,5 sur Atly ; 5/5 sur Tripadvisor (relevé le {D})",
 verification=f"Vérifié le {D} : site officiel (adresse, horaires, jardin), Atly (patio et jardin), Tripadvisor (tables dehors) ; trajet à pied depuis le métro contrôlé contre les zones à éviter le soir",
 sources=["https://harlemiterestaurant.com/", "https://harlemiterestaurant.com/story", "https://www.atly.com/location/HarlemitePeruvianCuisine"],
 seasons=[], toConfirm=False, auditNote="Le jardin ouvre à la belle saison.",
 _enrich=["Péruvienne", "Restaurant", "PE", [40.80562, -73.94697]])
DESC = ("Un petit restaurant péruvien de Lenox Ave, à deux pas de 125th St : quelques tables sur le perron côté rue et, "
 "au fond, un jardin caché sous les guirlandes lumineuses et le lierre, ouvert à la belle saison. À la carte : ceviche, lomo saltado, "
 "jalea (assiette de fruits de mer frits), poisson entier frit à la sauce coco, pollo a la brasa, papa rellena, tallarín a la huancaína. "
 "Le samedi et le dimanche, ouverture dès midi pour un repas tardif du week-end. Happy hour en semaine.")
x = json.loads(XP.read_text(encoding="utf-8")); d = json.loads(DP.read_text(encoding="utf-8"))
ids = [p["id"] for p in x["places"]]
if N["id"] in ids: x["places"][ids.index(N["id"])] = N
else: x["places"].append(N)
d["places"][N["id"]] = DESC
XP.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
DP.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("r994 écrite")
