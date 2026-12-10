import * as THREE from 'three';
import { defineFlow } from '/core/flow.js';
import { clamp, back, mulberry } from '/core/lib.js';
import { Diorama, flat, mesh, box, setSeason, setHalftone, FRAME, ease } from '/themes/memphis-diorama/memphis.js';
import { person, walk } from '/themes/memphis-diorama/people.js';

// One job, one turn. A boat brings a crate down the river to a pale, waiting town (받기). The big tree on the plaza squats
// and springs back (처리), and a ring spreads from it: everything the ring passes takes its colours, parasols open (결과).
const FONT = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
const SQUAT = 1.3, SPRING = 1.72, REACH = 90, SPREAD = 1.6;
const WORDS = [{ id: 'in', text: '받기', a: -1, b: 1.35 }, { id: 'work', text: '처리', a: 1.35, b: 2.75 }, { id: 'out', text: '결과', a: 2.75, b: 9 }];
const ringR = (t) => t < SPRING ? 0 : REACH * (1 - (1 - clamp((t - SPRING) / SPREAD)) ** 2);
const reachedAt = (d) => SPRING + SPREAD * (1 - Math.sqrt(1 - Math.min(d, REACH - .01) / REACH));   // when the ring passes distance d

let dio, tree, river, boat, squig, shades, walker;
const S = (a, b, o = {}) => flat(a, { col2: b, ...o });   // a material with a before and an after

