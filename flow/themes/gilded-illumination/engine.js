// Gilded Illumination: one painted miniature. Flat mineral pigment inside a firm ink line, white-lead strokes and dots,
// and gold leaf laid in squares that only shines where a light inside the picture reaches it.
// Adapted from Lemo-Opuscar styles/gilded-illumination/demo (MIT). The demo keeps its kit in three plain scripts
// (lib.js, world.js, film.js) tangled with one film; this file is the reusable part cut out into one module:
//   from lib.js    the pigments, the leaf textures and leaf grid, leaf()/leafCord() with the glint mask, the flat-paint
//                  helpers, the path helpers, the spires and the camera, unchanged apart from module exports
//   from world.js  the painters that are not the film's subject (sky, star, sunburst, spire clumps, meadow, path, tree,
//                  cloud, roundel, lantern, border), with the film's layout passed in as arguments
//   from film.js   the light: lightAt, glintPass, glowPass, flashes, and the frame order of its render()
// Left out: the film's world layout, the girl, the chapel, bridge and town, the shots, the subtitles' timing, the sound.
// Changed: fonts are installed serifs with a Korean serif; the speech scroll takes its place, width and words as
// arguments; begin()/finish() wrap the offscreen frame so a flow draws with defineFlow.
// World units: the kit's sizes (100-unit leaf squares, pearl and line weights) are made for a picture of 4800 x 2700
// units seen whole at zoom 0.4. Keep that scale.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, mulberry, TAU } from '/core/lib.js';

const popS = (x, k = 1) => x <= 0 ? 0 : 1 - Math.exp(-x * 10 / k) * Math.cos(x * 15 / k); // springy 0→1
function h2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= .5; } return s; }
function vnT(x, y, p) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), m = k => ((k % p) + p) % p;
  const a = h2(m(xi), m(yi)), b = h2(m(xi + 1), m(yi)), c = h2(m(xi), m(yi + 1)), d = h2(m(xi + 1), m(yi + 1)); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbmT(x, y, p, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnT(x, y, p); x *= 2; y *= 2; p *= 2; a *= .5; } return s; }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// ---------------------------------------------------------------- pigments (no large ochre: anything yellow on screen is real leaf)
const LAPIS = '#1f3f9a', LAPIS_D = '#132a6e', LAPIS_L = '#4f74c8', ULTRA = '#22379a', ULTRA_D = '#141f66', ULTRA_V = '#2a2a8c',
  VERM = '#c8321f', VERM_D = '#8e1e12', VERM_L = '#e8603e',
  VERD = '#2f6b3a', VERD_D = '#1d4626', VERD_L = '#5f9a52', VERDI = '#3f8f7a', VERDI_D = '#25604f',
  INK = '#2a1a10', GALL = '#3b2416', ROSE = '#d97a8a', ROSE_D = '#a34a5c',
  WHITE = '#fbf6ea', BOLE = '#a8452c', OCHRE = '#d39a45', OCHRE_D = '#9a6424', OCHRE_L = '#e8bd72',
  AZUR = '#3d7fa6', AZUR_D = '#285a7c', AZUR_L = '#6aa3c2', ASH = '#8d929c', ASH_D = '#666a74',
  LILAC = '#a596c4', LILAC_D = '#6c5d92', LILAC_L = '#d6cdea',
  WOOD = '#6e4424', WOOD_D = '#4a2c15', VELL = '#efe2c4';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(lerp((A >> s) & 255, (B >> s) & 255, t))); return `rgb(${c[0]},${c[1]},${c[2]})`; };

// ---------------------------------------------------------------- line weight follows the camera (never a hairline in wide shots)
// screen width of a 2.4-unit ink line ≈ 4.0 · z^0.38 px  →  2.8 px at the whole picture, 4.3 px at z 1.2, 6.2 px at z 3.2
let LWK = 1, LWH = 1, ZOOM = 1;
function setZoom(z) { ZOOM = z; LWK = 1.667 * Math.pow(z, -.62); LWH = Math.pow(LWK, .7); }
function ink(g, path, w = 2.4, col = INK) { g.strokeStyle = col; g.lineWidth = w * LWK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); }

