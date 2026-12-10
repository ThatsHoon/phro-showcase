// Paper pop-up book on a desk: the room, the lights, the pop-up scheduler and the frame printer for a flow.
// Adapted from Lemo-Opuscar styles/paper-popup/demo (MIT). Cut out of main.js (renderer, lamp and sun lights, camera keys)
// and sets.js (popper, riseOf, updatePops). Changed here: the demo's HDRI room, walnut texture and glTF props are not
// in the library, so the room is three's RoomEnvironment (a lit box, no photo) behind a blurred warm background, and
// the desk is a wood grain drawn on a canvas; the film's spreads, characters, story, subtitles and sound are gone.
// The renderer draws into its own canvas and room().print(g) copies each frame into the flow's 2D canvas.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cv, paperFill, GRAIN } from './paper.js';
import { back, seg, ss, mulberry } from './lib.js';
import { BW, BD, texOf } from './book.js';
import { cutMesh } from './cutmesh.js';
import { makePost } from './post.js';

// A page canvas the size the book expects (2048 wide, BD/BW tall). gx/gz map page metres to its pixels.
export const PW = 2048, PH = Math.round(2048 * BD / BW);
export const gx = xm => (xm / BW + .5) * PW, gz = zm => zm / BD * PH;
export function page(fn, col = '#f5eedc', seed = 1) {
  const c = cv(PW, PH), x = c.getContext('2d'); paperFill(x, PW, PH, col, seed); fn?.(x);
  x.save(); x.globalAlpha = .7; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, PW, PH); x.restore();
  return c;
}

// Pop-up pieces. pop() stands a cut-out on `parent` at (x, y, z); it rises at o.t0 with back() overshoot around its bottom
// edge and folds down at o.tf. dir -1 lies back (pieces near the spine), +1 falls forward face down. sway in radians.
export function pop(list, parent, item, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const m = cutMesh(item, o); if (o.ry) m.rotation.y = o.ry;
  g.add(m); parent.add(g);
  const rec = { g, m, t0: o.t0 ?? 0, tf: o.tf ?? 1e9, dir: o.dir ?? (z > .15 ? -1 : 1), sway: o.sway || 0, ph: o.ph ?? x * 40 };
  list.push(rec); return rec;
}
// The demo's pop order (STYLE.md §5 "back to front"): the delay grows with the distance from the reader, (0.30 − z) × k,
// z = 0 being the spine. The demo uses k = 1.2 s per metre.
export const popAt = (t0, z, k = 1.2) => t0 + (BD - z) * k;
export function riseOf(r, t) {
  const up = back(seg(t, r.t0, r.t0 + .55), 1.7), dn = 1 - ss(seg(t, r.tf, r.tf + .4));
  return Math.min(up, dn);
}
export function updatePops(list, t) {
  for (const r of list) {
    const k = riseOf(r, t);
    r.g.visible = k > .002;
    if (!r.g.visible) continue;
    r.g.rotation.x = r.dir * (Math.PI / 2) * (1 - k);
    if (r.sway) r.m.rotation.z = Math.sin(t * 1.6 + r.ph) * r.sway * k;
  }
}

// A wood desk top drawn in code (grain lines, a few knots), warm and natural so the paper colours pop against it.
function woodCanvas() {
  const c = cv(1024, 1024), x = c.getContext('2d'), R = mulberry(17);
  x.fillStyle = '#8a5a36'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y0 = R() * 1024, a = .04 + R() * .1, w = 1 + R() * 3;
    x.strokeStyle = R() < .5 ? `rgba(60,32,16,${a})` : `rgba(200,150,100,${a * .8})`; x.lineWidth = w;
    x.beginPath(); for (let u = 0; u <= 1024; u += 16) x.lineTo(u, y0 + 6 * Math.sin(u / 140 + i) + 3 * Math.sin(u / 37 + i * 2)); x.stroke();
  }
  for (let k = 0; k < 4; k++) { const px = R() * 1024, py = R() * 1024; for (let j = 0; j < 7; j++) { x.strokeStyle = `rgba(55,28,12,${.12 + j * .02})`; x.lineWidth = 2; x.beginPath(); x.ellipse(px, py, 34 - j * 4, 10 - j * 1.2, 0, 0, Math.PI * 2); x.stroke(); } }
  return c;
}

