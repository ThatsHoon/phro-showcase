// engine.js — the cartoon's reusable parts on top of toon.js.
// Adapted from Lemo-Opuscar styles/scifi-toon/demo (MIT). Cut out of the film's files:
//   chars.js  -> eye, mouth, hand, sweat (the film's cast, mug, remote and coffee cup are left out)
//   worlds.js -> portal (given a `pal` so the glow can be another colour; the film's worlds and creatures are left out)
//   main.js   -> cam, popOpen, landSq, arcPos, sucked, swirlWipe, tag (shots, voice, subtitles, title and end card are left out)
// New here, not in the demo: q12, pop12, caption (Korean captions in a canvas font), star, critter (a neutral cast member to dress).
import { clamp, lerp, seg, ei, back, hash, vnoise, TAU } from '/core/lib.js';
import * as T from './toon.js';
import { INK, push, pop, reset, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rect, rr, quad, noodle, dot } from './toon.js';

export const PAL = { white: '#ffffff', mouthIn: '#4a1a2a', tongue: '#e8637a', sweat: '#bfe9ff' };
// The travel device's glow. Nothing else in a world may use these colours.
// The demo's portal is a green swirl. A flow's default is blue, so it is not read as an existing show's portal
// (the style's own document warns about this); pass another `pal` to change it.
export const GLOW = { rim: '#2a8fe0', inner: '#58c0ff', armA: '#1c6fd0', armB: '#9be4ff', core: '#e4f8ff', spark: '#bfeaff', halo: '110,200,255' };

// —— time on twos ——
export const q12 = t => Math.floor(t * 12 + 1e-6) / 12;                       // characters, mouths, blinks step at 12 fps
export const pop12 = (t, t0, d = .18) => t < t0 ? 0 : back(seg(q12(t), t0, t0 + d), 2.2);   // a pop-in on 12 fps steps
export const popOpen = x => x <= 0 ? 0 : back(clamp(x / .32), 1.7);          // the portal's gentle ~12 % overshoot
export const landSq = (t, tl) => { const u = t - tl; if (u < 0 || u > .5) return 1; return 1 - .22 * Math.exp(-u * 9) * Math.cos(u * 30); };
export const arcPos = (t, t0, t1, a, b, h) => { const u = clamp((t - t0) / (t1 - t0)); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h]; };
// A pose {x, y, s, sq, lean} pulled into the device at (px, py): u 0..1
export function sucked(P, u, px, py) {
  u = ei(u); if (u <= 0) return P;
  return { ...P, x: lerp(P.x, px, u), y: lerp(P.y, py, u), s: (P.s ?? 1) * (1 - u * .95), sq: (P.sq ?? 1) * (1 + u * .6), lean: (P.lean || 0) + u * .4 };
}

// —— camera (on ones): centre, zoom, roll, shake in px ——
export function cam(cx, cy, z = 1, rot = 0, shake = 0, t = 0) {
  reset(); translate(T.W / 2, T.H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
}

// —— face parts ——
// Big white eye, small pupil. lid: share covered by the upper lid; closed: a contented arc
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = '#f2c9a0', closed = false, lw = 6, jitter = 0, lower = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) { const yb = cy + ry - lower * 2 * ry; fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 }); stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8); }
    }
  });
}
// Mouth: o open 0..1, w width, sm corners (+ smile, - frown), skew lopsided
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) {
    stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw);
    stroke([[lc[0] - 4, lc[1] - 5 * Math.sign(sm || 1)], [lc[0] + 3, lc[1] + 3]], lw * .7);
    return;
  }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  shape([...up, ...dn], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + (cy - Math.min(lc[1], rc[1])) * .2 + 6), PAL.white, { boil: .3 });
      if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 21, col = '#f2c9a0', { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: PAL.sweat, lw: 5 });
