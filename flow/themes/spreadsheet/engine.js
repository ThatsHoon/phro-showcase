// Spreadsheet Film engine for phro-showcase flows.
// Adapted from Lemo-Opuscar styles/spreadsheet/demo (MIT).
// The demo keeps everything in one index.html, tangled with its film (700 patients, a pivot, voice timings).
// The drawing helpers were cut out of that file into this one: the column layout, the zoom-and-scroll camera,
// the cell painter, merged cells, the selected cell, reference boxes, the cell comment, headers and the shell.
// The film's data, scenes, subtitles and sound events are not here. Inter / Noto Sans SC became installed fonts.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo, ss } from '/core/lib.js';

export const UI = '"Noto Sans","Noto Sans KR","Noto Sans CJK KR",sans-serif';
export const C = {
  ink: '#17120a', amber: '#ffb21f',
  ok: '#b8f25a', okInk: '#2c4a00', no: '#e8382d', noInk: '#ffe0db',
  big: '#2a2f6c', bigInk: 'rgba(255,255,255,0.75)', small: '#dfe6f3', smallInk: '#2a2f6c',
  refA: '#2f6fe0', refB: '#b03ad6', note: '#fff4c7',
  pastel: ['#d4f57a', '#fff09a', '#ffc99e', '#ffb3c9', '#b9dcff', '#a8efd5'],
};
// the shell's fixed bands, and a cell at 100 %: a wide pixel, about 2.9 : 1
export const TITLE_H = 30, TOOL_H = 40, FBAR_H = 50, ROWH_W = 54, TABS_H = 28, STAT_H = 26;
export const SHEET_B = H - TABS_H - STAT_H;
export const RH = 22, CWID = 64;

export const hash2 = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t)).toString(16).padStart(2, '0')).join(''); };
export const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
/** 1 + amt for d seconds after t0: the pop of a result on Enter. */
export const popK = (t, t0, d = 0.2, amt = 0.3) => (t >= t0 && t < t0 + d ? 1 + amt * (1 - (t - t0) / d) : 1);
/** Ring distance from a cell to a centre, in rows: paint order for a sweep. Columns count less because cells are wide. */
export const ringD = (i, j, c, r, kx = 0.6) => Math.max(Math.abs(i + 0.5 - c) * kx, Math.abs(j + 0.5 - r));

// ---- text typed letter by letter; a formula is [[text, colour], ...] ----
export const flat = (parts) => parts.flatMap(([s, c]) => [...s].map((ch) => [ch, c]));
export function typed(s, t, a, b) { if (t < a) return ''; if (t >= b) return s; const ch = [...s]; return ch.slice(0, Math.floor(seg(t, a, b) * ch.length + 1e-6)).join(''); }
export function typedParts(parts, t, a, b) { const L = flat(parts); if (t >= b) return L; if (t < a) return []; return L.slice(0, Math.floor(seg(t, a, b) * L.length + 1e-6)); }
/** The selected cell never slides: n whole-cell hops from a to b ({c, r}) between t0 and t1. Returns the cell at t. */
export function hop(a, b, n, t0, t1, t) {
  const q = Math.round(clamp(Math.floor(seg(t, t0, t1) * n + 1e-6), 0, n)), u = q / n;
  return { c: Math.round(lerp(a.c, b.c, u)), r: Math.round(lerp(a.r, b.r, u)), n: q };
}

// ---- drawing primitives (screen space) ----
export const rect = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
export function text(g, s, x, y, font, col, align = 'left', base = 'middle') { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); }
export const line = (g, x1, y1, x2, y2, col, w = 1) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const tw = (g, s, font) => { g.font = font; return g.measureText(s).width; };
function tri(g, x, y, s, col, dir = 'down') {
  g.fillStyle = col; g.beginPath();
  if (dir === 'down') { g.moveTo(x - s, y - s / 2); g.lineTo(x + s, y - s / 2); g.lineTo(x, y + s / 2); }
  else if (dir === 'up') { g.moveTo(x - s, y + s / 2); g.lineTo(x + s, y + s / 2); g.lineTo(x, y - s / 2); }
  else if (dir === 'left') { g.moveTo(x + s / 2, y - s); g.lineTo(x + s / 2, y + s); g.lineTo(x - s / 2, y); }
  else { g.moveTo(x - s / 2, y - s); g.lineTo(x - s / 2, y + s); g.lineTo(x + s / 2, y); }
  g.fill();
}