// ---------------------------------------------------------------- textures
let GOLDC, GOLDF, GOLDFF, SPKC, GRAINC;
function makeGold() {   // gold leaf body: mottle and burnish streaks; 1 texel = 2 world units, period 1200 (seams are vector, see leafSeams)
  const w = 600, h = 600, c = cnv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbmT(x / 600 * 24, y / 600 * 24, 24), m = vnT(x / 600 * 240, y / 600 * 240, 240), st = vnT(x / 600 * 8, y / 600 * 60, 8);
    const v = .7 + .36 * (n - .5) + .1 * (m - .5) + .08 * (st - .5);
    const i = (y * w + x) * 4; d[i] = clamp(214 * v + 40, 0, 255); d[i + 1] = clamp(164 * v + 20, 0, 255); d[i + 2] = clamp(62 * v + 4, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function makeGoldFine(s, seed, k) {   // fine overlay for close-ups: crinkles of the beaten leaf, pinholes, burnish scratches (transparent elsewhere)
  const c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(seed), P = s / 16;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const n = fbmT(x / P, y / P, 16, 4), m = fbmT(x / P * 2 + 3, y / P * .7, 32, 3);
    const crink = Math.abs(Math.sin(n * 26 * k)), cr2 = Math.abs(Math.sin(m * 19 * k));
    let a = 0, col = 0;
    if (crink < .05) { a = .38 * (1 - crink / .05); col = 0; } else if (cr2 < .035) { a = .26 * (1 - cr2 / .035); col = 1; }
    const r = R(); if (r < .0025) { a = .55; col = 0; } else if (r > .996) { a = .5; col = 1; }
    const i = (y * s + x) * 4;
    if (col) { d[i] = 255; d[i + 1] = 246; d[i + 2] = 205; } else { d[i] = 96; d[i + 1] = 56; d[i + 2] = 10; }
    d[i + 3] = 255 * a;
  }
  g.putImageData(im, 0, 0); return c;
}
function makeSpk() {    // tileable fine specks for gold and vellum
  const s = 256, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(91);
  for (let i = 0; i < s * s; i++) { const r = R(); const v = r < .04 ? 255 : r > .96 ? 0 : 128; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = v === 128 ? 0 : 70; }
  g.putImageData(im, 0, 0); return c;
}
function makeGrain() {  // tileable pigment granules: ground ultramarine is a coarse powder, it reads as grain, never as gloss
  const s = 512, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(5);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const n = vnT(x / 8, y / 8, 64), m = vnT(x / 2.2, y / 2.2, 232.7 | 0), r = R();
    let v = 128 + 70 * (n - .5) + 40 * (m - .5) + (r < .05 ? 70 : r > .95 ? -70 : 0);
    const i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = clamp(v, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// ---------------------------------------------------------------- the leaf grid: squares of 100 units laid in rows, each row shifted
// The same grid drives the vector seams, the per-square tone and (in film.js) the per-square response to light.
const LS = 100;
const rowOff = j => h2(j, 77) * LS;
const leafTilt = (i, j) => h2(i * 7 + 3, j * 13 + 5) * TAU;        // the square's tilt: which way it throws the light
const leafTone = (i, j) => h2(i * 11 + 1, j * 5 + 9);               // laid a little brighter or darker

// ---------------------------------------------------------------- gold leaf and the glint mask
let MK = null;   // {g, pre, col}: where gold silhouettes are also written (light reaches only these). col '#fff' world leaf, '#f00' screen leaf
let DIM = 0;     // 0 = gold at rest, 1 = night (dark gold)
let GP = [];     // gold points this frame: {x, y, r, k} in world units (for star flashes)
function goldPat(g) { if (!g.__gp) { g.__gp = g.createPattern(GOLDC, 'repeat'); g.__gp.setTransform(new DOMMatrix().scale(2)); g.__sp = g.createPattern(SPKC, 'repeat');
  g.__gf = g.createPattern(GOLDF, 'repeat'); g.__gf.setTransform(new DOMMatrix().scale(.25)); g.__gff = g.createPattern(GOLDFF, 'repeat'); g.__gff.setTransform(new DOMMatrix().scale(.05)); } return g.__gp; }
function maskPath(g, path, rule) { if (!MK) return; MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.fillStyle = MK.col || '#fff'; MK.g.fill(path, rule || 'nonzero'); }
function maskStroke(g, path, lw) { if (!MK) return; MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.strokeStyle = MK.col || '#fff'; MK.g.lineWidth = lw; MK.g.lineCap = 'round'; MK.g.lineJoin = 'round'; MK.g.stroke(path); }
function maskErase(g, path) { if (!MK) return; MK.g.save(); MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.globalCompositeOperation = 'destination-out'; MK.g.fillStyle = '#000'; MK.g.fill(path); MK.g.restore(); }
function gpush(x, y, r, k = 1) { GP.push({ x, y, r, k }); }

// squares, seams and bole inside box (current user space = leaf space)
function leafSquares(g, box, d, scale = 1) {
  const S = LS * scale, x0 = box[0] - 2, y0 = box[1] - 2, x1 = box[0] + box[2] + 2, y1 = box[1] + box[3] + 2;
  const j0 = Math.floor(y0 / S), j1 = Math.floor(y1 / S), px = g.getTransform().a ? 1 / Math.hypot(g.getTransform().a, g.getTransform().b) : 1;
  const amp = .045 + .05 * d;
  for (let j = j0; j <= j1; j++) {
    const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
    for (let i = i0; i <= i1; i++) {
      const sx = i * S - ox, tone = leafTone(i, j) - .5;
      g.fillStyle = tone > 0 ? `rgba(255,236,170,${(tone * 2 * amp).toFixed(3)})` : `rgba(70,38,4,${(-tone * 2.4 * amp).toFixed(3)})`;
      g.fillRect(sx, oy, S, S);
      // a soft burnish within the square, along its tilt
      const th = leafTilt(i, j), cxs = sx + S / 2, cys = oy + S / 2, gr = g.createLinearGradient(cxs - Math.cos(th) * S * .6, cys - Math.sin(th) * S * .6, cxs + Math.cos(th) * S * .6, cys + Math.sin(th) * S * .6);
      gr.addColorStop(0, 'rgba(255,244,200,0)'); gr.addColorStop(.55, `rgba(255,244,200,${(.07 * (1 - .6 * d)).toFixed(3)})`); gr.addColorStop(1, 'rgba(80,44,4,.06)');
      g.fillStyle = gr; g.fillRect(sx, oy, S, S);
      // bole showing where the leaf broke at a corner (one square in four)
      if (h2(i * 3 + 7, j * 17 + 2) < .15) { const R = mulberry(i * 131 + j * 977), bx = sx + (R() < .5 ? 0 : S), by = oy + (R() < .5 ? 0 : S); void 0;
        g.fillStyle = `rgba(122,44,24,${(.42 + .2 * d).toFixed(2)})`; g.beginPath();
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = S * (.035 + R() * .05); k ? g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r) : g.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } g.fill(); }
    }
  }
  // seams: a dark line, and beside it the brighter ridge of the overlapping leaf
  const sw = Math.max(Math.min(.7 * scale, 6 * px), 1.1 * px), so = Math.max(Math.min(1.2 * scale, 9 * px), 1.6 * px);
  g.lineCap = 'butt';
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? `rgba(255,240,190,${(.4 * (1 - .55 * d)).toFixed(2)})` : `rgba(88,48,6,${(.62).toFixed(2)})`; g.lineWidth = pass ? sw * .8 : sw;
    g.beginPath();
    for (let j = j0; j <= j1 + 1; j++) { const y = j * S + (pass ? so : 0); g.moveTo(x0, y); g.lineTo(x1, y); }
    for (let j = j0; j <= j1; j++) { const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
      for (let i = i0; i <= i1 + 1; i++) { const x = i * S - ox + (pass ? so : 0); g.moveTo(x, oy); g.lineTo(x, oy + S); } }
    g.stroke();
  }
}
// leaf(): fill a path with gold leaf. o.dim overrides DIM; o.rule; o.lw ink width; o.rimW inner rim; o.nomask; o.scale leaf-grid scale
function leaf(g, path, box, o = {}) {
  const d = o.dim ?? DIM;
  g.save(); g.clip(path, o.rule || 'nonzero');
  g.fillStyle = goldPat(g); g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4);
  leafSquares(g, box, d, o.scale || 1);
  const sc = Math.hypot(g.getTransform().a, g.getTransform().b);   // device px per unit: fine crinkles only when they can be seen
  const fa = ss((Math.log(sc) - Math.log(1.6)) / (Math.log(5) - Math.log(1.6))), ffa = ss((Math.log(sc) - Math.log(7)) / (Math.log(16) - Math.log(7)));
  if (fa > 0) { g.globalAlpha = fa; g.fillStyle = g.__gf; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1; }
  if (ffa > 0) { g.globalAlpha = ffa; g.fillStyle = g.__gff; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1; }
  const gr = g.createLinearGradient(box[0], box[1], box[0] + box[2], box[1] + box[3]), k = 1 - .75 * d;
  gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(.32, `rgba(255,246,190,${.3 * k})`); gr.addColorStop(.5, `rgba(255,255,230,${.06 * k})`);
  gr.addColorStop(.66, 'rgba(90,50,0,.2)'); gr.addColorStop(.84, `rgba(255,236,160,${.22 * k})`); gr.addColorStop(1, 'rgba(90,50,0,.2)');
  g.fillStyle = gr; g.fillRect(box[0], box[1], box[2], box[3]);
  if (d > 0) { g.fillStyle = `rgba(46,28,10,${.34 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4);
    g.fillStyle = `rgba(30,44,90,${.09 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4); }   // dark leaf mirrors the blue night
  g.globalAlpha = .45; g.fillStyle = g.__sp; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1;
  if (o.rim !== false) { g.strokeStyle = 'rgba(110,60,5,.5)'; g.lineWidth = o.rimW || 5; g.stroke(path); }
  g.restore();
  if (o.line !== false) ink(g, path, o.lw || 2.2, o.stroke || INK);
  if (!o.nomask) maskPath(g, path, o.rule);
}
function gold(g, path, box, o = {}) { leaf(g, path, box, o); }
function leafCord(g, path, w, o = {}) {      // a gold cord / fillet, dimmable
  goldPat(g); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.ink !== 0) { g.strokeStyle = INK; g.lineWidth = w + (o.ink ?? 3) * LWK; g.stroke(path); }
  g.strokeStyle = g.__gp; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(60,32,6,${.22 + .45 * DIM})`; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(255,248,210,${.5 * (1 - .7 * DIM)})`; g.lineWidth = Math.max(.6, w * .22); g.setTransform(g.getTransform().translate(-w * .15, -w * .18)); g.stroke(path);
  g.restore();
  if (!o.nomask) maskStroke(g, path, w);
}
const goldStroke = (g, path, w, o = {}) => leafCord(g, path, w, o);
function P2(fn) { const p = new Path2D(); fn(p); return p; }
function shape(g, path, fill, outline = INK, lw = 1.8) { if (fill) { g.fillStyle = fill; g.fill(path); } if (outline) ink(g, path, lw, outline); }
function rimShade(g, path, col, w) { g.save(); g.clip(path); g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(path); g.restore(); }
function hiLine(g, pts, w = 1.6, a = .8) { g.strokeStyle = `rgba(255,252,238,${a})`; g.lineWidth = w * LWH; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
// white lead laid as dots: a triad (three dots in a little triangle), a ring of pearls, a row of pearls along a line
function triad(g, x, y, r, a = .92, rot = 0) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * LWH; for (let k = 0; k < 3; k++) { const an = rot + k * TAU / 3 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(an) * rr * 1.5, y + Math.sin(an) * rr * 1.5, rr, 0, TAU); g.fill(); } }
function pearls(g, cx, cy, R, n, r, a = .92, a0 = 0, a1 = TAU) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LWH); for (let i = 0; i < n; i++) { const an = a0 + (a1 - a0) * (i + .5) / n; g.beginPath(); g.arc(cx + Math.cos(an) * R, cy + Math.sin(an) * R, rr, 0, TAU); g.fill(); } }
function pearlLine(g, pts, gap, r, a = .92) { const L = arclen(pts), n = Math.floor(L[L.length - 1] / gap); g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LWH);
  for (let k = 0; k <= n; k++) { const q = alongPath(pts, L, k * gap + (L[L.length - 1] - n * gap) / 2); g.beginPath(); g.arc(q.x, q.y, rr, 0, TAU); g.fill(); } }
