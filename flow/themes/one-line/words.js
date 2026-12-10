// Written-on words: a line of text appears left to right behind a soft paper-coloured halo, in the ink's colour.
// Adapted from Lemo-Opuscar styles/one-line/demo (subs.js; MIT). Changed here: the film's subtitles, title and end card
// are gone; one helper writes any line at a place on the paper (through the camera) or on the screen, and reports it
// to the flow check once it is fully written. The demo's handwriting faces are not installed, so the face is a light
// Korean sans, close to a pen line of one weight.
import { clamp, ss } from '/core/lib.js';

export const FACE = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
export const FONTS = [`300 48px ${FACE}`, `500 48px ${FACE}`];
const INK = 'rgba(29,26,23,';

/**
 * Write `text` centred at screen point (x, y). o: { size (px), t0 (when the writing starts), t (now), weight,
 * alpha, read, id }. The writing takes 0.2 s + 17 ms per character. Returns how much is written, 0..1.
 */
export function written(ctx, text, x, y, o) {
  const size = o.size ?? 48, write = clamp((o.t - o.t0) / Math.min(0.85, 0.2 + text.length * 0.017));
  if (write <= 0) return 0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `${o.weight ?? 300} ${size}px ${FACE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(text).width, x0 = x - w / 2;
  ctx.beginPath(); ctx.rect(x0 - 24, y - size * 1.3, (w + 48) * ss(write), size * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(244,239,228,0.9)'; ctx.lineWidth = size * 0.26; ctx.lineJoin = 'round'; ctx.filter = 'blur(3px)'; ctx.strokeText(text, x, y); ctx.filter = 'none';
  ctx.fillStyle = INK + (o.alpha ?? 0.84) + ')'; ctx.fillText(text, x, y);
  ctx.restore();
  if (write >= 1 && o.read) o.read(o.id, text, x0, y - size * 0.86, w, size);
  return write;
}
