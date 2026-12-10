// Adapted from Lemo-Opuscar styles/blueprint/demo (MIT). Cut out of the film's sheet.js: the border, the title block,
// the table (the film's parts list), the hand shadow and the stamp, with the film's words turned into parameters.
// Left out: the film's header, notes column, revision cloud, rain and imprint. `textBox` was added for read().
import { g, f, S, line, rect, text, textW, LW, FONT, cam, camMatrix } from './draw.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const SW = 3200, SH = 2200;       // the sheet, in sheet units; pass [SW, SH] to the compositor
const stag = (P, i, n, span = .4) => clamp((P - (i / Math.max(1, n)) * (1 - span)) / span);

/** The drawing border with its zone marks. u = draw-on progress. */
export function border(u = 1) {
  line(rect(46, 46, SW - 46, SH - 46), { w: LW.hair, closed: true, u: stag(u, 0, 3) });
  line(rect(80, 80, SW - 80, SH - 80), { w: LW.out * 1.3, closed: true, u: stag(u, 1, 3) });
  const uz = stag(u, 2, 3);
  for (let i = 1; i < 8; i++) { const x = 80 + (SW - 160) * i / 8; line([[x, 46], [x, 80]], { w: LW.hair, u: uz, nib: false }); line([[x, SH - 80], [x, SH - 46]], { w: LW.hair, u: uz, nib: false }); }
  for (let i = 1; i < 5; i++) { const y = 80 + (SH - 160) * i / 5; line([[46, y], [80, y]], { w: LW.hair, u: uz, nib: false }); line([[SW - 80, y], [SW - 46, y]], { w: LW.hair, u: uz, nib: false }); }
  if (uz > .5) {
    for (let i = 0; i < 8; i++) { const x = 80 + (SW - 160) * (i + .5) / 8; text(String(8 - i), x, 73, { size: 22, align: 'center', font: FONT.tech, v: .8 }); text(String(8 - i), x, SH - 55, { size: 22, align: 'center', font: FONT.tech, v: .8 }); }
    for (let i = 0; i < 5; i++) { const y = 80 + (SH - 160) * (i + .5) / 5 + 8; text('EDCBA'[i], 63, y, { size: 22, align: 'center', font: FONT.tech, v: .8 }); text('EDCBA'[i], SW - 63, y, { size: 22, align: 'center', font: FONT.tech, v: .8 }); }
  }
}

/** The title block, bottom right. o = { u, title, by, date, no, scale, sheet, status }. Returns its rows; the STATUS
 *  field (rows[3]..rows[4]) is where a verdict is lettered or stamped. */
export const TB = { x0: 2280, y0: SH - 420, x1: SW - 80, y1: SH - 80 };
export function titleBlock(o = {}) {
  const { x0, y0, x1, y1 } = TB, u = o.u ?? 1;
  const rows = [y0, y0 + 96, y0 + 176, y0 + 236, y1];
  line(rect(x0, y0, x1, y1), { w: LW.out * 1.2, closed: true, u: stag(u, 0, 4) });
  for (let i = 1; i < rows.length - 1; i++) line([[x0, rows[i]], [x1, rows[i]]], { w: LW.det, u: stag(u, i, 6) });
  const cm = x0 + 470, c3a = x0 + 290, c3b = x0 + 560;
  line([[cm, rows[1]], [cm, rows[2]]], { w: LW.det, u: stag(u, 2, 6) });
  line([[c3a, rows[2]], [c3a, rows[3]]], { w: LW.det, u: stag(u, 3, 6) }); line([[c3b, rows[2]], [c3b, rows[3]]], { w: LW.det, u: stag(u, 3, 6) });
  const lab = (s, x, y) => text(s, x + 10, y + 20, { size: 14, font: FONT.tech, v: .75, u: clamp(u * 3 - 1.2), ls: 1.5 });
  lab('TITLE', x0, rows[0]); lab('DRAWN BY', x0, rows[1]); lab('DATE', cm, rows[1]); lab('DWG. NO.', x0, rows[2]); lab('SCALE', c3a, rows[2]); lab('SHEET', c3b, rows[2]); lab('STATUS', x0, rows[3]);
  const uv = clamp(u * 2 - 1), val = (s, x, y, size = 30) => s && text(s, x + 20, y, { size, font: FONT.hand, u: uv });
  val(o.title, x0, rows[0] + 76, 54); val(o.by, x0, rows[1] + 64, 32); val(o.date, cm, rows[1] + 64, 32);
  val(o.no, x0, rows[2] + 50); val(o.scale, c3a, rows[2] + 50); val(o.sheet, c3b, rows[2] + 50);
  if (o.status) text(o.status, x0 + 22, rows[3] + 66, { size: 42, font: FONT.tech, weight: 700, ls: 6, u: uv });
  return { rows, x0, x1 };
}

