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

