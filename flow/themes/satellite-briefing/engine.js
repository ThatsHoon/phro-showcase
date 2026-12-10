// Satellite Briefing engine: imagery plates seen through one perspective camera, graded to an analyst's grey in a
// WebGL2 shader, and the same camera math in JS for the 2D mark layer (overlay.js).
// Adapted from Lemo-Opuscar styles/satellite-briefing/demo (engine.js; MIT). Changed here: the ground is a flat plate
// in the units of its main image (x right, y down), not a sphere in lat/lon, because a flow's material is the project's
// own captures, not georeferenced imagery. Kept: nested plates with feathered edges, a soft scan front with its swath
// that swaps a before plate for an after plate, the analyst grade (local contrast, shoulder, toned grey, a fifth of
// the chroma, with black and white points per flow), colour returning inside one region, the whip-pan blur and the vignette. Gone: the globe, its limb and
// atmosphere, the printed-map distance field and the water-growth map, which were the demo film's Aral Sea data.
// A claim plate (a plan, a mock, a promise) is the `a` plate of a pair marked `claim`: shown flat, ungraded, until
// the scan tears it away.

const D2R = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));

// Camera: look at ground point (x, y) from distance d (ground units), tilt (deg from straight down), heading
// (deg, the way the camera faces, clockwise from the plate's up), roll, vertical fov, and a lens shift (sx, sy)
// in frame pixels so the target can sit off centre. W, H: the frame the marks are drawn in.
export function makeCamera({ x, y, d, tilt = 0, heading = 0, roll = 0, fov = 30, sx = 0, sy = 0 }, W = 1920, H = 1080) {
  const T = [x, -y, 0], up = [0, 0, 1];
  const hd = heading * D2R, tl = tilt * D2R;
  const Hdir = [Math.sin(hd), Math.cos(hd), 0];
  const C = add(T, mul(add(mul(up, Math.cos(tl)), mul(Hdir, -Math.sin(tl))), d));
  const f = norm(sub(T, C));
  let u = norm(add(mul(Hdir, Math.cos(tl)), mul(up, Math.sin(tl))));
  u = norm(sub(u, mul(f, dot(u, f))));
  let r = norm(cross(f, u));
  if (roll) { const rr = roll * D2R; const r2 = add(mul(r, Math.cos(rr)), mul(u, Math.sin(rr))); u = norm(cross(r2, f)); r = r2; }
  const F = (H / 2) / Math.tan(fov * D2R / 2);
  return { C, f, u, r, F, W, H, sx, sy, d, tgt: { x, y } };
}

// ground -> frame. Returns [x, y, visible]
export function project(cam, x, y) {
  const q = sub([x, -y, 0], cam.C), z = dot(q, cam.f);
  return [cam.W / 2 + cam.sx + cam.F * dot(q, cam.r) / z, cam.H / 2 + cam.sy - cam.F * dot(q, cam.u) / z, z > 0];
}
// frame -> ground [x, y], or null above the horizon
export function unproject(cam, px, py) {
  const nx = (px - cam.W / 2 - cam.sx) / cam.F, ny = -(py - cam.H / 2 - cam.sy) / cam.F;
  const dir = norm(add(cam.f, add(mul(cam.r, nx), mul(cam.u, ny))));
  if (dir[2] >= -1e-6) return null;
  const k = -cam.C[2] / dir[2];
  return [cam.C[0] + dir[0] * k, -(cam.C[1] + dir[1] * k)];
}
// frame pixels per ground unit at the target (for a scale bar)
export const pxPerUnit = (cam) => cam.F / cam.d;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform vec2 uRes; uniform float uScale; uniform vec2 uShift; uniform float uF;
uniform vec3 uR, uU, uFw, uC;
uniform sampler2D t0, t1, t2, t3;            // base A, base B, detail A, detail B
uniform vec4 b0, b1, b2, b3;                 // their boxes on the ground (x0, y0, x1, y1)
uniform float aBase, aDet;                   // plate opacities
uniform float uScan0, uDir0, uGlow0, uClaim0; // base pair: scan front (ground y), +1 = downward, swath glow, A is a claim
uniform float uScan1, uDir1, uGlow1;          // detail pair
uniform float uGrey;                          // 0 true colour .. 1 analyst grey
uniform vec4 uColBox; uniform float uCol;     // colour returns inside this ground box
uniform float uExpo, uDetail, uClarity, uContrast, uDim;
uniform vec2 uLevels;                         // the plate's black and white points (luminance), before the grade
uniform vec2 uBlurVec; uniform float uBlur;
uniform vec3 uSpace;

