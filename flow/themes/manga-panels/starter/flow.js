import { defineFlow } from '/core/flow.js';
import {
  X, W, H, PAPER, INK, ACC, clamp, lerp, seg, eo, rng, panel, speed, focus, sfx, shout, afBox, halo, put,
  cam, HITS, TX, makeGrain, grain, screenImage, star,
} from '/themes/manga-panels/kit.js';

// One job on one manga page. 받기: the item slams into the empty slot of a captured list. 처리: the panel bursts
// 1 → 2 → 4 → 8 on the beat, each cell one moment of the work, numbered in reading order (right to left).
// 결과: the cells merge into one spread, the result screen, its badge breaking the frame in the one spot colour.
// The two screens are stand-ins drawn in code; a real flow passes its own captures (see THEME.md).

const PX0 = 70, PY0 = 70, PW = 1780, PH = 940;            // the panel area of the page
const SPLITS = [[0, 1], [1.4, 2], [1.7, 4], [2.0, 8]];      // [time, cells]
const MERGE = [2.6, 2.8], G = 11;                           // gutters close, then the spread inks in
const ROW = (k) => 150 + k * 125;                           // rows of the captured list
for (const h of [[0.55, 10], [1.4, 14], [1.7, 14], [2.0, 18], [2.8, 30]]) HITS.push(h);

// ---- stand-in captures: plain interfaces in flat greys, printed as screentone at the size they are shown
function standIn(kind) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH);
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, PW, 96);
  g.fillStyle = '#fff'; g.font = '600 34px "Liberation Sans"'; g.fillText(kind === 'in' ? 'placeholder · inbox' : 'placeholder · result', 40, 60);
  const row = (k, done) => {
    const y = ROW(k);
    g.fillStyle = k === 0 && kind === 'in' ? '#d8d8d8' : '#fff'; g.fillRect(60, y, PW - 120, 100);
    g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(60, y, PW - 120, 100);
    g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(130, y + 50, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#444'; g.fillRect(200, y + 26, 420 + ((k * 137) % 380), 22);
    g.fillStyle = '#a8a8a8'; g.fillRect(200, y + 60, 360 + ((k * 89) % 220), 16);
    g.strokeStyle = '#555'; g.lineWidth = 3; g.beginPath(); g.roundRect(PW - 300, y + 30, 160, 40, 20); g.stroke();
    if (done) { g.fillStyle = '#222'; g.beginPath(); g.roundRect(PW - 300, y + 30, 160, 40, 20); g.fill(); }
  };
  if (kind === 'in') for (let k = 0; k < 6; k++) row(k, false);
  else {
    g.fillStyle = '#c4c4c4'; g.fillRect(60, 130, PW - 120, 230);
    g.fillStyle = '#333'; g.fillRect(120, 190, 620, 44); g.fillStyle = '#777'; g.fillRect(120, 260, 460, 26);
    for (let k = 2; k < 6; k++) row(k, true);
  }
  return c;
}
// the result badge: the one spot-colour subject (pure red is printed as ACC)
function badge() {
  const c = document.createElement('canvas'); c.width = c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = '#ff0000'; g.beginPath(); g.arc(150, 150, 140, 0, Math.PI * 2); g.fill();
  g.lineWidth = 10; g.strokeStyle = '#111'; g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 34; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(85, 155); g.lineTo(132, 202); g.lineTo(222, 104); g.stroke();
  g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.moveTo(85, 155); g.lineTo(132, 202); g.lineTo(222, 104); g.stroke();
  const s = screenImage(c, { cell: 6 }), k = s.getContext('2d');
  k.globalCompositeOperation = 'destination-in'; k.beginPath(); k.arc(150, 150, 146, 0, Math.PI * 2); k.fill();   // keep only the disc
  return halo(s, 12);
}

