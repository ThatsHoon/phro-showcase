import { defineFlow } from '/core/flow.js';
import { seg, eio, lerp } from '/core/lib.js';
import * as S from '/themes/silkscreen-poster/silk.js';
import * as P from '/themes/silkscreen-poster/engine.js';

// A job in three steps, as a trail poster printed on camera: the landscape arrives one ink per pull, then the route is
// stamped dash by dash from the hut (받기) over the pass (처리) to the summit (결과), each stop printed into the dark
// band at the foot as it is reached. The sun, the one bright ink besides the route, is pulled last.
const pal = { sky1: '#F6CD7E', sky2: '#EC8F6A', far: '#A58DB0', mid: '#3E7079', near: '#16302F', sun: '#D8432B', glow: '#CDB7CF' };
const ANG = -.08, { AW, AH } = P;
const SUN = [1585, 236, 82], HUT = [352, 800], PASS = [860, 604], TOP = [1330, 372];

// ---------- the print, in print order ----------
const ridge = (pts, rough, seed) => pts.slice(1).flatMap((b, i) => S.ridgeLine(pts[i], b, rough, 3, seed + i).slice(i ? 1 : 0));
const sun = P.sunParts(...SUN);
const cap = S.polyPath([[1330, 378], [1392, 420], [1372, 440], [1350, 424], [1328, 452], [1304, 428], [1280, 444], [1268, 410]]);
const far = S.polyPath([...ridge([[-80, 600], [420, 512], [900, 596]], 44, 3), TOP, ...ridge([[1640, 566], [2000, 500]], 40, 9), [2000, 1000], [-80, 1000]]);
const lit = S.polyPath([[1330, 372], [1560, 512], [1516, 530], [1486, 488], [1452, 520], [1424, 466], [1392, 492], [1366, 438]]);
const mid = S.polyPath([...ridge([[-80, 724], [300, 652], [620, 588], [860, 618], [1180, 704], [1560, 736], [2000, 688]], 30, 21), [2000, 1100], [-80, 1100]]);
const near = (() => {
  const p = S.polyPath([...ridge([[-80, 826], [330, 812], [700, 852], [1200, 838], [2000, 804]], 14, 31), [2000, 1160], [-80, 1160]]);
  [[78, 842, 350, 190], [186, 836, 270, 150], [272, 830, 190, 110], [1716, 826, 300, 160], [1836, 822, 400, 210]].forEach(a => P.pine(p, ...a));
  p.rect(300, 770, 84, 50); p.moveTo(288, 772); p.lineTo(342, 734); p.lineTo(396, 772); p.closePath();        // the hut
  [[430, 196, 1], [520, 164, .8], [596, 214, .7]].forEach(([x, y, s]) => p.addPath(S.polyPath([[x - 24 * s, y - 6 * s], [x - 11 * s, y - 10 * s], [x, y], [x + 11 * s, y - 10 * s], [x + 24 * s, y - 6 * s], [x + 11 * s, y - 5 * s], [x, y + 5 * s], [x - 11 * s, y - 5 * s]])));
  return p;
})();
const PARTS = [
  { pull: 'sky1', ink: 'sky1', path: S.rectPath(-60, -60, AW + 120, AH + 120), knock: sun.knock, cut: cap },
  { pull: 'sky2', ink: 'sky2', path: S.unionPath([S.rectPath(-60, -60, AW + 120, 350), S.bandSteps(-60, AW + 120, 290, 560, 6)]), knock: S.circlePath(SUN[0], SUN[1], SUN[2] + 82), cut: cap },
  { pull: 'far', ink: 'far', path: far, knock: cap },
  { pull: 'lit', ink: 'glow', path: lit, cut: cap, lit: true },
  { pull: 'mid', ink: 'mid', path: mid },
  { pull: 'near', ink: 'near', path: near },
];
const PULLS = { sky1: [-.4, .9], sky2: [.3, .45], far: [.65, .4], lit: [.85, .35], mid: [.95, .38], near: [1.2, .38] };

