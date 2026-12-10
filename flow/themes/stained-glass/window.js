// Adapted from Lemo-Opuscar styles/stained-glass/demo (MIT): window.js with the film's lancet scenes (knight, dragon,
// castle, dove, the folk-tale roundel) cut out. Changed here: the lancets and the rose are set by setWindow() instead of
// the film's fixed four-lancet east window, the mosaic is built per lancet on first use, the carving takes a font.
// A window in a splayed stone wall. World units, y down: lancets 300 wide from APEX to BOT, the floor at FLOOR.
import { mulberry, hash } from '/core/lib.js';
import { COL, smooth, circle, brush, softPoly } from './glass.js';

export const FLOOR = 900;
export const LW = 300, BOT = 640, SPR = -60;
export const APEX = SPR - LW * Math.sqrt(3) / 2;       // -319.8
export const ROSE = { x: 0, y: -560, r: 175 };
const BORDER = 34, RUBY = 20;
// The window: lancet centres (x) and whether a rose sits above them. Change it once, before the first frame.
export const LX = [-510, -170, 170, 510];
export const WIN = { rose: true, archHalf: 2 * 340 + LW / 2 + 70 };
export function setWindow({ lancets = LX.slice(), rose = true } = {}) {
  LX.splice(0, LX.length, ...lancets);
  WIN.rose = rose;
  WIN.archHalf = Math.max(...LX.map(Math.abs)) + LW / 2 + 70;
  MOS.clear();
}

// ---------- lancet outlines ----------
export function lancetPath(cx, inset = 0) {
  const x0 = cx - LW / 2 + inset, x1 = cx + LW / 2 - inset, R = LW - inset;
  const p = new Path2D();
  p.moveTo(x0, BOT - inset); p.lineTo(x0, SPR);
  const th = Math.acos((LW / 2) / R);
  p.arc(cx + LW / 2, SPR, R, Math.PI, Math.PI + th);
  p.arc(cx - LW / 2, SPR, R, -th, 0);
  p.lineTo(x1, BOT - inset); p.closePath(); return p;
}
function lancetSamples(cx, inset, step) {   // points along the outline (for pearls)
  const out = [], x0 = cx - LW / 2 + inset, x1 = cx + LW / 2 - inset, R = LW - inset;
  for (let y = BOT - inset - step * .6; y > SPR; y -= step) out.push([x0, y]);
  const th = Math.acos((LW / 2) / R), arcLen = R * th, n = Math.max(2, Math.round(arcLen / step));
  for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * th; out.push([cx + LW / 2 + Math.cos(a) * R, SPR + Math.sin(a) * R]); }
  for (let i = 0; i < n; i++) { const a = -th + (i + .5) / n * th; out.push([cx - LW / 2 + Math.cos(a) * R, SPR + Math.sin(a) * R]); }
  for (let y = SPR + step * .4; y < BOT - inset - step * .3; y += step) out.push([x1, y]);
  return out;
}

