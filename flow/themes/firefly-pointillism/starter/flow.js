import { defineFlow, W, H } from '/core/flow.js';
import * as F from '/themes/firefly-pointillism/engine.js';

// One job, one turn. A stream of light pours in over the meadow (받기), circles as a loose out-of-focus cloud,
// then swirls round one centre and pulls into focus (처리) until the same points stand still as the word 결과.
// The guiding light that led the stream lands as its full stop and the meadow flashes back, far side last.
// Move: swirl gathering, slow push.

const TEXT = { s: '결과', font: '900 250px "Noto Sans CJK KR"', x: 330, y: 600 };
const T_SWIRL = 1.55, T_LAND = 2.45; // the swirl starts, the last point has landed
const STREAM = [[-160, 1010], [260, 900], [700, 780], [1060, 560], [900, 330], [610, 330]];

function setup() {
  const word = F.textPoints(TEXT.s, TEXT.font, TEXT.x, TEXT.y, 3.6);
  const C = [word.box.x + word.box.w / 2, word.box.y + word.box.h / 2];
  const rnd = F.mulberry(21), n = word.pts.length;
  // the same points the whole time: each one has its place in the word, a place in the stream and in the cloud
  const pts = F.fit(word.pts, n).map((to, i) => ({
    to, delay: (i / n) * 1.25, lane: (rnd() - 0.5) * 2, r: 180 + rnd() * 250, a: rnd() * F.TAU,
    w: 0.9 + rnd() * 0.5, land: T_SWIRL + 0.55 + rnd() * 0.3,
  }));
  const STOP = [word.box.x + word.box.w + 46, TEXT.y - 10]; // the guiding light's place: the word's full stop
  const horizon = (x) => 850 - 70 * Math.sin((x / W) * Math.PI * 0.9 + 0.2);
  const grass = F.meadow(2600, horizon);
  const flies = Array.from({ length: 420 }, () => ({ x: rnd() * W, y: 120 + Math.pow(rnd(), 0.7) * 760, b: 0.4 + rnd() * 1.2, depth: rnd() - 0.5 }));
  const bokeh = Array.from({ length: 70 }, () => ({ x: rnd() * W, y: rnd() * H, b: 3 + rnd(), a: 0.1 + rnd() * 0.28, depth: -0.6 }));
  return { word, C, pts, STOP, grass, flies, bokeh };
}

// where point i of the word is at time t: stream, then cloud, then swirling into its place
function wordPoint(s, p, i, t) {
  const s0 = (t + 0.55 - p.delay) / 1.1; // how far along the stream (frame 0 already shows the head of it)
  if (s0 < 1) return { xy: F.pour(STREAM, Math.max(0, s0), p.lane, 110, i), b: 0.9, a: s0 < 0 ? 0 : 0.3 };
  const arr = p.delay + 0.55, ang = p.a + p.w * (t - arr);
  const cloud = [s.C[0] + Math.cos(ang) * p.r, s.C[1] + Math.sin(ang) * p.r * 0.62];
  const end = F.pour(STREAM, 1, p.lane, 110, i), e2 = F.sm(F.seg(t, arr, arr + 0.5));
  const free = [F.lerp(end[0], cloud[0], e2), F.lerp(end[1], cloud[1], e2)];
  const q = F.sm(F.seg(t, T_SWIRL, p.land));
  if (q <= 0) return { xy: free, b: F.lerp(0.9, 1.5, e2), a: F.lerp(0.3, 0.22, e2) };
  const xy = F.swirl(free, p.to, s.C, q, 0.35);
  return { xy, b: F.lerp(1.5, 0.15, q), a: F.lerp(0.22, 0.95, q) * F.land(t, p.land, 1.4) };
}

