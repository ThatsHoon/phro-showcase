// Adapted from Lemo-Opuscar styles/data-physical/demo (MIT).
// Cut out of the film's set.js (lights, the round base with its inlay, instanced plates per material with their
// jitter, the landing schedule, the last object) and film.js (renderer and post settings, the cylindrical camera,
// world → screen, the reading kit: plate, leader, swatch, verdict). The film's data, spiral layout, timeline, voice,
// subtitles and end card are not here: a flow passes its own stacks and its own numbers.
// Two things the film loaded from files are made in code here, because the files are not in this plugin: the studio
// HDRI (three's RoomEnvironment stands in, used for reflections only) and the walnut veneer (a drawn grain).
// Units are metres at table scale: the film's base is 3.35 in radius, a plate 0.50 × 0.42 × 0.0125.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from '/themes/data-physical/post.js';
import { clamp, seg, eo, hash, lerp } from '/core/lib.js';

export const BG = '#c4beb4', INK = '#1c1d20', INK2 = 'rgba(28,29,32,.64)', ACC = '#d4521c';
export const DISC_H = .11, TH = .0125, SW = .5, SD = .42;

// —— Stage ——
/**
 * makeStage(w, h, { frame: [W, H], ao, shadow }) → { canvas, scene, camera, post, look, proj, render }.
 * w, h is the size WebGL draws at; frame is the size of the flow's canvas, which proj() answers in.
 * The film drew at 2x with ambient occlusion; in software a flow draws at half size without it.
 */
export function makeStage(w, h, o = {}) {
  const [FW, FH] = o.frame ?? [w, h];
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(new THREE.Color(BG), 30, 64);
  const camera = new THREE.PerspectiveCamera(22, w / h, .05, 80);
  const post = makePost(renderer, scene, camera, w, h, o.ao ? { ssaa: 1, ao: true, aoRadius: .12, aoThickness: .4, aoScale: 1.6, aoAmt: .75 } : { ssaa: 1, ao: false });
  post.bloom.strength = .08; post.bloom.threshold = 1.6;
  post.vig.uniforms.amt.value = .28; post.vig.uniforms.warm.value = .22; post.vig.uniforms.contrast.value = .18;
  const fwd = new THREE.Vector3();
  /** Camera at pos looking at target; focus (a point) and aper give depth of field, aper 0 turns it off. */
  function look(pos, target, focus = target, aper = 0) {
    camera.position.copy(pos); camera.lookAt(target); camera.updateMatrixWorld();
    camera.getWorldDirection(fwd);
    post.dof.focus = Math.max(.2, focus.clone().sub(camera.position).dot(fwd)); post.dof.aper = aper * w / 1920; post.dof.maxCoc = aper ? 16 * w / 1920 : 0;   // aper is in the film's units, for a 1920 wide picture
  }
  /** World point → [x, y, depth] in the flow's frame. Every reading is pinned through this. */
  const proj = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * FW, (1 - p.y) / 2 * FH, p.z]; };
  const render = () => { post.composer.render(); return renderer.domElement; };
  return { canvas: renderer.domElement, renderer, scene, camera, post, look, proj, render };
}
/** A point in cylindrical coordinates round the base's centre: azimuth, radius, height. */
export const cyl = (a, r, y) => new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a));

