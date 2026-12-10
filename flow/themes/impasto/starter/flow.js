import { defineFlow } from '/core/flow.js';
import { seg, ss, eo, lerp, hash } from '/core/lib.js';
import { Strokes, KNIFE, DAB, hex } from '/themes/impasto/impasto.js';
import { Ref } from '/themes/impasto/plate.js';
import * as K from '/themes/impasto/engine.js';

// One job, one turn. A grey still life; the only colour is an orange thrown in (받기). It lands on the plate, the light
// sinks low (처리), and from where it sits the knife re-lays the whole painting in colour, with the result on the wall.
const LAND = 1.25, WAVE = 2.0, SPEED = 1500, HOME = [640, 708], WORD = [1070, 150], WORD_T = 2.5, DONE = 3.52;
const wave = (x, y) => Math.hypot(x - HOME[0], (y - HOME[1]) * 1.6) / SPEED;

function still() {
  const R = new Ref(1920, 1080, .5), { P, EL, lin } = K;
  R.fill(P([[0, 0], [1920, 0], [1920, 670], [0, 670]]), lin(0, 0, 0, 670, [[0, '#b9824e'], [1, '#d9a66c']]), { dir: -8, fallback: -8, group: 'wall', maxR: 46, detail: 1.7 });
  R.fill(P([[1010, 70], [1860, 40], [1860, 600], [1010, 630]]), lin(1010, 0, 1860, 0, [[0, '#f4d898'], [1, '#eec27a']]), { dir: 84, fallback: 84, group: 'sun', maxR: 40, detail: 1.7 });
  R.fill(P([[0, 670], [1920, 670], [1920, 1080], [0, 1080]]), lin(0, 670, 0, 1080, [[0, '#a8502e'], [1, '#6c2d1d']]), { dir: 2, fallback: 2, group: 'table', maxR: 44, detail: 1.7 });
  R.fill(P([[0, 662], [1920, 662], [1920, 684], [0, 684]]), '#e29a62', { dir: 0, fallback: 0, group: 'edge', maxR: 10 });
  // the jug: a tapered body with a lit side, a neck, a handle
  R.fill(EL(350, 800, 190, 34), '#4e1d14', { dir: 0, group: 'shade', maxR: 14 });
  R.fill(P([[270, 430], [400, 430], [452, 560], [440, 770], [392, 800], [272, 800], [226, 770], [212, 560]]), lin(212, 0, 452, 0, [[0, '#3fb488'], [.45, '#23906c'], [1, '#12584a']]), { dir: 80, fallback: 80, group: 'jug', maxR: 16 });
  R.fill(P([[286, 330], [384, 330], [400, 430], [270, 430]]), lin(270, 0, 400, 0, [[0, '#4cc096'], [1, '#17695a']]), { dir: 88, fallback: 88, group: 'jug', maxR: 10 });
  R.line((c) => { c.moveTo(400, 372); c.bezierCurveTo(520, 380, 520, 560, 448, 590); }, '#17695a', 26, { group: 'handle', maxR: 8 });
  R.fill(EL(335, 330, 52, 13), '#0e3f38', { dir: 0, group: 'mouth', maxR: 6 });
  // the plate
  R.fill(EL(690, 838, 330, 52), '#4e1d14', { dir: 0, group: 'shade2', maxR: 14 });
  R.fill(EL(640, 800, 310, 66), lin(330, 0, 950, 0, [[0, '#6f9be6'], [.5, '#2f62c0'], [1, '#1d3f8a']]), { dir: 0, fallback: 0, group: 'plate', maxR: 14 });
  R.fill(EL(640, 792, 214, 38), '#8db4f0', { dir: 0, fallback: 0, group: 'well', maxR: 10 });
  return R;
}

