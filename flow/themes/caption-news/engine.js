// Caption News: social-video news that reads with the sound off. Huge captions slammed in a chunk at a time with one
// keyword on a yellow block, a dark ruled ledger sheet under the data, counters that roll, a source tag beside every figure.
// Adapted from Lemo-Opuscar styles/caption-news/demo (main.js; MIT). Changed here: the helpers are cut out of the film
// file and take the canvas context as their first argument; the film's shots, footage frames, timeline, voice, sound
// events, map and document are gone; fonts are installed ones with Korean; captions and labels report themselves to the
// flow check through `read`.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back } from '/core/lib.js';

export const C = { bg: '#0E0E0C', panel: '#151512', ink: '#F7F5EF', honey: '#FFC21A', loss: '#FF4A3D', grey: '#8D8B83', flat: '#5E5C55', rule: 'rgba(255,255,255,.045)', margin: 'rgba(255,74,61,.38)', dim: 'rgba(247,245,239,.74)' };
const KR = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
/** Families. `kr` is the caption face (use weight 900, or 500 for small notes); `lat` sets the second line and Latin notes. */
export const F = { kr: KR, lat: '"Liberation Sans", ' + KR };
export const FONTS = [`900 80px ${F.kr}`, `500 30px ${F.kr}`, `400 30px ${F.lat}`, `700 30px ${F.lat}`];
/** The caption card: one main line and one small line, left aligned. */
export const CAP = { x: 120, y: 948, size: 88, subY: 1014, sub: 33 };
/** One grade for every picture under a caption (a captured screen, a still). */
export const GRADE = 'contrast(1.07) saturate(0.92) brightness(0.98)';
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function text(g, s, x, y, font, color, align = 'left', base = 'alphabetic') { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); }
export function tw(g, s, font) { g.font = font; return g.measureText(s).width; }
const big = (size) => `900 ${size}px ${F.kr}`;

/** The slam: scale 1.3 to 1 with one overshoot in 0.13 s, opaque after a third of it. Draw inside `fn` at the origin. */
export function slam(g, t, t0, x, y, fn, { from = 1.3, over = 1.6, d = 0.13 } = {}) {
  if (t < t0) return false;
  const k = seg(t, t0, t0 + d), sc = lerp(from, 1, back(k, over));
  g.save(); g.translate(x, y); g.scale(sc, sc); g.globalAlpha *= clamp(k * 3); fn(k); g.restore();
  return true;
}

