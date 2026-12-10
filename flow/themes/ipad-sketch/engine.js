// Tablet Sketch Explainer: one cream canvas on a tablet; grainy pencil lines first, flat colour blocks after, shifted off
// the line and not quite filled; the canvas is pinched, panned and turned between ideas; a clean stylus rides the mark.
// Adapted from Lemo-Opuscar styles/ipad-sketch/demo (index.html; MIT). Cut out of the film file: the paper grain, the
// pencil brush (PEN), colour blocks (BLOB), occlusion (OCC), the cache of finished marks, the grain-threshold composite,
// the gesture camera and the stylus. Changed here: the page size and buffer scale are set by `init`, the film's page,
// voice, subtitles cues, sound events and colour-flood scene are gone, and lettering (`WRITE`) is a canvas font revealed
// left to right through the pencil threshold, because the demo's glyph skeletons (glyphs.json) and fonts are not in the
// clone. Must-read lettering is reported with `texts(read, t)`.
import { W, H } from '/core/flow.js';

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const TAU = Math.PI * 2;

/** System colours (every film) and a few soft subject colours. Subject colours get a darker twin for a 42% shadow block. */
export const C = {
  paper: '#f3eadb', graphite: '#43362e', light: '#a8998a', coral: '#dc6a4c', mustard: '#f1c04f',
  red: '#d9463c', orange: '#ec8d3e', leaf: '#8fb47c', leafDk: '#5f8f5a', sage: '#a9c79a', water: '#9cc4d6', waterDk: '#6f9fb4',
  band: '#e98a6e', brown: '#8a5433', cream: '#f3d9a4',
};
const hex = c => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];

// ---------- seeded randomness and noise ----------
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = mulberry(20261031);
export const rnd = (a = 0, b = 1) => a + (b - a) * R();
function h2(x, y) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const n1 = (s, seed) => vn(s, seed * 13.7);

// ---------- the canvas domain (world units) and its buffers ----------
let X0, Y0, DW, DH, S, BW, BH, GRAIN, GRAIN2, CACHE, WORK, TG, WC, wx, TMP, tx, TMP2, tx2, cacheK = 0;
const PX = x => (x - X0) * S, PY = y => (y - Y0) * S;
const LAYERS = { light: { col: hex(C.light), alpha: 0.55 }, graph: { col: hex(C.graphite), alpha: 0.95 }, coral: { col: hex(C.coral), alpha: 0.95 } };
const ORDER = ['light', 'graph', 'coral'];
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mkTarget() { const fc = mkCanvas(BW, BH); return { L: { light: new Float32Array(BW * BH), graph: new Float32Array(BW * BH), coral: new Float32Array(BW * BH) }, fc, fx: fc.getContext('2d', { willReadFrequently: true }) }; }
function tmpSize(c, w, h) { if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } }

function buildGrain() {
  const N = BW * BH, wn = new Float32Array(N), tmp = new Float32Array(N);
  GRAIN = new Float32Array(N); GRAIN2 = new Float32Array(N);
  const GK = 1.5 / S; // grain sized in canvas units, so it scales with the camera and never crawls
  for (let i = 0; i < N; i++) wn[i] = h2(Math.floor(i % BW * GK) * 3 + 11, Math.floor((i / BW | 0) * GK) * 7 + 5);
  for (let y = 0; y < BH; y++) { const o = y * BW; for (let x = 0; x < BW; x++) tmp[o + x] = (wn[o + Math.max(0, x - 1)] + wn[o + x] + wn[o + Math.min(BW - 1, x + 1)]) / 3; }
  for (let y = 0; y < BH; y++) { const a = Math.max(0, y - 1) * BW, b = y * BW, c = Math.min(BH - 1, y + 1) * BW;
    for (let x = 0; x < BW; x++) {
      const fine = (tmp[a + x] + tmp[b + x] + tmp[c + x]) / 3;
      const gx = x * GK, gy = y * GK, g = 0.45 * fine * 1.6 - 0.22 + 0.35 * vn(gx / 2.3 + gy * 0.35 / 2.3, gy / 1.6) + 0.2 * vn(gx / 7, gy / 7);
      GRAIN[b + x] = g; GRAIN2[b + x] = vn(gx / 90, gy / 90) * 0.6 + vn(gx / 23, gy / 23) * 0.4;
    } }
  let m = 0, v = 0, n = 0; for (let i = 0; i < N; i += 7) { m += GRAIN[i]; n++; } m /= n; for (let i = 0; i < N; i += 7) v += (GRAIN[i] - m) ** 2; v = Math.sqrt(v / n);
  for (let i = 0; i < N; i++) GRAIN[i] = clamp(0.5 + (GRAIN[i] - m) / v * 0.2);
}

