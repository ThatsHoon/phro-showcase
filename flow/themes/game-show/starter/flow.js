import { defineFlow, W, H } from '/core/flow.js';
import * as G from '/themes/game-show/engine.js';
const { K, B, at } = G;

// A job in three steps, as one round of the show: three contestants drop onto the stage on the beat, one per step,
// and on the round's last hit all three shout and the judgement word pops. 150 BPM: a beat is 0.4 s, 4 s is 10 beats.
const [BG, STRIPE, FLOOR] = G.SETS.tangerine, FY = 800;
const CAST = [
  { x: 470, name: '받기', color: K.teal, belly: '#A9E8E2', top: 'cloud', land: at(0, 1) },
  { x: 960, name: '처리', color: K.purple, belly: '#C9B8F5', top: 'bolt', land: at(0, 3) },
  { x: 1450, name: '결과', color: K.red, belly: '#FFC2C4', top: 'star', land: at(1, 1) },
];
const SLAM = at(1, 3);   // 2.8 s: the judgement
const PUNCH = [...CAST.map((c) => [c.land, 0.02]), [SLAM, 0.045], [at(2, 0), 0.008], [at(2, 1), 0.008]];

defineFlow({
  dur: 4,
  fonts: ['700 40px "Quicksand"', '900 40px "Noto Sans KR"', '700 40px "Noto Sans KR"'],
  draw(g, t, read) {
    G.stage(g, G.punchZoom(t, PUNCH), () => {
      G.stripes(g, BG, STRIPE, { shift: t * 120 });
      G.floor(g, FY, FLOOR);
      // the marks on the floor where each contestant lands
      CAST.forEach((c) => { g.fillStyle = K.ol; g.globalAlpha = 0.18; g.beginPath(); g.ellipse(c.x, FY + 46, 150, 26, 0, 0, 7); g.fill(); g.globalAlpha = 1; });
      CAST.forEach((c, i) => {
        const y0 = G.dropY(t, c.land, FY + 40, 900, 0.3); if (y0 === null) return;
        const landed = t >= c.land, hey = t >= SLAM ? (G.heyAt([SLAM], t, 0.5) ? 1 : 0.82 + 0.18 * Math.sin((t - SLAM) / B * Math.PI * 2 + i)) : 0;
        const sq = landed ? G.hitSq(t, c.land, 0.28) * G.hitSq(t, SLAM, 0.2) * G.beatSq(t + (i % 2) * B / 2, 0.06) : 1.12;
        const y = y0 + (landed && t > c.land + 0.35 ? G.hopY(t + (i % 2) * B / 2, t >= SLAM ? 24 : 14) : 0);
        const box = G.bean(g, c.x, y, 1.55, { color: c.color, belly: c.belly, top: c.top, name: landed ? c.name : null },
          { hey, open: t >= SLAM && t < SLAM + 0.7, sq, lean: landed ? 3 * Math.sin(t / B * Math.PI + i) : 0, blink: G.near(t, c.land + 0.9, 0, 0.12) });
        if (box && t > c.land + 0.35) read(`s${i}`, c.name, box.x, box.y, box.w, box.h);
        G.burst(g, c.x, FY + 30, t, c.land, K.yellow, 1.5);
      });
      // the audience in front: small bots hopping on the off-beat
      G.crowd(g, t, 1118, 13, [K.yellow, K.sky, K.lime, K.pink, K.gray, K.orange]);
      for (const [dx, dy, d] of [[-430, 20, 0], [0, -70, 0.05], [430, 20, 0.1]]) G.burst(g, W / 2 + dx, 330 + dy, t, SLAM + d, K.white, 1.8);
      G.judge(g, read, 'judge', '완료!', W / 2, 372, t, SLAM, { col: K.yellow, size: 190, dur: Infinity, family: G.SANS, weight: 900 });
      G.banner(g, null, null, t, -0.25, 99, { tag: 'ROUND 1', name: '', sub: '작업 한 건 · 3 STEPS', col: K.blue });
    });
    G.flash(g, t, [SLAM]);
  },
});
