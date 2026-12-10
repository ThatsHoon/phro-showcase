// Under the Microscope: a real capture on a graphite bench, one continuous log-spiral dive into it, focus that breathes
// at every change of magnification, and marks (circle, scan front, reading) anchored to the specimen.
// Adapted from Lemo-Opuscar styles/microscope/demo (MIT): the camera (camAt), plate blending, objective events, focus,
// composite, frosted panel(), text/line, circle, scan front and instruments are cut out of the demo's film.js.
// Changed here: the slide scan, its pyramid and its measurements are gone; the specimen is the project's own capture
// (an image or canvas) in world units of capture pixels, and counts are made from its pixels at setup. The scale bar
// reads in capture px, the magnification is relative to the opening field. Fonts are installed ones.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eio, eo } from '/core/lib.js';

export const M = 64;                                    // render margin, so blurred edges never go dark
export const C = {
  glass: '#F4F1EC', bench0: '#2a3036', bench1: '#15191c', bench2: '#0b0d0f', ink: 'rgb(24,27,31)',
  white: 'rgb(248,247,244)', mint: 'rgb(120,240,205)', mintDark: 'rgb(0,122,99)', panel: 'rgba(12,14,17,0.74)',
  haloDark: 'rgba(10,8,10,0.55)', haloLight: 'rgba(255,253,250,0.85)',
};
export const F = {
  reading: (px, w = 400) => `${w} ${px}px "Liberation Sans Narrow"`,   // light condensed grotesk role
  mono: (px, w = 400) => `${w} ${px}px "Ubuntu Sans Mono"`,           // instruments, counts
  label: (px, w = 500) => `${w} ${px}px "Noto Sans CJK KR"`,          // Korean labels
  title: (px, w = 600) => `${w} ${px}px "Noto Serif CJK KR"`,
};
export const FONTS = ['400 40px "Liberation Sans Narrow"', '400 20px "Ubuntu Sans Mono"', '500 30px "Noto Sans CJK KR"', '700 30px "Noto Sans CJK KR"', '600 40px "Noto Serif CJK KR"'];

// ------------------------------------------------------------------ camera: similarity keys, log-spiral interpolation
// screen z = a*w + b, complex a = k e^{i roll}. Between two keys the camera follows M^u about the fixed point of the two
// frames, so each push is a true dive towards one point and the roll belongs to it.
const cmul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
const cdiv = (p, q) => { const d = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
const csub = (p, q) => [p[0] - q[0], p[1] - q[1]], cadd = (p, q) => [p[0] + q[0], p[1] + q[1]];
const EASE = { lin: (u) => u, eio };

/** A key: at time t, world point p sits at screen point s with a field of fov world units across the frame, rolled rollDeg. */
export function key(t, p, s, fov, rollDeg = 0, ease = 'eio') {
  const k = W / fov, th = rollDeg * Math.PI / 180, a = [k * Math.cos(th), k * Math.sin(th)];
  return { t, a, b: csub(s, cmul(a, p)), lk: Math.log(k), th, ease };
}
/** camera(keys) -> camAt(t) = { a, b, k, th }. The ease named in a key shapes the move that leaves it. */
export function camera(KEYS) {
  return (t) => {
    let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1].t) i++;
    const k1 = KEYS[i], k2 = KEYS[i + 1];
    const u = EASE[k1.ease](clamp((t - k1.t) / (k2.t - k1.t)));
    const A = cdiv(k2.a, k1.a), B = csub(k2.b, cmul(A, k1.b));
    const lA = k2.lk - k1.lk, tA = k2.th - k1.th;
    const Au = [Math.exp(lA * u) * Math.cos(tA * u), Math.exp(lA * u) * Math.sin(tA * u)];
    let a, b;
    if (Math.hypot(A[0] - 1, A[1]) < 1e-9) { a = k1.a; b = cadd(k1.b, [B[0] * u, B[1] * u]); }
    else { const zs = cdiv(B, csub([1, 0], A)); a = cmul(Au, k1.a); b = cadd(cmul(Au, csub(k1.b, zs)), zs); }
    return { a, b, k: Math.hypot(a[0], a[1]), th: Math.atan2(a[1], a[0]) };
  };
}
export const toS = (c, p) => cadd(cmul(c.a, p), c.b);
export const toW = (c, q) => cdiv(csub(q, c.b), c.a);
export const fovOf = (c) => W / c.k;

