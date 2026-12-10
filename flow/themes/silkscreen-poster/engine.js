// engine.js — printing a full-bleed poster one pull at a time, on top of silk.js.
// Adapted from Lemo-Opuscar styles/silkscreen-poster/demo (MIT). Cut out of the film's files:
//   engine/poster.js -> contrast, pickInk, tiltRegion, tiltFront, reg, and the layer printer of drawArt (here printParts,
//                       with its loose layers and split fountain); the ticket stub and the end card are left out
//   engine/scenes.js -> AW, AH, BLEED, sunParts (the film's five places are left out)
//   film.js          -> PAPER, the palettes, cam, the blade and wet sheen of a pull (pullBlade), sweep (a re-ink behind
//                       the blade), screenBar (the lifting screen); the timeline, shots and subtitles are left out
// New here: printText (words as an ink layer, reported to the check), pine, dashes, finish.
import { hex2rgb, ink, wipeRegion, wipeFront, squeegee, inkFinish, paperSheet, circlePath, ringPath, unionPath, clamp, hash } from './silk.js';

export const AW = 1920, AH = 1080, BLEED = 60;
export const PAPER = '#F3EAD8';
// One palette per print: light sky, deep sky / bands, far, mid, near (darkest; also the info band), sun (the one accent), glow (lit faces)
export const PALS = {
  dawn: { sky1: '#F5C978', sky2: '#E8866A', far: '#9A88AE', mid: '#22447C', near: '#1B1F34', sun: '#D8432B', glow: '#5D86C4' },
  strait: { sky1: '#F6DFB2', sky2: '#E9A27A', far: '#8DB9BE', mid: '#C9705A', near: '#1F2D3A', sun: '#F2C14E', glow: '#6E8BA3' },
  noon: { sky1: '#F4E6CC', sky2: '#A9C1DE', far: '#C3B3D2', mid: '#5B6E9C', near: '#252B42', sun: '#E4553F', glow: '#EDC77E' },
  harbour: { sky1: '#F8E7B0', sky2: '#82C7D8', far: '#B9A9C6', mid: '#3B5B7A', near: '#232B3A', sun: '#E2543D', glow: '#F7E2A6' },
  dusk: { sky1: '#F2A766', sky2: '#A25A84', far: '#6E5C8E', mid: '#26386E', near: '#151A2C', sun: '#E4502F', glow: '#5578B4' },
  night: { sky1: '#2A3762', sky2: '#18204A', far: '#3A4778', mid: '#1F2D5C', near: '#0F1426', sun: '#F2BE4E', glow: '#3D5A97' },
};