// A drawn veneer: long grain lines with a slow waver and a few darker growth bands. Not a photograph of wood.
function veneer(seed = 7) {
  const C = 1024, c = document.createElement('canvas'); c.width = c.height = C; const g = c.getContext('2d');
  g.fillStyle = '#7a5a43'; g.fillRect(0, 0, C, C);
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1400; i++) {
    const y0 = R() * C, ph = R() * 6.28, amp = 3 + R() * 9, dark = R() < .62;
    g.strokeStyle = dark ? `rgba(48,30,18,${.05 + R() * .16})` : `rgba(214,176,138,${.04 + R() * .1})`; g.lineWidth = .6 + R() * 2.2;
    g.beginPath();
    for (let x = 0; x <= C; x += 32) { const y = y0 + Math.sin(x / C * 6.28 + ph) * amp + Math.sin(x / C * 12.56 + ph * 2) * amp * .3; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 9; i++) { const y = R() * C, h = 14 + R() * 50; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(40,24,14,0)'); gr.addColorStop(.5, `rgba(40,24,14,${.12 + R() * .16})`); gr.addColorStop(1, 'rgba(40,24,14,0)'); g.fillStyle = gr; g.fillRect(0, y, C, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// —— The set: light, sweep, base ——
/**
 * buildSet(stage, { R: base radius, inlay(g, px, C): draws the base's marks in white on a C × C canvas, px(metres) → pixels,
 *   shadow: shadow map size }) → { key, rim, materials: { alu, brass, acrylic } }.
 * The default inlay is the film's outer tick ring.
 */
export function buildSet(stage, o = {}) {
  const { scene, renderer } = stage, R = o.R ?? 3.35;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = o.env ?? 1.25;   // the film's HDRI ran at 0.8; the stand-in room is dimmer scene.environmentRotation = new THREE.Euler(0, 1.2, 0);

  // warm low-angle key light (long shadows) + cool rims (they separate metal and acrylic from the wood at distance) + soft top light
  const key = new THREE.DirectionalLight('#fff1dc', 3.1);
  key.position.set(-6.2, 4.4, 1.6); key.castShadow = true; key.shadow.mapSize.set(o.shadow ?? 2048, o.shadow ?? 2048);
  Object.assign(key.shadow.camera, { left: -R - 1.2, right: R + 1.2, top: R + 1.2, bottom: -R - 1.2, near: .5, far: 20 });
  key.shadow.bias = -.00012; key.shadow.normalBias = .004; key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight('#b9d2ff', 2.1); rim.position.set(5.5, 3.2, -5.5);
  const rim2 = new THREE.DirectionalLight('#c6dbff', 1.2); rim2.position.set(4.5, 2.6, 6.0);
  const topL = new THREE.DirectionalLight('#eef2f8', .5); topL.position.set(1.5, 8, 3);
  scene.add(key, key.target, rim, rim2, topL);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: o.floor ?? '#877f75', roughness: .94 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wood = veneer(); wood.repeat.set(1.6, 1.6);
  const walnut = new THREE.MeshStandardMaterial({ map: wood, roughness: .62, color: '#a88d78' });
  const side = walnut.clone(); side.map = wood.clone(); side.map.repeat.set(8, .25); side.map.needsUpdate = true;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, DISC_H, 200, 1), [side, walnut, walnut]);
  disc.position.y = DISC_H / 2; disc.castShadow = disc.receiveShadow = true; scene.add(disc);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(R, .006, 8, 256), new THREE.MeshStandardMaterial({ color: '#d8d8d6', metalness: 1, roughness: .25 }));
  rimRing.rotation.x = Math.PI / 2; rimRing.position.y = DISC_H; scene.add(rimRing);

  // inlay (pale ash colour), cut into the base at the base's own scale and lit with the scene
  {
    const C = 2048, c = document.createElement('canvas'); c.width = c.height = C;
    const x = c.getContext('2d'), px = (v) => (v / R + 1) / 2 * C;
    x.strokeStyle = x.fillStyle = '#fff';
    for (let a = 0; a < 180; a++) {
      const ang = a / 180 * Math.PI * 2, r0 = R - .07, r1 = R - (a % 15 === 0 ? .2 : .12);
      x.lineWidth = (a % 15 === 0 ? 5 : 2.5) * C / 4096; x.beginPath();
      x.moveTo(px(r0 * Math.sin(ang)), px(r0 * Math.cos(ang))); x.lineTo(px(r1 * Math.sin(ang)), px(r1 * Math.cos(ang))); x.stroke();
    }
    x.lineWidth = 3 * C / 4096; x.beginPath(); x.arc(C / 2, C / 2, (R - .26) / R * C / 2, 0, Math.PI * 2); x.stroke();
    o.inlay?.(x, px, C);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const inlay = new THREE.Mesh(new THREE.CircleGeometry(R, 200), new THREE.MeshStandardMaterial({ color: '#efe4cf', alphaMap: t, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
    inlay.rotation.x = -Math.PI / 2; inlay.position.y = DISC_H + .0005; inlay.receiveShadow = true; scene.add(inlay);
  }
  const materials = {
    alu: new THREE.MeshStandardMaterial({ color: '#c8ccd1', metalness: 1, roughness: .27 }),
    brass: new THREE.MeshStandardMaterial({ color: '#d2b07a', metalness: 1, roughness: .27 }),
    // milky acrylic: reads apart from the metal at a glance
    acrylic: new THREE.MeshPhysicalMaterial({ color: '#9fd3d6', roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .06,
      transmission: .72, thickness: .5, ior: 1.49, attenuationColor: new THREE.Color('#5fb3b8'), attenuationDistance: .45, specularIntensity: 1 }),
  };
  return { key, rim, materials, R };
}

// —— Stacks: one plate = one stated quantity ——
/**
 * makeStacks(stage, set, stacks, { every: 10 }) → { sheets, update(t), landed(stack, t), top(stack, t) }.
 * A stack: { x, z, a: yaw, n: plates, mat: 'alu' | 'acrylic',
 *   cascade: { at, len, n }  the first n plates assemble bottom to top from `at` over `len` s (n defaults to all; at < 0 means already there),
 *   feed: { at, step, fall } the rest arrive one by one from out of frame, one every `step` s, each taking `fall` s }.
 * Every `every`-th plate is brass in every stack: the stack is its own ruler.
 * A plate's place is a pure function of time.
 */
export function makeStacks(stage, set, stacks, o = {}) {
  const every = o.every ?? 10, sheets = [];
  stacks.forEach((s, si) => {
    const nBase = Math.min(s.n, s.cascade?.n ?? (s.feed ? 0 : s.n)), c = s.cascade ?? { at: -1, len: .01 }, f = s.feed ?? { at: 0, step: .1, fall: .42 };
    for (let k = 0; k < s.n; k++) {
      const brass = (k + 1) % every === 0;
      let t0, land, mode;
      if (k < nBase) { land = c.at + c.len * Math.pow((k + 1) / nBase, .85); t0 = land - .11; mode = 'c'; }
      else { t0 = f.at + (k - nBase) * f.step; land = t0 + f.fall; mode = 'd'; }
      sheets.push({ s, k, brass, t0, land, mode, g: brass ? 'brass' : s.mat ?? 'alu',
        jt: (hash(si * 1000 + k) - .5) * .007, jr: (hash(si * 1000 + k + .5) - .5) * .007,
        ja: (hash(si * 777 + k * 3.1) - .5) * .016, shade: .9 + hash(si * 91 + k * 1.7) * .14 });
    }
  });
  const geo = new THREE.BoxGeometry(SW, TH * .985, SD), groups = {}, meshes = {};
  for (const sh of sheets) { (groups[sh.g] ??= []).push(sh); sh.idx = groups[sh.g].length - 1; }
  for (const g in groups) {
    const m = new THREE.InstancedMesh(geo, set.materials[g], groups[g].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    for (const sh of groups[g]) { const v = g === 'acrylic' ? .97 + (sh.shade - .97) * .3 : sh.shade; m.setColorAt(sh.idx, new THREE.Color(v, v, v)); }
    m.instanceColor.needsUpdate = true; stage.scene.add(m); meshes[g] = m;
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
  function pose(sh, t) {
    const { s, k } = sh;
    if (t < sh.t0) { M4.compose(P.set(0, -5, 0), Q.identity(), ZERO); return M4; }
    let y = DISC_H + TH * (k + .5), yaw = s.a + sh.ja, dt = 0, tilt = 0;
    if (sh.mode === 'c') { const u = seg(t, sh.t0, sh.land); y += .12 * (1 - eo(u)); }
    else {   // fed: a quintic ease-out and a yaw that unwinds, so the plate is placed, not dropped
      const u = seg(t, sh.t0, sh.land), f = Math.pow(1 - u, 5), j = k;
      y += 1.0 * f; yaw += (hash(j * 13.7) > .5 ? 1 : -1) * (.35 + hash(j * 2.9) * .25) * f; dt = (hash(j * 3.3) - .5) * .05 * f; tilt = (hash(j * 5.1) - .5) * .12 * f;
    }
    const tx = Math.cos(s.a), tz = -Math.sin(s.a), rx = Math.sin(s.a), rz = Math.cos(s.a);
    P.set(s.x + tx * (sh.jt + dt) + rx * sh.jr, y, s.z + tz * (sh.jt + dt) + rz * sh.jr);
    Q.setFromEuler(E.set(tilt, yaw, tilt * .6, 'YXZ')); M4.compose(P, Q, ONE); return M4;
  }
  function update(t) {
    for (const sh of sheets) meshes[sh.g].setMatrixAt(sh.idx, pose(sh, t));
    for (const g in meshes) meshes[g].instanceMatrix.needsUpdate = true;
  }
  /** How many plates of a stack have settled at t. A counter rolls with this, never with time. */
  const landed = (s, t) => { let c = 0; for (const sh of sheets) if (sh.s === s && sh.land <= t) c++; return c; };
  const top = (s, t) => new THREE.Vector3(s.x, DISC_H + landed(s, t) * TH, s.z);
  /** A corner of a stack at plate k: u, v are -1 or 1 along its width and depth. For brackets and leaders. */
  const corner = (s, k, u, v) => { const tx = Math.cos(s.a), tz = -Math.sin(s.a), rx = Math.sin(s.a), rz = Math.cos(s.a);
    return new THREE.Vector3(s.x + tx * u * SW / 2 + rx * v * SD / 2, DISC_H + TH * k, s.z + tz * u * SW / 2 + rz * v * SD / 2); };
  return { sheets, update, landed, top, corner };
}

// —— The last object: one heavier piece that lands carrying the final number ——
/** makePuck(stage, set, { r, h, x, z, engrave(g, C): draws dark marks on a white C × C face }) → { mesh, update(t, land, yaw), top }. */
export function makePuck(stage, set, o = {}) {
  const PR = o.r ?? .64, PH = o.h ?? .075, C = 1024;
  const pc = document.createElement('canvas'); pc.width = pc.height = C; const g = pc.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, C, C);
  g.strokeStyle = g.fillStyle = '#3b2a12';
  g.lineWidth = 5; g.beginPath(); g.arc(512, 512, 470, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(512, 512, 446, 0, Math.PI * 2); g.stroke();
  for (let a = 0; a < 120; a++) { const ang = a / 120 * Math.PI * 2, r0 = 446, r1 = a % 10 === 0 ? 410 : 428; g.lineWidth = a % 10 === 0 ? 4 : 2; g.beginPath(); g.moveTo(512 + r0 * Math.sin(ang), 512 + r0 * Math.cos(ang)); g.lineTo(512 + r1 * Math.sin(ang), 512 + r1 * Math.cos(ang)); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  o.engrave?.(g, C);
  const tex = new THREE.CanvasTexture(pc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ color: '#dcbd86', map: tex, metalness: 1, roughness: .26 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, PH, 160), [set.materials.brass, face, set.materials.brass]);
  mesh.castShadow = mesh.receiveShadow = true; stage.scene.add(mesh);
  const x = o.x ?? 0, z = o.z ?? 0;
  /** It falls with gravity from out of frame over the half second before `land`, then one very small damped bounce. */
  function update(t, land, yaw = 0) {
    const t0 = land - .5, u = seg(t, t0, land);
    mesh.visible = t > t0;
    let y = DISC_H + PH / 2 + 2.6 * (1 - u * u);
    if (t > land) { const b = t - land; y += .012 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 26)); }
    mesh.position.set(x, y, z); mesh.rotation.set(0, yaw + (1 - eo(u)) * .9, 0);
  }
  return { mesh, update, top: new THREE.Vector3(x, DISC_H + PH, z) };
}

// —— The reading kit, on the 2D canvas ——
export function line(g, pts, a, color = INK, w = 1.4) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }
export function dot(g, x, y, a, color = INK, r = 3.2) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore(); }
export function plate(g, x, y, w, h, a) { if (a <= .01) return; g.save(); g.globalAlpha = a * .84; g.fillStyle = '#efebe4'; g.beginPath(); g.roundRect(x, y, w, h, 4); g.fill(); g.restore(); }
const SWATCH = { alu: '#a9adb2', acrylic: '#9fd3d6', brass: '#d2b07a' };
export function swatch(g, x, y, mat, a, size = 15) { if (a <= .01) return; g.save(); g.globalAlpha = a; g.fillStyle = SWATCH[mat] ?? mat; g.strokeStyle = INK; g.lineWidth = 1; g.fillRect(x, y - size, size, size); g.strokeRect(x + .5, y - size + .5, size - 1, size - 1); g.restore(); }
/** Draw text and register it once it is solid. align 'left' | 'right' | 'center'; `as` is what is registered (a counter registers its landing value). */
export function text(g, read, id, s, x, y, font, color, a = 1, align = 'left', as = s) {
  if (a <= .01) return 0;
  g.save(); g.globalAlpha = a; g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
  const w = g.measureText(s).width, sz = parseFloat(font.split(' ')[1]), x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  g.restore();
  if (read && a >= .9) read(id, as, x0, y - sz, w, sz * 1.25);
  return w;
}
const width = (g, s, font) => { g.save(); g.font = font; const w = g.measureText(s).width; g.restore(); return w; };
/**
 * A reading pinned to a point of the object: dot, leader, a swatch of the material, the category line, then value and unit, on a paper plate.
 * at: [x, y] from stage.proj; side -1 goes left, 1 right; a 0..1 fades it in with a 16 px rise.
 * o: { id, label, value, unit, mat, lift, as (the value registered; null registers nothing, for a counter still rolling), color, box: [x0, y0, x1, y1] the safe box it is clamped to }.
 */
