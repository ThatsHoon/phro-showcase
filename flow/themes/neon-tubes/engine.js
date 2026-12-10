// Adapted from Lemo-Opuscar styles/neon-tubes/demo (MIT): cut out of film.js and world.js.
// film.js held the engine and the film in one file. Kept here: the gas colours, the strike and switching
// functions, the canvas layers, the facade camera, the tube drawing (cross-section profile, gas colour, emission),
// boards, shopfronts, the spark, the rain and the uniforms for gl.js. Left out: the demo's street, signs, cat, fish,
// clock, shots, score cues and end card. Added: a stage that renders at a chosen scale into its own canvas, so a
// flow prints it into its 2D canvas, and `power`, the demo's per-circuit rule as a plain function.
// The demo's glyph data (glyphs.json) and pose data (art.json) are built by Python and are not in the library clone:
// a flow lays its own strokes (see lib.js `hanzi`, which takes any glyph table on a 10 x 10 grid).
import { clamp, lerp, seg, hsh, tubeFromStrokes } from './lib.js';
import { makeGL } from './gl.js';

// gas colours (linear emission). Clear glass: neon = red-orange, argon + mercury = blue. Every other colour is a phosphor coating.
export const GAS = {
  neon: [1.0, 0.11, 0.035], argon: [0.24, 0.46, 1.0],
  green: [0.22, 1.0, 0.36], white: [0.92, 0.9, 1.0], pink: [1.0, 0.24, 0.62], purple: [0.66, 0.28, 1.0],
  turq: [0.12, 0.95, 0.85], yellow: [1.0, 0.72, 0.16], leak: [0.72, 0.6, 1.0],
};
export const CLEAR = { neon: true, argon: true };
export const BEAT = 0.5;                // 120 BPM: switches land on beats, 8ths and 16ths

/** One bent tube from strokes in metres (y up). gas is a key of GAS. opt: { D, z, fil, caps, ties, ends } */
export const tube = (strokes, gas, opt = {}) => tubeFromStrokes(strokes, { col: GAS[gas], coat: !CLEAR[gas], gas, ...opt });
/** Give tubes built by lib.js `hanzi` a gas. */
export const gas = (tubes, name) => { for (const t of tubes) { t.col = GAS[name]; t.coat = !CLEAR[name]; t.gas = name; } return tubes; };

// ---------------------------------------------------------------- power
/** The strike: full for 50 ms, dark, 70 %, dark, then a ramp to full in about 0.1 s. */
export function strike(t, t0, sd = 0) {
  const d = t - t0; if (d < 0) return 0;
  const j = hsh(sd) * 0.03;
  if (d < 0.05 + j) return 1.0; if (d < 0.12 + j) return 0.0; if (d < 0.17 + j) return 0.7; if (d < 0.23 + j) return 0.08;
  return Math.min(1, 0.6 + (d - 0.23 - j) * 5);
}
export function offAt(t, t1) { const d = t - t1; return d < 0 ? 1 : d < 0.04 ? 0.25 : d < 0.07 ? 0.7 : 0; }
export const hum = (t, sd) => 1 - 0.03 * hsh(Math.floor(t * 30) * 1.7 + sd);                           // mains shimmer
export const flicker = (t, sd, a = 0.28) => hsh(Math.floor(t * 24) * 3.7 + sd) > a ? 1 : 0.15;         // a failing tube
export const mixc = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
/**
 * The state of one circuit at t: { p, fill, col } for stage.tubes. o: { on, off, warm (argon and mercury: starts
 * dim violet and warms to blue in about a second), sd, gate (a 0..1 factor, for chasers and alternate circuits) }
 */
export function power(t, o) {
  const sd = o.sd ?? o.on * 3.1;
  let p = strike(t, o.on, sd), col = null;
  if (o.warm) { const w = seg(t, o.on, o.on + 1.1); p *= 0.35 + 0.65 * w; col = mixc([0.55, 0.3, 0.85], GAS.argon, w); }
  if (o.off != null) p *= offAt(t, o.off);
  return { p: clamp(p * (o.gate ?? 1) * hum(t, sd * 2.3)), fill: 1, col };
}
/** A chaser gate: segment k of n is lit once the chase has reached it; the whole row goes dark for one step, then starts again. */
export const chase = (t, t0, k, n, step = BEAT / 4) => { if (t < t0) return 0; const ph = Math.floor((t - t0) / step) % (n + 2); return ph > n ? 0 : k <= ph ? 1 : 0; };

