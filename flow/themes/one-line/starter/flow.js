import { defineFlow, W, H } from '/core/flow.js';
import { buildPath, headAt, posAt } from '/themes/one-line/geom.js';
import { prepare, drawLine } from '/themes/one-line/ink.js';
import { makePaper, drawPaper, vignette, makeTooth, drawTooth } from '/themes/one-line/paper.js';
import { camAt, worldToScreen } from '/themes/one-line/cam.js';
import { penShadow } from '/themes/one-line/hands.js';
import { written, FONTS } from '/themes/one-line/words.js';

// A job in three steps as one line that never lifts: it runs in already drawing, becomes an envelope (받기), coils
// three times (처리), then draws a tick and closes a ring around it in the one accent (결과). The view pulls back
// the whole way, so the end shows that the three were one line.
const VOICE = { w: 4.4, a: 0.95 };
// the coil: a line that loops at the top, like a written "lll"
const coil = (x0, base, r, v, turns) => {
  let d = '';
  for (let i = 0, n = turns * 48; i <= n; i++) { const th = i / 48 * Math.PI * 2; d += `${i ? 'L' : 'M'}${(x0 + v * th + r * Math.sin(th)).toFixed(1)},${(base - r * (1 - Math.cos(th))).toFixed(1)} `; }
  return d;
};
// a ring as a polyline: from angle a0 (degrees), counter-clockwise on screen, a little more than once round
const ring = (cx, cy, r, a0, sweep) => {
  let d = '';
  for (let a = 0; a <= sweep; a += 3) { const th = (a0 - a) * Math.PI / 180; d += `L${(cx + r * Math.cos(th)).toFixed(1)},${(cy + r * Math.sin(th)).toFixed(1)} `; }
  return d;
};
const SEGS = [
  // an envelope is drawn in one stroke from its top left corner to its top right one
  { id: 'in', style: VOICE, t: [-0.5, 1.15], slowK: 1.2, parts: [{ d: 'M-1240,-40 C-1080,-150 -930,-40 -770,-110 L-770,90 L-470,90 L-470,-110 L-770,-110 L-620,14 L-470,-110' }] },
  { id: 'work', style: VOICE, t: [1.15, 2.4], slowK: 0.6, parts: [{ d: coil(-205, 90, 84, 21, 3) }, { d: 'M360,60 C420,20 480,-50 548,-18' }] },
  // the tick first; its long stroke runs on into the ring, which closes where it began. The accent is this stretch only.
  { id: 'out', style: VOICE, t: [2.4, 3.5], slowK: 1.6, accent: [0, 1], parts: [{ d: `M548,-18 L604,52 ${ring(620, -10, 150, -40, 366)}` }] },
];
const LABELS = [{ text: '받기', x: -620, at: 1.0 }, { text: '처리', x: 5, at: 2.15 }, { text: '결과', x: 620, at: 3.3 }];
const LABEL_Y = 232, LABEL_SIZE = 66;
// composed frames, no follow: a pull-back that keeps everything already drawn in view
const CAM = [
  { t: 0, x: -520, y: 20, z: 2.0, r: 0, f: 0 },
  { t: 1.1, x: -400, y: 30, z: 1.75, r: 0, f: 0 },
  { t: 2.3, x: -150, y: 36, z: 1.3, r: 0, f: 0 },
  { t: 3.5, x: 0, y: 40, z: 1.02, r: 0, f: 0 },
];

let P, paper, tooth;
defineFlow({
  dur: 4,
  fonts: FONTS,
  setup() { P = prepare(buildPath(SEGS)); paper = makePaper(); tooth = makeTooth(); },
  draw(g, t, read) {
    const cam = camAt(P, CAM, t, W, H), M = worldToScreen(cam, W, H), head = headAt(P, t);
    drawPaper(g, paper, cam, W, H);
    drawLine(g, P, head, M, cam.k);
    drawTooth(g, tooth, cam, W, H);
    vignette(g, W, H);
    for (const [i, l] of LABELS.entries()) {
      const [x, y] = M(l.x, LABEL_Y);
      written(g, l.text, x, y, { size: LABEL_SIZE * cam.k, t0: l.at, t, read, id: `s${i}` });
    }
    // the pen is only its shadow; it lifts away once the ring is closed
    penShadow(g, M(...posAt(P, head)), [0.56, 0.83], cam.k, { lift: Math.max(0, (t - 3.5) / 0.5) * 0.6 });
  },
});
