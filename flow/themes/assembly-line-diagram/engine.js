// Adapted from Lemo-Opuscar styles/assembly-line-diagram/demo (MIT).
// The demo builds an SVG string per frame from global scripts (lib.js, body.js, film.js). This file is the reusable
// part of those, cut out and rewritten as one module that draws to the 2D canvas of a flow: the palettes, plate
// misregistration, shapes, text, pipes, plaques, tags, leaders, workers and small machines of lib.js; the station
// number that lights up, the moving belt and the detail fade of body.js; the camera transform and paper grain of
// film.js. Path strings are the demo's own SVG path data, drawn through Path2D. Changed on the way: the pipe
// highlight is trimmed at both ends instead of masked; plaques take Korean where the demo had Chinese; fonts are
// ones installed here. Left out: the demo's body, rooms, cargo (the sandwich), running figure, subtitles, voice, sound.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss } from '/core/lib.js';
export { clamp, lerp, seg, ss, eio, eo, ei, back, spring, hash, monotone, track } from '/core/lib.js';

// ---------- palettes: paper, ink, one ground, a body colour, three spot colours ----------
export const PALS = {
  // A night shift (the demo's): deep indigo inside the cut
  A: { paper: '#F2ECE0', paperD: '#E3D9C7', shade: '#DCCFB8', ink: '#1D2030', ground: '#24345A', groundL: '#2F4270', groundD: '#1C2A4A',
    wall: '#FBF7EE', wallD: '#EFE7D7', wallS: '#E6DCC8', blush: '#EE9F87', blushD: '#C8735C', blushL: '#F8CBBA', blushK: '#6B3A33',
    red: '#E04A2F', redD: '#AC321F', redL: '#F59A80', sun: '#F3B23A', sunD: '#C98A1E', sunL: '#FAD98E',
    teal: '#2E8D87', tealD: '#1D625E', tealL: '#A3D5CE', cream: '#FFFBF3', skin: '#F2D3BE', steel: '#4A4D5C' },
  // B daytime chart: pale body-colour ground, no large dark area
  B: { paper: '#F7F5EF', paperD: '#E6E2D8', shade: '#E3DED2', ink: '#17181F', ground: '#F4CDBE', groundL: '#EDBBA8', groundD: '#E7AF99',
    wall: '#FFFFFF', wallD: '#F1EEE8', wallS: '#E8E3DA', blush: '#E5826B', blushD: '#BF5E49', blushL: '#F6B8A6', blushK: '#5E2C26',
    red: '#E33A2B', redD: '#A9271B', redL: '#F78E7F', sun: '#FFC02E', sunD: '#D69410', sunL: '#FFE08A',
    teal: '#2F6BD0', tealD: '#1F4C98', tealL: '#A9C6F2', cream: '#FFFFFF', skin: '#F4D4C0', steel: '#4A4D5C' },
  // C wine-red ground
  C: { paper: '#F1E9DC', paperD: '#E1D5C2', shade: '#D9CAB2', ink: '#221A1E', ground: '#4A2632', groundL: '#5C3241', groundD: '#3B1E28',
    wall: '#FAF4EA', wallD: '#EEE3D2', wallS: '#E4D7C2', blush: '#E9A38C', blushD: '#C07760', blushL: '#F6CDBE', blushK: '#5E2C2A',
    red: '#D9472B', redD: '#A2321C', redL: '#F09A80', sun: '#EDA936', sunD: '#C2841C', sunL: '#F8D68E',
    teal: '#3A928B', tealD: '#26655F', tealL: '#A7D6CF', cream: '#FFF9EF', skin: '#F0D0BA', steel: '#4A4D5C' },
};
export const C = { ...PALS.A };
// misregistration (px): each colour plate is shifted as a whole; ink, paper and walls stay put
const REG = { red: [1.6, 0.8], sun: [-1.2, 1.3], teal: [1.0, -1.2], blush: [-0.8, -0.6] };
let PLATE = {};
/** Switch palette ('A', 'B', 'C') before the first frame. */
export function setPalette(name) {
  Object.assign(C, PALS[name]); PLATE = {};
  for (const k of Object.keys(C)) { const p = Object.keys(REG).find((s) => k.startsWith(s)); if (p && !PLATE[C[k]]) PLATE[C[k]] = p; }
}
setPalette('A');
const reg = (f) => REG[PLATE[f]] || [0, 0];

