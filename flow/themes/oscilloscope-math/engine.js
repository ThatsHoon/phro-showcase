// Oscilloscope Math: mathematics drawn by an electron beam on a phosphor screen. Thin glowing green lines on near
// black, a dotted graticule that refines as the camera zooms, monospace readouts, amber cursors for measurements.
// Written for phro-showcase from Lemo-Opuscar styles/oscilloscope-math (STYLE.md, DEMO.md; demo code MIT). The demo
// rendered its picture with Manim and a numpy/OpenCV phosphor pass in Python, which is not in the clone; this engine
// redraws the same grammar on the 2D canvas: world camera with log zoom, light channels with bloom, graticule levels
// of 5, epicycle chain with drawn afterglow, traces dimmed on steep segments, text traced by the beam, cursors,
// readouts, power-on and power-off. Every frame is a function of t.
import { W, H } from '/core/flow.js';

export const C = {
  screen: '#010402', ambient: '#0B2412', beam: '#4DFF88', text: '#8DFFB0', hot: '#E6FFEC', amber: '#FFB547',
  beamRGB: [77, 255, 136], amberRGB: [255, 181, 71],
};
export const F = {
  mono: (px, w = 400) => `${w} ${px}px "Ubuntu Sans Mono"`,
  serif: (px, w = 400, it = false) => `${it ? 'italic ' : ''}${w} ${px}px "Noto Serif"`,
  kr: (px, w = 500) => `${w} ${px}px "Noto Serif CJK KR"`,
};
export const FONTS = ['400 22px "Ubuntu Sans Mono"', '400 40px "Noto Serif"', 'italic 400 40px "Noto Serif"', '500 52px "Noto Serif CJK KR"'];

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ss = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
export const eio = (p) => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
export const eo = (p) => 1 - Math.pow(1 - clamp(p), 3);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ------------------------------------------------------------------ camera: a world behind the glass
/** A camera is { cx, cy, z }: the world point at the frame centre and the zoom. Line widths and HUD never scale. */
export const w2s = (c, x, y) => [(x - c.cx) * c.z + W / 2, (y - c.cy) * c.z + H / 2];
/** Fly from camera a towards world point p, zoom in log space to z1, moving p on screen from where it was to s1. */
export function flyTo(a, p, z1, s1, u) {
  const s0 = w2s(a, p[0], p[1]), z = Math.exp(lerp(Math.log(a.z), Math.log(z1), u)), s = [lerp(s0[0], s1[0], u), lerp(s0[1], s1[1], u)];
  return { cx: p[0] - (s[0] - W / 2) / z, cy: p[1] - (s[1] - H / 2) / z, z };
}

// ------------------------------------------------------------------ the screen and its light channels
/**
 * scope() once in setup: the light canvas (beam, hot cores and amber are drawn here and bloomed), the text canvas
 * (faint bloom so type stays crisp), bloom buffers and a fixed dither tile.
 */
