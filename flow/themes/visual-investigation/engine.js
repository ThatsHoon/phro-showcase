// Visual Investigation: a cold investigation desk. Captures, documents and data from one event laid on one clock so
// they check each other; frozen frames circled and magnified, the decisive line highlighted on its page, red links
// converging on the one moment every source agrees on.
// Adapted from Lemo-Opuscar styles/visual-investigation/demo (MIT): the drawing primitives of demo/index.html (txt,
// hair, rect, ring, plate, cover, tag, badge, flashRect, the grain tiles) cut out into this one file and given the
// canvas as their first argument; chart, loupe, highlight, link and readout helpers written here from STYLE.md §8.
// Left out: the archive footage, maps, sections, film.json, waveforms, voice, subtitles and mix. Fonts are installed ones.
// The evidence is the project's own: captures, logs and metrics passed to plate()/cover().
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, mulberry } from '/core/lib.js';

export { clamp, lerp, seg, eo };
export const C = { bg: '#0B0C0E', panel: '#141619', line: '#2E3238', text: '#ECEAE4', dim: '#8B9097', faint: '#4A4F57', acc: '#FF4A2E', paper: '#E4E0D4', ink: '#1D1D1B' };
export const F = { sans: '"Noto Sans CJK KR"', serif: '"Noto Serif CJK KR"', mono: '"DejaVu Sans Mono", "Noto Sans CJK KR"' };
/** Pass to defineFlow({ fonts }). */
export const FONTS = [`700 44px ${F.sans}`, `400 20px ${F.sans}`, `500 24px ${F.serif}`, `400 20px "DejaVu Sans Mono"`, `bold 20px "DejaVu Sans Mono"`];
export const FPS = 30;

let GRAIN = [];
/** Six grain tiles; call once in setup. */
export function makeGrain() {
  GRAIN = [];
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256), r = mulberry(k * 99 + 7);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() + r() + r() - 1.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); GRAIN.push(c);
  }
}

// —— primitives ——
/** Text; with read and id it is registered when mostly visible. Returns its width. */
export function txt(g, s, X, Y, o = {}, read = null) {
  g.save(); g.font = `${o.it ? 'italic ' : ''}${o.w || 400} ${o.s || 24}px ${o.f || F.sans}`; g.fillStyle = o.c || C.text; g.globalAlpha *= o.a ?? 1;
  g.textAlign = o.al || 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = (o.ls || 0) + 'px';
  if (g.globalAlpha > 0.001) g.fillText(s, X, Y);
  const w = g.measureText(s).width, vis = g.globalAlpha; g.restore();
  if (read && o.id && vis > 0.9) { const sz = o.s || 24, x0 = o.al === 'right' ? X - w : o.al === 'center' ? X - w / 2 : X; read(o.id, s, x0, Y - sz * 0.9, w, sz * 1.15); }
  return w;
}
export function hair(g, x0, y0, x1, y1, c = C.line, w = 1, dash) { g.save(); g.strokeStyle = c; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }
export function rect(g, X, Y, w, h, c = C.line, lw = 1, dash) { g.save(); g.strokeStyle = c; g.lineWidth = lw; if (dash) g.setLineDash(dash); g.strokeRect(X + 0.5, Y + 0.5, w - 1, h - 1); g.restore(); }
export function fill(g, X, Y, w, h, c) { g.fillStyle = c; g.fillRect(X, Y, w, h); }
/** Ground and nothing else. */
export const ground = (g) => fill(g, 0, 0, W, H, C.bg);

/** White flash over a rectangle when a source cuts in at `at` (3 to 4 frames). */
export function flashRect(g, t, at, X, Y, w, h, d = 0.12) { const k = 1 - seg(t, at, at + d); if (t < at || k <= 0) return; g.save(); g.globalAlpha = k; fill(g, X, Y, w, h, '#fff'); g.restore(); }
/** Cut-in opacity: ≤ 0.1 s from 0 to 1. */
export const cutIn = (t, at) => seg(t, at, at + 0.08);

/**
 * An evidence frame: the source rectangle (sx, sy, sw, sh) of img drawn into (X, Y, w, h) with the one grade
 * (greyscale, more contrast; o.doc for paper pushed to light grey), the grain (frame n), a flash and a 1 px frame.
 */
