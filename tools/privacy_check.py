#!/usr/bin/env python3
"""
Contrôle de confidentialité, à lancer avant CHAQUE publication sur GitHub.

Usage :  python3 tools/privacy_check.py .                 (tout le dossier)
         python3 tools/privacy_check.py . --commits BASE  (en plus : messages et auteurs des commits BASE..HEAD)
Code de sortie 1 si quelque chose est trouvé, 2 si le contrôle est incomplet : ne rien publier.

Règles :
  1. Termes privés : lus dans un fichier HORS du dépôt (variable PRIVACY_TERMS, ou le dossier
     partagé du projet). Ils ne sont jamais écrits ici : ce fichier est public.
  2. Coordonnées et secrets : e-mails, téléphones français, clés d'accès.
  3. Tournures qui décrivent une personne précise.
  4. Images : aucune métadonnée (EXIF, position GPS, auteur, commentaire).
  5. Appels réseau, traceurs et adresses de script inattendus dans le code de l'appli.
  6. Fichiers interdits : tableurs, archives, documents, journal interne, captures à la racine.
  7. Page « noindex », robots.txt, politique de sécurité (CSP) présents.
"""
import os, pathlib, re, struct, subprocess, sys

TERMS_FILES = [os.environ.get("PRIVACY_TERMS", ""), "/mnt/project-files/notes/prive/termes-interdits.txt"]

GENERIC = [
    r"[\w.+-]+@(?:gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|orange|free|sfr|laposte|wanadoo|proton|protonmail)\.\w+",
    r"(?:\+33|\b0)[ .]?[67](?:[ .]?\d{2}){4}\b",
    r"\b(?:ghp|gho|ghs|github_pat|sk-ant|sk-proj|xox[bap]|AKIA|AIza)[-_A-Za-z0-9]{16,}",
    r"-----BEGIN [A-Z ]*PRIVATE KEY",
    r"/(?:home|Users)/(?!user\b)[a-z][\w.-]+/",
]
BIO = [
    r"chez elle\b", r"\bpour elle\b", r"\belle (?:habite|réserve|travaille|vit)\b", r"\bsa (?:classe|station|nationalité)\b",
    r"\bses (?:affinités|deux passions)\b", r"\bson parcours\b", r"\bson domicile\b", r"pour une résidente", r"\bla destinataire\b",
]
NETWORK = re.compile(r"google-analytics|googletagmanager|gtag\(|plausible|matomo|hotjar|sentry|facebook\.net|doubleclick\.net|navigator\.sendBeacon|new WebSocket|XMLHttpRequest|document\.cookie", re.I)

TEXT_EXT = {".html", ".js", ".css", ".json", ".md", ".webmanifest", ".py", ".txt", ".yml", ".yaml", ".svg", ""}
IMG_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".heic", ".tif", ".tiff"}
SKIP_DIRS = {".git", "node_modules", "vendor", "__pycache__"}
BANNED_EXT = {".xlsx", ".xls", ".xlsm", ".csv", ".numbers", ".ods", ".zip", ".pdf", ".doc", ".docx", ".heic", ".env", ".pem", ".key", ".db", ".sqlite"}
SELF = pathlib.Path(__file__).resolve()


def load_terms():
    for name in TERMS_FILES:
        if name and pathlib.Path(name).is_file():
            lines = pathlib.Path(name).read_text(encoding="utf-8").splitlines()
            terms = [l.strip() for l in lines if l.strip() and not l.startswith("#")]
            return [re.compile(t, re.I) for t in terms]
    return None


TERMS = load_terms()
RULES = [re.compile(p, re.I) for p in BIO] + [re.compile(p) for p in GENERIC]


def _ctx(text, m):
    return text[max(0, m.start() - 40):m.end() + 40].replace("\n", " ")


def scan(text):
    """Extraits à corriger (utilisé aussi par xlsx_to_json.py)."""
    return sorted({f"{m.group(0)} … {_ctx(text, m)}" for rx in RULES + (TERMS or []) for m in rx.finditer(text)})


