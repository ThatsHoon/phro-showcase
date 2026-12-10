// Sports Telestrator: a pundit's analysis segment. Play the picture, freeze it, draw on it with marker lines, rings
// and a red patch for the empty space, then play on. A studio show's packaging (corner bug, score bar, source clock,
// a yellow wipe) holds it together.
// Adapted from Lemo-Opuscar styles/telestrator/demo (MIT): the drawing helpers of demo/index.html (marker, ring, tag,
// spot, flash, grade, bugTop, bugScore, clockTag, stopwatch, comet, wipe, rewindFx) cut out into this one file and
// given the canvas as their first argument. Left out: the match footage, tracking keyframes, goals, voice, subtitles,
// sound, the shot-map homography and the end card. The demo's fonts are replaced by installed ones.
// The picture under the marks is the project's own material: captured screens or video frames passed to `footage`.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, hash } from '/core/lib.js';

export { clamp, lerp, seg, eo, eio, back, hash };

/** Three roles, one colour each, for the whole flow. */
export const COL = {
  ink: '#FFD400',      // the thing we follow, its path, main marker lines
  def: '#3FD8FF',      // what stands against it (other items, a blocker)
  space: '#FF3B30',    // a gap nobody covers, a problem
  chalk: '#F4F1E8',    // traced lines, neutral marks, stamps
  board: '#0C1411',    // the show's board
  card: 'rgba(8,12,14,0.9)',
  solid: '#080C0E',
};
export const FONT = { ko: '"Noto Sans CJK KR"', cond: '"Liberation Sans Narrow"', mono: '"DejaVu Sans Mono"' };
/** Pass to defineFlow({ fonts }). */
export const FONTS = [`900 40px ${FONT.ko}`, `500 20px ${FONT.ko}`, `bold italic 36px ${FONT.cond}`, `bold 21px ${FONT.cond}`, `24px ${FONT.mono}`];

// —— paths ——
/** Hand-drawn feel: a small deterministic jitter at the inner vertices. */
export const wob = (pts, amp, seed) => pts.map((p, i) => {
  if (i === 0 || i === pts.length - 1) return p;
  const n = (hash(seed + i * 3.1) - 0.5) * 2 * amp; return [p[0] + n, p[1] + n * 0.6];
});
/** Quadratic curve a → b bent toward c, as points. */
export function bez(a, c, b, n = 28) {
  const o = [];
  for (let i = 0; i <= n; i++) { const u = i / n; o.push([(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]); }
  return o;
}
export const plen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/** The first k (0..1) of a polyline by length. */
export function partial(pts, k) {
  const L = plen(pts) * clamp(k), o = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) { const u = (L - acc) / (d || 1); o.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); return o; }
    acc += d; o.push(pts[i]);
  }
  return o;
}
const path = (g, pts) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };

// —— marks ——
/** Marker line drawn along its length to k: dark outline, glowing core, thin highlight. dash for an intended path, arrow pops in over the last 10%. */
export function marker(g, pts, k, col, w = 9, o = {}) {
  if (k <= 0) return;
  const p = partial(pts, k); if (p.length < 2) return;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.dash) g.setLineDash(o.dash);
  path(g, p); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = w + 6; g.stroke();
  g.shadowColor = col; g.shadowBlur = 18; path(g, p); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  g.shadowBlur = 0; path(g, p); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(2, w * 0.28); g.stroke();
  g.setLineDash([]);
  if (o.arrow && k > 0.9) {
    const a = p[p.length - 1], b = p[Math.max(0, p.length - 4)], ang = Math.atan2(a[1] - b[1], a[0] - b[0]), s = w * 3.2 * eo(seg(k, 0.9, 1));
    g.translate(a[0], a[1]); g.rotate(ang);
    g.beginPath(); g.moveTo(s * 0.4, 0); g.lineTo(-s, -s * 0.62); g.lineTo(-s * 0.62, 0); g.lineTo(-s, s * 0.62); g.closePath();
    g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.stroke();
    g.shadowColor = col; g.shadowBlur = 16; g.fillStyle = col; g.fill();
  }
  g.restore();
}

