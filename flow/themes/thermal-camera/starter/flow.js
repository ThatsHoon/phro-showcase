import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, ei, lerp, track } from '/core/lib.js';
import * as K from '/themes/thermal-camera/engine.js';

// One job, one turn, seen through a thermal camera. A desk printer at night. A scan line paints the room into heat:
// the paper waiting at the back is room temperature (받기). The fuser inside wakes and heats faster and faster until
// the isotherm fires on it (처리, the turn). Then the printed page slides out of the front slot, warm, and its far end
// already cooling (결과). The numbers are read off the same sensor buffer that is coloured.
const DUR = 4, GW = 960, GH = 540, LO = 18, HI = 50, ISO = 45;
const SCAN = [0.0, 1.35], HEAT = [0.9, 2.25], PAGE = [2.35, 3.4];
// readings as measured from the sensor buffer at their hold (the meters show these with their ±0.1 refresh jitter)
const STATE = { in: 20.6, fuse: 53.8, out: 38.0 };
// camera: [azimuth°, elevation°, distance, target y]: one slow push in, eased
const CAM = track([[0, [-40, 31, 1.78, 0.13]], [2.3, [-35, 28, 1.55, 0.12]], [DUR, [-32, 27, 1.44, 0.115]]]);
const heatAt = (t) => 0.12 + 0.88 * ei(seg(t, HEAT[0], HEAT[1]));
const pageAt = (t) => eo(seg(t, PAGE[0], PAGE[1]));

function build() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.05, 20);
  Object.assign(K.U.uEnvH, { value: 19.5 }); K.U.uEnvZ.value = 19; K.U.uEnvG.value = 20;   // a room, not a winter sky
  const std = (color, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m });
  const uHeat = { value: 0 };

  // desk and wall
  const desk = K.add(scene, new THREE.BoxGeometry(2.6, 0.04, 1.5), std(0x3b2a1f, 0.7), K.TM({ T: 20.2, eps: 0.95, noise: 0.35, ns: 6 }));
  desk.position.set(0, -0.02, 0.1);
  const wall = K.add(scene, new THREE.PlaneGeometry(3, 2), std(0x23262b, 0.9), K.TM({ T: 19.6, eps: 0.95, noise: 0.25, ns: 2 }));
  wall.position.set(0, 0.9, -0.62);
  // the printer: the fuser is a hot band under the top, near the front slot
  const body = K.add(scene, new RoundedBoxGeometry(0.42, 0.18, 0.36, 4, 0.025), std(0xd9d6cf, 0.45),
    K.TMC(`
      float top=smoothstep(.6,.9,N.y), front=smoothstep(.6,.9,N.z);
      float band=exp(-pow((vW.z-.07)/.05,2.))*smoothstep(.2,.13,abs(vW.x));
      T=22.4+2.6*uHeat+uHeat*(26.*band*top+9.*band)+uHeat*7.*front*exp(-pow((vW.y-.055)/.035,2.))*smoothstep(.2,.1,abs(vW.x));
      T+=.35*(vn3(vW*40.)-.5); eps=.92;`, { uHeat: { glsl: 'float', ref: uHeat } }));
  body.position.set(0, 0.09, 0);
  K.add(scene, new THREE.BoxGeometry(0.24, 0.012, 0.01), std(0x111111, 0.8), K.TM({ T: 24, eps: 0.9 }), { cast: false }).position.set(0, 0.058, 0.181);
  const led = K.add(scene, new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: 0x66ff99 }), null, { cast: false });
  led.position.set(-0.17, 0.181, 0.15);
  // paper waiting at the back, leaning
  const stack = K.add(scene, new THREE.BoxGeometry(0.21, 0.014, 0.27), std(0xf0efea, 0.9), K.TM({ T: 20.7, eps: 0.93, noise: 0.2 }));
  stack.position.set(0, 0.26, -0.2); stack.rotation.x = -1.15;
  // output tray and the page; the page's far end left the fuser first and is cooler
  K.add(scene, new THREE.BoxGeometry(0.25, 0.006, 0.2), std(0x6d6b66, 0.5), K.TM({ T: 22, eps: 0.9 }), { cast: false }).position.set(0, 0.046, 0.27);
  const page = K.add(scene, new THREE.BoxGeometry(0.205, 0.002, 0.29).translate(0, 0, 0.145), std(0xf4f3ef, 0.9),
    K.TMC(`T=44.2-26.*max(vW.z-.18,0.)+.3*(vn3(vW*30.)-.5); eps=.93;`), { cast: false });
  page.position.set(0, 0.052, 0);

  // a power brick on the desk, warm, its cable running into the printer's back
  K.add(scene, new RoundedBoxGeometry(0.14, 0.035, 0.07, 2, 0.01), std(0x1c1c1e, 0.5), K.TM({ T: 33.5, eps: 0.92, noise: 0.4, top: 1.2 }))
    .position.set(-0.46, 0.0175, -0.16);
  const cable = new THREE.CatmullRomCurve3([[-0.39, 0.012, -0.16], [-0.3, 0.006, -0.22], [-0.12, 0.006, -0.26], [-0.05, 0.03, -0.185]].map((p) => new THREE.Vector3(...p)));
  K.add(scene, new THREE.TubeGeometry(cable, 40, 0.006, 6), std(0x0e0e10, 0.5), K.TM({ T: 25.5, eps: 0.9, noise: 0.2 }), { cast: false });
  // light for the visible picture: one desk lamp, a little blue room light
  const lamp = new THREE.SpotLight(0xffc58a, 4.2, 0, 0.75, 0.6, 0);
  lamp.position.set(-0.9, 1.15, 0.55); lamp.target.position.set(0, 0.08, 0.05); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006;
  scene.add(lamp, lamp.target, new THREE.HemisphereLight(0x50607a, 0x1a1410, 0.35));

  const pts = { in: new THREE.Vector3(0.02, 0.3, -0.22), fuse: new THREE.Vector3(0.02, 0.181, 0.07), out: new THREE.Vector3(0.03, 0.054, 0.36) };
  function update(t) {
    uHeat.value = heatAt(t);
    page.position.z = 0.18 - 0.29 + 0.29 * pageAt(t);
    const [az, el, d, ty] = CAM(t), a = az * Math.PI / 180, e = el * Math.PI / 180;
    camera.position.set(d * Math.cos(e) * Math.sin(a), ty + d * Math.sin(e), 0.05 + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(0, ty, 0.05); camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
  }
  return { scene, camera, update, pts };
}

