// Rhythm Game Show: flat vector toys with one heavy ink outline on candy stripes, every move on a fixed tempo grid.
// Adapted from Lemo-Opuscar styles/game-show/demo (MIT): frame_head.html (easing, pop), main_v1.js (tempo grid, hopY,
// hitSq, telop text, stripes, dots, rays, burst, judge, banner) and main_b.js (bean characters and their pose, dropY,
// the round card, the beat punch and cut flash of render). Changed here: the demo builds SVG nodes once per scene and
// updates their attributes; these helpers were cut out of those files into one module and redraw on the flow's 2D
// canvas from t alone. The film's rounds, cast names, props, sound events, score and voices are gone, the fonts are
// installed ones, and telop text reports to the check.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, mulberry } from '/core/lib.js';
export { clamp, lerp, seg };

export const K = {
  ol: '#1B1B1B', white: '#FFFFFF', cream: '#FFF6E5', yellow: '#FFD23F', orange: '#FF8C42', red: '#FF5A5F',
  pink: '#FF8FB1', purple: '#6B4FBB', purpleD: '#46318F', teal: '#3FB8AF', tealD: '#2B8F88', blue: '#4D7CFE',
  navy: '#26264A', sky: '#8ED1FC', green: '#5BD68A', gray: '#C3CAD9', lime: '#C6F16D',
};
/** Set pairs: a saturated ground and its pattern colour, one step lighter or darker in the same hue. */
export const SETS = {
  tangerine: ['#FFB870', '#FFA85A', '#E8853A'], teal: [K.teal, '#54C7BF', K.tealD], purple: [K.purple, '#7B60C9', K.purpleD],
  sky: [K.sky, '#A6DCFF', '#5FB3EA'], pink: [K.pink, '#FFA3C0', '#E86C93'], navy: [K.navy, '#32325E', '#1A1A36'],
};
export const OW = 8;
export const ROUND = '"Quicksand", "Noto Sans KR", sans-serif', SANS = '"Noto Sans KR", sans-serif';