/** Ring under a subject, drawn clockwise to k, with an outer dashed ring turning at 60 px/s. ry defaults to the ground perspective (0.36 r); pass ry for a flat screen. beam: a light column while it moves. */
export function ring(g, x, y, r, col, k = 1, t = 0, o = {}) {
  if (k <= 0) return;
  const ry = o.ry ?? r * 0.36, e = eo(k);
  g.save();
  if (o.beam) {
    const gr = g.createLinearGradient(x, y - r * 3.2, x, y);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col + '55');
    g.globalAlpha = k * 0.9; g.fillStyle = gr;
    g.beginPath(); g.moveTo(x - r * 0.55, y - r * 3.2); g.lineTo(x + r * 0.55, y - r * 3.2); g.lineTo(x + r, y); g.lineTo(x - r, y); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  g.beginPath(); g.ellipse(x, y, r * e, ry * e, 0, 0, Math.PI * 2); g.fillStyle = col + '30'; g.fill();
  g.lineWidth = 11; g.strokeStyle = 'rgba(0,0,0,0.5)';
  g.beginPath(); g.ellipse(x, y, r, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e); g.stroke();
  g.shadowColor = col; g.shadowBlur = 16; g.lineWidth = 6; g.strokeStyle = col; g.stroke(); g.shadowBlur = 0;
  g.setLineDash([16, 14]); g.lineDashOffset = -t * 60; g.lineWidth = 3; g.globalAlpha = 0.85 * k;
  g.beginPath(); g.ellipse(x, y, r + 14, ry + 14 * ry / r, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
}

/** Red patch for the space nobody covers: fill 0.36 and a dashed edge, growing with k. */
export function space(g, cx, cy, rx, ry, rot, k) {
  if (k <= 0) return;
  const e = eo(k);
  g.save();
  g.globalAlpha = 0.36 * e; g.fillStyle = COL.space; g.beginPath(); g.ellipse(cx, cy, rx * e, ry * e, rot, 0, Math.PI * 2); g.fill();
  g.globalAlpha = e; g.setLineDash([14, 10]); g.strokeStyle = COL.space; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); g.stroke();
  g.restore();
}

/** Comet: a glowing trail through screen points, oldest first. Keep only the last ~0.24 s of a path. */
export function comet(g, pts, col = COL.ink, w = 14) {
  if (pts.length < 2) return;
  g.save(); g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 20;
  for (let i = 1; i < pts.length; i++) {
    const u = i / pts.length; g.globalAlpha = u; g.strokeStyle = col; g.lineWidth = 4 + w * u;
    g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke();
  }
  const [hx, hy] = pts[pts.length - 1];
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, w * 0.75, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Label card: black card, coloured bar on the left, a big Korean line and a small spaced English line in the role colour. Wipes in with k; registered with read() once landed. Returns its box. */
export function tag(g, read, id, x, y, ko, en, col, k = 1, o = {}) {
  const size = o.size ?? 40, es = o.esize ?? 21;
  g.save();
  g.font = `900 ${size}px ${FONT.ko}`; const wk = g.measureText(ko).width;
  g.font = `bold ${es}px ${FONT.cond}`; g.letterSpacing = '2px'; const we = en ? g.measureText(en).width : 0; g.letterSpacing = '0px';
  const w = Math.max(wk, we) + 46, h = size + (en ? es + 8 : 0) + 26, ax = o.right ? x - w : x;
  if (k > 0) {
    g.beginPath(); g.rect(ax, y, w * eo(k), h); g.clip();
    g.fillStyle = COL.card; g.fillRect(ax, y, w, h);
    g.fillStyle = col; g.fillRect(ax, y, 8, h);
    g.textBaseline = 'top'; g.fillStyle = '#fff'; g.font = `900 ${size}px ${FONT.ko}`; g.fillText(ko, ax + 26, y + 10);
    if (en) { g.fillStyle = col; g.font = `bold ${es}px ${FONT.cond}`; g.letterSpacing = '2px'; g.fillText(en, ax + 27, y + 18 + size); }
  }
  g.restore();
  if (k >= 1 && read) read(id, ko, ax + 26, y + 10, wk, size * 1.1);
  return { x: ax, y, w, h };
}

// —— the picture ——
/**
 * Freeze camera. Before t0 the picture is still (zoom 1). At t0 it punches 1.035 → 1 in 0.35 s, then creeps 1.2 %
 * over `creep` seconds toward (cx, cy). Overlays drawn inside apply() move with the picture; map() gives frame points
 * for cards and read() boxes.
 */
export function freezeView(t, t0, { cx = W / 2, cy = H / 2, creep = 2 } = {}) {
  const lt = t - t0;
  const z = lt < 0 ? 1 : lerp(1.035, 1, eo(seg(lt, 0, 0.35))) + 0.012 * seg(lt, 0.35, 0.35 + creep);
  return {
    z, freeze: lt >= 0 ? eo(seg(lt, 0, 0.2)) : 0,
    apply(g) { g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); },
    map(p) { return [cx + (p[0] - cx) * z, cy + (p[1] - cy) * z]; },
  };
}

