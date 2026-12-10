import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, back } from '/core/lib.js';
import * as E from '/themes/crayon-world/engine.js';

// The camera is the job, never shown: a letter just taken in (받기) skims low over the grass and down the path,
// straight to the mailbox slot (처리). At the slot it stops, and the mailbox's flag springs up (결과); the camera eases
// back and up until the whole garden is in the drawing. The words are printed on a strip of paper the sky leaves blank.
const DUR = 4, IN = 2.1, FLAG = 2.2;
const P = E.BOX;
const R = {
  sky: E.region({ col: P.sky, p: .45, ang: .12, gap: 14, w: 14, ow: 0, cross: 1 }),
  ground: E.region({ col: P.grass, p: .5, ang: .08, gap: 13, w: 13, ow: 0 }),
  far: E.region({ col: P.olive, p: .6, ang: .3, gap: 12, w: 13, ow: 7 }),
  hill: E.region({ col: P.grass, p: .72, ang: .2, gap: 11, w: 13, ow: 8, shade: 1 }),
  path: E.region({ col: P.caramel, p: .5, ang: .05, gap: 11, w: 12, ow: 6 }),
  wall: E.region({ col: P.white, p: .3, ang: 1.45, gap: 11, w: 12, ow: 8, shade: 1 }),
  roof: E.region({ col: P.brick, p: .85, ang: .55, gap: 9, w: 11, ow: 8, shade: 1 }),
  door: E.region({ col: P.earth, p: .9, ang: 1.5, gap: 8, w: 10, ow: 7 }),
  win: E.region({ col: P.sky, p: .75, ang: .8, gap: 8, w: 10, ow: 7 }),
  trunk: E.region({ col: P.earth, p: .9, ang: 1.5, gap: 8, w: 10, ow: 8 }),
  crown: E.region({ col: P.olive, p: .82, ang: .9, gap: 10, w: 12, ow: 8, shade: 1 }),
  crown2: E.region({ col: P.grass, p: .8, ang: .7, gap: 10, w: 12, ow: 8, shade: 1 }),
  post: E.region({ col: P.earth, p: .85, ang: 1.5, gap: 7, w: 9, ow: 6 }),
  mbox: E.region({ col: P.lemon, p: .8, ang: .6, gap: 8, w: 10, ow: 8, shade: 1 }),
  slot: E.region({ col: P.line, p: .9, ang: .2, gap: 6, w: 8, ow: 6 }),
  flag: E.region({ col: P.rose, p: .95, ang: .5, gap: 6, w: 8, ow: 7 }),   // the story's colour, used nowhere else
  stem: E.region({ col: P.olive, p: .95, ang: 1.5, gap: 4, w: 6, ow: 0 }),
  leaf: E.region({ col: P.grass, p: .9, ang: .8, gap: 6, w: 8, ow: 5 }),
  petal: E.region({ col: P.plum, p: .9, ang: .5, gap: 6, w: 8, ow: 6 }),
  petal2: E.region({ col: P.plum, p: .8, ang: -.4, gap: 6, w: 8, ow: 6 }),
  heart: E.region({ col: P.lemon, p: .95, ang: .3, gap: 4, w: 6, ow: 5 }),
};
const MB = [1.8, -2.5];   // the mailbox, beside the path

