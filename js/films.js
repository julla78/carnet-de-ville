/* ==========================================================================
   « Tous les films à l'affiche » : deux sites qui se complètent, affichés en
   tête de la rubrique Cinéma et dans Chercher quand « Cinéma » est coché.
   CinemaClock : toutes les salles (chaînes et art et essai), film par film.
   Screen Slate : ce que CinemaClock ne voit pas (séances uniques, musées,
   galeries, petits lieux), avec une sélection rédigée chaque jour.
   Vérifié le 19 déc. 2026 (listes des salles et programmes du jour).
   Pas de capture d'écran : vignettes dessinées ici, sans logo des sites.
   ========================================================================== */

const SITES = [
  {
    id: "cinemaclock",
    name: "CinemaClock",
    tag: "Tous les films, toutes les salles",
    url: "https://www.cinemaclock.com/new-york-city-ny/movies-now-playing",
    tone: "jade", short: "Toutes les salles",
    points: [
      "Près de 200 films en ce moment, des AMC et Regal jusqu'à Film Forum, Metrograph, IFC Center, Angelika, Quad, BAM, Nitehawk, MoMA et Museum of the Moving Image.",
      "Par film (où et à quelle heure) ou par salle.",
      "En anglais, avec de la publicité.",
    ],
  },
  {
    id: "screenslate",
    name: "Screen Slate",
    tag: "Les séances rares, chaque jour",
    url: "https://www.screenslate.com/",
    tone: "hibiscus", short: "Séances rares",
    points: [
      "Classiques en 35 mm, rétrospectives, avant-premières avec l'équipe du film, projections dans les musées, les galeries et les petits lieux associatifs.",
      "Le programme du jour, salle par salle, et une lettre d'info gratuite chaque matin.",
      "Les films qui passent dans plusieurs salles n'y sont pas : ils sont sur CinemaClock.",
    ],
  },
];

const card = (s, compact) => `
  <a class="film-site film-site--${s.tone}" href="${s.url}" target="_blank" rel="noopener noreferrer">
    <span class="film-site__strip" aria-hidden="true"></span>
    <span class="film-site__body">
      <span class="film-site__tag">${compact ? s.short : s.tag}</span>
      <span class="film-site__name">${s.name}</span>
      ${compact ? "" : `<ul class="film-site__points">${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>`}
      <span class="film-site__go">Ouvrir le site ↗</span>
    </span>
  </a>`;

/** Encadré complet (rubrique Cinéma) ou réduit aux deux boutons (Chercher). */
export function renderFilmSites(compact = false) {
  return `<section class="film-sites${compact ? " film-sites--compact" : ""}" aria-labelledby="film-sites-title">
    <h3 class="film-sites__title" id="film-sites-title">Tous les films à l'affiche</h3>
    ${compact ? "" : `<p class="film-sites__lede">Deux sites qui se complètent : le premier couvre toutes les salles, le second les séances uniques que le premier ne voit pas.</p>`}
    <div class="film-sites__row">${SITES.map((s) => card(s, compact)).join("")}</div>
  </section>`;
}
