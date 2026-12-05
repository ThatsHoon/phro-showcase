import { clamp } from './lib.js';

export const W = 1920, H = 1080;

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
