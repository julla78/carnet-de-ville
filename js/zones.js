/* ==========================================================================
   Zones à éviter le soir et la nuit, dans tout New York.
   Méthode (données NYPD Open Data, consultées le 10 déc. 2026) :
   - CERCLES : fusillades du jeu « NYPD Shooting Incident Data (Year To Date) »
     (5ucz-vwe8), du 1er janv. 2025 au 28 sept. 2026 (dernière date publiée),
     1 177 fusillades. Regroupement DBSCAN : au moins 3 fusillades à moins de
     200 m les unes des autres. Rayon = étendue du groupe + 75 m (150 à 600 m).
     Les coordonnées inversées (lat/lon) du jeu sont corrigées, les fusillades
     sans lieu (0,0) écartées.
   - ZONES DESSINÉES : plaintes pour agressions graves, vols avec violence et
     armes (5uac-w243 et qgea-i56i, 2025 à sept. 2026), hors coordonnées du
     commissariat (où la police enregistre les armes saisies et masque les
     crimes sexuels), et rivalité de bandes documentée (U.S. Attorney SDNY,
     19 avril 2016, Washington Houses / East River Houses).
   Limites : une fusillade est un indicateur partiel ; la police localise
   les faits en HLM au centre de la cité. À refaire chaque année.
   Format des cercles : [lat, lng, rayon en m, nombre de fusillades, quartier
   officiel (NTA 2020, NYC Planning) et rue principale (OpenStreetMap)].
   ========================================================================== */
export const ZONES_PERIOD = "janv. 2025 à sept. 2026";