function guide(s, t) {
  // the brightest point: leads the stream, waits at the centre while the swirl turns, lands as the full stop
  const head = F.pour(STREAM, Math.min(1, (t + 0.75) / 1.1), 0, 0);
  const wait = [s.C[0] + 40 * Math.cos(t * 3), s.C[1] - 260 + 20 * Math.sin(t * 2.3)];
  const toWait = F.sm(F.seg(t, 0.35, 1.0)), toStop = F.eo(F.seg(t, 1.9, T_LAND));
  const xy = toStop > 0 ? F.swirl(wait, s.STOP, s.C, toStop, -0.15) : [F.lerp(head[0], wait[0], toWait), F.lerp(head[1], wait[1], toWait)];
  return { xy, a: 7 * F.land(t, T_LAND, 1.5) };
}

function frame(g, s, t, cam) {
  F.ground(g);
  F.light(g);
  for (const b of s.bokeh) { const [x, y] = F.view(cam, b.x, b.y, b.depth); F.dot(g, x, y, 'fly', b.b, b.a); }
  const ripple = (x, y) => F.flash(t, T_LAND + 0.02, Math.hypot(x - s.STOP[0], y - s.STOP[1]), 1500);
  s.grass.forEach((p, i) => {
    const [dx, dy] = F.drift(i, t, 1.5);
    const [x, y] = F.view(cam, p.x + dx, p.y + dy, 0.4 + p.depth * 0.6);
    F.dot(g, x, y, p.role, p.b, p.a * F.breathe(i, t) * 0.55 * ripple(p.x, p.y));
  });
  s.flies.forEach((p, i) => {
    const [dx, dy] = F.drift(i + 9000, t, 14);
    const [x, y] = F.view(cam, p.x + dx, p.y + dy, p.depth);
    const r = ripple(p.x, p.y);
    F.dot(g, x, y, 'fly', p.b, 0.9 * Math.max(F.blink(i, t), r > 1.3 ? (r - 1) / 2.6 : 0) * (r > 1.3 ? 1.6 : 1));
  });
  s.pts.forEach((p, i) => {
    const now = wordPoint(s, p, i, t), was = wordPoint(s, p, i, t - F.SHUTTER);
    const sh = t > p.land ? 0.6 : 0; // landed: sub-pixel shimmer only
    const [x1, y1] = F.view(cam, now.xy[0] + sh * Math.sin(t * 7 + i), now.xy[1] + sh * Math.cos(t * 6 + i));
    const [x0, y0] = F.view(cam, was.xy[0], was.xy[1]);
    F.streak(g, x0, y0, x1, y1, 'title', now.b, now.a * (t > p.land ? F.breathe(i, t) : 1));
  });
  const gl = guide(s, t), gw = guide(s, t - F.SHUTTER);
  const [gx, gy] = F.view(cam, ...gl.xy), [hx, hy] = F.view(cam, ...gw.xy);
  F.streak(g, hx, hy, gx, gy, 'fly', 1.1, gl.a);
  F.dot(g, gx, gy, 'fly', 3.3, gl.a * 1.4); // its wide halo
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: ['900 250px "Noto Sans CJK KR"', '500 44px "Noto Sans CJK KR"'],
  setup,
  draw(g, t, read, s) {
    // slow push towards the word, locked once it has landed
    const k = F.sm(F.seg(t, 0, 3.4));
    const cam = { cx: F.lerp(W / 2, s.C[0] + 260, k), cy: F.lerp(H / 2, s.C[1] + 120, k), z: Math.exp(F.lerp(0, Math.log(1.12), k)) };
    frame(g, s, t, cam);
    if (t >= T_LAND) {
      // the word is points; its box is registered where the camera put it
      const [x0, y0] = F.view(cam, s.word.box.x, s.word.box.y), [x1, y1] = F.view(cam, s.word.box.x + s.word.box.w, s.word.box.y + s.word.box.h);
      read('result', TEXT.s, x0, y0, x1 - x0, y1 - y0);
    }
    if (t < 1.55) F.subtitle(g, read, 'take', '받기', 1000, 1);
    else if (t < 2.8) F.subtitle(g, read, 'work', '처리', 1000, 1);
  },
});
