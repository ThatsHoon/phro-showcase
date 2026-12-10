// Double Exposure: a dark animal silhouette is a window holding a second photograph, the place it carries, sliding at a
// different speed from its outline. Monochrome prints, warm lamps the only colour.
// Adapted from Lemo-Opuscar styles/double-exposure/demo (index.html; MIT). The demo is WebGL2 shaders; this engine is
// written again on the 2D canvas from STYLE.md and the demo's code: the fish skeleton (carangiform wave with amplitude
// growing with the square of the distance, yaw foreshortening, the beat phase integrated over time), the fill sampled
// through the same body field (strips perpendicular to the bent spine), the depth factor of the fill, the inner rim and
// halo, warm lamps anchored in the fill's own coordinates, the shutter develop, register, and the grade (S-curve, split
// tone, vignette, grain). Gone: the five scenes, the photographs and PhyloPic silhouettes, title, voice, subtitles, score.
// The fill is a parameter: a capture the flow loaded from its own assets/ (or the starter's placeholder canvas).
import { clamp, lerp, seg, ss, eo, eio, mulberry, TAU } from '/core/lib.js';
import { W, H } from '/core/flow.js';

export { clamp, lerp, seg, ss, eo, eio, TAU };
export const WARM = [255, 161, 82], CORE = [255, 219, 158], TITLE = 'rgb(245,230,204)';
export const FONTS = ['600 46px "Noto Serif CJK KR"', '400 46px "Noto Serif CJK KR"', 'italic 400 26px "DejaVu Serif"'];

const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/**
 * Print a capture as the second exposure: black and white, a soft S-curve, darker than the world outside, sky lifted.
 * Returns a W x H canvas in layer coordinates (the capture covers the frame). key 'inside' | 'outside'.
 */
export function print(img, key = 'inside') {
  const c = canvas(), g = c.getContext('2d');
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.max(W / iw, H / ih);
  g.filter = key === 'inside' ? 'grayscale(1) contrast(1.25) brightness(0.92)' : 'grayscale(1) contrast(0.9) brightness(1.18)';
  g.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
  return c;
}

/** Beat phase integrated over time, so a change of rhythm never jumps. hz(t) is the tail-beat frequency. */
export function phase(hz, t, step = 1 / 120) {
  let a = 0; for (let u = 0; u < t; u += step) a += TAU * hz(Math.min(u + step / 2, t)) * Math.min(step, t - u);
  return a;
}

/**
 * A fish seen from the side, head at O (screen), body extending left over length L, heading right.
 * pose = { O: [x, y], L, Hm (half body height), ph (beat phase), amp (0..1), yaw (0..1), tilt (rad) }.
 * Returns { P(s, v) -> screen point, frame(s) -> { p, ang, c }, outline: Path2D } with s 0 head .. 1 tail tip, v up.
 */
