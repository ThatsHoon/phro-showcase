// Constructivist Montage: real material printed ink-on-paper with one red, cut on a machine beat, type on a -18° axis.
// Adapted from Lemo-Opuscar styles/kino-montage/demo (MIT). The demo is one page (index.html) whose drawing helpers sit
// beside the film's scenes; the helpers are cut out here into one file and take the 2D context as their first argument.
// Left out: the film's scenes, its archive clips, narration, subtitles, sound events and data. Added here: the print
// grade (done in Python by the demo's tools/prep.py) as a canvas function, so a flow's own captures become the same
// two-tone print, and text registration through the flow's read(). Fonts are installed ones (see THEME.md).
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, hash, mulberry } from '/core/lib.js';

export const C = { red: '#D52B1E', ink: '#141210', paper: '#EDE4D0' };
const INK_RGB = [20, 18, 16], PAPER_RGB = [237, 228, 208];
export const AXIS = -18 * Math.PI / 180;           // the constructivist axis
export const WIPE_A = 72 * Math.PI / 180;           // the red wipe runs perpendicular to it
export const BPM = 120, BEAT = 60 / BPM, BAR = 4 * BEAT, FPS = 24;

// Font stacks. SC: heavy Korean display (Noto Sans CJK KR 900). OSW: condensed numbers and Latin display (stands in for
// Oswald). MONO: footage and source tags (stands in for Space Mono).
export const F = {
  SC: '"Noto Sans CJK KR", "Noto Sans KR", sans-serif',
  OSW: '"Liberation Sans Narrow", "Noto Sans CJK KR", sans-serif',
  MONO: '"Liberation Mono", "Noto Sans Mono CJK KR", monospace',
};
export const FONTS = ['900 60px "Noto Sans CJK KR"', '700 60px "Noto Sans CJK KR"', '700 60px "Liberation Sans Narrow"', '700 20px "Liberation Mono"'];

/** 1 before t0, 0 once landed: an element arriving along an axis with an ease-out and a hard stop. */
export const slam = (t, t0, d = 0.12) => 1 - eo(seg(t, t0, t0 + d));
const frameNo = (t) => Math.floor(t * FPS + 1e-6);

export function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
export function withClip(g, pts, fn) { g.save(); poly(g, pts); g.clip(); fn(); g.restore(); }
/** A band (girder) of length L and thickness T centred at (x, y), turned by a. */
export function band(g, x, y, L, T, a, fill) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = fill; g.fillRect(-L / 2, -T / 2, L, T); g.restore(); }
/** A window cut along the axis: a parallelogram whose top and bottom edges run at angle a. */
export function slant(x0, x1, yTop, yBot, a = AXIS) { const k = Math.tan(a); return [[x0, yTop + k * (x0 - x1)], [x1, yTop], [x1, yBot], [x0, yBot + k * (x0 - x1)]]; }
/** A point on a band's centre line at x, offset d along its normal (place type from here, never by eye). */
export const onBand = (bx, by, a, x, d = 0) => [x - Math.sin(a) * d, by + Math.tan(a) * (x - bx) + Math.cos(a) * d];

/** Cover-fit an image into a rect, keeping focus (fx, fy) centred where it can; zoom > 1 pushes in. */
export function cover(g, im, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1) {
  if (!im) { g.fillStyle = '#555'; g.fillRect(x, y, w, h); return; }
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  const s = Math.max(w / iw, h / ih) * zoom, dw = iw * s, dh = ih * s;
  const ox = clamp(x + w / 2 - fx * dw, x + w - dw, x), oy = clamp(y + h / 2 - fy * dh, y + h - dh, y);
  g.drawImage(im, ox, oy, dw, dh);
}
/** A frame of a sequence (video frames passed as an array of images) at local time lt; mode clamp, loop, ping or rev. */
export function pick(frames, lt, speed = 1, mode = 'clamp') {
  if (!frames?.length) return null;
  let i = Math.floor(lt * speed * FPS + 1e-6); const n = frames.length;
  if (mode === 'loop') i = ((i % n) + n) % n;
  else if (mode === 'ping') { const p = Math.max(1, 2 * n - 2); i = ((i % p) + p) % p; if (i >= n) i = p - i; }
  else if (mode === 'rev') i = n - 1 - clamp(i, 0, n - 1);
  return frames[clamp(i, 0, n - 1)];
}

export function measure(g, s, family, size, wt = 700, ls = 0) {
  g.save(); g.font = `${wt} ${size}px ${family}`; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w;
}
/**
 * Type as structure. Draws s at (x, y) (baseline) turned by o.ang, with an optional solid block behind (o.bg, o.pad).
 * With read and an id the turned box is registered for the check. Returns the screen box and the advance w.
 * o: size, font (F.SC default), wt, fill, bg, pad, ang, ls (letter spacing px), align, alpha.
 */
