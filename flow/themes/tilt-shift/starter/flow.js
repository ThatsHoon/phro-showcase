import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, seg, ss, eo, lerp, mulberry, track } from '/core/lib.js';
import { makePost } from '/themes/tilt-shift/post.js';
import { GB } from '/themes/tilt-shift/geo.js';
import { makeSky } from '/themes/tilt-shift/sky.js';
import { buildingMaterial, rateClock, stepped, bandOn, FACADE, ROOF, CURB } from '/themes/tilt-shift/town.js';

// One job, one turn, as a model town. A parcel depot seen from high up in time-lapse: trucks stream in and dock in
// jerky ×40 steps (받기), pallets fill the yard beside the depot (처리). Then time crashes to real speed: the stutter
// stops, the sharp band narrows onto one small yellow van, and it pulls out onto the road, smooth and slow (결과).
const DUR = 4, GW = 640, GH = 360, DROP = [2.0, 2.5];
const rate = (t) => (t < DROP[0] ? 40 : t < DROP[1] ? 1 + 39 * (1 - ss(seg(t, DROP[0], DROP[1]))) : 1);
const CLOCK = rateClock(rate, 0, DUR + 0.1, 0);        // city seconds since the flow began
const CV = CLOCK(DROP[1]);                               // the van leaves when real time arrives
const ROAD_IN = 27, ROAD_OUT = 33, DOCK_Z = -9, DOCKS = [-26, -14, -2, 10, 22];
const VAN = new THREE.Vector3(52, 0, 17);
// camera: [target x, target z, distance, pitch°, azimuth°]: high oblique on the depot, then in towards the van
const CAM = track([
  [0, [2, -6, 210, 52, -18]],
  [DROP[0], [14, 0, 170, 50, -17]],
  [3.1, [42, 10, 120, 47, -15]],
  [DUR, [46, 12, 108, 46, -14.5]],
]);

// a truck: its path in, the dock dwell, its path out; position from the city clock
const TRUCKS = Array.from({ length: 9 }, (_, i) => ({ c0: -30 + i * 12, x: DOCKS[i % 5], col: ['#d8412f', '#2b6cb0', '#f2b705', '#2f8a5a', '#e9e6df', '#e07b39'][i % 6] }));
function along(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === pts.length - 1) { const u = clamp(s / L); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
    s -= L;
  }
}
function truckAt(tr, c) {
  const V = 13, inP = [[-260, ROAD_IN], [tr.x, ROAD_IN], [tr.x, DOCK_Z]], outP = [[tr.x, DOCK_Z], [tr.x, ROAD_OUT], [260, ROAD_OUT]];
  const Lin = 260 + tr.x + (ROAD_IN - DOCK_Z), dt = c - tr.c0;
  if (dt < 0) return null;
  if (dt * V < Lin) return along(inP, dt * V);
  const d2 = dt - Lin / V - 26;                          // 26 s at the dock
  if (d2 < 0) return along(inP, Lin);
  const p = along(outP, d2 * V); return d2 * V > 360 ? null : [p[0], p[1], p[2] + (d2 * V < ROAD_OUT - DOCK_Z ? Math.PI : 0)];   // backs out, then drives away
}