// ------------------------------------------------------------------ magnification ("objective") events
const MAGS = [1, 2, 4, 8, 16];
/** The objective on screen: the largest step not beyond the zoom from the opening field fov0. */
export const magOf = (c, fov0) => MAGS.filter((m) => m <= fov0 / fovOf(c) * 1.08).at(-1) ?? 1;
/** Sample the camera once and return every change of objective: [{ t, mag, up }]. Call in setup. */
export function objectives(camAt, dur, fov0) {
  const out = []; let prev = magOf(camAt(0), fov0);
  for (let t = 1 / 96; t < dur; t += 1 / 96) {
    const m = magOf(camAt(t), fov0);
    if (m !== prev) { out.push({ t: +t.toFixed(4), mag: m, up: m > prev }); prev = m; }
  }
  return out;
}
const pulse = (t, c, w) => Math.exp(-Math.pow((t - c) / w, 2));

/** Focus: rack in from rack px of blur, a breath at each objective, and a focal-plane sweep that lands at `land`. */
export function focus(t, OBJ, { rack = 6, rackEnd = 0.8, land = null, sweep = 1.0 } = {}) {
  let g = rack * (1 - eo(seg(t, 0, rackEnd)));
  for (const e of OBJ) g += 2.4 * pulse(t, e.t + 0.03, 0.075);
  let soft = 0, front = -1e4;
  if (land !== null) {
    soft = 2.4 * ss(seg(t, land - 0.4, land - 0.1)) * (t < land + sweep ? 1 : 0);
    front = lerp(-300, W + 520, eio(seg(t, land - 0.1, land + sweep - 0.05)));
  }
  return { g, soft, front };
}

// ------------------------------------------------------------------ the scope: offscreen canvases for one flow
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return [c, x]; };
export function scope() {
  const [base, bx] = mk(W + 2 * M, H + 2 * M), [tmp, tx] = mk(W, H), [snap, sx] = mk(W, H);
  return { base, bx, tmp, tx, snap, sx };
}
const setW = (x, c, dx = 0, dy = 0) => x.setTransform(c.a[0], c.a[1], -c.a[1], c.a[0], c.b[0] + M + dx, c.b[1] + M + dy);

/**
 * The specimen on the bench. plates: [{ img, x, y, s }] in world units (s = world units per image px), coarse first;
 * a plate fades out when it would be shown upsampled past 2.2x and is full below 1.45x. masks: [{ img, x, y, s, alpha,
 * clip: { c: [x, y], r, front, th } }] drawn on top (counted pixels behind a scan front).
 */
