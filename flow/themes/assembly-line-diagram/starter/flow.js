import { defineFlow } from '/core/flow.js';
import * as A from '/themes/assembly-line-diagram/engine.js';

const { C, R, E } = A;
// A job in three steps as a small factory cut open: one piece of cargo rides the belt, and each station
// starts the moment it lands. Ochre is the raw piece, vermilion the finished one.
const FL = 794, BELT = 640, TOP = BELT - 11;                      // floor line, belt axis, belt surface
const ST = [{ x: 450, at: 0.55 }, { x: 960, at: 1.6 }, { x: 1470, at: 2.8 }];
const DONE = 1.73;                                                // the first stamp lands: ochre turns vermilion
const BUILDING = 'M150 880V340H390V230H510V340H1410V200H1530V340H1770V880Z';
const cam = A.track([[0, [560, 585, 1.4]], [0.8, [600, 585, 1.4]], [1.6, [960, 580, 1.3]], [2.1, [960, 580, 1.3]], [2.8, [1280, 570, 1.22]], [3.5, [960, 540, 1]]]);
const lit = (i, t) => (t >= ST[i].at ? 1 : 0);
const pop = (i, t) => { const u = (t - ST[i].at) / 0.3; return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };

function cargo(x, y, col, colL, squash = 0) {
  const w = 58 * (1 + 0.25 * squash), h = 58 * (1 - 0.3 * squash);
  A.shape(R(x - w / 2, y - h, w, h, 5), col, 2.8);
  A.fillOnly(R(x - w / 2 + 7, y - h + 7, 8, h - 14, 2), colL);
}

