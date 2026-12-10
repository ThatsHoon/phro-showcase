// Silhouette Rhythm: black figures against a sinking sun over still water, poses landing on the beat.
// Adapted from Lemo-Opuscar styles/silhouette-rhythm/demo (film.js; MIT). The camera, the beat-snapped poses, planted
// walking and running, the water light and the whip blur are cut out of the film into this file; the film's shots,
// cast schedules, sound cues and end card are gone. Changed here: the layers belong to a stage made by makeStage(w, h)
// (it may be smaller than the frame; K scales line widths), and frame() hands back the WebGL canvas to print.
import { SKY } from './sky.js';
import { SHAPES } from './shapes.js';
export { SHAPES };

export const PI = Math.PI, TAU = PI * 2;
export let W = 1920, H = 1080, K = 1;
let LF, LR, LX, fctx, rctx, xctx, GL, sky;
/** The three layers (silhouettes, their reflections, water light) and the compositing canvas, at w x h. Once, in setup. */
export function makeStage(w, h) {
  W = w; H = h; K = H / 1080;
  const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  LF = layer(); LR = layer(); LX = layer(); GL = layer();
  fctx = LF.getContext('2d'); rctx = LR.getContext('2d'); xctx = LX.getContext('2d');
  sky = SKY.make(GL);
  return GL;
}
/** The raw layer contexts, for shapes the helpers do not cover: f (black figures), r (reflections), x (water light). */
export const layers = () => ({ f: fctx, r: rctx, x: xctx });