// ---------- easing ----------
export const E = {
  out: (p) => 1 - Math.pow(1 - p, 3),
  in: (p) => p * p * p,
  io: (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  back: (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
};
/** Anything that appears pops with a back ease: 0 before t0, 1 after t0 + d, one overshoot between. */
export const pop = (t, t0, d = 0.35) => t < t0 ? 0 : E.back(seg(t, t0, t0 + d));

// ---------- the tempo grid: every event sits at a (bar, beat) ----------
export const BPM = 150, B = 60 / BPM, BARL = 4 * B;
export const at = (bar, beat = 0) => (bar * 4 + beat) * B;
export const frac = (t) => ((t / B) % 1 + 1) % 1;
/** Idle hop: one parabola per beat, h px high. Give neighbours t + B / 2 so a row ripples. */
export const hopY = (t, h = 20) => { const f = frac(t); return -h * 4 * f * (1 - f); };
/** Squash after a hit at t0: a damped wobble, 30 rad/s for 0.35 s. Use as the y scale of a character. */
export const hitSq = (t, t0, amt = 0.2) => (t >= t0 && t < t0 + 0.35) ? 1 - amt * Math.exp(-(t - t0) * 14) * Math.cos((t - t0) * 30) : 1;
/** The small squash on every beat. */
export const beatSq = (t, amt = 0.1) => 1 - amt * Math.exp(-frac(t) * 16);
export const near = (t, t0, a = 0.05, b = 0.22) => t >= t0 - a && t < t0 + b;
/** A drop from the sky that lands exactly at t0 (ease-in, so the hit is on the beat). null while not yet in the air. */
export function dropY(t, t0, y, h = 700, d = 0.28) { if (t < t0 - d) return null; return t < t0 ? y - h * (1 - E.in(seg(t, t0 - d, t0))) : y; }
/** True for about half a beat after any time in arr: the shout pose (arms up, mouth open). */
export const heyAt = (arr, t, w = 0.24) => arr.some((t0) => t >= t0 - 0.02 && t < t0 + w);

// ---------- the frame: beat punches and the cut flash ----------
/** punches: [[t0, amount], ...] with amounts 0.008 (tick), 0.02 (hit), 0.03 to 0.05 (slam). Keep the sum under 0.06. */
export function punchZoom(t, punches) { let z = 1; for (const [t0, a] of punches) if (t >= t0 && t < t0 + 0.16) z += a * Math.pow(1 - (t - t0) / 0.16, 2); return z; }
/** Draw the stage under the punch zoom (around the frame centre). */
export function stage(g, z, fn) { g.save(); g.translate(W / 2 * (1 - z), H / 2 * (1 - z)); g.scale(z, z); fn(); g.restore(); }
/** A 0.08 s white flash on each hard cut. */
export function flash(g, t, cuts) { let f = 0; for (const c of cuts) if (t >= c && t < c + 0.08) f = Math.max(f, 0.5 * (1 - (t - c) / 0.08)); if (f > 0) { g.save(); g.globalAlpha = f; g.fillStyle = K.white; g.fillRect(0, 0, W, H); g.restore(); } }

// ---------- sets: one saturated ground and a pattern of the same hue ----------
export function stripes(g, bg, col, { w = 70, angle = -25, shift = 0 } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.rotate(angle * Math.PI / 180); g.translate(-W / 2 + (shift % (w * 2)), -H / 2);
  g.fillStyle = col; for (let x = -1400; x < 3400; x += w * 2) g.fillRect(x, -1400, w, 3900);
  g.restore();
}
export function dots(g, bg, col, { step = 70, r = 10, alpha = 1 } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha *= alpha; g.fillStyle = col; g.beginPath();
  for (let y = 0, k = 0; y < H + step; y += step, k++) for (let x = (k % 2) * step / 2; x < W + step; x += step) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  g.fill(); g.restore();
}
/** A sunburst of n / 2 wedges round (cx, cy); turn it slowly with rot (radians). */
export function rays(g, bg, col, { cx = W / 2, cy = H / 2, n = 24, rot = 0 } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < n; i += 2) { const a = rot + i / n * Math.PI * 2, da = Math.PI / n; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - da) * 2400, cy + Math.sin(a - da) * 2400); g.lineTo(cx + Math.cos(a + da) * 2400, cy + Math.sin(a + da) * 2400); g.closePath(); }
  g.fill();
}
/** The floor band the cast stands on: a darker band with an ink line on top. */
export function floor(g, y, col) { g.fillStyle = col; g.fillRect(-100, y, W + 200, H - y + 100); g.fillStyle = K.ol; g.fillRect(-100, y - OW / 2, W + 200, OW); }

