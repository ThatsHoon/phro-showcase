// Impasto, palette knife: the helpers a flow needs on top of impasto.js (the renderer) and plate.js (reference -> strokes).
// Adapted from Lemo-Opuscar styles/impasto/demo (MIT). Cut out of the film's files and made general:
// film.js (a plate with its underpainting, paint-over, the canvas the renderer owns), scenes/common.js (path and
// gradient shorthands), scenes/cards.js (a title laid in with the knife). The film's sets, figures, score and
// end card are not here.
import { W, H } from '/core/flow.js';
import { Impasto } from './impasto.js';
import { Ref, paintRef } from './plate.js';

// The demo's Cormorant files are not shipped: installed serifs stand in.
export const SERIF = '"Noto Serif KR", "Noto Serif CJK KR", "Liberation Serif", serif';
export const FONTS = ['900 60px "Noto Serif KR"', '600 60px "Noto Serif KR"', '900 60px "Noto Serif CJK KR"', '600 60px "Noto Serif CJK KR"'];

/**
 * The painting: the renderer on a canvas of its own. E is the Impasto instance (begin, draw, drawNow, under, finish);
 * print(out) copies the lit frame into the flow's canvas. ss is the size of the paint buffers against the frame: the
 * demo used 2 (supersampled). The software renderer pays per fragment, so 1 is the default here and .5 (paint laid at
 * half size, lit at full size) is what keeps a check short; the ridges get a little softer.
 */
export function makeKnife({ ss = 1 } = {}) {
  const cv = document.createElement('canvas');
  const E = new Impasto(cv, { W, H, ss });
  let kept = null;
  return {
    E,
    // Static paint is static: lay(key, fn) runs fn (the plates of this frame) and keeps the result under `key`;
    // a later frame with the same key gets the kept paint back instead of laying every stroke again.
    // Call it first after E.begin(). A null key (a reveal wave or a paint-over in progress) always lays.
    lay(key, fn) {
      if (key !== null && key === kept) { E.recall(); return; }
      fn();
      if (key !== null) { E.keep(); kept = key; }
    },
    print(out) { out.imageSmoothingQuality = 'high'; out.drawImage(cv, 0, 0); },
  };
}

// path and gradient shorthands for a reference illustration (Ref.fill / Ref.line)
export const P = (pts) => (c) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
export const EL = (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
export const RR = (x, y, w, h, r) => (c) => c.roundRect(x, y, w, h, r);
export const lin = (x0, y0, x1, y1, stops) => (c) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
export const rad = (x, y, r0, r1, stops) => (c) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

/**
 * Reference illustration -> a painted plate: strokes (coarse to fine, never crossing a shape group) uploaded as a
 * batch, and the reference itself as a thin underpainting. `o` goes to paintRef ({ R, T, seed, rev(x, y), app(x, y) }).
 * Build plates in `setup`: this is the slow part.
 */
export function plate(E, ref, o = {}) {
  const strokes = paintRef(ref, o);
  return { b: E.batch(strokes.data()), tex: E.texture(ref.ctx.canvas), w: ref.w, h: ref.h, n: strokes.n };
}

/**
 * Draw a plate and its underpainting. o: { t, cam, M, grey (1 grey world, 0 colour), reveal (time the colour wave
 * starts; each stroke adds its own `rev`), revC [x, y, speed] (the same wave for the underpainting), appear + appDur
 * (paint-over: strokes are laid in by their `app` offsets), alpha, noUnder }.
 */
export function drawPlate(E, pl, o = {}) {
  const dur = o.appDur ?? .5;
  const laying = o.appear !== undefined && o.t < o.appear + dur;
  const ua = o.appear === undefined ? 1 : Math.max(0, Math.min(1, (o.t - o.appear - dur * .55) / (dur * .45)));
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, alpha: (o.alpha ?? 1) * ua });
  E.draw(pl.b, { ...o, appear: laying ? o.appear : -1e6, appDur: .14 });
}

/**
 * A word laid in with the knife: its own small plate, strokes sweeping left to right. Draw it with
 * drawPlate(E, title, { t, M: [1, 0, 0, 1, x, y], grey: 0, appear, appDur: title.sweep + .2, noUnder: true }).
 * Knife strokes carry letters of about 150 px and more; smaller words stay crisp canvas text (caption).
 */
export function knifeTitle(E, str, { size = 260, weight = 900, font = SERIF, fill = '#243a7a', pad = 40, sweep = .8, seed = 21 } = {}) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `${weight} ${size}px ${font}`;
  const w = Math.ceil(probe.measureText(str).width) + pad * 2, h = Math.ceil(size * 1.3);
  const R = new Ref(w, h, 1);
  R.text(str, w / 2, size * 1.02, probe.font, fill, { dir: 'edge', fallback: 20, maxR: 6, group: 't' });
  return { ...plate(E, R, { R: [7, 3.5, 2], T: 10, seed, app: (x, y) => (x / w) * sweep + (y / h) * .05 }), sweep };
}

/** Small words stay crisp over the painting: a plain serif in a calm plane, with a soft shadow so paint ridges do not cut it. */
export function caption(g, read, id, text, x, y, { size = 48, color = '#f6ead0', weight = 600, align = 'center' } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${SERIF}`; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(20,10,6,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
  g.fillStyle = color; g.fillText(text, x, y);
  const m = g.measureText(text), left = align === 'center' ? x - m.width / 2 : align === 'right' ? x - m.width : x;
  g.restore();
  if (read && id) read(id, text, left, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
}
