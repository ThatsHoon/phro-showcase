// Card pieces of the Pictogram Motion style: drifting rows, the stage disc, the mono chip, the masked title, the corner
// HUD with its tick bar, the grid transitions, and three workflow pictograms in the engine's geometry.
// Adapted from Lemo-Opuscar styles/pictogram-motion/demo (MIT). These helpers were cut out of film.js, where they sat
// among the film's shots; the shots, sound events, captions and motion blur are not here. Changed: `title` reports
// must-read text to the flow check, `hud` takes its lines and tick count as arguments, and `tray`, `gear`, `check`
// are new pictograms (the demo's set is weather and lost property).
import { G } from './engine.js';

const { E, inv, clamp, rgba, CELL, W, H } = G;

/** offs(row) for G.drawPattern: rows drift in alternating directions. */
export const rowDrift = (t, seed, sp = 26, amp = 22) => (j) => (j % 2 ? 1 : -1) * t * sp + Math.sin(j * 1.7 + seed) * amp;

/** The disc a hero pictogram stands on, crossed once by a faint light sweep (lt = seconds since the card began). */
export function stageDisc(ctx, x, y, r, col, lt) {
  G.disc(ctx, x, y, r, col);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const sx = x - r * 1.6 + E.o3(inv(0.1, 2.6, lt)) * r * 3.2;
  const g = ctx.createLinearGradient(sx - r * 0.5, y - r, sx + r * 0.5, y + r);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.09)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Mono tag on a solid chip that wipes open from the left. */
export function chip(ctx, x, y, text, fg, bg, p, px = 20) {
  if (p <= 0) return 0;
  ctx.save(); ctx.font = G.F.mono(px); ctx.letterSpacing = '3px'; ctx.textAlign = 'left';
  const tw = ctx.measureText(text).width + 30, h = Math.round(px * 2);
  ctx.fillStyle = bg; ctx.fillRect(x, y, tw * p, h);
  ctx.beginPath(); ctx.rect(x, y, tw * p, h); ctx.clip();
  ctx.fillStyle = fg; ctx.fillText(text, x + 15, y + px * 1.36);
  ctx.restore(); return tw;
}

