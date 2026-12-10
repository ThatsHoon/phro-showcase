// Text Flash Cuts: full-frame heavy serif cards cut in for a few frames, symbolic architecture in flat polygons,
// red, black and paper white, lines held on a rail at the frame edge while the picture beside it keeps cutting.
// Adapted from Lemo-Opuscar styles/text-flash-cuts/demo (main.js; MIT). The demo keeps its helpers and its film in one
// file; the helpers were cut out into this one. Changed here: the film's shot list, sound events and every shot that
// needs its generated character art (silhouettes, the head tilt, close-ups, the face grid) are gone; the figures were
// taken out of the stairs, the tunnel and the window wall; the fonts are installed ones with Korean; text reports its
// box to the flow check through `read`; the red-black swap works on the flow's own canvas.
import { W, H } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo, ei, hash } from '/core/lib.js';

export const FPS = 30, BEAT = 12;                            // 150 BPM: 12 frames a beat, 6 an eighth, 3 a sixteenth
export const RED = '#d4162b', BLK = '#0a0a0c', WHT = '#f2efe8', INK = '#1b1b1f', GRY = '#8d8a84', PALE = '#d8d4cc', DK = '#26262a';
export const SERIF = '"Noto Serif KR", "Noto Serif CJK KR"';  // 900: cards, rails, titles
export const SANS = '"Noto Sans KR", "Noto Sans CJK KR"';     // 900: small tags and counters
export const ITALIC = '"P052", "C059", serif';               // the one Latin line, italic 600
export const FONTS = [`900 100px ${SERIF}`, `900 40px ${SANS}`, `italic 600 40px ${ITALIC}`];

/** frames → seconds */
export const fs = (f) => f / FPS;
/** frame index inside a shot that began lt seconds ago */
export const fl = (lt) => Math.floor(lt * FPS + 1e-6);

export const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
/** Whole-frame random offset, new on every frame, no blur. */
export function jitter(t, amp, seed = 1) { const f = Math.round(t * FPS); return [(hash(f * 7.1 + seed) - .5) * 2 * amp, (hash(f * 3.3 + seed * 5) - .5) * 2 * amp]; }
/** Card slam: scale on the first two frames of a shot, then 1. */
export const slam = (f, a = 1.08, b = 1.02) => (f === 0 ? a : f === 1 ? b : 1);
/** Camera: world point (cx, cy) lands on the centre of a view vw x vh whose left top is at (dx, dy). */
export function cam(g, z, cx, cy, { vw = W, vh = H, dx = 0, dy = 0 } = {}) { g.translate(dx + vw / 2, dy + vh / 2); g.scale(z, z); g.translate(-cx, -cy); }

function sbox(g, x0, y0, x1, y1) {
  const m = g.getTransform(), P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  return [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))];
}
const report = (g, read, id, s, x0, y0, x1, y1) => { if (!read || !id) return; const [a, b, c, d] = sbox(g, x0, y0, x1, y1); read(id, s, a, b, c - a, d - b); };

/** One line. With `read` and an `id` it is reported to the check (a held line); without, it is a flash or texture. */
export function text(g, read, id, s, x, y, font, col, align = 'left') {
  g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
  const m = g.measureText(s), x0 = align === 'left' ? x : align === 'right' ? x - m.width : x - m.width / 2;
  report(g, read, id, s, x0, y - m.actualBoundingBoxAscent, x0 + m.width, y + m.actualBoundingBoxDescent);
}
/** A vertical column, top at y. A full stop or comma moves to the top right of its cell; a space is half a cell. */
export function vtext(g, read, id, s, x, y, size, col, { font = SERIF, lead = 1 } = {}) {
  g.font = `900 ${size}px ${font}`; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let cy = y;
  for (const ch of s) {
    if (ch === ' ') { cy += size * lead * .5; continue; }
    const by = cy + size * .86;
    if ('。，、.,'.includes(ch)) g.fillText(ch, x + size * .55, by - size * .55); else g.fillText(ch, x, by);
    cy += size * lead;
  }
  report(g, read, id, s, x, y, x + size, cy);
  return cy - y;
}

/**
 * Cut table: rows of [f0, f1, draw(g, t, lt, o), o] in frames. Returns the row on screen at t. Editing is the animation:
 * shots of 2 to 9 frames for cards, 0.3 to 1.6 s for pictures, changed on a beat.
 */
