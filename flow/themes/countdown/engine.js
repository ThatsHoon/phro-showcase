// Live Countdown Split-screen: real-time cells of one event, a clock that ticks every second, the screen splitting toward
// zero and merging into one picture at zero while the clock flips.
// Adapted from Lemo-Opuscar styles/countdown/demo (index.html; MIT). Cut out of the film page here: the palette, chips,
// sync badges, the clock with its control strip, event flags, standby slots, the layout interpolation and the many-into-one
// merge. Gone: the NASA footage and its sync table, the transcript and its cues, the score events, the checklist, document,
// thrust and profile cells, the title and end cards. Fonts are installed ones. A cell shows either a capture the flow
// loaded from its own assets/ (an Image) or a function that draws a screen for time t (the starter's placeholders).
import { clamp, lerp, seg, eio, eo } from '/core/lib.js';
import { W, H } from '/core/flow.js';

export const C = {
  bg: '#06080A', panel: '#0B0E11', line: 'rgba(222,232,238,0.16)', ink: '#F2F5F7', dim: '#7C878D',
  org: '#FF5B1F', live: '#FF3B30', plate: 'rgba(6,8,10,0.80)', dark: '#0A0B0C',
};
export const F = { num: '"Liberation Sans Narrow"', mono: '"DejaVu Sans Mono"', ko: '"Noto Sans CJK KR"' };
export const FONTS = ['700 40px "Liberation Sans Narrow"', '400 40px "Liberation Sans Narrow"', '400 20px "DejaVu Sans Mono"', '700 20px "DejaVu Sans Mono"', '500 30px "Noto Sans CJK KR"', '700 30px "Noto Sans CJK KR"'];
export const TR = 0.34, POP = 0.30, MERGE = 0.42, M0 = 24, GUT = 8;
export { clamp, lerp, seg, eio, eo };

const lerpR = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export function text(g, s, x, y, font, color, align = 'left') {
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); g.textAlign = 'left';
}
export const tw = (g, s, font) => { g.font = font; return g.measureText(s).width; };

/** Grid of cols x rows inside the frame margin: gc(c, r, spanC, spanR) -> [x, y, w, h]. */
export function grid(cols, rows, box = [M0, M0, W - 2 * M0, H - 2 * M0]) {
  const cw = (box[2] - GUT * (cols - 1)) / cols, ch = (box[3] - GUT * (rows - 1)) / rows;
  return (c, r, sc = 1, sr = 1) => [box[0] + c * (cw + GUT), box[1] + r * (ch + GUT), cw * sc + GUT * (sc - 1), ch * sr + GUT * (sr - 1)];
}

/**
 * Layout keyframes [{ t, cells: { id: rect }, dur? }]. Cells that stay interpolate (eio), new cells open from their left
 * edge, leaving cells close to the left. Returns [{ id, r, born, k }] in the key's order; born: the cell is new in this key.
 */
export function layoutAt(keys, t) {
  let li = 0; for (let i = 0; i < keys.length; i++) if (t >= keys[i].t) li = i;
  const L = keys[li], P = keys[Math.max(0, li - 1)], dur = L.dur ?? TR;
  const k = li === 0 ? 1 : eio(seg(t, L.t, L.t + dur));
  const out = [];
  for (const [id, b] of Object.entries(L.cells)) {
    const a = li ? P.cells[id] : b;
    out.push({ id, born: !a, k, at: L.t, dur, r: a ? lerpR(a, b, k) : [b[0], b[1], b[2] * k, b[3]] });
  }
  if (k < 1) for (const [id, a] of Object.entries(P.cells)) if (!L.cells[id]) out.push({ id, born: false, k, at: L.t, dur, r: [a[0], a[1], a[2] * (1 - k), a[3]] });
  return out.filter((c) => c.r[2] >= 1);
}

/** A source in a rect: an Image (a capture, graded like footage, cover-cropped around focus) or a function (g, r, t). */
export function source(g, src, r, t, focus = [0.5, 0.5]) {
  const [x, y, w, h] = r;
  if (typeof src === 'function') { src(g, r, t); return; }
  const iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height, s = Math.max(w / iw, h / ih);
  const sw = w / s, sh = h / s, sx = clamp(focus[0] * iw - sw / 2, 0, iw - sw), sy = clamp(focus[1] * ih - sh / 2, 0, ih - sh);
  g.save(); g.filter = 'contrast(1.07) saturate(0.9) brightness(0.99)'; g.drawImage(src, sx, sy, sw, sh, x, y, w, h); g.restore();
}

export function vignette(g, r) {
  const [x, y, w, h] = r, gr = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.35, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.62);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.36)');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}

