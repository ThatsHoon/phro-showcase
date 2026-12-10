// Color-coded mechanism: the soft-cel + dye + section-hatching material, wedge cuts, the part registry, the orbit camera,
// meshing phases and the frame printer for a flow.
// Adapted from Lemo-Opuscar styles/precise-mechanism/demo (MIT). Cut out of film.js (PAL, VS/FS, cutSet, setWedge,
// dyeGroup, material, add, meshPhase, the contact shadow, camAt). Changed here: the watch, its physics, timeline, overlay,
// subtitles and sound are gone; cut sets are made on demand instead of a fixed A/B pair; the renderer draws into its own
// canvas and mechanism().print(g) runs the outline pass (outline.js) and copies the frame into the flow's 2D canvas.
// Units are millimetres, y up; parts lie in the XZ plane (gears.js slab()).
import * as THREE from 'three';
import { makeOutline } from './outline.js';
import { hull } from './gears.js';

export const TAU = Math.PI * 2, deg = d => d * Math.PI / 180;
// Ground, one neutral, three system hues in fixed roles, one accent, ink for words only.
export const PAL = {
  paper: '#F3F0EA', neutral: '#DDD8CF', ink: '#25282D', grey: '#7A756D', mid: '#8C867D',
  power: '#E6B94F', trans: '#79B09F', reg: '#8A97D4', accent: '#E8472A',
};
export const SYS = { frame: null, power: PAL.power, trans: PAL.trans, reg: PAL.reg };

const VS = `
  #include <clipping_planes_pars_vertex>
  varying vec3 vN; varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
const FS = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 colA, colB, Ld, O; uniform float R, cut;
  uniform vec4 P1, P2;
  uniform vec3 hatchU;
  varying vec3 vN; varying vec3 vW;
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d);
    float deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    vec3 c = mix(shade, col, lit);
    return mix(c, min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    #include <clipping_planes_fragment>
    float dd = distance(vW, O);
    float k = 1. - smoothstep(R - .05, R + .05, dd);
    float rim = smoothstep(R - .55, R - .04, dd) * k;
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .55);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) {
      if (cut > .5) {
        vec3 rd = normalize(vW - cameraPosition);
        float best = 1e9; vec3 hp = vW;
        for (int i = 0; i < 2; i++) {
          vec4 P = i == 0 ? P1 : P2; vec4 Q = i == 0 ? P2 : P1;
          float dn = dot(P.xyz, rd); if (abs(dn) < 1e-4) continue;
          float s = -(dot(P.xyz, cameraPosition) + P.w) / dn;
          vec3 p = cameraPosition + rd * s;
          if (s > 0. && dot(Q.xyz, p) + Q.w > -1e-3 && s < best) { best = s; hp = p; }
        }
        float u = length(hp.xz - hatchU.xz) + hp.y;
        float f = abs(fract(u / hatch) - .5);
        float line = 1. - smoothstep(.13, .21, f);
        vec3 base = mix(col, vec3(1.), .18);
        gl_FragColor = vec4(mix(base, col * .55, line * .85), 1.);
        return;
      }
      n = -n;
    }
    gl_FragColor = vec4(cel(col, dot(n, Ld)), 1.);
  }`.replace('uniform vec3 hatchU;', 'uniform vec3 hatchU; uniform float hatch;');

