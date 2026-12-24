"""Calcul des normales climatiques 1991-2020 de chaque destination (ERA5, Open-Meteo sur AWS Open Data, CC BY 4.0).

Étape 1 (longue, environ 1 h avec 20 processus) : lecture des fichiers annuels ERA5 point par point,
agrégats journaliers au jour local -> cache npz. Le script d'extraction est /home/user/era5/extract.py
au moment du calcul ; il est recopié ici pour mémoire (fonction job).
Étape 2 (ce fichier, `python3 era5_extract.py <dossier cache> <sst.json>`) : moyennes mensuelles -> climat.json.

Par mois, liste [tx, tn, rd, rr, rh, td, ws, sun, sn, sst] :
tx/tn moyenne des maximales / minimales (°C) ; rd jours de pluie (≥ 1 mm) ; rr cumul (mm) ;
rh humidité relative moyenne (%) ; td point de rosée moyen (°C) ; ws vent moyen de 9 h à 18 h (km/h) ;
sun ensoleillement (h/jour, définition OMM : rayonnement direct > 120 W/m²) ; sn jours de neige (≥ 1 mm d'eau) ;
sst température de la mer (°C, moyennes 2025-2026, ou null)."""
import sys, json, glob, os, numpy as np, datetime as dt, pathlib
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import destinations_a as a, destinations_b as b, destinations_c as c, destinations_d as dd

def main(cache, sstfile):
    sst = json.load(open(sstfile))
    out = {}; missing = []
    for d in a.D + b.D + c.D + dd.D:
        acc = {m: {k: [] for k in ("tx", "tn", "pr", "rh", "td", "ws", "sun", "sn")} for m in range(12)}
        n = 0
        for y in range(1991, 2021):
            f = os.path.join(cache, f"{d[0]}_{y}.npz")
            if not os.path.exists(f): continue
            z = np.load(f); n += 1
            days = len(z["tx"])
            months = np.array([(dt.date(y, 1, 1) + dt.timedelta(i)).month - 1 for i in range(days)])
            for m in range(12):
                sel = months == m
                for k in acc[m]: acc[m][k].append(z[k][sel])
        if n < 25: missing.append((d[0], n)); continue
        rows = []
        for m in range(12):
            cat = {k: np.concatenate(v) for k, v in acc[m].items()}
            ny = len(acc[m]["tx"])
            rd = float((cat["pr"] >= 1.0).sum()) / ny
            rr = float(np.nansum(cat["pr"])) / ny
            sn = float((cat["sn"] >= 1.0).sum()) / ny
            s = sst.get(d[0], [None] * 12)[m]
            rows.append([round(float(np.nanmean(cat["tx"])), 1), round(float(np.nanmean(cat["tn"])), 1), round(rd, 1), round(rr),
                         round(float(np.nanmean(cat["rh"]))), round(float(np.nanmean(cat["td"])), 1), round(float(np.nanmean(cat["ws"]))),
                         round(float(np.nanmean(cat["sun"])), 1), round(sn, 1), s])
        out[d[0]] = rows
    (HERE / "climat.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(len(out), "destinations ; incomplètes :", missing)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