/**
 * Call once in setup, before any mark. The page is the world rectangle (x0, y0, w, h) in canvas units; scale is buffer
 * pixels per unit (2 keeps grain clean up to a 2.5x push; 1.5 is lighter and fine to about 1.8x). seed fixes every wobble.
 */
export function init({ x0 = -60, y0 = -60, w = W + 120, h = H + 120, scale = 1.5, seed = 20261031 } = {}) {
  X0 = x0; Y0 = y0; DW = w; DH = h; S = scale; BW = Math.round(DW * S); BH = Math.round(DH * S);
  R = mulberry(seed); EL.length = 0; CAM = []; DYN.length = 0; cacheK = 0;
  WC = mkCanvas(BW, BH); wx = WC.getContext('2d');
  TMP = mkCanvas(900, 900); tx = TMP.getContext('2d', { willReadFrequently: true });
  TMP2 = mkCanvas(900, 900); tx2 = TMP2.getContext('2d');
  buildGrain(); CACHE = mkTarget(); WORK = mkTarget(); TG = CACHE;
}

// ---------- geometry ----------
export function spline(P, step = 2) {
  if (P.length < 2) return P.slice();
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  out.push(P[P.length - 1]); return out;
}
export function resample(P, step) {
  const out = [P[0].slice()]; let acc = 0;
  for (let i = 1; i < P.length; i++) { let [x0, y0] = P[i - 1]; const [x1, y1] = P[i]; let d = Math.hypot(x1 - x0, y1 - y0);
    while (acc + d >= step) { const t = (step - acc) / d; x0 += (x1 - x0) * t; y0 += (y1 - y0) * t; out.push([x0, y0]); d = Math.hypot(x1 - x0, y1 - y0); acc = 0; }
    acc += d; }
  return out;
}
/** An ellipse (or an arc of one) as a polyline; wob > 0 makes it a little hand-drawn. */
export function ell(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU, n = 64, wob = 0) { const P = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, k = 1 + wob * Math.sin(2 * a), x = rx * Math.cos(a) * k, y = ry * Math.sin(a) * k; P.push([cx + x * c - y * s, cy + x * s + y * c]); } return P; }
export function bez(p0, p1, p2, p3, n = 24) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return P; }
export function rotP(P, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
export function bbox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; }
export function centroid(P) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; }
function roughen(P, amp = 1.6) { // closed polygon displaced along its normal by noise: a ragged edge
  const seed = rnd(0, 999), D = resample(P.concat([P[0]]), 3), N = D.length, out = [];
  for (let i = 0; i < N; i++) { const a = D[(i - 1 + N) % N], b = D[(i + 1) % N]; let tx_ = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx_, ty) || 1; tx_ /= l; ty /= l;
    const s = i * 3, off = amp * ((n1(s / 30, seed) - 0.5) * 1.6 + (n1(s / 4, seed + 5) - 0.5) * 0.9 + (h2(i, seed | 0) - 0.5) * 0.5);
    out.push([D[i][0] - ty * off, D[i][1] + tx_ * off]); }
  return out;
}
export function plen(P) { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; }
export function along(P, d) {
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l) { const u = l ? d / l : 0; return [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)]; } d -= l; }
  return P[P.length - 1].slice();
}
function polyPath(c, P, k = 1, ox = 0, oy = 0) { c.moveTo(P[0][0] * k + ox, P[0][1] * k + oy); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0] * k + ox, P[i][1] * k + oy); c.closePath(); }

// ---------- the timeline of marks ----------
// Each element: t0, d, apply(prog) into the current target, nib(prog) -> the world point the stylus is on.
const EL = [];
function addEl(e) { e.d = Math.max(e.d, 1 / 30); if (e.ghost) delete e.nib; EL.push(e); return e.t0 + e.d; }

