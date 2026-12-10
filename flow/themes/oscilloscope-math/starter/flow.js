import { defineFlow, W, H } from '/core/flow.js';
import * as O from '/themes/oscilloscope-math/engine.js';

// One job on the scope: a plain sine comes in (받기), circles are hung on its tip one after another, faster and faster,
// and the wave squares up (처리); STOP, the knob dives into the newest corner and the amber cursors measure what is
// left over (결과). Every number on screen is computed from the same sum that draws the picture.
const UV = 160, US = 400, HEAD = 340, OMEGA = 2 * Math.PI;           // 1 V = 160 world units, 1 s = 400, 1 Hz
const BIRTH = [0.3, 0.75, 1.05, 1.27, 1.43, 1.55, 1.64, 1.71];       // one circle, then a few, then too fast to count
const GROW = 0.45, STOP = 2.45, EDGE = 2.0;
const T = { title: [[0, '받기'], [1.5, '처리'], [2.95, '결과']], dive: [2.5, 3.2], cur: 3.15, read: 3.3 };
const TERMS = BIRTH.map((b, i) => ({ r: 4 / (Math.PI * (2 * i + 1)) * UV, w: (2 * i + 1) * OMEGA, ph: 0, b }));

const grow = (k, tau) => O.eo(O.seg(tau, k.b, k.b + GROW));
const at = (tau) => TERMS.map((k) => ({ ...k, g: grow(k, tau) }));
/** The signal in world units (positive = up), each circle weighted by how far it had grown when this instant was written. */
const f = (tau) => TERMS.reduce((s, k) => s + k.r * grow(k, tau) * Math.sin(k.w * tau), 0);
const N = (tau) => TERMS.filter((k) => tau >= k.b).length;

// the corner after the newest rising edge before STOP: its peak, measured once from f
let PEAK = EDGE; for (let u = EDGE; u < EDGE + 0.25; u += 1e-4) if (f(u) > f(PEAK)) PEAK = u;
const OVER = (f(PEAK) / UV - 1) / 2;                                    // overshoot as a share of the 2 V jump
const PX = (tw, tau) => HEAD + (tw - tau) * US;                         // world x of the instant tau when the head is at tw
const CAM0 = { cx: 400, cy: 0, z: 1 }, ZDIVE = 5;
const Pw = [PX(STOP, PEAK), -f(PEAK)];

function formula(S, t, n) {
  const x0 = 56, y = 112, tx = S.tx, flash = n.flash;
  tx.save(); tx.fillStyle = O.C.text; tx.strokeStyle = O.C.text; tx.lineWidth = 1.6; tx.textAlign = 'left';
  tx.font = O.F.serif(40, 400, true); tx.fillText('f(t) =', x0, y);
  let x = x0 + tx.measureText('f(t) = ').width;
  tx.font = O.F.serif(32); tx.textAlign = 'center'; tx.fillText('4', x + 14, y - 22); tx.font = O.F.serif(32, 400, true); tx.fillText('π', x + 14, y + 30);
  tx.beginPath(); tx.moveTo(x, y - 10); tx.lineTo(x + 28, y - 10); tx.stroke(); x += 44;
  tx.font = O.F.serif(64); tx.fillText('Σ', x + 18, y + 12);
  tx.font = O.F.serif(22, 400, true); tx.fillText('k=1', x + 18, y + 44);
  tx.fillStyle = flash > 0 ? O.C.hot : O.C.text; tx.font = O.F.serif(24); tx.fillText(String(n.v), x + 18, y - 44); tx.fillStyle = O.C.text; x += 50;
  tx.font = O.F.serif(32, 400, true); const num = 'sin((2k−1)ωt)', den = '2k−1', w = tx.measureText(num).width;
  tx.fillText(num, x + w / 2, y - 22); tx.fillText(den, x + w / 2, y + 30);
  tx.beginPath(); tx.moveTo(x, y - 10); tx.lineTo(x + w, y - 10); tx.stroke();
  tx.restore();
}

