import { defineFlow, W, H } from '/core/flow.js';
import * as D from '/themes/art-deco/deco.js';
import * as T from '/themes/art-deco/type.js';

// A job in three steps as the cutaway of a tower: one light in its own colour rides the centre shaft,
// and each floor unfolds from the point where the light stops. The light ends as the crown.
const CX = W / 2, BASE = 1030, CROWN = 212, SIZE = 72;
const FLOORS = [
  { y: 860, at: 0.7, text: '받기', sub: 'RECEIVE', pad: 300 },
  { y: 625, at: 1.7, text: '처리', sub: 'PROCESS', pad: 190 },
  { y: 395, at: 2.7, text: '결과', sub: 'RESULT', pad: 80 },
];
// the lift: runs, stops a quarter second on each floor, runs on
const RUNS = [[0.1, 0.7, BASE - 20, 860], [0.95, 1.7, 860, 625], [1.95, 2.7, 625, 395], [2.95, 3.4, 395, CROWN]];
function lift(t) {
  let y = RUNS[0][2], v = 0;
  for (const [a, b, y0, y1] of RUNS) if (t >= a) { const u = D.seg(t, a, b); y = D.lerp(y0, y1, D.eio(u)); v = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }
  return { y, v };
}

let back;
defineFlow({
  dur: 4,
  fonts: ['72px "URW Gothic"', '600 24px "URW Gothic"', '72px "Noto Sans KR"', '72px "Noto Sans CJK KR"'],
  setup() {
    // what never changes is drawn once: lacquer ground, tone wedges, the pool of light at the base
    back = document.createElement('canvas'); back.width = W; back.height = H;
    const b = back.getContext('2d');
    D.ground(b, W, H);
    D.sunburst(b, CX, BASE, { rays: 49, a0: Math.PI, a1: D.TAU, r1: 1500, mode: 'wedges', colorA: 'rgba(201,162,75,.07)' });
    D.glow(b, CX, BASE, 620, '#ffcf7a', 0.16);
  },
  draw(g, t, read) {
    const sheen = D.lerp(-0.1, 1.1, D.seg(t, 0, 3.6));
    g.drawImage(back, 0, 0);
    // the rising sun behind the tower: rays grow with the climb
    D.sunburst(g, CX, BASE, { rays: 49, a0: Math.PI, a1: D.TAU, r0: 60, r1: 1500, part: 0.25 + 0.75 * D.eo(D.seg(t, 0, 3.4)), w: 1.6, alpha: 0.55, sheen });
    // the section of the tower draws itself from the ground up
    const up = 0.3 + 0.7 * D.ss(D.seg(t, 0, 2.6));
    for (let i = 0; i < 3; i++) {
      const half = D.stepArchPts(CX, BASE, 1560 - i * 32, 960 - i * 16, { steps: 3 }).slice(0, 24);   // ground to apex
      for (const pts of [half, half.map(([x, y]) => [2 * CX - x, y])]) D.gline(g, pts, { w: i ? 1.8 : 2.8, part: up, sheen: sheen + i * 0.05 });
    }
    D.gline(g, [[120, BASE], [W - 120, BASE]], { w: 2.4, double: 7, sheen });

    const { y, v } = lift(t);
    // the shaft the light leaves behind, then the light itself
    D.gline(g, [[CX, BASE], [CX, y]], { w: 1.6, double: 9, sheen: 0.5 });
    const arrive = D.seg(t, 3.3, 3.6), r = 34 + 30 * D.back(arrive);
    if (v > 0.05) D.speedLines(g, CX, y + 20, -Math.PI / 2, { n: 5, len: 300 * v, spread: 56, w: 3, color: D.C.burgL, alpha: v });
    D.drawShape(g, D.starPts(CX, y, r, 0.24), { color: D.C.burgL, halo: 0.25 + 0.75 * D.eo(arrive), lw: 2 });
    if (arrive > 0) D.gline(g, D.arcPts(CX, 330, 196, Math.PI * 1.5 - Math.PI / 2 * D.eo(arrive), Math.PI * 1.5 + Math.PI / 2 * D.eo(arrive), 48), { w: 2.2, double: 7 });

    FLOORS.forEach((f, i) => {
      const p = D.seg(t, f.at - 0.05, f.at + 0.7);
      if (p <= 0) return;
      D.glow(g, CX, f.y, 420, '#ffcf7a', 0.5 * Math.exp(-Math.max(0, t - f.at) / 0.18));
      T.titleBar(g, f.text, CX, f.y, { p, size: SIZE, sub: f.sub, pad: f.pad, sheen: D.lerp(-0.2, 1.2, D.seg(t, f.at + 0.3, f.at + 0.9)) });
      if (D.ss(D.seg(p, 0.42, 0.85)) >= 0.9) {
        const w = T.measure(g, f.text, SIZE, T.FONTS.title, 6);
        read(`s${i}`, f.text, CX - w / 2, f.y - SIZE * 0.82, w, SIZE * 0.95);
      }
    });
    D.vignette(g, W, H, 0.35);
  },
});
