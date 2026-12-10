import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss } from '/core/lib.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from '/themes/teardown/engine.js';
import { rrect, shapeFrom, hexSpacer, screwGeometry } from '/themes/teardown/parts.js';

// One job, one turn, told as a teardown: a closed module turns on the seamless; the screws rise in a wave, then the lid,
// then the board lifts off its spacers while the camera pushes down into the stack; leaders land on three parts of the
// board in the order a signal crosses it (connector in, chip, LED out), and the LED lights inside the open product.
// The module is a placeholder built from plain shapes and says so on screen: a real flow builds its product from its own
// CAD, layout and BOM files (parts.js, pcbtex.js, comps.js) and shows only numbers those files give.
const DUR = 4, LEDON = 2.75;
const LIFT = {   // top first, 0.15–0.2 s apart; repeated screws fan out in a wave from one corner
  screw: { up: .55, upDur: .9, wave: .25, off: 44 }, lid: { up: .75, upDur: 1.0, off: 32 }, board: { up: .95, upDur: 1.0, off: 14 }, spacer: { up: 1.1, upDur: .9, off: 5 },
};
const CAM = T.camTrack([
  ['o', 0, -38, 34, 230, [0, 10, 0], 26, 0],
  ['o', .9, -30, 32, 245, [0, 22, 0], 26, 90],
  ['o', 2.1, -14, 24, 190, [4, 24, 2], 26, 170],
  ['o', 3.5, -6, 21, 170, [6, 24, 2], 26, 190],
  ['o', 4, -5.6, 20.8, 169, [6, 24, 2], 26, 190],
]);

function build(S) {
  const { M, root, shadowy } = S, L = {};
  for (const k of ['case', 'spacer', 'board', 'lid', 'screw']) { L[k] = new THREE.Group(); root.add(L[k]); }
  const slab = (shape, depth, mat, y) => { const m = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }), mat)); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const outer = rrect(84, 54, 6, 6), CORN = [[-36, -21], [36, -21], [-36, 21], [36, 21]];
  // case: a 2 mm floor and 2 mm walls, 16 mm high
  L.case.add(slab(shapeFrom(outer), 2, M.caseMat, 0), slab(shapeFrom(outer, [rrect(80, 50, 4, 6)]), 14, M.caseMat, 2));
  // spacers and the board on them
  const sg = hexSpacer(6, 3.5), scr = screwGeometry();
  for (const [x, z] of CORN) { const s = shadowy(new THREE.Mesh(sg, M.brass)); s.position.set(x, 2, z); s.rotation.y = .3; L.spacer.add(s); }
  const holes = CORN.map(([x, z]) => ({ c: [x, z], r: 1.1 }));
  L.board.add(slab(shapeFrom(rrect(78, 48, 3, 6), [], holes), 1.6, M.mask, 8));
  const part = (w, d, h, mat, x, z) => { const m = shadowy(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.3, h / 2 - .01)), mat)); m.position.set(x, 9.6 + h / 2, z); L.board.add(m); return m; };
  const P = { in: part(9, 12, 3.2, M.steel, -34, 0), chip: part(7, 7, .9, M.mold, 4, -2), out: part(3.2, 2.8, 1.0, M.led, 28, 12) };
  for (let i = 0; i < 6; i++) part(1.0, .5, .5, i % 2 ? M.ceramic : M.mold, -12 + i * 3.2, 10);
  for (let i = 0; i < 4; i++) part(1.6, .8, .6, M.ceramic, 14, -12 + i * 2.4);
  for (const [x, z] of CORN) { const r = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, .1, 20), M.gold); r.position.set(x, 9.65, z); L.board.add(r); }
  // lid and screws
  L.lid.add(slab(shapeFrom(outer, [], CORN.map(([x, z]) => ({ c: [x, z], r: 1.2 }))), 2, M.plastic, 16));
  const screws = CORN.map(([x, z]) => { const s = shadowy(new THREE.Mesh(scr, M.screw)); s.position.set(x, 18, z); L.screw.add(s); return { s, rank: Math.hypot(x + 36, z + 21) / Math.hypot(72, 42) }; });
  return { L, P, screws };
}

defineFlow({
  dur: DUR,
  fonts: ['500 34px "Noto Sans KR"', '500 20px "DejaVu Sans Mono"'],
  setup() {
    // ponytail: WebGL draws at 2/3 size without post (software rendering); pictures are kept by their time, as check asks for times more than once
    const S = T.makeStudio(Math.round(W * 2 / 3), Math.round(H * 2 / 3), { frame: [W, H], post: false, shadow: 1024 });
    return { S, ...build(S), kept: new Map() };
  },
  draw(g, t, read, st) {
    const { S, L, P, screws } = st, key = Math.round(t * 1000);
    S.look(CAM(t));
    const hold = 1 - seg(t, 1.9, 2.3);   // layers float while apart, then hold still for the macro labels
    const y = (k, rank = 0) => { const e = T.lift(t, LIFT[k], rank); return LIFT[k].off * e + T.float(t, e, k.length, hold); };
    for (const k of ['lid', 'board', 'spacer']) L[k].position.y = y(k);
    for (const c of screws) c.s.position.y = 18 + y('screw', c.rank);
    S.root.updateMatrixWorld(true);
    const on = ss(seg(t, LEDON, LEDON + .35));
    P.out.material.emissiveIntensity = 3 * on;
    if (!st.kept.has(key)) {
      const k = document.createElement('canvas'); k.width = S.canvas.width; k.height = S.canvas.height; k.getContext('2d').drawImage(S.render(), 0, 0);
      if (st.kept.size >= 72) st.kept.delete(st.kept.keys().next().value);
      st.kept.set(key, k);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(st.kept.get(key), 0, 0, W, H);
    T.vignette(g, W, H);
    const wp = (m) => { const v = new THREE.Vector3(); m.getWorldPosition(v); return S.proj(v.x, v.y + .8, v.z); };
    T.glow(g, wp(P.out), 120, '255,181,113', on);
    // identity line: this is a placeholder, not a product
    g.font = `500 22px ${T.MONO}`; g.fillStyle = 'rgba(241,239,233,.55)'; g.fillText('PLACEHOLDER MODEL · 자리표시 모형', 96, 96);
    // leaders land on the parts in the signal's order; the column's x never moves
    const LX = 1400;
    T.label(g, read, t, { id: 'in', t0: 1.85, a: wp(P.in), lx: LX, ly: 430, idx: '01', name: '받기 · 커넥터', spec: 'J1' });
    T.label(g, read, t, { id: 'chip', t0: 2.2, a: wp(P.chip), lx: LX, ly: 560, idx: '02', name: '처리 · 칩', spec: 'U1' });
    T.label(g, read, t, { id: 'out', t0: LEDON, a: wp(P.out), lx: LX, ly: 690, idx: '03', name: '결과 · LED', spec: 'D1 · ON' });
  },
});