float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
vec2 uvOf(vec4 b, vec2 g){ return (g - b.xy) / (b.zw - b.xy); }
float inside(vec2 uv, float f){ vec2 e = smoothstep(vec2(0.), vec2(f), uv) * smoothstep(vec2(0.), vec2(f), 1. - uv); return e.x * e.y; }
// true colour + a detail luminance (unsharp mask from blurrier mip levels)
vec4 samp(sampler2D t, vec2 uv){
  vec3 c = texture(t, uv).rgb;
  float l = lum(c);
  float m1 = lum(texture(t, uv, 1.6).rgb), m2 = lum(texture(t, uv, 4.0).rgb), m3 = lum(texture(t, uv, 6.5).rgb);
  float d = l + uDetail * (0.7 * (l - m1) + 0.45 * (m1 - m2));
  d = m3 + (d - m3) * (1. + uClarity);
  return vec4(c, d);
}
// analyst grey: luminance with local contrast, a shoulder below white, toned blue-black -> cool silver, a little chroma
vec3 grade(vec4 c){
  float d = clamp((c.a - uLevels.x) / (uLevels.y - uLevels.x), 0., 1.);
  d = (1. - exp(-1.9 * d)) / (1. - exp(-1.9));
  d = d * d * (3. - 2. * d) * .30 + d * .70;
  d = pow(d, 1.12);
  d = clamp((d - .5) * uContrast + .5, 0., 1.);
  vec3 grey = mix(vec3(.026, .036, .044), vec3(.63, .655, .665), d);
  return grey + (c.rgb - lum(c.rgb)) * 0.22;
}
vec3 shade(vec2 frag){
  vec2 n = (frag - uRes * .5 - uShift * vec2(1., -1.)) / uF;
  vec3 dir = normalize(uFw + n.x * uR + n.y * uU);
  if (dir.z > -1e-5) return uSpace;
  vec3 Q = uC + dir * (-uC.z / dir.z);
  vec2 g = vec2(Q.x, -Q.y);
  vec3 col = uSpace; float glow = 0.;
  float fw = max(fwidth(g.y), 1e-5);
  float cb = uCol * inside(uvOf(uColBox, g), .02);
  vec2 u0 = uvOf(b0, g); float w0 = inside(u0, .012) * aBase;
  if (w0 > 0.) {
    float s = uDir0 * (g.y - uScan0);                    // > 0: the front has not reached this point yet
    float k = smoothstep(-fw * 36., fw * 36., s);        // a soft scan front, no hard edge
    vec4 A = samp(t0, u0), B = samp(t1, uvOf(b1, g));
    vec3 a = mix(A.rgb, mix(grade(A), A.rgb, uClaim0), uGrey), b = mix(B.rgb, grade(B), uGrey * (1. - cb));
    col = mix(col, mix(b, a, k), w0);
    glow += uGlow0 * w0 * .10 * exp(-max(-s, 0.) / (fw * 70.)) * smoothstep(0., fw * 30., -s);   // the swath behind the front
  }
  vec2 u2 = uvOf(b2, g); float w2 = inside(u2, .04) * aDet;
  if (w2 > 0.) {
    float s = uDir1 * (g.y - uScan1);
    float k = smoothstep(-fw * 36., fw * 36., s);
    vec4 A = samp(t2, u2), B = samp(t3, uvOf(b3, g));
    vec3 a = mix(A.rgb, grade(A), uGrey), b = mix(B.rgb, grade(B), uGrey * (1. - cb));
    col = mix(col, mix(b, a, k), w2);
    glow += uGlow1 * w2 * .10 * exp(-max(-s, 0.) / (fw * 70.)) * smoothstep(0., fw * 30., -s);
  }
  return col + glow * vec3(.85, .92, 1.);
}
void main(){
  vec2 frag = gl_FragCoord.xy / uScale;          // frame coordinates, whatever the render size
  vec3 col;
  if (uBlur > .5) {                              // whip pan: average along the pan direction
    col = vec3(0.);
    for (int i = 0; i < 12; i++) { float k = (float(i) / 11. - .5) * uBlur; col += shade(frag + k * uBlurVec * vec2(1., -1.)); }
    col /= 12.;
  } else col = shade(frag);
  col *= uExpo;
  vec2 q = frag / uRes - .5; col *= 1. - .35 * dot(q, q) * 1.2;
  col *= (1. - uDim);
  o = vec4(max(col, 0.), 1.);
}`;

export class Plates {
  // canvas: a canvas of its own (not the flow's #c). Its size is the render size; draw() maps the frame onto it.
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!gl) throw new Error('WebGL2 not available');
    this.gl = gl; this.canvas = canvas;
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.p = p; gl.useProgram(p);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.U = {}; this.tex = {};
    for (let i = 0; i < 4; i++) gl.uniform1i(gl.getUniformLocation(p, 't' + i), i);
    const c = document.createElement('canvas'); c.width = c.height = 4;
    this.upload('blank', c);
  }
  u(name) { return this.U[name] ?? (this.U[name] = this.gl.getUniformLocation(this.p, name)); }
  // img: an Image from loadImage (a capture) or a canvas. Mipmapped: the grade reads local contrast from the mips.
  upload(name, img) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.tex[name] = t;
    return t;
  }
  // S: { cam, base, detail, grey, colour: { box, a }, levels, expo, detail, clarity, contrast, blur, blurVec, dim, space }
  // levels [black, white]: the luminance range of the captures that the grade spreads over 3..65 % grey. The demo
  // normalised its plates offline; a dark interface capture wants about [0, 0.45], a light one [0.3, 1].
  // base / detail are plate pairs { a, b, box, boxB, alpha, scan, dir, glow, claim } (a, b: names given to upload).
  // A pair shows `a` where the scan front has not passed and `b` where it has. scan is a ground y; dir +1 runs the
  // front downward (forward in time), -1 upward (a rewind). A pair with no scan shows `b` (the front passed long ago).
  draw(S) {
    const gl = this.gl, c = S.cam, cv = this.canvas;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(this.u('uRes'), c.W, c.H); gl.uniform1f(this.u('uScale'), cv.width / c.W);
    gl.uniform2f(this.u('uShift'), c.sx, c.sy); gl.uniform1f(this.u('uF'), c.F);
    gl.uniform3f(this.u('uR'), ...c.r); gl.uniform3f(this.u('uU'), ...c.u); gl.uniform3f(this.u('uFw'), ...c.f); gl.uniform3f(this.u('uC'), ...c.C);
    const bind = (i, name) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, (name && this.tex[name]) || this.tex.blank); };
    const B = S.base || {}, D = S.detail || {};
    bind(0, B.a); bind(1, B.b || B.a); bind(2, D.a); bind(3, D.b || D.a);
    const bb = (k, b) => gl.uniform4f(this.u(k), ...(b || [0, 0, 1, 1]));
    bb('b0', B.box); bb('b1', B.boxB || B.box); bb('b2', D.box); bb('b3', D.boxB || D.box);
    gl.uniform1f(this.u('aBase'), B.a ? (B.alpha ?? 1) : 0); gl.uniform1f(this.u('aDet'), D.a ? (D.alpha ?? 1) : 0);
    gl.uniform1f(this.u('uScan0'), B.scan ?? 1e9); gl.uniform1f(this.u('uDir0'), B.dir ?? 1); gl.uniform1f(this.u('uGlow0'), B.glow ?? 0); gl.uniform1f(this.u('uClaim0'), B.claim ? 1 : 0);
    gl.uniform1f(this.u('uScan1'), D.scan ?? 1e9); gl.uniform1f(this.u('uDir1'), D.dir ?? 1); gl.uniform1f(this.u('uGlow1'), D.glow ?? 0);
    gl.uniform1f(this.u('uGrey'), S.grey ?? 1);
    bb('uColBox', S.colour?.box); gl.uniform1f(this.u('uCol'), S.colour?.a ?? 0);
    gl.uniform1f(this.u('uExpo'), S.expo ?? 1); gl.uniform1f(this.u('uDetail'), S.detail ?? 0.8); gl.uniform1f(this.u('uClarity'), S.clarity ?? 0.4);
    gl.uniform1f(this.u('uContrast'), S.contrast ?? 1); gl.uniform2f(this.u('uLevels'), ...(S.levels || [0.05, 0.9])); gl.uniform1f(this.u('uDim'), S.dim ?? 0);
    gl.uniform1f(this.u('uBlur'), S.blur ?? 0); gl.uniform2f(this.u('uBlurVec'), ...(S.blurVec || [1, 0]));
    gl.uniform3f(this.u('uSpace'), ...(S.space || [0.012, 0.018, 0.024]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return cv;
  }
}