export function fish(pose) {
  const { O, L, Hm, ph = 0, amp = 1, yaw = 1, tilt = 0 } = pose;
  const env = (s) => 0.03 + 0.97 * s * s;
  const bend = (s) => 0.06 * L * amp * env(s) * Math.sin(ph - TAU * s);
  const yw = (s) => { const fin = ss(seg(s, 0.78, 0.9)); return 0.6 * yaw * amp * s * s * (1 + 0.7 * fin) * Math.cos(ph - TAU * s - 0.7 * fin); };
  const N = 64, X = [0];
  for (let i = 1; i <= N; i++) X.push(X[i - 1] + Math.cos(yw((i - 0.5) / N)) * L / N);   // foreshortening, walked from the head
  const Xs = (s) => { const f = clamp(s) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(X[i], X[i + 1], f - i); };
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const rot = (x, y) => [O[0] + x * ct - y * st, O[1] + x * st + y * ct];
  const spine = (s) => rot(-Xs(s), bend(s));
  const frame = (s) => {
    const e = 1 / N, a = spine(clamp(s - e)), b = spine(clamp(s + e)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / d, ty = (b[1] - a[1]) / d;   // tailward tangent
    return { p: spine(s), hx: -tx, hy: -ty, ang: Math.atan2(-ty, -tx), c: (Xs(clamp(s + e)) - Xs(clamp(s - e))) / (L * (clamp(s + e) - clamp(s - e)) || 1) };
  };
  // up is the heading rotated by -90 degrees on screen (y down)
  const P = (s, v) => { const f = frame(s); return [f.p[0] + f.hy * v, f.p[1] - f.hx * v]; };
  // profile: body, dorsal fin, pelvic and anal fins, forked tail
  const body = (s) => Hm * (s < 0.3 ? Math.pow(Math.sin(Math.PI / 2 * s / 0.3), 0.6) : lerp(1, 0.2, ss(seg(s, 0.3, 0.86))));
  const top = (s) => body(s) + Hm * 0.55 * Math.max(0, s < 0.36 ? (s - 0.3) / 0.06 : (0.52 - s) / 0.16) * (s > 0.3 && s < 0.52 ? 1 : 0);
  const bot = (s) => body(s) * 0.92 + Hm * 0.28 * (s > 0.44 && s < 0.54 ? Math.sin(Math.PI * (s - 0.44) / 0.1) : 0) + Hm * 0.22 * (s > 0.62 && s < 0.72 ? Math.sin(Math.PI * (s - 0.62) / 0.1) : 0);
  const path = new Path2D(), pts = [];
  for (let i = 0; i <= 54; i++) { const s = 0.86 * i / 54; pts.push(P(s, top(s))); }
  pts.push(P(0.93, Hm * 0.75), P(1.0, Hm * 1.15), P(0.95, Hm * 0.45), P(0.925, 0), P(0.95, -Hm * 0.45), P(1.0, -Hm * 1.15), P(0.93, -Hm * 0.75));
  for (let i = 54; i >= 0; i--) { const s = 0.86 * i / 54; pts.push(P(s, -bot(s))); }
  pts.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); path.closePath();
  return { P, frame, outline: path, L, Hm, O, inside: (s, v) => s >= 0 && s <= 1 && (s <= 0.86 ? v < top(s) && v > -bot(s) : Math.abs(v) < Hm * lerp(0.2, 1.1, seg(s, 0.86, 1)) && !(s > 0.925 && Math.abs(v) < Hm * 0.45 * seg(s, 0.925, 0.95))) };
}
/**
 * The fill: the printed layer sampled through the fish's body field. Q is the layer point that sits under the head when
 * the body is straight; register is Q -> O (the inside lands on the outside). Draws into g, clipped by the outline.
 */
export function fill(g, fsh, layer, Q, strips = 64) {
  g.save(); g.clip(fsh.outline);
  const { L, Hm } = fsh;
  for (let i = 0; i < strips; i++) {
    const s0 = i / strips, s1 = (i + 1) / strips, sm = (s0 + s1) / 2, f = fsh.frame(sm);
    g.save();
    g.translate(f.p[0], f.p[1]); g.rotate(f.ang); g.scale(Math.max(0.2, f.c), 1);
    g.beginPath(); g.rect(-(s1 - sm) * L - 4, -2 * Hm, (s1 - s0) * L + 8, 4 * Hm); g.clip();
    g.drawImage(layer, -(Q[0] - sm * L), -Q[1]);
    g.restore();
  }
  g.restore();
}

/** The fill at partial opacity: strips overlap, so they are drawn whole into tmp first, then laid down once at alpha a. */
export function fillAlpha(g, fsh, layer, Q, a, tmp) {
  if (a <= 0) return;
  const t2 = tmp.getContext('2d'); t2.setTransform(1, 0, 0, 1, 0, 0); t2.clearRect(0, 0, W, H);
  fill(t2, fsh, layer, Q);
  g.save(); g.globalAlpha *= a; g.drawImage(tmp, 0, 0); g.restore();
}

