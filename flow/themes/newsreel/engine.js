// 1920s Newsreel: real material in a projected 1.37 gate, news objects spun, slammed and marked in grease pencil,
// place cards and subtitles on a sharp type layer, cuts on a hot-band beat.
// Adapted from Lemo-Opuscar styles/newsreel/demo (MIT). The demo is one page (index.html) whose helpers sit beside the
// film's scenes; they are cut out here into one file and take their context as an argument. Left out: the film's
// scenes, archive clips, map data, timeline, voice, subtitles text, the 78 record inset (it belongs to the soundtrack)
// and sound events. Added here: the base grade (done in Python by the demo's tools/prep.py) as a canvas function, so a
// flow's own captures become the same silver print, and text registration through the flow's read(). Installed fonts
// replace the demo's (see THEME.md).
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, hash, vnoise, TAU } from '/core/lib.js';

// the academy gate: 1.37:1, full height, rounded corners, black outside. Nothing is drawn outside it.
export const GX = 220, GW = 1480, GH = 1080, GR = 26, FPS = 24;
export const C = { black: '#000', desk: '#151413', card: 'rgba(12,11,10,.8)', rule: '#d8d0bf', type: '#f3eee4', type2: '#d6cfc0', cream: '#ece7dc', pencil: 'rgba(250,248,240,', lead: 'rgba(20,18,16,.85)' };
// DECO: geometric display for idents and item cards (stands in for Limelight). NARROW: place-card Latin (for Oswald).
// SANS / SERIF: Korean (for Noto Sans SC / Noto Serif SC).
export const F = {
  DECO: '"URW Gothic", "Noto Serif CJK KR", sans-serif',
  NARROW: '"Liberation Sans Narrow", "Noto Sans CJK KR", sans-serif',
  SANS: '"Noto Sans CJK KR", sans-serif',
  SERIF: '"Noto Serif CJK KR", serif',
};
export const FONTS = ['600 100px "URW Gothic"', '700 30px "Liberation Sans Narrow"', '400 30px "Liberation Sans Narrow"', '500 30px "Noto Sans CJK KR"', '700 30px "Noto Sans CJK KR"', '900 50px "Noto Serif CJK KR"'];
/** The band is the clock: a hot-dance tempo (200 BPM in the demo). */
export const tempo = (bpm = 200) => ({ BEAT: 60 / bpm, BAR: 240 / bpm });

export const frameOf = (t) => Math.floor(t * FPS + 1e-6);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** The picture layer and two spare layers for transitions; all gate-sized. Make once in setup. */
export function makeReel() {
  const pic = mk(GW, GH), from = mk(GW, GH), to = mk(GW, GH);
  return { pic, P: pic.getContext('2d'), from, F1: from.getContext('2d'), to, T2: to.getContext('2d') };
}

/**
 * The base grade: any image (a capture, a still, a video frame) becomes greyscale silver. Percentile stretch (lo/hi),
 * a mild S-curve, output 14..238. Print (pages, screens shown as news objects): lo 0.3, hi 99.5, black lifted to 28.
 * Moving footage: grade every frame with one level set (pass levels from the first frame). Returns a canvas.
 */
export function grade(im, { lo = 0.6, hi = 99.6, black = 14, white = 238, levels = null } = {}) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h), px = d.data, n = w * h, L = new Float32Array(n), hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) { const l = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255; L[i] = l; hist[Math.min(255, (l * 255) | 0)]++; }
  const pct = (q) => { let acc = 0; for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc >= n * q / 100) return k / 255; } return 1; };
  const [a, b0] = levels ?? [pct(lo), pct(hi)], b = Math.max(a + 1 / 255, b0);
  for (let i = 0; i < n; i++) {
    const v = clamp((L[i] - a) / (b - a)), s = clamp(v + 0.18 * (v - 0.5) * (1 - Math.abs(2 * v - 1))), o = black + (white - black) * s;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = o;
  }
  x.putImageData(d, 0, 0);
  c.levels = [a, b];
  return c;
}

