// Sarry's v2 flat-layered icons (reviewed in Figma: "Sarry — Icon Assets").
// Style rules — keep them when adding icons:
//   24 × 24 grid, 2px optical padding (live area 2–22)
//   zero dark outlines — depth comes from 2–3 flat layered tones + white cutouts
//   fills/strokes only from the palette tokens below (never a raw color)
//   badges (+, !, -) sit bottom-right: circle r=4 at (18, 18) with white halo r=5
//
// The {X} tokens are swapped for real colors by SarryIcon: full colors
// normally, muted greys for "off" (unselected tab), and dark-mode tokens
// when theme === "dark".
export const ICON_COLORS = {
  on: {
    G: "#1B7F4B",
    GD: "#0F5C35",
    GS: "#C6E7D3",
    Y: "#F6B93B",
    YD: "#D4941A",
    W: "#FFFFFF",
    S: "#F8F5EF",
    SD: "#DCD7CC",
    O: "#E8710A",
    OD: "#B85605",
    R: "#D93636",
    RD: "#A82424",
    P: "#7B3FB8",
    PD: "#5B2696",
    B: "#1E6FD9",
    BD: "#1450A3",
  },
  off: {
    G: "#8F9893",
    GD: "#C9D0CC",
    GS: "#C9D0CC",
    Y: "#C9D0CC",
    YD: "#8F9893",
    W: "#FFFFFF",
    S: "#F8F5EF",
    SD: "#C9D0CC",
    O: "#8F9893",
    OD: "#C9D0CC",
    R: "#8F9893",
    RD: "#C9D0CC",
    P: "#8F9893",
    PD: "#C9D0CC",
    B: "#8F9893",
    BD: "#C9D0CC",
  },
  onDark: {
    G: "#2FA067",
    GD: "#145A37",
    GS: "#25513B",
    Y: "#F8C863",
    YD: "#C9932B",
    W: "#FFFFFF",
    S: "#33403A",
    SD: "#4A5952",
    O: "#F39243",
    OD: "#C76F24",
    R: "#E55B5B",
    RD: "#B83E35",
    P: "#A86CE4",
    PD: "#5E2F94",
    B: "#478DF2",
    BD: "#2B68C4",
  },
  offDark: {
    G: "#6B7470",
    GD: "#3E4542",
    GS: "#3E4542",
    Y: "#3E4542",
    YD: "#6B7470",
    W: "#262A28",
    S: "#33403A",
    SD: "#3E4542",
    O: "#6B7470",
    OD: "#3E4542",
    R: "#6B7470",
    RD: "#3E4542",
    P: "#6B7470",
    PD: "#3E4542",
    B: "#6B7470",
    BD: "#3E4542",
  },
};
export type IconColorKey = keyof typeof ICON_COLORS.on;

// Shared flat cardboard box (orange body, deep orange lid, yellow tape)
const FLAT_BOX =
  `<rect x="3" y="9" width="18" height="12" rx="2.5" fill="{O}"/>` +
  `<rect x="2" y="4" width="20" height="5.5" rx="2" fill="{OD}"/>` +
  `<rect x="9.5" y="4" width="5" height="8" rx="1" fill="{Y}"/>`;

function badge(color: IconColorKey, inside: string): string {
  return (
    `<circle cx="18" cy="18" r="5" fill="{W}"/>` +
    `<circle cx="18" cy="18" r="4" fill="{${color}}"/>` +
    inside
  );
}

