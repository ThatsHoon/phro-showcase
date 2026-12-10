import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, ss, eio, back, track, mulberry } from '/core/lib.js';
import { Plates, makeCamera, project, pxPerUnit } from '/themes/satellite-briefing/engine.js';
import { C, F, text, hair, pathG, boxLine, reticle, readout, scaleBar } from '/themes/satellite-briefing/overlay.js';

// One job, one pass. The analyst locks onto the item that came in (받기), a satellite pass sweeps the locked frame
// and swaps the before capture for the after capture (처리), and only the panel that changed gets its colour back
// while the lock brackets open to frame it and the reading lands (결과).
// Material: a real flow passes two captures of the project (loadImage('assets/before.png') and 'assets/after.png' in
// setup). This starter has none, so it paints a plain stand-in interface, marked as a stand-in on its own title bar.

const PW = 1600, PH = 1000;                     // the plate, in its own pixels = ground units
const ROW = [220, 150, 660, 208];               // the item that came in
const PANEL = [720, 150, 1140, 600];            // the panel the job changes
const FRAME = [702, 132, 1158, 618];            // where the lock brackets end

function standIn(after) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d'), rnd = mulberry(after ? 11 : 11);
  const bar = (x, y, w, h, col, r = 3) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  g.fillStyle = '#15181d'; g.fillRect(0, 0, PW, PH);
  g.fillStyle = '#23272e'; g.fillRect(0, 0, PW, 48);
  ['#4a4f58', '#4a4f58', '#4a4f58'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(24 + i * 22, 24, 6, 0, 7); g.fill(); });
  g.fillStyle = '#7d848f'; g.font = '500 18px "DejaVu Sans Mono"'; g.fillText('STAND-IN SCREEN · A FLOW PASSES ITS OWN CAPTURES', 110, 30);
  g.fillStyle = '#1b1f25'; g.fillRect(0, 48, 190, PH - 48);
  for (let i = 0; i < 9; i++) bar(26, 90 + i * 46, 90 + rnd() * 50, 12, i === 2 ? '#3d6fd8' : '#3a3f48');
  bar(220, 66, 180, 18, '#5a606b');
  for (let i = 0; i < 10; i++) {
    const y = 150 + i * 70, isNew = i === 0;
    bar(220, y, 440, 58, '#20242b', 6);
    if (isNew && !after) bar(220, y, 6, 58, '#4f86ff', 2);
    g.fillStyle = isNew && !after ? '#4f86ff' : '#3fbf7f'; g.beginPath(); g.arc(250, y + 29, 9, 0, 7); g.fill();
    bar(274, y + 15, 150 + rnd() * 130, 11, '#5a606b');
    bar(274, y + 34, 90 + rnd() * 90, 9, '#3a3f48');
    bar(586, y + 20, 56, 18, isNew && !after ? '#2a3d66' : '#1f4a35', 9);
  }
  bar(720, 150, 420, 450, '#20242b', 8);
  if (!after) {
    g.strokeStyle = '#3a3f48'; g.setLineDash([10, 8]); g.lineWidth = 2; g.strokeRect(750, 180, 360, 390); g.setLineDash([]);
    g.strokeStyle = '#5a606b'; g.lineWidth = 6; g.beginPath(); g.arc(930, 375, 34, 0.3, 4.8); g.stroke();
  } else {
    g.fillStyle = '#e8ecf2'; g.font = '700 96px "DejaVu Sans"'; g.fillText('128', 750, 270);
    bar(750, 292, 160, 12, '#5a606b');
    const hs = [70, 110, 90, 150, 130, 190, 170, 230];
    hs.forEach((h, i) => bar(752 + i * 46, 570 - h, 30, h, i === 7 ? '#3fbf7f' : '#4f86ff', 3));
  }
  bar(720, 630, 420, 278, '#20242b', 8);
  for (let i = 0; i < 9; i++) bar(744, 656 + i * 27, 120 + rnd() * 240, 9, '#3a3f48');
  for (let k = 0; k < 4; k++) {
    const y = 150 + k * 192;
    bar(1180, y, 400, 172, '#1b1f25', 8);
    bar(1204, y + 24, 140, 14, '#4a4f58');
    for (let i = 0; i < 3; i++) bar(1204, y + 62 + i * 30, 200 + rnd() * 140, 9, '#33373f');
    bar(1500, y + 22, 52, 22, k === 1 ? '#2a3d66' : '#2b2f36', 11);
  }
  return c;
}

// the camera: an oblique look across the whole screen, a dive to a locked nadir frame, then a slow creep
const cam = track([
  [0.0, [800, 560, Math.log(2150), 44, -16]],
  [0.7, [796, 540, Math.log(2000), 41, -13]],
  [1.35, [826, 490, Math.log(1760), 18, -4]],
  [1.9, [850, 428, Math.log(1560), 0, 0]],
  [4.0, [858, 422, Math.log(1480), 0, 1.4]],
]);
const scanY = (t) => -80 + 1160 * eio(seg(t, 1.95, 3.0));
// the searching reticle visits two places before it locks on the row
const SEARCH = [[1160, 700, 1400, 760], [300, 560, 600, 620], ROW];
const lerpBox = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

let plates, glc, lastT = null;

