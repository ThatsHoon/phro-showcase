import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eio, ss } from '/core/lib.js';
import { makeNet, makeMap } from '/themes/transit-map/map.js';

// One job as one new line on a finished map. A red pen tip leaves 받기, dives under the river, and reaches 처리, a stop
// that only the blue line served: the moment it arrives the stop becomes an interchange and its capsule falls onto the
// paper with shock rings in both colours. The tip runs on to 결과, a terminus ring lands, and the camera rises to the
// whole sheet with the new line in it. Invented network: it stands for a job, not a city.
const ST = {
  IN: [-4, 2.5, '받기', '', 1], CR: [-1.5, 2.5, '', '', 4], DO: [1, 0, '처리', '', 1], OUT: [3, -2, '결과', '', 1],
  B0: [-8, 0, '', '', 4], B1: [-5.5, 0, '', '', 4], BX: [-1, 0, '', '', 4], BY: [5, 0, '', '', 4], B4: [8, 0, '', '', 4],
  G0: [-1, -6, '', '', 4], G1: [-1, -3, '', '', 4], G2: [-1, 3.5, '', '', 4], G3: [-1, 6, '', '', 4],
  P0: [5, -6, '', '', 4], P1: [5, -3.5, '', '', 4], P2: [5, 3, '', '', 4], P3: [3, 6, '', '', 4],
  Y0: [-8, -4.5, '', '', 4], Y1: [-5, -4.5, '', '', 4], Y2: [-3, -4.5, '', '', 4],
};
const NET = makeNet({
  ST,
  LINES: [
    { id: '2', color: '#0094D8', route: ['B0', 'B1', 'BX', 'DO', 'BY', 'B4'] },
    { id: '3', color: '#2E9B48', route: ['G0', 'G1', 'BX', 'G2', 'G3'] },
    { id: '4', color: '#8A4F9E', route: ['P0', 'P1', 'BY', 'P2', 'P3'] },
    { id: '5', color: '#F0A500', route: ['Y0', 'Y1', 'Y2', 'G1'] },
    { id: '1', color: '#E3002B', route: ['IN', 'CR', 'DO', 'OUT'] },
  ],
  WATER: [{ line: [[-3.6, -9], [-3.6, -1.6], [-.2, 1.8], [-.2, 9]], outer: .81, inner: .75, tunnel: true }],
});
const T_IN = 0, T_DO = 2.0, T_OUT = 3.0;
const at = (s) => [NET.ST[s][0] * 100, NET.ST[s][1] * 100];

// camera: rides the tip with both ends of the run in view, drops low over the river, holds on the fall, rises to the sheet
function camera(t) {
  const k = (keys) => { for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) { const u = eio(seg(t, keys[i][0], keys[i + 1][0])); return keys[i][1].map((v, j) => lerp(v, keys[i + 1][1][j], u)); } return keys[keys.length - 1][1]; };
  //            t     x     y    zoom  tilt head  ap
  const c = k([[0, [-260, 210, 1.15, 24, 8, 12]], [1.0, [-170, 190, 1.25, 30, 4, 16]], [1.5, [-60, 150, 1.3, 40, 0, 22]],
    [2.15, [30, 60, 1.35, 22, -6, 12]], [3.0, [40, 20, 1.05, 14, -4, 6]], [3.6, [0, 0, .62, 0, 0, 0]]]);
  // zoom is eased in log space
  const zs = [[0, 1.15], [1.0, 1.25], [1.5, 1.3], [2.15, 1.35], [3.0, 1.05], [3.6, .62]];
  let z = zs[zs.length - 1][1];
  for (let i = 0; i < zs.length - 1; i++) if (t < zs[i + 1][0]) { z = Math.exp(lerp(Math.log(zs[i][1]), Math.log(zs[i + 1][1]), eio(seg(t, zs[i][0], zs[i + 1][0])))); break; }
  return { x: c[0], y: c[1], z, tilt: c[3], head: c[4], ap: c[5] };
}

const DATA = {
  DUR: 4, SHEET: [-1000, -800, 1000, 800],
  PHASES: [
    { path: '2', a: 'B0', b: 'B4', t0: -4, t1: -2 }, { path: '3', a: 'G0', b: 'G3', t0: -4, t1: -2 },
    { path: '4', a: 'P0', b: 'P3', t0: -4, t1: -2 }, { path: '5', a: 'Y0', b: 'G1', t0: -4, t1: -2 },
    { path: '1', a: 'IN', b: 'OUT', keys: [[T_IN, 'IN'], [T_DO, 'DO'], [T_OUT, 'OUT']] },
  ],
  camera,
  drops: { DO: true },
  noRoundel: ['2', '3', '4', '5'],
  roundelPos: { 1: [-4, 3.3] },
  // station names stay big enough to read at every zoom of this flow
  hubLabelScale: z => clamp(1.7 / z, 1.3, 2.8),
  // trains on the finished lines, one per 4 G each way
  trains(c, t, { PATHS, train }) {
    for (const id of ['2', '3', '4', '5']) { const p = PATHS[id];
      for (let s0 = 0; s0 < p.total; s0 += 400) { train(c, p, (s0 + t * 200) % p.total, p.color, 1); train(c, p, p.total - (s0 + 200 + t * 200) % p.total, p.color, 1); } }
  },
  // the terminus ring at 결과 when the tip lands
  annotations(c, t) {
    const u = seg(t, T_OUT, T_OUT + .3); if (u <= 0) return;
    const [x, y] = at('OUT'), r = 15 * (1 + .5 * (1 - ss(u)));
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#1b1c1e'; c.stroke(); c.restore();
  },
  // the cartouche: the sheet's name, printed in its corner
  furniture(c, t, view, { F, INK, MUTED }) {
    c.save(); c.fillStyle = INK; c.fillRect(-940, -740, 10, 92);
    c.font = F(800, 52); c.textBaseline = 'top'; c.fillText('작업 노선도', -910, -744);
    c.font = F(500, 24); c.fillStyle = MUTED; c.fillText('Job line map · invented network', -908, -680);
    c.restore();
  },
};

let map;
defineFlow({
  dur: 4,
  fonts: ['700 30px "Noto Sans CJK KR"', '800 30px "Noto Sans CJK KR"', '500 20px "Noto Sans CJK KR"'],
  setup() { map = makeMap({ NET, DATA, w: Math.round(W * 2 / 3), h: Math.round(H * 2 / 3), frame: [W, H] }); },
  draw(g, t, read) { map.draw(g, t, read); },
});
