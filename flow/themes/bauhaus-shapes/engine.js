// Adapted from Lemo-Opuscar styles/bauhaus-shapes/demo (MIT).
// The demo keeps its drawing kit inside index.html and its motion helpers inside the film (film.js). This file is
// those helpers cut out into one module for a flow: the two palettes, flat shapes, lines, type, the paper finish
// (index.html); the camera, the slope, the rolling ball with rings, construction lines that draw and retract, and
// the ways type arrives (film.js, made general: any slope, any growth). Left out: the film's scenes, numbers,
// title, subtitles, voice and sound. Fonts are ones installed here.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, ei, mulberry } from '/core/lib.js';
export { clamp, lerp, seg, ss, eo, ei, eio, back } from '/core/lib.js';

export const TAU = Math.PI * 2;
// Six colours by role, never by hue: red = the protagonist, the smallest amount · blue = the ONE large field ·
// yel = pivot, base, middle amount · tint = secondary area · ink = type and lines only · light = type reversed on a field
export const PALS = {
  klein: { paper: '#F8F7F3', red: '#0E9F7A', blue: '#2138C8', yel: '#F4E04D', tint: '#D5DCEE', ink: '#161C3A', light: '#F8F7F3' },
  sorbet: { paper: '#F5E8E1', red: '#E9476B', blue: '#3552E8', yel: '#F6B12F', tint: '#94D3BF', ink: '#1F3340', light: '#F5E8E1' },
};
export const P = { ...PALS.klein };
export const setPalette = (name) => Object.assign(P, PALS[name]);
export const SANS = '"URW Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif', KR = '"Noto Sans KR","Noto Sans CJK KR",sans-serif';

// Everything is drawn on a sheet of its own that is kept in memory for reading back, and finish() prints the sheet
// onto the flow's canvas. Reading pixels back from the flow's canvas itself would move it from the GPU to memory
// after the first frames, and the same t would then draw with slightly different edges.
let g = null, out = null, read = null, SHEET = null;
/** Call first in draw(): takes the flow's context and its read(), lays the paper, returns the context to draw on. */
export function begin(ctx, rd = null) {
  if (!SHEET) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; SHEET = cv.getContext('2d', { willReadFrequently: true }); }
  out = ctx; g = SHEET; read = rd;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; rect(0, 0, W, H, P.paper);
  return g;
}

// ---------------- flat shapes, hard edges ----------------
export function disc(x, y, r, col) { if (r <= 0) return; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
export function poly(pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); }
export function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
/** A swept area: the wedge a turning thing leaves, from angle a0 to a1. */
export function wedge(x, y, r, a0, a1, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); g.closePath(); g.fill(); }
/** Two weights only: 5 px for a path, 2 to 3 px for construction and leaders. Butt caps. */
export function line(pts, col = P.ink, w = 5) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
}
export function arc(x, y, r, a0, a1, col = P.ink, w = 5) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }
/** A compass mark: the centre a circle was drawn from. */
export function cross(x, y, col = P.ink, s = 14, w = 2) { line([[x - s, y], [x + s, y]], col, w); line([[x, y - s], [x, y + s]], col, w); }
/** Radius of a disc (or half side of a square, times 2) whose area is `amount` times that of radius r1. Area is the amount. */
export const areaR = (amount, r1) => r1 * Math.sqrt(amount);

