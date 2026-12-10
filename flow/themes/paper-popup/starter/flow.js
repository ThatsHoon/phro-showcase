import { defineFlow, W, H } from '/core/flow.js';
import { makeBook, texOf, BW, BD } from '/themes/paper-popup/book.js';
import { cv, INK, sh, crescent, smoothOpen } from '/themes/paper-popup/paper.js';
import { seg, ss, eio, eo, back, spring, track, mulberry } from '/themes/paper-popup/lib.js';
import * as A from '/themes/paper-popup/props.js';
import { room, page, gx, gz, PW, PH, pop, popAt, riseOf, updatePops, toFrame, bubble } from '/themes/paper-popup/engine.js';
import { cutMesh } from '/themes/paper-popup/cutmesh.js';
import * as THREE from 'three';

// One job, one turn: "page turn = scene change". On an unfinished pencil page a red letter stands up (받기);
// the page turns (처리) and the old pieces fold down while the coloured spread springs up back to front;
// the same letter stands at the lit door of a house (결과).
const TURN = [1.15, 2.45];                 // the leaf lifts and stands
const NEW = 2.05;                          // the colour spread starts rising

const LETTER = () => A.cut(.034, .024, (x, w, h) => {
  const env = () => { x.beginPath(); x.roundRect(0, h * .08, w, h * .9, 10); };
  crescent(x, env, '#c23a2e', 0, -18, '#e8513f'); env(); sh(x, null, 9);
  x.beginPath(); x.moveTo(8, h * .12); x.lineTo(w / 2, h * .6); x.lineTo(w - 8, h * .12); x.lineWidth = 7; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke();
  x.beginPath(); x.arc(w / 2, h * .6, h * .12, 0, Math.PI * 2); sh(x, '#ffd23f', 6);
});

function pencilPages() {
  const ground = page(x => {
    x.strokeStyle = 'rgba(70,72,82,.4)'; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); smoothOpen(x, [[gx(-.2), gz(.27)], [gx(-.05), gz(.2)], [gx(.02), gz(.14)], [gx(.0), gz(.02)]]); x.stroke();
    x.beginPath(); smoothOpen(x, [[gx(-.12), gz(.29)], [gx(.03), gz(.21)], [gx(.08), gz(.14)], [gx(.07), gz(.02)]]); x.stroke();
    const R = mulberry(3); for (let i = 0; i < 40; i++) { const px = R() * PW, py = R() * PH; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 30, py - 14); x.stroke(); }
  }, '#f5eedc', 2);
  const sky = page(x => {
    x.strokeStyle = 'rgba(70,72,82,.45)'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(0, PH * .82); for (let u = 0; u <= PW; u += 20) x.lineTo(u, PH * (.78 - .08 * Math.sin(u / 260) - .04 * Math.sin(u / 90))); x.stroke();
    x.beginPath(); x.arc(PW * .76, PH * .26, 90, 0, Math.PI * 2); x.stroke();
  }, '#f5eedc', 3);
  return { ground: texOf(ground), sky: texOf(sky) };
}
function colourPages() {
  const ground = page(x => {
    const g = x.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#86c763'); g.addColorStop(1, '#9fd57a'); x.fillStyle = g; x.fillRect(0, 0, PW, PH);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const path = [[gx(-.2), gz(.3)], [gx(-.1), gz(.22)], [gx(-.02), gz(.17)], [gx(-.03), gz(.12)]];
    x.beginPath(); smoothOpen(x, path); x.lineWidth = 134; x.strokeStyle = '#d6b877'; x.stroke();
    x.beginPath(); smoothOpen(x, path); x.lineWidth = 120; x.strokeStyle = '#ecd49a'; x.stroke();
    const R = mulberry(5); for (let i = 0; i < 140; i++) { x.beginPath(); x.arc(R() * PW, R() * PH, 5 + R() * 5, 0, Math.PI * 2); x.fillStyle = ['#ffffff', '#ffe066', '#ff9ec1'][i % 3]; x.fill(); }
  }, '#9fd57a', 4);
  const sky = page(x => {
    const g = x.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#7cc6ef'); g.addColorStop(.7, '#c9ecf7'); g.addColorStop(1, '#e8f7ee'); x.fillStyle = g; x.fillRect(0, 0, PW, PH);
    const R = mulberry(8); x.fillStyle = 'rgba(255,255,255,.6)';
    for (let i = 0; i < 6; i++) { const cx = R() * PW, cy = PH * (.12 + R() * .35), w = 200 + R() * 220; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * w * .22, cy - Math.sin(k / 4 * Math.PI) * w * .12, w * .2, w * .13, 0, 0, Math.PI * 2); x.fill(); } }
  }, '#c9ecf7', 5);
  return { ground: texOf(ground), sky: texOf(sky) };
}

