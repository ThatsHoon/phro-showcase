import { defineFlow } from '/core/flow.js';
import { lerp, seg, ss, eo, eio, back, hash, TAU } from '/core/lib.js';
import { Iso, PAL, FONT, tri, camMix, ground, board, plate, route, routeAt, cloud, card, cube, pin, ring, haloText } from '/themes/iso-infographic/engine.js';

const S = 28;
const KRAFT = tri('#C49A62'), ENGINE = PAL.blue, RESULT = PAL.mustard, DOC = PAL.red, STONE = PAL.stone;
const LEAF = tri('#4F8A45', .18, .24), PAPER = [tri('#FBF4E6', .1, .16), tri('#EADFC8', .1, .16)], OFF = tri('#CFC6B4', .25, .12);
const CAM0 = { x: 15.3, y: 12.7, z: -1.8, k: 27.5 }, CAM1 = { x: 16, y: 12, z: -1.8, k: 29.5 };
const LEG_A = [[7.6, 21, 0], [15, 21, 0], [15, 15.6, 0]], LEG_B = [[16.8, 14, 0], [24, 14, 0], [24, 10.7, 0]];
const ROUTE_A = [[7.2, 21], [15, 21], [15, 18.2]], ROUTE_B = [[19.2, 14], [24, 14], [24, 10.9]];
const STACK_TOP = .3 + 8 * .22, FACE_IN = 16.7, FACE_OUT = 17.7;
const T = { lift: .28, go: .6, enter: 1.45, exit: 2.3, hop: 3.05, land: 3.35 };
const KEEP_OUT = [[1.2, 16.8, 8.2, 24.4], [10.6, 9.6, 21, 20.6], [20.6, 4.6, 27.4, 11.6], [6, 19.4, 18.2, 24.8], [18, 12.4, 27.4, 17.8], [6, 0, 19.5, 8.6]];
const TREES = [];
for (let i = 0; i < 150; i++) {
  const x = 1 + hash(i * 1.7 + 3) * (S - 2), y = 1 + hash(i * 2.9 + 11) * (S - 2);
  if (KEEP_OUT.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) continue;
  if (TREES.some((q) => Math.hypot(q.x - x, q.y - y) < 1.5)) continue;
  TREES.push({ x, y, s: .75 + hash(i * 5.3) * .5 });
}

function tree(iso, { x, y, s }) {
  iso.box(x - .13, y - .13, 0, .26, .26, .6 * s, PAL.soil);
  iso.cone(x, y, .45 * s, .8 * s, 1.5 * s, LEAF, { n: 8 });
  iso.cone(x, y, 1.25 * s, .58 * s, 1.25 * s, LEAF, { n: 8 });
}

function sheets(iso, x, y, n) {
  for (let i = 0; i < n; i++) iso.box(x + (hash(i * 4.1 + y) - .5) * .16, y + (hash(i * 6.3 + x) - .5) * .16, .3 + i * .22, 1.8, 1.4, .22, PAPER[i % 2]);
}

function tray(iso) {
  plate(iso, 1.8, 17.4, 5.6, 5.8);
  iso.box(2.6, 18.2, 0, 3.6, 4.4, .3, KRAFT, { bias: -4 });
  iso.box(2.9, 18.2, .3, 3.3, .3, 2, KRAFT, { bias: -3 });
  iso.box(2.6, 18.2, .3, .3, 4.4, 2, KRAFT, { bias: -3 });
  sheets(iso, 3.4, 18.75, 5);
  sheets(iso, 3.4, 20.3, 8);
}