export function star(x, y, r, fill = '#ffe066') {
  if (r <= 0) return;
  shape([[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28], [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], { fill, lw: 5 });
}

// —— a cast member to dress: a lump with two touching eyes, a mouth, noodle arms ——
// P: {x, y (feet), s, w, h (build), face (1 right, -1 left), col, colS, sq, lean, bob, lid, blink, look, brow (+ worried),
//     eyeS, pupil, mouth:{o,w,sm,skew}, armL/armR:[dx, dy, bend, fist] from the shoulder, nerv 0..1, sweat, t, wear(top)}
export function critter(P) {
  const f = P.face ?? 1, ner = P.nerv ?? 0, t = P.t ?? 0, col = P.col ?? '#b9a7dc', colS = P.colS ?? '#8e79bd', w = P.w ?? 1, h = P.h ?? 1;
  const jit = ner ? (hash(Math.floor(t * 12) * 3.3) - .5) * 6 * ner : 0;
  push(); translate(P.x + jit, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  for (const sx of [-1, 1]) { const fx = sx * 50 * w; shape(spline([[fx - 34, 2], [fx - 28, -22], [fx + 8, -26], [fx + 40, -10], [fx + 36, 4]]), { fill: colS, lw: 6 }); }
  push(); rotate(P.lean ?? 0);
  const top = -300 * h, sh = top * .55;
  const arm = (sx, a) => {
    const s0 = [sx * 94 * w, sh], hp = [s0[0] + a[0], s0[1] + a[1]];
    shape(noodle(s0, hp, a[2] ?? sx * 14, 30, 24), { fill: col, lw: 7 });
    hand(hp[0], hp[1], Math.atan2(hp[1] - s0[1], hp[0] - s0[0]), 17, col, { fist: !!a[3] });
  };
  arm(-1, P.armL || [-22, 100]);
  shape(spline([[0, top], [70 * w, top * .93], [104 * w, top * .6], [112 * w, top * .22], [84 * w, -14], [0, -6], [-84 * w, -14], [-112 * w, top * .22], [-104 * w, top * .6], [-70 * w, top * .93]]), {
    fill: col, lw: 7, shade: () => fillOnly(spline([[46 * w, top * 1.05], [130 * w, top * .7], [130 * w, 10], [50 * w, 10], [86 * w, top * .4]]), colS, { boil: .4 }),
  });
  const es = P.eyeS ?? 1, ey = top * .68, lid = P.blink ? 1 : (P.lid ?? 0), look = P.look || [0, 0];
  const shake = ner ? (hash(Math.floor(t * 24) * 1.7) - .5) * 3 * ner : 0;
  eye(-8, ey, 34 * es, 37 * es, { lid, look, skin: col, pupil: P.pupil ?? 4.5, jitter: shake });
  eye(-8 + 59 * es, ey - 2, 27 * es, 32 * es, { lid, look, skin: col, pupil: (P.pupil ?? 4.5) * .9, jitter: shake });
  const br = P.brow ?? 0, by = ey - 48 * es;
  stroke([[-46, by + br * 10], [8, by - br * 8]], 7); stroke([[30, by - br * 8 - 2], [82, by + br * 10 - 2]], 7);
  const m = P.mouth || {};
  mouth(22, ey + 37 * es + 34, 62, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? 0, skew: m.skew || 0 });
  if (P.wear) P.wear(top);
  arm(1, P.armR || [22, 100]);
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-124 * w, top * .9 + u * 40, 1); sweat(130 * w, top * .8 + ((u + .5) % 1) * 40, .8); }
  pop();
}