// ---------- mosaic ----------
// hand-cut lozenge quarries: shared, jittered lattice vertices (no gaps), each quarry painted with a vine curl
export function lozenges(box, d, seed) {
  const J = (k, m) => [k * d + (hash(k * 12.9 + m * 78.2 + seed) - .5) * d * .34, m * d + (hash(k * 39.3 + m * 11.1 + seed * 3) - .5) * d * .34];
  const out = [];
  for (let b = Math.floor(box[1] / d) - 1; b <= Math.ceil(box[3] / d) + 1; b++)
    for (let a = Math.floor(box[0] / d) - 1; a <= Math.ceil(box[2] / d) + 1; a++) {
      if ((a + b) & 1) continue;
      const pts = [J(a - 1, b), J(a, b - 1), J(a + 1, b), J(a, b + 1)];
      const h = hash(a * 3.3 + b * 7.9 + seed);
      out.push({ pts, path: softPoly(pts, .12), c: [a * d, b * d], col: h < .1 ? COL.blue2 : h < .2 ? COL.deepblue : COL.cobalt, id: seed * 1000 + (a + 500) * 97 + b, curl: hash(a * 5.1 + b * 2.3 + seed) });
    }
  return out;
}
export function vineCurl(g, c, d, h) {
  const [x, y] = c, s = h > .5 ? 1 : -1, r = d * .32;
  brush(g, [[x - r * s, y + r * .6], [x - r * .2 * s, y - r * .4], [x + r * .5 * s, y - r * .2], [x + r * .35 * s, y + r * .35], [x, y + r * .15]], d * .09, { w0: .3, w1: .15, color: 'rgba(30,24,40,.42)' });
  g.fillStyle = 'rgba(30,24,40,.38)'; g.beginPath(); g.arc(x - r * s, y + r * .6, d * .06, 0, 7); g.fill();
}
const MOS = new Map();
function mos(i) {
  if (MOS.has(i)) return MOS.get(i);
  const cx = LX[i], box = [cx - LW / 2 + BORDER - 4, APEX - 4, cx + LW / 2 - BORDER + 4, BOT - BORDER + 4];
  const cells = lozenges(box, 23, 11 + i * 7).filter(c => c.c[0] > box[0] - 30 && c.c[0] < box[2] + 30);
  const m = { cells, pearls: lancetSamples(cx, RUBY / 2, 21), band: lancetSamples(cx, (RUBY + BORDER) / 2, 3.2), outer: lancetPath(cx, 0), mid: lancetPath(cx, RUBY), inner: lancetPath(cx, BORDER) };
  MOS.set(i, m); return m;
}
export const innerPath = (i) => mos(i).inner;
const ROSEG = (() => {
  const { x, y, r } = ROSE, parts = [];
  parts.push({ p: circle(x, y, r * .26), c: COL.gold, id: 5001, kind: 'sun' });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, a0 = a - Math.PI / 12 * .82, a1 = a + Math.PI / 12 * .82, r0 = r * .33, r1 = r * .78;
    parts.push({ p: smooth([[x + Math.cos(a0) * r0, y + Math.sin(a0) * r0, 1], [x + Math.cos(a0) * r1 * .92, y + Math.sin(a0) * r1 * .92], [x + Math.cos(a) * r1, y + Math.sin(a) * r1], [x + Math.cos(a1) * r1 * .92, y + Math.sin(a1) * r1 * .92], [x + Math.cos(a1) * r0, y + Math.sin(a1) * r0, 1]]), c: i % 2 ? COL.ruby : COL.cobalt, id: 5010 + i });
    const b = a + Math.PI / 12, rr = r * .88;
    parts.push({ p: circle(x + Math.cos(b) * rr, y + Math.sin(b) * rr, r * .075), c: i % 2 ? COL.gold : COL.white, id: 5030 + i });
    parts.push({ p: circle(x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, r * .055), c: COL.green, id: 5050 + i });
  }
  return parts;
})();

// ---------- stone texture (pattern) ----------
let stoneTex = null;
function stonePattern(ctx) {
  if (!stoneTex) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const im = x.createImageData(512, 512);
    const rnd = mulberry(9);
    const N = (u, v, f) => { const X = u * f, Y = v * f; const i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j; const h = (p, q) => hash((p % f + f) % f * 57.1 + (q % f + f) % f * 131.7); const s = t => t * t * (3 - 2 * t);
      return (h(i, j) * (1 - s(a)) + h(i + 1, j) * s(a)) * (1 - s(b)) + (h(i, j + 1) * (1 - s(a)) + h(i + 1, j + 1) * s(a)) * s(b); };
    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
      const u = i / 512, v = j / 512;
      let n = N(u, v, 4) * .45 + N(u, v, 16) * .3 + N(u, v, 64) * .17 + rnd() * .08;
      const k = (i + j * 512) * 4, val = 150 + (n - .5) * 120;
      im.data[k] = val; im.data[k + 1] = val * .96; im.data[k + 2] = val * .9; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); stoneTex = c;
  }
  return ctx.createPattern(stoneTex, 'repeat');
}

