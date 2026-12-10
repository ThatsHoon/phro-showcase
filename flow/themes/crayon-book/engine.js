// Crayon Picture Book: the page, the wash and the printed words a flow needs on top of crayon.js, rig.js and gl.js.
// Adapted from Lemo-Opuscar styles/crayon-book/demo (MIT). Cut out of the film's files and made general:
// main.js (the compositor on its own canvas, the 12 fps boil step), world.js (the watercolour band and its brush front),
// chars.js (the five-point star), film.js (the printed words on a patch of bare paper).
// The film's page, characters, book ending, voice and score are not here.
import { clamp, lerp, hash, mulberry } from '/core/lib.js';
import { makeComp } from './gl.js';
import { W, H, CAM, BOIL, fill, text, FONT } from './crayon.js';
import { PAL } from './pal.js';

export const K = PAL.crayon;
export const FONTS = ['700 56px "Noto Sans KR"', '900 56px "Noto Sans KR"'];
export const pr = (t, a, b) => clamp((t - a) / (b - a));

/**
 * The page: gl.js on a canvas of its own. step(t) sets the boil seed (every drawn thing steps at 12 fps),
 * cam(x, y, s) moves the crayon camera and the paper tooth together, print(out) copies the finished frame into
 * the flow's canvas. Between them the flow calls comp.begin(), comp.crayon(layer.c), comp.group(G), comp.wash(layer.c),
 * comp.knock(layer.c) and comp.finish() in the order the page is made.
 */
export function makePage() {
  const glc = document.createElement('canvas');
  glc.width = W; glc.height = H;
  const comp = makeComp(glc);
  return {
    comp,
    step(t, amp = 1) { BOIL.step = Math.floor(t * 12 + 1e-6); BOIL.amp = amp; },
    cam(x = W / 2, y = H / 2, s = 1) { CAM.x = x; CAM.y = y; CAM.s = s; comp.paperCam(x * s, y * s, s); },
    print(out) { out.drawImage(glc, 0, 0); },
  };
}

/** A five-point star scribbled on layer L. White wax (K.white) is the one a wash uncovers; p near .8 hides it best on bare paper. */
export function star(L, x, y, r, seed, rot = 0, { col = K.white, boil = 0, p = .95 } = {}) {
  const pts = [];
  for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + rot + k * Math.PI / 5, rr = k % 2 ? r * .48 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  fill(L, pts, { col, p, gap: 3.5, w: 5, over: 1, seed, boil });
}

/** Where the brush is: world x of band b's front at progress u (0..1), slow at both ends. */
export function bandFront(b, u) {
  u = clamp(u);
  const e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, v = .15 * u + .85 * e;
  return b.dir > 0 ? lerp(b.x0, b.x1, v) : lerp(b.x1, b.x0, v);
}

/**
 * One watercolour band on the density layer LW (pass it to comp.wash). b = { x0, x1, y0, y1, dir, seed } in world
 * units; u is its progress. Bands must overlap, or a white stripe is left between them. The band has wavy edges,
 * bristle streaks and a darker wet front while it moves.
 */
export function washBand(LW, b, u) {
  if (u <= 0) return;
  const g = LW.g, f = bandFront(b, u), moving = u < 1, X0 = b.x0, X1 = b.x1;
  g.save();
  g.setTransform(CAM.s, 0, 0, CAM.s, W / 2 - CAM.x * CAM.s, H / 2 - CAM.y * CAM.s);
  const top = [], bot = [];
  for (let x = X0; x <= X1; x += 40) {
    top.push([x, b.y0 + 12 * (Math.sin(x * .006 + b.seed) + .6 * Math.sin(x * .017 + b.seed * 3)) + 12 * hash(x * .37 + b.seed)]);
    bot.push([x, b.y1 + 14 * (Math.sin(x * .005 + b.seed * 2) + .5 * Math.sin(x * .019 + b.seed)) + 14 * hash(x * .71 + b.seed)]);
  }
  const frontX = (y) => f + b.dir * 70 * Math.sin(clamp((y - b.y0) / (b.y1 - b.y0)) * Math.PI) + 12 * Math.sin(y * .05);
  const back = b.dir > 0 ? X0 - 50 : X1 + 50;
  g.beginPath(); g.moveTo(back, b.y0 - 200);
  for (let y = b.y0 - 200; y <= b.y1 + 200; y += 20) g.lineTo(frontX(y), y);
  g.lineTo(back, b.y1 + 200); g.closePath(); g.clip();
  const shape = new Path2D();
  top.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  for (let i = bot.length - 1; i >= 0; i--) shape.lineTo(bot[i][0], bot[i][1]);
  shape.closePath();
  g.fillStyle = '#000'; g.globalAlpha = .8; g.fill(shape);
  g.save(); g.clip(shape);
  const R = mulberry(b.seed * 97);
  for (let i = 0; i < 26; i++) {
    const yy = lerp(b.y0, b.y1, R()), wdt = 6 + R() * 30, dark = R() < .55;
    g.beginPath();
    for (let x = X0; x <= X1; x += 60) { const y = yy + 14 * Math.sin(x * .002 + i) + 6 * Math.sin(x * .01 + i * 2); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.lineWidth = dark ? wdt : wdt * .5; g.globalCompositeOperation = dark ? 'source-over' : 'destination-out';
    g.globalAlpha = dark ? .14 + R() * .12 : .05 + R() * .07; g.strokeStyle = '#000'; g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.beginPath();
  for (let y = b.y0 - 80; y <= b.y1 + 80; y += 16) { const x = frontX(y) - b.dir * 14; y === b.y0 - 80 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.lineWidth = moving ? 34 : 22; g.globalAlpha = moving ? .3 : .14; g.stroke();
  g.restore(); g.restore();
}

/**
 * The book's printed words: one line in the outline colour at the bottom of the frame, written left to right
 * (rv 0..1), on a ragged patch of bare paper. PK is the patch layer (comp.knock(PK.c)), PT the text layer
 * (comp.crayon(PT.c)); both are drawn last. With `read` and an id the line is registered once it is written.
 */
export function printed(PK, PT, read, id, str, rv = 1, { size = 56, cy = 1002, col = K.ink, seed = 11 } = {}) {
  const g = PK.g;
  g.save(); g.font = `700 ${size}px ${FONT}`; const tw = g.measureText(str).width; g.restore();
  const cx = W / 2, hw = tw / 2 + 46, hh = size * .8;
  g.save(); g.fillStyle = '#000'; g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = i / 60 * Math.PI * 2, px = Math.cos(a), py = Math.sin(a), sq = Math.abs(px) ** .3 * Math.sign(px);
    const n = 1 + .06 * Math.sin(a * 7 + 1.3) + .03 * Math.sin(a * 17), X = cx + sq * hw * n, Y = cy + py * hh * n;
    i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.closePath(); g.fill(); g.restore();
  text(PT, str, cx, cy + size / 3, { size, col, reveal: rv, seed, p: 1, stroke: 1.2 });
  if (read && id && rv >= 1) read(id, str, cx - tw / 2, cy - size * .6, tw, size * 1.1);
}
