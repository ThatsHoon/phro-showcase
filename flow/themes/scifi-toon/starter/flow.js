import { defineFlow } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, eio, hash } from '/core/lib.js';
import * as T from '/themes/scifi-toon/toon.js';
import * as E from '/themes/scifi-toon/engine.js';

// A job in three steps, as an errand through a portal: the nervous one throws the mess in (받기),
// the portal chews on it (처리), the tidy result lands in front of the one who is not impressed (결과).
const FLOOR = 900, PX = 960, PY = 540, PR = 228;
const AX = 380, BX = 1580, BOX = [1300, FLOOR];
const T_THROW = 1.2, T_IN = 1.55, T_OUT = 2.45, T_LAND = 2.95;
const C = { wall: '#cdbde6', wall2: '#c3b1e0', seam: '#b29fd2', floor: '#7f6aa8', floor2: '#6d5a96', a: '#ff9a4d', aS: '#e0742c', b: '#3fb7b0', bS: '#2a8f8a' };

function room(t, done) {
  T.fillOnly(T.rect(-1400, -700, 4800, 1480), C.wall, { boil: 0 });
  T.fillOnly(T.rect(-1400, 640, 4800, 140), C.wall2, { boil: 0 });
  for (let x = -1100; x < 3200; x += 310) T.stroke([[x, -700], [x, 780]], 4, { line: C.seam });
  T.fillOnly(T.rect(-1400, 780, 4800, 900), C.floor, { boil: 0 });
  T.fillOnly(T.rect(-1400, 985, 4800, 700), C.floor2, { boil: 0 });
  T.stroke([[-1400, 780], [3400, 780]], 6);
  // a wall screen that has an opinion
  T.shape(T.rr(110, 190, 330, 230, 26), { fill: '#8d96a3', lw: 7, shade: () => T.fillOnly(T.rect(380, 180, 80, 250), '#6c7482', { boil: .3 }) });
  T.shape(T.rr(140, 218, 220, 174, 16), { fill: '#263a33', lw: 6 });
  const fg = done ? '#7dffb0' : '#ff8a5c';
  for (const ex of [205, 295]) T.stroke(T.arc(ex, 280, 20, 14, Math.PI * (done ? 1.1 : .1), Math.PI * (done ? 1.9 : .9), 8), 6, { line: fg });
  T.stroke(T.arc(250, done ? 326 : 358, 34, 20, Math.PI * (done ? .1 : 1.1), Math.PI * (done ? .9 : 1.9), 10), 6, { line: fg });
  T.dot(398, 250, 11, '#e8392b'); T.dot(398, 290, 11, Math.floor(t * 4) % 2 ? '#ffd23e' : '#8a6d1a');
  // shelf with glassware
  T.shape(T.rect(1490, 318, 360, 22), { fill: '#b98a4e', lw: 6 });
  [['#ff5a8a', 1540], ['#52c8e0', 1650], ['#ffd23e', 1760]].forEach(([c, x], i) => {
    const P = i === 1 ? T.rr(x - 30, 226, 60, 92, 10) : T.spline([[x - 14, 190], [x + 14, 190], [x + 14, 240], [x + 44, 312], [x - 44, 312], [x - 14, 240]]);
    T.shape(P, { fill: '#eef7f2', lw: 6, shade: () => T.fillOnly(T.rect(x - 60, 270, 120, 60), c, { boil: .3 }) });
  });
  // the device: a battered box on the floor with two prongs
  T.stroke(T.spline([[PX - 120, 850], [PX - 150, 800], [PX - 130, 760]], false), 6); T.dot(PX - 130, 760, 9, '#e8392b');
  T.stroke(T.spline([[PX + 120, 850], [PX + 150, 800], [PX + 130, 760]], false), 6); T.dot(PX + 130, 760, 9, '#e8392b');
  T.shape(T.rr(PX - 150, 838, 300, 70, 14), { fill: '#8d96a3', lw: 7, shade: () => T.fillOnly(T.rect(PX + 60, 830, 120, 90), '#6c7482', { boil: .3 }) });
  T.shape(T.rr(PX - 126, 856, 86, 30, 4), { fill: '#f3e27a', lw: 4 });
  T.dot(PX + 10, 872, 10, '#e8392b'); T.dot(PX + 44, 872, 10, '#3b6fd6');
}

