// Stick-figure Explainer engine for phro-showcase flows.
// Adapted from Lemo-Opuscar styles/stick-explainer/demo (MIT).
// The demo keeps its rig in index.html (mixed with three style frames and the film's opening shot) and its general
// engine in full.js (mixed with the 52 s film). The reusable helpers were cut out of both into this file: the paper,
// the skeleton and the even-hose figure, the springs, the ground line with its pulse, rotatable people, handshakes
// that join two arms into one curve (reach, clasp, lift, release, accent run), the envelope, HUD text and the camera.
// Left out: the film's worlds, voice, subtitles, end card and sound events, and the two alternative figure drawings
// (tapered stroke, one-line body) that the style itself does not use. Jost / Noto Sans SC became installed fonts.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, mulberry } from '/core/lib.js';

const g = document.getElementById('c').getContext('2d');
export const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', sig: '#EB4A2A', soft: '#F4C3B4', globe: '#E9E4DA' };
export const LW = 7;                                   // weight of the ground line at 1080p
export const EN = '"URW Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif', KR = '"Noto Sans KR","Noto Sans CJK KR",sans-serif';
export const FONTS = ['600 40px "URW Gothic"', '400 40px "URW Gothic"', '700 40px "Noto Sans KR"', '700 40px "Noto Sans CJK KR"'];

export const bell = (t, a, b) => { const u = seg(t, a, b); return Math.sin(Math.PI * u) ** 2; };   // 0 -> 1 -> 0
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t)))).join(',') + ')'; }
/** Step response of a damped spring: 0 -> 1, one overshoot. For popping up and for raising hands. */
export function popS(tau, w = 17, z = .45) { if (tau <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + z * w / wd * Math.sin(wd * tau)); }
const L2D = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
  len: (a) => Math.hypot(a[0], a[1]), norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; } };

// ---------------- paper: a very fine matte grain, drawn once ----------------
let paperC = null;
export function paper() {
  if (!paperC) {
    paperC = document.createElement('canvas'); paperC.width = W; paperC.height = H;
    const x = paperC.getContext('2d'); x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    const id = x.getImageData(0, 0, W, H), d = id.data, r = mulberry(11);
    for (let i = 0; i < d.length; i += 4) { const n = (r() + r() - 1) * 3.2; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(id, 0, 0);
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(paperC, 0, 0); g.restore();
}

// ---------------- camera: centre and zoom; screen space is only for HUD text ----------------
export const CAM = { cx: W / 2, cy: H / 2, z: 1 };
export function cam(cx = W / 2, cy = H / 2, z = 1) { CAM.cx = cx; CAM.cy = cy; CAM.z = z; g.setTransform(z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z); }
export const screen = () => g.setTransform(1, 0, 0, 1, 0, 0);
export const toScreen = (x, y) => [W / 2 + (x - CAM.cx) * CAM.z, H / 2 + (y - CAM.cy) * CAM.z];
export const lerpZ = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));        // zoom in log space