/**
 * A pencil stroke along pts (world units), drawn from t0 over d seconds. Returns t0 + d, so strokes chain.
 * o: w width, p pressure, ta/tb taper in/out, wob wobble, layer 'light' (construction) | 'graph' | 'coral' (explaining),
 * smooth false to skip the spline, ghost true to hide the stylus. A t0 below 0 is a mark already on the page at frame 0.
 */
export function PEN(pts, o, t0, d) {
  const lay = o.layer || 'graph';
  const w = (o.w ?? 2.4) * 1.18, wob = o.wob ?? 0.8, press = o.p ?? 1, ta = o.ta ?? 0.18, tb = o.tb ?? 0.22, seed = rnd(0, 999);
  let P = o.smooth === false ? pts : spline(pts, 2); P = resample(P, 0.55); if (P.length < 2) return t0;
  const N = P.length, tot = (N - 1) * 0.55, st = new Float32Array(N * 4), nib = [];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < N; i++) {
    const a = P[Math.max(0, i - 2)], b = P[Math.min(N - 1, i + 2)]; let tx_ = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx_, ty) || 1; tx_ /= l; ty /= l;
    const s = i * 0.55, off = wob * ((n1(s / 38, seed) - 0.5) * 2 + (n1(s / 9, seed + 3) - 0.5) * 0.5);
    const qx = P[i][0] - ty * off, qy = P[i][1] + tx_ * off;
    let p = Math.pow(clamp(s / (tot * ta + 1e-3)), 0.55) * Math.pow(clamp((tot - s) / (tot * tb + 1e-3)), 0.55);
    p = press * (0.12 + 0.88 * p) * (0.82 + 0.18 * n1(s / 22, seed + 7));
    const r = w * 0.5 * (0.5 + 0.5 * p) * S, cx = PX(qx), cy = PY(qy);
    st[i * 4] = cx; st[i * 4 + 1] = cy; st[i * 4 + 2] = r; st[i * 4 + 3] = 0.3 + 0.7 * p;
    x0 = Math.min(x0, cx - r); y0 = Math.min(y0, cy - r); x1 = Math.max(x1, cx + r); y1 = Math.max(y1, cy + r);
    if (i % 8 === 0 || i === N - 1) nib.push([qx, qy]);
  }
  const bx0 = Math.max(0, Math.floor(x0 - 2)), by0 = Math.max(0, Math.floor(y0 - 2)), bx1 = Math.min(BW - 1, Math.ceil(x1 + 2)), by1 = Math.min(BH - 1, Math.ceil(y1 + 2));
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
  return addEl({ t0, d, ghost: o.ghost,
    nib: p => nib[Math.min(nib.length - 1, Math.floor(clamp(p) * (nib.length - 1)))],
    apply(prog) {
      const n = prog >= 1 ? N : Math.floor(prog * N); if (n < 2 || bw <= 0 || bh <= 0) return;
      const B = new Float32Array(bw * bh);
      for (let i = 0; i < n; i++) {
        const cx = st[i * 4] - bx0, cy = st[i * 4 + 1] - by0, r = st[i * 4 + 2], val = st[i * 4 + 3];
        const ix0 = Math.max(0, Math.floor(cx - r - 1)), ix1 = Math.min(bw - 1, Math.ceil(cx + r + 1)), iy0 = Math.max(0, Math.floor(cy - r - 1)), iy1 = Math.min(bh - 1, Math.ceil(cy + r + 1));
        for (let y = iy0; y <= iy1; y++) { const dy = y + 0.5 - cy, row = y * bw; for (let x = ix0; x <= ix1; x++) { const dx = x + 0.5 - cx, cov = r - Math.sqrt(dx * dx + dy * dy) + 0.5; if (cov <= 0) continue; const v = (cov > 1 ? 1 : cov) * val; if (v > B[row + x]) B[row + x] = v; } }
      }
      const buf = TG.L[lay];
      for (let y = 0; y < bh; y++) { const row = y * bw, o = (y + by0) * BW + bx0; for (let x = 0; x < bw; x++) { const v = B[row + x]; if (v) { const k = o + x; buf[k] = buf[k] + v - buf[k] * v; } } }
    } });
}

