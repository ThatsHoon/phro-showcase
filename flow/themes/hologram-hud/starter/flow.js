import { defineFlow, say, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio } from '/core/lib.js';
import { Holo, prepModel, normalizeModel, drawPad, drawScanPlane } from '/themes/hologram-hud/holo.js';
import * as U from '/themes/hologram-hud/hud.js';
import { Model } from '/themes/hologram-hud/mkmodel.js';

// A job in three steps, as a machine being scanned: an intake, a drum, an output stack on one rail. The scan grows it,
// a target box locks each part in turn, the drum opens to show what does the work, each value rolls in and turns accent,
// and the whole lights up once (STYLE.md §8: scan growth, target lock, local explode, rolling digits, solid hologram).
const T = U.theme(188, 38);
const KO = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';

function machine() {
  const M = new Model('JOB UNIT');
  const cone = (c0, c1, r0, r1, seg = 16, rings = 4) => {       // a funnel: rings of changing radius, joined
    const R = [];
    for (let k = 0; k < rings; k++) { const u = k / (rings - 1); R.push(M.circle([lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)], [0, 1, 0], lerp(r0, r1, u), seg)); }
    for (let k = 0; k < rings - 1; k++) for (let i = 0; i < seg; i++) { M.quad(R[k][i], R[k][(i + 1) % seg], R[k + 1][(i + 1) % seg], R[k + 1][i]); if (i % 2 === 0) M.edge(R[k][i], R[k + 1][i]); }
  };
  M.part('base', { anchor: [0, 0.04, 0.14] });
  M.piece('rails', { box: false });
  for (const z of [-0.13, 0.13]) M.tube([-0.86, 0.04, z], [0.86, 0.04, z], 0.022, { rings: 14, seg: 8, longs: 4 });
  for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) M.box([x, 0.04, 0], [0.05, 0.03, 0.3]);

  M.part('in', { anchor: [-0.62, 0.3, 0.15], tagDir: -1 });
  M.piece('hopper');
  M.box([-0.62, 0.19, 0], [0.32, 0.26, 0.3]);
  cone([-0.62, 0.32, 0], [-0.62, 0.52, 0], 0.07, 0.2);
  M.tube([-0.46, 0.2, 0], [-0.17, 0.2, 0], 0.04, { rings: 5, seg: 10, longs: 5 });

  M.part('core', { anchor: [0, 0.34, 0.18], center: [0, 0.34, 0] });
  M.piece('shell', { explode: [0, 0.2, 0] });
  M.tube([0, 0.1, 0], [0, 0.56, 0], 0.18, { rings: 8, seg: 24, longs: 12 });
  M.disc([0, 0.56, 0], [0, 1, 0], 0.18, { rings: [0.18, 0.12, 0.05], seg: 24 });
  M.piece('plinth');
  M.disc([0, 0.08, 0], [0, 1, 0], 0.2, { rings: [0.2, 0.14], seg: 24 });
  M.tube([0, 0.055, 0], [0, 0.1, 0], 0.2, { rings: 2, seg: 24, longs: 8 });
  M.piece('rotor', { internal: true, hot: true, axis: { c: [0, 0.3, 0], d: [0, 1, 0] } });
  M.tube([0, 0.1, 0], [0, 0.54, 0], 0.035, { rings: 6, seg: 8, longs: 4 });
  for (const y of [0.18, 0.3, 0.42]) { M.disc([0, y, 0], [0, 1, 0], 0.13, { rings: [0.13, 0.035], seg: 12 }); M.ring([0, y, 0], [0, 1, 0], 0.13, 12, 0.03); }

  M.part('out', { anchor: [0.62, 0.34, 0.14] });
  M.piece('stack');
  M.tube([0.17, 0.2, 0], [0.46, 0.2, 0], 0.04, { rings: 5, seg: 10, longs: 5 });
  for (let i = 0; i < 4; i++) M.box([0.62, 0.1 + i * 0.085, 0], [0.32, 0.055, 0.28]);
  for (const [x, z] of [[0.49, 0.12], [0.75, 0.12], [0.49, -0.12], [0.75, -0.12]]) M.tube([x, 0.06, z], [x, 0.4, z], 0.012, { rings: 5, seg: 6, longs: 3 });
  return normalizeModel(prepModel(M.toJSON()), 2.3);
}