// ---------------- skeleton ----------------
// Units: figure height = 1. An angle a has direction (sin a, cos a) with y down: 0 points down, +PI/2 right, +-PI up.
export const GEO = { thigh: .215, shin: .215, hipH: .42, spine: .285, sh: .065, upper: .18, fore: .155, headR: .112, stance: .09 };
export function rest() { return { hx: 0, hy: 0, lean: 0, bend: 0, head: 0, la: -.56, lb: .24, ra: .56, rb: -.24, lfx: 0, lfy: 0, rfx: 0, rfy: 0, hdx: 0, hdy: 0 }; }
const KEYS = Object.keys(rest());
export const UP = { la: -2.25, lb: -.5, ra: 2.25, rb: .5 };                           // both arms raised
const dirv = (a) => [Math.sin(a), Math.cos(a)];
function ik(Hp, F, L1, L2, side) {
  let dx = F[0] - Hp[0], dy = F[1] - Hp[1], d = Math.hypot(dx, dy); const m = (L1 + L2) * .9995;
  if (d > m) { F = [Hp[0] + dx / d * m, Hp[1] + dy / d * m]; dx = F[0] - Hp[0]; dy = F[1] - Hp[1]; d = m; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const px = Hp[0] + a * dx / d, py = Hp[1] + a * dy / d; let nx = -dy / d, ny = dx / d;
  if (nx * side < 0) { nx = -nx; ny = -ny; }
  return [[px + nx * h, py + ny * h], F];
}
/** All joints of one figure in pixels. f = { x, gy (ground y), S (height), prof, face }. The head only rotates about the neck. */
export function joints(f, p) {
  const S = f.S, bx = f.x, gy = f.gy, prof = !!f.prof, face = f.face || 1;
  const Hp = [bx + p.hx * S, gy - (GEO.hipH - p.hy) * S];
  const sd = dirv(Math.PI - p.lean);
  const N = [Hp[0] + sd[0] * GEO.spine * S, Hp[1] + sd[1] * GEO.spine * S];
  const mid = [(Hp[0] + N[0]) / 2, (Hp[1] + N[1]) / 2], perp = [-sd[1], sd[0]];
  const Cc = [mid[0] + perp[0] * p.bend * S, mid[1] + perp[1] * p.bend * S];
  const u = 1 - GEO.sh / GEO.spine;
  const Sh = [(1 - u) * (1 - u) * Hp[0] + 2 * (1 - u) * u * Cc[0] + u * u * N[0], (1 - u) * (1 - u) * Hp[1] + 2 * (1 - u) * u * Cc[1] + u * u * N[1]];
  const lag = clamp(p.hdx / GEO.headR * .9, -.35, .35);
  const hd = dirv(Math.PI - (p.lean + p.head + lag)), hr = GEO.headR * S;
  const Hd = [N[0] + hd[0] * hr, N[1] + hd[1] * hr];
  const arm = (a, b) => { const e = dirv(a), E = [Sh[0] + e[0] * GEO.upper * S, Sh[1] + e[1] * GEO.upper * S]; const w = dirv(a + b); return [E, [E[0] + w[0] * GEO.fore * S, E[1] + w[1] * GEO.fore * S]]; };
  const st = prof ? 0 : GEO.stance;
  const footL = [bx + (-st + p.lfx) * S, gy - p.lfy * S], footR = [bx + (st + p.rfx) * S, gy - p.rfy * S];
  const kL = prof ? face : -1, kR = prof ? face : 1;
  return { Hp, N, Cc, Sh, Hd, aL: arm(p.la, p.lb), aR: arm(p.ra, p.rb), lL: ik(Hp, footL, GEO.thigh * S, GEO.shin * S, kL), lR: ik(Hp, footR, GEO.thigh * S, GEO.shin * S, kR) };
}

// ---------------- the even-hose figure: one weight, each limb one quadratic curve, the joint as control point ----------------
export const FIG = { w: 8, head: 7.5, k: .8 };
function ctrl(A, B, E, k) { const m = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2]; return [B[0] + (B[0] - m[0]) * k, B[1] + (B[1] - m[1]) * k]; }
const qpt = (A, Q, E, t) => { const s = 1 - t; return [s * s * A[0] + 2 * s * t * Q[0] + t * t * E[0], s * s * A[1] + 2 * s * t * Q[1] + t * t * E[1]]; };
/**
 * Draw one figure. f = { x, gy, S, col, fill (head: paper, or the accent), lws (line weight scale; default sqrt(S / 380)
 * clamped 0.6..1.05; give S / 380 when the camera crosses scales), lwk, noL, noR (leave an arm out: a link draws it) }.
 */
