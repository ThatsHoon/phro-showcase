// Archive light table engine.
// Adapted from Lemo-Opuscar styles/archive-lighttable/demo (MIT). The demo keeps its helpers, its shader and the film
// in one file (film.js); this file cuts out the reusable parts: the world/camera functions, the loupe state, the
// WebGL2 table shader (light table, backlit paper, glass negative, loupe with pincushion and colour fringe, rim, skirt,
// develop front, grain) and the overlay marks. Left out: the Wright telegram and plates, their line boxes, the
// photograph-space parallax (it needs matted layers cut by the demo's Python prep), subtitles, index, end card.
// Changes: items are any images (a flow's own captures) packed into one atlas, so the shader takes up to 4 items and
// 4 lit bands; the picture renders at `scale` of the frame (2/3 by default) and is printed into the 2D canvas.
import { clamp, seg, ss, eo, monotone } from '/core/lib.js';

export const PAL = { table: '#F7F9FB', ink: '#15171A', signal: '#FF5A1F', paper: 'rgba(250,250,247,0.97)', plate: 'rgba(14,15,17,0.74)' };
export const setSignal = (hex) => { PAL.signal = hex; };
export const FONT = { mono: '"Noto Sans Mono"', sans: '"Noto Sans CJK KR"', serif: '"Noto Serif CJK KR"' };

// ---------- world ----------
export const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };
const RAD = Math.PI / 180;
/** item texture px -> world. An item is { c: [x, y], r: degrees, k: world units per texture px, size: [w, h] }. */
export const toW = (it, p) => { const o = rot([(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k], it.r * RAD); return [it.c[0] + o[0], it.c[1] + o[1]]; };
export const toT = (it, w) => { const o = rot([w[0] - it.c[0], w[1] - it.c[1]], -it.r * RAD); return [o[0] / it.k + it.size[0] / 2, o[1] / it.k + it.size[1] / 2]; };

/** Camera from keys [t, [cx, cy], zoom, rollDeg]: monotone curves, zoom in log space. Returns t => { c, z, th }. */
export function camera(keys) {
  const cx = monotone(keys.map(k => [k[0], k[1][0]])), cy = monotone(keys.map(k => [k[0], k[1][1]]));
  const lz = monotone(keys.map(k => [k[0], Math.log(k[2])])), r = monotone(keys.map(k => [k[0], k[3]]));
  return t => ({ c: [cx(t), cy(t)], z: Math.exp(lz(t)), th: r(t) * RAD });
}
export const track2 = keys => { const x = monotone(keys.map(k => [k[0], k[1][0]])), y = monotone(keys.map(k => [k[0], k[1][1]])); return t => [x(t), y(t)]; };

let FW = 1920, FH = 1080;
/** world -> frame px */
export function w2s(w, cam) { const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th); return [FW / 2 + d[0], FH / 2 + d[1]]; }

// ---------- the loupe ----------
export const MAG = 2.5;
/**
 * The loupe for one dive. d = { lw: world point it lands on, R: lens radius in world units, tDrop, tLift,
 * S: [[t, px per world unit], ...], C: [[t, [x, y]], ...] (the view inside), k: t => pincushion (0.16 at rest) }.
 * Inside tracks start and end at the physical loupe (S = zoom x 2.5, centre = lw). Returns a function (t, cam) => lens.
 */
export function loupe(d, cam) {
  const S = monotone([[d.tDrop, cam(d.tDrop).z * MAG], ...d.S, [d.tLift, cam(d.tLift).z * MAG]]);
  const C = track2([[d.tDrop, d.lw], ...d.C, [d.tLift, d.lw]]);
  return (t) => {
    const cm = cam(t);
    if (t < d.tDrop - 0.4 || t > d.tLift + 0.4) return { on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0], k: 0.16, cam: cm };
    const inn = seg(t, d.tDrop - 0.4, d.tDrop), out = seg(t, d.tLift, d.tLift + 0.4);
    const lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    const tt = clamp(t, d.tDrop, d.tLift);
    let s = S(tt);
    if (t < d.tDrop || t > d.tLift) s = cm.z * MAG * lift;
    return { on: 1, A: eo(inn) * (1 - ss(out)), lift, ls: w2s(d.lw, cm), R: d.R * cm.z * lift, S: s, ic: C(tt), k: d.k ? d.k(t) : 0.16, cam: cm };
  };
}
/** a world point seen inside the lens -> frame px (marks drawn on what the lens shows) */
export function int2s(w, lens) {
  const q = [(w[0] - lens.ic[0]) * lens.S, (w[1] - lens.ic[1]) * lens.S], r = rot(q, lens.cam.th);
  return [lens.ls[0] + r[0], lens.ls[1] + r[1]];
}

