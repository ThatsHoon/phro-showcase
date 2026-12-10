import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, eio, eo, ei, ss, lerp, hash } from '/core/lib.js';
import * as G from '/themes/glass-product/engine.js';

// One job, one turn: a glass cell hangs taken apart while the request circles its intake ring, snaps shut,
// and the same light runs down the coil inside and leaves as a ring on the floor.
const RW = 640, RH = 360;   // the size WebGL draws at in software; the picture is printed into the frame at 3x
const SNAP = 1.9, OUT = 3.2, DUR = 4;
const WORDS = [[0, '받기'], [SNAP, '처리'], [OUT, '결과']];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function makeCell() {
  const a = G.assembly();
  // cap: a thick clear disc with a rounded shoulder
  a.add(new THREE.Mesh(G.lathe(G.smooth([[0, 2.4], [8.6, 2.4], [10.4, 1.4], [10.5, -1.2], [9.2, -1.6], [0, -1.6]], 80)), G.glass({ thickness: 4.5, side: THREE.DoubleSide })), 13, 30, [0, .35, .05]);
  // intake: a ring light guide
  const ring = G.guideMat(true), ringMesh = new THREE.Mesh(new THREE.TorusGeometry(8.4, .8, 32, 160), ring); ringMesh.rotation.x = Math.PI / 2;
  a.add(ringMesh, 9.6, 22, [.15, 0, .1]);
  // satin band
  const band = new THREE.Mesh(new THREE.TorusGeometry(10.5, .45, 24, 180), G.metal('#d4d7db', .16)); band.rotation.x = Math.PI / 2;
  a.add(band, 11, 14, [0, 0, 0]);
  // sleeve: a clear tube. The spectrum belongs to the thick cap only; dispersion triples the cost of every glass pixel
  a.add(new THREE.Mesh(G.lathe([[10.5, -9.5], [10.5, 9.5]], 160), G.glass({ thickness: 2.2, dispersion: 0 })), 0, 3, [0, 0, 0]);
  // coil: a light guide wound round a chrome core
  const coil = G.guideMat(false), core = new THREE.Group(), pts = [];
  for (let i = 0; i <= 160; i++) { const u = i / 160, an = u * Math.PI * 9; pts.push(V(Math.cos(an) * 5.6, 7.5 - u * 15, Math.sin(an) * 5.6)); }
  core.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, .62, 10), coil));
  core.add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 16.5, 48), G.metal('#e8eaec', .14)));
  a.add(core, 0, -16, [0, .8, 0]);
  // board
  const pcb = new THREE.Group(); pcb.add(new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, .5, 96), G.board()));
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const chip = new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', roughness: .35 }), cap = G.metal('#b88b4a', .3);
  for (let i = 0; i < 14; i++) { const an = R() * 6.28, r = 3 + R() * 5, big = i < 3; const c = new THREE.Mesh(new THREE.BoxGeometry(big ? 2.4 : .7 + R() * .6, big ? .5 : .35, big ? 2.4 : .4 + R() * .3), big ? chip : cap); c.position.set(Math.cos(an) * r, .4, Math.sin(an) * r); c.rotation.y = R() * 3; pcb.add(c); }
  a.add(pcb, -9.8, -29, [0, -.7, .05]);
  // base: a frosted cup with a dim cool-white disc inside, so the frost has something bright to blur
  const base = new THREE.Group(), glowMat = new THREE.MeshBasicMaterial({ color: '#000000' });
  base.add(new THREE.Mesh(G.lathe(G.smooth([[0, -6.5], [7.2, -6.5], [10, -4.6], [10.5, -1.5], [10.5, 0]], 80)), G.frosted({ thickness: 10, dispersion: 0 })));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.4, 96), glowMat); disc.rotation.x = Math.PI / 2; disc.position.y = -4.6; base.add(disc);
  a.add(base, -10.2, -39, [0, -.3, 0]);
  const glow = new THREE.PointLight(G.ACCENT_A.clone(), 0, 40, 2); a.body.add(glow);
  const clear = []; a.root.traverse((o) => { if (o.material?.transmission) clear.push(o); });
  return Object.assign(a.done(), { ring, coil, glow, clear, setBase: (I) => { glowMat.color.set('#dff3ff').multiplyScalar(I * 1.6); disc.visible = I > .001; } });
}

defineFlow({
  dur: DUR,
  fonts: ['300 96px "Noto Sans KR"'],
  setup() {
    const stage = G.makeStage(RW, RH, { msaa: false }), cell = makeCell();
    stage.scene.add(cell.root);
    return { stage, cell, kept: new Map() };
  },
  draw(g, t, read, { stage, cell, kept }) {
    const after = t - SNAP, on = after >= 0;
    // A frame of glass takes seconds in software, and `check` asks for the same times more than once: a rendered
    // picture is kept by its time. ponytail: at most 72 half-size pictures (about 150 MB); drop the map if frames get cheap.
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      const c = document.createElement('canvas'); c.width = RW; c.height = RH;
      c.getContext('2d').drawImage(picture(t, stage, cell), 0, 0);
      if (kept.size >= 72) kept.delete(kept.keys().next().value);
      kept.set(key, c);
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(kept.get(key), 0, 0, W, H);

    // the word is a title card, cut on the beat; the glint crosses it with the sweep
    const sw = seg(t, .25, 1.35);
    const [, word] = WORDS.findLast(([at]) => t >= at), font = '300 96px "Noto Sans KR"', y = 150;
    const w = G.glintText(g, word, W / 2, y, font, 44, 1, sw > 0 && sw < 1 ? lerp(W * .3, W * .7, sw) : on && after < .35 ? lerp(W * .38, W * .62, after / .35) : null);
    read(word, word, W / 2 - w / 2, y - 48, w, 96);
    g.fillStyle = 'rgba(207,216,224,.7)'; G.spaced(g, `0${WORDS.findLastIndex(([at]) => t >= at) + 1} / 03`, W / 2, y + 88, '400 20px "Noto Sans KR"', 9);
  },
});

