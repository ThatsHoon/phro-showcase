// Adapted from Lemo-Opuscar styles/shadow-puppet/demo (MIT): the frame pipeline cut out of the demo's main.js (camM,
// the lamp flare and snuff curves, the exposure law, render's front/back composition) and drawRods from houyi.js.
// The film's story, hero, suns, shots and sound events are left out. Change: the WebGL screen renders at `scale` of the
// frame (2/3 by default, for software WebGL) and is printed into the flow's 2D canvas scaled up; the transmission and
// foreground canvases stay at full frame size (the shader samples them by uv). Pictures are cached by a frame key.
//
// Per frame: draw puppets into `tr` (the transmission canvas, white = clear cloth, pieces multiplied in) through a camera
// matrix C from camM(); draw the stage frame, audience and anything in front into `fr`; then show(g, o) composites
// lamp field x transmission x cloth weave, bloom and the warm vignette, and prints it into g.
import { makeGL } from './gl.js';
import { canvas } from './carve.js';
import { vnoise, lerp, eo } from '/core/lib.js';

export const W = 1920, H = 1080;

/** camera [cx, cy, z] (cloth px) -> matrix [a, b, c, d, e, f]; mir = -1 looks from behind the screen */
export const camM = ([cx, cy, z], mir = 1) => [z * mir, 0, 0, z, 960 - cx * z * mir, 540 - cy * z];
/** a cloth point through C -> viewport px */
export const ap = (C, x, y) => [C[0] * x + C[2] * y + C[4], C[1] * x + C[3] * y + C[5]];

/** the lamp's flicker: a few % of 7 Hz value noise plus a faster sine; k decorrelates lamps */
export const flicker = (t, k = 0) => 1 + 0.06 * (vnoise(t * 7 + k * 13) - 0.5) * 2 + 0.03 * Math.sin(t * 23 + k);
/** a lamp lit at `on` (flares to about 1.5x over 0.3 s, then steady) and snuffed at `off` (gutters out over 0.35 s) */
export function lampI(t, on, off = Infinity, k = 0) {
  if (t < on) return 0;
  let I = t - on < 0.3 ? lerp(0, 1, eo((t - on) / 0.3)) + 0.5 * Math.sin((t - on) / 0.3 * Math.PI) : 1;
  if (t > off) { const u = (t - off) / 0.35; I *= u < 1 ? (1 - u) * (0.7 + 0.3 * Math.sin(u * 40)) : 0; }
  return Math.max(0, I * flicker(t, k));
}
/** more lamps bleach the frame but keep it readable */
export const exposure = (lamps) => 1.75 / Math.sqrt(Math.max(1, lamps.reduce((a, l) => a + l[2], 0)));

/** control rods: soft, off the cloth, multiplied into tr (viewport px); ends are the butts in the puppeteer's hands */
export function drawRods(g, pts, ends, blur = 2.5, alpha = 0.62) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${blur}px)`; g.globalAlpha = alpha;
  pts.forEach((p, i) => {
    const e = ends[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.strokeStyle = '#2a1a10'; g.lineWidth = i === 0 ? 4.2 : 2.8; g.stroke();
    g.beginPath(); g.arc(p[0], p[1], i === 0 ? 4 : 3, 0, Math.PI * 2); g.fillStyle = '#2a1a10'; g.fill();
  });
  g.restore();
}

/** draw a carved piece (from carve.piece) through C at cloth point (x, y), scale s, rotation r; press-on / lift-off via blur and alpha */
export function put(g, C, p, x, y, { s = 1, r = 0, blur = 0, alpha = 1 } = {}) {
  const k = Math.hypot(C[0], C[1]), c = Math.cos(r), n = Math.sin(r);
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; if (blur > 0.3) g.filter = `blur(${blur * k}px)`;
  g.setTransform(C[0] * s * c, C[3] * s * n, -C[0] * s * n, C[3] * s * c, C[0] * x + C[4], C[3] * y + C[5]);
  g.drawImage(p.c, p.x0, p.y0, p.w, p.h);
  g.restore();
}
/** arrival: large and blurred onto the cloth, sharp in ~0.55 s. exit: grows, blurs and fades over ~0.9 s. Returns {s, blur, alpha} */
export function press(t, tin, tout = Infinity) {
  const a = eo(Math.min(1, Math.max(0, (t - tin) / 0.55))), o = Math.min(1, Math.max(0, (t - tout) / 0.9));
  return { s: (1 + (1 - a) * 1.6) * (1 + o * o * o * 0.9), blur: (1 - a) * 34 + o * 30, alpha: (0.35 + 0.65 * a) * (1 - o * o * o), on: t >= tin && o < 1, sharp: a >= 1 && o === 0 };
}

export class Screen {
  constructor({ scale = 2 / 3 } = {}) {
    [this.trc, this.tr] = canvas(W, H);
    [this.frc, this.fr] = canvas(W, H);
    this.s = scale;
    this.cv = Object.assign(document.createElement('canvas'), { width: Math.round(W * scale), height: Math.round(H * scale) });
    this.GL = makeGL(this.cv);
    this.cache = new Map();
  }
  /** clear both layers for a new frame: tr to white cloth, fr to transparent */
  begin() {
    const { tr, fr } = this;
    tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = 1; tr.filter = 'none'; tr.globalCompositeOperation = 'source-over'; tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H);
    fr.setTransform(1, 0, 0, 1, 0, 0); fr.globalAlpha = 1; fr.filter = 'none'; fr.globalCompositeOperation = 'source-over'; fr.clearRect(0, 0, W, H);
  }
  /**
   * Composite and print into g. o = gl.js render options with cam [cx, cy, z] in cloth px (full-frame zoom), lamps
   * [[x, y, I, core]...], expo, sigB, sigC, amb, haze, time, bloom, vign, sat, contrast, fade, mir...
   * paint() fills tr and fr (call begin() inside it); key caches the picture (pass the 24 fps frame number).
   */
  show(g, o, paint, key = null) {
    let pic = key !== null ? this.cache.get(key) : null;
    if (!pic) {
      paint(this.tr, this.fr);
      const cam = o.cam ?? [960, 540, 1];
      this.GL.render(this.trc, this.frc, { sigB: 700, sigC: 120, amb: 0.3, vign: 0.45, sat: 1.1, contrast: 0.15, bloom: 0.3, ...o, cam: [cam[0], cam[1], cam[2] * this.s] });
      pic = Object.assign(document.createElement('canvas'), { width: this.cv.width, height: this.cv.height });
      pic.getContext('2d').drawImage(this.cv, 0, 0);
      if (key !== null) { this.cache.set(key, pic); if (this.cache.size > 6) this.cache.delete(this.cache.keys().next().value); }
    }
    g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H); g.restore();
  }
}
