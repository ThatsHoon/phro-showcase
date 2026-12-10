import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, eo } from '/core/lib.js';
import * as N from '/themes/caption-news/engine.js';

// A job in three steps as a lit grid: three ledger panels rise one after another, each lights on its beat,
// then the caption slams the sentence across all three.
const PW = 632, GAP = 12, HIT = [0.5, 1.2, 1.9];
const STEPS = [{ text: '받기', lat: 'RECEIVE' }, { text: '처리', lat: 'PROCESS' }, { text: '결과', lat: 'RESULT' }];
const CAPTION = { a: 2.3, text: '작업 한 건, |{3단계}로 끝', sub: 'One job, done in three steps.' };

function panel(g, read, t, i) {
  const s = STEPS[i], x = i * (PW + GAP), hit = HIT[i], t0 = -0.14 + i * 0.1, k = eo(seg(t, t0, t0 + 0.28));
  if (k <= 0) return;
  const on = t >= hit, L = x + 92;
  g.save(); g.globalAlpha = clamp(k * 1.5); g.translate(0, (1 - k) * 260);
  N.ledger(g, t, 0, { slide: false, x, y: 0, w: PW, h: H, margin: false });
  N.num(g, String(i + 1), x + PW - 92, 500, 280, on ? N.C.ink : N.C.flat, 'right');
  N.text(g, s.lat, L, 296, `700 26px ${N.F.lat}`, on ? N.C.honey : N.C.grey);
  const bw = N.block(g, t, hit, s.text, L, 348, 100);
  if (k >= 1) read(`s${i}`, s.text, L, 348, bw, 140);
  // what happens in this step, as a number
  const y = 760;
  if (i === 0) { const w = N.counter(g, t, hit, hit + 0.6, 128, L, y, 120, N.C.ink); N.text(g, '건', L + w + 14, y - 6, `900 52px ${N.F.kr}`, N.C.grey); }
  if (i === 1) {
    g.fillStyle = N.C.flat; g.fillRect(L, y - 30, 504, 30);
    const kb = N.bar(g, t, hit, L, y - 30, 504, 30, { color: N.C.honey, d: 0.75 });
    N.num(g, Math.round(kb * 100) + '%', L, y - 56, 84, N.C.ink);
  }
  if (i === 2) {
    N.slam(g, t, hit + 0.12, L, y, () => { const w = N.num(g, '128', 0, 0, 120, N.C.honey); N.text(g, '건 완료', w + 14, -6, `900 52px ${N.F.kr}`, N.C.ink); });
  }
  if (!on || t < hit + 0.2) { g.fillStyle = `rgba(14,14,12,${0.4 * (1 - seg(t, hit, hit + 0.2))})`; g.fillRect(x, 0, PW, H); }
  N.lit(g, t, hit, x, 0, PW, H);
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: N.FONTS,
  draw(g, t, read) {
    N.ground(g);
    g.save(); N.camPush(g, t, 0, 4, 1, 1.02, W / 2, 470);
    for (let i = 0; i < 3; i++) panel(g, read, t, i);
    g.restore();
    N.veil(g, 'c'); N.topShade(g);
    N.bug(g, 1, '플로우', '작업 한 건', 'ONE JOB');
    N.sourceTag(g, t, 0.3, '작업 로그 · 3단계');
    N.capCard(g, read, CAPTION, t);
  },
});
