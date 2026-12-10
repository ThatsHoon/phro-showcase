import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, eo, back, mulberry } from '/core/lib.js';
import { makeRiso } from '/themes/risograph/riso.js';
import * as D from '/themes/risograph/draw.js';

// One job sheet is printed three times. Blue is what came in, yellow is the work rolled over it,
// pink is the stamp, and the result only exists where the three plates overprint.
const KR = '900 150px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
const SMALL = '700 26px "Liberation Sans", sans-serif';
const T_Y = 1.1, T_P = 2.4, T_SNAP = 3.45;          // yellow rolls on, pink stamps (the turn), the drift snaps back
const GROUND = 836, CARD = { w: 640, h: 440 };

const out = document.createElement('canvas'); out.width = W; out.height = H;
const print = makeRiso(out, W, H);

const rnd = mulberry(28);
const TOWN = Array.from({ length: 30 }, (_, i) => ({ x: i * 68 - 20, w: 44 + rnd() * 40, h: 26 + rnd() * 88, far: rnd() < 0.4 }));

// a registration kick: a jump that rings out in about a quarter second
const kick = (t, at, a) => (t < at ? 0 : a * Math.exp(-(t - at) / 0.08) * Math.cos((t - at) * 46));

function world(t) {
  // sky: yellow only, so it is blank paper until the second plate arrives
  D.rect(0, 300, W, 190, [0, 0.2, 0]);
  D.rect(0, 490, W, 180, [0, 0.42, 0]);
  D.rect(0, 670, W, GROUND - 670, [0, 1, 0]);
  for (const b of TOWN) D.rect(b.x, GROUND - b.h, b.w, b.h + 2, b.far ? [0.5, 0, 0] : [1, 0, 0]);
  D.rect(0, GROUND, W, H - GROUND, [1, 0.45, 0]);
  for (let i = 0; i < 4; i++) D.rect(0, GROUND + 44 + i * 52, W, 5, [0, 0, 0]);   // paper-white feed lines
  // the feed marks slide under the sheet the whole time
  const s = (t * 240) % 160;
  for (let x = -160 + s; x < W; x += 160) D.rect(x, GROUND + 14, 70, 12, [0, 0, 0]);
}

function card(x, y, t) {
  const { w, h } = CARD, g = D.g, l = x - w / 2, top = y - h;
  D.rrect(l, top, w, h, 18, [0.2, 0, 0]);
  D.rrect(l, top, w, 84, 18, [1, 0, 0]); D.rect(l, top + 40, w, 44, [1, 0, 0]);
  D.circle(l + 46, top + 42, 14, [0, 0, 0]); D.rect(l + 78, top + 34, 210, 16, [0, 0, 0]);
  // picture block: yellow field, a blue hill overprinted on it turns green
  D.rect(l + 36, top + 120, 250, 200, [0, 1, 0]);
  g.save(); g.beginPath(); g.rect(l + 36, top + 120, 250, 200); g.clip();
  D.over(() => { D.poly([[l + 36, top + 320], [l + 130, top + 200], [l + 190, top + 262], [l + 240, top + 222], [l + 286, top + 320]], [0.75, 0, 0]); D.circle(l + 222, top + 172, 26, [0, 0, 0.0]); });
  g.restore();
  // lines of the job: the work fills them from the left as the yellow plate crosses
  const fillp = seg(t, T_Y + 0.15, T_P - 0.15);
  [300, 250, 280, 190].forEach((len, i) => {
    D.rect(l + 322, top + 128 + i * 50, len, 22, [0.38, 0, 0]);
    D.over(() => D.rect(l + 322, top + 128 + i * 50, len * clamp(fillp * 1.6 - i * 0.2), 22, [0, 1, 0]));
  });
  D.rect(l + 36, top + 352, w - 72, 50, [0.2, 0.45, 0]);
}

function stamp(x, y, t) {
  const p = seg(t, T_P - 0.04, T_P + 0.22); if (p <= 0) return;
  const r = 178 * (1.7 - 0.7 * back(p, 2.4));
  D.over(() => D.circle(x, y, r, [0, 0, 1]));                  // violet on blue, orange on yellow
  if (p > 0.5) D.line([[x - 78, y + 2], [x - 24, y + 62], [x + 86, y - 64]], 36, [0, 0, 0]);   // the tick is a knockout: bare paper
}

function words(t, read) {
  const g = D.g, [id, s] = t < T_Y ? ['in', '받기'] : t < T_P ? ['work', '처리'] : ['out', '결과'];
  const x = 132, y = 232;
  if (id === 'out') { D.text(s, x + 9, y + 7, KR, [0, 0, 1]); D.over(() => D.text(s, x, y, KR, [0.95, 0, 0])); }   // the double hit
  else D.text(s, x, y, KR, [1, 0, 0]);
  g.font = KR; const m = g.measureText(s);
  read(id, s, x, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  const n = t < T_Y ? 1 : t < T_P ? 2 : 3;
  D.text(`PLATE ${n} / 3`, W - 132, 150, SMALL, [1, 0, 0], 'right', 'alphabetic', 4);
  for (let i = 0; i < 3; i++) D.circle(W - 150 - i * 44, 196, 14, i < 3 - n ? [0.2, 0, 0] : [[0, 0, 1], [0, 1, 0], [1, 0, 0]][i]);
}

defineFlow({
  dur: 4,
  fonts: [KR, SMALL],
  draw(g, t, read) {
    const t2 = Math.floor(t * 12 + 1e-6) / 12;                       // things act on twos, the registration moves on ones
    D.clear();
    world(t);
    // the sheet is fed in from the left, overshoots once, then sits; it dips under the stamp
    const cx = -CARD.w / 2 + (880 + CARD.w / 2) * back(seg(t2, 0, 0.95), 1.3);
    const dip = 16 * Math.exp(-Math.max(0, t2 - T_P) / 0.12) * (t2 >= T_P ? 1 : 0) - 10 * seg(t2, T_P - 0.35, T_P - 0.05) * (t2 < T_P ? 1 : 0);
    D.layer(() => card(cx, GROUND + dip, t), 5);
    stamp(cx + CARD.w / 2 - 40, GROUND - CARD.h + 30 + dip, t);
    words(t, read);
    // registration: fixed offsets, a kick on each plate arrival, a slow drift before the last snap
    const drift = eo(seg(t, T_P + 0.4, T_SNAP)) * (t < T_SNAP ? 1 : 0), snap = kick(t, T_SNAP, 7);
    const ky = kick(t, T_Y, 9), kp = kick(t, T_P, 14);
    print(D.plate, {
      seed: Math.floor(t * 12 + 1e-6), sheet: 3, period: 7,
      off: [[kp * 0.4, 0], [4 + ky + drift * 13 + snap, -3 - drift * 5], [-4 - kp - drift * 16 - snap, 3 + kp * 0.5 + drift * 8]],
      gate: [1, t >= T_Y ? 1 : 0, t >= T_P - 0.04 ? 1 : 0],
      sweep: [1e5, t < T_Y + 0.75 ? -120 + (W + 400) * eo(seg(t, T_Y, T_Y + 0.75)) : 1e5, 1e5],
    });
    g.drawImage(out, 0, 0);
  },
});
