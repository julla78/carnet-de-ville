#!/usr/bin/env python3
"""
Contrôle de confidentialité, à lancer avant CHAQUE publication sur GitHub.

Usage :  python3 tools/privacy_check.py .     (analyse tout le dépôt)
Code de sortie 1 si quelque chose est trouvé : dans ce cas, ne rien publier.

Trois familles de règles :
  1. Mots interdits partout (code, données, outils, noms de fichiers) :
     prénom de la destinataire, toute phrase sur des « élèves »,
     nom de lieu familial, adresses e-mail personnelles.
  2. Tournures qui décrivent une personne précise (« chez elle », « sa classe »…).
  3. Garde-fous de publication : aucun fichier Excel/CSV, page marquée
     « noindex », robots.txt présent.

Les prénoms de la famille (Papa, Maman, Céline, Julie, Colette, « Mamie de T »)
sont autorisés : ce sont des signatures de citations, sans nom de famille.
"""
import re, sys, pathlib

# 1. Mots interdits (insensible à la casse, accents courants tolérés).
FORBIDDEN = [
    r"charlotte",
    r"[ée]l[èe]ves?\b",
    r"tr[ée]gastel",
    r"[\w.+-]+@(?:gmail|googlemail|hotmail|outlook|live|yahoo|icloud|orange|free|sfr|laposte|wanadoo)\.\w+",
]
FORBIDDEN_RX = re.compile("|".join(FORBIDDEN), re.I)

# 2. Tournures biographiques (à la 3e personne).
PATTERNS = [
    r"chez elle", r"\bpour elle\b", r"\belle (peut|réserve|a)\b", r"\bsa (rue|classe|station|famille)\b",
    r"\bses (affinités|amis|deux passions)\b", r"\bson parcours\b", r"professeure", r"\bprof d'école\b",
    r"\bvenir seule\b", r"pour une résidente", r"\b[2-9]\d ans\b", r"célibataire",
]
RX = re.compile("|".join(PATTERNS), re.I)

TEXT_EXT = {".html", ".js", ".css", ".json", ".md", ".webmanifest", ".py", ".txt", ".yml", ".yaml"}
SKIP_DIRS = {".git", "node_modules", "vendor"}
BANNED_EXT = {".xlsx", ".xls", ".xlsm", ".csv", ".numbers", ".ods"}
SELF = pathlib.Path(__file__).resolve()


def _ctx(text, m):
    return text[max(0, m.start() - 40):m.end() + 40].replace("\n", " ")


def scan(text):
    """Tournures biographiques + mots interdits (utilisé aussi par xlsx_to_json.py)."""
    hits = {m.group(0) + " … " + _ctx(text, m) for m in RX.finditer(text)}
    hits |= {"[interdit] " + m.group(0) + " … " + _ctx(text, m) for m in FORBIDDEN_RX.finditer(text)}
    return sorted(hits)


def main(root):
    found = []
    for f in sorted(root.rglob("*")):
        rel = f.relative_to(root)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        if FORBIDDEN_RX.search(str(rel)):
            found.append(f"{rel}: nom de fichier interdit")
        if not f.is_file():
            continue
        if f.suffix.lower() in BANNED_EXT:
            found.append(f"{rel}: fichier tableur, ne doit jamais être publié")
            continue
        if f.suffix.lower() not in TEXT_EXT or f.resolve() == SELF:
            continue
        if rel.as_posix() == "css/fonts.css":  # polices en base64 uniquement
            continue
        for p in scan(f.read_text(encoding="utf-8", errors="ignore")):
            found.append(f"{rel}: {p}")

    index = root / "index.html"
    if index.exists() and not re.search(r'<meta name="robots" content="[^"]*noindex', index.read_text(encoding="utf-8")):
        found.append('index.html : la balise <meta name="robots" content="noindex…"> a disparu')
    robots = root / "robots.txt"
    if not robots.exists() or "Disallow: /" not in robots.read_text(encoding="utf-8"):
        found.append("robots.txt absent ou sans « Disallow: / »")

    for line in found:
        print(line)
    print("OK : aucune mention personnelle détectée." if not found else f"{len(found)} alerte(s) : ne pas publier.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")))