const STEPS = [
  { part: 'in', text: '받기', value: '128', unit: 'REQ', at: 0.8 },
  { part: 'core', text: '처리', value: '0.42', unit: 'S', at: 1.65 },
  { part: 'out', text: '결과', value: '100', unit: '%', at: 2.5 },
];
// one card above each part, in a row under the top edge
const CARD = { x: (i) => 300 + i * 450, w: 400, h: 136, y: 132 };

// a step's card: its own dark plate, the index, the Korean name, the value rolling into the accent colour
function card(g, read, s, i, t, frame) {
  const L = s.at, r = eo(seg(t, L + 0.18, L + 0.42)); if (r <= 0) return;
  const x = CARD.x(i), y = CARD.y, w = CARD.w;
  U.plate(g, T, x - 22, y - 20, (w + 44) * r, CARD.h, clamp(r * 2));
  g.save(); g.globalCompositeOperation = 'lighter';
  g.strokeStyle = T.line(0.9); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * r, y); g.stroke();
  g.fillStyle = T.line(0.9); g.fillRect(x, y - 3, 34 * r, 6);
  g.font = `20px ${U.FONT.mono}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = T.dim(0.95 * r); g.fillText(`0${i + 1}`, x, y + 36);
  // the name: wiped in with the plate (the glyph roll has no Korean)
  g.save(); g.beginPath(); g.rect(x, y, w * r, CARD.h); g.clip();
  g.font = `500 54px ${KO}`; g.fillStyle = T.hi(0.96);
  say(g, read, `s${i}`, s.text, x + 44, y + 84, seg(t, L + 0.3, L + 0.42));
  g.restore();
  const k = seg(t, L + 0.35, L + 0.72), locked = k >= 1, flash = locked && t < L + 0.72 + 0.09;
  if (k > 0) {
    g.font = `500 22px ${U.FONT.ui}`; const uw = g.measureText(s.unit).width;
    g.fillStyle = locked ? T.acc(0.9) : T.line(0.6); g.fillText(s.unit, x + w - uw, y + 84);
    g.font = `300 60px ${U.FONT.ui}`; const adv = g.measureText('0').width * 1.02;
    const vw = [...s.value].reduce((a, ch) => a + (ch === '.' ? g.measureText(ch).width * 1.1 : adv), 0);
    g.fillStyle = locked ? (flash ? T.hi(1) : T.acc(1)) : T.line(0.85);
    U.monoText(g, U.rollText(s.value, k, frame, 11 + i), x + w - uw - 10 - vw, y + 84, adv);
    g.fillStyle = T.dim(0.35); g.fillRect(x, y + 102, w, 2);
    g.fillStyle = locked ? T.acc(0.9) : T.line(0.9); g.fillRect(x, y + 102, w * k, 2);
  }
  g.restore();
}

let holo, model;
defineFlow({
  dur: 4,
  fonts: ['500 54px "Noto Sans KR"', '300 60px "Ubuntu Sans"', '500 22px "Ubuntu Sans"', '600 19px "Ubuntu Sans"', '20px "Ubuntu Sans Mono"'],
  setup() { holo = new Holo(W, H); model = machine(); },
  draw(g, t, read) {
    const tm = Math.min(t, 3.5), frame = Math.floor(tm * 24);       // everything on ones at 24 fps; still for the last half second
    const u = eio(seg(tm, 0, 3.5));
    // high three-quarter view, a slow orbit craning down to stand the machine up
    const cam = { target: [0, 0.36, 0], yaw: lerp(0.62, 0.3, u), pitch: lerp(0.46, 0.2, u), dist: lerp(3.3, 2.8, u), fov: 0.6, cx: W * 0.5, cy: H * 0.6 };
    const top = model.ymax, scanY = lerp(0.2, top + 0.12, seg(t, 0, 0.75));
    const scan = t < 0.75 ? { y: scanY } : null;
    const open = eo(seg(t, 1.8, 2.15)) * (1 - eio(seg(t, 2.35, 2.5)));           // the drum opens over a beat, closes fast
    const solid = seg(t, 3.0, 3.4), wave = t >= 3.0 && t < 3.5 ? { y: lerp(-0.1, top + 0.2, seg(t, 3.0, 3.5)), w: 0.12 } : null;
    const flash = {};
    STEPS.forEach((s, i) => { const tt = 3.05 + i * 0.1; flash[s.part] = (t >= s.at && t < s.at + 0.12) || (t >= tt && t < tt + 0.12) ? 1 : 0; });
    const cur = STEPS.reduce((a, s) => (t >= s.at ? s : a), null);

    U.background(g, W, H, T, { px: -cam.yaw * 260, py: cam.pitch * 300, cx: cam.cx, cy: cam.cy + 40 });
    drawPad(g, cam, W, H, { hue: T.hue, rot: tm * 0.12, alpha: clamp(0.45 + t) });
    const draw = (extra) => holo.draw(g, model, cam, { hue: T.hue, scan, explode: { core: open }, angle: { rotor: tm * 3 }, solid, wave, flash,
      focus: cur && t < 3.0 ? cur.part : null, dim: lerp(1, 0.45, seg(t, 0.8, 1.0)) + 0.55 * seg(t, 2.9, 3.0), scanOffset: tm * 24,
      lineWidth: 1.3 * (1 + 0.5 * solid * (1 - seg(t, 3.4, 3.5)) + 0.12 * solid), ...extra });
    let info = draw();
    if (solid > 0) { U.beam(g, T, info.project, solid * 0.8, tm, { y1: top * 1.6, r0: 1.25, r1: 1.05 }); info = draw(); }
    if (scan) drawScanPlane(g, cam, W, H, scanY, { hue: T.hue, r: 1.15, rot: t * 0.3, alpha: 1 - seg(t, 0.6, 0.75) });

    STEPS.forEach((s, i) => {
      const L = s.at, next = STEPS[i + 1]?.at ?? 3.0, out = 1 - seg(t, next - 0.2, next - 0.04);
      if (t >= L && out > 0) U.targetBox(g, T, info.bbox[s.part], seg(t, L, L + 0.22), { alpha: out, flash: t < L + 0.12, tag: `TGT 0${i + 1} · LOCK`, pad: 20 });
      // the leader: anchor ring, a diagonal up, then along the underside of the card; it leaves when the whole lights up
      const a = info.anchor[s.part], y = CARD.y + CARD.h - 6, x0 = CARD.x(i) - 22;
      U.leader(g, T, a, [clamp(a[0] - (a[1] - y) * 0.3, x0 + 60, x0 + CARD.w + 44), y], [x0, y], seg(t, L + 0.1, L + 0.4), { alpha: 1 - seg(t, 2.9, 3.0), pulse: t > L + 0.72 ? seg(t, L + 0.72, L + 1.2) % 1 : 0 });
      card(g, read, s, i, t, frame);
      const tt = 3.05 + i * 0.1;
      U.marker(g, T, a, `0${i + 1}`, seg(t, tt, tt + 0.15), 0, model.byId[s.part].tagDir ?? 1);
    });
    U.chrome(g, W, H, T, {
      tl: 'JOB UNIT  //  SCAN', tr: t < 0.75 ? 'SCANNING' : t < 3.0 ? `PART 0${STEPS.indexOf(cur) + 1} / 03` : 'ALL PARTS  ·  READY',
      bl: `HOLO.${String(frame).padStart(4, '0')}  ·  Y ${(scan ? scanY : top).toFixed(2)} M`,
      br: `${(cam.yaw * 57.3).toFixed(1)}°  ·  ${(cam.pitch * 57.3).toFixed(1)}°  ·  ${cam.dist.toFixed(2)} M`, px: -cam.yaw * 200,
    });
    U.vignette(g, W, H, 0.5);
  },
});
