// vintage-collage starter: turn the sheet. The collage is already laid on the table; a clipping of the incoming screen
// slides in and a typed slip names it, the camera pushes in, the clipping lifts and turns over on the table (its paper
// back shows), and it lands as the clipping of the result screen; the word arrives in ransom letters as the camera pulls back.
// The two screens are stand-ins drawn by plainScreen(): a real flow passes its own captures (loadImage in setup) to
// V.halftone and V.cutout in their place.
import { defineFlow, W, H } from '/core/flow.js';
import { mulberry } from '/core/lib.js';
import * as V from '/themes/vintage-collage/engine.js';

const { PAL, FONT, seg, clamp } = V;
const C = [880, 500];                                       // where the clipping lands (world = frame at zoom 1)
const T_IN = 0.1, T_LAND = 0.55, T_LIFT = 1.55, T_MID = 2.05, T_DOWN = 2.5;

// A stand-in for a project capture: a plain interface, marked as a placeholder, no fake photograph.
function plainScreen(kind, seed) {
  const w = 640, h = 400, c = V.canvasOf(w, h), g = c.getContext('2d'), r = mulberry(seed);
  g.fillStyle = '#F4F4F2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2B2E33'; g.fillRect(0, 0, w, 52);
  g.fillStyle = '#E8E8E6'; g.font = `bold 26px ${FONT.type}`; g.fillText('PLACEHOLDER', 20, 35);
  if (kind === 'in') {
    for (let i = 0; i < 5; i++) {
      const y = 80 + i * 62; g.fillStyle = i === 0 ? '#3A3E44' : '#9AA0A8';
      g.beginPath(); g.arc(46, y + 20, 16, 0, 7); g.fill(); g.fillRect(80, y + 6, 220 + r() * 220, 14); g.fillStyle = '#C3C7CD'; g.fillRect(80, y + 28, 120 + r() * 140, 10);
    }
  } else {
    g.fillStyle = '#3A3E44'; g.beginPath(); g.arc(120, 190, 70, 0, 7); g.fill();
    g.strokeStyle = '#F4F4F2'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(88, 192); g.lineTo(112, 218); g.lineTo(156, 162); g.stroke();
    g.fillStyle = '#3A3E44'; g.fillRect(230, 140, 330, 30); g.fillStyle = '#9AA0A8'; g.fillRect(230, 190, 240, 16);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#C3C7CD'; g.fillRect(60, 300 + i * 26, 440 - i * 90, 12); }
  }
  return c;
}

let P;
function setupPieces() {
  const clip = (kind, seed) => {
    const ht = V.halftone(plainScreen(kind, seed), { cell: 7 }), cap = V.slip('placeholder capture', { font: `20px ${FONT.type}`, paper: PAL.news, padY: 6 });
    const g = ht.getContext('2d'); g.drawImage(cap, 14, ht.height - cap.height - 12);
    return V.sprite(V.cutout(ht, { margin: 12, seed }));
  };
  const ko = `700 46px ${FONT.ko}`;
  return {
    table: V.table(W + 400, H + 300, 3),
    teal: V.sprite(V.torn('rect', 1500, 430, PAL.teal, 1, 9)),
    strip: V.sprite(V.torn('rect', 2100, 150, PAL.card, 2, 6)),
    ochre: V.sprite(V.torn('disc', 640, 640, PAL.ochre, 3, 8)),
    sun: V.sprite(V.torn('disc', 300, 300, PAL.mustard, 4, 6)),
    clipIn: clip('in', 5), clipOut: clip('out', 6),
    get: V.slip('받기', { font: ko, seed: 7 }), getBlank: V.sprite(V.slip('받기', { font: ko, seed: 7, ink: 'rgba(0,0,0,0)' })),
    work: V.slip('처리', { font: ko, seed: 8, paper: PAL.mustard }), workBlank: V.sprite(V.slip('처리', { font: ko, seed: 8, paper: PAL.mustard, ink: 'rgba(0,0,0,0)' })),
    word: V.ransom('결과', 2).map(V.sprite),
  };
}

