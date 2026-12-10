import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eio, eo, back } from '/core/lib.js';
import { makeCam } from '/themes/flow-field/camera.js';
import { drawLines, makeRamp, makeClock, stepOf, rgb } from '/themes/flow-field/wind.js';
import { compose, stream, vortex, ground } from '/themes/flow-field/field.js';
import { makeGrid, hills, contour, makeGround, coast, relief, graticule, haze, makeFibre, finish } from '/themes/flow-field/chart.js';
import { makeOverlay, FONT, FONTS, INK, VERM } from '/themes/flow-field/overlay.js';

// One job, told by "the field organises": work streams in as calm ink lines (받기), a centre spins up and the
// lines tighten and climb the ramp (처리), and when the top step is crossed a calm core opens with the answer in it (결과).
const DUR = 4;
const RAMP = makeRamp([11, 17, 25, 33, 42, 51]);

// the printed world: open water in the middle, a coast to the north-west and one to the south-east
const hill = hills(7);
const GRID = makeGrid(-1900, -1500, 1900, 1500, 10, (x, y) => {
  const open = Math.exp(-(x * x + y * y) / (2 * 330 * 330));
  return 2400 * (hill(x / 520 + 3.1, y / 520 + 1.7) - 0.08 - 0.95 * open) + 900 * Math.max(0, (Math.hypot(x + 250, y - 150) - 900) / 600);
});
const COAST = contour(GRID, 0), HIGH = [contour(GRID, 350), contour(GRID, 900)], DEEP = contour(GRID, -1500);

// the field: a steady stream, one vortex whose numbers follow t, and the ground turning both aside
const STREAM = { u: 7, v: 1.5 }, EYE = { x: 0, y: 0, vmax: 8, rmax: 90, B: 1.3, rout: 700, inflow: 22 };
const FIELD = compose(stream(STREAM), vortex(EYE), ground(GRID));
const grow = (t) => eio(seg(t, 0.7, 2.35));
const open = (t) => ss(seg(t, 2.05, 2.6));

// orbit round the centre while descending, then a near-nadir creep to read
const camAt = (t) => {
  const p = eio(seg(t, 0, 2.9)), c = seg(t, 2.9, DUR);
  return makeCam({ tx: lerp(-190, 20, p), ty: lerp(-60, 0, p), dist: lerp(1500, 900, p) - 30 * c, tilt: lerp(32, 9, p), head: lerp(-34, 6, p) + 3 * c, fov: 30 }, W, H);
};
const phiAt = makeClock(camAt, DUR);

function legend(g, OV, t, v) {
  const x = 96, y = 716, rh = 40, n = RAMP.length - 1, k = stepOf(RAMP, v);
  const a = ss(seg(t, 0.15, 0.5));
  OV.panel(x - 28, y - 30, 250, n * rh + 60, a);
  g.save(); g.globalAlpha = a;
  for (let i = 1; i <= n; i++) {
    const yy = y + (n - i) * rh, on = ss(seg(t, 0.25 + i * 0.06, 0.45 + i * 0.06));
    g.fillStyle = rgb(RAMP[i].col, on * (i <= k ? 1 : 0.35)); g.fillRect(x, yy, 18, rh - 8);
    g.fillStyle = rgb([38, 34, 31], on * 0.2); g.fillRect(x + 34, yy + rh / 2 - 5, 54 + ((i * 37) % 60), 2);
  }
  // the pointer climbs with the reading and stops on the top row
  const py = y + (n - clamp(k + (v - RAMP[k].v) / ((RAMP[k + 1]?.v ?? 62) - RAMP[k].v), 1, n)) * rh + rh / 2 + (rh - 8) / 2;
  g.fillStyle = v >= RAMP[n].v ? VERM : INK; g.beginPath(); g.moveTo(x - 6, py - rh / 2); g.lineTo(x - 18, py - rh / 2 - 7); g.lineTo(x - 18, py - rh / 2 + 7); g.fill();
  g.restore();
  OV.stext(`${String(Math.round(v)).padStart(2, '0')} m/s`, x + 210, y + n * rh + 14, { font: FONT.mono, size: 20, weight: 700, align: 'right', alpha: a * 0.8, color: v >= RAMP[n].v ? VERM : INK });
}

defineFlow({
  dur: DUR,
  fonts: FONTS,
  setup() { return { ground: makeGround(W, H, GRID, 0.5), fibre: makeFibre(W, H) }; },
  draw(g, t, read, S) {
    const cam = camAt(t), k = grow(t), o = open(t);
    EYE.vmax = lerp(8, 62, k); EYE.rmax = lerp(120, 78, k); EYE.B = lerp(1.1, 1.75, k); EYE.rout = lerp(520, 900, k);
    S.ground.draw(cam, { focus: [0, 0, 900, 0.5 * k] });
    g.drawImage(S.ground.canvas, 0, 0, W, H);
    graticule(g, cam, 100);
    relief(g, cam, DEEP, true); for (const L of HIGH) relief(g, cam, L);
    coast(g, cam, COAST);
    drawLines(g, cam, FIELD, {
      Phi: phiAt(t), ramp: RAMP, spc: 40, bright: 1,
      mask: (x, y) => 1 - o * (1 - ss(clamp((Math.hypot(x - EYE.x, y - EYE.y) / EYE.rmax - 0.45) / 0.5, 0, 1))),
    });
    haze(g, cam);

    const OV = makeOverlay(g, read);
    // 받기: pinned where the calm stream enters
    OV.pin(cam, -330, 70, [{ s: '받기', z: 44, w: 700, id: 'in' }, { s: 'calm stream', z: 22, f: FONT.en, it: true, lh: 26 }], { alpha: ss(seg(t, 0.2, 0.5)), dx: 30, dy: -70, leader: true });
    // 처리: pinned on the wall, where the lines turn vermilion
    const wa = 0.9, wx = EYE.x + Math.cos(wa) * EYE.rmax * 1.25, wy = EYE.y + Math.sin(wa) * EYE.rmax * 1.25;
    OV.pin(cam, wx, wy, [{ s: '처리', z: 44, w: 700, id: 'work' }, { s: 'the lines tighten', z: 22, f: FONT.en, it: true, lh: 26 }], { alpha: ss(seg(t, 1.25, 1.55)), dx: 150, dy: -170, leader: true });
    // 결과: the mark in the opened core, and its name
    const c = cam.project(EYE.x, EYE.y, 0), ra = seg(t, 2.45, 2.8);
    if (ra > 0) {
      OV.symbol(c[0], c[1], 26 * back(ra), VERM, Math.min(1, ra * 3), 3);
      OV.stext('결과', c[0] + 150 + 30 * (1 - eo(ra)), c[1] + 190, { size: 64, weight: 700, color: VERM, halo: 9, id: 'out', alpha: eo(ra) });
      g.save(); g.globalAlpha = eo(ra); g.strokeStyle = VERM; g.lineWidth = 1.4; g.beginPath(); g.moveTo(c[0] + 34, c[1] + 36); g.lineTo(c[0] + 140, c[1] + 140); g.stroke(); g.restore();
    }
    legend(g, OV, t, EYE.vmax);
    finish(g, S.fibre);
  },
});