export function scope() {
  const [light, lx] = mk(W, H), [text, tx] = mk(W, H), b = [2, 4, 8].map((k) => mk(W / k, H / k));
  const [dith, dx] = mk(256, 256), id = dx.createImageData(256, 256);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  dx.putImageData(id, 0, 0);
  return { light, lx, text, tx, b, dith };
}
/** Start a frame: clear both channels. Draw beams on S.lx and type on S.tx with 'lighter' already set. */
export function begin(S) {
  for (const x of [S.lx, S.tx]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round'; }
}
/** Compose: the screen with its ambient falloff (scaled by power), collapse 0..1 squeezes the picture to a line (power-off), light with bloom (1/2, 1/4, 1/8 blurred and added), text, vignette, dither. */
export function compose(g, S, { power = 1, collapse = 0 } = {}) {
  g.fillStyle = C.screen; g.fillRect(0, 0, W, H);
  const amb = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.62);
  amb.addColorStop(0, C.ambient); amb.addColorStop(1, C.screen);
  g.globalAlpha = 0.55 * power; g.fillStyle = amb; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  g.save();
  if (collapse > 0) { const sy = Math.max(0.003, 1 - collapse); g.translate(0, H / 2 * (1 - sy)); g.scale(1, sy); }
  g.globalCompositeOperation = 'lighter';
  S.b.forEach(([c, x], i) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    x.filter = `blur(${[3, 4, 6][i]}px)`; x.drawImage(S.light, 0, 0, c.width, c.height); x.filter = 'none';
    g.globalAlpha = [0.7, 0.55, 0.45][i]; g.drawImage(c, 0, 0, W, H);
  });
  g.globalAlpha = 1; g.drawImage(S.light, 0, 0);
  g.globalAlpha = 0.25; g.drawImage(S.b[0][0], 0, 0, W, H);
  g.globalAlpha = 1; g.drawImage(S.text, 0, 0);
  g.restore(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.035; g.fillStyle = g.createPattern(S.dith, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
}
const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;

// ------------------------------------------------------------------ graticule
/**
 * Dotted minor lines every `div` world units, refined in levels of 5 as the zoom grows (the finer level fades in),
 * a solid centre axis at world y = axisY with 0.2-division ticks. Returns the current division in world units.
 */
export function graticule(S, c, { div = 100, axisY = 0, alpha = 1 } = {}) {
  const x = S.tx, lv = Math.log(c.z) / Math.log(5), L = Math.floor(lv), f = lv - L;
  const first = (d, cc, half) => Math.floor((cc - half / c.z) / d) * d;       // first grid line left of / above the frame
  const level = (d, a) => {
    const step = d * c.z; if (step < 30 || a < 0.01) return;
    x.fillStyle = rgba([141, 255, 176], 0.22 * a * alpha);
    const dot = Math.max(5, step / 10), gx0 = w2s(c, first(d, c.cx, W / 2), 0)[0], gy0 = w2s(c, 0, first(d, c.cy, H / 2))[1];
    x.beginPath();
    for (let gx = gx0; gx <= W + 1; gx += step) for (let gy = gy0 % dot; gy <= H; gy += dot) x.rect(gx - 0.8, gy - 0.8, 1.6, 1.6);
    for (let gy = gy0; gy <= H + 1; gy += step) for (let gx = gx0 % dot; gx <= W; gx += dot) x.rect(gx - 0.8, gy - 0.8, 1.6, 1.6);
    x.fill();
  };
  const d0 = div / Math.pow(5, L);
  level(d0, 1 - 0.5 * ss(seg(f, 0.4, 1)));
  level(d0 / 5, ss(seg(f, 0.25, 0.9)));
  const ay = (axisY - c.cy) * c.z + H / 2;
  if (ay > -10 && ay < H + 10) {
    x.strokeStyle = rgba([141, 255, 176], 0.5 * alpha); x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(0, ay); x.lineTo(W, ay);
    const tk = d0 * 0.2 * c.z, tx0 = w2s(c, first(d0 * 0.2, c.cx, W / 2), 0)[0];
    for (let gx = tx0; gx <= W; gx += tk) { x.moveTo(gx, ay - 5); x.lineTo(gx, ay + 5); }
    x.stroke();
  }
  return d0;
}

// ------------------------------------------------------------------ beams
/** A beam polyline in screen px. width 1.2 to 3.2; hot adds a white core. */
export function beam(S, pts, { color = C.beam, width = 2.2, alpha = 1, hot = false, dash = null } = {}) {
  const x = S.lx; if (pts.length < 2 || alpha <= 0.003) return;
  x.save(); x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = width; if (dash) x.setLineDash(dash);
  x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
  if (hot) { x.strokeStyle = C.hot; x.lineWidth = width * 0.45; x.stroke(); }
  x.restore();
}
/** A circle of light (screen centre, screen radius), drawn as far as p (0..1) from angle a0. */
export function ring(S, s, r, { color = C.beam, width = 2, alpha = 1, p = 1, a0 = -Math.PI / 2 } = {}) {
  if (alpha <= 0.003 || r < 0.5) return;
  const x = S.lx; x.save(); x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = width;
  x.beginPath(); x.arc(s[0], s[1], r, a0, a0 + 2 * Math.PI * p); x.stroke(); x.restore();
}
/** The writing point: a hot dot with a soft halo. */
export function spot(S, s, { r = 5, alpha = 1, color = C.hot } = {}) {
  const x = S.lx; x.save(); x.globalAlpha = alpha * 0.35; x.fillStyle = C.beam; x.beginPath(); x.arc(s[0], s[1], r * 2.6, 0, 7); x.fill();
  x.globalAlpha = alpha; x.fillStyle = color; x.beginPath(); x.arc(s[0], s[1], r, 0, 7); x.fill(); x.restore();
}
/**
 * A trace of y = f(u) in world units for u from u0 to u1, mapped to world x by X(u); sampled at screen resolution
 * with dense samples where it is steep, and drawn dimmer on steep segments (a fast beam leaves less light).
 * age(u) 0..1 fades older parts.
 */
export function trace(S, c, f, u0, u1, X, { color = C.beam, width = 2.2, alpha = 1, age = null } = {}) {
  const sx0 = w2s(c, X(u0), 0)[0], sx1 = w2s(c, X(u1), 0)[0], n = Math.max(2, Math.ceil(Math.abs(sx1 - sx0) * 1.5));
  const pts = []; for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n); pts.push([u, w2s(c, X(u), f(u))]); }
  const x = S.lx; x.save(); x.strokeStyle = color; x.lineWidth = width;
  const buckets = new Map();
  for (let i = 1; i < pts.length; i++) {
    const [ua, a] = pts[i - 1], [, b] = pts[i], dx = Math.abs(b[0] - a[0]) + 1e-6, dy = Math.abs(b[1] - a[1]);
    const steep = dy / (dx + dy), q = Math.round((1 - 0.42 * steep) * (age ? 1 - age(ua) : 1) * 12) / 12;
    if (q <= 0) continue;
    if (!buckets.has(q)) buckets.set(q, new Path2D());
    const p = buckets.get(q); p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]);
  }
  for (const [q, p] of buckets) { x.globalAlpha = alpha * q; x.stroke(p); }
  x.restore();
}

