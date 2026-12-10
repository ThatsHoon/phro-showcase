import { defineFlow } from '/core/flow.js';
import * as S from '/themes/sketchnote/engine.js';

// One job on one page of notes. Close on a tray where a yellow card is being marked (받기); the pen leaves the tray
// and the camera rides its tip down the page along one long line, a second pen drawing a gear on the way (처리); the
// line, followed by a yellow thread, lands in a box that gets a banner and a tick (결과); the camera pulls back and the
// last loop goes round the banner, so the finished page reads as a poster.
// Move: ride the pen, one colour as the thread, pull-back poster.

const PATH = S.bez([455, 300], [700, 280], [640, 640], [900, 650], 50).concat(S.bez([900, 650], [1120, 660], [1140, 545], [1282, 548], 40).slice(1));
const GEAR = [900, 650];
const KO = size => `700 ${size}px "Noto Sans CJK KR"`;

function gear(cx, cy, r, t0) {
  const P = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * S.TAU;
    for (const [da, rr] of [[-0.2, r], [-0.13, r * 1.28], [0.13, r * 1.28], [0.2, r], [0.39, r]]) P.push([cx + Math.cos(a + da) * rr, cy + Math.sin(a + da) * rr]);
  }
  S.FILL(P, t0);
  S.MRK([P], { col: S.GRY, w: 12 }, t0 + 0.22, 0.1);
  S.MRK([P, S.shift(P, -7, -8)], { col: S.GRY2, w: 10 }, t0 + 0.28, 0.08);
  S.INK_(P, { closed: true, w: 3, amp: 0.6 }, t0, 0.22);
  const hub = S.ell(cx, cy, r * 0.36, r * 0.36);
  S.FILL(hub, t0 + 0.2);
  return S.INK_(hub, { closed: true, w: 2.6, amp: 0.4 }, t0 + 0.2, 0.08);
}

function setup() {
  S.init();
  // already on the page at frame 0: the tray and the card's outline
  const tray = [[215, 262], [240, 352], [420, 352], [445, 262]];
  const card = S.rrect(262, 205, 136, 96, 10);
  S.FILL(card, -0.6); S.INK_(card, { closed: true, w: 3, amp: 0.8 }, -0.6, 0.12);
  S.FILL([[215, 262], [240, 352], [420, 352], [445, 262]], -0.45);
  S.MRK([tray], { col: S.GRY, w: 12, ang: 0.5 }, -0.4, 0.1);
  S.INK_(tray, { w: 3.2, amp: 0.8 }, -0.45, 0.12);
  S.dropShadow(tray.concat([[215, 262]]), 8, 9, -0.3, 0.08);

  // 받기: the card is marked yellow, the word written under the tray
  S.MRK([S.rrect(262, 205, 136, 60, 10)], { col: S.YEL, w: 14, ang: -0.4 }, 0.0, 0.2);
  S.TXT('받기', 330, 440, 56, { font: KO(56), align: 'center' }, 0.16, 0.4);

  // the long line, ridden by the camera; the yellow thread follows it; a second pen draws the gear on the way
  S.INK_(PATH, { w: 3.2, amp: 1.2 }, 0.62, 1.22);
  S.MST(PATH, { col: S.YEL, w: 12, amp: 1.5 }, 0.8, 1.22);
  S.arrowHead(1282, 548, 0.03, 18, {}, 1.86, 0.06);
  gear(GEAR[0], GEAR[1], 62, 1.05);
  S.TXT('처리', GEAR[0], GEAR[1] + 150, 56, { font: KO(56), align: 'center' }, 1.4, 0.36);

  // the turn: the box, its banner, the tick
  S.box(1295, 410, 380, 300, 1.95, 0.3);
  S.ribbon(1485, 410, 230, 76, '결과', 50, 2.15, { font: KO(50), d: 0.28, td: 0.3 });
  S.INK_([[1400, 560], [1460, 625], [1580, 500]], { w: 6, amp: 0.8, passes: 2 }, 2.62, 0.14);
  S.MST([[1410, 575], [1462, 630], [1580, 512]], { col: S.YEL, w: 16 }, 2.7, 0.12);
  S.sparks(1610, 480, 30, 58, [-1.2, -0.6, 0], 2.82, 0.16);

  // the pull-back: the last loop goes round the banner
  S.MST(S.ell(1485, 412, 190, 62, -2.6, -2.6 + S.TAU * 1.08, 80), { col: S.YELD, w: 5, amp: 2 }, 3.05, 0.4);

  S.camera([
    [0.0, 330, 340, 2.4], [0.6, 360, 320, 2.25],
    [2.0, 1450, 560, 1.9], [2.6, 1470, 565, 1.8],
    [3.45, 950, 520, 0.95], [4.0, 955, 520, 0.95],
  ], { pts: PATH, t0: 0.62, d: 1.22, z: 1.55, from: 0.62, to: 1.84 });
  return {};
}

defineFlow({
  dur: 4,
  fonts: ['700 56px "Noto Sans CJK KR"', '700 50px "Noto Sans CJK KR"'],
  setup,
  draw(g, t, read) {
    S.frame(g, t);
    S.texts(read, t);
  },
});
