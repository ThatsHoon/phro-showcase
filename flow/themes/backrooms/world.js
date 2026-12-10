// Adapted from Lemo-Opuscar styles/backrooms/demo (MIT): world.js. The film's hand-built route, its props (rule sheets, the
// EXIT door, sockets) and its dark zone were cut out; the route is now drawn by the flow with wx / wz and plan(o), and props
// are placed with sheet() and sign(). The lighting and fog shaders and the materials are unchanged.
// Space: procedurally filled endless office cubicles; custom lighting shader (over a thousand fluorescent lights from one data texture)
import * as THREE from 'three';
import { mulberry, hash } from '/core/lib.js';
import * as TX from './tex.js';

export const H = 2.7;                 // ceiling height
export const LX = 2.4, LZ = 2.4;      // light grid spacing
export const LOX = 0.1, LOZ = 1.8;    // light grid origin offset (so the main corridor's centre line and the exit corridor's centre line each get a row of lights)
const WT = 0.16;                      // wall thickness
// ponytail: each fragment sums the nearest 3×3 panels (LR = 1); the demo summed 5×5 (LR = 2), which costs about twice as
// much in software WebGL. Set LR = 2 where a GPU renders: the far ring adds a little light and softer falloff.
export const LR = 1;
const LN = 128, LOFF = 64;   // light index i,j ∈ [-64, 63]            // light data texture 128×128, index offset

// ———————————————————— Layout ————————————————————
// Wall = axis-aligned segment {a:'x'|'z', c: constant coordinate, s0, s1} (a='x' means the wall runs along x at z = c)
export const WALLS = [], PILLARS = [], LIGHTS = [];   // LIGHTS: {i, j, x, z, base, col:[r,g,b], kind}
export const wx = (z, x0, x1) => WALLS.push({ a: 'x', c: z, s0: Math.min(x0, x1), s1: Math.max(x0, x1) });
export const wz = (x, z0, z1) => WALLS.push({ a: 'z', c: x, s0: Math.min(z0, z1), s1: Math.max(z0, z1) });
const wallHitsRect = (x0, z0, x1, z1) => WALLS.some(w => w.a === 'x'
  ? (w.c + WT / 2 > z0 && w.c - WT / 2 < z1 && w.s1 > x0 && w.s0 < x1)
  : (w.c + WT / 2 > x0 && w.c - WT / 2 < x1 && w.s1 > z0 && w.s0 < z1));
/**
 * Lay out the floor before buildWorld. Hand-authored walls go in with wx / wz first; then
 * o.keep: [[x0, z0, x1, z1]] rectangles the procedural fill must leave empty (the route and its sight lines),
 * o.fill: { i: [lo, hi], j: [lo, hi], p, seed } partitions on the 2.4 m grid, o.pillars: { p, seed, at: [[x, z]] },
 * o.lights: { x: [lo, hi], z: [lo, hi], seed, dead, flicker, kind(L) → 'ok' | 'dead' | 'dim' | 'flicker' | undefined }.
 * Same seeds, same floor: the frame depends on t alone.
 */
export function plan(o = {}) {
  const KEEP = o.keep ?? [];
  const inKeep = (x0, z0, x1, z1, m = 0.25) => KEEP.some(([a, b, c, d]) => x1 > a - m && x0 < c + m && z1 > b - m && z0 < d + m);
  // Procedural fill: walls on the 2.4 m grid lines (offset from the light grid), random lengths
  const f = { i: [-18, 18], j: [-62, 2], p: 0.21, seed: 1234, ...o.fill };
  { const R = mulberry(f.seed), GX = x => 2.4 * x + 1.3, GZ = z => 2.4 * z + 0.6;
    for (let i = f.i[0]; i <= f.i[1]; i++) for (let j = f.j[0]; j <= f.j[1]; j++) {
      const x = GX(i), z = GZ(j);
      if (R() < f.p && !inKeep(x, z - WT, x + 2.4, z + WT)) wx(z, x, x + 2.4);
      if (R() < f.p && !inKeep(x - WT, z, x + WT, z + 2.4)) wz(x, z, z + 2.4);
    } }
  const pl = { p: 0.07, seed: 77, at: [], ...o.pillars };
  { const R = mulberry(pl.seed);
    for (let i = f.i[0]; i <= f.i[1]; i++) for (let j = f.j[0]; j <= f.j[1]; j++) {
      const x = 2.4 * i + 1.3, z = 2.4 * j + 0.6;
      if (R() < pl.p && !inKeep(x - .3, z - .3, x + .3, z + .3, .5)) PILLARS.push([x, z]);
    }
    PILLARS.push(...pl.at); }
  // Light grid: per-light variation ±8 % warm/cool, +0–7 % green, a few dead, a few flickering
  const l = { x: [-60, 60], z: [-150, 12], seed: 99, dead: 0.035, flicker: 0.025, kind: null, ...o.lights };
  const R = mulberry(l.seed);
  for (let i = -LOFF; i < LOFF; i++) for (let j = -LOFF; j < LOFF; j++) {
    const x = LX * i + LOX, z = LZ * j + LOZ;
    if (x < l.x[0] || x > l.x[1] || z > l.z[1] || z < l.z[0]) continue;
    if (wallHitsRect(x - .32, z - .62, x + .32, z + .62)) continue;
    const r = R();
    const warm = (R() - .5) * 0.16, green = R() * 0.07;
    let kind = r < l.dead ? 'dead' : r < l.dead + l.flicker ? 'flicker' : 'ok';
    const L = { i, j, x, z, kind };
    kind = (l.kind && l.kind(L)) || kind;
    const base = kind === 'dead' ? 0 : kind === 'dim' ? 0.12 + R() * 0.08 : 0.85 + R() * 0.3;
    LIGHTS.push({ i, j, x, z, base, col: [1 + warm, 1 + green, 0.84 - warm * 0.6], kind, ph: R() * 100 });
  }
}

