// Adapted from Lemo-Opuscar styles/backrooms/demo (MIT). Cut out of the film's main.js (renderer, post chain, handheld rig,
// flicker and auto-exposure curves, tape events) and subs.js (608 caption drawing); the film's story, voices, sound events
// and end card are not here. Everything is a function of t.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { seg, hash, vnoise, env } from '/core/lib.js';
import { makePost } from './post.js';
import { VHS } from './vhs.js';
import { drawOSD } from './osd.js';
import { U, updateLights } from './world.js';

/**
 * The camcorder: a three.js scene rendered at tape size (sw × sh, 4:3), through depth of field and bloom, then the VHS pass
 * into its own canvas of out[0] × out[1] (4:3, OSD composited inside the signal). shot(o) renders one frame and returns that canvas;
 * the flow prints it into its 2D frame with pillar() and draws captions on top.
 */
export function camcorder({ sw = 480, sh = 360, out = [640, 480], ao = false } = {}) {
  // ponytail: the tape renders at 480 × 360 and the VHS pass at 640 × 480 (the demo used 720 × 540 and 1920 × 1080);
  // software WebGL took about 5 s a frame at the demo's sizes. MSAA is off (the tape blur hides the edges) and the focus
  // gather takes 24 taps, not 96 (most of the frame's cost was there). Raise them where a GPU renders.
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(out[0], out[1], false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.85;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 0);
  const camera = new THREE.PerspectiveCamera(40, 4 / 3, .03, 160); camera.rotation.order = 'YXZ';
  const post = makePost(renderer, scene, camera, sw, sh, { ssaa: 1, samples: 0, taps: 24, ao, aoRadius: .55, aoThickness: 1.2, aoScale: 1.6, aoAmt: .75 });
  post.bloom.strength = .5; post.bloom.radius = .55; post.bloom.threshold = 1.1;
  post.vig.uniforms.amt.value = 0; post.vig.uniforms.contrast.value = 0; post.vig.uniforms.sat.value = 1;
  post.dof.maxCoc = 14;
  const osd = document.createElement('canvas'); osd.width = 720; osd.height = 540;   // osd.js lays out for a 720 × 540 tape, whatever the render size
  const osdTex = new THREE.CanvasTexture(osd); osdTex.minFilter = osdTex.magFilter = THREE.LinearFilter; osdTex.generateMipmaps = false;
  const vhs = new ShaderPass(VHS);
  vhs.uniforms.tOSD.value = osdTex; vhs.uniforms.res.value = out; vhs.uniforms.src.value = [sw, sh];
  post.composer.addPass(vhs);

  /**
   * o = { t, pose: {x, y, z, yaw, pitch, roll}, fov (horizontal, degrees; 52 wide, 27 zoomed), focus (m), aper,
   *       light (global 0..1 from flicker()), dark (from darkMem(), lifts exposure and gain), extra(L, t) per-light multiplier,
   *       tape: { track, roll, off } from tape(), tint [r, g, b] white balance, osd: drawOSD options }
   */
  function shot(o) {
    const p = o.pose, t = o.t;
    camera.position.set(p.x, p.y, p.z); camera.rotation.set(p.pitch, p.yaw, p.roll ?? 0);
    const hf = (o.fov ?? 52) * Math.PI / 180; camera.fov = 2 * Math.atan(Math.tan(hf / 2) / (4 / 3)) * 180 / Math.PI;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const g = o.light ?? 1;
    updateLights(t, g, o.extra ?? null);
    U.uFogG.value = .35 + .65 * g; U.uTime.value = t;
    scene.background.copy(U.uFogCol.value).multiplyScalar(U.uFogG.value * .15);   // far end: dark, never a bright block of fog
    post.dof.focus = o.focus ?? 3; post.dof.aper = o.aper ?? .6;
    const u = vhs.uniforms, dm = o.dark ?? 0, tp = o.tape ?? {};
    u.frame.value = Math.floor(t * 30);   // tape runs at 30 frames a second: noise steps at 30 fps
    u.tint.value = o.tint ?? [1, 1, .95];
    u.expo.value = (1 + .45 * dm) * (0.97 + .03 * Math.sin(t * .47));
    u.gain.value = .032 + .08 * dm + .02 * seg(o.fov ?? 52, 52, 20) + (o.fear ?? 0) * .01;
    u.track.value = tp.track ?? 0; u.roll.value = tp.roll ?? 0; u.off.value = tp.off ?? 0;
    drawOSD(osd, { t, ...o.osd }); osdTex.needsUpdate = true;
    post.composer.render();
    return canvas;
  }
  return { renderer, scene, camera, post, vhs, osd, shot, canvas };
}

/** Print the camcorder picture into the 2D frame, pillarboxed 4:3 in black. Returns the picture's box. */
export function pillar(g, pic, W, H) {
  const w = Math.round(H * 4 / 3), x = Math.round((W - w) / 2);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = 'high'; g.drawImage(pic, x, 0, w, H);
  return { x, y: 0, w, h: H };
}

/** World point → frame pixel inside the pillarbox (for a caption that points at something, or a read() box). */
export function project(camera, box, x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return [box.x + (v.x + 1) / 2 * box.w, box.y + (1 - v.y) / 2 * box.h, v.z < 1];
}

