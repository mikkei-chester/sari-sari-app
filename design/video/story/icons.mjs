// Saves the app's own icons as svg files:  node icons.mjs <folder> <icon names...>
import { writeFileSync } from "node:fs";
import { CARTOON_ICONS, ICON_COLORS } from "../../../src/icons/cartoonIcons.ts";
const [folder, ...names] = process.argv.slice(2);
for (const name of names) {
  if (!CARTOON_ICONS[name]) throw new Error("no icon " + name + ". There are: " + Object.keys(CARTOON_ICONS).join(" "));
  const shapes = CARTOON_ICONS[name].replace(/\{(\w+)\}/g, (_, key) => ICON_COLORS.on[key]);
  writeFileSync(`${folder}/icon-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250" viewBox="0 0 24 24">${shapes}</svg>`);
}