export function specimen(S, c, t, plates, masks = [], { light = [560, 1500, 0, 3.2] } = {}) {
  const { bx, base } = S;
  bx.setTransform(1, 0, 0, 1, 0, 0);
  const lx = lerp(light[0], light[1], ss(seg(t, light[2], light[3]))) + M, ly = 300 + M;
  const gr = bx.createRadialGradient(lx, ly, 60, lx, ly, 1500);
  gr.addColorStop(0, C.bench0); gr.addColorStop(0.55, C.bench1); gr.addColorStop(1, C.bench2);
  bx.fillStyle = gr; bx.fillRect(0, 0, base.width, base.height);
  const p0 = plates[0], w0 = (p0.img.width) * p0.s, h0 = (p0.img.height) * p0.s;
  bx.save(); setW(bx, c, 6, 16);                                    // a soft shadow lifts the capture off the bench
  bx.filter = `blur(${Math.max(1, 40 * c.k).toFixed(1)}px)`; bx.globalAlpha = 0.6;
  bx.fillStyle = '#000'; bx.fillRect(p0.x, p0.y, w0, h0); bx.restore();
  setW(bx, c);
  plates.forEach((p, i) => {
    const r = 1 / (c.k * p.s), al = i === 0 ? 1 : 1 - ss(seg(r, 1.45, 2.2));
    if (al <= 0.002) return;
    bx.globalAlpha = al; bx.drawImage(p.img, p.x, p.y, p.img.width * p.s, p.img.height * p.s);
  });
  bx.globalAlpha = 1;
  for (const m of masks) {
    if (m.alpha <= 0.002) continue;
    bx.save(); setW(bx, c);
    if (m.clip) {
      const { c: [cx, cy], r, front, th } = m.clip;
      bx.beginPath(); bx.arc(cx, cy, r, 0, 2 * Math.PI); bx.clip();
      if (front < 1) {                                              // the half-plane behind the scan front (screen x)
        const ux = Math.cos(th), uy = -Math.sin(th), d = (front * 2 - 1) * r, px = cx + ux * d, py = cy + uy * d, L = r * 3;
        bx.beginPath(); bx.moveTo(px - uy * L, py + ux * L); bx.lineTo(px + uy * L, py - ux * L);
        bx.lineTo(px + uy * L - ux * L, py - ux * L - uy * L); bx.lineTo(px - uy * L - ux * L, py + ux * L - uy * L); bx.closePath(); bx.clip();
      }
    }
    bx.globalAlpha = m.alpha; bx.drawImage(m.img, m.x, m.y, m.img.width * m.s, m.img.height * m.s);
    bx.restore();
  }
  bx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Print the bench into the frame through the focus, add the illumination vignette, keep a copy for frosted panels. */
export function composite(g, S, f) {
  const { base, tx, tmp, sx } = S, { g: blur, soft, front } = f;
  g.filter = (blur + soft) > 0.25 ? `blur(${(blur + soft).toFixed(2)}px)` : 'none';
  g.drawImage(base, -M, -M); g.filter = 'none';
  if (soft > 0.25) {                                                // the sharp side of a tilted focal plane
    tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, W, H);
    tx.filter = blur > 0.25 ? `blur(${blur.toFixed(2)}px)` : 'none'; tx.drawImage(base, -M, -M); tx.filter = 'none';
    tx.globalCompositeOperation = 'destination-in';
    const ang = 12 * Math.PI / 180, dx = Math.cos(ang), dy = Math.sin(ang), band = 240;
    const gr = tx.createLinearGradient(front - dx * band, H / 2 - dy * band, front + dx * band, H / 2 + dy * band);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    tx.fillStyle = gr; tx.fillRect(0, 0, W, H); tx.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, 0, 0);
  }
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.15);
  vg.addColorStop(0, 'rgba(20,14,18,0)'); vg.addColorStop(1, 'rgba(20,14,18,0.18)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  sx.clearRect(0, 0, W, H); sx.drawImage(g.canvas, 0, 0);
}

// ------------------------------------------------------------------ marks
/** Text with an optional halo; with read and id it is reported to the flow check (full = the text to report). */
export function text(g, s, x, y, font, color, { align = 'left', alpha = 1, halo = null, read = null, id = null, full = null } = {}) {
  if (alpha <= 0.003) return 0;
  g.save(); g.globalAlpha = alpha; g.font = font; g.textAlign = align; g.textBaseline = 'alphabetic';
  if (halo) { g.shadowColor = halo; g.shadowBlur = 8; }
  g.fillStyle = color; g.fillText(s, x, y);
  if (halo) { g.shadowBlur = 0; g.fillText(s, x, y); }
  const m = g.measureText(s), w = m.width; g.restore();
  if (read && id && alpha > 0.9) {
    const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    read(id, full ?? s, x0, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  }
  return w;
}
/** A hairline through pts with a halo under it. */
export function line(g, pts, color, halo, w = 1.6, alpha = 1) {
  if (alpha <= 0.003) return;
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  if (halo) { g.strokeStyle = halo; g.lineWidth = w + 3; g.stroke(); }
  g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.restore();
}
/** Dark frosted glass over a blurred copy of the frame, with a 1 px light rim. */
export function panel(g, S, x, y, w, h, alpha = 1, r = 14) {
  if (alpha <= 0.003) return;
  g.save(); g.globalAlpha = alpha;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
  g.filter = 'blur(18px)'; g.drawImage(S.snap, 0, 0); g.filter = 'none';
  g.fillStyle = C.panel; g.fillRect(x, y, w, h); g.restore();
  g.save(); g.globalAlpha = alpha * 0.9; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, r);
  g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1; g.stroke(); g.restore();
}
/** A measuring circle drawn on as an arc (p 0..1), cardinal ticks as the arc passes them. */
export function ring(g, s, rad, p, { color = C.white, halo = C.haloDark, alpha = 1, ticks = 12 } = {}) {
  if (p <= 0 || alpha <= 0.003) return;
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
  g.beginPath(); g.arc(s[0], s[1], rad, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p);
  g.strokeStyle = halo; g.lineWidth = 5; g.stroke(); g.strokeStyle = color; g.lineWidth = 2; g.stroke();
  for (let i = 0; i < 4; i++) {
    if (p < (i + 1) / 4 || !ticks) continue;
    const an = -Math.PI / 2 + i * Math.PI / 2;
    g.beginPath(); g.moveTo(s[0] + Math.cos(an) * rad, s[1] + Math.sin(an) * rad);
    g.lineTo(s[0] + Math.cos(an) * (rad + ticks), s[1] + Math.sin(an) * (rad + ticks)); g.stroke();
  }
  g.restore();
}
/** The scan front: a glowing mint chord crossing the circle left to right, f 0..1. */
export function scanFront(g, s, rad, f, alpha = 1) {
  if (alpha <= 0.003 || f <= 0 || f >= 1) return;
  const x = s[0] - rad + 2 * rad * f, h = Math.sqrt(Math.max(0, rad * rad - (x - s[0]) ** 2));
  g.save(); g.globalAlpha = alpha; g.shadowColor = C.mint; g.shadowBlur = 16;
  g.beginPath(); g.moveTo(x, s[1] - h); g.lineTo(x, s[1] + h); g.strokeStyle = C.mint; g.lineWidth = 2.4; g.stroke(); g.restore();
}
/** The spring of a reading as it lands at tl. */
export const pop = (t, tl) => (t >= tl ? 1 + 0.06 * Math.exp(-(t - tl) * 9) * Math.sin((t - tl) * 30) : 1);

