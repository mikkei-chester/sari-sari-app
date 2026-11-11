// Builds the "Sarry gradient bars" preview page: Home in two directions, light + dark.
import { readFileSync, writeFileSync } from "node:fs";
const ROOT = "D:/Projects/sari-sari-app/";
const OUT = "C:/Users/MYPC~1/AppData/Local/Temp/claude/d--Projects-sari-sari-app/ab4f42fd-07ba-4159-8ee3-16201738201f/scratchpad/sarry-gradient-bars.html";
const { CARTOON_ICONS, ICON_COLORS } = await import("file:///" + ROOT + "src/icons/cartoonIcons.ts");

const b64 = (p) => "data:image/png;base64," + readFileSync(ROOT + p).toString("base64");
const SARRY = b64("assets/mascot/sarry-hello.png");
const LOGO_LIGHT = b64("assets/images/sarry-logo-light.png");
const LOGO_WHITE = b64("assets/images/sarry-logo-white.png");

function icon(name, mode, size) {
  let body = CARTOON_ICONS[name];
  for (const [k, v] of Object.entries(ICON_COLORS[mode])) body = body.split(`{${k}}`).join(v);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
}

const THEME = {
  light: { bg: "#f8f5ef", card: "#ffffff", text: "#191c1b", soft: "#5e6360", muted: "#7d8380", border: "#e8e5dd", green: "#1b7f4b", greenBg: "#e8f5ee", gFrom: "#23995a", gTo: "#0f5c35" },
  dark: { bg: "#1b1e1d", card: "#262a28", text: "#f0f4f1", soft: "#c3ccc7", muted: "#9ea5a1", border: "#343a37", green: "#2fa067", greenBg: "#1d3a2b", gFrom: "#2fa067", gTo: "#145a37" },
};

function phone(direction, mode) {
  const c = THEME[mode];
  const dark = mode === "dark";
  const bold = direction === "B";
  const iconOn = dark || bold ? "onDark" : "on";
  const iconOff = bold ? "offDark" : dark ? "offDark" : "off";
  // Header: A = a soft fade into the page, B = a green band
  const headerBg = bold
    ? `linear-gradient(135deg, ${c.gFrom}, ${c.gTo})`
    : `linear-gradient(180deg, ${dark ? "#21402f" : "#d7eee0"} 0%, ${c.bg} 100%)`;
  const headerText = bold ? "#ffffff" : c.text;
  const headerSub = bold ? "rgba(255,255,255,.82)" : c.soft;
  const logo = bold || dark ? LOGO_WHITE : LOGO_LIGHT;
  // Tab bar: A = card with a soft green fade at the top edge, B = deep green
  const tabBg = bold
    ? `linear-gradient(180deg, ${c.gFrom}, ${c.gTo})`
    : `linear-gradient(180deg, ${dark ? "#22392d" : "#e6f4ec"} 0%, ${c.card} 55%)`;
  const tabLabel = bold ? "rgba(255,255,255,.75)" : c.muted;
  const tabLabelOn = bold ? "#ffffff" : c.green;
  const tiles = [["scan", "Fast Sell"], ["add-product", "Add item"], ["utang", "Utang"], ["low-stock", "Low stock"], ["restock", "Restock"], ["more", "More"]];
  const tabs = [["home", "Home", true], ["utang", "Utang", false], [null, "Scan", false], ["report", "Report", false], ["more", "More", false]];
  return `
<figure class="phone" style="--bg:${c.bg};--card:${c.card};--text:${c.text};--soft:${c.soft};--muted:${c.muted};--border:${c.border};--green:${c.green};--greenBg:${c.greenBg}">
  <div class="screen">
    <div class="head" style="background:${headerBg}">
      <div class="status" style="color:${headerText}">7:38<span>● ● ▮</span></div>
      <div class="bar">
        <div><img src="${logo}" alt="Sarry" class="logo"><div class="store" style="color:${headerSub}">Mikkei's Store</div></div>
        <div class="pill" style="background:${bold ? "rgba(255,255,255,.18)" : c.card};color:${headerText}">${icon("streak", iconOn, 18)}<b>5</b></div>
        <div class="bell" style="background:${bold ? "rgba(255,255,255,.18)" : c.card}">${icon("alerts", iconOn, 20)}</div>
      </div>
      ${bold ? "" : greet(c)}
    </div>
    ${bold ? greet(c) : ""}
    <div class="search"><span>Search item or barcode…</span><b>Scan</b></div>
    <div class="money" style="background:linear-gradient(135deg, ${c.gFrom}, ${c.gTo})">
      <small>TODAY'S CASH IN DRAWER</small><strong>₱1,240<i>.00</i></strong>
      <div class="mini"><div>Total sales<b>₱1,240.00</b></div><div>Utang<b>₱42.00</b></div></div>
    </div>
    <div class="caps">FAST OPERATIONS</div>
    <div class="tiles">${tiles.map(([n, l]) => `<div class="tile"><span class="ti">${icon(n, dark ? "onDark" : "on", 26)}</span>${l}</div>`).join("")}</div>
    <nav class="tabs" style="background:${tabBg};${bold ? "border-top:none" : ""}">
      ${tabs.map(([n, l, on]) => n === null
        ? `<span class="scan"><span class="scanBall">${icon("scan", "onDark", 26)}</span><em style="color:${tabLabelOn}">${l}</em></span>`
        : `<span class="tab">${icon(n, on ? iconOn : iconOff, 24)}<em style="color:${on ? tabLabelOn : tabLabel}">${l}</em></span>`).join("")}
    </nav>
  </div>
  <figcaption>${direction === "A" ? "A · Soft" : "B · Bold"} · ${dark ? "dark" : "light"}</figcaption>
</figure>`;
}

