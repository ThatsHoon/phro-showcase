import { defineFlow, say, zones, loadImage, picture, W, H, UNIT, FORMAT } from '/core/flow.js';
import { seg, eo, eio, back, track } from '/core/lib.js';
import * as K from '/themes/dark-keynote/engine.js';
import * as P from '/themes/dark-keynote/parts.js';

// A frame composes what already exists (a captured panel, a still, a video frame) into one picture
// for the format this folder was started in. Replace the words and the two assets; the layout
// follows the format. `references/frames.md` says which pieces to choose for which content.
const A = '#B7F34A';
K.setAccent(A);

const KICKER = 'PRODUCT  ·  FEATURE';
const CLAIM = '고르면 결과가 바로 나온다';
const VALUE = '7,538';
// mark: where the value sits in the lead image, as x, y, w, h in 0..1 of that image. Leave VALUE empty for a frame with no pill.
// Each piece may set fit ('cover' or 'contain'), focus and zoom to crop itself to what matters.
const LEAD = { src: 'assets/lead.png', title: 'result', focus: [0.5, 0.4], mark: [0.52, 0.28, 0.4, 0.22] };
// The pieces that explain the lead: none (the lead alone), one, or two. The layout follows the count.
const SIDES = [{ src: 'assets/side.png', title: 'input', focus: [0.5, 0.5] }];

