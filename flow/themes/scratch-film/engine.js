// engine.js — the scratch-film marks, the emulsion and the projected-light pass in one module.
// Adapted from Lemo-Opuscar styles/scratch-film/demo (MIT). The demo is four plain scripts sharing globals; the reusable
// parts are cut out of them here and exported:
//   js/base.js      -> maths, colours, spline, scratch, dye, hatch, fillPoly, disc, glow, the emulsion / dust / grain plates
//                      (its 3D line camera, tape and marker lettering are left out)
//   js/creatures.js -> MAPF, polyLen, partial, ringPts (the fish, the hunter and the plankton are left out)
//   js/shots.js     -> txtImg, cutText, tipSpark, screenSnow, stars (the timeline and every shot are left out)
//   js/main.js      -> the light pass (halation, dust, corner falloff, flicker, weave, grain), here as begin() / end()
// New here: the font roles (installed fonts), begin / end, cut() which registers a cut-in text with the check.
// A frame: const { g, dn, tq } = begin(t); ...marks, seeded with rs(k + dn)...; end(ctx, t).

export const W = 1920, H = 1080;
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const eo = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const ei = x => Math.pow(clamp(x, 0, 1), 3);
export const eio = x => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const elog = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));
export function h1(n){ const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
let R = rng(1);
export const rr = (a, b) => a + (b - a) * R();
export const rs = seed => { R = rng(seed); };

export const CREAM = '#fff4dc', BLUE = '#2f86ff', RED = '#ff3220', YEL = '#ffc81c', GREEN = '#46d65a', TEAL = '#1fb39a', INK = '#030202';

let G = null;                            // the context being drawn into
export const setG = g => { G = g; };

// ---------------- splines & marks ----------------
export function spline(P, step = 4){
  if (P.length < 2) return P.slice();
  if (P.length === 2){ const d = Math.hypot(P[1][0]-P[0][0], P[1][1]-P[0][1]), n = Math.max(1, Math.min(200, Math.ceil(d / step))); const out = []; for (let k = 0; k <= n; k++) out.push([lerp(P[0][0], P[1][0], k/n), lerp(P[0][1], P[1][1], k/n)]); return out; }
  const out = [];
  for (let i = 0; i < P.length - 1; i++){
    const p0 = P[Math.max(0, i-1)], p1 = P[i], p2 = P[i+1], p3 = P[Math.min(P.length-1, i+2)];
    const d = Math.hypot(p2[0]-p1[0], p2[1]-p1[1]); const n = Math.max(1, Math.min(200, Math.ceil(d / step)));
    for (let k = 0; k < n; k++){
      const t = k/n, t2 = t*t, t3 = t2*t;
      out.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);
    }
  }
  out.push(P[P.length-1]); return out;
}
export function onScreen(P, m = 200){ let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P){ if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return x1 > -m && x0 < W + m && y1 > -m && y0 < H + m; }
// A needle line: near-parallel passes, uneven width, skips, chipped edges, an overshoot tail. w in px.
export function scratch(P, o = {}){
  if (P.length < 2 || !onScreen(P)) return;
  let w = o.w ?? 3, A = o.a ?? 1;
  if (w < .7){ A *= w / .7; w = .7; }
  const passes = o.passes ?? (w > 1.6 ? 3 : 2), col = o.col ?? CREAM, jit = o.jit ?? clamp(w * .7, .25, 5);
  const pts = spline(P, Math.max(2, Math.min(6, w * 1.5)));
  G.strokeStyle = col; G.fillStyle = col; G.lineCap = 'round';
  for (let ps = 0; ps < passes; ps++){
    const off = (ps === 0 ? 0 : rr(-1, 1)) * jit, drift = rr(-1, 1) * jit * .6, ph = R() * 100;
    let skip = 0;
    G.globalAlpha = A * (ps === 0 ? .95 : .5 + R() * .4);
    for (let i = 1; i < pts.length; i++){
      const a = pts[i-1], b = pts[i];
      const dx = b[0]-a[0], dy = b[1]-a[1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy/l, ny = dx/l;
      const u = i / pts.length;
      const oo = off + drift * Math.sin(u*6 + ph) + (R() - .5) * jit * .35;
      if (skip > 0){ skip--; continue; }
      if (!o.solid && R() < .012){ skip = 1 + (R()*4|0); continue; }
      const ww = w * (ps === 0 ? 1 : .45) * (.55 + R()*.75) * (o.even ? 1 : (.65 + .35*Math.sin(u*Math.PI)));
      G.lineWidth = Math.max(.6, ww);
      G.beginPath(); G.moveTo(a[0]+nx*oo, a[1]+ny*oo); G.lineTo(b[0]+nx*oo, b[1]+ny*oo); G.stroke();
      if (w > 2.5 && R() < (w > 12 ? .012 : .03)){
        const s = rr(.5, 1.1) * Math.min(w, 7), sd = R() < .5 ? -1 : 1;
        G.beginPath(); G.moveTo(b[0]+nx*oo, b[1]+ny*oo);
        G.lineTo(b[0]+nx*(oo+sd*s*1.3)+dx/l*s, b[1]+ny*(oo+sd*s*1.3)+dy/l*s);
        G.lineTo(b[0]+dx/l*s*2, b[1]+dy/l*s*2); G.closePath(); G.fill();
      }
    }
  }
  if (o.tail !== false && R() < .55 && pts.length > 6){
    const e = pts[pts.length-1], d = pts[pts.length-6];
    const dx = e[0]-d[0], dy = e[1]-d[1], l = Math.hypot(dx, dy) || 1, k = rr(4, 14) * Math.min(4, w);
    G.globalAlpha = .7 * A; G.lineWidth = Math.max(.6, w * .3);
    G.beginPath(); G.moveTo(e[0], e[1]); G.lineTo(e[0]+dx/l*k+rr(-2,2), e[1]+dy/l*k+rr(-2,2)); G.stroke();
  }
  G.globalAlpha = 1;
}
// transparent dye laid with a brush: streaky bristles along a path. w = band width px.
export function dye(P, o = {}){
  if (P.length < 2 || !onScreen(P)) return;
  const w = o.w ?? 18, col = o.col, n = o.n ?? 8, a0 = o.a ?? .55, lw0 = o.lw ?? Math.max(1, w / n * 1.3);
  const pts = spline(P, 3);
  G.strokeStyle = col; G.lineCap = 'round'; G.lineJoin = 'round';
  for (let k = 0; k < n; k++){
    const off = (n > 1 ? (k/(n-1) - .5) : 0) * w + rr(-1, 1) * w * .12;
    G.lineWidth = lw0 * rr(.6, 1.4); G.globalAlpha = a0 * rr(.4, 1);
    const start = R() * .08, end = 1 - R() * .1;
    G.beginPath(); let first = true;
    for (let i = 1; i < pts.length; i++){
      const u = i / pts.length; if (u < start || u > end) continue;
      const a = pts[i-1], b = pts[i]; const dx = b[0]-a[0], dy = b[1]-a[1]; const l = Math.hypot(dx, dy) || 1;
      const taper = Math.sin(Math.PI * clamp((u-start)/(end-start), 0, 1));
      const oo = off * (.4 + .6*taper);
      const x = b[0] - dy/l*oo, y = b[1] + dx/l*oo;
      if (first){ G.moveTo(x, y); first = false; } else G.lineTo(x, y);
    }
    G.stroke();
  }
  G.globalAlpha = 1;
}
// fill a polygon by back-and-forth hatching that overshoots the edge (dye or scratched light)
export function clipRect(P, x0 = -60, y0 = -60, x1 = W + 60, y1 = H + 60){
  const edge = (P, inside, inter) => { const out = []; for (let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length]; const ia = inside(a), ib = inside(b); if (ia) out.push(a); if (ia !== ib) out.push(inter(a, b)); } return out; };
  const ix = (x) => (a, b) => { const t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * t]; };
  const iy = (y) => (a, b) => { const t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y]; };
  P = edge(P, p => p[0] >= x0, ix(x0)); if (P.length < 3) return P;
  P = edge(P, p => p[0] <= x1, ix(x1)); if (P.length < 3) return P;
  P = edge(P, p => p[1] >= y0, iy(y0)); if (P.length < 3) return P;
  return edge(P, p => p[1] <= y1, iy(y1));
}
export function hatch(p, col, o = {}){
  if (p.length < 3 || !onScreen(p)) return;
  p = clipRect(p); if (p.length < 3) return;
  const ang = o.ang ?? rr(-.6, .6), gap = o.gap ?? 8, a = o.a ?? .6, lw = o.lw ?? [1.2, 3.4];
  let cx = 0, cy = 0; p.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= p.length; cy /= p.length;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const proj = p.map(q => { const x = q[0]-cx, y = q[1]-cy; return [x*ca + y*sa, -x*sa + y*ca]; });
  let dmin = 1e9, dmax = -1e9; proj.forEach(q => { dmin = Math.min(dmin, q[1]); dmax = Math.max(dmax, q[1]); });
  if (dmax - dmin > 6000) return;
  const span = d => { let lo = 1e9, hi = -1e9, c = 0; for (let i = 0; i < proj.length; i++){ const A = proj[i], B = proj[(i+1)%proj.length]; if ((A[1]-d)*(B[1]-d) <= 0 && A[1] !== B[1]){ const x = A[0]+(d-A[1])/(B[1]-A[1])*(B[0]-A[0]); lo = Math.min(lo, x); hi = Math.max(hi, x); c++; } } return c < 2 ? null : [lo, hi]; };
  const toXY = (t, d) => [cx + t*ca - d*sa, cy + t*sa + d*ca];
  const ov = o.over ?? Math.min(14, gap * 1.6);
  G.strokeStyle = col; G.lineJoin = 'round'; G.lineCap = 'round';
  for (let pass = 0; pass < (o.passes ?? 2); pass++){
    const zz = []; let flip = pass % 2;
    for (let d = dmin + gap*R(); d < dmax; d += gap*rr(.6, 1.4)){
      const s = span(d); if (!s) continue;
      const t0 = s[0] - rr(0, ov), t1 = s[1] + rr(0, ov);
      if (flip){ zz.push(toXY(t1, d+rr(-1,1))); zz.push(toXY(t0, d+rr(-1,1))); }
      else     { zz.push(toXY(t0, d+rr(-1,1))); zz.push(toXY(t1, d+rr(-1,1))); }
      flip ^= 1;
    }
    for (let b = 0; b < (o.strands ?? 2); b++){
      const oo = rr(-2, 2);
      G.lineWidth = rr(lw[0], lw[1]); G.globalAlpha = a * rr(.45, .9);
      G.beginPath(); zz.forEach((q, i) => i ? G.lineTo(q[0]+oo, q[1]-oo) : G.moveTo(q[0]+oo, q[1]-oo)); G.stroke();
    }
  }
  G.globalAlpha = 1;
}
export function fillPoly(P, col, a = 1){ if (P.length < 3 || P.some(q => q[0] !== q[0])) return; G.globalAlpha = a; G.fillStyle = col; G.beginPath(); P.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.fill(); G.globalAlpha = 1; }
export function fillPolys(list, col, a = 1){ G.globalAlpha = a; G.fillStyle = col; G.beginPath(); for (const P of list){ if (P.length < 3) continue; P.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); } G.fill(); G.globalAlpha = 1; }
export function disc(x, y, r, col, a = 1){ G.globalAlpha = a; G.fillStyle = col; G.beginPath(); G.arc(x, y, Math.max(.3, r), 0, 7); G.fill(); G.globalAlpha = 1; }
export function glow(x, y, r, col, a = 1){ const g = G.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); G.globalAlpha = a; G.fillStyle = g; G.fillRect(x - r, y - r, 2*r, 2*r); G.globalAlpha = 1; }

