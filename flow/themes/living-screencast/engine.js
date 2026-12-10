// Adapted from Lemo-Opuscar styles/living-screencast/demo (MIT).
// The demo draws to DOM and SVG, and its helpers live inside the film (film.js, main.js, clawd.js, ui.js).
// This file cuts the reusable parts out and redraws them for one 2D canvas: the recorder camera, the window on a
// wallpaper, a few interface parts, the pixel mascot with its poses, jumps and props, the cursor and the overlay pills.
// Left out: the film's interface (the Claude app), its mascot sprite (Clawd, which belongs to Anthropic; the sprite
// here is an original one on the same kind of grid), DOM measuring, motion blur, voice, captions data and sound.
import { clamp, lerp, seg, ss, eo, eio, back, hash } from '/core/lib.js';
import { W, H } from '/core/flow.js';

export const C = {
  wallA: '#E9E3D8', wallB: '#D6DCE6', menubar: 'rgba(250,249,245,.6)',
  win: '#FAF9F5', side: '#F2F0EA', field: '#FFFFFF', line: '#E3E0D6', line2: '#D5D1C5', track: '#E9E6DD',
  ink: '#1F1E1C', ink2: '#3D3B37', mute: '#85827A', faint: '#B8B3A6', ok: '#2F9E4F',
  glass: 'rgba(31,30,28,.88)', shadow: 'rgba(40,36,30,.20)',
  mascot: '#7C5CFF', mascotD: '#5A3FD0', eye: '#1D1A2B', dust: '#CFC9BC',
};
/** The mascot's hue: one saturated colour that no part of the interface uses. */
export function setMascot(body, shade = body) { C.mascot = body; C.mascotD = shade; }
export const SANS = '"Noto Sans KR"', KEYS = '"DejaVu Sans"';
export const font = (g, weight, size, fam = SANS) => { g.font = `${weight} ${size}px ${fam}`; };
const rr = (g, b, r) => { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, r); };

// ---------- camera: one take inside the screen, zoom >= 1 ----------
export const EASE = {
  eio, ss, eo, lin: (x) => clamp(x),
  whip: (x) => { x = clamp(x); return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2; },
  spring: (x) => { x = clamp(x); return 1 - Math.exp(-6 * x) * Math.cos(x * 9.5) * (1 - x); },
};
/** moves: [{ t0, d, to: [cx, cy, zoom], e }] in time order; each starts from wherever the camera is. Zoom in log space. */
export function camera(moves, t, start = [W / 2, H / 2, 1]) {
  let v = [start[0], start[1], Math.log(start[2])];
  for (const m of moves) {
    if (t <= m.t0) break;
    const p = EASE[m.e ?? 'eio']((t - m.t0) / m.d);
    v = [lerp(v[0], m.to[0], p), lerp(v[1], m.to[1], p), lerp(v[2], Math.log(m.to[2]), p)];
  }
  const z = Math.max(1, Math.exp(v[2])), hw = W / 2 / z, hh = H / 2 / z;
  // a hand on a trackpad never holds quite still; the view never leaves the monitor
  return [clamp(v[0] + Math.sin(t * 0.7) * 1.2, hw, W - hw), clamp(v[1] + Math.sin(t * 0.53 + 1) * 0.9, hh, H - hh), z];
}
let VIEW = [W / 2, H / 2, 1];
/** Enter world space. `g.restore()` leaves it; overlays are drawn after, in screen space. */
export function view(g, cam) { VIEW = cam; g.save(); g.translate(W / 2, H / 2); g.scale(cam[2], cam[2]); g.translate(-cam[0], -cam[1]); }
export const toScreen = (x, y, cam = VIEW) => [(x - cam[0]) * cam[2] + W / 2, (y - cam[1]) * cam[2] + H / 2];
/** Interface text in world space; registered with `read` while its whole box is inside the frame. Set font and fillStyle first. */
export function text(g, read, id, str, x, y) {
  g.fillText(str, x, y);
  if (!read || !id) return;
  const m = g.measureText(str), left = g.textAlign === 'center' ? x - m.width / 2 : g.textAlign === 'right' ? x - m.width : x;
  const [x0, y0] = toScreen(left, y - m.actualBoundingBoxAscent), [x1, y1] = toScreen(left + m.width, y + m.actualBoundingBoxDescent);
  if (x0 >= 0 && y0 >= 0 && x1 <= W && y1 <= H) read(id, str, x0, y0, x1 - x0, y1 - y0);
}

