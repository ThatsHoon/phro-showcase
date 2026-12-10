// Adapted from Lemo-Opuscar styles/flow-field/demo (MIT): chartgl.js and the chart parts of film.js.
// Changed for the theme: the demo printed ETOPO1 height grids in longitude and latitude, which are not in the library
// clone. Here the ground is one height grid in world units that the flow builds in code (makeGrid), the coast is
// traced from that grid, and the vector layers, haze, paper fibre and vignette are cut out of the film file.
// The WebGL pass is the demo's: every pixel's camera ray meets the ground plane and the chart is printed there
// (paper, sea tint, umber land with hill shading and world-anchored hatching that blends between octaves).

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const PAPER = [236, 224, 196];

// ---- the height grid ------------------------------------------------------------------------------------------
/** makeGrid(x0, y0, x1, y1, cell, h): heights in metres from h(x, y); above 0 is land. */
export function makeGrid(x0, y0, x1, y1, cell, h) {
  const nx = Math.round((x1 - x0) / cell) + 1, ny = Math.round((y1 - y0) / cell) + 1, z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = h(x0 + i * cell, y0 + j * cell);
  return { x0, y0, d: cell, nx, ny, z };
}
export function heightAt(G, x, y) {
  const fx = clamp((x - G.x0) / G.d, 0, G.nx - 1.001), fy = clamp((y - G.y0) / G.d, 0, G.ny - 1.001), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * G.nx + i;
  return (G.z[k] * (1 - u) + G.z[k + 1] * u) * (1 - v) + (G.z[k + G.nx] * (1 - u) + G.z[k + G.nx + 1] * u) * v;
}
const SL = [0, 0, 0];
/** [height, dh/dx, dh/dy] in metres per world unit, smoothed over two cells. Over water the slope is left at 0. */
export function slopeAt(G, x, y) {
  const fx = clamp((x - G.x0) / G.d, 0, G.nx - 1.001), fy = clamp((y - G.y0) / G.d, 0, G.ny - 1.001), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * G.nx + i, n = G.nx;
  const bl = (a) => (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v;
  SL[0] = bl(G.z); SL[1] = SL[2] = 0;
  if (SL[0] <= 0) return SL;
  if (!G.gx) {   // slope grids, built on first use
    G.gx = new Float32Array(G.z.length); G.gy = new Float32Array(G.z.length);
    const at = (a, b) => G.z[clamp(b, 0, G.ny - 1) * n + clamp(a, 0, n - 1)];
    for (let b = 0; b < G.ny; b++) for (let a = 0; a < n; a++) { G.gx[b * n + a] = (at(a + 2, b) - at(a - 2, b)) / (4 * G.d); G.gy[b * n + a] = (at(a, b + 2) - at(a, b - 2)) / (4 * G.d); }
  }
  SL[1] = bl(G.gx); SL[2] = bl(G.gy);
  return SL;
}
/** Smooth seeded hills, -1..1, for a made-up world: hills(seed)(x, y). Feed it scaled coordinates. */
export function hills(seed = 1) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  return (x, y) => (vn(x, y) * 0.55 + vn(x * 2.1 + 9, y * 2.1 + 3) * 0.28 + vn(x * 4.3 + 1, y * 4.3 + 7) * 0.17) * 2 - 1;
}
/** Line segments [x0, y0, x1, y1, ...] where the grid crosses `level` (marching squares): the coast at 0, relief above. */
export function contour(G, level = 0) {
  const out = [], z = G.z, nx = G.nx;
  const cut = (xa, ya, a, xb, yb, b) => { const u = (level - a) / (b - a); return [xa + (xb - xa) * u, ya + (yb - ya) * u]; };
  for (let j = 0; j < G.ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = z[j * nx + i], b = z[j * nx + i + 1], c = z[(j + 1) * nx + i + 1], d = z[(j + 1) * nx + i];
    const code = (a > level) | (b > level) << 1 | (c > level) << 2 | (d > level) << 3;
    if (code === 0 || code === 15) continue;
    const x = G.x0 + i * G.d, y = G.y0 + j * G.d, x1 = x + G.d, y1 = y + G.d;
    const E = [() => cut(x, y, a, x1, y, b), () => cut(x1, y, b, x1, y1, c), () => cut(x, y1, d, x1, y1, c), () => cut(x, y, a, x, y1, d)];
    const pairs = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]] }[code];
    for (const [p, q] of pairs) out.push(...E[p](), ...E[q]());
  }
  return Float32Array.from(out);
}

