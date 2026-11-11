// Builds the "Sarry logo directions" preview page.
import { readFileSync, writeFileSync } from "node:fs";
const ROOT = "D:/Projects/sari-sari-app/";
const OUT = "C:/Users/MYPC~1/AppData/Local/Temp/claude/d--Projects-sari-sari-app/ab4f42fd-07ba-4159-8ee3-16201738201f/scratchpad/sarry-logo-directions.html";
const b64 = (p) => "data:image/png;base64," + readFileSync(ROOT + p).toString("base64");
const HEAD = b64("assets/mascot/sarry-head.png");
const OLD = b64("assets/images/sarry-logo-light.png");

const O = "#1E3A2B", G = "#1F8A50", Y = "#F4C542", C = "#FFFDF7";

// A · the tag, drawn like the cartoon icons (thick outline, flat fills)
function tag(outline, size) {
  return `<svg viewBox="0 0 100 110" width="${size}" height="${size * 1.1}" aria-hidden="true">
    <g transform="rotate(-14 50 58)">
      <path d="M50 30 C44 14 34 6 40 2" fill="none" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>
      <path d="M50 30 C44 14 34 6 40 2" fill="none" stroke="${outline}" stroke-width="9" stroke-linecap="round" opacity="0"/>
      <path d="M22 44 L50 22 L78 44 V92 a8 8 0 0 1 -8 8 H30 a8 8 0 0 1 -8 -8 Z" fill="${G}" stroke="${outline}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="50" cy="38" r="5.5" fill="${C}" stroke="${outline}" stroke-width="4"/>
      <text x="50" y="86" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="40"
        fill="${Y}" stroke="${outline}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">₱</text>
    </g></svg>`;
}

function dirA(dark, scale) {
  const word = dark ? "#FFFFFF" : "#145A37";
  const edge = dark ? O : "transparent";
  return `<div class="lockup" style="--s:${scale}">${tag(O, 96 * scale)}
    <span class="wordA" style="color:${word};-webkit-text-stroke:${dark ? 0 : 0}px ${edge}">Sarry</span></div>`;
}
function dirB(dark, scale) {
  const word = dark ? "#FFFFFF" : "#145A37";
  return `<div class="lockup" style="--s:${scale}"><span class="badge" style="width:${78 * scale}px;height:${78 * scale}px"><img src="${HEAD}" alt=""></span>
    <span class="wordB" style="color:${word}">Sarry</span></div>`;
}

function header(logoFn, dark) {
  const bg = dark ? "linear-gradient(180deg,#25513b,#1b1e1d)" : "linear-gradient(180deg,#c6e7d3,#f8f5ef)";
  return `<div class="hdr" style="background:${bg};color:${dark ? "#c3ccc7" : "#5e6360"}">
    <div>${logoFn(dark, 0.42)}<small>Mikkei's Store</small></div><span class="bellx">●</span></div>`;
}

function direction(id, name, lead, logoFn, good, watch) {
  return `<section class="dir">
    <h2>${name}</h2><p>${lead}</p>
    <div class="stage light">${logoFn(false, 1)}</div>
    <div class="stage dark">${logoFn(true, 1)}</div>
    <div class="pair"><figure>${header(logoFn, false)}<figcaption>Home header, light</figcaption></figure>
      <figure>${header(logoFn, true)}<figcaption>Home header, dark</figcaption></figure></div>
    <dl class="why"><div><dt>Good</dt><dd>${good}</dd></div><div><dt>Watch</dt><dd>${watch}</dd></div></dl>
  </section>`;
}

