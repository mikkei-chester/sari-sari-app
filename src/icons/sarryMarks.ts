// Sarry-style drawings for the small icons (Icon component): the same round,
// thick line as Sarry's cartoon icons (cartoonIcons.ts) with a soft flat
// fill, but in ONE color given by the screen (white on a green button, red
// for a warning, grey for an arrow). That way every icon in the app has
// Sarry's look, and still the color that tells what it means.
// The style rules — keep them when adding marks:
//   24 × 24 grid, drawings inside 2.5–21.5
//   ${L} = a line, ${F} = a shape with the soft fill, ${D} = a solid dot
//   {C} is swapped for the color by Icon
// Keys are MaterialIcons names, so screens keep writing <Icon name="share" />.

// A line: round ends and corners, no fill
const L = 'fill="none" stroke="{C}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
// A shape: the same line around a pale fill of the same color
const F = 'fill="{C}" fill-opacity=".22" stroke="{C}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
// Solid (dots, a chosen star)
const D = 'fill="{C}" stroke="{C}" stroke-width="2" stroke-linejoin="round"';

// Shapes used by more than one mark
const CIRCLE = `<circle cx="12" cy="12" r="8.5" ${F}/>`;
const CAMERA = `<path d="M3.5 8.5 a2 2 0 0 1 2-2 H8 L9.5 4.5 H14.5 L16 6.5 H18.5 a2 2 0 0 1 2 2 V17.5 a2 2 0 0 1 -2 2 H5.5 a2 2 0 0 1 -2-2 Z" ${F}/>`;
const PICTURE =
  `<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" ${F}/>` +
  `<path d="M3.8 17 L9 11.8 L13 15.5 L15.5 13 L20.2 17.5" ${L}/>` +
  `<circle cx="15.5" cy="8.8" r="1.2" ${D}/>`;
const BOX =
  `<path d="M5 9.5 H19 V18.5 a2 2 0 0 1 -2 2 H7 a2 2 0 0 1 -2-2 Z" ${F}/>` +
  `<rect x="3.5" y="4.5" width="17" height="5" rx="1.3" ${F}/>`;
const CART =
  `<path d="M2.8 4 H5 L5.8 7.5 H20.5 L18.9 14.6 a1.5 1.5 0 0 1 -1.5 1.2 H8.6 a1.5 1.5 0 0 1 -1.5-1.2 L5.8 7.5" ${F}/>` +
  `<circle cx="9.2" cy="19.6" r="1.3" ${D}/><circle cx="16.4" cy="19.6" r="1.3" ${D}/>`;
const CLOCK = CIRCLE + `<path d="M12 7.5 V12 L15 14" ${L}/>`;
const LOCK =
  `<path d="M8 10.5 V8 a4 4 0 0 1 8 0 V10.5" ${L}/>` +
  `<rect x="5" y="10.5" width="14" height="10" rx="2.5" ${F}/>` +
  `<path d="M12 14.5 V16.5" ${L}/>`;
const STAR = "M12 3 L14.6 8.5 L20.5 9.2 L16.1 13.2 L17.3 19.1 L12 16.1 L6.7 19.1 L7.9 13.2 L3.5 9.2 L9.4 8.5 Z";
const EYE = `<path d="M2.5 12 C5 7.3 8.3 5 12 5 C15.7 5 19 7.3 21.5 12 C19 16.7 15.7 19 12 19 C8.3 19 5 16.7 2.5 12 Z" ${F}/>`;
const CLOUD = `<path d="M7 19 H17.5 a3.5 3.5 0 0 0 .3-6.98 A5.5 5.5 0 0 0 7.1 11.03 A4 4 0 0 0 7 19 Z" ${F}/>`;
const TAG =
  `<path d="M3.5 12.4 V5 a1.5 1.5 0 0 1 1.5-1.5 H12.4 L20.5 11.6 a1.6 1.6 0 0 1 0 2.2 L13.8 20.5 a1.6 1.6 0 0 1 -2.2 0 Z" ${F}/>` +
  `<circle cx="7.8" cy="7.8" r="1.4" ${D}/>`;
const RECEIPT =
  `<path d="M5.5 3.5 H18.5 V20.5 L16.3 19 L14.2 20.5 L12 19 L9.8 20.5 L7.7 19 L5.5 20.5 Z" ${F}/>` +
  `<path d="M8.5 8 H15.5 M8.5 11.5 H15.5 M8.5 15 H12" ${L}/>`;
