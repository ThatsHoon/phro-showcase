// Adapted from Lemo-Opuscar styles/white-model/demo (MIT).
// Cut out of the film's main.js (the orbit camera, world → screen, the room and projector states, the layer gestures)
// and overlay.js (readout, pin, measured line, scrims). The film's Rotterdam model, its numbers, timeline, sun table,
// voice, subtitles and end card are not here. The model is a parameter: a flow passes its own, in the film's format.
// Model: { size: [w, d], b: [[year | 0, height_m], …], p: [[building index, height in model units, [[[x, z], …] ring, …holes]], …], decks: [] }
// with x east, z south, the plate centred on 0, 0. The film's scale is 1:1000 (a 100 m tower is 0.1 high).
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eo } from '/core/lib.js';
import { makeStudio, PAL } from '/themes/white-model/studio.js';

export { PAL };

/**
 * A model from plain boxes, for a subject that is not a city: each row is { x, z, w, d, h, band, value }.
 * x, z is the box's centre on the plate, h its height in model units; band 0..4 picks which of the five layer colours
 * lights it (the film's bands are construction periods); value is what the height ramp colours (defaults to h × 1000).
 */
export function modelFromBoxes(size, boxes) {
  const YEAR = [1900, 1950, 1975, 2000, 2020];
  return {
    size, decks: [],
    b: boxes.map((q) => [YEAR[q.band ?? 0], q.value ?? q.h * 1000]),
    p: boxes.map((q, i) => [i, q.h, [[[q.x - q.w / 2, q.z - q.d / 2], [q.x + q.w / 2, q.z - q.d / 2], [q.x + q.w / 2, q.z + q.d / 2], [q.x - q.w / 2, q.z + q.d / 2]]]]),
  };
}

/**
 * makeRoom(w, h, model, { frame: [W, H], pick: Map(building index → order), water, shadowImage, ssaa, ao, shadow })
 * → { canvas, U, camera, post, orbit, proj, room, projector, wash, grow, level, pick, sun, render }.
 * w, h is the size WebGL draws at; frame is the flow's canvas size, which proj() answers in.
 * `pick` names the buildings that the pick-out can light one by one.
 */
