// telestrator starter: freeze-in-play on a screen recording. The capture plays live while a new job drops into the
// list; at the turn the picture freezes (flash, punch, grey-down), a ring takes the job, a dashed marker shows where it
// is going and the label names the step; then it plays on at 0.7x, the job flies along the line as a comet, the result
// lands, the score bar flips and the frame-counted stopwatch locks yellow.
// The screen here is a stand-in drawn by screen(): a real flow passes its own captured frames (loadImage in setup,
// then T.footage(g, frames, s * FPS) in place of screen(g, s)).
import { defineFlow, W, H } from '/core/flow.js';
import { mulberry } from '/core/lib.js';
import * as T from '/themes/telestrator/engine.js';

const { COL, seg, eo, back, lerp, clamp } = T;
const FPS = 30;
const LIVE_END = 1.9, FZ_END = 2.7, SLOW = 0.7;           // film times: live play, freeze, slow play on
const S_IN = 0.35, S_DONE = 2.05, S_OUT = 2.2;            // source times: job received, processing done, result shown
const ROW0 = 230, RH = 96, LX = 320, LW = 760;            // the list on the capture
const SLOT = { x: 1180, y: 300, w: 620, h: 300 };         // the result slot on the capture
const NEW_Y = ROW0 + RH / 2;
const PATH = T.wob(T.bez([LX + LW - 20, NEW_Y], [1150, 200], [SLOT.x - 24, SLOT.y + SLOT.h / 2 - 20]), 3, 11);

// source time of the capture at film time t: live at 1x, held in the freeze, then slow motion
const src = (t) => (t < LIVE_END ? t : t < FZ_END ? LIVE_END : LIVE_END + (t - FZ_END) * SLOW);

const rnd = mulberry(5), BARS = Array.from({ length: 9 }, () => [220 + rnd() * 260, 120 + rnd() * 160]);

// A stand-in for a project capture: a plain interface, marked as a placeholder, no fake photograph.
function screen(g, s) {
  g.fillStyle = '#F3F4F6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2B2E33'; g.fillRect(0, 0, W, 64);
  ['#E06C5A', '#E7B85A', '#79B26B'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(34 + i * 30, 32, 9, 0, 7); g.fill(); });
  g.fillStyle = '#8D939B'; g.font = `22px ${T.FONT.mono}`; g.textBaseline = 'middle'; g.fillText('PLACEHOLDER CAPTURE', 150, 33);
  g.fillStyle = '#E3E5E8'; g.fillRect(0, 64, 260, H - 64);
  for (let i = 0; i < 7; i++) { g.fillStyle = i === 1 ? '#8D939B' : '#C3C7CD'; g.fillRect(40, 130 + i * 62, 110 + BARS[i][1] * 0.4, 16); }
  g.fillStyle = '#3A3E44'; g.fillRect(LX, 140, 300, 34);
  // the list: rows shift down as the new job drops in at the top
  const drop = eo(seg(s, S_IN, S_IN + 0.25));
  g.save(); g.beginPath(); g.rect(LX - 20, ROW0, LW + 40, H - ROW0 - 60); g.clip();
  for (let i = -1; i < 7; i++) {
    const y = ROW0 + (i + drop) * RH, fresh = i === -1;
    if (fresh && drop <= 0) continue;
    g.fillStyle = '#FFFFFF'; g.fillRect(LX, y + 8, LW, RH - 16);
    g.fillStyle = fresh ? '#4D78C8' : '#A7ADB5'; g.beginPath(); g.arc(LX + 44, y + RH / 2, 18, 0, 7); g.fill();
    const [b1, b2] = BARS[i + 1];
    g.fillStyle = '#55595F'; g.fillRect(LX + 84, y + 30, b1, 14); g.fillStyle = '#B4B9C0'; g.fillRect(LX + 84, y + 54, b2, 10);
    // status: old rows are done (green), the new one shows its progress
    if (fresh) {
      const p = seg(s, S_IN + 0.3, S_DONE);
      g.fillStyle = '#E3E5E8'; g.fillRect(LX + 520, y + RH / 2 - 8, 200, 16);
      g.fillStyle = p >= 1 ? '#5FA463' : '#4D78C8'; g.fillRect(LX + 520, y + RH / 2 - 8, 200 * p, 16);
    } else { g.fillStyle = '#CFE6C8'; g.beginPath(); g.roundRect(LX + 640, y + RH / 2 - 15, 80, 30, 15); g.fill(); }
  }
  g.restore();
  // the result slot: empty until the result is shown, then a card pops in
  g.fillStyle = '#3A3E44'; g.fillRect(SLOT.x, 140, 240, 34);
  g.save(); g.setLineDash([12, 10]); g.strokeStyle = '#B4B9C0'; g.lineWidth = 3; g.strokeRect(SLOT.x, SLOT.y, SLOT.w, SLOT.h); g.restore();
  const pop = s < S_OUT ? 0 : back(seg(s, S_OUT, S_OUT + 0.12), 2);
  if (pop > 0) {
    g.save(); g.translate(SLOT.x + SLOT.w / 2, SLOT.y + SLOT.h / 2); g.scale(pop, pop);
    g.fillStyle = '#FFFFFF'; g.fillRect(-SLOT.w / 2 + 10, -SLOT.h / 2 + 10, SLOT.w - 20, SLOT.h - 20);
    g.fillStyle = '#5FA463'; g.beginPath(); g.arc(-SLOT.w / 2 + 90, -40, 44, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-SLOT.w / 2 + 70, -40); g.lineTo(-SLOT.w / 2 + 86, -24); g.lineTo(-SLOT.w / 2 + 112, -58); g.stroke();
    g.fillStyle = '#3A3E44'; g.fillRect(-SLOT.w / 2 + 160, -70, 300, 26); g.fillStyle = '#B4B9C0'; g.fillRect(-SLOT.w / 2 + 160, -28, 220, 14);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#D5D8DC'; g.fillRect(-SLOT.w / 2 + 50, 40 + i * 30, 380 + i * 40 - i * i * 50, 12); }
    g.restore();
  }
  g.fillStyle = '#E3E5E8'; g.fillRect(SLOT.x, SLOT.y + SLOT.h + 40, SLOT.w, 220);
}

