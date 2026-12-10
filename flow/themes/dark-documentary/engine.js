// Adapted from Lemo-Opuscar styles/dark-documentary/demo (MIT).
// Cut out of the film's main.js: the scan functions (two scans, beam, glow, trail, radial ping and its trail), the
// terrain's echo shader (contours, range rings, survey grid, ghost fronts) made into groundMat for any ground, the
// telescope's surface and line materials, the post chain (bloom, vignette, soft shoulder, static dither) and the
// overlay kit (scanWrite, spaced, quiet, leaderTag, the text colours). From scenes2.js: edges. The film's Parkes
// terrain and telescope, its Moon, globe and control room, the TV picture, the storm sky, wind, rain, timeline, voice,
// subtitles, score and end card are not here.
// Changed for flows: the scan direction D is a 3D vector (the film's was on the ground plane); the ping's centre C and
// its trail length are uniforms; anything a ping has passed counts as seen (the film only lit it); stars are a small
// point set revealed behind the beam by a screen-x mask (the film's sky was a full dome with the Milky Way); the post
// chain renders into its own canvas at a chosen size so the flow prints it and draws the words on top.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mulberry, clamp, eo } from '/core/lib.js';

// ------------------------------------------------------------------ the scan (one set of uniforms per space)
// S the scan front (along D), SP the previous scan behind it, BI the front's brightness, PR / PA the ping's radius and
// strength around C, PL the ping trail's length, RL the cold rim on the subject, WARM the one warm accent.
export function scanUniforms({ dir = [1, 0, 0], centre = [0, 0], light = [-.55, .62, .56], scale = 1 } = {}) {
  return {
    S: { value: -1e6 }, SP: { value: -1e6 }, D: { value: new THREE.Vector3(...dir).normalize() }, BI: { value: 1 },
    PR: { value: 0 }, PA: { value: 0 }, PL: { value: 60 * scale }, C: { value: new THREE.Vector2(...centre) },
    RL: { value: 0 }, WARM: { value: 0 }, AMB: { value: 1 }, K: { value: scale },
    L: { value: new THREE.Vector3(...light).normalize() }, camPos: { value: new THREE.Vector3() },
  };
}
const SCAN = /* glsl */`
  uniform float S, SP, BI, PR, PA, PL, RL, WARM, AMB, K; uniform vec3 D, L, camPos; uniform vec2 C;
  // two scans: the current one, and behind its front the previous one keeps ageing
  float scanD(vec3 wp){ float x = dot(wp, D); float d = S - x; return d > 0. ? d : SP - x; }
  float beamD(vec3 wp){ return S - dot(wp, D); }
  float beamF(float d, float w){ return exp(-(d*d)/(w*w)); }
  float glowF(float d, float len){ return d > 0. ? exp(-d/len) : 0.; }
  float pingF(vec3 wp, float w){ float r = length(wp.xz - C); float x = (r - PR) / w; return PA * exp(-x*x); }
  float pingTrail(vec3 wp){ float r = length(wp.xz - C); float x = PR - r; return x > 0. ? PA * exp(-x / PL) : 0.; }
  float seenF(vec3 wp){ return (scanD(wp) >= 0. || length(wp.xz - C) < PR) ? 1. : 0.; }
  const vec3 ECHO = vec3(0.70, 0.86, 1.0);
  const vec3 WARMC = vec3(0.95, 0.77, 0.55);
`;
const LINE_AA = `float lineAA(float v, float px){ float f = abs(fract(v - .5) - .5); return 1. - smoothstep(0., px, f / max(fwidth(v), 1e-5)); }`;