// ---------- the drawing kit: flat fill, one ink outline, hard offset shadow ----------
const ink = (g, w = OW) => { g.strokeStyle = K.ol; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
/** Fill a Path2D and outline it in ink. */
export function inked(g, path, fill, w = OW) { g.fillStyle = fill; g.fill(path); ink(g, w); g.stroke(path); }
/** A sticker: a rounded plate with a hard shadow `off` px down-right (10 for stickers and banners, 14 for cards). */
export function sticker(g, x, y, w, h, r, fill, { off = 10, ow = 7 } = {}) {
  g.fillStyle = K.ol; g.beginPath(); g.roundRect(x + off, y + off, w, h, r); g.fill();
  const p = new Path2D(); p.roundRect(x, y, w, h, r); inked(g, p, fill, ow);
}
export function font(g, weight, size, family = SANS) { g.font = `${weight} ${size}px ${family}`; g.textBaseline = 'alphabetic'; }
/**
 * Telop text: fill with an ink stroke of 14% of the size painted under it. o: { fill, stroke, sw, weight, family,
 * align 'center'|'left'|'right' }. With read and an id the string is reported to the check (x, y are then screen pixels).
 */
export function gtext(g, s, x, y, size, o = {}, read = null, id = null) {
  g.save(); font(g, o.weight || 900, size, o.family || SANS); g.textAlign = o.align || 'center';
  const sw = o.sw ?? size * 0.14;
  if (sw > 0) { g.strokeStyle = o.stroke || K.ol; g.lineWidth = sw; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = o.fill || K.white; g.fillText(s, x, y);
  const w = g.measureText(s).width; g.restore();
  if (read && id) read(id, s, (o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2), y - size * 0.82, w, size);
  return w;
}
export function measure(g, s, size, weight = 900, family = SANS) { g.save(); font(g, weight, size, family); const w = g.measureText(s).width; g.restore(); return w; }
function starPath(n, r1, r2) { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; }
/** The hit effect at t0: an 8-point star, an expanding white ring and 8 ink speed lines, gone after 0.3 s. */
export function burst(g, x, y, t, t0, col = K.yellow, size = 1) {
  const p = (t - t0) / 0.3; if (p < 0 || p > 1) return;
  g.save(); g.globalAlpha *= 1 - p * p; g.translate(x, y); const s = size * (0.55 + 0.7 * E.out(p)); g.scale(s, s); g.rotate(p * 30 * Math.PI / 180);
  g.strokeStyle = K.white; g.lineWidth = Math.max(0.01, 10 * (1 - p)); g.beginPath(); g.arc(0, 0, 50 + 60 * p, 0, 7); g.stroke();
  inked(g, starPath(8, 70, 28), col, 6);
  ink(g, 7); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; g.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); g.lineTo(Math.cos(a) * 130, Math.sin(a) * 130); } g.stroke();
  g.restore();
}
/**
 * The judgement word: a big outlined word popping at an angle at t0. dur = how long it stays (Infinity keeps it, for a
 * last frame); it rises 20 px while it is up. Reported to the check once it has landed.
 */
export function judge(g, read, id, word, x, y, t, t0, { col = K.pink, size = 120, dur = 1, rot = -6, family = ROUND, weight = 700 } = {}) {
  if (t < t0 || t > t0 + dur) return;
  const k = E.back(seg(t, t0, t0 + 0.25)), rise = 20 * E.out(seg(t, t0, t0 + Math.min(dur, 1)));
  g.save(); if (dur < 1e6) g.globalAlpha *= 1 - seg(t, t0 + dur - 0.2, t0 + dur);
  g.translate(x, y - rise); g.rotate(rot * Math.PI / 180); g.scale(k, k);
  const w = gtext(g, word, 0, 0, size, { family, weight, fill: col, sw: size * 0.15 });
  g.restore();
  if (read && id && t >= t0 + 0.25) read(id, word, x - w / 2, y - rise - size * 0.9, w, size * 1.1);
}
/**
 * The corner banner: a tilted sticker with a tag (a number, a year, a step), a name beside it and a line under them.
 * It slides in from the left with a back ease at t0 and leaves upward before t1. name is reported with id.
 */
export function banner(g, read, id, t, t0, t1, { tag = '', name = '', sub = '', col = K.red, x = 56, y = 44 } = {}) {
  if (t < t0 || t >= t1) return;
  const yw = tag ? measure(g, tag, 64, 700, ROUND) + 26 : 0, nw = measure(g, name, 54), sw = measure(g, sub, 34);
  const w = Math.max(yw + nw, sw) + 64, h = sub ? 158 : 112;
  const pin = E.back(seg(t, t0, t0 + 0.35)), pout = E.in(seg(t, t1 - 0.2, t1)), bx = lerp(-900, x, pin), by = y - 260 * pout;
  g.save(); g.translate(bx, by); g.rotate(lerp(-6, -1.5, pin) * Math.PI / 180);
  sticker(g, 0, 0, w, h, 24, col);
  if (tag) gtext(g, tag, 32, 74, 64, { family: ROUND, weight: 700, align: 'left', sw: 12 });
  gtext(g, name, 32 + yw, 72, 54, { align: 'left', sw: 12 });
  if (sub) { font(g, 900, 34); g.textAlign = 'left'; g.fillStyle = K.ol; g.fillText(sub, 34, 128); }
  g.restore();
  if (read && id && pin >= 1 && pout <= 0) read(id, name, bx + 32 + yw, by + 24, nw, 58);
}
/**
 * The round card: a cream panel (1240x460, 14 px shadow) with a pill tag on top, a name auto-fitted to 720 px and a
 * line in the set colour. It flies in from the right at t0 and out to the left before t1; icon(g, t) draws at its left.
 */
