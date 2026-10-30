// Sarry rig — vector character + six 24-frame animations.
const C = {
  outline: '#2b1f1a', skin: '#fbac78', skinShade: '#ef9663', cheek: '#f6996a',
  hair: '#352721', hairHi: '#4d3a30', apron: '#177748', apronShade: '#0c673a', pocket: '#328d5d',
  shirt: '#faf5ea', shirtShade: '#eadbc7', pants: '#343434', pantsCuff: '#4b4a4a',
  sole: '#e6dccb', mouth: '#671a17', tongue: '#dd5244', tag: '#f6c33b', yellow: '#f9c42f',
  yellow2: '#f2a91e', white: '#ffffff', black: '#040403',
};
const OW = 4.5;
const FR = 24;

// ---------- math / easing ----------
const EASE = {
  lin: u => u,
  io: u => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out: u => 1 - Math.pow(1 - u, 3),
  in: u => u * u * u,
  back: u => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
};
const mix = (a, b, u) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u;
function kf(f, keys) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1, e] = keys[i], [f0, v0] = keys[i - 1];
    if (f <= f1) return mix(v0, v1, EASE[e || 'io']((f - f0) / (f1 - f0)));
  }
  return keys[keys.length - 1][1];
}
const P = (x, y) => ({ x, y });
const n = v => (+v).toFixed(2);
function rot(p, c, deg) {
  const a = deg * Math.PI / 180, dx = p.x - c.x, dy = p.y - c.y;
  return P(c.x + dx * Math.cos(a) - dy * Math.sin(a), c.y + dx * Math.sin(a) + dy * Math.cos(a));
}
function ik(S, T, a, b, side) {
  let dx = T.x - S.x, dy = T.y - S.y, d = Math.hypot(dx, dy);
  const dc = Math.min(Math.max(d, Math.abs(a - b) + 1), a + b - 0.5);
  const T2 = P(S.x + dx / d * dc, S.y + dy / d * dc);
  const base = Math.atan2(dy, dx);
  const al = Math.acos((a * a + dc * dc - b * b) / (2 * a * dc));
  const e1 = P(S.x + a * Math.cos(base + al), S.y + a * Math.sin(base + al));
  const e2 = P(S.x + a * Math.cos(base - al), S.y + a * Math.sin(base - al));
  return { E: side * (e1.x - e2.x) > 0 ? e1 : e2, T: T2 };
}

