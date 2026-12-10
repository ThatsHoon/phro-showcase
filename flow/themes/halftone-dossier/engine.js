// Halftone Dossier: a retro print case file on cream paper. Overprinted halftone dots in a few flat inks, heavy
// headlines with a misregistered shadow, rubber stamps that slam, a caption bar, a case-number HUD.
// Adapted from Lemo-Opuscar styles/halftone-dossier/demo (index.html, MIT). The demo drew an SVG scene graph with two
// canvas overlays; here every helper draws straight to the flow's 2D canvas from t: palette, per-character pop,
// halftone with its density fields, caption bar, stamp (its rough ink is a speckle mask built once instead of the SVG
// turbulence filter), halftone-filled numeral, HUD chip, dot wipe, shake, flash, paper and grain. The film's scenes,
// the cat rig, the score and its fonts are gone; fonts are installed ones that draw Korean.
import { W, H } from '/core/flow.js';

export const C = {
  paper: '#F4ECDD', navy: '#1D2340', blue: '#2E55D6', pink: '#FF5A87', yellow: '#FFC628',
  cream: '#FFF4E2', red: '#E8384F', night: '#18203F', night2: '#2A3568', mint: '#56C29E', card: '#FFFDF7',
};
export const F = {
  serif: '"Noto Serif CJK KR"',        // headlines, 900
  sans: '"Noto Sans CJK KR"',          // captions, stamps, chips, numerals, 900
  mono: '"Ubuntu Sans Mono"',          // case numbers, dates, file names, 800
};
export const FONTS = [`900 60px ${F.serif}`, `900 60px ${F.sans}`, `700 60px ${F.sans}`, `800 30px ${F.mono}`];

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p;
export const E = {
  out: (p) => 1 - Math.pow(1 - p, 3),
  in: (p) => p * p * p,
  io: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  back: (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
};
/** Enter with overshoot: 0 before t0, back-eased to 1 over d. */
export const pop = (t, t0, d = 0.35) => (t < t0 ? 0 : E.back(seg(t, t0, t0 + d)));
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ------------------------------------------------------------------ halftone
/** Rotated grid of dots, one path; radius = f(x, y) * step * maxK. Use g.globalCompositeOperation = 'multiply' to overprint. */
export function halftone(g, { x0 = 0, y0 = 0, w = W, h = H, step = 22, angle = 15, color, f, maxK = 0.62, alpha = 1 }) {
  const a = angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(Math.hypot(w, h) / step / 2) + 2;
  g.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const u = i * step, v = j * step, x = x0 + w / 2 + u * ca - v * sa, y = y0 + h / 2 + u * sa + v * ca;
    if (x < x0 - step || x > x0 + w + step || y < y0 - step || y > y0 + h + step) continue;
    const s = clamp(f(x, y)); if (s < 0.05) continue;
    const r = s * step * maxK; g.moveTo(x + r, y); g.arc(x, y, r, 0, 2 * Math.PI);
  }
  g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.fill(); g.restore();
}
/** Density fields: a halo or bloom, dots crowding the frame edge, a ramp lit from above. */
export const radial = (cx, cy, R, pw = 1.2) => (x, y) => Math.pow(clamp(1 - Math.hypot(x - cx, y - cy) / R), pw);
export const edge = (R = 900, pw = 1.6) => (x, y) => Math.pow(clamp(Math.hypot(x - W / 2, y - H / 2) / R - 0.35), pw) * 1.3;
export const ramp = (y0 = 250, y1 = 900) => (x, y) => 0.25 + 0.75 * clamp((y - y0) / (y1 - y0));
/** Draw a static halftone layer once into its own canvas (for layers that never change). */
export function plate(o) { const [c, x] = mk(o.w ?? W, o.h ?? H); halftone(x, { ...o, x0: 0, y0: 0 }); return c; }

