import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, mulberry } from '/core/lib.js';
import { mk, draw, drawSeq, blot, TONE } from '/themes/ink-wash/ink.js';
import { makeComp, layerSet } from '/themes/ink-wash/comp.js';
import { ridgeFn, mountainLayer, cun, ripple } from '/themes/ink-wash/land.js';
import { seal } from '/themes/ink-wash/seal.js';
import { inscribe } from '/themes/ink-wash/inscribe.js';

// One job, told by "one stroke is everything": a drop of ink lands on the paper (받기), the brush paints a mountain
// out of it in drawing order (처리), everything holds, and one dry stroke crosses the sheet in four frames. Only after
// it has passed do the rings spread and the seal come down (결과).
const K = 0.5;                                   // the layers and the compositor run at this scale; the frame is printed up
const T = { drop: 0.3, paint: 0.85, painted: 2.15, cut: 2.5, cutEnd: 2.5 + 4 / 30, seal: 3.0 };
const DROP = [470, 772], SHORE = 846;

const A = layerSet(Math.round(W * K), Math.round(H * K));
const out = document.createElement('canvas'); out.width = A.W; out.height = A.H;
const comp = makeComp(out);

// the far ranges, already on the paper at frame 0
const FAR = [
  mountainLayer({ W, H, ridge: ridgeFn([[380, 120, 260], [900, 70, 300], [1650, 150, 240]], 610, 31, 16), depth: 150, tone: .11, rim: .5, mist: .8, seed: 31 }),
  mountainLayer({ W, H, ridge: ridgeFn([[150, 90, 200], [1840, 110, 190]], 690, 47, 14), depth: 130, tone: .17, rim: .6, mist: .7, seed: 47 }),
];
// the near mountain: one loaded stroke for its ridge, a pale body that sinks into mist, texture strokes, moss dots
const ridge = ridgeFn([[1090, 470, 190], [1360, 300, 150], [820, 150, 120]], 800, 5, 12);
const X0 = 640, X1 = 1600;
const BODY = mountainLayer({ W, H, ridge, depth: 380, tone: TONE.dan, rim: .5, mist: .8, seed: 5, xmask: (x) => ss(clamp((x - X0) / 90)) * ss(clamp((X1 - x) / 90)) });
const RIDGE = mk([[DROP[0] + 8, DROP[1] + 2, .5], [560, 781, .55], ...Array.from({ length: 25 }, (_, i) => { const x = lerp(X0 + 20, X1 - 20, i / 24); return [x, ridge(x) - 2, 0.75 + 0.5 * Math.sin(i * 1.7) ** 2]; })],
  { w: 21, tone: TONE.nong, dry: .42, wet: .7, darkDir: [0, -1], side: .8, brWet: true, prof: 'brush', seed: 77 });
const R = mulberry(9);
const FOLDS = Array.from({ length: 6 }, (_, i) => {
  const x = lerp(X0 + 190, X1 - 200, (i + R() * .5) / 6), y = ridge(x) + 20, len = 60 + R() * 70, dx = clamp((ridge(x + 10) - ridge(x - 10)) / 20 * len * .5, -len * .3, len * .3);
  return mk([[x, y], [x + dx * .45, y + len * .5], [x + dx * .8, y + len]], { w: 13 + R() * 8, tone: TONE.zhong, dry: .6, wet: .7, darkDir: [-1, 0], side: .7, brWet: true, body: .3, prof: 'tip', seed: 300 + i });
});
// the decisive stroke: fast and dry, so the paper shows through the bristle tracks
const CUT = mk([[150, SHORE + 16, .7], [520, SHORE + 2, 1.1], [1000, SHORE - 6, 1.05], [1480, SHORE - 2, 1], [1790, SHORE - 12, .75]], { w: 44, tone: TONE.jiao, dry: .6, wet: .25, prof: 'even', fade: .1, nb: 44, seed: 12 });
const SPLAT = Array.from({ length: 16 }, (_, i) => [1700 + R() * 170, SHORE - 60 + R() * 90, 1.5 + R() * 5, R() * 3, .5 + R() * .4, i]);

