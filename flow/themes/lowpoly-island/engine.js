// Adapted from Lemo-Opuscar styles/lowpoly-island/demo (MIT).
// The demo keeps its pieces inside the film: world.js mixes the hex layout, the props and the arrival curves with the island's
// growth schedule and its notes; main.js holds the camera; post.js and sea.js are a float composer (GTAO, depth haze, tilt-shift,
// bloom) and a shader sea. This file is the reusable part cut out and made light enough for software WebGL:
// hex tiles, houses, trees, lamps, the three arrival curves (rise, drop, pop), the orthographic camera, a faceted sea
// displaced on the CPU, the time of day as keyframed colours, and the sky drawn on the 2D canvas over the far part of the frame
// (with an orthographic camera at a fixed elevation, distance on the sea is height on the screen, so a screen gradient is the haze).
// Left out: GTAO, tilt-shift, the shallow-water map, the lighthouse beam, the boat, the mill, the growth schedule and its notes.
// Materials are Lambert, not Standard: flat-shaded all the same, and they compile in a second instead of half a minute.
import * as THREE from 'three';
import { clamp, lerp, hash, TAU } from '/core/lib.js';

const SQ3 = Math.sqrt(3);
/** Axial hex (q, r) → world [x, z]. One unit is a tile's circumradius; tiles are pointy-top. */
export const hex2w = (q, r) => [SQ3 * (q + r / 2), 1.5 * r];
export const hdist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

export const PAL = {
  sandTop: '#f3dfab', sandSide: '#e2c68e', grassTop: '#93c96c', grassTop2: '#7fbd62', earth: '#c99c6e', earth2: '#b88a5e',
  rockTop: '#b4b8bd', rockSide: '#8f949c', stone: '#d9d5cc',
  walls: ['#fbf3e6', '#f5c2b0', '#b5dccb', '#a9cbe8', '#f7df8f', '#fbf3e6', '#e9c9e6', '#f5c2b0'],
  roofs: ['#d9644a', '#4f7fb8', '#e0874f', '#6a5a8e', '#c9504a', '#3f8f86', '#d9644a', '#4f7fb8'],
  pine: ['#3f8a5a', '#4f9c63'], leaf: ['#7fc36a', '#9ad06f', '#6fb35e'], trunk: '#8a5a3c',
  win: '#4d5c74', warm: '#ffc676', wood: '#a8764e', woodDark: '#7d5436',
};

// —— materials: flat-shaded, no textures. Shared by colour; pass { own: true } for one that will be lit on its own ——
const MC = new Map();
export function mat(hex, o = {}) {
  const { own, ...rest } = o, k = hex + JSON.stringify(rest), make = () => new THREE.MeshLambertMaterial({ color: hex, flatShading: true, ...rest });
  if (own) return make();
  if (!MC.has(k)) MC.set(k, make());
  return MC.get(k);
}
/** A few percent lighter or darker, so a field of tiles is not a spreadsheet. a is ±0.04 or so. */
export const jit = (hex, a) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l * (1 + a))); return '#' + c.getHexString(); };
const M = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };

// —— pieces ——
const KIND = { sand: ['sandTop', 'sandSide'], grass: ['grassTop', 'earth'], grass2: ['grassTop2', 'earth2'], rock: ['rockTop', 'rockSide'] };
/**
 * A hex tile whose top is at height h above the water (sand about 0.4, grass 0.8, hills 1.2, rock 1.9).
 * Returns { g, h, foam }: move g.position.y to raise it; foam is the surf ring at its water line (a child of nothing: add it yourself or use place()).
 */
