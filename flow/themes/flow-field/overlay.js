// Adapted from Lemo-Opuscar styles/flow-field/demo (MIT): overlay.js, with pin, the cartouche frame and the centre
// symbol cut out of story.js. Changed for the theme: fonts are ones installed here, the supersampling factor is
// gone, and text that must be read is reported through the flow's read() instead of the demo's own registry.
//
// Print on the chart: text laid on the ground plane (it follows the camera's perspective at that point),
// screen-facing text pinned to a ground point by a leader, and printed cartouches.
export const FONT = { ko: '"Noto Serif CJK KR", serif', en: '"Liberation Serif", serif', mono: '"Liberation Mono", monospace' };
export const INK = '#26221f', VERM = '#b8432a', PAPER = '#efe3c6';
export const FONTS = ['700 40px "Noto Serif CJK KR"', '600 40px "Noto Serif CJK KR"', '400 40px "Liberation Serif"', 'italic 400 40px "Liberation Serif"', '700 30px "Liberation Mono"'];

/** makeOverlay(g, read): call once a frame with the frame's read. */
export function makeOverlay(g, read) {
  const reg = (id, text, x0, y0, x1, y1, a) => { if (a >= 0.9 && read) read(id, text, x0, y0, x1 - x0, y1 - y0); };
  const setFont = (o) => {
    g.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${o.size}px ${o.font || FONT.ko}`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = (o.track || 0) * o.size + 'px';
  };
  // affine frame of the plane at (X, Y): local u = east, v = south, rotated by rot degrees (anticlockwise on the map)
  function plane(cam, X, Y, rot = 0) {
    const p0 = cam.project(X, Y, 0); if (!p0) return null;
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
    const pu = cam.project(X + c, Y + s, 0), pv = cam.project(X + s, Y - c, 0); if (!pu || !pv) return null;
    return { o: p0, a: [pu[0] - p0[0], pu[1] - p0[1]], b: [pv[0] - p0[0], pv[1] - p0[1]] };
  }
  const setPlane = (P) => g.setTransform(P.a[0], P.a[1], P.b[0], P.b[1], P.o[0], P.o[1]);
  const toScr = (P, u, v) => [P.o[0] + P.a[0] * u + P.b[0] * v, P.o[1] + P.a[1] * u + P.b[1] * v];
  function boxOf(P, x0, y0, x1, y1) {
    const c = [toScr(P, x0, y0), toScr(P, x1, y0), toScr(P, x0, y1), toScr(P, x1, y1)];
    return [Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))];
  }
  /** Text printed on the plane, sizes in world units. o: { font, size, align, color, alpha, id, track, weight, italic, halo } */
  function ptext(P, str, u, v, o) {
    const a = o.alpha ?? 1; if (a <= 0.003 || !P) return;
    g.save(); setPlane(P); setFont(o);
    g.globalAlpha = a; g.fillStyle = o.color || INK;
    if (o.halo) { g.lineWidth = o.halo; g.strokeStyle = o.haloCol || 'rgba(238,226,198,0.9)'; g.lineJoin = 'round'; g.strokeText(str, u, v); }
    g.fillText(str, u, v);
    const w = g.measureText(str).width, x0 = o.align === 'center' ? u - w / 2 : o.align === 'right' ? u - w : u;
    g.restore();
    if (o.id != null) reg(o.id, str, ...boxOf(P, x0, v - o.size * 0.86, x0 + w, v + o.size * 0.22), a);
  }
  /** Screen text in pixels. Same options; halo is the width of the paper edge round the letters. */
  function stext(str, x, y, o) {
    const a = o.alpha ?? 1; if (a <= 0.003) return 0;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); setFont(o);
    g.globalAlpha = a;
    if (o.halo) { g.lineWidth = o.halo; g.strokeStyle = o.haloCol || 'rgba(238,226,198,0.92)'; g.lineJoin = 'round'; g.strokeText(str, x, y); }
    g.fillStyle = o.color || INK; g.fillText(str, x, y);
    const w = g.measureText(str).width, x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    g.restore();
    if (o.id != null) reg(o.id, str, x0, y - o.size * 0.86, x0 + w, y + o.size * 0.22, a);
    return w;
  }
  function measure(str, o) { g.save(); setFont(o); const w = g.measureText(str).width; g.restore(); return w; }
  /**
   * A ground point with a ring and lines of text beside it, joined by a leader.
   * lines: [{ s, z (px), f, w, c, id, tr, it }], o: { alpha, dx, dy, leader, color }
   */
  function pin(cam, X, Y, lines, o = {}) {
    const a = o.alpha ?? 1; if (a <= 0.003) return;
    const p = cam.project(X, Y, 0); if (!p) return;
    const col = o.color || INK, dx = o.dx ?? 14, dy = o.dy ?? -10;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col;
    g.lineWidth = 1.6; g.beginPath(); g.arc(p[0], p[1], 4.5, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(p[0], p[1], 1.6, 0, Math.PI * 2); g.fill();
    if (o.leader) { g.lineWidth = 1.1; g.beginPath(); g.moveTo(p[0] + Math.sign(dx) * 6, p[1] + Math.sign(dy) * 4); g.lineTo(p[0] + dx - Math.sign(dx) * 4, p[1] + dy + 6); g.stroke(); }
    g.restore();
    let y = p[1] + dy;
    for (const L of lines) {
      stext(L.s, p[0] + dx, y, { font: L.f, size: L.z, color: L.c || col, alpha: a, id: L.id, align: dx < 0 ? 'right' : 'left', halo: L.halo ?? 6, weight: L.w, track: L.tr, italic: L.it });
      y += L.lh || L.z * 1.15;
    }
  }
  /** A printed cartouche on the plane P: paper fill and a double rule, w by h in world units. */
  function cartouche(P, w, h, a = 1) {
    if (!P || a <= 0.003) return;
    const k = Math.hypot(...P.a);
    g.save(); setPlane(P); g.globalAlpha = a;
    g.fillStyle = 'rgb(238,228,204)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(34,30,28,0.9)'; g.lineWidth = 2.2 / k; g.strokeRect(0, 0, w, h);
    const i = 7.2 / k; g.lineWidth = 0.9 / k; g.strokeRect(i, i, w - 2 * i, h - 2 * i);
    g.restore();
  }
  /** The same cartouche in screen pixels. */
  function panel(x, y, w, h, a = 1) { cartouche({ o: [x, y], a: [1, 0], b: [0, 1] }, w, h, a); }
  /** The mark at a field's centre: a ring with two trailing arms. */
  function symbol(x, y, r, col = VERM, a = 1, lw = 2.4) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    for (const s of [1, -1]) { g.beginPath(); g.moveTo(x, y - s * r); g.bezierCurveTo(x + s * r * 0.9, y - s * r * 1.15, x + s * r * 1.7, y - s * r * 0.9, x + s * r * 1.9, y - s * r * 0.05); g.stroke(); }
    g.restore();
  }
  return { plane, setPlane, toScr, ptext, stext, measure, pin, cartouche, panel, symbol };
}
