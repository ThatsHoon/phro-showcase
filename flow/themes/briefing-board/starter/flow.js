import { defineFlow } from '/core/flow.js';
import { setScene, renderScene, sceneTexts, bease, FONTS } from '/themes/briefing-board/board.js';

// A job in three steps on one wall. A blue dimension line measures the job from left to right; the camera rides
// its tip and steps back as it goes, so each new station is framed with the ones before it. The stamp is the result.
const Y = 870, X0 = 330, X1 = 2270, T0 = 0.1, T1 = 2.5;
const bars = (rows) => rows.map(([y, w, color = 'grey']) => ({ rule: true, x: 44, y, w, h: 14, color }));

const scene = {
  board: { w: 2600, h: 1340, ghosts: 60, seed: 5 },
  hand: 0.7,
  tray: [{ x: 640, color: 'graphite' }, { x: 1040, color: 'blue', rot: 1 }, { x: 1440, color: 'red' }, { x: 2080, kind: 'eraser' }],
  cam: {
    // left edge held, right edge opening ahead of the pen: a pull back and sideways
    at(t) {
      const u = bease((t - 0.25) / 3.0, 2, 2.4), z = Math.exp(Math.log(1.22) + (Math.log(0.71) - Math.log(1.22)) * u);
      return { x: 40 - 92 * u + 960 / z, y: 730 - 25 * u, z };
    },
    shakes: [{ t: 3.3, amp: 7, f: 11 }],
  },
  elements: [
    // 받기: the request, a card already pinned when the flow starts
    { type: 'card', xy: [520, 490], w: 470, h: 340, rot: -2.5, z: 12, magnetR: 26,
      lines: bars([[-110, 150, 'red'], [-60, 380], [-14, 330], [32, 360], [78, 210]]), magnets: [[-200, -140, 'red'], [200, -138]] },
    // 처리: a steel ruler, and the units of work clacking on above it
    { type: 'ruler', from: [900, 680], to: [1700, 680], w: 84, z: 14 },
    ...[0, 1, 2, 3, 4].map((i) => ({ type: 'magnet', xy: [1000 + i * 150, 510], r: 46, color: 'blue', z: 20, arrive: { t: 1.0 + i * 0.16, kind: 'snap', d: 0.5 } })),
    // the measure of the whole job
    { type: 'ink', kind: 'dim', from: [X0, Y], to: [X1, Y], color: 'blue', lw: 13, ease: 'linear', t: T0, d: T1 - T0, ext: [[X0, 700, Y + 50], [1300, 760, Y + 50]], extColor: 'grey' },
    { type: 'tag', text: '받기', xy: [400, 1015], size: 76, arrive: { t: 0.3, kind: 'swing' } },
    { type: 'tag', text: '처리', xy: [1170, 1015], size: 76, arrive: { t: 1.2, kind: 'swing' } },
    { type: 'tag', text: '결과', xy: [1960, 1015], size: 76, magnetColor: 'red', arrive: { t: 2.2, kind: 'swing' } },
    // 결과: a leader rises from the end of the measure to the verdict
    { type: 'ink', kind: 'line', points: [[X1, Y - 50], [X1, 760], [2200, 680]], color: 'graphite', lw: 9, arrow: true, t: 2.5, d: 0.35 },
    { type: 'ink', kind: 'line', points: [[1975, 495], [2055, 580], [2215, 405]], color: 'graphite', lw: 24, t: 2.75, d: 0.3 },
    { type: 'ink', kind: 'ring', c: [2090, 495], r: [245, 165], color: 'red', lw: 13, t: 2.95, d: 0.4 },
    { type: 'stamp', text: '완료', xy: [2330, 275], size: 112, rot: -9, t: 3.3 },
  ],
};

defineFlow({
  dur: 4,
  fonts: FONTS,
  setup() { setScene(scene); },
  draw(g, t, read) {
    renderScene(g.canvas, t);
    for (const b of sceneTexts(t)) read(b.id, b.text, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  },
});
