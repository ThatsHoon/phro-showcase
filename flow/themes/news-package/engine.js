// Broadcast News Package: a channel's on-air graphics over ink. A brand plate, a rundown, a lower-third strap,
// split-flap tiles, stamps and a vertical band wipe, all flat.
// Adapted from Lemo-Opuscar styles/news-package/demo (main.js; MIT). Changed here: the drawing helpers are cut out of
// the film file (its scenes, stories, data, map, plates, voice, subtitles and sound are gone), every helper takes the
// canvas context and its words as arguments instead of reading the film's tables, the brand name on the plate is a
// parameter, and the fonts are installed ones with a Korean face.
import { W, H } from '/core/flow.js';
import { clamp, seg, lerp, eo, eio, back, hash } from '/core/lib.js';

export const C = {
  ink: '#121417', ink2: '#1B1E23', ink3: '#22262C', line: '#454B55',
  accent: '#F2CF1D', accentL: '#F8DE4A', accentD: '#D8B30C', gold: '#D4B064',
  paper: '#F4F1E8', olive: '#6E5A1E', breaking: '#FE6B3D', white: '#FFFFFF', grey: '#C9CCD2', grey2: '#7D838D',
  tileTop: '#2B3038', tileBot: '#262A31',
};
/** Change the channel colour: one accent with its light and dark, used by the plate, tabs, band and stamps. */
export function setAccent(base, light = base, dark = base) { C.accent = base; C.accentL = light; C.accentD = dark; }
const rgba = (hex, a) => { const [r, g, b] = hex.match(/\w\w/g).map((h) => parseInt(h, 16)); return `rgba(${r},${g},${b},${a})`; };

/** Fonts: kr9 / kr7 for Korean (and any headline), n8 / n6 condensed Latin and numerals, mono for datelines. */
export const F = {
  kr9: (s) => `900 ${s}px "Noto Sans KR", "Noto Sans CJK KR", sans-serif`,
  kr7: (s) => `700 ${s}px "Noto Sans KR", "Noto Sans CJK KR", sans-serif`,
  n8: (s) => `700 ${s}px "Liberation Sans Narrow", "Noto Sans KR", sans-serif`,
  n6: (s) => `400 ${s}px "Liberation Sans Narrow", "Noto Sans KR", sans-serif`,
  mono: (s) => `400 ${s}px "Liberation Mono", monospace`,
};
export const FONTS = [F.kr9(40), F.kr7(40), F.n8(40), F.n6(40), F.mono(20)];

/**
 * One line of type. Returns its width. With `mark = { read, id }` the line is registered as must-read text,
 * at the place the current transform puts it: pass it only when the line has landed.
 */
export function text(g, s, x, y, font, color, align = 'left', ls = 0, mark = null) {
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.letterSpacing = ls + 'px'; g.fillText(s, x, y);
  const w = g.measureText(s).width; g.letterSpacing = '0px';
  if (mark?.read && g.globalAlpha >= 0.9) {
    const m = g.getTransform(), x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2, fs = parseInt(font.match(/(\d+)px/)[1]);
    const p0 = m.transformPoint({ x: x0, y: y - fs * 0.86 }), p1 = m.transformPoint({ x: x0 + w, y: y + fs * 0.1 });
    mark.read(mark.id, s, Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y));
  }
  return w;
}
export function tw(g, s, font, ls = 0) { g.font = font; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; }

/** The studio: ink, a warm glow, slow diagonal light bands and a dot grid. It drifts with t, so no frame is flat. */
export function studioBg(g, t) {
  g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(W * 0.68, H * 0.35, 60, W * 0.68, H * 0.35, 1100); rg.addColorStop(0, rgba(C.accent, 0.16)); rg.addColorStop(1, rgba(C.accent, 0));
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) {
    const x = ((i * 380 + t * (30 + i * 6)) % 2600) - 400, w = 40 + hash(i) * 120;
    g.fillStyle = rgba(C.accent, 0.025 + hash(i + 9) * 0.035);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 500, H); g.lineTo(x - 500, H); g.fill();
  }
  g.fillStyle = 'rgba(244,241,232,.05)';
  for (let x = 40 - (t * 12) % 48; x < W; x += 48) for (let y = 24; y < H; y += 48) g.fillRect(x, y, 2, 2);
}