export const FONT = {
  en: '"Liberation Sans Narrow","Nimbus Sans Narrow",sans-serif',   // condensed, for plaques and tags
  sans: '"Liberation Sans","Nimbus Sans",sans-serif',                // small labels
  kr: '"Noto Sans KR","Noto Sans CJK KR",sans-serif',                // the short Korean line on each sign
};

// ---------- frame state ----------
let g = null, read = null;
/** Ink weight factor and camera scale of the current view. KS thins lines when the camera pulls back; below ZL 0.2 small things are not drawn. */
export let KS = 1, ZL = 1;
/** Call first in draw(): takes the context and the flow's read(), lays the paper. */
export function begin(ctx, rd = null) { g = ctx; read = rd; KS = 1; ZL = 1; g.fillStyle = C.paper; g.fillRect(0, 0, W, H); }
/** Draw the world through a camera { x, y, z }: (x, y) is the world point at the frame centre. */
export function view(cam, fn) {
  ZL = cam.z; KS = cam.z < 1 ? Math.pow(cam.z, -0.6) : Math.pow(cam.z, -0.75);
  g.save(); g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  fn();
  g.restore(); KS = 1; ZL = 1;
}
export const toScreen = (cam, x, y) => [W / 2 + (x - cam.x) * cam.z, H / 2 + (y - cam.y) * cam.z];
/** Draw fn moved, turned, scaled or faded as one group. */
export function group({ x = 0, y = 0, rot = 0, sx = 1, sy = sx, alpha = 1 } = {}, fn) {
  g.save(); g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(sx, sy); g.globalAlpha *= alpha; fn(); g.restore();
}
/** A group that fades in between two camera scales (small things appear as the camera comes close). */
export function detail(lo, hi, fn) { const o = ss(seg(ZL, lo, hi)); if (o > 0.01) group({ alpha: o }, fn); }

