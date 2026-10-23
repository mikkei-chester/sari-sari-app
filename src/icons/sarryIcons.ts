// Sarry's own icons, drawn for this app (not a stock icon set).
// One style for all of them — keep it when adding more:
//   24 × 24 grid, drawings stay inside 3–21
//   one line: stroke 2, round ends, round corners, no fills
//   friendly and simple; one small store detail where it fits (₱, the awning, the bayong)
//   color = currentColor, so the app colors them (green when chosen, grey otherwise)
//
// Each icon is the INSIDE of an <svg>; SVG_OPEN / SVG_CLOSE wrap it.
// Shown with react-native-svg's SvgXml (to be installed; see
// vault "Sarry's own look - icons, bubbles, poses").

export const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
export const SVG_CLOSE = "</svg>";

export const SARRY_ICONS = {
  // ── The tabs ──
  // A small sari-sari store: scalloped awning, counter, door
  home:
    '<path d="M3.5 9 L5 4.5 H19 L20.5 9"/>' +
    '<path d="M3.5 9 q2.1 2.6 4.25 0 q2.1 2.6 4.25 0 q2.1 2.6 4.25 0 q2.1 2.6 4.25 0"/>' +
    '<path d="M5 11.5 V19.5 a1 1 0 0 0 1 1 H18 a1 1 0 0 0 1-1 V11.5"/>' +
    '<path d="M10 20.5 V16 a2 2 0 0 1 4 0 V20.5"/>',
  // The listahan: a notebook with a ₱
  utang:
    '<rect x="5" y="3" width="14" height="18" rx="2.5"/>' +
    '<path d="M5 7.5 H3.5 M5 12 H3.5 M5 16.5 H3.5"/>' +
    '<path d="M10.5 16.5 V7.5 H13 a2.25 2.25 0 0 1 0 4.5 H10.5"/>' +
    '<path d="M9 9.75 H16"/>',
  // A barcode inside a scanning frame
  scan:
    '<path d="M4 8.5 V6.5 a2.5 2.5 0 0 1 2.5-2.5 H8.5"/>' +
    '<path d="M15.5 4 H17.5 a2.5 2.5 0 0 1 2.5 2.5 V8.5"/>' +
    '<path d="M20 15.5 V17.5 a2.5 2.5 0 0 1 -2.5 2.5 H15.5"/>' +
    '<path d="M8.5 20 H6.5 a2.5 2.5 0 0 1 -2.5-2.5 V15.5"/>' +
    '<path d="M8 9 V15 M11 9 V15 M13.5 9 V15 M16 9 V15"/>',
  // Bars going up, on a base line
  report: '<path d="M4 20 H20"/>' + '<path d="M7 16.5 V13 M12 16.5 V8.5 M17 16.5 V5"/>',
  // Three lines, the last one shorter
  more: '<path d="M5 7 H19 M5 12 H19 M5 17 H13"/>',

  // ── Stock ──
  // A box with a lid, and a plus
  "add-product":
    '<path d="M4.5 9 H19.5 V18.5 a2 2 0 0 1 -2 2 H6.5 a2 2 0 0 1 -2-2 Z"/>' +
    '<rect x="3" y="4.5" width="18" height="4.5" rx="1.5"/>' +
    '<path d="M12 12 V17.5 M9.25 14.75 H14.75"/>',
  // The box, with an arrow going in
  restock:
    '<path d="M4.5 9 H19.5 V18.5 a2 2 0 0 1 -2 2 H6.5 a2 2 0 0 1 -2-2 Z"/>' +
    '<rect x="3" y="4.5" width="18" height="4.5" rx="1.5"/>' +
    '<path d="M12 17.5 V12 M9.5 14.5 L12 12 L14.5 14.5"/>',
  // The box, running low
  "low-stock":
    '<path d="M4.5 9 H19.5 V18.5 a2 2 0 0 1 -2 2 H6.5 a2 2 0 0 1 -2-2 Z"/>' +
    '<rect x="3" y="4.5" width="18" height="4.5" rx="1.5"/>' +
    '<path d="M12 12 V15 M12 17.75 V17.8"/>',
  // A price tag (Price check)
  "price-check":
    '<path d="M3.5 12.4 V5 a1.5 1.5 0 0 1 1.5-1.5 H12.4 L20.5 11.6 a1.6 1.6 0 0 1 0 2.2 L13.8 20.5 a1.6 1.6 0 0 1 -2.2 0 Z"/>' +
    '<circle cx="8" cy="8" r="1.4"/>',
  // A cart with a plus (Sell)
  sell:
    '<path d="M3 4 H5 L7.2 14.8 a1.5 1.5 0 0 0 1.5 1.2 H17.3 a1.5 1.5 0 0 0 1.5-1.2 L20.5 7.5 H5.8"/>' +
    '<circle cx="9" cy="19.8" r="1.2"/><circle cx="17" cy="19.8" r="1.2"/>' +
    '<path d="M13 9.25 V13.25 M11 11.25 H15"/>',

  // ── Money ──
  // A wallet with a coin pocket (Expenses)
  expenses:
    '<path d="M5.5 8 V6.5 a2 2 0 0 1 2-2 H16.5 V8"/>' +
    '<rect x="3.5" y="8" width="17" height="12" rx="2.5"/>' +
    '<path d="M20.5 12 H17 a2 2 0 0 0 0 4 H20.5"/>',
  // A long receipt with a zigzag bottom
  receipts:
    '<path d="M6 3.5 H18 V20.5 L16 19 L14 20.5 L12 19 L10 20.5 L8 19 L6 20.5 Z"/>' +
    '<path d="M9 8 H15 M9 11.5 H15 M9 15 H12"/>',
  // The moon and a star (Close the day)
  "close-day":
    '<path d="M14 3.75 A8 8 0 1 0 20.25 15.5 A6.25 6.25 0 0 1 14 3.75 Z"/>' + '<path d="M5.5 4.5 V7.5 M4 6 H7"/>',

  // ── People ──
  // The woven market bag, bayong (Shopping list)
  "shopping-list":
    '<path d="M8.5 9 V7.5 a3.5 3.5 0 0 1 7 0 V9"/>' +
    '<path d="M4 9 H20 L18.6 18.8 a2 2 0 0 1 -2 1.7 H7.4 a2 2 0 0 1 -2-1.7 Z"/>' +
    '<path d="M6.5 13.5 L8.5 15.5 L10.5 13.5 L12.5 15.5 L14.5 13.5 L16.5 15.5"/>',
  // A chat bubble with three dots (Remind)
  remind:
    '<path d="M6 4.5 H18 a2.5 2.5 0 0 1 2.5 2.5 V14 a2.5 2.5 0 0 1 -2.5 2.5 H11 L7 20 V16.5 H6 a2.5 2.5 0 0 1 -2.5-2.5 V7 A2.5 2.5 0 0 1 6 4.5 Z"/>' +
    '<path d="M8.5 10.5 H8.51 M12 10.5 H12.01 M15.5 10.5 H15.51"/>',

  // ── The app ──
  // A bell (Alerts)
  alerts:
    '<path d="M6 16.5 V11 a6 6 0 0 1 12 0 V16.5 L19.5 18.5 H4.5 Z"/>' + '<path d="M10 21 a2.2 2.2 0 0 0 4 0"/>',
  // A magnifying glass (Search)
  search: '<circle cx="10.5" cy="10.5" r="6"/>' + '<path d="M15 15 L20 20"/>',
  // Two sliders (Settings): friendlier than a gear
  settings:
    '<path d="M4 7.5 H10.5 M15.5 7.5 H20 M4 16.5 H7.5 M12.5 16.5 H20"/>' +
    '<circle cx="13" cy="7.5" r="2.5"/><circle cx="10" cy="16.5" r="2.5"/>',
  // A cloud with an arrow going up (Backup)
  backup:
    '<path d="M7.5 18.5 H17 a4 4 0 0 0 .4-7.98 A5.5 5.5 0 0 0 6.6 9.6 A4.5 4.5 0 0 0 7.5 18.5 Z"/>' +
    '<path d="M12 16 V11.5 M10 13.5 L12 11.5 L14 13.5"/>',
  // A padlock (PIN lock)
  "pin-lock":
    '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/>' +
    '<path d="M8 10.5 V8 a4 4 0 0 1 8 0 V10.5"/>' +
    '<path d="M12 14.5 V16.5"/>',
} as const;

// keyof typeof = "one of the names above" (a typo is a red TypeScript error)
export type SarryIconName = keyof typeof SARRY_ICONS;
