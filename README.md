# I ♥ NY

Guide éditorial et pratique de New York, sous forme de PWA installable sur iPhone,
avec un carnet personnel stocké uniquement sur l'appareil.

## Structure

```
index.html              coquille de l'application (5 onglets)
manifest.json           métadonnées PWA
service-worker.js       hors ligne (incrémenter VERSION à chaque publication)
css/styles.css          style « Bohème solaire » (crème, charbon, indigo, jade, souci, hibiscus)
js/app.js               configuration des onglets (objet TABS) et navigation
js/data.js              chargement des données de référence, fusion avec le carnet
js/store.js             stockage local : localStorage (carnet) + IndexedDB (photos)
js/filters.js           filtres combinables
js/cards.js             cartes et fiche détaillée (Maps, copie, partage, étoiles, photos)
js/form.js              « + Ajouter une adresse » et corrections locales
js/photos.js            compression des photos (800 px max, JPEG ~220 Ko)
js/quotes.js            Citations & Boost
js/moods.js             Humeurs & Sons
js/carnet.js            Mon Carnet : bilan, sauvegarde JSON, espace utilisé
data/places.json        fiches de référence (générées depuis le classeur)
data/quotes.json        citations et repères
data/moods.json         humeurs et liens par défaut
fonts/                  Unbounded et Plus Jakarta Sans auto-hébergées (licence SIL OFL 1.1)
tools/                  conversion xlsx → json et contrôle de confidentialité
```

## Publier sur GitHub Pages

1. Lancer `python3 tools/privacy_check.py .` : il doit répondre « OK ». Sinon, ne rien publier.
2. Déposer le contenu de ce dossier dans le dépôt (jamais de fichier Excel ni CSV : `.gitignore` les bloque).
3. Settings → Pages → « Deploy from a branch » → branche `main`, dossier `/ (root)`.
4. Ouvrir l'adresse fournie dans Safari sur l'iPhone → Partager → « Sur l'écran d'accueil ».

Avec un compte GitHub gratuit, GitHub Pages exige un dépôt **public** : tout ce qui est
dans ce dossier est lisible par n'importe qui. D'où le contrôle de confidentialité
(aucun nom, aucune coordonnée, aucune métadonnée dans les images ; les termes privés sont lus
hors du dépôt) et la page marquée `noindex` pour les moteurs de recherche. Le carnet personnel, lui, ne quitte
jamais le téléphone.

## Mettre à jour les fiches

```
pip install openpyxl
python3 tools/xlsx_to_json.py chemin/vers/classeur.xlsx data/places.json
python3 tools/privacy_check.py .
```

Le script ne lit que l'onglet « Adresses & Activités NY ». Les réécritures
éditoriales et les points de vigilance sont dans `tools/overrides.json`.
Le script s'arrête si un texte décrit une personne précise.
Après une mise à jour, incrémenter `VERSION` dans `service-worker.js`.

Les identifiants de fiches (`r001`…`r103`) suivent la colonne ID du classeur :
ne jamais renuméroter une fiche existante, sinon les notes et photos du carnet
seraient rattachées au mauvais lieu.

## Données personnelles

- Carnet (déjà fait, étoiles, notes, corrections, adresses ajoutées, liens musicaux,
  citations perso) : `localStorage`, clé `iloveny.carnet.v1`.
- Photos : IndexedDB `iloveny`.
- Point de départ choisi : `localStorage`, clé `iloveny.depart.v1`, arrondi à environ 100 m ; jamais exporté ni envoyé.
- Pas d'analytics, polices hébergées ici. Services tiers contactés : le fond de carte (tuiles Esri ou OpenStreetMap France) et, à l'ouverture des paroles, Genius.
- Sauvegarde : Mon Carnet → Exporter (JSON) → « Enregistrer dans Fichiers ».
  Safari peut effacer les données d'un site non ouvert pendant plusieurs semaines
  si l'app n'est pas ajoutée à l'écran d'accueil : l'installer et exporter régulièrement.

## Carte, cuisines et pays (v1.4)
- `tools/geo_enrich.py` ajoute à chaque fiche : type de cuisine, type de lieu, pays (drapeau), pins de carte et temps de marche depuis la station 103 St (l'appli compte depuis 96 St et 103 St, ou depuis un point gardé sur le téléphone, `js/trajet.js`). Il est lancé automatiquement par `tools/build.py`.
- `tools/extra_places.json` : adresses ajoutées après le classeur et corrections ponctuelles (avec un champ interne `sources`).
- Carte : Leaflet 1.9.4 (licence BSD-2, dans `js/vendor/`), fond de carte Esri World Street Map, OpenStreetMap France en secours. Seules les tuiles sont demandées au serveur ; aucune donnée du carnet n'est envoyée. Hors connexion, un message remplace le fond de carte.

## Envies, balades et passeport (v1.6)

- `js/envies.js` : « Ce soir · ce week-end » (3 questions, 3 idées), « Quel jour, quelle heure ? » (raccourci vers Chercher, jour et moment pré-remplis ; disponibilités dans `js/quand.js` ; trajet estimé et « À faire autour » dans `js/trajet.js`), « Autour de moi » (position calculée sur le téléphone, jamais envoyée), « Amis de passage » (sélection partageable, stockée dans le carnet local), fil « De saison », passeport des quartiers et drapeaux dans Mon Carnet. Pas de série, pas de compteur à remplir, pas de notification.
- `js/hoods.js` + `data/hoods.json/js` (générés par `tools/hoods.py`, contours Pediacities) : quartier usuel de chaque fiche, balade et événement (SoHo, NoLita, Williamsburg…), filtre « Où ? » (borough puis quartier) et nom du quartier sur les cartes.
- `js/compat.js` : compatibilité iOS 15.0-15.3 (Object.hasOwn, Array.at, structuredClone, repli de `<dialog>`), importé en premier. `node tools/smoke_test.js` vérifie Chercher (recherche, filtres, fiche) en Chromium et en « Safari 15.0 simulé » : à lancer avant chaque publication.
- `js/extras.js` : balades du guide et événements de l'agenda présentés comme des fiches dans les résultats de Chercher (mêmes filtres que les adresses, sélecteur « Tout · Adresses · Balades · Événements »).
- `tools/walks.py` : les balades à thème (30 min, 1 h, 2 h). Chaque balade a un départ en métro, des étapes ordonnées (coordonnées, une note, lien éventuel vers une fiche), une pause sans gluten (`gf`, `gfNote`). Le script vérifie que la durée annoncée laisse le temps de marcher. `python3 tools/build.py` régénère `data/walks.js`.
- `js/walks.js` : section Balades à thème de l'onglet Balades (filtres durée et thème, carte numérotée, lien d'itinéraire piéton Google Maps).

