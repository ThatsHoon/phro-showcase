// Adapted from Lemo-Opuscar styles/flow-field/demo (MIT): wind.js.
// Changed for the theme: the field is a function handed in (the demo imported its typhoon model), the calm-core fade
// is the caller's `mask`, the ramp is a parameter, and the flow clock (film.js) is here as makeClock.
//
// The streamline engine: thousands of streamlines of the instantaneous field, drawn as engraved ink, with ink strokes
// running along them at the local speed. Flicker-free by construction:
//   * seeds are fixed points of a jittered grid in world units, one grid per level of detail (spacing 1024 … 2);
//   * every line is integrated for a FIXED number of steps (no collision tests, no early stops), so its shape is a continuous
//     function of the field, and the field is a continuous function of t;
//   * near a calm point the step shrinks with the speed, so lines settle into the centre instead of jittering across it;
//   * a level fades in and out with its on-screen spacing (two neighbouring levels always add up to one), each line fades at both ends;
//   * the running strokes are a phase along the line's time-of-flight, compared with one global flow clock Φ(t).
// Nothing is carried from frame to frame: the same t gives the same picture.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function hash3(i, j, k) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

// The one magnitude ramp, engraving ink to vermilion. The first two steps print as plain ink.
export const RAMP_COLS = [[38, 44, 56], [44, 58, 74], [62, 82, 92], [112, 92, 58], [158, 104, 40], [196, 108, 38], [200, 58, 36]];
/** makeRamp([v1..v6]): six thresholds that mean something, lowest first. Returns [{v, col}] for drawLines and the legend. */
export const makeRamp = (th) => RAMP_COLS.map((col, i) => ({ v: i ? th[i - 1] : 0, col }));
export const stepOf = (ramp, v) => { let k = 0; for (let i = 0; i < ramp.length; i++) if (v >= ramp[i].v) k = i; return k; };
export const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const LEVELS = [];
for (let l = 0; l < 10; l++) LEVELS.push(1024 / Math.pow(2, l));

/**
 * field(x, y) returns [u, v, speed] (it may reuse one array).
 * o: { Phi, ramp, spc (target seed spacing px, 36), HL (half length in spacings, 4), aBase, aDash, wBase, wDash,
 *      ppkRef (cam.ppkRef), bright (0..1, how far the ramp lifts off ink), lift, mask(x, y) 0..1, calm (2.5), vref (12) }
 */