defineFlow({
  dur: 4,
  fonts: O.FONTS,
  setup() { return { S: O.scope() }; },
  draw(g, t, read, { S }) {
    O.begin(S);
    const tw = Math.min(t, STOP), power = O.powerOn(S, O.seg(t, 0, 0.35));
    const u = O.eio(O.seg(t, T.dive[0], T.dive[1]));
    let cam = t < T.dive[0] ? { ...CAM0, z: 1.06 - 0.06 * O.ss(O.seg(t, 0, 2.4)) } : O.flyTo(CAM0, Pw, ZDIVE, [1060, 600], u);
    if (t > T.dive[1]) cam = O.flyTo(O.flyTo(CAM0, Pw, ZDIVE, [1060, 600], 1), Pw, ZDIVE * 1.06, [1060, 600], O.seg(t, T.dive[1], 4));

    if (power > 0) {
      const div = O.graticule(S, cam, { div: 80, alpha: power });
      // the trace, newest at the head, older instants fading a little
      const u0 = Math.max(0, tw - 2.7);
      O.trace(S, cam, (s) => -f(s), u0, tw, (s) => PX(tw, s), { width: 2.4, alpha: power, age: (s) => 0.35 * O.seg(tw - s, 0.6, 2.7) });
      // the chain, its tip, the dashed line carrying the height to the head
      const born = TERMS.map((k) => (t >= k.b ? 1 - O.seg(t, k.b, k.b + GROW) : 0));
      const tip = O.chain(S, cam, at(tw), tw, { born, alpha: power, ghosts: t < STOP ? 8 : 0 });
      const ts = O.w2s(cam, tip[0], tip[1]), hs = O.w2s(cam, HEAD, -f(tw));
      O.beam(S, [ts, hs], { width: 1.3, alpha: 0.55 * power, dash: [7, 7] });
      O.spot(S, hs, { r: 5, alpha: power });
      // a label hangs beside each of the first circles while it grows
      TERMS.slice(1, 2).forEach((k, i) => {
        const a = O.seg(t, k.b, k.b + 0.1) * (1 - O.seg(t, k.b + 0.7, k.b + 0.8));
        if (a > 0) { const J = O.joints(at(tw), tw).map((p) => O.w2s(cam, p[0], p[1]))[i + 1]; O.mono(S, null, null, `×${2 * i + 3} · r = 1/${2 * i + 3}`, J[0] + 26, J[1] - 22, { size: 20, alpha: a }); }
      });

      // the glass: formula, readouts, scales, RUN/STOP
      const n = N(tw), last = TERMS[n - 1];
      formula(S, t, { v: n, flash: last ? 1 - O.seg(t, last.b, last.b + 0.25) : 0 });
      const [tdiv, vdiv] = O.scales(div / 1, { uPerS: US, uPerV: UV });
      O.readouts(S, [['N', String(n)], ['t', `${tw.toFixed(3)} s`], ['f(t)', `${f(tw) >= 0 ? '+' : '−'}${Math.abs(f(tw) / UV).toFixed(3)} V`]], 1500, 52, { alpha: power });
      O.mono(S, null, null, `${tdiv}   ${vdiv}`, 1500, 150, { alpha: power });
      O.mono(S, null, null, t < STOP ? 'RUN' : 'STOP', 1840, 150, { alpha: power, color: t < STOP ? O.C.text : O.C.amber, channel: t < STOP ? 'text' : 'light' });

      // the phase, written by the beam each time it changes
      const ph = T.title.filter(([t0]) => t >= t0).at(-1);
      O.written(S, read, 'phase', ph[1], 58, 262, O.F.kr(56), O.seg(t, ph[0], ph[0] + 0.3));

      // the measurement: two amber cursors at 1 V and at the peak, the difference and its share of the jump
      if (t > T.cur) {
        const pc = O.seg(t, T.cur, T.cur + 0.3), y1 = O.w2s(cam, 0, -UV)[1], yp = O.w2s(cam, 0, -f(PEAK))[1], xp = O.w2s(cam, Pw[0], 0)[0];
        O.hcursor(S, y1, xp - 360, xp + 420, pc); O.hcursor(S, yp, xp - 360, xp + 420, pc);
        if (pc >= 1) O.arrow(S, [xp - 300, y1], [xp - 300, yp], O.seg(t, T.cur + 0.3, T.cur + 0.4));
        O.mono(S, null, null, '1.000 V', xp + 430, y1 + 8, { size: 22, color: O.C.amber, alpha: pc, channel: 'light' });
        O.mono(S, null, null, `${(f(PEAK) / UV).toFixed(3)} V`, xp + 430, yp + 8, { size: 22, color: O.C.amber, alpha: pc, channel: 'light' });
        O.written(S, read, 'over', `넘침 ${(OVER * 100).toFixed(1)}%`, xp - 720, yp - 96, O.F.kr(44), O.seg(t, T.read, T.read + 0.3), { color: O.C.amber, channel: 'light' });
        O.mono(S, read, 'delta', `Δ = ${((f(PEAK) - UV) / UV).toFixed(3)} V`, xp - 720, yp - 44, { size: 26, color: O.C.amber, alpha: O.seg(t, T.read + 0.2, T.read + 0.3), channel: 'light' });
      }
    }
    O.compose(g, S, { power: Math.max(power, 0.001) });
  },
});
