// Five candidates for the channel's host: flat 2D, code-drawn, same line and finish as reference/duo.
// drawHost(ctx, id, pose): head centre is (0,0), feet at y = 807. Pure function of its inputs.
const INK = '#17110f', LW = 9;
const P = (c, d, fill, lw = LW, st = INK) => { const p = typeof d === 'string' ? new Path2D(d) : d; if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = st; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
const circ = (c, x, y, r, fill, lw = LW, st = INK) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); P(c, p, fill, lw, st); };
const ell = (c, x, y, a, b, fill, lw = LW, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, rot, 0, 7); P(c, p, fill, lw); };
const clip = (c, d, fn) => { c.save(); c.clip(new Path2D(d)); fn(); c.restore(); };
const alpha = (c, a, fn) => { c.save(); c.globalAlpha = a; fn(); c.restore(); };
const both = (fn) => { fn(-1); fn(1); };
const bumps = (c, list, fill, lw = LW) => { for (const [x, y, r] of list) circ(c, x, y, r + lw / 2, INK, 0); for (const [x, y, r] of list) circ(c, x, y, r - lw / 2, fill, 0); };

export const HOSTS = {
  leo:   { name: 'LEO', skin: '#d9a074', skinD: '#b87a4c', hair: '#2b2430', hairL: '#5b4f66', col: '#b03a50', colD: '#822438', inner: '#33343f', innerD: '#23242d', pants: '#3b3d4c', shoe: '#7a4526', sole: '#e8d8b8', brow: '#2b2430', sleeve: 0.74 },
  ada:   { name: 'ADA', skin: '#8a5433', skinD: '#6a3b20', hair: '#3a2230', hairL: '#6e4458', col: '#f0703a', colD: '#c24c1c', pants: '#f0703a', shoe: '#3d3f4e', sole: '#ffc93c', brow: '#24141c', sleeve: 0, lip: '#7c1f2c' },
  watt:  { name: 'DR. WATT', skin: '#ffdcae', skinD: '#e9b377', hair: '#e8862a', col: '#f6f3ea', colD: '#c9ccd6', inner: '#1f9c94', innerD: '#157069', pants: '#46506e', shoe: '#e2553d', sole: '#fff4e2', brow: '#8a4a1c', sleeve: 0.72 },
  pivot: { name: 'PROF. PIVOT', skin: '#f2bf9c', skinD: '#d6936c', hair: '#eceaf0', hairD: '#b9b8c9', col: '#8f5e3c', colD: '#694128', inner: '#3f7d55', innerD: '#2b5a3c', pants: '#5a4a44', shoe: '#33241d', sole: null, brow: '#eceaf0', sleeve: 0.74 },
  nova:  { name: 'NOVA', skin: '#f6cfae', skinD: '#dda37b', hair: '#23233a', hairL: '#4d4f78', tip: '#1fc2bd', col: '#ffc62e', colD: '#d8941a', inner: '#f7f2e8', innerD: '#2d3a66', pants: '#2d3a66', shoe: '#d8402f', sole: '#fff4e2', brow: '#23233a', sleeve: 0.42, lip: '#8f2a3a' },
};
// ---------- props, drawn in the hand: x runs along the forearm, y across it ----------
const PROPS = {
  wrench(c) { c.rotate(-1.45); P(c, 'M -46 -10 L 100 -10 L 100 10 L -46 10 Q -58 0 -46 -10 Z', '#c3cad6', 7); P(c, 'M 92 -12 Q 104 -42 138 -38 L 120 -14 L 124 8 L 148 18 Q 122 44 96 22 Z', '#c3cad6', 7); P(c, 'M -30 -3 L 84 -3', null, 4, '#fff'); },
  pointer(c) { c.rotate(-0.5); P(c, 'M -40 0 L 190 0', null, 17); P(c, 'M -40 0 L 190 0', null, 7, '#d9a45c'); circ(c, 194, 0, 11, '#e2553d', 6); },
  pencil(c) { c.rotate(-1.2); P(c, 'M -52 -12 H 84 L 116 0 L 84 12 H -52 Z', '#ffc93c', 7); P(c, 'M 84 -12 L 116 0 L 84 12 Z', '#f6dcb4', 6); P(c, 'M 106 -4 L 118 0 L 106 4 Z', INK, 4); P(c, 'M -52 -12 H -70 V 12 H -52 Z', '#f0808a', 6); },
  bulb(c) { c.rotate(1.5708 - Math.PI); c.rotate(c.__fix || 0); },
  gear(c) { gear(c, 0, -58, 50, 9, '#e0a63a', '#a87320'); },
};
export function gear(c, x, y, r, n, fill, dark) { const p = new Path2D(); for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * 6.2832, q = i % 4 < 2 ? r : r * 0.78; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); P(c, p, fill, 8); circ(c, x, y, r * 0.5, null, 6, dark); circ(c, x, y, r * 0.24, '#5a4030', 7); }
const bulbUp = (c, x, y) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, -70, 10, 0, -70, 78); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffd84a'); P(c, 'M -20 -26 C -22 -48 -46 -54 -46 -84 A 46 46 0 0 1 46 -84 C 46 -54 22 -48 20 -26 Z', g, 7); P(c, 'M -10 -30 L -16 -74 L -5 -62 L 5 -76 L 14 -62 L 10 -30', null, 5, '#e07a1c'); P(c, 'M -20 -28 H 20 V 0 H -20 Z', '#b9c0cc', 6); P(c, 'M -20 -14 H 20', null, 5); c.restore(); };
const rollUp = (c, x, y) => { c.save(); c.translate(x, y); c.rotate(0.3); P(c, 'M -24 -150 L 24 -150 L 24 74 Q 0 88 -24 74 Z', '#4a86d8', 7); P(c, 'M -14 -130 L -14 66 M 6 -130 L 6 70', null, 4, '#a9ccff'); ell(c, 0, -150, 24, 12, '#dbe9ff', 7); P(c, 'M -8 -150 Q 0 -156 8 -150', null, 4); c.restore(); };
const tabletUp = (c, x, y) => { c.save(); c.translate(x, y); c.rotate(-0.04); c.scale(1.3, 1.3); P(c, 'M -84 -64 H 84 V 62 H -84 Z', '#7a5230', 8); P(c, 'M -72 -52 H 72 V 52 H -72 Z', '#fbf7ec', 5); gear(c, -26, 2, 32, 8, '#8fd0ea', '#3a7fa8'); gear(c, 34, -14, 20, 7, '#ffcf52', '#b07a18'); c.restore(); };
// ---------- arms ----------
const L1 = 112, L2 = 104;
const joints = (side, a) => { const u = a[0] * Math.PI / 180, f = a[1] * Math.PI / 180, s0 = [side * 74, 196], e = [s0[0] + side * L1 * Math.sin(u), s0[1] + L1 * Math.cos(u)]; return [s0, e, [e[0] + side * L2 * Math.sin(f), e[1] + L2 * Math.cos(f)]]; };
const ARMS = { down: [14, 5], hip: [48, -42], up: [70, 170], idea: [46, 172], point: [62, 100], hold: [62, -58], show: [36, 118], chin: [18, -152], out: [50, 128], roll: [30, 60] };
function line(c, pts, w, col) { const g = new Path2D(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke(g); }
function arm(c, s, side, pose, o = {}) {
  const [s0, e, h] = joints(side, ARMS[pose] || pose), mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], cuff = s.sleeve ? mix(e, h, s.sleeve) : mix(s0, e, 0.86), sl = s.sleeve ? [s0, e, cuff] : [s0, cuff];
  line(c, [s0, e, h], 38, INK); line(c, [s0, e, h], 23, s.skin); line(c, sl, 52, INK); line(c, sl, 36, s.col);
  if (s.sleeve < 0.6) { const q = s.sleeve ? mix(e, h, s.sleeve + 0.1) : mix(s0, e, 0.96), b = s.sleeve ? mix(e, h, s.sleeve - 0.06) : mix(s0, e, 0.78); c.lineCap = 'butt'; for (const [w, col, k] of [[62, INK, 0], [46, s.name === 'NOVA' ? '#fff0c0' : s.colD, 0.16]]) { const g = new Path2D(); g.moveTo(...mix(b, q, k)); g.lineTo(...mix(b, q, 1 - k)); c.lineWidth = w; c.strokeStyle = col; c.stroke(g); } }
  if (s.name === 'PROF. PIVOT') ell(c, e[0] + side * 3, e[1], 15, 19, '#c89058', 5);
  if (o.prop === 'bulb') bulbUp(c, h[0], h[1] - 8); if (o.prop === 'roll') rollUp(c, h[0], h[1]); if (o.prop === 'gear') { gear(c, h[0], h[1] - 68, 52, 9, '#e0a63a', '#a87320'); }
  c.save(); c.translate(...h); c.rotate(Math.atan2(h[1] - e[1], h[0] - e[0])); if (side < 0) c.scale(1, -1);
  if (['wrench', 'pointer', 'pencil'].includes(o.prop)) { c.save(); PROPS[o.prop](c); c.restore(); }
  if (o.finger) { P(c, 'M 6 0 L 46 0', null, 28); }
  P(c, 'M 0 -8 L 16 -27', null, 27); circ(c, 6, 0, 24, s.skin, 8); if (o.finger) P(c, 'M 6 0 L 46 0', null, 13, s.skin); P(c, 'M 2 -8 L 16 -26', null, 12, s.skin); c.restore();
}
// ---------- bodies ----------
const T = 158;
function legs(c, s, H) { both((d) => { P(c, `M ${d * 4} ${H - 24} L ${d * 92} ${H - 24} L ${d * 84} 768 L ${d * 20} 768 Z`, s.pants); clip(c, `M ${d * 4} ${H - 24} L ${d * 92} ${H - 24} L ${d * 84} 768 L ${d * 20} 768 Z`, () => alpha(c, 0.22, () => P(c, `M ${d > 0 ? 62 : -36} ${H - 30} H ${d > 0 ? 100 : 0} V 780 H ${d > 0 ? 58 : -40} Z`, '#000', 0)));
  P(c, `M ${d * 20} 744 L ${d * 85} 744`, null, 6); const f = `M ${d * 14} 806 L ${d * 14} 770 Q ${d * 40} 752 ${d * 76} 764 Q ${d * 122} 776 ${d * 122} 806 Z`; P(c, f, s.shoe, 8); if (s.sole) { P(c, `M ${d * 16} 799 L ${d * 119} 799`, null, 11, s.sole); } P(c, `M ${d * 14} 807 L ${d * 122} 807`, null, 7); P(c, `M ${d * 46} 764 L ${d * 60} 780`, null, 5, s.sole || '#fff'); }); }