const PERSON = `<circle cx="9.5" cy="8" r="3.5" ${F}/><path d="M3 20 a6.5 6.5 0 0 1 13 0 Z" ${F}/>`;
const BUBBLE =
  `<path d="M6 4.5 H18 a2.5 2.5 0 0 1 2.5 2.5 V14 a2.5 2.5 0 0 1 -2.5 2.5 H11 L7 20 V16.5 H6 a2.5 2.5 0 0 1 -2.5-2.5 V7 A2.5 2.5 0 0 1 6 4.5 Z" ${F}/>` +
  `<circle cx="8.5" cy="10.5" r=".9" ${D}/><circle cx="12" cy="10.5" r=".9" ${D}/><circle cx="15.5" cy="10.5" r=".9" ${D}/>`;
const QR =
  `<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" ${F}/>` +
  `<rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" ${F}/>` +
  `<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" ${F}/>` +
  `<path d="M14 14 H15.5 M18.5 14 H19.5 M14 19.5 H19.5 M16.8 16.8 V17" ${L}/>`;
const FRAME = `<path d="M3.5 8 V5.5 a2 2 0 0 1 2-2 H8 M16 3.5 H18.5 a2 2 0 0 1 2 2 V8 M20.5 16 V18.5 a2 2 0 0 1 -2 2 H16 M8 20.5 H5.5 a2 2 0 0 1 -2-2 V16" ${L}/>`;
const BULB =
  `<path d="M12 3 a6 6 0 0 0 -3.5 10.9 V16 H15.5 V13.9 A6 6 0 0 0 12 3 Z" ${F}/>` +
  `<path d="M9.5 19.5 H14.5" ${L}/>`;
const WALLET =
  `<rect x="3" y="7" width="18" height="13" rx="2.3" ${F}/>` +
  `<path d="M5.5 7 L15.5 3.8 a1 1 0 0 1 1.3 .9 V7" ${L}/>` +
  `<circle cx="16.5" cy="13.5" r="1.2" ${D}/>`;
const TORCH = `<path d="M8 3.5 H16 V7 L14 10.5 V20.5 H10 V10.5 L8 7 Z" ${F}/><path d="M12 13.5 V15.5" ${L}/>`;

