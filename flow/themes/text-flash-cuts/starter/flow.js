import { defineFlow, W, H } from '/core/flow.js';
import * as T from '/themes/text-flash-cuts/engine.js';

// A job in three steps, cut like a trailer. The red rail on the right holds the three words while the picture beside it
// keeps cutting: a wall of lockers (one opens on a letter), the endless stairs climbed a step per half beat, the letter
// alone on a black field with its seal. Between the pictures a giant glyph flashes for a few frames.
const RAIL = 560, PW = W - RAIL, VIEW = { vw: PW, vh: H }, BOX = [0, 0, PW, H];
const STEPS = [{ at: 9, text: '받기' }, { at: 45, text: '처리' }, { at: 81, text: '결과' }];

function result(g, t, lt) {
  g.fillStyle = T.BLK; g.fillRect(0, 0, PW, H);
  const f = T.fl(lt), push = 1 + Math.min(lt, T.fs(22)) * .09, [jx, jy] = T.jitter(t, f < 2 ? 12 : 0, 5);
  g.save(); g.translate(600 + jx, 560 + jy); g.scale(T.slam(f) * push, T.slam(f) * push); g.rotate(-.08);
  g.fillStyle = T.WHT; g.fillRect(-420, -270, 840, 540);                              // the letter
  g.fillStyle = T.PALE; T.poly(g, [[-420, -270], [420, -270], [0, 40]]); g.fill();     // its flap
  g.fillStyle = T.BLK; for (let i = 0; i < 3; i++) g.fillRect(-340, 130 + i * 40, 300 - i * 70, 14);
  const s = lt - T.fs(8);                                                               // the seal lands 8 frames in
  if (s >= 0) {
    const k = 1 + .9 * Math.exp(-s * 16) * Math.cos(s * 24);
    g.fillStyle = T.RED; g.fillRect(-90 * k, 40 - 70 * k, 180 * k, 140 * k);
  }
  g.restore();
  g.fillStyle = T.RED; g.fillRect(0, 990, PW * T.seg(lt, T.fs(8), T.fs(20)), 26);      // a colour bar cuts in
}

const CUTS = [
  [0, 3, (g, t, lt) => T.tunnel(g, t, lt, { burst: 1, cx: PW / 2 })],
  [3, 9, T.card, { txt: '받', bg: T.RED, fg: T.BLK, size: 980, x: 520, y: 950 }],
  [9, 45, (g, t, lt) => T.lockers(g, t, lt, { ...VIEW, z: .74, push: 1.1, dur: 1, open: .62, target: [6, 1] })],
  [45, 51, T.card, { txt: '처', bg: T.BLK, fg: T.RED, size: 980, x: 60, y: 990, box: BOX }],
  [51, 81, (g, t, lt) => T.stairs(g, lt, 1 + .2 * Math.floor(T.fl(lt) / 6), VIEW)],
  [81, 85, T.card, { txt: '결', bg: T.WHT, fg: T.BLK, size: 980, x: 330, y: 930, box: BOX }],
  [85, 120, result],
];

function ledger(g, read, t) {
  const lt = t - T.fs(9);
  if (lt < 0) return;
  const r = T.railField(g, lt, 1, RAIL), on = r.on ? read : null;
  T.text(g, on, 'job', '작업 한 건', r.x0 + 48, 120, `900 44px ${T.SANS}`, T.WHT);
  STEPS.forEach((s, i) => {
    const st = t - T.fs(s.at + (i ? 0 : 3)), x = r.x0 + 48 + i * 172, y = 290, size = 140;
    T.text(g, null, null, `${i + 1}`, x + 4, 256, `900 44px ${T.SANS}`, st >= 0 ? T.WHT : T.BLK);
    if (st < 0) return;
    const f = T.fl(st), sc = f < 2 ? 1.08 : 1, [jx, jy] = T.jitter(t, f < 3 ? 8 : 0, i + 2);
    g.save(); g.translate(x + size / 2 + jx, y + size + jy); g.scale(sc, sc); g.translate(-x - size / 2, -y - size);
    T.vtext(g, on, `s${i}`, s.text, x, y, size, T.BLK);
    g.restore();
    g.fillStyle = T.BLK; g.fillRect(x, y + size * 2 + 36, size, 12);
  });
  // the count: a giant numeral bleeding off the corner, replaced on each step
  const n = STEPS.filter((s) => t >= T.fs(s.at)).length, nf = T.fl(t - T.fs(STEPS[n - 1].at)), [nx, ny] = T.jitter(t, nf < 2 ? 12 : 0, 9);
  g.save(); g.translate(r.x0 + 300 + nx, 1075 + ny); g.scale(T.slam(nf), T.slam(nf));
  T.text(g, null, null, `${n}`, 0, 0, `900 520px ${T.SERIF}`, T.BLK);
  g.restore();
  T.text(g, null, null, 'Three steps.', r.x0 + 48, H - 64, `italic 600 40px ${T.ITALIC}`, T.BLK);
}

defineFlow({
  dur: 4,
  fonts: T.FONTS,
  draw(g, t, read) {
    g.save(); g.beginPath(); g.rect(0, 0, t < T.fs(9) ? W : PW, H); g.clip();
    T.playCuts(g, CUTS, t);
    g.restore();
    ledger(g, read, t);
    if (T.inFrames(t, [[9, 11], [85, 87]])) T.flip(g);
  },
});
