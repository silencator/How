// Host options in the workshop set. ?view=line (one 16:9 picture) or ?view=close (five vertical frames side by side). &n= samples.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawHost, HOSTS, HW, HH, HCY } from './hosts.js'; import { LINE, CLOSE } from './poses.js';
const q = new URLSearchParams(location.search), view = q.get('view') || 'line', N = +(q.get('n') || 12), S = +(q.get('s') || 1);
const [W, H] = view === 'line' ? [2880 * S, 1620 * S] : [1080 * S, 1920 * S];
const ff = new FontFace('Montserrat', 'url(./node_modules/@fontsource/montserrat/files/montserrat-latin-900-normal.woff2)', { weight: '900' }); await ff.load(); document.fonts.add(ff);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const stage = document.getElementById('s'), R = new THREE.WebGLRenderer({ canvas: stage, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.16; scene.background = new THREE.Color(0x0c0907);
const mat = (color, roughness = 0.7, metalness = 0, x = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...x });
const add = (g, m, x = 0, y = 0, z = 0, p = scene, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; p.add(o); return o; };
const tex = (w, h, d, rep) => { const v = Object.assign(document.createElement('canvas'), { width: w, height: h }); d(v.getContext('2d'), w, h); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const rb = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
const brass = mat(0xd9a03a, 0.32, 0.55), dark = mat(0x3a2a22, 0.7), wood = mat(0xa8683a, 0.6), woodD = mat(0x7a4626, 0.65), steel = mat(0xb8c0cc, 0.35, 0.5);
// ---------- room ----------
const Z = -2.6;
const floor = tex(1024, 1024, (c) => { for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) { const x = k * 341 - (r % 2) * 170, y = r * 128, m = 0.86 + 0.24 * hash(r * 7 + k); c.fillStyle = `rgb(${[186, 124, 74].map((v) => Math.round(v * m))})`; for (const xx of [x, x + 1024]) c.fillRect(xx, y, 341, 128); c.fillStyle = '#5a3218'; c.fillRect(x, y, 341, 4); c.fillRect(x, y, 4, 128); c.fillRect(x + 1024, y, 4, 128); } }, [5, 3]);
const fl = add(new THREE.PlaneGeometry(14, 9), mat(0xffffff, 0.45, 0, { map: floor }), 0, 0, 1.5); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
const wallT = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#2f6f78'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(255,255,255,${0.04 * hash(i)})`; c.fillRect(hash(i * 3.1) * w, hash(i * 5.7) * h, 4, 4); } c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); } }, [4, 1.2]);
add(new THREE.PlaneGeometry(14, 4.6), mat(0xffffff, 0.92, 0, { map: wallT }), 0, 2.3, Z).castShadow = false;
add(rb(14, 0.9, 0.08), wood, 0, 0.45, Z + 0.03); add(rb(14, 0.09, 0.16), woodD, 0, 0.93, Z + 0.06); for (let i = -13; i < 14; i++) add(rb(0.05, 0.8, 0.05, 0.015), woodD, i * 0.5, 0.45, Z + 0.08);
// gears on the wall
function gear3(x, y, z, r, n, m, rot = 0) { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * 6.2832, k = i % 4 < 2 ? r : r * 0.82; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.17, 0, 6.2832); s.holes.push(h); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 20 }); const o = add(g, m, x, y, z); o.rotation.z = rot; const hub = add(cyl(r * 0.16, r * 0.16, 0.16), steel, x, y, z + 0.06); hub.rotation.x = Math.PI / 2; }
gear3(-0.52, 2.36, Z + 0.08, 0.52, 14, brass); gear3(0.22, 2.77, Z + 0.08, 0.37, 10, mat(0xe2653d, 0.45, 0.1), 0.18); gear3(0.2, 1.9, Z + 0.08, 0.36, 10, mat(0x35b0a4, 0.45, 0.1), 0.1);
// blueprints and a chalkboard
const sheet = (x, y, w, h, bg, draw, fr = woodD) => { add(rb(w + 0.12, h + 0.12, 0.05, 0.02), fr, x, y, Z + 0.03); add(new THREE.PlaneGeometry(w, h), mat(0xffffff, 0.9, 0, { map: tex(1000, Math.round(1000 * h / w), (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.lineCap = c.lineJoin = 'round'; draw(c, a, b); }) }), x, y, Z + 0.062, scene, false); };
const st = (c, d, col = '#eaf6ff', w = 9, fill) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } c.strokeStyle = col; c.lineWidth = w; c.stroke(p); };
const tx = (c, s, x, y, z, col = '#eaf6ff') => { c.font = `900 ${z}px Montserrat`; c.fillStyle = col; c.textAlign = 'center'; c.fillText(s, x, y); };
sheet(-2.02, 2.28, 1.5, 1.05, '#24423a', (c) => { // crane lifting a house
  st(c, 'M 250 610 V 130 M 310 610 V 130 M 250 610 L 310 530 L 250 450 L 310 370 L 250 290 L 310 210 L 250 130 M 120 130 H 850 M 280 60 L 120 130 M 280 60 L 850 130 M 250 130 L 280 60 L 310 130 M 720 130 V 300'); st(c, 'M 720 300 L 610 400 H 830 Z M 630 400 V 540 H 810 V 400 M 690 540 V 460 H 740 V 540', '#ffd45a'); st(c, 'M 900 520 V 340 M 870 380 L 900 335 L 930 380', '#ff8a6a', 12); tx(c, '12 t', 500, 350, 90, '#ffd45a'); st(c, 'M 90 612 H 930'); });
