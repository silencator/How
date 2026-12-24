"""Give a video project the channel's host, Dr. Watt: python3 host/install.py <project folder>
Copies watt.js in, hooks it into characters.js (CAST + drawChar), gives him a double-resolution canvas, a glow behind his head and a real
light in the set (pose value lit: 0..1). The story channel's pair is taken out of CAST. Safe to run twice."""
import os, shutil, sys
here, d = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
def hook(f, old, new):
    p = os.path.join(d, f); s = open(p).read()
    if new in s: return
    assert s.count(old) == 1, f'{f}: expected exactly one "{old[:60]}"'
    open(p, 'w').write(s.replace(old, new))
shutil.copy(os.path.join(here, 'watt.js'), d)
hook('characters.js', "import { hash } from './lib.js';", "import { hash } from './lib.js';\nimport { WATT, drawWatt } from './watt.js';")
hook('characters.js', 'export const CAST = { ...DUO,', 'export const CAST = { ...WATT,')
hook('characters.js', 'export function drawChar(c, s, p) {', 'export function drawChar(c, s, p) {\n  if (s.host) return drawWatt(c, s, p);')
S = 'parts/set.part.js'
hook(S, "{ width: CW, height: CH }), tex", "{ width: CW * (S.res ?? 1), height: CH * (S.res ?? 1) }), tex")
hook(S, '  const g = new THREE.Group(); g.visible = false; scene.add(g); const plane', '  if (S.host) { m.color.setRGB(0.68, 0.58, 0.55); m.emissiveIntensity = 0.12; }      // the set lights wash his pale head out otherwise\n  const g = new THREE.Group(); g.visible = false; scene.add(g); const plane')
hook(S, 'const people = {};', "const people = {};\nconst haloTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, 'rgba(255,206,96,0.8)'); g.addColorStop(0.35, 'rgba(255,196,84,0.3)'); g.addColorStop(0.55, 'rgba(255,186,76,0.1)'); g.addColorStop(0.78, 'rgba(255,180,70,0.025)'); g.addColorStop(1, 'rgba(255,170,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });\nconst wattL = new THREE.PointLight(0xffd27a, 0, 5, 1.5); scene.add(wattL);      // Dr. Watt's head lights the room")
hook(S, 'shadow, ghost: !!S.ghost };', "shadow, ghost: !!S.ghost };\n  if (S.host) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * k, 1.5 * k), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(0, h * 0.21, -0.03); q.visible = false; plane.add(q); people[id].halo = q; }")
hook('parts/shots.part.js', 'function drawPeople(t, s) {', "function drawPeople(t, s) {\n  wattL.intensity = 0; for (const id in posed) { const p = people[id], k = posed[id].lit || 0; if (!p.halo) continue; p.halo.visible = k > 0.01; p.halo.material.opacity = 0.62 * k; if (k > 0.01) { wattL.intensity = 2.2 * k; wattL.position.set(p.g.position.x, p.g.position.y + 1.5, p.g.position.z + 0.5); } }")
print('installed in', d, '- cast ids: watt, wattKnit, wattBuild, wattSuit, wattField, wattRain, wattSpace, wattPj')
