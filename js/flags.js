/* ==========================================================================
   Pays d'une fiche : petit drapeau SVG (dessiné ici, sans image externe),
   liseré aux couleurs du drapeau et fond très légèrement teinté.
   Plusieurs pays (« IT+US ») ou « INTL » : drapeau multicolore en tranches.
   Les fiches sans origine marquée gardent le style Bohème par défaut.
   ========================================================================== */
import { esc } from "./util.js";

// stripe : bandes verticales du liseré ; tint : teinte de fond (très claire).
export const COUNTRIES = {
  KR: { name: "Corée du Sud", stripe: ["#FFFFFF", "#CD2E3A", "#0047A0"], tint: "#F3F4FA",
    svg: `<rect width="30" height="20" fill="#fff"/><path d="M11 10a4 4 0 0 1 8 0z" fill="#CD2E3A"/><path d="M11 10a4 4 0 0 0 8 0z" fill="#0047A0"/><g stroke="#000" stroke-width="1"><path d="M4 4l3 2M5 3l3 2M23 5l3-2M22 4l3-2M4 16l3-2M5 17l3-2M23 15l3 2M22 16l3 2"/></g>` },
  PE: { name: "Pérou", stripe: ["#D91023", "#FFFFFF", "#D91023"], tint: "#FCEDEF",
    svg: `<rect width="10" height="20" fill="#D91023"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#D91023"/>` },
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
  ET: { name: "Éthiopie", stripe: ["#078930", "#FCDD09", "#DA121A"], tint: "#EDF6EF",
    svg: `<rect width="30" height="6.7" fill="#078930"/><rect y="6.7" width="30" height="6.6" fill="#FCDD09"/><rect y="13.3" width="30" height="6.7" fill="#DA121A"/><circle cx="15" cy="10" r="4" fill="#0F47AF"/><path d="M15 7.2l.8 2.3h2.4l-1.9 1.4.7 2.3-2-1.4-2 1.4.7-2.3-1.9-1.4h2.4z" fill="#FCDD09"/>` },
  YE: { name: "Yémen", stripe: ["#CE1126", "#FFFFFF", "#000000"], tint: "#FBEDEE",
    svg: `<rect width="30" height="6.7" fill="#CE1126"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#000000"/>` },
  AF: { name: "Afghanistan", stripe: ["#000000", "#D32011", "#007A36"], tint: "#F3F1EC",
    svg: `<rect width="10" height="20" fill="#000000"/><rect x="10" width="10" height="20" fill="#D32011"/><rect x="20" width="10" height="20" fill="#007A36"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#FFFFFF" stroke-width="1.1"/>` },
  PS: { name: "Palestine", stripe: ["#000000", "#FFFFFF", "#009736"], tint: "#EEF6F0",
    svg: `<rect width="30" height="6.7" fill="#000000"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#009736"/><path d="M0 0L11 10L0 20z" fill="#EE2A35"/>` },
  GT: { name: "Guatemala", stripe: ["#4997D0", "#FFFFFF", "#4997D0"], tint: "#EEF5FB",
    svg: `<rect width="10" height="20" fill="#4997D0"/><rect x="10" width="10" height="20" fill="#FFFFFF"/><rect x="20" width="10" height="20" fill="#4997D0"/>` },
  MD: { name: "Moldavie", stripe: ["#0046AE", "#FFD200", "#CC092F"], tint: "#EEF2FA",
    svg: `<rect width="10" height="20" fill="#0046AE"/><rect x="10" width="10" height="20" fill="#FFD200"/><rect x="20" width="10" height="20" fill="#CC092F"/>` },
  PL: { name: "Pologne", stripe: ["#FFFFFF", "#DC143C", "#DC143C"], tint: "#FBEEF1",
    svg: `<rect width="30" height="10" fill="#FFFFFF"/><rect y="10" width="30" height="10" fill="#DC143C"/>` },
  GR: { name: "Grèce", stripe: ["#0D5EAF", "#FFFFFF", "#0D5EAF"], tint: "#EEF3FA",
    svg: `<rect width="30" height="20" fill="#0D5EAF"/><g fill="#FFFFFF"><rect y="2.2" width="30" height="2.2"/><rect y="6.7" width="30" height="2.2"/><rect y="11.1" width="30" height="2.2"/><rect y="15.6" width="30" height="2.2"/></g><rect width="11" height="11.1" fill="#0D5EAF"/><rect x="4.4" width="2.2" height="11.1" fill="#FFFFFF"/><rect y="4.4" width="11" height="2.2" fill="#FFFFFF"/>` },
  PT: { name: "Portugal", stripe: ["#006600", "#FF0000", "#FF0000"], tint: "#FBEEEE",
    svg: `<rect width="12" height="20" fill="#006600"/><rect x="12" width="18" height="20" fill="#FF0000"/><circle cx="12" cy="10" r="3.5" fill="#FFCC00"/>` },
  PY: { name: "Paraguay", stripe: ["#D52B1E", "#FFFFFF", "#0038A8"], tint: "#EEF2FA",
    svg: `<rect width="30" height="6.7" fill="#D52B1E"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#0038A8"/><circle cx="15" cy="10" r="2.2" fill="none" stroke="#0038A8" stroke-width=".6"/>` },
  UZ: { name: "Ouzbékistan", stripe: ["#0099B5", "#FFFFFF", "#1EB53A"], tint: "#EEF7F9",
    svg: `<rect width="30" height="6.7" fill="#0099B5"/><rect y="6.7" width="30" height="6.6" fill="#FFFFFF"/><rect y="13.3" width="30" height="6.7" fill="#1EB53A"/><rect y="6.4" width="30" height=".6" fill="#CE1126"/><rect y="13" width="30" height=".6" fill="#CE1126"/>` },
  LK: { name: "Sri Lanka", stripe: ["#FFBE29", "#8D153A", "#8D153A"], tint: "#F8EEF1",
    svg: `<rect width="30" height="20" fill="#FFBE29"/><rect x="1.5" y="1.5" width="4" height="17" fill="#00534E"/><rect x="5.5" y="1.5" width="4" height="17" fill="#EB7400"/><rect x="11" y="1.5" width="17.5" height="17" fill="#8D153A"/>` },
  ID: { name: "Indonésie", stripe: ["#CE1126", "#FFFFFF", "#FFFFFF"], tint: "#FBEEEE",
    svg: `<rect width="30" height="10" fill="#CE1126"/><rect y="10" width="30" height="10" fill="#FFFFFF"/>` },
  NP: { name: "Népal", stripe: ["#DC143C", "#003893", "#DC143C"], tint: "#FBEEF1",
    svg: `<path d="M8 1L22 10H12L22 19H8z" fill="#DC143C" stroke="#003893" stroke-width="1.2"/>` },
  IL: { name: "Israël", stripe: ["#FFFFFF", "#0038B8", "#FFFFFF"], tint: "#EEF2FB",
    svg: `<rect width="30" height="20" fill="#fff"/><rect y="2" width="30" height="3" fill="#0038B8"/><rect y="15" width="30" height="3" fill="#0038B8"/><g fill="none" stroke="#0038B8" stroke-width="1"><path d="M15 6.3l3.2 5.5h-6.4z"/><path d="M15 13.7l3.2-5.5h-6.4z"/></g>` },
  HK: { name: "Hong Kong", stripe: ["#DE2910", "#FFFFFF", "#DE2910"], tint: "#FBEDEA",
    svg: `<rect width="30" height="20" fill="#DE2910"/><g fill="#fff">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="15" cy="7" rx="1.6" ry="3" transform="rotate(${a} 15 10)"/>`).join("")}</g>` },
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
  TW: { name: "Taïwan", stripe: ["#FE0000", "#000095"], tint: "#FBEDED",
    svg: `<rect width="30" height="20" fill="#FE0000"/><rect width="15" height="10" fill="#000095"/><circle cx="7.5" cy="5" r="2.6" fill="#fff"/>` },
  VN: { name: "Viêt Nam", stripe: ["#DA251D", "#FFFF00"], tint: "#FBEDEC",
    svg: `<rect width="30" height="20" fill="#DA251D"/><path d="M15 4.5l1.6 4.8h5l-4.1 3 1.6 4.8-4.1-3-4.1 3 1.6-4.8-4.1-3h5z" fill="#FFFF00"/>` },
  US: { name: "États-Unis", stripe: ["#B22234", "#FFFFFF", "#3C3B6E"], tint: "#F2F2F8",
    svg: `<rect width="30" height="20" fill="#fff"/><g fill="#B22234">${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect y="${(i * 20 / 13).toFixed(2)}" width="30" height="1.54"/>`).join("")}</g><rect width="12" height="10.77" fill="#3C3B6E"/><g fill="#fff">${[[2, 2], [5, 2], [8, 2], [3.5, 4.2], [6.5, 4.2], [2, 6.4], [5, 6.4], [8, 6.4], [3.5, 8.6], [6.5, 8.6]].map(([x, y]) => `<circle cx="${x + 1}" cy="${y}" r=".55"/>`).join("")}</g>` },
  GB: { name: "Royaume-Uni", stripe: ["#012169", "#FFFFFF", "#C8102E"], tint: "#EEF0F7",
    svg: `<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.4"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#C8102E" stroke-width="3.4"/>` },
  IE: { name: "Irlande", stripe: ["#169B62", "#FFFFFF", "#FF883E"], tint: "#EBF6F0",
    svg: `<rect width="10" height="20" fill="#169B62"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#FF883E"/>` },
  PR: { name: "Porto Rico", stripe: ["#ED0000", "#FFFFFF", "#0050F0"], tint: "#FCEEEE",
    svg: `<rect width="30" height="20" fill="#fff"/><g fill="#ED0000"><rect width="30" height="4"/><rect y="8" width="30" height="4"/><rect y="16" width="30" height="4"/></g><path d="M0 0 15 10 0 20z" fill="#0050F0"/><path d="M5 7.6l.6 1.8h1.9l-1.5 1.1.6 1.8L5 11.2l-1.6 1.1.6-1.8-1.5-1.1h1.9z" fill="#fff"/>` },
  CZ: { name: "Tchéquie", stripe: ["#FFFFFF", "#D7141A", "#11457E"], tint: "#EEF2F8",
    svg: `<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#D7141A"/><path d="M0 0 15 10 0 20z" fill="#11457E"/>` },
  JM: { name: "Jamaïque", stripe: ["#009B3A", "#FED100", "#000000"], tint: "#EEF7EE",
    svg: `<rect width="30" height="20" fill="#009B3A"/><path d="M0 0 13 10 0 20zM30 0 17 10 30 20z" fill="#000"/><path d="M0 0l30 20M30 0L0 20" stroke="#FED100" stroke-width="2.6"/>` },
  CI: { name: "Côte d'Ivoire", stripe: ["#F77F00", "#FFFFFF", "#009E60"], tint: "#FEF3E8",
    svg: `<rect width="10" height="20" fill="#F77F00"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#009E60"/>` },
  AR: { name: "Argentine", stripe: ["#74ACDF", "#FFFFFF", "#74ACDF"], tint: "#EFF5FB",
    svg: `<rect width="30" height="20" fill="#74ACDF"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><circle cx="15" cy="10" r="2" fill="#F6B40E"/>` },
  ES: { name: "Espagne", stripe: ["#AA151B", "#F1BF00", "#AA151B"], tint: "#FCF5E3",
    svg: `<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>` },
  AU: { name: "Australie", stripe: ["#012169", "#FFFFFF", "#E4002B"], tint: "#EEF0F7",
    svg: `<rect width="30" height="20" fill="#012169"/><path d="M0 0l15 10M15 0L0 10" stroke="#fff" stroke-width="2"/><path d="M0 0l15 10M15 0L0 10" stroke="#E4002B" stroke-width=".7"/><path d="M7.5 0v10M0 5h15" stroke="#fff" stroke-width="3"/><path d="M7.5 0v10M0 5h15" stroke="#E4002B" stroke-width="1.7"/><g fill="#fff"><circle cx="7.5" cy="15" r="1.4"/><circle cx="22.5" cy="4" r=".8"/><circle cx="19.5" cy="9" r=".8"/><circle cx="25.5" cy="8" r=".8"/><circle cx="22.5" cy="16" r=".9"/></g>` },
  RU: { name: "Russie", stripe: ["#FFFFFF", "#0039A6", "#D52B1E"], tint: "#F0F2F9",
    svg: `<rect width="30" height="20" fill="#fff"/><rect y="6.7" width="30" height="6.6" fill="#0039A6"/><rect y="13.3" width="30" height="6.7" fill="#D52B1E"/>` },
  IR: { name: "Iran", stripe: ["#239F40", "#FFFFFF", "#DA0000"], tint: "#EEF6F0",
    svg: `<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#239F40"/><rect y="13.33" width="30" height="6.67" fill="#DA0000"/><circle cx="15" cy="10" r="1.8" fill="none" stroke="#DA0000" stroke-width="0.8"/>` },
  TR: { name: "Turquie", stripe: ["#E30A17", "#FFFFFF"], tint: "#FCEDEE",
    svg: `<rect width="30" height="20" fill="#E30A17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#E30A17"/><path d="M17.5 10l-2.9.95 1.8-2.45v3l-1.8-2.45z" fill="#fff" transform="translate(1.2 0)"/>` },
  LB: { name: "Liban", stripe: ["#ED1C24", "#FFFFFF", "#00A651"], tint: "#FCEEEF",
    svg: `<rect width="30" height="20" fill="#ED1C24"/><rect y="5" width="30" height="10" fill="#fff"/><path d="M15 6.2l4 6.4h-3.2v1.4h-1.6v-1.4H11z" fill="#00A651"/>` },
  DE: { name: "Allemagne", stripe: ["#000000", "#DD0000", "#FFCE00"], tint: "#FBF3E6",
    svg: `<rect width="30" height="6.7" fill="#000"/><rect y="6.7" width="30" height="6.6" fill="#DD0000"/><rect y="13.3" width="30" height="6.7" fill="#FFCE00"/>` },
  NG: { name: "Nigeria", stripe: ["#008751", "#FFFFFF", "#008751"], tint: "#EAF5EF",
    svg: `<rect width="30" height="20" fill="#008751"/><rect x="10" width="10" height="20" fill="#fff"/>` },
  GN: { name: "Guinée", stripe: ["#CE1126", "#FCD116", "#009460"], tint: "#FDF6E4",
    svg: `<rect width="10" height="20" fill="#CE1126"/><rect x="10" width="10" height="20" fill="#FCD116"/><rect x="20" width="10" height="20" fill="#009460"/>` },
  GH: { name: "Ghana", stripe: ["#CE1126", "#FCD116", "#006B3F"], tint: "#FDF6E4",
    svg: `<rect width="30" height="6.7" fill="#CE1126"/><rect y="6.7" width="30" height="6.6" fill="#FCD116"/><rect y="13.3" width="30" height="6.7" fill="#006B3F"/><path d="M15 7.2l.75 2.2h2.3l-1.85 1.35.7 2.2L15 11.6l-1.9 1.35.7-2.2-1.85-1.35h2.3z" fill="#000"/>` },
  VE: { name: "Venezuela", stripe: ["#FFCC00", "#00247D", "#CF142B"], tint: "#FDF8E6",
    svg: `<rect width="30" height="6.7" fill="#FFCC00"/><rect y="6.7" width="30" height="6.6" fill="#00247D"/><rect y="13.3" width="30" height="6.7" fill="#CF142B"/><g fill="#fff">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = Math.PI * (0.15 + 0.7 * i / 7); return `<circle cx="${(15 - 4 * Math.cos(a)).toFixed(2)}" cy="${(12 - 3.5 * Math.sin(a)).toFixed(2)}" r=".45"/>`; }).join("")}</g>` },
  EU: { name: "Europe", stripe: ["#003399", "#FFCC00"], tint: "#EEF1F9",
    svg: `<rect width="30" height="20" fill="#003399"/><g fill="#FFCC00">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(15 + 6 * Math.cos(i * Math.PI / 6)).toFixed(2)}" cy="${(10 + 6 * Math.sin(i * Math.PI / 6)).toFixed(2)}" r=".75"/>`).join("")}</g>` },
  HU: { name: "Hongrie", stripe: ["#CD2A3E", "#FFFFFF", "#436F4D"], tint: "#FBEEF0",
    svg: `<rect width="30" height="6.7" fill="#CD2A3E"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#436F4D"/>` },
  NO: { name: "Norvège", stripe: ["#BA0C2F", "#FFFFFF", "#00205B"], tint: "#FBEDF0",
    svg: `<rect width="30" height="20" fill="#BA0C2F"/><rect x="8" width="6" height="20" fill="#fff"/><rect y="7" width="30" height="6" fill="#fff"/><rect x="9.5" width="3" height="20" fill="#00205B"/><rect y="8.5" width="30" height="3" fill="#00205B"/>` },
  SE: { name: "Suède", stripe: ["#006AA7", "#FECC00", "#006AA7"], tint: "#EBF3F9",
    svg: `<rect width="30" height="20" fill="#006AA7"/><rect x="9" width="3.5" height="20" fill="#FECC00"/><rect y="8.25" width="30" height="3.5" fill="#FECC00"/>` },
  CH: { name: "Suisse", stripe: ["#DA291C", "#FFFFFF", "#DA291C"], tint: "#FCEDEC",
    svg: `<rect width="30" height="20" fill="#DA291C"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>` },
  UA: { name: "Ukraine", stripe: ["#0057B7", "#FFD700"], tint: "#EBF2FA",
    svg: `<rect width="30" height="10" fill="#0057B7"/><rect y="10" width="30" height="10" fill="#FFD700"/>` },
  DZ: { name: "Algérie", stripe: ["#006233", "#FFFFFF", "#D21034"], tint: "#EAF4EE",
    svg: `<rect width="15" height="20" fill="#006233"/><rect x="15" width="15" height="20" fill="#fff"/><circle cx="15" cy="10" r="5" fill="#D21034"/><circle cx="16.4" cy="10" r="4" fill="#fff"/><path d="M18.6 10l-2.6.85 1.6-2.2v2.7l-1.6-2.2z" fill="#D21034"/>` },
};

