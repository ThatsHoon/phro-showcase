// Line-art cutaway: a real three.js model in millimetres, traced live into a black-line technical drawing on paper.
// Adapted from Lemo-Opuscar styles/hardcore-info/demo (MIT). The demo keeps everything in one film file (main.js);
// this file is the drawing machinery cut out of it: the two-mode material (tone / normal + depth) with the one-colour
// path and section hatching, the model helpers (slab, rr, box, cyl, ring, setS, polyParam, trace, add), the three-tier
// edge tracer with sub-pixel jitter accumulation, and the world-anchored 2D marks (paper grid, wipe-on text, tag with
// leader, badge, dimension line, radiation arcs, hatch fill, title block). Left out: the phone, the hand, the film's
// cameras, labels, subtitles, timeline and sound.
// Changes from the demo: the GL picture is rendered at `scale` of the frame (2/3 by default) without 2x supersampling,
// with fewer jitters (3 by default) and line radii set for that size, and printed into the flow's 2D canvas; the path's
// split between route and end part is a uniform; a picture is reused while the stepped time repeats.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.ColorManagement.enabled = false;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const back = (t, s = 1.8) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };

// ---------------------------------------------------------------- palette and type (STYLE.md §3, §4)
export const PAL = { paper: '#f6f5f0', ink: '#141414', graph: '#5a5955', faint: '#8a8984', accent: '#ff4d1a' };
export const FONT = { sans: '"Ubuntu Sans", "Liberation Sans", sans-serif', mono: '"Ubuntu Sans Mono", "DejaVu Sans Mono", monospace', kr: '"Noto Sans KR", "Noto Sans CJK KR", sans-serif' };

// ---------------------------------------------------------------- material: 0 = grey tone, 1 = normal + linear depth
const VS = `
#include <clipping_planes_pars_vertex>
attribute float aS;
varying vec3 vN; varying vec3 vWN; varying vec2 vUv; varying float vVZ; varying vec3 vWP; varying float vS;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position,1.);
  vN = normalize(normalMatrix*normal);
  vWN = normalize(mat3(modelMatrix)*normal);
  vUv = uv; vVZ = -mvPosition.z; vWP = (modelMatrix*vec4(position,1.)).xyz; vS = aS;
  gl_Position = projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode; uniform vec3 uColor; uniform vec3 uColor0; uniform float uKind; uniform sampler2D uMap; uniform float uHasMap;
uniform float uPath; uniform float uUmax; uniform float uSplit; uniform float uSS;
varying vec3 vN; varying vec3 vWN; varying vec2 vUv; varying float vVZ; varying vec3 vWP; varying float vS;
float hatch(float period){ float h = mod((gl_FragCoord.x + gl_FragCoord.y)/uSS, period); return smoothstep(0.6, 1.6, h) * (1. - smoothstep(2.6, 3.6, h)); }
void main(){
  #include <clipping_planes_fragment>
  if(uMode>0.5){
    vec3 n = normalize(vN); if(!gl_FrontFacing) n = vec3(0.,0.,1.);
    gl_FragColor = vec4(n, vVZ); return;
  }
  vec3 col = uColor; bool lit = false; float head = 0.;
  if(uKind>2.5 && uKind<3.5){                     // the path: lit along vS up to uPath, then the end part floods up to uUmax
    float pe = min(uPath, uSplit);
    bool a = vS < pe, b = vS >= uSplit && vS < uUmax;
    lit = a || b;
    head = a ? smoothstep(.035, 0., pe - vS) * step(pe, uSplit - .001) : (b ? smoothstep(.03, 0., uUmax - vS) * step(uUmax, .999) : 0.);
    col = lit ? mix(uColor, vec3(1.,.72,.55), head*.6) : uColor0;
  }
  if(!gl_FrontFacing){                            // section faces: hatching; a lit path stays solid
    vec3 c = lit ? col : mix(vec3(.90), vec3(.34), hatch(10.));
    gl_FragColor = vec4(c,1.); return;
  }
  vec3 n = normalize(vWN);
  vec3 L = normalize(vec3(-.35,1.,.55));
  float d = max(dot(n,L),0.);
  float tone = .82 + .18*d + .03*n.y;
  if(uKind>0.5 && uKind<1.5){ float s=.5+.5*sin((vWP.x - vWP.z*1.4)*.045); col *= mix(.94,1.0,s); }
  if(uKind>3.5 && uKind<4.5 && !lit){ col = mix(vec3(.88), vec3(.56), hatch(10.)); tone = 1.; }   // a second material: light grey hatching
  if(uHasMap>.5){ vec4 m=texture2D(uMap,vUv); col = mix(col, m.rgb, m.a); }
  if(lit) tone = .94 + .06*d;
  float alpha = 1.;
  if(uKind>4.5){ tone = .97 + .03*d; alpha = .5; }  // diagram tier (hands, tools): alpha 0.5 tells the tracer to draw it lighter
  gl_FragColor = vec4(col*min(tone,1.0), alpha);
}`;
/** A path's controls: uPath lights the route 0..split, uUmax floods the end part split..1. */
export const pathCtl = (split = 0.78) => ({ uPath: { value: 0 }, uUmax: { value: split }, uSplit: { value: split } });