// ---------- stone wall (surface canvas) ----------
// o.inscription: [[text, size, dy, alpha], ...] carved in the string course; o.gild 0..1; o.font (default a serif).
export function drawStone(S, M, view, o = {}) {
  S.setTransform(M);
  const pat = stonePattern(S); pat.setTransform(new DOMMatrix().scale(.55));
  const [vx0, vy0, vx1, vy1] = view;
  for (let row = -30; row < 30; row++) {   // ashlar courses
    const CH = 86, y0 = FLOOR - (row + 1) * CH; if (y0 + CH < vy0 - 10 || y0 > vy1 + 10 || y0 >= FLOOR) continue;
    let x = -2600 + hash(row * 7.3) * 160;
    while (x < 2600) {
      const w = 140 + hash(row * 13.1 + x * .01) * 130;
      if (x + w > vx0 - 10 && x < vx1 + 10) {
        const t = .78 + hash(row * 3.7 + x * .13) * .3;
        S.fillStyle = `rgb(${(128 * t) | 0},${(118 * t) | 0},${(104 * t) | 0})`; S.fillRect(x + 2, y0 + 2, w - 4, CH - 4);
      }
      x += w;
    }
  }
  S.globalCompositeOperation = 'destination-over'; S.fillStyle = '#403a33'; S.fillRect(vx0 - 20, vy0 - 20, vx1 - vx0 + 40, Math.min(FLOOR, vy1 + 20) - vy0 + 20);
  S.globalCompositeOperation = 'source-over';
  // enclosing arch: smooth dressed stone (moulded bands)
  const ah = WIN.archHalf, as = SPR - 20, R2 = ah * 2;
  const archPath = (ins) => { const p = new Path2D(); const x0 = -ah + ins, x1 = ah - ins, R = R2 - ins, th = Math.acos(ah / R); p.moveTo(x0, BOT + 60); p.lineTo(x0, as); p.arc(ah, as, R, Math.PI, Math.PI + th); p.arc(-ah, as, R, -th, 0); p.lineTo(x1, BOT + 60); p.closePath(); return p; };
  for (const [ins, col] of [[0, '#9a8f7c'], [26, '#7a705f'], [40, '#a39883'], [66, '#6c6354'], [80, '#958a76']]) { S.fillStyle = col; S.fill(archPath(ins)); }
  S.fillStyle = '#5f574a'; S.fill(archPath(100));   // tympanum
  if (WIN.rose) {
    S.fillStyle = '#8c826f'; S.beginPath(); S.arc(ROSE.x, ROSE.y, ROSE.r + 30, 0, 7); S.fill();
    S.fillStyle = '#b0a58f'; S.beginPath(); S.arc(ROSE.x, ROSE.y, ROSE.r + 14, 0, 7); S.fill();
  }
  for (const cx of LX) { S.fillStyle = '#857b69'; S.fill(lancetPath(cx, -30)); S.fillStyle = '#a79c86'; S.fill(lancetPath(cx, -14)); }
  for (let i = 0; i < LX.length - 1; i++) { const mx = (LX[i] + LX[i + 1]) / 2;   // mullion shafts
    S.fillStyle = '#b3a892'; S.fillRect(mx - 9, SPR - 20, 18, BOT - SPR + 20);
    S.fillStyle = 'rgba(40,34,28,.35)'; S.fillRect(mx + 3, SPR - 20, 6, BOT - SPR + 20);
    S.fillStyle = '#c2b7a0'; S.fillRect(mx - 16, SPR - 36, 32, 16); S.fillRect(mx - 14, BOT - 4, 28, 14); }
  // sill + string course with inscription band
  S.fillStyle = '#9d927d'; S.fillRect(-ah - 40, BOT + 14, 2 * ah + 80, 34);
  S.fillStyle = '#6e6556'; S.fillRect(-ah - 40, BOT + 48, 2 * ah + 80, 8);
  S.fillStyle = '#a89d87'; S.fillRect(-860, BOT + 118, 1720, 96);
  S.fillStyle = '#6e6556'; S.fillRect(-860, BOT + 214, 1720, 8); S.fillRect(-860, BOT + 112, 1720, 6);
  S.globalCompositeOperation = 'multiply'; S.globalAlpha = .55; S.fillStyle = pat; S.fillRect(vx0, vy0, vx1 - vx0, Math.min(FLOOR, vy1) - vy0);
  S.globalAlpha = 1; S.globalCompositeOperation = 'source-over';
  if (o.inscription) carve(S, o.inscription, o.gild ?? 0, o.font ?? '"Noto Serif CJK KR"');
  // cut out the glass openings
  S.globalCompositeOperation = 'destination-out'; S.fillStyle = '#000';
  for (const cx of LX) S.fill(lancetPath(cx, 0));
  if (WIN.rose) { S.beginPath(); S.arc(ROSE.x, ROSE.y, ROSE.r, 0, 7); S.fill(); }
  S.globalCompositeOperation = 'source-over';
}
export function drawTracery(S, M) {
  if (!WIN.rose) return;
  S.setTransform(M);
  S.fillStyle = '#9f947f';
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + Math.PI / 12; S.save(); S.translate(ROSE.x, ROSE.y); S.rotate(a); S.fillRect(ROSE.r * .3, -6, ROSE.r * .72, 12); S.restore(); }
  S.lineWidth = 12; S.strokeStyle = '#a3987f'; S.beginPath(); S.arc(ROSE.x, ROSE.y, ROSE.r * .3, 0, 7); S.stroke(); S.beginPath(); S.arc(ROSE.x, ROSE.y, ROSE.r * .995, 0, 7); S.stroke();
}
function carve(S, ins, gild, font) {
  const y = BOT + 166;
  for (const [text, size, dy, al = 1] of ins) {
    if (al <= .01) continue; S.globalAlpha = al;
    S.font = `600 ${size}px ${font}`; S.textAlign = 'center'; S.textBaseline = 'middle';
    S.fillStyle = 'rgba(255,245,220,.35)'; S.fillText(text, 0, y + dy + 2);   // incised: dark cut, light lower lip
    S.fillStyle = 'rgba(38,30,22,.85)'; S.fillText(text, 0, y + dy);
    if (gild > 0) { S.fillStyle = `rgba(214,168,74,${gild})`; S.fillText(text, 0, y + dy); }
  }
  S.globalAlpha = 1;
}

