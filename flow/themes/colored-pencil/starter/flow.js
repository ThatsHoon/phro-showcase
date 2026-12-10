import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg } from '/core/lib.js';
import * as P from '/themes/colored-pencil/engine.js';

// The blank half. A meadow with one sapling; under the ground line the cut face is still blank paper. An amber grain
// (the job) drops onto the stem (받기). The camera sinks while the soil is coloured in horizon by horizon and a root is
// drawn outward from the stem, the grain riding its tip (처리). At the turn the grain backs up, then drops into a pale
// bulb, which is drawn in full at once, and white threads spread out of it across the dark soil (결과).
const { V, Builder, tube, append, mulberry, vn2, fbm1, ease5, rgb, PAL } = P;
const pen = P.createPencil({ frameW: W, frameH: H });
const { mat, add } = pen;

const STEM = -0.35, BULB = V(1.0, -2.55, 0.1);
const T = { drop: [0, 0.5], grow: [0.62, 2.0], back: [2.0, 2.16], dive: [2.16, 2.26], full: [2.24, 2.7], net: [2.3, 3.4] };
const REV = { lit: [0.45, 0.7], top: [0.65, 0.8], sub: [0.95, 0.85], wea: [1.25, 0.8], bed: [1.5, 0.8] };
const SWEEP = [-4.6, 9.6];

// ---------------------------------------------------------------- soil block: five horizons, coloured in left to right
const bLit = x => -0.14 + 0.03 * fbm1(x * 1.3, 2);
const bTop = x => -0.95 + 0.2 * fbm1(x * 0.42, 5) + 0.04 * fbm1(x * 3, 6);
const bSub = x => -2.05 + 0.24 * fbm1(x * 0.35, 9) + 0.05 * fbm1(x * 2.5, 10);
const bWea = x => -3.05 + 0.18 * fbm1(x * 0.5, 13);
const soil = (u, l, id, hex, rev) => add(P.horizon(u, l, -9, 9, -6), mat({ id, kind: 1, color: rgb(hex), angle: 0.62 + id * 0.11, outline: 0.55, rev, sweep: SWEEP }));
soil(() => -0.006, bLit, 6, PAL.litter, REV.lit);
soil(bLit, bTop, 7, PAL.topsoil, REV.top);
soil(bTop, bSub, 8, PAL.subsoil, REV.sub);
soil(bSub, bWea, 9, PAL.weathered, REV.wea);
soil(bWea, () => -9, 10, '#666A70', REV.bed);

