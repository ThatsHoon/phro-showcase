import { defineFlow, W, H } from '/core/flow.js';
import * as D from '/themes/halftone-dossier/engine.js';

// One job read out as a case file: a request lands on the desk as an exhibit (받기), its three pieces of evidence are
// ticked while the dots crowd the edges (처리), then silence and the stamp slams (결과) and the dots bloom.
const { C } = D;
const T = { sheet: 0.1, cap: 1.35, ticks: [1.45, 1.75, 2.05], stamp: 2.45 };
const CHIP = [[0, '받기', '접수'], [1.25, '처리', '심사'], [T.stamp, '결과', '판정']];
const SX = 1230, SY = 600, SW = 520, SH = 640;

function sheet(g, t) {
  const p = D.seg(t, T.sheet, T.sheet + 0.45), y = D.lerp(1350, SY, D.E.back(p)), rot = (-3 + (1 - p) * 18) * Math.PI / 180;
  g.save(); g.translate(SX, y); g.rotate(rot);
  g.globalAlpha = 0.25; g.fillStyle = C.navy; g.beginPath(); g.roundRect(-SW / 2 + 12, -SH / 2 + 12, SW, SH, 8); g.fill(); g.globalAlpha = 1;
  const card = new Path2D(); card.roundRect(-SW / 2, -SH / 2, SW, SH, 8); D.outline(g, card, C.card, 6);
  // the exhibit picture: a flat yellow box overprinted with blue dots lit from above, an envelope in navy outline
  g.save(); g.beginPath(); g.rect(-SW / 2 + 36, -SH / 2 + 90, SW - 72, 220); g.clip();
  g.fillStyle = C.yellow; g.fillRect(-SW / 2 + 36, -SH / 2 + 90, SW - 72, 220);
  g.globalCompositeOperation = 'multiply';
  D.halftone(g, { x0: -SW / 2 + 36, y0: -SH / 2 + 90, w: SW - 72, h: 220, step: 20, angle: 20, color: C.blue, f: (px, py) => 0.15 + 0.7 * D.clamp((py + SH / 2 - 90) / 220), maxK: 0.62 });
  g.restore();
  const env = new Path2D(); env.roundRect(-110, -SH / 2 + 140, 220, 130, 10); D.outline(g, env, C.cream, 6);
  g.beginPath(); g.moveTo(-104, -SH / 2 + 148); g.lineTo(0, -SH / 2 + 220); g.lineTo(104, -SH / 2 + 148); g.stroke();
  D.text(g, null, null, 'REQ-0412', -SW / 2 + 36, -SH / 2 + 64, { size: 32, family: D.F.mono, weight: 800 });
  // three counts, each ticked in turn
  T.ticks.forEach((tt, i) => {
    const ry = -SH / 2 + 370 + i * 82, k = D.pop(t, tt, 0.3);
    g.lineWidth = 5; g.strokeStyle = C.navy; g.fillStyle = k > 0 ? C.yellow : C.card;
    g.beginPath(); g.roundRect(-SW / 2 + 40, ry, 48, 48, 6); g.fill(); g.stroke();
    g.fillStyle = 'rgba(29,35,64,0.18)'; g.beginPath(); g.roundRect(-SW / 2 + 112, ry + 12, [300, 250, 330][i], 24, 6); g.fill();
    if (k > 0) {
      g.save(); g.translate(-SW / 2 + 64, ry + 24); g.scale(k, k);
      g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.navy;
      g.beginPath(); g.moveTo(-14, 0); g.lineTo(-3, 13); g.lineTo(20, -16); g.stroke(); g.restore();
    }
  });
  g.fillStyle = C.red; g.lineWidth = 5; g.strokeStyle = C.navy; g.beginPath(); g.arc(0, -SH / 2, 16, 0, 7); g.fill(); g.stroke();
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: D.FONTS,
  setup() { return { paper: D.paper(), seal: D.stamp('승인', { size: 170 }) }; },
  draw(g, t, read, { paper, seal }) {
    D.camera(g, t, [[T.stamp, 22, 0.42], [T.sheet + 0.45, 6, 0.2]], { groove: t < 2.2 || t > T.stamp + 0.5 });
    g.fillStyle = C.paper; g.fillRect(-40, -40, W + 80, H + 80);
    // dots crowd the edges while the file is examined, then relax; a pink bloom opens from the stamp
    const tension = D.E.io(D.seg(t, 1.2, T.stamp)) * (1 - D.E.out(D.seg(t, T.stamp, T.stamp + 0.8)));
    g.globalCompositeOperation = 'multiply';
    D.halftone(g, { color: C.blue, step: 24, angle: 20, f: D.edge(D.lerp(1050, 720, tension), 1.4), maxK: 0.64 });
    if (t > T.stamp) D.halftone(g, { color: C.pink, step: 22, angle: 70, f: D.radial(1300, 730, 820 * D.E.out(D.seg(t, T.stamp, T.stamp + 1.0)), 1.1), maxK: 0.62 });
    g.globalCompositeOperation = 'source-over';
    D.numeral(g, '01', 1500, 1110, 470, { fill: '#FFD3DF', dots: C.pink, angle: 45 });

    D.chars(g, read, 'head', '요청 한 건', t, 0.05, { x: 120, y: 330, size: 140 });
    D.text(g, null, null, 'EXHIBIT 01 · INCOMING', 126, 400, { size: 28, family: D.F.mono, weight: 800, fill: C.navy, alpha: D.seg(t, 0.5, 0.7) });
    sheet(g, t);
    D.slam(g, read, 'stamp', seal, t, T.stamp, SX + 70, SY + 130, -10);
    D.caption(g, read, 'cap', [['증거 3건, '], ['모두 확인', C.yellow]], t, T.cap, { x: 560, y: 900 });

    const ch = CHIP.filter(([t0]) => t >= t0).at(-1);
    D.hud(g, read, t, { caseNo: 'CASE No.2026-JOB-0412', section: ch[1], title: ch[2], date: '2026.12', sectionId: 'sec', titleId: 'title' });

    D.flash(g, t, T.stamp, 0.12, 0.5);
    D.finish(g, paper, t);
  },
});
