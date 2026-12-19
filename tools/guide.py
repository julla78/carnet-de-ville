#!/usr/bin/env python3
"""
Guide pratique pour les amis de passage, en français : guide.html (version anglaise retirée le 19 déc. 2026).

Une page web autonome, à envoyer en lien : rien à installer. Pour chaque jour,
les étapes dans l'ordre avec une heure conseillée, et pour chaque lieu :
type, adresse, horaires, prix, réservation, affluence, bouton d'itinéraire et
site officiel. En tête : tout ce qu'il faut réserver avant de partir.

Sources : tools/guide.json (étapes, traductions, corrections pour visiteurs)
et data/places.json, data/walks.json (fiches du guide, déjà vérifiées).
Lancé par tools/build.py ; peut aussi se lancer seul : python3 tools/guide.py
"""
import html, json, pathlib, sys, urllib.parse
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import practical

ROOT = pathlib.Path(__file__).resolve().parent.parent
e = lambda s: html.escape(s or "", quote=True)

UI = {
    "title": ("Programme clé en main : New York en 3, 5, 7 ou 10 jours", ""),
    "sub": ("Le guide pratique pour les amis de passage", "A practical guide for friends visiting"),
    "how": ("Un jour par section, les étapes dans l'ordre. Chaque lieu a son adresse, ses horaires, ses prix, ce qu'il faut réserver et les heures à éviter. Le bouton « Itinéraire » ouvre Google Maps depuis l'endroit où vous êtes.",
            "One section per day, stops in order. Each place has its address, opening hours, prices, what to book and the times to avoid. The “Directions” button opens Google Maps from wherever you are."),
    "before": ("Avant de partir", "Before you go"),
    "book": ("À réserver", "To book"),
    "tips": ("Bon à savoir", "Good to know"),
    "day": ("Jour", "Day"),
    "when": ("Quel jour ?", "Which day?"),
    "hours": ("Horaires", "Hours"), "price": ("Prix", "Price"), "booking": ("Réserver", "Booking"), "crowd": ("Affluence", "Crowds"),
    "dir": ("Itinéraire", "Directions"), "site": ("Site officiel", "Official site"),
    "walkdir": ("Le parcours à pied", "Walking route"),
    "daymap": ("Tout le jour dans Google Maps", "Whole day in Google Maps"),
    "option": ("Au choix", "Optional"),
    "walk": ("Balade à pied", "Walk"), "start": ("Départ", "Start"),
    "next": ("Jour suivant", "Next day"), "top": ("Haut de page", "Back to top"),
    "nothing": ("Rien à réserver ce jour-là.", "Nothing to book for this day."),
    "start_st": ("Départ", "Start"), "end_st": ("Arrivée", "Finish"), "onfoot": ("À pied", "On foot"),
    "story": ("Un peu d'histoire", "A little history"), "fact": ("Le saviez-vous ?", "Did you know?"),
    "planb": ("S'il pleut", "If it rains"), "pauses": ("Pauses en chemin", "Breaks along the way"),
    "v_in": ("Vaut l'entrée", "Worth going in"), "v_out": ("De l'extérieur suffit", "Outside is enough"),
    "brown": ("Les plus belles brownstones", "The finest brownstones"),
    "checked": ("Infos vérifiées en décembre 2026 : les horaires changent, un coup d'œil au site officiel la veille ne fait pas de mal.",
                "Information checked in December 2026: hours change, so a quick look at the official site the day before is a good idea."),
}
TIPS = [
    ("Métro et bus : on paie en approchant sa carte bancaire sans contact ou son téléphone du lecteur (système OMNY). Pas besoin d'acheter de ticket.",
     "Subway and buses: pay by tapping your contactless bank card or phone on the reader (OMNY). No need to buy a ticket."),
    ("Les prix affichés sont hors taxes : environ 9 % s'ajoutent à la caisse. Au restaurant et au bar, le pourboire de 18 à 20 % est attendu.",
     "Prices are shown before tax: about 9% is added at the till. In restaurants and bars, an 18-20% tip is expected."),
    ("Prévoir un peu de liquide pour Chinatown et quelques adresses anciennes.",
     "Carry some cash for Chinatown and a few old-school places."),
    ("Les grands observatoires se ressemblent : un ou deux suffisent pour tout le séjour.",
     "The big observation decks are similar: one or two are enough for the whole trip."),
    ("Le soir, dans le nord de Manhattan (Harlem, Hamilton Heights), rentrer en taxi.",
     "In the evening, in northern Manhattan (Harlem, Hamilton Heights), take a taxi back."),
    ("Sur les cartes, les hachures rouges avec un triangle « ! » signalent les zones à éviter le soir et la nuit (fusillades relevées par la police de New York). De jour, on y passe normalement. Touchez la zone pour savoir pourquoi. Les zones jaunes sont seulement très fréquentées, sans danger.",
     "On the maps, red hatching with a \u201c!\u201d triangle marks areas to avoid in the evening and at night (shootings recorded by the NYPD). In daytime they are fine to walk through. Tap an area to see why. Yellow areas are just very busy, not dangerous."),
]