/** Occlusion: an object in front clears the lines (and, with fills, the colour) already drawn inside its outline, at t0. */
export function OCC(poly, t0, names = ORDER, fills = true) {
  const P = poly.map(([x, y]) => [PX(x), PY(y)]), [a, b, c, d] = bbox(P);
  const x0 = Math.max(0, Math.floor(a) - 1), y0 = Math.max(0, Math.floor(b) - 1), x1 = Math.min(BW, Math.ceil(c) + 1), y1 = Math.min(BH, Math.ceil(d) + 1), w = x1 - x0, h = y1 - y0;
  tmpSize(TMP, w, h); tx.clearRect(0, 0, w, h); tx.fillStyle = '#fff'; tx.beginPath(); polyPath(tx, P, 1, -x0, -y0); tx.fill();
  const id = tx.getImageData(0, 0, w, h).data, M = new Float32Array(w * h); for (let i = 0; i < w * h; i++) M[i] = id[i * 4 + 3] / 255;
  return addEl({ t0, d: 0, apply() {
    for (const nm of names) { const buf = TG.L[nm]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = M[y * w + x]; if (m) buf[(y + y0) * BW + x + x0] *= 1 - m; } }
    if (fills) { TG.fx.save(); TG.fx.globalCompositeOperation = 'destination-out'; TG.fx.beginPath(); polyPath(TG.fx, P); TG.fx.fill(); TG.fx.restore(); }
  } });
}

/**
 * A colour block: poly shifted off the line by (dx, dy), ragged edge, multiplied under the pencil, revealed along a
 * back-and-forth colouring path at angle ang with row spacing sp. holes and cuts are erased (highlights, objects in
 * front). stop < 1 leaves it half done. replace re-registers: what it covers loses its old colour first.
 */
export function BLOB(poly, col, o, t0, d) {
  const dx = o.dx ?? 7, dy = o.dy ?? 5, Q = roughen(poly.map(([x, y]) => [x + dx, y + dy]), o.amp ?? 1.5);
  const holes = (o.holes || []).map(h => h.map(([x, y]) => [x + dx, y + dy])), cuts = o.cuts || [];
  const [a, b, c, e] = bbox(Q);
  const ang = o.ang ?? -0.5, sp = o.sp ?? 9, ca = Math.cos(ang), sa = Math.sin(ang);
  const RQ = Q.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]), [, rb, , re] = bbox(RQ);
  const path = []; let dir = 1;
  for (let v = rb + sp * 0.5; v < re; v += sp) {
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < RQ.length; i++) { const p = RQ[i], q = RQ[(i + 1) % RQ.length]; if ((p[1] - v) * (q[1] - v) <= 0 && p[1] !== q[1]) { const u = (v - p[1]) / (q[1] - p[1]), x = p[0] + (q[0] - p[0]) * u; lo = Math.min(lo, x); hi = Math.max(hi, x); } }
    if (lo > hi) continue;
    const ends = dir > 0 ? [lo - 2 + rnd(-3, 2), hi + 2 + rnd(-2, 3)] : [hi + 2 + rnd(-2, 3), lo - 2 + rnd(-3, 2)];
    for (const u of ends) path.push([u * ca - v * sa, u * sa + v * ca]);
    dir = -dir;
  }
  const L = plen(path), stop = o.stop ?? 1, alpha = o.a ?? 0.92;
  const x0 = Math.max(0, Math.floor(PX(a) - 4)), y0 = Math.max(0, Math.floor(PY(b) - 4)), x1 = Math.min(BW, Math.ceil(PX(c) + 4)), y1 = Math.min(BH, Math.ceil(PY(e) + 4)), w = x1 - x0, h = y1 - y0;
  const toT = P => P.map(([x, y]) => [PX(x) - x0, PY(y) - y0]);
  const QT = toT(Q), HT = holes.map(toT), CT = cuts.map(toT), PT = toT(path);
  const covered = (cx, pr) => { // only what the colouring stroke has covered so far
    cx.globalCompositeOperation = 'destination-in'; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.lineWidth = sp * 1.9 * S; cx.strokeStyle = '#000';
    cx.beginPath(); let left = pr * L; cx.moveTo(PT[0][0], PT[0][1]);
    for (let i = 1; i < PT.length && left > 0; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); const u = Math.min(1, left / l); cx.lineTo(lerp(PT[i - 1][0], PT[i][0], u), lerp(PT[i - 1][1], PT[i][1], u)); left -= l; }
    cx.stroke();
  };
  return addEl({ t0, d, ghost: o.ghost,
    nib: p => path.length ? along(path, clamp(p) * stop * L) : [(a + c) / 2, (b + e) / 2],
    apply(prog) {
      const pr = clamp(prog) * stop; if (pr <= 0) return;
      tmpSize(TMP, w, h); tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, w, h);
      tx.save(); tx.fillStyle = col; tx.beginPath(); polyPath(tx, QT); tx.fill();
      tx.globalCompositeOperation = 'destination-out'; tx.fillStyle = '#000';
      for (const P of HT.concat(CT)) { tx.beginPath(); polyPath(tx, P); tx.fill(); }
      if (pr < 1 && PT.length) covered(tx, pr);
      tx.restore();
      if (o.replace) { // erase a little wider than the block, so no old fringe peeks out
        tmpSize(TMP2, w, h); tx2.setTransform(1, 0, 0, 1, 0, 0); tx2.clearRect(0, 0, w, h); tx2.save();
        tx2.fillStyle = '#000'; tx2.strokeStyle = '#000'; tx2.lineWidth = 7 * S; tx2.lineJoin = 'round'; tx2.beginPath(); polyPath(tx2, QT); tx2.fill(); tx2.stroke();
        tx2.globalCompositeOperation = 'destination-out'; for (const P of CT) { tx2.beginPath(); polyPath(tx2, P); tx2.fill(); }
        if (pr < 1 && PT.length) covered(tx2, pr);
        tx2.restore();
        const f0 = TG.fx; f0.save(); f0.globalCompositeOperation = 'destination-out'; f0.drawImage(TMP2, 0, 0, w, h, x0, y0, w, h); f0.restore();
      }
      const f = TG.fx; f.save(); f.globalCompositeOperation = 'multiply'; f.globalAlpha = alpha; f.drawImage(TMP, 0, 0, w, h, x0, y0, w, h); f.restore();
    } });
}

