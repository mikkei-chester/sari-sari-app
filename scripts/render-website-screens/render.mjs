// Renders screens.html into the website's phone screenshots (540 x 1200 WebP).
//
// Usage (from the website worktree root):
//   node scripts/render-website-screens/render.mjs [outDir]
// outDir defaults to website/screens. Needs Playwright (the global install is used
// if the project has none; it drives the installed Edge, or PW_CHANNEL=chrome) and Python with Pillow for the WebP step.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(process.argv[2] || path.join(here, "../../website/screens"));
const pngDir = path.join(here, "out-png");
mkdirSync(pngDir, { recursive: true });

// Find Playwright: the project's own, else the global npm one
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  const globalRoot = execFileSync("npm", ["root", "-g"], { shell: true }).toString().trim();
  playwright = require(path.join(globalRoot, "@playwright/cli/node_modules/playwright"));
}

const screens = ["home", "home-products", "low-stock", "shopping-list", "utang", "sales-report", "services"];
const page_url = pathToFileURL(path.join(here, "screens.html")).href;

const browser = await playwright.chromium.launch({ channel: process.env.PW_CHANNEL || "msedge" });
// 360 x 800 points at 1.5x = 540 x 1200 pixels, the size of the other screens
const page = await browser.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1.5 });
for (const name of screens) {
  await page.goto(`${page_url}?screen=${name}`);
  await page.evaluate(() => document.fonts.ready);
  // wait for every picture (icons, Sarry, product photos)
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0));
  await page.screenshot({ path: path.join(pngDir, `${name}.png`) });
  console.log("rendered", name);
}
await browser.close();

// PNG → WebP (quality 88, like the old screens' size)
const py = `
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
for name in sys.argv[3:]:
    im = Image.open(os.path.join(src, name + ".png")).convert("RGB")
    assert im.size == (540, 1200), im.size
    im.save(os.path.join(dst, name + ".webp"), "WEBP", quality=88, method=6)
    print("wrote", name + ".webp")
`;
execFileSync("python", ["-c", py, pngDir, outDir, ...screens], { stdio: "inherit" });
