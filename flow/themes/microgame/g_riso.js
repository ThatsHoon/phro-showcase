// Adapted from Lemo-Opuscar styles/microgame/demo (MIT). Cut from g_riso.js: the film's microgame scene and test sheet are removed; the medium's drawing helpers and hero translation are unchanged.
// Risograph look (learned from risograph: R/G/B = density of the three plates blue/yellow/pink, lighter = overprint, source-over = knockout, at most two plates per area, paper-white knockout halo, plate misregistration kick) — a simplified version written from scratch
import { pass, canvas } from './glpass.js';
import { clamp } from '/core/lib.js';
const TAU = Math.PI * 2;
export const [rsC, rx] = canvas();
export function clearRiso() { rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.globalAlpha = 1; rx.fillStyle = '#000'; rx.fillRect(0, 0, 1920, 1080); }
// ink = [blue, yellow, pink] 0..1
export const ink = (b = 0, y = 0, p = 0) => `rgb(${clamp(b) * 255},${clamp(y) * 255},${clamp(p) * 255})`;
export function shape(path, b, y, p, over = false) {
  rx.save(); if (over) rx.globalCompositeOperation = 'lighter';
  rx.beginPath(); path(rx); rx.fillStyle = ink(b, y, p); rx.fill(); rx.restore();
}
export const C_ = (x, y, r) => g => g.arc(x, y, r, 0, TAU);
export const E_ = (x, y, a, b, rot = 0) => g => g.ellipse(x, y, a, b, rot, 0, TAU);
export const RR = (x, y, w, h, r) => g => g.roundRect(x, y, w, h, r);
export function print(g, o = {}) {
  const k = o.kick || 0;
  g.drawImage(pass('riso', rsC, { offB: o.offB || [2 + k * 9, -1], offY: o.offY || [-2, 2 - k * 6], offP: o.offP || [0 - k * 5, 1 + k * 4], seed: o.seed || 3, layer: o.layer ? 1 : 0 }), 0, 0);
}
// Paper-white knockout halo: take a figure drawn on a transparent layer, trace a ring around it with "zero ink", then lay it on top
const [haloC, hx] = canvas();
export function withHalo(draw, r = 6) {
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, 1920, 1080);
  const save = { ...rx }; draw(hx);
  rx.save(); rx.filter = 'brightness(0)';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rx.drawImage(haloC, Math.cos(a) * r, Math.sin(a) * r); }
  rx.filter = 'none'; rx.drawImage(haloC, 0, 0); rx.restore();
}
// ───────── Risograph Dot: two or three plates overprinted (orange = yellow + pink overprint; hair = blue + pink) (x,y) = feet ─────────
export function cadetRiso(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const f = (path, b, yy, p, over) => { g.save(); if (over) g.globalCompositeOperation = 'lighter'; g.beginPath(); path(g); g.fillStyle = ink(b, yy, p); g.fill(); g.restore(); };
  const aw = o.ant || 0;
  // antenna (thin blue line) + ball (yellow + pink = orange)
  g.strokeStyle = ink(1, 0, 0); g.lineWidth = 5; g.beginPath(); g.moveTo(0, -240); g.quadraticCurveTo(aw * 10, -262, aw * 26, -284); g.stroke();
  f(C_(aw * 26, -296, 15), 0, 1, .85);
  // backpack: yellow + pink = orange
  f(RR(-66, -142, 132, 98, 18), 0, 1, .8);
  // body: paper white + blue 18% shadow side
  f(RR(-54, -126, 108, 86, 24), 0, 0, 0);
  f(RR(18, -126, 36, 86, 16), .22, 0, 0);
  f(RR(-58, -68, 116, 14, 5), .7, 0, .1);
  // chest badge: pink 100, 05 knocked out
  f(RR(-22, -114, 44, 32, 7), 0, .2, 1);
  g.save(); g.font = '28px Lilita'; g.textAlign = 'center'; g.fillStyle = ink(0, 0, 0); g.fillText('05', 0, -89); g.restore();
  // legs (paper white + blue shading that reads as an outline) + boots (orange)
  for (const sx of [-1, 1]) { f(RR(sx * 24 - 17, -56, 34, 40, 10), .16, 0, 0); f(RR(sx * 24 - 22, -22, 44, 24, 11), 0, 1, .8); }
  // arms + gloves
  const arms = o.arms || [[-72, -54], [72, -54]];
  for (const [ax, ay] of arms) { g.strokeStyle = ink(.34, 0, 0); g.lineWidth = 27; g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.sign(ax) * 50, -110); g.lineTo(ax, ay); g.stroke(); f(C_(ax, ay, 15), 0, 1, .8); }
  // neck ring: blue 55%
  f(E_(0, -124, 50, 15), .55, 0, 0);
  // helmet: glass blue 22% + face (yellow 26 + pink 10) + hair (blue + pink 45)
  f(C_(0, -178, 62), .24, 0, 0);
  f(C_(0, -172, 43), 0, .28, .12);
  f(g2 => { g2.moveTo(-44, -168); g2.quadraticCurveTo(-46, -222, 0, -222); g2.quadraticCurveTo(44, -222, 44, -176); g2.quadraticCurveTo(24, -196, 6, -192); g2.quadraticCurveTo(-18, -200, -30, -186); g2.quadraticCurveTo(-38, -178, -44, -168); }, .95, 0, .45);
  f(E_(-2, -228, 20, 11), .95, 0, .45);
  for (const sx of [-1, 1]) { f(C_(sx * 17, -174, 6.5), 1, 0, 0); f(C_(sx * 26, -158, 8), 0, 0, .45, true); }
  g.strokeStyle = ink(1, 0, 0); g.lineWidth = 4; g.beginPath(); g.arc(0, -160, 9, .3, Math.PI - .3); g.stroke();
  // highlight: knocked out to paper white
  g.strokeStyle = ink(0, 0, 0); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(0, -178, 50, Math.PI * 1.1, Math.PI * 1.4); g.stroke();
  g.restore();
}
