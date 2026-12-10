// Firefly Pointillism: soft warm points of light on black make every form, word and landscape; the points are never
// made or destroyed, they pour in, swirl, gather and flash.
// Adapted from Lemo-Opuscar styles/firefly-pointillism/demo (MIT). The demo is a numpy renderer (engine.py, film.py)
// that is not in the clone, so this file is written anew on the 2D canvas from the style's STYLE.md: the five blur
// levels become pre-rendered additive sprites, the 180° shutter becomes samples along each point's path, text and
// shapes are sampled on a jittered grid. Left out: the bone rig with occlusion, grain, the film's story, voice, score.
import { W, H } from '/core/flow.js';
import { clamp, lerp, mulberry, hash, TAU } from '/core/lib.js';

export { clamp, lerp, mulberry, hash, TAU };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/** Smootherstep: the style's default ease. */
export const sm = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Ease-out, for landing. */
export const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);

/** Roles: one hue each, a mid tone and a burnt core. Each character owns one role for the whole flow. */
export const PAL = {
  hero: ['#B2A076', '#F5ECC6'],    // the protagonist, warm amber
  mate: ['#A3B286', '#EEF5D6'],    // the companion, lime
  fly: ['#A6B279', '#F0F5C8'],     // fireflies, ambient lights, the guiding light
  land: ['#73965F', '#B4CC92'],    // grass and hills, near
  land2: ['#96AA70', '#D2E0AE'],   // grass and hills, lit
  weather: ['#8A9893', '#D0DCD6'], // cloud, rain (cold, keep it rare)
  star: ['#A6AAB2', '#F0F2F5'],    // stars (cold, keep it rare)
  title: ['#B2AB92', '#F5F2E2'],   // words
};
export const GROUND = ['#050708', '#060907'];

/** Blur levels: sigma in px. A point carries a fractional level 0..4; level 3 and 4 are bokeh. */
export const SIGMA = [1.0, 2.1, 4.8, 10.5, 23];
const PEAK = [1, 0.62, 0.24, 0.085, 0.032]; // bigger is fainter at once

