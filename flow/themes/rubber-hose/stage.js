// Staging helpers of the Rubber Hose style: animation on twos, breathing on the beat, the shot camera, impact shapes.
// Adapted from Lemo-Opuscar styles/rubber-hose/demo (MIT). These were cut out of scenes.js and story.js, where they sat
// among the film's shots and its bar grid; the shots, the story, subtitles and sound events are not here. Changed: the
// beat length is an argument instead of the film's 144 BPM, and setCam takes the scene context.
import * as T from './toon.js';
import { P } from './chars.js';
import { drawBG, camBase, FLOOR_Y } from './bg.js';
import { TAU } from '/core/lib.js';

/** Characters move on twos: time floored to 12 fps. The camera uses continuous time. */
export const q = (t) => Math.floor(t * 12 + 1e-6) / 12;
/** Breathing phase -1..1: stretched on the beat, squashed on the off-beat. Choose a beat that is 8, 10, 12, 16 or 20 frames at 24 fps. */
export const breath = (t, beat = 0.5) => Math.cos(q(t) / beat * TAU);
/** Start a shot: paint the cached background for camera {x, y, z} (world point at the frame centre, zoom) and aim toon.js at it. */
export function setCam(sg, t, bg, cam, squash = 0) {
  drawBG(sg, bg, cam, squash, FLOOR_Y);
  T.BASE.splice(0, 6, ...camBase(cam)); T.frame(t);
}
/** Decay after an impact at t0. */
export const pulse = (t, t0, k = 6) => t < t0 ? 0 : Math.exp(-(t - t0) * k);
/** Parabola for a hop: u 0..1, h = height; returns a negative y offset. */
export const hop = (u, h) => -4 * h * u * (1 - u);
export function speedLines(x, y, n = 3, len = 90, gap = 26, col = P.light) { for (let i = 0; i < n; i++) T.stroke([[x - len - i * 14, y + i * gap], [x - 14 - i * 14, y + i * gap]], T.S.lw * .7, { line: col }); }
export function puff(x, y, r, col = P.light) { T.shape(T.ell(x, y, r, r * .8, 18), { fill: col, lw: T.S.lw * .6 }); }
export function star(x, y, r, rot = 0) { const pts = []; for (let i = 0; i < 8; i++) { const a = rot + i / 8 * TAU, rr = i % 2 ? r * .38 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } T.shape(pts, { fill: P.white, lw: T.S.lw * .6 }); }
