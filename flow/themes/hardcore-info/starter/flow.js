import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo, ei, mulberry } from '/core/lib.js';
import * as L from '/themes/hardcore-info/engine.js';

// One small module, closed. A section plane sweeps along it and the drawing is cut out of the paper. The orange signal
// pulses at the input socket (받기); on the beat the cover and the board lift apart, and the signal runs along its one
// trace into the chip (처리), through it and on to the output lens, which floods orange and sends out arcs (결과).
// Units are millimetres; the one accent is the path.
const { rr, rrHole, slab, box, cyl, setS, trace, add, PAL, FONT } = L;
const lines = L.createLines({ frameW: W, frameH: H });
const { scene, mat } = lines;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const K = { sweep: [-0.35, 1.0], ping: 0.85, lift: 1.0, step: 0.31, liftDur: 0.8, path: [1.45, 2.55], flood: [2.5, 2.95] };
const ctl = L.pathCtl(0.78);
const M = {
  shell: mat(0xfbfbf9), tray: mat(0xededea), board: mat(0xe9e9e5), pas: mat(0xbcbcb8), chip: mat(0x3e3e3d), mid: mat(0x9a9a97),
  metal: mat(0xdcdcd8), plastic: mat(0xb0b0ac, 4), acc: mat(0xff4d1a, 3, { hex0: 0xd8d8d4, ctl }), lens: mat(0xff4d1a, 3, { hex0: 0xf2f2ee, ctl }),
};
const root = new THREE.Group(); scene.add(root);
const layer = () => { const g = new THREE.Group(); root.add(g); return g; };
const Gb = layer(), Gp = layer(), Gc = layer();
const TOP = 4.2;                                   // board top, in board-layer coordinates (board sits at y 3)
// base tray: floor + walls, a cut-out for the socket at the left end and for the lens at the right
{
  add(Gb, [slab(rr(120, 70, 8), 2)], M.tray);
  const wall = rr(120, 70, 8); wall.holes.push(rrHole(116, 66, 6)); add(Gb, [slab(wall, 12, 2)], M.shell);
  add(Gb, [cyl(2.4, 3, -52, 2, -27), cyl(2.4, 3, 52, 2, -27), cyl(2.4, 3, -52, 2, 27), cyl(2.4, 3, 52, 2, 27)], M.metal);
}
// board: chip, a field of seeded passives, the socket, the trace and the lens
const P = { socket: [-57, TOP + 3, 0], chip: [6, TOP + 2.2, -2], lens: [44, TOP + 4, 16] };
{
  add(Gp, [slab(rr(112, 62, 4), 1.2, 3)], M.board);
  add(Gp, [box(20, 2.2, 20, 6, TOP, -2)], M.chip);
  add(Gp, [box(15, 0.08, 15, 6, TOP + 2.2, -2)], M.mid);
  const R = mulberry(7), pas = [], ic = [], keep = [[-4, 16, -12, 8], [-62, -48, -8, 8], [34, 54, 6, 26], [-50, -2, -4, 4], [14, 40, -6, 18]];
  for (let n = 0, tries = 0; n < 140 && tries < 4000; tries++) {
    const big = R() < 0.12, w = big ? 3 + R() * 3 : 0.7 + R() * 0.9, d = big ? w * (0.7 + R() * 0.4) : w * 0.5;
    const x = -52 + R() * 104, z = -28 + R() * 56;
    if (keep.some(k => x > k[0] - w && x < k[1] + w && z > k[2] - d && z < k[3] + d)) continue;
    keep.push([x - w / 2 - 0.4, x + w / 2 + 0.4, z - d / 2 - 0.4, z + d / 2 + 0.4]);
    (big ? ic : pas).push(box(w, big ? 0.6 : 0.35, d, x, TOP, z)); n++;
  }
  add(Gp, pas, M.pas); add(Gp, ic, M.chip);
  add(Gp, [box(9, 6, 12, -56, TOP - 0.2, 0)], M.metal);
  const acc = [];
  acc.push(setS(box(3, 3.2, 8.4, -61, TOP + 1.2, 0), () => 0.0));                       // the socket's tongue
  acc.push(...trace([[-51.5, 0], [-24, 0], [-18, -2], [-4, -2]], 0.02, 0.36, TOP));
  acc.push(...trace([[16, -2], [24, 8], [24, 16], [37, 16]], 0.46, 0.77, TOP));
  add(Gp, acc, M.acc);
  const lens = cyl(7, 4, P.lens[0], TOP, P.lens[2], 40);
  setS(lens, (x, y, z) => lerp(0.78, 1, clamp(Math.hypot(x - P.lens[0] + 7, z - P.lens[2]) / 14)));   // floods from its feed side
  add(Gp, [lens], M.lens);
  add(Gp, [cyl(8.2, 1.2, P.lens[0], TOP, P.lens[2], 40)], M.mid);
}
// cover: a plate with a window over the chip and four screws
{
  const s = rr(120, 70, 8); s.holes.push(rrHole(34, 26, 4, 6, 2));
  add(Gc, [slab(s, 1.6, 14)], M.shell);
  add(Gc, [cyl(2.2, 0.7, -52, 15.6, -27), cyl(2.2, 0.7, 52, 15.6, -27), cyl(2.2, 0.7, -52, 15.6, 27), cyl(2.2, 0.7, 52, 15.6, 27)], M.metal);
  add(Gc, [slab(rr(14, 8, 2, 44, -16), 0.4, 15.6)], M.plastic);
}