// ———————————————————— Light grid data ————————————————————
export const lightData = new Float32Array(LN * LN * 4);
export const lightTex = new THREE.DataTexture(lightData, LN, LN, THREE.RGBAFormat, THREE.FloatType);
lightTex.magFilter = lightTex.minFilter = THREE.NearestFilter;
// Per-frame update: g = global brightness (flickers), extra(i,j) → override multiplier
export function updateLights(t, g = 1, extra = null) {
  lightData.fill(0);
  for (const L of LIGHTS) {
    let k = L.base;
    if (L.kind === 'flicker') {   // failing tube: lit most of the time, occasionally drops out briefly/flutters
      const s = Math.floor(t * 24 + L.ph), h1 = hash(s * 1.7 + L.ph), h2 = hash(Math.floor(t * 1.3 + L.ph));
      k *= h2 < 0.35 ? (h1 < 0.5 ? 0.15 : 0.9) : 1.0;
    }
    if (extra) k *= extra(L, t);
    const o = ((L.j + LOFF) * LN + (L.i + LOFF)) * 4;
    lightData[o] = L.col[0] * k * g; lightData[o + 1] = L.col[1] * k * g; lightData[o + 2] = L.col[2] * k * g; lightData[o + 3] = 1;
  }
  lightTex.needsUpdate = true;
}

// ———————————————————— Shaders ————————————————————
export const U = {
  uLights: { value: lightTex }, uAmb: { value: 0.16 }, uI: { value: 2.2 },
  uExitPos: { value: new THREE.Vector3(0, 2.32, 0) }, uExitI: { value: 0.0 },   // the one signal light (red): position and strength
  uFogCol: { value: new THREE.Color(0.19, 0.16, 0.075) }, uFogD: { value: 0.032 }, uFogG: { value: 1 },
  uTime: { value: 0 },
};
const VS = `
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const COMMON = `
uniform sampler2D uLights; uniform float uAmb, uI, uExitI, uFogD, uFogG, uTime; uniform vec3 uExitPos, uFogCol;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 5; k++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// Light-grid lighting: the 5×5 surrounding lights (each approximated as a downward-facing area light), plus a "bounce light" that follows the local brightness
void lightAt(vec3 P, vec3 N, vec3 V, float shin, out vec3 dif, out vec3 spc, out vec3 amb){
  dif = vec3(0); spc = vec3(0); amb = vec3(0);
  float gi = floor((P.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), gj = floor((P.z - ${LOZ.toFixed(2)}) / ${LZ.toFixed(2)} + .5);
  for (int di = -${LR}; di <= ${LR}; di++) for (int dj = -${LR}; dj <= ${LR}; dj++) {
    float i = gi + float(di), j = gj + float(dj);
    vec4 L = texture2D(uLights, (vec2(i, j) + ${LOFF}.5) / ${LN}.);
    if (L.a < .5) continue;
    vec3 lp = vec3(i * ${LX.toFixed(2)} + ${LOX.toFixed(2)}, ${(H - 0.02).toFixed(2)}, j * ${LZ.toFixed(2)} + ${LOZ.toFixed(2)});
    vec3 d = lp - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    float emit = .3 + .7 * max(l.y, 0.);
    float ndl = max(dot(N, l), 0.);
    dif += L.rgb * ndl * emit / (d2 + .3);
    if (shin > 0.) { vec3 hv = normalize(l + V); spc += L.rgb * pow(max(dot(N, hv), 0.), shin) * emit / (d2 + .3); }
    vec2 dh = d.xz; amb += L.rgb / (dot(dh, dh) + 3.);
  }
  dif *= uI; spc *= uI; amb *= uAmb;
  // Red light from the exit sign
  if (uExitI > 0.) { vec3 d = uExitPos - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    dif += vec3(1., .08, .04) * uExitI * (max(dot(N, l), 0.) * .9 + .04) / (d2 + .15); }
}
vec3 fog(vec3 c, vec3 P){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD); return mix(c, uFogCol * uFogG, f); }
// Fog colour follows the local brightness: where the lights are dead the fog is dark too (only then is the silhouette "a hole in the light")
vec3 fogA(vec3 c, vec3 P, vec3 a){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD);
  float k = clamp(dot(a, vec3(.333)) / (.2 * uAmb / .16), .15, 1.25); return mix(c, uFogCol * uFogG * k, f); }
