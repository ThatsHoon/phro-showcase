// The sheet: one woodblock print built from cached colour blocks, printed block by block, lying on a mounting scroll
// under a camera that moves over it. Adapted from Lemo-Opuscar styles/ukiyoe/demo (MIT): cut out of main.js, where
// these helpers were tangled with the film. Changed here: the film's five views, timeline, subtitles, title, wave
// white-out, end card and sound events are gone; a view and its printing times are passed in; the title slips report
// their words to the flow check.
import { clamp, hash } from '/core/lib.js';
import { W, H, FR, PAL, TX, BRUSH, mk, inkify, stampLayer, stampFn, drawSeal, cartouche, sealCanvas, vlen } from './print.js';

/** Figures and nature step at 8 fps, rain and fast water at 12 fps. The camera moves on every frame. */
export const q8 = (t) => Math.floor(t * 8) / 8;
export const q12 = (t) => Math.floor(t * 12) / 12;
/** Registration offset of each block (0 key line, 1 blues, 2 greens, 3 reds) and the slide it makes while landing. */
export const REG = [[0, 0], [2.2, -1.3], [-1.8, 1.9], [1.5, 2.2]];
export const SHIFT = [[4, -5], [-6, 4], [5, 5], [-5, -4]];
/** Seconds one block takes to take the ink. */
export const REVEAL = 0.34;
/** Progress of a block that starts printing at t0. */
export const printed = (t, t0, d = REVEAL) => clamp((t - t0) / d);
export const FONTS = [`700 50px ${BRUSH}`];

const cache = new Map();
function block(view, name) {
  const k = view.id + ':' + name; if (cache.has(k)) return cache.get(k);
  const d = view.layers[name], c = mk(), x = c.getContext('2d');
  d.draw(x);
  const hk = hash(k.length * 7.3 + k.charCodeAt(0));
  inkify(c, { speck: d.speck ?? .3, grain: (d.grain || 0) * 1.7, gx: hk * 400 - 200, baren: d.baren ?? (d.g ? .38 : .12), bx: (hk - .5) * 300, by: (hash(hk) - .5) * 200 });
  cache.set(k, c); return c;
}

/** Camera over the scroll: { cx, cy, z, rot } to a canvas matrix. World units are sheet pixels; a sheet is 1920x1080. */
export function camMatrix(cam) {
  const c = Math.cos(cam.rot || 0) * cam.z, s = Math.sin(cam.rot || 0) * cam.z;
  return [c, s, -s, c, W / 2 - (c * cam.cx - s * cam.cy), H / 2 - (s * cam.cx + c * cam.cy)];
}
/** The matrix of a sheet whose left edge is at world x0. */
export const at = (M, x0, y0 = 0) => [M[0], M[1], M[2], M[3], M[4] + M[0] * x0 + M[2] * y0, M[5] + M[1] * x0 + M[3] * y0];

/** The mounting scroll from world x0 to x1: tan paper, darker bands above and below. Draw before the sheets. */
export function mount(ctx, M, x0 = -400, x1 = W + 400, band = [-430, 1510]) {
  ctx.save(); ctx.setTransform(...M);
  ctx.fillStyle = PAL.mount; ctx.fillRect(x0, band[0], x1 - x0, band[1] - band[0]);
  ctx.globalAlpha = .55; ctx.globalCompositeOperation = 'multiply';
  for (let X = x0; X < x1; X += W) for (let Y = band[0]; Y < band[1]; Y += H) ctx.drawImage(TX.paper, X, Y);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAL.mountD; ctx.fillRect(x0, band[0], x1 - x0, 34); ctx.fillRect(x0, band[1] - 34, x1 - x0, 34);
  ctx.restore();
}

/**
 * Draw one sheet. view = { id, layers: { name: { g, grain, speck, baren, draw(x) } }, paint(x, t, R) }.
 * Each layer is drawn once into its own block and textured. paint composes the frame with
 *   R.L(name)      a cached block,
 *   R.D(g, fn)     live drawing that belongs to block g (water, figures, birds),
 *   R.free(fn)     drawing that leaves the border (it escapes both clips),
 *   R.border()     the border now, so later drawing lies over it.
 * rev(g) gives how far block g has printed (0..1). o: flip mirrors the paper, blank leaves the sheet unprinted,
 * over(ctx) draws slips and seals on the finished sheet, in sheet coordinates.
 */