function world(t) {
  const run = Math.min(t, 3.6);
  // outside: the ground line, someone for scale
  A.fillOnly(R(-400, 902, 2800, 400), C.paperD); A.line([[-400, 902], [2400, 902]], 3);
  A.worker(46, 902, { s: 1.5, coat: C.teal, cap: C.sun, back: [10, 0], front: [150 + 14 * Math.sin(run * 5), -20], prop: (h) => { A.line([[h[0], h[1]], [h[0], h[1] - 34]], 2); A.shape(`M${h[0]} ${h[1] - 34}l24 7l-24 7Z`, C.red, 1.6); } });
  // the cut-away
  A.shadow(BUILDING, 18, 14);
  A.shell(BUILDING, 40);
  const rooms = [A.room(215, 410, 470, 420, C.teal), A.room(725, 410, 470, 420, C.sun), A.room(1235, 410, 470, 420, C.teal)];

  // 1 HOPPER: goods come down the stack, the gate drops one piece
  A.pipe([[450, 150], [450, 442]], 44, C.sun, C.sunL); A.flange(450, 232, 44, true, C.sunD); A.flange(450, 400, 44, true, C.sunD);
  const gate = A.pulse(t, 0.12, 0.5);
  A.shadow(R(370, 440, 160, 100, 6), 10, 8, C.wallS);
  A.shape(R(370, 440, 160, 100, 6), C.teal, 3); A.shape(R(392, 456, 116, 68, 4), C.wall, 2.4);
  for (const [x, y] of [[420, 520], [452, 520], [484, 520], [436, 492], [468, 492]]) A.shape(R(x - 14, y - 26, 28, 26, 3), C.sun, 2);
  A.shape('M370 540L418 584H482L530 540Z', C.wallD, 3);
  A.group({ x: 418, y: 584, rot: gate * 55 }, () => A.shape(R(0, -4, 32, 8, 2), C.ink, 0));
  A.group({ x: 482, y: 584, rot: -gate * 55 }, () => A.shape(R(-32, -4, 32, 8, 2), C.ink, 0));
  A.worker(585, FL, { s: 1.3, flip: true, cap: C.red, back: [20, 0], front: [60 + 100 * gate, 20] });
  A.lamp(325, rooms[0].y, 470, lit(0, t) > 0);

  // 2 PRESS: two strokes, gears turn while it works
  const stamp = A.pulse(t, 1.62, 0.22) + A.pulse(t, 1.9, 0.22), working = t >= ST[1].at && t < 2.2;
  const turn = (t < ST[1].at ? 0 : Math.min(t, 2.2) - ST[1].at) * 300;
  A.line([[880, 462], [880, FL]], 6); A.line([[1040, 462], [1040, FL]], 6);
  A.shape(R(862, 438, 196, 26, 4), C.wallD, 3);
  A.gline([[960, 464], [960, 474 + 59 * stamp]], 16, C.ink); A.gline([[960, 464], [960, 472 + 59 * stamp]], 9, C.wallS);
  A.shape(R(906, 472 + 59 * stamp, 108, 40, 5), C.steel, 3);
  A.gear(1112, 500, 36, 10, turn); A.gear(1157, 550, 24, 7, -turn * 1.43 + 12, C.red);
  A.gauge(800, 500, 24, working ? 0.6 + 0.2 * Math.sin(t * 30) : lit(1, t) ? 0.35 : 0.08);
  A.worker(826, FL, { s: 1.3, cap: C.sun, back: [10, 0], front: [100 + 60 * stamp, 20 - 40 * stamp] });

  // 3 DISPATCH: the hood lights, the finished piece is weighed, the line out is open
  const end = A.ss(A.seg(t, ST[2].at, 3.4));
  A.pipe([[1470, 500], [1470, 150]], 44, C.red, C.redL); A.flange(1470, 232, 44, true, C.redD); A.flange(1470, 400, 44, true, C.redD);
  A.shape('M1400 546L1436 500H1504L1540 546Z', C.wallD, 3);
  if (lit(2, t)) { A.fillOnly('M1408 546L1388 629H1552L1532 546Z', C.sunL, 0.3); for (let k = 0; k < 3; k++) A.chev(1470, 380 - k * 70 - ((run * 120) % 70), 180, C.redD, 1.1); }
  A.gauge(1620, 500, 26, 0.08 + 0.72 * end + (end > 0 && end < 1 ? 0.06 * Math.sin(t * 40) : 0));
  A.worker(1590, FL, { s: 1.3, flip: true, cap: C.sun, coat: C.cream, back: [20 + 150 * end, 0], front: [30 + 140 * end, 0] });
  A.lamp(1345, rooms[2].y, 470, lit(2, t) > 0);

  // the belt runs through all three rooms and never stops
  for (const x of [300, 640, 770, 1150, 1310, 1650]) A.trestle(x, BELT + 10, FL, 24);
  A.belt([262, BELT], [1668, BELT], 1, run * 6);
  // the cargo: falls from the gate, rides, rests at each station
  const x = A.steps([[0.8, ST[0].x], [ST[1].at, ST[1].x], [2.1, ST[1].x], [ST[2].at, ST[2].x]], t);
  const fall = A.seg(t, 0.3, 0.55), y = A.lerp(584, TOP, fall * fall) - (t > 0.55 ? 10 * A.pulse(t, 0.55, 0.16) : 0);
  if (t >= 0.3) cargo(x, y, t < DONE ? C.sun : C.red, t < DONE ? C.sunL : C.redL, stamp * (t < DONE ? 1 : 0.5));

  // plaques sit on the top edge of their rooms; the number fills when the station starts
  A.plaque(228, 384, 'HOPPER', '받기', { n: 1, on: lit(0, t), pop: pop(0, t), id: 's0' });
  A.plaque(738, 384, 'PRESS', '처리', { n: 2, on: lit(1, t), pop: pop(1, t), id: 's1' });
  A.plaque(1248, 384, 'DISPATCH', '결과', { n: 3, on: lit(2, t), pop: pop(2, t), id: 's2' });
}

defineFlow({
  dur: 4,
  fonts: ['700 34px "Liberation Sans Narrow"', '700 34px "Noto Sans KR"', '700 34px "Noto Sans CJK KR"'],
  draw(g, t, read) {
    const [x, y, z] = cam(t);
    A.begin(g, read);
    A.view({ x, y, z }, () => world(t));
    A.grain();
  },
});
