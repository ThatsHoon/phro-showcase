import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, ss, eio, lerp } from '/core/lib.js';
import * as K from '/themes/stick-explainer/engine.js';

// A job in three steps as a chain of three people. Each pops up on the line and takes the next one's hand; the two
// arms become one curve, and the job (an envelope, with the accent running under it) travels through the joined arms
// from 받기 to 결과. When it arrives the whole row lifts its hands.
const S = 620, GY = 800, LINE = 850;
const XS = [800, 1180, 1560], TEXT = ['받기', '처리', '결과'];
const APPEAR = [-1, 0.25, 0.85], CLASP = [0.9, 1.5];           // person i appears; link i closes
const RUN = [[1.55, 2.0], [2.08, 2.5]];                       // the job travels along link i
const REACH = [-1, RUN[0][1], RUN[1][1]];                      // when the job is with person i
const LIFT = 2.62;                                            // the turn

const lift = (t, k) => K.popS(t - LIFT - .06 * k, 19, .5);
const P = XS.map((x, i) => ({
  x, y: GY, S, appear: APPEAR[i],
  col: () => K.C.ink,
  fill: (t) => K.mix(K.C.paper, K.C.sig, ss(seg(t, REACH[i] - .05, REACH[i] + .12)) * (i === 0 || t >= REACH[i] - .05 ? 1 : 0)),
  pose: (t) => {
    const p = K.idle(i * 3 + 1, t), u = lift(t, i);
    if (i === 0) { p.la = lerp(p.la, K.UP.la, u); p.lb = lerp(p.lb, K.UP.lb, u); }           // the free arms rise with the chain
    if (i === 2) { p.ra = lerp(p.ra, K.UP.ra, u); p.rb = lerp(p.rb, K.UP.rb, u); }
    p.hy += .018 * K.bell(t, LIFT - .22, LIFT + .02);                                        // a shallow dip before the lift
    return p;
  },
}));
const LINKS = [0, 1].map((k) => ({ a: k, b: k + 1, c: CLASP[k], sag: (t) => lerp(.17, -.06, lift(t, k + .5)), over: [{ t0: RUN[k][0], t1: RUN[k][1] }] }));
const chest = (j) => [j.Sh[0], j.Sh[1] + .1 * j.S];

defineFlow({
  dur: 4,
  fonts: K.FONTS,
  draw(g, t, read) {
    K.paper();
    // pull back from the first person to the whole chain: one case becomes a line
    const u = eio(seg(t, 0.15, 1.6));
    K.cam(lerp(880, 960, u), lerp(590, 540, u), K.lerpZ(1.22, 1, u));

    // the system line: the accent covers the part the job has passed
    const jobX = t < RUN[0][0] ? XS[0] : t < RUN[0][1] ? lerp(XS[0], XS[1], seg(t, ...RUN[0])) : t < RUN[1][0] ? XS[1] : lerp(XS[1], XS[2], seg(t, ...RUN[1]));
    K.ground(XS[0] - 150, XS[2] + 150, LINE, XS[0], jobX);
    XS.forEach((x, i) => { if (t >= APPEAR[i]) K.node(x, LINE, ss(seg(t, REACH[i] - .02, REACH[i] + .1)), K.bell(t, REACH[i] - .02, REACH[i] + .3)); });

    const { J, G } = K.drawGroup(P, LINKS, t);

    // the job: at the first chest, along each joined link, at the last chest
    let pos = chest(J[0]), ang = 0;
    RUN.forEach(([a, b], k) => {
      if (t < a || !G[k]) return;
      if (t < b) { const [q, d] = K.alongLink(G[k][1], ss(seg(t, a, b))); pos = [q[0], q[1] - 26]; ang = d * .5; }
      else { pos = chest(J[k + 1]); ang = 0; }
    });
    K.envelope(pos[0], pos[1], 86, ang);

    // labels under the nodes, in the world
    TEXT.forEach((s, i) => {
      const tin = Math.max(0, APPEAR[i] + .12), e = 1 - Math.pow(1 - seg(t, tin, tin + .4), 3), a = i === 0 ? 1 : e;
      const box = K.text(s, XS[i], LINE + 96 + (i === 0 ? 0 : 18 * (1 - e)), { size: 58, w: 700, font: K.KR, align: 'center', a, col: t >= REACH[i] && i === 2 ? K.C.sig : K.C.ink });
      if (!box || a < .9) return;
      const [x, y] = K.toScreen(box[0], box[1]), w = box[2] * K.CAM.z, h = box[3] * K.CAM.z;
      if (x >= 0 && y >= 0 && x + w <= W && y + h <= H) read(`s${i}`, s, x, y, w, h);
    });

    // the page: left-aligned kicker and the count of hands the job has reached
    K.screen();
    K.text('ONE JOB   ·   THREE HANDS', 124, 132, { size: 22, w: 600, col: K.C.mute, track: 3 });
    const n = REACH.filter((r) => t >= r).length, tn = REACH[n - 1];
    K.text(String(n), 118, 330 + 22 * (1 - Math.min(1, K.popS(t - tn, 17, .5))), { size: 150, w: 600, col: n === 3 ? K.C.sig : K.C.ink, track: -2 });
    K.text('of 3', 220, 330, { size: 44, w: 400, col: K.C.mute });
  },
});