defineFlow({
  dur: 4,
  fonts: ['600 40px "Noto Serif CJK KR"', 'italic 400 30px "Liberation Serif"'],
  draw(g, t, read) {
    A.clear();
    // a slow push-in on the sheet; nothing else moves the frame
    const z = lerp(1, 1.055, seg(t, 0, 4)), s = z * K, tx = 1000 * (1 - z) * K, ty = 600 * (1 - z) * K;
    A.xf(s, tx, ty);
    const L = A.ink;
    for (const m of FAR) A.cw.drawImage(m, 0, 0);

    // 받기: the drop falls, lands, and spreads wet
    const fall = seg(t, 0, T.drop), land = seg(t, T.drop, T.drop + 0.5);
    if (t < T.drop) blot(A.cd, DROP[0], lerp(-40, DROP[1], fall * fall), 9, .9, 0, 1.5, 3);
    else {
      blot(A.cw, DROP[0], DROP[1], 14 + 20 * eo(land), .22, 0, .85, 3);
      blot(A.cw, DROP[0] - 3, DROP[1] + 1, 8 + 6 * eo(land), .95, 1.1, .8, 4);
      for (let i = 0; i < 2; i++) { const u = seg(t, T.drop + i * 0.22, T.drop + 0.9 + i * 0.22); ripple(L, DROP[0], DROP[1] + 4, 30 + 150 * eo(u), .5 * (1 - u), 20 + i, .2, 2.6); }
    }

    // 처리: the mountain is painted from the drop, left to right; the wash and the folds follow the brush
    const p = ss(seg(t, T.paint, T.painted - 0.35)), front = lerp(X0, X1 + 60, p);
    if (p > 0) {
      for (const c of [A.cw, A.cd]) { c.save(); c.beginPath(); c.rect(X0 - 80, 0, front - X0 + 40, H); c.clip(); }
      // the wash follows the brush with a soft front: full behind it, thinning over the last 280 px
      const ba = ss(seg(t, T.paint, T.paint + 0.5)), solid = Math.max(0, Math.min(W, front - 280));
      A.cw.globalAlpha = ba; A.cw.drawImage(BODY, 0, 0, solid, H, 0, 0, solid, H);
      for (let i = 0; i < 14; i++) { const x = solid + i * 20; if (x >= W) break; A.cw.globalAlpha = ba * (1 - (i + 1) / 15); A.cw.drawImage(BODY, x, 0, 20, H, x, 0, 20, H); }
      A.cw.globalAlpha = 1;
      cun(L, { x0: X0 + 60, x1: X1 - 60, ridge, tone: .3, seed: 5, cun: .9, moss: 1.6 });
      for (const c of [A.cw, A.cd]) c.restore();
      draw(L, RIDGE, p);
      drawSeq(L, FOLDS, seg(t, T.paint + 0.35, T.painted));
    }

    // 결과: the hold, then the stroke; rings, spatter and the seal only after it has passed
    draw(L, CUT, seg(t, T.cut, T.cutEnd));
    if (t > T.cutEnd) {
      const u = seg(t, T.cutEnd, T.cutEnd + 0.25);
      for (const [x, y, r, rot, sq, i] of SPLAT) blot(A.cd, x + 26 * u * (i % 5), y - 10 * u * (i % 3), r, .85 * clamp(u * 3), rot, sq, i);
      for (let i = 0; i < 4; i++) { const v = seg(t, T.cutEnd + i * 0.14, T.cutEnd + 1.25 + i * 0.14); ripple(L, 760 + i * 250, SHORE + 62 + (i % 2) * 34, 30 + 150 * eo(v), .65 * (1 - v * .6), 40 + i, .16, 2.8); }
    }
    const sk = seg(t, T.seal - 0.12, T.seal);
    if (sk > 0) { A.cc.setTransform(K, 0, 0, K, 0, 0); const sz = 92 * (1.25 - .25 * eo(sk)); seal(A.cc, 1642 - sz / 2, 958 - sz / 2, sz, .96 * sk, 5); }

    // inscriptions in the empty paper, in screen space
    const say = (id, text, x, y, size, a) => { const b = inscribe(A, text, x, y, a, { size, k: K }); if (a >= 0.9) read(id, text, b.x, b.y, b.w, b.h); };
    say('in', '받기', 250, 600, 50, seg(t, T.drop + 0.05, T.drop + 0.4));
    say('work', '처리', 1500, 300, 50, seg(t, T.paint + 0.25, T.paint + 0.6));
    say('out', '결과', 1400, 978, 64, seg(t, T.seal - 0.1, T.seal + 0.25));

    const thud = t >= T.cut && t < T.cutEnd + 0.2 ? Math.sin((t - T.cut) * 60) * 3 * (1 - seg(t, T.cut, T.cutEnd + 0.2)) : 0;
    comp(A, null, { bleed: 5 * s, rim: 1, paper: [-tx, -ty, s], shake: [0, thud * K] });
    g.drawImage(out, 0, 0, W, H);
  },
});