// ---------- drawing helpers ----------
// capsules / dots drawn as round-capped lines: outline pass then fill pass
function caps(list) {
  let o = '', f = '';
  for (const c of list) {
    const x2 = c.b.x + (c.a.x === c.b.x && c.a.y === c.b.y ? 0.01 : 0);
    const g = `x1="${n(c.a.x)}" y1="${n(c.a.y)}" x2="${n(x2)}" y2="${n(c.b.y)}" stroke-linecap="round"`;
    o += `<line ${g} stroke="${C.outline}" stroke-width="${n(c.w + 2 * OW)}"/>`;
    f += `<line ${g} stroke="${c.fill}" stroke-width="${n(c.w)}"/>`;
  }
  return o + f;
}
const cap = (a, b, w, fill) => ({ a, b, w, fill });
const dot = (p, r, fill) => ({ a: p, b: p, w: r * 2, fill });
const shape = (d, fill, sw = OW) => `<path d="${d}" fill="${fill}" stroke="${C.outline}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d, sw = 4, col = C.outline) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------- body parts ----------
const SH = { R: P(199, 250), L: P(313, 250) };      // R = her right (viewer left)
const ARM = [42, 40];
const REST = { R: P(186, 326), L: P(326, 326) };
const NECK = P(256, 238);

function leg(cx, s, rotDeg) {
  // s: -1 = viewer-left leg (toe points left)
  const hip = P(cx, 378);
  let g = `<g transform="rotate(${n(rotDeg)} ${hip.x} ${hip.y})">`;
  g += shape(`M${cx - 19} 372 L${cx + 19} 372 L${cx + 18} 440 Q${cx} 444 ${cx - 18} 440 Z`, C.pants);
  g += shape(`M${cx - 20} 432 L${cx + 20} 432 L${cx + 20} 447 Q${cx} 450 ${cx - 20} 447 Z`, C.pantsCuff, 4);
  // shoe (drawn for toe-right, mirrored for s=-1)
  g += `<g transform="translate(${cx} 448) scale(${s * 1.0} 1.1)">`;
  g += shape('M-17 3 Q-15 -5 -4 -5 L7 -5 Q13 -3 16 4 Q28 8 28 18 L28 21 L-19 21 L-19 14 Q-19 6 -17 3 Z', C.shirt);
  g += shape('M-20 19 L29 19 Q29 27 21 27 L-13 27 Q-20 27 -20 19 Z', C.sole, 4);
  g += line('M1 -2 Q7 7 3 16', 4.5, C.apron) + line('M9 -1 Q15 7 12 15', 4.5, C.apron);
  g += `</g></g>`;
  return g;
}

function torso() {
  let g = '';
  g += shape('M214 236 Q256 224 298 236 Q316 244 317 262 L300 306 L212 306 L195 262 Q196 244 214 236 Z', C.shirt);
  // neck
  g += shape('M245 226 L267 226 L267 244 Q256 250 245 244 Z', C.skinShade, 3.5);
  // apron straps
  g += caps([cap(P(231, 256), P(240, 236), 8, C.apron), cap(P(281, 256), P(272, 236), 8, C.apron)]);
  // bib
  g += shape('M226 252 L286 252 L290 304 L222 304 Z', C.apron);
  // skirt
  g += shape('M220 300 L292 300 Q310 344 324 392 Q256 403 188 392 Q202 344 220 300 Z', C.apron);
  g += `<path d="M292 304 Q308 346 320 389 Q306 392 298 393 Q292 350 284 306 Z" fill="${C.apronShade}"/>`;
  g += line('M222 304 L290 304', 4);
  // pocket
  g += shape('M228 334 L284 334 L282 364 Q256 371 230 364 Z', C.pocket, 3.5);
  g += line('M256 336 L256 366', 3, C.apronShade);
  // price-tag pin on her left strap
  g += `<g transform="rotate(18 287 258)">` +
    shape('M281 252 L293 252 L293 266 L287 272 L281 266 Z', C.tag, 3) +
    `<circle cx="287" cy="257" r="2" fill="${C.outline}"/></g>`;
  return g;
}

function eye(cx, cy, st, look, blink) {
  const lx = look[0], ly = look[1];
  if (st === 'happy' || blink > 0.85) {
    return st === 'happy'
      ? line(`M${cx - 12} ${cy + 5} Q${cx} ${cy - 11} ${cx + 12} ${cy + 5}`, 5)
      : line(`M${cx - 12} ${cy + 3} Q${cx} ${cy + 9} ${cx + 12} ${cy + 3}`, 5);
  }
  const down = st === 'down';
  const ry = (down ? 11 : 16.5) * (1 - blink);
  const ex = cx + lx, ey = cy + ly + (down ? 5 : 0);
  let g = `<ellipse cx="${n(ex)}" cy="${n(ey)}" rx="14" ry="${n(ry)}" fill="${C.black}"/>`;
  if (ry > 4) {
    g += `<circle cx="${n(ex - 4)}" cy="${n(ey - ry * 0.4)}" r="${down ? 3.5 : 5}" fill="#fff"/>`;
    g += `<circle cx="${n(ex + 4.5)}" cy="${n(ey + ry * 0.35)}" r="2.2" fill="#fff"/>`;
  }
  // upper lash line
  const side = cx < 256 ? -1 : 1;
  const top = ey - ry - 1;
  g += line(`M${n(cx - 13)} ${n(top + 7)} Q${n(cx)} ${n(top - 3)} ${n(cx + 13)} ${n(top + 7)}`, 3.5);
  g += line(`M${n(cx + side * 12)} ${n(top + 5)} L${n(cx + side * 18)} ${n(top + 1)}`, 3.5);
  return g;
}

function mouth(st) {
  switch (st) {
    case 'smile': return line('M243 194 Q256 206 269 194', 4.5);
    case 'o': return shape('M250 198 Q256 189 262 198 Q262 207 256 207 Q250 207 250 198 Z', C.mouth, 3.5);
    case 'grin':
      return shape('M234 189 Q256 192 278 189 Q276 222 256 222 Q236 222 234 189 Z', C.mouth, 4) +
        `<path d="M243 214 Q256 206 269 214 Q264 220 256 220 Q248 220 243 214 Z" fill="${C.tongue}"/>` +
        `<path d="M238 191 Q256 194 274 191 Q273 197 256 198 Q239 197 238 191 Z" fill="#fff"/>`;
    case 'open': default:
      return shape('M240 190 Q256 193 272 190 Q270 214 256 214 Q242 214 240 190 Z', C.mouth, 4) +
        `<path d="M247 208 Q256 202 265 208 Q262 213 256 213 Q250 213 247 208 Z" fill="${C.tongue}"/>` +
        `<path d="M243 192 Q256 195 269 192 Q268 197 256 197.5 Q244 197 243 192 Z" fill="#fff"/>`;
  }
}

function head(p) {
  const tr = `translate(0 ${n(p.headDY)}) rotate(${n(p.headRot)} ${NECK.x} ${NECK.y}) translate(${NECK.x} ${NECK.y}) scale(1.2) translate(${-NECK.x} ${-NECK.y})`;
  let g = `<g transform="${tr}">`;
  // ponytail (behind, viewer-left)
  const sw = p.tailSwing || 0;
  g += shape(`M198 132 C${158 + sw} 150 ${154 + sw} 212 ${176 + sw} 252 C${184 + sw} 262 ${198 + sw} 256 ${194 + sw} 240 C${188 + sw} 212 196 186 212 166 Z`, C.hair);
  g += line(`M${184 + sw * .6} 200 C${178 + sw} 220 ${180 + sw} 236 ${186 + sw} 246`, 2.5, C.hairHi);
  // back hair
  g += shape('M172 176 C162 84 214 40 258 40 C316 40 352 84 340 176 Z', C.hair);
  // ears
  g += caps([dot(P(176, 170), 12, C.skin), dot(P(336, 170), 12, C.skin)]);
  g += line('M176 160 Q172 168 178 174', 2.5, C.skinShade) + line('M336 160 Q340 168 334 174', 2.5, C.skinShade);
  // face
  g += shape('M178 150 C178 100 216 86 256 86 C296 86 334 100 334 150 C334 206 300 236 256 236 C212 236 178 206 178 150 Z', C.skin);
  // shade under bangs
  g += `<path d="M182 140 Q256 128 330 140 L330 132 Q256 120 182 132 Z" fill="${C.skinShade}" opacity=".55"/>`;
  // bangs
  g += shape('M180 164 C166 94 210 46 262 46 C320 46 350 94 334 164 C330 140 326 122 308 108 C294 122 270 128 246 120 C234 114 228 108 222 100 C208 124 192 140 180 164 Z', C.hair);
  g += line('M226 62 Q262 52 296 66', 4, C.hairHi);
  // brows
  g += line('M214 131 Q225 126 236 130', 3.5, C.hair) + line('M276 130 Q287 126 298 131', 3.5, C.hair);
  // eyes
  g += eye(226, 160, p.eyes, p.look, p.blink || 0) + eye(286, 160, p.eyes, p.look, p.blink || 0);
  // cheeks
  g += `<ellipse cx="207" cy="188" rx="13" ry="8.5" fill="${C.cheek}"/><ellipse cx="305" cy="188" rx="13" ry="8.5" fill="${C.cheek}"/>`;
  g += mouth(p.mouth);
  g += '</g>';
  return g;
}

// hands ------------------------------------------------
function handOpen(T, ang, s, extra) {
  const r = ang + 90 + (extra || 0);
  const m = -s; // thumb toward body centre
  const L = [
    dot(P(0, -4), 12, C.skin),
    cap(P(-7.5, -12), P(-10, -23), 7, C.skin), cap(P(-2.5, -14), P(-3.5, -28), 7, C.skin),
    cap(P(2.5, -14), P(3.5, -28), 7, C.skin), cap(P(7.5, -12), P(10, -23), 7, C.skin),
    cap(P(m * 9, -2), P(m * 18, -11), 7.5, C.skin),
  ];
  return `<g transform="translate(${n(T.x)} ${n(T.y)}) rotate(${n(r)}) scale(1.25)">${caps(L)}</g>`;
}
function handThumb(T, s) {
  const tx = T.x - s * 3;
  return caps([dot(T, 15.5, C.skin), cap(P(tx, T.y - 12), P(tx, T.y - 31), 11, C.skin)]) +
    line(`M${n(T.x - 7)} ${n(T.y - 1)} L${n(T.x + 7)} ${n(T.y - 1)}`, 2.5) +
    line(`M${n(T.x - 7)} ${n(T.y + 5)} L${n(T.x + 6)} ${n(T.y + 5)}`, 2.5);
}
const handFist = (T, r = 14.5) => caps([dot(T, r, C.skin)]);

function arm(side, spec) {
  const s = side === 'R' ? -1 : 1;
  const S = SH[side];
  const { E, T } = ik(S, P(spec.t[0], spec.t[1]), ARM[0], ARM[1], s);
  const mid = P(S.x + (E.x - S.x) * 0.62, S.y + (E.y - S.y) * 0.62);
  let g = caps([cap(mid, E, 22, C.skin), cap(E, T, 21, C.skin)]);
  g += caps([cap(S, mid, 33, C.shirt)]);
  const ang = Math.atan2(T.y - E.y, T.x - E.x) * 180 / Math.PI;
  return { g, T, ang, s };
}
function drawHand(a, type, extra) {
  if (type === 'open') return handOpen(a.T, a.ang, a.s, extra);
  if (type === 'thumb') return handThumb(a.T, a.s);
  return handFist(a.T);
}

// ---------- props ----------
function notebookClosed(c, r) {
  let g = `<g transform="translate(${n(c.x)} ${n(c.y)}) rotate(${n(r)})">`;
  g += shape('M-20 -25 L20 -25 Q23 -25 23 -22 L23 25 Q23 28 20 28 L-20 28 Z', C.shirtShade, 4);
  g += shape('M-22 -28 L18 -28 Q21 -28 21 -25 L21 22 Q21 25 18 25 L-22 25 Z', C.apron, 4);
  g += `<rect x="-14" y="-18" width="26" height="34" rx="2" fill="${C.pocket}" opacity=".55"/>`;
  for (let i = 0; i < 5; i++) g += line(`M-25 ${-20 + i * 10} Q-19 ${-22 + i * 10} -18 ${-17 + i * 10}`, 3);
  g += '</g>';
  return g;
}
// open notebook, returns svg + local->world mapper
function notebookOpen(c, r) {
  const map = (x, y) => rot(P(c.x + x, c.y + y), c, r);
  let g = `<g transform="translate(${n(c.x)} ${n(c.y)}) rotate(${n(r)})">`;
  g += shape('M-46 -30 L46 -30 L46 30 L-46 30 Z', C.apron, 4);
  g += shape('M-42 -26 L-1 -24 L-1 26 L-42 26 Z', C.shirt, 3);
  g += shape('M1 -24 L42 -26 L42 26 L1 26 Z', C.shirt, 3);
  for (let i = 0; i < 5; i++) g += `<circle cx="0" cy="${-20 + i * 10}" r="2.6" fill="none" stroke="${C.outline}" stroke-width="2.5"/>`;
  for (let i = 0; i < 4; i++) g += line(`M-36 ${-12 + i * 10} L-8 ${-12 + i * 10}`, 1.8, '#d9cbb5');
  g += '</g>';
  return { g, map };
}
function phone(T, r, scanU, flash) {
  let g = `<g transform="translate(${n(T.x)} ${n(T.y)}) rotate(${n(r)})">`;
  g += shape('M-17 -60 L17 -60 Q22 -60 22 -55 L22 2 Q22 7 17 7 L-17 7 Q-22 7 -22 2 L-22 -55 Q-22 -60 -17 -60 Z', '#2e2e36', 4);
  const scr = flash > 0 ? `rgba(120,220,160,${0.35 + 0.4 * flash})` : '#d6efe1';
  g += `<rect x="-17" y="-54" width="34" height="52" rx="3" fill="${scr}"/>`;
  // scan brackets
  g += line('M-11 -42 L-11 -47 L-6 -47 M6 -47 L11 -47 L11 -42 M11 -14 L11 -9 L6 -9 M-6 -9 L-11 -9 L-11 -14', 2.5, C.apron);
  // barcode
  for (let i = 0; i < 6; i++) g += `<rect x="${-8 + i * 3}" y="-36" width="${i % 2 ? 1.2 : 2}" height="16" fill="#3a3a3a" opacity=".7"/>`;
  if (scanU !== null) {
    const y = -46 + 36 * scanU;
    g += `<rect x="-14" y="${n(y - 1.5)}" width="28" height="3" rx="1.5" fill="#22b35e"/>`;
  }
  g += '</g>';
  return g;
}
function tick(c, sc) {
  if (sc <= 0.01) return '';
  return `<g transform="translate(${n(c.x)} ${n(c.y)}) scale(${n(sc)})">` +
    `<circle r="16" fill="#22b35e" stroke="${C.outline}" stroke-width="4"/>` +
    line('M-7 0 L-2 6 L8 -6', 5, '#fff') + '</g>';
}
function bill(c, r) {
  return `<g transform="translate(${n(c.x)} ${n(c.y)}) rotate(${n(r)})">` +
    shape('M-19 -11 L19 -11 L19 11 L-19 11 Z', '#b5a3e3', 3.2) +
    `<rect x="-14" y="-7" width="28" height="14" rx="2" fill="none" stroke="#7f6cc0" stroke-width="1.6"/>` +
    `<ellipse cx="5" cy="0" rx="5" ry="5" fill="#d7ccf3"/>` + '</g>';
}
function pen(tip, ang) {
  const a = ang * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
  const b = P(tip.x + ux * 30, tip.y + uy * 30);
  const t2 = P(tip.x + ux * 5, tip.y + uy * 5);
  return caps([cap(t2, b, 6, C.tag)]) + line(`M${n(tip.x)} ${n(tip.y)} L${n(t2.x)} ${n(t2.y)}`, 4);
}

// ---------- assemble ----------
function character(p) {
  let g = '';
  g += `<g transform="translate(256 0) scale(1.22 1) translate(-256 0)">` + leg(236, -1, p.legR || 0) + leg(276, 1, p.legL || 0) + torso() + '</g>';
  if (p.under) g += p.under;
  g += head(p);
  const aR = arm('R', p.R), aL = arm('L', p.L);
  if (p.behindArms) g += p.behindArms(aR, aL);
  g += aR.g + aL.g;
  if (p.beforeHands) g += p.beforeHands(aR, aL);
  g += drawHand(aR, p.R.hand, p.R.rot) + drawHand(aL, p.L.hand, p.L.rot);
  if (p.over) g += p.over(aR, aL);
  return g;
}

function frameSVG(anim, f) {
  const p = Object.assign({
    rootX: 0, rootY: 0, sx: 1, sy: 1, headRot: 0, headDY: 0, eyes: 'open', look: [0, 0], blink: 0,
    mouth: 'smile', R: { t: [REST.R.x, REST.R.y], hand: 'fist' }, L: { t: [REST.L.x, REST.L.y], hand: 'fist' },
    shadow: 1,
  }, ANIMS[anim](f));
  const feet = '256 476';
  let inner = `<g transform="translate(${n(p.rootX)} ${n(p.rootY)}) translate(${feet}) scale(${n(p.sx)} ${n(p.sy)}) translate(-256 -476)">` + character(p) + '</g>';
  const sh = `<ellipse cx="256" cy="478" rx="${n(78 * p.shadow)}" ry="${n(9 * p.shadow)}" fill="#000" opacity="${n(0.09 * p.shadow)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">` +
    `<g transform="translate(256 492) scale(0.93) translate(-256 -492)">${sh}${inner}</g>` +
    (p.fx || '') + '</svg>';
}

// ---------- animations (f = 0..23) ----------
const ANIMS = {
  wave(f) {
    const t = kf(f, [[0, [186, 326]], [4, [146, 196], 'out'], [6, [128, 204]], [8, [152, 190]], [10, [128, 204]], [12, [150, 192]], [17, [186, 326], 'io']]);
    const hand = f >= 2 && f <= 14 ? 'open' : 'fist';
    const wob = kf(f, [[4, 0], [6, -18], [8, 14], [10, -18], [12, 10], [14, 0]]);
    return {
      R: { t, hand, rot: wob },
      L: { t: [290, 300], hand: 'fist' },
      behindArms: () => notebookClosed(P(300, 304), -10),
      headRot: kf(f, [[0, 0], [5, -5], [13, -5], [19, 0]]),
      rootY: kf(f, [[0, 0], [4, -3], [12, -3], [17, 0]]),
      tailSwing: kf(f, [[0, 0], [6, -4], [10, 3], [16, -2], [20, 0]]),
      mouth: f >= 3 && f <= 15 ? 'open' : 'smile',
      blink: kf(f, [[18, 0], [19.5, 1], [21, 0]]),
    };
  },
  thumbs(f) {
    const t = kf(f, [[0, [186, 326]], [5, [168, 222], 'out'], [8, [172, 232], 'io']]);
    return {
      R: { t, hand: f >= 3 ? 'thumb' : 'fist' },
      headDY: kf(f, [[0, 0], [8, 0], [11, 8, 'out'], [15, 0, 'io']]),
      headRot: kf(f, [[0, 0], [5, -3], [11, 2], [15, -2], [20, -2]]),
      rootY: kf(f, [[0, 0], [5, -3], [11, 1], [15, 0]]),
      mouth: f >= 4 && f < 18 ? 'open' : 'smile',
      blink: kf(f, [[16, 0], [17.5, 1], [19, 0]]),
    };
  },
  scan(f) {
    const t = kf(f, [[0, [186, 326]], [6, [160, 240], 'out']]);
    const scanU = f >= 6 && f <= 13 ? (f - 6) / 7 : null;
    const flash = kf(f, [[12, 0], [13, 1], [17, 0]]);
    const tk = f < 13 ? 0 : kf(f, [[13, 0], [16, 1.25, 'out'], [18, 1, 'io']]);
    return {
      R: { t, hand: 'fist' },
      behindArms: a => phone(a.T, -10, scanU, f >= 13 ? flash : 0),
      fx: '',
      over: a => tick(rot(P(a.T.x - 1, a.T.y - 86), a.T, -10), tk),
      look: f >= 4 && f < 18 ? [-5, 0] : [0, 0],
      headRot: kf(f, [[0, 0], [6, -5], [14, -5], [18, -1]]),
      rootY: kf(f, [[13, 0], [15, -4, 'out'], [18, 0]]),
      mouth: f >= 6 && f < 13 ? 'o' : f >= 13 && f < 19 ? 'open' : 'smile',
    };
  },
  write(f) {
    const nb = notebookOpen(P(258, 302), -6);
    const L1 = [6, -12, 36], L2 = [6, 0, 30];  // local x0,y,len on right page
    const p1 = Math.min(1, Math.max(0, (f - 3) / 6)), p2 = Math.min(1, Math.max(0, (f - 10) / 5));
    const wave = (x0, y, len, u, sgn) => {
      let d = '';
      const N = 18;
      for (let i = 0; i <= N * u; i++) {
        const x = x0 + len * i / N, yy = y + Math.sin(i * 1.7) * 1.6 * sgn;
        const w = nb.map(x, yy);
        d += (i ? 'L' : 'M') + n(w.x) + ' ' + n(w.y);
      }
      return d;
    };
    let tipL;
    if (f < 3) tipL = mix([6, -18], [6, -12], f / 3);
    else if (f <= 9) tipL = [6 + 36 * p1, -12 + Math.sin(18 * p1 * 1.7) * 1.6];
    else if (f < 10) tipL = [42, -6];
    else if (f <= 15) tipL = [6 + 30 * p2, Math.sin(18 * p2 * 1.7) * 1.6 * -1];
    else tipL = mix([36, 0], [30, -16], EASE.out(Math.min(1, (f - 15) / 3)));
    if (f > 9 && f < 10) tipL = mix([42, -6], [6, -4], f - 9);
    const tip = nb.map(tipL[0], tipL[1]);
    const lifted = (f > 9 && f < 10) || f > 15;
    const tipW = P(tip.x, tip.y - (lifted ? 4 : 0));
    const handT = [tipW.x - 10, tipW.y + 12];
    const lookUp = f >= 16;
    return {
      R: { t: handT, hand: 'fist' },
      L: { t: [300, 318], hand: 'fist' },
      behindArms: () => {
        let g = nb.g;
        if (p1 > 0) g += line(wave(L1[0], L1[1], L1[2], p1, 1), 2.6, '#2e4d8f');
        if (p2 > 0) g += line(wave(L2[0], L2[1], L2[2], p2, -1), 2.6, '#2e4d8f');
        return g;
      },
      beforeHands: () => pen(tipW, -125),
      eyes: lookUp ? 'open' : 'down',
      look: lookUp ? [0, 0] : [3, 0],
      headDY: kf(f, [[0, 5], [15, 5], [18, -2, 'out'], [21, 0]]),
      headRot: kf(f, [[0, 4], [15, 4], [19, -2], [22, 0]]),
      mouth: f < 16 ? 'smile' : 'open',
      blink: 0,
    };
  },
  count(f) {
    const Lt = [292, 300], Rt0 = [222, 300];
    // transfer windows
    const W = [[2, 6], [7, 11], [12, 16]];
    const bills = [];
    let Rt = Rt0.slice();
    W.forEach(([a, b], i) => {
      const u = Math.min(1, Math.max(0, (f - a) / (b - a)));
      const e = EASE.io(u);
      const from = P(Lt[0] - 8, Lt[1] - 14 - i * 1.5), to = P(Rt0[0] + 10, Rt0[1] - 14 - i * 2);
      const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * 22;
      const r = mix(14, -16 + i * 6, e);
      bills.push({ c: P(x, y), r, z: u > 0 && u < 1 ? 2 : 1 });
      if (u > 0 && u < 1) Rt = [Rt0[0] + 10 * Math.sin(Math.PI * u), Rt0[1] - 6 * Math.sin(Math.PI * u)];
    });
    const stack = [];
    for (let i = 0; i < 2; i++) stack.push(bill(P(Lt[0] - 6, Lt[1] - 12 + i), 12 + i * 4));
    const nod = kf(f, [[0, 4], [16, 4], [18, 0], [20, 7, 'out'], [23, 0]]);
    return {
      R: { t: Rt, hand: 'fist' },
      L: { t: Lt, hand: 'fist' },
      behindArms: () => stack.join('') + bills.filter(b => b.z === 1).map(b => bill(b.c, b.r)).join(''),
      over: () => bills.filter(b => b.z === 2).map(b => bill(b.c, b.r)).join(''),
      eyes: f < 17 ? 'down' : 'open',
      headDY: nod,
      headRot: kf(f, [[0, 2], [16, 2], [19, 0]]),
      mouth: f < 17 ? (Math.floor(f / 5) % 2 ? 'o' : 'smile') : 'smile',
    };
  },
  celebrate(f) {
    const rootY = kf(f, [[0, 0], [4, 0], [8, -21, 'out'], [9, -22, 'lin'], [13, 0, 'in']]);
    const sy = kf(f, [[0, 1], [3, 0.92], [4, 0.92], [6, 1.06, 'out'], [9, 1], [13, 1], [14, 0.91, 'out'], [17, 1, 'io']]);
    const sx = 2 - sy;
    const up = kf(f, [[0, 0], [3, -0.25], [7, 1, 'out'], [13, 1], [18, 0, 'io']]);
    const R = up < 0 ? [186, 326 + 16 * -up] : mix([186, 326], [152, 176], up);
    const L = up < 0 ? [326, 326 + 16 * -up] : mix([326, 326], [360, 176], up);
    const legR = kf(f, [[4, 0], [8, 8], [11, 8], [13, 0]]);
    const legL = kf(f, [[4, 0], [8, -38], [11, -30], [13, 0]]);
    // confetti in canvas space
    let fx = '';
    if (f >= 7) {
      const tt = (f - 6) / FR;
      const fade = kf(f, [[6, 1], [15, 1], [20, 0]]);
      const pieces = [[-150, -260], [-110, -330], [-60, -360], [60, -360], [115, -320], [150, -250], [-180, -150], [180, -160], [-30, -300], [30, -280], [-140, -200], [140, -210]];
      pieces.forEach(([vx, vy], i) => {
        const x = 256 + vx * tt * 1.3 + Math.sign(vx) * 30, y = 120 + vy * tt + 0.5 * 900 * tt * tt;
        const r = i * 40 + f * (i % 2 ? 25 : -25);
        const col = i % 3 ? C.yellow : C.yellow2;
        fx += `<g transform="translate(${n(x)} ${n(y)}) rotate(${r})" opacity="${n(fade)}"><rect x="-6" y="-3.5" width="12" height="7" rx="1.5" fill="${col}"/></g>`;
      });
    }
    return {
      rootY, sy, sx, legR, legL,
      R: { t: R, hand: 'fist' }, L: { t: L, hand: 'fist' },
      eyes: f >= 5 && f < 15 ? 'happy' : 'open',
      mouth: f >= 5 && f < 15 ? 'grin' : f >= 15 ? 'open' : 'smile',
      headRot: kf(f, [[0, 0], [8, 3], [13, 0]]),
      tailSwing: kf(f, [[4, 0], [8, 8], [13, -8], [17, 3], [21, 0]]),
      shadow: 1 + rootY / 70,
      fx,
    };
  },
};
if (typeof window !== 'undefined') window.frameSVG = frameSVG;
if (typeof module !== 'undefined') module.exports = { frameSVG, ANIMS };
