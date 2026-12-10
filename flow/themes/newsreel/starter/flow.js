import { defineFlow } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, mulberry } from '/core/lib.js';
import * as N from '/themes/newsreel/engine.js';

// One job as one news item, told with the spinning paper. The intake screen spins into the lens like a newspaper and
// slams on the desk (받기); the camera pushes toward its count and the item flips over on the beat to the finished
// screen (처리); grease pencil rings the count and an arrow points at it while the place card says what came of it (결과).
// Material: a real flow passes its own captures (loadImage('assets/intake.png') and 'assets/done.png' in setup, then
// N.grade(img, { lo: 0.3, black: 28, white: 196 }) for a screen shown as a news object). This starter has none, so it paints a plain
// stand-in interface, marked as a stand-in on its own title bar.

const { BEAT } = N.tempo(200);                    // 0.3 s
const SLAM = 6 * BEAT, FLIP = 8 * BEAT, FLIP_D = 0.3, RING = FLIP + FLIP_D + 0.15;   // 1.8, 2.4, 2.85
const SW = 1600, SH = 1000, BADGE = [1435, 110];

function standIn(done) {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d'), r = mulberry(9);
  const bar = (x, y, w, h, col, rad = 4) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  g.fillStyle = '#f6f5f1'; g.fillRect(0, 0, SW, SH);
  g.fillStyle = '#d6d5d0'; g.fillRect(0, 0, SW, 52);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#93928c'; g.beginPath(); g.arc(28 + i * 24, 26, 7, 0, 7); g.fill(); }
  g.fillStyle = '#4c4b46'; g.font = '700 20px "Liberation Mono"'; g.fillText('STAND-IN SCREEN · A FLOW PASSES ITS OWN CAPTURES', 120, 33);
  g.fillStyle = '#e4e3de'; g.fillRect(0, 52, 200, SH - 52);
  for (let i = 0; i < 10; i++) bar(28, 96 + i * 52, 80 + r() * 70, 14, i === 1 ? '#3a3935' : '#b1b0aa');
  g.fillStyle = '#1c1b18'; g.font = '700 46px "Liberation Sans"'; g.fillText(done ? 'Done' : 'Inbox', 240, 126);
  bar(1330, 82, 210, 56, '#1c1b18', 28);
  g.fillStyle = '#f6f5f1'; g.font = '700 34px "Liberation Sans"'; g.textAlign = 'center'; g.fillText(done ? '128 ✓' : '128 new', BADGE[0], 122); g.textAlign = 'left';
  for (let i = 0; i < 12; i++) {
    const y = 168 + i * 66;
    bar(240, y, 1300, 54, i % 2 ? '#ecebe6' : '#e1e0db', 6);
    if (done) { g.strokeStyle = '#1c1b18'; g.lineWidth = 6; g.beginPath(); g.moveTo(262, y + 28); g.lineTo(274, y + 40); g.lineTo(296, y + 14); g.stroke(); }
    else { g.fillStyle = '#5f5e59'; g.beginPath(); g.arc(279, y + 27, 10, 0, 7); g.fill(); }
    bar(320, y + 14, 260 + r() * 360, 12, '#86857f');
    bar(320, y + 33, 120 + r() * 200, 9, '#b6b5af');
    bar(1380, y + 15, 130, 24, done ? '#3a3935' : '#c6c5bf', 12);
  }
  return c;
}

const sFit = (N.GW - 120) / SW, PUNCH = sFit * 2.1;
const fxB = BADGE[0] / SW, fyB = BADGE[1] / SH;

// the intake screen: spinning in, then slammed, then pushed toward its count
function intake(c, t, S) {
  N.desk(c);
  if (t < SLAM) { N.spinPaper(c, S.in, t, -0.55, SLAM, sFit); return; }
  const push = ss(seg(t, SLAM + 0.15, FLIP)), k = Math.exp(-(t - SLAM) * 18) * 0.03;
  N.paper(c, S.in, lerp(sFit, sFit * 1.25, push) * (1 + k), 0, lerp(0.5, 0.72, push), lerp(0.5, 0.3, push), 1, 0, N.jolt(t, SLAM));
}
// the finished screen, punched in on its count; returns where the count sits in the gate
function done(c, t, S) {
  N.desk(c);
  const s = PUNCH * (1 + 0.05 * ss(seg(t, FLIP, 4)));
  N.paper(c, S.done, s, 0, fxB - 0.12, fyB + 0.1);
  return [N.GW / 2 + 0.12 * SW * s, N.GH / 2 - 0.1 * SH * s, s];
}

defineFlow({
  dur: 4,
  fonts: N.FONTS,
  setup: () => ({ ...N.makeReel(), in: N.grade(standIn(false), { lo: 0.3, black: 28, white: 196 }), done: N.grade(standIn(true), { lo: 0.3, black: 28, white: 196 }) }),
  draw(g, t, read, S) {
    const { P, F1, T2 } = S;
    for (const c of [P, F1, T2]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    if (t < FLIP) intake(P, t, S);
    else if (t < FLIP + FLIP_D) {                 // the item flips over on the vertical axis, on the beat
      intake(F1, FLIP - 1e-3, S); done(T2, t, S);
      N.transition(P, 'flip', (t - FLIP) / FLIP_D, S.from, S.to);
    } else {
      const [bx, by, s] = done(P, t, S), rw = 130 * s, rh = 40 * s;
      N.pencil(P, N.ring(bx, by, rw, rh, 0.1), seg(t, RING, RING + 0.3), 11);
      N.arrow(P, bx - rw - 300, by + rh + 250, bx - rw * 0.7, by + rh * 0.9, seg(t, RING + 0.4, RING + 0.7), 11);
    }
    N.filmLook(P, N.frameOf(t), 1);
    N.project(g, S.pic, t, true);
    // type layer: place cards, sharp and steady
    N.placeCard(g, read, 'c1', 'INBOX · 9:00 AM', '받기', eo(seg(t, 0.05, 0.27)), 1 - seg(t, FLIP - 0.15, FLIP));
    N.placeCard(g, read, 'c2', 'DONE · 9:01 AM', '결과 · 128건 처리', eo(seg(t, RING - 0.1, RING + 0.12)));
  },
});
