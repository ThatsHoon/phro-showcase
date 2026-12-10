// Scale Zoom Explainer: solid flat shapes on a night-blue ground, one shade step each, hard two-ring glows, a guide
// whose eye is a zoom lens, a dotted sight line, a next-stop ring and a corner ribbon.
// Adapted from Lemo-Opuscar styles/flat-space-explainer/demo (MIT): flat.js, orbi.js, heroes.js (tear, capsule),
// film.js (easing, camera layers, wipeText) and scenes.js (ringAt, dotsAB, the ribbon). Changed here: the demo builds
// an SVG tree every frame from global scripts; these helpers were cut out of those files into one module and draw the
// same shapes on the flow's 2D canvas. The film's scenes, levels, voice, subtitles and sound are gone, the ribbon is a
// plain track of stops instead of the film's metre scale, the fonts are installed ones, and text reports to the check.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo } from '/core/lib.js';
export { clamp, lerp, seg, eio, eo };

export const C = {
  night: '#1D2052', n2: '#252A63', n3: '#30367C', mist: '#9298D4',
  blue: '#4D7CFE', blueD: '#3A5FD9',
  mint: '#3FD8AE', mintD: '#22B38C',
  coral: '#FF6B5E', coralD: '#E14B45',
  sun: '#FFC84A', sunD: '#F2A12F',
  cream: '#FFF4E2', creamD: '#F0DCC0',
};
export const FONT = '"URW Gothic", "Noto Sans KR", sans-serif';
export const S0 = [W / 2, H / 2];

