// Sarry's cartoon icons: drawn to match the mascot (thick dark outline, flat
// colored fills, one small badge where icons would look alike).
// The style rules — keep them when adding icons:
//   24 × 24 grid, drawings inside 2.5–21.5
//   outline: {O}, stroke-width 1.6, round ends and corners, on EVERY shape
//   fills only from the palette tokens below (never a raw color)
//   badges (＋ ↑ !) sit bottom-right: a circle r 4 at (17.5, 17.5)
//
// The {X} tokens are swapped for real colors by SarryIcon: full colors
// normally, greys for "off" (a tab that isn't chosen). Dark mode has its own:
// a light mint outline (a dark one disappears on a dark screen), same fills.
export const ICON_COLORS = {
  on: { O: "#1E3A2B", G: "#1F8A50", L: "#BFE6CF", Y: "#F4C542", T: "#E9B872", R: "#E5534B", P: "#7B5CC4", C: "#FFFDF7", W: "#FFFFFF", B: "#1E6FD9" },
  off: { O: "#7D8681", G: "#A9B1AC", L: "#E2E6E3", Y: "#D3D8D4", T: "#D3D8D4", R: "#A9B1AC", P: "#A9B1AC", C: "#F7F8F7", W: "#FFFFFF", B: "#A9B1AC" },
  onDark: { O: "#D7EFE0", G: "#2FA067", L: "#2E5A44", Y: "#F4C542", T: "#D9A562", R: "#EF6B63", P: "#9277D6", C: "#33403A", W: "#FFFFFF", B: "#478DF2" },
  offDark: { O: "#8C9590", G: "#525A56", L: "#3A413D", Y: "#5E6662", T: "#5E6662", R: "#525A56", P: "#525A56", C: "#2C322F", W: "#C9CFCB", B: "#525A56" },
};
export type IconColorKey = keyof typeof ICON_COLORS.on;

// Every shape gets the outline
const S = 'stroke="{O}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

// The cardboard box (add product, restock, low stock) and its corner badge
const BOX =
  `<path d="M4.5 9.5 H19.5 V18.8 a1.7 1.7 0 0 1 -1.7 1.7 H6.2 a1.7 1.7 0 0 1 -1.7-1.7 Z" fill="{T}" ${S}/>` +
  `<rect x="3" y="5" width="18" height="4.5" rx="1.3" fill="{T}" ${S}/>` +
  `<path d="M10 12.5 H14" fill="none" ${S}/>`;
function badge(color: string, inside: string): string {
  return `<circle cx="17.5" cy="17.5" r="4" fill="{${color}}" ${S}/>` + inside;
}
const WHITE_LINE = 'fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