// ---------------- the meta film: emulsion, dust, grain ----------------
export const EM = [], DUST = [], GRAIN = [];
export function makeEmulsion(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = '#050403'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 200; i++){
    const x = r()*W, y = r()*H, rad = 40 + r()*240;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); const tone = r() < .5 ? '32,22,16' : '14,16,24';
    gr.addColorStop(0, `rgba(${tone},${.16 + r()*.18})`); gr.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad*2, rad*2);
  }
  return c;
}
export function makeDust(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  for (let i = 0; i < 520; i++){ const x = r()*W, y = r()*H, s = (r() < .9 ? .8 : 2.2) * (.6 + r()); g.globalAlpha = .2 + r()*.6; g.fillStyle = r() < .85 ? CREAM : (r() < .5 ? YEL : BLUE); g.fillRect(x, y, s, s); }
  g.strokeStyle = CREAM;
  for (let i = 0; i < 0; i++){ const x = r()*W; g.globalAlpha = .1 + r()*.22; g.lineWidth = .6 + r()*1.1; g.beginPath(); let y = r()*300; g.moveTo(x, y); const y2 = y + H*(.3 + r()*.8); for (let yy = y; yy < y2; yy += 20) g.lineTo(x + Math.sin(yy*.003 + i)*6, yy); g.stroke(); }
  for (let i = 0; i < 70; i++){ const x = r()*W, y = r()*H, a = r()*6.28, l = 8 + r()*50; g.globalAlpha = .15 + r()*.35; g.lineWidth = .5 + r()*.9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a+.3)*l*.5, y + Math.sin(a+.3)*l*.5, x + Math.cos(a)*l, y + Math.sin(a)*l); g.stroke(); }
  // a few dark specks (dirt on the print)
  for (let i = 0; i < 40; i++){ g.globalAlpha = .5; g.fillStyle = '#000'; const x = r()*W, y = r()*H; g.beginPath(); g.ellipse(x, y, 1 + r()*4, 1 + r()*3, r()*3, 0, 7); g.fill(); }
  return c;
}
export function makeGrain(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  for (let i = 0; i < 26000; i++){ g.fillStyle = r() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.1)'; g.fillRect(r()*W, r()*H, 1.5, 1.5); }
  return c;
}