export function plate(g, img, sx, sy, sw, sh, X, Y, w, h, o = {}) {
  g.save(); g.globalAlpha *= o.a ?? 1; fill(g, X, Y, w, h, '#000');
  if (img) { g.filter = o.doc ? 'grayscale(1) contrast(1.05) brightness(0.86)' : 'grayscale(1) contrast(1.22) brightness(0.94)'; g.drawImage(img, sx, sy, sw, sh, X, Y, w, h); g.filter = 'none'; }
  if (GRAIN.length) {
    g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha *= o.doc ? 0.1 : 0.22;
    const gr = GRAIN[(o.frame ?? 0) % 6]; for (let gy = Y; gy < Y + h; gy += 256) for (let gx = X; gx < X + w; gx += 256) g.drawImage(gr, gx, gy);
  }
  g.restore();
  if (o.flash > 0) { g.save(); g.globalAlpha = o.flash * (o.a ?? 1); fill(g, X, Y, w, h, '#fff'); g.restore(); }
  rect(g, X, Y, w, h, o.border || C.line, 1);
}
/** Fill a panel without stretching (centre crop around fx, fy). Returns map(px, py): source pixel to frame point, for circles. */
export function cover(g, img, X, Y, w, h, o = {}, fx = 0.5, fy = 0.5) {
  const iw = img.width, ih = img.height; let sw = iw, sh = iw * h / w; if (sh > ih) { sh = ih; sw = ih * w / h; }
  const sx = (iw - sw) * fx, sy = (ih - sh) * fy; plate(g, img, sx, sy, sw, sh, X, Y, w, h, o); const k = w / sw;
  const map = (px, py) => [X + (px - sx) * k, Y + (py - sy) * k]; map.k = k; return map;
}

/** Source tag above a frame: a 6x12 chip and `type · source` in mono, small. Not must-read. */
export function tag(g, s, X, Y, o = {}) {
  const w = txt(g, s, X + 14, Y, { s: o.s || 17, f: F.mono, c: o.c || C.dim, w: 600, ls: 1, a: o.a ?? 1 });
  g.save(); g.globalAlpha *= o.a ?? 1; fill(g, X, Y - 12, 6, 12, o.chip || C.text); g.restore(); return w;
}

/** Red circle drawn clockwise to k (0.5 s, ease-out); at 60 % a leader and a bold label appear. side 1 right, -1 left. */
export function ring(g, cx, cy, r, k, label, { side = 1, sub = null, id = null, read = null, size = 30 } = {}) {
  if (k <= 0) return;
  g.save(); g.strokeStyle = C.acc; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * eo(k)); g.stroke(); g.restore();
  if (label && k > 0.6) {
    const a = seg(k, 0.6, 0.75), lx = cx + side * r * 0.72, ly = cy - r * 0.72, ex = lx + side * 40, ey = ly - 30;
    g.save(); g.globalAlpha *= a; hair(g, lx, ly, ex, ey, C.acc, 1.5); hair(g, ex, ey, ex + side * 14, ey, C.acc, 1.5); g.restore();
    // a dark chip behind the label, so it reads over a light capture too
    g.save(); g.font = `700 ${size}px ${F.sans}`; const lw = g.measureText(label).width; g.globalAlpha *= a * 0.88; g.fillStyle = C.bg;
    g.fillRect(side > 0 ? ex + side * 20 - 10 : ex + side * 20 - lw - 10, ey - size * 0.75, lw + 20, size * 1.4); g.restore();
    txt(g, label, ex + side * 20, ey + size * 0.35, { s: size, w: 700, al: side > 0 ? 'left' : 'right', a, id }, read);
    if (sub) txt(g, sub, ex + side * 20, ey + size * 0.35 + 26, { s: 16, f: F.mono, c: C.dim, al: side > 0 ? 'left' : 'right', a });
  }
}

/** Loupe: a crop (sx, sy, sw, sh) of the same source shown magnified in (X, Y, w, h), opening with k; keep ≤ 1 source px per screen px. */
export function loupe(g, img, sx, sy, sw, sh, X, Y, w, h, k, o = {}) {
  if (k <= 0) return;
  const e = eo(k), hh = h * e;
  g.save(); g.beginPath(); g.rect(X, Y, w, hh); g.clip();
  plate(g, img, sx, sy, sw, sh, X, Y, w, h, { ...o, border: C.acc });
  g.restore();
  rect(g, X, Y, w, hh, C.acc, 2);
}

/** Highlight the decisive line on a document: red, multiply, α 0.6, wiped left to right with k. */
export function highlight(g, X, Y, w, h, k) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.6; fill(g, X, Y, w * eo(k), h, C.acc); g.restore();
}

