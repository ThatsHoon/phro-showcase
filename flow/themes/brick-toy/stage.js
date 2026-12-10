// Adapted from Lemo-Opuscar styles/brick-toy/demo (MIT).
// The demo's set.js loads a photographed HDRI, a scanned walnut veneer and scanned props that are not available here,
// and its building moves are tangled into the film's rockets.js. This file is what was cut out and rebuilt in code:
// the renderer and lens (from main.js), the light rig, pencil and book stack (from set.js), the arc/snap flight (from rockets.js),
// plus a code-drawn wood desk, a code-built softbox room for reflections and a soft backdrop in place of the photo material.
// Flows render in software WebGL, where the demo's clearcoat plastic, area lights and PMREM room take tens of seconds to compile
// and seconds per frame. So the default here is `lite`: every material is swapped for a Phong one that mirrors a small cube map
// of softboxes (the rectangular highlight survives), and the 3D picture is rendered at half size with 12-sided studs. `lite: false` keeps the demo's rig.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from './post.js';
import { brickGeo, DETAIL } from './bricks.js';
import { clamp, mulberry } from '/core/lib.js';

export const TOP = .3;                               // top of the baseplate
export const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;   // bricks and characters step at 12 fps; the camera does not
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

function woodTex(seed, kind) {   // long-grain streaks; kind 'rough' gives the roughness map
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = kind === 'rough' ? 'rgb(0,150,0)' : '#7a5c44'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    const y = R() * 1024, l = 200 + R() * 824, x0 = R() * 1024 - 200, w = .6 + R() * 3.2, d = R();
    x.strokeStyle = kind === 'rough' ? `rgba(0,${90 + d * 120 | 0},0,.25)` : d < .5 ? `rgba(52,34,22,${.05 + R() * .16})` : `rgba(176,138,104,${.04 + R() * .12})`;
    x.lineWidth = w; x.beginPath(); x.moveTo(x0, y); x.bezierCurveTo(x0 + l * .3, y + (R() - .5) * 14, x0 + l * .7, y + (R() - .5) * 14, x0 + l, y + (R() - .5) * 8); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4;
  t.colorSpace = kind === 'rough' ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t;
}
function backdropTex() {   // an out-of-focus room: a pale wall, a window's wash on one side
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#5d574c'); g.addColorStop(.45, '#8f8a80'); g.addColorStop(1, '#c9c7c1');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,.28)'); v.addColorStop(.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,30,20,.3)');
  x.fillStyle = v; x.fillRect(0, 0, 512, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/**
 * makeStage({ w, h, scale, lite, dofSamples, shadow, ao, bloom }) → { renderer, scene, camera, post, key, shoot(g, lens) }. `post` is null when lite; ao and bloom need lite: false.
 * A desk at y = 0, a neutral room for reflections, a key light with shadows and two softboxes.
 * shoot(g, { focus, aper, maxCoc }) renders the scene through the lens and prints it into the 2D context g.
 */
export function makeStage({ w, h, scale = .5, ao = false, bloom = false, desk = true, dofSamples = 16, shadow = 1024, lite = true } = {}) {
  const fw = w, fh = h; w = Math.round(w * scale); h = Math.round(h * scale);   // the 3D picture is rendered smaller and printed up: software WebGL
  if (lite) Object.assign(DETAIL, { seg: 12, lip: false });
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.toneMapping = lite ? THREE.NoToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, w / h, .5, 3000);
  // lite: one target and one pass. full: the library's composer (depth of field, optional GTAO and bloom, grade).
  const post = lite ? null : makePost(renderer, scene, camera, w, h, { ssaa: 1, ao, dofSamples, aoRadius: 3.5, aoThickness: 3, aoAmt: .9 });
  if (post) { post.bloom.enabled = bloom; post.bloom.strength = .14; post.bloom.threshold = 1.3; post.vig.uniforms.amt.value = .36; post.vig.uniforms.warm.value = -.35; post.vig.uniforms.contrast.value = .26; post.vig.uniforms.sat.value = 1.1; }
  const lens = lite ? makeLens(renderer, w, h, dofSamples) : null;

  if (lite) scene.add(new THREE.HemisphereLight('#f4f6ff', '#9a8a7c', 1.6));
  else { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45; pm.dispose(); }
  scene.background = backdropTex(); scene.backgroundIntensity = .5;

  if (desk) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), lite ? new THREE.MeshLambertMaterial({ map: woodTex(5) }) : new THREE.MeshStandardMaterial({ map: woodTex(5), roughnessMap: woodTex(9, 'rough'), roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  }
  const key = new THREE.DirectionalLight('#fff4e8', lite ? 1.9 : 3.0); key.position.set(-60, 110, 50); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(shadow, shadow); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 400 }); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -50); scene.add(fill);
  if (!lite) {
  RectAreaLightUniformsLib.init();   // softboxes: the clean rectangular highlight on glossy plastic
  const box = (col, I, bw, bh, p, at) => { const l = new THREE.RectAreaLight(col, I, bw, bh); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
  box('#fff6ee', 6, 70, 45, [-55, 60, 55], [0, 4, 0]);
  box('#e4eeff', 9, 60, 30, [45, 45, -75], [0, 6, 0]);
  }

  const room = lite ? softboxCube() : null, swapped = new Map();
  const swap = (m) => { if (!swapped.has(m)) swapped.set(m, liteMaterial(m, room)); return swapped.get(m); };
  function shoot(g, { focus = 20, aper = 600, maxCoc = 16 } = {}) {   // lens numbers are in 1080p pixels
    if (lite) {
      scene.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material = swap(o.material); });
      lens(scene, camera, focus, aper * scale, maxCoc * scale);
    } else { post.dof.focus = focus; post.dof.aper = aper * scale; post.dof.maxCoc = maxCoc * scale; post.composer.render(); }
    g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, fw, fh);
  }
  return { renderer, scene, camera, post, key, shoot };
}

