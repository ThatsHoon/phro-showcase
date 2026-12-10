// Adapted from Lemo-Opuscar styles/crayon-world/demo (MIT; style and demo by 2nd1st).
// Cut out of the film's film.js: the frame loop (pose -> snap -> shapes -> crayon per region -> knock out and composite
// by layer group -> paper finish), the camera helpers (cr, a time-based Hermite spline; ease; follow, a lagged direction),
// anc (a region's hatching anchor), openLines (no outline along the frame edge), and the child's vocabulary of builders
// (gable roof, house, lollipop tree, five-petal flower). The film's village, garden, people, butterfly, flight, words,
// score and sign-off are not here. npr.js, crayon.js and gl.js beside this file are the film's engine, unchanged.
// Changed for flows: the frame loop takes the scene, camera and options instead of the film's globals; the ragged
// blank-paper band is a parameter (`band`); `doodle(LY, q)` draws 2D marks before the composite; the output canvas
// is returned so the flow prints it into its own canvas and draws its words on top.
import * as THREE from 'three';
import { clamp, lerp, seg, eio } from '/core/lib.js';
import { makeComp } from './gl.js';
import * as C from './crayon.js';
import { makeNPR, snap, shapes, silhouette, region, mesh, REG, REGM, RW, RH } from './npr.js';

export { C, region, mesh, REG, REGM };
export const PAPER = [0.957, 0.937, 0.890];
// the film's box of twelve crayons (a village in summer); a flow may bring its own
export const BOX = { line: '#2c2f6b', sky: '#8cc3e8', white: '#ffffff', grass: '#6cb24a', olive: '#8a8f3a', lemon: '#f2d43a', caramel: '#d9932f', earth: '#8a5a35', brick: '#c8452f', rose: '#ec8a9a', cream: '#f4c49a', plum: '#8a4f8c' };

// ------------------------------------------------------------------ the child's vocabulary (world units are metres)
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
export const sph = (r, ...a) => new THREE.SphereGeometry(r, 24, 16, ...a);
export const put = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };
export const grp = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// a house: white walls, a gable roof, a door and a window on the front. R: { wall, roof, door, win }
export function house(parent, R, x, z, ry, w = 5, d = 3.6, h = 2.6) {
  const g = grp(x, 0, z, parent); g.rotation.y = ry;
  put(mesh(box(w, h, d), R.wall), 0, h / 2, 0, g);
  const roof = grp(0, h + .55, 0, g); const r = put(mesh(new THREE.CylinderGeometry(1, 1, w + .5, 3, 1), R.roof), 0, 0, 0, roof);
  r.rotation.z = Math.PI / 2; r.rotation.x = -Math.PI / 2; r.scale.set(1.15, 1, d / 1.6);
  if (R.door) put(mesh(box(.9, 1.7, .06), R.door), -w * .18, .85, d / 2 + .02, g);
  if (R.win) put(mesh(box(.8, .7, .06), R.win), w * .22, 1.5, d / 2 + .02, g);
  return g;
}
// a lollipop tree: a trunk and four squashed balls. R: { trunk, crown }
export function tree(parent, R, x, z, s = 1) {
  put(mesh(cyl(.16 * s, .22 * s, 2.6 * s, 10), R.trunk), x, 1.3 * s, z, parent);
  for (const [dx, dy, dz, r] of [[0, 3.1, 0, 1.2], [-.8, 2.6, .2, .85], [.85, 2.7, -.1, .9], [.1, 3.9, -.2, .85]]) put(mesh(sph(r * s), R.crown), x + dx * s, dy * s, z + dz * s, parent);
}
// a child's flower: one stem, two leaves, five petals (petal and petal + 1 alternate), a heart. R: { stem, leaf, petal, heart }
export function flower(parent, R, x, z, h, k = 1) {
  const g = grp(x, 0, z, parent);
  put(mesh(cyl(.012 * k, .014 * k, h, 6), R.stem), 0, h / 2, 0, g);
  for (const s of [-1, 1]) { const l = put(mesh(sph(.05 * k), R.leaf), s * .045 * k, h * .45 + s * .04, 0, g); l.scale.set(1.3, .45, .7); l.rotation.z = s * .5; }
  const head = grp(0, h, 0, g); head.rotation.x = -.35;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = put(mesh(sph(.052 * k), i % 2 ? R.petal + 1 : R.petal), Math.cos(a) * .06 * k, 0, Math.sin(a) * .06 * k, head); p.scale.set(1, .32, 1); }
  put(mesh(sph(.032 * k), R.heart), 0, .012 * k, 0, head).scale.set(1, .6, 1);
  return g;
}