sheet(2.02, 2.28, 1.5, 1.05, '#2a5ca8', (c) => { // bridge
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2; for (let i = 0; i < 1000; i += 50) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 700); c.moveTo(0, i); c.lineTo(1000, i); c.stroke(); }
  st(c, 'M 60 450 H 940 M 270 180 V 580 M 310 180 V 580 M 690 180 V 580 M 730 180 V 580 M 60 430 Q 200 330 290 180 Q 500 560 710 180 Q 800 330 940 430'); let d = ''; for (const x of [360, 420, 480, 540, 600, 650]) d += `M ${x} ${180 + 190 * (1 - ((x - 500) / 210) ** 2)} V 450 `; st(c, d, '#eaf6ff', 5); st(c, 'M 290 90 H 710 M 320 70 L 285 90 L 320 110 M 680 70 L 715 90 L 680 110', '#ffd45a', 7); tx(c, '1,280 m', 500, 70, 60, '#ffd45a'); st(c, 'M 60 640 q 40 -26 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0', '#9fd0ff', 7); });
// shelves with books, a globe and a rocket at both ends
for (const sd of [-1, 1]) { const X = sd * 3.72; for (const y of [1.45, 2.1, 2.75]) add(rb(1.35, 0.06, 0.34, 0.015), woodD, X, y, Z + 0.2); for (const y of [1.48, 2.13, 2.78]) { let x = X - 0.6; for (let i = 0; i < 9; i++) { const w = 0.055 + 0.04 * hash(i + y * 9 + sd), h = 0.3 + 0.14 * hash(i * 3 + y + sd); if (i > 5 && y !== 2.13) break; add(rb(w, h, 0.22, 0.008), mat([0xe2653d, 0xf2c14a, 0x3a86c8, 0xf4ead6, 0x8a4a9a, 0x3f9a6a][(i * 5 + Math.round(y * 7)) % 6], 0.7), x + w / 2, y + h / 2, Z + 0.2); x += w + 0.008; } }
  add(new THREE.SphereGeometry(0.15, 28, 20), mat(sd < 0 ? 0x3a86c8 : 0xe2653d, 0.4), X + 0.36, 1.7, Z + 0.2); add(cyl(0.05, 0.09, 0.08), brass, X + 0.36, 1.52, Z + 0.2);
  const rk = mat(0xf4ead6, 0.4); add(cyl(0.07, 0.08, 0.24), rk, X + 0.36, 2.96, Z + 0.2); add(new THREE.ConeGeometry(0.075, 0.14, 28), mat(0xe2553d, 0.45), X + 0.36, 3.15, Z + 0.2); for (const d of [-1, 1]) add(rb(0.06, 0.12, 0.03, 0.01), mat(0xe2553d, 0.45), X + 0.36 + d * 0.09, 2.86, Z + 0.2); }
