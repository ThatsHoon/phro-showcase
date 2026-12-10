// Adapted from Lemo-Opuscar styles/teardown/demo (MIT).
// Cut out of the film's main.js (renderer and studio: graphite seamless, warm key with shadow, cool rim that follows the
// camera, top light, soft floor shadow; the layer lift with its top-first stagger, wave and float; the eye/target and
// orbit camera keys on a monotone track) and overlay.js (the anchored label with its leader and the perspective
// dimension line). The film's keyboard, its KiCad data, case mesh, HDRI, timeline, voice, subtitles and end card are not
// here: a flow builds its own product from its own files (parts.js, pcbtex.js, comps.js) and keys its own times.
// The film's studio HDRI is not in the library clone; RoomEnvironment stands in for the reflections.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { clamp, seg, ss, eo, eio, track } from '/core/lib.js';
import { makePost } from './post.js';

export const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', ACC = '#ff6b3d', LINE = 'rgba(241,239,233,.75)';
// Noto Sans SC, JetBrains Mono and Inter are not installed: Noto Sans KR names the parts, DejaVu Sans Mono carries the numbers.
export const SANS = '"Noto Sans KR"', MONO = '"DejaVu Sans Mono"';

/**
 * makeStudio(w, h, { frame: [W, H], post, shadow, ssaa, ao }) — units are millimetres, y up.
 * → { renderer, scene, camera, root, key, rim, top, M (materials), look(cam), proj(v), render(), canvas }
 * post false draws straight to the canvas (no MSAA, AO, depth of field or bloom) for software rendering.
 */
export function makeStudio(w, h, o = {}) {
  const [FW, FH] = o.frame ?? [w, h];
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(o.ssaa ?? 1); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, w / h, 2.5, 3000);
  const post = o.post === false ? null : makePost(renderer, scene, camera, w, h, { ssaa: o.ssaa ?? 1, ao: o.ao ?? false, aoRadius: 4, aoThickness: 4, aoScale: 1.6, aoAmt: .7 });
  if (post) { post.bloom.strength = .3; post.bloom.radius = .5; post.bloom.threshold = 1.6; post.vig.uniforms.amt.value = .32; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .12; }
  { // the graphite seamless: a screen-space radial gradient
    const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d');
    const gr = g.createRadialGradient(430, 235, 30, 470, 260, 625); gr.addColorStop(0, '#34363a'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0d0e10');
    g.fillStyle = gr; g.fillRect(0, 0, 960, 540);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .38;
  RectAreaLightUniformsLib.init();
  const key = new THREE.DirectionalLight('#fff1e2', 1.55);
  key.castShadow = true; key.shadow.mapSize.set(o.shadow ?? 2048, o.shadow ?? 2048);
  Object.assign(key.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 40, far: 1000 });
  key.shadow.bias = -.0003; key.shadow.normalBias = .12; key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.RectAreaLight('#dfe9ff', 4.5, 260, 70); scene.add(rim);
  const top = new THREE.RectAreaLight('#ffffff', .45, 300, 300); top.position.set(0, 320, 0); top.lookAt(0, 0, 0); scene.add(top);
  scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .15));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#000000', opacity: .38 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const root = new THREE.Group(); scene.add(root);
  // the film's materials that are not tied to its product (plastics, board edge, metals, rubber, an emitter)
  const M = {
    plastic: new THREE.MeshPhysicalMaterial({ color: '#2b2d31', roughness: .6, sheen: .2, sheenRoughness: .8 }),
    plasticLight: new THREE.MeshPhysicalMaterial({ color: '#d9d4c9', roughness: .66, sheen: .25, sheenRoughness: .8, sheenColor: '#ffffff' }),
    accent: new THREE.MeshPhysicalMaterial({ color: '#e0582c', roughness: .58, sheen: .2, sheenRoughness: .8 }),
    caseMat: new THREE.MeshPhysicalMaterial({ color: '#4a4e55', roughness: .5, metalness: .8 }),
    fr4Edge: new THREE.MeshStandardMaterial({ color: '#8a7e57', roughness: .8 }),
    mask: new THREE.MeshPhysicalMaterial({ color: '#0f3a29', roughness: .45, clearcoat: .12, clearcoatRoughness: .5 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d9b46a', roughness: .28, metalness: 1 }),
    brass: new THREE.MeshStandardMaterial({ color: '#c39a55', roughness: .4, metalness: 1 }),
    screw: new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: .32, metalness: .9 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: .25, metalness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: .92 }),
    mold: new THREE.MeshPhysicalMaterial({ color: '#1d1e20', roughness: .62, clearcoat: .05 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#a8875e', roughness: .55 }),
    led: new THREE.MeshStandardMaterial({ color: '#efeee9', emissive: '#ffb571', emissiveIntensity: 0, roughness: .3 }),
  };
  let shift = 0;
  /** Camera from a key [ex, ey, ez, tx, ty, tz, fov, shiftX]; the key light and the rim follow its azimuth (shadows stay soft). */
  function look([ex, ey, ez, tx, ty, tz, fov, sx]) {
    camera.position.set(ex, ey, ez); camera.fov = fov; camera.lookAt(tx, ty, tz);
    shift = sx; camera.setViewOffset(w, h, sx * w / FW, 0, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (post) { post.dof.focus = Math.hypot(ex - tx, ey - ty, ez - tz); post.dof.aper = 760 * w / 1920; post.dof.maxCoc = 14 * w / 1920; }
    const A = Math.atan2(ex - tx, ez - tz), la = A - .9;
    key.position.set(-160 * Math.cos(la) + 60, 330, 160 * Math.sin(la) + 160); key.target.position.set(0, 40, 0); key.target.updateMatrixWorld();
    rim.position.set(170 * Math.sin(A + 2.6), 120, 170 * Math.cos(A + 2.6)); rim.lookAt(0, 50, 0);
  }
  const v3 = new THREE.Vector3();
  /** A world point (mm) → [x, y, depth] in the flow's frame. */
  const proj = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * FW, (1 - v3.y) / 2 * FH, v3.z]; };
  function render() { if (post) post.composer.render(); else { renderer.setRenderTarget(null); renderer.render(scene, camera); } return renderer.domElement; }
  return { renderer, scene, camera, root, key, rim, top, M, look, proj, render, canvas: renderer.domElement, shadowy };
}
export const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// ———————— motion ————————
const pop = (x) => 1 - Math.pow(1 - ss(x), 3);
/**
 * How far a layer is lifted (0..1): it leaves at up + rank × wave (smooth start, fast middle, long settle over upDur) and
 * comes back at down + rank × waveDown over downDur. rank 0..1 orders repeated parts from a corner (the wave lift).
 */