// ---- the printed ground (WebGL2) ------------------------------------------------------------------------------
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec3 uC, uR, uU, uF; uniform float uFoc; uniform vec2 uRes;
uniform highp sampler2D uD;
uniform vec4 uG;            // x0, y0, cell, unused
uniform vec2 uN;            // nx, ny
uniform float uLandK, uDim, uSS;
uniform vec4 uFocus;        // x, y, radius, strength: paper lifts outside the focus
out vec4 o;
float height(vec2 P){
  vec2 f = clamp((P - uG.xy) / uG.z, vec2(0.), uN - 1.001);
  ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i);
  float a = texelFetch(uD, i, 0).r, b = texelFetch(uD, i + ivec2(1, 0), 0).r, c = texelFetch(uD, i + ivec2(0, 1), 0).r, d = texelFetch(uD, i + ivec2(1, 1), 0).r;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// world-anchored line pattern with LOD: lines about px pixels apart, blended across octaves
float hatch(vec2 P, vec2 dir, float pk, float px, float wpx){
  float l = log2(max(1e-6, pk * px)), l0 = floor(l), k = fract(l);
  float r = 0.;
  for (int j = 0; j < 2; j++){
    float sp = exp2(l0 + float(j)); float s = dot(P, dir) / sp;
    float d = abs(fract(s) - 0.5) * sp / pk;
    float a = 1. - smoothstep(wpx * 0.5, wpx * 0.5 + 0.9, d);
    r += a * (j == 0 ? 1. - k : k);
  }
  return r;
}
void main(){
  vec2 fc = gl_FragCoord.xy / uSS;
  vec3 d = normalize(uF * uFoc + uR * (fc.x - uRes.x * .5) + uU * (fc.y - uRes.y * .5));
  float t = -uC.z / min(d.z, -1e-4);
  vec2 P = (uC + t * d).xy;
  float pk = t / uFoc;                                         // world units per pixel
  float h = height(P);
  float e = max(0.35 * pk, uG.z * 1.2);
  float hx = height(P + vec2(e, 0.)) - height(P - vec2(e, 0.)), hy = height(P + vec2(0., e)) - height(P - vec2(0., e));
  vec2 grad = vec2(hx, hy) / (2. * e * 1000.);
  float fw = max(1e-3, length(vec2(dFdx(h), dFdy(h))));
  float land = smoothstep(-0.8, 0.8, h / fw);
  float mott = vn(P / 180.) * .6 + vn(P / 47.) * .3 + vn(P / 13.) * .1;
  vec3 paper = vec3(0.925, 0.858, 0.722) + (mott - 0.5) * 0.035;
  float dep = clamp(-h / 4500., 0., 1.);
  vec3 sea = mix(paper, vec3(0.80, 0.80, 0.72), 0.55 * smoothstep(0.0, 1.0, dep));
  float shelf = 1. - smoothstep(0., 120., -h);
  sea = mix(sea, vec3(0.79, 0.81, 0.76), 0.35 * shelf);
  float sl = length(grad);
  vec3 n = normalize(vec3(-grad * 6., 1.));
  float shade = dot(n, normalize(vec3(-0.6, 0.55, 0.6)));
  vec3 lc = vec3(0.885, 0.80, 0.635) * mix(0.88, 1.05, smoothstep(0.25, 0.95, shade));
  lc = mix(lc, vec3(0.74, 0.62, 0.45), smoothstep(150., 900., h) * 0.35);
  float hk = hatch(P, normalize(vec2(1., 1.)), pk, 5.0, 0.9) * (0.25 + 0.6 * smoothstep(0.005, 0.06, sl));
  lc = mix(lc, vec3(0.38, 0.29, 0.22), hk * 0.30 * uLandK);
  vec3 col = mix(sea, lc, land);
  float fd = length(P - uFocus.xy) / max(1., uFocus.z);
  col = mix(col, vec3(0.93, 0.875, 0.75), uFocus.w * smoothstep(0.6, 1.4, fd));
  col *= 1. - uDim;
  o = vec4(col, 1.);
}`;

/**
 * makeGround(W, H, grid, scale) -> { canvas, draw(cam, { landK, dim, focus: [x, y, radius, strength] }) }.
 * scale < 1 renders the pass smaller (the render browser draws WebGL in software); print it with
 * g.drawImage(ground.canvas, 0, 0, W, H).
 */
export function makeGround(W, H, G, scale = 1) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL2 is required');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, G.nx, G.ny, 0, gl.RED, gl.FLOAT, G.z);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U('uD'), 0); gl.uniform4f(U('uG'), G.x0, G.y0, G.d, 0); gl.uniform2f(U('uN'), G.nx, G.ny); gl.uniform2f(U('uRes'), W, H); gl.uniform1f(U('uSS'), scale);
  gl.viewport(0, 0, cv.width, cv.height);
  return {
    canvas: cv,
    draw(cam, o = {}) {
      gl.uniform3f(U('uC'), ...cam.C); gl.uniform3f(U('uR'), ...cam.R); gl.uniform3f(U('uU'), ...cam.U); gl.uniform3f(U('uF'), ...cam.F);
      gl.uniform1f(U('uFoc'), cam.foc); gl.uniform1f(U('uLandK'), o.landK ?? 1); gl.uniform1f(U('uDim'), o.dim ?? 0);
      const f = o.focus || [0, 0, 1e5, 0]; gl.uniform4f(U('uFocus'), f[0], f[1], f[2], f[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
    }
  };
}

// ---- vector layers, projected each frame ----------------------------------------------------------------------
function segs(g, cam, S) {
  g.beginPath();
  for (let i = 0; i < S.length; i += 4) { const a = cam.project(S[i], S[i + 1], 0), b = cam.project(S[i + 2], S[i + 3], 0); if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } }
}
/** The coast as engraved charts print it: a soft wide line under a fine dark one. S from contour(grid, 0). */
export function coast(g, cam, S) {
  g.save(); g.lineCap = 'round'; segs(g, cam, S);
  g.strokeStyle = 'rgba(52,62,70,0.22)'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(32,30,30,0.86)'; g.lineWidth = clamp(1 + cam.ppkRef * 0.6, 1.1, 2.2); g.stroke(); g.restore();
}
/** A relief or depth contour: fine, brown on land, dotted grey-blue under water. */
export function relief(g, cam, S, sea = false) {
  g.save(); segs(g, cam, S);
  if (sea) g.setLineDash([1.2, 3.2]);
  g.strokeStyle = sea ? 'rgba(64,84,92,0.34)' : 'rgba(92,66,44,0.32)'; g.lineWidth = sea ? 0.9 : 0.8; g.stroke(); g.restore();
}
/** A graticule of world-unit squares; every fifth line a little heavier. */
export function graticule(g, cam, step) {
  const fp = cam.footprint();
  g.save();
  for (const heavy of [false, true]) {
    g.beginPath();
    for (let n = Math.ceil(fp.x0 / step); n * step <= fp.x1; n++) if ((n % 5 === 0) === heavy) for (let k = 0; k < 24; k++) {
      const a = cam.project(n * step, fp.y0 + (fp.y1 - fp.y0) * k / 24, 0), b = cam.project(n * step, fp.y0 + (fp.y1 - fp.y0) * (k + 1) / 24, 0); if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } }
    for (let n = Math.ceil(fp.y0 / step); n * step <= fp.y1; n++) if ((n % 5 === 0) === heavy) for (let k = 0; k < 24; k++) {
      const a = cam.project(fp.x0 + (fp.x1 - fp.x0) * k / 24, n * step, 0), b = cam.project(fp.x0 + (fp.x1 - fp.x0) * (k + 1) / 24, n * step, 0); if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } }
    g.strokeStyle = heavy ? 'rgba(70,64,58,0.30)' : 'rgba(70,64,58,0.16)'; g.lineWidth = heavy ? 1.1 : 0.8; g.stroke();
  }
  g.restore();
}
/** Far haze: on a low camera the ground fades into paper before the horizon. Draw after the lines. */
export function haze(g, cam) {
  const y0 = cam.rowAt(cam.dist * 2.0), y1 = cam.rowAt(cam.dist * 3.6);
  if (y1 <= 1) return;
  const top = Math.min(y1, y0 - 1), hz = g.createLinearGradient(0, top, 0, y0), c = PAPER.join(',');
  hz.addColorStop(0, `rgba(${c},1)`); hz.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = hz; g.fillRect(0, 0, cam.W, y0); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, cam.W, top);
}

// ---- paper, in screen space -----------------------------------------------------------------------------------
/** makeFibre(W, H): the paper's fibre, built once. finish(g, fibre) lays it over the frame with the vignette; draw last. */
export function makeFibre(W, H, seed = 3) {
  let a = seed; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const fg = cv.getContext('2d'), im = fg.createImageData(W, H), d = im.data;
  const NN = 256, NT = new Float32Array(NN * NN); for (let i = 0; i < NT.length; i++) NT[i] = r();
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, p = NT[(yi & 255) * NN + (xi & 255)], q = NT[(yi & 255) * NN + ((xi + 1) & 255)], c = NT[((yi + 1) & 255) * NN + (xi & 255)], e = NT[((yi + 1) & 255) * NN + ((xi + 1) & 255)], u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return p + (q - p) * u + (c - p) * v + (p - q - c + e) * u * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n = (vn(x * 0.012, y * 0.012) - 0.5) * 18 + (vn(x * 0.35, y * 0.05) - 0.5) * 12 + (r() - 0.5) * 12;
    d[i] = d[i + 1] = d[i + 2] = clamp(128 + n, 0, 255); d[i + 3] = 255;
  }
  fg.putImageData(im, 0, 0);
  return cv;
}
export function finish(g, fibre) {
  const W = fibre.width, H = fibre.height;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.7; g.drawImage(fibre, 0, 0); g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply';
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.11); vg.addColorStop(0, 'rgba(255,255,255,1)'); vg.addColorStop(1, 'rgba(206,188,160,1)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
}
