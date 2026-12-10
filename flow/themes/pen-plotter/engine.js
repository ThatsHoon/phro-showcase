// Pen plotter on a desk: the machine and the sheet, in three.js, for a stroke program from plot.js.
// Adapted from Lemo-Opuscar styles/pen-plotter/demo (MIT). plot.js (program, kinematics, ink) is copied unchanged; this
// file is cut out of the demo's main.js: the plotter rig (bed, rails, beam, carriage, Z holder and gripper, colour-coded
// pens, rack, tape), the lamp light, the paper texture drawn incrementally (makeSheet), and the time warp (stretches at
// real machine speed with jumps between them). Left out: the survey room, the props, the DEM map and its data, the lifted
// relief, depth of field and the post chain, the end card, sound.
// Changes from the demo: one sheet canvas at a fixed resolution (no close-up patches); the GL picture is rendered at
// `scale` of the frame (2/3 by default) without supersampling and printed into the flow's 2D canvas; a shadow map of 1024;
// strokes may carry a `label` (a word written by the pen along its baseline stroke, see sheetMark); a picture is reused
// while the stepped time repeats.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildProgram, plotState, drawStroke, strokeBox, pointAt, RACK, INK } from './plot.js';

export { buildProgram, plotState, RACK, INK };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const PEN = { black: 0, brown: 1, grey: 2, red: 3 };
export const PEN_COL = [0x1a1a1e, 0x6d3a1c, 0xa29f97, 0xc8261e];
export const PAPER = '#F1ECDF';

/**
 * Film time → machine time. stretches: [[filmT, machineT], ...] in order; inside a stretch the machine runs at real
 * speed, between stretches it jumps. stop (optional): machine time is held there.
 */
export const warp = (stretches, stop = Infinity) => t => { let w = stretches[0]; for (const x of stretches) if (x[0] <= t) w = x; return Math.min(stop, w[1] + (t - w[0])); };

// a word on the sheet: drawn in the pen's ink with a canvas font, revealed up to where the pen is along its baseline
// stroke (the stroke itself is the underline). The style's single-line fonts have no Korean.
function drawLabel(ctx, s, k, ox, oy, upto) {
  const L = s.label, p = s.pts;
  const [ex] = upto >= s.len ? [p[p.length - 2]] : pointAt(s, upto);
  ctx.save(); ctx.beginPath(); ctx.rect((p[0] - ox - 1) * k, (L.y - L.size * 1.2 - oy) * k, (ex - p[0] + 1) * k, L.size * 1.6 * k); ctx.clip();
  ctx.fillStyle = INK[s.p]; ctx.font = `${L.weight ?? 500} ${L.size * k}px ${L.font ?? '"Noto Sans KR", "Noto Sans CJK KR", sans-serif'}`; ctx.textBaseline = 'alphabetic';
  ctx.fillText(L.text, (L.x - ox) * k, (L.y - oy) * k);
  ctx.restore();
}
export function sheetMark(ctx, s, k, ox, oy, upto = Infinity) { drawStroke(ctx, s, k, ox, oy, upto); if (s.label) drawLabel(ctx, s, k, ox, oy, upto); }

/**
 * The desk, the plotter and one sheet. data: { sheet: [w, h] mm, strokes: [{ p: pen, pts: [x, y, ...] mm y down, seg,
 * dbl?, label?: { text, x, y, size } }] }. Returns { G (the program), scene, camera, canvas, wp, set(t, P), render(t, cam), proj }.
 */
