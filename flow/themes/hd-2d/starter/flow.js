import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, lerp, track } from '/core/lib.js';
import { diorama, dialog, subtitle, ornament, spaced, SERIF, CAPS } from '/themes/hd-2d/engine.js';
import { cobbles, glow, mulberry } from '/themes/hd-2d/px.js';
import { mats, mat, mesh, box, house, fire, crate, barrel } from '/themes/hd-2d/kit.js';
import { sky, stars, particles, flick } from '/themes/hd-2d/fx.js';
import { makeChar } from '/themes/hd-2d/chars.js';

// One job, one turn. A lamp-lighter stands by a dark street lamp in a blue night street (받기: the job in the dialogue box).
// He lifts his taper, the lamp catches and every shadow on the cobbles swings round it (처리); then the windows of the street
// answer one by one while the camera rises and pulls back to the whole lit corner (결과).
// Move: shadows jump when a light is lit (STYLE.md §8). Camera: medium-high 3/4 drift, then a rising pull-back.
const DUR = 4, LIFT = 1.45, LIT = 1.95, WIN0 = 2.35, WGAP = .19;
const LAMP = new THREE.Vector3(.35, 0, .55), KEEPER = new THREE.Vector3(-.75, 0, 1.0);

const CAM_P = track([[0, [-2.2, 4.3, 9.2]], [LIT, [-1.7, 4.2, 8.4]], [3.55, [.4, 7.6, 13.4]], [DUR, [.5, 7.8, 13.7]]]);
const CAM_L = track([[0, [-.3, 1.2, .2]], [LIT, [-.1, 1.15, .1]], [3.55, [.3, 1.8, -1.6]], [DUR, [.3, 1.8, -1.65]]]);
const FOV = (t) => lerp(30, 33, ss(seg(t, LIT, 3.55)));

function build() {
  const scene = new THREE.Scene(), MM = mats();
  scene.fog = new THREE.FogExp2('#16223a', .03);
  const SK = sky({ top: '#050818', mid: '#101d3e', hor: '#2c4262', moonDir: new THREE.Vector3(-.5, .35, -1) }); scene.add(SK.mesh);
  const ST = stars(300, 5); scene.add(ST);
  const moon = new THREE.DirectionalLight('#8fa8e0', 2.2); moon.position.set(-14, 20, -12); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 60 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .02;
  scene.add(moon, moon.target, new THREE.HemisphereLight('#3a4c7a', '#0a0a12', 2.4));
  scene.add(mesh(new THREE.BoxGeometry(18, .4, 12).translate(0, -.2, -1), mat(cobbles(96, 96, { seed: 4 }))));
  // two houses facing the street; every window starts dark and gets its own material so it can light alone
  const houses = [
    house({ x: -3.3, z: -3.2, w: 5, d: 4, h: 4.2, wall: 'wall', roof: 'roof', door: 1.3, windows: [[-1.3, 2.1], [.1, 2.1]], upper: [[-1.2, 3.4], [1.1, 3.4]] }),
    house({ x: 3.1, z: -3.6, w: 4.6, d: 4, h: 4.8, wall: 'wall3', roof: 'roof3', door: -1.2, windows: [[1.1, 2.1]], upper: [[-1, 3.8], [1.1, 3.8]] }),
  ];
  const wins = [], DARK = new THREE.Color('#1c2236'), WHITE = new THREE.Color('#ffffff');
  houses.forEach((h) => { scene.add(h); h.userData.windows.forEach((q) => { q.material = q.material.clone(); q.material.emissiveIntensity = 0; const gl = glow('#ffb060', 1.3, .9); gl.position.copy(q.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 0, .15)); gl.visible = false; scene.add(gl); wins.push({ q, gl }); }); });
  // light the windows in a sweep from the lamp outward
  wins.sort((a, b) => a.gl.position.distanceTo(LAMP) - b.gl.position.distanceTo(LAMP));
  const winL = [new THREE.PointLight('#ff9d4a', 0, 9, 2), new THREE.PointLight('#ff9d4a', 0, 9, 2)];
  winL[0].position.set(-3.3, 2.6, -.6); winL[1].position.set(3.1, 2.8, -1); scene.add(...winL);
  // props, so the shadows have things to swing round
  const R = mulberry(7);
  [[1.6, .2], [2.15, .6], [-2.6, -.4]].forEach(([x, z], i) => { const c = i === 2 ? barrel() : crate(.7); c.position.set(x, 0, z); c.rotation.y = R() * .8; scene.add(c); });
  // the street lamp: post, head, a pixel flame that is lit at LIT, a point light with shadows set toward the lens
  const post = box(.14, 2.5, .14, MM.beam); post.position.copy(LAMP); scene.add(post);
  const head = box(.42, .5, .42, MM.wall2); head.position.copy(LAMP).setY(2.5); scene.add(head);
  const cap = box(.56, .1, .56, MM.beam); cap.position.copy(LAMP).setY(3.0); scene.add(cap);
  const flame = fire(.42, { seed: 2 }); flame.position.set(0, .04, .22); head.add(flame);
  const halo = glow('#ffc070', 2.2, 1.2); halo.position.copy(LAMP).setY(2.75); scene.add(halo);
  const lamp = new THREE.PointLight('#ffb050', 0, 14, 2); lamp.castShadow = true; lamp.shadow.mapSize.set(256, 256); lamp.shadow.bias = -.004; scene.add(lamp);
  const fill = new THREE.PointLight('#9fb2e8', 1.4, 7, 2); fill.position.copy(KEEPER).add(new THREE.Vector3(.4, 1.6, 2.2)); scene.add(fill);   // cool front fill on the sprite
  const keeper = makeChar('keeper'); keeper.root.position.copy(KEEPER); scene.add(keeper.root);
  const moths = particles(36, (i, t, o) => {
    const on = ss(seg(t, LIT + .2, LIT + 1.2)), a = i * 2.399 + t * (.6 + (i % 5) * .15), r = .45 + (i % 7) * .09;
    o.x = LAMP.x + Math.cos(a) * r; o.z = LAMP.z + .2 + Math.sin(a) * r * .6; o.y = 2.6 + Math.sin(t * 2.3 + i) * .35;
    o.a = on * (.5 + .5 * Math.sin(t * 9 + i * 3)); o.s = .035; o.r = 1; o.g = .8; o.b = .45;
  }, { soft: 1 });
  scene.add(moths);
  const dust = particles(60, (i, t, o) => { o.x = ((i * 7.31) % 12) - 6 + Math.sin(t * .4 + i) * .3; o.y = .3 + ((i * 3.17) % 3.5) + t * .05; o.z = ((i * 5.7) % 6) - 2.5; o.a = .25; o.s = .025; o.r = .7; o.g = .8; o.b = 1; }, { soft: 1 });
  scene.add(dust);
  return { scene, DARK, WHITE, SK, ST, wins, winL, flame, halo, lamp, keeper, moths, dust, head };
}

