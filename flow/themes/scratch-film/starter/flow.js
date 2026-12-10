import { defineFlow } from '/core/flow.js';
import * as F from '/themes/scratch-film/engine.js';
const { W, H, CREAM, BLUE, YEL, TEAL, lerp, seg, eo, eio, rs, scratch, dye, hatch, glow, disc, ringPts, partial } = F;

// A job in three steps, as one line cut by one needle: it starts as a tangle (받기), runs straight past a row of
// lights that switch on one by one (처리), and closes into a disc that fills with hatched light (결과).
const T_A = 1.0, T_B = 2.2, T_C = 2.9;                      // the tip leaves the tangle, the row, closes the disc
const MID = 540, SUN = [1520, 500, 172];

// the tangle: a seeded scribble that enters on the left and leaves on the line
const TANGLE = (() => {
  const q = F.rng(11), P = [[120, MID + 30]];
  for (let i = 0; i < 15; i++) P.push([190 + q() * 380, 320 + q() * 400]);
  P.push([560, MID + 40], [640, MID]);
  return F.spline(P, 10);
})();
const ROW = (() => { const P = []; for (let x = 640; x <= 1300; x += 30) P.push([x, MID + 12 * Math.sin((x - 640) * .019)]); return P; })();
const RING = [[1300, MID + 5], [1330, MID - 10]].concat(ringPts(SUN[0], SUN[1], SUN[2], SUN[2], 48, Math.PI, Math.PI * 3.06));
const LIGHTS = Array.from({ length: 8 }, (_, i) => ({ x: 690 + i * 80, y: MID + 96, at: T_A + (T_B - T_A) * (i + .6) / 8.4 }));
const LABELS = [['s0', '받기', 300, .35], ['s1', '처리', 852, T_A + .25], ['s2', '결과', 1444, T_C + .12]];

defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Sans KR"'],
  draw(ctx, t, read) {
    const { dn, tq } = F.begin(t);
    F.stars(dn, 300, .55, 8);
    F.screenSnow(21, 70, -26, 9, tq, { a: .3, sz: 1.2 });

    const pA = lerp(.05, 1, Math.pow(seg(tq, 0, T_A), .85)), pB = seg(tq, T_A, T_B), pC = eio(seg(tq, T_B, T_C));
    const fill = eo(seg(tq, T_C, T_C + .45));

    // dye first, the cuts on top: teal swept through the tangle, blue thrown down by each light, yellow in the disc
    rs(40 + dn * 3);
    const dA = seg(tq, .5, 1.5);
    if (dA > 0) dye(partial(TANGLE, dA), { col: TEAL, w: 34, n: 7, a: .5 });
    if (fill > 0) {
      const top = SUN[1] + SUN[2] - 2 * SUN[2] * fill;
      glow(SUN[0], SUN[1], SUN[2] * 3, 'rgba(255,200,28,1)', .22 * fill);
      hatch(ringPts(SUN[0], SUN[1], SUN[2], SUN[2], 40).map(([x, y]) => [x, Math.max(y, top)]), YEL, { gap: 6, a: .85, ang: .5, lw: [1.6, 3.8] });
      hatch(ringPts(SUN[0] - 44, SUN[1] - 36, 92, 92, 24).map(([x, y]) => [x, Math.max(y, top)]), CREAM, { gap: 8, a: .4 * fill, ang: -.6, lw: [1, 2.4], passes: 1 });
    }

    // the one line
    rs(70 + dn * 7);
    const a = partial(TANGLE, pA); scratch(a, { w: 4.2, tail: false });
    let tip = a[a.length - 1];
    if (pB > 0) { const b = partial(ROW, pB); scratch(b, { w: 4.6, tail: false }); tip = b[b.length - 1]; }
    if (pC > 0) { const c = partial(RING, pC); scratch(c, { w: 5.5, tail: pC >= 1 }); tip = c[c.length - 1]; }

    // lights on, one by one: a hanger and a ring are cut as the tip passes, then the light blooms
    LIGHTS.forEach((l, i) => {
      const cutp = seg(tq, l.at - .14, l.at), on = eo(seg(tq, l.at, l.at + .18)), bloom = 1 + .5 * (1 - seg(tq, l.at, l.at + .3)) * (on > 0);
      if (cutp <= 0) return;
      rs(200 + i * 13 + dn);
      scratch([[l.x, MID + 8], [l.x + 1, lerp(MID + 8, l.y - 20, cutp)]], { w: 2.4, tail: false, passes: 1 });
      if (cutp >= 1) scratch(ringPts(l.x, l.y, 19, 19, 16), { w: 2.6, tail: false });
      if (on > 0) {
        dye([[l.x, l.y + 26], [l.x + 3, l.y + 26 + 86 * on]], { col: BLUE, w: 20, n: 5, a: .5 * on });
        glow(l.x, l.y, 74 * bloom, 'rgba(47,134,255,1)', .6 * on);
        hatch(ringPts(l.x, l.y, 17, 17, 14), BLUE, { gap: 4, a: .9 * on, lw: [1.2, 2.6] });
        disc(l.x, l.y, 6.5 * bloom, CREAM, .95 * on);
      }
    });

    // the result settles: small crossed cuts thrown around the disc
    [[-250, -150], [236, -196], [262, 110], [-226, 170]].forEach(([dx, dy], i) => {
      const p = eo(seg(tq, T_C + .2 + i * .1, T_C + .4 + i * .1)); if (p <= 0) return;
      rs(400 + i + dn); const x = SUN[0] + dx, y = SUN[1] + dy, r = (13 + 5 * (i % 2)) * p * (1 + .2 * Math.sin(dn * .9 + i));
      scratch([[x - r, y], [x + r, y]], { w: 2, tail: false, passes: 1, col: YEL }); scratch([[x, y - r], [x, y + r]], { w: 2, tail: false, passes: 1, col: YEL });
    });

    if (tq < T_C) F.tipSpark(tip[0], tip[1], dn, 46);

    LABELS.forEach(([id, text, x, at]) => F.cut(read, id, text, x, 792, seg(tq, at, at + .3), dn, { px: 64 }));
    F.end(ctx, t);
  },
});