function build() {
  const R = room(W, H, { scale: 2 / 3, lampShadow: false, shadow: 512, bloom: false, lamp: 1.1, sun: 1.2, hemi: .3, env: .22 });   // one shadow-casting light: software WebGL
  const coverC = cv(1024, 698), cx = coverC.getContext('2d'); cx.fillStyle = '#1f5566'; cx.fillRect(0, 0, 1024, 698);
  const book = makeBook({ c: coverC, m: coverC });
  book.setOpen(Math.PI / 2); R.scene.add(book.root);
  const P0 = pencilPages(), P1 = colourPages();
  for (const tx of [P0.ground, P0.sky, P1.ground, P1.sky]) tx.anisotropy = 1;   // see room().print
  const L = [], S = book.stage, tf = TURN[0] + .05;
  // the unfinished pencil page: everything folds down as the leaf lifts, back to front like it rose
  for (const [it, x, z] of [[A.sketchTree(.08), .13, .05], [A.sketchHouse(.07), -.07, .07], [A.sketchTree(.06), -.17, .12], [A.sketchTree(.05), .17, .16]])
    pop(L, S, it, x, 0, z, { t0: -1, tf: tf + (BD - z) * .4 });
  const letter0 = pop(L, S, LETTER(), .03, 0, .17, { t0: 0, tf: tf + .05, dir: 1 });
  // the colour spread rises by depth (popAt), then the letter stands at the house's door
  const rise = (it, x, z, o = {}) => pop(L, S, it, x, 0, z, { t0: popAt(NEW, z, 1.6), dir: -1, ...o });
  rise(A.hill(.24, .075, '#b5e39a', '#93cc78', 11, { bumps: 2 }), -.12, .014);
  rise(A.hill(.26, .085, '#a9dd8c', '#88c46c', 12, { bumps: 3 }), .1, .016);
  rise(A.lolliTree(.07, '#5cbf4a', '#3f9934', 21), .14, .06, { sway: .03 });
  rise(A.pine(.075, '#3f9f5a', '#2e7c45', 23), -.18, .07, { sway: .02 });
  const house = rise(A.mushHouse(.08), -.03, .09);
  const win = A.windowGlow(.0045), wm = new THREE.Mesh(new THREE.PlaneGeometry(win.w, win.h), new THREE.MeshBasicMaterial({ map: texOf(win.c), transparent: true, depthWrite: false, color: new THREE.Color(2.2, 1.7, .9) }));
  wm.position.set(.08 * .18, .08 * .3, .0007); wm.material.opacity = 0; house.g.add(wm);
  const letter1 = pop(L, S, LETTER(), .025, 0, .125, { t0: 2.95, dir: 1 });
  for (let i = 0; i < 6; i++) rise(A.flower(.018 + (i % 3) * .004, ['#ff7aa8', '#ffd23f', '#ffffff', '#b58cff'][i % 4], i), -.2 + i * .08, .23 + (i % 2) * .03, { sway: .08, dir: 1 });
  rise(A.bush(.07, .03, '#4fae4c', '#3a8a3a', 31, '#e8413a'), .17, .25, { dir: 1 });
  const sun = new THREE.Group(); sun.add(cutMesh(A.sunOnStick(.018, .09))); sun.position.set(.06, -.16, .008); S.add(sun);
  const cam = track([[0, [.03, .22, .74, .0, .07, .13]], [1.2, [.0, .3, .82, .0, .08, .1]], [2.4, [.0, .28, .8, .0, .08, .11]], [4, [.04, .17, .68, -.01, .06, .12]]]);
  return { R, book, P0, P1, L, letter0, letter1, house, wm, sun, cam };
}

defineFlow({
  dur: 4,
  fonts: ['700 44px "Noto Sans CJK KR"'],
  setup: build,
  draw(g, t, read, B) {
    const { book, R } = B;
    // the page: pencil until the leaf lifts, then colour underneath it; the backdrop changes when the leaf stands
    const u = eio(seg(t, TURN[0], TURN[1]));
    book.groundMat.map = t < TURN[0] ? B.P0.ground : B.P1.ground; book.groundMat.needsUpdate = true;
    book.backMat.map = u < 1 ? B.P0.sky : B.P1.sky; book.backMat.needsUpdate = true;
    const lf = book.leafFront.material, lb = book.leafBack.material;
    lf.map = lf.emissiveMap = B.P0.ground; lb.map = lb.emissiveMap = B.P1.sky; lf.needsUpdate = lb.needsUpdate = true;
    book.setLeaf(u);
    updatePops(B.L, t);
    // the paper sun on its stick rises behind the hills once the colour is up; the window lights when the letter arrives
    B.sun.position.y = -.16 + .16 * eo(seg(t, 2.6, 3.5));
    B.wm.material.opacity = ss(seg(t, 3.15, 3.45));
    R.sun.intensity = 1.0 + .3 * ss(seg(t, TURN[0], TURN[1]));
    R.aim(B.cam(t), { aper: 2.4, maxCoc: 8 });
    // the shadow casters' exact state: every card's rise and sway, the leaf, the sun on its stick. While they hold
    // (the pencil page before the turn) the key repeats and the shadow map is kept.
    R.print(g, B.L.map(r => r.g.visible ? riseOf(r, t) + ':' + r.m.rotation.z : '-').join() + '|' + u + '|' + B.sun.position.y);
    // bubbles in the paper world, tails to the speaker; one at a time
    const at = (obj, off) => toFrame(R.cam, obj, W, H, off);
    const [ax, ay] = at(B.letter0.g, [0, .03, 0]);
    bubble(g, read, 'in', '받기', ax + 120, ay - 150, ax, ay, Math.min(eo(seg(t, .1, .28)), 1 - ss(seg(t, 1.62, 1.75))));
    const [lx, ly] = at(book.stage, [-.12, .12 * Math.sin(Math.PI / 2 * u) + .01, .12 * Math.cos(Math.PI / 2 * u)]);
    bubble(g, read, 'work', '처리', lx - 40, ly - 140, lx, ly, Math.min(eo(seg(t, 1.6, 1.8)), 1 - ss(seg(t, 2.95, 3.1))));
    const [hx, hy] = at(B.house.g, [0, .085, 0]);
    bubble(g, read, 'out', '결과', hx + 60, hy - 130, hx, hy, eo(seg(t, 3.0, 3.2)));
  },
});