// ------------------------------------------------------------------ easing
export const lerp = (a, b, t) => a + (b - a) * t;
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ss = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eout = x => 1 - Math.pow(1 - cl(x), 3);
export const ein = x => Math.pow(cl(x), 3);
export const lin = x => cl(x);
export const eback = x => { x = cl(x); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const env = (t, a, b) => cl((t - a) / (b - a));
/** Keyed value: [[t, v, ease?], ...], eio by default. */
export function seg(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va, e] = keys[i], [b, vb] = keys[i + 1];
    if (t <= b) return lerp(va, vb, (e || eio)((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
export const hash = SHAPES.hash;
export function beats(a, b, step) { const o = []; for (let t = a; t < b - 1e-6; t += step) o.push(+t.toFixed(4)); return o; }

// ------------------------------------------------------------------ camera
// cam: f (focal, in frame heights), hor (horizon, fraction of H), ch (camera height, m), cx (camera x), cz (camera z), yaw
export function project(cam, x, y, z) {
  const zz = Math.max(.05, z - (cam.cz || 0)), fpx = cam.f * H;
  return [W / 2 + ((x - cam.cx) / zz - cam.yaw) * fpx, cam.hor * H + ((cam.ch - y) / zz) * fpx, fpx / zz];
}
export function place(ctx, cam, x, y, z, s, face, refl, rot) {
  const p = project(cam, x, refl ? -y : y, z), sc = p[2] * s;
  const c = Math.cos(rot || 0), sn = Math.sin(rot || 0), ys = refl ? sc : -sc;
  ctx.setTransform(sc * face * c, ys * sn, -sc * face * sn, ys * c, p[0], p[1]);
}
/** Draw a shape (local metres, y up) at world x, y, z into the silhouettes and, mirrored at the waterline, the reflections. */
export function both(cam, x, y, z, s, face, fn, rot, noRefl) {
  const wl = project(cam, x, 0, z)[1];
  for (const [ctx, refl] of [[fctx, false], [rctx, true]]) {
    if (refl && noRefl) continue;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath();
    if (refl) ctx.rect(-10, wl, W + 20, H - wl + 20); else ctx.rect(-10, -10, W + 20, wl + 10);
    ctx.clip(); ctx.beginPath();
    place(ctx, cam, x, y, z, s, face, refl, rot); fn(ctx); ctx.restore();
  }
}

// ------------------------------------------------------------------ standing / walking figures (SHAPES.flamingo)
export const POSE = {
  up:     { neck: [.03, .24, .09, .44, .05, .60], hp: -.30, bt: .10, hipY: .80 },
  upB:    { neck: [.08, .22, .15, .40, .11, .55], hp: -.18, bt: .12, hipY: .80 },
  S:      { neck: [.20, .14, -.12, .24, .11, .42], hp: -.42, bt: .05, hipY: .78 },
  walk:   { neck: [.13, .18, .03, .36, .15, .48], hp: -.45, bt: .04, hipY: .79 },
  look:   { neck: [.14, .20, .26, .30, .32, .26], hp: -.70, bt: .04, hipY: .79 },
  peer:   { neck: [.12, .22, .02, .42, .17, .50], hp: -1.0, bt: .08, hipY: .80 },
  lookUp: { neck: [.00, .25, .02, .47, .02, .64], hp: .20, bt: .16, hipY: .82 },
  down:   { neck: [.22, .04, .34, -.12, .30, -.30], hp: -1.3, bt: -.12, hipY: .74 },
  crouch: { neck: [.16, .12, .22, .22, .34, .30], hp: -.35, bt: -.02, hipY: .66 },
  sit:    { neck: [.18, .06, .30, -.04, .32, -.20], hp: -1.1, bt: -.05, hipY: .14 },
};
const PK = ['hp', 'bt', 'hipY'];
export function mixPose(a, b, u) {
  const o = { neck: a.neck.map((v, i) => lerp(v, b.neck[i], u)) };
  for (const k of PK) o[k] = lerp(a[k], b[k], u);
  return o;
}
/** Beat-snapped pose: sched [[t, name, dur?], ...]; each pose lands in ~0.13 s with ease-out-back and holds. */
export function poseAt(sched, t) {
  let cur = POSE[sched[0][1]];
  for (let i = 1; i < sched.length; i++) {
    const [tk, name, d] = sched[i];
    if (t < tk) break;
    const u = (t - tk) / (d || .13);
    cur = u >= 1 ? POSE[name] : mixPose(cur, POSE[name], eback(u));
  }
  return cur;
}
/** Head turn snapped on the beat: sched [[t, yaw], ...]. */
export function yawAt(sched, t, d) {
  let y = sched[0][1];
  for (let i = 1; i < sched.length; i++) {
    const [tk, v] = sched[i];
    if (t < tk) break;
    y = lerp(y, v, eout((t - tk) / (d || .11)));
  }
  return y;
}
export const STANCE = [{ foot: [-.1, -.06], swing: 0 }, { foot: [.12, -.06], swing: 0 }];
/** A younger, smaller bird: shorter neck, a little lower, downy outline. */
export function juvP(P) { return Object.assign({}, P, { juv: 1, neck: P.neck.map(v => v * .84), hipY: P.hipY > .3 ? P.hipY * .97 : P.hipY }); }
export function stand(cam, x, z, s, face, P, seed, extra) {
  const Q = Object.assign({ yaw: 0, legs: STANCE }, P, extra || {});
  both(cam, x, 0, z, s, face, ctx => SHAPES.flamingo(ctx, Q, seed));
}
export function fly(cam, x, y, z, s, face, P, seed, rot, noRefl) { both(cam, x, y, z, s, face, ctx => SHAPES.flyer(ctx, P, seed), rot, noRefl); }

/** Walking with feet planted in the world. b: { x0, off }, steps: swing start times, dirAt(t): -1, 0, 1. */
export function gait(b, ts, steps, dirAt, stride, lift, sw = .24) {
  let x = b.x0, feet = [b.x0 - .12, b.x0 + .12], k = 0;
  for (const tk0 of steps) {
    const tk = tk0 + (b.off || 0);
    if (tk > ts) break;
    const d = dirAt(tk), nx = x + d * stride;
    let sl;
    if (d > 0) sl = feet[0] < feet[1] ? 0 : 1; else if (d < 0) sl = feet[0] > feet[1] ? 0 : 1; else sl = k % 2;
    const tgt = d ? nx + d * stride / 2 : nx + (sl ? .12 : -.12);
    const u = (ts - tk) / sw;
    k++;
    if (u >= 1) { x = nx; feet[sl] = tgt; continue; }
    const e = eio(u), f2 = feet.slice(); f2[sl] = lerp(feet[sl], tgt, e);
    return { x: lerp(x, nx, e), feet: f2, sl, u, lift: lift * Math.pow(Math.sin(PI * u), .7) };
  }
  return { x, feet, sl: -1, u: 0, lift: 0 };
}
export function walkBird(cam, b, g, pose, yaw, face, s, juv) {
  const sgn = face >= 0 ? 1 : -1;
  const P = Object.assign({}, juv ? juvP(pose) : pose, { yaw });
  P.hipY = P.hipY + (g.lift ? g.lift * .12 : 0) + (b.hop || 0);
  P.legs = [0, 1].map(i => ({ foot: [(g.feet[i] - g.x) * sgn / s, i === g.sl ? g.lift / s : -.06], swing: i === g.sl ? Math.sin(PI * g.u) : 0 }));
  stand(cam, g.x, b.z, s, face, P, b.seed);
}

// ------------------------------------------------------------------ running + take-off (SHAPES.flyer with planted feet)
function vAt(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); return keys[keys.length - 1][1]; }
function integrate(keys, t0, t1, x0) {
  const dt = .004, n = Math.ceil((t1 - t0) / dt) + 2, xs = new Float64Array(n);
  let x = x0; for (let i = 0; i < n; i++) { xs[i] = x; x += vAt(keys, t0 + i * dt) * dt; }
  return t => { if (t <= t0) return x0; const f = (t - t0) / dt, i = Math.min(n - 2, Math.floor(f)); return lerp(xs[i], xs[i + 1], Math.min(1, f - i)); };
}
/** R: { x0, z, s, juv, v: speed keys [[t, m/s]], t0, t1, steps: swing start times, sw, reach, lift, hip, tLift, climb: [[t, y]], seed }.
 *  Footfalls land at steps + sw (put them on the beat); R.land lists them with where each foot lands (to). */
export function makeRunner(R) {
  R.X = integrate(R.v, R.t0, R.t1, R.x0);
  const L = [], pos = [R.x0 - .1 * R.s, R.x0 + .14 * R.s];
  R.steps.forEach((ts, k) => {
    const side = k % 2, tl = ts + R.sw;
    const to = R.X(tl) + R.reach * R.s + (R.jit ? (hash(k * 7 + R.seed) - .5) * R.jit : 0);
    L.push({ ts, tl, side, from: pos[side], to, k }); pos[side] = to;
  });
  R.land = L;
  return R;
}
export function runnerState(R, t) {
  const x = R.X(t), climb = R.climb ? seg(t, R.climb) : 0, y = R.hip + .05 * R.s + climb;
  const f = [{ x: R.x0 - .1 * R.s, y: 0, sw: 0 }, { x: R.x0 + .14 * R.s, y: 0, sw: 0 }];
  for (const st of R.land) {
    if (t < st.ts) break;
    const u = (t - st.ts) / R.sw;
    if (u >= 1) f[st.side] = { x: st.to, y: 0, sw: 0 };
    else f[st.side] = { x: lerp(st.from, st.to, eio(u)), y: R.lift * R.s * Math.pow(Math.sin(PI * u), .7), sw: Math.sin(PI * u) };
  }
  const off = R.tLift == null ? 0 : ss((t - R.tLift) / .4);   // 0 = feet on the water, 1 = legs trailing
  return { x, y, f, off };
}
function runnerFeetLocal(R, st, P, face) {
  const k = R.juv ? .86 : 1, bt = P.bt || 0, hipL = [-.10 * k * Math.cos(bt) + .05 * Math.sin(bt), -.10 * k * Math.sin(bt) - .05 * Math.cos(bt)];
  const ll = R.juv ? .74 : .86, trailA = PI + .1 + bt;
  return st.f.map((f, i) => {
    let lx = (f.x - st.x) * face / R.s, ly = (f.y - .03 - st.y) / R.s;
    const tx = hipL[0] + Math.cos(trailA + (i ? .05 : -.04)) * ll * .98, ty = hipL[1] + Math.sin(trailA + (i ? .05 : -.04)) * ll * .98;
    if (st.off > 0) { const dx = lx - hipL[0], dy = ly - hipL[1], d = Math.hypot(dx, dy); if (d > ll * .99) { lx = hipL[0] + dx / d * ll * .99; ly = hipL[1] + dy / d * ll * .99; } }
    return [lerp(lx, tx, st.off), lerp(ly, ty, st.off), st.off > .3 ? 1 : f.sw];
  });
}
/** Wing elevation with the top of the stroke at `offset` + n * period (put it on the beat). */
export function flapPhi(t, period, offset, mid, amp) { return mid + amp * Math.cos(TAU * (t - offset) / period); }
export function drawRunner(cam, R, t, P, face, noRefl) {
  const st = runnerState(R, t);
  P = Object.assign({ juv: R.juv }, P);
  P.feet = runnerFeetLocal(R, st, P, face);
  fly(cam, st.x, st.y, R.z, R.s, face, P, R.seed, 0, noRefl);
  return st;
}

// ------------------------------------------------------------------ water light: rings, droplets, crowns
export function ring(cam, x, z, r, al, lw) {
  if (al <= .003 || r <= 0) return;
  const p = project(cam, x, 0, z), rx = r * p[2], ry = Math.max(.5, rx * cam.ch / Math.max(.05, z - (cam.cz || 0)));
  if (p[0] + rx < -50 || p[0] - rx > W + 50 || p[1] - ry > H + 20 || p[1] + ry < cam.hor * H - 4) return;
  xctx.globalAlpha = cl(al); xctx.lineWidth = Math.max(1, lw * K);
  xctx.beginPath(); xctx.ellipse(p[0], p[1], rx, ry, 0, 0, TAU); xctx.stroke(); xctx.globalAlpha = 1;
  const g = Math.max(1.2, lw * 1.1 * K), d = Math.min(rx * .2, g * 1.3);
  rctx.save(); rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.globalAlpha = cl(al * .55); rctx.lineWidth = g; rctx.strokeStyle = '#000';
  rctx.beginPath(); rctx.ellipse(p[0], p[1] + d * .25, Math.max(.5, rx - d), Math.max(.4, ry - d * ry / Math.max(rx, 1)), 0, 0, TAU); rctx.stroke(); rctx.restore();
}
/** A fresh splash ring set, gone in ~1.8 s. */
export function ripple(cam, x, z, age, big) {
  if (age < 0 || age > 1.8) return;
  for (let j = 0; j < (big ? 3 : 2); j++) {
    const a = age - j * .16; if (a <= 0) continue;
    const r = .04 + (big ? .55 : .38) * Math.pow(a, .6);
    ring(cam, x, z, r, Math.pow(1 - a / 1.8, 2) * (big ? .9 : .7) * (j ? .6 : 1), 2.2 * Math.min(1.6, 9 / Math.max(1, z - (cam.cz || 0))));
  }
}
/** Analytic splash droplets, `age` seconds after the splash. */
export function droplets(cam, x, z, age, seed, n, big, y0) {
  if (age < 0 || age > 1.0) return;
  for (let i = 0; i < n; i++) {
    const vx = (hash(seed * 31 + i) - .5) * (big ? 2.4 : 1.6), vy = 1.1 + hash(seed * 17 + i * 3) * (big ? 2.2 : 1.4), vz = (hash(seed * 7 + i) - .5) * .4;
    const y = (y0 || 0) + vy * age - 4.9 * age * age; if (y < 0) continue;
    const p = project(cam, x + vx * age, y, z + vz * age);
    const r = Math.max(.8 * K, (.006 + hash(i + seed) * .008) * p[2]);
    xctx.globalAlpha = .95; xctx.beginPath(); xctx.arc(p[0], p[1], r, 0, TAU); xctx.fill();
  }
  xctx.globalAlpha = 1;
}
/** A string of drops falling from a point (toes, bill). */
export function fallDrops(cam, x, y0, z, n, seed, spread, age) {
  for (let i = 0; i < n; i++) {
    const a = age * (.4 + hash(seed + i) * .8);
    const dx = (hash(seed * 3 + i) - .5) * spread, dz = (hash(seed * 7 + i) - .5) * spread * .6;
    const y = y0 - 4.9 * a * a - hash(i * 5 + seed) * .25; if (y < 0) continue;
    const p = project(cam, x + dx + (hash(i * 11 + seed) - .5) * .2 * spread, y, z + dz);
    const r = Math.max(.9 * K, (.007 + hash(i + seed) * .01) * p[2]);
    xctx.globalAlpha = .9; xctx.beginPath(); xctx.arc(p[0], p[1], r * .8, 0, TAU); xctx.fill();
    if (hash(i * 13 + seed) > .6) { xctx.globalAlpha = .35; xctx.fillRect(p[0] - r * .35, p[1] - r * 4, r * .7, r * 4); }
  }
  xctx.globalAlpha = 1;
}
/** A ring of droplets thrown up from the water, frozen mid-air. */
export function crown(cam, x, z, s, h0, seed) {
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * TAU, r = (.10 + hash(i * 3 + seed) * .12) * s, h = (h0 || 0) + (.06 + hash(i * 7 + seed) * .24) * s * (.6 + .4 * Math.abs(Math.sin(a)));
    const p = project(cam, x + Math.cos(a) * r, h, z + Math.sin(a) * r * .8);
    const rr = Math.max(1 * K, (.006 + hash(i + seed) * .007) * p[2]);
    xctx.globalAlpha = .95; xctx.beginPath(); xctx.arc(p[0], p[1], rr, 0, TAU); xctx.fill();
  }
  xctx.globalAlpha = 1;
}
/** Lingering rings that grow to a set size and fade slowly; glow 0..1 lights one up. */
export function runwayRing(cam, x, z, age, glow, scale) {
  if (age < 0) return;
  const s = scale || 1, r = (.06 + .5 * (1 - Math.exp(-age / .7))) * s;
  const al = (.5 * Math.exp(-age / 1.6) + .3 * Math.exp(-age / 40)) + glow * .9;
  const lw = (1.6 + glow * 2.2) * Math.min(1.8, 6 / Math.max(1.2, z - (cam.cz || 0))) + .6;
  ring(cam, x, z, r, al, lw);
  if (age < 1.6 || glow > .05) ring(cam, x, z, r * .58, al * .55, lw * .7);
}

// ------------------------------------------------------------------ frame
/** Start a frame: empty layers, black ink for figures, white for water light. */
export function clear() {
  for (const c of [fctx, rctx, xctx]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = '#000'; c.strokeStyle = '#000'; c.filter = 'none'; }
  xctx.fillStyle = '#fff'; xctx.strokeStyle = '#fff';
}
/** The sun at screen-angle u (yaw units), height h (in sun radii above the horizon, negative below), radius R. */
export const sunAt = (u, h, R) => ({ sun: [u, h * R], sunR: R });
/** Composite the layers over the sky. o: { cam, sun, sunR, ph (colour 0 gold .. 1 violet), T (noise time; hold to freeze),
 *  pulse, flash, rays, vs (gradient compression for long lenses) }. Returns the WebGL canvas. */
export function frame(o) {
  const cam = o.cam;
  sky({ T: o.T, hor: cam.hor * H, fpx: cam.f * H, yaw: cam.yaw || 0, cx: cam.cx, ch: cam.ch, sun: o.sun, sunR: o.sunR, ph: o.ph, pulse: o.pulse || 0, flash: o.flash || 0, rays: o.rays ?? 1, vs: o.vs || 1 }, [LF, LR, LX]);
  return GL;
}
/** Whip-pan blur: prints the composite into g (w x h) smeared horizontally by `amount` (0..1), sampled along the motion. */
export function motionBlur(g, amount, w, h) {
  const L = 280 * (w / 1920) * amount, n = 16;
  g.drawImage(GL, 0, 0, w, h);
  if (L < 1) return;
  for (let i = 0; i < n; i++) { g.globalAlpha = 1 / (i + 2); g.drawImage(GL, -L / 2 + (i + .5) * L / n, 0, w, h); }
  g.globalAlpha = 1;
}
