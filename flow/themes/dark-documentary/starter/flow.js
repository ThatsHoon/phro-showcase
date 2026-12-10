import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, lerp, track, mulberry } from '/core/lib.js';
import * as E from '/themes/dark-documentary/engine.js';

// One job, one turn. Black: a scan surges across the plain and the receiving station exists (받기). The station becomes
// the source: a radial ping runs out over the ground, the range rings flash (처리). The ring reaches a mast far off that
// no scan has touched, and it is the one warm thing in the frame (결과); the camera pulls back and up to hold both.
const DUR = 4, PING = 1.35, HIT = 2.2;
const TGT = new THREE.Vector3(72, 0, -150), RANGE = Math.hypot(TGT.x, TGT.z);
const u = E.scanUniforms({ dir: [1, 0, -.35], centre: [0, 0] });
const scanAt = (t) => -95 + 60 * eo(seg(t, 0, .55)) + 38 * eo(seg(t, .55, 1.1)) + 12 * t;   // two surges on the beat, then a drift that never stops
const pingR = (t) => (t < PING ? 0 : 260 * (1 - Math.exp(-(t - PING) / .62)));

const hgt = (() => { const n = (x, z) => Math.sin(x * .031 + 1.3) * Math.cos(z * .027) + .6 * Math.sin(x * .071 - z * .053 + 2.1) + .35 * Math.sin(x * .13 + z * .11);
  return (x, z) => n(x, z) * 2.4 * Math.min(1, Math.hypot(x, z) / 40) * Math.min(1, Math.hypot(x - TGT.x, z - TGT.z) / 25) + Math.max(0, -z - 320) * .12; })();
TGT.y = hgt(TGT.x, TGT.z);

function build() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const gg = new THREE.PlaneGeometry(1400, 1400, 220, 220); gg.rotateX(-Math.PI / 2);
  const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hgt(p.getX(i), p.getZ(i)));
  gg.computeVertexNormals();
  scene.add(new THREE.Mesh(gg, E.groundMat(u, { contour: .8, ring: 25, grid: 10 })));
  const sky = E.stars(5000, 11); scene.add(sky);
  const steel = E.surfMat(u, { base: .05, gain: .9 }), dishM = E.surfMat(u, { base: .05, gain: 1, panel: [36, 8] }), line = E.lineMat(u, 1);
  const part = (geo, mat, x, y, z, parent = scene, thr = 25) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); E.edges(m, line, thr); return m; };
  // the receiving station: a hut, a tower, a dish looking up toward the far mast
  part(new THREE.BoxGeometry(14, 5, 8), steel, -10, 2.5, 6);
  part(new THREE.CylinderGeometry(1.6, 2.6, 18, 10), steel, 0, 9, 0);
  part(new THREE.BoxGeometry(6, 4, 6), steel, 0, 19.5, 0);
  const dish = new THREE.Group(); dish.position.set(0, 23, 0); dish.rotation.set(-.75, Math.atan2(TGT.x, TGT.z) + Math.PI, 0, 'YXZ'); scene.add(dish);
  const bowl = part(new THREE.SphereGeometry(13, 36, 10, 0, Math.PI * 2, 0, .62), dishM, 0, -10.5, 0, dish, 12); bowl.rotation.x = Math.PI; bowl.position.y = 10.5 + 1.2;
  for (const a of [0, 2.1, 4.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 11, 4), steel); l.position.set(Math.cos(a) * 3.5, -5.5, Math.sin(a) * 3.5); l.lookAt(0, -11, 0); l.rotateX(Math.PI / 2); dish.add(l); }
  part(new THREE.BoxGeometry(1.8, 1.8, 1.8), steel, 0, -11, 0, dish);
  // the far mast: lattice and a lamp house; its echo turns warm when the ping finds it
  const warm = E.surfMat(u, { base: .05, gain: .9, warm: true }), wline = E.lineMat(u, 1, { warm: true });
  const mast = new THREE.Group(); mast.position.copy(TGT); scene.add(mast);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(.7, 3.2, 26, 4, 6, true), warm); legs.position.y = 13; mast.add(legs);
  mast.add(new THREE.LineSegments(new THREE.WireframeGeometry(legs.geometry), wline)).position.y = 13;
  const head = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), warm); head.position.y = 27.5; mast.add(head); E.edges(head, wline);
  return { scene, sky };
}

