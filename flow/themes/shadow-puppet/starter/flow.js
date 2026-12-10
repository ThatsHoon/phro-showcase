// shadow-puppet starter: the light is the world. One carved lantern on a rod; the job arrives as a plaque pressed onto
// the cloth. Lamps flare behind the cloth one after another, faster, until the screen bleaches; on the gong the camera
// crash-zooms, every extra lamp is snuffed and the lantern is swapped for its open-carved piece, lit from inside.
import { defineFlow } from '/core/flow.js';
import { seg, ss, eo, eio, lerp, vnoise, monotone } from '/core/lib.js';
import { piece, fill, cut, cutLine, ink, within, scales, lattice, coin, cloud, beadLine, meander, rivet, DYE } from '/themes/shadow-puppet/carve.js';
import { plaque, drawFrame, drawAudience } from '/themes/shadow-puppet/stage.js';
import { Screen, camM, ap, lampI, exposure, drawRods, put, press } from '/themes/shadow-puppet/screen.js';

const T = { lamps: [1.0, 1.3, 1.55, 1.75], gong: 2.3, inA: 0.1, outA: 2.0, inB: 2.55 };
const LANT = [900, 500], PLQ = [1450, 330];
const EXTRA = [[430, 290], [1500, 250], [600, 770], [1330, 760]];

const lanternBody = q => { q.ellipse(0, 0, 112, 150, 0, 0, Math.PI * 2); };
const caps = q => { q.rect(-72, -192, 144, 44); q.rect(-62, 148, 124, 38); };
function lantern(open) {
  return piece([-130, -230, 130, 200], g => {
    fill(g, open ? DYE.red : DYE.crim, lanternBody);
    fill(g, DYE.gold, caps);
    fill(g, DYE.ink, q => { q.arc(0, -214, 14, 0, Math.PI * 2); q.arc(0, -214, 7, 0, Math.PI * 2); });
    if (open) {
      within(g, lanternBody, () => { lattice(g, -112, -150, 112, 150, 30, 5); });
      fill(g, DYE.yellow, q => { q.ellipse(0, 0, 54, 74, 0, 0, Math.PI * 2); q.ellipse(0, 0, 40, 58, 0, 0, Math.PI * 2); }, 'evenodd');
      cut(g, q => q.ellipse(0, 0, 40, 58, 0, 0, Math.PI * 2));
      for (const [x, y, r] of [[0, -100, 22], [0, 100, 22], [-74, 0, 18], [74, 0, 18]]) { fill(g, DYE.jade, q => q.arc(x, y, r, 0, Math.PI * 2)); cloud(g, x, y, r * 0.62, 0, 2, 1); ink(g, 1.8, q => q.arc(x, y, r, 0, Math.PI * 2)); }
      within(g, caps, () => { for (let x = -54; x <= 54; x += 27) { coin(g, x, -170, 9); coin(g, x * 0.9, 167, 8); } });
    } else {
      within(g, lanternBody, () => { scales(g, -112, -150, 112, 150, 11, 1.4); });
      for (const x of [-70, -36, 0, 36, 70]) ink(g, 2.2, q => { q.moveTo(x * 0.6, -146); q.quadraticCurveTo(x * 1.55, 0, x * 0.6, 146); });
      within(g, caps, () => { meander(g, -66, -164, 66, 6, 1.6); });
    }
    ink(g, 2.2, lanternBody); ink(g, 2, caps);
  }, { seed: open ? 7 : 3 });
}
const tassel = () => piece([-18, -6, 18, 150], g => {
  ink(g, 3, q => { q.moveTo(0, 0); q.lineTo(0, 46); }, DYE.ink);
  fill(g, DYE.gold, q => q.arc(0, 52, 9, 0, Math.PI * 2));
  fill(g, DYE.red, q => { q.moveTo(-6, 60); q.lineTo(6, 60); q.lineTo(16, 146); q.lineTo(-16, 146); q.closePath(); });
  for (let x = -10; x <= 10; x += 5) cutLine(g, 1.6, q => { q.moveTo(x * 0.5, 72); q.lineTo(x * 1.4, 140); });
  ink(g, 1.6, q => { q.moveTo(-6, 60); q.lineTo(6, 60); q.lineTo(16, 146); q.lineTo(-16, 146); q.closePath(); });
}, { seed: 11 });
const ground = () => piece([0, -40, 1920, 60], g => {
  fill(g, DYE.hide2, q => { q.moveTo(0, -18); for (let x = 0; x <= 1920; x += 40) q.lineTo(x, -18 - 8 * Math.sin(x / 210)); q.lineTo(1920, 60); q.lineTo(0, 60); q.closePath(); });
  fill(g, DYE.brown, q => q.rect(0, 22, 1920, 38));
  meander(g, 10, 8, 1910, 7, 2);
  for (let x = 30; x < 1920; x += 60) coin(g, x, 41, 11);
  ink(g, 2, q => { q.moveTo(0, -18); for (let x = 0; x <= 1920; x += 40) q.lineTo(x, -18 - 8 * Math.sin(x / 210)); });
}, { seed: 21, ss: 1.5 });
const cloudPiece = () => piece([-150, -60, 150, 60], g => {
  const body = q => { q.ellipse(-60, 8, 70, 40, 0, 0, 7); q.ellipse(30, -6, 80, 48, 0, 0, 7); q.ellipse(95, 14, 50, 32, 0, 0, 7); };
  fill(g, DYE.teal, body, 'nonzero');
  for (const [x, y, r] of [[-60, 8, 24], [30, -6, 30], [95, 14, 18]]) cloud(g, x, y, r, 0.4, 2.2, 1);
  beadLine(g, -110, 30, 130, 30, 3, 14);
  ink(g, 2, body);
}, { seed: 31 });