export function shotAt(table, t) {
  const f = t * FPS;
  return table.find((s) => f >= s[0] - 1e-6 && f < s[1] - 1e-6) || table[table.length - 1];
}
export function playCuts(g, table, t) {
  const s = shotAt(table, t);
  g.save(); s[2](g, t, t - fs(s[0]), s[3] || {}); g.restore();
  return s;
}

/**
 * Flash card: a solid field and one giant glyph or word, slammed and jittered. o: txt, bg, fg, size, x, y (baseline left),
 * optional box [x, y, w, h] to fill only one side of a split frame, rule, inv. Not reported: a flash is below reading time.
 */
export function card(g, t, lt, o) {
  const f = fl(lt), [bx, by, bw, bh] = o.box || [0, 0, W, H];
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
  g.fillStyle = o.inv ? o.fg : o.bg; g.fillRect(bx, by, bw, bh);
  const [jx, jy] = jitter(t, f < 2 ? 14 : 3, o.size);
  g.save(); g.translate(bx + o.x + jx, by + o.y + jy); g.scale(slam(f), slam(f));
  text(g, null, null, o.txt, 0, 0, `900 ${o.size}px ${SERIF}`, o.inv ? o.bg : o.fg);
  g.restore();
  if (o.rule) { g.fillStyle = o.inv ? o.bg : o.fg; g.fillRect(bx, by + o.y + 70, bw * .78 * eo(seg(lt, 0, .1)), 14); }
  g.restore();
}

/** Chapter card: one enormous glyph, a vertical number, one Latin line, a colour bar cutting in. o: ch, num, en, bg, fg, acc, lay 0..3. */
export function chapter(g, t, lt, o, read = null, id = null) {
  const f = fl(lt);
  g.fillStyle = o.bg; g.fillRect(0, 0, W, H);
  const sc = f === 0 ? 1.1 : f === 1 ? 1.03 : 1 + lt * .04, [jx, jy] = jitter(t, f < 2 ? 12 : 1.5, 3);
  const [cx, cy, nx, ny, ex, ey] = [[260, 900, 1180, 160, 1270, 580], [1000, 930, 380, 150, 470, 560], [140, 900, 1100, 160, 1190, 580], [900, 900, 300, 150, 390, 560]][o.lay || 0];
  g.fillStyle = o.acc; const bw = W * eo(seg(lt, 0, fs(5)));
  if ((o.lay || 0) % 2 === 0) g.fillRect(0, 960, bw, 26); else g.fillRect(W - bw, 120, bw, 26);
  g.save(); g.translate(cx + jx, cy + jy); g.scale(sc, sc); text(g, null, null, o.ch, 0, 0, `900 820px ${SERIF}`, o.fg); g.restore();
  vtext(g, read, id, o.num, nx, ny, 64, o.acc, { font: SANS });
  if (o.en) text(g, null, null, o.en, ex, ey, `italic 600 40px ${ITALIC}`, o.bg === BLK || o.fg === RED ? GRY : o.fg);
}

/**
 * The field of a speaker rail: a full-height column slamming in from the frame edge in 3 frames. side -1 left (black,
 * white type), +1 right (red, black type). Returns { x0, w, k, bg, fg, on } where `on` is true once it is complete.
 */
export function railField(g, lt, side, w = 560) {
  const k = eo(seg(lt, 0, fs(3))), x0 = side < 0 ? -w * (1 - k) : W - w * k;
  const bg = side < 0 ? BLK : RED, fg = side < 0 ? WHT : BLK;
  g.fillStyle = bg; g.fillRect(x0, 0, w, H);
  g.fillStyle = side > 0 ? BLK : RED; g.fillRect(side > 0 ? x0 : x0 + w - 10, 0, 10, H);
  return { x0, w, k, bg, fg, on: k >= 1 };
}
/** A speaker rail with one vertical line, a one-glyph tag and one Latin line. The picture beside it keeps cutting. */
export function rail(g, read, id, lt, side, line, en, o = {}) {
  const r = railField(g, lt, side, o.w), n = [...line].length, size = o.size || (n > 5 ? 136 : 150), th = n * size;
  const tx = r.x0 + r.w / 2 - size / 2 + (side < 0 ? 30 : -30), ty = (H - th) / 2 - 50;
  const f = fl(lt), sc = f < 2 ? 1.05 : 1, [jx, jy] = jitter(lt + (side + 3) * 10, f < 3 ? 8 : 0, n);
  g.save(); g.translate(tx + size / 2 + jx, ty + th / 2 + jy); g.scale(sc, sc); g.translate(-tx - size / 2, -ty - th / 2);
  vtext(g, r.on ? read : null, id, line, tx, ty, size, r.fg);
  g.restore();
  if (o.tag) text(g, null, null, o.tag, side < 0 ? r.x0 + 36 : r.x0 + r.w - 76, 92, `900 40px ${SANS}`, side < 0 ? RED : WHT);
  if (en) text(g, null, null, en, r.x0 + r.w / 2, H - 64, `italic 600 40px ${ITALIC}`, side < 0 ? GRY : BLK, 'center');
  return r;
}

