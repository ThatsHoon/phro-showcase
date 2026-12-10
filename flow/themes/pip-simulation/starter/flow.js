import { defineFlow, say, W, H } from '/core/flow.js';
import { clamp, seg, ss, eo, eio, lerp, mulberry, hash } from '/core/lib.js';
import * as P from '/themes/pip-simulation/engine.js';

// One job, one turn, told with the verdict sweep: 48 Pips (one Pip = one file, colour = its size) pop up round the one
// we follow; the camera rises from that Pip to the whole board; a mint line of judgement crosses the board and every
// Pip over the limit stretches up and shrinks away, leaving a grey ring; the head count rolls down and locks.
// Nothing is placed to make the point: sizes come from a seed, the rule decides who goes, the count is counted.
const DUR = 4, N = 48, LIMIT = 1.5, BW = 16, BD = 10;
const RISE0 = 1.0, RISE1 = 2.2, SWEEP0 = 1.75, SWEEP1 = 2.95, STILL = 3.5;

// ———— the run: a seeded population on a jittered grid, the rule applied to it ————
const rnd = mulberry(7), PIPS = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
  const u = rnd(), s = .7 + 1.15 * Math.pow(u, 1.25);                      // most files small, a few large
  PIPS.push({ id: i * 6 + j, x: -6.3 + i * 1.8 + (rnd() - .5) * .9, z: -3.6 + j * 1.45 + (rnd() - .5) * .6, s, yaw: (rnd() - .5) * 1.4 });
}
for (const p of PIPS) { p.go = p.s > LIMIT; p.color = P.geneColor(p.s); p.size = P.SC * (.96 + hash(p.id + 9) * .08); p.vT = SWEEP0 + (p.x + BW / 2) / BW * (SWEEP1 - SWEEP0); }
// the one we follow: a small file near the left of the board (it stays), facing the camera
const HERO = PIPS.filter((p) => !p.go && p.s < 1).sort((a, b) => Math.hypot(a.x + 3.5, a.z - 1) - Math.hypot(b.x + 3.5, b.z - 1))[0];
for (const p of PIPS) p.popT = Math.hypot(p.x - HERO.x, p.z - HERO.z) / 10 * 1.1 + hash(p.id + 11) * .08 - .3;   // arrivals spread out from it
HERO.popT = -1;

// ———— camera: a low close-up on the hero → a crane up to the board-wide view (spherical blend) → a slow push, then still ————
const AZ = .35;
const CLOSE = (t) => P.shot(P.V(HERO.x, .3, HERO.z), P.sph(AZ + seg(t, 0, RISE1) * .18, .32), 4.6, 28, 170, 52);
const WIDE = (t) => P.shot(P.V(-.5, 0, .9), P.sph(.18, 1.0), lerp(26.5, 25, ss(seg(t, RISE1, STILL))), 34, 175, 10);
const cam = (t) => t < RISE0 ? CLOSE(t) : t < RISE1 ? P.blend(CLOSE(t), WIDE(t), eio(seg(t, RISE0, RISE1)), ss(seg(t, RISE0, RISE1 - .3))) : WIDE(t);

