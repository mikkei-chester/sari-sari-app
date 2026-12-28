// Sarry's v2 monochrome UI marks (Icon component, reviewed in Figma: "Sarry — Icon Assets").
// Flat duotone-opacity monochrome in ONE color {C} given by the screen (text color on
// cards, white on a green button, red for a warning, muted grey for chevrons):
//   24 × 24 grid, 2px optical padding (live area 2–22)
//   zero thick cartoon outlines — soft {C} fill-opacity="0.24" backing layer + crisp 100% {C} glyphs
//   pure linear controls use clean 2.2px rounded strokes
// Keys are MaterialIcons names, so screens keep writing <Icon name="share" />.

// Clean rounded stroke (pure linear controls & inner glyphs)
const ST = 'fill="none" stroke="{C}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
// Secondary flat backing layer (works on light cards, dark cards, AND colored buttons)
const F = 'fill="{C}" fill-opacity="0.24"';
// Solid primary fill
const S = 'fill="{C}"';

// Shared shapes
const CIRCLE_SOFT = `<circle cx="12" cy="12" r="9" ${F}/>`;
const CAM_SOFT = `<path d="M2.6 8.4C2.6 7 3.7 5.8 5.2 5.8H7.6L9.2 3.8H14.8L16.4 5.8H18.8C20.3 5.8 21.4 7 21.4 8.4V18C21.4 19.4 20.3 20.6 18.8 20.6H5.2C3.7 20.6 2.6 19.4 2.6 18V8.4Z" ${F}/>`;
const PICTURE =
  `<rect x="3" y="4.2" width="18" height="15.6" rx="2.8" ${F}/>` +
  `<path d="M3.5 17.5L9 11.6L13.2 15.6L15.8 13L20.5 17.8C20.1 19 19 19.8 17.6 19.8H6.4C4.9 19.8 3.8 18.8 3.5 17.5Z" ${S}/>` +
  `<circle cx="15.8" cy="8.8" r="1.8" ${S}/>`;
const BOX =
  `<rect x="3" y="9" width="18" height="12" rx="2.5" ${F}/>` +
  `<rect x="2" y="4" width="20" height="5.5" rx="2" ${S}/>`;
const CART =
  `<path d="M2.5 4.5H5.2L7 14.5C7.2 15.5 8 16.2 9 16.2H17.8" ${ST}/>` +
  `<path d="M5.6 7H20.8C21.5 7 22 7.7 21.8 8.3L20.3 14.2C20 15.1 19.2 15.8 18.2 15.8H8.4C7.4 15.8 6.6 15.1 6.4 14.1L5.6 7Z" ${S}/>` +
  `<circle cx="9.2" cy="19.5" r="2" ${F}/>` +
  `<circle cx="17.2" cy="19.5" r="2" ${F}/>`;
const CLOCK = CIRCLE_SOFT + `<path d="M12 7.4V12L15.2 14" ${ST}/>`;
const LOCK =
  `<path d="M7.8 10.5V7.8C7.8 5.4 9.7 3.5 12 3.5C14.3 3.5 16.2 5.4 16.2 7.8V10.5" fill="none" stroke="{C}" stroke-width="2.4" stroke-linecap="round"/>` +
  `<rect x="4.8" y="9.8" width="14.4" height="11.2" rx="2.8" ${F}/>` +
  `<circle cx="12" cy="14.5" r="1.5" ${S}/>` +
  `<rect x="11.2" y="15" width="1.6" height="2.8" rx="0.8" ${S}/>`;
