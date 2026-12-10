import { defineFlow } from '/core/flow.js';
import * as F from '/themes/flat-space-explainer/engine.js';
const { C, seg, eio, eo, lerp, spr, wob } = F;

// A job in three steps, as one line of sight: the guide's lens fires a dotted line, and each stop it reaches locks a
// ring, takes its colour and lights its mark on the ribbon. The camera pulls back from the guide to all three stops.
const ORBI = { x: 330, y: 770, s: 270 };
const STOPS = [
  { p: [800, 640], r: 64, at: 0.9, text: '받기', base: C.coral, shade: C.coralD, lab: [800, 800] },
  { p: [1210, 450], r: 112, at: 1.85, text: '처리', base: C.blue, shade: C.blueD, lab: [1210, 660] },
  { p: [1620, 290], r: 78, at: 2.8, text: '결과', base: C.cream, shade: C.creamD, lab: [1620, 468] },
];
const FIRE = 0.3;
// the title and the corner instrument stay clear of stars
const CLEAR = (x, y) => (x > 80 && x < 620 && y > 90 && y < 300) || (x > 1230 && y > 800);
const camAt = (t) => { const k = eio(seg(t, 0.15, 2.5)); return { z: F.zoomLog(1.32, 1, k), C: [lerp(760, 960, k), lerp(680, 540, k)] }; };

// a stop is a dim disc until the line reaches it; then it pops into its colour (one shade step) on its two-ring glow
function body(g, s, i, t) {
  const [x, y] = s.p, on = t >= s.at, k = on ? 1 + 0.16 * wob(t, s.at, 16, 6) : 1, r = s.r * k, path = F.circlePath(x, y, r);
  F.halo(g, x, y, r * 1.45, r * 1.9);
  if (!on) { F.shaded(g, path, C.n3, C.n2, r * 0.16, r * 0.14); return; }
  if (i === 1) F.twoTone(g, path, r * 0.16, r * 0.14, (dark) => {   // the middle stop is a little world: sea, land, a cloud
    g.fillStyle = dark ? C.blueD : C.blue; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.fillStyle = dark ? C.mintD : C.mint;
    g.fill(F.blobPath(F.polar(x - r * 0.3, y - r * 0.15, 9, (a) => r * (0.42 + 0.12 * Math.sin(a * 3 + 1)))));
    g.fill(F.blobPath(F.polar(x + r * 0.5, y + r * 0.45, 8, (a) => r * (0.3 + 0.08 * Math.sin(a * 2)))));
    F.rrect(g, x - r * 0.1, y - r * 0.62, r * 0.9, r * 0.2, r * 0.1, dark ? C.creamD : C.cream);
  });
  else {
    F.shaded(g, path, s.base, s.shade, r * 0.16, r * 0.14);
    if (i === 2) for (const [dx, dy, q] of [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.14], [0.3, -0.35, 0.09]]) F.disc(g, x + dx * r, y + dy * r, q * r, C.creamD);
    else { g.save(); g.clip(path); F.rrect(g, x - r * 1.2, y - r * 0.05, r * 2.4, r * 0.24, 0, s.shade); g.restore(); }
  }
}

defineFlow({
  dur: 4,
  fonts: ['600 30px "URW Gothic"', '400 30px "URW Gothic"', '700 30px "Noto Sans KR"'],
  draw(g, t, read) {
    const cam = camAt(t), far = F.layerOf(cam, F.LAYER.stars), sub = F.layerOf(cam, F.LAYER.subject), near = F.layerOf(cam, F.LAYER.guide);
    F.ground(g);
    far.draw(g, () => F.stars(g, 11, 260, { t, avoid: CLEAR }));
    sub.draw(g, () => STOPS.forEach((s, i) => body(g, s, i, t)));

    // the guide: the barrel steps out as it fires, the eye follows the front of the line, it smiles when the last stop locks
    const head = F.kf(t, [[FIRE, 0], [STOPS[0].at, 1], [1.15, 1], [STOPS[1].at, 2], [2.1, 2], [STOPS[2].at, 3]]);
    const aim = STOPS[Math.min(2, Math.floor(head))].p, done = STOPS[2].at;
    const P = {
      rot: -8 + 3 * Math.sin(t * 1.3) - 5 * wob(t, FIRE, 13, 5), look: [0.9, lerp(-0.2, -0.75, head / 3)],
      zoom: eio(seg(t, FIRE - 0.2, FIRE + 0.12)) * (1 - 0.6 * eio(seg(t, done, done + 0.4))),
      sq: 0.07 * seg(t, FIRE - 0.22, FIRE) * (1 - seg(t, FIRE, FIRE + 0.08)) - 0.05 * wob(t, FIRE, 15, 6),
      lid: F.blink(t, 1.4) + F.blink(t, 3.35), smile: eio(seg(t, done + 0.05, done + 0.35)), wide: 0.6 * wob(t, done, 9, 4),
      tilt: 6 * Math.sin(t * 2.1) + 16 * wob(t, done, 13, 4), ant: 10 * Math.sin(t * 2.1 - 0.9) + 20 * wob(t, done + 0.08, 11, 4),
      flick: t * 9, flame: 0.8 + 0.2 * Math.sin(t * 3),
    };
    const oy = ORBI.y + 10 * Math.sin(t * 1.6) - 26 * wob(t, done, 9, 4);
    // the sight line, leg by leg: every end goes through its own layer of the one camera
    const lens = near.at(F.orbiLens(ORBI.x, oy, ORBI.s, P)), pts = [lens, ...STOPS.map((s) => sub.at(s.p))];
    STOPS.forEach((s, i) => {
      const t0 = i ? STOPS[i - 1].at + 0.25 : FIRE;
      F.dotsAB(g, t, t0, s.at, pts[i], pts[i + 1], s.r * sub.z + 20, { d0: i ? STOPS[i - 1].r * sub.z + 20 : ORBI.s * near.z * 0.24, sp: 19, r: 4 });
    });
    near.draw(g, () => F.orbi(g, ORBI.x, oy, ORBI.s, P));

    STOPS.forEach((s, i) => {
      const [x, y] = sub.at(s.p), [lx, ly] = sub.at(s.lab);
      F.ringAt(g, read, `s${i}`, t, s.at, x, y, s.r * sub.z + 16, `STOP ${i + 1}`, s.text, lx, ly, 'center');
    });

    // screen space: the title and the corner instrument never move
    F.wipeText(g, null, null, 'ONE JOB, THREE STOPS', 124, 150, { size: 18, weight: 600, fill: C.mist, track: 3 }, eo(seg(t, 0.1, 0.5)));
    F.riseText(g, read, 'title', '작업 한 건', 120, 262, { size: 104 }, t, -0.12);
    const cur = STOPS.reduce((n, s, i) => (t >= s.at ? i : n), -1);
    F.ribbon(g, {
      x: 1280, y: 980, L: 520, tag: 'STEP', value: `${cur + 1}`, unit: 'of 3', t, t0: -0.5, cur, tLock: STOPS.map((s) => s.at),
      p: head / 3 * 0.9 + (cur === 2 ? 0.1 * eo(seg(t, done, done + 0.4)) : 0),
      stops: STOPS.map((s, i) => ({ u: (i + 1) / 3 * 0.9, glyph: (c, x, y, k, lit) => F.shaded(c, F.circlePath(x, y, 11 * k), lit ? s.base : C.n3, lit ? s.shade : C.n2, 3, 3) })),
    });
  },
});