// ---------- easing: all pure functions of t ----------
export const backE = (k, s = 1.4) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };
/** Spring step: 0 before t0, settles to 1 with one soft overshoot. */
export const spr = (t, t0, w = 16, d = 8) => { const x = t - t0; return x <= 0 ? 0 : 1 - Math.exp(-d * x) * (Math.cos(w * x) + (d / w) * Math.sin(w * x)); };
/** A decaying wobble after t0: follow-through for panels, the antenna, a lit stop. */
export const wob = (t, t0, w = 12, d = 5) => { const x = t - t0; return x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(w * x); };
/** Piecewise track [[t, v], ...], eased in and out between keys. */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return lerp(v0, v1, eio((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
export const blink = (t, t0) => eio(seg(t, t0, t0 + 0.07)) * (1 - eio(seg(t, t0 + 0.11, t0 + 0.22)));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- camera: screen = (p - C) * z + S0. A layer takes a fraction f of the zoom (stars 0.18, far 0.42, subject 0.75, guide 1) ----------
export const LAYER = { stars: 0.18, far: 0.42, subject: 0.75, guide: 1 };
/** Zoom between two values in log space. */
export const zoomLog = (z0, z1, k) => Math.exp(lerp(Math.log(z0), Math.log(z1), k));
export function layerOf(cam, f = 1) {
  const z = Math.pow(cam.z, f), c = [S0[0] + (cam.C[0] - S0[0]) * f, S0[1] + (cam.C[1] - S0[1]) * f];
  return {
    z,
    at: (p) => [(p[0] - c[0]) * z + S0[0], (p[1] - c[1]) * z + S0[1]],
    /** Draw world things of this layer: fn runs under the layer's transform. */
    draw(g, fn) { g.save(); g.translate(S0[0], S0[1]); g.scale(z, z); g.translate(-c[0], -c[1]); fn(); g.restore(); },
  };
}

// ---------- flat drawing ----------
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
const rrect = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); g.fill(); };
export { disc, rrect };
export const circlePath = (x, y, r) => { const p = new Path2D(); p.arc(x, y, Math.max(0, r), 0, 7); return p; };
export const rectPath = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export function ground(g, fill = C.night) { g.fillStyle = fill; g.fillRect(0, 0, W, H); }
/** Closed Catmull-Rom through points: a smooth blob as a Path2D. */
export function blobPath(pts) {
  const n = pts.length, p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  p.closePath(); return p;
}
export function polar(cx, cy, n, rf) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = rf(a); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
/** The one shade step: the shape in its shade colour, then the base colour on a copy shifted toward the light (upper left). */
export function shaded(g, path, base, shade, dx, dy) {
  g.fillStyle = shade; g.fill(path);
  g.save(); g.clip(path); g.translate(-dx, -dy); g.fillStyle = base; g.fill(path); g.restore();
}
/** Things on a sphere: draw(true) paints the shade palette over the whole shape, draw(false) the base palette on the lit side. */
export function twoTone(g, path, dx, dy, draw) {
  g.save(); g.clip(path); draw(true);
  g.translate(-dx, -dy); g.clip(path); g.translate(dx, dy); draw(false);
  g.restore();
}
/** Flat glow: two hard rings one and two steps lighter than the night ground. */
export function halo(g, x, y, r1, r2) { disc(g, x, y, r2, C.n2); disc(g, x, y, r1, C.n3); }
export function sparkle(g, x, y, r, fill) {
  const k = r * 0.2; g.fillStyle = fill; g.beginPath(); g.moveTo(x, y - r);
  g.quadraticCurveTo(x + k, y - k, x + r, y); g.quadraticCurveTo(x + k, y + k, x, y + r); g.quadraticCurveTo(x - k, y + k, x - r, y); g.quadraticCurveTo(x - k, y - k, x, y - r); g.fill();
}
/** Star dots in three colours over a field larger than the frame (a pull-back must not show its edge); sparkles breathe with t. */
export function stars(g, seed, n, { t = 0, sparkles = 8, pad = 400, avoid = () => false } = {}) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = -pad + R() * (W + 2 * pad), y = -pad + R() * (H + 2 * pad), k = R(), r = k < 0.7 ? 1.4 + R() * 1.4 : 2.6 + R() * 2;
    if (avoid(x, y)) continue;
    disc(g, x, y, r, k < 0.55 ? C.mist : k < 0.85 ? C.cream : C.sun);
  }
  for (let i = 0; i < sparkles; i++) {
    const x = R() * W, y = R() * H, r = 9 + R() * 9, ph = R() * 7;
    if (!avoid(x, y)) sparkle(g, x, y, r * (1 + 0.16 * Math.sin(t * 1.9 + ph)), i % 3 === 2 ? C.sun : C.cream);
  }
}
/** Draw fn inside a circle: a world inside a ring, an iris or a lens. */
export function circleClip(g, x, y, r, fn) { g.save(); g.beginPath(); g.arc(x, y, Math.max(0.5, r), 0, 7); g.clip(); fn(); g.restore(); }
const capsule = (g, x1, y1, x2, y2, r, stroke) => { g.strokeStyle = stroke; g.lineWidth = r * 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
function tear(g, cx, cy, r, tx, ty, fill) {
  const d = Math.hypot(tx - cx, ty - cy), a = Math.atan2(ty - cy, tx - cx), b = Math.acos(Math.min(0.999, r / d));
  g.fillStyle = fill; g.beginPath(); g.moveTo(tx, ty); g.lineTo(cx + Math.cos(a - b) * r, cy + Math.sin(a - b) * r);
  g.arc(cx, cy, r, a - b, a + b, true); g.closePath(); g.fill();
}

// ---------- text ----------
export function font(g, weight, size, track = 0) { g.font = `${weight} ${size}px ${FONT}`; g.letterSpacing = `${track}px`; g.textBaseline = 'alphabetic'; }
/**
 * A label wiped in left to right (k 0..1). o: { size, weight, fill, align 'left'|'center'|'right', track }.
 * With read and an id the string is reported to the check once it is fully in. x, y are screen pixels.
 */
export function wipeText(g, read, id, str, x, y, o = {}, k = 1) {
  if (k <= 0) return 0;
  const { size = 30, weight = 600, fill = C.cream, align = 'left', track = 0 } = o;
  g.save(); font(g, weight, size, track); g.textAlign = 'left';
  const w = g.measureText(str).width, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.beginPath(); g.rect(x0 - 8, y - size * 1.2, (w + 16) * clamp(k), size * 1.7); g.clip();
  g.fillStyle = fill; g.fillText(str, x0, y); g.restore();
  if (read && id && k >= 1) read(id, str, x0, y - size * 0.82, w, size * 1.02);
  return w;
}
/** A big word rising from below its own baseline through a clip, with a spring (t0 = when it starts). */
export function riseText(g, read, id, str, x, y, o = {}, t = 9, t0 = 0) {
  if (t < t0) return 0;
  const { size = 110, weight = 700, fill = C.cream, track = -2 } = o, k = spr(t, t0, 15, 8);
  g.save(); font(g, weight, size, track); g.textAlign = 'left';
  const w = g.measureText(str).width;
  g.beginPath(); g.rect(x - 10, y - size * 1.1, w + 20, size * 1.32); g.clip();
  g.fillStyle = fill; g.fillText(str, x, y + size * 1.15 * (1 - k)); g.restore();
  if (read && id && t - t0 > 0.35) read(id, str, x, y - size * 0.82, w, size * 1.02);
  return w;
}

// ---------- the guide: a probe whose eye is a zoom lens ----------
// P: rot (deg), look [lx, ly], lid 0..1 (blink), smile 0..1, zoom 0..1 (barrel steps out, iris narrows), wide 0..1 (surprise),
// sq (squash: > 0 wider and shorter), tilt (both panels, deg), tl / tr (extra per side), ant (antenna sway, deg),
// flame 0..1, flick (flame phase, any number).
const orbiScale = (P) => { const q = P.sq || 0; return [1 + q, 1 - q * 0.85]; };
/** The lens centre in the same space as x, y: where the sight line starts. */
export function orbiLens(x, y, s, P = {}) {
  const [lx, ly] = P.look || [0, 0], [kx, ky] = orbiScale(P), a = (P.rot || 0) * Math.PI / 180;
  const px = s * lx * 0.06 * kx, py = s * (0.02 + ly * 0.045) * ky;
  return [x + Math.cos(a) * px - Math.sin(a) * py, y + Math.sin(a) * px + Math.cos(a) * py];
}
export function orbi(g, x, y, s, P = {}) {
  const u = (v) => v * s, [lx, ly] = P.look || [0, 0], [kx, ky] = orbiScale(P), rad = Math.PI / 180;
  g.save(); g.translate(x, y); g.rotate((P.rot || 0) * rad); g.scale(kx, ky);
  const fx = u(lx * 0.06), fy = u(ly * 0.045);
  const fl = P.flame == null ? 1 : P.flame;
  if (fl > 0.02) {
    const fk = 1 + 0.07 * Math.sin(P.flick || 0) + 0.04 * Math.sin((P.flick || 0) * 2.3 + 1);
    tear(g, 0, u(0.33), u(0.075), 0, u(0.33 + 0.29 * fl * fk), C.coral);
    tear(g, 0, u(0.33), u(0.042), 0, u(0.33 + 0.17 * fl * fk), C.sun);
  }
  rrect(g, u(-0.09), u(0.22), u(0.18), u(0.13), u(0.045), C.creamD);
  const panel = (sx, x0, w, tilt) => {
    g.save(); g.translate(u(sx * 0.3), 0); g.rotate(sx * tilt * rad); g.translate(-u(sx * 0.3), 0);
    capsule(g, u(sx * 0.28), 0, u(sx * (x0 + 0.02)), 0, u(0.04), C.mist);
    const xa = sx > 0 ? x0 : -x0 - w;
    rrect(g, u(xa), u(-0.12), u(w), u(0.23), u(0.035), C.blue);
    rrect(g, u(xa), u(0.0), u(w), u(0.11), u(0.035), C.blueD);
    g.fillStyle = C.blueD; g.fillRect(u(xa), u(-0.005), u(w), u(0.04));
    for (const q of [1 / 3, 2 / 3]) g.fillRect(u(xa + w * q - 0.008), u(-0.12), u(0.016), u(0.23));
    g.restore();
  };
  const tilt = P.tilt || 0;
  panel(-1, 0.4, 0.27, tilt + (P.tl || 0)); panel(1, 0.4, 0.27, tilt + (P.tr || 0));
  g.save(); g.translate(u(0.05), u(-0.29)); g.rotate((P.ant || 0) * rad); g.translate(-u(0.05), -u(-0.29));
  g.strokeStyle = C.mist; g.lineWidth = u(0.032); g.lineCap = 'round'; g.beginPath(); g.moveTo(u(0.05), u(-0.29)); g.quadraticCurveTo(u(0.06), u(-0.47), u(0.2), u(-0.5)); g.stroke();
  disc(g, u(0.2), u(-0.5), u(0.055), C.coral);
  g.restore();
  shaded(g, circlePath(0, 0, u(0.32)), C.sun, C.sunD, u(0.05), u(0.045));
  const z = Math.max(0, P.zoom || 0), cx = fx, cy = u(0.02) + fy;
  const R0 = u(0.2), R1 = u(0.158), Rb = R0 * (1 + 0.16 * z), Rc = R0 * (1 + 0.07 * z);
  if (z > 0.005) disc(g, cx, cy, Rb, C.creamD);
  disc(g, cx, cy, Rc, C.cream);
  if (z > 0.005) {
    const rr = (Rc + R1) / 2, k = Math.min(1, z * 2.5), a0 = z * 1.3;
    for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; disc(g, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, u(0.012) * k, C.creamD); }
  }
  disc(g, cx, cy, R1, C.night);
  // the smile: the iris itself bends up into an arch; the cut is the colour of the glass, nothing covers the eye
  const sm = clamp(P.smile || 0);
  const ir = u(0.098) * (1 + 0.2 * (P.wide || 0)) * (1 - 0.3 * z) * (1 + 0.22 * sm), ix = cx + fx * 0.5, iy = cy + fy * 0.5 - ir * 0.2 * sm;
  circleClip(g, cx, cy, R1, () => {
    disc(g, ix, iy, ir, C.blue);
    disc(g, ix, iy, ir * (0.46 - 0.1 * z), C.night);
    if (sm > 0.005) disc(g, ix, iy + ir * lerp(2.3, 0.5, sm), ir * lerp(1.0, 0.92, sm), C.night);
    if (sm < 0.995) disc(g, ix - ir * 0.42, iy - ir * 0.46, ir * 0.32 * (1 - sm), C.cream);
    const lid = P.lid || 0;
    if (lid > 0.005) { const RL = R1 * 1.7; disc(g, cx, cy - R1 - RL + 2 * R1 * lid, RL, C.sunD); }
  });
  for (const sx of [-1, 1]) { g.fillStyle = C.coral; g.beginPath(); g.ellipse(cx + sx * u(0.235), cy + u(0.12) - u(0.025) * sm, u(0.045), u(0.028), 0, 0, 7); g.fill(); }
  if (sm > 0.005) {
    const w = u(0.11) * sm, yb = cy + Rc + u(0.035);
    g.strokeStyle = C.sunD; g.lineWidth = u(0.022); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - w, yb - u(0.012)); g.quadraticCurveTo(cx, yb + u(0.03) * sm, cx + w, yb - u(0.012)); g.stroke();
  }
  g.restore();
}

