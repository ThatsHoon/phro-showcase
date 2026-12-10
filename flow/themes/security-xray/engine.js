// Adapted from Lemo-Opuscar styles/security-xray/demo (MIT).
// Cut out of the film's film.js: the console (a screening view with its top-view camera and zoom, the world → screen
// mapping, the curtain and the operator's highlight), the screen-image bloom, glass and scanlines, the machine chrome
// (top bar, clock, bag counter, material legend, function keys, status), and the operator's marks: the box dragged from
// a corner, the leader, the bilingual label, the verdict stamp and the operator's log plate. The film's bags, crabs and
// CT shot, its booth and night window, clock table, voice, subtitles and sound events are not here: a flow builds its
// own objects with xr.js at real sizes (metres) and moves them on the belt.
import { lerp, eo } from '/core/lib.js';
import * as XR from './xr.js';

export * from './xr.js';

/** Operator and machine colours: one meaning each. The four material colours belong to X-ray matter only. */
export const C = {
  org: '#ff8a1a', mix: '#6bdc2e', met: '#2f7dff', amber: 'rgba(255,178,58,0.98)', red: 'rgba(255,74,64,0.98)', green: 'rgba(96,232,140,0.98)',
  scan: 'rgba(120,190,255,0.95)', ui: 'rgba(170,200,245,0.82)', uiDim: 'rgba(150,180,230,0.55)', white: 'rgba(238,245,255,0.97)', bg: '#03070c',
};
// Plex Mono and Noto Sans SC are not installed: DejaVu Sans Mono is the machine voice, Noto Sans KR the operator's.
export const MONO = '"DejaVu Sans Mono"', SANS = '"Noto Sans KR"';

/**
 * makeConsole(W, H, { main: [x, y, w, h], halfW, ss })
 * One screening view on a console the size of the frame. The view looks straight down on the belt (x along the belt,
 * which runs towards −x, z across it, y up); at zoom 1 it shows halfW metres either side of the centre.
 * → { E, view, zoom(fx, fz, Z), toU(x, y, z), toD(x, y, z), draw(items, opts), print(g, glow) }
 */