const STAR = "M12 2.6L14.8 8.3L21 9.2L16.5 13.6L17.6 19.8L12 16.8L6.4 19.8L7.5 13.6L3 9.2L9.2 8.3L12 2.6Z";
// The eye and the torch also get a crisp outline: a soft fill alone vanishes on see-through
// pills (Home's Hide) and the dark camera buttons (live QA 2026-12-12).
const EYE = `<path d="M2.2 12C4.8 7.2 8.2 5 12 5C15.8 5 19.2 7.2 21.8 12C19.2 16.8 15.8 19 12 19C8.2 19 4.8 16.8 2.2 12Z" ${F}/><path d="M2.2 12C4.8 7.2 8.2 5 12 5C15.8 5 19.2 7.2 21.8 12C19.2 16.8 15.8 19 12 19C8.2 19 4.8 16.8 2.2 12Z" ${ST}/>`;
const CLOUD = `<path d="M6.8 19.6H17.6C20 19.6 22 17.7 22 15.3C22 13.1 20.3 11.3 18.1 11C17.4 7.4 14.3 4.8 10.6 4.8C6.6 4.8 3.3 7.9 3.1 11.9C2.4 12.7 2 13.7 2 14.9C2 17.5 4.2 19.6 6.8 19.6Z" ${F}/>`;
const TAG =
  `<path d="M3 11.8V5.2C3 3.9 4 2.9 5.3 2.9H11.9C12.5 2.9 13.1 3.1 13.5 3.6L20.6 10.7C21.5 11.6 21.5 13 20.6 13.9L14 20.5C13.1 21.4 11.7 21.4 10.8 20.5L3.7 13.4C3.2 13 3 12.4 3 11.8Z" ${F}/>` +
  `<circle cx="7.6" cy="7.6" r="1.8" ${S}/>`;
const RECEIPT =
  `<path d="M5 3.5C5 2.7 5.7 2 6.5 2H17.5C18.3 2 19 2.7 19 3.5V21.2L16.6 19.6L14.3 21.2L12 19.6L9.7 21.2L7.4 19.6L5 21.2V3.5Z" ${F}/>` +
  `<rect x="8" y="7.5" width="8" height="1.8" rx="0.9" ${S}/>` +
  `<rect x="8" y="11.2" width="8" height="1.8" rx="0.9" ${S}/>` +
  `<rect x="8" y="14.9" width="5" height="1.8" rx="0.9" ${S}/>`;
const PERSON =
  `<circle cx="9.2" cy="7.8" r="3.8" ${S}/>` +
  `<path d="M2.8 20C2.8 16 5.7 13.4 9.2 13.4C12.7 13.4 15.6 16 15.6 20H2.8Z" ${S}/>`;
const BUBBLE =
  `<path d="M5.5 3.8H18.5C20.2 3.8 21.5 5.1 21.5 6.8V14.2C21.5 15.9 20.2 17.2 18.5 17.2H11L6.2 20.8V17.2H5.5C3.8 17.2 2.5 15.9 2.5 14.2V6.8C2.5 5.1 3.8 3.8 5.5 3.8Z" ${F}/>` +
  `<circle cx="8" cy="10.5" r="1.4" ${S}/>` +
  `<circle cx="12" cy="10.5" r="1.4" ${S}/>` +
  `<circle cx="16" cy="10.5" r="1.4" ${S}/>`;
const QR =
  `<rect x="3.2" y="3.2" width="7.2" height="7.2" rx="1.6" ${F}/>` +
  `<rect x="5.4" y="5.4" width="2.8" height="2.8" rx="0.6" ${S}/>` +
  `<rect x="13.6" y="3.2" width="7.2" height="7.2" rx="1.6" ${F}/>` +
  `<rect x="15.8" y="5.4" width="2.8" height="2.8" rx="0.6" ${S}/>` +
  `<rect x="3.2" y="13.6" width="7.2" height="7.2" rx="1.6" ${F}/>` +
  `<rect x="5.4" y="15.8" width="2.8" height="2.8" rx="0.6" ${S}/>` +
  `<rect x="13.6" y="13.6" width="3" height="3" rx="0.8" ${F}/>` +
  `<rect x="17.8" y="13.6" width="3" height="7.2" rx="0.8" ${S}/>` +
  `<rect x="13.6" y="17.8" width="3" height="3" rx="0.8" ${S}/>`;
const FRAME = `<path d="M3.2 8V5.2C3.2 4.1 4.1 3.2 5.2 3.2H8M16 3.2H18.8C19.9 3.2 20.8 4.1 20.8 5.2V8M20.8 16V18.8C20.8 19.9 19.9 20.8 18.8 20.8H16M8 20.8H5.2C4.1 20.8 3.2 19.9 3.2 18.8V16" ${ST}/>`;
const BULB =
  `<path d="M12 2.6C8.1 2.6 5 5.7 5 9.6C5 12.1 6.3 14.2 8.4 15.4V17.2H15.6V15.4C17.7 14.2 19 12.1 19 9.6C19 5.7 15.9 2.6 12 2.6Z" ${F}/>` +
  `<rect x="8.8" y="17.2" width="6.4" height="3.6" rx="1.4" ${S}/>` +
  `<path d="M12 8.5V12.5" ${ST}/>`;
