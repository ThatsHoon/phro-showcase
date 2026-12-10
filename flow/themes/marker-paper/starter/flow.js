import { defineFlow } from '/core/flow.js';
import { line, curve, circle, rect, arrow, hatch } from '/themes/marker-paper/pen.js';
import { makeSheet, drawSheet, T } from '/themes/marker-paper/sheet.js';

// A job in three steps, worked on one sheet the way a marker works a problem: black draws the situation,
// blue marks what came in (the given), red lands last on what comes out, and the last stroke circles it.
const A = 370, B = 960, C = 1550, Y = 450, BASE = 800;
const page = (x, y, w, h, o = {}) => rect(x - w / 2, y - h / 2, w, h, { w: 8, ...o });
const rows = (x, y, w, n, gap, o = {}) => Array.from({ length: n }, (_, i) => line(x - w / 2, y + i * gap, x + w / 2 - (i % 3 === 2 ? w * 0.35 : 0), y + i * gap, { w: 6, bow: 0.004, ...o }));

function build(E) {
  // 받기: a pile of three pages arrives (already on the paper at frame 0)
  E(-0.9, -0.6, page(A + 44, Y - 44, 230, 300));
  E(-0.6, -0.3, page(A + 22, Y - 22, 230, 300));
  E(-0.3, 0, page(A, Y, 230, 300));
  E(0, 0.45, rows(A, Y - 90, 150, 5, 46));
  E(0.5, 0.95, [T('받기', A, BASE, { size: 104, color: 'blue', align: 'center', id: 'in' }), line(A - 120, BASE + 34, A + 120, BASE + 30, { color: 'blue', w: 7 })]);
  // 처리: through a funnel, the rest hatched away
  E(0.95, 1.2, arrow(A + 180, Y, B - 190, Y, { w: 8, via: [(A + B) / 2, Y - 46] }));
  E(1.2, 1.55, [line(B - 150, Y - 150, B + 150, Y - 150, { w: 8, over: 6 }), line(B + 150, Y - 150, B + 34, Y + 30, { w: 8 }), line(B + 34, Y + 30, B + 34, Y + 150, { w: 8 }),
    line(B - 34, Y + 150, B - 34, Y + 30, { w: 8 }), line(B - 34, Y + 30, B - 150, Y - 150, { w: 8 })]);
  E(1.55, 1.9, hatch([[B - 132, Y - 138], [B + 132, Y - 138], [B + 40, Y + 10], [B - 40, Y + 10]], { spacing: 22, w: 5 }));
  E(1.9, 2.2, T('처리', B, BASE, { size: 104, align: 'center', id: 'work' }));
  // 결과: one page comes out; red lands on it last
  E(2.2, 2.42, arrow(B + 190, Y, C - 180, Y, { w: 8, via: [(B + C) / 2, Y - 46] }));
  E(2.42, 2.7, [page(C, Y, 230, 300), ...rows(C, Y - 90, 150, 2, 46)]);
  E(2.7, 2.95, curve([[C - 76, Y + 44], [C - 30, Y + 100], [C + 96, Y - 40]], { color: 'red', w: 13, smooth: 1 }));
  E(2.95, 3.2, T('결과', C, BASE, { size: 104, color: 'red', align: 'center', id: 'out' }));
  E(3.22, 3.5, circle(C, 545, 262, { color: 'red', w: 9, ry: 372, a0: -2.4, lap: 0.3 }));
  // page number, top left, read only when the camera has pulled back
  E(3.0, 3.2, circle(112, 104, 34, { w: 5, a0: -2.6, lap: 0.3 }));
  E(3.2, 3.28, T('1', 112, 124, { size: 52, align: 'center', jit: 0.3 }));
}

let S;
defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Sans KR"'],
  setup() {
    // leaned in on what came in (no text is ever cut by the frame), then pull back to the whole sheet where red lands
    S = makeSheet({ build, seed: 3, keys: [[0, 662, 540, 1.45], [0.8, 662, 540, 1.45], [2.0, 960, 540, 1]] });
  },
  draw(g, t, read) { drawSheet(g, S, t, read); },
});