export const coverScale = (im, w = GW, h = GH) => Math.max(w / (im.naturalWidth || im.width), h / (im.naturalHeight || im.height));
/** Draw im at scale s with its point (fx, fy) at the centre of a w0 x h0 box (offset ox, oy); clamp keeps the edges covered. Returns the image's top-left. */
export function place(c, im, s, fx, fy, ox = 0, oy = 0, w0 = GW, h0 = GH, clampEdges = true) {
  const w = (im.naturalWidth || im.width) * s, h = (im.naturalHeight || im.height) * s;
  let x = w0 / 2 + ox - fx * w, y = h0 / 2 + oy - fy * h;
  if (clampEdges) { x = clamp(x, w0 - w, 0); y = clamp(y, h0 - h, 0); }
  c.drawImage(im, x, y, w, h);
  return [x, y];
}
/** A frame of an archive sequence (array of graded frames) played from t0 at 24 fps, held on its last frame. */
export const clipFrame = (frames, t, t0) => frames[clamp(frameOf(Math.max(0, t - t0)), 0, frames.length - 1)];

/** The desk under a news object: a warm grey pool of light. */
export function desk(c) {
  const g = c.createRadialGradient(GW / 2, GH * 0.45, 100, GW / 2, GH / 2, 1000);
  g.addColorStop(0, '#5b5751'); g.addColorStop(1, '#151413'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
}

// ---------- grease pencil and soft lead ----------
/** Grease pencil: a jittered warm-white stroke along pts, drawn up to u (0..1). */
export function pencil(c, pts, u, wid = 7, alpha = 0.92) {
  if (u <= 0 || pts.length < 2) return;
  const n = Math.max(2, Math.floor(pts.length * clamp(u)));
  for (const [dx, dy, a, lw] of [[0, 0, alpha, wid], [1.6, -1.2, alpha * 0.45, wid * 0.55]]) {
    c.save(); c.strokeStyle = `${C.pencil}${a})`; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < n; i++) { const [x, y] = pts[i], j = (hash(i * 1.7 + x * 0.01) - 0.5) * 1.6; i ? c.lineTo(x + dx + j, y + dy + j) : c.moveTo(x + dx, y + dy); }
    c.stroke(); c.restore();
  }
}
/** A hand-drawn loop (a little more than one turn) round (cx, cy). */
export const ring = (cx, cy, rx, ry, rot = 0, turns = 1.12) => [...Array(64).keys()].map((i) => {
  const a = -2.2 + i / 63 * TAU * turns, r = 1 + 0.05 * Math.sin(i * 0.7);
  return [cx + Math.cos(a + rot) * rx * r, cy + Math.sin(a + rot) * ry * r];
});
/** A slightly wavering straight stroke, for arrows and underlines. */
export const lineP = (x0, y0, x1, y1, n = 24) => [...Array(n).keys()].map((i) => { const u = i / (n - 1); return [lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * 9) * 2]; });
/** A soft-lead underline on a printed page (draw with multiply). */
export function pencilDark(c, pts, u, wid = 3.2) {
  if (u <= 0) return;
  const n = Math.max(2, Math.floor(pts.length * clamp(u)));
  c.strokeStyle = C.lead; c.lineWidth = wid; c.lineCap = 'round';
  for (const off of [0, 2.2]) { c.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = pts[i]; i ? c.lineTo(x, y + off + Math.sin(i * 1.3) * 0.6) : c.moveTo(x, y + off); } c.stroke(); }
}
/** A grease-pencil arrow from (x0, y0) to (x1, y1), drawn with u: the shaft, then two barbs. */
export function arrow(c, x0, y0, x1, y1, u, wid = 7) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = 34;
  pencil(c, lineP(x0, y0, x1, y1), seg(u, 0, 0.6), wid);
  pencil(c, lineP(x1, y1, x1 - Math.cos(a - 0.5) * L, y1 - Math.sin(a - 0.5) * L, 8), seg(u, 0.6, 0.8), wid);
  pencil(c, lineP(x1, y1, x1 - Math.cos(a + 0.5) * L, y1 - Math.sin(a + 0.5) * L, 8), seg(u, 0.8, 1), wid);
}

// ---------- the spinning paper ----------
/**
 * A news object spinning into the lens: grows by u^2.3, its turn decays by (1-u)^1.25 over `turns`, with three ghost
 * copies 18 ms behind as motion blur. Draw it for t < tSlam; after the slam draw it still with jolt() and a push.
 * sFit is the scale at which the object fills the gate.
 */