// ---------------------------------------------------------------- model helpers (units: mm)
function rrPath(P, w, h, r, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2);
  P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  P.lineTo(x + w, y + h - r); P.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  P.lineTo(x + r, y + h); P.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  P.lineTo(x, y + r); P.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); return P;
}
export const rr = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Shape(), w, h, r, cx, cy);
export const rrHole = (w, h, r, cx = 0, cy = 0) => rrPath(new THREE.Path(), w, h, r, cx, cy);
export const circHole = (r, cx, cy) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
/** Flat extrusion: shape (x, y) → world (x, -z), thickness along +Y from y0. */
export function slab(shape, depth, y0 = 0, seg = 18) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
}
export const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
export const cyl = (r, h, x, y, z, s = 20) => new THREE.CylinderGeometry(r, r, h, s).translate(x, y + h / 2, z);
export function ring(r0, r1, h, x, y, z) { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const p = new THREE.Path(); p.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(p); return slab(s, h, y, 48).translate(x, 0, z); }
function clean(g) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aS'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
/** Merge geometries into one mesh with material m, added to group. */
export function add(group, geos, m) {
  if (!geos.length) return null;
  const gs = geos.map(clean);
  if (gs.some(g => g.attributes.aS)) gs.forEach(g => { if (!g.attributes.aS) g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); });
  else gs.forEach(g => g.deleteAttribute('aS'));
  const mesh = new THREE.Mesh(mergeGeometries(gs), m); group.add(mesh); return mesh;
}
/** Write the path parameter aS (0..1) into a geometry, per vertex: fn(x, y, z, u). */
export function setS(g, fn) {
  const p = g.attributes.position, uv = g.attributes.uv, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i), uv ? uv.getX(i) : 0);
  g.setAttribute('aS', new THREE.BufferAttribute(a, 1)); return g;
}
/** Arc-length parameter along a polyline in the x-z plane: returns (x, z) → 0..1. */
export function polyParam(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1];
  return (x, z) => { let best = 1e9, bs = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const u = clamp(((x - ax) * dx + (z - az) * dz) / l2); const d = Math.hypot(ax + dx * u - x, az + dz * u - z); if (d < best) { best = d; bs = (L[i] + u * Math.sqrt(l2)) / tot; } }
    return bs; };
}
/** A flat trace on a board at height y along [x, z] points, its path parameter running s0 → s1. */
export function trace(pts, s0, s1, y, w = 0.75) {
  const f = polyParam(pts), gs = [];
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const L = Math.hypot(bx - ax, bz - az);
    const m = box(L + w, 0.06, w, 0, 0, 0); m.rotateY(-Math.atan2(bz - az, bx - ax)); m.translate((ax + bx) / 2, y, (az + bz) / 2);
    gs.push(setS(m, (x, yy, z) => lerp(s0, s1, f(x, z)))); }
  return gs;
}

