// The page: the sheet of paper, washes, brush-edge wipes, mist, painted objects that sway once finished, and the
// hand-written note with its pen leader. Adapted from Lemo-Opuscar styles/watercolor/demo (MIT): cut out of scene.js
// and main.js, where these helpers were tangled with the film's world. Changed here: the film's zones, camera,
// animals, fire, map, HUD, subtitles and voice table are gone; the helpers take the context as an argument; the note
// reports its text to the flow check; the paper, which the demo loads as a pre-generated image that is not in the
// library clone, is generated here in canvas from the style's own recipe (warm base, three octaves of smooth noise,
// short curved fibres, fine grain, a light vignette); the wipe's edge is sampled finer so it reads as a brush edge at
// 4 seconds; notes are set in an installed serif that has Korean.
import { W, H } from '/core/flow.js';
import { mulberry, clamp, lerp, seg, eo, vnoise, hash, rnd, withSeed, rgba, hex2rgb, qcurve, drawS, drawList, sprite, PAPER, INK } from './engine.js';

export const SERIF = '"Noto Serif KR", "Noto Serif CJK KR"';   // Korean notes and titles
export const TITLE = '"P052", "C059", serif';                  // Latin titles
export const HAND = '"Z003", "P052", serif';                   // Latin hand notes
export const MONO = '"Liberation Mono", monospace';            // small measured labels
export const FONTS = [`500 40px ${SERIF}`, `500 40px ${TITLE}`, `italic 500 30px ${TITLE}`, `500 30px ${HAND}`, `400 15px ${MONO}`];