// the scan line: tilted a little, moving left to right at a steady pace; thermal on its left
function splitAt(t) {
  if (t >= SCAN[1]) return 'therm';
  const k = seg(t, SCAN[0], SCAN[1]), x = lerp(0.04, 1.08, k * 0.85 + ss(k) * 0.15) * GW;
  return [new THREE.Vector2(x + 0.05 * GW, GH), new THREE.Vector2(x - 0.05 * GW, 0), 1];
}

defineFlow({
  dur: DUR,
  fonts: ['700 34px "Noto Sans KR"', '700 34px "Noto Sans CJK KR"', '500 30px "DejaVu Sans Mono"'],
  setup(g) {
    const gl = document.createElement('canvas'); gl.width = GW; gl.height = GH;
    const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(GW, GH, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const post = K.makePost(renderer, GW, GH, { w: 320, h: 180 });   // a 320×240 class core, cropped to 16:9
    Object.assign(post.F.uLo, { value: LO }); post.F.uHi.value = HI; post.F.uIso.value = ISO; post.F.uMsx.value = 0.5; post.F.uBloom.value = 0.6;
    return { gl, renderer, post, set: build(), hud: K.makeHud(g, W, H, post), kept: new Map() };
  },
  draw(g, t, read, { gl, renderer, post, set, hud, kept }) {
    set.update(t);
    // ponytail: a rendered frame (picture + sensor buffer) is kept by its time, because `check` asks for the same times more than once
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      post.F.uIsoOn.value = t >= HEAT[1] - 0.05 ? 1 : 0;
      K.shoot(renderer, set.scene, set.camera, post, t, splitAt(t));
      const k = document.createElement('canvas'); k.width = GW; k.height = GH; k.getContext('2d').drawImage(gl, 0, 0);
      if (kept.size >= 64) kept.delete(kept.keys().next().value);
      kept.set(key, { k, sb: post.sbuf.slice() });
    }
    const f = kept.get(key); post.sbuf.set(f.sb);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(f.k, 0, 0, W, H);

    const S = hud.S, P = (v) => K.proj(set.camera, v, W, H);
    const sa = ss(seg(t, 0.35, 0.8));
    hud.scale(LO, HI, sa);
    hud.stamp('2026-12-09  23:48', sa);
    if (t >= HEAT[1] - 0.05) hud.isoLegend(ISO, ss(seg(t, HEAT[1] - 0.05, HEAT[1] + 0.25)));
    // a reading: crosshair on the point, leader to the name and the value; the value rolls up from the room and lands
    const meter = (id, name, at, dx, dy, t0, settle, jid) => {
      const k = seg(t, t0, t0 + 0.45); if (k <= 0) return;
      const [x, y] = P(set.pts[at]), v = hud.sensorAt(x, y, 1); if (id === 'fuse') hud.scalePointer(LO, HI, v, k);
      hud.cross(x, y, Math.min(1, k * 2.2)); hud.leader(x, y, x + dx * S, y + dy * S, k);
      const done = t >= settle, shown = done ? STATE[id] + K.jit(t, jid) : lerp(20, v, eo(k));
      const lx = x + dx * S + (dx > 0 ? 12 : -12) * S, al = dx > 0 ? 'left' : 'right', a = Math.min(1, k * 2);
      const label = `${name}  ${K.fmt(STATE[id])} °C`;
      const wn = hud.measure(name + '  ', 36, K.FONT.kr, 700), wv = hud.measure(`${K.fmt(shown)} °C`, 32, K.FONT.mono, 500), x0 = al === 'left' ? lx : lx - wn - wv;
      hud.txt(name, x0, y + dy * S, 36, { font: K.FONT.kr, w: 700, a });
      hud.txt(`${K.fmt(shown)} °C`, x0 + wn, y + dy * S, 32, { a });
      if (done && a >= 1) read(id, label, x0, y + dy * S - 22 * S, wn + wv, 44 * S);
    };
    meter('in', '받기', 'in', -190, -70, 0.75, 1.2, 1);
    meter('fuse', '처리', 'fuse', 190, -150, 1.45, HEAT[1], 2);
    meter('out', '결과', 'out', -300, 40, 2.95, 3.4, 3);
  },
});