export function spinPaper(c, im, t, t0, tSlam, sFit, turns = 2.5) {
  for (let k = 3; k >= 0; k--) {
    const u = clamp((t - k * 0.018 - t0) / (tSlam - t0));
    const s = sFit * (0.06 + 0.94 * Math.pow(u, 2.3)), rot = -Math.pow(1 - u, 1.25) * turns * TAU;
    paper(c, im, s, rot, 0.5, 0.5, k ? 0.22 : 1);
  }
}
/** A news object laid on the desk: scale s, turned rot, its point (fx, fy) at the gate centre, with a drop shadow. */
export function paper(c, im, s, rot, fx, fy, alpha = 1, ox = 0, oy = 0) {
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  c.save(); c.globalAlpha = alpha; c.translate(GW / 2 + ox, GH / 2 + oy); c.rotate(rot); c.scale(s, s);
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40 / s; c.shadowOffsetY = 14 / s;
  c.drawImage(im, -fx * iw, -fy * ih); c.restore();
}
/** The vertical jolt of a slam: a damped sine (16 px by default) after tHit. */
export const jolt = (t, tHit, amp = 16, k = 14) => (t >= tHit ? Math.exp(-(t - tHit) * k) * Math.sin((t - tHit) * 70) * amp : 0);

// ---------- packaging: ident, title cards ----------
export function globe(c, cx, cy, R, rot, alpha = 1) {
  c.save(); c.globalAlpha = alpha;
  const g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#f4f1ea'); g.addColorStop(0.55, '#a9a49a'); g.addColorStop(1, '#34312c');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  const tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
  const P3 = (lat, lon) => { const x = Math.cos(lat) * Math.sin(lon + rot), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + rot); return [cx + R * x, cy - R * (y * ct - z * st), y * st + z * ct]; };
  c.strokeStyle = 'rgba(20,18,15,.75)'; c.lineWidth = Math.max(1.2, R * 0.012);
  const line = (pts) => { c.beginPath(); let on = false; for (const p of pts) { if (p[2] > 0) { on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } else on = false; } c.stroke(); };
  for (let k = 0; k < 12; k++) { const lon = k * TAU / 12, pts = []; for (let a = -90; a <= 90; a += 4) pts.push(P3(a * Math.PI / 180, lon)); line(pts); }
  for (let la = -60; la <= 60; la += 30) { const pts = []; for (let a = 0; a <= 360; a += 4) pts.push(P3(la * Math.PI / 180, a * Math.PI / 180)); line(pts); }
  c.lineWidth = Math.max(2, R * 0.025); c.strokeStyle = 'rgba(10,9,8,.9)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  c.restore();
}
export function sunburst(c, cx, cy, rot, a) {
  c.save(); c.globalAlpha = a;
  for (let i = 0; i < 36; i++) {
    const a0 = rot + i * TAU / 36, a1 = a0 + TAU / 72;
    c.fillStyle = i % 2 ? '#2a2723' : '#1b1916';
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 1600, a0, a1); c.closePath(); c.fill();
  }
  c.restore();
}
/** Two searchlights sweeping up from the bottom of the gate; on is their strength (0..1). */
export function beams(c, t, on, base = 0) {
  if (on <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const ox = GW / 2 + side * 640, oy = GH + 40;
    const ang = -Math.PI / 2 - side * (0.42 + 0.22 * Math.sin(t * 1.9 + (side > 0 ? 1.1 : 0)) + base);
    const L = 1500, sp = 0.085;
    const g = c.createLinearGradient(ox, oy, ox + Math.cos(ang) * L, oy + Math.sin(ang) * L);
    g.addColorStop(0, `rgba(255,252,240,${0.55 * on})`); g.addColorStop(0.7, `rgba(255,250,235,${0.16 * on})`); g.addColorStop(1, 'rgba(255,250,235,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(ox, oy);
    c.lineTo(ox + Math.cos(ang - sp) * L, oy + Math.sin(ang - sp) * L); c.lineTo(ox + Math.cos(ang + sp) * L, oy + Math.sin(ang + sp) * L); c.closePath(); c.fill();
  }
  c.restore();
}
/** Art Deco silver lettering: a black outline 0.12 em and a metal gradient broken at the middle. Centred on (x, y). */
export function silverText(c, txt, x, y, size, font = F.DECO, wt = 600, align = 'center', ls = '0px') {
  c.font = `${wt} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.letterSpacing = ls;
  c.lineJoin = 'round'; c.lineWidth = size * 0.12; c.strokeStyle = '#0c0b0a'; c.strokeText(txt, x, y);
  const g = c.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.48, '#d9d4ca'); g.addColorStop(0.52, '#9e978a'); g.addColorStop(1, '#efebe2');
  c.fillStyle = g; c.fillText(txt, x, y);
}
/** A name that lands from 2.4x with one overshoot, then a Korean line under it. */
export function decoTitle(c, t0, t, big, small, y, sizeBig) {
  const u = seg(t, t0, t0 + 0.5), s = lerp(2.4, 1, back(u, 1.3));
  if (u <= 0) return;
  c.save(); c.translate(GW / 2, y); c.scale(s, s); c.globalAlpha = clamp(u * 3); silverText(c, big, 0, 0, sizeBig); c.restore();
  const v = seg(t, t0 + 0.35, t0 + 0.65);
  if (v > 0 && small) {
    c.save(); c.globalAlpha = v; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 50px ${F.SERIF}`; c.letterSpacing = '22px';
    c.lineWidth = 7; c.strokeStyle = '#0c0b0a'; c.strokeText(small, GW / 2 + 11, y + sizeBig * 0.8);
    c.fillStyle = C.cream; c.fillText(small, GW / 2 + 11, y + sizeBig * 0.8);
    c.restore();
  }
}
/** The double Art Deco frame of an item card, drawn with u, quarter fans in the corners. */
export function decoFrame(c, u, bx = 150, by = 150, bw = GW - 300, bh = GH - 300) {
  const per = 2 * (bw + bh);
  c.save(); c.strokeStyle = C.rule; c.lineWidth = 4;
  c.setLineDash([per * u, per]); c.strokeRect(bx, by, bw, bh);
  c.lineWidth = 1.5; c.strokeRect(bx + 16, by + 16, bw - 32, bh - 32); c.setLineDash([]);
  for (const [cx, cy, a0] of [[bx, by, 0], [bx + bw, by, Math.PI / 2], [bx + bw, by + bh, Math.PI], [bx, by + bh, -Math.PI / 2]]) {
    for (let k = 0; k < 5; k++) { c.strokeStyle = `rgba(217,210,195,${0.9 * u})`; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 30 + k * 16, a0, a0 + Math.PI / 2); c.stroke(); }
  }
  c.restore();
}

