import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, lerp, mulberry } from '/core/lib.js';
import * as K from '/themes/microscope/engine.js';

// One job: a capture of a work queue lies on the bench (받기); the camera dives into it, a circle is drawn and a scan
// front counts the finished tiles inside it pixel by pixel (처리); the share lands as the reading (결과).
// The capture here is a stand-in drawn in code. A real flow loads its own capture in setup:
//   const img = await loadImage('assets/queue.png');   and passes it as the plate instead of placeholder().

const CW = 3840, CH = 2400;                                  // a 2x capture of a 1920x1200 screen
const DONE = [74, 111, 165], WAIT = [218, 218, 214];
const GX = 640, GY = 420, PITCH = 31, TILE = 23, COLS = 100, ROWS = 40;

function placeholder() {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const x = c.getContext('2d'), rnd = mulberry(7);
  x.fillStyle = '#F7F7F5'; x.fillRect(0, 0, CW, CH);
  x.fillStyle = '#E6E5E1'; x.fillRect(0, 0, CW, 120);
  ['#C9C7C2', '#C9C7C2', '#C9C7C2'].forEach((f, i) => { x.fillStyle = f; x.beginPath(); x.arc(60 + i * 56, 60, 18, 0, 7); x.fill(); });
  x.fillStyle = '#9A978F'; x.font = '500 40px "Ubuntu Sans Mono"'; x.fillText('PLACEHOLDER CAPTURE  /  pass assets/<screen>.png', 260, 74);
  x.fillStyle = '#EEEDEA'; x.fillRect(0, 120, 520, CH - 120);
  for (let i = 0; i < 9; i++) { x.fillStyle = i === 2 ? '#CFCDC8' : '#DEDCD7'; x.beginPath(); x.roundRect(60, 220 + i * 110, 300 + (i * 53) % 120, 40, 10); x.fill(); }
  x.fillStyle = '#D6D4CF'; x.beginPath(); x.roundRect(GX, 230, 900, 70, 12); x.fill();
  x.fillStyle = '#E3E1DC'; x.beginPath(); x.roundRect(GX + 940, 240, 520, 50, 12); x.fill();
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    const p = 0.82 - 0.62 * (q / COLS) + 0.12 * Math.sin(r * 0.7 + q * 0.31);   // finished work thins out to the right
    x.fillStyle = `rgb(${(rnd() < p ? DONE : WAIT).join(',')})`;
    x.beginPath(); x.roundRect(GX + q * PITCH, GY + r * PITCH, TILE, TILE, 4); x.fill();
  }
  for (let i = 0; i < 4; i++) { x.fillStyle = '#E3E1DC'; x.beginPath(); x.roundRect(GX, 1760 + i * 90, 2400 - i * 380, 44, 10); x.fill(); }
  return c;
}

const FOV0 = 5200, CIRC = [1310, 1000], R = 236;
const T = { dive: 0.8, land: 1.85, circ: 1.95, scan: 2.3, landR: 3.2 };
const camAt = K.camera([
  K.key(0, [CW / 2, CH / 2], [960, 540], FOV0, 7, 'lin'),
  K.key(T.dive, [CW / 2, CH / 2], [960, 540], 4950, 6.4),
  K.key(T.land, CIRC, [1060, 540], 1250, 0, 'lin'),
  K.key(4, CIRC, [1060, 540], 1190, 0.4),
]);

