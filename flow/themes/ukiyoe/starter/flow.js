import { defineFlow } from '/core/flow.js';
import { seg, ss, lerp } from '/core/lib.js';
import { W, H, FR, PAL, buildTextures, bokashi, kasumi, carve, rgba } from '/themes/ukiyoe/print.js';
import { mountain, pine, rock, goose } from '/themes/ukiyoe/nature.js';
import { sea } from '/themes/ukiyoe/wave.js';
import * as U from '/themes/ukiyoe/sheet.js';

// A job in three steps, told as one print being made: the key block lands (받기), the colour blocks follow (처리),
// the red block brings the sun and the seal closes the sheet (결과). The camera pushes slowly in from the mount.
const HZ = 612, MT = [1180, HZ - 2, 900, 372];
const ROCK = [[-20, 1060], [-20, 800], [70, 742], [190, 730], [300, 770], [380, 850], [470, 890], [560, 1060]];
const FACETS = [[[70, 742], [190, 730], [230, 900], [120, 1060], [-20, 1060]], [[300, 770], [380, 850], [400, 1060], [250, 1060]]];
const PINE = [230, 760, 1.5, { seed: 5, lean: .95 }];

const VIEW = {
  id: 'starter',
  layers: {
    sky: { g: 1, grain: .07, draw(x) {
      bokashi(x, 0, FR.y0, W, 360, PAL.prus, .95, 0, { rough: 30, seed: 71 });
      const g = x.createLinearGradient(0, HZ, 0, 1042); g.addColorStop(0, '#6f8fae'); g.addColorStop(1, PAL.prus); x.fillStyle = g; x.fillRect(0, HZ, W, 460);
    } },
    dawn: { g: 3, grain: .05, draw(x) {
      bokashi(x, 0, 330, W, HZ, PAL.beniL, 0, .75, { rough: 18, seed: 72 });
      x.fillStyle = PAL.beni; x.beginPath(); x.arc(640, 420, 112, 0, Math.PI * 2); x.fill();
    } },
    peak: { g: 1, grain: .07, draw(x) {
      mountain(x, ...MT, { grad: [[0, PAL.prusD], [.5, PAL.prus], [1, PAL.prusL]], shade: rgba(PAL.prusD, .5), snow: PAL.white, frac: .34, seed: 17 });
    } },
    glow: { g: 3, draw(x) {
      mountain(x, ...MT, { glow: '#e79a86', frac: .34, seed: 17 });
      kasumi(x, 760, HZ - 24, 1300, 40, '#f2e6cf', .95, .9); kasumi(x, 1500, HZ - 70, 760, 30, '#f2e6cf', .9, .9);
    } },
    shore: { g: 2, grain: .05, draw(x) {
      rock(x, ROCK, { fill: '#6a6f67', face: '#4c5a55', facets: FACETS });
      pine(x, PINE[0], PINE[1], PINE[2], { ...PINE[3], lines: false });
    } },
    key: { g: 0, speck: .12, draw(x) {
      mountain(x, ...MT, { lines: true, lw: 3, snowLine: PAL.prusD, frac: .34, seed: 17 });
      x.fillStyle = PAL.sumi; carve(x, [[0, HZ], [W, HZ]], 2, { taper: [0, 0] });
      for (let i = 0; i < 9; i++) { const y = HZ + 40 + i * i * 5.2, n = 3 + i % 3; for (let k = 0; k < n; k++) { const X = 420 + ((i * 397 + k * 613) % 1400), w = 60 + i * 14; carve(x, [[X, y], [X + w * .5, y - 7 - i], [X + w, y]], 2.2, { seed: i * 7 + k }); } }
      x.strokeStyle = PAL.sumi; x.lineWidth = 2.6; x.beginPath(); x.arc(640, 420, 112, 0, Math.PI * 2); x.stroke();
      rock(x, ROCK, { lines: true, facets: FACETS.map((f) => f.slice(0, 3)), seed: 6 });
      pine(x, PINE[0], PINE[1], PINE[2], { ...PINE[3], fills: false, lw: 2.6 });
    } },
  },
  paint(x, t, R) {
    const tq = U.q8(t);
    R.L('sky'); R.L('dawn'); R.L('peak'); R.L('glow');
    R.D(1, (c) => sea(c, tq));
    R.L('shore'); R.L('key');
    R.D(0, (c) => { for (let i = 0; i < 5; i++) goose(c, 300 + tq * 46 + i * 62, 250 + Math.abs(i - 2) * 30 - tq * 5, 1.5, Math.sin(tq * 9 + i)); });
  },
};

// when each block starts to print: key line, blues, greens, reds
const PRINT = [-0.15, 1.15, 1.6, 2.45];
const STEPS = [{ at: 0.3, text: '받기', n: '一' }, { at: 1.45, text: '처리', n: '二' }, { at: 2.75, text: '결과', n: '三' }];

defineFlow({
  dur: 4,
  fonts: U.FONTS,
  setup() { buildTextures(); },
  draw(g, t, read) {
    const u = ss(seg(t, 0, 3.6)), M = U.camMatrix({ cx: lerp(1010, 960, u), cy: lerp(560, 540, u), z: lerp(0.86, 1, u) });
    U.mount(g, M);
    U.sheet(g, M, VIEW, t, (b) => U.printed(t, PRINT[b]), {
      over(c) {
        let last = null;
        STEPS.forEach((s, i) => { last = U.slip(c, read, `s${i}`, 1560 + i * 116, 78, s.text, seg(t, s.at, s.at + .35), { series: s.n, w: 96, size: 60, ssize: 30 }) || last; });
        U.seal(c, '완성', 1792, 370, 84, seg(t, 3.1, 3.4), { seed: 4, rot: .04 });
      },
    });
  },
});