// ---------- the desktop and the window ----------
export function desktop(g, { menu = ['File', 'Edit', 'View', 'Window', 'Help'], app = 'App', clock = '9:41' } = {}) {
  const w = g.createLinearGradient(0, 0, W, H); w.addColorStop(0, C.wallA); w.addColorStop(1, C.wallB);
  g.fillStyle = w; g.fillRect(0, 0, W, H);
  g.fillStyle = C.menubar; g.fillRect(0, 0, W, 28);
  g.fillStyle = C.ink; g.textBaseline = 'middle'; g.textAlign = 'left';
  font(g, 700, 14); g.fillText(app, 14, 15);
  let x = 14 + g.measureText(app).width + 22; font(g, 500, 14);
  for (const m of menu) { g.fillText(m, x, 15); x += g.measureText(m).width + 22; }
  g.textAlign = 'right'; g.fillText(clock, W - 14, 15); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
/** A window floating on the wallpaper. Returns { bar, side, body }: the title bar, the sidebar (width `side`) and the content. */
export function appWindow(g, b, { title = '', side = 0, barH = 46 } = {}) {
  g.save();
  g.shadowColor = C.shadow; g.shadowBlur = 80; g.shadowOffsetY = 30; g.fillStyle = C.win; rr(g, b, 14); g.fill();
  g.restore();
  g.save(); rr(g, b, 14); g.clip();
  g.fillStyle = C.win; g.fillRect(b.x, b.y, b.w, b.h);
  if (side) { g.fillStyle = C.side; g.fillRect(b.x, b.y + barH, side, b.h - barH); g.fillStyle = C.line; g.fillRect(b.x + side, b.y + barH, 1, b.h - barH); }
  g.fillStyle = C.side; g.fillRect(b.x, b.y, b.w, barH); g.fillStyle = C.line; g.fillRect(b.x, b.y + barH, b.w, 1);
  ['#EC6A5E', '#F4BF4F', '#61C554'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(b.x + 22 + i * 20, b.y + barH / 2, 6, 0, 7); g.fill(); });
  if (title) { g.fillStyle = C.ink2; font(g, 500, 15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, b.x + b.w / 2, b.y + barH / 2 + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 1; rr(g, b, 14); g.stroke();
  return { bar: { x: b.x, y: b.y, w: b.w, h: barH }, side: { x: b.x, y: b.y + barH, w: side, h: b.h - barH }, body: { x: b.x + side, y: b.y + barH, w: b.w - side, h: b.h - barH } };
}

// ---------- interface parts (high resolution, anti-aliased) ----------
export function panel(g, b, { fill = C.field, line = C.line2, r = 12, lw = 1 } = {}) { rr(g, b, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
/** Grey bars standing for lines the viewer need not read. */
export function lines(g, x, y, widths, { h = 10, gap = 12, color = C.track } = {}) { g.fillStyle = color; widths.forEach((w, i) => { g.beginPath(); g.roundRect(x, y + i * (h + gap), w, h, h / 2); g.fill(); }); }
/** A button; `down` 0..1 pushes it in as the cursor clicks. */
export function button(g, b, label, { down = 0, fill = C.ink, color = '#fff', size = 28 } = {}) {
  const k = 1 - 0.05 * down, c = { x: b.x + b.w * (1 - k) / 2, y: b.y + b.h * (1 - k) / 2, w: b.w * k, h: b.h * k };
  rr(g, c, 10); g.fillStyle = fill; g.fill();
  g.fillStyle = color; font(g, 700, size * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
export function progress(g, b, p, { color = C.ink, track = C.track } = {}) {
  rr(g, b, b.h / 2); g.fillStyle = track; g.fill();
  if (p > 0) { rr(g, { ...b, w: Math.max(b.h, b.w * clamp(p)) }, b.h / 2); g.fillStyle = color; g.fill(); }
}
/** A status mark: an empty ring, then a filled disc with a tick popping in with p. */
export function tick(g, x, y, r, p, { color = C.ok, ring = C.line2 } = {}) {
  g.lineWidth = 2; g.strokeStyle = ring; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  if (p <= 0) return;
  const k = back(p) * r; g.fillStyle = color; g.beginPath(); g.arc(x, y, k, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 0.42 * k, y + 0.02 * k); g.lineTo(x - 0.1 * k, y + 0.32 * k); g.lineTo(x + 0.44 * k, y - 0.3 * k); g.stroke();
}
/** Gravity: the mascot stands only on the top edge of a real element. */
export const top = (b, fx = 0.5, dx = 0) => ({ x: b.x + b.w * fx + dx, y: b.y });

// ---------- the mascot: 16 x 12 square pixels, anchored at the midpoint under its feet ----------
const GW = 16, GH = 12;
/** [[col, row, kind]], kind 1 body, 2 eye. eyes n l r u d blink happy wide shut; arms down up wave tuck; legs stand walkA walkB tuck none. */
export function grid({ eyes = 'n', arms = 'down', legs = 'stand' } = {}) {
  const P = new Map(), put = (c, r, v = 1) => P.set(c + ',' + r, v);
  for (const c of [4, 5, 10, 11]) { put(c, 0); put(c, 1); }                       // ears
  for (let c = 4; c <= 11; c++) put(c, 2);
  for (let r = 3; r <= 9; r++) for (let c = 3; c <= 12; c++) put(c, r);
  if (arms === 'up') for (const r of [2, 3, 4, 5]) for (const c of [1, 2, 13, 14]) put(c, r);
  else if (arms === 'wave') { for (const r of [6, 7]) { put(1, r); put(2, r); } for (const r of [2, 3, 4, 5]) { put(13, r); put(14, r); } }
  else if (arms !== 'tuck') for (const r of [6, 7]) for (const c of [1, 2, 13, 14]) put(c, r);
  const L = { stand: [2, 2], walkA: [2, 1], walkB: [1, 2], tuck: [1, 1], none: [0, 0] }[legs];
  [[4, 5], [10, 11]].forEach((cols, i) => { for (const c of cols) for (let r = 10; r < 10 + L[i]; r++) put(c, r); });
  const two = (dc, r0, n) => [4, 5, 10, 11].flatMap((c) => Array.from({ length: n }, (_, i) => [c + dc, r0 + i]));
  const E = {
    n: two(0, 4, 2), r: two(1, 4, 2), l: two(-1, 4, 2), u: two(0, 3, 2), d: two(0, 5, 2), wide: two(0, 3, 3), blink: two(0, 5, 1),
    happy: [[4, 5], [5, 4], [6, 5], [9, 5], [10, 4], [11, 5]], shut: [[4, 5], [5, 5], [6, 5], [9, 5], [10, 5], [11, 5]],
  }[eyes];
  for (const [c, r] of E) put(c, r, 2);
  return [...P].map(([k, v]) => { const [c, r] = k.split(',').map(Number); return [c, r, v]; });
}
/** x, y: under the feet. px: side of one pixel. sq > 0 squash, < 0 stretch. flip faces left. shadow 0..1. The rest is the pose. */
export function mascot(g, { x, y, px = 7, flip = false, sq = 0, rot = 0, op = 1, shadow = 0, ...pose }) {
  if (shadow > 0) { g.fillStyle = `rgba(0,0,0,${0.16 * shadow})`; g.beginPath(); g.ellipse(x, y, 6 * px, px * 0.45, 0, 0, 7); g.fill(); }
  const sx = px * (1 + sq * 0.7), sy = px * (1 - sq);
  g.save(); g.globalAlpha *= op; g.translate(x, y);
  if (rot) { g.translate(0, -GH * sy * 0.4); g.rotate(rot); g.translate(0, GH * sy * 0.4); }
  for (let [c, r, v] of grid(pose)) {
    if (flip) c = GW - 1 - c;
    g.fillStyle = v === 2 ? C.eye : r === 9 ? C.mascotD : C.mascot;
    g.fillRect((c - GW / 2) * sx, (r - GH) * sy, sx * 1.04, sy * 1.04);
  }
  g.restore();
}
/** Centres of the sprite's pixels, for a burst or a merge. */
export function pixels(o) { const { x, y, px = 7, flip = false } = o; return grid(o).map(([c, r, v]) => ({ x: x + ((flip ? GW - 1 - c : c) - GW / 2 + 0.5) * px, y: y + (r - GH + 0.5) * px, v })); }

// ---------- props and effects on the same pixel grid ----------
export function pixart(g, rows, { x, y, px = 6, pal, op = 1 }) {
  g.save(); g.globalAlpha *= op;
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x + c * px, y + r * px, px * 1.04, px * 1.04); } }));
  g.restore();
}
export const BANG = (g, x, y, px = 6, op = 1) => pixart(g, ['.kkk.', 'kwwwk', 'kwkwk', 'kwkwk', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.', '..k..'], { x, y, px, op, pal: { w: '#fff', k: C.eye } });
export const DOTS = (g, x, y, px = 6, n = 3, op = 1) => { if (n >= 1) pixart(g, ['kk.kk.kk'.slice(0, n * 3 - 1), 'kk.kk.kk'.slice(0, n * 3 - 1)], { x, y, px, op, pal: { k: C.eye } }); };
export const PENCIL = (g, x, y, px = 6, op = 1) => pixart(g, ['......kk', '.....yyk', '....yyy.', '...yyy..', '..yyy...', '.pyy....', 'ppy.....', 'k.......'], { x, y, px, op, pal: { y: '#F2C14E', k: C.eye, p: '#E8A898' } });
export const SPARK = (g, x, y, px = 6, col = '#F2C14E', op = 1) => pixart(g, ['..y..', '..y..', 'yy.yy', '..y..', '..y..'], { x: x - 2.5 * px, y: y - 2.5 * px, px, op, pal: { y: col } });
export const HEART = (g, x, y, px = 5, op = 1) => pixart(g, ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { x: x - 3.5 * px, y: y - 3 * px, px, op, pal: { r: '#E0543A' } });
export const CHECK = (g, x, y, px = 6, op = 1) => pixart(g, ['.....g', '....gg', 'g..gg.', 'gggg..', '.gg...'], { x, y, px, op, pal: { g: C.ok } });
export const SWEAT = (g, x, y, px = 5, op = 1) => pixart(g, ['.b.', 'bbb', 'bbb', '.b.'], { x, y, px, op, pal: { b: '#7FB6E8' } });
/** Landing dust: p 0..1 spreads square puffs to both sides. */
export function dust(g, x, y, p, px = 5, n = 6, seed = 1) {
  if (p <= 0 || p >= 1) return;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, k = (i >> 1) + 1, e = 1 - (1 - p) ** 2;
    const dx = side * (18 + k * 16 + ((seed * 7 + i * 13) % 9)) * e, dy = -(8 + k * 5) * Math.sin(Math.PI * p * 0.9), sz = px * (1 - p * 0.7);
    g.fillStyle = C.dust; g.globalAlpha = 1 - p; g.fillRect(x + dx - sz / 2, y + dy - sz, sz, sz); g.globalAlpha = 1;
  }
}
/** Speed lines behind a dash: short pixel bars. dir 1 moving right, -1 left. */
export function speedlines(g, x, y, dir, p, px = 5) {
  if (p <= 0 || p >= 1) return;
  g.fillStyle = C.mascot; g.globalAlpha = (1 - p) * 0.7;
  for (let i = 0; i < 4; i++) { const len = (3 + (i % 2) * 3) * px, off = (i * 23 + 11) % 60 - 30; g.fillRect(x - dir * (40 + i * 12) - (dir > 0 ? len : 0), y - 40 + off, len, px); }
  g.globalAlpha = 1;
}

// ---------- the mascot's acting: segments on a timeline, evaluated from t alone ----------
const P = (f, t) => (typeof f === 'function' ? f(t) : f);
export class Actor {
  /** px: pixel side. beat: seconds between idle bobs (the score's beat in the demo). */
  constructor(px = 7, beat = 0.6) { this.px = px; this.beat = beat; this.segs = []; this.jumps = []; }
  add(s) { this.segs.push(s); return this; }
  /** Places are { x, y } or functions of t. Options: eyes, arms, legs (a value or a function of t), flip, still, px. */
  stand(t0, t1, at, o = {}) { return this.add({ k: 'stand', t0, t1, at, ...o }); }
  walk(t0, t1, from, to, o = {}) { return this.add({ k: 'walk', t0, t1, from, to, ...o }); }
  /** h: how far the top of the arc rises above the higher end. o.flipRot adds one full turn; o.big a heavier landing. */
  jump(t0, t1, from, to, h = 120, o = {}) { this.jumps.push({ t0, t1 }); return this.add({ k: 'jump', t0, t1, from, to, h, ...o }); }
  hide(t0, t1) { return this.add({ k: 'hide', t0, t1 }); }
  seg(t) { let s = null; for (const x of this.segs) { if (x.t0 <= t && t < x.t1) return x; if (x.t0 <= t) s = x; } return s; }
  /** The sprite to pass to `mascot`, or null while hidden. */
  eval(t) {
    const s = this.seg(t); if (!s || s.k === 'hide') return null;
    const px = s.px || this.px; let pos, legs = 'stand', flip = s.flip || false, sq = 0, rot = 0, arms = 'down', eyes = 'n';
    if (s.k === 'stand') pos = P(s.at, t);
    if (s.k === 'walk') {
      const a = P(s.from, t), b = P(s.to, t), p = (s.ease || ss)(seg(t, s.t0, s.t1));
      pos = { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) }; legs = Math.floor(t * 9) % 2 ? 'walkA' : 'walkB'; flip = b.x < a.x;
    }
    if (s.k === 'jump') {
      const a = P(s.from, t), b = P(s.to, t), p = seg(t, s.t0, s.t1), ap = Math.min(a.y, b.y) - s.h;
      const cy = 2 * ap - (a.y + b.y) / 2;                                    // a parabola through both ends with its top near ap
      pos = { x: lerp(a.x, b.x, p), y: (1 - p) ** 2 * a.y + 2 * (1 - p) * p * cy + p * p * b.y };
      legs = 'tuck'; arms = 'up'; flip = b.x < a.x - 2 ? true : b.x > a.x + 2 ? false : flip;
      sq = p < 0.5 ? -0.22 * (1 - p * 2) : -0.12 * (p * 2 - 1);               // stretch on take-off and before landing
      if (s.flipRot) rot = p * Math.PI * 2 * (b.x < a.x ? -1 : 1);
    }
    if (!pos) return null;
    for (const j of this.jumps) {
      if (t >= j.t0 - 0.14 && t < j.t0) sq = Math.max(sq, 0.28 * ss(seg(t, j.t0 - 0.14, j.t0)));              // the crouch before
      if (t >= j.t1 && t < j.t1 + 0.22) { const k = seg(t, j.t1, j.t1 + 0.22); sq = 0.34 * (1 - k) * Math.cos(k * 7); }   // squash and one damped bounce after
    }
    if (s.k === 'stand' && !s.still) { const bp = ((t % this.beat) + this.beat) % this.beat; if (bp < 0.12) sq += 0.07 * Math.sin(bp / 0.12 * Math.PI); }
    const bl = Math.floor(t / 2.9), bt = t - bl * 2.9 - hash(bl * 3.7 + this.px) * 2;
    if (bt > 0 && bt < 0.1) eyes = 'blink';
    if (s.eyes) { const e = P(s.eyes, t); if (e && !(eyes === 'blink' && 'nlr'.includes(e))) eyes = e; }
    if (s.arms) arms = P(s.arms, t);
    if (s.legs) legs = P(s.legs, t);
    if (s.sq) sq += s.sq(t);
    return { x: Math.round(pos.x / (px / 2)) * (px / 2), y: pos.y, px, flip, sq, rot, legs, arms, eyes, shadow: s.k === 'jump' ? 0 : 1 };   // x snaps to half pixels
  }
}

// ---------- the cursor: the user ----------
export class Cursor {
  constructor() { this.moves = []; this.clicks = []; this.vis = []; }
  show(t0, t1) { this.vis.push([t0, t1]); return this; }
  /** The first move only places the cursor. Later ones travel on a shallow arc of `arc` px. */
  move(t0, t1, to, arc = 40) { this.moves.push({ t0, t1, to, arc }); return this; }
  click(t) { this.clicks.push(t); return this; }
  /** { x, y, op, sc, ring } or null. `down(t)` is 1 while a click is held. */
  eval(t) {
    let op = 0; for (const [a, b] of this.vis) op = Math.max(op, Math.min(seg(t, a, a + 0.15), 1 - seg(t, b - 0.2, b)));
    if (op <= 0) return null;
    let p = null, prev = null;
    for (const m of this.moves) {
      const to = P(m.to, t);
      if (!prev) { p = to; prev = to; continue; }
      if (t < m.t0) break;
      const k = seg(t, m.t0, m.t1), e = eio(k), dx = to.x - prev.x, dy = to.y - prev.y, L = Math.hypot(dx, dy) || 1;
      p = { x: lerp(prev.x, to.x, e) - dy / L * m.arc * Math.sin(Math.PI * e), y: lerp(prev.y, to.y, e) + dx / L * m.arc * Math.sin(Math.PI * e) };
      if (k < 1) break; prev = to;
    }
    let sc = 1, ring = 0; for (const c of this.clicks) { if (t >= c && t < c + 0.1) sc = 0.82; if (t >= c && t < c + 0.45) ring = seg(t, c, c + 0.45); }
    return { ...p, op, sc, ring };
  }
  down(t) { return this.clicks.some((c) => t >= c && t < c + 0.18) ? 1 : 0; }
}
export function drawCursor(g, c) {
  if (!c) return;
  g.save(); g.globalAlpha *= c.op; g.translate(c.x, c.y);
  if (c.ring > 0) { g.strokeStyle = `rgba(31,30,28,${0.5 * (1 - c.ring)})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8 + 26 * eo(c.ring), 0, 7); g.stroke(); }
  g.scale(c.sc, c.sc);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 25); g.lineTo(6.5, 19); g.lineTo(11, 29); g.lineTo(15, 27); g.lineTo(10.5, 17.5); g.lineTo(18.5, 17.5); g.closePath();
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillStyle = '#111'; g.fill();
  g.shadowColor = 'transparent'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
  g.restore();
}

// ---------- overlays, in screen space: the only things allowed on top of the screen ----------
function pill(g, x, y, w, h, op) { g.save(); g.globalAlpha *= op; g.fillStyle = C.glass; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); return () => g.restore(); }
/** Keystroke display, bottom left: key caps and a label. down presses the caps; y slides it in. */
export function keys(g, caps, label, { op = 1, down = false, y = 0 } = {}) {
  font(g, 600, 17, KEYS); const cw = caps.map((k) => Math.max(30, g.measureText(k).width + 16));
  font(g, 600, 17); const lw = label ? g.measureText(label).width + 10 : 0;
  const w = 28 + cw.reduce((a, b) => a + b + 6, -6) + lw, h = 50, x = 56, y0 = H - 56 - h + y, done = pill(g, x, y0, w, h, op);
  let cx = x + 14; g.textBaseline = 'middle'; g.textAlign = 'center';
  caps.forEach((k, i) => {
    g.fillStyle = down ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(cx, y0 + 10 + (down ? 1 : 0), cw[i], 30, 7); g.fill();
    g.fillStyle = '#fff'; font(g, 600, 17, KEYS); g.fillText(k, cx + cw[i] / 2, y0 + 26 + (down ? 1 : 0)); cx += cw[i] + 6;
  });
  if (label) { g.textAlign = 'left'; font(g, 600, 17); g.fillStyle = '#fff'; g.fillText(label, cx + 4, y0 + 26); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; done();
}
/** Chapter pill, top left: a number and a name. */
export function chapter(g, no, name, op = 1) {
  font(g, 700, 17); const nw = g.measureText(no).width; font(g, 500, 17); const w = 28 + nw + 10 + g.measureText(name).width, done = pill(g, 56, 56, w, 42, op);
  g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.6)'; font(g, 700, 17); g.fillText(no, 70, 78);
  g.fillStyle = '#fff'; font(g, 500, 17); g.fillText(name, 80 + nw, 78); g.textBaseline = 'alphabetic'; done();
}
/** Caption pill at the bottom centre. Never over the element it talks about, never under the mascot. */
export function caption(g, read, id, str, { op = 1, y = 0, size = 30 } = {}) {
  font(g, 500, size); const tw = g.measureText(str).width, w = tw + 44, h = size + 28, x = W / 2 - w / 2, y0 = H - 64 - h + y, done = pill(g, x, y0, w, h, op);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(str, x + 22, y0 + h / 2 + 1); g.textBaseline = 'alphabetic'; done();
  if (read && op >= 0.9) read(id, str, x + 22, y0 + 14, tw, size);
}
/** Time-lapse tag, top right. Pass blink = Math.floor(t * 4) % 2. */
export function ramp(g, label = '▶▶ 4×', op = 1, blink = 0) {
  font(g, 700, 17, KEYS); const w = g.measureText(label).width + 28, done = pill(g, W - 56 - w, 56, w, 42, op * (blink ? 0.6 : 1));
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(label, W - 56 - w + 14, 78); g.textBaseline = 'alphabetic'; done();
}
/** Spotlight freeze: darken everything but an ellipse around a screen point. */
export function spotlight(g, x, y, r, op = 1) {
  g.save(); g.translate(x, y); g.scale(1.6, 1);
  const v = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r); v.addColorStop(0, 'rgba(25,22,18,0)'); v.addColorStop(1, `rgba(25,22,18,${0.55 * op})`);
  g.fillStyle = v; g.fillRect(-W, -H, 2 * W, 2 * H); g.restore();
}
/** Chapter change: pixel blocks sweep in from the bottom left until they cover the frame (p 0.42 to 0.55), then leave the same way. */
export function pixelWipe(g, p, colors = [C.mascot, C.mascotD]) {
  const S = 60, cols = Math.ceil(W / S), rows = Math.ceil(H / S);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const d = (c / cols) * 0.55 + ((rows - r) / rows) * 0.2 + hash(c * 13.1 + r * 7.7) * 0.12;
    const k = clamp((p / 0.42 - d) / 0.18) * (1 - clamp(((p - 0.55) / 0.42 - d) / 0.18)); if (k <= 0) continue;
    const sz = S * k; g.fillStyle = colors[Math.floor(hash(c * 3.7 + r * 11.3) * colors.length)]; g.fillRect(c * S + (S - sz) / 2, r * S + (S - sz) / 2, sz + 0.5, sz + 0.5);
  }
}
