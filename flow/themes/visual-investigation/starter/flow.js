// visual-investigation starter: hard sync point. One job on one clock: the capture, the log and the load chart run
// under a red playhead; the log cuts in when its first line exists, the chart marks 받기 and grows the 처리 band.
// At the turn the clock stops on the instant the result is written: the capture freezes with a white flash, a red
// circle and a loupe take the result, its log line is highlighted, and red links from all three sources converge
// on that one second, each confirmed by a badge.
// The screen is a stand-in drawn by screen(): a real flow passes its own captures (loadImage in setup) to I.cover,
// its own log lines to I.docCard and its own measured series to I.chart.
import { defineFlow } from '/core/flow.js';
import { mulberry } from '/core/lib.js';
import * as I from '/themes/visual-investigation/engine.js';

const { C, seg, clamp } = I;
const EV_IN = 0.31, EV_START = 0.6, EV_OUT = 1.84;      // event clock: received, worker started, result written
const T_SYNC = 2.2, RATE = EV_OUT / T_SYNC;             // the film time of the sync point; event seconds per film second
const ev = (t) => Math.min(t, T_SYNC) * RATE;
const atT = (e) => e / RATE;                            // film time of an event second
const CAP = { X: 60, Y: 110, w: 1040, h: 585 };
const LOG = ['14:02:07.31  job.received  #4471', '14:02:07.60  worker.start', '14:02:08.84  result.written  ok'];
const LOG_EV = [EV_IN, EV_START, EV_OUT];
const rnd = mulberry(9), SERIES = Array.from({ length: 49 }, (_, i) => {
  const s = i * 0.05, busy = clamp((s - EV_START) / 0.25) * (1 - clamp((s - EV_OUT) / 0.15));
  return [s, 0.14 + 0.06 * rnd() + 0.6 * busy];
});

