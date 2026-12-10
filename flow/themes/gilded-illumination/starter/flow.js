import { defineFlow } from '/core/flow.js';
import { clamp, lerp, seg, ss, eo, mulberry, track, TAU } from '/core/lib.js';
import * as G from '/themes/gilded-illumination/engine.js';

// A job in three steps, told as one night picture. A lamp carries the job up the road: the gold of each station lies
// dark until the lamp reaches it. At the last station the flame touches the great disc and its light runs back over
// everything (STYLE.md §8: "lit by a lamp", then "the touch").
const ROAD = G.catmull([[-150, 2400], [250, 2330], [620, 2262], [900, 2215], [1250, 2190], [1600, 2080], [1950, 1930], [2250, 1880], [2600, 1800], [2900, 1700], [3120, 1560], [3260, 1400], [3330, 1200]], 8);
const RL = G.arclen(ROAD);
const SUN = { x: 3850, y: 800, r: 250 };
const TOUCH = [3647, 946];                         // where the flame meets the leaf
const STEPS = [
  { text: '받기', x: 900, y: 2000, r: 165, at: 0.7, sx: 900, sy: 1660 },
  { text: '처리', x: 2250, y: 1655, r: 185, at: 1.7, sx: 2250, sy: 1240 },
  { text: '결과', x: SUN.x, y: SUN.y, r: SUN.r, at: 2.6, sx: 3850, sy: 1500 },
];
const sNear = (x) => { let bi = 0, bd = 1e9; ROAD.forEach((p, i) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; bi = i; } }); return RL[bi]; };
const S1 = sNear(900) - 260, S2 = sNear(2250) - 260, SEND = RL[RL.length - 1];   // the lamp stops beside each roundel, not on it

// the painted world, laid out once
const world = (() => {
  const R = mulberry(31), stars = [], wtri = [], far = [], mid = [], rock = [];
  let guard = 0;
  while (stars.length < 80 && guard++ < 9000) {
    const x = G.BRD + 40 + R() * (G.WW - 2 * G.BRD - 80), y = G.BRD + 30 + Math.pow(R(), 1.2) * 1550;
    if (Math.hypot(x - SUN.x, y - SUN.y) < SUN.r + 440 || stars.some((s) => Math.hypot(s.x - x, s.y - y) < 150)) continue;
    if (STEPS.some((s) => Math.abs(x - s.sx) < 460 && Math.abs(y - s.sy) < 200)) continue;
    const big = R() < .2; stars.push({ x, y, r: big ? 30 + R() * 10 : 14 + R() * 12, rot: R() * .5, n: R() < .3 ? 6 : 8 });
  }
  for (let i = 0; i < 90; i++) wtri.push([G.BRD + R() * (G.WW - 2 * G.BRD), G.BRD + Math.pow(R(), 1.1) * 1650, 2.6 + R() * 1.6, R()]);
  G.cluster(far, R, 420, 2150, 620, 240, 2, [G.PALE.lil, G.PALE.az], { pale: true });
  far.push(G.mesa(R, 1500, 2100, 560, 190, G.PALE.az));
  G.cluster(far, R, 2750, 2000, 560, 230, 2, [G.PALE.ro, G.PALE.lil], { pale: true });
  G.cluster(far, R, 4350, 2150, 760, 260, 2, [G.PALE.ve, G.PALE.az], { pale: true });
  G.cluster(mid, R, 1750, 2150, 420, 200, 1, [G.MIDP.li, G.MIDP.az]);
  G.cluster(mid, R, 4050, 2250, 560, 240, 2, [G.MIDP.ve, G.MIDP.li]);
  G.cluster(rock, R, 3330, 2300, 1100, 620, 3, [G.MIDP.ro, G.MIDP.li, G.MIDP.ro]);
  const clouds = [[1500, 760, 620, 1], [2750, 480, 520, .9], [520, 1180, 480, .85], [3000, 1240, 560, .9], [4380, 1560, 420, .8]]
    .map(([x, y, w, s]) => ({ x, y, w, s, bumps: Array.from({ length: 9 }, () => .7 + R() * .6) }));
  const trees = [[1260, 2180, 74], [1560, 2090, 82], [1740, 2028, 76], [2560, 1810, 70], [640, 2255, 62]].map(([x, y, r], i) => ({
    x, y: y - 6, r, th: 70, seed: i, cyp: false,
    fruit: Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU + i, rr = r * (.3 + .32 * ((k * 7 + i) % 3) / 2); return [Math.cos(a) * rr, Math.sin(a) * rr]; }),
  }));
  const cyps = [[1080, 2215, 30], [2800, 1740, 30], [430, 2300, 28]].map(([x, y, r], i) => ({ x, y, r, th: 0, seed: 20 + i, cyp: true, fruit: [] }));
  const meadow = [[-200, 2260], [400, 2330], [900, 2225], [1300, 2200], [1700, 2060], [2000, 1930], [2300, 1890], [2700, 1790], [3000, 1700], [3300, 1900], [3900, 2080], [4500, 2010], [5000, 2060]];
  const humps = [[-200, 1500, 2520, 130, '#2a6136'], [1300, 3100, 2450, 190, '#326f3d'], [2900, 5000, 2420, 170, '#2a6136'], [600, 2300, 2640, 90, '#3a7a44'], [3300, 4900, 2600, 100, '#3a7a44']];
  return { stars, wtri, far, mid, rock, clouds, trees, cyps, meadow, humps };
})();