// ---------- transitions (each used once, as punctuation) ----------
/**
 * Composes P from the outgoing layer `from` and the incoming layer `to` at progress u (0..1).
 * type: 'wipe' (diagonal hard wipe, bright edge), 'flip' (vertical axis), 'blinds' (12 slats), 'clock' (from 12 o'clock),
 * 'irisopen'. No dissolves.
 */
export function transition(P, type, u, from, to) {
  P.drawImage(from, 0, 0);
  if (type === 'wipe') {
    const e = eio(u) * (GW + 500) - 250;
    P.save(); P.beginPath(); P.moveTo(-10, -10); P.lineTo(e + 250, -10); P.lineTo(e - 250, GH + 10); P.lineTo(-10, GH + 10); P.closePath(); P.clip(); P.drawImage(to, 0, 0); P.restore();
    P.strokeStyle = 'rgba(255,250,235,.85)'; P.lineWidth = 6; P.beginPath(); P.moveTo(e + 250, -10); P.lineTo(e - 250, GH + 10); P.stroke();
  } else if (type === 'flip') {
    P.fillStyle = '#000'; P.fillRect(0, 0, GW, GH);
    const src = u < 0.5 ? from : to, k = Math.abs(Math.cos(u * Math.PI));
    P.save(); P.translate(GW / 2, GH / 2); P.scale(Math.max(0.002, k), 1 - 0.06 * (1 - k)); P.drawImage(src, -GW / 2, -GH / 2);
    P.fillStyle = `rgba(0,0,0,${0.55 * (1 - k)})`; P.fillRect(-GW / 2, -GH / 2, GW, GH); P.restore();
  } else if (type === 'blinds') {
    const n = 12, sh = GH / n;
    for (let i = 0; i < n; i++) {
      const v = clamp(seg(u, i * 0.03, 0.64 + i * 0.03)), k = Math.abs(Math.cos(v * Math.PI)), src = v < 0.5 ? from : to;
      P.fillStyle = '#000'; P.fillRect(0, i * sh, GW, sh);
      P.save(); P.translate(0, i * sh + sh / 2); P.scale(1, Math.max(0.01, k)); P.drawImage(src, 0, i * sh, GW, sh, 0, -sh / 2, GW, sh); P.restore();
    }
  } else if (type === 'clock') {
    const ang = -Math.PI / 2 + eio(u) * TAU;
    P.save(); P.beginPath(); P.moveTo(GW / 2, GH / 2); P.arc(GW / 2, GH / 2, 1600, -Math.PI / 2, ang); P.closePath(); P.clip(); P.drawImage(to, 0, 0); P.restore();
    P.strokeStyle = 'rgba(255,250,235,.8)'; P.lineWidth = 5; P.beginPath(); P.moveTo(GW / 2, GH / 2); P.lineTo(GW / 2 + Math.cos(ang) * 1600, GH / 2 + Math.sin(ang) * 1600); P.stroke();
  } else if (type === 'irisopen') {
    const r = eo(u) * 1000;
    P.save(); P.beginPath(); P.arc(GW / 2, GH / 2, r, 0, TAU); P.clip(); P.drawImage(to, 0, 0); P.restore();
    P.strokeStyle = 'rgba(0,0,0,.9)'; P.lineWidth = 14; P.beginPath(); P.arc(GW / 2, GH / 2, r, 0, TAU); P.stroke();
  }
}
/** Iris close to radius r round (GW/2, cy); paints black behind so no corner goes transparent. */
export function iris(P, r, cy = GH * 0.4) {
  P.save(); P.globalCompositeOperation = 'destination-in'; P.beginPath(); P.arc(GW / 2, cy, Math.max(0, r), 0, TAU); P.fill();
  P.globalCompositeOperation = 'destination-over'; P.fillStyle = '#000'; P.fillRect(0, 0, GW, GH); P.restore();
}

