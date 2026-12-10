import { defineFlow, W, H } from '/core/flow.js';
import { sheet, skyPanel, moon, setMoon } from '/themes/paper-lantern/paper.js';
import { stage, aim } from '/themes/paper-lantern/stage.js';
import { seg, ss, eio, eo, lerp } from '/themes/paper-lantern/lib.js';
import { PAPER, tint, cut, peaks, firs, band, glowDisc, lightbox } from '/themes/paper-lantern/engine.js';

// One job, one turn: "the lamp turns on". A small lantern (the job) is carried up the road to the workshop (받기);
// it goes in, the box's own light swells behind the paper, far layer first (처리); then the village lights its
// windows outward from the workshop (결과). Night-blue ladder, warm light only in points, one red seal.
const HX = .03, HY = -.028;                                   // the workshop's round window
const ROAD = x => -.064 + .016 * ss((x + .2) / .23);          // the road climbs to the door
const LX = t => lerp(-.185, HX - .004, eio(seg(t, 0, 1.4)));  // the lantern's x along the road
const SERIF = '"Noto Serif CJK KR"';

function build() {
  const S = stage({ light: [HX, -.01, -.13], lightR: .13, lightCol: '#ffd6a0', key: 1.0, keyCol: '#c8d4ff', amb: .22, ambCol: '#5a6ca8', floor: .3, keyPos: [-.05, .3, .3], keyTarget: [0, -.03, -.09], keyAngle: 1.0 });
  const { U } = S;
  S.key.shadow.mapSize.set(1024, 1024); S.key.shadow.blurSamples = 12;   // software WebGL: a smaller, cheaper soft shadow
  S.add(skyPanel({ w: .8, h: .46, z: -.142, stops: [[0, '#0a1330'], [.5, '#14224c'], [1, '#2a3c70']], stars: 260, starMinY: -.01 }));
  const mn = S.add(moon({ x: -.115, y: .072, z: -.138, r: .011, gain: 1.6, halo: 5, haloGain: .16 }));
  const far = S.add(sheet({ U, w: .74, h: .36, z: -.126, trans: .85, ppm: 3000, draw: x => { x.fillStyle = PAPER;
    peaks(x, { x0: -.37, x1: .37, base: -.01, seed: 2, list: [[-.3, .06, .07], [-.17, .085, .07], [-.05, .06, .05], [.08, .1, .08], [.2, .07, .06], [.32, .09, .07]] }); } }));
  // the village: roofs on a slope, every window a hole in the glow map
  const roofs = [], wins = [];
  for (let i = 0, u = -.3; u < .3; i++, u += .024 + .006 * Math.sin(i * 2.1)) {
    const y = -.026 + .012 * Math.sin(u * 7 + 1), w = .014 + .004 * Math.sin(i * 1.7), h = .012 + .003 * Math.cos(i * 1.3);
    roofs.push([u, y, w, h]); wins.push([u - w * .22, y + h * .35], [u + w * .2, y + h * .35]);
  }
  const village = S.add(sheet({ U, w: .74, h: .36, z: -.105, trans: .5, ppm: 3600, glow: 2.4, glowCol: '#ffb862', glowRes: 1, draw: x => { x.fillStyle = PAPER;
      band(x, -.37, .37, u => -.03 + .012 * Math.sin(u * 7 + 1));
      for (const [u, y, w, h] of roofs) { x.fillRect(u - w / 2, y - .006, w, h + .006); x.beginPath(); x.moveTo(u - w * .62, y + h); x.lineTo(u, y + h + w * .5); x.lineTo(u + w * .62, y + h); x.closePath(); x.fill(); }
      x.save(); x.fillStyle = '#c8a070'; for (const [u, y] of wins) x.fillRect(u - .0016, y - .002, .0032, .004); x.restore(); },
    glowDraw: g => { g.fillStyle = '#000'; g.fillRect(-.37, -.18, .74, .36); g.fillStyle = '#fff'; for (const [u, y] of wins) g.fillRect(u - .0016, y - .002, .0032, .004); } }));
  // the workshop: a house with a big round window, nearer than the village
  const house = S.add(sheet({ U, w: .1, h: .1, x: HX, y: HY + .01, z: -.085, trans: .1, glow: 2.6, glowCol: '#ffc46a', ppm: 7000, glowRes: 1,
    draw: x => { x.fillStyle = PAPER; x.translate(0, -.01);
      x.fillRect(-.026, -.04, .052, .042); x.beginPath(); x.moveTo(-.033, .002); x.lineTo(0, .03); x.lineTo(.033, .002); x.closePath(); x.fill(); x.fillRect(.014, .008, .006, .016);
      x.save(); x.fillStyle = '#c8a070'; x.beginPath(); x.arc(0, 0, .0095, 0, Math.PI * 2); x.fill(); x.fillRect(-.0045, -.04, .009, .016); x.restore();
      cut(x, () => { x.lineWidth = .0012; x.beginPath(); x.moveTo(-.0095, 0); x.lineTo(.0095, 0); x.moveTo(0, -.0095); x.lineTo(0, .0095); x.stroke(); }); },
    glowDraw: g => { g.fillStyle = '#000'; g.fillRect(-.05, -.05, .1, .1); g.translate(0, -.01); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .0095, 0, Math.PI * 2); g.fill(); g.fillRect(-.0045, -.04, .009, .016); } }));
  const road = S.add(sheet({ U, w: .74, h: .36, z: -.07, trans: .2, ppm: 3600, draw: x => { x.fillStyle = PAPER;
    band(x, -.37, .37, u => (u < HX ? ROAD(u) : ROAD(HX)) - .004 + .002 * Math.sin(u * 40));
    cut(x, () => { x.lineWidth = .0009; x.setLineDash([.004, .003]); x.beginPath(); for (let u = -.3; u < HX; u += .002) u === -.3 ? x.moveTo(u, ROAD(u) - .009) : x.lineTo(u, ROAD(u) - .009); x.stroke(); }); } }));
  // the lantern on its pole: a small sheet with one glowing pane, carried along the road
  const lantern = S.add(sheet({ U, w: .02, h: .03, ay: -.015, z: -.074, trans: .1, glow: 2.6, glowCol: '#ffc070', ppm: 12000, glowRes: 1,
    draw: x => { x.fillStyle = PAPER; x.translate(0, -.015); x.fillRect(-.0007, 0, .0014, .02); x.fillRect(-.005, .02, .01, .0014); x.beginPath(); x.ellipse(0, .0145, .004, .0052, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.fillStyle = '#c8a070'; x.beginPath(); x.ellipse(0, .0145, .0028, .0038, 0, 0, Math.PI * 2); x.fill(); x.restore(); },
    glowDraw: g => { g.fillStyle = '#000'; g.fillRect(-.01, -.015, .02, .03); g.translate(0, -.015); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, .0145, .0028, .0038, 0, 0, Math.PI * 2); g.fill(); } }));
  lantern.castShadow = false;   // it moves; the kept shadow map holds only the still sheets
  const flame = S.add(glowDisc(.022, '#ffcf86'));
  const burst = S.add(glowDisc(.05, '#ffcf86'));
  const front = S.add(sheet({ U, w: .74, h: .36, z: -.03, trans: .04, ppm: 3600, draw: x => { x.fillStyle = PAPER;
    firs(x, { x0: -.37, x1: -.23, base: -.096, h: .095, gap: .02, seed: 12, roll: .012 }); firs(x, { x0: .15, x1: .37, base: -.1, h: .1, gap: .022, seed: 15, roll: .012 });
    band(x, -.37, .37, u => -.098 + .006 * Math.sin(u * 9 + 1) + .003 * Math.sin(u * 31)); } }));
  tint(far, '#6a86c2'); tint(village, '#3f5a92'); tint(house, '#26346a'); tint(road, '#1a2550'); tint(lantern, '#121a3a'); tint(front, '#0b1130');
  return { S, U, mn, layers: [far, village, house, road, front], base: [.85, .5, .1, .2, .04], village, house, lantern, flame, burst };
}

