// Adapted from Lemo-Opuscar styles/stained-glass/demo (MIT): scene.js. Changed here: the layers may be smaller than the
// 1920x1080 frame (the camera zoom is scaled by layer width / 1920, so a 2/3 render is the same picture), the lancet
// count and the rose follow setWindow() in window.js, makeLayers() builds the canvases the compositor reads, and the
// unchanging border and quarries of each lancet are drawn once and reused.
// One state object -> one frame. The camera is an affine view of the wall plane; the floor is rendered by the
// compositor with a perspective consistent at the wall base; light shafts and dust are drawn in 2D.
import { mulberry, hash } from '/core/lib.js';
import { Pass } from './glass.js';
import { makeComp } from './comp.js';
import { FLOOR, LW, LX, BOT, APEX, ROSE, WIN, drawStone, drawTracery, drawLancet, drawRose, mosaic, LTINT } from './window.js';

// The border and quarries of a lancet never change: draw them once into world-space glass and lead canvases at
// CACHE_PX layer pixels per world unit, then print them through the camera each frame. Past that zoom they soften.
const CACHE_PX = 1.4, mosaicCache = new Map();
function cachedMosaic(i) {
  if (mosaicCache.has(i)) return mosaicCache.get(i);
  const x0 = LX[i] - LW / 2 - 8, y0 = APEX - 8, w = LW + 16, h = BOT - APEX + 16;
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * CACHE_PX); c.height = Math.ceil(h * CACHE_PX); return c; };
  const cg = mk(), cs = mk(), P = new Pass(cg.getContext('2d'), cs.getContext('2d'));
  P.setTransform(new DOMMatrix().scale(CACHE_PX).translate(-x0, -y0)); mosaic(P, i);
  const c = { cg, cs, x0, y0, w, h }; mosaicCache.set(i, c); return c;
}

const PMW = 1024, PMH = 768;
let VW = 1920, VH = 1080, K = 1;
// cam = [x, y, zoom] in world units; zoom 1 shows 1920 world units across the frame whatever the layer size
export function camMatrix(cam) { return new DOMMatrix().translate(VW / 2, VH / 2).scale(cam[2] * K).translate(-cam[0], -cam[1]); }
// where a world point lands in a frame of width w (the flow's canvas), for text drawn over the picture
export function toFrame(cam, p, w = 1920, h = 1080) { const z = cam[2] * w / 1920; return [w / 2 + (p[0] - cam[0]) * z, h / 2 + (p[1] - cam[1]) * z]; }

// Layers (glass G, surface S, rays R, overlay O, floor patch map P) and the WebGL compositor, at w x h.
export function makeLayers(w, h) {
  const mk = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; };
  const L = { G: mk(w, h), S: mk(w, h), R: mk(w, h), O: mk(w, h), P: mk(PMW, PMH) }, Lc = {};
  for (const k in L) Lc[k] = L[k].getContext('2d');
  const gl = mk(w, h);
  return { L, Lc, canvas: gl, comp: makeComp(gl) };
}

// lit fraction of each lancet under the moving sun band
export function lancetLit(st) {
  const W = st.bandW ?? 310;
  return LX.map(cx => { const a = Math.max(cx - LW / 2, st.sunU - W / 2), b = Math.min(cx + LW / 2, st.sunU + W / 2); return Math.max(0, b - a) / LW; });
}
// perspective projection of a room point (X along wall, H height above floor, Z out from wall) to layer pixels
export function proj3(cam, fl, X, H, Z) {
  const s = cam[2] * K, dist = fl.camD - Z, yb = (FLOOR - cam[1]) * s + VH / 2, y0 = yb - s * fl.eyeH;
  return [VW / 2 + (X - cam[0]) * s * fl.camD / dist, y0 + s * fl.camD * (fl.eyeH - H) / dist];
}

