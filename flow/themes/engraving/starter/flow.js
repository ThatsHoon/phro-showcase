import { defineFlow, W, H } from '/core/flow.js';
import { clamp, eio } from '/core/lib.js';
import { B, engraveShape, Wash, drawSheet, borderInk, engraveText, FONTS, PAL } from '/themes/engraving/index.js';

// A job in three steps, as three states of one plate: the figure is only outlined (받기), then worked up in
// hatching (처리), then hand-coloured (결과). The loupe starts on the first state and pulls out to the whole plate.
const PEAR = 'M0 -92 C30 -92 38 -52 46 -20 C56 14 94 40 94 88 C94 140 52 170 0 170 C-52 170 -94 140 -94 88 C-94 40 -56 14 -46 -20 C-38 -52 -30 -92 0 -92 Z';
const STEM = 'M-6 -88 C-8 -112 0 -132 14 -146 L24 -138 C12 -126 6 -110 7 -88 Z';
const LEAF = 'M12 -122 C44 -158 96 -156 122 -130 C92 -102 44 -100 12 -122 Z';
const LIGHT = [-0.6, -0.7], FY = 520, S = 1.55;
const STEPS = [
  { x: 430, text: '받기', ol: [-1.5, 0.55], label: 0.6 },
  { x: 960, text: '처리', ol: [0.8, 1.3], hatch: [1.15, 2.2], label: 1.7 },
  { x: 1490, text: '결과', ol: [1.7, 2.1], hatch: [1.95, 2.75], wash: 2.55, label: 3.0 },
];

const ink = new B.Ink(), wash = new Wash({ scale: 1.5 });
ink.group('border'); borderInk(ink, [100, 72, 1820, 1008]);
ink.instant('border');
STEPS.forEach((s, i) => {
  const at = B.xf(s.x, FY, S), g = `f${i}`;
  const body = engraveShape(PEAR, { at, light: LIGHT, spacing: 4.4, wMax: 2, outlineW: 2.2, style: 'contour', ink, g, seed: 3 });
  const leaf = engraveShape(LEAF, { at, light: LIGHT, spacing: 3.6, wMax: 1.3, angle: -0.25, ink, g: g + 'l', seed: 5 });
  engraveShape(STEM, { at, light: LIGHT, spacing: 3, wMax: 1.4, angle: 1.3, ink, g: g + 's', seed: 7 });
  // the cast shadow on the ground: one family of straight lines
  ink.group(g + 'h1'); B.hatch(ink, B.ellipse(s.x + 40, FY + 172 * S, 150 * S / 1.55, 16, 0).polys, { angle: 0.02, spacing: 3.4, tone: () => 0.45, thr: 0.1, wMax: 1.1, seed: 11 });
  const all = (k) => [g + k, g + 'l' + k, g + 's' + k];
  ink.schedule(all('ol'), ...s.ol, { conc: 2 });
  if (s.hatch) {
    const [a, b] = s.hatch, d = b - a;
    ink.schedule(all('h1'), a, a + d * 0.6, { conc: 40 });
    ink.schedule(all('h2'), a + d * 0.35, a + d * 0.85, { conc: 40 });
    ink.schedule(all('h3'), a + d * 0.6, b, { conc: 40 });
  } else for (const k of ['h1', 'h2', 'h3']) for (const n of all(k)) ink.instant(n, 99);
  if (s.wash != null) {
    wash.add({ path: body.shape.path, polys: body.shape.polys, color: '#d9a13a', origin: [s.x - 30, FY + 60], t0: s.wash, dur: 0.85, alpha: 0.8, seed: 2 });
    wash.add({ path: leaf.shape.path, polys: leaf.shape.polys, color: '#6f8f5a', origin: [s.x + 30, FY - 190], t0: s.wash + 0.35, dur: 0.5, alpha: 0.75, seed: 4 });
  }
});
ink.build();

// the loupe: on the first state, then out to the whole plate (zoom in log space)
const camAt = (t) => {
  const u = eio(clamp((t - 0.55) / 2.0)), z = Math.exp(Math.log(1.45) * (1 - u));
  return { z, cx: 600 + (W / 2 - 600) * u, cy: 615 + (H / 2 - 615) * u };
};

defineFlow({
  dur: 4,
  fonts: [`600 40px "${FONTS.roman}"`, `italic 400 40px "${FONTS.roman}"`, `600 40px "${FONTS.korean}"`, '700 22px "Noto Serif"'],
  draw(g, t, read) {
    const c = camAt(t);
    g.setTransform(c.z, 0, 0, c.z, W / 2 - c.cx * c.z, H / 2 - c.cy * c.z);
    drawSheet(g);
    wash.draw(g, t);
    ink.draw(g, t);
    engraveText(g, 'ONE JOB, IN THREE STATES.', 960, 168, { size: 46, weight: 600, track: 0.14, p: (t - 1.2) / 1.2 });
    engraveText(g, 'PL. I.', 1790, 124, { size: 20, weight: 700, track: 0.12, align: 'right', font: 'Noto Serif' });
    STEPS.forEach((s, i) => {
      const y = FY + 172 * S + 70, p = (t - s.label) / 0.3;
      engraveText(g, `FIG. ${i + 1}`, s.x, y, { size: 22, weight: 700, track: 0.2, font: 'Noto Serif', p: i ? p + 0.6 : 1 });
      engraveText(g, s.text, s.x, y + 68, { size: 50, weight: 600, track: 0.08, p });
      if (p >= 1) {
        const w = 50 * 2.08 * c.z, h = 50 * c.z, sx = W / 2 + (s.x - c.cx) * c.z, sy = H / 2 + (y + 68 - c.cy) * c.z;
        read(`s${i}`, s.text, sx - w / 2, sy - h * 0.85, w, h);
      }
    });
    engraveText(g, 'outline', STEPS[0].x, FY + 172 * S + 176, { size: 22, italic: true, p: (t - 1.0) / 0.4 });
    engraveText(g, 'hatching, crossed in the darks', STEPS[1].x, FY + 172 * S + 176, { size: 22, italic: true, p: (t - 2.0) / 0.5 });
    engraveText(g, 'coloured by hand', STEPS[2].x, FY + 172 * S + 176, { size: 22, italic: true, p: (t - 3.2) / 0.3 });
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
});