// ---------------- type ----------------
export function measure(str, size, weight = 700, fam = SANS, track = 0) {
  g.save(); g.font = `${weight} ${size}px ${fam}`; g.letterSpacing = `${track}px`; const w = g.measureText(str).width; g.restore(); return w;
}
/** Text. o: size, weight, fam, col, align, base, rot (radians), track. With an id the text is reported to the check (its box follows the camera and rot). */
export function text(str, x, y, o = {}, id = null) {
  const { size = 40, weight = 700, fam = SANS, col = P.ink, align = 'left', base = 'alphabetic', rot = 0, track = 0 } = o;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot);
  g.font = `${weight} ${size}px ${fam}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.letterSpacing = `${track}px`;
  g.fillText(str, 0, 0);
  if (id && read) {
    const w = g.measureText(str).width, x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
    const y0 = base === 'middle' ? -size * 0.4 : -size * 0.78, y1 = base === 'middle' ? size * 0.4 : size * 0.2;
    const m = g.getTransform(), q = [[x0, y0], [x0 + w, y0], [x0, y1], [x0 + w, y1]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    read(id, str, Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  }
  g.restore();
}
/** Letters rise out of a slot on their baseline (k 0..1). The id is reported once the block has landed. */
export function rise(str, x, y, k, o = {}, id = null) {
  if (k <= 0) return;
  const size = o.size ?? 40, w = measure(str, size, o.weight, o.fam, o.track);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  g.save(); g.beginPath(); g.rect(x0 - 10, y - size * 0.86, w + 20, size * 0.9); g.clip();
  text(str, x, y + (1 - k) * size * 0.9, o, k >= 0.98 ? id : null); g.restore();
}
/** A reading line revealed left to right (k 0..1). */
export function reveal(str, x, y, k, o = {}, id = null) {
  if (k <= 0) return;
  const size = o.size ?? 40;
  g.save(); g.beginPath(); g.rect(x - 4, y - size, (measure(str, size, o.weight, o.fam, o.track) + 8) * k, size * 1.35); g.clip();
  text(str, x, y, o, k >= 0.98 ? id : null); g.restore();
}

// ---------------- material: opaque ink on matte card ----------------
// Fine tooth everywhere and a slow, very low ink-density drift inside colour fields. Static: it is the paper.
let TOOTH = null;
function buildTooth() {
  const rnd = mulberry(11), N = new Float32Array(W * H), gw = 48, gh = 28, grid = Array.from({ length: (gw + 1) * (gh + 1) }, () => rnd() * 2 - 1);
  const vn = (x, y) => {
    const fx = x / W * gw, fy = y / H * gh, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, s = (t) => t * t * (3 - 2 * t);
    const a = grid[iy * (gw + 1) + ix], b = grid[iy * (gw + 1) + ix + 1], c = grid[(iy + 1) * (gw + 1) + ix], d = grid[(iy + 1) * (gw + 1) + ix + 1];
    return lerp(lerp(a, b, s(tx)), lerp(c, d, s(tx)), s(ty));
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fibre = Math.sin(x * 0.013 + y * 0.0035 + Math.sin(y * 0.002) * 3) * 0.5 + Math.sin(x * 0.0021 - y * 0.011) * 0.5;
    N[y * W + x] = (rnd() - 0.5) * 1.0 + fibre * 0.14 + vn(x, y) * 0.22;
  }
  return N;
}
/** Call last in draw(): the one full-frame finish pass, printed onto the flow's canvas. Without it nothing shows. */
export function finish() {
  TOOTH ??= buildTooth();
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const n = TOOTH[p], lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, amp = 7.5 - lum * 2.5;   // a touch more tooth in the darker inks
    d[i] = clamp(d[i] + n * amp, 0, 255); d[i + 1] = clamp(d[i + 1] + n * amp, 0, 255); d[i + 2] = clamp(d[i + 2] + n * amp * 0.85, 0, 255);
  }
  out.putImageData(img, 0, 0);
}

// ---------------- camera ----------------
export const CAM0 = { x: W / 2, y: H / 2, s: 1 };
/** Set the camera { x, y, s }: (x, y) is the world point at the frame centre. Reset with camSet(CAM0) for things fixed to the screen. */
export function camSet(c) { g.setTransform(c.s, 0, 0, c.s, W / 2 - c.s * c.x, H / 2 - c.s * c.y); }
export const camLerp = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: a.s * Math.pow(b.s / a.s, k) });
/** Zoom into (or out of) a world point: it travels from its screen spot to the centre while the scale grows. For going through a shape. */
export function camZoomTo(c0, Pw, s1, k) {
  const s = c0.s * Math.pow(s1 / c0.s, k), sx0 = W / 2 + c0.s * (Pw.x - c0.x), sy0 = H / 2 + c0.s * (Pw.y - c0.y), sx = lerp(sx0, W / 2, k), sy = lerp(sy0, H / 2, k);
  return { x: Pw.x - (sx - W / 2) / s, y: Pw.y - (sy - H / 2) / s, s };
}

// ---------------- construction lines ----------------
/** Lines [x0, y0, x1, y1, delay] draw from one end after tIn and retract toward the other after tOut. Nothing fades. */
export function drawLines(L, t, tIn, tOut, w = 2, col = P.ink) {
  L.forEach((l) => {
    const b = eo(seg(t, tIn + l[4], tIn + l[4] + 0.7)), a = ei(seg(t, tOut + l[4] * 0.6, tOut + l[4] * 0.6 + 0.55)); if (b <= a) return;
    const Pt = (k) => [lerp(l[0], l[2], k), lerp(l[1], l[3], k)]; line([Pt(a), Pt(b)], col, w);
  });
}

// ---------------- the slope and what rolls on it ----------------
/** A slope from A to B ([x, y]). on(s, r): the point s along it and r off it (positive = the upper side). TH: its angle. */
export function makeSlope(A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = { x: (B[0] - A[0]) / L, y: (B[1] - A[1]) / L }, n = { x: u.y, y: -u.x };
  const on = (s, r = 0) => ({ x: A[0] + u.x * s + n.x * r, y: A[1] + u.y * s + n.y * r });
  /** Text set along the slope. off < 0 puts it inside the field under the edge. */
  const along = (str, s, off, o = {}, id = null) => { const p = on(s, off); text(str, p.x, p.y, { ...o, rot: Math.atan2(u.y, u.x) }, id); };
  /** Clip to the band under the edge from s0 on, w long: a label drawn inside slides out from under the edge. */
  const fromEdge = (s0, w, draw) => {
    const o = on(s0, 0), th = Math.atan2(u.y, u.x);
    g.save(); g.translate(o.x, o.y); g.rotate(th); g.beginPath(); g.rect(-60, 0, w, 500); g.clip(); g.rotate(-th); g.translate(-o.x, -o.y); draw(); g.restore();
  };
  return { A, B, L, u, n, TH: Math.atan2(u.y, u.x), on, along, fromEdge };
}
const turn = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
/**
 * A ball that rolls up the slope from s0 to s1 without slipping and grows `steps` times by `grow` (radius factor per
 * step; Math.SQRT2 doubles the area). The path of its core is precomputed: phase = ∫ ds / R, a true cycloid.
 * at(s) gives { R, i, T, d }: the outer radius, the path index, the core's point on the rim, the direction to the centre.
 */
export function makeRoll(slope, { s0, s1, r0 = 24, steps = 7, grow = Math.SQRT2, endPhase = 1.05 }) {
  const GA = Math.log(grow) / ((s1 - s0) / steps), Rs = (s) => r0 * Math.exp(GA * (clamp(s, s0, s1) - s0)), down = { x: -slope.n.x, y: -slope.n.y };
  let tot = 0; for (let s = s0; s <= s1; s += 0.5) tot += 0.5 / Rs(s);
  const PS = []; let phi = endPhase - tot;
  for (let s = s0; s <= s1 + 0.01; s += 0.5) { const R = Rs(s); phi += 0.5 / R; const c = slope.on(s, R), v = turn(down, phi); PS.push({ phi, x: c.x + v.x * R, y: c.y + v.y * R }); }
  const at = (s) => {
    const R = Rs(s), i = clamp(Math.round((s - s0) / 0.5), 0, PS.length - 1), c = slope.on(s, R), v = turn(down, PS[i].phi);
    return { R, i, T: { x: c.x + v.x * R, y: c.y + v.y * R }, d: { x: -v.x, y: -v.y } };
  };
  return { Rs, PS, at, s0, s1, r0, grow, steps, tick: (k) => s0 + k * (s1 - s0) / steps };
}
/** The ball at b = roll.at(s): discs by true size, newest ring outermost, all tangent at the core. colours: inner to outer. */
export function ball(roll, b, colours, scale = 1) {
  const Kf = Math.log(b.R / roll.r0) / Math.log(roll.grow), top = Math.min(colours.length - 1, Math.ceil(Kf - 1e-6));
  for (let k = top; k >= 0; k--) { const r = Math.min(roll.r0 * Math.pow(roll.grow, k), b.R) * scale; disc(b.T.x + b.d.x * r, b.T.y + b.d.y * r, r, colours[k]); }
}
/** The line the core has drawn so far (up to path index i). Point becomes line. */
export function pathTo(roll, i, w = 5, col = P.ink, from = 0) { const pts = []; for (let j = from; j <= i; j++) pts.push([roll.PS[j].x, roll.PS[j].y]); if (pts.length > 1) line(pts, col, w); }
/** The roll's own ease: slow start, a long acceleration, a short settle. */
export const rollU = (x) => { x = clamp(x); return 1 - Math.pow(1 - Math.pow(x, 1.4), 2.2); };
/** Where the ball is at time t (sAt) and when it passes each tick (ring[k - 1]), for a roll played from t0 to t1. */
export function rollTimes(roll, t0, t1) {
  const sAt = (t) => roll.s0 + (roll.s1 - roll.s0) * rollU((t - t0) / (t1 - t0)), ring = [];
  for (let k = 1; k <= roll.steps; k++) { const sk = roll.tick(k); let lo = t0, hi = t1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sAt(m) < sk - 1e-6) lo = m; else hi = m; } ring.push(hi); }
  return { sAt, ring };
}
