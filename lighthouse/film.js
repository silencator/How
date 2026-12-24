// "The moving lighthouse" (Cape Hatteras, 1999) - Dr. Watt and a 2D crew in a 3D coast.
// Contract for render.mjs: window.total, window.renderAt(t, n). Every frame is a pure function of t.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, H, clamp, lerp, seg, smooth, easeInOut, easeOut, spring, backOut, halton, hash } from './lib.js';
import { drawChar, CAST, CW, CH } from './characters.js';

// fonts for captions
// caption font: ?font=montserrat | luckiest | bangers | bebas | anton  (render.mjs --font=...)
const FONTS = { montserrat: ['Montserrat', 900, 82, 98, 16], luckiest: ['Luckiest Guy', 400, 84, 100, 16], bangers: ['Bangers', 400, 104, 104, 14], bebas: ['Bebas Neue', 400, 120, 112, 14], anton: ['Anton', 400, 96, 108, 14] };
const CAP = FONTS[new URLSearchParams(location.search).get('font') || 'montserrat'];
for (const [fam, w, file] of [['Montserrat', 900, 'montserrat/files/montserrat-latin-900-normal.woff2'], ['Montserrat', 800, 'montserrat/files/montserrat-latin-800-normal.woff2'],
  ['Luckiest Guy', 400, 'luckiest-guy/files/luckiest-guy-latin-400-normal.woff2'], ['Bangers', 400, 'bangers/files/bangers-latin-400-normal.woff2'],
  ['Bebas Neue', 400, 'bebas-neue/files/bebas-neue-latin-400-normal.woff2'], ['Anton', 400, 'anton/files/anton-latin-400-normal.woff2']]) {
  const f = new FontFace(fam, `url(./node_modules/@fontsource/${file})`, { weight: String(w) }); await f.load(); document.fonts.add(f);
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHUTTER = 0.5 / 60;   // 180-degree shutter at 60 fps

// ---------- renderer ----------
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: +(new URLSearchParams(location.search).get("msaa") ?? 4) });
const accum = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0907);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.12;
scene.fog = new THREE.Fog(0x1a120c, 9, 26);

const mat = (color, roughness = 0.7, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
function add(geo, material, x = 0, y = 0, z = 0, parent = scene, shadow = true) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; }
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d'); draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat[0] !== 1 || repeat[1] !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- the worlds of the film, all built around the origin; one is visible at a time ----------
const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
const rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
const SETS = {};
const mkSet = (name, o) => { const g = new THREE.Group(); g.visible = false; scene.add(g); SETS[name] = { g, bg: 0x000000, fog: [30, 60], hemi: [0xffffff, 0x887766, 0.6], sun: [0xffe6c0, 0.5, [-3, 5, 4]], key: 0xffe8c8, kI: 1, env: 0.2, ...o }; return g; };
const txt = (c, s, x, y, size, col, w = 900, al = 'center') => { c.font = `${w} ${size}px Montserrat`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
const sign = (g, w, h, px, draw, x, y, z, rough = 0.7) => add(new THREE.PlaneGeometry(w, h), mat(0xffffff, rough, 0, { map: canvasTex(px, Math.round(px * h / w), draw), alphaTest: 0.4, side: THREE.DoubleSide }), x, y, z, g, false);
const grain = (c, w, h, n, col, a, s = 3) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${col},${a * hash(i)})`; c.fillRect(hash(i * 3.1) * w, hash(i * 5.7) * h, s, s); } };

// merged little balls, one mesh per colour: flowers, leaves, petals
function balls(g, list, det = 1, rough = 0.75) { const by = {}; for (const [x, y, z, r, col, sx = 1, sy = 1, sz = 1] of list) { const b = new THREE.IcosahedronGeometry(r, det); b.scale(sx, sy, sz); b.translate(x, y, z); (by[col] ??= []).push(b); } for (const col in by) add(mergeGeometries(by[col]), mat(+col, rough), 0, 0, 0, g); }
const PINKS = [0xf6a5bd, 0xfff4ee, 0xf7c9b0, 0xe8809c, 0xfff4ee];
function posy(g, x, y, z, s = 1, seed = 1, pal = PINKS) { const l = []; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.026 * Math.sqrt(i) * s; l.push([x + Math.cos(a) * r, y + 0.05 * s - 0.004 * i * s, z + Math.sin(a) * r, 0.03 * s * (0.8 + 0.5 * hash(i + seed)), pal[i % pal.length]]); } for (let i = 0; i < 7; i++) { const a = i * 0.9; l.push([x + Math.cos(a) * 0.1 * s, y + 0.0, z + Math.sin(a) * 0.1 * s, 0.032 * s, 0x5f9a4c, 1.3, 0.6, 1]); } balls(g, l); }
function arch(g, x, z, R, H0, seed = 1, pal = PINKS) { const l = [], put = (px, py, i) => { for (let k = 0; k < 3; k++) { const q = i * 3 + k + seed * 31; l.push([px + 0.2 * (hash(q) - 0.5), py + 0.2 * (hash(q * 3) - 0.5), z + 0.2 * (hash(q * 7) - 0.5), 0.05 + 0.05 * hash(q * 11), k === 2 ? 0x5f9a4c : pal[q % pal.length]]); } };
  for (let i = 0; i <= 46; i++) { const a = Math.PI * i / 46; put(x + Math.cos(a) * R, H0 + Math.sin(a) * R, i); } for (let i = 0; i < 18; i++) for (const s of [-1, 1]) put(x + s * R, H0 * i / 18, 100 + i * 2 + s);
  balls(g, l); }
function hedge(g, x, z, w, h, d = 0.5) { const l = []; const n = Math.round(w * h * 34); for (let i = 0; i < n; i++) l.push([x + (hash(i + x) - 0.5) * w, hash(i * 3 + x) * h, z + d / 2 + 0.05 * hash(i * 7), 0.09 + 0.06 * hash(i * 5), [0x3f7d3a, 0x4f8f45, 0x356b33][i % 3], 1, 1, 0.6]); balls(g, l, 0); add(rbox(w, h, d, 0.05), mat(0x3a7036, 0.95), x, h / 2, z, g); }
function tree(g, x, z, s = 1, pal = [0x4f8f45, 0x62a552, 0x3f7d3a]) { add(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 1.5 * s, 10), mat(0x6b4a30, 0.9), x, 0.75 * s, z, g); const l = []; for (let i = 0; i < 46; i++) { const a = hash(i + x) * 6.283, b = hash(i * 3 + z) * 2 - 1, q = Math.sqrt(1 - b * b); l.push([x + Math.cos(a) * q * 0.75 * s, (2.0 + b * 0.62) * s, z + Math.sin(a) * q * 0.6 * s, (0.24 + 0.14 * hash(i * 7)) * s, pal[i % pal.length]]); } balls(g, l, 1); }
const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 1.0) });
function bulbs(g, pts, dip = 0.35, n = 11) { const l = []; for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], cur = []; for (let i = 0; i <= n; i++) { const u = i / n, p = V(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - dip * 4 * u * (1 - u), lerp(a[2], b[2], u)); cur.push(p); const s = new THREE.SphereGeometry(0.032, 10, 8); s.translate(p.x, p.y - 0.045, p.z); l.push(s); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cur), 24, 0.006, 5), mat(0x2a2a2a, 0.8), 0, 0, 0, g, false); } add(mergeGeometries(l), bulbM, 0, 0, 0, g, false); }
const clothM = mat(0xfffaf2, 0.9);
function table(g, x, z, r = 0.55, y = 0.72, runner = 0xf6a5bd) { const ge = new THREE.CylinderGeometry(r, r * 1.12, y, 48, 1); { const p = ge.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(a * 12); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } ge.computeVertexNormals(); } add(ge, clothM, x, y / 2, z, g); add(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.006, 40), mat(runner, 0.9), x, y + 0.003, z, g); }
const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.35 });
function flute(g, x, y, z, col = 0xffb03a) { add(new THREE.CylinderGeometry(0.026, 0.012, 0.11, 14), glassM, x, y + 0.15, z, g, false); add(new THREE.CylinderGeometry(0.021, 0.011, 0.075, 14), mat(col, 0.2, 0, { emissive: col, emissiveIntensity: 0.25 }), x, y + 0.14, z, g, false); add(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), glassM, x, y + 0.05, z, g, false); add(new THREE.CylinderGeometry(0.028, 0.028, 0.005, 16), glassM, x, y + 0.004, z, g, false); }
const plateM = mat(0xfbf8f2, 0.22);
function plate(g, x, y, z, r = 0.12) { add(new THREE.CylinderGeometry(r, r * 0.75, 0.014, 32), plateM, x, y + 0.008, z, g); }
function chair(g, x, z, rot = 0, col = 0xf4ead6) { const q = [], b = (w, h, d, px, py, pz) => q.push(new THREE.BoxGeometry(w, h, d).translate(px, py, pz)); for (const s of [-1, 1]) { b(0.03, 0.95, 0.03, s * 0.18, 0.475, -0.18); b(0.03, 0.45, 0.03, s * 0.18, 0.225, 0.18); } b(0.42, 0.04, 0.42, 0, 0.45, 0); for (const y of [0.62, 0.78, 0.92]) b(0.36, 0.035, 0.025, 0, y, -0.18); const m = add(mergeGeometries(q), mat(col, 0.55), x, 0, z, g); m.rotation.y = rot; return m; }
function balloon(g, x, y, z, col, s = 1) { const m = add(new THREE.SphereGeometry(0.17 * s, 24, 18), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.7 }), x, y, z, g); m.scale.y = 1.18; add(new THREE.CylinderGeometry(0.003, 0.003, y, 5), mat(0xffffff, 0.8), x, y / 2, z, g, false); return m; }

// the world outside: a painted panorama all the way round, and a lawn
function outdoor(name, o) {
  const g = mkSet(name, o), pano = canvasTex(2048, 1024, (c, w, h) => {
    const s = c.createLinearGradient(0, 250, 0, 830); o.sky.forEach((k, i) => s.addColorStop(i / (o.sky.length - 1), k)); c.fillStyle = s; c.fillRect(0, 0, w, h);
    if (o.stars) for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * hash(i)})`; c.beginPath(); c.arc(hash(i * 3) * w, 250 + hash(i * 7) * 460, 1 + 1.6 * hash(i * 5), 0, 7); c.fill(); }
    if (o.disc) { const [x, y, r, k] = o.disc, gl = c.createRadialGradient(x, y, r * 0.5, x, y, r * 5); gl.addColorStop(0, k); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    if (o.cloud) { c.fillStyle = o.cloud; for (let i = 0; i < 13; i++) { const x = hash(i * 3 + 1) * w, y = 420 + 260 * hash(i * 7), q = 0.6 + hash(i); for (const dx of [-w, 0, w]) { c.beginPath(); for (let k = 0; k < 6; k++) { const ex = x + dx + (k - 2.5) * 34 * q, ey = y - 14 * q * Math.sin(k * 0.62); c.moveTo(ex + 36 * q, ey); c.ellipse(ex, ey, 36 * q, 24 * q, 0, 0, 6.2832); } c.fill('nonzero'); } } }
    (o.hills || []).forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, 740 + k * 34 - 34 * Math.sin(x / w * 6.283 * (3 + k) + k * 2) - 14 * Math.sin(x / w * 6.283 * (9 + k * 2))); c.lineTo(w, h); c.fill(); });
    if (o.woods) for (let i = 0; i < 150; i++) { c.fillStyle = o.woods[i % o.woods.length]; const x = hash(i * 3) * w, y = 800 - 20 * hash(i * 7), r = 22 + 26 * hash(i); for (const dx of [-w, 0, w]) { c.beginPath(); c.arc(x + dx, y, r, 0, 7); c.fill(); } }
    if (o.sea) { const q = c.createLinearGradient(0, 770, 0, 880); q.addColorStop(0, '#2f8fb8'); q.addColorStop(1, '#6fd0d0'); c.fillStyle = q; c.fillRect(0, 770, w, 254); c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 90; i++) c.fillRect(hash(i) * w, 775 + 80 * hash(i * 3), 20 + 50 * hash(i * 5), 2.5); }
  });
  pano.wrapS = THREE.RepeatWrapping; pano.repeat.set(2, 1);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 14, 48, 1, true), new THREE.MeshBasicMaterial({ map: pano, side: THREE.BackSide, fog: false, color: new THREE.Color(o.pano ?? 0.85, o.pano ?? 0.85, o.pano ?? 0.85) })); cyl.position.y = 4.2; cyl.rotation.y = o.turn ?? 0; g.add(cyl);
  const gt = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = o.ground[0]; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = hash(i * 3.3) * w, y = hash(i * 7.7) * h; c.strokeStyle = o.ground[1 + i % (o.ground.length - 1)]; c.globalAlpha = 0.5; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * (hash(i) - 0.5), y - (o.sand ? 2 : 13)); c.stroke(); } }, [9, 9]);
  const f = add(new THREE.CircleGeometry(13.2, 48), mat(0xffffff, 0.95, 0, { map: gt }), 0, 0, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; return g;
}
// the world inside: back wall z -3.4, walls x +-3.6
function indoor(name, o) {
  const g = mkSet(name, o), X = o.x ?? 3.6, H0 = o.h ?? 2.9, Z = -3.4;
  const wt = canvasTex(1024, 768, o.wall), ft = canvasTex(1024, 1024, o.floor, [3, 3]); ft.wrapS = ft.wrapT = wt.wrapS = THREE.RepeatWrapping;
  const wm = (r) => { const t = wt.clone(); t.needsUpdate = true; t.repeat.set(r, 1); return mat(0xffffff, 0.92, 0, { map: t }); };
  add(new THREE.PlaneGeometry(X * 2, H0), wm(o.rep ?? 2), 0, H0 / 2, Z, g).castShadow = false;
  for (const s of [-1, 1]) { const m = add(new THREE.PlaneGeometry(8, H0), wm(o.rep ?? 2), s * X, H0 / 2, 0.6, g); m.rotation.y = -s * Math.PI / 2; m.castShadow = false; }
  const f = add(new THREE.PlaneGeometry(X * 2, 8), mat(0xffffff, o.fr ?? 0.5, 0, { map: ft }), 0, 0, 0.6, g); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  add(new THREE.PlaneGeometry(X * 2, 8), mat(o.ceil ?? 0xf6efe2, 0.95), 0, H0, 0.6, g, false).rotation.x = Math.PI / 2; return g;
}
const planks = (a, b) => (c, w, h) => { for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) { const off = (r % 2) * 170, x = k * 341 - off, y = r * 128, q = 0.86 + 0.26 * hash(r * 7 + k); c.fillStyle = `rgb(${a.map((v) => Math.round(v * q)).join()})`; for (const xx of [x, x + 1024]) c.fillRect(xx, y, 341, 128); c.fillStyle = b; c.fillRect(x, y, 341, 3); c.fillRect(x, y, 3, 128); c.fillRect(x + 1024, y, 3, 128); } grain(c, w, h, 2500, '60,30,10', 0.12, 4); };
const panel = (top, low, trim) => (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); grain(c, w, h, 2600, '80,60,40', 0.07); const y0 = h * 0.64; c.fillStyle = low; c.fillRect(0, y0, w, h); c.fillStyle = trim; c.fillRect(0, y0 - 8, w, 18); c.fillRect(0, h - 36, w, 36); for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(60,40,20,0.3)'; c.lineWidth = 5; c.strokeRect(26 + i * 256, y0 + 40, 204, h - y0 - 100); } };

// merged parts, one mesh per colour: M(g, [[geometry, colour], ...])
function M(g, list, rough = 0.6, metal = 0) { const by = {}; for (const [ge, col] of list) (by[col] ??= []).push(ge.index ? ge.toNonIndexed() : ge); for (const col in by) { by[col].forEach((q) => { for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); }); add(mergeGeometries(by[col]), mat(+col, rough, metal), 0, 0, 0, g); } return g; }
const bx = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
const cy = (r1, r2, h, x, y, z, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z);
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

// ---------- things that come and go: hidden every frame, a shot shows what it needs with show() ----------
const DYN = {};
const dyn = (name) => { const g = new THREE.Group(); g.visible = false; scene.add(g); DYN[name] = g; return g; };
const show = (name, x, y, z, s = 1, ry = 0, rz = 0) => { const g = DYN[name]; g.visible = s > 0.002; g.position.set(x, y, z); if (typeof s === 'number') g.scale.setScalar(Math.max(0.002, s)); g.rotation.set(0, ry, rz); return g; };

// big solid 3D numbers: the text is a stack of cut-out layers, bright in front, dark behind
function num3d(name, lines, w, px = 1024) {
  const g = dyn(name), H0 = lines.reduce((a, l) => a + l[1] * 1.08, 0) + 30, h = w * H0 / px;
  { const c = document.createElement('canvas').getContext('2d'); lines = lines.map(([t, z, k]) => { c.font = `900 ${z}px Montserrat`; const f = Math.min(1, px * 0.93 / (c.measureText(t).width + z * 0.13)); return [t, z * f, k]; }); }
  const draw = (front) => (c) => { let y = 15; c.lineJoin = 'round'; for (const [s, size, col] of lines) { y += size * 0.54; c.font = `900 ${size}px Montserrat`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = size * 0.13; c.strokeStyle = front ? '#17110f' : '#fff'; c.strokeText(s, px / 2, y); c.fillStyle = front ? col : '#fff'; c.fillText(s, px / 2, y); if (front) { c.save(); c.globalCompositeOperation = 'source-atop'; const q = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(0.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,0.18)'); c.fillStyle = q; c.fillRect(0, y - size / 2, px, size); c.restore(); } y += size * 0.54; } };
  const f = canvasTex(px, Math.round(H0), draw(true)), b = canvasTex(px, Math.round(H0), draw(false)), geo = new THREE.PlaneGeometry(w, h), side = mat(0x2a1712, 0.6, 0, { map: b, alphaTest: 0.5, side: THREE.DoubleSide });
  for (let i = 1; i < 9; i++) add(geo, side, 0, 0, -0.009 * i, g).castShadow = i === 8;
  add(geo, new THREE.MeshBasicMaterial({ map: f, alphaTest: 0.5, color: new THREE.Color(0.8, 0.8, 0.8) }), 0, 0, 0, g, false); g.h = h; return g;
}
const him2d = (id, p) => { const cv = Object.assign(document.createElement('canvas'), { width: CW, height: CH }); drawChar(cv.getContext('2d'), CAST[id], { t: 0.35, ...p }); return cv; };
// a drawn board that repaints only when its state changes
function mkBoard(parent, w, h, px, draw, glowing) { const cv = Object.assign(document.createElement('canvas'), { width: px, height: Math.round(px * h / w) }), c = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = add(new THREE.PlaneGeometry(w, h), glowing ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.9, 0.9, 0.9) }) : mat(0xffffff, 0.85, 0, { map: t }), 0, 0, 0, parent); m.castShadow = false; let k = null; const set = (...a) => { const q = a.map((v) => (typeof v === 'number' ? Math.round(v * 40) : v)).join(); if (q === k) return; k = q; c.save(); c.lineCap = c.lineJoin = 'round'; draw(c, cv.width, cv.height, ...a); c.restore(); t.needsUpdate = true; }; return { m, set }; }
const stampOn = (c, x, y, s, size, col, z, r = -0.16) => { if (z <= 0) return; const q = 1 + 1.2 * (1 - clamp(z)); c.save(); c.translate(x, y); c.rotate(r); c.scale(q, q); c.font = `900 ${size}px Montserrat`; const w = c.measureText(s).width / 2 + size * 0.32; c.lineWidth = size * 0.13; c.strokeStyle = col; rr(c, -w, -size * 0.72, w * 2, size * 1.44, size * 0.2, 'rgba(255,248,240,0.94)'); c.stroke(); txt(c, s, 0, size * 0.05, size, col); c.restore(); };
const heart2 = (c, x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.8, y - s * 1.2, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.5, y - s * 0.2, x, y + s * 0.9); c.fill(); };
const face2 = (c, id, x, y, s, p) => { const k = CAST[id].duo; c.drawImage(him2d(id, p), k ? 50 : 60, k ? 20 : 30, k ? 412 : 392, k ? 430 : 400, x - s / 2, y - s / 2, s, s); };

