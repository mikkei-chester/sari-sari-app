// The story, second by second. frame(t) puts everything where it belongs at time t and draws it.
// make_story.py opens this page a few times and each copy draws its share of the frames.
import * as S from "./scene.js";
const { W, H, FONT, THREE } = S;

export const LENGTH = 33.5;
const PESO = "\u20b1", GREEN = "#1b7f4b", PURPLE = "#7b3fb8";
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };       // slow start, slow stop
const out = (p) => 1 - (1 - clamp(p)) ** 3;                             // fast start, soft stop (no bounce)
const part = (t, start, long) => clamp((t - start) / long);

// value at time t from a list of [second, [numbers]]; glides between them
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i], p = soft((t - t0) / (t1 - t0));
    return a.map((v, k) => v + (b[k] - v) * p);
  }
  return keys.at(-1)[1];
}

// ---------- when things happen
const BEEPS = [5.5, 6.7, 8.1], TAP = 11.5, SPINS = [14.2, 28.2];
const CAMERA = [ // eye x y z, look x y z
  [0, [-1.0, 2.0, 5.5, 0, 1.0, 0]], [3.8, [-0.75, 1.85, 5.1, 0, 1.06, 0]], [4.9, [0.55, 1.85, 5.25, 0, 1.14, 0]], [9.3, [0.72, 1.8, 5.15, 0, 1.14, 0]],
  [10.5, [-0.45, 2.2, 5.3, 0, 1.12, 0.1]], [14.0, [-0.6, 2.15, 5.2, 0, 1.12, 0.1]], [15.3, [0.5, 2.2, 5.3, 0, 1.12, 0.1]], [18.8, [0.65, 2.15, 5.2, 0, 1.12, 0.1]],
  [20.0, [-0.6, 2.2, 5.3, 0, 1.12, 0.1]], [22.9, [-0.75, 2.15, 5.2, 0, 1.12, 0.1]], [24.0, [0.5, 2.15, 5.3, 0, 1.12, 0.1]], [28.0, [0.65, 2.1, 5.2, 0, 1.12, 0.1]],
  [29.4, [0, 1.3, 6.1, 0, 0.92, 0]], [33.5, [0, 1.3, 6.0, 0, 0.92, 0]]];
const PHONE = [ // x y z, turn x y z
  [0.3, [0.14, 0.86, -0.05, -0.05, -0.32, 0.03]], [3.8, [0.12, 0.87, -0.05, -0.05, -0.24, 0.02]], [4.9, [0.05, 0.88, 0, -0.08, 0.32, -0.03]], [9.3, [0.05, 0.88, 0, -0.08, 0.38, -0.03]],
  [10.5, [0.02, 0.9, -0.05, -0.1, -0.28, 0.03]], [14.0, [0.02, 0.9, -0.05, -0.1, -0.34, 0.03]], [15.3, [0.1, 0.9, -0.05, -0.06, 0.32, -0.03]], [18.8, [0.1, 0.9, -0.05, -0.06, 0.38, -0.03]],
  [20.0, [0, 0.9, 0, -0.06, -0.3, 0.03]], [22.9, [0, 0.9, 0, -0.06, -0.38, 0.03]], [24.0, [0.05, 0.9, 0, -0.06, 0.28, -0.03]], [28.0, [0.05, 0.9, 0, -0.06, 0.36, -0.03]],
  [29.4, [0, 1.0, -0.35, 0, 0, 0]]];
// [second it changes, screen, how]: "slide" comes in from the right, "spin" changes while we see the phone's back
const SCREENS = [[0, "home"], [4.0, "scan-to-sell", "slide"], [9.7, "sold", "slide"], [14.65, "utang", "spin"], [19.0, "sales-report", "slide"],
  [23.2, "low-stock", "slide"], [25.3, "shopping-list", "slide"], [28.65, "home", "spin"]];
