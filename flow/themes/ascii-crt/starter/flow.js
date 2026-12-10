import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, ss, hash } from '/core/lib.js';
import { initTerm, begin, glyph, text, inverse, cursor, makeRamp, pick, Art, onGlass, width } from '/themes/ascii-crt/term.js';
import { makeCRT } from '/themes/ascii-crt/crt.js';

// One job on one terminal. The log of the job is typed (받기, 처리); at the turn its own letters fall
// off the lines and build the result as a picture: 결과, drawn only with characters that were in the log.
const V = { ox: 120, oy: 70, cw: 21 };            // the 80-column terminal
const PW = 10, PCOLS = W / PW, PROWS = H / (PW * 2); // the picture grid
const RECV = { row: 2, at: 0.1, dt: 0.02, head: '> RECV ', label: '받기', tail: '  order_0412.json  2.4KB' };
const PROC = { row: 3, at: 0.85, dt: 0.012, head: '> PROC ', label: '처리', tail: '  ' };
const BAR = 24, BAR0 = 0.95, BAR1 = 1.9, SPLIT = 1.9, SWITCH = 3.3;
const STEPS = ['parse  header', 'parse  items x12', 'check  schema', 'check  stock', 'price  totals', 'merge  address', 'sign   sha256', 'pack   result'];
const h2 = (a, b) => hash(a * 1.37 + b * 71.3);

let crt, scene, sg, parts, src, box;

function build() {
  // every ASCII letter of the finished log is a source for the picture
  src = [];
  const put = (str, col, row, a) => [...str].forEach((ch, k) => { if (ch !== ' ') src.push({ ch, a, x: V.ox + (col + k + .5) * V.cw, y: V.oy + (row + .5) * V.cw * 2, deps: [] }); });
  put(RECV.head, 0, RECV.row, 1); put(RECV.tail, 11, RECV.row, 1);
  put(PROC.head, 0, PROC.row, 1); put('[' + '#'.repeat(BAR) + '] 100%', 13, PROC.row, 1);
  put('  0412.07 ' + STEPS[6] + '  ok', 0, 4, .45); put('  0412.08 ' + STEPS[7] + '  ok', 0, 5, .45);
  const ramp = makeRamp(src.map(s => s.ch).join(''));
  // the negative: 결과 as two heavy glyphs, lit from the top
  const art = new Art(PCOLS, PROWS, 2, 4); art.clear();
  const a = art.g; a.scale(2 / PW, 2 / PW);
  const shade = a.createLinearGradient(0, 380, 0, 880); shade.addColorStop(0, '#ff0000'); shade.addColorStop(1, '#6a0000');
  a.fillStyle = shade; a.font = '900 500px "Noto Sans KR", "Noto Sans CJK KR", sans-serif'; a.textAlign = 'center'; a.textBaseline = 'middle';
  a.fillText('결과', W / 2, 640);
  const m = a.measureText('결과');
  box = { x: W / 2 - m.width / 2, y: 640 - m.actualBoundingBoxAscent, w: m.width, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  const c = art.cells();
  parts = [];
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    const L = c.A[j * c.cols + i]; if (L < .08) continue;
    const q = pick(ramp, Math.pow(clamp(L * 1.08), 1.05), i, j, .7); if (q.ch === ' ') continue;
    const X = (i + .5) * PW, Y = (j + .5) * PW * 2, r = h2(i * 3.1, j * 1.7);
    const same = src.filter(s => s.ch === q.ch), s = same[Math.floor(h2(j, i) * same.length)];
    const up = clamp((box.y + box.h - Y) / box.h);          // built from the bottom up
    const arr = 2.42 + up * .62 + r * .2, fly = .46 + r * .2;
    const p = { i, j, X, Y, q, s, r, arr, dep: arr - fly, fly };
    s.deps.push(p.dep); parts.push(p);
  }
  for (const s of src) s.deps.sort((p, q) => p - q);
}

const typed = (t, at, dt, n) => t < at ? 0 : Math.min(n, Math.floor((t - at) / dt) + 1);
// a source letter dims as the picture uses it up
const left = (s, t) => s.deps.length ? .22 + .78 * s.deps.filter(d => d > t).length / s.deps.length : 1;