/** Where a point of the layer (lx, ly) sits on screen through the body field, and whether it is inside the window. */
export function throughBody(fsh, Q, lx, ly) {
  const s = (Q[0] - lx) / fsh.L, v = Q[1] - ly;
  return { p: fsh.P(clamp(s), v), on: fsh.inside(s, v), s };
}

/** Dark shape (the first exposure's silhouette), with a faint outer halo. */
export function shape(g, fsh, a = 1, tone = 22) {
  g.save(); g.globalAlpha = a;
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 40;
  g.fillStyle = `rgb(${tone},${tone},${tone + 2})`; g.fill(fsh.outline);
  g.restore();
}

/** Inner rim: the edge of the window darkens inward (the blurred mask), so the shape is not a sticker. */
export function rim(g, fsh, a = 1, width = 0.16) {
  g.save(); g.clip(fsh.outline); g.globalAlpha = a;
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = fsh.Hm * width * 2.5;
  g.lineWidth = fsh.Hm * width * 0.5; g.strokeStyle = 'rgba(8,8,10,0.35)'; g.stroke(fsh.outline);
  g.restore();
}

/** A warm lamp: a glow and a small hot core, with a swell when it comes on (p 0..1 since it lit). */
export function lamp(g, x, y, r, p) {
  if (p <= 0) return;
  const k = eo(clamp(p / 0.35)) * (1 + 0.35 * Math.exp(-p * 3) * Math.sin(Math.PI * clamp(p / 0.35)));
  g.save(); g.globalCompositeOperation = 'lighter';
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 1.6);
  gl.addColorStop(0, `rgba(${WARM},${0.55 * k})`); gl.addColorStop(0.35, `rgba(${WARM},${0.2 * k})`); gl.addColorStop(1, `rgba(${WARM},0)`);
  g.fillStyle = gl; g.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  const co = g.createRadialGradient(x, y, 0, x, y, r * 0.22);
  co.addColorStop(0, `rgba(${CORE},${k})`); co.addColorStop(1, `rgba(${CORE},0)`);
  g.fillStyle = co; g.fillRect(x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.6);
  g.restore();
}

