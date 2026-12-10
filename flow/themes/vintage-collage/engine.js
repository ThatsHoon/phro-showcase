// Vintage Engraving Collage: printed matter cut out with a white paper margin, laid over torn sheets of flat colour on
// an old-paper table, moving like cut-out animation on twos with paper thickness and real shadows.
// Adapted from Lemo-Opuscar styles/vintage-collage/demo (MIT). The page's compositing and motion (sprite with cut edge,
// two shadows and paper back; drawSprite; pose with overshoot, settle and jitter on twos; slap and slide; camTrack)
// are taken from demo/index.html and given the canvas as an argument. The demo baked its paper, torn papers, slips,
// halftone and engraving in Python (src/bake.py, bake2.py, collage_lib.py), which is not in the clone: those bakes are
// rewritten here for the 2D canvas and run once in setup. Left out: the archive prints, scenes, voice, subtitles, score.
// The printed matter is the project's own: captures pass through halftone() and cutout(). No engraving is faked.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, mulberry } from '/core/lib.js';

export { clamp, lerp, seg };
export const PAL = { paper: '#ECDFC2', card: '#F6EEDB', ink: '#221C17', ochre: '#C65F3A', teal: '#2F7F7A', mustard: '#E1AB3B', news: '#E6DECB', fibre: '#FBF6EA' };
export const EDGE = '#B49D78', BACK = '#E9DFC8', SHADOW = 'rgb(62,40,22)';
export const FONT = { serif: '"C059"', type: '"Courier 10 Pitch"', ko: '"Noto Serif CJK KR"', koSans: '"Noto Sans CJK KR"' };
/** Pass to defineFlow({ fonts }). */
export const FONTS = [`900 60px ${FONT.ko}`, `700 40px ${FONT.ko}`, `900 60px ${FONT.koSans}`, `bold 40px ${FONT.serif}`, `italic 40px ${FONT.serif}`, `30px ${FONT.type}`, `bold 30px ${FONT.type}`];
const D2R = Math.PI / 180;

// —— time ——
/** Paper pieces move on twos (12 drawings a second); the camera moves every frame. */
export const STEP = 1 / 12;
export const stepT = (t) => Math.floor(t / STEP + 1e-6) * STEP;
export const EASE = {
  lin: (p) => p, out: (p) => 1 - Math.pow(1 - p, 3), in: (p) => p * p * p,
  io: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  back: (p) => { const s = 1.9; p -= 1; return p * p * ((s + 1) * p + s) + 1; }, hold: () => 0,
};
export function hash(a, b = 0) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// —— bakes (run once in setup) ——
export function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const fbm = (x, seed) => { let v = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { const i = Math.floor(x * f), u = x * f - i, s = u * u * (3 - 2 * u); v += a * lerp(hash(i, seed + o), hash(i + 1, seed + o), s); a *= 0.5; f *= 2.1; } return v - 0.5; };

/** Mottle: low-frequency noise laid over what is already drawn on g (inside its own pixels). */
function mottle(g, w, h, seed, amount = 0.14, cell = 18) {
  const nw = Math.ceil(w / cell) + 1, nh = Math.ceil(h / cell) + 1, n = canvasOf(nw, nh), ng = n.getContext('2d'), id = ng.createImageData(nw, nh), r = mulberry(seed);
  for (let i = 0; i < nw * nh; i++) { const v = 128 + (r() - 0.5) * 255; id.data.set([v, v * 0.96, v * 0.88, 255], i * 4); }
  ng.putImageData(id, 0, 0);
  // blur the upscaled noise so the cells never show as squares
  const sm = canvasOf(w, h), smg = sm.getContext('2d');
  smg.filter = `blur(${cell * 0.6}px)`; smg.drawImage(n, -cell, -cell, w + 2 * cell, h + 2 * cell);
  smg.filter = `blur(${cell * 1.5}px)`; smg.globalAlpha = 0.5; smg.drawImage(n, 0, 0, nw, nh, -w * 0.3, -h * 0.3, w * 2.2, h * 2.2);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amount; g.drawImage(sm, 0, 0); g.restore();
}