export function figure(f, p) {
  const S = f.S, j = joints(f, p), col = f.col || C.ink, fill = f.fill || C.paper;
  const sc = (f.lws ?? clamp(Math.sqrt(S / 380), .6, 1.05)) * (f.lwk ?? 1), Wd = (v, m = 3) => Math.max(m * (f.lwk ?? 1) * (f.lws ?? 1), v * sc);
  g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = Wd(FIG.w, 5); g.beginPath();
  for (const [K, F] of [j.lL, j.lR]) { const Q = ctrl(j.Hp, K, F, FIG.k); g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(Q[0], Q[1], F[0], F[1]); }
  g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(j.Cc[0], j.Cc[1], j.N[0], j.N[1]);
  [j.aL, j.aR].forEach(([El, Hn], ai) => { if ((ai === 0 && f.noL) || (ai === 1 && f.noR)) return; const Q = ctrl(j.Sh, El, Hn, FIG.k); g.moveTo(j.Sh[0], j.Sh[1]); g.quadraticCurveTo(Q[0], Q[1], Hn[0], Hn[1]); });
  g.stroke();
  g.beginPath(); g.arc(j.Hd[0], j.Hd[1], GEO.headR * S, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  g.lineWidth = Wd(FIG.head, 5); g.stroke();
  g.restore();
  return j;
}

// ---------------- springs: every pose parameter chases a target pose ----------------
// Upper arm fast, forearm slower, head loosest: follow-through and overlap. Integrated at a fixed step, so a render repeats exactly.
export const SPR = { hx: [20, .8], hy: [24, .62], lean: [13, .6], bend: [12, .55], head: [9, .42], la: [13, .58], ra: [13, .58], lb: [9.5, .46], rb: [9.5, .46], lfx: [30, .85], lfy: [30, .85], rfx: [30, .85], rfy: [30, .85] };
const HEADSPR = [16, .38];
/** Run n figures from t0 (give a pre-roll) to t1 against target(i, t) -> pose. Call once in setup; sim.at(t) gives the n poses. */
export function simulate(n, target, t0, t1) {
  const dt = 1 / 1200, every = 5, out = [], st = [];
  for (let i = 0; i < n; i++) { const p = target(i, t0), v = {}; for (const k in p) v[k] = 0; st.push({ p: { ...p }, v, hp: null, hv: [0, 0] }); }
  const rigidHead = (p) => { const hy = GEO.hipH - p.hy, s = GEO.spine, r = GEO.headR; return [p.hx + Math.sin(p.lean) * s + Math.sin(p.lean + p.head) * r, hy + Math.cos(p.lean) * s + Math.cos(p.lean + p.head) * r]; };
  let step = 0;
  for (let t = t0; t <= t1 + 1e-9; t += dt, step++) {
    if (step % every === 0) out.push(st.map((s) => ({ ...s.p })));
    for (let i = 0; i < n; i++) {
      const s = st[i], tg = target(i, t);
      for (const k in SPR) { const [w, z] = SPR[k]; const a = w * w * (tg[k] - s.p[k]) - 2 * z * w * s.v[k]; s.v[k] += a * dt; s.p[k] += s.v[k] * dt; }
      const R = rigidHead(s.p);
      if (!s.hp) s.hp = [...R];
      const [w, z] = HEADSPR;
      for (let q = 0; q < 2; q++) { const a = w * w * (R[q] - s.hp[q]) - 2 * z * w * s.hv[q]; s.hv[q] += a * dt; s.hp[q] += s.hv[q] * dt; }
      s.p.hdx = clamp(s.hp[0] - R[0], -.03, .03); s.p.hdy = clamp(s.hp[1] - R[1], -.03, .03);
    }
  }
  return { t0, rate: 240, frames: out, at(t) { const f = (t - this.t0) * this.rate, i = clamp(Math.floor(f), 0, this.frames.length - 2), u = clamp(f - i);
    const A = this.frames[i], B = this.frames[i + 1]; return A.map((p, k) => { const q = {}; for (const key of KEYS) q[key] = lerp(p[key], B[k][key], u); return q; }); } };
}
/** Breathing and sway with a phase per person: a crowd never moves in unison. */
export function idle(seed, t) {
  const p = rest(), ph = seed * 1.93 + .4;
  p.hx += .004 * Math.sin(t * 1.25 + ph); p.lean += .012 * Math.sin(t * 1.05 + ph * 1.3);
  p.hy += .004 * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * Math.sin(t * 1.5 + ph); p.ra += .03 * Math.sin(t * 1.5 + ph + .7);
  p.head += .05 * Math.sin(t * .7 + ph * 2.1);
  return p;
}
/**
 * Target poses of the ripple, for simulate(): figure s dips, hops with its arms up at T0 and keeps one hand on its head;
 * the wave reaches each neighbour STEP later (dip, arms up, nudge); at the end the whole row turns to s.
 */
export function rowTarget(N, s, T0, STEP) {
  return (i, t) => {
    const p = rest(), ph = i * 1.93 + .4;
    p.hx += .005 * Math.sin(t * 1.25 + ph); p.lean += .012 * Math.sin(t * 1.05 + ph * 1.3);
    p.hy += .004 * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * Math.sin(t * 1.5 + ph); p.ra += .03 * Math.sin(t * 1.5 + ph + .7);
    const d = Math.abs(i - s), dir = Math.sign(s - i);
    if (i === s) {
      const c = ss(seg(t, T0 - .4, T0 - .12)) * (1 - ss(seg(t, T0 - .1, T0 - .02)));
      p.hy += .042 * c; p.la -= .12 * c; p.ra += .12 * c; p.lb += .12 * c; p.rb -= .12 * c; p.head += .06 * c;
      if (t >= T0 - .08 && t < T0 + .8) Object.assign(p, UP);
      const hop = Math.sin(Math.PI * seg(t, T0 - .08, T0 + .2));
      if (t > T0 - .08 && t < T0 + .2) { p.lfy = p.rfy = .055 * hop; p.hy -= .055 * hop; }
      if (t >= T0 + .8) { p.ra = 2.62; p.rb = .18; p.lean = -.025; p.head = -.05; }
    } else {
      const Ti = T0 + STEP * d, tau = t - Ti, amp = 1 - .045 * (d - 1), c = bell(tau, -.2, .02);
      p.hy += .022 * c; p.la -= .06 * c; p.ra += .06 * c;
      if (tau >= 0 && tau < .36) { p.la = lerp(p.la, UP.la, amp); p.lb = lerp(p.lb, UP.lb, amp); p.ra = lerp(p.ra, UP.ra, amp); p.rb = lerp(p.rb, UP.rb, amp); }
      p.lean += -dir * .05 * bell(tau, 0, .5);
      const tl = T0 + 1.45 + .07 * d, L = ss(seg(t, tl, tl + .45)), k = 1 - .07 * (d - 1);
      p.lean += dir * .12 * L * k; p.head += dir * .22 * L * k; p.hx += dir * .018 * L;
    }
    return p;
  };
}

// ---------------- text ----------------
/** Canvas text in the current transform. o = { size, w (weight), col, font, align, track, a }. Returns its box [x, y, w, h]. */
export function text(s, x, y, { size = 28, w = 500, col = C.ink, font = EN, align = 'left', track = 0, a = 1 } = {}) {
  if (a <= 0) return null;
  g.save(); g.globalAlpha = clamp(a); g.font = `${w} ${size}px ${font}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.letterSpacing = track + 'px'; g.fillText(s, x, y);
  const m = g.measureText(s), x0 = align === 'left' ? x : align === 'right' ? x - m.width : x - m.width / 2;
  g.restore();
  return [x0, y - size * .8, m.width, size * 1.05];
}
/** HUD text: slides up dy px while fading in from tin (0.4 s), fades out at tout. Returns { box, a }. */
export function hud(t, s, x, y, o, tin, tout = 1e9, dy = 16) {
  const e3 = (u) => 1 - Math.pow(1 - clamp(u), 3), a = e3(seg(t, tin, tin + .38)) * (1 - seg(t, tout, tout + .3));
  if (a <= 0) return { box: null, a: 0 };
  return { box: text(s, x, y + dy * (1 - e3(seg(t, tin, tin + .45))), { ...o, a }), a };
}

// ---------------- the ground line: the row stands on one "system line" and change runs along it ----------------
/** A node on the line: on 0..1 fills it with the accent, pop 0..1 swells it. */
export function node(x, y, on = 0, pop = 0) {
  g.beginPath(); g.arc(x, y, 9.5 + 5 * pop, 0, Math.PI * 2); g.fillStyle = mix(C.tint, C.sig, on); g.fill();
  if (on < .99) { g.beginPath(); g.arc(x, y, 4.5 * (1 - on), 0, Math.PI * 2); g.fillStyle = C.paper; g.fill(); }
}
/** The line from x0 to x1; the accent covers it from a to b (a pulse, or the part already reached). */
export function ground(x0, x1, y, a = null, b = null) {
  g.save(); g.lineCap = 'round'; g.lineWidth = LW;
  g.strokeStyle = C.tint; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
  if (a != null && Math.abs(b - a) > 1) { g.strokeStyle = C.sig; g.beginPath(); g.moveTo(clamp(a, x0, x1), y); g.lineTo(clamp(b, x0, x1), y); g.stroke(); }
  g.restore();
}
/** The ripple's line: nodes at xs, a pulse leaving node s at T0 to both sides, reaching each next node STEP later. */
export function wire(xs, y, s, T0, STEP, t, { ext = 70 } = {}) {
  const x0 = xs[0] - ext, x1 = xs[xs.length - 1] + ext, v = (xs[1] - xs[0]) / STEP, run = t - (T0 - .02);
  ground(x0, x1, y);
  if (run > 0) for (const sgn of [-1, 1]) ground(x0, x1, y, xs[s] + sgn * Math.max(0, run * v - 170), xs[s] + sgn * run * v);
  xs.forEach((x, i) => { const Ti = i === s ? T0 - .05 : T0 + STEP * Math.abs(i - s); node(x, y, ss(seg(t, Ti - .02, Ti + .1)), bell(t, Ti - .02, Ti + .3)); });
}

// ---------------- people and handshakes ----------------
// A person: { x, y (feet), rot (0 upright; on a ring the angle that puts the feet on the circle), S, appear,
//             col(T), fill(T), pose(T), lws? }. Joints are computed in the person's own frame and mapped to the world.
function elbowD(Sh, Hn, L1, L2, down) {
  const dx = Hn[0] - Sh[0], dy = Hn[1] - Sh[1], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= L1 + L2) return [Sh[0] + dx * L1 / (L1 + L2), Sh[1] + dy * L1 / (L1 + L2)];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let nx = -dy / d, ny = dx / d; if (nx * down[0] + ny * down[1] < 0) { nx = -nx; ny = -ny; }
  return [Sh[0] + a * dx / d + nx * h, Sh[1] + a * dy / d + ny * h];
}
export function wJ(e, T) {
  const sc = popS(T - e.appear); if (sc <= .01) return null;
  const S = e.S * sc, p = e.pose(T), j = joints({ x: 0, gy: 0, S }, p);
  const c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), M = (q) => [e.x + c * q[0] - s * q[1], e.y + s * q[0] + c * q[1]];
  return { S, sc, p, Sh: M(j.Sh), aL: [M(j.aL[0]), M(j.aL[1])], aR: [M(j.aR[0]), M(j.aR[1])], head: M(j.Hd), down: [-s, c] };
}
// A handshake between a (its right hand) and b (its left hand):
// { a, b, c: clasp time, rel?: release time, sag(T): how far the joined hands hang below the shoulders (x S; negative = lifted),
//   over: [{ t0, t1, f0?, f1?, rev? }] the accent runs along the joined arms from t0 to t1 and fades back to ink between f0 and f1 }
function linkGeoW(L, T, A, B) {
  const c = L.c;
  let r = seg(T, c - .3, c); r = r < .3 ? -.10 * Math.sin(Math.PI * r / .3) : ss((r - .3) / .7);      // pull back, then reach
  if (L.rel != null) r = Math.min(r, 1 - ss(seg(T, L.rel, L.rel + .32)));
  const joined = T >= c && (L.rel == null || T < L.rel);
  const down = V.norm(V.add(A.down, B.down)), S = (A.S + B.S) / 2;
  const tc = T - c, bounce = tc > 0 && joined ? .045 * Math.exp(-tc * 6) * Math.sin(tc * 21) : 0;
  const mid = V.mul(V.add(A.Sh, B.Sh), .5), Pc = V.add(mid, V.mul(down, ((L.sag ? L.sag(T) : .17) + bounce) * S));
  const hi = L2D(A.aR[1], Pc, r), hj = L2D(B.aL[1], Pc, r);
  const Ei = elbowD(A.Sh, hi, GEO.upper * A.S, GEO.fore * A.S, down), Ej = elbowD(B.Sh, hj, GEO.upper * B.S, GEO.fore * B.S, down);
  let Qi = ctrl(A.Sh, Ei, hi, FIG.k), Qj = ctrl(B.Sh, Ej, hj, FIG.k);
  const jw = joined ? ss(seg(T, c, c + .14)) : 0;
  if (jw > 0) {                                           // tangent continuity: the two arms become one hose
    const d = V.norm(V.sub(Qj, Qi)), li = V.len(V.sub(Pc, Qi)), lj = V.len(V.sub(Qj, Pc));
    Qi = L2D(Qi, V.sub(Pc, V.mul(d, li)), jw); Qj = L2D(Qj, V.add(Pc, V.mul(d, lj)), jw);
  }
  return { Si: A.Sh, Qi, hi, Sj: B.Sh, Qj, hj, Pc, joined };
}
const engaged = (L, T) => T >= L.c - .3 && (L.rel == null || T < L.rel + .32);
const lwOf = (e, J) => Math.max(1.2, FIG.w * (e.lws ?? clamp(Math.sqrt(J.S / 380), .6, 1.05)) * clamp(J.sc * 1.6));
const quadPts = (A, Q, E, n = 16) => { const o = []; for (let i = 0; i <= n; i++) o.push(qpt(A, Q, E, i / n)); return o; };
const polyLen = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
function strokePoly(P, upto) {
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); let L = 0;
  for (let i = 1; i < P.length; i++) { const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (L + s >= upto) { const u = (upto - L) / s; g.lineTo(lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)); break; }
    g.lineTo(P[i][0], P[i][1]); L += s; }
  g.stroke();
}
const pathOf = (G) => quadPts(G.Si, G.Qi, G.hi).concat(quadPts(G.hj, G.Qj, G.Sj).slice(1));

/**
 * Draw a group: links first (behind), accent runs on top of them, then the people without the arms that hold hands.
 * P = people, Ls = links. Returns { J (world joints per person, null before it appears), G ([link, geometry] of engaged links) }.
 */
export function drawGroup(P, Ls, T, o = {}) {
  const J = P.map((e) => wJ(e, T)), alpha = o.alpha ?? 1;
  if (alpha <= 0) return { J, G: [] };
  g.save(); g.globalAlpha = alpha;
  const G = [];
  for (const L of Ls) {
    const A = J[L.a], B = J[L.b];
    if (!A || !B || !engaged(L, T)) continue;
    const geo = linkGeoW(L, T, A, B); G.push([L, geo]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = P[L.a].col(T); g.lineWidth = lwOf(P[L.a], A);
    g.beginPath(); g.moveTo(geo.Si[0], geo.Si[1]); g.quadraticCurveTo(geo.Qi[0], geo.Qi[1], geo.hi[0], geo.hi[1]); g.stroke();
    g.strokeStyle = P[L.b].col(T); g.lineWidth = lwOf(P[L.b], B);
    g.beginPath(); g.moveTo(geo.hj[0], geo.hj[1]); g.quadraticCurveTo(geo.Qj[0], geo.Qj[1], geo.Sj[0], geo.Sj[1]); g.stroke();
  }
  for (const [L, geo] of G) {
    if (!geo.joined || !L.over) continue;
    const pts = pathOf(geo), len = polyLen(pts);
    for (const ov of L.over) {
      const f = seg(T, ov.t0, ov.t1); if (f <= 0) continue;
      const vis = 1 - seg(T, ov.f0 ?? 1e9, ov.f1 ?? 1e9 + 1); if (vis <= 0) continue;
      g.strokeStyle = mix(C.ink, C.sig, vis); g.lineWidth = lwOf(P[L.a], J[L.a]) + .6;
      strokePoly(ov.rev ? pts.slice().reverse() : pts, f * len);
    }
  }
  P.forEach((e, i) => {
    const j = J[i]; if (!j) return;
    let noL = false, noR = false;
    for (const L of Ls) { if (!engaged(L, T) || !J[L.a] || !J[L.b]) continue; if (L.a === i) noR = true; if (L.b === i) noL = true; }
    g.save(); g.translate(e.x, e.y); g.rotate(e.rot || 0);
    figure({ x: 0, gy: 0, S: j.S, col: e.col(T), fill: e.fill(T), lwk: clamp(j.sc * 1.6), lws: e.lws, noL, noR }, j.p);
    g.restore();
  });
  g.restore();
  return { J, G };
}
/** A point at fraction u along a joined link, and the direction there: [[x, y], angle]. For something passed hand to hand. */
export function alongLink(geo, u) {
  const pts = pathOf(geo), len = polyLen(pts); let L = 0; const target = u * len;
  for (let i = 1; i < pts.length; i++) { const s = V.len(V.sub(pts[i], pts[i - 1]));
    if (L + s >= target) { const k = (target - L) / s; return [L2D(pts[i - 1], pts[i], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; }
    L += s; }
  return [pts[pts.length - 1], 0];
}
/** The one prop: an envelope w wide. grey = dropped, out of the story. */
export function envelope(x, y, w, ang = 0, grey = false) {
  const h = w * .68;
  g.save(); g.translate(x, y); g.rotate(ang);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = w * .075;
  g.fillStyle = grey ? C.tint : C.paper; g.strokeStyle = grey ? C.mute : C.ink;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .08); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-w / 2 + w * .06, -h / 2 + h * .1); g.lineTo(0, h * .08); g.lineTo(w / 2 - w * .06, -h / 2 + h * .1); g.stroke();
  g.restore();
}
