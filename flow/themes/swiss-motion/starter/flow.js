import { defineFlow, W, H } from '/core/flow.js';
import * as S from '/themes/swiss-motion/engine.js';

S.setSignal('#E30613');

// A job in three steps. The left page holds the programme (the step's numeral, notes); the right page is the artifact.
const STEPS = [
  { at: 0.75, n: '1', text: '받기', cols: 3 },
  { at: 1.75, n: '2', text: '처리', cols: 5 },
  { at: 2.75, n: '3', text: '결과', cols: 7, signal: true },
];
const PAPER = { x: S.col(4), y: 96, w: S.span(8), h: H - 192 };
const ROW = PAPER.h / 3, MOD = PAPER.w / 8;

function programme(g, t) {
  S.caption(g, S.col(0), 36, S.span(3), [[S.col(0), '작업 한 건'], [S.col(2), '3 steps']], S.snap(t, 0.25));
  STEPS.forEach((s, i) => {
    const next = STEPS[i + 1]?.at ?? 99;
    S.numeral(g, s.n, S.col(0), H - 36, 620, S.steps(t, s.at - S.BEAT, s.at, 4), S.snap(t, next - S.BEAT, S.E8));
  });
}

function artifact(g, read, t) {
  S.paper(g, PAPER.x, PAPER.y, PAPER.w, PAPER.h, 1, { cols: 8, rows: 3, lines: S.lin(t, 0, 0.6) * 0.5 + 0.5 });
  STEPS.forEach((s, i) => {
    const y = PAPER.y + i * ROW, p = S.snap(t, s.at), w = s.cols * MOD;
    S.bar(g, PAPER.x, y + ROW - 96, PAPER.w, 96, 1, { color: S.C.pgrid });
    S.bar(g, PAPER.x, y + ROW - 96, w, 96, p, { color: s.signal ? S.C.signal : S.C.ink });
    S.font(g, 700, 92);
    S.reveal(g, read, `s${i}`, s.text, PAPER.x + 40, y + ROW - 136, S.snap(t, s.at + S.E8));
    S.font(g, 500, 19);
    S.reveal(g, null, null, `0${i + 1} / 03`, PAPER.x + PAPER.w - 110, y + 44, S.snap(t, s.at + S.E8, S.E16), 0, S.C.mute);
  });
  // the playhead: the one linear move
  const x = PAPER.x + PAPER.w * S.lin(t, 0.2, 3.55);
  S.stroke(g, x, PAPER.y - 28, x, PAPER.y + PAPER.h + 28, 1, { width: 4 });
}

defineFlow({
  dur: 4,
  fonts: ['400 30px "Liberation Sans"', '700 30px "Liberation Sans"', '500 30px "Noto Sans KR"', '700 30px "Noto Sans KR"'],
  draw(g, t, read) {
    S.page(g);
    S.columns(g, 0.35 + 0.65 * S.lin(t, 0, 0.5));
    artifact(g, read, t);
    programme(g, t);
  },
});