/** Footage from captured frames: frame number f (fractional = slow motion) cross-blends its two neighbours. frames is an array of images or canvases. */
export function footage(g, frames, f) {
  const i = clamp(Math.floor(f), 0, frames.length - 1), u = f - Math.floor(f), A = frames[i], B = frames[Math.min(i + 1, frames.length - 1)];
  g.drawImage(A, 0, 0, W, H);
  if (u > 0.02 && B !== A) { g.save(); g.globalAlpha = u; g.drawImage(B, 0, 0, W, H); g.restore(); }
}

/** The one grade. freeze (0..1): desaturate 42 %, a cool cast, a heavier vignette. */
export function grade(g, freeze = 0) {
  g.save();
  if (freeze > 0) {
    g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,128,${0.42 * freeze})`; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(10,22,30,${0.16 * freeze})`; g.fillRect(0, 0, W, H);
  }
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${0.38 + 0.2 * freeze})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.restore();
}

/** Spotlight: everything outside the ellipse darkens to 0.42 with k. */
export function spot(g, cx, cy, rx, ry, k) {
  if (k <= 0) return;
  g.save(); g.fillStyle = `rgba(0,0,0,${0.42 * k})`;
  g.beginPath(); g.rect(0, 0, W, H); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2, true); g.fill('evenodd');
  g.restore();
}

/** White flash on a freeze: a peaks at t0 and is gone after d. */
export function flash(g, t, t0, d = 0.12, a = 0.55) {
  const k = seg(t, t0, t0 + d); if (k <= 0 || k >= 1) return;
  g.save(); g.fillStyle = `rgba(255,255,255,${a * (1 - k)})`; g.fillRect(0, 0, W, H); g.restore();
}

// —— packaging ——
const MODES = { live: ['라이브', 'LIVE', COL.space], ana: ['분석', 'ANALYSIS', COL.ink], rep: ['다시 보기', 'REPLAY', COL.def] };
/** Corner bug, top right: the show's name on a yellow block and the mode line (live, ana, rep) in the mode's colour. Present from frame 0. */
export function bug(g, mode, { mark = '정지', name = 'FREEZE FRAME', x = 1452, y = 38 } = {}) {
  const M = MODES[mode], h = 72;
  g.save(); g.textBaseline = 'middle';
  g.fillStyle = COL.ink; g.fillRect(x, y, 112, h);
  g.fillStyle = '#0B0F14'; g.font = `900 36px ${FONT.ko}`; g.textAlign = 'center'; g.fillText(mark, x + 56, y + h / 2 + 1); g.textAlign = 'left';
  g.fillStyle = COL.solid; g.fillRect(x + 112, y, 316, h);
  g.fillStyle = '#fff'; g.font = `bold italic 28px ${FONT.cond}`; g.letterSpacing = '3px'; g.fillText(name, x + 130, y + 24);
  g.letterSpacing = '1px'; g.fillStyle = M[2]; g.font = `500 20px ${FONT.ko}`; g.fillText(M[0], x + 130, y + 52);
  const kw = g.measureText(M[0]).width;
  g.font = `bold 18px ${FONT.cond}`; g.letterSpacing = '3px'; g.fillText(M[1], x + 142 + kw, y + 53);
  if (mode === 'live') { g.beginPath(); g.arc(x + 404, y + 24, 7, 0, Math.PI * 2); g.fillStyle = COL.space; g.fill(); }
  g.restore();
}

/**
 * Score bar, bottom right: `left a – b right` and a time, the two sides named in up to 3 Korean or 4 Latin letters.
 * fa, fb (0..1) roll a or b up from one less on the frame the count changes, with a yellow flash; 0 shows the old
 * number, 1 the new. With read, the two names are registered as must-read.
 */
