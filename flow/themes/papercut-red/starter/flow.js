import { defineFlow } from '/core/flow.js';
import { setFoldTimes, drawFold, TL } from '/themes/papercut-red/fold.js';
import { drawBanner, FONTS } from '/themes/papercut-red/hud.js';

// The engine stacks blurred paper shadows and many offscreen layers. On a GPU canvas those frames are captured
// before every tile is drawn (torn edges, a frame that differs from itself), so the frame canvas is asked for
// software drawing here, before defineFlow takes its context.

// A job in three steps as fold, cut, unfold: a red sheet lies on the table (받기), it is folded three times and cut
// along one path (처리), and three unfolds open the one cut into the whole rosette (결과).
setFoldTimes({ folds: [0.15, 0.6, 1.05], foldDur: 0.42, cut0: 1.5, cut1: 2.5, unfolds: [2.7, 2.9, 3.1], unfoldDur: 0.2, bloom: 3.35 });

// the words are paper strips pasted down the left side, one when its step begins
const STRIPS = [
  { text: '받기', at: -1, y: 440 },
  { text: '처리', at: TL.folds[0], y: 550 },
  { text: '결과', at: TL.bloom, y: 660 },
];

defineFlow({
  dur: 4,
  fonts: FONTS,
  draw(g, t, read) {
    drawFold(g, t);
    STRIPS.forEach((s, i) => drawBanner(g, s.text, 250, s.y, t, s.at, { scale: 1.2, read, id: `s${i}` }));
  },
});