## v1.8

- Fond de carte : CARTO exige désormais une clé et tile.openstreetmap.org bloque les pages sans Referer (cas du double-clic en file://). Les deux renvoyaient des tuiles « bloquées » sans erreur, d'où des cartes vides. La carte utilise maintenant Esri World Street Map (sans clé), avec OpenStreetMap France en secours automatique, puis le message hors connexion.
- Descriptifs : chaque fiche et chaque balade a un champ `desc` (tools/descriptions.json, fusionné par build.py), affiché sous le nom de la fiche, sur les cartes de la liste et dans la recherche.

## v1.9 : direction « Tropical Rio »

- Polices : Unbounded (titres) et Plus Jakarta Sans (texte), SIL Open Font License 1.1, intégrées en base64 par build.py (fonts/*.woff2 et leurs licences).
- Palette : bougainvillier #B3135F, papaye #FF8A3D, palmier #0B6E4F, fond #FFF7F3, encre #1E1A1D. Formes arrondies, cartes sans filets, ombres roses. Contrastes du texte vérifiés AA (4,5:1 minimum).
- Le bloc « Tropical Rio » est à la fin de css/styles.css ; il remplace visuellement la direction « affiche » de la v1.5 sans la supprimer.
- Icônes et couleur de thème (index.html, manifest.json) mises aux mêmes couleurs.

## v2.0 : Agenda de New York

- `tools/events.json` : 44 événements originaux qui reviennent chaque année (festivals food, fêtes de rue et parades, traditions insolites, musique et danse, culture, rendez-vous de saison), avec descriptif, récurrence (`pattern`), mois (`months`), dernière édition confirmée ou prochaine date annoncée (`dates`), prix, sans gluten (`gf`, `gfNote`), bon plan (`tip`) et lien officiel. Le champ interne `sources` est retiré par `build.py`, qui écrit `data/events.json` et `data/events.js`. Identifiants `e001`… à ne jamais renuméroter.
- `js/agenda.js` : bandeau « Bientôt à New York » dans Explorer (en cours ou dans les 45 jours), agenda de l'année groupé par mois avec filtres (Food, Gratuit, Options GF, Insolite, Musique & danse…), fiche événement avec ajout au calendrier (.ics créé sur le téléphone), itinéraire et « J'ai envie d'y aller » (stocké dans le carnet local, clé `eventWishes`, visible dans Mon Carnet).
- Mise à jour annuelle : quand une nouvelle édition est annoncée, ajouter sa date dans `dates` puis relancer `python3 tools/build.py`. Sans date à venir, l'app annonce le mois probable et affiche la dernière édition connue.

## v2.1 : sécurité, mode d'emploi, mises à jour

- **Mode d'emploi** : bouton « ? » en haut à droite (js/help.js) ; texte fixe, onglets, sauvegardes, corrections, installation, mises à jour, confidentialité.
- **Nouvelle version** : le service worker passe en « réseau d'abord » (délai 3,5 s, puis cache) pour pages, scripts, styles et données ; images et polices en cache d'abord. Un bandeau « Nouvelle version prête · Afficher » apparaît quand une version s'installe ; l'appli revérifie au retour au premier plan (30 min min.). Toujours incrémenter `VERSION` dans service-worker.js.
- **Sécurité** : Content-Security-Policy en balise meta (scripts du site seulement, images de carte Esri / OSM France) ; tout le carnet (local ou importé) est re-typé par `sanitizeCarnet` (store.js) ; photos importées limitées aux images base64 ; sauvegarde ≤ 200 Mo ; liens externes `noopener noreferrer`.
- **Saisies** : chaque liste de choix du formulaire a « Autre… » + champ libre ; toutes les fiches (y compris celles du guide) sont corrigeables (descriptif, type de lieu, cuisine compris), corrections locales annulables.
- Leaflet 1.9.4 : CVE-2025-69993 concerne `bindPopup()` avec du texte non échappé ; ici tout contenu de popup et d'infobulle passe par `esc()`.

## v2.12 : rubrique Anglais
- Cartes : `tools/english.txt` (format décrit en tête de fichier), converties par `tools/english.py` (lancé par `build.py`) en `data/english.json` / `data/english.js`.
- Code : `js/anglais.js` (révision Leitner, filtres, audio, carte du jour « Word on the Street »). Progression stockée dans le carnet (`carnet.english`).

