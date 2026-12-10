// Mid-century Cartoon: the manual's furniture (camera, ground, numbered medallion, call-out, tag, step header,
// two-plate label, iris and colour-block wipe).
// Adapted from Lemo-Opuscar styles/midcentury-toon/demo (MIT). Cut out of film.js, where these helpers were tangled
// with the film's scenes and its content file: cam, w2s, pop, floor, medallionAt / medallion, callout, tag,
// stepHeader and the transition block of renderFilm. Left out: the scenes, the product, the route generator, the
// caption card, voice and sound events. Changed: colours come in as options instead of the film's palette object,
// fonts are the installed ones (FONT in toon.js), and labels report must-read text to the flow check.
import { W, H } from '/core/flow.js';
import { PAL, FONT, shape, plane, ink, star, text, measure, fit, dashed, ellipse, rect, rrect, back, seg, clamp, TAU } from './toon.js';
import { icon } from './icons.js';

const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/** A wall is tint(col, .45), a floor shade(col, .16). */
export const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, PAL.ink, k);

/** The stand camera: c = { cx, cy, z, r }. Wrap in ctx.save() / ctx.restore(). */
export function cam(ctx, c) { ctx.translate(W / 2, H / 2); ctx.scale(c.z ?? 1, c.z ?? 1); ctx.rotate(c.r ?? 0); ctx.translate(-c.cx, -c.cy); }
export const w2s = (x, y, c) => { const dx = x - c.cx, dy = y - c.cy, co = Math.cos(c.r || 0), si = Math.sin(c.r || 0), z = c.z ?? 1; return [W / 2 + z * (co * dx - si * dy), H / 2 + z * (si * dx + co * dy)]; };
/** Pop-in: 0 before t0, overshoots, exactly 1 from t0 + d on. */
export const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);

/** A scene is one colour plane, a darker floor band and a horizon line with gaps. Never a drawn room. */
export function ground(ctx, col, floorY, o = {}) {
  ctx.fillStyle = col; ctx.fillRect(-4000, -4000, 9920, 9080);
  plane(ctx, rect(-2000, floorY, 6000, 2000), o.floor || shade(col, 0.16), { grain: 0.3 });
  ink(ctx, [[o.x0 ?? 100, floorY], [o.x1 ?? W - 100, floorY + 2]], 4, { breaks: 0.3, seed: 801 });
}

// the box of a text drawn in the current transform, in frame pixels
function report(ctx, read, id, str, x, y, w, px, align) {
  const m = ctx.getTransform(), x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const a = m.transformPoint({ x: x0, y: y - px * 0.82 }), b = m.transformPoint({ x: x0 + w, y: y + px * 0.2 });
  read(id, str, a.x, a.y, b.x - a.x, b.y - a.y);
}
/**
 * Two-plate lettering that pops in: k from pop(). o: px, font (family list), weight, fill, plate, off, align.
 * With read and id it is a must-read string, reported once it has landed (k === 1).
 */
export function label(ctx, read, id, str, x, y, k = 1, o = {}) {
  if (k <= 0) return;
  const px = o.px ?? 56, font = `${o.weight ?? 900} ${px}px ${o.font ?? FONT.ko}`, align = o.align ?? 'center';
  ctx.save(); ctx.translate(x, y - px * 0.35); ctx.scale(k, k); ctx.translate(-x, -(y - px * 0.35));
  text(ctx, str, x, y, { font, fill: o.fill ?? PAL.ink, plate: o.plate ?? null, off: o.off, align, seed: o.seed ?? 3, track: o.track ?? 0 });
  if (read && id && k === 1) report(ctx, read, id, str, x, y, measure(ctx, str, font, o.track ?? 0), px, align);
  ctx.restore();
}

/**
 * The numbered medallion: a white starburst, a colour disc, an icon or a big numeral, and a small ink badge with
 * the number when there is an icon. k from pop(). o: n (number), fill, icon (name in icons.js), main, dark, rot.
 */
