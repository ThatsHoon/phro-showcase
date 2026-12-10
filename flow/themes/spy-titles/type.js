// Paper-cut letters for the spy-titles theme.
// Adapted from Lemo-Opuscar styles/spy-titles/demo (MIT): this file replaces the demo's glyph.js, which read
// League Gothic outlines with opentype.js. Neither the font file nor that library is used here. A glyph is drawn
// once with an installed font on an offscreen canvas, its outline is traced from the pixels, and the outline is
// then re-cut exactly as the demo does (rough edge cached per letter, slight rotation, baseline jitter).
// The layout / cutLetter / drawLine interface is the demo's, so Latin and Korean go through the same scissors.
import { rough, piece, g } from './paper.js';
import { hash } from '/core/lib.js';

// a condensed bold for Latin credits, the heaviest Korean face squeezed to sit beside it
export const FACE = {
  latin: { font: '700 {s}px "Liberation Sans Narrow","Nimbus Sans Narrow",sans-serif', sx: 1 },
  kr: { font: '900 {s}px "Noto Sans KR","Noto Sans CJK KR",sans-serif', sx: 0.84 },
};
export const FONTS = ['700 80px "Liberation Sans Narrow"', '900 80px "Noto Sans KR"', '900 80px "Noto Sans CJK KR"'];   // for defineFlow({ fonts })
const isKr = (ch) => /[ᄀ-ᇿ㄰-㆏가-힯一-鿿]/.test(ch);

// ── outline of one glyph, traced from its pixels: boundary edges of the filled cells, linked into loops ──
function trace(ch, face, size) {
  const k = Math.min(1, 420 / size), px = size * k, pad = 8;                 // trace at 420 px at most, scale back up
  const c = document.createElement('canvas'), t = c.getContext('2d', { willReadFrequently: true });
  t.font = face.font.replace('{s}', px);
  const adv = t.measureText(ch).width;
  c.width = Math.ceil(adv) + pad * 2; c.height = Math.ceil(px * 1.6);
  const base = Math.round(px * 1.15);
  t.font = face.font.replace('{s}', px); t.textBaseline = 'alphabetic'; t.fillStyle = '#000'; t.fillText(ch, pad, base);
  const w = c.width, h = c.height, d = t.getImageData(0, 0, w, h).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
  const next = new Map(), key = (x, y) => y * (w + 1) + x;
  const add = (x0, y0, x1, y1) => { const q = key(x0, y0); (next.get(q) ?? next.set(q, []).get(q)).push([x1, y1]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    if (!on(x, y - 1)) add(x, y, x + 1, y);
    if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!on(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  for (const [q, outs] of next) while (outs.length) {
    const loop = []; let x = q % (w + 1), y = (q - x) / (w + 1);
    for (;;) { const o = next.get(key(x, y)); if (!o || !o.length) break; loop.push([x, y]); [x, y] = o.pop(); }
    if (loop.length > 8) loops.push(simplify(loop, 0.75).map(([a, b]) => [(a - pad) / k * face.sx, (b - base) / k]));
  }
  return { polys: loops.filter((p) => p.length > 2), adv: adv / k * face.sx };
}
// Douglas-Peucker on a closed loop: the pixel staircase becomes straight cuts
function simplify(loop, eps) {
  let far = 0, fd = -1;
  loop.forEach(([x, y], i) => { const dd = (x - loop[0][0]) ** 2 + (y - loop[0][1]) ** 2; if (dd > fd) { fd = dd; far = i; } });
  const dp = (pts) => {
    const keep = new Uint8Array(pts.length), st = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1;
    while (st.length) {
      const [a, b] = st.pop(), [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1e-6;
      let m = -1, md = eps;
      for (let i = a + 1; i < b; i++) { const dd = Math.abs((pts[i][0] - ax) * (by - ay) - (pts[i][1] - ay) * (bx - ax)) / L; if (dd > md) { md = dd; m = i; } }
      if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  return dp(loop.slice(0, far + 1)).slice(0, -1).concat(dp(loop.slice(far).concat([loop[0]])).slice(0, -1));
}

// Lay out one line: per letter { ch, x, w, polys (local, baseline origin), x0, x1, top, i }. size = font size in px.
// opt.track = letter spacing as a share of size; opt.face forces 'latin' or 'kr'.
const gcache = new Map();
export function layout(str, size, opt = {}) {
  const track = (opt.track ?? 0.02) * size, chars = [...str], out = [];
  let x = 0;
  chars.forEach((ch, i) => {
    const fk = opt.face || (isKr(ch) ? 'kr' : 'latin'), k = fk + ch + size.toFixed(1);
    let G = gcache.get(k); if (!G) { G = trace(ch === ' ' ? 'n' : ch, FACE[fk], size); gcache.set(k, G); }
    if (ch !== ' ' && G.polys.length) {
      let x0 = 1e9, x1 = -1e9, top = 1e9, bot = -1e9;
      for (const p of G.polys) for (const [a, b] of p) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); top = Math.min(top, b); bot = Math.max(bot, b); }
      out.push({ ch, x, w: G.adv, polys: G.polys, x0, x1, top, bot, i });
    }
    x += G.adv + track;
  });
  return { letters: out, width: x - track };
}

// Cut one letter: seed + character give it one fixed edge for the whole flow.
export function cutLetter(L, seed, amp = 1.6) {
  const k = 'cut' + seed + L.ch + L.polys.length + amp + L.w.toFixed(1);
  let r = gcache.get(k);
  if (!r) { r = L.polys.map((p, j) => rough(p, seed * 7 + j * 13, amp, 9)); gcache.set(k, r); }
  return r;
}

// Draw one line of cut letters (origin = baseline at line start).
// opt: col, seed, jit (degrees), gap, shadow, amp, each(L, i) -> { dx, dy, rot, s, hide, col } per letter.
export function drawLine(lay, x, y, opt = {}) {
  const col = opt.col || '#000', seed = opt.seed || 1, jit = opt.jit ?? 1;
  for (const L of lay.letters) {
    const e = opt.each ? opt.each(L, L.i) : null; if (e && e.hide) continue;
    const r = (hash(seed * 31 + L.i * 7.3) - .5) * jit * Math.PI / 180 * 2 + (e?.rot || 0);
    const dy = (hash(seed * 11 + L.i * 3.1) - .5) * jit * 3 + (e?.dy || 0);
    const cx = x + L.x + (L.x0 + L.x1) / 2 + (e?.dx || 0), by = y + dy;
    g.save(); g.translate(cx, by); g.rotate(r); if (e?.s) g.scale(e.s, e.s); g.translate(-(L.x0 + L.x1) / 2, 0);
    piece(cutLetter(L, seed + L.i, opt.amp ?? 1.6), e?.col || col, { gap: opt.gap, shadow: opt.shadow, shA: opt.shA });
    g.restore();
  }
}
