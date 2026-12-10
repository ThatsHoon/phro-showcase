import { defineFlow, W, H } from '/core/flow.js';
import { involute, circle, hull, slab } from '/themes/precise-mechanism/gears.js';
import { mechanism, cutSet, setWedge, meshPhase, W2S, label, PAL, TAU, deg } from '/themes/precise-mechanism/engine.js';
import * as THREE from 'three';

// One job, one turn: "section with hatching" then "dye by system". A grey gearbox with a crank: the crank takes its
// yellow as the work comes in (받기); a wedge cuts the housing open and green runs wheel by wheel along the force (처리);
// the output wheel takes violet and its pointer lands on the mark in the accent (결과). Ratios are true: 12:36, 12:30.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a)), ss = u => u * u * (3 - 2 * u), eo = u => 1 - Math.pow(1 - u, 3);
const MOD = 1.2, ZA = 12, ZB = 36, Zb = 12, ZC = 30;
const RATIO = (ZB / ZA) * (ZC / Zb);                                       // 7.5 input turns per output turn
const P2D = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const A = [-40, 8], B = P2D(A, MOD * (ZA + ZB) / 2, deg(-12)), C = P2D(B, MOD * (Zb + ZC) / 2, deg(48));
const HC = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];                         // the housing's axis (the wedge turns about it)
const TURNS = 3;                                                           // input turns: a whole number, so the train ends meshed
const theta = t => TAU * TURNS * (1 - Math.pow(1 - clamp(t / 3.5), 2));   // the crank: fastest at the start, settles to a stop
const OUT0 = deg(200);                                                     // pointer start; it ends TURNS/RATIO of a turn later
const cyl = (r, h, n = 48) => { const g = new THREE.CylinderGeometry(r, r, h, n); g.translate(0, h / 2, 0); return g; };
const SANS = '"Noto Sans CJK KR"';

function build() {
  const M = mechanism(W, H, { scale: 2 / 3 });
  const housing = cutSet(.5);
  const gA = involute(ZA, MOD, { steps: 5 }), gB = involute(ZB, MOD, { steps: 5 }), gb = involute(Zb, MOD, { steps: 5 }), gC = involute(ZC, MOD, { steps: 5 });
  // the frame: a base plate in the neutral, with its contact shadow
  const plate = hull([[...A, 13], [...B, gB.ra + 5], [...C, gC.ra + 5]], 96);
  M.add(slab(W2S(plate), [], 1.5, 0), 'frame', -1.5); M.shadow(plate, -1.9);
  // power: the crank and its pinion
  const crank = new THREE.Group(); crank.position.set(A[0], 0, A[1]); M.root.add(crank);
  M.add(slab(gA.pts, [], 2.2, 0), 'power', .6, [0, 0], 0, { parent: crank });
  M.add(cyl(1.4, 4.2), 'power', 0, [0, 0], 0, { parent: crank });
  M.add(slab(W2S(hull([[0, 0, 2.6], [11, 0, 1.8]], 40)), [], 1, 0), 'power', 3.6, [0, 0], 0, { parent: crank });
  M.add(cyl(1.7, 7), 'power', 4.6, [11, 0], 0, { parent: crank });
  // transmission: the big wheel and its pinion on one arbor
  const arbB = new THREE.Group(); arbB.position.set(B[0], 0, B[1]); M.root.add(arbB);
  const phB = meshPhase(A, ZA, 0, B, ZB);
  M.add(slab(gB.pts, [], 1.3, 0), 'trans', 1, [0, 0], -phB, { parent: arbB, g: 'wheelB' });
  M.add(slab(gb.pts, [], 1.4, 0), 'trans', 2.5, [0, 0], 0, { parent: arbB, g: 'pinionB' });
  M.add(cyl(1, 6.6), 'trans', 0, [0, 0], 0, { parent: arbB, g: 'pinionB' });
  // control: the output wheel, its arbor through the lid, the pointer
  const arbC = new THREE.Group(); arbC.position.set(C[0], 0, C[1]); M.root.add(arbC);
  const phC = meshPhase(B, Zb, 0, C, ZC);
  M.add(slab(gC.pts, [], 1.4, 0), 'reg', 2.5, [0, 0], -phC, { parent: arbC });
  M.add(cyl(1.1, 9.6), 'reg', 0, [0, 0], 0, { parent: arbC });
  const pointer = new THREE.Group(); pointer.rotation.y = -OUT0; arbC.add(pointer);   // it turns with arbor C from OUT0
  M.add(slab(W2S(hull([[-3, 0, 1.6], [0, 0, 2.2], [15, 0, .5]], 40)), [], .7, 0), 'reg', 9.6, [0, 0], 0, { parent: pointer, g: 'pointer' });
  // the housing over the train: a wall and a lid, both cut by the wedge (hatched where cut); scale ticks on the lid
  const outer = hull([[...B, gB.ra + 2.4], [...C, gC.ra + 2.4]], 96).map(([x, z]) => [x - HC[0], z - HC[1]]);
  const inner = hull([[...B, gB.ra + 1.2], [...C, gC.ra + 1.2]], 96).map(([x, z]) => [x - HC[0], z - HC[1]]);
  M.add(slab(W2S(outer), [W2S(inner)], 7.6, 0), 'frame', 0, HC, 0, { cut: housing, g: 'house' });
  M.add(slab(W2S(inner), [circle(1.4, 32, C[0] - HC[0], -(C[1] - HC[1]))], .8, 0), 'frame', 7.6, HC, 0, { cut: housing, g: 'house' });
  const end = OUT0 + TAU * TURNS / RATIO;
  for (let i = 0; i <= 8; i++) {
    const a = OUT0 + (end - OUT0) * i / 8, last = i === 8, r0 = last ? 10.5 : 12, r1 = 15.5;
    M.add(slab(W2S(hull([[Math.cos(a) * r0, Math.sin(a) * r0, last ? .7 : .35], [Math.cos(a) * r1, Math.sin(a) * r1, last ? .7 : .35]], 24)), [], .25, 0), 'frame', 8.4, C, 0, last ? { hex: PAL.ink, g: 'mark' } : { g: 'tick', cut: housing });
  }
  // dye origins: where the energy enters each part
  M.dye('power').O.value.set(A[0] + 11, 11.6, A[1]);
  const mAB = P2D(A, MOD * ZA / 2, Math.atan2(B[1] - A[1], B[0] - A[0])), mBC = P2D(B, MOD * Zb / 2, Math.atan2(C[1] - B[1], C[0] - B[0]));
  M.dye('wheelB').O.value.set(mAB[0], 1.6, mAB[1]); M.dye('pinionB').O.value.set(B[0], 3, B[1]);
  M.dye('reg').O.value.set(mBC[0], 3, mBC[1]); M.dye('pointer').O.value.set(C[0], 10, C[1]);
  return { M, housing, crank, arbB, arbC, pointer, phB, phC };
}

