// Adapted from Lemo-Opuscar styles/microgame/demo (MIT). Cut from g_swiss.js: the film's microgame scene and test sheet are removed; the medium's drawing helpers and hero translation are unchanged.
// Swiss typography look (learned from swiss-motion: 12-column grid, a single type family, flush left / ragged right, black and white + one signal red, generous white space, no shadows/grain) — a simplified version written from scratch
const TAU = Math.PI * 2;
export const SW = { page: '#eae9e5', paper: '#ffffff', ink: '#111111', red: '#e30613', grid: '#cfcec9' };
export const GRID = { cols: 12, m: 96, gut: 24, col: (1920 - 96 * 2 - 24 * 11) / 12 };
export const colX = i => GRID.m + i * (GRID.col + GRID.gut);
export function page(g, o = {}) {
  g.fillStyle = SW.page; g.fillRect(0, 0, 1920, 1080);
  if (o.grid !== false) {
    g.save(); g.strokeStyle = SW.grid; g.lineWidth = 1;
    for (let i = 0; i < 12; i++) { const x = colX(i); g.strokeRect(x + .5, 60.5, GRID.col, 960); }
    for (let y = 60; y <= 1020; y += 24) { g.globalAlpha = .35; g.beginPath(); g.moveTo(GRID.m, y + .5); g.lineTo(1920 - GRID.m, y + .5); g.stroke(); }
    g.restore();
  }
}
export function text(g, t, x, y, size, w = 700, col = SW.ink, o = {}) {
  g.save(); g.font = `${w} ${size}px Inter`; g.fillStyle = col; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
  g.letterSpacing = (size >= 90 ? -size * .03 : 0) + 'px'; g.fillText(t, x, y); g.restore();
}
// ───────── Swiss Dot: black circle (helmet) + black rectangle (body) + red circle (antenna ball); arm = saluting arm angle (radians, 0 = hanging down)─────────
// (x,y) = centre of the body's bottom edge, u = module unit (px)
export function cadetSwiss(g, x, y, u = 40, o = {}) {
  const arm = o.arm ?? 0, ball = o.ball, show = o.ballShow ?? true;
  g.save(); g.translate(x, y);
  g.fillStyle = SW.ink;
  g.fillRect(-2 * u, -5 * u, 4 * u, 5 * u);                 // body: 4×5 modules
  g.beginPath(); g.arc(0, -7.5 * u, 2.5 * u, 0, TAU); g.fill();   // helmet: 5 modules in diameter
  const lk = o.look ?? 1;   // 1 = facing right, -1 = facing left
  g.fillStyle = SW.page; g.beginPath(); g.arc(.6 * u * lk, -7.3 * u, 1.35 * u, 0, TAU); g.fill();   // visor: paper-coloured circle (its offset = facing direction)
  g.fillStyle = SW.ink; g.beginPath(); g.arc(1.05 * u * lk, -7.4 * u, .28 * u, 0, TAU); g.fill();    // one eye
  // antenna: thin line + red circle
  const aw = o.antBend || 0;
  g.save(); g.translate(0, -10 * u); g.rotate(aw); g.fillRect(-.06 * u, -1.5 * u, .12 * u, 1.5 * u); g.restore();
  if (show) { g.fillStyle = SW.red; g.beginPath(); const [bx, by] = ball || [0, -12.2 * u]; g.arc(bx, by, .75 * u, 0, TAU); g.fill(); }
  // arm: one rectangle rotating around the shoulder point
  g.save(); g.translate(1.6 * u, -4.4 * u); g.rotate(-arm); g.fillStyle = SW.ink; g.fillRect(-.45 * u, 0, .9 * u, (o.armLen ?? 3.6) * u); g.restore();
  // legs: two short rectangles
  g.fillStyle = SW.ink; g.fillRect(-1.6 * u, 0, 1.1 * u, 1.6 * u); g.fillRect(.5 * u, 0, 1.1 * u, 1.6 * u);
  // 05: white numerals over the body
  text(g, '05', -1.6 * u, -1.3 * u, 1.5 * u, 800, SW.paper);
  g.restore();
}
