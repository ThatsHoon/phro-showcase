// Words as paper: cut-out letters (a text filled as red paper with grain and cut edges) and the banner strip
// (a dark red paper strip with sawtooth edges, swallow-tail ends and cream type) that drops in like a pasted couplet.
// Adapted from Lemo-Opuscar styles/papercut-red/demo (hud.js; MIT). Changed here: the demo's faces are not installed,
// so letters are an installed Korean serif (FONT); the banner strip is exported as banner(), and drawBanner() pastes
// it at a place and time instead of on the film's fixed subtitle line.
import { PAL, canvas, piece, fill, trace, finishPaper, Pl, rnd } from './paper.js';
import { rosette } from './motifs.js';
import { put } from './rig.js';

// paper-cut text piece: fill the text as red paper (yangke (阳刻, relief cut: the shape stays as paper)), add texture and cut edges
const TXT = {};
export const FONT = 'Noto Serif KR';
export const FONTS = [`700 44px "${FONT}"`, `900 44px "${FONT}"`];
export function textPiece(s, size, wt = 900, col = PAL.red, font = FONT, seed = 3, ls = 0) {
  const key = [s, size, wt, col, font, ls].join('|'); if (TXT[key]) return TXT[key];
  const [m, mg] = canvas(10, 10); mg.font = `${wt} ${size}px "${font}"`; if (ls) mg.letterSpacing = ls + 'px';
  const w = Math.ceil(mg.measureText(s).width) + 20, h = Math.ceil(size * 1.3), K = 2;
  const [c, g] = canvas(w * K, h * K); g.scale(K, K); g.font = `${wt} ${size}px "${font}"`; if (ls) g.letterSpacing = ls + 'px';
  g.fillStyle = col; g.textBaseline = 'alphabetic'; g.fillText(s, 10, size * 1.02);
  finishPaper(c, g, { seed, edge: 1.4 });
  return TXT[key] = { c, x0: 0, y0: 0, w, h, K };
}
// subtitle strip: dark-red paper banner, swallowtail sawtooth at both ends, scattered gold flecks
const SUBS = {};
/** The strip for one line of words: { c, w, h, tx, tw } (tx, tw = where the words sit in it). 44 px type, 74 px high. */
export function banner(text) {
  if (SUBS[text]) return SUBS[text];
  const [m, mg] = canvas(10, 10); mg.font = `700 44px "${FONT}"`;
  const tw = mg.measureText(text).width, w = Math.ceil(tw + 150), h = 74, K = 1.5;
  const [c, g] = canvas(w * K, h * K); g.scale(K, K);
  const pts = [[0, 4], [w, 4], [w - 22, h / 2], [w, h - 4], [0, h - 4], [22, h / 2]];
  // top and bottom sawtooth edges
  const poly = []; for (let x = 0; x <= w; x += 10) poly.push([x, 4 + (x / 10 % 2) * 3]);
  poly.push([w - 22, h / 2]); for (let x = w; x >= 0; x -= 10) poly.push([x, h - 4 - (x / 10 % 2) * 3]); poly.push([22, h / 2]);
  g.beginPath(); trace(g, Pl(poly, true, .3, 5)); g.fillStyle = PAL.sub; g.fill();
  // gold flecks
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(222,178,84,${.25 + rnd(k, 3) * .35})`; g.beginPath(); g.arc(30 + rnd(k, 1) * (w - 60), 10 + rnd(k, 2) * (h - 20), .8 + rnd(k, 4) * 1.4, 0, 7); g.fill(); }
  rosette(g, 50, h / 2, 13, 6, 0, .25);
  finishPaper(c, g, { seed: 9, edge: 1 });
  g.setTransform(K, 0, 0, K, 0, 0); g.font = `700 44px "${FONT}"`; g.fillStyle = '#fff1d6'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(text, 80, h / 2 + 2);
  return SUBS[text] = { c, w, h, tx: 80, tw };
}
/** The pasted drop on 12 fps steps: a y offset for a strip that appeared `age` seconds ago. */
export const bannerDrop = age => { const u = Math.floor(age * 12) / 12; return u < .08 ? -14 : u < .16 ? -5 : 0; };
/**
 * Draw the strip of `text` centred on (cx, cy) once t >= t0. With `read` it is registered as must-read text after it
 * has landed. scale enlarges the strip (1 = 44 px type).
 */
export function drawBanner(g, text, cx, cy, t, t0, o = {}) {
  if (t < t0) return;
  const s = banner(text), k = o.scale ?? 1, drop = bannerDrop(t - t0) * k, x = cx - s.w * k / 2, y = cy - s.h * k / 2 + drop;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.shadowColor = 'rgba(30,4,8,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
  g.drawImage(s.c, x, y, s.w * k, s.h * k); g.restore();
  if (o.read && drop === 0) o.read(o.id ?? text, text, x + s.tx * k, y + 14 * k, s.tw * k, 46 * k);
}