export function sheet(ctx, M, view, t, rev = () => 1, o = {}) {
  ctx.save(); ctx.setTransform(...M);
  const clipSheet = () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); };
  const clipFrame = () => { ctx.save(); ctx.beginPath(); ctx.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); ctx.clip(); };
  clipSheet();
  if (o.flip) { ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(TX.paper, 0, 0); ctx.restore(); } else ctx.drawImage(TX.paper, 0, 0);
  let done = false;
  const border = () => {
    if (done) return; done = true;
    stampFn(ctx, (x) => { x.strokeStyle = PAL.sumi; x.lineWidth = 3.4; x.strokeRect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); x.lineWidth = 1.3; x.strokeRect(FR.x0 - 9, FR.y0 - 9, FR.x1 - FR.x0 + 18, FR.y1 - FR.y0 + 18); }, rev(0), SHIFT[0]);
  };
  if (!o.blank) {
    clipFrame();
    const R = {
      L: (name) => { const g = view.layers[name].g; stampLayer(ctx, block(view, name), rev(g), REG[g], SHIFT[g]); },
      D: (g, fn) => { const r = rev(g); if (r >= 1) { ctx.save(); ctx.translate(REG[g][0], REG[g][1]); fn(ctx); ctx.restore(); } else stampFn(ctx, fn, r, SHIFT[g]); },
      free: (fn) => { ctx.restore(); ctx.restore(); fn(ctx); clipSheet(); clipFrame(); },
      border: () => { ctx.restore(); border(); clipFrame(); },
    };
    view.paint(ctx, t, R);
    ctx.restore();
    border();
    if (o.over) o.over(ctx);
  }
  ctx.globalAlpha = 1; ctx.drawImage(TX.fiber, 0, 0);
  ctx.restore(); ctx.restore();
}

function report(ctx, read, id, s, x0, y0, x1, y1) {
  if (!read || !id) return;
  const m = ctx.getTransform(), P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), a = Math.min(...xs), b = Math.min(...ys);
  read(id, s, a, b, Math.max(...xs) - a, Math.max(...ys) - b);
}

/**
 * A vertical title slip dropping in (p 0..1: it prints in and slides 14 px). o as print.js cartouche: series (the pale
 * tab), w, size, ssize, fill, tab. The title is reported to the check once the slip has landed. Returns its box.
 */
export function slip(ctx, read, id, cx, y0, title, p, o = {}) {
  if (p <= 0) return null;
  let b = null;
  stampFn(ctx, (x) => { b = cartouche(x, cx, y0, title, o); }, p, [0, -14]);
  if (p >= 1) { const size = o.size || 50, sh = o.series ? vlen(o.series, o.ssize || 27) + 20 : 0; report(ctx, read, id, title, cx - size / 2, y0 + sh + 13, cx + size / 2, y0 + sh + 13 + vlen(title, size)); }
  return b;
}

/**
 * A horizontal slip for one line (the style's subtitle): cream paper, thick and thin border, a small seal at the left.
 * Centred on cx, top at y0; p prints it in. The line is reported once it has landed.
 */
export function hslip(ctx, read, id, cx, y0, text, p, { size = 42, seal = '', h = 74 } = {}) {
  if (p <= 0) return;
  const font = `700 ${size}px ${BRUSH}`; ctx.font = font;
  const tw = ctx.measureText(text).width, pad = seal ? 96 : 40, w = tw + pad + 54, x0 = cx - w / 2;
  stampFn(ctx, (x) => {
    x.fillStyle = 'rgba(243,231,198,.96)'; x.fillRect(x0, y0, w, h);
    x.strokeStyle = PAL.sumi; x.lineWidth = 2.6; x.strokeRect(x0, y0, w, h); x.lineWidth = 1; x.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
    x.fillStyle = PAL.sumi; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = font; x.fillText(text, x0 + pad, y0 + h / 2 + 2);
  }, p, [0, 0]);
  if (seal) { const sc = sealCanvas(seal, 40, { seed: 17 }); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = clamp(p) * .92; ctx.drawImage(sc, x0 + 30, y0 + h / 2 - sc.height / 2); ctx.restore(); }
  if (p >= 1) report(ctx, read, id, text, x0 + pad, y0 + h / 2 - size / 2, x0 + pad + tw, y0 + h / 2 + size / 2);
}

/** A seal stamping at (cx, cy): p 0..1 presses it down from 1.35x. On a dark ground pass { normal: true }. */
export const seal = (ctx, chars, cx, cy, size, p, o = {}) => drawSeal(ctx, chars, cx, cy, size, p, o);
