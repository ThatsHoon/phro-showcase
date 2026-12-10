import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, lerp, mulberry, track } from '/core/lib.js';
import * as M from '/themes/white-model/engine.js';

// One job, one turn: the white model stands in house light (what was received), the lights cut, the lamp strikes and
// a wash of light spreads over it, lighting only what has been processed; in the patch it leaves dark, one block
// then lights alone: the result.
// The model here is a placeholder: plain boxes on a grid, drawn from a seed. A real flow passes a model built from
// the project's own data, and every figure on screen is counted from that same model, as the two below are.
const OUT = 1.45, LAMP = 1.8, WASH = 3.0, PICK = 3.0, DUR = 4;
const rnd = mulberry(11), BOXES = [];
for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
  if (rnd() < .1) continue;                                   // a few empty plots
  const tall = rnd() < .14;
  BOXES.push({ x: -1.04 + i * .26 + (rnd() - .5) * .03, z: -.65 + j * .26 + (rnd() - .5) * .03, w: .12 + rnd() * .09, d: .12 + rnd() * .09,
    h: tall ? .16 + rnd() * .14 : .03 + rnd() * .07, band: 3 });
}
// processed: everything within reach of the wash's centre except a patch left dark (the hole)
for (const b of BOXES) if (Math.hypot(b.x - .35, b.z + .2) > .42) b.band = 0;
const DONE = BOXES.filter((b) => b.band === 0).length, RESULT = BOXES.reduce((a, b, i) => (b.band !== 0 && b.h > BOXES[a].h ? i : a), BOXES.findIndex((b) => b.band !== 0));   // the tallest block the wash left dark
const MODEL = M.modelFromBoxes([2.6, 1.8], BOXES), R = BOXES[RESULT];
// camera: [target x, y, z, azimuth°, elevation°, distance]: low at the plate's edge, then up and back in one move
const CAM = track([
  [0, [.25, .05, .1, 162, 12, 1.75]],
  [OUT, [.32, .03, .2, 146, 24, 2.5]],
  [WASH, [.4, .0, .28, 128, 36, 3.5]],
  [3.5, [.45, .0, .3, 124, 38, 3.75]],
  [DUR, [.45, .0, .3, 123.4, 38.2, 3.78]],
]);

defineFlow({
  dur: DUR,
  fonts: ['500 34px "Noto Sans KR"', '300 128px "Noto Sans KR"'],
  setup() {
    const room = M.makeRoom(W / 2, H / 2, MODEL, { frame: [W, H], pick: new Map([[RESULT, 0]]) });
    return { room, kept: new Map() };
  },
  draw(g, t, read, { room, kept }) {
    room.orbit(...CAM(t));
    // ponytail: a rendered picture is kept by its time, because `check` asks for the same times more than once; at most 72 half-size pictures
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      room.room(1 - ss(seg(t, OUT, OUT + .25)));                                  // the house lights cut in a quarter second
      room.projector(room.strike(t, LAMP), t);                                    // the lamp strikes with a flicker
      room.wash(t < LAMP ? -1 : lerp(0, 2.6, eo(seg(t, LAMP, WASH))), 1 - ss(seg(t, WASH - .5, WASH + .2)), .35, -.2);
      room.pick(t > PICK ? 1 : 0, PICK, .1);
      const k = document.createElement('canvas'); k.width = W / 2; k.height = H / 2; k.getContext('2d').drawImage(room.render(), 0, 0);
      if (kept.size >= 72) kept.delete(kept.keys().next().value);
      kept.set(key, k);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(kept.get(key), 0, 0, W, H);

    M.scrim(g, lerp(.75, 1, ss(seg(t, OUT, LAMP))));
    M.txt(g, null, null, '자리표시 모형 · 1:1000', 96, 92, M.font(500, 24), '#f2f4f6', .9, { ls: 2, shadow: 10 });
    // 받기: the model as it came, in house light
    M.readout(g, read, t, -1, OUT + .2, { id: 'r1', idx: '01', name: '받기', col: '#ffffff', label: `블록 ${BOXES.length}개`, note: '조명 아래의 흰 모형', shadow: 24 });
    // 처리: the figure rolls with the wash and lands when the light lands
    const lit = Math.round(DONE * eo(seg(t, LAMP, WASH)));
    M.readout(g, read, t, LAMP, 99, { id: 'r2', idx: '02', name: '처리', big: String(lit), as: lit >= DONE ? String(DONE) : null, unit: `/${BOXES.length}`, col: M.PAL.amber,
      label: '빛이 닿은 블록', note: '모형에서 센 수',
      legend: (X, Y, a) => { g.save(); g.globalAlpha = a; g.fillStyle = M.PAL.amber; g.fillRect(X, Y, 64, 6); g.restore(); } });
    // 결과: the pick-out. One block in the dark patch lights alone, with a pin on its roof
    M.pin(g, read, t, PICK + .05, 99, room.proj(R.x, R.h + .003, R.z), { id: 'out', text: '결과', len: 120, dx: 46, col: M.PAL.roofNew });
  },
});
