// Draws Home, Utang and Sales report at 3x (1080 x 2400) from the website's
// sample-data page, so the store pictures stay sharp. Only reads the website folder.
//   node design/store/sharp-screens.mjs <output folder>
import { execSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const out = process.argv[2];
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  const globalRoot = execSync("npm root -g").toString().trim();
  playwright = require(path.join(globalRoot, "@playwright/cli/node_modules/playwright"));
}
const site = "D:/Projects/sari-sari-website/scripts/render-website-screens/screens.html";
const browser = await playwright.chromium.launch({ channel: process.env.PW_CHANNEL || "msedge" });
const page = await browser.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 3 });
for (const screen of ["home", "utang", "sales-report"]) {
  await page.goto(`${pathToFileURL(site)}?screen=${screen}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0));
  await page.screenshot({ path: path.join(out, screen + ".png") });
  console.log("drew", screen);
}
await browser.close();
