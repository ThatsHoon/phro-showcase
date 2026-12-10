import { defineFlow, W, H } from '/core/flow.js';
import { eio, seg, lerp } from '/core/lib.js';
import { zigzag, line } from '/themes/chalkboard/chalk.js';
import { writeLine, writeChar } from '/themes/chalkboard/hand.js';
import { addHangul } from '/themes/chalkboard/hangul.js';
import { makeBoard } from '/themes/chalkboard/board.js';

// One job, taught the way a teacher corrects a line: what came in is written down rough (받기), one pass of the
// duster takes it off (처리), and the answer is written in the same place in the accent chalk (결과).
const WIPE = { t0: 1.9, t1: 2.35, w: 780, path: Array.from({ length: 40 }, (_, i) => [720 + i / 39 * 1840, 840 + Math.sin(i / 39 * 5) * 26]) };
const TXT = [];                                    // [id, text, box in panel units, time it is fully written]
let board, S;

function build() {
  addHangul('받기처리결과');
  S = [];
  const word = (id, text, x, cy, size, at, o = {}) => {
    const s = writeLine(text, x, cy, size, at, o);
    S.push(...s); TXT.push([id, text, [x, cy - size * .52, x + size * 1.04 * [...text].length, cy + size * .52], s.end]);
    return s.end;
  };
  // 받기, already being written when the flow starts
  word('recv', '받기', 330, 300, 230, -1.0, { speed: 8 });
  // what came in: rough lines, as it arrived. These are what the wipe takes off.
  [[900, 600, 2330], [900, 760, 2180], [900, 920, 2380], [900, 1080, 1760]].forEach(([x0, y, x1], i) => {
    const s = zigzag(x0, y, x1, y + 14, 34, 150, { w: 7.5, wob: 2.4, seed: 40 + i });
    s.t0 = .12 + i * .3; s.t1 = s.t0 + .27; s.wiped = true; S.push(s);
  });
  // 처리, written while the last rough line is still going down; then an arrow at the mess
  const p1 = word('proc', '처리', 330, 1330, 230, .95, { speed: 8 });
  for (const s of writeChar('→', 960, 1330, 190, p1 + .02, { speed: 8 })) S.push(s);
  // 결과, in the place that was wiped, in the accent chalk; one underline closes it
  const end = word('done', '결과', 1030, 850, 560, WIPE.t1 + .03, { color: 'orange', speed: 7.5, gap: .012 });
  const u = line(1050, 1210, 2200, 1196, { w: 9 }); u.t0 = end + .05; u.t1 = u.t0 + .22; S.push(u);
  board.bake(S);
}

// close on the writing, then back to the frame that holds the whole board, its frame and the tray
const camAt = t => { const u = eio(seg(t, 1.55, 2.5)); return { cx: lerp(1420, 1600, u), cy: lerp(830, 880, u), s: Math.exp(lerp(Math.log(.72), Math.log(.585), u)) }; };

defineFlow({
  dur: 4,
  setup() { board = makeBoard(W, H); build(); },
  draw(g, t, read) {
    const cam = camAt(t);
    g.drawImage(board.frame({ t, cam, prev: camAt(t - .5 / 30), strokes: S, wipe: WIPE }), 0, 0);
    for (const [id, text, b, done] of TXT) if (t >= done) read(id, text, ...board.box(cam, b));
  },
});