// the dye: a front radius growing from 0 over `dur` from t0 (R < 0 before: the neutral; huge after: the system colour)
const front = (t, t0, dur, r) => (t < t0 ? -1 : t >= t0 + dur ? 1e3 : r * eo(seg(t, t0, t0 + dur)) + .05);

defineFlow({
  dur: 4,
  fonts: [`700 40px ${SANS}`, `500 40px ${SANS}`, '400 22px "DejaVu Sans Mono"'],
  setup: build,
  draw(g, t, read, S) {
    const { M } = S, th = theta(t), aB = -th * ZA / ZB, aC = -aB * Zb / ZC;
    S.crank.rotation.y = -th; S.arbB.rotation.y = -aB; S.arbC.rotation.y = -aC;
    // 받기: the crank takes its colour from the knob down
    M.dye('power').R.value = front(t, .25, .7, 16);
    // camera: a slow orbit that cranes down toward the cut
    const k = ss(seg(t, 0, 4));
    M.orbit(58 - 14 * k, -26 + 14 * k, 255 - 25 * k, [HC[0] - 34 + 6 * k, 2, HC[1] + 4]);
    // the turn: the housing opens by a wedge facing the camera, hatched where it is cut
    const open = deg(150) * ss(seg(t, .95, 1.7));
    setWedge(S.housing, HC, Math.atan2(M.cam.position.z - HC[1], M.cam.position.x - HC[0]) + Math.PI, open);
    // 처리: the colour follows the force, mesh to wheel to pinion
    M.dye('wheelB').R.value = front(t, 1.45, .55, 30); M.dye('pinionB').R.value = front(t, 1.85, .35, 9);
    // 결과: the output wheel, then the pointer; at rest it lands on the mark and takes the accent
    M.dye('reg').R.value = front(t, 2.15, .5, 26);
    const pu = M.dye('pointer'); pu.R.value = front(t, 2.55, .4, 20);
    pu.colB.value.set(t > 3.3 ? PAL.accent : PAL.reg);
    M.print(g);
    // labels: one primary at a time; what was explained steps back to grey
    const knob = M.scr([S.crank.position.x + 11 * Math.cos(th), 11.6, S.crank.position.z + 11 * Math.sin(th)]);
    label(g, read, 'in', '받기', knob, [300, 300], seg(t, .55, 1.0), { hue: PAL.power, back: t > 1.9 ? 1 : 0, note: 'INPUT  12T' });
    const fa = Math.atan2(M.cam.position.z - B[1], M.cam.position.x - B[0]) + .7, wb = M.scr([B[0] + 12 * Math.cos(fa), 2.3, B[1] + 12 * Math.sin(fa)]);   // a point of the big wheel inside the cut
    label(g, read, 'work', '처리', wb, [300, 560], seg(t, 1.9, 2.35), { hue: PAL.trans, back: t > 3.0 ? 1 : 0, note: '36T : 12T' });
    const tip = M.scr([C[0], 10, C[1]]);
    label(g, read, 'out', '결과', tip, [1640, 120], seg(t, 2.85, 3.3), { hue: t > 3.3 ? PAL.accent : PAL.reg, note: `1 : ${RATIO}` });
    g.font = '400 18px "DejaVu Sans Mono"'; g.fillStyle = PAL.grey; g.textAlign = 'left';
    g.fillText('FIG. 1  ·  ONE JOB THROUGH A 1 : 7.5 TRAIN', 112, H - 64);
  },
});