export function medallion(ctx, x, y, r, k = 1, o = {}) {
  if (k <= 0) return;
  const n = o.n ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.18, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: n * 0.2 + (o.rot ?? 0), grain: 0.1 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: o.fill ?? PAL.blue, line: 4.5, seed: 300 + n, grain: 0.35 });
  if (o.icon) {
    icon(ctx, o.icon, 0, 6, r * 1.25, { main: o.main ?? PAL.teal, light: PAL.white, dark: o.dark ?? PAL.tealD });
    shape(ctx, ellipse(-r * 0.74, -r * 0.74, r * 0.3, r * 0.3, 30), { fill: PAL.ink, line: 0, seed: 310 + n, grain: 0.1, off: [0, 0] });
    text(ctx, String(n), -r * 0.74, -r * 0.74 + r * 0.14, { font: `600 ${Math.round(r * 0.4)}px ${FONT.slab}`, fill: PAL.paper, align: 'center' });
  } else text(ctx, String(n), 0, r * 0.38, { font: `600 ${Math.round(r * 1.1)}px ${FONT.slab}`, fill: PAL.ink, plate: PAL.white, off: [5, 5], align: 'center' });
  ctx.restore();
}

/** Detail tag: a paper card with a turning star, popping at t0 beside what it explains. Returns its box. */
export function tag(ctx, read, id, t, t0, str, x, y, o = {}) {
  const k = pop(t, t0); if (k <= 0) return null;
  const f = fit(ctx, str, `500 {px}px ${FONT.sans}`, o.px || 36, o.maxW || 620, 2, 28);
  const w = Math.max(...f.lines.map((l) => measure(ctx, l, f.font))) + 96, h = 30 + f.lines.length * f.px * 1.2;
  const X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.save(); ctx.translate(X + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(X + w / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: PAL.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 38, y + h / 2, 17, { n: 8, inner: 0.42, fill: o.accent ?? PAL.coral, off: [0, 0], rot: t * 0.6 });
  f.lines.forEach((l, i) => text(ctx, l, X + 66, y + 15 + f.px * 0.92 + i * f.px * 1.2, { font: f.font, fill: PAL.ink }));
  if (read && id && k === 1) read(id, str, X + 66, y + 15, w - 96, f.lines.length * f.px * 1.2);
  ctx.restore();
  return { x: X, y, w, h };
}

/** The round call-out: a detail view drawn by inner(ctx) at native scale, with a dashed leader to its subject. */
export function callout(ctx, t, t0, cx, cy, r, inner, bg, leader) {
  const k = back(seg(t, t0, t0 + 0.32), 1.5); if (k <= 0) return;
  const R = r * k;
  if (leader) {
    const a = Math.atan2(leader[1] - cy, leader[0] - cx);
    dashed(ctx, [[cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)], leader], 4, 14, 10, -t * 40, PAL.ink, clamp(k));
    shape(ctx, ellipse(leader[0], leader[1], 9, 9, 12), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
  }
  shape(ctx, ellipse(cx, cy, R + 16, R + 16, 72), { fill: PAL.paper, line: 4.5, seed: 720, grain: 0.15, breaks: 0.05 });
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = bg; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 72), 4, { closed: true, seed: 721, breaks: 0.1 });
}

/** Step header, top left: an ink disc with a paper numeral and the step title on a cream plate. k 0..1 slides it in. */
export function stepHeader(ctx, read, id, k, num, title, o = {}) {
  if (k <= 0) return;
  const px = o.px ?? 64, font = `${o.weight ?? 900} ${px}px ${o.font ?? FONT.ko}`;
  ctx.save(); ctx.translate(-(1 - k) * 520, 0);
  shape(ctx, ellipse(128, 132, 54, 54, 40), { fill: PAL.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  text(ctx, String(num), 128, 154, { font: `600 62px ${FONT.slab}`, fill: PAL.paper, align: 'center' });
  text(ctx, title, 204, 156, { font, fill: PAL.ink, plate: PAL.white, off: [4, 4] });
  if (read && id && k === 1) report(ctx, read, id, title, 204, 156, measure(ctx, title, font), px, 'left');
  ctx.restore();
}

/** Iris: inside() is drawn within a circle with an ink rim. Grow r from a medallion's radius to 1250 to change scene. */
export function iris(ctx, cx, cy, r, inside) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); inside(ctx); ctx.restore();
  ink(ctx, ellipse(cx, cy, r, r, 90), 7, { closed: true, seed: 960 });
}
/** Colour-block wipe: inside() slides in from the right ('side') or rises from the bottom ('up') behind an ink edge. k 0..1. */
export function wipe(ctx, k, from, inside) {
  ctx.save(); ctx.beginPath();
  if (from === 'side') ctx.rect(W * (1 - k), 0, W, H); else ctx.rect(0, H * (1 - k), W, H);
  ctx.clip(); inside(ctx); ctx.restore();
  if (k > 0 && k < 1) { if (from === 'side') ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 }); else ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 6, { seed: 963 }); }
}