defineFlow({
  dur: 4,
  fonts: K.FONTS,
  setup() {
    const img = placeholder(), plate = { img, x: 0, y: 0, s: 1 };
    const cnt = K.count(img, plate, CIRC, R, (r, g, b) => b > r + 40, { inside: (r, g, b) => r < 236 });
    return { S: K.scope(), plates: [plate], cnt, OBJ: K.objectives(camAt, 4, FOV0) };
  },
  draw(g, t, read, { S, plates, cnt, OBJ }) {
    const c = camAt(t);
    const front = seg(t, T.scan, T.landR - 0.2);
    const mask = { ...cnt.mask, alpha: t > T.scan ? lerp(0.95, 0.6, ss(seg(t, T.landR, T.landR + 0.6))) : 0, clip: { c: CIRC, r: R, front, th: c.th } };
    K.specimen(S, c, t, plates, [mask]);
    K.composite(g, S, K.focus(t, OBJ, { rack: 6, rackEnd: 0.7, land: T.land, sweep: 0.95 }));

    // 받기: the queue as it arrived, a leader with one elbow from the grid's corner
    const oa = 1 - ss(seg(t, T.dive + 0.52, T.dive + 0.7));
    if (oa > 0.003) {
      const tip = K.toS(c, [GX - 12, 1000]), el = [tip[0] - 90, tip[1] - 110], end = [el[0] - 60, el[1]];
      const gr = eo(seg(t, 0, 0.35));
      K.line(g, [tip, [lerp(tip[0], el[0], gr), lerp(tip[1], el[1], gr)], [lerp(el[0], end[0], gr), el[1]]], K.C.ink, K.C.haloLight, 1.8, oa);
      K.text(g, '받기', end[0] - 14, end[1] + 4, K.F.label(44, 700), K.C.ink, { align: 'right', alpha: oa, halo: K.C.haloLight, read, id: 'in' });
      K.text(g, '4,000건', end[0] - 14, end[1] + 46, K.F.label(30, 500), 'rgba(24,27,31,0.78)', { align: 'right', alpha: oa, halo: K.C.haloLight, read, id: 'n' });
    }

    // 처리: the circle drawn as an arc, then a scan front counts the finished tiles behind it
    const s = K.toS(c, CIRC), rad = R * c.k, drawn = ss(seg(t, T.circ, T.circ + 0.35));
    K.ring(g, s, rad, drawn, { color: K.C.ink, halo: K.C.haloLight });
    K.scanFront(g, s, rad, front, 1 - ss(seg(t, T.landR - 0.2, T.landR - 0.05)));
    K.text(g, '처리', s[0], s[1] - rad - 26, K.F.label(36, 700), K.C.ink, { align: 'center', alpha: ss(seg(t, T.circ + 0.15, T.circ + 0.4)), halo: K.C.haloLight, read, id: 'proc' });

    // 결과: the reading in a frosted panel beside the circle, rolling with the front, springing as it lands
    const ra = ss(seg(t, T.scan - 0.05, T.scan + 0.25));
    if (ra > 0.003) {
      const pw = 330, ph = 168, px = s[0] + rad + 48, py = s[1] - ph / 2 - 10;
      K.line(g, [[s[0] + rad + 6, s[1] - 10], [px, s[1] - 10]], K.C.ink, K.C.haloLight, 1.5, ra);
      K.panel(g, S, px, py, pw, ph, ra);
      K.text(g, '결과 · 완료 비율', px + 22, py + 44, K.F.label(28, 500), 'rgba(248,247,244,0.9)', { alpha: ra, read, id: 'out' });
      const done = t >= T.landR - 0.2, v = done ? cnt.share : K.shareAt(cnt, front);
      g.save(); g.translate(px + 22, py + 118); const k = K.pop(t, T.landR - 0.2); g.scale(k, k);
      K.text(g, (v * 100).toFixed(1) + '%', 0, 0, K.F.reading(76), done ? K.C.mint : 'rgba(120,240,205,0.6)', { alpha: ra });
      g.restore();
      if (done && t > T.landR) read('val', (cnt.share * 100).toFixed(1) + '%', px + 22, py + 64, 200, 56);
      K.text(g, `${cnt.hit.toLocaleString('en-US')} / ${cnt.total.toLocaleString('en-US')} px`, px + 22, py + 150, K.F.mono(22), 'rgba(248,247,244,0.66)',
        { alpha: ra * ss(seg(t, T.landR - 0.2, T.landR + 0.05)), read, id: 'px' });
    }

    K.instruments(g, S, camAt, t, OBJ, FOV0, { alpha: ss(seg(t, 0, 0.4)), source: 'stand-in capture · drawn in code' });
  },
});