export function makeRoom(w, h, model, o = {}) {
  const [FW, FH] = o.frame ?? [w, h];
  const S = makeStudio(w, h, model, o);
  const { U, camera, post, renderer, house, sun, hemi, scene } = S;
  S.build(o.pick ?? new Map(), o.water, o.shadowImage);
  house.target.position.set(0, 0, 0); house.target.updateMatrixWorld();
  const tgt = new THREE.Vector3();

  /** Camera on an orbit: target, azimuth° (0 = south of the target looking north, 90 = east looking west), elevation°, distance. */
  function orbit(tx, ty, tz, az, el, d) {
    tgt.set(tx, ty, tz);
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    camera.position.set(tx + d * Math.sin(a) * Math.cos(e), ty + d * Math.sin(e), tz + d * Math.cos(a) * Math.cos(e));
    camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(tgt); camera.updateMatrixWorld();
    post.dof.focus = d; post.dof.aper = lerp(5.5, 2.0, seg(d, .5, 2.2)) * w / 1920; post.dof.maxCoc = o.dof === false ? 0 : 14 * w / 1920;
  }
  /** A point on the model (x east, y up, z south) → [x, y] in the flow's frame, or null behind the camera. */
  const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return v.z < 1 ? [(v.x * .5 + .5) * FW, (-v.y * .5 + .5) * FH] : null; };

  /** House lights: k 1 = on, 0 = out. They cut fast (0.25 s) and come back slowly (1 s); the caller eases k. */
  function room(k, sunIn = 0) {
    const houseK = lerp(.06, 1, k);
    house.intensity = 1.7 * houseK * (1 - sunIn); hemi.intensity = .25 * houseK + .02;
    scene.environmentIntensity = lerp(.06, .75, houseK); scene.backgroundIntensity = lerp(.5, 1, houseK);
    post.bloom.threshold = lerp(.85, 1.6, k);   // bloom only above the projection's highlights; in house light the white model must not bloom
  }
  /** The projector's lamp, 0..1, and the clock the per-building flashes run on. strike(t, at) gives the lamp's flicker as it comes on. */
  function projector(on, now = 0) { U.uProj.value = on; U.uNow.value = now; }
  const strike = (t, at) => seg(t, at, at + .12) * (t > at && t < at + .25 ? .75 + .25 * Math.sin((t - at) * 90) : 1);
  /** Layer: a soft wash spreading from a point; it lights band 0 in its colour and leaves the rest dark (the hole). r < 0 is off. */
  function wash(r, rim = 0, cx = 0, cz = -.4, dim = 1) { U.uPreR.value = r; U.uPreRim.value = rim; U.uPreC.value.set(cx, cz); U.uPreDim.value = dim; }
  /** Layer: bands 1..4 switch on building by building. layers: [{ band, t, spread }], each building flashing at t + its rank × spread. */
  function grow(layers) { U.uGrowOn.value = layers.length ? 1 : 0; for (const L of layers) { U.uGT.value[L.band] = L.t; U.uGS.value[L.band] = L.spread; } }
  /** Layer: a level of light at height y climbs every facade; behind it a building takes its ramp colour. on 0 turns it off; band is the bright line at the level. */
  function level(y, on = 1, band = 1) { U.uHgtOn.value = on; U.uHgtF.value = y; U.uHgtBand.value = band; }
  /** Layer: the picked buildings light one by one from t0, dt apart. on 0..1. */
  function pick(on, t0 = 0, dt = .1) { U.uRoofOn.value = on; U.uRoofT0.value = t0; U.uRoofDT.value = dt; }
  /** A real directional sun: altitude° and azimuth° (from north, clockwise), strength 0..1. Data colours go to shade blue while it is on. */
  function sunAt(alt, az, k) {
    const a = THREE.MathUtils.degToRad(alt), z = THREE.MathUtils.degToRad(az);
    sun.position.set(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)).multiplyScalar(5.5); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
    sun.intensity = 3.2 * k; U.uSunMask.value = 1; U.uSunOn.value = k > 0 ? 1 : 0;
  }
  function render() { renderer.shadowMap.needsUpdate = true; post.composer.render(); return renderer.domElement; }
  return { canvas: renderer.domElement, U, camera, post, scene, orbit, proj, room, projector, strike, wash, grow, level, pick, sun: sunAt, render };
}

// —— The 2D layer: readouts in the left third, pins anchored on the model, a measured line ——
const SANS = '"Noto Sans KR"', MONO = '"Noto Sans Mono CJK KR", "Noto Sans Mono", monospace';
export const font = (weight, px, mono = false) => `${weight} ${px}px ${mono ? MONO : SANS}`;
/** Draw text; it is registered through `read` once it is solid. o: { ls, shadow, right, center, as }. Returns its width. */
export function txt(g, read, id, s, x, y, f, col, a = 1, o = {}) {
  if (a <= .001) return 0;
  g.save(); g.globalAlpha = a; g.font = f; g.fillStyle = col; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if (o.ls) g.letterSpacing = o.ls + 'px';
  if (o.shadow) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = o.shadow; }
  const px = parseFloat(f.split(' ')[1]), w = g.measureText(s).width - (o.ls ?? 0), xx = o.right ? x - w : o.center ? x - w / 2 : x;
  g.fillText(s, xx, y); g.restore();
  if (read && id && a > .9) read(id, o.as ?? s, xx, y - px * .9, w, px * 1.15);
  return w;
}
const width = (g, s, f, ls = 0) => { g.save(); g.font = f; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w; };
export const env = (t, t0, t1, fin = .35, fout = .3) => Math.min(eo(seg(t, t0, t0 + fin)), 1 - ss(seg(t, t1 - fout, t1)));

/** A soft dark field behind the left-third readout. */
export function scrim(g, a) {
  if (a <= 0) return;
  const gr = g.createRadialGradient(300, 600, 40, 300, 600, 640);
  gr.addColorStop(0, `rgba(4,5,8,${.6 * a})`); gr.addColorStop(.55, `rgba(4,5,8,${.36 * a})`); gr.addColorStop(1, 'rgba(4,5,8,0)');
  g.fillStyle = gr; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}
/**
 * One readout per layer, in the left third: index + layer name, one figure (+ unit), one label, one source line, a legend.
 * o: { id, idx, name, big, as (the figure registered: a counter gives its landing value, null registers nothing), unit, label, note, col, legend(X, Y, a), y }.
 * The name is larger than the film's (34 px for 24) so that it reads at column width.
 */
