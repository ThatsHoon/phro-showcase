import { defineFlow, say, W, H } from '/core/flow.js';
import { clamp, lerp, seg, ss, eio, mulberry, hash } from '/core/lib.js';
import { COL, smooth, circle } from '/themes/stained-glass/glass.js';
import { setWindow, roundel } from '/themes/stained-glass/window.js';
import { makeLayers, renderScene, toFrame } from '/themes/stained-glass/scene.js';

// One job as one lancet. The sun's band crosses the pane and wakes a medallion of loose gold shards (받기);
// the shards slide along the leads into a sun, one group per beat, each closed by a weld spark (처리);
// the last weld swaps the dull centre for gold, and the camera pulls back to the whole window and its patch on the floor (결과).
setWindow({ lancets: [0], rose: false });
const MC = [0, 110], MR = 92, DISC = 40, RAYS = 12;
const WELDS = [1.75, 2.05, 2.35, 2.65], DONE = 2.75;
const WORDS = [[0, '받기'], [1.35, '처리'], [DONE, '결과']];
const step = (t, fps = 8) => Math.floor(t * fps + 1e-6) / fps;   // glass moves in held steps
const key = (t, ks, e = eio) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [t0, v0] = ks[i], [t1, v1] = ks[i + 1]; if (t < t1) { const u = e(seg(t, t0, t1)); return Array.isArray(v0) ? v0.map((x, j) => lerp(x, v1[j], u)) : lerp(v0, v1, u); } } return ks[ks.length - 1][1]; };

// each ray: its cut, where it lies loose (offset, turn), the group that leads it home
const rnd = mulberry(23);
const RAY = Array.from({ length: RAYS }, (_, k) => {
  const a = k / RAYS * Math.PI * 2, a0 = a - .16, a1 = a + .16, r1 = DISC * (k % 2 ? 1.5 : 1.75), r0 = DISC * 1.06;
  const path = smooth([[Math.cos(a0) * r0, Math.sin(a0) * r0, 1], [Math.cos(a) * r1, Math.sin(a) * r1, 1], [Math.cos(a1) * r0, Math.sin(a1) * r0, 1]]);
  const c = [Math.cos(a) * (r0 + r1) / 2, Math.sin(a) * (r0 + r1) / 2];
  const ang = rnd() * Math.PI * 2, d = 18 + rnd() * 34;
  return { path, c, dir: [Math.cos(a), Math.sin(a)], off: [Math.cos(ang) * d, Math.sin(ang) * d], rot: (rnd() - .5) * 2.6, grp: k % 4, id: 6100 + k };
});

function medallion(t) {
  const ts = step(t);
  return (P) => {
    roundel(P, MC[0], MC[1], MR, COL.ruby, 6000);
    P.save(); P.g.clip(circle(MC[0], MC[1], MR - 3)); if (P.s !== P.g) P.s.clip(circle(MC[0], MC[1], MR - 3));
    // the centre: dull white glass until the last weld, then gold (a swapped piece, never a fade)
    P.piece(circle(MC[0], MC[1], DISC), ts >= DONE ? COL.gold2 : COL.steel2, { id: 6090, lead: 4.5, matW: 7 });
    for (const r of RAY) {
      const w = WELDS[r.grp], u = ss(seg(ts, w - .4, w)), loose = 1 - u;
      const rattle = loose > .99 ? [(hash(ts * 8 + r.id) - .5) * 3, (hash(ts * 8 + r.id * 1.7) - .5) * 3] : [0, 0];
      const bump = Math.sin(u * Math.PI) * 7;   // a small outward bump along the lead as it seats
      P.save();
      P.translate(MC[0] + r.c[0] + r.off[0] * loose + r.dir[0] * bump + rattle[0], MC[1] + r.c[1] + r.off[1] * loose + r.dir[1] * bump + rattle[1]);
      P.rotate(r.rot * loose); P.translate(-r.c[0], -r.c[1]);
      P.piece(r.path, COL.gold, { id: r.id, lead: 3, mat: false });
      P.restore();
    }
    P.restore();
    // the scroll the words are painted on, white glass with curled ends
    P.piece(smooth([[-104, 300], [-80, 296], [0, 304], [80, 296], [104, 300], [96, 330], [104, 362], [80, 366], [0, 358], [-80, 366], [-104, 362], [-96, 330]]), COL.white, { id: 6200, lead: 5, matW: 8 });
  };
}

function state(t) {
  const DAWN = [.7, .83, 1.0], NOON = [1, .97, .9], AFT = [1, .84, .6];
  const pts = [];
  WELDS.forEach((w, i) => { const u = seg(t, w, w + .45); if (u > 0 && u < 1) { const r = RAY[i]; pts.push([MC[0] + r.c[0], MC[1] + r.c[1], 16, 5 * (1 - u) ** 2, [1, .8, .5]]); } });
  const f = seg(t, DONE, DONE + .7); if (f > 0) pts.push([MC[0], MC[1], 40 + 60 * f, .5 + 3.5 * (1 - f) ** 2, [1, .82, .45]]);
  return {
    time: t, cam: camAt(t),
    sunU: lerp(-140, 0, ss(seg(t, 0, .8))), bandW: lerp(40, 360, ss(seg(t, 0, .8))), skew: lerp(.45, .06, ss(seg(t, 0, .8))),
    sunI: 2.5 * (1 + .05 * Math.sin(t * 5.1) * Math.sin(t * 1.9)), sunCol: key(t, [[0, DAWN], [DONE, NOON], [4, AFT]]),
    sx: .16, sz: lerp(1.3, 1.0, t / 4), skyI: .3, skyCol: [.55, .65, .9], amb: lerp(.14, .18, seg(t, 0, 1.2)), ambCol: [.8, .78, .85],
    floorMode: 1, floor: { camD: 2600, eyeH: 320 }, pm: [-700, 0, 1400, 1900], tints: [[.95, .6, .4]],
    lancets: [{ after: medallion(t), bars: [450, -150] }], pts,
  };
}

// A slow linear push while the pane wakes and mends, then one eased pull-back; zoom in log space.
function camAt(t) {
  if (t < DONE) { const u = t / DONE; return [0, lerp(200, 152, u), Math.exp(lerp(Math.log(1.42), Math.log(1.84), u))]; }
  const u = eio(seg(t, DONE, 3.55));
  return [0, lerp(152, 330, u), Math.exp(lerp(Math.log(1.84), Math.log(.64), u))];
}

let layers;
defineFlow({
  dur: 4,
  fonts: ['700 48px "Noto Serif CJK KR"'],
  setup() { layers = makeLayers(Math.round(W * 2 / 3), Math.round(H * 2 / 3)); },
  draw(g, t, read) {
    const st = state(t);
    renderScene(layers, st);
    g.drawImage(layers.canvas, 0, 0, W, H);
    // the word, painted in grisaille on the white-glass scroll
    const word = WORDS.filter(([t0]) => step(t) >= t0).at(-1)[1], [x, y] = toFrame(st.cam, [0, 334], W, H);
    g.font = `700 ${Math.round(44 * st.cam[2])}px "Noto Serif CJK KR"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(44,26,12,.92)'; g.globalCompositeOperation = 'multiply';
    say(g, read, 'word', word, x, y);
    g.globalCompositeOperation = 'source-over';
  },
});
