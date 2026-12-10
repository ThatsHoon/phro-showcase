import { defineFlow } from '/core/flow.js';
import { clamp, seg, ss, eo } from '/core/lib.js';
import { W, H, cel, poly, ribbon, flutter, vgrad, rgba, hash, TAU } from '/themes/cel-anime-80s/cel.js';
import { PAL } from '/themes/cel-anime-80s/pal.js';
import { streetPlate, skylinePlate, smear, reflectPlate, drawLoop } from '/themes/cel-anime-80s/bg.js';
import { speedLines, flare, trail } from '/themes/cel-anime-80s/fx.js';
import * as A from '/themes/cel-anime-80s/engine.js';

// One job, one turn. A disk races through the night street (받기, then 처리 as the neon bands read it),
// the picture freezes into an impact frame, and the result is a held cel under a backlit title.
const HIT = 2.25, FLASH = HIT + 2 / 24, AFTER = HIT + 4 / 24;
const P = PAL.night;

// The job as a cel: flat fills, one hard shadow, one hard highlight, coloured lines, a coral accent.
function disk(c, ph, calm) {
  const rim = { c: '#ff6ad0', d: [3, 4.5] };
  for (const [len, dy, wide] of [[330, 26, 46], [250, -18, 38]]) {
    const spine = flutter(-140, dy, calm ? Math.PI * .8 : Math.PI + (dy > 0 ? -.1 : .12), len * (calm ? .7 : 1), 14, calm ? 9 : 26, 1.4, ph * TAU + dy, calm ? 70 : 14);
    cel(c, ribbon(spine, (u) => wide * Math.min(1, .35 + u * 4) * Math.sqrt(1 - u * .97)), { f: P.scarf.f, s: P.scarf.s, so: [0, -9], h: P.scarf.h, l: P.scarf.l, lw: 2.6, rim });
  }
  cel(c, poly([[-150, -155], [122, -155], [150, -127], [150, 155], [-150, 155]]), { f: P.jacket.f, s: P.jacket.s, so: [-16, -13], h: P.jacket.h, ho: [5, 4], l: P.jacket.l, lw: 3.2, rim });
  cel(c, poly([[-78, -155], [70, -155], [70, -58], [-78, -58]]), { f: P.chrome.f, s: P.chrome.s, so: [-10, -8], h: P.chrome.h, ho: [4, 3], l: P.chrome.l, lw: 2.4 });
  cel(c, poly([[14, -142], [46, -142], [46, -72], [14, -72]]), { f: P.dark.f, l: P.dark.l, lw: 2 });
  cel(c, poly([[-116, -2], [116, -2], [116, 155], [-116, 155]]), { f: P.white.f, s: P.white.s, so: [-9, -7], l: P.white.l, lw: 2.4 });
  cel(c, poly([[-116, -2], [116, -2], [116, 34], [-116, 34]]), { f: P.scarf.f, l: P.scarf.l, lw: 2.2 });
  c.fillStyle = P.white.s;
  for (const [y, w] of [[62, 170], [92, 120], [122, 150]]) c.fillRect(-92, y, w, 9);
}

function world(tape, x, plate, refl, sky) {
  const { g, e } = tape;
  vgrad(g, 0, 0, W, 720, [[0, '#0a0924'], [.55, '#261452'], [1, '#6b2a70']]);
  drawLoop(g, sky.c, sky.w, x * .08, 700 - sky.h); drawLoop(e, sky.e, sky.w, x * .08, 700 - sky.h);
  drawLoop(g, plate.c, plate.w, x, 700 - plate.h); drawLoop(e, plate.e, plate.w, x, 700 - plate.h);
  vgrad(g, 0, 700, W, 40, [[0, '#2a2240'], [1, '#1a1430']]);
  g.fillStyle = '#4a3d66'; g.fillRect(0, 738, W, 5);
  vgrad(g, 0, 743, W, H - 743, [[0, '#140d24'], [1, '#0b0716']]);
  drawLoop(g, refl.c, refl.w, x, 743); drawLoop(e, refl.e, refl.w, x, 743);
}

const shade = (g, x, y, rx) => { g.fillStyle = rgba('#05030c', .5); g.beginPath(); g.ellipse(x, y, rx, 15, 0, 0, TAU); g.fill(); };