// camera: [eye x, y, z, look x, y, z]: low and close with a slow push, then a pull back and up to hold station, rings and mast
const CAM = track([
  [0, [-46, 7, 54, 26, 16, -70]],
  [1.5, [-40, 7.5, 44, 30, 15, -78]],
  [HIT, [-44, 12, 52, 34, 10, -88]],
  [3.5, [-78, 62, 128, 40, -2, -90]],
  [DUR, [-80, 64, 131, 40, -2, -90]],
]);

defineFlow({
  dur: DUR,
  fonts: ['200 60px "Noto Sans CJK KR"', '300 30px "Noto Sans CJK KR"', '400 22px "Noto Sans Mono CJK KR"'],
  setup() {
    // ponytail: rendered at 2/3 of the frame and scaled up; software WebGL with bloom at full size is too slow for check
    return { world: build(), view: E.makeView(Math.round(W * 2 / 3), Math.round(H * 2 / 3)) };
  },
  draw(g, t, read, { world, view }) {
    const cam = view.camera, c = CAM(t);
    cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateMatrixWorld();
    u.camPos.value.copy(cam.position);
    u.S.value = scanAt(t); u.BI.value = 1 - .6 * seg(t, 2.6, DUR);
    u.PR.value = pingR(t); u.PA.value = t < PING ? 0 : lerp(1, .35, seg(t, PING, 3.2));
    u.RL.value = ss(seg(t, .5, 1.1));                                         // the subject keeps a cold rim once scanned
    const hit = seg(t, HIT - .05, HIT + .25); u.WARM.value = hit * (1 + 1.2 * Math.exp(-Math.max(0, t - HIT) * 5));
    // the sky behind the beam: the stars come in left to right on screen as the scan front crosses it
    world.sky.position.copy(cam.position);
    world.sky.material.uniforms.skyX.value = lerp(-.45, 1.3, ss(seg(t, .05, 1.5)));
    g.imageSmoothingQuality = 'high'; g.drawImage(view.frame(world.scene), 0, 0, W, H);

    // words: a thin title, one label per step beside its object, all written on by the scan
    E.quiet(g, 60, 40, 640, 190, .7);
    E.scanWrite(g, read, 'title', '작업 한 건', 96, 140, `200 60px ${E.SANS}`, 4, E.COL.hi, .96, seg(t, -.2, .35), 44);
    const st = E.project(cam, new THREE.Vector3(0, 23, 0)), tg = E.project(cam, new THREE.Vector3(TGT.x, TGT.y + 27.5, TGT.z));
    E.leaderTag(g, read, 'in', seg(t, .7, 1.2), st, -150, -60, '받기 · 신호 수신', 'RX 01 · RANGE 0 m');
    // 처리: the reading rides the ping's front on the ground, and is wiped as the ring passes the mast
    if (t >= PING && t < 3.4) {
      const r = u.PR.value, a = Math.atan2(TGT.z, TGT.x) + .55, pf = E.project(cam, new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      const k = seg(t, PING + .05, PING + .3), out = 1 - seg(t, 3.15, 3.35);
      E.scanWrite(g, out >= 1 ? read : null, 'do', '처리', pf[0] + 14, pf[1] - 14, `300 30px ${E.SANS}`, 2, E.COL.echo, .95 * out, k, 22);
    }
    E.leaderTag(g, read, 'out', seg(t, HIT + .15, HIT + .65), tg, 110, -70, '결과 · 찾음', `RANGE ${Math.round(RANGE)} m`, { col: E.COL.warm });
  },
});