/**
 * Pencil lettering: text in a canvas font, written glyph by glyph (each revealed left to right as the stylus crosses it)
 * and put through the same grain threshold as the pencil, so it looks pencilled. (x, y) is the left baseline.
 * o: font family (default "Noto Sans CJK KR"), weight, layer, k ink density, rot. Registered by `texts()` once written.
 */
export function WRITE(s, x, y, size, o, t0, d) {
  const fam = o.font || '"Noto Sans CJK KR"', wt = o.weight || 500, lay = o.layer || 'graph', k = o.k ?? 0.8, rot = o.rot || 0;
  const font = `${wt} ${size * S}px ${fam}`;
  tx.font = font; const m = tx.measureText(s), tot = m.width / S;
  const chars = []; let acc = 0;
  for (const ch of [...s]) { const wch = tx.measureText(ch).width / S; chars.push({ ch, x: acc, w: wch }); acc += wch; }
  const pad = size * 0.5, bx = x - pad, by = y - size * 1.25, bw = tot + pad * 2, bh = size * 1.8 + Math.abs(rot) * tot;
  const x0 = Math.max(0, Math.floor(PX(bx))), y0 = Math.max(0, Math.floor(PY(by - Math.abs(rot) * tot))), x1 = Math.min(BW, Math.ceil(PX(bx + bw))), y1 = Math.min(BH, Math.ceil(PY(by + bh))), w = x1 - x0, h = y1 - y0;
  const asc = m.actualBoundingBoxAscent / S, desc = m.actualBoundingBoxDescent / S;
  const e = { t0, d, text: s, box: [x, y - asc, x + tot, y + desc], rot, ox: x, oy: y,
    nib: p => { const u = clamp(p) * tot, q = [x + u, y - size * (0.35 + 0.3 * Math.sin(u / size * 19))]; return rotP([q], x, y, rot)[0]; },
    apply(prog) {
      const target = clamp(prog) * tot; if (target <= 0) return;
      tmpSize(TMP, w, h); tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, w, h);
      tx.save(); tx.translate(PX(x) - x0, PY(y) - y0); tx.rotate(rot);
      tx.font = font; tx.fillStyle = '#000'; tx.textBaseline = 'alphabetic';
      tx.beginPath(); tx.rect(-pad * S, -size * 1.4 * S, (target + pad) * S, size * 2 * S); tx.clip();
      tx.fillText(s, 0, 0); tx.restore();
      const id = tx.getImageData(0, 0, w, h).data, buf = TG.L[lay];
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const a = id[(yy * w + xx) * 4 + 3]; if (a) { const v = a / 255 * k, q = (yy + y0) * BW + xx + x0; buf[q] = buf[q] + v - buf[q] * v; } }
    } };
  e.write = true; addEl(e); return e;
}