/**
 * The brand plate: an accent parallelogram (520x180 at s = 1) with ink and gold bars and the channel name.
 * glint 0..1 sweeps a light across it (-1 none); drop 0..1 drops the letters in one by one.
 */
export function plate(g, cx, cy, s, name = 'NEWS', glint = -1, drop = 1) {
  const w = 520 * s, h = 180 * s, k = h * 0.28, letters = [...name];
  g.save(); g.translate(cx, cy);
  const path = new Path2D(); path.moveTo(-w / 2 + k, -h / 2); path.lineTo(w / 2 + k, -h / 2); path.lineTo(w / 2 - k, h / 2); path.lineTo(-w / 2 - k, h / 2); path.closePath();
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, C.accentL); gr.addColorStop(1, C.accentD);
  g.fillStyle = gr; g.fill(path);
  g.save(); g.clip(path);
  const gx = -w / 2 - k;
  g.fillStyle = C.ink; g.beginPath(); g.moveTo(gx + 2 * k, -h / 2); g.lineTo(gx + 2 * k + w * 0.085, -h / 2); g.lineTo(gx + w * 0.085, h / 2); g.lineTo(gx, h / 2); g.fill();
  g.fillStyle = C.gold; g.beginPath(); g.moveTo(gx + 2 * k + w * 0.085, -h / 2); g.lineTo(gx + 2 * k + w * 0.11, -h / 2); g.lineTo(gx + w * 0.11, h / 2); g.lineTo(gx + w * 0.085, h / 2); g.fill();
  g.font = F.n8(h * 0.8); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let x = -w * 0.25;
  letters.forEach((L, i) => {
    const d = clamp(drop * letters.length - i), yy = h * 0.29 + (1 - eo(d)) * -h * 1.1;
    g.save(); g.globalAlpha *= clamp(d * 3); g.fillStyle = C.ink; g.fillText(L, x, yy); g.restore();
    x += g.measureText(L).width - h * 0.01;
  });
  if (glint >= 0 && glint <= 1) {
    const gx2 = lerp(-w, w, glint), gg = g.createLinearGradient(gx2 - 80 * s, 0, gx2 + 80 * s, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,.6)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gg; g.fillRect(-w, -h, w * 2, h * 2);
  }
  g.restore(); g.restore();
}

/** The channel bug: the plate small in the top right, with a short programme name to its left. */
export const BUG = { x: 1739, y: 86, s: 0.327 };
export function bug(g, name = 'NEWS', label = '') {
  g.save(); g.globalAlpha = 0.95; plate(g, BUG.x, BUG.y, BUG.s, name);
  if (label) text(g, label, BUG.x - 89, BUG.y + 10, F.n8(26), C.white, 'right', 3);
  g.restore();
}

/** A tab in the accent colour: Korean then a smaller Latin word. open 0..1 grows it from the left. Returns its width. */
export function tab(g, x, y, kr, en, open = 1, h = 50, flash = 0) {
  const wk = kr ? tw(g, kr, F.kr9(30)) : 0, we = en ? tw(g, en, F.n8(30), 2) : 0, w = 40 + wk + (kr && en ? 14 : 0) + we;
  g.fillStyle = C.accent; g.fillRect(x, y, w * open, h);
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(x, y, w * open, h); }
  if (open > 0.9) { if (kr) text(g, kr, x + 20, y + h - 12, F.kr9(30), C.ink); if (en) text(g, en, x + 20 + wk + (kr ? 14 : 0), y + h - 12, F.n8(30), C.ink, 'left', 2); }
  return w;
}

/**
 * The lower-third strap, always at the bottom of the frame (tab y 856, strap y 904, 1250 x 104, ink end block).
 * o: { tab: [kr, en], head, sub, end, flash, read, id }. `flash` 0..1 whitens the tab when its category changes.
 * Words change with the picture: under a band wipe draw the old strap on the old side and the new on the new side.
 */