def both(fr, en=None, tag="span"):
    """Texte français seul (le guide n'a plus de version anglaise) ; « en » est ignoré."""
    return fr if tag == "span" else f'<{tag}>{fr}</{tag}>'


def ui(key, tag="span"):
    fr, en = UI[key]
    return both(e(fr), e(en), tag)


def fmt_time(t, lang):
    if not t:
        return ""
    h, m = map(int, t.split(":"))
    if lang == "fr":
        return f"{h}h{m:02d}" if m else f"{h}h"
    ap = "am" if h < 12 else "pm"
    h12 = h % 12 or 12
    return f"{h12}:{m:02d} {ap}" if m else f"{h12} {ap}"


def maps_search(q):
    return "https://www.google.com/maps/search/?api=1&query=" + urllib.parse.quote(q)


def maps_dir(dest):
    return "https://www.google.com/maps/dir/?api=1&destination=" + urllib.parse.quote(dest)


def maps_route(points):
    """Itinéraire à pied entre plusieurs points (lat,lng), au plus 10."""
    pts = [f"{a:.5f},{b:.5f}" for a, b in points][:10]
    q = {"api": "1", "origin": pts[0], "destination": pts[-1], "travelmode": "walking"}
    if len(pts) > 2:
        q["waypoints"] = "|".join(pts[1:-1])
    return "https://www.google.com/maps/dir/?" + urllib.parse.urlencode(q, safe="|,")