function star8(q, x, y, r, ri = .42, rot = 0, n = 8) { for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n - Math.PI / 2, rr = k % 2 ? r * ri : r; k ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.closePath(); }

// ---------------------------------------------------------------- path helpers
function tubePath(pts, ws, capStart = true, capEnd = true) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = ws[i] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
  p.lineTo(L[n - 1][0], L[n - 1][1]);
  if (capEnd) { const e = pts[n - 1], a0 = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]); p.arc(e[0], e[1], ws[n - 1] / 2, a0, a0 - Math.PI, true); } else p.lineTo(R[n - 1][0], R[n - 1][1]);
  for (let i = n - 2; i > 0; i--) p.quadraticCurveTo(R[i][0], R[i][1], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2);
  p.lineTo(R[0][0], R[0][1]);
  if (capStart) { const s = pts[0], a0 = Math.atan2(R[0][1] - s[1], R[0][0] - s[0]); p.arc(s[0], s[1], ws[0] / 2, a0, a0 - Math.PI, true); }
  p.closePath(); return p;
}
function catmull(pts, k = 6) {
  const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(d => .5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); } }
  out.push(pts[pts.length - 1].slice()); return out;
}
function polyPath(pts, close = false) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; }
function arclen(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
function alongPath(pts, L, s) { // point and tangent at arclength s
  s = clamp(s, 0, L[L.length - 1]); let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const u = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = pts[i - 1], b = pts[i];
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
}

// ---------------------------------------------------------------- stepped, leaning spires (medieval rock)
function spirePts(bx, by, w, h, lean, R) {
  const L = [], Rt = [], n = 4 + (R() * 3 | 0), topW = w * (.12 + R() * .1), tx = bx + lean * h;
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx - w / 2, tx - topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); L.push([x - run, y + h / n * (.15 + R() * .2)]); L.push([x - run, y]); L.push([x + run * .3, y]); } else L.push([x, y]); }
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx + w / 2, tx + topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); Rt.push([x + run, y + h / n * (.15 + R() * .2)]); Rt.push([x + run, y]); Rt.push([x - run * .3, y]); } else Rt.push([x, y]); }
  const top = [[tx - topW / 2, by - h], [tx - topW * .1, by - h - h * .03], [tx + topW * .2, by - h + h * .01], [tx + topW / 2, by - h]];
  return L.concat(top.slice(1, 3), Rt.reverse());
}

// ---------------------------------------------------------------- camera: {x, y, z, r} over the flat picture
function camMatrix(c) { return new DOMMatrix().translate(W / 2, H / 2).rotate((c.r || 0) * 180 / Math.PI).scale(c.z).translate(-c.x, -c.y); }
// the camera that shows the whole 4800 x 2700 picture in a 1920 x 1080 frame
const WW = 4800, WH = 2700, BRD = 120;
const WHOLE = { x: WW / 2, y: WH / 2, z: W / WW, r: 0 };

