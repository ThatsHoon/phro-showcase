// Adapted from Lemo-Opuscar styles/glass-product/demo (MIT).
// Cut out of the film's product.js (glass / frosted / metal / light-guide materials, the comet-pulse shader, the
// procedural textures, the lathe helpers, explode) and main.js (renderer and post settings, the per-frame studio,
// camera, floor and render order, the tracked title with its glint, the frosted-glass bar). The film's earbuds, case,
// shots, score cues, voice and subtitles are not here: a flow builds its own fictional object from these.
// Units are millimetres; the floor is at y = -15.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/themes/glass-product/post.js';
import { makeStudio } from '/themes/glass-product/studio.js';

// —— Materials ——
export const ACCENT_A = new THREE.Color('#62dcff');   // light colour when a pulse is young: ice blue
export const ACCENT_B = new THREE.Color('#a98bff');   // and when it is old: pale violet

export function glass(o = {}) {
  return new THREE.MeshPhysicalMaterial(Object.assign({
    color: '#ffffff', metalness: 0, roughness: .015, transmission: 1, thickness: 3, ior: 1.52,
    dispersion: 5, attenuationColor: new THREE.Color('#f3f8fb'), attenuationDistance: 160,
    specularIntensity: 1, envMapIntensity: 1.25,
  }, o));
}
export const frosted = (o = {}) => glass(Object.assign({ color: '#eef2f5', transmission: .82, roughness: .4, thickness: 7, dispersion: 1.5, envMapIntensity: 1.1 }, o));
export const metal = (color, rough, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 1, roughness: rough, envMapIntensity: 1.2 }, o));

// Procedural textures (canvas)
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Brushed metal: fine concentric lines, for a roughnessMap
export const brushed = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const r = R() * w * .7; g.strokeStyle = `rgba(${R() < .5 ? 255 : 0},${R() < .5 ? 255 : 0},${R() < .5 ? 255 : 0},${.05 + R() * .08})`; g.lineWidth = .6 + R(); g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
}, false);
// Board: graphite base + gold traces + pads, for a map
export const boardTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#15181c'; g.fillRect(0, 0, w, h);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = '#c9a25a'; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    let x = w / 2 + (R() - .5) * w * .8, y = h / 2 + (R() - .5) * h * .8; g.lineWidth = 3 + R() * 5; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const d = 40 + R() * 160, a = Math.floor(R() * 8) * Math.PI / 4; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y); }
    g.stroke(); g.fillStyle = '#d8b46a'; g.beginPath(); g.arc(x, y, 7 + R() * 5, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(201,162,90,.8)'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * .46, 0, 7); g.stroke();
});
export const board = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: boardTex, roughness: .45, metalness: .35, clearcoat: .6, clearcoatRoughness: .3 });

