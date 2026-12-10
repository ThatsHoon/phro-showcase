import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, mulberry } from '/core/lib.js';
import * as P from '/themes/pen-plotter/engine.js';

// A plotter draws one job on an A4 chart. The black pen, close and at real speed, plots the line of what came in under
// the heading 받기. Machine time then jumps on the beat while the grey pen hatches the area under the line as tone and
// writes 처리 (the camera rises overhead). The turn is the pen change, made off screen: the red pen drops on the line's
// last point, rings it, writes the total in single line, then 결과, and goes back to the rack so nothing covers it.
const { PEN } = P;
const V = (x, y, z) => plot.V(x, y, z);
const SH = [297, 210], CH = { x0: 35, x1: 205, y0: 48, y1: 150 };
const R = mulberry(4);
const curve = Array.from({ length: 34 }, (_, i) => { const u = i / 33; return [lerp(CH.x0 + 4, CH.x1, u), CH.y1 - 12 - 78 * Math.pow(u, 1.3) + (i % 33 ? (R() - .5) * 14 : 0)]; });
const yAt = x => { for (let i = 1; i < curve.length; i++) if (curve[i][0] >= x) { const [a, b] = [curve[i - 1], curve[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return curve.at(-1)[1]; };
const label = (p, text, x, y, size, w, s) => ({ p, seg: s, txt: s, pts: [x, y + 2.2, x + w, y + 2.2], label: { text, x, y, size } });
const strokes = [];
// already plotted when the flow starts: the sheet frame, the axes, their ticks, the heading
strokes.push({ p: PEN.black, seg: 'pre', pts: [10, 10, 287, 10, 287, 200, 10, 200, 10, 10] });
strokes.push({ p: PEN.black, seg: 'pre', dbl: 1, pts: [CH.x0, CH.y0 - 6, CH.x0, CH.y1, CH.x1 + 6, CH.y1] });
for (let x = CH.x0 + 17; x <= CH.x1; x += 17) strokes.push({ p: PEN.black, seg: 'pre', pts: [x, CH.y1, x, CH.y1 + 3] });
for (let y = CH.y1 - 20; y > CH.y0; y -= 20) strokes.push({ p: PEN.black, seg: 'pre', pts: [CH.x0 - 3, y, CH.x0, y] });
strokes.push(label(PEN.black, '받기', CH.x0 + 4, 34, 13, 30, 'pre'));
// the black line of arrivals
strokes.push({ p: PEN.black, seg: 'curve', dbl: 1, pts: curve.flat() });
// grey hatching at 45° under the line: tone
for (let c = CH.x0 + 8; c < CH.x1 + 110; c += 5.5) {
  const pts = []; let on = false;
  for (let x = Math.max(CH.x0 + 4, c - 110); x <= Math.min(CH.x1, c); x += 1) { const y = CH.y1 - (c - x); const top = yAt(x); if (y >= top && y <= CH.y1) { pts.push(x, y); on = true; } else if (on) break; }
  if (pts.length >= 4) strokes.push({ p: PEN.grey, seg: 'hatch', pts });
}
strokes.push(label(PEN.grey, '처리', 92, 176, 13, 30, 'work'));
// red: the ring round the last point, the total, the word
const [ex, ey] = curve.at(-1);
strokes.push({ p: PEN.red, seg: 'ring', pts: Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 + i / 40 * Math.PI * 2.1; return [ex + Math.cos(a) * 9, ey + Math.sin(a) * 9]; }).flat() });
strokes.push(...P.number('128', 222, 74, 30, PEN.red));
strokes.push(label(PEN.red, '결과', 224, 132, 13, 30, 'out'));

const plot = P.createPlotter({ sheet: SH, strokes }, { frameW: W, frameH: H });
const { G } = plot;
const firstK = s => G.PROG.findIndex(i => G.S[i].seg === s), lastK = s => G.PROG.findLastIndex(i => G.S[i].seg === s);
const ink0 = s => G.inkStart[firstK(s)], ink1 = s => G.inkEnd[lastK(s)];
const hatchK = firstK('hatch'), nHatch = lastK('hatch') - hatchK + 1;
const redSwap = G.swaps.find(w => w.to === PEN.red);
// stretches at real machine speed, jumps between them on the beat (0.25 s)
const machine = P.warp([
  [0, ink0('curve') + 1.0],
  [1.15, G.inkStart[hatchK + Math.round(nHatch * .25)] - .1],
  [1.4, G.inkStart[hatchK + Math.round(nHatch * .55)] - .1],
  [1.65, G.inkStart[hatchK + Math.round(nHatch * .85)]],
  [1.9, ink0('work') - .2],
  [2.35, redSwap.t1 + 0.05],
  [2.6, ink0('ring') - .2],
  [3.2, ink1('number') - .25],
  [3.45, ink0('out') - .12],
  [3.75, G.park.tDrop - .3],
]);
// the camera: long lens on the nib, then up and back to overhead over the whole sheet
const follow = (P2) => { const st = plot.set(P2), p = plot.wp(st.x, st.y); return p; };
function camAt(t) {
  const k = clamp(seg(t, 0.75, 2.3)), e = k * k * (3 - 2 * k);
  const nib = follow(machine(Math.min(t, 1.1)));
  const lookNear = nib.clone().add(V(0.012, 0, 0)), posNear = nib.clone().add(V(0.05, 0.085, 0.15));
  const lookFar = V(0.005 + 0.004 * t, 0, 0.01), posFar = V(0.01 + 0.004 * t, 0.5, 0.17);
  return { pos: posNear.lerp(posFar, e), look: lookNear.lerp(lookFar, e), fov: lerp(24, 33, e) };
}
const SEEN = { in: 'pre', work: 'work', out: 'out' };

P.fastTexts(defineFlow({
  dur: 4,
  fonts: ['500 40px "Noto Sans KR"'],
  draw(g, t, read) {
    const Pm = machine(t), c = camAt(t);
    const { canvas, st } = plot.render(t, Pm, c);
    g.drawImage(canvas, 0, 0, W, H);
    // the words written so far, reported where they sit on screen
    for (const [id, sg] of Object.entries(SEEN)) {
      const i = G.S.findIndex(s => s.seg === sg && s.label); const s = G.S[i];
      if (sg !== 'pre' && !(st.n > plot.kOf[i])) continue;
      const L = s.label, a = plot.proj(plot.wp(L.x, L.y - L.size * .85)), b = plot.proj(plot.wp(L.x + 28, L.y + L.size * .15));
      read(id, L.text, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    }
  },
}), plot);