// what goes in: a crumpled lump of paperwork
function junk(x, y, s, rot) {
  if (s <= .03) return;
  T.push(); T.translate(x, y); T.rotate(rot); T.scale(s);
  T.shape(T.spline([[-52, -20], [-30, -50], [8, -42], [36, -56], [56, -18], [44, 8], [58, 36], [20, 50], [-12, 40], [-40, 54], [-60, 22]]), {
    fill: '#b3a79c', lw: 7, shade: () => T.fillOnly(T.spline([[10, -70], [80, -40], [70, 70], [0, 60], [30, 10]]), '#8f8378', { boil: .3 }),
  });
  T.stroke([[-30, -22], [-6, -4], [-26, 14]], 4); T.stroke([[6, -24], [24, 2], [4, 26]], 4); T.stroke([[-14, 30], [8, 36]], 4);
  T.pop();
}
// what comes out: the same job, boxed and tied
function result(x, y, s, sq, rot) {
  T.push(); T.translate(x, y); T.rotate(rot); T.scale(s, s * sq);
  T.shape(T.rr(-74, -128, 148, 128, 10), { fill: '#fff3d6', lw: 7, shade: () => { T.fillOnly(T.rect(34, -140, 60, 150), '#e6d3a4', { boil: .3 }); T.fillOnly(T.rect(-16, -140, 32, 150), '#ff4fa3', { boil: .3 }); } });
  T.stroke([[-16, -128], [-16, 0]], 5); T.stroke([[16, -128], [16, 0]], 5);
  for (const sx of [-1, 1]) T.shape(T.spline([[0, -130], [sx * 26, -168], [sx * 58, -160], [sx * 50, -132]]), { fill: '#ff4fa3', lw: 6 });
  T.shape(T.ell(0, -132, 13, 11, 14), { fill: '#e0358a', lw: 5 });
  T.pop();
}

