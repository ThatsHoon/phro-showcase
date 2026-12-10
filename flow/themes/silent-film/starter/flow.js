// silent-film starter: the chain in one take, one locked-off shot. A parcel slides down the chute and lands on a
// see-saw; the far end flings the rubber stamp out of the top of the frame; the audience waits; the stamp falls back
// and lands on the parcel; the parcel carries the one colour, a red "처리 완료" seal. Iris opens on the parcel, closes on it.
import { defineFlow, say } from '/core/flow.js';
import { seg, ss, eo, ei, lerp, spring } from '/core/lib.js';
import { Projector, FW, FH } from '/themes/silent-film/projector.js';
import { form, stroke, rectPts, ellipsePts, mottle, grey } from '/themes/silent-film/ink.js';

const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const box = (c, w, h, a) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => add(c, rot(p, a)));

// the set (film px, 1440x1080)
const FLOOR = 900, P = [840, 808], HALF = 270, A0 = 0.13, A1 = -0.16;      // see-saw pivot, half length, rest angles
const CH0 = [80, 300], CH1 = [610, 566], CHA = Math.atan2(CH1[1] - CH0[1], CH1[0] - CH0[0]);
const PW = 210, PH = 130;                                                 // the parcel
const SIGN = [318, 648];
const T = { slide: 0.2, edge: 0.85, land: 1.0, out: 1.38, back: 2.1, hit: 2.45, hop: 2.6, rest: 2.98, close: 2.95 };

const plankA = t => {
  if (t < T.land) return A0;
  let a = lerp(A0, A1, spring(t - T.land, 9, 0.38));
  if (t >= T.hit) a += -0.06 * Math.exp(-(t - T.hit) * 7) * Math.cos((t - T.hit) * 30);
  return a;
};
const onPlank = (local, t) => add(P, rot(local, plankA(t)));
const PARCEL_LOCAL = [-165, -12 - PH / 2];

const LCH = Math.hypot(CH1[0] - CH0[0], CH1[1] - CH0[1]);
const onChute = (along) => add(CH0, rot([along, -PH / 2], CHA));
function parcelAt(t) {
  if (t < T.edge) return { c: onChute(lerp(70, LCH - 60, ei(seg(t, T.slide, T.edge)))), a: CHA };   // faster and faster
  if (t < T.land) {                                                          // off the end, a short hop and fall
    const u = seg(t, T.edge, T.land), from = onChute(LCH - 60), to = add(P, rot(PARCEL_LOCAL, A0));
    return { c: [lerp(from[0], to[0], u), lerp(from[1], to[1], u) - 50 * Math.sin(u * Math.PI)], a: lerp(CHA, A0, u) };
  }
  let sq = 1;
  if (t >= T.hit && t < T.hit + 0.12) sq = 0.86;                             // squashed for two frames under the stamp
  return { c: onPlank([PARCEL_LOCAL[0], -12 - PH * sq / 2], t), a: plankA(t), sq };
}

const STAMP_LOCAL = [190, -12];
function stampAt(t) {
  const launch = onPlank(STAMP_LOCAL, T.land - 0.001);
  if (t < T.land) return { b: onPlank(STAMP_LOCAL, t), a: plankA(t), sq: 1 };
  if (t < T.back) {                                                          // flung up and out of the top
    const u = eo(seg(t, T.land, T.out));
    return { b: [lerp(launch[0], 980, u), lerp(launch[1], -330, u)], a: lerp(A0, Math.PI * 2.6, u), sq: 1 };
  }
  const top = onPlank([PARCEL_LOCAL[0], -12 - PH], T.hit);
  if (t < T.hit) { const u = ei(seg(t, T.back, T.hit)); return { b: [top[0], lerp(-330, top[1], u)], a: lerp(-0.35, plankA(t), u), sq: 1 }; }
  if (t < T.hop) return { b: onPlank([PARCEL_LOCAL[0], -12 - PH * (t < T.hit + 0.12 ? 0.86 : 1)], t), a: plankA(t), sq: t < T.hit + 0.12 ? 0.8 : 1 };
  const u = seg(t, T.hop, T.rest), end = [470, FLOOR];                       // hops off onto the floor
  const from = onPlank([PARCEL_LOCAL[0], -12 - PH], T.hop);
  let b = [lerp(from[0], end[0], u), lerp(from[1], end[1], u) - 170 * Math.sin(u * Math.PI)];
  if (t > T.rest) b = [end[0], FLOOR - 14 * Math.abs(Math.sin((t - T.rest) * 16)) * Math.exp(-(t - T.rest) * 9)];
  return { b, a: lerp(plankA(T.hop), 0, ss(u)), sq: 1 };
}