/** Red dashed link from a to b drawn to k (0.4 to 0.8 s). */
export function link(g, a, b, k) {
  if (k <= 0) return;
  const e = eo(k); hair(g, a[0], a[1], lerp(a[0], b[0], e), lerp(a[1], b[1], e), C.acc, 1.5, [7, 6]);
  g.save(); g.fillStyle = C.acc; g.beginPath(); g.arc(a[0], a[1], 3.5, 0, 7); g.fill(); g.restore();
}

/** Corroboration badge: a red box with a drawn tick, no words; lands at `at` with a small 1.3 to 1 settle. */
export function badge(g, X, Y, t, at) {
  const k = seg(t, at, at + 0.06); if (k <= 0) return;
  g.save(); g.globalAlpha *= k; const s = 1 + 0.3 * (1 - seg(t, at, at + 0.18)); g.translate(X, Y); g.scale(s, s);
  g.fillStyle = 'rgba(11,12,14,0.85)'; g.fillRect(-15, -15, 30, 30); g.strokeStyle = C.acc; g.lineWidth = 2; g.strokeRect(-15, -15, 30, 30);
  g.beginPath(); g.moveTo(-8, 0); g.lineTo(-2, 7); g.lineTo(9, -7); g.lineWidth = 3; g.stroke(); g.restore();
}

/** A typeset document card (a transcription of logs, messages, a report): paper, mono ink lines, each line typed in by its own k. Returns line boxes. */
export function docCard(g, X, Y, w, lines, ks, { size = 24, lh = 46, pad = 28 } = {}) {
  const h = pad * 2 + lines.length * lh - (lh - size);
  g.save(); g.filter = 'brightness(0.86)'; fill(g, X, Y, w, h, C.paper); g.filter = 'none';
  g.font = `${size}px ${F.mono}`; g.fillStyle = C.ink; g.textBaseline = 'alphabetic';
  const boxes = lines.map((s, i) => {
    const y = Y + pad + size + i * lh, n = Math.round([...s].length * clamp(ks[i] ?? 1));
    if (n > 0) g.fillText([...s].slice(0, n).join(''), X + pad, y);
    return { x: X + pad - 6, y: y - size - 4, w: g.measureText(s).width + 12, h: size + 12 };
  });
  g.restore(); rect(g, X, Y, w, h, C.line, 1);
  return boxes;
}

/** Big readout of the event clock: `T+1.84 s`, mono; red while it runs, text colour when frozen. Counters are not must-read. */
export function readout(g, sec, X, Y, { size = 96, frozen = false, prefix = 'T+' } = {}) {
  return txt(g, `${prefix}${sec.toFixed(2)}`, X, Y, { s: size, f: F.mono, w: 700, c: frozen ? C.text : C.acc });
}

/**
 * A data chart with a time axis: ax maps event seconds to x. ticks every `step` s (labels are texture), a series of
 * [sec, value 0..1] drawn up to `upTo`, and the red playhead at `now` carrying its clock.
 */
export function chart(g, { X, Y, w, h, t0 = 0, t1 = 2, step = 0.2, series = [], upTo = t1, now = null, label = (s) => s.toFixed(1) }) {
  const ax = (s) => X + (s - t0) / (t1 - t0) * w;
  fill(g, X, Y, w, h, C.panel); rect(g, X, Y, w, h);
  hair(g, X, Y + h - 30, X + w, Y + h - 30, C.faint);
  for (let s = t0; s <= t1 + 1e-6; s += step) { const x = ax(s); hair(g, x, Y + h - 30, x, Y + h - 24, C.faint); txt(g, label(s), x, Y + h - 6, { s: 14, f: F.mono, c: C.faint, al: 'center' }); }
  const pts = series.filter((p) => p[0] <= upTo);
  if (pts.length > 1) {
    g.save(); g.strokeStyle = C.text; g.lineWidth = 2; g.beginPath();
    pts.forEach(([s, v], i) => { const x = ax(s), y = Y + h - 40 - v * (h - 60); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore();
  }
  if (now !== null) { const x = ax(now); hair(g, x, Y + 6, x, Y + h - 30, C.acc, 2); }
  ax.base = Y + h - 30; ax.top = Y; return ax;
}

/** Lower third: a red bar, a place or subject name in bold, one mono line under it. */
export function lowerThird(g, name, code, X, Y, read = null, id = null) {
  fill(g, X, Y - 40, 5, 76, C.acc);
  txt(g, name, X + 24, Y, { s: 36, w: 700, id }, read);
  txt(g, code, X + 24, Y + 32, { s: 18, f: F.mono, c: C.dim, ls: 2 });
}
