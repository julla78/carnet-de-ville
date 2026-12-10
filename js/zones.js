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
   Format des cercles : [lat, lng, rayon en m, nombre de fusillades].
   ========================================================================== */
export const ZONES_PERIOD = "janv. 2025 à sept. 2026";

export const CIRCLES = [
  [40.85844, -73.89394, 527, 13],
  [40.65842, -73.91539, 424, 13],
  [40.84572, -73.88591, 381, 12],
  [40.81893, -73.94142, 600, 12],
  [40.81306, -73.92324, 260, 11],
  [40.67127, -73.91393, 270, 9],
  [40.88735, -73.84719, 206, 8],
  [40.80932, -73.91995, 425, 8],
  [40.67788, -73.92552, 494, 8],
  [40.86619, -73.89647, 426, 7],
  [40.66983, -73.90732, 406, 7],
  [40.85261, -73.88397, 350, 7],
  [40.82959, -73.87496, 265, 6],
  [40.65207, -73.92992, 305, 6],
  [40.66538, -73.90432, 190, 6],
  [40.79969, -73.94963, 257, 6],
  [40.57413, -73.99585, 317, 6],
  [40.6952, -73.9753, 200, 5],
  [40.67332, -73.87271, 255, 5],
  [40.67136, -73.88181, 150, 5],
  [40.67502, -73.93833, 245, 5],
  [40.65584, -73.88815, 343, 5],
  [40.82217, -73.91176, 150, 5],
  [40.67847, -73.9117, 211, 5],
  [40.81371, -73.91643, 186, 5],
  [40.83321, -73.8628, 264, 5],
  [40.84416, -73.90061, 150, 5],
  [40.85349, -73.90021, 206, 5],
  [40.81669, -73.86602, 242, 5],
  [40.81663, -73.88796, 274, 5],
  [40.78894, -73.94562, 334, 5],
  [40.82334, -73.92576, 281, 5],
  [40.8672, -73.92157, 312, 5],
  [40.67915, -73.88566, 273, 4],
  [40.84603, -73.90959, 231, 4],
  [40.71314, -73.98158, 150, 4],
  [40.83145, -73.89713, 248, 4],
  [40.81615, -73.94544, 182, 4],
  [40.73806, -73.86368, 208, 4],
  [40.79523, -73.94833, 195, 4],
  [40.66228, -73.91078, 162, 4],
  [40.69621, -73.94864, 178, 4],
  [40.85344, -73.90412, 171, 4],
  [40.87536, -73.85011, 223, 4],
  [40.82291, -73.87004, 150, 4],
  [40.82456, -73.9043, 294, 4],
  [40.84857, -73.90327, 253, 4],
  [40.84693, -73.92227, 208, 4],
  [40.69912, -73.94192, 357, 4],
  [40.69842, -73.8065, 150, 4],
  [40.83784, -73.91963, 150, 3],
  [40.80265, -73.95162, 161, 3],
  [40.57711, -74.00128, 196, 3],
  [40.81038, -73.93691, 160, 3],
  [40.66227, -73.92715, 150, 3],
  [40.70694, -73.94971, 150, 3],
  [40.88284, -73.83256, 201, 3],
  [40.66615, -73.89906, 195, 3],
  [40.64885, -73.95102, 150, 3],
  [40.69579, -73.91843, 173, 3],
  [40.84034, -73.89886, 150, 3],
  [40.82922, -73.9381, 150, 3],
  [40.65365, -73.96278, 169, 3],
  [40.64861, -73.90526, 150, 3],
  [40.83375, -73.92743, 187, 3],
  [40.6765, -73.89175, 259, 3],
  [40.85435, -73.89195, 181, 3],
  [40.86913, -73.9015, 185, 3],
  [40.81601, -73.90821, 150, 3],
  [40.82548, -73.95115, 240, 3],
  [40.68848, -73.9459, 169, 3],
  [40.83985, -73.88061, 204, 3],
  [40.81667, -73.90423, 218, 3],
  [40.8283, -73.90012, 208, 3],
  [40.80854, -73.95238, 157, 3],
  [40.8342, -73.90528, 150, 3],
  [40.64078, -73.94866, 177, 3],
  [40.65993, -73.90696, 247, 3],
  [40.84812, -73.913, 238, 3],
  [40.69045, -73.95907, 180, 3],
  [40.83856, -73.91437, 156, 3],
  [40.83525, -73.9083, 150, 3],
  [40.58785, -73.80881, 225, 3],
  [40.84174, -73.88512, 166, 3],
  [40.60225, -73.75258, 257, 3],
  [40.59712, -73.94125, 150, 3],
  [40.66932, -73.92968, 208, 3],
  [40.66876, -73.93298, 233, 3],
  [40.6768, -73.93408, 153, 3],
  [40.83013, -73.91442, 154, 3],
  [40.67109, -73.92627, 227, 3],
  [40.85276, -73.91005, 194, 3],
  [40.8246, -73.89256, 208, 3],
  [40.78983, -73.97346, 248, 3],
  [40.65539, -73.90968, 155, 3],
  [40.82427, -73.91371, 184, 3],
  [40.81771, -73.92397, 150, 3],
  [40.68548, -73.87237, 239, 3],
  [40.63763, -73.89692, 222, 3],
  [40.62352, -74.08257, 175, 3],
  [40.86615, -73.91849, 211, 3],
  [40.79485, -73.93704, 208, 3]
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
  for (const [la, ln, r, n] of CIRCLES) {
    if (Math.hypot((lng - ln) * M_LNG, (lat - la) * M_LAT) <= r + margin)
      return { name: null, why: `${n} fusillades à moins de ${r} m (NYPD, ${ZONES_PERIOD}).` };
  }
  return null;
}

/** Texte d'avertissement neutre, formulé comme une info générale de quartier. */
export function zoneWarning(z) {
  return `Secteur à éviter le soir et la nuit${z.name ? ` : ${z.name}` : ""}. ${z.why} De jour, rester sur les grandes avenues.`;
}