// Drapeau multicolore « international » sans liste précise : un pays par continent.
const INTL_MIX = ["BR", "NG", "IN", "JP", "MX", "IT"];

/** Codes d'une fiche : « IT+US » donne deux pays, « INTL » le mélange par défaut. */
export function countryCodes(code) {
  if (typeof code !== "string") return [];
  if (code === "INTL") return INTL_MIX;
  return code.split("+").filter((c) => Object.prototype.hasOwnProperty.call(COUNTRIES, c));
}

const composites = new Map();
/** Pays connu (jamais une clé héritée comme « constructor ») ; plusieurs pays = drapeau en tranches. */
export const country = (code) => {
  if (typeof code !== "string") return null;
  if (Object.prototype.hasOwnProperty.call(COUNTRIES, code)) return COUNTRIES[code];
  if (composites.has(code)) return composites.get(code);
  const codes = countryCodes(code);
  if (codes.length < 2) return codes.length ? COUNTRIES[codes[0]] : null;
  const w = 30 / codes.length;
  const main = (c) => COUNTRIES[c].stripe.find((x) => x.toUpperCase() !== "#FFFFFF");
  const c = {
    name: code === "INTL" ? "International" : codes.map((k) => COUNTRIES[k].name).join(" · "),
    stripe: codes.map(main),
    tint: "#F7F4EF",
    // Une tranche verticale de chaque drapeau, centrée (preserveAspectRatio « slice »).
    svg: codes.map((k, i) => `<svg x="${(i * w).toFixed(2)}" width="${w.toFixed(2)}" height="20" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">${COUNTRIES[k].svg}</svg>`).join(""),
  };
  composites.set(code, c);
  return c;
};