// ---- the page grid: n cells in reading order (top row right to left, then the bottom row); gutters slant a little
function cells(n, gut) {
  const cols = n === 1 ? 1 : n === 2 ? 2 : n === 4 ? 2 : 4, rows = n >= 4 ? 2 : 1, out = [];
  const xAt = (i, top) => PX0 + PW * i / cols + (i > 0 && i < cols ? (top ? 1 : -1) * (i % 2 ? 14 : -10) : 0);
  const yAt = (r, x) => PY0 + PH * r / rows + (r > 0 && r < rows ? lerp(8, -8, (x - PX0) / PW) : 0);
  for (let r = 0; r < rows; r++) for (let c = cols - 1; c >= 0; c--) {
    const gl = c > 0 ? gut : 0, gr = c < cols - 1 ? gut : 0, gt = r > 0 ? gut : 0, gb = r < rows - 1 ? gut : 0;
    const xl0 = xAt(c, true) + gl, xr0 = xAt(c + 1, true) - gr, xl1 = xAt(c, false) + gl, xr1 = xAt(c + 1, false) - gr;
    const yt = (x) => yAt(r, x) + gt, yb = (x) => yAt(r + 1, x) - gb;
    const xl = (y) => lerp(xl0, xl1, (y - PY0) / PH), xr = (y) => lerp(xr0, xr1, (y - PY0) / PH);
    const t0 = yt(xl0), t1 = yt(xr0), b0 = yb(xl1), b1 = yb(xr1);
    out.push([[xl(t0), t0], [xr(t1), t1], [xr(b1), b1], [xl(b0), b0]]);
  }
  return out;
}

let IN, OUT, BADGE;
function tick(x, y, s = 1) {
  X.save(); X.translate(x, y); X.scale(s, s); X.lineCap = 'round'; X.lineJoin = 'round';
  const p = () => { X.beginPath(); X.moveTo(-30, 0); X.lineTo(-8, 24); X.lineTo(36, -30); };
  p(); X.strokeStyle = PAPER; X.lineWidth = 26; X.stroke();
  p(); X.strokeStyle = INK; X.lineWidth = 13; X.stroke();
  X.restore();
}
function tag(x, y, n) {
  X.save(); X.fillStyle = INK; X.fillRect(x - 70 + 5, y + 5, 58, 44); X.fillStyle = PAPER; X.fillRect(x - 70, y, 58, 44);
  X.lineWidth = 4; X.strokeStyle = INK; X.strokeRect(x - 70, y, 58, 44);
  X.font = '800 36px Barlow'; X.fillStyle = INK; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(String(n), x - 41, y + 24);
  X.restore();
}