/** Camera chip, top-left: plate, square dot (orange = synced), code, Korean name, small English. Returns its width. */
export function chip(g, read, x, y, { code, name, en = '', sync = true }, id = null) {
  const f1 = `700 22px ${F.mono}`, f2 = `700 30px ${F.ko}`, f3 = `400 16px ${F.mono}`;
  const w1 = tw(g, code, f1), w2 = tw(g, name, f2), w3 = en ? tw(g, en, f3) : 0, w = 46 + w1 + 14 + w2 + (en ? 12 + w3 : 0) + 18;
  g.fillStyle = 'rgba(6,8,10,0.84)'; g.fillRect(x, y, w, 50);
  g.fillStyle = sync ? C.org : C.dim; g.fillRect(x + 16, y + 20, 11, 11);
  text(g, code, x + 38, y + 33, f1, C.org);
  g.font = f2; g.fillStyle = C.ink;
  const ny = y + 36;
  if (read && id) { read(id, name, x + 52 + w1, ny - 26, w2, 33); }
  g.fillText(name, x + 52 + w1, ny);
  if (en) text(g, en, x + 64 + w1 + w2, y + 32, f3, C.dim);
  return w;
}

const SYNC = { sync: ['실시간 동기', 'LIVE SYNC'], window: ['같은 시간대 · 프레임 미동기', 'SAME WINDOW'], restored: ['슬로모션 복원 1×', 'REAL-TIME'] };
/** Sync badge right-aligned to x1. kind 'sync' | 'window' (hatched, grey) | 'restored'. Honest labels are part of the look. */
export function badge(g, x1, y, kind = 'sync') {
  const [ko, en] = SYNC[kind], f2 = `500 20px ${F.ko}`, f3 = `400 14px ${F.mono}`;
  const w = 34 + tw(g, ko, f2) + 10 + tw(g, en, f3) + 14, x = x1 - w;
  g.fillStyle = 'rgba(6,8,10,0.84)'; g.fillRect(x, y, w, 36);
  if (kind === 'window') {
    g.save(); g.beginPath(); g.rect(x, y, w, 36); g.clip(); g.strokeStyle = 'rgba(124,135,141,0.28)'; g.lineWidth = 2;
    for (let k = -40; k < w + 40; k += 9) { g.beginPath(); g.moveTo(x + k, y + 36); g.lineTo(x + k + 36, y); g.stroke(); }
    g.restore(); g.strokeStyle = C.dim; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, 35);
    g.beginPath(); g.arc(x + 17, y + 18, 5, 0, 7); g.stroke();
  } else { g.fillStyle = C.org; g.beginPath(); g.arc(x + 17, y + 18, 5, 0, 7); g.fill(); }
  text(g, ko, x + 30, y + 25, f2, C.ink); text(g, en, x + 40 + tw(g, ko, f2), y + 24, f3, kind === 'window' ? C.dim : C.org);
  return w;
}

/** An empty grid slot waiting for its feed: dashed frame, ring, "대기 STANDBY". */
export function standby(g, r, a = 1) {
  const [x, y, w, h] = r;
  g.save(); g.globalAlpha *= a;
  g.fillStyle = C.panel; g.fillRect(x, y, w, h);
  g.strokeStyle = C.line; g.lineWidth = 1; g.setLineDash([6, 6]); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); g.setLineDash([]);
  g.strokeStyle = 'rgba(124,135,141,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x + w / 2 - 92, y + h / 2 - 8, 7, 0, 7); g.stroke();
  text(g, '대기', x + w / 2 - 74, y + h / 2, `500 22px ${F.ko}`, C.dim);
  text(g, 'STANDBY', x + w / 2 - 14, y + h / 2 - 1, `400 16px ${F.mono}`, 'rgba(124,135,141,0.7)');
  g.restore();
}

/**
 * One cell: black, the source, a vignette, a 1 px border, chip, badge, and a 3 px orange border flash when it lands.
 * cell = one entry of layoutAt; meta = { code, name, en, sync: 'sync' | 'window' | 'restored' | '' }.
 */