// ================================================================ painters (from world.js)
let PAINTC;
function makePaint() {   // ground ultramarine as paint: granular, deep, matte
  const s = 512, c = cnv(s, s), g = c.getContext('2d'); g.drawImage(GRAINC, 0, 0);
  const im = g.getImageData(0, 0, s, s), d = im.data, A = [20, 30, 98], B = [58, 82, 176];
  for (let i = 0; i < d.length; i += 4) { const v = d[i] / 255, u = clamp(v * 1.15 - .1); d[i] = lerp(A[0], B[0], u); d[i + 1] = lerp(A[1], B[1], u); d[i + 2] = lerp(A[2], B[2], u); }
  g.putImageData(im, 0, 0); return c;
}
function paint(g, path, fill, rim, rimW, lw = 2.4) {   // flat pigment: fill, inner darker band, ink line; covers gold behind it
  g.fillStyle = fill; g.fill(path); if (rim) rimShade(g, path, rim, rimW || 10);
  ink(g, path, lw); maskErase(g, path);
}
const PALE = { lil: ['#cbc1de', '#9a8fb7', '#efeaf7'], az: ['#abc7db', '#7599b5', '#dfecf4'], ro: ['#e6c6bd', '#b78c81', '#f7e5df'], ve: ['#acd0c0', '#76a291', '#ddefe7'] };
const MIDP = { ve: [VERDI, VERDI_D, '#9fd8c0'], ro: ['#d4877c', '#94503f', '#f4c4b6'], az: ['#5f93b8', '#38668a', '#b7d6ea'], li: [LILAC, LILAC_D, LILAC_L] };
function cluster(out, R, cx, by, h, w, n, cols, o = {}) {   // one tall spire with smaller ones leaning off it: a clump, not a fence
  const items = [{ bx: cx, h, w, lean: (R() - .5) * .06, c: 0 }];
  for (let k = 1; k <= n; k++) { const sd = k % 2 ? -1 : 1, rank = Math.ceil(k / 2), off = w * (.42 + .3 * R()) * rank;
    items.push({ bx: cx + sd * off, h: h * (.26 + .3 * R()) / Math.pow(rank, .35), w: w * (.62 + .25 * R()), lean: sd * (.05 + .09 * R()), c: k, dy: 20 + R() * 50 * rank }); }
  items.sort((a, b) => b.h - a.h);   // tallest behind
  items.forEach(it => { const col = cols[(it.c + (o.shift || 0)) % cols.length], y = by + (it.dy || 0);
    out.push({ pts: spirePts(it.bx, y, it.w, it.h, it.lean, R), col: col[0], colD: col[1], top: col[2], bx: it.bx, by: y, w: it.w, h: it.h, pale: !!o.pale }); });
}
function mesa(R, bx, by, w, h, col) {   // a broad, flat-topped rock: breaks the rhythm of the spires
  const pts = [[bx - w / 2, by]], n = 3; for (let i = 1; i <= n; i++) { const y = by - h * i / n, x = bx - w / 2 + w * .09 * i + (R() - .5) * 20; pts.push([x - 18, y + 16], [x - 18, y], [x + 8, y]); }
  pts.push([bx + w * .12, by - h - 10], [bx + w * .28, by - h]);
  for (let i = n; i >= 1; i--) { const y = by - h * i / n, x = bx + w / 2 - w * .09 * i + (R() - .5) * 20; pts.push([x - 8, y], [x + 18, y], [x + 18, y + 16]); }
  pts.push([bx + w / 2, by]);
  return { pts, col: col[0], colD: col[1], top: col[2], bx, by, w, h, pale: true };
}
function drawSky(g, wtri = []) {   // wtri: [[x, y, r, rot], ...] white-lead dot stars
  if (!g.__paint) { g.__paint = g.createPattern(PAINTC, 'repeat'); g.__paint.setTransform(new DOMMatrix().scale(1.1)); }
  g.fillStyle = g.__paint; g.fillRect(-200, -200, WW + 400, WH + 400);
  const gr = g.createLinearGradient(0, 0, 0, 2000); gr.addColorStop(0, 'rgba(8,10,48,.4)'); gr.addColorStop(.7, 'rgba(20,30,100,.08)'); gr.addColorStop(1, 'rgba(80,110,200,.16)');
  g.fillStyle = gr; g.fillRect(-200, -200, WW + 400, 2400);
  for (const [x, y, r, rot] of wtri) triad(g, x, y, r, .45, rot * TAU);   // white-lead dot stars between the gold ones
}
function drawStar(g, s) {
  const p = P2(q => star8(q, s.x, s.y, s.r, s.n === 6 ? .5 : .42, s.rot, s.n));
  g.save(); g.translate(3, 4); g.fillStyle = 'rgba(6,10,40,.55)'; g.fill(p); g.restore();   // raised (gesso) gold casts a small shadow
  leaf(g, p, [s.x - s.r, s.y - s.r, s.r * 2, s.r * 2], { lw: 1.8, rimW: 3 });
  if (s.r > 26) { g.fillStyle = 'rgba(92,48,4,.6)'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.beginPath(); g.arc(s.x + Math.cos(a) * s.r * .26, s.y + Math.sin(a) * s.r * .26, 1.6, 0, TAU); g.fill(); } }
  gpush(s.x, s.y, s.r * 3.2, .9);
}
function sunRayPath(S, k, wavy) {
  return P2(q => {
    const a = k / 24 * TAU, w = TAU / 24 * .36, r0 = S.r - 6, r1 = S.r + (k % 2 ? 80 : 122);
    if (!wavy || k % 2) { q.moveTo(S.x + Math.cos(a - w) * r0, S.y + Math.sin(a - w) * r0); q.lineTo(S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1); q.lineTo(S.x + Math.cos(a + w) * r0, S.y + Math.sin(a + w) * r0); q.closePath(); }
    else { const pts = [], back = [];
      for (let j = 0; j <= 10; j++) { const u = j / 10, rr = lerp(r0, r1, u), ww = w * (1 - u) * 1.05, off = Math.sin(u * Math.PI * 2.2) * .05 * (1 - u * .4); pts.push([a + off - ww, rr]); back.unshift([a + off + ww, rr]); }
      pts.concat(back).forEach(([an, rr], i) => i ? q.lineTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr) : q.moveTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr)); q.closePath(); }
  });
}
// sunburst S = {x, y, r} (its punched rings are sized for r near 250): { dim: dark (1) → lit (0); rayDim(k): per ray; glory 0..1 (long thin painted rays); ring: {x, y, r} a lit region spreading over the disc }
function drawSun(g, S, o = {}) {
  const dim = o.dim ?? DIM;
  if (o.glory > 0) {
    for (let k = 0; k < 48; k++) { const a = (k + .5) / 48 * TAU, r0 = S.r + 150, r1 = r0 + ((k % 2 ? 120 : 250) + 20 * Math.sin(k * 2.3)) * o.glory, w = .013;   // painted rays: thin tapered wedges of leaf
      const p = P2(q => { q.moveTo(S.x + Math.cos(a - w) * r0, S.y + Math.sin(a - w) * r0); q.lineTo(S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1); q.lineTo(S.x + Math.cos(a + w) * r0, S.y + Math.sin(a + w) * r0); q.closePath(); });
      const mx = S.x + Math.cos(a) * (r0 + r1) / 2, my = S.y + Math.sin(a) * (r0 + r1) / 2, hb = (r1 - r0) / 2 + 12;
      leaf(g, p, [mx - hb, my - hb, hb * 2, hb * 2], { lw: 1.1, rim: false, dim: .35 }); }
  }
  const disc = P2(q => q.arc(S.x, S.y, S.r, 0, TAU));
  g.save(); g.translate(8, 10); g.fillStyle = 'rgba(6,10,40,.5)'; for (let k = 0; k < 24; k++) g.fill(sunRayPath(S, k, true)); g.fill(disc); g.restore();
  for (let k = 0; k < 24; k++) { const p = sunRayPath(S, k, true), a = k / 24 * TAU, mx = S.x + Math.cos(a) * (S.r + 58), my = S.y + Math.sin(a) * (S.r + 58);
    leaf(g, p, [mx - 80, my - 80, 160, 160], { lw: 2.2, rimW: 5, dim: o.rayDim ? o.rayDim(k) : dim }); }
  // the disc: a vermilion ring with white pearls under the gold edge, then leaf
  const ring = P2(q => { q.arc(S.x, S.y, S.r + 16, 0, TAU); });
  g.fillStyle = VERM; g.fill(ring); rimShade(g, ring, VERM_D, 6); ink(g, ring, 2.4); maskErase(g, ring);
  pearls(g, S.x, S.y, S.r + 8.5, 72, 2.6, .9);
  const deco = (dd) => {
    g.save(); g.clip(disc);
    const punch = (r, n, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r; g.fillStyle = `rgba(92,48,4,${.62 + .2 * dd})`; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); g.fillStyle = `rgba(255,246,200,${.5 * (1 - .7 * dd)})`; g.beginPath(); g.arc(x - d * .35, y - d * .35, d * .4, 0, TAU); g.fill(); } };
    punch(S.r - 22, 72, 3.6); punch(S.r - 48, 60, 2.6); punch(150, 44, 3); punch(84, 28, 2.6);
    g.strokeStyle = 'rgba(92,48,4,.55)'; g.lineWidth = 2; for (const r of [S.r - 64, 118]) { g.beginPath(); g.arc(S.x, S.y, r, 0, TAU); g.stroke(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const pet = P2(q => { q.moveTo(S.x, S.y); q.quadraticCurveTo(S.x + Math.cos(a - .32) * 70, S.y + Math.sin(a - .32) * 70, S.x + Math.cos(a) * 62, S.y + Math.sin(a) * 62); q.quadraticCurveTo(S.x + Math.cos(a + .32) * 70, S.y + Math.sin(a + .32) * 70, S.x, S.y); });
      g.strokeStyle = 'rgba(92,48,4,.6)'; g.lineWidth = 1.8; g.stroke(pet); }
    g.restore();
  };
  leaf(g, disc, [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], { lw: 2.8, rimW: 9, dim }); deco(dim);
  if (o.ring && o.ring.r > 0) {   // the lit leaf spreading from where the flame touched
    const rg = P2(q => q.arc(o.ring.x, o.ring.y, o.ring.r, 0, TAU));
    g.save(); g.clip(rg); leaf(g, disc, [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], { lw: 2.8, rimW: 9, dim: 0, nomask: true }); deco(0); g.restore();
  }
  gpush(S.x, S.y, S.r * 1.6, .7); for (let k = 0; k < 24; k += 2) { const a = k / 24 * TAU; gpush(S.x + Math.cos(a) * (S.r + 70), S.y + Math.sin(a) * (S.r + 70), 70, .8); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .13; gpush(S.x + Math.cos(a) * (S.r - 22), S.y + Math.sin(a) * (S.r - 22), 46, .75); }
}