// ---------- pointers: everything in sun yellow means "look here" ----------
/**
 * The next-stop ring at screen point (x, y), radius r, locking with a spring at t0: a solid ring, a dashed outer ring that
 * turns, a leader and a two-line label (small-caps tag over one line) at (lx, ly). The label line is reported with id.
 */
export function ringAt(g, read, id, t, t0, x, y, r, tag, label, lx, ly, align = 'left') {
  if (t < t0) return;
  // falls in from 3.6 r; the overshoot is kept small so a ring round a body never dips inside it
  const over = 1 - spr(t, t0, 15, 8.5), rr = r + r * (over > 0 ? 2.6 : 0.5) * over;
  g.save(); g.strokeStyle = C.sun; g.lineCap = 'round';
  g.lineWidth = 4; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke();
  const ko = eo(seg(t, t0 + 0.08, t0 + 0.32));
  if (ko > 0) { g.lineWidth = 2.5; g.setLineDash([3, 9]); g.lineDashOffset = (t - t0) * 9; g.beginPath(); g.arc(x, y, rr + 13 * ko, 0, 7); g.stroke(); g.setLineDash([]); }
  const a = Math.atan2(ly - y, lx - x), x1 = x + Math.cos(a) * (r + 22), y1 = y + Math.sin(a) * (r + 22);
  const ex = lx + (align === 'right' ? -30 : align === 'left' ? 30 : 0), ey = ly > y ? ly - 50 : ly + 34;
  const kl = eio(seg(t, t0 + 0.2, t0 + 0.4));
  if (kl > 0) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, ex, kl), lerp(y1, ey, kl)); g.stroke(); }
  g.restore();
  wipeText(g, null, null, tag, lx, ly - 22, { size: 17, weight: 600, fill: C.sun, track: 3, align }, eo(seg(t, t0 + 0.3, t0 + 0.5)));
  wipeText(g, read, id, label, lx, ly + 18, { size: 36, weight: 700, fill: C.cream, align }, eo(seg(t, t0 + 0.35, t0 + 0.6)));
}
/**
 * The sight line: dots from A to B (screen points), stopping `gap` short of B. Between t0 and t1 the front runs out and
 * each dot pops (0, 1.3, 1); after t1 the dots stream slowly toward B, growing in at the start and shrinking out at the end.
 */
