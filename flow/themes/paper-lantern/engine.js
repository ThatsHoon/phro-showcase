// Paper-cut lightbox: paper motifs and the frame printer for a flow.
// Adapted from Lemo-Opuscar styles/paper-lantern/demo (MIT). Cut out of src/world.js (PAPER, tint, cut, peaks, firs),
// src/shots.js (glowDisc, fir, band, lampPost) and src/main.js (the renderer set-up). Changed here: the film's shots,
// train, track, timeline, subtitles and sound are gone; the renderer draws into its own canvas at SSAA 1 and
// lightbox().print() copies each frame into the flow's 2D canvas, so text can be drawn on top and registered with read().
import * as THREE from 'three';
import { mulberry } from './lib.js';
import { sheet } from './paper.js';
import { Pipe } from './post.js';

// Sheets are cut in neutral grey and coloured by tint(): the colour ladder lives in the materials, not the canvases.
export const PAPER = '#9a9a9a', BASE = new THREE.Color(PAPER).r;
export const tint = (m, hex, k = 1) => m.material.color.set(hex).multiplyScalar(k / BASE);
// Punch holes: an opaque fill under destination-out, or the hole is half cut.
export const cut = (x, fn) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.strokeStyle = '#000'; fn(); x.restore(); };

// A range of summits with carved snow-line slits. o: { x0, x1, base, list: [[cx, height, halfWidth]], seed, lw }
export function peaks(x, o) {
  const { x0, x1, base, list, seed = 1 } = o, R = mulberry(seed);
  const h = u => { let y = 0; for (const [cx, hh, w] of list) { const d = Math.abs(u - cx) / w; y = Math.max(y, hh * Math.max(0, 1 - Math.pow(d, 1.25))); } return y; };
  x.beginPath(); x.moveTo(x0, base - .3);
  for (let u = x0; u <= x1 + .001; u += .0015) x.lineTo(u, base + h(u) + .0008 * Math.sin(u * 400 + seed));
  x.lineTo(x1, base - .3); x.closePath(); x.fill();
  cut(x, () => {
    x.lineWidth = o.lw ?? .0007; x.lineCap = 'round';
    for (const [cx, hh, w] of list) {
      for (const f of [.72, .5]) { if (hh * f < .01) continue;
        x.beginPath(); let st = false;
        for (let u = cx - w; u <= cx + w; u += .0015) { const d = Math.abs(u - cx) / w, top = hh * Math.max(0, 1 - Math.pow(d, 1.25));
          const y = base + top * f + .004 * Math.sin(u * 160 + cx * 30); if (top * f > .004 && y < base + top - .003) { st ? x.lineTo(u, y) : x.moveTo(u, y); st = true; } else st = false; }
        x.stroke(); }
      x.beginPath(); x.moveTo(cx, base + hh - .004); x.lineTo(cx + w * .18 * (R() - .3), base + hh * .55); x.stroke();
    }
  });
}
// A ridge of conifers on a rolling ground line. o: { x0, x1, base, h, gap, seed, roll, ground }
export function firs(x, o) {
  const { x0, x1, base, h, gap, seed = 3, ground = .3 } = o, R = mulberry(seed);
  x.beginPath(); x.moveTo(x0, base - ground); x.lineTo(x0, base);
  for (let u = x0; u < x1; u += .002) x.lineTo(u, base + (o.roll ?? .004) * Math.sin(u * 23 + seed));
  x.lineTo(x1, base); x.lineTo(x1, base - ground); x.closePath(); x.fill();
  for (let u = x0 + R() * gap; u < x1; u += gap * (.6 + R() * .8)) {
    const hh = h * (.6 + R() * .6), w = hh * .32, by = base + (o.roll ?? .004) * Math.sin(u * 23 + seed) - .001;
    x.beginPath(); x.moveTo(u, by + hh);
    for (let k = 0; k < 4; k++) { const t1 = (k + 1) / 4; x.lineTo(u + w * (.35 + .65 * t1), by + hh * (1 - t1)); x.lineTo(u + w * .3 * (1 - t1) + w * .12, by + hh * (1 - t1) + hh * .04); }
    x.lineTo(u + .0012, by - .002); x.lineTo(u - .0012, by - .002);
    for (let k = 3; k >= 0; k--) { const t1 = (k + 1) / 4; x.lineTo(u - w * .3 * (1 - t1) - w * .12, by + hh * (1 - t1) + hh * .04); x.lineTo(u - w * (.35 + .65 * t1), by + hh * (1 - t1)); }
    x.closePath(); x.fill();
  }
}
// One fir at u standing on base, h tall.
export function fir(x, u, base, h) { const w = h * .32; x.beginPath(); x.moveTo(u, base + h);
  for (let k = 0; k < 4; k++) { const t1 = (k + 1) / 4; x.lineTo(u + w * (.35 + .65 * t1), base + h * (1 - t1)); x.lineTo(u + w * .3 * (1 - t1) + w * .12, base + h * (1 - t1) + h * .04); }
  x.lineTo(u + h * .025, base - .01); x.lineTo(u - h * .025, base - .01);
  for (let k = 3; k >= 0; k--) { const t1 = (k + 1) / 4; x.lineTo(u - w * .3 * (1 - t1) - w * .12, base + h * (1 - t1) + h * .04); x.lineTo(u - w * (.35 + .65 * t1), base + h * (1 - t1)); }
  x.closePath(); x.fill(); }