// 받기: the captured list; its top slot is empty (dashed) until the item slams in from the left
function drawIn(t) {
  panel(t, [[PX0, PY0 + 6], [PX0 + PW, PY0 - 4], [PX0 + PW, PY0 + PH + 4], [PX0, PY0 + PH - 6]], -0.05, 'L', (x0, y0, w, h, lt) => {
    X.drawImage(IN, 0, 0, PW, ROW(0), x0, y0, PW, ROW(0));
    X.drawImage(IN, 0, ROW(1) - 25, PW, PH - ROW(1) + 25, x0, y0 + ROW(1) - 25, PW, PH - ROW(1) + 25);
    const y = y0 + ROW(0), k = eo(seg(t, 0.35, 0.55));
    X.save(); X.setLineDash([22, 14]); X.lineWidth = 5; X.strokeStyle = INK; X.strokeRect(x0 + 60, y, PW - 120, 100); X.restore();
    if (k > 0) {
      if (t > 0.55) focus(x0 + PW / 2, y + 50, 1050, 420, 80, Math.floor(t * 12), INK, 5, 1500);
      X.drawImage(IN, 0, ROW(0) - 25, PW, 150, x0 - (1 - k) * 900, y - 25, PW, 150);
      if (k < 1) speed(x0, y - 40, PW * 0.6, 180, 0, 26, 4, t, 2400);
    }
  });
  sfx(t, '띠링', 1020, 400, 110, 0.55, { seed: 3, rot: -0.12 });
}
// 처리: the burst; each cell is one moment, a 1:1 window of the capture around the row being done
function drawBurst(t, n, ts, gut) {
  const list = cells(n, gut);
  list.forEach((pts, i) => {
    panel(t, pts, ts + i * 0.03, 'L', (x0, y0, w, h, lt) => {
      const j = Math.min(5, Math.floor((i + 1) * 6 / n) - 1), ww = Math.round(w), hh = Math.round(h);
      const sx = clamp(Math.round(330 - ww / 2), 0, PW - ww), sy = clamp(Math.round(ROW(j) + 50 - hh / 2), 0, PH - hh);
      X.drawImage(IN, sx, sy, ww, hh, x0, y0, ww, hh);
      for (let k = 0; k <= j; k++) { const ty = y0 + ROW(k) + 50 - sy; if (ty > y0 - 30 && ty < y0 + hh + 30) tick(x0 + 130 - sx, ty, n >= 8 ? 0.8 : 1); }
      speed(x0, y0, ww, hh, 0, 8, 20 + i, t, 1800, INK, 2.5);
      if (lt < 2 / 30) { X.fillStyle = INK; X.fillRect(x0, y0, ww, hh); focus(x0 + ww / 2, y0 + hh / 2, ww * 0.25, hh * 0.25, 60, i + n, PAPER, 6, 900); }
    }, { slam: 40 });
    const [x1, y1] = pts[1];
    if (t >= ts + i * 0.03 + 0.1 && n > 1) tag(x1 - 14, y1 + 14, i + 1);
  });
}
// 결과: one spread, the result screen; the badge breaks the frame in the spot colour
function drawResult(t) {
  const pts = [[PX0, PY0 + 6], [PX0 + PW, PY0 - 4], [PX0 + PW, PY0 + PH + 4], [PX0, PY0 + PH - 6]];
  panel(t, pts, MERGE[1], 'L', (x0, y0, w, h, lt) => {
    X.drawImage(OUT, x0, y0);
    focus(x0 + 1490, y0 + 130, 190, 190, 70, Math.floor(t * 12), INK, 5, 560);
  }, { slam: 90 });
  if (t < MERGE[1] + 0.06) return;
  const k = eo(seg(t, MERGE[1] + 0.06, MERGE[1] + 0.3)), bx = 1560, by = 200;
  put(BADGE, 0.5, 0.5, bx, by + (1 - k) * 160, 300 * lerp(1.5, 1, k), (1 - k) * 0.4);
  const hunt = seg(t, 3.05, 3.3), j = rng(Math.floor(t * 12))();
  if (t > 3.05) afBox(bx + (1 - hunt) * (j - 0.5) * 40, by, lerp(520, 360, eo(hunt)), lerp(520, 360, eo(hunt)), ACC, 8);
  if (t > 3.3) star(bx - 120, by - 110, 44, 0.3);
}

defineFlow({
  dur: 4,
  fonts: ['900 150px SansSC', '120px Dela', '800 36px Barlow', '600 34px "Liberation Sans"'],
  setup() { makeGrain(); IN = screenImage(standIn('in')); OUT = screenImage(standIn('out')); BADGE = badge(); },
  draw(g, t, read) {
    TX.length = 0;
    X.fillStyle = PAPER; X.fillRect(0, 0, W, H);
    // locked page while the grid works; a slow push on the result after the merge
    const p = eo(seg(t, MERGE[1], 4));
    cam(t, lerp(W / 2, W / 2 + 20, p), lerp(H / 2, H / 2 - 10, p), lerp(1, 1.03, p), 0, () => {
      if (t < SPLITS[1][0]) drawIn(t);
      else if (t < MERGE[1]) {
        let s = SPLITS[1]; for (const sp of SPLITS) if (t >= sp[0]) s = sp;
        drawBurst(t, s[1], s[0], s[1] === 8 ? G * (1 - eo(seg(t, MERGE[0], MERGE[1]))) : G);
      } else {
        drawResult(t);
        sfx(t, '쾅', 1150, 640, 230, MERGE[1] + 0.02, { seed: 9, rot: 0.1 });
      }
    });
    // the three words are set in screen space so the push never cuts them
    shout(t, 'get', '받기', 0.3, 1.62, 1400, 160, 150, { rot: -0.05, seed: 2 });
    shout(t, 'work', '처리', 1.45, 2.78, 760, 560, 190, { rot: -0.08, seed: 5 });
    shout(t, 'done', '결과', 2.95, 9, 230, 880, 170, { rot: -0.06, seed: 7 });
    grain();
    for (const b of TX) read(b.id, b.text, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  },
});
