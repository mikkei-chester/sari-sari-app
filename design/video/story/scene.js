// The 3D store counter for Sarry's story video. One world that never cuts: film.js moves the things in it.
// The app screens are real screenshots of the made-up "Rosa's Store"; products have no brands.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const W = 1080, H = 1920;
export const FONT = "J";
export const load = (src) => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("missing " + src)); i.src = src;
});
export const mat = (color, roughness = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

// ---------- flat pictures (screens, cards, labels)
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export function draw(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
function flat(w, h, r, texture) {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
}
function slab(w, h, r, depth, material) {
  const g = new THREE.ExtrudeGeometry(roundRect(w, h, r), { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}

export function makePhone() {
  const phone = new THREE.Group();
  phone.add(slab(0.75, 1.63, 0.105, 0.055, mat("#1b1f1c", 0.3, { metalness: 0.7 })));
  const picture = document.createElement("canvas"); picture.width = 1080; picture.height = 2400;
  const texture = new THREE.CanvasTexture(picture); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 16;
  const screen = flat(0.72, 1.6, 0.09, texture); screen.position.z = 0.0365; phone.add(screen);
  const back = slab(0.73, 1.61, 0.1, 0.004, mat("#1f8c53", 0.45)); back.position.z = -0.034; phone.add(back);
  const bump = slab(0.2, 0.42, 0.07, 0.03, mat("#0c4a2b", 0.35)); bump.position.set(0.22, 0.54, -0.05); phone.add(bump);
  for (const y of [0.66, 0.54, 0.42]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 40), mat("#0a0c0b", 0.1, { metalness: 0.6 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(0.22, y, -0.075); phone.add(lens);
  }
  return { phone, paint: picture.getContext("2d"), texture };
}

// a piece of a screenshot, lifted off the phone. crop = x, y, w, h on the 1080 x 2400 picture
// "repaint(c, state)" may change the numbers on it while the film runs.
export function makeCard(img, [x, y, w, h], width, repaint, r = 0.04) {
  const g = new THREE.Group(), high = width * h / w;
  g.add(slab(width, high, r, 0.012, mat("#ffffff", 0.6)));
  const canvas = document.createElement("canvas"); canvas.width = w * 1.5; canvas.height = h * 1.5;
  const c = canvas.getContext("2d"); c.scale(1.5, 1.5);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  let last;
  const show = (state) => {
    if (state === last) return; last = state;
    c.drawImage(img, x, y, w, h, 0, 0, w, h); if (repaint) repaint(c, state, [x, y, w, h], img); t.needsUpdate = true;
  };
  show(0);
  const f = flat(width, high, r, t); f.position.z = 0.0155; g.add(f); return { group: g, show };
}
export function makeTile(img, words, width = 0.42) {
  const g = new THREE.Group(), high = width * 0.86;
  g.add(slab(width, high, 0.06, 0.02, mat("#ffffff", 0.6)));
  const f = flat(width, high, 0.06, draw(700, 602, (c) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, 700, 602); c.drawImage(img, 225, 75, 250, 250);
    c.fillStyle = "#17201b"; c.font = `700 82px ${FONT}`; c.textAlign = "center"; c.fillText(words, 350, 475, 640);
  }));
  f.position.z = 0.0195; g.add(f); return g;
}
export function tapRing() {
  const g = new THREE.Group();
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.052, 48), new THREE.MeshBasicMaterial({ color: "#f6b93b", transparent: true, opacity: 0.75, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.087, 48), new THREE.MeshBasicMaterial({ color: "#f6b93b", transparent: true, opacity: 0.95, toneMapped: false }));
  g.add(dot, ring); return g;
}

// ---------- things on the counter (no brands, no faces)
const shadow = (m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };
export function egg() {
  const g = new THREE.SphereGeometry(0.1, 48, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setY(i, y * 1.42); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat("#c98a5a", 0.55)); m.position.y = 0.095; return shadow(m);
}
export function tissue() {
  const g = new THREE.Group();
  const pts = [[0.055, 0], [0.165, 0], [0.175, 0.012], [0.175, 0.288], [0.165, 0.3], [0.055, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mat("#fbfaf6", 0.95)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.302, 40, 1, true).translate(0, 0.15, 0), mat("#b98d5e", 0.9, { side: THREE.DoubleSide })));
  return shadow(g);
}
export function pack(words, color, w = 0.32, h = 0.42, d = 0.15) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, 0.045), mat("#fdf9ee", 0.8)));
  const f = flat(w * 0.8, h * 0.6, 0.03, draw(400, 380, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, 400, 380); c.fillStyle = "#fff"; c.textAlign = "center";
    c.font = `700 84px ${FONT}`; c.fillText(words, 200, 180, 350); c.font = `600 48px ${FONT}`; c.fillText("1/4 kilo", 200, 260);
  }));
  f.position.z = d / 2 + 0.002; g.add(f); g.position.y = h / 2; return shadow(g);
}
export function can(color, r = 0.11, h = 0.27) {
  const g = new THREE.Group(), metal = mat("#d5d8d6", 0.3, { metalness: 0.85 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), metal));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, h * 0.78, 40, 1, true), mat(color, 0.5)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.003, r + 0.003, h * 0.2, 40, 1, true), mat("#fdf9ee", 0.6)));
  g.position.y = h / 2; return shadow(g);
}
function bottle(color, cap) {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.085, 0], [0.092, 0.02], [0.092, 0.27], [0.07, 0.34], [0.034, 0.41], [0.034, 0.47], [0, 0.47]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat(color, 0.18)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 32).translate(0, 0.485, 0), mat(cap, 0.5)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.12, 40, 1, true).translate(0, 0.17, 0), mat("#fdf9ee", 0.6)));
  return shadow(g);
}
export function bill(words, color) {
  const g = new THREE.PlaneGeometry(0.62, 0.27, 40, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * 0.014 + 0.02);
  g.computeVertexNormals();
  const t = draw(1240, 540, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h); c.strokeStyle = "#ffffffaa"; c.lineWidth = 10; c.strokeRect(34, 34, w - 68, h - 68);
    c.fillStyle = "#ffffff30"; c.beginPath(); c.arc(w / 2, h / 2, 190, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = `700 210px ${FONT}`; c.textAlign = "center"; c.fillText(words, w / 2, h / 2 + 74);
  });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; const o = new THREE.Group(); o.add(m); return shadow(o);
}
export function coin(words) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 56), mat("#c9ccca", 0.3, { metalness: 0.9 })));
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.066, 48), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5, map: draw(256, 256, (c) => {
    c.fillStyle = "#d9dcda"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#5d6461"; c.font = `700 130px ${FONT}`; c.textAlign = "center"; c.fillText(words, 128, 174);
  }) }));
  f.rotation.x = -Math.PI / 2; f.position.y = 0.0075; g.add(f); g.position.y = 0.007; return shadow(g);
}
export function notebook() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.05, 0.68, 4, 0.012).translate(0, 0.025, 0), mat("#fbf6e8", 0.9)));
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.012, 0.7, 3, 0.005).translate(0, 0.054, 0), mat("#7b3fb8", 0.7)));
  const l = flat(0.36, 0.15, 0.02, draw(720, 300, (c) => {
    c.fillStyle = "#fbf6e8"; c.fillRect(0, 0, 720, 300); c.fillStyle = "#5b2696"; c.font = `700 130px ${FONT}`; c.textAlign = "center"; c.fillText("LISTAHAN", 360, 195, 640);
  }));
  l.rotation.x = -Math.PI / 2; l.position.set(0, 0.0615, -0.12); g.add(l);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 20), mat("#1e6fd9", 0.4));
  pen.rotation.set(Math.PI / 2, 0, 0.5); pen.position.set(0.05, 0.075, 0.12); g.add(pen);
  return shadow(g);
}