function greet(c) {
  return `<div class="greet"><img src="${SARRY}" alt=""><div class="bubble"><b>Magandang hapon!</b><span>I counted 2 items running low.</span></div></div>`;
}

const html = `<title>Sarry Gradient Bars</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600&display=swap">
<style>
/* Layout: two directions side by side, each in light and dark, as real-size phones */
:root { --page:#f2efe8; --ink:#1b1e1d; --sub:#5e6360; --accent:#1b7f4b; --rule:#e2ddd2;
  --display:"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif; --body:"Inter", "Segoe UI", system-ui, sans-serif; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --page:#151817; --ink:#eef2ef; --sub:#a9b1ac; --accent:#4cc184; --rule:#2c312e; color-scheme:dark; } }
:root[data-theme="dark"] { --page:#151817; --ink:#eef2ef; --sub:#a9b1ac; --accent:#4cc184; --rule:#2c312e; color-scheme:dark; }
body { background:var(--page); color:var(--ink); font-family:var(--body); }
main { max-width:1180px; margin:0 auto; padding-block:28px 56px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; gap:28px; }
h1 { font:800 clamp(1.6rem,3.6vw,2.3rem)/1.15 var(--display); margin:0; text-wrap:balance; }
h1 em { font-style:normal; color:var(--accent); }
.lead { color:var(--sub); max-width:64ch; margin:8px 0 0; }
.dirs { display:grid; grid-template-columns:repeat(auto-fit, minmax(330px, 1fr)); gap:24px; }
.dir { display:grid; gap:12px; align-content:start; min-width:0; }
.dir h2 { font:700 1.2rem var(--display); margin:0; }
.dir p { margin:0; color:var(--sub); font-size:.92rem; }
.pair { display:flex; gap:14px; flex-wrap:wrap; }
.phone { margin:0; display:grid; gap:6px; justify-items:center; }
figcaption { font:600 .78rem var(--display); color:var(--sub); letter-spacing:.04em; }
.screen { width:250px; height:520px; border-radius:30px; overflow:hidden; position:relative; background:var(--bg); color:var(--text); border:6px solid #111; font-size:10px; }
.head { padding:6px 12px 6px; }
.status { display:flex; justify-content:space-between; font-weight:600; font-size:9px; opacity:.85; }
.bar { display:flex; align-items:center; gap:6px; margin-top:6px; }
.bar > div:first-child { flex:1; }
.logo { height:22px; display:block; }
.store { font-size:9px; margin-top:2px; }
.pill { display:flex; align-items:center; gap:2px; padding:3px 7px; border-radius:99px; font:800 10px var(--display); box-shadow:0 1px 3px rgba(0,0,0,.08); }
.bell { width:30px; height:30px; border-radius:50%; display:grid; place-items:center; box-shadow:0 1px 3px rgba(0,0,0,.08); }
.greet { display:flex; gap:4px; align-items:flex-start; margin:8px 12px 0; }
.head .greet { margin:8px 0 2px; }
.greet img { width:42px; height:42px; }
.bubble { flex:1; background:var(--card); border:1.2px solid var(--text); border-radius:12px; padding:6px 9px; display:grid; position:relative; margin-left:6px; }
.bubble::before { content:""; position:absolute; left:-5px; top:10px; width:8px; height:8px; background:var(--card); border-left:1.2px solid var(--text); border-bottom:1.2px solid var(--text); transform:rotate(45deg); }
.bubble b { font:700 11px var(--display); color:var(--green); }
.bubble span { color:var(--soft); font-size:9.5px; }
.search { margin:8px 12px 0; background:var(--card); border:1px solid var(--border); border-radius:10px; padding:6px 8px; display:flex; justify-content:space-between; align-items:center; color:var(--muted); }
.search b { color:var(--green); border:1px solid var(--green); border-radius:7px; padding:2px 6px; font-size:9px; }
.money { margin:8px 12px 0; border-radius:14px; padding:10px; color:#fff; display:grid; gap:2px; }
.money small { font:600 8px var(--display); letter-spacing:.06em; opacity:.85; }
.money strong { font:800 24px var(--display); }
.money strong i { font-style:normal; font-size:14px; }
.mini { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:4px; }
.mini div { background:rgba(0,0,0,.14); border-radius:8px; padding:5px 6px; font-size:8px; display:grid; }
.mini b { font:700 11px var(--display); }
.caps { margin:10px 12px 4px; font:700 8.5px var(--display); letter-spacing:.08em; color:var(--soft); }
.tiles { margin:0 12px; display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
.tile { background:var(--card); border-radius:10px; padding:6px 4px; display:grid; justify-items:center; gap:2px; font:600 9px var(--display); box-shadow:0 1px 3px rgba(0,0,0,.06); }
.ti { width:32px; height:32px; border-radius:10px; background:var(--greenBg); display:grid; place-items:center; }
.tabs { position:absolute; left:0; right:0; bottom:0; height:56px; display:flex; justify-content:space-around; align-items:center; border-top:1px solid var(--border); }
.tab, .scan { display:grid; justify-items:center; gap:1px; }
.tab em, .scan em { font-style:normal; font:600 8.5px var(--display); }
.scanBall { width:42px; height:42px; border-radius:50%; background:linear-gradient(135deg,#23995a,#0f5c35); display:grid; place-items:center; margin-top:-22px; border:3px solid var(--card); }
.why { display:grid; gap:6px; font-size:.9rem; }
.why div { display:grid; grid-template-columns:64px 1fr; gap:8px; }
.why dt { font:700 .72rem/1.9 var(--display); letter-spacing:.06em; text-transform:uppercase; color:var(--sub); }
.why dd { margin:0; }
.pick { background:color-mix(in srgb, var(--accent) 14%, transparent); border-radius:14px; padding:14px 16px; max-width:70ch; }
.pick strong { font-family:var(--display); }
</style>
<main>
  <div>
    <h1>Gradient <em>top and bottom</em> bars for Sarry</h1>
    <p class="lead">Home with the real colors, icons and Sarry, at phone size. Two ways to add a gradient to the top bar and the tab bar, each shown in light and dark.</p>
  </div>
  <div class="dirs">
    <section class="dir">
      <h2>A · Soft</h2>
      <p>A pale mint glow behind the logo and Sarry that fades into the cream page; a faint green fade on top of the tab bar. Calm, text stays dark.</p>
      <div class="pair">${phone("A", "light")}${phone("A", "dark")}</div>
      <dl class="why"><div><dt>Good</dt><dd>Easy to read for Nanay and Tatay; the green money card stays the star of the screen.</dd></div>
      <div><dt>Watch</dt><dd>Subtle: on a dim phone screen the glow is easy to miss.</dd></div></dl>
    </section>
    <section class="dir">
      <h2>B · Bold</h2>
      <p>A deep green band behind the logo (white logo, white text) and a green tab bar with light icons. Strongly branded.</p>
      <div class="pair">${phone("B", "light")}${phone("B", "dark")}</div>
      <dl class="why"><div><dt>Good</dt><dd>Looks unmistakably like Sarry; the app's frame is clearly green.</dd></div>
      <div><dt>Watch</dt><dd>Three big greens on one screen (band, money card, tab bar) compete; the greyed tabs are harder to read on green.</dd></div></dl>
    </section>
  </div>
  <p class="pick"><strong>Recommendation: A · Soft.</strong> It adds warmth without fighting the money card, keeps every label easy to read, and suits both light and dark. B is striking, but the screen gets heavy with green.</p>
</main>
`;
writeFileSync(OUT, html);
console.log("ok", html.length);