export function createPlotter(data, { frameW = 1920, frameH = 1080, scale = 2 / 3, pxPerMm = 6, fps = 30 } = {}) {
  const IW = Math.round(frameW * scale), IH = Math.round(frameH * scale);
  const canvas = document.createElement('canvas'); canvas.width = IW; canvas.height = IH;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(IW, IH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .55;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080b);
  const camera = new THREE.PerspectiveCamera(36, frameW / frameH, .005, 30);
  const G = buildProgram(data), { S, PRE, PROG } = G;
  const [SHW, SHH] = data.sheet;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const wp = (sx, sy, h = 0) => V(sx / 1000 - SHW / 2000, h / 1000, sy / 1000 - SHH / 2000);   // sheet mm → world metres
  const shadowAll = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const std = (color, roughness = .5, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const TABLE_Y = -.024;
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, .04, 1.15), std(0x3a2416, .55)); table.position.y = TABLE_Y - .02; table.receiveShadow = true; scene.add(table);
  // ---------- the plotter
  const alu = std(0xb9bdc2, .32, 1), steel = std(0xdfe3e8, .14, 1), black = std(0x141416, .42, .15), matte = std(0x0c0c0d, .75), rubber = std(0x080808, .9);
  const bed = new THREE.Mesh(new RoundedBoxGeometry(.8, .022, .62, 2, .003), std(0xcfcfc9, .7)); bed.position.set(0, -.011, 0); bed.receiveShadow = true; scene.add(bed);
  const RX = .375, RZ0 = -.3, RZ1 = .3;
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.03, .032, RZ1 - RZ0), alu); rail.position.set(s * RX, .016, 0); scene.add(rail);
    for (const zz of [RZ0 - .01, RZ1 + .01]) { const cap = new THREE.Mesh(new RoundedBoxGeometry(.04, .045, .02, 2, .003), black); cap.position.set(s * RX, .0225, zz); scene.add(cap); }
  }
  const beam = new THREE.Group(); scene.add(beam);
  for (const s of [-1, 1]) { const blk = new THREE.Mesh(new RoundedBoxGeometry(.055, .1, .07, 3, .004), black); blk.position.set(s * RX, .082, 0); beam.add(blk); }
  const mot = new THREE.Mesh(new RoundedBoxGeometry(.044, .044, .044, 2, .003), matte); mot.position.set(RX, .155, 0); beam.add(mot);
  for (const [y, z] of [[.098, -.012], [.128, -.012]]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.0055, .0055, RX * 2, 16), steel); rod.rotation.z = Math.PI / 2; rod.position.set(0, y, z); beam.add(rod); }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(RX * 2, .006, .0016), rubber); belt.position.set(0, .113, -.026); beam.add(belt);
  const PEN_DZ = .03;
  const car = new THREE.Group(); beam.add(car);
  { const cb = new THREE.Mesh(new RoundedBoxGeometry(.07, .075, .045, 3, .005), black); cb.position.set(0, .112, -.004); car.add(cb);
    const servo = new THREE.Mesh(new RoundedBoxGeometry(.03, .022, .02, 2, .003), std(0x1d3f8a, .5)); servo.position.set(-.024, .158, .004); car.add(servo);
    const guide1 = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .09, 12), steel); guide1.position.set(-.012, .1, PEN_DZ - .012); car.add(guide1);
    const guide2 = guide1.clone(); guide2.position.x = .012; car.add(guide2);
    const plate = new THREE.Mesh(new RoundedBoxGeometry(.05, .07, .008, 2, .002), black); plate.position.set(0, .112, .02); car.add(plate); }
  const holder = new THREE.Group(); car.add(holder);
  { const blk = new THREE.Mesh(new RoundedBoxGeometry(.04, .018, .028, 2, .003), alu); blk.position.set(0, .066, PEN_DZ - .006); holder.add(blk);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.0085, .002, 10, 32), alu); ring.rotation.x = Math.PI / 2; ring.position.set(0, .057, PEN_DZ); holder.add(ring); }
  const jaws = [-1, 1].map(s => { const j = new THREE.Mesh(new RoundedBoxGeometry(.008, .014, .016, 2, .002), std(0x2a2a2c, .4, .3)); j.position.set(s * .01, .046, PEN_DZ); holder.add(j); return j; });
  const pens = PEN_COL.map(c => {
    const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 });
    const part = (geo, y, mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.y = y; g.add(o); };
    part(new THREE.CylinderGeometry(.0052, .0052, .085, 24), .061); part(new THREE.CylinderGeometry(.0056, .0056, .022, 24), .111);
    part(new THREE.CylinderGeometry(.0054, .0054, .004, 24), .093, std(0xe9e4d6, .5)); part(new THREE.CylinderGeometry(.0058, .0058, .012, 24), .046, black);
    part(new THREE.CylinderGeometry(.0052, .0016, .014, 24), .011); part(new THREE.CylinderGeometry(.0011, .0006, .0045, 12), .00225, std(0xcfcfcf, .3, .7));
    scene.add(g); shadowAll(g); return g;
  });
  const rack = new THREE.Group(); scene.add(rack);
  { const [x0, y0] = RACK(0), [, y3] = RACK(3); const c0 = wp(x0, (y0 + y3) / 2);
    const bar = new THREE.Mesh(new RoundedBoxGeometry(.022, .006, (y3 - y0) / 1000 + .03, 2, .002), alu); bar.position.set(c0.x, .003, c0.z); rack.add(bar);
    for (let k = 0; k < 4; k++) { const p = wp(...RACK(k)); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.0072, .0062, .012, 20, 1, true), rubber); cup.position.set(p.x, .006, p.z); rack.add(cup);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .001, 16), std(PEN_COL[k], .5)); dot.position.set(p.x + .013, .0062, p.z); rack.add(dot); } }
  shadowAll(beam); shadowAll(rack);
  { const tapeMat = std(0xe6d8b0, .8, 0, { transparent: true, opacity: .9 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const tp = new THREE.Mesh(new THREE.BoxGeometry(.05, .0004, .02), tapeMat); tp.position.set(sx * SHW / 2000, .0011, sz * SHH / 2000); tp.rotation.y = sx * sz * .78; scene.add(tp); } }
  // ---------- one warm lamp at the front left, a cool counter-light
  const LAMP_HEAD = V(-.31, .54, .3), LAMP_AIM = V(.02, 0, -.02);
  const key = new THREE.SpotLight(0xffc68e, 3, 3, .8, .8, 1.6);
  key.position.copy(LAMP_HEAD); key.target.position.copy(LAMP_AIM);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0001; key.shadow.normalBias = .0015; key.shadow.radius = 3; key.shadow.camera.near = .05; key.shadow.camera.far = 2;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xc9d4ff, 0x1a120a, .3));
  const moon = new THREE.DirectionalLight(0x6f8fd0, .35); moon.position.set(-.6, 1.4, -2); scene.add(moon);
  const bounce = new THREE.PointLight(0xffb070, .25, 1.6, 2); bounce.position.set(.1, .25, .3); scene.add(bounce);
  // ---------- the paper: drawn forward incrementally, from scratch when time runs back
  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  { const x = grain.getContext('2d'), img = x.createImageData(256, 256), d = img.data; let sd = 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < d.length; k += 4) { const n = (r() - .5) * 9; d[k] = 241 + n; d[k + 1] = 236 + n; d[k + 2] = 223 + n * .9; d[k + 3] = 255; }
    x.putImageData(img, 0, 0); }
  const BOX = S.map(strokeBox), k = pxPerMm;
  const cv = document.createElement('canvas'); cv.width = Math.round(SHW * k); cv.height = Math.round(SHH * k);
  const ctx = cv.getContext('2d'), pat = ctx.createPattern(grain, 'repeat');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SHW / 1000, SHH / 1000), new THREE.MeshStandardMaterial({ map: tex, roughness: .93 }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.copy(wp(SHW / 2, SHH / 2, .4)); sheet.receiveShadow = true; scene.add(sheet);
  let n = -1, saved = null;
  const begin = () => { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'multiply'; };
  const reset = () => { ctx.fillStyle = pat; ctx.fillRect(0, 0, cv.width, cv.height); begin(); for (const i of PRE) sheetMark(ctx, S[i], k, 0, 0); ctx.restore(); n = 0; };
  function updateSheet(st) {
    if (saved) { ctx.putImageData(saved.img, saved.rx, saved.ry); saved = null; }
    if (n < 0 || st.n < n) reset();
    if (st.n > n) { begin(); for (let q = n; q < st.n; q++) sheetMark(ctx, S[PROG[q]], k, 0, 0); ctx.restore(); n = st.n; }
    if (st.cur && st.cur.d > 0) {   // the stroke under the pen, drawn partially; taken back before the next frame
      const b = BOX[st.cur.i], s = S[st.cur.i], m = s.label ? s.label.size * 1.3 : 1.5;
      const rx = Math.max(0, Math.floor((b[0] - m) * k)), ry = Math.max(0, Math.floor((b[1] - m * 1.3) * k));
      const rw = Math.min(cv.width, Math.ceil((b[2] + m) * k)) - rx, rh = Math.min(cv.height, Math.ceil((b[3] + m) * k)) - ry;
      if (rw > 0 && rh > 0) { saved = { img: ctx.getImageData(rx, ry, rw, rh), rx, ry }; begin(); sheetMark(ctx, s, k, 0, 0, st.cur.d); ctx.restore(); }
    }
    tex.needsUpdate = true;
  }
  /** Pose the machine and the sheet at machine time P. Returns the plot state. */
  function set(P) {
    const st = plotState(G, P), z = st.z / 1000, pw = wp(st.x, st.y);
    beam.position.z = pw.z - PEN_DZ; car.position.x = pw.x; holder.position.y = z;
    jaws[0].position.x = -.0066 - .004 * (1 - st.grip); jaws[1].position.x = .0066 + .004 * (1 - st.grip);
    pens.forEach((pn, i) => { if (i === st.held) pn.position.set(pw.x, z, pw.z); else { const r = wp(...RACK(i)); pn.position.set(r.x, 0, r.z); } });
    return st;
  }
  /** Point the camera: { pos, look, fov }. */
  function aim(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(c.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  const proj = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * frameW, (1 - p.y) / 2 * frameH]; };
  let lastKey = null;
  const self = { textsOnly: false };
  /** The frame at film time t, machine time P, camera c. Reused while the stepped time repeats; camera only during TEXTS. */
  function render(t, P, c) {
    const f = Math.round(t * fps), st = set(P);
    aim(c);
    if (self.textsOnly || f === lastKey) return { canvas, st };
    lastKey = f;
    updateSheet(st);
    renderer.render(scene, camera);
    return { canvas, st };
  }
  // where a stroke index sits in the program (k), and the program index of each stroke
  const kOf = {}; PROG.forEach((i, q) => { kOf[i] = q; });
  return Object.assign(self, { G, scene, camera, canvas, wp, set, aim, render, proj, kOf, V });
}
/** Call with the promise defineFlow returns: TEXTS keeps its boxes but skips the GL passes. */
export async function fastTexts(ready, plotter) {
  await ready;
  const texts = window.TEXTS;
  window.TEXTS = (t) => { plotter.textsOnly = true; try { return texts(t); } finally { plotter.textsOnly = false; } };
}

