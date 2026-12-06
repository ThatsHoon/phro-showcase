import { clamp } from './lib.js';

// The frame is the canvas in index.html. `flow.mjs init <dir> <theme> <format>` writes its size.
const canvas = document.getElementById('c');
export const W = canvas?.width ?? 1920, H = canvas?.height ?? 1080;
export const FORMAT = W === H ? 'square' : W / H > 2.4 ? 'banner' : W > H ? 'wide' : H / W > 1.4 ? 'tall' : 'portrait';
// Scale for type and spacing: 1 in every format but the banner, whose short side is 800.
export const UNIT = Math.min(W, H) / 1080;

const box = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

/**
 * Where things go in this format. `note` holds the one line of words, `lead` the thing to notice,
 * `sides` what explains it. kind 'solo' has no sides, 'pair' one, 'trio' two.
 * wide: note on top, sides left, lead right.   banner: note | sides | lead in one row.
 * square, portrait, tall: note on top, lead under it, sides below the lead.
 * o.lead is the lead's share of the body (default 0.6), o.note false drops the note zone.
 */
export function zones(kind = 'pair', o = {}) {
  const m = o.m ?? Math.round((FORMAT === 'banner' ? 64 : 72) * UNIT), gap = o.gap ?? Math.round(28 * UNIT), share = o.lead ?? 0.6;
  const safe = box(m, m, W - 2 * m, H - 2 * m);
  let note = null, body = safe;
  if (o.note !== false) {
    if (FORMAT === 'banner') { const w = safe.w * 0.23; note = box(safe.x, safe.y, w, safe.h); body = box(safe.x + w + gap, safe.y, safe.w - w - gap, safe.h); }
    else { const h = (FORMAT === 'wide' ? 132 : 200) * UNIT; note = box(safe.x, safe.y, safe.w, h); body = box(safe.x, safe.y + h + gap, safe.w, safe.h - h - gap); }
  }
  const n = kind === 'solo' ? 0 : kind === 'trio' ? 2 : 1;
  if (!n) return { format: FORMAT, safe, note, lead: body, sides: [] };
  if (FORMAT === 'wide') {
    const sw = (body.w - gap) * (1 - share), sh = (body.h - gap * (n - 1)) / n;
    return { format: FORMAT, safe, note, lead: box(body.x + sw + gap, body.y, body.w - sw - gap, body.h), sides: Array.from({ length: n }, (_, i) => box(body.x, body.y + i * (sh + gap), sw, sh)) };
  }
  if (FORMAT === 'banner') {
    const lw = (body.w - gap * n) * (n === 2 ? 0.44 : share), sw = (body.w - gap * n - lw) / n;
    return { format: FORMAT, safe, note, lead: box(body.x + n * (sw + gap), body.y, lw, body.h), sides: Array.from({ length: n }, (_, i) => box(body.x + i * (sw + gap), body.y, sw, body.h)) };
  }
  const lh = (body.h - gap) * share, rest = box(body.x, body.y + lh + gap, body.w, body.h - lh - gap);
  const row = FORMAT === 'square' && n === 2;
  const sides = Array.from({ length: n }, (_, i) => row
    ? box(rest.x + i * ((rest.w - gap) / 2 + gap), rest.y, (rest.w - gap) / 2, rest.h)
    : box(rest.x, rest.y + i * ((rest.h - gap * (n - 1)) / n + gap), rest.w, (rest.h - gap * (n - 1)) / n));
  return { format: FORMAT, safe, note, lead: box(body.x, body.y, body.w, lh), sides };
}

/** Load a captured screen, a still or a video frame from the flow's own folder ('assets/result.png'). Call in `setup`. */
export function loadImage(src) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error(`image ${src} did not load`));
    img.src = src;
  });
}

/**
 * Draw an image inside box b. fit 'cover' fills the box and crops around focus [u, v] (0..1 of the image);
 * 'contain' shows it whole. zoom > 1 pushes in on the focus. Returns the drawn rect and at(u, v):
 * where a point of the image landed in the frame, so a mark sits on the value it points at.
 */
