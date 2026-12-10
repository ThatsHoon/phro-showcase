import { defineFlow, W, H } from '/core/flow.js';
import { G } from '/themes/pictogram-motion/engine.js';
import { rowDrift, stageDisc, title, hud, tray, gear, check } from '/themes/pictogram-motion/card.js';

// A job in three steps, as a pace-ladder run: one card per beat pair, one hue per card, one verb per pictogram.
// The job is the yellow disc, the only warm colour: it drops into a tray, rides a gear, lands as the checked result.
const { E, inv, lerp, PAL, CREAM } = G;
const BEAT = 0.5, CW = W / 3, CY = 400, R = 232;
const STEPS = [
  { pk: 'navy', set: 'rain', seed: 3, text: '받기', en: 'RECEIVE', land: 0.5, enter: -1, from: 0 },
  { pk: 'teal', set: 'sun', seed: 8, text: '처리', en: 'PROCESS', land: 1.5, enter: 1.0, from: -1 },
  { pk: 'coral', set: 'sun', seed: 5, text: '결과', en: 'RESULT', land: 2.5, enter: 2.0, from: 1 },
];
const cx = (i) => i * CW + CW / 2;

// rows drift, jump a quarter cell on each beat, and stop one by one from 3.0 s
const offs = (t, seed) => (j) => {
  const tt = Math.min(t, 3.0 + j * 0.08), drift = rowDrift(tt, seed, 30, 22)(j);
  let jump = 0;
  for (let b = BEAT; b <= 3.01; b += BEAT) jump += E.oExp(inv(b, b + 0.22, tt)) * G.CELL * 0.25;
  return drift + (j % 2 ? 1 : -1) * jump;
};

function card(g, read, t, i) {
  const s = STEPS[i], P = PAL[s.pk], x0 = i * CW, lt = t - s.land, x = cx(i);
  // the card: column 0 is the whole frame at first, the others drop or rise into their column
  const p = s.enter < 0 ? 1 : E.ioExp(inv(s.enter, s.enter + 0.3, t));
  if (p <= 0) return;
  g.save();
  g.translate(0, s.from * H * (1 - p));
  g.beginPath(); g.rect(x0, 0, i === 0 ? W : CW, H); g.clip();
  g.fillStyle = P.t[2]; g.fillRect(x0, 0, W, H);
  G.drawPattern(g, G.pattern(s.pk, s.seed, { spread: 0.4, set: s.set }), offs(t, s.seed));
  stageDisc(g, x, CY, R, P.t[i === 0 ? 0 : 1], t - Math.max(s.enter, 0));

  // one pictogram, one verb
  if (i === 0) {                       // the tray dips once when the job lands in it
    const dy = (E.oBack(inv(0.5, 0.86, t), 3) - 1) * -60 * (1 - inv(0.5, 0.86, t));
    tray(g, x, CY + 96 + dy, 128, CREAM);
  } else if (i === 1) {                // the gear turns one tooth per eighth, on the beat grid
    let rot = 0;
    for (let b = 1.5; b < 3.45; b += BEAT / 2) rot += E.oExp(inv(b, b + 0.2, t)) * Math.PI / 4;
    gear(g, x, CY, 150, rot + Math.PI / 8, t >= 1.5 ? CREAM : P.far);
  } else {                             // rays open around the result
    const rp = E.oExp(inv(2.5, 2.9, t));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.26 + (1 - rp) * 0.5;
      G.seg(g, [x + Math.cos(a) * 150, CY + Math.sin(a) * 150], [x + Math.cos(a) * lerp(150, 196, rp), CY + Math.sin(a) * lerp(150, 196, rp)], 22, rp > 0 ? CREAM : P.far);
    }
    G.ring(g, x, CY, 122, 20, P.far);
  }

  // type: mono index, the title out of its mask, the second line
  const tx = x0 + 84, ty = 852;
  G.typeText(g, `0${i + 1} / 03`, tx + 4, ty - 176, G.F.mono(22), G.rgba(P.fg, 0.8), inv(0, 0.3, lt + 0.1), { ls: '3px' });
  title(g, read, `s${i}`, s.text, tx, ty, G.F.zh(900, 168), P.fg, inv(0, 0.42, lt), { ls: '-2px' });
  title(g, null, null, s.en, tx + 4, ty + 70, G.F.en(700, 40), G.rgba(P.fg, 0.86), inv(0.08, 0.5, lt), { ls: '7px' });
  g.restore();
}

// the job: falls in, then hops one card per bar; every landing is on a beat
function job(g, t) {
  const y0 = CY + 96 - 13 - 46, hub = CY;
  let x = cx(0), y = lerp(96, y0, E.i3(inv(0, 0.5, t))), r = 46;
  if (t >= 0.5) y = y0 + (E.oBack(inv(0.5, 0.86, t), 3) - 1) * -60 * (1 - inv(0.5, 0.86, t));
  const hop = (a, b, xa, ya, xb, yb) => {
    const p = inv(a, b, t); if (p <= 0) return;
    x = lerp(xa, xb, E.io(p)); y = lerp(ya, yb, p * p) - Math.sin(Math.min(p, 1) * Math.PI) * 250;
  };
  hop(1.2, 1.5, cx(0), y0, cx(1), hub);
  hop(2.2, 2.5, cx(1), hub, cx(2), hub);
  const grow = E.oBack(inv(2.5, 2.8, t));
  r = lerp(46, 112, grow);
  // down chevrons while it falls: the wayfinding arrow of this set
  const ch = 1 - inv(0.3, 0.5, t);
  if (ch > 0) for (let k = 0; k < 2; k++) {
    g.save(); g.globalAlpha = ch * 0.9; g.strokeStyle = CREAM; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    const yy = y + 110 + k * 44; g.beginPath(); g.moveTo(x - 34, yy - 26); g.lineTo(x, yy); g.lineTo(x + 34, yy - 26); g.stroke(); g.restore();
  }
  G.disc(g, x, y, r, G.UMB);
  if (grow <= 0) G.disc(g, x, y, r * 0.36, G.UMB2);
  check(g, x, y, 78, inv(2.56, 2.86, t), PAL.yellow.fg);
}

defineFlow({
  dur: 4,
  fonts: ['900 60px "Noto Sans KR"', '900 60px "Noto Sans CJK KR"', '700 40px "Liberation Sans"', '700 20px "DejaVu Sans Mono"'],
  draw(g, t, read) {
    for (let i = 0; i < 3; i++) card(g, read, t, i);
    job(g, t);
    const beat = Math.min(8, Math.floor(t / BEAT) + 1), step = t < 1.5 ? 1 : t < 2.5 ? 2 : 3;
    hud(g, CREAM, { left: ['JOB 0427', `BEAT ${String(beat).padStart(2, '0')}`], right: [`STEP 0${step} / 03`, STEPS[step - 1].en], n: 8, cur: beat });
  },
});