function picture(t, stage, cell) {
  {
    const after = t - SNAP, on = after >= 0, out = t - OUT;
    // the parts hang apart, drift 3 % further as a wind-up, then rush shut in a quarter second
    const e = t < SNAP - .3 ? 1 + .03 * ss(seg(t, .9, SNAP - .3)) : 1.03 * (1 - ei(seg(t, SNAP - .3, SNAP)));
    // the axis leans about 40° off the line of sight, so the parts line up on a diagonal with depth
    const p = V(0, 20, 0), A0 = .35, toC = V(Math.sin(A0), 0, Math.cos(A0)), side = V(Math.cos(A0), 0, -Math.sin(A0));
    const dir = toC.clone().multiplyScalar(Math.cos(.7)).addScaledVector(side, -Math.sin(.7)).add(V(0, .3, 0)).normalize();
    G.pose(cell.root, p, dir, .3 + t * .12); G.explode(cell, e, 1.5 + t * 1.4);

    const flash = on ? Math.exp(-after / .12) : 0, steady = ss(seg(t, SNAP, SNAP + .5));
    // 받기: one comet circles the intake ring; after the snap two beams keep going round
    G.setPulses(cell.ring, on
      ? [{ p: .25 + after * .5, w: .035, a: 9, h: .15 }, { p: .75 + after * .5, w: .035, a: 9, h: .8 }]
      : [{ p: .1 + t * .62, w: .05, a: 7 + 3 * ss(seg(t, 1.2, SNAP)), h: .1 }], .01 + flash * .3);
    // 처리: comets run down the coil, one after another
    G.setPulses(cell.coil, on ? [0, 1, 2].map((k) => ({ p: (after - k * .42) / .75, w: .05, a: after > k * .42 ? 11 * Math.exp(-Math.max(0, after - k * .42 - .75) / .2) : 0, h: clamp((after - k * .42) * 1.2) }))
      .concat(out > 0 ? [{ p: (out * .5) % 1.2, w: .07, a: 6, h: .5 }] : []) : [], on ? .012 + flash * .08 + .03 * ss(seg(out, 0, .4)) : 0);
    cell.glow.intensity = on ? 5 + flash * 80 : 0; cell.glow.color.copy(G.ACCENT_A).lerp(G.ACCENT_B, clamp(flash * .5)).lerp(new THREE.Color('#ffffff'), .35);
    cell.setBase(.9 * ss(seg(out, 0, .5)));

    // camera: a slow orbit round the parts, then a push in during the 0.9 s after the snap, with two frames of shake
    const az = lerp(.2, .46, eio(seg(t, 0, DUR - .5))), push = eo(seg(t, SNAP, SNAP + .9)), d = lerp(138, 130, eio(seg(t, 0, SNAP))) - 52 * push;
    const pos = p.clone().add(V(Math.sin(az) * d, 13 + 40 * push, Math.cos(az) * d));
    if (on) { const k = Math.exp(-after / .08), fr = Math.floor(t * 24); pos.add(V(hash(fr) - .5, hash(fr + 9) - .5, 0).multiplyScalar(k * 2.2)); }
    const sw = seg(t, .25, 1.35), up = lerp(1, 1.3, steady);
    const fy = cell.root.position.y - stage.studio.FLOOR.y;
    const pic = stage.shoot({
      pos, look: p.clone().addScaledVector(dir, -4 * e).add(V(0, lerp(9, 1, push), 0)), fov: 34, bg: lerp(.85, 1.1, steady),
      env: { left: 1.4 * up, right: 1.4 * up, top: 1.5 * up, front: 1.2 * up, back: 1.8 * up, key: 2.2 * up },
      sweep: sw > 0 && sw < 1 ? { x: lerp(-1, 1, sw), I: 6 * Math.sin(sw * Math.PI) } : null,
      hide: cell.clear, aura: on ? .25 + (flash > .004 ? flash * .9 : 0) : 0, bloom: .2 + flash * .08, spot: .03, time: t * .6,
      caustics: [[0, 0, 12 + fy * .3, on ? .25 + .4 * ss(seg(out, 0, .5)) + flash * .5 : 0]],
      // 결과: the light leaves the object as rings on the floor
      waves: [[SNAP, 1], [OUT, .9], [OUT + .38, .7]].filter(([at]) => t >= at).map(([at, I]) => [0, 0, 8 + 55 * (t - at), I * Math.exp(-(t - at) / .7)]),
    });
    return pic;
  }
}
