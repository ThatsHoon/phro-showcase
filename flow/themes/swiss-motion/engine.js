// Swiss Motion Graphics: flat paper, black type and bars, light greys and one signal colour on a twelve-column grid.
// Adapted from Lemo-Opuscar styles/swiss-motion/demo (ease.js, film.js; MIT). Changed here: the film's scenes, score and
// voice timing are gone, the font is an installed neo-grotesque with a Korean fallback, and the drawing helpers take
// their size from the flow's canvas and report must-read text to the flow check.
import { W, H, UNIT } from '/core/flow.js';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));

function cubicBezier(x1, y1, x2, y2) {
  const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  return (t) => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 30; i++) { const x = bx(u); if (Math.abs(x - t) < 1e-6) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; }
    return by(u);
  };
}
/** The only ease of the style. Everything else is linear. */
export const E = cubicBezier(0.7, 0, 0.2, 1);

export const BPM = 120, BEAT = 60 / BPM, E8 = BEAT / 2, E16 = BEAT / 4;
/** Lands in place at t1, starting d seconds earlier (an eighth note by default). */
export const snap = (t, t1, d = E8) => E(seg(t, t1 - d, t1));
/** A linear segment: lines being drawn, playheads, the exception. */
export const lin = (t, a, b) => seg(t, a, b);
/** A rise in n eased steps, "one module at a time". */
export function steps(t, a, b, n) {
  const p = seg(t, a, b) * n, i = Math.floor(p);
  return i >= n ? 1 : (i + E(p - i)) / n;
}
/** Snap track: keys = [[t_arrive, value, dur?], ...]; a value is a number or an array. */
export function track(keys) {
  return (t) => {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, d = E8] = keys[i];
      if (t < t1 - d) break;
      const p = snap(t, t1, d);
      v = Array.isArray(v1) ? v1.map((x, j) => lerp(v[j], x, p)) : lerp(v, v1, p);
      if (p < 1) break;
    }
    return v;
  };
}

export const C = { page: '#EAE9E5', paper: '#FFFFFF', ink: '#111111', signal: '#E30613', grid: '#CFCEC9', pgrid: '#E2E1DC', grey: '#CFCEC9', mute: '#77766F' };
/** One signal colour for the whole flow: red, orange, ultramarine or green. Call once at the top. */
export function setSignal(hex) { C.signal = hex; }

// Frame grid: 12 columns, a margin, a gutter. Every x of a flow comes from col().
export const M = Math.round(96 * UNIT), GUT = Math.round(24 * UNIT), COLW = (W - 2 * M - 11 * GUT) / 12;
/** Left edge of column i (0..11); col(i, n) is the width of n columns with their gutters. */
export const col = (i) => M + i * (COLW + GUT);
export const span = (n) => n * COLW + (n - 1) * GUT;

export const FAMILY = '"Liberation Sans", Arimo, Helvetica, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
/** Sets the one family at a weight and size; large sizes are tracked in 2%. Measure after calling it. */
export function font(g, weight, size) {
  g.font = `${weight} ${size}px ${FAMILY}`;
  g.letterSpacing = size >= 90 ? `${(-size * 0.022).toFixed(1)}px` : '0px';
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}

/** The page ground. Draw first. */
export function page(g) { g.fillStyle = C.page; g.fillRect(0, 0, W, H); }

/** The frame's column lines growing down the page with p (linear). */
export function columns(g, p = 1, { color = C.grid, from = 0, to = 12 } = {}) {
  if (p <= 0) return;
  g.fillStyle = color;
  for (let i = from; i <= to; i++) { const x = i < 12 ? col(i) : col(11) + COLW; g.fillRect(Math.round(x), 0, 1, H * p); }
}

/** A sheet of paper that arrives by a wipe from the left (p) and may carry a module grid of cols x rows. */
export function paper(g, x, y, w, h, p = 1, { cols = 0, rows = 0, lines = 1 } = {}) {
  if (p <= 0) return;
  g.fillStyle = C.paper; g.fillRect(x, y, w * p, h);
  if (!cols && !rows) return;
  g.save(); g.beginPath(); g.rect(x, y, w * p, h); g.clip(); g.fillStyle = C.pgrid;
  for (let c = 1; c < cols; c++) g.fillRect(Math.round(x + (w / cols) * c), y, 1, h * lines);
  for (let r = 1; r < rows; r++) g.fillRect(x, Math.round(y + (h / rows) * r), w * lines, 1);
  g.restore();
}