// WCAG contrast: text inks are chosen against the ink underneath
const lum = (h) => { const c = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export function pickInk(bgs, cands, need = 3) { bgs = [].concat(bgs); for (const c of cands) if (c && bgs.every(b => contrast(c, b) >= need)) return c; return cands.filter(Boolean).sort((a, b) => Math.min(...bgs.map(x => contrast(b, x))) - Math.min(...bgs.map(x => contrast(a, x))))[0]; }

// registration: every layer sits a pixel or two off
export const reg = (seed, amp = 2.2) => [(hash(seed * 3.1 + 1) - .5) * 2 * amp, (hash(seed * 7.7 + 1.3) - .5) * 2 * amp];
export function inverse(p) { const q = new Path2D(); q.rect(-1e4, -1e4, 2e4, 2e4); q.addPath(p); return q; }

// a pull travelling down the sheet at an angle: the printed region, and where the blade is
const BOX = [-300, -300, AW + 600, AH + 600];
const rot = (angle) => new DOMMatrix().translate(AW / 2, AH / 2).rotate(angle * 180 / Math.PI).translate(-AW / 2, -AH / 2);
export function tiltRegion(p, angle, seed, tail = 34) {
  if (p >= 1) return null;
  const out = new Path2D(); out.addPath(wipeRegion(BOX, 'down', p, seed, tail, 6), rot(angle)); return out;
}
export function tiltFront(p, angle, tail = 34) {
  const y = wipeFront(BOX, 'down', p, tail), m = rot(angle);
  const a = m.transformPoint(new DOMPoint(-300, y)), b = m.transformPoint(new DOMPoint(AW + 300, y));
  const d = m.transformPoint(new DOMPoint(0, 1)), o = m.transformPoint(new DOMPoint(0, 0));
  return { a: [a.x, a.y], b: [b.x, b.y], lead: [d.x - o.x, d.y - o.y] };
}

// the camera stays inside the print: z >= 1
export function cam(ctx, cx, cy, z) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(AW / 2, AH / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }

// Print a list of ink parts in order on a fresh sheet. part = { pull, ink (a palette key, a colour, or 'fountain'), path, knock?, cut?, lit?, depth? }
// st = { pal, T, prog(pull) -> 0..1, angle, reg, seed, off(pull, depth) -> [dx, dy], sep (0..1 loose layers), fountain: [{x0, x1, color}],
//        cache: a Map kept by the caller }. With a cache, the sheet with its first k finished layers is printed once per k and
// reused, so only the pulls still moving are drawn each frame (not used while layers are loose).
export function printParts(ctx, parts, st) {
  const pal = st.pal, rg = st.reg ?? 1, ang = st.angle ?? -.08, seed = st.seed || 1, prog = st.prog || (() => 1), sep = st.sep || 0;
  const one = (g, pt, j, p) => {
    const d = pt.depth ?? .5, off = st.off ? st.off(pt.pull, d) : [0, 0];
    g.save(); g.translate(off[0], off[1]);
    if (pt.cut) g.clip(inverse(pt.cut), 'evenodd');
    if (sep > 0 && d >= .25 && p >= 1 && !pt.lit) {       // loose layers: a sliver of bare paper and a thickness shadow along the upper edge
      g.save(); g.translate(0, -9 * sep * d); g.globalAlpha = .26 * Math.min(1, sep * 1.5); g.fillStyle = '#140f14'; g.fill(pt.path); g.restore();
      g.save(); g.translate(1.5 * sep, -3.4 * sep); g.fillStyle = PAPER; g.fill(pt.path); g.restore();
    }
    const clip = tiltRegion(p, ang, seed + j * 3), r = reg(seed + j * 5, 2.2 * rg);
    if (pt.ink === 'fountain') {
      for (const s of st.fountain) { g.save(); g.beginPath(); g.rect(s.x0 - .5, -BLEED - 100, s.x1 - s.x0 + 1, AH + 2 * BLEED + 200); g.clip(); ink(g, pt, { color: s.color, reg: r, clip, sheen: 1, trap: 1, lw: 1.8 }); g.restore(); }
    } else ink(g, pt, { color: pal[pt.ink] ?? pt.ink, reg: r, clip, sheen: 1, trap: pt.lit ? 0 : 1, lw: 1.8 });
    g.restore();
  };
  const sheet = (g) => paperSheet(g, st.T, -BLEED, -BLEED, AW + 2 * BLEED, AH + 2 * BLEED, .6);
  let from = 0;
  if (st.cache && !st.off && !sep) {
    const k = parts.findIndex(pt => prog(pt.pull) < 1); from = k < 0 ? parts.length : k;
    let c = st.cache.get(from);
    if (!c) { c = document.createElement('canvas'); c.width = AW; c.height = AH; const g = c.getContext('2d'); sheet(g); for (let j = 0; j < from; j++) one(g, parts[j], j, 1); st.cache.set(from, c); }
    ctx.drawImage(c, 0, 0);
  } else sheet(ctx);
  for (let j = from; j < parts.length; j++) { const p = prog(parts[j].pull); if (p > 0) one(ctx, parts[j], j, p); }
}
// The blade of a full pull at progress u (0..1), with the wet sheen it leaves; dry (0..1) fades the sheen after the pull
export function pullBlade(ctx, u, angle, color, o = {}) {
  const dry = o.dry ?? 0;
  if (u <= 0 || dry >= 1) return;
  const f = tiltFront(Math.min(u, 1), angle), mx = (f.a[0] + f.b[0]) / 2, my = (f.a[1] + f.b[1]) / 2;
  const g = ctx.createLinearGradient(mx - f.lead[0] * 260, my - f.lead[1] * 260, mx, my);
  g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(.75, `rgba(255,250,235,${.06 * (1 - dry)})`); g.addColorStop(1, `rgba(255,250,235,${.18 * (1 - dry)})`);
  ctx.save(); ctx.fillStyle = g; ctx.translate(mx, my); ctx.rotate(angle); ctx.fillRect(-1400, -260, 2800, 262); ctx.restore();
  if (u >= 1) return;
  const k = 16, beads = Array.isArray(color) ? color.map((c, i) => ({ t0: i / color.length + .004, t1: (i + 1) / color.length, color: c })) : null;
  squeegee(ctx, [f.a[0] + f.lead[0] * k, f.a[1] + f.lead[1] * k], [f.b[0] + f.lead[0] * k, f.b[1] + f.lead[1] * k], f.lead,
    { color: beads ? undefined : color, beads: beads || undefined, seed: o.seed ?? 3, roll: (f.a[1] + f.b[1]) / 60, scale: 1.3, handle: o.handle ?? .4, shadow: .18 });
}
// A re-ink: a wide blade crosses the frame and everything behind it is the next print. drawA / drawB draw the two states.
export function sweep(ctx, p, ang, drawA, drawB, beads, seed = 3) {
  if (p <= 0) { drawA(); return; }
  if (p >= 1) { drawB(); return; }
  const box = [-500, -500, AW + 1000, AH + 1000], m = rot(ang);
  const region = new Path2D(); region.addPath(wipeRegion(box, 'down', p, seed, 50, 7), m);
  drawA();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clip(region); drawB(); ctx.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const y = -550 + p * (AH + 1100), a = m.transformPoint(new DOMPoint(-500, y)), b = m.transformPoint(new DOMPoint(AW + 500, y)), d = m.transformPoint(new DOMPoint(0, 1)), o0 = m.transformPoint(new DOMPoint(0, 0));
  const lead = [d.x - o0.x, d.y - o0.y], o = 22;
  const bd = beads.length === 1 ? [{ t0: 0, t1: 1, color: beads[0] }] : beads.map((c, i) => ({ t0: i / beads.length + .004, t1: (i + 1) / beads.length, color: c }));
  squeegee(ctx, [a.x + lead[0] * o, a.y + lead[1] * o], [b.x + lead[0] * o, b.y + lead[1] * o], lead, { beads: bd, seed, roll: p * 40, scale: 1.6, handle: .35, shadow: .16 });
  ctx.restore();
}
// The screen over the print: mesh above y1, and the frame's bottom bar at y1 (it sweeps up when the screen lifts)
export function screenBar(ctx, y1) {
  ctx.save(); ctx.beginPath(); ctx.rect(-100, -100, AW + 200, y1 + 100); ctx.clip();
  ctx.fillStyle = 'rgba(236,214,128,.05)'; ctx.fillRect(-100, -100, AW + 200, AH + 200);
  ctx.strokeStyle = 'rgba(60,52,30,.14)'; ctx.lineWidth = .4; ctx.beginPath();
  for (let x = -60; x < AW + 60; x += 6) { ctx.moveTo(x, -60); ctx.lineTo(x, AH + 60); }
  for (let y = -60; y < AH + 60; y += 6) { ctx.moveTo(-60, y); ctx.lineTo(AW + 60, y); }
  ctx.stroke(); ctx.restore();
  if (y1 < AH + 40) {
    ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = '#000'; ctx.fillRect(-100, y1 + 34, AW + 200, 40);
    ctx.globalAlpha = 1; ctx.fillStyle = '#B7B2A6'; ctx.fillRect(-100, y1, AW + 200, 34);
    ctx.fillStyle = '#D6D1C4'; ctx.fillRect(-100, y1, AW + 200, 5); ctx.fillStyle = '#8E897E'; ctx.fillRect(-100, y1 + 28, AW + 200, 6);
    ctx.fillStyle = '#3C6E9E'; ctx.fillRect(-100, y1 - 10, AW + 200, 10); ctx.restore();
  }
}

// Words are an ink layer too: printed left to right with p, in an ink picked by contrast. (x, y) is the left end of the baseline.
// o = { font, color, track (px), seed, reg }. Reported to the check when the pull is complete.
export function printText(ctx, read, id, text, x, y, p, o = {}) {
  if (p <= 0) return 0;
  const font = o.font ?? '900 72px "Noto Sans KR"', px = +(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 72);
  ctx.save(); ctx.font = font; ctx.letterSpacing = (o.track ?? 0) + 'px';
  const w = ctx.measureText(text).width; ctx.restore();
  const box = [x - 12, y - px * 1.05, w + 24, px * 1.4];
  ink(ctx, { paint: (c) => { c.font = font; c.letterSpacing = (o.track ?? 0) + 'px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(text, x, y); } },
    { color: o.color ?? PAPER, reg: reg((o.seed ?? 1) + text.length * 7, 1.2 * (o.reg ?? 1)), clip: p < 1 ? wipeRegion(box, 'right', p, 31 + text.length, 24) : null });
  if (read && id && p >= 1) {
    const m = ctx.getTransform(), a = m.transformPoint(new DOMPoint(x, y - px * .86)), b = m.transformPoint(new DOMPoint(x + w, y + px * .1));
    read(id, text, a.x, a.y, b.x - a.x, b.y - a.y);
  }
  return w;
}

// ---------- shapes ----------
// a sun with paper rings: print `disc` in the accent, knock `knock` out of the sky inks
export function sunParts(x, y, r) {
  return { disc: circlePath(x, y, r), knock: unionPath([circlePath(x, y, r + 9), ringPath(x, y, r + 28, r + 37), ringPath(x, y, r + 58, r + 64)]) };
}
// a pine added to path p as one outline of drooping tiers
export function pine(p, x, base, h, w, tiers = 5) {
  p.rect(x - w * .05, base - h * .2, w * .1, h * .2 + 40);
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y0 = base - h * (.14 + .66 * t), hw = w * .5 * (1 - .68 * t), th = h * .3 * (1 - .3 * t);
    p.moveTo(x, y0 - th); p.lineTo(x + hw, y0 + th * .12); p.lineTo(x + hw * .55, y0 - th * .02); p.lineTo(x, y0 + th * .1); p.lineTo(x - hw * .55, y0 - th * .02); p.lineTo(x - hw, y0 + th * .12); p.closePath();
  }
}
// a route as stamped dashes along a polyline: the first `count` dashes (use dashCount for the total)
function dashList(pts, len, gap) {
  const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = (s) => { let i = 1; while (i < pts.length - 1 && acc[i] < s) i++; const u = (s - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]; };
  const out = [];
  for (let s = 0; s + len <= acc[acc.length - 1] + 1e-6; s += len + gap) { const p = at(s), q = at(s + len), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; out.push([p[0], p[1], (q[0] - p[0]) / L, (q[1] - p[1]) / L]); }
  return out;
}
export const dashCount = (pts, len = 26, gap = 16) => dashList(pts, len, gap).length;
export function dashes(pts, count = 1e9, len = 26, gap = 16, w = 9) {
  const p = new Path2D();
  dashList(pts, len, gap).slice(0, Math.max(0, Math.floor(count))).forEach(([x, y, ux, uy]) => {
    const nx = -uy * w / 2, ny = ux * w / 2;
    p.moveTo(x + nx, y + ny); p.lineTo(x + ux * len + nx, y + uy * len + ny); p.lineTo(x + ux * len - nx, y + uy * len - ny); p.lineTo(x - nx, y - ny); p.closePath();
  });
  return p;
}
// ink mottle and pinholes over the whole sheet: call last
export const finish = (ctx, T) => inkFinish(ctx, T, -BLEED, -BLEED, AW + 2 * BLEED, AH + 2 * BLEED, .6, 1);
export { clamp };