export function reading(g, read, at, side, a, o) {
  if (a <= .01) return null;
  const fV = o.fV ?? '300 76px "Noto Sans KR"', fU = o.fU ?? '500 30px "Noto Sans KR"', fT = o.fT ?? '500 34px "Noto Sans KR"', k = eo(a), [ax, ay] = at;
  const vs = parseFloat(fV.split(' ')[1]), ts = parseFloat(fT.split(' ')[1]);
  const wv = width(g, o.as ?? o.value, fV), wu = o.unit ? width(g, o.unit, fU) + 12 : 0, wt = width(g, o.label, fT) + 30, tw = Math.max(wv + wu, wt);
  const box = o.box ?? [80, 150, g.canvas.width - 80, g.canvas.height - 80], ph = vs + ts + 46;
  let ex = ax + side * (o.reach ?? 70) * k, ey = ay - (o.lift ?? 96) * k + 16 * (1 - k);
  ex = side < 0 ? clamp(ex, box[0] + tw + 14, box[2]) : clamp(ex, box[0], box[2] - tw - 14);
  ey = clamp(ey, box[1] + ph, box[3]);
  const x0 = side < 0 ? ex - tw : ex;
  plate(g, x0 - 16, ey - ph + 8, tw + 32, ph, a);
  dot(g, ax, ay, a, o.color ?? INK); line(g, [[ax, ay], [ex, ey - ph / 2], [side < 0 ? x0 + tw + 8 : x0 - 8, ey - ph / 2]], a * .8, o.color ?? INK);
  const w = text(g, o.as === null ? null : read, o.id + 'v', o.value, x0, ey - 14, fV, o.color ?? INK, a, 'left', o.as ?? o.value);
  if (o.unit) text(g, null, o.id + 'u', o.unit, x0 + w + 12, ey - 14, fU, INK2, a);
  if (o.mat) swatch(g, x0, ey - vs - 20, o.mat, a, 18);
  text(g, read, o.id + 't', o.label, x0 + (o.mat ? 30 : 0), ey - vs - 20, fT, INK2, a);
  return [x0, ey - ph, x0 + tw, ey];
}
/** A verdict: the upper-left third, accent colour, underlined by a rule that grows. Only after the readings it judges have settled. */
export function verdict(g, read, id, s, a, x = 120, y = 232, font = '500 52px "Noto Sans KR"') {
  if (a <= .01) return;
  const w = width(g, s, font);
  plate(g, x - 24, y - 70, w + 48, 104, a); line(g, [[x, y + 18], [x + w * eo(a), y + 18]], a, ACC, 2);
  text(g, read, id, s, x, y, font, ACC, a);
}
/** A bracket clamped on the edge of some plates, with its rule ("1 plate = 10"). A and B are screen points of the two ends. */
export function bracket(g, read, id, A, B, label, a, dy = 40, font = '500 42px "Noto Sans KR"') {
  if (a <= .01) return;
  const x = Math.min(A[0], B[0]) - 26, my = (A[1] + B[1]) / 2, ww = width(g, label, font), tx = Math.max(x - 70, 110 + ww), ty = my + dy + 14;
  line(g, [[x + 12, A[1]], [x, A[1]], [x, B[1]], [x + 12, B[1]]], a, INK, 1.6); line(g, [[x, my], [x - 60, my + dy]], a, INK, 1.2);
  plate(g, tx - ww - 18, ty - 46, ww + 36, 62, a);
  text(g, read, id, label, tx, ty, font, INK, a, 'right');
}
/** The source line: small, a corner away from the readings, in frame with the data. */
export const source = (g, s, a = 1, x = g.canvas.width - 90, y = 78) => text(g, null, 'src', s, x, y, '400 22px "Noto Sans KR"', INK2, a, 'right');
export { lerp };