/** A flat bar that grows from its left edge (or `from: 'bottom'`) with p. Overdrawn 1 px so merged bars show no seam. */
export function bar(g, x, y, w, h, p = 1, { color = C.ink, from = 'left' } = {}) {
  if (p <= 0) return;
  g.fillStyle = color;
  if (from === 'bottom') g.fillRect(x, y + h * (1 - p), w + 1, h * p + 1);
  else g.fillRect(x, y, w * p + 1, h + 1);
}

/** A 1 px rule growing along its length. */
export function rule(g, x, y, w, p = 1, color = C.ink) { if (p > 0) { g.fillStyle = color; g.fillRect(x, y, w * p, 1); } }

/** A playhead or any line drawn linearly: from (x0, y0) to (x1, y1), `width` px. */
export function stroke(g, x0, y0, x1, y1, p = 1, { color = C.signal, width = 4 } = {}) {
  if (p <= 0) return;
  g.save(); g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(x0, y0); g.lineTo(lerp(x0, x1, p), lerp(y0, y1, p)); g.stroke(); g.restore();
}

/** The signal disc. It is the one element allowed off the grid. */
export function disc(g, cx, cy, r, p = 1, color = C.signal) {
  if (p <= 0) return;
  g.fillStyle = color; g.beginPath(); g.arc(cx, cy, r * p, 0, Math.PI * 2); g.fill();
}

/**
 * Text that rises out of a clip from below its baseline with p and leaves upward with q. Set font() first.
 * Entrances are clip-reveals, never fades. With `read` and an id, the text is reported to the flow check once it has landed.
 */
export function reveal(g, read, id, text, x, y, p = 1, q = 0, color = C.ink) {
  if (p <= 0 || q >= 1) return 0;
  const m = g.measureText(text), size = parseFloat(g.font.match(/([\d.]+)px/)[1]), w = m.width;
  g.save(); g.beginPath(); g.rect(x - 2, y - size * 1.02, w + size * 0.1 + 4, size * 1.3); g.clip();
  g.fillStyle = color; g.fillText(text, x, y + (1 - p) * size * 1.05 - q * size * 1.3);
  g.restore();
  if (read && id && p >= 0.999 && q <= 0) read(id, text, x, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  return w;
}

/** A giant numeral, optically flush left at x, climbing to its baseline in eased steps (up) and dropping out (down). */
export function numeral(g, text, x, base, size, up = 1, down = 0, color = C.ink) {
  if (up <= 0 || down >= 1) return;
  font(g, 700, size);
  const m = g.measureText(text), h = m.actualBoundingBoxAscent + size * 0.04;
  g.save(); g.beginPath(); g.rect(x - size * 0.1, base - h, m.width + size * 0.3, h + size * 0.03); g.clip();
  g.fillStyle = color; g.fillText(text, x + m.actualBoundingBoxLeft, base + (1 - up) * (h + 4) + down * (h + 4));
  g.restore();
}

/** A caption row: a 1 px rule and small notes at the given x positions. Notes are texture, not must-read text. */
export function caption(g, x, y, w, notes, p = 1, q = 0) {
  rule(g, x, y, w, p * (1 - q));
  font(g, 500, Math.round(19 * UNIT));
  notes.forEach(([nx, text]) => reveal(g, null, null, text, nx, y + 30 * UNIT, p, q));
}

/** Knife cut: a thin line crosses the box (first half of p), then the box collapses to its midline. Call draw(k) with k = 1..0. */
export function cut(g, x, y, w, h, p, draw) {
  const line = seg(p, 0, 0.5), fold = E(seg(p, 0.5, 1));
  if (fold < 1) { g.save(); g.beginPath(); g.rect(x, y + (h / 2) * fold, w, h * (1 - fold)); g.clip(); draw(1 - fold); g.restore(); }
  if (p > 0 && p < 1) { g.fillStyle = C.ink; g.fillRect(x, y + h / 2, w * line, 2); }
}

/** 2D camera: centre, zoom, rotation. cam(g, [cx, cy, zoom, rot]) then draw in world coordinates; g.restore() after. */
export function cam(g, [cx, cy, zoom = 1, rot = 0]) {
  g.save(); g.translate(W / 2, H / 2); g.rotate(rot); g.scale(zoom, zoom); g.translate(-cx, -cy);
}
