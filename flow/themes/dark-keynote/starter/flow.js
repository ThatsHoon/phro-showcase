import { defineFlow, say, along, part, elbow, W, H } from '/core/flow.js';
import { clamp, lerp, seg, eo, eio, back, track } from '/core/lib.js';
import * as K from '/themes/dark-keynote/engine.js';

const A = '#B7F34A';
K.setAccent(A);

const REPORT = { x: 84, y: 196, w: 880, h: 700 };
const SOURCE = { x: 1040, y: 140, w: 800, h: 812 };
const ROW = 68, TARGET = 214, ROW_Y = SOURCE.y + 53 + 374;
const CLAIM_Y = REPORT.y + 176;
const CHIP = { x: REPORT.x + 52, y: CLAIM_Y + 40, w: 470, h: 58 };
const OTHERS = [0, 1, 2].map((i) => ({ y: REPORT.y + 378 + i * 104, w: [0.74, 0.58, 0.68][i], line: [88, 131, 302][i] }));
const WIRE = elbow([CHIP.x + CHIP.w + 10, CHIP.y + CHIP.h / 2], [SOURCE.x + 20, ROW_Y], 36, 0.6);
const CAM = track([[0, [960, 540, 1]], [0.6, [962, 540, 1.004]], [1.6, [984, 542, 1.028]], [2.7, [962, 545, 1.04]], [4, [956, 546, 1.055]]]);

function check(g, cx, cy, s, p, color) {
  if (p <= 0) return;
  const pts = [[cx - s * 0.5, cy + s * 0.02], [cx - s * 0.12, cy + s * 0.38], [cx + s * 0.55, cy - s * 0.36]];
  const cut = part(pts, p);
  g.save(); g.strokeStyle = color; g.lineWidth = s * 0.22; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); cut.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}

function chip(g, read, id, x, y, w, h, text, px, on, tick) {
  const path = new Path2D(); path.roundRect(x, y, w, h, h / 2);
  g.save();
  g.fillStyle = K.rgba(A, 0.05 + 0.13 * on); g.fill(path);
  g.lineWidth = 1.5; g.strokeStyle = on > 0 ? K.rgba(A, 0.35 + 0.65 * on) : 'rgba(255,255,255,.16)';
  if (on > 0) { g.shadowColor = K.rgba(A, 0.7 * on); g.shadowBlur = 22 * on; }
  g.stroke(path); g.shadowColor = 'transparent';
  g.font = K.font(px, 500, 'mono'); g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = on > 0 ? K.mix('#8A90A0', '#F4FBE8', on) : K.PAL.dim;
  if (id) say(g, read, id, text, x + h * 0.42, y + h / 2 + 1); else g.fillText(text, x + h * 0.42, y + h / 2 + 1);
  check(g, x + w - h * 0.62, y + h / 2, h * 0.42, tick, A);
  g.restore();
}

function report(g, read, t) {
  const a = lerp(0.5, 1, eo(seg(t, 0, 0.45))), dy = (1 - eo(seg(t, 0, 0.45))) * 26;
  g.save(); g.globalAlpha = a; g.translate(0, dy);
  const [x, y, w] = K.windowBox(g, REPORT.x, REPORT.y, REPORT.w, REPORT.h, { title: 'report.md', app: 4, bar: 52 });
  g.fillStyle = 'rgba(255,255,255,.07)'; K.rr(g, x + 52, y + 46, 280, 16, 8); g.fill();
  g.font = K.font(47, 600); g.fillStyle = K.PAL.text; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  say(g, read, 'claim', 'refresh token은 한 번만 쓸 수 있다', x + 52, CLAIM_Y, 1);
  const on = eo(seg(t, 2.45, 2.8));
  chip(g, read, 'cite', CHIP.x, CHIP.y, CHIP.w, CHIP.h, 'sources/vendor.md:214', 28, on, eo(seg(t, 2.52, 2.85)));
  const ring = seg(t, 2.45, 3.1);
  if (ring > 0 && ring < 1) {
    g.strokeStyle = K.rgba(A, 0.5 * (1 - ring)); g.lineWidth = 2;
    K.rr(g, CHIP.x - 26 * eo(ring), CHIP.y - 26 * eo(ring), CHIP.w + 52 * eo(ring), CHIP.h + 52 * eo(ring), 60); g.stroke();
  }
  OTHERS.forEach((o, i) => {
    const k = eo(seg(t, 2.9 + i * 0.2, 3.2 + i * 0.2));
    g.fillStyle = 'rgba(255,255,255,.11)'; K.rr(g, x + 52, o.y, (w - 104) * o.w, 18, 9); g.fill();
    chip(g, read, null, x + 52, o.y + 34, 268, 42, `sources/…:${o.line}`, 21, k, eo(seg(t, 2.97 + i * 0.2, 3.25 + i * 0.2)));
  });
  g.restore();
}

