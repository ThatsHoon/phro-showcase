// Adapted from Lemo-Opuscar styles/silent-film/demo (MIT): the frame pipeline cut out of the demo's film.js
// (renderFilm, curtainsOver) and stage.js (shoot, gate). The film's sections, shots, cue sheet and cards are left out.
// Changes: one class drives the pipeline for any flow; the film is processed at `scale` of its 1440x1080 size
// (2/3 by default, for software WebGL) and printed into the gate scaled up; each developed frame is cached by its
// 24 fps frame number; `toScreen` maps a film point to the frame so must-read words can be lettered at full size.
//
// Pipeline: paint(g, ta) paints a tonal 4:3 frame (film px, 1440x1080) -> Redraw (ink lines, wash steps, boiling hatch)
// -> iris (a mask in the camera) -> FilmPost (silver/sepia print, grain, flicker, weave, scratches, burn; optional
// one-colour mask from colour(g, ta)) -> into the gate between theatre curtains -> dust and hair.
// Motion is sampled at `fps` (16, hand-cranked); flicker, weave and grain change every 24 fps frame.
import { Redraw } from './redraw.js';
import { FilmPost, damage } from './film.js';
import { iris, theatre } from './cards.js';
import { setFrame, S as IS } from './ink.js';

export const W = 1920, H = 1080, FW = 1440, FH = 1080, GATE = { x: 240, y: 0, w: FW, h: FH };
const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Projector {
  constructor({ scale = 2 / 3 } = {}) {
    this.s = scale; this.w = Math.round(FW * scale); this.h = Math.round(FH * scale);
    this.fc = mk(this.w, this.h); this.fg = this.fc.getContext('2d');
    this.mc = mk(this.w, this.h); this.mg = this.mc.getContext('2d');
    this.rd = new Redraw(this.w, this.h); this.fp = new FilmPost(this.w, this.h);
    this.cache = new Map();
  }
  /**
   * One frame into g (the 1920x1080 flow canvas). o = { paint(g, ta), colour(g, ta)?, iris: {x, y, r} in film px or null,
   * look: { strength, sepia, crank, jump, exposure, ... FilmPost params }, fps (16), curtain (1 = open),
   * redraw: Redraw params }. Returns { frame, ta, weave } (weave in film px, for lettering that rides the print).
   */
  frame(g, t, o) {
    const frame = Math.floor(t * 24 + 1e-6), fps = o.fps ?? 16, ta = Math.floor(t * fps + 1e-6) / fps;
    const look = { strength: 0.55, sepia: 0.14, ...(o.look ?? {}), frame };
    let hit = this.cache.get(frame);
    if (!hit) {
      const { fg, mg, s } = this;
      fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over'; fg.filter = 'none';
      fg.fillStyle = '#fff'; fg.fillRect(0, 0, this.w, this.h);
      setFrame(ta, { boil: 1 }); IS.sepLine = 0.5;
      fg.save(); fg.scale(s, s); o.paint(fg, ta); fg.restore();
      let src = this.rd.render(this.fc, { frame, sigma: 1.1 * s, gap: 5.5 * s, ...(o.redraw ?? {}) });
      if (o.iris) {
        fg.setTransform(1, 0, 0, 1, 0, 0); fg.drawImage(src, 0, 0); src = this.fc;
        fg.save(); fg.scale(s, s); iris(fg, FW, FH, o.iris.x, o.iris.y, o.iris.r, 4); fg.restore();
      }
      let mask = null;
      if (o.colour) {
        mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, this.w, this.h);
        mg.save(); mg.scale(s, s); o.colour(mg, ta); mg.restore(); mask = this.mc;
      }
      const dev = this.fp.render(src, look, mask);
      const keep = mk(this.w, this.h); keep.getContext('2d').drawImage(dev, 0, 0);
      const [wx, wy] = this.fp.weaveAt(frame, look);
      hit = { dev: keep, mean: this.fp.mean, weave: [wx / s, wy / s] };
      this.cache.set(frame, hit); if (this.cache.size > 6) this.cache.delete(this.cache.keys().next().value);
    }
    const curtain = o.curtain ?? 1;
    theatre(g, W, H, GATE, Math.max(0.3, hit.mean), curtain);
    g.save(); g.beginPath(); g.roundRect(GATE.x, GATE.y, GATE.w, GATE.h, 22); g.clip();
    g.imageSmoothingQuality = 'high'; g.drawImage(hit.dev, GATE.x, GATE.y, FW, FH);
    const e = g.createLinearGradient(GATE.x, 0, GATE.x + 18, 0); e.addColorStop(0, 'rgba(0,0,0,.85)'); e.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = e; g.fillRect(GATE.x, 0, 18, H);
    const e2 = g.createLinearGradient(GATE.x + FW, 0, GATE.x + FW - 18, 0); e2.addColorStop(0, 'rgba(0,0,0,.85)'); e2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = e2; g.fillRect(GATE.x + FW - 18, 0, 18, H);
    damage(g, GATE.x, GATE.y, FW, FH, frame, look.strength);
    g.restore();
    if (curtain < 1) curtainsOver(g, curtain, Math.max(0.55, hit.mean));
    this.last = hit;
    return { frame, ta, weave: hit.weave };
  }
  /** film px -> flow frame px, riding the weave of the current frame */
  toScreen(p) { const w = this.last?.weave ?? [0, 0]; return [GATE.x + p[0] + w[0], GATE.y + p[1] + w[1]]; }
}

/** velvet drapes sliding in over the screen from both sides, lit by footlights (open = 1 shows the whole screen) */
export function curtainsOver(g, open, spill) {
  const cover = (1 - open) * (W / 2 + 10);
  if (cover < 1) return;
  const c = mk(W, H), x = c.getContext('2d');
  theatre(x, W, H, { x: W / 2, y: 0, w: 0, h: H }, spill, 1);
  g.save();
  g.drawImage(c, 0, 0, W / 2, H, cover - W / 2, 0, W / 2, H);
  g.drawImage(c, W / 2, 0, W / 2, H, W - cover, 0, W / 2, H);
  g.save(); g.beginPath(); g.rect(0, 0, cover, H); g.rect(W - cover, 0, cover, H); g.clip();
  g.globalCompositeOperation = 'screen';
  const fl = g.createRadialGradient(W / 2, H + 120, 60, W / 2, H + 120, 1250);
  fl.addColorStop(0, 'rgba(255,170,110,.42)'); fl.addColorStop(0.55, 'rgba(170,70,50,.16)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fl; g.fillRect(0, 0, W, H); g.restore();
  for (const [x0, dir] of [[cover, -1], [W - cover, 1]]) { const gr = g.createLinearGradient(x0, 0, x0 + dir * 60, 0); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x0 + dir * 60), 0, 60, H); }
  g.restore();
}

/** curtain opening over [t0, t0 + d] (0 closed -> 1 open) */
export const curtainOpen = (t, t0, d = 1.1) => ss((t - t0) / d);
