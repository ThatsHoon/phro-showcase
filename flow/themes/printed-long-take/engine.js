// Adapted from Lemo-Opuscar styles/printed-long-take/demo (MIT).
// Cut out of the film's files: canvasTex, billboards, fillBoards, volcano (world.js); cut, mistAtlas, moonCanvas,
// sunCanvas (textures.js); carvedText, skyTypeCanvas (props.js); the print pass and the screen-box helpers (scene.js).
// The print pass lost only its subtitle layer (tSub). The film's valley, river, bridge, cranes, board, timeline, voice,
// subtitles and sound are not here. look.js beside this file is the film's materials file, unchanged.
// Added for flows: makePrinter (renders into its own canvas, printed into the flow's canvas), sunDir, skyPoint,
// toScreen, riverPlane (the along/across attribute waterMat needs), riverMask (for groundMat), ridge (a forest band of
// ink silhouettes), stab (the one red mark, drawn on the flow canvas) and plate (a plate of type in the sky, drawn on
// the flow canvas so its words are sharp and registered with read()).
import * as THREE from 'three';
import { mulberry, clamp } from '/core/lib.js';
import { C, U, GLSL_HASH, mtnMat } from './look.js';

export const INK = '#16171b', PAPER = '#ede5cd', RED = '#c4332b', YELLOW = '#dfa443';
export const FONT = `"Noto Serif CJK KR", "Noto Serif KR", serif`;
export const DEG = Math.PI / 180;

// ------------------------------------------------------------------ canvas sprites (textures.js)
// A short knife cut: blunt entry, tapered exit, a little wobble.
export function cut(g, x0, y0, x1, y1, w, R, col, taper = .85) {
  const n = 8, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len, wob = (R() - .5) * len * .04;
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i <= n; i++) {
    const s = i / n, ww = w * (1 - s * taper) * .5, b = Math.sin(s * Math.PI) * wob;
    g.lineTo(x0 + dx * s + nx * (ww + b), y0 + dy * s + ny * (ww + b));
  }
  for (let i = n; i >= 0; i--) {
    const s = i / n, ww = w * (1 - s * taper) * .5, b = Math.sin(s * Math.PI) * wob;
    g.lineTo(x0 + dx * s - nx * (ww - b), y0 + dy * s - ny * (ww - b));
  }
  g.fill();
}

// steam: 4 wisps, 1024×256 each, stacked: lens-shaped clusters of horizontal paper cuts.
export function mistAtlas() {
  const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H * 4;
  const g = c.getContext('2d');
  for (let v = 0; v < 4; v++) {
    const R = mulberry(880 + v * 29), oy = v * H;
    for (let y = 30; y < H - 30; y += 8 + R() * 8) {
      const s = (y - 30) / (H - 60), env = Math.pow(Math.sin(s * Math.PI), .7);
      const half = W * .46 * env * (.7 + R() * .3), cx = W / 2 + (R() - .5) * 120;
      let x = cx - half;
      while (x < cx + half) {
        const len = 40 + R() * 260, gap = 10 + R() * 90;
        if (R() < .7) {
          const x1 = Math.min(cx + half, x + len), wv = Math.sin(x * .01 + v) * 3;
          cut(g, x, oy + y + wv, x1, oy + y + wv + (R() - .5) * 4, 4 + R() * 8 * env, R, PAPER, .9);
        }
        x += len + gap;
      }
    }
  }
  return c;
}