export function dotsAB(g, t, t0, t1, A, B, gap, o = {}) {
  if (t < t0) return;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), d0 = o.d0 ?? 40, d1 = len - gap, sp = o.sp || 17, rr = o.r || 3.4;
  if (d1 <= d0) return;
  const front = lerp(d0, d1, eio(seg(t, t0, t1)) * 0.85 + seg(t, t0, t1) * 0.15);
  const m = t > t1 ? 14 * (t - t1) - 14 * 0.35 * (1 - Math.exp(-(t - t1) / 0.35)) : 0, off = m % sp;
  for (let d = d0 + off - sp; d <= Math.min(front, d1) + 0.01; d += sp) {
    if (d < d0) continue;
    const k = Math.min(backE(clamp((front - d) / 55), 2.2), clamp((d - d0) / sp + (off === 0 ? 1 : 0)), clamp((d1 - d) / sp + 0.02));
    if (k > 0.02) disc(g, A[0] + (B[0] - A[0]) * d / len, A[1] + (B[1] - A[1]) * d / len, rr * k, o.fill || C.sun);
  }
}
/**
 * The corner ribbon: a track of stops with a readout above it, in screen pixels, never moving once placed.
 * o: { x, y, L, tag, value, unit, stops: [{ u (0..1 along the track), glyph(g, x, y, k, lit) }], cur (index of the stop
 * reached, -1 for none), p (progress 0..1), t, t0 (when it arrives), tLock (when each stop was reached, for the ring pop) }.
 */
