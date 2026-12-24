// DR. WATT, the channel's host: flat 2D, code-drawn. A light-bulb head, a screw collar for a neck, a filament curl, blue round glasses.
// Those four never change; clothes do. drawWatt(ctx, spec, pose) paints him on a 512x1024 canvas (or any multiple of it). Pure function of its inputs.
// pose: { expr, arms, prop, gaze, gazeY, talk, lit, tilt, walk, bob, sweat, shades, hat, boardDraw, t }   lit 0..1 = his head switches on (the "I've got it" moment)
import { ARMS, drawProp } from './characters.js';      // same pose names and props as the side characters
const INK = '#17110f', X = 256, Y = 178, LW = 9, SH = 340, T = 158;
const BASE = { host: 'watt', res: 2, k: 1.205, skin: '#ffdcae', skinD: '#e9b377', hair: '#e8862a', brow: '#8a4a1c', frame: '#2f4fa8', sole: '#fff4e2', shoe: '#e2553d', pants: '#46506e' };
export const WATT = {
  watt: { ...BASE, fit: 'lab', col: '#f6f3ea', colD: '#c9ccd6', inner: '#1f9c94', innerD: '#157069' },
  wattKnit: { ...BASE, fit: 'knit', col: '#1f9c94', colD: '#157069' },
  wattBuild: { ...BASE, fit: 'vest', col: '#3a6fb0', colD: '#294f80', vest: '#ff8a1c', vestD: '#d8650a', helmet: '#ffc62e', shoe: '#8a5a30', pants: '#3b3d4c' },
  wattSuit: { ...BASE, fit: 'suit', col: '#2f4378', colD: '#1f2d55', pants: '#2f4378', tie: '#e8b030', shoe: '#2a1d18' },
  wattField: { ...BASE, fit: 'field', col: '#b99a5c', colD: '#8d7340', pants: '#8d7340', shoe: '#5a3a22', inner: '#f4ead6' },
  wattRain: { ...BASE, fit: 'rain', col: '#ffc62e', colD: '#d8941a', shoe: '#2f8a5a', pants: '#3b3d4c' },
  wattSpace: { ...BASE, fit: 'space', col: '#eef0f5', colD: '#bcc3d2', pants: '#eef0f5', shoe: '#7c879c', sole: '#e2553d', glove: '#e2553d' },
  wattPj: { ...BASE, fit: 'pj', col: '#8fc3e8', colD: '#6a9fca', pants: '#8fc3e8', shoe: '#e8604a' },
};
// ---------- helpers ----------
const path = (c, d) => new Path2D(d);
const fs = (c, p, fill, lw = LW, st = INK) => { if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = st; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
const P = (c, d, fill, lw, st) => fs(c, path(c, d), fill, lw, st);
const circ = (c, x, y, r, fill, lw = LW, st = INK) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); fs(c, p, fill, lw, st); };
const ell = (c, x, y, a, b, fill, lw = LW) => { const p = new Path2D(); p.ellipse(x, y, a, b, 0, 0, 7); fs(c, p, fill, lw); };
const clip = (c, d, fn) => { c.save(); c.clip(new Path2D(d)); fn(); c.restore(); };
const alpha = (c, a, fn) => { c.save(); c.globalAlpha = a; fn(); c.restore(); };
// ---------- limbs: thicker than sticks, flat, with a sleeve and a simple hand ----------
const A = { think: [[48, -42], [78, -140]], pointL: [[48, 84], [14, 5]], present: [[14, 5], [48, 112]], presentL: [[48, 112], [14, 5]], show: [[14, 5], [36, 118]], pointer: [[48, -42], [50, 134]], board: [[62, -58], [62, -58]], hold2: [[36, -112], [36, -112]], push: [[52, 84], [52, 84]], down: [[14, 5], [14, 5]], hips: [[48, -42], [48, -42]], hipR: [[14, 5], [50, -44]], up: [[122, 166], [122, 166]], wave: [[14, 5], [82, 160]], point: [[14, 5], [48, 84]], cheeks: [[80, 205], [80, 205]], idea: [[46, -42], [72, 172]], cross: [[24, -84], [24, -84]], ears: [[84, 200], [84, 200]], shrug: [[36, 118], [36, 118]], fists: [[30, 8], [30, 8]] };
const L1 = 112, L2 = 104;
function joints(side, a) { const u = a[0] * Math.PI / 180, f = a[1] * Math.PI / 180, s0 = [X + side * 74, SH + 34], e = [s0[0] + side * L1 * Math.sin(u), s0[1] + L1 * Math.cos(u)]; return [s0, e, [e[0] + side * L2 * Math.sin(f), e[1] + L2 * Math.cos(f)]]; }
function angles(p) {   // the pose, plus the moving ones: wave, up, clap, dance
  const t = p.t || 0, n = p.arms || 'down', a = (A[n] || ARMS[n] || A.down).map((v) => [...v]);
  if (n === 'wave') a[1][1] += 18 * Math.sin(t * 12); if (n === 'up') { a[0][1] += 14 * Math.sin(t * 11); a[1][1] -= 14 * Math.sin(t * 11); }
  if (n === 'clap') { const w = 12 * Math.abs(Math.sin(t * 13)); a[0][1] += w; a[1][1] += w; } if (n === 'dance') { a[1][1] += 28 * Math.sin(t * 9); a[0][1] += 18 * Math.sin(t * 9); }
  return a;
}
function arm(c, s, side, a, finger) {
  const [s0, e, h] = joints(side, a);
  const seg = (p, q, w, col) => { const g = new Path2D(); g.moveTo(...p); g.lineTo(...q); c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke(g); };
  const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const long = s.fit !== 'dress', cuff = long ? mix(e, h, 0.72) : mix(s0, e, 0.62);
  const all = new Path2D(); all.moveTo(...s0); all.lineTo(...e); all.lineTo(...h); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 38; c.strokeStyle = INK; c.stroke(all); c.lineWidth = 23; c.strokeStyle = s.glove || s.skin; c.stroke(all);
  if (long) { const g = new Path2D(); g.moveTo(...s0); g.lineTo(...e); g.lineTo(...cuff); c.lineWidth = 50; c.strokeStyle = INK; c.stroke(g); c.lineWidth = 34; c.strokeStyle = s.col; c.stroke(g); }
  else { seg(s0, cuff, 56, INK); seg(s0, cuff, 40, s.col); }
  const d = Math.atan2(h[1] - e[1], h[0] - e[0]);
  c.save(); c.translate(...h); c.rotate(d);
  if (finger) { P(c, 'M 6 0 L 46 0', null, 28); P(c, 'M 6 0 L 46 0', null, 13, s.glove || s.skin); }
  P(c, `M 0 ${side * -8} L 16 ${side * -27}`, null, 27); circ(c, 6, 0, 24, s.glove || s.skin, 8); P(c, `M 2 ${side * -8} L 16 ${side * -26}`, null, 12, s.glove || s.skin);
  c.restore();
}
function trousers(c, s, p, H) {
  const st = p.walk ? Math.sin((p.t || 0) * 11) * 26 : 0, up = p.walk ? Math.cos((p.t || 0) * 11) * 16 : 0;
  for (const d of [-1, 1]) { const x = (v) => X + d * v, l = -Math.max(0, d * up), q = (v) => x(v) - st, hip = `M ${x(4)} ${H - 14} L ${x(92)} ${H - 14} L ${q(84)} ${944 + l} L ${q(20)} ${944 + l} Z`; P(c, hip, s.pants); if (s.fit === 'pj') clip(c, hip, () => { for (let i = 0; i < 6; i++) circ(c, x(24 + 44 * (i % 2)), H + 30 + i * 48, 7, '#fff', 0); });
    P(c, `M ${q(20)} ${922 + l} L ${q(85)} ${922 + l}`, null, 6); P(c, `M ${q(14)} ${984 + l} L ${q(14)} ${948 + l} Q ${q(40)} ${930 + l} ${q(76)} ${942 + l} Q ${q(122)} ${954 + l} ${q(122)} ${984 + l} Z`, s.shoe, 8); if (s.fit !== 'suit') P(c, `M ${q(14)} ${976 + l} L ${q(120)} ${976 + l}`, null, 10, s.sole); P(c, `M ${q(14)} ${985 + l} L ${q(122)} ${985 + l}`, null, 7); }
}
// ---------- faces ----------
const E = {   // brow: [left, right, middle] of his one eyebrow. lid: how closed. slide: her glasses drop. m: mouth, eye: eye shape
  neutral: { m: 'smile' }, happy: { m: 'laugh', brow: [-14, -14, -24] }, laugh: { m: 'laugh', eye: 'arc', brow: [-14, -14, -24] }, grin: { m: 'grin', brow: [-6, -26, -16] }, fake: { m: 'grin', lid: 0.36, brow: [-34, -34, -40] },
  smug: { m: 'smirk', brow: [6, -46, 0], lid: 0.42 }, sly: { m: 'smirk', brow: [16, -44, 6], lid: 0.46, mad: 0.6 }, judge: { m: 'flat', lid: 0.32, slide: 1, brow: [8, 8, 8] }, bored: { m: 'flat', lid: 0.5, slide: 1, brow: [8, 8, 8] },
  shock: { m: 'o', eye: 'wide', brow: [-40, -40, -52] }, full0: { m: 'tiny', eye: 'wide', brow: [-30, -30, -38] }, scream: { m: 'scream', eye: 'cross', brow: [-14, -14, -46] },
  angry: { m: 'teeth', brow: [-12, -12, 26], lid: 0.2, mad: 1 }, squint: { m: 'flat', lid: 0.56, mad: 0.4, brow: [14, -16, 8] }, twitch: { m: 'grin', lid: 0.3, tw: 1, brow: [2, -40, 0] },
  sad: { m: 'frown', lid: 0.18, mad: -1, brow: [14, 14, -30] }, awkward: { m: 'wavy', brow: [2, 2, -22] }, confused: { m: 'wavy', brow: [14, -44, -4], odd: 1 }, yuck: { m: 'tongue', eye: 'cross', brow: [6, 6, 16] },
  tired: { m: 'flat', lid: 0.58, bags: 1, brow: [16, 16, 0] }, yawn: { m: 'o', eye: 'shut', bags: 1, brow: [-4, -4, -26] }, full: { m: 'stuffed', eye: 'wide', brow: [-16, -16, -24] },
};
function mouth(c, s, m, x, y, w, open = 0) {
  if (open > 0.04 && ['smile', 'smirk', 'flat', 'frown', 'wavy', 'tiny'].includes(m)) {   // talking: a soft open shape that keeps the mood
    const k = { smile: -8, smirk: -4, frown: 9, wavy: 2, flat: 0, tiny: 0 }[m], q = w * (0.44 + 0.12 * open), hh = 12 + 30 * open, tilt = m === 'smirk' ? -8 : 0, d = `M ${x - q} ${y + k - tilt} Q ${x} ${y - 2 - k * 0.6} ${x + q} ${y + k + tilt} Q ${x + q * 0.8} ${y + hh} ${x} ${y + hh} Q ${x - q * 0.8} ${y + hh} ${x - q} ${y + k - tilt} Z`;
    P(c, d, '#4a1218', 0); clip(c, d, () => { ell(c, x, y + hh, q * 0.6, 11, '#f0686e', 0); if (open > 0.4) P(c, `M ${x - q} ${y - 14} H ${x + q} V ${y + 5} H ${x - q} Z`, '#fff', 0); }); P(c, d, null, 8, s.duo === 'her' ? '#8f1742' : INK); return; }

  const dark = '#4a1218', her = s.duo === 'her', lip = her ? '#8f1742' : INK;
  if (m === 'laugh') { const d = `M ${x - w} ${y - 14} Q ${x} ${y + 2} ${x + w} ${y - 14} Q ${x + w * 0.86} ${y + 52} ${x} ${y + 54} Q ${x - w * 0.86} ${y + 52} ${x - w} ${y - 14} Z`; P(c, d, dark, 0); clip(c, d, () => { circ(c, x, y + 56, 30, '#f0686e', 0); P(c, `M ${x - w} ${y - 24} L ${x + w} ${y - 24} L ${x + w} ${y + 4} Q ${x} ${y + 18} ${x - w} ${y + 4} Z`, '#fff', 0); if (0) P(c, `M ${x - 4} ${y - 14} L ${x + 5} ${y - 14} L ${x + 5} ${y + 20} L ${x - 4} ${y + 20} Z`, dark, 0); }); P(c, d, null, 8, lip); }
  if (m === 'smile') P(c, `M ${x - w * 0.7} ${y} Q ${x} ${y + 30} ${x + w * 0.7} ${y}`, null, 9, lip);
  if (m === 'grin') { const d = `M ${x - w} ${y - 10} Q ${x} ${y + 8} ${x + w} ${y - 16} Q ${x + w * 0.8} ${y + 36} ${x} ${y + 38} Q ${x - w * 0.8} ${y + 36} ${x - w} ${y - 10} Z`; P(c, d, '#fff', 0); clip(c, d, () => { if (open > 0.04) ell(c, x, y + 18, w * 0.55, 15 * open, dark, 0); else P(c, `M ${x - w} ${y + 12} Q ${x} ${y + 24} ${x + w} ${y + 8}`, null, 5); if (0) P(c, `M ${x} ${y - 10} V ${y + 14}`, null, 8, dark); }); P(c, d, null, 8, lip); }
  if (m === 'frown') P(c, `M ${x - w * 0.6} ${y + 20} Q ${x} ${y - 14} ${x + w * 0.6} ${y + 20}`, null, 9, lip);
  if (m === 'tiny') P(c, `M ${x - 13} ${y + 8} H ${x + 13}`, null, 10, lip);
  if (m === 'wavy') P(c, `M ${x - w * 0.7} ${y + 8} q ${w * 0.18} -16 ${w * 0.35} 0 t ${w * 0.35} 0 t ${w * 0.35} 0 t ${w * 0.35} -4`, null, 9, lip);
  if (m === 'scream') { const d = `M ${x - w * 0.8} ${y - 22} Q ${x} ${y - 34} ${x + w * 0.8} ${y - 22} Q ${x + w} ${y + 40} ${x} ${y + 44} Q ${x - w} ${y + 40} ${x - w * 0.8} ${y - 22} Z`; P(c, d, dark, 0); clip(c, d, () => { circ(c, x, y + 46, 27, '#f0686e', 0); P(c, `M ${x - w} ${y - 40} H ${x + w} V ${y - 13} H ${x - w} Z`, '#fff', 0); }); P(c, d, null, 8, lip); }
  if (m === 'tongue') { P(c, `M ${x - 4} ${y + 6} L ${x + 26} ${y + 4} V ${y + 32} Q ${x + 11} ${y + 50} ${x - 4} ${y + 32} Z`, '#f0686e', 7); P(c, `M ${x - w * 0.7} ${y + 12} q ${w * 0.35} -18 ${w * 0.7} -4 t ${w * 0.7} -4`, null, 9, lip); }
  if (m === 'stuffed') { for (const d of [-1, 1]) { ell(c, x + d * 60, y - (her ? 14 : 2), her ? 31 : 36, her ? 28 : 32, s.skin, 8); } P(c, `M ${x - 15} ${y + 8} Q ${x} ${y} ${x + 15} ${y + 8}`, null, 9, lip); }
  if (m === 'smirk') { P(c, `M ${x - w * 0.6} ${y + 10} Q ${x + 10} ${y + 26} ${x + w * 0.85} ${y - 14}`, null, 9, lip); P(c, `M ${x + w * 0.78} ${y - 24} L ${x + w} ${y - 6}`, null, 7); }
  if (m === 'flat') P(c, `M ${x - w * 0.5} ${y + 12} Q ${x} ${y + 2} ${x + w * 0.5} ${y + 8}`, null, 10, lip);
  if (m === 'o') { ell(c, x, y + 18, 25, 34, dark, 8); clip(c, `M ${x - 30} ${y + 26} h 60 v 40 h -60 Z`, () => ell(c, x, y + 42, 16, 12, '#f0686e', 0)); }
  if (m === 'teeth') { const d = `M ${x - w * 0.9} ${y + 26} Q ${x - w} ${y - 8} ${x} ${y - 10} Q ${x + w} ${y - 8} ${x + w * 0.9} ${y + 26} Q ${x} ${y + 12} ${x - w * 0.9} ${y + 26} Z`; P(c, d, '#fff', 0); clip(c, d, () => { for (let i = -2; i <= 2; i++) P(c, `M ${x + i * w * 0.36} ${y - 14} v 44`, null, 5); }); P(c, d, null, 8, lip); }
}
function eyes(c, s, e, p, ex, ey, rx, ry) {
  const gx = (p.gaze || 0) * rx * 0.42, gy = (p.gazeY || 0) * ry * 0.4, wide = e.eye === 'wide', K = wide ? 1.14 : 1, t = p.t || 0, blink = !wide && Math.floor((t + (p.blinkSeed || 0)) * 10) % 37 === 0;
  for (const d of [-1, 1]) { const x = X + d * ex, lp = new Path2D();
    if (e.eye === 'arc') { P(c, `M ${x - rx * 0.8} ${ey + 14} Q ${x} ${ey - 30} ${x + rx * 0.8} ${ey + 14}`, null, 11); continue; }
    if (e.eye === 'cross') { P(c, `M ${x + d * 22} ${ey - 20} L ${x - d * 16} ${ey} L ${x + d * 22} ${ey + 20}`, null, 11); continue; }
    if (e.bags) alpha(c, 0.6, () => ell(c, x, ey + 14, rx * 0.95, ry * 0.95, '#8a5a86', 0));
    const sm = e.odd && d > 0 ? 0.76 : 1; lp.ellipse(x, ey, rx * K * sm, ry * K * sm, 0, 0, 7); fs(c, lp, '#fff', 0); c.save(); c.clip(lp);
    const lid = blink || e.eye === 'shut' ? 1.1 : (e.lid || 0) + (e.tw && d > 0 ? 0.24 + 0.14 * Math.sin(t * 38) : 0), px = x + gx - (wide ? 0 : d * 3), py = ey + gy + (e.lid ? 5 : 0);
    circ(c, px, py, wide ? 7 : 12, INK, 0); if (!wide) circ(c, px + 4, py - 5, 4, '#fff', 0);
    if (lid) { const yl = ey - ry + 2 * ry * lid, k = (e.mad || 0) * 11 * d; P(c, `M ${x - rx - 6} ${ey - ry - 12} L ${x + rx + 6} ${ey - ry - 12} L ${x + rx + 6} ${yl - k} L ${x - rx - 6} ${yl + k} Z`, s.skinD, lid > 1 ? 0 : 7); }
    c.restore(); fs(c, lp, null, 7); if (lid > 1) P(c, `M ${x - rx} ${ey + 6} Q ${x} ${ey + 24} ${x + rx} ${ey + 6}`, null, 8); }
}
// ---------- bodies: drawn round (0,0) = head centre ----------
const both = (fn) => { fn(-1); fn(1); };
function gear(c, x, y, r, n, fill, dark) { const p = new Path2D(); for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * 6.2832, q = i % 4 < 2 ? r : r * 0.78; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); P(c, p, fill, 8); circ(c, x, y, r * 0.5, null, 6, dark); circ(c, x, y, r * 0.24, '#5a4030', 7); }
const torso = (H, w = 104) => `M -58 ${T} Q -108 ${T + 8} -108 ${T + 62} L ${-w} ${H} Q 0 ${H + 14} ${w} ${H} L 108 ${T + 62} Q 108 ${T + 8} 58 ${T} Z`;
const shaded = (c, b, s, H, fn, col = s.col, dk = s.colD) => { P(c, b, col); clip(c, b, () => { fn && fn(); alpha(c, 0.5, () => P(c, `M 62 ${T - 10} Q 44 ${T + 164} 78 ${H + 30} L 150 ${H + 30} L 150 ${T} Z`, dk, 0)); }); P(c, b, null); };
const zig = (c, y, col) => { let z = `M -120 ${y}`; for (let i = 0; i < 12; i++) z += ` l 20 ${i % 2 ? 16 : -16}`; P(c, z, null, 8, col); };
function coat(c, s, H, flare, gap, lapel) {
  both((d) => { const f = `M ${d * 40} ${T - 4} Q ${d * 108} ${T + 6} ${d * 109} ${T + 62} L ${d * flare} ${H} Q ${d * 70} ${H + 12} ${d * (gap + 6)} ${H + 6} L ${d * gap} ${T + 170} Z`; P(c, f, s.col); clip(c, f, () => alpha(c, 0.6, () => P(c, d > 0 ? `M 74 ${T} Q 66 ${T + 200} 88 ${H + 20} H 180 V ${T} Z` : `M -38 ${T + 160} L -${gap + 14} ${H + 20} H 0 V ${T + 100} Z`, s.colD, 0))); P(c, f, null);
    P(c, `M ${d * 42} ${T - 6} L ${d * 78} ${T + 8} L ${d * 74} ${T + 72} L ${d * 58} ${T + 76} L ${d * 64} ${T + 96} L ${d * gap} ${T + 176} Z`, lapel, 7); P(c, `M ${d * 58} ${T + 236} L ${d * 98} ${T + 230}`, null, 8); });
}
const BODY = {
  lab(c, s) { shaded(c, torso(480, 98), { col: s.inner, colD: s.innerD }, 480, () => { zig(c, T + 150, s.innerD); zig(c, T + 194, '#ffd45a'); zig(c, T + 238, s.innerD); }); coat(c, s, 640, 138, 40, '#e4e4ea');
    P(c, `M 60 ${T + 116} h 40 v 44 h -40 Z`, '#e4e4ea', 6); for (const [x, k] of [[70, '#e2553d'], [84, '#2f6fe0']]) { P(c, `M ${x} ${T + 118} V ${T + 98}`, null, 12); P(c, `M ${x} ${T + 118} V ${T + 98}`, null, 5, k); } },
  knit(c, s) { shaded(c, torso(474), s, 474, () => { zig(c, T + 130, s.colD); zig(c, T + 174, '#ffd45a'); zig(c, T + 218, s.colD); }); P(c, 'M -106 448 Q 0 464 106 448', null, 6); },
  vest(c, s) { shaded(c, torso(474), s, 474); P(c, `M -40 ${T} L 0 ${T + 70} L 40 ${T} Z`, '#fff4e2', 7); both((d) => { const v = `M ${d * 44} ${T - 4} Q ${d * 96} ${T + 4} ${d * 109} ${T + 62} L ${d * 105} 480 Q ${d * 60} 490 ${d * 8} 490 L ${d * 8} ${T + 96} Z`; P(c, v, s.vest); clip(c, v, () => { if (d > 0) alpha(c, 0.6, () => P(c, `M 80 ${T} V 500 H 130 V ${T} Z`, s.vestD, 0)); P(c, `M ${d * 64} ${T - 10} V 500 M 0 ${T + 214} H ${d * 130}`, null, 28); P(c, `M ${d * 64} ${T - 10} V 500 M 0 ${T + 214} H ${d * 130}`, null, 18, '#f4f3d8'); }); P(c, v, null); }); },
  suit(c, s) { shaded(c, torso(498, 106), s, 498); P(c, `M -46 ${T} L 46 ${T} L 0 ${T + 176} Z`, '#fdfaf4', 7); P(c, `M 0 ${T + 176} V 502`, null, 7); circ(c, 15, T + 224, 7, INK, 0); P(c, `M -14 ${T + 36} L 14 ${T + 36} L 8 ${T + 58} L 19 ${T + 134} L 0 ${T + 158} L -19 ${T + 134} L -8 ${T + 58} Z`, s.tie, 6); both((d) => P(c, `M ${d * 42} ${T - 4} L ${d * 74} ${T + 8} L ${d * 62} ${T + 84} L ${d * 44} ${T + 92} L 0 ${T + 178} Z`, s.colD, 7)); },
  field(c, s) { shaded(c, torso(490, 106), s, 490); P(c, `M -38 ${T} L 0 ${T + 90} L 38 ${T} Z`, s.inner, 7); P(c, `M 0 ${T + 90} V 492`, null, 7); both((d) => { P(c, `M ${d * 34} ${T - 8} L ${d * 72} ${T + 6} L ${d * 50} ${T + 70} L 0 ${T + 88} Z`, s.colD, 7); P(c, `M ${d * 24} ${T + 112} H ${d * 84} V ${T + 166} H ${d * 24} Z M ${d * 24} ${T + 130} H ${d * 84}`, s.colD, 6); P(c, `M ${d * 26} ${T + 238} H ${d * 90} V ${T + 306} H ${d * 26} Z M ${d * 26} ${T + 258} H ${d * 90}`, s.colD, 6); }); P(c, `M -108 ${T + 208} Q 0 ${T + 222} 108 ${T + 208}`, null, 28); P(c, `M -106 ${T + 208} Q 0 ${T + 222} 106 ${T + 208}`, null, 15, '#6a4426'); P(c, `M -15 ${T + 200} h 30 v 28 h -30 Z`, '#ffd45a', 6); },
  rain(c, s) { const b = `M -58 ${T} Q -108 ${T + 8} -110 ${T + 62} L -142 610 Q 0 632 142 610 L 110 ${T + 62} Q 108 ${T + 8} 58 ${T} Z`; shaded(c, b, s, 610, () => alpha(c, 0.55, () => P(c, 'M 78 480 L 104 640 H 180 V 480 Z', s.colD, 0))); P(c, `M 0 ${T + 60} V 620`, null, 7); for (let i = 0; i < 4; i++) { P(c, `M -18 ${T + 100 + i * 84} H 18`, null, 18); P(c, `M -18 ${T + 100 + i * 84} H 18`, null, 8, '#8a5a30'); } both((d) => P(c, `M ${d * 50} ${T + 250} L ${d * 112} ${T + 244} L ${d * 118} ${T + 274} L ${d * 54} ${T + 280} Z`, s.colD, 6)); P(c, `M -84 ${T + 18} Q 0 ${T - 30} 84 ${T + 18} Q 40 ${T + 74} 0 ${T + 76} Q -40 ${T + 74} -84 ${T + 18} Z`, s.colD, 8); },
  space(c, s) { P(c, `M -96 ${T + 10} H 96 V ${T + 230} H -96 Z`, '#8a94a8', 8); shaded(c, torso(482, 110), s, 482); both((d) => P(c, `M ${d * 58} ${T + 4} Q ${d * 52} ${T + 110} ${d * 64} ${T + 180}`, null, 6, s.colD)); P(c, `M -52 ${T + 84} H 52 V ${T + 172} H -52 Z`, '#5a657c', 8); for (const [x, y, k] of [[-30, 106, '#e2553d'], [0, 106, '#ffd45a'], [30, 106, '#46c27a']]) circ(c, x, T + y, 10, k, 5); P(c, `M -34 ${T + 146} H 34`, null, 18); P(c, `M -34 ${T + 146} H 10`, null, 8, '#8fe4ee'); P(c, 'M -108 446 Q 0 462 108 446', null, 26); P(c, 'M -106 446 Q 0 462 106 446', null, 13, '#e2553d'); },
  pj(c, s) { shaded(c, torso(474), s, 474, () => { for (let i = 0; i < 18; i++) circ(c, -88 + (i % 4) * 58 + (Math.floor(i / 4) % 2) * 28, T + 70 + Math.floor(i / 4) * 54, 7, '#fff', 0); }); P(c, `M 0 ${T + 60} V 478`, null, 6); for (let i = 0; i < 4; i++) circ(c, 0, T + 94 + i * 56, 7, '#fff', 5); both((d) => P(c, `M ${d * 34} ${T - 8} L ${d * 66} ${T + 6} L ${d * 46} ${T + 60} L 0 ${T + 60} Z`, '#fff', 7)); },
};
const collar = (c) => { for (let i = 3; i >= 0; i--) { const w = 66, y = 134 + i * 17; P(c, `M ${-w} ${y} L ${w} ${y - 5} Q ${w + 12} ${y + 3} ${w} ${y + 13} L ${-w} ${y + 18} Q ${-w - 12} ${y + 9} ${-w} ${y} Z`, '#b9c0cc', 7); P(c, `M ${-w + 10} ${y + 8} L ${-w + 44} ${y + 6}`, null, 5, '#f4f7fb'); } };
// ---------- the head ----------
const BULB = 'M 0 -188 C 108 -188 162 -118 158 -46 C 154 30 96 56 78 116 Q 72 148 44 150 L -44 150 Q -72 148 -78 116 C -96 56 -154 30 -158 -46 C -162 -118 -108 -188 0 -188 Z';
const CURL = 'M -4 -184 C -8 -214 -44 -212 -38 -236 C -32 -256 0 -250 0 -226 C 0 -204 34 -206 38 -228 C 42 -250 74 -248 72 -224';
function rays(c, k, t) { if (k < 0.05) return; for (let i = 0; i < 9; i++) { const a = -3.55 + i / 8 * 3.96; if (i === 4) continue; const w = 0.5 + 0.5 * Math.sin(t * 9 + i * 2), r0 = 192 + 8 * w, r1 = r0 + (30 + 16 * w) * k, l = `M ${Math.cos(a) * r0} ${-52 + Math.sin(a) * r0} L ${Math.cos(a) * r1} ${-52 + Math.sin(a) * r1}`; P(c, l, null, 26); P(c, l, null, 13, '#ffd83a'); } }
function head(c, s, p, e) {      // back to front: rays, curl, ears, bulb, hat; the face follows in page coordinates
  const lit = p.lit || 0; rays(c, lit, p.t || 0);
  c.save(); if (s.helmet && !p.noHat) c.translate(0, -40); P(c, CURL, null, 22); P(c, CURL, null, 9, lit > 0.3 ? '#fff3a0' : '#ff9d2e'); c.restore();      // the curl pokes through a hard hat
  both((d) => { ell(c, d * 140, 18, 23, 30, s.skin, 8); P(c, `M ${d * 136} 6 Q ${d * 152} 14 ${d * 140} 30`, null, 5, s.skinD); }); P(c, BULB, s.skin);
  clip(c, BULB, () => { const g = c.createRadialGradient(-40, -110, 10, -10, -70, 190); g.addColorStop(0, 'rgba(255,250,214,0.95)'); g.addColorStop(1, 'rgba(255,238,180,0)'); P(c, 'M -170 -200 H 170 V 160 H -170 Z', g, 0); alpha(c, 0.45, () => P(c, 'M 200 -200 L 110 -170 Q 160 -20 84 46 Q 48 90 44 126 L -80 134 L -80 170 L 200 170 Z', s.skinD, 0));
    if (lit) alpha(c, lit, () => { const q = c.createRadialGradient(0, -60, 20, 0, -50, 230); q.addColorStop(0, '#fffbd0'); q.addColorStop(0.55, '#ffe45c'); q.addColorStop(1, '#ffb52e'); P(c, 'M -170 -200 H 170 V 160 H -170 Z', q, 0); });
    P(c, 'M -122 -66 Q -122 -136 -58 -160', null, 15, '#fff'); P(c, 'M -122 -40 L -122 -38', null, 15, '#fff'); }); P(c, BULB, null);
  both((d) => P(c, `M ${d * 132} 34 q ${d * 34} 4 ${d * 28} -34 q ${d * 24} 30 ${d * -4} 52 Z`, s.hair, 7));
  if (s.helmet && !p.noHat) { const h = 'M -158 -100 C -160 -196 -90 -232 0 -232 C 90 -232 160 -196 158 -100 Z'; P(c, h, s.helmet); clip(c, h, () => { alpha(c, 0.45, () => P(c, 'M 70 -240 Q 122 -170 110 -90 H 190 V -240 Z', '#c8851a', 0)); P(c, 'M -122 -128 Q -116 -186 -66 -206', null, 13, '#fff2b8'); }); P(c, h, null); P(c, 'M -30 -230 Q 0 -244 30 -230 L 34 -104 H -34 Z', s.helmet, 7); P(c, 'M -178 -104 Q 0 -126 178 -104 Q 184 -84 172 -80 Q 0 -100 -172 -80 Q -184 -84 -178 -104 Z', s.helmet, 8); }
}
function face(c, s, p, e) {
  const ey = Y - 20; eyes(c, s, e, p, 56, ey, 31, 34);
  const [l, r, m] = e.brow || [0, 0, 0], hy = s.helmet && !p.noHat ? 12 : 0; both((d) => { const k = (d < 0 ? l : r) * (hy ? 0.4 : 1), q = `M ${X + d * 26} ${ey - 71 + hy + k + (m - (d < 0 ? l : r)) * 0.55} Q ${X + d * 60} ${ey - 91 + hy + k} ${X + d * 88} ${ey - 69 + hy + k}`; P(c, q, null, 26); P(c, q, null, 13, s.brow); });
  both((d) => { const x = X + d * 58, y = Y - 18; circ(c, x, y, 50, null, 22); circ(c, x, y, 50, null, 10, s.frame); P(c, `M ${X + d * 108} ${y - 6} L ${X + d * 140} ${y - 12}`, null, 17); P(c, `M ${X + d * 108} ${y - 6} L ${X + d * 140} ${y - 12}`, null, 7, s.frame); P(c, `M ${x - 30} ${y - 16} Q ${x - 24} ${y - 30} ${x - 8} ${y - 33}`, null, 6, 'rgba(255,255,255,0.95)'); }); const b = `M ${X - 10} ${Y - 24} Q ${X} ${Y - 32} ${X + 10} ${Y - 24}`; P(c, b, null, 18); P(c, b, null, 8, s.frame);
  P(c, `M ${X - 6} ${Y + 26} Q ${X + 20} ${Y + 40} ${X + 4} ${Y + 52} Q ${X - 4} ${Y + 56} ${X - 12} ${Y + 50}`, null, 8);
  mouth(c, s, e.m, X, Y + 88, 42, talkOf(p));
}
// ---------- props he explains with (everything in characters.js drawProp works too) ----------
const rod = (c, h, a, fn) => { c.save(); c.translate(...h); c.rotate(a); fn(); c.restore(); };
const PROP = {
  pointer: (c, h) => rod(c, h, -1.15, () => { P(c, 'M -40 0 L 176 0', null, 17); P(c, 'M -40 0 L 176 0', null, 7, '#d9a45c'); circ(c, 180, 0, 11, '#e2553d', 6); }),
  wrench: (c, h) => rod(c, h, -1.7, () => { P(c, 'M -46 -10 L 100 -10 L 100 10 L -46 10 Q -58 0 -46 -10 Z', '#c3cad6', 7); P(c, 'M 92 -12 Q 104 -42 138 -38 L 120 -14 L 124 8 L 148 18 Q 122 44 96 22 Z', '#c3cad6', 7); P(c, 'M -30 -3 L 84 -3', null, 4, '#fff'); }),
  hammer: (c, h) => rod(c, h, -1.3, () => { P(c, 'M -44 -8 H 96 V 8 H -44 Z', '#c9874a', 7); P(c, 'M 84 -40 H 122 V 40 H 84 Z', '#9aa4b4', 7); }),
  chalk: (c, h) => rod(c, h, -1.0, () => P(c, 'M -8 -8 H 52 V 8 H -8 Z', '#ffffff', 6)),
  magnifier: (c, h) => rod(c, h, -1.35, () => { P(c, 'M -40 0 H 50', null, 26); P(c, 'M -40 0 H 50', null, 13, '#8a5230'); circ(c, 102, 0, 52, 'rgba(190,235,250,0.45)', 20); circ(c, 102, 0, 52, null, 9, '#ffd45a'); P(c, 'M 78 -22 Q 88 -36 106 -36', null, 8, '#fff'); }),
  bulb: (c, h) => rod(c, [h[0], h[1] - 8], 0, () => { const g = c.createRadialGradient(0, -70, 10, 0, -70, 78); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffd84a'); P(c, 'M -20 -26 C -22 -48 -46 -54 -46 -84 A 46 46 0 0 1 46 -84 C 46 -54 22 -48 20 -26 Z', g, 7); P(c, 'M -10 -30 L -16 -74 L -5 -62 L 5 -76 L 14 -62 L 10 -30', null, 5, '#e07a1c'); P(c, 'M -20 -28 H 20 V 0 H -20 Z', '#b9c0cc', 6); P(c, 'M -20 -14 H 20', null, 5); }),
  gear: (c, h, p) => { c.save(); c.translate(h[0], h[1] - 68); c.rotate((p.t || 0) * 1.4); gear(c, 0, 0, 52, 9, '#e0a63a', '#a87320'); c.restore(); },
  roll: (c, h) => rod(c, h, 0.3, () => { P(c, 'M -24 -150 L 24 -150 L 24 74 Q 0 88 -24 74 Z', '#4a86d8', 7); P(c, 'M -14 -130 V 66 M 6 -130 V 70', null, 4, '#a9ccff'); ell(c, 0, -150, 24, 12, '#dbe9ff', 7); }),
};
function board(c, p, y) { c.save(); c.translate(X, y); P(c, 'M -112 -88 H 112 V 82 H -112 Z', '#7a5230', 8); P(c, 'M -98 -74 H 98 V 68 H -98 Z', '#fbf7ec', 5); clip(c, 'M -96 -72 H 96 V 66 H -96 Z', () => { if (p.boardDraw) p.boardDraw(c, p); else { gear(c, -34, 2, 42, 8, '#8fd0ea', '#3a7fa8'); gear(c, 44, -20, 26, 7, '#ffcf52', '#b07a18'); } }); c.restore(); }   // boardDraw(c, pose): own drawing, about 190 x 138 round (0, 0)
const talkOf = (p) => (p.talk ? 0.12 + 0.88 * Math.abs(Math.sin((p.t || 0) * 17 + (p.blinkSeed || 0))) : 0);
function extras(c, s, p) {
  if (p.shades > 0) { const k = p.shades, y = Y - 20 - 90 * Math.max(0, 1 - k); c.save(); c.translate(X, y); c.scale(k * 1.12, k * 1.12); both((d) => { P(c, `M ${d * 6} -40 L ${d * 104} -44 L ${d * 100} 18 Q ${d * 60} 56 ${d * 18} 30 Z`, '#17171d', 6); P(c, `M ${d * 46} -24 L ${d * 30} 6`, null, 8, 'rgba(255,255,255,0.75)'); }); P(c, 'M -14 -28 H 14', null, 11); c.restore(); }
  if (p.sweat || p.expr === 'awkward') P(c, `M ${X - 186} ${Y - 90} Q ${X - 206} ${Y - 56} ${X - 186} ${Y - 48} Q ${X - 166} ${Y - 56} ${X - 186} ${Y - 90} Z`, '#8fd0ff', 6);
}
export function drawWatt(c, s, p = {}) {
  const Q = c.canvas.width / 512; c.setTransform(Q, 0, 0, Q, 0, 0); c.clearRect(0, 0, 512, 1024);
  const e = E[p.expr || 'neutral'] || E.neutral, bob = p.bob ? Math.sin((p.t || 0) * 6) * 5 : 0, a = angles(p), K = 0.78, n = p.arms, front = ['cheeks', 'ears', 'eat', 'cover', 'zip', 'think', 'board'].includes(n), hL = joints(-1, a[0])[2], hR = joints(1, a[1])[2], mid = [X, (hL[1] + hR[1]) / 2], two = ['card', 'bill', 'phone', 'gift'].includes(p.prop);
  c.save(); c.translate(256 * (1 - K), 975 - 988 * K + bob); c.scale(K, K);
  const page = (fn) => { c.save(); c.translate(X, Y); fn(); c.restore(); };
  const arms = () => { if (n === 'board') board(c, p, mid[1] - 50); if (two) drawProp(c, p.prop, p.prop === 'gift' ? [X, mid[1] + 26] : mid); const left = p.hand === 'L', h = left ? hL : hR; if (p.prop && !two) { if (PROP[p.prop]) { c.save(); if (left) { c.translate(2 * h[0], 0); c.scale(-1, 1); } PROP[p.prop](c, h, p); c.restore(); } else drawProp(c, p.prop, h); } arm(c, s, -1, a[0], ['pointL', 'guns'].includes(n)); arm(c, s, 1, a[1], ['idea', 'point', 'guns'].includes(n)); };
  P(c, `M ${X} ${Y + 110} V ${Y + 180}`, null, 62); trousers(c, s, p, 652); page(() => { BODY[s.fit](c, s, p); collar(c); }); if (!front) arms();
  c.save(); if (p.tilt) { c.translate(X, Y + 150); c.rotate(p.tilt); c.translate(-X, -Y - 150); } page(() => head(c, s, p, e)); face(c, s, p, e); extras(c, s, p); c.restore(); if (front) arms();
  c.restore();
}
