// Makes the website's icons from the app's own cartoon icons, so the site and
// the app always draw the same thing.
// Run from the project folder:  node website/scripts/make-icons.mjs
// It writes website/icons/<name>.svg (light) and <name>-dark.svg (dark mode).

import { mkdirSync, writeFileSync } from "node:fs";
// Node 24 can read TypeScript files directly (it just drops the types)
import { CARTOON_ICONS, ICON_COLORS } from "../../src/icons/cartoonIcons.ts";

// Only the icons the website shows
const WANTED = [
  "sell", "scan", "camera", "utang", "qr", "receipts", "low-stock",
  "shopping-list", "insights", "counter", "pin-lock", "backup", "close-day",
  "phone", "language", "text-size", "remind", "sun", "catalogue",
];

// Swap every {X} token for a real color, like SarryIcon does in the app
function paint(drawing, colors) {
  let svg = drawing;
  for (const key of Object.keys(colors)) {
    svg = svg.split("{" + key + "}").join(colors[key]);
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + svg + "</svg>\n";
}

const folder = new URL("../icons/", import.meta.url);
mkdirSync(folder, { recursive: true });

for (const name of WANTED) {
  const drawing = CARTOON_ICONS[name];
  if (!drawing) {
    console.log("No icon called " + name + " in cartoonIcons.ts, skipped");
    continue;
  }
  writeFileSync(new URL(name + ".svg", folder), paint(drawing, ICON_COLORS.on));
  writeFileSync(new URL(name + "-dark.svg", folder), paint(drawing, ICON_COLORS.onDark));
}
console.log("Icons written to website/icons/");
