// Makes the website's icons and logos from the app's own files, so the site and
// the app always draw the same thing.
// Run from the project folder:  node website/scripts/make-icons.mjs
// It writes:
//   website/icons/<name>.svg and <name>-dark.svg  (every cartoon icon, light + dark)
//   website/icons/logo/                            (the logo pictures and the app icon)

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
// Node 24 can read TypeScript files directly (it just drops the types)
import { CARTOON_ICONS, ICON_COLORS } from "../../src/icons/cartoonIcons.ts";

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

// Every cartoon icon the app has
const names = Object.keys(CARTOON_ICONS);
for (const name of names) {
  const drawing = CARTOON_ICONS[name];
  writeFileSync(new URL(name + ".svg", folder), paint(drawing, ICON_COLORS.on));
  writeFileSync(new URL(name + "-dark.svg", folder), paint(drawing, ICON_COLORS.onDark));
}
console.log(names.length + " icons written to website/icons/");

// The logos: same pictures the app uses (assets/images) + the tag and the app icon (design/)
const logoFolder = new URL("logo/", folder);
mkdirSync(logoFolder, { recursive: true });
const LOGOS = [
  ["../../assets/images/sarry-logo-light.png", "sarry-logo-light.png"],
  ["../../assets/images/sarry-logo-dark.png", "sarry-logo-dark.png"],
  ["../../assets/images/sarry-logo-white.png", "sarry-logo-white.png"],
  ["../../design/logo/sarry-tag.png", "sarry-tag.png"],
  ["../../assets/images/icon.png", "sarry-app-icon.png"],
];
for (const [from, to] of LOGOS) {
  copyFileSync(new URL(from, import.meta.url), new URL(to, logoFolder));
}
console.log(LOGOS.length + " logos copied to website/icons/logo/");
