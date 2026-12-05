import { say, along, part, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, TAU } from '/core/lib.js';
import * as K from '/themes/dark-keynote/engine.js';

export const INK = '#12210A';

const white = (a) => `rgba(255,255,255,${a})`;
const accent = (a) => K.rgba(K.PAL.accent, a);
const put = (g, read, id, text, x, y) => (id ? say(g, read, id, text, x, y) : g.fillText(text, x, y));

export function stage(g, [x, y, zoom], lx, ly) {
  K.bg(g, { cy: H * 0.42, lift: 1.25 });
  K.glow(g, lx, ly, 760, K.PAL.accent, 0.07);
  K.grid(g, { ox: W / 2 - x * zoom, oy: H / 2 - y * zoom, scale: zoom, alpha: 0.9 });
  K.camera({ x, y, zoom }).apply(g, 0);
}

export function finish(g, kicker) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  K.vignette(g, 0.42);
  g.font = K.font(22, 500, 'mono'); g.fillStyle = K.PAL.dim; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.letterSpacing = '4px'; g.fillText(kicker, 84, 104); g.letterSpacing = '0px';
}

export function rise(g, t, at, draw) {
  const k = eo(seg(t, at, at + 0.45));
  g.save(); g.globalAlpha *= lerp(0.5, 1, k); g.translate(0, (1 - k) * 24);
  draw(); g.restore();
}

export function wire(g, path, p = 1, lit = 0) {
  const pts = part(path, p);
  if (pts.length < 2) return;
  g.save(); g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = white(0.16);
  if (lit > 0) { g.strokeStyle = accent(lit); g.shadowColor = accent(0.6); g.shadowBlur = 10; }
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}

export function pulse(g, path, p) {
  if (p <= 0 || p >= 1) return;
  const tail = []; for (let i = 0; i <= 14; i++) tail.push(along(path, Math.max(0, p - 0.2 + 0.2 * i / 14)));
  K.trail(g, tail, { width: 7 });
  const [x, y] = along(path, p);
  K.glow(g, x, y, 70, K.PAL.accent, 0.35);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
}

export function dot(g, x, y, on = 1) {
  g.fillStyle = K.mix('#5C6272', K.PAL.accent, on); g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
}

export function tick(g, cx, cy, s, p, color = INK) {
  const pts = part([[cx - s * 0.5, cy + s * 0.02], [cx - s * 0.12, cy + s * 0.38], [cx + s * 0.55, cy - s * 0.36]], p);
  if (pts.length < 2) return;
  g.save(); g.strokeStyle = color; g.lineWidth = s * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}

export function ring(g, x, y, w, h, r, p) {
  if (p <= 0 || p >= 1) return;
  const d = 26 * eo(p);
  g.save(); g.lineWidth = 2; g.strokeStyle = accent(0.55 * (1 - p));
  K.rr(g, x - d, y - d, w + d * 2, h + d * 2, r + d); g.stroke(); g.restore();
}

export function block(g, x, y, w, h, r, sweep = null) {
  const path = new Path2D(); path.roundRect(x, y, w, h, r);
  K.litShape(g, path, { bbox: [x, y, w, h], sweep: sweep > 0 && sweep < 1 ? sweep : null });
}

export function lit(g, x, y, w, h, r, on) {
  if (on <= 0) return;
  g.save(); K.rr(g, x, y, w, h, r);
  g.fillStyle = accent(0.1 * on); g.fill();
  g.lineWidth = 1.5; g.strokeStyle = accent(on); g.shadowColor = accent(0.7 * on); g.shadowBlur = 24 * on; g.stroke(); g.restore();
}

export function chip(g, x, y, w, h, r, on = 0) {
  g.save(); g.lineWidth = 1.5; g.strokeStyle = white(0.16); K.rr(g, x, y, w, h, r); g.stroke(); g.restore();
  lit(g, x, y, w, h, r, on);
}

export function slot(g, x, y, w, h, r, a = 1) {
  if (a <= 0) return;
  g.save(); g.setLineDash([8, 10]); g.lineWidth = 1.5; g.strokeStyle = white(0.16 * a);
  K.rr(g, x, y, w, h, r); g.stroke(); g.restore();
}

export function bar(g, x, y, w, h = 14, a = 0.1) {
  g.fillStyle = white(a); K.rr(g, x, y, w, h, h / 2); g.fill();
}

export function rowOn(g, x, y, w, h, r, p) {
  if (p <= 0) return;
  g.save(); K.rr(g, x, y, w, h, r); g.clip();
  g.fillStyle = accent(0.14 * p); g.fillRect(x, y, w * p, h);
  g.fillStyle = K.PAL.accent; g.shadowColor = accent(0.9); g.shadowBlur = 18; g.fillRect(x, y + h / 2 * (1 - p), 5, h * p);
  g.restore();
}

export function tag(g, read, id, text, x, y, h, right = false) {
  g.save(); g.font = K.font(h * 0.6, 500); g.textBaseline = 'middle'; g.textAlign = 'left';
  const w = g.measureText(text).width + h, x0 = right ? x - w : x;
  g.fillStyle = K.PAL.surf2; K.rr(g, x0, y, w, h, h / 2); g.fill();
  chip(g, x0, y, w, h, h / 2);
  g.fillStyle = '#A4AABA'; put(g, read, id, text, x0 + h / 2, y + h / 2 + 1);
  g.restore();
  return w;
}

export function pill(g, read, id, text, x, y, h, { pop = 1, sweep = null, tick: mark = null, right = false } = {}) {
  g.save(); g.font = K.font(h * 0.54, 700); g.textBaseline = 'middle'; g.textAlign = 'left';
  const w = g.measureText(text).width + h + (mark === null ? 0 : h * 0.7), x0 = right ? x - w : x, y0 = y + (1 - pop) * 16;
  if (pop > 0) {
    g.globalAlpha *= clamp(pop * 1.5);
    const path = new Path2D(); path.roundRect(x0, y0, w, h, h / 2);
    K.litShape(g, path, { accent: true, glowR: h * 0.4, bbox: [x0, y0, w, h], sweep });
    g.fillStyle = INK; put(g, read, id, text, x0 + h / 2, y0 + h / 2 + 1);
    if (mark !== null) tick(g, x0 + w - h * 0.62, y0 + h / 2, h * 0.36, mark);
  }
  g.restore();
  return w;
}