export function card(g, read, id, t, t0, t1, { num = '', name = '', sub = '', col = K.red, icon = null } = {}) {
  if (t < t0 || t >= t1) return;
  const pin = E.back(seg(t, t0, t0 + 0.25)), pout = E.in(seg(t, t1 - 0.18, t1)), px = lerp(2600, W / 2, pin) - 2200 * pout, k = 1 + 0.03 * Math.exp(-frac(t) * 7);
  g.save(); g.translate(px, H / 2 + 20); g.rotate(lerp(8, -2, pin) * Math.PI / 180); g.scale(k, k);
  sticker(g, -620, -230, 1240, 460, 50, K.cream, { off: 14, ow: 10 });
  const tw = measure(g, num, 52, 700, ROUND) + 60, pill = new Path2D(); pill.roundRect(-tw / 2, -270, tw, 80, 40); inked(g, pill, col);
  gtext(g, num, 0, -212, 52, { family: ROUND, weight: 700, sw: 10 });
  if (icon) { g.save(); g.translate(-450, 30 + hopY(t, 26)); g.rotate(Math.sin(t / B * Math.PI) * 6 * Math.PI / 180); icon(g, t); g.restore(); }
  const nsz = Math.min(150, 150 * 720 / measure(g, name, 150));
  gtext(g, name, 150, 40, nsz, { fill: K.ol, sw: 0 });
  gtext(g, sub, 150, 140, 56, { family: ROUND, weight: 700, fill: col, sw: 5 });
  g.restore();
  if (read && id && pin >= 1 && pout <= 0) { const w = measure(g, name, nsz); read(id, name, px + 150 - w / 2, H / 2 + 60 - nsz * 0.82, w, nsz); }
}

// ---------- characters: one bean body for the whole cast ----------
const P2 = (d) => new Path2D(d);
const BODY = P2('M -80 -20 C -88 -112 -52 -172 0 -172 C 52 -172 88 -112 80 -20 C 72 -2 -72 -2 -80 -20 Z');
const TOPS = {
  bolt: (g) => inked(g, P2('M 6 -26 L -14 4 L 0 4 L -6 28 L 16 -4 L 2 -4 Z'), K.yellow, 5),
  moon: (g) => inked(g, P2('M 8 -22 A 22 22 0 1 0 8 22 A 16 16 0 1 1 8 -22 Z'), K.yellow, 5),
  cloud: (g) => inked(g, P2('M -26 10 C -40 10 -40 -10 -24 -10 C -24 -26 0 -30 6 -16 C 20 -24 34 -10 26 4 C 36 10 30 20 20 18 L -24 18 Z'), K.white, 5),
  sprout: (g) => { inked(g, P2('M 0 10 C -30 -4 -30 -24 -6 -20 Z'), K.green, 5); inked(g, P2('M 0 10 C 30 -4 30 -24 6 -20 Z'), K.green, 5); },
  q: (g) => gtext(g, '?', 0, 18, 56, { family: ROUND, weight: 700, fill: K.yellow, sw: 7 }),
  star: (g) => inked(g, starPath(5, 24, 11), K.yellow, 5),
};
/**
 * A contestant at (x, y) = the point between its feet, scale s.
 * o: { color, belly (a lighter patch), antenna (ball colour) or top ('bolt'|'moon'|'cloud'|'sprout'|'q'|'star'), name,
 * tagCol }. pose: { hey 0..1 (arms up), open (mouth), sq (y squash, 1 = rest), lean (deg), face null|'x'|'up', blink }.
 * Returns the name tag's box in the caller's space as { x, y, w, h } for read().
 */