// transparent sign that repaints only when its state changes (counters, labels)
function tagB(name, w, h, px, draw) { const g = dyn(name), cv = Object.assign(document.createElement('canvas'), { width: px, height: Math.round(px * h / w) }), c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, alphaTest: 0.35, fog: false, color: new THREE.Color(0.86, 0.86, 0.86), side: THREE.DoubleSide }), 0, 0, 0, g, false); let k = null;
  return (...a) => { const q = a.join('|'); if (q === k) return; k = q; c.clearRect(0, 0, cv.width, cv.height); c.save(); c.lineCap = c.lineJoin = 'round'; draw(c, cv.width, cv.height, ...a); c.restore(); tx.needsUpdate = true; }; }
const fat = (c, s, x, y, size, col, max = 1e9, edge = '#17110f') => { c.font = `900 ${size}px Montserrat`; const f = Math.min(1, max / c.measureText(s).width), z = size * f; c.font = `900 ${z}px Montserrat`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = z * 0.24; c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

// ================= the lighthouse, 10 units tall: brick octagon, black and white spiral, black iron top
const spiral = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#f1ece0'; c.fillRect(0, 0, w, h); c.fillStyle = '#23222a'; for (let k = -5; k < 6; k++) { const x = k * w / 2; c.beginPath(); c.moveTo(x, h); c.lineTo(x + w / 4, h); c.lineTo(x + w / 4 + 1.5 * w, 0); c.lineTo(x + 1.5 * w, 0); c.fill(); } grain(c, w, h, 5000, '120,110,100', 0.12, 4); c.strokeStyle = 'rgba(90,85,95,0.16)'; c.lineWidth = 3; for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
const brickT = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#c9a48c'; c.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) for (let k = -1; k < 32; k++) { const q = 0.82 + 0.34 * hash(r * 41 + k); c.fillStyle = `rgb(${Math.round(176 * q)},${Math.round(74 * q)},${Math.round(54 * q)})`; c.fillRect(k * 32 + (r % 2) * 16 + 1, r * 21.4 + 1, 29, 18.5); } });
const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.05, 0.6) });
function lighthouse(g) {
  const oct = (r1, r2, h, y, m) => { const q = add(new THREE.CylinderGeometry(r1, r2, h, 8).toNonIndexed(), m, 0, y, 0, g); q.rotation.y = Math.PI / 8; q.geometry.computeVertexNormals(); return q; };
  const stone = mat(0xd9d0bd, 0.85), iron = mat(0x24242c, 0.5, 0.2);
  oct(1.07, 1.1, 0.14, 0.07, stone); oct(0.93, 1.0, 0.86, 0.5, mat(0xffffff, 0.9, 0, { map: brickT })); oct(1.0, 1.0, 0.07, 0.95, stone);
  const L = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; for (let k = 0; k < 5; k++) L.push([new THREE.BoxGeometry(k % 2 ? 0.1 : 0.15, 0.15, 0.09).translate(0, 0.22 + k * 0.155, 0.975 - k * 0.012).rotateY(a), 0xe6dfcf]); }
  L.push([bx(0.36, 0.62, 0.06, 0, 0.45, 0.9), 0xe6dfcf], [bx(0.26, 0.54, 0.07, 0, 0.41, 0.905), 0x2c5a4a], [cy(0.02, 0.02, 0.03, 0.08, 0.42, 0.95), 0xe8b830]); for (let i = 0; i < 3; i++) L.push([bx(0.42 + i * 0.1, 0.05, 0.12 + i * 0.09, 0, 0.12 - i * 0.045, 0.98 + i * 0.045), 0xcfc6b4]);
  M(g, L, 0.8);
  add(new THREE.CylinderGeometry(0.43, 0.76, 7.25, 56, 1, true), mat(0xffffff, 0.75, 0, { map: spiral }), 0, 4.6, 0, g);
  const Wn = []; for (const [y, a] of [[1.9, 0.0], [3.3, 0.25], [4.7, 0.05], [6.1, -0.2], [7.3, 0.1]]) { const r = 0.76 - (y - 0.98) / 7.25 * 0.33; Wn.push([bx(0.16, 0.3, 0.05, 0, y, r).rotateY(a), 0xd9d0bd], [bx(0.1, 0.23, 0.06, 0, y, r + 0.005).rotateY(a), 0x2a3648]); } M(g, Wn, 0.6);
  add(new THREE.CylinderGeometry(0.62, 0.44, 0.24, 32), iron, 0, 8.28, 0, g); add(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 32), iron, 0, 8.42, 0, g);
  const R = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; R.push([cy(0.012, 0.012, 0.26, Math.cos(a) * 0.64, 8.57, Math.sin(a) * 0.64, 6), 0x24242c]); } for (const y of [8.58, 8.7]) R.push([new THREE.TorusGeometry(0.64, 0.013, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), 0x24242c]); M(g, R, 0.5);
  add(new THREE.CylinderGeometry(0.36, 0.38, 0.22, 24), iron, 0, 8.55, 0, g); add(new THREE.CylinderGeometry(0.31, 0.31, 0.66, 24), lampM, 0, 8.98, 0, g, false);
  const B = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; B.push([cy(0.016, 0.016, 0.66, Math.cos(a) * 0.335, 8.98, Math.sin(a) * 0.335, 6), 0x24242c]); } for (const y of [8.86, 9.12]) B.push([new THREE.TorusGeometry(0.335, 0.011, 6, 30).rotateX(Math.PI / 2).translate(0, y, 0), 0x24242c]); M(g, B, 0.5);
  add(new THREE.CylinderGeometry(0.06, 0.44, 0.36, 24), iron, 0, 9.47, 0, g); add(new THREE.SphereGeometry(0.08, 16, 12), iron, 0, 9.7, 0, g); add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), iron, 0, 9.87, 0, g);
}
lighthouse(dyn('lh'));
const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.82, 0.45), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
{ const g = dyn('beams'); for (const s of [-1, 1]) for (const [r, o] of [[1.5, 1], [0.8, 1]]) { const c = new THREE.ConeGeometry(r, 14, 32, 1, true).translate(0, -7, 0).rotateZ(s * Math.PI / 2); add(c, beamM, 0, 8.98, 0, g, false); void o; } }

// ---------- the carriage: main beams along x, cross beams, rollers, and the track it runs on (same units as the lighthouse)
const steelT = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#c8553a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(0, 0, w, 9); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, h - 11, w, 11); c.fillStyle = 'rgba(40,10,5,0.5)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(16 + i * 28, h / 2, 4, 0, 7); c.fill(); } });
const steelM = mat(0xffffff, 0.45, 0.15, { map: steelT }), greyM = mat(0x8b93a3, 0.4, 0.3);
const ibeam = (g, len, h, w, x, y, z, m, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); add(new THREE.BoxGeometry(len, h * 0.2, w), m, 0, h * 0.4, 0, q); add(new THREE.BoxGeometry(len, h * 0.2, w), m, 0, -h * 0.4, 0, q); add(new THREE.BoxGeometry(len, h * 0.62, w * 0.4), m, 0, 0, 0, q); return q; };
const BY = 0.365, ZR = [0.88, 0, -0.88];      // height of the brick base on the carriage; the three lines of track
const mainB = [], crossB = [], rollers = [];
{ const g = dyn('carriage'); for (const z of ZR) mainB.push(ibeam(g, 2.5, 0.12, 0.13, 0, 0.215, z, steelM)); for (let i = 0; i < 6; i++) crossB.push(ibeam(g, 2.2, 0.085, 0.1, -0.95 + i * 0.38, 0.318, 0, mat(0xe2a13a, 0.45, 0.15), Math.PI / 2));
  const wt = canvasTex(128, 128, (c) => { c.fillStyle = '#aab2c2'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#3a3f4e'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.arc(64 + 38 * Math.cos(a), 64 + 38 * Math.sin(a), 10, 0, 7); c.fill(); } c.beginPath(); c.arc(64, 64, 15, 0, 7); c.fillStyle = '#ffce3a'; c.fill(); c.strokeStyle = '#3a3f4e'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); });
  const side = mat(0xb8c0cf, 0.35, 0.35), cap = mat(0xffffff, 0.4, 0.2, { map: wt });
  for (const z of ZR) for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.15, 20).rotateX(Math.PI / 2), side); const f = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), cap); f.position.z = 0.0765; m.add(f); m.castShadow = true; m.position.set(-1.05 + i * 0.35, 0.105, z); g.add(m); rollers.push(m); } }
{ const g = dyn('track'); for (const z of ZR) { add(new THREE.BoxGeometry(30, 0.035, 0.24), mat(0x6f7788, 0.45, 0.3), 0, 0.035, z, g); const q = []; for (let i = 0; i < 60; i++) q.push([bx(0.12, 0.03, 0.4, -14.75 + i * 0.5, 0.012, z), 0x6b4a30]); M(g, q, 0.9); } }
// the push jack: a clamp that grips the track, a cylinder and a rod
const ramRod = [], ramB = [];
{ const g = dyn('ram'); for (const z of ZR) { const b = new THREE.Group(); g.add(b); ramB.push(b); add(rbox(0.2, 0.2, 0.24, 0.02), mat(0x3f7fd0, 0.4, 0.1), 0.1, 0.15, z, b); add(new THREE.CylinderGeometry(0.075, 0.075, 0.52, 20).rotateZ(Math.PI / 2), mat(0xffc62e, 0.35, 0.05), -0.26, 0.215, z, b); add(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 20).rotateZ(Math.PI / 2), mat(0x2a2d38, 0.5), -0.5, 0.215, z, b); const r = add(new THREE.CylinderGeometry(0.036, 0.036, 1, 14).rotateZ(Math.PI / 2), mat(0xe6ecf6, 0.18, 0.5), 0, 0.215, z, g); ramRod.push(r); } }
// ram(x of the carriage's back end, how far the clamp stands behind it)
function ram(xb, ext, z, s, y = 0) { show('ram', xb + ext * s + 0.56 * s, y, z, s); ramRod.forEach((r) => { const l = ext + 0.12; r.scale.x = l; r.position.x = -0.5 - l / 2; }); }
const STEP = 0.262;      // five feet, in lighthouse units (193 ft = 10 units)
// the push cycle: the rod pushes the tower one step, then the clamp lets go and catches up. returns [steps done, rod length 0..1]
function cycle(q) { if (q <= 0) return [0, 0]; const n = Math.floor(q), f = q - n, push = easeInOut(clamp(f / 0.62)), back = easeInOut(clamp((f - 0.66) / 0.3)); return [n + push, push - back]; }

// lifting jacks (red cans with a chrome rod) and the old foundation
const jackR = [];
{ const g = dyn('jacks'); for (const [x, z] of [[-0.86, 0.72], [-0.3, 0.86], [0.3, 0.86], [0.86, 0.72], [-0.8, -0.6], [0.8, -0.6]]) { add(new THREE.CylinderGeometry(0.095, 0.115, 0.2, 22), mat(0xe0402e, 0.35, 0.05), x, 0.1, z, g); add(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 22), mat(0xffce3a, 0.4), x, 0.2, z, g); const r = add(new THREE.CylinderGeometry(0.055, 0.055, 1, 18), mat(0xe6ecf6, 0.16, 0.55), x, 0.2, z, g); jackR.push(r); const c = add(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18), mat(0x3a3f4e, 0.5), x, 0.2, z, g); r.userData.c = c; } }
function jacks(k, x, z, s, y = 0) { show('jacks', x, y, z, s); jackR.forEach((r) => { const l = 0.02 + k; r.scale.y = l; r.position.y = 0.2 + l / 2; r.userData.c.position.y = 0.2 + l; }); }
{ const g = dyn('found'); const q = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const w = 0.29, x = -1.15 + (i + 0.5) * w + (r % 2) * 0.06; q.push([bx(w - 0.02, 0.19, 0.5, x, -0.11 - r * 0.21, 0.72), [0x9a9384, 0x8b8577, 0xa8a192][(r * 3 + i) % 3]]); } for (let i = 0; i < 9; i++) q.push([cy(0.055, 0.055, 0.5, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(-1.05 + i * 0.262, -0.72, 0.74), 0x7a5434]); M(g, q, 0.9); add(new THREE.CylinderGeometry(1.12, 1.12, 0.04, 8), mat(0xb4ad9d, 0.9), 0, -0.012, 0, g).rotation.y = Math.PI / 8; }
{ const g = dyn('ring'); const q = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; q.push([bx(0.24, 0.14 + 0.05 * hash(i), 0.2, 0, 0.05, 1.08).rotateY(a + 0.05 * hash(i * 3)), [0x9a9384, 0x8b8577, 0xa8a192][i % 3]]); } M(g, q, 0.9); }      // the stones left where it stood
{ const g = dyn('pad'); const o = (r, h, y, c) => { add(new THREE.CylinderGeometry(r, r, h, 8), mat(c, 0.85), 0, y, 0, g).rotation.y = Math.PI / 8; }; o(1.6, 0.05, 0.02, 0xc9c5ba); o(1.35, 0.05, 0.045, 0xe4e0d4); }

// lighthouse on its carriage at x: wheels turn with the distance travelled
function rig(x, z, s, o = {}) { const y = o.y ?? 0; show('track', o.tx ?? 0, y, z, s); show('carriage', x, y, z, s); mainB.forEach((m) => { m.visible = true; m.position.x = 0; }); crossB.forEach((m, i) => { m.visible = true; m.position.set(-0.95 + i * 0.38, 0.318, 0); }); rollers.forEach((r) => { r.visible = true; r.rotation.z = -x / s / 0.052; r.position.y = 0.105; }); show('lh', x, y + BY * s, z, s, o.ry ?? 0.35, o.rz ?? 0); }