def envies_section(g, P, W, addr, pin):
    """Programme personnalisé : catalogue de ce que les visiteurs peuvent cocher (le programme est composé par js/guide.js)."""
    import datetime
    v = json.loads((ROOT / "tools" / "visite.json").read_text(encoding="utf-8"))
    E = {x["id"]: x for x in json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))["events"]}
    today = datetime.date.today().isoformat()
    def pl(pid, kind):
        p = P[pid]; pt = pin(pid)
        if not pt:
            return None
        return {"id": pid, "k": kind, "name": p["name"], "type": p.get("placeType") or p["category"], "addr": addr(pid),
                "lat": pt[0], "lng": pt[1], "hours": p.get("hours") or "", "booking": p.get("booking") or "",
                "price": p.get("priceNote") or p.get("price") or "", "access": p.get("access") or "", "crowd": p.get("crowd") or "", "url": p.get("url") or ""}
    mon = [pl(p["id"], "m") for p in P.values() if p["category"] == "Monuments & Visites"
           or ("Incontournable" in (p.get("tags") or []) and p["category"] in ("Musées & Art", "Balades & Plages"))]
    mon = sorted([x for x in mon if x], key=lambda x: x["name"])
    quart = []
    for q in v["quartiers"]:
        pt = None
        if q.get("walks"):
            st = W[q["walks"][0]]["stops"][0]; pt = (st["lat"], st["lng"])
        elif q.get("places") and pin(q["places"][0]):
            pt = pin(q["places"][0])
        if pt:
            quart.append({"id": q["id"], "k": "q", "name": q["name"], "type": "Quartier · " + q["borough"], "why": q["why"],
                          "lat": pt[0], "lng": pt[1], "walk": (q.get("walks") or [None])[0]})
    walks = []
    for w in W.values():
        if w.get("audience") != "decouverte":
            continue
        walks.append({"id": w["id"], "k": "w", "name": w["title"], "type": f"Balade · {w['duration'] // 60} h" if w["duration"] >= 60 else f"Balade · {w['duration']} min",
                      "start": w["start"], "lat": w["stops"][0]["lat"], "lng": w["stops"][0]["lng"],
                      "route": maps_route([(x["lat"], x["lng"]) for x in w["stops"]]), "day": (w.get("safety") or {}).get("level") == "jour"})
    for q in quart:
        if q["walk"] and q["walk"] in W:
            w = W[q["walk"]]; q["route"] = maps_route([(x["lat"], x["lng"]) for x in w["stops"]]); q["start"] = w["start"]
    evids = set()
    for se in v["saisons"]:
        for it in se["items"]:
            evids |= set(it.get("events", []))
    for d in v["programme"]:
        evids |= set(d.get("events", []))
    evs = []
    for i in sorted(evids):
        x = E.get(i)
        if not x:
            continue
        dates = [d["label"] for d in x.get("dates", []) if d.get("end", d["start"]) >= today]
        evs.append({"id": i, "k": "e", "name": x["name"], "type": "Événement · " + x.get("kind", ""), "where": x.get("where", ""),
                    "when": ", ".join(dates) or x.get("pattern", ""), "price": x.get("price", ""), "addr": x.get("address", "")})
    cafes, seen = [], set()
    for d in g["days"]:
        for c in d.get("pauses", []):
            if c.get("p"):
                pt = pin(c["p"]); nm = P[c["p"]]["name"]; a = addr(c["p"])
            else:
                pt = (c["lat"], c["lng"]); nm = c["name"]; a = c["addr"]
            if pt and nm not in seen:
                seen.add(nm); cafes.append({"name": nm, "addr": a, "lat": pt[0], "lng": pt[1], "note": c["fr"]})
    for w in W.values():
        for c in w.get("pauses") or []:
            if c.get("moment") in ("matin", "gouter") and c.get("lat") and c["name"] not in seen:
                seen.add(c["name"]); cafes.append({"name": c["name"], "addr": c.get("address", ""), "lat": c["lat"], "lng": c["lng"], "note": c.get("note") or c.get("rating") or ""})
    data = {"groups": [["Monuments & visites", mon], ["Quartiers", quart], ["Balades « Première fois à NY »", walks], ["Événements de l'année", evs]], "cafes": cafes}
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return f'''<section id="envies" data-f-only="envies" hidden>
  <h2>Programme personnalisé : ma liste d'envies</h2>
  <p>Cochez ce qui vous fait envie, choisissez le nombre de jours, puis « Créer mon programme ». Les lieux sont regroupés par quartier, dans un ordre de trajet logique, avec une pause café par jour et ce qu'il faut réserver. Vos choix restent sur ce téléphone ; « Partager » envoie un lien qui les contient.</p>
  <div id="envies-pick"></div>
  <div class="envies-bar">
    <label>Nombre de jours <input id="envies-n" type="number" min="1" max="14" value="3" inputmode="numeric"></label>
    <span id="envies-count" class="hint" aria-live="polite"></span>
  </div>
  <div class="btns"><button type="button" class="btn" id="envies-go">Créer mon programme</button><button type="button" class="btn btn--light" id="envies-share">Partager mon programme</button><button type="button" class="btn btn--light" id="envies-clear">Tout décocher</button></div>
  <div id="envies-out"></div>
  <script type="application/json" id="envies-data">{blob}</script>
</section>'''