// ------------------------------------------------------------------ counting from the specimen's own pixels
/**
 * Count pixels inside a circle (world centre cw, radius r, world = image px * s + offset) that pass test(r, g, b).
 * Returns { hit, total, share, cum } with cum the running share across the circle along screen x for roll th,
 * and mask: { img, x, y, s }, the counted pixels painted in `paint`, ready for specimen()'s masks.
 */
export function count(img, { x = 0, y = 0, s = 1 }, cw, r, test, { th = 0, inside = () => true, paint = C.mint, bins = 64 } = {}) {
  const ix0 = Math.floor((cw[0] - r - x) / s), iy0 = Math.floor((cw[1] - r - y) / s), n = Math.ceil(2 * r / s) + 2;
  const [, cx] = mk(n, n); cx.drawImage(img, -ix0, -iy0);
  const d = cx.getImageData(0, 0, n, n).data;
  const [mask, mx] = mk(n, n); const out = mx.createImageData(n, n);
  const pc = paint.match(/\d+/g).map(Number), ux = Math.cos(th), uy = -Math.sin(th), hits = new Array(bins).fill(0);
  let hit = 0, total = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const wx = x + (ix0 + i + 0.5) * s, wy = y + (iy0 + j + 0.5) * s, dx = wx - cw[0], dy = wy - cw[1];
    if (dx * dx + dy * dy > r * r) continue;
    const o = (j * n + i) * 4;
    if (!inside(d[o], d[o + 1], d[o + 2])) continue;
    total++;
    if (test(d[o], d[o + 1], d[o + 2])) {
      hit++; hits[Math.min(bins - 1, Math.floor(((dx * ux + dy * uy) / r + 1) / 2 * bins))]++;
      out.data[o] = pc[0]; out.data[o + 1] = pc[1]; out.data[o + 2] = pc[2]; out.data[o + 3] = 255;
    }
  }
  mx.putImageData(out, 0, 0);
  const cum = [0]; let acc = 0; for (const h of hits) { acc += h; cum.push(total ? acc / total : 0); }
  return { hit, total, share: total ? hit / total : 0, cum, mask: { img: mask, x: x + ix0 * s, y: y + iy0 * s, s } };
}
/** The share counted so far when the front has crossed f (0..1) of the circle. */
export const shareAt = (cnt, f) => { const x = clamp(f) * (cnt.cum.length - 1), i = Math.floor(x); return lerp(cnt.cum[i], cnt.cum[Math.min(i + 1, cnt.cum.length - 1)], x - i); };