export function tile(kind = 'grass', h = .8, seed = 0) {
  const [top, side] = KIND[kind], g = new THREE.Group(), r = .985, y0 = -2.4, bt = h - .1;   // the column stops under the cap: no z-fight
  const body = M(new THREE.CylinderGeometry(r * .985, r * .985, bt - y0, 6, 1), mat(jit(PAL[side], (hash(seed + 3) - .5) * .06)));
  body.position.y = (bt + y0) / 2; g.add(body);
  const cap = M(new THREE.CylinderGeometry(r, r, .16, 6, 1), mat(jit(PAL[top], (hash(seed) - .5) * .08))); cap.position.y = h - .08; g.add(cap);
  const foam = new THREE.Mesh(new THREE.RingGeometry(.99, 1.12, 6, 1, Math.PI / 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.y = .1;
  return { g, h, foam };
}
function gable(w, d, h, over = .08) {   // the two slopes and the underside, wound to face out
  const W = w / 2 + over, D = d / 2 + over, g = new THREE.BufferGeometry();
  const v = [-W, 0, -D, W, h, 0, W, 0, -D, -W, 0, -D, -W, h, 0, W, h, 0, -W, 0, D, W, h, 0, -W, h, 0, -W, 0, D, W, 0, D, W, h, 0,
    -W, 0, -D, W, 0, D, -W, 0, D, -W, 0, -D, W, 0, -D, W, 0, D];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
function gableEnds(w, d, h) {
  const W = w / 2, D = d / 2, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([W, 0, -D, W, h, 0, W, 0, D, -W, 0, D, -W, h, 0, -W, 0, -D], 3)); g.computeVertexNormals(); return g;
}
/**
 * A box house: `floors` storeys and a gable roof, colours i of the palette.
 * Returns { root, parts: [{ obj, y, kind: 'floor' | 'roof' }], win, top }. Each part drops on its own (see drop());
 * win is this house's own window material: light it with lit(win, 0..1).
 */
export function house(i = 0, floors = 2) {
  const root = new THREE.Group(), parts = [], wall = mat(PAL.walls[i % 8]), W = .92, FH = .62;
  const win = new THREE.MeshLambertMaterial({ color: PAL.win, emissive: PAL.warm, emissiveIntensity: 0 });
  for (let f = 0; f < floors; f++) {
    const fl = new THREE.Group(), body = M(new THREE.BoxGeometry(W, FH, W), wall); body.position.y = FH / 2; fl.add(body);
    const wg = new THREE.PlaneGeometry(.17, .23);
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI / 2, n = s === 0 && f === 0 ? 1 : 2, out = W / 2 + .004;
      for (let j = 0; j < n; j++) {
        const wm = new THREE.Mesh(wg, win), off = n === 1 ? .2 : (j - .5) * .42;
        wm.position.set(Math.sin(a) * out + Math.cos(a) * off, FH * .55, Math.cos(a) * out - Math.sin(a) * off); wm.rotation.y = a; fl.add(wm);
      }
      if (s === 0 && f === 0) { const door = new THREE.Mesh(new THREE.PlaneGeometry(.2, .36), mat(PAL.woodDark)); door.position.set(Math.sin(a) * out - .18 * Math.cos(a), .18, Math.cos(a) * out + .18 * Math.sin(a)); door.rotation.y = a; fl.add(door); }
    }
    fl.position.y = f * FH; root.add(fl); parts.push({ obj: fl, y: f * FH, kind: 'floor' });
  }
  const roof = new THREE.Group();
  roof.add(M(gable(W, W, .5), mat(PAL.roofs[i % 8])), M(gableEnds(W - .01, W - .01, .5), wall));
  roof.position.y = floors * FH; root.add(roof); parts.push({ obj: roof, y: floors * FH, kind: 'roof' });
  return { root, parts, win, top: floors * FH + .5 };
}
/** kind 'pine' | 'palm' | 'leaf'; s in 0..1 varies it. */
export function tree(kind = 'pine', s = 0) {
  const g = new THREE.Group();
  if (kind === 'pine') {
    const tr = M(new THREE.CylinderGeometry(.06, .08, .3, 5), mat(PAL.trunk)); tr.position.y = .15;
    const c1 = M(new THREE.ConeGeometry(.36, .62, 6), mat(PAL.pine[0])); c1.position.y = .55;
    const c2 = M(new THREE.ConeGeometry(.26, .5, 6), mat(PAL.pine[1])); c2.position.y = .92; c2.rotation.y = .5; g.add(tr, c1, c2);
  } else if (kind === 'palm') {
    const tr = M(new THREE.CylinderGeometry(.045, .07, .9, 5), mat('#b98b5e')); tr.position.set(.08, .45, 0); tr.rotation.z = -.18; g.add(tr);
    for (let k = 0; k < 5; k++) {
      const lf = M(new THREE.ConeGeometry(.09, .6, 3), mat(PAL.leaf[k % 3])), a = k / 5 * TAU;
      lf.position.set(.16 + Math.cos(a) * .22, .92, Math.sin(a) * .22); lf.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(lf);
    }
  } else {
    const tr = M(new THREE.CylinderGeometry(.06, .08, .34, 5), mat(PAL.trunk)); tr.position.y = .17;
    const c = M(new THREE.IcosahedronGeometry(.36, 0), mat(PAL.leaf[Math.floor(s * 3) % 3])); c.position.y = .6; c.rotation.set(s * 3, s * 5, 0); g.add(tr, c);
  }
  return g;
}
/** A lamp post. Returns { g, bulb }: light it with lit(bulb, 0..1). */
export function lamp() {
  const g = new THREE.Group(), bulb = new THREE.MeshLambertMaterial({ color: '#d8d2c4', emissive: PAL.warm, emissiveIntensity: 0 });
  const post = M(new THREE.CylinderGeometry(.025, .03, .5, 5), mat('#5d6470')); post.position.y = .25;
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(.075, 0), bulb); head.position.y = .55; g.add(post, head);
  return { g, bulb };
}
export const lit = (m, a) => { m.emissiveIntensity = 1.6 * a; };