// ---- the camera: the sheet's own zoom and scroll ----
const EASE = { eio, ss, eo, lin: (x) => x };
/** keys [{ t, at: [col, row], z, e }] -> { c, r, z }. Zoom is interpolated in log space; `e` eases into the key. */
export function camera(keys, t) {
  let q = 0; while (q < keys.length - 2 && t > keys[q + 1].t) q++;
  const A = keys[q], B = keys[q + 1], u = (EASE[B.e] || EASE.lin)(seg(t, A.t, B.t));
  return { c: lerp(A.at[0], B.at[0], u), r: lerp(A.at[1], B.at[1], u), z: Math.exp(lerp(Math.log(A.z), Math.log(B.z), u)) };
}

/**
 * Build the view for one frame. cam = { c, r, z } (centre in column and row units, so it rides a column reflow).
 * o.widths(i) gives a column's width in world px (0 hides it), o.cols how many columns have their own width.
 * Returns V: the one world -> screen function for everything that lives in the sheet.
 *   V.XC(i), V.YR(j)   screen x of column i's left edge, screen y of row j's top edge
 *   V.box([c0, c1, r0, r1])  -> [x, y, w, h] of a range (inclusive)
 *   V.colW(i), V.z, V.HDR, V.SHEET_Y, V.VW, V.VH
 */
export function view(cam, o = {}) {
  const NC = o.cols ?? 0, widths = o.widths ?? (() => CWID);
  const CX = new Float64Array(NC + 2); let x = 0;
  for (let i = 0; i <= NC; i++) { CX[i] = x; x += i < NC ? widths(i) : CWID; }
  const colX = (i) => (i <= NC ? CX[Math.max(0, i)] : CX[NC] + (i - NC) * CWID);
  const colW = (i) => (i < NC ? widths(Math.max(0, i)) : CWID);
  const colXf = (c) => { const i = Math.floor(c); return colX(i) + (c - i) * colW(i); };
  const z = cam.z, HDR = Math.round(26 * clamp(Math.sqrt(z), 1, 1.45));
  const SHEET_Y = TITLE_H + TOOL_H + FBAR_H + HDR, VW = W - ROWH_W, VH = SHEET_B - SHEET_Y;
  const VCX = ROWH_W + VW / 2, VCY = SHEET_Y + VH / 2;
  // a sheet cannot scroll above row 1 or left of column A
  const cx = Math.max(colXf(cam.c), (VCX - ROWH_W) / z), cy = Math.max(cam.r * RH, (VCY - SHEET_Y) / z);
  const X = (wx) => VCX + (wx - cx) * z, Y = (wy) => VCY + (wy - cy) * z;
  const XC = (i) => Math.round(X(colX(i))), YR = (j) => Math.round(Y(j * RH));
  const xl = cx - (VCX - ROWH_W) / z, xr = cx + (W - VCX) / z;
  let i0 = 0; while (colX(i0 + 1) < xl) i0++;
  let i1 = i0; while (colX(i1) < xr) i1++;
  const j0 = Math.max(0, Math.floor((cy - (VCY - SHEET_Y) / z) / RH)), j1 = Math.ceil((cy + (SHEET_B - VCY) / z) / RH);
  const box = ([c0, c1, r0, r1]) => { const bx = XC(c0), by = YR(r0); return [bx, by, XC(c1 + 1) - bx, YR(r1 + 1) - by]; };
  return { z, HDR, SHEET_Y, VW, VH, XC, YR, colW, box, i0, i1, j0, j1, hidden: (i) => i < NC && colW(i) < 1.5 };
}