// ---------- lancet furniture: ruby border with pearls, white fillet with a vine, lozenge quarries ----------
export function mosaic(P, i) {
  const m = mos(i);
  P.piece(m.outer, COL.ruby, { id: 900 + i, lead: 6, mat: false, edge: 5 });
  P.piece(m.mid, COL.white, { id: 910 + i, lead: 5, mat: false, edge: 4, paint: g => {
    const b = m.band; g.lineCap = 'round';
    for (let k = 2; k < b.length - 2; k += 1) {
      const p = b[k], q = b[k + 1], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const ph = k * .9, o1 = Math.sin(ph) * 3.2, o2 = Math.sin(ph + .9) * 3.2;
      g.strokeStyle = 'rgba(44,26,12,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0] + nx * o1, p[1] + ny * o1); g.lineTo(q[0] + nx * o2, q[1] + ny * o2); g.stroke();
      if (k % 4 === 0) { const s = Math.sin(ph) > 0 ? -1 : 1; g.fillStyle = 'rgba(44,26,12,.6)'; g.beginPath(); g.ellipse(p[0] + nx * s * 3.4, p[1] + ny * s * 3.4, 2.4, 1.2, Math.atan2(dy, dx) + s * .6, 0, 7); g.fill(); }
    }
  } });
  P.save(); P.g.clip(m.inner); if (P.s !== P.g) P.s.clip(m.inner);
  for (const c of m.cells) P.piece(c.path, c.col, { id: c.id, lead: 4.2, mat: false, edge: 6, paint: g => vineCurl(g, c.c, 46, c.curl) });
  P.restore();
  P.lead(m.inner, 6);
  for (const [x, y] of m.pearls) P.piece(circle(x, y, 6), COL.gold, { id: 700 + x * 3 + y, lead: 3, mat: false });
}
// a medallion frame: gold ring, white pearls, a field of colour `sky`
export function roundel(P, cx, cy, r, sky, id) {
  P.piece(circle(cx, cy, r + 12), COL.gold, { id, lead: 6, mat: false });
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P.piece(circle(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6), 4), COL.white, { id: id + 1 + k, lead: 2.6, mat: false }); }
  P.piece(circle(cx, cy, r), sky, { id: id + 20, lead: 6, matW: 16 });
}
export function sunDisc(P, x, y, r, col, id, rays = 12) {
  for (let k = 0; k < rays; k++) { const a = k / rays * Math.PI * 2, a0 = a - .16, a1 = a + .16, r1 = r * (k % 2 ? 1.5 : 1.75);
    P.piece(smooth([[x + Math.cos(a0) * r * 1.06, y + Math.sin(a0) * r * 1.06, 1], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, 1], [x + Math.cos(a1) * r * 1.06, y + Math.sin(a1) * r * 1.06, 1]]), COL.gold, { id: id + 1 + k, lead: 3, mat: false }); }
  P.piece(circle(x, y, r), col, { id, lead: 4.5, matW: 7 });
}
export function hills(P, cx, y0, spec, id) {
  spec.forEach((h, k) => {
    const pts = [[cx - 150, BOT + 10, 1]]; for (let j = 0; j <= 6; j++) { const x = cx - 150 + j * 50; pts.push([x, y0 + h.y + Math.sin(j * 1.3 + h.ph) * h.a]); } pts.push([cx + 150, BOT + 10, 1]);
    P.piece(smooth(pts), h.c, { id: id + k, lead: 5.5, matW: 12, paint: g => { for (let j = 0; j < 5; j++) brush(g, [[cx - 120 + j * 60, y0 + h.y + 20], [cx - 110 + j * 60, y0 + h.y + 34], [cx - 96 + j * 60, y0 + h.y + 40]], 1.6, { color: 'rgba(30,40,14,.45)' }); } });
  });
}
export function tree(P, x, y, s, id) {
  P.piece(smooth([[x - 5 * s, y, 1], [x + 5 * s, y, 1], [x + 4 * s, y - 40 * s, 1], [x - 4 * s, y - 40 * s, 1]]), COL.brown, { id, lead: 4, mat: false });
  const crown = smooth([[x, y - 92 * s], [x + 26 * s, y - 72 * s], [x + 30 * s, y - 46 * s], [x + 8 * s, y - 34 * s], [x - 22 * s, y - 38 * s], [x - 30 * s, y - 62 * s]]);
  P.piece(crown, COL.green, { id: id + 1, lead: 5, matW: 10, paint: g => { for (let k = 0; k < 6; k++) { const a = k * 1.1; brush(g, [[x + Math.cos(a) * 16 * s, y - 62 * s + Math.sin(a) * 14 * s], [x + Math.cos(a) * 8 * s, y - 60 * s + Math.sin(a) * 8 * s]], 2, { color: 'rgba(20,40,14,.5)' }); } } });
}

