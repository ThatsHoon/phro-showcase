// 80s Cel Anime: the tape, the cel layer and the handful of moves a flow needs on top of cel.js, fx.js, bg.js and post.js.
// Adapted from Lemo-Opuscar styles/cel-anime-80s/demo (MIT). Cut out of the film's files and rewritten as helpers:
// main.js (the scene / glow / subtitle canvases and the CRT call), shots.js (the cel layer that stamps its silhouette
// into the glow, the neon light bands), scenes1.js (the backlit chrome title), scenes3.js (the impact frame),
// hud.js (the tape subtitle), story.js (stepping on twos and threes). The film's shots, story, voice and sound are not here.
import { canvas, W, H, rgba } from './cel.js';
import { speedLines } from './fx.js';
import { makePost } from './post.js';

// The demo's Kanit, Dela Gothic One and Barlow files are not shipped: installed fonts stand in.
export const KR = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
export const LATIN = `"Ubuntu Sans", ${KR}`;
export const FONTS = ['900 60px "Noto Sans KR"', '700 60px "Noto Sans KR"', 'italic 800 60px "Ubuntu Sans"', '600 60px "Ubuntu Sans"'];

// Limited animation: cels on twos (12 fps), acting on threes (8 fps). Camera and light stay on ones.
export const f12 = (t) => Math.floor(t * 12 + 1e-6);
export const q12 = (t) => f12(t) / 12;
export const q8 = (t) => Math.floor(t * 8 + 1e-6) / 8;

/**
 * One tape: `g` is the picture, `e` the glow (only what emits light, on black), `sub` the subtitle layer.
 * begin() clears the three; layer(fn) draws a cel and blocks the glow behind it; print(out, t, over) runs the
 * videotape + CRT pass and prints the result into the flow's canvas. `over` overrides post.js params
 * (bloom, track for tracking noise, power for the switch-on, ...).
 * scale 1 is the demo's pass at full size. The render browser draws WebGL in software, where that pass costs most of a
 * frame, so scale 0.5 (added here) runs bloom, grade and chroma bleed at half size and lays the subtitle, the
 * scanlines and the grille over the enlarged picture on the 2D canvas, at output pixels as the demo has them.
 */
export function makeTape({ scale = 1 } = {}) {
  const [sc, g] = canvas(W, H), [gc, e] = canvas(W, H), [oc, sub] = canvas(W, H);
  const [LC, LG] = canvas(W, H), [MC, MG] = canvas(W, H);
  const glc = document.createElement('canvas');
  glc.width = Math.round(W * scale); glc.height = Math.round(H * scale);
  const post = makePost(glc);
  const half = scale < 1;
  // 3 px scanlines and an RGB grille as one multiply tile (post.js: scan .18, grille .06)
  const [tile, tg] = canvas(3, 3);
  [[255, 226, 226], [226, 255, 226], [226, 226, 255]].forEach((c, x) => [1, .9, .87].forEach((k, y) => {
    tg.fillStyle = `rgb(${c.map((v) => Math.round(v * k)).join(',')})`; tg.fillRect(x, y, 1, 1);
  }));
  let lines = null;
  const reset = (x) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.shadowColor = 'transparent'; };
  return {
    g, e, sub, post,
    begin() {
      for (const x of [g, e, sub]) reset(x);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
      sub.clearRect(0, 0, W, H);
    },
    // fn(c) draws on a clear layer; the layer is pasted on the picture and its black silhouette on the glow,
    // so neon never shines through a cel. o.occlude false keeps the glow (an impact frame), o.alpha fades the cel.
    layer(fn, o = {}) {
      reset(LG); LG.clearRect(0, 0, W, H);
      LG.save(); fn(LG); LG.restore();
      g.save(); if (o.alpha != null) g.globalAlpha = o.alpha; g.drawImage(LC, 0, 0); g.restore();
      if (o.occlude !== false) {
        reset(MG); MG.clearRect(0, 0, W, H); MG.drawImage(LC, 0, 0);
        MG.globalCompositeOperation = 'source-in'; MG.fillStyle = '#000'; MG.fillRect(0, 0, W, H);
        e.save(); e.setTransform(1, 0, 0, 1, 0, 0); e.drawImage(MC, 0, 0); e.restore();
      }
      return LC;
    },
    print(out, t, over = {}) {
      if (!half) { post.render(sc, gc, Math.round(t * 24), oc, over); out.drawImage(glc, 0, 0); return; }
      post.render(sc, gc, Math.round(t * 24), null, { scan: 0, grille: 0, bleed: 7 * scale, rshift: 2 * scale, ...over });
      out.save();
      out.imageSmoothingQuality = 'high'; out.drawImage(glc, 0, 0, W, H);
      out.drawImage(oc, 0, 0);
      lines ??= out.createPattern(tile, 'repeat');
      out.globalCompositeOperation = 'multiply'; out.fillStyle = lines; out.fillRect(0, 0, W, H);
      out.restore();
    },
  };
}

