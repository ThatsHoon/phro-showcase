import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, mulberry } from '/core/lib.js';
import * as K from '/themes/kino-montage/engine.js';

// One job, told as "count the many" with "silence, then the heaviest hit". Captures of the intake screen are cut on
// the beat, faster and faster (half beat, quarter, eighth), the ground alternating ink and red, a counter jumping with
// every cut (받기). Half a beat of nothing: an ink frame and one red rivet. Then the heaviest hit: the result composition
// with the finished screen in a slanted window, marked in red, the number huge, the answer on a red girder (결과).
// Material: a real flow prints its own captures (loadImage('assets/intake.png') and 'assets/done.png' in setup, then
// K.print()). This starter has none, so it paints a plain stand-in interface, marked as a stand-in on its title bar.

const SW = 1600, SH = 1000, ROWY = (i) => 168 + i * 66;
function standIn(done) {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d'), r = mulberry(5);
  const bar = (x, y, w, h, col, rad = 4) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, SW, SH);
  g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, SW, 52);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#9a9a96'; g.beginPath(); g.arc(28 + i * 24, 26, 7, 0, 7); g.fill(); }
  g.fillStyle = '#55554f'; g.font = '700 20px "Liberation Mono"'; g.fillText('STAND-IN SCREEN · A FLOW PASSES ITS OWN CAPTURES', 120, 33);
  g.fillStyle = '#e6e6e2'; g.fillRect(0, 52, 200, SH - 52);
  for (let i = 0; i < 10; i++) bar(28, 96 + i * 52, 80 + r() * 70, 14, i === 1 ? '#3a3a36' : '#b4b4ae');
  g.fillStyle = '#1e1e1b'; g.font = '700 40px "Liberation Sans"'; g.fillText(done ? 'Done' : 'Inbox', 240, 122);
  bar(1330, 82, 210, 56, done ? '#1e1e1b' : '#c9c9c4', 28);
  g.fillStyle = done ? '#f4f4f2' : '#55554f'; g.font = '700 34px "Liberation Sans"'; g.textAlign = 'center'; g.fillText(done ? '128' : '0', 1435, 122); g.textAlign = 'left';
  for (let i = 0; i < 12; i++) {
    const y = ROWY(i);
    bar(240, y, 1300, 54, i % 2 ? '#ecece8' : '#e2e2de', 6);
    if (done) { g.strokeStyle = '#1e1e1b'; g.lineWidth = 6; g.beginPath(); g.moveTo(262, y + 28); g.lineTo(274, y + 40); g.lineTo(296, y + 14); g.stroke(); }
    else { g.fillStyle = '#6b6b66'; g.beginPath(); g.arc(279, y + 27, 10, 0, 7); g.fill(); }
    bar(320, y + 14, 260 + r() * 360, 12, '#8a8a85');
    bar(320, y + 33, 120 + r() * 200, 9, '#b9b9b4');
    bar(1380, y + 15, 130, 24, done ? '#3a3a36' : '#c9c9c4', 12);
  }
  return c;
}

// the cuts: [t0, focus x, focus y, zoom, tilt°]; they halve: half beat, quarter, eighth
const ACC = [[0, 0.3, 0.35, 1.25, -5], [0.5, 0.55, 0.6, 1.6, 4], [1.0, 0.2, 0.75, 1.9, -6], [1.25, 0.45, 0.3, 2.0, 5],
  [1.5, 0.3, 0.55, 1.5, -4], [1.625, 0.15, 0.4, 2.3, 6], [1.75, 0.5, 0.85, 1.8, -5], [1.875, 0.25, 0.6, 2.1, 4]];
const COUNT = [1, 9, 24, 41, 63, 84, 107, 128];
const SIL = 2.0, HIT = 2.25;
const HITS = [...ACC.map(([t]) => [t, 6]), [HIT, 18], [2.5, 8], [3.25, 7]];

function intake(g, read, t, S) {
  let k = 0; for (let i = 0; i < ACC.length; i++) if (t >= ACC[i][0]) k = i;
  const [t0, fx, fy, z, tilt] = ACC[k], red = k % 2 === 1;
  g.fillStyle = red ? K.C.red : K.C.ink; g.fillRect(-40, -40, W + 80, H + 80);
  g.save(); g.translate(W / 2 + 60, H / 2 - 20); g.rotate(tilt * Math.PI / 180);
  g.fillStyle = K.C.paper; g.fillRect(-760, -425, 1520, 850);
  g.save(); g.beginPath(); g.rect(-750, -415, 1500, 830); g.clip();
  K.cover(g, S.intake, -750, -415, 1500, 830, fx, fy, z + (t - t0) * 0.35);
  K.flicker(g, t, -750, -415, 1500, 830);
  g.restore(); g.restore();
  if (k) K.flash(g, t, t0, 0, 0, W, H, 0.35);
  K.tag(g, 'CAPTURE · STAND-IN SCREEN', 1860, 1040, { align: 'right', bg: red ? K.C.ink : K.C.red });
  // the counter, driven by the cuts
  g.fillStyle = red ? K.C.ink : K.C.red; g.fillRect(1180, 740, 700, 230);
  const cw = K.txt(g, null, null, String(COUNT[k]).padStart(4, '0'), 1210, 940, { font: K.F.OSW, size: 230, fill: K.C.paper, ls: 6 }).w;
  K.txt(g, null, null, '건', 1210 + cw + 18, 868, { size: 72, fill: K.C.paper });
  K.txt(g, null, null, 'ITEMS', 1210 + cw + 20, 925, { font: K.F.OSW, size: 34, fill: K.C.paper, ls: 3 });
  // the label: a heavy block, never red on red
  K.txt(g, read, 'in', '받기', 70, 190, { size: 130, fill: K.C.paper, bg: red ? K.C.ink : K.C.red, pad: 22 });
  K.txt(g, null, null, 'INTAKE', 70, 262, { font: K.F.OSW, size: 40, fill: K.C.paper, bg: K.C.ink, pad: 8, ls: 6 });
}