function build() {
  const s = new THREE.Scene();
  E.put(E.mesh(E.sph(230), R.sky, THREE.BackSide), 0, 0, -20, s);
  E.put(E.mesh(E.box(400, .02, 400), R.ground), 0, 0, 0, s);
  for (const [x, z, rx, ry, r] of [[-30, -70, 40, 9, R.far], [35, -80, 45, 12, R.far], [-8, -45, 22, 5, R.hill]]) { const h = E.put(E.mesh(E.sph(1), r), x, 0, z, s); h.scale.set(rx, ry, rx * .5); }
  E.put(E.mesh(E.box(2.2, .03, 30), R.path), 0, .02, 2, s);
  E.house(s, R, -.4, -10, 0, 6, 4, 2.8);
  E.tree(s, { trunk: R.trunk, crown: R.crown }, -9.5, -6, 1);
  E.tree(s, { trunk: R.trunk, crown: R.crown2 }, 6.5, -12, 1.2);
  E.tree(s, { trunk: R.trunk, crown: R.crown2 }, -13, -16, 1.3);
  // the mailbox: a post, a box with a dark slot in its front, a flag on a hinge at its side
  E.put(E.mesh(E.cyl(.06, .07, 1.1, 8), R.post), MB[0], .55, MB[1], s);
  E.put(E.mesh(E.box(.56, .44, .8), R.mbox), MB[0], 1.3, MB[1], s);
  E.put(E.mesh(E.box(.34, .07, .03), R.slot), MB[0], 1.36, MB[1] + .41, s);
  const hinge = E.grp(MB[0] + .31, 1.22, MB[1] + .2, s);
  E.put(E.mesh(E.box(.05, .8, .05), R.post), 0, .4, 0, hinge);
  E.put(E.mesh(E.box(.42, .26, .05), R.flag), .21, .66, 0, hinge);   // bigger than real, as a child draws it
  const flowers = [];
  for (const [x, z, h] of [[-1.7, 9, .55], [1.5, 6.5, .5], [-1.6, 4, .6], [1.4, 1.5, .5], [-1.5, -1, .55], [2.6, -2.2, .5]]) flowers.push(E.flower(s, R, x, z, h, 3));
  const cam = new THREE.PerspectiveCamera(50, W / H, .05, 600);
  return { scene: s, cam, hinge, flowers };
}

// the flight: low and bobbing like something carried, to rest at the slot, then back and up to see the whole garden
const KEYS = [
  [0, [-1.4, 1.05, 14], [.6, .9, 0]],
  [1.1, [-.5, .75, 7], [1.4, 1.05, -2]],
  [IN, [MB[0] - .25, 1.5, MB[1] + 2.3], [MB[0] - .05, 1.3, MB[1] - 2]],
  [2.55, [MB[0] - .3, 1.52, MB[1] + 2.5], [MB[0] - .1, 1.32, MB[1] - 2]],
  [3.5, [.9, 1.65, 2.9], [1, 2.05, -6]],
  [DUR, [.86, 1.67, 3.02], [1, 2.05, -6]],
];
function pose(w, q) {
  const [p, l] = E.cr(KEYS, q), bob = Math.sin(q * 9) * .05 * (1 - clamp(q / IN));
  w.cam.position.set(p[0], p[1] + bob, p[2]); w.cam.lookAt(l[0], l[1], l[2]);
  // the flag: lying flat beside the box, then up in one spring with an overshoot as the letter lands
  w.hinge.rotation.z = -Math.PI / 2 * (1 - back(seg(q, FLAG, FLAG + .3), 2.4));
  w.flowers.forEach((f, i) => { f.rotation.z = .05 * Math.sin(q * 1.6 + i) + .02 * Math.sin(q * 3.1 + i * 2); });   // wind
}
// the ragged lower edge of the paper strip the sky leaves blank for the words
// everything in the background stops at it (the child coloured up to there); the flag, in front, does not
const BANDED = new Set(Object.values(R).filter((r) => r !== R.flag));
const EDGE = Array.from({ length: 25 }, (_, i) => [i * 80, 290 + 18 * Math.sin(i * 1.7) + 10 * Math.sin(i * 4.1)]);

defineFlow({
  dur: DUR,
  fonts: ['500 64px "Noto Sans CJK KR"'],
  setup() { return { w: build(), world: E.makeWorld({ scale: 2 / 3 }) }; },
  draw(g, t, read, { w, world }) {
    const pic = world.frame(w.scene, w.cam, t, { pose: (q) => pose(w, q), band: { regs: BANDED, edge: EDGE, thin: 1 } });
    g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H);   // the wax is composited at 2/3 size: software WebGL
    const q = world.step(t);
    E.words(g, read, 'in', '받은 작업, 날아가는 중', 120, 150, .35 + seg(q, 0, .5) * .65, { size: 64, seed: 5 });
    E.words(g, read, 'out', '처리 끝 · 결과 도착', 120, 246, seg(q, FLAG + .1, FLAG + .55), { size: 64, seed: 9 });
  },
});