export function moonCanvas(S = 1024) {
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), R = mulberry(77), m = S / 2;
  g.strokeStyle = PAPER; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const r = 210 + i * 70 + R() * 20, a0 = R() * 6, sw = Math.PI * (.7 + R() * .9);
    g.lineWidth = 4 - i * .6; g.beginPath();
    for (let s = 0; s <= 1; s += .01) { const a = a0 + sw * s, rr = r * (1 + Math.sin(s * 9 + i) * .012); g.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr * .96); }
    g.stroke();
  }
  g.fillStyle = PAPER; g.beginPath(); g.arc(m, m, 150, 0, Math.PI * 2); g.fill();
  g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.arc(m + 4, m - 2, 168, -1.2, 1.4); g.stroke();
  for (const [dx, dy, L] of [[-62, -48, 70], [-20, -20, 95], [-80, 8, 60], [-30, 38, 85], [-58, 66, 50]]) {
    const x = m + dx + (R() - .5) * 10, y = m + dy;
    cut(g, x, y, x + L, y + (R() - .5) * 4, 9, R, INK);
  }
  return c;
}
// The sun: a warm disc crossed by ink dashes, with carved rays fanning out above the horizon.
export function sunCanvas(S = 1024) {
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), R = mulberry(4401), m = S / 2;
  for (let i = 0; i < 56; i++) {
    const a = Math.PI + (i + .5) / 56 * Math.PI + (R() - .5) * .02;
    const r0 = 190 + R() * 30, r1 = 330 + R() * 170;
    cut(g, m + Math.cos(a) * r0, m + Math.sin(a) * r0, m + Math.cos(a) * r1, m + Math.sin(a) * r1, 5 + R() * 4, R, YELLOW);
  }
  g.strokeStyle = YELLOW; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.lineWidth = 4 - i; g.beginPath(); g.arc(m, m, 168 + i * 18, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); }
  g.fillStyle = YELLOW; g.beginPath(); g.arc(m, m, 150, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 6; i++) { const y = m - 110 + i * 34, w = Math.sqrt(Math.max(0, 150 * 150 - (y - m) ** 2)); cut(g, m - w * .8, y, m + w * .55, y + 2, 6, R, INK); }
  return c;
}