export const STRAP = { x: 96, tabY: 856, y: 904, w: 1250, h: 104 };
export function strap(g, o) {
  const { x, tabY, y, w, h } = STRAP;
  g.save();
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 8, y + 8, w, h);
  g.fillStyle = C.paper; g.fillRect(x, y, w, h);
  g.fillStyle = C.accent; g.fillRect(x, y, 14, h);
  g.fillStyle = C.ink; g.fillRect(x + w, y, 120, h); g.fillStyle = C.accent; g.fillRect(x + w, y, 120, 6);
  if (o.end) text(g, o.end, x + w + 60, y + 68, F.n8(40), C.accent, 'center', 1);
  g.save(); g.beginPath(); g.rect(x + 14, y, w - 14, h); g.clip();
  text(g, o.head, x + 44, y + (o.sub ? 58 : 70), F.kr9(50), C.ink, 'left', 0, o.read ? { read: o.read, id: o.id ?? 'strap' } : null);
  if (o.sub) text(g, o.sub, x + 46, y + 92, F.n6(27), C.olive, 'left', 1.5);
  g.restore();
  if (o.tab) tab(g, x, tabY, o.tab[0], o.tab[1], 1, y - tabY, o.flash ?? 0);
  g.restore();
}

/** The source line, right-aligned beside the strap. Latin at most 36 characters. */
export function source(g, en, kr = '') {
  g.save(); g.globalAlpha *= 0.75;
  text(g, en, 1836, 950, F.mono(13), C.paper, 'right', 0.5); if (kr) text(g, kr, 1836, 978, F.kr7(16), C.paper, 'right', 0.5);
  g.restore();
}

/** The corner tag, top left: a mono caps line and a Korean line (SCHEMATIC, ILLUSTRATION). */
export function cornerTag(g, en, kr) {
  const x = 96, y = 56, h = 64, w = 330;
  g.fillStyle = 'rgba(18,20,23,.82)'; g.fillRect(x, y, w, h);
  g.fillStyle = C.gold; g.fillRect(x, y, 8, h);
  text(g, en, x + 26, y + 28, F.mono(18), C.gold, 'left', 2); text(g, kr, x + 26, y + 54, F.kr7(20), C.white);
}

/**
 * One rundown row: a number block in the accent, a headline, a smaller Latin line and a mono dateline.
 * o: { n, head, sub, date, k, sweep, tick, hl, w, h, read, id }. k 0..1 flips the row in from its top edge (back ease),
 * sweep 0..1 runs a light across it once, tick 0..1 pops the tick, hl 0..1 draws the "this one now" frame.
 */
export function row(g, x, y, o) {
  const RW = o.w ?? 1024, RH = o.h ?? 120, k = o.k ?? 1;
  if (k <= 0) return;
  g.save(); g.translate(0, y); g.scale(1, Math.max(0.02, k >= 1 ? 1 : back(k, 2.0))); g.translate(0, -y);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 10, y + 10, RW, RH);
  g.fillStyle = C.ink2; g.fillRect(x, y, RW, RH);
  g.fillStyle = C.accent; g.fillRect(x, y, 140, RH);
  text(g, o.n, x + 70, y + RH / 2 + 30, F.n8(84), C.ink, 'center');
  const one = !o.sub;
  text(g, o.head, x + 176, y + (one ? RH / 2 + 18 : RH / 2 - 2), F.kr9(one ? 52 : 44), C.white, 'left', 0, k >= 1 && o.read ? { read: o.read, id: o.id } : null);
  if (o.sub) text(g, o.sub, x + 178, y + RH / 2 + 36, F.n6(23), C.gold, 'left', 1.5);
  if (o.date) text(g, o.date, x + RW - 26, y + RH / 2 + 36, F.mono(18), C.grey2, 'right', 2);
  const sw = o.sweep ?? 0;
  if (sw > 0 && sw < 1) {
    const gx = x + 140 + (RW - 140) * eio(sw), gr = g.createLinearGradient(gx - 160, 0, gx, 0); gr.addColorStop(0, rgba(C.accent, 0)); gr.addColorStop(1, rgba(C.accent, 0.28));
    g.fillStyle = gr; g.fillRect(Math.max(x + 140, gx - 160), y, Math.min(160, gx - x - 140), RH);
  }
  if ((o.tick ?? 0) > 0) tick(g, x + RW - 64, y + RH / 2 - 16, o.tick);
  g.restore();
  if ((o.hl ?? 0) > 0) { g.save(); g.strokeStyle = C.accent; g.lineWidth = 5; g.strokeRect(x - 4, y - 4, RW * eo(o.hl) + 8, RH + 8); g.restore(); }
}

