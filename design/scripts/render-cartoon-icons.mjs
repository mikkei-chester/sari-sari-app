// Renders every cartoon icon (src/icons/cartoonIcons.ts) big, at phone sizes,
// and greyed out ("off"), into design/icons/cartoon-icons-sheet.png with
// headless Edge, to check they look like ONE set.
// Run from the project folder: node --experimental-strip-types design/scripts/render-cartoon-icons.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
const { CARTOON_ICONS, ICON_COLORS } = await import("../../src/icons/cartoonIcons.ts");

function svg(inner, mode, size) {
  let body = inner;
  for (const [key, value] of Object.entries(ICON_COLORS[mode])) body = body.replaceAll(`{${key}}`, value);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">${body}</svg>`;
}
const names = Object.keys(CARTOON_ICONS);
const cells = names.map((n) => `<div class="c"><div class="big">${svg(CARTOON_ICONS[n], "on", 112)}</div>
  <div class="row">${svg(CARTOON_ICONS[n], "on", 28)}${svg(CARTOON_ICONS[n], "on", 22)}${svg(CARTOON_ICONS[n], "off", 28)}</div>
  <div class="row dark">${svg(CARTOON_ICONS[n], "onDark", 28)}${svg(CARTOON_ICONS[n], "onDark", 22)}${svg(CARTOON_ICONS[n], "offDark", 28)}</div><p>${n}</p></div>`).join("");
const html = `<html><body style="margin:0;background:#f8f5ef;font:13px sans-serif;color:#1b1e1d">
<style>.g{display:grid;grid-template-columns:repeat(5,200px)}.c{border:1px solid #e6e1d8;padding:10px;display:grid;justify-items:center;gap:6px}.row{display:flex;gap:10px;align-items:center}.dark{background:#1b1e1d;padding:6px 10px;border-radius:8px}p{margin:0}</style>
<div class="g">${cells}</div></body></html>`;
const dir = resolve("design/icons");
writeFileSync(dir + "/cartoon.html", html);
const rows = Math.ceil(names.length / 5);
execFileSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars",
  `--screenshot=${dir}/cartoon-icons-sheet.png`, `--window-size=1000,${rows * 240 + 10}`, "file:///" + dir.split("\\").join("/") + "/cartoon.html"]);
unlinkSync(dir + "/cartoon.html");
console.log(names.length, "icons");
