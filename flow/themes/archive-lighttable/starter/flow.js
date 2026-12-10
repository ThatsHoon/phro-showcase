// archive-lighttable starter: one capture on the light table. The loupe drops on it, inside the glass one row lights
// while the rest dims, the row's figure lifts out into a reading card. A real flow passes its own captures
// (loadImage('assets/<name>.png') in setup) in place of the stand-in screens drawn by placeholder().
import { defineFlow, say, W, H } from '/core/flow.js';
import { seg, ss, eo, eio, lerp, mulberry } from '/core/lib.js';
import * as A from '/themes/archive-lighttable/engine.js';

const FPS = 24;
const ROW0 = 236, RH = 78, PICK = 5;                 // the list's first row and row height on the capture (texture px)
const PICK_Y = ROW0 + PICK * RH;
const ROWBOX = [372, PICK_Y + 10, 1528, PICK_Y + RH - 10];
const VALUE = [1400, PICK_Y + RH / 2];

// A stand-in for a project capture: a plain interface, clearly marked as a placeholder, no fake photograph.
function placeholder(w, h, seed, kind) {
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d'), rnd = mulberry(seed);
  g.fillStyle = '#FBFBFA'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2B2E33'; g.fillRect(0, 0, w, 64);
  ['#E06C5A', '#E7B85A', '#79B26B'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(34 + i * 30, 32, 9, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = '#C9CCD1'; g.font = '500 24px "Noto Sans Mono"'; g.fillText('PLACEHOLDER CAPTURE', 150, 41);
  g.fillStyle = '#EEEFF0'; g.fillRect(0, 64, 320, h - 64);
  for (let i = 0; i < 7; i++) { g.fillStyle = i === 1 ? '#9AA0A8' : '#C9CCD1'; g.fillRect(40, 120 + i * 64, 150 + rnd() * 90, 18); }
  if (kind === 'list') {
    g.fillStyle = '#3A3E44'; g.fillRect(372, 110, 380, 34);
    g.fillStyle = '#C9CCD1'; g.fillRect(372, 160, 620, 16);
    for (let i = 0; i < 9; i++) {
      const y = ROW0 + i * RH;
      g.fillStyle = '#E3E5E8'; g.fillRect(352, y + RH - 1, w - 372, 2);
      g.fillStyle = '#A7ADB5'; g.beginPath(); g.arc(398, y + RH / 2, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#55595F'; g.fillRect(436, y + 24, 260 + rnd() * 380, 16);
      g.fillStyle = '#B4B9C0'; g.fillRect(436, y + 48, 140 + rnd() * 220, 10);
      g.fillStyle = '#3A3E44'; g.fillRect(1340, y + 26, 110, 26);
      g.fillStyle = i === PICK ? '#CFE6C8' : '#E6E8EB'; g.beginPath(); g.roundRect(1470, y + 24, 50, 30, 15); g.fill();
    }
  } else {
    g.fillStyle = '#DADDE1'; g.fillRect(360, 110, w - 400, h * 0.42);
    g.strokeStyle = '#B9BEC5'; g.lineWidth = 3; g.beginPath(); g.moveTo(360, 110); g.lineTo(w - 40, 110 + h * 0.42); g.moveTo(w - 40, 110); g.lineTo(360, 110 + h * 0.42); g.stroke();
    for (let i = 0; i < 6; i++) { g.fillStyle = i ? '#B4B9C0' : '#3A3E44'; g.fillRect(360, 150 + h * 0.42 + i * 52, (i ? 0.5 + rnd() * 0.4 : 0.35) * (w - 400), i ? 14 : 28); }
  }
  return c;
}

const CAP = { c: [0, 0], r: -2.5, k: 1, size: [1600, 1000] };
const LW = A.toW(CAP, [1180, PICK_Y + RH / 2]);
const at = (d) => [LW[0] + d[0], LW[1] + d[1]];
const cam = A.camera([
  [0.0, at([380, 180]), 0.47, 0.4],
  [1.05, at([250, 40]), 0.60, 2.5],
  [1.40, at([230, 0]), 0.62, 2.5],
  [2.15, at([175, -18]), 1.15, 2.5],
  [4.0, at([150, -18]), 1.24, 2.5],
]);
const T = { drop: 1.05, push: 1.40, light: 2.05, ring: 2.55, card: 2.75 };
const lensAt = A.loupe({
  lw: LW, R: 330, tDrop: T.drop, tLift: 4.5,
  S: [[T.push, 1.5], [2.15, 1.22], [3.0, 1.55], [4.0, 1.66]],
  C: [[T.push, LW], [2.15, A.toW(CAP, [930, PICK_Y + RH / 2])], [3.0, A.toW(CAP, [1230, PICK_Y + RH / 2])], [4.0, A.toW(CAP, [1262, PICK_Y + RH / 2])]],
  k: (t) => 0.16 - 0.1 * ss(seg(t, T.push, 2.1)),
}, cam);

defineFlow({
  dur: 4,
  fonts: ['500 30px "Noto Sans CJK KR"', '700 30px "Noto Sans CJK KR"', '400 30px "Noto Sans Mono"', '500 30px "Noto Sans Mono"'],
  setup() {
    const table = A.makeTable({
      W, H,
      panel: [-1500, -1100, 2600, 1800],
      items: [
        { img: placeholder(1200, 800, 7, 'detail'), c: [1230, 760], r: 6, k: 0.8 },
        { img: placeholder(1600, 1000, 3, 'list'), ...CAP },
      ],
    });
    return { table };
  },
  draw(g, t, read, { table }) {
    const key = Math.round(t * FPS), tq = key / FPS;      // the whole frame follows the 24 fps step
    const lens = lensAt(tq), c = lens.cam;
    const lit = eio(seg(tq, T.light, T.light + 0.45));
    A.print(g, table.draw({
      cam: c, t: tq, light: A.lightOn(tq, 0), lens,
      bands: [{ item: 1, box: ROWBOX, p: lit }],
      dim: [ss(seg(tq, T.light - 0.15, T.light + 0.35)) * 0.5, ss(seg(tq, T.light - 0.15, T.light + 0.35)) * 0.75],
    }, key));

    // the capture's tag on the table: number, word, identifier (hidden under the loupe)
    const tagA = eo(seg(tq, 0.2, 0.55)) * (1 - seg(tq, T.push + 0.2, T.push + 0.45));
    if (tagA > 0) {
      g.save(); A.lensClip(g, lens);
      const p = A.w2s(A.toW(CAP, [40, -40]), c);
      g.translate(p[0], p[1]); g.rotate(c.th + CAP.r * Math.PI / 180);
      A.font(g, 'mono', 500, 24); g.fillStyle = A.PAL.signal; g.globalAlpha = tagA; g.fillText('01', 0, 0);
      A.font(g, 'sans', 700, 34); g.fillStyle = A.PAL.ink;
      const m = g.measureText('받기');
      g.fillText('받기', 44, 0);
      if (tagA > 0.9) { const q = g.getTransform().transformPoint({ x: 44, y: -m.actualBoundingBoxAscent }); read('tag', '받기', q.x, q.y, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); }
      A.font(g, 'mono', 400, 20); g.fillStyle = 'rgba(21,23,26,0.65)'; g.fillText('CAPTURE-01 · list', 44 + m.width + 18, -2);
      g.restore();
    }

    // the loupe's readout: magnification and what it is doing
    const ra = seg(tq, T.drop + 0.05, T.drop + 0.35);
    if (ra > 0 && lens.on) {
      const ang = -2.45, r0 = lens.R * 1.34, r1 = r0 + 30;
      const a = [lens.ls[0] + Math.cos(ang) * r0, lens.ls[1] + Math.sin(ang) * r0], b = [lens.ls[0] + Math.cos(ang) * r1, lens.ls[1] + Math.sin(ang) * r1];
      g.save(); g.globalAlpha = ra;
      g.strokeStyle = A.PAL.signal; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0] - 40, b[1]); g.stroke();
      A.plate(g, b[0] - 236, b[1] - 32, 190, 64);
      g.textAlign = 'right';
      A.font(g, 'mono', 500, 30); g.fillStyle = A.PAL.signal; g.fillText('×2.5', b[0] - 60, b[1] + 11);
      A.font(g, 'sans', 700, 32); g.fillStyle = A.PAL.paper;
      say(g, read, 'proc', '처리', b[0] - 150, b[1] + 12);
      g.restore();
    }

    // inside the lens: the lit row is underlined, its figure ringed
    const ul = eo(seg(tq, T.light + 0.1, T.light + 0.55));
    g.save(); g.beginPath(); g.arc(lens.ls[0], lens.ls[1], lens.R, 0, Math.PI * 2); g.clip();
    if (ul > 0) {
      const p0 = A.int2s(A.toW(CAP, [ROWBOX[0], ROWBOX[3] + 12]), lens), p1 = A.int2s(A.toW(CAP, [ROWBOX[2], ROWBOX[3] + 12]), lens);
      A.line(g, p0, p1, ul, 3);
    }
    const rk = seg(tq, T.ring, T.ring + 0.4), pv = A.int2s(A.toW(CAP, VALUE), lens), rr = 78 * lens.S / 1.5;
    if (rk > 0) A.ring(g, pv, rr, eo(rk), 3);
    g.restore();

    // the reading lifts out to a card held still on the right
    const ck = eo(seg(tq, T.card, T.card + 0.45));
    if (ck > 0) {
      const cx = 1330, cy = 250, cw = 470, ch = 236;
      const from = [pv[0] + rr * 0.72, pv[1] - rr * 0.72];
      A.line(g, from, [cx, cy + ch - 40], ck, 2);
      if (ck > 0.3) {
        const k = eo(seg(ck, 0.3, 1));
        g.save(); A.wipe(g, cx - 4, cy - 4, cw + 8, ch + 8, k);
        A.plate(g, cx, cy, cw, ch);
        g.fillStyle = A.PAL.signal; g.fillRect(cx, cy, 3, ch);
        A.font(g, 'sans', 500, 30); g.fillStyle = A.PAL.paper;
        say(g, k >= 1 ? read : () => {}, 'res', '결과', cx + 30, cy + 54);
        A.font(g, 'mono', 400, 20); g.fillStyle = 'rgba(250,250,247,0.6)'; g.fillText('CAPTURE-01 · row 06', cx + 120, cy + 52);
        const n = Math.round(lerp(0, 128, eio(seg(tq, T.card + 0.1, T.card + 0.8))));
        A.font(g, 'mono', 500, 118); g.fillStyle = A.PAL.signal;
        const wn = g.measureText('128').width; g.fillText(String(n), cx + 26, cy + 192);
        A.font(g, 'sans', 700, 48); g.fillStyle = A.PAL.paper; g.fillText('건', cx + 40 + wn, cy + 188);
        if (k >= 1 && n === 128) read('n', '128 건', cx + 26, cy + 104, wn + 70, 92);
        g.restore();
      }
    }
  },
});