/** Window tunnel: nested frames in one-point perspective rushing forward. o: red | white field, sp speed, burst, cx. */
export function tunnel(g, t, lt, o = {}) {
  const red = o.red, white = o.white;
  g.fillStyle = red ? RED : white ? WHT : BLK; g.fillRect(0, 0, W, H);
  const sp = o.sp || (o.burst ? 30 : 4.2), N = 16, ph = (lt * sp) % 1;
  g.save(); g.translate(o.cx || W / 2, o.cy || H / 2);
  for (let i = N; i >= 0; i--) {
    const z = i + 1 - ph, k = 1 / (z * .32 + .08); if (z <= .05) continue;
    const k2 = 1 / ((z + 1) * .32 + .08), hw = 160 * k, hh = 90 * k, hw2 = 160 * k2, hh2 = 90 * k2, idx = N - i;
    for (const sgn of [-1, 1]) {
      const on = (idx + (sgn > 0 ? 1 : 0)) % 2 === 0;
      g.fillStyle = red ? (on ? BLK : WHT) : white ? (on ? BLK : PALE) : (on ? RED : WHT);
      const a = .18, b = .82, X = (u) => sgn * lerp(hw, hw2, u), Y = (u) => lerp(hh, hh2, u);
      poly(g, [[X(a), -Y(a) * .55], [X(b), -Y(b) * .55], [X(b), Y(b) * .7], [X(a), Y(a) * .7]]); g.fill();
    }
    g.strokeStyle = red || white ? BLK : RED; g.lineWidth = Math.max(1, 5 * k); g.strokeRect(-hw, -hh, hw * 2, hh * 2);
  }
  g.strokeStyle = red || white ? BLK : RED; g.lineWidth = 2;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(sx * 30, sy * 17); g.lineTo(sx * 2400, sy * 1350); g.stroke(); }
  g.restore();
  if (o.burst) { const f = fl(lt); g.fillStyle = WHT; g.fillRect(0, H / 2 - 2 - f * 60, W, 4 + f * 120); }
}

/**
 * The endless staircase, one-point and symmetric, a white doorway at the top, red light climbing the risers and the
 * side walls. World is 1920x1080 around x 960; z is the push (1 to about 2.6). o: dx, dy screen offset, vw, vh view.
 */
export function stairs(g, lt, z, o = {}) {
  g.fillStyle = WHT; g.fillRect(o.dx || 0, o.dy || 0, o.vw || W, o.vh || H);
  g.save(); cam(g, z, 960, lerp(520, 300, seg(z, 1, 2.6)), o);
  const VY = 330, K = 34, r = .87;
  g.fillStyle = BLK; g.fillRect(-1600, -1600, 1920 + 3200, 1080 + 3200);
  const wx = (p) => 1180 * p + 70, wt = (p) => VY - 640 * p - 40, wb = (p) => VY + 380 * p;
  for (let k = 0; k < K - 4; k++) {
    const pa = Math.pow(r, k), pb = Math.pow(r, k + .7);
    const wave = ((lt * 14 - k) % 18 + 18) % 18 < 1.5;
    g.fillStyle = wave ? RED : (k % 3) !== 1 ? WHT : DK;
    for (const s of [-1, 1]) { poly(g, [[960 + s * wx(pa), wt(pa)], [960 + s * wx(pb), wt(pb)], [960 + s * wx(pb), wb(pb)], [960 + s * wx(pa), wb(pa)]]); g.fill(); }
  }
  g.fillStyle = WHT; g.fillRect(960 - 90, VY - 260, 180, 300);
  for (let k = K; k >= 0; k--) {
    const p = Math.pow(r, k), p2 = Math.pow(r, k + 1);
    const y = VY + 760 * p, y2 = VY + 760 * p2, rh = (y - y2) * .42, hw = 1180 * p + 70, hw2 = 1180 * p2 + 70;
    const climb = ((lt * 22 - k) % 30 + 30) % 30 < 1.2;
    g.fillStyle = climb ? RED : BLK; poly(g, [[960 - hw, y], [960 + hw, y], [960 + hw, y - rh], [960 - hw, y - rh]]); g.fill();
    g.fillStyle = WHT; poly(g, [[960 - hw, y - rh], [960 + hw, y - rh], [960 + hw2, y2], [960 - hw2, y2]]); g.fill();
  }
  g.strokeStyle = RED; g.lineWidth = 10;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(960 + s * 1300, 1180); g.lineTo(960 + s * 80, VY - 40); g.stroke(); }
  g.restore();
}