export function drawLines(g, cam, field, o) {
  const { project } = cam, ramp = o.ramp;
  const fp = cam.footprint();
  const spc = o.spc ?? 36, HL = o.HL ?? 4, DIV = 7, NS = HL * DIV, calm = o.calm ?? 2.5, vref = o.vref ?? 12;
  const aBase = o.aBase ?? 0.62, aDash = o.aDash ?? 1, ppkRef = o.ppkRef ?? cam.ppkRef;
  const buckets = new Map();
  const bucket = (ci, aq, wq) => { const k = (ci * 64 + aq) * 64 + wq; let b = buckets.get(k); if (!b) { b = { ci, aq, wq, runs: [] }; buckets.set(k, b); } return b; };
  const N = 2 * NS + 1, px = new Float32Array(N), py = new Float32Array(N), pv = new Float32Array(N), tof = new Float32Array(N), ok = new Uint8Array(N), wx = new Float32Array(N), wy = new Float32Array(N);
  let nLines = 0;
  for (let l = 0; l < LEVELS.length; l++) {
    const Sz = LEVELS[l];
    if (Sz * fp.ppkMax * 1.6 < spc * 0.5 || Sz * fp.ppkMin / 1.6 > spc * 2) continue;
    const m = HL * Sz * 1.2;
    const i0 = Math.floor((fp.x0 - m) / Sz), i1 = Math.ceil((fp.x1 + m) / Sz), j0 = Math.floor((fp.y0 - m) / Sz), j1 = Math.ceil((fp.y1 + m) / Sz);
    if ((i1 - i0) * (j1 - j0) > 600000) continue;
    const h = Sz / DIV, P = 1.6 * Sz / 12;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const sx = (i + 0.15 + 0.7 * hash3(i, j, l)) * Sz, sy = (j + 0.15 + 0.7 * hash3(j, i, l + 31)) * Sz;
      const ppk = cam.ppkClamped(sx, sy);
      const sp = Sz * ppk, w = 1 - Math.abs(Math.log2(sp / spc)); if (w <= 0.02) continue;
      const q = project(sx, sy, 0);
      const reach = HL * sp * 3;
      if (q && (q[0] < -reach || q[0] > cam.W + reach || q[1] < -reach || q[1] > cam.H + reach)) continue;
      const zl = (o.lift || 0) * hash3(i + 7, j, l + 3);
      const v0 = field(sx, sy), u0 = v0[0], w0 = v0[1], s0 = v0[2];
      px[NS] = sx; py[NS] = sy; pv[NS] = s0;
      for (let dir = 1; dir >= -1; dir -= 2) {
        let x = sx, y = sy, fu = u0, fv = w0, fs = s0;               // the field at (x, y), kept from the step before
        for (let k = 1; k <= NS; k++) {
          const s1 = fs || 1e-6, hm = h * Math.min(1, s1 / calm);
          let v = field(x + dir * fu / s1 * hm * 0.5, y + dir * fv / s1 * hm * 0.5); const s2 = v[2] || 1e-6;
          x += dir * v[0] / s2 * hm; y += dir * v[1] / s2 * hm;
          v = field(x, y); fu = v[0]; fv = v[1]; fs = v[2];
          const idx = NS + dir * k; px[idx] = x; py[idx] = y; pv[idx] = fs;
        }
      }
      const pace = (a, b) => vref * Math.pow(Math.max(0.5 * (pv[a] + pv[b]), 1) / vref, 0.6);
      tof[NS] = 0;
      for (let k = NS + 1; k < N; k++) tof[k] = tof[k - 1] + Math.hypot(px[k] - px[k - 1], py[k] - py[k - 1]) / pace(k, k - 1);
      for (let k = NS - 1; k >= 0; k--) tof[k] = tof[k + 1] - Math.hypot(px[k] - px[k + 1], py[k] - py[k + 1]) / pace(k, k + 1);
      for (let k = 0; k < N; k++) { const p = project(px[k], py[k], zl); if (p) { wx[k] = p[0]; wy[k] = p[1]; ok[k] = 1; } else ok[k] = 0; }
      nLines++;
      const phase = hash3(i, j, l + 77), wsc = Math.sqrt(clamp(ppk / ppkRef, 0.25, 9));
      const wB = clamp((o.wBase ?? 1) * wsc, 0.35, 6), wD = clamp((o.wDash ?? 2.2) * wsc, 0.6, 9);
      let prevB = null, prevD = null;
      for (let k = 0; k < 2 * NS; k++) {
        if (!ok[k] || !ok[k + 1]) { prevB = prevD = null; continue; }
        const s = (k + 0.5) / (2 * NS), taper = Math.pow(Math.sin(Math.PI * s), 0.8);
        const ci = stepOf(ramp, 0.5 * (pv[k] + pv[k + 1]));
        const a = w * taper * (o.mask ? o.mask(0.5 * (px[k] + px[k + 1]), 0.5 * (py[k] + py[k + 1])) : 1);
        if (a < 0.01) { prevB = prevD = null; continue; }
        const aq = clamp(Math.round(a * aBase * 40), 0, 63);
        if (aq > 0) {
          const wq = clamp(Math.round(wB * 6), 1, 63), b = bucket(ci, aq, wq);
          if (prevB === b) prevB.cur.push(wx[k + 1], wy[k + 1]);
          else { const run = [wx[k], wy[k], wx[k + 1], wy[k + 1]]; b.runs.push(run); b.cur = run; prevB = b; }
        } else prevB = null;
        // running stroke: a comet with a bright head, a phase along the time of flight
        let f = ((0.5 * (tof[k] + tof[k + 1]) - o.Phi) / P + phase) % 1; if (f < 0) f += 1;
        const D = 0.42;
        if (f < D) {
          const e = clamp((D - f) / 0.06, 0, 1), prof = Math.pow(f / D, 1.4) * e * e * (3 - 2 * e);
          const ad = clamp(Math.round(a * prof * aDash * 40), 0, 63);
          if (ad > 0) {
            const wq = clamp(Math.round(wD * (0.55 + 0.45 * f / D) * 6), 1, 63), b = bucket(ci + 8, ad, wq);
            if (prevD === b) prevD.cur.push(wx[k + 1], wy[k + 1]);
            else { const run = [wx[k], wy[k], wx[k + 1], wy[k + 1]]; b.runs.push(run); b.cur = run; prevD = b; }
          } else prevD = null;
        } else prevD = null;
      }
    }
  }
  // base lines first, then the running strokes
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const list = [...buckets.values()].sort((a, b) => (a.ci >= 8) - (b.ci >= 8) || a.aq - b.aq);
  for (const b of list) {
    const ci = b.ci % 8, c = ramp[ci].col, k = ci <= 1 ? 0 : (o.bright ?? 1), ink = [30, 36, 46];
    g.strokeStyle = rgb(ink.map((v, n) => Math.round(v + (c[n] - v) * k)), (b.aq / 40).toFixed(3)); g.lineWidth = b.wq / 6;
    g.beginPath();
    for (const run of b.runs) { g.moveTo(run[0], run[1]); for (let q = 2; q < run.length; q += 2) g.lineTo(run[q], run[q + 1]); }
    g.stroke();
  }
  g.restore();
  return nLines;
}

/** The flow clock: strokes keep about `pxs` px/s on screen whatever the camera's height. Returns phiAt(t). */
export function makeClock(camAt, dur, pxs = 95, vref = 12) {
  const DT = 1 / 30, PHI = []; let s = 0;
  for (let k = 0; k * DT <= dur + 0.1; k++) { PHI.push(s); s += DT * pxs / (camAt(Math.min((k + 0.5) * DT, dur)).ppkRef * vref); }
  return (t) => { const x = clamp(t / DT, 0, PHI.length - 1.001), i = Math.floor(x); return PHI[i] + (PHI[i + 1] - PHI[i]) * (x - i); };
}
