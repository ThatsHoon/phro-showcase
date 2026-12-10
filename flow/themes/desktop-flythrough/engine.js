// Adapted from Lemo-Opuscar styles/desktop-flythrough/demo/src (MIT). Cut out of the film's main.js (the frame loop: rig, sun that
// follows the camera target, focus plane behind the subject, sub-frame accumulation) and captions.js (the subtitle bar, drawn on the
// flow's canvas instead of the DOM). The film itself (film.js, shots.js, vo.js, audio) is not here.
import * as THREE from 'three';
import { eo } from '/core/lib.js';
import { makeWorld } from './world.js';
import { makePost } from './post.js';
import { makeRig } from './camera.js';
import { COL, SANS } from './cards.js';

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

/**
 * The desk and its one camera. o = { mat: [w, h] (multiples of 0.06), haze, size: render size, shadow: map size, n: sub-frames, dof,
 * shutter (fraction of a 1/30 s frame; 0 = no motion blur), taps, samples, lift (px the subject sits above centre) }.
 * Returns { world, ctx, post, keys(KEYS, SHAKES), frame(t) → canvas, project(p) → [x, y] in 1920 × 1080 frame px, box(corners) }.
 * ctx.subj[name] = t => Vector3 are live camera targets; ctx.update = t => {...} poses the film for t,
 * ctx.late = t => {...} turns camera-facing things (pill.face) once the camera is placed.
 */
export function makeStage(o = {}) {
  const size = o.size ?? [896, 504], dof = o.dof ?? false;   // dof: background blur, off by default (cost)
  const world = makeWorld({ mat: o.mat ?? [1.8, 1.2], haze: o.haze ?? '#e6e3e0', size, shadow: o.shadow ?? 1024 });
  const { renderer, scene, camera, sun, SUNDIR } = world;
  const ctx = { world, subj: {}, ev: [], camera, fx: { flash: 0 }, lift: o.lift ?? 60, update: () => {}, late: () => {} };
  const post = makePost(renderer, scene, camera, size[0], size[1], { taps: o.taps ?? 24, samples: o.samples ?? 0 });
  post.grade.uniforms.amt.value = .12; post.grade.uniforms.warm.value = .04; post.grade.uniforms.lift.value.set(0, 0, 0); post.grade.uniforms.contrast.value = .1; post.grade.uniforms.sat.value = 1.1;
  post.bloom.strength = .12; post.bloom.threshold = 1.1;
  post.accum.N = o.n ?? 1;
  let rig = null;
  const keys = (K, S = []) => { rig = makeRig(ctx, camera, K, S); };
  function applyAt(t, jx = 0, jy = 0) {
    ctx.update(t);
    const { tg, d } = rig.apply(t, jx, jy);
    ctx.late(t);   // what faces the camera (pills) turns after the rig has moved it, so it never lags a frame
    sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(SUNDIR, 4);
    const hs = Math.min(4, Math.max(.35, d * 1.1));
    Object.assign(sun.shadow.camera, { left: -hs, right: hs, top: hs, bottom: -hs, near: .1, far: 10 }); sun.shadow.camera.updateProjectionMatrix();
    // the focus plane sits a little behind the subject: subject and midground stay sharp, only the far background softens
    camera.updateMatrixWorld();   // the rig just moved the camera: refresh its inverse before measuring the subject's depth
    const fp = tg.clone().applyMatrix4(camera.matrixWorldInverse); post.dof.focus = Math.max(.05, -fp.z) * 1.25; post.dof.aper = 2.0; post.dof.maxCoc = dof ? 5 * size[1] / 1080 : 0;
    renderer.toneMappingExposure = 1 + 1.6 * ctx.fx.flash;
  }
  const shutter = o.shutter ?? 0;
  function frame(t) {
    post.accum.setSub = (i, n) => applyAt(t + (n > 1 ? ((i + .5) / n - .5) * shutter / 30 : 0), n > 1 ? halton(i + 1, 2) - .5 : 0, n > 1 ? halton(i + 1, 3) - .5 : 0);
    post.composer.render();
    applyAt(t); camera.updateMatrixWorld();   // leave the camera at t itself for project()
    return renderer.domElement;
  }
  const v = new THREE.Vector3();
  const project = (p) => { v.copy(p).project(camera); return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080, v.z < 1]; };
  /** Screen box of world corners, for read(): { x, y, w, h } in frame px, or null when behind the camera. */
  const box = (corners) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of corners) { const [x, y, front] = project(c); if (!front) return null; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  return { world, ctx, post, keys, frame, project, box };
}

/** Corners of a camera-facing pill (from world.pill) for box(). Call after pill.face(camera). */
export function pillCorners(m) {
  m.updateMatrixWorld(); const hw = m.w / 2, hh = m.geometry.parameters.height / 2;
  return [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m.matrixWorld));
}

/**
 * The subtitle bar: a rounded ink box at about 72 % opacity, 64 px above the frame's bottom edge; the spoken line bold on top,
 * an optional translation below. a = 0..1 fades it with a small rise. Registers the first line with read().
 */
export function subtitle(g, read, id, line, sub = '', a = 1, { W = 1920, H = 1080 } = {}) {
  if (a <= 0) return;
  g.save();
  g.font = `700 40px ${SANS}`; const w1 = g.measureText(line).width;
  g.font = `500 26px ${SANS}`; const w2 = sub ? g.measureText(sub).width : 0;
  const bw = Math.max(w1, w2) + 68, bh = sub ? 104 : 72, x = (W - bw) / 2, y = H - 64 - bh + (1 - eo(a)) * 14;
  g.globalAlpha = a; g.fillStyle = COL.ink; g.globalAlpha = a * .72; g.beginPath(); g.roundRect(x, y, bw, bh, 18); g.fill();
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 40px ${SANS}`; g.fillStyle = '#ffffff'; g.fillText(line, W / 2, y + 38);
  if (read && a >= .9) read(id, line, W / 2 - w1 / 2, y + 18, w1, 42);
  if (sub) { g.font = `500 26px ${SANS}`; g.fillStyle = '#d6dcea'; g.fillText(sub, W / 2, y + 78); }
  g.restore();
}