/** The transition that replaces a black frame: a red slit opening on black, then a short vertical stroke. */
export function slit(g, t, lt, o = {}) {
  g.fillStyle = BLK; g.fillRect(0, 0, W, H);
  const k = eo(lt / (o.long ? .4 : .3));
  g.fillStyle = RED; g.fillRect(W / 2 - W / 2 * k, H / 2 - 3, W * k, 6);
  if (!o.long && fl(lt) >= 6) g.fillRect(W / 2 - 3, H / 2 - 200 * k, 6, 400 * k);
}

/**
 * A wall of locker doors and a hard push into one of them, whose red door springs open on a white letter with a red dot.
 * o: cols, rows, target [col, row], open (seconds at which the door opens), push (zoom gained), dx, dy, vw, vh view.
 */
export function lockers(g, t, lt, o = {}) {
  const vw = o.vw || W, vh = o.vh || H, C = o.cols || 11, R = o.rows || 4, dw = 172, dh = 240, gap = 14, X0 = (1920 - C * (dw + gap)) / 2, Y0 = 40;
  const [tc, tr] = o.target || [7, 1], tx = X0 + tc * (dw + gap) + dw / 2, ty = Y0 + tr * (dh + gap) + dh / 2;
  g.fillStyle = WHT; g.fillRect(o.dx || 0, o.dy || 0, vw, vh);
  const dur = o.dur || 1.3, z = (o.z || 1) * (1 + eio(seg(lt, 0, dur)) * (o.push ?? .85)), u = eio(seg(lt, 0, dur * .92));
  g.save(); cam(g, z, lerp(960, tx, u), lerp(540, ty, u), o);
  g.fillStyle = BLK; g.fillRect(X0 - 30, Y0 - 30, C * (dw + gap) + 46, R * (dh + gap) + 46);
  const at = o.open ?? .75, open = seg(lt, at, at + fs(4)), s = lt - at - fs(4);
  const ang = open >= 1 ? 1.25 + Math.sin(s * 30) * .06 * Math.exp(-s * 8) : ei(open) * 1.25;
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
    const x = X0 + i * (dw + gap), y = Y0 + j * (dh + gap);
    if (i === tc && j === tr) {
      g.fillStyle = BLK; g.fillRect(x, y, dw, dh);
      g.save(); g.translate(x + dw / 2, y + dh * .62); g.rotate(-.08); g.fillStyle = WHT; g.fillRect(-60, -40, 120, 80); g.fillStyle = RED; g.fillRect(-10, -8, 20, 16); g.restore();
      const cw = dw * Math.cos(ang), bulge = 24 * Math.sin(ang);
      g.fillStyle = RED; poly(g, [[x, y], [x + cw, y - bulge], [x + cw, y + dh + bulge], [x, y + dh]]); g.fill();
      g.fillStyle = BLK; for (let v = 0; v < 3; v++) { poly(g, [[x + cw * .2, y + 26 + v * 16], [x + cw * .8, y + 26 + v * 16 - bulge * .6], [x + cw * .8, y + 32 + v * 16 - bulge * .6], [x + cw * .2, y + 32 + v * 16]]); g.fill(); }
    } else {
      const lit = hash(i * 13.1 + j * 7.7) < .08 && Math.floor(lt * 10) % 3 === (i + j) % 3;
      g.fillStyle = lit ? DK : PALE; g.fillRect(x, y, dw, dh);
      g.fillStyle = BLK; for (let v = 0; v < 3; v++) g.fillRect(x + dw * .2, y + 26 + v * 16, dw * .6, 6);
      g.fillRect(x + dw - 30, y + dh / 2 - 20, 8, 40);
      text(g, null, null, String(i + j * C + 1).padStart(2, '0'), x + 14, y + dh - 16, `900 22px ${SANS}`, GRY);
    }
  }
  g.restore();
}

