import { defineFlow } from '/core/flow.js';
import { mulberry } from '/core/lib.js';
import { layer, clear, line, fill, dab, handCircle, W } from '/themes/crayon-book/crayon.js';
import { group, clearGroup, part } from '/themes/crayon-book/rig.js';
import { PAL } from '/themes/crayon-book/pal.js';
import * as B from '/themes/crayon-book/engine.js';

// One job, one turn. A parcel is drawn (받기) and coloured in (처리); then one sweep of watercolour crosses the page
// and the result, written in white wax since the first frame, is suddenly there.
const K = B.K, pr = B.pr;
const WASH = [2.05, 3.3];
const BANDS = [
  { x0: -260, x1: 2180, y0: -140, y1: 470, dir: 1, seed: 1, t0: WASH[0], t1: 3.0 },
  { x0: -260, x1: 2180, y0: 400, y1: 905, dir: -1, seed: 2, t0: 2.35, t1: WASH[1] },
];
// the result, hand-lettered: strokes of each syllable in a unit box
const WORD = { x: 990, y: 300, w: 300, h: 350, gap: 44, strokes: [
  [[[.06, .13], [.5, .12], [.4, .52]], [[.8, .03], [.8, .6]], [[.55, .22], [.8, .22]], [[.55, .4], [.8, .4]], [[.2, .7], [.84, .69], [.84, .81], [.2, .82], [.2, .95], [.9, .94]]],
  [[[.08, .14], [.56, .13], [.48, .5]], [[.32, .56], [.32, .78]], [[.02, .8], [.66, .78]], [[.84, .03], [.84, .98]], [[.84, .46], [1.02, .46]]],
] };

// where the white-wax stars go: anywhere the wash will pass, off the parcel and the word
const STARS = [];
{
  const R = mulberry(4242);
  for (let n = 0; STARS.length < 46 && n < 4000; n++) {
    const x = 50 + R() * 1820, y = 40 + R() * 770, r = R(), big = R() < .45;
    if (x > 250 && x < 800 && y > 250) continue;
    if (x > WORD.x - 70 && x < WORD.x + 2 * WORD.w + WORD.gap + 80 && y > WORD.y - 70 && y < WORD.y + WORD.h + 70) continue;
    if (STARS.some((s) => Math.hypot(s.x - x, s.y - y) < 120)) continue;
    STARS.push({ x, y, big, r: big ? 20 + r * 18 : 7 + r * 5, rot: R() * 1.2, seed: 500 + n });
  }
}

// the parcel: a box drawn the way a child draws one, front face first
const closed = (p) => [...p, p[0]];
const FRONT = closed([[350, 470], [712, 462], [718, 792], [344, 800]]);
const LID = closed([[322, 392], [742, 380], [748, 468], [318, 478]]);
const BAND = closed([[498, 386], [566, 384], [574, 796], [500, 798]]);
const LOOP_L = handCircle(470, 330, 62, 3, 0, 28).map(([x, y]) => [x, 330 + (y - 330) * .72]);
const LOOP_R = handCircle(596, 322, 62, 5, 0, 28).map(([x, y]) => [x, 322 + (y - 322) * .72]);

function parcel(P, t) {
  const face = (poly, col, seed, a, b, c, d, o = {}) => {
    if (t < a) return;
    part(P, poly, { col, p: .9, gap: 10, w: 12, ang: o.ang ?? .55, seed, draw: pr(t, c, d), cross: true, crossP: .55 }, { w: 8, seed: seed + 1, draw: pr(t, a, b) });
  };
  face(FRONT, K.yellow, 20, -.25, .45, 1.1, 1.6);
  face(LID, K.orange, 30, .3, .75, 1.4, 1.78, { ang: .2 });
  face(BAND, K.red, 40, .6, .9, 1.62, 1.9, { ang: 1.2 });
  face(LOOP_L, K.red, 50, .78, 1.02, 1.72, 1.95, { ang: .9 });
  face(LOOP_R, K.red, 60, .86, 1.08, 1.78, 2.0, { ang: .3 });
  // a face, because objects have faces here; a new drawing when the wash arrives
  if (t < 1.9) return;
  const wow = t >= 2.55, ex = wow ? 10 : 0;
  for (const x of [432, 640]) {
    dab(P.l, x + ex, 610, wow ? 17 : 13, { col: K.ink, p: 1, seed: x, gap: 3.5, w: 5 });
    dab(P.l, x + ex + 5, 604, 4, { col: K.white, p: 1, seed: x + 1, gap: 2, w: 3 });
    dab(P.f, x + (x < 500 ? -34 : 34), 668, 20, { col: K.pink, p: .7, seed: x + 2 });
  }
  if (wow) line(P.l, handCircle(628, 700, 20, 9, .1, 20), { w: 7, seed: 71, p: .95 });
  else line(P.l, [[606, 690], [622, 706], [646, 708], [662, 690]], { w: 7, seed: 70, draw: pr(t, 1.9, 2.05) });
}