export function ribbon(g, o) {
  const { x, y, L, tag = '', value = '', unit = '', stops = [], cur = -1, p = 0, t = 9, t0 = 0, tLock = [] } = o;
  if (t < t0) return;
  wipeText(g, null, null, tag, x, y - 128, { size: 16, weight: 600, fill: C.mist, track: 3 }, eo(seg(t, t0, t0 + 0.3)));
  if (value !== '') {
    const sh = 1 - spr(t, t0 + 0.2, 18, 9);
    g.save(); g.beginPath(); g.rect(x - 10, y - 130, 600, 70); g.clip();
    font(g, 600, 52); g.textAlign = 'left'; g.fillStyle = C.cream; g.fillText(value, x, y - 74 + 50 * sh);
    const w = g.measureText(value).width; font(g, 400, 30); g.fillStyle = C.mist; g.fillText(unit, x + w + 12, y - 74 + 50 * sh);
    g.restore();
  }
  const kt = eo(seg(t, t0 + 0.1, t0 + 0.65));
  if (kt > 0) rrect(g, x, y - 5, Math.max(10, L * kt), 10, 5, C.n3);
  if (p > 0 && kt > 0) rrect(g, x, y - 5, Math.max(10, Math.min(L * kt, L * p)), 10, 5, C.sun);
  stops.forEach((s, i) => {
    const sx = x + L * s.u, ta = t0 + 0.1 + s.u * 0.55; if (t < ta) return;
    const lit = i <= cur, tl = tLock[i] ?? -9;
    const k = (i === cur ? 1 : 0.78) * backE(seg(t, ta, ta + 0.22), 2) * (lit ? 1 + 0.35 * wob(t, tl, 14, 6) : 1);
    s.glyph ? s.glyph(g, sx, y - 34, k, lit) : disc(g, sx, y - 34, 9 * k, lit ? C.cream : C.n3);
    if (i === cur) { const kr = backE(seg(t, tl, tl + 0.25), 2.2); g.strokeStyle = C.sun; g.lineWidth = 3; g.beginPath(); g.arc(sx, y - 34, 21 * Math.max(0.01, kr), 0, 7); g.stroke(); }
    rrect(g, sx - 1.5, y - 16, 3, 8, 1.5, i === cur ? C.sun : C.n3);
  });
}
/** A field of view in metres as [number, unit], for the ribbon's readout. */
export function fmtM(m) {
  const LY = 9.4607e15;
  const sig = (v) => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
  if (m >= 1e15) { const v = m / LY; return [v >= 10000 ? (Math.round(v / 1000) * 1000).toLocaleString('en-US') : sig(v), 'light-years']; }
  if (m >= 1e9) return [sig(m / 1e9), 'million km'];
  if (m >= 1e4) { const v = m / 1e3; return [v >= 10000 ? (Math.round(v / 1000) * 1000).toLocaleString('en-US') : sig(v), 'km']; }
  if (m >= 1) return [sig(m), 'm'];
  if (m >= 0.01) return [sig(m * 100), 'cm'];
  if (m >= 1e-3) return [sig(m * 1000), 'mm'];
  if (m >= 1e-7) return [sig(m * 1e6), 'µm'];
  return [sig(m * 1e9), 'nm'];
}