// lift on the beat: fast start, a long settle with one small overshoot
const settle = (u) => u <= 0 ? 0 : u >= 1 ? 1 : eio(Math.min(1, u / 0.78)) + Math.sin(Math.PI * seg(u, 0.62, 1)) * 0.025;
const lift = (i, t) => settle(seg(t, K.lift + i * K.step, K.lift + i * K.step + K.liftDur));
const clip = new THREE.Plane();
const CAM = [[0, 36, 18, 400], [1.0, 30, 22, 390], [2.2, 20, 36, 440], [3.6, 12, 40, 455]];
function camAt(t) {
  let i = 1; while (i < CAM.length - 1 && t > CAM[i][0]) i++;
  const a = CAM[i - 1], b = CAM[i], k = eio(seg(t, a[0], b[0]));
  return { az: lerp(a[1], b[1], k), el: lerp(a[2], b[2], k), dist: Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k)), target: V3(0, 14 + 12 * lift(1, t), 0), ox: -170, oy: -20 };
}
function pose(t) {
  Gc.position.y = 34 * lift(0, t); Gp.position.y = 15 * lift(1, t);
  root.updateMatrixWorld(true);
  const a = seg(t, K.path[0], K.path[1]);
  ctl.uPath.value = t < K.path[0] ? 0.008 * seg(t, K.ping, K.ping + 0.2) : 0.78 * (0.45 * a + 0.55 * a * a * (3 - 2 * a));
  ctl.uUmax.value = 0.78 + 0.225 * eo(seg(t, K.flood[0], K.flood[1]));
  const c = lerp(-30, 66, eio(seg(t, K.sweep[0], K.sweep[1])));
  clip.set(V3(-1, 0, 0), c);
  return { camera: camAt(t), clip: c < 65 ? [clip] : [], cut: c };
}
const at = (G, p) => lines.proj(V3(...p).applyMatrix4(G.matrixWorld));

L.fastTexts(defineFlow({
  dur: 4,
  fonts: [`700 34px "Noto Sans KR"`, `400 16px "Ubuntu Sans Mono"`],
  draw(g, t, read) {
    L.paper(g, W, H);
    const st = pose(t);
    g.drawImage(lines.render(t, pose), 0, 0, W, H);
    // the section plane while it sweeps: a dashed rectangle and its name, as texture
    if (st.cut < 64) {
      const cs = [[st.cut, -1, 38], [st.cut, 18, 38], [st.cut, 18, -38], [st.cut, -1, -38]].map(p => lines.proj(V3(...p)));
      g.save(); g.strokeStyle = '#8f8e8a'; g.setLineDash([5, 4]); g.beginPath(); cs.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.restore();
    }
    const pg = seg(t, K.ping, K.ping + 0.6);
    if (pg > 0 && pg < 1) { const p = at(Gp, P.socket); g.save(); g.strokeStyle = PAL.accent; g.lineWidth = 2 * (1 - pg) + 0.5; g.globalAlpha = 1 - pg; g.beginPath(); g.arc(p[0], p[1], 8 + 40 * eo(pg), 0, Math.PI * 2); g.stroke(); g.restore(); }
    const hc = seg(t, 1.95, 2.45);
    if (hc > 0 && hc < 1) { const p = at(Gp, P.chip); g.save(); g.strokeStyle = PAL.accent; g.lineWidth = 2 * (1 - hc) + 0.5; g.globalAlpha = 1 - hc; g.beginPath(); g.arc(p[0], p[1], 14 + 60 * eo(hc), 0, Math.PI * 2); g.stroke(); g.restore(); }
    // each name sits in clear paper, its leader running to a dot on the part it names
    const to = (a, x, y) => ({ dx: x - a[0], dy: y - a[1] });
    const aIn = at(Gp, [-61, TOP + 4, 0]), aWork = at(Gp, [-2, TOP + 2.2, -10]), lp = at(Gp, [P.lens[0], TOP + 4, P.lens[2]]);
    L.tag(g, read, 'in', aIn, t - 0.75, { ...to(aIn, 330, 860), name: '받기', spec: 'INPUT SOCKET', accent: true });
    L.tag(g, read, 'work', aWork, t - 1.95, { ...to(aWork, 860, 960), name: '처리', spec: 'ONE CHIP, ONE PASS', accent: true });
    const cc = at(Gp, [0, TOP, 0]);
    L.arcs(g, lp, [lp[0] - cc[0], lp[1] - cc[1] - 120], t, eo(seg(t, K.flood[0] + 0.2, K.flood[1] + 0.4)));
    L.tag(g, read, 'out', lp, t - 2.75, { ...to(lp, 1560, 190), name: '결과', spec: 'OUTPUT LENS', accent: true });
  },
}), lines);