/**
 * Paint the visible cells. cell(i, j) returns null (a white cell) or
 * { fill, val, ink, flash }: the conditional fill, the small value, its colour, and 0..1 white flash when the rule fires.
 * Values are not drawn under 6.5 px, so the far view is pure colour. Call `under(g)` inside for things that sit
 * in the sheet (merged cells, the selection, reference boxes): they are clipped to the sheet viewport.
 */
export function sheet(g, V, cell, inside = null) {
  const z = V.z;
  g.save(); g.beginPath(); g.rect(ROWH_W, V.SHEET_Y, V.VW, V.VH); g.clip();
  rect(g, ROWH_W, V.SHEET_Y, V.VW, V.VH, '#ffffff');
  const fs = 11 * z, showVal = fs >= 6.5, valFont = `500 ${fs}px ${UI}`;
  const light = new Path2D(), dark = new Path2D();
  for (let i = V.i0; i <= V.i1; i++) {
    if (V.colW(i) < 0.5) continue;
    const x = V.XC(i), w = V.XC(i + 1) - x;
    for (let j = V.j0; j <= V.j1; j++) {
      const y = V.YR(j), h = V.YR(j + 1) - y, c = cell(i, j);
      if (c?.fill) rect(g, x, y, w, h, c.fill);
      if (c?.flash > 0) rect(g, x, y, w, h, `rgba(255,255,255,${c.flash})`);
      const p = c?.fill ? dark : light; p.moveTo(x + w + 0.5, y); p.lineTo(x + w + 0.5, y + h); p.moveTo(x, y + h + 0.5); p.lineTo(x + w, y + h + 0.5);
      if (showVal && c?.val != null && c.val !== '') {
        // a column too narrow for its value shows hashes
        const v = w < 9 * z + 4 ? (w > 7 ? '#' : '') : w < CWID * z * 0.55 ? '##' : String(c.val);
        text(g, v, x + w / 2, y + h / 2 + 0.5, valFont, c.ink ?? '#8a8a84', 'center');
      }
    }
  }
  g.lineWidth = 1; g.strokeStyle = '#dad9d3'; g.stroke(light); g.strokeStyle = 'rgba(6,4,18,0.42)'; g.stroke(dark);
  for (let i = V.i0; i <= V.i1; i++) if (V.hidden(i)) { const x = V.XC(i) + 0.5; line(g, x, V.SHEET_Y, x, SHEET_B, 'rgba(40,40,40,0.28)', 1); }
  if (inside) inside(g);
  g.restore();
}

/** A merged range: a filled box with a cell border. Returns [x, y, w, h] to put its text in. */
export function merged(g, V, range, { fill = '#ffffff', border = C.ink, lw = 1.5 } = {}) {
  const [x, y, w, h] = V.box(range);
  rect(g, x, y, w, h, fill); g.lineWidth = lw; g.strokeStyle = border; g.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
  return [x, y, w, h];
}

/** The hero: thick ink border, marching ants, a fill handle. range = [c0, c1, r0, r1]. */
export function selection(g, V, range, t) {
  const [x, y, w, h] = V.box(range), lw = 3.5, o = lw + 3;
  g.lineWidth = lw; g.strokeStyle = C.ink; g.strokeRect(x - lw / 2, y - lw / 2, w + lw, h + lw);
  g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.strokeRect(x - o, y - o, w + 2 * o, h + 2 * o);
  g.setLineDash([7, 5]); g.lineDashOffset = -t * 60; g.strokeStyle = C.amber; g.strokeRect(x - o, y - o, w + 2 * o, h + 2 * o); g.setLineDash([]);
  const hs = 10; rect(g, x + w - hs / 2 + 1, y + h - hs / 2 + 1, hs, hs, C.ink); g.strokeStyle = C.amber; g.lineWidth = 2; g.strokeRect(x + w - hs / 2 + 1, y + h - hs / 2 + 1, hs, hs);
}
/** The amber afterimage a hop leaves behind: a = 1 just after the hop, 0 after about 0.22 s. */
export function trail(g, V, range, a) { if (a <= 0) return; const [x, y, w, h] = V.box(range); g.globalAlpha = a * 0.7; rect(g, x, y, w, h, C.amber); g.globalAlpha = 1; }