/** Both the picture and the glow get the same camera: zoom z about (cx, cy), then shift. Pair with unframe(). */
export function frame(tape, z, cx = W / 2, cy = H / 2, dx = 0, dy = 0) {
  for (const x of [tape.g, tape.e]) { x.save(); x.translate(cx + dx, cy + dy); x.scale(z, z); x.translate(-cx, -cy); }
}
export const unframe = (tape) => { tape.g.restore(); tape.e.restore(); };

/** Move light, not drawings: coloured bands crossing a held cel. Call inside layer(fn) after the cel is drawn. */
export function lightBands(c, t, { cols = ['#ff3fa4', '#35e7ff', '#ffd23f'], speed = 1300, gap = 900, half = 220, a = .28 } = {}) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
  const span = gap * cols.length + 200;
  cols.forEach((col, k) => {
    const x = W + 400 - ((t * speed + k * gap) % span);
    const gr = c.createLinearGradient(x - half, 0, x + half, 0);
    gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(.5, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    c.fillStyle = gr; c.fillRect(x - half, 0, half * 2, H);
  });
  c.restore();
}

/**
 * Impact frame: the cel as one flat silhouette over radial lines, for two frames (1/12 s) before the result.
 * fn(c) draws the cel; dark true is the black-and-white one (dark silhouette on a pale ground).
 */
export function impact(tape, fn, { cx = W / 2, cy = H / 2, dark = false, lines = '#ff2a3a', seed = 61 } = {}) {
  const { g } = tape;
  g.fillStyle = dark ? '#f4f0ff' : '#0a0410'; g.fillRect(0, 0, W, H);
  if (!dark) speedLines(g, 1, { type: 'radial', cx, cy, n: 90, col: lines, a: .9, r0: 100, seed });
  tape.layer((c) => {
    fn(c);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in';
    c.fillStyle = dark ? '#0a0612' : '#ffffff'; c.fillRect(0, 0, W, H);
  }, { occlude: false });
  if (dark) speedLines(g, 2, { type: 'radial', cx, cy, n: 60, col: '#0a0612', a: .8, r0: 500, seed: seed + 1 });
  return { bloom: dark ? .2 : .4 };
}

/** 0..1 for a backlit sign switching on: dark, a weak flicker, a stronger one, then steady, stepped at 12 fps. */
export function flicker(lt) {
  const k = Math.floor(lt * 12);
  return lt < 0 || k < 1 ? 0 : k === 1 ? .3 : k === 2 ? 0 : k === 3 ? .6 : 1;
}

/**
 * The backlit title: heavy slanted letters in a chrome gradient (sky, a white horizon line, violet, pink, gold) with a
 * dark and a neon outline on the picture, and the same letters as light on the glow. `on` is flicker(lt).
 * Latin sets in an italic; Korean has no italic here, so `slant` shears it. Returns the box to register with read().
 */