// ------------------------------------------------------------------ the camera
// time-based Hermite spline over keys [t, [x, y, z], [lookX, lookY, lookZ]]: continuous velocity, at rest at the first and last key
export function cr(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const t1 = keys[i][0], t2 = keys[i + 1][0], dt = t2 - t1, u = (t - t1) / dt;
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const m = (j, c, a) => (j <= 0 || j >= n - 1) ? 0 : (keys[j + 1][c][a] - keys[j - 1][c][a]) / (keys[j + 1][0] - keys[j - 1][0]);
  return [1, 2].map(c => [0, 1, 2].map(a => h00 * keys[i][c][a] + h10 * dt * m(i, c, a) + h01 * keys[i + 1][c][a] + h11 * dt * m(i + 1, c, a)));
}
// a gaze, segment by segment, easing in and out: keys [t, [x, y, z]]
export function ease(keys, t) {
  let L = keys[keys.length - 1][1];
  for (let i = 0; i < keys.length - 1; i++) { const [ta, a] = keys[i], [tb, b] = keys[i + 1]; if (t < tb) { const k = eio(seg(t, ta, tb)); L = a.map((v, j) => lerp(v, b[j], k)); break; } }
  return L;
}
// a lagged value (smooth a gaze direction, never a look-at point near the camera), recomputed from t0 every frame
export function follow(target, t0, t, tau = .38) {
  const dt = 1 / 24, K = u => 1 - Math.exp(-dt / (typeof tau === 'function' ? tau(u) : tau));
  let a = target(t0).slice(), b = a.slice();
  for (let u = t0 + dt; u <= t + 1e-6; u += dt) { const T = target(u), k = K(u); a = a.map((v, i) => v + (T[i] - v) * k); b = b.map((v, i) => v + (a[i] - v) * k); }
  return b;
}
// world point -> frame pixel (1920×1080), or null behind the camera
const _v = new THREE.Vector3();
export function project(cam, p) { _v.set(p[0] ?? p.x, p[1] ?? p.y, p[2] ?? p.z).project(cam); return _v.z < 1 ? [(_v.x * .5 + .5) * C.W, (.5 - _v.y * .5) * C.H] : null; }

// ------------------------------------------------------------------ the frame
function anc(r, cam) { const m = REGM[r]?.[0]; if (!m) return undefined; m.getWorldPosition(_v).project(cam); return [(_v.x * .5 + .5) * 1920, (.5 - _v.y * .5) * 1080]; }
function openLines(rings) {   // no outline along the frame edge
  const out = [];
  for (const r of rings) {
    let cur = []; const on = ([x, y]) => x > 3 && x < 1917 && y > 3 && y < 1077;
    for (const p of r) { if (on(p)) cur.push(p); else { if (cur.length > 3) out.push(cur); cur = []; } }
    if (cur.length > 3) out.push(cur);
    if (out.length && r.every(on)) { out.pop(); out.push([...r, r[0]]); }
  }
  return out;
}