// —— lite lens: scene → one float target with depth → one pass: depth of field, grade, vignette, sRGB ——
function makeLens(renderer, w, h, samples) {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
  const mat = new THREE.ShaderMaterial({
    defines: { N: samples }, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, res: { value: new THREE.Vector2(w, h) }, focus: { value: 20 }, aper: { value: 300 }, maxCoc: { value: 8 }, near: { value: .5 }, far: { value: 3000 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      #include <packing>
      varying vec2 vUv; uniform sampler2D tC, tD; uniform vec2 res; uniform float focus, aper, maxCoc, near, far;
      float coc(vec2 uv){ float z = -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); return clamp(aper * (1./focus - 1./z), -maxCoc, maxCoc); }
      void main(){
        float c0 = coc(vUv), a0 = abs(c0);
        vec3 acc = texture2D(tC, vUv).rgb; float wsum = 1.;
        for (int i = 0; i < N; i++) {
          float r = maxCoc * sqrt((float(i) + .5) / float(N)), th = float(i) * 2.39996;
          vec2 uv = vUv + vec2(cos(th), sin(th)) * r / res;
          float cs = coc(uv), sa = abs(cs);
          if (cs > c0) sa = min(sa, a0);          // what lies behind never bleeds over a sharp thing in front
          float wgt = smoothstep(r - 1.5, r + .5, sa);
          acc += texture2D(tC, uv).rgb * wgt; wsum += wgt;
        }
        vec3 c = acc / wsum;
        vec2 d = vUv - .5; d.x *= 1.25; c *= 1. - .36 * smoothstep(.25, .85, length(d));
        c *= vec3(.98, 1., 1.035);                // slightly cool: whites stay white
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.1);
        c = c * 1.26 / (1. + .26 * c / (c + .6));
        gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), flat = new THREE.Scene(), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; flat.add(quad);
  return (scene, camera, focus, aper, maxCoc) => {
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    Object.assign(mat.uniforms.focus, { value: focus }); mat.uniforms.aper.value = aper; mat.uniforms.maxCoc.value = maxCoc; mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far;
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(null); renderer.render(flat, ortho); renderer.toneMapping = tm;
  };
}

// —— lite plastic ——
function softboxCube() {   // a dim room with two bright rectangles: what glossy plastic mirrors
  const face = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#1c1b1a'; x.fillRect(0, 0, 128, 128); draw?.(x); return c; };
  const soft = (x, col, rx, ry, rw, rh) => { x.filter = 'blur(3px)'; x.fillStyle = col; x.fillRect(rx, ry, rw, rh); x.filter = 'none'; };
  const floor = face((x) => { x.fillStyle = '#4a3a2e'; x.fillRect(0, 0, 128, 128); });
  const t = new THREE.CubeTexture([   // +x, −x, +y, −y, +z, −z
    face(), face((x) => soft(x, '#fff8f0', 24, 14, 70, 44)), face((x) => soft(x, '#f0f4ff', 30, 34, 60, 46)), floor,
    face((x) => soft(x, '#fff8f0', 56, 10, 60, 40)), face((x) => soft(x, '#dfe9ff', 20, 16, 64, 30)),
  ]);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
/** The Phong stand-in for one of the demo's Standard or Physical materials. A lit lamp: set `emissive` on the result. */
export function liteMaterial(m, room) {
  const gloss = m.clearcoat > .5 || m.metalness > .2 || (!m.roughnessMap && m.roughness < .3);
  const matte = m.roughness > .5 && !m.roughnessMap && !(m.clearcoat > .5);
  return new THREE.MeshPhongMaterial({
    color: m.color, map: m.map, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, side: m.side,
    specular: matte ? '#181818' : '#8a8a8a', shininess: matte ? 12 : 120,
    envMap: room, combine: THREE.AddOperation, reflectivity: matte ? .02 : gloss ? .11 : .06,
  });
}

/** A matte baseplate, w × d studs, its top at TOP. Matte on purpose: a clearcoated plate mirrors the softboxes as a wash. */
export function baseplate(w, d, color = '#4f9e3a') {
  const m = new THREE.Mesh(brickGeo(w, d, TOP), new THREE.MeshPhysicalMaterial({ color, roughness: .55, clearcoat: .12, clearcoatRoughness: .5 }));
  m.receiveShadow = m.castShadow = true; return m;
}

// real things on the desk, at true scale (1 m = 125 studs), built in code
export function pencil() {
  const p = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 22, 6), std({ color: '#f3b61f', roughness: .45 }));
  const wood = new THREE.Mesh(new THREE.ConeGeometry(.95, 2.6, 6), std({ color: '#e9c89a', roughness: .8 })); wood.position.y = 12.3;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 12), std({ color: '#2b2b2b', roughness: .4 })); lead.position.y = 14;
  const fer = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4, 16), std({ color: '#b9bcc0', metalness: 1, roughness: .3 })); fer.position.y = -11.7;
  const eras = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 1.6, 16), std({ color: '#e88a8a', roughness: .8 })); eras.position.y = -13.2;
  p.add(body, wood, lead, fer, eras); p.rotation.set(Math.PI / 2, 0, 1.1); p.position.y = .95;
  p.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return p;
}
export function books(seed = 11) {
  const g = new THREE.Group(), R = mulberry(seed), cloth = ['#7b2d26', '#274b6d', '#3d5c3a', '#c9a45c'];
  let by = 0;
  [[34, 4.2, 25], [31, 3.4, 23], [33, 5, 24], [28, 3.6, 21]].forEach(([w, h, d], i) => {
    const b = new THREE.Group(); b.position.y = by; b.rotation.y = (R() - .5) * .25;
    const cover = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: cloth[i], roughness: .75 })); cover.position.y = h / 2;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(w - .6, h - .7, d - .3), new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .9 })); pages.position.set(.4, h / 2, 0);
    b.add(cover, pages); b.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    g.add(b); by += h;
  });
  g.userData.top = by; return g;
}