// ------------------------------------------------------------------ paper and grain
/** The paper sheet, built once: mottling, warm noise, vignette, a faint centre fold. Multiply it over the frame last. */
export function paper() {
  const [cv, ctx] = mk(W, H), r = rng(3), [small, sx] = mk(96, 54), sim = sx.createImageData(96, 54);
  for (let i = 0; i < sim.data.length; i += 4) { const v = 242 + r() * 13; sim.data[i] = sim.data[i + 1] = sim.data[i + 2] = v; sim.data[i + 3] = 255; }
  sx.putImageData(sim, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(small, 0, 0, W, H);
  const base = ctx.getImageData(0, 0, W, H), d = base.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 26; d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n - 4, 0, 255); }
  ctx.putImageData(base, 0, 0);
  const gr = ctx.createRadialGradient(W / 2, H / 2, 400, W / 2, H / 2, 1150);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,100,80,0.35)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(140,120,100,0.18)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2 + 2, H); ctx.stroke();
  return cv;
}
/** Print the paper over everything (multiply), then dust: cream and navy specks reseeded every two frames at 30 fps. */
export function finish(g, sheet, t) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.drawImage(sheet, 0, 0); g.globalCompositeOperation = 'source-over';
  const r = rng(1000 + Math.floor(t * 15));
  g.fillStyle = 'rgba(255,248,235,0.75)';
  for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, s = 0.6 + r() * 1.8; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(29,35,64,0.25)';
  for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * W, r() * H, 0.6 + r() * 1.3, 0, 7); g.fill(); }
  g.restore();
}

// ------------------------------------------------------------------ type
const font = (g, size, family, weight = 900) => { g.font = `${weight} ${size}px ${family}`; };
/**
 * A headline that pops in glyph by glyph (drop and squash, back ease) with a misregistered shadow in an overprint ink.
 * Reported to `read` with `id` once every glyph has landed.
 */