// ---------------- mapping, partial paths, rings (from creatures.js) ----------------
export const MAPF = (cx, cy, s, ang = 0, flipY = 1) => {
  const c = Math.cos(ang), si = Math.sin(ang);
  return { s, m: (x, y) => { y *= flipY; return [cx + (x * c - y * si) * s, cy + (x * si + y * c) * s]; } };
};
export const polyLen = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]); return l; };
// first fraction u of a polyline (by length) and its end point
export function partial(P, u){
  if (u >= 1) return P.slice();
  const L = polyLen(P) * Math.max(0, u), out = [P[0]]; let acc = 0;
  for (let i = 1; i < P.length; i++){
    const d = Math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]);
    if (acc + d >= L){ const k = (L - acc) / (d || 1); out.push([lerp(P[i-1][0], P[i][0], k), lerp(P[i-1][1], P[i][1], k)]); return out; }
    out.push(P[i]); acc += d;
  }
  return out;
}
export const ringPts = (cx, cy, rx, ry, n = 28, a0 = 0, a1 = 6.2832) => { const P = []; for (let i = 0; i <= n; i++){ const a = lerp(a0, a1, i / n); P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return P; };

// ---------------- text as cuts, the hot point, specks, stars (from shots.js) ----------------
export const TXT = {};
export function txtImg(str, font, px, col = CREAM, o = {}){
  const key = [str, font, px, col, o.hatch ? 1 : 0].join('|'); if (TXT[key]) return TXT[key];
  const c0 = mk(10, 10).getContext('2d'); c0.font = `${font.w || ''} ${px}px ${font.f}`;
  const tw = Math.ceil(c0.measureText(str).width) + 24, th = Math.ceil(px * 1.4);
  const c = mk(tw, th), g = c.getContext('2d');
  g.font = c0.font; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(str, 12, px * 1.08);
  const q = rng(str.length * 31 + px);
  g.globalCompositeOperation = 'destination-out';           // the needle skipped: thin gaps through the cut
  for (let i = 0; i < (o.hatch ? 0 : 14); i++){ g.globalAlpha = .25 + q() * .35; g.lineWidth = .6 + q() * 1.2; const y = q() * th; g.beginPath(); g.moveTo(0, y); g.lineTo(tw, y + (q() - .5) * 18); g.stroke(); }
  if (o.hatch){                                             // heavy title: the letters are filled by diagonal cuts
    g.globalAlpha = 1;
    for (let x = -th; x < tw + th; x += 7 + q() * 3){ g.lineWidth = 2 + q() * 1.6; g.beginPath(); g.moveTo(x, th + 4); g.lineTo(x + th * .55, -4); g.stroke(); }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return (TXT[key] = c);
}
// draw a text image cut in from the left (prog 0..1); returns its screen box
export function cutText(img, x, y, prog, dn, o = {}){
  if (prog <= 0) return null;
  const sc = o.sc ?? 1, w = img.width * sc, h = img.height * sc;
  const jx = (h1(dn * 1.3 + x) - .5) * .8, jy = (h1(dn * 2.1 + y) - .5) * .8;   // a small boil only: text must stay readable
  G.save(); G.globalAlpha = o.a ?? 1;
  G.beginPath(); G.rect(x - 4, y - 4, (w + 8) * clamp(prog, 0, 1), h + 8); G.clip();
  G.drawImage(img, x + jx, y + jy, w, h); G.restore();
  if (prog < 1 && o.tip !== false) tipSpark(x + w * prog, y + h * .62, dn, o.tipR ?? 40);
  return { x0: x, y0: y + h * .12, x1: x + w, y1: y + h * .95 };
}
// the hot point of a fresh cut: glow and chips thrown off (no tool shown, only the cut)
export function tipSpark(x, y, dn, r = 50){
  glow(x, y, r * 2.2, 'rgba(255,240,200,1)', .8);
  disc(x, y, r * .12, '#ffffff', .95);
  const q = rng(dn * 13 + 5);
  for (let i = 0; i < 12; i++){ const a = -Math.PI * q() - .2, d = r * (.3 + q() * 1.6), s = 2 + q() * r * .12; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .8; G.globalAlpha = .85; G.fillStyle = q() < .7 ? CREAM : '#3a2a1c'; G.beginPath(); G.moveTo(px, py); G.lineTo(px + s, py + s * .3); G.lineTo(px + s * .2, py + s); G.closePath(); G.fill(); }
  G.globalAlpha = 1;
}
export function screenSnow(seed, n, vx, vy, t, o = {}){           // marine snow in screen space for tracking shots (parallax layers)
  const q = rng(seed);
  for (let i = 0; i < n; i++){
    const x0 = q() * (W + 200), y0 = q() * (H + 200), sz = (o.sz ?? 1.4) * (.5 + q()), a = (o.a ?? .45) * (.4 + q() * .6);
    const x = ((x0 + vx * t) % (W + 200) + (W + 200)) % (W + 200) - 100, y = ((y0 + vy * t + (o.dy || 0)) % (H + 200) + (H + 200)) % (H + 200) - 100;
    if (o.streak){ scratch([[x, y], [x - vx * .02, y - vy * .02]], { w: sz, a, tail: false, passes: 1, solid: true }); }
    else disc(x, y, sz, CREAM, a);
  }
}
export function stars(dn, horizonY, a = 1, seed = 5){
  const q = rng(seed);
  for (let i = 0; i < 140; i++){
    const x = q() * W, y = q() * (horizonY - 30), b = q(), tw = .6 + .4 * Math.sin(dn * .7 + i);
    if (y < 0) continue;
    const al = a * (.35 + .65 * b) * tw * (1 - clamp((y - horizonY + 140) / 140, 0, 1) * .6);
    disc(x, y, .8 + b * 1.8, CREAM, al);
    if (b > .9){ rs(i * 9 + dn); scratch([[x - 9, y], [x + 9, y]], { w: 1.4, a: al * .8, tail: false, passes: 1 }); scratch([[x, y - 9], [x, y + 9]], { w: 1.4, a: al * .8, tail: false, passes: 1 }); }
  }
}

// ---------------- font roles (installed fonts; the demo's files are not shipped) ----------------
export const SANS = { f: '"Noto Sans KR"', w: 700 }, HEAVY = { f: '"Noto Sans KR"', w: 900 }, MONO = { f: '"Ubuntu Mono"', w: 700 };
// A text cut in left to right behind the hot point at (x, y) = its top-left; reported to the check once fully cut.
// o: { font, px, col, hatch (heavy letters filled by diagonal cuts), a, tip, tipR }
export function cut(read, id, str, x, y, prog, dn, o = {}){
  const b = cutText(txtImg(str, o.font ?? SANS, o.px ?? 60, o.col ?? CREAM, o), x, y, prog, dn, o);
  if (b && read && prog >= 1 && (o.a ?? 1) >= .9) read(id, str, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  return b;
}

// ---------------- one frame: the emulsion plate, then the light pass (from main.js) ----------------
let SC = null, sctx = null;
// Start a drawing. Everything steps on twos: dn is the drawing number (15 a second), tq its time. Marks go into g.
export function begin(t){
  if (!SC){
    SC = mk(W, H); sctx = SC.getContext('2d');
    for (let i = 0; i < 4; i++){ EM.push(makeEmulsion(9 + i * 17)); DUST.push(makeDust(55 + i * 13)); }
    for (let i = 0; i < 3; i++) GRAIN.push(makeGrain(7 + i));
  }
  const dn = Math.floor(t * 15 + 1e-6), tq = Math.max(0, dn / 15);
  setG(sctx); rs(1000 + dn);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.filter = 'none';
  sctx.drawImage(EM[dn % 4], 0, 0);
  return { g: sctx, dn, tq };
}
// Project the drawing onto the page canvas: weave, two halation copies, dust, corner falloff, flicker, grain.
export function end(ctx, t){
  const dn = Math.floor(t * 15 + 1e-6);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1;
  const wx = Math.sin(dn * 1.7) * .9, wy = Math.cos(dn * 1.3) * 1.1;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(SC, wx, wy);
  ctx.save(); ctx.filter = 'blur(9px)'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .4; ctx.drawImage(SC, wx, wy); ctx.restore();
  ctx.save(); ctx.filter = 'blur(28px)'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2; ctx.drawImage(SC, wx, wy); ctx.restore();
  ctx.drawImage(DUST[dn % DUST.length], 0, 0);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * 1.0);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(0,0,0,${.05 * h1(dn * 3.3)})`; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(GRAIN[Math.floor(t * 30) % GRAIN.length], 0, 0);
}