/** A ruled table above the title block (a parts list, a revision list). rows = [[no, description, value, qty], ...]. */
export function table(title, head, rows, u = 1) {
  const x0 = TB.x0, x1 = TB.x1, y1 = TB.y0 - 30, rh = 27, y0 = y1 - rh * (rows.length + 1);
  line(rect(x0, y0, x1, y1), { w: LW.det, closed: true, u: stag(u, 0, 3) });
  const cols = [x0 + 62, x1 - 250, x1 - 70];
  for (const c of cols) line([[c, y0], [c, y1]], { w: LW.hair, u: stag(u, 1, 3) });
  for (let i = 1; i <= rows.length; i++) line([[x0, y0 + rh * i], [x1, y0 + rh * i]], { w: LW.hair, u: stag(u, 1, 3), nib: false });
  const ut = stag(u, 2, 3), hy = y0 + rh - 7, xs = [x0 + 10, cols[0] + 10, cols[1] + 10, cols[2] + 10];
  head.forEach((s, i) => text(s, xs[i], hy, { size: 15, font: FONT.tech, u: ut, v: .8 }));
  rows.forEach((r, i) => { const y = y0 + rh * (i + 2) - 7, uu = clamp(ut * 1.5 - i * .04);
    text(r[0], x0 + 30, y, { size: 19, font: FONT.hand, align: 'center', u: uu, nib: false }); text(r[1], cols[0] + 10, y, { size: 19, font: FONT.hand, u: uu, nib: false });
    text(r[2], cols[1] + 10, y, { size: 19, font: FONT.hand, u: uu, nib: false }); text(r[3], cols[2] + 30, y, { size: 19, font: FONT.hand, align: 'center', u: uu, nib: false }); });
  text(title, x0, y0 - 14, { size: 22, font: FONT.tech, weight: 700, ls: 3, u: ut });
  return { y0, y1 };
}

/** Break a line of lettering at maxW sheet units. */
export function wrap(str, size, maxW, font = FONT.hand) {
  const words = str.split(' '), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (textW(t, size, font) > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}

/** The shadow of a hand holding a pen whose tip touches the paper at (nx, ny). Goes to the fx canvas. */
export function handShadow(nx, ny, a = 1, rot = 0) {
  if (a <= 0) return;
  const off = h => [nx + 34 * h, ny + 46 * h];
  const P = (x, y, h) => { const c = Math.cos(rot), s = Math.sin(rot); const [ox, oy] = off(h); return S(ox + c * x - s * y, oy + s * x + c * y); };
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'lighter'; f.lineCap = 'round';
  const cap = (x0, y0, h0, x1, y1, h1, r, al) => { const A = P(x0, y0, h0), B2 = P(x1, y1, h1); f.strokeStyle = `rgba(255,0,0,${al})`; f.lineWidth = r * 2 * cam.z; f.beginPath(); f.moveTo(A[0], A[1]); f.lineTo(B2[0], B2[1]); f.stroke(); };
  f.filter = `blur(${5 * cam.z}px)`;
  cap(0, 0, 0, 200, -330, 1.2, 7, .5 * a);                    // pen
  f.filter = `blur(${11 * cam.z}px)`;
  const al = .42 * a;
  cap(38, -62, .5, 120, -128, .9, 15, al); cap(56, -40, .5, 150, -96, .9, 16, al); cap(72, -22, .5, 160, -64, .9, 15, al);   // fingers
  cap(24, -80, .6, 70, -160, .9, 14, al);                      // thumb
  cap(150, -120, .9, 190, -150, 1, 62, al);                    // palm
  cap(200, -160, 1, 460, -300, 1.3, 58, al);                   // wrist / forearm
  f.filter = 'none'; f.lineCap = 'butt';
}

/** The rubber stamp: the one colour that is not blue. Centre (x, y), scale s, ink a. Goes to the fx canvas (B channel).
 *  Returns its screen box [x, y, w, h] for read(). */
export function stamp(x, y, s, a, word = 'PASSED') {
  if (a <= 0) return null;
  f.globalCompositeOperation = 'lighter';
  camMatrix(f, x, y, -.14);
  f.scale(s, s);
  f.font = `700 86px ${FONT.tech}`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.letterSpacing = '12px';
  const hw = Math.max(150, f.measureText(word).width / 2 + 40);
  f.strokeStyle = `rgba(0,0,255,${a})`; f.lineWidth = 9; f.strokeRect(-hw, -62, hw * 2, 124);
  f.lineWidth = 3; f.strokeRect(-hw + 14, -49, hw * 2 - 28, 98);
  f.fillStyle = `rgba(0,0,255,${a})`;
  f.fillText(word, 6, 4); f.letterSpacing = '0px';
  f.setTransform(1, 0, 0, 1, 0, 0);
  const [sx, sy] = S(x, y), w = (hw * 2 + 20) * s * cam.z, h = 170 * s * cam.z;
  return [sx - w / 2, sy - h / 2, w, h];
}

/** The screen box [x, y, w, h] of lettering drawn with text(str, x, y, o), for read(). Not for rotated text. */
export function textBox(str, x, y, o = {}) {
  const size = o.size ?? 28, w = textW(str, size, o.font || FONT.hand, o.ls || 0) * cam.z;
  g.font = `${o.weight || 400} ${size}px ${o.font || FONT.hand}`;
  const [sx, sy] = S(x, y, o.d || 0), left = o.align === 'center' ? sx - w / 2 : o.align === 'right' ? sx - w : sx;
  return [left, sy - size * .9 * cam.z, w, size * 1.15 * cam.z];
}