// low benches behind them, with a small crane and a jar of tools
for (const sd of [-1, 1]) { const X = sd * 1.9; add(rb(2.5, 0.1, 0.6), wood, X, 1.0, Z + 0.5); for (const d of [-1, 1]) add(rb(0.12, 0.96, 0.5), woodD, X + d * 1.1, 0.48, Z + 0.5); add(rb(2.1, 0.4, 0.04), mat(0x2a5a60, 0.7), X, 0.75, Z + 0.72); }
const yel = mat(0xffc02e, 0.45); { const x = -1.05, z = Z + 0.5; add(rb(0.24, 0.1, 0.24), dark, x, 1.1, z); add(rb(0.07, 0.62, 0.07, 0.01), yel, x, 1.45, z); add(rb(0.7, 0.06, 0.06, 0.01), yel, x + 0.18, 1.74, z); add(cyl(0.006, 0.006, 0.3, 6), dark, x + 0.45, 1.57, z); add(rb(0.13, 0.1, 0.13, 0.01), mat(0xe2553d, 0.5), x + 0.45, 1.38, z); }
{ const x = 1.02, z = Z + 0.5; add(cyl(0.1, 0.09, 0.2), mat(0x35b0a4, 0.4), x, 1.15, z); for (let i = 0; i < 5; i++) { const m = add(cyl(0.012, 0.012, 0.3, 8), [yel, steel, wood, mat(0xe2553d), brass][i], x + (i - 2) * 0.03, 1.33, z + 0.02 * (i % 2)); m.rotation.z = -(i - 2) * 0.12; } }
// pendant lamps
const lampY = view === 'line' ? 3.05 : 3.0, pts = []; for (const x of [-2.1, 0, 2.1]) { add(cyl(0.008, 0.008, 2, 6), dark, x, lampY + 1.1, -0.9); add(new THREE.CylinderGeometry(0.06, 0.27, 0.2, 40, 1, true), mat(0xe2653d, 0.45, 0, { side: THREE.DoubleSide }), x, lampY, -0.9); add(new THREE.SphereGeometry(0.08, 20, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.9, 2.3) }), x, lampY - 0.08, -0.9, scene, false); const l = new THREE.PointLight(0xffc98a, 0.9, 5, 1.6); l.position.set(x, lampY - 0.25, -0.9); scene.add(l); }
// ---------- hosts on numbered stands ----------
const ids = Object.keys(HOSTS), SP = 1.06, hosts = [], PH = 1.86, SC = PH / (HH - 0), bodies = 0.17; // plane 1.86 high, stands 0.17
ids.forEach((id, i) => { const x = (i - 2) * SP, z = 0.1 - 0.05 * Math.abs(i - 2), cv = Object.assign(document.createElement('canvas'), { width: HW * 2, height: HH * 2 }), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const k = view === 'line' ? bodies : 0, m = add(new THREE.PlaneGeometry(HW * SC, PH), mat(0xffffff, 1, 0, { map: t, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.17, side: THREE.DoubleSide }), x, k + PH / 2 - (HH - HCY - 807) * SC, z); m.receiveShadow = false; hosts.push({ id, m, cv, t, x, z });
  if (view !== 'line') return; add(cyl(0.43, 0.46, 0.17, 64), mat([0xa8324a, 0xf0703a, 0x1f9c94, 0x3f7d55, 0xffc62e][i], 0.5), x, 0.085, z); add(cyl(0.435, 0.435, 0.014, 64), mat(0xf7ecd6, 0.6), x, 0.172, z);
  add(new THREE.PlaneGeometry(0.98, 0.2), new THREE.MeshBasicMaterial({ transparent: true, color: new THREE.Color(0.95, 0.95, 0.95), map: tex(1470, 300, (c, w, h) => { c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = `${i + 1}  ${HOSTS[id].name}`; c.font = '900 132px Montserrat'; const a = c.measureText(`${i + 1}  `).width, b = c.measureText(HOSTS[id].name).width, x0 = (w - a - b) / 2; c.textAlign = 'left'; c.lineWidth = 40; c.strokeStyle = '#000'; c.strokeText(s, x0, h / 2); c.fillStyle = '#ffd21f'; c.fillText(`${i + 1}`, x0, h / 2); c.fillStyle = '#fff'; c.fillText(HOSTS[id].name, x0 + a, h / 2); }) }), x * 0.92, 0.075, z + 0.56, scene, false); });