const html = `<title>Sarry Logo Directions</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Baloo+2:wght@800&family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500&display=swap">
<style>
/* Layout: the current logo as reference, then two directions side by side, each big + in the real header */
:root { --page:#f2efe8; --ink:#1b1e1d; --sub:#5e6360; --accent:#1b7f4b; --card:#ffffff; --rule:#e2ddd2;
  --display:"Plus Jakarta Sans","Segoe UI",system-ui,sans-serif; --body:"Inter","Segoe UI",system-ui,sans-serif; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --page:#151817; --ink:#eef2ef; --sub:#a9b1ac; --accent:#4cc184; --card:#202523; --rule:#2c312e; color-scheme:dark; } }
:root[data-theme="dark"] { --page:#151817; --ink:#eef2ef; --sub:#a9b1ac; --accent:#4cc184; --card:#202523; --rule:#2c312e; color-scheme:dark; }
body { background:var(--page); color:var(--ink); font-family:var(--body); }
main { max-width:1140px; margin:0 auto; padding-block:28px 56px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; gap:26px; }
h1 { font:800 clamp(1.6rem,3.6vw,2.3rem)/1.15 var(--display); margin:0; text-wrap:balance; }
h1 em { font-style:normal; color:var(--accent); }
.lead { color:var(--sub); max-width:64ch; margin:8px 0 0; }
.now { display:flex; align-items:center; gap:16px; flex-wrap:wrap; background:var(--card); border:1px solid var(--rule); border-radius:16px; padding:12px 16px; }
.now img { height:44px; background:#fff; border-radius:8px; padding:4px 8px; }
.now p { margin:0; color:var(--sub); font-size:.9rem; max-width:60ch; }
.dirs { display:grid; grid-template-columns:repeat(auto-fit,minmax(330px,1fr)); gap:22px; }
.dir { display:grid; gap:12px; align-content:start; min-width:0; }
.dir h2 { font:700 1.2rem var(--display); margin:0; }
.dir > p { margin:0; color:var(--sub); font-size:.92rem; }
.stage { border-radius:18px; min-height:150px; display:grid; place-items:center; padding:18px; }
.stage.light { background:#f8f5ef; border:1px solid #e8e5dd; }
.stage.dark { background:#1b1e1d; }
.lockup { display:flex; align-items:center; gap:calc(10px * var(--s)); }
.wordA { font:700 calc(64px * var(--s))/1 Fredoka, sans-serif; letter-spacing:.5px; }
.wordB { font:800 calc(66px * var(--s))/1 "Baloo 2", sans-serif; letter-spacing:.5px; }
.badge { border-radius:50%; background:#1F8A50; border:calc(5px * var(--s)) solid #1E3A2B; display:grid; place-items:center; overflow:hidden; box-sizing:border-box; }
.badge img { width:118%; height:118%; object-fit:cover; margin-top:12%; }
.pair { display:flex; gap:10px; flex-wrap:wrap; }
.pair figure { margin:0; display:grid; gap:4px; }
.hdr { width:220px; border-radius:16px; padding:12px 12px 22px; display:flex; justify-content:space-between; align-items:flex-start; border:1px solid var(--rule); }
.hdr small { display:block; font-size:10px; margin-top:3px; }
.bellx { width:28px; height:28px; border-radius:50%; background:#fff; color:#e5534b; font-size:8px; display:grid; place-items:start end; padding:3px; box-sizing:border-box; }
figcaption { font:600 .74rem var(--display); color:var(--sub); }
.why { margin:0; display:grid; gap:6px; font-size:.9rem; }
.why div { display:grid; grid-template-columns:64px 1fr; gap:8px; }
.why dt { font:700 .72rem/1.9 var(--display); letter-spacing:.06em; text-transform:uppercase; color:var(--sub); }
.why dd { margin:0; }
.pick { background:color-mix(in srgb, var(--accent) 14%, transparent); border-radius:14px; padding:14px 16px; max-width:72ch; margin:0; }
.pick strong { font-family:var(--display); }
</style>
<main>
  <div><h1>A new <em>logo</em> for Sarry</h1>
  <p class="lead">Two directions that match the new cartoon icons. Each is shown big on light and dark, and at real size in Home's header with the mint glow. The app icon stays Sarry's face either way.</p></div>
  <div class="now"><img src="${OLD}" alt="The current Sarry logo"><p><b>Now:</b> a flat green tag with ₱ and a round wordmark. Solid, but it has no outline, so it doesn't match the cartoon icons.</p></div>
  <div class="dirs">
    ${direction("A", "A · Cartoon tag", "The same tag and ₱, redrawn like the icons: thick dark outline, flat green, a yellow ₱. Wordmark in Fredoka, a rounded, friendly font.", dirA,
      "Keeps what people already know (the tag, the ₱) and finally matches the icons. Reads well small.",
      "Familiar more than fresh.")}
    ${direction("B", "B · Sarry badge", "Sarry's face in a round green badge, next to a chunky, warm wordmark (Baloo 2). The mascot becomes the logo.", dirB,
      "Very personal: Sarry is the brand, and the logo matches the app icon.",
      "At header size her face gets small; the ₱ / store idea is lost.")}
  </div>
  <p class="pick"><strong>Recommendation: A · Cartoon tag.</strong> It keeps the tag and ₱ your parents already recognize, matches the icons exactly, and stays clear at header size. Sarry's face already lives in the app icon and all over the app.</p>
</main>
`;
writeFileSync(OUT, html);
console.log("ok", html.length);
