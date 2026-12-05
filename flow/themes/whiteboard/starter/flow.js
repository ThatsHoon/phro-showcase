import { defineFlow } from '/core/flow.js';
import { clamp, eio, mulberry } from '/core/lib.js';
import * as B from '/themes/whiteboard/engine.js';

const { INK } = B;
const BOX = [150, 760, 1370].map((x) => ({ x, y: 410, w: 400, h: 320, cx: x + 200 }));
const MID = 570, LABEL_Y = 850, RAIL = 410;
const SLIDES = [[0.55, 1.05, BOX[0].cx, BOX[1].cx], [2.25, 2.75, BOX[1].cx, BOX[2].cx]];

function sheet(cx, cy, lines) {
  const out = [
    B.poly([[cx - 65, cy - 88], [cx + 35, cy - 88], [cx + 65, cy - 58], [cx + 65, cy + 88], [cx - 65, cy + 88], [cx - 65, cy - 92]], { w: 7 }),
    B.poly([[cx + 35, cy - 88], [cx + 35, cy - 58], [cx + 65, cy - 58]], { w: 6 }),
  ];
  for (let i = 0; i < lines; i++) out.push(B.line(cx - 42, cy - 24 + i * 34, cx + 42 - (i === lines - 1 ? 30 : 0), cy - 24 + i * 34, { w: 6 }));
  return out;
}

function checklist(cx, cy) {
  return [-1, 0, 1].flatMap((i) => {
    const y = cy + i * 68;
    return [B.rect(cx - 112, y - 20, 40, 40, { w: 6, over: 3 }), B.line(cx - 46, y, cx + 112 - (i === 1 ? 44 : 0), y, { w: 6 })];
  });
}

function ghosts() {
  const R = mulberry(31), out = [], words = ['ok!', 'x = 4', '회의 3시', 'due fri', 'f(x)', '메모'];
  for (let i = 0; i < 30; i++) {
    const x = R() * 1920, y = R() * 1080, k = R(), o = { color: R() < 0.3 ? '#9fb4d6' : '#9aa0a8', alpha: 0.05 + R() * 0.05, w: 9 };
    if (k < 0.25 && (y < 300 || y > 900)) out.push(...B.text(words[i % words.length], x, y, { h: 54 + R() * 30, ...o }));
    else if (k < 0.5) out.push(B.circle(x, y, 40 + R() * 90, o));
    else if (k < 0.72) out.push(...B.arrow(x, y, x + (R() - 0.5) * 420, y + (R() - 0.5) * 240, o));
    else out.push(B.line(x, y, x + 200 + R() * 420, y + (R() - 0.5) * 70, o));
  }
  return out;
}

function magnet(t) {
  let x = BOX[0].cx, lift = 0;
  for (const [a, b, from, to] of SLIDES) {
    if (t < a) break;
    const u = clamp((t - a) / (b - a));
    x = from + (to - from) * eio(u); lift = Math.sin(Math.PI * u) * 0.6;
  }
  return { x, y: RAIL, lift };
}

function build() {
  const tl = new B.Timeline();
  const stage = new B.Pen('stage', INK.black);
  const black = new B.Pen('black', INK.black, { park: [2200, 1320], len: 340 });
  const blue = new B.Pen('blue', INK.blue, { park: [2100, 1420], len: 340 });
  const orange = new B.Pen('orange', INK.orange, { park: [2350, 1150], len: 340 });
  const board = new B.Board(tl, { W: 1920, H: 1080, ghosts: ghosts() });
  const label = (id, str, i) => board.label(id, B.text(str, BOX[i].cx, LABEL_Y, { h: 84, align: 'center' }));

  tl.draw(stage, board.label('title', B.text('작업 한 건이 지나는 길', 118, 206, { h: 108 })), -30);
  tl.draw(stage, B.line(112, 252, 1180, 246, { w: 11, color: INK.orange }), -30);
  tl.draw(stage, BOX.map((b) => B.rect(b.x, b.y, b.w, b.h, { w: 9 })), -30);
  tl.draw(stage, [sheet(BOX[0].cx, MID + 6, 3), checklist(BOX[1].cx, MID + 6), sheet(BOX[2].cx, MID + 6, 0)], -30);
  tl.draw(stage, label('in', '받기', 0), -30);

  tl.draw(blue, B.arrow(BOX[0].x + 424, MID, BOX[1].x - 24, MID, { w: 10, head: 38 }), 0.2, { by: 0.62 });
  tl.draw(black, label('work', '처리', 1), 0.78, { by: 1.3 });
  [-1, 0, 1].forEach((i, n) => {
    const x = BOX[1].cx - 108, y = MID + 6 + i * 68;
    tl.draw(blue, B.poly([[x, y - 2], [x + 15, y + 15], [x + 46, y - 26]], { w: 9 }), 1.2 + n * 0.25, { by: 1.38 + n * 0.25 });
  });
  tl.draw(blue, B.arrow(BOX[1].x + 424, MID, BOX[2].x - 24, MID, { w: 10, head: 38 }), 2.0, { by: 2.36 });
  tl.draw(black, label('out', '결과', 2), 2.45, { by: 2.98 });
  tl.draw(orange, B.poly([[BOX[2].cx - 44, MID + 14], [BOX[2].cx - 12, MID + 50], [BOX[2].cx + 50, MID - 44]], { w: 13 }), 2.98, { by: 3.2 });
  tl.draw(orange, B.circle(BOX[2].cx, LABEL_Y - 34, 150, { ry: 78, w: 10, a0: -2.5 }), 3.24, { by: 3.58 });
  tl.end();

  const cam = new B.Camera([[0, 960, 540, 1], [4, 966, 546, 1.035, 0, 'l']]);
  board.objs.push({ draw: (g, t, c) => { const m = magnet(t); B.drawMagnet(g, m.x, m.y, c, { r: 40, lift: m.lift }); } });
  board.objs.push({ draw: (g, t, c) => { for (const p of [black, blue, orange]) B.drawMarker(g, p, B.penPose(p, t, cam), c, t); } });
  return { board, cam };
}

defineFlow({
  dur: 4,
  fonts: ['100 60px "Noto Sans KR"', '400 60px "Ink Free"'],
  setup: build,
  draw(g, t, read, { board, cam }) { board.render(g, t, cam, read); },
});