// A wedge cut: two planes through a vertical axis. Parts made with this cut are clipped inside the wedge and their
// back faces seen through it are drawn as hatched section faces (hatch spacing in world mm, so it never swims).
export function cutSet(hatch = .21) {
  const P1 = new THREE.Plane(), P2 = new THREE.Plane();
  const cs = { planes: [P1, P2], P1, P2, u: { P1: { value: new THREE.Vector4() }, P2: { value: new THREE.Vector4() }, hatchU: { value: new THREE.Vector3() }, hatch: { value: hatch } },
    nm: new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, clippingPlanes: [P1, P2], clipIntersection: true }) };
  setWedge(cs, [0, 0], 0, 0);
  return cs;
}
// Remove the wedge of opening `open` (radians) centred on world angle `centre` about the vertical axis at axis = [x, z].
export function setWedge(cs, axis, centre, open) {
  const { P1, P2, u } = cs;
  if (open < 1e-4) { P1.set(new THREE.Vector3(0, 1, 0), 1e4); P2.set(new THREE.Vector3(0, 1, 0), 1e4); }
  else {
    const a1 = centre - open / 2, a2 = centre + open / 2, c = new THREE.Vector3(axis[0], 0, axis[1]);
    P1.setFromNormalAndCoplanarPoint(new THREE.Vector3(-Math.cos(a1 + Math.PI / 2), 0, -Math.sin(a1 + Math.PI / 2)), c);
    P2.setFromNormalAndCoplanarPoint(new THREE.Vector3(-Math.cos(a2 - Math.PI / 2), 0, -Math.sin(a2 - Math.PI / 2)), c);
  }
  u.P1.value.set(P1.normal.x, P1.normal.y, P1.normal.z, P1.constant);
  u.P2.value.set(P2.normal.x, P2.normal.y, P2.normal.z, P2.constant);
  u.hatchU.value.set(axis[0], 0, axis[1]);
}

// Phase for wheel B so its teeth sit in the gaps of wheel A (A at angle wA). Angles are world angles about +y.
export function meshPhase(cA, zA, wA, cB, zB) {
  const lam = Math.atan2(cB[1] - cA[1], cB[0] - cA[0]), p = TAU / zA;
  let d = ((lam - wA) % p + p) % p; if (d > p / 2) d -= p;
  return lam + Math.PI - d * zA / zB + Math.PI / zB;
}
export const W2S = pts => pts.map(([x, z]) => [x, -z]);

