import { defineFlow } from '/core/flow.js';
import * as E from '/themes/ipad-sketch/engine.js';

// One job on one page. A sheet is drawn in pencil, seen up close (받기: a coral arrow brings it in); a pale blue block
// colours it back and forth (처리); the turn is a punch-in as the block is re-registered green and ticked in coral; the
// canvas pinches out to the whole page and 결과 is written last on a mustard block. One shadow block stays half done.
// Move: re-register a block, extreme push then pinch out to the whole page.

const CX = 1150, CY = 590, ROT = -0.04;
const at = (x, y) => E.rotP([[CX + x, CY + y]], CX, CY, ROT)[0];
const SHEET = [[-190, -240], [115, -240], [190, -165], [190, 240], [-190, 240]].map(([x, y]) => at(x, y));

function setup() {
  E.init({ scale: 1.5, seed: 4242 });
  // already on the page at frame 0: light construction lines for the sheet and the arrow's path
  E.PEN(SHEET.concat([SHEET[0]]).map(([x, y]) => [x - 6, y + 4]), { layer: 'light', w: 1.6, p: 0.7, smooth: false, ghost: true }, -0.4, 0.1);
  E.PEN([[470, 735], [930, 640]], { layer: 'light', w: 1.2, p: 0.45, ghost: true }, -0.3, 0.1);

  // 받기: the sheet's first line, slow and close, then the rest fast
  let t = E.PEN([SHEET[0], SHEET[1]], { w: 2.8, ta: 0.04, tb: 0.06, smooth: false }, -0.12, 0.72);
  t = E.PEN([SHEET[1], SHEET[2], SHEET[3], SHEET[4], SHEET[0]], { w: 2.7, ta: 0.03, tb: 0.1, smooth: false }, t + 0.02, 0.22);
  t = E.PEN([SHEET[1], at(115, -165), SHEET[2]], { w: 2.0, p: 0.85, smooth: false }, t + 0.02, 0.07);
  [-150, -95, -40, 15, 70].forEach((y, i) => { t = E.PEN([at(-140, y), at(i % 2 ? 60 : 110, y + 2)], { w: 2.0, p: 0.8, ta: 0.1, tb: 0.3 }, t + 0.015, 0.035); });
  t = E.arrow([[470, 735], [700, 700], [930, 640]], { w: 5 }, t + 0.04, 0.24);
  t = E.WRITE('받기', 470, 680, 64, {}, t + 0.04, 0.26).t0 + 0.3;

  // 처리: a pale blue block coloured back and forth over the sheet
  t = E.BLOB(SHEET, E.C.water, { dx: 9, dy: 7, a: 0.9, ang: -0.55, sp: 16 }, 1.5, 0.45);
  E.PEN([[1418, 470], [1370, 505], [1338, 525]], { w: 1.6, p: 0.75, wob: 0.4 }, t + 0.02, 0.06);
  E.WRITE('처리', 1430, 492, 64, {}, t + 0.1, 0.26);

  // the turn: the same block re-registered green, a coral tick, a darker shadow block left half done
  E.BLOB(SHEET, E.C.leaf, { dx: 9, dy: 7, a: 0.92, ang: 0.6, sp: 18, replace: true }, 2.3, 0.26);
  E.PEN([at(-60, 120), at(-10, 180), at(130, 20)], { layer: 'coral', w: 8, ta: 0.1, tb: 0.15, wob: 0.6, smooth: false }, 2.58, 0.12);
  E.BLOB([at(-190, 40), at(190, -60), at(190, 240), at(-190, 240)], E.C.leafDk, { dx: 13, dy: 10, a: 0.42, ang: -0.5, sp: 16, stop: 0.55 }, 2.72, 0.12);

  // 결과, written last on the whole page, on a mustard block with a coral underline
  E.BLOB([[300, 225], [600, 215], [606, 352], [296, 360]], E.C.mustard, { dx: 4, dy: 8, a: 0.85, ang: -0.1, sp: 18 }, 2.95, 0.14);
  E.WRITE('결과', 330, 340, 130, { weight: 700 }, 3.1, 0.28);
  E.PEN([[310, 382], [470, 388], [620, 376]], { layer: 'coral', w: 4.6, ta: 0.08, tb: 0.1 }, 3.42, 0.12);

  E.camera([
    { t: 0.00, x: 1060, y: 470, z: 2.3, r: -2.0, k: 'd' },
    { t: 0.55, x: 1130, y: 480, z: 2.2, r: -1.8, k: 'd' },
    { t: 1.15, x: 1000, y: 590, z: 1.35, r: -1.0, k: 'g' },   // pinch out: it is a sheet
    { t: 2.25, x: 1040, y: 585, z: 1.4, r: -0.8, k: 'd' },
    { t: 2.40, x: 1130, y: 600, z: 1.62, r: -0.8, k: 'p' },   // punch-in on the re-register
    { t: 3.05, x: 960, y: 540, z: 1.0, r: 0, k: 'g' },        // the whole page, level
    { t: 4.00, x: 960, y: 545, z: 1.0, r: 0, k: 'd' },
  ]);
  return {};
}

defineFlow({
  dur: 4,
  fonts: ['500 64px "Noto Sans CJK KR"', '700 130px "Noto Sans CJK KR"'],
  setup,
  draw(g, t, read) {
    E.frame(g, t);
    E.texts(read, t);
  },
});