function rows(g, read, t, cur, alpha, land) {
  const [x, y, w, h] = [SOURCE.x, SOURCE.y + 53, SOURCE.w, SOURCE.h - 53];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha *= alpha;
  const first = Math.floor(cur - 7), last = Math.ceil(cur + 7);
  for (let n = first; n <= last; n++) {
    const yy = ROW_Y + (n - cur) * ROW, hit = n === TARGET;
    if (hit && land > 0) {
      g.fillStyle = K.rgba(A, 0.14 * land); g.fillRect(x + 1, yy - ROW / 2, (w - 2) * eo(land), ROW);
      g.fillStyle = A; g.shadowColor = K.rgba(A, 0.9); g.shadowBlur = 18; g.fillRect(x + 1, yy - ROW / 2 * land, 4, ROW * land); g.shadowColor = 'transparent';
    }
    g.font = K.font(26, 500, 'mono'); g.textBaseline = 'middle'; g.textAlign = 'right';
    g.fillStyle = hit && land > 0 ? K.mix('#5C6272', A, land) : K.PAL.mute;
    g.fillText(String(n), x + 96, yy + 1);
    g.textAlign = 'left';
    if (hit) {
      g.font = K.font(29, 500, 'mono'); g.fillStyle = K.mix('#9AA0B0', '#F6FBEE', land);
      if (land > 0.5 && alpha === 1) say(g, read, 'quote', 'Each token is single-use.', x + 132, yy + 1);
      else g.fillText('Each token is single-use.', x + 132, yy + 1);
      const pop = back(seg(t, 1.85, 2.3), 1.6);
      if (pop > 0 && alpha === 1) {
        const pw = 178, ph = 44, px = x + w - pw - 26 + (1 - pop) * 24, py = yy - ph / 2;
        g.save(); g.globalAlpha *= clamp(pop * 1.5);
        const pill = new Path2D(); pill.roundRect(px, py, pw, ph, ph / 2);
        K.litShape(g, pill, { accent: true, glowR: 22, bbox: [px, py, pw, ph], sweep: seg(t, 1.95, 2.6) });
        g.font = K.font(23, 700); g.fillStyle = '#12210A'; g.textAlign = 'left';
        say(g, read, 'match', '인용 일치', px + 22, yy + 1, 1);
        check(g, px + pw - 30, yy, 18, eo(seg(t, 2.05, 2.35)), '#12210A');
        g.restore();
      }
    } else {
      const r = K.hash(n * 3.7), ind = Math.floor(K.hash(n * 9.1) * 3) * 26;
      if (r > 0.12) { g.fillStyle = `rgba(255,255,255,${0.08 + r * 0.06})`; K.rr(g, x + 132 + ind, yy - 7, (w - 220 - ind) * (0.25 + r * 0.7), 14, 7); g.fill(); }
    }
  }
  g.restore();
}