export function lift(t, { up, upDur = 1.25, wave = .45, down = 1e9, downDur = 1.0, waveDown = .36 }, rank = 0) {
  return pop(seg(t, up + rank * wave, up + rank * wave + upDur)) * (1 - eio(seg(t, down + rank * waveDown, down + rank * waveDown + downDur)));
}
/** Layers held apart float a millimetre or two on offset phases; pass k 0 during macro stops (they must hold still). */
export const float = (t, e, phase, k = 1) => e * e * 1.3 * Math.sin(t * 2.4 + phase) * clamp(k);
/** A landing part (a key, a lid) travels its real stroke once and returns: depth over u 0..1. */
export const stroke = (u, depth) => (u <= 0 || u >= 1 ? 0 : depth * (u < .22 ? ss(u / .22) : u < .45 ? 1 : 1 - ss((u - .45) / .55)));

// ———————— camera keys ————————
/**
 * Camera keys → a function of t giving [ex, ey, ez, tx, ty, tz, fov, shiftX], interpolated per component without overshoot.
 * ['o', t, az°, el°, dist, [tx, ty, tz], fov, shift] orbits a target; ['l', t, [ex, ey, ez], [tx, ty, tz], fov, shift] looks from an eye.
 */
export function camTrack(keys) {
  return track(keys.map((k) => {
    if (k[0] === 'o') {
      const [, t, az, el, dist, tg, fov, s] = k, A = az * Math.PI / 180, E = el * Math.PI / 180;
      return [t, [tg[0] + dist * Math.cos(E) * Math.sin(A), tg[1] + dist * Math.sin(E), tg[2] + dist * Math.cos(E) * Math.cos(A), ...tg, fov, s]];
    }
    const [, t, e, tg, fov, s] = k; return [t, [...e, ...tg, fov, s]];
  }));
}

// ———————— marks on the 2D frame ————————
const fade = (t, a, d = .3) => ss(seg(t, a, a + d));
/**
 * The label: an anchor dot on the part (a = projected [x, y]), a leader (diagonal, then horizontal) to (lx, ly),
 * a two-digit index in the accent, the name in the sans, one spec line in the mono. Draws in from t0, fades out at t1.
 * Registers name + spec as one string once it is fully drawn.
 */
