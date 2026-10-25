// Makes Sarry's logo files: her face in a green badge + the word "Sarry"
// (Baloo 2 ExtraBold), the one logo picked on 2026-10-25. Renders each
// version with headless Edge on a see-through background, at the SAME sizes
// as the old files, so the app's code doesn't change.
// Run from the project folder (needs internet for the font):
//   node design/scripts/make-face-logo.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";

const HEAD = "data:image/png;base64," + readFileSync("assets/mascot/sarry-head.png").toString("base64");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TMP = resolve("design/logo/_render.html");

// name → [width, height, word color, badge ring color]
const VERSIONS = {
  "sarry-logo-light": [729, 240, "#145A37", "#1E3A2B"], // light screens
  "sarry-logo-dark": [729, 240, "#5FD18F", "#D7EFE0"], // dark screens
  "sarry-logo-white": [560, 197, "#FFFFFF", "#FFFFFF"], // on the brand green (opening, splash)
};

for (const [name, [w, h, word, ring]] of Object.entries(VERSIONS)) {
  const badge = Math.round(h * 0.92);
  const html = `<html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=block">
<style>
html,body{margin:0;background:transparent;width:${w}px;height:${h}px;overflow:hidden}
.l{width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;gap:${Math.round(h * 0.07)}px}
.b{width:${badge}px;height:${badge}px;border-radius:50%;background:#1F8A50;border:${Math.round(h * 0.03)}px solid ${ring};box-sizing:border-box;overflow:hidden;display:grid;place-items:center;flex:none}
.b img{width:96%;height:96%;object-fit:contain;margin-top:8%}
.w{font:800 ${Math.round(h * 0.66)}px/1 "Baloo 2",sans-serif;color:${word};letter-spacing:1px;margin-top:${Math.round(h * 0.06)}px}
</style></head><body><div class="l"><span class="b"><img src="${HEAD}"></span><span class="w">Sarry</span></div></body></html>`;
  writeFileSync(TMP, html);
  execFileSync(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
    "--virtual-time-budget=5000", `--screenshot=${resolve("assets/images/" + name + ".png")}`, `--window-size=${w},${h}`,
    "file:///" + TMP.split("\\").join("/")]);
  console.log("made", name, w + "×" + h);
}
unlinkSync(TMP);