// ------------------------------------------------------------------ epicycles
/**
 * An epicycle chain: terms [{ r, w, ph, g }] (radius in world units, angular speed, phase, growth 0..1). Returns the
 * joints in world coordinates from centre to tip at time t (y up is negative screen y: a positive value rises).
 */
export function joints(terms, t, o = [0, 0]) {
  const out = [o.slice()]; let x = o[0], y = o[1];
  for (const k of terms) { const r = k.r * (k.g ?? 1); if (r <= 0) continue; x += r * Math.cos(k.w * t + k.ph); y -= r * Math.sin(k.w * t + k.ph); out.push([x, y]); }
  return out;
}
/** Draw the chain: circles, arms, white-hot joints, and afterglow ghosts a few ms apart fading by a power curve. */
export function chain(S, c, terms, t, { o = [0, 0], ghosts = 8, gap = 0.004, alpha = 1, born = [] } = {}) {
  for (let gI = ghosts; gI >= 0; gI--) {
    const tg = t - gI * gap, a = alpha * Math.pow(1 - gI / (ghosts + 1), 2.2) * (gI ? 0.35 : 1);
    const J = joints(terms, tg, o).map((p) => w2s(c, p[0], p[1]));
    let j = 0;
    terms.forEach((k, i) => {
      const r = k.r * (k.g ?? 1); if (r <= 0) return;
      const flash = born[i] ?? 0;
      if (!gI || i < 3) ring(S, J[j], r * c.z, { width: i ? 1.4 : 2, alpha: a * (i ? 0.75 : 0.95), color: flash > 0.05 ? C.hot : C.beam });
      j++;
    });
    beam(S, J, { width: 2.4, alpha: a, hot: !gI });
  }
  const tip = joints(terms, t, o).at(-1);
  return tip;
}

// ------------------------------------------------------------------ text on the glass
/** Monospace text on the glass (text channel). Reported to read when an id is given. */
export function mono(S, read, id, str, x, y, { size = 22, color = C.text, alpha = 1, align = 'left', channel = 'text' } = {}) {
  const ctx = channel === 'light' ? S.lx : S.tx;
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = F.mono(size); ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(str, x, y);
  const m = ctx.measureText(str); ctx.restore();
  if (read && id && alpha >= 0.9) { const l = align === 'right' ? x - m.width : align === 'center' ? x - m.width / 2 : x; read(id, str, l, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); }
  return m.width;
}
/** Readouts aligned on their '=' signs: rows [[name, value]]. */
export function readouts(S, rows, x, y, { size = 22, lh = 30, alpha = 1 } = {}) {
  const nw = Math.max(...rows.map(([n]) => n.length));
  rows.forEach(([n, v], i) => mono(S, null, null, `${n.padEnd(nw)} = ${v}`, x, y + i * lh, { size, alpha }));
}
/**
 * Text written by the beam: its outline traced (0 to 0.6 of p), then filled (to 0.85), then a white-hot flash that
 * settles. font is a canvas font string. Reported to read once it is filled.
 */