def image_metadata(b):
    """Noms des blocs de métadonnées trouvés dans une image."""
    found = []
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        i = 8
        while i + 8 <= len(b):
            n, kind = struct.unpack(">I4s", b[i:i + 8])
            if kind in (b"eXIf", b"tEXt", b"iTXt", b"zTXt", b"tIME"): found.append(kind.decode())
            i += 12 + n
    elif b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        i = 12
        while i + 8 <= len(b):
            kind, n = b[i:i + 4], struct.unpack("<I", b[i + 4:i + 8])[0]
            if kind in (b"EXIF", b"XMP "): found.append(kind.decode().strip())
            i += 8 + n + (n & 1)
    elif b[:2] == b"\xff\xd8":
        i = 2
        while i + 4 <= len(b) and b[i] == 0xFF and b[i + 1] != 0xDA:
            n = struct.unpack(">H", b[i + 2:i + 4])[0]
            if b[i + 1] in (0xE1, 0xED, 0xFE): found.append({0xE1: "EXIF/XMP", 0xED: "IPTC", 0xFE: "commentaire"}[b[i + 1]])
            i += 2 + n
    return found


def main(root, base=None):
    found = []
    for f in sorted(root.rglob("*")):
        rel = f.relative_to(root)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        for x in scan(str(rel)):
            found.append(f"{rel} (nom de fichier) : {x}")
        if not f.is_file():
            continue
        ext = f.suffix.lower()
        if ext in BANNED_EXT:
            found.append(f"{rel} : type de fichier à ne jamais publier")
            continue
        if ext in IMG_EXT:
            if len(rel.parts) == 1:
                found.append(f"{rel} : image à la racine (capture de travail ?)")
            meta = image_metadata(f.read_bytes())
            if meta:
                found.append(f"{rel} : métadonnées à retirer ({', '.join(meta)})")
            continue
        if ext not in TEXT_EXT or f.resolve() == SELF or rel.as_posix() == "css/fonts.css":
            continue
        if f.name.startswith("journal"):
            found.append(f"{rel} : le journal reste dans le dossier privé du projet")
        text = f.read_text(encoding="utf-8", errors="ignore")
        if rel.as_posix() in {"data/quotes.json", "data/quotes.js"}:  # les signatures des citations sont voulues
            text = re.sub(r'"author": "[^"]*"', '"author": ""', text)
        found += [f"{rel} : {x}" for x in scan(text)]
        if ext in {".js", ".html"} and rel.parts[0] != "tools":
            found += [f"{rel} : appel réseau ou traceur : {_ctx(text, m)}" for m in NETWORK.finditer(text)]

    index = root / "index.html"
    if index.exists():
        html = index.read_text(encoding="utf-8")
        if not re.search(r'<meta name="robots" content="[^"]*noindex', html): found.append("index.html : balise robots « noindex » absente")
        csp = re.search(r'Content-Security-Policy" content="([^"]+)"', html)
        if not csp or "connect-src 'self';" not in csp.group(1) or "script-src 'self';" not in csp.group(1):
            found.append("index.html : politique de sécurité (CSP) absente ou élargie")
    robots = root / "robots.txt"
    if not robots.exists() or "Disallow: /" not in robots.read_text(encoding="utf-8"):
        found.append("robots.txt absent ou sans « Disallow: / »")

    if base:
        log = subprocess.run(["git", "-C", str(root), "log", "--format=%an%n%B", f"{base}..HEAD"], capture_output=True, text=True, check=True).stdout
        found += [f"commit : {x}" for x in scan(log)]

    for line in found:
        print(line)
    if found:
        print(f"{len(found)} alerte(s) : ne pas publier.")
        return 1
    if TERMS is None:
        print("INCOMPLET : liste privée des termes introuvable (PRIVACY_TERMS) : ne pas publier.")
        return 2
    print(f"OK : aucune donnée personnelle détectée ({len(TERMS)} termes privés, {len(RULES)} règles générales).")
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    base = args[args.index("--commits") + 1] if "--commits" in args else None
    sys.exit(main(pathlib.Path(args[0] if args and not args[0].startswith("--") else "."), base))