function drawSpire(g, S, o = {}) {
  const p = polyPath(S.pts, true);
  g.fillStyle = S.col; g.fill(p);
  g.save(); g.clip(p); const tip = S.pts.reduce((a, q) => q[1] < a[1] ? q : a, S.pts[0]);
  g.fillStyle = rgba(S.colD, S.pale ? .32 : .5); g.beginPath(); g.moveTo(tip[0] + S.w * .02, tip[1] - 5); g.lineTo(S.bx + S.w * .6, S.by + 5); g.lineTo(S.bx + S.w * .1, S.by + 5); g.closePath(); g.fill();
  g.strokeStyle = S.colD; g.lineWidth = Math.max(4, S.w * .03); g.stroke(p);
  const R = mulberry(Math.round(S.bx * 7 + S.h)); g.strokeStyle = rgba(S.colD, .55); g.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) { const y = S.by - S.h * (.15 + R() * .7), x = S.bx + (R() - .5) * S.w * .5; g.beginPath(); g.moveTo(x - S.w * .15, y + 8); g.quadraticCurveTo(x, y - 6, x + S.w * .17, y + 4); g.stroke(); }
  g.restore();
  ink(g, p, S.pale ? 2.0 : 2.6, S.pale ? '#4a3a40' : INK);
  g.strokeStyle = 'rgba(255,252,238,.88)'; g.lineWidth = 2.4 * LWH; g.lineCap = 'round';
  let st = 0;
  for (let k = 1; k < S.pts.length - 1; k++) { const a = S.pts[k], b = S.pts[k + 1]; if (Math.abs(a[1] - b[1]) < .5 && Math.abs(a[0] - b[0]) > 2) { const d = Math.sign(b[0] - a[0]); g.beginPath(); g.moveTo(a[0] + d * 3, a[1] + 4); g.lineTo(b[0] - d * 3, b[1] + 4); g.stroke();
    if (!S.pale && (st++ % 2 === 0)) triad(g, (a[0] + b[0]) / 2, a[1] + 16, 2.6, .85, R() * TAU); } }
  g.strokeStyle = rgba(S.top, .92); g.lineWidth = 2.4 * LWH * 1.7; g.beginPath(); g.moveTo(tip[0] - S.w * .04, tip[1] + S.h * .05); g.lineTo(lerp(tip[0], S.bx - S.w * .3, .45), lerp(tip[1], S.by, .45)); g.stroke();
  if (!S.pale) for (let i = 0; i < 2; i++) triad(g, S.bx - S.w * (.12 + .1 * i), S.by - S.h * (.3 + .25 * i), 3, .8, R() * TAU);
  maskErase(g, p);
}
// meadow: `top` is the skyline [[x, y], ...]; `humps` are [x0, x1, yBase, height, colour] hills painted inside it; flowers from `seed`
function topAt(top, x) { for (let i = 1; i < top.length; i++) if (x <= top[i][0]) return lerp(top[i - 1][1], top[i][1], (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0])); return top[top.length - 1][1]; }
function drawMeadow(g, ctrl, humps = [], seed = 8) {
  const top = catmull(ctrl, 6), p = polyPath([...top, [WW + 200, WH + 200], [-200, WH + 200]], true);
  paint(g, p, VERD, VERD_D, 22, 2.8);
  for (const [x0, x1, yb, hh, col] of humps) {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(x0, x1, u), yb - hh * Math.pow(Math.sin(Math.PI * u), .7)]); }
    const hp = polyPath([...pts, [x1, WH + 200], [x0, WH + 200]], true); g.save(); g.clip(p); paint(g, hp, col, VERD_D, 18, 2.4); g.restore();
    hiLine(g, pts.slice(6, 20).map(q => [q[0], q[1] + 7]), 2.6, .6);
    pearlLine(g, pts.slice(21, 32).map(q => [q[0], q[1] + 12]), 26, 2.6, .7);
  }
  const R = mulberry(seed), y0 = Math.min(...ctrl.map(q => q[1]));
  for (let i = 0; i < 460; i++) { const x = R() * WW, y = y0 + R() * (WH - y0); if (y < topAt(top, x) + 20) continue;
    if (R() < .4) { g.strokeStyle = VERD_L; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 10, y - 14, x + (R() - .5) * 8, y - 24); g.stroke(); continue; }
    if (R() < .35) { triad(g, x, y, 2.6, .85, R() * TAU); continue; }
    const c = [WHITE, VERM_L, ROSE, '#9ec1e6'][(R() * 4) | 0], r = 4.5 + R() * 3; g.fillStyle = c; for (let k = 0; k < 5; k++) { const an = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, r * .6, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(42,26,16,.8)'; g.beginPath(); g.arc(x, y, r * .3, 0, TAU); g.fill(); }
}
function drawPath(g, pts) {   // a pale road along pts, narrowing with distance
  const L = arclen(pts), ws = pts.map((_, i) => lerp(48, 26, i / (pts.length - 1)));
  const p = tubePath(pts, ws);
  paint(g, p, '#ece4d6', '#b9ab98', 7, 2.2);
  g.save(); g.clip(p); const R = mulberry(4); g.fillStyle = 'rgba(120,100,84,.5)';
  for (let s = 0; s < L[L.length - 1]; s += 22) { const q = alongPath(pts, L, s); g.beginPath(); g.arc(q.x + (R() - .5) * 18, q.y + (R() - .5) * 10, 2.2 + R() * 2, 0, TAU); g.fill(); }
  g.restore();
}
function drawTree(g, T, front) {
  const { x, y, r, th } = T, cy = y - th - r * .55;
  if (!front) { if (T.cyp) return;
    const tr = P2(q => { q.moveTo(x - 12, y); q.quadraticCurveTo(x - 8, y - th * .6, x - 18, cy + r * .4); q.lineTo(x + 16, cy + r * .4); q.quadraticCurveTo(x + 7, y - th * .6, x + 13, y); q.closePath(); });
    paint(g, tr, '#7a4a26', '#4f2c12', 6, 2.4); hiLine(g, [[x - 5, y - 10], [x - 4, y - th * .7]], 2, .55);
    return;
  }
  const R = mulberry(50 + T.seed);
  if (T.cyp) {
    const h = r * 5.2, top = y - h, cp = P2(q => { q.moveTo(x, top); q.bezierCurveTo(x + r * .9, top + h * .35, x + r * 1.0, y - h * .25, x + r * .35, y - 20); q.lineTo(x - r * .35, y - 20); q.bezierCurveTo(x - r * 1.0, y - h * .25, x - r * .9, top + h * .35, x, top); q.closePath(); });
    paint(g, cp, VERDI_D, '#163f33', r * .22, 2.6);
    g.save(); g.clip(cp); g.strokeStyle = VERDI; g.lineWidth = 2.6; for (let i = 1; i < 9; i++) { const yy = top + h * i / 9.5, ww = r * .7 * Math.sin(Math.PI * i / 9.5); g.beginPath(); g.moveTo(x - ww, yy + 10); g.quadraticCurveTo(x, yy - 8, x + ww, yy + 10); g.stroke(); } g.restore();
    hiLine(g, [[x - r * .25, top + h * .12], [x - r * .55, top + h * .45], [x - r * .5, y - h * .3]], 2.2, .6);
    for (let i = 0; i < 3; i++) triad(g, x - r * .1 + (R() - .5) * r * .5, top + h * (.25 + .2 * i), 2.4, .8, R() * TAU);
    return;
  }
  const pts = []; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, rr = r * (1 + .07 * Math.abs(Math.sin(a * 6))); pts.push([x + Math.cos(a) * rr, cy + Math.sin(a) * rr * .92]); }
  const cr = polyPath(pts, true);
  paint(g, cr, VERD, VERD_D, r * .2, 2.8);
  g.save(); g.clip(cr); g.strokeStyle = VERD_L; g.lineWidth = 2.6; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .8, lx = x + Math.cos(a) * rr, ly = cy + Math.sin(a) * rr; g.beginPath(); g.arc(lx, ly, 10 + R() * 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(255,252,238,.82)'; g.lineWidth = 2.6 * LWH; g.beginPath(); g.arc(x, cy, r * .82, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  pearls(g, x, cy, r * .9, 9, 2.4, .85, Math.PI * 1.5, Math.PI * 1.95);
  for (let i = 0; i < 4; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .6; triad(g, x + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.4, .8, R() * TAU); }
  for (const [fx, fy] of T.fruit) { const X = x + fx, Y = cy + fy, c = P2(q => q.arc(X, Y, 13, 0, TAU));
    g.fillStyle = 'rgba(20,40,20,.45)'; g.beginPath(); g.arc(X + 2.5, Y + 3, 13, 0, TAU); g.fill();
    leaf(g, c, [X - 13, Y - 13, 26, 26], { lw: 1.8, rimW: 2.5 }); gpush(X, Y, 44, 1); }
}
function drawCloud(g, c) {
  const n = 14, pts = []; for (let k = 0; k <= n; k++) { const u = k / n; pts.push([c.x - c.w / 2 + u * c.w, c.y - Math.sin(u * Math.PI) * 18 * c.s]); }
  const th = 70 * c.s, top = [], bot = [], C = catmull(pts, 4);
  for (let i = 0; i < C.length; i++) { const u = i / (C.length - 1), env = Math.sin(u * Math.PI), b = c.bumps[Math.floor(u * 8.999)], sc = Math.abs(Math.sin(u * Math.PI * 9)) * 22 * c.s * b;
    top.push([C[i][0], C[i][1] - th * env * .7 - sc * env]); bot.push([C[i][0], C[i][1] + th * env * .3]); }
  const p = polyPath(top.concat(bot.reverse()), true);
  g.fillStyle = '#eef0f8'; g.fill(p); rimShade(g, p, 'rgba(110,140,210,.65)', 16); ink(g, p, 2.4); maskErase(g, p);
  g.strokeStyle = 'rgba(80,110,190,.65)'; g.lineWidth = 2.6; for (let k = 1; k < 5; k++) { const i = Math.floor(k / 5 * (C.length - 1)); g.beginPath(); g.arc(C[i][0], C[i][1] - th * .12, th * .26, Math.PI * .1, Math.PI * 1.3); g.stroke(); }
  pearlLine(g, bot.slice(Math.floor(bot.length * .2), Math.floor(bot.length * .8)).map(q => [q[0], q[1] - 9]), 18 * c.s, 2.2, .7);
}