// —— arrival curves. s is seconds since the piece settled (negative while it is still on its way) ——
/** Rise from below the water: y offset. A 0.5 s cubic ease up, then a damped overshoot. Hide the piece while s < -0.5. */
export const rise = (s, depth = 2.2, k = 1) => s < -.5 ? -depth : s < 0 ? -depth * (1 - (1 + s / .5) ** 3) : Math.sin(s * 13) * Math.exp(-s * 7) * .18 * k;
/** Drop and stack: { y, sy, sxz }. Falls 2.4 units in 0.22 s, bounces, squashes on landing with its volume kept. Hide while s < -0.22. */
export function drop(s) {
  if (s < 0) { const u = clamp(1 + s / .22); return { y: 2.4 * (1 - u * u), sy: 1, sxz: 1 }; }
  const sy = 1 - .16 * Math.exp(-s * 12) * Math.cos(s * 26);
  return { y: Math.abs(Math.sin(s * 15)) * Math.exp(-s * 9) * .22, sy, sxz: 1 / Math.sqrt(sy) };
}
/** Pop: a scale from 0 to 1 with about a quarter of overshoot. */
export const pop = (s) => s < 0 ? 0 : s > 1.2 ? 1 : 1 - Math.exp(-s * 9) * Math.cos(s * 17);
/** Apply drop() to one part of a house (or any object resting at height y). */
export function dropPart(p, s) {
  p.obj.visible = s > -.22; if (!p.obj.visible) return;
  const d = drop(s); p.obj.position.y = p.y + d.y; p.obj.scale.set(d.sxz, d.sy, d.sxz);
}
/** Apply rise() to a tile from tile(): g follows the curve, the surf ring shows once it is through the surface. */
export function riseTile(tl, s) {
  tl.g.visible = s > -.5; tl.foam.visible = s > -.12; if (!tl.g.visible) return;
  tl.g.position.y = rise(s, tl.h + .3); tl.foam.material.opacity = .3 + .5 * Math.exp(-Math.max(0, s + .12) * 5);
  const k = 1 + .25 * Math.exp(-Math.max(0, s + .12) * 4); tl.foam.scale.set(k, k, 1);
}

// —— time of day: k = 0 day, 0.5 dusk, 1 night ——
const TOD = [
  { zen: '#88c8e8', hor: '#eaf5f2', sea: '#38a5bc', sun: '#fff6e6', I: 2.7, amb: 1.25, el: 52, az: 0 },
  { zen: '#6f6fa8', hor: '#ffa888', sea: '#5a6a9e', sun: '#ff9a68', I: 1.9, amb: .8, el: 12, az: 60 },
  { zen: '#12163a', hor: '#4a4478', sea: '#23264a', sun: '#a9b0e8', I: .9, amb: 1.1, el: 38, az: 110 },
];
const _a = new THREE.Color(), _b = new THREE.Color();
function tod(k) {
  const x = clamp(k) * 2, i = Math.min(1, Math.floor(x)), u = x - i, A = TOD[i], B = TOD[i + 1], o = {};
  for (const key of ['zen', 'hor', 'sea', 'sun']) o[key] = '#' + _a.set(A[key]).lerp(_b.set(B[key]), u).getHexString();
  for (const key of ['I', 'amb', 'el', 'az']) o[key] = lerp(A[key], B[key], u);
  return o;
}

const waveH = (x, z, t) => .08 * Math.sin(x * 1.1 + t * 1.3) + .06 * Math.sin(z * 1.4 - t * 1.1) + .05 * Math.sin((x + z) * .8 + t * .9) + .03 * Math.sin((x - z) * 2.1 + t * 1.7);

/**
 * makeIsland({ w, h, scale }) → { scene, camera, sun, shoot(g, { t, target, az, el, fh, day }), toScreen(v), glow(g, v, r, alpha) }.
 * shoot poses the sea for time t, sets the light for `day` (0 day, 0.5 dusk, 1 night), aims the orthographic camera
 * (target [x, y, z], azimuth and elevation in degrees, fh = frustum height in world units = the zoom),
 * prints the picture into g and lays the sky over the far part of the frame. Draw glows and words after it.
 */
