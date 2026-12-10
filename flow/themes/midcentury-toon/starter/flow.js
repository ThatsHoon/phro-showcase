import { defineFlow, W, H } from '/core/flow.js';
import { PAL, FONT, setClock, textures, twos, seg, eo, ss, lerp, arrow, rays, sparkle, paperFinish } from '/themes/midcentury-toon/toon.js';
import { drawOwner } from '/themes/midcentury-toon/chars.js';
import { cam, pop, ground, medallion, label, tint } from '/themes/midcentury-toon/parts.js';

// A job in three steps, told like a 1950s classroom card: the presenter's body is a held drawing and only her
// pointing arm moves, one pose per step; each step stamps on as a numbered medallion, on the beat.
const BEAT = 0.5, FLOOR = 950, CY = 500, R = 116, STOP = 3.5;
const STEPS = [
  { x: 840, at: -0.12, text: '받기', icon: 'box', fill: PAL.mustard },
  { x: 1225, at: 1.2, text: '처리', icon: 'gear', fill: PAL.pink },
  { x: 1610, at: 2.4, text: '결과', icon: 'check', fill: PAL.avocado },
];
// arm poses (front arm, back arm, face), one per step; changed with a single in-between, on twos
const POSES = [
  { F: [0.35, -0.75], B: [1.86, 1.7], face: 'neutral' },
  { F: [-0.25, -0.12], B: [1.86, 1.7], face: 'focus' },
  { F: [-0.9, -1.2], B: [-2.2, -2.0], face: 'happy' },
];
function pose(t) {
  const q = twos(t);
  let a = POSES[0], b = POSES[0], u = 0;
  STEPS.forEach((s, i) => { if (i && q >= s.at - 0.17) { a = POSES[i - 1]; b = POSES[i]; u = eo(seg(q, s.at - 0.17, s.at)); } });
  const mixp = (k) => ({ a1: lerp(a[k][0], b[k][0], u), a2: lerp(a[k][1], b[k][1], u) });
  const blink = [0.7, 1.9, 3.1].some((x) => q > x && q < x + 0.13) ? 1 : 0;
  return { x: 330, y: FLOOR, s: 1.12, dir: 1, view: 'q', face: q >= 3.0 ? 'wink' : u > 0.5 ? b.face : a.face, armF: mixp('F'), armB: mixp('B'), handF: 'point', handB: 'open', blink };
}

defineFlow({
  dur: 4,
  fonts: [`900 60px ${FONT.ko}`, `600 60px ${FONT.slab}`],
  setup() { textures(); },
  draw(g, t, read) {
    const c = Math.min(t, STOP);                      // everything rests for the last half second
    setClock(c);
    g.save();
    cam(g, { cx: W / 2, cy: H / 2, z: lerp(1, 1.035, ss(c / STOP)) });   // the stand camera: a slow push of a few percent
    ground(g, PAL.blueL, FLOOR, { floor: tint(PAL.blue, 0.1), x0: -40, x1: W + 40 });
    // the payoff ornament behind step 3
    const last = STEPS[2], kr = pop(c, last.at + 0.1, 0.3);
    if (kr > 0) rays(g, last.x, CY, 18, (R + 60) * kr, PAL.white, { rot: c * 0.25, alpha: 0.75, r0: R });
    STEPS.forEach((s, i) => {
      if (i) {
        const p = STEPS[i - 1], t0 = s.at - 0.42;
        if (c > t0) arrow(g, [p.x + R + 24, CY - 16], [s.x - R - 30, CY - 16], { u: eo(seg(c, t0, t0 + 0.3)), bob: (c / BEAT + i * 0.5) % 1, bend: -0.3, w: 5, head: 26, fill: PAL.coral, dashedShaft: true, seed: 340 + i });
      }
      medallion(g, s.x, CY, R, pop(c, s.at, 0.26), { n: i + 1, fill: s.fill, icon: s.icon });
      label(g, read, `s${i}`, s.text, s.x, CY + R + 116, pop(c, s.at + 0.22, 0.26), { px: 76, plate: PAL.white, off: [5, 4], seed: 20 + i });
    });
    if (c > last.at + 0.3) {
      const k = pop(c, last.at + 0.3, 0.26);
      sparkle(g, last.x - 196, CY - 150, 30 * k, { fill: PAL.coral, rot: c * 0.6 });
      sparkle(g, last.x + 190, CY - 176, 20 * k, { fill: PAL.ink, rot: -c * 0.6 });
    }
    drawOwner(g, pose(c), c);
    label(g, read, 'title', '세 단계면 끝', 96, 190, pop(c, -0.4, 0.28), { px: 92, align: 'left', plate: PAL.mustard, off: [6, 5], seed: 9 });
    g.restore();
    paperFinish(g, W, H, 1);
  },
});