export const SARRY_MARKS: Record<string, string> = {
  // ── Plain actions ──
  add: `<path d="M12 5 V19 M5 12 H19" ${L}/>`,
  remove: `<path d="M5 12 H19" ${L}/>`,
  close: `<path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5" ${L}/>`,
  cancel: CIRCLE + `<path d="M9.2 9.2 L14.8 14.8 M14.8 9.2 L9.2 14.8" ${L}/>`,
  check: `<path d="M5 12.5 L10 17.5 L19 7" ${L}/>`,
  "check-circle": CIRCLE + `<path d="M8 12.3 L11 15.3 L16.3 9.6" ${L}/>`,
  "radio-button-unchecked": `<circle cx="12" cy="12" r="8.5" ${L}/>`,
  "add-circle": CIRCLE + `<path d="M12 8 V16 M8 12 H16" ${L}/>`,
  "done-all": `<path d="M2.5 12.5 L7 17 L15.5 7.5 M11.5 15.5 L13 17 L21.5 7.5" ${L}/>`,
  undo: `<path d="M9 5 L4.5 9.5 L9 14 M4.5 9.5 H14 a5.5 5.5 0 0 1 0 11 H9" ${L}/>`,
  replay: `<path d="M7.05 7.05 A7 7 0 1 1 5 12 M7.05 3.3 V7.05 H3.3" ${L}/>`,
  delete:
    `<path d="M6 7 L7 19 a1.6 1.6 0 0 0 1.6 1.5 H15.4 a1.6 1.6 0 0 0 1.6-1.5 L18 7 Z" ${F}/>` +
    `<path d="M4 7 H20 M9.5 7 V4.8 a1 1 0 0 1 1-1 H13.5 a1 1 0 0 1 1 1 V7 M10.3 11 V16.5 M13.7 11 V16.5" ${L}/>`,
  edit:
    `<path d="M4 20 L4.8 16 L15.5 5.3 a2 2 0 0 1 2.8 0 L18.7 5.7 a2 2 0 0 1 0 2.8 L8 19.2 Z" ${F}/>` +
    `<path d="M13.5 7.3 L16.7 10.5" ${L}/>`,
  share:
    `<path d="M8.8 10.7 L15.2 6.8 M8.8 13.3 L15.2 17.2" ${L}/>` +
    `<circle cx="17.5" cy="5.5" r="2.6" ${F}/><circle cx="6.5" cy="12" r="2.6" ${F}/><circle cx="17.5" cy="18.5" r="2.6" ${F}/>`,
  send: `<path d="M3.5 4.5 L20.5 12 L3.5 19.5 L6 12 Z" ${F}/><path d="M6 12 H12" ${L}/>`,
  search: `<circle cx="10.5" cy="10.5" r="6.5" ${F}/><path d="M15.3 15.3 L20 20" ${L}/>`,
  "play-arrow": `<path d="M8 5 L19 12 L8 19 Z" ${F}/>`,
  "playlist-add": `<path d="M4 6.5 H15 M4 11.5 H15 M4 16.5 H10 M17.5 13 V20 M14 16.5 H21" ${L}/>`,
  fullscreen: `<path d="M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15" ${L}/>`,
  "open-in-new":
    `<path d="M10 7 H5.5 a1.5 1.5 0 0 0 -1.5 1.5 V18.5 a1.5 1.5 0 0 0 1.5 1.5 H15.5 a1.5 1.5 0 0 0 1.5-1.5 V14" ${L}/>` +
    `<path d="M13 4 H20 V11 M20 4 L11 13" ${L}/>`,
  block: CIRCLE + `<path d="M6 18 L18 6" ${L}/>`,
  backspace:
    `<path d="M8.5 5 H19 a2 2 0 0 1 2 2 V17 a2 2 0 0 1 -2 2 H8.5 L3 12 Z" ${F}/>` +
    `<path d="M11.5 9.5 L16 14 M16 9.5 L11.5 14" ${L}/>`,

  // ── Arrows ──
  "chevron-right": `<path d="M9.5 5.5 L16 12 L9.5 18.5" ${L}/>`,
  "arrow-forward": `<path d="M4.5 12 H19 M13 6 L19 12 L13 18" ${L}/>`,
  "arrow-upward": `<path d="M12 19.5 V5 M6 11 L12 5 L18 11" ${L}/>`,
  "arrow-downward": `<path d="M12 4.5 V19 M6 13 L12 19 L18 13" ${L}/>`,
  "expand-more": `<path d="M6 9.5 L12 15.5 L18 9.5" ${L}/>`,
  "expand-less": `<path d="M6 14.5 L12 8.5 L18 14.5" ${L}/>`,
  "trending-up": `<path d="M3.5 17 L9.5 11 L13 14.5 L20.5 7 M15 7 H20.5 V12.5" ${L}/>`,
  "trending-down": `<path d="M3.5 7 L9.5 13 L13 9.5 L20.5 17 M15 17 H20.5 V11.5" ${L}/>`,

  // ── Little signs ──
  "more-horiz": `<circle cx="5.5" cy="12" r="1.7" ${D}/><circle cx="12" cy="12" r="1.7" ${D}/><circle cx="18.5" cy="12" r="1.7" ${D}/>`,
  apps:
    `<rect x="4" y="4" width="4" height="4" rx="1.2" ${F}/><rect x="10" y="4" width="4" height="4" rx="1.2" ${F}/><rect x="16" y="4" width="4" height="4" rx="1.2" ${F}/>` +
    `<rect x="4" y="10" width="4" height="4" rx="1.2" ${F}/><rect x="10" y="10" width="4" height="4" rx="1.2" ${F}/><rect x="16" y="10" width="4" height="4" rx="1.2" ${F}/>` +
    `<rect x="4" y="16" width="4" height="4" rx="1.2" ${F}/><rect x="10" y="16" width="4" height="4" rx="1.2" ${F}/><rect x="16" y="16" width="4" height="4" rx="1.2" ${F}/>`,
  info: CIRCLE + `<path d="M12 11 V16.5" ${L}/><circle cx="12" cy="7.8" r="1" ${D}/>`,
  "info-outline": CIRCLE + `<path d="M12 11 V16.5" ${L}/><circle cx="12" cy="7.8" r="1" ${D}/>`,
  warning: `<path d="M12 3.5 L21 19.5 H3 Z" ${F}/><path d="M12 9.5 V13.5" ${L}/><circle cx="12" cy="16.5" r="1" ${D}/>`,
  visibility: EYE + `<circle cx="12" cy="12" r="3" ${D}/>`,
  "visibility-off": EYE + `<circle cx="12" cy="12" r="3" ${D}/><path d="M4 4 L20 20" ${L}/>`,
  star: `<path d="${STAR}" ${D}/>`,
  "star-border": `<path d="${STAR}" ${L}/>`,
  "star-outline": `<path d="${STAR}" ${L}/>`,
  "sort-by-alpha": `<path d="M3.5 18 L7.5 6 L11.5 18 M5 14 H10 M14 7 H20 L14 17 H20" ${L}/>`,
  lightbulb: BULB,
  insights: BULB,
  "local-fire-department": `<path d="M12 2.8 C13.6 6.2 18 8.3 18 14 A6 6 0 0 1 6 14 C6 10.8 7.8 9 8.9 7.7 C9.2 9.6 10 10.6 11.2 11 C10.7 7.9 11.1 5 12 2.8 Z" ${F}/>`,
  tune: `<path d="M4 7.5 H11.4 M16.6 7.5 H20 M4 16.5 H6.4 M11.6 16.5 H20" ${L}/><circle cx="14" cy="7.5" r="2.6" ${F}/><circle cx="9" cy="16.5" r="2.6" ${F}/>`,
  shield: `<path d="M12 3 L19.5 6 V11.5 C19.5 16 16.5 19.5 12 21 C7.5 19.5 4.5 16 4.5 11.5 V6 Z" ${F}/><path d="M8.8 12 L11 14.2 L15.2 9.8" ${L}/>`,
  "bar-chart": `<rect x="4" y="12.5" width="4" height="8" rx="1" ${F}/><rect x="10" y="8.5" width="4" height="12" rx="1" ${F}/><rect x="16" y="4" width="4" height="16.5" rx="1" ${F}/>`,
  speed:
    `<path d="M3.5 16 a8.5 8.5 0 0 1 17 0 Z" ${F}/>` +
    `<path d="M12 16 L15.5 11.5" ${L}/><circle cx="12" cy="16" r="1.3" ${D}/>`,
  "bug-report":
    `<path d="M10.5 4.6 L9 2.8 M13.5 4.6 L15 2.8 M5.5 12 H3.5 M18.5 12 H20.5 M6 16.5 L4 18 M18 16.5 L20 18" ${L}/>` +
    `<ellipse cx="12" cy="14" rx="6" ry="6.8" ${F}/><path d="M12 8 V20" ${L}/>` +
    `<path d="M9 7.6 a3 3 0 0 1 6 0" ${F}/>`,
  calculate:
    `<rect x="4.5" y="3" width="15" height="18" rx="2.5" ${F}/>` +
    `<path d="M8 7.5 H16 M8 13 H11 M9.5 11.5 V14.5 M13.5 13 H16 M13.5 16.5 H16 M8 16.5 H11" ${L}/>`,

  // ── Things (the same shapes as Sarry's cartoons, in one color) ──
  "photo-camera": CAMERA + `<circle cx="12" cy="13" r="3.5" ${L}/>`,
  "add-a-photo": CAMERA + `<path d="M12 10.5 V15.5 M9.5 13 H14.5" ${L}/>`,
  cameraswitch: CAMERA + `<path d="M9.5 13 a2.5 2.5 0 0 1 4.5-1.5 M14.5 13 a2.5 2.5 0 0 1 -4.5 1.5 M14 9.8 V11.5 H12.3 M10 16.2 V14.5 H11.7" ${L}/>`,
  image: PICTURE,
  "photo-library": PICTURE,
  "photo-size-select-small": PICTURE,
  "flashlight-on": TORCH + `<path d="M4.5 4.5 L6 6 M19.5 4.5 L18 6 M12 1.5 V1.6" ${L}/>`,
  "flashlight-off": TORCH + `<path d="M4 4 L20 20" ${L}/>`,
  lock: LOCK,
  "lock-clock": LOCK,
  key: `<circle cx="8" cy="12" r="4" ${F}/><path d="M12 12 H20.5 M17.5 12 V15 M20.5 12 V14.5" ${L}/>`,
  fingerprint: `<path d="M7 18.5 C6 16.5 5.5 14.3 5.5 12 a6.5 6.5 0 0 1 13 0 V13 M9.3 19.8 C8.7 17.6 8.5 15 8.5 12 a3.5 3.5 0 0 1 7 0 C15.5 15 15.1 17.4 14.3 19.5 M12 12 V15.5" ${L}/>`,
  schedule: CLOCK,
  history: CLOCK,
  event:
    `<rect x="3.5" y="5" width="17" height="15.5" rx="2.2" ${F}/>` +
    `<path d="M3.5 10 H20.5 M8 3 V6.5 M16 3 V6.5" ${L}/>` +
    `<rect x="13" y="13.5" width="3.5" height="3.5" rx=".6" ${D}/>`,
  phone: `<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.5" ${F}/><path d="M11 18 H13" ${L}/>`,
  chat: BUBBLE,
  "person-add": PERSON + `<path d="M18.5 8 V14 M15.5 11 H21.5" ${L}/>`,
  groups: PERSON + `<circle cx="16.5" cy="9" r="2.8" ${F}/><path d="M15 14.3 a5 5 0 0 1 6.5 5.7 H17.5" ${L}/>`,
  label: TAG,
  "price-check": TAG,
  receipt: RECEIPT,
  "receipt-long": RECEIPT,
  description:
    `<path d="M6.5 3 H14 L18.5 7.5 V19.5 a1.5 1.5 0 0 1 -1.5 1.5 H8 a1.5 1.5 0 0 1 -1.5-1.5 Z" ${F}/>` +
    `<path d="M14 3 V7.5 H18.5 M9.5 12 H15.5 M9.5 15.5 H15.5" ${L}/>`,
  print:
    `<path d="M7 8.5 V4 H17 V8.5" ${L}/>` +
    `<rect x="3.5" y="8.5" width="17" height="8" rx="2" ${F}/>` +
    `<rect x="7" y="13.5" width="10" height="7" rx="1" ${F}/>`,
  "qr-code-2": QR,
  "qr-code-scanner": FRAME + `<path d="M4.5 12 H19.5" ${L}/>`,
  "barcode-reader": FRAME + `<path d="M8 8.5 V15.5 M11 8.5 V15.5 M13.5 8.5 V15.5 M16 8.5 V15.5" ${L}/>`,
  "shopping-cart": CART,
  "point-of-sale": CART,
  "remove-shopping-cart": CART + `<path d="M3 3 L21 21" ${L}/>`,
  "shopping-basket":
    `<path d="M8.5 9 V7.5 a3.5 3.5 0 0 1 7 0 V9" ${L}/>` +
    `<path d="M4 9 H20 L18.6 18.8 a2 2 0 0 1 -2 1.7 H7.4 a2 2 0 0 1 -2-1.7 Z" ${F}/>`,
  payments: `<rect x="2.5" y="6" width="19" height="12" rx="2" ${F}/><circle cx="12" cy="12" r="2.6" ${L}/>`,
  "account-balance-wallet": WALLET,
  savings: WALLET,
  inventory: BOX + `<path d="M10 13 H14" ${L}/>`,
  "inventory-2": BOX + `<path d="M10 13 H14" ${L}/>`,
  archive: BOX + `<path d="M10 13 H14" ${L}/>`,
  unarchive: BOX + `<path d="M12 18 V12.5 M9.8 14.7 L12 12.5 L14.2 14.7" ${L}/>`,
  "menu-book":
    `<path d="M12 6.5 C9.5 4.8 6.5 4.5 3.5 5 V18.5 C6.5 18 9.5 18.3 12 20 C14.5 18.3 17.5 18 20.5 18.5 V5 C17.5 4.5 14.5 4.8 12 6.5 Z" ${F}/>` +
    `<path d="M12 6.5 V20" ${L}/>`,
  checklist: `<path d="M4 7 L5.5 8.5 L8 6 M4 14 L5.5 15.5 L8 13 M11 7.5 H20 M11 14.5 H20" ${L}/>`,
  "cloud-upload": CLOUD + `<path d="M12 16.5 V11.5 M9.8 13.7 L12 11.5 L14.2 13.7" ${L}/>`,
  "cloud-download": CLOUD + `<path d="M12 11.5 V16.5 M9.8 14.3 L12 16.5 L14.2 14.3" ${L}/>`,
};
