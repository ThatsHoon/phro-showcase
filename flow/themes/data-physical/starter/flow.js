import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { seg, eo, track } from '/core/lib.js';
import * as D from '/themes/data-physical/engine.js';

// One job, one turn: thirty requests arrive as thirty plates on one stack (the feed), the camera rises with the top,
// then pulls back until the table is an object and one brass puck lands beside the stack: the result.
// The numbers are this starter's own example, and the corner line says so; a real flow shows real counts with their source.
const N = 30, HAD = 8, FEED = { at: .12, step: .07, fall: .32 }, FULL = FEED.at + (N - HAD - 1) * FEED.step + FEED.fall;   // 1.91
const PUCK = 2.5, DUR = 4;
const STACK = { x: -.5, z: .1, a: .32, n: N, mat: 'alu', cascade: { at: -1, len: .01, n: HAD }, feed: FEED };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// camera: position and target. Close on the stack's side, up with its top, then back and up to a near top view.
const CAM = track([
  [0, [.75, .52, 2.25, -.42, .15, .1]],
  [FULL, [1.0, 1.0, 2.5, -.36, .36, .1]],
  [2.6, [1.5, 5.0, 4.6, -.25, .16, .25]],
  [3.5, [.9, 7.8, 4.3, -.42, .1, .22]],
  [DUR, [.86, 7.9, 4.26, -.42, .1, .22]],
]);

defineFlow({
  dur: DUR,
  fonts: ['300 76px "Noto Sans KR"', '500 52px "Noto Sans KR"'],
  setup() {
    const stage = D.makeStage(W / 2, H / 2, { frame: [W, H] });
    const set = D.buildSet(stage, { R: 1.55, inlay(x, px) {   // the stack's footprint and the puck's seat, cut into the base
      x.lineWidth = 3; x.setLineDash([10, 8]);
      x.beginPath(); x.arc(px(.62), px(.3), px(.42) - px(0), 0, Math.PI * 2); x.stroke();
      x.setLineDash([]);
    } });
    const stacks = D.makeStacks(stage, set, [STACK]);
    const puck = D.makePuck(stage, set, { r: .36, x: .62, z: .3, engrave(g) { g.font = '300 420px "Noto Sans KR"'; g.fillText('1', 512, 660); } });
    return { stage, stacks, puck, kept: new Map() };
  },
  draw(g, t, read, { stage, stacks, puck, kept }) {
    stacks.update(t); puck.update(t, PUCK, 1.89);
    const c = CAM(t), up = seg(t, FULL, 3.5);
    stage.look(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), stacks.top(STACK, t), 22 - 16 * up);
    // ponytail: a rendered picture is kept by its time, because `check` asks for the same times more than once; at most 72 half-size pictures
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      const k = document.createElement('canvas'); k.width = W / 2; k.height = H / 2; k.getContext('2d').drawImage(stage.render(), 0, 0);
      if (kept.size >= 72) kept.delete(kept.keys().next().value);
      kept.set(key, k);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(kept.get(key), 0, 0, W, H);

    // 받기: the counter rolls with the plates that have landed, and is registered at its landing value
    const n = stacks.landed(STACK, t), done = n >= N;
    D.reading(g, read, stage.proj(stacks.corner(STACK, n, 1, 1)), 1, 1, { id: 'in', label: '받기', value: `${n}건`, as: done ? `${N}건` : null, mat: 'alu', lift: 70, reach: 110, box: [80, 300, W - 80, H - 90] });
    // 처리: the verdict, once the last plate is down
    D.verdict(g, read, 'done', '처리 완료', seg(t, FULL + .12, FULL + .42));
    // 결과: the last object, with a leader from its line to the puck
    const a = seg(t, PUCK + .12, PUCK + .45);
    if (a > .01) {
      const [px, py] = stage.proj(puck.top), x = 120, y = 860, w = D.text(g, read, 'out', '결과 1건', x, y + 16 * (1 - eo(a)), '500 52px "Noto Sans KR"', D.ACC, a);
      D.line(g, [[x + w + 18, y - 18], [x + w + 18 + (px - x - w - 18) * eo(a), y - 18 + (py - y + 18) * eo(a)]], a, D.ACC, 1.6);
      D.dot(g, px, py, seg(t, PUCK + .35, PUCK + .5), D.ACC, 4);
    }
    D.source(g, '1장 = 1건 · 예시 수치');
  },
});