export function written(S, read, id, str, x, y, font, p, { color = C.text, align = 'left', channel = 'text' } = {}) {
  if (p <= 0) return;
  const ctx = channel === 'light' ? S.lx : S.tx;
  ctx.save(); ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(str), len = m.width * 6;
  ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.setLineDash([len * clamp(p / 0.6), len]); ctx.strokeText(str, x, y); ctx.setLineDash([]);
  const fill = ss(seg(p, 0.5, 0.85));
  if (fill > 0) { ctx.globalAlpha = fill; ctx.fillStyle = color; ctx.fillText(str, x, y); }
  const fl = seg(p, 0.85, 0.9) * (1 - seg(p, 0.9, 1));
  if (fl > 0) { ctx.globalAlpha = fl * 0.8; ctx.fillStyle = C.hot; ctx.fillText(str, x, y); }
  ctx.restore();
  if (read && id && p >= 0.85) { const l = align === 'right' ? x - m.width : align === 'center' ? x - m.width / 2 : x; read(id, str, l, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); }
}

// ------------------------------------------------------------------ the second channel: amber cursors
/** A vertical amber cursor at screen x, dashed, growing from the axis over p. */
export function vcursor(S, x, y0, y1, p = 1, alpha = 1) {
  const m = (y0 + y1) / 2, h = (y1 - y0) / 2 * eo(p);
  beam(S, [[x, m - h], [x, m + h]], { color: C.amber, width: 1.6, alpha, dash: [8, 6] });
}
export function hcursor(S, y, x0, x1, p = 1, alpha = 1) {
  const m = (x0 + x1) / 2, w = (x1 - x0) / 2 * eo(p);
  beam(S, [[m - w, y], [m + w, y]], { color: C.amber, width: 1.6, alpha, dash: [8, 6] });
}
/** A double arrow between two screen points in amber. */
export function arrow(S, a, b, alpha = 1) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hd = (p, s) => [[p[0] - s * 12 * Math.cos(ang - 0.4), p[1] - s * 12 * Math.sin(ang - 0.4)], p, [p[0] - s * 12 * Math.cos(ang + 0.4), p[1] - s * 12 * Math.sin(ang + 0.4)]];
  beam(S, [a, b], { color: C.amber, width: 1.8, alpha }); beam(S, hd(b, 1), { color: C.amber, width: 1.8, alpha }); beam(S, hd(a, -1), { color: C.amber, width: 1.8, alpha });
}

// ------------------------------------------------------------------ the instrument
/** Scale readouts for a camera: time and volts per division from world units per second and per volt. */
export function scales(div, { uPerS = 400, uPerV = 200 } = {}) {
  const ms = div / uPerS * 1000, v = div / uPerV;
  return [ms >= 1 ? `${+ms.toFixed(ms < 10 ? 1 : 0)} ms/div` : `${+(ms * 1000).toFixed(0)} µs/div`, `${v.toFixed(v < 0.1 ? 3 : 2)} V/div`];
}
/** Power-on: a dot ignites (0 to 0.35 of p), opens into a line (to 0.7), the screen comes up. Returns screen power 0..1. */
export function powerOn(S, p) {
  if (p >= 1) return 1;
  const dot = 0.45 + 0.55 * ss(seg(p, 0, 0.3)), line = eio(seg(p, 0.3, 0.75));
  if (line > 0) beam(S, [[W / 2 - W / 2 * line, H / 2], [W / 2 + W / 2 * line, H / 2]], { width: 2.6, alpha: 1 - 0.6 * seg(p, 0.75, 1), hot: true });
  spot(S, [W / 2, H / 2], { r: 3 + 4 * dot, alpha: dot * (1 - 0.7 * line) });
  return ss(seg(p, 0.55, 1));
}
