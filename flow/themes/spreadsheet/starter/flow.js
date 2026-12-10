import { defineFlow } from '/core/flow.js';
import { clamp, seg } from '/core/lib.js';
import * as S from '/themes/spreadsheet/engine.js';

// A job in three steps, told inside one sheet. 660 values arrive (받기), one rule is typed and fires in rings (처리),
// and the zoom pulls out until the painted cells are a picture: the answer (결과).
const B = { c0: 7, c1: 26, r0: 2, r1: 34 };                       // the data block
const N = (B.c1 - B.c0 + 1) * (B.r1 - B.r0 + 1);
const STEPS = [{ text: '받기', r0: 2 }, { text: '처리', r0: 14 }, { text: '결과', r0: 26 }];
const label = (s) => [1, 5, s.r0, s.r0 + 2], value = (s) => [1, 5, s.r0 + 3, s.r0 + 8];
const T = { hop0: 1.02, hop1: 1.3, type0: 1.35, type1: 1.88, enter: 1.95, hop2: 2.95, land: 3.2 };

// the picture hidden in the values: a tick. A cell passes when its centre is near the tick's two strokes.
const TICK = [[250, 400], [520, 610], [1040, 130]];
const dSeg = (px, py, [ax, ay], [bx, by]) => { const u = clamp(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)); return Math.hypot(px - ax - u * (bx - ax), py - ay - u * (by - ay)); };
const cells = new Map();
for (let i = B.c0; i <= B.c1; i++) for (let j = B.r0; j <= B.r1; j++) {
  const px = (i - B.c0 + 0.5) * S.CWID, py = (j - B.r0 + 0.5) * S.RH, h = S.hash2(i, j);
  const pass = Math.min(dSeg(px, py, TICK[0], TICK[1]), dSeg(px, py, TICK[1], TICK[2])) < 84;
  cells.set(i + ',' + j, {
    pass, val: pass ? 50 + Math.floor(h * 50) : 10 + Math.floor(h * 40),
    ta: -0.2 + (j - B.r0) * 0.03 + (i - B.c0) * 0.006 + h * 0.03,                    // arrives, row by row
    tp: T.enter + 0.04 + S.ringD(i, j, B.c0, 19.5) * 0.05 + h * 0.04,                // painted, ring by ring
  });
}
const all = [...cells.values()], PASS = all.filter((c) => c.pass).length;

const CAM = [
  { t: 0, at: [7.3, 9.9], z: 2.0 },
  { t: 1.0, at: [7.3, 11.5], z: 1.92, e: 'ss' },
  { t: 1.4, at: [7.6, 17.5], z: 1.8, e: 'eio' },
  { t: 1.95, at: [7.8, 17.8], z: 1.74, e: 'ss' },
  { t: 3.05, at: [14, 18.5], z: 1.04, e: 'eio' },
  { t: 4, at: [14, 18.5], z: 1.04 },
];
const FX = [['=IF(', S.C.ink], ['data', S.C.refA], ['>=50, "pass", "hold")', S.C.ink]];

function cell(t, i, j) {
  const c = cells.get(i + ',' + j);
  if (!c || t < c.ta) return null;
  if (t < c.tp) return { val: c.val, flash: 0 };
  return { fill: c.pass ? S.C.ok : S.C.big, ink: c.pass ? S.C.okInk : S.C.bigInk, val: c.val, flash: t - c.tp < 0.12 ? (1 - (t - c.tp) / 0.12) * 0.8 : 0 };
}

