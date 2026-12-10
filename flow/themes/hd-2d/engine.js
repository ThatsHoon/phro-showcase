// Adapted from Lemo-Opuscar styles/hd-2d/demo (MIT). Cut out of the film's main.js (renderer, shared camera, post defaults,
// tilt-shift band that follows a sprite) and ui.js (ornament, dialogue box, narration subtitle, spaced capitals), with the film's
// story, voice durations, chapter text, title and credits left out. The 2D parts draw on the flow's canvas and register with read().
import * as THREE from 'three';
import { makePost } from './post_ts.js';

export const SERIF = '"Noto Serif CJK KR", "Liberation Serif", serif', CAPS = '"Liberation Serif", "Noto Serif CJK KR", serif';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/**
 * The diorama camera: ACES, soft shadows, one PerspectiveCamera, post with DOF + tilt-shift + bloom + grade.
 * o = { size: render size (the frame is printed from it), taps, samples, tilt: band strength (17 in the demo's tilt cut, 0 = off) }.
 * shot(scene, { focus, aper, maxCoc, band }) renders and returns the canvas; band = sharp band height 0..1 from the bottom,
 * or a world point the band follows (a sprite's chest).
 */
export function diorama(o = {}) {
  const [w, h] = o.size ?? [1280, 720];
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, .3, 2000);
  let post = null;
  const v = new THREE.Vector3();
  function shot(scene, s = {}) {
    if (!post) {
      post = makePost(renderer, scene, camera, w, h, { ssaa: 1, taps: o.taps ?? 32, samples: o.samples ?? 0 });
      post.bloom.strength = .55; post.bloom.radius = .75; post.bloom.threshold = .85;
    }
    const V = post.vig.uniforms;
    post.dof.scene = scene; V.fade.value = s.fade ?? 1; V.amt.value = .62; V.warm.value = .1; V.sat.value = 1.05; V.contrast.value = .2;
    renderer.toneMappingExposure = s.exposure ?? 1.15; post.bloom.strength = s.bloom ?? .55;
    camera.updateMatrixWorld();
    post.dof.focus = s.focus ?? 10; post.dof.aper = (s.aper ?? 300) * h / 1080; post.dof.maxCoc = (s.maxCoc ?? 22) * h / 1080;
    const tilt = o.tilt ?? 17;
    if (tilt > 0) {
      let c = typeof s.band === 'number' ? s.band : .45;
      if (s.band && typeof s.band === 'object') { v.copy(s.band).project(camera); c = clamp(v.y * .5 + .5, .2, .8); }
      post.dof.tiltAmt = tilt * h / 1080; post.dof.tiltC = c; post.dof.tiltW = .075; post.dof.tiltF = .3; post.dof.maxCoc = Math.max(post.dof.maxCoc, 24 * h / 1080);
      V.sat.value *= 1.16; V.contrast.value = .28;
    } else post.dof.tiltAmt = 0;
    post.composer.render();
    return canvas;
  }
  const project = (p) => { v.copy(p).project(camera); return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080]; };
  return { renderer, camera, shot, project, get post() { return post; } };
}

// Thin gold line with a diamond in the middle
export function ornament(g, cx, y, w, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#e2c989'; g.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    const gr = g.createLinearGradient(cx, 0, cx + s * w, 0); gr.addColorStop(0, 'rgba(226,201,137,1)'); gr.addColorStop(1, 'rgba(226,201,137,0)');
    g.strokeStyle = gr; g.beginPath(); g.moveTo(cx + s * 16, y); g.lineTo(cx + s * w, y); g.stroke();
    g.beginPath(); g.arc(cx + s * 26, y, 2.5, 0, 7); g.fill();
  }
  g.strokeStyle = '#c9a863'; g.beginPath(); g.moveTo(cx, y - 8); g.lineTo(cx + 8, y); g.lineTo(cx, y + 8); g.lineTo(cx - 8, y); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(cx, y - 3.5); g.lineTo(cx + 3.5, y); g.lineTo(cx, y + 3.5); g.lineTo(cx - 3.5, y); g.closePath(); g.fill();
  g.restore();
}
/** Spaced capitals centred on x (chapter labels, titles). */
export function spaced(g, text, x, y, sp) {
  const ws = [...text].map((c) => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = x - tot / 2; g.textAlign = 'center'; [...text].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i] + sp; });
}