// ------------------------------------------------------------------ carved type (props.js)
// letters cut into an ink ground: paper face, a few knife nicks of ink across the strokes
export function carvedText(g, text, x, y, px, R, opts = {}) {
  g.font = `700 ${px}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = opts.align || 'left';
  g.fillStyle = opts.col || PAPER; g.fillText(text, x, y);
  if (opts.nicks !== false) {
    const w = g.measureText(text).width, x0 = opts.align === 'center' ? x - w / 2 : opts.align === 'right' ? x - w : x;
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < w / 18; i++) { const xx = x0 + R() * w, yy = y - R() * px * .8; cut(g, xx, yy, xx + 6 + R() * 14, yy + (R() - .5) * 2, 1.6, R, INK); }
    g.restore();
  }
  return g.measureText(text).width;
}
// plates of carved type for skyMat's tType1/2. lines: [{text, px, y, x}]; returns the canvas and each line's box in fractions
export function skyTypeCanvas(lines, W = 2400, H = 820) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = mulberry(4);
  const boxes = [];
  for (const L of lines) {
    const w = carvedText(g, L.text, L.x ?? 40, L.y, L.px, R, { nicks: true });
    boxes.push({ id: L.id, text: L.text, u0: (L.x ?? 40) / W, u1: ((L.x ?? 40) + w) / W, v0: (L.y - L.px * .92) / H, v1: (L.y + L.px * .22) / H });
  }
  return { c, boxes };
}

// ------------------------------------------------------------------ meshes (world.js)
export function canvasTex(c, mips = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = mips;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  return t;
}
// a stratovolcano: concave flanks cut into flat facets; crater > 0 truncates the summit into a rim
export function volcano(cx, cz, h, r, seed, crater = 0, mat = mtnMat) {
  const R = mulberry(seed), pos = [], n = 16;
  const prof = [[1, 0], [.62, .22], [.36, .5], [.17, .78], [.06 + crater * .14, .95 - crater * .1]];
  const rings = prof.map(([rf, hf], k) => {
    const a0 = R() * .4, ring = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * Math.PI * 2 + (R() - .5) * .12 * (k > 0);
      const rr = r * rf * (1 + (R() - .5) * .1), hh = h * hf * (1 + (R() - .5) * .04 * (k > 0));
      ring.push([cx + Math.cos(a) * rr, k ? hh : -4, cz + Math.sin(a) * rr * .7]);
    }
    return ring;
  });
  const apex = [cx, h * (crater ? .86 : 1), cz];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = rings[k], B = rings[k + 1];
    tri(A[i], B[j], A[j]); tri(A[i], B[i], B[j]);
  }
  const top = rings[rings.length - 1];
  for (let i = 0; i < n; i++) tri(top[i], apex, top[(i + 1) % n]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(g, mat);
}
// instanced billboards for billboardMat: fill with fillBoards(mesh, [[x, y, z, w, h, tile, rot]], cols, rows)
export function billboards(count, mat, pivotBottom) {
  const base = new THREE.PlaneGeometry(1, 1); if (pivotBottom) base.translate(0, .5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2));
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
  g.setAttribute('aRot', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
  g.instanceCount = count;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
export function fillBoards(mesh, list, cols, rows = 1) {
  const a = mesh.geometry.attributes;
  list.forEach(([x, y, z, w, h, v, rot = 0], i) => {
    a.aOff.array.set([x, y, z], i * 3); a.aSize.array.set([w, h], i * 2);
    a.aTile.array.set([(v % cols) / cols, (rows - 1 - Math.floor(v / cols)) / rows, 1 / cols, 1 / rows], i * 4); a.aRot.array[i] = rot;
  });
  mesh.geometry.instanceCount = list.length;
  for (const k in a) a[k].needsUpdate = true;
}

// ------------------------------------------------------------------ added for flows: water and ground
// A channel of open water for waterMat: centre(z) gives the channel's x, half its half-width, both in metres.
// aRiv.x is metres along the channel (toward -z), aRiv.y -1..1 across it.
export function riverPlane(centre, half, z0, z1, y = -.6, nz = 240) {
  const pos = [], riv = [], idx = [];
  for (let i = 0; i <= nz; i++) {
    const z = z0 + (z1 - z0) * i / nz, cx = centre(z), hw = half(z) * 1.25;
    for (const s of [-1, 1]) { pos.push(cx + s * hw, y, z); riv.push(-z, s * 1.25); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aRiv', new THREE.Float32BufferAttribute(riv, 2));
  g.setIndex(idx);
  return g;
}
// The mask groundMat cuts the water out of the snow with: returns [texture, rect] for groundMat(tex, rect).
export function riverMask(centre, half, rect, S = 1024) {
  const [x0, z0, w, h] = rect, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  const P = (x, z) => [(x - x0) / w * S, (z - z0) / h * S], L = [], Rr = [];
  for (let z = z0; z <= z0 + h; z += h / 400) { L.push(P(centre(z) - half(z), z)); Rr.push(P(centre(z) + half(z), z)); }
  g.fillStyle = '#fff'; g.beginPath(); [...L, ...Rr.reverse()].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
  const t = canvasTex(c, false); t.flipY = false;
  return [t, rect];
}
// A band of forest: ink pine silhouettes standing on a line at depth z (solid ink, as STYLE.md §3 wants forest bands).
export function ridge(x0, x1, z, hMin, hMax, seed, mat) {
  const R = mulberry(seed), pos = [];
  for (let x = x0; x < x1;) {
    const h = hMin + R() * (hMax - hMin), w = h * (.22 + R() * .12), zz = z + (R() - .5) * 30;
    pos.push(x - w, -2, zz, x + w, -2, zz, x, h, zz);
    x += w * (.7 + R() * .8);
  }
  pos.push(x0, -2, z + 18, x1, -2, z + 18, x1, hMin * .55, z + 18, x0, -2, z + 18, x1, hMin * .55, z + 18, x0, hMin * .55, z + 18);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(g, mat);   // give it a DoubleSide material: the triangles face both ways
}

// ------------------------------------------------------------------ added for flows: the sky and the screen
export const sunDir = (el, az = 0) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
// a point far along direction (az, el), measured as skyMat measures them (az 0 = -z, positive to +x)
export const skyPoint = (cam, az, el, d = 1000) => sunDir(el, az).multiplyScalar(d).add(cam.position);
export function toScreen(cam, v, w, h) {
  const p = v.clone().project(cam);
  return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, p.z];
}

// ------------------------------------------------------------------ the print pass (scene.js), rendered into its own canvas
// frame(scene, camera, { t, white, peel, fresh, under: [sceneB, cameraB] }) renders the world, then the print pass:
// paper fibre, ink mottling, the 12 Hz top blotches and flicker, a light vignette; white eats the picture in paper cuts
// (through the steam), peel lifts the sheet from the top-right corner onto `under`, fresh is ink not quite taken.
export function makePrinter(w, h) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rtA = new THREE.WebGLRenderTarget(w, h), rtB = new THREE.WebGLRenderTarget(w, h);
  const printMat = new THREE.ShaderMaterial({
    uniforms: {
      tA: { value: rtA.texture }, tB: { value: rtB.texture }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(w, h) },
      uPeel: { value: -1 }, uWhite: { value: 0 }, uFresh: { value: 0 }, uPaper: U.uPaper, uInk: U.uInk,
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader: GLSL_HASH + `
      uniform sampler2D tA, tB; uniform float uT, uPeel, uWhite, uFresh; uniform vec2 uRes; uniform vec3 uPaper, uInk; varying vec2 vUv;
      float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
      vec3 freshInk(vec3 c, vec2 uv, float amt){
        float dark = 1. - smoothstep(.2, .5, dot(c, vec3(.33)));
        float m = smoothstep(.6, .72, fbm(uv*vec2(260.,150.)+7.)) * amt;
        float sp = step(.82, h21(floor(uv*vec2(900.,500.))));
        return mix(c, uPaper*.9, dark*max(m*.8, sp*amt*.5));
      }
      void main(){
        vec2 uv = vUv;
        vec3 c = texture2D(tA, uv).rgb;
        if (uPeel >= 0.) {
          vec2 asp = vec2(uRes.x/uRes.y, 1.);
          vec2 p = uv*asp, corner = asp, D = normalize(-asp);
          float diag = length(asp), s = uPeel*(diag+.15);
          float d = dot(p - corner, D);
          vec3 under = freshInk(texture2D(tB, uv).rgb, uv, uFresh);
          if (d < s) {
            c = under * (1. - .4*smoothstep(.1, 0., s - d));
          } else if (d < 2.*s) {
            vec2 pm = p - 2.*(d - s)*D;
            vec2 um = pm/asp;
            if (um.x <= 1. && um.y <= 1. && um.x >= 0. && um.y >= 0.) {
              float k = (d - s)/max(s, 1e-3);
              vec3 ghost = texture2D(tA, vec2(1.-um.x, um.y)).rgb;
              vec3 back = mix(uPaper, ghost, .13) * (.8 + .26*smoothstep(0., .5, k) - .1*smoothstep(.5, 1., k));
              back *= 1. + (fbm(um*vec2(500.,300.))-.5)*.05;
              c = back;
              float e = min(min(um.x, um.y), min(1.-um.x, 1.-um.y));
              c = mix(uInk, c, smoothstep(.0, .0025, e));
            } else {
              c *= 1. - .3*smoothstep(.05, 0., d - 2.*s + .02);
            }
          }
        } else if (uFresh > 0.) {
          c = freshInk(c, uv, uFresh);
        }
        float lum = dot(c, vec3(.299,.587,.114));
        float dark = 1. - smoothstep(.18, .55, lum);
        float tf = floor(uT*12.)/12.;
        float fib = fbm(uv*vec2(700.,420.));
        c *= 1. + (fib-.5)*.06*(1.-dark);
        float mot = fbm(uv*vec2(46.,26.) + 3.);
        c += dark*(mot-.5)*.05;
        float b = fbm(vec2(uv.x*4.2 + tf*.06, uv.y*2.2 - tf*.02) + 11.);
        b = smoothstep(.5, .78, b) * smoothstep(.62, 1., uv.y);
        c += dark*b*.09;
        if (uWhite > 0.) {
          float row = floor(uv.y*120.), f = abs(fract(uv.y*120.)-.5);
          float r = h11(row*1.7), run = vn(vec2(uv.x*3. + r*20., row*.37));
          float w = smoothstep(.0, .25, uWhite*1.8 - r*.5 - run*.5 + (.5-f)*.3);
          c = mix(c, uPaper*(1. + (fib-.5)*.05), clamp(w, 0., 1.));
        }
        c *= 1. + (h11(tf*13.7)-.5)*.03;
        vec2 q = uv-.5; c *= 1. - dot(q,q)*.1;
        gl_FragColor = vec4(c, 1.);
      }`,
    depthTest: false, depthWrite: false,
  });
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), printMat));
  return {
    canvas, renderer, printMat,
    frame(scene, camera, { t = 0, white = 0, peel = -1, fresh = 0, under = null } = {}) {
      renderer.setRenderTarget(rtA); renderer.render(scene, camera);
      if (under && peel >= 0) { renderer.setRenderTarget(rtB); renderer.render(under[0], under[1]); }
      printMat.uniforms.uT.value = t; printMat.uniforms.uWhite.value = white;
      printMat.uniforms.uPeel.value = under ? peel : -1; printMat.uniforms.uFresh.value = fresh;
      renderer.setRenderTarget(null); renderer.render(postScene, postCam);
      return canvas;
    },
  };
}

// ------------------------------------------------------------------ added for flows: marks on the flow canvas
// The one red: a flat round stab with a thin paper ring where it sits on ink, never under minPx across.
export function stab(g, x, y, r, minPx = 7) {
  r = Math.max(r, minPx / 2);
  g.save();
  g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, r * 1.45, 0, Math.PI * 2); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
}
// A plate of type in the sky: an ink block cleared out of the sky with a ragged knife edge, paper letters cut left to
// right as amt goes 0 → 1, taken back right to left as amt goes 1 → 2. (x, y) is the plate's top-left on screen (put
// it there through skyPoint + toScreen so it rides with the sky). Registered with read() only while fully cut.
export function plate(g, read, id, text, x, y, px, amt, seed = 1) {
  if (amt <= 0 || amt >= 2) return null;
  g.save();
  g.font = `700 ${px}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const tw = g.measureText(text).width, padX = px * .42, padY = px * .3, W = tw + padX * 2, H = px * 1.12 + padY * 2;
  const from = amt <= 1 ? 0 : amt - 1, to = amt <= 1 ? amt : 1;    // the part of the plate's width that is cut
  const R = mulberry(seed * 977 + 13), rag = () => (R() - .5) * px * .08;
  g.beginPath();
  const n = 18;
  for (let i = 0; i <= n; i++) g.lineTo(x + W * (from + (to - from) * i / n), y + rag());
  for (let i = 0; i <= 4; i++) g.lineTo(x + W * to + rag(), y + H * i / 4);
  for (let i = n; i >= 0; i--) g.lineTo(x + W * (from + (to - from) * i / n), y + H + rag());
  for (let i = 4; i >= 0; i--) g.lineTo(x + W * from + rag(), y + H * i / 4);
  g.closePath(); g.fillStyle = INK; g.fill();
  g.clip();
  const bx = x + padX, by = y + padY + px * .92;
  carvedText(g, text, bx, by, px, mulberry(seed), { nicks: true });
  g.restore();
  if (amt >= 1 && amt < 1.02) read(id, text, bx, by - px * .92, tw, px * 1.12);
  return { x, y, w: W, h: H };
}
export { C, U, clamp };
