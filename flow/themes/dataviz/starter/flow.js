import { defineFlow } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo, mulberry } from '/core/lib.js';
import * as E from '/themes/dataviz/engine.js';

// A job in three steps, as its own progress chart. One dot is one tick of the job (0 to 100 %); the pencil taps
// each one, stops to pin a note to the first, the middle and the last, and the view pulls back as the axes grow.
// The series is generated for the starter. A real flow plots the tool's real numbers.
const N = 34, U = 40, Y0 = 260, PX = 4.4;
const rnd = mulberry(5);
const V = Array.from({ length: N }, (_, i) => {
  const f = i / (N - 1);
  return i === N - 1 ? 100 : clamp(100 / (1 + Math.exp(-(f - 0.5) * 9)) + (i ? (rnd() - 0.5) * 9 : 0), 1, 97);
});
const X = (i) => i * U, Y = (v) => Y0 - v * PX, D = (i) => [X(i), Y(V[i])];
const color = (v) => E.valueColor(v, { center: 50, half: 55 });
// when each dot lands: a walk, a stop for the second note, a rush, a breath before the last one
const LAND = Array.from({ length: N }, (_, i) => i === 0 ? -0.3 : i <= 16 ? 0.5 + 0.9 * ((i - 1) / 15) ** 0.8 : i < N - 1 ? 1.95 + 0.8 * ((i - 17) / 15) : 3.0);
const NOTES = [
  { id: 'in', text: '받기', i: 0, at: [56, -112], a: 0.05, b: 0.42, color: E.P.blue },
  { id: 'work', text: '처리', i: 16, at: [70, 118], a: 1.44, b: 1.84, color: E.P.blue },
  { id: 'out', text: '결과', i: N - 1, at: [-150, -74], a: 3.08, b: 3.42, color: E.P.red },
];
const SIZE = 46;
const noteXY = (n) => [X(n.i) + n.at[0], Y(V[n.i]) + n.at[1]];
const camAt = (t) => {
  const u = eio(seg(t, 0.45, 3.0));
  return { x: lerp(170, 660, u), y: lerp(190, -40, u), zoom: Math.exp(lerp(Math.log(2), Math.log(1.08), u)), roll: 0 };
};

// the pencil: where its tip is (world), how high it is, which end is down
function pencil(g, t) {
  const hop = (a, b, p, q, h = 0.35) => { const k = eio(seg(t, a, b)); return { p: [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], lift: Math.sin(k * Math.PI) * h }; };
  const writing = NOTES.find((n) => t >= n.a && t < n.b);
  const tipOf = (n, pr) => { const [x, y] = noteXY(n), w = E.measureHand(g, n.text, SIZE); return [x + w * pr, y - SIZE * 0.3]; };
  if (writing) return { p: tipOf(writing, seg(t, writing.a, writing.b)), lift: 0.04 };
  if (t < LAND[1]) return hop(NOTES[0].b, LAND[1], tipOf(NOTES[0], 1), D(1));
  if (t < LAND[16]) { let i = 1; while (t >= LAND[i + 1]) i++; return hop(LAND[i], LAND[i + 1], D(i), D(i + 1), 0.25); }
  if (t < NOTES[1].a) return hop(LAND[16], NOTES[1].a, D(16), tipOf(NOTES[1], 0));
  if (t < LAND[17]) return hop(NOTES[1].b, LAND[17], tipOf(NOTES[1], 1), D(17));
  if (t < LAND[N - 2]) { let i = 17; while (t >= LAND[i + 1]) i++; return hop(LAND[i], LAND[i + 1], D(i), D(i + 1), 0.15); }
  if (t < LAND[N - 1]) { const h = hop(LAND[N - 2], LAND[N - 1], D(N - 2), D(N - 1), 0); return { p: h.p, lift: 0.7 * Math.sin(seg(t, LAND[N - 2], LAND[N - 1]) * Math.PI) ** 0.5 }; }
  if (t < NOTES[2].a) return hop(LAND[N - 1], NOTES[2].a, D(N - 1), tipOf(NOTES[2], 0), 0.2);
  const k = eio(seg(t, NOTES[2].b, 3.95)), q = tipOf(NOTES[2], 1);
  return { p: [q[0] + 520 * k, q[1] + 420 * k], lift: k };
}