// The room: scene, macro camera, desk, lamp (key light, warm, casts the cut-out shadows), a soft fill, neutral tone mapping.
// scale < 1 renders smaller and draws it up to the frame (software WebGL time grows with the pixel count).
export function room(W, H, o = {}) {
  const s = o.scale ?? 1, w = Math.round(W * s), h = Math.round(H * s);
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = o.env ?? .35;
  scene.background = new THREE.Color(o.bg ?? '#3a2a22');
  const cam = new THREE.PerspectiveCamera(30, W / H, .004, 30);
  const wood = texOf(woodCanvas()); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2.2, 1.4);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wood, roughness: .6, color: '#e0c0a0' }));
  desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
  const lamp = new THREE.SpotLight('#fff0dc', o.lamp ?? 2.4, 3, .75, .55, 2); lamp.position.set(-.28, .375, .44); lamp.target.position.set(.02, 0, .2);
  lamp.castShadow = o.lampShadow ?? true; lamp.shadow.mapSize.set(o.shadow ?? 1024, o.shadow ?? 1024); lamp.shadow.bias = -.00006; lamp.shadow.normalBias = .0004; lamp.shadow.radius = 5;
  lamp.shadow.camera.near = .05; lamp.shadow.camera.far = 2;
  const sun = new THREE.DirectionalLight('#fff3e0', o.sun ?? 1.6); sun.position.set(-.35, .55, .75); sun.target.position.set(0, .05, .12);
  sun.castShadow = true; sun.shadow.mapSize.set(o.shadow ?? 1024, o.shadow ?? 1024); sun.shadow.bias = -.00008; sun.shadow.normalBias = .0003; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -.3, right: .3, top: .3, bottom: -.3, near: .1, far: 3 });
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#caa27a', o.hemi ?? .5);
  scene.add(lamp, lamp.target, sun, sun.target, hemi);
  const post = makePost(renderer, scene, cam, w, h);
  post.vig.uniforms.warm.value = .12;
  post.bloom.enabled = o.bloom ?? true;   // the demo's bloom (strength 0.2, threshold 1.6) only touches lit windows
  return {
    renderer, scene, cam, post, desk, lamp, sun, hemi, canvas,
    // keys: [px, py, pz, tx, ty, tz] at t; focus defaults to the target distance. aper as in the demo (1.8 to 2.5 inside the book).
    aim(c, { fov = 30, aper = 2.2, maxCoc = 8, focus = 0 } = {}) {
      cam.position.set(c[0], c[1], c[2]); cam.fov = fov; cam.lookAt(c[3], c[4], c[5]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      post.dof.focus = focus || Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]); post.dof.aper = aper * s; post.dof.maxCoc = maxCoc * s;
    },
    // Software WebGL pays heavily for 8x anisotropic filtering on a page seen at a grazing angle: before the first
    // frame every texture in the scene drops to `aniso` (default 1). A texture attached later (a page swapped in) is set by the flow.
    // key: anything that says where the shadow casters are (pop states, the leaf). The shadow map is redrawn only when
    // the key changes, so held frames reuse it; the frame still depends on t alone because the key does. No key: every frame.
    print(g, key) {
      if (key === undefined || key !== this.key) { renderer.shadowMap.needsUpdate = true; this.key = key; }
      if (!scene.userData.aniso) { scene.traverse(m => { for (const k of ['map', 'emissiveMap']) if (m.material?.[k]) m.material[k].anisotropy = o.aniso ?? 1; }); scene.userData.aniso = true; }
      scene.updateMatrixWorld(true); post.composer.render(); g.drawImage(canvas, 0, 0, g.canvas.width, g.canvas.height);
    },
  };
}
// World point → frame pixel, for a bubble's tail or a label beside a paper piece.
export function toFrame(cam, obj, W, H, off = [0, 0, 0]) {
  const v = new THREE.Vector3(...off); obj.localToWorld(v); v.project(cam);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
}

// A typed speech bubble on the flow canvas: white card, ink outline, a tail to (tx, ty), pop-in with overshoot.
// Registered with read() once it has landed. p 0..1 is the pop.
export function bubble(g, read, id, text, x, y, tx, ty, p, o = {}) {
  if (p <= 0) return;
  const font = o.font ?? '700 44px "Noto Sans CJK KR"', ink = o.ink ?? '#3a2a24';
  g.save(); g.font = font;
  g.textBaseline = 'alphabetic';
  const m = g.measureText(text), w = m.width + 64, h = 84, k = back(p, 2.2);
  g.translate(x, y); g.scale(k, k);
  const path = () => {
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34);
    const ax = Math.max(-w / 2 + 30, Math.min(w / 2 - 30, (tx - x) * .25));
    g.moveTo(ax - 16, h / 2 - 2); g.lineTo((tx - x) / k, (ty - y) / k); g.lineTo(ax + 16, h / 2 - 2);
  };
  g.shadowColor = 'rgba(40,20,10,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
  path(); g.fillStyle = o.fill ?? '#fffdf7'; g.fill(); g.shadowColor = 'transparent';
  g.lineWidth = 7; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke();
  g.beginPath(); g.roundRect(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 31); g.fillStyle = o.fill ?? '#fffdf7'; g.fill();
  const asc = m.actualBoundingBoxAscent, dsc = m.actualBoundingBoxDescent, base = (asc - dsc) / 2;
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, 0, base);
  g.restore();
  if (p >= 1) read(id, text, x - m.width / 2, y - (asc + dsc) / 2, m.width, asc + dsc);
}