defineFlow({
  dur: 4,
  fonts: ['500 20px "Noto Sans"', '700 20px "Noto Sans"', '700 40px "Noto Sans KR"', '700 40px "Noto Sans CJK KR"'],
  draw(g, t, read) {
    const V = S.view(S.camera(CAM, t)), z = V.z;
    const got = all.filter((c) => t >= c.ta).length, painted = all.filter((c) => t >= c.tp).length, passed = all.filter((c) => c.pass && t >= c.tp).length;
    // the selected cell: value 1, four hops down to value 2, four more to value 3
    const h1 = S.hop({ c: 1, r: 5 }, { c: 1, r: 17 }, 4, T.hop0, T.hop1, t), h2 = S.hop({ c: 1, r: 17 }, { c: 1, r: 29 }, 4, T.hop2, T.land, t);
    const sr = t < T.hop2 ? h1.r : h2.r, sel = [1, 5, sr, sr + 5];
    const editing = t >= T.type0 && t < T.enter;

    S.sheet(g, V, (i, j) => cell(t, i, j), () => {
      STEPS.forEach((s, n) => {
        const [x, y, w, h] = S.merged(g, V, label(s), { fill: S.C.small });
        S.text(g, s.text, x + 14 * z, y + h / 2 + 1, `700 ${38 * z}px ${S.UI}`, S.C.ink);
        S.text(g, `0${n + 1}`, x + w - 12 * z, y + h / 2 + 1, `500 ${15 * z}px ${S.UI}`, '#7b86a8', 'right');
        if (y >= V.SHEET_Y && y + h <= S.SHEET_B) read(`s${n}`, s.text, x + 14 * z, y + h / 2 - 22 * z, 72 * z, 44 * z);
        // the value under the label
        const done = n === 2 && t >= T.land;
        const [vx, vy, vw, vh] = S.merged(g, V, value(s), { fill: done ? S.C.ok : '#ffffff', lw: done ? 2.5 : 1.5 });
        const big = (str, col, k = 1) => S.text(g, str, vx + vw - 16 * z, vy + vh / 2 + 2, `700 ${64 * z * k}px ${S.UI}`, col, 'right');
        const small = (str, col) => S.text(g, str, vx + 14 * z, vy + 18 * z, `500 ${14 * z}px ${S.UI}`, col);
        if (n === 0) { big(String(got), S.C.ink); small('cells in', '#77766f'); }
        if (n === 1 && editing) {
          let tx = vx + 14 * z; const f = `700 ${17 * z}px ${S.UI}`;
          for (const [ch, col] of S.typedParts(FX, t, T.type0, T.type1)) { S.text(g, ch, tx, vy + vh / 2 + 1, f, col); tx += g.measureText(ch).width; }
          if (Math.floor(t * 8) % 2 === 0) S.rect(g, tx + 2, vy + vh * 0.3, 2.5, vh * 0.4, S.C.ink);
        }
        if (n === 1 && t >= T.enter) { big('≥ 50', S.C.ink, S.popK(t, T.enter)); small('rule', '#77766f'); }
        if (n === 2 && painted > 0) { big(String(passed), done ? S.C.okInk : '#9a9a94', S.popK(t, T.land)); small(done ? '▲ pass' : 'pass', done ? S.C.okInk : '#77766f'); }
      });
      if (editing && t >= T.type0 + 0.2) S.refBox(g, V, [B.c0, B.c1, B.r0, B.r1], S.C.refA, 3);
      for (const [h, t0, t1] of [[h1, T.hop0, T.hop1], [h2, T.hop2, T.land]]) {
        if (h.n > 0) { const th = t0 + (t1 - t0) * h.n / 4, r = h.r - 3; S.trail(g, V, [1, 5, r, r + 5], 1 - (t - th) / 0.22); }
      }
      S.selection(g, V, sel, t);
    });
    S.headers(g, V, { sel });
    const sweeping = t >= T.enter && painted < N;
    S.chrome(g, V, t, {
      file: 'job-0412.sheet', about: `1 cell = 1 record  ·  ${N} records`, saved: t < 0.9 ? false : !sweeping, tabs: ['inbox', 'notes'],
      name: S.colName(1) + (sr + 1),
      formula: t < T.hop0 ? S.flat([['=IMPORT(', S.C.ink], ['inbox', S.C.refB], [')', S.C.ink]]) : t < T.type0 ? [] : t < T.hop2 ? S.typedParts(FX, t, T.type0, T.type1) : t < T.land ? [] : S.flat([['=COUNTIF(', S.C.ink], ['data', S.C.refA], [', "pass")', S.C.ink]]),
      caret: editing, after: t >= T.land ? `→  ${PASS}` : '',
      rule: t < T.enter ? 'Rule: none' : 'Rule: ≥ 50 → lime, else indigo', pressed: { cf: sweeping },
      mode: got < N ? 'Recalc' : editing ? 'Edit' : sweeping ? 'Recalc' : 'Ready',
      msg: got < N ? `Importing  ${got} / ${N} cells` : editing ? '' : t < T.enter ? `Count  ${N}` : sweeping ? `Applying conditional format  ${painted} / ${N} cells` : `Count  ${N}  ·  pass  ${PASS}`,
    });
  },
});