// ================= the coast: sand and grass on the left, the Atlantic on the right
const SEA = {}, skyC = (name, o) => canvasTex(2048, 1024, (c, w, h) => { const H1 = h * 0.914, s = c.createLinearGradient(0, h * 0.2, 0, H1); o.sky.forEach((k, i) => s.addColorStop(i / (o.sky.length - 1), k)); c.fillStyle = s; c.fillRect(0, 0, w, h);
  if (o.stars) for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * hash(i)})`; c.beginPath(); c.arc(hash(i * 3) * w, hash(i * 7) * h * 0.8, 1 + 2 * hash(i * 5), 0, 7); c.fill(); }
  if (o.disc) { const [x, y, r, k] = o.disc, gl = c.createRadialGradient(x, y, r * 0.5, x, y, r * 6); gl.addColorStop(0, k); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
});
// real clouds: clusters of balls hanging in the sky, lit like everything else
function clouds(g, col, em, seed = 0) { const L = []; for (let i = 0; i < 30; i++) { const a = -2.5 + 5.0 * ((i * 0.618 + seed) % 1), R = 44 + 16 * hash(i + seed), x = Math.sin(a) * R, z = -Math.cos(a) * R, y = 5 + 26 * hash(i * 7 + seed), q = 1.0 + 1.5 * hash(i * 5 + seed); for (let k = 0; k < 9; k++) { const u = (k - 4) / 4; L.push([x + u * 3.4 * q * Math.cos(a), y + (0.9 * (1 - u * u) + 0.5 * (hash(i * 9 + k) - 0.3)) * q, z + u * 3.4 * q * Math.sin(a) + (hash(i + k * 3) - 0.5) * q, q * (0.75 + 0.75 * (1 - u * u) + 0.25 * hash(i * 3 + k)), col, 1.15, 0.85, 1]); } }
  const n = g.children.length; balls(g, L, 3, 1); const m = g.children[n]; m.castShadow = m.receiveShadow = false; m.material.emissive.set(col); m.material.emissiveIntensity = em; m.material.fog = false; const c = new THREE.Group(); g.remove(m); c.add(m); g.add(c); CLOUDS.push(c); }
const CLOUDS = [];
function coast(name, o) {
  const g = mkSet(name, { fog: [45, 120], sh: 1, ...o, fogC: o.bg, bg: new THREE.Color(o.sky[0]).multiplyScalar(o.pano ?? 0.8) }), st = skyC(name, o); st.wrapS = THREE.RepeatWrapping; st.repeat.set(3, 1);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(76, 76, 70, 64, 1, true), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, fog: false, color: new THREE.Color(o.pano ?? 0.8, o.pano ?? 0.8, o.pano ?? 0.8) })); cyl.position.y = 29; cyl.rotation.y = o.turn ?? 0.7; g.add(cyl); clouds(g, o.cl ?? 0xffffff, o.ce ?? 0.34, 0.3);
  const sandT = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = o.sandA ?? '#dcb87c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { c.fillStyle = ['rgba(150,105,55,0.35)', 'rgba(255,240,205,0.4)', 'rgba(190,145,90,0.4)'][i % 3]; c.fillRect(hash(i * 3.3) * w, hash(i * 7.7) * h, 3 + 5 * hash(i), 3); } c.strokeStyle = 'rgba(160,115,65,0.2)'; c.lineWidth = 5; for (let i = 0; i < 18; i++) { c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, i * 57 + 12 * Math.sin(x / w * 12.566 + i)); c.stroke(); } }, [34, 34]);
  const f = add(new THREE.CircleGeometry(80, 64), mat(0xffffff, 0.95, 0, { map: sandT }), 0, 0, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  // grass inland
  const gt = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = o.gA ?? '#7fa04c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = hash(i * 3.3) * w, y = hash(i * 7.7) * h; c.strokeStyle = (o.gB ?? ['#96b45c', '#6a8c40', '#a8b868'])[i % 3]; c.globalAlpha = 0.5; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * (hash(i) - 0.5), y - 13); c.stroke(); } }, [0.22, 0.22]);
  const sp = new THREE.Shape(); sp.moveTo(-78, -40); for (let i = 0; i <= 60; i++) { const y = -40 + i * 2; sp.lineTo(-6.6 + 0.9 * Math.sin(y * 0.7) + 0.6 * Math.sin(y * 1.9 + 1), y); } sp.lineTo(-78, 80); const gr = add(new THREE.ShapeGeometry(sp), mat(0xffffff, 0.95, 0, { map: gt }), 0, 0.012, 0, g); gr.rotation.x = -Math.PI / 2; gr.castShadow = false;
  const L = []; for (let i = 0; i < 46; i++) { const x = -5.2 - 7 * hash(i * 3) * (0.4 + hash(i)), z = 1.5 - 30 * hash(i * 7), r = 0.5 + 0.9 * hash(i * 5); L.push([x, -0.1 * r, z, r, 0xd8b478, 1.7, 0.32, 1]); } balls(g, L, 2, 0.95);
  const T = []; for (let i = 0; i < 150; i++) { const x = -3.6 - 7 * hash(i * 3 + 1), z = 1.0 - 26 * hash(i * 7 + 2); for (let k = 0; k < 5; k++) T.push([new THREE.ConeGeometry(0.018, 0.3 + 0.35 * hash(i + k), 4).translate(0, 0.2, 0).rotateZ((k - 2) * 0.24).rotateY(k * 1.3 + i).translate(x + 0.05 * (k - 2), 0.02, z), [0x8fa050, 0xb4a860, 0x748c44][(i + k) % 3]]); } M(g, T, 0.95);
  for (let i = 0; i < 13; i++) tree(g, -10 - 22 * hash(i * 3 + 2), -9 - 26 * hash(i * 7 + 1), 1.5 + 1.1 * hash(i), o.leaf ?? [0x4f8a48, 0x62a052, 0x3f7440]);
  { const h = new THREE.Group(); h.position.set(-8.6, 0, -15); h.rotation.y = 0.5; g.add(h); M(h, [[bx(3.4, 2.0, 2.4, 0, 1.0, 0), 0xf0e8d6], [bx(0.6, 1.2, 0.05, 0, 0.6, 1.22), 0x2c5a4a], [bx(0.5, 0.6, 0.05, -1.05, 1.15, 1.22), 0x3a5068], [bx(0.5, 0.6, 0.05, 1.05, 1.15, 1.22), 0x3a5068], [bx(0.4, 1.2, 0.4, 0.9, 3.0, 0), 0xa85a44]], 0.85); for (const s of [-1, 1]) { const r = add(new THREE.BoxGeometry(3.8, 0.12, 1.75), mat(0xb8493a, 0.8), 0, 2.5, s * 0.66, h); r.rotation.x = s * 0.7; } }
  // the sea: a group whose left edge is the waterline, so a shot can bring it closer
  const sg = new THREE.Group(); g.add(sg); const wt = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = o.wa ?? '#2f8fb0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? `rgba(255,255,255,${0.08 + 0.22 * hash(i)})` : 'rgba(10,60,100,0.22)'; c.beginPath(); const y = hash(i * 7) * h; c.roundRect(hash(i * 3) * w, y, 6 + 4 * hash(i), 40 + 130 * hash(i * 5), 4); c.fill(); } }, [9, 18]);
  const sea = add(new THREE.PlaneGeometry(74, 150), mat(0xffffff, 0.3, 0, { map: wt }), 37.6, 0.035, -30, sg); sea.rotation.x = -Math.PI / 2; sea.castShadow = false;
  const edge = (cols, seed) => { const t = canvasTex(256, 1024, (c, w, h) => { for (const [off, wd, col] of cols) { c.fillStyle = col; c.beginPath(); const e = (y) => off + 20 * Math.sin(y / h * 12.566 + seed) + 11 * Math.sin(y / h * 37.7 + seed * 2); for (let y = 0; y <= h; y += 8) c.lineTo(e(y), y); for (let y = h; y >= 0; y -= 8) c.lineTo(e(y) + wd * (0.8 + 0.4 * Math.sin(y / h * 25.13 + seed)), y); c.fill(); } }, [1, 14]); t.wrapS = THREE.ClampToEdgeWrapping; return t; };
  const F = [[edge([[60, 300, o.wc ?? '#58b8c4'], [52, 24, '#ffffff']], 0.4), 0.6, 2.0, 0.045], [edge([[60, 16, '#ffffff'], [120, 9, 'rgba(255,255,255,0.8)']], 2.2), 2.2, 2.2, 0.05], [edge([[70, 20, '#ffffff']], 4.4), 4.6, 2.4, 0.052]].map(([tx, x, w, y]) => { const m = add(new THREE.PlaneGeometry(w, 150), mat(0xffffff, 0.6, 0, { map: tx, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: o.night ? 0.06 : 0.14 }), x, y, -30, sg); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.userData.x = x; return m; });
  const wet = add(new THREE.PlaneGeometry(2.6, 150), new THREE.MeshBasicMaterial({ map: canvasTex(128, 4, (c) => { const q = c.createLinearGradient(0, 0, 128, 0); q.addColorStop(0, 'rgba(90,58,24,0)'); q.addColorStop(0.6, 'rgba(90,58,24,0.42)'); q.addColorStop(1, 'rgba(90,58,24,0.42)'); c.fillStyle = q; c.fillRect(0, 0, 128, 4); }), transparent: true, depthWrite: false }), 0.0, 0.02, -30, sg, false); wet.rotation.x = -Math.PI / 2; wet.renderOrder = -1;
  SEA[name] = { sg, wt, F }; return g; }
function seaAt(name, e, t) { const q = SEA[name]; if (!q) return; q.sg.position.x = e + 0.22 * Math.sin(t * 1.5); q.wt.offset.set(-0.035 * t, 0.01 * t); q.F[1].position.x = q.F[1].userData.x - 0.5 * ((t * 0.5) % 1) + 0.25; q.F[2].position.x = q.F[2].userData.x - 0.9 * ((t * 0.4 + 0.3) % 1) + 0.4; q.F[1].material.opacity = Math.sin(Math.PI * ((t * 0.5) % 1)); q.F[2].material.opacity = Math.sin(Math.PI * ((t * 0.4 + 0.3) % 1)); }
const dayO = { sky: ['#3f8fd4', '#7cc0ea', '#e4f0e4'], cloud: 'rgba(255,255,255,0.8)', bg: 0xcfe4e8, hemi: [0xe8f2ff, 0x9a8458, 0.52], sun: [0xffe2b4, 0.95, [5, 8, 7]], key: 0xffe8cc, kI: 0.6 };
coast('beach', dayO);
coast('night', { night: 1, cl: 0x6a74b0, ce: 0.1, sky: ['#0e1436', '#22306a', '#6a62a0'], stars: true, disc: [860, 420, 34, 'rgba(255,248,220,0.95)'], cloud: 'rgba(110,120,180,0.28)', bg: 0x4a4a80, sandA: '#9a8a90', gA: '#3f5a54', gB: ['#4d6a60', '#334c48', '#587468'], wa: '#2a4480', wc: '#4a6aa8', leaf: [0x2c4a48, 0x355650, 0x243e40], hemi: [0x98a8f0, 0x4a4458, 0.55], sun: [0xa8b8ff, 0.5, [5, 8, 7]], key: 0xd0d4ff, kI: 0.55 });
coast('dusk', { cl: 0xffc0a8, ce: 0.3, sky: ['#4a5aa8', '#e08a90', '#ffd49a'], disc: [1500, 850, 60, 'rgba(255,240,180,0.95)'], cloud: 'rgba(255,205,180,0.65)', bg: 0xf0c0a0, wa: '#5a78a8', wc: '#d8a0a0', hemi: [0xffdcd0, 0x8a6a58, 0.5], sun: [0xffb878, 0.95, [6, 6, 6]], key: 0xffd4a8, kI: 0.6 });

// ================= the cut: the ground sliced open under the tower. Front face at z = 0
{ const g = mkSet('cut', { ...dayO, fog: [45, 120], sh: 1, fogC: dayO.bg, bg: new THREE.Color(dayO.sky[0]).multiplyScalar(0.8) }), st = skyC('cut', { ...dayO }); st.wrapS = THREE.RepeatWrapping; st.repeat.set(3, 1); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(76, 76, 70, 64, 1, true), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, fog: false, color: new THREE.Color(0.8, 0.8, 0.8) })); cyl.position.y = 29; cyl.rotation.y = 1.9; g.add(cyl); clouds(g, 0xffffff, 0.34, 0.7);
  const gt = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#dcb87c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = ['rgba(150,105,55,0.35)', 'rgba(255,240,205,0.4)'][i % 2]; c.fillRect(hash(i * 3.3) * w, hash(i * 7.7) * h, 4, 3); } }, [18, 12]);
  const f = add(new THREE.PlaneGeometry(90, 60), mat(0xffffff, 0.95, 0, { map: gt }), 0, 0, -30, g); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  const face = canvasTex(2048, 1024, (c, w, h) => { const Y = [0, 40, 300, 620, 1024], K = ['#c99f5e', '#b98a4c', '#93683c', '#5f4230']; for (let k = 0; k < 4; k++) { c.fillStyle = K[k]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 32) c.lineTo(x, Y[k] + (k ? 14 * Math.sin(x * 0.006 + k * 2) + 7 * Math.sin(x * 0.021 + k) : 0)); c.lineTo(w, h); c.fill(); } for (let i = 0; i < 420; i++) { const y = 70 + hash(i * 7) * 930; c.fillStyle = ['rgba(60,40,24,0.4)', 'rgba(255,235,200,0.25)', 'rgba(140,130,120,0.75)'][i % 3]; c.beginPath(); c.ellipse(hash(i * 3) * w, y, 5 + 15 * hash(i), 4 + 9 * hash(i * 5), hash(i) * 3, 0, 7); c.fill(); } });
  const fm = add(new THREE.PlaneGeometry(26, 7), mat(0xffffff, 0.95, 0, { map: face }), 0, -3.5, 0.02, g); fm.castShadow = false;
  const L = []; for (const [x, z, r] of [[-7, -9, 1.6], [6.4, -10, 1.8], [-4.6, -14, 1.4], [9, -7, 1.3]]) L.push([x, -0.2, z, r, 0xd8b478, 1.8, 0.35, 1]); balls(g, L, 2, 0.95); }

// ================= the engineers' room
const offG = indoor('office', { h: 3.3, wall: panel('#7fa8a4', '#e6dcc8', '#ffffff'), floor: planks([176, 128, 84], '#6a4528'), hemi: [0xfff4e4, 0x9a8468, 0.55], sun: [0xffe4b8, 0.4, [3, 5, 5]], key: 0xffe8cc, kI: 0.85 });
{ const g = offG; add(rbox(2.5, 1.9, 0.06, 0.03), mat(0x8a5a34, 0.6), 0, 1.98, -3.36, g); M(g, [[bx(2.1, 0.07, 0.6, 0, 0.72, -1.3), 0xc88a4e], [bx(0.08, 0.7, 0.5, -0.95, 0.35, -1.3), 0xa87238], [bx(0.08, 0.7, 0.5, 0.95, 0.35, -1.3), 0xa87238]], 0.5); for (const [x, c] of [[-0.62, 0xe0503a], [-0.52, 0x3f7fd0], [0.7, 0xf0b23a]]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12).rotateZ(1.4), mat(c, 0.7), x, 0.8, -1.25, g);
  add(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 16), mat(0xffffff, 0.4), 0.38, 0.82, -1.2, g); for (const s of [-1, 1]) { add(rbox(0.62, 2.1, 0.4, 0.02), mat(0xa87238, 0.7), s * 2.3, 1.05, -3.15, g); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) add(rbox(0.07, 0.3 + 0.08 * hash(i + r), 0.2, 0.01), mat([0xe86a5a, 0x3f7f86, 0xf0b23a, 0xf4e6d0, 0x5a6ac0][(i + r) % 5], 0.7), s * 2.3 - 0.22 + i * 0.088, 0.35 + r * 0.5, -2.98, g); } }
const lh2 = (c, x, y, h, k = 1) => { const w = h * 0.11; c.save(); c.lineWidth = h * 0.018; c.strokeStyle = '#17110f'; c.beginPath(); c.moveTo(x - w * 0.55, y - h * 0.84); c.lineTo(x + w * 0.55, y - h * 0.84); c.lineTo(x + w, y - h * 0.1); c.lineTo(x - w, y - h * 0.1); c.closePath(); c.fillStyle = '#f6f1e6'; c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#23222a'; for (let i = 0; i < 5; i++) { const q = y - h * 0.1 - i * h * 0.2; c.beginPath(); c.moveTo(x - w * 1.2, q); c.lineTo(x + w * 1.2, q - h * 0.13); c.lineTo(x + w * 1.2, q - h * 0.22); c.lineTo(x - w * 1.2, q - h * 0.09); c.fill(); } c.restore(); c.beginPath(); c.moveTo(x - w * 0.55, y - h * 0.84); c.lineTo(x + w * 0.55, y - h * 0.84); c.lineTo(x + w, y - h * 0.1); c.lineTo(x - w, y - h * 0.1); c.closePath(); c.stroke(); rr(c, x - w * 1.35, y - h * 0.12, w * 2.7, h * 0.12, 4, '#b5503c'); c.stroke(); rr(c, x - w * 0.8, y - h * 0.87, w * 1.6, h * 0.035, 3, '#23222a'); rr(c, x - w * 0.42, y - h * 0.95, w * 0.84, h * 0.085, 3, '#ffd45a'); c.stroke(); c.beginPath(); c.moveTo(x - w * 0.6, y - h * 0.95); c.lineTo(x, y - h * 1.02); c.lineTo(x + w * 0.6, y - h * 0.95); c.fillStyle = '#23222a'; c.fill(); c.restore(); void k; };
const planG = new THREE.Group(); planG.position.set(0, 1.98, -3.32); offG.add(planG);
const planB = mkBoard(planG, 2.36, 1.76, 1200, (c, w, h, a, b) => { c.fillStyle = '#2f62a8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * 50, 0); c.lineTo(i * 50, h); c.moveTo(0, i * 50); c.lineTo(w, i * 50); c.stroke(); }
  c.lineWidth = 10; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(60, 800); c.lineTo(w - 60, 800); c.stroke();
  if (a <= 0) { fat(c, '?', w / 2, h * 0.5, 620, '#ffd21f'); return; } const x = 860 - 420 * b; lh2(c, x, 742, 640 * backOut(clamp(a * 1.6))); const z = backOut(clamp(a * 2.4 - 1.2)); if (z > 0) for (const d of [-70, 0, 70]) { c.beginPath(); c.arc(x + d, 770, 30 * z, 0, 7); c.fillStyle = '#ffd21f'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#17110f'; c.stroke(); }
  if (b > 0) { c.globalAlpha = 0.3; lh2(c, 900, 742, 640); c.globalAlpha = 1; c.strokeStyle = '#ffd21f'; c.lineWidth = 30; const e = 330 + 0; c.beginPath(); c.moveTo(780, 160); c.lineTo(780 - (780 - e) * b, 160); c.stroke(); const q = 780 - (780 - e) * b; c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(q - 70, 160); c.lineTo(q + 10, 105); c.lineTo(q + 10, 215); c.fill(); } }, true);

// ================= the bedroom with the big window
{ const g = indoor('bed', { h: 3.3, wall: panel('#8f9fd0', '#f0e4d0', '#ffffff'), floor: planks([186, 140, 96], '#6a4528'), hemi: [0xf4f0ff, 0x9a8468, 0.55], sun: [0xffe4b8, 0.6, [2, 5, 5]], key: 0xffe8cc, kI: 0.85, fog: [40, 90] }); const wall = g.children[0]; g.remove(wall);
  const sh = new THREE.Shape(); sh.moveTo(-3.6, 0); sh.lineTo(3.6, 0); sh.lineTo(3.6, 3.3); sh.lineTo(-3.6, 3.3); sh.closePath(); const ho = new THREE.Path(); ho.moveTo(-1.25, 0.95); ho.lineTo(-1.25, 2.95); ho.lineTo(1.25, 2.95); ho.lineTo(1.25, 0.95); ho.closePath(); sh.holes.push(ho); const sg = new THREE.ShapeGeometry(sh), uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.6 + 1, uv.getY(i) / 3.3); const wm = add(sg, wall.material, 0, 0, -3.4, g); wm.castShadow = false;
  M(g, [[bx(2.72, 0.12, 0.14, 0, 3.0, -3.36), 0xfffaf0], [bx(2.8, 0.12, 0.26, 0, 0.9, -3.32), 0xfffaf0], [bx(0.12, 2.1, 0.14, -1.3, 1.95, -3.36), 0xfffaf0], [bx(0.12, 2.1, 0.14, 1.3, 1.95, -3.36), 0xfffaf0], [bx(0.07, 2.0, 0.07, 0, 1.95, -3.38), 0xfffaf0]], 0.6);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.085, 0.1, 2.35, 12), mat([0xe8785a, 0xd8664a][i % 2], 0.9), s * (1.42 + i * 0.13), 1.95, -3.22, g); add(new THREE.CylinderGeometry(0.03, 0.03, 4.1, 10).rotateZ(Math.PI / 2), mat(0x7a5434, 0.6), 0, 3.12, -3.2, g);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.MeshBasicMaterial({ fog: false, color: new THREE.Color(0.85, 0.85, 0.85), map: canvasTex(1024, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3f8fd4'); q.addColorStop(0.62, '#d4ecf0'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#2f8fb0'; c.fillRect(0, 320, w, 50); c.fillStyle = '#dcb87c'; c.fillRect(0, 362, w, 160); }) })); s.position.set(0, 1.5, -22); g.add(s); puffy(g, [[-3.6, 5.2, -19, 0.62], [2.9, 6.6, -19, 0.8], [-0.4, 3.3, -20, 0.5], [6.5, 4.0, -20, 0.6]]);
  // bed corner and lamp
  add(rbox(1.5, 0.4, 2.0, 0.1), mat(0xfaf6ee, 0.9), -2.6, 0.35, -2.2, g); add(rbox(1.55, 0.2, 1.3, 0.08), mat(0x5a7ac8, 0.9), -2.6, 0.52, -1.9, g); add(rbox(0.7, 0.18, 0.4, 0.08), mat(0xffffff, 0.9), -2.6, 0.62, -2.9, g); add(rbox(0.5, 0.6, 0.45, 0.03), mat(0xa87238, 0.6), 2.3, 0.3, -2.9, g); add(new THREE.CylinderGeometry(0.1, 0.18, 0.24, 24, 1, true), mat(0xffd9a0, 0.7, 0, { side: THREE.DoubleSide, emissive: 0xffb050, emissiveIntensity: 0.8 }), 2.3, 1.0, -2.9, g); add(new THREE.CylinderGeometry(0.02, 0.04, 0.3, 10), mat(0x7a5434, 0.6), 2.3, 0.74, -2.9, g); }

function puffy(g, list) { const L = []; list.forEach(([x, y, z, q], i) => { for (let k = 0; k < 9; k++) { const u = (k - 4) / 4; L.push([x + u * 2.6 * q, y + (0.9 * (1 - u * u) + 0.5 * (hash(i * 9 + k) - 0.3)) * q, z + (hash(i + k * 3) - 0.5) * q, q * (0.7 + 0.7 * (1 - u * u) + 0.25 * hash(i * 3 + k)), 0xffffff, 1.15, 0.85, 1]); } }); const n = g.children.length; balls(g, L, 3, 1); const m = g.children[n]; m.castShadow = m.receiveShadow = false; m.material.emissive.set(0xffffff); m.material.emissiveIntensity = 0.34; m.material.fog = false; }
// ================= the garden with the little tower
{ const g = outdoor('garden', { sky: ['#4f9fdc', '#9fd4f0', '#fdf0d4'], hills: ['#8fb890', '#7aa87a'], woods: ['#4a8a4e', '#5a9a5a', '#3f7a46'], ground: ['#6f9f4c', '#86b45c', '#5f8f42', '#7aa852'], hemi: [0xe8f2ff, 0x7a8a5a, 0.55], sun: [0xffe2b0, 0.45, [-4, 5, 4]], key: 0xffe8c8, kI: 0.82 });
  const q = []; for (let i = 0; i < 26; i++) { const x = -3.9 + i * 0.31; q.push([bx(0.2, 0.9, 0.05, x, 0.45, -3.9), 0xfaf6ec], [new THREE.ConeGeometry(0.14, 0.14, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3).translate(x, 0.96, -3.9), 0xfaf6ec]); } q.push([bx(8.2, 0.08, 0.04, 0, 0.3, -3.94), 0xfaf6ec], [bx(8.2, 0.08, 0.04, 0, 0.68, -3.94), 0xfaf6ec]); M(g, q, 0.8);
  balls(g, Array.from({ length: 150 }, (_, i) => { const a = hash(i) * 7.6 - 3.8, z = -3.3 + 0.5 * hash(i * 3); return [a, 0.1 + 0.26 * hash(i * 7), z, 0.05 + 0.05 * hash(i * 5), [0xffffff, 0xffd84a, 0xff7fa0, 0x4f8f45, 0xa878d8, 0x4f8f45][i % 6]]; }), 1); add(new THREE.CylinderGeometry(0.5, 0.56, 0.1, 32), mat(0xc9c5ba, 0.9), 0.42, 0.05, -1.9, g);
  M(g, [[cy(0.0, 0.13, 0.34, 1.16, 0.72, -2.2, 16), 0xe0402e], [new THREE.SphereGeometry(0.12, 16, 12).translate(1.16, 0.48, -2.2), 0xf4c8a4], [new THREE.ConeGeometry(0.11, 0.26, 14).rotateX(Math.PI).translate(1.16, 0.36, -2.12), 0xffffff], [cy(0.12, 0.17, 0.34, 1.16, 0.18, -2.2, 16), 0x3f7fd0]], 0.7); puffy(g, [[-3.0, 5.6, -11, 0.55], [2.4, 6.7, -11, 0.7], [5.6, 4.9, -10, 0.5], [-0.2, 8.6, -11, 0.6]]); tree(g, -3.4, -5.4, 1.2); tree(g, 3.6, -5.2, 1.4); }

// ================= things that come and go
{ const g = dyn('x'); for (const r of [-1, 1]) { add(rbox(1, 0.2, 0.09, 0.04), mat(0xe0142a, 0.45, 0, { emissive: 0xe0142a, emissiveIntensity: 0.25 }), 0, 0, 0, g).rotation.z = r * Math.PI / 4; add(rbox(1.07, 0.27, 0.05, 0.02), mat(0xffffff, 0.6), 0, 0, -0.045, g).rotation.z = r * Math.PI / 4; } }
{ const g = dyn('tools'); M(g, [[bx(0.62, 0.34, 0.34, 0, 0.17, 0.2), 0xe0402e], [bx(0.64, 0.06, 0.36, 0, 0.35, 0.2), 0xb82c1e], [bx(0.3, 0.04, 0.05, 0, 0.45, 0.2), 0x2a2d38], [bx(0.1, 0.09, 0.02, 0, 0.27, 0.38), 0xffce3a], [bx(0.05, 1.5, 0.06, -0.62, 0.75, -0.1), 0xffc62e], [bx(0.05, 1.5, 0.06, -0.3, 0.75, -0.1), 0xffc62e], ...[0.3, 0.6, 0.9, 1.2].map((y) => [bx(0.32, 0.05, 0.05, -0.46, y, -0.1), 0xffc62e]), [bx(0.5, 0.62, 0.42, 0.52, 0.31, -0.15), 0x3f7fd0], [cy(0.12, 0.12, 0.04, 0, 0, 0).rotateX(Math.PI / 2).translate(0.42, 0.4, 0.07), 0xf4f0e4], [cy(0.05, 0.05, 0.04, 0, 0, 0).rotateX(Math.PI / 2).translate(0.64, 0.4, 0.07), 0xe0402e], [bx(0.36, 0.1, 0.04, 0.52, 0.16, 0.07), 0x2a2d38]], 0.5); }
num3d('allofit', [['THE WHOLE', 150, '#ffffff'], ['BUILDING', 220, '#ffd21f']], 2.6);
num3d('n60', [['60 FEET', 250, '#ff4a5a']], 1.7);
num3d('tons', [['4,830', 330, '#ffd21f'], ['TONS', 190, '#ffffff']], 1.9);
num3d('eleT', [['≈ 800', 250, '#ffd21f'], ['ELEPHANTS', 170, '#ffffff']], 1.5);
num3d('d23', [['23', 520, '#ffd21f'], ['DAYS', 240, '#ffffff']], 1.5);
num3d('one', [['1 GIANT', 180, '#ffffff'], ['PUSH', 260, '#ff4a5a']], 1.5);
num3d('moveit', [['MOVE IT', 240, '#ffd21f']], 1.9);
const tagN = (name, s, col = '#ffd21f', dn = true) => { const k = tagB(name, 1, 0.34, 800, (c, w, h) => { c.font = '900 150px Montserrat'; const f = Math.min(1, 660 / c.measureText(s).width), tw = c.measureText(s).width * f; rr(c, w / 2 - tw / 2 - 50, 10, tw + 100, 190, 46, '#17110f'); if (dn) { c.beginPath(); c.moveTo(w / 2 - 34, 196); c.lineTo(w / 2 + 34, 196); c.lineTo(w / 2, 262); c.fill(); } txt(c, s, w / 2, 110, 150 * f, col); }); k(1); };
tagN('tJack', 'JACKS'); tagN('tBeam', 'STEEL BEAMS'); tagN('tRoll', 'ROLLERS'); tagN('tTrack', 'TRACKS'); tagN('tFound', 'OLD FOUNDATION', '#ffffff'); tagN('tSens', '60 SENSORS'); tagN('tPush', 'PUSH JACK'); tagN('tOld', 'OLD SPOT', '#ffffff'); tagN('tNew', 'NEW HOME'); tagN('tName', 'CAPE HATTERAS', '#ffd21f', false);
const feetB = tagB('feet', 2.4, 0.62, 1100, (c, w, h, n, col) => fat(c, n, w / 2, h / 2, 220, col ?? '#ffd21f', 960));
const yearB = tagB('year', 2.0, 0.66, 1000, (c, w, h, n) => fat(c, String(n), w / 2, h / 2, 260, '#ffffff', 900));
const dayB = tagB('day', 1.9, 0.6, 1000, (c, w, h, n) => fat(c, 'DAY ' + n, w / 2, h / 2, 230, '#ffd21f', 900));
const hB = tagB('height', 1.9, 0.6, 1000, (c, w, h, n) => fat(c, n + ' FT', w / 2, h / 2, 240, '#ffd21f', 900));
// a measuring arrow between two points (unit parts stretched to length)
const rul = {}; { const g = dyn('ruler'), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.62, 0.05), fog: false }), k = new THREE.MeshBasicMaterial({ color: 0x17110f, fog: false }); rul.m = m; rul.b = add(new THREE.BoxGeometry(1, 0.07, 0.07), m, 0, 0, 0, g, false); rul.k = add(new THREE.BoxGeometry(1, 0.11, 0.04), k, 0, 0, -0.03, g, false); rul.e = [-1, 1].map((s) => { const a = add(new THREE.ConeGeometry(0.15, 0.32, 4, 1).rotateZ(-s * Math.PI / 2), m, 0, 0, 0, g, false); const b = add(new THREE.ConeGeometry(0.2, 0.42, 4, 1).rotateZ(-s * Math.PI / 2).scale(1, 1, 0.5), k, 0, 0, 0, g, false); return [a, b, s]; }); }
function ruler(x0, x1, y, z, th = 1, vert = false) { const l = Math.max(0.05, Math.abs(x1 - x0)), g = show('ruler', vert ? y : (x0 + x1) / 2, vert ? (x0 + x1) / 2 : y, z, 1, 0, vert ? Math.PI / 2 : 0); g.scale.set(1, 1, 1); const q = Math.max(0.02, l - 0.5 * th); rul.b.scale.set(q, th, th); rul.k.scale.set(q, th, th); rul.e.forEach(([a, b, s]) => { const f = Math.min(1, l / (0.7 * th)); a.position.x = b.position.x = s * (l / 2 - 0.16 * th * f); b.position.z = -0.05 * th; a.scale.setScalar(th * f); b.scale.setScalar(th * f); }); }
// elephants
{ const g = dyn('eles'), q = [], one = (x, y, d) => { const T = (ge, c) => q.push([ge.scale(d, 1, 1).translate(x, y, 0), c]), G = 0xb4bccf, D = 0x98a1b8; T(new THREE.SphereGeometry(0.3, 20, 14).scale(1.25, 0.95, 0.85).translate(0, 0.46, 0), G); T(new THREE.SphereGeometry(0.2, 18, 12).translate(0.42, 0.62, 0), G); for (const s of [-1, 1]) { T(new THREE.SphereGeometry(0.17, 16, 10).scale(0.75, 1, 0.22).translate(0.3, 0.62, s * 0.2), D); T(cy(0.085, 0.09, 0.34, 0.2, 0.17, s * 0.13, 12), G); T(cy(0.085, 0.09, 0.34, -0.2, 0.17, s * 0.13, 12), G); T(new THREE.SphereGeometry(0.024, 8, 6).translate(0.56, 0.68, s * 0.12), 0x17110f); T(new THREE.ConeGeometry(0.022, 0.16, 8).rotateZ(-2.2).translate(0.62, 0.5, s * 0.09), 0xfff6e2); } T(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.56, 0.6, 0), V(0.7, 0.46, 0), V(0.7, 0.28, 0), V(0.82, 0.22, 0)]), 16, 0.055, 10), G); };
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) one(-0.98 + i * 0.98 + r * 0.49, r * 0.74, (i + r) % 2 ? 1 : -1); q.forEach(([ge]) => { if (!ge.index) return; }); M(g, q, 0.85); g.children.forEach((m) => { m.material.side = THREE.DoubleSide; }); }
{ const g = dyn('plank'); add(rbox(5.2, 0.12, 0.9, 0.04), mat(0xd89a5a, 0.6), 0, 0, 0, g); } { const g = dyn('pivot'); add(new THREE.CylinderGeometry(0.02, 0.5, 0.62, 3), mat(0xe0503a, 0.5), 0, 0.31, 0, g); }
// maps: North Carolina with a pin
const NC = [[-84.32, 35], [-83.1, 35], [-82.3, 35.2], [-81.05, 35.05], [-81.04, 35.15], [-80.9, 35.1], [-80.78, 34.82], [-79.67, 34.8], [-78.55, 33.86], [-77.95, 33.87], [-77.9, 34.2], [-77.3, 34.55], [-76.55, 34.64], [-76.3, 34.95], [-75.53, 35.23], [-75.47, 35.6], [-75.87, 36.55], [-81.68, 36.59], [-81.7, 36.3], [-82.05, 36.12], [-82.6, 36.03], [-83.1, 35.76], [-83.9, 35.55], [-84.32, 35]];
const nx = (l) => 60 + (l + 84.32) * 116, ny = (a) => 150 + (36.6 - a) * 142;
const mapB = (() => { const g = dyn('map'); add(rbox(2.76, 1.9, 0.07, 0.04), mat(0x8a5a34, 0.6), 0, 0, -0.045, g); return mkBoard(g, 2.6, 1.74, 1200, (c, w, h, a, b) => { c.fillStyle = '#58aecb'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 6; for (let i = 0; i < 9; i++) { const x = 760 + 420 * hash(i), y = 480 + 300 * hash(i * 3); c.beginPath(); c.arc(x, y, 20, 3.5, 5.9); c.arc(x + 37, y, 20, 3.5, 5.9); c.stroke(); } c.fillStyle = '#e6dcba'; c.beginPath(); c.moveTo(0, 0); c.lineTo(1040, 0); c.lineTo(nx(-75.9), ny(36.55)); NC.slice(8, 17).reverse().forEach(([l, q]) => c.lineTo(nx(l), ny(q))); c.lineTo(640, 640); c.lineTo(560, 803); c.lineTo(0, 803); c.fill();
    c.beginPath(); NC.forEach(([l, q], i) => (i ? c.lineTo(nx(l), ny(q)) : c.moveTo(nx(l), ny(q)))); c.closePath(); c.fillStyle = '#ef8a3a'; c.fill(); c.lineWidth = 12; c.strokeStyle = '#17110f'; c.lineJoin = 'round'; c.stroke(); const z = backOut(clamp(a)); if (z > 0) { c.save(); c.translate(530, 285); c.scale(z, z); fat(c, 'NORTH', 0, -50, 120, '#fff'); fat(c, 'CAROLINA', 0, 70, 120, '#fff'); c.restore(); }
    if (b > 0) { const x = nx(-75.53), y = ny(35.23), u = (1 - easeOut(clamp(b))) * 260; c.beginPath(); c.arc(x, y, 34 + 40 * Math.max(0, b - 1), 0, 7); c.lineWidth = 9; c.strokeStyle = `rgba(224,20,42,${Math.max(0, 1 - (b - 1))})`; c.stroke(); c.save(); c.translate(x, y - u); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-20, -50, -58, -70, -58, -112); c.arc(0, -112, 58, Math.PI, 0); c.bezierCurveTo(58, -70, 20, -50, 0, 0); c.fillStyle = '#e0142a'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#17110f'; c.stroke(); c.beginPath(); c.arc(0, -112, 24, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); } }); })();
// calendar for the year of preparation; the arrival date
const MON = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
const bd = (name, w, h, px, draw, frame, glowing, back = 0x23242c) => { const g = dyn(name); add(rbox(w + frame, h + frame, 0.05, Math.min(0.06, frame)), mat(back, 0.5), 0, 0, -0.03, g); return mkBoard(g, w, h, px, draw, glowing); };
const calB = bd('cal', 1.3, 1.36, 900, (c, w, h, n) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); rr(c, 0, 0, w, 210, 0, '#e8503e'); txt(c, 'PREPARATION', w / 2, 112, 104, '#fff'); fat(c, MON[(n + 4) % 12], w / 2, 440, 330, '#2f4378', 800, '#fffaf0'); for (let i = 0; i < 28; i++) { rr(c, 60 + (i % 7) * 114, 640 + Math.floor(i / 7) * 70, 92, 52, 12, hash(i + n * 9) > 0.25 ? '#9fc6a4' : '#e4dccb'); } }, 0.06, false, 0x8a5a34);
const julB = bd('jul', 1.24, 1.3, 900, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); rr(c, 0, 0, w, 220, 0, '#e8503e'); txt(c, 'JULY', w / 2, 118, 170, '#fff'); txt(c, '9', w / 2, 510, 480, '#2f4378'); txt(c, '1999', w / 2, 830, 190, '#e8503e'); }, 0.06, false, 0x8a5a34); julB.set(1);
// the sensor screen
const monB = bd('mon', 1.6, 1.5, 1000, (c, w, h, k) => { const t = k; c.fillStyle = '#10222c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,220,190,0.16)'; c.lineWidth = 2; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(i * 52, 0); c.lineTo(i * 52, h); c.moveTo(0, i * 52); c.lineTo(w, i * 52); c.stroke(); } lh2(c, 230, 860, 760); for (let i = 0; i < 14; i++) { const y = 800 - i * 50, x = 230 + (i % 2 ? 1 : -1) * (76 - i * 3), on = (t * 2.2 + i * 0.37) % 1 < 0.6; c.beginPath(); c.arc(x, y, on ? 17 : 11, 0, 7); c.fillStyle = on ? '#5affa0' : '#1f8a5a'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#10222c'; c.stroke(); }
  [['MOVEMENT', '#ffd21f', 0], ['TILT', '#5ac8ff', 1], ['VIBRATION', '#ff8fa0', 2]].forEach(([s, col, r]) => { const y = 130 + r * 260; txt(c, s, 440, y, 62, '#fff', 900, 'left'); txt(c, 'OK', 950, y, 66, '#5affa0', 900, 'right'); c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); for (let x = 440; x <= 950; x += 7) { const q = x * 0.03 + t * 9 + r * 2; c.lineTo(x, y + 110 + (r ? 14 : 34) * Math.sin(q) * (0.5 + 0.5 * Math.sin(q * 0.31)) + 7 * Math.sin(q * 3.1)); } c.stroke(); }); }, 0.1, true);
const dots = []; { const g = dyn('dots'); const m1 = glow(0.4, 2.4, 1.0); for (let i = 0; i < 26; i++) { const y = 0.5 + i * 0.3, a = -1.1 + 2.2 * hash(i * 3), r = y < 1 ? 0.98 : 0.77 - (y - 0.98) / 7.25 * 0.33; dots.push(add(new THREE.SphereGeometry(0.055, 12, 10), m1, Math.sin(a) * r, y, Math.cos(a) * r, g, false)); } }
function sensors(t, x, y, z, s, a) { show('dots', x, y, z, s); dots.forEach((m, i) => { m.visible = t > a + i * 0.035; const on = (t * 2.2 + i * 0.37) % 1 < 0.6; m.scale.setScalar(on ? 1.15 : 0.7); }); }
// the wrecking ball
{ const g = dyn('ball'); add(new THREE.SphereGeometry(0.42, 28, 20), mat(0x3a3d4a, 0.35, 0.3), 0, -3.2, 0, g); add(new THREE.CylinderGeometry(0.028, 0.028, 2.9, 8), mat(0x17110f, 0.6), 0, -1.4, 0, g); add(new THREE.TorusGeometry(0.1, 0.03, 8, 18), mat(0x17110f, 0.5), 0, -2.76, 0, g); }
const sawM = glow(3.2, 0.9, 0.25); { const g = dyn('sawl'); add(new THREE.BoxGeometry(1, 0.035, 0.03), sawM, 0, 0, 0, g, false); }
{ const g = dyn('arrU'); const q = new THREE.Shape(); [[-0.11, 0], [0.11, 0], [0.11, 0.34], [0.26, 0.34], [0, 0.68], [-0.26, 0.34], [-0.11, 0.34]].forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); const e = (d, b) => new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: 0.02, bevelSegments: 2 }); add(e(0.05, 0.015), mat(0xffd21f, 0.5, 0, { emissive: 0xffa800, emissiveIntensity: 0.3 }), 0, 0, 0, g); add(e(0.02, 0.05), mat(0x17110f, 0.7), 0, 0, -0.03, g); }
const arrU2 = DYN.arrU.clone(); scene.add(arrU2); DYN.arrU2 = arrU2;
const puffAt = (t, list, r = 1) => puffs.forEach((m, i) => { const [x, y, z] = list[i % list.length], q = (t * 1.1 + i * 0.29) % 1; m.visible = true; m.position.set(x + 0.5 * r * (hash(i * 3) - 0.5) + 0.25 * r * (hash(i) - 0.5) * q, y + 0.35 * q * r, z); m.scale.setScalar(Math.max(0.01, r * (0.3 + 1.2 * q) * Math.sin(Math.PI * q))); });
const marks = Array.from({ length: 4 }, () => { const m = add(new THREE.BoxGeometry(0.03, 0.6, 0.03), glow(0.9, 0.55, 0.05), 0, 0, 0, scene, false); m.visible = false; return m; });
const sparkL = Array.from({ length: 20 }, () => { const m = add(new THREE.SphereGeometry(0.018, 6, 5), sawM, 0, 0, 0, scene, false); m.visible = false; return m; });
const sparks = (t, x, y, z) => sparkL.forEach((m, i) => { const q = (t * 2.6 + i * 0.37) % 1, a = hash(i * 3) * 3.14; m.visible = true; m.position.set(x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.7 - 0.7 * q * q, z + 0.2 * q); m.scale.setScalar(1.3 * (1 - q) + 0.1); });
const splashes = Array.from({ length: 44 }, (_, i) => { const m = add(new THREE.SphereGeometry(0.05 + 0.04 * hash(i), 10, 8), mat(0xd8f2ff, 0.2, 0, { emissive: 0x9ad4f0, emissiveIntensity: 0.4 }), 0, 0, 0, scene, false); m.visible = false; return m; });
// confetti / sparkles / hairspray / question marks
const CONF = [0xff7fb0, 0xffd21f, 0x5ad0c8, 0xffffff, 0xa878d8];
const confetti = Array.from({ length: 90 }, (_, i) => { const m = add(new THREE.PlaneGeometry(0.035, 0.05), mat(CONF[i % 5], 0.6, 0, { side: THREE.DoubleSide, emissive: CONF[i % 5], emissiveIntensity: 0.25 }), 0, 0, 0, scene, false); m.visible = false; return m; });
const starTex = canvasTex(128, 128, (c) => { c.translate(64, 64); c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 13 : 60; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
const stars = Array.from({ length: 14 }, () => { const m = add(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({ map: starTex, alphaTest: 0.4, color: new THREE.Color(1.5, 1.3, 0.8) }), 0, 0, 0, scene, false); m.visible = false; return m; });
const steamTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const puffs = Array.from({ length: 12 }, () => { const m = add(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, depthWrite: false }), 0, 0, 0, scene, false); m.visible = false; return m; });

// ---------- characters: one canvas-textured billboard each ----------
const people = {};
const haloTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, 'rgba(255,206,96,0.8)'); g.addColorStop(0.35, 'rgba(255,196,84,0.3)'); g.addColorStop(0.55, 'rgba(255,186,76,0.1)'); g.addColorStop(0.78, 'rgba(255,180,70,0.025)'); g.addColorStop(1, 'rgba(255,170,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
const wattL = new THREE.PointLight(0xffd27a, 0, 5, 1.5); scene.add(wattL);      // Dr. Watt's head lights the room
const contactTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
for (const id of Object.keys(CAST)) {
  const S = CAST[id], k = S.k ?? 1, cv = Object.assign(document.createElement('canvas'), { width: CW * (S.res ?? 1), height: CH * (S.res ?? 1) }), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const h = 1.55 * k;
  const m = S.ghost ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8, color: new THREE.Color(0.85, 0.95, 1.15), depthWrite: false, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16, side: THREE.DoubleSide });
  if (S.duo) { m.color.setRGB(0.62, 0.47, 0.5); m.emissiveIntensity = 0.12; }      // the set lights wash the skin tones out otherwise
  if (S.host) { m.color.setRGB(0.68, 0.58, 0.55); m.emissiveIntensity = 0.12; }      // the set lights wash his pale head out otherwise
  const g = new THREE.Group(); g.visible = false; scene.add(g); const plane = add(new THREE.PlaneGeometry(h / 2, h), m, 0, h / 2 - 0.045 * k, 0, g); plane.receiveShadow = false; plane.castShadow = !S.ghost;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * k, 0.32 * k), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; g.add(shadow);
  people[id] = { cv, ctx: cv.getContext('2d'), tex, g, plane, shadow, ghost: !!S.ghost };
  if (S.host) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * k, 1.5 * k), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(0, h * 0.21, -0.03); q.visible = false; plane.add(q); people[id].halo = q; }
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 0.6); scene.add(hemi);
const key = new THREE.SpotLight(0xffe2b4, 30, 18, 0.95, 0.7, 1.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.camera.near = 0.3; scene.add(key, key.target);
const sun = new THREE.DirectionalLight(0xffc880, 0.5); scene.add(sun, sun.target);
const disL = [0xff5aa8, 0x5ac8ff].map((c) => { const l = new THREE.PointLight(c, 0, 6, 1.4); scene.add(l); return l; });
// ---------- shots: the real timeline, cut to the voice (audio/words.json) ----------
// Each shot starts at `at` (seconds) and runs until the next one. Any cast value (x, z, pose, y) may be a function (tl, t) => value.
const RAW = (await (await fetch('./audio/words.json')).json())['audio/voice.wav'];
const WORDS = RAW.map((w) => [w[0], w[1], w[2], 'n']);
const pop = (t, at, d = 0.22) => backOut(seg(t, at, at + d));
const HA = 1.18, Z0 = -1.95;      // head height, and the line most people stand on
const P = (id, x, ps, z = Z0, y = 0) => [id, x, z, ps, y];
const on = (x, z, head, da, db, dx = 0.12, fov = 34, dy = 0.04) => ({ a: V(x - dx * 1.6, head + dy, z + da), b: V(x + dx * 0.7, head + dy * 0.4, z + db), look: V(x, head - 0.09, z), fov, focus: V(x, head, z), ap: 0.01, on: true });
const mv = (a, b, look, fov, focus, ap = 0.006, lookB) => ({ a: V(...a), b: V(...b), look: V(...look), lookB: lookB && V(...lookB), fov, focus: V(...(focus || look)), ap });
const S = (at, set, tr, cam, cast, o = {}) => ({ at, set, tr: tr && tr.split(' ').map((v) => (/^-?\d/.test(v) ? +v : v)), cam, cast, ...o });
const flip = (t, a, step, n) => Math.min(n - 1, Math.max(0, Math.floor((t - a) / step)));
const HD = 1.36, ZL = -1.95;      // the duo's head centre; the line people stand on
const C = (x, y, z, d0, d1, dx = 0.12, fov = 45, up = 0.24) => ({ a: V(x - dx * 1.6, y + up, z + d0), b: V(x + dx * 0.7, y + up * 0.7, z + d1), look: V(x, y, z), fov, focus: V(x, y + 0.08, z), ap: 0.006 });      // look at a point, drift from d0 to d1 away
const D = (x, y) => typeof x === 'function' ? x : () => x; void D;
const TOTAL = 77.5;
const K = (t, a, b) => easeInOut(seg(t, a, b)), num = (a, b, k) => lerp(a, b, k);
const bobT = (t, a = 0.004) => a * Math.sin(t * 9);      // the tower trembles while it rolls
// the sliced-ground view: brick base standing `k` (lighthouse units) above the old foundation
const cutZ = (s) => -0.2 - 1.1 * s;
const cutLH = (s, k, ry = 0, x = 0) => show('lh', x, k * s, cutZ(s), s, ry);
const cutF = (s) => show('found', 0, 0, 0.09 - 0.97 * s, s);
const talkAt = (a, b) => (t) => t > a && t < b;
const crewPush = (t, x, z = -2.1) => [['w1', x, z, { expr: 'squint', arms: 'pushL', gaze: -1, walk: true, sweat: true }, 0], ['w3', x + 0.62, z - 0.25, { expr: 'angry', arms: 'pushL', gaze: -1, walk: true }, 0]];

const SHOTS = [
  // ================= HOOK
  // "Imagine waking up and discovering"
  S(0, 'bed', null, C(0, 1.62, -2.4, 3.0, 2.72, 0.12, 47, 0.1), [P('wattPj', 0.0, (tl, t) => ({ expr: t < 0.95 ? 'yawn' : t < 1.2 ? 'awkward' : 'full0', arms: t < 0.95 ? 'up' : 'down', gaze: t < 0.95 ? 0 : 1, tilt: t < 0.95 ? -0.05 : 0 }), -2.4)], { hy: 0.5, fx: (t) => { show('lh', 1.5 - t * 0.62, -3.6, -6.3, 1.25, 0.3 - t * 0.03, bobT(t)); show('dots', 0, -50, 0, 1); } }),
  // "that someone is moving"
  S(1.5, 'bed', 'push', mv([0.1, 1.75, 0.05], [0.0, 1.8, -0.5], [0, 1.74, -2.7], 45, [0, 1.5, -2.7]), [P('wattPj', 0, (tl, t) => ({ expr: 'shock', arms: 'cheeks', gaze: 0 }), -2.65)], { hy: 0.5, fx: (t) => { show('lh', 1.5 - t * 0.62, -3.6, -6.3, 1.25, 0.3 - t * 0.03, bobT(t)); } }),
  // "your entire lighthouse."
  S(2.44, 'beach', 'pull', mv([0.5, 1.5, 4.6], [0.2, 1.75, 5.6], [0.1, 4.2, -7], 52, [0, 1.3, -2], 0.004), [...[0, 1].map((i) => [['w1', 'w3'][i], (tl, t) => 2.35 + i * 0.5 - (t - 2.4) * 0.5, -4.6 - i * 0.3, (tl, t) => ({ expr: i ? 'angry' : 'squint', arms: 'pushL', gaze: -1, walk: true }), 0]), P('wattPj', (tl, t) => -0.95 + 0.25 * (t - 2.44), (tl, t) => ({ expr: 'scream', arms: 'up', gaze: 1, walk: true }), -0.9)], { sea: 5.2, sh: 13, shAt: [0, 2, -7], hy: 0.635, fx: (t) => { rig(0.5 - (t - 2.4) * 0.5, -7, 0.95, { rz: bobT(t), tx: 0 }); puffAt(t, [[1.6, 0.05, -5.5], [-0.8, 0.05, -5.5], [0.6, 0.05, -5.4]], 1.2); } }),
  // "Not the light."
  S(3.86, 'beach', 'whip -1', C(0.1, 1.36, ZL, 3.5, 3.2, 0.08, 44, 0.12), [P('watt', -0.28, (tl, t) => ({ expr: t < 4.24 ? 'grin' : 'judge', arms: 'show', prop: 'bulb', gaze: 1 }), ZL)], { sea: 3, hy: 0.5, fx: (t) => { rig(-3.6, -14, 1.0); show('x', 0.42, 1.2, -1.75, 0.5 * pop(t, 4.22)); } }),
  // "Not the equipment."
  S(4.66, 'beach', 'whip 1', C(0.16, 0.95, ZL, 4.6, 4.3, 0.08, 44, 0.3), [P('w1', -0.5, (tl, t) => ({ expr: t < 5.06 ? 'grin' : 'sad', arms: 'point', gaze: 1 }), ZL)], { sea: 4.5, hy: 0.5, fx: (t) => { show('tools', 0.62, 0, -2.1, 1.15); show('x', 0.6, 0.72, -1.4, 0.72 * pop(t, 5.02)); rig(-3.6, -14, 1.0); } }),
  // "The actual building."
  S(5.52, 'beach', 'zoom', mv([0.6, 0.9, 3.9], [0.3, 1.0, 4.7], [0.1, 3.55, -6], 58, [0, 1.3, -2], 0.004), [P('watt', -0.95, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: 1 }), -1.2), P('w2', 1.05, { expr: 'shock', arms: 'cheeks', gaze: -1 }, -1.9)], { stampT: 6.16, sea: 5, sh: 13, shAt: [0, 2, -6], hy: 0.62, fx: (t) => { rig(0.1 - (t - 5.5) * 0.35, -6.4, 0.8, { rz: bobT(t) }); show('allofit', 0.0, 3.3, -3.2, 0.8 * pop(t, 6.12), 0.06 * Math.sin(t * 2)); puffAt(t, [[1.2, 0.05, -5.2], [-0.9, 0.05, -5.2]], 1.0); } }),
  // "That's exactly what happened in North Carolina."
  S(6.94, 'office', 'pull', C(0.1, 1.72, -2.6, 5.4, 5.0, 0.14, 45, 0.05), [P('watt', -0.52, (tl, t) => ({ expr: t < 8.2 ? 'smug' : 'grin', arms: 'pointer', prop: 'pointer', gaze: 1, talk: true }), -1.7)], { hy: 0.6, fx: (t) => { show('map', 0.2, 2.1, -3.2, 0.94); mapB.set(seg(t, 8.2, 8.5), 0); } }),
  S(8.36, 'office', 'push', mv([0.5, 2.05, -0.2], [0.75, 1.98, -0.8], [0.8, 1.95, -3.2], 45, [0.9, 1.95, -3.2], 0.003), [], { fx: (t) => { show('map', 0.2, 2.1, -3.2, 0.94); mapB.set(1, seg(t, 8.45, 8.75) + 0.6 * ((t * 1.4) % 1) * (t > 8.8 ? 1 : 0)); } }),
  // ================= BUILD
  // "For more than a century,"
  S(9.16, 'beach', 'push', mv([0.2, 1.6, 3.6], [0.0, 1.75, 4.1], [0.0, 3.3, -6], 52, [0, 1.3, -2], 0.004), [P('keeper', 0.98, (tl, t) => ({ expr: 'grin', arms: 'wave', gaze: -1 }), -1.9)], { sea: 6, sh: 12, shAt: [0, 2, -7], mood: 'flash', hy: 0.63, fx: (t) => { show('lh', -0.5, 0, -7, 0.84, 0.35); show('year', 0, 2.86, -2.6, 0.95); yearB(Math.round(num(1870, 1999, seg(t, 9.25, 10.3)))); } }),
  // "the Cape Hatteras lighthouse"  - up the tower
  S(10.36, 'beach', 'push', mv([0.9, 2.2, -1.2], [0.6, 7.6, -0.9], [-0.5, 3.6, -7], 48, [-0.5, 5, -7], 0.002, [-0.5, 7.6, -7]), [], { sea: 6, sh: 12, shAt: [0, 2, -7], fx: (t) => { show('lh', -0.5, 0, -7, 0.94, 0.35 + (t - 10.3) * 0.1); show('tName', -0.2, lerp(4.2, 7.05, K(t, 10.36, 11.4)), -4.6, 1.2 * pop(t, 10.62)); } }),
  // "had stood in the same location."
  S(11.4, 'beach', 'pull', mv([0.3, 1.5, 1.9], [0.0, 1.6, 2.4], [0, 2.3, -5], 50, [0, 1.3, -2]), [P('watt', 0.62, (tl, t) => ({ expr: t > 12.3 ? 'smug' : 'grin', arms: 'presentL', gaze: -1, talk: t < 12.6 }), -1.9)], { sea: 6.4, sh: 9, shAt: [0, 2, -6], hy: 0.6, fx: (t) => { show('lh', -0.75, 0, -6, 0.86, 0.35); const y = 0.72 + 0.1 * Math.abs(Math.sin(t * 5)); show('tOld', -0.7, 1.35 + y * 0.3, -4.7, 0); } }),
  // "But the ocean"
  S(12.9, 'beach', 'whip 1', mv([-0.3, 1.5, 1.6], [0.1, 1.45, 1.3], [0.35, 1.25, -2.4], 46, [0, 1.3, -2]), [P('watt', 0.0, (tl, t) => ({ expr: 'full0', arms: 'down', gaze: 1 }), -1.95)], { sea: (tl, t) => 1.35 - 0.35 * K(t, 13.3, 14), hy: 0.55, fx: (t) => { splash(t, 13.3, 1.3, 0.1, -2.6); show('lh', -4.4, 0, -12, 0.94, 0.35); } }),
  // "was getting dangerously close."
  S(13.8, 'beach', 'push', C(0.0, 1.22, ZL, 3.3, 2.85, -0.1, 45, 0.3), [P('watt', (tl, t) => 0.25 - 0.35 * K(t, 13.9, 14.7), (tl, t) => ({ expr: 'shock', arms: 'cheeks', gaze: 1, walk: true, sweat: true }), ZL)], { sea: (tl, t) => 1.0 - 0.9 * K(t, 13.8, 14.8), fx: (t) => { splash(t, 13.85, 0.9, 0.1, -1.8); puffs.forEach(() => 0); show('lh', -3.2, 0, -10, 0.94, 0.35); } }),
  // "When it was built in 1870,"
  S(15.06, 'beach', 'whip -1', mv([-0.4, 1.45, 2.6], [-0.1, 1.55, 2.2], [0, 1.95, -3], 48, [0, 1.3, -2]), [P('keeper', -0.52, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: 1 }), -1.9), P('watt', 0.55, { expr: 'grin', arms: 'presentL', gaze: -1, talk: true }, -1.85)], { sea: 14, mood: 'flash', sh: 9, shAt: [0, 2, -6], confetti: [15.9, 0, 1.9, -2.2], hy: 0.6, hi: 1, fx: (t) => { show('lh', 0.0, 0, -8, 0.7, 0.35); show('year', 0, 2.62, -2.4, 0.95 * pop(t, 15.72), 0, -0.04); yearB(1870); } }),
  // "the lighthouse stood about 1,500 feet"
  S(16.76, 'beach', 'pull', mv([0.9, 7.5, 16.5], [1.3, 8.4, 18.0], [0.75, 2.6, -4], 40, [0, 1, -4], 0.002), [], { sea: 4.9, sh: 14, shAt: [0, 0, -4], fx: (t) => { show('lh', -2.7, 0, -5, 0.86, 0.35); const k = K(t, 16.9, 18.6); ruler(-1.7, lerp(-1.4, 4.6, k), 0.5, -3.4, 2.2); show('feet', 1.5, 2.35, -3.2, 2.0); feetB(comma(num(0, 1500, k) / 10 | 0 ? Math.round(num(0, 150, k)) * 10 : 0) + ' FT'); } }),
  // "from the shoreline."
  S(18.76, 'beach', 'push', C(0.05, 1.25, ZL, 3.1, 2.8, 0.1, 45, 0.2), [P('watt', -0.1, (tl, t) => ({ expr: 'smug', shades: true, arms: 'mug', prop: 'mug', gaze: 1 }), ZL)], { sea: 3.2, fx: (t) => { show('lh', -3.6, 0, -13, 0.9, 0.35); } }),
  // "Over the years, erosion"
  S(19.86, 'beach', 'pull', mv([1.3, 8.2, 18.0], [1.0, 7.8, 16.8], [0.55, 2.6, -4], 40, [0, 1, -4], 0.002), [], { sea: (tl, t) => lerp(4.9, 1.0, K(t, 20.0, 21.9)), sh: 14, shAt: [0, 0, -4], fx: (t) => { show('lh', -2.7, 0, -5, 0.86, 0.35); const k = K(t, 20.0, 21.9), e = lerp(4.6, 0.75, k); ruler(-1.7, e, 0.5, -3.4, 2.2); show('feet', 1.4, 2.35, -3.2, 2.0); feetB(comma(Math.round(num(1500, 300, k) / 10) * 10) + ' FT', k > 0.6 ? '#ff4a5a' : '#ffd21f'); show('year', -0.1, 5.4, -3.2, 1.9 * pop(t, 19.95)); yearB(Math.round(num(1870, 1970, k))); splash(t, 21.0, lerp(4.9, 1.0, K(21, 20, 21.9)), 0.1, -2); } }),
  // "brought the Atlantic Ocean frighteningly close"
  S(21.98, 'beach', 'push', mv([-0.5, 1.4, 2.6], [-0.25, 1.35, 2.1], [0.1, 1.7, -3.2], 48, [0, 1.3, -2.4]), [P('wattRain', -0.5, (tl, t) => ({ expr: t < 22.6 ? 'awkward' : 'scream', arms: t < 22.6 ? 'down' : 'up', gaze: 1, sweat: true }), -1.95)], { sea: (tl, t) => lerp(1.3, 0.5, K(t, 22, 23.2)) + 0.25 * Math.sin(t * 4), shakeS: 0.5, sh: 9, shAt: [0, 2, -5], fx: (t) => { show('lh', 0.0, 0, -5.6, 1.5, 0.35); splash(t, 22.12, 0.8, 0.1, -3.2); } }),
  // "to its foundations."
  S(22.86, 'beach', 'push', mv([0.9, 0.95, 0.9], [0.6, 0.85, 0.2], [0.1, 0.75, -3.4], 46, [0, 0.8, -3.2]), [], { sea: (tl, t) => 0.35 + 0.35 * Math.sin(t * 4), shakeS: 0.8, sh: 7, shAt: [0, 1, -5], fx: (t) => { show('lh', -0.2, 0, -5.2, 1.7, 0.1); for (const a of [22.95, 23.5]) if (t > a && t < a + 0.7) splash(t, a, a < 23 ? 0.9 : 0.4, 0.1, -3.2); } }),
  // "At one point, the water was just"
  S(23.96, 'beach', 'pull', mv([0.9, 4.2, 9.2], [0.7, 3.7, 8.2], [0.4, 1.9, -4], 44, [0, 1, -4], 0.002), [P('wattRain', -1.35, (tl, t) => ({ expr: 'shock', arms: 'point', gaze: 1 }), -1.4)], { sea: 1.75, sh: 12, shAt: [0, 0, -4], fx: (t) => { show('lh', -0.95, 0, -5, 1.0, 0.35); ruler(0.12, lerp(0.3, 1.75, K(t, 24.2, 24.9)), 0.28, -3.6, 1.3); } }),
  // "60 feet away."
  S(25.24, 'beach', 'zoom', mv([0.6, 1.5, 3.0], [0.4, 1.4, 2.5], [0.25, 1.65, -3], 46, [0, 1.3, -2.2]), [P('wattRain', -0.42, (tl, t) => ({ expr: 'scream', arms: 'cheeks', gaze: 1, sweat: true }), -2.0)], { sea: (tl, t) => 1.35 + 0.15 * Math.sin(t * 5), stampT: 25.4, sh: 9, shAt: [0, 2, -5], fx: (t) => { show('lh', -0.5, 0, -7, 1.3, 0.35); show('n60', 0.22, 2.52, -2.5, pop(t, 25.34), 0.05 * Math.sin(t * 3), -0.05); splash(t, 25.5, 1.2, 0.1, -2.4); } }),
  // "So engineers came up with"
  S(26.5, 'office', 'whip -1', C(0, 1.52, -2.0, 5.2, 4.8, 0.14, 45, 0.12), [P('e1', -0.66, (tl, t) => ({ expr: 'confused', arms: 'shrug', gaze: 1 }), -2.1), P('boss', 0.0, (tl, t) => ({ expr: 'squint', arms: 'cross', gaze: -1 }), -2.35), P('e2', 0.66, (tl, t) => ({ expr: 'awkward', arms: 'cheeks', gaze: -1 }), -2.1)], { hy: 0.56, hi: 1, fx: () => { planB.set(0, 0); } }),
  // "a solution that sounds completely ridiculous."
  S(27.56, 'office', 'push', mv([0.35, 1.7, 2.2], [0.15, 1.75, 1.7], [0.05, 1.82, -3.3], 45, [0, 1.8, -3]), [P('wattBuild', -0.5, (tl, t) => ({ expr: t < 28.3 ? 'sly' : 'happy', arms: 'present', gaze: 1, talk: true }), -2.3)], { hy: 0.6, fx: (t) => { planB.set(Math.round(seg(t, 27.7, 28.4) * 20) / 20, 0); } }),
  S(28.5, 'office', 'whip 1', C(0, 1.42, -2.0, 5.1, 4.8, -0.12, 45, 0.12), [P('e1', -0.66, (tl, t) => ({ expr: 'laugh', arms: 'up', gaze: 1, bob: true }), -2.0), P('boss', 0.0, (tl, t) => ({ expr: t < 28.95 ? 'full0' : 'shock', arms: 'cheeks', gaze: 0 }), -2.2), P('e2', 0.66, (tl, t) => ({ expr: 'yuck', arms: 'shrug', gaze: -1 }), -2.0)], { hy: 0.56, hi: 1, fx: () => { planB.set(1, 0); } }),
  // "They were going to move"
  S(29.78, 'office', 'push', mv([-0.2, 1.75, 1.9], [0.0, 1.8, 1.4], [0, 1.88, -3.3], 45, [0, 1.8, -3.2]), [P('wattBuild', 0.52, (tl, t) => ({ expr: 'grin', arms: 'pointL', gaze: -1, talk: true }), -2.4)], { hy: 0.62, fx: (t) => { planB.set(1, Math.round(K(t, 30.1, 30.8) * 40) / 40); } }),
  // "the entire lighthouse."
  S(30.86, 'beach', 'pull', mv([0.6, 0.55, 1.6], [0.2, 0.6, 2.2], [0.0, 3.3, -5.5], 56, [0, 1.3, -2], 0.004), [P('w1', -0.66, (tl, t) => ({ expr: 'full0', arms: 'down', gaze: 0, gazeY: -1 }), -1.9), P('boss', 0.72, (tl, t) => ({ expr: 'shock', arms: 'cheeks', gaze: 0, gazeY: -1 }), -1.9)], { sea: 4.2, sh: 12, shAt: [0, 2, -6], hy: 0.6, fx: (t) => { show('lh', 0, 0, -7.6, 0.9, 0.35); } }),
  // "And this wasn't some little garden tower."
  S(32.04, 'garden', 'whip -1', C(0.1, 1.02, -1.95, 4.1, 3.6, 0.12, 45, 0.3), [P('watt', -0.42, (tl, t) => ({ expr: t < 33.2 ? 'smug' : 'judge', arms: 'present', gaze: 1, gazeY: 1, talk: t < 33.3 }), -1.95)], { hy: 0.5, fx: (t) => { show('lh', 0.42, 0.1, -1.9, 0.092 * (1 + 0.05 * Math.sin(t * 6)), 0.3 + 0.6 * (t - 32)); } }),
  // "It weighed approximately 4,830 tons"
  S(33.62, 'beach', 'pull', mv([0.4, 2.0, 6.6], [0.2, 2.0, 6.2], [0.05, 1.9, -2.6], 45, [0, 1.2, -2.6]), [P('watt', (tl, t) => (t < 34.52 ? 1.5 : 1.55), (tl, t) => ({ expr: t < 34.3 ? 'grin' : t < 34.52 ? 'full0' : 'scream', arms: t < 34.3 ? 'hips' : t < 34.52 ? 'down' : 'up', gaze: -1, tilt: t > 34.52 ? 0.1 * Math.sin(t * 6) : 0 }), -2.9, (tl, t) => { const q = t - 34.52; return 0.74 + (q > 0 ? 5.4 * q - 3.9 * q * q : 0); })], { stampT: 34.56, sea: 7, sh: 7, fx: (t) => { const f = K(t, 34.2, 34.55) ** 2, r = 0.21 * (t < 34.5 ? 0 : Math.min(1, seg(t, 34.5, 34.62))) + 0.03 * spring(t, 34.62, 7, 7) * (t > 34.62 ? 1 : 0); show('pivot', 0, 0, -2.9); show('plank', 0, 0.68, -2.9, 1, 0, r); show('lh', -1.05 * Math.cos(r), 0.74 - 1.05 * Math.sin(r) + 6 * (1 - f), -2.9, 0.26, 0.3, r); show('tons', -0.1, 3.75, -3.3, pop(t, 34.6), 0.05 * Math.sin(t * 2), -0.03); puffAt(t + 1, t > 34.55 ? [[-1.9, 0.1, -2.4], [-1.2, 0.1, -2.3]] : [[0, -9, 0]], 0.9); } }),
  // (4,830 tons)  - what that looks like
  S(35.4, 'beach', 'push', mv([-0.4, 1.7, 5.2], [-0.1, 1.65, 4.7], [0.1, 1.15, -2.9], 45, [0, 1.2, -2.9]), [], { sea: 7, sh: 7, fx: (t) => { show('eles', 0.05, 0, -2.9, 0.98 * (0.7 + 0.3 * pop(t, 35.42))); show('eleT', 0.05, 3.05, -3.0, pop(t, 35.6), 0.05 * Math.sin(t * 2), 0.03); } }),
  // "and stood 193 feet tall."
  S(36.38, 'beach', 'pull', mv([0.2, 1.2, 5.6], [0.0, 1.5, 7.6], [0.1, 4.0, -7], 54, [0, 3, -7], 0.002, [0.1, 5.2, -7]), [P('watt', 0.72, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: -1, gazeY: -1 }), -5.0)], { sea: 6.6, sh: 14, shAt: [0, 2, -7], hy: 0.59, fx: (t) => { show('lh', -0.6, 0, -7, 0.92, 0.35); const k = K(t, 36.8, 38.0); ruler(0.05, lerp(0.8, 9.3, k), 1.45, -5.6, 1.5, true); show('height', 1.4, lerp(2.0, 6.2, k), -4.6, 1.3); hB(Math.round(num(0, 193, k))); } }),
  // ================= EXPLANATION
  // "First, they separated it from its original foundation"
  S(38.84, 'cut', 'push', mv([0.7, 1.7, 5.9], [0.3, 1.45, 5.4], [0.05, 0.72, -0.6], 45, [0, 0.6, -0.4], 0.003), [P('wattBuild', 0.98, (tl, t) => ({ expr: t < 40.3 ? 'neutral' : 'grin', arms: 'pointL', gaze: -1, gazeY: 1, talk: true }), 0.0)], { sh: 6, shAt: [0, 0, -2], fx: (t) => { cutF(1.3); cutLH(1.3, 0.0, 0, -0.35); DYN.found.position.x = -0.35; show('tFound', -0.45, -0.62 - 0.5, 0.35, 0); const k = seg(t, 39.5, 40.5); if (k > 0 && k < 1) { show('sawl', -1.8 + 1.45 * k, 0.02, 0.22, 1); DYN.sawl.scale.x = 2.9 * k; const x = -1.8 + 2.9 * k; sparks(t, x, 0.05, 0.25); } show('tFound', -0.35, -1.12, 0.3, 0); } }),
  // "and lifted it using"
  S(41.0, 'cut', 'pull', mv([-0.4, 1.7, 6.2], [-0.1, 1.9, 6.8], [0.05, 1.5, -0.8], 46, [0, 0.8, -0.4], 0.003), [P('wattBuild', 1.12, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: -1 }), 0.0)], { sh: 7, shAt: [0, 1, -2], shakeS: 0.25, fx: (t) => { const s = 1.3, k = 0.22 * K(t, 41.15, 42.1); cutF(s); DYN.found.position.x = -0.35; cutLH(s, 0.2 + k * 0.75, 0, -0.35); jacks(k * 0.75 - 0.02 + 0.0, -0.35, cutZ(s), s); for (const [i, x] of [[0, -1.42], [1, 0.7]]) show(['arrU', 'arrU2'][i], x, 0.62 + 0.22 * ((t * 1.8) % 1), 0.25, 0.85 * pop(t, 41.3)); } }),
  // "enormous hydraulic jacks."
  S(42.02, 'cut', 'push', mv([0.8, 0.8, 3.6], [0.4, 0.7, 3.0], [0.12, 0.48, -0.7], 45, [0, 0.4, -0.4], 0.004), [], { sh: 5, shAt: [0, 0, -1.5], shakeS: 0.25, fx: (t) => { const s = 2.2, k = lerp(0.12, 0.29, K(t, 42.1, 43.4)); cutF(s); cutLH(s, k + 0.235, 0); jacks(k, 0, cutZ(s), s); show('tJack', 0.0, 1.32 - 0.02 * Math.sin(t * 5), 0.15, 0.8 * pop(t, 42.95)); } }),
  // "Then they placed the entire structure onto"
  S(43.66, 'cut', 'pull', mv([-0.7, 1.55, 5.0], [-0.3, 1.4, 4.5], [0.08, 0.9, -0.8], 45, [0, 0.6, -0.4], 0.003), [P('wattBuild', 0.84, (tl, t) => ({ expr: 'grin', arms: 'pointL', gaze: -1, talk: true }), 0.1)], { sh: 6, shAt: [0, 0, -2], fx: (t) => { const s = 1.3, x = -0.35, z = cutZ(s); cutF(s); DYN.found.position.x = x; cutLH(s, BY, 0, x); show('carriage', x, 0, z, s); rollers.forEach((r) => { r.visible = false; }); crossB.forEach((m, i) => { const a = 43.85 + i * 0.1, k = easeOut(seg(t, a, a + 0.4)); m.visible = k > 0; m.position.set(-0.95 + i * 0.38 - 4.5 * (1 - k), 0.318, 0); }); mainB.forEach((m, i) => { const a = 44.6 + i * 0.12, k = easeOut(seg(t, a, a + 0.4)); m.visible = k > 0; m.position.x = 4.5 * (1 - k); }); if (t < 44.9) jacks(0.125, x, z, s); } }),
  // "a specially engineered steel support system"
  S(45.44, 'cut', 'push', mv([1.0, 1.0, 3.3], [0.4, 0.9, 2.8], [0.0, 0.62, -0.6], 45, [0, 0.6, -0.4], 0.004), [], { sh: 5, shAt: [0, 0, -1.5], fx: (t) => { const s = 2.2, z = cutZ(s); cutF(s); cutLH(s, BY, 0); show('carriage', 0, 0, z, s); rollers.forEach((r) => { r.visible = false; }); mainB.forEach((m) => { m.visible = true; m.position.x = 0; }); crossB.forEach((m, i) => { m.visible = true; m.position.set(-0.95 + i * 0.38, 0.318, 0); }); show('tBeam', 0.0, 1.05, 0.1, 0.95 * pop(t, 46.42)); const q = seg(t, 45.6, 46.3); if (q > 0 && q < 1) { show('sawl', lerp(-1.2, 1.2, q), 0.48, 0.0, 1); DYN.sawl.scale.set(0.35, 3, 1); } } }),
  // "with rollers and tracks underneath."
  S(47.3, 'cut', 'push', mv([-0.7, 0.7, 2.7], [-0.2, 0.6, 2.2], [0.0, 0.36, -0.6], 45, [0, 0.3, -0.4], 0.004), [], { sh: 4, shAt: [0, 0, -1.2], fx: (t) => { const s = 2.2, z = cutZ(s), x = -(t - 47.3) * 0.05 * (t > 48.3 ? 1 : 0); cutF(s); rig(0, z, s, { ry: 0 }); DYN.lh.position.x = 0; rollers.forEach((r, i) => { const k = pop(t, 47.62 + (i % 7) * 0.05); r.scale.setScalar(Math.max(0.01, k)); r.rotation.z = (t - 47.3) * 3.2; }); const q = easeOut(seg(t, 48.2, 48.5)); show('track', 6 * (1 - q) * (1 - q), 0, z, s); DYN.track.visible = q > 0; show('tRoll', 0.0, 0.72, 0.1, 0.7 * pop(t, 47.8)); if (t > 48.3) show('tTrack', 0.0, -0.18, 0.16, 0.0); void x; } }),
  S(48.24, 'cut', 'pull', mv([0.3, 0.8, 3.0], [0.5, 0.95, 3.6], [0.05, 0.5, -0.6], 45, [0, 0.3, -0.4], 0.004), [P('wattBuild', 0.72, (tl, t) => ({ expr: 'happy', arms: 'pointL', gaze: -1, gazeY: 1 }), 0.12)], { sh: 5, shAt: [0, 0, -1.5], fx: (t) => { const s = 1.9, z = cutZ(s); cutF(s); rig(-0.25 - (t - 48.24) * 0.12, z, s, { ry: 0, tx: 8 * (1 - easeOut(seg(t, 48.15, 48.45))) }); show('tTrack', -0.2, 0.3, 0.3, 0.72 * pop(t, 48.4)); } }),
  // "But here's the crazy part."
  S(49.3, 'beach', 'whip -1', C(0, 1.46, ZL, 2.7, 2.3, 0.08, 42, 0.05), [P('wattBuild', 0, (tl, t) => ({ expr: t < 49.8 ? 'sly' : 'grin', arms: t < 49.8 ? 'down' : 'idea', gaze: 0, talk: t < 50.3 }), ZL)], { sea: 3.4, sh: 9, shAt: [0, 2, -6], hy: 0.44, fx: (t) => { rig(-0.9, -9, 0.8); } }),
  // "They didn't move it with one giant push."
  S(50.5, 'beach', 'pull', mv([0.3, 1.6, 4.4], [0.1, 1.5, 3.9], [0.0, 1.5, -3], 46, [0.4, 1.2, -2.4]), [...['w3', 'w1', 'w2'].map((id, i) => P(id, 0.32 + i * 0.42, (tl, t) => ({ expr: t < 51.85 ? ['angry', 'squint', 'scream'][i] : ['tired', 'sad', 'tired'][i], arms: t < 51.85 ? 'pushL' : 'down', gaze: -1, sweat: true, walk: t < 51.85 }), -2.0 - i * 0.12))], { sea: 4.5, sh: 7, shAt: [0, 1, -3], shakeS: 0.3, hy: 0.6, fx: (t) => { rig(-2.05, -3.2, 1.55, { ry: 0.0 }); show('one', 0.35, 2.3, -2.5, pop(t, 51.34) * (t > 50.5 ? 1 : 0), 0.05 * Math.sin(t * 2)); show('x', 0.35, 2.3, -2.3, 1.05 * pop(t, 51.86)); } }),
  // "Hydraulic jacks pushed the entire lighthouse forward"
  S(52.26, 'cut', 'zoom', mv([0.9, 1.15, 4.4], [0.65, 1.05, 3.9], [0.42, 0.75, -0.7], 46, [0.6, 0.4, -0.4], 0.003), [P('wattBuild', 1.12, (tl, t) => ({ expr: 'happy', arms: 'idea', gaze: -1, lit: seg(t, 52.45, 52.65), talk: true }), -1.15)], { sh: 6, shAt: [0.5, 0, -1.5], fx: (t) => { const s = 1.5, z = cutZ(s), q = (t - 52.45) / 1.35, [d, e] = cycle(q), x = -1.6 - d * STEP * s; rig(x, z, s, { ry: 0 }); ram(x + 1.25 * s, e * STEP, z, s); show('tPush', 0.25, 0.72, 0.3, 0.75 * pop(t, 52.95)); } }),
  S(53.62, 'beach', 'pull', mv([1.2, 1.7, 5.2], [0.8, 1.9, 6.0], [-0.1, 3.3, -6], 50, [0, 1.3, -2], 0.004), [P('wattBuild', -0.95, (tl, t) => ({ expr: 'happy', arms: 'presentL', gaze: 1, talk: true, lit: 1 - seg(t, 53.7, 54.1) }), -1.2)], { sea: 6, sh: 12, shAt: [0, 2, -6], hy: 0.635, fx: (t) => { const s = 0.82, [d, e] = cycle((t - 53.3) / 0.8), x = 0.9 - d * STEP * s * 1.6; rig(x, -6, s, { rz: bobT(t, 0.003) }); ram(x + 1.25 * s, e * STEP * 1.6, -6, s); puffAt(t, [[x + 1.2, 0.05, -4.8], [x - 1.0, 0.05, -4.8]], 0.8); } }),
  // "in small 5-foot increments,"
  S(54.84, 'cut', 'push', mv([0.4, 0.95, 3.7], [0.0, 0.85, 3.2], [0.0, 0.12, -0.5], 46, [0, 0.3, -0.4], 0.003), [], { sh: 5, shAt: [0, 0, -1.5], fx: (t) => { const s = 1.8, z = cutZ(s), [d] = cycle((t - 54.9) / 0.62), go = d * STEP * s, x0 = 0.72; rig(0.3 - go, z, s, { ry: 0 }); marks.forEach((m, i) => { m.visible = true; m.position.set(x0 - i * STEP * s, -0.12, 0.1); }); show('arrU', x0 - go, 0.4, 0.12, 0.55, 0, Math.PI); if (go > 0.02) ruler(x0, x0 - go, -0.2, 0.2, 0.8); const n = Math.max(1, Math.min(3, Math.ceil(d - 0.02))); show('feet', 0, 1.02, 0.2, 0.62 * (1 + 0.12 * Math.max(0, spring(t, 54.9 + (n - 1) * 0.62, 8, 8)))); feetB(n * 5 + ' FEET'); } }),
  // "while dozens of sensors monitored"
  S(56.7, 'beach', 'whip 1', mv([0.8, 2.2, 3.8], [0.4, 3.0, 4.3], [0.0, 3.6, -6], 50, [0, 2, -5], 0.003), [P('w2', 0.82, (tl, t) => ({ expr: 'happy', arms: 'point', gaze: -1, gazeY: -1 }), -1.7)], { sea: 6, sh: 12, shAt: [0, 2, -6], hy: 0.62, fx: (t) => { const s = 0.82, x = -0.2 - (t - 56.7) * 0.16; rig(x, -6, s, { ry: 0 }); sensors(t, x, BY * s, -6, s, 56.8); show('tSens', 0.0, 3.0, -2.6, 1.3 * pop(t, 57.3)); } }),
  // "its movement and stability."
  S(57.92, 'office', 'push', C(0.05, 1.62, -2.7, 4.7, 4.3, -0.1, 45, 0.08), [P('e1', -0.56, (tl, t) => ({ expr: 'squint', arms: 'point', gaze: 1 }), -1.95), P('watt', 0.56, (tl, t) => ({ expr: t < 58.6 ? 'neutral' : 'grin', arms: 'pointL', gaze: -1, talk: true }), -1.9)], { hy: 0.6, fx: (t) => { show('mon', 0.03, 1.98, -3.05, 1.0); monB.set(t); } }),
  // "And after more than a year of preparation,"
  S(59.38, 'office', 'pull', C(0, 1.55, -2.2, 4.9, 4.5, 0.12, 45, 0.12), [P('boss', -0.7, (tl, t) => ({ expr: 'tired', arms: 'mug', prop: 'mug', gaze: 1 }), -2.0), P('e2', 0.7, (tl, t) => ({ expr: t < 60.2 ? 'bored' : 'yawn', arms: 'down', gaze: -1 }), -2.0)], { hy: 0.6, fx: (t) => { const q = seg(t, 59.45, 61.0) * 14, f = q % 1; show('cal', 0, 2.05, -2.6, 0.95, 0, 0.035 * Math.sin(f * Math.PI) * (q < 14 ? 1 : 0)); calB.set(Math.floor(q)); } }),
  // "the actual journey took just"
  S(61.16, 'beach', 'push', mv([1.0, 6.4, 11.5], [-0.2, 6.0, 11.0], [0.4, 2.7, -4], 44, [0, 1, -4], 0.002, [-0.6, 2.7, -4]), [], { sea: 6.2, sh: 12, shAt: [0, 0, -4], fx: (t) => { const k = seg(t, 61.2, 62.45), x = lerp(2.0, -1.9, k); rig(x, -5, 0.74, { rz: bobT(t) }); show('ring', 2.0, 0, -5, 0.74); show('day', 0.1, 5.0, -3.4, 2.3); dayB(Math.max(1, Math.round(k * 23))); puffAt(t, [[x + 1.1, 0.05, -4], [x - 0.8, 0.05, -4]], 0.9); } }),
  // "23 days."
  S(62.32, 'beach', 'zoom', C(0, 1.6, ZL, 4.3, 3.9, 0.1, 45, 0.1), [P('wattBuild', -0.54, (tl, t) => ({ expr: 'laugh', arms: 'up', gaze: 1 }), -1.85), P('w1', 0.6, { expr: 'laugh', arms: 'dance', gaze: -1, bob: true }, -1.95)], { stampT: 62.4, sea: 6, confetti: [62.4, 0, 1.9, -2.2], hy: 0.58, fx: (t) => { show('d23', 0.02, 2.42, -2.6, 0.92 * pop(t, 62.36), 0.06 * Math.sin(t * 3), -0.03); rig(-3.4, -14, 1.0); } }),
  // "On July 9, 1999,"
  S(63.52, 'beach', 'pull', mv([-0.3, 1.6, 2.6], [0.0, 1.7, 3.1], [0, 1.9, -3], 46, [0, 1.3, -2.2]), [P('watt', 0.7, (tl, t) => ({ expr: 'grin', arms: 'presentL', gaze: -1, talk: true }), -1.8)], { sea: 7, sh: 9, shAt: [0, 2, -5], hy: 0.6, fx: (t) => { show('jul', -0.35, 2.05, -2.6, pop(t, 63.6), 0.1, 0.03 * Math.sin(t * 3)); rig(1.6 - (t - 63.5) * 0.4, -9, 0.9, { rz: bobT(t) }); } }),
  // "the lighthouse finally reached its new location,"
  S(65.4, 'beach', 'pull', mv([0.6, 1.9, 5.0], [0.2, 2.1, 6.2], [0.0, 3.6, -6], 52, [0, 1.3, -2], 0.004), [P('w1', -1.2, (tl, t) => ({ expr: 'laugh', arms: t > 66.7 ? 'up' : 'clap', gaze: 1, bob: true }), -1.6), P('w2', -0.72, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: 1, bob: true }), -2.0), P('boss', 0.78, (tl, t) => ({ expr: 'laugh', arms: 'clap', gaze: -1, bob: true }), -2.0), P('wattBuild', 1.2, (tl, t) => ({ expr: 'happy', arms: 'up', gaze: -1 }), -1.5)], { sea: 9, sh: 12, shAt: [0, 2, -6], confetti: [66.8, 0, 2.2, -2.4], hy: 0.64, hi: 3, fx: (t) => { const x = 1.5 * (1 - easeOut(seg(t, 65.3, 66.75))); show('pad', 0, 0, -6, 0.82); rig(x, -6, 0.82, { rz: bobT(t) * (t < 66.7 ? 1 : 0) }); show('tNew', 0.0, 2.9, -2.6, 1.4 * pop(t, 66.68)); } }),
  // "2,900 feet away."
  S(67.44, 'beach', 'pull', mv([1.4, 10, 14], [0.4, 11, 16], [0.2, 0.6, -5], 42, [0, 0, -5], 0.002), [], { sea: 6.8, sh: 14, shAt: [0, 0, -5], fx: (t) => { show('ring', 3.3, 0, -5.5, 0.95); show('pad', -2.9, 0, -5.5, 0.72); show('track', 0, 0, -5.5, 0.6); DYN.track.scale.x = 0.22; show('lh', -2.9, 0.05, -5.5, 0.6, 0.35); const k = K(t, 67.5, 68.35); ruler(3.2, lerp(3.0, -2.6, k), 0.4, -3.0, 2.0); show('feet', 0.1, 1.5, -3.6, 1.9); feetB(comma(Math.round(num(0, 290, k)) * 10) + ' FT'); show('tOld', 3.1, 2.7, -5.0, 2.2 * pop(t, 67.6)); } }),
  // "They had moved a 4,830-ton lighthouse"
  S(69.16, 'beach', 'push', mv([-0.5, 1.4, 2.9], [-0.2, 1.5, 2.4], [0, 2.1, -4], 50, [0, 1.3, -2]), [P('watt', -0.66, (tl, t) => ({ expr: 'grin', arms: 'present', gaze: 1, talk: true }), -1.85), P('boss', 0.72, (tl, t) => ({ expr: 'smug', arms: 'cross', gaze: -1 }), -1.95)], { sea: 9, sh: 10, shAt: [0, 2, -6], hy: 0.58, fx: (t) => { show('pad', 0, 0, -7.5, 1.0); show('lh', 0, 0.06, -7.5, 1.0, 0.35); show('tons', 0.02, 2.5, -2.6, 0.62 * pop(t, 69.95), 0.05 * Math.sin(t * 2)); } }),
  // "without demolishing it."
  S(71.7, 'beach', 'whip 1', mv([0.4, 1.7, 3.4], [0.15, 1.75, 3.0], [0.05, 2.2, -4], 48, [0, 1.6, -2.4]), [P('w3', -0.7, (tl, t) => ({ expr: t < 72.36 ? 'shock' : 'laugh', arms: t < 72.36 ? 'cheeks' : 'up', gaze: 1 }), -1.95)], { sea: 9, sh: 10, shAt: [0, 2, -6], hy: 0.62, fx: (t) => { show('pad', -0.4, 0, -7, 0.95); show('lh', -0.4, 0.06, -7, 0.95, 0.35); const a = t < 72.32 ? 0.75 * Math.cos((t - 71.7) * 2.6) : 0.75 * Math.cos(0.62 * 2.6) + 0.06 * spring(t, 72.32, 5, 6); show('ball', 0.62, 5.0, -2.6, 1, 0, a); const h = [0.62 + 3.2 * Math.sin(a), 5.0 - 3.2 * Math.cos(a)]; show('x', h[0], h[1], -2.0, 1.15 * pop(t, 72.32)); } }),
  // "And the best part?"
  S(73.12, 'dusk', 'push', C(0, 1.45, ZL, 2.8, 2.3, -0.08, 42, 0.05), [P('watt', 0, (tl, t) => ({ expr: t < 73.5 ? 'sly' : 'smug', arms: 'down', gaze: 0, talk: t < 73.85 }), ZL)], { sea: 4, sh: 9, shAt: [0, 2, -6], hy: 0.5, fx: (t) => { show('lh', -0.95, 0, -9, 0.85, 0.35); } }),
  // ================= PAYOFF
  // "The lighthouse still stands there today,"
  S(74.02, 'night', 'pull', mv([0.6, 1.7, 3.6], [0.2, 2.0, 5.0], [0.0, 4.3, -7], 52, [0, 3, -7], 0.003), [P('wattPj', 0.95, (tl, t) => ({ expr: 'happy', arms: 'presentL', gaze: -1, gazeY: -1 }), -1.6)], { sea: 5.4, sh: 12, shAt: [0, 2, -7], lamp: 1, hy: 0.635, fx: (t) => { show('pad', -0.3, 0, -7, 1); show('lh', -0.3, 0.06, -7, 0.85, 0.35); show('beams', -0.3, 0.06, -7, 0.85, -0.5 + (t - 74) * 0.35); } }),
  // "doing exactly what it was built to do."
  S(75.8, 'night', 'push', mv([-0.2, 1.7, 2.7], [0.0, 1.75, 2.1], [0.0, 2.05, -4], 48, [0, 1.35, -2]), [P('wattPj', 0.34, (tl, t) => ({ expr: t < 76.6 ? 'happy' : 'grin', arms: t < 76.3 ? 'idea' : 'mug', prop: t < 76.3 ? undefined : 'mug', gaze: -1, talk: t < 77.2, lit: seg(t, 75.95, 76.2) }), -1.95)], { sea: 5, sh: 10, shAt: [0, 2, -6], hy: 0.55, fx: (t) => { show('pad', -0.62, 0, -7, 0.5); show('lh', -0.62, 0.03, -7, 0.5, 0.35); show('beams', -0.62, 0.03, -7, 0.5, -0.5 + (t - 74) * 0.35); } }),
];
export const total = TOTAL;
SHOTS.forEach((s, i) => { s.t0 = s.at; s.dur = (SHOTS[i + 1]?.at ?? total) - s.at; s.mood ??= 'day'; });
const headY = (id) => (CAST[id].host ? 1.49 : 1.24), headR = (id) => (CAST[id].host ? 0.29 : 0.21);
// hy: tilt the camera so that the first person's head sits at this height of the frame (0 top .. 1 bottom), clear of the captions
for (const s of SHOTS) if (s.hy) { const c = s.cast[s.hi ?? 0], tl = s.dur / 2, t = s.t0 + tl, v = (q) => (typeof q === 'function' ? q(tl, t) : q), k = Math.tan(s.cam.fov * Math.PI / 360), ey = (s.cam.a.y + s.cam.b.y) / 2, ez = (s.cam.a.z + s.cam.b.z) / 2, th = Math.atan2(v(c[4] ?? 0) + headY(c[0]) - ey, ez - v(c[2])), ph = th - Math.atan((0.5 - s.hy) * 2 * k), ly = ey + Math.tan(ph) * (ez - s.cam.look.z), d = ly - (s.cam.look.y + (s.cam.lookB ? s.cam.lookB.y : s.cam.look.y)) / 2; s.cam.look.y += d; if (s.cam.lookB) s.cam.lookB.y += d; }
const shotAt = (t) => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.at) s = x; return s; };

// ---------- transitions: designed into the camera. Whips only where the story turns sideways, punch-ins only on the 3 big beats ----------
// a shot can name its own way in with `tr`; otherwise kindOf picks it from where the camera has to go
// No hard cuts: every cut is a camera move that carries you into the next shot (owner's rule: "every transition sends you somewhere").
//  push  - next shot is closer / same subject: fly forward through the cut and keep going
//  pull  - next shot is wider: fly back through the cut and land in the wide
//  whip  - next shot is the other person / another part of the room: whip toward where it is (the couple left, the bride right)
//  zoom  - the 3 big punch-ins (`tr: ['zoom']` on the shot)
export const T_OUT = 0.2, T_IN = 0.25, W_OUT = 0.12, W_IN = 0.15;
const camDist = (c, p) => c[p].distanceTo(c.look);
function kindOf(s, n) {
  if (n.tr) return n.tr;
  const dx = n.cam.look.x - s.cam.look.x;
  if (Math.abs(dx) > 0.6) return ['whip', Math.sign(dx)];
  const ds = camDist(s.cam, 'b'), dn = camDist(n.cam, 'a');
  return dn > ds * 1.15 ? ['pull'] : ['push'];
}
SHOTS.forEach((s, i) => { if (SHOTS[i + 1]) SHOTS[i + 1].tin = kindOf(s, SHOTS[i + 1]); });
const NONE = { yaw: 0, push: 0, fov: 1, blur: 0, zoom: 0, flash: 0 };
function transAt(s, ts) {
  const i = SHOTS.indexOf(s), next = SHOTS[i + 1], o = { ...NONE };
  const tin = s.tin, tout = next && next.tin;
  if (!next && ts > total - T_OUT) { const f = seg(ts, total - T_OUT, total), e = f * f; o.push = 0.2 * camDist(s.cam, 'b') * e; o.fov = 1 - 0.1 * e; o.zoom = 0.04 * e; }   // the end flies on into frame 1
  const macro = !!s.macro;
  if (tout) {
    const fast = tout[0] === 'whip' || tout[0] === 'zoom', w = fast ? W_OUT : T_OUT;
    if (ts > next.at - w) {
      const f = seg(ts, next.at - w, next.at), e = f * f, d = camDist(s.cam, 'b');
      if (tout[0] === 'whip') { o.yaw = tout[1] * 0.5 * e; o.blur = 0.12 * f * f; }
      else if (tout[0] === 'zoom') { o.push = (macro ? 0.04 : 0.35) * e; o.fov = 1 - 0.22 * e; o.zoom = 0.14 * e; o.flash = 0.25 * e; }
      else if (tout[0] === 'push') { o.push = 0.22 * d * e; o.fov = 1 - 0.12 * e; o.zoom = 0.05 * e; }
      else { o.push = -0.2 * d * e; o.fov = 1 + 0.1 * e; o.zoom = 0.04 * e; }
    }
  }
  if (tin) {
    const fast = tin[0] === 'whip' || tin[0] === 'zoom', w = fast ? W_IN : T_IN;
    if (ts < s.at + w) {
      const x = seg(ts, s.at, s.at + w), g = (1 - x) ** 3, d = camDist(s.cam, 'a');
      if (tin[0] === 'whip') { o.yaw = -tin[1] * 0.5 * g; o.blur = 0.12 * (1 - x) ** 2; }
      else if (tin[0] === 'zoom') { o.push = -(macro ? 0.02 : 0.2) * g; o.fov = 1 + 0.16 * g; o.zoom = 0.14 * (1 - x) ** 2; o.flash = 0.25 * (1 - x) ** 2; }
      else if (tin[0] === 'push') { o.push = -0.18 * d * g; o.fov = 1 + 0.1 * g; o.zoom = 0.05 * (1 - x) ** 2; }
      else { o.push = 0.16 * d * g; o.fov = 1 - 0.08 * g; o.zoom = 0.04 * (1 - x) ** 2; }
    }
  }
  return o;
}
window.__cuts = SHOTS.slice(1).map((s) => [s.at, s.tin.join(' ')]);
const R = (v, tl, t) => (typeof v === 'function' ? v(tl, t) : v);
const moodAt = (s, t) => R(s.mood, t - s.t0, t);


// ---------- props for the shot ----------
function splash(t, t0, x, y, z) { splashes.forEach((m, i) => { const q = t - t0; m.visible = q > 0 && q < 0.8; if (!m.visible) return; const a = i * 2.4, r = 0.12 + q * (0.6 + 2.2 * hash(i)); m.position.set(x + Math.cos(a) * r, Math.max(0.02, y + q * (1.6 + 3.4 * hash(i * 3)) - 6.0 * q * q), z + Math.sin(a) * r * 0.6); m.scale.setScalar((0.28 + 0.55 * hash(i * 11) ** 2) * Math.min(1, q * 12) * (1 - seg(q, 0.55, 0.8))); }); }
function dress(s, t) {
  for (const k in SETS) SETS[k].g.visible = k === s.set;
  for (const k in DYN) DYN[k].visible = false;
  disL.forEach((l) => { l.intensity = 0; });
  for (const l of [splashes, stars, puffs, confetti, marks, sparkL]) l.forEach((m) => { m.visible = false; });
  seaAt(s.set, R(s.sea, t - s.t0, t) ?? 3.6, t);
  if (s.fx) s.fx(t, t - s.t0);
  planG.visible = !DYN.map.visible; CLOUDS.forEach((c) => { c.rotation.y = 0.0045 * t; });
  if (s.confetti) { const [a, x, y, z] = s.confetti; confetti.forEach((m, i) => { const q = t - a - 0.12 * hash(i * 3); m.visible = q > 0; if (q <= 0) return; m.position.set(x + (hash(i) - 0.5) * 2.6 + 0.1 * Math.sin(q * 4 + i), y + 0.4 + 1.6 * q * (1.1 + hash(i * 7)) - 2.1 * q * q, z + (hash(i * 5) - 0.5) * 1.2); m.rotation.set(q * 7 + i, q * 5 + i * 2, i); }); }
  stars.forEach((m, i) => { const st = s.stars, q = st ? t - st[3] - 0.03 * (i % 4) : -1; m.visible = q > 0 && q < 0.7; if (!m.visible) return; const a = i / 14 * 6.283 + 0.3, r = 0.34 + 0.34 * easeOut(clamp(q / 0.6)); m.position.set(st[0] + Math.cos(a) * r, st[1] + Math.sin(a) * r * 1.05, st[2]); m.scale.setScalar(Math.max(0.01, Math.sin(Math.PI * clamp(q / 0.7)) * (0.6 + 0.6 * hash(i)))); m.rotation.z = q * 3 + i; });
}

// ---------- pose the world ----------
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 190);
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
const eye = V(0, 0, 0), right = V(0, 0, 0), up = V(0, 0, 0), lookV = V(0, 0, 0), keyP = V(0, 0, 0);
const posed = {};
function pose(t, s) {
  const tl = t - s.t0, u = clamp(tl / s.dur);
  for (const p of Object.values(people)) p.g.visible = false;
  for (const k in posed) delete posed[k];
  for (const [id, x, z, ps, y = 0] of s.cast) {
    const p = people[id], st = R(ps, tl, t) || {}; if (st.hide) continue;
    p.g.visible = true; p.g.position.set(R(x, tl, t), R(y, tl, t), R(z, tl, t)); p.g.scale.setScalar(st.pop ?? 1);
    p.shadow.visible = !p.ghost && p.g.position.y < 0.1; posed[id] = st;
  }
  dress(s, t);
  const E = SETS[s.set], night = s.mood === 'night', dim = night ? 0.42 : 1, f = s.cam.focus, macro = eye.copy(s.cam.b).distanceTo(f) < 0.95;
  scene.background.set(E.bg); scene.fog.color.set(E.fogC ?? 0x1a120c); scene.fog.near = E.fog[0]; scene.fog.far = E.fog[1]; scene.environmentIntensity = E.env * dim;
  hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]); hemi.intensity = E.hemi[2] * dim; if (night) hemi.color.set(0x8a90ff);
  sun.color.set(E.sun[0]); sun.intensity = E.sun[1] * (night ? 0.12 : 1); { const h = s.sh ?? 7, q = s.shAt ?? [f.x, 0, f.z]; sun.castShadow = !!E.sh; sun.target.position.set(...q); sun.position.set(q[0] + E.sun[2][0] * 4, E.sun[2][1] * 4, q[2] + E.sun[2][2] * 4); if (E.sh && sun.shadow.camera.right !== h) { Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h }); sun.shadow.camera.updateProjectionMatrix(); } }
  key.color.set(E.key); key.target.position.set(f.x, f.y - 0.25, f.z); keyP.set(f.x + 1.05, Math.min(f.y + 1.45, 2.75), f.z + 2.1); if (macro) keyP.set(f.x + 0.5, f.y + 0.9, f.z + 0.75);
  key.position.copy(keyP); key.intensity = (macro ? 2.2 : 9.5) * E.kI * (night ? 0.8 : 1);
  return u;
}
function drawPeople(t, s) {
  for (const id in posed) { const p = people[id]; drawChar(p.ctx, CAST[id], { t, blinkSeed: hash(id.length * 3.3 + id.charCodeAt(id.length - 1)) * 5, ...posed[id] }); p.tex.needsUpdate = true; }
}
function shoot(t, s, u, k, n) {
  const p = easeInOut(u) * 0.55 + u * 0.45, c = s.cam;      // never fully at rest at the ends: the cut takes over a moving camera
  eye.copy(c.a).lerp(c.b, p); lookV.copy(c.look); if (c.lookB) lookV.lerp(c.lookB, p);
  const near = eye.distanceTo(c.focus) < 1.0 ? 0.25 : 1; eye.x += 0.004 * Math.sin(t * 1.3) * near; eye.y += 0.003 * Math.sin(t * 1.7 + 1) * near;
  if (s.shakeS) { const e = 0.012 * s.shakeS; eye.x += e * Math.sin(t * 47); eye.y += e * Math.sin(t * 61 + 1); lookV.y += e * 0.7 * Math.sin(t * 53 + 2); }
  if (s.stampT !== undefined) { const e = 0.02 * spring(t, s.stampT, 9, 11); eye.y += e; lookV.y += e; }
  const tr = transAt(s, t); camera.fov = c.fov * tr.fov;
  if (tr.push) { const fw = lookV.clone().sub(eye).normalize(); eye.addScaledVector(fw, tr.push); lookV.addScaledVector(fw, tr.push); }
  camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(lookV); if (tr.yaw) camera.rotateY(-tr.yaw);
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  if (n === 1) return;
  const F = eye.distanceTo(c.focus), a = Math.sqrt(halton(k + 1, 2)) * c.ap, b = halton(k + 1, 3) * Math.PI * 2, lx = Math.cos(b) * a, ly = Math.sin(b) * a;
  right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
  camera.position.addScaledVector(right, lx).addScaledVector(up, ly); camera.updateMatrixWorld();
  const e = camera.projectionMatrix.elements, jx = halton(k + 1, 5) - 0.5, jy = halton(k + 1, 7) - 0.5;
  e[8] += -e[0] * lx / F + 2 * jx / W; e[9] += -e[5] * ly / F + 2 * jy / H;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
window.__heads = (t) => { const s = shotAt(t); pose(t, s); shoot(t, s, clamp((t - s.t0) / s.dur), 0, 1); return Object.keys(posed).map((id) => { const g = people[id].g.position, p = V(g.x, g.y + headY(id), g.z), q = p.clone().project(camera), e = V(g.x, g.y + headY(id) + headR(id), g.z).project(camera); return [id, Math.round((q.x + 1) / 2 * W), Math.round((1 - q.y) / 2 * H), Math.round((e.y - q.y) / 2 * H)]; }); };
window.__capt = (t) => { const c = CHUNKS.find((c) => t >= c.start && t < c.end); return c ? c.map((w) => w[0]).join(' ') : ''; };
function jitterKey(s, k, n) { const j = n > 1 ? 0.3 : 0; key.position.set(keyP.x + (halton(k + 1, 11) - 0.5) * j, keyP.y, keyP.z + (halton(k + 1, 13) - 0.5) * j); }

// ---------- captions: 1-3 words at a time from the real word timings, each word pops in as it is spoken ----------
const KEYWORDS = new Set('waking discovering entire lighthouse not light equipment actual building exactly north carolina century hatteras same ocean dangerously 1870 1,500 shoreline erosion atlantic frighteningly foundations 60 engineers solution ridiculous move garden 4,830 tons 193 tall separated foundation lifted hydraulic jacks steel rollers tracks crazy one giant pushed 5-foot dozens sensors stability year preparation 23 days july 1999 new 2,900 4,830-ton without demolishing best still today built'.split(' '));
const CHUNKS = [];
{ let cur = [];
  for (const w of WORDS) { cur.push(w); if (cur.length >= 3 || /[.,!?:…]$/.test(w[0])) { CHUNKS.push(cur); cur = []; } }
  if (cur.length) CHUNKS.push(cur);
  CHUNKS.forEach((c, i) => { c.start = c[0][1] - 0.05; c.end = Math.min((CHUNKS[i + 1]?.[0][1] ?? 99) - 0.03, c.at(-1)[2] + 0.6); let hit = false;
    c.forEach((w) => { const k = w[0].toLowerCase().replace(/[^a-z0-9*'-]/g, ''); w.hi = w[3] === 'b' || (!hit && KEYWORDS.has(k)); if (w.hi) hit = true; }); });
}
const capCanvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), cg = capCanvas.getContext('2d');
const capTex = new THREE.CanvasTexture(capCanvas); capTex.colorSpace = THREE.NoColorSpace;
function drawCaption(t) {
  cg.clearRect(0, 0, W, H);
  const c = CHUNKS.find((c) => t >= c.start && t < c.end); if (!c) { capTex.needsUpdate = true; return; }
  cg.font = `${CAP[1]} ${CAP[2]}px "${CAP[0]}"`; cg.textBaseline = 'middle'; cg.lineJoin = 'round';
  const words = c.map((w) => ({ txt: w[0].toUpperCase(), w })), space = cg.measureText(' ').width;
  const lines = [[]]; let wl = 0;
  for (const x of words) { const ww = cg.measureText(x.txt).width; if (wl + ww > W - 160 && lines.at(-1).length) { lines.push([]); wl = 0; } lines.at(-1).push(x); wl += ww + space; }
  lines.forEach((ln, li) => {
    const lw = ln.reduce((a, x) => a + cg.measureText(x.txt).width, 0) + space * (ln.length - 1); let x0 = W / 2 - lw / 2; const y = 1440 + li * CAP[3];
    for (const x of ln) {
      const k = seg(t, x.w[1] - 0.04, x.w[1] + 0.1), ww = cg.measureText(x.txt).width;
      if (k > 0) {
        const sc = 0.6 + 0.4 * backOut(k); cg.save(); cg.translate(x0 + ww / 2, y); cg.scale(sc, sc); cg.globalAlpha = Math.min(1, k * 2);
        cg.lineWidth = CAP[4]; cg.strokeStyle = '#000'; cg.strokeText(x.txt, -ww / 2, 0);
        cg.fillStyle = x.w.hi ? (x.w[3] === 'b' ? '#ff8fc8' : '#ffd21f') : '#ffffff'; cg.fillText(x.txt, -ww / 2, 0); cg.restore();
      }
      x0 += ww + space;
    }
  });
  capTex.needsUpdate = true;
}

// ---------- post ----------
const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const addPass = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: null }, w: { value: 1 } }, vertexShader: vert,
  fragmentShader: 'uniform sampler2D tex; uniform float w; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tex, vUv).rgb * w, 1.0); }',
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true }));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.28, 0.45, 1.35);
const grade = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: accum.texture }, cap: { value: capTex }, seed: { value: 0 }, exposure: { value: 1 }, blur: { value: 0 }, zoomB: { value: 0 }, sepia: { value: 0 } }, vertexShader: vert,
  fragmentShader: `uniform sampler2D tex, cap; uniform float seed, exposure, blur, zoomB, sepia; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main() {
      vec2 d = vUv - 0.5; float ca = dot(d, d) * 0.01;
      vec3 c;
      if (blur + zoomB > 0.0005) {   // transition smear: 32 taps along x (whip) and toward the centre (zoom), with a little colour split
        c = vec3(0.0);
        for (int i = 0; i < 32; i++) { float o = (float(i) + h(vUv * 300.0 + float(i)) ) / 32.0;
          vec2 q = vUv + vec2((o - 0.5) * blur, 0.0) - d * zoomB * o;
          c += vec3(texture2D(tex, q + d * ca * 3.0).r, texture2D(tex, q).g, texture2D(tex, q - d * ca * 3.0).b); }
        c *= exposure / 32.0;
      } else c = vec3(texture2D(tex, vUv + d * ca).r, texture2D(tex, vUv).g, texture2D(tex, vUv - d * ca).b) * exposure;
      c = aces(c);
      { float l = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(l * 1.12, l * 0.95, l * 0.72) + vec3(0.03, 0.015, 0.0), sepia * 0.8); }
      c *= mix(1.0, 0.55, smoothstep(0.3, 0.95, length(d * vec2(1.25, 0.8)) * 1.4));
      c = srgb(c);
      c += (h(vUv * 1000.0) - 0.5) * 0.028;
      vec4 k = texture2D(cap, vUv); c = c * (1.0 - k.a) + k.rgb;
      gl_FragColor = vec4(c, 1.0); }`, depthTest: false, depthWrite: false }));

export function renderAt(t, n = 1) {
  const s = shotAt(t), mood = moodAt(s, t);
  drawCaption(t); pose(t, s); shoot(t, s, clamp((t - s.t0) / s.dur), 0, 1);
  drawPeople(t, s); const drawn = new Set(Object.keys(posed));
  renderer.setRenderTarget(accum); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let k = 0; k < n; k++) {
    const ts = n === 1 ? t : Math.max(s.t0, t + ((k + 0.5) / n - 0.5) * SHUTTER), u = clamp((ts - s.t0) / s.dur);
    pose(ts, s); for (const id in people) if (!drawn.has(id)) people[id].g.visible = false;
    shoot(ts, s, u, k, n); jitterKey(s, k, n);
    for (const P of Object.values(people)) if (P.g.visible) { const dx = camera.position.x - P.g.position.x, dz = camera.position.z - P.g.position.z; P.plane.rotation.y = Math.atan2(dx, dz); }
    for (const m of puffs) if (m.visible) m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    addPass.material.uniforms.tex.value = rt.texture; addPass.material.uniforms.w.value = 1 / n;
    renderer.setRenderTarget(accum); renderer.autoClear = false; addPass.render(renderer); renderer.autoClear = true;
  }
  bloom.render(renderer, accum, accum, 0, false);
  grade.material.uniforms.seed.value = (t * 60) % 97;
  const tr = transAt(s, t); grade.material.uniforms.blur.value = tr.blur; grade.material.uniforms.zoomB.value = tr.zoom;
  grade.material.uniforms.exposure.value = (1 + tr.flash + (s.flashT ? 0.9 * (t >= s.flashT ? Math.exp(-(t - s.flashT) * 9) : 0) : 0)); grade.material.uniforms.sepia.value = mood === 'flash' ? 1 : 0;   // house rule: no fade-in or fade-out
  renderer.setRenderTarget(null); grade.render(renderer);
}
window.renderAt = renderAt; window.total = total; window.__dbg = { camera, scene };
