import { defineFlow } from '/core/flow.js';
import { seg } from '/core/lib.js';
import * as L from '/themes/living-screencast/engine.js';

// A job in three steps inside an app window. The cursor (the user) presses 실행 once; the mascot (the software) then
// does the work: it lands on a step, walks its top edge with the head of the progress bar, and jumps to the next.
const WIN = { x: 120, y: 84, w: 1680, h: 940 }, SIDE = 300;
const RUN = { x: 1540, y: 206, w: 140, h: 58 };
const ROWS = [
  { text: '받기', land: 0.85, done: 1.35 },
  { text: '처리', land: 1.7, done: 2.3 },
  { text: '결과', land: 2.65, done: 3.1 },
].map((r, i) => ({ ...r, id: `s${i}`, box: { x: 500, y: 330 + i * 226, w: 1180, h: 140 } }));
const trackOf = (b) => ({ x: b.x + 660, y: b.y + b.h / 2 - 7, w: 380, h: 14 });
const head = (r, p) => L.top(r.box, 0, 660 + 380 * p);      // above the head of the bar
const CLICK = 0.42;

const actor = new L.Actor(6);
actor.stand(0, 0.5, L.top(RUN, 0.5), { eyes: (t) => (t < CLICK ? 'd' : 'wide') });
ROWS.forEach((r, i) => {
  const from = i ? head(ROWS[i - 1], 1) : L.top(RUN, 0.5);
  actor.jump(i ? ROWS[i - 1].done : 0.5, r.land, from, head(r, 0), i ? 60 : 22, { big: i === 2 });
  actor.walk(r.land, r.done, head(r, 0), head(r, 1), { ease: (x) => x, eyes: 'r' });
});
actor.jump(3.14, 3.4, head(ROWS[2], 1), head(ROWS[2], 1), 46, { eyes: 'happy' });
actor.stand(3.4, 9, head(ROWS[2], 1), { eyes: 'happy', arms: 'up', still: true });

const cursor = new L.Cursor().show(0, 1.5)
  .move(0, 0, { x: 1330, y: 430 }).move(0.04, 0.38, { x: RUN.x + 96, y: RUN.y + 40 }, 30).click(CLICK)
  .move(0.7, 1.4, { x: 1740, y: 300 }, 20);

const MOVES = [
  { t0: 0.5, d: 0.9, to: [1210, 470, 1.32] },
  { t0: 1.35, d: 0.95, to: [1180, 610, 1.25] },
  { t0: 2.45, d: 0.95, to: [960, 540, 1] },
];

function sidebar(g, s) {
  g.fillStyle = L.C.mute; L.font(g, 700, 13); g.fillText('SESSIONS', s.x + 26, s.y + 44);
  L.panel(g, { x: s.x + 14, y: s.y + 62, w: s.w - 28, h: 44 }, { fill: '#E8E4DA', line: null, r: 8 });
  L.lines(g, s.x + 30, s.y + 79, [150], { color: L.C.mute });
  L.lines(g, s.x + 30, s.y + 132, [170, 120, 190, 140], { gap: 34 });
}

function row(g, read, r, t) {
  const b = r.box, cy = b.y + b.h / 2, on = t >= r.land, p = seg(t, r.land, r.done);
  L.panel(g, b, { fill: on ? L.C.field : L.C.win, line: on && p < 1 ? L.C.ink : L.C.line2, lw: on && p < 1 ? 2 : 1 });
  L.tick(g, b.x + 52, cy, 17, seg(t, r.done, r.done + 0.25));
  g.fillStyle = on ? L.C.ink : L.C.mute; L.font(g, 700, 46); g.textBaseline = 'middle';
  L.text(g, read, r.id, r.text, b.x + 96, cy - 14);
  g.textBaseline = 'alphabetic';
  L.lines(g, b.x + 98, cy + 26, [on ? 260 : 190], { h: 9 });
  L.progress(g, trackOf(b), p);
}

defineFlow({
  dur: 4,
  fonts: ['700 46px "Noto Sans KR"', '500 15px "Noto Sans KR"'],
  draw(g, t, read) {
    const cam = L.camera(MOVES, t, [1250, 380, 1.4]);
    L.view(g, cam);
    L.desktop(g, { app: '작업' });
    const w = L.appWindow(g, WIN, { title: '작업 한 건', side: SIDE });
    sidebar(g, w.side);
    g.fillStyle = L.C.ink; L.font(g, 700, 34); g.fillText('작업 한 건', 500, 248);
    L.button(g, RUN, '실행', { down: cursor.down(t) });
    for (const r of ROWS) row(g, read, r, t);
    for (const r of ROWS) L.dust(g, head(r, 0).x, r.box.y, seg(t, r.land, r.land + 0.4), 5, 6, r.land * 10);
    const m = actor.eval(t);
    if (m) L.mascot(g, m);
    if (t > 3.2) for (const [dx, dy, t0] of [[-84, -60, 3.2], [86, -64, 3.3], [112, -22, 3.4]]) {   // pixel sparks pop one by one and stay
      const k = seg(t, t0, t0 + 0.12); if (k > 0) L.SPARK(g, head(ROWS[2], 1).x + dx, ROWS[2].box.y + dy, 5 * (0.4 + 0.6 * k), '#F2C14E');
    }
    L.drawCursor(g, cursor.eval(t));
    g.restore();
    const ko = Math.min(seg(t, 0.2, 0.35), 1 - seg(t, 1.45, 1.7));
    if (ko > 0) L.keys(g, ['⌘', '↵'], '실행', { op: ko, down: cursor.down(t) === 1, y: (1 - seg(t, 0.2, 0.4)) * 20 });
  },
});