defineFlow({
  dur: DUR,
  fonts: ['700 168px Quicksand', '500 44px "Noto Sans KR"', '700 22px "Noto Sans KR"'],
  setup() {
    // ponytail: WebGL draws at 2/3 size, low-poly, without post (software rendering); kept frames bound the check's repeats
    return { lab: P.makeLab(W * 2 / 3, H * 2 / 3, { frame: [W, H], board: [BW, BD], cap: 64, shadow: 1024, detail: .3, post: false }), rings: PIPS.map((p) => null), kept: new Map() };
  },
  draw(g, t, read, st) {
    const { lab } = st, key = Math.round(t * 1000);
    if (!st.rings[0]) PIPS.forEach((p, i) => { st.rings[i] = lab.ring(p.go ? P.PALETTE.spent : P.PALETTE.mint); });
    if (!st.kept.has(key)) {
      lab.begin(); lab.look(cam(t));
      const still = ss(seg(t, STILL - .3, STILL)), pts = [];
      for (const p of PIPS) {
        const pop = P.popUp(t, p.popT), away = p.go ? P.goAway(t, p.vT) : null;
        if (t < p.popT || (away && away.u >= 1)) continue;
        pts.push({ p, x: p.x, z: p.z, r: P.RB * p.size * pop.s * (away ? away.s : 1), pop, away });
      }
      P.relax(pts);
      for (const q of pts) {
        const { p, pop, away } = q;
        let s = p.size * pop.s, sq = P.breathe(t, p.id, still), hop = pop.hop, expr = 'neutral', fk = 1, yaw = p.yaw, col = p.color;
        if (p === HERO) { yaw = AZ + .1; expr = t < .35 ? 'sleepy' : 'neutral'; fk *= P.blink(t, .35); }
        else if (pop.u < 1) { expr = 'surprised'; }
        if (p.go) {
          // over the limit: it sees the line coming (sad), stretches up once and shrinks away; a grey ring stays on the board
          if (t > p.vT - .3) { expr = 'sad'; fk *= P.blink(t, p.vT - .3); }
          s *= away.s; sq *= away.squash; col = p.color.clone().lerp(P.SPENT, .5 * ss(seg(t, p.vT - .3, p.vT)));
          lab.puff(q.x, q.z, seg(t, p.vT + .08, p.vT + .55), p.id);
        } else if (t > p.vT) {
          // under the limit: a small happy hop as the line passes
          const u = seg(t, p.vT, p.vT + .42); expr = 'happy'; fk *= P.blink(t, p.vT + .05);
          sq *= 1 - .09 * Math.sin(Math.PI * u); hop += .05 * P.SC * Math.sin(Math.PI * seg(t, p.vT + .12, p.vT + .4));
        }
        lab.crowd.add({ x: q.x, z: q.z, yaw, s, color: col, expr, faceK: fk, hop, squash: sq, tilt: (hash(p.id + 5) - .5) * .08 });
      }
      PIPS.forEach((p, i) => { if (p.go) lab.ringAt(st.rings[i], p.x, p.z, p.vT + .05, t); });
      // the line of judgement: a mint band crossing the board left to right
      const u = seg(t, SWEEP0 - .05, SWEEP1 + .05);
      lab.band(lerp(-BW / 2 - .4, BW / 2 + .4, u), u > 0 && u < 1 ? .85 * Math.pow(Math.sin(Math.PI * u), .5) : 0, [1, 0]);
      const k = document.createElement('canvas'); k.width = W * 2 / 3; k.height = H * 2 / 3; k.getContext('2d').drawImage(lab.render(), 0, 0);
      if (st.kept.size >= 64) st.kept.delete(st.kept.keys().next().value);
      st.kept.set(key, k);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(st.kept.get(key), 0, 0, W, H);
    P.vignette(g, W, H);

    // ———— type: left column on the hazy band, the result top right ————
    P.plate(g, 330, 215, 640, 260, ss(seg(t, .8, 1.5)));   // in the close-up the fogged board above is clean already
    P.plate(g, W - 380, 230, 560, 250, ss(seg(t, .8, 1.5)));
    const ink = P.PALETTE.ink;
    P.text(g, 'ONE PIP = ONE FILE  ·  COLOUR = SIZE', 120, 112, '700 18px Quicksand', .6, { ls: 2 });
    g.font = P.FONT.ko(44); g.fillStyle = ink; g.textAlign = 'left';
    P.text(g, '받기', 120, 160, P.FONT.label(22), .55, { ls: 2 });
    say(g, read, 'in', '파일 48개', 120, 214);
    // the rule, with the size ramp it cuts
    const f = P.fadeIn(t, 1.3);
    if (f.a > 0) {
      P.text(g, '처리', 120, 272 + f.dy, P.FONT.label(22), .55 * f.a, { ls: 2 });
      g.font = P.FONT.ko(40);
      say(g, read, 'rule', '1.5 넘으면 탈락', 120, 322 + f.dy, f.a);
      const X0 = 124, X1 = 524, Y = 346 + f.dy, xv = (v) => lerp(X0, X1, (v - .7) / 1.15);
      const gr = g.createLinearGradient(X0, 0, X1, 0); for (let i = 0; i <= 20; i++) gr.addColorStop(i / 20, P.hex(P.geneColor(.7 + i / 20 * 1.15)));
      g.save(); g.globalAlpha = f.a; g.fillStyle = gr; g.beginPath(); g.roundRect(X0, Y, X1 - X0, 12, 6); g.fill();
      g.fillStyle = 'rgba(236,230,218,.72)'; g.fillRect(xv(LIMIT), Y - 1, X1 - xv(LIMIT) + 1, 14);
      g.fillStyle = ink; g.fillRect(xv(LIMIT) - 1.5, Y - 8, 3, 28); g.restore();
    }
    // the head count: rolls down as the line passes, locks when it has crossed
    const gone = PIPS.filter((p) => p.go && t >= p.vT + .1).length, n = N - gone, locked = t >= SWEEP1 + .1;
    const fn = P.fadeIn(t, SWEEP0 - .2), RX = W - 130;
    if (fn.a > 0) {
      g.textAlign = 'right';
      P.text(g, '결과', RX, 112 + fn.dy, P.FONT.label(22), .55 * fn.a, { ls: 2, align: 'right' });
      g.font = '700 44px Quicksand'; const lw = g.measureText(` / ${N}`).width;
      P.text(g, ` / ${N}`, RX, 286 + fn.dy, '700 44px Quicksand', .45 * fn.a, { align: 'right' });
      g.font = P.FONT.num(168); g.fillStyle = ink;
      const nx = RX - lw - 8, nw = g.measureText(String(n)).width;
      if (locked) say(g, read, 'n', String(n), nx, 286 + fn.dy);
      else P.text(g, String(n), nx, 286 + fn.dy, P.FONT.num(168), fn.a, { align: 'right' });
      P.underline(g, nx - nw, 306 + fn.dy, nw, ss(seg(t, SWEEP1, SWEEP1 + .45)));
      const fo = P.fadeIn(t, SWEEP1 + .05);
      if (fo.a > 0) { g.font = P.FONT.ko(40); g.textAlign = 'right'; say(g, read, 'out', '통과한 파일', RX, 372 + fo.dy, fo.a); }
      g.textAlign = 'left';
    }
  },
});