export const CARTOON_ICONS = {
  // ── Tabs ──
  // A sari-sari store: green awning with yellow scallops, cream walls, a door
  home:
    `<rect x="5" y="10" width="14" height="10.5" rx="1" fill="{C}" ${S}/>` +
    `<path d="M10 20.5 V16.5 a2 2 0 0 1 4 0 V20.5" fill="{L}" ${S}/>` +
    `<path d="M3.5 10 L5 4.5 H19 L20.5 10 Z" fill="{G}" ${S}/>` +
    `<path d="M3.5 10 a2.83 2.83 0 0 0 5.67 0 a2.83 2.83 0 0 0 5.67 0 a2.83 2.83 0 0 0 5.66 0 Z" fill="{Y}" ${S}/>`,
  // The listahan: a purple notebook with a cream page and a ₱
  utang:
    `<rect x="4.5" y="3" width="15" height="18" rx="2" fill="{P}" ${S}/>` +
    `<rect x="8" y="5.5" width="9" height="13" rx="1" fill="{C}" ${S}/>` +
    `<path d="M11 16 V8.5 H13 a1.9 1.9 0 0 1 0 3.8 H11 M10 10.4 H15" fill="none" ${S}/>`,
  // A barcode label in a green scan frame, with a red scan line across
  // (what the camera screen looks like; the old scanner gun looked odd)
  scan:
    `<path d="M3.3 7.5 V5.3 a2 2 0 0 1 2-2 H7.5 M16.5 3.3 H18.7 a2 2 0 0 1 2 2 V7.5 M20.7 16.5 V18.7 a2 2 0 0 1 -2 2 H16.5 M7.5 20.7 H5.3 a2 2 0 0 1 -2-2 V16.5" fill="none" stroke="{G}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="5.5" y="6.5" width="13" height="11" rx="1.5" fill="{C}" ${S}/>` +
    `<path d="M8.5 9.5 V14.5 M13.5 9.5 V14.5 M15.5 9.5 V14.5" fill="none" stroke="{O}" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M10.8 9.5 V14.5" fill="none" stroke="{O}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M4.5 12 H19.5" fill="none" stroke="{R}" stroke-width="1.6" stroke-linecap="round"/>`,
  // Bars going up: yellow, light green, green
  report:
    `<rect x="4.5" y="12.5" width="4" height="8" rx="1" fill="{Y}" ${S}/>` +
    `<rect x="10" y="8.5" width="4" height="12" rx="1" fill="{L}" ${S}/>` +
    `<rect x="15.5" y="4" width="4" height="16.5" rx="1" fill="{G}" ${S}/>`,
  // Three round dots
  more:
    `<circle cx="5.5" cy="12" r="2.3" fill="{G}" ${S}/>` +
    `<circle cx="12" cy="12" r="2.3" fill="{Y}" ${S}/>` +
    `<circle cx="18.5" cy="12" r="2.3" fill="{G}" ${S}/>`,

  // ── Stock: the same box, a different badge ──
  "add-product": BOX + badge("G", `<path d="M17.5 15.6 V19.4 M15.6 17.5 H19.4" ${WHITE_LINE}/>`),
  // A delivery truck: Restock = what arrived. (Add item, Restock and Low stock
  // were the same box with a tiny badge, too alike side by side on Home.)
  restock:
    `<rect x="2.5" y="6.5" width="11.5" height="10" rx="1.4" fill="{T}" ${S}/>` +
    `<path d="M14 10 H17.8 L21.5 13.6 V16.5 H14 Z" fill="{L}" ${S}/>` +
    `<circle cx="7" cy="17.8" r="1.9" fill="{O}" ${S}/><circle cx="17.2" cy="17.8" r="1.9" fill="{O}" ${S}/>`,
  // A pale, nearly empty box with a red mark
  "low-stock": BOX.split("{T}").join("{C}") + badge("R", `<path d="M17.5 15.4 V17.8 M17.5 19.6 V19.65" ${WHITE_LINE}/>`),
  // A yellow price tag with a ₱
  "price-check":
    `<path d="M3.5 12.4 V5 a1.5 1.5 0 0 1 1.5-1.5 H12.4 L20.5 11.6 a1.6 1.6 0 0 1 0 2.2 L13.8 20.5 a1.6 1.6 0 0 1 -2.2 0 Z" fill="{Y}" ${S}/>` +
    `<circle cx="7.8" cy="7.8" r="1.5" fill="{C}" ${S}/>` +
    `<path d="M12 16.2 V10.2 H13.6 a1.6 1.6 0 0 1 0 3.2 H12 M11 11.8 H15.3" fill="none" ${S}/>`,
  // A light-green cart with a ＋ badge
  sell:
    `<path d="M2.8 4 H5 L5.8 7.5 H20.5 L18.9 14.6 a1.5 1.5 0 0 1 -1.5 1.2 H8.6 a1.5 1.5 0 0 1 -1.5-1.2 L5.8 7.5" fill="{L}" ${S}/>` +
    `<circle cx="9.2" cy="19.6" r="1.4" fill="{O}" ${S}/><circle cx="16.4" cy="19.6" r="1.4" fill="{O}" ${S}/>` +
    `<path d="M13 9.3 V13.7 M10.8 11.5 H15.2" fill="none" ${S}/>`,

  // ── Money ──
  // A green wallet with a gold coin
  // A green bill: money coming in (Bayad)
  cash:
    `<rect x="2.5" y="6.5" width="19" height="11" rx="2" fill="{L}" ${S}/>` +
    `<circle cx="12" cy="12" r="3" fill="{C}" ${S}/>` +
    `<path d="M6 10 V10.05 M18 14 V14.05" fill="none" ${S}/>`,
  expenses:
    `<rect x="3" y="7" width="18" height="13" rx="2.3" fill="{G}" ${S}/>` +
    `<path d="M5.5 7 L15.5 3.8 a1 1 0 0 1 1.3 .9 V7" fill="{L}" ${S}/>` +
    `<rect x="14" y="11" width="7" height="5" rx="1.5" fill="{L}" ${S}/>` +
    `<circle cx="16.5" cy="13.5" r="1.1" fill="{Y}" ${S}/>`,
  // A cream receipt with a zigzag bottom
  receipts:
    `<path d="M5.5 3.5 H18.5 V20.5 L16.3 19 L14.2 20.5 L12 19 L9.8 20.5 L7.7 19 L5.5 20.5 Z" fill="{C}" ${S}/>` +
    `<path d="M8.5 8 H15.5 M8.5 11.5 H15.5 M8.5 15 H12" fill="none" ${S}/>`,
  // A gold moon and a star
  "close-day":
    `<path d="M12.5 4 A8 8 0 1 0 20 14.5 A6.5 6.5 0 0 1 12.5 4 Z" fill="{Y}" ${S}/>` +
    `<path d="M19.4 2.2 L19.95 3.65 L21.4 4.2 L19.95 4.75 L19.4 6.2 L18.85 4.75 L17.4 4.2 L18.85 3.65 Z" fill="{Y}" ${S}/>`,

  // ── People ──
  // The bayong: a yellow woven bag with green weave
  "shopping-list":
    `<path d="M8.5 9 V7.5 a3.5 3.5 0 0 1 7 0 V9" fill="none" ${S}/>` +
    `<path d="M4 9 H20 L18.6 18.8 a2 2 0 0 1 -2 1.7 H7.4 a2 2 0 0 1 -2-1.7 Z" fill="{Y}" ${S}/>` +
    `<path d="M6.5 13 L8.5 15.5 L10.5 13 L12.5 15.5 L14.5 13 L16.5 15.5" fill="none" stroke="{G}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  // A light-green chat bubble with three dots
  remind:
    `<path d="M6 4.5 H18 a2.5 2.5 0 0 1 2.5 2.5 V14 a2.5 2.5 0 0 1 -2.5 2.5 H11 L7 20 V16.5 H6 a2.5 2.5 0 0 1 -2.5-2.5 V7 A2.5 2.5 0 0 1 6 4.5 Z" fill="{L}" ${S}/>` +
    `<circle cx="8.5" cy="10.5" r="1" fill="{O}"/><circle cx="12" cy="10.5" r="1" fill="{O}"/><circle cx="15.5" cy="10.5" r="1" fill="{O}"/>`,

  // ── The app ──
  // A gold bell
  alerts:
    `<path d="M6 16.5 V11 a6 6 0 0 1 12 0 V16.5 L19.5 18.5 H4.5 Z" fill="{Y}" ${S}/>` +
    `<path d="M10 20.5 a2.1 2.1 0 0 0 4 0 Z" fill="{O}" ${S}/>`,
  // A magnifying glass with a green handle
  search:
    `<path d="M15.2 15.2 L20 20" fill="none" stroke="{O}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M15.2 15.2 L20 20" fill="none" stroke="{G}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<circle cx="10.5" cy="10.5" r="6" fill="{L}" ${S}/>`,
  // Two sliders with yellow and green knobs
  settings:
    `<path d="M4 7.5 H20 M4 16.5 H20" fill="none" ${S}/>` +
    `<circle cx="14" cy="7.5" r="2.6" fill="{Y}" ${S}/><circle cx="9" cy="16.5" r="2.6" fill="{G}" ${S}/>`,
  // A cream cloud with a green arrow
  backup:
    `<path d="M7 19 H17.5 a3.5 3.5 0 0 0 .3-6.98 A5.5 5.5 0 0 0 7.1 11.03 A4 4 0 0 0 7 19 Z" fill="{C}" ${S}/>` +
    `<path d="M12 16.5 V11.5 M9.8 13.7 L12 11.5 L14.2 13.7" fill="none" stroke="{G}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  // A gold padlock
  "pin-lock":
    `<path d="M8 10.5 V8 a4 4 0 0 1 8 0 V10.5" fill="none" ${S}/>` +
    `<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="{Y}" ${S}/>` +
    `<path d="M12 14.5 V16.5" fill="none" ${S}/>`,

  // ── More screen ──
  // A clock (Transactions: everything that happened)
  history:
    `<circle cx="12" cy="12" r="8.5" fill="{L}" ${S}/>` +
    `<path d="M12 7.5 V12 L15 14" fill="none" ${S}/>`,
  // A light bulb (Insights)
  insights:
    `<path d="M12 3 a6 6 0 0 0 -3.5 10.9 V16 H15.5 V13.9 A6 6 0 0 0 12 3 Z" fill="{Y}" ${S}/>` +
    `<rect x="9" y="16" width="6" height="3.5" rx="1" fill="{L}" ${S}/>` +
    `<path d="M3.5 9 H2.5 M21.5 9 H20.5 M5 3.5 L4.3 2.8 M19 3.5 L19.7 2.8" fill="none" ${S}/>`,
  // The box, put away (Removed products)
  archive: BOX + badge("Y", `<path d="M15.8 17.5 H19.2" fill="none" ${S}/>`),
  // A QR code with green corner squares (GCash / Maya QR)
  qr:
    `<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" fill="{C}" ${S}/>` +
    `<rect x="6.2" y="6.2" width="4.3" height="4.3" rx=".8" fill="{G}" ${S}/>` +
    `<rect x="13.5" y="6.2" width="4.3" height="4.3" rx=".8" fill="{G}" ${S}/>` +
    `<rect x="6.2" y="13.5" width="4.3" height="4.3" rx=".8" fill="{G}" ${S}/>` +
    `<path d="M14 14 H15.3 M17.3 14 H17.8 M14 17.6 H17.8" fill="none" ${S}/>`,
  // A cash register (Counter Mode)
  counter:
    `<rect x="6.5" y="3.5" width="8" height="5" rx="1" fill="{Y}" ${S}/>` +
    `<path d="M4.5 10.5 H19.5 L20.5 17 H3.5 Z" fill="{G}" ${S}/>` +
    `<rect x="3" y="17" width="18" height="3.8" rx="1" fill="{L}" ${S}/>` +
    `<path d="M10.5 8.5 V10.5 M11 19 H13" fill="none" ${S}/>`,
  // An open book (Essentials: the list of well-known products)
  essentials:
    `<path d="M12 6.5 C9.5 4.8 6.5 4.5 3.5 5 V18.5 C6.5 18 9.5 18.3 12 20 C14.5 18.3 17.5 18 20.5 18.5 V5 C17.5 4.5 14.5 4.8 12 6.5 Z" fill="{C}" ${S}/>` +
    `<path d="M12 6.5 V20 M6 9 H9.5 M6 12 H9.5 M14.5 9 H18" fill="none" ${S}/>`,
  // Four product cards (the Catalogue: all products with pictures)
  catalogue:
    `<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8" fill="{Y}" ${S}/>` +
    `<rect x="13" y="3.5" width="7.5" height="7.5" rx="1.8" fill="{G}" ${S}/>` +
    `<rect x="3.5" y="13" width="7.5" height="7.5" rx="1.8" fill="{L}" ${S}/>` +
    `<rect x="13" y="13" width="7.5" height="7.5" rx="1.8" fill="{T}" ${S}/>`,
  // A flame: red outside, yellow inside (the selling streak)
  streak:
    `<path d="M12 2.8 C13.6 6.2 18 8.3 18 14 A6 6 0 0 1 6 14 C6 10.8 7.8 9 8.9 7.7 C9.2 9.6 10 10.6 11.2 11 C10.7 7.9 11.1 5 12 2.8 Z" fill="{R}" ${S}/>` +
    `<path d="M12 12.2 C13.5 13.4 14.6 14.6 14.6 16.2 A2.6 2.6 0 0 1 9.4 16.2 C9.4 14.6 10.6 13.4 12 12.2 Z" fill="{Y}" ${S}/>`,

  // ── Settings ──
  // A gold star (1-tap staples / Quick sell)
  star:
    `<path d="M12 3 L14.6 8.5 L20.5 9.2 L16.1 13.2 L17.3 19.1 L12 16.1 L6.7 19.1 L7.9 13.2 L3.5 9.2 L9.4 8.5 Z" fill="{Y}" ${S}/>`,
  // A sun (light theme)
  sun:
    `<circle cx="12" cy="12" r="4.5" fill="{Y}" ${S}/>` +
    `<path d="M12 2.8 V4.6 M12 19.4 V21.2 M2.8 12 H4.6 M19.4 12 H21.2 M5.5 5.5 L6.8 6.8 M17.2 17.2 L18.5 18.5 M18.5 5.5 L17.2 6.8 M6.8 17.2 L5.5 18.5" fill="none" ${S}/>`,
  // A phone (same as the phone's setting)
  phone:
    `<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.5" fill="{G}" ${S}/>` +
    `<rect x="8.5" y="5.5" width="7" height="11" rx="1" fill="{C}" ${S}/>` +
    `<path d="M11 18.8 H13" fill="none" ${S}/>`,
  // Two speech bubbles (language)
  language:
    `<path d="M4 4 H13 a1.5 1.5 0 0 1 1.5 1.5 V10.5 a1.5 1.5 0 0 1 -1.5 1.5 H8 L5.2 14.5 V12 H4 a1.5 1.5 0 0 1 -1.5-1.5 V5.5 A1.5 1.5 0 0 1 4 4 Z" fill="{G}" ${S}/>` +
    `<path d="M11.5 10 H20 a1.5 1.5 0 0 1 1.5 1.5 V16.5 a1.5 1.5 0 0 1 -1.5 1.5 H19 V20.5 L16.2 18 H11.5 a1.5 1.5 0 0 1 -1.5-1.5 V11.5 A1.5 1.5 0 0 1 11.5 10 Z" fill="{Y}" ${S}/>` +
    `<path d="M5.8 9.5 L7.7 6.2 L9.7 9.5 M6.5 8.4 H8.9" fill="none" ${S}/>`,
  // A big A and a small a (text size)
  "text-size":
    `<rect x="2.8" y="3.5" width="18.4" height="17" rx="2.5" fill="{C}" ${S}/>` +
    `<path d="M5.5 17 L9.2 7 L12.9 17 M6.9 13.4 H11.5" fill="none" ${S}/>` +
    `<path d="M14.5 17 L16.6 11.5 L18.7 17 M15.3 15.2 H17.9" fill="none" stroke="{G}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  // A clipboard with ticks (the setup guide)
  checklist:
    `<rect x="4.5" y="4" width="15" height="17" rx="2" fill="{C}" ${S}/>` +
    `<rect x="8.5" y="2.6" width="7" height="3" rx="1" fill="{Y}" ${S}/>` +
    `<path d="M7.5 10 L8.6 11.1 L10.6 9 M7.5 15 L8.6 16.1 L10.6 14" fill="none" stroke="{G}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M13 10 H16.5 M13 15 H16.5" fill="none" ${S}/>`,
  // A little flag (the feature tour)
  tour:
    `<path d="M6 21 V3.5" fill="none" ${S}/>` +
    `<path d="M6 4 H17.5 L15.2 7.8 L17.5 11.6 H6 Z" fill="{G}" ${S}/>`,
  // A camera (product photos)
  camera:
    `<path d="M3.5 8.5 a2 2 0 0 1 2-2 H8 L9.5 4.5 H14.5 L16 6.5 H18.5 a2 2 0 0 1 2 2 V17.5 a2 2 0 0 1 -2 2 H5.5 a2 2 0 0 1 -2-2 Z" fill="{G}" ${S}/>` +
    `<circle cx="12" cy="13" r="3.8" fill="{L}" ${S}/>` +
    `<circle cx="17.3" cy="9.3" r=".9" fill="{Y}"/>`,
  // A red ladybug (Error log: the problems the app wrote down)
  bug:
    `<path d="M10.5 4.6 L9 2.8 M13.5 4.6 L15 2.8" fill="none" ${S}/>` +
    `<circle cx="12" cy="6.8" r="2.8" fill="{O}" ${S}/>` +
    `<ellipse cx="12" cy="14" rx="6.5" ry="7" fill="{R}" ${S}/>` +
    `<path d="M12 7.5 V20.8" fill="none" ${S}/>` +
    `<circle cx="9.3" cy="12.3" r="1" fill="{O}"/><circle cx="14.7" cy="12.3" r="1" fill="{O}"/>` +
    `<circle cx="9.6" cy="16.6" r="1" fill="{O}"/><circle cx="14.4" cy="16.6" r="1" fill="{O}"/>`,
  // A speed gauge on a green stand (Speed test)
  speed:
    `<path d="M3.5 16 a8.5 8.5 0 0 1 17 0 Z" fill="{C}" ${S}/>` +
    `<rect x="3.5" y="16" width="17" height="3.5" rx="1.2" fill="{G}" ${S}/>` +
    `<path d="M6.5 16 A5.5 5.5 0 0 1 12 10.5" fill="none" stroke="{G}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M15.9 12.1 A5.5 5.5 0 0 1 17.5 16" fill="none" stroke="{R}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M12 16 L15 12.5" fill="none" ${S}/>` +
    `<circle cx="12" cy="16" r="1.3" fill="{O}" ${S}/>`,
  // A calendar page (promise to pay)
  calendar:
    `<rect x="3.5" y="5" width="17" height="15.5" rx="2.2" fill="{C}" ${S}/>` +
    `<path d="M3.5 7.2 a2.2 2.2 0 0 1 2.2-2.2 H18.3 a2.2 2.2 0 0 1 2.2 2.2 V10 H3.5 Z" fill="{R}" ${S}/>` +
    `<path d="M8 3 V6.5 M16 3 V6.5" fill="none" ${S}/>` +
    `<rect x="12.8" y="13" width="4" height="4" rx=".8" fill="{Y}" ${S}/>`,
  // Expired: the same calendar, light green top, with the red "!" badge of
  // Low stock (the product screen's "Pull out expired" tile)
  expired:
    `<rect x="3.5" y="5" width="17" height="15.5" rx="2.2" fill="{C}" ${S}/>` +
    `<path d="M3.5 7.2 a2.2 2.2 0 0 1 2.2-2.2 H18.3 a2.2 2.2 0 0 1 2.2 2.2 V10 H3.5 Z" fill="{L}" ${S}/>` +
    `<path d="M8 3 V6.5 M16 3 V6.5" fill="none" ${S}/>` +
    `<rect x="6.5" y="13" width="4" height="4" rx=".8" fill="{Y}" ${S}/>` +
    badge("R", `<path d="M17.5 15.4 V17.8 M17.5 19.6 V19.65" ${WHITE_LINE}/>`),

  // ── Product categories (a product without a photo) ──
  // A green soft-drink bottle with a red cap and a cream label
  "cat-drinks":
    `<path d="M10 4 H14 V6.5 L15.8 9.5 V19.3 a1.7 1.7 0 0 1 -1.7 1.7 H9.9 a1.7 1.7 0 0 1 -1.7-1.7 V9.5 L10 6.5 Z" fill="{G}" ${S}/>` +
    `<rect x="9.6" y="2.6" width="4.8" height="2" rx=".7" fill="{R}" ${S}/>` +
    `<rect x="8.2" y="12.5" width="7.6" height="4" fill="{C}" ${S}/>`,
  // A yellow chip bag with crimped ends and a red logo
  "cat-snacks":
    `<path d="M6 3.5 H18 L16.8 12 L18 20.5 H6 L7.2 12 Z" fill="{Y}" ${S}/>` +
    `<path d="M6.3 5.8 H17.7 M6.3 18.2 H17.7" fill="none" ${S}/>` +
    `<circle cx="12" cy="12" r="2.6" fill="{R}" ${S}/>`,
  // A bowl of yellow noodles with chopsticks
  "cat-noodles":
    `<path d="M13.5 9 L20 3.5 M15.5 10 L21 5.5" fill="none" ${S}/>` +
    `<path d="M6.5 12 Q7.5 7.5 8.8 12 Q10 7.5 11.2 12 Q12.4 7.5 13.6 12 Q14.8 7.5 16 12 Q17 8.5 17.5 12" fill="{Y}" ${S}/>` +
    `<path d="M3.5 12 H20.5 A8.5 8.5 0 0 1 3.5 12 Z" fill="{C}" ${S}/>` +
    `<path d="M7 16 H17" fill="none" stroke="{R}" stroke-width="1.6" stroke-linecap="round"/>`,
  // A red can with a cream label
  "cat-canned":
    `<rect x="6" y="5" width="12" height="15.5" rx="2" fill="{R}" ${S}/>` +
    `<rect x="6" y="9.5" width="12" height="6.5" fill="{C}" ${S}/>` +
    `<ellipse cx="12" cy="5" rx="6" ry="1.8" fill="{C}" ${S}/>` +
    `<circle cx="12" cy="12.75" r="1.5" fill="{G}" ${S}/>`,
  // A green bowl with a heap of white rice
  "cat-rice":
    `<path d="M5.5 12 A6.5 5.5 0 0 1 18.5 12 Z" fill="{C}" ${S}/>` +
    `<path d="M3.5 12 H20.5 A8.5 8.5 0 0 1 3.5 12 Z" fill="{G}" ${S}/>` +
    `<path d="M9.5 9.5 H9.51 M12.5 8.3 H12.51 M14.8 10 H14.81 M11.5 10.5 H11.51" fill="none" ${S}/>`,
  // A red sauce bottle with a green cap and a cream label
  "cat-condiments":
    `<path d="M10.5 4.5 H13.5 V7 a3 3 0 0 1 3 3 V19.3 a1.7 1.7 0 0 1 -1.7 1.7 H9.2 a1.7 1.7 0 0 1 -1.7-1.7 V10 a3 3 0 0 1 3-3 Z" fill="{R}" ${S}/>` +
    `<rect x="10" y="2.6" width="4" height="2.2" rx=".7" fill="{G}" ${S}/>` +
    `<rect x="7.5" y="12.5" width="9" height="4.5" fill="{C}" ${S}/>`,
  // A cream mug of coffee with steam
  "cat-coffee":
    `<path d="M8.5 7 Q7.5 5.5 8.5 4 M12 7 Q11 5.5 12 4" fill="none" ${S}/>` +
    `<path d="M16 11 H17.3 a2.4 2.4 0 0 1 0 4.8 H16" fill="none" ${S}/>` +
    `<path d="M4.5 9 H16 V17.5 a3 3 0 0 1 -3 3 H7.5 a3 3 0 0 1 -3-3 Z" fill="{C}" ${S}/>` +
    `<path d="M4.5 9 H16 V11.5 H4.5 Z" fill="{T}" ${S}/>`,
  // A spray bottle (cleaning)
  "cat-household":
    `<path d="M15 5 H18.5" fill="none" ${S}/>` +
    `<rect x="8.5" y="3" width="6.5" height="4" rx="1.2" fill="{G}" ${S}/>` +
    `<rect x="10.2" y="7" width="3" height="2.5" fill="{C}" ${S}/>` +
    `<rect x="7" y="9.5" width="9.5" height="11" rx="2.2" fill="{L}" ${S}/>` +
    `<path d="M10 13 V17" fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round"/>`,
  // A bar of soap with bubbles
  "cat-personal":
    `<circle cx="16.5" cy="6.5" r="2.6" fill="{C}" ${S}/>` +
    `<circle cx="11.5" cy="5" r="1.4" fill="{C}" ${S}/>` +
    `<circle cx="20" cy="10.5" r="1.5" fill="{C}" ${S}/>` +
    `<rect x="3" y="10.5" width="15" height="9" rx="3.5" fill="{L}" ${S}/>` +
    `<path d="M6.5 13.5 H10" fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round"/>`,
  // A brown paper bag (pandesal, loose items by the piece)
  "cat-loose":
    `<path d="M6 4.5 L7.5 6 L9 4.5 L10.5 6 L12 4.5 L13.5 6 L15 4.5 L16.5 6 L18 4.5 V19 a1.5 1.5 0 0 1 -1.5 1.5 H7.5 A1.5 1.5 0 0 1 6 19 Z" fill="{T}" ${S}/>` +
    `<path d="M9 11.5 a3 2.5 0 0 1 6 0 Z" fill="{Y}" ${S}/>` +
    `<path d="M9 15 H15" fill="none" ${S}/>`,
  // ── Wallets (GCash & load screen). Our own drawings, NOT the companies' logos ──
  // GCash: a blue coin with a cream face and a ₱
  "wallet-gcash":
    `<circle cx="12" cy="12" r="8.8" fill="{B}" ${S}/>` +
    `<circle cx="12" cy="12" r="5.6" fill="{C}" ${S}/>` +
    `<path d="M10.6 15.6 V8.6 H12.7 a1.9 1.9 0 0 1 0 3.8 H10.6 M9.6 10.4 H14.2" fill="none" ${S}/>`,
  // Maya: a green wallet with a cream bill peeking out and a clasp
  "wallet-maya":
    `<path d="M6 9 V6 a1 1 0 0 1 1-1 H17 a1 1 0 0 1 1 1 V9" fill="{C}" ${S}/>` +
    `<rect x="3.5" y="8.5" width="17" height="11.5" rx="2.5" fill="{G}" ${S}/>` +
    `<rect x="14.5" y="12.5" width="6.5" height="4" rx="1.5" fill="{L}" ${S}/>` +
    `<circle cx="17.2" cy="14.5" r="0.9" fill="{Y}" ${S}/>`,
  // GoTyme: a purple bank card with a stripe and a cream chip
  "wallet-gotyme":
    `<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="{P}" ${S}/>` +
    `<path d="M3 10 H21" fill="none" ${S}/>` +
    `<rect x="6" y="13" width="5" height="3" rx="1" fill="{C}" ${S}/>`,
  // ShopeePay: a yellow shopping bag with a handle and a cream coin
  "wallet-shopeepay":
    `<path d="M8.5 8.5 V7 a3.5 3.5 0 0 1 7 0 V8.5" fill="none" ${S}/>` +
    `<path d="M5.5 8.5 H18.5 L19.5 19 a1.5 1.5 0 0 1 -1.5 1.6 H6 A1.5 1.5 0 0 1 4.5 19 Z" fill="{Y}" ${S}/>` +
    `<circle cx="12" cy="14.2" r="2.6" fill="{C}" ${S}/>`,
  // Coins.ph: two stacked blue coins
  "wallet-coins":
    `<ellipse cx="12" cy="16" rx="7" ry="3.2" fill="{B}" ${S}/>` +
    `<path d="M5 16 V12 M19 16 V12" fill="none" ${S}/>` +
    `<ellipse cx="12" cy="12" rx="7" ry="3.2" fill="{B}" ${S}/>` +
    `<ellipse cx="12" cy="8" rx="7" ry="3.2" fill="{C}" ${S}/>`,
  // GrabPay: a green map pin with a cream dot
  "wallet-grabpay":
    `<path d="M12 21 C7 15.5 5.5 12.8 5.5 9.7 a6.5 6.5 0 0 1 13 0 C18.5 12.8 17 15.5 12 21 Z" fill="{G}" ${S}/>` +
    `<circle cx="12" cy="9.7" r="2.4" fill="{C}" ${S}/>`,
  // Own-named wallet: a tan purse with a flap and a clasp (any bank or wallet the owner adds)
  "wallet-custom":
    `<rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="{T}" ${S}/>` +
    `<path d="M3.5 11 H20.5" fill="none" ${S}/>` +
    `<circle cx="12" cy="15.5" r="1.3" fill="{Y}" ${S}/>`,
  // Globe: a purple globe with a meridian and an equator
  "load-globe":
    `<circle cx="12" cy="12" r="8.8" fill="{P}" ${S}/>` +
    `<ellipse cx="12" cy="12" rx="3.6" ry="8.8" fill="none" ${S}/>` +
    `<path d="M3.4 12 H20.6" fill="none" ${S}/>`,
  // Smart: a yellow SIM card with a cut corner and a cream chip
  "load-smart":
    `<path d="M6 3.5 H14.5 L19.5 8.5 V19 a1.5 1.5 0 0 1 -1.5 1.5 H6 a1.5 1.5 0 0 1 -1.5-1.5 V5 a1.5 1.5 0 0 1 1.5-1.5 Z" fill="{Y}" ${S}/>` +
    `<rect x="8" y="11" width="8" height="6.5" rx="1.4" fill="{C}" ${S}/>` +
    `<path d="M8 14.2 H16 M12 11 V17.5" fill="none" stroke="{O}" stroke-width="1" stroke-linecap="round"/>`,
  // DITO: a red tower with a cream lamp, sending signal both ways
  "load-dito":
    `<path d="M12 9.5 L8 20.5 H16 Z" fill="{R}" ${S}/>` +
    `<path d="M9.7 15.5 H14.3" fill="none" ${S}/>` +
    `<circle cx="12" cy="6.5" r="2" fill="{C}" ${S}/>` +
    `<path d="M7.6 4 a6 6 0 0 0 0 5 M16.4 4 a6 6 0 0 1 0 5" fill="none" ${S}/>`,
} as const;

export type CartoonIconName = keyof typeof CARTOON_ICONS;