export function chromeTitle(tape, text, x, y, size, { on = 1, neon = '#ff3fa4', font = `900 ${size}px ${KR}`, slant = .18, flat = null } = {}) {
  const { g, e } = tape;
  let w = 0;
  for (const c of [g, e]) {
    c.save(); c.translate(x, y); c.transform(1, 0, -slant, 1, 0, 0);
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    if (c === g) {
      w = c.measureText(text).width;
      c.globalAlpha = .25 + .75 * on;
      c.strokeStyle = '#120830'; c.lineWidth = size * .115; c.strokeText(text, 0, 0);
      c.strokeStyle = neon; c.lineWidth = size * .044; c.strokeText(text, 0, 0);
      if (flat) c.fillStyle = flat;
      else {
        const gr = c.createLinearGradient(0, -size * .86, 0, size * .08);
        gr.addColorStop(0, '#e8f6ff'); gr.addColorStop(.46, '#7fc8ff'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(.54, '#3a2a7a'); gr.addColorStop(.8, '#ff6aa0'); gr.addColorStop(1, '#ffd08a');
        c.fillStyle = gr;
      }
      c.fillText(text, 0, 0);
    } else {
      c.strokeStyle = rgba(neon, .8 * on); c.lineWidth = size * .06; c.strokeText(text, 0, 0);
      c.fillStyle = rgba(flat ?? '#9fd8ff', (flat ? .7 : .12) * on); c.fillText(text, 0, 0);
    }
    c.restore();
  }
  return { x: x - w / 2 - size * .1, y: y - size * .95, w: w + size * .2, h: size * 1.1 };
}

/** The running light: a soft white bar crossing the glow at x, from y0 down h. Draw after the title. */
export function sweep(tape, x, y0, h, half = 120, a = .75) {
  const { e } = tape;
  e.save(); e.globalCompositeOperation = 'lighter';
  const sg = e.createLinearGradient(x - half, 0, x + half, 0);
  sg.addColorStop(0, rgba('#ffffff', 0)); sg.addColorStop(.5, rgba('#ffffff', a)); sg.addColorStop(1, rgba('#ffffff', 0));
  e.fillStyle = sg; e.fillRect(x - half, y0, half * 2, h); e.restore();
}

/**
 * A subtitle recorded on the tape: cream-yellow with a thick dark outline, centred above the bottom edge. It goes on
 * the `sub` layer, which is laid over the graded picture and under the scanlines, so it stays sharp.
 * With `read` and an id the line is registered for the reading check. o.color '#8ff4ff' is the second voice;
 * o.tag adds its small boxed label.
 */
export function subtitle(tape, read, id, text, { size = 60, y = H - 104, color = '#fff0a0', tag = null } = {}) {
  const c = tape.sub;
  c.save(); c.textBaseline = 'middle'; c.lineJoin = 'round'; c.textAlign = 'left';
  c.font = `700 ${size}px ${LATIN}`;
  const tw = c.measureText(text).width, tagW = tag ? 150 : 0, x = (W - tw - tagW) / 2 + tagW;
  if (tag) {
    const tx = x - tagW, ty = y - 24;
    c.fillStyle = rgba('#07121a', .78); c.beginPath(); c.roundRect(tx, ty, 128, 48, 8); c.fill();
    c.strokeStyle = color; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#ff4a4a'; c.beginPath(); c.arc(tx + 24, y, 8, 0, 7); c.fill();
    c.font = `700 28px ${LATIN}`; c.fillStyle = color; c.fillText(tag, tx + 42, y + 1);
    c.font = `700 ${size}px ${LATIN}`;
  }
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
  c.strokeStyle = '#120a1e'; c.lineWidth = size / 6; c.strokeText(text, x, y);
  c.shadowColor = 'transparent';
  c.fillStyle = color; c.fillText(text, x, y);
  c.restore();
  if (read && id) read(id, text, x, y - size * .55, tw, size * 1.1);
}