// ---------------------------------------------------------------- the meadow: ground, far hills, grass, one sapling
{
  const g = new THREE.PlaneGeometry(60, 40, 60, 40); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), far = clamp((-z - 6) / 26); pa.setY(i, far * far * (1.2 + 1.8 * (vn2(x * 0.08, z * 0.06) - 0.3))); }
  g.computeVertexNormals();
  const b = new Builder();
  append(b, g, new THREE.Matrix4(), (p) => { const t = vn2(p.x * 0.18, p.z * 0.2); return [lerp(0.55, 0.72, t), lerp(0.66, 0.74, t), lerp(0.26, 0.32, t)]; });
  add(b.geo(), mat({ id: 2, kind: 4, angle: 0.15, outline: 0.6, dens: 0.95 }));
  const bh = new Builder();
  for (const [x, y, z, sx, sy, sz, c] of [[-22, -5, -60, 26, 8, 10, [0.46, 0.62, 0.42]], [8, -6, -70, 30, 9, 12, [0.44, 0.58, 0.54]], [30, -4, -55, 20, 7, 9, [0.56, 0.69, 0.36]]])
    append(bh, new THREE.SphereGeometry(1, 40, 20), new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(sx, sy, sz)), () => c);
  add(bh.geo(), mat({ id: 1, kind: 4, dir: 2, angle: 0.3, outline: 0.55, dens: 0.75 }));
  // grass along the cut edge, leaning on twos
  const bg = new Builder(), R = mulberry(17);
  for (let i = 0; i < 420; i++) {
    const x = lerp(-6, 6, R()), z = -R() * 2.2, h = 0.06 + R() * 0.11, lean = (R() - 0.5) * 0.08;
    const pts = [V(x, 0, z), V(x + lean * 0.4, h * 0.5, z), V(x + lean, h, z)];
    const c = [lerp(0.4, 0.6, R()), lerp(0.58, 0.7, R()), 0.24];
    tube(bg, pts, [0.007, 0.004, 0.001], 3, () => c);
  }
  add(bg.geo(), mat({ id: 3, kind: 0, dir: 1, outline: 0.6, dens: 0.9, wind: 1 }));
  // the sapling: a short trunk and a crown of leaf clumps
  const bt = new Builder(), bf = new Builder(), Rs = mulberry(11);
  const tp = [], tr = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12; tp.push(V(STEM + 0.03 * Math.sin(u * 3), u * 0.9, -0.5)); tr.push(lerp(0.06, 0.035, u) + 0.05 * Math.exp(-u * 8)); }
  tube(bt, tp, tr, 14, () => [0.66, 0.52, 0.4]);
  add(bt.geo(), mat({ id: 4, kind: 2, dir: 1, outline: 1, dens: 1 }));
  for (let i = 0; i < 16; i++) {
    const a = Rs() * Math.PI * 2, rr = Math.sqrt(Rs()), cx = STEM + Math.cos(a) * rr * 0.4, cy = 0.95 + Math.sin(a) * rr * 0.26, r = lerp(0.13, 0.22, Rs());
    const g2 = new THREE.SphereGeometry(1, 18, 12), q = g2.attributes.position, sd = Rs() * 50;
    for (let k = 0; k < q.count; k++) { const p = V(q.getX(k), q.getY(k), q.getZ(k)); p.multiplyScalar(1 + 0.2 * (vn2(p.x * 2.6 + sd, p.y * 2.6 + p.z) - 0.5)); q.setXYZ(k, p.x, p.y, p.z); }
    g2.computeVertexNormals();
    const tint = Rs(), c = tint > 0.8 ? [0.74, 0.8, 0.3] : [lerp(0.44, 0.66, tint), lerp(0.64, 0.78, tint), lerp(0.24, 0.22, tint)];
    append(bf, g2, new THREE.Matrix4().compose(V(cx, cy, -0.5 + (Rs() - 0.5) * 0.3), new THREE.Quaternion(), V(r * 1.15, r * 0.9, r)), () => c);
  }
  add(bf.geo(), mat({ id: 5, kind: 3, dir: 2, angle: 0.9, outline: 0.9 }));
}