/** Build the sheet once, in `setup`. Returns a canvas to draw first on every frame. */
export function makePaper(seed = 7) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), R = mulberry(seed), [r, g, b] = hex2rgb(PAPER);
  // smooth mottling: three octaves at low resolution, scaled up
  const w = Math.ceil(W / 4), h = Math.ceil(H / 4), sm = document.createElement('canvas'); sm.width = w; sm.height = h;
  const sc = sm.getContext('2d'), id = sc.createImageData(w, h), cells = [[70, .6], [22, .28], [7, .12]];
  const grids = cells.map(([cell]) => { const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, a = new Float32Array(gw * gh); for (let i = 0; i < a.length; i++) a[i] = R(); return { cell, gw, a }; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    grids.forEach(({ cell, gw, a }, k) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty), o = iy * gw + ix;
      v += (lerp(lerp(a[o], a[o + 1], ux), lerp(a[o + gw], a[o + gw + 1], ux), uy) - .5) * cells[k][1];
    });
    const d = v * 2 * .035 * 255 + (R() - .5) * 5, i = (y * w + x) * 4;                        // +-3.5 % and a fine grain
    id.data[i] = r + d; id.data[i + 1] = g + d * .97; id.data[i + 2] = b + d * .9; id.data[i + 3] = 255;
  }
  sc.putImageData(id, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(sm, 0, 0, W, H);
  // fibres
  c.lineCap = 'round';
  for (const [n, col, a, lw] of [[2600, '#fbf6ec', .35, 1], [1200, '#cbbfa8', .2, .8]]) {
    c.strokeStyle = col;
    for (let i = 0; i < n; i++) {
      let x = R() * W, y = R() * H, ang = R() * Math.PI * 2; const L = 14 + R() * 46;
      c.globalAlpha = a * (.4 + R() * .6); c.lineWidth = lw * (.5 + R()); c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 4; s++) { ang += (R() - .5) * .9; x += Math.cos(ang) * L / 4; y += Math.sin(ang) * L / 4; c.lineTo(x, y); }
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .6);
  v.addColorStop(0, 'rgba(150,120,80,0)'); v.addColorStop(1, 'rgba(150,120,80,.14)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  return cv;
}

/** A wash: the polygon painted in several passes with jittered vertices, so the edge pools darker. Consumes RNG. */
export function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0); i ? c.lineTo(x, yy) : c.moveTo(x, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
/** An offscreen layer the size of the frame for washes and ground texture painted once. Returns { cv, c }. */
export function layer() { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return { cv, c: cv.getContext('2d') }; }

/** Brush-edge wipe: draw fn(c) inside a clip whose wavy right edge has travelled p of the way across the frame. */
export function wipe(c, p, fn) {
  if (p <= 0) return;
  c.save();
  if (p < 1) {
    const R = lerp(-150, W + 180, p); c.beginPath(); c.moveTo(-10, -10);
    for (let y = -10; y <= H + 10; y += 10) c.lineTo(R + (vnoise(y * .006) - .5) * 160 + (vnoise(y * .03 + 9) - .5) * 26, y);
    c.lineTo(-10, H + 10); c.closePath(); c.clip();
  }
  fn(c); c.restore();
}
/** Mist erase: the paper rises over the picture behind a wavy edge. p 0..1, t for the drift of the edge. */
export function mist(c, paper, p, t = 0) {
  if (p <= 0) return;
  for (const [lift, a] of [[120, .55], [0, 1]]) {
    const top = H + 100 - p * (H + 320) - lift;
    c.save(); c.beginPath(); c.moveTo(-10, H + 20);
    for (let x = -10; x <= W + 40; x += 40) c.lineTo(x, top + (vnoise(x * .006 + lift) - .5) * 160 + Math.sin(x * .01 + t) * 12);
    c.lineTo(W + 10, H + 20); c.closePath(); c.clip(); c.globalAlpha = a; c.drawImage(paper, 0, 0); c.restore();
  }
}
/** A soft paper-coloured band between depth layers. */
export function mistBand(c, y0, y1, a, col = PAPER) {
  if (a <= 0) return;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(col, 0)); g.addColorStop(.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

/**
 * A painted object: strokes in local coordinates, cached as a sprite. Build in `setup` (it consumes RNG through the
 * generator): `thing(() => gum(1.4), seed)`.
 */
export function thing(gen, seed) {
  const g = withSeed(seed, gen);
  return { ...g, spr: sprite(g.S), ph: hash(seed) * 6 };
}
/**
 * Draw a thing with its root at (x, y). p < 1 paints it in stroke by stroke (structure first); at 1 the sprite is
 * drawn and may sway: a small horizontal skew, about 0.006 for a tree and 0.01 to 0.03 for grass.
 */
export function paint(c, th, x, y, p, { t = 0, sway = 0, alpha = 1, list = null } = {}) {
  if (p <= 0) return;
  const sk = p >= 1 && sway ? sway * Math.sin(t * 1.15 + th.ph) + sway * .4 * Math.sin(t * 2.7 + th.ph * 2) : 0;
  c.save(); c.transform(1, 0, sk, 1, x, y); c.globalAlpha *= alpha;
  if (p >= 1 && !list) c.drawImage(th.spr.cv, th.spr.x0, th.spr.y0); else drawList(c, list || th.S, p);
  c.restore();
}

/** Hard slanted rain, a pure function of t. I is the intensity 0..1. */
export function rain(c, t, I, col = '#7d93a0') {
  if (I <= 0) return;
  c.save(); c.strokeStyle = rgba(col, .32); c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
  for (let i = 0, N = Math.round(170 * I); i < N; i++) {
    const x = ((hash(i) * 2300 - t * 120) % 2300 + 2300) % 2300 - 150, y = ((hash(i + .37) * 1250 + t * (900 + hash(i + 2) * 300)) % 1250) - 100;
    c.moveTo(x, y); c.lineTo(x - 6, y + 26 + hash(i + 5) * 14);
  }
  c.stroke(); c.restore();
}

/**
 * Hand note: written left to right over a paper-coloured halo. p 0..1 is the writing. o: size, w (weight), align,
 * col, font. With `read` and an `id` the text is reported to the check once it is fully written.
 */
export function hand(c, read, id, txt, x, y, p, o = {}) {
  if (p <= 0) return;
  const size = o.size || 30;
  c.save(); c.font = `${o.w || 500} ${size}px ${o.font || SERIF}`; c.textAlign = o.align || 'left'; c.textBaseline = 'middle';
  const m = c.measureText(txt), w = m.width, x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  if (read && id && p >= 1) read(id, txt, x0, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  c.beginPath(); c.rect(x0 - 6, y - size * 1.4, (w + 12) * eo(p), size * 2.8); c.clip();
  c.shadowColor = rgba(PAPER, .95); c.shadowBlur = 12; c.fillStyle = rgba(o.col || INK, o.a ?? .9); c.fillText(txt, x, y); c.fillText(txt, x, y);
  c.restore();
}
/** Pen leader: a thin curved line growing from the note to its specimen, closed by a dot. */
export function leader(c, x0, y0, x1, y1, p, bend = 20, a = .75) {
  if (p <= 0) return;
  const pts = qcurve(x0, y0, x1, y1, bend, 16), m = Math.max(1, Math.round(16 * clamp(p)));
  c.save(); c.beginPath(); for (let i = 0; i <= m; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]);
  c.strokeStyle = rgba(INK, a); c.lineWidth = 1.6; c.lineCap = 'round'; c.stroke();
  if (p >= 1) { c.beginPath(); c.arc(x1, y1, 3, 0, 7); c.fillStyle = rgba(INK, a); c.fill(); }
  c.restore();
}
/**
 * Specimen + note: a leader grows for 0.4 s from t0 out of the note toward (ax, ay), and the text is written from
 * t0 + 0.2 over o.write seconds. The leader leaves the note at (nx + o.lead, ny + o.drop): by default just under its start.
 */
export function note(c, read, id, t, t0, ax, ay, nx, ny, txt, o = {}) {
  if (t < t0) return;
  const size = o.size || 30;
  leader(c, nx + (o.lead ?? 0), ny + (o.drop ?? size * .6), ax, ay, seg(t, t0, t0 + .4), o.bend ?? 18);
  hand(c, read, id, txt, nx, ny, seg(t, t0 + .2, t0 + .2 + (o.write ?? .6)), { ...o, size });
}