function build() {
  const scene = new THREE.Scene(), R = mulberry(7031);
  const camera = new THREE.PerspectiveCamera(28, W / H, 5, 4000);
  const std = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  // ground, roads, lot
  const flat = new GB(), bld = new GB(), mark = new GB();
  flat.flat(-900, 900, -900, 900, 0, '#5f9e45');
  flat.flat(-900, 900, 24, 36, .04, '#3d4147');
  for (const x of [-80, 110]) flat.flat(x - 5, x + 5, -900, 24, .04, '#3d4147');
  flat.flat(-44, 72, -48, 24, .06, '#bdb8ad');
  for (let x = -880; x < 880; x += 9) mark.flat(x, x + 4.5, 29.8, 30.2, .08, '#f4f1e8');
  for (const x of DOCKS) mark.flat(x - 3.2, x + 3.2, -12, -11.6, .08, '#f2b705');
  // the depot: long, low, wide windows; dark dock doors on its front
  bld.box(-35, 30, CURB, 9, -44, -12, '#efe6d6', '#8b8a86', { facade: true, wp: [4.2, 4.4, 3 * 1000 + 11] });
  for (const x of DOCKS) flat.box(x - 2.8, x + 2.8, 0, 4.6, -12.3, -11.9, '#34383e');
  for (let k = 0; k < 5; k++) { const x = -30 + k * 13 + R() * 4, z = -40 + R() * 20; flat.box(x, x + 3, 9, 10.2, z, z + 3, R() < .5 ? '#d9d9d6' : '#9ea3a8'); }
  // the town around it: a row across the road, a few blocks behind, all with shader windows
  const row = (x0, x1, z0, z1, step) => { for (let x = x0; x < x1; x += step) { const w = step - 2 - R() * 3, f = 2 + Math.floor(R() * 4), fh = 3.2; bld.box(x, x + w, CURB, CURB + f * fh, z0, z1 - R() * 6, FACADE[Math.floor(R() * FACADE.length)], ROOF[Math.floor(R() * ROOF.length)], { facade: true, wp: [2 + R(), fh, Math.floor(R() * 4) * 1000 + R() * 97] }); } };
  row(-300, 300, 42, 64, 17); row(-300, -90, -90, -60, 19); row(-70, 100, -110, -64, 21); row(120, 300, -90, -50, 18); row(-300, -92, -40, 14, 26); row(122, 300, -40, 14, 24);
  add(scene, flat.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
  add(scene, mark.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), { cast: false });
  add(scene, bld.build(), buildingMaterial());
  // trees: round crowns on short trunks along the road and in the gaps
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std('#3f8f3a', .9), 60), m4 = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) {
    const x = -280 + i * 9.5 + R() * 3, z = i % 2 ? 39.5 : 20.5, s = 2.2 + R() * 1.2;
    if (x > -48 && x < 76 && z < 30) { m4.makeScale(0, 0, 0); crowns.setMatrixAt(i, m4); continue; }
    m4.compose(new THREE.Vector3(x, 3 + s * .6, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.1, s)); crowns.setMatrixAt(i, m4);
  }
  crowns.castShadow = crowns.receiveShadow = true; scene.add(crowns);
  // pallets in the yard beside the depot: 30, filled one by one
  const pallets = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 1.7, 2.4), std('#c8955a', .9), 30);
  pallets.castShadow = pallets.receiveShadow = true; scene.add(pallets);
  const PAL = Array.from({ length: 30 }, (_, k) => ({ x: 40 + (k % 5) * 5.4, z: -40 + Math.floor(k / 5) * 5.4, c: 4 + k * 2.6, col: new THREE.Color(['#c8955a', '#b9824a', '#d8a868'][k % 3]) }));
  PAL.forEach((p, k) => pallets.setColorAt(k, p.col));
  // trucks and the van
  const vehicle = (len, wid, hgt, col, cab) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(wid, hgt, len), std(col, .55)); body.position.set(0, hgt / 2 + .5, -cab / 2); body.castShadow = true; g.add(body);
    const c = new THREE.Mesh(new THREE.BoxGeometry(wid, hgt * .8, cab), std('#2a2e35', .4)); c.position.set(0, hgt * .4 + .5, len / 2 - cab / 2 + .3); c.castShadow = true; g.add(c);
    scene.add(g); return g;
  };
  const trucks = TRUCKS.map((tr) => vehicle(12, 2.6, 3.6, tr.col, 2.6));
  const van = vehicle(4.2, 2.2, 2.2, '#f2b705', 1.6); van.position.copy(VAN);
  // workers: small colour capsules
  const people = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.35, .9, 2, 6), std('#ffffff', .6), 14);
  const PEOPLE = Array.from({ length: 14 }, (_, i) => ({ x: -30 + R() * 95, z: -6 + R() * 22, r: 3 + R() * 6, w: .05 + R() * .08, p: R() * 6.28, col: new THREE.Color(['#d8412f', '#2b6cb0', '#f2b705', '#ffffff', '#2f8a5a', '#7a4a8c'][i % 6]) }));
  PEOPLE.forEach((p, i) => people.setColorAt(i, p.col)); people.castShadow = true; scene.add(people);
  function add(parent, geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m; }

  function update(t) {
    // the world runs on the stepped city clock; the camera below on every frame
    const r = rate(t), c = CLOCK(stepped(t, r));
    TRUCKS.forEach((tr, i) => { const p = truckAt(tr, c), g = trucks[i]; g.visible = !!p; if (p) { g.position.set(p[0], 0, p[1]); g.rotation.y = p[2]; } });
    PAL.forEach((p, k) => { const a = c >= p.c ? 1 : 0, drop = c < p.c + 1.5 ? .6 : 0; m4.compose(new THREE.Vector3(p.x, .85 + drop, p.z), new THREE.Quaternion(), new THREE.Vector3(a, a, a)); pallets.setMatrixAt(k, m4); });
    pallets.instanceMatrix.needsUpdate = true;
    PEOPLE.forEach((p, i) => { const a = p.p + c * p.w; m4.makeTranslation(p.x + Math.cos(a) * p.r, .8, p.z + Math.sin(a * 1.3) * p.r * .5); people.setMatrixAt(i, m4); });
    people.instanceMatrix.needsUpdate = true;
    // the van: parked, loaded; it leaves in real time, accelerating, and turns onto the road
    const dv = Math.max(0, c - CV), s = 4.5 * dv * dv;
    const vp = along([[VAN.x, VAN.z], [VAN.x, ROAD_OUT - 4], [VAN.x + 6, ROAD_OUT], [400, ROAD_OUT]], s);
    van.position.set(vp[0], 0, vp[1]); van.rotation.y = vp[2];
    const [tx, tz, d, pd, ad] = CAM(t), p = pd * Math.PI / 180, a = ad * Math.PI / 180;
    camera.position.set(tx + d * Math.cos(p) * Math.sin(a), d * Math.sin(p), tz + d * Math.cos(p) * Math.cos(a));
    camera.lookAt(tx, 0, tz); camera.updateMatrixWorld();
    return { c, r, van: van.position };
  }
  return { scene, camera, update };
}