// Ground: near black, contour lines from height (every `contour` m), range rings round C (every `ring` m), a survey grid
// (every `grid` m) and ghost copies of the front (every `ghost` m), each lit by the beam, its glow, its slow trail and the ping.
export function groundMat(u, { contour = 1, ring = 25, grid = 10, ghost = 7, glow = 40, trail = 170, fog = 900 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 wp; varying vec3 nrm; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; nrm=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN + LINE_AA + /* glsl */`
      varying vec3 wp; varying vec3 nrm;
      void main(){
        vec3 n = normalize(nrm);
        float d = scanD(wp), db = beamD(wp);
        float dist = length(wp - camPos);
        float fw = fwidth(dot(wp, D));
        float beam = beamF(db, max(0.35 * K, fw * 0.9)) * BI;
        float halo = beamF(db, max(5. * K, fw * 3.)) * BI;
        float gl = glowF(d, ${glow.toFixed(1)}), tr = glowF(d, ${trail.toFixed(1)});
        float lam = clamp(dot(n, L), 0., 1.);
        float graze = pow(1. - clamp(n.y, 0., 1.), 0.6);
        float cont = lineAA(wp.y / ${contour.toFixed(2)}, 0.9) * (1. - smoothstep(0.35, 1.2, fwidth(wp.y / ${contour.toFixed(2)})));
        float rr = length(wp.xz - C);
        float ring = lineAA(rr / ${ring.toFixed(1)}, 1.0) * (1. - smoothstep(0.08, 0.5, fwidth(rr / ${ring.toFixed(1)})));
        float gr = lineAA(wp.x / ${grid.toFixed(1)}, 0.6) + lineAA(wp.z / ${grid.toFixed(1)}, 0.6);
        gr *= (1. - smoothstep(0.1, 0.6, fwidth(wp.x / ${grid.toFixed(1)}) + fwidth(wp.z / ${grid.toFixed(1)}))) * 0.35;
        float sv = dot(wp, D) / ${ghost.toFixed(1)};
        float gh = lineAA(sv, 0.8) * (1. - smoothstep(0.15, 0.7, fwidth(sv)));
        float pg = pingF(wp, max(4. * K, fw * 4.)), pt = pingTrail(wp);
        vec3 col = vec3(0.004, 0.005, 0.007) * (0.4 + lam) * AMB;
        col += ECHO * gh * glowF(d, ${(glow / 2).toFixed(1)}) * 0.35;
        col += ECHO * (0.05 + lam * 0.45 + graze * 0.35) * (beam * 1.6 + halo * 0.3 + gl * 0.38 + tr * 0.02 + pg * 0.5);
        col += vec3(1.0) * beam * 0.55;
        col += ECHO * cont * (beam * 0.5 + gl * 0.45 + tr * 0.10 + pg * 0.35 + pt * 0.12);
        col += ECHO * ring * (beam + gl * 0.7 + tr * 0.28 + pg * 1.2 + pt * 0.9) * 0.9;
        col += ECHO * gr * (gl * 0.10 + tr * 0.025 + pg * 0.25 + pt * 0.05);
        float f = 1. - exp(-dist / ${fog.toFixed(1)});
        col = mix(col, vec3(0.010, 0.012, 0.016) * AMB, f * 0.85);
        gl_FragColor = vec4(col * seenF(wp), 1.);   // black means not yet seen
      }`,
  });
}
// Surfaces of a structure: near black, lit only by the scan terms, with the cold rim (RL) and, with warm: true, the warm
// accent (WARM) for the one target. panel: [u, v] draws panel seams from the uv.
export function surfMat(u, { base = 0.03, gain = 1, panel = null, warm = false, glow = 25, trail = 140 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: `varying vec3 wp; varying vec3 nrm; varying vec2 vUv; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; nrm=normalize(mat3(modelMatrix)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN + LINE_AA + /* glsl */`
      varying vec3 wp; varying vec3 nrm; varying vec2 vUv;
      void main(){
        vec3 n = normalize(nrm); if (!gl_FrontFacing) n = -n;
        vec3 V = normalize(camPos - wp);
        float seen = seenF(wp);
        float d = scanD(wp), db = beamD(wp);
        float beam = beamF(db, 1.2 * K) * BI, halo = beamF(db, 8. * K) * BI;
        float gl = glowF(d, ${glow.toFixed(1)}), tr = glowF(d, ${trail.toFixed(1)});
        float pg = pingF(wp, 5. * K), pt = pingTrail(wp);
        float lam = clamp(dot(n, L), 0., 1.);
        float rim = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
        vec3 col = vec3(${base.toFixed(3)}) * (0.25 + lam) * 0.25 * AMB;
        col += ECHO * (0.08 + lam * 0.85 + rim * 0.35) * (beam * 1.4 + halo * 0.4 + gl * 0.55 + tr * 0.07 + pg * 0.6 + pt * 0.05) * ${gain.toFixed(2)};
        col += vec3(1.) * beam * 0.4;
        col += vec3(0.50, 0.70, 1.0) * rim * RL * 0.55;
        ${panel ? `float pl = max(lineAA(vUv.x * ${panel[0].toFixed(1)}, 0.8), lineAA(vUv.y * ${panel[1].toFixed(1)}, 0.8));
        col += ECHO * pl * (beam * 0.8 + gl * 0.45 + tr * 0.26 + pg * 0.5 + RL * 0.12) * 0.55;` : ''}
        ${warm ? `col += WARMC * WARM * (0.25 + 0.6 * lam + 1.1 * rim);` : ''}
        gl_FragColor = vec4(col * seen, 1.);
      }`,
  });
}
// Additive echo lines (edges, wireframes): bright on the beam, then a glow, a slow trail, the ping, and the rim level.
export function lineMat(u, k = 1, { warm = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SCAN + `varying vec3 wp; void main(){ float d = scanD(wp), db = beamD(wp);
      float a = (beamF(db, 1.5 * K) * 1.2 * BI + glowF(d, 30.) * 0.55 + glowF(d, 200.) * 0.24 + pingF(wp, 5. * K) * 0.8 + pingTrail(wp) * 0.1 + RL * 0.17) * seenF(wp);
      vec3 c = ECHO * a * ${k.toFixed(2)};
      ${warm ? 'c = mix(c, WARMC * (0.4 + a), WARM);' : ''}
      gl_FragColor = vec4(c, 1.); }`,
  });
}
// structure edges that follow the same scan
export const edges = (mesh, mat, thr = 25) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), mat); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.scale.copy(mesh.scale); mesh.parent.add(e); return e; };

// Stars that never flicker (≥ 1.5 px, below the bloom threshold), shown only left of skyX (clip-space x): the sky
// behind the beam. Keep the camera unrotated on a star shot, or move the stars with it.
export function stars(n = 1400, seed = 7, R = 3000) {
  const r = mulberry(seed), pos = new Float32Array(n * 3), mag = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const z = .04 + r() * .9, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    pos.set([Math.cos(a) * s * R, z * R, Math.sin(a) * s * R], i * 3); mag[i] = Math.pow(r(), 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { skyX: { value: -2 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float mag; varying float vm; varying float vx; void main(){ vm = mag; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); vx = gl_Position.x / gl_Position.w; gl_PointSize = 2.4 + mag * 2.4; }`,
    fragmentShader: `uniform float skyX, k; varying float vm; varying float vx; void main(){ vec2 q = gl_PointCoord - .5; float a = 1. - smoothstep(.36, .5, length(q)); a *= (1. - smoothstep(skyX - .12, skyX, vx)) * k;
      gl_FragColor = vec4(vec3(0.78, 0.84, 0.92) * (0.3 + 0.4 * vm) * a, 1.); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

// ------------------------------------------------------------------ the view: render, bloom, grade
// makeView(w, h) → { camera, frame(scene) → canvas, grade }. Bloom and the grade (vignette, soft shoulder, static dither)
// are the film's; w × h is the size it renders at (the flow scales the canvas into its frame).
export function makeView(w, h, { fov = 36, near = .5, far = 30000, bloom = [.5, .5, .6] } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(w, h, false); r.toneMapping = THREE.NoToneMapping;
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, near, far);
  const composer = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }));
  composer.setPixelRatio(1); composer.setSize(w, h);
  const pass = new RenderPass(new THREE.Scene(), camera); composer.addPass(pass);
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), ...bloom));
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, fade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float fade;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        vec2 q = vUv - .5; c *= 1. - dot(q, q) * 0.85;
        c = c / (1. + c * 0.25);
        c *= fade;
        c += (h(gl_FragCoord.xy) - .5) * (1.0 / 255.);
        gl_FragColor = vec4(max(c, 0.), 1.); }`,
  });
  composer.addPass(grade);
  return { camera, grade, canvas, frame(scene) { pass.scene = scene; composer.render(); return canvas; } };
}

