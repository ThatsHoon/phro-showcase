import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, eo, ei, lerp } from '/core/lib.js';
import { P, setCtx } from '/themes/microgame/toon.js';
import { drawStage, TV, tvCam, confetti } from '/themes/microgame/stage.js';
import { fuse, command, stamp, subtitle } from '/themes/microgame/hud.js';
import { canvas } from '/themes/microgame/glpass.js';
import * as CRY from '/themes/microgame/g_crayon.js';
import * as AS from '/themes/microgame/g_ascii.js';

// One job as two microgames on a game show. 받기! is played in crayon: a parcel drops and the cadet catches it.
// The turn is the jolt of the medium switch: through the TV, the same parcel is now a terminal job (처리!).
// The last shrink back into the TV shows it was all one screen on a stage, stamped OK, with the result card.

const G1 = { t0: -0.05, end: 1.45, len: 1.5, hold: 0.55, word: '받기!' };   // crayon, full frame until it shrinks
const G2 = { t0: 1.95, end: 3.2, len: 1.3, hold: 0.5, word: '처리!' };     // terminal, pushed into at G2.t0
const SHRINK = 0.3, PUSH = 0.25;

// ---- the game pictures depend only on stepped time (characters on 8 fps, boil and terminal on 12): keep the last few
const cache = new Map();
function stepped(key, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, x] = canvas(); draw(x); cache.set(key, c);
  if (cache.size > 6) cache.delete(cache.keys().next().value);
  return c;
}

// G1, crayon: a parcel falls from the top; the cadet catches it over the head on the downbeat
const CATCH = 0.95 - G1.t0;
function parcelCrayon(x, y, s = 1) {
  const p = (px, py) => [x + px * s, y + py * s];
  const front = [p(-90, -60), p(90, -60), p(90, 60), p(-90, 60)], top = [p(-90, -60), p(-50, -100), p(130, -100), p(90, -60)], side = [p(90, -60), p(130, -100), p(130, 20), p(90, 60)];
  CRY.knock([...front, side[2], side[1], top[1]]);
  CRY.cfill(front, CRY.CR.ochre, { seed: 90, p: 0.9 }); CRY.cfill(top, CRY.CR.yel, { seed: 91, p: 0.8 }); CRY.cfill(side, CRY.CR.brown, { seed: 92, p: 0.7 });
  CRY.cpoly(front, { w: 7, seed: 93 }); CRY.cline([top[0], top[1], top[2], side[2], side[3]], { w: 7, seed: 94 }); CRY.cline([front[1], top[2]], { w: 6, seed: 95 });
  CRY.cline([p(-12, -60), p(-12, 60)], { w: 9, col: CRY.CR.red, seed: 96 }); CRY.cline([p(14, -60), p(14, 60)], { w: 9, col: CRY.CR.red, seed: 97 });
}
function crayonPic(x, lt) {
  const T = Math.floor(lt * 8) / 8;
  CRY.clearCrayon(Math.floor(lt * 12));
  const sun = []; for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + i / 20 * Math.PI / 2; sun.push([1920 + Math.cos(a) * 170, Math.sin(a) * 170]); } sun.push([1920, 0]);
  CRY.cfill(sun, CRY.CR.yel, { seed: 50, p: 0.85 }); CRY.cline(sun.slice(0, 21), { w: 7, col: CRY.CR.org, seed: 51 });
  for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + 0.1 + i / 5 * 1.37; CRY.cline([[1920 + Math.cos(a) * 200, Math.sin(a) * 200], [1920 + Math.cos(a) * 270, Math.sin(a) * 270]], { w: 7, col: CRY.CR.org, seed: 52 + i }); }
  for (const [cx, cy, s] of [[560, 260, 0.9], [1340, 170, 0.75]]) { const c = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2; c.push([cx + Math.cos(a) * 110 * s * (1 + 0.18 * Math.sin(a * 5)), cy + Math.sin(a) * 48 * s * (1 + 0.2 * Math.sin(a * 5))]); } CRY.cline(c, { w: 6, col: CRY.CR.sky, seed: cx }); }
  CRY.cfill([[0, 900], [1920, 890], [1920, 1080], [0, 1080]], CRY.CR.green, { seed: 60, p: 0.8, ang: -0.2 });
  CRY.cline([[0, 902], [640, 896], [1280, 906], [1920, 892]], { w: 7, col: CRY.CR.green, seed: 61 });
  const dx = 900, k = 1.35, caught = T >= CATCH, since = T - CATCH;
  const dip = caught && since < 0.25 ? 26 : 0, hop = caught && since >= 0.25 ? Math.abs(Math.sin((since - 0.25) * 12)) * 40 : 0, feet = 1000 + dip - hop;
  const handY = caught ? -330 : -300, arms = [[-1, caught ? -100 : -150, handY, -92], [1, caught ? 100 : 150, handY, -92]];
  CRY.cadetCrayon(dx, feet, k, { face: caught ? 'yay' : 'effort', arms, ant: caught ? Math.sin(T * 30) * 0.8 : -0.2 });
  const holdY = feet + (handY - 10) * k;
  const fall = ei(seg(T, 0.25, CATCH)), py = caught ? holdY : lerp(-160, holdY, fall);
  parcelCrayon(dx - 20, py, caught && since < 0.25 ? 1.06 : 1);
  if (!caught && T > 0.3) for (const sx of [-1, 1]) CRY.cline([[dx - 20 + sx * 60, py - 140], [dx - 20 + sx * 70, py - 230]], { w: 6, seed: 98 + sx });
  if (caught) CRY.ctext('yay!', 560, 420, 110, CRY.CR.red, -0.15);
  CRY.print(x);
}