const fmtClock = (c) => { const s = Math.floor(c) + 7 * 3600 + 41 * 60, h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
const SIGNS = [[0, '받기'], [1.35, '처리'], [2.6, '결과']];

defineFlow({
  dur: DUR,
  fonts: ['700 54px "Noto Sans KR"', '700 54px "Noto Sans CJK KR"', '700 30px "DejaVu Sans Mono"'],
  setup() {
    const gl = document.createElement('canvas'); gl.width = GW; gl.height = GH;
    const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(GW, GH, false);
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const set = build();
    const sky = makeSky(set.scene, renderer); sky.sun.shadow.mapSize.set(1024, 1024);
    const post = makePost(renderer, set.scene, set.camera, GW, GH, { ssaa: 1, msaa: 0 });
    post.bloom.strength = .2; post.bloom.threshold = 1.1; post.bloom.radius = .5;
    const G = post.grade.uniforms; G.sat.value = 1.55; G.contrast.value = .42; G.warm.value = .38;
    return { gl, set, sky, post, kept: new Map() };
  },
  draw(g, t, read, { gl, set, sky, post, kept }) {
    const st = set.update(t);
    // ponytail: a rendered frame is kept by its time, because `check` asks for the same times more than once
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      // sun cheated per shot: 08:00 light, front-lighting the depot face the camera sees
      const s = sky.apply(2 * 3600, new THREE.Vector3(20, 0, 0), 190, { az: 150 });
      post.grade.uniforms.expo.value = s.expo * 1.08;
      // the band: wide on the docks while time races, then narrowing and sliding onto the van as real time arrives
      const k = ss(seg(t, DROP[0] - .1, DROP[1] + .3)), follow = new THREE.Vector3(0, 0, -6).lerp(st.van, k);
      bandOn(post.dof, set.camera, follow, { w: lerp(.11, .045, k), amp: 11, mix: .55, tilt: 0, pow: 1.3 });
      post.dof.aper = 3000; post.dof.maxCoc = 10;
      post.composer.render();
      const c2 = document.createElement('canvas'); c2.width = GW; c2.height = GH; c2.getContext('2d').drawImage(gl, 0, 0);
      if (kept.size >= 64) kept.delete(kept.keys().next().value);
      kept.set(key, c2);
    }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(kept.get(key), 0, 0, W, H);

    // the time-lapse speedometer, top left
    g.save(); g.textBaseline = 'alphabetic'; g.font = '700 30px "DejaVu Sans Mono"';
    const fast = t < DROP[0], real = t >= DROP[1];
    const label = fast ? '×40 TIME-LAPSE' : real ? '×1 REAL TIME' : `×${Math.round(st.r)}`;
    g.fillStyle = 'rgba(20,24,30,.72)'; g.beginPath(); g.roundRect(64, 56, 360, 108, 10); g.fill();
    g.fillStyle = real ? '#ffd23f' : '#ffffff'; g.fillText(label, 88, 102);
    if (fast || real) read(fast ? 'speed-fast' : 'speed-real', label, 88, 80, g.measureText(label).width, 28);
    g.font = '500 24px "DejaVu Sans Mono"'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(fmtClock(st.c), 88, 140);
    g.restore();

    // the step, on a road sign inside the lower blur band; it flips over when the step changes
    const i = SIGNS.findLastIndex((x) => t >= x[0]), t0 = SIGNS[i][0], flip = i ? Math.abs(Math.cos(Math.PI * clamp((t - t0) / .16))) : 1;
    const text = i && t - t0 < .08 ? SIGNS[i - 1][1] : SIGNS[i][1], sy = Math.max(flip, .02), bx = 96, by = 860, bw = 230, bh = 112;
    g.save(); g.translate(bx + bw / 2, by + bh / 2); g.scale(1, sy); g.translate(-(bx + bw / 2), -(by + bh / 2));
    g.fillStyle = '#0b6b3a'; g.beginPath(); g.roundRect(bx, by, bw, bh, 14); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.roundRect(bx + 8, by + 8, bw - 16, bh - 16, 9); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '700 54px "Noto Sans KR", "Noto Sans CJK KR"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, bx + bw / 2, by + bh / 2 + 2);
    g.restore();
    if (sy > .98) { g.save(); g.font = '700 54px "Noto Sans KR", "Noto Sans CJK KR"'; const w = g.measureText(text).width; read('step-' + text, text, bx + bw / 2 - w / 2, by + bh / 2 - 27, w, 54); g.restore(); }
  },
});