function engine(iso, t) {
  const work = ss(seg(t, 1.4, 1.6)) * (1 - ss(seg(t, 2.25, 2.45)));
  const q = 1 + work * .045 * Math.sin((t - 1.4) * TAU * 4.5), top = 3.8 * q, fill = seg(t, 1.5, 2.3);
  const dark = '#2B2430', done = t >= T.exit;
  plate(iso, 11.2, 10.2, 8.6, 8.6);
  iso.flat([[14, 16.7], [16, 16.7], [16, 18.2], [14, 18.2]], .05, '#D6CFC0');
  iso.flat([[17.7, 13], [19.2, 13], [19.2, 15], [17.7, 15]], .05, '#D6CFC0');
  iso.box(12.3, 11.3, 0, 5.4, 5.4, top, ENGINE, {
    decal: (I) => {
      I.face3([[14, 16.71, 0], [16, 16.71, 0], [16, 16.71, 1.3], [14, 16.71, 1.3]], null, { color: dark, out: [0, 1, 0] });
      I.face3([[17.71, 13, 0], [17.71, 15, 0], [17.71, 15, 1.3], [17.71, 13, 1.3]], null, { color: dark, out: [1, 0, 0] });
      I.face3([[13, 16.71, 2.2 * q], [17, 16.71, 2.2 * q], [17, 16.71, 3.1 * q], [13, 16.71, 3.1 * q]], null, { color: PAL.cream[0], out: [0, 1, 0] });
      if (fill > 0) I.face3([[13.15, 16.72, 2.35 * q], [13.15 + 3.7 * fill, 16.72, 2.35 * q], [13.15 + 3.7 * fill, 16.72, 2.95 * q], [13.15, 16.72, 2.95 * q]], null, { color: RESULT[1], out: [0, 1, 0] });
      for (let i = 0; i < 3; i++) I.face3([[17.71, 12 + i * 1.5, 2.3 * q], [17.71, 12.9 + i * 1.5, 2.3 * q], [17.71, 12.9 + i * 1.5, 3.1 * q], [17.71, 12 + i * 1.5, 3.1 * q]], null, { color: '#A9CBE3', out: [1, 0, 0] });
    },
  });
  iso.box(13.8, 16.7, 1.3, 2.4, .45, .28, tri('#2D6390'));
  iso.box(17.7, 12.8, 1.3, .45, 2.4, .28, tri('#2D6390'));
  iso.box(13.7, 12, top, 2.6, .5, .7, STONE);
  iso.box(13.7, 15.5, top, 2.6, .5, .7, STONE);
  iso.cyl(15, 12.1, top + 1.3, 1.1, 3.8, tri('#7FB2D9'), { axis: 'y', n: 16, spin: .4 * t + 9 * eio(seg(t, 1.35, 2.45)), stripe: (i) => (i % 4 < 2 ? null : '#F2E6D0') });
  iso.box(16.9, 11.5, top, .24, .24, 1.5, STONE);
  const blink = Math.floor((t - 1.4) * 9) % 2 === 0;
  iso.sphere(17.02, 11.62, top + 1.85, .44, done ? RESULT : work > .5 && blink ? PAL.cream : OFF);
}

function desk(iso, t) {
  plate(iso, 21.2, 5.2, 5.6, 5.8);
  iso.box(22.2, 6.2, 0, 3.6, 3.6, .8, STONE, { bias: -4 });
  iso.box(22.2, 6.2, .8, 3.6, .22, 3, PAL.cream, { bias: -2.5 });
  [1.1, 1.8, 2.5].forEach((h, i) => {
    const p = back(seg(t, T.land + .05 + i * .12, T.land + .4 + i * .12), 2);
    if (p > 0) iso.box(22.55 + i * 1.05, 6.55, .8, .8, .7, h * p, RESULT);
  });
}

function sheet(iso, p, rot, a, b) {
  iso.push(p.x, p.y, p.z, rot);
  iso.box(a, -.7, 0, b - a, 1.4, .22, DOC, {
    bias: 1.5,
    decal: (I) => { for (let i = 0; i < 3; i++) { const u = -.5 + i * .42; if (u > a && u + .2 < b) I.face3([[u, -.45, .225], [u + .2, -.45, .225], [u + .2, .45, .225], [u, .45, .225]], null, { color: '#F3CFC6', both: true }); } },
  });
  iso.pop();
}

function report(iso, p, rot, a, b, squash = 1) {
  iso.push(p.x, p.y, p.z, rot);
  iso.box(a, -.7, 0, b - a, 1.4, .16 * squash, DOC, { bias: 1.5 });
  if (b - a > .1) iso.box(a + .06, -.62, .16 * squash, b - a - .1, 1.24, .44 * squash, PAPER[0], { bias: 1.5 });
  iso.box(a, -.7, .6 * squash, b - a, 1.4, .16 * squash, DOC, {
    bias: 1.5,
    decal: (I) => { if (b - a > 1.7) I.face3([[-.5, -.4, .765 * squash], [.1, -.4, .765 * squash], [.1, .4, .765 * squash], [-.5, .4, .765 * squash]], null, { color: PAL.cream[0], both: true }); },
  });
  iso.pop();
}