// ---------- single-line figures for a hero number (unit box 0..0.6 wide, 0..1 tall, y down); retrace with dbl
const circ = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
export const DIGITS = {
  0: [circ(.3, .5, .28, .5, -Math.PI / 2, Math.PI * 1.5, 32)],
  1: [[[.12, .2], [.36, 0], [.36, 1]]],
  2: [[...circ(.3, .27, .26, .26, Math.PI * 1.05, Math.PI * 2.2, 14), [.04, 1], [.58, 1]]],
  3: [[...circ(.29, .25, .24, .24, Math.PI * 1.1, Math.PI * 2.5, 14), ...circ(.29, .73, .27, .27, -Math.PI / 2, Math.PI * .85, 16)]],
  4: [[[.46, 1], [.46, 0], [.02, .7], [.6, .7]]],
  5: [[[.54, 0], [.1, 0], [.06, .45], ...circ(.3, .68, .28, .32, -Math.PI * .8, Math.PI * .85, 16)]],
  6: [[[.52, .05], [.3, 0], [.1, .15], [.03, .5], ...circ(.3, .72, .27, .28, Math.PI, Math.PI * 3, 24)]],
  7: [[[.02, 0], [.58, 0], [.2, 1]]],
  8: [[...circ(.3, .25, .22, .25, Math.PI / 2, Math.PI * 2.5, 24), ...circ(.3, .74, .27, .26, -Math.PI / 2, Math.PI * 1.5, 24)]],
  9: [[...circ(.3, .3, .27, .3, 0, Math.PI * 2, 24), [.57, .3], [.5, 1]]],
};
/** Strokes for a number written in single line at (x, y) top-left, height h (mm), pen p. */
export function number(text, x, y, h, p, seg = 'number') {
  const out = []; let cx = x;
  for (const ch of text) {
    const d = DIGITS[ch]; if (!d) { cx += h * .35; continue; }
    for (const line of d) out.push({ p, seg, dbl: 1, pts: line.flatMap(([u, v]) => [cx + u * h, y + v * h]) });
    cx += h * .78;
  }
  return out;
}