// a gilded roundel: vermilion ring, pearls, punched rays. k 0..1 grows it; o.dim its own darkness
function roundel(g, cx, cy, R0, k = 1, o = {}) {
  const sc = R0 / 118, R = R0 * eo(k); if (R < 2) return;
  const ring = P2(q => q.arc(cx, cy, R + 12 * sc, 0, TAU)), disc = P2(q => q.arc(cx, cy, R, 0, TAU));
  g.save(); g.translate(5, 7); g.fillStyle = 'rgba(6,10,40,.5)'; g.fill(ring); g.restore();
  g.fillStyle = VERM; g.fill(ring); rimShade(g, ring, VERM_D, 5 * sc); ink(g, ring, 2.4); maskErase(g, ring);
  leaf(g, disc, [cx - R, cy - R, R * 2, R * 2], { lw: 2, rimW: 6 * sc, dim: o.dim ?? .1 });
  g.save(); g.clip(disc); g.strokeStyle = 'rgba(100,54,6,.5)'; g.lineWidth = 2;
  for (let a = 0; a < 24; a++) { const an = a / 24 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(an) * R * .35, cy + Math.sin(an) * R * .35); g.lineTo(cx + Math.cos(an) * R * .92, cy + Math.sin(an) * R * .92); g.stroke(); }
  g.restore();
  pearls(g, cx, cy, R + 6 * sc, 28, 2.4 * sc, .9);
  gpush(cx, cy - R * .5, 120 * sc, 1.1);
}
function drawLantern(g, x, y, tip, la, flame, t) {
  if (la <= 0) return;
  g.save(); g.globalAlpha = la;
  g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(x, y - 30); g.stroke();
  const glass = P2(q => { q.moveTo(x - 14, y - 22); q.lineTo(x + 14, y - 22); q.lineTo(x + 17, y + 14); q.lineTo(x - 17, y + 14); q.closePath(); });
  g.fillStyle = flame > 0 ? '#f3d28c' : '#3a3550'; g.fill(glass); maskErase(g, glass);
  if (flame > 0) {
    const f = Math.floor(t * 10) % 3, wob = [0, 1.5, -1.2][f], hgt = [0, 2, -1.5][f];
    const fl = (w, h, c) => { const p = P2(q => { q.moveTo(x, y + 9); q.bezierCurveTo(x - w, y + 6, x - w * .7, y - h * .5, x + wob, y - h - hgt); q.bezierCurveTo(x + w * .7, y - h * .5, x + w, y + 6, x, y + 9); }); g.fillStyle = c; g.fill(p); return p; };
    const p1 = fl(9, 20, VERM); g.strokeStyle = 'rgba(42,26,16,.7)'; g.lineWidth = 1.2; g.stroke(p1); fl(6, 13, OCHRE_L); fl(3, 7, WHITE);
  }
  ink(g, glass, 1.6);
  const cap = P2(q => { q.moveTo(x - 20, y - 22); q.quadraticCurveTo(x - 16, y - 40, x, y - 42); q.quadraticCurveTo(x + 16, y - 40, x + 20, y - 22); q.closePath(); });
  leaf(g, cap, [x - 20, y - 42, 40, 22], { lw: 1.6, rimW: 2.5 });
  const base = P2(q => q.rect(x - 20, y + 13, 40, 8)); leaf(g, base, [x - 20, y + 13, 40, 8], { lw: 1.6, rimW: 2 });
  for (const bx of [-15, 0, 15]) leafCord(g, polyPath([[x + bx * .9, y - 22], [x + bx * 1.08, y + 14]]), 3, { ink: 1.4 });
  goldPat(g); const ring = P2(q => q.arc(x, y - 46, 5, 0, TAU)); g.strokeStyle = g.__gp; g.lineWidth = 3; g.stroke(ring); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(ring);
  g.restore();
}
// painted glory around the flame: thin gold rays (how a medieval painter draws light)
function drawLampGlory(g, L, a, t) {
  if (a <= 0) return;
  const [x, y] = L; goldPat(g); const zk = Math.min(1, 1.5 / Math.max(ZOOM, .01));
  for (let k = 0; k < 16; k++) { const an = k / 16 * TAU + .1, r0 = 44, r1 = r0 + ((k % 2 ? 40 : 84) * zk * (1 + .05 * Math.sin(t * 9 + k))) * a;
    const p = P2(q => { const w = .05; q.moveTo(x + Math.cos(an - w) * r0, y + Math.sin(an - w) * r0); q.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); q.lineTo(x + Math.cos(an + w) * r0, y + Math.sin(an + w) * r0); q.closePath(); });
    g.save(); g.fillStyle = g.__gp; g.fill(p); g.fillStyle = 'rgba(255,240,190,.3)'; g.fill(p); g.strokeStyle = 'rgba(42,26,16,.6)'; g.lineWidth = .8 * LWK; g.stroke(p); g.restore(); maskPath(g, p); }
}

function drawBorder(g, k = 1) {
  if (k <= 0) return;
  const b = BRD, segL = 300;
  g.save();
  const outer = P2(q => { q.rect(-10, -10, WW + 20, WH + 20); q.rect(b, b, WW - 2 * b, WH - 2 * b); });
  const clipG = P2(q => { const L = k * WW * .52, Lh = k * WH * .52; q.rect(-10, -10, L + 10, b + 10); q.rect(WW - L, -10, L + 10, b + 10); q.rect(-10, WH - b, L + 10, b + 10); q.rect(WW - L, WH - b, L + 10, b + 10);
    q.rect(-10, -10, b + 10, Lh + 10); q.rect(-10, WH - Lh, b + 10, Lh + 10); q.rect(WW - b, -10, b + 10, Lh + 10); q.rect(WW - b, WH - Lh, b + 10, Lh + 10); });
  g.clip(clipG); g.clip(outer, 'evenodd');
  const segs = [];
  for (let x = b; x < WW - b; x += segL) segs.push([x, 0, Math.min(segL, WW - b - x), b, 'h']), segs.push([x, WH - b, Math.min(segL, WW - b - x), b, 'h']);
  for (let y = b; y < WH - b; y += segL) segs.push([0, y, b, Math.min(segL, WH - b - y), 'v']), segs.push([WW - b, y, b, Math.min(segL, WH - b - y), 'v']);
  segs.forEach(([sx, sy, sw, sh, o]) => {
    const idx = o === 'h' ? Math.round((sx - b) / segL) : Math.round((sy - b) / segL), col = idx % 2 ? [VERM, VERM_D] : [ULTRA, ULTRA_D];
    const p = P2(q => q.rect(sx, sy, sw, sh)); g.fillStyle = col[0]; g.fill(p); rimShade(g, p, col[1], 12); maskErase(g, p);
    g.strokeStyle = 'rgba(255,252,238,.88)'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath();
    if (o === 'h') { const cy = sy + sh / 2; for (let x = sx + 20; x <= sx + sw - 20; x += 4) { const u = (x - sx) / 60 * TAU; const yy = cy + Math.sin(u) * 16; x === sx + 20 ? g.moveTo(x, yy) : g.lineTo(x, yy); } }
    else { const cx = sx + sw / 2; for (let y = sy + 20; y <= sy + sh - 20; y += 4) { const u = (y - sy) / 60 * TAU; const xx = cx + Math.sin(u) * 16; y === sy + 20 ? g.moveTo(xx, y) : g.lineTo(xx, y); } }
    g.stroke(); g.fillStyle = 'rgba(255,252,238,.9)';
    for (let j = 0; j < 10; j++) { const u = (j + .5) / 10; const dx = o === 'h' ? sx + sw * u : sx + sw / 2 + (j % 2 ? 30 : -30), dy = o === 'h' ? sy + sh / 2 + (j % 2 ? 30 : -30) : sy + sh * u; g.beginPath(); g.arc(dx, dy, 4.5, 0, TAU); g.fill(); }
    ink(g, p, 2.4);
  });
  for (let x = b; x <= WW - b; x += segL) for (const yy of [b / 2, WH - b / 2]) { const c = P2(q => star8(q, x, yy, 32, .45)); leaf(g, c, [x - 32, yy - 32, 64, 64], { lw: 2.2 }); gpush(x, yy, 80, .8); }
  for (let y = b; y <= WH - b; y += segL) for (const xx of [b / 2, WW - b / 2]) { const c = P2(q => star8(q, xx, y, 32, .45)); leaf(g, c, [xx - 32, y - 32, 64, 64], { lw: 2.2 }); gpush(xx, y, 80, .8); }
  for (const [cx, cy] of [[b / 2, b / 2], [WW - b / 2, b / 2], [b / 2, WH - b / 2], [WW - b / 2, WH - b / 2]]) {
    const sq = P2(q => q.rect(cx - b / 2, cy - b / 2, b, b)); leaf(g, sq, [cx - b / 2, cy - b / 2, b, b], { lw: 2.6, rimW: 8 });
    const qf = P2(q => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; q.moveTo(cx + Math.cos(a) * 22 + 20, cy + Math.sin(a) * 22); q.arc(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 20, 0, TAU); } });
    g.fillStyle = ULTRA; g.fill(qf); ink(g, qf, 2.2); maskErase(g, qf);
    const dot = P2(q => q.arc(cx, cy, 12, 0, TAU)); leaf(g, dot, [cx - 12, cy - 12, 24, 24], { lw: 1.8 }); gpush(cx, cy, 90, 1);
    pearls(g, cx, cy, 48, 16, 3, .9);
  }
  g.restore();
  const fil = (inset, w) => { const L = k * WW * .52, Lh = k * WH * .52; const p = new Path2D();
    const e = inset; p.moveTo(e, e + Lh); p.lineTo(e, e); p.lineTo(e + L, e); p.moveTo(WW - e - L, e); p.lineTo(WW - e, e); p.lineTo(WW - e, e + Lh);
    p.moveTo(WW - e, WH - e - Lh); p.lineTo(WW - e, WH - e); p.lineTo(WW - e - L, WH - e); p.moveTo(e + L, WH - e); p.lineTo(e, WH - e); p.lineTo(e, WH - e - Lh); leafCord(g, p, w, { ink: 3 }); };
  fil(8, 13); fil(b - 2, 11);
}