function result(g, read, t, S) {
  const lt = t - HIT, z = 1 + lt * 0.012;
  g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
  g.fillStyle = K.C.paper; g.fillRect(-80, -80, W + 160, H + 160);
  // the finished screen in a tall slanted window; the camera tilts down its list
  const o = K.slam(t, HIT, 0.16) * 1200;
  const win = [[1060, 60 - o], [1840, 60 - o], [1760, 1030 - o], [980, 1030 - o]];
  g.fillStyle = K.C.ink; K.poly(g, [[1046, 46 - o], [1854, 46 - o], [1774, 1044 - o], [966, 1044 - o]]); g.fill();
  const fy = lerp(0.0, 0.3, eio(seg(t, HIT, 4.0)));
  K.withClip(g, win, () => {
    // cover by hand so the marks land on the capture's own rows
    const s = Math.max(860 / SW, 970 / SH) * 1.15, dw = SW * s, dh = SH * s;
    const ox = 990 - 150 * s, oy = clamp(60 - o + 485 - fy * dh, 60 - o + 970 - dh, 60 - o);
    g.drawImage(S.done, ox, oy, dw, dh);
    K.flicker(g, t, 980, 0, 860, H);
    const at = (x, y) => [ox + x * s, oy + y * s];
    const [mx, my] = at(320, ROWY(1) + 12);
    K.marker(g, mx, my, 620 * s, 30 * s, eo(seg(t, 2.75, 3.1)));          // the one line that matters, marked
    const [bx, by] = at(279, ROWY(1) + 27);
    K.ring(g, bx, by, 52 * s, 44 * s, eo(seg(t, 3.0, 3.35)), 10);            // its check mark, ringed
  });
  K.flash(g, t, HIT, 980, 0, 860, H, 0.5);
  K.tag(g, 'CAPTURE · STAND-IN SCREEN', 1830, 1056 - o, { align: 'right' });
  // the red wedge from the bottom left
  const wo = K.slam(t, HIT, 0.2);
  g.fillStyle = K.C.red; K.poly(g, [[-80, H + 160 + wo * 600], [1060 - wo * 1200, 690 + wo * 600], [1130 - wo * 1200, 860 + wo * 600], [-80, H + 420]]); g.fill();
  // the number, restamped on red on the last bar
  const a1 = K.slam(t, HIT, 0.1) * 1000, rs = eo(seg(t, 3.25, 3.37));
  if (rs > 0) { g.fillStyle = K.C.red; g.fillRect(40, 70, 680 * rs, 300); }
  const n = K.txt(g, null, null, '128', 70 - a1, 340, { font: K.F.OSW, size: 320, fill: rs >= 1 ? K.C.paper : K.C.ink });
  const u = K.txt(g, null, null, '건', 70 - a1 + n.w + 20, 340, { size: 170, fill: rs >= 1 ? K.C.ink : K.C.red });
  if (a1 === 0) K.reg(read, 'n', '128건', [n, u]);
  if (t >= 2.5) {
    const o3 = K.slam(t, 2.5, 0.12) * 900;
    K.txt(g, o3 === 0 ? read : null, 'ok', '처리 완료', 76 - o3, 500, { size: 76, fill: K.C.paper, bg: K.C.ink, pad: 16 });
    K.txt(g, null, null, '128 ITEMS · ALL DONE', 76 - o3, 572, { font: K.F.OSW, size: 34, fill: K.C.ink, ls: 4 });
  }
  // the girder carrying the answer, slammed along the axis
  const bo = K.slam(t, HIT, 0.22) * 2400, BX = 520, BY = 840;
  K.band(g, BX - bo * Math.cos(K.AXIS), BY - bo * Math.sin(K.AXIS), 2200, 170, K.AXIS, K.C.ink);
  const [tx, ty] = K.onBand(BX, BY, K.AXIS, 150, 52);
  K.txt(g, bo === 0 ? read : null, 'out', '결과', tx - bo * Math.cos(K.AXIS), ty - bo * Math.sin(K.AXIS), { size: 140, fill: K.C.paper, ang: K.AXIS });
  const [ex, ey] = K.onBand(BX, BY, K.AXIS, 500, 34);
  K.txt(g, null, null, 'RESULT', ex - bo * Math.cos(K.AXIS), ey - bo * Math.sin(K.AXIS), { font: K.F.OSW, size: 64, fill: K.C.red, ang: K.AXIS, ls: 10 });
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: K.FONTS,
  setup: () => ({ intake: K.print(standIn(false)), done: K.print(standIn(true)), fibre: K.makeFibre() }),
  draw(g, t, read, S) {
    const [sx, sy] = K.shake(t, HITS);
    g.setTransform(1, 0, 0, 1, sx, sy);
    if (t < SIL) intake(g, read, t, S);
    else if (t < HIT) {                           // half a beat of nothing: one rivet
      g.fillStyle = K.C.ink; g.fillRect(-40, -40, W + 80, H + 80);
      const r = 14 * back(seg(t, SIL, SIL + 0.1), 2);
      g.fillStyle = K.C.red; g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.fill();
    } else result(g, read, t, S);
    g.setTransform(1, 0, 0, 1, 0, 0);
    K.fibre(g, S.fibre);
  },
});