/** A reference box around a range, in the colour of its name in the formula. */
export function refBox(g, V, range, col, lw = 2.5) {
  const [x, y, w, h] = V.box(range);
  g.lineWidth = lw; g.strokeStyle = col; g.strokeRect(x + 1, y + 1, w - 1, h - 1);
  g.fillStyle = col; for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) g.fillRect(a - 3.5, b - 3.5, 7, 7);
}

/** A cell comment hanging off cell (c, r): pale yellow, ink border, red corner. draw(g, x, y) fills it. k = 0..1 alpha. */
export function comment(g, V, c, r, bw, bh, k, draw) {
  const ax = V.XC(c + 1), ay = V.YR(r), bx = ax + 40, by = ay - bh - 16;
  g.globalAlpha = k;
  line(g, ax, ay + 2, bx, by + bh - 10, C.ink, 1.5);
  rect(g, bx, by, bw, bh, C.note); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.strokeRect(bx + 0.75, by + 0.75, bw - 1.5, bh - 1.5);
  g.fillStyle = C.no; g.beginPath(); g.moveTo(ax - 9, ay); g.lineTo(ax, ay); g.lineTo(ax, ay + 9); g.fill();
  draw(g, bx, by);
  g.globalAlpha = 1;
  return [bx, by, bw, bh];
}

/** Column letters and row numbers. o.sel = [c0, c1, r0, r1] highlights its headers; o.all selects everything; o.clue 0..1 reddens folded columns. */
export function headers(g, V, o = {}) {
  const z = V.z, HDR = V.HDR, top = V.SHEET_Y - HDR, S = o.sel, all = !!o.all, clue = o.clue ?? 0;
  rect(g, 0, top, W, HDR, '#ecebe6');
  g.save(); g.beginPath(); g.rect(ROWH_W, top, V.VW, HDR); g.clip();
  const fsz = Math.min(18, 12 * Math.sqrt(Math.max(1, z)));
  for (let i = V.i0; i <= V.i1; i++) {
    const x = V.XC(i), w = V.XC(i + 1) - x, on = all || (S && i >= S[0] && i <= S[1]);
    if (w >= 1) {
      if (on) rect(g, x, top, w, HDR, all ? '#c9d9f5' : '#ffd98a');
      if (w > 16) text(g, colName(i), x + w / 2, top + HDR / 2 + 1, `${on ? 700 : 500} ${fsz}px ${UI}`, on ? C.ink : '#55554f', 'center');
      line(g, x + 0.5, top + 4, x + 0.5, V.SHEET_Y, '#c4c3bc');
    }
    if (V.hidden(i)) {    // a folded column: the double line is the clue
      const col = clue > 0 ? mix('#5b5b55', C.no, clue) : '#5b5b55', lw = 1.2 + clue * 1.3;
      line(g, x - 1.5, top + 3, x - 1.5, V.SHEET_Y - 1, col, lw); line(g, x + 2.5, top + 3, x + 2.5, V.SHEET_Y - 1, col, lw);
    }
  }
  g.restore();
  line(g, 0, V.SHEET_Y - 0.5, W, V.SHEET_Y - 0.5, '#9a9a94');
  rect(g, 0, V.SHEET_Y, ROWH_W, V.VH, '#ecebe6');
  g.save(); g.beginPath(); g.rect(0, V.SHEET_Y, ROWH_W, V.VH); g.clip();
  for (let j = V.j0; j <= V.j1; j++) {
    const y = V.YR(j), h = V.YR(j + 1) - y, on = all || (S && j >= S[2] && j <= S[3]);
    if (on) rect(g, 0, y, ROWH_W, h, all ? '#c9d9f5' : '#ffd98a');
    if (h > 9) text(g, String(j + 1), ROWH_W - 8, y + h / 2 + 1, `${on ? 700 : 500} ${Math.min(fsz, h - 1)}px ${UI}`, on ? C.ink : '#5a5a54', 'right');
    line(g, 6, y + 0.5, ROWH_W, y + 0.5, '#cfcec8');
  }
  g.restore();
  line(g, ROWH_W - 0.5, top, ROWH_W - 0.5, SHEET_B, '#9a9a94');
  rect(g, 0, top, ROWH_W, HDR, all ? '#c9d9f5' : '#e0dfd9');
  g.fillStyle = all ? C.refA : '#a8a8a2'; g.beginPath(); g.moveTo(ROWH_W - 6, V.SHEET_Y - 6); g.lineTo(ROWH_W - 6, V.SHEET_Y - HDR + 8); g.lineTo(ROWH_W - HDR + 8, V.SHEET_Y - 6); g.fill();
}