// ---------- small parts ----------
/** A sketched circle: starts anywhere, overlaps a little. */
export function circleStroke(cx, cy, r, o, t0, d) {
  const a0 = o.a0 ?? rnd(0, TAU), turn = o.turn ?? 1.07, ry = o.ry ?? r;
  return PEN(ell(cx, cy, r, ry, o.rot || 0, a0, a0 + TAU * turn, Math.max(16, r * 0.7 | 0)), { w: o.w ?? 2.2, layer: o.layer, ta: 0.1, tb: 0.12, wob: o.wob ?? 0.5, p: o.p }, t0, d);
}
/** A coral explaining arrow along P with a two-stroke head. */
export function arrow(P, o, t0, d) {
  const lay = o.layer || 'coral', w = o.w ?? 4.6;
  const Sp = spline(P, 2); let t = PEN(P, { w, layer: lay, ta: 0.08, tb: 0.06, wob: 0.7 }, t0, d * 0.78);
  const e = Sp[Sp.length - 1], f = Sp[Math.max(0, Sp.length - 9)], a = Math.atan2(e[1] - f[1], e[0] - f[0]), L = o.head ?? 22;
  const sides = [1, -1].map(sg => { const b = a + Math.PI + sg * 0.5; return [[e[0] + Math.cos(b) * L, e[1] + Math.sin(b) * L], [e[0] + Math.cos(b) * L * 0.5 + rnd(-1, 1), e[1] + Math.sin(b) * L * 0.5], [e[0], e[1]]]; });
  t = PEN(sides[0], { w: w * 0.9, layer: lay, ta: 0.4, tb: 0.05, wob: 0.3 }, t, d * 0.11);
  return PEN(sides[1], { w: w * 0.9, layer: lay, ta: 0.4, tb: 0.05, wob: 0.3 }, t, d * 0.11);
}

// ---------- camera: the canvas under two fingers ----------
// keys [{ t, x, y, z, r (degrees), k }]: k 'd' drift, 'g' gesture (quick start, settles), 'i' accelerating push,
// 'c' cut (only hidden by something filling the frame), 'f' follow fn(t), 'p' punch-in.
let CAM = [];
export function camera(keys) { CAM = keys; }
const gease = u => 0.45 * eio(u) + 0.55 * eo(u);
const sstep = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export function cam(t) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1] ?? CAM[i], span = b.t - a.t, u0 = span > 1e-6 ? clamp((t - a.t) / span) : 1;
  const u = b.k === 'g' ? gease(u0) : b.k === 'i' ? Math.pow(u0, 2.4) : b.k === 'p' ? eo(u0) : eio(u0);
  let x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u);
  if (b.k === 'f') { const p = b.fn(t), w = sstep(u0 / 0.25) * (1 - sstep((u0 - 0.8) / 0.2)); x = lerp(x, p[0], w); y = lerp(y, p[1], w); }
  return { x, y, z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), r: lerp(a.r, b.r, u) * Math.PI / 180 };
}
export function toScreen(c, x, y) { const dx = (x - c.x) * c.z, dy = (y - c.y) * c.z, cs = Math.cos(c.r), sn = Math.sin(c.r); return [W / 2 + dx * cs - dy * sn, H / 2 + dx * sn + dy * cs]; }
export function toWorld(c, X, Y) { const dx = X - W / 2, dy = Y - H / 2, cs = Math.cos(-c.r), sn = Math.sin(-c.r); return [c.x + (dx * cs - dy * sn) / c.z, c.y + (dx * sn + dy * cs) / c.z]; }