// ---------------------------------------------------------------- the tracer
const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const EDGE_FS = `
  uniform sampler2D tC, tN; uniform vec2 px; uniform float rS, rO, rC, thD, thO, thN; varying vec2 vUv;
  float iz(vec4 s){ return s.a>0. ? 1./s.a : 0.; }
  void main(){
    vec4 c = texture2D(tC, vUv); vec4 n0 = texture2D(tN, vUv); float z0 = iz(n0); bool f0 = n0.a > 0.;
    float hf = abs(c.a - .5) < .2 ? 1. : 0.;
    float dS = 99.;
    for(int i=0;i<16;i++){
      float a = float(i)*0.392699; vec2 d = vec2(cos(a), sin(a));
      for(int k=1;k<=4;k++){ float r = float(k)*rS*0.3; vec2 o = vUv + d*px*r; vec4 s = texture2D(tN, o);
        if((s.a>0.) != f0){ dS = min(dS, r); }
        if(k<=2){ float ca = texture2D(tC, o).a; if(abs(ca - .5) < .2) hf = 1.; } }
    }
    float eS = hf > .5 ? 1. - smoothstep(rS*0.3, rS*0.62, dS) : 1. - smoothstep(rS*0.62, rS*1.12, dS);
    float eO = 0., eC = 0.;
    vec2 dirs[4]; dirs[0]=vec2(1.,0.); dirs[1]=vec2(0.,1.); dirs[2]=vec2(.7071,.7071); dirs[3]=vec2(.7071,-.7071);
    for(int i=0;i<4;i++){
      vec4 a = texture2D(tN, vUv + dirs[i]*px*rO), b = texture2D(tN, vUv - dirs[i]*px*rO);
      if(f0 && a.a>0. && b.a>0.){
        float za = iz(a), zb = iz(b), m = max(z0, max(za, zb));
        eO = max(eO, smoothstep(thO, thO*1.8, abs(za + zb - 2.*z0) / m));
      }
      vec4 a2 = texture2D(tN, vUv + dirs[i]*px*rC), b2 = texture2D(tN, vUv - dirs[i]*px*rC);
      if(f0 && a2.a>0. && b2.a>0.){
        float za = iz(a2), zb = iz(b2), m = max(z0, max(za, zb));
        eC = max(eC, smoothstep(thD, thD*2.2, abs(za + zb - 2.*z0) / m));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, a2.xyz)));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, b2.xyz)));
      }
    }
    vec3 inkS = vec3(.078), inkO = vec3(.11), inkC = vec3(.25);
    float wS = eS, wO = eO*.95, wC = eC*.78;
    if(hf > .5){ wO *= .8; wC *= .75; inkS = vec3(.30); inkO = vec3(.36); inkC = vec3(.52); }
    float e = max(wS, max(wO, wC));
    vec3 ink = wS >= max(wO, wC) ? inkS : (wO >= wC ? inkO : inkC);
    vec3 col = mix(c.rgb, ink, e);
    float al = max(c.a > .01 ? 1. : 0., e);
    gl_FragColor = vec4(col*al, al);
  }`;
const COPY_FS = `uniform sampler2D tA; uniform vec3 circ; uniform vec2 size; varying vec2 vUv;
  void main(){ vec4 s = texture2D(tA, vUv); s = vec4(min(s.rgb, vec3(s.a)), min(s.a, 1.));
    if(circ.z > 0.){ float d = distance(vUv*size, circ.xy); if(d > circ.z) discard;
      vec3 paper = vec3(.965,.961,.941); gl_FragColor = vec4(s.rgb + paper*(1.-s.a), 1.); return; }
    gl_FragColor = s; }`;
const JOFF = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125], [0, 0], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]];

/**
 * The line renderer. jit: sub-pixel passes accumulated per view; lines: radii in GL pixels for the silhouette (rS),
 * occlusion (rO) and crease (rC) tiers. Returns { scene, mat, cam, setCam, proj, view, render, canvas }.
 */