// The machine: renderer, scene, part registry, dye groups, camera, outline pass.
// scale < 1 renders smaller and draws it up (software WebGL); the demo renders at 2x.
export function mechanism(W, H, o = {}) {
  THREE.ColorManagement.enabled = false;
  const s = o.scale ?? 1, w = Math.round(W * s), h = Math.round(H * s);
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.setClearColor(new THREE.Color(PAL.paper), 1); renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov ?? 20, W / H, 1, 1200);
  const root = new THREE.Group(); scene.add(root);
  const LIGHT = new THREE.Vector3(-0.55, 1.0, 0.45).normalize(), lightView = { value: new THREE.Vector3() };
  const parts = [], dyeU = {}, noCut = cutSet(), nMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  // a dye group shares colA (before), colB (after), the front's origin O and radius R (R < 0: not started; huge: done)
  const dye = (g, hexB, hexA = PAL.neutral) => {
    if (!dyeU[g]) dyeU[g] = { colA: { value: new THREE.Color(hexA) }, colB: { value: new THREE.Color(hexB || hexA) }, O: { value: new THREE.Vector3() }, R: { value: -1 } };
    return dyeU[g];
  };
  const material = (g, hexB, cs, hexA) => new THREE.ShaderMaterial({
    uniforms: { ...dye(g, hexB, hexA), Ld: lightView, cut: { value: cs ? 1 : 0 }, ...(cs ? cs.u : noCut.u) },
    vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, clipping: !!cs, clippingPlanes: cs ? cs.planes : null, clipIntersection: true,
  });
  const M = {
    renderer, scene, cam, root, parts, dyeU, canvas,
    // add(geometry, system, y, [x, z], rotY, { g: dye group (default the system), cut: a cutSet, hex: a fixed colour, parent })
    add(geo, sys, y = 0, xz = [0, 0], rotY = 0, op = {}) {
      const g = op.g || sys, m = new THREE.Mesh(geo, material(g, op.hex ?? SYS[sys], op.cut, op.hexA ?? op.hex));
      m.position.set(xz[0], y, xz[1]); m.rotation.y = rotY;
      m.userData = { sys, g, rot0: rotY, nm: op.cut ? op.cut.nm : nMat };
      (op.parent || root).add(m); parts.push(m); return m;
    },
    // dye(g).O.value.set(...) once, then set R from t: the colour spreads as a sphere from O with a pale wet edge
    dye,
    // one soft contact shadow under the base outline (pts in [x, z] mm), colour pass only (layer 1)
    shadow(pts, y) {
      const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
      const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, z0 = Math.min(...zs) - 8, z1 = Math.max(...zs) + 8, S = 8;
      const c = document.createElement('canvas'); c.width = (x1 - x0) * S; c.height = (z1 - z0) * S; const x = c.getContext('2d');
      x.filter = `blur(${1.6 * S}px)`; x.fillStyle = 'rgba(70,60,45,.20)';
      x.beginPath(); pts.forEach(([px, pz], i) => x[i ? 'lineTo' : 'moveTo']((px - x0 + .4) * S, (pz - z0 + .9) * S)); x.closePath(); x.fill();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.layers.set(1); scene.add(m); return m;
    },
    // orbit camera: elevation and azimuth in degrees, distance d, target [x, y, z]
    orbit(el, az, d, tgt) {
      const e = deg(el), a = deg(az);
      cam.position.set(tgt[0] + d * Math.cos(e) * Math.sin(a), tgt[1] + d * Math.sin(e), tgt[2] + d * Math.cos(e) * Math.cos(a));
      cam.lookAt(tgt[0], tgt[1], tgt[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      lightView.value.copy(LIGHT).transformDirection(cam.matrixWorldInverse);
    },
    // world point → frame pixel, for a leader's dot
    scr(p) { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; },
    print(g) { if (!M.post) M.post = makeOutline(renderer, scene, cam, w, h, PAL, parts); M.post.render(); g.drawImage(canvas, 0, 0, g.canvas.width, g.canvas.height); },
  };
  return M;
}
export { hull };

// A label in the style's own manner: a leader draws from a dot on the part, a dot in the system hue pops, the name slides in.
// Primary: name ink at `size`; when `back` is 1 it has stepped back to mid grey. p 0..1 is the draw-on. Registered once landed.
export function label(g, read, id, text, from, to, p, o = {}) {
  if (p <= 0) return;
  const { size = 40, hue = PAL.ink, back = 0, font = '"Noto Sans CJK KR"', note = '' } = o;
  const k1 = Math.min(1, p / .45), k2 = Math.max(0, (p - .35) / .65);
  g.save();
  g.strokeStyle = back ? PAL.mid : PAL.ink; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(from[0] + (to[0] - from[0]) * k1, from[1] + (to[1] - from[1]) * k1); g.stroke();
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(from[0], from[1], 4, 0, TAU); g.fill();
  if (k2 > 0) {
    const r = 9 * Math.min(1, k2 * 2.5);
    g.fillStyle = hue; g.beginPath(); g.arc(to[0], to[1], r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(37,40,45,.5)'; g.lineWidth = 1.4; g.stroke();
    const left = to[0] < from[0];
    g.font = `${back ? 500 : 700} ${size}px ${font}`; g.textBaseline = 'alphabetic'; g.textAlign = left ? 'right' : 'left';
    const tx = to[0] + (left ? -22 : 22) + (left ? 1 : -1) * 24 * (1 - Math.min(1, k2 * 1.6)), ty = to[1] + size * .36;
    g.save(); g.beginPath(); g.rect(left ? 0 : to[0] + 14, to[1] - size * 1.2, left ? to[0] - 14 : g.canvas.width, size * 2.6); g.clip();
    g.globalAlpha = Math.min(1, k2 * 1.6); g.fillStyle = back ? PAL.grey : PAL.ink; g.fillText(text, tx, ty);
    if (note) { g.font = `400 ${Math.round(size * .55)}px "DejaVu Sans Mono"`; g.fillStyle = PAL.grey; g.fillText(note, tx, ty + size * .9); }
    g.restore();
    if (k2 >= 1) { g.font = `${back ? 500 : 700} ${size}px ${font}`; const m = g.measureText(text); read(id, text, left ? tx - m.width : tx, ty - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); }
  }
  g.restore();
}