const torso = (H, w = 104) => `M -58 ${T} Q -108 ${T + 8} -108 ${T + 62} L ${-w} ${H} Q 0 ${H + 14} ${w} ${H} L 108 ${T + 62} Q 108 ${T + 8} 58 ${T} Z`;
const shade = (c, d, col, H) => clip(c, d, () => alpha(c, 0.55, () => P(c, `M 62 ${T - 10} Q 44 ${T + 164} 78 ${H + 30} L 150 ${H + 30} L 150 ${T} Z`, col, 0)));
function coat(c, s, H, flare, gap) {   // open coat over an inner top: two fronts, lapels, pockets
  both((d) => { const f = `M ${d * 40} ${T - 4} Q ${d * 108} ${T + 6} ${d * 109} ${T + 62} L ${d * flare} ${H} Q ${d * 70} ${H + 12} ${d * (gap + 6)} ${H + 6} L ${d * gap} ${T + 170} Z`; P(c, f, s.col); clip(c, f, () => alpha(c, 0.6, () => P(c, d > 0 ? `M 74 ${T} Q 66 ${T + 200} 88 ${H + 20} H 180 V ${T} Z` : `M -38 ${T + 160} L -${gap + 14} ${H + 20} H 0 V ${T + 100} Z`, s.colD, 0))); P(c, f, null);
    P(c, `M ${d * 42} ${T - 6} L ${d * 78} ${T + 8} L ${d * 74} ${T + 72} L ${d * 58} ${T + 76} L ${d * 64} ${T + 96} L ${d * gap} ${T + 176} Z`, s.lapel || s.colD, 7);
    P(c, `M ${d * 58} ${T + 236} L ${d * 98} ${T + 230}`, null, 8); });
}
const BODY = {
  leo(c, s) { legs(c, s, 470); const b = torso(470, 96); P(c, b, s.inner); clip(c, b, () => { for (const x of [-24, 0, 24]) P(c, `M ${x} ${T + 40} V 490`, null, 4, s.innerD); }); P(c, 'M -48 462 H 48', null, 26); P(c, 'M -48 462 H 48', null, 12, '#8a5a34'); P(c, 'M -13 450 H 13 V 474 H -13 Z', '#ffd45a', 5); coat(c, s, 618, 134, 44); },
  leoNeck(c, s) { P(c, `M -52 112 L 52 112 L 60 ${T + 26} Q 0 ${T + 50} -60 ${T + 26} Z`, s.inner, 8); P(c, `M -56 ${T + 4} Q 0 ${T + 28} 56 ${T + 4}`, null, 6, '#565868'); },
  ada(c, s) { legs(c, s, 480); const b = torso(500, 98); P(c, b, s.col); shade(c, b, s.colD, 490); P(c, b, null);
    P(c, `M 0 ${T + 40} V 460`, null, 10); P(c, `M 0 ${T + 44} V 456`, null, 4, '#ffd45a'); P(c, `M -7 ${T + 78} h 14 v 24 h -14 Z`, '#ffd45a', 5);
    P(c, `M -40 ${T - 4} L 0 ${T + 60} L 40 ${T - 4} Z`, '#fff4e2', 7); both((d) => P(c, `M ${d * 34} ${T - 12} L ${d * 70} ${T + 4} L ${d * 48} ${T + 62} L ${d * 4} ${T + 48} Z`, s.colD, 7));
    P(c, `M 30 ${T + 104} h 52 v 54 h -52 Z`, s.colD, 6); P(c, `M 30 ${T + 118} h 52`, null, 5); P(c, `M 44 ${T + 104} V ${T + 80}`, null, 13); P(c, `M 44 ${T + 104} V ${T + 80}`, null, 5, '#7cc4ff'); P(c, `M 64 ${T + 104} V ${T + 74}`, null, 13); P(c, `M 64 ${T + 104} V ${T + 74}`, null, 5, '#ffd45a');
    P(c, 'M -106 458 Q 0 474 106 458 L 105 492 Q 0 508 -105 492 Z', '#7a4a2a', 8); P(c, 'M -22 460 H 22 V 502 H -22 Z', '#ffd45a', 7); P(c, 'M -8 472 H 8 V 490 H -8 Z', '#7a4a2a', 4);
    P(c, 'M 54 482 h 44 v 62 q -22 14 -44 0 Z', '#96603a', 7); P(c, 'M 66 484 V 452', null, 14); P(c, 'M 66 484 V 452', null, 6, '#e2553d'); P(c, 'M 84 484 V 446', null, 13); P(c, 'M 84 484 V 446', null, 5, '#c3cad6'); },
  watt(c, s) { legs(c, s, 480); const b = torso(480, 98); P(c, b, s.inner); clip(c, b, () => { for (let i = 0; i < 3; i++) P(c, `M -60 ${T + 150 + i * 44} l 20 -16 l 20 16 l 20 -16 l 20 16 l 20 -16 l 20 16`, null, 8, i === 1 ? '#ffd45a' : s.innerD); }); s.lapel = '#e4e4ea'; coat(c, s, 640, 138, 40);
    P(c, `M 60 ${T + 116} h 40 v 44 h -40 Z`, '#e4e4ea', 6); for (const [x, k] of [[70, '#e2553d'], [84, '#2f6fe0']]) { P(c, `M ${x} ${T + 118} V ${T + 98}`, null, 12); P(c, `M ${x} ${T + 118} V ${T + 98}`, null, 5, k); } },
  wattNeck(c) { for (let i = 3; i >= 0; i--) { const w = 66 - i * 0, y = 134 + i * 17; P(c, `M ${-w} ${y} L ${w} ${y - 5} Q ${w + 12} ${y + 3} ${w} ${y + 13} L ${-w} ${y + 18} Q ${-w - 12} ${y + 9} ${-w} ${y} Z`, '#b9c0cc', 7); P(c, `M ${-w + 10} ${y + 8} L ${-w + 44} ${y + 6}`, null, 5, '#f4f7fb'); } },
  pivot(c, s) { legs(c, s, 480); const b = torso(486, 100); P(c, b, s.inner); clip(c, b, () => { for (let y = T; y < 500; y += 34) for (let x = -90; x < 100; x += 34) P(c, `M ${x} ${y} l 8 8 l -8 8 l -8 -8 Z`, s.innerD, 0); }); P(c, `M 0 ${T + 160} V 494`, null, 6); for (const y of [T + 190, T + 236, T + 282]) circ(c, 0, y, 8, '#ffd45a', 5);
    P(c, `M -44 ${T - 2} L 44 ${T - 2} L 0 ${T + 150} Z`, '#fdfaf4', 7); P(c, `M 10 ${T + 236} Q 34 ${T + 290} 62 ${T + 240}`, null, 11); P(c, `M 10 ${T + 236} Q 34 ${T + 290} 62 ${T + 240}`, null, 5, '#ffd45a'); coat(c, s, 510, 116, 34);
    clip(c, `M -110 ${T} H -36 V 514 H -118 Z M 40 ${T} H 110 V 514 H 40 Z`, () => alpha(c, 0.16, () => { for (let i = 0; i < 60; i++) { const x = -112 + (i * 37) % 226, y = T + 100 + (i * 53) % 230; if (Math.abs(x) > 50) P(c, `M ${x} ${y} l 10 10`, null, 4, '#ffe2b8'); } }));
    P(c, `M 58 ${T + 116} L 100 ${T + 110} L 90 ${T + 128} L 82 ${T + 92} L 74 ${T + 112} L 66 ${T + 96} Z`, '#d63c3c', 5); },
  pivotNeck(c) { both((d) => P(c, `M 0 ${T + 24} L ${d * 58} ${T - 6} Q ${d * 68} ${T + 24} ${d * 58} ${T + 54} Z`, '#d63c3c', 7)); both((d) => P(c, `M ${d * 20} ${T + 24} L ${d * 40} ${T + 20}`, null, 5)); P(c, `M -13 ${T + 10} h 26 v 28 h -26 Z`, '#b22c2c', 6); },
  nova(c, s) { legs(c, s, 480); both((d) => { P(c, `M ${d * 16} 700 H ${d * 90} V 786 H ${d * 16} Z`, s.shoe, 8); P(c, `M ${d * 14} 806 L ${d * 14} 770 Q ${d * 70} 748 ${d * 100} 770 Q ${d * 124} 780 ${d * 122} 806 Z`, s.shoe, 8); P(c, `M ${d * 16} 799 L ${d * 119} 799`, null, 11, s.sole); P(c, `M ${d * 14} 807 L ${d * 122} 807`, null, 7); for (const y of [716, 734, 752]) P(c, `M ${d * 38} ${y} H ${d * 66}`, null, 6, s.sole); P(c, `M ${d * 20} 703 H ${d * 88}`, null, 6, '#ff8a72'); });
    const b = torso(484, 94); P(c, b, s.inner); clip(c, b, () => { for (let y = T + 50; y < 480; y += 40) P(c, `M -120 ${y} H 120`, null, 15, s.innerD); }); P(c, b, null); s.lapel = '#ffdf80'; coat(c, s, 580, 150, 42); P(c, `M -98 ${T + 100} h 42 v 40 h -42 Z`, '#ffdf80', 6); gear(c, -77, T + 119, 15, 7, '#1fc2bd', '#0f7f7c'); },
};
// ---------- faces ----------
const EX = { cool: { m: 'smile', lid: 0.22, bl: 2, br: -24 }, calm: { m: 'smile' }, smirk: { m: 'smirk', lid: 0.24, bl: 2, br: -26 }, grin: { m: 'grin', bl: -8, br: -20 }, talk: { m: 'talk', bl: -10, br: -16 }, wow: { m: 'o', wide: 1, bl: -26, br: -26 }, laugh: { m: 'laugh', bl: -14, br: -14 }, think: { m: 'flat', lid: 0.2, bl: 8, br: -28 } };
function mouth(c, s, m, x, y, w) {
  const dark = '#4a1218', lip = s.lip || INK, fill = (d, fn) => { P(c, d, dark, 0); clip(c, d, fn); P(c, d, null, 8, lip); };
  if (m === 'smile') P(c, `M ${x - w * 0.7} ${y} Q ${x} ${y + 30} ${x + w * 0.7} ${y}`, null, 9, lip);
  if (m === 'smirk') { P(c, `M ${x - w * 0.6} ${y + 8} Q ${x + 10} ${y + 26} ${x + w * 0.8} ${y - 10}`, null, 9, lip); P(c, `M ${x + w * 0.74} ${y - 20} L ${x + w * 0.96} ${y - 3}`, null, 7, lip); }
  if (m === 'flat') P(c, `M ${x - w * 0.5} ${y + 8} Q ${x} ${y + 12} ${x + w * 0.55} ${y}`, null, 9, lip);
  if (m === 'grin') { const d = `M ${x - w} ${y - 10} Q ${x} ${y + 8} ${x + w} ${y - 14} Q ${x + w * 0.8} ${y + 36} ${x} ${y + 38} Q ${x - w * 0.8} ${y + 36} ${x - w} ${y - 10} Z`; P(c, d, '#fff', 0); clip(c, d, () => P(c, `M ${x - w} ${y + 12} Q ${x} ${y + 24} ${x + w} ${y + 8}`, null, 5)); P(c, d, null, 8, lip); }
  if (m === 'laugh') fill(`M ${x - w} ${y - 14} Q ${x} ${y + 2} ${x + w} ${y - 14} Q ${x + w * 0.86} ${y + 50} ${x} ${y + 52} Q ${x - w * 0.86} ${y + 50} ${x - w} ${y - 14} Z`, () => { circ(c, x, y + 56, 28, '#f0686e', 0); P(c, `M ${x - w} ${y - 24} H ${x + w} V ${y + 3} Q ${x} ${y + 16} ${x - w} ${y + 3} Z`, '#fff', 0); });
  if (m === 'talk') fill(`M ${x - w * 0.62} ${y - 8} Q ${x} ${y + 2} ${x + w * 0.62} ${y - 12} Q ${x + w * 0.5} ${y + 34} ${x} ${y + 34} Q ${x - w * 0.5} ${y + 34} ${x - w * 0.62} ${y - 8} Z`, () => { ell(c, x, y + 36, w * 0.4, 13, '#f0686e', 0); P(c, `M ${x - w} ${y - 20} H ${x + w} V ${y + 4} H ${x - w} Z`, '#fff', 0); });
  if (m === 'o') { ell(c, x, y + 12, 21, 28, dark, 8); }
}
function eyes(c, s, e, p, ex, ey, rx, ry, iris) {
  both((d) => { const x = d * ex, q = e.wide ? 1.12 : 1, el = new Path2D(); el.ellipse(x, ey, rx * q, ry * q, 0, 0, 7); P(c, el, '#fff', 0); c.save(); c.clip(el);
    const px = x + (p.gaze || 0) * rx * 0.42 - d * 3, py = ey + (p.gazeY || 0) * ry * 0.4 + (e.lid ? 4 : 0); if (iris) circ(c, px, py, 17, iris, 0); circ(c, px, py, iris ? 10 : 12, INK, 0); circ(c, px + 5, py - 6, 4.5, '#fff', 0);
    if (e.lid) { const yl = ey - ry + 2 * ry * e.lid * (d > 0 ? 0.6 : 1); P(c, `M ${x - rx - 6} ${ey - ry - 12} H ${x + rx + 6} V ${yl} H ${x - rx - 6} Z`, s.skinD, 7); } c.restore(); P(c, el, null, 7); });
}
const brow = (c, s, e, ex, by, w, th, col = s.brow) => both((d) => { const k = (d > 0 ? e.br : e.bl) || 0, q = `M ${d * (ex - w)} ${by + k + 4} Q ${d * (ex + 2)} ${by + k - 15} ${d * (ex + w)} ${by + k + 7}`; if (th > 12) P(c, q, null, th + 13); P(c, q, null, th, col); });
const ears = (c, s, x, y) => both((d) => { ell(c, d * x, y, 23, 30, s.skin, 8); P(c, `M ${d * (x - 4)} ${y - 12} Q ${d * (x + 12)} ${y - 4} ${d * x} ${y + 12}`, null, 5, s.skinD); });
const headShade = (c, s, h) => { P(c, h, s.skin); clip(c, h, () => alpha(c, 0.45, () => P(c, 'M 190 -190 L 92 -190 Q 124 60 40 112 Q -40 138 -130 100 L -130 190 L 190 190 Z', s.skinD, 0))); P(c, h, null); };
const HEAD = {
  leo(c, s, p, e) {
    ears(c, s, 118, 14); const h = 'M 0 -130 C 90 -130 118 -80 117 -10 C 116 70 98 118 54 144 Q 0 166 -54 144 C -98 118 -116 70 -117 -10 C -118 -80 -90 -130 0 -130 Z'; headShade(c, s, h);
    const bd = 'M -119 -26 C -117 74 -100 124 -56 150 Q 0 176 56 150 C 100 124 117 74 119 -26 L 100 22 C 96 58 80 66 56 62 Q 28 48 0 56 Q -28 48 -56 62 C -80 66 -96 58 -100 22 Z'; P(c, bd, '#4a3634', 8); clip(c, bd, () => { alpha(c, 0.5, () => P(c, 'M 130 -40 L 84 60 Q 70 130 -20 150 L 60 190 L 150 120 Z', '#2b1e20', 0)); for (let i = 0; i < 26; i++) { const a = i / 25 * 3.0 + 0.07; P(c, `M ${Math.cos(a) * 102} ${28 + Math.sin(a) * 104} l ${Math.cos(a) * 7} 10`, null, 4, '#6e5450'); } });
    ell(c, 2, 96, 52, 30, s.skin, 6); mouth(c, s, e.m, 2, 90, 40);
    const hr = 'M -122 6 C -146 -60 -140 -128 -104 -158 C -76 -222 40 -246 106 -208 C 162 -182 158 -86 122 6 L 110 -34 C 110 -68 96 -88 66 -92 C 14 -88 -40 -100 -72 -128 C -84 -94 -106 -78 -110 -34 Z'; P(c, hr, s.hair); clip(c, hr, () => { for (const [a, b] of [[-96, -20], [-20, 90], [30, 128]]) P(c, `M ${a} ${-112} Q ${a + 10} -190 ${b + 20} -206`, null, 9, s.hairL); P(c, 'M -74 -122 C -78 -176 -30 -214 44 -226 L 84 -222 C 10 -196 -34 -166 -36 -106 Z', '#f4f0ea', 6); P(c, 'M -56 -122 Q -52 -174 10 -204', null, 4, '#b8b2bc'); }); P(c, hr, null);
    P(c, 'M 96 -44 L 158 -96', null, 23); P(c, 'M 96 -44 L 158 -96', null, 11, '#ffc93c'); P(c, 'M 158 -96 L 166 -103', null, 14, '#f0808a');   // pencil behind the ear
    eyes(c, s, e, p, 44, 0, 29, 31, '#6a8f4a'); brow(c, s, e, 45, -50, 29, 13); P(c, 'M -2 16 L -10 40 Q 0 48 12 42', null, 8);
  },
  adaBack(c, s) { const l = []; for (let i = 0; i < 17; i++) { const a = -3.75 + i / 16 * 4.35; l.push([Math.cos(a) * 146, -62 + Math.sin(a) * 134, 52 + (i % 3) * 5]); } l.push([0, -70, 160]); bumps(c, l, s.hair); for (const [x, y, r] of l.slice(0, 17)) { P(c, `M ${x - r * 0.42} ${y + 4} A ${r * 0.45} ${r * 0.45} 0 0 1 ${x + r * 0.34} ${y - r * 0.24}`, null, 9, s.hairL); }
    for (const [x, y] of [[-70, -178], [-14, -196], [40, -186], [-44, -146], [8, -156]]) P(c, `M ${x - 20} ${y + 6} A 21 21 0 0 1 ${x + 17} ${y - 10}`, null, 9, s.hairL);
    c.save(); c.translate(120, -182); c.rotate(-0.95); P(c, 'M -70 -13 H 74 V 13 H -70 Z', '#ffc93c', 8); P(c, 'M -70 0 H 74', null, 4, '#d8941a'); P(c, 'M 74 -13 H 94 V 13 H 74 Z', '#c3cad6', 7); P(c, 'M 94 -12 H 112 V 12 H 94 Z', '#f0808a', 7); c.restore(); circ(c, 74, -140, 44, s.hair, 0); P(c, 'M 52 -142 A 20 20 0 0 1 90 -152', null, 9, s.hairL); },
  ada(c, s, p, e) {
    ears(c, s, 122, 22); both((d) => { gear(c, d * 128, 66, 19, 7, '#ffd45a', '#a87320'); });
    const h = 'M 0 -128 C 88 -128 126 -78 125 -8 C 124 66 90 122 30 146 Q 0 154 -30 146 C -90 122 -124 66 -125 -8 C -126 -78 -88 -128 0 -128 Z'; headShade(c, s, h);
    clip(c, 'M -260 -300 H 260 V -52 H -260 Z', () => { const q = []; for (let i = 0; i < 8; i++) q.push([-119 + i * 34, -92 - 26 * Math.sin(i / 7 * 3.14), 28]); bumps(c, q, s.hair, 8); });
    const b = 'M -131 -44 Q 0 -128 131 -44 L 134 -78 Q 0 -166 -134 -78 Z'; P(c, b, '#ffc93c', 8); clip(c, b, () => { for (let i = -5; i < 6; i++) circ(c, i * 25, -103 + i * i * 2.0, 5, '#fff', 0); });
    alpha(c, 0.4, () => both((d) => ell(c, d * 84, 56, 20, 12, '#ff6a50', 0))); eyes(c, s, e, p, 50, 2, 31, 34, '#5a2f18'); both((d) => { for (const k of [0, 1]) P(c, `M ${d * (74 + k * 5)} ${-20 + k * 13} l ${d * 15} ${-11 + k * 6}`, null, 7); }); brow(c, s, e, 50, -47, 26, 11); P(c, 'M -13 42 Q 0 56 14 42', null, 8); mouth(c, s, e.m, 0, 86, 44);
  },
  watt(c, s, p, e) {
    P(c, 'M -4 -184 C -8 -214 -44 -212 -38 -236 C -32 -256 0 -250 0 -226 C 0 -204 34 -206 38 -228 C 42 -250 74 -248 72 -224', null, 22); P(c, 'M -4 -184 C -8 -214 -44 -212 -38 -236 C -32 -256 0 -250 0 -226 C 0 -204 34 -206 38 -228 C 42 -250 74 -248 72 -224', null, 9, '#ff9d2e');
    ears(c, s, 140, 18); const h = 'M 0 -188 C 108 -188 162 -118 158 -46 C 154 30 96 56 78 116 Q 72 148 44 150 L -44 150 Q -72 148 -78 116 C -96 56 -154 30 -158 -46 C -162 -118 -108 -188 0 -188 Z'; P(c, h, s.skin); clip(c, h, () => { const g = c.createRadialGradient(-40, -110, 10, -10, -70, 190); g.addColorStop(0, 'rgba(255,250,214,0.95)'); g.addColorStop(1, 'rgba(255,238,180,0)'); P(c, 'M -170 -200 H 170 V 160 H -170 Z', g, 0); alpha(c, 0.45, () => P(c, 'M 200 -200 L 110 -170 Q 160 -20 84 46 Q 48 90 44 126 L -80 134 L -80 170 L 200 170 Z', s.skinD, 0)); P(c, 'M -122 -66 Q -122 -136 -58 -160', null, 15, '#fff'); P(c, 'M -122 -40 L -122 -38', null, 15, '#fff'); }); P(c, h, null);
    both((d) => { P(c, `M ${d * 132} 34 q ${d * 34} 4 ${d * 28} -34 q ${d * 24} 30 ${d * -4} 52 Z`, s.hair, 7); });
    eyes(c, s, e, p, 56, -20, 31, 34); brow(c, s, e, 58, -86, 30, 13); both((d) => { circ(c, d * 58, -18, 50, null, 22); circ(c, d * 58, -18, 50, null, 10, '#2f4fa8'); P(c, `M ${d * 108} -24 L ${d * 140} -30`, null, 17); P(c, `M ${d * 108} -24 L ${d * 140} -30`, null, 7, '#2f4fa8'); P(c, `M ${d * 58 - 30} -34 Q ${d * 58 - 24} -48 ${d * 58 - 8} -51`, null, 6, 'rgba(255,255,255,0.95)'); }); P(c, 'M -10 -24 Q 0 -32 10 -24', null, 18); P(c, 'M -10 -24 Q 0 -32 10 -24', null, 8, '#2f4fa8');
    P(c, 'M -6 26 Q 20 40 4 52 Q -4 56 -12 50', null, 8); mouth(c, s, e.m, 0, 88, 42);
  },
  pivotBack(c, s) { const l = []; both((d) => { for (const [x, y, r] of [[118, -84, 40], [150, -52, 42], [166, -8, 40], [150, 34, 36], [124, 62, 26]]) l.push([d * x, y, r]); }); bumps(c, l, s.hair); for (const [x, y, r] of l) P(c, `M ${x - r * 0.4} ${y + r * 0.35} Q ${x - r * 0.4} ${y - r * 0.4} ${x + r * 0.35} ${y - r * 0.35}`, null, 7, s.hairD); },
  pivot(c, s, p, e) {
    ears(c, s, 126, 22); const h = 'M 0 -142 C 82 -142 124 -100 126 -30 C 132 30 134 78 104 116 Q 66 154 0 154 Q -66 154 -104 116 C -134 78 -132 30 -126 -30 C -124 -100 -82 -142 0 -142 Z'; headShade(c, s, h);
    const t = 'M -112 -84 C -140 -150 -92 -210 -28 -196 C 6 -232 92 -226 104 -176 C 140 -160 134 -108 112 -84 C 96 -122 64 -134 22 -126 C -22 -118 -80 -128 -112 -84 Z'; P(c, t, s.hair); clip(c, t, () => { P(c, 'M -86 -118 Q -80 -178 -20 -184 M -30 -128 Q -14 -188 44 -198 M 34 -136 Q 60 -184 100 -170', null, 8, s.hairD); }); P(c, t, null);
    for (const y of [-92, -76]) P(c, `M -34 ${y} Q 0 ${y - 9} 34 ${y}`, null, 5, s.skinD);
    alpha(c, 0.5, () => both((d) => ell(c, d * 88, 44, 24, 15, '#ff7a6a', 0))); eyes(c, s, e, p, 46, 0, 29, 31, '#4a8fd0'); both((d) => P(c, `M ${d * 28} 40 Q ${d * 48} 48 ${d * 68} 36`, null, 5, s.skinD)); brow(c, s, e, 50, -46, 34, 22);
    mouth(c, s, e.m === 'smirk' || e.m === 'smile' ? 'talk' : e.m, 0, 112, 40);
    const ms = 'M 0 62 C -22 48 -60 52 -84 82 C -104 104 -132 96 -138 70 C -156 108 -118 136 -78 124 C -44 116 -20 104 0 98 C 20 104 44 116 78 124 C 118 136 156 108 138 70 C 132 96 104 104 84 82 C 60 52 22 48 0 62 Z'; P(c, ms, s.hair, 8); clip(c, ms, () => both((d) => P(c, `M ${d * 14} 78 Q ${d * 54} 72 ${d * 88} 106 M ${d * 20} 94 Q ${d * 50} 92 ${d * 74} 112`, null, 6, s.hairD))); P(c, ms, null, 8); ell(c, 0, 42, 27, 23, '#f0a07c', 8); P(c, 'M -12 34 Q -8 28 0 28', null, 6, '#ffe0cc');
  },
  novaBack(c, s) { const q = 'M -146 120 C -186 -40 -170 -204 0 -206 C 170 -204 184 -50 150 74 L 60 84 L -60 124 Z'; P(c, q, s.hair); clip(c, q, () => P(c, 'M -220 56 L 220 18 V 160 H -220 Z', s.tip, 7)); P(c, q, null); },
  nova(c, s, p, e) {
    const h = 'M -112 -90 Q -122 -124 -60 -128 L 60 -128 Q 122 -124 116 -60 C 118 30 96 86 28 142 Q 0 160 -28 142 C -96 86 -118 30 -112 -90 Z'; headShade(c, s, h);
    alpha(c, 0.45, () => both((d) => ell(c, d * 80, 54, 21, 13, '#ff6a6a', 0))); both((d) => { for (const [x, y] of [[62, 42], [78, 50], [70, 60]]) circ(c, d * x, y, 4, '#c0714a', 0); });
    eyes(c, s, e, p, 50, 4, 30, 34, '#1fa8a4'); both((d) => P(c, `M ${d * 76} -16 l ${d * 16} -10`, null, 8)); brow(c, s, { bl: e.bl, br: Math.max(-12, e.br || 0) }, 50, -46, 24, 10); P(c, 'M -8 44 Q 4 56 12 44', null, 7); mouth(c, s, e.m, 0, 88, 40);
    const f = 'M -146 118 C -186 -40 -170 -204 0 -206 C 170 -204 184 -50 150 74 L 104 78 C 118 20 116 -30 108 -78 L 62 -72 L 54 -86 L 40 -70 L -92 -72 C -106 -10 -104 60 -88 116 Z'; P(c, f, s.hair); clip(c, f, () => { P(c, 'M -220 58 L -60 46 V 160 H -220 Z M 70 32 L 220 16 V 120 H 70 Z', s.tip, 7); P(c, 'M -138 -40 Q -136 -140 -66 -178', null, 13, s.hairL); P(c, 'M -30 -86 V -104 M 14 -84 V -102', null, 6, s.hairL); }); P(c, f, null);
    P(c, 'M -158 -92 Q 0 -168 158 -92', null, 34); P(c, 'M -158 -92 Q 0 -168 158 -92', null, 20, '#7a4a2a'); both((d) => { circ(c, d * 52, -134, 47, '#d69a34', 8); circ(c, d * 52, -134, 31, '#8fe4ee', 7); clip(c, `M ${d * 52 - 28} -134 a 28 28 0 1 0 56 0 a 28 28 0 1 0 -56 0 Z`, () => P(c, `M ${d * 52 - 26} -120 L ${d * 52 + 8} -166 M ${d * 52 - 8} -108 L ${d * 52 + 26} -154`, null, 9, '#e8fdff')); }); P(c, 'M -8 -136 H 8', null, 20); P(c, 'M -8 -136 H 8', null, 8, '#d69a34');
  },
};
export const HW = 900, HH = 1200, HCX = 450, HCY = 340;   // logical canvas; feet are at HCY + 807
export function drawHost(c, id, p = {}, k = 2) {
  const s = { ...HOSTS[id] }, e = EX[p.expr || 'calm']; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, HW * k, HH * k); c.setTransform(k, 0, 0, k, HCX * k, HCY * k);
  HEAD[id + 'Back']?.(c, s); P(c, 'M 0 110 L 0 180', null, 62); P(c, 'M 0 110 L 0 180', null, 45, s.skinD); BODY[id](c, s); BODY[id + 'Neck']?.(c, s);
  const L = p.l || 'down', R = p.r || 'hip', arms = () => { if (p.board) { const h = joints(1, ARMS[R])[2]; tabletUp(c, 0, h[1] - 50); } arm(c, s, -1, L, { prop: p.lp, finger: p.lf }); arm(c, s, 1, R, { prop: p.rp, finger: p.rf }); };
  if (p.front) { HEAD[id](c, s, p, e); arms(); } else { arms(); c.save(); if (p.tilt) c.rotate(p.tilt); HEAD[id](c, s, p, e); c.restore(); }
}