export function createLines({ frameW = 1920, frameH = 1080, scale = 2 / 3, jit = 3, fps = 24, lines = { rS: 1.25, rO: 0.9, rC: 0.7 } } = {}) {
  const IW = Math.round(frameW * scale), IH = Math.round(frameH * scale), SS = IW / frameW;
  const canvas = document.createElement('canvas'); canvas.width = IW; canvas.height = IH;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(IW, IH, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  const U = { uMode: { value: 0 }, uSS: { value: SS } };
  const scene = new THREE.Scene();
  const defCtl = pathCtl();
  /** kind: 0 plain, 1 glass sheen, 3 the accent path (ctl from pathCtl; hex0 its unlit grey), 4 second material hatched, 5 diagram tier. */
  function mat(hex, kind = 0, { map = null, hex0 = null, ctl = defCtl } = {}) {
    return new THREE.ShaderMaterial({
      uniforms: { uMode: U.uMode, uSS: U.uSS, uPath: ctl.uPath, uUmax: ctl.uUmax, uSplit: ctl.uSplit, uColor: { value: new THREE.Color(hex) }, uColor0: { value: new THREE.Color(hex0 ?? hex) }, uKind: { value: kind }, uMap: { value: map }, uHasMap: { value: map ? 1 : 0 } },
      vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, clipping: true });
  }
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const edgeMat = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() }, rS: { value: lines.rS }, rO: { value: lines.rO }, rC: { value: lines.rC }, thD: { value: 0.0016 }, thO: { value: 0.012 }, thN: { value: 0.12 } },
    vertexShader: VQ, fragmentShader: EDGE_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const accMat = new THREE.ShaderMaterial({ uniforms: { tE: { value: null }, w: { value: 1 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D tE; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tE, vUv)*w; }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const copyMat = new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, circ: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2() } }, vertexShader: VQ, fragmentShader: COPY_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat); const quadScene = new THREE.Scene(); quadScene.add(quad);
  const RT = {};
  function targets(w, h) {   // cached by size: an inset that grows never reuses a smaller target
    const k = `${w}x${h}`; if (RT[k]) return RT[k];
    const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    return (RT[k] = { c: new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, ...lin }),
      n: new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
      e: new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, ...lin }),
      a: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...lin }) });
  }
  function pass(T, cam, clip, wgt) {
    renderer.clippingPlanes = clip;
    U.uMode.value = 1; cam.layers.set(0);
    renderer.setRenderTarget(T.n); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    U.uMode.value = 0; cam.layers.enable(2);       // layer 2: tone only, not traced (dashed guides)
    renderer.setRenderTarget(T.c); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
    cam.layers.set(0); renderer.clippingPlanes = [];
    quad.material = edgeMat; edgeMat.uniforms.tC.value = T.c.texture; edgeMat.uniforms.tN.value = T.n.texture; edgeMat.uniforms.px.value.set(1 / T.c.width, 1 / T.c.height);
    renderer.setRenderTarget(T.e); renderer.clear(); renderer.render(quadScene, quadCam);
    quad.material = accMat; accMat.uniforms.tE.value = T.e.texture; accMat.uniforms.w.value = wgt;
    renderer.setRenderTarget(T.a); renderer.render(quadScene, quadCam);
  }
  /**
   * One traced view into a rect of the frame (frame pixels, origin top left). setup(jitter) poses the camera for one
   * sub-pixel pass and returns { cam, clip }. circle: true keeps only the round middle, on paper (a magnifier).
   */
  function view(rect, setup, { circle = false } = {}) {
    const w = Math.max(2, Math.round(rect.w * SS)), h = Math.max(2, Math.round(rect.h * SS)), T = targets(w, h);
    renderer.setRenderTarget(T.a); renderer.setClearColor(0x000000, 0); renderer.clear();
    for (let k = 0; k < jit; k++) { const r = setup(JOFF[k % JOFF.length], w, h); pass(T, r.cam, r.clip || [], 1 / jit); }
    quad.material = copyMat; copyMat.uniforms.tA.value = T.a.texture;
    copyMat.uniforms.size.value.set(w, h); copyMat.uniforms.circ.value.set(w / 2, h / 2, circle ? w / 2 : 0);
    const x = Math.round(rect.x * SS), y = IH - Math.round(rect.y * SS) - h;
    renderer.setRenderTarget(null); renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.setScissorTest(true);
    renderer.render(quadScene, quadCam); renderer.setScissorTest(false); renderer.setViewport(0, 0, IW, IH);
  }
  // the orbit camera: azimuth and elevation in degrees, distance, target (Vector3), frame offset (ox, oy) in frame pixels
  const cam = new THREE.PerspectiveCamera(18, frameW / frameH, 1, 4000);
  function setCam({ az, el, dist, target, ox = 0, oy = 0, fov = 18 }, jitter = [0, 0]) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180, tg = target;
    cam.fov = fov;
    cam.position.set(tg.x + Math.sin(a) * Math.cos(e) * dist, tg.y + Math.sin(e) * dist, tg.z + Math.cos(a) * Math.cos(e) * dist);
    cam.up.set(0, 1, 0); cam.lookAt(tg);
    cam.near = clamp(dist * 0.02, 0.15, 10); cam.far = 4000; cam.updateMatrixWorld();
    cam.setViewOffset(frameW, frameH, ox + jitter[0] / SS, oy + jitter[1] / SS, frameW, frameH); cam.updateProjectionMatrix();
    return cam;
  }
  /** A world point → frame pixels under the camera last set. */
  const proj = (v, c = cam) => { const p = v.clone().project(c); return [(p.x + 1) / 2 * frameW, (1 - p.y) / 2 * frameH, p.z]; };
  let lastKey = null;
  const self = { textsOnly: false };
  /**
   * The frame for time t. pose(ts) poses the scene at the stepped time and returns { camera, clip }; insets(view) may
   * draw extra views. Reused while the stepped time repeats; only the camera is set while TEXTS is counting.
   */
  function render(t, pose, insets = null) {
    const f = Math.round(t * fps), first = pose(f / fps);
    if (self.textsOnly || f === lastKey) { setCam(first.camera); return canvas; }
    lastKey = f;
    renderer.setRenderTarget(null); renderer.setClearColor(0xffffff, 0); renderer.clear();
    view({ x: 0, y: 0, w: frameW, h: frameH }, (j) => ({ cam: setCam(first.camera, j), clip: first.clip || [] }));
    if (insets) insets(view);
    setCam(first.camera);
    return canvas;
  }
  return Object.assign(self, { scene, mat, cam, setCam, proj, view, render, canvas });
}
/** Call with the promise defineFlow returns: TEXTS keeps its boxes but skips the traced passes (the demo's reading check does the same). */
export async function fastTexts(ready, lines) {
  await ready;
  const texts = window.TEXTS;
  window.TEXTS = (t) => { lines.textsOnly = true; try { return texts(t); } finally { lines.textsOnly = false; } };
}