// ---------- the shader ----------
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D tA; uniform vec2 uAtlas;
uniform int uN; uniform vec4 uIt[4]; uniform vec2 uSz[4]; uniform vec4 uUV[4]; uniform float uKind[4]; uniform vec2 uLv[4]; uniform float uDim[4];
uniform vec4 uB[4]; uniform vec2 uBi[4];
uniform vec2 uRes, uFrame; uniform float uScale; uniform vec4 uPanel;
uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift;
uniform vec2 uIntC; uniform float uS, uK, uDev, uEnter, uSceneDim;
out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
float band(vec2 px, vec4 b, float p, float fe){
  float ex = smoothstep(b.x - 30., b.x + 10., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 10., mix(b.x, b.z, p) + 40., px.x));
  float ey = smoothstep(b.y - fe, b.y + fe*0.33, px.y) * (1. - smoothstep(b.w - fe*0.33, b.w + fe, px.y));
  return ex * ey * step(0.001, p);
}
vec3 lightTable(vec2 w){
  vec2 lo = uPanel.xy, hi = uPanel.zw;
  vec2 d = min(w - lo, hi - w); float e = min(d.x, d.y);
  vec2 cd = (w - (lo + hi)*0.5) / ((hi - lo)*0.75);
  float L = (1. - 0.14*dot(cd, cd)) + (vn(w*0.045) - 0.5)*0.010 + (vn(w*0.006) - 0.5)*0.012;
  vec3 lit = vec3(0.968, 0.976, 0.986)*L*uLight + vec3(0.035, 0.037, 0.04)*(1. - uLight);
  vec3 frame = vec3(0.33, 0.34, 0.35) + 0.05*vn(vec2(w.x*0.006, w.y*1.2)) - 0.14*smoothstep(0., 90., e + 90.);
  vec3 desk = vec3(0.055, 0.058, 0.062) + 0.012*vn(w*0.01);
  return e > 0. ? lit : (e > -90. ? frame : desk);
}
vec3 paper(vec3 L, vec3 tex, float lit, float dim){
  vec3 base = L * tex * 1.02 + vec3(0.02)*(1. - uLight);
  vec3 ink = L * pow(tex, vec3(1.6)) * 1.18;
  return mix(base * mix(1., 0.62, dim), ink, lit);
}
vec3 negative(vec3 L, float pos, float dev, vec2 lv){
  float T = 0.035 + 0.90*pow(clamp(1. - pos, 0., 1.), 1.25);
  vec3 neg = L*T*vec3(0.98, 0.93, 0.84);
  float pc = clamp((pos - lv.x)/(lv.y - lv.x), 0., 1.); pc = pow(pc, 1.12); pc = pc*pc*(3. - 2.*pc)*0.6 + pc*0.4;
  vec3 posc = mix(vec3(0.045, 0.040, 0.036), vec3(0.99, 0.982, 0.962), pc) * (0.25 + 0.75*uLight);
  return mix(neg, posc, dev);
}
float speck(vec2 p, float cell, float thr){
  vec2 g = floor(p/cell), f = p/cell - g;
  if (h21(g) < thr) return 0.;
  vec2 c = vec2(.2) + .6*vec2(h21(g+3.1), h21(g+7.7)); float r = .05 + .12*h21(g+1.3);
  return smoothstep(r, r*.35, length(f - c));
}
vec3 scene(vec2 w, bool interior, float dev, float fp){
  vec3 L = lightTable(w), col = L;
  for (int i = 0; i < 4; i++){
    if (i >= uN) break;
    vec4 it = uIt[i]; vec2 sz = uSz[i];
    vec2 px = rot(w - it.xy, -it.z)/it.w + sz*0.5;
    vec2 u = px/sz;
    if (u.x <= 0. || u.y <= 0. || u.x >= 1. || u.y >= 1.) continue;
    vec2 au = mix(uUV[i].xy, uUV[i].zw, u);
    float f = fp/it.w;
    vec4 tx = textureGrad(tA, au, vec2(f/uAtlas.x, 0.), vec2(0., f/uAtlas.y));
    float lit = 0.;
    for (int j = 0; j < 4; j++) if (abs(uBi[j].x - float(i)) < 0.5) lit = max(lit, band(px, uB[j], uBi[j].y, 18.));
    // paper glows warm at its edge where the light leaks round it
    float edge = min(min(px.x, px.y), min(sz.x - px.x, sz.y - px.y)) * it.w;
    vec3 c;
    if (uKind[i] < 0.5){ c = paper(L, tx.rgb, lit, uDim[i]); c += vec3(0.05, 0.035, 0.0)*exp(-edge/6.)*uLight; }
    else c = negative(L, dot(tx.rgb, vec3(0.299, 0.587, 0.114)), interior ? dev : 0., uLv[i]);
    col = mix(col, c, tx.a);
  }
  float dd = speck(w, 23., 0.955)*0.5 + speck(w + 31., 6.5, 0.975)*0.35;
  col *= 1. - dd*(interior ? (1. - uEnter) : 0.8)*0.6;
  return col;
}
void main(){
  vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  vec2 ctr = uFrame*0.5;
  vec2 w = uCam + rot(s - ctr, -uRot) / uZ;
  vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
  vec3 table = scene(w, false, 0., 1. / uZ);
  vec3 col = table;
  if (uLensOn > .5){
    vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
    float sr = length(sd)/uLensR;
    vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      float dev = uDev >= 1.25 ? 1. : 1. - smoothstep(uDev - 0.14, uDev, rho);
      vec3 c3;
      // the colour fringe grows with rho^2: near the centre one sample does (a third of the cost in software GL)
      if (rho < 0.72){
        vec2 q = dl / (1. + uK*rho*rho);
        c3 = scene(uIntC + rot(q, -uRot) / uS, true, dev, 1. / uS);
      } else for (int i=0;i<3;i++){
        float k = uK*(1. + float(i-1)*0.10);
        vec2 q = dl / (1. + k*rho*rho) * (1. - float(i-1)*0.004*uK/0.16);
        vec2 wi = uIntC + rot(q, -uRot) / uS;
        c3[i] = scene(wi, true, dev, 1. / uS)[i];
      }
      lc = c3;
      float front = (uDev > 0.01 && uDev < 1.15) ? exp(-pow((rho - uDev)/0.022, 2.)) : 0.;
      lc += vec3(1.0, 0.62, 0.36)*0.22*front*smoothstep(0.05, 0.35, uDev);
      lc *= 1. - 0.30*smoothstep(0.78, 1.0, rho)*(1. - uEnter);
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.06)*exp(-dot(hp,hp)*7.)*(1. - uEnter);
      vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.025)*exp(-dot(hp2,hp2)*14.)*(1. - uEnter);
      lc *= 1. - uSceneDim;
    } else if (rho < 1.065){
      float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.040, 0.042, 0.046) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - ctr, -uRot) / uZ;
      lc = scene(w2, false, 0., 1. / uZ)*0.93 + 0.035*uLight;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  }
  vec2 sv = (s - ctr) / (uFrame*vec2(0.573, 0.704));
  col *= 1. - 0.10*dot(sv, sv);
  float g = h21(floor(s) + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g*(0.018 + 0.016*uEnter);
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

/**
 * The table. items: [{ img, c, r, k, kind: 'paper' | 'negative', level: [lo, hi] }] (bottom to top, at most 4); img is
 * an image or canvas, its size becomes the item's texture size. panel: [x0, y0, x1, y1] the lit area in world units.
 * Returns { items, draw(st, key) } where draw renders one picture and returns its canvas (scale x frame size).
 * st = { cam, t, light, lens (from loupe, or null), bands: [{ item, box: [x0, y0, x1, y1] texture px, p }],
 *        dim: [per item 0..1], dev, enter, sceneDim }.  key: a cache key (the stepped time); equal keys reuse the picture.
 */
export function makeTable({ items, panel, W = 1920, H = 1080, scale = 2 / 3 }) {
  FW = W; FH = H;
  const cw = Math.round(W * scale), ch = Math.round(H * scale);
  const cv = new OffscreenCanvas(cw, ch);
  const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('archive-lighttable needs WebGL2');
  const shd = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);

  // shelf-pack the items into one 2048 atlas, each scaled down to fit when needed
  const A = 2048, atlas = new OffscreenCanvas(A, A), ag = atlas.getContext('2d');
  let x = 0, y = 0, row = 0;
  const its = items.slice(0, 4).map((it) => {
    const iw = it.img.naturalWidth || it.img.width, ih = it.img.naturalHeight || it.img.height;
    const f = Math.min(1, A / iw, (A / 2) / ih), w = Math.floor(iw * f), h = Math.floor(ih * f);
    if (x + w > A) { x = 0; y += row + 2; row = 0; }
    if (y + h > A) throw new Error('archive-lighttable: items do not fit the 2048 atlas; pass smaller images');
    ag.drawImage(it.img, x, y, w, h);
    const uv = [(x + 0.5) / A, (y + 0.5) / A, (x + w - 0.5) / A, (y + h - 0.5) / A];
    x += w + 2; row = Math.max(row, h);
    return { ...it, size: [iw, ih], uv, kind: it.kind ?? 'paper', level: it.level ?? [0.03, 0.97] };
  });
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U('tA'), 0); gl.uniform2f(U('uAtlas'), A, A);
  gl.uniform1i(U('uN'), its.length);
  const pad = (arr, n, fill) => { const out = arr.flat(); while (out.length < n) out.push(fill); return out; };
  gl.uniform4fv(U('uIt'), pad(its.map(it => [it.c[0], it.c[1], it.r * RAD, it.k]), 16, 0));
  gl.uniform2fv(U('uSz'), pad(its.map(it => it.size), 8, 1));
  gl.uniform4fv(U('uUV'), pad(its.map(it => it.uv), 16, 0));
  gl.uniform1fv(U('uKind'), pad(its.map(it => (it.kind === 'negative' ? 1 : 0)), 4, 0));
  gl.uniform2fv(U('uLv'), pad(its.map(it => it.level), 8, 0));
  gl.uniform2f(U('uRes'), cw, ch); gl.uniform2f(U('uFrame'), W, H); gl.uniform1f(U('uScale'), scale);
  gl.uniform4f(U('uPanel'), ...panel);
  gl.viewport(0, 0, cw, ch);

  // pictures keyed by stepped time: the check renders the same t more than once
  const cache = new Map(), KEEP = 6;
  function draw(st, key = null) {
    if (key !== null && cache.has(key)) return cache.get(key);
    const L = st.lens ?? { on: 0, A: 0, lift: 1, ls: [0, 0], R: 0, S: 1, ic: [0, 0], k: 0.16 };
    gl.uniform2f(U('uCam'), ...st.cam.c); gl.uniform1f(U('uZ'), st.cam.z); gl.uniform1f(U('uRot'), st.cam.th);
    gl.uniform1f(U('uT'), st.t); gl.uniform1f(U('uLight'), st.light ?? 1);
    gl.uniform2f(U('uLensC'), ...L.ls); gl.uniform1f(U('uLensR'), L.R); gl.uniform1f(U('uLensOn'), L.on); gl.uniform1f(U('uLensA'), L.A); gl.uniform1f(U('uLift'), L.lift);
    gl.uniform2f(U('uIntC'), ...L.ic); gl.uniform1f(U('uS'), L.S); gl.uniform1f(U('uK'), L.k);
    gl.uniform1f(U('uDev'), st.dev ?? 0); gl.uniform1f(U('uEnter'), st.enter ?? 0); gl.uniform1f(U('uSceneDim'), st.sceneDim ?? 0);
    gl.uniform1fv(U('uDim'), pad(st.dim ?? [], 4, 0));
    const bands = (st.bands ?? []).slice(0, 4);
    gl.uniform4fv(U('uB'), pad(bands.map(b => b.box), 16, 0));
    gl.uniform2fv(U('uBi'), pad(bands.map(b => [b.item, b.p]), 8, -1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new OffscreenCanvas(cw, ch);
    out.getContext('2d').drawImage(cv, 0, 0);
    if (key !== null) { cache.set(key, out); if (cache.size > KEEP) cache.delete(cache.keys().next().value); }
    return out;
  }
  return { items: its, draw, W, H };
}

/** print a picture from draw() into the frame, scaled up */
export function print(g, pic, W = FW, H = FH) { g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H); g.restore(); }