// ---------------------------------------------------------------- the stage
const MAT = { clear: 0, coat: 85, paint: 170, metal: 255 };
const rgb = (c, m = 1) => `rgb(${Math.round(clamp(c[0] * m) * 255)},${Math.round(clamp(c[1] * m) * 255)},${Math.round(clamp(c[2] * m) * 255)})`;
const rect = (ctx, x0, y0, x1, y1) => ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

/**
 * makeStage(FW, FH, { scale, top, buildings }): the facade seen straight on.
 * scale: the stage renders at FW*scale by FH*scale (the render browser draws WebGL in software); print stage.canvas
 * into the flow's canvas at FW by FH. top: how many screen heights of facade the layers keep above the frame, for
 * the mirror in the wet street (2 in the demo; 1 is enough unless the camera goes to puddle level).
 * buildings: up to 8 of [[x0, x1, type (0 brick, 1 tile, 2 plaster), seed], [r, g, b] tint].
 */
export function makeStage(FW, FH, { scale = 1, top = 2, buildings = [[[-40, 40, 0, 2], [0.24, 0.14, 0.12]]] } = {}) {
  const W = Math.round(FW * scale), H = Math.round(FH * scale), S = W / 1920, F = 1.3 * W;
  const TOP = Math.round(top * H), CHT = H + TOP, EW = W >> 1, EH = CHT >> 1;
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const C = { prof: mkc(W, CHT), tcol: mkc(W, CHT), ovl: mkc(W, CHT), add: mkc(W, CHT), emit: mkc(EW, EH), rain: mkc(W, H) };
  const X = Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.getContext('2d', { willReadFrequently: false })]));
  const canvas = mkc(W, H), gl = makeGL(canvas, W, H, TOP);
  const bldU = new Float32Array(32), bldC = new Float32Array(24);
  for (let i = 0; i < 8; i++) { const [b, c] = buildings[Math.min(i, buildings.length - 1)]; bldU.set(i < buildings.length ? b : [1e6, 1e6, b[2], b[3]], i * 4); bldC.set(c, i * 3); }

  /** cam({ x, y, k, eye }): x, y the wall point at the frame's centre (metres), k pixels per metre at the wall in frame pixels, eye the eye height. */
  const cam = ({ x, y, k, eye = 1.6 }) => { const K = k * scale; return { mode: 0, lx: x, ly: y, K, E: eye, D: F / K }; };
  function tf(c, z = 0) {
    const d = c.D - z; if (d < 0.15) return null;
    const Kz = F / d;
    return { m: [Kz, 0, 0, -Kz, W / 2 - c.lx * Kz, TOP + H / 2 + c.K * (c.ly - c.E) + Kz * c.E], K: Kz };
  }
  const setT = (ctx, t) => { const m = t.m; ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); };
  const setE = (t) => { const m = t.m; X.emit.setTransform(m[0] / 2, m[1] / 2, m[2] / 2, m[3] / 2, m[4] / 2, m[5] / 2); };
  /** Where a world point lands in the flow's frame, in frame pixels. */
  function toFrame(c, x, y, z = 0) { const t = tf(c, z), m = t.m; return [(m[0] * x + m[4]) / scale, (m[3] * y + m[5] - TOP) / scale]; }
  /** The frame box of a world rectangle [x0, y0, x1, y1]: { x, y, w, h } for read(). */
  function boxOf(c, bb, z = 0) { const a = toFrame(c, bb[0], bb[3], z), b = toFrame(c, bb[2], bb[1], z); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; }

  function clear() {
    for (const k of ['prof', 'tcol', 'add']) { const x = X[k]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.setLineDash([]); x.fillStyle = '#000'; x.fillRect(0, 0, W, CHT); }
    X.ovl.setTransform(1, 0, 0, 1, 0, 0); X.ovl.globalAlpha = 1; X.ovl.clearRect(0, 0, W, CHT);
    X.emit.setTransform(1, 0, 0, 1, 0, 0); X.emit.globalAlpha = 1; X.emit.setLineDash([]); X.emit.globalCompositeOperation = 'source-over'; X.emit.fillStyle = '#000'; X.emit.fillRect(0, 0, EW, EH); X.emit.globalCompositeOperation = 'lighter';
    X.rain.setTransform(1, 0, 0, 1, 0, 0); X.rain.clearRect(0, 0, W, H);
  }

  // ---- tubes: concentric bands of the cylinder height into the profile layer; the shader takes its normal from them
  function bands(ctx, path, D, K, mat, vmax = 1) {
    const N = clamp(Math.round(D * K / 2.2), 2, 28);
    for (let i = 0; i < N; i++) {
      const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r)) * vmax;
      ctx.strokeStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`;
      ctx.lineWidth = Math.max(D * f, (i ? 0.6 : 1.3) / K); ctx.stroke(path);
    }
  }
  function dome(ctx, x, y, R, K, mat) {
    const N = clamp(Math.round(R * 2 * K / 2.2), 2, 24);
    for (let i = 0; i < N; i++) {
      const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r));
      ctx.fillStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`;
      ctx.beginPath(); ctx.arc(x, y, Math.max(R * f, 0.7 / K), 0, 6.2832); ctx.fill();
    }
  }
  // pass 0: painted ranges (behind), pass 1: lit strokes, ties, electrode caps. st.fill lights the tube from its start; st.from from its end
  function drawTube(Tb, t, st, pass, opt = {}) {
    const K = t.K, D = Tb.D, P = X.prof, Cc = X.tcol, E = X.emit;
    const p = st.p, col = st.col || Tb.col, fill = st.fill ?? 1, lit0 = st.from ? Tb.len * (1 - fill) : 0, lit1 = st.from ? Tb.len : Tb.len * fill;
    setT(P, t); setT(Cc, t); setE(t);
    P.lineCap = Cc.lineCap = E.lineCap = 'round'; P.lineJoin = Cc.lineJoin = E.lineJoin = 'round';
    for (const g of Tb.paths) {
      if (g.paint !== (pass === 0)) continue;
      const mat = g.paint ? MAT.paint : Tb.coat ? MAT.coat : MAT.clear;
      bands(P, g.path, D, K, mat);
      Cc.setLineDash([]); Cc.strokeStyle = '#000'; Cc.lineWidth = D + 1 / K; Cc.stroke(g.path);
      if (g.paint) continue;
      const a = Math.max(g.a, lit0), b = Math.min(g.b, lit1);
      if (b <= a || p < 0.003) continue;
      const dash = (a > g.a || b < g.b) ? [0, a - g.a, b - a, 1e4] : [];
      Cc.setLineDash(dash); Cc.strokeStyle = rgb(col, p); Cc.lineWidth = D + 0.5 / K; Cc.stroke(g.path);
      E.setLineDash(dash); E.globalAlpha = p;
      E.strokeStyle = rgb(col, 0.55); E.lineWidth = Math.max(D * 1.9, 2.4 / K); E.stroke(g.path);
      E.strokeStyle = rgb(col); E.lineWidth = Math.max(D * 0.8, 1.2 / K); E.stroke(g.path);
      E.globalAlpha = 1;
    }
    Cc.setLineDash([]); E.setLineDash([]);
    if (pass === 1) {
      if (Tb.ties && !opt.noTies) {
        P.strokeStyle = `rgb(150,255,0)`; P.lineWidth = Math.max(D * 0.11, 0.7 / K); P.lineCap = 'butt';
        P.beginPath();
        for (const [x, y, tx, ty] of Tb.tiesAt) { P.moveTo(x - ty * D * 0.62, y + tx * D * 0.62); P.lineTo(x + ty * D * 0.62, y - tx * D * 0.62); }
        P.stroke(); P.lineCap = 'round';
      }
      if (Tb.ends) [Tb.pts[0], Tb.pts[Tb.pts.length - 1]].forEach((q, i) => {
        if (!Tb.caps[i]) return;
        const cr = D * (D < 0.013 ? 0.62 : 0.78); dome(P, q[0], q[1], cr, K, MAT.paint);
        Cc.fillStyle = '#000'; Cc.beginPath(); Cc.arc(q[0], q[1], cr * 1.02, 0, 6.2832); Cc.fill();
      });
    }
  }
  /** Draw tubes of one depth (z, metres in front of the wall; 0.05 stands them off a board). stateOf(tube) -> { p, fill, col, from }; p 0 leaves cold glass. */
  function tubes(c, list, stateOf, z = 0.05) {
    const t = tf(c, z); if (!t) return;
    X.emit.globalCompositeOperation = 'lighter';
    for (const pass of [0, 1]) for (const tb of list) drawTube(tb, t, stateOf(tb), pass);
  }

  // ---- built things, on the overlay layer (albedo; the shader lights them)
  /** A painted board with a trim and four screws. b: { x0, y0, x1, y1, col, trim } */
  function board(c, b) {
    const t = tf(c, 0), O = X.ovl; setT(O, t);
    O.fillStyle = b.trim || '#333'; rect(O, b.x0 - 0.035, b.y0 - 0.035, b.x1 + 0.035, b.y1 + 0.035);
    O.fillStyle = b.col; rect(O, b.x0, b.y0, b.x1, b.y1);
    O.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 5; k++) { const xx = b.x0 + (b.x1 - b.x0) * hsh(k * 2.1 + b.x0); rect(O, xx, b.y0, xx + 0.012, b.y0 + (b.y1 - b.y0) * (0.3 + 0.5 * hsh(k + b.y0))); }
    O.fillStyle = 'rgba(200,200,200,0.35)'; for (const [rx, ry] of [[b.x0 + 0.05, b.y0 + 0.05], [b.x1 - 0.05, b.y0 + 0.05], [b.x0 + 0.05, b.y1 - 0.05], [b.x1 - 0.05, b.y1 - 0.05]]) { O.beginPath(); O.arc(rx, ry, 0.012, 0, 6.3); O.fill(); }
  }
  /** A transformer box with its lead, centred on (x, y). */
  function transformer(c, x, y) {
    const t = tf(c, 0), O = X.ovl; setT(O, t);
    O.fillStyle = '#4c4e50'; rect(O, x - 0.13, y - 0.2, x + 0.13, y + 0.2); O.fillStyle = '#2c2e30'; rect(O, x - 0.13, y + 0.16, x + 0.13, y + 0.2);
    O.strokeStyle = '#121212'; O.lineWidth = 0.02; O.beginPath(); O.moveTo(x, y + 0.2); O.lineTo(x, y + 0.45); O.stroke();
  }
  /** A shopfront below the cornice (y under 2.4). kind 'win', 'door' or 'shutter'; light [r, g, b] is the dim interior, on 0..1. */
  function shopfront(c, x0, y0, x1, y1, kind, light = null, on = 0.55) {
    const t = tf(c, 0), O = X.ovl, Ad = X.add; setT(O, t); setT(Ad, t); setE(t);
    O.fillStyle = '#26262a'; rect(O, x0 - 0.06, y0 - 0.02, x1 + 0.06, y1 + 0.06);
    if (kind === 'shutter') {
      O.fillStyle = '#5a5a5c'; rect(O, x0, 0, x1, y1);
      for (let y = 0.04; y < y1; y += 0.075) { O.fillStyle = 'rgba(20,20,22,0.55)'; rect(O, x0, y, x1, y + 0.012); O.fillStyle = 'rgba(160,160,165,0.25)'; rect(O, x0, y + 0.014, x1, y + 0.022); }
      O.fillStyle = '#3c3c3e'; rect(O, x0, 0, x1, 0.06);
      return;
    }
    O.fillStyle = '#3a3a3e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.68); O.fillStyle = '#2a2a2e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.45);
    O.fillStyle = '#050608'; rect(O, x0, y0, x1, y1);
    O.fillStyle = '#2c2c30';
    if (kind === 'win') { const n = Math.max(1, Math.round((x1 - x0) / 1.3)); for (let k = 1; k < n; k++) { const xx = x0 + (x1 - x0) * k / n; rect(O, xx - 0.03, y0, xx + 0.03, y1); } rect(O, x0, y0 + (y1 - y0) * 0.78, x1, y0 + (y1 - y0) * 0.78 + 0.04); }
    else rect(O, x0 + 0.04, 1.0, x1 - 0.04, 1.06);
    if (light && on > 0) {
      const gr = Ad.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, rgb(light, 0.42 * on)); gr.addColorStop(0.25, rgb(light, 0.2 * on)); gr.addColorStop(0.7, rgb(light, 0.1 * on)); gr.addColorStop(1, rgb(light, 0.05 * on));
      Ad.fillStyle = gr; rect(Ad, x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02);
      X.emit.globalCompositeOperation = 'lighter'; X.emit.fillStyle = rgb(light, 0.25 * on); rect(X.emit, x0, y0, x1, y1);
    }
    O.fillStyle = 'rgba(120,130,150,0.06)'; O.beginPath(); O.moveTo(x0 + 0.2, y0); O.lineTo(x0 + 0.6, y0); O.lineTo(x0 + 1.1, y1); O.lineTo(x0 + 0.7, y1); O.fill();
  }
  /**
   * Paint on the wall: fn(ctx) draws on the albedo layer in metres with y up; the scene's light falls on it.
   * For printed type use stencil. Nothing painted may be brighter than a lit tube.
   */
  function paint(c, fn) { const t = tf(c, 0); X.ovl.save(); setT(X.ovl, t); fn(X.ovl); X.ovl.restore(); }
  /** Stencilled type on a painted surface: baseline at (x, y) metres, size in metres, font as '700 # "Family"'. Returns its world box. */
  function stencil(c, str, x, y, size, font, color = 'rgba(236,232,222,0.94)') {
    let w = 0;
    paint(c, (O) => { O.fillStyle = color; O.textBaseline = 'alphabetic'; O.translate(x, y); O.scale(size / 100, -size / 100); O.font = font.replace('#', '100px'); w = O.measureText(str).width * size / 100; O.fillText(str, 0, 0); });
    return [x, y - size * 0.12, x + w, y + size * 0.82];
  }
  /** A white-blue spark with a few streaks: an electrode firing, a crack. age in seconds since it fired. */
  function spark(c, [ex, ey], age, life, R = 0.02, n = 14) {
    const t = tf(c, 0.05); if (!t || age < 0 || age > life) return;
    const a = 1 - age / life, Ad = X.add;
    setT(Ad, t); Ad.globalCompositeOperation = 'lighter';
    const g = Ad.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, `rgba(235,245,255,${a})`); g.addColorStop(0.4, `rgba(170,190,255,${0.5 * a})`); g.addColorStop(1, 'rgba(100,120,255,0)');
    Ad.fillStyle = g; Ad.beginPath(); Ad.arc(ex, ey, R, 0, 6.3); Ad.fill();
    Ad.strokeStyle = `rgba(255,240,210,${a})`; Ad.lineWidth = Math.max(0.0012, 1 / t.K); Ad.lineCap = 'round';
    for (let i = 0; i < n; i++) { const an = hsh(i * 3.1 + ex) * 6.28, v = (0.3 + hsh(i * 7.7) * 0.5) * R / 0.02, dt = age + 0.02, x = ex + Math.cos(an) * v * dt, y = ey + Math.sin(an) * v * dt - 4.9 * dt * dt; Ad.beginPath(); Ad.moveTo(x, y); Ad.lineTo(x - Math.cos(an) * 0.4 * R, y - Math.sin(an) * 0.4 * R); Ad.stroke(); }
    setE(t); X.emit.fillStyle = `rgba(200,220,255,${a})`; X.emit.beginPath(); X.emit.arc(ex, ey, R * 0.6, 0, 6.3); X.emit.fill();
    Ad.globalCompositeOperation = 'source-over';
  }

  // ---- rain: streaks falling at 6.5 to 8.5 m/s between the wall and the lens
  const NR = 2400;
  let RAIN = null;
  function rain(c, t, amt, x0 = -12, x1 = 12) {
    if (amt <= 0) return;
    RAIN ??= Array.from({ length: NR }, (_, i) => [hsh(i * 1.13), lerp(0.05, 14, Math.pow(hsh(i * 2.71 + 5), 0.9)), hsh(i * 3.97 + 1) * 6, 6.5 + hsh(i * 5.3) * 2.0]);
    const R = X.rain, c0 = H / 2 + c.K * (c.ly - c.E);
    R.lineCap = 'round';
    const buckets = [[], [], []], n = Math.floor(NR * amt);
    for (let i = 0; i < n; i++) {
      const [xu, z, y0, v] = RAIN[i], x = lerp(x0, x1, xu);
      const dist = c.D - z; if (dist < 0.15) continue;
      const y = 5.8 - ((y0 + v * t) % 6);
      if (y < -0.05) continue;
      const kd = F / dist;
      const sx = W / 2 + (x - c.lx) * kd; if (sx < -20 || sx > W + 20) continue;
      const sy = c0 - (y - c.E) * kd, len = v * 0.018 * kd;
      if (sy < -len || sy - len > H) continue;
      const wpx = 0.0025 * kd, b = wpx < 1.6 ? 0 : wpx < 5 ? 1 : 2;
      buckets[b].push(sx, sy - len, sx, sy);
    }
    const al = [0.42, 0.22, 0.1];
    buckets.forEach((B, bi) => {
      if (!B.length) return;
      R.strokeStyle = `rgba(255,255,255,${al[bi]})`; R.lineWidth = bi === 0 ? Math.max(S, 0.6) : bi === 1 ? 3 * S + 1 : 7 * S + 2;
      R.beginPath(); for (let i = 0; i < B.length; i += 4) { R.moveTo(B[i], B[i + 1]); R.lineTo(B[i + 2], B[i + 3]); } R.stroke();
    });
  }

  /**
   * Shade the layers and return the stage canvas. u overrides the defaults: wet (0 dry .. 1 soaked; add about 0.4 at
   * puddle level), rain (the amount given to rain()), amb, floorAmb, lightGain, bloomGain, exposure, vig, calm,
   * pud1 and pud2 ([x, distance from the wall, half width, half depth] of a puddle), drop ([x, distance, time, size]
   * of one drop). prev is the camera half a frame earlier, for motion blur on a moving camera.
   */
  function frame(c, t, u = {}, prev = null) {
    const U = { mode: 0, K: c.K, t, F, gain: 2.5, envC: [0.1, 0.11, 0.14], bld: bldU, bldC, exposure: 1, lift: [0, 0, 0], vig: 0.55, bloomGain: 1, lightGain: 1.35, tubeD: 0.015,
      amb: [0.014, 0.016, 0.03], drop: [0, 0, -9, 0], floorAmb: [0.008, 0.01, 0.016], pud1: [0, 0.9, 6.0, 0.8], pud2: [0, -99, 1, 1], wet: 0.1, rain: 0, calm: 0,
      mT: prev ? [(c.lx - prev.lx) * prev.K, -(c.ly - prev.ly) * prev.K] : [0, 0], mS: prev ? 1 - prev.K / c.K : 0, mR: 0, ...u };
    U.A = [1 / c.K, 0, 0, -1 / c.K]; U.B = [c.lx - W / 2 / c.K, c.ly + (TOP + H / 2) / c.K]; U.lx = c.lx; U.ly = c.ly; U.E = c.E;
    gl.frame(C, U);
    return canvas;
  }
  return { canvas, W, H, cam, tf, toFrame, boxOf, clear, tubes, drawTube, board, transformer, shopfront, paint, stencil, spark, rain, frame, ctx: X };
}