export function makeIsland({ w, h, scale = 2 / 3 } = {}) {
  const rw = Math.round(w * scale), rh = Math.round(h * scale);
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(rw, rh, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-10, 10, 5, -5, 1, 400);
  const sun = new THREE.DirectionalLight('#fff6e6', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 120 });
  const amb = new THREE.HemisphereLight('#ffffff', '#9fb0c0', 1.2); scene.add(sun, sun.target, amb);
  // the sea: every triangle has its own three corners, so each facet takes the light alone
  const N = 44, SIZE = 70, seaGeo = new THREE.PlaneGeometry(SIZE, SIZE, N, N).toNonIndexed(); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshLambertMaterial({ color: '#38a5bc', emissive: '#38a5bc', emissiveIntensity: .4, flatShading: true }), sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = false; scene.add(sea);
  const pos = seaGeo.attributes.position, base = Float32Array.from(pos.array);
  let cur = TOD[0];

  function shoot(g, { t = 0, target = [0, 0, 0], az = 45, el = 30, fh = 12, day = 0 } = {}) {
    for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = waveH(base[i * 3], base[i * 3 + 2], t);
    pos.needsUpdate = true;
    cur = tod(day);
    seaMat.color.set(cur.sea); seaMat.emissive.set(cur.sea);   // the sea keeps its own colour at any sun; the light only tips the facets
    sun.color.set(cur.sun); sun.intensity = cur.I; amb.intensity = cur.amb; amb.color.set(cur.hor); amb.groundColor.set(cur.sea);
    const sa = (az + 90 + cur.az) * Math.PI / 180, se = cur.el * Math.PI / 180;   // the sun stays sideways to the camera
    sun.position.set(target[0] + Math.cos(sa) * Math.cos(se) * 40, target[1] + Math.sin(se) * 40, target[2] + Math.sin(sa) * Math.cos(se) * 40); sun.target.position.set(...target);
    const a = az * Math.PI / 180, e = el * Math.PI / 180, d = Math.max(60, fh * 4);   // far enough that the frame never looks under the sea
    camera.position.set(target[0] + Math.cos(a) * Math.cos(e) * d, target[1] + Math.sin(e) * d, target[2] + Math.sin(a) * Math.cos(e) * d);
    camera.lookAt(...target);
    Object.assign(camera, { top: fh / 2, bottom: -fh / 2, left: -fh / 2 * w / h, right: fh / 2 * w / h }); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.render(scene, camera);
    g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, w, h);
    // the sky: nothing far away is seen sharp, it dissolves into a vertical gradient; stars where the haze is thick
    const sky = g.createLinearGradient(0, 0, 0, h * .4), rgb = (hex, al) => { _a.set(hex); return `rgba(${_a.r * 255 | 0},${_a.g * 255 | 0},${_a.b * 255 | 0},${al})`; };
    sky.addColorStop(0, rgb(cur.zen, 1)); sky.addColorStop(.42, rgb(cur.hor, .96)); sky.addColorStop(1, rgb(cur.hor, 0));
    g.fillStyle = sky; g.fillRect(0, 0, w, h * .4);
    const night = clamp((day - .7) / .3);
    if (night > 0) for (let i = 0; i < 150; i++) {
      const x = hash(i * 3.1) * w, y = hash(i * 7.7) ** 1.6 * h * .3, tw = .5 + .5 * Math.sin(t * 3 + i);
      g.fillStyle = `rgba(255,255,255,${night * (1 - y / (h * .3)) * (.35 + .5 * tw * hash(i))})`; g.fillRect(x, y, 2.5, 2.5);
    }
  }
  const _v = new THREE.Vector3();
  /** World [x, y, z] → frame pixels [x, y], with the camera of the last shoot(). */
  const toScreen = (p) => { _v.set(...p).project(camera); return [(_v.x + 1) / 2 * w, (1 - _v.y) / 2 * h]; };
  /** A soft warm halo around a light, drawn on the canvas: the bloom of a lit block. r in frame pixels. */
  function glow(g, p, r, alpha = 1, color = '255,198,118') {
    if (alpha <= 0) return; const [x, y] = toScreen(p), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${color},${.55 * alpha})`); gr.addColorStop(1, `rgba(${color},0)`);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  }
  return { renderer, scene, camera, sun, shoot, toScreen, glow, tod: () => cur };
}

/** The small tile drawn beside a subtitle: a hex top and two side faces. `top` is its top colour (follow the time of day). */
export function tileIcon(g, x, y, s, top) {
  const P = (a, r = s) => [x + Math.cos(a) * r, y + Math.sin(a) * r * .58];
  const path = (pts, fill) => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fillStyle = fill; g.fill(); };
  const a = [0, 1, 2, 3, 4, 5].map((i) => P(i * Math.PI / 3 + Math.PI / 6)), d = s * .55, dn = ([px, py]) => [px, py + d];
  path([a[1], a[2], dn(a[2]), dn(a[1])], '#b88a5e'); path([a[0], a[1], dn(a[1]), dn(a[0])], '#c99c6e'); path([a[2], a[3], dn(a[3]), dn(a[2])], '#a87c52');
  path(a, top);
}