// ---------------------------------------------------------------- 2D on paper
/** Warm paper with a 40 px grid at 4 % ink and small crosses every 200 px. */
export function paper(g, W, H) {
  g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(20,20,20,0.04)'; g.lineWidth = 1; g.beginPath();
  for (let x = 0; x <= W; x += 40) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); }
  for (let y = 0; y <= H; y += 40) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); }
  g.stroke(); g.strokeStyle = 'rgba(20,20,20,0.15)'; g.beginPath();
  for (let x = 40; x < W; x += 200) for (let y = 40; y < H; y += 200) { g.moveTo(x - 5, y + .5); g.lineTo(x + 6, y + .5); g.moveTo(x + .5, y - 5); g.lineTo(x + .5, y + 6); }
  g.stroke();
}
export function textW(g, text, font, spacing = 0) { g.save(); g.font = font; g.letterSpacing = spacing + 'px'; const w = g.measureText(text).width; g.restore(); return w; }
/**
 * Text written on left to right like a plotter (p 0..1), wiped off left to right (out 0..1). With read and id it is
 * registered once fully written and until its exit starts. Returns the width.
 */
export function wipeText(g, text, x, y, p, font, color, { spacing = 0, out = 0, read = null, id = null } = {}) {
  if (p <= 0 || out >= 1) return 0;
  g.save(); g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.letterSpacing = spacing + 'px';
  const m = g.measureText(text), w = m.width;
  if (read && id && p >= 1 && out <= 0) read(id, text, x, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  const x0 = x - 4 + (w + 8) * eio(out), x1 = x - 4 + (w + 8) * eo(p);
  g.beginPath(); g.rect(x0, y - 200, Math.max(0, x1 - x0), 260); g.clip();
  g.fillText(text, x, y); g.restore(); return w;
}
export function dot(g, x, y, col = PAL.ink, r = 3.2) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
/** A polyline grown to fraction p of its length; returns its end. */
export function polyGrow(g, pts, p) {
  if (p <= 0) return null;
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  let rem = tot * clamp(p); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); let end = pts[0];
  for (let i = 1; i < pts.length && rem > 0; i++) { const u = Math.min(1, rem / L[i - 1]); end = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; g.lineTo(end[0], end[1]); rem -= L[i - 1]; }
  g.stroke(); return end;
}
/** A numbered disc; accent fills it. */
export function badge(g, x, y, label, p, accent = false, r = 15) {
  if (p <= 0) return;
  const s = back(p, 2.2);
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
  if (accent) { g.fillStyle = PAL.accent; g.fill(); g.fillStyle = '#fff'; } else { g.fillStyle = PAL.paper; g.fill(); g.lineWidth = 1.8; g.strokeStyle = PAL.ink; g.stroke(); g.fillStyle = PAL.ink; }
  g.font = `600 ${r * 1.08}px ${FONT.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 1); g.restore();
}
/**
 * The label anatomy: an anchor dot on a visible face → a straight leader to (anchor + [dx, dy]) → the name → one mono
 * spec line. u: seconds since it started; out 0..1 wipes it. The name is registered with read.
 */
export function tag(g, read, id, anchor, u, { dx, dy, name, spec = null, accent = false, out = 0, font = `700 34px ${FONT.kr}`, specFont = `400 16px ${FONT.mono}` }) {
  if (u <= 0 || out >= 1) return;
  const col = accent ? PAL.accent : PAL.ink, nw = textW(g, name, font), left = dx < 0;
  const lx = anchor[0] + dx, ly = anchor[1] + dy, tx = left ? lx - nw - 12 : lx + 12;
  g.save(); g.strokeStyle = col; g.lineWidth = 1.4;
  polyGrow(g, [anchor, [lx, ly - 12]], seg(u, 0, 0.3) * (1 - out));
  if (seg(u, 0.05, 0.2) > 0) dot(g, anchor[0], anchor[1], col, 3.6 * back(seg(u, 0.02, 0.18), 2));
  wipeText(g, name, tx, ly, seg(u, 0.18, 0.5), font, col, { out, read, id });
  if (spec) wipeText(g, spec, tx, ly + 28, seg(u, 0.3, 0.7), specFont, PAL.graph, { out });
  g.restore();
}
/** Radiation arcs from p, facing away, strength k, phase from t. */
export function arcs(g, p, away, t, k) {
  if (k <= 0.01) return;
  const ang = Math.atan2(away[1], away[0]);
  g.save(); g.strokeStyle = PAL.accent;
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.8 + i / 3) % 1), r = 26 + ph * 90 * (0.35 + 0.65 * k);
    g.globalAlpha = k * (1 - ph) * 0.9; g.lineWidth = 2.2 * (1 - ph) + 0.6;
    g.beginPath(); g.arc(p[0], p[1], r, ang - 0.8, ang + 0.8); g.stroke();
  }
  g.restore();
}
/** A dimension line between two projected points, offset along its normal: grows from the middle, then heads, then the number. */
export function dimLine(g, a, b, off, text, p = 1, al = 1, ticks = 0) {
  if (p <= 0 || al <= 0) return;
  g.save(); g.globalAlpha = al;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], Bp = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, 0.3), q2 = seg(p, 0.15, 0.8), q3 = seg(p, 0.6, 1);
  g.strokeStyle = PAL.ink; g.fillStyle = PAL.ink; g.lineWidth = 1;
  if (off) { g.beginPath(); g.moveTo(a[0] + nx * 0.15, a[1] + ny * 0.15); g.lineTo(lerp(a[0] + nx * .15, A[0] + nx * .12, q1), lerp(a[1] + ny * .15, A[1] + ny * .12, q1));
    g.moveTo(b[0] + nx * 0.15, b[1] + ny * 0.15); g.lineTo(lerp(b[0] + nx * .15, Bp[0] + nx * .12, q1), lerp(b[1] + ny * .15, Bp[1] + ny * .12, q1)); g.stroke(); }
  const M0 = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
  g.lineWidth = 1.25; g.beginPath(); g.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2))); g.lineTo(lerp(M0[0], Bp[0], ss(q2)), lerp(M0[1], Bp[1], ss(q2))); g.stroke();
  const ux = dx / L, uy = dy / L;
  if (ticks && q2 > 0) { g.lineWidth = 1; for (let i = 0; i <= ticks; i++) { const f = i / ticks; if (Math.abs(f - 0.5) > ss(q2) / 2 + 1e-6) continue; const P0 = [lerp(A[0], Bp[0], f), lerp(A[1], Bp[1], f)], hl = i % 5 === 0 ? 7 : 4; g.beginPath(); g.moveTo(P0[0] - uy * hl, P0[1] + ux * hl); g.lineTo(P0[0] + uy * hl, P0[1] - ux * hl); g.stroke(); } }
  if (q2 >= 1) for (const [P0, s] of [[A, 1], [Bp, -1]]) { g.beginPath(); g.moveTo(P0[0], P0[1]); g.lineTo(P0[0] + s * ux * 11 + uy * 3.5, P0[1] + s * uy * 11 - ux * 3.5); g.lineTo(P0[0] + s * ux * 11 - uy * 3.5, P0[1] + s * uy * 11 + ux * 3.5); g.closePath(); g.fill(); }
  if (q3 > 0 && text) {
    let ang = Math.atan2(dy, dx); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    g.translate(M0[0], M0[1]); g.rotate(ang);
    g.font = `500 18px ${FONT.mono}`; const tw = g.measureText(text).width; g.fillStyle = PAL.paper; g.fillRect(-tw / 2 - 8, -12, tw + 16, 24);
    g.globalAlpha = al * ss(q3); g.fillStyle = PAL.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 1);
  }
  g.restore();
}
/** 45° section hatching inside a clip path (the "through the material" transition). */
export function hatchFill(g, W, H, clipFn) {
  g.save(); g.beginPath(); clipFn(g); g.clip('evenodd');
  g.fillStyle = '#e0e0dc'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#8f8f8b'; g.lineWidth = 1.1;
  g.beginPath(); for (let k = -H; k < W + H; k += 5) { g.moveTo(k, 0); g.lineTo(k - H, H); } g.stroke();
  g.restore();
}
/** An engineering title block ruled cell by cell: rows [label, text]; u seconds since it started. */
export function titleBlock(g, read, u, x, y, rows, { width = 760, rowH = 62, labelW = 104, font = `700 30px ${FONT.kr}` } = {}) {
  const H_ = rows.length * rowH;
  g.save(); g.strokeStyle = PAL.ink;
  const a = eo(seg(u, 0, 0.45)), v = eo(seg(u, 0.2, 0.55));
  g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + width * a, y); g.moveTo(x, y + H_); g.lineTo(x + width * a, y + H_); g.stroke();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + H_ * v); g.moveTo(x + width, y); g.lineTo(x + width, y + H_ * v); g.stroke();
  g.lineWidth = 1; g.beginPath(); g.moveTo(x + labelW, y); g.lineTo(x + labelW, y + H_ * v);
  for (let i = 1; i < rows.length; i++) { g.moveTo(x, y + i * rowH); g.lineTo(x + width * eo(seg(u, 0.25 + i * 0.08, 0.6 + i * 0.08)), y + i * rowH); }
  g.stroke(); g.restore();
  rows.forEach(([lab, text], i) => {
    const by = y + i * rowH + rowH / 2, d = 0.35 + i * 0.22;
    wipeText(g, lab, x + 18, by + 5, seg(u, d, d + 0.3), `500 13px ${FONT.mono}`, PAL.faint, { spacing: 2.4 });
    wipeText(g, text, x + labelW + 22, by + 11, seg(u, d + 0.1, d + 0.55), font, PAL.ink, { read, id: `tb${i}` });
  });
}
