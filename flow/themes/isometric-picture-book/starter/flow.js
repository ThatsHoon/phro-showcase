import { defineFlow, W, H, along, measure } from '/core/flow.js';
import { iso, C, tri, TOPS, LEGS, quad, rect, fillPoly, facet, phraseLayout, floorType, phraseBox, drawPerson, drawSeated, ss, eio, ei, seg, lerp, hex, mix, hash } from '/themes/isometric-picture-book/kit.js';

// A job in three steps as one hall with one lane: a counter (받기), a booth whose roof lifts off (처리), seats (결과).
// Eighteen people move one stop each, in order; who moves when is the explanation. Units are metres.
const LX = 0.6;                                             // the lane's centre line
const N = 6;
const slotA = (i) => 2.5 + 0.55 * i, AX = -0.15;            // standing at the counter
const slotB = (i) => -1.25 + 0.5 * i, BX = -0.45;           // standing at the desk inside the booth
const ROWS = [-4.3, -3.5, -2.7], SEATX = [-0.3, 1.5];       // seats: far row first
const seatOf = (i) => ({ x: SEATX[i % 2], y: ROWS[i >> 1] });
const BOOTH = { x0: -1.85, x1: 1.52, y0: -1.75, y1: 1.72, z: 2.1, cut: 0.5 };

const who = (n) => ({ h: 1.6 + 0.2 * hash(n * 3.1), top: TOPS[(n * 7 + (n >> 2)) % 4], legs: LEGS[n % 4], hairLong: hash(n * 5.7) > 0.55 });
// each group: where its people start, the way they walk, when they leave
const GROUPS = [
  { t0: 0.25, dur: 2.0, path: (i) => { const s = seatOf(i), leg = s.y - 0.36; return [[BX, slotB(i)], [LX, slotB(i) - 0.35], [LX, leg], [s.x * 0.92, leg]]; }, seat: seatOf },
  { t0: 0.8, dur: 2.0, path: (i) => [[AX, slotA(i)], [LX, slotA(i) - 0.4], [LX, slotB(i) + 0.35], [BX, slotB(i)]] },
  { t0: 1.15, dur: 2.05, path: (i) => [[LX, 6.2 + 0.75 * i], [LX, slotA(i) + 0.4], [AX, slotA(i)]] },
].map((G, k) => ({ ...G, people: Array.from({ length: N }, (_, i) => { const pts = G.path(i); return { ...who(k * N + i), pts, len: measure(pts).at(-1), t0: G.t0 + 0.06 * i, seat: G.seat?.(i) }; }) }));

const PHRASES = [
  { id: 's0', text: '받기', x: 3.9, y: 5.5, t0: 0.1, kind: 'B' },
  { id: 's1', text: '처리', x: 3.9, y: 1.5, t0: 1.5, kind: 'B' },
  { id: 's2', text: '결과', x: 3.9, y: -2.3, t0: 2.5, kind: 'A' },
];

const camAt = (t) => { const u = ss(seg(t, 0, 3.5)); return { x: lerp(1.0, 0.9, u), y: lerp(1.9, -0.1, u), z: 0, k: Math.exp(lerp(Math.log(114), Math.log(97), u)) }; };
const floor = (g, x0, x1, y0, y1, col, a = 1) => fillPoly(g, quad(rect(x0, x1, y0, y1), 0), col, a);

function ground(g, t) {
  g.fillStyle = C.apron; g.fillRect(0, 0, W, H);
  g.strokeStyle = C.apronJoint; g.lineWidth = 1.5; g.beginPath();
  for (let v = -30; v <= 30; v += 3) { g.moveTo(...iso.P(v, -30, 0)); g.lineTo(...iso.P(v, 30, 0)); g.moveTo(...iso.P(-30, v, 0)); g.lineTo(...iso.P(30, v, 0)); }
  g.stroke();
  floor(g, -1.7, 1.4, -1.6, 1.6, C.carpet);                                   // the booth's floor
  floor(g, 0.1, 1.1, -30, 30, C.carpetLane); floor(g, 0.06, 0.1, -30, 30, C.carpetEdge); floor(g, 1.1, 1.14, -30, 30, C.carpetEdge);
  floor(g, -0.62, 1.82, -4.95, -2.2, C.carpet, 0.7);                            // the seats' carpet
  // order arrow: grows ahead of each group before it moves
  const tip = lerp(lerp(lerp(7.4, 2.2, eio(seg(t, 0.05, 0.75))), -1.2, eio(seg(t, 0.95, 1.7))), -4.5, eio(seg(t, 1.9, 2.7)));
  floor(g, LX - 0.05, LX + 0.05, tip + 0.3, 30, C.accent);
  fillPoly(g, [[LX - 0.2, tip + 0.32], [LX + 0.2, tip + 0.32], [LX, tip]].map((p) => iso.P(p[0], p[1], 0)), C.accent);
}

function person(p, t) {
  const u = ss(seg(t, p.t0, p.t0 + p.dur)), [x, y] = along(p.pts, u), walking = u > 0 && u < 1, pose = { walking, phase: u * p.len * 6 };
  if (!p.seat) return iso.bill(x, y, 0, (gg) => drawPerson(gg, p, pose), { r: 2 });
  const sit = ss(seg(t, p.t0 + p.dur - 0.05, p.t0 + p.dur + 0.3));   // sideways into the legroom, then a short cross-fade into the seat
  if (sit < 1) iso.bill(x, y, 0, (gg) => { gg.globalAlpha *= 1 - sit; drawPerson(gg, p, pose); }, { r: 2 });
  if (sit > 0) iso.bill(p.seat.x, p.seat.y + 0.02, 0, (gg) => { gg.globalAlpha *= sit; drawSeated(gg, p); }, { r: 2 });
}

