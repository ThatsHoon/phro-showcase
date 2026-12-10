import { defineFlow, W, H } from '/core/flow.js';
import { mk, drawS, sprite, qcurve, polar, withSeed, rnd, pick, seg, ss, eo, fbm, rgba, INK, INK2, PAPER } from '/themes/watercolor/engine.js';
import { gum, tussock, shrub, farTree, cloud, wattle, COL } from '/themes/watercolor/plants.js';
import * as P from '/themes/watercolor/page.js';

// A job in three steps on one journal page: a tree paints itself, structure before detail. The trunk goes in (받기),
// the limbs branch out (처리), the leaves burst and the fruit lands in the one accent colour (결과). Each stage gets
// a note with a pen leader. The sheet is locked; once finished, things sway.
const GY = 822, TX = 1270, ACCENT = '#c8442a';
const NOTE = { size: 52, w: 600, lead: 126, drop: 4 };

function build() {
  const paper = P.makePaper();
  // washes painted once: two ranges of hills, the ground fading back to paper, grass marks
  const bg = P.layer();
  withSeed(11, () => {
    for (const [col, base, amp, a, off] of [['#a9b9a6', 650, 150, .5, 0], ['#b7b88c', 730, 90, .55, 40]]) {
      const pts = []; for (let x = -40; x <= W + 40; x += 16) pts.push([x, base - amp * (fbm(x / 420 + off) * .8 + fbm(x / 130 + off + 9) * .3)]);
      pts.push([W + 40, GY + 6], [-40, GY + 6]); P.washPoly(bg.c, pts, col, a);
    }
    const g = []; for (let x = -40; x <= W + 40; x += 20) g.push([x, GY + 2 + Math.sin(x / 300) * 2]); g.push([W + 40, H + 40], [-40, H + 40]);
    P.washPoly(bg.c, g, '#d6c592', .5);
    const v = bg.c.createLinearGradient(0, GY, 0, H); v.addColorStop(0, rgba(PAPER, 0)); v.addColorStop(1, rgba(PAPER, .7)); bg.c.fillStyle = v; bg.c.fillRect(0, GY, W, H - GY);
    for (let x = 20; x < W; x += rnd(14, 40)) { const y = rnd(GY + 24, H - 30); for (let k = 0; k < 3; k++) drawS(bg.c, mk(polar(x + k * 4, y, -Math.PI / 2 + rnd(-.4, .4), rnd(10, 22), 2, 4), 2, pick(COL.gold), { prof: 'tip', nb: 0, a: .6 })); }
  });
  const horizon = withSeed(2, () => mk(qcurve(-40, GY, W + 40, GY + 2, -3, 40), 5.2, INK2, { prof: 'even', nb: 5, a: .88, rough: .3 }));
  // the tree, in the order it is painted: wood, leaves, fruit
  const tree = withSeed(31, () => {
    const g = gum(1.5, 1.05), fruit = [];
    g.leaves.forEach((s, i) => { if (i % 11 === 5) { const [x, y] = s.pts[0]; fruit.push(mk(qcurve(x, y + 6, x + 3, y + 9, 0, 3), rnd(15, 19), ACCENT, { prof: 'leaf', nb: 0, a: .95 })); } });
    const S = g.woody.concat(g.leaves, fruit), spr = sprite(S);
    return { ...g, fruit, S, spr, ph: 1.3 };
  });
  // company for the tree, painted in from left to right
  const small = [];
  const put = (x, gen, seed, o = {}) => small.push({ x, y: GY + (o.dy || 0), th: P.thing(gen, seed), sway: o.sway ?? .02, alpha: o.alpha ?? 1 });
  [[330, .7], [520, .55], [760, .6], [1010, .5], [1620, .6]].forEach(([x, sc], i) => put(x, () => farTree(sc, COL.gum), 50 + i, { dy: -34 - (i % 2) * 14, sway: .004, alpha: .55 }));
  [[120, 1.1], [250, .8], [430, 1.2], [640, .9], [830, 1.1], [980, .8], [1450, 1], [1560, 1.2], [1730, .9], [1850, 1.1]].forEach(([x, sc], i) => put(x, () => tussock(sc), 70 + i, { dy: 4 + (i % 3) * 5 }));
  put(700, () => shrub(.9, COL.gum), 91, { sway: .008 }); put(1640, () => wattle(1.3), 92, { sway: .008 }); put(180, () => shrub(.7, COL.mulga), 93, { sway: .008 });
  small.sort((a, b) => a.y - b.y);
  const clouds = [[520, 210, 1.3, 61], [1560, 150, 1.1, 62]].map(([x, y, sc, seed]) => ({ x, y, th: P.thing(() => cloud(sc), seed) }));
  const dab = withSeed(40, () => mk(qcurve(86, 84, 116, 84, 0, 5), 9, ACCENT, { prof: 'even', nb: 3, a: .9 }));
  return { paper, bg, horizon, tree, small, clouds, dab };
}

defineFlow({
  dur: 4,
  fonts: P.FONTS,
  setup: build,
  draw(g, t, read, S) {
    g.drawImage(S.paper, 0, 0);
    P.wipe(g, seg(t, -0.35, 1.3), (c) => c.drawImage(S.bg.cv, 0, 0));
    S.clouds.forEach((cl, i) => P.paint(g, cl.th, cl.x + t * 6, cl.y, seg(t, 1.2 + i * .5, 2.0 + i * .5)));
    P.mistBand(g, 690, 820, .35 * ss(seg(t, .6, 1.6)));
    drawS(g, S.horizon, seg(t, -0.5, 0.9));
    for (const s of S.small) P.paint(g, s.th, s.x, s.y, seg(t, .25 + s.x / W * 1.5, .95 + s.x / W * 1.5), { t, sway: s.sway * ss(seg(t, 1.6, 2.6)), alpha: s.alpha });

    // the tree: trunk and limbs, then the leaves in one burst, then the fruit
    const wood = seg(t, 0.15, 2.3), leaf = seg(t, 2.3, 3.15), fruit = seg(t, 3.0, 3.5), T = S.tree;
    if (fruit >= 1) P.paint(g, T, TX, GY, 1, { t, sway: .006 * ss(seg(t, 3.5, 4.2)) });
    else { P.paint(g, T, TX, GY, wood, { list: T.woody }); P.paint(g, T, TX, GY, leaf, { list: T.leaves }); P.paint(g, T, TX, GY, fruit, { list: T.fruit }); }

    // title and the three notes
    drawS(g, S.dab, seg(t, 0, .5));
    g.font = `400 15px ${P.MONO}`; g.letterSpacing = '3px'; g.fillStyle = rgba(INK, .7 * ss(seg(t, .1, .6))); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText('01 / 01', 128, 90); g.letterSpacing = '0px';
    P.hand(g, read, 'title', '작업 한 건', 82, 132, seg(t, .1, .7), { size: 52, w: 600 });
    P.hand(g, null, null, 'one job, three steps', 86, 184, seg(t, .4, 1.1), { size: 28, font: P.TITLE, w: 'italic 500', a: .7 });
    P.note(g, read, 's0', t, 0.5, TX - 16, GY - 6, 600, 930, '받기', { ...NOTE, bend: -40 });
    P.note(g, read, 's1', t, 1.4, TX + T.fork[0] - 14, GY + T.fork[1], 560, 590, '처리', { ...NOTE, bend: 30 });
    P.note(g, read, 's2', t, 2.6, TX + T.spr.x0 + 90, GY + T.spr.y0 + 170, 560, 350, '결과', { ...NOTE, bend: 30 });
  },
});
