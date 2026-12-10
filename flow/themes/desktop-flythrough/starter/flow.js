import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { makeStage, pillCorners } from '/themes/desktop-flythrough/engine.js';
import { card, pill, rbox } from '/themes/desktop-flythrough/world.js';
import { makeMonster } from '/themes/desktop-flythrough/voxel.js';
import * as K from '/themes/desktop-flythrough/cards.js';
import { seg, ss, ei, eo, hash, V, pop, beatBounce, BEAT } from '/themes/desktop-flythrough/anim.js';

// One job, one turn. A ticket toy waits on its job card, bouncing on the beat (받기). The press drops on the downbeat and flattens it:
// pixel debris bursts out and rolls away (처리), and the same ticket pops out in the card's out-slot at half resolution, small and tidy
// (결과). Move: the press (STYLE.md §8). Camera: a low macro glide that holds through the slam, then rises to near top-down to read.
const DUR = 4, SLAM = 2.0, OUTPOP = 2.35, C = K.COL, TOP = .005;
const CARD = { c: V(0, 0, 0), w: .46, h: .32, yaw: -.04 };
const at = (u, v, y = TOP) => V(u / 1000 - CARD.w / 2, y, v / 1000 - CARD.h / 2).applyAxisAngle(V(0, 1, 0), CARD.yaw).add(CARD.c);

// the ticket: a paper sheet with a folded corner, ruled lines and a face (pure black pixels are eyes)
const TICKET = [
  '..WWWWWWWWWW....', '..WLLLLLLLLWW...', '..WLLLLLLLLWLW..', '..WLAAAAALLWWWW.', '..WLLLLLLLLLLLW.', '..WLKKLLLLKKLLW.',
  '..WLKKLLLLKKLLW.', '..WLLLLLLLLLLLW.', '..WLLLLPPLLLLLW.', '..WLLLLLLLLLLLW.', '..WLAAAAAAAALLW.', '..WLLLLLLLLLLLW.',
  '..WLAAAAAALLLLW.', '..WLLLLLLLLLLLW.', '..WWWWWWWWWWWWW.', '................'];