// Pays gardés pour les filtres mais sans drapeau affiché.
const NO_FLAG = new Set(["US"]);
/** Code à dessiner : « IT+US » devient « IT », « US » seul ne dessine rien. */
export function shownCode(code) {
  if (typeof code !== "string" || code === "INTL") return code === "INTL" ? code : "";
  return code.split("+").filter((c) => !NO_FLAG.has(c)).join("+");
}

/** Pays pour le filtre « Pays » : [code, nom] ; « INTL » = International. */
export function filterCountries(code) {
  if (code === "INTL") return [["INTL", "International"]];
  return countryCodes(code).map((c) => [c, COUNTRIES[c].name]);
}

export function flagSvg(code, cls = "flag") {
  const c = country(shownCode(code));
  if (!c) return "";
  return `<svg class="${cls}" viewBox="0 0 30 20" role="img" aria-label="${esc(c.name)}"><title>${esc(c.name)}</title>${c.svg}<rect width="30" height="20" fill="none" stroke="rgba(31,26,23,.25)"/></svg>`;
}

/** Variables CSS d'une carte : liseré en bandes et teinte de fond. */
export function flagStyle(code) {
  const c = country(shownCode(code));
  if (!c) return "";
  const n = c.stripe.length;
  const stops = c.stripe.map((col, i) => `${col} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(", ");
  return `--flag: linear-gradient(180deg, ${stops}); --flag-tint: ${c.tint};`;
}