// Handheld = walking gait + breathing (0.27 Hz) + tremor at ~1, 3.5 and 9 Hz scaled by fear. hold 0 freezes all of it (a held breath).
const nz = (t, f, s) => vnoise(t * f + s * 17.3) - .5;
export const STRIDE = .72;
/** base = {x, y, z, yaw, pitch}; walk 0..1 = how much the operator is walking; dist = metres walked (gait phase); fear 0..1; hold 0..1. */
export function handheld(t, base, { walk = 0, dist = 0, fear = 0, hold = 1 } = {}) {
  const ph = dist / STRIDE * Math.PI, br = Math.sin(t * Math.PI * 2 * .27);
  let { x, y, z, yaw, pitch } = base;
  y += .032 * walk * (Math.abs(Math.sin(ph)) - .6) + br * .006 * hold;
  const sway = .018 * walk * Math.sin(ph);
  pitch += (nz(t, 1.1, 1) * .016 + nz(t, 3.7, 2) * .005 * (1 + 2 * fear) + nz(t, 9.5, 3) * .0022 * fear + br * .006) * hold;
  yaw += (nz(t, .9, 4) * .018 + nz(t, 3.3, 5) * .005 * (1 + 2 * fear) + .011 * walk * Math.sin(ph)) * hold;
  const roll = (nz(t, .6, 6) * .035 + .014 * walk * Math.sin(ph) + nz(t, 7, 7) * .003 * fear) * hold + .012;
  x += Math.cos(yaw) * sway * hold; z += -Math.sin(yaw) * sway * hold;
  return { x, y, z, yaw, pitch, roll };
}

/** Global light for a flicker: each time in `at` is a 0.1 s blackout, then the tubes restrike over 0.1 s. */
export function flicker(t, at = []) {
  let g = 1;
  at.forEach((f, i) => {
    if (t > f - .03 && t < f + .1 + i * .02) g = .025;
    else if (t >= f + .1 + i * .02 && t < f + .2) g = Math.min(g, .55 + .45 * seg(t, f + .1, f + .2));
  });
  return g;
}
/** Auto-exposure memory: how dark the last ~1 s was (0.45 s lag), for o.dark. light(t) is the global light curve. */
export function darkMem(t, light) { let s = 0, w = 0; for (let k = 0; k < 40; k++) { const d = k * .03, e = Math.exp(-d / .45); s += (1 - light(t - d)) * e; w += e; } return s / w; }

/** Autofocus hunt: focus distance from `from` to `to` over [a, b]: pulls near, overshoots, slips, locks. Blur comes from pulling near. */
export function hunt(t, a, b, from, to) {
  const u = seg(t, a, b);
  if (u <= 0) return from;
  if (u >= 1) return to;
  const k = [[0, from], [.3, to * .45], [.55, to * 1.6], [.75, to * .8], [1, to]];
  let i = 1; while (i < k.length - 1 && k[i][0] < u) i++;
  const v = (u - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = v * v * (3 - 2 * v);
  return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * e;
}

/** Tape events for the VHS pass: black until rollIn, then the picture rolls in over 0.5 s (a negative rollIn starts mid-roll), a tracking tear over tear = [a, b], REC off at recOff. */
export function tape(t, { rollIn = null, tear = null, recOff = Infinity } = {}) {
  let track = 0, roll = 0;
  if (rollIn !== null && t < rollIn + .5) { const k = 1 - seg(t, rollIn, rollIn + .5); track = k; roll = k * k * .4; }
  if (tear) {
    track = Math.max(track, env(t, tear[0], tear[1], .08, .25));
    if (t > tear[0] && t < tear[1]) roll = (hash(Math.floor(t * 30) * .7) - .5) * .12 * (1 - seg(t, tear[1] - .2, tear[1]));
  }
  if (t > recOff) track = Math.max(track, seg(t, recOff, recOff + .15));
  return { track, roll, off: rollIn !== null && t < rollIn ? 1 : t > recOff + .22 ? 1 : 0 };
}

export const CAPTION = '"Noto Sans Mono CJK KR"';
/**
 * A CEA-608 style caption: white monospace on one solid black box per row, centred in the 4:3 picture above the OSD clock.
 * The TV decodes it, so tape noise never touches it. rows: strings (≤ 32 columns each); row `it` slants the operator's words.
 * Registers each row with read() under id, id.1, ...
 */
export function caption(g, read, id, rows, box, { it = false, size = 42, bottom = 222 } = {}) {
  g.save();
  g.font = `700 ${size}px ${CAPTION}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const rh = Math.round(size * 1.3), pad = size * .6, cx = box.x + box.w / 2, yb = box.y + box.h - bottom;
  rows.forEach((r, i) => {
    const y = yb - (rows.length - 1 - i) * rh, tw = g.measureText(r).width, w = tw + 2 * pad, x0 = Math.round(cx - w / 2);
    g.fillStyle = '#000'; g.fillRect(x0, y - rh / 2, w, rh);
    g.fillStyle = '#f2f2f2';
    if (it && !r.startsWith('[')) { g.save(); g.translate(x0 + pad, y); g.transform(1, 0, -.2, 1, 0, 0); g.fillText(r, 0, 2); g.restore(); }
    else g.fillText(r, x0 + pad, y + 2);
    if (read) read(i ? `${id}.${i}` : id, r, x0 + pad, y - size / 2, tw, size);
  });
  g.restore();
}