// ================================================================ light (from film.js)
function lightAt(lights, x, y) {
  let v = 0; for (const L of lights) {
    if (L.type === 'r') { const d = Math.hypot(x - L.x, y - L.y) / L.r; if (d < 1) v += L.a * Math.pow(1 - d, 1.4); }
    else if (L.type === 'b') { const d = ((x - L.x) * L.nx + (y - L.y) * L.ny) / L.w; v += L.a * Math.exp(-d * d); }
    else if (L.type === 'o') { const d = (Math.hypot(x - L.x, y - L.y) - L.rad) / L.w; v += L.a * Math.exp(-d * d); }
  } return v;
}
// per pixel: where the mask says gold, find the leaf square (world grid, or a screen grid for leaf drawn in screen space),
// its tilt, and add light: squares facing the light flash, the others stay darker. The leaf's own texture is brightened
// (multiplied), so a lit square still shows its mottle and seams instead of turning into flat yellow.
const SCR_LS = .6;   // screen leaf: 1 px = 1 unit
function glintPass(M, lights, amb) {
  if (!lights.length && amb <= 0) { if (GWD) GWD.fill(0); return; }
  const md = MCg.getImageData(0, 0, W, H).data, img = ctx.getImageData(0, 0, W, H), fd = img.data;
  if (!GW) { GW = cnv(W / 4, H / 4); GWg = GW.getContext('2d'); GWD = new Float32Array(W / 4 * H / 4); GWI = GWg.createImageData(W / 4, H / 4); }
  GWD.fill(0); const QW = W / 4;
  const inv = M.inverse(), ia = inv.a, ib = inv.b, ic = inv.c, id = inv.d, ie = inv.e, iff = inv.f;
  const Ls = lights.map(L => ({ ...L, r2: L.r ? L.r * L.r : 0 }));
  let ci = 1e9, cj = 1e9, nx = 1, ny = 0, th = 0, fam = 0, tone = 0, ox = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4, A = md[p + 3]; if (A < 6) continue;
      const wx = ia * x + ic * y + ie, wy = ib * x + id * y + iff, scr = md[p + 1] < 128;
      const fx = scr ? x / SCR_LS : wx, fy = scr ? y / SCR_LS : wy;
      const j = Math.floor(fy / LS), ro = rowOff(j), i = Math.floor((fx + ro) / LS), gk = scr ? .6 : 1;
      if (i !== ci || j !== cj) { ci = i; cj = j; ox = ro; th = leafTilt(i, j); nx = Math.cos(th); ny = Math.sin(th); const fa = .5 + .5 * Math.cos(th - .9); fam = fa * fa * fa * fa; tone = leafTone(i, j); }
      // the leaf is not flat: each square is a little cupped along its tilt
      const lu = (fx + ox) / LS - i - .5, lv = fy / LS - j - .5, cup = 1 + .55 * (lu * nx + lv * ny);
      let R = amb * (.55 + .55 * fam);
      for (let k = 0; k < Ls.length; k++) { const L = Ls[k];
        if (L.type === 'r') { const dx = wx - L.x, dy = wy - L.y, d2 = dx * dx + dy * dy; if (d2 >= L.r2) continue; const d = Math.sqrt(d2), v = L.a * Math.pow(1 - d / L.r, 1.4);
          let f = .5 + .5 * (dx * nx + dy * ny) / (d + 1e-3); f *= f; R += v * (.5 + .75 * f); }
        else if (L.type === 'b') { const dd = ((wx - L.x) * L.nx + (wy - L.y) * L.ny) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
          let f = .5 + .5 * Math.cos(dd * 1.9 + th); f *= f; R += v * (.45 + .8 * f); }
        else { const dx = wx - L.x, dy = wy - L.y, dd = (Math.sqrt(dx * dx + dy * dy) - L.rad) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
          let f = .5 + .5 * Math.cos(dd * 2.2 + th); f *= f; R += v * (.5 + .8 * f); }
      }
      if (R < .004) continue;
      const k = A / 255 * Math.min(R * cup * gk, 2.2) * (.9 + .2 * tone);
      if (k > .6) GWD[(y >> 2) * QW + (x >> 2)] += (k - .6);
      const f = .82 * (1 - Math.exp(-1.15 * k)), r0 = fd[p], g0 = fd[p + 1], b0 = fd[p + 2];
      fd[p] = Math.min(255, r0 * (1 + .5 * k) + (250 - r0) * f); fd[p + 1] = Math.min(232, g0 * (1 + .45 * k) + (204 - g0) * f); fd[p + 2] = Math.min(150, b0 * (1 + .2 * k) + (96 - b0) * f);
    }
  }
  ctx.putImageData(img, 0, 0);
}
let GW, GWg, GWD, GWI;
function glowPass(gain) {   // a soft halo around the brightest gold (the eye's bloom), from the quarter-size light record
  if (!GWD) return; const n = GWD.length, d = GWI.data;
  for (let i = 0; i < n; i++) { const v = Math.min(1, GWD[i] / 16 * gain); d[i * 4] = 255; d[i * 4 + 1] = 196; d[i * 4 + 2] = 110; d[i * 4 + 3] = 255 * v * v; }
  GWg.putImageData(GWI, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(10px)'; ctx.globalAlpha = .55; ctx.drawImage(GW, 0, 0, W, H);
  ctx.filter = 'blur(36px)'; ctx.globalAlpha = .55; ctx.drawImage(GW, 0, 0, W, H);
  ctx.restore();
}
function flashes(M, lights) {   // four-point flashes where the light is strongest on a piece of gold
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter'; const z = Math.hypot(M.a, M.b);
  for (const p of GP) {
    const v = lightAt(lights, p.x, p.y) * p.k; if (v < .55) continue; const a = clamp((v - .55) * 1.4), r = Math.min(p.r * (.4 + .45 * a), 160 / z);
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * .5); rg.addColorStop(0, `rgba(255,246,215,${.4 * a})`); rg.addColorStop(1, 'rgba(255,232,160,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, r * .5, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,250,232,${.8 * a})`;
    for (const an of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) { const rr = an % (Math.PI / 2) ? r * .45 : r; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(an + .2); ctx.beginPath(); ctx.moveTo(-rr, 0); ctx.quadraticCurveTo(0, -rr * .06, rr, 0); ctx.quadraticCurveTo(0, rr * .06, -rr, 0); ctx.fill(); ctx.restore(); }
  }
  ctx.globalCompositeOperation = 'source-over';
}


// ================================================================ words: a vellum speech scroll (from film.js drawBanderole)
const SERIF = '"Noto Serif KR", "Noto Serif CJK KR", "Noto Serif", serif';
const WORD_INK = '#4a2c16';
// The scroll is drawn in the current (world) space around (cx, cy). hw is the half width of the band at k = 1, open 0..1
// unrolls it from the middle, k scales the whole piece (2.5 gives the film's screen size when the whole picture is in frame).
function scroll(g, cx, cy, hw, open = 1, k = 2.5) {
  if (open <= 0) return;
  g.save(); g.translate(cx, cy); g.scale(k, k);
  const h = 104, w = hw * open;
  for (const sd of [-1, 1]) { const ex = sd * w; const tail = P2(q => { q.moveTo(ex - sd * 6, -h / 2 + 22); q.lineTo(ex + sd * 62, -h / 2 + 34); q.lineTo(ex + sd * 38, 4); q.lineTo(ex + sd * 70, h / 2 + 22); q.lineTo(ex - sd * 6, h / 2 - 6); q.closePath(); });
    g.fillStyle = '#d8c69c'; g.fill(tail); rimShade(g, tail, '#a8926a', 8); g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(tail); maskErase(g, tail);
    const fold = P2(q => { q.moveTo(ex - sd * 3, h / 2 - 6); q.lineTo(ex - sd * 3, h / 2 + 14); q.lineTo(ex + sd * 24, h / 2 + 2); q.closePath(); }); g.fillStyle = '#8a7552'; g.fill(fold); g.lineWidth = 2; g.stroke(fold); maskErase(g, fold); }
  const band = P2(q => { q.moveTo(-w, -h / 2); q.bezierCurveTo(-w * .4, -h / 2 - 10, w * .4, -h / 2 + 9, w, -h / 2); q.lineTo(w, h / 2);
    q.bezierCurveTo(w * .4, h / 2 + 9, -w * .4, h / 2 - 10, -w, h / 2); q.closePath(); });
  g.fillStyle = VELL; g.fill(band); g.save(); g.clip(band); g.globalAlpha = .5; goldPat(g); g.fillStyle = g.__sp; g.fillRect(-w, -h, w * 2, h * 2); g.restore();
  rimShade(g, band, '#c9b386', 9); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(band); maskErase(g, band);
  g.strokeStyle = 'rgba(255,252,238,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w + 12, -h / 2 + 7); g.lineTo(w - 12, -h / 2 + 6); g.stroke();
  g.restore();
}
// Brown-ink words wiped on by the pen (wipe 0..1, left to right), centred on (cx, cy) in the current space. `size` is in
// that space's units: 110 is 44 px when the whole picture is in frame. With `read` and an id the finished words are
// reported to the flow check at their place on screen.
function inscribe(g, read, id, text, cx, cy, size, wipe = 1, color = WORD_INK, weight = 600) {
  if (wipe <= 0) return;
  g.save(); g.font = `${weight} ${size}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, x0 = cx - w / 2, y0 = cy - size * .6;
  g.beginPath(); g.rect(x0 - 4, y0, (w + 8) * clamp(wipe), size * 1.2); g.clip();
  g.fillStyle = color; g.fillText(text, cx, cy); g.restore();
  if (read && id && wipe >= 1) { const b = screenBox(g.getTransform(), x0, cy - size * .42, x0 + w, cy + size * .42); read(id, text, b[0], b[1], b[2] - b[0], b[3] - b[1]); }
}
function screenBox(M, x0, y0, x1, y1) {
  const ps = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(M));
  return [Math.min(...ps.map(p => p.x)), Math.min(...ps.map(p => p.y)), Math.max(...ps.map(p => p.x)), Math.max(...ps.map(p => p.y))];
}

// ================================================================ the frame (the order of film.js render())
let FR, FRg, MC, MCg, OUT, ctx, CAM = null;
/** Build the textures and the offscreen frame once. Call in the flow's `setup`. */
function init() {
  GOLDC = makeGold(); GOLDF = makeGoldFine(512, 3, 1); GOLDFF = makeGoldFine(1024, 9, 1.6); SPKC = makeSpk(); GRAINC = makeGrain(); PAINTC = makePaint();
  FR = cnv(W, H); FRg = FR.getContext('2d'); MC = cnv(W, H); MCg = MC.getContext('2d', { willReadFrequently: true });
  OUT = cnv(W, H); ctx = OUT.getContext('2d', { willReadFrequently: true });
}
/** Start a frame: returns the context to paint the picture on, already under the camera {x, y, z, r}. dim 0..1 is how dark all gold lies. */
function begin(cam, dim = 0) {
  if (FRg.reset) FRg.reset(); FRg.__gp = FRg.__sp = FRg.__paint = FRg.__gf = FRg.__gff = null;
  MCg.setTransform(1, 0, 0, 1, 0, 0); MCg.clearRect(0, 0, W, H);
  MK = { g: MCg, pre: new DOMMatrix(), col: '#fff' }; GP = []; DIM = dim;
  CAM = camMatrix(cam); setZoom(cam.z); FRg.setTransform(CAM);
  return FRg;
}
/**
 * Finish the frame onto the flow's canvas `g`: pigment grain, night, then light on gold only.
 * lights: [{type:'r', x, y, r, a}] a lamp, [{type:'b', x, y, nx, ny, w, a}] a band, [{type:'o', x, y, rad, w, a}] a ring; world units.
 * amb: light on every piece of gold. night 0..1 sinks the pigments toward blue. lamps: [[x, y, a], ...] warm pools around flames.
 */
function finish(g, { lights = [], amb = 0, night = 0, glow = .6, lamps = [] } = {}) {
  const M = CAM;
  FRg.setTransform(1, 0, 0, 1, 0, 0); FRg.save(); FRg.globalCompositeOperation = 'multiply'; FRg.globalAlpha = .14; FRg.fillStyle = FRg.createPattern(GRAINC, 'repeat'); FRg.fillRect(0, 0, W, H); FRg.restore();
  MK = null;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(FR, 0, 0);
  if (night > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = night; ctx.fillStyle = 'rgb(150,158,206)'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  ctx.setTransform(M); ctx.globalCompositeOperation = 'screen';
  for (const [x, y, a = 1] of lamps) { const rr = 420, rg = ctx.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, `rgba(255,190,110,${.32 * a})`); rg.addColorStop(.4, `rgba(220,150,80,${.12 * a})`); rg.addColorStop(1, 'rgba(200,140,80,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  glintPass(M, lights, amb);
  glowPass(glow);
  flashes(M, lights);
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, a = 1] of lamps) { const rr = 90, rg = ctx.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, `rgba(255,220,150,${.5 * a})`); rg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = ctx.createRadialGradient(W * .5, H * .45, H * .42, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${night > .5 ? '10,12,40,.4' : '40,20,5,.24'})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  g.drawImage(OUT, 0, 0);
}

export {
  popS, cnv, rgba, mixHex,
  LAPIS, LAPIS_D, LAPIS_L, ULTRA, ULTRA_D, ULTRA_V, VERM, VERM_D, VERM_L, VERD, VERD_D, VERD_L, VERDI, VERDI_D, INK, GALL, ROSE, ROSE_D,
  WHITE, BOLE, OCHRE, OCHRE_D, OCHRE_L, AZUR, AZUR_D, AZUR_L, ASH, ASH_D, LILAC, LILAC_D, LILAC_L, WOOD, WOOD_D, VELL, PALE, MIDP,
  LS, leaf, gold, leafCord, goldStroke, gpush, maskErase, ink, paint, shape, rimShade, hiLine, triad, pearls, pearlLine, star8, P2,
  tubePath, catmull, polyPath, arclen, alongPath, spirePts, cluster, mesa,
  WW, WH, BRD, WHOLE, camMatrix,
  drawSky, drawStar, drawSun, drawSpire, drawMeadow, drawPath, drawTree, drawCloud, roundel, drawLantern, drawLampGlory, drawBorder,
  scroll, inscribe, SERIF, WORD_INK, lightAt, init, begin, finish,
};
