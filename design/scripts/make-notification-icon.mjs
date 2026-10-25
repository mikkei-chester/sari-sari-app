// Makes the small icon Android shows for Sarry's reminders (status bar and
// notification): a WHITE price tag with the ₱ and the hole cut out, on a
// see-through background. Android only uses the shape (it ignores colors),
// so a simple, bold silhouette reads best at 24 dp.
// Run from the project folder: node design/scripts/make-notification-icon.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TMP = resolve("design/logo/_notif.html");
const OUT = resolve("assets/images/notification-icon.png");
const SIZE = 96;

const html = `<html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=block">
<style>html,body{margin:0;background:transparent;width:${SIZE}px;height:${SIZE}px;overflow:hidden}</style></head><body>
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 100 100">
  <defs><mask id="cut">
    <rect width="100" height="100" fill="black"/>
    <g transform="rotate(-14 50 54)">
      <path d="M24 38 L50 16 L76 38 V86 a7 7 0 0 1 -7 7 H31 a7 7 0 0 1 -7 -7 Z" fill="white"/>
      <circle cx="50" cy="33" r="6" fill="black"/>
      <text x="50" y="80" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="40" fill="black">₱</text>
    </g>
  </mask></defs>
  <rect width="100" height="100" fill="white" mask="url(#cut)"/>
</svg></body></html>`;
writeFileSync(TMP, html);
execFileSync(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
  "--virtual-time-budget=5000", `--screenshot=${OUT}`, `--window-size=${SIZE},${SIZE}`, "file:///" + TMP.split("\\").join("/")]);
unlinkSync(TMP);
console.log("made", OUT);
