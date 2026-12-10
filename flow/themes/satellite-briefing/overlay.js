// The analyst layer: hairlines, brackets, ticks, labels with leaders, the one reading, the instruments.
// Adapted from Lemo-Opuscar styles/satellite-briefing/demo (overlay.js; MIT). Changed here: fonts are installed ones
// (a condensed grotesk, a monospace, the Korean sans and serif), text reports itself to the flow check through
// `read` instead of a registry of its own, paths take ground [x, y] points through engine.js `project`, and the
// film's transcript strip is gone (a flow has no voice). Added: `reticle` and `leader`, which the demo drew inline.
import { project } from './engine.js';

export const C = {
  ink: '#F2F5F6', inkDim: 'rgba(242,245,246,.55)', amber: '#FFBE55', halo: 'rgba(3,6,8,.82)',
  claim: 'rgb(46,112,206)', claimLine: '#A9D2FF', claimInk: '#D6EAFF', plate: 'rgba(6,9,12,.62)',
};
// font roles: bc a light condensed grotesk for readings (Ubuntu Sans is variable: pass stretch 'condensed' to text()), pm a monospace for instruments and dates,
// kr the sans for labels in Korean, serif only for a claim layer and a title.
export const F = {
  bc: (w, px) => `${w} ${px}px "Ubuntu Sans", "Liberation Sans Narrow", sans-serif`,
  pm: (w, px) => `${w} ${px}px "DejaVu Sans Mono", monospace`,
  kr: (w, px) => `${w} ${px}px "Noto Sans CJK KR", sans-serif`,
  serif: (w, px) => `${w} ${px}px "Noto Serif CJK KR", serif`,
};