// ---------- shapes (d is SVG path data) ----------
const f1 = (v) => Math.round(v * 10) / 10;
export const R = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
export const E = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export const PL = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L');
const ink = (w) => { g.strokeStyle = C.ink; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
export function fillOnly(d, fill, alpha = 1) {
  const [x, y] = reg(fill);
  g.save(); g.translate(x, y); g.globalAlpha *= alpha; g.fillStyle = fill; g.fill(new Path2D(d)); g.restore();
}
/** A flat fill on its colour plate, then an ink outline of sw px (scaled by KS). fill null: outline only; sw 0: fill only. */
export function shape(d, fill, sw = 3) {
  if (fill) fillOnly(d, fill);
  if (sw) { ink(sw * KS); g.stroke(new Path2D(d)); }
}
/** An ink line that keeps its printed weight at any camera distance. */
export function line(pts, w = 3, col = C.ink, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; ink(w * KS); g.strokeStyle = col; g.stroke(new Path2D(PL(pts))); g.restore();
}
/** A line of geometric width (belts, rods): scales with the camera. */
export function gline(pts, w, col = C.ink) { ink(w); g.strokeStyle = col; g.stroke(new Path2D(PL(pts))); }
/** The flat shadow: the same shape offset down-right in one pale colour. */
export function shadow(d, dx = 18, dy = 14, col = C.shade) { g.save(); g.translate(dx, dy); g.fillStyle = col; g.fill(new Path2D(d)); g.restore(); }
export function dot(cx, cy, r, fill, sw = 0, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (sw) { ink(sw); g.stroke(); }
  g.restore();
}

// ---------- text ----------
export function tw(s, size, weight, fam) { g.save(); g.font = `${weight} ${size}px ${fam}`; const w = g.measureText(s).width; g.restore(); return w; }
/** Text on the sheet. o: fam, w (weight), fill, anchor ('start' | 'middle' | 'end'), ls, id. With an id the text is reported to the check while it is whole inside the frame. */
export function txt(x, y, s, size, o = {}) {
  if (ZL < 0.2) return;
  const fam = o.fam || FONT.en, fill = o.fill || C.ink, [rx, ry] = fill !== C.ink ? reg(fill) : [0, 0];
  g.save();
  g.font = `${o.w || 700} ${size}px ${fam}`; g.textBaseline = 'alphabetic';
  g.textAlign = o.anchor === 'middle' ? 'center' : o.anchor === 'end' ? 'right' : 'left';
  if ('letterSpacing' in g) g.letterSpacing = `${o.ls || 0}px`;
  g.fillStyle = fill; g.fillText(s, x + rx, y + ry);
  if (o.id && read && g.globalAlpha >= 0.9) {
    const m = g.measureText(s), left = g.textAlign === 'center' ? x - m.width / 2 : g.textAlign === 'right' ? x - m.width : x;
    const T = g.getTransform(), a = T.transformPoint({ x: left, y: y - m.actualBoundingBoxAscent }), b = T.transformPoint({ x: left + m.width, y: y + m.actualBoundingBoxDescent });
    if (a.x >= 0 && a.y >= 0 && b.x <= W && b.y <= H) read(o.id, s, a.x, a.y, b.x - a.x, b.y - a.y);
  }
  g.restore();
}

// ---------- pipes: ink edge, colour, highlight stripe ----------
/** Rounded polyline as path data: each corner an arc of radius r. */
export function rpoly(pts, r = 30) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [bx - (bx - ax) / l1 * rr, by - (by - ay) / l1 * rr], p2 = [bx + (cx - bx) / l2 * rr, by + (cy - by) / l2 * rr];
    d += `L${f1(p1[0])} ${f1(p1[1])}Q${bx} ${by} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const L = pts[pts.length - 1]; return d + `L${f1(L[0])} ${f1(L[1])}`;
}
// pull both ends of a polyline in by k, so the shifted highlight stays inside the pipe
function trimmed(pts, k) {
  const out = pts.map((p) => [p[0], p[1]]), n = out.length;
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) {
    const dx = out[j][0] - out[i][0], dy = out[j][1] - out[i][1], l = Math.hypot(dx, dy) || 1, q = Math.min(k, l / 2);
    out[i] = [out[i][0] + dx / l * q, out[i][1] + dy / l * q];
  }
  return out;
}
/** A pipe of width w along pts. col is its meaning for the whole flow, colL the highlight. o.r rounds the elbows, o.part (0..1) draws only the leading part. */
export function pipe(pts, w, col, colL, o = {}) {
  const r = o.r ?? 30, path = (p) => new Path2D(pts.length > 2 ? rpoly(p, r) : PL(p));
  const P = path(pts), k = w * 0.22, [rx, ry] = reg(col);
  g.save(); g.lineJoin = 'round'; g.lineCap = o.cap || 'butt';
  g.strokeStyle = C.ink; g.lineWidth = w + 6 * KS; g.stroke(P);
  g.translate(rx, ry);
  g.strokeStyle = col; g.lineWidth = w; g.stroke(P);
  g.translate(-k, -k); g.strokeStyle = colL; g.lineWidth = w * 0.18; g.stroke(path(trimmed(pts, k * 1.6)));
  g.restore();
}
export function flange(x, y, w, vertical, col = C.wallD) {
  const t = 12, L = w + 16;
  shape(vertical ? R(x - L / 2, y - t / 2, L, t, 2) : R(x - t / 2, y - L / 2, t, L, 2), col, 2.5);
}
/** A flow chevron on a pipe; rot in degrees (0 points down). */
export function chev(x, y, rot, col = C.ink, k = 1, op = 0.85) {
  group({ x, y, rot, sx: k, alpha: op }, () => { ink(4); g.strokeStyle = col; g.stroke(new Path2D('M-10 -6L0 4L10 -6')); });
}

// ---------- station numbers, plaques, tags, leaders ----------
/** A station circle. on 0: an outline, not reached yet; on 1: filled ochre. pop (0..1) is the bounce at the moment it lights. */
export function num(cx, cy, n, on = 1, pop = 0, r = 22) {
  if (ZL < 0.2) return;
  group({ x: cx, y: cy, sx: 1 + 0.28 * pop }, () => {
    shape(E(0, 0, r), on > 0.5 ? C.sun : C.cream, 2.8);
    txt(0, r * 0.42, String(n), r * 1.25, { fam: FONT.en, w: 700, anchor: 'middle', fill: on > 0.5 ? C.ink : '#8A8F9F' });
  });
}
/** A plaque: [number] MACHINE | 한글. (x, y) is its top-left; returns its width. o: n, on, pop, size, ks (Korean size), id (reports the Korean line). */
export function plaque(x, y, en, kr, o = {}) {
  if (ZL < 0.2) return 0;
  const size = o.size || 34, ks = o.ks || 34, padX = size * 0.5;
  const we = tw(en, size, 700, FONT.en) + en.length * 1.2, wk = kr ? tw(kr, ks, 700, FONT.kr) : 0;
  const h = Math.max(size, ks) * 1.42, w = padX * 2 + we + (kr ? padX * 1.5 + wk : 0);
  let x0 = x;
  if (o.n) { num(x + 22, y + h / 2, o.n, o.on ?? 1, o.pop ?? 0); x0 = x + 52; }
  shadow(R(x0, y, w, h, 3), 6, 5, o.sh || C.shade);
  shape(R(x0, y, w, h, 3), o.bg || C.cream, 2.6);
  txt(x0 + padX, y + h / 2 + size * 0.36, en, size, { fam: FONT.en, w: 700, ls: 1.2 });
  if (kr) {
    const dx = x0 + padX + we + padX * 0.75;
    line([[dx, y + 9], [dx, y + h - 9]], 2, C.ink, 0.55);
    txt(dx + padX * 0.75, y + h / 2 + ks * 0.36, kr, ks, { fam: FONT.kr, w: 700, id: o.id });
  }
  return (x0 - x) + w;
}
/** A legend tag hung over a pipe: colour chip, then the two names. Returns its width. */
export function tag(x, y, en, kr, col, o = {}) {
  if (ZL < 0.2) return 0;
  const size = o.size || 30, ks = o.ks || 34, h = 52;
  const we = tw(en, size, 700, FONT.en) + en.length * 1.2, wk = tw(kr, ks, 700, FONT.kr), w = 46 + we + 18 + wk + 18;
  shadow(R(x, y, w, h, 4), 6, 5);
  shape(R(x, y, w, h, 4), C.cream, 0);
  fillOnly(R(x, y, 34, h, 4), col); line([[x + 34, y], [x + 34, y + h]], 2.6);
  shape(R(x, y, w, h, 4), null, 2.6);
  txt(x + 46, y + h / 2 + size * 0.36, en, size, { fam: FONT.en, w: 700, ls: 1.2 });
  txt(x + 46 + we + 18, y + h / 2 + ks * 0.36, kr, ks, { fam: FONT.kr, w: 700, id: o.id });
  return w;
}
/** The right-angle leader: dot, vertical, horizontal, bold words. One per frame at most, for a moving hero. */
export function callout(px, py, ty, len, s, size = 40, o = {}) {
  dot(px, py, 6, C.ink);
  const dir = o.left ? -1 : 1;
  line([[px, py], [px, ty], [px + dir * len, ty]], 3);
  txt(px + dir * (len + 14), ty + size * 0.34, s, size, { fam: o.fam || FONT.en, w: 700, anchor: o.left ? 'end' : 'start', ls: 1, id: o.id });
}

// ---------- the worker: feet at (x, y), about 64·s tall, faceless. Arm angles: 0 hangs down, 90 right, 180 up, -90 left ----------
/** o: s, coat, cap (colour), lean, flip, walk, sit, back [a, b], front [a, b] (upper arm angle, elbow bend), prop(hand). */
export function worker(x, y, o = {}) {
  if (ZL < 0.2) return;
  const s = o.s || 1, coat = o.coat || C.cream, d2r = Math.PI / 180;
  const stroke = (d, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  const arm = (side, a, b = 0, L1 = 13, L2 = 12) => {
    const sx = side * 8, sy = -47, ex = sx + Math.sin(a * d2r) * L1, ey = sy + Math.cos(a * d2r) * L1;
    const hx = ex + Math.sin((a + b) * d2r) * L2, hy = ey + Math.cos((a + b) * d2r) * L2, d = `M${sx} ${sy}L${f1(ex)} ${f1(ey)}L${f1(hx)} ${f1(hy)}`;
    stroke(d, C.ink, 8.5); stroke(d, coat, 4.5);
    dot(hx, hy, 3.4, C.skin, 1.8);
    return [hx, hy];
  };
  const keep = KS; KS = 1;   // inside the figure every weight is its own
  group({ x, y, rot: o.lean || 0, sx: s * (o.flip ? -1 : 1), sy: s }, () => {
    const w = o.walk || 0;
    if (o.back !== undefined) arm(-1, o.back[0], o.back[1] || 0);
    if (o.sit) stroke('M-4 -24L14 -22L14 -2M4 -24L20 -22L20 -2', C.ink, 6);
    else { stroke(`M-4 -24L${-6 - w} 0M4 -24L${6 + w} 0`, C.ink, 6); stroke(`M${-9 - w} 0h7M${3 + w} 0h7`, C.ink, 4); }
    shape('M-8 -51Q0 -54 8 -51L12 -21Q0 -18 -12 -21Z', coat, 2.2);
    if (coat === C.cream) stroke('M0 -50V-22', C.ink, 1.4);
    shape(E(0, -60, 7.6), C.skin, 2.2);
    if (o.cap) shape('M-8.6 -61Q-8.4 -71 0 -71Q8.4 -71 8.6 -61Z', o.cap, 2);
    const hand = o.front !== undefined ? arm(1, o.front[0], o.front[1] || 0) : null;
    if (o.prop) o.prop(hand);
  });
  KS = keep;
}

// ---------- small machines and architecture ----------
export function gear(cx, cy, r, teeth, ang, col = C.sun) {
  let d = ''; const n = teeth * 2;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 + ang * Math.PI / 180, rr = i % 2 ? r : r * 0.82; d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr); }
  shape(d + 'Z', col, 2.6);
  shape(E(cx, cy, r * 0.42), C.wall, 2.4);
  dot(cx, cy, r * 0.12, C.ink);
}
/** A dial with a red zone; v 0..1. */
export function gauge(cx, cy, r, v) {
  shape(E(cx, cy, r), C.cream, 2.6);
  const a = (-210 + 240 * v) * Math.PI / 180, [rx, ry] = reg(C.red);
  g.save(); g.translate(rx, ry); g.beginPath(); g.arc(cx, cy, r * 0.72, -20 * Math.PI / 180, 30 * Math.PI / 180);
  g.strokeStyle = C.red; g.lineWidth = r * 0.18; g.lineCap = 'butt'; g.stroke(); g.restore();
  line([[cx, cy], [cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7]], 2.6);
  dot(cx, cy, 3, C.ink);
}
/** A pendant lamp hung from y0 down to y1; on throws a flat cone of light. */
export function lamp(x, y0, y1, on = false) {
  line([[x, y0], [x, y1 - 12]], 2);
  if (on) fillOnly(`M${x - 16} ${y1}L${x - 90} ${y1 + 200}H${x + 90}L${x + 16} ${y1}Z`, C.sunL, 0.22);
  shape(`M${x - 18} ${y1}Q${x - 18} ${y1 - 14} ${x} ${y1 - 14}Q${x + 18} ${y1 - 14} ${x + 18} ${y1}Z`, C.sun, 2.4);
  shape(E(x, y1 + 2, 5), C.sunL, 1.8);
}
/** A floor slab in the body colour with a dark lower edge and rivets. */
export function slab(x, y, w, h) {
  shape(R(x, y, w, h), C.blush, 3);
  fillOnly(R(x + 2, y + h - 9, w - 4, 7), C.blushD);
  for (let xx = x + 16; xx < x + w; xx += 44) dot(xx, y + 10, 2.6, C.ink);
}
/** A room: coloured frame, pale wall, floor strip. Returns the inside { x, y, w, h, fl } (fl is the floor line). */
export function room(x, y, w, h, frame, o = {}) {
  shadow(R(x, y, w, h), 14, 10, o.sh || C.groundD);
  shape(R(x, y, w, h), frame, 3);
  shape(R(x + 14, y + 14, w - 28, h - 28), C.wall, 2.2);
  if (o.floor !== false) shape(R(x + 14, y + h - 14 - 22, w - 28, 22), C.wallD, 2.2);
  return { x: x + 14, y: y + 14, w: w - 28, h: h - 28, fl: y + h - 14 - 22 };
}
/** A conveyor from a to b; ph (radians) turns the rollers, so the belt never stands still. */
export function belt(a, b, k = 1, ph = 0) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = 6.5 * k;
  gline([a, b], 22 * k + 6 * KS, C.ink); gline([a, b], 18 * k, C.steel);
  if (ZL < 0.2) return;
  for (let s = 8; s <= len - 6; s += 32 * k) {
    const u = s / len, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    dot(x, y, r, C.wallD, 2 * KS);
    line([[x - Math.cos(ph) * r * 0.7, y - Math.sin(ph) * r * 0.7], [x + Math.cos(ph) * r * 0.7, y + Math.sin(ph) * r * 0.7]], 1.6);
  }
}
/** An A-frame stand from the floor yfl up to ytop. */
export function trestle(x, ytop, yfl, spread = 26) {
  line([[x - spread, yfl], [x, ytop], [x + spread, yfl]], 5.5);
  line([[x - spread * 0.6, (ytop + yfl) / 2 + 8], [x + spread * 0.6, (ytop + yfl) / 2 + 8]], 3.5);
}
/** The cut-away: path d filled with the dark ground, its outline a thick wall in the body colour with ink on both sides. */
export function shell(d, wall = 56) {
  const p = new Path2D(d), [rx, ry] = reg(C.blush);
  g.save(); g.lineJoin = 'round';
  g.fillStyle = C.ground; g.fill(p);
  g.strokeStyle = C.ink; g.lineWidth = wall + 6 * KS; g.stroke(p);
  g.translate(rx, ry); g.strokeStyle = C.blush; g.lineWidth = wall; g.stroke(p);
  g.restore();
}
/** A break in the wall where goods pass: paper through the wall, an ink cap on both cut ends. */
export function hatch(x, y, w, h, col = C.paper) {
  g.fillStyle = col; g.fillRect(x, y, w, h);
  line([[x, y], [x + w, y]], 3); line([[x, y + h], [x + w, y + h]], 3);
}

// ---------- print: faint paper grain and fibres, multiplied on top of the finished frame ----------
let GRAIN = null;
function makeGrain() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data;
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < d.length; i += 4) { const v = 255 - rnd() * 34; d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 5; d[i + 3] = 255; }
  c.putImageData(im, 0, 0);
  c.globalAlpha = 0.05; c.strokeStyle = '#6B5A40';
  for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, l = 20 + rnd() * 80; c.lineWidth = 0.6 + rnd(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (rnd() - 0.5) * 4); c.stroke(); }
  return cv;
}
/** Call last in draw(). */
export function grain(alpha = 0.55) {
  GRAIN ??= makeGrain();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.globalCompositeOperation = 'multiply'; g.drawImage(GRAIN, 0, 0); g.restore();
}

// ---------- time ----------
/** 0 → 1 → 0 over d seconds from a: one stroke of a press, one pull of a lever. */
export const pulse = (t, a, d) => (t >= a && t < a + d) ? Math.sin(Math.PI * (t - a) / d) : 0;
/** Keys [[t, v], ...] with an ease inside each segment, so the value rests on every key (cargo that stops at stations). */
export function steps(keys, t, ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [a, va] = keys[i], [b, vb] = keys[i + 1]; if (t < b) return lerp(va, vb, ease(seg(t, a, b))); }
  return keys[keys.length - 1][1];
}