/** The ground. */
export function ground(g) { g.fillStyle = C.bg; g.fillRect(0, 0, W, H); }
/** Ledger paper, the data-card ground: a dark ruled sheet with a red double margin. It slides in from the right over 0.18 s from `a`, with speed streaks. Box defaults to the frame. */
export function ledger(g, t, a, { slide = true, x = 0, y = 0, w = W, h = H, color = C.panel, margin = true } = {}) {
  const k = slide ? eo(seg(t, a, a + .18)) : 1, ox = (1 - k) * 140;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = color; g.fillRect(x, y, w, h);
  g.translate(ox, 0);
  g.strokeStyle = C.rule; g.lineWidth = 2;
  for (let yy = y + 120; yy < y + h; yy += 54) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  if (margin) { g.strokeStyle = C.margin; [78, 86].forEach((mx) => { g.beginPath(); g.moveTo(x + mx, y); g.lineTo(x + mx, y + h); g.stroke(); }); }
  g.restore();
  if (slide && k < 1) { g.fillStyle = `rgba(255,194,26,${(1 - k) * .5})`; for (let i = 0; i < 6; i++) g.fillRect(x + w - (1 - k) * 900 - i * 120, y + 140 + i * 150, 600 * (1 - k), 3); }
  return ox;
}
/** A picture of the flow's own (a captured screen, a still) cover-fitted into a box, pushed by z around (fx, fy), graded and warmed. */
export function plate(g, img, x, y, w, h, z = 1, fx = .5, fy = .5, filt = GRADE) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(w / iw, h / ih) * z, dw = iw * k, dh = ih * k;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.filter = filt; g.drawImage(img, clamp(x + w / 2 - fx * dw, x + w - dw, x), clamp(y + h / 2 - fy * dh, y + h - dh, y), dw, dh); g.filter = 'none';
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,170,70,.06)'; g.fillRect(x, y, w, h);
  g.restore();
}
/** The dark under the caption card. */
export function shade(g, top = 560, a = .84) {
  const gr = g.createLinearGradient(0, top, 0, H); gr.addColorStop(0, 'rgba(14,14,12,0)'); gr.addColorStop(.55, `rgba(14,14,12,${a * .7})`); gr.addColorStop(1, `rgba(14,14,12,${a})`);
  g.fillStyle = gr; g.fillRect(0, top, W, H - top);
  const r = g.createRadialGradient(0, H, 0, 0, H, 1100); r.addColorStop(0, 'rgba(14,14,12,.45)'); r.addColorStop(1, 'rgba(14,14,12,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
}
export function topShade(g) { const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, 'rgba(14,14,12,.55)'); gr.addColorStop(1, 'rgba(14,14,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 200); }
/** Both shades: 'v' over a picture, 'c' the lighter one over a data card. Draw after the picture, before the caption. */
export function veil(g, kind = 'v') { if (kind === 'c') shade(g, 820, .6); else { shade(g); topShade(g); } }
/** A one or two frame white flash, for the turn and the freeze. */
export function flash(g, t, t0, dur = 0.12) { const k = seg(t, t0, t0 + dur); if (k <= 0 || k >= 1) return; g.fillStyle = `rgba(255,255,255,${(1 - k) * .9})`; g.fillRect(0, 0, W, H); }
/** The camera for graphics: a slow push around a point. g.save() before, g.restore() after. */
export function camPush(g, t, a, b, z0 = 1, z1 = 1.03, cx = W / 2, cy = H / 2) { const z = lerp(z0, z1, eio(seg(t, a, b))); g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); return z; }

/** A number with fixed-width digit cells, so a rolling counter never jitters. Returns its width. */
export function num(g, s, x, y, size, color, align = 'left') {
  g.font = big(size); const cw = g.measureText('0').width;
  const wOf = (ch) => /[0-9]/.test(ch) ? cw : g.measureText(ch).width;
  let total = 0; for (const ch of s) total += wOf(ch);
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  g.fillStyle = color; g.textBaseline = 'alphabetic';
  for (const ch of s) { const w = wOf(ch); g.textAlign = 'center'; g.fillText(ch, cx + w / 2, y); cx += w; }
  return total;
}
/** A counter rolling to `value` between a and b with ease-out; it turns `color` when it arrives. Returns its width. */
export function counter(g, t, a, b, value, x, y, size, color = C.honey, { align = 'left', rolling = C.ink, suffix = '' } = {}) {
  const k = eo(seg(t, a, b));
  return num(g, fmt(value * k) + suffix, x, y, size, k >= 1 ? color : rolling, align);
}

/** Channel bug, top left: a yellow block with the channel's name, the topic, and a small Latin line. */
export function bug(g, k, name, topic, latin = '') {
  if (k <= 0) return;
  g.save(); g.globalAlpha *= k; const x = 96, y = 52;
  const w1 = tw(g, name, big(30)) + 32, w2 = tw(g, topic, big(26)) + 32 + (latin ? tw(g, latin, `700 17px ${F.lat}`) + 14 : 0);
  g.fillStyle = C.honey; g.fillRect(x, y, w1, 46); text(g, name, x + w1 / 2, y + 34, big(30), C.bg, 'center');
  g.fillStyle = 'rgba(14,14,12,.62)'; g.fillRect(x + w1, y, w2, 46);
  const wt = tw(g, topic, big(26)); text(g, topic, x + w1 + 16, y + 33, big(26), C.ink);
  if (latin) text(g, latin, x + w1 + 30 + wt, y + 31, `700 17px ${F.lat}`, C.honey);
  g.restore();
}
/** Source tag: slides in from the left under the bug in 0.2 s. A figure never appears without it. */
export function sourceTag(g, t, t0, label, word = '출처') {
  const k = eo(seg(t, t0, t0 + .2)); if (k <= 0) return; g.save(); g.globalAlpha *= k; const x = 96 - (1 - k) * 40, y = 108;
  const w1 = tw(g, word, big(22)) + 20, w2 = tw(g, label, `500 21px ${F.kr}`) + 22;
  g.fillStyle = C.ink; g.fillRect(x, y, w1, 36); text(g, word, x + 10, y + 26, big(22), C.bg);
  g.fillStyle = 'rgba(14,14,12,.82)'; g.fillRect(x + w1, y, w2, 36); text(g, label, x + w1 + 11, y + 25, `500 21px ${F.kr}`, C.ink); g.restore();
}
/** Picture credit, top right, on a half-dark chip. */
export function credit(g, s) {
  if (!s) return; const f = `500 19px ${F.kr}`, w = tw(g, s, f);
  g.fillStyle = 'rgba(14,14,12,.5)'; g.fillRect(W - 72 - w - 16, 54, w + 16, 30); text(g, s, W - 80, 75, f, 'rgba(247,245,239,.86)', 'right');
}
/** Lower third: a yellow bar, a label and one small line. For a place, a date or a name, never the main sentence. */
export function lowerThird(g, read, t, t0, main, sub, x = 120, y = 742) {
  const k = eo(seg(t, t0, t0 + .22)); if (k <= 0) return;
  const w = Math.max(tw(g, main, big(40)), tw(g, sub, `400 22px ${F.lat}`)) + 48;
  g.save(); g.beginPath(); g.rect(x, y - 4, w * k + 10, 110); g.clip();
  g.fillStyle = C.honey; g.fillRect(x, y, 8, 96); g.fillStyle = 'rgba(14,14,12,.78)'; g.fillRect(x + 8, y, w, 96);
  text(g, main, x + 30, y + 48, big(40), C.ink); text(g, sub, x + 30, y + 82, `400 22px ${F.lat}`, C.dim); g.restore();
  if (read && k >= 1) read('lt:' + main, main, x + 30, y + 12, tw(g, main, big(40)), 44);
}

function chunkW(g, p, size) { let w = 0; for (const q of p.split(/(\{[^}]+\})/).filter(Boolean)) { const hot = q[0] === '{'; w += tw(g, hot ? q.slice(1, -1) : q, big(size)) + (hot ? 24 : 0); } return w; }
/**
 * The caption card. cap = { a, b, text, sub, big, id }: `text` is one line split into chunks with `|`, one keyword in
 * `{braces}`; each chunk slams 0.12 s after the one before; a yellow block wipes in behind the keyword. `sub` is the
 * small second line. `big` (1.25) is for a verdict. The line is reported to `read` once every chunk has landed.
 */