const WORDS = [[-1, 3.7, "Ate, pabili po!"], [4.2, 9.4, "Scan it.", "Added up."], [9.9, 14.0, "Sukli?", "Already counted."],
  [14.6, 18.7, "“Lista muna, ha?”", "Sarry remembers."], [19.2, 22.9, "Closing time.", `Tubo today: ${PESO}486`],
  [23.4, 28.0, "Running low?", "Listed for tomorrow."], [28.9, 99, "And a lot more."]];
const LATE = { "Added up.": 1.6, "Already counted.": 1.9, "Sarry remembers.": 1.7, [`Tubo today: ${PESO}486`]: 1.0, "Listed for tomorrow.": 2.1 };

// ---------- numbers painted on the app pictures so they can change
const say = (c, words, x, y, font, color, align = "left") => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(words, x, y); c.textAlign = "left"; };
const wipe = (c, x, y, w, h, color = "#fff") => { c.fillStyle = color; c.fillRect(x, y, w, h); };

// the basket card: state 1 = eggs, 2 = eggs + tissue (the real screenshot), 3 = + flour
function basket(c, state, [x, y, w], img) {
  if (state === 2 || state === 0) return;
  const row = (from, to) => c.drawImage(img, x + 4, y + from, w - 8, 110, 4, to, w - 8, 110);
  wipe(c, 540, 56, 420, 118); say(c, state === 1 ? `${PESO}20.00` : `${PESO}49.00`, 942, 149, `700 82px ${FONT}`, GREEN, "right");
  wipe(c, 34, 100, 300, 74); say(c, state === 1 ? "2 items" : "5 items", 41, 148, "600 44px I", "#17201b");
  if (state === 1) { row(308, 192); wipe(c, 4, 306, w - 8, 116); return; }
  row(192, 308); wipe(c, 34, 196, 838, 100);
  say(c, "1 × Flour", 41, 262, "400 43px I", "#17201b"); say(c, `${PESO}5.00`, 860, 262, "600 43px I", "#17201b", "right");
}
// Aling Nena before the new utang (₱265) and after (₱415); she has paid ₱275 so far
function nena(c, owes) {
  if (!owes || owes >= 415) return;
  wipe(c, 590, 34, 236, 66); say(c, `${PESO}${owes}.00`, 817, 85, `600 45px ${FONT}`, PURPLE, "right");
  const paid = 275 / (275 + owes);
  wipe(c, 662, 164, 164, 52); say(c, `${Math.round(paid * 100)}% paid`, 817, 204, "400 33px I", "#5f6863", "right");
  wipe(c, 180, 166, 480, 38); c.fillStyle = "#eceeec"; c.beginPath(); c.roundRect(186, 176, 464, 17, 9); c.fill();
  c.fillStyle = GREEN; c.beginPath(); c.roundRect(186, 176, 464 * paid, 17, 9); c.fill();
}
function paintScreen(c, name, img, step, pictures) {
  c.drawImage(img, 0, 0, 1080, 2400);
  if (name === "scan-to-sell" && step.scanned !== 2) { // what the camera just saw
    wipe(c, 420, 730, 270, 300);
    c.fillStyle = "#f8f5ef"; c.fillRect(0, 1366, 1080, 130);            // "Sold 1 x Tissue" isn't true yet
    if (!step.scanned) c.fillRect(0, 1366, 1080, 960);                  // no basket before the first scan
    else { c.save(); c.translate(48, 1518); basket(c, step.scanned, [48, 1518, 984, 426], img); c.restore(); }
    if (step.scanned) {
      c.fillStyle = "#e6f3ec"; c.beginPath(); c.roundRect(451, 750, 178, 178, 36); c.fill(); c.drawImage(pictures.loose, 480, 779, 120, 120);
      c.fillStyle = GREEN; c.beginPath(); c.arc(611, 912, 29, 0, 7); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(598, 913); c.lineTo(608, 923); c.lineTo(625, 902); c.stroke();
      say(c, step.scanned === 1 ? "Egg" : "Flour", 540, 1008, "600 43px I", "#17201b", "center");
    }
  }
  if (name === "sold" && !step.paid) { // before the finger taps ₱50
    wipe(c, 112, 1542, 858, 282);
    c.fillStyle = "#fff"; c.fillRect(366, 1284, 158, 112); c.beginPath(); c.roundRect(374, 1293, 142, 94, 47); c.fill(); c.strokeStyle = "#dfe3e0"; c.lineWidth = 3; c.stroke();
    say(c, `${PESO}50`, 445, 1354, `600 38px ${FONT}`, "#17201b", "center");
  }
  if (name === "utang" && step.owes < 415) { // the purple total without the new utang: blend the card's color over the old number
    const x0 = 86, x1 = 412, y0 = 484, y1 = 592, d = c.getImageData(x0, y0, x1 - x0, y1 - y0), n = x1 - x0;
    for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 3; k++) {
      const a = d.data[(y * n) * 4 + k], b = d.data[(y * n + n - 1) * 4 + k]; d.data[(y * n + x) * 4 + k] = a + (b - a) * x / n;
    }
    c.putImageData(d, x0, y0);
    const big = `${PESO}${280 + step.owes}`; say(c, big, 92, 574, `700 88px ${FONT}`, "#fff"); say(c, ".00", 94 + c.measureText(big).width, 574, `700 57px ${FONT}`, "#fff");
  }
  if (!["low-stock", "shopping-list"].includes(name)) { // those two already have a clock
    say(c, "9:41", 76, 68, `600 40px ${FONT}`, name === "sold" ? "#fff" : "#17201b"); c.beginPath(); c.roundRect(938, 36, 60, 32, 9); c.fill();
  }
  c.fillStyle = "#0b0d0c"; c.beginPath(); c.arc(540, 52, 22, 0, 7); c.fill();
}