/** The first exposure under water: light from above, a bright surface band, slanting shafts, drifting silt. Simple and light. */
export function underwater(g, t, cam = [0, 0]) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#d9dbdc'); gr.addColorStop(0.12, '#c4c7c9'); gr.addColorStop(0.55, '#9da1a4'); gr.addColorStop(1, '#5e6266');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 397 + 120 - cam[0] * 0.3) % (W + 600) + W + 600) % (W + 600) - 300, w = 70 + (i % 3) * 50, a = 0.05 + 0.03 * Math.sin(t * 1.3 + i * 2);
    g.beginPath(); g.moveTo(x, -10); g.lineTo(x + w, -10); g.lineTo(x + w - 320, H); g.lineTo(x - 380, H); g.closePath();
    const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, `rgba(255,255,255,${a})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fill();
  }
  g.restore();
  // the surface band, shivering
  g.fillStyle = 'rgba(240,242,243,0.55)';
  g.beginPath(); g.moveTo(0, 0);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, 34 + 6 * Math.sin(x / 57 + t * 3) + 3 * Math.sin(x / 19 - t * 5));
  g.lineTo(W, 0); g.closePath(); g.fill();
  const rnd = mulberry(7);
  g.fillStyle = 'rgba(245,246,247,0.45)';
  for (let i = 0; i < 90; i++) {
    const x = (((rnd() * W * 1.2 - cam[0] * 0.6 + t * 12) % W) + W) % W, y = (rnd() * H + t * (6 + rnd() * 10)) % H, r = 0.8 + rnd() * 1.8;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}

/** Grade: soft S-curve feel (contrast), the faintest cool shadow / warm highlight split, vignette, grain. */
export function grade(g, t, grains) {
  g.save();
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(128,128,128,1)';
  g.globalAlpha = 0.25; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.05; g.fillStyle = 'rgb(120,130,150)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.03; g.fillStyle = 'rgb(255,235,205)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.42)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (grains) { g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.drawImage(grains[Math.floor(t * 24) % grains.length], 0, 0, W, H); }
  g.restore();
}

/** Seeded grain tiles, made once in setup. */
export function makeGrain(n = 4) {
  return Array.from({ length: n }, (_, k) => {
    const c = canvas(W / 2, H / 2), g = c.getContext('2d'), d = g.createImageData(c.width, c.height), r = mulberry(11 + k);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 70; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); return c;
  });
}

/** Develop: the print rises into the dark shape from the bottom (p 0..1), a soft edge 18% of the shape's height. */
export function develop(g, fsh, draw, p, tmp) {
  if (p >= 1) { draw(g); return; }
  if (p <= 0) return;
  const t2 = tmp.getContext('2d');
  t2.setTransform(1, 0, 0, 1, 0, 0); t2.clearRect(0, 0, W, H); draw(t2);
  const y0 = fsh.O[1] + fsh.Hm * 1.3, y1 = fsh.O[1] - fsh.Hm * 1.3, edge = (y0 - y1) * 0.18, yp = lerp(y0 + edge, y1 - edge, p);
  const m = t2.createLinearGradient(0, yp + edge, 0, yp - edge);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  t2.globalCompositeOperation = 'destination-in'; t2.fillStyle = m; t2.fillRect(0, 0, W, H); t2.globalCompositeOperation = 'source-over';
  g.drawImage(tmp, 0, 0);
}
export const scratch = () => canvas();

/** Quiet subtitle: a serif in pale warm white on a barely visible soft shadow, no box, no outline. Registered with read(). */
export function subtitle(g, read, id, text, x, y, a = 1, en = '') {
  g.save(); g.globalAlpha = a;
  g.font = `600 46px "Noto Serif CJK KR"`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 18; g.fillStyle = TITLE;
  g.fillText(text, x, y);
  const m = g.measureText(text);
  if (a >= 0.9) read(id, text, x, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  if (en) { g.font = 'italic 400 26px "DejaVu Serif"'; g.globalAlpha = a * 0.85; g.fillText(en, x, y + 40); }
  g.restore();
}

/** Starter placeholder: a plain grey interface, bars instead of words, marked PLACEHOLDER. A real flow passes a capture. */
export function placeholderScreen(seed = 3) {
  const c = canvas(), g = c.getContext('2d'), r = mulberry(seed), rows = [];
  g.fillStyle = '#4a4f54'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5b6166'; g.fillRect(0, 0, W, 90);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#7d848a'; g.beginPath(); g.arc(50 + i * 44, 45, 12, 0, TAU); g.fill(); }
  g.fillStyle = '#3d4246'; g.fillRect(0, 90, 360, H - 90);
  for (let i = 0; i < 9; i++) { g.fillStyle = i === 2 ? '#9aa1a7' : '#62696e'; g.fillRect(48, 150 + i * 80, 160 + r() * 110, 22); }
  for (let i = 0; i < 8; i++) {
    const y = 160 + i * 104;
    g.fillStyle = '#565c61'; g.fillRect(430, y, 1420, 80);
    g.fillStyle = '#2f3336'; g.beginPath(); g.arc(480, y + 40, 18, 0, TAU); g.fill();
    g.fillStyle = '#a5acb1'; g.fillRect(530, y + 22, 260 + r() * 420, 16);
    g.fillStyle = '#7b8287'; g.fillRect(530, y + 50, 160 + r() * 240, 10);
    g.fillStyle = '#6c7378'; g.fillRect(1640, y + 26, 170, 28);
    rows.push([480, y + 40]);
  }
  g.font = '400 26px "DejaVu Sans Mono"'; g.fillStyle = 'rgba(200,205,210,0.6)'; g.textAlign = 'right'; g.fillText('PLACEHOLDER', W - 40, H - 30);
  return { canvas: c, rows };
}