function source(g, read, t) {
  const a = lerp(0.5, 1, eo(seg(t, 0.08, 0.55))), dy = (1 - eo(seg(t, 0.08, 0.55))) * 26;
  g.save(); g.globalAlpha = a; g.translate(0, dy);
  K.windowBox(g, SOURCE.x, SOURCE.y, SOURCE.w, SOURCE.h, { title: 'sources/vendor.md', app: 6, bar: 52 });
  const p = seg(t, 0.6, 1.5), speed = Math.sin(clamp(p) * Math.PI), land = eo(seg(t, 1.48, 1.85));
  K.motionBlur(p, 0.035 * speed, speed > 0.15 ? 5 : 1, (pk, al) => rows(g, read, t, lerp(181, TARGET, eio(pk)), al, land));
  const fade = g.createLinearGradient(0, SOURCE.y + 53, 0, SOURCE.y + SOURCE.h);
  fade.addColorStop(0, 'rgba(18,21,28,.92)'); fade.addColorStop(0.16, 'rgba(18,21,28,0)'); fade.addColorStop(0.84, 'rgba(18,21,28,0)'); fade.addColorStop(1, 'rgba(18,21,28,.96)');
  g.fillStyle = fade; K.rr(g, SOURCE.x + 1, SOURCE.y + 54, SOURCE.w - 2, SOURCE.h - 55, 13); g.fill();
  g.restore();
}

function wire(g, t) {
  const p = eio(seg(t, 0.7, 1.5));
  if (p <= 0) return;
  const done = seg(t, 1.5, 1.9), line = part(WIRE, p);
  g.save(); g.lineWidth = 2; g.strokeStyle = K.rgba(A, 0.3 + 0.25 * done); g.shadowColor = K.rgba(A, 0.6); g.shadowBlur = 10;
  g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
  if (p < 1) {
    const tail = []; for (let i = 0; i <= 14; i++) tail.push(along(WIRE, Math.max(0, p - 0.2 + 0.2 * i / 14)));
    K.trail(g, tail, { color: A, width: 7 });
    const [hx, hy] = along(WIRE, p);
    K.glow(g, hx, hy, 70, A, 0.35);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, 5, 0, Math.PI * 2); g.fill();
  }
  const back2 = eio(seg(t, 2.05, 2.5));
  if (back2 > 0 && back2 < 1) {
    const tail = []; for (let i = 0; i <= 14; i++) tail.push(along(WIRE, Math.min(1, 1 - back2 + 0.2 - 0.2 * i / 14)));
    K.trail(g, tail, { color: A, width: 7 });
    const [hx, hy] = along(WIRE, 1 - back2);
    K.glow(g, hx, hy, 70, A, 0.35);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, 5, 0, Math.PI * 2); g.fill();
  }
  const [sx, sy] = WIRE[0];
  g.fillStyle = A; g.beginPath(); g.arc(sx, sy, 4.5, 0, Math.PI * 2); g.fill();
}

defineFlow({
  dur: 4,
  fonts: ['400 30px "Noto Sans KR"', '500 30px "Noto Sans KR"', '600 30px "Noto Sans KR"'],
  draw(g, t, read) {
    const [cx, cy, zoom] = CAM(t), cam = K.camera({ x: cx, y: cy, zoom });
    K.bg(g, { cy: H * 0.42, lift: 1.25 });
    K.glow(g, lerp(520, 1440, eio(seg(t, 0.7, 1.5))) - 900 * eio(seg(t, 2.05, 2.5)) + 0, 560, 760, A, 0.07);
    K.grid(g, { ox: W / 2 - cx * zoom, oy: H / 2 - cy * zoom, scale: zoom, alpha: 0.9 });
    cam.apply(g, 0);
    source(g, read, t);
    report(g, read, t);
    wire(g, t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    K.vignette(g, 0.42);
    g.font = K.font(22, 500, 'mono'); g.fillStyle = K.PAL.dim; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (g.letterSpacing !== undefined) g.letterSpacing = '4px';
    g.fillText('REPORT.PY  ·  QUOTE CHECK', 84, 104); g.globalAlpha = 1;
    if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  },
});