export function txt(g, read, id, s, x, y, o = {}) {
  const size = o.size || 60, font = o.font || F.SC, sc = font === F.SC, wt = o.wt || (sc ? 900 : 700);
  g.save(); g.translate(x, y); g.rotate(o.ang || 0); if (o.alpha != null) g.globalAlpha *= o.alpha;
  g.font = `${wt} ${size}px ${font}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.letterSpacing = (o.ls || 0) + 'px';
  const tw = g.measureText(s).width;
  const asc = size * (sc ? 0.88 : 0.78), desc = size * (sc ? 0.14 : 0.06);
  const ax = o.align === 'right' ? -tw : o.align === 'center' ? -tw / 2 : 0, pad = o.pad ?? 0;
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(ax - pad, -asc - pad, tw + pad * 2, asc + desc + pad * 2); }
  g.fillStyle = o.fill || C.ink; g.fillText(s, ax, 0);
  const m = g.getTransform(), pts = [[ax, -asc], [ax + tw, -asc], [ax, desc], [ax + tw, desc]].map(([u, v]) => [m.a * u + m.c * v + m.e, m.b * u + m.d * v + m.f]);
  g.restore();
  const box = { x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])) };
  if (read && id && (o.alpha ?? 1) > 0.9) read(id, s, box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  return Object.assign(box, { w: tw });
}
/** One registered text drawn in several pieces (a big number and its unit, stacked type). */
export function reg(read, id, text, boxes) {
  if (!read || !boxes.length) return;
  const x0 = Math.min(...boxes.map((b) => b.x0)), y0 = Math.min(...boxes.map((b) => b.y0));
  read(id, text, x0, y0, Math.max(...boxes.map((b) => b.x1)) - x0, Math.max(...boxes.map((b) => b.y1)) - y0);
}
/** A footage or source tag: small mono capitals on an ink (or red) tab. Texture, never registered. */
export function tag(g, s, x, y, o = {}) {
  txt(g, null, null, s, x, y, { font: F.MONO, wt: 700, size: o.size || 18, fill: o.fill || C.paper, bg: o.bg || C.ink, pad: 6, ang: o.ang || 0, ls: 1, align: o.align });
}
/** Per-frame flicker inside a window of archive material (±k). */
export function flicker(g, t, x, y, w, h, k = 0.05) {
  const f = hash(frameNo(t) * 3.1) - 0.5;
  g.fillStyle = f > 0 ? `rgba(237,228,208,${f * k})` : `rgba(20,18,16,${-f * k})`; g.fillRect(x, y, w, h);
}
/** One and a half frames of paper over a window at a cut or a freeze. */
export function flash(g, t, t0, x = 0, y = 0, w = W, h = H, a = 0.6) {
  if (t >= t0 && t < t0 + 1.5 / FPS) { g.fillStyle = `rgba(237,228,208,${a})`; g.fillRect(x, y, w, h); }
}
/** Frame shake after hits [[t, amplitude px], ...]: exp(-14·Δt). Returns [dx, dy] for g.setTransform. */
export function shake(t, hits) {
  let x = 0, y = 0;
  for (const [th, amp] of hits) { const d = t - th; if (d < 0 || d > 0.35) continue; const e = Math.exp(-d * 14) * amp; x += Math.sin(d * 90) * e; y += Math.cos(d * 77) * e * 0.7; }
  return [x, y];
}
/** The red marker: a multiply bar over a line, growing left to right with p. */
export function marker(g, x, y, w, h, p) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = C.red; g.fillRect(x, y, w * clamp(p), h); g.restore();
}
/** A hand-drawn red ellipse round a heading or an object, drawn with p (a little past a full turn). */
export function ring(g, x, y, rx, ry, p, width = 12, start = -1.9) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = C.red; g.lineWidth = width; g.lineCap = 'round';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, start, start + clamp(p) * 2 * Math.PI * 1.05); g.stroke(); g.restore();
}
/** The red wipe: a 260 px band at 72° crossing the frame with p (0..1); prev() is drawn ahead of it, next() behind it. */
export function wipe(g, p, prev, next) {
  const xc = lerp(-700, W + 700, eio(p)), dx = Math.cos(WIPE_A) / Math.sin(WIPE_A) * H / 2;
  prev();
  g.save(); poly(g, [[W - xc - dx, 0], [-2000, 0], [-2000, H], [W - xc + dx, H]]); g.clip(); next(); g.restore();
  band(g, W - xc, H / 2, 260, 3000, WIPE_A - Math.PI / 2, C.red);
}

/**
 * The print grade: any image (a capture, a still, a video frame) becomes the one two-tone print, ink to paper.
 * Luminance, a percentile stretch (lo/hi), an S-curve of strength s, then mapped onto INK..PAPER. Call once in setup.
 * Documents keep more of their paper: s 0.18. Returns a canvas.
 */
export function print(im, { lo = 0.7, hi = 99.5, s = 0.32 } = {}) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h), px = d.data, n = w * h, L = new Float32Array(n), hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; L[i] = l; hist[Math.min(255, (l * 255) | 0)]++; }
  const pct = (q) => { let acc = 0; for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc >= n * q / 100) return k / 255; } return 1; };
  const a = pct(lo), b = Math.max(a + 1 / 255, pct(hi));
  for (let i = 0; i < n; i++) {
    const v = clamp((L[i] - a) / (b - a)), g2 = clamp(v + s * (v - 0.5) * (1 - Math.abs(2 * v - 1)) * 2);
    for (let k = 0; k < 3; k++) px[i * 4 + k] = INK_RGB[k] + (PAPER_RGB[k] - INK_RGB[k]) * g2;
  }
  x.putImageData(d, 0, 0);
  return c;
}

/** The paper fibre: one seeded texture, multiplied over the whole frame at α 0.5. Make once, apply last. */
export function makeFibre(seed = 1930) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const f = c.getContext('2d'), d = f.createImageData(W, H), r = mulberry(seed);
  for (let i = 0; i < W * H; i++) { const v = 235 + r() * 20 - (r() < 0.002 ? 60 : 0); d.data[i * 4] = v; d.data[i * 4 + 1] = v * 0.985; d.data[i * 4 + 2] = v * 0.96; d.data[i * 4 + 3] = 255; }
  f.putImageData(d, 0, 0);
  return c;
}
export function fibre(g, tex) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.drawImage(tex, 0, 0); g.restore();
}