// ---------- light, camera, post ----------
scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6a5a48, 0.42)); const key = new THREE.SpotLight(0xfff0de, view === 'line' ? 21 : 13.5, 20, 0.95, 0.8, 1.3); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0005; key.shadow.camera.near = 1; scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x9fd8ff, 0.35); rim.position.set(4, 3, 2); scene.add(rim);
const cam = new THREE.PerspectiveCamera(27, W / H, 0.1, 40), rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const addQ = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: rt.texture }, w: { value: 1 / N } }, vertexShader: vert, fragmentShader: 'uniform sampler2D tex; uniform float w; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tex, vUv).rgb * w, 1.0); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true }));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.45, 1.35);
const grade = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: acc.texture } }, vertexShader: vert, depthTest: false, fragmentShader: `uniform sampler2D tex; varying vec2 vUv; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); } vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main() { vec2 d = vUv - 0.5; float ca = dot(d, d) * 0.004; vec3 c = vec3(texture2D(tex, vUv + d * ca).r, texture2D(tex, vUv).g, texture2D(tex, vUv - d * ca).b); c = aces(c); c *= mix(1.0, 0.62, smoothstep(0.3, 0.95, length(d * vec2(1.0, 0.9)) * 1.3)); c = srgb(c); c += (h(vUv * 1000.0) - 0.5) * 0.02; gl_FragColor = vec4(c, 1.0); }` }));
function render(pos, tgt, lens, kp, kt) {
  const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(); f.subVectors(tgt, pos).normalize(); r.crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(); u.crossVectors(r, f); key.target.position.copy(kt);
  R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear();
  for (let k = 0; k < N; k++) { const a = halton(k + 1, 2) * 6.2832, q = Math.sqrt(halton(k + 1, 3)) * lens; cam.position.copy(pos).addScaledVector(r, Math.cos(a) * q).addScaledVector(u, Math.sin(a) * q); cam.lookAt(tgt); key.position.set(kp.x + (halton(k + 1, 5) - 0.5) * 0.5, kp.y, kp.z + (halton(k + 1, 7) - 0.5) * 0.5);
    R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(acc); R.autoClear = false; addQ.render(R); R.autoClear = true; }
  bloom.render(R, acc, acc, 0, false); R.setRenderTarget(null); grade.render(R);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z), out = document.getElementById('o'), oc = out.getContext('2d');
if (view === 'line') {
  for (const h of hosts) { drawHost(h.cv.getContext('2d'), h.id, LINE[h.id]); h.t.needsUpdate = true; }
  out.width = W; out.height = H; render(V(0, 1.6, 6.6), V(0, 1.3, 0.05), 0.035, V(-2.2, 4.4, 5.2), V(0, 0.9, 0)); oc.drawImage(stage, 0, 0);
} else {
  const g = 24, w = 900, hh = 1600; out.width = w * 5 + g * 6; out.height = hh + g * 2; oc.fillStyle = '#14100e'; oc.fillRect(0, 0, out.width, out.height);
  const caps = { leo: [['SO', 'HOW'], 1], ada: [['WATCH', 'THIS'], 1], watt: [['12', 'TONS?!'], 1], pivot: [['HERE\'S', 'WHY'], 1], nova: [['GEARS', 'DO IT'], 0] }, cx = { leo: -1.75, ada: -0.9, watt: 0, pivot: 1.5, nova: 2.3 };
  ids.forEach((id, i) => { hosts.forEach((h) => { h.m.visible = h.id === id; }); const h = hosts[i], x = cx[id]; h.m.position.x = x; h.m.position.z = -0.3; drawHost(h.cv.getContext('2d'), id, CLOSE[id]); h.t.needsUpdate = true; const sx = [0.35, -0.3, 0.2, -0.35, 0.3][i], p = V(x + sx, 1.32, 3.12); h.m.rotation.y = Math.atan2(p.x - x, p.z + 0.3);
    render(p, V(x, 1.08, -0.3), 0.03, V(x - 1.6, 3.6, 3), V(x, 0.95, -0.3)); const X = g + i * (w + g); oc.drawImage(stage, X, g, w, hh);
    const [ws, y] = caps[id], z = 82; oc.font = `900 ${z}px Montserrat`; oc.textAlign = 'left'; oc.lineJoin = 'round'; const tw = oc.measureText(ws.join(' ')).width; let xx = X + (w - tw) / 2; oc.lineWidth = 17; oc.strokeStyle = '#000'; oc.strokeText(ws.join(' '), xx, g + 1225); ws.forEach((s, k) => { oc.fillStyle = k === y ? '#ffd21f' : '#fff'; oc.fillText(s, xx, g + 1225); xx += oc.measureText(s + ' ').width; }); });
}
window.__ready = true;
