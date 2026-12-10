import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, ss, eio, seg, hash } from '/core/lib.js';
import { makeIsland, hex2w, hdist, tile, house, tree, lamp, lit, riseTile, dropPart, pop, tileIcon } from '/themes/lowpoly-island/engine.js';

// One job, one turn. Ground rises out of an empty sea (받기), a house is stacked on it floor by floor (처리),
// and then the day goes: in the dark the one thing that was built is the one thing still in colour (결과).
const FONT = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
const NIGHT0 = 2.55, NIGHT1 = 3.3, ON = 3.1;
const WORDS = [{ id: 'in', text: '받기', a: 0, b: 1.3 }, { id: 'work', text: '처리', a: 1.3, b: 2.7 }, { id: 'out', text: '결과', a: 2.7, b: 9 }];

let isle, tiles, home, greens, lamps;

function build() {
  isle = makeIsland({ w: W, h: H });
  const { scene } = isle;
  // a radius-2 island: grass in the middle, sand on the rim, three rim cells left as sea
  const cells = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const d = hdist(q, r); if (d > 2 || ['2,-2', '-2,0', '0,2'].includes(`${q},${r}`)) continue;
    cells.push({ q, r, d, kind: d === 0 ? 'grass' : d === 1 ? (hash(q * 7 + r) > .5 ? 'grass' : 'grass2') : 'sand', h: d === 0 ? .95 : d === 1 ? .74 + hash(q + r * 5) * .16 : .36 + hash(q * 3 + r) * .06 });
  }
  cells.sort((a, b) => a.d - b.d || hash(a.q * 13 + a.r * 5) - hash(b.q * 13 + b.r * 5));
  tiles = cells.map((c, i) => {
    const tl = tile(c.kind, c.h, i), [x, z] = hex2w(c.q, c.r);
    tl.g.position.set(x, 0, z); tl.foam.position.set(x, .1, z); scene.add(tl.g, tl.foam);
    return { ...tl, x, z, d: c.d, at: i < 3 ? -.6 + i * .2 : .12 + (i - 3) * .085 };   // three are up at frame 0, the rest one per slot
  });
  const mid = tiles[0];
  home = house(0, 2); home.root.position.set(mid.x, mid.h, mid.z); home.root.rotation.y = -.35; scene.add(home.root);
  home.parts.forEach((p, i) => { p.at = 1.5 + i * .3; });
  const ring = tiles.filter((t) => t.d === 1);
  greens = ring.slice(0, 5).map((tl, i) => {
    const g = tree(i % 2 ? 'leaf' : 'pine', hash(i * 2.3)); g.position.set(tl.x + (hash(i) - .5) * .5, tl.h, tl.z + (hash(i + 9) - .5) * .5); scene.add(g);
    return { g, at: 1.62 + i * .17 };
  });
  lamps = [ring[5], tiles.find((t) => t.d === 2)].map((tl, i) => {
    const l = lamp(); l.g.position.set(tl.x + .3, tl.h, tl.z - .2); scene.add(l.g);
    return { ...l, p: [tl.x + .3, tl.h + .55, tl.z - .2], at: 2.35 + i * .15, on: ON + .12 + i * .12 };
  });
}

function words(g, read, t, day) {
  g.font = `600 48px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const top = day < .25 ? '#93c96c' : day < .75 ? '#f0a070' : '#ffc676';   // the icon follows the time of day
  for (const w of WORDS) {
    if (t < w.a || t >= w.b) continue;
    const u = w.a === 0 ? 1 : pop((t - w.a) * 1.6), tw = g.measureText(w.text).width, x0 = W / 2 - (tw + 64) / 2, y = H - 118;
    tileIcon(g, x0 + 18, y - 4 + (1 - u) * 14, 20, top);
    g.save(); g.shadowColor = 'rgba(14,20,60,.75)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8';
    g.fillText(w.text, x0 + 64, y + (1 - u) * 14); g.restore();
    if (u > .9) read(w.id, w.text, x0 + 64, y - 26, tw, 52);
  }
}

defineFlow({
  dur: 4,
  fonts: ['600 48px "Noto Sans KR"'],
  setup() { build(); },
  draw(g, t, read) {
    for (const tl of tiles) riseTile(tl, t - tl.at);
    for (const p of home.parts) dropPart(p, t - p.at);
    for (const gr of greens) gr.g.scale.setScalar(Math.max(.001, pop(t - gr.at)));
    for (const l of lamps) { l.g.scale.setScalar(Math.max(.001, pop(t - l.at))); lit(l.bulb, t >= l.on ? 1 : 0); }
    const day = ss(seg(t, NIGHT0, NIGHT1)), on = t >= ON ? Math.min(1, .6 + (t - ON) * 4) : 0;
    lit(home.win, on);

    // a turntable that widens as the island grows, then sinks a little so the night sky rises
    const u = eio(clamp(t / 3.5));
    isle.shoot(g, { t, day, target: [0, lerp(.4, .9, u), 0], az: lerp(28, 62, u), el: lerp(33, 27, ss(seg(t, 2.4, 3.5))), fh: lerp(7.2, 9.4, eio(clamp(t / 2.6))) });

    if (on > 0) isle.glow(g, [home.root.position.x, home.root.position.y + .7, home.root.position.z], 150, on * .9);
    for (const l of lamps) if (t >= l.on) isle.glow(g, l.p, 46, .9);
    words(g, read, t, day);
  },
});