const GREEN = tri(C.green), WALL = tri(C.body), DESK = tri(C.greenLt), LOW = tri(C.metal);
function place() {
  const B = BOOTH, win = (I, b) => { for (const y of [-1.1, -0.1, 0.9]) fillPoly(I.g, [[y, 0.95], [y + 0.7, 0.95], [y + 0.7, 1.65], [y, 1.65]].map(([yy, z]) => I.P(b.x + b.w + 0.001, yy, z)), C.glass); };
  iso.box(-1.5, 2.3, 0, 0.8, 3.2, 0.95, GREEN, { layer: 0 });                                 // the counter
  iso.box(-1.5, 2.3, 0.95, 0.8, 3.2, 0.04, tri(C.paper), { layer: 0 });
  iso.box(B.x0, B.y0, 0, 0.15, B.y1 - B.y0, B.z, WALL, { layer: 0, decal: win });              // the far wall keeps its height and windows
  iso.box(-1.7, B.y0, 0, 1.8, 0.15, B.cut, LOW, { bias: -0.25 }); iso.box(1.1, B.y0, 0, 0.42, 0.15, B.cut, LOW, { bias: -0.25 });   // cut low: the seats sit behind it
  iso.box(-1.5, -1.45, 0, 0.6, 2.9, 0.75, DESK, { layer: 0 });                                // the desk
  iso.box(1.4, B.y0, 0, 0.12, B.y1 - B.y0, B.cut, LOW);                                        // near walls are cut low
  iso.box(-1.7, 1.6, 0, 1.8, 0.12, B.cut, LOW); iso.box(1.1, 1.6, 0, 0.3, 0.12, B.cut, LOW);
  for (const y of ROWS) for (const x of SEATX) {
    iso.box(x - 0.21, y - 0.22, 0.34, 0.42, 0.46, 0.1, GREEN, { bias: -0.39 });
    iso.box(x - 0.21, y + 0.24, 0.36, 0.42, 0.1, 0.44, GREEN, { bias: -0.58, faceColor: { 0: '#F3ECDF', 3: '#F3ECDF' } });
  }
}

// the lid: the roof and the upper part of three walls, one paper flap hinged on the far wall's top edge
const LID = (() => {
  const { x0, x1, y0, y1, z: Z, cut: c } = BOOTH, q = [];
  q.push({ pts: [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]], out: [0, 0, 1] });
  q.push({ pts: [[x1, y0, c], [x1, y1, c], [x1, y1, Z], [x1, y0, Z]], out: [1, 0, 0] });
  for (const [y, o] of [[y1, 1], [y0, -1]]) for (const [a, b, zb] of [[x0, 0.1, c], [0.1, 1.1, 1.95], [1.1, x1, c]]) q.push({ pts: [[a, y, zb], [b, y, zb], [b, y, Z], [a, y, Z]], out: [0, o, 0] });
  for (const y of [-1.1, -0.1, 0.9]) q.push({ pts: [[x1 + 0.002, y, 0.95], [x1 + 0.002, y + 0.7, 0.95], [x1 + 0.002, y + 0.7, 1.65], [x1 + 0.002, y, 1.65]], out: [1, 0, 0], glass: true });
  return q;
})();
function lid(g, t) {
  const go = ei(seg(t, 2.05, 2.8)); if (go >= 1) return;
  const rot = 2.6 * eio(seg(t, 1.25, 2.05)), c = Math.cos(rot), s = Math.sin(rot), hx = BOOTH.x0, hz = BOOTH.z;
  const dz = 0.2 * Math.sin(Math.PI * seg(t, 1.25, 2.05)) + 9 * go;
  const M = ([x, y, z]) => [hx + (x - hx) * c - (z - hz) * s - 5 * go, y - 3 * go, hz + (x - hx) * s + (z - hz) * c + dz];
  const parts = LID.map((q) => { const pts = q.pts.map(M), out = [q.out[0] * c - q.out[2] * s, q.out[1], q.out[0] * s + q.out[2] * c]; return { q, pts, out, d: pts.reduce((a, p) => a + p[0] + p[1] + p[2], 0) + (q.glass ? 0.5 : 0) }; }).sort((a, b) => a.d - b.d);
  for (const { q, pts, out } of parts) {
    const front = out[0] + out[1] + out[2] > 1e-6;
    if (q.glass) { if (front) facet(g, pts, null, { both: true, color: C.glass }); }
    else if (front) facet(g, pts, WALL, { out });
    else facet(g, pts, null, { both: true, color: out[1] > 0.5 ? hex(mix(C.wallIn, C.belly, 0.35)) : C.wallIn });   // the paper underside
  }
}

let LAY;
defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Serif CJK KR"'],
  setup() { LAY = PHRASES.map((p) => { const P = { x: p.x, y: p.y, z: 0, t0: p.t0, t1: 99, lines: [[[p.text, p.kind]]] }; return { p, P, L: phraseLayout(P) }; }); },
  draw(g, t, read) {
    iso.g = g; iso.cam = camAt(t);
    ground(g, t);
    for (const { p, P, L } of LAY) {
      floorType(g, t, P, L);
      if (t >= L.at(-1).tc + 0.3) { const b = phraseBox(P, L); read(p.id, p.text, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
    }
    place();
    for (const G of GROUPS) for (const p of G.people) person({ ...p, dur: G.dur }, t);
    iso.add(2.3, () => lid(g, t));   // after everyone inside the booth, before anyone in front of its door
    iso.flush();
  },
});