export const CIRCLES = [
  [40.85844, -73.89394, 527, 13, "Belmont, Bronx (autour de Webster Avenue)"],
  [40.65842, -73.91539, 424, 13, "Brownsville, Brooklyn (autour de Newport Street)"],
  [40.84572, -73.88591, 381, 12, "Tremont, Bronx (autour de Mapes Avenue)"],
  [40.81893, -73.94142, 600, 12, "Harlem (North), Manhattan (autour d'Adam Clayton Powell Jr. Boulevard)"],
  [40.81306, -73.92324, 260, 11, "Mott Haven-Port Morris, Bronx (autour de Third Avenue)"],
  [40.67127, -73.91393, 270, 9, "Ocean Hill, Brooklyn (autour de Park Place)"],
  [40.88735, -73.84719, 206, 8, "Eastchester-Edenwald-Baychester, Bronx (autour de Laconia Avenue)"],
  [40.80932, -73.91995, 425, 8, "Mott Haven-Port Morris, Bronx (autour d'East 140th Street)"],
  [40.67788, -73.92552, 494, 8, "Bedford-Stuyvesant (East), Brooklyn (autour de Herkimer Street)"],
  [40.86619, -73.89647, 426, 7, "University Heights (North)-Fordham, Bronx (autour d'East 193rd Street)"],
  [40.66983, -73.90732, 406, 7, "Brownsville, Brooklyn (autour de Pitkin Avenue)"],
  [40.85261, -73.88397, 350, 7, "Belmont, Bronx (autour de Crotona Avenue)"],
  [40.82959, -73.87496, 265, 6, "Soundview-Bruckner-Bronx River, Bronx (autour de Westchester Avenue)"],
  [40.65207, -73.92992, 305, 6, "East Flatbush-Rugby, Brooklyn (autour de Church Avenue)"],
  [40.66538, -73.90432, 190, 6, "Brownsville, Brooklyn (autour de Dumont Avenue)"],
  [40.79969, -73.94963, 257, 6, "Harlem (South), Manhattan (autour de West 112th Street)"],
  [40.57413, -73.99585, 317, 6, "Coney Island-Sea Gate, Brooklyn (autour de Railroad Avenue)"],
  [40.6952, -73.9753, 200, 5, "Fort Greene, Brooklyn (autour de North Oxford Walk)"],
  [40.67332, -73.87271, 255, 5, "East New York-City Line, Brooklyn (autour de Chestnut Street)"],
  [40.67136, -73.88181, 150, 5, "East New York (North), Brooklyn (autour de Sutter Avenue)"],
  [40.67502, -73.93833, 245, 5, "Crown Heights (North), Brooklyn (autour de Saint Marks Avenue)"],
  [40.65584, -73.88815, 343, 5, "East New York-New Lots, Brooklyn (autour de Pennsylvania Avenue)"],
  [40.82217, -73.91176, 150, 5, "Morrisania, Bronx (autour de Washington Avenue)"],
  [40.67847, -73.9117, 211, 5, "Ocean Hill, Brooklyn (autour de Fulton Street)"],
  [40.81371, -73.91643, 186, 5, "Mott Haven-Port Morris, Bronx (autour d'East 147th Street)"],
  [40.83321, -73.8628, 264, 5, "Soundview-Bruckner-Bronx River, Bronx (autour de White Plains Road)"],
  [40.84416, -73.90061, 150, 5, "Claremont Village-Claremont (East), Bronx"],
  [40.85349, -73.90021, 206, 5, "Mount Hope, Bronx (autour de Ryer Avenue)"],
  [40.81669, -73.86602, 242, 5, "Soundview-Clason Point, Bronx (autour de Randall Avenue)"],
  [40.81663, -73.88796, 274, 5, "Hunts Point, Bronx (autour de Lafayette Avenue)"],
  [40.78894, -73.94562, 334, 5, "East Harlem (South), Manhattan (autour d'East 102nd Street)"],
  [40.82334, -73.92576, 281, 5, "Concourse-Concourse Village, Bronx (autour de Walton Avenue)"],
  [40.8672, -73.92157, 312, 5, "Inwood, Manhattan (autour de Broadway)"],
  [40.67915, -73.88566, 273, 4, "Cypress Hills, Brooklyn (autour de Cleveland Street)"],
  [40.84603, -73.90959, 231, 4, "Mount Hope, Bronx (autour de Grand Concourse)"],
  [40.71314, -73.98158, 150, 4, "Lower East Side, Manhattan (autour de Madison Street)"],
  [40.83145, -73.89713, 248, 4, "Morrisania, Bronx (autour de Prospect Avenue)"],
  [40.81615, -73.94544, 182, 4, "Harlem (North), Manhattan (autour de West 135th Street)"],
  [40.73806, -73.86368, 208, 4, "Corona, Queens (autour de 97th Place)"],
  [40.79523, -73.94833, 195, 4, "East Harlem (South), Manhattan (autour de Madison Avenue)"],
  [40.66228, -73.91078, 162, 4, "Brownsville, Brooklyn (autour de Livonia Avenue)"],
  [40.69621, -73.94864, 178, 4, "Bedford-Stuyvesant (West), Brooklyn (autour de Stockton Street)"],
  [40.85344, -73.90412, 171, 4, "Mount Hope, Bronx (autour de Creston Avenue)"],
  [40.87536, -73.85011, 223, 4, "Eastchester-Edenwald-Baychester, Bronx (autour de Boston Road)"],
  [40.82291, -73.87004, 150, 4, "Soundview-Clason Point, Bronx (autour de Fteley Avenue)"],
  [40.82456, -73.9043, 294, 4, "Morrisania, Bronx (autour d'East 165th Street)"],
  [40.84857, -73.90327, 253, 4, "Mount Hope, Bronx (autour d'Anthony Avenue)"],
  [40.84693, -73.92227, 208, 4, "University Heights (South)-Morris Heights, Bronx"],
  [40.69912, -73.94192, 357, 4, "Bedford-Stuyvesant (East), Brooklyn (autour de Marcus Garvey Boulevard)"],
  [40.69842, -73.8065, 150, 4, "Jamaica, Queens (autour de Sutphin Boulevard)"],
  [40.83784, -73.91963, 150, 3, "Mount Eden-Claremont (West), Bronx (autour d'East 169th Street)"],
  [40.80265, -73.95162, 161, 3, "Harlem (South), Manhattan (autour de West 116th Street)"],
  [40.57711, -74.00128, 196, 3, "Coney Island-Sea Gate, Brooklyn (autour de Neptune Avenue)"],
  [40.81038, -73.93691, 160, 3, "East Harlem (North), Manhattan (autour de Madison Avenue)"],
  [40.66227, -73.92715, 150, 3, "East Flatbush-Remsen Village, Brooklyn (autour de Rutland Road)"],
  [40.70694, -73.94971, 150, 3, "East Williamsburg, Brooklyn (autour de Montrose Avenue)"],
  [40.88284, -73.83256, 201, 3, "Eastchester-Edenwald-Baychester, Bronx (autour de Bivona Street)"],
  [40.66615, -73.89906, 195, 3, "East New York (North), Brooklyn (autour de Hinsdale Street)"],
  [40.64885, -73.95102, 150, 3, "East Flatbush-Erasmus, Brooklyn (autour de Snyder Avenue)"],
  [40.69579, -73.91843, 173, 3, "Bushwick (East), Brooklyn (autour de Grove Street)"],
  [40.84034, -73.89886, 150, 3, "Claremont Village-Claremont (East), Bronx (autour de Crotona Park West)"],
  [40.82922, -73.9381, 150, 3, "Harlem (North), Manhattan (autour de West 155th Street)"],
  [40.65365, -73.96278, 169, 3, "Flatbush, Brooklyn (autour de Woodruff Avenue)"],
  [40.64861, -73.90526, 150, 3, "East New York-New Lots, Brooklyn (autour de Foster Avenue)"],
  [40.83375, -73.92743, 187, 3, "Highbridge, Bronx (autour de Woodycrest Avenue)"],
  [40.6765, -73.89175, 259, 3, "East New York (North), Brooklyn (autour d'Atlantic Avenue)"],
  [40.85435, -73.89195, 181, 3, "Belmont, Bronx (autour de Bathgate Avenue)"],
  [40.86913, -73.9015, 185, 3, "Kingsbridge Heights-Van Cortlandt Village, Bronx (autour d'Eames Place)"],
  [40.81601, -73.90821, 150, 3, "Melrose, Bronx (autour de Jackson Avenue)"],
  [40.82548, -73.95115, 240, 3, "Hamilton Heights-Sugar Hill, Manhattan (autour de Broadway)"],
  [40.68848, -73.9459, 169, 3, "Bedford-Stuyvesant (West), Brooklyn (autour de Lexington Avenue)"],
  [40.83985, -73.88061, 204, 3, "West Farms, Bronx (autour de Boston Road)"],
  [40.81667, -73.90423, 218, 3, "Melrose, Bronx (autour d'Union Avenue)"],
  [40.8283, -73.90012, 208, 3, "Morrisania, Bronx (autour d'Union Avenue)"],
  [40.80854, -73.95238, 157, 3, "Harlem (South), Manhattan (autour de Frederick Douglass Boulevard)"],
  [40.8342, -73.90528, 150, 3, "Claremont Village-Claremont (East), Bronx (autour de Washington Avenue)"],
  [40.64078, -73.94866, 177, 3, "East Flatbush-Erasmus, Brooklyn (autour de Nostrand Avenue)"],
  [40.65993, -73.90696, 247, 3, "Brownsville, Brooklyn (autour de Newport Street)"],
  [40.84812, -73.913, 238, 3, "University Heights (South)-Morris Heights, Bronx (autour de Davidson Avenue)"],
  [40.69045, -73.95907, 180, 3, "Bedford-Stuyvesant (West), Brooklyn (autour de DeKalb Avenue)"],
  [40.83856, -73.91437, 156, 3, "Mount Eden-Claremont (West), Bronx (autour de Grand Concourse)"],
  [40.83525, -73.9083, 150, 3, "Mount Eden-Claremont (West), Bronx (autour de Webster Avenue)"],
  [40.58785, -73.80881, 225, 3, "Rockaway Beach-Arverne-Edgemere, Queens (autour de Rockaway Beach Boulevard)"],
  [40.84174, -73.88512, 166, 3, "West Farms, Bronx (autour d'Elsmere Place)"],
  [40.60225, -73.75258, 257, 3, "Far Rockaway-Bayswater, Queens (autour de Cornaga Avenue)"],
  [40.59712, -73.94125, 150, 3, "Sheepshead Bay-Manhattan Beach-Gerritsen Beach, Brooklyn (autour de Nostrand Avenue)"],
  [40.66932, -73.92968, 208, 3, "Crown Heights (North), Brooklyn (autour de Lincoln Place)"],
  [40.66876, -73.93298, 233, 3, "Crown Heights (South), Brooklyn (autour d'Eastern Parkway)"],
  [40.6768, -73.93408, 153, 3, "Crown Heights (North), Brooklyn (autour de Pacific Street)"],
  [40.83013, -73.91442, 154, 3, "Concourse-Concourse Village, Bronx (autour d'East 166th Street)"],
  [40.67109, -73.92627, 227, 3, "Crown Heights (North), Brooklyn (autour de Sterling Place)"],
  [40.85276, -73.91005, 194, 3, "University Heights (South)-Morris Heights, Bronx (autour de Grand Avenue)"],
  [40.8246, -73.89256, 208, 3, "Longwood, Bronx (autour de Westchester Avenue)"],
  [40.78983, -73.97346, 248, 3, "Upper West Side (Central), Manhattan (autour d'Amsterdam Avenue)"],
  [40.65539, -73.90968, 155, 3, "Brownsville, Brooklyn (autour de Thomas S. Boyland Street)"],
  [40.82427, -73.91371, 184, 3, "Morrisania, Bronx (autour de Melrose Avenue)"],
  [40.81771, -73.92397, 150, 3, "Melrose, Bronx (autour d'East 149th Street)"],
  [40.68548, -73.87237, 239, 3, "Cypress Hills, Brooklyn (autour de Ridgewood Avenue)"],
  [40.63763, -73.89692, 222, 3, "Canarsie, Brooklyn (autour d'Avenue L)"],
  [40.62352, -74.08257, 175, 3, "Tompkinsville-Stapleton-Clifton-Fox Hills, Staten Island (autour de Broad Street)"],
  [40.86615, -73.91849, 211, 3, "Inwood, Manhattan (autour d'Isham Street)"],
  [40.79485, -73.93704, 208, 3, "East Harlem (North), Manhattan (autour de 1st Avenue)"]
];