// A stand-in for a project capture at twice the panel size: a plain interface, marked as a placeholder.
const SRC = document.createElement('canvas'); SRC.width = 2080; SRC.height = 1170;
function screen(e) {
  const g = SRC.getContext('2d');
  g.save();   // the stand-in canvas lives across frames: keep its state from leaking into the next one
  g.fillStyle = '#F2F2F0'; g.fillRect(0, 0, 2080, 1170);
  g.fillStyle = '#2B2E33'; g.fillRect(0, 0, 2080, 100);
  g.fillStyle = '#9AA0A8'; g.font = `40px "DejaVu Sans Mono"`; g.textBaseline = 'middle'; g.fillText('PLACEHOLDER CAPTURE', 60, 52);
  const slot = (x, y, w, h) => { g.save(); g.setLineDash([18, 14]); g.strokeStyle = '#B9BEC5'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.restore(); };
  slot(120, 220, 880, 300); slot(1160, 220, 800, 420);
  if (e >= EV_IN) {
    g.fillStyle = '#FFFFFF'; g.fillRect(120, 220, 880, 300);
    g.fillStyle = '#3A3E44'; g.beginPath(); g.arc(220, 330, 50, 0, 7); g.fill();
    g.fillRect(310, 300, 420, 28); g.fillStyle = '#9AA0A8'; g.fillRect(310, 350, 300, 18);
    g.fillStyle = '#DADDE1'; g.fillRect(180, 440, 760, 26);
    g.fillStyle = '#55595F'; g.fillRect(180, 440, 760 * clamp((e - EV_START) / (EV_OUT - EV_START)), 26);
  }
  if (e >= EV_OUT) {
    g.fillStyle = '#FFFFFF'; g.fillRect(1160, 220, 800, 420);
    g.fillStyle = '#3A3E44'; g.beginPath(); g.arc(1280, 360, 60, 0, 7); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(1252, 362); g.lineTo(1274, 386); g.lineTo(1312, 336); g.stroke();
    g.fillStyle = '#3A3E44'; g.fillRect(1380, 330, 420, 30); g.fillStyle = '#9AA0A8'; g.fillRect(1380, 380, 300, 18);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#C9CCD1'; g.fillRect(1220, 480 + i * 40, 640 - i * 120, 16); }
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = '#D5D8DC'; g.fillRect(120, 640 + i * 110, 1840 - i * 260, 40); }
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: I.FONTS,
  setup() { I.makeGrain(); },
  draw(g, t, read) {
    const e = ev(t), frozen = t >= T_SYNC, frame = Math.floor(Math.min(t, T_SYNC) * I.FPS);
    I.ground(g);
    I.txt(g, '결과는 언제 남았나', 1160, 168, { s: 44, w: 700, id: 'head' }, read);

    // evidence 1: the capture, live until the sync point, then frozen
    screen(e);
    I.tag(g, '화면 · capture', CAP.X, CAP.Y - 14);
    const map = I.cover(g, SRC, CAP.X, CAP.Y, CAP.w, CAP.h, { frame });
    I.flashRect(g, t, T_SYNC, CAP.X, CAP.Y, CAP.w, CAP.h);
    const [cx, cy] = map(1280, 360);
    I.ring(g, cx, cy, 70, seg(t, T_SYNC + 0.05, T_SYNC + 0.55), '결과 화면', { id: 'ring', read, size: 32 });
    I.loupe(g, SRC, 1080, 250, 400, 220, 100, 440, 400, 220, seg(t, T_SYNC + 0.4, T_SYNC + 0.7), { frame });

    // evidence 2: the log, on screen from the moment its first line exists
    const logIn = atT(EV_IN);
    let boxes = null;
    if (t >= logIn) {
      I.tag(g, '로그 · transcription', 1160, 214, { a: I.cutIn(t, logIn) });
      boxes = I.docCard(g, 1160, 226, 700, LOG, LOG_EV.map((x) => seg(t, atT(x), atT(x) + 0.25)));
      I.flashRect(g, t, logIn, 1160, 226, 700, 172);
      I.highlight(g, boxes[2].x, boxes[2].y, boxes[2].w, boxes[2].h, seg(t, T_SYNC + 0.5, T_SYNC + 0.8));
    }

    // the clock, read in the picture
    I.readout(g, e, 1160, 560, { size: 110, frozen });

    // evidence 3: the load chart under the playhead
    I.tag(g, '지표 · load', 60, 716);
    const ax = I.chart(g, { X: 60, Y: 730, w: 1800, h: 230, t0: 0, t1: 2.4, step: 0.2, series: SERIES, upTo: e, now: frozen ? null : e });
    const bx0 = ax(EV_START), bx1 = ax(Math.min(e, EV_OUT));
    if (e > EV_START) { g.save(); g.globalAlpha = 0.55; I.fill(g, bx0, ax.top + 1, bx1 - bx0, ax.base - ax.top - 1, C.line); g.restore(); }
    if (e >= EV_START + 0.12) I.txt(g, '처리', bx0 + 14, ax.top + 44, { s: 32, w: 700, id: 'work' }, read);
    if (e >= EV_IN) {
      const px = ax(EV_IN); I.hair(g, px, ax.top + 60, px, ax.base, C.text, 1.5);
      g.fillStyle = C.text; g.beginPath(); g.arc(px, ax.base, 5, 0, 7); g.fill();
      I.txt(g, '받기', px - 12, ax.top + 44, { s: 32, w: 700, al: 'right', id: 'get' }, read);
    }
    const sx = ax(EV_OUT);
    if (frozen) I.hair(g, sx, ax.top, sx, ax.base, C.acc, 2, [8, 6]);

    // the sources meet: red links converge on the one second, each confirmed by a badge
    if (frozen && boxes) {
      const lineL = [boxes[2].x, boxes[2].y + boxes[2].h / 2], pin = [sx, ax.top];
      I.link(g, [cx + 50, cy + 50], lineL, seg(t, T_SYNC + 0.7, T_SYNC + 1.2));
      I.link(g, [cx + 30, cy + 64], pin, seg(t, T_SYNC + 0.8, T_SYNC + 1.3));
      I.badge(g, cx - 70, cy + 70, t, T_SYNC + 1.05);
      I.badge(g, boxes[2].x + boxes[2].w + 26, lineL[1], t, T_SYNC + 1.17);
      I.badge(g, sx + 28, ax.top + 26, t, T_SYNC + 1.29);
    }
  },
});