export function chars(g, read, id, str, t, t0, { x, y, size, family = F.serif, weight = 900, fill = C.navy, align = 'left', ls = 0, shadow = { fill: C.pink, dx: 8, dy: 8 }, stagger = 0.06, d = 0.38, from = 60 }) {
  g.save(); font(g, size, family, weight); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const arr = [...str], ws = arr.map((c) => g.measureText(c).width), total = ws.reduce((a, b) => a + b, 0) + ls * (arr.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const x0 = cx;
  arr.forEach((ch, i) => {
    const s = t0 + i * stagger, p = seg(t, s, s + d), cxi = cx + ws[i] / 2; cx += ws[i] + ls;
    if (t < s) return;
    const sc = E.back(p), sq = 1 + 0.25 * Math.sin(p * Math.PI) * (1 - p), hh = size * 0.35;
    g.save(); g.translate(cxi, y + from * (1 - E.out(p)) - hh); g.scale(sc / sq, sc * sq); g.translate(0, hh);
    if (shadow) { g.globalCompositeOperation = 'multiply'; g.fillStyle = shadow.fill; g.fillText(ch, shadow.dx, shadow.dy); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore();
  });
  const m = g.measureText(str); g.restore();
  if (read && id && t >= t0 + (arr.length - 1) * stagger + d * 0.6) read(id, str, x0, y - m.actualBoundingBoxAscent, total, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  return total;
}
/** Plain text in one ink; reported to `read` when given an id. */
export function text(g, read, id, str, x, y, { size = 30, family = F.sans, weight = 900, fill = C.navy, align = 'left', alpha = 1 } = {}) {
  g.save(); font(g, size, family, weight); g.textAlign = align; g.textBaseline = 'alphabetic'; g.globalAlpha *= alpha; g.fillStyle = fill;
  g.fillText(str, x, y); const m = g.measureText(str); g.restore();
  const left = align === 'center' ? x - m.width / 2 : align === 'right' ? x - m.width : x;
  if (read && id && alpha >= 0.9) read(id, str, left, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  return m.width;
}

/**
 * The caption bar: a navy pill with a pink offset shadow (multiply), cream type, the keyword in the highlight ink.
 * parts: [[text, colour?], ...]. Pops in over 0.4 s with a slight tilt; reported as one line once settled.
 */
export function caption(g, read, id, parts, t, t0, { x = W / 2, y = H - 100, size = 46 } = {}) {
  if (t < t0) return;
  g.save(); font(g, size, F.sans, 900);
  const w = parts.reduce((a, [s]) => a + g.measureText(s).width, 0), padX = 34, hh = size * 1.7, p = seg(t, t0, t0 + 0.4);
  const s = lerp(0.8, 1, E.back(p)), rot = (-1.2 * (1 - p) - 0.6) * Math.PI / 180;
  g.globalAlpha = seg(t, t0, t0 + 0.12);
  g.translate(x, y + 40 * (1 - E.out(p))); g.rotate(rot); g.scale(s, s);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = C.pink; g.beginPath(); g.roundRect(-w / 2 - padX + 8, -hh / 2 + 8, w + padX * 2, hh, 14); g.fill();
  g.globalCompositeOperation = 'source-over'; g.fillStyle = C.navy; g.beginPath(); g.roundRect(-w / 2 - padX, -hh / 2, w + padX * 2, hh, 14); g.fill();
  let cx = -w / 2; g.textBaseline = 'alphabetic';
  for (const [str, col] of parts) { g.fillStyle = col || C.cream; g.fillText(str, cx, size * 0.36); cx += g.measureText(str).width; }
  g.restore();
  if (read && id && p >= 0.7) read(id, parts.map(([s2]) => s2).join(''), x - w / 2, y - size * 0.62, w, size * 1.24);
}

// ------------------------------------------------------------------ the stamp
/** Build a stamp once: a double rounded border and the word, its ink eaten by a coarse speckle mask so edges are rough. */
export function stamp(str, { size = 200, color = C.red, padX = 50, padY = 26, border = 12, seed = 21 } = {}) {
  const [m, mx] = mk(10, 10); font(mx, size, F.sans, 900);
  const w = mx.measureText(str).width + padX * 2, h = size * 1.08 + padY * 2, pad = 30;
  const [c, x] = mk(Math.ceil(w + pad * 2), Math.ceil(h + pad * 2)); m.width = 1;
  x.translate(c.width / 2, c.height / 2);
  x.strokeStyle = color; x.fillStyle = color;
  x.lineWidth = border; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 22); x.stroke();
  x.lineWidth = border * 0.35; x.beginPath(); x.roundRect(-w / 2 + border * 1.8, -h / 2 + border * 1.8, w - border * 3.6, h - border * 3.6, 12); x.stroke();
  font(x, size, F.sans, 900); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(str, 0, size * 0.36);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
  const r = rng(seed), blot = (cx, cy) => 0.5 + 0.5 * Math.sin(cx * 0.021 + cy * 0.013) * Math.cos(cy * 0.027 - cx * 0.008);
  for (let i = 0; i < c.width * c.height / 55; i++) {
    const px = r() * c.width, py = r() * c.height, k = blot(px, py);
    if (r() > 0.35 + 0.65 * k) continue;
    x.globalAlpha = 0.4 + 0.6 * r(); x.beginPath(); x.arc(px, py, 0.6 + r() * 2.6 * k, 0, 7); x.fill();
  }
  for (let i = 0; i < 40; i++) { x.globalAlpha = 0.3 + 0.4 * r(); x.beginPath(); x.ellipse(r() * c.width, r() * c.height, 4 + r() * 14, 2 + r() * 6, r() * 3, 0, 7); x.fill(); }
  return { img: c, w, h, str };
}
/** Slam: 0.09 s from 2.6x to 1x (ease in), then a 5 % damped bounce; ~93 % ink. Reported once it has landed. */
export function slam(g, read, id, s, t, t0, x, y, rotDeg) {
  if (t < t0 - 0.09) return;
  const p = seg(t, t0 - 0.09, t0), after = Math.max(0, t - t0), bounce = 1 + 0.05 * Math.sin(after * 30) * Math.exp(-after * 9);
  const k = lerp(2.6, 1, E.in(p)) * bounce;
  g.save(); g.globalAlpha = p < 1 ? 0.3 + 0.7 * p : 0.93; g.translate(x, y); g.rotate(rotDeg * Math.PI / 180); g.scale(k, k);
  g.drawImage(s.img, -s.img.width / 2, -s.img.height / 2); g.restore();
  if (read && id && t >= t0) { const r = Math.abs(rotDeg) * Math.PI / 180, bw = s.w * Math.cos(r) * 0.8, bh = s.h * 0.7; read(id, s.str, x - bw / 2, y - bh / 2, bw, bh); }
}

// ------------------------------------------------------------------ numerals, HUD, camera
/** A giant numeral: flat fill overprinted with a darker halftone clipped to the glyph; it may bleed off the frame. */
export function numeral(g, str, x, y, size, { fill = C.yellow, dots = C.pink, angle = 45, step = 22, f = null, alpha = 1 } = {}) {
  g.save(); g.globalAlpha *= alpha; font(g, size, F.sans, 900); g.textBaseline = 'alphabetic';
  g.fillStyle = fill; g.fillText(str, x, y);
  const m = g.measureText(str), bx = x - 20, by = y - m.actualBoundingBoxAscent - 20, bw = m.width + 40, bh = m.actualBoundingBoxAscent + 40;
  const [c, cx] = mk(Math.ceil(bw), Math.ceil(bh));
  font(cx, size, F.sans, 900); cx.textBaseline = 'alphabetic'; cx.fillStyle = '#000'; cx.fillText(str, x - bx, y - by);
  cx.globalCompositeOperation = 'source-in';
  halftone(cx, { w: bw, h: bh, step, angle, color: dots, f: f ? (px, py) => f(px + bx, py + by) : () => 0.6, maxK: 0.6 });
  g.globalCompositeOperation = 'multiply'; g.drawImage(c, bx, by); g.restore();
}
/** Case number top-left, a chip (section in the highlight ink, title in cream) under it, REC dot and date top-right. */
export function hud(g, read, t, { caseNo, section, title, date, dark = false, sectionId = null, titleId = null }) {
  const ink = dark ? C.cream : C.navy;
  text(g, null, null, caseNo, 60, 62, { size: 22, family: F.mono, weight: 800, fill: ink });
  g.save(); font(g, 30, F.sans, 900); const wa = g.measureText(section).width, wb = title ? g.measureText(title).width : -14; g.restore();
  g.fillStyle = dark ? C.cream : C.navy; g.beginPath(); g.roundRect(60, 76, wa + wb + 46, 46, 6); g.fill();
  text(g, read, sectionId, section, 76, 110, { size: 30, fill: dark ? C.red : C.yellow });
  if (title) text(g, read, titleId, title, 76 + wa + 14, 110, { size: 30, fill: dark ? C.navy : C.cream });
  if (date) {
    g.save(); g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.roundRect(W - 230, 40, 170, 50, 8); g.stroke();
    g.globalAlpha = Math.floor(t * 2) % 2 ? 0.25 : 1; g.fillStyle = C.red; g.beginPath(); g.arc(W - 204, 65, 9, 0, 7); g.fill(); g.restore();
    text(g, null, null, date, W - 184, 75, { size: 28, family: F.mono, weight: 800, fill: ink });
  }
}
/** Camera offset for shakes [[t0, px, dur]] with quadratic decay, plus a 0.6 % beat pulse when groove is on. */
export function camera(g, t, shakes = [], { groove = false, beat = 0.5 } = {}) {
  let dx = 0, dy = 0;
  for (const [t0, a, d] of shakes) if (t >= t0 && t < t0 + d) { const k = 1 - (t - t0) / d; dx += a * k * k * Math.sin(t * 91 + t0); dy += a * k * k * Math.cos(t * 77 + t0 * 3); }
  const p = groove ? 1 + 0.006 * Math.exp(-((t % beat) / 0.07)) : 1;
  g.setTransform(p, 0, 0, p, dx + W / 2 * (1 - p), dy + H / 2 * (1 - p));
}
/** A white flash, capped (≤ 0.95 for a photograph, ≤ 0.5 on a big hit). */
export function flash(g, t, t0, d = 0.12, peak = 0.5) {
  if (t < t0 || t >= t0 + d) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = peak * Math.pow(1 - (t - t0) / d, 2); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore();
}
/** Dot wipe centred on cut time tc: an 80 px grid of circles grows to full cover and shrinks back over 0.44 s. */
export function wipe(g, t, tc, color) {
  if (Math.abs(t - tc) >= 0.22) return;
  const u = (t - tc + 0.22) / 0.44;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = color; g.beginPath();
  for (let y = 0; y <= H + 80; y += 80) for (let x = 0; x <= W + 80; x += 80) {
    const p = clamp((u - (x / W * 0.6 + y / H * 0.4) * 0.35) / 0.65), r = Math.sin(p * Math.PI) * 62;
    if (r > 0.3) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  }
  g.fill(); g.restore();
}
/** Squash factor of a landing at t0: 1 - k e^(-7a) cos(21a); use scale(1/sq, sq) to keep the volume. */
export const squash = (t, t0, k = 0.18) => { const a = Math.max(0, t - t0); return t < t0 ? 1 : 1 - k * Math.exp(-a * 7) * Math.cos(a * 21); };
/** A flat-filled shape with the heavy navy outline every prop carries. */
export function outline(g, path, fill, lw = 6) { g.fillStyle = fill; g.fill(path); g.strokeStyle = C.navy; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(path); }