function lightLabel(g, read, id, text, x, y, p, seal = false) {
  if (p <= 0) return;
  g.font = `700 46px ${SERIF}`;
  const w = g.measureText(text).width + 56 + (seal ? 40 : 0), h = 70;
  g.save();
  g.beginPath(); g.rect(x, y - 8, w * p, h + 20); g.clip();                 // the strip grows from its left edge
  g.fillStyle = 'rgba(0,0,0,.45)'; g.filter = 'blur(6px)'; g.fillRect(x + 4, y + 8, w, h); g.filter = 'none';   // its shadow on the layer behind
  g.fillStyle = '#e9d6ad'; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,240,210,.7)'; g.fillRect(x, y, w, 2);               // lit top edge
  g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect(x, y + h - 3, w, 3);         // dark bottom edge
  if (seal) { g.fillStyle = '#b3302a'; g.fillRect(x + w - 50, y + 19, 32, 32); }
  g.fillStyle = '#1a1a2a'; g.textBaseline = 'alphabetic'; g.fillText(text, x + 28, y + 51);
  g.restore();
  if (p >= 1) { const m = g.measureText(text); read(id, text, x + 28, y + 51 - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); }
}

let box = null;
defineFlow({
  dur: 4,
  fonts: [`700 46px ${SERIF}`],
  setup() { box = lightbox(W, H, 2 / 3); return build(); },
  draw(g, t, read, B) {
    const { S, U } = B, fl = 1 + .06 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    // 받기: the lantern climbs the road; it is the only warm light in the box
    const lx = LX(t), arrive = seg(t, 1.3, 1.55);
    B.lantern.position.set(lx, ROAD(lx) - .003, -.074); B.lantern.rotation.z = .05 * Math.sin(t * 6); B.lantern.scale.setScalar(1.4);
    B.lantern.material.userData.u.uGlowLit.value = (1 - arrive) * fl; B.lantern.visible = arrive < 1;
    B.flame.position.set(lx, ROAD(lx) + .0172, -.0735); B.flame.userData.set(.55 * (1 - arrive) * fl);
    // the turn: the light goes in, the round window flares, then the lamp behind the paper swells, far layer first
    B.house.material.userData.u.uGlowLit.value = ss(seg(t, 1.35, 1.6)) * fl;
    B.burst.position.set(HX, HY, -.084); B.burst.userData.set(.9 * Math.exp(-Math.max(0, t - 1.55) / .35) * ss(seg(t, 1.35, 1.55)));
    U.uLit.value = .2 + .8 * ss(seg(t, 1.5, 2.4)) * fl;
    B.layers.forEach((m, i) => { m.material.userData.u.uTrans.value = B.base[i] * (.3 + .7 * ss(seg(t, 1.55 + i * .2, 1.95 + i * .2))); });
    // 결과: the village windows light outward from the workshop; the moon comes up to full
    const r = .3 * eo(seg(t, 2.45, 3.45));
    B.village.material.userData.u.uGR.value.set(HX, HY, r, 1);
    B.village.material.userData.u.uGlowLit.value = fl;
    setMoon(B.mn, .35 + .65 * ss(seg(t, 2.2, 3.2)));
    // camera: a slow dolly in toward the workshop, nearly frontal, with the hand-held drift
    const k = eio(seg(t, 0, 3.6));
    aim(S.cam, [lerp(-.03, .01, k), lerp(.012, .008, k), lerp(.46, .41, k), lerp(-.02, .012, k), lerp(.004, -.0, k), -.08], t);
    box.print(g, { S, post: () => ({ focus: S.cam.position.z + .085, aper: 4.5, maxCoc: 4, bloom: { strength: .3, radius: .5, threshold: 1.1 } }) },
      { expo: 1, vig: .45, sat: 1.04, contrast: .12, lift: [0, .004, .02], gain: [1, 1, 1] });
    lightLabel(g, read, 'in', '받기', 120, 880, eo(seg(t, .15, .55)));
    lightLabel(g, read, 'work', '처리', 1180, 250, eo(seg(t, 1.6, 2.0)));
    lightLabel(g, read, 'out', '결과', 1500, 110, eo(seg(t, 2.6, 3.0)), true);
  },
});