// a typewriter slip: the blank slip lies on the table, its letters appear one cell at a time
function typedSlip(g, blank, full, x, y, r, t0, read, id, text, cam) {
  const p = V.putK(g, blank, V.slap(t0, x, y, r), t, 0); if (!p) return;
  const n = [...text].length, k = clamp(Math.floor(seg(V.stepT(tt), t0 + 0.08, t0 + 0.08 + n * 0.12) * n + 1e-6) / n);
  if (k <= 0) return;
  g.save(); g.translate(p.x, p.y); g.rotate(p.r * Math.PI / 180); g.scale(p.s, p.s);
  g.beginPath(); g.rect(-full.width / 2, -full.height / 2, full.text.x + full.text.w * k, full.height); g.clip();
  g.drawImage(full, -full.width / 2, -full.height / 2); g.restore();
  if (k >= 1) { const [sx, sy] = V.toScreen(cam, [p.x - full.width / 2 + full.text.x, p.y - full.height / 2 + full.text.y]); read(id, text, sx, sy, full.text.w * cam.z, full.text.h * cam.z); }
}
let t = 0, tt = 0;

defineFlow({
  dur: 4,
  fonts: V.FONTS,
  setup() { P = setupPieces(); },
  draw(g, time, read) {
    t = time; tt = time;
    const cam = V.camTrack([[0, 960, 540, 1], [1.25, 960, 540, 1], [2.0, 900, 510, 1.24], [2.55, 900, 510, 1.24], [3.45, 960, 548, 1.0]], t);
    V.applyCam(g, cam);
    g.drawImage(P.table, -200, -150);

    // the collage, laid before the job arrives; the sun is the last torn sheet to slide in
    V.put(g, P.teal, 1320, 230, -5);
    V.put(g, P.ochre, 250, 840, 0);
    V.putK(g, P.sun, V.slide(0, 0.4, 1640, 830, 0, 420, 160, 12), t, 4);
    V.put(g, P.strip, 960, 650, -8);

    // the clipping: slides in, lifts, turns over showing its back, lands as the result
    if (t < T_MID) {
      V.putK(g, P.clipIn, [...V.slide(T_IN, T_LAND, C[0], C[1], -3, -1400, 120, -10), [T_LIFT, C[0], C[1], -3, 0, 1, 'hold'], [T_MID, C[0], C[1] - 20, 0, 2.4, -1, 'in']], t, 1);
    } else {
      V.putK(g, P.clipOut, [[T_MID, C[0], C[1] - 20, 0, 2.4, -1], [T_DOWN, C[0], C[1], 2, 0, 1, 'back', 1.2]], t, 2);
    }

    typedSlip(g, P.getBlank, P.get, 500, 250, -4, 0.6, read, 'get', '받기', cam);
    typedSlip(g, P.workBlank, P.work, 1300, 300, 4, 1.45, read, 'work', '처리', cam);

    // the result word in ransom letters, one slip per eighth note
    const xs = [1160, 1262], ys = [770, 784], rs = [-6, 5];
    let box = null;
    P.word.forEach((S, i) => {
      const p = V.putK(g, S, V.slap(2.72 + i * 0.25, xs[i], ys[i], rs[i]), t, 30 + i); if (!p) return;
      const a = V.toScreen(cam, [p.x - S.w / 2, p.y - S.h / 2]), b = V.toScreen(cam, [p.x + S.w / 2, p.y + S.h / 2]);
      box = box ? [box[0], Math.min(box[1], a[1]), b[0], Math.max(box[3], b[1])] : [a[0], a[1], b[0], b[1]];
    });
    if (t >= 2.72 + 0.25 + 0.3 && box) read('word', '결과', box[0] + 10, box[1] + 8, box[2] - box[0] - 20, box[3] - box[1] - 16);
  },
});
