// Adapted from Lemo-Opuscar styles/chalkboard/demo (MIT). Cut out of the film's compositor (js/app.js): the classroom
// wall, the slates, the chalk layers, one wipe, the slate grain, the window light, the chalk front and the WebGL2 post
// pass, as one function that draws a frame from `t` and the strokes it is given. Left out: the film's wet streak,
// painted grids, subtitles and its data.
import { clamp } from '/core/lib.js';
import { bake, drawStroke } from './chalk.js';
import { installDeposit, grainTile } from './r2d.js';
import { Post } from './post.js';
import { bakeWall, bakeSlate, WALL, PW, BH } from './stage.js';
import { drawFront } from './props.js';

export { PW, BH };

/** Build the room once (in `setup`). Returns { bake(strokes), frame(o), toScreen(cam, x, y), box(cam, [x0, y0, x1, y1], slide), canvas }.
 *  Units: slate x 0..6400, y 0..1700; the front panel is x 0..PW and can slide right over the fixed right panel.
 *  A stroke has `layer`: 'FL' (front panel, default, panel units), 'FR' (right panel), 'BK' (the back board behind the
 *  front panel) or 'WORLD' (on top); a front-panel stroke with `wiped: true` is taken off by the wipe. */
export function makeBoard(W, H) {
  installDeposit();
  const WALLI = bakeWall(), BACK = bakeSlate(PW + 140, BH, 61), FR = bakeSlate(PW, BH, 71, true), FL = bakeSlate(PW, BH, 81, true);
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const post = new Post(out, W, H);
  const main = new OffscreenCanvas(W, H), mx = main.getContext('2d');
  const la = new OffscreenCanvas(W, H), lx = la.getContext('2d');
  const PAT = mx.createPattern(grainTile(), 'repeat');
  const KS = W / 1920;                                   // camera scales are given for a 1920-wide frame
  const view = c0 => { const c = { ...c0, s: c0.s * KS }; return { ...c, m: [c.s, 0, 0, c.s, W / 2 - c.cx * c.s, H / 2 - c.cy * c.s], toScreen: (x, y) => [W / 2 + (x - c.cx) * c.s, H / 2 + (y - c.cy) * c.s] }; };
  const layerOf = s => s.layer || 'FL';

  /** o = { t, cam: { cx, cy, s }, prev (the camera half a frame earlier, for motion blur), strokes, slide (front panel offset),
   *  wipe: { t0, t1, w, path: [[x, y], ...] } in front-panel units, vig } */
  function frame({ t, cam, prev = cam, strokes, slide = 0, wipe = null, vig = .3 }) {
    const v = view(cam), ox = slide, on = name => strokes.filter(s => layerOf(s) === name && t > s.t0);
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.globalAlpha = 1; mx.filter = 'none';
    mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
    mx.setTransform(...v.m); mx.imageSmoothingQuality = 'high';
    mx.drawImage(WALLI.cv, WALL[0], WALL[1], WALL[2], WALL[3]);
    if (ox > 1) { mx.drawImage(BACK.cv, -BACK.m, 0, BACK.cv.width, BH); for (const s of on('BK')) drawStroke(mx, s, t); }
    mx.drawImage(FR.cv, PW - FR.m, 0, FR.cv.width, BH);
    for (const s of on('FR')) drawStroke(mx, s, t);
    if (ox > 1) { const g = mx.createLinearGradient(ox - 60, 0, ox, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); mx.fillStyle = g; mx.fillRect(ox - 60, 0, 60, BH); }
    mx.drawImage(FL.cv, ox - FL.m, 0, FL.cv.width, BH);
    // front-panel chalk: what the wipe takes goes on its own layer, the band is cut out of it, a thin haze stays
    const M = [v.m[0], 0, 0, v.m[3], v.m[4] + ox * v.s, v.m[5]], front = on('FL');
    let hp = null;
    if (wipe && t > wipe.t0) {
      const P = wipe.path, n = Math.max(2, Math.round(P.length * clamp((t - wipe.t0) / (wipe.t1 - wipe.t0))));
      hp = new Path2D(); P.slice(0, n).forEach(([x, y], i) => i ? hp.lineTo(x, y) : hp.moveTo(x, y));
    }
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H); lx.filter = 'none'; lx.globalCompositeOperation = 'source-over';
    lx.setTransform(...M);
    for (const s of front) if (s.wiped) drawStroke(lx, s, t);
    if (hp) {
      lx.globalCompositeOperation = 'destination-out'; lx.filter = `blur(${Math.max(1, 16 * v.s)}px)`; lx.lineCap = 'round'; lx.lineJoin = 'round'; lx.lineWidth = wipe.w; lx.strokeStyle = '#000';
      lx.stroke(hp); lx.globalCompositeOperation = 'source-over'; lx.filter = 'none';
    }
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.drawImage(la, 0, 0);
    if (hp) {
      mx.save(); mx.setTransform(...M); mx.filter = `blur(${Math.max(1, 12 * v.s)}px)`;
      mx.strokeStyle = 'rgba(160,176,168,.024)'; mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.lineWidth = wipe.w * .9; mx.stroke(hp); mx.restore();
    }
    mx.setTransform(...M);
    for (const s of front) if (!s.wiped) drawStroke(mx, s, t);
    mx.setTransform(...v.m);
    for (const s of on('WORLD')) drawStroke(mx, s, t);
    // slate micro grain where it can be seen
    if (v.s / KS > .6) {
      mx.save(); mx.beginPath(); mx.rect(0, 0, 6400, BH); mx.clip();
      PAT.setTransform(new DOMMatrix([.25, 0, 0, .25, 0, 0])); mx.globalCompositeOperation = 'soft-light'; mx.globalAlpha = Math.min(.2, (v.s / KS - .6) * .3);
      mx.fillStyle = PAT; mx.fillRect(0, 0, 6400, BH); mx.restore();
    }
    // light from the windows on the left: a soft falloff and a slanted warm patch low on the left
    mx.save(); mx.setTransform(...v.m);
    const lg = mx.createLinearGradient(-1500, 0, 7900, 0); lg.addColorStop(0, 'rgb(255,250,240)'); lg.addColorStop(.45, 'rgb(236,236,232)'); lg.addColorStop(1, 'rgb(196,198,200)');
    mx.globalCompositeOperation = 'multiply'; mx.fillStyle = lg; mx.fillRect(-1500, -1500, 9400, 4900);
    mx.globalCompositeOperation = 'screen'; mx.filter = `blur(${Math.max(3, 40 * v.s)}px)`;
    const pane = (x, y, w, h, a) => { mx.fillStyle = `rgba(255,212,150,${a})`; mx.beginPath(); mx.moveTo(x, y); mx.lineTo(x + w, y + w * .28); mx.lineTo(x + w, y + w * .28 + h); mx.lineTo(x, y + h); mx.closePath(); mx.fill(); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) pane(-260 + i * 400, 1060 + j * 330 + i * 400 * .28, 360, 300, .07 - i * .018);
    mx.restore();
    // the chalk's front: a few bright grains where the writing is now
    mx.setTransform(1, 0, 0, 1, 0, 0);
    for (const s of strokes) {
      if (t <= s.t0 || t >= s.t1) continue;
      const p = s.at(s.prog(t) * s.len);
      drawFront(mx, t, v, p[0] + (layerOf(s) === 'FL' ? ox : 0), p[1], s.color, Math.min(s.w, 9), .5);
    }
    const k = prev.s / cam.s;
    post.draw(main, [k, 0, 0, 0, k, 0, W / 2 - k * W / 2 + prev.s * KS * (cam.cx - prev.cx), H / 2 - k * H / 2 + prev.s * KS * (cam.cy - prev.cy), 1], t, vig);
    return out;
  }
  /** The screen box [x, y, w, h] of a board box [x0, y0, x1, y1] (front-panel units when `slide` is given), for read(). */
  const box = (cam, b, slide = 0) => { const v = view(cam), [a, c] = v.toScreen(b[0] + slide, b[1]), [d, e] = v.toScreen(b[2] + slide, b[3]); return [a, c, d - a, e - c]; };
  return { frame, box, bake: strokes => { for (const s of strokes) if (!s.sprite) bake(s, s.o.R || 2); return strokes; }, canvas: out };
}