export function scoreBar(g, { left = 'IN', right = 'OUT', a = 0, b = 0, fa = 1, fb = 1, time = '', read = null, x = 1392, y = 926 } = {}) {
  const h = 70, mid = y + h / 2 + 2, name = `bold italic 34px ${FONT.cond}, ${FONT.ko}`;
  const digit = (n, f, cx) => {
    g.save(); g.beginPath(); g.rect(cx - 22, y + 10, 44, h - 20); g.clip();
    if (f > 0 && f < 1) { const up = eio(clamp(f * 1.6)); g.fillText(String(n - 1), cx, mid - 54 * up); g.fillText(String(n), cx, mid + 54 * (1 - up)); }
    else g.fillText(String(f <= 0 ? n - 1 : n), cx, mid);
    g.restore();
  };
  g.save(); g.textBaseline = 'middle';
  g.fillStyle = COL.solid; g.fillRect(x, y, 488, h);
  g.fillStyle = '#fff'; g.font = name; g.letterSpacing = '2px'; g.fillText(left, x + 22, mid);
  const wl = g.measureText(left).width;
  g.fillStyle = COL.ink; g.fillRect(x + 108, y + 10, 150, h - 20);
  g.fillStyle = '#0B0F14'; g.font = `bold italic 44px ${FONT.cond}`; g.textAlign = 'center';
  digit(a, fa, x + 145); g.fillText('–', x + 183, mid); digit(b, fb, x + 222);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = name; g.fillText(right, x + 276, mid);
  const wr = g.measureText(right).width;
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x + 368, y + 12, 2, h - 24);
  g.fillStyle = COL.ink; g.font = `bold italic 34px ${FONT.cond}`; g.fillText(time, x + 388, mid);
  for (const f of [fa, fb]) if (f > 0 && f < 1) { g.fillStyle = `rgba(255,212,0,${0.6 * (1 - f)})`; g.fillRect(x, y, 488, h); }
  g.restore();
  if (read) { read('score-left', left, x + 22, mid - 20, wl, 40); read('score-right', right, x + 276, mid - 20, wr, 40); }
}

/** Source clock, top left, on every analysis shot: icon, source seconds, frame number. mode: freeze, slow, rew, play. */
export function clock(g, sec, fps, mode) {
  const f = Math.round(sec * fps), s = Math.floor(sec), cc = Math.min(99, Math.round((sec - s) * 100));
  const icon = { freeze: '❚❚', rew: '◀◀', slow: '▶ ½' }[mode] ?? '▶';
  g.save(); g.fillStyle = 'rgba(8,12,14,0.85)'; g.fillRect(40, 38, 330, 52);
  g.fillStyle = mode === 'freeze' ? COL.ink : '#fff'; g.font = `24px ${FONT.mono}`; g.textBaseline = 'middle';
  g.fillText(`${icon}  ${String(s).padStart(2, '0')}.${String(cc).padStart(2, '0')}s  F${String(f).padStart(3, '0')}`, 58, 65);
  g.restore();
}

/** Stopwatch card counted from source frames: runs white, holds yellow. */
export function stopwatch(g, x, y, sec, { label = '받기 → 결과', k = 1, hold = false } = {}) {
  if (k <= 0) return;
  g.save(); g.globalAlpha = k;
  g.fillStyle = COL.card; g.fillRect(x, y, 260, 100); g.fillStyle = COL.ink; g.fillRect(x, y, 8, 100);
  g.fillStyle = 'rgba(255,255,255,0.65)'; g.font = `500 20px ${FONT.ko}`; g.textBaseline = 'top'; g.fillText(label, x + 24, y + 12);
  g.fillStyle = hold ? COL.ink : '#fff'; g.font = `bold italic 50px ${FONT.cond}`; g.fillText(sec.toFixed(2) + ' s', x + 22, y + 40);
  g.restore();
}

/** The packaging wipe between segments: a slanted yellow band with dark edges crossing in d seconds, centred on t0. */
export function wipe(g, t, t0, d = 0.34) {
  const k = seg(t, t0 - d / 2, t0 + d / 2); if (k <= 0 || k >= 1) return;
  g.save(); g.translate(lerp(-900, W + 900, eio(k)), 0); g.transform(1, 0, -0.38, 1, 0, 0);
  g.fillStyle = COL.ink; g.fillRect(-260, 0, 520, H);
  g.fillStyle = '#0B0F14'; g.fillRect(-300, 0, 40, H); g.fillRect(260, 0, 18, H);
  g.restore();
}

/** Rewind overlay: tracking bars, a big ◀◀ and the word. Pair with footage played backwards and a ±13 px jitter. */
export function rewind(g, t, word = '되감기') {
  g.save();
  for (let i = 0; i < 4; i++) { const y = (hash(Math.floor(t * 30) + i * 7) * H) | 0; g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y, W, 6 + hash(i + Math.floor(t * 30)) * 24); }
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = `bold italic 120px ${FONT.cond}`; g.textBaseline = 'middle'; g.fillText('◀◀', 120, 540);
  g.font = `900 46px ${FONT.ko}`; g.fillText(word, 420, 520);
  g.font = `bold 26px ${FONT.cond}`; g.letterSpacing = '4px'; g.fillStyle = COL.ink; g.fillText('REWIND', 422, 572);
  g.restore();
}