export function renderScene({ L, Lc, comp }, st) {
  const { G, S, R, O, P } = Lc;
  VW = L.G.width; VH = L.G.height; K = VW / 1920;
  for (const c of [G, S, R, O]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, VW, VH); }
  const cam = st.cam, M = camMatrix(cam);
  const hw = VW / 2 / (cam[2] * K), hh = VH / 2 / (cam[2] * K), view = [cam[0] - hw, cam[1] - hh, cam[0] + hw, cam[1] + hh];
  const top = st.floorMode === 2;
  const lit = lancetLit(st).map(v => v * (st.sunI > 0 ? 1 : 0));
  const lstate = (i) => (st.lancets || [])[i] || {};
  if (!top) {
    drawStone(S, M, view, { inscription: st.inscription, gild: st.gild, font: st.font });
    const Pz = new Pass(G, S); Pz.setTransform(M);
    for (let i = 0; i < LX.length; i++) {
      const cx = LX[i]; if (cx + LW / 2 + 40 < view[0] || cx - LW / 2 - 40 > view[2]) continue;
      const mc = cachedMosaic(i);
      G.setTransform(M); G.drawImage(mc.cg, mc.x0, mc.y0, mc.w, mc.h);
      S.setTransform(M); S.drawImage(mc.cs, mc.x0, mc.y0, mc.w, mc.h);
      Pz.setTransform(M); drawLancet(Pz, i, lstate(i), true);
    }
    if (WIN.rose && view[1] < ROSE.y + ROSE.r) { Pz.setTransform(M); drawRose(Pz); }
    drawTracery(S, M);
  }
  // floor light-patch map (glass projected by parallel sunlight)
  let pmRect = null;
  const fl = st.floor || { camD: 2600, eyeH: 300 };
  if ((st.floorMode || 0) > 0 && st.sunI > 0) {
    const rx = st.pm ? st.pm[0] : -1800, rz = st.pm ? st.pm[1] : 0, rw = st.pm ? st.pm[2] : 3600, rh = st.pm ? st.pm[3] : 2700;
    pmRect = [rx, rz, rw, rh];
    P.setTransform(1, 0, 0, 1, 0, 0); P.fillStyle = '#000'; P.fillRect(0, 0, PMW, PMH);
    const kx = PMW / rw, ky = PMH / rh, sx = st.sx, sz = st.sz;
    const PM = new DOMMatrix([kx, 0, -sx * kx, -sz * ky, (FLOOR * sx - rx) * kx, (FLOOR * sz - rz) * ky]);
    const Pp = new Pass(P, P, 'proj');
    for (let i = 0; i < LX.length; i++) {
      if (lit[i] <= .01) continue;
      P.save(); P.globalAlpha = Math.min(1, lit[i]); Pp.setTransform(PM);
      P.fillStyle = '#000';
      drawLancet(Pp, i, lstate(i)); P.restore();
    }
    P.setTransform(1, 0, 0, 1, 0, 0);
    P.filter = `blur(${st.pmBlur ?? 3}px)`; P.globalCompositeOperation = 'copy'; P.drawImage(L.P, 0, 0); P.filter = 'none'; P.globalCompositeOperation = 'source-over';
  }
  // light shafts + dust (in the air between window and floor)
  if (!top && st.sunI > 0 && (st.raysK ?? 1) > 0) {
    R.globalCompositeOperation = 'lighter';
    for (let i = 0; i < LX.length; i++) {
      if (lit[i] <= .01) continue;
      const cx = LX[i], tint = st.tints?.[i] ?? LTINT[Math.min(i, LTINT.length - 1)], n = 14;
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, xa = cx - LW / 2 + u0 * LW, xb = cx - LW / 2 + u1 * LW;
        const ytop = APEX + 60 + Math.abs((u0 + u1) / 2 - .5) * 200, ybot = BOT;
        const q = (x, y) => { const H = FLOOR - y; return [proj3(cam, fl, x, H, 0), proj3(cam, fl, x + H * st.sx, 0, H * st.sz)]; };
        const [a0, a1] = q(xa, ytop), [b0, b1] = q(xb, ytop), [c0, c1] = q(xb, ybot), [d0, d1] = q(xa, ybot);
        const flick = .55 + .45 * Math.sin(k * 2.7 + (st.time || 0) * .6 + hash(k + i * 9) * 6) * Math.sin(k * 1.3 + (st.time || 0) * .23);
        const I = lit[i] * st.sunI * .05 * flick * (st.raysK ?? 1) * Math.min(1, .75 / Math.max(.5, cam[2]) + .15);
        const gr = R.createLinearGradient(a0[0], a0[1], a1[0], a1[1]);
        const col = (m) => `rgba(${Math.round(255 * Math.min(1, tint[0] * st.sunCol[0] * I * m))},${Math.round(255 * Math.min(1, tint[1] * st.sunCol[1] * I * m))},${Math.round(255 * Math.min(1, tint[2] * st.sunCol[2] * I * m))},1)`;
        gr.addColorStop(0, col(.08)); gr.addColorStop(.22, col(.8)); gr.addColorStop(.45, col(1)); gr.addColorStop(1, col(.3));
        R.fillStyle = gr; R.beginPath(); R.moveTo(a0[0], a0[1]); R.lineTo(b0[0], b0[1]); R.lineTo(c0[0], c0[1]); R.lineTo(c1[0], c1[1]); R.lineTo(b1[0], b1[1]); R.lineTo(a1[0], a1[1]); R.closePath(); R.fill();
      }
      const rnd = mulberry(77 + i);   // dust motes drifting inside the shaft
      for (let k = 0; k < 90; k++) {
        const u = rnd(), v = (rnd() + (st.time || 0) * .012 * (.5 + rnd())) % 1, yw = APEX + 80 + rnd() * (BOT - APEX - 80);
        const x = cx - LW / 2 + u * LW, H = FLOOR - yw, X = x + H * st.sx * v, Hh = H * (1 - v), Z = H * st.sz * v;
        const p = proj3(cam, fl, X + Math.sin((st.time || 0) * .7 + k) * 8, Hh + Math.cos((st.time || 0) * .5 + k * 1.7) * 6, Z);
        const tw = .5 + .5 * Math.sin((st.time || 0) * 2.2 + k * 3.1);
        const a = lit[i] * st.sunI * .16 * tw * (st.raysK ?? 1), r = (.8 + rnd() * 1.6) * Math.sqrt(cam[2] * K);
        R.fillStyle = `rgba(${Math.round(255 * Math.min(1, a))},${Math.round(235 * Math.min(1, a))},${Math.round(200 * Math.min(1, a))},1)`;
        R.beginPath(); R.arc(p[0], p[1], r, 0, 7); R.fill();
      }
    }
    R.globalCompositeOperation = 'source-over';
  }
  if (st.overlay) st.overlay(O, M);
  // the compositor takes four lancet slots and the rose in the fifth
  const lancets = [0, 1, 2, 3].map(i => i < LX.length ? { rect: [LX[i] - LW / 2, APEX, LX[i] + LW / 2, BOT], I: lit[i] * st.sunI } : { rect: [0, 0, 0, 0], I: 0 });
  if (WIN.rose) lancets.push({ rect: [ROSE.x - ROSE.r, ROSE.y - ROSE.r, ROSE.x + ROSE.r, ROSE.y + ROSE.r], I: st.roseI || 0 });
  const tc = st.topCam || [0, 0, 1];
  comp.render(L, {
    cam: [cam[0], cam[1], cam[2] * K], sunU: st.sunU, bandW: st.bandW ?? 310, bandSoft: st.bandSoft ?? 24, skew: st.skew ?? .06, sunI: st.sunI, sunCol: st.sunCol,
    skyI: st.skyI ?? .16, skyCol: st.skyCol, roseI: WIN.rose ? st.roseI || 0 : 0, roseCol: st.roseCol || st.sunCol, roseC: WIN.rose ? [ROSE.x, ROSE.y] : [0, -99999], roseR: WIN.rose ? ROSE.r : 0,
    amb: st.amb ?? .18, ambCol: st.ambCol, haze: st.haze ?? .55, raysK: 1, lancets, pts: st.pts || [],
    sweep: st.sweep, floorMode: st.floorMode || 0, floorY: FLOOR, camD: fl.camD, eyeH: fl.eyeH, patchK: st.patchK ?? 1.1, pmRect: pmRect || [0, 0, 1, 1], topCam: [tc[0], tc[1], tc[2] * K],
    expo: st.expo ?? 1.1, bloom: st.bloom ?? .55, thr: st.thr ?? .5, vign: st.vign ?? .4, sat: st.sat ?? 1.1, contrast: st.contrast ?? .12, fade: st.fade || 0, tint: st.tint, time: st.time || 0,
  });
}
