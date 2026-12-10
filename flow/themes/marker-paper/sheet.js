// Marker on white paper: one sheet as a timeline of pen actions, the camera over it, and the peel.
// Adapted from Lemo-Opuscar styles/marker-paper/demo (MIT). Cut out of film.js, where these were tangled with the
// film's three sheets: the element timeline (E), the three boil builds, camera keys and matrix(), drawSheet and the
// peel compositor. Left out: the film's sheets and figures, voice cues, the subtitle slip and the foley events.
// Added: written texts that carry an id are reported to the flow check once they are fully written.
import { clamp, lerp, eio, eo, ei } from '/core/lib.js';
import { W, H, Ink, reseed, setBoil, makePaper, paperCanvas, composeOn } from './pen.js';

const LIFT = 22;                                  // px of pen travel between two strokes of one action
const ink = new Ink();
const lenOf = (it) => (it.T ? it.T.L : it.len);
const pcv = document.createElement('canvas'); pcv.width = W; pcv.height = H;
const px = pcv.getContext('2d', { willReadFrequently: true });
let IM = null;

/** A text item for an action: T('결과', x, y, { size, color, align, id }). With `id` it is a must-read string. */
export const T = (str, x, y, o = {}) => { const L = ink.layout(str, x, y, o); L.align = o.align; L.id = o.id; return { T: L }; };

/**
 * A sheet. build(E) registers pen actions in drawing order: E(t0, t1, items) where items are Strokes (pen.js shapes)
 * and T() texts. It is called three times with the same seeds, once per boil drawing. keys are camera keys
 * [t, cx, cy, zoom, rot?, ease?] ('eio' default, 'eo', 'ei'); zoom is interpolated in log space.
 */
export function makeSheet({ build, keys = [[0, W / 2, H / 2, 1]], seed = 1 }) {
  const S = { EL: [], BUILD: [[], [], []], keys, paperC: paperCanvas(makePaper(seed)) };
  for (let b = 0; b < 3; b++) {
    reseed(seed * 100 + 11); setBoil(b);
    build((t0, t1, items) => { items = [items].flat(4); if (b === 0) S.EL.push({ t0, t1 }); S.BUILD[b].push(items); });
  }
  setBoil(0);
  return S;
}

export function camAt(S, t) {
  const k = S.keys;
  if (t <= k[0][0]) return k[0];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const a = k[i - 1], b = k[i], u = { eio, eo, ei }[b[5] || 'eio']((t - a[0]) / (b[0] - a[0]));
    return [t, lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u)), lerp(a[4] || 0, b[4] || 0, u)];
  }
  return k[k.length - 1];
}
/** World (paper) to screen. The view never leaves the paper. */
export function matrix([, cx, cy, z, r = 0]) {
  if (z >= 1 && !r) { const hw = W / 2 / z, hh = H / 2 / z; cx = clamp(cx, hw, W - hw); cy = clamp(cy, hh, H - hh); }
  const a = z * Math.cos(r), b = z * Math.sin(r), c = -b, d = a;
  return [a, b, c, d, W / 2 - (a * cx + c * cy), H / 2 - (b * cx + d * cy)];
}

