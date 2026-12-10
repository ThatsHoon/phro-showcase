import { defineFlow, W, H } from '/core/flow.js';
import { lerp, seg, eio } from '/core/lib.js';
import { hanzi } from '/themes/neon-tubes/lib.js';
import { makeStage, tube, gas, power, chase, BEAT } from '/themes/neon-tubes/engine.js';

// One job on one sign, told by "strike = life": 받기 is already lit, a chaser carries the work along in 16ths while
// 처리 warms from violet to blue, the chaser goes dark for a beat, and the big cold tube of 결과 strikes and lights the wet street.

// Hangul laid by hand on a 10 x 10 grid (y down), as the style lays hanzi: one unit is one bent tube, its strokes joined by painted double-backs.
const G = { han: {
  받: [[[[1.4, 0.7], [1.4, 4.9], [5.0, 4.9], [5.0, 0.7]], [[5.0, 2.8], [1.4, 2.8]]], [[[7.7, 0.3], [7.7, 5.6]], [[7.7, 2.9], [9.5, 2.9]]], [[[8.6, 6.7], [2.0, 6.7], [2.0, 9.4], [8.8, 9.4]]]],
  기: [[[[1.0, 1.6], [5.4, 1.6], [4.6, 5.6], [1.6, 8.8]]], [[[8.1, 0.4], [8.1, 9.6]]]],
  처: [[[[2.3, 0.9], [4.7, 0.9]]], [[[0.9, 2.7], [5.9, 2.7]], [[3.5, 2.7], [2.9, 5.6], [0.9, 8.7]]], [[[3.4, 4.9], [5.9, 8.7]]], [[[8.5, 0.4], [8.5, 9.6]], [[8.5, 4.6], [6.7, 4.6]]]],
  리: [[[[1.0, 1.4], [5.4, 1.4], [5.4, 4.7], [1.2, 4.7], [1.2, 8.1], [5.9, 8.1]]], [[[8.1, 0.4], [8.1, 9.6]]]],
  결: [[[[1.2, 0.9], [5.1, 0.9], [4.1, 3.5], [1.4, 4.9]]], [[[8.1, 0.3], [8.1, 5.5]], [[8.1, 3.9], [6.2, 3.9]]], [[[6.2, 2.0], [8.1, 2.0]]], [[[1.6, 6.5], [8.3, 6.5], [8.3, 8.0], [1.8, 8.0], [1.8, 9.5], [8.7, 9.5]]]],
  과: [[[[1.5, 1.0], [5.9, 1.0], [5.3, 4.3]]], [[[3.6, 4.4], [3.6, 6.7]], [[0.7, 6.7], [6.7, 6.7]]], [[[8.2, 0.4], [8.2, 9.6]], [[8.2, 4.8], [9.7, 4.8]]]],
} };
const word = (str, x0, top, s, gap, name, D) => {
  const tubes = [...str].flatMap((ch, i) => hanzi(G, ch, x0 + i * (s + gap), top, s, { D }));
  return { text: str, tubes: gas(tubes, name), bb: [x0, top - s, x0 + str.length * s + (str.length - 1) * gap, top] };
};

const BOARD = { x0: -2.3, y0: 0.72, x1: 2.3, y1: 2.38, col: '#0a1626', trim: '#24384c' };
const IN = word('받기', -2.02, 2.2, 0.42, 0.07, 'turq', 0.012);
const WORK = word('처리', -2.02, 1.3, 0.42, 0.07, 'argon', 0.012);
const OUT = word('결과', -0.42, 2.12, 1.08, 0.16, 'neon', 0.019);
const NCH = 6;
const CHEV = Array.from({ length: NCH }, (_, i) => { const x = -1.95 + i * 0.24, y = 1.54; return tube([[[x - 0.06, y + 0.1], [x + 0.06, y], [x - 0.06, y - 0.1]]], 'yellow', { D: 0.011, fil: 0.012, ties: false }); });

const T = { chase: 0.5, work: 1.0, hush: 2.0, strike: 2.25, rain: 0.9 };
const SETTLE = 0.33;      // a sign counts as readable once its strike has settled

const stage = makeStage(W, H, { scale: 0.4, top: 0, buildings: [[[-40, -3.6, 2, 4], [0.33, 0.33, 0.35]], [[-3.6, 4.4, 0, 5], [0.24, 0.14, 0.12]], [[4.4, 40, 1, 6], [0.4, 0.46, 0.5]]] });
// a close medium on the small tubes, a pull back to the whole sign for the strike, then down and back until the street doubles it
const camAt = (t) => {
  const a = eio(seg(t, 0.2, 2.1)), b = eio(seg(t, 2.35, 3.5));
  return stage.cam({ x: lerp(lerp(-1.25, 0.0, a), 0.15, b), y: lerp(lerp(1.62, 1.55, a), 0.0, b), k: Math.exp(lerp(lerp(Math.log(640), Math.log(360), a), Math.log(200), b)), eye: lerp(1.6, 0.9, b) });
};

defineFlow({
  dur: 4,
  draw(g, t, read) {
    const c = camAt(t), amt = seg(t, T.rain, T.rain + 1.2);
    stage.clear();
    stage.shopfront(c, 3.3, 0, 6.6, 2.4, 'shutter');
    stage.shopfront(c, -6.6, 0.3, -4.1, 2.4, 'win', [0.3, 0.2, 0.1], 0.5);
    stage.board(c, BOARD);
    stage.transformer(c, 2.78, 1.2);
    stage.tubes(c, IN.tubes, () => power(t, { on: -1, sd: 3 }));
    stage.tubes(c, CHEV, (tb) => power(t, { on: T.chase, sd: 7, gate: t < T.hush ? chase(t, T.chase, CHEV.indexOf(tb), NCH - 1) : t < T.strike ? 0 : 1 }));
    stage.tubes(c, WORK.tubes, () => power(t, { on: T.work, warm: true, sd: 11 }));
    stage.tubes(c, OUT.tubes, (tb) => power(t, { on: T.strike + 0.03 * (tb.bb[0] > 0.6), sd: 5 }));
    const el = OUT.tubes[0].pts[0];
    stage.spark(c, el, t - T.strike, 0.25, 0.035);
    stage.rain(c, t, amt, -8, 8);
    const flash = t >= T.strike && t < T.strike + 0.06;
    g.drawImage(stage.frame(c, t, { wet: lerp(0.3, 1, amt), rain: amt, pud1: [0.2, 1.0, 3.2, 0.9], exposure: flash ? 1.15 : 1, bloomGain: flash ? 1.9 : 1.35, lightGain: 2.3 }), 0, 0, W, H);
    // the words are tubes; report where they are once they have settled
    for (const [id, w, on] of [['in', IN, -1], ['work', WORK, T.work], ['out', OUT, T.strike]]) {
      if (t < on + SETTLE) continue;
      const b = stage.boxOf(c, w.bb, 0.05); read(id, w.text, b.x, b.y, b.w, b.h);
    }
  },
});