defineFlow({
  dur: 4,
  fonts: T.FONTS,
  draw(g, t, read) {
    const s = src(t), frozen = t >= LIVE_END, ft = t - LIVE_END;
    const view = T.freezeView(t, LIVE_END, { cx: 1060, cy: 400, creep: 1.6 });
    const grey = view.freeze * (1 - seg(t, FZ_END, FZ_END + 0.3) * 0.6);

    // the picture and every mark that sits on it share the punch transform
    g.save(); view.apply(g);
    screen(g, s);
    T.grade(g, grey);
    if (frozen) {
      T.spot(g, 1060, 400, 900, 300, eo(seg(ft, 0, 0.3)));
      T.ring(g, LX + LW / 2, NEW_Y, LW / 2 + 30, COL.ink, seg(ft, 0.1, 0.4), t, { ry: 64 });
      T.marker(g, PATH, eo(seg(ft, 0.3, 0.75)), COL.ink, 10, { arrow: true, dash: [26, 18] });
      // play on: the job travels the line as a comet, the result gets its own ring
      const u = seg(s, S_DONE, S_OUT);
      if (u > 0 && u < 1) T.comet(g, T.partial(PATH, u).slice(-10), COL.ink, 18);
      T.ring(g, SLOT.x + SLOT.w / 2, SLOT.y + SLOT.h / 2, SLOT.w / 2 - 10, COL.ink, seg(s, S_OUT, S_OUT + 0.2), t, { ry: SLOT.h / 2 });
    }
    g.restore();
    T.flash(g, t, LIVE_END, 0.1, 0.55);

    // cards are placed through the view, so they stay with what they name
    if (frozen) {
      const [lx, ly] = view.map([LX + 260, NEW_Y + 120]);
      T.tag(g, read, 'step', lx, ly, '처리 중', 'PROCESSING', COL.ink, seg(ft, 0.55, 0.85));
      const [rx, ry] = view.map([SLOT.x + 40, SLOT.y + SLOT.h + 70]);
      T.tag(g, read, 'done', rx, ry, '완료', 'RESULT IN', COL.ink, seg(s, S_OUT + 0.06, S_OUT + 0.24));
      const hold = s >= S_OUT;
      T.stopwatch(g, 40, 104, (Math.min(s, S_OUT) - S_IN), { k: eo(seg(ft, 0.15, 0.4)), hold });
      T.clock(g, s, FPS, t < FZ_END ? 'freeze' : 'slow');
    }

    // packaging, present from frame 0
    T.bug(g, frozen ? 'ana' : 'live');
    T.scoreBar(g, { left: '받기', right: '결과', a: 1, b: 1, fa: seg(s, S_IN, S_IN + 0.5), fb: seg(s, S_OUT, S_OUT + 0.5), time: `${Math.min(s, S_OUT).toFixed(1)}s`, read });
  },
});
