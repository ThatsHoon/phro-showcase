// Adapted from Lemo-Opuscar styles/ascii-crt/demo (MIT): term.js, plus the `Art` class from art.js.
// Changed for this port: the demo's VT323 file is not here, so the atlas is built from an installed monospace
// font with a 1:2 cell (Ubuntu Mono 700, advance 0.5 em); `text` also stamps full-width characters (Hangul,
// two cells each, drawn with a canvas font) so Korean sits on the grid like on a real Hangul terminal;
// `width`, `onGlass` and `Art` were added. The film's scenes (earth, lunar ground, room) are not here.
// Convention: the scene canvas is opaque black and drawn with 'lighter' (additive); R = amber phosphor
// intensity, G = second-colour intensity (crt.js does the colouring).
// Cell: width cw, height 2cw.
export const FONT = '"Ubuntu Mono", "DejaVu Sans Mono", monospace';
export const KFONT = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
const GS = 128;                 // atlas font size
const GW = GS * .5, GH = GS, BASE = GS * .79;   // atlas cell 64×128
const PAD = 4;                  // padding between atlas cells so scaled sampling doesn't bleed between glyphs
const CHARS = [];
for (let c = 32; c < 127; c++) CHARS.push(String.fromCharCode(c));
CHARS.push('×');
const COLS_ATLAS = 16;
const FACE = `700 ${GS}px ${FONT}`;

export let ATLAS = null;        // { red, green, black, pos, cov, bits, thin }

export async function initTerm() {
  await Promise.all([document.fonts.load(FACE), document.fonts.load(`700 64px ${KFONT}`, '가')]);
  const rows = Math.ceil(CHARS.length / COLS_ATLAS);
  const aw = COLS_ATLAS * (GW + PAD * 2), ah = rows * (GH + PAD * 2);
  const white = document.createElement('canvas'); white.width = aw; white.height = ah;
  const g = white.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.font = FACE; g.textBaseline = 'alphabetic';
  g.lineJoin = 'round'; g.lineWidth = 1.2;      // a little electron-beam spread
  const pos = {};
  CHARS.forEach((ch, i) => {
    const x = (i % COLS_ATLAS) * (GW + PAD * 2) + PAD, y = Math.floor(i / COLS_ATLAS) * (GH + PAD * 2) + PAD;
    pos[ch] = [x, y];
    g.save(); g.beginPath(); g.rect(x, y, GW, GH); g.clip();
    g.fillText(ch, x, y + BASE); g.strokeText(ch, x, y + BASE);
    g.restore();
  });
  // coverage + an alpha bitmap per glyph (sample it to build a big glyph out of small ones)
  const cov = {}, bits = {};
  const d = g.getImageData(0, 0, aw, ah).data;
  for (const ch of CHARS) {
    const [x, y] = pos[ch]; let s = 0; const b = new Uint8Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const a = d[((y + j) * aw + x + i) * 4 + 3]; b[j * GW + i] = a; s += a; }
    cov[ch] = s / 255 / (GW * GH); bits[ch] = b;
  }
  // thin unstroked glyph bitmap: the gaps between strokes stay clearer when a glyph is used as a mask
  const thin = {};
  { const c2 = document.createElement('canvas'); c2.width = GW; c2.height = GH; const x2 = c2.getContext('2d', { willReadFrequently: true });
    x2.font = `400 ${GS}px ${FONT}`; x2.fillStyle = '#fff';
    for (const ch of CHARS) { x2.clearRect(0, 0, GW, GH); x2.fillText(ch, 0, BASE); const dd = x2.getImageData(0, 0, GW, GH).data; const b = new Uint8Array(GW * GH); for (let k = 0; k < GW * GH; k++) b[k] = dd[k * 4 + 3]; thin[ch] = b; } }
  const tint = col => { const c = document.createElement('canvas'); c.width = aw; c.height = ah; const x = c.getContext('2d');
    x.drawImage(white, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, aw, ah); return c; };
  ATLAS = { red: tint('#ff0000'), green: tint('#00ff00'), black: tint('#000000'), white, pos, cov, bits, thin, GW, GH };
  return ATLAS;
}

/** Start a frame on the scene canvas: opaque black, additive drawing. */
export function begin(g) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'lighter';
}

const isWide = ch => ch.codePointAt(0) >= 0x1100;
/** Width of a string in cells: full-width characters take two. */
export const width = str => [...str].reduce((n, ch) => n + (isWide(ch) ? 2 : 1), 0);