// —— the portal: lumpy rim, spiral arms on ones, pale core, sparks, drips. The only thing that glows ——
export function portal(cx, cy, r, t, { open = 1, sx = .74, spin = 1, pal = GLOW } = {}) {
  if (open <= .001) return;
  const R = r * open;
  push(); translate(cx, cy); scale(sx, 1);
  fillOnly(ell(0, 0, R * 1.55, R * 1.45, 48), `rgba(${pal.halo},.14)`, { boil: .6 });
  fillOnly(ell(0, 0, R * 1.28, R * 1.22, 48), `rgba(${pal.halo},.18)`, { boil: .6 });
  const rim = [], N = 22;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, k = 1 + .09 * (vnoise(i * 1.7 + t * 3) - .5) * 2 + .05 * Math.sin(a * 5 + t * 6); rim.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
  shape(spline(rim), {
    fill: pal.rim, lw: 8, shade: () => {
      fillOnly(ell(0, 0, R * .9, R * .9, 40), pal.inner, { boil: .3 });
      const arms = 5;
      for (let k = 0; k < arms; k++) {
        const pts = [], pts2 = [];
        for (let j = 0; j <= 22; j++) {
          const u = j / 22, rad = R * (1 - u) * .95, a = k / arms * TAU + u * 3.6 + t * 2.6 * spin;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
          const a2 = a + .55 * (1 - u * .7); pts2.push([Math.cos(a2) * rad, Math.sin(a2) * rad]);
        }
        fillOnly([...pts, ...pts2.reverse()], k % 2 ? pal.armB : pal.armA, { boil: .4 });
      }
      fillOnly(ell(0, 0, R * .3, R * .3, 24), pal.core, { boil: .5 });
      fillOnly(ell(0, 0, R * .14, R * .14, 16), '#ffffff', { boil: .5 });
    }
  });
  for (let i = 0; i < 12; i++) {
    const a = hash(i) * TAU + t * (1.5 + hash(i + 4) * 2), d = R * (1.05 + .25 * ((t * .8 + hash(i + 9)) % 1));
    dot(Math.cos(a) * d, Math.sin(a) * d, 5 + hash(i + 2) * 4, i % 3 ? pal.spark : '#ffffff');
  }
  if (open > .6) for (let i = 0; i < 3; i++) {
    const u = (t * .9 + i / 3) % 1, x = (-.4 + i * .4) * R, y0 = R * .92;
    shape(spline([[x - 10, y0], [x + 10, y0], [x + 7, y0 + 20 + u * 40], [x, y0 + 32 + u * 50], [x - 7, y0 + 20 + u * 40]]), { fill: pal.rim, lw: 6 });
  }
  pop();
}
// Full-screen swirl wipe centred on time tc, half-width hw seconds: the cut between worlds sits at tc
export function swirlWipe(t, tc, hw = .3, pal = GLOW) {
  const d = Math.abs(t - tc); if (d > hw) return;
  reset(); portal(T.W / 2, T.H / 2, 1350 * Math.pow(1 - d / hw, .6), t, { open: 1, sx: 1, spin: 2.2, pal });
  if (d < .03) T.screenRect(pal.core, .7);
}

// —— screen layer ——
// Retro terminal readout, typed in from time a. Latin only.
export function tag(t, a, id, desc = '', bg = '#1b1422', fg = '#7dffb0', x = 70, y = 62) {
  if (t < a) return;
  const g = T.g, n = Math.floor((t - a) * 40), s1 = id.slice(0, n), s2 = desc.slice(0, Math.max(0, n - id.length));
  reset(); push(); translate(x, y); scale(back(seg(t, a, a + .18), 2.2));
  g.font = '700 50px "Ubuntu Mono"'; const w1 = Math.max(g.measureText('> ' + id).width, g.measureText(desc).width * .72) + 60;
  shape(rr(0, 0, Math.max(360, w1), desc ? 118 : 76, 12), { fill: bg, lw: 7 });
  T.text('> ' + s1 + (n < id.length && Math.floor(t * 6) % 2 ? '_' : ''), 24, 38, { font: '700 50px "Ubuntu Mono"', fill: fg, align: 'left' });
  if (desc) T.text(s2, 26, 86, { font: '400 36px "Ubuntu Mono"', fill: fg, align: 'left' });
  pop();
}
// The cartoon's own caption: heavy white type with a thick ink outline, at a world point (through the current camera).
// p is its pop (pop12); it is reported to the check once it has settled.
export function caption(read, id, str, wx, wy, p = 1, { size = 64, fill = '#ffffff', line = 12 } = {}) {
  if (p <= 0) return;
  const g = T.g, [x, y] = T.tx(wx, wy);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `900 ${size}px "Noto Sans KR"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(str).width;
  g.translate(x, y); g.scale(p, p);
  g.lineWidth = line; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(str, 0, 0);
  g.fillStyle = fill; g.fillText(str, 0, 0);
  g.restore();
  if (read && Math.abs(p - 1) < .02) read(id, str, x - w / 2, y - size / 2, w, size);
}