function paintStamp(g, s) {
  g.save(); g.translate(s.b[0], s.b[1]); g.rotate(s.a); g.scale(1, s.sq);
  form(g, rectPts(-68, -46, 136, 46), { v: 0.32, grad: 0.18, shade: { off: 6, a: 0.24 }, seed: 61 });
  form(g, rectPts(-74, -10, 148, 10), { v: 0.12, line: 2, seed: 62 });
  form(g, rectPts(-17, -128, 34, 84), { v: 0.58, grad: 0.2, cyl: Math.PI / 2, seed: 63 });
  form(g, ellipsePts(0, -160, 44, 38), { v: 0.2, grad: 0.24, shade: { off: 10, a: 0.24 }, seed: 64 });
  g.restore();
}

function paint(g, t) {
  // the room: wall, wainscot, floor boards
  form(g, rectPts(-10, -10, FW + 20, 660), { v: 0.84, grad: 0.1, line: 0 });
  mottle(g, 0, 0, FW, 650, 0.1, 3);
  form(g, rectPts(-10, 640, FW + 20, FLOOR - 640), { v: 0.64, grad: 0.08, line: 2, seed: 2 });
  for (let x = 60; x < FW; x += 180) stroke(g, [[x, 660], [x, FLOOR - 16]], 1.6, { seed: x });
  form(g, rectPts(-10, FLOOR, FW + 20, FH - FLOOR + 10), { v: 0.74, grad: 0.12, line: 2, seed: 3 });
  for (let y = FLOOR + 40; y < FH; y += 52) stroke(g, [[0, y], [FW, y + 6]], 1.4, { seed: y, alpha: 0.7 });
  // the chute on its post, with the sign board
  form(g, rectPts(298, 420, 34, FLOOR - 420), { v: 0.4, grad: 0.16, cyl: Math.PI / 2, seed: 11 });
  form(g, rectPts(SIGN[0] - 116, SIGN[1] - 56, 232, 104), { v: 0.9, grad: 0.1, shade: { off: 6, a: 0.24 }, seed: 12 });
  const n = rot([0, 1], CHA);
  form(g, [CH0, CH1, add(CH1, [n[0] * 34, n[1] * 34]), add(CH0, [n[0] * 34, n[1] * 34])], { v: 0.52, grad: 0.18, shade: { off: 8, a: 0.24 }, seed: 13 });
  // fulcrum and see-saw
  form(g, [[P[0] - 70, FLOOR], [P[0] + 70, FLOOR], [P[0], P[1] + 6]], { v: 0.3, grad: 0.2, shade: { off: 8, a: 0.24 }, seed: 21 });
  const a = plankA(t);
  form(g, box(add(P, rot([0, 0], a)), HALF * 2, 24, a), { v: 0.62, grad: 0.16, shade: { off: 5, a: 0.24 }, seed: 22 });
  // the parcel
  const pc = parcelAt(t);
  form(g, box(pc.c, PW, PH * (pc.sq ?? 1), pc.a), { v: 0.92, grad: 0.12, shade: { off: 10, a: 0.24 }, seed: 31 });
  g.save(); g.translate(pc.c[0], pc.c[1]); g.rotate(pc.a); g.scale(1, pc.sq ?? 1);
  stroke(g, [[-PW / 2, -PH / 2 + 26], [PW / 2, -PH / 2 + 26]], 2, { seed: 32 });
  stroke(g, [[-14, -PH / 2], [-14, PH / 2]], 2.2, { seed: 33, alpha: 0.8 });
  stroke(g, [[14, -PH / 2], [14, PH / 2]], 2.2, { seed: 34, alpha: 0.8 });
  g.restore();
  paintStamp(g, stampAt(t));
  // contact shadows on the floor
  g.fillStyle = grey(0.1, 0.25); g.beginPath(); g.ellipse(P[0], FLOOR + 4, 120, 9, 0, 0, 7); g.fill();
}