// ---------------------------------------------------------------- the root: drawn outward from the stem to the bulb
const bez = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = 1 - u; return V(a * a * a * p0.x + 3 * a * a * u * p1.x + 3 * a * u * u * p2.x + u * u * u * p3.x, a * a * a * p0.y + 3 * a * a * u * p1.y + 3 * a * u * u * p2.y + u * u * u * p3.y, 0.12); });
const ROOT = bez(V(STEM, -0.04), V(STEM + 0.1, -0.9), V(BULB.x - 0.6, -1.5), V(BULB.x - 0.08, BULB.y + 0.3), 70);
const rootAt = (u) => { const f = clamp(u) * (ROOT.length - 1), i = Math.min(ROOT.length - 2, Math.floor(f)); return ROOT[i].clone().lerp(ROOT[i + 1], f - i); };
const growT = (u) => T.grow[0] + (T.grow[1] - T.grow[0]) * u;
{
  const b = new Builder(), R = mulberry(5), col = (i, k) => { const v = 0.92 + 0.14 * vn2(i * 0.4, k); return [0.88 * v, 0.74 * v, 0.55 * v]; };
  const rad = ROOT.map((_, i) => lerp(0.075, 0.035, i / ROOT.length));
  tube(b, ROOT, rad, 12, col, (i, a) => 1 + 0.06 * Math.sin(a * 3 + i * 0.4), (i, d) => 0.8 + 0.2 * clamp(d.y * 0.5 + 0.5, 0, 1), i => growT(i / (ROOT.length - 1)));
  // laterals: each starts when the main tip passes it and grows on at the same pace
  for (const [u0, dir, len] of [[0.12, -1, 1.5], [0.26, 1, 1.1], [0.42, -1, 1.25], [0.58, 1, 0.9], [0.72, -1, 1.0], [0.34, -1, 0.6]]) {
    let p = rootAt(u0), ang = dir < 0 ? Math.PI + 0.5 + R() * 0.4 : -0.5 - R() * 0.3;
    const pts = [p.clone()], rr = [0.03], t0 = growT(u0);
    for (let s = 0.06; s < len; s += 0.06) { ang += (R() - 0.5) * 0.35 + (-Math.PI / 2 - ang) * 0.02; p = p.clone().add(V(Math.cos(ang) * 0.06, Math.sin(ang) * 0.06, 0)); pts.push(p); rr.push(lerp(0.03, 0.006, s / len)); }
    tube(b, pts, rr, 6, col, null, null, i => t0 + i * 0.06 / 0.95);
  }
  add(b.geo(), mat({ id: 11, dir: 1, outline: 1, disc: 1, tip: 0.12 }));
}
// the bulb: there from the start as a pale wash, drawn in full when the grain arrives
const bulb = (() => {
  const b = new Builder(), g = new THREE.SphereGeometry(1, 36, 24), q = g.attributes.position;
  for (let k = 0; k < q.count; k++) { const p = V(q.getX(k), q.getY(k), q.getZ(k)); p.multiplyScalar(1 + 0.08 * (vn2(p.x * 3 + 2, p.y * 3 + p.z * 2) - 0.5)); q.setXYZ(k, p.x, p.y, p.z); }
  g.computeVertexNormals();
  b.rv = 0.9;
  append(b, g, new THREE.Matrix4().makeScale(0.5, 0.36, 0.32), () => rgb(PAL.structure));
  const m = add(b.geo(), mat({ id: 13, dir: 2, angle: 0.5, outline: 1 }));
  m.position.copy(BULB);
  return m;
})();
// pebbles in the subsoil and the weathered layer, a bed of rocks below
{
  const b = new Builder(), R = mulberry(23);
  for (let i = 0; i < 34; i++) {
    const x = lerp(-5, 5.5, R()), deep = i > 12, y = deep ? lerp(-3.3, -4.4, R()) : lerp(-1.2, -2.9, R());
    if (Math.hypot(x - BULB.x, y - BULB.y) < 0.8) continue;
    const r = deep ? lerp(0.16, 0.32, R()) : lerp(0.05, 0.11, R()), g = new THREE.IcosahedronGeometry(1, 2), q = g.attributes.position, sd = R() * 40;
    for (let k = 0; k < q.count; k++) { const p = V(q.getX(k), q.getY(k), q.getZ(k)); p.multiplyScalar(1 + 0.25 * (vn2(p.x * 1.7 + sd, p.y * 1.7 + p.z) - 0.5)); q.setXYZ(k, p.x, p.y, p.z); }
    g.computeVertexNormals();
    const c = deep ? [0.5 + R() * 0.08, 0.54 + R() * 0.06, 0.62] : [0.62, 0.6, 0.56];
    b.rv = deep ? REV.bed[0] + REV.bed[1] * clamp((x - SWEEP[0]) / SWEEP[1]) : REV.sub[0] + REV.sub[1] * clamp((x - SWEEP[0]) / SWEEP[1]);
    append(b, g, new THREE.Matrix4().compose(V(x, y, 0.02), new THREE.Quaternion(), V(r * 1.2, r * 0.85, r * 0.6)), () => c);
  }
  add(b.geo(), mat({ id: 14, kind: 5, dir: 2, angle: 0.4, outline: 0.9 }));
}
// white threads out of the bulb across the soil: fine lines in white pencil over dark
{
  const b = new Builder(), R = mulberry(99);
  for (let k = 0; k < 15; k++) {
    const a0 = (k / 15) * Math.PI * 2 + R() * 0.3;
    let x = BULB.x + Math.cos(a0) * 0.46, y = BULB.y + Math.sin(a0) * 0.32, ang = a0, d = 0;
    const pts = [V(x, y, 0.16)], D = [0], reach = 0.9 + R() * 0.9;
    while (d < reach) { ang += (R() - 0.5) * 0.7; x += Math.cos(ang) * 0.05; y = clamp(y + Math.sin(ang) * 0.05, -3.55, -0.3); d += 0.05; pts.push(V(x, y, 0.16)); D.push(d); }
    tube(b, pts, pts.map(() => 0.016), 4, () => rgb(PAL.white), null, null, i => T.net[0] + 0.03 * k + D[i] / 1.7);
  }
  add(b.geo(), mat({ id: 15, kind: 6, dir: 1, outline: 0.35, disc: 1 }));
}
// the grain: the job, the film's one accent
const grain = (() => {
  const b = new Builder();
  append(b, new THREE.SphereGeometry(1, 16, 12), new THREE.Matrix4().makeScale(0.075, 0.062, 0.062), () => rgb(PAL.amber));
  return add(b.geo(), mat({ id: 12, dir: 2, angle: 0.6, outline: 1 }));
})();
function placeGrain(t) {
  let p, s = 1;
  if (t < T.grow[0]) {          // it drops onto the stem and bounces once
    const k = seg(t, T.drop[0], T.drop[1]), land = 0.05;
    const y = k < 1 ? lerp(1.2, land, k * k) : land + 0.12 * Math.max(0, Math.sin((t - T.drop[1]) / 0.12 * Math.PI)) * (t - T.drop[1] < 0.12 ? 1 : 0);
    p = V(STEM + 0.14, y, 0.22);
  } else if (t < T.back[0]) p = rootAt(clamp((t - T.grow[0]) / (T.grow[1] - T.grow[0]) - 0.035));
  else if (t < T.dive[0]) p = rootAt(lerp(0.965, 0.9, ease5(seg(t, T.back[0], T.back[1]))));   // the wind-up: it backs off
  else { const k = seg(t, T.dive[0], T.dive[1]); p = rootAt(0.9).lerp(BULB, k * k); s = 1 - k; }
  if (t >= T.grow[0]) p.z = 0.22;
  grain.position.copy(p); grain.scale.setScalar(Math.max(0.001, s));
  grain.userData.on = s > 0.01;
  // the bulb answers: a short swell with one overshoot
  const sw = t > T.dive[1] ? Math.exp(-(t - T.dive[1]) / 0.16) * Math.sin((t - T.dive[1]) / 0.32 * Math.PI * 2) : 0;
  bulb.scale.set(1 + 0.12 * sw, 1 + 0.12 * sw, 1);
}