// Stamp one glyph: top-left corner (x,y), cell width cw; a = brightness 0..1+; chan 0 = amber, 1 = second colour
export function glyph(g, ch, x, y, cw, a = 1, chan = 0) {
  if (ch === ' ' || a <= 0.004) return;
  if (isWide(ch)) {               // a full-width character over two cells, from a canvas font
    g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = chan ? '#00ff00' : '#ff0000';
    g.font = `700 ${cw * 1.82}px ${KFONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(ch, x + cw, y + cw * 1.6); g.restore();
    return;
  }
  const p = ATLAS.pos[ch]; if (!p) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(chan ? ATLAS.green : ATLAS.red, p[0], p[1], GW, GH, x, y, cw, cw * 2);
  if (a > 1) { g.globalAlpha = Math.min(1, a - 1); g.drawImage(chan ? ATLAS.green : ATLAS.red, p[0], p[1], GW, GH, x, y, cw, cw * 2); }
}
// One line of text (starting at column col, row row), view = {ox, oy, cw}. Returns its box on the scene canvas.
export function text(g, str, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view;
  let c = col;
  for (const ch of str) { glyph(g, ch, ox + c * cw, oy + row * cw * 2, cw, a, chan); c += isWide(ch) ? 2 : 1; }
  return { x: ox + col * cw, y: oy + row * cw * 2, w: (c - col) * cw, h: cw * 2 };
}
// Inverse video: solid block + glyph knocked out (ASCII only)
export function inverse(g, str, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view;
  const x = ox + col * cw, y = oy + row * cw * 2;
  g.globalAlpha = Math.min(1, a); g.fillStyle = chan ? '#00ff00' : '#ff0000';
  g.fillRect(x, y + cw * .1, str.length * cw, cw * 1.8);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;   // the scene canvas is opaque black, so knocking out = drawing the glyph in black
  for (let i = 0; i < str.length; i++) { const p = ATLAS.pos[str[i]]; if (p && str[i] !== ' ') g.drawImage(ATLAS.black, p[0], p[1], GW, GH, x + i * cw, y, cw, cw * 2); }
  g.globalCompositeOperation = 'lighter';
}
// Block cursor
export function cursor(g, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view;
  g.globalAlpha = Math.min(1, a); g.fillStyle = chan ? '#00ff00' : '#ff0000';
  g.fillRect(ox + col * cw + cw * .06, oy + row * cw * 2 + cw * .22, cw * .88, cw * 1.56);
}

// Density table: sort a set of characters by measured ink coverage, multiply by the brightness attribute (dim/normal/bold) → table of levels
export function makeRamp(chars, attrs = [.42, .7, 1]) {
  const set = [...new Set(chars.split(''))].filter(c => c !== ' ' && ATLAS.pos[c]);
  const mx = Math.max(...set.map(c => ATLAS.cov[c]));
  const lv = [{ ch: ' ', a: 0, v: 0 }];
  for (const c of set) for (const a of attrs) lv.push({ ch: c, a, v: ATLAS.cov[c] / mx * a });
  lv.sort((p, q) => p.v - q.v);
  // drop levels with near-duplicate brightness (keep the "bolder" character)
  const out = [lv[0]];
  for (const l of lv.slice(1)) { if (l.v - out[out.length - 1].v > .018) out.push(l); else if (l.a > out[out.length - 1].a) out[out.length - 1] = l; }
  return out;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
// Brightness L (0..1) → level (with 4×4 ordered dithering)
export function pick(ramp, L, i, j, dither = .6) {
  const n = ramp.length - 1;
  let hsh = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; hsh -= Math.floor(hsh);
  const x = L * n + (BAYER[(j & 3) * 4 + (i & 3)] * .5 + (hsh - .5) * .5) * dither * 1.6;
  const k = Math.max(0, Math.min(n, Math.round(x)));
  return ramp[k];
}

// Image → cells: art is a cols*sx × rows*sy canvas (R = amber brightness, G = second colour, B = a flag), averaged per cell
export function cellsFromImage(data, aw, cols, rows, sx, sy) {
  const A = new Float32Array(cols * rows), E = new Float32Array(cols * rows), N = new Float32Array(cols * rows);
  const n = sx * sy * 255;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let r = 0, gg = 0, bb = 0;
    for (let v = 0; v < sy; v++) { let o = ((j * sy + v) * aw + i * sx) * 4; for (let u = 0; u < sx; u++, o += 4) { r += data[o]; gg += data[o + 1]; bb += data[o + 2]; } }
    A[j * cols + i] = r / n; E[j * cols + i] = gg / n; N[j * cols + i] = bb / n;
  }
  return { A, E, N, cols, rows };
}

/** The "negative": an offscreen canvas aligned to a cols × rows grid, sx × sy samples per cell. Paint grayscale on `art.g`
 *  (scale the context by sx / cw to paint in scene pixels), then `art.cells()` gives per-cell brightness for `pick`. */
export class Art {
  constructor(cols, rows, sx = 2, sy = 4) {
    this.cols = cols; this.rows = rows; this.sx = sx; this.sy = sy;
    this.w = cols * sx; this.h = rows * sy;
    this.cv = document.createElement('canvas'); this.cv.width = this.w; this.cv.height = this.h;
    this.g = this.cv.getContext('2d', { willReadFrequently: true });
  }
  clear() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalCompositeOperation = 'source-over'; this.g.globalAlpha = 1; this.g.fillStyle = '#000'; this.g.fillRect(0, 0, this.w, this.h); }
  img() { return this.g.getImageData(0, 0, this.w, this.h); }
  cells() { return cellsFromImage(this.img().data, this.w, this.cols, this.rows, this.sx, this.sy); }
}

/** Where a box of the scene canvas lands on the curved glass (the inverse of the barrel in crt.js), as [x, y, w, h] for read(). */
export function onGlass(b, W, H, curv = .045) {
  const pt = (x, y) => {
    const dx = x / W * 2 - 1, dy = y / H * 2 - 1;
    const cy = dy / (1 + curv * 1.25 * dx * dx), cx = dx / (1 + curv * .9 * cy * cy);
    return [(cx + 1) / 2 * W, (cy + 1) / 2 * H];
  };
  const ps = [pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x, b.y + b.h), pt(b.x + b.w, b.y + b.h)];
  const x0 = Math.min(...ps.map(p => p[0])), y0 = Math.min(...ps.map(p => p[1]));
  return [x0, y0, Math.max(...ps.map(p => p[0])) - x0, Math.max(...ps.map(p => p[1])) - y0];
}

/** Afterglow of something switched off at tOff: 1 before, then an exponential decay (τ 0.12 s). */
export const decay = (t, tOff, tau = .12) => t < tOff ? 1 : Math.exp(-(t - tOff) / tau);