def main():
    g = json.loads((ROOT / "tools" / "guide.json").read_text(encoding="utf-8"))
    P = {p["id"]: p for p in json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8"))["places"]}
    W = {w["id"]: w for w in json.loads((ROOT / "data" / "walks.json").read_text(encoding="utf-8"))["walks"]}
    G = g["places"]

    def field(pid, lang, key):
        p, o = P[pid], G.get(pid, {})
        if lang == "en":
            # Horaires relevés sur Google Maps (audit) : traduction calculée, toujours à jour.
            if key == "hours" and p.get("openHours") and "(Google Maps, 10 déc. 2026)" in (p.get("hours") or "") and "hours" not in o.get("fr", {}):
                return practical.fmt_week_en(p["openHours"])
            return o.get("en", {}).get(key, "")
        fr = o.get("fr", {})
        if key in fr:
            return fr[key]
        if key == "type":
            return p.get("placeType") or p.get("category") or ""
        if key == "price":
            note = p.get("priceNote") or ""
            base = p.get("price") or ""
            return note if note else base
        val = p.get(key) or ""
        return "" if val == "None" else val

    def addr(pid):
        return G.get(pid, {}).get("addr") or P[pid]["address"]

    def pin(pid):
        pins = P[pid].get("pins") or []
        return (pins[0]["lat"], pins[0]["lng"]) if pins else None

    def place_card(n, s):
        pid = s["p"]
        p = P[pid]
        rows = ""
        for key in ("hours", "price", "booking", "crowd"):
            fr, en = field(pid, "fr", key), field(pid, "en", key)
            if fr or en:
                rows += f'<li><b>{ui(key)}</b> {both(e(fr), e(en or fr))}</li>'
        about = both(e(field(pid, "fr", "about")), e(field(pid, "en", "about")))
        note = both(e(s["n"]["fr"]), e(s["n"].get("en", "")), "p") if s.get("n", {}).get("fr") else ""
        btns = f'<a class="btn" href="{e(maps_dir(addr(pid)))}" target="_blank" rel="noopener noreferrer">{ui("dir")}</a>'
        if p.get("url"):
            btns += f'<a class="btn btn--light" href="{e(p["url"])}" target="_blank" rel="noopener noreferrer">{ui("site")}</a>'
        return f'''<li class="stop{' stop--opt' if s.get('o') else ''}">
  <div class="stop__head">{f'<span class="stop__n">{n}</span>' if n else ''}{time_html(s)}{'<span class="stop__opt">' + ui('option') + '</span>' if s.get('o') else ''}<span class="stop__type">{both(e(field(pid, 'fr', 'type')), e(field(pid, 'en', 'type')))}</span>{verdict(s)}</div>
  <h3>{both(e(field(pid, 'fr', 'name') or p['name']), e(field(pid, 'en', 'name')))}</h3>
  <p class="stop__addr"><a href="{e(maps_search(addr(pid)))}" target="_blank" rel="noopener noreferrer">{e(addr(pid))}</a></p>
  <div class="stop__note">{note}<p class="stop__about">{about}</p></div>
  <ul class="facts">{rows}</ul>
  <div class="btns">{btns}</div>
</li>'''

    def verdict(s):
        v = s.get("v")
        return f'<span class="verdict verdict--{v}">{ui("v_" + v)}</span>' if v in ("in", "out") else ""

    def pause_item(x):
        if x.get("p"):
            q = P[x["p"]]
            name_fr, name_en, a = q["name"], x.get("en") or q["name"], addr(x["p"])
            pt = pin(x["p"])
        else:
            name_fr = name_en = x["name"]; a = x["addr"]; pt = (x["lat"], x["lng"])
        li = (f'<li><b>{both(e(name_fr), e(name_en))}</b> · <a href="{e(maps_dir(a))}" target="_blank" rel="noopener noreferrer">{e(a.split(", New York")[0].split(", Brooklyn")[0])}</a>'
              f'<br>{both(e(x["fr"]), e(x.get("en_n", "")))}</li>')
        return li, pt

    def km_on_foot(d):
        """Distance à pied approximative : étapes successives à moins de 1,6 km (au-delà : métro), plus les balades."""
        import math
        tot, prev = 0.0, None
        for s in d["steps"]:
            if s.get("o") or "h" in s:
                continue
            if "w" in s:
                w = W[s["w"]]
                tot += (w.get("walkMinutes") or w["duration"] * 0.6) * 80
                last = w["stops"][-1]; first = w["stops"][0]
                pt0, pt1 = (first["lat"], first["lng"]), (last["lat"], last["lng"])
            elif "p" in s and pin(s["p"]):
                pt0 = pt1 = pin(s["p"])
            else:
                continue
            if prev:
                dd = math.hypot((pt0[0] - prev[0]) * 111320, (pt0[1] - prev[1]) * 84300) * 1.25
                if dd < 2000:
                    tot += dd
            prev = pt1
        return round(tot / 500) / 2  # au demi-kilomètre près

    def time_html(s):
        if not s.get("t"):
            return ""
        return f'<span class="stop__time">{both(fmt_time(s["t"], "fr"), fmt_time(s["t"], "en"))}</span>'

    def walk_card(n, s):
        w = W[s["w"]]
        pts = [(x["lat"], x["lng"]) for x in w["stops"]]
        stops = " · ".join(e(x["name"]) for x in w["stops"])
        dur = w["duration"]
        dfr = f"{dur // 60} h" if dur >= 60 else f"{dur} min"
        den = f"{dur // 60} h" if dur >= 60 else f"{dur} min"
        note = both(e(s["n"]["fr"]), e(s["n"].get("en", "")), "p") if s.get("n") else ""
        return f'''<li class="stop stop--walk{' stop--opt' if s.get('o') else ''}">
  <div class="stop__head">{f'<span class="stop__n">{n}</span>' if n else ''}{time_html(s)}{'<span class="stop__opt">' + ui('option') + '</span>' if s.get('o') else ''}<span class="stop__type">{ui('walk')} · {both(dfr, den)}</span>{verdict(s)}</div>
  <h3>{both(e(w['title']), e(g.get('walks_en', {}).get(w['id'], w['title'])))}</h3>
  <div class="stop__note">{note}</div>
  <ul class="facts"><li><b>{ui('start')}</b> {e(w['start'])}</li><li>{stops}</li></ul>
  <div class="btns"><a class="btn" href="{e(maps_route(pts))}" target="_blank" rel="noopener noreferrer">{ui('walkdir')}</a></div>
</li>'''

    def text_card(n, s):
        return f'''<li class="stop stop--text"><div class="stop__head">{time_html(s)}</div>{both(e(s['n']['fr']), e(s['n'].get('en', '')), 'p')}</li>'''

    def render(key, dlist):
        days_html, nav, all_reserve = [], [], []
        for num, d in enumerate(dlist, 1):
            aid = f"j{num}" if key == "10" else f"j{key}-{num}"
            nav.append(f'<a href="#{aid}">{num}</a>')
            items, pins, route, n = [], [], [], 0
            for s in d["steps"]:
                if "h" in s:
                    items.append(f'<li class="sub">{both(e(s["h"]["fr"]), e(s["h"].get("en", "")), "h3")}</li>')
                    continue
                if "p" in s:
                    if not s.get("o"):
                        n += 1
                    items.append(place_card(n if not s.get("o") else 0, s))
                    pt = pin(s["p"])
                elif "w" in s:
                    if not s.get("o"):
                        n += 1
                    items.append(walk_card(n if not s.get("o") else 0, s))
                    w = W[s["w"]]["stops"][0]
                    pt = (w["lat"], w["lng"])
                else:
                    items.append(text_card(0, s))
                    pt = None
                if pt:
                    pins.append({"lat": pt[0], "lng": pt[1], "n": n if not s.get("o") else 0})
                    if not s.get("o"):
                        route.append(pt)
            res = ""
            for r in d["reserve"]:
                all_reserve.append((num, aid, r))
                res += f'<li>{both(e(r["fr"]), e(r.get("en", "")))}</li>'
            res_html = (f'<div class="reserve"><b>{ui("book")}</b><ul>{res}</ul></div>' if res
                        else f'<p class="reserve reserve--none">{ui("nothing")}</p>')
            has_headers = any("h" in s for s in d["steps"])
            daylink = "" if has_headers or len(route) < 2 else \
                f'<a class="btn btn--light" href="{e(maps_route(route))}" target="_blank" rel="noopener noreferrer">{ui("daymap")}</a>'
            info = ""
            if d.get("start"):
                km = km_on_foot(d)
                mi = round(km / 1.609 * 2) / 2
                kmtxt = both(f"environ {str(km).replace('.0', '').replace('.', ',')} km", f"about {str(mi).replace('.0', '')} miles") if km else ""
                info = (f'<ul class="dayinfo"><li><b>{ui("start_st")}</b> {both(e(d["start"]["fr"]), e(d["start"].get("en", "")))}</li>'
                        f'<li><b>{ui("end_st")}</b> {both(e(d["end"]["fr"]), e(d["end"].get("en", "")))}</li>'
                        + (f'<li><b>{ui("onfoot")}</b> {kmtxt}</li>' if kmtxt and not d.get("choice") else "") + '</ul>')
            story = (f'<details class="story" open><summary>{ui("story")}</summary>{both(e(d["story"]["fr"]), e(d["story"].get("en", "")), "p")}'
                     f'<p class="fact"><b>{ui("fact")}</b> {both(e(d["fact"]["fr"]), e(d["fact"].get("en", "")))}</p></details>') if d.get("story") else ""
            pz = [pause_item(x) for x in d.get("pauses", [])]
            for _, pt in pz:
                if pt:
                    pins.append({"lat": pt[0], "lng": pt[1], "n": 0, "k": "c"})
            pauses = f'<div class="pauses"><b>☕ {ui("pauses")}</b><ul>{"".join(li for li, _ in pz)}</ul></div>' if pz else ""
            planb = f'<p class="planb"><b>☂ {ui("planb")}</b> {both(e(d["planb"]["fr"]), e(d["planb"].get("en", "")))}</p>' if d.get("planb") else ""
            nid = f"j{num + 1}" if key == "10" else f"j{key}-{num + 1}"
            nxt = f'<a href="#{nid}">{ui("next")} ›</a>' if num < len(dlist) else f'<a href="#top">{ui("top")} ↑</a>'
            days_html.append(f'''<section class="day" id="{aid}">
      <h2><span class="day__k">{ui('day')} {num}</span>{both(e(d['title']['fr']), e(d['title'].get('en', '')))}</h2>
      <p class="day__when"><b>{ui('when')}</b> {both(e(d['when']['fr']), e(d['when'].get('en', '')))}</p>
      {info}
      {story}
      {res_html}
      <div class="daymap" data-pins='{e(json.dumps(pins))}'></div>
      <div class="btns">{daylink}</div>
      <ol class="stops">{''.join(items)}</ol>
      {pauses}
      {planb}
      <p class="day__next">{nxt}</p>
    </section>''')
        book = "".join(f'<li><a href="#{aid}">{ui("day")} {num}</a> · {both(e(r["fr"]))}</li>' for num, aid, r in all_reserve)
        return "".join(days_html), nav, book

    for d in g["days"]:
        d.setdefault("choice", d["day"] == 10)
    forms = []
    for key, f in g["formulas"].items():
        dl = [g["days"][x - 1] if isinstance(x, int) else x for x in f["days"]]
        html_days, nav, book = render(key, dl)
        forms.append((key, f, html_days, nav, book))

    tips = "".join(f'<li>{both(e(fr), e(en))}</li>' for fr, en in TIPS)
    picker = "".join(f'<a class="fpick" href="?jours={k}" data-f="{k}" aria-pressed="{"true" if k == "10" else "false"}">{e(f["label"])}</a>' for k, f, *_ in forms)
    picker += '<a class="fpick" href="?jours=envies" data-f="envies" aria-pressed="false">Programme personnalisé : ma liste d\'envies</a>'
    navs = "".join(f'<nav class="daynav" data-f="{k}" aria-label="Jours"{"" if k == "10" else " hidden"}><a href="#avant">✓</a>{"".join(nav)}<a href="#brownstones" aria-label="Brownstones">🏠</a></nav>' for k, f, h, nav, b in forms)
    books = "".join(f'<ul class="checklist" data-f="{k}"{"" if k == "10" else " hidden"}>{b}</ul>' for k, f, h, nav, b in forms)
    ledes = "".join(f'<p class="flede" data-f="{k}"{"" if k == "10" else " hidden"}>{e(f["lede"])}</p>' for k, f, *_ in forms)
    bodies = "".join(f'<div class="formula" data-f="{k}"{"" if k == "10" else " hidden"}>{h}</div>' for k, f, h, nav, b in forms)
    bs = g.get("brownstones")
    brown = ""
    if bs:
        for grp in bs["groups"]:
            lis = "".join(
                f'<li><a href="{e(maps_route([(x["lat"], x["lng"]) for x in W[w]["stops"]]))}" target="_blank" rel="noopener noreferrer">'
                f'{both(e(W[w]["title"]), e(g.get("walks_en", {}).get(w, W[w]["title"])))}</a> · {e(W[w]["start"])}</li>' for w in grp["walks"])
            brown += f'<h4>{both(e(grp["t"]["fr"]), e(grp["t"].get("en", "")))}</h4><ul>{lis}</ul>'
        brown = f'<section class="before" id="brownstones"><h2>{ui("brown")}</h2>{both(e(bs["lede"]["fr"]), e(bs["lede"].get("en", "")), "p")}{brown}</section>'


    envies = envies_section(g, P, W, addr, pin)
    page = f'''<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://server.arcgisonline.com https://*.tile.openstreetmap.fr; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="theme-color" content="#0B5C8C">
  <title>Programme clé en main : New York en 3, 5, 7 ou 10 jours</title>
  <!-- Fichier généré par tools/guide.py à partir de tools/guide.json : ne pas modifier à la main. -->
  <link rel="icon" href="icons/icon-192.png">
  <link rel="stylesheet" href="css/fonts.css">
  <link rel="stylesheet" href="css/leaflet.css">
  <link rel="stylesheet" href="css/guide.css">
</head>
<body id="top">
  <header class="hero">
    {both(e(UI['title'][0]), e(UI['title'][1]), 'h1')}
    {both(e(UI['sub'][0]), e(UI['sub'][1]), 'p')}
  </header>
  {navs}
  <main>
    <div class="fpicker" role="group" aria-label="Durée du séjour">{picker}</div>
    {ledes}
    <p class="how" data-f-not="envies">{ui('how')}</p>
    {envies}
    <section class="before" id="avant" data-f-not="envies">
      <h2>{ui('before')}</h2>
      <h3>{ui('book')}</h3>
      {books}
      <h3>{ui('tips')}</h3>
      <ul>{tips}</ul>
      <p class="hint">{ui('checked')}</p>
    </section>
    {bodies}
    {brown}
  </main>
  <script type="module" src="js/guide.js"></script>
</body>
</html>
'''
    (ROOT / "guide.html").write_text(page, encoding="utf-8")
    print(f"guide.html écrit : {len(g['days'])} jours, {sum(len(d['steps']) for d in g['days'])} étapes")


if __name__ == "__main__":
    main()