// makeWorld() once; then world.frame(scene, cam, t, o) draws one crayon drawing of the scene and returns it as a 2D canvas.
// The drawing steps 12 times a second: pose the scene from the returned `q` (t quantised) before calling, or pass o.pose(q).
// o.line: the one outline colour. o.band: { regs: Set of region ids, edge: [[x, y], …] a ragged line across the frame,
// thin: 0..1 } keeps those regions' colour and outlines below the line (thin fades the colour above it), leaving blank paper for words.
// o.doodle(LY, q): 2D marks (faces, far small things) on LY.bg|ch|fg[1] before the composite.
// o.scale < 1 composites the wax on a smaller sheet (the strokes are still drawn at full size) and keeps the paper's
// grain the same size on screen; the flow scales the returned canvas up. Software WebGL spends most of a frame here.
export function makeWorld({ scale = 1 } = {}) {
  const glc = document.createElement('canvas'); glc.width = Math.round(C.W * scale); glc.height = Math.round(C.H * scale);
  const comp = makeComp(glc, glc.width, glc.height), N = makeNPR();
  comp.toothScale = scale;
  const L = () => C.layer();
  const LY = { bg: [L(), L()], ch: [L(), L()], fg: [L(), L()], sil: document.createElement('canvas'), knock: L() };
  LY.sil.width = RW; LY.sil.height = RH;
  const grpRegs = k => new Set(REG.filter(g => g && g.grp === k).map(g => g.id)), kept = new Map();
  return {
    canvas: glc, LY,
    step: t => Math.floor(t * 12 + 1e-6) / 12,
    frame(scene, cam, t, o = {}) {
      const step = Math.floor(t * 12 + 1e-6), q = step / 12, key = o.key ?? step;
      C.BOIL.step = step; C.BOIL.amp = 0;
      o.pose?.(q);
      if (kept.has(key)) return kept.get(key);
      scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
      const S = snap(N, scene, cam), SH = shapes(S);
      for (const k of ['bg', 'ch', 'fg']) LY[k].forEach(C.clear);
      const order = Object.keys(SH).map(Number).sort((a, b) => SH[b].n - SH[a].n);
      const band = o.band;
      for (const r of order) {
        const g = REG[r], s = SH[r]; if (!g || !s.rings.length) continue;
        const [F, Ln] = LY[g.grp];
        const p = g.p * (1.05 - .25 * s.shade), anchor = anc(r, cam);
        const colour = k => C.fill(F, s.rings, { col: g.col, p: p * k, ang: g.ang, gap: g.gap, w: g.w, over: g.over, seed: r * 7.3, anchor, hand: 1, cross: g.cross, crossP: .55 });
        const clip = below => { F.g.save(); F.g.beginPath(); F.g.moveTo(0, below ? 1080 : 0); band.edge.forEach(([x, y]) => F.g.lineTo(x, y)); F.g.lineTo(1920, below ? 1080 : 0); F.g.closePath(); F.g.clip(); };
        if (band && band.regs.has(r)) {   // keep the colour below the ragged edge; what is above it thins to blank paper
          clip(true); colour(1); F.g.restore();
          const keep = 1 - clamp(band.thin ?? 1); if (keep > .02) { clip(false); colour(keep); F.g.restore(); }
        } else if (!g.nofill) colour(1);
        if (s.dark.length) C.fill(F, s.dark, { col: g.col, p: Math.min(1, g.p + .15), ang: g.ang + 1.1, gap: g.gap * .8, w: g.w * .9, over: 3, seed: r * 7.3 + 50, anchor });
        if (g.ow) {
          const banded = band && band.regs.has(r);
          if (banded) { Ln.g.save(); Ln.g.beginPath(); Ln.g.moveTo(0, 1080); band.edge.forEach(([x, y]) => Ln.g.lineTo(x, y)); Ln.g.lineTo(1920, 1080); Ln.g.closePath(); Ln.g.clip(); }
          openLines(s.rings).forEach((l, i) => C.line(Ln, l, { col: o.line ?? BOX.line, w: g.ow, p: .92, seed: r * 13 + i, closed: false, taper: .08 }));
          if (banded) Ln.g.restore();
        }
      }
      o.doodle?.(LY, q);
      comp.paperCam(0, 0, 1);
      comp.begin(o.paper ?? PAPER, [0, 0]);
      const knock = regs => { const g = LY.knock.g; C.clear(LY.knock); g.imageSmoothingEnabled = true; g.drawImage(silhouette(S, regs, LY.sil), 0, 0, 1920, 1080); comp.knock(LY.knock.c, o.paper ?? PAPER, [0, 0]); };
      // a group with nothing in this drawing is skipped: each layer is a full-frame upload, the slowest step in software
      const drawn = new Set(order.map((r) => REG[r]?.grp)); if (o.doodle) { drawn.add('ch'); drawn.add('fg'); }
      comp.crayon(LY.bg[0].c); comp.crayon(LY.bg[1].c);
      if (drawn.has('ch')) { knock(grpRegs('ch')); comp.crayon(LY.ch[0].c); comp.crayon(LY.ch[1].c); }
      if (drawn.has('fg')) { knock(grpRegs('fg')); comp.crayon(LY.fg[0].c); comp.crayon(LY.fg[1].c); }
      comp.finish({ vig: o.vig ?? .28, emb: .55, poff: [0, 0] });
      // ponytail: every drawing is kept by its step (a drawing depends on the step alone), because `check` asks for the
      // same steps several times; at most one per step of a 5 s flow. Pass o.key when one step draws two pictures (a cut).
      const k = document.createElement('canvas'); k.width = glc.width; k.height = glc.height; k.getContext('2d').drawImage(glc, 0, 0);
      if (kept.size >= 61) kept.delete(kept.keys().next().value);
      kept.set(key, k);
      return k;
    },
  };
}

// Words printed on the page: written in a character at a time (reveal 0..1, stepped at 12 a second) in the outline
// colour, on blank paper. Draws on any 2D context; registered with read() once fully written.
export function words(g, read, id, str, x, y, reveal, o = {}) {
  if (reveal <= 0) return;
  const size = o.size ?? 64, font = o.font ?? 'Noto Sans CJK KR', weight = o.weight ?? 500;
  C.text({ g }, str, x, y, { font, weight, size, col: o.col ?? BOX.line, align: o.align ?? 'left', reveal: Math.floor(clamp(reveal) * 12) / 12, seed: o.seed ?? 5 });
  if (reveal >= 1) {
    g.save(); g.font = `${weight} ${size}px "${font}"`; const w = g.measureText(str).width; g.restore();
    const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    read(id, str, x0, y - size * .88, w, size * 1.08);
  }
}