defineFlow({
  dur: 4,
  fonts: ['900 64px "Noto Sans KR"'],
  setup(g) { T.init(g.canvas); },
  draw(g, t, read) {
    T.frame(t);
    const tq = E.q12(t), done = t >= T_LAND;
    // camera: a medium shot on the thrower and the portal, then back to the wide that holds everything
    const cu = eio(seg(t, 2.25, 2.95)), z = Math.exp(lerp(Math.log(1.3), 0, cu));
    const shake = 9 * Math.max(0, 1 - Math.abs(t - T_OUT) / .15) + 5 * Math.max(0, 1 - Math.abs(t - T_IN) / .1);
    E.cam(lerp(640, 960, cu), lerp(560, 540, cu), z, 0, shake, t);
    T.screenRect('#1b1422');
    room(t, done);

    // the portal spins on ones; it runs fast and swells while it works
    const work = seg(t, T_IN, T_IN + .15) * (1 - seg(t, T_OUT, T_OUT + .3));
    const tp = t + 1.5 * clamp(t - T_IN, 0, T_OUT - T_IN);
    const gulp = .1 * Math.exp(-Math.max(0, t - T_IN) * 9) * (t >= T_IN) - .12 * Math.exp(-Math.max(0, t - T_OUT) * 8) * (t >= T_OUT);
    E.portal(PX, PY, PR * (1 + .05 * work * Math.sin(t * 22) - gulp), tp, { open: E.popOpen(t + .22) });

    // the one who waits: deadpan, heavy lids, one slow blink after the landing
    const pu = seg(t, T_OUT, T_LAND);
    E.critter({
      x: BX, y: FLOOR, face: -1, w: .86, h: 1.24, col: C.b, colS: C.bS, t: tq, sq: 1 + .01 * Math.sin(tq * 5),
      lid: done ? .38 : .52, blink: tq >= 3.33 && tq < 3.5, look: done ? [.55, .75] : [.7, lerp(-.1, .5, pu)],
      mouth: { sm: -.35, skew: done ? .5 : 0 }, brow: -.3, armL: [-16, 118, -10], armR: [14, 118, 10],
      wear: (top) => { T.shape([[12, top * .46], [32, top * .46], [40, top * .26], [22, top * .18], [4, top * .26]], { fill: '#e8392b', lw: 5 }); },
    });

    // the result flies out, lands with a squash, and gets its stars
    if (t >= T_OUT) {
      const [rx, ry] = E.arcPos(t, T_OUT, T_LAND, [PX + 40, PY + 60], BOX, 250);
      result(rx, ry, lerp(.3, 1, eo(pu * 2)), done ? E.landSq(t, T_LAND) : 1.18 - .18 * pu, done ? 0 : (1 - pu) * -5);
      [[-130, -190, 26], [128, -150, 20], [-104, -40, 16]].forEach(([dx, dy, r], i) =>
        E.star(BOX[0] + dx, BOX[1] + dy, r * E.pop12(t, T_LAND + .05 + i * .1, .16) * (1 + .22 * Math.sin(tq * 9 + i * 2))));
    }

    // the one who throws: nervous, sweating, then relieved
    const wind = ss(seg(tq, .9, T_THROW)) * (1 - seg(tq, T_THROW, T_THROW + .17)), thr = eo(seg(tq, T_THROW, T_THROW + .17)), wait = t >= T_IN && !done;
    const up = done ? E.pop12(t, T_LAND + .08, .25) : 0;
    const armA = (sx) => done ? [sx * lerp(20, 70, up), lerp(100, -120, up), sx * 20]
      : t < T_THROW + .34 ? [lerp(-sx * 58 - wind * 70 + thr * 190, sx * 22, seg(tq, T_THROW + .17, T_THROW + .34)), lerp(-136 + wind * 30 + thr * 70, 100, seg(tq, T_THROW + .17, T_THROW + .34)), sx * 12]
        : [sx * 26, 92, sx * 18, 1];
    E.critter({
      x: AX, y: FLOOR, s: .95, w: 1.16, h: .8, col: C.a, colS: C.aS, t: tq,
      lean: -.24 * wind + .5 * thr * (1 - seg(tq, T_THROW + .17, T_THROW + .45)), sq: (1 - .1 * wind + .12 * thr * (1 - seg(tq, T_THROW + .17, T_THROW + .4))) * (done ? E.landSq(t, T_LAND + .08) : 1),
      nerv: done ? 0 : wait ? 1 : .5, sweat: wait ? tq * 1.6 : null, eyeS: wait ? 1.14 : 1, pupil: wait ? 3.4 : 4.5,
      brow: done ? -.2 : 1, look: [.75, done ? .1 : lerp(-.5, -.1, seg(t, T_THROW, T_IN))],
      mouth: done ? { o: .55, sm: 1, w: 1.15 } : wait ? { o: .18 + .12 * (hash(Math.floor(tq * 12)) > .5), sm: -.8, w: .7 } : { o: thr > 0 && t < T_IN ? .6 : 0, sm: -.5 },
      armL: armA(-1), armR: armA(1),
    });

    // the job itself: held up, swung back, thrown, swallowed
    if (t < T_IN + .02) {
      const hold = [AX - 74 * wind, 596 + 34 * wind];
      const [jx, jy] = t < T_THROW ? hold : E.arcPos(t, T_THROW, T_IN, [AX - 74, 630], [PX, PY], 190);
      const su = seg(t, T_IN - .16, T_IN);
      junk(jx + (t < T_THROW ? (hash(Math.floor(tq * 12) * 3.3) - .5) * 4 : 0), jy, 1 - .97 * su * su, t < T_THROW ? -.2 * wind : (t - T_THROW) * 9);
    }

    // glow belongs to the portal: a flat wash while it works, a flash on the swallow and on the spit
    if (work > 0) T.screenRect('#8cff5a', .1 * work);
    if (Math.abs(t - T_IN) < .03 || Math.abs(t - T_OUT) < .03) T.screenRect('#dcffa8', .55);

    E.caption(read, 's0', '받기', AX, 492, E.pop12(t, .25));
    E.caption(read, 's1', '처리', PX, 236, E.pop12(t, T_IN + .1));
    E.caption(read, 's2', '결과', BOX[0], 640, E.pop12(t, T_LAND + .1));
  },
});