defineFlow({
  dur: 4,
  fonts: A.FONTS,
  setup() {
    const still = streetPlate(4800, 700, 3, 'night'), moving = smear(still, 16, 8);
    return { tape: A.makeTape({ scale: .5 }), still, moving, refl: reflectPlate(moving, 340, .8), sky: skylinePlate(3840, 560, 9, 'night') };
  },
  draw(out, t, read, S) {
    const { tape } = S, { g, e } = tape;
    tape.begin();
    let over = {};
    const fr = A.f12(t);

    if (t < AFTER) {
      // the ride, frozen on its last drawing while the impact frame and the flash pass
      const rt = Math.min(t, HIT - 1 / 24), rf = A.f12(rt);
      const rush = seg(rt, 1.1, 2), wind = ss(seg(rt, 1.9, HIT));
      const x = -(900 * rt + 390 * rush ** 3 + 1300 * Math.max(0, rt - 2));
      const bob = (hash(rf * 1.3) - .5) * 9 + Math.sin(rf * 1.9) * 5;
      const X = 880 + Math.sin(A.q12(rt) * .9) * 22 - 110 * wind, Y = 500 + bob - 26 * wind, rot = -.1 - .16 * wind;
      const pose = (c, s = 1.12) => { c.translate(X, Y); c.rotate(rot); c.scale(s, s); disk(c, (rf % 4) / 4, false); };
      if (t >= HIT && t < FLASH) {
        over = A.impact(tape, (c) => { c.translate(150, -20); pose(c, 1.3); }, { cx: X + 150, cy: Y - 20 });
      } else {
        world(tape, x, S.moving, S.refl, S.sky);
        speedLines(g, rf, { type: 'h', n: 20 + 40 * rush, col: '#8f7cc8', a: .25 + .3 * rush, hmax: 3 + 4 * rush, seed: 7 });
        if (wind > 0) speedLines(g, rf, { type: 'radial', cx: X, cy: Y, n: 110, col: '#ffffff', a: .8 * wind, r0: 300, seed: 51 });
        shade(g, X, 930, 230);
        const pts = [];
        for (let k = 0; k < 24; k++) { const kf = A.f12(rt - k * .03); pts.push([X - 190 - k * (30 + 26 * rush), Y + 60 + (hash(kf * 1.3) - .5) * 9 + Math.sin(kf * 1.9) * 5]); }
        trail(g, e, pts, '#35e7ff', 7);
        tape.layer((c) => { c.save(); pose(c); c.restore(); A.lightBands(c, rt, { speed: 1300 + 900 * rush }); });
        if (t >= FLASH) { g.fillStyle = '#fff8f0'; g.fillRect(0, 0, W, H); flare(e, X, Y, 1.1, '#fff0d0', { streak: 2200 }); over = { bloom: 1.1 }; }
      }
    } else {
      // the result: the street has stopped, the cel is held, the title glows through the frame
      const lt = t - AFTER, land = A.q12(lt), k = Math.exp(-land * 7) * Math.cos(land * 16);
      A.frame(tape, 1 + .05 * eo(seg(lt, 0, 3.6 - AFTER)), 760, 560);
      world(tape, -2330, S.still, S.refl, S.sky);
      g.fillStyle = rgba('#07041a', .68); g.fillRect(0, 0, W, H);
      e.fillStyle = rgba('#000000', .62); e.fillRect(0, 0, W, H);
      shade(g, 450, 930, 210);
      tape.layer((c) => { c.translate(450, 590 + 26 * k); c.rotate(.07 - .2 * k); c.scale(1.16 + .3 * k, 1.16 + .3 * k); disk(c, (fr % 6) / 6, true); });
      const on = A.flicker(lt - .1);
      const box = A.chromeTitle(tape, '결과', 1190, 640, 350, { on });
      const ok = A.chromeTitle(tape, 'OK', 1590, 850, 150, { on: A.flicker(lt - .55), font: `italic 800 150px ${A.LATIN}`, slant: 0, flat: '#ff2a3a', neon: '#5a0a1e' });
      if (on === 1) read('result', '결과', box.x, box.y, box.w, box.h);
      if (A.flicker(lt - .55) === 1) read('ok', 'OK', ok.x, ok.y, ok.w, ok.h);
      A.sweep(tape, 700 + seg(lt, .35, 1.25) * 1300, 300, 400, 90, .26);
      const glint = Math.sin(seg(lt, 1.0, 1.5) * Math.PI);
      if (glint > 0) flare(e, 930, 370, .6 * glint, '#bfe6ff', { ghosts: false, streak: 700 });
      A.unframe(tape);
      const haze = .5 * Math.exp(-lt * 7);
      if (haze > .01) { g.fillStyle = rgba('#fff8f0', haze); g.fillRect(0, 0, W, H); }
    }

    if (t < 1.15) A.subtitle(tape, read, 'take', '받기');
    else if (t < AFTER) A.subtitle(tape, read, 'work', '처리');
    tape.print(out, t, over);
  },
});