// G2, terminal: the same parcel as glyph art; the log types out, the bar fills, the box closes with [OK]
const BOX_OPEN = ['  .--------------.', ' /  ?    ?    ?  /|', '+---------------+ |', '|               | |', '|    JOB #01    | |', '|               | +', '+---------------+/'];
const BOX_DONE = ['  .--------------.', ' /==============/|', '+---------------+ |', '|    [ OK ]     | |', '|    JOB #01    | |', '|   SORTED      | +', '+---------------+/'];
const LOG = [[0.1, '> RUN job-01'], [0.35, '  READ ...... OK'], [0.55, '  SORT ...... OK'], [0.75, '  PACK ...... OK'], [0.95, '  JOB-01 .... DONE']];
function asciiPic(x, lt) {
  const T = Math.floor(lt * 12) / 12;
  AS.clearAscii();
  AS.type(' CADET TERMINAL // ONE JOB '.padEnd(104, ' '), 15, 1, { inv: true });
  const art = AS.DOT_ART.slice();
  if (T >= 0.95) art[4] = '  /   (^) (^)   \\  ';
  AS.drawArt(art, 4, 4, 2);
  const done = T >= 0.95;
  AS.drawArt(done ? BOX_DONE : BOX_OPEN, 46, 9, 1.4, { level: (r, c, ch) => ('+-|/.='.includes(ch) ? 1 : 0.85) });
  LOG.forEach(([t0, s], i) => { if (T >= t0) AS.type(s.slice(0, Math.min(s.length, Math.floor((T - t0) * 90))), 80, 6 + i * 2); });
  const fill = clamp((T - 0.3) / 0.65);
  AS.type(`PROGRESS [${'#'.repeat(Math.round(fill * 20)).padEnd(20, '.')}] ${String(Math.round(fill * 100)).padStart(3)}%`, 80, 18);
  if (!done && Math.floor(lt * 4) % 2) AS.type('_', 80 + 18, 6 + Math.min(4, Math.floor(Math.max(0, T - 0.1) / 0.2)) * 2);
  if (done) AS.type(' DONE ', 86, 22, { size: 2, inv: Math.floor(lt * 6) % 2 === 0 });
  x.drawImage(AS.render({ time: T }), 0, 0);
}