defineFlow({
  dur: 4,
  fonts: ['500 32px "Noto Sans CJK KR"', '700 44px "Noto Sans CJK KR"', '300 112px "Ubuntu Sans"', '400 22px "DejaVu Sans Mono"', '700 96px "DejaVu Sans"'],
  setup() {
    glc = document.createElement('canvas'); glc.width = Math.round(W * 2 / 3); glc.height = Math.round(H * 2 / 3);
    plates = new Plates(glc);
    plates.upload('before', standIn(false));
    plates.upload('after', standIn(true));
  },
  draw(g, t, read) {
    const [cx, cy, ld, tilt, heading] = cam(t);
    const cm = makeCamera({ x: cx, y: cy, d: Math.exp(ld), tilt, heading }, W, H);
    const sy = scanY(t), col = ss(seg(t, 2.55, 3.15));
    // the picture depends on t alone; the check renders each t more than once, so the last one is kept
    if (t !== lastT) {
      plates.draw({
        cam: cm, grey: 0.3 + 0.7 * ss(seg(t, 0.5, 1.7)), levels: [0.02, 0.42], contrast: 1.1,
        base: { a: 'before', b: 'after', box: [0, 0, PW, PH], scan: sy, dir: 1, glow: seg(t, 1.9, 2.0) * (1 - seg(t, 3.0, 3.3)) },
        colour: { box: PANEL, a: col },
      });
      lastT = t;
    }
    g.imageSmoothingQuality = 'high';
    g.drawImage(glc, 0, 0, W, H);

    // after the pass, the ground outside the framed result dims so the reading stands clear
    const dimA = 0.32 * ss(seg(t, 2.8, 3.3));
    if (dimA > 0) {
      const P = [[FRAME[0], FRAME[1]], [FRAME[2], FRAME[1]], [FRAME[2], FRAME[3]], [FRAME[0], FRAME[3]]].map(([x, y]) => project(cm, x, y));
      g.save(); g.fillStyle = `rgba(3,6,8,${dimA})`; g.beginPath(); g.rect(0, 0, W, H);
      P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill('evenodd'); g.restore();
    }

    // the reticle: searching, a lock with overshoot, then it opens out to frame what changed
    let box, lockA = 1;
    if (t < 0.62) {
      const u = t / 0.62, i = Math.min(1, Math.floor(u * 2)), v = eio(clamp(u * 2 - i));
      box = lerpBox(SEARCH[i], SEARCH[i + 1], v); lockA = 0.7;
    } else if (t < 2.75) {
      const k = back(seg(t, 0.62, 0.8), 2.4), pad = 26 - 16 * k;
      box = [ROW[0] - pad, ROW[1] - pad, ROW[2] + pad, ROW[3] + pad];
    } else box = lerpBox(ROW, FRAME, back(seg(t, 2.75, 3.2), 1.4));
    reticle(g, cm, box, { pad: 6, len: 22, alpha: lockA, w: 1.8 });

    // 받기: the item that came in, labelled on the ground above its row
    const a1 = seg(t, 0.68, 0.86);
    if (a1 > 0) {
      const [lx, ly] = project(cm, ROW[0] + 6, ROW[1] - 26);
      text(g, '받기', lx, ly, { font: F.kr(700, 44), alpha: a1, read, id: 'take' });
    }

    // the outline of the panel prints behind the pass
    if (t > 1.95) hair(g, () => pathG(g, cm, boxLine(PANEL, 40), { keep: (x, y) => y < sy }), { w: 1.6, alpha: 0.9 });

    // 처리: a tick that rides the scan front on the left edge, then collapses into it
    const a2 = seg(t, 1.75, 1.85), out2 = seg(t, 3.15, 3.3);
    if (a2 > 0 && out2 < 1) {
      const fy = clamp(project(cm, 300, sy)[1], 170, 990);
      hair(g, () => { g.moveTo(24, fy); g.lineTo(64, fy); }, { w: 2, alpha: a2 });
      g.save(); g.beginPath(); g.rect(70, fy - 40, 140 * (1 - out2), 80); g.clip();
      text(g, '처리', 74, fy + 15, { font: F.kr(700, 44), alpha: a2, read: out2 > 0 ? null : read, id: 'pass' });
      g.restore();
    }

    // 결과: the reading in the right third, rolling while dim, bright and a little popped when it lands
    const a3 = seg(t, 2.8, 2.95), roll = seg(t, 2.85, 3.35);
    if (a3 > 0) {
      const [rx] = project(cm, 1176, 300), [, ry] = project(cm, 1176, 340);
      const pop = 1 + 0.06 * Math.sin(Math.PI * seg(t, 3.35, 3.55));
      readout(g, rx + 28, ry, { label: '결과', value: String(Math.round(128 * ss(roll))), rep: '128', size: Math.round(120 * pop), alpha: a3, dim: roll < 1 ? 0.6 : 1, read, id: 'result' });
      text(g, 'COUNTED ON CAPTURE B', rx + 30, ry + 60, { font: F.pm(400, 20), col: C.inkDim, alpha: a3, halo: 4 });
    }

    // instruments: fixed in the corners
    const ir = { font: F.pm(400, 22), align: 'right', halo: 5 };
    text(g, `CAPTURE A → B   ×${pxPerUnit(cm).toFixed(2)}`, W - 72, 64, { ...ir, alpha: 0.9 });
    text(g, t < 1.95 ? 'A  BEFORE' : sy < PH ? 'PASS  A → B' : 'B  AFTER', W - 72, 94, { ...ir, col: C.inkDim });
    scaleBar(g, 72, H - 64, pxPerUnit(cm), { maxPx: 240 });
  },
});
