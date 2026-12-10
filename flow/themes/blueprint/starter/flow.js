import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, eio, eo, back, lerp } from '/core/lib.js';
import { inkC, fxC, ovC, setCam, clear, proj, nibs, line, solid, hatch, text, dim, rect, circ, gearPts, xf, LW, FONT, cam, fxShadow } from '/themes/blueprint/draw.js';
import { makePaper } from '/themes/blueprint/paper.js';
import { SW, SH, border, titleBlock, stamp, textBox } from '/themes/blueprint/sheet.js';

// One job through one machine, on one sheet. It is drafted in order (centre lines, outlines, detail, hatching,
// a dimension); at the turn the flat elevation gains depth, the gears step and the job comes out; a stamp gives the verdict.
const X = 1400, G = 1600;                                   // the machine's axis and the ground line
const HOUSE = rect(1150, 1150, 1650, 1560), BASE = rect(1090, 1560, 1710, 1600);
const HOPPER = [[1240, 880], [1560, 880], [1470, 1150], [1330, 1150]];
const CHUTE = [[1650, 1420], [1840, 1486], [1840, 1526], [1650, 1480]];
const TRAY = rect(1840, 1540, 2180, 1600);
const GEAR = { x: 1400, y: 1362, T: 24, m: 10 }, PIN = { x: 1560, y: 1420, T: 10, m: 10 };
const TURN = 1.75, OUT = 2.75, LAND = 3.08, STAMP = 3.4;
const draw = (t, a, b) => seg(t, a, b);

// the job: a crate. Where it is, and whether it is inside the housing (then it is a hidden line)
function crate(t) {
  if (t < TURN + .1) return { x: X, y: 968 - 26 * Math.sin(clamp((t - TURN + .25) / .35) * Math.PI) * (t > TURN - .25 ? 1 : 0), in: false };   // a small lift before the drop
  if (t < TURN + .5) { const u = (t - TURN - .1) / .4; return { x: X, y: lerp(968, 1290, u * u), in: u > .45 }; }
  if (t < OUT) return { x: lerp(X, 1560, eio((t - TURN - .5) / (OUT - TURN - .5))), y: lerp(1290, 1440, eio((t - TURN - .5) / (OUT - TURN - .5))), in: true };
  const u = clamp((t - OUT) / (LAND - OUT)), k = back(u, 1.4);
  return { x: lerp(1560, 2010, k), y: lerp(1440, 1470, eo(u)), in: u < .3 };
}