export function makeConsole(W, H, o = {}) {
  const MAIN = o.main ?? [64, 124, 1356, 812];
  const E = XR.makeEngine(W, H);
  const view = E.makeView(10, o.ss ?? 1);
  const HALFW = o.halfW ?? .5, HALFH = HALFW * MAIN[3] / MAIN[2], CD = 3.1, YREF = .08;
  let Zs = { fx: 0, fz: 0, Z: 1 };
  /** Point the top view at fx, fz with zoom Z (the operator's zoom). */
  function zoom(fx = 0, fz = 0, Z = 1) {
    Zs = { fx, fz, Z };
    const hh = HALFH / Z; view.cam.position.set(fx, YREF + CD, fz + 1e-4); view.look.set(fx, YREF, fz); view.up.set(0, 1, 0); view.fov = 2 * Math.atan(hh / CD) * 180 / Math.PI;
  }
  zoom();
  /** A world point → [u, v] in the view (0..1, v down). */
  const toU = (x, y, z) => { const k = CD / (CD + YREF - y); return [.5 + (x - Zs.fx) * k * Zs.Z / (2 * HALFW), .5 + (z - Zs.fz) * k * Zs.Z / (2 * HALFH)]; };
  /** A world point → [x, y] on the frame. */
  const toD = (x, y, z) => { const [u, v] = toU(x, y, z); return [MAIN[0] + u * MAIN[2], MAIN[1] + v * MAIN[3]]; };
  /**
   * Render the thickness pass of `items` (xr.js groups) and colourise it into the view.
   * opts: split (curtain at u, 2 = none), hot ([u, v, w, h] the operator's box), strip/front (organic strip wipe),
   * belt (belt stripes' phase), gain, dim, ghost. Two calls with clipFrom make a rescan or a scan sweep.
   */
  function draw(items, opts = {}, clear = true) {
    if (clear) { E.renderer.setRenderTarget(null); E.renderer.setClearColor(0x000000, 1); E.renderer.clear(); }
    for (const it of items) { if (it.parent !== E.scene) E.scene.add(it); it.visible = true; }
    if (E.renderView(view, MAIN, items)) E.drawView(view, { beltK: 35 / Zs.Z, ...opts });
  }
  /** Print the view into the flow's frame, with the screen image's bloom (two blurred passes, additive). */
  function print(g, glow = 1) {
    if (!view.vis) return;
    const [x, y, w, h] = view.vis;
    g.drawImage(E.glc, x, y, w, h, x, y, w, h);
    if (glow <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.filter = 'blur(8px)'; g.globalAlpha = .32 * glow; g.drawImage(E.glc, x, y, w, h, x, y, w, h);
    g.filter = 'blur(26px)'; g.globalAlpha = .2 * glow; g.drawImage(E.glc, x, y, w, h, x, y, w, h);
    g.restore();
  }
  return { E, view, MAIN, HALFW, HALFH, zoom, toU, toD, draw, print, get Z() { return Zs; } };
}

// ———————— 2D: type and marks ————————
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** One line of type, vertically centred on y; returns its width. Machine voice in MONO, operator voice in SANS. */
export function txt(g, s, x, y, size, color = C.ui, align = 'left', w = 400, fam = MONO) {
  g.font = `${w} ${size}px ${fam}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
  const m = g.measureText(s).width; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; return m;
}
export function line(g, x0, y0, x1, y1, c = 'rgba(120,170,255,0.35)', lw = 1) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
export function brackets(g, x, y, w, h, len, col, lw) {
  g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([a, b, sx, sy]) => { g.moveTo(a + sx * len, b); g.lineTo(a, b); g.lineTo(a, b + sy * len); });
  g.stroke();
}
/** The operator drags a box: it grows from the top-left corner over k 0 → 1 (0.25–0.3 s in the film). */
export function markBox(g, x0, y0, x1, y1, k, col = C.amber, lw = 3) {
  if (k <= 0) return; const e = eo(k), w = (x1 - x0) * e, h = (y1 - y0) * e, ga = g.globalAlpha;
  brackets(g, x0, y0, w, h, 22, col, lw); g.globalAlpha = ga * .5; g.setLineDash([6, 6]); g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(x0, y0, w, h); g.setLineDash([]); g.globalAlpha = ga;
}
/** A leader from an anchor dot growing towards b over k. */
export function leader(g, ax, ay, bx, by, k, col = C.amber) {
  if (k <= 0) return; const e = eo(k); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lerp(ax, bx, e), lerp(ay, by, e)); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(ax, ay, 5, 0, 7); g.fill();
}
/** The operator's label: the Korean line in SANS bold, the English line under it in MONO. read(id, text, …) registers both as one. */
export function bi(g, read, id, ko, en, x, y, sKo = 40, sEn = 20, col = C.white, colEn = col, align = 'left') {
  const w1 = txt(g, ko, x, y, sKo, col, align, 700, SANS), w2 = en ? txt(g, en, x, y + sKo * .62 + sEn * .78, sEn, colEn, align, 500) : 0;
  const w = Math.max(w1, w2), x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  if (read && id && g.globalAlpha >= .9) read(id, ko + (en ? ' / ' + en : ''), x0, y - sKo * .6, w, sKo * 1.22 + sEn * 1.3);
  return w;
}
/** A machine panel: a dark plate, a hairline, a small title. */
export function panel(g, x, y, w, h, title, a = 1) {
  const ga = g.globalAlpha; g.globalAlpha = ga * a; rr(g, x, y, w, h, 4); g.fillStyle = 'rgba(12,22,38,0.6)'; g.fill(); g.strokeStyle = 'rgba(110,160,255,0.26)'; g.lineWidth = 1.2; g.stroke();
  if (title) txt(g, title, x + 12, y + 16, 16, 'rgba(160,190,240,0.7)', 'left', 500);
  g.globalAlpha = ga;
}
/** The verdict stamp: it lands from 1.25× with a tick (ok) or a cross, the Korean word, the English line. */
export function stamp(g, read, id, x, y, ok, k, ko, en, w = 440) {
  if (k <= 0) return;
  const s = lerp(1.25, 1, eo(k * 1.6)), col = ok ? C.green : C.red;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, k * 3);
  rr(g, 0, -50, w, 100, 6); g.fillStyle = ok ? 'rgba(20,70,40,0.92)' : 'rgba(90,18,16,0.92)'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
  g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
  if (ok) { g.moveTo(26, 0); g.lineTo(44, 20); g.lineTo(76, -22); } else { g.moveTo(28, -20); g.lineTo(70, 22); g.moveTo(70, -20); g.lineTo(28, 22); }
  g.stroke(); g.lineCap = 'butt';
  txt(g, ko, 104, -12, 40, 'rgba(240,250,255,0.98)', 'left', 700, SANS);
  txt(g, en, 104, 26, 20, ok ? 'rgba(170,240,195,0.95)' : 'rgba(255,190,180,0.95)', 'left', 500);
  g.restore();
  if (read && id && k >= .7) read(id, ko + ' / ' + en, x, y - 50, w, 100);
}
/** The operator's log: a dark plate fixed to the frame's bottom left with a thin white bar, Korean over the English line. */
export function logPlate(g, read, id, ko, en, x, y, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = `500 36px ${SANS}`; const w1 = g.measureText(ko).width; g.font = `500 22px ${MONO}`; const w2 = g.measureText(en).width;
  const w = Math.max(w1, w2) + 52; rr(g, x, y - 46, w, 104, 6); g.fillStyle = 'rgba(4,9,18,0.86)'; g.fill(); g.fillStyle = 'rgba(240,248,255,0.9)'; g.fillRect(x, y - 46, 3, 104);
  txt(g, ko, x + 26, y - 10, 36, 'rgba(240,248,255,0.98)', 'left', 500, SANS);
  txt(g, en, x + 26, y + 30, 22, 'rgba(190,212,250,0.9)', 'left', 500);
  if (read && a >= .9) read(id, ko + ' / ' + en, x, y - 46, w, 104);
  g.restore();
}

// ———————— 2D: the console ————————
/** The console ground: the near-black monitor, its glass and the frame vignette are drawn around the view by chrome(). */
export function ground(g, W, H) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); rr(g, 24, 20, W - 48, H - 40, 12); g.fillStyle = C.bg; g.fill(); }
/** Scanlines and a glass sheen over the whole screen, then the vignette. */
export function glass(g, W, H) {
  g.save(); rr(g, 24, 20, W - 48, H - 40, 12); g.clip();
  g.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 20; y < H - 20; y += 3) g.fillRect(24, y, W - 48, 1);
  const gl = g.createLinearGradient(0, 0, W * .6, H); gl.addColorStop(0, 'rgba(255,255,255,0.045)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  g.restore();
  const vg = g.createRadialGradient(W / 2, H / 2, H * .32, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
/**
 * The machine's chrome, English only: top bar (lane, belt speed, mode), the view frame with its TOP label, stamp and zoom,
 * curtain markers while scanning, and the right column (clock, bag counter, material legend, function keys, status).
 * st: { lane, belt, mode, zoom, bag, clock: 'HH:MM:SS', split, scanning, keys: { name: lit }, status: [word, colour, detail], warn, t }
 */
export function chrome(g, con, st) {
  const [mx, my, mw, mh] = con.MAIN, RC = mx + mw + 40, RW = 1920 - 64 - RC;
  txt(g, st.lane ?? 'LANE 03', mx + 10, 82, 22, 'rgba(210,228,255,0.95)', 'left', 500);
  txt(g, st.route ?? 'PARCEL · INBOUND', mx + 130, 82, 20, C.ui, 'left', 500);
  txt(g, `BELT ${(st.belt ?? .2).toFixed(2)} m/s`, mx + 470, 82, 20, C.uiDim);
  txt(g, st.mode ?? 'DUAL-ENERGY COLOUR', mx + mw - 8, 82, 20, st.modeCol ?? C.ui, 'right', 500);
  rr(g, mx, my, mw, mh, 2); g.strokeStyle = 'rgba(120,170,255,0.35)'; g.lineWidth = 1.2; g.stroke();
  txt(g, 'TOP', mx + 10, my + 18, 16, C.uiDim, 'left', 500);
  if (st.bag) txt(g, `BAG ${String(st.bag).padStart(4, '0')}  ${st.clock}`, mx + mw - 12, my + 20, 18, 'rgba(200,220,255,0.75)', 'right', 500);
  txt(g, `ZOOM ${(st.zoom ?? 1).toFixed(1)}×`, mx + 12, my + mh - 18, 16, C.uiDim, 'left', 500);
  if (st.scanning && st.split >= 0 && st.split <= 1) {
    const x = mx + st.split * mw; g.fillStyle = 'rgba(150,210,255,0.95)';
    g.beginPath(); g.moveTo(x - 8, my - 2); g.lineTo(x + 8, my - 2); g.lineTo(x, my + 10); g.fill();
    g.beginPath(); g.moveTo(x - 8, my + mh + 2); g.lineTo(x + 8, my + mh + 2); g.lineTo(x, my + mh - 10); g.fill();
  }
  panel(g, RC, my, RW, 128, 'LOCAL TIME');
  txt(g, st.clock.slice(0, 5), RC + 16, my + 64, 60, 'rgba(225,238,255,0.97)', 'left', 500);
  txt(g, ':' + st.clock.slice(6), RC + 196, my + 74, 28, 'rgba(170,200,245,0.8)', 'left', 500);
  txt(g, st.shift ?? 'SHIFT 06:00–14:00', RC + 16, my + 108, 16, C.uiDim, 'left', 500);
  panel(g, RC, my + 138, RW, 108, 'BAGS SCREENED');
  txt(g, String(st.count ?? 0).padStart(4, '0'), RC + 16, my + 198, 56, 'rgba(225,238,255,0.97)', 'left', 500);
  if (st.countFlash > 0) { g.fillStyle = `rgba(150,210,255,${.25 * st.countFlash})`; rr(g, RC + 2, my + 140, RW - 4, 104, 3); g.fill(); }
  panel(g, RC, my + 256, RW, 252, 'MATERIAL');
  [[C.org, 'ORGANIC', 'Zeff < 10'], [C.mix, 'MIXED', 'Zeff 10–18'], [C.met, 'METAL', 'Zeff > 18'], ['#000000', 'OPAQUE', 'nothing through']].forEach(([c, a, b], i) => {
    const y = my + 288 + i * 54;
    // the swatch glow is drawn as two wider plates: canvas shadowBlur did not draw the same pixels twice in the render browser
    g.fillStyle = c; if (i < 3) { const ga = g.globalAlpha; g.globalAlpha = ga * .18; g.fillRect(RC + 8, y - 6, 46, 46); g.globalAlpha = ga * .3; g.fillRect(RC + 11, y - 3, 40, 40); g.globalAlpha = ga; } g.fillRect(RC + 14, y, 34, 34);
    if (i === 3) { g.strokeStyle = 'rgba(120,170,255,0.7)'; g.lineWidth = 1.5; g.strokeRect(RC + 14, y, 34, 34); }
    txt(g, a, RC + 62, y + 9, 21, 'rgba(225,238,255,0.95)', 'left', 500);
    txt(g, b, RC + 62, y + 29, 15, 'rgba(160,190,240,0.75)', 'left', 400);
  });
  panel(g, RC, my + 518, RW, 92, 'FUNCTION');
  ['OS', 'MS', 'HI', 'Z+', 'MARK'].forEach((k, i) => {
    const lit = st.keys?.[k], x = RC + 16 + i * (RW - 32) / 5;
    g.fillStyle = lit ? 'rgba(120,220,255,0.95)' : 'rgba(80,100,130,0.6)'; g.beginPath(); g.arc(x + 8, my + 566, 6, 0, 7); g.fill();
    txt(g, k, x + 20, my + 567, 18, lit ? 'rgba(220,240,255,0.95)' : C.uiDim, 'left', 500);
  });
  panel(g, RC, my + 620, RW, mh - 620, 'STATUS');
  const [word, col, sub] = st.status ?? ['SCANNING', C.scan, ''];
  if (col === C.green || col === C.red) { g.fillStyle = col === C.green ? 'rgba(40,140,80,0.16)' : 'rgba(160,40,30,0.2)'; rr(g, RC + 2, my + 622, RW - 4, mh - 624, 3); g.fill(); }
  const ga = g.globalAlpha; g.globalAlpha = ga * (st.warn ? (Math.floor(st.t * 4) % 2 ? .45 : 1) : 1);
  g.fillStyle = col; g.beginPath(); g.arc(RC + 26, my + 672, 9, 0, 7); g.fill(); g.globalAlpha = ga;
  txt(g, word, RC + 46, my + 673, 32, col, 'left', 500);
  if (sub) txt(g, sub, RC + 16, my + 730, 19, 'rgba(210,225,250,0.9)', 'left', 500);
}
/** Clock string HH:MM:SS for a time of day in seconds. */
export const clockStr = (s) => { s = Math.floor(s) % 86400; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
/** A real belt has inertia: position x0 moving at v decelerates to rest over d seconds (u = time since braking). */
export const decel = (x0, v, u, d) => x0 - v * (Math.min(u, d) - Math.min(u, d) ** 2 / (2 * d));