export function readout(g, read, t, t0, t1, o) {
  const a = env(t, t0, t1); if (a <= 0) return;
  const k = eo(seg(t, t0, t0 + .5)), dy = (1 - k) * 22, X = 96, Y = (o.y ?? 560) + dy, ink = o.ink ?? '#ffffff';
  g.save(); g.globalAlpha = a; g.fillStyle = o.col; g.fillRect(X, Y - 122, 46 * k + 2, 2); g.restore();
  const wi = txt(g, null, null, o.idx, X, Y - 140, font(400, 22, true), o.dim ?? 'rgba(235,238,242,.72)', a, { ls: 2 });
  txt(g, read, o.id + 'n', o.name, X + wi + 22, Y - 136, font(500, 34), ink, a, { ls: 3 });
  if (o.big != null) {
    const w = txt(g, o.as === null ? null : read, o.id + 'b', o.big, X - 6, Y + 4, font(300, 128), ink, a, { shadow: o.shadow ?? 18, as: o.as });
    if (o.unit) txt(g, null, null, o.unit, X + w + 6, Y + 4, font(300, 60), ink, a, { shadow: 12 });
  }
  if (o.label) txt(g, null, null, o.label, X, Y + (o.big != null ? 54 : -82), font(500, 26), ink, a * .92, { shadow: 10 });
  if (o.note) txt(g, null, null, o.note, X, Y + (o.big != null ? 92 : -46), font(300, 21), o.dim ?? 'rgba(225,230,236,.78)', a, { ls: 1 });
  if (o.legend) o.legend(X, Y + 122, a);
}
/** A pin: a hairline from a point on the model (p, from proj) up to a tag on a dark plate. o: { id, text, sub, len, dx, left, col }. */
export function pin(g, read, t, t0, t1, p, o) {
  const a = env(t, t0, t1, .3, .3); if (a <= 0 || !p) return;
  const [x, y] = p, L = (o.len || 110) * eo(seg(t, t0, t0 + .45)), x2 = x + (o.dx || 0), y2 = y - L;
  g.save(); g.globalAlpha = a;
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
  g.strokeStyle = o.col || '#ffffff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
  g.fillStyle = o.col || '#ffffff'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  g.restore();
  const ta = a * seg(t, t0 + .15, t0 + .4), left = !!o.left, lx = left ? x2 - 14 : x2 + 14, f = font(500, o.px ?? 40), fs = font(500, 22), px = o.px ?? 40;
  let w = width(g, o.text, f); if (o.sub) w = Math.max(w, width(g, o.sub, fs));
  g.save(); g.globalAlpha = ta * .62; g.fillStyle = '#05060a'; g.fillRect(left ? lx - w - 12 : lx - 12, y2 - px * .75, w + 24, (o.sub ? px + 44 : px + 16)); g.restore();
  txt(g, read, o.id, o.text, lx, y2 + px * .3, f, '#ffffff', ta, { shadow: 10, right: left });
  if (o.sub) txt(g, null, null, o.sub, lx, y2 + px * .3 + 32, fs, 'rgba(240,242,245,.9)', ta, { shadow: 8, right: left });
}
/** A measured line on the model: grows from the first point to the last (screen points from proj), with ticks; returns its tip. */
export function rangeLine(g, t, t0, t1, tOut, pts, o) {
  const a = 1 - ss(seg(t, tOut - .3, tOut)); if (t < t0 || a <= 0) return null;
  const k = eo(seg(t, t0, t1)), n = pts.length - 1, m = Math.max(1, Math.round(n * k));
  g.save(); g.globalAlpha = a; g.lineCap = 'round';
  for (const [col, lw] of [['rgba(0,0,0,.45)', 6], [o.col, 2.4]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.slice(0, m + 1).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  for (const i of o.ticks ?? []) if (i <= m) { const [x, y] = pts[i]; g.fillStyle = o.col; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  const [tx, ty] = pts[m]; g.fillStyle = '#fff'; g.beginPath(); g.arc(tx, ty, 5, 0, 7); g.fill();
  g.restore();
  return pts[m];
}
export { clamp };
