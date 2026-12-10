import { defineFlow } from '/core/flow.js';
import * as D from '/themes/double-exposure/engine.js';

// One job as one fish. It swims in dark; on a shutter click the screen it carries prints into it (받기), lamps come on
// inside it head to tail as items are handled (처리), then the screen inside slides into register with the world and the
// outline loosens to a veil and a warm line (결과). The screen is a placeholder drawn in code; a real flow loads the
// project's own capture with loadImage in setup and passes it to D.print.
const L = 1150, HM = 150, Y = 500;
const hz = (t) => D.lerp(1.1, 0.25, D.ss(D.seg(t, 2.2, 3.3)));
const settle = (t) => D.eo(D.seg(t, 2.3, 3.5));
const headX = (t, ph) => 1380 + 260 * D.eo(D.seg(t, 0, 3.4)) + 9 * Math.sin(2 * ph) * (1 - settle(t));   // two surges per beat
const Q0 = [1200, 640];

defineFlow({
  dur: 4,
  fonts: D.FONTS,
  setup() {
    const screen = D.placeholderScreen(3);
    const anchors = screen.rows.flatMap(([x, y]) => [[x, y], [x + 560, y - 8]]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    return { inside: D.print(screen.canvas, 'inside'), outside: D.print(screen.canvas, 'outside'), grains: D.makeGrain(), tmp: D.scratch(), tmp2: D.scratch(), anchors };
  },
  draw(g, t, read, S) {
    const ph = D.phase(hz, t), O = [headX(t, ph), Y], reg = settle(t), regIn = D.eo(D.seg(t, 2.4, 3.6));
    const fsh = D.fish({ O, L, Hm: HM, ph, amp: 1 - 0.9 * reg, yaw: 1 });
    const Q = [D.lerp(Q0[0] + 0.7 * (O[0] - 1380), O[0], regIn), D.lerp(Q0[1], O[1], regIn)];
    const veil = D.ss(D.seg(t, 3.0, 3.7)), out = D.ss(D.seg(t, 2.9, 3.7));

    D.underwater(g, t, [O[0], 0]);
    if (out > 0) { g.globalAlpha = out; g.drawImage(S.outside, 0, 0); g.globalAlpha = 1; }
    D.shape(g, fsh, 1 - 0.85 * veil);
    D.develop(g, fsh, (c) => {
      D.fill(c, fsh, S.inside, Q);
      D.fillAlpha(c, fsh, S.outside, Q, veil * 0.6, S.tmp2);
    }, D.eio(D.seg(t, 0.15, 1.05)), S.tmp);
    D.rim(g, fsh, 1 - 0.75 * veil);
    // lamps: anchored in the screen's own coordinates, lit head to tail; inside the window only until register
    S.anchors.forEach(([x, y], i) => {
      const lit = t - (0.95 + 1.45 * i / (S.anchors.length - 1));
      if (lit <= 0) return;
      const b = D.throughBody(fsh, Q, x, y);
      if (b.on) D.lamp(g, b.p[0], b.p[1], 46, lit);
      else if (out > 0) { g.globalAlpha = out; D.lamp(g, x, y, 46, lit); g.globalAlpha = 1; }
    });
    if (veil > 0) { g.save(); g.globalAlpha = 0.85 * veil; g.strokeStyle = `rgb(${D.WARM})`; g.lineWidth = 3; g.stroke(fsh.outline); g.restore(); }
    // subtitles in the empty water, one at a time
    const sub = (id, text, en, a, b) => { const k = Math.min(D.seg(t, a, a + 0.15), 1 - D.seg(t, b - 0.15, b)); if (k > 0) D.subtitle(g, read, id, text, 120, 930, k, en); };
    sub('s1', '받기', 'receive', -0.15, 1.45);
    sub('s2', '처리', 'process', 1.45, 3.0);
    sub('s3', '결과', 'result', 3.0, 99);
    D.grade(g, t, S.grains);
  },
});