export function picture(g, img, b, { fit = 'cover', focus = [0.5, 0.5], zoom = 1, radius = 0, alpha = 1 } = {}) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const k = (fit === 'cover' ? Math.max(b.w / iw, b.h / ih) : Math.min(b.w / iw, b.h / ih)) * zoom;
  const dw = iw * k, dh = ih * k;
  const pos = (size, span, f) => (size <= span ? (span - size) / 2 : clamp(span / 2 - f * size, span - size, 0));
  const x = b.x + pos(dw, b.w, focus[0]), y = b.y + pos(dh, b.h, focus[1]);
  g.save();
  g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, radius); g.clip();
  g.globalAlpha *= alpha; g.imageSmoothingQuality = 'high';
  g.drawImage(img, x, y, dw, dh);
  g.restore();
  return { x, y, w: dw, h: dh, at: (u, v) => [x + u * dw, y + v * dh] };
}

export function measure(pts) {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return acc;
}

export function along(pts, p) {
  const acc = measure(pts), d = clamp(p) * acc[acc.length - 1];
  let i = 1;
  while (i < pts.length - 1 && acc[i] < d) i++;
  const span = acc[i] - acc[i - 1] || 1, u = (d - acc[i - 1]) / span;
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
}

export function part(pts, a, b = null) {
  const [from, to] = b === null ? [0, a] : [a, b];
  const acc = measure(pts), total = acc[acc.length - 1], d0 = clamp(from) * total, d1 = clamp(to) * total;
  if (d1 <= d0) return [];
  const out = [along(pts, from)];
  for (let i = 1; i < pts.length - 1; i++) if (acc[i] > d0 && acc[i] < d1) out.push(pts[i]);
  out.push(along(pts, to));
  return out;
}

export function elbow(a, b, r = 28, bias = 0.5) {
  const mx = a[0] + (b[0] - a[0]) * bias, pts = [a];
  if (Math.abs(b[1] - a[1]) < 1) return [a, b];
  const sy = Math.sign(b[1] - a[1]), n = 8, q = Math.min(r, Math.abs(b[1] - a[1]) / 2, Math.abs(mx - a[0]), Math.abs(b[0] - mx));
  const sx1 = Math.sign(mx - a[0]) || 1, sx2 = Math.sign(b[0] - mx) || 1;
  for (let i = 0; i <= n; i++) { const u = i / n * Math.PI / 2; pts.push([mx - sx1 * q + sx1 * q * Math.sin(u), a[1] + sy * q * (1 - Math.cos(u))]); }
  for (let i = 0; i <= n; i++) { const u = i / n * Math.PI / 2; pts.push([mx + sx2 * q * (1 - Math.cos(u)), b[1] - sy * q + sy * q * Math.sin(u)]); }
  pts.push(b);
  return pts;
}

export function typed(text, p) {
  const chars = [...text];
  return chars.slice(0, Math.round(clamp(p) * chars.length)).join('');
}

export const stagger = (t, start, gap, i, dur) => clamp((t - start - gap * i) / dur);

export async function defineFlow({ dur, poster = dur, fonts = [], setup = null, draw }) {
  const canvas = document.getElementById('c'), g = canvas.getContext('2d');
  await Promise.all(fonts.map((f) => document.fonts.load(f)));
  const state = setup ? await setup(g) : null;
  let reads = [];
  const read = (id, text, x, y, w, h) => { reads.push({ id, text, x0: x, y0: y, x1: x + w, y1: y + h }); };
  window.DUR = dur;
  window.SIZE = { w: W, h: H, format: FORMAT };
  window.POSTER = poster;
  window.render = (t) => {
    reads = [];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowColor = 'transparent';
    g.clearRect(0, 0, W, H);
    draw(g, clamp(t, 0, dur), read, state);
  };
  window.TEXTS = (t) => { window.render(t); return reads; };
  window.READY = true;
}

export function say(g, read, id, text, x, y, alpha = 1) {
  const m = g.measureText(text), w = m.width;
  const left = g.textAlign === 'center' ? x - w / 2 : g.textAlign === 'right' ? x - w : x;
  const up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
  if (alpha >= 0.9 && g.globalAlpha >= 0.9) read(id, text, left, y - up, w, up + down);
  g.save(); g.globalAlpha *= alpha; g.fillText(text, x, y); g.restore();
  return w;
}