export function cell(g, read, c, src, meta, t, { chrome = 1, focus, readName = false } = {}) {
  const r = c.r;
  g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip();
  g.fillStyle = '#000'; g.fillRect(...r);
  // a cell opening from its left edge shows its picture at full size, uncovered from the left
  const full = c.born && c.k < 1 ? [r[0], r[1], r[2] / Math.max(c.k, 1e-3), r[3]] : r;
  source(g, src, full, t, focus);
  vignette(g, r);
  if (chrome > 0 && r[2] > 260) {
    g.globalAlpha = chrome;
    const cw = chip(g, readName && c.k >= 1 && chrome >= 1 ? read : null, r[0] + 14, r[1] + 14, { ...meta, sync: meta.sync && meta.sync !== 'window' }, `cam-${c.id}`);
    if (meta.sync) { const bx = r[0] + r[2] - 14; if (cw + 340 < r[2]) badge(g, bx, r[1] + 21, meta.sync); else badge(g, bx, r[1] + r[3] - 50, meta.sync); }
    g.globalAlpha = 1;
  }
  g.restore();
  if (chrome > 0) {
    g.save(); g.globalAlpha = chrome; g.strokeStyle = C.line; g.lineWidth = 1; g.strokeRect(r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1); g.restore();
    if (c.born) { const fl = 1 - seg(t, c.at + c.dur * 0.6, c.at + c.dur + 0.18); if (fl > 0) { g.strokeStyle = `rgba(255,91,31,${fl})`; g.lineWidth = 3; g.strokeRect(r[0] + 1.5, r[1] + 1.5, r[2] - 3, r[3] - 3); } }
  }
}

/** Digits centred in fixed-width slots, so the clock never jitters when a second ticks over. Returns the width. */
export function slots(g, str, x, y, font, color) {
  g.font = font; const dw = Math.max(...'0123456789'.split('').map((d) => g.measureText(d).width));
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let cx = x;
  for (const ch of str) { const sw = /[0-9]/.test(ch) ? dw : g.measureText(ch).width; g.fillText(ch, cx + sw / 2, y); cx += sw; }
  g.textAlign = 'left'; return cx - x;
}

/**
 * The clock block. M is event time (negative before zero). strip = [[ko, en], ...] control segments; hands = the M at which
 * each segment after the first takes control (the active one fills orange with a short flash). At M >= 0 the block inverts:
 * orange ground, dark digits, T+ and the elapsed header. Strip labels are registered with read().
 */
