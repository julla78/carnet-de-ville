# I ♥ NY

Guide de New York sous forme d'appli web hors ligne, avec un carnet personnel gardé uniquement sur l'appareil.

- Sources : `js/*.js` ; `js/app.bundle.js` est généré avec esbuild (`npx esbuild js/app.js --bundle --format=iife --target=safari15 --outfile=js/app.bundle.js --legal-comments=none`).
- Données : `data/*.json`, et leur copie `data/*.js` chargée par la page.
- Changer `VERSION` dans `service-worker.js` à chaque publication ; ajouter à `SHELL` tout nouveau script, style ou fichier de données. Une version publiée ne s'affiche qu'après un toucher sur le bandeau « Nouvelle version prête ».
- Aucun compte, aucune mesure d'audience. Fond de carte : Esri ou OpenStreetMap France ; paroles : Genius.
- Leaflet 1.9.4 (BSD-2) ; polices Unbounded et Plus Jakarta Sans (SIL OFL 1.1).
