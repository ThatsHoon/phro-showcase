// Camera, tempo and the diagonal cut for the spy-titles theme.
// Adapted from Lemo-Opuscar styles/spy-titles/demo (MIT). These helpers were cut out of the demo's scenes.js
// (camera, diagonal grid), story.js (the beat grid) and film.js (stepping on twos, the strip shatter), where they
// are mixed with the film's own locations and timeline. The film's scenes, title, subtitles and sound are not here.
import { g, gMain, C, W, H, setG, clear, piece, rough } from './paper.js';
import { clamp, ei, eo, seg } from '/core/lib.js';

// ── camera: world point (cx, cy) at the centre of the frame, scale s. Moves on ones (every frame). ──
export const CAM = { cx: W / 2, cy: H / 2, s: 1 };
export function cam(cx = W / 2, cy = H / 2, s = 1) { CAM.cx = cx; CAM.cy = cy; CAM.s = s; g.setTransform(s, 0, 0, s, W / 2 - cx * s, H / 2 - cy * s); }
/** World rectangle now in frame, with a margin: draw grounds and props across it. */
export function view(m = 60) { const hw = W / 2 / CAM.s + m, hh = H / 2 / CAM.s + m; return { x0: CAM.cx - hw, x1: CAM.cx + hw, y0: CAM.cy - hh, y1: CAM.cy + hh }; }
/** A world point on screen under the current camera: for read() boxes. */
export const toScreen = (x, y) => [W / 2 + (x - CAM.cx) * CAM.s, H / 2 + (y - CAM.cy) * CAM.s];

// ── tempo: everything lands on a beat ──
/** beats(132) -> { BEAT, BAR, B(bar, beat) }: bar and beat count from 1, B(1) = off. */
export function beats(bpm = 132, off = 0) { const BEAT = 60 / bpm, BAR = BEAT * 4; return { BEAT, BAR, B: (n, beat = 1) => off + (n - 1) * BAR + (beat - 1) * BEAT }; }
/** Puppets move on twos: quantise t to 12 fps for poses, figure positions and letters landing. */
export const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;
/** A credit slides in and stops dead on tl: 0 before tl - d, 1 from tl, short ease-out. */
export const land = (t, tl, d = 0.2) => eo(seg(t, tl - d, tl));

// ── the diagonal cut: 30 degrees from vertical ──
export const CUT_ANG = 30 * Math.PI / 180;
export const DIR = [Math.sin(CUT_ANG), -Math.cos(CUT_ANG)];   // along the cut, towards upper right
export const NRM = [Math.cos(CUT_ANG), Math.sin(CUT_ANG)];    // across it, towards lower right
/** The grid growing out of one cut line at (cx, cy): prog 0..1. Family A is parallel to the cut, family B shallow. */
export function gridField(prog, { cx = W / 2, cy = H / 2, line = C.ink, dA = 170, dB = 150, ang2 = -20 * Math.PI / 180 } = {}) {
  const nA = 12, L = 2600, band = (ox, oy, dx, dy, w, seed) => {
    const nx = -dy, ny = dx;
    piece(rough([[ox - dx * L - nx * w, oy - dy * L - ny * w], [ox + dx * L - nx * w, oy + dy * L - ny * w], [ox + dx * L + nx * w, oy + dy * L + ny * w], [ox - dx * L + nx * w, oy - dy * L + ny * w]], seed, .8, 40), line, { gap: 0, shadow: false });
  };
  for (let i = -nA; i <= nA; i++) if (Math.abs(i) / nA <= prog + 1e-6) band(cx + NRM[0] * i * dA, cy + NRM[1] * i * dA, DIR[0], DIR[1], i === 0 ? 3.5 : 2, 900 + i);
  for (let j = -6; j <= 6; j++) if (Math.abs(j) / 6 <= prog * 1.1 + 1e-6) band(cx, cy + j * dB, Math.cos(ang2), Math.sin(ang2), 1.5, 950 + j);
}

// ── shatter: a finished picture slides away in strips parallel to the cut ──
const snaps = new Map();
/** Draw fn() into an offscreen frame once per key and return it (a frozen scene to shatter or to hold). */
export function snapshot(key, fn) {
  let c = snaps.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = W; c.height = H; snaps.set(key, c);
    setG(c.getContext('2d')); try { fn(); } finally { setG(gMain); }
  }
  return c;
}
/** p in seconds since the cut. Strips of width w leave alternately up and down the diagonal, the middle ones first. */
export function strips(img, p, { n = 11, w = 260, dur = 0.75, lag = 0.02 } = {}) {
  for (let k = -n; k <= n; k++) {
    const sd = k % 2 ? 1 : -1, d = ei(clamp((p - Math.abs(k) * lag) / dur)) * 2600 * sd;
    if (Math.abs(d) >= 2599) continue;
    const ox = W / 2 + NRM[0] * k * w, oy = H / 2 + NRM[1] * k * w, big = 2400;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.moveTo(ox - NRM[0] * w / 2 - DIR[0] * big, oy - NRM[1] * w / 2 - DIR[1] * big);
    g.lineTo(ox - NRM[0] * w / 2 + DIR[0] * big, oy - NRM[1] * w / 2 + DIR[1] * big);
    g.lineTo(ox + NRM[0] * w / 2 + DIR[0] * big, oy + NRM[1] * w / 2 + DIR[1] * big);
    g.lineTo(ox + NRM[0] * w / 2 - DIR[0] * big, oy + NRM[1] * w / 2 - DIR[1] * big);
    g.closePath();
    g.translate(DIR[0] * d, DIR[1] * d); g.clip(); g.drawImage(img, 0, 0);
    g.restore();
  }
}
/** Blend two poses of a rig (numbers interpolate, flags switch at the middle). */
export const blendPose = (a, b, u) => { const o = { ...a }; for (const k in b) if (typeof b[k] === 'number' && typeof a[k] === 'number') o[k] = a[k] + (b[k] - a[k]) * u; else if (u > .5) o[k] = b[k]; return o; };