/** The old-paper table: mottled cream, fibres, faint foxing. */
export function table(w = W, h = H, seed = 3) {
  const c = canvasOf(w, h), g = c.getContext('2d'), r = mulberry(seed);
  g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h); mottle(g, w, h, seed, 0.12, 24);
  g.strokeStyle = 'rgba(120,96,60,0.10)'; g.lineWidth = 1;
  for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 4 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(150,100,50,${0.03 + r() * 0.04})`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 30, 0, 7); g.fill(); }
  return c;
}

/** Outline points of a rect ('rect') or ellipse ('disc') of w x h, its edge torn by fractal noise of amp px. */
function tornOutline(kind, w, h, amp, seed, inset) {
  const pts = [], n = Math.round((w + h) / 3);
  for (let i = 0; i < n; i++) {
    const u = i / n, d = amp * fbm(u * 40, seed) * 2;
    if (kind === 'disc') { const a = u * Math.PI * 2, rx = w / 2 - inset + d, ry = h / 2 - inset + d; pts.push([w / 2 + Math.cos(a) * rx, h / 2 + Math.sin(a) * ry]); continue; }
    const P = 2 * (w + h), s = u * P;
    const [x, y, nx, ny] = s < w ? [s, 0, 0, -1] : s < w + h ? [w, s - w, 1, 0] : s < 2 * w + h ? [w - (s - w - h), h, 0, 1] : [0, h - (s - 2 * w - h), -1, 0];
    const m = inset * 0.6;   // keep corners inside the sheet so no spike escapes the fibre fringe
    pts.push([clamp(x - nx * inset + nx * d, m, w - m), clamp(y - ny * inset + ny * d, m, h - m)]);
  }
  return pts;
}
const fillPts = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };

/** A torn sheet of flat colour with a white fibre fringe. kind 'rect' or 'disc'. */
export function torn(kind, w, h, color, seed = 1, amp = 7) {
  const c = canvasOf(w, h), g = c.getContext('2d');
  g.fillStyle = PAL.fibre; fillPts(g, tornOutline(kind, w, h, amp, seed, amp + 2));
  g.fillStyle = color; fillPts(g, tornOutline(kind, w, h, amp * 1.3, seed + 9, amp + 6));
  mottle(g, w, h, seed * 7 + 1, 0.16, 14);
  return c;
}

/** A clipping of a picture with a thin, slightly torn white paper margin. */
export function cutout(img, { margin = 12, seed = 2, paper = PAL.card } = {}) {
  const iw = img.width, ih = img.height, w = iw + margin * 2, h = ih + margin * 2, c = canvasOf(w, h), g = c.getContext('2d');
  g.fillStyle = paper; fillPts(g, tornOutline('rect', w, h, 2.2, seed, 3)); mottle(g, w, h, seed + 5, 0.08, 10);
  g.drawImage(img, margin, margin);
  return c;
}

/** A capture as a news clipping: 45 degree dot screen on newsprint. cell is the screen pitch in px. */
export function halftone(img, { cell = 7, ink = PAL.ink, paper = PAL.news } = {}) {
  const w = img.width, h = img.height, src = canvasOf(w, h), sg = src.getContext('2d');
  sg.drawImage(img, 0, 0); const d = sg.getImageData(0, 0, w, h).data;
  const c = canvasOf(w, h), g = c.getContext('2d');
  g.fillStyle = paper; g.fillRect(0, 0, w, h); g.fillStyle = ink;
  const cs = Math.SQRT1_2, R = Math.hypot(w, h);
  for (let u = -R; u < R; u += cell) for (let v = -R; v < R; v += cell) {
    const x = (u - v) * cs, y = (u + v) * cs; if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = (Math.floor(y) * w + Math.floor(x)) * 4, lum = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255, r = cell * 0.62 * Math.sqrt(1 - lum);
    if (r > 0.3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  mottle(g, w, h, 11, 0.1, 12);
  return c;
}

/** A printed slip: text on its own scrap of paper. */
export function slip(text, { font = `30px ${FONT.type}`, ink = PAL.ink, paper = PAL.card, padX = 18, padY = 12, seed = 4 } = {}) {
  const m = canvasOf(1, 1).getContext('2d'); m.font = font;
  const mt = m.measureText(text), asc = mt.fontBoundingBoxAscent ?? mt.actualBoundingBoxAscent, desc = mt.fontBoundingBoxDescent ?? mt.actualBoundingBoxDescent;
  const w = Math.ceil(mt.width + padX * 2), h = Math.ceil(asc + desc + padY * 2), c = canvasOf(w, h), g = c.getContext('2d');
  g.fillStyle = paper; fillPts(g, tornOutline('rect', w, h, 1.6, seed, 2)); mottle(g, w, h, seed, 0.08, 8);
  g.font = font; g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.fillText(text, padX, padY + asc);
  c.text = { x: padX, y: padY, w: mt.width, h: asc + desc };
  return c;
}

const RANSOM = [
  [`900 76px ${FONT.ko}`, PAL.ink, PAL.card], [`900 80px ${FONT.koSans}`, PAL.card, PAL.ink],
  [`700 74px ${FONT.ko}`, PAL.ink, PAL.mustard], [`900 78px ${FONT.koSans}`, PAL.card, PAL.ochre], [`700 76px ${FONT.ko}`, PAL.card, PAL.teal],
];
/** Ransom letters: one slip per character, rotating faces, papers and inks. Returns an array of slips. */
export const ransom = (text, offset = 0) => [...text].map((ch, i) => { const [font, ink, paper] = RANSOM[(i + offset) % RANSOM.length]; return slip(ch, { font, ink, paper, padX: 14, padY: 8, seed: 20 + i + offset }); });

/** A typewriter slip: the blank slip is laid, then the letters appear one cell at a time (n of them). */
export function typed(text, n, opts = {}) {
  const full = slip(text, opts), blank = slip(' '.repeat([...text].length), opts);
  const c = canvasOf(full.width, full.height), g = c.getContext('2d'); g.drawImage(blank, 0, 0, full.width, full.height);
  const k = clamp(n / [...text].length);
  if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, full.text.x + full.text.w * k, full.height); g.clip(); g.drawImage(full, 0, 0); g.restore(); }
  c.text = full.text; return c;
}

// —— paper physics ——
function tinted(img, color, pad, blur) {
  const c = canvasOf(img.width + 2 * pad, img.height + 2 * pad), g = c.getContext('2d'), tmp = canvasOf(img.width, img.height), t = tmp.getContext('2d');
  t.drawImage(img, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = color; t.fillRect(0, 0, img.width, img.height);
  if (blur) g.filter = `blur(${blur}px)`;
  g.drawImage(tmp, pad, pad); return c;
}
function backside(img) { const c = tinted(img, BACK, 0, 0), g = c.getContext('2d'); g.globalAlpha = 0.1; g.globalCompositeOperation = 'source-atop'; g.scale(-1, 1); g.drawImage(img, -img.width, 0); return c; }
/** One piece of paper: picture, cut edge, a near and a far shadow, paper back. Make it in setup. */
export function sprite(img) {
  const pad = 16;
  return { img, pad, edge: tinted(img, EDGE, 0, 0), sh1: tinted(img, SHADOW, pad, 2.5), sh2: tinted(img, SHADOW, pad, 9), back: backside(img), w: img.width, h: img.height };
}
/**
 * Draw a piece centred at (x, y): r degrees, z height above the table (shadow moves out and softens as it lifts),
 * sx the flip about the vertical axis (negative shows the back), s scale (only for a slap).
 */
export function put(g, S, x, y, r = 0, z = 0, sx = 1, s = 1, alpha = 1) {
  const w = S.w, h = S.h, lx = w / 2, ly = h / 2, pad = S.pad;
  const flipW = Math.abs(sx) < 0.04 ? 0.04 * Math.sign(sx || 1) : sx;
  const place = (dx, dy) => { g.save(); g.translate(x + dx, y + dy); g.rotate(r * D2R); g.scale(flipW * s, s); };
  const zz = Math.max(0, z), off = [3 + 4.2 * zz, 4 + 5.4 * zz], soft = clamp(zz / 2.2), sa = alpha * (0.3 - 0.035 * Math.min(zz, 4));
  place(off[0], off[1]);
  if (soft < 1) { g.globalAlpha = sa * (1 - soft); g.drawImage(S.sh1, -lx - pad, -ly - pad); }
  if (soft > 0) { g.globalAlpha = sa * soft; g.drawImage(S.sh2, -lx - pad, -ly - pad); }
  g.restore();
  const side = Math.sqrt(Math.max(0, 1 - sx * sx));
  place(0.9 + 2.4 * side * Math.sign(sx || 1), 1.2); g.globalAlpha = alpha; g.drawImage(S.edge, -lx, -ly); g.restore();
  place(0, 0); g.globalAlpha = alpha; g.drawImage(sx < 0 ? S.back : S.img, -lx, -ly); g.restore();
  g.globalAlpha = 1;
}

// —— motion ——
/**
 * Keyframed pose on twos. keys: [t, x, y, rot, z, sx, ease, land, scale]; ease is the way into that key ('back'
 * overshoots), land (degrees) starts a 2 to 3 drawing settle on arrival. Moving pieces jitter by hand; resting ones are still.
 */
export function pose(keys, t, id = 1) {
  t = stepT(t);
  if (t <= keys[0][0]) { const k = keys[0]; return { x: k[1], y: k[2], r: k[3], z: k[4], sx: k[5] ?? 1, s: k[8] ?? 1, pre: t < keys[0][0] }; }
  let i = keys.length - 1; for (let j = 0; j < keys.length - 1; j++) if (t < keys[j + 1][0]) { i = j; break; }
  const a = keys[i]; let p;
  if (i === keys.length - 1) p = { x: a[1], y: a[2], r: a[3], z: a[4], sx: a[5] ?? 1, s: a[8] ?? 1 };
  else {
    const b = keys[i + 1], e = EASE[b[6] || 'out'](seg(t, a[0], b[0]));
    p = { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e), r: lerp(a[3], b[3], e), z: lerp(a[4], b[4], e), sx: lerp(a[5] ?? 1, b[5] ?? 1, e), s: lerp(a[8] ?? 1, b[8] ?? 1, e), moving: b[6] !== 'hold' };
  }
  for (let j = 0; j <= i; j++) {
    const k = keys[j]; if (!k[7]) continue;
    const s = t - k[0]; if (s < 0 || s > 0.34) continue;
    const n = Math.round(s / STEP), dec = Math.pow(0.45, n);
    p.r += k[7] * dec * (n % 2 ? -1 : 1); p.y += -2.2 * dec * (n % 2 ? 0 : 1) * Math.sign(k[7]);
  }
  if (p.moving) { const n = Math.round(t / STEP); p.x += (hash(id, n) - 0.5) * 1.4; p.y += (hash(id + 7, n) - 0.5) * 1.4; p.r += (hash(id + 3, n) - 0.5) * 0.5; }
  return p;
}
/** Draw a piece at its keyed pose; nothing before its first key. Returns the pose. */
export function putK(g, S, keys, t, id) { if (stepT(t) < keys[0][0]) return null; const p = pose(keys, t, id); put(g, S, p.x, p.y, p.r, p.z, p.sx, p.s); return p; }
/** Slapped on at t0: two drawings, the first higher, larger and tilted. */
export const slap = (t0, x, y, r, dx = -16, dy = -24) => [[t0 - 0.17, x + dx, y + dy, r - 5, 4.5, 1, null, 0, 1.12], [t0, x, y, r, 0, 1, 'in', 0.9, 1.0]];
/** Slides in from (x+fx, y+fy) between t0 and t1, overshoots and settles. */
export const slide = (t0, t1, x, y, r, fx, fy, fr = 0, land = 0.8) => [[t0, x + fx, y + fy, r + fr, 2.0, 1], [t1, x, y, r, 0, 1, 'back', land]];

// —— camera: a rostrum over the table ——
/** keys: [t, cx, cy, z, ease]; zoom in log space. */
export function camTrack(keys, t) {
  let k = keys.length - 1; for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) { k = i; break; }
  if (k === keys.length - 1 || t <= keys[0][0]) { const a = t <= keys[0][0] ? keys[0] : keys[k]; return { cx: a[1], cy: a[2], z: a[3] }; }
  const a = keys[k], b = keys[k + 1], p = EASE[b[4] || 'io'](seg(t, a[0], b[0]));
  return { cx: lerp(a[1], b[1], p), cy: lerp(a[2], b[2], p), z: Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), p)) };
}
export const applyCam = (g, c) => { g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, H / 2); g.scale(c.z, c.z); g.translate(-c.cx, -c.cy); };
/** World point to frame point under camera c. */
export const toScreen = (c, p) => [W / 2 + (p[0] - c.cx) * c.z, H / 2 + (p[1] - c.cy) * c.z];

// —— data engraving ——
/**
 * A value as an engraved block, bottom-left at (x, y), grown to k: horizontal lines at pitch px whose width swells
 * toward the top, cross-hatching near the peak, a thin ochre wash and a double-rule base. Draw it into its own canvas
 * and make a sprite of it, or straight onto the table.
 */
export function engraving(g, x, y, w, h, k = 1, { pitch = 7, ink = PAL.ink, wash = PAL.ochre } = {}) {
  const hh = h * clamp(k); if (hh <= 0) return;
  g.save();
  g.globalAlpha = 0.22; g.fillStyle = wash; g.fillRect(x, y - hh, w, hh); g.globalAlpha = 1;
  g.strokeStyle = ink;
  for (let yy = 0; yy < hh; yy += pitch) {
    const u = yy / Math.max(h, 1); g.lineWidth = 0.8 + 3.4 * u;
    g.beginPath(); g.moveTo(x + 2, y - yy - pitch / 2); g.lineTo(x + w - 2, y - yy - pitch / 2 + Math.sin(yy * 0.3) * 0.6); g.stroke();
  }
  g.lineWidth = 1; g.beginPath();
  for (let d = -hh * 0.25; d < w; d += pitch * 1.4) { g.moveTo(x + Math.max(0, d), y - hh + Math.max(0, -d)); g.lineTo(x + Math.min(w, d + hh * 0.25), y - hh + Math.min(hh * 0.25, w - d) - Math.max(0, d + hh * 0.25 - w)); }
  g.stroke();
  g.lineWidth = 2; g.strokeRect(x, y - hh, w, hh);
  g.beginPath(); g.moveTo(x - 30, y + 4); g.lineTo(x + w + 30, y + 4); g.moveTo(x - 30, y + 10); g.lineTo(x + w + 30, y + 10); g.stroke();
  g.restore();
}
