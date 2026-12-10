import { defineFlow } from '/core/flow.js';
import { W, H, SCALE, FB, C, LUT, makeOut, whiten, bayer8, clamp, eo } from '/themes/pixel-rpg/px.js';
import { corridor, CORR, FLOOR } from '/themes/pixel-rpg/scenes.js';
import { win, hand, battleMsg } from '/themes/pixel-rpg/ui.js';
import { text } from '/themes/pixel-rpg/font.js';
import { koText, koSprite, shake } from '/themes/pixel-rpg/fx.js';

// A job in three steps, told the way a game tells it: a quest log on one third, the hero acting on the other two.
// The world is faded until the job is done; then full colour floods back from the crystal through a dither wave.
const STEPS = [{ text: '받기', a: 0.25, b: 1.2 }, { text: '처리', a: 1.3, b: 2.5 }, { text: '결과', a: 2.5, b: 2.9 }];
const TURN = 2.5, LOG = { x: 8, y: 26, w: 116, h: 92 };
const fb = new FB();
let out;

const heroX = (t) => Math.min(CORR.heroStop, 235 + 50 * t);
const heroPose = (t) => t < 1.2 ? 'walk' + (Math.floor(t * 8) % 4) : t < 1.32 ? 'ready' : t < TURN ? 'cast' : t < 2.9 ? 'lookup' : Math.floor(t * 2) % 2 ? 'breathe' : 'idle';

function questLog(t, reads) {
  const x = LOG.x + Math.round(-130 * (1 - eo(clamp((t - 0.05) / 0.3, 0, 1)))), { y, w, h } = LOG;
  win(fb, x, y, w, h);
  text(fb, 'QUEST', x + 10, y + 7, C.yellow, C.night);
  text(fb, '0427', x + w - 30, y + 7, C.steel, C.night);
  let cur = 0;
  STEPS.forEach((s, i) => {
    const ry = y + 22 + i * 22, p = clamp((t - s.a) / (s.b - s.a), 0, 1), done = t >= s.b, live = t >= s.a && !done;
    if (t >= s.a) cur = i;
    // check box
    fb.rect(x + 18, ry + 2, 10, 10, C.ink); fb.rect(x + 19, ry + 3, 8, 8, done ? C.yellow : C.night);
    if (done) { fb.line(x + 20, ry + 7, x + 22, ry + 9, C.ink); fb.line(x + 22, ry + 9, x + 25, ry + 4, C.ink); }
    // the step's name; a done step is yellow, the live one white, a waiting one steel
    const spr = koText(fb, s.text, x + 33, ry, done ? C.yellow : live ? C.white : C.steel, C.night, 14);
    if (t >= 0.4) reads.push([`s${i}`, s.text, x + 33, ry, spr.w, spr.h]);
    // progress bar, filled in whole pixels
    const bx = x + 66, bw = 40; fb.rect(bx - 1, ry + 4, bw + 2, 6, C.ink); fb.rect(bx, ry + 5, bw, 4, C.night);
    const fw = Math.round(bw * p); fb.rect(bx, ry + 5, fw, 2, i === 2 ? C.amber : C.cyan); fb.rect(bx, ry + 7, fw, 2, i === 2 ? C.orange : C.blue);
  });
  // the cursor steps to the live row and stops bobbing once the job is done
  hand(fb, x + 5, y + 22 + cur * 22 + 4, t, t < STEPS[2].b);
  return x;
}

defineFlow({
  dur: 4,
  fonts: ['700 14px "Noto Sans KR"', '700 14px "Noto Sans CJK KR"'],
  setup(g) { out = makeOut(g.canvas); },
  draw(g, t, read) {
    const hx = heroX(t), cam = Math.round(hx - 196);
    // the crystal answers the cast: its halo grows by whole pixels, then settles
    const flare = t < 1.32 ? 0 : t < TURN ? Math.round(9 * (t - 1.32) / (TURN - 1.32)) : Math.max(3, Math.round(12 - (t - TURN) * 12));
    fb.clear(C.ink);
    corridor(fb, t, cam, { x: hx + (t >= 1.2 && t < 1.32 ? 2 : 0), pose: heroPose(t), flare, wind: t < 1.2 ? 0.7 : 0.45 });
    const reads = [], lx = questLog(t, reads);
    if (t >= TURN + 0.1) {
      battleMsg(fb, 'QUEST COMPLETE!', t - TURN - 0.1);
      // sparkles on the log, three frames at 6 fps
      for (const [sx, sy, ph] of [[lx + 6, LOG.y + 5, 0], [lx + LOG.w - 8, LOG.y + LOG.h - 7, 0.4], [lx + LOG.w - 12, LOG.y + 16, 0.7]]) {
        const k = Math.floor((Math.min(t, 3.6) + ph) * 6) % 3; if (k === 2) continue;
        fb.px(sx, sy, C.white); if (k === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) fb.px(sx + dx, sy + dy, C.yellow);
      }
    }

    // palette: the world is faded, the quest log keeps its colours; at the turn one white frame, then colour floods out
    const cx = CORR.crystalX - cam, cy = FLOOR - 26, R = t < TURN ? 0 : (t - TURN) * 420;
    const wash = t >= TURN && t < TURN + 0.36 ? 1 - (t - TURN) / 0.36 : 0;
    const A = wash ? whiten(LUT.faded, wash) : LUT.faded, B = wash ? whiten(LUT.full, wash) : LUT.full;
    const inLog = (x, y) => x >= lx && x < lx + LOG.w && y >= LOG.y && y < LOG.y + LOG.h;
    out.present(fb, A, B, (x, y) => inLog(x, y) || (R > 0 && Math.hypot(x - cx, (y - cy) * 1.1) < R - bayer8(x, y) * 34));
    const k = t >= TURN ? Math.floor((t - TURN) * 24) : 99;
    out.post((u32) => shake(u32, [3, -3, 2, -2, 1, -1, 1, 0][k] || 0, [0, 2, -2, 1, -1, 0, 1, 0][k] || 0));
    out.show();
    for (const [id, s, x, y, w, h] of reads) read(id, s, x * SCALE, y * SCALE, w * SCALE, h * SCALE);
  },
});
