import { defineFlow } from '/core/flow.js';
import { clamp, lerp, seg, eio, eo, mulberry } from '/core/lib.js';
import * as WC from '/themes/woodcut/index.js';
import * as ST from '/themes/woodcut/stage.js';

// One job, told as one lamp. It comes in as a bare outline in uncut black (받기), the knife works its form
// cut by cut (처리), and then it is lit: the light itself is carved, and the one colour burns in the glass (결과).
const CX = 960, GROUND = 800, LY = 560;                       // lamp axis, ground line, the flame
const T_WORK = 1.2, T_LIT = 2.4;
const COPPER = '#C8502A';

const ROOF = [[790, 420], [1130, 420], [1040, 318], [880, 318]];
const CAP = WC.rect(920, 282, 80, 36);
const BODY = [WC.rect(830, 420, 260, 300), WC.rect(872, 458, 176, 224)];      // a frame: the glass is a hole
const GLASS = WC.rect(872, 458, 176, 224);
const BASE = [[810, 720], [1110, 720], [1150, GROUND], [770, GROUND]];
const HANDLE = WC.spline([[900, 290], [880, 200], [960, 150], [1040, 200], [1020, 290]], 4);
const FLAME = WC.spline([[CX, LY - 86], [CX + 34, LY - 20], [CX + 26, LY + 40], [CX, LY + 62], [CX - 26, LY + 40], [CX - 34, LY - 20]], 4, true);

let S = null;
function build() {
  const rnd = mulberry(30);
  const L = WC.light(-0.55, -0.7, 0.35);
  const up = (y0, y1) => (x, y) => clamp((y1 - y) / (y1 - y0));          // carved from the ground up
  const part = (polys, o) => WC.shape(polys, { light: L, sp: 9, halo: 7, R: 46, lo: 0.22, seed: 4, ...o });
  const out = {
    // the outline is cut first, coarse; the form after it, fine
    base: part([BASE], { dir: 0.05, reveal: { t0: -0.5, t1: 1.5, key: up(720, GROUND), speed: 700 } }),
    body: part(BODY, { dir: Math.PI / 2, reveal: { t0: -0.2, t1: 2.0, key: up(420, 720), speed: 700 } }),
    roof: part([ROOF], { dir: 0.0, sp: 8, reveal: { t0: 0.5, t1: 2.2, key: up(318, 420), speed: 700 } }),
    cap: part([CAP], { halo: 5, reveal: { t0: 1.0, t1: 2.2, key: up(282, 318), speed: 500 } }),
    handle: WC.cutAlong(HANDLE, { w: 9, kind: 'v', seg: [50, 120], seed: 9, reveal: { t0: 1.3, t1: 2.2, speed: 600 } }),
    horizon: WC.cutAlong([[-200, GROUND + 6], [2200, GROUND + 6]], { w: (u) => 5 + 9 * Math.sin(u * 37) ** 2, kind: 'u', seg: [120, 320], gap: [6, 30], seed: 2 }),
    // the light: the glass is cut clean away, rays run out from the flame, the ground takes the light after them
    glass: WC.hatch(new WC.Region([GLASS]), { dir: WC.dirRadial(CX, LY), tone: () => 1, sp: 7, wmax: 9, seg: [60, 160], gap: [0, 1], seed: 5, reveal: { t0: T_LIT, t1: T_LIT + 0.25, key: (x, y) => Math.hypot(x - CX, y - LY) / 150, speed: 1400 } }),
    rays: WC.rays(CX, LY, { n: 54, r0: 250, r1: [470, 1050], w: 20, jit: 0.7, bend: 0.03, seed: 7, a0: Math.PI - 0.22, a1: 2 * Math.PI + 0.22, reveal: { t0: T_LIT + 0.05, t1: T_LIT + 0.75, jit: 0.35 } }),
    ground: WC.hatch(new WC.Region([WC.rect(-100, GROUND + 26, 2120, 200)], { res: 3 }), {
      dir: WC.dirAngle(0.02), tone: (x, y) => clamp(1.05 - Math.abs(x - CX) / 900 - (y - GROUND) / 420), sp: 12, lo: 0.3, seg: [70, 220], seed: 8,
      reveal: { t0: T_LIT + 0.3, t1: T_LIT + 1.05, key: (x) => Math.abs(x - CX) / 1000, speed: 900 } }),
    snow: Array.from({ length: 150 }, () => [rnd() * 2100 - 90, rnd() * 900, 4 + rnd() * 6, 0.6 + rnd() * 0.8]),
  };
  return out;
}

defineFlow({
  dur: 4,
  fonts: [`700 52px ${ST.SERIF}`],
  setup() { S = build(); ST.printer(); },
  draw(g, t, read) {
    const t2 = Math.floor(t * 12 + 1e-6) / 12;                 // snow is re-cut on twos; the knife and the camera run on ones
    const m = ST.m, c = ST.c;
    // one pull-back, from the lamp to the whole plate, finished as the light reaches the edges
    const z = Math.exp(lerp(Math.log(1.55), 0, eio(seg(t, 0.2, 3.3))));
    ST.begin({ x: CX, y: lerp(530, 492, eio(seg(t, 0.2, 3.3))), z });
    // snow falls through the dark; cuts that land inside the light are simply gone
    const lit = eo(seg(t, T_LIT, T_LIT + 0.8)) * 760;
    const fl = S.snow.map(([x, y, r, v]) => [x + Math.sin(y * 0.02 + t2 * 1.3) * 14, (y + t2 * 90 * v) % 790 - 20, r])
      .filter(([x, y]) => Math.hypot(x - CX, y - LY) > Math.max(300, lit) && !(x > 760 && x < 1160 && y > 130));
    WC.drawStrokes(m, WC.flecks(fl, { seed: 3, angle: 1.35 }));
    WC.drawStrokes(m, S.horizon);
    WC.drawStrokes(m, S.rays, { t });
    WC.drawStrokes(m, S.ground, { t });
    WC.drawStrokes(m, S.handle, { t });
    for (const k of ['base', 'body', 'roof', 'cap']) S[k].draw(m, t);
    if (t >= T_LIT) {
      WC.drawStrokes(m, S.glass, { t });
      WC.fillPoly(m, [FLAME], '#fff');                          // the flame is bare paper; the colour sits in it
      // the one colour: floods the glass and the roots of the rays at the peak, then withdraws to the flame
      const flood = eo(seg(t, T_LIT, T_LIT + 0.35)) * (1 - eio(seg(t, T_LIT + 0.7, T_LIT + 1.2)));
      if (flood > 0.01) WC.plate(c, [WC.ellipse(CX, LY, 150 + 330 * flood, 150 + 330 * flood)], 0.85 * flood);
      WC.plate(c, [FLAME], 1);
    }
    ST.end();
    const [id, s] = t < T_WORK ? ['in', '받기'] : t < T_LIT ? ['work', '처리'] : ['out', '결과'];
    const b = ST.caption(s, 1);
    read(id, s, ...b);
    // a new impression at the turn: two frames out of register
    ST.print(g, { seed: 4, inkSeed: t < T_LIT ? 4 : 9, plate: COPPER, reg: t >= T_LIT && t < T_LIT + 0.09 ? [9, 5] : [3, 2] });
  },
});