/** A title that slides up out of its mask (p 0..1) and is registered for the reading check once it has landed. */
export function title(ctx, read, id, text, x, y, font, col, p, o = {}) {
  if (p <= 0) return 0;
  const w = G.maskText(ctx, text, x, y, font, col, p, o);
  if (read && p >= 0.6) {
    ctx.save(); ctx.font = font; ctx.letterSpacing = o.ls || '0px';
    const m = ctx.measureText(text), left = o.align === 'center' ? x - m.width / 2 : o.align === 'right' ? x - m.width : x;
    read(id, text, left, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
    ctx.restore();
  }
  return w;
}

/** Broadcast HUD: two mono lines top left, two top right, and a bar of n ticks (cur tall, done bright, rest faint). */
export function hud(ctx, fg, { left = [], right = [], n = 12, cur = 1 } = {}) {
  ctx.save();
  ctx.font = G.F.mono(17); ctx.letterSpacing = '3px'; ctx.fillStyle = rgba(fg, 0.8); ctx.textAlign = 'left';
  left.forEach((s, i) => ctx.fillText(s, 64, 70 + i * 26));
  ctx.textAlign = 'right';
  right.forEach((s, i) => ctx.fillText(s, W - 64, 70 + i * 26));
  const x0 = 64, x1 = W - 64, y = H - 58;
  for (let i = 1; i <= n; i++) {
    const x = G.lerp(x0, x1, (i - 1) / (n - 1)), now = i === cur, done = i < cur;
    ctx.fillStyle = rgba(fg, now ? 1 : done ? 0.75 : 0.28);
    ctx.fillRect(Math.round(x) - (now ? 2 : 1), y - (now ? 14 : 6), now ? 4 : 2, now ? 20 : 12);
  }
  ctx.restore();
}

/** Grid transitions between two finished frames A and B (canvases of the frame's size), p 0..1. */
export function composite(ctx, type, p, A, B) {
  const S = CELL, rows = Math.ceil(H / S), cols = Math.ceil(W / S);
  if (type === 'rows') {
    ctx.drawImage(A, 0, 0);
    for (let j = 0; j < rows; j++) {
      const pj = E.ioExp(clamp(p * 1.5 - j * 0.1)), dir = j % 2 ? 1 : -1;
      ctx.drawImage(A, 0, j * S, W, S, dir * W * 0.25 * pj, j * S, W, S);
      ctx.drawImage(B, 0, j * S, W, S, -dir * W * (1 - pj), j * S, W, S);
    }
  } else if (type === 'cols') {
    const cw = W / 8; ctx.drawImage(A, 0, 0);
    for (let i = 0; i < 8; i++) {
      const pj = E.ioExp(clamp(p * 1.5 - i * 0.07)), dir = i % 2 ? 1 : -1;
      ctx.drawImage(B, i * cw, 0, cw, H, i * cw, -dir * H * (1 - pj), cw, H);
    }
  } else if (type === 'slide') {
    const pj = E.ioExp(p);
    ctx.drawImage(A, -W * 0.3 * pj, 0); ctx.drawImage(B, W * (1 - pj), 0);
  } else if (type === 'split') {
    const pj = E.ioExp(p); ctx.drawImage(A, 0, 0);
    ctx.drawImage(B, 0, 0, W / 2, H, 0, -H * (1 - pj), W / 2, H);
    ctx.drawImage(B, W / 2, 0, W / 2, H, W / 2, H * (1 - pj), W / 2, H);
  } else if (type === 'quarter') {
    ctx.drawImage(A, 0, 0);
    ctx.save(); ctx.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const d = (i + j) * 0.035, r = S * 1.42 * E.o3(clamp((p - d) / 0.55));
      if (r <= 0) continue;
      const corner = (i + j) % 4, cx = i * S + (corner === 1 || corner === 2 ? S : 0), cy = j * S + (corner >= 2 ? S : 0);
      ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
  } else if (type === 'flip') {
    ctx.drawImage(B, 0, 0); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, W, H);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const d = ((i * 0.6 + j) / (cols * 0.6 + rows)) * 0.5, pc = clamp((p - d) / 0.5);
      const src = pc < 0.5 ? A : B, sx = Math.abs(Math.cos(pc * Math.PI)), x = i * S, y = j * S, w = S * sx;
      ctx.drawImage(src, x, y, S, S, x + (S - w) / 2, y, Math.max(1, w), S);
    }
  }
}

// ───────── workflow pictograms: round-capped bars, discs, rings ─────────
/** Open tray seen from the side. (x, y) = centre of the floor, s = half width. */
export function tray(ctx, x, y, s, col) {
  const w = s * 0.2;
  G.seg(ctx, [x - s, y], [x + s, y], w, col);
  G.seg(ctx, [x - s, y], [x - s * 1.12, y - s * 0.62], w, col);
  G.seg(ctx, [x + s, y], [x + s * 1.12, y - s * 0.62], w, col);
}
/** Gear: ring, n round-capped teeth, open hub. rot in radians. */
export function gear(ctx, x, y, r, rot, col, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    G.seg(ctx, [x + c * r * 0.8, y + s * r * 0.8], [x + c * r * 1.08, y + s * r * 1.08], r * 0.3, col);
  }
  G.ring(ctx, x, y, r * 0.62, r * 0.42, col);
}
/** Check mark drawn on from its short leg (p 0..1). (x, y) = centre, s = half width. */
export function check(ctx, x, y, s, p, col) {
  const a = [x - s * 0.62, y + s * 0.04], b = [x - s * 0.16, y + s * 0.48], c = [x + s * 0.66, y - s * 0.42];
  const p1 = clamp(p / 0.35), p2 = clamp((p - 0.35) / 0.65);
  if (p1 <= 0) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = s * 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(G.lerp(a[0], b[0], p1), G.lerp(a[1], b[1], p1));
  if (p2 > 0) ctx.lineTo(G.lerp(b[0], c[0], p2), G.lerp(b[1], c[1], p2));
  ctx.stroke(); ctx.restore();
}
