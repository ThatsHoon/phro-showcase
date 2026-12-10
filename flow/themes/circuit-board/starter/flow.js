import { defineFlow, W, H } from '/core/flow.js';
import { clamp, mulberry } from '/core/lib.js';
import { Board, setSize, camFor, toScreen } from '/themes/circuit-board/render.js';
import { measure, at } from '/themes/circuit-board/geo.js';
import { chip, box } from '/themes/circuit-board/parts.js';
import { makePost } from '/themes/circuit-board/post.js';
import { PAL } from '/themes/circuit-board/palette.js';

// A job in three steps, as one trace through three parts. The light on the copper is the job.
const Y = 300, X0 = -400, X1 = 1900;
const STEPS = [{ x: 220, text: '받기', at: 0.9 }, { x: 600, text: '처리', at: 1.9 }, { x: 980, text: '결과', at: 2.9 }];

const world = (() => {
  const TRACES = [{ id: 'main', pts: [[X0, Y], [X1, Y]], w: 12 }], PADS = [], SILK = [], KEEP = [], VIAS = [];
  for (const k of [-2, -1, 1, 2]) TRACES.push({ id: 'idle' + k, pts: [[X0, Y + k * 34 + Math.sign(k) * 170], [X1, Y + k * 34 + Math.sign(k) * 170]], w: 3 });
  for (const s of STEPS) {
    const c = chip([s.x, Y], 54, 16, 44, { sw: 1.6 });
    PADS.push(...c.pads); SILK.push(...c.silk); KEEP.push(...c.keep);
    SILK.push({ pts: box(s.x - 78, Y - 150, s.x + 78, Y - 78), w: 1.4 });
  }
  const rnd = mulberry(7);
  for (let x = X0 + 60; x < X1; x += 90 + Math.floor(rnd() * 70)) for (const y of [Y + 330, Y - 330]) {
    const c = chip([x, y], 12, 5, 8, { sw: 0.9 }); PADS.push(...c.pads); SILK.push(...c.silk); KEEP.push(...c.keep);
    VIAS.push([x + 30, y + (y > Y ? -34 : 34), 3, 1.2]);
  }
  for (const t of TRACES) t.m = measure(t.pts);
  return { BOARD: { x0: X0 - 400, y0: Y - 700, x1: X1 + 400, y1: Y + 700, r: 12, inset: 3 }, CLR: 3, VIA_R: 2.6, TRACES, PADS, SILK, KEEP, VIAS, DESIG: [], LABELS: [] };
})();
const MAIN = world.TRACES[0];

setSize(W, H);
let board, post;
// the head of the light: it stops in each part for a beat, then runs on
const headX = (t) => {
  let x = X0;
  const stops = [[0.2, X0], ...STEPS.flatMap((s) => [[s.at, s.x], [s.at + 0.45, s.x]]), [3.7, X1]];
  for (let i = 1; i < stops.length; i++) {
    const [t0, x0] = stops[i - 1], [t1, x1] = stops[i];
    if (t >= t0) { const u = clamp((t - t0) / (t1 - t0)); x = x0 + (x1 - x0) * (u * u * (3 - 2 * u)); }
  }
  return x;
};

defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Sans KR"'],
  setup(g) { board = new Board(g.canvas, world, { unit: 2 }); post = makePost(W, H); },
  draw(g, t, read) {
    const hx = headX(t), s = hx - X0;
    // the camera rises while it follows: both ends are in frame by the end
    const z = Math.exp(Math.log(2.1) + (Math.log(1.28) - Math.log(2.1)) * clamp(t / 3.4) ** 1.4);
    const cam = camFor([Math.min(hx + 120, 720), Y - 20], [W * 0.5, H * 0.52], z);
    const sc = { t, labels: {}, ac: [], glow: [], flashes: [], dc: [{ trace: MAIN, head: s, a: 0.95, decay: 700, floor: 0.55, v: 200, maxPx: 54, minPx: 6 }] };
    for (const st of STEPS) {
      const dt = t - st.at;
      if (dt > 0) sc.flashes.push({ p: [st.x, Y], r: 26, a: 0.28 + 0.72 * Math.exp(-dt / 0.14) });
    }
    sc.after = (ctx, M) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = `700 ${Math.round(46 * z / 1.28)}px "Noto Sans KR"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      STEPS.forEach((st, i) => {
        const p = clamp((t - st.at) / 0.25); if (p <= 0) return;
        const [x, y] = toScreen(M, [st.x, Y - 114]), m = ctx.measureText(st.text), hgt = 46 * z / 1.28;
        ctx.save(); ctx.beginPath(); ctx.rect(x - m.width / 2 - 4, y - hgt, (m.width + 8) * p, hgt * 2); ctx.clip();
        ctx.fillStyle = PAL.silk; ctx.fillText(st.text, x, y); ctx.restore();
        if (p >= 1) read(`s${i}`, st.text, x - m.width / 2, y - hgt / 2, m.width, hgt);
      });
    };
    board.frame(cam, sc);
    post(g, { t, dof: 0.35, motes: 0.8, px: cam.x * z, py: cam.y * z });
  },
});
