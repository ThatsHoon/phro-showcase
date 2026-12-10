import { defineFlow, say, W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, back } from '/core/lib.js';
import { PAL, makeView, setLW, setFillOverride, box, cyl, planeArrow, turnArrow, dashed3, tick, clickMark } from '/themes/instruction-manual/iso.js';
import { FONT, paper, stepNum } from '/themes/instruction-manual/page.js';

// A job in three steps, printed as three steps of one manual page. One model with a state: a tray, the block that
// goes into it (step 1), the knob that fastens it (step 2), and what comes out (step 3, the one yellow left at the end). The part added in a step is
// yellow and turns white once fitted (STYLE.md §8: arrow-driven assembly, new part yellow, the whole page).
const CELLS = [{ x: 90, text: '받기' }, { x: 700, text: '처리' }, { x: 1310, text: '결과' }];
const CW = 520, NUM_Y = 300, OBJ = [262, 640], S = 5.3;       // cell width, number baseline, the unit's place in a cell, px per cm
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((x, i) => Math.round(lerp(x, B[i], k))).join(',')})`; };
const pal = (k) => ({ top: mix(PAL.neu.top, PAL.part.top, k), z: mix(PAL.neu.z, PAL.part.z, k), x: mix(PAL.neu.x, PAL.part.x, k) });   // 0 new, 1 fitted

// the unit, always from this one function. st: { block, knob, out } each null or { up: cm above its seat, k: 0 yellow .. 1 white }
function unit(v, st) {
  box(v, [0, 0, 0], [70, 7, 46]);
  for (const [x, z] of [[4, 4], [66, 4], [4, 42], [66, 42]]) box(v, [x - 3, -5, z - 3], [x + 3, 0, z + 3], PAL.part);
  if (st.block) { const u = st.block.up; box(v, [9, 7 + u, 7], [61, 33 + u, 39], pal(st.block.k)); }
  if (st.knob) { const u = st.knob.up, p = pal(st.knob.k);
    cyl(v, [35, 33 + u, 23], [35, 37 + u, 23], 13, p, { bias: 30 });
    cyl(v, [35, 37 + u, 23], [35, 47 + u, 23], 7, p, { bias: 40 }); }
  if (st.out) { const d = st.out.up; box(v, [20, -5, 54 - d], [50, 4, 76 - d], pal(st.out.k)); }      // what the unit gives back, slid out toward the reader
}

function header(g, read, i, t, at) {
  const c = CELLS[i], p = seg(t, at, at + 0.18); if (p <= 0) return;
  g.save(); g.globalAlpha = clamp(p * 3);
  stepNum(g, i + 1, c.x, NUM_Y, 150);
  g.restore();
  g.font = `700 60px ${FONT.zh}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = PAL.ink;
  const x = c.x + 118, w = g.measureText(c.text).width, k = seg(t, at + 0.12, at + 0.36);
  g.save(); g.beginPath(); g.rect(x - 4, NUM_Y - 70, (w + 8) * k, 90); g.clip();     // printed left to right
  say(g, read, `s${i}`, c.text, x, NUM_Y - 4, k >= 1 ? 1 : 0.89);
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: ['700 150px "URW Gothic"', '700 60px "Noto Sans KR"'],
  draw(g, t, read) {
    paper(g, W, H);
    // a 2D camera over the sheet: close on steps 1 and 2, then the pull back to the whole page
    const u = ss(seg(t, 1.95, 2.75)), z = Math.exp(lerp(Math.log(1.3), 0, u)), cx = lerp(700, W / 2, u), cy = lerp(552, H / 2, u);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy);
    setLW(2.6 * Math.pow(z, 0.55) / z);
    const view = (i) => makeView({ cx: CELLS[i].x + OBJ[0], cy: OBJ[1], s: S });
    const count = (i, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = PAL.ink; g.font = `600 40px ${FONT.num}`; g.textAlign = 'left'; g.fillText('1×', CELLS[i].x + 6, 470); g.restore(); };   // the part count of this step
    const rule = (i) => { g.strokeStyle = PAL.ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(CELLS[i].x - 50, 190); g.lineTo(CELLS[i].x - 50, 900); g.stroke(); };

    // ---- step 1: the block comes down its guide into the tray
    header(g, read, 0, t, -1);
    { const v = view(0), up = 46 * (1 - back(seg(t, 0.4, 0.9), 1.4)), k = ss(seg(t, 1.05, 1.35));
      if (t < 0.95) dashed3(v, [35, 33 + 46 + 26, 23], [35, 33, 23], { depth: 1e5 });
      unit(v, { block: { up, k } });
      const a = eo(seg(t, 0.05, 0.3)) * (1 - seg(t, 0.95, 1.1));
      if (a > 0) planeArrow(v, [76, 74, 23], [0, -1, 0], [1, 0, 0], 22 * a, 9, { depth: 1e6 });
      v.flush(g); count(0, 1 - seg(t, 1.05, 1.3)); }

    // ---- step 2: the knob goes on and is turned
    const T2 = 1.0;
    if (t >= T2) { rule(1); header(g, read, 1, t, T2);
      const v = view(1), up = 34 * (1 - back(seg(t, 1.6, 2.05), 1.4)), k = ss(seg(t, 2.25, 2.55)), grow = seg(t, T2, T2 + 0.3);
      setFillOverride(grow < 1 ? PAL.paper : null); v.grow = grow < 1 ? grow : null;      // line art first, then its colours
      unit(v, { block: { up: 0, k: 1 }, knob: t >= 1.3 ? { up, k } : null });
      if (t >= 1.3 && t < 2.1) dashed3(v, [35, 47 + 34 + 14, 23], [35, 47, 23], { depth: 1e5 });
      const a = eo(seg(t, 1.35, 1.6)) * (1 - seg(t, 2.3, 2.45));
      if (a > 0) turnArrow(v, [35, 62 + up, 23], [0, 1, 0], [1, 0, 0], 20, 0.6, 0.6 + 4.2 * a, 10 / z ** 0.45, { halo: 8 });
      v.flush(g); setFillOverride(null); count(1, seg(t, 1.3, 1.45) * (1 - seg(t, 2.25, 2.5)));
      const q = v.P([47, 44, 23]), ck = seg(t, 2.05, 2.15) * (1 - seg(t, 2.4, 2.55));
      if (ck > 0) { g.save(); g.globalAlpha = ck; clickMark(g, q[0] + 26, q[1] - 14, 16, -Math.PI / 5, 3); g.restore(); } }

    // ---- step 3: the finished unit, and the tick
    const T3 = 2.5;
    if (t >= T3) { rule(2); header(g, read, 2, t, T3);
      const v = view(2), grow = seg(t, T3 + 0.05, T3 + 0.5);
      v.grow = grow < 1 ? grow : null; setFillOverride(grow < 1 ? PAL.paper : null);
      unit(v, { block: { up: 0, k: 1 }, knob: { up: 0, k: 1 }, out: t >= 3.05 ? { up: 24 * (1 - back(seg(t, 3.05, 3.45), 1.4)), k: 0 } : null });
      const a = eo(seg(t, 2.95, 3.15));
      if (a > 0 && grow >= 1) planeArrow(v, [62, -5, 50], [0, 0, 1], [1, 0, 0], 20 * a, 8, { depth: 1e6 });
      v.flush(g); setFillOverride(null);
      const tk = seg(t, 3.2, 3.5);
      if (tk > 0) { const x = CELLS[2].x + CW - 110, y = NUM_Y - 52; g.save(); g.beginPath(); g.rect(x - 60, y - 60, 120 * tk, 120); g.clip(); tick(g, x, y, 78, 13); g.restore(); } }
    g.restore();
  },
});