// ---------- stylus: on the mark being made; lifts between marks; leaves the frame in long pauses ----------
const OFF = () => [W + 160, H + 260];
function stylusAt(t) {
  const c = cam(t), NIBS = EL.filter(e => e.nib); let act = null;
  for (const e of NIBS) if (t >= e.t0 && t < e.t0 + e.d) act = e;
  if (act) { const p = act.nib((t - act.t0) / act.d); return { P: toScreen(c, p[0], p[1]), lift: 0 }; }
  let prev = null, next = null;
  for (const e of NIBS) { if (e.t0 + e.d <= t && (!prev || e.t0 + e.d >= prev.t0 + prev.d)) prev = e; if (e.t0 > t && (!next || e.t0 < next.t0)) next = e; }
  const ta = prev ? prev.t0 + prev.d : -9, tb = next ? next.t0 : 1e9, gap = tb - ta;
  const pa = prev ? toScreen(c, ...prev.nib(1)) : OFF(), pb = next ? toScreen(c, ...next.nib(0)) : OFF();
  if (gap > 1.1 || !prev || !next) {
    if (prev && t - ta < 0.45) { const u = eio((t - ta) / 0.45); return { P: [lerp(pa[0], OFF()[0], u), lerp(pa[1], OFF()[1], u)], lift: Math.min(1, u * 2) }; }
    if (next && tb - t < 0.45) { const u = eio(1 - (tb - t) / 0.45); return { P: [lerp(OFF()[0], pb[0], u), lerp(OFF()[1], pb[1], u)], lift: Math.min(1, (1 - u) * 2) }; }
    return null;
  }
  const u = (t - ta) / gap;
  return { P: [lerp(pa[0], pb[0], eio(u)), lerp(pa[1], pb[1], eio(u))], lift: Math.sin(Math.PI * u) * clamp(gap / 0.3, 0.25, 1) };
}
function drawStylus(g, t) {
  const n = stylusAt(t); if (!n) return;
  const [X, Y] = n.P, n2 = stylusAt(t + 1 / 48), lean = n2 ? clamp((n2.P[0] - X) * 0.004, -0.06, 0.06) : 0;
  const ang = 0.98 + lean, d = [Math.cos(ang), Math.sin(ang)], nn = [-d[1], d[0]], h0 = 4 + n.lift * 26;
  const P = (s, o) => [X + d[0] * s + nn[0] * o, Y + d[1] * s + nn[1] * o];
  const body = (k = 0) => { const L = 600, rw = 12.5, sh = s => [k * (h0 + s * 0.05) * 0.9, k * (h0 + s * 0.05) * 0.35];
    return [[0, 0], [12, -2.6], [46, -rw], [L, -rw], [L + 8, -rw * 0.6], [L + 8, rw * 0.6], [L, rw], [46, rw], [12, 2.6]].map(([s, o]) => { const q = P(s, o), e = sh(s); return [q[0] + e[0], q[1] + e[1]]; }); };
  g.save();
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(120,98,76,0.16)'; g.beginPath(); polyPath(g, body(1)); g.fill();
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#fbf8f2'; g.beginPath(); polyPath(g, body(0)); g.fill();
  g.fillStyle = '#ebe5da'; g.beginPath(); polyPath(g, [P(46, 4), P(600, 4), P(600, 12.5), P(46, 12.5)]); g.fill();
  g.fillStyle = '#ddd6cb'; g.beginPath(); polyPath(g, [P(12, -2.6), P(46, -12.5), P(46, 12.5), P(12, 2.6)]); g.fill();
  g.fillStyle = '#4a3f37'; g.beginPath(); polyPath(g, [P(0, 0), P(12, -2.6), P(12, 2.6)]); g.fill();
  g.strokeStyle = '#c9bdab'; g.lineWidth = 1.3; g.lineJoin = 'round'; g.beginPath(); polyPath(g, body(0)); g.stroke();
  g.beginPath(); g.moveTo(...P(46, -12.5)); g.lineTo(...P(46, 12.5)); g.stroke();
  g.restore();
}