export function capCard(g, read, cap, t) {
  const { a, b = Infinity, text: line, sub = '', big: bigK = 1, id = 'cap' } = cap; if (t < a || t >= b) return;
  const size = CAP.size * bigK, parts = line.split('|'), y = CAP.y - (bigK > 1 ? 40 : 0); let cx = CAP.x;
  parts.forEach((p, i) => {
    const t0 = a + .04 + i * .12, w = chunkW(g, p, size);
    slam(g, t, t0, cx, y, () => {
      let x = 0;
      for (const q of p.split(/(\{[^}]+\})/).filter(Boolean)) {
        const hot = q[0] === '{', s = hot ? q.slice(1, -1) : q, ws = tw(g, s, big(size));
        if (hot) { const wk = eo(seg(t, t0 + .05, t0 + .17)); g.fillStyle = C.honey; g.fillRect(x - 12, -size * .9, (ws + 24) * wk, size * 1.1); }
        else { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20; g.shadowOffsetY = 4; }
        text(g, s, x, 0, big(size), hot ? C.bg : C.ink); g.shadowColor = 'transparent'; g.shadowOffsetY = 0; x += ws + (hot ? 24 : 0);
      }
    });
    cx += w + size * .05;
  });
  const ke = eo(seg(t, a + .1, a + .28));
  if (sub) { g.save(); g.globalAlpha *= ke; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 12; text(g, sub, CAP.x, CAP.subY + (bigK > 1 ? 4 : 0) + (1 - ke) * 10, `400 ${CAP.sub}px ${F.lat}`, C.ink); g.restore(); }
  if (read && t >= a + .04 + (parts.length - 1) * .12 + .13) read(id, line.replace(/[|{}]/g, ''), CAP.x - 12, y - size * .9, cx - CAP.x + 12, size * 1.1);
}