// ---------- build the world once
export async function build() {
  await Promise.all([`700 40px ${FONT}`, `800 40px ${FONT}`, `600 40px ${FONT}`, "400 40px I", "600 40px I"].map((f) => document.fonts.load(f, "A₱")));
  const names = [...new Set(SCREENS.map((s) => s[1]))], img = {};
  await Promise.all(names.map(async (n) => { img[n] = await S.load(n + ".png"); }));
  const pictures = { loose: await S.load("icon-cat-loose.svg"), sarry: await S.load("sarry-hello.png") };

  const front = new THREE.Scene(), { back, wall } = S.room();
  const [far, near] = [S.makeRenderer(), S.makeRenderer()];
  const light = [S.lights(back, far.env), S.lights(front, near.env)];
  S.makeCounter(front);
  const { phone, paint, texture } = S.makePhone(); front.add(phone);

  // thing, resting place x z turn, [comes in, from], [leaves, to]
  const things = [];
  const put = (o, x, z, turn, come, leave, how) => { o.rotation.y = turn; front.add(o); const t = { o, x, z, y: o.position.y, come, leave, how }; things.push(t); return t; };
  const eggs = [put(S.egg(), -0.5, 0.5, 0, 0.9, 10.0, "drop"), put(S.egg(), -0.27, 0.6, 0, 1.15, 10.05, "drop")];
  const rolls = [put(S.tissue(), -0.62, 0.05, 0, 1.5, 10.1, "drop"), put(S.tissue(), -0.3, 0.2, 0, 1.75, 10.15, "drop")];
  const flour = [put(S.pack("Harina", "#1f8c53"), 0.52, 0.4, -0.25, 2.2, 10.0, "drop")];
  eggs[0].hop = [0, 5.0, -0.13]; eggs[1].hop = [0, 5.0, 0.13]; rolls[0].hop = [1, 6.2, -0.19]; rolls[1].hop = [1, 6.2, 0.19]; flour[0].hop = [2, 7.6, 0];
  put(S.bill(`${PESO}50`, "#c4493d"), -0.28, 0.62, 0.22, 10.6, 14.0, "slide"); put(S.coin("1"), 0.36, 0.66, 0.2, 12.1, 14.05, "drop");
  put(S.notebook(), -0.36, 0.5, 0.3, 14.9, 18.8, "slide"); put(S.can("#d9573a"), 0.42, 0.5, 0, 15.1, 18.8, "slideR"); put(S.can("#2f7fc4"), 0.62, 0.25, 0, 15.0, 18.85, "slideR");
  put(S.coin("5"), -0.5, 0.45, 0, 19.9, 28.2, "drop"); put(S.coin("1"), -0.32, 0.55, 0, 20.1, 28.2, "drop"); put(S.coin("10"), -0.5, 0.68, 0, 20.3, 28.2, "drop");
  put(S.bill(`${PESO}100`, "#6f5aa8"), 0.24, 0.62, -0.18, 19.8, 28.2, "slideR");

  // cards: [comes, leaves], place x y z, turn x y z
  const cards = [];
  const lift = (screen, crop, width, at, turn, from, to, repaint) => { const k = { ...S.makeCard(img[screen], crop, width, repaint), at, from, to }; k.group.rotation.set(...turn); front.add(k.group); cards.push(k); return k; };
  const basketCard = lift("scan-to-sell", [48, 1518, 984, 426], 1.0, [0.02, 0.72, 0.42], [0, 0.14, 0.01], BEEPS[0], 9.4, basket);
  lift("sold", [115, 1553, 850, 266], 0.94, [0.05, 0.62, 0.42], [-0.04, -0.12, -0.01], TAP + 0.2, 13.8);
  const nenaCard = lift("utang", [42, 1022, 996, 242], 1.12, [0, 0.95, 0.42], [0, 0.12, 0.015], 15.6, 18.6, nena);
  lift("sales-report", [44, 834, 988, 642], 0.98, [0.04, 0.78, 0.4], [0, -0.14, -0.01], 20.2, 22.8);
  lift("low-stock", [50, 880, 980, 248], 1.0, [0.02, 1.08, 0.42], [0, 0.12, 0.01], 23.9, 25.1);
  lift("low-stock", [50, 1156, 980, 248], 1.0, [0.02, 0.79, 0.44], [0, 0.12, 0.01], 24.15, 25.15);
  lift("shopping-list", [47, 1296, 984, 216], 1.08, [0.02, 0.87, 0.42], [0, 0.12, 0.01], 25.9, 27.9);
  lift("shopping-list", [47, 1540, 984, 216], 1.08, [0.02, 0.6, 0.44], [0, 0.12, 0.01], 26.3, 27.95);

  const tiles = [["price-check", "Price check", -0.58, 1.55, 0.1, 0.25], ["restock", "Restock", 0.58, 1.55, 0.1, -0.25], ["expired", "Expiry dates", -0.6, 1.1, 0.15, 0.25],
    ["qr", "GCash QR", 0.6, 1.1, 0.15, -0.25], ["expenses", "Expenses", -0.58, 0.65, 0.2, 0.25], ["backup", "Backup", 0.58, 0.65, 0.2, -0.25]];
  for (const [i, tile] of tiles.entries()) { const o = S.makeTile(await S.load(`icon-${tile[0]}.svg`), tile[1]); o.rotation.y = tile[5]; front.add(o); tiles[i] = { o, at: tile.slice(2, 5), from: 29.5 + i * 0.14 }; }

  const ring = S.tapRing(); ring.position.set(-0.063, -0.093, 0.045); phone.add(ring);

  // the scanner's frame: four corners and a red line
  const frame = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: "#1f8c53", toneMapped: false });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.02), white), b = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.12), white);
    a.position.set(sx * 0.35, sy * 0.25, 0); b.position.set(sx * 0.4, sy * 0.2, 0); frame.add(a, b);
  }
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.012), new THREE.MeshBasicMaterial({ color: "#e0322b", toneMapped: false })); frame.add(beam); front.add(frame);

  const eye = new THREE.PerspectiveCamera(30, W / H, 0.1, 40);
  const canvas = document.getElementById("film"), c = canvas.getContext("2d");
  const slideA = document.createElement("canvas"), slideB = document.createElement("canvas");
  for (const s of [slideA, slideB]) { s.width = 1080; s.height = 2400; }
  let lastScreen = "";

  // ---------- one frame
  return function frameAt(t) {
    const evening = soft(part(t, 18.9, 1.1)) - soft(part(t, 28.2, 0.9));
    light.forEach((f) => f(evening)); wall.material.color = new THREE.Color("#f1e6cf").lerp(new THREE.Color("#c7955c"), evening);

    const e = track(t, CAMERA); eye.position.set(e[0], e[1], e[2]); eye.lookAt(e[3], e[4], e[5]);
    const p = track(t, PHONE), rise = 1 - out(part(t, 0, 0.9));
    let spin = 0; for (const s of SPINS) spin += Math.PI * 2 * soft(part(t, s, 0.95));
    phone.position.set(p[0], p[1] - rise * 0.25, p[2]); phone.rotation.set(p[3] - rise * 0.5, p[4] - spin, p[5]);

    // the phone's screen
    const scanned = BEEPS.filter((b) => t >= b).length, owes = Math.round(265 + 150 * soft(part(t, 16.6, 0.8)));
    const step = { scanned, paid: t >= TAP + 0.12, owes };
    const now = SCREENS.findLastIndex((s) => t >= s[0]), slide = SCREENS[now][2] === "slide" ? out(part(t, SCREENS[now][0], 0.4)) : 1;
    const key = JSON.stringify([now, slide, step]);
    if (key !== lastScreen) {
      lastScreen = key;
      paintScreen(slideB.getContext("2d", { willReadFrequently: true }), SCREENS[now][1], img[SCREENS[now][1]], step, pictures);
      if (slide < 1) { const old = SCREENS[now - 1][1]; paintScreen(slideA.getContext("2d", { willReadFrequently: true }), old, img[old], step, pictures); paint.drawImage(slideA, -1080 * 0.3 * slide, 0); }
      paint.drawImage(slideB, 1080 * (1 - slide), 0); texture.needsUpdate = true;
    }
    const press = part(t, TAP - 0.3, 0.3), gone = part(t, TAP + 0.15, 0.3);
    ring.visible = t > TAP - 0.3 && gone < 1; ring.scale.setScalar(t < TAP ? 1.7 - 0.7 * out(press) : 1 + 0.5 * out(gone));
    ring.children.forEach((m, i) => { m.material.opacity = (i ? 0.95 : 0.6) * out(press) * (1 - gone); });

    for (const k of things) {
      const inn = part(t, k.come, k.how === "drop" ? 0.32 : 0.5), away = soft(part(t, k.leave, 0.6)), side = k.how === "slide" ? -1 : 1;
      let x = k.x, y = k.y, z = k.z;
      if (k.how === "drop") y += 1.9 * (1 - inn * inn); else x += side * 1.5 * (1 - out(inn));
      x += (k.how === "slide" ? -1 : 1) * 1.9 * away;
      if (k.hop) { // up in front of the phone to be scanned, then back
        const up = soft(part(t, k.hop[1], 0.42)) - soft(part(t, BEEPS[k.hop[0]] + 0.12, 0.42));
        const midY = 1.17 - (k.hop[0] === 0 ? 0.02 : k.hop[0] === 1 ? 0.15 : 0);
        x += (0.06 + k.hop[2] - x) * up; y += (midY - y) * up; z += (0.55 - z) * up;
      }
      k.o.visible = t >= k.come && away < 1; k.o.position.set(x, y, z);
    }
    const scan = [5.0, 6.2, 7.6].findIndex((s, i) => t >= s + 0.15 && t < BEEPS[i] + 0.25);
    frame.visible = scan >= 0;
    if (scan >= 0) {
      const hit = t >= BEEPS[scan]; frame.position.set(0.07, 1.17, 0.8); frame.lookAt(eye.position); frame.scale.setScalar(hit ? 0.88 : 1.08 - 0.2 * out(part(t, BEEPS[scan] - 0.35, 0.35)));
      beam.position.y = 0.17 * Math.sin((t - BEEPS[scan]) * 14); beam.visible = !hit; white.color.set(hit ? "#1f8c53" : "#f6b93b");
    }

    basketCard.show(Math.max(scanned, 1)); nenaCard.show(owes);
    for (const k of cards) { // cards lift off the phone, and go back into it
      const s = out(part(t, k.from, 0.35)) - soft(part(t, k.to, 0.22)); k.group.visible = s > 0.01;
      k.group.position.set(k.at[0] + p[0] * (1 - s), k.at[1], 0.1 + (k.at[2] - 0.1) * s); k.group.scale.setScalar(0.6 + 0.4 * s);
    }
    for (const k of tiles) { const s = out(part(t, k.from, 0.4)); k.o.visible = s > 0.01; k.o.position.set(k.at[0] * (0.3 + 0.7 * s), k.at[1], -0.6 + (k.at[2] + 0.6) * s); k.o.scale.setScalar(0.5 + 0.5 * s); }

    far.r.render(back, eye); near.r.render(front, eye);
    c.filter = "blur(9px)"; c.drawImage(far.r.domElement, -16, -28, W + 32, H + 56); c.filter = "none";
    for (const [color, much] of [["251,246,234", 1 - evening], ["42,22,8", evening]]) { // makes the words readable
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(${color},${0.95 * much})`); g.addColorStop(0.22, `rgba(${color},${0.86 * much})`); g.addColorStop(0.41, `rgba(${color},0)`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    c.drawImage(near.r.domElement, 0, 0);
    for (const [from, to, ...lines] of WORDS) lines.forEach((line, i) => {
      const s = out(part(t, from + (LATE[line] || 0), 0.3)) * (1 - soft(part(t, to, 0.2))); if (s <= 0) return;
      c.globalAlpha = s; c.letterSpacing = "-3px";
      say(c, line, W / 2, 312 + i * 116 + (1 - s) * 30, `800 104px ${FONT}`, i ? (evening > 0.5 ? "#f6b93b" : "#1f8c53") : (evening > 0.5 ? "#fff" : "#0c4a2b"), "center"); c.globalAlpha = 1; c.letterSpacing = "0px";
    });
    const foot = out(part(t, 30.6, 0.45)); // the green ending
    if (foot > 0) {
      const y = H - 560 * foot; c.fillStyle = "#1f8c53"; c.fillRect(0, y, W, 560);
      const h = 440, w = h * pictures.sarry.width / pictures.sarry.height; c.drawImage(pictures.sarry, 70, y - 90, w, h);
      c.letterSpacing = "-5px"; say(c, "Sarry", 440, y + 160, `800 140px ${FONT}`, "#fff"); c.letterSpacing = "0px";
      say(c, "Works without internet.", 446, y + 235, `600 46px ${FONT}`, "#fff"); say(c, "Free to try, for Android.", 446, y + 297, `600 46px ${FONT}`, "#fff");
    }
    return canvas;
  };
}

// ---------- draw the frames the server asks for
async function send(where, blob, tries = 4) { // the local connection can drop once in a while, so try again
  try { await fetch(where, { method: "POST", body: blob }); }
  catch (e) { if (tries <= 1) throw e; await new Promise((ok) => setTimeout(ok, 300)); await send(where, blob, tries - 1); }
}
async function main() {
  const frameAt = await build(), list = await (await fetch("/list" + location.search)).json();
  for (const n of list) {
    const canvas = frameAt(n / 30), blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.96));
    await send(`/frame/${n}`, blob);
  }
  await fetch("/done", { method: "POST" });
}
main().catch((e) => fetch("/error", { method: "POST", body: String(e.stack || e) }));