function arrowU(g, x, y, flip, col) { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.arc(1, 2, 6, Math.PI * 1.05, Math.PI * 1.95, false); g.stroke(); tri(g, -5.5, 1, 3.5, col, 'down'); g.restore(); }
function appIcon(g, x, y, s) { rect(g, x, y, s, s, C.ink); const q = s / 3, cols = [C.ok, C.no, C.big, C.amber, C.ok, C.no, C.small, C.ok, C.big]; for (let n = 0; n < 9; n++) rect(g, x + (n % 3) * q + 1, y + Math.floor(n / 3) * q + 1, q - 2, q - 2, cols[n]); }

/**
 * The shell, in screen space, drawn last. It never moves; only its state changes.
 * o: file, about (title bar), saved (bool), name (name box), formula ([[char, colour]...] from typedParts), caret (bool),
 *    after (grey text after the formula), rule (toolbar text), pressed ({ cf, pivot, sum, pct, bold }),
 *    tabs (['name', ...], the first is active), mode ('Ready' | 'Edit' | 'Recalc' | 'Select'), msg (status bar).
 */
export function chrome(g, V, t, o = {}) {
  const P = o.pressed ?? {};
  rect(g, 0, 0, W, TITLE_H, '#dcdbd5');
  for (let n = 0; n < 3; n++) { g.fillStyle = '#c6c5bf'; g.beginPath(); g.arc(20 + n * 20, TITLE_H / 2, 6, 0, 7); g.fill(); }
  appIcon(g, 84, 8, 14); text(g, o.file ?? 'book.sheet', 106, TITLE_H / 2 + 1, `500 13px ${UI}`, '#333');
  if (o.about) text(g, o.about, W / 2, TITLE_H / 2 + 1, `500 12px ${UI}`, '#77766f', 'center');
  text(g, o.saved ? 'Saved' : 'Saving…', W - 16, TITLE_H / 2 + 1, `12px ${UI}`, '#7a7a74', 'right');
  line(g, 0, TITLE_H - 0.5, W, TITLE_H - 0.5, '#b5b4ae');
  const ty = TITLE_H; rect(g, 0, ty, W, TOOL_H, '#f1f0eb');
  let x = 14; const m = ty + TOOL_H / 2;
  const btn = (w, draw, pressed) => { if (pressed) { rect(g, x, ty + 6, w, TOOL_H - 12, '#ffe2a3'); g.strokeStyle = '#c9a24f'; g.lineWidth = 1; g.strokeRect(x + 0.5, ty + 6.5, w - 1, TOOL_H - 13); } draw(x); x += w + 4; };
  const sep = () => { line(g, x + 2.5, ty + 9, x + 2.5, ty + TOOL_H - 9, '#c8c7c1'); x += 10; };
  btn(26, (a) => arrowU(g, a + 13, m, false, '#444')); btn(26, (a) => arrowU(g, a + 13, m, true, '#444')); sep();
  btn(116, (a) => { rect(g, a, m - 12, 116, 24, '#fff'); g.strokeStyle = '#bbbab4'; g.lineWidth = 1; g.strokeRect(a + 0.5, m - 11.5, 115, 23); text(g, 'Sans', a + 8, m + 1, `13px ${UI}`, '#222'); tri(g, a + 104, m, 4, '#666'); });
  btn(46, (a) => { rect(g, a, m - 12, 46, 24, '#fff'); g.strokeStyle = '#bbbab4'; g.strokeRect(a + 0.5, m - 11.5, 45, 23); text(g, '11', a + 8, m + 1, `13px ${UI}`, '#222'); tri(g, a + 36, m, 4, '#666'); }); sep();
  btn(26, (a) => text(g, 'B', a + 13, m + 1, `800 15px ${UI}`, '#222', 'center'), P.bold);
  btn(26, (a) => text(g, 'I', a + 13, m + 1, `italic 500 15px ${UI}`, '#222', 'center'));
  btn(26, (a) => { text(g, 'U', a + 13, m, `500 15px ${UI}`, '#222', 'center'); line(g, a + 8, m + 9, a + 18, m + 9, '#222'); }); sep();
  btn(30, (a) => { g.strokeStyle = '#333'; g.lineWidth = 1.2; g.strokeRect(a + 8.5, m - 8.5, 13, 11); line(g, a + 6, m + 7, a + 24, m + 7, C.amber, 4); });
  btn(30, (a) => { text(g, 'A', a + 15, m - 2, `800 15px ${UI}`, '#222', 'center'); line(g, a + 6, m + 8, a + 24, m + 8, C.refA, 4); }); sep();
  btn(26, (a) => text(g, '%', a + 13, m + 1, `500 15px ${UI}`, '#222', 'center'), P.pct);
  btn(36, (a) => text(g, '.00', a + 18, m + 1, `500 14px ${UI}`, '#222', 'center'));
  btn(26, (a) => text(g, 'Σ', a + 13, m + 1, `500 16px ${UI}`, '#222', 'center'), P.sum); sep();
  btn(170, (a) => { [C.ink, C.ok, C.no, C.big, C.amber].forEach((c, n) => rect(g, a + 8 + n * 5, m - 7, 5, 14, c)); text(g, 'Conditional format', a + 40, m + 1, `500 13px ${UI}`, '#222'); tri(g, a + 158, m, 4, '#666'); }, P.cf);
  btn(84, (a) => { g.strokeStyle = '#333'; g.lineWidth = 1.2; g.strokeRect(a + 8.5, m - 7.5, 15, 15); line(g, a + 8, m - 2, a + 24, m - 2, '#333', 1.2); line(g, a + 13, m - 8, a + 13, m + 8, '#333', 1.2); text(g, 'Pivot', a + 32, m + 1, `500 13px ${UI}`, '#222'); }, P.pivot);
  if (o.rule) btn(300, (a) => text(g, o.rule, a + 10, m + 1, `500 13px ${UI}`, '#444'));
  line(g, 0, ty + TOOL_H - 0.5, W, ty + TOOL_H - 0.5, '#c8c7c1');

  // formula bar: the line of the scene
  const fy = TITLE_H + TOOL_H, fm = fy + FBAR_H / 2 + 1; rect(g, 0, fy, W, FBAR_H, '#f8f7f3');
  rect(g, 10, fy + 9, 150, FBAR_H - 18, '#fff'); g.strokeStyle = '#b3b2ac'; g.lineWidth = 1; g.strokeRect(10.5, fy + 9.5, 149, FBAR_H - 19);
  text(g, o.name || '', 22, fm, `700 16px ${UI}`, C.ink); tri(g, 148, fm, 4, '#777');
  g.strokeStyle = '#b03030'; g.lineWidth = 2; g.beginPath(); g.moveTo(176, fm - 6); g.lineTo(188, fm + 6); g.moveTo(188, fm - 6); g.lineTo(176, fm + 6); g.stroke();
  g.strokeStyle = '#2a7a3a'; g.beginPath(); g.moveTo(203, fm); g.lineTo(208, fm + 5); g.lineTo(218, fm - 6); g.stroke();
  text(g, 'fx', 240, fm, `italic 700 17px ${UI}`, '#333', 'center');
  rect(g, 262, fy + 6, W - 272, FBAR_H - 12, '#fff'); g.strokeStyle = '#b3b2ac'; g.strokeRect(262.5, fy + 6.5, W - 273, FBAR_H - 13);
  let fx = 278; const ff = `700 26px ${UI}`;
  for (const [s, col] of o.formula ?? []) { text(g, s, fx, fm, ff, col); fx += tw(g, s, ff); }
  if (o.caret && Math.floor(t * 8) % 2 === 0) rect(g, fx + 3, fy + 13, 2.5, FBAR_H - 26, C.ink);   // 4 Hz
  if (o.after) text(g, o.after, fx + 22, fm, `600 22px ${UI}`, '#7a7a74');
  line(g, 0, fy + FBAR_H - 0.5, W, fy + FBAR_H - 0.5, '#b5b4ae');

  // sheet tabs + status bar
  const by = SHEET_B; rect(g, 0, by, W, TABS_H, '#e5e4de'); line(g, 0, by + 0.5, W, by + 0.5, '#9a9a94');
  tri(g, 18, by + TABS_H / 2, 5, '#888', 'left'); tri(g, 36, by + TABS_H / 2, 5, '#888', 'right');
  let tx = 56;
  [...(o.tabs ?? ['sheet 1']), '+'].forEach((name, n) => {
    const on = n === 0; g.font = `${on ? 700 : 500} 13px ${UI}`; const w = g.measureText(name).width + 28;
    if (on) { rect(g, tx, by, w, TABS_H - 3, '#fff'); line(g, tx, by + TABS_H - 3, tx + w, by + TABS_H - 3, C.amber, 3); }
    text(g, name, tx + w / 2, by + TABS_H / 2, `${on ? 700 : 500} 13px ${UI}`, on ? C.ink : '#555', 'center');
    line(g, tx + w + 0.5, by + 5, tx + w + 0.5, by + TABS_H - 5, '#b5b4ae'); tx += w;
  });
  const sy = by + TABS_H, sm = sy + STAT_H / 2 + 1, mode = o.mode ?? 'Ready'; rect(g, 0, sy, W, STAT_H, C.ink);
  rect(g, 0, sy, 74, STAT_H, mode === 'Recalc' ? C.amber : mode === 'Ready' ? C.ink : '#3a3326');
  text(g, mode, 37, sm, `700 12px ${UI}`, mode === 'Recalc' ? C.ink : '#fff', 'center');
  text(g, o.msg ?? '', 88, sm, `500 12px ${UI}`, 'rgba(255,255,255,0.82)');
  const zx = W - 270, zk = clamp((Math.log(V.z) - Math.log(0.3)) / (Math.log(3.2) - Math.log(0.3)));
  rect(g, zx, sm - 1, 9, 2, '#fff'); line(g, zx + 18, sm, zx + 178, sm, 'rgba(255,255,255,0.4)', 2);
  rect(g, zx + 18 + 160 * zk - 4, sy + 6, 8, STAT_H - 12, C.amber);
  rect(g, zx + 186, sm - 1, 10, 2, '#fff'); rect(g, zx + 190, sm - 5, 2, 10, '#fff');
  text(g, Math.round(V.z * 100) + '%', W - 16, sm, `700 12px ${UI}`, '#fff', 'right');
}

/** The mouse, in screen space: kind 'cross' over cells, 'arrow' over the shell; down shrinks it for a click. */
export function cursor(g, x, y, kind = 'cross', down = false) {
  const s = down ? 0.86 : 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'cross') {
    g.fillStyle = C.ink; g.fillRect(-15, -5.5, 30, 11); g.fillRect(-5.5, -15, 11, 30);
    g.fillStyle = '#ffffff'; g.fillRect(-13, -3.5, 26, 7); g.fillRect(-3.5, -13, 7, 26);
  } else {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.lineTo(7, 20); g.lineTo(12, 31); g.lineTo(17, 29); g.lineTo(12, 18); g.lineTo(21, 18); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
  }
  g.restore();
}