defineFlow({
  dur: DUR,
  fonts: ['600 34px "Noto Serif CJK KR"', '500 46px "Noto Serif CJK KR"', 'italic 500 50px "Noto Serif CJK KR"', '500 30px "Liberation Serif"'],
  setup() { return { D: diorama({ size: [1280, 720], taps: 24 }), S: build() }; },
  draw(g, t, read, { D, S }) {
    const cam = D.camera;
    cam.position.set(...CAM_P(t)); cam.fov = FOV(t); cam.updateProjectionMatrix(); cam.lookAt(...CAM_L(t));
    // the keeper: two-frame idle at ~1.4 Hz, blinks, lifts the taper, then looks up at the windows
    const idle = Math.floor(t * 2.8) % 2 ? 'idle1' : 'idle0';
    S.keeper.frame(t < .9 ? idle : t < 1.05 ? 'blink' : t < LIFT ? idle : t < LIT + .45 ? 'taper' : t < WIN0 + .3 ? 'look' : Math.floor(t * 2.8) % 2 ? 'look1' : 'look');
    S.keeper.face(cam);
    // the lamp: one level drives flame, point light, glow and the exposure burst on ignition
    const lvl = t < LIT ? 0 : Math.min(1, .35 + eo(seg(t, LIT, LIT + .25))) * flick(t, 3);
    const toCam = cam.position.clone().sub(LAMP).setY(0).normalize();
    S.lamp.position.copy(LAMP).setY(2.72).addScaledVector(toCam, .45); S.lamp.intensity = 16 * Math.pow(lvl, 1.3);
    S.halo.visible = lvl > 0; S.halo.material.opacity = Math.min(1, lvl); S.halo.scale.setScalar(2.2 * (.7 + .3 * lvl));
    S.flame.visible = lvl > 0; S.flame.userData.update(t, cam, .6 + .4 * lvl);
    // the windows answer one by one
    let lit = 0;
    S.wins.forEach((w, i) => { const k = ss(seg(t, WIN0 + i * WGAP, WIN0 + i * WGAP + .12)); w.q.material.emissiveIntensity = 2.2 * k * flick(t, i + 5); w.q.material.color.copy(S.DARK).lerp(S.WHITE, k); w.gl.visible = k > .01; w.gl.material.opacity = k * .9; if (k > .5) lit++; });
    S.winL[0].intensity = 7 * Math.min(1, lit / 3); S.winL[1].intensity = 7 * Math.max(0, (lit - 3) / 3);
    S.moths.userData.update(t); S.dust.userData.update(t); S.ST.material.uniforms.t.value = t;
    const chest = S.keeper.root.position.clone().setY(1.1), street = new THREE.Vector3(.3, 1.6, -1.8);
    const u = ss(seg(t, LIT + .2, 3.4)), fp = chest.clone().lerp(street, u);
    const pic = D.shot(S.scene, { focus: cam.position.distanceTo(fp), aper: lerp(300, 380, u), band: fp, exposure: 1.15 + .55 * Math.exp(-Math.max(0, t - LIT) / .22) * (t >= LIT ? 1 : 0) });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H);
    // chapter label: decoration, not a line to read
    g.save(); g.globalAlpha = .9; g.fillStyle = '#d8c28e'; g.font = `500 30px ${CAPS}`; g.textBaseline = 'middle'; spaced(g, 'THE  LAMPLIGHTER', W / 2, 74, 9); ornament(g, W / 2, 108, 200, .9); g.restore();
    dialog(g, read, 'job', t, { who: '점등인', text: '의뢰를 받았다', t0: .2, t1: 2.7, type: .2 });
    subtitle(g, read, 'out', t, { text: '창 일곱이 켜졌다', t0: 2.75 });
  },
});
