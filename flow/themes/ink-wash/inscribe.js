// Adapted from Lemo-Opuscar styles/ink-wash/demo (MIT): subs.js.
// The demo's inscriptions were Cormorant Garamond italic, a font that is not installed here. This version takes the
// font as an option (Korean in Noto Serif CJK KR), works at any layer scale, and returns the text's box in layer
// pixels so the flow can report it with read().
// An inscription (题跋) sits in the painting's empty paper: burnt-ink type with a small vermilion square at the start
// of each line. It appears wet (in the wet layer, where the compositor bleeds it) and dries sharp.
import { clamp } from '/core/lib.js';
import { VERM } from './seal.js';

export const FONT = { ko: '600 # "Noto Serif CJK KR"', en: 'italic 400 # "Liberation Serif"' };

/** inscribe(L, text, x, y, a, { size, font, k }): x, y the baseline of the first line in frame pixels; a 0..1; k the layer scale. Returns { x, y, w, h } in frame pixels. */
export function inscribe(L, text, x, y, a = 1, o = {}) {
  const size = o.size || 46, k = o.k ?? 1, lines = text.split('\n'), font = (o.font || FONT.ko).replace('#', `${size * k}px`);
  let w = 0;
  if (a > 0) {
    const wetK = o.wetK ?? clamp(1 - a) * .8;
    for (const [ctx, kk] of [[L.cw, wetK], [L.cd, 1 - wetK * .6]]) {
      ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = clamp(a * kk * .9); ctx.fillStyle = '#000';
      ctx.font = font.replace(`${size * k}px`, `${size}px`); ctx.textBaseline = 'alphabetic';
      lines.forEach((ln, i) => { ctx.fillText(ln, x + size * .62, y + i * size * 1.22); w = Math.max(w, ctx.measureText(ln).width); });
      ctx.restore();
    }
    const s = size * .32, cc = L.cc;
    cc.save(); cc.setTransform(k, 0, 0, k, 0, 0); cc.globalAlpha = clamp(a * .92); cc.fillStyle = `rgb(${VERM.join(',')})`;
    cc.fillRect(x, y - size * .36 - s / 2, s, s); cc.restore();
  }
  return { x: x + size * .62, y: y - size * .86, w, h: size * 1.1 + (lines.length - 1) * size * 1.22 };
}
