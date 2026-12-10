import { defineFlow } from '/core/flow.js';
import { lerp, seg, eo, eio, back } from '/core/lib.js';
import * as T from '/themes/rubber-hose/toon.js';
import { makeFilm, post } from '/themes/rubber-hose/film.js';
import { P, mug } from '/themes/rubber-hose/chars.js';
import * as C from '/themes/rubber-hose/cast.js';
import { paintKitchen, COUNTER_Y as CY } from '/themes/rubber-hose/bg.js';
import { songCard } from '/themes/rubber-hose/ui.js';
import { q, breath, setCam, pulse, hop, star, puff } from '/themes/rubber-hose/stage.js';

// A job in three steps as a singalong: a slice of bread goes in, the toaster works, the toast comes out and is caught.
// One locked stage shot; everything breathes on the beat; the ball hops onto each word as its step begins.
const BEAT = 0.5, CAM = { x: 1850, y: 537, z: 1.3 };
const WORDS = ['받기', '처리', '결과'], LAND = [0.5, 1.0, 2.5];
const MUG = [1560, CY + 4], TOASTER = [1900, CY + 4], SLOT = [1871, 640], CATCH = [1706, 322];
let F, BG;

// the slice: held, wound back, carried over by the stretching arm, lowered into the slot; later it flies out toasted
function slice(tq) {
  if (tq < 1.0) {
    const wind = eio(seg(tq, 0.25, 0.5)) * (1 - seg(tq, 0.5, 0.58)), go = back(seg(tq, 0.5, 0.86), 1.2), drop = eio(seg(tq, 0.86, 1.0));
    return { x: lerp(1700 - wind * 46, SLOT[0], go), y: lerp(430 + wind * 26, 548, go) + drop * (SLOT[1] - 548), rot: lerp(-0.2 - wind * 0.2, 0, go), done: false, show: true };
  }
  if (tq < 2.5) return { show: false };
  const u = seg(tq, 2.5, 3.0), by = tq >= 3.0 ? -breath(tq, BEAT) * 8 : 0;
  return { x: lerp(SLOT[0], CATCH[0], u), y: lerp(SLOT[1], CATCH[1], u) + hop(u, 250) + by, rot: -u * Math.PI * 2, u, done: true, show: true };
}
function drawSlice(s) {
  if (!s.show) return;
  T.push(); T.translate(s.x, s.y); T.rotate(s.rot); if (s.done) T.scale(1 + 0.5 * seg(s.u ?? 1, 0, 0.6));   // the toast comes out bigger than the slice went in
  T.shape(T.rr(-23, -27, 46, 54, 12), { fill: s.done ? P.dark : P.white });
  if (s.done) T.shape(T.rr(-14, -17, 28, 35, 8), { fill: P.pale, lw: T.S.lw * 0.5 });
  T.pop();
}

// the mug's reaching arm: the wrist stops short of the slice so the glove closes on it
function reach(s, hand) {
  const lx = s.x - MUG[0], ly = s.y - MUG[1], dx = lx - 96, dy = ly + 150, d = Math.hypot(dx, dy) || 1;
  return { x: lx - dx / d * 30, y: ly - dy / d * 30, hand, front: true, bend: -26 };
}

function ball(tq, card) {
  const xs = card.words.map((w) => w.x), top = card.words[0].top - 6, r = 17;
  const stops = [[0, xs[0] - 150], [0.5, xs[0]], [1.0, xs[1]], [1.5, xs[1]], [2.0, xs[1]], [2.5, xs[2]], [3.0, xs[2]]];
  let x = stops[0][1], y = top, land = -9;
  for (let i = 1; i < stops.length; i++) {
    const [t1, x1] = stops[i], x0 = stops[i - 1][1], u = seg(tq, t1 - 0.3, t1);
    if (u <= 0) break;
    x = lerp(x0, x1, u); y = top + hop(u, x0 === x1 ? 30 : 84);
    if (u >= 1) land = t1;
  }
  const sq = 0.34 * pulse(tq, land, 12);
  T.push(); T.setM([1, 0, 0, 1, 0, 0]);
  T.shape(T.ell(x, y - r * (1 - sq), r * (1 + sq * 0.6), r * (1 - sq), 22), { fill: P.white });
  T.pop();
}

defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Serif KR"', '700 60px "Noto Serif CJK KR"'],
  setup(g) { F = makeFilm(g.canvas); T.init(F.scene); BG = paintKitchen(); T.init(F.scene); },
  draw(g, t, read) {
    const sg = F.sg, tq = Math.min(q(t), 3.5);
    const stop = tq >= 2.25 && tq < 2.5;                       // the band stops: everything holds its squash
    const b = stop ? -1 : breath(tq, BEAT), joy = seg(tq, 2.5, 2.6);
    const work = seg(tq, 1.0, 2.25) * (tq < 2.5 ? 1 : 0), ring = tq >= 2.5 && tq < 3.25 ? 1 : 0;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.fillStyle = '#000'; sg.fillRect(0, 0, 1920, 1080);
    setCam(sg, t, BG, CAM, joy * b * 0.02);

    // the set breathes
    [[1350, 'pot'], [2300, 'pan']].forEach(([x, kind], i) => C.hanging(x, 330, 0.8, kind, b * (0.07 + joy * 0.1) * (i % 2 ? -1 : 1)));
    C.clock(2200, CY + 4, 0.95, b, { t: tq, ring, lx: -0.6, ly: tq >= 2.5 && tq < 3 ? -0.5 : 0, eyes: tq >= 3 ? 'happy' : undefined, mouth: ring ? 'grin' : 'smile' });

    // the toaster: takes the slice, strains harder on every beat, crouches on the stop, snaps
    const s = slice(tq);
    if (tq < 3) drawSlice(s);
    const tb = stop ? -4 : tq >= 2.5 ? b + 5 * pulse(tq, 2.5, 7) : b * (1 + 2.2 * work);
    const lever = eo(seg(tq, 0.94, 1.04)) * (tq < 2.5 ? 1 : 0);
    C.toaster(TOASTER[0] + Math.sin(tq * 90) * 3 * work, TOASTER[1], 0.9, tb, {
      lever, lx: tq < 1 ? -0.7 : 0, ly: tq < 1 ? -0.6 : tq >= 2.5 && tq < 3 ? -0.8 : 0,
      eyes: tq >= 3 ? 'happy' : tq >= 2.5 ? 'wide' : tq >= 1 ? 'squeeze' : undefined,
    });
    if (work > 0) for (let i = 0; i < 2; i++) { const u = (tq * 2 + i * 0.5) % 1; puff(TOASTER[0] - 30 + i * 60 + u * 14 * (i ? 1 : -1), TOASTER[1] - 132 - u * 70, 9 + u * 14 * (0.5 + work)); }

    // the mug: winds up, stretches its arm across, waits tapping a foot, catches the toast
    const crouch = eio(seg(tq, 0.25, 0.5)) * (1 - seg(tq, 0.5, 0.58)), snap = pulse(tq, 0.5, 9);
    const rest = { x: 128, y: -34, hand: 'open', bend: -14 }, back2 = eio(seg(tq, 1.0, 1.3));
    let armR = rest;
    if (tq < 1.0) armR = reach({ x: s.x, y: Math.min(s.y, 548) - 26 }, tq < 0.9 ? 'grab' : 'open');
    else if (tq < 2.5) { const a = reach({ x: SLOT[0], y: 522 }, 'open'); armR = { ...rest, x: lerp(a.x, rest.x, back2), y: lerp(a.y, rest.y, back2), front: back2 < 1 }; }
    else { const a = reach({ x: s.x, y: s.y + 4 }, 'grab'), u = eo(seg(tq, 2.62, 3.0)); armR = { ...a, x: lerp(rest.x, a.x, u), y: lerp(rest.y, a.y, u), hand: tq >= 3 ? 'grab' : 'open' }; }
    const tap = tq >= 1.3 && tq < 2.25 && b < 0;
    mug({
      x: MUG[0], y: MUG[1], turn: 32, t: tq,
      sx: 1 + crouch * 0.1 - snap * 0.06 - b * 0.03, sy: 1 - crouch * 0.16 + snap * 0.12 + b * (0.05 + joy * 0.05),
      armR, armL: tq >= 3 ? { x: -150, y: -330 - b * 10, hand: 'open', bend: 20 } : { x: -128, y: -34, hand: tq >= 1.3 && tq < 2.5 ? 'fist' : 'open', bend: 14 },
      legR: tap ? { x: 44, y: -16, ang: -0.35 } : undefined,
      eyes: { lx: 0.7, ly: tq >= 2.5 && tq < 3 ? -0.8 : tq < 1 ? -0.2 : 0, type: tq >= 3 ? 'happy' : tq >= 2.5 || stop ? 'wide' : 'open' },
      mouth: { type: tq >= 3 ? 'grin' : tq >= 2.5 ? 'o' : 'smile' }, brows: stop ? 'up' : undefined,
      steam: tq >= 3 ? 'heart' : 'lazy',
    });
    if (tq >= 3) drawSlice({ ...s, x: s.x + 30, y: s.y - 26, rot: 0.25 });   // caught: in front of the glove
    if (tq >= 3 && tq < 3.34) for (let i = 0; i < 3; i++) { const a = -2.4 + i * 0.9, d = 60 + (tq - 3) * 260; star(CATCH[0] + Math.cos(a) * d, CATCH[1] + Math.sin(a) * d, 20 - (tq - 3) * 30, tq * 3 + i); }

    // the singalong card and its ball, in the scene layer so they weave and flicker with the film
    const card = songCard(sg, WORDS, 960, 962, { size: 62 });
    ball(tq, card);
    card.words.forEach((w, i) => read(`s${i}`, WORDS[i], ...w.box));
    post(F, t);
  },
});