/** A wall of windows tracked sideways while panes go dark one by one; one pane (o.mark [col, row]) stays red. */
export function windowWall(g, t, lt, o = {}) {
  g.fillStyle = WHT; g.fillRect(0, 0, W, H);
  const dx = -lt * (o.speed ?? 260), C = 14, R = 3, cw = 230, ch = 270, X0 = 60 + dx, Y0 = 70, n = lt * 16, [mi, mj] = o.mark || [6, 1];
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
    const x = X0 + i * cw, y = Y0 + j * ch, off = hash((i * R + j) * 5.1) * 42 < n, mark = i === mi && j === mj;
    g.fillStyle = BLK; g.fillRect(x + 8, y + 8, cw - 16, ch - 16);
    g.fillStyle = mark ? RED : off ? INK : PALE; g.fillRect(x + 22, y + 22, cw - 44, ch - 44);
    g.fillStyle = BLK; g.fillRect(x + cw / 2 - 5, y + 22, 10, ch - 44); g.fillRect(x + 22, y + ch / 2 - 5, cw - 44, 10);
  }
  g.fillStyle = RED; g.fillRect(0, Y0 + R * ch + 24, W, 12);
}

/** One-point night street: black, lamps in two rows scaled by depth, red and grey reflections on the road. */
export function street(g, lt, o = {}) {
  const HY = 470, cx = o.cx || 960;
  g.fillStyle = BLK; g.fillRect(-400, -400, W + 800, H + 800);
  g.fillStyle = INK; poly(g, [[cx - 40, HY], [cx + 40, HY], [cx + 2400, H + 400], [cx - 2400, H + 400]]); g.fill();
  for (let i = -6; i <= 6; i++) {
    g.fillStyle = i % 3 === 0 ? RED : DK; g.globalAlpha = .7;
    g.fillRect(cx + i * 18 + Math.sin(lt * 9 + i) * 3 + i * 40, HY + 40, 6 + Math.abs(i) * 1.5, H);
  }
  g.globalAlpha = 1;
  for (let k = 10; k >= 0; k--) {
    const p = Math.pow(.72, k), x = 820 * p + 30, top = HY - 560 * p, base = HY + 420 * p, flick = k === 3 && Math.floor(lt * 7.5) % 4 === 1;
    for (const s of [-1, 1]) {
      g.fillStyle = PALE; g.fillRect(cx + s * x - 4 * p, top, 9 * p + 1, base - top);
      g.fillStyle = flick ? DK : WHT; g.fillRect(cx + s * x - (s > 0 ? 70 : 0) * p - 10 * p, top - 14 * p, 90 * p, 18 * p);
    }
  }
  g.fillStyle = RED; g.fillRect(cx - 1, HY - 2, 2, 4);
}
/** Hard slanted rain lines, new on every frame. */
export function rain(g, t, n, col, a = .55, len = 90) {
  const f = Math.round(t * FPS);
  g.save(); g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = 2.5; g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = hash(i * 1.37 + f * .71) * (W + 400) - 200, y = hash(i * 2.11 + f * 1.13) * (H + 200) - 100, l = len * (.5 + hash(i * 3.3));
    g.moveTo(x, y); g.lineTo(x - l * .28, y + l);
  }
  g.stroke(); g.restore();
}

/**
 * Red-black swap of everything drawn so far (never an RGB inversion, which turns red cyan): white becomes black, black
 * becomes red. An accent of 1 to 6 frames on an impact. Call after the frame is drawn.
 */
let tmp = null;
export function flip(g) {
  if (!tmp) { tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; }
  const gt = tmp.getContext('2d');
  gt.globalCompositeOperation = 'source-over';
  gt.filter = 'grayscale(1) contrast(5) invert(1)'; gt.drawImage(g.canvas, 0, 0); gt.filter = 'none';
  gt.globalCompositeOperation = 'multiply'; gt.fillStyle = RED; gt.fillRect(0, 0, W, H);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tmp, 0, 0); g.restore();
}
/** True while frame t*FPS is inside one of the [f0, f1] spans. */
export const inFrames = (t, spans) => spans.some(([a, b]) => t * FPS >= a - 1e-6 && t * FPS < b - 1e-6);
export { clamp, lerp, seg, eo, ei, eio, hash };
