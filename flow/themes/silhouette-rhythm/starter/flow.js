import { defineFlow, say, W, H } from '/core/flow.js';
import * as E from '/themes/silhouette-rhythm/engine.js';

// One job as one take-off. A bird runs across the water toward the sun, a footfall on every eighth, each leaving a ring
// that lights; its wings open wider on every beat. On the beat it leaves the water everything freezes: droplets hang from
// its toes, the crown of the last step stands in the air; only the sky keeps sinking and the camera moves around the moment.
// The words land on the dark water one per beat, each with a small ring: 받기, 처리, then 결과 on the freeze.
const B = .5, FZ = 2.5, LIFT = 2.25, Z = 12, F = 4.4;
const WORDS = [[0, '받기'], [1.0, '처리'], [FZ, '결과']];
const RUN = E.makeRunner({ x0: 0, z: Z, s: 1, t0: -.6, t1: 4,
  v: [[-.6, 1.4], [1.0, 2.3], [LIFT, 3.0], [4, 3.4]],
  steps: E.beats(-.5, LIFT + .01, .25).map(t => t - .15), sw: .15, reach: .2, lift: .17, hip: .5,
  tLift: LIFT, climb: [[2.0, 0], [LIFT, .06], [FZ, .34], [4, 2]], seed: 21 });
const SUN_SX = 1100;   // where the sun sits across a 1920 frame

function camAt(t) {
  const ts = Math.min(t, FZ), x = E.runnerState(RUN, ts).x;
  // the bird drifts from left of centre to the sun while the camera tracks it
  const sx = E.lerp(700, 1030, E.ss(ts / FZ));
  const cx = x - (sx - 960) * Z / (F * 1080);
  // inside the freeze: a lateral move with counter-yaw, so the bird holds still while the sun and the water slide behind it
  const d = E.lerp(0, -.5, E.eio(E.env(t, FZ, 4))), f = E.lerp(F, F * 1.12, E.eio(E.env(t, FZ, 4)));
  return { f, hor: .62, ch: .45, cx: cx + d, cz: 0, yaw: -d / Z };
}

let gl;
defineFlow({
  dur: 4,
  fonts: ['900 60px "Noto Sans CJK KR"'],
  setup() { gl = E.makeStage(Math.round(W * 2 / 3), Math.round(H * 2 / 3)); },
  draw(g, t, read) {
    const ts = Math.min(t, FZ), frozen = t >= FZ, cam = camAt(t);
    E.clear();
    // the footfalls written on the water: each ring lights as its foot lands, then lingers
    for (const l of RUN.land) {
      if (l.tl > ts) break;
      const glow = Math.exp(-(ts - l.tl) / .3);
      E.runwayRing(cam, l.to, Z, ts - l.tl + 1.2, glow, .8);
      E.ripple(cam, l.to, Z, ts - l.tl, true);
      E.droplets(cam, l.to, Z, ts - l.tl, 400 + l.k, 8, true);
    }
    const prog = E.env(ts, 0, LIFT);
    const P = { phi: E.flapPhi(ts, B, 0, E.lerp(-.1, .35, prog), E.lerp(.3, 1.0, prog)), sweep: E.lerp(.7, .1, prog), neckA: E.lerp(.55, .2, prog), hp: -.25, bt: .2 };
    const st = E.drawRunner(cam, RUN, ts, P, 1);
    if (ts > LIFT) {
      const last = RUN.land[RUN.land.length - 1];
      E.crown(cam, last.to, Z, 1, 0, 3);
      E.fallDrops(cam, st.x - .25, st.y - .45, Z, 22, 5, .35, (ts - LIFT) * .8);
    }
    const bt = ((t % B) + B) % B;
    E.frame({ cam, T: ts, ph: E.lerp(.15, .78, t / 4), ...E.sunAt((SUN_SX - 960) / (F * 1080), E.lerp(1.05, .45, t / 4), .062),
      pulse: frozen ? 0 : Math.exp(-bt / .12) * .7, flash: frozen ? Math.exp(-(t - FZ) / .18) : 0, rays: 1, vs: 1.8 });
    g.drawImage(gl, 0, 0, W, H);

    // words on the water, lower left, one per beat; each drops in with a small overshoot and rings the water
    g.font = '900 60px "Noto Sans CJK KR"'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let x = 112;
    WORDS.forEach(([t0, text], i) => {
      const w = g.measureText(text).width;
      if (t >= t0) {
        const u = E.env(t, t0, t0 + .22), y = 960 - (1 - E.eback(u)) * 46;
        g.fillStyle = '#FFF3E4';
        say(g, read, 'w' + i, text, x, y, E.cl(u * 1.6));
        const a = t - t0 - .12;
        if (a > 0 && a < 1.4) {
          g.save(); g.strokeStyle = '#FFD9A8'; g.globalAlpha = .55 * Math.pow(1 - a / 1.4, 2); g.lineWidth = 1.6;
          const rx = w * .35 + 120 * Math.pow(a, .6);
          g.beginPath(); g.ellipse(x + w / 2, 986, rx, rx * .09, 0, 0, E.TAU); g.stroke(); g.restore();
        }
      }
      x += w + 44;
    });
  },
});
