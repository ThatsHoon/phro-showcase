import { defineFlow, W, H } from '/core/flow.js';
import * as K from '/themes/countdown/engine.js';

// One job counted down in real time: screen time = event time, zero at T0. The cells split toward zero, every cell showing
// the same second of the job, and at zero they merge into the one result screen while the clock flips.
// The screens are placeholders drawn in code; a real flow passes the project's own captures (loadImage in setup).
const T0 = 2.6;
const STRIP = [['받기', 'IN'], ['처리', 'RUN'], ['결과', 'OUT']], HANDS = [-1.5, 0];
const G = K.grid(3, 2), SIDE = [1272, 24, 624, 512];
const SRC = {
  inbox: K.placeholder('queue', 1), log: K.placeholder('log', 2, 1.4),
  w1: K.placeholder('work', 3, 1.3), w2: K.placeholder('work', 4, 1.6), w3: K.placeholder('work', 5, 1.1),
  result: K.placeholder('result', 6),
};
const META = {
  inbox: { code: 'CAM 1', name: '요청 큐', en: 'INBOX', sync: 'sync' },
  log: { code: 'CAM 2', name: '작업 로그', en: 'LOG', sync: 'sync' },
  w1: { code: 'CAM 3', name: '작업자 1', en: 'W1', sync: 'sync' },
  w2: { code: 'CAM 4', name: '작업자 2', en: 'W2', sync: 'sync' },
  w3: { code: 'CAM 5', name: '작업자 3', en: 'W3', sync: 'sync' },
  result: { code: 'CAP 6', name: '결과 화면', en: 'RESULT', sync: 'sync' },
};
// layouts land on the clock: T−2 the screen splits, then one standby slot opens every half second
const top = { inbox: G(0, 0), log: G(1, 0), clock: G(2, 0) };
const LAY = [
  { t: 0, cells: { inbox: [24, 24, 1240, 1032], clock: SIDE } },
  { t: T0 - 2.0, cells: { ...top } },
  { t: T0 - 1.5, dur: K.POP, cells: { ...top, w1: G(0, 1) } },
  { t: T0 - 1.0, dur: K.POP, cells: { ...top, w1: G(0, 1), w2: G(1, 1) } },
  { t: T0 - 0.5, dur: K.POP, cells: { ...top, w1: G(0, 1), w2: G(1, 1), w3: G(2, 1) } },
];
const HUD = [24, H - 24 - 270, 700, 270];
const tileOf = (r) => { const c = Math.min(2, Math.floor((r[0] + r[2] / 2) / (W / 3))), rr = r[1] + r[3] / 2 < H / 2 ? 0 : 1; return [c * W / 3, rr * H / 2, W / 3, H / 2]; };
const panel = (g, r) => { g.fillStyle = K.C.panel; g.fillRect(...r); };

defineFlow({
  dur: 4,
  fonts: K.FONTS,
  draw(g, t, read) {
    const M = t - T0;
    g.fillStyle = K.C.bg; g.fillRect(0, 0, W, H);
    if (t < T0) {
      // the split screen before zero: standby slots wait under the cells that will open into them
      const grid = t >= LAY[1].t;
      const slots = grid ? [G(0, 1), G(1, 1), G(2, 1)] : [[1272, 544, 624, 512]];
      const ga = grid ? K.eio(K.seg(t, LAY[1].t, LAY[1].t + K.TR)) : 1;
      slots.forEach((r) => K.standby(g, r, ga));
      for (const c of K.layoutAt(LAY, t)) {
        if (c.id === 'clock') K.clock(g, read, c.r, M, { strip: STRIP, hands: HANDS });
        else K.cell(g, read, c, SRC[c.id], META[c.id], t);
      }
    } else {
      // zero: many into one, the clock slides from its grid cell to the bottom and inverts
      const last = K.layoutAt(LAY, T0 - 1e-3);
      const cells = last.map((c) => ({ r: c.r, tile: tileOf(c.r), src: c.id === 'clock' ? panel : SRC[c.id] }));
      const k = K.manyIntoOne(g, t, T0, cells, SRC.result);
      K.flash(g, t, T0);
      K.plateShade(g);
      if (k >= 1) {
        const s = K.eo(K.seg(t, T0 + K.MERGE, T0 + K.MERGE + 0.25));
        g.save(); g.beginPath(); g.rect(24, 24, 1100 * s, 60); g.clip();
        K.chip(g, null, 24, 24, { ...META.result, sync: true });
        g.restore();
        K.flag(g, read, 'done', [740, 24, W - 764, H - 48], t, T0 + 0.55, '결과 도착', 'DONE · T+0.55');
      }
      const kk = K.eio(K.seg(t, T0 + 0.12, T0 + K.MERGE + 0.1));
      const from = last.find((c) => c.id === 'clock').r;
      K.clock(g, read, from.map((v, i) => K.lerp(v, HUD[i], kk)), M, { strip: STRIP, hands: HANDS, over: true });
    }
  },
});