// the lamp's place on the road: it rests a beat at each station, then leaves the road and rises to the disc
const lampS = track([[0, [S1 - 300]], [0.7, [S1]], [0.95, [S1]], [1.7, [S2]], [1.9, [S2]], [2.38, [SEND]]]);
function lampAt(t) {
  const q = G.alongPath(ROAD, RL, lampS(Math.min(t, 2.38))[0]), u = ss(seg(t, 2.3, 2.6));
  return [lerp(q.x, TOUCH[0], u), lerp(q.y - 96, TOUCH[1], u)];
}
// camera: close on the first station, following, then the pull back to the whole painting
const camK = track([[0, [1500, 1820, Math.log(.74)]], [1.2, [2050, 1650, Math.log(.62)]], [2.35, [G.WHOLE.x, G.WHOLE.y, Math.log(G.WHOLE.z)]]]);

function emblem(g, i, x, y, r, dim) {
  // a flat pigment mark at the heart of each roundel: a sealed letter, a wheel
  g.save(); g.globalAlpha = 1;
  if (i === 0) {
    const p = G.P2((q) => { q.rect(x - r * .42, y - r * .28, r * .84, r * .56); });
    G.paint(g, p, G.WHITE, '#cfc4ae', 8, 2.4);
    g.strokeStyle = G.INK; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - r * .42, y - r * .28); g.lineTo(x, y + r * .04); g.lineTo(x + r * .42, y - r * .28); g.stroke();
    const seal = G.P2((q) => q.arc(x, y + r * .06, r * .11, 0, TAU)); G.paint(g, seal, G.VERM, G.VERM_D, 4, 2);
  } else {
    const p = G.P2((q) => { q.arc(x, y, r * .44, 0, TAU); q.moveTo(x + r * .3, y); q.arc(x, y, r * .3, 0, TAU, true); });
    g.fillStyle = G.VERDI; g.fill(p, 'evenodd'); G.ink(g, p, 2.4); G.maskErase(g, G.P2((q) => q.arc(x, y, r * .44, 0, TAU)));
    g.strokeStyle = G.VERDI_D; g.lineWidth = 9; g.lineCap = 'round';
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + dim; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); g.stroke(); }
    const hub = G.P2((q) => q.arc(x, y, r * .09, 0, TAU)); G.paint(g, hub, G.VERM, G.VERM_D, 3, 2);
    G.pearls(g, x, y, r * .37, 12, 2.6, .9);
  }
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: ['600 60px "Noto Serif KR"', '600 60px "Noto Serif CJK KR"'],
  setup() { G.init(); },
  draw(out, t, read) {
    const [cx, cy, lz] = camK(t), cam = { x: cx, y: cy, z: Math.exp(lz), r: 0 };
    const dawn = ss(seg(t, 2.95, 3.5));                      // the light running back over the whole picture
    const g = G.begin(cam, lerp(.9, .12, dawn));
    const lamp = lampAt(t), touch = t - 2.6;

    G.drawSky(g, world.wtri);
    for (const s of world.stars) G.drawStar(g, s);
    for (const s of world.far) G.drawSpire(g, s);
    // the great disc: dark leaf; from the touch a lit region spreads over it and its rays light in turn
    G.drawSun(g, SUN, {
      dim: 1, glory: .8 * eo(seg(t, 2.85, 3.4)),
      ring: touch > 0 ? { x: TOUCH[0], y: TOUCH[1], r: 620 * eo(seg(touch, 0, .55)) } : null,
      rayDim: (k) => 1 - ss(seg(touch, .05 + ((k + 15) % 24) * .02, .2 + ((k + 15) % 24) * .02)),
    });
    for (const c of world.clouds) G.drawCloud(g, c);
    for (const s of world.mid) G.drawSpire(g, s);
    for (const s of world.rock) G.drawSpire(g, s);
    G.drawMeadow(g, world.meadow, world.humps);
    for (const T of [...world.trees, ...world.cyps]) G.drawTree(g, T, false);
    G.drawPath(g, ROAD);
    for (const T of [...world.trees, ...world.cyps]) G.drawTree(g, T, true);

    STEPS.slice(0, 2).forEach((s, i) => {
      const lit = ss(seg(t, s.at - .25, s.at + .05));
      G.roundel(g, s.x, s.y, s.r, 1, { dim: lerp(1, .12, lit) });
      emblem(g, i, s.x, s.y, s.r, i ? clamp(t - s.at, 0, .25) * 3 : 0);
    });
    STEPS.forEach((s, i) => {
      const open = eo(seg(t, s.at - .1, s.at + .22));
      G.scroll(g, s.sx, s.sy, 122, open);
      G.inscribe(g, read, `s${i}`, s.text, s.sx, s.sy + 4, 116, seg(t, s.at + .12, s.at + .4));
    });

    // the lamp: a lantern with painted rays; it goes into the disc at the touch
    const la = 1 - ss(seg(touch, .1, .5));
    if (la > 0) { G.drawLampGlory(g, lamp, la, t); g.save(); g.translate(lamp[0], lamp[1]); g.scale(2.2, 2.2); G.drawLantern(g, 0, 0, [0, -52], la, 1, t); g.restore(); }
    G.drawBorder(g, eo(seg(t, 2.9, 3.5)));

    const lights = [{ type: 'r', x: lamp[0], y: lamp[1], r: 620, a: 1.5 * la }];
    STEPS.slice(0, 2).forEach((s) => { const k = ss(seg(t, s.at - .2, s.at + .05)); if (k > 0) lights.push({ type: 'r', x: s.x, y: s.y, r: s.r * 2, a: .5 * k + .9 * k * (1 - seg(t, s.at, s.at + .5)) }); });
    if (touch > 0) {
      for (const d of [0, .18]) { const u = seg(touch - d, 0, .75); if (u > 0 && u < 1) lights.push({ type: 'o', x: TOUCH[0], y: TOUCH[1], rad: 900 * eo(u), w: 70, a: 1.5 * (1 - u) }); }
      lights.push({ type: 'r', x: SUN.x, y: SUN.y, r: 900, a: .9 * ss(seg(touch, 0, .5)) });
      const b = seg(t, 2.95, 3.5); if (b > 0 && b < 1) lights.push({ type: 'b', x: lerp(4300, -400, b), y: 1350, nx: .96, ny: .28, w: 300, a: 1.3 * Math.sin(b * Math.PI) });
    }
    G.finish(out, { lights, amb: .42 * dawn, night: lerp(.55, .3, dawn), lamps: la > 0 ? [[lamp[0], lamp[1], la]] : [] });
  },
});