const word = (text) => plaque(400, 200, [{ text, font: '900 118px "Noto Serif CJK KR"', y: 8, ls: 24, size: 118 }], null, text.length);

// camera: audience seat -> through the frame onto the cloth; a crash zoom on the gong, then settle toward the result
const camX = monotone([[0, 960], [1.0, 930], [T.gong, 930], [T.gong + 0.12, 900], [2.9, 1040], [4, 1050]]);
const camY = monotone([[0, 560], [1.0, 525], [T.gong, 525], [T.gong + 0.12, 500], [2.9, 500], [4, 498]]);
const camZ = monotone([[0, 0.82], [1.0, 1.0], [T.gong, 1.0], [T.gong + 0.12, 1.24], [2.9, 1.1], [4, 1.12]]);
const camAt = t => {                                                    // at zoom >= 1 the view stays on the cloth
  const z = camZ(t), cl = (v, h) => (z >= 1 ? Math.min(Math.max(v, h / z), 2 * h - h / z) : v);
  return [cl(camX(t), 960), cl(camY(t), 540), z];
};

const tension = t => 1 + 0.8 * ss(seg(t, T.lamps[0], T.lamps[3])) * (1 - ss(seg(t, T.gong, T.gong + 0.4)));
const tassAng = t => {
  const idle = 0.05 * Math.sin(t * 3.1);
  return t < T.gong ? idle * tension(t) : idle + 0.55 * Math.exp(-(t - T.gong) * 2.6) * Math.sin((t - T.gong) * 9);
};