const WALLET =
  `<path d="M5.5 7.5L15.8 3.6C16.7 3.3 17.6 3.9 17.6 4.8V8H5.5V7.5Z" ${F}/>` +
  `<rect x="2.8" y="6.8" width="18.4" height="13.8" rx="3" ${F}/>` +
  `<rect x="14.2" y="11" width="7.2" height="5.2" rx="1.8" ${S}/>`;
const TORCH_SOFT = `<path d="M7.8 5.2H16.2V8.2L14 11.4V20.5C14 21.1 13.5 21.5 13 21.5H11C10.5 21.5 10 21.1 10 20.5V11.4L7.8 8.2V5.2Z" ${F}/><path d="M7.8 5.2H16.2V8.2L14 11.4V20.5C14 21.1 13.5 21.5 13 21.5H11C10.5 21.5 10 21.1 10 20.5V11.4L7.8 8.2V5.2Z" ${ST}/>`;

export const SARRY_MARKS: Record<string, string> = {
  // ── Plain actions ──
  add: `<path d="M12 4.5V19.5M4.5 12H19.5" ${ST}/>`,
  remove: `<path d="M4.5 12H19.5" ${ST}/>`,
  close: `<path d="M6 6L18 18M18 6L6 18" ${ST}/>`,
  cancel: CIRCLE_SOFT + `<path d="M9 9L15 15M15 9L9 15" ${ST}/>`,
  check: `<path d="M4.5 12.5L9.5 17.5L19.5 6.5" ${ST}/>`,
  "check-circle": CIRCLE_SOFT + `<path d="M8.2 12.2L10.8 14.8L16 9.2" ${ST}/>`,
  "radio-button-unchecked": `<circle cx="12" cy="12" r="8.5" fill="none" stroke="{C}" stroke-width="2.2"/>`,
  "add-circle": CIRCLE_SOFT + `<path d="M12 8V16M8 12H16" ${ST}/>`,
  "done-all": `<path d="M2.5 12.5L7 17L15.5 7.5M11.5 15.5L13 17L21.5 7.5" ${ST}/>`,
  undo: `<path d="M8.5 5L4 9.5L8.5 14M4.5 9.5H14C17 9.5 19.5 12 19.5 15C19.5 18 17 20.5 14 20.5H9" ${ST}/>`,
  replay: `<path d="M7.2 7.2A7 7 0 1 1 5 12M7.2 3.2V7.2H3.2" ${ST}/>`,
  delete:
    `<rect x="4" y="6" width="16" height="2.4" rx="1.2" ${S}/>` +
    `<rect x="8.8" y="3.2" width="6.4" height="2.8" rx="1.2" ${F}/>` +
    `<path d="M6 8.4H18L17.1 19.2C17 20.3 16.1 21 15 21H9C7.9 21 7 20.3 6.9 19.2L6 8.4Z" ${F}/>` +
    `<path d="M10 11.5V17.5M14 11.5V17.5" fill="none" stroke="{C}" stroke-width="1.9" stroke-linecap="round"/>`,
  edit:
    `<path d="M4 20L5 15.8L15.2 5.6C16 4.8 17.3 4.8 18.1 5.6L18.4 5.9C19.2 6.7 19.2 8 18.4 8.8L8.2 19L4 20Z" ${F}/>` +
    `<path d="M13.5 7.3L16.7 10.5M4 20L8.2 19L5 15.8Z" ${ST}/>`,
  share:
    `<path d="M8.5 10.8L15.5 6.8M8.5 13.2L15.5 17.2" fill="none" stroke="{C}" stroke-opacity="0.4" stroke-width="2.2" stroke-linecap="round"/>` +
    `<circle cx="17.5" cy="5.5" r="3" ${S}/>` +
    `<circle cx="6.5" cy="12" r="3" ${S}/>` +
    `<circle cx="17.5" cy="18.5" r="3" ${S}/>`,
  send: `<path d="M3 4.2L21 12L3 19.8L6.2 12L3 4.2Z" ${F}/><path d="M6.2 12H14.5" ${ST}/>`,
  search:
    `<path d="M15.4 15.4L20.5 20.5" fill="none" stroke="{C}" stroke-width="2.8" stroke-linecap="round"/>` +
    `<circle cx="10.4" cy="10.4" r="6.8" ${F}/>` +
    `<circle cx="10.4" cy="10.4" r="6.8" fill="none" stroke="{C}" stroke-width="2.2"/>`,
  "play-arrow": `<path d="M7.5 4.8C7.5 4 8.4 3.5 9.1 3.9L19.6 10.9C20.2 11.3 20.2 12.7 19.6 13.1L9.1 20.1C8.4 20.5 7.5 20 7.5 19.2V4.8Z" ${S}/>`,
  "playlist-add": `<path d="M3.5 6.5H15M3.5 11.5H15M3.5 16.5H10M17.5 13V20M14 16.5H21" ${ST}/>`,
  fullscreen: `<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15" ${ST}/>`,
  "open-in-new": `<path d="M10 6.5H5.5C4.4 6.5 3.5 7.4 3.5 8.5V18.5C3.5 19.6 4.4 20.5 5.5 20.5H15.5C16.6 20.5 17.5 19.6 17.5 18.5V14M13.5 3.5H20.5V10.5M20.5 3.5L11 13" ${ST}/>`,
  block:
    CIRCLE_SOFT +
    `<circle cx="12" cy="12" r="8" fill="none" stroke="{C}" stroke-width="2.2"/>` +
    `<path d="M6.4 17.6L17.6 6.4" ${ST}/>`,
  backspace:
    `<path d="M8.5 4.8H19C20.4 4.8 21.5 5.9 21.5 7.3V16.7C21.5 18.1 20.4 19.2 19 19.2H8.5L2.6 12L8.5 4.8Z" ${F}/>` +
    `<path d="M11.6 9.4L16.4 14.6M16.4 9.4L11.6 14.6" ${ST}/>`,

  // ── Arrows ──
  "chevron-right": `<path d="M9.5 5.5L16 12L9.5 18.5" ${ST}/>`,
  "arrow-back": `<path d="M19.5 12H5M11 6L5 12L11 18" ${ST}/>`,
  "arrow-forward": `<path d="M4.5 12H19M13 6L19 12L13 18" ${ST}/>`,
  "arrow-upward": `<path d="M12 19.5V5M6 11L12 5L18 11" ${ST}/>`,
  "arrow-downward": `<path d="M12 4.5V19M6 13L12 19L18 13" ${ST}/>`,
  "expand-more": `<path d="M5.5 9L12 15.5L18.5 9" ${ST}/>`,
  "expand-less": `<path d="M5.5 15L12 8.5L18.5 15" ${ST}/>`,
  "trending-up": `<path d="M3.5 17L9.5 11L13 14.5L20.5 7M15 7H20.5V12.5" ${ST}/>`,
  "trending-down": `<path d="M3.5 7L9.5 13L13 9.5L20.5 17M15 17H20.5V11.5" ${ST}/>`,

  // ── Little signs ──
  "more-horiz": `<circle cx="5.2" cy="12" r="2.2" ${S}/><circle cx="12" cy="12" r="2.2" ${F}/><circle cx="18.8" cy="12" r="2.2" ${S}/>`,
  apps:
    `<rect x="3.5" y="3.5" width="4.4" height="4.4" rx="1.2" ${S}/><rect x="9.8" y="3.5" width="4.4" height="4.4" rx="1.2" ${F}/><rect x="16.1" y="3.5" width="4.4" height="4.4" rx="1.2" ${S}/>` +
    `<rect x="3.5" y="9.8" width="4.4" height="4.4" rx="1.2" ${F}/><rect x="9.8" y="9.8" width="4.4" height="4.4" rx="1.2" ${S}/><rect x="16.1" y="9.8" width="4.4" height="4.4" rx="1.2" ${F}/>` +
    `<rect x="3.5" y="16.1" width="4.4" height="4.4" rx="1.2" ${S}/><rect x="9.8" y="16.1" width="4.4" height="4.4" rx="1.2" ${F}/><rect x="16.1" y="16.1" width="4.4" height="4.4" rx="1.2" ${S}/>`,
  info: CIRCLE_SOFT + `<path d="M12 11.2V16.4" ${ST}/><circle cx="12" cy="7.8" r="1.3" ${S}/>`,
  "info-outline": CIRCLE_SOFT + `<path d="M12 11.2V16.4" ${ST}/><circle cx="12" cy="7.8" r="1.3" ${S}/>`,
  warning:
    `<path d="M10.4 4.2C11.1 2.9 12.9 2.9 13.6 4.2L21 17.6C21.7 18.9 20.8 20.5 19.3 20.5H4.7C3.2 20.5 2.3 18.9 3 17.6L10.4 4.2Z" ${F}/>` +
    `<path d="M12 9.4V13.8" ${ST}/>` +
    `<circle cx="12" cy="17" r="1.2" ${S}/>`,
  visibility: EYE + `<circle cx="12" cy="12" r="3.4" ${S}/>`,
  "visibility-off": EYE + `<circle cx="12" cy="12" r="3" ${S}/><path d="M4 4L20 20" ${ST}/>`,
  star: `<path d="${STAR}" ${S}/>`,
  "star-border": `<path d="${STAR}" ${ST}/>`,
  "star-outline": `<path d="${STAR}" ${ST}/>`,
  "sort-by-alpha": `<path d="M3.5 18L7.5 6L11.5 18M5 14H10M14 7H20L14 17H20" ${ST}/>`,
  lightbulb: BULB,
  insights: BULB,
  "local-fire-department":
    `<path d="M12.2 2.4C14.4 5.8 18.8 8.4 18.8 14C18.8 18 15.8 21.4 12 21.4C8.2 21.4 5.2 18 5.2 14C5.2 10.6 7.2 8.4 8.6 6.8C8.9 9 9.9 10.2 11 10.6C10.5 7.4 11 4.6 12.2 2.4Z" ${F}/>` +
    `<path d="M12 13C13.6 14.2 14.8 15.6 14.8 17.4C14.8 19.1 13.5 20.4 12 20.4C10.5 20.4 9.2 19.1 9.2 17.4C9.2 15.6 10.4 14.2 12 13Z" ${S}/>`,
  tune:
    `<rect x="3" y="6.4" width="18" height="2.4" rx="1.2" ${F}/>` +
    `<rect x="3" y="15.2" width="18" height="2.4" rx="1.2" ${F}/>` +
    `<circle cx="15" cy="7.6" r="3.2" ${S}/>` +
    `<circle cx="9" cy="16.4" r="3.2" ${S}/>`,
  shield:
    `<path d="M12 2.8L19.8 5.8V11.6C19.8 16.4 16.5 20 12 21.5C7.5 20 4.2 16.4 4.2 11.6V5.8L12 2.8Z" ${F}/>` +
    `<path d="M8.6 12.2L11 14.6L15.6 9.8" ${ST}/>`,
  "bar-chart":
    `<rect x="3.5" y="13" width="4.4" height="8" rx="1.4" ${F}/>` +
    `<rect x="9.8" y="8.5" width="4.4" height="12.5" rx="1.4" ${S}/>` +
    `<rect x="16.1" y="4" width="4.4" height="17" rx="1.4" ${S}/>`,
  speed:
    `<path d="M3 16.6C3 11.5 7 7.4 12 7.4C17 7.4 21 11.5 21 16.6H3Z" ${F}/>` +
    `<rect x="3" y="16.2" width="18" height="3.2" rx="1.4" ${S}/>` +
    `<path d="M12 16.2L15.8 11.4" ${ST}/>` +
    `<circle cx="12" cy="16.2" r="2" ${S}/>`,
  "bug-report":
    `<path d="M10.2 4.6L8.4 2.6M13.8 4.6L15.6 2.6M5 12H3M21 12H19M5.8 16.6L3.8 18.2M18.2 16.6L20.2 18.2" fill="none" stroke="{C}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="12" cy="6.8" r="3" ${S}/>` +
    `<ellipse cx="12" cy="14.2" rx="6.4" ry="7" ${F}/>` +
    `<path d="M12 8.5V20.5" fill="none" stroke="{C}" stroke-width="1.8" stroke-linecap="round"/>`,
  calculate:
    `<rect x="4.5" y="2.8" width="15" height="18.4" rx="2.8" ${F}/>` +
    `<rect x="7.5" y="5.6" width="9" height="3.4" rx="1" ${S}/>` +
    `<circle cx="8.8" cy="12.5" r="1.2" ${S}/><circle cx="12" cy="12.5" r="1.2" ${S}/><circle cx="15.2" cy="12.5" r="1.2" ${S}/>` +
    `<circle cx="8.8" cy="16.5" r="1.2" ${S}/><circle cx="12" cy="16.5" r="1.2" ${S}/><circle cx="15.2" cy="16.5" r="1.2" ${S}/>`,

  // ── Things (flat monochrome twins) ──
  "photo-camera": CAM_SOFT + `<circle cx="12" cy="13.2" r="3.6" ${S}/>`,
  "add-a-photo": CAM_SOFT + `<path d="M12 10.6V15.8M9.4 13.2H14.6" ${ST}/>`,
  cameraswitch: CAM_SOFT + `<path d="M9.4 13.2A2.6 2.6 0 0 1 14 11.4M14.6 13.2A2.6 2.6 0 0 1 10 15" ${ST}/>`,
  image: PICTURE,
  "photo-library": PICTURE,
  "photo-size-select-small": PICTURE,
  "flashlight-on":
    TORCH_SOFT +
    `<path d="M5 3.2L6.5 4.7M19 3.2L17.5 4.7M12 2V3.4" ${ST}/>` +
    `<circle cx="12" cy="14.5" r="1.4" ${S}/>`,
  "flashlight-off": TORCH_SOFT + `<path d="M4 4L20 20" ${ST}/>`,
  lock: LOCK,
  "lock-clock": LOCK,
  key:
    `<circle cx="7.8" cy="12" r="4.4" ${F}/>` +
    `<circle cx="7.8" cy="12" r="2" ${S}/>` +
    `<path d="M12 12H20.8M17.6 12V15.4M20.8 12V14.6" ${ST}/>`,
  fingerprint: `<path d="M7 18.5C6 16.5 5.5 14.3 5.5 12A6.5 6.5 0 0 1 18.5 12V13M9.3 19.8C8.7 17.6 8.5 15 8.5 12A3.5 3.5 0 0 1 15.5 12C15.5 15 15.1 17.4 14.3 19.5M12 12V15.8" ${ST}/>`,
  schedule: CLOCK,
  history: CLOCK,
  event:
    `<rect x="3.2" y="4.8" width="17.6" height="16" rx="2.8" ${F}/>` +
    `<path d="M3.2 7.6C3.2 6 4.4 4.8 6 4.8H18C19.6 4.8 20.8 6 20.8 7.6V10H3.2V7.6Z" ${S}/>` +
    `<rect x="7.2" y="2.8" width="2.2" height="3.8" rx="1.1" ${S}/>` +
    `<rect x="14.6" y="2.8" width="2.2" height="3.8" rx="1.1" ${S}/>` +
    `<rect x="12.6" y="12.8" width="4.4" height="4.4" rx="1.1" ${S}/>`,
  phone:
    `<rect x="6" y="2.4" width="12" height="19.2" rx="2.8" ${F}/>` +
    `<rect x="8.2" y="5" width="7.6" height="11.2" rx="1.2" ${S}/>` +
    `<rect x="10.2" y="18.2" width="3.6" height="1.6" rx="0.8" ${S}/>`,
  chat: BUBBLE,
  "person-add": PERSON + `<path d="M18.6 8V14M15.6 11H21.6" ${ST}/>`,
  groups:
    `<circle cx="16.4" cy="9" r="3" ${F}/>` +
    `<path d="M14.2 19.8H21.2C21.2 16.4 19 14.2 16.4 14.2C15.5 14.2 14.8 14.5 14.2 15V19.8Z" ${F}/>` +
    PERSON,
  label: TAG,
  "price-check": TAG,
  receipt: RECEIPT,
  "receipt-long": RECEIPT,
  description:
    `<path d="M6 2.8H13.8L18.8 7.8V19.2C18.8 20.3 17.9 21.2 16.8 21.2H7.2C6.1 21.2 5.2 20.3 5.2 19.2V4.8C5.2 3.7 6 2.8 6 2.8Z" ${F}/>` +
    `<path d="M13.8 2.8V7.8H18.8L13.8 2.8Z" ${S}/>` +
    `<rect x="8.2" y="11.5" width="7.6" height="1.8" rx="0.9" ${S}/>` +
    `<rect x="8.2" y="15.2" width="5.4" height="1.8" rx="0.9" ${S}/>`,
  print:
    `<rect x="6.8" y="3.2" width="10.4" height="5.5" rx="1.4" ${F}/>` +
    `<rect x="3" y="8" width="18" height="8.5" rx="2.5" ${S}/>` +
    `<rect x="6.8" y="13.5" width="10.4" height="7.2" rx="1.4" ${F}/>`,
  "qr-code-2": QR,
  "qr-code-scanner": FRAME + `<rect x="5" y="11" width="14" height="2.2" rx="1.1" ${F}/>`,
  "barcode-reader":
    FRAME +
    `<rect x="7.4" y="8" width="1.6" height="8" rx="0.8" ${S}/>` +
    `<rect x="10.2" y="8" width="2.6" height="8" rx="0.8" ${S}/>` +
    `<rect x="14" y="8" width="2.6" height="8" rx="0.8" ${F}/>`,
  "shopping-cart": CART,
  "point-of-sale": CART,
  "remove-shopping-cart":
    `<path d="M5.6 7H20.8L19.4 14.5C19.2 15.3 18.5 15.8 17.7 15.8H8.4L5.6 7Z" ${F}/>` +
    `<circle cx="9.2" cy="19.5" r="1.8" ${F}/>` +
    `<circle cx="17.2" cy="19.5" r="1.8" ${F}/>` +
    `<path d="M3.5 3.5L20.5 20.5" ${ST}/>`,
  "shopping-basket":
    `<path d="M8.5 9V7C8.5 5 10 3.5 12 3.5C14 3.5 15.5 5 15.5 7V9" ${ST}/>` +
    `<path d="M3.5 8.5H20.5L19.1 19.2C18.9 20.4 17.9 21.2 16.7 21.2H7.3C6.1 21.2 5.1 20.4 4.9 19.2L3.5 8.5Z" ${F}/>` +
    `<rect x="8.5" y="13.5" width="7" height="2" rx="1" ${S}/>`,
  payments:
    `<rect x="2.2" y="5.5" width="19.6" height="13" rx="2.8" ${F}/>` +
    `<circle cx="12" cy="12" r="3.2" ${S}/>`,
  "account-balance-wallet": WALLET,
  savings: WALLET,
  inventory: BOX + `<rect x="9.5" y="12.5" width="5" height="2" rx="1" ${S}/>`,
  "inventory-2": BOX + `<rect x="9.5" y="12.5" width="5" height="2" rx="1" ${S}/>`,
  archive: BOX + `<rect x="9.5" y="12.5" width="5" height="2" rx="1" ${S}/>`,
  unarchive: BOX + `<path d="M12 18.2V12.5M9.5 14.8L12 12.2L14.5 14.8" ${ST}/>`,
  "menu-book":
    `<path d="M12 6.2C9.5 4.4 6.5 4 3 4.6V18.6C6.5 18 9.5 18.4 12 20.2V6.2Z" ${S}/>` +
    `<path d="M12 6.2C14.5 4.4 17.5 4 21 4.6V18.6C17.5 18 14.5 18.4 12 20.2V6.2Z" ${F}/>`,
  checklist: `<path d="M3.5 7.5L5.2 9.2L8.2 6.2M3.5 15.5L5.2 17.2L8.2 14.2M11 7.8H20.5M11 15.8H20.5" ${ST}/>`,
  "cloud-upload": CLOUD + `<path d="M12 16.8V10.6M9.4 13L12 10.4L14.6 13" ${ST}/>`,
  "cloud-download": CLOUD + `<path d="M12 10.4V16.6M9.4 14.2L12 16.8L14.6 14.2" ${ST}/>`,
};