const Q = .75;
let comp, out;
defineFlow({
  dur: 4,
  fonts: ['400 60px "Noto Sans KR"', '700 60px "Liberation Sans"'],
  // the paper pass runs in software: it is rendered at three quarters of the frame and printed up (the lines of a blueprint are soft anyway)
  setup() { out = document.createElement('canvas'); out.width = W * Q; out.height = H * Q; comp = makePaper(out, W * Q, H * Q); },
  draw(g, t, read) {
    // camera: medium on the figure while it is drafted, then back until the tray and the title block are in frame
    const pull = eio(seg(t, TURN - .25, OUT)), bump = t >= STAMP ? 7 * Math.exp(-(t - STAMP) / .06) : 0;
    setCam({ x: lerp(1500, 1720, pull), y: lerp(1230, 1380, pull) + bump, z: Math.exp(lerp(Math.log(.98), Math.log(.66), pull)) });
    proj.k = .5 * eio(seg(t, TURN, TURN + .55));
    clear();
    border(1);
    titleBlock({ title: 'JOB 0412', by: 'FLOW', date: '2026', no: 'J-0412', scale: '1 : 4', sheet: '1 OF 1', u: 1 });
    // centre lines first
    line([[X, 800], [X, G + 40]], { w: LW.hair, dash: 'center', v: .75, u: draw(t, -.5, .1) });
    line([[1100, GEAR.y], [1700, GEAR.y]], { w: LW.hair, dash: 'center', v: .75, u: draw(t, -.3, .3) });
    // ground
    line([[900, G], [2330, G]], { w: LW.det, u: draw(t, -.5, .5) });
    hatch(rect(900, G, 2330, G + 26), { sp: 16, u: draw(t, .2, 1.2), v: .7 });
    // outlines
    solid(TRAY, { th: 200, u: draw(t, .55, 1.0) });
    solid(BASE, { th: 220, u: draw(t, -.2, .45) });
    solid(CHUTE, { th: 120, d0: 40, w: LW.det, u: draw(t, .45, .9) });
    solid(HOUSE, { th: 200, u: draw(t, -.4, .5) });
    solid(HOPPER, { th: 200, u: draw(t, -.1, .7) });
    // detail: two gears that mesh, stepping one tooth per twelfth of a second after the turn
    const n = Math.max(0, (t - TURN - .45) * 12), step = t < LAND ? Math.floor(n) + eo((n % 1) / .35) : Math.floor((LAND - TURN - .45) * 12) + 1;
    const a = step * Math.PI * 2 / GEAR.T, ug = draw(t, .6, 1.25);
    line(gearPts(GEAR.x, GEAR.y, GEAR.T, GEAR.m, a), { w: LW.det, closed: true, u: ug });
    line(circ(GEAR.x, GEAR.y, 62), { w: LW.thin, u: ug }); line(circ(GEAR.x, GEAR.y, 16), { w: LW.thin, u: ug });
    for (let i = 0; i < 6; i++) { const b = a + i * Math.PI / 3; line([[GEAR.x + Math.cos(b) * 16, GEAR.y + Math.sin(b) * 16], [GEAR.x + Math.cos(b) * 62, GEAR.y + Math.sin(b) * 62]], { w: LW.thin, u: ug, nib: false }); }
    const pa = Math.atan2(PIN.y - GEAR.y, PIN.x - GEAR.x), b = Math.PI + pa - (a - pa) * GEAR.T / PIN.T + Math.PI / PIN.T;
    line(gearPts(PIN.x, PIN.y, PIN.T, PIN.m, b), { w: LW.det, closed: true, u: draw(t, .8, 1.35) });
    line(circ(PIN.x, PIN.y, 12), { w: LW.thin, u: draw(t, .8, 1.35) });
    hatch(rect(1150, 1520, 1650, 1560), { sp: 12, u: draw(t, 1.0, 1.5) });
    // the job
    const c = crate(t), box = xf(rect(-60, -60, 60, 60), c.x, c.y), uc = draw(t, .15, .6);
    if (c.in) line(box, { w: LW.det, closed: true, dash: 'hidden', d: 60 });
    else {
      if (t > OUT) fxShadow(xf(rect(-60, 40, 76, 78), c.x, c.y), .35 * (1 - seg(t, OUT, LAND) * .5), 10);
      solid(box, { th: 120, d0: 40, w: LW.out, u: uc });
      if (t > LAND) { hatch(box, { sp: 13, d: 40, u: draw(t, LAND, LAND + .3) }); }
    }
    // a live dimension: how far the job still has to go
    const left = Math.round(Math.max(0, 2010 - c.x) + Math.max(0, 1470 - c.y));
    if (1470 - c.y > 50) dim([1010, c.y + 60], [1010, 1530], 0, String(left * 2), { u: draw(t, .9, 1.4), size: 30 });
    dim([1240, 880], [1560, 880], -64, '640', { u: draw(t, 1.1, 1.55), size: 28 });
    // lettering, written on left to right
    const L = [['recv', '받기', 1690, 990, 64, .55, [1548, 968]], ['proc', '처리', 1790, 1262, 64, 1.15, [1650, 1240]], ['done', '결과', 2070, 1296, 84, LAND - .05, null]];
    for (const [id, str, x, y, size, at, from] of L) {
      const u = seg(t, at, at + .3); if (u <= 0) continue;
      const o = { size, align: from ? 'left' : 'center' };
      if (from) line([from, [x - 16, y - size * .34]], { w: LW.hair, u: seg(t, at - .15, at + .1), nib: false });
      text(str, x, y, { ...o, u });
      if (u >= 1) read(id, str, ...textBox(str, x, y, o));
    }
    text('FIG. 1', 1180, G + 96, { size: 44, ls: 5, u: draw(t, .1, .5) });
    // the verdict: the only colour that is not blue
    if (t >= STAMP) { const s = 1 + .5 * Math.exp(-(t - STAMP) / .05), b2 = stamp(2640, 2062, 1.0 * s, .95, '완료'); if (t >= STAMP + .1) read('stamp', '완료', ...b2); }
    nibs();
    comp(inkC, fxC, ovC, { sheet: [SW, SH], cam: { ...cam, z: cam.z * Q }, seed: 3 });
    g.imageSmoothingQuality = 'high'; g.drawImage(out, 0, 0, W, H);
  },
});