/**
 * Dialogue box: dark navy plate, thin gold frame, diamond corners, a name plate on the top edge, text typed over [t0, t0 + type],
 * a blinking caret when done. It slides up 14 px on entry and leaves by t1. Registers the name and the finished line only.
 */
export function dialog(g, read, id, t, { who, text, t0, t1, type = .5, W = 1920, H = 1080, bw = 1100, bh = 190 }) {
  const a = ss(seg(t, t0 - .3, t0)) * (1 - ss(seg(t, t1 - .3, t1)));
  if (a <= 0) return;
  const x = (W - bw) / 2, y = H - bh - 58 + (1 - a) * 14;
  g.save(); g.globalAlpha = a;
  const bgr = g.createLinearGradient(0, y, 0, y + bh); bgr.addColorStop(0, 'rgba(14,18,34,.86)'); bgr.addColorStop(1, 'rgba(6,8,18,.9)');
  g.fillStyle = bgr; g.fillRect(x, y, bw, bh);
  g.strokeStyle = 'rgba(214,190,130,.9)'; g.lineWidth = 2; g.strokeRect(x + .5, y + .5, bw - 1, bh - 1);
  g.strokeStyle = 'rgba(214,190,130,.35)'; g.lineWidth = 1; g.strokeRect(x + 7.5, y + 7.5, bw - 15, bh - 15);
  for (const [cx, cy] of [[x, y], [x + bw, y], [x, y + bh], [x + bw, y + bh]]) { g.fillStyle = '#e2c989'; g.beginPath(); g.moveTo(cx, cy - 7); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 7); g.lineTo(cx - 7, cy); g.fill(); }
  g.font = `600 34px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const nw = g.measureText(who).width + 56;
  g.fillStyle = 'rgba(10,12,24,.95)'; g.fillRect(x + 36, y - 26, nw, 50); g.strokeStyle = 'rgba(214,190,130,.9)'; g.lineWidth = 1.5; g.strokeRect(x + 36.5, y - 25.5, nw - 1, 49);
  g.fillStyle = '#e8d5a4'; g.fillText(who, x + 64, y - 1);
  if (read && a >= .9) read(`${id}.who`, who, x + 64, y - 18, nw - 56, 36);
  g.font = `500 46px ${SERIF}`; g.fillStyle = '#f4efe4';
  const n = [...text].length, shown = Math.floor(n * clamp((t - t0) / type));
  g.fillText([...text].slice(0, shown).join(''), x + 72, y + bh / 2 + 6);
  if (shown >= n) {
    if (read && a >= .9) read(id, text, x + 72, y + bh / 2 - 18, g.measureText(text).width, 48);
    if (Math.floor(t * 2.5) % 2 === 0) { g.fillStyle = '#e2c989'; const tx = x + bw - 56, ty = y + bh - 38; g.beginPath(); g.moveTo(tx - 9, ty - 5); g.lineTo(tx + 9, ty - 5); g.lineTo(tx, ty + 6); g.fill(); }
  }
  g.restore();
}

/** Narration subtitle: italic serif, centred low on a soft dark band, in 0.35 s. */
// t1 defaults to a large finite time: seg() over Infinity gives NaN, and a NaN alpha draws at full opacity
export function subtitle(g, read, id, t, { text, t0, t1 = 1e9, W = 1920, H = 1080, size = 50 }) {
  const a = ss(seg(t, t0 - .15, t0 + .2)) * (1 - ss(seg(t, t1, t1 + .35)));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `italic 500 ${size}px ${SERIF}`;
  const y = H - 88, tw = g.measureText(text).width;
  const sh = g.createLinearGradient(0, y - 70, 0, y + 40); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.5, 'rgba(0,0,0,.38)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(W / 2 - tw / 2 - 160, y - 70, tw + 320, 110);
  g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 10; g.shadowOffsetY = 2; g.fillStyle = '#f6f0e2'; g.fillText(text, W / 2, y);
  g.restore();
  if (read && a >= .9) read(id, text, W / 2 - tw / 2, y - size * .85, tw, size * 1.1);
}