// ------------------------------------------------------------------ instruments
const NICE = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10];
const niceFor = (fov) => NICE.find((v) => v / (fov / W) <= 250) ?? 10;
/** Scale bar (jumping in 1-2-5 with a short slide), field of view, magnification with its turning nosepiece. */
export function instruments(g, S, camAt, t, OBJ, fov0, { alpha = 1, x0 = 56, y0 = H - 196, unit = 'px', source = null } = {}) {
  if (alpha <= 0.003) return;
  const c = camAt(t), fov = fovOf(c), upp = fov / W, v = niceFor(fov);
  let ts = t; while (ts > 0 && niceFor(fovOf(camAt(ts - 1 / 96))) === v) ts -= 1 / 96;
  const vPrev = ts > 0 ? niceFor(fovOf(camAt(ts - 1 / 96))) : v, sw = ss(seg(t, ts, ts + 0.18));
  const L = lerp(vPrev / upp, v / upp, sw), pw = 360, ph = 140;
  panel(g, S, x0, y0, pw, ph, alpha);
  const xb = x0 + 26, yb = y0 + 78;
  line(g, [[xb, yb - 10], [xb, yb], [xb + L, yb], [xb + L, yb - 10]], C.white, null, 2, alpha);
  line(g, [[xb + L / 2, yb], [xb + L / 2, yb - 5]], C.white, null, 1.3, alpha);
  if (vPrev !== v && sw < 1) text(g, `${vPrev} ${unit}`, xb, y0 + 54 - 14 * sw, F.reading(40, 400), C.white, { alpha: alpha * (1 - sw) ** 2 });
  text(g, `${v} ${unit}`, xb, y0 + 54 + (vPrev !== v ? 14 * (1 - sw) : 0), F.reading(40, 400), C.white, { alpha: alpha * (vPrev !== v ? sw : 1) });
  text(g, 'FOV', xb, y0 + 116, F.mono(20), 'rgba(248,247,244,0.7)', { alpha });
  text(g, `${Math.round(fov)} ${unit}`, xb + 46, y0 + 116, F.mono(20), C.white, { alpha });
  const mag = magOf(c, fov0); let last = null; for (const e of OBJ) if (e.t <= t) last = e;
  const flash = last ? 1 - ss(seg(t, last.t, last.t + 0.6)) : 0;
  const col = flash > 0 ? `rgb(${[248, 247, 244].map((q, i) => Math.round(lerp(q, [120, 240, 205][i], flash))).join(',')})` : C.white;
  const lw = text(g, `${mag}×`, x0 + pw - 24, y0 + 116, F.mono(20, 500), col, { align: 'right', alpha });
  let turns = 0; for (const e of OBJ) if (e.t <= t) turns += (e.up ? 1 : -1) * eo(seg(t, e.t, e.t + 0.28));
  const ix = x0 + pw - 24 - lw - 22, iy = y0 + 109, ang = turns * Math.PI / 2;
  g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.3;
  g.beginPath(); g.arc(ix, iy, 9, 0, 2 * Math.PI); g.stroke();
  for (let i = 0; i < 4; i++) { const q = ang + i * Math.PI / 2; g.beginPath(); g.arc(ix + Math.cos(q) * 5.5, iy + Math.sin(q) * 5.5, i === 0 ? 2.6 : 1.6, 0, 2 * Math.PI); g.fill(); }
  g.restore();
  if (flash > 0 && last) {                                          // the new magnification, said once, large
    const fa = alpha * Math.min(1, flash * 2.2), dy = 10 * (1 - ss(seg(t, last.t, last.t + 0.2)));
    g.save(); g.font = F.reading(40); const fw = g.measureText(`${last.mag}×`).width; g.restore();
    panel(g, S, x0, y0 - 66 + dy, fw + 40, 54, fa, 12);
    text(g, `${last.mag}×`, x0 + 20, y0 - 24 + dy, F.reading(40), C.mint, { alpha: fa });
  }
  if (source) {                                                     // the source credit, opposite corner
    g.save(); g.font = F.mono(20); const cw = Math.ceil(g.measureText(source).width) + 44; g.restore();
    panel(g, S, W - 56 - cw, 40, cw, 46, alpha, 12);
    text(g, source, W - 56 - cw / 2, 70, F.mono(20), 'rgba(248,247,244,0.82)', { align: 'center', alpha });
  }
}