// the one colour: the seal on the parcel, from the moment the stamp lifts
const sealOn = t => (t >= T.hit + 0.12 ? 1 : 0);
function colour(g, t) {
  if (!sealOn(t)) return;
  const pc = parcelAt(t);
  g.save(); g.translate(pc.c[0], pc.c[1] + 14); g.rotate(pc.a);
  g.strokeStyle = '#B1271B'; g.lineWidth = 6; g.strokeRect(-92, -34, 184, 68);
  g.lineWidth = 2.5; g.strokeRect(-82, -25, 164, 50);
  g.restore();
}

function irisAt(t) {
  if (t < 0.75) { const pc = parcelAt(0); return { x: pc.c[0], y: pc.c[1], r: lerp(190, 1900, ss(seg(t, 0.12, 0.72))) }; }
  if (t > T.close) { const pc = parcelAt(t); return { x: pc.c[0], y: pc.c[1] + 10, r: lerp(1900, 300, ss(seg(t, T.close, 3.5))) }; }
  return null;
}

const film = { proj: null };
defineFlow({
  dur: 4,
  fonts: ['700 40px "Noto Serif CJK KR"', '400 40px "C059"'],
  setup() { film.proj = new Projector(); },
  draw(g, t, read) {
    const proj = film.proj, fr = Math.floor(t * 24 + 1e-6), tf = Math.floor(t * 16 + 1e-6) / 16;
    const calm = ss(seg(tf, T.hit + 0.2, 3.3));                          // cleaner and warmer once the job is done
    const look = { strength: lerp(0.62, 0.36, calm), sepia: lerp(0.12, 0.3, calm), jump: fr >= Math.floor(T.hit * 24) && fr < Math.floor(T.hit * 24) + 2 ? 7 : 0 };
    proj.frame(g, t, { paint, colour, iris: irisAt(tf), look });

    // lettering at full size, riding the print's weave: the sign board, then the seal
    const ir = irisAt(tf);
    const shown = (p, m) => !ir || Math.hypot(p[0] - ir.x, p[1] - ir.y) < ir.r - m;
    g.save(); g.globalCompositeOperation = 'multiply';
    g.font = '700 50px "Noto Serif CJK KR"'; g.textAlign = 'center'; g.fillStyle = '#2B2218';
    if (shown(SIGN, 70)) { const s = proj.toScreen([SIGN[0], SIGN[1] + 18]); say(g, shown(SIGN, 200) ? read : () => {}, 'in', '받기', s[0], s[1]); }
    if (sealOn(tf)) {
      const pc = parcelAt(tf), s = proj.toScreen([pc.c[0], pc.c[1] + 14]);
      g.translate(s[0], s[1]); g.rotate(pc.a);
      g.font = '700 34px "Noto Serif CJK KR"'; g.fillStyle = '#B1271B';
      const m = g.measureText('처리 완료'), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent;
      g.fillText('처리 완료', 0, 12);
      const q0 = g.getTransform().transformPoint({ x: -m.width / 2, y: 12 - up }), q1 = g.getTransform().transformPoint({ x: m.width / 2, y: 12 + dn });
      read('seal', '처리 완료', Math.min(q0.x, q1.x), Math.min(q0.y, q1.y), Math.abs(q1.x - q0.x), Math.abs(q1.y - q0.y));
    }
    g.restore();
  },
});