// ---------- composite: paper x colour x pencil layers with the grain threshold ----------
function composite(c) {
  const cs = [[0, 0], [W, 0], [0, H], [W, H]].map(([X, Y]) => toWorld(c, X, Y));
  const [a, b, cc, d] = bbox(cs);
  const x0 = Math.max(0, Math.floor(PX(a)) - 2), y0 = Math.max(0, Math.floor(PY(b)) - 2), x1 = Math.min(BW, Math.ceil(PX(cc)) + 2), y1 = Math.min(BH, Math.ceil(PY(d)) + 2);
  const w = x1 - x0, h = y1 - y0, img = new ImageData(w, h), o = img.data;
  const fd = TG.fx.getImageData(x0, y0, w, h).data, pp = hex(C.paper), Ls = ORDER.map(n => [TG.L[n], LAYERS[n].col, LAYERS[n].alpha]);
  for (let y = 0; y < h; y++) {
    const row = (y + y0) * BW + x0;
    for (let x = 0; x < w; x++) {
      const i = row + x, j = (y * w + x) * 4, g = GRAIN[i], g2 = GRAIN2[i];
      const pk = (0.985 + 0.03 * g2) * (0.99 + 0.02 * g);
      let r = pp[0] * pk, gg = pp[1] * pk, bb = pp[2] * (0.985 + 0.03 * g2) * (0.985 + 0.025 * g);
      const fa = fd[j + 3] / 255;
      if (fa) { const al = fa * (0.86 + 0.14 * (1 - g * 0.8)); r *= 1 - al + al * fd[j] / 255; gg *= 1 - al + al * fd[j + 1] / 255; bb *= 1 - al + al * fd[j + 2] / 255; }
      for (let q = 0; q < 3; q++) { const v = Ls[q][0][i]; if (!v) continue;
        const al = clamp((v * 0.9 - g * 0.85 + 0.32) * 2.1) * Ls[q][2]; if (al <= 0) continue; const col = Ls[q][1];
        r *= 1 - al + al * col[0]; gg *= 1 - al + al * col[1]; bb *= 1 - al + al * col[2]; }
      o[j] = r * 255; o[j + 1] = gg * 255; o[j + 2] = bb * 255; o[j + 3] = 255;
    }
  }
  wx.putImageData(img, x0, y0);
  return [x0, y0, w, h];
}

// ---------- cache of finished marks (for speed only: any t renders the same in any order) ----------
function clearTarget(T) { for (const n of ORDER) T.L[n].fill(0); T.fx.clearRect(0, 0, BW, BH); }
function renderMarks(t) {
  EL.sort((p, q) => (p.t0 + p.d) - (q.t0 + q.d) || 0);
  let k = 0; while (k < EL.length && t >= EL[k].t0 + EL[k].d) k++;
  if (cacheK > k) { clearTarget(CACHE); cacheK = 0; }
  if (cacheK < k) { TG = CACHE; for (let i = cacheK; i < k; i++) EL[i].apply(1); cacheK = k; }
  let partial = false; for (let i = k; i < EL.length; i++) if (t >= EL[i].t0) { partial = true; break; }
  if (!partial) { TG = CACHE; return; }
  for (const n of ORDER) WORK.L[n].set(CACHE.L[n]);
  WORK.fx.clearRect(0, 0, BW, BH); WORK.fx.drawImage(CACHE.fc, 0, 0);
  TG = WORK;
  for (let i = k; i < EL.length; i++) { const e = EL[i]; if (t >= e.t0) e.apply(clamp((t - e.t0) / e.d)); }
}

// screen-space actors (a colour flood, chips in flight): { t0, t1, draw(g, t, cam) }
const DYN = [];
export function dyn(t0, t1, draw) { DYN.push({ t0, t1, draw }); }

/** One frame at time t: the page through the camera, screen actors, the corner falloff, then the stylus (stylus false hides it). */
export function frame(g, t, { stylus = true } = {}) {
  const c = cam(t);
  renderMarks(t);
  const [x0, y0, w, h] = composite(c);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  g.setTransform(1, 0, 0, 1, W / 2, H / 2); g.rotate(c.r); g.scale(c.z / S, c.z / S); g.translate(-(c.x - X0) * S, -(c.y - Y0) * S);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(WC, x0, y0, w, h, x0, y0, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const d of DYN) if (t >= d.t0 && t < d.t1) d.draw(g, t, c);
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.15);
  gr.addColorStop(0, 'rgba(120,100,80,0)'); gr.addColorStop(1, 'rgba(120,100,80,0.10)');
  g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  if (stylus) drawStylus(g, t);
  g.restore();
  return c;
}

/** Report every finished piece of lettering to the flow check, where the camera puts it. */
export function texts(read, t, id = 'w') {
  const c = cam(t);
  EL.forEach((e) => { if (!e.write || t < e.t0 + e.d) return; const [a, b, cc, d] = e.box;
    const cs = rotP([[a, b], [cc, b], [a, d], [cc, d]], e.ox, e.oy, e.rot).map(([x, y]) => toScreen(c, x, y)), bb = bbox(cs);
    read(`${id}-${e.text}`, e.text, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]); });
}