defineFlow({
  dur: 4,
  fonts: B.FONTS,
  setup() {
    const page = B.makePage();
    const S = { page, wax: layer(), wash: layer(), pk: layer(), pt: layer(), parcel: group() };
    // what does not boil is drawn once: the white wax (stars and the word) and the strip of grass
    page.cam(); page.step(0, 0);
    for (const s of STARS) (s.big ? B.star(S.wax, s.x, s.y, s.r, s.seed, s.rot, { p: .8 }) : dab(S.wax, s.x, s.y, s.r, { col: K.white, p: .8, seed: s.seed, gap: 3, w: 4, over: .5, boil: 0 }));
    WORD.strokes.forEach((syl, i) => syl.forEach((st, k) => {
      const pts = st.map(([u, v]) => [WORD.x + i * (WORD.w + WORD.gap) + u * WORD.w, WORD.y + v * WORD.h]);
      for (const d of [0, 7]) line(S.wax, pts.map(([x, y]) => [x + d, y + d * .6]), { col: K.white, w: 40, p: .82, seed: 300 + i * 20 + k + d, boil: 0, taper: .08, streak: 3 });
    }));
    fill(S.wax, [[-20, 880], [W + 20, 874], [W + 20, 930], [-20, 934]], { col: K.green, p: .85, gap: 9, w: 11, ang: 1.35, seed: 90, over: 9, boil: 0 });
    return S;
  },
  draw(out, t, read, S) {
    const { page } = S, { comp } = page;
    page.cam(); page.step(t);
    for (const L of [S.wash, S.pk, S.pt]) clear(L);
    clearGroup(S.parcel);

    parcel(S.parcel, t);
    for (const b of BANDS) B.washBand(S.wash, b, pr(t, b.t0, b.t1));

    // the top layer holds the glints and the printed words: a glint on each big star as the brush uncovers it (on ones, like the brush)
    for (const s of STARS) {
      if (!s.big) continue;
      const b = BANDS[s.y < 435 ? 0 : 1], u = (s.x - b.x0) / (b.x1 - b.x0), hit = b.t0 + (b.t1 - b.t0) * (b.dir > 0 ? u : 1 - u) * .92 + .12;
      const k = Math.sin(pr(t, hit, hit + .32) * Math.PI);
      if (k <= 0) continue;
      const d = s.r * 1.9 * k;
      line(S.pt, [[s.x - d, s.y], [s.x + d, s.y]], { col: K.yellow, w: 5, p: .95, seed: s.seed, boil: 0 });
      line(S.pt, [[s.x, s.y - d], [s.x, s.y + d]], { col: K.yellow, w: 5, p: .95, seed: s.seed + 1, boil: 0 });
    }

    if (t < 1.35) B.printed(S.pk, S.pt, read, 'take', '받기', pr(t, -.12, .1), { seed: 11 });
    else if (t < 2.85) B.printed(S.pk, S.pt, read, 'work', '처리', pr(t, 1.35, 1.55), { seed: 17 });
    if (t >= 3.05) read('result', '결과', WORD.x, WORD.y, 2 * WORD.w + WORD.gap, WORD.h);

    comp.begin();
    comp.crayon(S.wax.c);
    if (t > WASH[0]) comp.wash(S.wash.c, { color: PAL.wash });
    comp.group(S.parcel);
    if (t < 2.85) comp.knock(S.pk.c);
    if (t < 2.85 || t > WASH[0]) comp.crayon(S.pt.c);
    comp.finish({ vig: .3 });
    page.print(out);
  },
});