/** Draw sheet S at time t onto g (a 1920x1080 2D context). The drawing is on twos; the camera is smooth. */
export function drawSheet(g, S, t, read = null) {
  const f = Math.floor(t * 12 + 1e-6), tq = f / 12, boil = ((f % 3) + 3) % 3;
  const M = matrix(camAt(S, t));
  ink.clear(); ink.setCamera(M);
  S.EL.forEach((e, i) => {
    const p = clamp((tq - e.t0) / (e.t1 - e.t0));
    if (p <= 0) return;
    const items = S.BUILD[boil][i], lens = items.map(lenOf), tot = lens.reduce((a, b) => a + b, 0) + LIFT * (items.length - 1);
    let left = p >= 1 ? Infinity : p * tot;
    for (let k = 0; k < items.length && left > 0; k++) {
      const it = items[k];
      if (it.T) ink.write(it.T, left); else ink.stroke(it, left);
      if (it.T && it.T.id && read && left >= lens[k]) {
        const L = it.T, x0 = L.x + (L.align === 'center' ? -L.w / 2 : L.align === 'right' ? -L.w : 0);
        read(L.id, L.str, M[0] * x0 + M[4], M[3] * (L.y - L.size * 0.86) + M[5], M[0] * L.w, M[3] * L.size * 1.1);
      }
      left -= lens[k] + LIFT;
    }
  });
  px.setTransform(1, 0, 0, 1, 0, 0); px.fillStyle = '#f8f7f3'; px.fillRect(0, 0, W, H);
  px.setTransform(...M); px.imageSmoothingQuality = 'high'; px.drawImage(S.paperC, 0, 0); px.setTransform(1, 0, 0, 1, 0, 0);
  IM ??= g.createImageData(W, H);
  composeOn(px.getImageData(0, 0, W, H).data, ink, IM);
  g.putImageData(IM, 0, 0);
}

const cA = document.createElement('canvas'); cA.width = W; cA.height = H;
const cB = document.createElement('canvas'); cB.width = W; cB.height = H;
const P = (o, u, s) => [o[0] + u[0] * s, o[1] + u[1] * s];
/**
 * The peel: sheet SA (frozen at tA) is pulled off bottom-right to top-left over sheet SB (at tB). u 0..1.
 * The only shadow of the style lives here.
 */
export function peel(g, SA, tA, SB, tB, u, read = null) {
  u = eio(u);
  drawSheet(cA.getContext('2d'), SA, tA);
  drawSheet(cB.getContext('2d'), SB, tB, read);
  const l = Math.hypot(W, H), n = [-W / l, -H / l], s = lerp(-20, l + 260, u);
  const F = P([W, H], n, s), tv = [-n[1], n[0]];
  const half = (sign) => { g.beginPath(); const a = P(F, tv, -4000), b = P(F, tv, 4000); g.moveTo(...a); g.lineTo(...b); g.lineTo(...P(b, n, sign * 4000)); g.lineTo(...P(a, n, sign * 4000)); g.closePath(); };
  g.drawImage(cB, 0, 0);
  g.save(); half(-1); g.clip();
  const sh = g.createLinearGradient(...F, ...P(F, n, -46)); sh.addColorStop(0, 'rgba(70,63,51,.14)'); sh.addColorStop(1, 'rgba(70,63,51,0)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H); g.restore();
  g.save(); half(1); g.clip(); g.drawImage(cA, 0, 0); g.restore();
  // the flap: the folded corner reflected over the fold line, a little foreshortened, the back of the paper
  const refl = (p) => P(p, n, -2 * ((p[0] - F[0]) * n[0] + (p[1] - F[1]) * n[1]) * 0.86);
  const corners = [[0, 0], [W, 0], [W, H], [0, H]], flap = [];
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4], dp = (p[0] - F[0]) * n[0] + (p[1] - F[1]) * n[1], dq = (q[0] - F[0]) * n[0] + (q[1] - F[1]) * n[1];
    if (dp < 0) flap.push(p);
    if ((dp < 0) !== (dq < 0)) { const r = dp / (dp - dq); flap.push([lerp(p[0], q[0], r), lerp(p[1], q[1], r)]); }
  }
  if (flap.length > 2) {
    g.save(); g.beginPath(); flap.map(refl).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
    g.save(); g.shadowColor = 'rgba(60,52,40,.16)'; g.shadowBlur = 18; g.shadowOffsetX = -4; g.shadowOffsetY = -3;
    const bk = g.createLinearGradient(...F, ...P(F, n, 520)); bk.addColorStop(0, '#e2e0d9'); bk.addColorStop(0.35, '#efede8'); bk.addColorStop(1, '#f7f6f2');
    g.fillStyle = bk; g.fill(); g.restore();
    g.strokeStyle = 'rgba(150,142,128,.35)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
}