/** A tick in an accent disc, popping in with an overshoot. */
export function tick(g, cx, cy, k, r = 30) {
  if (k <= 0) return;
  const s = back(clamp(k), 2.6);
  g.save(); g.translate(cx, cy); g.scale(s * r / 30, s * r / 30);
  g.fillStyle = C.accent; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-13, 1); g.lineTo(-3, 11); g.lineTo(15, -10); g.stroke(); g.restore();
}

/**
 * A split-flap tile: `from` flips to `to` over 0.26 s starting at t0 (from null: no flip). Top and bottom halves
 * are clipped apart, with the hinge line across the middle.
 */
export function flipTile(g, x, y, w, h, from, to, t0, t, font, col) {
  const p = from === null ? 1 : seg(t, t0, t0 + 0.26);
  g.save();
  const half = (s, top, sc = 1) => {
    if (s === null) return;
    g.save(); g.beginPath(); g.rect(x, top ? y : y + h / 2, w, h / 2); g.clip();
    g.translate(0, y + h / 2); g.scale(1, sc); g.translate(0, -(y + h / 2));
    g.fillStyle = top ? C.tileTop : C.tileBot; g.fillRect(x, y, w, h);
    text(g, s, x + w / 2, y + h * 0.76, font, col, 'center');
    g.restore();
  };
  if (p >= 1) { half(to, true); half(to, false); }
  else if (p <= 0) { half(from, true); half(from, false); }
  else { half(to, true); half(from, false); if (p < 0.5) half(from, true, 1 - p * 2); else half(to, false, (p - 0.5) * 2); }
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y + h / 2 - 1.5, w, 3);
  g.restore();
}

/**
 * A stamp: an accent block, tilted, landing from 1.8x in 0.16 to 0.18 s, with an ellipse ring that expands after it.
 * k = seg(t, at, at + 0.18), ring = seg(t, at + 0.05, at + 0.5). One per picture at most.
 */
export function stamp(g, cx, cy, kr, en, k, ring = 1, o = {}) {
  if (k <= 0) return;
  const wk = kr ? tw(g, kr, F.kr9(40)) : 0, we = en ? tw(g, en, F.n8(46), 2) : 0, gap = kr && en ? 18 : 0, bw = wk + gap + we + 64;
  if (ring > 0 && ring < 1) { g.save(); g.strokeStyle = rgba(C.accent, 0.8 * (1 - ring)); g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, bw / 2 + 40 + ring * 160, 70 + ring * 70, o.rot ?? -0.1, 0, Math.PI * 2); g.stroke(); g.restore(); }
  const s = 1 + 0.8 * (1 - eo(k));
  g.save(); g.translate(cx, cy); g.rotate(o.rot ?? -0.1); g.scale(s, s); g.globalAlpha *= clamp(k * 3);
  g.fillStyle = C.accent; g.fillRect(-bw / 2, -46, bw, 92);
  const st = -(wk + gap + we) / 2, mark = k >= 1 && o.read ? { read: o.read, id: o.id ?? 'stamp' } : null;
  if (kr) text(g, kr, st, 16, F.kr9(40), C.ink, 'left', 0, mark);
  if (en) text(g, en, st + wk + gap, 17, F.n8(46), C.ink, 'left', 2, kr ? null : mark);
  g.restore();
}

/** The band of the wipe at x: accent 84 px, an ink line, a gold edge. */
export function wipeBand(g, bx) { g.fillStyle = C.accent; g.fillRect(bx - 84, 0, 84, H); g.fillStyle = C.ink; g.fillRect(bx, 0, 5, H); g.fillStyle = C.gold; g.fillRect(bx + 5, 0, 14, H); }
/**
 * The vertical band wipe, the one transition between pictures: k 0..1 over about 0.3 s. `newFn` draws the whole
 * new picture with its own strap; `oldFn` the old one, clipped to the right of the band. Start the new picture's
 * entrance before the band so its first revealed frame already has content.
 */
export function wipe(g, k, oldFn, newFn) {
  const bx = lerp(-140, W + 140, eio(clamp(k)));
  newFn();
  g.save(); g.beginPath(); g.rect(bx, 0, W, H); g.clip(); oldFn(); g.restore();
  wipeBand(g, bx);
}