// One lancet: border and quarries, then st.after(P, base, cx) draws the subject inside the inner opening, then the
// outside iron saddle bars (st.bars, world y).
// skipMosaic: the caller has already printed the border and quarries (scene.js caches them).
export function drawLancet(P, i, st = {}, skipMosaic = false) {
  const cx = LX[i];
  if (!skipMosaic) mosaic(P, i);
  P.save(); P.g.clip(mos(i).inner); if (P.s !== P.g) P.s.clip(mos(i).inner);
  const base = P.g.getTransform();
  if (st.after) st.after(P, base, cx);
  P.setTransform(base);
  P.restore();
  for (const y of st.bars || [420, 120, -130]) P.surf(smooth([[cx - LW / 2 - 6, y - 3, 1], [cx + LW / 2 + 6, y - 3, 1], [cx + LW / 2 + 6, y + 3, 1], [cx - LW / 2 - 6, y + 3, 1]]), '#18191c');
}
export function drawRose(P) {
  for (const q of ROSEG) P.piece(q.p, q.c, { id: q.id, lead: 5, matW: 8, paint: q.kind === 'sun' ? g => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; brush(g, [[ROSE.x + Math.cos(a) * 12, ROSE.y + Math.sin(a) * 12], [ROSE.x + Math.cos(a) * 36, ROSE.y + Math.sin(a) * 36]], 3, { color: 'rgba(120,50,10,.45)' }); } } : null });
}
// average colour each lancet projects, tints its shaft (index by lancet; the last one repeats)
export const LTINT = [[.45, .6, 1.0], [.95, .85, .6], [.8, .6, .5], [.95, .45, .3]];