function line(g, read, id, L, t, extra = '') {
  const cells = [...L.head].map((ch, k) => [ch, k]).concat([[L.label[0], 7], [L.label[1], 9]], [...(L.tail + extra)].map((ch, k) => [ch, 11 + k]));
  const n = typed(t, L.at, L.dt, cells.length);
  const jit = t > SPLIT && t < SPLIT + .4;
  cells.slice(0, n).forEach(([ch, col]) => {
    if (ch === ' ') return;
    const wide = ch === L.label[0] || ch === L.label[1];
    const x = V.ox + col * V.cw, y = V.oy + L.row * V.cw * 2;
    const s = wide ? null : src.find(q => q.ch === ch && Math.abs(q.x - (x + V.cw / 2)) < 1 && Math.abs(q.y - (y + V.cw)) < 1);
    const a = s ? left(s, t) : 1, jx = jit && !wide ? (h2(col, Math.floor(t * 24)) - .5) * 5 : 0;
    glyph(g, ch, x + jx, y, V.cw, a);
    if (jit && !wide) glyph(g, ch, x - jx, y + (t - SPLIT) * 50, V.cw, .35 * a);   // the ghost that starts to fall
  });
  if (n >= 9) read(id, L.label, ...onGlass({ x: V.ox + 7 * V.cw, y: V.oy + L.row * V.cw * 2, w: 4 * V.cw, h: 2 * V.cw }, W, H));
  return n < cells.length ? n && cells[n - 1][1] + 1 : -1;
}

defineFlow({
  dur: 4,
  fonts: ['700 60px "Noto Sans KR"', '900 60px "Noto Sans KR"'],
  async setup() {
    await initTerm();
    scene = document.createElement('canvas'); scene.width = W; scene.height = H; sg = scene.getContext('2d');
    const out = document.createElement('canvas'); out.width = W; out.height = H; crt = makeCRT(out); crt.canvas = out;
    build();
  },
  draw(g, t, read) {
    const s = sg; begin(s);
    inverse(s, ' JOB 0412 ', 0, 0, V, 1); text(s, 'QUEUE 1/1   TTY7', 12, 0, V, .42);
    // 받기: the line is typed, machine-even
    const c1 = line(s, read, 'recv', RECV, t);
    // 처리: a bar fills cell by cell, the steps scroll under it
    const k = Math.floor(clamp((t - BAR0) / (BAR1 - BAR0)) * BAR), pct = Math.round(k / BAR * 100);
    const c2 = line(s, read, 'proc', PROC, t, t >= BAR0 ? '[' + '#'.repeat(k) + '.'.repeat(BAR - k) + '] ' + String(pct).padStart(3) + '%' : '');
    if (t >= BAR0) {
      const n = Math.min(8, 1 + Math.floor((t - BAR0) / (BAR1 - BAR0) * 8));
      for (const [row, i] of [[4, n - 1], [5, n]]) {
        if (i < 1 || i > 8) continue;
        const str = `  0412.0${i} ${STEPS[i - 1]}  ok`;
        [...str].forEach((ch, col) => { const q = n === 8 && src.find(o => o.ch === ch && Math.abs(o.x - (V.ox + (col + .5) * V.cw)) < 1 && Math.abs(o.y - (V.oy + (row + .5) * V.cw * 2)) < 1); glyph(s, ch, V.ox + col * V.cw, V.oy + row * V.cw * 2, V.cw, .45 * (q ? left(q, t) : 1)); });
      }
    }
    // the turn: the log's letters fall and land as the picture
    const chan = t >= SWITCH ? 1 : 0, pop = 1 + .8 * Math.exp(-Math.max(0, t - SWITCH) / .15) * chan;
    for (const p of parts) {
      if (t < p.dep) continue;
      if (t >= p.arr) { glyph(s, p.q.ch, p.i * PW, p.j * PW * 2, PW, p.q.a * (1 + .9 * Math.exp(-(t - p.arr) / .12)) * pop, chan); continue; }
      for (const [dt, aa] of [[0, 1], [.035, .3]]) {
        if (t - dt < p.dep) continue;
        const u = clamp((t - dt - p.dep) / p.fly), size = lerp(V.cw, PW, ss(Math.min(1, u * 2.2)));
        // start anywhere inside the source letter and fade in, so departures never stack into a bright bar
        const x = lerp(p.s.x + (p.r - .5) * V.cw, p.X, ss(u)), y = lerp(p.s.y + (h2(p.j, p.i * .3) - .5) * V.cw * 1.6, p.Y, u * (.6 + .4 * u));
        glyph(s, p.q.ch, x - size / 2, y - size, size, Math.max(.3, p.q.a) * .5 * aa * clamp((t - dt - p.dep) / .3));
      }
    }
    if (t >= 3.05) read('result', '결과', ...onGlass(box, W, H));
    // the last line and the cursor
    const done = '> DONE  0.84s', nd = typed(t, 3.42, .02, done.length);
    text(s, done.slice(0, nd), 0, 21, V, 1);
    const blink = Math.floor(t / .25) % 2 === 0;
    if (nd > 0) { if (blink || nd < done.length) cursor(s, nd + 1, 21, V); }
    else if (c1 >= 0) cursor(s, c1, RECV.row, V);
    else if (c2 >= 0 && t < BAR0) cursor(s, c2, PROC.row, V);
    else if (t < SPLIT ? true : blink) cursor(s, t < SPLIT ? 13 + 1 + k : 0, t < SPLIT ? PROC.row : 21, V, t < SPLIT ? .8 : 1);
    crt.render(scene, Math.round(t * 30));
    g.drawImage(crt.canvas, 0, 0);
  },
});