const PAL = { W: '#b9c4dc', L: '#fbfcff', A: C.accent, K: '#0d0d0d', P: '#f2a3b3' };
const half = (rows) => { const out = []; for (let j = 0; j < rows.length; j += 2) { let r = ''; for (let i = 0; i < rows[0].length; i += 2) { const b = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]]; if (b.includes('K')) r += 'K'; else { const n = {}; b.forEach((c) => (n[c] = (n[c] || 0) + 1)); r += Object.entries(n).sort((a, b2) => b2[1] - a[1])[0][0]; } } out.push(r); } return out; };
const art = (rows) => { const cells = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') cells.push([i, j, PAL[ch]]); })); return { w: rows[0].length, h: rows.length, cells }; };

// the job card: head, the place the ticket stands, a dashed out-slot
function jobCard() {
  const [cv, x] = K.canvas(460, 320, 3);
  K.cardBase(x, 460, 320, 'job 0417', '작업 한 건', { headH: 92, tagSize: 18, cnSize: 24 });
  x.strokeStyle = C.line; x.lineWidth = 3; K.rr(x, 30, 112, 190, 180, 14); x.stroke();
  K.txt(x, 'IN', 46, 274, { size: 16, wt: 600, col: C.mute, ls: 3 });
  x.setLineDash([10, 8]); x.strokeStyle = C.accent; x.lineWidth = 3; K.rr(x, 250, 112, 180, 180, 14); x.stroke(); x.setLineDash([]);
  K.txt(x, 'OUT', 266, 274, { size: 16, wt: 600, col: C.accent, ls: 3 });
  return cv;
}

const KEYS = [
  [0.0, 'ticket', .66, .46, .44, 34],
  [1.2, 'ticket', .62, .34, .48, 34],
  [1.75, 'ticket', .63, .3, .52, 34, null, { ease: 1 }],   // rests before the slam
  [2.35, 'ticket', .65, .28, .54, 34, null, { ease: 1 }],
  [3.45, 'card', .66, .04, .98, 34, null, { ease: 1 }],   // rise to read the card from above
  [DUR, 'card', .655, .03, .99, 34],
];
const SHAKES = [[SLAM, .006, 8]];

defineFlow({
  dur: DUR,
  fonts: ["600 40px 'Liberation Mono'", "700 40px 'Liberation Sans'", "700 40px 'Noto Sans KR'", "800 40px 'Noto Sans KR'"],
  setup() {
    const S = makeStage({ mat: [1.8, 1.2] }), { world, ctx } = S, { scene } = world;
    const cd = card(world, jobCard(), CARD.w, CARD.h); cd.position.copy(CARD.c); cd.rotation.y = CARD.yaw; scene.add(cd);
    // a few desk things around the edges, so every close shot has something soft in front or behind
    const mat = (c, r = .6, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
    for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(rbox(.11, .0016, .11, .002), mat(i === 3 ? '#f4d27a' : '#f2c14e', .85)); n.position.set(-.42, .0008 + i * .0016, -.3); n.rotation.y = .25 + i * .03; n.castShadow = n.receiveShadow = true; scene.add(n); }
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), mat('#2a3042', .35)); pen.rotation.set(0, .7, Math.PI / 2); pen.position.set(.38, .0065, .24); pen.castShadow = true; scene.add(pen);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(.052, .048, .1, 40), mat('#f3efe7', .45)); mug.position.set(.42, .05, -.3); mug.castShadow = mug.receiveShadow = true; scene.add(mug);
    // the press: a heavy ink plate on a rod
    const press = new THREE.Group(); scene.add(press);
    const plate = new THREE.Mesh(rbox(.15, .03, .15, .008), mat(C.ink, .4)); plate.castShadow = true; press.add(plate);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .6, 16), mat('#aab2c3', .3, { metalness: .5 })); rod.position.y = .315; press.add(rod);
    // cast, debris, the impact ring
    const big = makeMonster(art(TICKET), .0062, 'ticket', .9), small = makeMonster(art(half(TICKET)), .0074, 'out', .9);
    scene.add(big.root, small.root);
    const DEB = [...Array(24)].map((_, k) => { const a = k / 24 * Math.PI * 2 + hash(k) * .4; return { dir: V(Math.cos(a), 0, Math.sin(a) * .7), sp: .16 + hash(k * 3.1) * .2, up: .3 + hash(k * 7.7) * .4, col: ['#fbfcff', C.accent, '#b9c4dc', '#f2a3b3'][k % 4] }; });
    const debris = new THREE.InstancedMesh(rbox(.0062, .0062, .0062, .0012), new THREE.MeshStandardMaterial({ roughness: .5 }), DEB.length); debris.castShadow = true; scene.add(debris);
    DEB.forEach((d, k) => debris.setColorAt(k, new THREE.Color(d.col)));
    const ring = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 96), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2; scene.add(ring);
    const pills = { in: pill(world, '받기', { h: .03, size: 44, font: K.SANS, wt: 800 }), work: pill(world, '처리', { h: .03, size: 44, bg: C.ink, font: K.SANS, wt: 800 }), out: pill(world, '결과 1건', { h: .04, size: 44, bg: C.green, font: K.SANS, wt: 800 }) };
    Object.values(pills).forEach((m) => { m.castShadow = false; m.renderOrder = 3; });

    const P_IN = at(125, 205), P_OUT = at(340, 205), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    ctx.subj.ticket = () => P_IN.clone().add(V(.03, .045, 0));
    ctx.subj.card = () => at(230, 175, .01);
    ctx.update = (t) => {
      // 받기: the ticket waits, bouncing on the beat, blinking once
      const bb = beatBounce(t, 0, SLAM - .35, .014);
      const flat = ss(seg(t, SLAM - .06, SLAM));   // squashed under the plate
      big.set({ pos: P_IN.clone().add(V(0, bb.y, 0)), yaw: .25, sq: bb.sq * (1 - .8 * flat), vis: t < SLAM + .08 });
      big.blink(t > .9 && t < 1.02);
      // the press: wind up (lifts a little), drops with an ease-in, lands on the downbeat, jolts, rises away
      const plateY = t < SLAM - .5 ? .26 : t < SLAM - .3 ? .26 + .02 * ss(seg(t, SLAM - .5, SLAM - .3)) : t < SLAM ? .28 - (.28 - .02) * ei(seg(t, SLAM - .3, SLAM)) : .02 + 1.2 * ei(seg(t, SLAM + .3, SLAM + 1.0));   // lifts away out of frame
      press.position.copy(P_IN).setY(TOP + .015 + plateY);
      // 처리: debris bursts out and rolls away
      DEB.forEach((d, k) => {
        const u = t - SLAM, vis = u > 0;
        const r = vis ? d.sp * (1 - Math.exp(-u * 3.2)) : 0, y = vis ? Math.max(0, d.up * u - 2.4 * u * u) * .25 : -1;
        p.copy(P_IN).addScaledVector(d.dir, .055 + r).setY(vis ? TOP + .003 + y : -1);
        q.setFromAxisAngle(V(0, 1, 0), u * 4 + k); m4.compose(p, q, s1); debris.setMatrixAt(k, m4);
      });
      debris.instanceMatrix.needsUpdate = true;
      const ru = seg(t, SLAM, SLAM + 1); ring.visible = ru > 0 && ru < 1; ring.scale.setScalar(.03 + .32 * eo(ru)); ring.material.opacity = .85 * (1 - ru); ring.position.copy(P_IN).setY(TOP + .0008);
      // 결과: the same ticket pops out in the out-slot at half resolution, then keeps time
      const pp = pop(t, OUTPOP, .45, .05), ob = beatBounce(t, OUTPOP + .45 + BEAT, DUR - .5, .01);
      small.set({ pos: P_OUT.clone().add(V(0, pp.y + ob.y, 0)), yaw: .1, e: pp.e, hinge: pp.hinge, sq: pp.sq * ob.sq, vis: t >= OUTPOP });
      small.blink(t > 3.2 && t < 3.32);
      // pills: camera-facing tags, each while its step is the subject
      pills.in.visible = t < SLAM - .4; pills.in.position.copy(P_IN).add(V(0, .135, 0));
      pills.work.visible = t >= SLAM - .4 && t < SLAM + .9; pills.work.position.copy(P_IN).add(V(-.135, 0, .02)).setY(TOP + .07);   // low beside where the plate lands, clear of the rod and inside the frame
      pills.out.visible = t >= OUTPOP + .3; pills.out.position.copy(P_OUT).add(V(0, .1, -.01));
    };
    ctx.late = () => Object.values(pills).forEach((m) => m.face(S.world.camera));
    S.keys(KEYS, SHAKES);
    return { S, pills, t0: { in: [0, SLAM - .4], work: [SLAM - .4, SLAM + .9], out: [OUTPOP + .3, 99] } };
  },
  draw(g, t, read, { S, pills, t0 }) {
    const pic = S.frame(t);
    g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H);
    const text = { in: '받기', work: '처리', out: '결과 1건' };
    for (const k of Object.keys(pills)) {
      if (t < t0[k][0] || t >= t0[k][1]) continue;
      const b = S.box(pillCorners(pills[k]));
      if (b) read(k, text[k], b.x, b.y, b.w, b.h);
    }
  },
});
