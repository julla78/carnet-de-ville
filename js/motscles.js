/* ==========================================================================
   Mots-clés de la barre de recherche :
   « pharmacie », « fleuriste », « bricolage », « piscine »… trouvent les lieux
   de ce type même quand le mot n'est ni dans le nom ni dans un menu.
   Français et anglais, sans accents ni majuscules ; les pluriels marchent
   (« fleurs », « pharmacies »). Clé = type de lieu ou catégorie.
   ========================================================================== */
const W = {
  "Pharmacie & droguerie": "pharmacie pharmacy drugstore droguerie medicament ordonnance parapharmacie chemist",
  "Poste & colis": "poste bureau de poste post office usps colis parcel package envoyer lettre timbre ups fedex dhl impression imprimer photocopie print",
  "Clinique sans rendez-vous": "medecin docteur doctor clinique urgent care urgence soins malade sante health",
  "Urgences de l'hôpital": "urgences urgence hopital hospital emergency er medecin docteur doctor soins malade sante health",
  "Banque & distributeur": "banque bank distributeur atm retrait argent cash billet",
  "Pressing & retouches": "pressing dry cleaner cleaners cleaning nettoyage a sec laver manteau retouche couturiere couturier couture tailor alteration ourlet repriser reprise raccommoder dechirure trou pantalon mending reparer reparation",
  "Cordonnier & clés": "cordonnier cordonnerie shoe repair cobbler reparer reparation chaussure botte semelle ressemelage talon cle double serrurier locksmith key",
  "Quincaillerie": "quincaillerie bricolage hardware outil ampoule vis peinture brico pile",
  "Réparation de téléphone": "reparation telephone iphone portable smartphone phone repair ecran batterie",
  "Papeterie & impression": "papeterie stationery carnet stylo fourniture impression imprimer photocopie",
  "Bibliothèque": "bibliotheque library livre emprunter wifi",
  "Opticien": "opticien lunette optician glasses eyeglasses lentille vue",
  "Fleuriste": "fleuriste fleur florist flower bouquet",
  "Marché fermier": "marche producteur greenmarket farmers market fruit legume",
  "Marché couvert": "marche market",
  "Supermarché": "supermarche courses grocery epicerie alimentation",
  "Supermarché pas cher": "supermarche courses grocery epicerie pas cher discount",
  "Supermarché bio": "supermarche courses grocery bio organic",
  "Marché & épicerie": "epicerie grocery marche",
  "Épicerie fine": "epicerie grocery deli traiteur",
  "Spas & Piscines": "piscine pool swimming nager natation spa sauna hammam bain",
  "Spa & piscine": "piscine pool swimming nager natation spa sauna hammam bain",
  "Salle de sport & piscine": "salle de sport gym fitness piscine pool nager natation",
  "Café": "cafe coffee",
  "Boulangerie & pâtisserie": "boulangerie patisserie bakery pain gateau croissant",
  "Restaurants & Cafés": "restaurant resto manger diner dejeuner food",
  "Comptoir & street food": "street food manger sur le pouce",
  "Bar": "bar verre drinks", "Bar à cocktails": "bar cocktail verre drinks", "Bar à vin": "bar vin wine verre",
  "Musées & Art": "musee museum expo exposition galerie art",
  "Cinéma": "cinema film movie seance",
  "Manucure": "manucure ongle nails vernis",
  "Coiffure & brushing": "coiffeur coiffure hair salon cheveux coupe couleur",
  "Épilation": "epilation cire wax", "Sourcils": "sourcil epilation fil threading",
  "Massage": "massage", "Massage des pieds": "massage pied reflexologie",
  "Librairie": "librairie bookstore livre",
  "Parc & jardin": "parc park jardin garden", "Central Park": "parc park central park",
  "Friperie & vintage": "friperie vintage thrift seconde main",
  "Cours & Ateliers": "cours atelier class",
  "Théâtre & Spectacles": "theatre spectacle show",
};
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const KW = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, norm(v)]));
/** Mots-clés d'une fiche (type de lieu et catégorie). */
const OUT_KW = "terrasse terrasses patio jardin garden backyard rooftop toit dehors outdoor exterieur";
export const keywords = (p) => `${KW[p.placeType] || ""} ${KW[p.category] || ""}${p.outdoor ? ` ${OUT_KW}` : p.shelter === "dehors" ? " dehors plein air outdoor exterieur" : ""}`;
/** Un mot de la recherche est-il dans le texte ? Le pluriel (s, x) est accepté. */
export function hasWord(hay, w) {
  // Le mot doit commencer un mot du texte (« clés » ne trouve pas « spectacles », « pharma » trouve « pharmacie »).
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(^|[^a-z0-9])${esc(w)}`).test(hay)) return true;
  // Pluriel : le singulier doit alors être un mot entier.
  if (w.length <= 3 || !/[sx]$/.test(w)) return false;
  return new RegExp(`(^|[^a-z0-9])${esc(w.slice(0, -1))}([^a-z0-9]|$)`).test(hay);
}
/** Pertinence : 0 si tous les mots sont dans le nom, le type ou ses mots-clés (affiché en premier), 1 sinon. */
export function relevance(p, words) {
  const core = `${norm(p.name)} ${norm(p.placeType)} ${keywords(p)}`;
  return words.every((w) => hasWord(core, w)) ? 0 : 1;
}
export { norm as normWords };