export function clock(g, read, r, M, { strip = [], hands = [], over = false, header = ['카운트다운', 'COUNTDOWN'], after = ['경과 시간', 'ELAPSED'] } = {}) {
  const [x, y, w, h] = r, neg = M < 0, inv = !neg;
  g.fillStyle = inv ? C.org : over ? C.plate : C.panel; g.fillRect(x, y, w, h);
  const flash = inv ? Math.exp(-M * 6) : 0;
  if (flash > 0.01) { g.fillStyle = `rgba(255,255,255,${flash * 0.8})`; g.fillRect(x, y, w, h); }
  g.strokeStyle = inv ? C.org : C.line; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const ink = inv ? C.dark : C.ink, acc = inv ? C.dark : C.org, dim = inv ? 'rgba(10,11,12,0.6)' : C.dim;
  const hd = inv ? after : header;
  text(g, hd[0], x + 22, y + 38, `500 22px ${F.ko}`, dim);
  text(g, hd[1], x + 34 + tw(g, hd[0], `500 22px ${F.ko}`), y + 37, `400 15px ${F.mono}`, dim);
  // control strip
  let hi = 0, ht = -1e9; hands.forEach((m, i) => { if (M >= m) { hi = i + 1; ht = m; } });
  const hk = eo(seg(M, ht, ht + 0.3)), n = strip.length, sy = y + 54, sh = 52, sgap = 6;
  const sw = n ? (w - 44 - sgap * (n - 1)) / n : 0;
  strip.forEach(([ko, en], i) => {
    const bx = x + 22 + i * (sw + sgap), act = i === hi, done = i < hi;
    g.fillStyle = inv ? 'rgba(10,11,12,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(bx, sy, sw, sh);
    if (act) { g.fillStyle = inv ? C.dark : C.org; g.fillRect(bx, sy, sw * (i === 0 && ht < -1e8 ? 1 : hk), sh); }
    else if (done) { g.fillStyle = inv ? 'rgba(10,11,12,0.28)' : 'rgba(255,91,31,0.22)'; g.fillRect(bx, sy, sw, sh); }
    const col = act ? (inv ? C.org : C.dark) : done ? ink : dim;
    g.font = `700 30px ${F.ko}`; g.fillStyle = col;
    const lw = g.measureText(ko).width; read(`strip-${i}`, ko, bx + 14, sy + 13, lw, 30); g.fillText(ko, bx + 14, sy + 38);
    if (en && sw - lw > 90) text(g, en, bx + sw - 10, sy + 36, `400 14px ${F.mono}`, col, 'right');
  });
  if (ht > -1e8 && M - ht < 0.6 && M >= ht) { g.fillStyle = `rgba(255,248,236,${0.35 * (1 - (M - ht) / 0.6)})`; g.fillRect(x, y, w, h); }
  // digits: each new second drops in from 14 px above in 0.12 s; tenths in grey; a ten-segment sub-second bar
  const a = Math.abs(M), secs = Math.floor(a + 1e-9), tenth = Math.floor((a % 1) * 10 + 1e-9), sub = a % 1;
  const since = neg ? 1 - sub : sub, top = sy + sh + 14, room = y + h - 26 - top;
  const fs = Math.min(190, room * 0.95, w * 0.22), sym = fs * 0.85, drop = (1 - eo(clamp(since / 0.12))) * -14 * fs / 132;
  const base = top + fs * 0.86 + Math.max(0, (room - fs) * 0.4);
  text(g, neg ? 'T−' : 'T+', x + 22, base, `700 ${sym}px ${F.num}`, acc);
  const x0 = x + 30 + tw(g, 'T−', `700 ${sym}px ${F.num}`);
  g.save(); g.beginPath(); g.rect(x, base - fs * 0.95, w, fs * 1.1); g.clip();
  const dw = slots(g, `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, x0, base + drop, `700 ${fs}px ${F.num}`, ink);
  g.restore();
  slots(g, '.' + tenth, x0 + 6 + dw, base, `400 ${fs * 0.41}px ${F.num}`, dim);
  const bx = x + 22, by = Math.min(base + 16, y + h - 14), bn = 10, bw = (w - 44 - (bn - 1) * 4) / bn;
  for (let i = 0; i < bn; i++) {
    const on = neg ? i < Math.ceil((1 - sub) * 10 - 1e-6) : i < Math.floor(sub * 10) + 1;
    g.fillStyle = on ? acc : inv ? 'rgba(10,11,12,0.18)' : 'rgba(255,255,255,0.10)';
    g.fillRect(bx + i * (bw + 4), by, bw, 7);
  }
}

/** Event flag: an orange bar with dark type sliding in from the left at the bottom of rect r on its call (t0). */
export function flag(g, read, id, r, t, t0, ko, en = '') {
  const s = eo(seg(t, t0, t0 + 0.26)), f1 = `700 40px ${F.ko}`, f2 = `700 18px ${F.mono}`;
  const w = 40 + tw(g, ko, f1) + (en ? 18 + tw(g, en, f2) : 0) + 24, bx = r[0] + 16, by = r[1] + r[3] - 88;
  g.save(); g.beginPath(); g.rect(...r); g.clip();
  g.fillStyle = C.org; g.fillRect(bx, by, w * s, 70);
  g.beginPath(); g.rect(bx, by, w * s, 70); g.clip();
  g.font = f1; g.fillStyle = C.dark; g.fillText(ko, bx + 22, by + 49);
  if (s >= 1) read(id, ko, bx + 22, by + 15, tw(g, ko, f1), 42);
  if (en) text(g, en, bx + 40 + tw(g, ko, f1), by + 45, f2, 'rgba(10,11,12,0.72)');
  g.restore();
}

/**
 * Many into one, the style's signature at zero. cells: [{ r (grid rect), tile (its tile of the full frame), src }]; one: the
 * full-screen source. Over MERGE s from t0 each cell moves to its tile and cross-fades to the same full picture; chrome is
 * gone in the first half. Returns k (0..1). Call flash() afterwards.
 */
export function manyIntoOne(g, t, t0, cells, one) {
  const k = eio(seg(t, t0, t0 + MERGE)), fade = eio(seg(t, t0, t0 + MERGE * 0.8));
  if (k >= 1) { source(g, one, [0, 0, W, H], t); return 1; }
  for (const c of cells) {
    const r = lerpR(c.r, c.tile, k);
    g.save(); g.beginPath(); g.rect(...r); g.clip();
    g.fillStyle = '#000'; g.fillRect(...r);
    source(g, c.src, r, t); vignette(g, r);
    g.globalAlpha = fade; source(g, one, [0, 0, W, H], t);
    g.restore();
    if (k < 0.45) { g.save(); g.globalAlpha = 1 - k / 0.45; g.strokeStyle = C.line; g.strokeRect(r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1); g.restore(); }
  }
  return k;
}

/** The warm white flash at zero (decay tau about 0.11 s). */
export function flash(g, t, t0) {
  if (t < t0 - 0.02 || t > t0 + 1.2) return;
  g.fillStyle = `rgba(255,248,236,${0.7 * Math.exp(-Math.max(0, t - t0) * 9)})`; g.fillRect(0, 0, W, H);
}

/** Backing gradient for the clock plate over a full-screen picture. */
export function plateShade(g) {
  const gr = g.createLinearGradient(0, H - 340, 0, H); gr.addColorStop(0, 'rgba(6,8,10,0)'); gr.addColorStop(1, 'rgba(6,8,10,0.75)');
  g.fillStyle = gr; g.fillRect(0, H - 340, W, 340);
}

/**
 * Placeholder screen for a starter without captures: a plain grey interface, bars instead of words, marked
 * "PLACEHOLDER" in its corner. kind: 'queue' (rows arriving), 'log' (lines scrolling), 'work' (a progress bar), 'result'
 * (a finished table). seed varies it. A real flow passes Images of the project's own captures instead.
 */
export function placeholder(kind, seed = 1, speed = 1) {
  const rnd = (i) => { const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  return (g, r, t) => {
    const [x, y, w, h] = r, u = Math.min(w, h) / 512;
    g.fillStyle = '#1A1E22'; g.fillRect(x, y, w, h);
    g.fillStyle = '#23282D'; g.fillRect(x, y, w, 40 * u);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#3A4046'; g.beginPath(); g.arc(x + (22 + i * 20) * u, y + 20 * u, 5 * u, 0, 7); g.fill(); }
    const px = x + 28 * u, pw = w - 56 * u, py = y + 64 * u;
    const bar = (bx, by, bw, bh, c) => { g.fillStyle = c; g.fillRect(bx, by, Math.max(0, bw), bh); };
    if (kind === 'queue') {
      const n = Math.floor(t * 3 * speed) + 3;
      for (let i = 0; i < 9; i++) {
        const j = n - i, ry = py + i * 46 * u, a = i === 0 ? eo((t * 3 * speed) % 1) : 1;
        if (ry > y + h - 40 * u) break;
        g.globalAlpha = a; bar(px, ry, pw, 36 * u, '#2A3036'); bar(px + 12 * u, ry + 13 * u, (90 + rnd(j) * 160) * u, 10 * u, '#6B757C');
        bar(px + pw - 70 * u, ry + 13 * u, 50 * u, 10 * u, i === 0 ? '#9AA3A9' : '#454C52'); g.globalAlpha = 1;
      }
    } else if (kind === 'log') {
      const off = (t * 70 * speed * u) % (26 * u), first = Math.floor(t * 70 * speed / 26);
      g.save(); g.beginPath(); g.rect(px, py, pw, h - 96 * u); g.clip();
      for (let i = 0; i < 24; i++) { const ly = py + i * 26 * u - off; bar(px, ly, 30 * u, 8 * u, '#454C52'); bar(px + 40 * u, ly, (60 + rnd(first + i) * (pw / u - 140)) * u, 8 * u, rnd(first + i + 7) > 0.85 ? '#B9C1C6' : '#6B757C'); }
      g.restore();
    } else if (kind === 'work') {
      const p = (0.18 + 0.5 * rnd(3) + t * 0.22 * speed) % 1;
      bar(px, py, pw * 0.5, 14 * u, '#6B757C'); bar(px, py + 40 * u, pw, 22 * u, '#2A3036'); bar(px, py + 40 * u, pw * p, 22 * u, '#9AA3A9');
      for (let i = 0; i < 6; i++) { const ry = py + (90 + i * 36) * u; if (ry > y + h - 50 * u) break; bar(px, ry, 18 * u, 18 * u, (t * 4 * speed + i + seed) % 6 < 3 ? '#9AA3A9' : '#3A4046'); bar(px + 32 * u, ry + 4 * u, (120 + rnd(i) * 200) * u, 10 * u, '#545C62'); }
    } else {
      bar(px, py, pw * 0.42, 22 * u, '#B9C1C6'); bar(px, py + 36 * u, pw * 0.3, 10 * u, '#6B757C');
      const cols = Math.max(2, Math.floor(pw / (150 * u)));
      for (let i = 0; i < cols * 3; i++) { const cx = px + (i % cols) * (pw / cols), cy = py + (80 + Math.floor(i / cols) * 120) * u; if (cy + 100 * u > y + h - 30 * u) break; bar(cx, cy, pw / cols - 14 * u, 100 * u, '#2A3036'); bar(cx + 14 * u, cy + 20 * u, (pw / cols - 60 * u) * (0.4 + 0.5 * rnd(i)), 12 * u, '#9AA3A9'); bar(cx + 14 * u, cy + 56 * u, 70 * u, 24 * u, '#6B757C'); }
    }
    text(g, 'PLACEHOLDER', x + 28 * u, y + h - 16 * u, `400 ${Math.max(12, 14 * u)}px ${F.mono}`, 'rgba(154,163,169,0.55)');
  };
}
