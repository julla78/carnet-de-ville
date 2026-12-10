#!/usr/bin/env python3
"""
Cartes de la rubrique « Anglais » : tools/english.txt -> data/english.json.
Vérifie le format de chaque carte (2 phrases, expression surlignée, explication,
trous cohérents pour les collocations à compléter). Lancé par build.py.
"""
import json, pathlib, re, unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
TYPES = {"pv", "idiom", "proverb", "col"}
LEVELS = {"B2", "C1", "C2"}
THEMES = {"metro", "work", "social", "out", "home", "money", "mood"}
GAP = re.compile(r"\{\{([^|}]+)\|([^}]+)\}\}")


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"^to ", "", s)
    return "en-" + re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48]


def check_cue(full, cue, where):
    fw, cw = full.split(), cue.split()
    assert len(fw) == len(cw), f"{where} : trou {full!r} / {cue!r}"
    for f, c in zip(fw, cw):
        if "_" not in c:
            assert f == c, f"{where} : {f!r} ≠ {c!r}"
            continue
        for fp, cp in zip(f.split("-"), c.split("-")):
            if "_" not in cp:
                assert fp == cp, f"{where} : {fp!r} ≠ {cp!r}"
                continue
            assert cp[0] == fp[0] and set(cp[1:]) == {"_"} and len(cp) == len(fp), f"{where} : indice {cp!r} pour {fp!r}"


def parse(text):
    cards, cur = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("@ "):
            parts = [p.strip() for p in line[2:].split("|")]
            assert len(parts) == 4, line
            expr, typ, level, theme = parts
            cur = {"expr": expr, "type": typ, "level": level, "theme": theme, "front": []}
            cards.append(cur)
            continue
        key, _, val = line.partition(": ")
        val = val.strip()
        if key == "F": cur["front"].append(val)
        elif key == "A": cur["answer"] = val
        elif key == "B": cur["back"] = val
        elif key == "O": cur["origin"] = val
        elif key == "N": cur["note"] = val
        else: raise ValueError(f"ligne inconnue : {raw}")
    return cards


def main():
    cards = parse((ROOT / "tools" / "english.txt").read_text(encoding="utf-8"))
    seen = set()
    for c in cards:
        w = c["expr"]
        assert c["type"] in TYPES and c["level"] in LEVELS and c["theme"] in THEMES, w
        assert len(c["front"]) == 2 and c.get("back"), f"{w} : 2 phrases et une explication"
        for s in c["front"]:
            assert re.search(r"\*\*.+?\*\*", s), f"{w} : rien de surligné dans {s!r}"
        if c["type"] == "col":
            assert c.get("answer") and "_" in w, f"{w} : réponse ou indice manquant"
            for s in c["front"]:
                gaps = GAP.findall(s)
                assert gaps, f"{w} : pas de trou dans {s!r}"
                for full, cue in gaps: check_cue(full, cue, w)
        else:
            assert "{{" not in "".join(c["front"]), w
        c["id"] = slug(c.get("answer") or w)
        assert c["id"] not in seen, f"doublon : {c['id']}"
        seen.add(c["id"])
    out = [{k: c[k] for k in ("id", "expr", "type", "level", "theme", "front", "answer", "back", "origin", "note") if c.get(k)} for c in cards]
    (ROOT / "data" / "english.json").write_text(json.dumps({"english": out}, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(f"data/english.json : {len(out)} cartes", dict(Counter(c["type"] for c in out)), dict(Counter(c["level"] for c in out)))


if __name__ == "__main__":
    main()