// A filled band under the curve y = f(u).
export function band(x, x0, x1, f, bottom = -.3) { x.beginPath(); x.moveTo(x0, bottom); for (let u = x0; u <= x1 + .001; u += .002) x.lineTo(u, f(u)); x.lineTo(x1, bottom); x.closePath(); x.fill(); }

// An additive point of light (a lamp, a headlight) with an analytic falloff, so no square edge shows. set(k) 0..1.
export function glowDisc(r, col = '#ffd590') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(col) }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 col; uniform float k; void main(){ float r = length(vUv - .5) * 2.; gl_FragColor = vec4(col * k * (pow(max(0., 1. - r), 3.) * .9 + pow(max(0., 1. - r * 4.), 2.) * .8), 1.); }' }));
  m.renderOrder = 12; m.userData.set = k => { m.material.uniforms.k.value = k; }; return m;
}
// A lamp post whose lantern glows (switch it with material.userData.u.uGlowLit).
export function lampPost(U, x, y, z, h = .036) {
  return sheet({ U, w: .02, h: h + .01, x, y: y + h / 2, z, trans: .06, glow: 2.4, glowCol: '#ffc070', ppm: 12000, draw: c => { c.fillStyle = PAPER; c.translate(0, -h / 2);
      c.fillRect(-.0009, 0, .0018, h); c.fillRect(-.004, h - .001, .008, .0016); c.beginPath(); c.moveTo(-.0028, h - .0015); c.lineTo(.0028, h - .0015); c.lineTo(.0022, h - .0075); c.lineTo(-.0022, h - .0075); c.closePath(); c.fill();
      c.save(); c.fillStyle = '#c8a070'; c.fillRect(-.0016, h - .0072, .0032, .0046); c.restore(); },
    glowDraw: g => { g.fillStyle = '#000'; g.fillRect(-.01, -.5, .02, 1); g.translate(0, -h / 2); g.fillStyle = '#fff'; g.fillRect(-.0016, h - .0072, .0032, .0046); } });
}

// The renderer for a flow: VSM soft shadows (never off: they make the paper real), no tone mapping (Pipe grades),
// SSAA 1 because the render browser draws in software. print(g, shot, grade) renders one shot and copies it into g.
// shot is { S, post() } as in the demo; Pipe.shot runs depth of field and bloom, Pipe.final grades and vignettes.
// scale < 1 renders the box smaller and draws it up to the frame: the depth of field and bloom already soften
// the picture, and software WebGL time grows with the pixel count.
export function lightbox(W, H, scale = 1) {
  W = Math.round(W * scale); H = Math.round(H * scale);
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const pipe = new Pipe(renderer, W, H, 1);
  // The sheets of a box stand still, so their soft shadows are drawn once, on the first print, and kept: in software
  // WebGL the shadow pass is about half of every frame. A sheet that moves gets castShadow = false (or set
  // still = false to redraw the shadows every frame). Frames stay a function of t: the casters never change.
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  return {
    renderer, pipe, canvas,
    set still(v) { renderer.shadowMap.autoUpdate = !v; },
    print(g, shot, grade = {}) {
      pipe.shot(shot.S.scene, shot.S.cam, shot.post(), pipe.rtA);
      pipe.final(grade);
      g.drawImage(canvas, 0, 0, g.canvas.width, g.canvas.height);
    },
  };
}
// World point → frame pixel (for placing 2D text beside a paper thing). cam must have its matrices up to date.
export function toFrame(cam, p, W, H) {
  const v = new THREE.Vector3(...p).project(cam);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
}