/** the light-table switch-on: flicker steps, then steady. t0 = first flicker */
export function lightOn(t, t0 = 0) { const u = t - t0; return u < 0 ? 0.04 : u < 0.13 ? 0.55 : u < 0.25 ? 0.12 : u < 0.38 ? 0.8 : u < 0.5 ? 0.5 : 1; }

// ---------- overlay marks (frame px) ----------
export function ring(g, p, r, k, lw = 2.4, col = PAL.signal) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(k)); g.stroke(); }
export function dot(g, p, r = 4, col = PAL.signal) { g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); }
export function plate(g, x, y, w, h, a = 1) { g.fillStyle = `rgba(14,15,17,${Math.min(0.92, 0.74 * a)})`; g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill(); }
export function line(g, a, b, k = 1, lw = 3, col = PAL.signal) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * clamp(k), a[1] + (b[1] - a[1]) * clamp(k)); g.stroke(); }
/** clip to a wipe from the left (or the right) edge of a box */
export function wipe(g, x, y, w, h, k, right = false) { k = clamp(k); g.beginPath(); right ? g.rect(x + w * (1 - k), y, w * k, h) : g.rect(x, y, w * k, h); g.clip(); }
/** clip out the loupe and its skirt, so table marks never draw over the glass */
export function lensClip(g, lens) { if (lens && lens.on && lens.A > 0.5) { g.beginPath(); g.rect(-10, -10, FW + 20, FH + 20); g.arc(lens.ls[0], lens.ls[1], lens.R * 1.31, 0, Math.PI * 2, true); g.clip('evenodd'); } }
export const font = (g, role, weight, size) => { g.font = `${weight} ${size}px ${FONT[role]}`; };