// the orange at (x, y), turned by a and squashed by q: a few fixed-seed strokes, so its paint does not boil
function orange(s, x, y, a, q = 1) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (dx, dy) => [x + (dx * ca - dy * sa) * q, y + (dx * sa + dy * ca) / q];
  const put = (dx, dy, o) => { const [px, py] = at(dx, dy); s.push({ ...o, x: px, y: py, ang: (o.ang ?? 0) + a }); };
  put(0, 0, { len: 176 * q, wid: 172 / q, c: hex('#f08418'), c2: hex('#f7a82e'), type: DAB, hgt: 1.5, seed: 3 });
  put(34, 40, { ang: -.75, len: 96, wid: 50, c: hex('#d0640f'), c2: hex('#e67a16'), type: DAB, hgt: 1.2, seed: 5 });
  put(-30, -34, { ang: -.7, len: 64, wid: 34, c: hex('#ffd98a'), c2: hex('#fbbf52'), type: DAB, hgt: 1.6, seed: 4 });
  put(6, -92, { ang: -.5, len: 84, wid: 34, c: hex('#2f9a5a'), c2: hex('#6fc27a'), type: KNIFE, taper: .9, hgt: 1.3, seed: 6 });
}
// its flight: thrown in from the left, one bounce, then still
function flight(t) {
  if (t < LAND) { const u = t / LAND; return [lerp(-50, HOME[0], u), lerp(300, HOME[1], u) - 520 * u * (1 - u) * 1.5, u * 5.2 - 5.2, 1]; }
  const b = t - LAND, hop = b < .44 ? 4 * 70 * (b / .44) * (1 - b / .44) : 0;
  const squash = 1 + .2 * Math.exp(-b * 9) * Math.cos(b * 22);
  return [HOME[0], HOME[1] - hop, 0, squash];
}

defineFlow({
  dur: 4,
  fonts: K.FONTS,
  setup() {
    const knife = K.makeKnife({ ss: .5 }), { E } = knife;
    return {
      knife, dyn: new Strokes(512),
      scene: K.plate(E, still(), { R: [22, 11, 5, 2.5], T: 14, seed: 3, rev: wave }),
      word: K.knifeTitle(E, '결과', { size: 300, fill: K.lin(0, 40, 0, 340, [[0, '#2c4a9a'], [1, '#182a66']]) }),
    };
  },
  draw(out, t, read, S) {
    const { E } = S.knife, s = S.dyn.clear();
    E.begin();
    // the still life is laid once while it is grey and once when the colour is down; in between the knife is at work
    S.knife.lay(t < WAVE ? 'grey' : t >= DONE ? 'colour' : null, () => {
      K.drawPlate(E, S.scene, { t, grey: 1, reveal: WAVE, revDur: .22, revC: [HOME[0], HOME[1], SPEED] });
      if (t >= WORD_T) K.drawPlate(E, S.word, { t, M: [1, 0, 0, 1, WORD[0], WORD[1]], grey: 0, appear: WORD_T, appDur: S.word.sweep + .2, noUnder: true });
    });

    // motion paints the picture: the orange leaves knife dabs along its path, and they stay
    for (let k = 0; k < 15; k++) {
      const tk = .04 + k * .078; if (tk > Math.min(t, LAND - .1)) break;
      const [x, y] = flight(tk), [x2, y2] = flight(tk + .02);
      s.push({ x: x - 20 + hash(k) * 40, y: y + 40 + hash(k + 9) * 30, ang: Math.atan2(y2 - y, x2 - x) + (hash(k + 3) - .5) * .5, len: 66 - k * 2, wid: 24 - k * .8, c: hex('#f08418'), c2: hex('#f9c060'), type: KNIFE, hgt: 1.1, seed: 40 + k });
    }
    // a burst of dabs where it lands
    const b = t - LAND;
    if (b > 0 && b < .5) for (let k = 0; k < 9; k++) {
      const a = -Math.PI * (.08 + .84 * k / 8), r = 120 + 190 * eo(b / .5) * (.7 + hash(k) * .6), sz = 30 * (1 - b / .5) + 4;
      s.push({ x: HOME[0] + Math.cos(a) * r * 1.5, y: HOME[1] + 60 + Math.sin(a) * r * .8 + 260 * b * b, len: sz * 1.3, wid: sz, c: hex('#f7a82e'), c2: hex('#f08418'), type: DAB, seed: 70 + k });
    }
    const [x, y, a, q] = flight(t);
    orange(s, x, y, a, q);
    E.drawNow(s.data(), { grey: 0, run: .15 });

    // raking light: it sinks while the paint is worked and settles when the colour is down
    const low = ss(seg(t, 1.55, 2.3)) * (1 - ss(seg(t, 2.9, 3.5)));
    E.finish({ light: [-.55 - .25 * low, -.6, lerp(.7, .24, low)], spec: .24 + .16 * low, vig: .26, contrast: 1.04, sat: 1.04 });
    S.knife.print(out);

    if (t < 1.25) K.caption(out, read, 'take', '받기', 960, 1010);
    else if (t < 2.65) K.caption(out, read, 'work', '처리', 960, 1010);
    if (t >= WORD_T + S.word.sweep + .15) read('result', '결과', WORD[0] + 40, WORD[1] + 40, S.word.w - 80, S.word.h - 80);
  },
});
