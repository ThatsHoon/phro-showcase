import { defineFlow, W, H } from '/core/flow.js';
import { seg, eo, lerp } from '/core/lib.js';
import * as N from '/themes/news-package/engine.js';

// A job in three steps, told as a bulletin: the rundown lists the three steps, then each row is ticked off
// while the split-flap counter turns and the strap's tab names the step on air. The last tick gets the stamp.
const NAME = 'FLOW';
const STEPS = [
  { n: '01', head: '받기', sub: 'RECEIVE', inAt: 0.35, doneAt: 1.75 },
  { n: '02', head: '처리', sub: 'PROCESS', inAt: 0.75, doneAt: 2.3 },
  { n: '03', head: '결과', sub: 'RESULT', inAt: 1.15, doneAt: 2.85 },
];
const TABS = [[0, 'RUNDOWN'], [1.45, '01 RECEIVE'], [1.95, '02 PROCESS'], [2.5, '03 RESULT'], [3.05, 'DONE']];
const X0 = 800, RH = 140, PITCH = 172, Y0 = 232, STAMP = 3.05;

// before the wipe: the sting's last frame, the plate large in the middle of the studio
function sting(g, t) {
  N.studioBg(g, t);
  N.plate(g, W / 2, 450, 1, NAME, seg(t, -0.1, 0.25));
}

function rundown(g, t, read) {
  N.studioBg(g, t);
  // left column: the programme and the counter
  const x = 120;
  N.tab(g, x, 250, '오늘의 작업', 'RUNDOWN', eo(seg(t, -0.2, 0.1)));
  const done = STEPS.filter((s) => t >= s.doneAt).length, last = STEPS[Math.max(0, done - 1)].doneAt;
  N.flipTile(g, x, 340, 190, 200, done ? String(done - 1) : null, String(done), last, t, N.F.n8(170), done === 3 ? N.C.accent : N.C.white);
  N.text(g, '/', x + 232, 492, N.F.n8(150), N.C.grey2, 'center');
  N.flipTile(g, x + 274, 340, 190, 200, null, '3', 0, t, N.F.n8(170), N.C.white);
  N.text(g, 'STEPS DONE', x, 596, N.F.n8(40), N.C.accent, 'left', 4);
  N.text(g, 'ONE JOB · 4 SEC', x, 640, N.F.mono(22), N.C.gold, 'left', 3);
  // right column: the rows flip in on the beat, then are ticked one by one
  const zoom = lerp(1.0, 1.02, seg(t, 0, 4));
  g.save(); g.translate(X0 + 512, 480); g.scale(zoom, zoom); g.translate(-X0 - 512, -480);
  STEPS.forEach((s, i) => {
    const y = Y0 + i * PITCH, on = STEPS[i - 1]?.doneAt ?? 1.45;
    N.row(g, X0, y, {
      n: s.n, head: s.head, sub: s.sub, date: `STEP ${s.n}`, h: RH, read, id: `s${i}`,
      k: seg(t, s.inAt, s.inAt + 0.3), sweep: seg(t, s.inAt + 0.05, s.inAt + 0.45),
      tick: seg(t, s.doneAt, s.doneAt + 0.22), hl: t < s.doneAt ? seg(t, on, on + 0.22) : 0,
    });
  });
  g.restore();
  N.stamp(g, 1560, 792, null, 'DONE', seg(t, STAMP, STAMP + 0.18), seg(t, STAMP + 0.05, STAMP + 0.5), { rot: -0.12, read, id: 'done' });
  // the package: strap, source line
  let cur = TABS[0]; for (const tb of TABS) if (t >= tb[0]) cur = tb;
  N.strap(g, { tab: [null, cur[1]], head: '작업 한 건', sub: 'ONE JOB, THREE STEPS, START TO FINISH', end: NAME, flash: cur[0] > 0 ? 1 - seg(t, cur[0], cur[0] + 0.2) : 0, read, id: 'strap' });
  N.source(g, 'SOURCE: FLOW STARTER');
}

defineFlow({
  dur: 4,
  fonts: N.FONTS,
  draw(g, t, read) {
    // the band is already crossing at frame 0; the rundown enters under it
    if (t < 0.3) N.wipe(g, seg(t, -0.12, 0.3), () => sting(g, t), () => rundown(g, t, read));
    else rundown(g, t, read);
    N.bug(g, NAME, 'JOB NEWS');
  },
});