export function label(g, read, t, { id, t0, t1 = 1e9, a, lx, ly, idx, name, spec, align = 'left', size = 34 }) {
  const dl = eo(seg(t, t0, t0 + .38)), tx = fade(t, t0 + .18, .32), out = 1 - fade(t, t1 - .3, .3);
  if (dl <= 0 || out <= 0) return;
  const [ax, ay] = a, dir = align === 'left' ? 1 : -1, ex = lx - dir * 34;
  g.save(); g.globalAlpha = out;
  g.fillStyle = INK; g.beginPath(); g.arc(ax, ay, 3.6, 0, 7); g.fill();
  g.strokeStyle = 'rgba(241,239,233,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 3.6 + 7 * dl, 0, 7); g.stroke();
  const s1 = Math.hypot(ex - ax, ly - ay), s2 = Math.abs(lx - dir * 14 - ex), len = (s1 + s2) * dl;
  g.strokeStyle = LINE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay);
  if (len <= s1) g.lineTo(ax + (ex - ax) * len / s1, ay + (ly - ay) * len / s1); else { g.lineTo(ex, ly); g.lineTo(ex + dir * (len - s1), ly); }
  g.stroke();
  if (tx > 0) {
    g.globalAlpha = out * tx; const dx = (1 - tx) * 10 * dir;
    g.textAlign = align; g.textBaseline = 'alphabetic';
    const nx = align === 'left' ? lx + (idx ? 40 : 0) : lx;
    if (idx) { g.fillStyle = ACC; g.font = `500 18px ${MONO}`; g.fillText(idx, lx + dx, ly - 8); }
    g.fillStyle = INK; g.font = `500 ${size}px ${SANS}`; g.fillText(name, nx + dx, ly + 6);
    let w = g.measureText(name).width;
    if (spec) { g.fillStyle = DIM; g.font = `400 20px ${MONO}`; g.fillText(spec, nx + dx, ly + 36); w = Math.max(w, g.measureText(spec).width); }
    g.textAlign = 'left';
    if (tx > .99 && out > .99 && read) { const x0 = align === 'left' ? lx : lx - w - 4, x1 = align === 'left' ? nx + w + 4 : lx; read(id, name + (spec ? ' ' + spec : ''), x0, ly - size, x1 - x0, size + (spec ? 44 : 12)); }
  }
  g.restore();
}
/** A dimension line between projected points A and B (proj results), extension lines ext [[p, q], …], its text on a dark plate along the line, never upside down. */
export function dimension(g, read, t, { id, t0, t1 = 1e9, A, B, ext = [], text, sub }) {
  const k = eo(seg(t, t0, t0 + .55)), out = 1 - fade(t, t1 - .3, .3);
  if (k <= 0 || out <= 0) return;
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
  g.save(); g.globalAlpha = out; g.strokeStyle = ACC; g.lineWidth = 1.6;
  for (const [p, q] of ext) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); g.stroke(); }
  g.beginPath(); g.moveTo(mx + (A[0] - mx) * k, my + (A[1] - my) * k); g.lineTo(mx + (B[0] - mx) * k, my + (B[1] - my) * k); g.stroke();
  const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
  for (const p of [A, B]) { g.save(); g.translate(p[0], p[1]); g.rotate(ang - Math.PI / 4); g.beginPath(); g.moveTo(-6 * k, 0); g.lineTo(6 * k, 0); g.stroke(); g.restore(); }
  const tA = fade(t, t0 + .35, .3);
  if (tA > 0) {
    let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI;
    g.translate(mx, my); g.rotate(ra); g.globalAlpha = out * tA; g.textAlign = 'center';
    g.font = `500 28px ${MONO}`; const w = g.measureText(text).width;
    g.fillStyle = 'rgba(14,15,17,.72)'; g.fillRect(-w / 2 - 8, -42, w + 16, 36); g.fillStyle = INK; g.fillText(text, 0, -14);
    if (sub) { g.font = `500 28px ${SANS}`; g.fillStyle = DIM; g.fillText(sub, 0, -52); }
    if (tA > .99 && out > .99 && read) read(id, (sub ? sub + ' ' : '') + text, mx - w / 2 - 30, my - 84, w + 60, 114);
  }
  g.restore();
}
/** The film's grade vignette, for a studio drawn without post. */
export function vignette(g, W, H, amt = .32) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${amt})`);
  g.save(); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
/** A soft glow on the 2D frame where an emitter is (stands in for bloom when there is no post). */
export function glow(g, [x, y], r, col = '255,181,113', a = 1) {
  if (a <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${.85 * a})`); gr.addColorStop(.3, `rgba(${col},${.3 * a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