const u = (n) => Math.round(n * UNIT);
const Z = zones(['solo', 'pair', 'trio'][SIDES.length], { gap: u(60), lead: FORMAT === 'banner' ? 0.6 : 0.64 });
let lead = Z.lead, sides = Z.sides, WIRES = [];
const across = FORMAT === 'wide' || FORMAT === 'banner';
// A piece with fit 'contain' is shown whole: its window shrinks to the image, and the stack is centred again.
const BAR = u(46);
function hug(b, item, img) {
  if (!img || item.fit !== 'contain') return b;
  const k = Math.min(b.w / img.naturalWidth, (b.h - BAR) / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k + BAR;
  return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
}
function layout(img) {
  lead = hug(Z.lead, LEAD, img.lead); sides = Z.sides.map((b, i) => hug(b, SIDES[i], img.sides[i]));
  if (!across && sides.length) {
    const all = [lead, ...sides], top = Z.lead.y, bottom = Math.max(...Z.sides.map((b) => b.y + b.h)), gap = u(60);
    let y = top + (bottom - top - all.reduce((n, b) => n + b.h, 0) - gap * (all.length - 1)) / 2;
    for (const b of all) { b.y = y; y += b.h + gap; }
  }
  WIRES = wires();
}
// Each side is wired to the nearest piece on the way to the lead: rightwards in wide and banner, upwards elsewhere.
const wires = () => sides.map((s) => {
  const others = [lead, ...sides.filter((o) => o !== s)];
  if (across) {
    const to = others.filter((o) => o.x >= s.x + s.w - 1).sort((a, b) => a.x - b.x)[0] ?? lead, y = s.y + s.h / 2;
    return [[s.x + s.w, y], [to.x, y]];
  }
  const to = others.filter((o) => o.y + o.h <= s.y + 1).sort((a, b) => b.y + b.h - a.y - a.h)[0] ?? lead, x = s.x + s.w / 2;
  return [[x, s.y], [x, to.y + to.h]];
});
// The camera only breathes: a frame is cropped by its slot, so nothing may drift toward the edge.
const CAM = track([[0, [W / 2, H / 2, 1]], [1.4, [W / 2, H / 2, 1.004]], [2.6, [W / 2, H / 2, 1.009]], [4, [W / 2, H / 2, 1.012]]]);

function wrap(g, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (g.measureText(next).width <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  return lines;
}

function note(g, read, t) {
  const n = Z.note, k = eo(seg(t, 0, 0.5));
  g.save(); g.globalAlpha *= 0.4 + 0.6 * k; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = K.font(u(22), 500, 'mono'); g.fillStyle = K.PAL.dim; g.letterSpacing = `${u(4)}px`;
  const top = FORMAT === 'banner' ? n.y + n.h * 0.3 : n.y + u(34);
  g.fillText(KICKER, n.x, top); g.letterSpacing = '0px';
  g.font = K.font(u(FORMAT === 'banner' ? 62 : 58), 600); g.fillStyle = K.PAL.text;
  wrap(g, CLAIM, n.w).forEach((line, i) => say(g, read, `claim${i}`, line, n.x, top + u(78) + i * u(74)));
  g.restore();
}

// One panel: a window, the image inside it, or a dashed slot naming the missing asset.
function screen(g, b, item, img, dim) {
  const [x, y, w, h] = K.windowBox(g, b.x, b.y, b.w, b.h, { title: item.title, app: 4, bar: BAR });
  const inner = { x, y, w, h };
  let pic = null;
  if (img) pic = picture(g, img, inner, { fit: item.fit ?? 'cover', focus: item.focus ?? [0.5, 0.5], zoom: item.zoom ?? 1, radius: [0, 0, 13, 13] });
  else {
    P.slot(g, x + u(20), y + u(20), w - u(40), h - u(40), u(12));
    g.font = K.font(u(22), 500, 'mono'); g.fillStyle = K.PAL.mute; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(item.src, x + w / 2, y + h / 2);
  }
  if (dim > 0) { g.fillStyle = `rgba(10,11,15,${dim})`; K.rr(g, x, y, w, h, 13); g.fill(); }
  return { ...(pic ?? { at: (a, c) => [x + a * w, y + c * h], w, h }), box: inner };
}

defineFlow({
  dur: 4,
  fonts: ['500 30px "Noto Sans KR"', '600 30px "Noto Sans KR"', '700 30px "Noto Sans KR"'],
  async setup() {
    const get = (src) => loadImage(src).catch(() => null);
    const img = { lead: await get(LEAD.src), sides: await Promise.all(SIDES.map((s) => get(s.src))) };
    layout(img);
    return img;
  },
  draw(g, t, read, img) {
    const go = (i) => eio(seg(t, 0.55 + i * 0.22, 1.35 + i * 0.22)), on = eo(seg(t, 1.3, 1.85)), hit = seg(t, 1.9, 2.6);
    P.stage(g, CAM(t), lead.x + lead.w * 0.5, lead.y + lead.h * 0.45);
    note(g, read, t);
    sides.forEach((b, i) => P.rise(g, t, i * 0.08, () => { screen(g, b, SIDES[i], img.sides[i], 0); P.lit(g, b.x, b.y, b.w, b.h, 14, 0.5 * (1 - on) * seg(t, 0.3, 0.6)); }));
    let pic;
    P.rise(g, t, 0.1, () => { pic = screen(g, lead, LEAD, img.lead, 0.55 * (1 - on)); });
    WIRES.forEach((w, i) => { P.wire(g, w, go(i), 0.3 + 0.3 * on); P.pulse(g, w, go(i)); P.dot(g, ...w[0], seg(t, 0.4, 0.6)); });
    P.ring(g, lead.x, lead.y, lead.w, lead.h, 14, seg(t, 1.3, 1.95));
    // The mark and the pill stay inside the lead's own box, whatever the crop did to the image.
    if (LEAD.mark) {
    const b = pic.box, pad = u(14), [ax, ay] = pic.at(LEAD.mark[0], LEAD.mark[1]);
    const mx = Math.max(ax, b.x + pad), my = Math.max(ay, b.y + u(84));
    const mw = Math.min(ax + LEAD.mark[2] * pic.w, b.x + b.w - pad) - mx, mh = Math.min(ay + LEAD.mark[3] * pic.h, b.y + b.h - pad) - my;
    if (mw > u(40) && mh > u(40)) { P.lit(g, mx, my, mw, mh, u(12), eo(hit)); P.ring(g, mx, my, mw, mh, u(12), seg(t, 2.0, 2.7)); }
    if (VALUE) P.pill(g, read, 'value', VALUE, mx + Math.max(mw, u(40)), my - u(68), u(56), { pop: back(seg(t, 2.05, 2.5), 1.6), sweep: seg(t, 2.2, 2.9), tick: eo(seg(t, 2.35, 2.7)), right: true });
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    K.vignette(g, 0.4);
  },
});