// —— building ——
export const arc = (a, b, u, lift) => a.clone().lerp(b, u).add(V(0, Math.sin(Math.PI * u) * lift, 0));
/** Height above the slot after landing: 0.35 stud falling to 0 in about 0.17 s (four drawings at 24 fps). */
export const snap = (dt) => dt < 0 || dt >= .17 ? 0 : .35 * (1 - dt / .17) ** 2;
/**
 * Put mesh m where it is at time t: lying at `from` (turned fromRy), flying on an arc for `dur` seconds, clicked into `slot` at `land`.
 * Pass t already stepped with twos(t). Returns 0 lying, 0..1 flying, 1 home.
 */
export function flyIn(m, t, { from, fromRy = 0, slot, ry = 0, land, dur = .45, lift = 4, spin = 1 }) {
  const u = clamp((t - (land - dur)) / dur);
  if (u <= 0) { m.position.copy(from); m.rotation.set(0, fromRy, 0); return 0; }
  if (u < 1) {
    m.position.copy(arc(from, V(slot.x, slot.y + .35, slot.z), u, lift));
    m.rotation.set(Math.sin(u * 5) * .3 * spin, fromRy + (ry + Math.PI * 2 * spin - fromRy) * u, 0); return u;
  }
  m.position.set(slot.x, slot.y + snap(t - land), slot.z); m.rotation.set(0, ry, 0); return 1;
}

/** A handheld knock for an impact at time t0: returns [dx, dy] to add to the camera, dying out in about 0.4 s. */
export const shake = (t, t0, amp = .25) => { const d = t - t0; if (d < 0 || d > .5) return [0, 0]; const k = amp * Math.exp(-d * 9); return [Math.sin(d * 71) * k, Math.cos(d * 53) * k]; };