`;
function mat(frag, extraU = {}, defs = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...extraU }, vertexShader: VS, fragmentShader: COMMON + frag, defines: defs });
}

// Walls: wallpaper (world-space UVs chosen by normal) + fading differences between widths + water stains + skirting board
const WALL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  float u = abs(N.x) > .5 ? vW.z * sign(N.x) : -vW.x * sign(N.z);
  float roll = floor(u / .53);
  vec3 alb = texture2D(map, vec2(u / .53, vW.y / .53)).rgb;
  alb *= .92 + .12 * h21(vec2(roll, 3.1));                       // each wallpaper width fades by a different amount
  float st = fbm(vec2(u * .9, vW.y * 1.4) + 5.);               // large stains
  alb *= mix(vec3(1.), vec3(.82, .74, .55), smoothstep(.55, .78, st) * .8);
  float wmask = smoothstep(.45, .65, fbm(vec2(u * .23, 7.)));   // only some wall sections have water stains
  float wet = (fbm(vec2(u * .8, 3.)) * .5 + .05) * wmask;       // water stains at the foot of the wall (tide marks at varying heights)
  float tide = smoothstep(wet + .05, wet - .06, vW.y) * wmask;
  alb *= mix(vec3(1.), vec3(.74, .63, .42), tide * .55);
  alb *= 1. - .2 * smoothstep(.04, 0., abs(vW.y - wet)) * step(.15, wet);   // dark edge of the tide mark
  alb *= mix(vec3(1.), vec3(.86, .8, .62), smoothstep(${(H - 0.35).toFixed(2)}, ${H.toFixed(2)}, vW.y) * .6); // nicotine yellow below the ceiling
  // Lifting seams: a thin dark line at the width edge + a little light beside it
  float sx = fract(u / .53) * .53;
  alb *= 1. - .4 * smoothstep(.008, 0., sx) * step(.3, h21(vec2(roll, 7.)));
  alb *= 1. + .12 * smoothstep(.012, .004, abs(sx - .012)) * step(.3, h21(vec2(roll, 7.)));
  // On a few widths the seam lifts in the upper half: showing the whitish paper back (a triangle) + a shadow under it
  if (h21(vec2(roll, 11.)) > .93) {
    float y0 = ${(H - 0.3).toFixed(2)} - 1.1 * h21(vec2(roll, 13.)), k = clamp((vW.y - y0) / (${H.toFixed(2)} - y0), 0., 1.);
    float wpe = .075 * k * (vW.y > y0 ? 1. : 0.);
    float tri = step(sx, wpe);
    alb = mix(alb, vec3(.8, .75, .58), tri * .9);
    alb *= 1. - .4 * smoothstep(.025, 0., sx - wpe) * step(wpe, sx) * step(.001, wpe);
  }
  // Occasional small stains (very few)
  float sp = vn(vec2(u * 3.1, vW.y * 3.1) + 40.);
  alb *= 1. - .22 * smoothstep(.86, .93, sp) * step(.6, h21(vec2(floor(u / 2.), 9.)));
  // Skirting board
  if (vW.y < .1) alb = vec3(.30, .24, .15) * (.9 + .1 * vn(vec2(u * 30., 1.)));
  vec3 d, s, a; lightAt(vW + N * .02, N, V, 0., d, s, a);
  vec3 c = alb * (d + a);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Carpet: pile + damp, darkened patches (darker and shinier) + dirtier near the walls
const FLOOR_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, 1, 0); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = texture2D(map, vW.xz / .9).rgb;
  alb *= .9 + .2 * vn(vW.xz * 1.3);
  float damp = smoothstep(.5, .68, fbm(vW.xz * .45 + 3.));
  alb *= mix(1., .6, damp);
  alb = mix(alb, alb * vec3(.95, .9, .8), smoothstep(.6, .8, fbm(vW.xz * 1.1)) * .5);
  alb *= .88 + .24 * fbm(vW.xz * 7.);                                          // close-up pile mottling
  alb *= 1. - .16 * smoothstep(.64, .72, fbm(vW.xz * 2.3 + 11.));                 // small damp prints
  vec3 d, s, a; lightAt(vW, N, V, 22., d, s, a);
  vec3 c = alb * (d + a * .7) + s * (.012 + .09 * damp) * vec3(1., .95, .8);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Ceiling: mineral-fibre tiles + T-bar grid + yellow-brown water stains on a few tiles
const CEIL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, -1, 0); vec3 V = normalize(cameraPosition - vW);
  vec2 q = vec2((vW.x + .2) / 1.2, (vW.z - 1.2) / 1.2);
  vec3 alb = texture2D(map, q).rgb;
  vec2 tile = floor(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2));
  float hs = h21(tile);
  alb *= .95 + .08 * hs;
  vec2 f0 = fract(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2));
  bool inner = f0.x > .03 && f0.x < .97 && f0.y > .015 && f0.y < .985;
  float kind = h21(tile + 71.);
  bool missing = kind > .992 && inner, vent = kind > .972 && kind <= .992, yell = kind > .93 && kind <= .972;
  if (yell) alb *= mix(vec3(.93, .86, .7), vec3(.8, .68, .45), smoothstep(.2, .5, length(f0 - .5)));   // whole tile yellowed
  if (vent) { vec2 g = (f0 - .5) * vec2(1., 2.); float sq = step(max(abs(g.x), abs(g.y)), .38);          // return-air vent: square grille
    float slot = step(.5, fract(g.y * 11.)); alb = mix(alb, mix(vec3(.2, .19, .16), vec3(.78, .76, .7), slot), sq);
    alb *= 1. - .3 * sq * step(.34, max(abs(g.x), abs(g.y))); }
  if (hs > .93 && !vent && !missing) { vec2 f = fract(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2)) - .5; f.x *= .5;
    float r = length(f + (vec2(h21(tile + 3.), h21(tile + 5.)) - .5) * .3); float ring = smoothstep(.22, .19, r) * (.5 + .5 * smoothstep(.12, .2, r));
    alb *= mix(vec3(1.), vec3(.72, .58, .34), ring * .8); }
  vec3 d, s, a; lightAt(vW - vec3(0, .05, 0), N, V, 0., d, s, a);
  vec3 c = alb * (d * .55 + a * 1.05);
  if (missing) c = vec3(.012, .01, .008) * (1. + 2. * smoothstep(.3, .0, min(min(f0.x, 1. - f0.x), min(f0.y, 1. - f0.y) * 2.)));   // a tile missing: a black hole, with a tiny bit of light at the edge
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Fluorescent panels: emissive area = texture brightness × each light's own colour and brightness
const TROF_FS = `
uniform sampler2D map; uniform float uEmit;
void main(){
  vec2 cell = vec2(floor((vW.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), floor((vW.z - ${LOZ.toFixed(2)}) / ${LZ.toFixed(2)} + .5));
  vec4 L = texture2D(uLights, (cell + ${LOFF}.5) / ${LN}.);
  vec3 tx = texture2D(map, vUv).rgb;
  float glow = smoothstep(.75, .95, dot(tx, vec3(.33)));
  vec3 c = mix(tx * .25 * (L.rgb * .3 + .05), tx * L.rgb * uEmit, glow);
  gl_FragColor = vec4(fog(c, vW), 1.);
}`;
// Generic: diffuse objects with a texture or flat colour (notices, corkboard, door, sockets, shoes and trousers…)
const PAINT_FS = `
uniform sampler2D map; uniform vec3 color; uniform float useMap, shin, spec, emit;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  vec3 alb = color; if (useMap > .5) alb *= texture2D(map, vUv).rgb;
  vec3 d, s, a; lightAt(vW + N * .02, N, V, shin, d, s, a);
  vec3 c = alb * (d + a) + s * spec + alb * emit;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Silhouette: alpha test, takes almost no light (only a tiny bit), takes fog
const SIL_FS = `
uniform sampler2D map;
void main(){
  vec4 tx = texture2D(map, vUv); if (tx.a < .5) discard;
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec3 d, s, a; lightAt(vW + N * .05, N, V, 0., d, s, a);
  vec3 c = vec3(.012, .011, .009) * (d + a);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
export function silhouetteMat(map) { const m = mat(SIL_FS, { map: { value: map } }); m.side = THREE.DoubleSide; return m; }
export function paint(o = {}) {
  return mat(PAINT_FS, {
    map: { value: o.map || null }, color: { value: new THREE.Color(o.color ?? '#ffffff') }, useMap: { value: o.map ? 1 : 0 },
    shin: { value: o.shin ?? 0 }, spec: { value: o.spec ?? 0 }, emit: { value: o.emit ?? 0 },
  });
}

// ———————————————————— Geometry ————————————————————
function boxInto(pos, nor, uv, x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const ni = g.toNonIndexed();
  pos.push(...ni.attributes.position.array); nor.push(...ni.attributes.normal.array); uv.push(...ni.attributes.uv.array);
}
function merged(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function buildWorld(scene) {
  const T = { wall: TX.wallpaper(), carpet: TX.carpet(), ceil: TX.ceiling(), trof: TX.troffer() };
  // Walls + pillars + door lintels
  const P = [], N = [], UV = [];
  for (const w of WALLS) {
    if (w.a === 'x') boxInto(P, N, UV, w.s0, 0, w.c - WT / 2, w.s1, H, w.c + WT / 2);
    else boxInto(P, N, UV, w.c - WT / 2, 0, w.s0, w.c + WT / 2, H, w.s1);
  }
  for (const [x, z] of PILLARS) boxInto(P, N, UV, x - .24, 0, z - .24, x + .24, H, z + .24);
  const walls = new THREE.Mesh(merged(P, N, UV), mat(WALL_FS, { map: { value: T.wall } }));
  scene.add(walls);
  // Carpet / ceiling
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat(FLOOR_FS, { map: { value: T.carpet } }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -40); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat(CEIL_FS, { map: { value: T.ceil } }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -40); scene.add(ceil);
  // Light panels: merged into one mesh
  const tp = [], tn = [], tu = [];
  for (const L of LIGHTS) {
    const x0 = L.x - .3, x1 = L.x + .3, z0 = L.z - .6, z1 = L.z + .6, y = H - .004;
    tp.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1);
    for (let k = 0; k < 6; k++) tn.push(0, -1, 0);
    tu.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const trofMat = mat(TROF_FS, { map: { value: T.trof }, uEmit: { value: 5.0 } });
  const trof = new THREE.Mesh(merged(tp, tn, tu), trofMat); scene.add(trof);
  return { walls, floor, ceil, trof, trofMat, T };
}

// Props. A sheet of paper taped to a wall: at = [x, z] on the wall face, ry = rotation (Math.PI/2 faces +x), y = centre height.
export function sheet(scene, map, { at, ry, y = 1.42, w = .34, h = .46, tilt = 0 }) {
  const g = new THREE.Group(); g.position.set(at[0], 0, at[1]); g.rotation.y = ry;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paint({ map })); s.position.set(0, y, .002); s.rotation.z = tilt; g.add(s);
  for (const [px, py, r] of [[-w / 2 + .02, y + h / 2 - .02, .5], [w / 2 - .02, y + h / 2 - .015, -.4], [-w / 2 + .015, y - h / 2 + .02, -.5], [w / 2 - .01, y - h / 2 + .015, .6]]) {
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(.06, .02), paint({ color: '#d8c98a', spec: .02 })); tape.position.set(px, py, .004); tape.rotation.z = r; g.add(tape);
  }
  scene.add(g); g.face = s; return g;
}
// The one saturated signal: a lit sign (emissive high enough to cross the bloom threshold) that also lights the walls red via uExitPos/uExitI.
export function sign(scene, map, { at, ry, y = 2.34 }) {
  const g = new THREE.Group(); g.position.set(at[0], y, at[1]); g.rotation.y = ry;
  const box = new THREE.Mesh(new THREE.BoxGeometry(.38, .2, .07), paint({ color: '#d9d4c4' })); box.position.z = .035;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), paint({ map, color: '#ffffff', emit: 9 })); face.position.z = .0705;
  g.add(box, face); scene.add(g); g.face = face; return g;
}