// ------------------------------------------------------------------ the overlay kit (2D, on the flow canvas)
export const SANS = '"Noto Sans CJK KR", sans-serif', MONO = '"Noto Sans Mono CJK KR", monospace';
export const COL = { hi: [238, 242, 246], mid: [196, 206, 216], lo: [150, 162, 176], echo: [190, 220, 255], warm: [242, 196, 141], red: [255, 140, 120] };
export const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;
export function spaced(g, txt, x, y, sp) { for (const ch of txt) { g.fillText(ch, x, y); x += g.measureText(ch).width + sp; } return x; }
export function spacedW(g, txt, sp) { let w = 0; for (const ch of txt) w += g.measureText(ch).width + sp; return w - sp; }
export const project = (cam, v, W = 1920, H = 1080) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
// a soft dark patch behind a readout, on night frames only
export function quiet(g, x, y, w, h, a = 0.8) {
  if (a <= 0) return;
  const cx = x + w / 2, cy = y + h / 2; g.save(); g.translate(cx, cy); g.scale(w * 0.62, h * 0.75);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(0,0,0,${a.toFixed(3)})`); gr.addColorStop(0.6, `rgba(0,0,0,${(a * 0.8).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
}
// text written by a scanning bar: the clip grows left → right and a 1 px bright edge leads. k 0..1; returns the width.
// Registered with read() (when given) once fully written; edgeH is the type's cap height.
export function scanWrite(g, read, id, txt, x, y, font, sp, col, a, k, edgeH) {
  if (k <= 0) return 0;
  g.font = font; const w = spacedW(g, txt, sp);
  const xe = x - 4 + (w + 8) * eo(clamp(k));
  g.save(); g.beginPath(); g.rect(x - 6, y - edgeH * 1.25, xe - x + 6, edgeH * 1.75); g.clip();
  g.fillStyle = rgba(col, a); spaced(g, txt, x, y, sp); g.restore();
  if (k < 1) { const ea = Math.sin(Math.PI * clamp(k)) * 0.9; g.fillStyle = rgba([235, 245, 255], ea * Math.min(1, a * 1.3)); g.fillRect(xe, y - edgeH * 1.2, 1.2, edgeH * 1.6); }
  else if (read && a >= .9) read(id, txt, x, y - edgeH * 1.15, w, edgeH * 1.4);
  return w;
}
// a label beside its object: a dot on the point, a thin leader, the title written on by the scan, an optional sub line
export function leaderTag(g, read, id, k, [x, y], dx, dy, title, sub = null, { col = COL.hi, size = 30, subSize = 22, font = SANS, weight = 300, sp = 2 } = {}) {
  if (k <= 0) return;
  const lx = x + dx, ly = y + dy, kl = clamp(k * 2);
  g.save();
  g.strokeStyle = rgba(col, 0.6 * kl); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * kl, y + dy * kl); if (kl >= 1) g.lineTo(lx + (dx >= 0 ? 40 : -40), ly); g.stroke();
  g.fillStyle = rgba(col, 0.9 * kl); g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
  const f = `${weight} ${size}px ${font}`; g.font = f; const w = spacedW(g, title, sp);
  const tx = dx >= 0 ? lx + 48 : lx - 48 - w;
  scanWrite(g, read, id, title, tx, ly + size * .36, f, sp, col, 0.97, clamp(k * 2 - .4), size * .72);
  if (sub) { const fs = `300 ${subSize}px ${MONO}`; g.font = fs; const w2 = spacedW(g, sub, 1.4); scanWrite(g, null, null, sub, dx >= 0 ? tx : tx + w - w2, ly + size * .36 + subSize * 1.5, fs, 1.4, COL.mid, 0.92, clamp(k * 2 - .8), subSize * .72); }
  g.restore();
}