function build(g) {
  dio = new Diorama(document.createElement('canvas'), g);
  setHalftone(1);
  const sc = dio.scene, R = mulberry(12), flatY = (geo) => geo.rotateX(-Math.PI / 2);
  const deco = (m) => { m.userData.noOutline = true; m.castShadow = false; return m; };
  mesh(flatY(new THREE.PlaneGeometry(320, 320)), S('#E9E3F7', '#BFE68A', { pat: 1, patCol: '#DCD3F3', patCol2: '#A9DA74', patScale: 2.4 }), 0, 0, 0, sc).castShadow = false;
  deco(mesh(flatY(new THREE.CircleGeometry(11, 48)), S('#F6EEEA', '#FFE1BD', { pat: 1, patCol: '#EDE2DD', patCol2: '#FFD0A0', patScale: 1.1 }), 0, .03, 0, sc));
  deco(mesh(flatY(new THREE.PlaneGeometry(50, 4.2)), S('#F3ECEC', '#FFE9C9'), 2, .02, -12.4, sc));

  // the river: bank, water, foam lines, drifting squiggles, a bridge
  river = new THREE.Group(); river.position.set(-27, 0, 0); river.rotation.y = .3; sc.add(river);
  deco(mesh(flatY(new THREE.PlaneGeometry(17, 320)), S('#EFE9FA', '#E3F3C4', { pat: 1, patCol: '#E2D9F5', patCol2: '#CDE8A6', patScale: .8 }), 0, .02, 0, river));
  deco(mesh(flatY(new THREE.PlaneGeometry(11.5, 320)), S('#B9CBEF', '#5CC8FF', { pat: 1, patCol: '#C9D8F5', patCol2: '#8EDBFF', patScale: 1.6 }), 0, .04, 0, river));
  for (const s of [-1, 1]) deco(mesh(flatY(new THREE.PlaneGeometry(.4, 320)), flat('#FFFFFF', { lit: true, shadow: false }), s * 5.5, .06, 0, river));
  squig = Array.from({ length: 14 }, (_, i) => ({ m: deco(mesh(box(.22, .02, 1.5), flat('#FFFFFF', { lit: true, shadow: false }), 0, .07, 0, river)), x: (R() - .5) * 8.4, z0: R() * 90, v: 3 + R() * 2 }));
  mesh(box(15, .5, 3.2), flat('#FFD9B8'), 0, .5, -14, river);
  for (const s of [-1, 1]) mesh(box(15, .7, .22), flat('#FF7EB3'), 0, 1, -14 + s * 1.5, river);
  boat = new THREE.Group(); boat.scale.setScalar(1.5); river.add(boat);
  mesh(box(1.7, .7, 4), flat('#FF5A5F'), 0, 0, 0, boat); mesh(box(1.2, 1, 1.2), flat('#FFD234', { pat: 2, patCol: '#FFFFFF', patScale: .5 }), 0, .7, -.3, boat);

  // the landmark: one big tree, its lobes lighter on the sun side. It takes no shadow, or it turns dirty.
  tree = new THREE.Group(); sc.add(tree);
  mesh(new THREE.CylinderGeometry(.6, .85, 4.4, 10).translate(0, 2.2, 0), flat('#9A6B58'), 0, 0, 0, tree);
  const crown = S('#D8CCF4', '#FF7EB3', { pat: 1, patCol: '#EEE8FB', patCol2: '#FFB6D4', patScale: 1 }), crownLt = S('#E8E0FA', '#FFA3C9');
  for (const [x, y, z, r, m] of [[0, 7.4, 0, 3.4, crown], [2.5, 6, .6, 2.5, crown], [-2.4, 6.2, .4, 2.6, crown], [.3, 5.7, 2.4, 2.4, crown], [-.2, 6.3, -2.4, 2.4, crown], [-1.7, 8.9, 1.5, 1.5, crownLt]])
    mesh(new THREE.SphereGeometry(r, 18, 12), m, x, y, z, tree).receiveShadow = false;

  // a lane of houses: walls keep their colour, roofs wait in white
  const walls = ['#FFD234', '#FF9C6B', '#5EDFB0', '#B9A0FF', '#5CC8FF'], roofs = ['#FF5A5F', '#2F5BFF', '#FF7EB3', '#2FCB7A', '#FFD234'];
  const tri = new THREE.Shape(); tri.moveTo(-3, 0); tri.lineTo(3, 0); tri.lineTo(0, 2.3); tri.closePath();
  walls.forEach((w, i) => {
    const h = new THREE.Group(); h.position.set(-14 + i * 8, 0, -19); sc.add(h);
    mesh(box(6.6, .4, 5.6), flat('#F1EADF'), 0, 0, 0, h);
    mesh(box(6, 3.4, 5), flat(w, { pat: 6, patCol: '#FFFFFF', patScale: .7 }), 0, .4, 0, h);
    mesh(new THREE.ExtrudeGeometry(tri, { depth: 6.8, bevelEnabled: false }).translate(0, 0, -3.4).rotateY(Math.PI / 2), S('#F6F3FB', roofs[i], { pat: 4, patCol: '#E9E4F5', patCol2: '#FFFFFF', patScale: .8 }), 0, 3.8, 0, h);
    deco(mesh(box(1.2, 2.1, .1), flat('#7A4B8C', { lit: true }), -1.7, .4, 2.5, h));   // door and window are flat decals: small things that are all outline read as scribble
    deco(mesh(box(2.2, 1.5, .1), flat('#FFFFFF', { lit: true }), 1.1, 1.5, 2.5, h)); deco(mesh(box(1.8, 1.1, .1), flat('#BFE4FF', { lit: true }), 1.1, 1.7, 2.54, h));
  });

  // small trees in five shapes, pastel until the ring arrives
  const pale = ['#D8CCF4', '#CFE6F7', '#CDEFE2'], full = ['#2FCB7A', '#5EDFB0', '#FF9C6B', '#FFD234', '#2FCB7A'];
  const spots = [[14, 9], [-9, 15], [10, -7], [-13, -8], [22, -3], [-6, 26], [30, 16], [18, 27], [-17, 10], [34, -14]];
  spots.forEach(([x, z], i) => {
    const t = new THREE.Group(), k = .8 + R() * .5; t.position.set(x, 0, z); t.scale.setScalar(k); sc.add(t);
    mesh(new THREE.CylinderGeometry(.22, .3, 1.8, 8).translate(0, .9, 0), flat('#9A6B58'), 0, 0, 0, t);
    const m = S(pale[i % 3], full[i % 5], { pat: 1, patCol: '#FFFFFF', patCol2: i % 5 > 1 ? '#FFE9A8' : '#8BE6A8', patScale: .7 });
    const geo = [new THREE.SphereGeometry(1.5, 14, 10), new THREE.ConeGeometry(1.4, 3.4, 12), new THREE.SphereGeometry(1.25, 14, 10).scale(1, 1.45, 1), new THREE.CylinderGeometry(1, 1.1, 3, 12), new THREE.SphereGeometry(1.5, 14, 10).scale(1.3, .8, 1)][i % 5];
    mesh(geo, m, 0, i % 5 === 1 ? 3 : 2.8, 0, t);
  });

  // fields, a third of the ground in one colour; parasols on the plaza that open when the ring reaches them
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++)
    deco(mesh(flatY(new THREE.PlaneGeometry(12, 10)), S('#EFEAF8', '#FFD234', { pat: 4, patCol: '#E4DCF4', patCol2: '#F5B92A', patScale: 1.1 }), -6 + i * 13, .02, -31 - j * 11, sc));
  shades = [[7, 5.5, '#FF5A5F'], [-6.5, 6.5, '#2F5BFF'], [3.5, -8, '#2FCB7A']].map(([x, z, c]) => {
    deco(mesh(new THREE.CylinderGeometry(.12, .12, 2.4, 6).translate(0, 1.2, 0), flat('#FFFFFF', { lit: true }), x, 0, z, sc));
    return { m: mesh(new THREE.ConeGeometry(1.9, .9, 12), flat(c, { pat: 4, patCol: '#FFFFFF', patScale: .7 }), x, 2.4, z, sc), at: reachedAt(Math.hypot(x, z)) };
  });
  walker = person(sc, { col: '#2F5BFF', hat: '#FFD234' });
}