// One string. With `read` and `id` it is registered for the check once it is mostly visible (seen > 0.5).
// rep: what the check should read for a counter that is still rolling (its landing value).
export function text(ctx, s, x, y, { font = F.kr(500, 30), col = C.ink, align = 'left', track = 0, halo = 7, alpha = 1, read = null, id = null, base = 'alphabetic', rep = null, seen = null, stretch = 'normal' } = {}) {
  if (alpha <= 0.003 || !s) return 0;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.font = font; ctx.fontStretch = stretch; ctx.textAlign = align; ctx.textBaseline = base; ctx.letterSpacing = track + 'px';
  const m = ctx.measureText(s), w = m.width;
  if (halo) { ctx.shadowColor = C.halo; ctx.shadowBlur = halo; }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
  if (halo) { ctx.shadowBlur = halo * 0.35; ctx.fillText(s, x, y); }
  ctx.restore();
  if (read && id && (seen ?? alpha) > 0.5) {
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const asc = m.actualBoundingBoxAscent || 20, des = m.actualBoundingBoxDescent || 6;
    read(id, rep ?? s, x0, y - asc, w, asc + des);
  }
  return w;
}
export function measure(ctx, s, font, track = 0, stretch = 'normal') {
  ctx.save(); ctx.font = font; ctx.fontStretch = stretch; ctx.letterSpacing = track + 'px'; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// a hairline with a dark halo. path() traces it in frame pixels.
export function hair(ctx, path, { w = 1.4, col = C.ink, alpha = 1, halo = 3.2, haloCol = 'rgba(3,6,8,.45)', dash = null, off = 0, cap = 'butt' } = {}) {
  if (alpha <= 0.003) return;
  ctx.save(); ctx.globalAlpha *= Math.min(1, alpha); ctx.lineJoin = 'round'; ctx.lineCap = cap;
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = off; }
  if (halo) { ctx.beginPath(); path(); ctx.strokeStyle = haloCol; ctx.lineWidth = w + halo; ctx.stroke(); }
  ctx.beginPath(); path(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  ctx.restore();
}
// ground polyline -> frame path. keep(x, y) can hide parts (an outline printing behind the scan); frac draws it on.
export function pathG(ctx, cam, line, { keep = null, frac = 1, close = false } = {}) {
  if (!line || line.length === 0) return;
  let pen = false; const n = line.length, lim = Math.max(1, Math.floor(n * frac));
  for (let i = 0; i < lim; i++) {
    const [gx, gy] = line[i];
    if (keep && !keep(gx, gy)) { pen = false; continue; }
    const [x, y, vis] = project(cam, gx, gy);
    if (!vis) { pen = false; continue; }
    if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
  }
  if (close && frac >= 1 && !keep) ctx.closePath();
}
// a ground box as a dense outline (so it bends with the camera and can be printed or drawn on)
export function boxLine([x0, y0, x1, y1], n = 24) {
  const pts = [], side = (a, b) => { for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  side([x0, y0], [x1, y0]); side([x1, y0], [x1, y1]); side([x1, y1], [x0, y1]); side([x0, y1], [x0, y0]); pts.push([x0, y0]);
  return pts;
}
export function brackets(ctx, x0, y0, x1, y1, { len = 26, w = 1.6, alpha = 1, col = C.ink } = {}) {
  hair(ctx, () => {
    const L = Math.min(len, (x1 - x0) / 2, (y1 - y0) / 2);
    ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
    ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
    ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
    ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
  }, { w, alpha, col, halo: 2.4 });
}
// lock-on brackets around a ground box: the frame-space bounds of its projected corners, grown by pad px
export function reticle(ctx, cam, [x0, y0, x1, y1], { pad = 10, ...o } = {}) {
  const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => project(cam, x, y));
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const b = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  brackets(ctx, ...b, o);
  return b;
}
export function tick(ctx, x, y, r, { alpha = 1, w = 1.4 } = {}) {
  hair(ctx, () => { ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); }, { w, alpha });
}
// a leader from a ground point to a frame point, drawn on with p
export function leader(ctx, cam, [gx, gy], [x, y], p = 1, o = {}) {
  const [ax, ay] = project(cam, gx, gy);
  hair(ctx, () => { ctx.moveTo(ax, ay); ctx.lineTo(ax + (x - ax) * p, ay + (y - ay) * p); }, { w: 1.2, ...o });
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1; ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// one reading: small label above, the big amber value, an optional unit, a rule, an optional note; left aligned at (x, y)
export function readout(ctx, x, y, { label = '', value = '', unit = '', note = '', alpha = 1, read = null, id = 'readout', size = 112, col = C.amber, rep = null, dim = 1 } = {}) {
  if (alpha <= 0.003) return;
  text(ctx, label, x + 2, y - size * 0.86, { font: F.kr(500, 32), track: 1, alpha: alpha * 0.94, read, id: id + '-label' });
  const w = text(ctx, value, x, y, { font: F.bc(300, size), stretch: 'condensed', col, track: -1, alpha: alpha * dim, halo: 12, read, id: id + '-value', rep, seen: alpha });
  if (unit) text(ctx, unit, x + w + 10, y, { font: F.kr(500, Math.round(size * 0.36)), col, alpha, halo: 8, read, id: id + '-unit' });
  hair(ctx, () => { ctx.moveTo(x + 2, y + 22); ctx.lineTo(x + 2 + Math.max(220, w + 60), y + 22); }, { w: 1, alpha: alpha * 0.55, halo: 0 });
  if (note) text(ctx, note, x + 2, y + 58, { font: F.kr(400, 28), col: 'rgba(242,245,246,.82)', alpha, track: 0.5, read, id: id + '-note' });
}
// a scale bar in a corner, from the same camera: the longest round number of ground units under maxPx
export function scaleBar(ctx, x, y, pxPerUnit, { unit = 'PX', maxPx = 220, alpha = 1 } = {}) {
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  let n = steps[0]; for (const s of steps) if (s * pxPerUnit <= maxPx) n = s;
  const L = n * pxPerUnit;
  hair(ctx, () => { ctx.moveTo(x, y - 8); ctx.lineTo(x, y); ctx.lineTo(x + L, y); ctx.lineTo(x + L, y - 8); }, { w: 1.6, alpha });
  text(ctx, `${n} ${unit}`, x, y - 16, { font: F.pm(400, 22), alpha, halo: 5 });
}