// ---- the game screen: stepped picture + HUD on ones (command word, fuse); the toon helpers draw on K.g
const [scrC, scrX] = canvas();
function screen(game, t) {
  const lt = t - game.t0;
  const pic = game === G1 ? stepped('c' + Math.floor(lt * 24), (x) => crayonPic(x, lt)) : stepped('a' + Math.floor(lt * 12), (x) => asciiPic(x, lt));
  scrX.setTransform(1, 0, 0, 1, 0, 0); scrX.drawImage(pic, 0, 0);
  setCtx(scrX);
  fuse(scrX, clamp(lt / game.len), 3, t, { y: 1030 });
  command(scrX, game.word, lt, game.hold);
  return scrC;
}
// where the command word sits, in game-screen pixels (follows command() in hud.js)
function commandBox(g, game, lt) {
  const inT = 0.12, shrink = 0.22, big = 230;
  let s = 1, x = 960, y = 560;
  if (lt < inT) s = lerp(1.9, 0.92, eo(lt / inT)); else if (lt < inT + 0.08) s = lerp(0.92, 1, (lt - inT) / 0.08);
  else if (lt < game.hold) s = 1 + (lt - inT) * 0.03;
  else { const u = eo(Math.min(1, (lt - game.hold) / shrink)); s = lerp(1.02, 0.3, u); x = lerp(960, 60 + big * 0.3 * game.word.length * 0.3, u); y = lerp(560, 100, u); }
  g.save(); g.font = `${big}px Titan`; const w = g.measureText(game.word).width * s; g.restore();
  return { x: x - w / 2, y: y - big * 0.78 * s, w, h: big * 0.95 * s };
}
// a game-screen point seen through the TV camera at push u (1 = the screen fills the frame)
function viaTV(u, x, y) {
  const z = lerp(1, 1920 / TV.w, u), py = lerp(TV.cy, 540, u), k = TV.w / 1920;
  return [(TV.cx - TV.w / 2 + x * k - TV.cx) * z + TV.cx, (TV.cy - TV.h / 2 + y * k - TV.cy) * z + py];
}
function readCommand(g, read, game, t, u) {
  const b = commandBox(g, game, t - game.t0), [x0, y0] = viaTV(u, b.x, b.y), [x1, y1] = viaTV(u, b.x + b.w, b.y + b.h);
  read(game === G1 ? 'get' : 'work', game.word, x0, y0, x1 - x0, y1 - y0);
}

defineFlow({
  dur: 4,
  fonts: ['230px Titan', '50px Lilita', '40px Gochi', '32px VT'],
  draw(g, t, read) {
    // camera through the TV: 1 inside a game, 0 on the stage
    const u = t < G1.end ? 1 : t < G1.end + SHRINK ? 1 - eo(seg(t, G1.end, G1.end + SHRINK)) : t < G2.t0 ? 0
      : t < G2.t0 + PUSH ? ei(seg(t, G2.t0, G2.t0 + PUSH)) : t < G2.end ? 1 : 1 - eo(seg(t, G2.end, G2.end + SHRINK));
    const game = t < G2.t0 ? G1 : G2, scr = screen(game, t);
    setCtx(g);
    if (u >= 1) g.drawImage(scr, 0, 0);
    else {
      const end = t >= G2.end, between = !end && t >= G1.end + SHRINK;
      const tick = end ? { pose: 'cheer', face: 'grin', view: 'front' } : between ? { pose: 'slap', face: 'shout', view: 'q' } : { pose: 'point', face: 'grin', view: 'q' };
      g.save(); tvCam(g, u);
      drawStage(g, t, { lives: 3, stage: end ? 2 : 1, screen: scr, marqueeText: 'ONE JOB!', tick, dot: end ? { x: 1320, y: 1000, s: 1.2, pose: 'proud', face: 'proud', view: 'front' } : undefined });
      const st = end ? G2.end + 0.12 : G1.end + 0.12;
      if (t < G2.t0 || end) stamp(g, true, TV.cx + 290, TV.cy - 100, t - st, 0.85);
      g.restore();
      if (end) { confetti(g, t, G2.end + 0.1); subtitle(g, '결과: 완료', t - 3.38, 9, { y: 930, icon: 'dot' }); }
    }
    // must-read words: each command from its slam until the screen has shrunk away, then the result card
    if (t >= 0.1 && t < G1.end + 0.08) readCommand(g, read, G1, t, u);
    if (t >= G2.t0 + PUSH && t < G2.end + SHRINK) readCommand(g, read, G2, t, u);
    if (t >= 3.4) {
      g.save(); g.font = '50px Lilita'; const w = g.measureText('결과: 완료').width + 150; g.restore();
      read('done', '결과: 완료', 960 - w / 2 + 108, 930 - 26, w - 150, 54);
    }
  },
});