// Light guide: dark polished acrylic + light pulses that travel along uv.x (the length of a tube, the ring of a torus).
// wrap = true for a closed ring. a, b: the two neighbouring hues of the one accent.
const WHITE = canvasTex(2, 2, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); });
export function guideMat(wrap, a = ACCENT_A, b = ACCENT_B) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#15181b', roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: '#ffffff', emissiveMap: WHITE, envMapIntensity: 1.4 });
  const U = { uP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, .1, 0, 0)) }, uBase: { value: .02 }, uA: { value: a }, uB: { value: b }, uWrap: { value: wrap ? 1 : 0 } };
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 uP[8]; uniform float uBase, uWrap; uniform vec3 uA, uB;`)
      .replace('#include <emissivemap_fragment>', `{
        float x = vEmissiveMapUv.x; vec3 acc = uA * uBase;
        for (int i = 0; i < 8; i++) { vec4 P = uP[i]; if (P.z <= 0.) continue;
          float d = x - P.x; if (uWrap > .5) d = fract(d + .5) - .5;
          // comet-shaped pulse: sign of P.y = direction of travel; narrow Gaussian head, exponential tail behind (length = 4× width)
          float w = abs(P.y), s = sign(P.y + 1e-6), a = d * s;
          float head = exp(-a * a / (w * w * .25)), tail = a < 0. ? exp(a / (w * 4.)) * .55 : 0.;
          float k = max(head, tail);
          acc += (mix(uA, uB, P.w + (1. - head) * .25) * k + vec3(head * head * head * .35)) * P.z; }
        totalEmissiveRadiance = acc; }`);
  };
  m.customProgramCacheKey = () => 'guide' + (wrap ? 1 : 0);
  return m;
}
/** list: up to 8 of { p: place 0..1, w: width (its sign is the direction), a: strength, h: hue mix 0..1 }; base: idle glow. */
export function setPulses(mat, list, base = .02) {
  const U = mat.userData.U; U.uBase.value = base;
  for (let i = 0; i < 8; i++) { const p = list[i]; U.uP.value[i].set(p ? p.p : 0, p ? p.w : .1, p ? p.a : 0, p ? p.h : 0); }
}

// —— Geometry helpers ——
export const lathe = (pts, seg = 128) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
// Smooth profile: a few control points → Catmull-Rom subdivision (keeps a lathe body free of hard edges)
export const smooth = (pts, n = 96) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n).map(v => [Math.max(0, v.x), v.y]);
export const ell = (rx, ry, a0, a1, n, sgn = 1) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([rx * Math.cos(a), sgn * ry * Math.sin(a)]); } return o; };

/** An object made of parts stacked on its local Y axis. add(obj, y, off, rot): y is its place when closed, off how far it travels when exploded. */
export function assembly() {
  const root = new THREE.Group(), body = new THREE.Group(), parts = []; root.add(body);
  const add = (obj, y, off, rot = [0, 0, 0]) => { const g = new THREE.Group(); g.add(obj); g.position.y = y; body.add(g); parts.push({ g, y, off, rot }); return g; };
  const done = () => { root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return asm; };
  const asm = { root, body, parts, add, done };
  return asm;
}
// Exploded view: e 0..1 (parts spread along the local Y axis, each hovering with its own small tilt), spin = extra self-rotation phase
export function explode(asm, e, spin = 0) {
  asm.parts.forEach((p, i) => {
    p.g.position.y = p.y + p.off * e;
    const tx = Math.sin(i * 1.7 + .4) * .32, tz = Math.cos(i * 2.3 + .9) * .28;
    p.g.rotation.set((p.rot[0] + tx) * e, p.rot[1] * e + spin * p.off * .004 * e, (p.rot[2] + tz) * e);
  });
}
const UP = new THREE.Vector3(0, 1, 0);
/** Put an object at pos with its local Y along dir, rolled about that axis. */
export function pose(root, pos, dir, roll = 0) {
  root.position.copy(pos); root.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); root.rotateY(roll);
}

// —— Stage: renderer, studio, post, and one call that renders a frame ——
/**
 * makeStage(w, h, { accent: [a, b], mirror: [w, h], msaa, top, transmission }) → { canvas, scene, camera, studio, post, shoot }.
 * The film rendered at 2x with depth of field on; a flow renders at 1x in software, so depth of field is off unless
 * shoot is given `aper` (the 96-tap gather is the slowest pass).
 */
export function makeStage(w, h, o = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#000000');
  const camera = new THREE.PerspectiveCamera(28, w / h, 1, 3000);
  const post = makePost(renderer, scene, camera, w, h, { ssaa: 1, ao: false });
  if (o.msaa === false) post.dof.rt.samples = 0;   // post.js asks for 4 samples; in software a small picture printed larger does without
  post.bloom.strength = .2; post.bloom.threshold = 1.1; post.bloom.radius = .4;
  post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .12; post.vig.uniforms.sat.value = 1.0;
  const studio = makeStudio(renderer, scene, { mirror: o.mirror ?? [w >> 1, h >> 1], samples: 0 });
  const [A, B] = o.accent ?? [ACCENT_A, ACCENT_B];
  studio.U.uA.value = A; studio.U.uB.value = B; studio.U.uRes.value.set(w, h);
  // Top softbox (a real area light): key light for metal and boards in an exploded view
  // (o.top: true adds it; it costs every physical material an area-light term, so a flow in software leaves it off)
  let topBox = null;
  if (o.top) { RectAreaLightUniformsLib.init(); topBox = new THREE.RectAreaLight('#ffffff', 0, 90, 40); scene.add(topBox); }
  renderer.transmissionResolutionScale = o.transmission ?? .5;

  /**
   * s: { pos, look, fov, env: { left, right, top, front, back, key } (each a multiple of its base), bg 0..1.1,
   *      sweep: { x: -1..1, I, tilt, y } (the strip is placed behind the camera here), aura: accent card strength,
   *      top: { I, at } the area light, focus (Vector3) and aper for depth of field, bloom, spot, time (caustic drift),
   *      caustics: up to 3 of [x, z, radius, strength], waves: up to 12 of [x, z, radius, strength],
   *      hide: objects the floor mirror leaves out }
   */
  let baked = '';
  function shoot(s) {
    camera.position.copy(s.pos); camera.fov = s.fov ?? 28; camera.updateProjectionMatrix(); camera.lookAt(s.look);
    scene.backgroundIntensity = s.bg ?? 0; studio.U.uBgI.value = s.bg ?? 0;
    if (topBox) topBox.intensity = s.top?.I ?? 0; if (topBox && s.top?.at) { topBox.position.copy(s.top.at).add(new THREE.Vector3(0, 60, 30)); topBox.lookAt(s.top.at); }
    const sweep = s.sweep && s.sweep.I > 0 ? { ...s.sweep, az: Math.atan2(camera.position.x, camera.position.z) + Math.PI } : { I: 0 };
    // the strips are baked again only when they changed: the bake is a fixed cost of every frame otherwise
    const env = Object.assign({ left: 1, right: 1, top: 1, front: 1, back: 1, key: 0 }, s.env, { sweep, aura: { I: s.aura ?? 0, col: A } }), envKey = JSON.stringify(env);
    if (envKey !== baked) { studio.updateEnv(env); baked = envKey; }
    post.dof.focus = s.focus ? camera.position.distanceTo(s.focus) : 100; post.dof.aper = s.aper ?? 0; post.dof.maxCoc = s.aper ? 14 : 0;
    post.bloom.strength = s.bloom ?? .16;
    const U = studio.U; U.uTime.value = s.time ?? 0; U.uSpot.value = s.spot ?? .02;
    U.uC.value.forEach((v, i) => { const c = s.caustics?.[i]; v.set(c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 1, c ? c[3] : 0); });
    U.uWave.value.forEach((v, i) => { const c = s.waves?.[i]; v.set(c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? c[3] : 0); });
    scene.updateMatrixWorld(); camera.updateMatrixWorld();   // the mirror uses matrixWorld: without this it shows the previous frame's camera
    studio.reflect(camera, s.hide ?? []);   // hide: objects left out of the floor mirror (glass costs a second transmission pass there)
    post.composer.render();
    return renderer.domElement;
  }
  return { canvas: renderer.domElement, renderer, scene, camera, studio, post, shoot };
}

// —— Type on the 2D canvas ——
/** Text with wide tracking, centred on x when align is 'center'. Returns its width without the trailing space. */
export function spaced(g, text, x, y, font, spacing, align = 'center') {
  g.font = font; g.letterSpacing = spacing + 'px'; g.textAlign = align; g.textBaseline = 'middle';
  const w = g.measureText(text).width - spacing;
  g.fillText(text, align === 'center' ? x + spacing / 2 : x, y); g.letterSpacing = '0px';   // letterSpacing adds one space at the end
  return w;
}
/** A title in near-white; gx (a screen x, or null) is where a diagonal glint crosses the letters, in step with the sweep. */
export function glintText(g, text, x, y, font, spacing, a = 1, gx = null) {
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(236,242,248,.92)'; const w = spaced(g, text, x, y, font, spacing); g.restore();
  if (gx != null) {   // the film painted the band source-atop on a text-only layer; here the letters are drawn again, filled with the band
    const gr = g.createLinearGradient(gx - 160, 0, gx + 160, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.globalAlpha = a; g.fillStyle = gr; spaced(g, text, x, y, font, spacing); g.restore();
  }
  return w;
}
/** A slab of frosted glass with one line in it: the live picture blurred behind a rounded bar. Returns its box. */
export function frostBar(g, picture, text, cx, y, a = 1, font = '300 40px "Noto Sans KR"') {
  const W = g.canvas.width, H = g.canvas.height;
  g.font = font; g.letterSpacing = '1px';
  const tw = g.measureText(text).width, pw = tw + 96, ph = 76, x = cx - pw / 2;
  g.save(); g.globalAlpha = a;
  g.save(); g.beginPath(); g.roundRect(x, y, pw, ph, 38); g.clip(); g.filter = 'blur(18px) brightness(1.25)';
  g.drawImage(picture, 0, 0, W, H); g.filter = 'none';
  g.fillStyle = 'rgba(210,225,240,.10)'; g.fillRect(x, y, pw, ph); g.restore();
  g.lineWidth = 1.2; const eg = g.createLinearGradient(x, y, x + pw, y + ph);
  eg.addColorStop(0, 'rgba(255,255,255,.55)'); eg.addColorStop(.5, 'rgba(255,255,255,.12)'); eg.addColorStop(1, 'rgba(255,255,255,.35)');
  g.strokeStyle = eg; g.beginPath(); g.roundRect(x + .5, y + .5, pw - 1, ph - 1, 38); g.stroke();
  g.strokeStyle = 'rgba(98,220,255,.35)'; g.beginPath(); g.moveTo(x + 40, y + 1.5); g.lineTo(x + pw * .45, y + 1.5); g.stroke();
  g.strokeStyle = 'rgba(169,139,255,.3)'; g.beginPath(); g.moveTo(x + pw * .45, y + 1.5); g.lineTo(x + pw - 40, y + 1.5); g.stroke();
  g.fillStyle = 'rgba(245,248,252,.96)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cx + .5, y + ph / 2 + 1);
  g.letterSpacing = '0px'; g.restore();
  return { x: cx - tw / 2, y: y + ph / 2 - 20, w: tw, h: 40 };
}
