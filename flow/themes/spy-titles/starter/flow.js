import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, lerp, track, back } from '/core/lib.js';
import { g, C, S, clear, piece, roughC, rectP, circP, paperFinish } from '/themes/spy-titles/paper.js';
import { layout, drawLine, FONTS } from '/themes/spy-titles/type.js';
import { agentSide, key, runPose, AGENT_POSE } from '/themes/spy-titles/chars.js';
import { cam, view, toScreen, CAM, beats, twos, land, gridField, blendPose } from '/themes/spy-titles/stage.js';

// A job in three steps as a title sequence. The three credits are the set: three black plates that slide in and stop
// dead on the beat, forming a stair. The agent picks the key up (받기), runs it up the stair (처리) and, on the stab,
// holds it up against the moon (결과).
const { BEAT } = beats(132);
const GROUND = 930;
const STEPS = [
  { text: '받기', en: '01  RECEIVE', at: -1 },
  { text: '처리', en: '02  PROCESS', at: BEAT * 1.5 },
  { text: '결과', en: '03  RESULT', at: BEAT * 3.5 },
].map((s, i) => ({ ...s, i, x: 130 + i * 540, w: 540, top: 680 - i * 150 }));
const STAB = BEAT * 6;                                    // 2.73 s: the brass stab, the turn
const KR = 160, PICK = 0.42;

// the agent's route, read on twos: [t, x, y]; leaps arc between the plates
const ROUTE = [[0, 170, 680], [0.8, 600, 680], [1.12, 745, 530], [1.74, 1130, 530], [2.06, 1285, 380], [2.45, 1470, 380], [STAB, 1512, 380]];
const LEAPS = [[0.8, 1.12], [1.74, 2.06]];
function agentAt(u) {
  let i = 0; while (i < ROUTE.length - 2 && u > ROUTE[i + 1][0]) i++;
  const [t0, x0, y0] = ROUTE[i], [t1, x1, y1] = ROUTE[i + 1], p = clamp((u - t0) / (t1 - t0));
  const leap = LEAPS.find(([a, b]) => u >= a && u < b);
  if (u >= STAB) return { x: 1512, y: 380, pose: { ...AGENT_POSE.stand, shF: 2.75, elF: .15, head: -.3, eye: 'open', tie: .16, tph: u * 9 } };
  if (leap) return { x: lerp(x0, x1, p), y: lerp(y0, y1, p) - Math.sin(p * Math.PI) * 70, pose: AGENT_POSE.leap };
  if (u >= 2.45) return { x: lerp(x0, x1, p), y: y0, pose: blendPose(runPose(.1), AGENT_POSE.skid, clamp(p * 2)) };
  return { x: lerp(x0, x1, p), y: y0 + 14, pose: runPose((u / (BEAT * 2)) % 1) };   // the run cycle rides a little high
}
// the camera trucks in on the first credit, follows the climb, and is wide by the stab (on ones)
const camAt = track([[0, [420, 610, Math.log(1.45)]], [1.2, [760, 540, Math.log(1.2)]], [2.1, [1020, 520, Math.log(1.06)]], [STAB + 0.1, [960, 540, 0]], [4, [960, 540, 0]]]);

function plate(s, t, read) {
  const p = s.at < 0 ? 1 : land(t, s.at, 0.24);
  if (s.at >= 0 && t < s.at - 0.24) return;
  g.save(); g.translate((1 - p) * 1500, 0);
  piece(roughC('plate' + s.i, () => rectP(s.x, s.top, s.w, GROUND - s.top + 40), 40 + s.i, 2, 10), C.ink);
  S.bg = C.ink;                                           // the letters are pasted on the black plate
  drawLine(layout(s.en, 46, { track: .08 }), s.x + 44, s.top + 74, { col: C.paper, seed: 60 + s.i, jit: .6, amp: .9, shadow: false, gap: 0 });
  const L = layout(s.text, KR, { track: .04 });
  drawLine(L, s.x + 40, s.top + 222, { col: C.paper, seed: 20 + s.i * 9, jit: 1, amp: 1.5, gap: 0, shA: .5 });
  S.bg = C.red;
  g.restore();
  if (p >= 1) {
    const [sx, sy] = toScreen(s.x + 40, s.top + 222 - KR * .88), w = L.width * CAM.s, h = KR * .96 * CAM.s;
    if (sx >= 0 && sy >= 0 && sx + w <= W && sy + h <= H) read(`s${s.i}`, s.text, sx, sy, w, h);
  }
}

defineFlow({
  dur: 4,
  fonts: FONTS,
  draw(_, t, read) {
    const u = twos(t), [cx, cy, ls] = camAt(t);
    cam(cx, cy, Math.exp(ls));
    clear(C.red);
    const v = view();
    // the ground the credits stand on, and a darker-red grid still growing behind them
    gridField(seg(t, 0, 3.5), { cx: 520, cy: 260, line: C.redD });
    if (u >= STAB) {                                      // the hero moment: a cut on the stab, a giant circle
      const k = back(seg(u, STAB, STAB + 0.25), 1.4) * .14 + .86;
      piece(roughC('moon', () => circP(0, 0, 215, 60), 7, 2.2, 12).map(([x, y]) => [1528 + x * k, 232 + y * k]), C.paper);
    }
    piece(rectP(v.x0, GROUND, v.x1 - v.x0, v.y1 - GROUND), C.ink, { shadow: false, gap: 0 });
    piece(roughC('rail', () => rectP(-600, GROUND + 22, 3200, 6), 3, .8, 40), C.paper, { shadow: false, gap: 0 });
    for (const s of [...STEPS].reverse()) plate(s, t, read);
    // the key waits on the first credit until the agent takes it
    const a = agentAt(u);
    if (u < PICK) key(430, 680 - 16, .5, Math.PI / 2 + .06);
    const r = agentSide(a.x, a.y, .4, a.pose);
    if (u >= PICK) key(r.wrist[0] + 2, r.wrist[1] - 4, u >= STAB ? .5 : .42, u >= STAB ? Math.PI + .08 : Math.PI * .5 + .5);
    paperFinish();
  },
});
