// Adapted from Lemo-Opuscar styles/pop-art/demo (MIT).
// The demo keeps its type helpers inside the film file (main.js). These three are cut out of it:
// `screen` (draw in frame pixels, not page units), `printType` (a headline printed colour first, key second)
// and `label` (the paper slip with an offset colour block). The film's wall, shots, subtitles and sound are not here.
// Changes: the helpers take the printer from makeSlips(pop); the default font is an installed one, not Anton.
import { T, rectPts } from '/themes/pop-art/pop.js';
import { seg, eo } from '/core/lib.js';

export const FONT = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';

export function makeSlips(pop) {
const screen = (fn) => { pop.save(); [pop.P, pop.L, pop.S].forEach(c => c.setTransform(1, 0, 0, 1, 0, 0)); fn(); pop.restore(); };
function printType(str, x, y, o, p) {
  if (p <= 0) return;
  const e = eo(seg(p, 0, .7));
  const dx = (o.fromX ?? 90) * (1 - e), dy = (o.fromY ?? -40) * (1 - e);
  const base = { size: o.size, font: o.font || FONT, weight: o.weight ?? 900, align: o.align || 'left', letter: o.letter, rot: o.rot || 0 };
  if (o.drop) pop.text(str, x + o.drop[0] - dx * .6, y + o.drop[1] - dy * .6, { ...base, fill: o.dropInk || T.red });
  pop.text(str, x + dx, y + dy, { ...base, fill: o.ink || T.yellow });
  if (p > .45 && o.outline !== 0) pop.text(str, x, y, { ...base, outline: o.outline ?? Math.max(3, o.size * .045), spot: 'rgba(0,0,0,0)', read: 'type:' + str });
}
// a paper label with a red offset plate: the film's caption block. lines: [{s, size, font, ink}]
function label(x, y, lines, p, o = {}) {
  if (p <= 0) return;
  const padX = o.padX ?? 34, padY = o.padY ?? 24, gap = o.gap ?? 10;
  const ws = lines.map(l => pop.measure(l.s, { size: l.size, font: l.font || FONT, weight: l.weight ?? 900, letter: l.letter }));
  const w = Math.max(...ws) + padX * 2, h = lines.reduce((a, l) => a + l.size * (l.lh ?? 1.12), 0) + gap * (lines.length - 1) + padY * 2;
  const e = eo(seg(p, 0, .55)), k = o.instant ? Math.max(.01, seg(p, 0, .65)) : seg(p, .35, 1);
  const ax = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  pop.save(); pop.translate(ax + w / 2, y + h / 2); pop.rotate(o.rot || 0); pop.translate(-(ax + w / 2), -(y + h / 2));
  const off = o.shadow ?? 12;
  const sx = (1 - e) * -70, sy = (1 - e) * 30;
  pop.fill(rectPts(ax + off + sx, y + off + sy, w, h), o.shadowInk || T.red);
  pop.fill(rectPts(ax + (1 - e) * 50, y - (1 - e) * 26, w, h), o.bg || T.white);
  if (p > .3 || o.instant) pop.outline(rectPts(ax, y, w, h), o.lw ?? 5);
  let yy = y + padY;
  lines.forEach((l, n) => {
    const lh = l.size * (l.lh ?? 1.12);
    const lx = o.align === 'center' ? ax + w / 2 : ax + padX;
    if (k > 0) {
      const ke = o.instant ? eo(k) : eo(seg(k, n * .12, n * .12 + .5));
      pop.text(l.s, lx + (1 - ke) * 26, yy + lh / 2 + 1, { size: l.size, font: l.font || FONT, weight: l.weight ?? 900, align: o.align === 'center' ? 'center' : 'left', letter: l.letter, read: 'label:' + l.s, ...(l.ink ? { fill: l.ink } : {}) });
    }
    yy += lh + gap;
  });
  pop.restore();
}
return { screen, printType, label };
}
