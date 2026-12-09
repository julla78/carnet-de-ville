/* ==========================================================================
   Pays d'une fiche : petit drapeau SVG (dessiné ici, sans image externe),
   liseré aux couleurs du drapeau et fond très légèrement teinté.
   Seules les fiches rattachées à un seul pays ont un drapeau ; les autres
   gardent le style Bohème par défaut.
   ========================================================================== */
import { esc } from "./util.js";

// stripe : bandes verticales du liseré ; tint : teinte de fond (très claire).
export const COUNTRIES = {
  KR: { name: "Corée du Sud", stripe: ["#FFFFFF", "#CD2E3A", "#0047A0"], tint: "#F3F4FA",
    svg: `<rect width="30" height="20" fill="#fff"/><path d="M11 10a4 4 0 0 1 8 0z" fill="#CD2E3A"/><path d="M11 10a4 4 0 0 0 8 0z" fill="#0047A0"/><g stroke="#000" stroke-width="1"><path d="M4 4l3 2M5 3l3 2M23 5l3-2M22 4l3-2M4 16l3-2M5 17l3-2M23 15l3 2M22 16l3 2"/></g>` },
  CO: { name: "Colombie", stripe: ["#FCD116", "#003893", "#CE1126"], tint: "#FDF8E6",
    svg: `<rect width="30" height="10" fill="#FCD116"/><rect y="10" width="30" height="5" fill="#003893"/><rect y="15" width="30" height="5" fill="#CE1126"/>` },
  IN: { name: "Inde", stripe: ["#FF9933", "#FFFFFF", "#138808"], tint: "#FFF4EA",
    svg: `<rect width="30" height="6.7" fill="#FF9933"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#138808"/><circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width=".8"/>` },
  BR: { name: "Brésil", stripe: ["#009C3B", "#FFDF00", "#002776"], tint: "#EAF6EC",
    svg: `<rect width="30" height="20" fill="#009C3B"/><path d="M15 2.5 27.5 10 15 17.5 2.5 10z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/>` },
  CU: { name: "Cuba", stripe: ["#002A8F", "#FFFFFF", "#CF142B"], tint: "#EEF1F9",
    svg: `<rect width="30" height="20" fill="#002A8F"/><rect y="4" width="30" height="4" fill="#fff"/><rect y="12" width="30" height="4" fill="#fff"/><path d="M0 0 13 10 0 20z" fill="#CF142B"/><path d="M4.3 7.6l.6 1.8h1.9l-1.5 1.1.6 1.8-1.6-1.1-1.5 1.1.6-1.8-1.5-1.1h1.9z" fill="#fff"/>` },
  MX: { name: "Mexique", stripe: ["#006847", "#FFFFFF", "#CE1126"], tint: "#EAF4EF",
    svg: `<rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE1126"/><circle cx="15" cy="10" r="2.6" fill="#8C5A2B"/>` },
  IT: { name: "Italie", stripe: ["#009246", "#FFFFFF", "#CE2B37"], tint: "#EEF6EF",
    svg: `<rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE2B37"/>` },
  FR: { name: "France", stripe: ["#002395", "#FFFFFF", "#ED2939"], tint: "#EEF1FA",
    svg: `<rect width="10" height="20" fill="#002395"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ED2939"/>` },
  TH: { name: "Thaïlande", stripe: ["#A51931", "#F4F5F8", "#2D2A4A"], tint: "#F2F1F7",
    svg: `<rect width="30" height="20" fill="#A51931"/><rect y="3.3" width="30" height="13.4" fill="#F4F5F8"/><rect y="6.7" width="30" height="6.6" fill="#2D2A4A"/>` },
  DO: { name: "République dominicaine", stripe: ["#002D62", "#FFFFFF", "#CE1126"], tint: "#EEF1F7",
    svg: `<rect width="30" height="20" fill="#fff"/><rect width="13" height="8.5" fill="#002D62"/><rect x="17" width="13" height="8.5" fill="#CE1126"/><rect y="11.5" width="13" height="8.5" fill="#CE1126"/><rect x="17" y="11.5" width="13" height="8.5" fill="#002D62"/>` },
  HT: { name: "Haïti", stripe: ["#00209F", "#D21034"], tint: "#EEF0F9",
    svg: `<rect width="30" height="10" fill="#00209F"/><rect y="10" width="30" height="10" fill="#D21034"/><rect x="11" y="6.5" width="8" height="7" fill="#fff"/>` },
  CN: { name: "Chine", stripe: ["#DE2910", "#FFDE00"], tint: "#FBEDEA",
    svg: `<rect width="30" height="20" fill="#DE2910"/><path d="M6 3.2l1.1 3.3h3.4l-2.8 2 1.1 3.3L6 9.8l-2.8 2 1.1-3.3-2.8-2h3.4z" fill="#FFDE00"/>` },
  JP: { name: "Japon", stripe: ["#FFFFFF", "#BC002D", "#FFFFFF"], tint: "#FBEEF1",
    svg: `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="5.5" fill="#BC002D"/>` },
  AT: { name: "Autriche", stripe: ["#ED2939", "#FFFFFF", "#ED2939"], tint: "#FCEEEF",
    svg: `<rect width="30" height="20" fill="#ED2939"/><rect y="6.7" width="30" height="6.6" fill="#fff"/>` },
  SN: { name: "Sénégal", stripe: ["#00853F", "#FDEF42", "#E31B23"], tint: "#EEF6EC",
    svg: `<rect width="10" height="20" fill="#00853F"/><rect x="10" width="10" height="20" fill="#FDEF42"/><rect x="20" width="10" height="20" fill="#E31B23"/><path d="M15 6.5l.9 2.6h2.7l-2.2 1.6.8 2.6-2.2-1.6-2.2 1.6.8-2.6-2.2-1.6h2.7z" fill="#00853F"/>` },
  GE: { name: "Géorgie", stripe: ["#FFFFFF", "#E8112D", "#FFFFFF"], tint: "#FCEFF1",
    svg: `<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#E8112D"/><rect y="8" width="30" height="4" fill="#E8112D"/><g fill="#E8112D"><path d="M6 2.5h1v1.5h1.5v1H7v1.5H6V5H4.5V4H6zM23 2.5h1v1.5h1.5v1H24v1.5h-1V5h-1.5V4H23zM6 13.5h1V15h1.5v1H7v1.5H6V16H4.5v-1H6zM23 13.5h1V15h1.5v1H24v1.5h-1V16h-1.5v-1H23z"/></g>` },
  MA: { name: "Maroc", stripe: ["#C1272D", "#006233", "#C1272D"], tint: "#FBEDEE",
    svg: `<rect width="30" height="20" fill="#C1272D"/><path d="M15 5.2l2.8 8.6-7.3-5.3h9l-7.3 5.3z" fill="none" stroke="#006233" stroke-width=".9" stroke-linejoin="round"/>` },
};

/** Pays connu uniquement (jamais une clé héritée comme « constructor »). */
export const country = (code) => (typeof code === "string" && Object.hasOwn(COUNTRIES, code) ? COUNTRIES[code] : null);

export function flagSvg(code, cls = "flag") {
  const c = country(code);
  if (!c) return "";
  return `<svg class="${cls}" viewBox="0 0 30 20" role="img" aria-label="${esc(c.name)}"><title>${esc(c.name)}</title>${c.svg}<rect width="30" height="20" fill="none" stroke="rgba(31,26,23,.25)"/></svg>`;
}

/** Variables CSS d'une carte : liseré en bandes et teinte de fond. */
export function flagStyle(code) {
  const c = country(code);
  if (!c) return "";
  const n = c.stripe.length;
  const stops = c.stripe.map((col, i) => `${col} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(", ");
  return `--flag: linear-gradient(180deg, ${stops}); --flag-tint: ${c.tint};`;
}