defineFlow({
  dur: 4,
  fonts: ['900 60px "Noto Serif CJK KR"', '700 40px "Noto Serif CJK KR"'],
  setup() {
    const P = { closed: lantern(false), open: lantern(true), tassel: tassel(), ground: ground(), cloud: cloudPiece(), A: word('받기'), B: word('결과') };
    const g = document.createElement('canvas').getContext('2d');
    g.font = '900 118px "Noto Serif CJK KR"'; g.letterSpacing = '24px';
    for (const [k, s] of [['A', '받기'], ['B', '결과']]) { const m = g.measureText(s); P[k].text = { s, w: m.width - 24, up: m.actualBoundingBoxAscent, dn: m.actualBoundingBoxDescent }; }
    return { scr: new Screen(), P };
  },
  draw(g, t, read, { scr, P }) {
    const key = Math.floor(t * 24 + 1e-6), tf = key / 24;               // puppets and camera at 24 fps
    const cam = camAt(tf), C = camM(cam), k = cam[2];
    const L = [[LANT[0], LANT[1] - 30, lampI(tf, -1) * Math.min(1, 0.55 + tf), tf < T.gong ? 0.95 : lerp(0.95, 1.6, eo(seg(tf, T.gong, T.gong + 0.3)))],
      ...EXTRA.map(([x, y], i) => [x, y, lampI(tf, T.lamps[i], T.gong + 0.02 * i, i + 1), 0.95])];
    const nLit = L.reduce((a, l) => a + l[2], 0);
    const pa = press(tf, T.inA, T.outA), pb = press(tf, T.inB);

    scr.show(g, { cam, lamps: L, expo: exposure(L), time: tf, bloom: 0.28 + 0.2 * Math.min(1, (nLit - 1) / 4), haze: 2 * ss(seg(tf, T.lamps[2], T.gong)) * (1 - ss(seg(tf, T.gong, T.gong + 0.3))) }, (tr, fr) => {
      scr.begin();
      put(tr, C, P.cloud, 330, 140, { s: 0.9 });
      put(tr, C, P.cloud, 1640, 520, { s: 0.75, r: 0.1 });
      put(tr, C, P.ground, 0, 1000);
      // the lantern on its rod, trembling in the hand, harder as the lamps pile up
      const tz = tension(tf), jx = 3 * tz * (vnoise(tf * 1.3 + 4) - 0.5) * 2, jy = 2 * tz * (vnoise(tf * 1.1 + 9) - 0.5) * 2, jr = 0.018 * tz * (vnoise(tf * 0.9 + 2) - 0.5) * 2;
      const jolt = tf >= T.gong ? 10 * Math.exp(-(tf - T.gong) * 9) * Math.sin((tf - T.gong) * 40) : 0;
      const lx = LANT[0] + jx, ly = LANT[1] + jy - jolt, open = tf >= T.gong;
      put(tr, C, open ? P.open : P.closed, lx, ly, { r: jr });
      const tb = [lx - Math.sin(jr) * 186, ly + Math.cos(jr) * 186];
      put(tr, C, P.tassel, tb[0], tb[1], { r: jr + tassAng(tf) });
      rivet(tr, ...ap(C, tb[0], tb[1]), 3.4 * k);
      const rb = ap(C, lx - Math.sin(jr) * 150, ly + Math.cos(jr) * 150);
      drawRods(tr, [rb], [[rb[0] - 70 * k, rb[1] + 900]], 2.4 * k, 0.7);
      // the job's plaque: pressed on, held, lifted off; the result's plaque pressed on in the same place
      for (const [p, pp] of [[P.A, pa], [P.B, pb]]) {
        if (!pp.on) continue;
        const y = PLQ[1] + Math.sin(tf * 1.7) * 3;
        put(tr, C, p, PLQ[0], y, { s: pp.s, blur: pp.blur, alpha: pp.alpha });
        if (pp.sharp) { const r = [[-150, 96], [150, 96]].map(([a, b]) => ap(C, PLQ[0] + a, y + b)); drawRods(tr, r, r.map(q => [q[0] - 50 * k, q[1] + 900]), 2.4 * k, 0.6); }
      }
      if (cam[2] < 0.995) drawFrame(fr, C, Math.min(nLit, 3) / 1.5);
      drawAudience(fr, 1 - ss(seg(tf, 0.3, 1.0)), tf);
    }, key);

    // register the plaque words where the camera put them
    for (const [p, pp, id] of [[P.A, pa, 'in'], [P.B, pb, 'out']]) {
      if (!pp.sharp) continue;
      const y = PLQ[1] + Math.sin(tf * 1.7) * 3, tx = p.text;
      const hh = tx.up + tx.dn, a = ap(C, PLQ[0] - tx.w / 2, y + 8 - hh / 2), b = ap(C, PLQ[0] + tx.w / 2, y + 8 + hh / 2);
      read(id, tx.s, a[0], a[1], b[0] - a[0], b[1] - a[1]);
    }
  },
});