// ---------- the route and its three stops ----------
const LEG1 = [[388, 792], [520, 742], [690, 694], [790, 646], [842, 616]], LEG2 = [[884, 606], [1000, 598], [1120, 546], [1230, 482], [1300, 424], [1322, 396]];
const N1 = P.dashCount(LEG1), N2 = P.dashCount(LEG2);
const STOPS = [
  { at: 1.6, text: '받기', p: HUT, x: 150 },
  { at: 2.27, text: '처리', p: PASS, x: 760 },
  { at: 2.92, text: '결과', p: [TOP[0], TOP[1] + 4], x: 1370 },
];
const flag = S.unionPath([S.rectPath(1327, 300, 6, 72), S.polyPath([[1333, 300], [1392, 318], [1333, 338]])]);

let T;
const CACHE = new Map();
defineFlow({
  dur: 4,
  fonts: ['900 76px "Noto Sans KR"', '700 84px "Liberation Sans Narrow"'],
  setup() { T = S.makeTextures(P.PAPER); },
  draw(ctx, t, read) {
    // the camera steps back while the layers stack, then stays locked on the full sheet
    const cu = eio(seg(t, 0, 1.5));
    P.cam(ctx, lerp(1050, 960, cu), lerp(474, 540, cu), Math.exp(lerp(Math.log(1.16), 0, cu)));
    const prog = (k) => seg(t, PULLS[k][0], PULLS[k][0] + PULLS[k][1]);
    P.printParts(ctx, PARTS, { pal, T, prog, angle: ANG, seed: 5, cache: CACHE });

    // small stamps: one hit each, a short pull down inside their own box. The pins take no ink-thickness rim: that rim is a
    // clipped fill, and Chrome's GPU canvas does not antialias a clipped 22 px ring the same way on every draw.
    const stamp = (part, color, p, box, seed, sheen = 1) => { if (p > 0) S.ink(ctx, part, { color, reg: P.reg(seed, 1.6), clip: p < 1 ? S.wipeRegion(box, 'down', p, seed, 14, 4) : null, sheen, trap: 1 }); };
    const n1 = Math.floor(N1 * seg(t, 1.9, 2.24) + 1e-6), n2 = Math.floor(N2 * seg(t, 2.55, 2.9) + 1e-6);
    if (n1 > 0) S.ink(ctx, { path: P.dashes(LEG1, n1) }, { color: pal.sun, reg: P.reg(61, 1.6), sheen: 1, trap: 1 });
    if (n2 > 0) S.ink(ctx, { path: P.dashes(LEG2, n2) }, { color: pal.sun, reg: P.reg(67, 1.6), sheen: 1, trap: 1 });
    const text = P.pickInk(pal.near, [pal.sky1, P.PAPER], 4.5);
    STOPS.forEach((s, i) => {
      const [x, y] = s.p;
      stamp({ path: S.ringPath(x, y, 8, 22) }, pal.sun, seg(t, s.at, s.at + .1), [x - 30, y - 30, 60, 60], 70 + i, 0);
      stamp({ path: S.rectPath(s.x, 912, 400, 6) }, pal.sun, seg(t, s.at + .03, s.at + .13), [s.x - 10, 900, 420, 30], 80 + i);
      P.printText(ctx, null, null, `0${i + 1}`, s.x, 1010, seg(t, s.at + .05, s.at + .2), { font: '700 84px "Liberation Sans Narrow"', color: pal.sun, seed: 90 + i });
      P.printText(ctx, read, `s${i}`, s.text, s.x + 104, 1008, seg(t, s.at + .1, s.at + .3), { font: '900 76px "Noto Sans KR"', color: text, track: 6, seed: 95 + i });
    });
    stamp({ path: flag }, pal.sun, seg(t, 2.95, 3.07), [1310, 290, 100, 90], 77);
    stamp({ path: sun.disc }, pal.sun, seg(t, 3.18, 3.45), [SUN[0] - 100, SUN[1] - 100, 200, 200], 79);
    P.finish(ctx, T);

    // the blade and the wet sheen of each full pull
    for (const k of Object.keys(PULLS)) {
      const [a, d] = PULLS[k];
      P.pullBlade(ctx, seg(t, a, a + d), ANG, pal[PARTS.find(q => q.pull === k).ink], { dry: seg(t, a + d, a + d + .6), seed: a * 10 + 3 });
    }
  },
});
