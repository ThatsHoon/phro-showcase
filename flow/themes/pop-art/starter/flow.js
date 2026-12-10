import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, hash } from '/core/lib.js';
import { createPop, T, rectPts, ellipsePts } from '/themes/pop-art/pop.js';
import { makeSlips, FONT } from '/themes/pop-art/slips.js';

// One job, printed again and again until it is a wall (받기). A wave of card turns runs inward over the wall (처리)
// and stops on the middle print, which turns over into another colourway and stays that way (결과).
const out = document.createElement('canvas'); out.width = W; out.height = H;
const pop = createPop(out, { W, H });
const { screen, label } = makeSlips(pop);

const TS = 600, NI = 5, NJ = 3;
const T_WAVE = 1.3, T_TURN = 2.45;                        // the wave starts, the middle print turns (the turn)
const ring = (i, j) => Math.max(Math.abs(i), Math.abs(j));
const h2 = (i, j, k = 0) => hash(i * 17.13 + j * 91.7 + k * 7.31);

// stamp order: rings round the first print, each stamp sooner after the last
const ORDER = [];
for (let j = -NJ; j <= NJ; j++) for (let i = -NI; i <= NI; i++) if (i || j) ORDER.push([i, j]);
ORDER.sort((a, b) => (ring(...a) - ring(...b)) || (Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])));
const STAMP = new Map(ORDER.map(([i, j], n) => [i + ',' + j, 0.12 + 1.2 * Math.pow((n + 1) / ORDER.length, 0.55)]));
const waveT = (i, j) => T_TURN - ring(i, j) * 0.2 - h2(i, j, 3) * 0.06;   // far rings first, the centre last

const ENV = rectPts(-170, -105, 340, 210);
const FLAP = [[-170, -105], [0, 30], [170, -105]];
const TICK = [[-92, 4], [-28, 72], [108, -84]];

// one print of the job: ground, paper disc, an envelope. `done` is the other colourway.
function job(i, j, done) {
  const ox = (h2(i, j, 1) - 0.5) * 9, oy = (h2(i, j, 2) - 0.5) * 9;   // every pull sits a little off its key line
  pop.fill(rectPts(-TS / 2, -TS / 2, TS + 1, TS + 1), done ? T.yellow : T.blue);
  pop.fill(ellipsePts(0, 0, 215, 215), T.white);
  pop.save(); pop.rotate(-0.12);
  pop.save(); pop.clip(ellipsePts(0, 0, 215, 215));
  pop.over(rectPts(-146, -78, 340, 210), done ? { b: 0.4 } : { b: 0.32 });             // dotted shadow, on the disc only
  pop.restore();
  pop.save(); pop.translate(ox, oy); pop.fill(ENV, done ? T.red : T.yellow);
  pop.over([[-170, 105], [170, 105], [170, -20], [-170, 60]], done ? { r: 1, b: 0.45 } : { r: 0.5, y: 1 }); pop.restore();
  pop.outline(ENV, 9, { closed: true });
  pop.line(FLAP, 8, { taper: 0.08 });
  if (done) { pop.fill(pop.ribbon(TICK, 54, { taper: 0.25, tmin: 0.5 }), T.white); pop.line(TICK, 16, { taper: 0.15, tmin: 0.5 }); }
  pop.restore();
}

function tile(i, j, t) {
  const st = i || j ? STAMP.get(i + ',' + j) : -1;
  if (t < st) return;
  const a = seg(t, st, st + 0.14), p = seg(t, waveT(i, j), waveT(i, j) + 0.3), mid = !i && !j;
  pop.save(); pop.translate(i * TS, j * TS);
  pop.scale(lerp(1.12, 1, eo(a)));                                          // stamped: lands a little large
  if (p > 0 && p < 1) pop.scale(Math.max(0.02, Math.abs(Math.cos(p * Math.PI))), 1);   // a card turn
  if (mid && p >= 1) pop.scale(1 + 0.07 * (1 - back(seg(t, T_TURN + 0.3, T_TURN + 0.6), 3)));
  job(i, j, mid && p >= 0.5);
  pop.restore();
}

const SLIPS = [[0, 'in', '받기', T.red], [T_WAVE, 'work', '처리', T.red], [T_TURN + 0.1, 'out', '결과', T.yellow]];

defineFlow({
  dur: 4,
  fonts: [`900 110px ${FONT}`],
  draw(g, t, read) {
    // one long pull from the first print to the wall, then a push back onto the print that changed
    const zoom = Math.exp(lerp(Math.log(1.5), Math.log(0.4), eio(seg(t, 0, 1.6)))) * Math.exp(Math.log(1.6) * eio(seg(t, T_WAVE + 0.3, 3.5)));
    pop.begin({ x: 0, y: 0, zoom, rot: lerp(0.1, -0.035, eio(seg(t, 0, 1.6))) }, { desk: null });
    pop.fill(rectPts(-9000, -9000, 18000, 18000), T.white);
    for (let j = -NJ; j <= NJ; j++) for (let i = -NI; i <= NI; i++) if (i || j) tile(i, j, t);
    tile(0, 0, t);
    const n = t < SLIPS[1][0] ? 0 : t < SLIPS[2][0] ? 1 : 2, [t0, id, s, ink] = SLIPS[n];
    screen(() => label(96, 84, [{ s, size: 118 }], clamp(n ? seg(t, t0, t0 + 0.3) : 1), { rot: n % 2 ? 0.025 : -0.03, shadowInk: ink, instant: true, padX: 44 }));
    const r = pop.reads.at(-1); if (r) read(id, s, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    // the plates slide into register on each stamp of the first second, and jump once on the turn
    const k = 6 * Math.exp(-Math.max(0, t - T_TURN - 0.15) / 0.1) * (t >= T_TURN + 0.15 ? 1 : 0);
    pop.present({ cell: 11, off: [[k, 0], [1.6 - k, -1.1], [-1.3, 1.4 + k]], offMax: 9 });
    g.drawImage(out, 0, 0);
  },
});