export const CARTOON_ICONS = {
  // ── Tabs ──
  // Sari-sari storefront with deep-green awning, yellow scallops, white doorway
  home:
    `<rect x="4" y="10" width="16" height="11" rx="2.5" fill="{G}"/>` +
    `<path d="M9.5 21V15.8C9.5 14.5 10.6 13.5 12 13.5C13.4 13.5 14.5 14.5 14.5 15.8V21H9.5Z" fill="{W}"/>` +
    `<path d="M2.5 9.2L4.2 3.8C4.5 3 5.2 2.5 6.1 2.5H17.9C18.8 2.5 19.5 3 19.8 3.8L21.5 9.2C21.7 9.9 21.2 10.6 20.5 10.6H3.5C2.8 10.6 2.3 9.9 2.5 9.2Z" fill="{GD}"/>` +
    `<circle cx="6.2" cy="10.2" r="2.2" fill="{Y}"/>` +
    `<circle cx="12" cy="10.2" r="2.2" fill="{Y}"/>` +
    `<circle cx="17.8" cy="10.2" r="2.2" fill="{Y}"/>` +
    `<rect x="4" y="8.2" width="16" height="2.2" fill="{Y}"/>`,

  // Listahan notebook: purple cover, deep spine, yellow bookmark, white ₱
  utang:
    `<rect x="4" y="2.5" width="16" height="19" rx="3" fill="{P}"/>` +
    `<path d="M4 5.5C4 3.8 5.3 2.5 7 2.5H8.5V21.5H7C5.3 21.5 4 20.2 4 18.5V5.5Z" fill="{PD}"/>` +
    `<path d="M15 2.5H18V7.2L16.5 6L15 7.2V2.5Z" fill="{Y}"/>` +
    `<path d="M11.5 16.5V9H14.2C15.5 9 16.4 9.8 16.4 11C16.4 12.2 15.5 13 14.2 13H11.5M10.3 10.6H16.8" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Barcode label in a green viewfinder frame with red laser scan line
  scan:
    `<path d="M3 7.5V5C3 3.9 3.9 3 5 3H7.5M16.5 3H19C20.1 3 21 3.9 21 5V7.5M21 16.5V19C21 20.1 20.1 21 19 21H16.5M7.5 21H5C3.9 21 3 20.1 3 19V16.5" fill="none" stroke="{G}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="6" y="6.5" width="12" height="11" rx="2" fill="{GS}"/>` +
    `<rect x="8" y="8.5" width="1.6" height="7" rx="0.8" fill="{GD}"/>` +
    `<rect x="10.6" y="8.5" width="2.4" height="7" rx="0.8" fill="{GD}"/>` +
    `<rect x="14.2" y="8.5" width="1.8" height="7" rx="0.8" fill="{GD}"/>` +
    `<rect x="3.5" y="11" width="17" height="2" rx="1" fill="{R}"/>`,

  // Ascending bar chart: yellow, soft mint, primary green + trend arrow
  report:
    `<rect x="3" y="13" width="4.8" height="8.5" rx="1.6" fill="{Y}"/>` +
    `<rect x="9.6" y="8.5" width="4.8" height="13" rx="1.6" fill="{GS}"/>` +
    `<rect x="16.2" y="4" width="4.8" height="17.5" rx="1.6" fill="{G}"/>` +
    `<path d="M4.5 9.5L10.5 5.2L12.5 5.2" fill="none" stroke="{GD}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M10.5 3.2L13 5.2L10.5 7.2Z" fill="{GD}"/>`,

  // Three balanced horizontal dots
  more:
    `<circle cx="5.2" cy="12" r="2.7" fill="{G}"/>` +
    `<circle cx="12" cy="12" r="2.7" fill="{Y}"/>` +
    `<circle cx="18.8" cy="12" r="2.7" fill="{GD}"/>`,

  // ── Store & Sales ──
  // Green flat shopping cart with yellow wheels and white +
  sell:
    `<path d="M2.5 4.5H5.2L7 14.5C7.2 15.5 8 16.2 9 16.2H17.8" fill="none" stroke="{GD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M5.6 7H20.8C21.5 7 22 7.7 21.8 8.3L20.3 14.2C20 15.1 19.2 15.8 18.2 15.8H8.4C7.4 15.8 6.6 15.1 6.4 14.1L5.6 7Z" fill="{G}"/>` +
    `<path d="M13.6 9.2V13.6M11.4 11.4H15.8" fill="none" stroke="{W}" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="9.2" cy="19.5" r="2" fill="{Y}"/>` +
    `<circle cx="17.2" cy="19.5" r="2" fill="{Y}"/>`,

  // Warm yellow price tag with white hole and deep-green ₱
  "price-check":
    `<path d="M3 11.8V5.2C3 3.9 4 2.9 5.3 2.9H11.9C12.5 2.9 13.1 3.1 13.5 3.6L20.6 10.7C21.5 11.6 21.5 13 20.6 13.9L14 20.5C13.1 21.4 11.7 21.4 10.8 20.5L3.7 13.4C3.2 13 3 12.4 3 11.8Z" fill="{Y}"/>` +
    `<circle cx="7.4" cy="7.4" r="1.6" fill="{W}"/>` +
    `<path d="M11.2 16.4V10.4H13.6C14.7 10.4 15.5 11.1 15.5 12.1C15.5 13.1 14.7 13.8 13.6 13.8H11.2M10.2 12H15.8" fill="none" stroke="{GD}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Flat cash register (Counter Mode)
  counter:
    `<rect x="6.5" y="2.8" width="9" height="5" rx="1.5" fill="{Y}"/>` +
    `<rect x="10" y="7.5" width="2" height="2.2" fill="{GD}"/>` +
    `<path d="M4.2 9.5H19.8L21.2 16.5H2.8L4.2 9.5Z" fill="{G}"/>` +
    `<rect x="2.5" y="16.2" width="19" height="5" rx="1.8" fill="{GD}"/>` +
    `<rect x="9.5" y="18" width="5" height="1.6" rx="0.8" fill="{Y}"/>` +
    `<circle cx="8" cy="12.8" r="1.1" fill="{W}"/>` +
    `<circle cx="12" cy="12.8" r="1.1" fill="{W}"/>` +
    `<circle cx="16" cy="12.8" r="1.1" fill="{W}"/>`,

  // Layered flat red, orange, and yellow selling-streak flame
  streak:
    `<path d="M12.2 2.2C14.5 5.6 19 8.2 19 14C19 18 15.9 21.5 12 21.5C8.1 21.5 5 18 5 14C5 10.6 7 8.4 8.5 6.8C8.8 9 9.8 10.2 11 10.6C10.5 7.4 11 4.4 12.2 2.2Z" fill="{R}"/>` +
    `<path d="M12 10.2C14.3 12 16 14 16 16.4C16 18.8 14.2 20.6 12 20.6C9.8 20.6 8 18.8 8 16.4C8 14 9.7 12 12 10.2Z" fill="{O}"/>` +
    `<path d="M12 14.2C13.2 15.2 14 16.3 14 17.6C14 18.9 13.1 19.8 12 19.8C10.9 19.8 10 18.9 10 17.6C10 16.3 10.8 15.2 12 14.2Z" fill="{Y}"/>`,

  // Faceted warm yellow star (Quick sell staples)
  star:
    `<path d="M12 2.4L14.8 8.2L21.2 9.1L16.6 13.6L17.7 20L12 17L6.3 20L7.4 13.6L2.8 9.1L9.2 8.2L12 2.4Z" fill="{Y}"/>` +
    `<path d="M12 2.4L14.8 8.2L21.2 9.1L16.6 13.6L17.7 20L12 17V2.4Z" fill="{YD}"/>`,

  // ── Inventory & Boxes ──
  // Cardboard box with green + badge
  "add-product":
    FLAT_BOX +
    badge(
      "G",
      `<path d="M18 16V20M16 18H20" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round"/>`
    ),

  // Green delivery truck with yellow wheels
  restock:
    `<rect x="2" y="5.5" width="12.5" height="11" rx="2.2" fill="{G}"/>` +
    `<path d="M14.5 9H18.4C19.1 9 19.7 9.4 20.1 10L21.8 12.6C21.9 12.9 22 13.2 22 13.5V16.5H14.5V9Z" fill="{GD}"/>` +
    `<path d="M16 10.6H18.2L19.8 13H16V10.6Z" fill="{GS}"/>` +
    `<circle cx="6.8" cy="17.8" r="2.4" fill="{Y}"/>` +
    `<circle cx="6.8" cy="17.8" r="1" fill="{GD}"/>` +
    `<circle cx="17.6" cy="17.8" r="2.4" fill="{Y}"/>` +
    `<circle cx="17.6" cy="17.8" r="1" fill="{GD}"/>`,

  // Pale empty box with red ! badge
  "low-stock":
    `<rect x="3" y="9" width="18" height="12" rx="2.5" fill="{SD}"/>` +
    `<rect x="2" y="4" width="20" height="5.5" rx="2" fill="{GS}"/>` +
    `<rect x="9.5" y="11.5" width="5" height="1.8" rx="0.9" fill="{W}"/>` +
    badge(
      "R",
      `<path d="M18 15.8V18.2" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="20.1" r="0.9" fill="{W}"/>`
    ),

  // Cardboard box with yellow - badge (Removed products)
  archive:
    FLAT_BOX +
    badge(
      "Y",
      `<path d="M16 18H20" fill="none" stroke="{GD}" stroke-width="1.8" stroke-linecap="round"/>`
    ),

  // Calendar with red ! badge (Pull out expired)
  expired:
    `<rect x="3" y="4.5" width="18" height="16.5" rx="2.8" fill="{GS}"/>` +
    `<path d="M3 7.3C3 5.8 4.2 4.5 5.8 4.5H18.2C19.8 4.5 21 5.8 21 7.3V9.8H3V7.3Z" fill="{G}"/>` +
    `<rect x="7" y="2.5" width="2.2" height="4" rx="1.1" fill="{GD}"/>` +
    `<rect x="14.8" y="2.5" width="2.2" height="4" rx="1.1" fill="{GD}"/>` +
    `<rect x="6.5" y="12.5" width="4" height="4" rx="1" fill="{Y}"/>` +
    badge(
      "R",
      `<path d="M18 15.8V18.2" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="20.1" r="0.9" fill="{W}"/>`
    ),

  // Four product cards (Catalogue)
  catalogue:
    `<rect x="3" y="3" width="8.2" height="8.2" rx="2.2" fill="{G}"/>` +
    `<rect x="12.8" y="3" width="8.2" height="8.2" rx="2.2" fill="{Y}"/>` +
    `<rect x="3" y="12.8" width="8.2" height="8.2" rx="2.2" fill="{GS}"/>` +
    `<rect x="12.8" y="12.8" width="8.2" height="8.2" rx="2.2" fill="{O}"/>` +
    `<circle cx="7.1" cy="7.1" r="1.5" fill="{W}"/>` +
    `<circle cx="16.9" cy="16.9" r="1.5" fill="{W}"/>`,

  // Open product reference book (Essentials)
  "type-item":
    `<rect x="2" y="5.5" width="20" height="13" rx="2.5" fill="{G}"/>` +
    `<path d="M6 9.5H6.1M10 9.5H10.1M14 9.5H14.1M18 9.5H18.1M6 12.5H6.1M10 12.5H10.1M14 12.5H14.1M18 12.5H18.1" fill="none" stroke="{W}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M8 15.8H16" fill="none" stroke="{Y}" stroke-width="2" stroke-linecap="round"/>`,

  essentials:
    `<path d="M12 6.2C9.5 4.4 6.5 4 3 4.6V18.6C6.5 18 9.5 18.4 12 20.2V6.2Z" fill="{G}"/>` +
    `<path d="M12 6.2C14.5 4.4 17.5 4 21 4.6V18.6C17.5 18 14.5 18.4 12 20.2V6.2Z" fill="{GD}"/>` +
    `<path d="M5.5 8.8H9.2M5.5 12H9.2M14.8 8.8H18.5" fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M15 4.2H18V9.2L16.5 8L15 9.2V4.2Z" fill="{Y}"/>`,

  // ── Utang & Customers ──
  // Woven Filipino bayong bag (Shopping list)
  "shopping-list":
    `<path d="M8.5 9V7C8.5 5 10 3.5 12 3.5C14 3.5 15.5 5 15.5 7V9" fill="none" stroke="{GD}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M3.5 8.5H20.5L19.1 19.2C18.9 20.4 17.9 21.2 16.7 21.2H7.3C6.1 21.2 5.1 20.4 4.9 19.2L3.5 8.5Z" fill="{Y}"/>` +
    `<path d="M6.2 13L8.5 15.6L10.8 13L13.2 15.6L15.5 13L17.8 15.6" fill="none" stroke="{G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Green chat bubble with three white dots (Remind)
  remind:
    `<path d="M5.5 3.5H18.5C20.2 3.5 21.5 4.8 21.5 6.5V14.2C21.5 15.9 20.2 17.2 18.5 17.2H11L6.2 21V17.2H5.5C3.8 17.2 2.5 15.9 2.5 14.2V6.5C2.5 4.8 3.8 3.5 5.5 3.5Z" fill="{G}"/>` +
    `<circle cx="8" cy="10.4" r="1.4" fill="{W}"/>` +
    `<circle cx="12" cy="10.4" r="1.4" fill="{W}"/>` +
    `<circle cx="16" cy="10.4" r="1.4" fill="{W}"/>`,

  // Calendar page with yellow highlight (Promise to pay)
  calendar:
    `<rect x="3" y="4.5" width="18" height="16.5" rx="2.8" fill="{GS}"/>` +
    `<path d="M3 7.3C3 5.8 4.2 4.5 5.8 4.5H18.2C19.8 4.5 21 5.8 21 7.3V9.8H3V7.3Z" fill="{R}"/>` +
    `<rect x="7" y="2.5" width="2.2" height="4" rx="1.1" fill="{RD}"/>` +
    `<rect x="14.8" y="2.5" width="2.2" height="4" rx="1.1" fill="{RD}"/>` +
    `<rect x="12.5" y="12.5" width="4.5" height="4.5" rx="1.2" fill="{Y}"/>` +
    `<rect x="6.5" y="12.5" width="3.5" height="2" rx="0.8" fill="{G}"/>`,

  // ── Money & Receipts ──
  // Green banknote with yellow center coin (Bayad / cash in)
  cash:
    `<rect x="2.2" y="5.5" width="19.6" height="13" rx="2.8" fill="{G}"/>` +
    `<rect x="4.5" y="7.8" width="15" height="8.4" rx="1.5" fill="{GD}"/>` +
    `<circle cx="12" cy="12" r="3.2" fill="{Y}"/>` +
    `<circle cx="6.5" cy="12" r="1" fill="{W}"/>` +
    `<circle cx="17.5" cy="12" r="1" fill="{W}"/>`,

  // Red wallet with yellow clasp (Expenses / money out)
  expenses:
    `<path d="M5.5 7.5L15.8 3.6C16.7 3.3 17.6 3.9 17.6 4.8V8H5.5V7.5Z" fill="{RD}"/>` +
    `<rect x="2.8" y="6.8" width="18.4" height="13.8" rx="3" fill="{R}"/>` +
    `<rect x="14.2" y="11" width="7.2" height="5.2" rx="1.8" fill="{Y}"/>` +
    `<circle cx="16.8" cy="13.6" r="1.2" fill="{W}"/>`,

  // Green zigzag receipt with crisp white lines
  receipts:
    `<path d="M5 3.5C5 2.7 5.7 2 6.5 2H17.5C18.3 2 19 2.7 19 3.5V21.2L16.6 19.6L14.3 21.2L12 19.6L9.7 21.2L7.4 19.6L5 21.2V3.5Z" fill="{G}"/>` +
    `<rect x="5" y="2" width="14" height="3.2" rx="1.2" fill="{GD}"/>` +
    `<rect x="8" y="8" width="8" height="1.8" rx="0.9" fill="{W}"/>` +
    `<rect x="8" y="11.6" width="8" height="1.8" rx="0.9" fill="{W}"/>` +
    `<rect x="8" y="15.2" width="5" height="1.8" rx="0.9" fill="{Y}"/>`,

  // Warm orange crescent moon and yellow star (Close the day)
  "close-day":
    `<path d="M12.6 3.2C7.8 3.6 4 7.7 4 12.6C4 17.8 8.2 21.8 13.4 21.8C16.9 21.8 19.9 19.8 21.4 16.9C19.8 17.6 17.9 17.8 16 17.2C12.3 16 10.4 12 11.6 8.3C12 6.8 12.8 5.5 13.8 4.5C13.4 3.8 13 3.2 12.6 3.2Z" fill="{O}"/>` +
    `<path d="M18.6 2.5L19.4 4.8L21.7 5.6L19.4 6.4L18.6 8.7L17.8 6.4L15.5 5.6L17.8 4.8L18.6 2.5Z" fill="{Y}"/>`,

  // Green rounded QR badge (GCash / Maya QR)
  qr:
    `<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="3.2" fill="{G}"/>` +
    `<rect x="5.4" y="5.4" width="5.2" height="5.2" rx="1.2" fill="{W}"/>` +
    `<rect x="7" y="7" width="2" height="2" rx="0.5" fill="{GD}"/>` +
    `<rect x="13.4" y="5.4" width="5.2" height="5.2" rx="1.2" fill="{W}"/>` +
    `<rect x="15" y="7" width="2" height="2" rx="0.5" fill="{GD}"/>` +
    `<rect x="5.4" y="13.4" width="5.2" height="5.2" rx="1.2" fill="{W}"/>` +
    `<rect x="7" y="15" width="2" height="2" rx="0.5" fill="{GD}"/>` +
    `<rect x="13.4" y="13.4" width="2.2" height="2.2" rx="0.6" fill="{Y}"/>` +
    `<rect x="16.4" y="13.4" width="2.2" height="5.2" rx="0.6" fill="{W}"/>` +
    `<rect x="13.4" y="16.4" width="2.2" height="2.2" rx="0.6" fill="{W}"/>`,

  // ── Actions, App & Settings ──
  // Warm yellow bell with red notification dot
  alerts:
    `<circle cx="12" cy="19.2" r="2.4" fill="{YD}"/>` +
    `<path d="M5.2 15.8V10.6C5.2 6.8 8.2 3.8 12 3.8C15.8 3.8 18.8 6.8 18.8 10.6V15.8L20.6 17.8C21 18.3 20.7 19 20 19H4C3.3 19 3 18.3 3.4 17.8L5.2 15.8Z" fill="{Y}"/>` +
    `<circle cx="12" cy="3.4" r="1.4" fill="{YD}"/>` +
    `<circle cx="18.2" cy="5.8" r="2.6" fill="{R}"/>`,

  // Green magnifying glass with soft mint lens
  search:
    `<path d="M15.4 15.4L20.5 20.5" fill="none" stroke="{GD}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<circle cx="10.4" cy="10.4" r="7.4" fill="{G}"/>` +
    `<circle cx="10.4" cy="10.4" r="4.6" fill="{GS}"/>` +
    `<path d="M8.2 8.4C8.8 7.8 9.6 7.4 10.4 7.4" fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round"/>`,

  // Two sliders with yellow and green knobs
  settings:
    `<rect x="2.8" y="6.2" width="18.4" height="2.6" rx="1.3" fill="{GD}"/>` +
    `<rect x="2.8" y="15.2" width="18.4" height="2.6" rx="1.3" fill="{GD}"/>` +
    `<circle cx="15" cy="7.5" r="3.4" fill="{Y}"/>` +
    `<circle cx="15" cy="7.5" r="1.2" fill="{W}"/>` +
    `<circle cx="9" cy="16.5" r="3.4" fill="{G}"/>` +
    `<circle cx="9" cy="16.5" r="1.2" fill="{W}"/>`,

  // Blue cloud with white upload arrow
  backup:
    `<path d="M6.8 19.6H17.6C20 19.6 22 17.7 22 15.3C22 13.1 20.3 11.3 18.1 11C17.4 7.4 14.3 4.8 10.6 4.8C6.6 4.8 3.3 7.9 3.1 11.9C2.4 12.7 2 13.7 2 14.9C2 17.5 4.2 19.6 6.8 19.6Z" fill="{B}"/>` +
    `<path d="M12 16.8V10.6M9.4 13L12 10.4L14.6 13" fill="none" stroke="{W}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Yellow padlock with deep green shackle and white keyhole
  "pin-lock":
    `<path d="M7.5 10.5V7.8C7.5 5.2 9.5 3.2 12 3.2C14.5 3.2 16.5 5.2 16.5 7.8V10.5" fill="none" stroke="{GD}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="4.5" y="9.8" width="15" height="11.4" rx="3" fill="{Y}"/>` +
    `<circle cx="12" cy="14.6" r="1.6" fill="{W}"/>` +
    `<rect x="11.2" y="15.2" width="1.6" height="3" rx="0.8" fill="{W}"/>`,

  // Green clock with white hands (Transactions)
  history:
    `<circle cx="12" cy="12" r="9.4" fill="{G}"/>` +
    `<circle cx="12" cy="12" r="6.8" fill="{GD}"/>` +
    `<path d="M12 7.4V12L15.2 14" fill="none" stroke="{W}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="12" cy="12" r="1.4" fill="{Y}"/>`,

  // Warm yellow lightbulb with deep green base (Insights)
  insights:
    `<path d="M12 2.4C8.1 2.4 5 5.5 5 9.4C5 11.9 6.3 14.1 8.4 15.3V17H15.6V15.3C17.7 14.1 19 11.9 19 9.4C19 5.5 15.9 2.4 12 2.4Z" fill="{Y}"/>` +
    `<rect x="8.6" y="16.8" width="6.8" height="3.8" rx="1.4" fill="{GD}"/>` +
    `<rect x="10" y="20.4" width="4" height="1.4" rx="0.7" fill="{G}"/>` +
    `<path d="M10.2 9.8C10.2 8.8 11 8 12 8C13 8 13.8 8.8 13.8 9.8C13.8 10.6 13 11.2 12 11.8V13" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round"/>`,

  // Warm yellow sun (Light theme)
  sun:
    `<circle cx="12" cy="12" r="5" fill="{Y}"/>` +
    `<circle cx="12" cy="12" r="2.8" fill="{YD}"/>` +
    `<path d="M12 2.6V4.8M12 19.2V21.4M2.6 12H4.8M19.2 12H21.4M5.4 5.4L7 7M17 17L18.6 18.6M18.6 5.4L17 7M7 17L5.4 18.6" fill="none" stroke="{Y}" stroke-width="2.2" stroke-linecap="round"/>`,

  // Green smartphone (System theme)
  phone:
    `<rect x="5.8" y="2.2" width="12.4" height="19.6" rx="3" fill="{G}"/>` +
    `<rect x="7.8" y="5" width="8.4" height="12.2" rx="1.4" fill="{GS}"/>` +
    `<rect x="10.2" y="18.6" width="3.6" height="1.6" rx="0.8" fill="{W}"/>`,

  // Overlapping green and yellow speech bubbles (Language)
  language:
    `<path d="M11 9.5H19.6C20.9 9.5 22 10.6 22 11.9V17C22 18.3 20.9 19.4 19.6 19.4H18.6V21.8L15.6 19.4H11C9.7 19.4 8.6 18.3 8.6 17V11.9C8.6 10.6 9.7 9.5 11 9.5Z" fill="{Y}"/>` +
    `<path d="M4.4 2.8H13.6C14.9 2.8 16 3.9 16 5.2V10.6C16 11.9 14.9 13 13.6 13H8.4L5.2 15.6V13H4.4C3.1 13 2 11.9 2 10.6V5.2C2 3.9 3.1 2.8 4.4 2.8Z" fill="{G}"/>` +
    `<path d="M6.8 10L9 5.6L11.2 10M7.5 8.8H10.5" fill="none" stroke="{W}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Green card with white A and yellow a (Text size)
  "text-size":
    `<rect x="2.4" y="3.4" width="19.2" height="17.2" rx="3" fill="{G}"/>` +
    `<path d="M5.4 16.8L9 7.2L12.6 16.8M6.6 13.6H11.4" fill="none" stroke="{W}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M14.4 16.8L16.5 11.2L18.6 16.8M15.1 15H17.9" fill="none" stroke="{Y}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Green clipboard with yellow checkmarks (Setup guide)
  checklist:
    `<rect x="4" y="4.2" width="16" height="17.4" rx="3" fill="{G}"/>` +
    `<rect x="8.2" y="2.2" width="7.6" height="3.8" rx="1.4" fill="{GD}"/>` +
    `<path d="M7.2 10.4L8.6 11.8L11.2 9.2M7.2 15.4L8.6 16.8L11.2 14.2" fill="none" stroke="{Y}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="13" y="9.8" width="4.4" height="1.8" rx="0.9" fill="{W}"/>` +
    `<rect x="13" y="14.8" width="4.4" height="1.8" rx="0.9" fill="{W}"/>`,

  // Green pennant flag (Feature tour)
  tour:
    `<path d="M5.5 3V21" fill="none" stroke="{GD}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M6.5 3.6H18.8C19.5 3.6 19.9 4.4 19.5 5L17.2 8.2L19.5 11.4C19.9 12 19.5 12.8 18.8 12.8H6.5V3.6Z" fill="{G}"/>` +
    `<circle cx="11.4" cy="8.2" r="1.8" fill="{Y}"/>`,

  // Green camera with blue lens and yellow flash (Product photos)
  camera:
    `<path d="M2.6 8.4C2.6 7 3.7 5.8 5.2 5.8H7.6L9.2 3.8H14.8L16.4 5.8H18.8C20.3 5.8 21.4 7 21.4 8.4V18C21.4 19.4 20.3 20.6 18.8 20.6H5.2C3.7 20.6 2.6 19.4 2.6 18V8.4Z" fill="{G}"/>` +
    `<circle cx="12" cy="13.2" r="4.6" fill="{W}"/>` +
    `<circle cx="12" cy="13.2" r="3" fill="{B}"/>` +
    `<circle cx="17.8" cy="8.8" r="1.2" fill="{Y}"/>`,

  // Red ladybug (Error log)
  bug:
    `<path d="M10.2 4.6L8.4 2.6M13.8 4.6L15.6 2.6" fill="none" stroke="{GD}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<circle cx="12" cy="6.8" r="3.2" fill="{GD}"/>` +
    `<ellipse cx="12" cy="14.2" rx="6.8" ry="7.2" fill="{R}"/>` +
    `<rect x="11.2" y="7.5" width="1.6" height="13.8" fill="{RD}"/>` +
    `<circle cx="8.8" cy="12.2" r="1.2" fill="{W}"/>` +
    `<circle cx="15.2" cy="12.2" r="1.2" fill="{W}"/>` +
    `<circle cx="9.2" cy="16.6" r="1.2" fill="{W}"/>` +
    `<circle cx="14.8" cy="16.6" r="1.2" fill="{W}"/>`,

  // Green speedometer gauge with yellow needle (Speed test)
  speed:
    `<path d="M2.8 16.5C2.8 11.4 6.9 7.2 12 7.2C17.1 7.2 21.2 11.4 21.2 16.5H2.8Z" fill="{G}"/>` +
    `<path d="M15.8 8.2C18.9 9.6 21.2 12.8 21.2 16.5H17.6C17.6 14.3 16.4 12.3 14.6 11.3L15.8 8.2Z" fill="{R}"/>` +
    `<rect x="2.8" y="16.2" width="18.4" height="3.8" rx="1.6" fill="{GD}"/>` +
    `<path d="M12 16.2L15.6 11.6" fill="none" stroke="{Y}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<circle cx="12" cy="16.2" r="2" fill="{Y}"/>`,

  // ── Product categories (products without a photo) ──
  "cat-drinks":
    `<path d="M9.6 4.8H14.4V7.2L16.4 10.2V19.2C16.4 20.5 15.3 21.5 14 21.5H10C8.7 21.5 7.6 20.5 7.6 19.2V10.2L9.6 7.2V4.8Z" fill="{G}"/>` +
    `<rect x="9.2" y="2.2" width="5.6" height="2.8" rx="1" fill="{R}"/>` +
    `<rect x="7.6" y="12.5" width="8.8" height="4.5" fill="{W}"/>` +
    `<rect x="9.5" y="14" width="5" height="1.5" rx="0.75" fill="{Y}"/>`,

  "cat-snacks":
    `<path d="M5.5 3.2H18.5L17.2 12L18.5 20.8H5.5L6.8 12L5.5 3.2Z" fill="{Y}"/>` +
    `<rect x="5.2" y="2.8" width="13.6" height="2.8" rx="1" fill="{YD}"/>` +
    `<rect x="5.2" y="18.4" width="13.6" height="2.8" rx="1" fill="{YD}"/>` +
    `<circle cx="12" cy="12" r="3" fill="{R}"/>` +
    `<circle cx="12" cy="12" r="1.1" fill="{W}"/>`,

  "cat-noodles":
    `<path d="M13 9.5L20 3.2M15.4 10.5L21.2 5.4" fill="none" stroke="{GD}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M5.5 12.2C5.5 8.8 8.3 6.8 12 6.8C15.7 6.8 18.5 8.8 18.5 12.2H5.5Z" fill="{Y}"/>` +
    `<path d="M3 12H21C21 17 17 21 12 21C7 21 3 17 3 12Z" fill="{G}"/>` +
    `<rect x="7.5" y="15.2" width="9" height="1.8" rx="0.9" fill="{W}"/>`,

  "cat-canned":
    `<rect x="5.5" y="4.8" width="13" height="16.2" rx="2.5" fill="{R}"/>` +
    `<ellipse cx="12" cy="5.2" rx="6.5" ry="2.2" fill="{SD}"/>` +
    `<rect x="5.5" y="9.8" width="13" height="6.8" fill="{W}"/>` +
    `<circle cx="12" cy="13.2" r="2" fill="{G}"/>`,

  "cat-rice":
    `<path d="M5.2 12.2C5.2 8.2 8.2 5.4 12 5.4C15.8 5.4 18.8 8.2 18.8 12.2H5.2Z" fill="{SD}"/>` +
    `<circle cx="9.8" cy="9.5" r="0.8" fill="{W}"/>` +
    `<circle cx="12.5" cy="8.2" r="0.8" fill="{W}"/>` +
    `<circle cx="14.6" cy="10" r="0.8" fill="{W}"/>` +
    `<path d="M3 12H21C21 16.8 17 20.5 12 20.5C7 20.5 3 16.8 3 12Z" fill="{G}"/>` +
    `<rect x="8.5" y="19.5" width="7" height="2" rx="1" fill="{GD}"/>`,

  "cat-condiments":
    `<path d="M10 4.8H14V7.2C15.8 7.8 17 9.4 17 11.4V19.2C17 20.5 15.9 21.5 14.6 21.5H9.4C8.1 21.5 7 20.5 7 19.2V11.4C7 9.4 8.2 7.8 10 7.2V4.8Z" fill="{R}"/>` +
    `<rect x="9.6" y="2.2" width="4.8" height="2.8" rx="1" fill="{G}"/>` +
    `<rect x="7" y="12.6" width="10" height="4.8" fill="{W}"/>` +
    `<rect x="9" y="14.2" width="6" height="1.6" rx="0.8" fill="{Y}"/>`,

  "cat-coffee":
    `<path d="M8.2 6.8C7.4 5.6 7.4 4.4 8.2 3.2M12.2 6.8C11.4 5.6 11.4 4.4 12.2 3.2" fill="none" stroke="{Y}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M16.5 10.5H18.2C19.6 10.5 20.6 11.6 20.6 13C20.6 14.4 19.6 15.5 18.2 15.5H16.5" fill="none" stroke="{OD}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M3.5 9H17V17.2C17 19.4 15.2 21.2 13 21.2H7.5C5.3 21.2 3.5 19.4 3.5 17.2V9Z" fill="{O}"/>` +
    `<rect x="3.5" y="9" width="13.5" height="3" rx="1" fill="{OD}"/>` +
    `<rect x="6.5" y="14.5" width="7.5" height="1.8" rx="0.9" fill="{W}"/>`,

  "cat-household":
    `<rect x="8.5" y="2.6" width="7.2" height="3.8" rx="1.4" fill="{G}"/>` +
    `<path d="M15.7 4.5H19" fill="none" stroke="{GD}" stroke-width="2" stroke-linecap="round"/>` +
    `<rect x="10.2" y="6.4" width="3.6" height="2.6" fill="{GD}"/>` +
    `<rect x="6.8" y="9" width="10.4" height="12.2" rx="2.8" fill="{B}"/>` +
    `<rect x="9.4" y="12.2" width="2" height="5.5" rx="1" fill="{W}"/>`,

  "cat-personal":
    `<circle cx="16.8" cy="6.2" r="2.6" fill="{B}"/>` +
    `<circle cx="11.6" cy="4.8" r="1.5" fill="{GS}"/>` +
    `<circle cx="20.4" cy="10.4" r="1.6" fill="{Y}"/>` +
    `<rect x="2.5" y="10.8" width="15.5" height="9.5" rx="4.2" fill="{G}"/>` +
    `<rect x="6" y="13.6" width="5.5" height="1.8" rx="0.9" fill="{W}"/>`,

  "cat-loose":
    `<path d="M5.5 4.2L7.7 6L9.8 4.2L12 6L14.2 4.2L16.3 6L18.5 4.2V19C18.5 20.4 17.4 21.5 16 21.5H8C6.6 21.5 5.5 20.4 5.5 19V4.2Z" fill="{O}"/>` +
    `<path d="M8.2 12.2C8.2 9.8 9.9 8.2 12 8.2C14.1 8.2 15.8 9.8 15.8 12.2H8.2Z" fill="{Y}"/>` +
    `<rect x="8.5" y="15" width="7" height="1.8" rx="0.9" fill="{W}"/>`,

  // ── Wallets & Telco Load (original drawings, NOT company logos) ──
  "wallet-gcash":
    `<circle cx="12" cy="12" r="9.5" fill="{B}"/>` +
    `<circle cx="12" cy="12" r="6.8" fill="{BD}"/>` +
    `<path d="M10.4 16V8.2H13.2C14.5 8.2 15.4 9 15.4 10.2C15.4 11.4 14.5 12.2 13.2 12.2H10.4M9.4 9.8H15.6" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  "wallet-maya":
    `<rect x="5.8" y="4" width="12.4" height="5.5" rx="1.6" fill="{GD}"/>` +
    `<rect x="2.8" y="7.2" width="18.4" height="13.2" rx="3" fill="{G}"/>` +
    `<rect x="14.5" y="11.4" width="7" height="4.8" rx="1.6" fill="{Y}"/>` +
    `<circle cx="17" cy="13.8" r="1.1" fill="{W}"/>`,

  "wallet-gotyme":
    `<rect x="2.5" y="5" width="19" height="14" rx="2.8" fill="{P}"/>` +
    `<rect x="2.5" y="8.2" width="19" height="2.8" fill="{PD}"/>` +
    `<rect x="5.5" y="13" width="5.2" height="3.4" rx="1" fill="{Y}"/>`,

  "wallet-shopeepay":
    `<path d="M8.5 8.5V6.8C8.5 4.9 10 3.4 12 3.4C14 3.4 15.5 4.9 15.5 6.8V8.5" fill="none" stroke="{OD}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M5 8.2H19L20 19.2C20.1 20.4 19.2 21.4 18 21.4H6C4.8 21.4 3.9 20.4 4 19.2L5 8.2Z" fill="{O}"/>` +
    `<circle cx="12" cy="14.8" r="3" fill="{Y}"/>`,

  "wallet-coins":
    `<path d="M4.5 13V17.2C4.5 19.2 7.9 20.8 12 20.8C16.1 20.8 19.5 19.2 19.5 17.2V13H4.5Z" fill="{BD}"/>` +
    `<ellipse cx="12" cy="13" rx="7.5" ry="3.4" fill="{B}"/>` +
    `<path d="M4.5 8.2V11.4C4.5 13.4 7.9 15 12 15C16.1 15 19.5 13.4 19.5 11.4V8.2H4.5Z" fill="{B}"/>` +
    `<ellipse cx="12" cy="8.2" rx="7.5" ry="3.4" fill="{Y}"/>`,

  "wallet-grabpay":
    `<path d="M12 21.6C7 16 5 13 5 9.6C5 5.7 8.1 2.6 12 2.6C15.9 2.6 19 5.7 19 9.6C19 13 17 16 12 21.6Z" fill="{G}"/>` +
    `<circle cx="12" cy="9.6" r="3" fill="{W}"/>`,

  "wallet-custom":
    `<rect x="3" y="6.5" width="18" height="14" rx="3" fill="{O}"/>` +
    `<path d="M3 9.5C3 7.8 4.3 6.5 6 6.5H18C19.7 6.5 21 7.8 21 9.5V11.8H3V9.5Z" fill="{OD}"/>` +
    `<circle cx="12" cy="14.8" r="2" fill="{Y}"/>`,

  "load-globe":
    `<circle cx="12" cy="12" r="9.2" fill="{P}"/>` +
    `<ellipse cx="12" cy="12" rx="4" ry="9.2" fill="none" stroke="{W}" stroke-width="1.6"/>` +
    `<path d="M3.2 12H20.8" fill="none" stroke="{W}" stroke-width="1.6"/>`,

  "load-smart":
    `<path d="M5.5 2.8H14.2L19.5 8.1V19.2C19.5 20.5 18.4 21.5 17.1 21.5H5.5C4.2 21.5 3.2 20.5 3.2 19.2V5.1C3.2 3.8 4.2 2.8 5.5 2.8Z" fill="{Y}"/>` +
    `<rect x="6.8" y="10.8" width="9.2" height="7.4" rx="1.6" fill="{YD}"/>` +
    `<path d="M6.8 14.5H16M11.4 10.8V18.2" fill="none" stroke="{W}" stroke-width="1.4"/>`,

  "load-dito":
    `<path d="M12 8.8L7.2 21.2H16.8L12 8.8Z" fill="{R}"/>` +
    `<rect x="9.4" y="15.2" width="5.2" height="2" rx="1" fill="{W}"/>` +
    `<circle cx="12" cy="6.6" r="2.2" fill="{Y}"/>` +
    `<path d="M7.2 3.8C5.4 5.3 5.4 7.9 7.2 9.4M16.8 3.8C18.6 5.3 18.6 7.9 16.8 9.4" fill="none" stroke="{R}" stroke-width="1.9" stroke-linecap="round"/>`,
} as const;

export type CartoonIconName = keyof typeof CARTOON_ICONS;
