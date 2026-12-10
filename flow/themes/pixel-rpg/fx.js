// Two additions to the pixel engine for flows: Korean text rasterised into the indexed framebuffer, and the screen shake.
// Adapted from Lemo-Opuscar styles/pixel-rpg/demo (MIT). `shake` was cut out of main.js, the film's director, where it
// sat among the shots; `koSprite` / `koText` are new, because the engine's pixel font (font.js) has no Korean.
import { W, H, T } from './px.js';

const cache = new Map();
/**
 * A string drawn with an installed font at `px` framebuffer pixels and cut to 1 bit: a sprite {w, h, d} whose pixels
 * are index 1 or transparent, trimmed to its ink. Call after the flow's fonts have loaded (inside draw).
 */
export function koSprite(s, px = 14, weight = 700) {
  const key = `${s}|${px}|${weight}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  const font = `${weight} ${px}px "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;
  g.font = font;
  c.width = Math.ceil(g.measureText(s).width) + 4; c.height = Math.ceil(px * 1.5);
  g.font = font; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(s, 2, 1);
  const a = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] >= 112) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), d = new Uint8Array(w * h).fill(T);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[((y + y0) * c.width + x + x0) * 4 + 3] >= 112) d[y * w + x] = 1;
  const spr = { w, h, d };
  cache.set(key, spr);
  return spr;
}
/** Draw Korean (or any) text at (x, y) = top left of its ink, in palette index col with an optional 1 px shadow. Returns the sprite. */
export function koText(fb, s, x, y, col, shadow = null, px = 14) {
  const spr = koSprite(s, px);
  if (shadow !== null) fb.blit(spr, x + 1, y + 1, false, [T, shadow]);
  fb.blit(spr, x, y, false, [T, col]);
  return spr;
}
/** Shift the presented frame by whole pixels (use on out.u32 inside out.post): 3, 2, 1 px over 8 frames reads as a hit. */
export function shake(u32, dx, dy) {
  if (!dx && !dy) return;
  const s = u32.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - dx, Y = y - dy; u32[y * W + x] = X < 0 || Y < 0 || X >= W || Y >= H ? 0xff000000 : s[Y * W + X]; }
}