function heading(pts, f) {
  const a = routeAt(pts, f - .03), b = routeAt(pts, f + .03);
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function piece(iso, t) {
  if (t < T.go) {
    const f = eio(seg(t, T.lift, T.go)), p = { x: lerp(4.3, 7.6, f), y: 21, z: lerp(STACK_TOP, 0, f) + Math.sin(f * Math.PI) * 1.1 };
    sheet(iso, p, 0, -.9, .9);
    return p;
  }
  if (t < T.enter) {
    const f = eio(seg(t, T.go, T.enter)), p = routeAt(LEG_A, f), rot = heading(LEG_A, f), b = p.y < 19 ? Math.min(.9, p.y - FACE_IN) : .9;
    if (b <= -.9) return null;
    sheet(iso, p, rot, -.9, b);
    return b > .2 ? p : null;
  }
  if (t < T.exit) return null;
  if (t < T.hop) {
    const f = eio(seg(t, T.exit, T.hop)), p = routeAt(LEG_B, f), rot = heading(LEG_B, f), a = p.x < 19.6 && p.y > 13.9 ? Math.max(-.9, FACE_OUT - p.x) : -.9;
    if (a >= .9) return null;
    report(iso, p, rot, a, .9);
    return a < -.2 ? p : null;
  }
  const f = eio(seg(t, T.hop, T.land)), u = seg(t, T.land, T.land + .4);
  const p = { x: 24, y: lerp(10.7, 8.6, f), z: lerp(0, .8, f) + Math.sin(f * Math.PI) * 1.3 };
  report(iso, p, -Math.PI / 2, -.9, .9, 1 - .24 * Math.sin(u * Math.PI) * (1 - u));
  return p;
}

function legend(g, read, t) {
  const x = 1404, y = 796, w = 462, h = 232;
  card(g, x, y, w, h);
  haloText(g, '문서에서 보고서까지', x + 30, y + 62, { font: `700 38px ${FONT}`, halo: false, read, id: 'title' });
  haloText(g, '요약 도구가 하는 일', x + 30, y + 100, { font: `500 26px ${FONT}`, halo: false, color: '#8A5A3C', read, id: 'subtitle' });
  g.fillStyle = PAL.ink; g.fillRect(x + 30, y + 122, w - 60, 1.5);
  [['입력', KRAFT, T.go], ['처리', ENGINE, T.enter], ['결과', RESULT, T.land]].forEach(([name, hue, at], i) => {
    const on = t >= at, cx = x + 50 + i * 142;
    cube(g, cx, y + 178, 21 * (on ? .55 + .45 * back(seg(t, at, at + .3), 2.4) : 1), on ? hue : OFF);
    haloText(g, name, cx + 28, y + 189, { font: `600 29px ${FONT}`, halo: false, read, id: `key-${i}` });
  });
}

defineFlow({
  dur: 4,
  fonts: [400, 500, 600, 700].map((wt) => `${wt} 30px "Noto Sans KR"`),
  draw(g, t, read) {
    const iso = new Iso(g);
    iso.cam = camMix(CAM0, CAM1, ss(t / 4));
    ground(g, iso, { z: -3.65, step: 2 });
    board(iso, 0, 0, S, S);
    TREES.forEach((q) => tree(iso, q));
    tray(iso);
    engine(iso, t);
    desk(iso, t);
    route(iso, ROUTE_A, 0, eo(seg(t, .15, .85)), { t: t * .3 });
    route(iso, ROUTE_B, 0, eo(seg(t, 1.85, 2.5)), { t: t * .3 });
    const at = piece(iso, t);
    iso.flush();
    const follow = Math.max(seg(t, T.lift, T.lift + .2) * (1 - seg(t, T.enter - .25, T.enter - .1)), seg(t, T.exit + .12, T.exit + .3) * (1 - seg(t, T.land + .15, T.land + .45)));
    if (at && follow > 0) { const [sx, sy] = iso.P(at.x, at.y, at.z + .3); ring(g, sx, sy, 62, follow, t); }
    pin(iso, 2.75, 20.4, 2.3, { id: 'in', title: '입력 문서', num: '12', unit: '건', dir: -1, up: 150, len: 50, ts: 34, ns: 60, a: seg(t, .1, .8), read });
    pin(iso, 15, 14, 6.2, { id: 'engine', title: '요약 엔진', num: '3', unit: '초', dir: 1, up: 150, len: 56, ts: 34, ns: 60, a: seg(t, 1.15, 1.85), read });
    pin(iso, 24, 6.3, 3.8, { id: 'out', title: '결과 보고서', num: '1', unit: '부', dir: 1, up: 150, len: 56, ts: 34, ns: 60, a: seg(t, 2.45, 3.15), read });
    cloud(g, 150 + t * 9, 360, 110);
    cloud(g, 1560 + t * 7, 120, 96);
    cloud(g, 560 + t * 8, 985, 100);
    legend(g, read, t);
  },
});