defineFlow({
  dur: 4,
  fonts: E.FONTS,
  draw(g, t, read) {
    const cam = camAt(t), z = cam.zoom;
    E.drawPaper(g, cam);
    // headline and axes arrive as the view opens
    const kt = seg(t, 2.0, 2.6);
    E.setType(g, '작업 한 건', -44, -300, { font: E.FONT.serif, weight: 600, size: 84, color: E.P.ink, progress: kt, rise: 14 });
    E.setType(g, 'progress, %  ·  one dot per tick', -40, -252, { size: 22, progress: seg(t, 2.4, 3.0) });
    if (kt >= 1) { const [sx, sy] = E.w2s(cam, -44, -372); read('title', '작업 한 건', sx, sy, 400 * z, 90 * z); }
    for (const v of [50, 100]) { g.globalAlpha = seg(t, 1.3, 1.9); E.inkLine(g, [[-44, Y(v)], [X(N - 1) + 40, Y(v)]], { color: E.P.rule, width: 1, alpha: g.globalAlpha }); g.globalAlpha = 1; }
    E.pencilStroke(g, [[-44, Y0 + 30], [X(N - 1) + 40, Y0 + 30]], { color: E.P.ink, width: 1.6, progress: eo(seg(t, -0.4, 2.6)), wobble: 0.3, passes: 1, seed: 2 });
    E.pencilStroke(g, [[-44, Y0 + 30], [-44, Y(100) - 34]], { color: E.P.ink, width: 1.6, progress: eio(seg(t, 0.9, 1.7)), wobble: 0.3, passes: 1, seed: 4 });
    [0, 50, 100].forEach((v, k) => E.setType(g, String(v), -58, Y(v) + 7, { size: 20, align: 'right', progress: seg(t, 1.2 + k * 0.2, 1.6 + k * 0.2) }));
    // the series: a line through the dots that have landed, then the dots
    const n = LAND.filter((l) => l <= t).length;
    E.inkLine(g, V.slice(0, n).map((_, i) => D(i)), { width: 2.4 });
    for (let i = 0; i < n; i++) E.dataDot(g, X(i), Y(V[i]), i === N - 1 ? 9 : 7, color(V[i]), { fresh: t - LAND[i], ripple: i > 16 && i < N - 1 ? 0 : 1 });
    // notes pinned to three marks: an open ring, a leader, the word
    for (const nt of NOTES) {
      const p = seg(t, nt.a, nt.b); if (p <= 0) continue;
      const [x, y] = noteXY(nt), d = D(nt.i), w = E.measureHand(g, nt.text, SIZE), from = [nt.at[0] < 0 ? x + w + 8 : x - 8, y - SIZE * 0.3];
      E.handText(g, nt.text, x, y, { size: SIZE, color: nt.color, progress: p, zoom: z });
      E.leader(g, from, d, { color: nt.color, progress: seg(t, nt.b, nt.b + 0.18), bend: nt.at[1] < 0 ? 0.2 : -0.2 });
      E.pencilStroke(g, E.ringPath(d[0], d[1], 15, nt.i + 1), { color: nt.color, width: 1.5, progress: seg(t, nt.b + 0.12, nt.b + 0.34), passes: 1, wobble: 0.3 });
      if (p >= 1) { const [sx, sy] = E.w2s(cam, x, y - SIZE * 0.85); read(nt.id, nt.text, sx, sy, w * z, SIZE * z); }
    }
    E.setType(g, '100%', X(N - 1) + 28, Y(100) + 8, { size: 24, color: E.P.ink, progress: seg(t, 3.15, 3.5) });
    // the performer: blue lead for the notes of the work, red for the record
    const pc = pencil(g, t), tip = E.w2s(cam, pc.p[0], pc.p[1] - pc.lift * 40);
    E.drawPencil(g, { tip, s: 0.55 + 0.2 * z, lift: pc.lift, flip: eio(seg(t, 2.76, 2.96)) });
  },
});