// ---------- the store
export function room() {
  const back = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), mat("#f1e6cf", 1));
  wall.position.set(0, 2, -2.9); wall.receiveShadow = true; back.add(wall);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const colors = ["#1f8c53", "#f6b93b", "#d9573a", "#2f7fc4", "#0c4a2b", "#e8a05a"];
  for (let row = 0; row < 5; row++) {
    const y = -0.35 + row * 0.78;
    const board = new THREE.Mesh(new RoundedBoxGeometry(7, 0.07, 0.62, 2, 0.02), mat("#b07a45", 0.8));
    board.position.set(0, y, -2.45); board.castShadow = board.receiveShadow = true; back.add(board);
    for (let x = -2.7; x < 2.8;) {
      const color = colors[Math.floor(rnd() * 6)], kind = Math.floor(rnd() * 3), count = 2 + Math.floor(rnd() * 3);
      const step = [0.25, 0.22, 0.33][kind];
      for (let i = 0; i < count; i++, x += step) {
        const o = kind === 0 ? can(color) : kind === 1 ? bottle(color, "#fdf9ee") : shadow(new THREE.Mesh(new RoundedBoxGeometry(0.29, 0.46, 0.2, 4, 0.03).translate(0, 0.23, 0), mat(color, 0.7)));
        o.position.x = x; o.position.z = -2.4; o.position.y += y + 0.035; back.add(o);
      }
      x += 0.12;
    }
  }
  return { back, wall };
}
const mix = (a, b, e) => new THREE.Color(a).lerp(new THREE.Color(b), e);
export function lights(scene, env) {
  scene.environment = env;
  const sun = new THREE.DirectionalLight(); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 7; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, far: 16 });
  const sky = new THREE.HemisphereLight("#ffffff", "#8a6a48"); scene.add(sun, sky);
  return (e) => {
    scene.environmentIntensity = 0.5 - 0.28 * e;
    sun.color = mix("#fff3dc", "#ffb066", e); sun.intensity = 2.7 - 0.1 * e; sun.position.set(-2.6 - 1.4 * e, 5 - 2.4 * e, 4);
    sky.color = mix("#ffffff", "#ffd3a0", e); sky.intensity = 0.9 - 0.4 * e;
  };
}
export function makeCounter(scene) {
  const grain = draw(2048, 1024, (c, w, h) => {
    c.fillStyle = "#c08a52"; c.fillRect(0, 0, w, h); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { c.fillStyle = r() > 0.5 ? "#a8713c22" : "#dba86e22"; c.fillRect(0, r() * h, w, 2 + r() * 9); }
    c.fillStyle = "#7d512a66"; for (const y of [256, 512, 768]) c.fillRect(0, y, w, 4);
  });
  const top = new THREE.Mesh(new RoundedBoxGeometry(9, 0.22, 2.6, 4, 0.04), new THREE.MeshStandardMaterial({ map: grain, roughness: 0.6 }));
  top.position.set(0, -0.11, 0.35); top.receiveShadow = true;
  const face = new THREE.Mesh(new THREE.BoxGeometry(9, 2, 0.1), mat("#1f8c53", 0.8)); face.position.set(0, -1.2, 1.5); scene.add(top, face);
}
export function makeRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping;
  return { r, env: new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture };
}
export { THREE };