export function bean(g, x, y, s, o = {}, pose = {}) {
  const { color = K.teal, belly = null, antenna = K.white, top = null, name = null, tagCol = K.ol } = o;
  const { hey = 0, open = false, sq = 1, lean = 0, face = null, blink = false } = pose, rad = Math.PI / 180;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.save(); g.rotate(lean * rad); g.scale(1 / Math.sqrt(sq), sq);
  const arm = (sx) => {
    g.save(); g.translate(sx * 72, -98); g.rotate(-sx * lerp(18, 158, hey) * rad);
    const a = new Path2D(); a.roundRect(-14, -4, 28, 70, 14); inked(g, a, color);
    const hnd = new Path2D(); hnd.arc(0, 70, 17, 0, 7); inked(g, hnd, K.white, 6); g.restore();
  };
  arm(-1); arm(1);
  for (const fx of [-34, 34]) { const f = new Path2D(); f.ellipse(fx, -8, 30, 15, 0, 0, 7); inked(g, f, color); }
  inked(g, BODY, color);
  if (belly) { g.fillStyle = belly; g.beginPath(); g.ellipse(0, -48, 44, 32, 0, 0, 7); g.fill(); }
  if (top && TOPS[top]) { ink(g, 7); g.beginPath(); g.moveTo(0, -172); g.lineTo(0, -206); g.stroke(); g.save(); g.translate(0, -222); TOPS[top](g); g.restore(); }
  else if (antenna) { ink(g, 7); g.beginPath(); g.moveTo(0, -172); g.lineTo(0, -214); g.stroke(); const b = new Path2D(); b.arc(0, -220, 15, 0, 7); inked(g, b, antenna, 6); }
  ink(g, 7);
  if (face === 'x') { g.beginPath(); for (const [a, b, c, d] of [[-40, -124, -16, -100], [-16, -124, -40, -100], [16, -124, 40, -100], [40, -124, 16, -100]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }
  else if (face === 'up' || blink) { g.beginPath(); g.moveTo(-40, -108); g.quadraticCurveTo(-28, -124, -16, -108); g.moveTo(16, -108); g.quadraticCurveTo(28, -124, 40, -108); g.stroke(); }
  else for (const ex of [-28, 28]) { g.fillStyle = K.ol; g.beginPath(); g.ellipse(ex, -112, 11, 16, 0, 0, 7); g.fill(); g.fillStyle = K.white; g.beginPath(); g.arc(ex + 4, -118, 4, 0, 7); g.fill(); }
  g.save(); g.globalAlpha *= 0.85; g.fillStyle = K.pink; for (const cx of [-54, 54]) { g.beginPath(); g.ellipse(cx, -86, 14, 8, 0, 0, 7); g.fill(); } g.restore();
  if (open) { g.fillStyle = K.ol; g.beginPath(); g.ellipse(0, -74, 17, 19, 0, 0, 7); g.fill(); g.fillStyle = K.red; g.beginPath(); g.ellipse(0, -64, 10, 7, 0, 0, 7); g.fill(); }
  else { ink(g, 6); g.beginPath(); g.moveTo(-14, -80); g.quadraticCurveTo(0, -68, 14, -80); g.stroke(); }
  g.restore();
  let box = null;
  if (name) {
    const w = measure(g, name, 34, 700, ROUND) + 36;
    g.fillStyle = tagCol; g.strokeStyle = K.white; g.lineWidth = 4; g.beginPath(); g.roundRect(-w / 2, 16, w, 50, 25); g.fill(); g.stroke();
    gtext(g, name, 0, 52, 34, { family: ROUND, weight: 700, sw: 0 });
    box = { x: x - (w - 36) / 2 * s, y: y + 24 * s, w: (w - 36) * s, h: 34 * s };
  }
  g.restore();
  return box;
}
/** Confetti-free crowd filler: n small contestants in a row that hop on the off-beat. cols = body colours. */
export function crowd(g, t, y, n, cols, { s = 0.5, seed = 5, h = 14 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * W + (R() - 0.5) * 40, c = cols[Math.floor(R() * cols.length)];
    bean(g, x, y + hopY(t + (i % 2) * B / 2, h) + R() * 30, s, { color: c, antenna: K.yellow }, { sq: beatSq(t + (i % 2) * B / 2, 0.06) });
  }
}