function type(g, read, t) {
  const y0 = FRAME.cy + FRAME.hh + 64, mx = 960;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#FFC93C'; g.beginPath(); g.arc(mx - 24, y0, 5, 0, 7); g.fill();
  g.fillStyle = '#FF7FAA'; g.beginPath(); g.moveTo(mx - 5.5, y0 + 4.5); g.lineTo(mx, y0 - 5.5); g.lineTo(mx + 5.5, y0 + 4.5); g.closePath(); g.fill();
  g.strokeStyle = '#2E5BE6'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 16, y0); g.lineTo(mx + 20, y0 - 3.5); g.lineTo(mx + 24.5, y0 + 3.5); g.lineTo(mx + 29, y0); g.stroke();
  g.font = `600 32px ${FONT}`; g.fillStyle = '#2B2840';
  for (const w of WORDS) {   // the words never move: the old one fades away, the new one fades in
    const a = Math.min(clamp((t - w.a) / .1), clamp((w.b + .1 - t) / .1)); if (a <= 0) continue;
    g.globalAlpha = a; g.fillText(w.text, mx, y0 + 42);
    const tw = g.measureText(w.text).width; if (a >= .95) read(w.id, w.text, mx - tw / 2, y0 + 12, tw, 36);
  }
  g.restore();
}

defineFlow({
  dur: 4,
  fonts: ['600 32px "Noto Sans KR"'],
  setup(g) { build(g); },
  draw(g, t, read) {
    // the boat eases in to the bank by the bridge and nods as it stops
    const u = 1 - (1 - clamp(t / 1.25)) ** 3;
    boat.position.set(-1.2 + Math.sin(t * 2.1) * .12, .12 + Math.sin(t * 3.1) * .05, 46 - 50 * u);
    boat.rotation.x = Math.sin(clamp((t - .9) / .6) * Math.PI) * -.05 + Math.sin(t * 2.6) * .015;
    for (const s of squig) { s.m.position.set(s.x + Math.sin(t * 1.3 + s.z0) * .25, .07, ((s.z0 - t * s.v) % 90 + 90) % 90 - 50); }
    // squash and spring: the tree goes down for 0.4 s, comes back over the top, and the ring leaves from it
    const down = ease((t - SQUAT) / (SPRING - SQUAT - .06)) * (t < SPRING ? 1 : 0), s = t - SPRING;
    const sy = t < SPRING ? 1 - .3 * down : 1 + .2 * Math.exp(-s * 6) * Math.cos(s * 17);
    tree.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    tree.rotation.z = Math.sin(t * 1.7) * .012;
    setSeason(0, 0, ringR(t));
    for (const p of shades) { const k = .3 + .7 * back(clamp((t - p.at) / .35)); p.m.scale.set(k, .45 + .55 * k, k); }
    walk(walker, 20 - t * 1.3, -12.2, Math.PI, t * 7);

    // a high slow orbit, closing in a little
    const a = .62 + t * .05, d = 80 - t * 1.6;
    dio.cam.position.set(Math.sin(a) * d, 58 - t, Math.cos(a) * d); dio.cam.lookAt(1, 0, -3);
    dio.fitShadow(new THREE.Vector3(0, 0, 0), 62);
    dio.render(t, Math.round(t * 60));
    type(g, read, t);
  },
});