// ---------- projection ----------
/** The projection look on the picture layer only: warm silver, vignette, and (footage) scratches and dust for frame f. */
export function filmLook(P, f, strength = 1) {
  P.save();
  P.globalCompositeOperation = 'multiply'; P.fillStyle = '#efe7d6'; P.fillRect(0, 0, GW, GH);
  P.globalCompositeOperation = 'screen'; P.fillStyle = '#17140f'; P.fillRect(0, 0, GW, GH);
  P.globalCompositeOperation = 'source-over';
  const g = P.createRadialGradient(GW / 2, GH / 2, GH * 0.42, GW / 2, GH / 2, GH * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.62 * strength + 0.2})`);
  P.fillStyle = g; P.fillRect(0, 0, GW, GH);
  if (strength > 0) {
    for (let k = 0; k < 3; k++) {
      const id = Math.floor((f + k * 5) / 9) * 7 + k;
      if (hash(id * 1.3) > 0.55) continue;
      const x = hash(id * 2.1) * GW + (f % 9) * (hash(id * 3.7) - 0.5) * 6;
      P.fillStyle = hash(id) > 0.5 ? 'rgba(255,250,240,.22)' : 'rgba(0,0,0,.28)';
      const y0 = hash(id * 5.1) * GH * 0.4, y1 = GH - hash(id * 6.3) * GH * 0.3;
      P.fillRect(x, y0, 1 + hash(id * 8.2) * 1.6, y1 - y0);
    }
    const n = Math.floor(hash(f * 0.91) * 5);
    for (let k = 0; k < n; k++) {
      const s = f * 13 + k * 3.1, x = hash(s) * GW, y = hash(s + 1) * GH, r = 1 + hash(s + 2) * 4;
      P.fillStyle = hash(s + 3) > 0.35 ? 'rgba(10,8,6,.55)' : 'rgba(255,252,245,.45)';
      P.beginPath(); P.ellipse(x, y, r, r * (0.4 + hash(s + 4)), hash(s + 5) * 3, 0, TAU); P.fill();
    }
  }
  P.restore();
}
/** Projects the picture layer into the gate on the frame g: flicker and gate weave for footage, black outside. */
export function project(g, pic, t, footage = true) {
  const f = frameOf(t);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const flick = footage ? 1 + (hash(f * 0.37) - 0.5) * 0.07 + (vnoise(t * 3) - 0.5) * 0.05 : 1 + (hash(f * 0.37) - 0.5) * 0.025;
  const wx = footage ? (vnoise(f * 0.21) - 0.5) * 3.2 : 0, wy = footage ? (vnoise(f * 0.17 + 9) - 0.5) * 4.4 : 0;
  g.save(); g.beginPath(); g.roundRect(GX, 0, GW, GH, GR); g.clip();
  g.filter = `brightness(${flick.toFixed(3)})`; g.drawImage(pic, GX + wx, wy); g.filter = 'none';
  g.restore();
}

// ---------- type layer (sharp, steady, drawn on the frame after project) ----------
/**
 * The place card: top left of the gate, a dark box with an inset cream rule, "PLACE · DATE" over one Korean line,
 * pulled out left to right with u (0.22 s), faded with o. Registered once fully out.
 */
export function placeCard(g, read, id, en, ko, u, o = 1, x = GX + 48, y = 56) {
  if (u <= 0 || o <= 0) return;
  g.save(); g.globalAlpha = o;
  g.font = `700 32px ${F.NARROW}`; g.letterSpacing = '5px'; const w1 = g.measureText(en).width;
  g.font = `500 30px ${F.SANS}`; g.letterSpacing = '3px'; const w2 = g.measureText(ko).width;
  const w = Math.max(w1, w2, 220) + 44;
  g.beginPath(); g.rect(x - 4, y - 8, w * u + 8, 128); g.clip();
  g.fillStyle = C.card; g.fillRect(x, y, w, 112);
  g.strokeStyle = C.rule; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, 100);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `700 32px ${F.NARROW}`; g.letterSpacing = '5px'; g.fillStyle = C.type; g.fillText(en, x + 22, y + 48);
  g.font = `500 30px ${F.SANS}`; g.letterSpacing = '3px'; g.fillStyle = C.type2; g.fillText(ko, x + 22, y + 92);
  g.restore();
  if (read && u >= 1 && o >= 1) { read(id + '-en', en, x, y, w, 56); read(id + '-ko', ko, x, y + 56, w, 56); }
}
/** The dark subtitle strip across the bottom of the gate (alpha a). */
export function subBand(g, a) {
  if (a <= 0) return;
  g.save(); g.beginPath(); g.roundRect(GX, 0, GW, GH, GR); g.clip();
  const gr = g.createLinearGradient(0, H - 180, 0, H);
  gr.addColorStop(0, 'rgba(10,9,8,0)'); gr.addColorStop(0.25, `rgba(10,9,8,${0.93 * a})`); gr.addColorStop(1, `rgba(10,9,8,${0.96 * a})`);
  g.fillStyle = gr; g.fillRect(GX, H - 180, GW, 180); g.restore();
}
/** One subtitle cue: the Korean line over an optional Latin line, centred at the bottom of the gate, black stroke. */
export function subtitle(g, read, id, ko, en, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  g.font = `700 42px ${F.SANS}`; g.letterSpacing = '1px'; g.lineWidth = 8; g.strokeStyle = 'rgba(8,7,6,.92)';
  const yk = en ? H - 82 : H - 56, wk = g.measureText(ko).width;
  g.strokeText(ko, W / 2, yk); g.fillStyle = '#fbf8f1'; g.fillText(ko, W / 2, yk);
  if (en) { g.font = `400 29px ${F.NARROW}`; g.letterSpacing = '1.5px'; g.lineWidth = 6; g.strokeText(en, W / 2, H - 38); g.fillStyle = C.cream; g.fillText(en, W / 2, H - 38); }
  g.restore();
  if (read && a >= 1) read(id, ko, W / 2 - wk / 2, yk - 40, wk, 50);
}