export const AREAS = [
  {
    name: "Washington Houses (E 97th à E 104th St, entre 2nd et 3rd Ave)",
    why: "Agressions et vols avec violence répétés, fusillades en 2024 et 2025, rivalité de bandes documentée.",
    poly: [[40.785888, -73.948828], [40.784945, -73.946592], [40.789317, -73.943398], [40.790252, -73.945638]],
  },
  {
    name: "East 102nd Street, de Lexington à 1st Ave",
    why: "Rue la plus touchée du secteur par les agressions (plaintes NYPD 2025-2026), le long des Washington et East River Houses.",
    line: [[40.789690, -73.948155], [40.787060, -73.941936]],
  },
  {
    name: "Carver Houses (E 99th à E 106th St, entre Madison et Park Ave)",
    why: "Agressions répétées dans la cité et ses abords (plaintes NYPD 2025-2026).",
    poly: [[40.789182, -73.952742], [40.788496, -73.951130], [40.792928, -73.947900], [40.793616, -73.949506]],
  },
];

const M_LAT = 111320, M_LNG = 84300; // mètres par degré à la latitude de New York
const xy = (p, o) => [(p[1] - o[1]) * M_LNG, (p[0] - o[0]) * M_LAT];
function segDist(p, a, b) {
  const [px, py] = xy(p, a), [bx, by] = xy(b, a);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1)));
  return Math.hypot(px - t * bx, py - t * by);
}
function inside(p, poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    if ((yi > p[0]) !== (yj > p[0]) && p[1] < ((xj - xi) * (p[0] - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

/** Zone à éviter qui contient le point (ou en est à moins de `margin` m), sinon null. */
export function zoneAt(lat, lng, margin = 50) {
  const p = [lat, lng];
  for (const a of AREAS) {
    const pts = a.poly || a.line;
    const edges = pts.slice(1).map((b, i) => segDist(p, pts[i], b));
    if (a.poly) edges.push(segDist(p, pts[pts.length - 1], pts[0]));
    if ((a.poly && inside(p, a.poly)) || Math.min(...edges) <= (a.line ? 30 : 0) + margin) return { name: a.name, why: a.why };
  }
  for (const [la, ln, r, n, where] of CIRCLES) {
    if (Math.hypot((lng - ln) * M_LNG, (lat - la) * M_LAT) <= r + margin)
      return { name: where, why: `${n} fusillades à moins de ${r} m (NYPD, ${ZONES_PERIOD}).` };
  }
  return null;
}

/** Texte d'avertissement neutre, formulé comme une info générale de quartier. */
export function zoneWarning(z) {
  return `Secteur à éviter le soir et la nuit${z.name ? ` : ${z.name}` : ""}. ${z.why} De jour, rester sur les grandes avenues.`;
}