// ---------------------------------------------------------------- the camera: a sink below the ground line, translation only
const K = [[0, -0.15, 0.08, 4.1], [0.45, -0.12, 0.02, 4.2], [2.3, 0.45, -1.32, 7.6], [3.5, 0.5, -1.36, 7.85]];
const camAt = (t) => {
  let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const a = K[i - 1], b = K[i], k = ease5(seg(t, a[0], b[0]));
  return pen.camFor(lerp(a[1], b[1], k), lerp(a[2], b[2], k), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k)));
};
const REF = pen.camFor(0.2, -0.8, 6);

P.fastTexts(defineFlow({
  dur: 4,
  fonts: ['500 44px "Noto Sans KR"'],
  draw(g, t, read) {
    placeGrain(t);
    const full = ease5(seg(t, T.full[0], T.full[1]));
    const main = { pos: camAt(t), ref: REF, focus: { 13: lerp(0.28, 1, full) } };
    g.drawImage(pen.render(t, { main }), 0, 0, W, H);
    const boil = pen.boil(t), at = (x, y) => pen.proj(V(x, y, 0.2));
    // words on paper tags, each led to what it names
    const s0 = at(STEM - 1.25, 0.55), s1 = at(1.25, -0.95), s2 = at(BULB.x + 1.05, BULB.y + 0.15);
    P.tag(g, read, 'in', '받기', s0[0], s0[1], seg(t, 0.25, 0.75), { seed: 3, boil });
    P.leader(g, [s0[0] + 130, s0[1] + 14], at(STEM + 0.05, 0.12), seg(t, 0.6, 0.9), 7, { bend: -0.25, boil });
    P.tag(g, read, 'work', '처리', s1[0], s1[1], seg(t, 1.15, 1.65), { seed: 13, boil });
    P.leader(g, [s1[0] - 4, s1[1] + 20], at(0.45, -1.35), seg(t, 1.5, 1.8), 17, { bend: 0.25, boil });
    P.tag(g, read, 'out', '결과', s2[0], s2[1], seg(t, 2.5, 3.0), { seed: 23, boil });
    P.leader(g, [s2[0] - 4, s2[1] - 12], at(BULB.x + 0.5, BULB.y + 0.12), seg(t, 2.85, 3.15), 27, { bend: -0.3, boil });
  },
}), pen);