/** A label block: a word on a filled block that wipes in left to right from t0 (0.12 s). Left-top at (x, y). Returns its width. */
export function block(g, t, t0, s, x, y, size, { fill = C.honey, color = C.bg, off = C.ink, pad = .33 } = {}) {
  const w = tw(g, s, big(size)) + size * pad * 2, h = size * 1.4, k = eo(seg(t, t0, t0 + .12));
  if (k > 0) { g.fillStyle = fill; g.fillRect(x, y, w * k, h); }
  if (k > 0 && k < 1) { text(g, s, x + size * pad, y + size * 1.09, big(size), off); g.save(); g.beginPath(); g.rect(x, y, w * k, h); g.clip(); text(g, s, x + size * pad, y + size * 1.09, big(size), color); g.restore(); }
  else text(g, s, x + size * pad, y + size * 1.09, big(size), k >= 1 ? color : off);
  return w;
}
/** A bar growing from the left (0.3 s, or 0.6 s for the one that is the point). */
export function bar(g, t, t0, x, y, w, h, { color = C.flat, d = .3 } = {}) { const k = eio(seg(t, t0, t0 + d)); if (k > 0) { g.fillStyle = color; g.fillRect(x, y, w * k, h); } return k; }
/** The key point of a chart: a dot and one expanding ring (0.7 s). */
export function ping(g, t, t0, x, y, r = 14, color = C.honey) {
  if (t < t0) return; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  const k = seg(t, t0, t0 + .7); if (k < 1) { g.strokeStyle = color; g.globalAlpha *= 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r + 60 * eo(k), 0, 7); g.stroke(); g.globalAlpha = 1; }
}
/** Split-screen divider: a 4 px yellow line that drops first. */
export function divider(g, x, k) { g.fillStyle = C.honey; g.fillRect(x - 2, 0, 4, H * eo(k)); }
/** Freeze-frame brackets closing in on a subject (k 0..1). */
export function brackets(g, cx, cy, w, h, k, L = 46) {
  const bw = lerp(w * 1.4, w, k), bh = lerp(h * 1.4, h, k);
  g.save(); g.globalAlpha *= k; g.strokeStyle = C.honey; g.lineWidth = 6;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + sx * bw / 2, y = cy + sy * bh / 2; g.beginPath(); g.moveTo(x, y - sy * L); g.lineTo(x, y); g.lineTo(x - sx * L, y); g.stroke(); }
  g.restore();
}
/** Timecode chip with a pause mark, top right. */
export function timecode(g, s, k) {
  g.save(); g.globalAlpha *= k; g.fillStyle = 'rgba(14,14,12,.7)'; g.fillRect(W - 300, 100, 220, 44);
  g.fillStyle = C.loss; g.fillRect(W - 284, 112, 8, 20); g.fillRect(W - 270, 112, 8, 20);
  num(g, s, W - 96, 132, 26, C.ink, 'right'); g.restore();
}
/** A lit panel border: bright on the hit, settling in 0.3 s. */
export function lit(g, t, hit, x, y, w, h) { if (t < hit) return; const kf = 1 - seg(t, hit, hit + .3); g.strokeStyle = `rgba(255,194,26,${.5 + .5 * kf})`; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, w - 8, h - 8); }
