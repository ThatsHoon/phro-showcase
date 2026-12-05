import { defineFlow, say, elbow } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, track } from '/core/lib.js';
import * as K from '/themes/dark-keynote/engine.js';
import * as P from '/themes/dark-keynote/parts.js';

const A = '#B7F34A';
K.setAccent(A);

const REPORT = { x: 84, y: 196, w: 880, h: 700 };
const SOURCE = { x: 1040, y: 140, w: 800, h: 812 };
const ROW = 68, TARGET = 214, ROW_Y = SOURCE.y + 53 + 374;
const CLAIM_Y = REPORT.y + 176;
const CHIP = { x: REPORT.x + 52, y: CLAIM_Y + 40, w: 470, h: 58 };
const OTHERS = [0, 1, 2].map((i) => ({ y: REPORT.y + 378 + i * 104, w: [0.74, 0.58, 0.68][i], line: [88, 131, 302][i] }));
const WIRE = elbow([CHIP.x + CHIP.w + 10, CHIP.y + CHIP.h / 2], [SOURCE.x + 20, ROW_Y], 36, 0.6);
const BACK = [...WIRE].reverse();
const QUOTE = 'Each token is single-use.';
const CAM = track([[0, [960, 540, 1]], [0.6, [962, 540, 1.004]], [1.6, [984, 542, 1.028]], [2.7, [962, 545, 1.04]], [4, [956, 546, 1.055]]]);

function cite(g, read, id, x, y, w, h, text, on, done) {
  P.chip(g, x, y, w, h, h / 2, on);
  g.font = K.font(h * 0.49, 500, 'mono'); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = K.mix('#8A90A0', '#F4FBE8', on);
  if (id) say(g, read, id, text, x + h * 0.42, y + h / 2 + 1); else g.fillText(text, x + h * 0.42, y + h / 2 + 1);
  P.tick(g, x + w - h * 0.62, y + h / 2, h * 0.42, done, A);
}

function report(g, read, t) {
  const [x, y, w] = K.windowBox(g, REPORT.x, REPORT.y, REPORT.w, REPORT.h, { title: 'report.md', app: 4, bar: 52 });
  P.bar(g, x + 52, y + 46, 280, 16, 0.07);
  g.font = K.font(47, 600); g.fillStyle = K.PAL.text; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  say(g, read, 'claim', 'refresh token은 한 번만 쓸 수 있다', x + 52, CLAIM_Y);
  cite(g, read, 'cite', CHIP.x, CHIP.y, CHIP.w, CHIP.h, 'sources/vendor.md:214', eo(seg(t, 2.45, 2.8)), eo(seg(t, 2.52, 2.85)));
  P.ring(g, CHIP.x, CHIP.y, CHIP.w, CHIP.h, CHIP.h / 2, seg(t, 2.45, 3.1));
  OTHERS.forEach((o, i) => {
    P.bar(g, x + 52, o.y, (w - 104) * o.w, 18, 0.11);
    cite(g, read, null, x + 52, o.y + 34, 268, 42, `sources/…:${o.line}`, eo(seg(t, 2.9 + i * 0.2, 3.2 + i * 0.2)), eo(seg(t, 2.97 + i * 0.2, 3.25 + i * 0.2)));
  });
}

function rows(g, read, t, cur, alpha, land) {
  const [x, y, w, h] = [SOURCE.x, SOURCE.y + 53, SOURCE.w, SOURCE.h - 53];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha *= alpha;
  for (let n = Math.floor(cur - 7); n <= Math.ceil(cur + 7); n++) {
    const yy = ROW_Y + (n - cur) * ROW, hit = n === TARGET, r = K.hash(n * 3.7), ind = Math.floor(K.hash(n * 9.1) * 3) * 26;
    if (hit) P.rowOn(g, x + 1, yy - ROW / 2, w - 2, ROW, 0, land);
    g.font = K.font(26, 500, 'mono'); g.textBaseline = 'middle'; g.textAlign = 'right';
    g.fillStyle = hit ? K.mix('#5C6272', A, land) : K.PAL.mute;
    g.fillText(String(n), x + 96, yy + 1);
    g.textAlign = 'left';
    if (!hit) { if (r > 0.12) P.bar(g, x + 132 + ind, yy - 7, (w - 220 - ind) * (0.25 + r * 0.7), 14, 0.08 + r * 0.06); continue; }
    g.font = K.font(29, 500, 'mono'); g.fillStyle = K.mix('#9AA0B0', '#F6FBEE', land);
    if (land > 0.5 && alpha === 1) say(g, read, 'quote', QUOTE, x + 132, yy + 1); else g.fillText(QUOTE, x + 132, yy + 1);
    if (alpha === 1) P.pill(g, read, 'match', '인용 일치', x + w - 26, yy - 22, 44, { pop: back(seg(t, 1.85, 2.3), 1.6), sweep: seg(t, 1.95, 2.6), tick: eo(seg(t, 2.05, 2.35)), right: true });
  }
  g.restore();
}

function source(g, read, t) {
  K.windowBox(g, SOURCE.x, SOURCE.y, SOURCE.w, SOURCE.h, { title: 'sources/vendor.md', app: 6, bar: 52 });
  const p = seg(t, 0.6, 1.5), speed = Math.sin(clamp(p) * Math.PI), land = eo(seg(t, 1.48, 1.85));
  K.motionBlur(p, 0.035 * speed, speed > 0.15 ? 5 : 1, (pk, al) => rows(g, read, t, lerp(181, TARGET, eio(pk)), al, land));
  const fade = g.createLinearGradient(0, SOURCE.y + 53, 0, SOURCE.y + SOURCE.h);
  fade.addColorStop(0, 'rgba(18,21,28,.92)'); fade.addColorStop(0.16, 'rgba(18,21,28,0)'); fade.addColorStop(0.84, 'rgba(18,21,28,0)'); fade.addColorStop(1, 'rgba(18,21,28,.96)');
  g.fillStyle = fade; K.rr(g, SOURCE.x + 1, SOURCE.y + 54, SOURCE.w - 2, SOURCE.h - 55, 13); g.fill();
}

defineFlow({
  dur: 4,
  fonts: ['400 30px "Noto Sans KR"', '500 30px "Noto Sans KR"', '600 30px "Noto Sans KR"', '700 30px "Noto Sans KR"'],
  draw(g, t, read) {
    const p = eio(seg(t, 0.7, 1.5)), home = eio(seg(t, 2.05, 2.5));
    P.stage(g, CAM(t), lerp(520, 1440, p) - 900 * home, 560);
    P.rise(g, t, 0.08, () => source(g, read, t));
    P.rise(g, t, 0, () => report(g, read, t));
    P.wire(g, WIRE, p, 0.3 + 0.25 * seg(t, 1.5, 1.9));
    P.pulse(g, WIRE, p); P.pulse(g, BACK, home);
    if (p > 0) P.dot(g, ...WIRE[0]);
    P.finish(g, 'REPORT.PY  ·  QUOTE CHECK');
  },
});
