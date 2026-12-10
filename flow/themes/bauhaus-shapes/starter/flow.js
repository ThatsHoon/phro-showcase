import { defineFlow, W, H } from '/core/flow.js';
import * as B from '/themes/bauhaus-shapes/engine.js';

const { P } = B;
// A job in three steps as the snowball: one dot rolls up the slope, gains a ring at each step and draws its
// path; the step's name slides out from under the edge as the ball passes. Circle = what grows, square = what stays.
const SLOPE = B.makeSlope([-400, H], [W, 500]);
const ROLL = B.makeRoll(SLOPE, { s0: 800, s1: 2050, r0: 44, steps: 2, grow: 1.9, endPhase: 1.05 });
const T0 = 0.8, T1 = 3.2, RT = B.rollTimes(ROLL, T0, T1);
const AT = [T0 - 0.15, RT.ring[0], RT.ring[1]];                     // when each step is reached
const STEPS = ['받기', '처리', '결과'].map((text, k) => ({ text, s: ROLL.tick(k) - 40, at: AT[k] }));
const RINGS = () => [P.red, P.blue, P.yel];
const END = SLOPE.on(ROLL.s1, ROLL.Rs(ROLL.s1));
const GRID = [[0, 96, 620, 96, 0], [0, 436, 620, 436, 0.05], [300, 0, 300, 560, 0.1], [-400, H, W, 500, 0.15], [END.x, 150, END.x, 660, 0.2], [1180, END.y, W, END.y, 0.25]];

defineFlow({
  dur: 4,
  fonts: ['700 60px "URW Gothic"', '700 60px "Noto Sans KR"', '700 60px "Noto Sans CJK KR"'],
  draw(ctx, t, read) {
    const g = B.begin(ctx, read);
    // the square that stays: slides along the grid and locks with a small overshoot
    B.rect(B.lerp(-400, -40, B.back(B.seg(t, -0.2, 0.45), 1.2)), 96, 340, 340, P.yel);
    // the slope swings up about its corner
    const up = B.eo(B.seg(t, -0.25, 0.5)), far = [W, B.lerp(H + 60, 500, up)];
    B.poly([[-400, H], far, [W, H + 60]], P.blue);
    B.drawLines(GRID, t, -0.3, 3.15);

    // the counter in the square: each number rises out of its slot when its step is reached
    STEPS.forEach((s, k) => {
      const next = STEPS[k + 1]?.at ?? 99;
      if (t < next) B.rise(String(k + 1), 130, 392, B.eo(B.seg(t, s.at, s.at + 0.28)), { size: 330, weight: 700, align: 'center', track: -6 });
    });
    B.text('STEP', 40, 478, { size: 26, weight: 700, track: 6 });

    // names ride the slope in paper colour, sliding out from under its edge
    STEPS.forEach((s, k) => {
      const p = B.eo(B.seg(t, s.at, s.at + 0.4)); if (p <= 0) return;
      SLOPE.fromEdge(s.s - 20, 400, () => SLOPE.along(s.text, s.s, -84 + (1 - p) * 110, { size: 64, weight: 700, fam: B.KR, col: P.light, track: 3 }, p >= 0.98 ? `s${k}` : null));
    });

    // the dot drops, squashes once, then rolls: point, line, plane
    const s = RT.sAt(t), b = ROLL.at(s);
    if (t >= T0 - 0.1) { B.pathTo(ROLL, b.i); B.ball(ROLL, b, RINGS()); }
    else {
      const k = B.seg(t, 0.2, T0 - 0.1), c = SLOPE.on(ROLL.s0, ROLL.r0), y = B.lerp(c.y - 620, c.y, B.ei(Math.min(1, k / 0.7)));
      const sq = k < 0.7 ? 1 : 1 - 0.2 * Math.sin((k - 0.7) / 0.3 * Math.PI);
      g.save(); g.translate(c.x, y + ROLL.r0); g.rotate(SLOPE.TH); g.scale(1 / sq, sq); B.disc(0, -ROLL.r0, ROLL.r0, P.red); g.restore();
    }
    // the compass mark stays where the finished disc was drawn from
    if (t > T1) B.cross(END.x, END.y, P.ink, 14 * B.back(B.seg(t, T1, T1 + 0.3)), 2);
    B.finish();
  },
});