const sprites = new Map();
function sprite(role, lvl) {
  const key = role + lvl;
  if (sprites.has(key)) return sprites.get(key);
  const [mid, core] = PAL[role], s = SIGMA[lvl], r = Math.ceil(s * 3.2) + 2, c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const x = c.getContext('2d'), gr = x.createRadialGradient(r, r, 0, r, r, r);
  for (let k = 0; k <= 10; k++) {
    const d = (k / 10) * r, a = Math.exp(-0.5 * (d / s) ** 2);
    const col = lvl < 2 && d < s * 0.9 ? core : mid; // the core burns towards white, the edge keeps its hue
    gr.addColorStop(k / 10, hexA(col, a));
  }
  x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2);
  const out = { c, r };
  sprites.set(key, out);
  return out;
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(4)})`;
}

/** The black ground, top to bottom. Draw first. Points are drawn with `light(g)` after it. */
export function ground(g) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, GROUND[0]); gr.addColorStop(1, GROUND[1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
/** Additive light for everything drawn until `g.restore()`. */
export function light(g) { g.save(); g.globalCompositeOperation = 'lighter'; }

function splat(g, x, y, role, lvl, a) {
  if (a <= 0.004) return;
  const s = sprite(role, lvl);
  g.globalAlpha = Math.min(1, a * PEAK[lvl]);
  g.drawImage(s.c, x - s.r, y - s.r);
  if (a * PEAK[lvl] > 1) { g.globalAlpha = Math.min(1, a * PEAK[lvl] - 1); g.drawImage(s.c, x - s.r, y - s.r); }
}

/**
 * One point of light at (x, y). b: blur level 0..4 (fractional, split between two levels, so focus pulls smoothly).
 * a: brightness, 1 = a normal point, 3+ = a flash. Bright points get a halo two levels up (16% of their energy).
 */
export function dot(g, x, y, role, b, a) {
  if (x < -80 || y < -80 || x > W + 80 || y > H + 80) return;
  b = clamp(b, 0, 4);
  const lo = Math.floor(b), w = b - lo;
  splat(g, x, y, role, lo, a * (1 - w));
  if (w > 0) splat(g, x, y, role, lo + 1, a * w);
  if (a > 1.1) splat(g, x, y, role, Math.min(4, lo + 2), a * 0.16);
}

/** A point seen through the shutter: drawn as samples from where it was (x0, y0) to where it is (x1, y1). Fast flight streaks by itself. */
export function streak(g, x0, y0, x1, y1, role, b, a) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 1.5 || d > 260) return dot(g, x1, y1, role, b, a); // a wrap across the frame never streaks
  const n = Math.min(10, Math.ceil(d / 2.5));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; dot(g, lerp(x0, x1, u), lerp(y0, y1, u), role, b, a / n * 1.4); }
}
/** The shutter: a 180° shutter at 30 fps. Evaluate a point at t - SHUTTER and t and pass both to `streak`. */
export const SHUTTER = 1 / 60;

// ---- making forms out of points ----

const mask = typeof document !== 'undefined' ? document.createElement('canvas') : null;
/**
 * Points of any filled form, sampled on a jittered grid (never random: random sampling stops strokes reading).
 * paint(x) fills the form in white on a W x H mask. Returns [[x, y], ...].
 */
export function formPoints(paint, step = 3.2, seed = 1) {
  mask.width = W; mask.height = H;
  const x = mask.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, W, H); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  paint(x);
  const px = x.getImageData(0, 0, W, H).data, rnd = mulberry(seed), out = [];
  for (let y = step / 2; y < H; y += step) for (let xx = step / 2; xx < W; xx += step) {
    const jx = xx + (rnd() - 0.5) * step * 0.7, jy = y + (rnd() - 0.5) * step * 0.7;
    const i = (Math.round(jy) * W + Math.round(jx)) * 4 + 3;
    if (px[i] > 140) out.push([jx, jy]);
  }
  return out;
}
/**
 * A word made of points: font e.g. '900 240px "Noto Sans CJK KR"', (x, y) the left baseline.
 * Returns { pts, box } with box the ink bounds, for `read()`. About 3,400 points for a 150 px CJK title.
 */
export function textPoints(text, font, x, y, step = 3.2, seed = 7) {
  let box = null;
  const pts = formPoints((m) => {
    m.font = font; m.textAlign = 'left'; m.textBaseline = 'alphabetic';
    m.fillText(text, x, y);
    const k = m.measureText(text);
    box = { x: x - k.actualBoundingBoxLeft, y: y - k.actualBoundingBoxAscent, w: k.actualBoundingBoxLeft + k.actualBoundingBoxRight, h: k.actualBoundingBoxAscent + k.actualBoundingBoxDescent };
  }, step, seed);
  return { pts, box };
}
/** A dotted outline along a polyline (forms are outlines: dense edge, sparse fill). spacing in px. */
export function outlinePoints(poly, spacing = 2.2, seed = 3) {
  const rnd = mulberry(seed), out = [];
  for (let i = 1; i < poly.length; i++) {
    const [ax, ay] = poly[i - 1], [bx, by] = poly[i], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / spacing));
    for (let k = 0; k < n; k++) { const u = (k + rnd()) / n; out.push([lerp(ax, bx, u) + (rnd() - 0.5) * 1.6, lerp(ay, by, u) + (rnd() - 0.5) * 1.6]); }
  }
  return out;
}
/** Pad or trim a list of targets to exactly n (the count of points never changes). Extra points double up on the form. */
export function fit(pts, n, seed = 5) {
  const rnd = mulberry(seed), a = pts.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  while (a.length < n) { const p = a[Math.floor(rnd() * pts.length)]; a.push([p[0] + (rnd() - 0.5) * 2, p[1] + (rnd() - 0.5) * 2]); }
  return a.slice(0, n);
}

// ---- life of a point ----

/** Floating instead of physics: a sum of slow sines (0.3 to 1.4 rad/s). Returns [dx, dy]. */
export function drift(i, t, amp = 6) {
  const a = hash(i * 3.1), b = hash(i * 7.7), w1 = 0.3 + a * 1.1, w2 = 0.3 + b * 1.1;
  return [amp * (Math.sin(t * w1 + a * 40) + 0.5 * Math.sin(t * w2 * 1.7 + b * 30)), amp * (Math.cos(t * w2 + b * 50) + 0.5 * Math.sin(t * w1 * 1.3 + a * 20))];
}
/** Breathing: ±22%, and one point in twelve sparkles much brighter (the pointillist sparkle). */
export function breathe(i, t) {
  const p = hash(i * 1.37), spark = hash(i * 9.1) > 0.92 ? 2.2 : 1;
  return spark * (1 + 0.22 * Math.sin(t * (1.2 + p * 1.6) + p * 60));
}
/** A firefly: mostly dark, a narrow pulse, about a quarter lit at any moment. Returns 0.04..1. */
export function blink(i, t) {
  const per = 1.6 + hash(i * 4.3) * 1.8, f = ((t / per + hash(i * 2.9)) % 1) - 0.5;
  return 0.04 + Math.exp(-((f / 0.11) ** 2));
}
/** Synchronous flash: a ripple delayed by distance d from its source, speed v px/s. Multiply a brightness by it. */
export const flash = (t, t0, d = 0, v = 1400) => 1 + 2.6 * Math.exp(-(((t - t0 - d / v) / 0.08) ** 2));
/** A short flash on landing: 1 before, up to 1 + k at the moment, back to 1 within 0.25 s. */
export const land = (t, t0, k = 1.6) => (t < t0 ? 1 : 1 + k * Math.exp(-(t - t0) / 0.08));

/**
 * Swirl gathering: a point flying from `from` to `to` turns around centre c while it flies.
 * p is the eased progress 0..1, turns how far it winds (negative: the other way). Returns [x, y].
 */
export function swirl(from, to, c, p, turns = 0.6) {
  const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]), r0 = Math.hypot(from[0] - c[0], from[1] - c[1]);
  let a1 = Math.atan2(to[1] - c[1], to[0] - c[0]);
  const r1 = Math.hypot(to[0] - c[0], to[1] - c[1]);
  // land on the true angle, winding one way by between |turns| and |turns| + 1 turns
  const lo = a0 + turns * TAU;
  a1 += TAU * (turns >= 0 ? Math.ceil((lo - a1) / TAU) : Math.floor((lo - a1) / TAU));
  const a = lerp(a0, a1, p), r = lerp(r0, r1, p) + Math.sin(p * Math.PI) * 40;
  return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
}
/**
 * The pour-in: a stream along a path. s 0..1 is how far this point has come, lane its offset across the stream
 * (-1..1), spread the stream's half width in px. Curving, never straight. Returns [x, y].
 */
export function pour(path, s, lane, spread = 40, i = 0) {
  const p = along(path, s), q = along(path, Math.min(1, s + 0.004)), r = along(path, Math.max(0, s - 0.004));
  const tx = q[0] - r[0], ty = q[1] - r[1], l = Math.hypot(tx, ty) || 1;
  const off = lane * spread * (0.6 + 0.4 * Math.sin(s * 9 + i));
  return [p[0] - (ty / l) * off, p[1] + (tx / l) * off];
}
/**
 * Gust change of scene: points leave on a wind vector, the side the wind comes from first.
 * p0 the point, p 0..1 the gust's progress over the frame, wind [wx, wy] px at full. Returns [x, y].
 */
export function gust(p0, p, wind, i = 0) {
  const fromLeft = wind[0] >= 0, d = (fromLeft ? p0[0] : W - p0[0]) / W * 0.45;
  const u = sm(seg(p, d, d + 0.55)), curl = Math.sin(u * 3 + hash(i) * 6) * 60 * u;
  return [p0[0] + wind[0] * u * (0.7 + hash(i * 5) * 0.6), p0[1] + wind[1] * u + curl];
}
/** Going out: brightness down to 1 to 2% over p, a few embers stay. */
export const out = (i, p) => lerp(1, hash(i * 6.1) > 0.94 ? 0.12 : 0.015, sm(p));

/** A point along a polyline at 0..1 of its length. */
export function along(pts, p) {
  let total = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = clamp(p) * total; let i = 1;
  while (i < pts.length - 1 && acc[i] < d) i++;
  const u = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
  return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
}

// ---- landscape ----

/**
 * A meadow: n grass points under a horizon y(x), dense at the crest and thinning downwards (power law, no hard band).
 * Returns [{ x, y, depth, b, a, role }]. Draw with `dot`; near grass is blurred and dim.
 */
export function meadow(n, horizon, seed = 11) {
  const rnd = mulberry(seed), out = [];
  for (let i = 0; i < n; i++) {
    const x = rnd() * (W + 200) - 100, d = Math.pow(rnd(), 2.2), y = horizon(x) + d * (H + 60 - horizon(x)) + (rnd() - 0.5) * 6;
    out.push({ x, y, depth: d, b: d > 0.7 ? 2 + rnd() : rnd() * 1.2, a: (0.25 + 0.75 * (1 - d)) * (0.5 + rnd() * 0.5), role: rnd() < 0.3 ? 'land2' : 'land' });
  }
  return out;
}

// ---- camera ----

/**
 * 2D camera on the point world: cam = { cx, cy, z }, where the frame centre looks and how close. The camera's travel
 * and push are multiplied by (1 + 0.38 depth): depth > 0 is nearer and moves more, depth < 0 is far and moves less.
 */
export function view(cam, x, y, depth = 0) {
  const k = 1 + 0.38 * depth, z = 1 + (cam.z - 1) * k, cx = W / 2 + (cam.cx - W / 2) * k, cy = H / 2 + (cam.cy - H / 2) * k;
  return [W / 2 + (x - cx) * z, H / 2 + (y - cy) * z];
}

// ---- words ----

/** Burned-in subtitle: plain type, warm cream, centred low, only a faint glow of its own colour. Returns its width. */
export function subtitle(g, read, id, text, y, alpha = 1, size = 44) {
  g.save();
  g.font = `500 ${size}px "Noto Sans CJK KR"`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = PAL.title[1]; g.shadowColor = 'rgba(245,236,198,0.55)'; g.shadowBlur = 14;
  g.globalAlpha = alpha;
  const m = g.measureText(text), w = m.width;
  if (alpha >= 0.9) read(id, text, W / 2 - w / 2, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  g.fillText(text, W / 2, y);
  g.restore();
  return w;
}
